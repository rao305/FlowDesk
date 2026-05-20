import React from 'react';
import BrandMark from './BrandMark';
import { Icons } from './Icons';

export default function Header({ tab, onTab, queueCount, processingCount, reviewCount }) {
  const tabs = [
    { id: 'incoming', label: 'Incoming Tickets', count: queueCount },
    { id: 'processing', label: 'Processing', count: processingCount },
    { id: 'review', label: 'Review', count: reviewCount }
  ];

  return (
    <header style={{ background: 'var(--navy)' }} className="text-white">
      <div className="max-w-[1440px] mx-auto px-8 pt-4">
        <div className="flex items-center justify-between">
          <BrandMark />
          <div className="flex items-center gap-3">
            <button className="relative p-2 rounded-md hover:bg-white/10 transition" aria-label="Notifications">
              <span className="text-white">{Icons.bell}</span>
              <span
                className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full"
                style={{ background: 'var(--amber)' }}
              ></span>
            </button>
            <button className="p-2 rounded-md hover:bg-white/10 transition" aria-label="Settings">
              <span className="text-white">{Icons.gear}</span>
            </button>
            <div className="h-6 w-px bg-white/20 mx-1"></div>
            <div className="flex items-center gap-2.5 pr-1">
              <div
                className="h-8 w-8 rounded-full flex items-center justify-center text-[12px] font-semibold"
                style={{ background: 'var(--amber)', color: '#2a1a05' }}
              >
                AR
              </div>
              <div className="leading-tight">
                <div className="text-[13px] font-medium">Alex Romero</div>
                <div className="text-[11px]" style={{ color: 'rgba(255,255,255,0.62)' }}>
                  Pro Team · Available
                </div>
              </div>
            </div>
          </div>
        </div>

        <nav className="mt-5 flex items-center gap-1">
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => onTab(t.id)}
                className={
                  'relative px-4 py-2.5 text-[13px] font-medium transition flex items-center gap-2 ' +
                  (active ? 'text-white' : 'text-white/65 hover:text-white')
                }
              >
                {t.label}
                <span
                  className={
                    'inline-flex items-center justify-center min-w-[20px] h-[20px] px-1.5 rounded-full text-[11px] font-semibold ' +
                    (active ? 'text-white' : 'text-white/80')
                  }
                  style={{ background: active ? 'var(--amber)' : 'rgba(255,255,255,0.12)' }}
                >
                  {t.count}
                </span>
                {active && (
                  <span
                    className="absolute left-3 right-3 -bottom-px h-[3px] rounded-t-sm"
                    style={{ background: 'var(--amber)' }}
                  ></span>
                )}
              </button>
            );
          })}
          <div className="ml-auto flex items-center gap-2 pb-2">
            <span className="text-[11px] uppercase tracking-[0.14em]" style={{ color: 'rgba(255,255,255,0.55)' }}>
              Shift
            </span>
            <span className="text-[12px] font-medium">7:00 AM – 3:30 PM ET</span>
          </div>
        </nav>
      </div>
      <div className="h-px w-full" style={{ background: 'rgba(255,255,255,0.12)' }}></div>
    </header>
  );
}
