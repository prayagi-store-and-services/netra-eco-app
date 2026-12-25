import { useState } from 'react';
import {
  MAX_CONTACT,
  MAX_REQUEST,
  buildRequestPreview,
  canSendRequestToday,
  sendAppRequest,
} from '../lib/requestsAndReports';

export function RequestAppEntry() {
  const [open, setOpen] = useState(false);
  const [request, setRequest] = useState('');
  const [contact, setContact] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const allowedToday = canSendRequestToday();

  const handleClose = () => {
    if (busy) return;
    setOpen(false);
    setReviewing(false);
  };

  const handleSend = async () => {
    setBusy(true);
    const ok = await sendAppRequest(request, contact);
    setBusy(false);
    setReviewing(false);
    if (ok) {
      setStatus('Sent. Thank you.');
      setRequest('');
      setContact('');
    } else {
      setStatus('Not confirmed: the sending service did not accept it. Nothing was sent.');
    }
  };

  return (
    <>
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            setStatus(null);
            setOpen(true);
          }}
          className="px-3 py-2 text-sm font-semibold text-[var(--netra-primary)] hover:underline rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          Request a new app
        </button>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="request-app-title"
          onClick={handleClose}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-[var(--netra-surface)] text-[var(--netra-on-surface)] border border-[var(--netra-border)] shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[var(--netra-border)]">
              <h2 id="request-app-title" className="text-lg font-bold">
                {reviewing ? 'This will be sent' : 'Request a new app'}
              </h2>
            </div>

            {reviewing ? (
              <>
                <div className="px-6 py-4 max-h-[60vh] overflow-y-auto">
                  <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-[var(--netra-on-surface)]">
                    {buildRequestPreview(request, contact)}
                  </pre>
                </div>
                <div className="px-6 py-3 border-t border-[var(--netra-border)] flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setReviewing(false)}
                    className="px-4 py-2 text-sm font-medium rounded-lg hover:bg-[var(--netra-surface-variant)] cursor-pointer disabled:opacity-50"
                  >
                    Back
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
              </>
            ) : (
              <>
                <div className="px-6 py-4 space-y-3">
                  <p className="text-[13px] text-[var(--netra-on-surface-muted)] leading-relaxed">
                    Tell the developer what app you want and what it should do. If it is possible,
                    the Netra team will try to build it. You review the exact text before anything
                    is sent. A contact detail is optional - without it the team cannot reply to you.
                  </p>
                  <div>
                    <label
                      htmlFor="req-app-desc"
                      className="block text-xs font-medium text-[var(--netra-on-surface-muted)] mb-1"
                    >
                      Which app do you want?
                    </label>
                    <textarea
                      id="req-app-desc"
                      value={request}
                      onChange={(e) => setRequest(e.target.value.slice(0, MAX_REQUEST))}
                      rows={4}
                      className="w-full rounded-xl border border-[var(--netra-border)] bg-transparent px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--netra-primary)]"
                      placeholder="Describe the app and what it should do..."
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="req-app-contact"
                      className="block text-xs font-medium text-[var(--netra-on-surface-muted)] mb-1"
                    >
                      Contact (optional)
                    </label>
                    <input
                      id="req-app-contact"
                      type="text"
                      value={contact}
                      onChange={(e) => setContact(e.target.value.slice(0, MAX_CONTACT))}
                      className="w-full rounded-xl border border-[var(--netra-border)] bg-transparent px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--netra-primary)]"
                      placeholder="Email or handle"
                    />
                  </div>
                  {!allowedToday && (
                    <p className="text-xs text-[var(--netra-error)]">
                      One request per day from this device. You already sent one today.
                    </p>
                  )}
                  {status && <p className="text-xs text-[var(--netra-on-surface)]">{status}</p>}
                </div>
                <div className="px-6 py-3 border-t border-[var(--netra-border)] flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleClose}
                    className="px-4 py-2 text-sm font-medium rounded-lg hover:bg-[var(--netra-surface-variant)] cursor-pointer disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={busy || !allowedToday || request.trim().length < 10}
                    onClick={() => {
                      setStatus(null);
                      setReviewing(true);
                    }}
                    className="px-4 py-2 text-sm font-semibold rounded-lg bg-[var(--netra-primary)] text-[var(--netra-on-primary)] cursor-pointer disabled:opacity-50"
                  >
                    Review and send
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
