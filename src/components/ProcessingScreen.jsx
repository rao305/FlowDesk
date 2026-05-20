import React, { useState } from 'react';
import { Icons } from './Icons';
import { channelLabel } from '../utils/helpers';
import { priorityMeta } from '../utils/helpers';

const STEPS = [
  { id: 'classify', label: 'Classification', icon: Icons.tag, status: '🔍 Classifying with Gemini 2.0 Flash…' },
  { id: 'search', label: 'Knowledge Search', icon: Icons.search, status: '📚 Searching knowledge base…' },
  { id: 'draft', label: 'Draft Generation', icon: Icons.edit, status: '✍️ Drafting with Claude Haiku…' }
];

function Stepper({ stepIdx, processing }) {
  return (
    <div className="bg-white rounded-lg border card-shadow p-5" style={{ borderColor: 'var(--line)' }}>
      <div className="flex items-center">
        {STEPS.map((s, i) => {
          const done = !processing && i < stepIdx;
          const active = processing ? i === Math.min(stepIdx, STEPS.length - 1) : i === stepIdx;
          const color = done ? '#1e7a45' : active ? 'var(--navy)' : '#aab2bd';
          return (
            <React.Fragment key={s.id}>
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="h-9 w-9 rounded-full flex items-center justify-center transition"
                  style={{
                    background: done ? '#e7f4ec' : active ? 'var(--navy-50)' : '#f1f3f7',
                    color,
                    boxShadow: active ? '0 0 0 4px rgba(0,61,106,0.10)' : 'none'
                  }}
                >
                  {done ? (
                    Icons.check
                  ) : active ? (
                    <span className="block h-3 w-3 rounded-full" style={{ background: 'var(--navy)' }}>
                      <span
                        className="block h-3 w-3 rounded-full pulse-dot"
                        style={{ background: 'var(--navy)' }}
                      ></span>
                    </span>
                  ) : (
                    s.icon
                  )}
                </div>
                <div className="leading-tight">
                  <div className="text-[11px] uppercase tracking-[0.12em]" style={{ color: 'var(--muted)' }}>
                    Step {i + 1} of {STEPS.length}
                  </div>
                  <div
                    className="text-[14px] font-semibold"
                    style={{ color: done || active ? 'var(--ink)' : 'var(--muted)' }}
                  >
                    {s.label}
                  </div>
                </div>
              </div>
              {i < STEPS.length - 1 && (
                <div className="flex-1 h-px mx-4" style={{ background: done ? '#cce4d3' : '#eef1f5' }}></div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {processing && (
        <div className="mt-4 flex items-center gap-2.5 text-[13px] fade-in">
          <span
            className="inline-block h-4 w-4 rounded-full border-2 spin"
            style={{ borderColor: '#cfdfeb', borderTopColor: 'var(--navy)' }}
          ></span>
          <span style={{ color: 'var(--ink-2)' }}>
            {STEPS[Math.min(stepIdx, STEPS.length - 1)].status}
          </span>
        </div>
      )}
      {!processing && stepIdx >= STEPS.length && (
        <div className="mt-4 flex items-center gap-2 text-[13px] fade-in" style={{ color: '#1e7a45' }}>
          <span>{Icons.check}</span> All steps complete — ready for agent review.
        </div>
      )}
    </div>
  );
}

function ResultCard({ title, badge, defaultOpen = true, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bg-white rounded-lg border card-shadow slide-up" style={{ borderColor: 'var(--line)' }}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-5 py-3.5 text-left"
      >
        <div className="flex items-center gap-3">
          <span className="text-[14px] font-semibold" style={{ color: 'var(--ink)' }}>
            {title}
          </span>
          {badge}
        </div>
        <span className={'transition-transform ' + (open ? 'rotate-180' : '')} style={{ color: 'var(--muted)' }}>
          {Icons.chev}
        </span>
      </button>
      {open && <div className="px-5 pb-5 fade-in">{children}</div>}
    </div>
  );
}

function ClassificationResult({ classification }) {
  if (!classification) return null;
  const pm = priorityMeta(classification.priority);
  return (
    <ResultCard
      title="Classification"
      badge={
        <span className="text-[11px] font-mono" style={{ color: 'var(--muted)' }}>
          confidence {Math.round(classification.confidence * 100)}%
        </span>
      }
    >
      <div className="grid grid-cols-2 gap-x-6 gap-y-3">
        <div>
          <div className="text-[11px] uppercase tracking-[0.12em]" style={{ color: 'var(--muted)' }}>
            Category
          </div>
          <div className="text-[14px] font-medium mt-1" style={{ color: 'var(--ink)' }}>
            {classification.category}
          </div>
        </div>
        <div>
          <div className="text-[11px] uppercase tracking-[0.12em]" style={{ color: 'var(--muted)' }}>
            Priority
          </div>
          <span
            className={
              'inline-flex items-center gap-1.5 mt-1 px-2 py-0.5 rounded text-[12px] font-medium ' +
              pm.bg +
              ' ' +
              pm.text
            }
          >
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: pm.dot }}></span> {pm.label}
          </span>
        </div>
        <div>
          <div className="text-[11px] uppercase tracking-[0.12em]" style={{ color: 'var(--muted)' }}>
            Tags
          </div>
          <div className="mt-1 flex flex-wrap gap-1.5">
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
        <div>
          <div className="text-[11px] uppercase tracking-[0.12em]" style={{ color: 'var(--muted)' }}>
            Customer
          </div>
          <div className="text-[14px] font-medium mt-1" style={{ color: 'var(--ink)' }}>
            {classification.customerTier}
          </div>
          <div className="text-[12px]" style={{ color: 'var(--muted)' }}>
            {classification.sentiment}
          </div>
        </div>
      </div>
    </ResultCard>
  );
}

function KbResults({ docs }) {
  if (!docs?.length) return null;
  return (
    <ResultCard
      title="Knowledge base matches"
      badge={
        <span className="font-mono text-[11px]" style={{ color: 'var(--muted)' }}>
          {docs.length} results
        </span>
      }
    >
      <div className="space-y-3">
        {docs.map((r, i) => (
          <div key={i} className="border rounded-md p-3.5" style={{ borderColor: 'var(--line)' }}>
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span style={{ color: 'var(--navy)' }}>{Icons.doc}</span>
                  <span className="text-[13.5px] font-semibold" style={{ color: 'var(--ink)' }}>
                    {r.title}
                  </span>
                </div>
                <div className="text-[11px] mt-0.5 font-mono" style={{ color: 'var(--muted)' }}>
                  {r.source}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <div className="w-28 h-1.5 rounded-full" style={{ background: '#eef1f5' }}>
                  <div
                    className="h-1.5 rounded-full bar-fill"
                    style={{ width: `${r.score * 100}%`, background: 'var(--navy)' }}
                  ></div>
                </div>
                <span className="text-[11px] font-mono tabular-nums" style={{ color: 'var(--ink-2)' }}>
                  {r.score.toFixed(2)}
                </span>
              </div>
            </div>
            <p className="text-[13px] mt-2 leading-relaxed" style={{ color: 'var(--ink-2)' }}>
              {r.snippet}
            </p>
          </div>
        ))}
      </div>
    </ResultCard>
  );
}

function DraftPreview({ draft }) {
  if (!draft) return null;
  const wordCount = draft.trim() ? draft.trim().split(/\s+/).length : 0;
  return (
    <ResultCard
      title="Draft response"
      badge={
        <span className="text-[11px] font-mono" style={{ color: 'var(--muted)' }}>
          AI-generated · {wordCount} words
        </span>
      }
    >
      <textarea
        readOnly
        value={draft}
        className="w-full h-56 bg-white border rounded-md p-3.5 text-[13.5px] leading-relaxed font-sans resize-none focus-ring scrollbar-thin"
        style={{ borderColor: 'var(--line)', color: 'var(--ink)' }}
      />
      <div className="mt-2 text-[12px] flex items-center gap-2" style={{ color: 'var(--muted)' }}>
        <span>{Icons.alert}</span>
        Draft not sent — full review on the next screen.
      </div>
    </ResultCard>
  );
}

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

export default function ProcessingScreen({
  ticket,
  stepIdx,
  processing,
  error,
  pipeline,
  onCancel,
  onContinue,
  onRetry
}) {
  if (!ticket) {
    return (
      <div className="max-w-[1440px] mx-auto px-8 py-12 text-center">
        <p style={{ color: 'var(--muted)' }}>
          No ticket is currently processing. Select a ticket on the Incoming tab.
        </p>
      </div>
    );
  }

  const timings = pipeline?.timings;
  const showResults = !processing && pipeline && !error;
  const pm = priorityMeta(ticket.priority);

  return (
    <div className="max-w-[1440px] mx-auto px-8 py-6 grid grid-cols-[1fr_360px] gap-6">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <button
              onClick={onCancel}
              className="text-[12px] inline-flex items-center gap-1"
              style={{ color: 'var(--muted)' }}
            >
              <span>{Icons.arrowL}</span> Cancel and return to queue
            </button>
            <h1 className="text-[22px] font-semibold tracking-tight mt-1">
              Processing{' '}
              <span
                className="font-mono text-[16px] px-1.5 py-0.5 rounded ml-1"
                style={{ background: '#f1f3f7', color: 'var(--ink-2)' }}
              >
                {ticket.id}
              </span>
            </h1>
            <p className="text-[13px]" style={{ color: 'var(--muted)' }}>
              {ticket.name} · {channelLabel(ticket.channel)} · live AI
            </p>
          </div>
          {showResults && stepIdx >= STEPS.length && (
            <button
              onClick={onContinue}
              className="inline-flex items-center gap-2 text-white text-[12px] font-semibold btn-tracking uppercase px-4 py-2 rounded-md transition"
              style={{ background: 'var(--amber)' }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--amber-600)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'var(--amber)')}
            >
              Continue to Review <span>{Icons.send}</span>
            </button>
          )}
        </div>

        {error && (
          <div
            className="rounded-lg p-4 border"
            style={{ background: '#fef2f2', borderColor: '#fecaca', color: '#991b1b' }}
          >
            <p className="text-[14px] font-semibold">Processing failed</p>
            <p className="text-[13px] mt-1">{error}</p>
            <p className="text-[12px] mt-2" style={{ color: '#7f1d1d' }}>
              Make sure the API server is running:{' '}
              <code className="font-mono">cd flowdesk && uvicorn api_server:app --port 8000</code>
            </p>
            <button
              onClick={onRetry}
              className="mt-3 text-[12px] font-semibold underline"
              type="button"
            >
              Retry
            </button>
          </div>
        )}

        <Stepper stepIdx={stepIdx} processing={processing} />

        {showResults && stepIdx >= 1 && <ClassificationResult classification={pipeline.classification} />}
        {showResults && stepIdx >= 2 && <KbResults docs={pipeline.knowledgeDocs} />}
        {showResults && stepIdx >= 3 && <DraftPreview draft={pipeline.draftText} />}
      </div>

      <aside className="space-y-3">
        <div className="bg-white rounded-lg border card-shadow p-4" style={{ borderColor: 'var(--line)' }}>
          <div className="text-[11px] uppercase tracking-[0.12em]" style={{ color: 'var(--muted)' }}>
            Source ticket
          </div>
          <div className="mt-2 flex items-center gap-2 flex-wrap">
            <span
              className="font-mono text-[12px] px-2 py-0.5 rounded"
              style={{ background: '#f1f3f7', color: 'var(--ink-2)' }}
            >
              {ticket.id}
            </span>
            <ChannelChip channel={ticket.channel} />
          </div>
          <div className="mt-3 text-[13px] font-semibold" style={{ color: 'var(--ink)' }}>
            {ticket.name}
          </div>
          <div className="text-[12px]" style={{ color: 'var(--muted)' }}>
            {ticket.from}
          </div>
          {ticket.subject && (
            <div className="text-[13px] mt-2">
              <span style={{ color: 'var(--muted)' }}>Subject: </span>
              {ticket.subject}
            </div>
          )}
          <div
            className="mt-3 text-[13px] leading-relaxed p-3 rounded-md"
            style={{ background: '#f7f8fb', color: 'var(--ink-2)' }}
          >
            {ticket.preview}
          </div>
        </div>

        <div className="bg-white rounded-lg border card-shadow p-4" style={{ borderColor: 'var(--line)' }}>
          <div className="text-[11px] uppercase tracking-[0.12em]" style={{ color: 'var(--muted)' }}>
            Pipeline timing
          </div>
          <div className="mt-2 space-y-2 text-[13px]">
            <div className="flex justify-between">
              <span style={{ color: 'var(--ink-2)' }}>Classification</span>
              <span className="font-mono" style={{ color: timings ? 'var(--ink)' : 'var(--muted)' }}>
                {timings?.classification || (processing ? '…' : '—')}
              </span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: 'var(--ink-2)' }}>Knowledge search</span>
              <span className="font-mono" style={{ color: timings ? 'var(--ink)' : 'var(--muted)' }}>
                {timings?.knowledge || (processing ? '…' : '—')}
              </span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: 'var(--ink-2)' }}>Draft generation</span>
              <span className="font-mono" style={{ color: timings ? 'var(--ink)' : 'var(--muted)' }}>
                {timings?.generation || (processing ? '…' : '—')}
              </span>
            </div>
            <div className="h-px my-1" style={{ background: 'var(--line)' }}></div>
            <div className="flex justify-between">
              <span className="font-medium" style={{ color: 'var(--ink)' }}>
                Total
              </span>
              <span className="font-mono font-medium" style={{ color: 'var(--ink)' }}>
                {timings?.total || (processing ? '…' : '—')}
              </span>
            </div>
          </div>
        </div>

        {ticket.priority === 'high' && (
          <div className="rounded-lg p-4" style={{ background: 'var(--amber-50)', border: '1px solid #f6d6b5' }}>
            <div className="text-[11px] uppercase tracking-[0.12em]" style={{ color: '#a04a0e' }}>
              Heads up
            </div>
            <p className="text-[13px] mt-1" style={{ color: '#5a3208' }}>
              This ticket is flagged <strong>{pm.label} priority</strong>. Review the AI draft carefully
              before sending.
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}
