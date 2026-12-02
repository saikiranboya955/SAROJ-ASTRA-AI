from tests.conftest import login_user, register_user


def test_create_conversation_authenticated(client):
    register_user(client, email="chat@example.com")
    response = client.post("/api/v1/conversations", json={"title": "New conversation"})
    assert response.status_code == 201
    assert response.json()["title"] == "New conversation"


def test_create_conversation_unauthenticated(client):
    response = client.post("/api/v1/conversations", json={"title": "New conversation"})
    assert response.status_code == 401


def test_list_conversations(client):
    register_user(client, email="list@example.com")
    client.post("/api/v1/conversations", json={"title": "Chat A"})
    client.post("/api/v1/conversations", json={"title": "Chat B"})
    response = client.get("/api/v1/conversations")
    assert response.status_code == 200
    assert response.json()["total"] == 2


def test_conversation_ownership(client):
    register_user(client, email="owner@example.com")
    created = client.post("/api/v1/conversations", json={"title": "Private"})
    conversation_id = created.json()["id"]

    client.post("/api/v1/auth/logout")
    register_user(client, email="other@example.com", name="Other")
    response = client.get(f"/api/v1/conversations/{conversation_id}")
    assert response.status_code == 404


def test_update_conversation(client):
    register_user(client, email="update@example.com")
    created = client.post("/api/v1/conversations", json={"title": "Old title"})
    conversation_id = created.json()["id"]
    response = client.patch(f"/api/v1/conversations/{conversation_id}", json={"title": "Renamed"})
    assert response.status_code == 200
    assert response.json()["title"] == "Renamed"


def test_delete_conversation(client):
    register_user(client, email="delete@example.com")
    created = client.post("/api/v1/conversations", json={"title": "To delete"})
    conversation_id = created.json()["id"]
    response = client.delete(f"/api/v1/conversations/{conversation_id}")
    assert response.status_code == 204
    get_response = client.get(f"/api/v1/conversations/{conversation_id}")
    assert get_response.status_code == 404


from unittest.mock import patch
from app.ai.base import AIEngineStatus, AIStatusResponse
from tests.conftest import login_user, register_user


def test_send_message(client):
    register_user(client, email="msg@example.com")
    created = client.post("/api/v1/conversations", json={"title": "Chat"})
    conversation_id = created.json()["id"]

    mock_status = AIStatusResponse(
        provider="ollama",
        connected=False,
        model="qwen2.5-coder:7b",
        model_available=False,
        status=AIEngineStatus.NOT_CONNECTED,
        detail="AI engine is offline",
    )

    with patch("app.services.ai_service.ai_service.get_status", return_value=mock_status):
        response = client.post(
            f"/api/v1/conversations/{conversation_id}/messages",
            json={"content": "Hello SarojAstra"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["user_message"]["content"] == "Hello SarojAstra"
        assert data["assistant_message"] is None
        assert data["ai_status"] == "not_connected"


def test_list_messages(client):
    register_user(client, email="msgs@example.com")
    created = client.post("/api/v1/conversations", json={"title": "Chat"})
    conversation_id = created.json()["id"]

    mock_status = AIStatusResponse(
        provider="ollama",
        connected=False,
        model="qwen2.5-coder:7b",
        model_available=False,
        status=AIEngineStatus.NOT_CONNECTED,
    )

    with patch("app.services.ai_service.ai_service.get_status", return_value=mock_status):
        client.post(f"/api/v1/conversations/{conversation_id}/messages", json={"content": "Hi"})
        response = client.get(f"/api/v1/conversations/{conversation_id}/messages")
        assert response.status_code == 200
        assert response.json()["total"] == 1


def test_empty_message_rejected(client):
    register_user(client, email="empty@example.com")
    created = client.post("/api/v1/conversations", json={"title": "Chat"})
    conversation_id = created.json()["id"]
    response = client.post(f"/api/v1/conversations/{conversation_id}/messages", json={"content": "   "})
    assert response.status_code == 422


def test_user_isolation_messages(client):
    register_user(client, email="usera@example.com")
    created = client.post("/api/v1/conversations", json={"title": "A chat"})
    conversation_id = created.json()["id"]

    client.post("/api/v1/auth/logout")
    register_user(client, email="userb@example.com", name="User B")
    response = client.get(f"/api/v1/conversations/{conversation_id}/messages")
    assert response.status_code == 404
