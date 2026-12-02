import io
import pytest
from app.services.rag_service import rag_service


def _build_minimal_pdf(page_texts: list[str]) -> bytes:
    """Create a valid multi-page PDF without requiring external binaries."""
    objects: list[bytes] = []

    def add_obj(body: bytes) -> int:
        objects.append(body)
        return len(objects)

    # 1: Catalog, 2: Pages placeholder, 3: Font
    cat_id = add_obj(b"<< /Type /Catalog /Pages 2 0 R >>")
    assert cat_id == 1
    pages_placeholder_idx = add_obj(b"")
    assert pages_placeholder_idx == 2
    font_id = add_obj(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")

    page_ids: list[int] = []
    for txt in page_texts:
        safe = txt.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
        stream_data = f"BT /F1 11 Tf 40 740 Td ({safe}) Tj ET".encode("latin-1", errors="replace")
        content_id = add_obj(
            f"<< /Length {len(stream_data)} >>\nstream\n".encode("ascii")
            + stream_data
            + b"\nendstream"
        )
        page_id = add_obj(
            f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 {font_id} 0 R >> >> /Contents {content_id} 0 R >>".encode(
                "ascii"
            )
        )
        page_ids.append(page_id)

    kids_str = " ".join(f"{pid} 0 R" for pid in page_ids)
    objects[pages_placeholder_idx - 1] = f"<< /Type /Pages /Kids [{kids_str}] /Count {len(page_ids)} >>".encode("ascii")

    out = io.BytesIO()
    out.write(b"%PDF-1.4\n")
    offsets: list[int] = [0]
    for idx, body in enumerate(objects, start=1):
        offsets.append(out.tell())
        out.write(f"{idx} 0 obj\n".encode("ascii"))
        out.write(body)
        out.write(b"\nendobj\n")

    xref_pos = out.tell()
    out.write(f"xref\n0 {len(objects) + 1}\n".encode("ascii"))
    out.write(b"0000000000 65535 f \n")
    for off in offsets[1:]:
        out.write(f"{off:010d} 00000 n \n".encode("ascii"))
    out.write(f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n".encode("ascii"))
    return out.getvalue()


def test_full_pdf_20_and_50_pages_extraction_and_final_page_retrieval(authenticated_client):
    # 1. Test 20-page PDF
    pages_20 = [f"Chapter {i}: Section overview number {i}." for i in range(1, 20)]
    pages_20.append("Final page 20 secret launch code is ZEBRA-OMEGA-9021.")
    pdf_20 = _build_minimal_pdf(pages_20)

    up_20 = authenticated_client.post(
        "/api/v1/documents/upload",
        files={"file": ("twenty_pages.pdf", io.BytesIO(pdf_20), "application/pdf")},
    )
    assert up_20.status_code == 200
    d20 = up_20.json()
    assert d20["page_count"] == 20
    assert d20["chunk_count"] >= 20

    # Ask about final page 20
    ask_20 = authenticated_client.post(
        f"/api/v1/documents/{d20['id']}/ask",
        json={"question": "What is the secret launch code ZEBRA-OMEGA-9021 on page 20?"},
    )
    assert ask_20.status_code == 200
    a20 = ask_20.json()
    assert 20 in (a20.get("retrieved_pages") or [])

    # 2. Test 50-page PDF with unique milestones at page 1, page 26, and page 50
    pages_50 = []
    for p in range(1, 51):
        if p == 1:
            pages_50.append("Page 1 Executive Mandate: Project codename is AURORA-START-101.")
        elif p == 26:
            pages_50.append("Page 26 Middle Architecture: Database sharding uses KEYSTONE-MID-505.")
        elif p == 50:
            pages_50.append("Page 50 Closing Appendix: Final audit signoff token is HORIZON-FINAL-999.")
        else:
            pages_50.append(f"Standard operational record for page {p} of 50 covering telemetry.")
    pdf_50 = _build_minimal_pdf(pages_50)

    up_50 = authenticated_client.post(
        "/api/v1/documents/upload",
        files={"file": ("fifty_pages.pdf", io.BytesIO(pdf_50), "application/pdf")},
    )
    assert up_50.status_code == 200
    d50 = up_50.json()
    assert d50["page_count"] == 50
    assert d50["chunk_count"] >= 50

    for page_num, token in [(1, "AURORA-START-101"), (26, "KEYSTONE-MID-505"), (50, "HORIZON-FINAL-999")]:
        res = authenticated_client.post(
            f"/api/v1/documents/{d50['id']}/ask",
            json={"question": f"What token appears for {token}?"},
        )
        assert res.status_code == 200
        body = res.json()
        assert page_num in (body.get("retrieved_pages") or []), f"Expected page {page_num} retrieved for {token}, got {body.get('retrieved_pages')}"


def test_interview_coach_model_answer_has_no_score(authenticated_client):
    res = authenticated_client.post(
        "/api/v1/tools/interview-coach",
        json={
            "role": "Backend Engineer",
            "interview_type": "System Design",
            "question_context": "How does consistent hashing reduce cache rebalancing overhead?",
            "mode": "model_answer",
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["score"] is None
    assert data["suggested_improvements"] is None
    assert data["feedback"] and len(data["feedback"]) > 30


def test_prompt_library_has_all_seven_categories(authenticated_client):
    res = authenticated_client.get("/api/v1/prompts")
    assert res.status_code == 200
    prompts = res.json()["prompts"]
    cats = {p["category"] for p in prompts}
    expected = {
        "Development",
        "Artificial Intelligence & Machine Learning",
        "Education & Learning",
        "Career & Placement",
        "Business & Productivity",
        "Data & Research",
        "Creative & Content",
    }
    assert expected.issubset(cats)
