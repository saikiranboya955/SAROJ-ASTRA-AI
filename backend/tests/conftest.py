from unittest.mock import patch
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.ai.base import AIEngineStatus, AIGenerateResult, AIStatusResponse
from app.database.base import Base
from app.database.database import get_db
from app.main import app
from app.models import User
from app.services.ai_service import ai_service

SQLALCHEMY_DATABASE_URL = "sqlite://"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(autouse=True)
def setup_database():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture(autouse=True)
def mock_ai_service_default():
    """Mock AI Service default response so endpoint tests run instantly without socket delays."""
    default_res = AIGenerateResult(
        content="""```json
[
  {"question": "What is Python?", "answer": "Python is a high-level programming language.", "difficulty": "Easy", "category": "Programming"},
  {"question": "What is FastAPI?", "answer": "FastAPI is a modern async web framework.", "difficulty": "Medium", "category": "Web"}
]
```
Score: 88
1. Explain the lifecycle of a high-concurrency distributed API.
2. What are the key indexing strategies for relational databases?
SUBJECT: Project Milestone Update

BODY:
Dear Team,

Here is the weekly update on the project milestones and architecture delivery.

Best regards,
Lead Engineer""",
        success=True,
        metadata={"model": "qwen2.5-coder:7b"},
    )
    with patch.object(ai_service, "generate_chat", return_value=default_res):
        yield


@pytest.fixture
def db_session():
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def client(db_session):
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def login_user(client: TestClient, *, email: str = "test@example.com", password: str = "password123"):
    return client.post("/api/v1/auth/login", json={"email": email, "password": password})


def register_user(client: TestClient, *, name: str = "Test User", email: str = "test@example.com", password: str = "password123"):
    res = client.post("/api/v1/auth/register", json={"name": name, "email": email, "password": password, "confirm_password": password})
    login_user(client, email=email, password=password)
    return res


@pytest.fixture
def authenticated_client(client):
    register_user(client)
    return client
