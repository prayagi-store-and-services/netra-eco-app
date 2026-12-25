import { ExternalLink } from 'lucide-react';
import { communityContact, communityReviews, communityWebsite } from '../lib/community';

interface CommunityLinksCardProps {
  appId: string;
  boxed?: boolean;
}

export function CommunityLinksBlock({ appId, boxed = false }: CommunityLinksCardProps) {
  const site = communityWebsite(appId);
  if (!site) return null;
  const reviews = communityReviews(appId)!;
  const contact = communityContact(appId)!;

  const links = [
    { label: "Open this app's website", url: site },
    { label: 'Rate this app or read reviews', url: reviews },
    { label: 'Private complaint or feedback', url: contact },
  ];

  const inner = (
    <div className="space-y-2.5">
      <h3 className="text-sm font-semibold text-[var(--netra-on-surface)]">
        App website and feedback
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {links.map((l) => (
          <a
            key={l.url}
            href={l.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-[var(--netra-border)] text-sm font-medium text-[var(--netra-primary)] hover:bg-[var(--netra-surface-variant)]/60 transition-colors text-center"
          >
            <span className="truncate">{l.label}</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </a>
        ))}
      </div>
      <p className="text-xs text-[var(--netra-on-surface-muted)] leading-relaxed">
        Reviews open a public web form: phone model and any name or area you enter are public, and
        a copy is emailed through FormSubmit. Use the separate private contact form for private
        feedback. Not Google Play ratings; no reward or required follow.
      </p>
    </div>
  );

  if (!boxed) return inner;

  return (
    <div className="rounded-2xl bg-[var(--netra-surface)] border border-[var(--netra-border)] p-4">
      {inner}
    </div>
  );
}
