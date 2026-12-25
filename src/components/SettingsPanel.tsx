import { useState } from 'react';
import { Monitor, Moon, Sun, Trash2 } from 'lucide-react';
import { ApkVerifierTool } from './ApkVerifierTool';
import { PWAInstallButton } from './PWAInstallButton';
import {
  CrashReportCard,
  PermissionsCard,
  TimeSpeakCard,
  UsageCard,
} from './UtilityCards';
import type { InstalledVersionMap } from '../lib/installedTracker';
import type { AppRow } from '../lib/models';
import { clearReleaseCache } from '../lib/net';
import type { ThemePreference } from '../lib/theme';

interface SettingsPanelProps {
  themePref: ThemePreference;
  onChangeTheme: (pref: ThemePreference) => void;
  rows: AppRow[];
  trackedVersions: InstalledVersionMap;
  onClearAllTracked: () => void;
  cacheSource: 'live' | 'cached' | 'bundled';
  cachedAtMillis: number | null;
  onRefreshData: () => void;
}

export function SettingsPanel({
  themePref,
  onChangeTheme,
  rows,
  trackedVersions,
  onClearAllTracked,
  cacheSource,
  cachedAtMillis,
  onRefreshData,
}: SettingsPanelProps) {
  const [cacheNote, setCacheNote] = useState<string | null>(null);
  const trackedCount = Object.keys(trackedVersions).length;

  const handleClearCache = () => {
    clearReleaseCache();
    setCacheNote('Cached catalog and release metadata cleared. Refreshing...');
    onRefreshData();
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-2xl font-bold">Settings</h2>
        <p className="text-sm text-[var(--netra-on-surface-muted)]">
          Appearance, offline storage, APK verification, local version tracking, and utilities.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Appearance Theme Switcher */}
        <section className="rounded-2xl bg-[var(--netra-surface)] border border-[var(--netra-border)] p-4 space-y-3">
          <div>
            <h3 className="text-sm font-bold">Appearance</h3>
            <p className="text-xs text-[var(--netra-on-surface-muted)]">
              Choose Light, Dark, or follow your device setting.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--netra-surface-variant)] w-full">
            {(
              [
                { id: 'light', label: 'Light', Icon: Sun },
                { id: 'dark', label: 'Dark', Icon: Moon },
                { id: 'system', label: 'System', Icon: Monitor },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = themePref === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChangeTheme(id)}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[var(--netra-surface)] text-[var(--netra-on-surface)] shadow-sm'
                      : 'text-[var(--netra-on-surface-muted)] hover:text-[var(--netra-on-surface)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* PWA Install & Offline Cache */}
        <section className="rounded-2xl bg-[var(--netra-surface)] border border-[var(--netra-border)] p-4 space-y-3">
          <div>
            <h3 className="text-sm font-bold">Install &amp; offline cache</h3>
            <p className="text-xs text-[var(--netra-on-surface-muted)] leading-relaxed">
              Source:{' '}
              {cacheSource === 'live'
                ? 'Live catalog'
                : cacheSource === 'cached'
                ? 'Saved offline cache'
                : 'Bundled snapshot'}
              {cachedAtMillis !== null && (
                <>
                  {' '}
                  · Last synced{' '}
                  {new Intl.DateTimeFormat(undefined, {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  }).format(new Date(cachedAtMillis))}
                </>
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <PWAInstallButton />
            <button
              type="button"
              onClick={handleClearCache}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[var(--netra-border)] text-xs font-semibold text-[var(--netra-on-surface-muted)] hover:text-[var(--netra-error)] hover:border-[var(--netra-error)]/50 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear cached data</span>
            </button>
          </div>
          {cacheNote && (
            <p className="text-xs text-[var(--netra-on-surface-muted)]">{cacheNote}</p>
          )}
        </section>

        {/* Local Installed Version Tracker Summary */}
        <section className="rounded-2xl bg-[var(--netra-surface)] border border-[var(--netra-border)] p-4 space-y-2.5 md:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold">Local installed-version tracker</h3>
              <p className="text-xs text-[var(--netra-on-surface-muted)] leading-relaxed">
                Currently tracking <span className="font-semibold tabular-nums">{trackedCount}</span>{' '}
                {trackedCount === 1 ? 'app' : 'apps'} in this browser. Untracked apps stay honestly
                labelled Unknown.
              </p>
            </div>
            {trackedCount > 0 && (
              <button
                type="button"
                onClick={onClearAllTracked}
                className="px-3.5 py-2 rounded-full border border-[var(--netra-border)] text-xs font-semibold text-[var(--netra-error)] hover:bg-[var(--netra-surface-variant)] transition-colors cursor-pointer whitespace-nowrap"
              >
                Reset all to Unknown
              </button>
            )}
          </div>
        </section>

        {/* Client-side APK Verifier */}
        <section className="rounded-2xl bg-[var(--netra-surface)] border border-[var(--netra-border)] p-4 md:col-span-2">
          <ApkVerifierTool rows={rows} />
        </section>

        <TimeSpeakCard />
        <UsageCard />
        <CrashReportCard />
        <PermissionsCard />
      </div>
    </div>
  );
}
