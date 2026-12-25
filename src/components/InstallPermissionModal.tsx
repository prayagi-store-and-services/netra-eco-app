import { useEffect } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Flag,
  Lock,
  ShieldCheck,
  X,
} from 'lucide-react';
import { AppIcon } from './AppIcon';
import {
  HumanSafetyHold,
  formatSize,
  isTrustedCatalogIdentity,
  isValidSha256,
  type AppRow,
} from '../lib/models';
import { getCatalogPermissionNotice, type PermissionRisk } from '../lib/security';

interface InstallPermissionModalProps {
  row: AppRow | null;
  onClose: () => void;
  onConfirmDownload: (row: AppRow) => void;
  onReportApp: (prefill: {
    reportType: 'Fake or clone app' | 'Suspicious permission / behavior' | 'Broken checksum or download';
    appName: string;
    packageOrUrl: string;
    sha256: string;
  }) => void;
}

function riskLabel(risk: PermissionRisk): string {
  if (risk === 'high') return 'High impact';
  if (risk === 'sensitive') return 'Sensitive';
  return 'Standard';
}

function riskTextClass(risk: PermissionRisk): string {
  if (risk === 'high') return 'text-[#b3261e] dark:text-[#f2b8b5]';
  if (risk === 'sensitive') return 'text-[#a15c00] dark:text-[#ffb74d]';
  return 'text-[var(--netra-on-surface-muted)]';
}

export function InstallPermissionModal({
  row,
  onClose,
  onConfirmDownload,
  onReportApp,
}: InstallPermissionModalProps) {
  useEffect(() => {
    if (!row) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [row, onClose]);

  if (!row || !row.latest) return null;

  const release = row.latest;
  const { sourceLabel, permissions } = getCatalogPermissionNotice(row.app);
  const trustedIdentity = isTrustedCatalogIdentity(row.app.id, row.app.repo, row.app.packageName);
  const validSha = isValidSha256(release.sha256);
  const isHub = HumanSafetyHold.matches(row.app.repo, row.app.packageName);
  const safetyBlocked = isHub && !HumanSafetyHold.allowed(release);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-perm-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-2xl bg-[var(--netra-surface)] text-[var(--netra-on-surface)] border border-[var(--netra-border)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-[var(--netra-border)] flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <AppIcon app={row.app} size={44} />
            <div className="min-w-0">
              <h2 id="install-perm-title" className="text-base font-bold leading-tight">
                Permissions &amp; safety check before download
              </h2>
              <p className="text-xs text-[var(--netra-on-surface-muted)] mt-0.5 truncate tabular-nums">
                {row.app.name} {release.versionName} · {formatSize(release.size)} APK
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close permission check"
            className="p-1.5 rounded-lg text-[var(--netra-on-surface-muted)] hover:bg-[var(--netra-surface-variant)] hover:text-[var(--netra-on-surface)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Play Protect style verification summary */}
          <div
            className={`rounded-xl border p-3.5 flex items-start gap-3 ${
              safetyBlocked || !trustedIdentity
                ? 'border-[#b3261e]/40 bg-[#fce8e6] dark:bg-[#3a1616]'
                : 'border-[#01875f]/25 bg-[#e6f4ee] dark:bg-[#0f2920]'
            }`}
          >
            {safetyBlocked || !trustedIdentity ? (
              <AlertTriangle
                className="w-5 h-5 shrink-0 mt-0.5 text-[#b3261e] dark:text-[#f2b8b5]"
                aria-hidden="true"
              />
            ) : (
              <ShieldCheck
                className="w-5 h-5 shrink-0 mt-0.5 text-[#01875f] dark:text-[#6ee7b7]"
                aria-hidden="true"
              />
            )}
            <div className="space-y-1 text-xs leading-relaxed">
              <p className="font-bold text-[var(--netra-on-surface)]">
                {safetyBlocked
                  ? 'Install paused by Human Safety Hold'
                  : !trustedIdentity
                  ? 'Warning: unverified publisher identity'
                  : 'Official publisher & checksum check passed'}
              </p>
              <p className="text-[var(--netra-on-surface-muted)]">
                Package: <span className="font-mono text-[var(--netra-on-surface)]">{row.app.packageName}</span>
                {row.app.repo ? (
                  <>
                    {' '}
                    · Publisher: <span className="font-mono text-[var(--netra-on-surface)]">{row.app.repo}</span>
                  </>
                ) : null}
              </p>
              <p className="text-[var(--netra-on-surface-muted)] flex items-center gap-1.5">
                {validSha ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#01875f] dark:text-[#6ee7b7] shrink-0" aria-hidden="true" />
                    <span>SHA-256 published ({release.sha256.slice(0, 12)}…)</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-3.5 h-3.5 text-[#b45309] dark:text-[#ffb74d] shrink-0" aria-hidden="true" />
                    <span>SHA-256 checksum unavailable — verify carefully before installing.</span>
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Permissions list with plain-language explanations */}
          <section className="space-y-2.5">
            <div>
              <h3 className="text-sm font-bold text-[var(--netra-on-surface)] flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[var(--netra-primary)]" aria-hidden="true" />
                <span>Permissions this app may ask for</span>
              </h3>
              <p className="text-[11px] text-[var(--netra-on-surface-muted)] mt-0.5 leading-relaxed">
                {sourceLabel}
              </p>
            </div>

            <div className="divide-y divide-[var(--netra-border)] border border-[var(--netra-border)] rounded-xl overflow-hidden">
              {permissions.map((perm) => (
                <div key={perm.id} className="p-3 space-y-1 bg-[var(--netra-surface)]">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold text-[var(--netra-on-surface)]">
                      {perm.label}
                    </span>
                    <span className={`text-[11px] font-semibold whitespace-nowrap ${riskTextClass(perm.risk)}`}>
                      {riskLabel(perm.risk)}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--netra-on-surface)] leading-relaxed">
                    {perm.whatItDoes}
                  </p>
                  {perm.whyNeeded && (
                    <p className="text-[11px] text-[var(--netra-on-surface-muted)] leading-relaxed">
                      Why this app uses it: {perm.whyNeeded}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>

          <p className="text-[11px] text-[var(--netra-on-surface-muted)] leading-relaxed">
            Android will ask for your approval during installation and when you first use any
            sensitive feature (you can deny optional permissions anytime in Android Settings → Apps).
            After downloading, you can drop the APK in the <strong>Protect</strong> tab to inspect
            its exact <span className="font-mono">AndroidManifest.xml</span> permissions and SHA-256
            hash.
          </p>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 border-t border-[var(--netra-border)] flex flex-wrap items-center justify-between gap-2 bg-[var(--netra-surface)]">
          <button
            type="button"
            onClick={() => {
              onClose();
              onReportApp({
                reportType: !trustedIdentity
                  ? 'Fake or clone app'
                  : 'Suspicious permission / behavior',
                appName: row.app.name,
                packageOrUrl: `${row.app.packageName} (${release.apkUrl})`,
                sha256: release.sha256,
              });
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--netra-on-surface-muted)] hover:text-[#b3261e] dark:hover:text-[#f2b8b5] cursor-pointer whitespace-nowrap"
          >
            <Flag className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Report suspicious app</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-[var(--netra-on-surface)] hover:bg-[var(--netra-surface-variant)] cursor-pointer whitespace-nowrap min-h-[40px]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={safetyBlocked}
              onClick={() => onConfirmDownload(row)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--netra-primary)] text-[var(--netra-on-primary)] text-xs font-semibold hover:opacity-95 transition-opacity cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap min-h-[40px]"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{safetyBlocked ? 'Paused' : 'I understand — Download APK'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
