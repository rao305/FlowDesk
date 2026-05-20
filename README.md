# Intelligent Ticket Router with Built-In Knowledge Assistant

## What We Are Building

We are building an internal AI system for customer support operations that combines:

1. **Automated Ticket Triage and Smart Routing**
2. **RAG-Powered Knowledge Assistant for Drafted Responses**

This is not a generic chatbot. It is an end-to-end workflow system that processes incoming tickets, classifies and prioritizes them, gathers relevant knowledge and order data, drafts a response with citations, and routes or escalates based on complexity and confidence.

## Why This Matters

Customer support agents currently lose time in two places:

- **Manual triage overhead**: tickets from multiple channels sit in one queue and must be manually categorized and routed.
- **Knowledge lookup overhead**: agents search fragmented systems (product docs, policies, order systems, past tickets) to answer questions.

This system targets both bottlenecks in one flow.

## Core Product Goal

Reduce time-to-resolution and first-response delay by automating repetitive support operations while keeping agents in control of final customer-facing decisions.

## Success Metrics (Initial Targets)

- **Simple/hybrid ticket handling time**: reduce from ~8-10 minutes to ~2-4 minutes.
- **First-response speed**: significantly improve by auto-triaging every incoming ticket.
- **Routing accuracy**: improve specialist matching and reduce queue handoffs.
- **Answer quality**: increase consistency through citation-backed drafts.
- **New hire ramp time**: reduce by exposing structured, source-linked AI assistance.

## Scope of the MVP Prototype

The MVP demonstrates a realistic support workflow using mock data and simulated integrations:

- Ingest tickets from mock email/chat/call transcript inputs.
- Classify each ticket into support categories.
- Assign priority and complexity.
- Apply routing logic for auto-answer vs specialist queue.
- Retrieve relevant context from:
  - Mock order database
  - Product and installation documents
  - Policy documents
- Generate a draft response constrained to retrieved context.
- Include source citations in generated output.
- Present an agent review screen with edit/approve/escalate actions.

## Out of Scope (For MVP)

- Full production integration with Zendesk/Salesforce/etc.
- Full real-time omnichannel event ingestion.
- Autonomous sending of customer responses without review.
- Complex identity/permissions and enterprise governance controls.
- Full analytics/BI layer.

## Target Users

- **Primary**: Customer support agents.
- **Secondary**: Support leads/operations managers.
- **Tertiary**: New hires in onboarding who need quick institutional context.

## System Flow (End-to-End)

1. **Ticket Arrives**
   - Email, live chat transcript, or call summary enters the system.
2. **AI Triage**
   - Classifies category/subcategory.
   - Extracts key entities (order number, SKU, product names, urgency terms).
   - Scores priority and complexity.
3. **Routing Decision**
   - Uses complexity + confidence + urgency rules:
     - Simple and high confidence -> draft for agent approval.
     - Complex or low confidence -> route to specialist queue.
     - Hybrid -> answer simple part + route complex part.
4. **Knowledge Retrieval (RAG)**
   - Queries vector index for relevant docs and policy passages.
   - Pulls structured order info from order data source when applicable.
5. **Answer Generation**
   - Produces concise, professional response.
   - Constrains answer to retrieved evidence.
   - Adds explicit source citations.
6. **Agent Review**
   - Agent sees classification, draft response, and sources.
   - Agent can edit, approve/send, or escalate.
7. **Audit Logging**
   - Save classification, retrieved context, generated response, decision path, and final action for future tuning.

## Functional Components

### 1) Ticket Intake Layer
- Normalizes incoming ticket payloads into a shared schema.
- Supports mocked channels in MVP:
  - Email
  - Live chat transcript
  - Phone/call summary text

### 2) Classification and Triage Engine
- Outputs:
  - Primary category
  - Secondary category (optional)
  - Priority (High/Medium/Low)
  - Complexity (Simple/Hybrid/Complex)
  - Initial routing recommendation
  - Extracted entities

### 3) Retrieval Layer (RAG)
- Unifies retrieval across:
  - Product catalog knowledge
  - Installation guides/vendor manuals
  - Returns/policy documentation
  - Historical support artifacts (future extension)
- Provides chunked evidence to generator with metadata (document name/page/section).

### 4) Response Drafting Layer
- Generates answer text grounded in retrieved context.
- Applies confidence thresholds and fallback behavior:
  - Low confidence -> explain uncertainty and escalate.

### 5) Routing and Workflow Orchestrator
- Applies deterministic business rules after model outputs.
- Ensures safe handling for high-priority or uncertain cases.

### 6) Agent Review Interface
- Shows:
  - Ticket details
  - Classification outputs
  - Draft response
  - Source citations
  - Action controls: Edit, Approve & Send, Escalate

## Tech Stack (Prototype)

### Frontend
- **Streamlit** (recommended for speed and demo reliability)
  - Fast UI assembly
  - Good for live walkthrough demos

### Backend
- **Python**
- **LangChain** for retrieval + orchestration
- **LLM API (Claude)** for:
  - Classification
  - Response generation
  - Optional route recommendation support

### Data and Retrieval
- **Vector store**: ChromaDB (local) or FAISS
- **Document inputs**: sample PDFs/docs for product manuals, policy, installation guides
- **Structured data**: JSON mock order dataset (order id, status, carrier, tracking, ETA)

### Optional Utilities
- Pydantic for structured model outputs
- SQLite/JSON logging for audit trail

## Data Model (MVP-Level)

### Ticket Object
- `id`
- `channel`
- `timestamp`
- `customer_message`
- `subject` (optional)

### Classification Output
- `primary_category`
- `secondary_category`
- `priority`
- `complexity`
- `routing_recommendation`
- `key_entities`
- `confidence_score`

### Retrieval Output
- `retrieved_chunks[]`
  - `source_document`
  - `location` (page/section)
  - `content`
  - `relevance_score`

### Draft Response Object
- `response_text`
- `citations[]`
- `answer_confidence`
- `escalation_flag`

## Initial Category Taxonomy

- Order Status
- Product Compatibility
- Returns/Exchanges
- Installation Help
- Billing
- Technical Issue
- Escalation Required
- Other

## Routing Rules (MVP)

- **Simple + confidence >= 8/10** -> Auto-draft for agent review.
- **Complex OR confidence < 6/10** -> Route to specialist queue.
- **Hybrid** -> Draft answer for simple parts + route technical portion.
- **High priority** -> Always flagged for immediate attention.

## Prompting Strategy

The system uses three prompt families:

1. **Classification Prompt**
   - Produces structured triage outputs in JSON.
2. **Answer Generation Prompt**
   - Uses only provided knowledge + order data.
   - Requires citations.
   - Enforces uncertainty handling and escalation language.
3. **Routing Prompt/Rule Layer**
   - Combines model confidence with deterministic policy rules.

## Guardrails and Risk Mitigation

### Hallucination Risk
- Require citation-backed answers.
- Strictly constrain generation to retrieved evidence.
- Escalate when confidence is low or context is missing.

### Misclassification Risk
- Human-in-the-loop review period for early deployment.
- Confidence thresholds and specialist fallback routes.

### Data Quality Risk
- Track stale sources and last-updated metadata.
- Schedule periodic document refresh and validation.

### Trust and Adoption Risk
- Start with pilot group of power users.
- Show rationale, evidence, and easy override controls.

### Scope Creep Risk
- Define clear boundaries:
  - AI assists decisions.
  - Agent remains accountable for final response.

## Demo Narrative (Recommended)

Use a hybrid ticket in the demo:

"I ordered Taco 007-F5 last week and no tracking was shared. Also, is it compatible with Honeywell T6 Pro?"

Show the full sequence:

1. Ticket ingested.
2. Classified as Order Status + Product Compatibility.
3. Order data retrieved (tracking info).
4. Product docs retrieved (compatibility evidence).
5. Draft response generated with citations.
6. Agent reviews and approves.
7. Workflow logs action and outcome.

## Implementation Phases (After Documentation)

### Phase 1 - Demo MVP
- Mock ticket ingestion
- Classification pipeline
- Basic RAG retrieval
- Draft response with citations
- Agent review UI

### Phase 2 - Reliability
- Better confidence calibration
- Evaluation set for classification/routing accuracy
- Audit logging and replay debugging

### Phase 3 - Integration
- Ticketing system API integration
- Order management API integration
- Specialist queue handoff automation

## Non-Functional Requirements

- **Latency**: keep end-to-end draft generation fast enough for live agent usage.
- **Explainability**: every answer should be traceable to source evidence.
- **Safety**: uncertain/high-risk cases should prefer escalation over guessing.
- **Observability**: log model decisions and confidence for offline analysis.

## Definition of Done (Prototype)

Prototype is complete when a user can run one flow where:

- A ticket is ingested.
- The system classifies category/priority/complexity.
- Relevant knowledge is retrieved and shown.
- A response is drafted with citations.
- A routing action is recommended and surfaced.
- Agent can approve/edit/escalate in the UI.

## One-Sentence Positioning

An AI-assisted support operations system that triages, routes, and drafts citation-backed responses so agents can resolve tickets faster with higher confidence.
