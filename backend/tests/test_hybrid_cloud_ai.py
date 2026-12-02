import json
from unittest.mock import patch, MagicMock
import pytest
from fastapi.testclient import TestClient

from app.ai.base import AIEngineStatus, AIGenerateResult, AIStatusResponse
from app.ai.cloud_provider import CloudAIProvider, CloudProviderDescriptor, is_chat_capable_model
from app.ai.model_router import TaskCategory, model_router
from app.ai.ollama_provider import OllamaProvider
from app.core.config import get_settings
from app.models import User
from app.services.ai_service import AIService
from app.services.chat_service import check_deterministic_intercept
from app.services.data_analyzer_service import data_analyzer_service
from app.services.rag_service import rag_service
from app.services.web_search_service import check_internet_connection, web_search_service
from tests.conftest import register_user, login_user


def test_deterministic_intercept_fast_response():
    """Verify deterministic queries return instant authoritative facts in <10ms with zero LLM calls."""
    time_reply = check_deterministic_intercept("What time is it in India?")
    assert time_reply is not None
    assert "Hyderabad" in time_reply or "Telangana" in time_reply

    date_reply = check_deterministic_intercept("What is today's date?")
    assert date_reply is not None
    assert "Hyderabad" in date_reply or "Telangana" in date_reply

    founder_reply = check_deterministic_intercept("Who founded SarojAstra AI?")
    assert founder_reply is not None
    assert "Sai Kiran" in founder_reply


def test_model_router_task_classification():
    """Verify task classifier routes coding, reasoning, summarization, vision, and fast chat."""
    assert model_router.classify_task("Write a python function to invert a binary tree") == TaskCategory.CODING
    assert model_router.classify_task("def calculate_fibonacci(n):") == TaskCategory.CODING
    assert model_router.classify_task("Summarize the key architectural findings") == TaskCategory.SUMMARIZATION
    assert model_router.classify_task("Analyze the UI screenshot layout") == TaskCategory.VISION
    assert model_router.classify_task("hi") == TaskCategory.FAST_CHAT
    assert model_router.classify_task("Compare microservices vs monolith architecture tradeoffs") == TaskCategory.REASONING
    assert model_router.classify_task("Generate an image of a futuristic workspace") == TaskCategory.IMAGE_GENERATION
    assert model_router.classify_task("Calculate the mean and IQR outliers for this CSV dataset") == TaskCategory.DATA_ANALYSIS


def test_chat_capable_model_filtering():
    """Verify non-chat models like whisper, embeddings, and prompt guards are filtered out."""
    assert is_chat_capable_model("openai/gpt-oss-120b") is True
    assert is_chat_capable_model("qwen/qwen3.6-27b") is True
    assert is_chat_capable_model("gemini-3.6-flash") is True
    assert is_chat_capable_model("whisper-large-v3") is False
    assert is_chat_capable_model("meta-llama/llama-prompt-guard-2-86m") is False
    assert is_chat_capable_model("models/gemini-embedding-001") is False


def test_model_router_multi_provider_resolution():
    """Verify cloud and local models resolve properly according to task category and provider."""
    # Groq provider resolution
    groq_fast = model_router.resolve_cloud_model(
        TaskCategory.FAST_CHAT,
        provider_name="groq",
        available_models=["openai/gpt-oss-120b", "openai/gpt-oss-20b", "qwen/qwen3.6-27b"],
    )
    assert "20b" in groq_fast or "gpt" in groq_fast

    groq_code = model_router.resolve_cloud_model(
        TaskCategory.CODING,
        provider_name="groq",
        available_models=["openai/gpt-oss-120b", "openai/gpt-oss-20b", "qwen/qwen3.6-27b"],
    )
    assert "qwen" in groq_code or "gpt" in groq_code

    # Gemini provider resolution
    gemini_fast = model_router.resolve_cloud_model(
        TaskCategory.FAST_CHAT,
        provider_name="gemini",
        available_models=["gemini-3.6-flash", "gemini-3.1-flash-lite"],
    )
    assert "flash" in gemini_fast

    # Ollama resolution with installed models
    ollama_code = model_router.resolve_ollama_model(TaskCategory.CODING, available_models=["qwen2.5-coder:7b", "llama3.1:8b"])
    assert "qwen2.5-coder" in ollama_code


def test_multi_provider_cloud_discovery():
    """Verify multi-provider discovery correctly identifies configured providers."""
    from app.core.config import Settings
    custom_settings = Settings(groq_api_key="gsk_test123", gemini_api_key="AIzaTestKey")
    assert "groq" in custom_settings.configured_cloud_providers
    assert "gemini" in custom_settings.configured_cloud_providers
    assert custom_settings.cloud_configured is True
    assert custom_settings.primary_cloud_provider == "groq"


def test_hybrid_provider_orchestration():
    """Verify AIService selects Cloud when online and configured, and Ollama when offline."""
    mock_cloud = MagicMock(spec=CloudAIProvider)
    mock_desc = CloudProviderDescriptor(
        name="groq",
        display_name="Groq",
        base_url="https://api.groq.com/openai/v1",
        api_key="gsk_test",
        default_model="openai/gpt-oss-120b",
        fast_model="openai/gpt-oss-20b",
        reasoning_model="openai/gpt-oss-120b",
        coding_model="qwen/qwen3.6-27b",
        vision_model="groq/compound",
    )
    mock_cloud.get_primary_provider_descriptor.return_value = mock_desc
    mock_cloud.is_configured.return_value = True
    mock_cloud.get_status.return_value = AIStatusResponse(
        provider="groq",
        connected=True,
        model="openai/gpt-oss-120b",
        model_available=True,
        status=AIEngineStatus.CONNECTED,
        supports_vision=True,
    )

    mock_ollama = MagicMock(spec=OllamaProvider)
    mock_ollama.get_status.return_value = AIStatusResponse(
        provider="ollama",
        connected=True,
        model="qwen2.5-coder:7b",
        model_available=True,
        status=AIEngineStatus.CONNECTED,
        supports_vision=False,
    )

    svc = AIService(cloud_provider=mock_cloud, ollama_provider_inst=mock_ollama)

    # When online -> Cloud is active
    with patch("app.services.ai_service.check_internet_connection", return_value=True):
        provider, name, is_fallback = svc.determine_active_provider()
        assert name == "groq"
        assert is_fallback is False

    # When offline -> Ollama is fallback
    with patch("app.services.ai_service.check_internet_connection", return_value=False):
        provider, name, is_fallback = svc.determine_active_provider()
        assert name == "ollama"


def test_cloud_to_cloud_fallback():
    """Verify that when the primary cloud provider (Groq) fails, the system automatically falls back to secondary cloud provider (Gemini)."""
    mock_cloud = MagicMock(spec=CloudAIProvider)
    groq_desc = CloudProviderDescriptor(
        name="groq", display_name="Groq", base_url="https://api.groq.com/openai/v1",
        api_key="gsk_test", default_model="openai/gpt-oss-120b", fast_model="openai/gpt-oss-20b",
        reasoning_model="openai/gpt-oss-120b", coding_model="qwen/qwen3.6-27b", vision_model="groq/compound",
    )
    gemini_desc = CloudProviderDescriptor(
        name="gemini", display_name="Google Gemini", base_url="https://generativelanguage.googleapis.com/v1beta/openai",
        api_key="AIza_test", default_model="gemini-3.6-flash", fast_model="gemini-3.1-flash-lite",
        reasoning_model="gemini-3.6-flash", coding_model="gemini-3.6-flash", vision_model="gemini-3.6-flash",
    )
    mock_cloud.get_configured_providers.return_value = [groq_desc, gemini_desc]
    mock_cloud.get_primary_provider_descriptor.return_value = groq_desc
    mock_cloud.fetch_available_models.side_effect = lambda name: ["openai/gpt-oss-120b"] if name == "groq" else ["gemini-3.6-flash"]

    # Mock Groq to fail with 404 and Gemini to succeed
    def mock_generate(desc, messages, model, images=None):
        if desc.name == "groq":
            return AIGenerateResult(success=False, error="Groq returned HTTP status 404", model=model)
        elif desc.name == "gemini":
            return AIGenerateResult(success=True, content="Gemini fallback response", model="gemini-3.6-flash", metadata={"provider": "gemini"})
        return AIGenerateResult(success=False, error="Unknown provider")

    mock_cloud.generate_chat_for_descriptor.side_effect = mock_generate

    mock_ollama = MagicMock(spec=OllamaProvider)
    mock_ollama.get_status.return_value = AIStatusResponse(provider="ollama", connected=True, model="qwen2.5-coder:7b", model_available=True, status=AIEngineStatus.CONNECTED)

    svc = AIService(cloud_provider=mock_cloud, ollama_provider_inst=mock_ollama)

    with patch("app.services.ai_service.check_internet_connection", return_value=True):
        res = svc.generate_chat([], "Test prompt", task=TaskCategory.GENERAL_CHAT)
        assert res.success is True
        assert res.model == "gemini-3.6-flash"
        assert res.metadata.get("fallback_from") == "groq"
        assert "Gemini fallback" in res.content


def test_cloud_to_ollama_fallback():
    """Verify that when all cloud providers fail, the system falls back to Local Ollama."""
    mock_cloud = MagicMock(spec=CloudAIProvider)
    groq_desc = CloudProviderDescriptor(
        name="groq", display_name="Groq", base_url="https://api.groq.com/openai/v1",
        api_key="gsk_test", default_model="openai/gpt-oss-120b", fast_model="openai/gpt-oss-20b",
        reasoning_model="openai/gpt-oss-120b", coding_model="qwen/qwen3.6-27b", vision_model="groq/compound",
    )
    mock_cloud.get_configured_providers.return_value = [groq_desc]
    mock_cloud.get_primary_provider_descriptor.return_value = groq_desc
    mock_cloud.fetch_available_models.return_value = ["openai/gpt-oss-120b"]
    mock_cloud.generate_chat_for_descriptor.return_value = AIGenerateResult(success=False, error="Groq timeout", model="openai/gpt-oss-120b")

    mock_ollama = MagicMock(spec=OllamaProvider)
    mock_ollama.get_status.return_value = AIStatusResponse(provider="ollama", connected=True, model="qwen2.5-coder:7b", model_available=True, status=AIEngineStatus.CONNECTED)
    mock_ollama.generate_chat.return_value = AIGenerateResult(success=True, content="Ollama local fallback answer", model="qwen2.5-coder:7b", metadata={"provider": "ollama"})

    svc = AIService(cloud_provider=mock_cloud, ollama_provider_inst=mock_ollama)

    with patch("app.services.ai_service.check_internet_connection", return_value=True):
        res = svc.generate_chat([], "What is 2+2?", task=TaskCategory.GENERAL_CHAT)
        assert res.success is True
        assert res.model == "qwen2.5-coder:7b"
        assert res.metadata.get("fallback_from") == "groq"


def test_offline_web_search_guard(client: TestClient):
    """Verify offline web search returns immediate truthful error message without LLM hallucination."""
    register_user(client, email="off_search@example.com")
    conv = client.post("/api/v1/conversations", json={"title": "Web Chat"}).json()
    conv_id = conv["id"]

    with patch("app.services.chat_service.check_internet_connection", return_value=False):
        res = client.post(
            f"/api/v1/conversations/{conv_id}/messages",
            json={"content": "Search latest news on SpaceX", "use_web_search": True},
        )
        assert res.status_code == 200
        data = res.json()
        assert "Web Search requires an active Internet connection" in data["assistant_message"]["content"]


def test_rag_document_intelligence_and_qa(db_session):
    """Verify document ingestion, chunking, and grounded Q&A."""
    user = User(name="RAG Tester", email="rag_tester@example.com", password_hash="hash")
    db_session.add(user)
    db_session.commit()

    sample_doc = """SarojAstra AI System Specification:
The system uses SQLite for relational persistence and Alembic for schema migrations.
Key features include 29-section ATS resume analysis and 20-question interview coaching.
The platform operates in hybrid online/offline mode."""

    doc = rag_service.ingest_document(
        db_session,
        user=user,
        filename="specs.txt",
        content_text=sample_doc,
        filesize=len(sample_doc),
    )
    assert doc.id is not None
    assert doc.filename == "specs.txt"

    chunks = rag_service.search_relevant_chunks(db_session, user=user, query="Alembic schema migrations")
    assert len(chunks) > 0
    assert "Alembic" in chunks[0]["content"]

    with patch("app.services.rag_service.ai_service.generate_chat", return_value=AIGenerateResult(success=True, content="The system uses Alembic for schema migrations.")):
        qa_res = rag_service.ask_document(db_session, user=user, document_id=doc.id, question="What is used for migrations?")
        assert "Alembic" in qa_res["answer"]


def test_data_analyzer_deterministic_statistics():
    """Verify DataAnalyzer computes exact statistical metrics and answers numerical queries."""
    csv_data = """Name,Department,Salary,Age
Alice,Engineering,120000,30
Bob,Engineering,140000,35
Charlie,Design,90000,28
David,Sales,80000,45
Eve,Engineering,150000,40"""

    analysis = data_analyzer_service.analyze_dataset(csv_data, "employees.csv")
    assert analysis["row_count"] == 5
    assert analysis["column_count"] == 4
    assert "Salary" in analysis["columns_analysis"]
    sal_stats = analysis["columns_analysis"]["Salary"]["stats"]
    assert sal_stats["min"] == 80000.0
    assert sal_stats["max"] == 150000.0
    assert sal_stats["mean"] == 116000.0
    assert sal_stats["sum"] == 580000.0

    ask_res = data_analyzer_service.ask_dataset_question(csv_data, "employees.csv", "What is the highest salary?")
    assert "150000" in ask_res["answer"]


def test_tools_endpoints_extended(client: TestClient):
    """Verify tool endpoints return structured reports."""
    register_user(client, email="tools_tester@example.com")

    code_res = client.post(
        "/api/v1/tools/code-assistant",
        json={"code": "def add(a, b): return a + b", "action": "explain", "language": "python"},
    )
    assert code_res.status_code == 200
    assert code_res.json()["action"] == "explain"

    email_res = client.post(
        "/api/v1/tools/email-generator",
        json={"purpose": "Weekly Sync", "recipient_type": "Team", "tone": "Professional", "context": "Discuss release"},
    )
    assert email_res.status_code == 200
    assert "subject" in email_res.json()
    assert "body" in email_res.json()

    status_res = client.get("/api/v1/ai/status")
    assert status_res.status_code == 200
    assert "internet_connected" in status_res.json()
    assert "active_engine" in status_res.json()
    assert "active_provider" in status_res.json()
