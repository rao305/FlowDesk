# FlowDesk - Running the Application

## Quick Start

### 1. Navigate to the flowdesk directory
```bash
cd flowdesk
```

### 2. Activate the virtual environment
```bash
source .venv/bin/activate  # On macOS/Linux
# or
.venv\Scripts\activate  # On Windows
```

### 3. Run the Streamlit app
```bash
streamlit run app.py
```

The app will automatically open in your default browser at `http://localhost:8501`

## Features

### Screen 1: Incoming Tickets
- View all customer support tickets
- See ticket priority, channel, and metadata
- Click "Process this ticket" to start AI-powered processing

### Screen 2: Processing & Draft Response
- **Classification**: Gemini Flash analyzes the ticket and categorizes it
- **Knowledge Search**: RAG retrieves relevant product docs and policies
- **Response Generation**: Claude Haiku creates a citation-backed draft response
- **Actions**: Approve & Send, Edit, or Escalate to specialist

## AI Pipeline

1. **Ticket Classification** (Gemini Flash)
   - Categorizes ticket (Order Status, Returns, Technical Issue, etc.)
   - Extracts entities (order numbers, SKUs, product names)
   - Assigns priority and complexity

2. **Knowledge Retrieval** (RAG with MiniLM-L6)
   - Searches product documentation
   - Searches policy documents
   - Retrieves order data if applicable

3. **Response Generation** (Claude Haiku)
   - Creates professional, citation-backed responses
   - Uses only provided knowledge (no hallucination)
   - Flags tickets that need specialist escalation

## Data Files

- `data/tickets.json` - Sample incoming tickets
- `data/orders.json` - Order tracking data
- `data/products/*.txt` - Product documentation
- `data/policies/*.txt` - Company policies
- `chroma_db/` - Vector database for knowledge retrieval

## Environment Variables

Make sure `.env` contains:
```
OPENROUTER_API_KEY=your-key-here
```

## First Run

On first run, the app will automatically:
- Initialize the ChromaDB vector store
- Index all product and policy documents
- Cache the embeddings for fast retrieval

This takes ~30 seconds and only happens once.

## Troubleshooting

**Port already in use?**
```bash
streamlit run app.py --server.port 8502
```

**Knowledge base issues?**
Delete `chroma_db/` folder and restart the app to rebuild it.

**API errors?**
Check that your OPENROUTER_API_KEY is valid in the `.env` file.
