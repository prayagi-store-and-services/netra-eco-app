import { useEffect, useState } from 'react';
import { formatCountdown } from '../lib/roadmap';

interface LiveCountdownProps {
  etaMillis: number;
  withApprox?: boolean;
}

export function LiveCountdown({ etaMillis, withApprox = false }: LiveCountdownProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const text =
    etaMillis > now
      ? `${withApprox ? 'Approximate ETA: ' : ''}${formatCountdown(etaMillis - now)}`
      : formatCountdown(0);

  return <p className="font-medium text-sm tabular-nums">{text}</p>;
}
