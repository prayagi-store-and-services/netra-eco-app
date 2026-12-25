import { useEffect, useState } from 'react';
import { Copy, Flag, X } from 'lucide-react';
import {
  MAX_CONTACT,
  MAX_REQUEST,
  buildSecurityReportPreview,
  remainingSecurityReportsToday,
  sendSecurityReport,
  type SecurityReportInput,
} from '../lib/requestsAndReports';

export interface ReportPrefill {
  reportType?: SecurityReportInput['reportType'];
  appName?: string;
  packageOrUrl?: string;
  sha256?: string;
  details?: string;
}

interface ReportFakeAppDialogProps {
  open: boolean;
  prefill?: ReportPrefill | null;
  onClose: () => void;
}

const REPORT_TYPES: SecurityReportInput['reportType'][] = [
  'Fake or clone app',
  'Hacking tool / malware',
  'Suspicious permission / behavior',
  'Broken checksum or download',
];

export function ReportFakeAppDialog({ open, prefill, onClose }: ReportFakeAppDialogProps) {
  const [reportType, setReportType] = useState<SecurityReportInput['reportType']>('Fake or clone app');
  const [appName, setAppName] = useState('');
  const [packageOrUrl, setPackageOrUrl] = useState('');
  const [sha256, setSha256] = useState('');
  const [details, setDetails] = useState('');
  const [contact, setContact] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setReportType(prefill?.reportType ?? 'Fake or clone app');
    setAppName(prefill?.appName ?? '');
    setPackageOrUrl(prefill?.packageOrUrl ?? '');
    setSha256(prefill?.sha256 ?? '');
    setDetails(prefill?.details ?? '');
    setReviewing(false);
    setStatus(null);
    setCopied(false);
  }, [open, prefill]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onClose]);

  if (!open) return null;

  const remaining = remainingSecurityReportsToday();
  const payload: SecurityReportInput = {
    reportType,
    appName,
    packageOrUrl,
    sha256,
    details,
    contact,
  };

  const canReview =
    remaining > 0 && appName.trim().length >= 2 && details.trim().length >= 10;

  const handleSend = async () => {
    setBusy(true);
    const ok = await sendSecurityReport(payload);
    setBusy(false);
    setReviewing(false);
    if (ok) {
      setStatus('Report sent to the Netra team. Thank you for helping keep users safe.');
      setAppName('');
      setPackageOrUrl('');
      setSha256('');
      setDetails('');
      setContact('');
    } else {
      setStatus(
        'Could not confirm delivery from the sending service. You can copy the report below and email it manually.'
      );
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildSecurityReportPreview(payload));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-fake-title"
      onClick={() => {
        if (!busy) onClose();
      }}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl bg-[var(--netra-surface)] text-[var(--netra-on-surface)] border border-[var(--netra-border)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[var(--netra-border)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Flag className="w-4 h-4 text-[#b3261e] dark:text-[#f2b8b5] shrink-0" aria-hidden="true" />
            <h2 id="report-fake-title" className="text-base font-bold">
              {reviewing ? 'Review security report' : 'Report fake app or hacking tool'}
            </h2>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close report dialog"
            className="p-1.5 rounded-lg text-[var(--netra-on-surface-muted)] hover:bg-[var(--netra-surface-variant)] cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {reviewing ? (
            <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-[var(--netra-on-surface)] bg-[var(--netra-surface-variant)]/50 rounded-xl p-3.5 border border-[var(--netra-border)]">
              {buildSecurityReportPreview(payload)}
            </pre>
          ) : (
            <>
              <p className="text-xs text-[var(--netra-on-surface-muted)] leading-relaxed">
                Found a fake clone of a Netra app, a hacking/spyware tool, or a suspicious APK link?
                You will review the exact message before anything is sent.
              </p>

              <div>
                <label
                  htmlFor="rep-type"
                  className="block text-xs font-semibold text-[var(--netra-on-surface-muted)] mb-1"
                >
                  Issue type
                </label>
                <select
                  id="rep-type"
                  value={reportType}
                  onChange={(e) => setReportType(e.target.value as SecurityReportInput['reportType'])}
                  className="w-full rounded-xl border border-[var(--netra-border)] bg-[var(--netra-surface)] px-3 py-2 text-sm text-[var(--netra-on-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--netra-primary)]"
                >
                  {REPORT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="rep-name"
                  className="block text-xs font-semibold text-[var(--netra-on-surface-muted)] mb-1"
                >
                  App name
                </label>
                <input
                  id="rep-name"
                  type="text"
                  value={appName}
                  onChange={(e) => setAppName(e.target.value.slice(0, 120))}
                  placeholder="e.g. Fake Netra Update APK"
                  className="w-full rounded-xl border border-[var(--netra-border)] bg-[var(--netra-surface)] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--netra-primary)]"
                />
              </div>

              <div>
                <label
                  htmlFor="rep-pkg"
                  className="block text-xs font-semibold text-[var(--netra-on-surface-muted)] mb-1"
                >
                  Package ID or download link (optional)
                </label>
                <input
                  id="rep-pkg"
                  type="text"
                  value={packageOrUrl}
                  onChange={(e) => setPackageOrUrl(e.target.value.slice(0, 260))}
                  placeholder="com.example.fakeapp or https://..."
                  className="w-full rounded-xl border border-[var(--netra-border)] bg-[var(--netra-surface)] px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[var(--netra-primary)]"
                />
              </div>

              <div>
                <label
                  htmlFor="rep-sha"
                  className="block text-xs font-semibold text-[var(--netra-on-surface-muted)] mb-1"
                >
                  APK SHA-256 hash (optional)
                </label>
                <input
                  id="rep-sha"
                  type="text"
                  value={sha256}
                  onChange={(e) => setSha256(e.target.value.slice(0, 64))}
                  placeholder="64-character SHA-256 checksum if known"
                  className="w-full rounded-xl border border-[var(--netra-border)] bg-[var(--netra-surface)] px-3 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[var(--netra-primary)]"
                />
              </div>

              <div>
                <label
                  htmlFor="rep-details"
                  className="block text-xs font-semibold text-[var(--netra-on-surface-muted)] mb-1"
                >
                  What looks fake or risky?
                </label>
                <textarea
                  id="rep-details"
                  value={details}
                  onChange={(e) => setDetails(e.target.value.slice(0, MAX_REQUEST))}
                  rows={3}
                  placeholder="Where you found it, unusual permissions requested, or warning messages..."
                  className="w-full rounded-xl border border-[var(--netra-border)] bg-[var(--netra-surface)] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--netra-primary)]"
                />
              </div>

              <div>
                <label
                  htmlFor="rep-contact"
                  className="block text-xs font-semibold text-[var(--netra-on-surface-muted)] mb-1"
                >
                  Contact (optional)
                </label>
                <input
                  id="rep-contact"
                  type="text"
                  value={contact}
                  onChange={(e) => setContact(e.target.value.slice(0, MAX_CONTACT))}
                  placeholder="Email if you want a reply"
                  className="w-full rounded-xl border border-[var(--netra-border)] bg-[var(--netra-surface)] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--netra-primary)]"
                />
              </div>

              <p className="text-[11px] text-[var(--netra-on-surface-muted)] tabular-nums">
                Reports remaining today from this browser: {remaining}
              </p>

              {status && (
                <div className="rounded-xl border border-[var(--netra-border)] bg-[var(--netra-surface-variant)]/60 p-3 text-xs space-y-2">
                  <p>{status}</p>
                  <button
                    type="button"
                    onClick={() => void handleCopy()}
                    className="inline-flex items-center gap-1.5 font-semibold text-[var(--netra-primary)] hover:underline cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{copied ? 'Copied report text' : 'Copy report text'}</span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-[var(--netra-border)] flex items-center justify-end gap-2">
          {reviewing ? (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => setReviewing(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold hover:bg-[var(--netra-surface-variant)] cursor-pointer disabled:opacity-50"
              >
                Back
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSend()}
                className="px-4 py-2 rounded-lg bg-[#b3261e] text-white text-xs font-semibold hover:opacity-95 cursor-pointer disabled:opacity-50"
              >
                {busy ? 'Sending...' : 'Send report'}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-xs font-semibold hover:bg-[var(--netra-surface-variant)] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                disabled={!canReview}
                onClick={() => {
                  setStatus(null);
                  setReviewing(true);
                }}
                className="px-4 py-2 rounded-lg bg-[#b3261e] text-white text-xs font-semibold hover:opacity-95 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                Review report
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
