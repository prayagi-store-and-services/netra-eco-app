/** Ported from UpcomingApps.kt */

import { nextRoadmapFor, type RoadmapItem } from './roadmap';

export interface UpcomingApp {
  id: string;
  name: string;
  type: string;
  summary: string;
  etaMillis: number | null;
  features: string[];
}

export function parseUpcoming(json: string): UpcomingApp[] {
  try {
    const root = JSON.parse(json) as {
      upcoming?: Array<{
        id?: string;
        name?: string;
        type?: string;
        summary?: string;
        eta?: string;
        features?: unknown[];
      }>;
    };
    const arr = root.upcoming;
    if (!Array.isArray(arr)) return [];
    const out: UpcomingApp[] = [];
    for (const o of arr) {
      const id = (o.id ?? '').trim();
      const name = (o.name ?? '').trim();
      if (!id || !name) continue;
      const parsedEta = o.eta ? Date.parse(o.eta) : NaN;
      const etaMillis = Number.isNaN(parsedEta) ? null : parsedEta;
      const features = Array.isArray(o.features)
        ? o.features.filter((f): f is string => typeof f === 'string' && f.trim().length > 0)
        : [];
      out.push({
        id,
        name,
        type: o.type ?? '',
        summary: o.summary ?? '',
        etaMillis,
        features,
      });
    }
    return out;
  } catch {
    return [];
  }
}

export function etaForUpcoming(
  app: UpcomingApp,
  pending: RoadmapItem[] | null
): number | null {
  if (app.etaMillis !== null) return app.etaMillis;
  if (!pending) return null;
  return nextRoadmapFor(pending, app.id)?.etaMillis ?? null;
}

export function sortUpcoming(
  apps: UpcomingApp[],
  pending: RoadmapItem[] | null,
  nowMillis = Date.now()
): UpcomingApp[] {
  return [...apps].sort((a, b) => {
    const ea = etaForUpcoming(a, pending);
    const eb = etaForUpcoming(b, pending);
    const ra = ea === null ? 2 : ea > nowMillis ? 0 : 1;
    const rb = eb === null ? 2 : eb > nowMillis ? 0 : 1;
    if (ra !== rb) return ra - rb;
    return (ea ?? Infinity) - (eb ?? Infinity);
  });
}

export function upcomingTargetLabel(etaMillis: number): string {
  const formatted = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(etaMillis));
  return `Release target: ${formatted} IST`;
}
