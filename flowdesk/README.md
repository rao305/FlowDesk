# FlowDesk Backend

Python backend for the Intelligent Ticket Router with RAG-powered knowledge assistant.

## Setup

```bash
cd flowdesk
python3 -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

Copy `.env` and set your OpenRouter API key:

```bash
OPENROUTER_API_KEY=your_key_here
```

## Run

```bash
streamlit run app.py
```

## Project layout

```
flowdesk/
├── app.py              # Streamlit entry point
├── requirements.txt
├── .env                # API keys (not committed)
├── data/
│   ├── products/       # Product docs for RAG indexing
│   ├── policies/       # Policy docs for RAG indexing
│   ├── tickets.json    # Mock incoming tickets
│   └── orders.json     # Mock order database
└── README.md
```

## Related

- Product spec: `../README.md` (repo root)
- React UI: `../src/` (run with `npm start` from repo root)
- Design handoff: `DESIGN_HANDOFF.md`, `chats/`, `project/`
