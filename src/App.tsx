import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Flag, RefreshCw, Search, ShieldCheck, X } from 'lucide-react';
import { AppDetailView, StoreBrowseRow, UpcomingCard } from './components/AppCards';
import { AppIcon } from './components/AppIcon';
import { CommunityLinksBlock } from './components/CommunityLinksCard';
import { FestivalBannerCard } from './components/FestivalBannerCard';
import { InstallPermissionModal } from './components/InstallPermissionModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ProtectPanel } from './components/ProtectPanel';
import { ReportFakeAppDialog, type ReportPrefill } from './components/ReportFakeAppDialog';
import { RequestAppEntry } from './components/RequestAppDialog';
import { RoadmapPanel } from './components/RoadmapPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { SocialLogoRow } from './components/SocialLogoRow';
import { TickerStrip } from './components/TickerStrip';
import { UpdatesPanel } from './components/UpdatesPanel';
import { APP_CATEGORIES, classifyApp, type AppCategoryId } from './lib/categories';
import { istDay } from './lib/community';
import { isNavratriWindow } from './lib/festival';
import { gamePlansNotInCatalog, isGameApp } from './lib/games';
import {
  loadInstalledVersions,
  saveInstalledVersions,
  type InstalledVersionMap,
} from './lib/installedTracker';
import {
  formatSize,
  matchesQuery,
  sortCurrentRows,
  storeReleaseDate,
  storeStatus,
  type AppRow,
} from './lib/models';
import { loadSocialCounts, loadStoreData } from './lib/net';
import { usagePingIfDue } from './lib/requestsAndReports';
import { pendingRoadmap, type RoadmapItem } from './lib/roadmap';
import { analyzeCatalogSecurity } from './lib/security';
import {
  applyThemePreference,
  getThemePreference,
  setThemePreference,
  type ThemePreference,
} from './lib/theme';
import {
  isSilentAt,
  isTimeSpeakEnabled,
  markTimeSpeakFired,
  speakTimeAnnouncement,
} from './lib/timeSpeak';
import { sortUpcoming, type UpcomingApp } from './lib/upcoming';

type Section = 'current' | 'games' | 'protect' | 'updates' | 'future' | 'roadmap' | 'settings';

function getInitialAppRoute(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('app');
  } catch {
    return null;
  }
}

export function App() {
  const [clockNow, setClockNow] = useState(() => new Date());
  const [section, setSection] = useState<Section>('current');
  const [selectedAppId, setSelectedAppId] = useState<string | null>(() => getInitialAppRoute());

  const [themePref, setThemePref] = useState<ThemePreference>(() => getThemePreference());
  const [trackedVersions, setTrackedVersions] = useState<InstalledVersionMap>(() =>
    loadInstalledVersions()
  );

  // Pre-install permission disclosure & fake-app reporting modals
  const [installCandidate, setInstallCandidate] = useState<AppRow | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportPrefill, setReportPrefill] = useState<ReportPrefill | null>(null);

  const [rawRows, setRawRows] = useState<AppRow[] | null>(null);
  const [upcoming, setUpcoming] = useState<UpcomingApp[]>([]);
  const [roadmap, setRoadmap] = useState<RoadmapItem[] | null>(null);
  const [usedFallbackCatalog, setUsedFallbackCatalog] = useState(false);
  const [usedFallbackRoadmap, setUsedFallbackRoadmap] = useState(false);
  const [cacheSource, setCacheSource] = useState<'live' | 'cached' | 'bundled'>('live');
  const [cachedAtMillis, setCachedAtMillis] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const [socialCounts, setSocialCounts] = useState<Record<string, number>>({});
  const [socialDay, setSocialDay] = useState(() => istDay(new Date()));

  const [currentQuery, setCurrentQuery] = useState('');
  const [futureQuery, setFutureQuery] = useState('');
  const [currentCat, setCurrentCat] = useState<AppCategoryId | null>(null);
  const [futureCat, setFutureCat] = useState<AppCategoryId | null>(null);

  // Merge optional user-tracked local versions into catalog rows (defaults strictly to Unknown)
  const rows = useMemo<AppRow[] | null>(() => {
    if (!rawRows) return null;
    return rawRows.map((r) => {
      const tracked = trackedVersions[r.app.id];
      if (!tracked) return { ...r, installed: null, deviceStateKnown: false };
      return {
        ...r,
        installed: { versionCode: tracked.versionCode, versionName: tracked.versionName },
        deviceStateKnown: true,
      };
    });
  }, [rawRows, trackedVersions]);

  const handleSetTrackedVersion = useCallback(
    (appId: string, versionName: string | null, versionCode = 0) => {
      setTrackedVersions((prev) => {
        const next = { ...prev };
        if (versionName === null) {
          delete next[appId];
        } else {
          next[appId] = { versionName, versionCode, updatedAt: Date.now() };
        }
        saveInstalledVersions(next);
        return next;
      });
    },
    []
  );

  const handleClearAllTracked = useCallback(() => {
    setTrackedVersions({});
    saveInstalledVersions({});
  }, []);

  const handleChangeTheme = useCallback((pref: ThemePreference) => {
    setThemePref(pref);
    setThemePreference(pref);
  }, []);

  const handleOpenReport = useCallback((prefill?: ReportPrefill) => {
    setReportPrefill(prefill ?? null);
    setReportOpen(true);
  }, []);

  const handleConfirmDownload = useCallback((row: AppRow) => {
    const url = row.latest?.apkUrl;
    setInstallCandidate(null);
    if (!url) return;
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
  }, []);

  // Apply Light / Dark / System preference + Navratri festive class
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => applyThemePreference(themePref, isNavratriWindow());
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [themePref]);

  // Update clock every 30s
  useEffect(() => {
    const id = window.setInterval(() => setClockNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  // Time Speak Out half-hour check while tab is open
  useEffect(() => {
    let lastSlot = '';
    const check = () => {
      if (!isTimeSpeakEnabled()) return;
      const now = new Date();
      const m = now.getMinutes();
      if (m !== 0 && m !== 30) return;
      const key = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${now.getHours()}-${m}`;
      if (key === lastSlot) return;
      lastSlot = key;
      if (isSilentAt(now.getTime())) {
        markTimeSpeakFired(null, 'Silent hours (11 PM to 6 AM)');
        return;
      }
      speakTimeAnnouncement(now.getTime(), false, () => {
        markTimeSpeakFired(now.getTime(), null);
      });
    };
    const id = window.setInterval(check, 20_000);
    return () => window.clearInterval(id);
  }, []);

  const refreshData = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const now = new Date();
      const [data, counts] = await Promise.all([loadStoreData(), loadSocialCounts(now)]);
      setRawRows(data.rows);
      setUpcoming(data.upcoming);
      setRoadmap(data.roadmap);
      setUsedFallbackCatalog(data.usedFallbackCatalog);
      setUsedFallbackRoadmap(data.usedFallbackRoadmap);
      setCacheSource(data.cacheSource);
      setCachedAtMillis(data.cachedAtMillis);
      setSocialDay(istDay(now));
      setSocialCounts(counts);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshData();
    void usagePingIfDue();
  }, [refreshData]);

  const openDetails = (appId: string) => {
    setSelectedAppId(appId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeDetails = () => {
    setSelectedAppId(null);
    if (window.location.search.includes('app=')) {
      const url = new URL(window.location.href);
      url.searchParams.delete('app');
      window.history.replaceState({}, '', url.toString());
    }
  };

  const publishedVersions = useMemo(() => {
    const map: Record<string, string> = {};
    for (const r of rows ?? []) {
      if (r.latest) map[r.app.id] = r.latest.versionName;
    }
    return map;
  }, [rows]);

  const pending = useMemo(
    () => (roadmap ? pendingRoadmap(roadmap, publishedVersions) : null),
    [roadmap, publishedVersions]
  );

  const trackedUpdateCount = useMemo(
    () =>
      (rows ?? []).filter(
        (r) => r.deviceStateKnown && storeStatus(r) === 'UpdateAvailable' && r.latest !== null
      ).length,
    [rows]
  );

  const catalogAudit = useMemo(() => analyzeCatalogSecurity(rows ?? []), [rows]);
  const verifiedCatalogCount = useMemo(
    () => catalogAudit.filter((c) => c.status === 'verified').length,
    [catalogAudit]
  );

  const spotlightRow = useMemo(() => {
    if (!rows) return null;
    const withDate = sortCurrentRows(rows).filter(
      (r) => r.latest && r.latest.publishedAtMillis !== null
    );
    return withDate[0] ?? null;
  }, [rows]);

  const todayCounts = istDay(clockNow) === socialDay ? socialCounts : {};

  const query = section === 'future' ? futureQuery : currentQuery;
  const setQuery = (v: string) => {
    if (section === 'future') setFutureQuery(v.slice(0, 60));
    else setCurrentQuery(v.slice(0, 60));
  };
  const activeCat = section === 'future' ? futureCat : currentCat;
  const setActiveCat = (c: AppCategoryId | null) => {
    if (section === 'future') setFutureCat(c);
    else setCurrentCat(c);
  };

  const sectionRows = section === 'future' ? [] : rows ?? [];
  const sectionUpcoming = section === 'future' ? upcoming : [];

  const catRows = useMemo(
    () =>
      sectionRows.map((row) => ({
        row,
        cats: classifyApp(row.app.name, row.app.type, row.app.summary, row.app.categories),
      })),
    [sectionRows]
  );

  const catUpcoming = useMemo(
    () =>
      sectionUpcoming.map((up) => ({
        up,
        cats: classifyApp(up.name, up.type, up.summary),
      })),
    [sectionUpcoming]
  );

  const usedCats = useMemo(
    () =>
      APP_CATEGORIES.filter(
        (c) =>
          catRows.some((x) => x.cats.includes(c.id)) ||
          catUpcoming.some((x) => x.cats.includes(c.id))
      ),
    [catRows, catUpcoming]
  );

  const searching = query.trim().length > 0;
  const filteredRows = useMemo(() => {
    const base = searching
      ? sectionRows.filter((r) => matchesQuery(query, r.app.name, r.app.type, r.app.summary))
      : activeCat
      ? catRows.filter((x) => x.cats.includes(activeCat)).map((x) => x.row)
      : sectionRows;
    return sortCurrentRows(base);
  }, [sectionRows, catRows, searching, query, activeCat]);

  const filteredUpcoming = useMemo(() => {
    const base = searching
      ? sectionUpcoming.filter((u) => matchesQuery(query, u.name, u.type, u.summary))
      : activeCat
      ? catUpcoming.filter((x) => x.cats.includes(activeCat)).map((x) => x.up)
      : sectionUpcoming;
    return sortUpcoming(base, pending);
  }, [sectionUpcoming, catUpcoming, searching, query, activeCat, pending]);

  const gameRows = useMemo(() => (rows ?? []).filter((r) => isGameApp(r.app)), [rows]);
  const plannedGames = useMemo(() => gamePlansNotInCatalog(rows ?? []), [rows]);

  const requestedRow = selectedAppId ? rows?.find((r) => r.app.id === selectedAppId) ?? null : null;

  const navratri = isNavratriWindow(clockNow);

  const navTabs: Array<{ id: Section; label: string }> = [
    { id: 'current', label: 'Apps' },
    { id: 'games', label: 'Games' },
    { id: 'protect', label: 'Protect' },
    {
      id: 'updates',
      label: trackedUpdateCount > 0 ? `Updates (${trackedUpdateCount})` : 'Updates',
    },
    { id: 'future', label: 'Future' },
    { id: 'roadmap', label: 'Roadmap' },
    { id: 'settings', label: 'Settings' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[var(--netra-bg)] text-[var(--netra-on-surface)]">
      {navratri && (
        <div
          className="w-full py-1.5 px-4 text-center text-white text-xs font-semibold"
          style={{
            background: 'linear-gradient(90deg, #b71c1c, #e65100, #f2c14e, #e65100, #b71c1c)',
            textShadow: '0 1px 2px rgba(0,0,0,0.45)',
          }}
        >
          Jay Mata Di | Shubh Navratri
        </div>
      )}

      {/* Google Play Store–style Top Navigation Bar (clean 3-zone contract) */}
      <header className="sticky top-0 z-30 w-full bg-[var(--netra-surface)] border-b border-[var(--netra-border)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Brand */}
          <button
            type="button"
            onClick={() => {
              closeDetails();
              setSection('current');
            }}
            className="inline-flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--netra-primary)] rounded-lg"
          >
            <img
              src="/icon.svg"
              alt=""
              width={32}
              height={32}
              className="w-8 h-8 rounded-lg shrink-0"
            />
            <span className="text-[19px] font-bold tracking-tight text-[var(--netra-on-surface)] whitespace-nowrap">
              Netra Store
            </span>
          </button>

          {/* Zone 2: Primary Store Navigation (desktop) */}
          <nav
            className="hidden lg:flex items-center gap-6 h-full"
            aria-label="Store sections"
          >
            {navTabs.map((tab) => {
              const active = !selectedAppId && section === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    closeDetails();
                    setSection(tab.id);
                  }}
                  className={`relative h-full inline-flex items-center text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'text-[var(--netra-primary)]'
                      : 'text-[var(--netra-on-surface-muted)] hover:text-[var(--netra-on-surface)]'
                  }`}
                >
                  <span>{tab.label}</span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-[3px] rounded-t-full bg-[var(--netra-primary)]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Safety Action */}
          <button
            type="button"
            onClick={() => {
              closeDetails();
              setSection('protect');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--netra-primary)] text-[var(--netra-on-primary)] text-xs font-semibold hover:opacity-95 transition-opacity cursor-pointer whitespace-nowrap shrink-0 min-h-[38px]"
          >
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Netra Protect</span>
          </button>
        </div>

        {/* Mobile/Tablet scrollable single-line tabs */}
        <nav
          className="lg:hidden flex items-center gap-5 px-4 sm:px-6 overflow-x-auto no-scrollbar border-t border-[var(--netra-border)]/70"
          aria-label="Store sections mobile"
        >
          {navTabs.map((tab) => {
            const active = !selectedAppId && section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  closeDetails();
                  setSection(tab.id);
                }}
                className={`relative py-2.5 text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'text-[var(--netra-primary)]'
                    : 'text-[var(--netra-on-surface-muted)]'
                }`}
              >
                <span>{tab.label}</span>
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-[3px] rounded-t-full bg-[var(--netra-primary)]"
                  />
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Black scrolling roadmap ticker */}
      <TickerStrip
        items={pending}
        onOpenRoadmap={() => {
          closeDetails();
          setSection('roadmap');
        }}
      />

      {/* Main content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 space-y-5">
        {failed && !rows && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--netra-surface)] border border-[var(--netra-border)] p-4">
            <p className="text-sm text-[var(--netra-error)]">
              Unavailable: could not load the app list. Check your internet connection and tap Check
              again.
            </p>
            <button
              type="button"
              onClick={() => void refreshData()}
              className="px-3.5 py-2 rounded-lg border border-[var(--netra-border)] text-xs font-semibold text-[var(--netra-primary)] cursor-pointer"
            >
              Check again
            </button>
          </div>
        )}

        {usedFallbackCatalog && rows && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--netra-on-surface-muted)]">
            <span>
              {cacheSource === 'cached'
                ? 'Could not reach live GitHub catalog. Showing your last cached snapshot.'
                : 'Could not reach live GitHub catalog. Showing the bundled snapshot.'}
            </span>
            <button
              type="button"
              onClick={() => void refreshData()}
              className="inline-flex items-center gap-1 font-semibold text-[var(--netra-primary)] hover:underline cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Dedicated App Detail Page */}
        {selectedAppId ? (
          loading && !rows ? (
            <p className="text-sm text-[var(--netra-on-surface-muted)] py-8">
              Loading app details...
            </p>
          ) : !requestedRow ? (
            <div className="space-y-3 py-4">
              <button
                type="button"
                onClick={closeDetails}
                className="px-4 py-2 rounded-lg border border-[var(--netra-border)] text-sm font-medium text-[var(--netra-primary)] cursor-pointer"
              >
                Back to all apps
              </button>
              <p className="text-sm text-[var(--netra-on-surface-muted)]">
                Unavailable: this app is not in the current catalog. No download started.
              </p>
            </div>
          ) : (
            <AppDetailView
              row={requestedRow}
              pendingRoadmap={pending}
              onBack={closeDetails}
              onSetTrackedVersion={handleSetTrackedVersion}
              onRequestInstall={(r) => setInstallCandidate(r)}
              onReport={handleOpenReport}
            />
          )
        ) : section === 'protect' ? (
          <ProtectPanel
            rows={rows ?? []}
            onReport={handleOpenReport}
            onOpenDetails={openDetails}
          />
        ) : section === 'games' ? (
          <div className="space-y-5">
            <div className="space-y-1">
              <h2 className="text-2xl font-bold">Games</h2>
              <p className="text-sm text-[var(--netra-on-surface-muted)]">
                Released games and plans are separate. Planned games have no download or install
                action.
              </p>
            </div>

            <section className="space-y-3">
              <h3 className="text-base font-semibold">In the current catalog</h3>
              {loading && !rows ? (
                <p className="text-sm text-[var(--netra-on-surface-muted)]">
                  Checking game catalog...
                </p>
              ) : gameRows.length === 0 ? (
                <p className="text-sm text-[var(--netra-on-surface-muted)]">
                  No released games could be found in the loaded catalog.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {gameRows.map((row) => (
                    <StoreBrowseRow
                      key={row.app.id}
                      row={row}
                      onDetails={() => openDetails(row.app.id)}
                      onRequestInstall={(r) => setInstallCandidate(r)}
                    />
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-3">
              <h3 className="text-base font-semibold">Planned games · not released</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {plannedGames.map((plan) => (
                  <UpcomingCard key={plan.id} app={plan} pendingRoadmap={null} />
                ))}
              </div>
            </section>
          </div>
        ) : section === 'updates' ? (
          <UpdatesPanel
            rows={rows ?? []}
            onOpenDetails={openDetails}
            onSetTrackedVersion={handleSetTrackedVersion}
            onRequestInstall={(r) => setInstallCandidate(r)}
          />
        ) : section === 'roadmap' ? (
          <RoadmapPanel
            allItems={roadmap}
            pendingItems={pending}
            usedFallbackRoadmap={usedFallbackRoadmap}
          />
        ) : section === 'settings' ? (
          <SettingsPanel
            themePref={themePref}
            onChangeTheme={handleChangeTheme}
            rows={rows ?? []}
            trackedVersions={trackedVersions}
            onClearAllTracked={handleClearAllTracked}
            cacheSource={cacheSource}
            cachedAtMillis={cachedAtMillis}
            onRefreshData={() => void refreshData()}
          />
        ) : (
          <div className="space-y-5">
            {/* Compact Utility / Action Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[var(--netra-on-surface-muted)]">
                {section === 'future'
                  ? 'Planned apps. Not released yet; dates are estimates.'
                  : 'Official Netra apps · Pre-install permissions & checksums shown before every download.'}
              </p>
              <div className="flex items-center gap-2.5 flex-wrap">
                <PWAInstallButton compact />
                <RequestAppEntry />
                <button
                  type="button"
                  onClick={() => void refreshData()}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[var(--netra-primary)] hover:underline rounded-lg cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{loading ? 'Refreshing...' : 'Refresh'}</span>
                </button>
              </div>
            </div>

            {/* Play Protect–style Security Strip on Current unfiltered view */}
            {section === 'current' && !searching && activeCat === null && (
              <section className="rounded-2xl bg-[var(--netra-surface)] border border-[var(--netra-border)] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#e6f4ee] dark:bg-[#0f2920] flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5 text-[#01875f] dark:text-[#6ee7b7]" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <h2 className="text-sm font-bold text-[var(--netra-on-surface)]">
                      Play Protect–style safety checks
                    </h2>
                    <p className="text-xs text-[var(--netra-on-surface-muted)] leading-relaxed tabular-nums">
                      {rows
                        ? `${verifiedCatalogCount} of ${rows.length} official apps verified · `
                        : ''}
                      Check suspicious apps, hacking tools, or APK permissions before installing.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setSection('protect')}
                    className="px-4 py-2 rounded-lg bg-[var(--netra-surface-variant)] text-xs font-semibold text-[var(--netra-on-surface)] hover:bg-[var(--netra-border)]/70 transition-colors cursor-pointer whitespace-nowrap min-h-[38px]"
                  >
                    Check app or APK
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenReport({ reportType: 'Fake or clone app' })}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--netra-border)] text-xs font-semibold text-[#b3261e] dark:text-[#f2b8b5] hover:bg-[#fce8e6]/60 dark:hover:bg-[#3a1616]/60 transition-colors cursor-pointer whitespace-nowrap min-h-[38px]"
                  >
                    <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Report fake app</span>
                  </button>
                </div>
              </section>
            )}

            {/* Latest Release Spotlight on Current unfiltered view */}
            {section === 'current' && !searching && activeCat === null && spotlightRow?.latest && (
              <section className="rounded-2xl bg-[var(--netra-surface)] border border-[var(--netra-border)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-4 min-w-0">
                  <AppIcon app={spotlightRow.app} size={60} />
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs text-[var(--netra-on-surface-muted)] tabular-nums">
                      Latest release · {storeReleaseDate(spotlightRow.latest.publishedAtMillis)}
                    </p>
                    <h2 className="text-lg font-bold text-[var(--netra-on-surface)] truncate">
                      {spotlightRow.app.name} {spotlightRow.latest.versionName}
                    </h2>
                    <p className="text-xs text-[var(--netra-on-surface-muted)] tabular-nums">
                      {spotlightRow.app.type} · {formatSize(spotlightRow.latest.size)} APK
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openDetails(spotlightRow.app.id)}
                    className="px-4 py-2.5 rounded-lg border border-[var(--netra-border)] text-xs font-semibold text-[var(--netra-primary)] hover:bg-[var(--netra-surface-variant)] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    App details
                  </button>
                  <button
                    type="button"
                    onClick={() => setInstallCandidate(spotlightRow)}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[var(--netra-primary)] text-[var(--netra-on-primary)] text-xs font-semibold hover:opacity-95 transition-opacity cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Install</span>
                  </button>
                </div>
              </section>
            )}

            {/* Search bar */}
            {rows && (
              <div className="relative">
                <Search
                  className="w-4 h-4 text-[var(--netra-on-surface-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search apps and games"
                  aria-label="Search apps"
                  className="w-full rounded-xl border border-[var(--netra-border)] bg-[var(--netra-surface)] pl-10 pr-10 py-3 text-sm text-[var(--netra-on-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--netra-primary)]"
                />
                {searching && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--netra-on-surface-muted)] hover:text-[var(--netra-on-surface)] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}

            {/* Category filter bar */}
            {rows && !searching && usedCats.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
                <button
                  type="button"
                  onClick={() => setActiveCat(null)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors min-h-[34px] ${
                    activeCat === null
                      ? 'bg-[var(--netra-primary)] text-[var(--netra-on-primary)]'
                      : 'border border-[var(--netra-border)] bg-[var(--netra-surface)] text-[var(--netra-on-surface)] hover:bg-[var(--netra-surface-variant)]'
                  }`}
                >
                  All
                </button>
                {usedCats.map((c) => {
                  const selected = activeCat === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setActiveCat(selected ? null : c.id)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors min-h-[34px] ${
                        selected
                          ? 'bg-[var(--netra-primary)] text-[var(--netra-on-primary)]'
                          : 'border border-[var(--netra-border)] bg-[var(--netra-surface)] text-[var(--netra-on-surface)] hover:bg-[var(--netra-surface-variant)]'
                      }`}
                    >
                      {c.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Festival Banner on Current unfiltered view */}
            {section === 'current' && !searching && activeCat === null && <FestivalBannerCard />}

            {/* Category heading */}
            {!searching && activeCat !== null && (
              <p className="text-sm text-[var(--netra-on-surface-muted)]">
                {APP_CATEGORIES.find((c) => c.id === activeCat)?.label}:{' '}
                {filteredRows.length + filteredUpcoming.length}{' '}
                {filteredRows.length + filteredUpcoming.length === 1 ? 'app' : 'apps'}.
              </p>
            )}

            {/* Loading / Empty / Lists */}
            {loading && !rows ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div
                    key={n}
                    className="h-32 rounded-2xl bg-[var(--netra-surface)] border border-[var(--netra-border)] animate-pulse"
                  />
                ))}
              </div>
            ) : section === 'current' ? (
              filteredRows.length === 0 ? (
                <p className="text-sm text-[var(--netra-on-surface-muted)] py-4">
                  {searching
                    ? `No app matches "${query.trim()}".`
                    : 'No apps found in this category.'}
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredRows.map((row) => (
                    <StoreBrowseRow
                      key={row.app.id}
                      row={row}
                      onDetails={() => openDetails(row.app.id)}
                      onRequestInstall={(r) => setInstallCandidate(r)}
                    />
                  ))}
                </div>
              )
            ) : filteredUpcoming.length === 0 ? (
              <p className="text-sm text-[var(--netra-on-surface-muted)] py-4">
                {searching
                  ? `No app matches "${query.trim()}".`
                  : 'No planned apps are listed right now.'}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredUpcoming.map((up) => (
                  <UpcomingCard key={up.id} app={up} pendingRoadmap={pending} />
                ))}
              </div>
            )}

            {/* Community links on Current unfiltered view */}
            {section === 'current' && !searching && activeCat === null && (
              <div className="pt-2">
                <CommunityLinksBlock appId="netra-eco" boxed />
              </div>
            )}
          </div>
        )}
      </main>

      {/* Social logo footer */}
      <footer className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-3 pb-6 mt-auto border-t border-[var(--netra-border)]/70">
        <SocialLogoRow counts={todayCounts} />
      </footer>

      <OfflineIndicator />

      {/* Pre-install Permission & Safety Check Modal */}
      <InstallPermissionModal
        row={installCandidate}
        onClose={() => setInstallCandidate(null)}
        onConfirmDownload={handleConfirmDownload}
        onReportApp={(prefill) => handleOpenReport(prefill)}
      />

      {/* Global Fake App / Hacking Tool Report Dialog */}
      <ReportFakeAppDialog
        open={reportOpen}
        prefill={reportPrefill}
        onClose={() => setReportOpen(false)}
      />
    </div>
  );
}

export default App;
