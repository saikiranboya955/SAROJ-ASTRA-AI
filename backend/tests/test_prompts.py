import pytest
from app.models import User
from app.models.prompt_template import PromptTemplate
from tests.conftest import login_user, register_user


def test_prompts_crud_and_isolation(authenticated_client, client, db_session):
    # 1. List prompts for User A (should auto-seed defaults if empty)
    list_res = authenticated_client.get("/api/v1/prompts")
    assert list_res.status_code == 200
    assert list_res.json()["total"] >= 1

    # 2. Create custom prompt
    create_res = authenticated_client.post(
        "/api/v1/prompts",
        json={
            "title": "SQL Query Optimization",
            "prompt_text": "Analyze the following SQL query for table scan bottlenecks and suggest composite B-tree indices:\n\n```sql\nSELECT ...\n```",
            "category": "Coding",
            "is_favorite": True,
        },
    )
    assert create_res.status_code == 201
    created_id = create_res.json()["id"]
    assert create_res.json()["title"] == "SQL Query Optimization"

    # 3. Update prompt
    update_res = authenticated_client.patch(
        f"/api/v1/prompts/{created_id}",
        json={"title": "Advanced SQL Query Optimization"},
    )
    assert update_res.status_code == 200
    assert update_res.json()["title"] == "Advanced SQL Query Optimization"

    # 4. User isolation
    register_user(client, name="User B", email="userb_p@example.com", password="password123")
    login_user(client, email="userb_p@example.com", password="password123")

    user_b_get = client.get(f"/api/v1/prompts/{created_id}")
    assert user_b_get.status_code == 404

    # 5. Delete prompt: switch back to User A
    login_user(client, email="test@example.com", password="password123")
    del_res = client.delete(f"/api/v1/prompts/{created_id}")
    assert del_res.status_code == 204
