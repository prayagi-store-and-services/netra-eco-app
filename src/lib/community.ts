/** Ported from CommunityLinks.kt and SocialPosts.kt */

import { GUARDIAN_ID } from './models';

export interface SocialLink {
  key: 'youtube' | 'instagram' | 'facebook' | 'x' | 'telegram';
  label: string;
  url: string;
}

export const SOCIAL_LINKS: SocialLink[] = [
  { key: 'youtube', label: 'YouTube', url: 'https://www.youtube.com/@NetraEcosystem' },
  { key: 'instagram', label: 'Instagram', url: 'https://www.instagram.com/netraecosystem/' },
  { key: 'facebook', label: 'Facebook', url: 'https://www.facebook.com/netraecosystem' },
  { key: 'x', label: 'X', url: 'https://x.com/netraecosystem' },
  { key: 'telegram', label: 'Telegram', url: 'https://t.me/Netraecosystem' },
];

const SITES: Record<string, string> = {
  'battery-sentinel': 'https://prayagi-store-and-services.github.io/-Battery-Sentinel-Pro-Netra/',
  kbc: 'https://prayagi-store-and-services.github.io/KBC/',
  'netra-hub': 'https://prayagi-store-and-services.github.io/netra-hub/',
  'prayagi-privacy': 'https://prayagi-store-and-services.github.io/prayagi-Privacy-/',
  'netra-trikaal': 'https://prayagi-store-and-services.github.io/netra-eco/app/trikaal/',
  'netra-player': 'https://prayagi-store-and-services.github.io/netra-eco/app/player/',
  'netra-eco': 'https://prayagi-store-and-services.github.io/netra-eco/app/eco/',
  'netra-charge': 'https://prayagi-store-and-services.github.io/netra-eco/app/charge/',
  [GUARDIAN_ID]: 'https://prayagi-store-and-services.github.io/netra-eco/app/guardian/',
};

export function communityWebsite(appId: string): string | null {
  return SITES[appId] ?? null;
}

export function communityReviews(appId: string): string | null {
  return SITES[appId]
    ? `https://prayagi-store-and-services.github.io/netra-eco/embed.html?app=${encodeURIComponent(appId)}`
    : null;
}

export function communityContact(appId: string): string | null {
  return SITES[appId]
    ? `https://prayagi-store-and-services.github.io/netra-eco/contact.html?app=${encodeURIComponent(appId)}`
    : null;
}

export function istDay(now: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const y = parts.find((p) => p.type === 'year')?.value ?? '';
  const m = parts.find((p) => p.type === 'month')?.value ?? '';
  const d = parts.find((p) => p.type === 'day')?.value ?? '';
  return `${y}-${m}-${d}`;
}

export function parseSocialPosts(raw: string | null, now: Date): Record<string, number> {
  if (!raw || raw.length > 32768) return {};
  try {
    const root = JSON.parse(raw) as {
      schemaVersion?: number;
      timezone?: string;
      date?: string;
      generatedAt?: string;
      counts?: Record<string, unknown>;
    };
    if (
      root.schemaVersion !== 1 ||
      root.timezone !== 'Asia/Kolkata' ||
      !root.generatedAt ||
      !root.counts
    ) {
      return {};
    }
    const generatedMs = Date.parse(root.generatedAt);
    if (Number.isNaN(generatedMs)) return {};
    const today = istDay(now);
    if (
      root.date !== today ||
      istDay(new Date(generatedMs)) !== today ||
      generatedMs > now.getTime() + 300_000
    ) {
      return {};
    }
    const out: Record<string, number> = {};
    for (const p of ['youtube', 'instagram', 'facebook', 'x', 'telegram']) {
      const val = root.counts[p];
      if (typeof val === 'number' && Number.isInteger(val) && val >= 1 && val <= 9999) {
        out[p] = val;
      }
    }
    return out;
  } catch {
    return {};
  }
}
