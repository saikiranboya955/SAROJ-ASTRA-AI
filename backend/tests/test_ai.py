from unittest.mock import MagicMock, patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.ai.base import AIEngineStatus, AIGenerateResult, AIStatusResponse
from app.ai.ollama_provider import OllamaProvider
from app.models import User
from app.services.ai_service import AIService


def test_ollama_provider_connected():
    provider = OllamaProvider(base_url="http://localhost:11434", default_model="qwen2.5-coder:7b")

    mock_response = MagicMock()
    mock_response.status_code = 200
    mock_response.json.return_value = {
        "models": [{"name": "qwen2.5-coder:7b"}, {"name": "gemma4:12b"}]
    }

    with patch.object(provider, "_client") as mock_client_factory:
        mock_client = MagicMock()
        mock_client.__enter__.return_value = mock_client
        mock_client.get.return_value = mock_response
        mock_client_factory.return_value = mock_client

        res = provider.get_status()
        assert res.connected is True
        assert res.model_available is True
        assert res.status == AIEngineStatus.CONNECTED


def test_ollama_provider_model_missing():
    provider = OllamaProvider(base_url="http://localhost:11434", default_model="non-existent-model")

    mock_response = MagicMock()
    mock_response.status_code = 200
    mock_response.json.return_value = {"models": [{"name": "other-model:latest"}]}

    with patch.object(provider, "_client") as mock_client_factory:
        mock_client = MagicMock()
        mock_client.__enter__.return_value = mock_client
        mock_client.get.return_value = mock_response
        mock_client_factory.return_value = mock_client

        res = provider.get_status()
        assert res.connected is True
        assert res.model_available is False
        assert res.status == AIEngineStatus.MODEL_MISSING


def test_ollama_provider_not_connected():
    import httpx

    provider = OllamaProvider(base_url="http://localhost:11434", default_model="qwen2.5-coder:7b")

    with patch.object(provider, "_client") as mock_client_factory:
        mock_client = MagicMock()
        mock_client.__enter__.return_value = mock_client
        mock_client.get.side_effect = httpx.ConnectError("Connection refused")
        mock_client_factory.return_value = mock_client

        res = provider.get_status()
        assert res.connected is False
        assert res.status == AIEngineStatus.NOT_CONNECTED


def test_ai_status_endpoint(client: TestClient):
    res = client.get("/api/v1/ai/status")
    assert res.status_code == 200
    data = res.json()
    assert "provider" in data
    assert "connected" in data
    assert "status" in data


from tests.conftest import register_user


def test_chat_message_generation_success(client: TestClient):
    register_user(client, email="aigen@example.com")
    conv_res = client.post("/api/v1/conversations", json={"title": "AI Test Chat"})
    assert conv_res.status_code == 201
    conv_id = conv_res.json()["id"]

    mock_ai_status = AIStatusResponse(
        provider="ollama",
        connected=True,
        model="qwen2.5-coder:7b",
        model_available=True,
        status=AIEngineStatus.CONNECTED,
    )
    mock_gen_result = AIGenerateResult(
        success=True,
        content="Hello! I am SarojAstra AI, powered by Qwen2.5 Coder.",
        model="qwen2.5-coder:7b",
    )

    with patch("app.services.ai_service.ai_service.get_status", return_value=mock_ai_status), \
         patch("app.services.ai_service.ai_service.generate_chat", return_value=mock_gen_result):

        msg_res = client.post(
            f"/api/v1/conversations/{conv_id}/messages",
            json={"content": "Hello AI!"},
        )

        assert msg_res.status_code == 200
        data = msg_res.json()
        assert data["user_message"]["content"] == "Hello AI!"
        assert data["assistant_message"]["content"] == "Hello! I am SarojAstra AI, powered by Qwen2.5 Coder."
        assert data["ai_status"] == "available"


def test_chat_message_other_user_conversation_rejected(client: TestClient, db_session: Session):
    from app.authentication.service import auth_service
    from app.models import Conversation

    other_user = auth_service.register_user(db_session, name="Other User", email="other@sarojastra.ai", password="password123")
    other_conv = Conversation(user_id=other_user.id, title="Secret Conv")
    db_session.add(other_conv)
    db_session.commit()
    db_session.refresh(other_conv)

    register_user(client, email="attacker@sarojastra.ai")

    msg_res = client.post(
        f"/api/v1/conversations/{other_conv.id}/messages",
        json={"content": "Trying to access"},
    )
    assert msg_res.status_code == 404
