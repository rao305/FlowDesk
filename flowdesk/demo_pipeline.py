"""Complete end-to-end demo of the FlowDesk ticket processing pipeline."""

import json
import os
from dotenv import load_dotenv

from classify import classify_ticket
from knowledge_base import setup_knowledge_base, search_knowledge, load_existing_vectorstore
from generate import generate_response, format_final_response


def load_order_by_id(order_id: str) -> dict:
    """Load order data from orders.json by order ID."""
    try:
        with open("data/orders.json", 'r') as f:
            orders = json.load(f)

        for order in orders:
            if order.get('order_id') == order_id:
                return order

        return None
    except Exception as e:
        print(f"Warning: Could not load order data: {e}")
        return None


def process_ticket(ticket_text: str, api_key: str, vectorstore) -> dict:
    """
    Complete ticket processing pipeline.

    Args:
        ticket_text: Customer ticket message
        api_key: OpenRouter API key
        vectorstore: ChromaDB vector store

    Returns:
        dict: Complete processing results
    """
    print("\n" + "=" * 70)
    print("STEP 1: CLASSIFYING TICKET (Gemini Flash)")
    print("=" * 70)

    classification = classify_ticket(ticket_text, api_key)
    print(json.dumps(classification, indent=2))

    print("\n" + "=" * 70)
    print("STEP 2: RETRIEVING RELEVANT KNOWLEDGE")
    print("=" * 70)

    # Build search query from ticket and classification
    search_query = f"{classification['primary_category']}: {ticket_text}"
    docs = search_knowledge(search_query, vectorstore, k=5)

    print(f"Found {len(docs)} relevant document chunks:")
    for i, doc in enumerate(docs, 1):
        print(f"\n[{i}] {doc['source']} (score: {doc['score']:.4f})")
        print(f"    {doc['content'][:100]}...")

    print("\n" + "=" * 70)
    print("STEP 3: CHECKING FOR ORDER DATA")
    print("=" * 70)

    # Extract order numbers from classification
    order_data = None
    order_numbers = classification.get('key_entities', {}).get('order_numbers', [])

    if order_numbers:
        order_id = order_numbers[0]
        print(f"Order number found: {order_id}")
        order_data = load_order_by_id(order_id)

        if order_data:
            print(f"✓ Order data loaded: {order_data['status'].upper()}")
            print(f"  Tracking: {order_data.get('tracking_number', 'N/A')}")
            print(f"  ETA: {order_data.get('estimated_delivery', 'N/A')}")
        else:
            print(f"✗ Order {order_id} not found in database")
    else:
        print("No order number detected in ticket")

    print("\n" + "=" * 70)
    print("STEP 4: GENERATING RESPONSE (Claude Haiku)")
    print("=" * 70)

    response_result = generate_response(
        ticket_text,
        classification,
        docs,
        order_data,
        api_key
    )

    # Format and display
    formatted_response = format_final_response(response_result, classification)
    print(formatted_response)

    return {
        "classification": classification,
        "retrieved_docs": docs,
        "order_data": order_data,
        "response": response_result
    }


def main():
    """Run the complete demo with sample tickets."""

    print("╔══════════════════════════════════════════════════════════════╗")
    print("║        FlowDesk - Intelligent Ticket Router Demo            ║")
    print("║  Classification: Gemini Flash | Responses: Claude Haiku     ║")
    print("╚══════════════════════════════════════════════════════════════╝")

    # Load environment
    load_dotenv()
    api_key = os.getenv("OPENROUTER_API_KEY")

    if not api_key:
        print("\n❌ Error: OPENROUTER_API_KEY not found in .env file")
        print("Please add your OpenRouter API key to flowdesk/.env")
        return

    # Load vector store
    print("\n📚 Loading knowledge base...")
    try:
        vectorstore = load_existing_vectorstore()
        print("✓ Knowledge base loaded successfully")
    except ValueError:
        print("Knowledge base not found. Building from scratch...")
        vectorstore = setup_knowledge_base()
        print("✓ Knowledge base created successfully")

    # Sample tickets
    tickets = [
        {
            "id": "TCK-51001",
            "text": """Hi support, can you confirm tracking for order SH-789456?
Also before I install, is the Taco 007-F5 okay to run in a system controlled
by a Honeywell/Resideo T6 Pro thermostat? This is for a 2-zone residential
boiler and I need to finish tomorrow morning."""
        },
        {
            "id": "TCK-51002",
            "text": """We ordered several SharkBite reducing connectors and opened two bags
before realizing we grabbed the wrong size. Can we return the unopened fittings,
and is there a restocking fee?"""
        }
    ]

    # Process each ticket
    for i, ticket in enumerate(tickets, 1):
        print("\n\n")
        print("╔══════════════════════════════════════════════════════════════╗")
        print(f"║  TICKET {i} of {len(tickets)}: {ticket['id']:<45} ║")
        print("╚══════════════════════════════════════════════════════════════╝")

        try:
            result = process_ticket(ticket['text'], api_key, vectorstore)

            # Save result for audit
            output_file = f"output_{ticket['id']}.json"
            with open(output_file, 'w') as f:
                json.dump(result, f, indent=2, default=str)
            print(f"\n💾 Results saved to {output_file}")

        except Exception as e:
            print(f"\n❌ Error processing ticket: {e}")
            import traceback
            traceback.print_exc()

        if i < len(tickets):
            input("\n⏸️  Press Enter to process next ticket...")

    print("\n\n")
    print("╔══════════════════════════════════════════════════════════════╗")
    print("║                      DEMO COMPLETE                           ║")
    print("╚══════════════════════════════════════════════════════════════╝")
    print("\n✓ All tickets processed successfully")
    print("\nModel Usage:")
    print("  • Classification: google/gemini-3.5-flash (fast & cheap)")
    print("  • Response Generation: anthropic/claude-3-haiku (quality & affordable)")
    print("\nEstimated Cost: ~$0.20 for full demo")


if __name__ == "__main__":
    main()
