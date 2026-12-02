import json
import re
from typing import Iterator
from sqlalchemy.orm import Session

from app.ai.base import AIEngineStatus
from app.ai.cloud_provider import cloud_ai_provider
from app.ai.model_router import TaskCategory, model_router
from app.core.config import get_settings
from app.core.project_info import (
    PROJECT_NAME,
    PROJECT_FOUNDER,
    get_current_ist_date_str,
    get_current_ist_time_only_str,
    get_founder_summary,
)
from app.models import Conversation, Message, User
from app.services.ai_service import ai_service
from app.services.memory_service import memory_service
from app.services.rag_service import rag_service
from app.services.web_search_service import check_internet_connection, is_live_factual_query, web_search_service


def _message_to_dict(message: Message | None) -> dict | None:
    if not message:
        return None
    return {
        "id": message.id,
        "conversation_id": message.conversation_id,
        "role": message.role,
        "content": message.content,
        "metadata": message.parsed_metadata if hasattr(message, "parsed_metadata") else None,
        "created_at": message.created_at.isoformat() if hasattr(message, "created_at") and message.created_at else None,
        "updated_at": message.updated_at.isoformat() if hasattr(message, "updated_at") and message.updated_at else None,
    }


def _generate_clean_title(content: str) -> str:
    cleaned = content.strip().strip('"\'`#')
    if not cleaned:
        return "New conversation"

    # Remove conversational filler prefixes to make title concise
    prefixes = [
        "what is", "who is", "explain", "tell me about", "give me information about",
        "how to", "write a", "can you", "help me with", "create a", "generate"
    ]
    title_candidate = cleaned
    lower = cleaned.lower()
    for p in prefixes:
        if lower.startswith(p):
            title_candidate = cleaned[len(p):].strip()
            break

    if len(title_candidate) <= 36:
        return title_candidate.capitalize()

    truncated = title_candidate[:36].rsplit(" ", 1)[0]
    return (truncated if truncated else title_candidate[:36]).capitalize() + "..."


def resolve_anaphora_and_entity(prompt: str, past_messages: list[dict]) -> str:
    """Resolves pronouns (he, she, his, her, him, they, this, that) against recent conversational entities.
    Example:
      Past: "Who is Allu Arjun?" / "Allu Arjun is a Telugu film actor..."
      Prompt: "Who is his brother?"
      Resolved: "Who is Allu Arjun's brother?"
    """
    if not past_messages:
        return prompt

    lower_prompt = prompt.lower().strip()
    pronoun_patterns = [
        r"\b(his|her|their|its)\s+([a-zA-Z0-9_-]+)",
        r"\b(tell me more about|who is|what about|more about|about)\s+(him|her|them|this|that|it)\b",
        r"\b(him|her|them)\b",
    ]

    has_pronoun = any(re.search(pat, lower_prompt) for pat in pronoun_patterns)
    if not has_pronoun:
        return prompt

    # Extract primary subject from the most recent user or assistant message
    recent_entity = ""
    for msg in reversed(past_messages[-4:]):
        content = msg.get("content", "")
        # Check for named entities or capitalized subject phrases
        match = re.search(r'\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)\b', content)
        if match:
            recent_entity = match.group(1).strip()
            break
        # Fallback: look for "who is X" or "about X"
        subject_match = re.search(r'(?:who is|what is|about)\s+([A-Za-z0-9\s]+?)(?:\?|\.|\n|$)', content, re.IGNORECASE)
        if subject_match:
            recent_entity = subject_match.group(1).strip()
            break

    if not recent_entity:
        return prompt

    # Substitute pronouns with entity
    resolved = re.sub(r'\bhis\b', f"{recent_entity}'s", prompt, flags=re.IGNORECASE)
    resolved = re.sub(r'\bher\b', f"{recent_entity}'s", resolved, flags=re.IGNORECASE)
    resolved = re.sub(r'\bhim\b', recent_entity, resolved, flags=re.IGNORECASE)
    resolved = re.sub(r'\babout this\b', f"about {recent_entity}", resolved, flags=re.IGNORECASE)
    resolved = re.sub(r'\babout that\b', f"about {recent_entity}", resolved, flags=re.IGNORECASE)

    return resolved


def check_deterministic_intercept(content: str) -> str | None:
    """Check if the user prompt is a deterministic query for Date, Time, or Authoritative Project facts.
    Executes in <5ms with zero LLM overhead.
    """
    lower = content.strip().lower()

    # Time queries
    if re.search(r'\b(current time|what time is it|time right now|time in hyderabad|time in india|what is the time|tell me the time)\b', lower):
        time_str = get_current_ist_time_only_str()
        date_str = get_current_ist_date_str()
        return f"The current time in Hyderabad, Telangana, India is **{time_str}** on **{date_str}**."

    # Date queries
    if re.search(r'\b(today\'?s date|what is the date|what date is today|current date|what is today\'?s date|date today)\b', lower):
        date_str = get_current_ist_date_str()
        return f"Today's date is **{date_str}** in Hyderabad, Telangana, India."


    # Founder name origin queries
    if re.search(r'\b(why is it named|name origin|meaning of sarojastra|saroj astra named|why was sarojastra named)\b', lower):
        return get_founder_summary(detailed=True)

    # Founder background / biography queries
    if re.search(r'\b(who founded|who created|who is the founder of|who built|founder of)\b.*\b(sarojastra|saroj astra)\b', lower) or \
       re.search(r'\b(sai kiran boya\'?s background|about sai kiran boya|founder background)\b', lower):
        detailed = "background" in lower or "more" in lower or "family" in lower
        return get_founder_summary(detailed=detailed)

    return None


class ChatService:
    def __init__(self) -> None:
        self.ai_service = ai_service

    def create_conversation(self, db: Session, *, user: User, title: str = "New conversation") -> Conversation:
        conversation = Conversation(user_id=user.id, title=title)
        db.add(conversation)
        db.commit()
        db.refresh(conversation)
        return conversation

    def list_conversations(self, db: Session, *, user: User) -> list[Conversation]:
        return (
            db.query(Conversation)
            .filter(Conversation.user_id == user.id, Conversation.archived_at.is_(None))
            .order_by(Conversation.updated_at.desc())
            .all()
        )

    def get_conversation(self, db: Session, *, user: User, conversation_id: int) -> Conversation | None:
        return (
            db.query(Conversation)
            .filter(
                Conversation.id == conversation_id,
                Conversation.user_id == user.id,
                Conversation.archived_at.is_(None),
            )
            .first()
        )

    def update_conversation(
        self, db: Session, *, user: User, conversation_id: int, title: str
    ) -> Conversation | None:
        conversation = self.get_conversation(db, user=user, conversation_id=conversation_id)
        if not conversation:
            return None
        conversation.title = title
        db.commit()
        db.refresh(conversation)
        return conversation

    def delete_conversation(self, db: Session, *, user: User, conversation_id: int) -> bool:
        conversation = self.get_conversation(db, user=user, conversation_id=conversation_id)
        if not conversation:
            return False
        db.delete(conversation)
        db.commit()
        return True

    def list_messages(self, db: Session, *, user: User, conversation_id: int) -> list[Message] | None:
        conversation = self.get_conversation(db, user=user, conversation_id=conversation_id)
        if not conversation:
            return None
        return (
            db.query(Message)
            .filter(Message.conversation_id == conversation_id)
            .order_by(Message.created_at)
            .all()
        )

    def send_message(
        self,
        db: Session,
        *,
        user: User,
        conversation_id: int,
        content: str,
        use_web_search: bool = False,
        use_memory: bool = False,
        use_rag: bool = False,
        preferred_model: str | None = None,
    ) -> dict | None:
        conversation = self.get_conversation(db, user=user, conversation_id=conversation_id)
        if not conversation:
            return None

        # Fetch past messages before adding the new user message to construct context
        past_msgs = (
            db.query(Message)
            .filter(Message.conversation_id == conversation.id)
            .order_by(Message.created_at)
            .all()
        )
        past_msgs_dicts = [{"role": m.role, "content": m.content} for m in past_msgs]

        # Save user message
        user_message = Message(conversation_id=conversation.id, role="user", content=content)
        db.add(user_message)
        db.flush()

        # Auto-update conversation title if it's default
        if (conversation.title == "New conversation" or conversation.title == "New Conversation") and len(past_msgs) == 0:
            conversation.title = _generate_clean_title(content)

        # 1. Check Deterministic Interceptor (Date, Time, Founder) - <5ms
        deterministic_reply = check_deterministic_intercept(content)
        if deterministic_reply:
            assistant_message = Message(
                conversation_id=conversation.id,
                role="assistant",
                content=deterministic_reply,
                metadata_json=json.dumps({"source": "authoritative_metadata", "timezone": "IST"}),
            )
            db.add(assistant_message)
            db.commit()
            db.refresh(user_message)
            db.refresh(assistant_message)
            db.refresh(conversation)
            return {
                "user_message": _message_to_dict(user_message),
                "assistant_message": _message_to_dict(assistant_message),
                "ai_status": "available",
                "ai_message": None,
            }

        # 2. Check Offline Web Search Guard
        is_online = check_internet_connection()
        if use_web_search and not is_online:
            offline_web_msg = "Web Search requires an active Internet connection. Please reconnect to the Internet and try again."
            assistant_message = Message(
                conversation_id=conversation.id,
                role="assistant",
                content=offline_web_msg,
                metadata_json=json.dumps({"source": "offline_web_guard"}),
            )
            db.add(assistant_message)
            db.commit()
            db.refresh(user_message)
            db.refresh(assistant_message)
            db.refresh(conversation)
            return {
                "user_message": _message_to_dict(user_message),
                "assistant_message": _message_to_dict(assistant_message),
                "ai_status": "available",
                "ai_message": None,
            }

        # 3. Check Image Generation Intent (Requirements 11 & 12)
        task_type = model_router.classify_task(content)
        if task_type == TaskCategory.IMAGE_GENERATION:
            s = get_settings()
            if s.image_gen_configured:
                img_res = cloud_ai_provider.generate_image(content)
                if img_res.get("success") and img_res.get("image_url"):
                    reply_text = f"Here is the generated image based on your request:\n\n![Generated Image]({img_res['image_url']})\n\n[Download Full Resolution Image]({img_res['image_url']})"
                else:
                    reply_text = f"Image generation service returned an error: {img_res.get('error', 'Unable to render image')}"
            else:
                reply_text = (
                    "AI image generation is not configured yet. "
                    "To generate real-time AI images, please configure `OPENAI_API_KEY` (for DALL-E 3) or `IMAGE_GEN_API_KEY` in `backend/.env`."
                )

            assistant_message = Message(
                conversation_id=conversation.id,
                role="assistant",
                content=reply_text,
                metadata_json=json.dumps({"type": "image_generation"}),
            )
            db.add(assistant_message)
            db.commit()
            db.refresh(user_message)
            db.refresh(assistant_message)
            db.refresh(conversation)
        # 3b. Check Senior Python Debugger Intent (Part 1 Overhaul)
        content_lower = content.lower()
        is_python_debug = (
            ("senior python debugger" in content_lower)
            or ("analyze this python code" in content_lower)
            or ("debug this python" in content_lower)
            or ("find all syntax errors" in content_lower and "python" in content_lower)
            or ("find all runtime errors" in content_lower)
        )
        if is_python_debug:
            from app.services.python_debugger_service import audit_python_code
            code_match = re.search(r'```(?:python)?\s*([\s\S]*?)```', content)
            code_to_audit = code_match.group(1).strip() if code_match else content
            audit_res = audit_python_code(code_to_audit, query=content)

            assistant_message = Message(
                conversation_id=conversation.id,
                role="assistant",
                content=audit_res["full_audit"],
                metadata_json=json.dumps({"type": "python_debugger", "task": "code_audit"}),
            )
            db.add(assistant_message)
            db.commit()
            db.refresh(user_message)
            db.refresh(assistant_message)
            db.refresh(conversation)
            return {
                "user_message": _message_to_dict(user_message),
                "assistant_message": _message_to_dict(assistant_message),
                "ai_status": "available",
                "ai_message": None,
            }

        # 4. Context & Entity Resolution (ChatGPT-like context)
        resolved_search_query = resolve_anaphora_and_entity(content, past_msgs_dicts)
        auto_web_needed = is_live_factual_query(resolved_search_query) or is_live_factual_query(content)

        extra_context = []

        # 5. Web Search Grounding
        if (use_web_search or auto_web_needed) and is_online:
            search_results = web_search_service.search(resolved_search_query, max_results=4)
            if search_results:
                search_context = web_search_service.format_search_context(search_results)
                if search_context:
                    extra_context.append(search_context)


        # 5. Persistent Memory
        if use_memory:
            memory_context = memory_service.format_memory_context(db, user=user)
            if memory_context:
                extra_context.append(memory_context)

        # 6. RAG Document Ingestion Context
        if use_rag:
            retrieved = rag_service.search_relevant_chunks(db, user=user, query=resolved_search_query, top_k=20)
            rag_context = rag_service.format_rag_context(retrieved)
            if rag_context:
                extra_context.append(rag_context)

        prompt_content = content
        if extra_context:
            prompt_content = "\n\n".join(extra_context) + "\n\n" + content

        # 7. Check AI Engine Status & generate AI response with Smart Model & Provider Routing
        ai_status_res = self.ai_service.get_status()
        ai_notice = None
        assistant_message = None

        if ai_status_res.status == AIEngineStatus.CONNECTED:
            gen_result = self.ai_service.generate_chat(
                past_messages=past_msgs_dicts,
                user_prompt=prompt_content,
                task=task_type,
                preferred_model=preferred_model,
            )
            if gen_result.success and gen_result.content:
                meta = gen_result.metadata or {}
                meta["model_used"] = gen_result.model
                meta["task"] = task_type.value
                assistant_message = Message(
                    conversation_id=conversation.id,
                    role="assistant",
                    content=gen_result.content,
                    metadata_json=json.dumps(meta),
                )
                db.add(assistant_message)
                ai_status_str = "available"
            else:
                ai_status_str = "error"
                ai_notice = gen_result.error or "The AI engine encountered an error generating a response."
        else:
            ai_status_str = ai_status_res.status.value
            ai_notice = ai_status_res.detail or f"AI engine is currently {ai_status_res.status.value}."

        db.commit()
        db.refresh(user_message)
        if assistant_message:
            db.refresh(assistant_message)
        db.refresh(conversation)

        return {
            "user_message": _message_to_dict(user_message),
            "assistant_message": _message_to_dict(assistant_message) if assistant_message else None,
            "ai_status": ai_status_str,
            "ai_message": ai_notice,
        }

    def send_message_stream(
        self,
        db: Session,
        *,
        user: User,
        conversation_id: int,
        content: str,
        use_web_search: bool = False,
        use_memory: bool = False,
        use_rag: bool = False,
        preferred_model: str | None = None,
    ) -> Iterator[str]:
        """Stream SSE chunks progressively and persist message to database."""
        conversation = self.get_conversation(db, user=user, conversation_id=conversation_id)
        if not conversation:
            yield f"data: {json.dumps({'error': 'Conversation not found'})}\n\n"
            return

        past_msgs = (
            db.query(Message)
            .filter(Message.conversation_id == conversation.id)
            .order_by(Message.created_at)
            .all()
        )
        past_msgs_dicts = [{"role": m.role, "content": m.content} for m in past_msgs]

        # Save user message
        user_message = Message(conversation_id=conversation.id, role="user", content=content)
        db.add(user_message)
        db.flush()

        if (conversation.title == "New conversation" or conversation.title == "New Conversation") and len(past_msgs) == 0:
            conversation.title = _generate_clean_title(content)

        # 1. Deterministic Intercept (<5ms)
        deterministic = check_deterministic_intercept(content)
        if deterministic:
            assistant_message = Message(
                conversation_id=conversation.id,
                role="assistant",
                content=deterministic,
                metadata_json=json.dumps({"source": "authoritative_metadata", "timezone": "IST"}),
            )
            db.add(assistant_message)
            db.commit()
            db.refresh(user_message)
            db.refresh(assistant_message)
            yield f"data: {json.dumps({'token': deterministic})}\n\n"
            yield f"data: {json.dumps({'done': True, 'message_id': assistant_message.id, 'user_message': _message_to_dict(user_message)})}\n\n"
            return

        # 2. Offline Web Search Guard
        is_online = check_internet_connection()
        if use_web_search and not is_online:
            offline_msg = "Web Search requires an active Internet connection. Please reconnect to the Internet and try again."
            assistant_message = Message(
                conversation_id=conversation.id,
                role="assistant",
                content=offline_msg,
                metadata_json=json.dumps({"source": "offline_web_guard"}),
            )
            db.add(assistant_message)
            db.commit()
            db.refresh(user_message)
            db.refresh(assistant_message)
            yield f"data: {json.dumps({'token': offline_msg})}\n\n"
            yield f"data: {json.dumps({'done': True, 'message_id': assistant_message.id, 'user_message': _message_to_dict(user_message)})}\n\n"
            return

        # 3. Check Image Generation Intent (Requirements 11 & 12)

        task_type = model_router.classify_task(content)
        if task_type == TaskCategory.IMAGE_GENERATION:
            s = get_settings()
            if s.image_gen_configured:
                img_res = cloud_ai_provider.generate_image(content)
                if img_res.get("success") and img_res.get("image_url"):
                    reply_text = f"Here is the generated image based on your request:\n\n![Generated Image]({img_res['image_url']})\n\n[Download Full Resolution Image]({img_res['image_url']})"
                else:
                    reply_text = f"Image generation service returned an error: {img_res.get('error', 'Unable to render image')}"
            else:
                reply_text = (
                    "AI image generation is not configured yet. "
                    "To generate real-time AI images, please configure `OPENAI_API_KEY` (for DALL-E 3) or `IMAGE_GEN_API_KEY` in `backend/.env`."
                )

            assistant_message = Message(
                conversation_id=conversation.id,
                role="assistant",
                content=reply_text,
                metadata_json=json.dumps({"type": "image_generation"}),
            )
            db.add(assistant_message)
            db.commit()
            db.refresh(user_message)
            db.refresh(assistant_message)
            yield f"data: {json.dumps({'token': reply_text})}\n\n"
            yield f"data: {json.dumps({'done': True, 'message_id': assistant_message.id, 'user_message': _message_to_dict(user_message)})}\n\n"
            return

        # 3b. Check Senior Python Debugger Intent (Part 1 Overhaul)
        content_lower = content.lower()
        is_python_debug = (
            ("senior python debugger" in content_lower)
            or ("analyze this python code" in content_lower)
            or ("debug this python" in content_lower)
            or ("find all syntax errors" in content_lower and "python" in content_lower)
            or ("find all runtime errors" in content_lower)
        )
        if is_python_debug:
            from app.services.python_debugger_service import audit_python_code
            code_match = re.search(r'```(?:python)?\s*([\s\S]*?)```', content)
            code_to_audit = code_match.group(1).strip() if code_match else content
            audit_res = audit_python_code(code_to_audit, query=content)

            assistant_message = Message(
                conversation_id=conversation.id,
                role="assistant",
                content=audit_res["full_audit"],
                metadata_json=json.dumps({"type": "python_debugger", "task": "code_audit"}),
            )
            db.add(assistant_message)
            db.commit()
            db.refresh(user_message)
            db.refresh(assistant_message)
            yield f"data: {json.dumps({'token': audit_res['full_audit']})}\n\n"
            yield f"data: {json.dumps({'done': True, 'message_id': assistant_message.id, 'user_message': _message_to_dict(user_message)})}\n\n"
            return

        # 3. Context & Entity Resolution
        resolved_search_query = resolve_anaphora_and_entity(content, past_msgs_dicts)
        is_online = check_internet_connection()
        auto_web_needed = is_live_factual_query(resolved_search_query) or is_live_factual_query(content)

        extra_context = []
        if (use_web_search or auto_web_needed) and is_online:
            s_res = web_search_service.search(resolved_search_query, max_results=4)
            if s_res:
                s_ctx = web_search_service.format_search_context(s_res)
                if s_ctx:
                    extra_context.append(s_ctx)

        if use_memory:
            m_ctx = memory_service.format_memory_context(db, user=user)
            if m_ctx:
                extra_context.append(m_ctx)

        if use_rag:
            ret = rag_service.search_relevant_chunks(db, user=user, query=resolved_search_query, top_k=20)
            r_ctx = rag_service.format_rag_context(ret)
            if r_ctx:
                extra_context.append(r_ctx)

        prompt_content = content
        if extra_context:
            prompt_content = "\n\n".join(extra_context) + "\n\n" + content

        full_response_parts: list[str] = []

        try:
            for token in self.ai_service.generate_chat_stream(
                past_messages=past_msgs_dicts,
                user_prompt=prompt_content,
                task=task_type,
                preferred_model=preferred_model,
            ):
                full_response_parts.append(token)
                yield f"data: {json.dumps({'token': token})}\n\n"
        except Exception as exc:
            yield f"data: {json.dumps({'error': str(exc)})}\n\n"

        full_content = "".join(full_response_parts).strip()
        if full_content:
            assistant_message = Message(
                conversation_id=conversation.id,
                role="assistant",
                content=full_content,
                metadata_json=json.dumps({"task": task_type.value}),
            )
            db.add(assistant_message)

        db.commit()
        db.refresh(user_message)
        if full_content and assistant_message:
            db.refresh(assistant_message)

        yield f"data: {json.dumps({'done': True, 'message_id': assistant_message.id if full_content else None, 'user_message': _message_to_dict(user_message)})}\n\n"


chat_service = ChatService()

