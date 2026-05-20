import React, { useState, useEffect } from 'react';
import { Icons } from './Icons';
import { channelLabel, priorityMeta } from '../utils/helpers';
import { clarifyDraft, regenerateDraft, regenerateDraftWithInstructions } from '../utils/api';
import { buildTicketMessage } from '../utils/ticketMessage';
import { mapKnowledgeDocs } from '../utils/mapPipeline';

function ChannelChip({ channel }) {
  const bg = { email: '#eaf2f8', chat: '#eef7f1', phone: '#fff3e8' }[channel];
  const fg = { email: 'var(--navy)', chat: '#1e7a45', phone: '#a04a0e' }[channel];
  const Icon = { email: Icons.mail, chat: Icons.chat, phone: Icons.phone }[channel];
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-medium"
      style={{ background: bg, color: fg }}
    >
      <span style={{ color: fg }}>{Icon}</span>
      {channelLabel(channel)}
    </span>
  );
}

export default function ReviewScreen({ ticket, pipeline, onBack, onSent, onPipelineUpdate }) {
  const [draft, setDraft] = useState('');
  const [kbDocs, setKbDocs] = useState([]);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [regenError, setRegenError] = useState(null);
  const [revisionNotes, setRevisionNotes] = useState('');
  const [copilotQuestion, setCopilotQuestion] = useState('');
  const [copilotAnswer, setCopilotAnswer] = useState(null);
  const [copilotLoading, setCopilotLoading] = useState(false);
  const [copilotError, setCopilotError] = useState(null);
  const [tone, setTone] = useState('Direct');

  useEffect(() => {
    if (pipeline?.draftText) {
      setDraft(pipeline.draftText);
    }
    if (pipeline?.knowledgeDocs) {
      setKbDocs(pipeline.knowledgeDocs);
    }
  }, [pipeline]);

  const send = () => {
    setSending(true);
    setTimeout(() => {
      setSending(false);
      setSent(true);
      setTimeout(() => onSent(ticket), 1100);
    }, 900);
  };

  const regen = async () => {
    if (!ticket || !pipeline?.rawClassification) return;
    setRegenerating(true);
    setRegenError(null);
    try {
      const result = await regenerateDraft({
        ticket_id: ticket.id,
        customer_message: buildTicketMessage(ticket),
        classification: pipeline.rawClassification,
      });
      const newDraft = result.draft?.response_text || '';
      setDraft(newDraft);
      setKbDocs(mapKnowledgeDocs(result.knowledge_docs));
      onPipelineUpdate?.(newDraft, result.draft);
    } catch (err) {
      setRegenError(err.message || 'Regeneration failed');
    } finally {
      setRegenerating(false);
    }
  };

  const regenWithNotes = async () => {
    if (!ticket || !pipeline?.rawClassification || !revisionNotes.trim()) return;
    setRegenerating(true);
    setRegenError(null);
    try {
      const result = await regenerateDraftWithInstructions({
        ticket_id: ticket.id,
        customer_message: buildTicketMessage(ticket),
        classification: pipeline.rawClassification,
        revision_request: revisionNotes.trim(),
      });
      const newDraft = result.draft?.response_text || '';
      setDraft(newDraft);
      setKbDocs(mapKnowledgeDocs(result.knowledge_docs));
      onPipelineUpdate?.(newDraft, result.draft);
    } catch (err) {
      setRegenError(err.message || 'Redraft with instructions failed');
    } finally {
      setRegenerating(false);
    }
  };

  const askCopilot = async () => {
    if (!pipeline?.rawClassification || !copilotQuestion.trim()) return;
    setCopilotLoading(true);
    setCopilotError(null);
    try {
      const result = await clarifyDraft({
        customer_message: buildTicketMessage(ticket),
        classification: pipeline.rawClassification,
        draft_response: draft || '',
        question: copilotQuestion.trim(),
      });
      setCopilotAnswer(result);
    } catch (err) {
      setCopilotError(err.message || 'Copilot clarification failed');
    } finally {
      setCopilotLoading(false);
    }
  };

  if (!ticket || !pipeline) {
    return (
      <div className="max-w-[1440px] mx-auto px-8 py-12 text-center">
        <p style={{ color: 'var(--muted)' }}>Nothing to review yet. Process a ticket from the queue first.</p>
      </div>
    );
  }

  const classification = pipeline.classification;
  const pm = priorityMeta(classification.priority);
  const citations = pipeline.draftMeta?.citations || kbDocs.map((d) => d.source);

  return (
    <div className="max-w-[1440px] mx-auto px-8 py-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <button
            onClick={onBack}
            className="text-[12px] inline-flex items-center gap-1 mb-1"
            style={{ color: 'var(--muted)' }}
          >
            <span>{Icons.arrowL}</span> Back to tickets
          </button>
          <h1 className="text-[22px] font-semibold tracking-tight">Agent review</h1>
          <p className="text-[13px]" style={{ color: 'var(--muted)' }}>
            Review the AI draft, make edits, then approve to send.
          </p>
        </div>
        <div className="flex items-center gap-2 text-[12px]" style={{ color: 'var(--muted)' }}>
          <span className="font-mono">{ticket.id}</span>
          <span>·</span>
          <span>AI confidence {Math.round(classification.confidence * 100)}%</span>
        </div>
      </div>

      {regenError && (
        <div className="mb-4 p-3 rounded-md text-[13px]" style={{ background: '#fef2f2', color: '#991b1b' }}>
          {regenError}
        </div>
      )}

      <div className="grid grid-cols-[40%_60%] gap-6">
        <div className="space-y-3">
          <div className="rounded-lg border" style={{ borderColor: 'var(--line)', background: '#f7f8fb' }}>
            <div className="px-4 py-3 flex items-center justify-between border-b" style={{ borderColor: '#e9ecf2' }}>
              <div className="flex items-center gap-2">
                <ChannelChip channel={ticket.channel} />
                <span className="font-mono text-[12px]" style={{ color: 'var(--ink-2)' }}>
                  {ticket.id}
                </span>
              </div>
              <span className="text-[11px]" style={{ color: 'var(--muted)' }}>
                {ticket.tsAbs}
              </span>
            </div>
            <div className="px-4 py-4">
              <div className="text-[13px] font-semibold" style={{ color: 'var(--ink)' }}>
                {ticket.name}
              </div>
              <div className="text-[12px]" style={{ color: 'var(--muted)' }}>
                {ticket.from}
              </div>
              {ticket.subject && (
                <div className="mt-3 text-[14px] font-medium" style={{ color: 'var(--ink)' }}>
                  {ticket.subject}
                </div>
              )}
              <p className="mt-2 text-[13.5px] leading-relaxed whitespace-pre-line" style={{ color: 'var(--ink-2)' }}>
                {ticket.preview}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-lg border card-shadow p-4" style={{ borderColor: 'var(--line)' }}>
            <div className="text-[11px] uppercase tracking-[0.12em]" style={{ color: 'var(--muted)' }}>
              Classification summary
            </div>
            <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 text-[13px]">
              <div>
                <div style={{ color: 'var(--muted)' }} className="text-[11px]">
                  Category
                </div>
                <div className="font-medium" style={{ color: 'var(--ink)' }}>
                  {classification.category}
                </div>
              </div>
              <div>
                <div style={{ color: 'var(--muted)' }} className="text-[11px]">
                  Priority
                </div>
                <span
                  className={
                    'inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[12px] font-medium ' +
                    pm.bg +
                    ' ' +
                    pm.text
                  }
                >
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: pm.dot }}></span> {pm.label}
                </span>
              </div>
              <div className="col-span-2">
                <div style={{ color: 'var(--muted)' }} className="text-[11px] mb-1">
                  Tags
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {classification.tags.map((t) => (
                    <span
                      key={t}
                      className="px-2 py-0.5 rounded-full text-[11px] font-medium"
                      style={{ background: 'var(--navy-50)', color: 'var(--navy)' }}
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <div className="bg-white rounded-lg border card-shadow" style={{ borderColor: 'var(--line)' }}>
            <div className="px-4 py-3 border-b flex items-center justify-between" style={{ borderColor: 'var(--line)' }}>
              <div className="flex items-center gap-2">
                <span className="text-[14px] font-semibold" style={{ color: 'var(--ink)' }}>
                  Draft response
                </span>
                <span
                  className="text-[11px] font-mono px-2 py-0.5 rounded"
                  style={{ background: '#eaf2f8', color: 'var(--navy)' }}
                >
                  editable
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {['Direct', 'Warm', 'Apologetic'].map((t) => (
                  <button
                    key={t}
                    onClick={() => setTone(t)}
                    className="text-[12px] px-2.5 py-1 rounded-md border transition"
                    style={{
                      background: tone === t ? 'var(--navy)' : 'white',
                      color: tone === t ? 'white' : 'var(--ink-2)',
                      borderColor: tone === t ? 'var(--navy)' : 'var(--line)',
                    }}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div className="px-4 py-3 relative">
              <div className="text-[12px] mb-2" style={{ color: 'var(--muted)' }}>
                To: <span className="font-mono" style={{ color: 'var(--ink-2)' }}>{ticket.from}</span>
              </div>
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                className="w-full h-[420px] bg-white border rounded-md p-4 text-[13.5px] leading-relaxed resize-none focus-ring scrollbar-thin"
                style={{ borderColor: 'var(--line)', color: 'var(--ink)' }}
              />
              {regenerating && (
                <div className="absolute inset-0 bg-white/70 rounded-lg flex items-center justify-center fade-in">
                  <div className="flex items-center gap-2 text-[13px]" style={{ color: 'var(--navy)' }}>
                    <span
                      className="inline-block h-4 w-4 rounded-full border-2 spin"
                      style={{ borderColor: '#cfdfeb', borderTopColor: 'var(--navy)' }}
                    ></span>
                    Regenerating with Claude Haiku…
                  </div>
                </div>
              )}
            </div>
            <div className="px-4 pb-4 border-t" style={{ borderColor: 'var(--line)' }}>
              <div className="text-[11px] uppercase tracking-[0.12em] mb-2 mt-3" style={{ color: 'var(--muted)' }}>
                Redraft instructions
              </div>
              <textarea
                value={revisionNotes}
                onChange={(e) => setRevisionNotes(e.target.value)}
                placeholder="Tell AI what to change (e.g., include replacement ETA and mention return label steps)."
                className="w-full h-[78px] bg-white border rounded-md p-3 text-[13px] leading-relaxed resize-none focus-ring"
                style={{ borderColor: 'var(--line)', color: 'var(--ink)' }}
              />
              <div className="mt-2 flex items-center justify-between">
                <div className="text-[12px]" style={{ color: 'var(--muted)' }}>
                  Not happy with the draft? Add guidance and regenerate with context.
                </div>
                <button
                  onClick={regenWithNotes}
                  disabled={regenerating || sent || !revisionNotes.trim()}
                  className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase px-3 py-2 rounded-md border transition disabled:opacity-60"
                  style={{ borderColor: 'var(--navy)', color: 'var(--navy)', background: 'white' }}
                >
                  {Icons.refresh} Redraft with notes
                </button>
              </div>
            </div>
            <div className="px-4 pb-4">
              <div className="text-[11px] uppercase tracking-[0.12em] mb-2" style={{ color: 'var(--muted)' }}>
                Sources cited in this draft
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(citations.length ? citations : kbDocs).map((source, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] border"
                    style={{ borderColor: 'var(--line)', background: '#fafbfc', color: 'var(--ink-2)' }}
                  >
                    <span style={{ color: 'var(--muted)' }}>{Icons.link}</span>
                    {typeof source === 'string' ? source : source.title}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border card-shadow p-4" style={{ borderColor: 'var(--line)' }}>
            <div className="flex items-center justify-between mb-2">
              <div className="text-[14px] font-semibold" style={{ color: 'var(--ink)' }}>
                AI Clarification Copilot
              </div>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded" style={{ background: '#eef3f8', color: 'var(--navy)' }}>
                side helper
              </span>
            </div>
            <p className="text-[12px] mb-2" style={{ color: 'var(--muted)' }}>
              Ask follow-up questions before sending (policy checks, what is missing, risk flags, etc.).
            </p>
            <textarea
              value={copilotQuestion}
              onChange={(e) => setCopilotQuestion(e.target.value)}
              placeholder="Example: Should we mention return window and who pays shipping?"
              className="w-full h-[82px] bg-white border rounded-md p-3 text-[13px] leading-relaxed resize-none focus-ring"
              style={{ borderColor: 'var(--line)', color: 'var(--ink)' }}
            />
            <div className="mt-2 flex items-center gap-2">
              <button
                onClick={askCopilot}
                disabled={copilotLoading || !copilotQuestion.trim()}
                className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase px-3 py-2 rounded-md border transition disabled:opacity-60"
                style={{ borderColor: 'var(--navy)', color: 'var(--navy)', background: 'white' }}
              >
                {copilotLoading ? 'Thinking…' : 'Ask Copilot'}
              </button>
              {copilotError && (
                <span className="text-[12px]" style={{ color: '#991b1b' }}>
                  {copilotError}
                </span>
              )}
            </div>
            {copilotAnswer && (
              <div className="mt-3 p-3 rounded-md border" style={{ borderColor: 'var(--line)', background: '#fafbfc' }}>
                <div className="text-[13px] leading-relaxed whitespace-pre-line" style={{ color: 'var(--ink-2)' }}>
                  {copilotAnswer.answer}
                </div>
                <div className="mt-2 text-[11px]" style={{ color: 'var(--muted)' }}>
                  Confidence: {copilotAnswer.confidence || 'medium'}
                  {copilotAnswer.needs_escalation ? ' · Escalation suggested' : ''}
                </div>
                {Array.isArray(copilotAnswer.citations) && copilotAnswer.citations.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {copilotAnswer.citations.map((source) => (
                      <span
                        key={source}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] border"
                        style={{ borderColor: 'var(--line)', background: '#fff', color: 'var(--ink-2)' }}
                      >
                        <span style={{ color: 'var(--muted)' }}>{Icons.link}</span>
                        {source}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="bg-white rounded-lg border card-shadow p-4" style={{ borderColor: 'var(--line)' }}>
            <div className="flex items-center justify-center gap-3 flex-wrap">
              <button
                onClick={send}
                disabled={sending || sent}
                className="inline-flex items-center gap-2 text-white text-[13px] font-semibold btn-tracking uppercase px-5 py-3 rounded-md transition disabled:opacity-70"
                style={{ background: sent ? '#1e7a45' : 'var(--amber)' }}
              >
                {sent ? (
                  <>
                    <span>{Icons.check}</span> Sent to customer
                  </>
                ) : sending ? (
                  <>Sending…</>
                ) : (
                  <>
                    <span>{Icons.send}</span> Approve &amp; Send
                  </>
                )}
              </button>
              <button
                onClick={regen}
                disabled={regenerating || sent}
                className="inline-flex items-center gap-2 text-[13px] font-semibold btn-tracking uppercase px-5 py-3 rounded-md border-2 transition disabled:opacity-60"
                style={{ borderColor: 'var(--navy)', color: 'var(--navy)', background: 'white' }}
              >
                <span>{Icons.refresh}</span> Regenerate
              </button>
              <button onClick={onBack} className="text-[13px] font-medium px-3 py-3" style={{ color: 'var(--navy)' }}>
                ← Back to Tickets
              </button>
            </div>
          </div>
        </div>
      </div>

      {sent && (
        <div
          className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-white rounded-lg card-shadow border px-4 py-3 flex items-center gap-2 slide-up"
          style={{ borderColor: '#cce4d3' }}
        >
          <span className="h-7 w-7 rounded-full flex items-center justify-center" style={{ background: '#e7f4ec', color: '#1e7a45' }}>
            {Icons.check}
          </span>
          <div className="leading-tight">
            <div className="text-[13px] font-semibold" style={{ color: 'var(--ink)' }}>
              Reply sent
            </div>
            <div className="text-[12px]" style={{ color: 'var(--muted)' }}>
              {ticket.id} marked resolved · returning to queue…
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
