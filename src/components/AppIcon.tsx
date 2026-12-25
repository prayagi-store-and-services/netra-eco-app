import { useState } from 'react';
import { isTrustedRepo, type CatalogApp } from '../lib/models';

interface AppIconProps {
  app: CatalogApp;
  size?: number;
}

export function AppIcon({ app, size = 48 }: AppIconProps) {
  const candidates: string[] = [];
  if (app.id === 'netra-eco') {
    candidates.push('https://prayagi-store-and-services.github.io/netra-eco/logo.svg');
  }
  if (app.iconUrl) candidates.push(app.iconUrl);
  if (isTrustedRepo(app.repo)) {
    candidates.push(
      `https://raw.githubusercontent.com/${app.repo}/main/app/src/main/res/mipmap-xxxhdpi/ic_launcher.webp`
    );
  }

  const [idx, setIdx] = useState(0);
  const src = candidates[idx];

  if (app.id === 'netra-eco' && !src) {
    return (
      <div
        className="shrink-0 rounded-xl bg-[#0B5FA5] flex items-center justify-center overflow-hidden"
        style={{ width: size, height: size }}
        aria-label={`${app.name} icon`}
      >
        <svg viewBox="0 0 108 108" className="w-full h-full">
          <g transform="translate(54,54) scale(0.72) translate(-54,-54)">
            <path
              d="M12,54C26,32 42,24 54,24s28,8 42,30C82,76 66,84 54,84S26,76 12,54Z"
              fill="none"
              stroke="#4FD1A5"
              strokeWidth="5"
              strokeLinejoin="round"
            />
            <circle cx="54" cy="54" r="15" fill="#4FD1A5" />
            <circle cx="54" cy="54" r="7" fill="#0B1220" />
            <circle cx="59" cy="52" r="3" fill="#E8EEFC" />
          </g>
        </svg>
      </div>
    );
  }

  if (!src) {
    return (
      <div
        className="shrink-0 rounded-xl bg-[var(--netra-primary)] text-[var(--netra-on-primary)] flex items-center justify-center font-bold text-lg select-none"
        style={{ width: size, height: size }}
        aria-label={`${app.name} badge`}
      >
        {app.name.slice(0, 1).toUpperCase()}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`${app.name} icon`}
      referrerPolicy="no-referrer"
      onError={() => setIdx((prev) => prev + 1)}
      className="shrink-0 rounded-xl object-cover bg-[var(--netra-surface-variant)]"
      style={{ width: size, height: size }}
    />
  );
}
