import json
import re
from sqlalchemy.orm import Session

from app.models import User
from app.models.flashcard import Flashcard
from app.services.ai_service import ai_service


class FlashcardsService:
    """User-isolated service for flashcards and AI generation."""

    def create_flashcard(
        self,
        db: Session,
        *,
        user: User,
        question: str,
        answer: str,
        category: str = "General",
        difficulty: str = "Medium",
        source_type: str = "manual",
    ) -> Flashcard:
        card = Flashcard(
            user_id=user.id,
            question=question.strip(),
            answer=answer.strip(),
            category=category.strip() or "General",
            difficulty=difficulty.strip() or "Medium",
            source_type=source_type,
        )
        db.add(card)
        db.commit()
        db.refresh(card)
        return card

    def list_flashcards(
        self,
        db: Session,
        *,
        user: User,
        category: str | None = None,
        difficulty: str | None = None,
    ) -> list[Flashcard]:
        query = db.query(Flashcard).filter(Flashcard.user_id == user.id)
        if category and category.lower() != "all":
            query = query.filter(Flashcard.category.ilike(category))
        if difficulty and difficulty.lower() != "all":
            query = query.filter(Flashcard.difficulty.ilike(difficulty))
        return query.order_by(Flashcard.updated_at.desc()).all()

    def get_flashcard(self, db: Session, *, user: User, card_id: int) -> Flashcard | None:
        return (
            db.query(Flashcard)
            .filter(Flashcard.id == card_id, Flashcard.user_id == user.id)
            .first()
        )

    def update_flashcard(
        self,
        db: Session,
        *,
        user: User,
        card_id: int,
        question: str | None = None,
        answer: str | None = None,
        category: str | None = None,
        difficulty: str | None = None,
    ) -> Flashcard | None:
        card = self.get_flashcard(db, user=user, card_id=card_id)
        if not card:
            return None

        if question is not None:
            card.question = question.strip()
        if answer is not None:
            card.answer = answer.strip()
        if category is not None:
            card.category = category.strip() or "General"
        if difficulty is not None:
            card.difficulty = difficulty.strip() or "Medium"

        db.commit()
        db.refresh(card)
        return card

    def delete_flashcard(self, db: Session, *, user: User, card_id: int) -> bool:
        card = self.get_flashcard(db, user=user, card_id=card_id)
        if not card:
            return False
        db.delete(card)
        db.commit()
        return True

    def generate_flashcards(
        self,
        db: Session,
        *,
        user: User,
        source_text: str,
        topic: str = "General",
        count: int = 5,
    ) -> list[Flashcard]:
        prompt = f"""You are an Expert Educational Tutor and Spaced Repetition Flashcard Creator.
Topic / Subject: {topic}
Number of flashcards desired: {count}

SOURCE MATERIAL:
{source_text[:4000]}

Generate exactly {count} high-quality flashcard Q&A pairs covering key concepts, definitions, and technical takeaways from the source material.
Format your output strictly as a JSON array of objects with keys "question", "answer", "difficulty" (choose "Easy", "Medium", or "Hard"), and "category".
Example format:
[
  {{"question": "What is ...?", "answer": "It is ...", "difficulty": "Easy", "category": "{topic}"}}
]
Return ONLY the raw valid JSON array inside a ```json code block."""

        res = ai_service.generate_chat([], prompt)
        text = res.content or ""

        created_cards: list[Flashcard] = []
        parsed_data = None

        # Extract JSON from response
        json_match = re.search(r'```(?:json)?\s*(\[[\s\S]*?\])\s*```', text)
        if json_match:
            try:
                parsed_data = json.loads(json_match.group(1))
            except Exception:
                pass

        if not parsed_data:
            try:
                # Try finding any [...] array in text
                arr_match = re.search(r'(\[[\s\S]*\])', text)
                if arr_match:
                    parsed_data = json.loads(arr_match.group(1))
            except Exception:
                pass

        if parsed_data and isinstance(parsed_data, list):
            for item in parsed_data:
                if isinstance(item, dict) and item.get("question") and item.get("answer"):
                    card = Flashcard(
                        user_id=user.id,
                        question=str(item["question"]).strip(),
                        answer=str(item["answer"]).strip(),
                        category=str(item.get("category", topic)).strip() or topic,
                        difficulty=str(item.get("difficulty", "Medium")).capitalize() if item.get("difficulty") in ("Easy", "Medium", "Hard") else "Medium",
                        source_type="ai_generated",
                    )
                    db.add(card)
                    created_cards.append(card)
            if created_cards:
                db.commit()
                for c in created_cards:
                    db.refresh(c)
                return created_cards

        # Fallback if model did not return parseable JSON
        fallback_card = Flashcard(
            user_id=user.id,
            question=f"What are the core concepts covered in '{topic}'?",
            answer=source_text[:300] + ("..." if len(source_text) > 300 else ""),
            category=topic,
            difficulty="Medium",
            source_type="ai_generated",
        )
        db.add(fallback_card)
        db.commit()
        db.refresh(fallback_card)
        return [fallback_card]


flashcards_service = FlashcardsService()
