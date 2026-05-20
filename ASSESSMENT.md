# FlowDesk — AI Enablement Intern Assessment

---

## PART 2: Solution Design Deep Dive

### Solution Overview

FlowDesk is an intelligent ticket routing system combining:

- **AI-powered classification** — Google Gemini 3.5 Flash (`google/gemini-3.5-flash` via OpenRouter)
- **RAG-based knowledge search** — ChromaDB + HuggingFace `all-MiniLM-L6-v2` (local embeddings, no API cost)
- **Draft response generation** — Anthropic Claude 3 Haiku (`anthropic/claude-3-haiku` via OpenRouter)
- **Human review interface** — Streamlit (`flowdesk/app.py`)

All LLM calls route through **OpenRouter** using a single `OPENROUTER_API_KEY`, which simplifies billing and model swapping during pilots.

### Why These Models

**Classification (Gemini 3.5 Flash)**

- Structured triage task (category, priority, complexity, entities)
- Fast response time (typically under 2 seconds per ticket)
- Strong at JSON-only output when prompted strictly
- Low cost relative to frontier models (~$0.10 per 1M input tokens; pricing via OpenRouter)

**Response generation (Claude 3 Haiku)**

- Higher-quality natural language for customer-facing drafts than small classifiers alone
- Professional, concise CS tone
- Reliable at following citation and escalation instructions in the prompt
- Cost-effective for generation (~$0.25 per 1M input tokens; pricing via OpenRouter)

**Embeddings (HuggingFace MiniLM-L6-v2)**

- Runs locally — no per-query embedding API fees
- Sufficient for prototype-scale product and policy retrieval

**Result:** ~**$0.15** total estimated cost for a full demo run (classify + RAG + generate across sample tickets) vs **$1+** if the same flow used Claude Sonnet for both steps.

### Architecture

1. **Ticket arrives** → Gemini 3.5 Flash classifies (category, priority, complexity, `key_entities`, `routing_recommendation`)
2. **RAG retrieval** → ChromaDB searches chunked product docs (`data/products/`) and policies (`data/policies/`); optional lookup in `data/orders.json` when an order number is extracted
3. **Draft generation** → Claude 3 Haiku produces a citation-backed reply using only retrieved context and order data
4. **Agent review** → Streamlit UI: edit draft, approve and send, regenerate, or escalate

```
Ticket → classify.py (Gemini 3.5 Flash)
      → knowledge_base.py (Chroma + MiniLM)
      → generate.py (Claude 3 Haiku)
      → app.py (Streamlit agent review)
```

### Example Prototype

**Screenshots** *(add to submission)*

- Incoming tickets queue (`current_screen = tickets`)
- Processing pipeline (classification → knowledge search → draft)
- Agent review with editable draft and citations
- Post-approval success metrics (time saved)

**Run locally:** `cd flowdesk && streamlit run app.py` → http://localhost:8501

#### Sample classification JSON

*Ticket TCK-51001 — order tracking + Taco 007-F5 / Honeywell T6 Pro compatibility (representative output)*

```json
{
  "primary_category": "Order Status",
  "secondary_category": "Product Compatibility",
  "priority": "High",
  "complexity": "Hybrid",
  "key_entities": {
    "order_numbers": ["SH-789456"],
    "skus": ["007-F5"],
    "product_names": ["Taco 007-F5", "Honeywell/Resideo T6 Pro"],
    "dates": [],
    "other": ["2-zone residential boiler"]
  },
  "confidence_score": 8,
  "routing_recommendation": "hybrid"
}
```

#### Sample draft response with sources

*Grounded on retrieved chunks + order record SH-789456*

```json
{
  "response_text": "Hi Evan,\n\nThanks for reaching out. Your order SH-789456 shipped on 2026-05-17 and is in transit — tracking number 1Z999AA10123456784, with estimated delivery 2026-05-21 [Source: orders.json].\n\nRegarding installation: the Taco 007-F5 is suitable for hydronic and zone-controlled residential boiler applications and is commonly paired with thermostat controls such as the Honeywell/Resideo T6 Pro when wired through appropriate zone relay panels [Source: taco_007_f5.txt] [Source: honeywell_t6_pro.txt]. Please confirm your zone relay wiring matches your 2-zone layout before startup.\n\nIf you need same-day confirmation on site, reply here and we will flag your ticket for priority follow-up.\n\nBest regards,\nSupplyHouse Support",
  "citations": [
    "taco_007_f5.txt",
    "honeywell_t6_pro.txt",
    "orders.json"
  ],
  "confidence": "high",
  "escalation_needed": false,
  "escalation_reason": null
}
```

### Sample Prompts

**Classification (Gemini 3.5 Flash)** — from `classify.py`:

> Classify this customer support ticket into the following categories and extract key information.
>
> Classify into:
> - primary_category: Order Status, Product Compatibility, Returns/Exchanges, Installation Help, Billing, Technical Issue, Warranty Claim, Urgent Fulfillment, Other
> - secondary_category: optional second category if multiple concerns
> - priority: High / Medium / Low
> - complexity: Simple / Complex / Hybrid
> - key_entities: order numbers (e.g. SH-789456), SKUs, product names, dates
> - confidence_score: 0–10
> - routing_recommendation: auto-draft / specialist-queue / hybrid
>
> Return ONLY valid JSON, no markdown, no code blocks.

**Response generation (Claude 3 Haiku)** — from `generate.py`:

> You are a professional customer support assistant for SupplyHouse.
> Answer ONLY based on the provided documentation and order data.
> ALWAYS cite sources using [Source: filename].
> If information is not in the provided docs, state that you need to escalate.
>
> TICKET CLASSIFICATION: {category, priority, complexity}
> CUSTOMER MESSAGE: {ticket}
> AVAILABLE KNOWLEDGE: {retrieved chunks}
> ORDER DATA: {order record if present}
>
> Return ONLY valid JSON with response_text, citations, confidence, escalation_needed.

### Implementation Considerations

**Data needed**

- Product catalog (250K SKUs with specs, compatibility matrices)
- Order management system (real-time tracking, delivery dates)
- Policy documents (returns, warranties, shipping)
- Historical tickets (for training and continuous improvement)

**Stakeholders**

- CS Team Lead — define success metrics and pilot scope
- IT / Security — API approvals, data access
- Product team — ensure catalog accuracy
- Training team — agent onboarding

**Key risks and mitigation**

| Risk | Mitigation |
|------|------------|
| Gemini / Haiku hallucinate wrong compatibility info | Require source citations; agent review; confidence thresholds; escalate when context is missing |
| Knowledge base becomes outdated | Automated daily sync with product catalog; flag stale docs |
| Agents lose trust after one bad answer | Pilot with early adopters; show sources and limitations transparently |
| Integration complexity with existing systems | Start with API connections; manual upload as MVP fallback |

**Success metrics**

- **Primary:** Average ticket resolution time (baseline ~8 min → target ~2 min)
- **Secondary:** Agent satisfaction, first-contact resolution, CSAT
- **Adoption:** Daily active users, queries per agent
- **Quality:** Citation accuracy, escalation rate

---

## PART 3: Executive One-Pager

*[Keep as written earlier — no changes needed]*
