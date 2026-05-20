import React, { useState } from 'react';
import { Icons } from './Icons';
import { channelIcon, channelLabel, priorityMeta } from '../utils/helpers';

function MetricCard({ label, value, sub, accent }) {
  return (
    <div className="bg-white rounded-lg card-shadow p-4 border" style={{ borderColor: 'var(--line)' }}>
      <div className="text-[11px] uppercase tracking-[0.12em]" style={{ color: 'var(--muted)' }}>
        {label}
      </div>
      <div className="mt-1 flex items-baseline gap-2">
        <div className="text-[26px] font-semibold tracking-tight" style={{ color: 'var(--ink)' }}>
          {value}
        </div>
        {accent && (
          <span className="text-[11px] font-medium" style={{ color: accent.color }}>
            {accent.text}
          </span>
        )}
      </div>
      {sub && (
        <div className="text-[12px] mt-0.5" style={{ color: 'var(--muted)' }}>
          {sub}
        </div>
      )}
    </div>
  );
}

function ChannelChip({ channel }) {
  const bg = { email: '#eaf2f8', chat: '#eef7f1', phone: '#fff3e8' }[channel];
  const fg = { email: 'var(--navy)', chat: '#1e7a45', phone: '#a04a0e' }[channel];
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-medium"
      style={{ background: bg, color: fg }}
    >
      <span style={{ color: fg }}>{channelIcon(channel)}</span>
      {channelLabel(channel)}
    </span>
  );
}

function TicketTile({ t, onProcess, processing, expanded, onToggle }) {
  const pm = priorityMeta(t.priority);

  return (
    <article
      onClick={onToggle}
      className={
        'group relative bg-white rounded-lg border card-shadow card-shadow-hover transition cursor-pointer overflow-hidden ' +
        (expanded ? 'col-span-2' : '')
      }
      style={{
        borderColor: expanded ? 'var(--navy)' : 'var(--line)',
        boxShadow: expanded ? '0 4px 14px rgba(0,61,106,0.10), 0 1px 2px rgba(0,0,0,0.04)' : undefined
      }}
    >
      {/* priority side bar */}
      <span className="absolute left-0 top-0 bottom-0 w-1" style={{ background: pm.dot }}></span>

      <div className="pl-5 pr-4 py-4">
        {/* top row: id + channel + age */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className="font-mono text-[11.5px] px-1.5 py-0.5 rounded"
              style={{ background: '#f1f3f7', color: 'var(--ink-2)' }}
            >
              {t.id}
            </span>
            <ChannelChip channel={t.channel} />
          </div>
          <div className="flex items-center gap-1 text-[11.5px]" style={{ color: 'var(--muted)' }}>
            <span style={{ color: 'var(--muted)' }}>{Icons.clock}</span>
            <span>{t.ts}</span>
          </div>
        </div>

        {/* subject / preview */}
        <div className="mt-3">
          <div className="text-[14.5px] font-semibold leading-snug" style={{ color: 'var(--ink)' }}>
            {t.subject || (t.channel === 'chat' ? 'Live chat — question' : 'Voicemail transcript')}
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[12px]" style={{ color: 'var(--ink-2)' }}>
            <span style={{ color: 'var(--muted)' }}>{Icons.user}</span>
            <span className="font-medium">{t.name}</span>
          </div>
        </div>

        {!expanded && (
          <p className="mt-2.5 text-[13px] leading-relaxed line-clamp-2" style={{ color: 'var(--ink-2)' }}>
            {t.preview}
          </p>
        )}

        {/* footer row when collapsed */}
        {!expanded && (
          <div className="mt-3 flex items-center justify-between">
            <span
              className={'inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-medium ' + pm.bg + ' ' + pm.text}
            >
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: pm.dot }}></span>
              {pm.label}
            </span>
            <div className="flex items-center gap-1.5 flex-wrap justify-end">
              {t.tags.slice(0, 2).map((tag) => (
                <span
                  key={tag}
                  className="text-[10.5px] px-2 py-0.5 rounded-full border"
                  style={{ borderColor: 'var(--line)', color: 'var(--ink-2)', background: '#fafbfc' }}
                >
                  {tag}
                </span>
              ))}
              <span className="text-[11px] inline-flex items-center gap-0.5 ml-1" style={{ color: 'var(--navy)' }}>
                Details <span className="transition-transform group-hover:translate-y-px">{Icons.chev}</span>
              </span>
            </div>
          </div>
        )}

        {/* expanded body */}
        {expanded && (
          <div className="mt-3 fade-in" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={'inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-medium ' + pm.bg + ' ' + pm.text}
              >
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: pm.dot }}></span>
                {pm.label} priority
              </span>
              {t.tags.map((tag) => (
                <span
                  key={tag}
                  className="text-[10.5px] px-2 py-0.5 rounded-full border"
                  style={{ borderColor: 'var(--line)', color: 'var(--ink-2)', background: '#fafbfc' }}
                >
                  {tag}
                </span>
              ))}
              <span className="ml-auto text-[11.5px]" style={{ color: 'var(--muted)' }}>
                <span className="font-mono">{t.tsAbs}</span> · {t.from}
              </span>
            </div>

            <div
              className="mt-3 rounded-md p-3 text-[13px] leading-relaxed whitespace-pre-line"
              style={{ background: '#f7f8fb', color: 'var(--ink-2)', border: '1px solid #eef1f5' }}
            >
              {t.preview}
            </div>

            <div className="mt-3 grid grid-cols-3 gap-3 text-[12px]">
              <div className="rounded-md p-2.5" style={{ background: 'var(--navy-50)' }}>
                <div className="text-[10.5px] uppercase tracking-[0.12em]" style={{ color: 'var(--navy)' }}>
                  Suggested category
                </div>
                <div className="font-medium mt-0.5" style={{ color: 'var(--ink)' }}>
                  {t.tags[0] || 'General'}
                </div>
              </div>
              <div
                className="rounded-md p-2.5"
                style={{ background: '#fafbfc', border: '1px solid var(--line)' }}
              >
                <div className="text-[10.5px] uppercase tracking-[0.12em]" style={{ color: 'var(--muted)' }}>
                  Customer
                </div>
                <div className="font-medium mt-0.5" style={{ color: 'var(--ink)' }}>
                  Pro · Tier 2
                </div>
              </div>
              <div
                className="rounded-md p-2.5"
                style={{ background: '#fafbfc', border: '1px solid var(--line)' }}
              >
                <div className="text-[10.5px] uppercase tracking-[0.12em]" style={{ color: 'var(--muted)' }}>
                  SLA window
                </div>
                <div className="font-medium mt-0.5" style={{ color: 'var(--ink)' }}>
                  {t.priority === 'high' ? '< 30 min' : t.priority === 'medium' ? '< 2 hr' : '< 24 hr'}
                </div>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between">
              <button
                onClick={onToggle}
                className="text-[12px] inline-flex items-center gap-1"
                style={{ color: 'var(--muted)' }}
              >
                Collapse <span className="rotate-180 inline-block">{Icons.chev}</span>
              </button>
              <div className="flex items-center gap-2">
                <button
                  className="text-[11.5px] font-medium px-3 py-2 rounded-md border transition hover:bg-gray-50"
                  style={{ borderColor: 'var(--line)', color: 'var(--ink-2)', background: 'white' }}
                >
                  Assign to me
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onProcess(t);
                  }}
                  disabled={processing}
                  className="inline-flex items-center gap-2 text-white text-[12px] font-semibold btn-tracking uppercase px-4 py-2 rounded-md transition disabled:opacity-60"
                  style={{ background: 'var(--navy)' }}
                  onMouseEnter={(e) => {
                    if (!processing) e.currentTarget.style.background = 'var(--navy-700)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'var(--navy)';
                  }}
                >
                  <span>{Icons.bolt}</span>
                  Process Ticket
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

export default function IncomingScreen({ tickets, onProcess, processingId }) {
  const [expandedId, setExpandedId] = useState(null);

  return (
    <div className="max-w-[1440px] mx-auto px-8 py-6 grid grid-cols-[1fr_320px] gap-6">
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-[22px] font-semibold tracking-tight">Incoming queue</h1>
            <p className="text-[13px]" style={{ color: 'var(--muted)' }}>
              {tickets.length} tickets awaiting triage · click a tile to preview, then process
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <span
                className="absolute left-2.5 top-1/2 -translate-y-1/2"
                style={{ color: 'var(--muted)' }}
              >
                {Icons.search}
              </span>
              <input
                placeholder="Search by ticket, customer, SKU…"
                className="pl-8 pr-3 py-2 w-72 text-[13px] bg-white border rounded-md focus-ring transition"
                style={{ borderColor: 'var(--line)' }}
              />
            </div>
            <button
              className="inline-flex items-center gap-1.5 px-3 py-2 text-[13px] bg-white border rounded-md hover:bg-gray-50 transition"
              style={{ borderColor: 'var(--line)', color: 'var(--ink-2)' }}
            >
              <span>{Icons.filter}</span> All channels
              <span style={{ color: 'var(--muted)' }}>{Icons.chev}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 auto-rows-min">
          {tickets.map((t) => (
            <TicketTile
              key={t.id}
              t={t}
              onProcess={onProcess}
              processing={processingId === t.id}
              expanded={expandedId === t.id}
              onToggle={() => setExpandedId((id) => (id === t.id ? null : t.id))}
            />
          ))}
        </div>
      </div>

      {/* Sidebar */}
      <aside className="space-y-3">
        <div className="grid grid-cols-1 gap-3">
          <MetricCard
            label="Open tickets"
            value="18"
            sub="across all channels"
            accent={{ text: '↑ 4 vs yesterday', color: '#a04a0e' }}
          />
          <MetricCard
            label="Avg. response time"
            value="6m 42s"
            sub="last 24h, Pro queue"
            accent={{ text: '↓ 1m 12s', color: '#1e7a45' }}
          />
          <MetricCard label="Resolved today" value="34" sub="goal: 40 by 3:30 PM" />
        </div>

        <div className="bg-white rounded-lg border card-shadow p-4" style={{ borderColor: 'var(--line)' }}>
          <div className="flex items-center justify-between">
            <div className="text-[11px] uppercase tracking-[0.12em]" style={{ color: 'var(--muted)' }}>
              Today by channel
            </div>
            <div className="text-[11px] font-mono" style={{ color: 'var(--muted)' }}>
              since 7:00 AM
            </div>
          </div>
          {[
            { label: 'Email', v: 18, total: 24, c: 'var(--navy)' },
            { label: 'Live chat', v: 9, total: 24, c: '#1e7a45' },
            { label: 'Voicemail', v: 4, total: 24, c: 'var(--amber)' }
          ].map((r) => (
            <div key={r.label} className="mt-3">
              <div className="flex items-center justify-between text-[12px]">
                <span style={{ color: 'var(--ink-2)' }}>{r.label}</span>
                <span className="font-mono" style={{ color: 'var(--ink-2)' }}>
                  {r.v}
                </span>
              </div>
              <div className="mt-1 h-2 rounded-full" style={{ background: '#eef1f5' }}>
                <div
                  className="h-2 rounded-full bar-fill"
                  style={{ width: `${(r.v / r.total) * 100}%`, background: r.c }}
                ></div>
              </div>
            </div>
          ))}
        </div>

        <div
          className="rounded-lg p-4"
          style={{ background: 'var(--navy-50)', border: '1px solid #cfdfeb' }}
        >
          <div className="flex items-start gap-2">
            <span style={{ color: 'var(--navy)' }}>{Icons.bolt}</span>
            <div>
              <div className="text-[13px] font-semibold" style={{ color: 'var(--navy)' }}>
                AI assist is on
              </div>
              <p className="text-[12px] mt-0.5" style={{ color: 'var(--ink-2)' }}>
                Drafts are auto-generated when you process a ticket. You always approve before send.
              </p>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
