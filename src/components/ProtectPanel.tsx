import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileSearch,
  Flag,
  Info,
  Search,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Upload,
} from 'lucide-react';
import type { ReportPrefill } from './ReportFakeAppDialog';
import { formatSize, isValidSha256, type AppRow } from '../lib/models';
import {
  RISK_SIGNATURES,
  analyzeCatalogSecurity,
  checkTargetRisk,
  inspectApkFile,
  type ApkInspectionResult,
  type PermissionRisk,
} from '../lib/security';

interface ProtectPanelProps {
  rows: AppRow[];
  onReport: (prefill?: ReportPrefill) => void;
  onOpenDetails: (appId: string) => void;
}

const SAMPLE_CHECKS = [
  'com.chelpus.lackypatch',
  'com.offsec.nethunter',
  'com.termux',
  'Netra Eco Update MOD APK',
];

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

export function ProtectPanel({ rows, onReport, onOpenDetails }: ProtectPanelProps) {
  const [targetQuery, setTargetQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [expectedSha, setExpectedSha] = useState('');
  const [selectedPresetId, setSelectedPresetId] = useState('');
  const [inspectBusy, setInspectBusy] = useState(false);
  const [inspectError, setInspectError] = useState<string | null>(null);
  const [apkResult, setApkResult] = useState<ApkInspectionResult | null>(null);

  const catalogAudit = useMemo(() => analyzeCatalogSecurity(rows), [rows]);
  const verifiedCount = catalogAudit.filter((c) => c.status === 'verified').length;
  const warningCount = catalogAudit.filter((c) => c.status === 'warning').length;
  const holdCount = catalogAudit.filter((c) => c.status === 'hold').length;

  const checkResult = useMemo(
    () => (submittedQuery.trim() ? checkTargetRisk(submittedQuery, rows) : null),
    [submittedQuery, rows]
  );

  const verifiableRows = rows.filter((r) => r.latest && isValidSha256(r.latest.sha256));

  const runCheck = (value?: string) => {
    const q = (value ?? targetQuery).trim();
    if (value !== undefined) setTargetQuery(value);
    setSubmittedQuery(q);
  };

  const handleInspectApk = async (file: File | undefined) => {
    if (!file) return;
    setInspectError(null);
    setInspectBusy(true);
    setApkResult(null);
    try {
      const preset = verifiableRows.find((r) => r.app.id === selectedPresetId);
      const res = await inspectApkFile(
        file,
        rows,
        expectedSha || preset?.latest?.sha256,
        preset?.latest?.size
      );
      setApkResult(res);
    } catch (err) {
      setInspectError(err instanceof Error ? err.message : 'Failed to inspect APK file.');
    } finally {
      setInspectBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Play Protect Hero Header */}
      <section className="rounded-2xl bg-[var(--netra-surface)] border border-[var(--netra-border)] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-start gap-4 min-w-0">
          <div className="w-12 h-12 rounded-2xl bg-[#e6f4ee] dark:bg-[#0f2920] flex items-center justify-center shrink-0">
            {warningCount > 0 || holdCount > 0 ? (
              <ShieldAlert className="w-6 h-6 text-[#b45309] dark:text-[#ffb74d]" aria-hidden="true" />
            ) : (
              <ShieldCheck className="w-6 h-6 text-[#01875f] dark:text-[#6ee7b7]" aria-hidden="true" />
            )}
          </div>
          <div className="space-y-1 min-w-0">
            <h2 className="text-xl font-bold text-[var(--netra-on-surface)]">
              Netra Protect
            </h2>
            <p className="text-sm text-[var(--netra-on-surface)] tabular-nums">
              {rows.length === 0
                ? 'Loading official catalog integrity checks...'
                : warningCount === 0 && holdCount === 0
                ? `${verifiedCount} of ${rows.length} catalog apps verified with official publisher checks`
                : `${verifiedCount} verified · ${warningCount} warning${warningCount === 1 ? '' : 's'} · ${holdCount} paused by safety hold`}
            </p>
            <p className="text-xs text-[var(--netra-on-surface-muted)] leading-relaxed max-w-2xl">
              Check package names, suspicious links, or APK files locally before installing. For
              privacy and security, web browsers cannot automatically scan apps already installed
              on your phone—use the phone checklist below for full device scanning.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onReport({ reportType: 'Fake or clone app' })}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#b3261e] text-white text-xs font-semibold hover:opacity-95 transition-opacity cursor-pointer whitespace-nowrap shrink-0 min-h-[42px]"
        >
          <Flag className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Report fake app</span>
        </button>
      </section>

      {/* Hacking Tool & Fake App Checker */}
      <section className="rounded-2xl bg-[var(--netra-surface)] border border-[var(--netra-border)] p-5 space-y-4">
        <div className="space-y-1">
          <h3 className="text-base font-bold text-[var(--netra-on-surface)]">
            Check an app, link, or hacking tool
          </h3>
          <p className="text-xs text-[var(--netra-on-surface-muted)] leading-relaxed">
            Paste a package ID (like <span className="font-mono">com.example.app</span>), an app
            name, or a download URL to check against known hacking tools, spyware, patchers, scam
            APK lures, and official Netra records ({RISK_SIGNATURES.length} risk families loaded locally).
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runCheck();
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[var(--netra-on-surface-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={targetQuery}
              onChange={(e) => setTargetQuery(e.target.value)}
              placeholder="Paste app name, package ID, or download link..."
              aria-label="App name, package ID, or link to check"
              className="w-full rounded-xl border border-[var(--netra-border)] bg-[var(--netra-bg)] pl-10 pr-4 py-2.5 text-sm text-[var(--netra-on-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--netra-primary)]"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[var(--netra-primary)] text-[var(--netra-on-primary)] text-sm font-semibold hover:opacity-95 transition-opacity cursor-pointer whitespace-nowrap min-h-[44px]"
          >
            Check safety
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--netra-on-surface-muted)]">
          <span>Try example:</span>
          {SAMPLE_CHECKS.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => runCheck(sample)}
              className="font-mono text-[11px] text-[var(--netra-primary)] hover:underline cursor-pointer"
            >
              {sample}
            </button>
          ))}
        </div>

        {checkResult && (
          <div
            className={`rounded-xl border p-4 space-y-3 ${
              checkResult.verdict === 'high-risk' || checkResult.verdict === 'impersonation'
                ? 'border-[#b3261e]/40 bg-[#fce8e6]/80 dark:bg-[#3a1616]/80'
                : checkResult.verdict === 'caution'
                ? 'border-[#b45309]/40 bg-[#fef3c7]/80 dark:bg-[#3a2810]/80'
                : checkResult.verdict === 'verified-official'
                ? 'border-[#01875f]/35 bg-[#e6f4ee] dark:bg-[#0f2920]'
                : 'border-[var(--netra-border)] bg-[var(--netra-surface-variant)]/40'
            }`}
          >
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className="flex items-start gap-2.5 min-w-0">
                {checkResult.verdict === 'verified-official' ? (
                  <CheckCircle2 className="w-5 h-5 text-[#01875f] dark:text-[#6ee7b7] shrink-0 mt-0.5" aria-hidden="true" />
                ) : checkResult.verdict === 'high-risk' || checkResult.verdict === 'impersonation' ? (
                  <ShieldAlert className="w-5 h-5 text-[#b3261e] dark:text-[#f2b8b5] shrink-0 mt-0.5" aria-hidden="true" />
                ) : checkResult.verdict === 'caution' ? (
                  <AlertTriangle className="w-5 h-5 text-[#b45309] dark:text-[#ffb74d] shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <Info className="w-5 h-5 text-[var(--netra-on-surface-muted)] shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <div className="space-y-1 min-w-0">
                  <p className="text-xs font-semibold text-[var(--netra-on-surface-muted)]">
                    {checkResult.verdict === 'high-risk'
                      ? 'High Risk Alert'
                      : checkResult.verdict === 'impersonation'
                      ? 'Fake / Lookalike Alert'
                      : checkResult.verdict === 'caution'
                      ? 'Caution / Dual-Use'
                      : checkResult.verdict === 'verified-official'
                      ? 'Verified Official App'
                      : 'Not in Local Database'}
                  </p>
                  <h4 className="text-sm font-bold text-[var(--netra-on-surface)]">
                    {checkResult.headline}
                  </h4>
                  <p className="text-xs text-[var(--netra-on-surface)] leading-relaxed">
                    {checkResult.summary}
                  </p>
                </div>
              </div>

              {(checkResult.verdict === 'high-risk' ||
                checkResult.verdict === 'impersonation' ||
                checkResult.verdict === 'caution') && (
                <button
                  type="button"
                  onClick={() =>
                    onReport({
                      reportType:
                        checkResult.verdict === 'impersonation'
                          ? 'Fake or clone app'
                          : 'Hacking tool / malware',
                      appName: checkResult.query,
                      packageOrUrl: checkResult.query,
                      details: checkResult.summary,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#b3261e] text-white text-xs font-semibold hover:opacity-95 cursor-pointer whitespace-nowrap"
                >
                  <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Report this app</span>
                </button>
              )}
            </div>

            {checkResult.warnings.length > 0 && (
              <ul className="space-y-1 text-xs text-[var(--netra-on-surface)]">
                {checkResult.warnings.map((w, idx) => (
                  <li key={idx}>• {w}</li>
                ))}
              </ul>
            )}

            {checkResult.advice.length > 0 && (
              <div className="pt-2 border-t border-[var(--netra-border)]/60 space-y-1">
                <p className="text-[11px] font-bold text-[var(--netra-on-surface)]">
                  What you should do
                </p>
                <ul className="space-y-1 text-xs text-[var(--netra-on-surface-muted)]">
                  {checkResult.advice.map((a, idx) => (
                    <li key={idx}>• {a}</li>
                  ))}
                </ul>
              </div>
            )}

            {checkResult.officialMatch && (
              <button
                type="button"
                onClick={() => onOpenDetails(checkResult.officialMatch!.id)}
                className="text-xs font-semibold text-[var(--netra-primary)] hover:underline cursor-pointer"
              >
                Open official {checkResult.officialMatch.name} page
              </button>
            )}
          </div>
        )}
      </section>

      {/* Local APK Inspector (Real Manifest Permissions + SHA-256 + Signatures) */}
      <section className="rounded-2xl bg-[var(--netra-surface)] border border-[var(--netra-border)] p-5 space-y-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <FileSearch className="w-4 h-4 text-[var(--netra-primary)] shrink-0" aria-hidden="true" />
            <h3 className="text-base font-bold text-[var(--netra-on-surface)]">
              Inspect an APK file before installing
            </h3>
          </div>
          <p className="text-xs text-[var(--netra-on-surface-muted)] leading-relaxed">
            Runs 100% locally in your browser with zero uploads. Reads the APK&apos;s{' '}
            <span className="font-mono">AndroidManifest.xml</span> to explain requested
            permissions, checks for dangerous permission combinations and signature entries, and
            verifies the SHA-256 checksum.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="protect-preset"
              className="block text-xs font-medium text-[var(--netra-on-surface-muted)] mb-1"
            >
              Compare against official release (optional)
            </label>
            <select
              id="protect-preset"
              value={selectedPresetId}
              onChange={(e) => {
                const id = e.target.value;
                setSelectedPresetId(id);
                const match = verifiableRows.find((r) => r.app.id === id);
                setExpectedSha(match?.latest?.sha256 ?? '');
              }}
              className="w-full rounded-xl border border-[var(--netra-border)] bg-[var(--netra-bg)] px-3 py-2 text-sm text-[var(--netra-on-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--netra-primary)]"
            >
              <option value="">Any APK file (inspect permissions &amp; hash)</option>
              {verifiableRows.map((r) => (
                <option key={r.app.id} value={r.app.id}>
                  {r.app.name} {r.latest!.versionName} ({formatSize(r.latest!.size)})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="protect-sha"
              className="block text-xs font-medium text-[var(--netra-on-surface-muted)] mb-1"
            >
              Expected SHA-256 (optional)
            </label>
            <input
              id="protect-sha"
              type="text"
              value={expectedSha}
              onChange={(e) => setExpectedSha(e.target.value)}
              placeholder="64-character checksum"
              className="w-full rounded-xl border border-[var(--netra-border)] bg-[var(--netra-bg)] px-3 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[var(--netra-primary)]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".apk,application/vnd.android.package-archive,*/*"
            className="hidden"
            onChange={(e) => void handleInspectApk(e.target.files?.[0])}
          />
          <button
            type="button"
            disabled={inspectBusy}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--netra-border)] bg-[var(--netra-bg)] text-xs font-semibold text-[var(--netra-primary)] hover:bg-[var(--netra-surface-variant)] transition-colors cursor-pointer disabled:opacity-50 min-h-[42px]"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>{inspectBusy ? 'Inspecting APK...' : 'Select APK to inspect'}</span>
          </button>
        </div>

        {inspectError && <p className="text-xs text-[#b3261e] dark:text-[#f2b8b5]">{inspectError}</p>}

        {apkResult && (
          <div className="rounded-xl border border-[var(--netra-border)] p-4 space-y-4 bg-[var(--netra-bg)]/50">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-0.5 min-w-0">
                <p className="text-sm font-bold truncate">{apkResult.fileName}</p>
                <p className="text-xs text-[var(--netra-on-surface-muted)] font-mono break-all">
                  SHA-256: {apkResult.sha256}
                </p>
                <p className="text-xs text-[var(--netra-on-surface-muted)] tabular-nums">
                  {apkResult.fileSize.toLocaleString()} bytes ·{' '}
                  {apkResult.hasManifest ? 'Manifest found' : 'No manifest'} ·{' '}
                  {apkResult.signingFiles.length > 0
                    ? `${apkResult.signingFiles.length} signing file(s)`
                    : 'No v1 META-INF signature (may still use APK v2/v3 signing)'}
                </p>
              </div>

              {(apkResult.signatureHits.length > 0 ||
                apkResult.dangerousCombos.length > 0 ||
                apkResult.matchedRelease?.shaMatch === false) && (
                <button
                  type="button"
                  onClick={() =>
                    onReport({
                      reportType:
                        apkResult.matchedRelease?.shaMatch === false
                          ? 'Broken checksum or download'
                          : 'Hacking tool / malware',
                      appName: apkResult.fileName,
                      sha256: apkResult.sha256,
                      details: [
                        ...apkResult.dangerousCombos,
                        ...apkResult.signatureHits.map((h) => h.name),
                      ].join('\n'),
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#b3261e] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Report file</span>
                </button>
              )}
            </div>

            {apkResult.matchedRelease && (
              <div
                className={`rounded-lg p-3 text-xs font-semibold flex items-center gap-2 ${
                  apkResult.matchedRelease.shaMatch && apkResult.matchedRelease.sizeMatch
                    ? 'bg-[#e6f4ee] dark:bg-[#0f2920] text-[#01875f] dark:text-[#6ee7b7]'
                    : 'bg-[#fce8e6] dark:bg-[#3a1616] text-[#b3261e] dark:text-[#f2b8b5]'
                }`}
              >
                {apkResult.matchedRelease.shaMatch && apkResult.matchedRelease.sizeMatch ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      Checksum verified — matches {apkResult.matchedRelease.appName}{' '}
                      {apkResult.matchedRelease.versionName}.
                    </span>
                  </>
                ) : (
                  <>
                    <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      Checksum or size mismatch — do NOT install this APK.
                    </span>
                  </>
                )}
              </div>
            )}

            {apkResult.signatureHits.length > 0 && (
              <div className="rounded-lg border border-[#b3261e]/40 bg-[#fce8e6]/80 dark:bg-[#3a1616]/80 p-3 space-y-1">
                <p className="text-xs font-bold text-[#b3261e] dark:text-[#f2b8b5]">
                  Risk signature matches detected inside file name or archive entries
                </p>
                {apkResult.signatureHits.map((hit) => (
                  <p key={hit.id} className="text-xs text-[var(--netra-on-surface)]">
                    • <strong>{hit.name}</strong>: {hit.problem}
                  </p>
                ))}
              </div>
            )}

            {apkResult.dangerousCombos.length > 0 && (
              <div className="rounded-lg border border-[#b3261e]/40 bg-[#fce8e6]/80 dark:bg-[#3a1616]/80 p-3 space-y-1">
                <p className="text-xs font-bold text-[#b3261e] dark:text-[#f2b8b5]">
                  High-risk permission combinations found
                </p>
                {apkResult.dangerousCombos.map((combo, idx) => (
                  <p key={idx} className="text-xs text-[var(--netra-on-surface)]">
                    • {combo}
                  </p>
                ))}
              </div>
            )}

            {apkResult.permissions.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs font-bold tabular-nums">
                  Permissions declared in APK ({apkResult.permissions.length})
                </p>
                <div className="divide-y divide-[var(--netra-border)] border border-[var(--netra-border)] rounded-xl bg-[var(--netra-surface)] overflow-hidden">
                  {apkResult.permissions.map((perm) => (
                    <div key={perm.id} className="p-3 space-y-0.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--netra-on-surface)]">
                          {perm.label}{' '}
                          <span className="font-mono font-normal text-[10px] text-[var(--netra-on-surface-muted)]">
                            ({perm.id})
                          </span>
                        </span>
                        <span
                          className={`text-[11px] font-semibold whitespace-nowrap ${permRiskColor(
                            perm.risk
                          )}`}
                        >
                          {permRiskLabel(perm.risk)}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--netra-on-surface-muted)] leading-relaxed">
                        {perm.whatItDoes}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              apkResult.parseNote && (
                <p className="text-xs text-[var(--netra-on-surface-muted)]">{apkResult.parseNote}</p>
              )
            )}
          </div>
        )}
      </section>

      {/* Catalog Integrity Audit */}
      <section className="rounded-2xl bg-[var(--netra-surface)] border border-[var(--netra-border)] p-5 space-y-3">
        <div className="space-y-1">
          <h3 className="text-base font-bold text-[var(--netra-on-surface)]">
            Official catalog security audit
          </h3>
          <p className="text-xs text-[var(--netra-on-surface-muted)]">
            Every listed app is checked automatically for trusted publisher identity, HTTPS GitHub
            release host, valid SHA-256 checksum, and Human Safety Hold status.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[var(--netra-border)] text-[var(--netra-on-surface-muted)]">
                <th className="py-2 pr-3 font-semibold">App</th>
                <th className="py-2 pr-3 font-semibold">Package ID</th>
                <th className="py-2 pr-3 font-semibold">Status</th>
                <th className="py-2 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--netra-border)]/70">
              {catalogAudit.map((entry) => (
                <tr key={entry.app.id}>
                  <td className="py-2.5 pr-3 font-semibold whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onOpenDetails(entry.app.id)}
                      className="hover:text-[var(--netra-primary)] hover:underline cursor-pointer text-left"
                    >
                      {entry.app.name}
                    </button>
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-[11px] text-[var(--netra-on-surface-muted)] whitespace-nowrap">
                    {entry.app.packageName}
                  </td>
                  <td className="py-2.5 pr-3 whitespace-nowrap">
                    {entry.status === 'verified' ? (
                      <span className="inline-flex items-center gap-1 text-[#01875f] dark:text-[#6ee7b7] font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Verified</span>
                      </span>
                    ) : entry.status === 'hold' ? (
                      <span className="inline-flex items-center gap-1 text-[#b45309] dark:text-[#ffb74d] font-semibold">
                        <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Safety hold</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[#b3261e] dark:text-[#f2b8b5] font-semibold">
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Review needed</span>
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() =>
                        onReport({
                          reportType: 'Suspicious permission / behavior',
                          appName: entry.app.name,
                          packageOrUrl: entry.app.packageName,
                          details: entry.issues.join(' '),
                        })
                      }
                      className="text-[var(--netra-on-surface-muted)] hover:text-[#b3261e] dark:hover:text-[#f2b8b5] font-semibold cursor-pointer"
                    >
                      Report issue
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Honest Android Phone Scan Guide */}
      <section className="rounded-2xl bg-[var(--netra-surface)] border border-[var(--netra-border)] p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Smartphone className="w-4 h-4 text-[var(--netra-primary)] shrink-0" aria-hidden="true" />
          <h3 className="text-base font-bold text-[var(--netra-on-surface)]">
            How to scan apps already on your Android phone
          </h3>
        </div>
        <p className="text-xs text-[var(--netra-on-surface-muted)] leading-relaxed">
          No website can safely see or scan apps installed inside your Android phone—Android blocks
          that for your privacy. To detect hacking tools or harmful apps actually installed on your
          device, run these built-in checks:
        </p>
        <ol className="space-y-2 text-xs text-[var(--netra-on-surface)] leading-relaxed list-decimal list-inside">
          <li>
            <strong>Run Google Play Protect:</strong> Open Google Play Store → tap your profile icon
            → <strong>Play Protect</strong> → <strong>Scan</strong>. Make sure{' '}
            <em>Scan apps with Play Protect</em> is turned on.
          </li>
          <li>
            <strong>Check Accessibility access:</strong> Open Android Settings →{' '}
            <strong>Accessibility</strong> and disable any unfamiliar app (banking Trojans and
            spyware abuse this first).
          </li>
          <li>
            <strong>Check Device Admin &amp; Special Access:</strong> Settings → Security →{' '}
            <strong>Device admin apps</strong>, and review <strong>Install unknown apps</strong> and{' '}
            <strong>Display over other apps</strong>.
          </li>
          <li>
            <strong>Compare suspicious apps here:</strong> Copy any unknown app name or package ID
            into the checker above to see if it matches a known hacking tool, spyware, or patcher.
          </li>
        </ol>
      </section>
    </div>
  );
}
