from sqlalchemy.orm import Session

from app.models import User
from app.models.prompt_template import PromptTemplate

CURATED_CATEGORIES = [
    "Development",
    "Artificial Intelligence & Machine Learning",
    "Education & Learning",
    "Career & Placement",
    "Business & Productivity",
    "Data & Research",
    "Creative & Content",
]

LEGACY_TITLES = {
    "Clean Code Refactor",
    "Comprehensive Unit Test Suite",
    "System Architecture Review",
    "Executive Summary Generator",
    "Mock Interview Question Suite",
}

DEFAULT_PROMPTS = [
    # 1. Development
    {
        "title": "Code Review & Production Refactor",
        "description": "Use case: Refactor functions into modular, strictly typed production code with bottleneck checks. | Level: Intermediate",
        "category": "Development",
        "prompt_text": "Act as a principal software engineer. Review and refactor the following [Language] code for maintainability, explicit type safety, shallow nesting, edge-case guards, and optimal time/space complexity. Explain the key fixes briefly.\n\n```[Language]\n[Paste Code Here]\n```",
    },
    {
        "title": "Root-Cause Debugging & Fix Plan",
        "description": "Use case: Diagnose runtime stack traces, race conditions, or API errors with minimal reproducible fixes. | Level: Intermediate",
        "category": "Development",
        "prompt_text": "Analyze this bug report and traceback for [Component/Service]. Identify the root cause, list 2-3 candidate failure mechanisms ranked by likelihood, and provide a minimal, testable patch.\n\nError / Stack Trace:\n[Paste Error]\n\nRelevant Code:\n[Paste Snippet]",
    },
    {
        "title": "REST API Contract & Pytest Suite",
        "description": "Use case: Design clean API schemas and generate edge-case pytest coverage for backend endpoints. | Level: Advanced",
        "category": "Development",
        "prompt_text": "Given the endpoint requirements below for [Feature Name], design the Pydantic request/response schemas, HTTP status codes, and a pytest suite covering valid flows, auth isolation, validation errors, and empty inputs.\n\nRequirements:\n[Describe Endpoint]",
    },

    # 2. Artificial Intelligence & Machine Learning
    {
        "title": "RAG Pipeline Architecture & Evaluation",
        "description": "Use case: Design chunking, hybrid retrieval, re-ranking, and citation grounding metrics for document Q&A. | Level: Advanced",
        "category": "Artificial Intelligence & Machine Learning",
        "prompt_text": "Design an end-to-end Retrieval-Augmented Generation pipeline for [Document Corpus Type] with average document length [Page Count] pages. Specify chunk size/overlap, embedding model choice, hybrid lexical+vector scoring, hallucination mitigation, and Faithfulness/Recall@K evaluation metrics.",
    },
    {
        "title": "ML Model Error Analysis & Feature Tuning",
        "description": "Use case: Diagnose overfitting, data leakage, and precision-recall trade-offs on tabular or NLP datasets. | Level: Intermediate",
        "category": "Artificial Intelligence & Machine Learning",
        "prompt_text": "We are training a [Model Architecture] model for [Prediction Task]. Current metrics: [Train Score] vs [Validation Score]. Inspect potential data leakage sources, class imbalance remedies, hyperparameter priorities, and calibration steps.",
    },
    {
        "title": "Prompt & Agent Evaluation Rubric",
        "description": "Use case: Create deterministic test cases and structured grading rubrics for LLM feature workflows. | Level: Beginner",
        "category": "Artificial Intelligence & Machine Learning",
        "prompt_text": "Build an automated evaluation rubric for an LLM workflow performing [Task Name]. Include 8 adversarial test cases (prompt injection, missing context, contradictory input), expected outputs, and pass/fail scoring criteria.",
    },

    # 3. Education & Learning
    {
        "title": "First-Principles Concept Deep Dive",
        "description": "Use case: Master complex technical or scientific topics from foundational intuition to mathematical rigor. | Level: Beginner",
        "category": "Education & Learning",
        "prompt_text": "Teach me [Topic] from first principles at a [Beginner/Intermediate/Advanced] level. Start with core intuition, walk through a concrete visual or numerical example, compare it against common misconceptions, and finish with 3 self-check questions.",
    },
    {
        "title": "Structured 14-Day Study Roadmap",
        "description": "Use case: Turn a syllabus or skill goal into a daily active-recall and hands-on practice schedule. | Level: Beginner",
        "category": "Education & Learning",
        "prompt_text": "Create a focused 14-day study plan to master [Subject/Skill] with [Hours Per Day] hours available daily. Group into daily concepts, hands-on mini exercises, and milestone checkpoints.",
    },
    {
        "title": "Guided Problem Walkthrough (Hint Mode)",
        "description": "Use case: Practice solving coding, math, or engineering problems step by step without spoilers. | Level: Intermediate",
        "category": "Education & Learning",
        "prompt_text": "Help me solve this [Topic] problem through guided Socratic hints rather than revealing the final answer upfront. Ask me one guiding question at a time and verify my reasoning.\n\nProblem:\n[Paste Problem Statement]",
    },

    # 4. Career & Placement
    {
        "title": "ATS Resume Impact Bullet Rewriter",
        "description": "Use case: Transform vague resume duties into quantified, ATS-aligned engineering or analyst achievements. | Level: Beginner",
        "category": "Career & Placement",
        "prompt_text": "Rewrite these resume experience bullets for a [Target Role] application using Action + Context + Measurable Impact without inventing false metrics. Highlight alignment gaps against the job description.\n\nBullets:\n[Paste Current Bullets]\n\nJob Description:\n[Paste JD Keywords]",
    },
    {
        "title": "System Design Interview Walkthrough",
        "description": "Use case: Practice structuring 45-minute architecture interviews covering capacity, storage, and failure modes. | Level: Advanced",
        "category": "Career & Placement",
        "prompt_text": "Walk through a senior-level System Design interview answer for designing [System e.g. Distributed Notification Engine] handling [Scale e.g. 50M DAU]. Cover functional requirements, APIs, data schema, bottlenecks, caching, and fault tolerance.",
    },
    {
        "title": "Behavioral STAR Story Polisher",
        "description": "Use case: Structure leadership, conflict-resolution, or incident ownership stories into concise STAR responses. | Level: Intermediate",
        "category": "Career & Placement",
        "prompt_text": "Convert my raw project notes below into a tight 2-minute STAR (Situation, Task, Action, Result) behavioral interview answer demonstrating [Competency e.g. Ownership / Cross-team Alignment].\n\nNotes:\n[Paste Experience Notes]",
    },

    # 5. Business & Productivity
    {
        "title": "Product Requirements Document (PRD) Blueprint",
        "description": "Use case: Convert rough product ideas into a crisp specification with scope, user flows, and success metrics. | Level: Intermediate",
        "category": "Business & Productivity",
        "prompt_text": "Draft a concise PRD for [Feature / Product Name] targeting [User Persona]. Include Problem Statement, Goals & Non-Goals, Core User Flows, Technical Dependencies, Risks, and Measurable Launch KPIs.",
    },
    {
        "title": "Executive Status Brief & Risk Memo",
        "description": "Use case: Summarize multi-week project progress, blockers, and decisions cleanly for leadership. | Level: Beginner",
        "category": "Business & Productivity",
        "prompt_text": "Turn these raw sprint notes into a crisp executive memo for [Audience]. Organize under: 1. Current Status (On Track / At Risk), 2. Key Milestones Completed, 3. Blockers & Decisions Needed, 4. Next Week Priorities.\n\nNotes:\n[Paste Raw Notes]",
    },
    {
        "title": "Meeting Transcript Action Extractor",
        "description": "Use case: Extract owners, deadlines, open questions, and finalized decisions from meeting notes. | Level: Beginner",
        "category": "Business & Productivity",
        "prompt_text": "Extract all concrete decisions, action items (Owner | Task | Target Date), unresolved risks, and follow-up questions from this meeting transcript.\n\nTranscript:\n[Paste Transcript]",
    },

    # 6. Data & Research
    {
        "title": "Exploratory Dataset Hypothesis Plan",
        "description": "Use case: Plan rigorous statistical checks, outlier treatments, and segmentation analysis for tabular datasets. | Level: Intermediate",
        "category": "Data & Research",
        "prompt_text": "Given a dataset with columns [List Columns] aimed at answering [Business/Research Question], outline data quality checks, leakage risks, distribution & outlier diagnostics, and 5 high-signal analytical hypotheses to test.",
    },
    {
        "title": "Research Paper Comparative Synthesis",
        "description": "Use case: Compare methodologies, benchmarks, assumptions, and limitations across multiple technical papers. | Level: Advanced",
        "category": "Data & Research",
        "prompt_text": "Synthesize the following paper excerpts on [Research Topic]. Compare core methodology, datasets evaluated, quantitative baselines, real-world constraints, and open research gaps.\n\nExcerpts:\n[Paste Notes or Abstracts]",
    },
    {
        "title": "SQL Analytical Query Builder",
        "description": "Use case: Write readable, window-function-based SQL queries for retention, cohort, and funnel metrics. | Level: Intermediate",
        "category": "Data & Research",
        "prompt_text": "Write an optimized [PostgreSQL / SQLite] query using CTEs and window functions to compute [Metric e.g. 30-day cohort retention] from tables:\n[Describe Table Schemas]\nExplain index recommendations.",
    },

    # 7. Creative & Content
    {
        "title": "Technical Blog Post Outline & Draft",
        "description": "Use case: Structure an engineering deep-dive article with strong narrative flow and zero fluff. | Level: Beginner",
        "category": "Creative & Content",
        "prompt_text": "Draft an engaging engineering blog post about [Topic] for [Target Audience]. Lead with the concrete problem solved, walk through the architecture/trade-offs clearly, include code/diagram callouts, and keep paragraphs crisp.",
    },
    {
        "title": "Product Launch Messaging Matrix",
        "description": "Use case: Create clear, grounded positioning statements, release notes, and audience-specific value summaries. | Level: Intermediate",
        "category": "Creative & Content",
        "prompt_text": "Create factual product launch copy for [Product/Feature]. Provide: 1. One-sentence value proposition, 2. Three concrete workflow benefits (no hype), 3. Release changelog summary, 4. FAQ answering 3 skeptical buyer questions.",
    },
    {
        "title": "Technical Documentation Clarity Pass",
        "description": "Use case: Tighten dense README or API docs so developers can onboard in under 5 minutes. | Level: Beginner",
        "category": "Creative & Content",
        "prompt_text": "Rewrite the following technical documentation for maximum clarity and scannability. Use direct imperative steps, explicit prerequisite callouts, and exact command examples.\n\nDraft:\n[Paste Draft Docs]",
    },
]


class PromptService:
    """User-isolated service for Prompt Library management."""

    def initialize_defaults_if_empty(self, db: Session, user: User) -> None:
        existing = db.query(PromptTemplate).filter(PromptTemplate.user_id == user.id).all()
        if not existing:
            for p in DEFAULT_PROMPTS:
                db.add(
                    PromptTemplate(
                        user_id=user.id,
                        title=p["title"],
                        description=p["description"],
                        prompt_text=p["prompt_text"],
                        category=p["category"],
                        is_favorite=False,
                    )
                )
            db.commit()
            return

        # Non-destructive one-time upgrade for accounts created with the legacy 5-prompt seed
        existing_titles = {item.title for item in existing}
        has_curated_cat = any(item.category in CURATED_CATEGORIES for item in existing)
        if not has_curated_cat and existing_titles.issubset(LEGACY_TITLES):
            for p in DEFAULT_PROMPTS:
                if p["title"] not in existing_titles:
                    db.add(
                        PromptTemplate(
                            user_id=user.id,
                            title=p["title"],
                            description=p["description"],
                            prompt_text=p["prompt_text"],
                            category=p["category"],
                            is_favorite=False,
                        )
                    )
            db.commit()

    def create_prompt(
        self,
        db: Session,
        *,
        user: User,
        title: str,
        prompt_text: str,
        description: str | None = None,
        category: str = "Development",
        is_favorite: bool = False,
    ) -> PromptTemplate:
        template = PromptTemplate(
            user_id=user.id,
            title=title.strip(),
            prompt_text=prompt_text.strip(),
            description=description.strip() if description else None,
            category=category.strip() or "Development",
            is_favorite=is_favorite,
        )
        db.add(template)
        db.commit()
        db.refresh(template)
        return template

    def list_prompts(self, db: Session, *, user: User, category: str | None = None) -> list[PromptTemplate]:
        self.initialize_defaults_if_empty(db, user)
        query = db.query(PromptTemplate).filter(PromptTemplate.user_id == user.id)
        if category and category.lower() != "all":
            if category.lower() == "favorites":
                query = query.filter(PromptTemplate.is_favorite.is_(True))
            else:
                query = query.filter(PromptTemplate.category.ilike(category))
        return query.order_by(PromptTemplate.is_favorite.desc(), PromptTemplate.updated_at.desc()).all()

    def get_prompt(self, db: Session, *, user: User, prompt_id: int) -> PromptTemplate | None:
        return (
            db.query(PromptTemplate)
            .filter(PromptTemplate.id == prompt_id, PromptTemplate.user_id == user.id)
            .first()
        )

    def update_prompt(
        self,
        db: Session,
        *,
        user: User,
        prompt_id: int,
        title: str | None = None,
        description: str | None = None,
        prompt_text: str | None = None,
        category: str | None = None,
        is_favorite: bool | None = None,
    ) -> PromptTemplate | None:
        template = self.get_prompt(db, user=user, prompt_id=prompt_id)
        if not template:
            return None

        if title is not None:
            template.title = title.strip()
        if description is not None:
            template.description = description.strip()
        if prompt_text is not None:
            template.prompt_text = prompt_text.strip()
        if category is not None:
            template.category = category.strip() or "Development"
        if is_favorite is not None:
            template.is_favorite = is_favorite

        db.commit()
        db.refresh(template)
        return template

    def delete_prompt(self, db: Session, *, user: User, prompt_id: int) -> bool:
        template = self.get_prompt(db, user=user, prompt_id=prompt_id)
        if not template:
            return False
        db.delete(template)
        db.commit()
        return True


prompt_service = PromptService()
