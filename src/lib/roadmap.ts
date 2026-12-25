/** Ported from Roadmap.kt */

export interface RoadmapItem {
  title: string;
  status: string;
  etaMillis: number | null;
  appNames: string;
  released: boolean;
  ships: Array<{ app: string; version: string }>;
  appIds: string[];
}

export type TickerTone = 'RED' | 'ORANGE' | 'BLUE' | 'GREEN' | 'GREY';

export interface TickerRow {
  app: string;
  title: string;
  version: string;
  eta: string;
  countdown: string;
  tone: TickerTone;
}

const TWO_HOURS = 2 * 3600 * 1000;
const THIRTY_MIN = 30 * 60 * 1000;

export function parseRoadmap(json: string): RoadmapItem[] {
  try {
    const root = JSON.parse(json) as {
      apps?: Array<{ id?: string; name?: string }>;
      items?: Array<{
        title?: string;
        status?: string;
        eta?: string;
        apps?: string[];
        ships?: Array<{ app?: string; version?: string }>;
      }>;
    };
    const names = new Map<string, string>();
    for (const a of root.apps ?? []) {
      if (a.id && a.name) names.set(a.id, a.name);
    }
    const result: RoadmapItem[] = [];
    for (const o of root.items ?? []) {
      const title = (o.title ?? '').trim();
      if (!title) continue;
      const appIds = (o.apps ?? []).filter((id): id is string => typeof id === 'string');
      const appNames = appIds.map((id) => names.get(id) ?? id).join(', ');
      const parsedEta = o.eta ? Date.parse(o.eta) : NaN;
      const etaMillis = Number.isNaN(parsedEta) ? null : parsedEta;
      const status = o.status ?? '';
      const ships = (o.ships ?? [])
        .map((s) => ({ app: (s.app ?? '').trim(), version: (s.version ?? '').trim() }))
        .filter((s) => s.app.length > 0 && s.version.length > 0);
      result.push({
        title,
        status,
        etaMillis,
        appNames,
        released: status.toLowerCase().startsWith('released'),
        ships,
        appIds,
      });
    }
    return result;
  } catch {
    return [];
  }
}

export function versionAtLeast(have: string, want: string): boolean | null {
  const parse = (s: string): number[] | null => {
    const parts = s.trim().replace(/^v/, '').split('.');
    if (parts.length === 0) return null;
    const nums: number[] = [];
    for (const p of parts) {
      if (!/^\d+$/.test(p)) return null;
      nums.push(parseInt(p, 10));
    }
    return nums;
  };
  const h = parse(have);
  const w = parse(want);
  if (!h || !w) return null;
  const max = Math.max(h.length, w.length);
  for (let i = 0; i < max; i++) {
    const a = h[i] ?? 0;
    const b = w[i] ?? 0;
    if (a !== b) return a > b;
  }
  return true;
}

export function pendingRoadmap(
  items: RoadmapItem[],
  latestByAppId: Record<string, string>
): RoadmapItem[] {
  return items.filter((item) => {
    if (item.released) return false;
    if (item.ships.length === 0) return true;
    const done = item.ships.every(({ app, version }) => {
      const mapped = app === 'bspn' ? 'battery-sentinel' : app === 'eco' ? 'netra-eco' : app;
      const have = latestByAppId[mapped];
      return have !== undefined && versionAtLeast(have, version) === true;
    });
    return !done;
  });
}

export function nextRoadmapFor(pending: RoadmapItem[], catalogId: string): RoadmapItem | null {
  const rid =
    catalogId === 'battery-sentinel'
      ? 'bspn'
      : catalogId === 'netra-eco'
      ? 'eco'
      : catalogId;
  const matches = pending.filter(
    (it) => it.appIds.includes(rid) && it.etaMillis !== null
  ) as Array<RoadmapItem & { etaMillis: number }>;
  if (matches.length === 0) return null;
  matches.sort((a, b) => a.etaMillis - b.etaMillis);
  return matches[0];
}

export function formatCountdown(ms: number): string {
  if (ms <= 0) return 'Estimate passed, still being finished';
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d}d ${pad(h)}h ${pad(m)}m ${pad(sec)}s`;
}

export function isInProgress(item: RoadmapItem): boolean {
  return item.status.trim().toLowerCase() === 'in progress';
}

export function tickerTone(item: RoadmapItem, nowMillis: number): TickerTone {
  if (isInProgress(item)) return 'ORANGE';
  if (item.etaMillis === null) return 'GREY';
  const left = item.etaMillis - nowMillis;
  if (left <= THIRTY_MIN) return 'GREEN';
  if (left <= TWO_HOURS) return 'BLUE';
  return 'RED';
}

export function tickerColor(tone: TickerTone): string {
  switch (tone) {
    case 'RED':
      return '#FF4646';
    case 'ORANGE':
      return '#FF9800';
    case 'BLUE':
      return '#409CFF';
    case 'GREEN':
      return '#3CE66E';
    case 'GREY':
      return '#AAAAAA';
  }
}

export function formatShortLeft(ms: number): string {
  const m = Math.floor(ms / 60000);
  if (m >= 24 * 60) {
    return `${Math.floor(m / (24 * 60))} d ${Math.floor((m % (24 * 60)) / 60)} h`;
  }
  if (m >= 60) {
    return `${Math.floor(m / 60)} h ${m % 60} m`;
  }
  return `${Math.max(1, m)} m`;
}

export function tickerLabel(item: RoadmapItem, nowMillis: number): string {
  const prefix = item.appNames.trim()
    ? `${item.appNames
        .split(',')
        .map((n) => n.trim().split(' (')[0])
        .join(', ')}: `
    : '';
  const eta = item.etaMillis;
  let tail: string;
  if (isInProgress(item)) {
    tail =
      eta !== null && eta > nowMillis
        ? `IN PROGRESS, est. in ${formatShortLeft(eta - nowMillis)}`
        : 'IN PROGRESS';
  } else if (eta === null) {
    tail = 'Unavailable';
  } else if (eta <= nowMillis) {
    tail = 'estimate passed, check for update';
  } else {
    tail = `in ${formatShortLeft(eta - nowMillis)}`;
  }
  return `${prefix}${item.title} - ${tail}`;
}

export function tickerUpcoming(items: RoadmapItem[]): RoadmapItem[] {
  return items
    .filter((i) => !i.released)
    .sort((a, b) => (a.etaMillis ?? Infinity) - (b.etaMillis ?? Infinity));
}

export function formatIstShort(millis: number): string {
  return `${new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(millis))} IST`;
}

export function tickerRows(items: RoadmapItem[], nowMillis: number): TickerRow[] {
  return tickerUpcoming(items).map((item) => {
    const eta = item.etaMillis;
    const app =
      item.appNames
        .split(',')
        .map((n) => n.trim().split(' (')[0])
        .join(', ')
        .trim() || 'Unavailable';
    const version = item.ships.map((s) => s.version).join(', ') || 'Unavailable';
    let countdown: string;
    if (isInProgress(item)) {
      countdown =
        eta !== null && eta > nowMillis
          ? `In progress, est. in ${formatShortLeft(eta - nowMillis)}`
          : 'In progress';
    } else if (eta === null) {
      countdown = 'Unavailable';
    } else if (eta <= nowMillis) {
      countdown = 'Estimate passed, check for update';
    } else {
      countdown = `in ${formatShortLeft(eta - nowMillis)}`;
    }
    return {
      app,
      title: item.title,
      version,
      eta: eta === null ? 'Unavailable' : formatIstShort(eta),
      countdown,
      tone: tickerTone(item, nowMillis),
    };
  });
}
