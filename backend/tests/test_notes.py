import pytest
from app.models import User
from app.models.note import Note
from app.services.notes_service import notes_service
from tests.conftest import login_user, register_user


def test_notes_crud_and_isolation(authenticated_client, client, db_session):
    # 1. Create a note for User A
    create_res = authenticated_client.post(
        "/api/v1/notes",
        json={
            "title": "FastAPI Architecture",
            "content": "Use dependency injection and SQLAlchemy sessions cleanly.",
            "category": "Backend",
            "is_pinned": True,
        },
    )
    assert create_res.status_code == 201
    note_data = create_res.json()
    note_id = note_data["id"]
    assert note_data["title"] == "FastAPI Architecture"
    assert note_data["is_pinned"] is True

    # 2. List notes
    list_res = authenticated_client.get("/api/v1/notes")
    assert list_res.status_code == 200
    assert list_res.json()["total"] == 1

    # 3. Get single note
    get_res = authenticated_client.get(f"/api/v1/notes/{note_id}")
    assert get_res.status_code == 200
    assert get_res.json()["category"] == "Backend"

    # 4. Update note
    update_res = authenticated_client.patch(
        f"/api/v1/notes/{note_id}",
        json={"title": "Updated FastAPI Architecture", "category": "Engineering"},
    )
    assert update_res.status_code == 200
    assert update_res.json()["title"] == "Updated FastAPI Architecture"

    # 5. User isolation: register & login User B
    register_user(client, name="User B", email="userb@example.com", password="password123")
    login_user(client, email="userb@example.com", password="password123")

    user_b_list = client.get("/api/v1/notes")
    assert user_b_list.status_code == 200
    assert user_b_list.json()["total"] == 0

    user_b_get = client.get(f"/api/v1/notes/{note_id}")
    assert user_b_get.status_code == 404

    # 6. Delete note: switch back to User A
    login_user(client, email="test@example.com", password="password123")
    delete_res = client.delete(f"/api/v1/notes/{note_id}")
    assert delete_res.status_code == 204
