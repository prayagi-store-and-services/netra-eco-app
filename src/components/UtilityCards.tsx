import { useState } from 'react';
import {
  formatSlotTime,
  getLastSkipReason,
  getLastSpokeAt,
  isTimeSpeakEnabled,
  nextSlotMillis,
  setTimeSpeakEnabled,
  speakTimeAnnouncement,
} from '../lib/timeSpeak';
import {
  getCrashPreview,
  isUsagePingEnabled,
  sendManualCrashReport,
  setUsagePingEnabled,
} from '../lib/requestsAndReports';

export function TimeSpeakCard() {
  const [on, setOn] = useState(() => isTimeSpeakEnabled());
  const [testing, setTesting] = useState(false);
  const [testNote, setTestNote] = useState<string | null>(null);

  const toggle = () => {
    const next = !on;
    setOn(next);
    setTimeSpeakEnabled(next);
  };

  const runTest = () => {
    setTesting(true);
    setTestNote('Playing a clearly labelled test announcement...');
    speakTimeAnnouncement(Date.now(), true, (msg) => {
      setTesting(false);
      setTestNote(msg);
    });
  };

  const nextSlot = nextSlotMillis(Date.now());
  const lastSpoke = getLastSpokeAt();
  const lastSkip = getLastSkipReason();

  return (
    <section className="rounded-2xl bg-[var(--netra-surface)] border border-[var(--netra-border)] p-4 space-y-2.5">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold">Time Speak Out</h3>
          <p className="text-xs text-[var(--netra-on-surface-muted)] leading-relaxed">
            Speaks the time every 30 minutes, on the hour and half hour. Silent from 11 PM to 6 AM.
            Uses your browser&apos;s speech synthesis (Hindi when available, else English).
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          onClick={toggle}
          className={`shrink-0 w-12 h-7 rounded-full transition-colors p-0.5 cursor-pointer ${
            on ? 'bg-[var(--netra-primary)]' : 'bg-[var(--netra-border)]'
          }`}
          aria-label="Toggle Time Speak Out"
        >
          <span
            className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${
              on ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      {on && (
        <div className="text-xs text-[var(--netra-on-surface-muted)] space-y-0.5 tabular-nums">
          <p>Next announcement: {formatSlotTime(nextSlot)} (while this tab stays open)</p>
          <p>Last announced: {lastSpoke > 0 ? formatSlotTime(lastSpoke) : 'Not announced yet'}</p>
          {lastSkip && <p>Last skipped: {lastSkip}</p>}
        </div>
      )}

      <div className="pt-1 space-y-1.5">
        <button
          type="button"
          disabled={testing}
          onClick={runTest}
          className="px-4 py-2 rounded-full border border-[var(--netra-border)] text-xs font-semibold text-[var(--netra-primary)] hover:bg-[var(--netra-surface-variant)] transition-colors cursor-pointer disabled:opacity-50"
        >
          {testing ? 'Testing...' : 'Test announcement'}
        </button>
        <p className="text-[11px] text-[var(--netra-on-surface-muted)]">
          Plays a labelled test line through the same speaker path as a real announcement. It is
          only a test, never a real alert.
        </p>
        {testNote && <p className="text-xs text-[var(--netra-on-surface)]">{testNote}</p>}
      </div>
    </section>
  );
}

export function UsageCard() {
  const [on, setOn] = useState(() => isUsagePingEnabled());

  const toggle = () => {
    const next = !on;
    setOn(next);
    setUsagePingEnabled(next);
  };

  return (
    <section className="rounded-2xl bg-[var(--netra-surface)] border border-[var(--netra-border)] p-4 flex items-center justify-between gap-4">
      <div className="space-y-1">
        <h3 className="text-sm font-semibold">Share anonymous usage count</h3>
        <p className="text-xs text-[var(--netra-on-surface-muted)] leading-relaxed">
          Once a day the app adds 1 to a public counter so the Netra site can show roughly how many
          people use it. No ID, no location, no files. Off by default: nothing is sent unless you
          turn it on.
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        onClick={toggle}
        className={`shrink-0 w-12 h-7 rounded-full transition-colors p-0.5 cursor-pointer ${
          on ? 'bg-[var(--netra-primary)]' : 'bg-[var(--netra-border)]'
        }`}
        aria-label="Toggle anonymous usage count"
      >
        <span
          className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${
            on ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </section>
  );
}

export function CrashReportCard() {
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const openPreview = () => {
    const p = getCrashPreview();
    if (!p) {
      setStatus('Unavailable: no crash is saved on this device, so there is nothing to send.');
    } else {
      setStatus(null);
      setPreview(p);
    }
  };

  const handleSend = async () => {
    setBusy(true);
    const ok = await sendManualCrashReport();
    setBusy(false);
    setPreview(null);
    setStatus(
      ok
        ? 'Sent. Thank you.'
        : 'Not confirmed: the sending service did not accept it. Copy or share instead.'
    );
  };

  const handleCopy = async () => {
    if (!preview) return;
    try {
      await navigator.clipboard.writeText(preview);
      setStatus('Copied crash report to clipboard.');
    } catch {
      setStatus('Could not copy report.');
    }
    setPreview(null);
  };

  return (
    <>
      <section className="rounded-2xl bg-[var(--netra-surface)] border border-[var(--netra-border)] p-4 space-y-2.5">
        <h3 className="text-[15px] font-bold">Crash report</h3>
        <p className="text-[13px] text-[var(--netra-on-surface-muted)] leading-relaxed">
          If the app crashed, you can send the last crash to the developer. It goes to the developer
          email prayagideepak@gmail.com through the FormSubmit service (formsubmit.co). You see the
          exact text before anything is sent. It holds no name, email, location or files.
        </p>
        <button
          type="button"
          disabled={busy}
          onClick={openPreview}
          className="px-4 py-2 rounded-full border border-[var(--netra-border)] text-xs font-semibold text-[var(--netra-primary)] hover:bg-[var(--netra-surface-variant)] transition-colors cursor-pointer disabled:opacity-50"
        >
          Send crash report
        </button>
        {status && <p className="text-xs text-[var(--netra-on-surface)]">{status}</p>}
      </section>

      {preview && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="crash-preview-title"
          onClick={() => setPreview(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-[var(--netra-surface)] text-[var(--netra-on-surface)] border border-[var(--netra-border)] shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[var(--netra-border)]">
              <h2 id="crash-preview-title" className="text-lg font-bold">
                This will be sent
              </h2>
            </div>
            <div className="px-6 py-4 max-h-[60vh] overflow-y-auto space-y-2">
              <p className="text-xs font-semibold">
                Goes to: developer email prayagideepak@gmail.com through FormSubmit (formsubmit.co).
                Nothing is sent until you tap Send.
              </p>
              <pre className="whitespace-pre-wrap font-mono text-xs bg-[var(--netra-surface-variant)] p-3 rounded-xl">
                {preview}
              </pre>
            </div>
            <div className="px-6 py-3 border-t border-[var(--netra-border)] flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="px-3 py-2 text-sm font-medium rounded-lg hover:bg-[var(--netra-surface-variant)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="px-3 py-2 text-sm font-medium rounded-lg hover:bg-[var(--netra-surface-variant)] cursor-pointer"
              >
                Copy instead
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleSend}
                className="px-4 py-2 text-sm font-semibold rounded-lg bg-[var(--netra-primary)] text-[var(--netra-on-primary)] cursor-pointer disabled:opacity-50"
              >
                {busy ? 'Sending...' : 'Send'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function PermissionsCard() {
  const notifState =
    typeof Notification !== 'undefined'
      ? Notification.permission === 'granted'
        ? 'Allowed'
        : Notification.permission === 'denied'
        ? 'Not allowed'
        : 'Not requested'
      : 'Unavailable in this browser';

  const items = [
    {
      name: 'Notifications',
      status: notifState,
      reason:
        'Used on Android for new app releases and updates. Releases always remain visible in Current.',
    },
    {
      name: 'Internet',
      status: 'Always allowed (normal permission)',
      reason:
        'Used to read the list of Netra apps and their latest versions, and to download an app or update you ask for. Nothing about you is sent except the anonymous usage count if you turn it on.',
    },
    {
      name: 'Install apps',
      status: 'Unavailable in web browser',
      reason:
        'Used only in the Android app when you tap Install or Update on an app card, so Android can install that Netra app with your confirmation.',
    },
    {
      name: 'Uninstall apps',
      status: 'Unavailable in web browser',
      reason:
        'Used only in the Android app when you tap Uninstall on an app card; Android still asks you to confirm.',
    },
  ];

  return (
    <section className="rounded-2xl bg-[var(--netra-surface)] border border-[var(--netra-border)] p-4 space-y-3">
      <div>
        <h3 className="text-lg font-bold">Permissions</h3>
        <p className="text-xs text-[var(--netra-on-surface-muted)]">
          What the app uses and why.
        </p>
      </div>
      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.name} className="space-y-0.5">
            <p className="text-sm font-semibold">
              {item.name} - <span className="font-normal text-[var(--netra-on-surface-muted)]">{item.status}</span>
            </p>
            <p className="text-[13px] text-[var(--netra-on-surface-muted)] leading-relaxed">
              {item.reason}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
