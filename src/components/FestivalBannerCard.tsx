import { useEffect, useMemo, useState } from 'react';
import { pickFestivalBanner } from '../lib/festival';

export function FestivalBannerCard() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const dayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
  const banner = useMemo(() => pickFestivalBanner(now), [dayKey]);

  if (!banner) return null;

  const isSorrow = banner.kind === 'SORROW';

  return (
    <div className="py-1.5">
      <p
        className="text-sm font-bold"
        style={isSorrow ? { color: banner.accent2 } : { color: 'var(--netra-primary)' }}
      >
        {banner.title}
      </p>
      <p className="text-[13px] text-[var(--netra-on-surface)] mt-0.5">{banner.text}</p>
      <p className="text-[11px] text-[var(--netra-on-surface-muted)] mt-0.5 tabular-nums">
        {new Intl.DateTimeFormat(undefined, {
          dateStyle: 'medium',
          timeStyle: 'medium',
        }).format(now)}
      </p>
    </div>
  );
}
