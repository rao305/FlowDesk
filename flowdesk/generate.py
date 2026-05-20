"""Response generation module using Claude Haiku for citation-backed draft responses."""

import json
from typing import Any, Dict, List, Optional

import requests

OPENROUTER_CHAT_URL = "https://openrouter.ai/api/v1/chat/completions"
HAIKU_MODEL = "anthropic/claude-3-haiku"


def _strip_markdown_json_fence(content: str) -> str:
    """
    Remove optional markdown code fences from model JSON output.

    Args:
        content: Raw text returned by the language model.

    Returns:
        str: Content with fences removed and outer whitespace stripped.
    """
    content = content.strip()
    if content.startswith("```json"):
        content = content[7:]
    if content.startswith("```"):
        content = content[3:]
    if content.endswith("```"):
        content = content[:-3]
    return content.strip()


def _parse_model_json(content: str) -> Dict[str, Any]:
    """
    Parse JSON from model output, tolerating minor formatting issues.

    Args:
        content: Model response text expected to contain JSON.

    Returns:
        dict: Parsed JSON object.

    Raises:
        json.JSONDecodeError: If content cannot be parsed as JSON.
    """
    content = _strip_markdown_json_fence(content)
    first_brace = content.find("{")
    last_brace = content.rfind("}")
    if first_brace != -1 and last_brace != -1 and last_brace > first_brace:
        content = content[first_brace : last_brace + 1].strip()
    try:
        return json.loads(content)
    except json.JSONDecodeError:
        # Lenient mode allows control characters some models emit in strings
        return json.loads(content, strict=False)


def generate_response(
    ticket_text: str,
    classification: Dict[str, Any],
    docs: List[Dict[str, Any]],
    order_data: Optional[Dict[str, Any]],
    api_key: str,
    revision_request: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Generate a citation-backed draft response using Anthropic Claude Haiku.

    Args:
        ticket_text: The original customer ticket or message.
        classification: Classification results from classify_ticket().
        docs: Retrieved knowledge chunks from search_knowledge().
        order_data: Optional order record from orders.json.
        api_key: OpenRouter API key.

    Returns:
        dict: Draft response with response_text, citations, confidence,
            escalation_needed, and escalation_reason.

    Raises:
        Exception: If API call fails or response is invalid.
    """
    try:
        knowledge_context = "\n\n".join(
            f"[Source: {doc['source']}]\n{doc['content']}" for doc in docs
        )

        order_context = ""
        if order_data:
            order_context = f"""
ORDER DATA:
Order ID: {order_data.get('order_id', 'N/A')}
Status: {order_data.get('status', 'N/A')}
Tracking: {order_data.get('tracking_number', 'Not available')}
Ship Date: {order_data.get('ship_date', 'N/A')}
Estimated Delivery: {order_data.get('estimated_delivery', 'N/A')}
"""

        revision_block = ""
        if revision_request and revision_request.strip():
            revision_block = f"""
REVISION REQUEST FROM AGENT:
{revision_request.strip()}
"""

        prompt = f"""You are a professional customer support assistant for SupplyHouse, a supplier of HVAC, plumbing, and electrical products.

YOUR ROLE:
- Provide helpful, accurate, and professional responses
- Answer ONLY based on the provided documentation and order data
- ALWAYS cite your sources using the format: [Source: filename]
- If information is not in the provided docs, clearly state you need to escalate
- Be concise but complete

TICKET CLASSIFICATION:
Category: {classification.get('primary_category', 'Unknown')}
Priority: {classification.get('priority', 'Unknown')}
Complexity: {classification.get('complexity', 'Unknown')}

CUSTOMER MESSAGE:
{ticket_text}

AVAILABLE KNOWLEDGE:
{knowledge_context}
{order_context}
{revision_block}

INSTRUCTIONS:
1. Answer the customer's question using ONLY the information provided above
2. Include citations for every factual claim using [Source: filename]
3. If answering about order status, ALWAYS include the tracking number if available in ORDER DATA
4. If you cannot answer with the provided information, say: "I need to escalate this to a specialist who can provide more detailed assistance."
5. Be professional, friendly, and concise
6. Format your response as if speaking directly to the customer

RESPONSE FORMAT:
Provide your response in the following JSON format:

{{
  "response_text": "Your drafted response here with [Source: filename] citations",
  "citations": ["list", "of", "source", "filenames", "used"],
  "confidence": "high/medium/low",
  "escalation_needed": false,
  "escalation_reason": "reason if escalation needed, otherwise null"
}}

Return ONLY valid JSON, no markdown, no code blocks."""

        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        }

        response_data = None
        last_response = None
        for max_tokens in (512, 384, 256):
            response = requests.post(
                OPENROUTER_CHAT_URL,
                headers=headers,
                json={
                    "model": HAIKU_MODEL,
                    "messages": [{"role": "user", "content": prompt}],
                    "max_tokens": max_tokens,
                },
                timeout=60,
            )
            last_response = response
            if response.status_code == 402:
                continue
            response.raise_for_status()
            response_data = response.json()
            break

        if response_data is None:
            raise Exception(
                "❌ OpenRouter credits insufficient for this request. "
                "Add credits at https://openrouter.ai/settings/credits"
            )

        content = response_data["choices"][0]["message"].get("content") or ""
        return _parse_model_json(content)

    except requests.exceptions.Timeout:
        raise Exception("❌ Claude Haiku API timeout (60s) - please try again") from None
    except requests.exceptions.ConnectionError:
        raise Exception("❌ Network connection error - check your internet connection") from None
    except requests.exceptions.HTTPError as exc:
        status = exc.response.status_code if exc.response is not None else None
        if status == 401:
            raise Exception("❌ Invalid API key - check your OPENROUTER_API_KEY") from exc
        if status == 429:
            raise Exception("❌ Rate limit exceeded - please wait a moment and try again") from exc
        raise Exception(f"❌ Claude Haiku API error (HTTP {status}): {exc}") from exc
    except requests.exceptions.RequestException as exc:
        raise Exception(f"❌ Claude Haiku API error: {exc}") from exc
    except json.JSONDecodeError:
        raise Exception("❌ Failed to parse response JSON - model returned invalid format") from None
    except KeyError as exc:
        raise Exception(f"❌ Unexpected API response format - missing field: {exc}") from exc
    except Exception as exc:
        if str(exc).startswith("❌"):
            raise
        raise Exception(f"❌ Response generation failed: {exc}") from exc


def answer_clarification(
    ticket_text: str,
    classification: Dict[str, Any],
    docs: List[Dict[str, Any]],
    draft_response: str,
    question: str,
    api_key: str,
) -> Dict[str, Any]:
    """
    Answer an agent follow-up question about the draft using ticket context and RAG docs.

    Args:
        ticket_text: Original ticket text.
        classification: Ticket classification metadata.
        docs: Retrieved knowledge docs used during drafting.
        draft_response: Current generated response draft.
        question: Agent's clarification question.
        api_key: OpenRouter API key.

    Returns:
        dict: Clarification answer with citations and confidence.
    """
    try:
        knowledge_context = "\n\n".join(
            f"[Source: {doc['source']}]\n{doc['content']}" for doc in docs
        )

        prompt = f"""You are a support copilot helping a support handler validate an AI draft.

You must answer ONLY from the provided ticket, classification, draft, and knowledge snippets.
If details are missing, clearly say so.

TICKET:
{ticket_text}

CLASSIFICATION:
{json.dumps(classification, ensure_ascii=True)}

CURRENT DRAFT:
{draft_response}

KNOWLEDGE SNIPPETS:
{knowledge_context}

HANDLER QUESTION:
{question}

Return JSON only (no markdown) with:
{{
  "answer": "short practical answer for the handler",
  "citations": ["source1.txt", "source2.txt"],
  "confidence": "high/medium/low",
  "needs_escalation": false
}}"""

        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        }
        strict_suffix = (
            "\n\nCRITICAL OUTPUT RULES:\n"
            "- Return ONE JSON object only.\n"
            "- No prose before or after JSON.\n"
            '- "citations" must be an array.\n'
            '- "confidence" must be one of: high, medium, low.\n'
            '- "needs_escalation" must be true or false.\n'
        )

        last_parse_error = None
        for attempt in range(2):
            attempt_prompt = prompt if attempt == 0 else f"{prompt}{strict_suffix}"
            response = requests.post(
                OPENROUTER_CHAT_URL,
                headers=headers,
                json={
                    "model": HAIKU_MODEL,
                    "messages": [{"role": "user", "content": attempt_prompt}],
                    "max_tokens": 384,
                    "temperature": 0,
                },
                timeout=45,
            )
            response.raise_for_status()
            content = response.json()["choices"][0]["message"].get("content") or ""
            try:
                return _parse_model_json(content)
            except json.JSONDecodeError as parse_exc:
                last_parse_error = parse_exc
                continue

        if last_parse_error is not None:
            raise last_parse_error
        raise Exception("❌ Clarification assistant returned empty content")
    except requests.exceptions.Timeout:
        raise Exception("❌ Clarification assistant timeout (45s) - please try again") from None
    except requests.exceptions.ConnectionError:
        raise Exception("❌ Network connection error - check your internet connection") from None
    except requests.exceptions.HTTPError as exc:
        status = exc.response.status_code if exc.response is not None else None
        if status == 401:
            raise Exception("❌ Invalid API key - check your OPENROUTER_API_KEY") from exc
        if status == 429:
            raise Exception("❌ Rate limit exceeded - please wait a moment and try again") from exc
        raise Exception(f"❌ Clarification assistant API error (HTTP {status}): {exc}") from exc
    except requests.exceptions.RequestException as exc:
        raise Exception(f"❌ Clarification assistant API error: {exc}") from exc
    except json.JSONDecodeError:
        raise Exception("❌ Failed to parse clarification JSON - model returned invalid format") from None
    except KeyError as exc:
        raise Exception(f"❌ Unexpected API response format - missing field: {exc}") from exc
    except Exception as exc:
        if str(exc).startswith("❌"):
            raise
        raise Exception(f"❌ Clarification assistant failed: {exc}") from exc


def format_final_response(
    generation_result: Dict[str, Any],
    classification: Dict[str, Any],
) -> str:
    """
    Format the draft response and metadata for terminal or log display.

    Args:
        generation_result: Result from generate_response().
        classification: Classification results from classify_ticket().

    Returns:
        str: Human-readable summary with category, draft text, and citations.
    """
    escalation_banner = (
        "⚠️  ESCALATION RECOMMENDED"
        if generation_result.get("escalation_needed")
        else "✓ Ready for Review"
    )
    escalation_reason = ""
    if generation_result.get("escalation_needed"):
        escalation_reason = (
            f"Reason: {generation_result.get('escalation_reason', '')}\n"
        )

    citations = generation_result.get("citations", [])
    citation_lines = "\n".join(f"  • {source}" for source in citations)

    return f"""
╔══════════════════════════════════════════════════════════════╗
║                    DRAFT RESPONSE                            ║
╚══════════════════════════════════════════════════════════════╝

Category: {classification.get('primary_category', 'Unknown')}
Priority: {classification.get('priority', 'Unknown')}
Complexity: {classification.get('complexity', 'Unknown')}
Confidence: {generation_result.get('confidence', 'unknown').upper()}

{escalation_banner}
{escalation_reason}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

{generation_result.get('response_text', 'No response generated')}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

SOURCES CITED:
{citation_lines}

╔══════════════════════════════════════════════════════════════╗
║  Actions: [APPROVE & SEND] [EDIT] [ESCALATE]                ║
╚══════════════════════════════════════════════════════════════╝
"""
