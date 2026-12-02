import json
import pytest
from app.ai.model_router import TaskCategory, model_router
from app.core.project_info import PROJECT_FOUNDER, PROJECT_NAME, get_current_ist_date_str, get_current_ist_time_str
from app.services.chat_service import check_deterministic_intercept


def test_deterministic_date_intercept():
    reply = check_deterministic_intercept("What is today's date?")
    assert reply is not None
    assert "Today's date is" in reply
    assert "Hyderabad" in reply or "Telangana" in reply


def test_deterministic_time_intercept():
    reply = check_deterministic_intercept("What time is it in Hyderabad right now?")
    assert reply is not None
    assert "The current time in Hyderabad" in reply
    assert "Telangana" in reply


def test_deterministic_founder_intercept():
    reply = check_deterministic_intercept("Who founded SarojAstra AI?")
    assert reply is not None
    assert PROJECT_FOUNDER in reply
    assert PROJECT_NAME in reply


def test_model_router_classification():
    assert model_router.classify_task("def fibonacci(n):", action="code") == TaskCategory.CODE
    assert model_router.classify_task("Can you summarize this YouTube video for me?") == TaskCategory.SUMMARIZATION
    assert model_router.classify_task("hello") == TaskCategory.FAST_CHAT
    assert model_router.classify_task("Compare microservices vs monolith architecture tradeoffs") == TaskCategory.REASONING
    assert model_router.classify_task("Analyze this UI screenshot image") == TaskCategory.VISION


def test_model_router_model_resolution():
    available = ["qwen2.5-coder:7b", "llama3.1:8b", "phi3.5:latest"]

    # Coding task should resolve to coder model
    chosen_code = model_router.resolve_model(TaskCategory.CODE, available_models=available)
    assert "coder" in chosen_code.lower()

    # Summarization should pick fast model
    chosen_sum = model_router.resolve_model(TaskCategory.SUMMARIZATION, available_models=available)
    assert chosen_sum in available

    # Fallback to default if no candidates
    chosen_fallback = model_router.resolve_model(TaskCategory.GENERAL, available_models=["custom-llm:latest"])
    assert chosen_fallback == "custom-llm:latest"


def test_ai_models_endpoint(authenticated_client):
    res = authenticated_client.get("/api/v1/ai/models")
    assert res.status_code == 200
    data = res.json()
    assert "available_models" in data
    assert "default_model" in data
    assert "routing_categories" in data


def test_chat_deterministic_endpoint(authenticated_client):
    # 1. Create a conversation
    c_res = authenticated_client.post("/api/v1/conversations", json={"title": "Test Chat"})
    assert c_res.status_code == 201
    conv_id = c_res.json()["id"]

    # 2. Ask deterministic date question
    msg_res = authenticated_client.post(
        f"/api/v1/conversations/{conv_id}/messages",
        json={"content": "What is today's date?"},
    )
    assert msg_res.status_code == 200
    res_data = msg_res.json()
    assert res_data["assistant_message"] is not None
    assert "Today's date is" in res_data["assistant_message"]["content"]


def test_chat_streaming_endpoint(authenticated_client):
    # 1. Create a conversation
    c_res = authenticated_client.post("/api/v1/conversations", json={"title": "Streaming Chat"})
    assert c_res.status_code == 201
    conv_id = c_res.json()["id"]

    # 2. Send streaming message
    stream_res = authenticated_client.post(
        f"/api/v1/conversations/{conv_id}/messages/stream",
        json={"content": "Who founded SarojAstra AI?"},
    )
    assert stream_res.status_code == 200
    assert "text/event-stream" in stream_res.headers.get("content-type", "")
    content = stream_res.text
    assert "data: " in content
    assert PROJECT_FOUNDER in content
