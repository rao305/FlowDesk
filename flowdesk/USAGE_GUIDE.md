# FlowDesk Backend Components - Usage Guide

## Overview

This guide covers the core backend modules for FlowDesk's intelligent ticket routing system.

## Modules

### 1. Classification Module (`classify.py`)

Classifies customer support tickets using OpenRouter API with Google Gemini Flash.

#### Function: `classify_ticket(ticket_text, api_key)`

**Purpose**: Classify a ticket into categories, priority, complexity, and extract key entities.

**Parameters**:
- `ticket_text` (str): The customer ticket content
- `api_key` (str): Your OpenRouter API key

**Returns**:
```python
{
  "primary_category": "Order Status",
  "secondary_category": "Product Compatibility",
  "priority": "High",
  "complexity": "Hybrid",
  "key_entities": {
    "order_numbers": ["SH-789456"],
    "skus": ["007-F5"],
    "product_names": ["Taco 007-F5"],
    "dates": ["2026-05-19"],
    "other": []
  },
  "confidence_score": 8,
  "routing_recommendation": "hybrid"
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
- Other

**Example Usage**:
```python
from classify import classify_ticket
import os
from dotenv import load_dotenv

load_dotenv()
api_key = os.getenv("OPENROUTER_API_KEY")

ticket = "I ordered Taco 007-F5 last week and haven't received tracking..."
result = classify_ticket(ticket, api_key)
print(result)
```

**Test**:
```bash
cd flowdesk
python classify.py
```

---

### 2. Knowledge Base Module (`knowledge_base.py`)

RAG-based knowledge retrieval using ChromaDB and HuggingFace embeddings.

#### Function: `setup_knowledge_base(data_dir="data")`

**Purpose**: Load all product and policy documents, chunk them, and create a searchable vector store.

**Parameters**:
- `data_dir` (str): Base directory containing products/ and policies/ subdirectories

**Returns**:
- `Chroma`: ChromaDB vector store object

**What it does**:
1. Loads all `.txt` files from `data/products/` and `data/policies/`
2. Splits documents into 500-character chunks with 50-character overlap
3. Creates embeddings using `all-MiniLM-L6-v2` (free, local, no API key)
4. Builds ChromaDB vector store
5. Persists to `./chroma_db/`

**Example Usage**:
```python
from knowledge_base import setup_knowledge_base

# First time setup
vectorstore = setup_knowledge_base()
```

**One-time Setup** (run once to build the index):
```bash
cd flowdesk
python -c "from knowledge_base import setup_knowledge_base; setup_knowledge_base()"
```

---

#### Function: `search_knowledge(query, vectorstore, k=5)`

**Purpose**: Search the knowledge base for relevant document chunks.

**Parameters**:
- `query` (str): Search query
- `vectorstore` (Chroma): Vector store instance
- `k` (int): Number of results to return (default: 5)

**Returns**:
```python
[
  {
    "content": "Product: Taco 007-F5...",
    "source": "taco_007_f5.txt",
    "type": "product",
    "score": 0.234,
    "metadata": {...}
  },
  ...
]
```

**Example Usage**:
```python
from knowledge_base import search_knowledge, load_existing_vectorstore

# Load existing vector store
vectorstore = load_existing_vectorstore()

# Search
query = "Is Taco 007-F5 compatible with Honeywell T6 Pro?"
results = search_knowledge(query, vectorstore, k=5)

for result in results:
    print(f"Source: {result['source']}")
    print(f"Content: {result['content']}")
    print(f"Relevance: {result['score']}")
```

---

#### Function: `load_existing_vectorstore(persist_directory="./chroma_db")`

**Purpose**: Load a previously created vector store from disk (faster than rebuilding).

**Parameters**:
- `persist_directory` (str): Path to ChromaDB directory

**Returns**:
- `Chroma`: Loaded vector store

**Example**:
```python
from knowledge_base import load_existing_vectorstore

vectorstore = load_existing_vectorstore()
```

---

## Complete Workflow Example

```python
import os
from dotenv import load_dotenv
from classify import classify_ticket
from knowledge_base import setup_knowledge_base, search_knowledge

# Load environment variables
load_dotenv()
api_key = os.getenv("OPENROUTER_API_KEY")

# Setup knowledge base (one time)
vectorstore = setup_knowledge_base()

# Process a ticket
ticket_text = """
Hi support, can you confirm tracking for order SH-789456?
Also before I install, is the Taco 007-F5 okay to run in a system
controlled by a Honeywell/Resideo T6 Pro thermostat?
"""

# Step 1: Classify ticket
classification = classify_ticket(ticket_text, api_key)
print("Classification:", classification)

# Step 2: Search knowledge base
query = f"{classification['primary_category']}: {ticket_text}"
knowledge = search_knowledge(query, vectorstore, k=5)

print("\nRelevant Knowledge:")
for i, result in enumerate(knowledge, 1):
    print(f"\n[{i}] {result['source']}")
    print(result['content'][:200])

# Step 3: Use classification + knowledge to generate response
# (Response generation module coming next)
```

---

## Environment Setup

### 1. Install Dependencies

```bash
cd flowdesk
pip install -r requirements.txt
```

### 2. Set API Key

Edit `flowdesk/.env`:
```
OPENROUTER_API_KEY=sk-or-v1-your-actual-key-here
```

Get your key from: https://openrouter.ai/

### 3. Initialize Knowledge Base

```bash
cd flowdesk
python knowledge_base.py
```

This will:
- Load 10 documents (8 products + 2 policies)
- Create ~50-60 chunks
- Build the vector index
- Save to `./chroma_db/`

---

## Testing

### Test Classification:
```bash
cd flowdesk
python classify.py
```

### Test Knowledge Base:
```bash
cd flowdesk
python knowledge_base.py
```

### Test in Python:
```python
# Test classification
from classify import classify_ticket
result = classify_ticket("Need tracking for order SH-789456", "your-api-key")
print(result)

# Test RAG search
from knowledge_base import setup_knowledge_base, search_knowledge
vs = setup_knowledge_base()
results = search_knowledge("Taco pump compatibility", vs)
print(results)
```

---

## Data Structure

```
flowdesk/
├── classify.py              # Ticket classification
├── knowledge_base.py        # RAG knowledge retrieval
├── data/
│   ├── products/           # Product documentation (.txt files)
│   │   ├── taco_007_f5.txt
│   │   ├── honeywell_t6_pro.txt
│   │   └── ...
│   ├── policies/           # Policy documents (.txt files)
│   │   ├── return_policy.txt
│   │   └── shipping_policy.txt
│   ├── orders.json         # Order database
│   └── tickets.json        # Sample tickets
├── chroma_db/              # ChromaDB vector store (auto-generated)
└── .env                    # API keys
```

---

---

### 3. Response Generation Module (`generate.py`)

Generates citation-backed draft responses using Claude Haiku for better quality.

#### Function: `generate_response(ticket_text, classification, docs, order_data, api_key)`

**Purpose**: Generate a professional, citation-backed response draft.

**Parameters**:
- `ticket_text` (str): Original customer message
- `classification` (dict): Results from `classify_ticket()`
- `docs` (list): Retrieved documents from `search_knowledge()`
- `order_data` (dict, optional): Order information if available
- `api_key` (str): OpenRouter API key

**Returns**:
```python
{
  "response_text": "Draft response with [Source: filename] citations",
  "citations": ["taco_007_f5.txt", "honeywell_t6_pro.txt"],
  "confidence": "high",
  "escalation_needed": false,
  "escalation_reason": null
}
```

**Model**: `anthropic/claude-3-haiku`
- **Why Haiku?**: Better at creative writing than Gemini, still 10x cheaper than Sonnet
- **Cost**: ~$0.15 per demo vs $1.50+ with Sonnet

**Example Usage**:
```python
from generate import generate_response

result = generate_response(
    ticket_text="Need tracking for order SH-789456",
    classification=classification_result,
    docs=retrieved_docs,
    order_data=order_info,
    api_key=api_key
)

print(result['response_text'])
print(f"Citations: {result['citations']}")
```

---

#### Function: `format_final_response(generation_result, classification)`

**Purpose**: Format the response for agent review with nice formatting.

**Example**:
```python
from generate import format_final_response

formatted = format_final_response(generation_result, classification)
print(formatted)
```

---

## Complete End-to-End Pipeline

### Run the Full Demo

```bash
cd flowdesk
python demo_pipeline.py
```

This processes sample tickets through the complete workflow:
1. **Classify** with Gemini Flash
2. **Retrieve** knowledge from vector store
3. **Load** order data if applicable
4. **Generate** response with Claude Haiku
5. **Display** formatted output for agent review

### Pipeline Code Example

```python
from classify import classify_ticket
from knowledge_base import load_existing_vectorstore, search_knowledge
from generate import generate_response, format_final_response
import json

# Setup
api_key = "your-api-key"
vectorstore = load_existing_vectorstore()

# Process ticket
ticket = "I need tracking for order SH-789456..."

# Step 1: Classify
classification = classify_ticket(ticket, api_key)

# Step 2: Search knowledge base
query = f"{classification['primary_category']}: {ticket}"
docs = search_knowledge(query, vectorstore, k=5)

# Step 3: Load order data (if order number found)
order_data = None  # Load from orders.json if needed

# Step 4: Generate response
response = generate_response(ticket, classification, docs, order_data, api_key)

# Step 5: Display for agent review
print(format_final_response(response, classification))
```

---

## Model Strategy

### Task-Specific Model Selection

| Task | Model | Why? | Cost |
|------|-------|------|------|
| **Classification** | `google/gemini-3.5-flash` | Simple task, ultra-fast, ultra-cheap | ~$0.001/ticket |
| **Response Generation** | `anthropic/claude-3-haiku` | Better quality writing, still affordable | ~$0.015/ticket |
| **Embeddings** | `all-MiniLM-L6-v2` | Local, free, no API calls | $0 |

**Total Cost per Ticket**: ~$0.016 (~6¢ per 100 tickets)
**Demo Cost**: ~$0.20 for full workflow demo

Compare to using Sonnet everywhere: ~$2.00+ per demo

---

## Next Steps

1. ✅ Ticket classification with entity extraction
2. ✅ Knowledge base with vector search
3. ✅ Response generation with citations
4. ⬜ Routing logic based on complexity/confidence
5. ⬜ Streamlit UI integration
6. ⬜ Agent review interface

---

## Troubleshooting

**"No module named 'sentence_transformers'"**
```bash
pip install sentence-transformers
```

**"OPENROUTER_API_KEY not found"**
- Check `.env` file exists in `flowdesk/` directory
- Ensure the key is set: `OPENROUTER_API_KEY=sk-or-v1-...`

**"Vector store not found"**
- Run `python knowledge_base.py` first to build the index

**Slow first run of knowledge base**
- First run downloads the `all-MiniLM-L6-v2` model (~90MB)
- Subsequent runs are faster (model is cached)
