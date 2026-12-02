import pytest
from app.models import User
from app.services.memory_service import memory_service
from app.services.rag_service import rag_service
from app.services.web_search_service import web_search_service


def test_web_search_service_format_context():
    results = [
        {
            "title": "S. S. Rajamouli - Wikipedia",
            "snippet": "S. S. Rajamouli is an Indian filmmaker best known for Baahubali and RRR.",
            "url": "https://en.wikipedia.org/wiki/S._S._Rajamouli",
            "source_name": "Web Search",
        }
    ]
    formatted = web_search_service.format_search_context(results)
    assert "REAL-TIME WEB SEARCH VERIFIED SOURCES" in formatted
    assert "Baahubali and RRR" in formatted
    assert "https://en.wikipedia.org/wiki/S._S._Rajamouli" in formatted


def test_memory_service_user_isolation(db_session):
    user_a = User(name="User A", email="usera@example.com", password_hash="hash")
    user_b = User(name="User B", email="userb@example.com", password_hash="hash")
    db_session.add_all([user_a, user_b])
    db_session.commit()

    memory_service.add_memory(db_session, user=user_a, key="preferred_language", value="Python")
    memory_service.add_memory(db_session, user=user_b, key="preferred_language", value="Rust")

    mems_a = memory_service.list_memories(db_session, user=user_a)
    mems_b = memory_service.list_memories(db_session, user=user_b)

    assert len(mems_a) == 1
    assert mems_a[0].value == "Python"

    assert len(mems_b) == 1
    assert mems_b[0].value == "Rust"

    # Verify context formatting for User A does not leak User B data
    context_a = memory_service.format_memory_context(db_session, user=user_a)
    assert "Python" in context_a
    assert "Rust" not in context_a


def test_rag_service_ingestion_and_user_isolation(db_session):
    user_a = User(name="User A", email="user_a_rag@example.com", password_hash="hash")
    user_b = User(name="User B", email="user_b_rag@example.com", password_hash="hash")
    db_session.add_all([user_a, user_b])
    db_session.commit()

    doc_text_a = "SarojAstra AI platform features vector search, document chunking, and memory."
    doc_text_b = "Confidential financial report for Secret Corporate Project X."

    rag_service.ingest_document(db_session, user=user_a, filename="tech.txt", content_text=doc_text_a, filesize=len(doc_text_a))
    rag_service.ingest_document(db_session, user=user_b, filename="secret.txt", content_text=doc_text_b, filesize=len(doc_text_b))

    chunks_a = rag_service.search_relevant_chunks(db_session, user=user_a, query="vector search", top_k=2)
    assert len(chunks_a) > 0
    assert "vector search" in chunks_a[0]["content"]

    # Verify User A cannot retrieve User B's confidential document
    chunks_a_secret = rag_service.search_relevant_chunks(db_session, user=user_a, query="Secret Corporate Project X", top_k=2)
    assert len(chunks_a_secret) == 0


def test_resume_analyzer_tool_endpoint(authenticated_client):
    res = authenticated_client.post(
        "/api/v1/tools/resume-analyzer",
        json={"resume_text": "Experienced Python Backend Engineer with 5 years experience building FastAPI and Docker microservices.", "target_role": "Backend Architect"},
    )
    assert res.status_code == 200
    data = res.json()
    assert "score" in data
    assert "skills" in data
    assert "ats_feedback" in data


def test_interview_coach_tool_endpoint(authenticated_client):
    res = authenticated_client.post(
        "/api/v1/tools/interview-coach",
        json={"role": "Senior System Architect", "interview_type": "Technical"},
    )
    assert res.status_code == 200
    data = res.json()
    assert "question" in data


def test_youtube_summarizer_tool_endpoint(authenticated_client):
    res = authenticated_client.post(
        "/api/v1/tools/youtube-summarizer",
        json={"url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ"},
    )
    assert res.status_code == 200
    data = res.json()
    assert "video_title" in data
    assert "key_takeaways" in data
