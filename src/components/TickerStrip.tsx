import { useEffect, useState } from 'react';
import {
  tickerColor,
  tickerLabel,
  tickerRows,
  tickerTone,
  tickerUpcoming,
  type RoadmapItem,
} from '../lib/roadmap';

interface TickerStripProps {
  items: RoadmapItem[] | null;
  onOpenRoadmap?: () => void;
}

export function TickerStrip({ items, onOpenRoadmap }: TickerStripProps) {
  const [now, setNow] = useState(() => Date.now());
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const list = items ? tickerUpcoming(items) : [];

  const content = list.map((item, idx) => (
    <span key={`${item.title}-${idx}`} className="inline-flex items-center whitespace-nowrap">
      <span
        className="font-bold text-[14px]"
        style={{ color: tickerColor(tickerTone(item, now)) }}
      >
        {tickerLabel(item, now)}
      </span>
      <span className="mx-5 text-[#888888] select-none">|</span>
    </span>
  ));

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="ticker-container w-full bg-black min-h-[40px] py-2 overflow-hidden text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/60"
        title="Tap to view all upcoming roadmap items"
      >
        {list.length === 0 ? (
          <span className="px-4 text-[14px] text-[#AAAAAA] block">
            Roadmap Unavailable right now.
          </span>
        ) : (
          <div className="ticker-track">
            <div className="flex items-center">{content}</div>
            <div className="flex items-center" aria-hidden="true">
              {content}
            </div>
          </div>
        )}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="roadmap-dialog-title"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-2xl max-h-[82vh] flex flex-col rounded-2xl bg-[var(--netra-surface)] text-[var(--netra-on-surface)] border border-[var(--netra-border)] shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[var(--netra-border)] flex items-center justify-between gap-4">
              <h2 id="roadmap-dialog-title" className="text-lg font-bold">
                Coming soon
              </h2>
              <div className="flex items-center gap-2">
                {onOpenRoadmap && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onOpenRoadmap();
                    }}
                    className="px-3 py-1.5 text-xs font-semibold rounded-full bg-[var(--netra-primary)] text-[var(--netra-on-primary)] cursor-pointer whitespace-nowrap"
                  >
                    Full roadmap
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-3 py-1.5 text-sm font-medium rounded-lg hover:bg-[var(--netra-surface-variant)] transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
            <div className="px-6 py-4 overflow-y-auto space-y-4">
              {!items || list.length === 0 ? (
                <p className="text-sm text-[var(--netra-on-surface-muted)]">
                  Roadmap Unavailable right now.
                </p>
              ) : (
                tickerRows(items, now).map((r, idx) => (
                  <div
                    key={`${r.app}-${r.title}-${idx}`}
                    className="pb-3 border-b border-[var(--netra-border)] last:border-b-0"
                  >
                    <p className="font-semibold text-[15px]">
                      {r.app} - {r.title}
                    </p>
                    <p className="text-[13px] text-[var(--netra-on-surface-muted)] mt-1 tabular-nums">
                      Version {r.version} · ETA {r.eta} · {r.countdown}
                    </p>
                  </div>
                ))
              )}
              <p className="text-xs text-[var(--netra-on-surface-muted)] pt-2">
                Dates are our own estimates and can change.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
