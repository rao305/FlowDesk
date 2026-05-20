"""FastAPI backend for the React FlowDesk UI — real classify, RAG, and generate."""

import json
import os
import time
from pathlib import Path
from typing import Any, Dict, List, Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from classify import classify_ticket
from generate import answer_clarification, generate_response
from knowledge_base import load_existing_vectorstore, search_knowledge, setup_knowledge_base

load_dotenv()

app = FastAPI(title="FlowDesk API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

_vectorstore = None


def get_vectorstore():
    """Load or create the Chroma vector store (singleton)."""
    global _vectorstore
    if _vectorstore is None:
        if Path("./chroma_db").exists():
            _vectorstore = load_existing_vectorstore()
        else:
            _vectorstore = setup_knowledge_base()
    return _vectorstore


def lookup_order(classification: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    """
    Resolve order data when classification extracted an order number.

    Args:
        classification: Output from classify_ticket().

    Returns:
        dict | None: Matching order from orders.json.
    """
    entities = classification.get("key_entities", {})
    order_numbers = entities.get("order_numbers") or []
    if not order_numbers:
        return None

    order_num = order_numbers[0]
    with open("data/orders.json", encoding="utf-8") as file:
        orders: List[Dict[str, Any]] = json.load(file)

    return next((order for order in orders if order["order_id"] == order_num), None)


class ProcessTicketRequest(BaseModel):
    """Request body for full ticket processing."""

    ticket_id: str
    customer_message: str = Field(..., min_length=10)


class RegenerateRequest(BaseModel):
    """Request body to regenerate a draft for an existing classification."""

    ticket_id: str
    customer_message: str
    classification: Dict[str, Any]
    revision_request: Optional[str] = None


class ClarifyRequest(BaseModel):
    """Request body for side-panel clarification Q&A."""

    customer_message: str = Field(..., min_length=10)
    classification: Dict[str, Any]
    draft_response: str = Field(..., min_length=1)
    question: str = Field(..., min_length=3)


@app.get("/api/health")
def health() -> Dict[str, str]:
    """Health check for React app startup."""
    api_key = os.getenv("OPENROUTER_API_KEY")
    if not api_key:
        return {"status": "error", "detail": "OPENROUTER_API_KEY not set"}
    return {"status": "ok"}


@app.post("/api/process-ticket")
def process_ticket(body: ProcessTicketRequest) -> Dict[str, Any]:
    """
    Run classify → RAG search → optional order lookup → generate draft.

    Returns:
        dict: classification, knowledge_docs, order_data, draft, timings_ms.
    """
    api_key = os.getenv("OPENROUTER_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="OPENROUTER_API_KEY not configured")

    timings: Dict[str, float] = {}
    message = body.customer_message.strip()

    try:
        t0 = time.perf_counter()
        classification = classify_ticket(message, api_key)
        timings["classification_ms"] = round((time.perf_counter() - t0) * 1000, 1)

        t0 = time.perf_counter()
        vectorstore = get_vectorstore()
        docs = search_knowledge(message, vectorstore, k=3)
        timings["knowledge_ms"] = round((time.perf_counter() - t0) * 1000, 1)

        order_data = lookup_order(classification)

        t0 = time.perf_counter()
        draft = generate_response(message, classification, docs, order_data, api_key)
        timings["generation_ms"] = round((time.perf_counter() - t0) * 1000, 1)
        timings["total_ms"] = round(sum(timings.values()), 1)

        return {
            "ticket_id": body.ticket_id,
            "classification": classification,
            "knowledge_docs": docs,
            "order_data": order_data,
            "draft": draft,
            "timings_ms": timings,
        }

    except Exception as exc:
        detail = str(exc).replace("❌ ", "")
        raise HTTPException(status_code=502, detail=detail) from exc


@app.post("/api/regenerate")
def regenerate_draft(body: RegenerateRequest) -> Dict[str, Any]:
    """
    Regenerate draft response using existing classification and fresh RAG search.

    Returns:
        dict: draft and knowledge_docs.
    """
    api_key = os.getenv("OPENROUTER_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="OPENROUTER_API_KEY not configured")

    message = body.customer_message.strip()

    try:
        vectorstore = get_vectorstore()
        docs = search_knowledge(message, vectorstore, k=3)
        order_data = lookup_order(body.classification)

        t0 = time.perf_counter()
        draft = generate_response(
            message,
            body.classification,
            docs,
            order_data,
            api_key,
            revision_request=body.revision_request,
        )
        elapsed = round((time.perf_counter() - t0) * 1000, 1)

        return {
            "ticket_id": body.ticket_id,
            "draft": draft,
            "knowledge_docs": docs,
            "timings_ms": {"generation_ms": elapsed},
        }

    except Exception as exc:
        detail = str(exc).replace("❌ ", "")
        raise HTTPException(status_code=502, detail=detail) from exc


@app.post("/api/clarify")
def clarify_draft(body: ClarifyRequest) -> Dict[str, Any]:
    """
    Answer support-handler clarification questions about the current AI draft.

    Returns:
        dict: answer, citations, confidence, and needs_escalation flag.
    """
    api_key = os.getenv("OPENROUTER_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="OPENROUTER_API_KEY not configured")

    message = body.customer_message.strip()
    question = body.question.strip()

    try:
        vectorstore = get_vectorstore()
        docs = search_knowledge(message, vectorstore, k=3)
        clarification = answer_clarification(
            ticket_text=message,
            classification=body.classification,
            docs=docs,
            draft_response=body.draft_response,
            question=question,
            api_key=api_key,
        )
        return {
            "answer": clarification.get("answer", ""),
            "citations": clarification.get("citations", []),
            "confidence": clarification.get("confidence", "medium"),
            "needs_escalation": bool(clarification.get("needs_escalation", False)),
        }
    except Exception as exc:
        detail = str(exc).replace("❌ ", "")
        raise HTTPException(status_code=502, detail=detail) from exc
