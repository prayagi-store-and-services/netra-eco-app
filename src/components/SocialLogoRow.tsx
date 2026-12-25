import { SOCIAL_LINKS } from '../lib/community';

interface SocialLogoRowProps {
  counts: Record<string, number>;
  className?: string;
}

function SocialGlyph({ id }: { id: (typeof SOCIAL_LINKS)[number]['key'] }) {
  switch (id) {
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" className="w-7 h-7" aria-hidden="true">
          <path
            fill="#FF0000"
            d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"
          />
        </svg>
      );
    case 'instagram':
      return (
        <img
          src="/social_instagram.png"
          alt=""
          className="w-7 h-7 object-contain"
          draggable={false}
        />
      );
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" className="w-7 h-7" aria-hidden="true">
          <path
            fill="#0866FF"
            d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"
          />
        </svg>
      );
    case 'x':
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
          <path
            fill="#000000"
            d="M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z"
          />
        </svg>
      );
    case 'telegram':
      return (
        <svg viewBox="0 0 24 24" className="w-7 h-7" aria-hidden="true">
          <path
            fill="#26A5E4"
            d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"
          />
        </svg>
      );
  }
}

export function SocialLogoRow({ counts, className = '' }: SocialLogoRowProps) {
  return (
    <div
      className={`flex items-center gap-5 sm:gap-8 overflow-x-auto no-scrollbar py-2.5 ${className}`}
      aria-label="Official Netra social profiles"
    >
      {SOCIAL_LINKS.map((link) => {
        const count = counts[link.key] ?? 0;
        const label = count > 0 ? `${link.label}: ${count} posts today` : link.label;
        return (
          <a
            key={link.key}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={label}
            title={label}
            className="relative shrink-0 w-12 h-12 rounded-full bg-white shadow-sm border border-black/5 flex items-center justify-center transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--netra-primary)]"
          >
            <SocialGlyph id={link.key} />
            {count > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-[#b3261e] text-white text-[11px] font-semibold flex items-center justify-center tabular-nums">
                {count > 99 ? '99+' : count}
              </span>
            )}
          </a>
        );
      })}
    </div>
  );
}
