import pytest
from app.models import User
from app.models.flashcard import Flashcard
from tests.conftest import login_user, register_user


def test_flashcards_crud_and_generation(authenticated_client, client, db_session):
    # 1. Create a flashcard manually for User A
    res = authenticated_client.post(
        "/api/v1/flashcards",
        json={
            "question": "What is Python GIL?",
            "answer": "The Global Interpreter Lock prevents multi-threading race conditions in CPython.",
            "category": "Python",
            "difficulty": "Medium",
        },
    )
    assert res.status_code == 201
    card_data = res.json()
    card_id = card_data["id"]
    assert card_data["question"] == "What is Python GIL?"

    # 2. List flashcards
    list_res = authenticated_client.get("/api/v1/flashcards")
    assert list_res.status_code == 200
    assert list_res.json()["total"] == 1

    # 3. AI Generate flashcards
    gen_res = authenticated_client.post(
        "/api/v1/flashcards/generate",
        json={
            "source_text": "Python is an interpreted language. FastAPI is a modern async web framework for building APIs.",
            "topic": "Python Web Dev",
            "count": 2,
        },
    )
    assert gen_res.status_code == 200
    generated_cards = gen_res.json()["flashcards"]
    assert len(generated_cards) > 0

    # 4. User isolation: User B cannot see User A's flashcards
    register_user(client, name="User B", email="userb_fc@example.com", password="password123")
    login_user(client, email="userb_fc@example.com", password="password123")

    user_b_list = client.get("/api/v1/flashcards")
    assert user_b_list.status_code == 200
    assert user_b_list.json()["total"] == 0

    # 5. Delete flashcard: switch back to User A
    login_user(client, email="test@example.com", password="password123")
    del_res = client.delete(f"/api/v1/flashcards/{card_id}")
    assert del_res.status_code == 204
