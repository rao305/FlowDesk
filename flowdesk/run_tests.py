"""CLI test runner for the FlowDesk classify → RAG → generate pipeline."""

import json
import os
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional

from dotenv import load_dotenv

from classify import classify_ticket
from generate import generate_response
from knowledge_base import load_existing_vectorstore, search_knowledge, setup_knowledge_base

GREEN = "\033[92m"
RED = "\033[91m"
YELLOW = "\033[93m"
BLUE = "\033[94m"
RESET = "\033[0m"


def _emit(message: str) -> None:
    """Write a line to stdout for CLI test output."""
    sys.stdout.write(f"{message}\n")


def print_section(title: str) -> None:
    """
    Print a section header to the terminal.

    Args:
        title: Section title text.
    """
    _emit(f"\n{BLUE}{'=' * 70}{RESET}")
    _emit(f"{BLUE}{title}{RESET}")
    _emit(f"{BLUE}{'=' * 70}{RESET}\n")


def print_success(msg: str) -> None:
    """
    Print a success line to the terminal.

    Args:
        msg: Message to display.
    """
    _emit(f"{GREEN}✓ {msg}{RESET}")


def print_error(msg: str) -> None:
    """
    Print an error line to the terminal.

    Args:
        msg: Message to display.
    """
    _emit(f"{RED}✗ {msg}{RESET}")


def print_info(msg: str) -> None:
    """
    Print an informational line to the terminal.

    Args:
        msg: Message to display.
    """
    _emit(f"{YELLOW}ℹ {msg}{RESET}")


def lookup_order(
    classification: Dict[str, Any],
    orders_path: str = "data/orders.json",
) -> Optional[Dict[str, Any]]:
    """
    Resolve order data when classification extracted an order number.

    Args:
        classification: Output from classify_ticket() with key_entities.
        orders_path: Path to the mock orders JSON file.

    Returns:
        dict | None: Matching order record, or None if not found.
    """
    entities = classification.get("key_entities", {})
    order_numbers = entities.get("order_numbers") or []
    if not order_numbers:
        return None

    # Extract order number from classification entities
    order_num = order_numbers[0]

    with open(orders_path, encoding="utf-8") as file:
        orders: List[Dict[str, Any]] = json.load(file)

    # Check if order exists in database before querying downstream steps
    return next((order for order in orders if order["order_id"] == order_num), None)


def test_ticket(
    ticket_id: str,
    ticket_data: Dict[str, Any],
    api_key: str,
    vectorstore: Any,
) -> bool:
    """
    Run classify, RAG search, and generate for a single ticket.

    Args:
        ticket_id: Ticket identifier for reporting.
        ticket_data: Ticket payload from tickets.json.
        api_key: OpenRouter API key.
        vectorstore: Chroma vector store instance.

    Returns:
        bool: True if all pipeline steps succeed.
    """
    print_section(f"Testing {ticket_id}")

    customer_message = ticket_data.get("customer_message", ticket_data.get("body", ""))

    _emit("Step 1: Classification...")
    try:
        classification = classify_ticket(customer_message, api_key)
        print_success("Classification complete")
        _emit(f"  Category: {classification.get('primary_category', 'Unknown')}")
        _emit(f"  Priority: {classification.get('priority', 'Unknown')}")
        _emit(f"  Complexity: {classification.get('complexity', 'Unknown')}")
        if classification.get("secondary_category"):
            _emit(f"  Secondary: {classification.get('secondary_category')}")
    except Exception as exc:
        print_error(f"Classification failed: {exc}")
        return False

    _emit("\nStep 2: Knowledge Search...")
    try:
        docs = search_knowledge(customer_message, vectorstore, k=3)
        print_success(f"Found {len(docs)} relevant documents")
        for index, doc in enumerate(docs[:3], 1):
            _emit(f"  [{index}] {doc['source']} (score: {doc['score']:.3f})")
    except Exception as exc:
        print_error(f"Knowledge search failed: {exc}")
        return False

    order_data = None
    entities = classification.get("key_entities", {})
    if entities.get("order_numbers"):
        _emit("\nStep 2b: Order Data Lookup...")
        try:
            order_data = lookup_order(classification)
            order_num = entities["order_numbers"][0]
            if order_data:
                print_success(f"Found order: {order_num} ({order_data['status']})")
            else:
                print_info(f"Order {order_num} not found in database")
        except Exception as exc:
            print_error(f"Order lookup failed: {exc}")

    _emit("\nStep 3: Response Generation...")
    try:
        response = generate_response(
            customer_message, classification, docs, order_data, api_key
        )
        print_success("Response generated")
        _emit(f"  Confidence: {response.get('confidence', 'unknown')}")
        _emit(f"  Escalation needed: {response.get('escalation_needed', False)}")
        _emit(f"  Citations: {len(response.get('citations', []))}")

        _emit("\n--- Draft Response Preview ---")
        draft_text = response.get("response_text", "")
        preview = draft_text[:300] + "..." if len(draft_text) > 300 else draft_text
        _emit(preview)
        _emit("--- End Preview ---\n")

        if response.get("citations"):
            _emit("Sources cited:")
            for citation in response["citations"]:
                _emit(f"  • {citation}")

        if response.get("escalation_needed"):
            print_info(
                f"Escalation reason: {response.get('escalation_reason', 'Not specified')}"
            )

        return True

    except Exception as exc:
        print_error(f"Response generation failed: {exc}")
        return False


def main() -> None:
    """Run the full backend test suite against all tickets in tickets.json."""
    print_section("FlowDesk Backend Tests")

    load_dotenv()
    api_key = os.getenv("OPENROUTER_API_KEY")

    if not api_key:
        print_error("OPENROUTER_API_KEY not found in .env file")
        return

    print_success("API key loaded")

    _emit("\nInitializing knowledge base...")
    try:
        if Path("./chroma_db").exists():
            vectorstore = load_existing_vectorstore()
            print_success("Loaded existing knowledge base")
        else:
            vectorstore = setup_knowledge_base()
            print_success("Created new knowledge base")
    except Exception as exc:
        print_error(f"Knowledge base initialization failed: {exc}")
        return

    _emit("\nLoading test tickets...")
    try:
        with open("data/tickets.json", encoding="utf-8") as file:
            tickets: List[Dict[str, Any]] = json.load(file)
        print_success(f"Loaded {len(tickets)} tickets")
    except Exception as exc:
        print_error(f"Failed to load tickets: {exc}")
        return

    results: Dict[str, bool] = {}
    for ticket in tickets:
        ticket_id = ticket["id"]
        success = test_ticket(ticket_id, ticket, api_key, vectorstore)
        results[ticket_id] = success

        if success:
            print_success(f"{ticket_id} PASSED")
        else:
            print_error(f"{ticket_id} FAILED")

        _emit("\n" + "-" * 70)

    print_section("Test Summary")
    passed = sum(1 for value in results.values() if value)
    total = len(results)
    pass_rate = (passed / total * 100) if total > 0 else 0

    _emit(f"Tests Passed: {passed}/{total} ({pass_rate:.1f}%)")

    for ticket_id, success in results.items():
        status = f"{GREEN}PASS{RESET}" if success else f"{RED}FAIL{RESET}"
        _emit(f"  {ticket_id}: {status}")

    if passed == total:
        print_success("\nAll tests passed! Ready for Streamlit testing.")
    else:
        print_error(f"\n{total - passed} test(s) failed. Fix issues before Streamlit testing.")


if __name__ == "__main__":
    main()
