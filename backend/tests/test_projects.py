import pytest
from tests.conftest import register_user, login_user


def test_projects_crud_and_isolation(authenticated_client, client):
    # 1. Create Project for User A
    create_res = authenticated_client.post(
        "/api/v1/projects",
        json={
            "name": "Final Year AIML Project",
            "description": "Autonomous RAG and AI evaluation pipeline",
            "color": "indigo",
            "icon": "folder",
        },
    )
    assert create_res.status_code == 201
    proj_data = create_res.json()
    proj_id = proj_data["id"]
    assert proj_data["name"] == "Final Year AIML Project"

    # 2. List projects
    list_res = authenticated_client.get("/api/v1/projects")
    assert list_res.status_code == 200
    data = list_res.json()
    assert "projects" in data
    assert any(p["id"] == proj_id for p in data["projects"])

    # 3. Get single project
    get_res = authenticated_client.get(f"/api/v1/projects/{proj_id}")
    assert get_res.status_code == 200
    assert get_res.json()["name"] == "Final Year AIML Project"

    # 4. Update project
    patch_res = authenticated_client.patch(
        f"/api/v1/projects/{proj_id}",
        json={"name": "Final Year AIML Project - Phase 2"},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["name"] == "Final Year AIML Project - Phase 2"

    # 5. Attach conversation
    attach_res = authenticated_client.post(
        f"/api/v1/projects/{proj_id}/attach",
        json={"item_type": "conversation", "item_id": 99999},
    )
    assert attach_res.status_code == 200
    assert attach_res.json()["conversation_count"] == 1

    # 6. User isolation test: User B cannot see or modify User A's project
    register_user(client, name="User B", email="userb_proj@example.com", password="password123")
    login_user(client, email="userb_proj@example.com", password="password123")

    user_b_list = client.get("/api/v1/projects")
    assert user_b_list.status_code == 200
    assert not any(p["id"] == proj_id for p in user_b_list.json()["projects"])

    user_b_get = client.get(f"/api/v1/projects/{proj_id}")
    assert user_b_get.status_code == 404

    # 7. Delete project: switch back to User A
    login_user(client, email="test@example.com", password="password123")
    delete_res = client.delete(f"/api/v1/projects/{proj_id}")
    assert delete_res.status_code == 200

    # Verify deleted
    assert client.get(f"/api/v1/projects/{proj_id}").status_code == 404
