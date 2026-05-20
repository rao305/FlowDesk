"""Ticket classification module using OpenRouter API with Google Gemini Flash."""

import json
from typing import Any, Dict

import requests

OPENROUTER_CHAT_URL = "https://openrouter.ai/api/v1/chat/completions"
# gemini-3.5-flash can return reasoning-only output; 2.0-flash is reliable for JSON triage
GEMINI_MODEL = "google/gemini-2.0-flash-001"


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


def classify_ticket(ticket_text: str, api_key: str) -> Dict[str, Any]:
    """
    Classify customer service ticket using Google Gemini Flash.

    Args:
        ticket_text: The customer's message.
        api_key: OpenRouter API key.

    Returns:
        dict: Classification with category, priority, complexity, entities,
            confidence_score, and routing_recommendation.

    Raises:
        Exception: If API call fails or response is invalid.
    """
    try:
        prompt = f"""Classify this customer service ticket.

Ticket: {ticket_text}

Return JSON only (no markdown) with:
- primary_category: Order Status, Product Compatibility, Returns/Exchanges, Installation Help, Billing, Technical Issue, Warranty Claim, Urgent Fulfillment, or Other
- secondary_category: if applicable, else null
- priority: High, Medium, or Low
- complexity: Simple, Complex, or Hybrid
- key_entities: {{"order_numbers": [], "skus": [], "product_names": [], "dates": [], "other": []}}
- confidence_score: 0-10
- routing_recommendation: auto-draft, specialist-queue, or hybrid"""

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
                    "model": GEMINI_MODEL,
                    "messages": [{"role": "user", "content": prompt}],
                    "max_tokens": max_tokens,
                },
                timeout=30,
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

        message = response_data["choices"][0]["message"]
        content = message.get("content") or ""
        if not content.strip():
            raise ValueError("Model returned empty content; try again or switch model")
        content = _strip_markdown_json_fence(content)

        return json.loads(content)

    except requests.exceptions.Timeout:
        raise Exception("❌ Gemini Flash API timeout (30s) - please try again") from None
    except requests.exceptions.ConnectionError:
        raise Exception("❌ Network connection error - check your internet connection") from None
    except requests.exceptions.HTTPError as exc:
        status = exc.response.status_code if exc.response is not None else None
        if status == 401:
            raise Exception("❌ Invalid API key - check your OPENROUTER_API_KEY") from exc
        if status == 429:
            raise Exception("❌ Rate limit exceeded - please wait a moment and try again") from exc
        raise Exception(f"❌ Gemini Flash API error (HTTP {status}): {exc}") from exc
    except requests.exceptions.RequestException as exc:
        raise Exception(f"❌ Gemini Flash API error: {exc}") from exc
    except json.JSONDecodeError:
        raise Exception("❌ Failed to parse classification JSON - model returned invalid format") from None
    except KeyError as exc:
        raise Exception(f"❌ Unexpected API response format - missing field: {exc}") from exc
    except Exception as exc:
        if str(exc).startswith("❌"):
            raise
        raise Exception(f"❌ Classification failed: {exc}") from exc
