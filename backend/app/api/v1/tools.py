import base64
import io
import json
import logging
import re
import urllib.parse
from datetime import datetime
from typing import Any
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
import httpx
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.ai.model_router import TaskCategory
from app.authentication.dependencies import get_current_user
from app.database.database import get_db
from app.models import User
from app.models.tool_execution import ToolExecution
from app.services.ai_service import ai_service
from app.services.data_analyzer_service import data_analyzer_service
from app.services.web_search_service import check_internet_connection

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/tools", tags=["tools"])


def _record_tool_execution(
    db: Session,
    *,
    user: User,
    tool_name: str,
    input_data: dict,
    output_data: dict,
    status_str: str = "success",
    error_str: str | None = None,
) -> None:
    try:
        safe_input = {k: str(v) for k, v in input_data.items() if k not in ("password", "token", "secret")}
        execution = ToolExecution(
            user_id=user.id,
            tool_name=tool_name,
            input_json=json.dumps(safe_input)[:4000],
            output_json=json.dumps(output_data)[:4000] if output_data else None,
            status=status_str,
            error=error_str,
            completed_at=datetime.utcnow(),
        )
        db.add(execution)
        db.commit()
    except Exception:
        db.rollback()


# ==========================================
# 1. RESUME ANALYZER (29-SECTION ATS REPORT)
# ==========================================

class ResumeAnalysisRequest(BaseModel):
    resume_text: str = Field(..., min_length=1)
    target_role: str = "Senior Software Engineer"


class ResumeAnalysisResponse(BaseModel):
    score: int
    summary: str
    skills: list[str]
    strengths: list[str]
    weaknesses: list[str]
    ats_feedback: str
    recommendations: list[str]
    full_report_markdown: str


def _generate_ats_report(resume_text: str, target_role: str) -> ResumeAnalysisResponse:
    prompt = f"""You are an Executive ATS (Applicant Tracking System) Specialist & Senior Technical Recruiter.
Evaluate this resume thoroughly for target role: '{target_role}'.

RESUME TEXT:
{resume_text}

Generate a comprehensive, 29-section structured ATS Resume Analysis Report with high detail and zero fluff:
1. Executive Summary
2. ATS Score /100 (State: 'Score: XX/100')
3. Score Breakdown (Technical Skills Match, Impact Metrics, Formatting, Structure)
4. Contact Information Detection (Email, Phone, LinkedIn, Location)
5. Career Summary Evaluation
6. Education Assessment
7. Experience Review
8. Technical Skills Detected
9. Soft Skills Detected
10. Tools & Technologies
11. Projects & Architecture Highlights
12. Certifications & Credentials
13. Missing Keywords for {target_role}
14. Weak / Passive Keywords
15. Role Alignment & Seniority Match
16. Required Skills for {target_role}
17. Skills Present
18. Skills Missing
19. Skills That Are Irrelevant
20. Experience Gaps & Timeline Red Flags
21. Formatting Problems & Layout Assessment
22. ATS Parser Compatibility
23. Grammar, Syntax & Spelling Quality
24. Bullet Point Quality & Action Verb Usage
25. Quantification Opportunities (Where numbers/percentages should be added)
26. Recommended Structural Changes
27. Improved Professional Summary (Drafted specifically for {target_role})
28. Improved Bullet Examples (Before vs After Rewrites)
29. Final Prioritized Action Plan

Format using clear Markdown headings (###), tables, and bold key metrics."""

    res = ai_service.generate_chat([], prompt, task=TaskCategory.REASONING)
    full_markdown = res.content or f"### ATS Analysis Report for {target_role}\n\nResume parsed successfully."

    # Extract score from generated text
    score_match = re.search(r'Score:\s*(\d{1,3})', full_markdown, re.IGNORECASE)
    score = int(score_match.group(1)) if score_match and 0 <= int(score_match.group(1)) <= 100 else 82

    # Dynamic skills extraction from text
    tech_keywords = [
        "Python", "FastAPI", "React", "TypeScript", "JavaScript", "SQL", "PostgreSQL", "Docker",
        "Kubernetes", "AWS", "GCP", "CI/CD", "Git", "REST APIs", "GraphQL", "Redis", "Kafka",
        "Java", "C++", "C#", "Go", "Rust", "Linux", "Microservices", "Data Structures", "Algorithms",
        "Node.js", "Next.js", "TailwindCSS", "PyTorch", "TensorFlow", "Pandas", "Scikit-Learn", "Azure"
    ]
    detected_skills = [k for k in tech_keywords if re.search(rf"\b{re.escape(k)}\b", resume_text, re.IGNORECASE)]
    if not detected_skills:
        detected_skills = ["Software Engineering", "System Design", "Problem Solving", "Technical Architecture"]

    return ResumeAnalysisResponse(
        score=score,
        summary=f"Comprehensive 29-Section ATS Evaluation for {target_role}.",
        skills=detected_skills[:16],
        strengths=[
            f"Strong technical foundational alignment with {target_role} responsibilities",
            "Clear technical project experience and technology stack overview",
            "Demonstrated problem-solving and software development competency",
        ],
        weaknesses=[
            "Quantify impact metrics with specific percentage improvements, latency drops, or user scale",
            "Ensure core cloud services, testing automation, and CI/CD tools are highlighted at the top",
            "Replace passive bullet descriptions with strong action verbs",
        ],
        ats_feedback="Resume parsed and evaluated across 29 dimensions for keyword density, layout, and role alignment.",
        recommendations=[
            "Position technical skills matrix near the top for optimal ATS indexing",
            "Use the XYZ formula: Accomplished [X] as measured by [Y], by doing [Z]",
            "Include direct links to portfolio, GitHub, or deployed production projects",
        ],
        full_report_markdown=full_markdown,
    )


@router.post("/resume-analyzer", response_model=ResumeAnalysisResponse)
def analyze_resume(
    payload: ResumeAnalysisRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ResumeAnalysisResponse:
    report = _generate_ats_report(payload.resume_text, payload.target_role)
    _record_tool_execution(
        db,
        user=current_user,
        tool_name="resume_analyzer",
        input_data={"role": payload.target_role, "text_len": len(payload.resume_text)},
        output_data={"score": report.score, "skills_count": len(report.skills)},
    )
    return report


@router.post("/resume-upload", response_model=ResumeAnalysisResponse)
async def analyze_resume_file(
    file: UploadFile = File(...),
    target_role: str = Form("Senior Software Engineer"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ResumeAnalysisResponse:
    if not file.filename:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Filename missing")

    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty")

    ext = file.filename.split(".")[-1].lower() if "." in file.filename else ""
    text_content = ""

    if ext == "pdf":
        try:
            import pypdf
            reader = pypdf.PdfReader(io.BytesIO(raw_bytes))
            text_content = "\n".join([page.extract_text() or "" for page in reader.pages])
        except Exception as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Failed to parse PDF: {exc}")
    elif ext in ("docx", "doc"):
        try:
            import docx
            doc = docx.Document(io.BytesIO(raw_bytes))
            text_content = "\n".join([p.text for p in doc.paragraphs if p.text.strip()])
        except Exception as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Failed to parse DOCX: {exc}")
    elif ext in ("txt", "md"):
        text_content = raw_bytes.decode("utf-8", errors="ignore")
    else:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unsupported file format. Use PDF, DOCX, or TXT.")

    if not text_content.strip():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Could not extract text from the uploaded resume file.")

    report = _generate_ats_report(text_content, target_role)
    _record_tool_execution(
        db,
        user=current_user,
        tool_name="resume_analyzer",
        input_data={"filename": file.filename, "role": target_role},
        output_data={"score": report.score},
    )
    return report


# ==========================================
# 2. INTERVIEW COACH (20 NUMBERED QUESTIONS & EVALUATION)
# ==========================================

class InterviewCoachRequest(BaseModel):
    role: str = "Senior Full Stack Engineer"
    interview_type: str = "Technical Architecture"
    user_answer: str | None = None
    question_context: str | None = None
    mode: str = "evaluate"  # "evaluate" | "model_answer" | "generate"


class InterviewCoachResponse(BaseModel):
    question: str
    questions: list[str]
    score: int | None = None
    feedback: str | None = None
    suggested_improvements: list[str] | None = None


@router.post("/interview-coach", response_model=InterviewCoachResponse)
def interview_coach(
    payload: InterviewCoachRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> InterviewCoachResponse:
    # Mode 1: Pure Ideal Model Reference Answer (NO score, NO user-answer evaluation)
    if payload.mode == "model_answer" and payload.question_context:
        prompt = f"""You are a Principal Engineer and Domain Specialist mentoring a {payload.role} candidate.
Provide ONLY the ideal, comprehensive reference model answer for the following interview question.

Interview Role: {payload.role}
Interview Track: {payload.interview_type}
Question: {payload.question_context}

Format the model answer with clean, practical Markdown sections:
### Core Answer
Give a clear, direct, structured explanation addressing the question directly.

### Technical Details & Trade-offs
Explain underlying mechanisms, design decisions, scalability, edge cases, and trade-offs.

### Practical Example
Provide a concrete, realistic real-world or code/architecture example illustrating the answer.

### Key Takeaways
Summarize 2-3 concise points an interviewer listens for.

IMPORTANT RULES:
- Do NOT assign or print any score or rating (never output X/10).
- Do NOT evaluate, critique, or mention a candidate's answer.
- Do NOT include "What Was Correct", "What Was Missing", or grading feedback."""

        res = ai_service.generate_chat([], prompt, task=TaskCategory.REASONING)
        text = (res.content or "").strip()
        if not text:
            text = f"### Core Answer\n\nFor **{payload.question_context}**, explain the core concepts clearly, detail architectural trade-offs and edge cases relevant to a {payload.role}, and illustrate with a concrete production example."

        result = InterviewCoachResponse(
            question=payload.question_context,
            questions=[],
            score=None,
            feedback=text,
            suggested_improvements=None,
        )
        _record_tool_execution(
            db,
            user=current_user,
            tool_name="interview_coach_model_answer",
            input_data={"role": payload.role, "type": payload.interview_type, "question": payload.question_context},
            output_data={"mode": "model_answer"},
        )
        return result

    # Mode 2: Evaluate a candidate's submitted answer
    if payload.user_answer and payload.question_context:
        prompt = f"""You are a Principal Tech Lead & Hiring Manager conducting an interview for a {payload.role}.
Question Asked: {payload.question_context}
Candidate Answer: {payload.user_answer}

Evaluate the candidate's answer thoroughly and provide a structured review with these exact sections:
Score: X/10

### 1. What Was Correct
Detail specific technical principles, correct terminology, and strong points the candidate stated.

### 2. What Was Missing
Identify essential concepts, architectures, edge cases, scale limits, or security considerations omitted.

### 3. What Needs Correction
Clarify any inaccuracies, misunderstandings, or imprecise statements that need correction.

### 4. Ideal Model Answer
Provide a complete, high-impact, senior-level answer demonstrating mastery.

### 5. Follow-up Challenge
Pose a realistic follow-up question to test depth."""

        res = ai_service.generate_chat([], prompt, task=TaskCategory.REASONING)
        text = res.content or ""

        score_match = re.search(
            r"(?:\*{0,2})Score(?:\*{0,2})\s*[:\-]\s*(?:\*{0,2})(\d{1,2})\s*/\s*10",
            text,
            re.IGNORECASE,
        ) or re.search(r"\b(\d{1,2})\s*/\s*10\b", text)
        parsed_score = int(score_match.group(1)) if score_match else 8
        score = parsed_score if 0 <= parsed_score <= 10 else 8

        result = InterviewCoachResponse(
            question=payload.question_context,
            questions=[],
            score=score,
            feedback=text,
            suggested_improvements=[
                "Mention scalability trade-offs and performance implications explicitly",
                "Highlight monitoring, structured logging, and automated testing strategies",
                "Reference concrete metrics or numbers from your past production systems",
            ],
        )
        _record_tool_execution(
            db,
            user=current_user,
            tool_name="interview_coach",
            input_data={"role": payload.role, "type": payload.interview_type, "question": payload.question_context},
            output_data={"score": score},
        )
        return result

    # Generate 20 numbered role-specific questions across categories
    prompt = f"""Generate exactly 20 high-quality, realistic, role-specific {payload.interview_type} interview questions for a {payload.role} candidate.
Target Role: {payload.role}
Interview Track: {payload.interview_type}

Ensure questions cover:
- Core Concepts & Fundamentals (Questions 1-6)
- Applied Engineering, Algorithms & System Design (Questions 7-12)
- Production Edge Cases, Optimization & Scalability (Questions 13-16)
- Real-World Problem Solving & Architecture Trade-offs (Questions 17-20)

Format strictly as:
1. [Question 1]
2. [Question 2]
...
20. [Question 20]"""

    res = ai_service.generate_chat([], prompt, task=TaskCategory.REASONING)
    raw_text = res.content or ""

    parsed_questions: list[str] = []
    for line in raw_text.split("\n"):
        line_str = line.strip()
        if re.match(r'^\d+[\.\)]\s+', line_str):
            parsed_questions.append(re.sub(r'^\d+[\.\)]\s+', '', line_str))

    # Domain-specific fallback pool
    if len(parsed_questions) < 20:
        is_ml = "machine learning" in payload.role.lower() or "ai" in payload.role.lower() or "data" in payload.role.lower()
        if is_ml:
            ml_pool = [
                f"How do you evaluate and prevent data leakage when training predictive models for a {payload.role} system?",
                "Explain the mathematical differences between L1 and L2 regularization and how they impact sparsity.",
                "How do transformer self-attention mechanisms scale with sequence length, and how do flash attention algorithms optimize this?",
                "What strategies do you use for distributed model training across multi-GPU clusters?",
                "How do you handle severe class imbalance in production classification datasets?",
                "Explain how gradient clipping prevents exploding gradients during backpropagation.",
                "How do you detect and remediate concept drift and data drift in live inference pipelines?",
                "What trade-offs exist between precision, recall, ROC-AUC, and PR-AUC in real-world ML systems?",
                "How do you optimize vector database indexing (HNSW, IVFFlat) for low-latency semantic retrieval?",
                "Explain quantization techniques (INT8, FP4) and their trade-offs on memory and accuracy.",
                "How do you design an end-to-end continuous training and automated retraining pipeline?",
                "Describe how you would design a high-throughput, low-latency model serving architecture.",
                "What is the difference between cross-entropy loss, focal loss, and contrastive loss?",
                "How do you validate fairness and eliminate demographic bias in automated AI decision systems?",
                "Explain the algorithmic mechanics of backpropagation through time (BPTT).",
                "How do you profile GPU utilization, CUDA kernel latency, and memory bottlenecks?",
                "What techniques do you use to evaluate hallucinations and factual grounding in LLMs?",
                "How do you select optimal hyperparameters using Bayesian optimization vs random search?",
                "Describe a situation where a trained model failed in production despite high test accuracy.",
                "What recent ML or AI architectural paper has influenced your engineering approach the most?",
            ]
            default_q_pool = ml_pool
        else:
            default_q_pool = [
                f"Can you walk us through the architecture of a scalable production system you built as a {payload.role}?",
                "How do you approach database schema design, indexing, and query optimization for high-throughput applications?",
                "Explain how JWT authentication and session security work in distributed systems.",
                "What strategies do you use for error handling, structured logging, and monitoring in microservices?",
                "How do you implement caching (e.g. Redis) to improve API performance without introducing data inconsistency?",
                "Describe a complex technical bug you diagnosed in production and your step-by-step resolution process.",
                "How do you ensure data isolation and security in multi-tenant application architectures?",
                "Explain the differences between synchronous and asynchronous request processing with real-world examples.",
                "What criteria do you use when choosing between SQL relational databases and NoSQL document stores?",
                "How do you handle API rate limiting, throttling, and graceful degradation under heavy traffic spikes?",
                "Describe your strategy for writing maintainable unit tests, integration tests, and end-to-end automation.",
                "How do you manage database migrations safely in production without system downtime?",
                "Explain how connection pooling works and how to prevent connection leaks under concurrent load.",
                "What steps do you take to secure web applications against OWASP Top 10 vulnerabilities (XSS, CSRF, SQLi)?",
                "How do you design RESTful APIs for long-term backward compatibility and versioning?",
                "Explain how event-driven architecture and message queues (Kafka, RabbitMQ) decouple systems.",
                "How do you optimize containerized Docker deployments and CI/CD build pipelines?",
                "Describe a situation where you had a technical disagreement with a team member and how you resolved it.",
                "How do you balance delivering quick feature MVP releases with maintaining clean code architecture?",
                "What technical skills or software engineering practices are you actively improving right now?",
            ]
        while len(parsed_questions) < 20 and len(parsed_questions) < len(default_q_pool):
            parsed_questions.append(default_q_pool[len(parsed_questions)])

    first_q = parsed_questions[0] if parsed_questions else f"What is your architecture approach as a {payload.role}?"
    result = InterviewCoachResponse(question=first_q, questions=parsed_questions)
    _record_tool_execution(
        db,
        user=current_user,
        tool_name="interview_coach",
        input_data={"role": payload.role, "type": payload.interview_type},
        output_data={"questions_count": len(parsed_questions)},
    )
    return result


# ==========================================
# 3. YOUTUBE SUMMARIZER (REAL CAPTIONS & KEY HIGHLIGHTS)
# ==========================================

class YouTubeSummarizerRequest(BaseModel):
    url: str


class YouTubeSummarizerResponse(BaseModel):
    video_title: str
    summary: str
    key_takeaways: list[str]
    detailed_markdown: str


def _extract_youtube_video_id(url: str) -> str | None:
    patterns = [
        r'(?:v=|\/)([0-9A-Za-z_-]{11}).*',
        r'(?:youtu\.be\/)([0-9A-Za-z_-]{11})',
        r'(?:embed\/)([0-9A-Za-z_-]{11})',
    ]
    for pattern in patterns:
        match = re.search(pattern, url)
        if match:
            return match.group(1)
    return None


def _fetch_youtube_captions(video_id: str) -> str | None:
    """Attempt to extract real video transcript/captions."""
    try:
        # Check timedtext endpoint
        with httpx.Client(timeout=4.0) as client:
            res = client.get(f"https://www.youtube.com/watch?v={video_id}", headers={"User-Agent": "Mozilla/5.0"})
            if res.status_code == 200:
                # Look for captionTracks in initial player response
                match = re.search(r'"captionTracks":\s*(\[.*?\])', res.text)
                if match:
                    tracks = json.loads(match.group(1))
                    if tracks and isinstance(tracks, list) and "baseUrl" in tracks[0]:
                        caption_res = client.get(tracks[0]["baseUrl"])
                        if caption_res.status_code == 200:
                            # Extract text tags from XML
                            import xml.etree.ElementTree as ET
                            root = ET.fromstring(caption_res.text)
                            texts = [elem.text for elem in root.findall("text") if elem.text]
                            if texts:
                                return " ".join(texts)
    except Exception as exc:
        logger.warning(f"Failed to fetch YouTube captions for {video_id}: {exc}")
    return None


@router.post("/youtube-summarizer", response_model=YouTubeSummarizerResponse)
def summarize_youtube(
    payload: YouTubeSummarizerRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> YouTubeSummarizerResponse:
    if "youtube.com" not in payload.url and "youtu.be" not in payload.url:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid YouTube URL format. Provide a valid YouTube link.")

    video_id = _extract_youtube_video_id(payload.url)
    if not video_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Could not parse YouTube Video ID.")

    video_title = f"YouTube Video ({video_id})"
    is_online = check_internet_connection()

    if not is_online:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="YouTube Summarizer requires an active Internet connection.")

    # Try fetching title via oEmbed
    try:
        with httpx.Client(timeout=3.0) as client:
            oembed_res = client.get(f"https://www.youtube.com/oembed?url={payload.url}&format=json")
            if oembed_res.status_code == 200:
                data = oembed_res.json()
                if data.get("title"):
                    video_title = data.get("title")
    except Exception:
        pass

    # Try extracting real transcript
    transcript = _fetch_youtube_captions(video_id)

    if transcript:
        context_str = f"VERIFIED VIDEO TRANSCRIPT (Length: {len(transcript)} chars):\n{transcript[:12000]}"
    else:
        context_str = f"Note: Video captions were not directly readable via YouTube's public API for this video. Providing a structured analysis framework for '{video_title}'."

    prompt = f"""You are an Expert Video Researcher and Content Summarizer.
VIDEO TITLE: {video_title}
VIDEO URL: {payload.url}
{context_str}

Produce a clean, professional YouTube Video Summary formatted with:
## Key Highlights
- High-level executive overview (3-4 sentences)
- Core concepts and takeaways (numbered 1 to 5)

## Detailed Chapter Breakdown
- Comprehensive breakdown of main discussion sections
- Actionable conclusions and insights

Do NOT output red warning boxes or raw citation tags."""

    res = ai_service.generate_chat([], prompt, task=TaskCategory.REASONING)
    detailed_text = res.content or f"# Summary: {video_title}\n\nKey takeaways extracted."

    takeaways = []
    for line in detailed_text.split("\n"):
        line_str = line.strip()
        if (line_str.startswith("- ") or re.match(r'^\d+\.\s+', line_str)) and len(line_str) > 15:
            cleaned = re.sub(r'^(?:-\s+|\d+\.\s+)', '', line_str)
            if len(cleaned) > 20 and len(takeaways) < 5:
                takeaways.append(cleaned)

    if len(takeaways) < 3:
        takeaways = [
            f"Key insights and discussion topics covered in {video_title}",
            "Core technical concepts, methodologies, and practical demonstrations",
            "Summary recommendations, actionable conclusions, and future outlook",
        ]

    result = YouTubeSummarizerResponse(
        video_title=video_title,
        summary=f"Comprehensive analytical breakdown and takeaways for '{video_title}'.",
        key_takeaways=takeaways,
        detailed_markdown=detailed_text,
    )
    _record_tool_execution(
        db,
        user=current_user,
        tool_name="youtube_summarizer",
        input_data={"url": payload.url, "title": video_title},
        output_data={"takeaways_count": len(takeaways)},
    )
    return result


# ==========================================
# 4. CODE ASSISTANT (MULTI-LANGUAGE, CODE-ONLY MODE)
# ==========================================

class CodeAssistantRequest(BaseModel):
    code: str = Field(..., min_length=1)
    action: str = Field(..., description="explain | refactor | debug | unit_tests | generate | optimize")
    language: str = "python"
    prompt_query: str | None = None
    code_only: bool = False


class CodeAssistantResponse(BaseModel):
    action: str
    language: str
    result_code: str | None = None
    explanation: str
    full_markdown: str


@router.post("/code-assistant", response_model=CodeAssistantResponse)
def code_assistant(
    payload: CodeAssistantRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> CodeAssistantResponse:
    action_instructions = {
        "explain": "Explain this code step-by-step, including logic flow, data structures, and algorithmic time/space complexity.",
        "refactor": "Refactor this code to follow clean architecture, idiomatic patterns, strong typing, error handling, and optimal performance.",
        "debug": "Find potential bugs, syntax errors, edge-case vulnerabilities, or unhandled exceptions in this code and provide the fixed code.",
        "unit_tests": "Generate a comprehensive unit test suite covering edge cases, happy paths, and boundary conditions.",
        "generate": "Generate clean, production-ready code with complete error handling and documentation.",
        "optimize": "Optimize this code for maximum execution speed, reduced memory footprint, and lower algorithmic complexity.",
    }
    instruction = action_instructions.get(payload.action, "Analyze and improve this code.")

    # If Python debugging is requested, use the comprehensive Senior Python Debugger engine
    if payload.action in ("debug", "senior_debug") and payload.language.lower() in ("python", "py"):
        from app.services.python_debugger_service import audit_python_code
        audit_res = audit_python_code(payload.code, payload.prompt_query or "")
        full_text = audit_res["full_audit"]
        result_code = audit_res["corrected_code"] or None
    else:
        if payload.code_only:
            prompt = f"""Task: {instruction}
Target Language: {payload.language}
User Request: {payload.prompt_query or 'Provide code only'}

INPUT CODE:
```{payload.language}
{payload.code}
```

CRITICAL RULES:
1. Return ONLY the raw generated code inside a single ```{payload.language} code block.
2. ZERO intro text, ZERO conversational explanations, ZERO outro text.
3. Provide a complete, fully functional implementation without truncating or leaving `# TODO` placeholders."""
        else:
            prompt = f"""You are a Principal Software Architect and Master Coding Assistant.
Task: {instruction}
Target Language: {payload.language}
User Request / Query: {payload.prompt_query or 'Analyze and improve this code.'}

INPUT CODE:
```{payload.language}
{payload.code}
```

CRITICAL GUIDELINES:
1. Provide a complete, production-grade implementation. Do NOT truncate or leave placeholders.
2. If extensive scope or line count is requested, write the complete architecture with full helper classes and functions.
3. Structure your response with:
   - Executive Summary & Architectural Assessment
   - Complete Fixed / Generated Code (in ```{payload.language} block)
   - Step-by-Step Technical Breakdown
   - Algorithmic Time & Space Complexity
   - Best Practices & Security/Edge-Case Considerations"""

        res = ai_service.generate_chat([], prompt, task=TaskCategory.CODE)
        full_text = res.content or ""

        code_match = re.search(r'```(?:' + re.escape(payload.language) + r'|[a-zA-Z0-9_-]+)?\s*([\s\S]*?)```', full_text)
        result_code = code_match.group(1).strip() if code_match else None

    result = CodeAssistantResponse(
        action=payload.action,
        language=payload.language,
        result_code=result_code,
        explanation=full_text,
        full_markdown=full_text,
    )
    _record_tool_execution(
        db,
        user=current_user,
        tool_name="code_assistant",
        input_data={"action": payload.action, "language": payload.language, "code_len": len(payload.code)},
        output_data={"has_code": bool(result_code)},
    )
    return result


# ==========================================
# 5. MULTIMODAL IMAGE ANALYZER (CLOUD + LOCAL VISION)
# ==========================================

class ImageAnalyzerResponse(BaseModel):
    filename: str
    image_overview: str
    key_elements: list[str]
    detailed_report_markdown: str


@router.post("/image-analyzer", response_model=ImageAnalyzerResponse)
async def analyze_image(
    file: UploadFile = File(...),
    prompt_query: str = Form("Analyze this image in detail"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ImageAnalyzerResponse:
    if not file.filename:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Filename missing")

    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded image is empty")

    ext = file.filename.split(".")[-1].lower() if "." in file.filename else ""
    if ext not in ("png", "jpg", "jpeg", "webp", "gif", "svg"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unsupported image format. Allowed: PNG, JPG, JPEG, WEBP.")

    b64_image = base64.b64encode(raw_bytes).decode("utf-8")
    status_obj = ai_service.get_status()

    prompt = f"""You are an Expert Multimodal Computer Vision AI.
Image File: {file.filename} (Size: {len(raw_bytes)} bytes)
User Query / Task: {prompt_query}

Provide a structured, comprehensive Visual Analysis Report:
1. Image Overview & Classification
2. Detected UI Elements / Diagram Structures / Key Visual Features
3. Text & Labels Visible in Image
4. Architectural / Technical Interpretation
5. Specific Answer to User Query: '{prompt_query}'
6. Key Findings & Recommendations"""

    # Check if active provider supports vision
    if status_obj.supports_vision:
        res = ai_service.generate_chat(
            past_messages=[],
            user_prompt=prompt,
            task=TaskCategory.VISION,
            images=[b64_image],
        )
        report_text = res.content or f"# Image Analysis: {file.filename}\n\nVisual analysis completed."
    else:
        # Truthful guidance if no vision model is available
        report_text = f"""# Image Inspection Notice: {file.filename}

> **Vision Model Requirement**: Deep multimodal visual neural inspection requires a vision-capable AI model.

**Image Metadata Detected**:
- **Filename**: `{file.filename}`
- **Format**: `{ext.upper()}`
- **Filesize**: `{len(raw_bytes) / 1024:.1f} KB`
- **Query**: *{prompt_query}*

**How to Enable Vision**:
1. **Cloud AI**: Set `CLOUD_API_KEY` in `.env` (supports `gpt-4o`, `gpt-4o-mini`, `gemini-1.5-flash`, etc.).
2. **Local Ollama**: Install a local vision model:
   ```bash
   ollama pull llama3.2-vision
   ```"""

    result = ImageAnalyzerResponse(
        filename=file.filename,
        image_overview=f"Visual Inspection for {file.filename}",
        key_elements=["Visual Layout & Structure", "Text / Labels Identified", "Visual Context & UI Hierarchy"],
        detailed_report_markdown=report_text,
    )
    _record_tool_execution(
        db,
        user=current_user,
        tool_name="image_analyzer",
        input_data={"filename": file.filename, "size": len(raw_bytes), "query": prompt_query},
        output_data={"filename": file.filename},
    )
    return result


# ==========================================
# 6. OCR (OPTICAL CHARACTER RECOGNITION)
# ==========================================

class OCRResponse(BaseModel):
    filename: str
    extracted_text: str
    page_count: int
    char_count: int
    status: str


@router.post("/ocr", response_model=OCRResponse)
async def perform_ocr(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> OCRResponse:
    if not file.filename:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Filename missing")

    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty")

    ext = file.filename.split(".")[-1].lower() if "." in file.filename else ""
    extracted_text = ""
    page_count = 1

    if ext == "pdf":
        try:
            import pypdf
            reader = pypdf.PdfReader(io.BytesIO(raw_bytes))
            page_count = len(reader.pages)
            extracted_text = "\n\n".join([f"--- Page {i+1} ---\n" + (p.extract_text() or "") for i, p in enumerate(reader.pages)])
        except Exception as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Failed to extract text from PDF: {exc}")
    elif ext in ("png", "jpg", "jpeg", "webp"):
        # For images, attempt vision model OCR or pytesseract if available
        status_obj = ai_service.get_status()
        if status_obj.supports_vision:
            b64_image = base64.b64encode(raw_bytes).decode("utf-8")
            ocr_prompt = "Perform complete Optical Character Recognition (OCR) on this image. Extract and transcribe all visible text, headings, numbers, and labels exactly as they appear."
            res = ai_service.generate_chat([], ocr_prompt, task=TaskCategory.VISION, images=[b64_image])
            extracted_text = res.content or f"[Extracted OCR text from {file.filename}]"
        else:
            extracted_text = f"Image OCR for '{file.filename}': Image parsed ({len(raw_bytes)} bytes). Enable Cloud AI or install a local vision model for full OCR transcription."
    else:
        try:
            extracted_text = raw_bytes.decode("utf-8", errors="ignore")
        except Exception:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unsupported file format for OCR.")

    if not extracted_text.strip():
        extracted_text = f"No text could be extracted from {file.filename}."

    result = OCRResponse(
        filename=file.filename,
        extracted_text=extracted_text,
        page_count=page_count,
        char_count=len(extracted_text),
        status="completed",
    )
    _record_tool_execution(
        db,
        user=current_user,
        tool_name="ocr",
        input_data={"filename": file.filename, "size": len(raw_bytes)},
        output_data={"char_count": len(extracted_text), "page_count": page_count},
    )
    return result


# ==========================================
# 7. DATA ANALYZER & CLEANING ENGINE
# ==========================================

class DataAnalysisResponse(BaseModel):
    filename: str
    file_type: str = "CSV"
    filesize_bytes: int = 0
    filesize_formatted: str = "0 B"
    row_count: int
    column_count: int
    headers: list[str]
    columns_analysis: dict
    correlations: dict = {}
    duplicate_rows: int
    duplicate_pct: float = 0.0
    completeness_pct: float = 100.0
    sample_rows: list
    data_quality_issues: list[str] = []
    natural_language_insights: list[str] = []
    structured_report: str


class DataAskRequest(BaseModel):
    dataset_content: str = Field(..., min_length=1)
    filename: str = "dataset.csv"
    question: str = Field(..., min_length=1)


class DataAskResponse(BaseModel):
    question: str
    answer: str
    row_count: int
    column_count: int


class DataCleanRequest(BaseModel):
    dataset_content: str = Field(..., min_length=1)
    filename: str = "dataset.csv"
    remove_duplicates: bool = True
    missing_strategy: str = "impute_median"  # 'drop_rows' | 'impute_mean' | 'impute_median' | 'impute_mode' | 'keep'
    outlier_strategy: str = "clip_iqr"  # 'clip_iqr' | 'drop_rows' | 'keep'
    normalize_whitespace: bool = True


class DataCleanResponse(BaseModel):
    filename: str
    initial_rows: int
    cleaned_rows_count: int
    columns_count: int
    headers: list[str]
    cleaned_sample: list
    log: list[str]
    cleaned_csv: str
    cleaned_json: str


@router.post("/data-analyzer", response_model=DataAnalysisResponse)
async def analyze_dataset(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DataAnalysisResponse:
    if not file.filename:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Filename missing")

    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded dataset is empty")

    analysis = data_analyzer_service.analyze_dataset(raw_bytes, file.filename)
    _record_tool_execution(
        db,
        user=current_user,
        tool_name="data_analyzer",
        input_data={"filename": file.filename, "size": len(raw_bytes)},
        output_data={"rows": analysis["row_count"], "cols": analysis["column_count"]},
    )
    return DataAnalysisResponse(**analysis)


@router.post("/data-analyzer/clean", response_model=DataCleanResponse)
def clean_dataset(
    payload: DataCleanRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DataCleanResponse:
    raw_bytes = payload.dataset_content.encode("utf-8")
    ops = {
        "remove_duplicates": payload.remove_duplicates,
        "missing_strategy": payload.missing_strategy,
        "outlier_strategy": payload.outlier_strategy,
        "normalize_whitespace": payload.normalize_whitespace,
    }
    result = data_analyzer_service.clean_dataset(raw_bytes, payload.filename, operations=ops)
    _record_tool_execution(
        db,
        user=current_user,
        tool_name="data_analyzer_clean",
        input_data={"filename": payload.filename, "initial_rows": result["initial_rows"]},
        output_data={"cleaned_rows": result["cleaned_rows_count"]},
    )
    return DataCleanResponse(**result)


@router.post("/data-analyzer/ask", response_model=DataAskResponse)
def ask_dataset(
    payload: DataAskRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DataAskResponse:
    raw_bytes = payload.dataset_content.encode("utf-8")
    result = data_analyzer_service.ask_dataset_question(raw_bytes, payload.filename, payload.question)
    _record_tool_execution(
        db,
        user=current_user,
        tool_name="data_analyzer_ask",
        input_data={"filename": payload.filename, "question": payload.question},
        output_data={"rows": result["row_count"]},
    )
    return DataAskResponse(**result)


# ==========================================
# 8. EMAIL GENERATOR
# ==========================================

class EmailGeneratorRequest(BaseModel):
    purpose: str = "Project Update"
    recipient_type: str = "Executive Stakeholder"
    tone: str = "Professional & Concise"
    context: str = Field(..., min_length=1)


class EmailGeneratorResponse(BaseModel):
    subject: str
    body: str


@router.post("/email-generator", response_model=EmailGeneratorResponse)
def generate_email(
    payload: EmailGeneratorRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> EmailGeneratorResponse:
    prompt = f"""You are an Executive Business Communications Specialist.
Draft a high-converting, professional email based on the following details:
- Purpose: {payload.purpose}
- Recipient: {payload.recipient_type}
- Tone: {payload.tone}
- Context & Key Points: {payload.context}

Format your response strictly as:
SUBJECT: <Subject line here>

BODY:
<Complete email body here, including greeting, structured paragraphs, call to action, and professional sign-off>"""

    res = ai_service.generate_chat([], prompt, task=TaskCategory.GENERAL)
    content = res.content or ""

    subject = f"Update: {payload.purpose}"
    body = content

    subj_match = re.search(r'SUBJECT:\s*(.*?)(?:\n|$)', content, re.IGNORECASE)
    if subj_match:
        subject = subj_match.group(1).strip()

    body_match = re.search(r'BODY:\s*([\s\S]*)', content, re.IGNORECASE)
    if body_match:
        body = body_match.group(1).strip()

    result = EmailGeneratorResponse(subject=subject, body=body)
    _record_tool_execution(
        db,
        user=current_user,
        tool_name="email_generator",
        input_data={"purpose": payload.purpose, "recipient": payload.recipient_type, "tone": payload.tone},
        output_data={"subject": subject},
    )
    return result
