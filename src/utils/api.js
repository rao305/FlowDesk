/**
 * FlowDesk backend API client (FastAPI on port 8000).
 */

const API_BASE = process.env.REACT_APP_API_URL || '';

async function parseResponse(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = data.detail || data.message || response.statusText;
    throw new Error(typeof detail === 'string' ? detail : JSON.stringify(detail));
  }
  return data;
}

export async function checkApiHealth() {
  const response = await fetch(`${API_BASE}/api/health`);
  return parseResponse(response);
}

export async function processTicket({ ticket_id, customer_message }) {
  const response = await fetch(`${API_BASE}/api/process-ticket`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ticket_id, customer_message }),
  });
  return parseResponse(response);
}

export async function regenerateDraft({ ticket_id, customer_message, classification }) {
  const response = await fetch(`${API_BASE}/api/regenerate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ticket_id, customer_message, classification }),
  });
  return parseResponse(response);
}

export async function regenerateDraftWithInstructions({
  ticket_id,
  customer_message,
  classification,
  revision_request,
}) {
  const response = await fetch(`${API_BASE}/api/regenerate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ticket_id, customer_message, classification, revision_request }),
  });
  return parseResponse(response);
}

export async function clarifyDraft({ customer_message, classification, draft_response, question }) {
  const response = await fetch(`${API_BASE}/api/clarify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ customer_message, classification, draft_response, question }),
  });
  return parseResponse(response);
}
