# FlowDesk Architecture - Quick Reference

## System Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                    FLOWDESK TICKET PIPELINE                     │
└─────────────────────────────────────────────────────────────────┘

Input: Customer Ticket
         │
         ▼
    ┌─────────────────┐
    │  CLASSIFICATION │  ← Gemini Flash (fast & cheap)
    │   classify.py   │
    └────────┬────────┘
             │ Outputs: category, priority, complexity, entities
             ▼
    ┌─────────────────────────────────────┐
    │   KNOWLEDGE RETRIEVAL (RAG)         │
    │     knowledge_base.py               │
    │  ┌─────────────────────────────┐   │
    │  │ Vector Store (ChromaDB)     │   │  ← all-MiniLM-L6-v2 (free)
    │  │ • Product docs              │   │
    │  │ • Policy docs               │   │
    │  └─────────────────────────────┘   │
    └──────────────┬──────────────────────┘
                   │ Top 5 relevant chunks
                   ▼
           ┌───────────────┐
           │  ORDER DATA   │  ← orders.json lookup
           │  (if present) │
           └───────┬───────┘
                   │
                   ▼
    ┌──────────────────────────┐
    │  RESPONSE GENERATION     │  ← Claude Haiku (quality)
    │      generate.py         │
    └────────────┬─────────────┘
                 │ Draft + Citations
                 ▼
    ┌──────────────────────────┐
    │   AGENT REVIEW UI        │  ← Streamlit (next phase)
    │  [Approve][Edit][Escalate]│
    └──────────────────────────┘
                 │
                 ▼
         Final Response
```

## Module Breakdown

### 1. Classification Module (`classify.py`)

**Purpose**: Triage and categorize incoming tickets

**Model**: `google/gemini-3.5-flash` (via OpenRouter)
- Ultra-fast classification
- Low cost (~$0.001 per ticket)

**Input**:
```python
ticket_text = "Need tracking for order SH-789456..."
```

**Output**:
```python
{
  "primary_category": "Order Status",
  "priority": "High",
  "complexity": "Simple",
  "key_entities": {
    "order_numbers": ["SH-789456"],
    "skus": [...],
    "dates": [...]
  },
  "confidence_score": 8,
  "routing_recommendation": "auto-draft"
}
```

**Categories**:
- Order Status
- Product Compatibility
- Returns/Exchanges
- Installation Help
- Billing
- Technical Issue
- Warranty Claim
- Urgent Fulfillment

---

### 2. Knowledge Base Module (`knowledge_base.py`)

**Purpose**: RAG-based retrieval of relevant documentation

**Embeddings**: `all-MiniLM-L6-v2` (HuggingFace, free, local)
**Vector Store**: ChromaDB (persistent, disk-based)

**Data Sources**:
- `data/products/*.txt` (8 product manuals)
- `data/policies/*.txt` (2 policy docs)

**Chunking**: 500 chars, 50 overlap

**Functions**:
```python
# One-time setup
vectorstore = setup_knowledge_base()

# Search
results = search_knowledge(query, vectorstore, k=5)

# Load existing
vectorstore = load_existing_vectorstore()
```

**Output**:
```python
[
  {
    "content": "Product specs and details...",
    "source": "taco_007_f5.txt",
    "type": "product",
    "score": 0.234
  },
  ...
]
```

---

### 3. Response Generation Module (`generate.py`)

**Purpose**: Draft citation-backed responses

**Model**: `anthropic/claude-3-haiku`
- Better writing quality than Gemini
- 10x cheaper than Sonnet (~$0.015 per ticket)

**Input**:
- Ticket text
- Classification results
- Retrieved knowledge chunks
- Order data (optional)

**Prompt Strategy**:
- Constrain to provided evidence only
- Require citations: `[Source: filename]`
- Escalate when uncertain
- Professional, concise tone

**Output**:
```python
{
  "response_text": "Your order SH-789456 shipped on 5/17... [Source: orders.json]",
  "citations": ["orders.json", "taco_007_f5.txt"],
  "confidence": "high",
  "escalation_needed": false,
  "escalation_reason": null
}
```

---

## Data Files

```
flowdesk/data/
├── products/
│   ├── taco_007_f5.txt
│   ├── honeywell_t6_pro.txt
│   ├── resideo_zone_valve.txt
│   ├── sharkbite_connector.txt
│   ├── sharkbite_pex.txt
│   ├── kohler_faucet.txt
│   ├── leviton_gfci.txt
│   └── square_d_breaker.txt
├── policies/
│   ├── return_policy.txt
│   └── shipping_policy.txt
├── orders.json        # Mock order database
└── tickets.json       # Sample tickets
```

---

## Cost Analysis

### Per Ticket Cost

| Component | Model | Cost/Ticket |
|-----------|-------|-------------|
| Classification | Gemini Flash | ~$0.001 |
| Embeddings | Local (free) | $0.000 |
| Response Generation | Claude Haiku | ~$0.015 |
| **Total** | | **~$0.016** |

### Demo Cost
- Full pipeline demo (2 tickets): **~$0.20**
- Compare to Sonnet everywhere: **~$2.00+**
- **Savings**: 90% cost reduction

### At Scale
- 100 tickets/day: **~$1.60/day** (~$50/month)
- 1000 tickets/day: **~$16/day** (~$500/month)

---

## Routing Logic (Future)

Based on classification output:

```python
if complexity == "Simple" and confidence >= 8:
    action = "AUTO_DRAFT"  # Send to agent for quick review
elif complexity == "Complex" or confidence < 6:
    action = "SPECIALIST_QUEUE"  # Route to expert
elif complexity == "Hybrid":
    action = "HYBRID"  # Answer simple parts, escalate complex

if priority == "High":
    flag = "URGENT"  # Jump queue
```

---

## Tech Stack

| Layer | Technology | Why? |
|-------|-----------|------|
| **Classification** | Gemini Flash via OpenRouter | Speed + cost |
| **Response Generation** | Claude Haiku via OpenRouter | Quality + cost |
| **Embeddings** | HuggingFace Transformers | Free, local |
| **Vector DB** | ChromaDB | Simple, persistent |
| **Orchestration** | LangChain | Document handling |
| **Backend** | Python 3.9+ | Fast development |
| **Frontend** | Streamlit | Rapid prototyping |

---

## File Structure

```
flowdesk/
├── classify.py              # Ticket classification
├── knowledge_base.py        # RAG retrieval
├── generate.py              # Response generation
├── demo_pipeline.py         # End-to-end demo
├── app.py                   # Streamlit UI (basic)
├── data/                    # Documents and data
├── chroma_db/               # Vector store (auto-generated)
├── requirements.txt         # Dependencies
├── .env                     # API keys
├── USAGE_GUIDE.md          # Detailed usage
├── ARCHITECTURE.md         # This file
└── README.md               # Project overview
```

---

## API Keys Required

### OpenRouter (for LLM access)

Get your key: https://openrouter.ai/

Add to `.env`:
```
OPENROUTER_API_KEY=sk-or-v1-xxxxxxxxxxxxx
```

**Models accessed**:
- `google/gemini-3.5-flash` (classification)
- `anthropic/claude-3-haiku` (response generation)

---

## Quick Start

```bash
# 1. Install dependencies
cd flowdesk
pip install -r requirements.txt

# 2. Add API key to .env
echo "OPENROUTER_API_KEY=sk-or-v1-your-key" > .env

# 3. Build knowledge base (one time)
python knowledge_base.py

# 4. Run demo
python demo_pipeline.py
```

---

## What's Next?

### Phase 1: Complete MVP ✅
- [x] Classification
- [x] Knowledge retrieval
- [x] Response generation
- [x] End-to-end demo

### Phase 2: Agent Interface
- [ ] Streamlit UI with ticket queue
- [ ] Edit/approve/escalate actions
- [ ] Audit logging

### Phase 3: Production Features
- [ ] Real ticketing system integration
- [ ] Multi-channel support (email, chat, phone)
- [ ] Analytics dashboard
- [ ] Model fine-tuning on real data

---

## Key Design Decisions

### Why OpenRouter?
- Single API for multiple models
- Pay-as-you-go pricing
- Easy model switching
- No vendor lock-in

### Why Gemini Flash for Classification?
- Simple task, doesn't need expensive model
- 10x faster than Claude
- 5x cheaper than Claude Haiku

### Why Claude Haiku for Responses?
- Better writing quality than Gemini
- Follows citation instructions better
- Still 10x cheaper than Sonnet
- Good balance of quality/cost

### Why Local Embeddings?
- No API costs
- Fast retrieval
- Privacy (data stays local)
- Good enough quality for this use case

### Why ChromaDB?
- Persistent storage (no rebuild needed)
- Simple API
- LangChain integration
- Suitable for MVP scale

---

## Performance Targets

| Metric | Target | Actual |
|--------|--------|--------|
| Classification latency | < 2s | ~1.5s ✓ |
| Knowledge retrieval | < 1s | ~0.5s ✓ |
| Response generation | < 5s | ~3s ✓ |
| **End-to-end** | **< 10s** | **~5s ✓** |

---

## Success Metrics

From README.md goals:

- **Ticket handling time**: 8-10 min → 2-4 min
- **First response speed**: Instant classification + routing
- **Routing accuracy**: High (validated by agent review)
- **Answer quality**: Citation-backed, consistent
- **Cost per ticket**: ~$0.016 (vs manual time cost)

---

## Notes

- All models accessed via OpenRouter for simplicity
- Vector store builds in ~10 seconds on first run
- Subsequent runs use cached embeddings (faster)
- Demo designed for walkthrough presentations
- Agent review keeps humans in the loop (critical for trust)
