import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Search, X } from 'lucide-react';
import { LiveCountdown } from './LiveCountdown';
import { formatIstShort, tickerColor, tickerTone, type RoadmapItem } from '../lib/roadmap';

type StatusFilter = 'all' | 'in_progress' | 'planned' | 'released';

interface RoadmapPanelProps {
  allItems: RoadmapItem[] | null;
  pendingItems: RoadmapItem[] | null;
  usedFallbackRoadmap: boolean;
}

function classifyRoadmapStatus(item: RoadmapItem): Exclude<StatusFilter, 'all'> {
  if (item.released) return 'released';
  if (item.status.toLowerCase().includes('in progress')) return 'in_progress';
  return 'planned';
}

function statusHeading(bucket: Exclude<StatusFilter, 'all'>): string {
  switch (bucket) {
    case 'in_progress':
      return 'In progress';
    case 'released':
      return 'Released';
    case 'planned':
      return 'Planned';
  }
}

export function RoadmapPanel({
  allItems,
  pendingItems,
  usedFallbackRoadmap,
}: RoadmapPanelProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [appFilter, setAppFilter] = useState<string>('all');
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const now = Date.now();

  const sourceItems = useMemo(() => {
    if (!allItems) return [];
    // Mark items that are proven shipped by real latest release data as released.
    const pendingSet = new Set((pendingItems ?? []).map((p) => `${p.title}|${p.appIds.join(',')}`));
    return allItems.map((item) => ({
      ...item,
      effectiveReleased:
        item.released ||
        (pendingItems !== null && !pendingSet.has(`${item.title}|${item.appIds.join(',')}`)),
    }));
  }, [allItems, pendingItems]);

  const appOptions = useMemo(() => {
    const names = new Set<string>();
    for (const item of sourceItems) {
      if (!item.appNames.trim()) continue;
      for (const raw of item.appNames.split(',')) {
        const clean = raw.trim().split(' (')[0].trim();
        if (clean) names.add(clean);
      }
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [sourceItems]);

  const counts = useMemo(() => {
    const c = { all: sourceItems.length, in_progress: 0, planned: 0, released: 0 };
    for (const item of sourceItems) {
      const bucket = item.effectiveReleased ? 'released' : classifyRoadmapStatus(item);
      c[bucket]++;
    }
    return c;
  }, [sourceItems]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sourceItems
      .filter((item) => {
        const bucket = item.effectiveReleased ? 'released' : classifyRoadmapStatus(item);
        if (statusFilter !== 'all' && bucket !== statusFilter) return false;
        if (appFilter !== 'all') {
          const itemApps = item.appNames
            .split(',')
            .map((n) => n.trim().split(' (')[0].trim());
          if (!itemApps.includes(appFilter)) return false;
        }
        if (q) {
          const hay = `${item.title} ${item.appNames} ${item.status} ${item.ships
            .map((s) => s.version)
            .join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        // Upcoming & in-progress nearest ETA first; released newest ETA first.
        if (a.effectiveReleased !== b.effectiveReleased) return a.effectiveReleased ? 1 : -1;
        if (a.effectiveReleased) return (b.etaMillis ?? 0) - (a.etaMillis ?? 0);
        return (a.etaMillis ?? Infinity) - (b.etaMillis ?? Infinity);
      });
  }, [sourceItems, statusFilter, appFilter, query]);

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-2xl font-bold">Roadmap</h2>
        <p className="text-sm text-[var(--netra-on-surface-muted)]">
          All dates are estimates and can change. Items with target versions are marked released
          automatically when verified releases reach them.
        </p>
        {usedFallbackRoadmap && (
          <p className="text-xs text-[var(--netra-on-surface-muted)]">
            Showing cached or bundled roadmap snapshot.
          </p>
        )}
      </div>

      {/* Filters toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[var(--netra-on-surface-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search roadmap items"
            aria-label="Search roadmap items"
            className="w-full rounded-xl border border-[var(--netra-border)] bg-[var(--netra-surface)] pl-10 pr-9 py-2.5 text-sm text-[var(--netra-on-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--netra-primary)]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear roadmap search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--netra-on-surface-muted)] hover:text-[var(--netra-on-surface)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <select
          value={appFilter}
          onChange={(e) => setAppFilter(e.target.value)}
          aria-label="Filter roadmap by app"
          className="rounded-xl border border-[var(--netra-border)] bg-[var(--netra-surface)] px-3.5 py-2.5 text-sm text-[var(--netra-on-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--netra-primary)] sm:w-56"
        >
          <option value="all">All apps</option>
          {appOptions.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </div>

      {/* Segmented status filter */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
        {(
          [
            { id: 'all', label: `All (${counts.all})` },
            { id: 'in_progress', label: `In progress (${counts.in_progress})` },
            { id: 'planned', label: `Planned (${counts.planned})` },
            { id: 'released', label: `Released (${counts.released})` },
          ] as const
        ).map((tab) => {
          const active = statusFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 tabular-nums transition-colors cursor-pointer ${
                active
                  ? 'bg-[var(--netra-primary)] text-[var(--netra-on-primary)]'
                  : 'border border-[var(--netra-border)] bg-[var(--netra-surface)] text-[var(--netra-on-surface)] hover:bg-[var(--netra-surface-variant)]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Roadmap list */}
      {!allItems ? (
        <p className="text-sm text-[var(--netra-on-surface-muted)] py-4">
          Roadmap Unavailable right now.
        </p>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-[var(--netra-on-surface-muted)] py-4">
          No roadmap items match your current filters.
        </p>
      ) : (
        <div className="space-y-3">
          {filtered.map((item, idx) => {
            const bucket = item.effectiveReleased ? 'released' : classifyRoadmapStatus(item);
            const toneColor =
              bucket === 'released'
                ? '#15803d'
                : bucket === 'in_progress'
                ? '#ea580c'
                : tickerColor(tickerTone(item, now));
            const isOpen = !!expanded[idx];
            const cleanApps = item.appNames
              .split(',')
              .map((n) => n.trim().split(' (')[0].trim())
              .filter(Boolean)
              .join(', ');
            const versions = item.ships.map((s) => s.version).join(', ');

            return (
              <article
                key={`${item.title}-${idx}`}
                className="rounded-2xl bg-[var(--netra-surface)] border border-[var(--netra-border)] p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-xs text-[var(--netra-on-surface-muted)] tabular-nums">
                      <span className="font-semibold" style={{ color: toneColor }}>
                        {statusHeading(bucket)}
                      </span>
                      {cleanApps && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span>{cleanApps}</span>
                        </>
                      )}
                      {versions && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span>v{versions}</span>
                        </>
                      )}
                    </p>
                    <h3 className="text-[15px] font-semibold text-[var(--netra-on-surface)] leading-snug">
                      {item.title}
                    </h3>
                  </div>

                  {item.status && (
                    <button
                      type="button"
                      onClick={() => setExpanded((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[var(--netra-primary)] rounded-lg hover:bg-[var(--netra-surface-variant)] cursor-pointer shrink-0"
                      aria-expanded={isOpen}
                    >
                      <span>{isOpen ? 'Less' : 'Status'}</span>
                      {isOpen ? (
                        <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--netra-on-surface-muted)] tabular-nums">
                  <span>
                    ETA: {item.etaMillis !== null ? formatIstShort(item.etaMillis) : 'Unavailable'}
                  </span>
                  {!item.effectiveReleased && item.etaMillis !== null && item.etaMillis > now && (
                    <LiveCountdown etaMillis={item.etaMillis} />
                  )}
                </div>

                {isOpen && item.status && (
                  <p className="text-xs text-[var(--netra-on-surface)] pt-2 border-t border-[var(--netra-border)]/60 leading-relaxed">
                    {item.status}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
