import React from 'react';

export default function BrandMark() {
  return (
    <div className="flex items-center gap-2.5">
      <div
        className="relative h-9 w-9 rounded-md flex items-center justify-center"
        style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.16)' }}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M4 6h12.5a3.5 3.5 0 0 1 0 7H10" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
          <path d="M4 13h8.5a3.5 3.5 0 0 1 0 7H7" stroke="var(--amber)" strokeWidth="2" strokeLinecap="round" />
          <circle cx="4" cy="6" r="1.4" fill="#fff" />
          <circle cx="4" cy="13" r="1.4" fill="var(--amber)" />
        </svg>
      </div>
      <div className="leading-tight">
        <div className="text-white text-[17px] font-semibold tracking-tight">FlowDesk</div>
        <div className="text-[11px] uppercase tracking-[0.14em]" style={{ color: 'rgba(255,255,255,0.62)' }}>
          Customer Service Assistant
        </div>
      </div>
    </div>
  );
}
