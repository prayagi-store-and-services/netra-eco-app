import { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../lib/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    if (compact) return null;
    return (
      <p className="text-xs text-[var(--netra-on-surface-muted)]">
        Installed on this device (running in standalone mode).
      </p>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`inline-flex items-center justify-center gap-2 rounded-full bg-[var(--netra-primary)] text-[var(--netra-on-primary)] font-semibold hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'px-3.5 py-2 text-xs min-h-[38px]' : 'px-4 py-2.5 text-sm'
        }`}
      >
        <Download className="w-4 h-4" aria-hidden="true" />
        <span>Install app</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-full border border-[var(--netra-border)] bg-[var(--netra-surface)] text-[var(--netra-primary)] font-semibold hover:bg-[var(--netra-surface-variant)] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            compact ? 'px-3.5 py-2 text-xs min-h-[38px]' : 'px-4 py-2.5 text-sm'
          }`}
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Install on iOS</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl bg-[var(--netra-surface)] text-[var(--netra-on-surface)] border border-[var(--netra-border)] p-5 shadow-xl space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 id="ios-install-title" className="text-base font-bold">
                Install on iPhone / iPad
              </h3>
              <ol className="text-sm text-[var(--netra-on-surface-muted)] space-y-1.5 list-decimal list-inside">
                <li>
                  Tap the <strong className="text-[var(--netra-on-surface)]">Share</strong> button
                  in Safari.
                </li>
                <li>
                  Scroll down and tap{' '}
                  <strong className="text-[var(--netra-on-surface)]">Add to Home Screen</strong>.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2.5 rounded-xl bg-[var(--netra-primary)] text-[var(--netra-on-primary)] text-sm font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  if (compact) return null;

  return (
    <p className="text-xs text-[var(--netra-on-surface-muted)]">
      To install, open your browser menu and choose &ldquo;Install app&rdquo; or &ldquo;Add to
      Home screen&rdquo;.
    </p>
  );
}
