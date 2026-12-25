import { useState } from 'react';
import { ChevronDown, ChevronUp, Download } from 'lucide-react';
import { AppIcon } from './AppIcon';
import {
  formatSize,
  sortCurrentRows,
  storeReleaseDate,
  storeStatus,
  usefulNotes,
  type AppRow,
} from '../lib/models';

interface UpdatesPanelProps {
  rows: AppRow[];
  onOpenDetails: (appId: string) => void;
  onSetTrackedVersion: (appId: string, versionName: string | null, versionCode?: number) => void;
  onRequestInstall: (row: AppRow) => void;
}

export function UpdatesPanel({
  rows,
  onOpenDetails,
  onSetTrackedVersion,
  onRequestInstall,
}: UpdatesPanelProps) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const sorted = sortCurrentRows(rows);
  const availableUpdates = sorted.filter(
    (r) => r.deviceStateKnown && storeStatus(r) === 'UpdateAvailable' && r.latest !== null
  );
  const trackedRows = sorted.filter((r) => r.deviceStateKnown && r.installed !== null);
  const publishedRows = sorted.filter((r) => r.latest !== null);

  return (
    <div className="space-y-6 py-1">
      {/* Available updates computed strictly from user-tracked local versions */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tabular-nums">
              Available updates ({availableUpdates.length})
            </h2>
            <p className="text-xs text-[var(--netra-on-surface-muted)]">
              Based only on versions you choose to track locally in this browser. Untracked apps
              stay Unknown.
            </p>
          </div>
          {availableUpdates.length > 0 && (
            <button
              type="button"
              onClick={() => {
                for (const row of availableUpdates) {
                  if (row.latest) {
                    onSetTrackedVersion(row.app.id, row.latest.versionName, row.latest.versionCode);
                  }
                }
              }}
              className="px-4 py-2 rounded-lg border border-[var(--netra-border)] text-xs font-semibold text-[var(--netra-primary)] hover:bg-[var(--netra-surface-variant)] transition-colors cursor-pointer whitespace-nowrap"
            >
              Mark all updated
            </button>
          )}
        </div>

        {availableUpdates.length === 0 ? (
          <p className="text-sm text-[var(--netra-on-surface-muted)]">
            {trackedRows.length === 0
              ? 'No installed versions are tracked yet. Open any app and record your installed version (or use the list below) to get update alerts here.'
              : 'All tracked apps are up to date with the latest verified releases.'}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {availableUpdates.map((row) => {
              const release = row.latest!;
              return (
                <article
                  key={`upd-${row.app.id}`}
                  className="rounded-2xl bg-[var(--netra-surface)] border border-[var(--netra-border)] p-4 space-y-2.5"
                >
                  <div className="flex items-center gap-3">
                    <AppIcon app={row.app} size={44} />
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => onOpenDetails(row.app.id)}
                        className="text-left font-semibold text-sm hover:text-[var(--netra-primary)] truncate block w-full cursor-pointer"
                      >
                        {row.app.name}
                      </button>
                      <p className="text-xs text-[#b45309] dark:text-[#ffb74d] font-medium tabular-nums">
                        Installed {row.installed?.versionName} → Latest {release.versionName} ·{' '}
                        {formatSize(release.size)}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onRequestInstall(row)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--netra-primary)] text-[var(--netra-on-primary)] text-xs font-semibold hover:opacity-95 transition-opacity cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Review &amp; update</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onSetTrackedVersion(row.app.id, release.versionName, release.versionCode)
                      }
                      className="px-3.5 py-2 rounded-lg border border-[var(--netra-border)] text-xs font-semibold text-[var(--netra-primary)] hover:bg-[var(--netra-surface-variant)] cursor-pointer"
                    >
                      Mark updated
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Latest verified releases */}
      {publishedRows.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-base font-semibold text-[var(--netra-on-surface)]">
            Latest verified releases
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {publishedRows.map((row) => {
              const release = row.latest!;
              const isOpen = !!expanded[row.app.id];
              const notes = usefulNotes(release.notes);
              return (
                <article
                  key={row.app.id}
                  className="rounded-2xl bg-[var(--netra-surface)] border border-[var(--netra-border)] p-4 space-y-2.5"
                >
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenDetails(row.app.id)}
                      className="shrink-0 cursor-pointer"
                    >
                      <AppIcon app={row.app} size={44} />
                    </button>
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => onOpenDetails(row.app.id)}
                        className="text-left font-semibold text-sm hover:text-[var(--netra-primary)] truncate block w-full cursor-pointer"
                      >
                        {row.app.name}
                      </button>
                      <p className="text-xs text-[var(--netra-on-surface-muted)] tabular-nums">
                        {release.versionName} · {formatSize(release.size)} APK
                      </p>
                      <p className="text-xs text-[var(--netra-on-surface-muted)]">
                        Released {storeReleaseDate(release.publishedAtMillis)}
                        {row.installed ? ` · Tracked ${row.installed.versionName}` : ' · Unknown'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setExpanded((prev) => ({ ...prev, [row.app.id]: !prev[row.app.id] }))
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[var(--netra-primary)] rounded-lg hover:bg-[var(--netra-surface-variant)] cursor-pointer shrink-0"
                    >
                      <span>{isOpen ? 'Less' : 'More'}</span>
                      {isOpen ? (
                        <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>
                  </div>

                  {isOpen && (
                    <p className="text-xs text-[var(--netra-on-surface-muted)] whitespace-pre-line leading-relaxed pt-1 border-t border-[var(--netra-border)]/60">
                      {notes || 'Release notes unavailable.'}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onRequestInstall(row)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--netra-border)] text-xs font-semibold text-[var(--netra-primary)] hover:bg-[var(--netra-surface-variant)] transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Install APK</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenDetails(row.app.id)}
                        className="text-xs font-medium text-[var(--netra-on-surface-muted)] hover:text-[var(--netra-primary)] cursor-pointer"
                      >
                        {row.installed ? 'Edit tracked' : 'Track version'}
                      </button>
                    </div>
                    <span className="text-[11px] text-[var(--netra-on-surface-muted)]">
                      Downloaded does not mean installed.
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
