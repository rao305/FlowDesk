"""FlowDesk — Intelligent Ticket Router with RAG Knowledge Assistant."""

import json
import os
from pathlib import Path
from typing import Any, Dict, List, Optional

import streamlit as st
from dotenv import load_dotenv

from classify import classify_ticket
from generate import generate_response
from knowledge_base import load_existing_vectorstore, search_knowledge, setup_knowledge_base

load_dotenv()

st.set_page_config(page_title="FlowDesk", page_icon="🎯", layout="wide")

MODEL_BADGE = "🔷 Gemini 2.0 Flash  |  🟣 Claude Haiku"


def show_approval_success() -> None:
    """
    Show success message and time-saved metrics after agent approval.

    Displays balloons and comparative handle-time metrics for demo storytelling.
    """
    st.success("✅ Response sent!")
    col1, col2 = st.columns(2)
    with col1:
        st.metric("Time Saved", "6 minutes")
    with col2:
        st.metric("vs Manual", "8 min → 2 min")
    st.balloons()


def reset_ticket_state() -> None:
    """Clear processing and review state for the current ticket."""
    st.session_state.selected_ticket = None
    st.session_state.classification = None
    st.session_state.draft_response = None
    st.session_state.knowledge_docs = None
    st.session_state.order_data = None
    st.session_state.processing_stage = None


def lookup_order(
    classification: Dict[str, Any],
    orders: List[Dict[str, Any]],
) -> Optional[Dict[str, Any]]:
    """
    Resolve structured order data when classification extracted an order number.

    Args:
        classification: Output from classify_ticket() with key_entities.
        orders: All records from orders.json.

    Returns:
        dict | None: Matching order record, or None if not found.
    """
    entities = classification.get("key_entities", {})
    order_numbers = entities.get("order_numbers") or []
    if not order_numbers:
        return None

    # Extract order number from classification entities
    order_num = order_numbers[0]

    # Check if order exists in database before querying downstream steps
    return next((order for order in orders if order["order_id"] == order_num), None)


def init_session_state() -> None:
    """Initialize Streamlit session keys with default values on first load."""
    defaults = {
        "current_screen": "tickets",
        "selected_ticket": None,
        "classification": None,
        "draft_response": None,
        "knowledge_docs": None,
        "order_data": None,
        "processing_stage": None,
        "just_approved": False,
    }
    for key, value in defaults.items():
        if key not in st.session_state:
            st.session_state[key] = value


@st.cache_data
def load_tickets() -> List[Dict[str, Any]]:
    """
    Load support tickets from the mock inbox JSON file.

    Returns:
        List[dict]: Ticket records for the incoming queue screen.
    """
    with open("data/tickets.json", encoding="utf-8") as file:
        return json.load(file)


@st.cache_data
def load_orders() -> List[Dict[str, Any]]:
    """
    Load mock order records for structured order-status lookups.

    Returns:
        List[dict]: Order records keyed by order_id.
    """
    with open("data/orders.json", encoding="utf-8") as file:
        return json.load(file)


@st.cache_resource
def init_vectorstore():
    """
    Initialize or load the persisted ChromaDB knowledge base.

    Returns:
        Chroma: Vector store ready for search_knowledge().
    """
    if Path("./chroma_db").exists():
        return load_existing_vectorstore()
    return setup_knowledge_base()


init_session_state()

# Get API key
api_key = os.getenv("OPENROUTER_API_KEY")
if not api_key:
    st.error("⚠️ OPENROUTER_API_KEY not found in environment. Please add it to your .env file.")
    st.stop()

# Header
st.title("🎯 FlowDesk")
st.caption("Intelligent Ticket Routing for SupplyHouse Customer Service")
st.caption(MODEL_BADGE)
st.divider()

# ==============================================================================
# SIDEBAR
# ==============================================================================
with st.sidebar:
    st.image("https://via.placeholder.com/150x50/003d6a/ffffff?text=FlowDesk", use_container_width=True)

    st.header("📊 System Stats")

    tickets = load_tickets()
    st.metric("Tickets in Queue", len(tickets))
    st.metric("Knowledge Base", "13 docs")
    st.metric("Product Catalog", "8 SKUs")

    st.divider()

    st.header("🤖 AI Models")
    st.write("**Classification:**")
    st.caption("🔷 Google Gemini 2.0 Flash")
    st.caption("• Fast & efficient")
    st.caption("• Structured output")

    st.write("")
    st.write("**Response Generation:**")
    st.caption("🟣 Anthropic Claude 3 Haiku")
    st.caption("• Quality writing")
    st.caption("• Natural tone")

    st.write("")
    st.write("**Embeddings:**")
    st.caption("📚 HuggingFace MiniLM-L6-v2")
    st.caption("• Local & free")
    st.caption("• Fast retrieval")

    st.divider()

    st.header("ℹ️ About FlowDesk")
    st.write("""
    Intelligent ticket routing system
    combining AI classification, RAG-powered
    knowledge search, and draft generation.

    **Built for:** SupplyHouse Team
    **By:** Rohit Rao
    **Build Time:** 2 hours
    **Cost:** ~$0.15 per demo run
    """)

    st.divider()

    st.caption("Assessment Project - AI Enablement Intern")

# ==============================================================================
# SCREEN 1: INCOMING TICKETS
# ==============================================================================
if st.session_state.current_screen == 'tickets':
    st.header("📥 Incoming Tickets")
    st.caption(MODEL_BADGE)

    if st.session_state.just_approved:
        show_approval_success()
        st.info("💡 Tip: Pick the next ticket from the queue to keep first-response time low.")
        if st.button("📥 Back to queue", type="primary", use_container_width=True):
            st.session_state.just_approved = False
            st.rerun()
        st.divider()

    tickets = load_tickets()

    # Display tickets as expandable cards
    for ticket in tickets:
        priority_emoji = {
            'high': '🔴',
            'medium': '🟡',
            'low': '🟢'
        }.get(ticket['priority'].lower(), '⚪')

        with st.expander(
            f"{priority_emoji} **{ticket['id']}** — {ticket.get('subject', 'No subject')} "
            f"({ticket['channel']})"
        ):
            col1, col2 = st.columns([3, 1])

            with col1:
                st.write(f"**From:** {ticket.get('customer_name', 'Unknown')}")
                st.write(f"**Email:** {ticket.get('customer_email', 'Unknown')}")
                st.write(f"**Channel:** {ticket['channel'].upper()}")

            with col2:
                st.write(f"**Priority:** {ticket['priority'].upper()}")
                st.write(f"**Time:** {ticket['timestamp'][:16].replace('T', ' ')}")

            st.divider()
            st.write("**Customer Message:**")
            st.info(ticket.get('customer_message', ticket.get('body', 'No message')))
            st.info("💡 Tip: High-priority tickets are processed first — review urgency before sending.")

            st.divider()

            # Process button
            if st.button(
                "⚡ Process this ticket",
                key=f"process_{ticket['id']}",
                type="primary",
                use_container_width=True
            ):
                st.session_state.selected_ticket = ticket
                st.session_state.current_screen = 'processing'
                st.session_state.processing_stage = 'classifying'
                st.session_state.classification = None
                st.session_state.draft_response = None
                st.session_state.knowledge_docs = None
                st.session_state.order_data = None
                st.rerun()

# ==============================================================================
# SCREEN 2: PROCESSING & DRAFT RESPONSE
# ==============================================================================
elif st.session_state.current_screen == 'processing':
    ticket = st.session_state.selected_ticket

    if not ticket:
        st.error("No ticket selected. Returning to inbox.")
        st.session_state.current_screen = 'tickets'
        st.rerun()

    # Back button
    if st.button("← Back to Inbox"):
        st.session_state.current_screen = 'tickets'
        st.rerun()

    st.header("🤖 AI Processing")
    st.caption(MODEL_BADGE)
    st.write(f"Processing: **{ticket['id']}**")

    st.divider()

    # Display ticket info
    with st.container(border=True):
        col1, col2, col3 = st.columns(3)
        with col1:
            st.write(f"**From:** {ticket.get('customer_name', 'Unknown')}")
            st.write(f"**Email:** {ticket.get('customer_email', 'Unknown')}")
        with col2:
            st.write(f"**Channel:** {ticket['channel'].upper()}")
            st.write(f"**Priority:** {ticket['priority'].upper()}")
        with col3:
            st.write(f"**Time:** {ticket['timestamp'][:16].replace('T', ' ')}")

        st.divider()
        st.write("**Customer Message:**")
        st.info(ticket.get('customer_message', ticket.get('body', 'No message')))

    st.divider()

    # Step 1: Classification with Gemini Flash
    st.subheader("Step 1: Classification")
    st.caption("🔷 Gemini 2.0 Flash — fast structured triage")

    with st.spinner("🔍 Classifying with Gemini 2.0 Flash..."):
        try:
            customer_message = ticket.get('customer_message', ticket.get('body', ''))
            classification = classify_ticket(customer_message, api_key)
            st.session_state.classification = classification
            st.success("✓ Classification complete!")
        except Exception as e:
            st.error(f"Classification failed: {str(e)}")
            if st.button("← Back to Tickets"):
                st.session_state.current_screen = 'tickets'
                st.rerun()
            st.stop()

    col1, col2, col3 = st.columns(3)
    with col1:
        st.metric("Category", classification.get('primary_category', 'Unknown'))
    with col2:
        priority = classification.get('priority', 'Unknown')
        if priority == 'High':
            st.error(f"⚠️ {priority}")
        elif priority == 'Medium':
            st.warning(f"⚡ {priority}")
        else:
            st.success(f"✓ {priority}")
    with col3:
        st.metric("Complexity", classification.get('complexity', 'Unknown'))

    with st.expander("📋 Full Classification Details"):
        st.json(classification)

    st.info("💡 Tip: Check extracted order numbers and SKUs match the customer message.")

    st.divider()

    # Step 2: Knowledge Search
    st.subheader("Step 2: Knowledge Search")
    st.caption("📚 RAG · HuggingFace MiniLM-L6-v2 (local)")

    with st.spinner("📚 Searching knowledge base with RAG..."):
        try:
            vectorstore = init_vectorstore()
            docs = search_knowledge(customer_message, vectorstore, k=3)
            st.session_state.knowledge_docs = docs

            entities = classification.get("key_entities", {})
            if entities.get("order_numbers"):
                orders = load_orders()
                order_data = lookup_order(classification, orders)
                st.session_state.order_data = order_data
                if order_data:
                    st.info(f"📦 Found order data: {entities['order_numbers'][0]}")

            st.success(f"✓ Found {len(docs)} relevant documents")
        except Exception as e:
            st.error(f"Search failed: {str(e)}")
            st.stop()

    with st.expander("📄 Retrieved Documents"):
        for i, doc in enumerate(docs, 1):
            st.write(f"**Document {i}:** {doc.get('source', 'Unknown')} ({doc.get('type', 'unknown')})")
            st.caption(f"Relevance Score: {doc.get('score', 0):.3f}")
            st.text(doc.get('content', '')[:300] + "...")
            st.divider()

    st.info("💡 Tip: Open retrieved documents to verify policy and product details before approving.")

    st.divider()

    # Step 3: Generate Response with Claude Haiku
    st.subheader("Step 3: Generate Draft Response")
    st.caption("🟣 Claude Haiku — citation-backed draft")

    with st.spinner("✍️ Drafting response with Claude Haiku..."):
        try:
            draft = generate_response(
                customer_message,
                classification,
                docs,
                st.session_state.order_data,
                api_key
            )
            st.session_state.draft_response = draft
            st.success("✓ Draft response ready!")
        except Exception as e:
            st.error(f"Response generation failed: {str(e)}")
            st.stop()

    with st.expander("👁️ Preview Draft"):
        st.write(draft.get('response_text', 'No response generated'))

    st.info("💡 Tip: Review draft carefully for technical accuracy before sending")

    st.divider()

    # Quick actions
    col1, col2 = st.columns(2)
    with col1:
        if st.button("➡️ Review & Edit Response", type="primary", use_container_width=True):
            st.session_state.current_screen = 'review'
            st.rerun()
    with col2:
        if st.button("⚡ Quick Approve & Send", use_container_width=True):
            reset_ticket_state()
            st.session_state.just_approved = True
            st.session_state.current_screen = 'tickets'
            st.rerun()

    st.divider()

    # Display Final Draft Response (inline view)
    st.subheader("📝 Draft Response Summary")

    response = st.session_state.draft_response

    # Metadata bar
    col1, col2, col3, col4 = st.columns(4)
    with col1:
        st.metric("Category", classification.get('primary_category', 'Unknown'))
    with col2:
        st.metric("Priority", classification.get('priority', 'Unknown'))
    with col3:
        st.metric("Confidence", response.get('confidence', 'unknown').upper())
    with col4:
        if response.get('escalation_needed'):
            st.metric("Status", "⚠️ ESCALATE")
        else:
            st.metric("Status", "✓ Ready")

    # Escalation warning
    if response.get('escalation_needed'):
        st.warning(f"**Escalation Recommended:** {response.get('escalation_reason', 'No reason provided')}")

    st.divider()

    # Draft response text
    st.write("**Response to Customer:**")
    with st.container(border=True):
        st.write(response.get('response_text', 'No response generated'))

    # Citations
    if response.get('citations'):
        with st.expander("📚 Sources Cited"):
            for source in response['citations']:
                st.write(f"• {source}")

    st.divider()

    # Action buttons
    col1, col2, col3 = st.columns(3)

    with col1:
        if st.button("✅ Approve & Send", type="primary", use_container_width=True):
            reset_ticket_state()
            st.session_state.just_approved = True
            st.session_state.current_screen = 'tickets'
            st.rerun()

    with col2:
        if st.button("✏️ Edit Response", use_container_width=True):
            st.info("Edit mode would open here in full implementation")

    with col3:
        if st.button("🔺 Escalate to Specialist", use_container_width=True):
            st.warning("Ticket escalated to specialist queue")
            reset_ticket_state()
            st.session_state.current_screen = 'tickets'
            st.rerun()

# ==============================================================================
# SCREEN 3: AGENT REVIEW INTERFACE
# ==============================================================================
elif st.session_state.current_screen == 'review':
    ticket = st.session_state.selected_ticket
    classification = st.session_state.classification
    draft_data = st.session_state.draft_response

    if not ticket or not classification or not draft_data:
        st.error("Missing data. Returning to inbox.")
        st.session_state.current_screen = 'tickets'
        st.rerun()

    st.header("✅ Agent Review Interface")
    st.caption(MODEL_BADGE)
    st.write(f"**Ticket ID:** {ticket['id']}")

    st.info("💡 Tip: Review draft carefully for technical accuracy before sending")

    st.divider()

    # Classification summary
    st.subheader("📊 Classification Summary")
    col1, col2, col3 = st.columns(3)
    with col1:
        st.metric("Category", classification.get('primary_category', 'Unknown'))
        if classification.get('secondary_category'):
            st.caption(f"Secondary: {classification['secondary_category']}")
    with col2:
        priority = classification.get('priority', 'Unknown')
        if priority == 'High':
            st.error(f"⚠️ Priority: {priority}")
        elif priority == 'Medium':
            st.warning(f"⚡ Priority: {priority}")
        else:
            st.success(f"✓ Priority: {priority}")
    with col3:
        st.metric("Complexity", classification.get('complexity', 'Unknown'))

    st.divider()

    # Original ticket
    with st.expander("📧 View Original Ticket"):
        st.write(f"**From:** {ticket.get('customer_name', 'Unknown')}")
        st.write(f"**Email:** {ticket.get('customer_email', 'Unknown')}")
        st.write(f"**Channel:** {ticket['channel']}")
        st.write(f"**Time:** {ticket['timestamp']}")
        st.write("")
        st.write(ticket.get('customer_message', ticket.get('body', 'No message')))

    st.divider()

    # Draft response (editable)
    st.subheader("✍️ Draft Response")
    st.caption("🟣 Claude Haiku — review and edit before sending")

    st.text_area(
        "Agent can edit this response:",
        value=draft_data.get("response_text", ""),
        height=250,
        key="draft_editor",
    )

    # Sources used
    st.subheader("📚 Sources Cited")
    citations = draft_data.get('citations', [])
    if citations:
        for source in citations:
            st.write(f"• {source}")
    else:
        st.caption("No sources cited")

    st.divider()

    # Confidence and escalation info
    col1, col2 = st.columns(2)
    with col1:
        confidence = draft_data.get('confidence', 'unknown')
        st.metric("AI Confidence", confidence.upper())
    with col2:
        if draft_data.get('escalation_needed'):
            st.warning(f"⚠️ {draft_data.get('escalation_reason', 'Escalation recommended')}")

    st.divider()

    # Action buttons
    st.subheader("🎯 Actions")
    col1, col2, col3, col4 = st.columns(4)

    with col1:
        if st.button("✉️ Approve & Send", type="primary", use_container_width=True):
            reset_ticket_state()
            st.session_state.just_approved = True
            st.session_state.current_screen = 'tickets'
            st.rerun()

    with col2:
        if st.button("🔄 Regenerate", use_container_width=True):
            st.session_state.draft_response = None
            st.session_state.knowledge_docs = None
            st.session_state.current_screen = 'processing'
            st.rerun()

    with col3:
        if st.button("⚠️ Escalate", use_container_width=True):
            st.warning("🚨 Ticket escalated to Product Specialist queue")
            st.write("Specialist will be notified within 15 minutes.")
            st.write("")
            if st.button("← Return to Inbox"):
                reset_ticket_state()
                st.session_state.current_screen = 'tickets'
                st.rerun()

    with col4:
        if st.button("🔙 Back to Tickets", use_container_width=True):
            reset_ticket_state()
            st.session_state.current_screen = 'tickets'
            st.rerun()

