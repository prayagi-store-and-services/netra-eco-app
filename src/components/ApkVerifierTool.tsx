import { useRef, useState } from 'react';
import { CheckCircle2, FileCheck2, ShieldAlert, Upload } from 'lucide-react';
import { formatSize, isValidSha256, type AppRow } from '../lib/models';

interface ApkVerifierToolProps {
  rows?: AppRow[];
  initialExpectedSha?: string;
  initialExpectedSize?: number;
  initialAppName?: string;
}

async function computeFileSha256(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  const bytes = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

export function ApkVerifierTool({
  rows = [],
  initialExpectedSha = '',
  initialExpectedSize = 0,
  initialAppName = '',
}: ApkVerifierToolProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [selectedAppId, setSelectedAppId] = useState<string>('');
  const [expectedSha, setExpectedSha] = useState(initialExpectedSha.toLowerCase());
  const [expectedSize, setExpectedSize] = useState(initialExpectedSize);
  const [fileName, setFileName] = useState('');
  const [fileSize, setFileSize] = useState(0);
  const [computedSha, setComputedSha] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const verifiableRows = rows.filter((r) => r.latest && isValidSha256(r.latest.sha256));

  const onSelectPreset = (appId: string) => {
    setSelectedAppId(appId);
    const match = verifiableRows.find((r) => r.app.id === appId);
    if (match?.latest) {
      setExpectedSha(match.latest.sha256.toLowerCase());
      setExpectedSize(match.latest.size);
    } else {
      setExpectedSha('');
      setExpectedSize(0);
    }
  };

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setBusy(true);
    setFileName(file.name);
    setFileSize(file.size);
    setComputedSha('');
    try {
      if (!window.crypto?.subtle) {
        throw new Error('Web Crypto API is unavailable in this browser context.');
      }
      const hash = await computeFileSha256(file);
      setComputedSha(hash);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not compute SHA-256 hash.');
    } finally {
      setBusy(false);
    }
  };

  const cleanExpected = expectedSha.trim().toLowerCase();
  const hasExpected = isValidSha256(cleanExpected);
  const shaMatch = computedSha && hasExpected ? computedSha === cleanExpected : null;
  const sizeMatch = fileSize > 0 && expectedSize > 0 ? fileSize === expectedSize : null;
  const overallPass = shaMatch === true && (sizeMatch === null || sizeMatch === true);

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <FileCheck2 className="w-4 h-4 text-[var(--netra-primary)] shrink-0" aria-hidden="true" />
          <h3 className="text-sm font-bold text-[var(--netra-on-surface)]">
            Verify downloaded APK (SHA-256)
          </h3>
        </div>
        <p className="text-xs text-[var(--netra-on-surface-muted)] leading-relaxed">
          Check any downloaded file locally in your browser before installing it on Android. Nothing
          is uploaded anywhere.
        </p>
      </div>

      {verifiableRows.length > 0 && !initialAppName && (
        <div>
          <label
            htmlFor="verifier-preset"
            className="block text-xs font-medium text-[var(--netra-on-surface-muted)] mb-1"
          >
            Compare against a published Netra release (optional)
          </label>
          <select
            id="verifier-preset"
            value={selectedAppId}
            onChange={(e) => onSelectPreset(e.target.value)}
            className="w-full rounded-xl border border-[var(--netra-border)] bg-[var(--netra-surface)] px-3 py-2 text-sm text-[var(--netra-on-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--netra-primary)]"
          >
            <option value="">Custom checksum (or just compute hash)</option>
            {verifiableRows.map((r) => (
              <option key={r.app.id} value={r.app.id}>
                {r.app.name} {r.latest!.versionName} ({formatSize(r.latest!.size)})
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label
          htmlFor="verifier-expected-sha"
          className="block text-xs font-medium text-[var(--netra-on-surface-muted)] mb-1"
        >
          Expected SHA-256 {initialAppName ? `(${initialAppName})` : '(optional, 64 hex chars)'}
        </label>
        <input
          id="verifier-expected-sha"
          type="text"
          value={expectedSha}
          onChange={(e) => {
            setExpectedSha(e.target.value);
            if (selectedAppId) setSelectedAppId('');
          }}
          placeholder="Paste 64-character SHA-256 checksum"
          className="w-full rounded-xl border border-[var(--netra-border)] bg-[var(--netra-surface)] px-3 py-2 text-xs font-mono text-[var(--netra-on-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--netra-primary)]"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={fileRef}
          type="file"
          accept=".apk,application/vnd.android.package-archive,*/*"
          className="hidden"
          onChange={(e) => void handleFileChange(e.target.files?.[0])}
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[var(--netra-border)] bg-[var(--netra-surface)] text-xs font-semibold text-[var(--netra-primary)] hover:bg-[var(--netra-surface-variant)] transition-colors cursor-pointer disabled:opacity-50"
        >
          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{busy ? 'Computing SHA-256...' : 'Select APK file to verify'}</span>
        </button>
        {fileName && (
          <span className="text-xs text-[var(--netra-on-surface-muted)] truncate max-w-full tabular-nums">
            {fileName} ({fileSize.toLocaleString()} bytes)
          </span>
        )}
      </div>

      {error && <p className="text-xs text-[var(--netra-error)]">{error}</p>}

      {computedSha && (
        <div
          className={`rounded-xl border p-3 space-y-1.5 ${
            shaMatch === null
              ? 'border-[var(--netra-border)] bg-[var(--netra-surface-variant)]/60'
              : overallPass
              ? 'border-[#1b5e20]/30 bg-[#d7f0dd] dark:bg-[#102e1a] text-[#1b5e20] dark:text-[#8be09f]'
              : 'border-[var(--netra-error)]/40 bg-[#fce8e6] dark:bg-[#3a1616] text-[var(--netra-error)]'
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-bold">
            {shaMatch === null ? (
              <span>SHA-256 computed (no expected checksum provided)</span>
            ) : overallPass ? (
              <>
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Verified match — checksum and file size match the release.</span>
              </>
            ) : (
              <>
                <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  Mismatch — do not install.{' '}
                  {shaMatch === false
                    ? 'SHA-256 checksum does not match.'
                    : 'File size does not match expected byte count.'}
                </span>
              </>
            )}
          </div>
          <p className="font-mono text-[11px] break-all opacity-90">Computed: {computedSha}</p>
          {expectedSize > 0 && (
            <p className="text-[11px] tabular-nums opacity-90">
              File size: {fileSize.toLocaleString()} / Expected: {expectedSize.toLocaleString()}{' '}
              bytes
            </p>
          )}
        </div>
      )}
    </div>
  );
}
