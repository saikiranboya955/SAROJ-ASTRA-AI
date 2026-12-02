import io
import pytest
from app.models.tool_execution import ToolExecution


def test_code_assistant_endpoint(authenticated_client):
    res = authenticated_client.post(
        "/api/v1/tools/code-assistant",
        json={
            "code": "def palindrome(s):\n    return s == s[::-1]",
            "action": "explain",
            "language": "python",
            "prompt_query": "Explain time complexity",
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["action"] == "explain"
    assert "explanation" in data


def test_data_analyzer_deterministic_calculation(authenticated_client, db_session):
    csv_content = """name,age,salary,department
Alice,30,75000,Engineering
Bob,45,120000,Management
Charlie,25,60000,Engineering
Diana,,85000,Design
Alice,30,75000,Engineering"""

    file_bytes = io.BytesIO(csv_content.encode("utf-8"))
    res = authenticated_client.post(
        "/api/v1/tools/data-analyzer",
        files={"file": ("employees.csv", file_bytes, "text/csv")},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["row_count"] == 5
    assert data["column_count"] == 4
    assert data["duplicate_rows"] == 1
    assert "salary" in data["columns_analysis"]
    salary_stats = data["columns_analysis"]["salary"]["stats"]
    assert salary_stats["min"] == 60000.0
    assert salary_stats["max"] == 120000.0
    assert "structured_report" in data

    # Test Data Natural Language Question
    ask_res = authenticated_client.post(
        "/api/v1/tools/data-analyzer/ask",
        json={
            "dataset_content": csv_content,
            "filename": "employees.csv",
            "question": "Which employee has the highest salary?",
        },
    )
    assert ask_res.status_code == 200
    assert "answer" in ask_res.json()


def test_ocr_endpoint(authenticated_client):
    text_content = "This is sample extracted textual document data."
    file_bytes = io.BytesIO(text_content.encode("utf-8"))
    res = authenticated_client.post(
        "/api/v1/tools/ocr",
        files={"file": ("document.txt", file_bytes, "text/plain")},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["char_count"] > 0
    assert "sample extracted textual document" in data["extracted_text"]


def test_image_analyzer_endpoint(authenticated_client):
    image_bytes = io.BytesIO(b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4\x00\x00\x00\rIDATx\x9cc\x00\x01\x00\x00\x05\x00\x01\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82")
    res = authenticated_client.post(
        "/api/v1/tools/image-analyzer",
        files={"file": ("test_ui.png", image_bytes, "image/png")},
        data={"prompt_query": "Analyze layout"},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["filename"] == "test_ui.png"
    assert "detailed_report_markdown" in data


def test_email_generator_endpoint(authenticated_client, db_session):
    res = authenticated_client.post(
        "/api/v1/tools/email-generator",
        json={
            "purpose": "Project Update",
            "recipient_type": "Executive Stakeholder",
            "tone": "Formal Executive",
            "context": "We completed the architecture migration on schedule with zero downtime.",
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert "subject" in data
    assert "body" in data

    # Verify ToolExecution was persisted to database
    executions = db_session.query(ToolExecution).filter(ToolExecution.tool_name == "email_generator").all()
    assert len(executions) >= 1
    assert executions[0].status == "success"


def test_data_clean_endpoint(authenticated_client):
    csv_content = """name,age,salary,department
Alice,30,75000,Engineering
Bob,,120000,Management
Charlie,25,60000,Engineering
Diana,28,,Design
Alice,30,75000,Engineering
OutlierPerson,99,999999,Engineering"""

    res = authenticated_client.post(
        "/api/v1/tools/data-analyzer/clean",
        json={
            "dataset_content": csv_content,
            "filename": "test_data.csv",
            "remove_duplicates": True,
            "missing_strategy": "impute_median",
            "outlier_strategy": "clip_iqr",
            "normalize_whitespace": True,
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["initial_rows"] == 6
    assert data["cleaned_rows_count"] == 5  # 1 duplicate removed
    assert len(data["log"]) >= 1
    assert "cleaned_csv" in data
    assert "cleaned_json" in data


def test_interview_coach_20_questions(authenticated_client):
    res = authenticated_client.post(
        "/api/v1/tools/interview-coach",
        json={
            "role": "Senior Cloud Architect",
            "type": "Technical Architecture",
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert len(data["questions"]) == 20
    assert any("architecture" in q.lower() or "system" in q.lower() or "scalab" in q.lower() or "cloud" in q.lower() for q in data["questions"])


def test_anaphora_and_live_query_resolution():
    from app.services.chat_service import resolve_anaphora_and_entity
    from app.services.web_search_service import is_live_factual_query

    # Test anaphora resolution
    history = [
        {"role": "user", "content": "Who is Allu Arjun?"},
        {"role": "assistant", "content": "Allu Arjun is an Indian actor who works in Telugu cinema."},
    ]
    resolved = resolve_anaphora_and_entity("Who is his brother?", history)
    assert "Allu Arjun" in resolved

    # Test live factual query detection
    assert is_live_factual_query("What is the gold price in Hyderabad today?") is True
    assert is_live_factual_query("Who won the match yesterday?") is True
    assert is_live_factual_query("Tell me a poem about the sea") is False




