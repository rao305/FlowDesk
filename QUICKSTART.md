# FlowDesk — Quick start

## React UI (front end)

From the repository root:

```bash
npm install
npm start
```

Open **http://localhost:3000**. The queue uses mock tickets; with the API running (below), **Process Ticket** runs live classification, RAG, and draft generation.

```bash
npm run build
```

Production build output goes to `build/`.

## Python API (live AI)

```bash
cd flowdesk
python3 -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

Set `OPENROUTER_API_KEY` in `flowdesk/.env`, then:

```bash
uvicorn api_server:app --reload --port 8000
```

Health check: **http://localhost:8000/api/health** (expect `{"status":"ok"}`).

The React app proxies `/api` to port **8000** when you use `npm start` (see `package.json`).

## Documentation

| Doc | Purpose |
|-----|--------|
| `README.md` | Product / architecture overview |
| `flowdesk/README.md` | Backend layout, Streamlit option |
| `flowdesk/USAGE_GUIDE.md` | Detailed usage |
| `flowdesk/TESTING_GUIDE.md` | How to test the pipeline |
| `flowdesk/ERROR_HANDLING.md` | Errors and recovery |
| `ASSESSMENT.md` | Project assessment |
| `AI_Usage_Log.txt` | AI usage / prompts log |

## Optional: Streamlit UI

```bash
cd flowdesk
source .venv/bin/activate
streamlit run app.py
```

Default: **http://localhost:8501**
