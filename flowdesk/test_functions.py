import os
import json
from dotenv import load_dotenv
from classify import classify_ticket
from knowledge_base import setup_knowledge_base, search_knowledge
from generate import generate_response

# Load environment variables
load_dotenv()

# Get API key
api_key = os.getenv("OPENROUTER_API_KEY")
if not api_key:
    raise ValueError("OPENROUTER_API_KEY environment variable not set")

# Test ticket
test_ticket = """
Subject: Order Status Question
Body: Hi, I ordered the XT-2000 gaming mouse last week (Order #SH-789456) but
haven't received any shipping updates. When will it arrive? Also, will it work
with my Mac computer?
"""

print("=== TESTING COMPLETE FLOW ===\n")

# Test with Gemini Flash classification
print("Step 1: Classifying ticket with Gemini Flash...")
classification = classify_ticket(test_ticket, api_key)
print("\n=== CLASSIFICATION (Gemini Flash) ===")
print(json.dumps(classification, indent=2))

# Test knowledge search
print("\nStep 2: Searching knowledge base...")
vectorstore = setup_knowledge_base()
docs = search_knowledge(test_ticket, vectorstore)
print(f"\n=== FOUND {len(docs)} DOCUMENTS ===")
for i, doc in enumerate(docs, 1):
    print(f"\nDocument {i}:")
    print(f"Content: {doc['content'][:200]}...")
    print(f"Source: {doc['source']}")
    print(f"Type: {doc['type']}")
    print(f"Score: {doc['score']:.4f}")

# Mock order data (matching field names in generate.py)
order_data = {
    "order_id": "SH-789456",
    "status": "shipped",
    "tracking_number": "1Z999AA10123456784",
    "ship_date": "2026-05-14",
    "estimated_delivery": "2026-05-21"
}

# Test with Claude Haiku response generation
print("\nStep 3: Generating response with Claude Haiku...")
draft_result = generate_response(test_ticket, classification, docs, order_data, api_key)
print("\n=== DRAFT RESPONSE (Claude Haiku) ===")
print(json.dumps(draft_result, indent=2))

# Extract the response text for verification
draft_text = draft_result.get('response_text', '')

# Verify key components
print("\n=== VERIFICATION ===")
checks = {
    "Has tracking number": "1Z999AA10123456784" in draft_text,
    "Has compatibility info": any(word in draft_text.lower() for word in ["mac", "compatible", "work with"]),
    "Has sources/references": len(draft_result.get('citations', [])) > 0,
    "Has order number": "SH-789456" in draft_text
}

for check, passed in checks.items():
    status = "✓" if passed else "✗"
    print(f"{status} {check}")

all_passed = all(checks.values())
print(f"\n{'SUCCESS: All checks passed!' if all_passed else 'WARNING: Some checks failed'}")
