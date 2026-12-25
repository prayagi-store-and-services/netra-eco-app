import { useEffect, useState } from 'react';
import { ArrowLeft, Download, ExternalLink, Flag, Lock, ShieldCheck } from 'lucide-react';
import { ApkVerifierTool } from './ApkVerifierTool';
import { AppIcon } from './AppIcon';
import { CommunityLinksBlock } from './CommunityLinksCard';
import { LiveCountdown } from './LiveCountdown';
import type { ReportPrefill } from './ReportFakeAppDialog';
import { categoryLabel, classifyApp } from '../lib/categories';
import { normalizeVersionInput } from '../lib/installedTracker';
import {
  HumanSafetyHold,
  androidVersionLabel,
  formatSize,
  isTrustedCatalogIdentity,
  statusLabel,
  storeReleaseDate,
  storeStatus,
  usefulNotes,
  type AppRow,
  type AppStatus,
} from '../lib/models';
import { loadMediaPreviews, type PreviewMedia } from '../lib/net';
import { nextRoadmapFor, type RoadmapItem } from '../lib/roadmap';
import { getCatalogPermissionNotice, type PermissionRisk } from '../lib/security';
import { etaForUpcoming, upcomingTargetLabel, type UpcomingApp } from '../lib/upcoming';

function statusTextClass(status: AppStatus): string {
  if (status === 'UpdateAvailable') return 'text-[#b45309] dark:text-[#ffb74d]';
  if (status === 'UpToDate') return 'text-[#01875f] dark:text-[#6ee7b7]';
  return 'text-[var(--netra-on-surface-muted)]';
}

function permRiskColor(risk: PermissionRisk): string {
  if (risk === 'high') return 'text-[#b3261e] dark:text-[#f2b8b5]';
  if (risk === 'sensitive') return 'text-[#a15c00] dark:text-[#ffb74d]';
  return 'text-[var(--netra-on-surface-muted)]';
}

function permRiskLabel(risk: PermissionRisk): string {
  if (risk === 'high') return 'High impact';
  if (risk === 'sensitive') return 'Sensitive';
  return 'Standard';
}

interface StoreBrowseRowProps {
  row: AppRow;
  onDetails: () => void;
  onRequestInstall: (row: AppRow) => void;
}

export function StoreBrowseRow({ row, onDetails, onRequestInstall }: StoreBrowseRowProps) {
  if (
    HumanSafetyHold.matches(row.app.repo, row.app.packageName) &&
    !HumanSafetyHold.allowed(row.latest)
  ) {
    return null;
  }

  const status = storeStatus(row);
  const trusted = isTrustedCatalogIdentity(row.app.id, row.app.repo, row.app.packageName);
  const primaryLabel =
    status === 'UpdateAvailable'
      ? 'Update'
      : status === 'UpToDate'
      ? 'Up to date'
      : row.latest
      ? 'Install'
      : 'Details';

  return (
    <article className="rounded-2xl bg-[var(--netra-surface)] border border-[var(--netra-border)] p-4 flex flex-col justify-between gap-3 transition-shadow hover:shadow-md">
      <div className="flex items-start gap-3.5">
        <button
          type="button"
          onClick={onDetails}
          className="shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--netra-primary)] rounded-2xl"
          aria-label={`Open ${row.app.name} details`}
        >
          <AppIcon app={row.app} size={56} />
        </button>

        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={onDetails}
            className="text-left w-full group cursor-pointer focus-visible:outline-none"
          >
            <h3 className="font-semibold text-[15px] text-[var(--netra-on-surface)] group-hover:text-[var(--netra-primary)] transition-colors truncate">
              {row.app.name}
            </h3>
            {row.app.type && (
              <p className="text-xs text-[var(--netra-on-surface-muted)] line-clamp-1 mt-0.5">
                {row.app.type}
              </p>
            )}
          </button>
          <p className="text-xs text-[var(--netra-on-surface-muted)] mt-1 tabular-nums">
            {row.latest
              ? `${row.latest.versionName} · ${formatSize(row.latest.size)}`
              : 'Release info unavailable'}
          </p>
          <p className={`text-[11px] font-medium mt-0.5 tabular-nums flex items-center gap-1 ${statusTextClass(status)}`}>
            {trusted ? (
              <ShieldCheck className="w-3.5 h-3.5 text-[#01875f] dark:text-[#6ee7b7] shrink-0" aria-hidden="true" />
            ) : null}
            <span className="truncate">
              {row.deviceStateKnown && row.installed
                ? `${statusLabel(status)} · Installed ${row.installed.versionName}`
                : trusted
                ? 'Verified · Unknown on web'
                : 'Unverified publisher'}
            </span>
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--netra-border)]/70">
        <button
          type="button"
          onClick={onDetails}
          className="text-xs font-semibold text-[var(--netra-on-surface-muted)] hover:text-[var(--netra-primary)] cursor-pointer whitespace-nowrap"
        >
          App details &amp; permissions
        </button>

        {row.latest ? (
          <button
            type="button"
            onClick={() => onRequestInstall(row)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--netra-primary)] text-[var(--netra-on-primary)] text-xs font-semibold hover:opacity-95 transition-opacity cursor-pointer whitespace-nowrap min-h-[36px]"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{primaryLabel}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onDetails}
            className="px-3.5 py-2 rounded-lg border border-[var(--netra-border)] text-xs font-semibold text-[var(--netra-primary)] hover:bg-[var(--netra-surface-variant)] cursor-pointer whitespace-nowrap min-h-[36px]"
          >
            Details
          </button>
        )}
      </div>
    </article>
  );
}

interface UpcomingCardProps {
  app: UpcomingApp;
  pendingRoadmap: RoadmapItem[] | null;
}

export function UpcomingCard({ app, pendingRoadmap }: UpcomingCardProps) {
  const eta = etaForUpcoming(app, pendingRoadmap);

  return (
    <article className="rounded-2xl bg-[var(--netra-surface)] border border-[var(--netra-border)] p-4 flex flex-col gap-2.5">
      <div>
        <h3 className="text-[16px] font-semibold text-[var(--netra-on-surface)]">{app.name}</h3>
        {app.type && (
          <p className="text-xs font-medium text-[var(--netra-primary)] mt-0.5">{app.type}</p>
        )}
      </div>
      {app.summary && (
        <p className="text-sm text-[var(--netra-on-surface)] leading-relaxed">{app.summary}</p>
      )}
      {app.features.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-[var(--netra-on-surface)] mb-1">
            Planned features (planned, may change):
          </p>
          <ul className="space-y-1 text-[13px] text-[var(--netra-on-surface-muted)]">
            {app.features.map((f, i) => (
              <li key={i} className="leading-snug">
                - {f}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="mt-auto rounded-xl bg-[var(--netra-surface-variant)] p-3 space-y-0.5">
        <p className="text-xs font-bold text-[var(--netra-on-surface)]">Coming soon</p>
        {eta !== null ? (
          <>
            <p className="text-xs text-[var(--netra-on-surface)] tabular-nums">
              {upcomingTargetLabel(eta)}
            </p>
            <LiveCountdown etaMillis={eta} />
            <p className="text-[11px] text-[var(--netra-on-surface-muted)]">
              Approximate, it may arrive a little earlier or later.
            </p>
          </>
        ) : (
          <>
            <p className="text-sm font-medium text-[var(--netra-on-surface)]">Unavailable</p>
            <p className="text-[11px] text-[var(--netra-on-surface-muted)]">
              {pendingRoadmap === null
                ? 'The roadmap could not be read.'
                : 'No release time is set yet.'}
            </p>
          </>
        )}
      </div>
    </article>
  );
}

interface AppDetailViewProps {
  row: AppRow;
  pendingRoadmap: RoadmapItem[] | null;
  onBack: () => void;
  onSetTrackedVersion: (appId: string, versionName: string | null, versionCode?: number) => void;
  onRequestInstall: (row: AppRow) => void;
  onReport: (prefill: ReportPrefill) => void;
}

export function AppDetailView({
  row,
  pendingRoadmap,
  onBack,
  onSetTrackedVersion,
  onRequestInstall,
  onReport,
}: AppDetailViewProps) {
  const [media, setMedia] = useState<PreviewMedia | null>(null);
  const [copiedSha, setCopiedSha] = useState(false);
  const [versionInput, setVersionInput] = useState(row.installed?.versionName ?? '');
  const [versionError, setVersionError] = useState<string | null>(null);
  const [showVerifier, setShowVerifier] = useState(false);

  useEffect(() => {
    setVersionInput(row.installed?.versionName ?? '');
    setVersionError(null);
  }, [row.app.id, row.installed?.versionName]);

  useEffect(() => {
    let active = true;
    loadMediaPreviews().then((all) => {
      if (active) setMedia(all[row.app.id] ?? null);
    });
    return () => {
      active = false;
    };
  }, [row.app.id]);

  const categories = classifyApp(
    row.app.name,
    row.app.type,
    row.app.summary,
    row.app.categories
  ).map(categoryLabel);

  const status = storeStatus(row);
  const notes = usefulNotes(row.latest?.notes ?? '');
  const nextPlan = pendingRoadmap ? nextRoadmapFor(pendingRoadmap, row.app.id) : null;
  const minAndroid =
    androidVersionLabel(row.latest?.minSdk ?? null) ||
    (row.app.minAndroid ? `Android ${row.app.minAndroid}` : null);
  const isHub = HumanSafetyHold.matches(row.app.repo, row.app.packageName);
  const trusted = isTrustedCatalogIdentity(row.app.id, row.app.repo, row.app.packageName);
  const permissionNotice = getCatalogPermissionNotice(row.app);

  const copySha = async () => {
    if (!row.latest?.sha256) return;
    try {
      await navigator.clipboard.writeText(row.latest.sha256);
      setCopiedSha(true);
      window.setTimeout(() => setCopiedSha(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleSaveVersion = () => {
    const normalized = normalizeVersionInput(versionInput);
    if (!normalized) {
      setVersionError('Enter a valid dotted version like 1.3.4.');
      return;
    }
    setVersionError(null);
    const code =
      row.latest && normalized === row.latest.versionName ? row.latest.versionCode : 0;
    onSetTrackedVersion(row.app.id, normalized, code);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[var(--netra-border)] bg-[var(--netra-surface)] text-sm font-medium text-[var(--netra-primary)] hover:bg-[var(--netra-surface-variant)] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to all apps</span>
        </button>
      </div>

      <h2 className="text-xl font-bold text-[var(--netra-on-surface)]">App update page</h2>

      <article className="rounded-2xl bg-[var(--netra-surface)] border border-[var(--netra-border)] p-5 sm:p-6 space-y-5 shadow-sm">
        <div className="flex items-start gap-4 flex-wrap sm:flex-nowrap">
          <AppIcon app={row.app} size={60} />
          <div className="min-w-0 flex-1">
            <h3 className="text-xl font-bold text-[var(--netra-on-surface)]">{row.app.name}</h3>
            {row.app.type && (
              <p className="text-sm font-medium text-[var(--netra-primary)]">{row.app.type}</p>
            )}
            <p className="text-xs text-[var(--netra-on-surface-muted)] mt-1">
              {categories.join(' · ')}
            </p>
          </div>
          <span
            className={`text-xs font-semibold px-3 py-1.5 rounded-full bg-[var(--netra-surface-variant)] whitespace-nowrap ${
              row.deviceStateKnown ? statusTextClass(status) : 'text-[var(--netra-on-surface)]'
            }`}
          >
            {row.deviceStateKnown
              ? statusLabel(status)
              : row.latest
              ? 'Published'
              : 'Unavailable'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 py-3 border-y border-[var(--netra-border)]">
          <div>
            <p className="text-[11px] text-[var(--netra-on-surface-muted)]">Installed (local note)</p>
            <p className="text-sm font-semibold tabular-nums">
              {row.deviceStateKnown && row.installed ? row.installed.versionName : 'Unknown'}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[var(--netra-on-surface-muted)]">Latest</p>
            <p className="text-sm font-semibold tabular-nums">
              {row.latest?.versionName ?? 'Unavailable'}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[var(--netra-on-surface-muted)]">APK size</p>
            <p className="text-sm font-semibold tabular-nums">
              {row.latest ? formatSize(row.latest.size) : 'Unavailable'}
            </p>
          </div>
        </div>

        {/* Optional local installed-version tracker */}
        <section className="rounded-xl bg-[var(--netra-surface-variant)]/60 p-3.5 space-y-2.5">
          <div>
            <h4 className="text-xs font-bold text-[var(--netra-on-surface)]">
              Track your phone&apos;s installed version (optional)
            </h4>
            <p className="text-[11px] text-[var(--netra-on-surface-muted)]">
              Saved only in this browser so the Updates tab can flag newer releases. Leave empty to
              keep status Unknown.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={versionInput}
              onChange={(e) => setVersionInput(e.target.value)}
              placeholder="e.g. 1.3.2"
              aria-label="Installed version on your phone"
              className="w-36 rounded-lg border border-[var(--netra-border)] bg-[var(--netra-surface)] px-3 py-1.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[var(--netra-primary)]"
            />
            <button
              type="button"
              onClick={handleSaveVersion}
              className="px-3.5 py-1.5 rounded-full bg-[var(--netra-primary)] text-[var(--netra-on-primary)] text-xs font-semibold cursor-pointer"
            >
              Save
            </button>
            {row.latest && (
              <button
                type="button"
                onClick={() =>
                  onSetTrackedVersion(row.app.id, row.latest!.versionName, row.latest!.versionCode)
                }
                className="px-3 py-1.5 rounded-full border border-[var(--netra-border)] bg-[var(--netra-surface)] text-xs font-semibold text-[var(--netra-primary)] cursor-pointer"
              >
                Mark {row.latest.versionName} installed
              </button>
            )}
            {row.installed && (
              <button
                type="button"
                onClick={() => onSetTrackedVersion(row.app.id, null)}
                className="px-3 py-1.5 text-xs font-medium text-[var(--netra-error)] hover:underline cursor-pointer"
              >
                Clear to Unknown
              </button>
            )}
          </div>
          {versionError && <p className="text-xs text-[var(--netra-error)]">{versionError}</p>}
        </section>

        {(minAndroid || row.latest?.publishedAtMillis) && (
          <p className="text-xs text-[var(--netra-on-surface-muted)] tabular-nums">
            {[
              minAndroid ? `Requires ${minAndroid} or newer` : null,
              row.latest?.publishedAtMillis
                ? `Published ${storeReleaseDate(row.latest.publishedAtMillis)}`
                : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        )}

        {isHub && (
          <p className="text-xs text-[var(--netra-on-surface-muted)] flex items-start gap-2">
            <ShieldCheck
              className="w-4 h-4 shrink-0 mt-0.5 text-[var(--netra-primary)]"
              aria-hidden="true"
            />
            <span>{HumanSafetyHold.MESSAGE}</span>
          </p>
        )}

        {row.latest ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onRequestInstall(row)}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[var(--netra-primary)] text-[var(--netra-on-primary)] text-sm font-semibold hover:opacity-95 transition-opacity cursor-pointer"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Install APK ({row.latest.versionName})</span>
              </button>
              <button
                type="button"
                onClick={() => setShowVerifier((v) => !v)}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-[var(--netra-border)] text-sm font-semibold text-[var(--netra-primary)] hover:bg-[var(--netra-surface-variant)] transition-colors cursor-pointer"
              >
                <span>{showVerifier ? 'Hide verifier' : 'Verify downloaded APK'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onReport({
                    reportType: !trusted ? 'Fake or clone app' : 'Suspicious permission / behavior',
                    appName: row.app.name,
                    packageOrUrl: row.app.packageName,
                    sha256: row.latest?.sha256 ?? '',
                  })
                }
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-3 rounded-xl text-xs font-semibold text-[var(--netra-on-surface-muted)] hover:text-[#b3261e] dark:hover:text-[#f2b8b5] hover:bg-[var(--netra-surface-variant)] transition-colors cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Report app</span>
              </button>
            </div>
            <div className="text-xs text-[var(--netra-on-surface-muted)] flex flex-wrap items-center gap-2">
              <span className="font-mono break-all">SHA-256: {row.latest.sha256}</span>
              <button
                type="button"
                onClick={copySha}
                className="text-[var(--netra-primary)] font-semibold hover:underline cursor-pointer"
              >
                {copiedSha ? 'Copied' : 'Copy checksum'}
              </button>
            </div>
            {showVerifier && (
              <div className="rounded-xl border border-[var(--netra-border)] p-4">
                <ApkVerifierTool
                  initialExpectedSha={row.latest.sha256}
                  initialExpectedSize={row.latest.size}
                  initialAppName={`${row.app.name} ${row.latest.versionName}`}
                />
              </div>
            )}
            <p className="text-xs text-[var(--netra-on-surface-muted)]">
              Browser cannot install Android packages directly. Download the APK, optionally verify
              its SHA-256 checksum above, and Android will confirm before installing.
            </p>
          </div>
        ) : (
          <p className="text-sm text-[var(--netra-error)]">
            Latest release metadata could not be verified right now. Check your connection and try
            again.
          </p>
        )}

        <section className="space-y-1.5">
          <h4 className="text-base font-semibold">About this app</h4>
          <p className="text-sm text-[var(--netra-on-surface)] leading-relaxed">
            {row.app.summary}
          </p>
        </section>

        {notes && (
          <section className="rounded-xl bg-[var(--netra-surface-variant)]/70 p-3.5 space-y-1">
            <h4 className="text-sm font-bold">
              What&apos;s new in {row.latest?.versionName ?? ''}
            </h4>
            <p className="text-[13px] text-[var(--netra-on-surface)] whitespace-pre-line leading-relaxed">
              {notes.slice(0, 600)}
            </p>
          </section>
        )}

        <section className="space-y-2.5">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-[var(--netra-primary)] shrink-0" aria-hidden="true" />
            <h4 className="text-base font-semibold">Permissions before you install</h4>
          </div>
          <p className="text-xs text-[var(--netra-on-surface-muted)] leading-relaxed">
            {permissionNotice.sourceLabel}
          </p>
          <div className="divide-y divide-[var(--netra-border)] border border-[var(--netra-border)] rounded-xl overflow-hidden">
            {permissionNotice.permissions.map((perm) => (
              <div key={perm.id} className="p-3 space-y-0.5 bg-[var(--netra-surface)]">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--netra-on-surface)]">
                    {perm.label}
                  </span>
                  <span className={`text-[11px] font-semibold whitespace-nowrap ${permRiskColor(perm.risk)}`}>
                    {permRiskLabel(perm.risk)}
                  </span>
                </div>
                <p className="text-xs text-[var(--netra-on-surface)] leading-relaxed">
                  {perm.whatItDoes}
                </p>
                {perm.whyNeeded && (
                  <p className="text-[11px] text-[var(--netra-on-surface-muted)]">
                    Why this app uses it: {perm.whyNeeded}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-1.5">
          <h4 className="text-base font-semibold">Data safety</h4>
          <p className="text-xs text-[var(--netra-on-surface-muted)] leading-relaxed">
            Read this app&apos;s privacy policy and permission disclosures. No blanket
            data-collection claim is made.
          </p>
          {row.app.privacyUrl && (
            <a
              href={row.app.privacyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--netra-primary)] hover:underline"
            >
              <span>Privacy policy</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          )}
        </section>

        <section className="space-y-1">
          <h4 className="text-base font-semibold">Ratings &amp; reviews</h4>
          <p className="text-xs text-[var(--netra-on-surface-muted)]">
            No verified ratings available. Reviews are not collected here yet.
          </p>
        </section>

        <section className="rounded-xl bg-[var(--netra-surface-variant)] p-3.5 space-y-1">
          <h4 className="text-sm font-bold">Next planned release</h4>
          {nextPlan && nextPlan.etaMillis !== null ? (
            <>
              <p className="text-xs text-[var(--netra-on-surface)]">{nextPlan.title}</p>
              <LiveCountdown etaMillis={nextPlan.etaMillis} withApprox />
              <p className="text-[11px] text-[var(--netra-on-surface-muted)]">
                Approximate, it may arrive a little earlier or later.
              </p>
            </>
          ) : (
            <>
              <p className="text-sm font-medium">Unavailable</p>
              <p className="text-[11px] text-[var(--netra-on-surface-muted)]">
                {pendingRoadmap === null
                  ? 'The roadmap could not be read.'
                  : 'No planned release with an ETA is set for this app.'}
              </p>
            </>
          )}
        </section>

        <CommunityLinksBlock appId={row.app.id} />

        {media && media.shots.length > 0 && (
          <section className="space-y-2">
            <h4 className="text-sm font-bold">Screenshots</h4>
            <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
              {media.shots.map((shot) => (
                <img
                  key={shot.url}
                  src={shot.url}
                  alt={shot.label || 'App screenshot'}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="h-[220px] w-auto rounded-xl bg-black shrink-0 object-contain"
                />
              ))}
            </div>
            <p className="text-[11px] text-[var(--netra-on-surface-muted)]">
              Real screenshots from the app. Screenshot-only preview; no in-app video player.
            </p>
          </section>
        )}
      </article>
    </div>
  );
}
