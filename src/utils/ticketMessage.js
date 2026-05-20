/**
 * Build a single customer message string from a React ticket object.
 */
export function buildTicketMessage(ticket) {
  const parts = [];
  if (ticket.subject) {
    parts.push(`Subject: ${ticket.subject}`);
  }
  parts.push(ticket.preview || '');
  return parts.join('\n\n').trim();
}
