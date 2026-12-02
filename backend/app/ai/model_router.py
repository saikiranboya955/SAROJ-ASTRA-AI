from enum import Enum
import logging
import re
from typing import Any

from app.core.config import get_settings

logger = logging.getLogger(__name__)


class TaskCategory(str, Enum):
    GENERAL_CHAT = "general_chat"
    CODING = "code"
    DEBUGGING = "debugging"
    REFACTORING = "refactoring"
    REASONING = "reasoning"
    SUMMARIZATION = "summarization"
    DATA_ANALYSIS = "data_analysis"
    LONG_DOCUMENT = "long_document"
    WEB_RESEARCH = "web_research"
    VISION = "vision"
    IMAGE_GENERATION = "image_generation"
    # Legacy synonyms
    FAST_CHAT = "fast_chat"
    CODE = "code"
    GENERAL = "general"


class ModelRouter:
    """Smart model router selecting the optimal cloud or local model by task category and provider."""

    def __init__(self) -> None:
        s = get_settings()
        self.default_ollama_model = s.ollama_model or "qwen2.5-coder:7b"

    def classify_task(self, prompt: str, action: str | None = None) -> TaskCategory:
        """Classifies user intent into one of 11 distinct task categories."""
        if action:
            act = action.lower()
            if act in ("debug", "fix"):
                return TaskCategory.DEBUGGING
            if act in ("refactor", "optimize"):
                return TaskCategory.REFACTORING
            if act in ("explain", "unit_tests", "generate", "code", "coding"):
                return TaskCategory.CODING

        lower_prompt = prompt.lower().strip()

        # Image generation intent
        if any(
            phrase in lower_prompt
            for phrase in (
                "generate an image", "create an image", "draw a picture", "generate a picture",
                "create a photo", "generate artwork", "text to image"
            )
        ):
            return TaskCategory.IMAGE_GENERATION

        # Vision & visual reasoning
        if any(
            keyword in lower_prompt
            for keyword in ("screenshot", "diagram", "ui element", "photo", "picture", "analyze image", "visual", "ocr")
        ):
            return TaskCategory.VISION

        # Debugging
        if any(
            keyword in lower_prompt
            for keyword in ("fix the error", "bug in", "traceback", "exception", "why is this failing", "runtime error", "segmentation fault", "null pointer")
        ):
            return TaskCategory.DEBUGGING

        # Refactoring
        if any(
            keyword in lower_prompt
            for keyword in ("refactor", "clean code", "optimize the time complexity", "convert to typescript", "modularize")
        ):
            return TaskCategory.REFACTORING

        # Coding
        if any(
            keyword in lower_prompt
            for keyword in (
                "def ", "function", "class ", "import ", "const ", "var ", "let ", "```",
                "write a python", "typescript", "javascript", "sql query", "unit test",
                "write code", "endpoint", "fastapi", "react component", "algorithm", "regex",
                "dockerfile", "css style", "html", "database schema", "binary search"
            )
        ):
            return TaskCategory.CODING

        # Data Analysis
        if any(
            keyword in lower_prompt
            for keyword in ("data analysis", "csv", "dataframe", "iqr", "statistics", "dataset", "calculate the mean", "outliers", "percentile")
        ):
            return TaskCategory.DATA_ANALYSIS

        # Long Document & RAG
        if len(prompt) > 3000 or any(
            keyword in lower_prompt
            for keyword in ("entire document", "long document", "full context", "contract", "specifications", "manual")
        ):
            return TaskCategory.LONG_DOCUMENT

        # Web Research
        if any(
            keyword in lower_prompt
            for keyword in ("search web", "latest news", "search spacex", "current events", "live updates", "recent developments")
        ):
            return TaskCategory.WEB_RESEARCH

        # Summarization
        if any(
            keyword in lower_prompt
            for keyword in ("summarize", "summary", "tldr", "key takeaways", "bullet points of", "condense", "overview of", "key highlights")
        ):
            return TaskCategory.SUMMARIZATION

        # Complex reasoning & system design
        if any(
            keyword in lower_prompt
            for keyword in (
                "architect", "compare", "pros and cons", "step-by-step", "system design",
                "tradeoffs", "deep dive", "analyze the root cause", "mathematical proof", "evaluate", "ats score"
            )
        ):
            return TaskCategory.REASONING

        # Fast Chat
        if len(lower_prompt) < 35 and any(
            lower_prompt.startswith(w)
            for w in ("hi", "hello", "hey", "thanks", "thank you", "who are you", "what are you", "help", "ping")
        ):
            return TaskCategory.FAST_CHAT

        return TaskCategory.GENERAL_CHAT

    def resolve_cloud_model(
        self,
        task: TaskCategory,
        provider_name: str = "groq",
        available_models: list[str] | None = None,
        preferred_model: str | None = None,
    ) -> str:
        """Resolve optimal Cloud AI model based on task category and provider."""
        s = get_settings()
        models = available_models or []

        # Helper to pick first matching model from candidates if available in models list
        def pick_model(candidates: list[str], default_fallback: str) -> str:
            if models:
                for cand in candidates:
                    for m in models:
                        if cand.lower() == m.lower() or cand.lower() in m.lower():
                            return m
                # If none matched, return first available model
                return models[0]
            return default_fallback

        p = provider_name.lower()

        # Check explicit preferred model
        if preferred_model:
            clean = preferred_model
            for prefix in ("groq:", "gemini:", "openrouter:", "openai:", "huggingface:", "custom:", "cloud:"):
                if clean.lower().startswith(prefix):
                    clean = clean[len(prefix):].strip()
                    break
            if models:
                for m in models:
                    if clean.lower() == m.lower() or clean.lower() in m.lower():
                        return m
            elif clean and not clean.startswith("ollama:"):
                return clean

        if p == "groq":
            if task in (TaskCategory.CODING, TaskCategory.DEBUGGING, TaskCategory.REFACTORING, TaskCategory.CODE):
                return pick_model(["qwen/qwen3.6-27b", "openai/gpt-oss-120b", "openai/gpt-oss-20b"], s.groq_coding_model)
            elif task in (TaskCategory.REASONING, TaskCategory.DATA_ANALYSIS, TaskCategory.LONG_DOCUMENT):
                return pick_model(["openai/gpt-oss-120b", "groq/compound", "qwen/qwen3.6-27b"], s.groq_reasoning_model)
            elif task in (TaskCategory.FAST_CHAT, TaskCategory.SUMMARIZATION, TaskCategory.WEB_RESEARCH):
                return pick_model(["openai/gpt-oss-20b", "groq/compound-mini", "openai/gpt-oss-120b"], s.groq_fast_model)
            elif task == TaskCategory.VISION:
                return pick_model(["groq/compound", "openai/gpt-oss-120b"], s.groq_vision_model)
            return pick_model(["openai/gpt-oss-120b", "qwen/qwen3.6-27b", "openai/gpt-oss-20b"], s.groq_model)

        elif p == "gemini":
            if task in (TaskCategory.CODING, TaskCategory.DEBUGGING, TaskCategory.REFACTORING, TaskCategory.CODE):
                return pick_model(["gemini-3.6-flash", "gemini-3.5-flash", "gemini-3.1-flash-lite"], s.gemini_model)
            elif task in (TaskCategory.REASONING, TaskCategory.DATA_ANALYSIS, TaskCategory.LONG_DOCUMENT):
                return pick_model(["gemini-3.6-flash", "gemini-3.5-flash", "gemini-3.1-pro-preview"], s.gemini_reasoning_model)
            elif task in (TaskCategory.FAST_CHAT, TaskCategory.SUMMARIZATION, TaskCategory.WEB_RESEARCH):
                return pick_model(["gemini-3.1-flash-lite", "gemini-3.5-flash-lite", "gemini-3.6-flash"], s.gemini_fast_model)
            elif task == TaskCategory.VISION:
                return pick_model(["gemini-3.6-flash", "gemini-3.5-flash"], s.gemini_vision_model)
            return pick_model(["gemini-3.6-flash", "gemini-3.5-flash", "gemini-3.1-flash-lite"], s.gemini_model)

        elif p == "openrouter":
            if task in (TaskCategory.CODING, TaskCategory.DEBUGGING, TaskCategory.REFACTORING, TaskCategory.CODE):
                return pick_model(["qwen/qwen-2.5-coder-32b-instruct:free", "meta-llama/llama-3.3-70b-instruct:free"], s.openrouter_coding_model)
            elif task in (TaskCategory.REASONING, TaskCategory.DATA_ANALYSIS):
                return pick_model(["deepseek/deepseek-r1:free", "meta-llama/llama-3.3-70b-instruct:free"], s.openrouter_reasoning_model)
            elif task == TaskCategory.FAST_CHAT:
                return pick_model(["google/gemini-2.0-flash-exp:free", "meta-llama/llama-3.3-70b-instruct:free"], s.openrouter_fast_model)
            return pick_model(["meta-llama/llama-3.3-70b-instruct:free", "google/gemini-2.0-flash-exp:free"], s.openrouter_model)

        elif p == "openai":
            if task in (TaskCategory.REASONING, TaskCategory.DATA_ANALYSIS):
                return pick_model(["gpt-4o", "gpt-4o-mini"], s.openai_reasoning_model)
            elif task in (TaskCategory.CODING, TaskCategory.DEBUGGING, TaskCategory.REFACTORING, TaskCategory.CODE):
                return pick_model(["gpt-4o", "gpt-4o-mini"], s.openai_coding_model)
            return pick_model(["gpt-4o-mini", "gpt-4o"], s.openai_model)

        else:
            return s.cloud_model or "gpt-4o-mini"

    def resolve_ollama_model(
        self,
        task: TaskCategory,
        available_models: list[str] | None = None,
        preferred_model: str | None = None,
    ) -> str:
        """Pick the best installed local Ollama model for the task category with graceful fallback."""
        clean_pref = preferred_model.replace("ollama:", "") if preferred_model else None

        if not available_models:
            return clean_pref or self.default_ollama_model

        if clean_pref:
            for installed in available_models:
                if clean_pref.lower() == installed.lower() or installed.lower().startswith(f"{clean_pref.lower()}:"):
                    return installed

        candidates: list[str] = []
        if task in (TaskCategory.CODING, TaskCategory.DEBUGGING, TaskCategory.REFACTORING, TaskCategory.CODE):
            candidates = ["qwen2.5-coder", "coder", "codellama", "deepseek-coder", "starcoder", "qwen", "llama3.1"]
        elif task == TaskCategory.VISION:
            candidates = ["llama3.2-vision", "llava", "bakllava", "minicpm-v", "moondream"]
        elif task in (TaskCategory.SUMMARIZATION, TaskCategory.FAST_CHAT):
            candidates = ["phi3", "llama3.1", "qwen2.5", "mistral", "gemma2"]
        elif task in (TaskCategory.REASONING, TaskCategory.DATA_ANALYSIS, TaskCategory.LONG_DOCUMENT):
            candidates = ["qwen2.5", "llama3.1", "gemma2", "deepseek", "mistral"]
        else:
            candidates = ["qwen2.5-coder", "qwen2.5", "llama3.1", "gemma2", "phi3", "mistral"]

        for candidate in candidates:
            for installed in available_models:
                if candidate in installed.lower():
                    return installed

        for installed in available_models:
            if self.default_ollama_model.lower() == installed.lower() or installed.lower().startswith(f"{self.default_ollama_model.lower()}:"):
                return installed

        return available_models[0]

    def resolve_model(
        self,
        task: TaskCategory,
        provider: str = "auto",
        available_models: list[str] | None = None,
        preferred_model: str | None = None,
    ) -> str:
        if provider in ("groq", "gemini", "openrouter", "openai", "huggingface", "custom", "cloud"):
            return self.resolve_cloud_model(task=task, provider_name=provider, available_models=available_models, preferred_model=preferred_model)
        elif provider == "ollama":
            return self.resolve_ollama_model(task=task, available_models=available_models, preferred_model=preferred_model)
        else:
            if available_models and any(":" in m or "qwen" in m or "llama" in m for m in available_models):
                return self.resolve_ollama_model(task=task, available_models=available_models, preferred_model=preferred_model)
            return self.resolve_cloud_model(task=task, provider_name="groq", available_models=available_models, preferred_model=preferred_model)


model_router = ModelRouter()
