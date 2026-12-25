/** Network fetching with trusted-host validation and bundled recovery snapshots (ported from Net.kt and MediaPreview.kt). */

import fallbackProjects from '../data/projects.json';
import fallbackRoadmap from '../data/roadmap.json';
import {
  CATALOG_FALLBACK,
  CATALOG_URL,
  HumanSafetyHold,
  MEDIA_URL,
  ROADMAP_FALLBACK,
  ROADMAP_URL,
  SELF_PACKAGE,
  SELF_REPO,
  SOCIAL_POSTS_URL,
  catalogPrivacyUrl,
  isTrustedCatalogIdentity,
  isValidSha256,
  isValidTag,
  releaseTimeMillis,
  sortCurrentRows,
  type AppRow,
  type CatalogApp,
  type LatestRelease,
} from './models';
import { parseRoadmap, type RoadmapItem } from './roadmap';
import { parseUpcoming, type UpcomingApp } from './upcoming';
import { parseSocialPosts } from './community';

export interface PreviewMedia {
  shots: Array<{ url: string; label: string }>;
}

const HUMAN_SAFETY_CACHE_KEY = 'netra_human_safety_verified_raw';

async function fetchWithTimeout(url: string, timeoutMs = 8000): Promise<string | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const text = await res.text();
    if (text.length > 1024 * 1024) return null;
    return text;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function fetchWithFallback(url: string): Promise<string | null> {
  const isCatalog = url === CATALOG_URL;
  const isRoadmap = url === ROADMAP_URL;
  const fallbackUrl = isCatalog ? CATALOG_FALLBACK : isRoadmap ? ROADMAP_FALLBACK : null;

  const validate = (body: string | null): string | null => {
    if (!body) return null;
    if (!fallbackUrl) return body;
    try {
      const root = JSON.parse(body) as Record<string, unknown>;
      if (isCatalog && Array.isArray(root.projects) && Array.isArray(root.upcoming)) return body;
      if (isRoadmap && Array.isArray(root.apps) && Array.isArray(root.items)) return body;
      return null;
    } catch {
      return null;
    }
  };

  const primary = validate(await fetchWithTimeout(url));
  if (primary) return primary;
  if (fallbackUrl) {
    return validate(await fetchWithTimeout(fallbackUrl));
  }
  return null;
}

export function shaFromDigest(digest: string | undefined | null): string | null {
  if (!digest || !digest.startsWith('sha256:')) return null;
  const hex = digest.slice(7).toLowerCase();
  return isValidSha256(hex) ? hex : null;
}

export function parseBodyMinSdk(body: string): number | null {
  const m = body.match(/^minSdk: ([0-9]+)\r?$/m);
  if (!m) return null;
  const n = parseInt(m[1], 10);
  return n >= 1 && n <= 40 ? n : null;
}

export function parseCatalog(json: string): CatalogApp[] {
  try {
    const root = JSON.parse(json) as { projects?: Array<Record<string, unknown>> };
    const arr = root.projects;
    if (!Array.isArray(arr)) return [];
    const out: CatalogApp[] = [];
    for (const o of arr) {
      const id = String(o.id ?? '');
      const pkg = String(o.package ?? '');
      const rawRepo = String(o.repo ?? '').trim();
      const repo =
        rawRepo ||
        (id === 'netra-charge' && pkg === 'com.netracharge.app'
          ? 'prayagi-store-and-services/netra-charge'
          : '');
      if (!isTrustedCatalogIdentity(id, repo, pkg)) continue;
      const name = String(o.name ?? '').trim();
      if (!name) continue;
      const cats = Array.isArray(o.categories)
        ? o.categories.filter((c): c is string => typeof c === 'string')
        : [];
      out.push({
        id,
        name,
        type: String(o.type ?? ''),
        summary: String(o.summary ?? ''),
        repo,
        packageName: pkg,
        latestJsonUrl:
          String(o.latestJson ?? '').trim() ||
          `https://github.com/${repo}/releases/latest/download/latest.json`,
        siteUrl: String(o.site ?? ''),
        privacyUrl: catalogPrivacyUrl(String(o.privacy ?? '')),
        categories: cats,
        iconUrl: typeof o.icon === 'string' && o.icon.startsWith('https://prayagi-store-and-services.github.io/') ? o.icon : undefined,
        minAndroid: typeof o.minAndroid === 'string' ? o.minAndroid : undefined,
      });
    }
    return out;
  } catch {
    return [];
  }
}

export function parseLatestJson(json: string, repo: string): LatestRelease | null {
  try {
    const o = JSON.parse(json) as Record<string, unknown>;
    const tag = String(o.tag ?? '');
    const sha = String(o.sha256 ?? '').toLowerCase();
    const size = Number(o.size ?? 0);
    const code = Number(o.versionCode ?? 0);
    const apkFile = String(o.apkFile ?? 'app-release.apk');
    if (!/^[A-Za-z0-9._-]+\.apk$/.test(apkFile)) return null;
    if (!isValidTag(tag) || !isValidSha256(sha) || !(size > 0) || !(code > 0)) return null;
    const rawMinSdk = typeof o.minSdk === 'number' ? o.minSdk : null;
    const minSdk = rawMinSdk !== null && rawMinSdk >= 1 && rawMinSdk <= 40 ? rawMinSdk : null;
    return {
      tag,
      versionName: String(o.versionName ?? tag.replace(/^v/, '')),
      versionCode: code,
      notes: String(o.notes ?? '').trim(),
      apkUrl: `https://github.com/${repo}/releases/download/${tag}/${apkFile}`,
      sha256: sha,
      size,
      publishedAtMillis: releaseTimeMillis(typeof o.published_at === 'string' ? o.published_at : null),
      minSdk,
    };
  } catch {
    return null;
  }
}

export function selfApp(): CatalogApp {
  return {
    id: 'netra-eco',
    name: 'Netra Ecosystem',
    type: 'All Netra apps in one place',
    summary:
      'Browse released and planned Netra apps, read descriptions and release notes, view screenshot-only app previews, and download, install or update released apps with Android approval.',
    repo: SELF_REPO,
    packageName: SELF_PACKAGE,
    latestJsonUrl: `https://github.com/${SELF_REPO}/releases/latest/download/latest.json`,
    siteUrl: 'https://prayagi-store-and-services.github.io/netra-eco/',
    privacyUrl: 'https://prayagi-store-and-services.github.io/netra-eco/legal/privacy-eco.html',
    categories: ['Utility'],
    iconUrl: 'https://prayagi-store-and-services.github.io/netra-eco/logo.svg',
    minAndroid: '8.0',
  };
}

export async function fetchLatestRelease(app: CatalogApp): Promise<LatestRelease | null> {
  if (HumanSafetyHold.matches(app.repo, app.packageName)) {
    if (app.repo !== HumanSafetyHold.REPO || app.packageName !== HumanSafetyHold.PACKAGE) {
      return null;
    }
    const raw = await fetchWithTimeout(
      `https://api.github.com/repos/${HumanSafetyHold.REPO}/releases/tags/${HumanSafetyHold.TAG}`,
      7000
    );
    const fresh = raw ? HumanSafetyHold.parseRelease(raw) : null;
    if (fresh && raw) {
      try {
        window.localStorage.setItem(HUMAN_SAFETY_CACHE_KEY, raw);
      } catch {
        // ignore storage quota
      }
      return fresh;
    }
    try {
      const cached = window.localStorage.getItem(HUMAN_SAFETY_CACHE_KEY);
      return cached ? HumanSafetyHold.parseRelease(cached) : null;
    } catch {
      return null;
    }
  }

  const body = await fetchWithTimeout(
    `https://api.github.com/repos/${app.repo}/releases/latest`,
    7000
  );
  if (body) {
    try {
      const o = JSON.parse(body) as {
        tag_name?: string;
        draft?: boolean;
        prerelease?: boolean;
        published_at?: string;
        body?: string;
        assets?: Array<{ name?: string; size?: number; digest?: string }>;
      };
      const tag = String(o.tag_name ?? '');
      if (isValidTag(tag) && !o.draft && !o.prerelease) {
        const assets = Array.isArray(o.assets) ? o.assets : [];
        let latestJsonUrl: string | null = null;
        let apkSize = 0;
        let apkSha: string | null = null;
        for (const a of assets) {
          if (a.name === 'latest.json') {
            latestJsonUrl = `https://github.com/${app.repo}/releases/download/${tag}/latest.json`;
          } else if (a.name === 'app-release.apk') {
            apkSize = Number(a.size ?? 0);
            apkSha = shaFromDigest(a.digest);
          }
        }
        if (latestJsonUrl) {
          const lj = await fetchWithTimeout(latestJsonUrl, 5000);
          const parsed = lj ? parseLatestJson(lj, app.repo) : null;
          if (parsed && parsed.tag === tag) {
            return {
              ...parsed,
              publishedAtMillis: releaseTimeMillis(o.published_at ?? null),
            };
          }
        }
        if (apkSha && apkSize > 0) {
          return {
            tag,
            versionName: tag.replace(/^v/, ''),
            versionCode: 0,
            notes: String(o.body ?? ''),
            apkUrl: `https://github.com/${app.repo}/releases/download/${tag}/app-release.apk`,
            sha256: apkSha,
            size: apkSize,
            publishedAtMillis: releaseTimeMillis(o.published_at ?? null),
            minSdk: parseBodyMinSdk(String(o.body ?? '')),
          };
        }
      }
    } catch {
      // fall through to latestJsonUrl
    }
  }

  // Try direct latest.json (GitHub Pages hosted files like BSPN / Netra Charge avoid CORS/API limits).
  if (app.latestJsonUrl.startsWith('https://prayagi-store-and-services.github.io/')) {
    const lj = await fetchWithTimeout(app.latestJsonUrl, 6000);
    if (lj) return parseLatestJson(lj, app.repo);
  }
  return null;
}

const CACHE_CATALOG_KEY = 'netra_cached_catalog_json';
const CACHE_ROADMAP_KEY = 'netra_cached_roadmap_json';
const CACHE_RELEASES_KEY = 'netra_cached_releases_json';
const CACHE_TIMESTAMP_KEY = 'netra_cached_at_ms';

export function getCacheTimestamp(): number | null {
  try {
    const raw = window.localStorage.getItem(CACHE_TIMESTAMP_KEY);
    if (!raw) return null;
    const n = parseInt(raw, 10);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

export function clearReleaseCache(): void {
  try {
    window.localStorage.removeItem(CACHE_CATALOG_KEY);
    window.localStorage.removeItem(CACHE_ROADMAP_KEY);
    window.localStorage.removeItem(CACHE_RELEASES_KEY);
    window.localStorage.removeItem(CACHE_TIMESTAMP_KEY);
  } catch {
    // ignore
  }
}

export interface StoreLoadResult {
  rows: AppRow[];
  upcoming: UpcomingApp[];
  roadmap: RoadmapItem[] | null;
  usedFallbackCatalog: boolean;
  usedFallbackRoadmap: boolean;
  upcomingUnavailable: boolean;
  cacheSource: 'live' | 'cached' | 'bundled';
  cachedAtMillis: number | null;
}

export async function loadStoreData(): Promise<StoreLoadResult> {
  const [liveCatalogJson, liveRoadmapJson] = await Promise.all([
    fetchWithFallback(CATALOG_URL),
    fetchWithFallback(ROADMAP_URL),
  ]);

  let savedCatalog: string | null = null;
  let savedRoadmap: string | null = null;
  let savedReleases: Record<string, LatestRelease | null> = {};
  try {
    savedCatalog = window.localStorage.getItem(CACHE_CATALOG_KEY);
    savedRoadmap = window.localStorage.getItem(CACHE_ROADMAP_KEY);
    const rr = window.localStorage.getItem(CACHE_RELEASES_KEY);
    if (rr) savedReleases = JSON.parse(rr) as Record<string, LatestRelease | null>;
  } catch {
    // ignore
  }

  const usedFallbackCatalog = liveCatalogJson === null;
  const catalogJson = liveCatalogJson ?? savedCatalog ?? JSON.stringify(fallbackProjects);
  const apps = parseCatalog(catalogJson);
  const upcoming = parseUpcoming(catalogJson);

  const usedFallbackRoadmap = liveRoadmapJson === null;
  const roadmapJson = liveRoadmapJson ?? savedRoadmap ?? JSON.stringify(fallbackRoadmap);
  const roadmap = parseRoadmap(roadmapJson);

  const self = selfApp();
  const mergedApps = [self, ...apps.filter((a) => a.id !== self.id && a.packageName !== self.packageName)];

  const fetchedReleases: Record<string, LatestRelease | null> = { ...savedReleases };
  const rows = await Promise.all(
    mergedApps.map(async (app): Promise<AppRow> => {
      const liveLatest = await fetchLatestRelease(app);
      if (liveLatest) {
        fetchedReleases[app.id] = liveLatest;
      }
      const latest = liveLatest ?? savedReleases[app.id] ?? null;
      return {
        app,
        installed: null,
        latest,
        deviceStateKnown: false,
      };
    })
  );

  let cachedAtMillis = getCacheTimestamp();
  const cacheSource: 'live' | 'cached' | 'bundled' = !usedFallbackCatalog
    ? 'live'
    : savedCatalog
    ? 'cached'
    : 'bundled';

  if (!usedFallbackCatalog || !usedFallbackRoadmap) {
    try {
      if (liveCatalogJson) window.localStorage.setItem(CACHE_CATALOG_KEY, liveCatalogJson);
      if (liveRoadmapJson) window.localStorage.setItem(CACHE_ROADMAP_KEY, liveRoadmapJson);
      window.localStorage.setItem(CACHE_RELEASES_KEY, JSON.stringify(fetchedReleases));
      cachedAtMillis = Date.now();
      window.localStorage.setItem(CACHE_TIMESTAMP_KEY, String(cachedAtMillis));
    } catch {
      // ignore storage quota
    }
  }

  return {
    rows: sortCurrentRows(rows),
    upcoming,
    roadmap,
    usedFallbackCatalog,
    usedFallbackRoadmap,
    upcomingUnavailable: false,
    cacheSource,
    cachedAtMillis,
  };
}

export async function loadSocialCounts(now: Date): Promise<Record<string, number>> {
  const raw = await fetchWithTimeout(SOCIAL_POSTS_URL, 6000);
  return parseSocialPosts(raw, now);
}

let cachedMedia: Record<string, PreviewMedia> | null = null;

/** Screenshot-only preview manifest. Video metadata is deliberately ignored. */
export async function loadMediaPreviews(fresh = false): Promise<Record<string, PreviewMedia>> {
  if (cachedMedia && !fresh) return cachedMedia;
  const text = await fetchWithTimeout(MEDIA_URL, 6000);
  if (!text) return cachedMedia ?? {};
  try {
    const root = JSON.parse(text) as { apps?: Record<string, { screenshots?: Array<{ url?: string; label?: string }> }> };
    const out: Record<string, PreviewMedia> = {};
    for (const [key, entry] of Object.entries(root.apps ?? {})) {
      const shots = (entry.screenshots ?? [])
        .filter(
          (s): s is { url: string; label?: string } =>
            typeof s.url === 'string' &&
            s.url.startsWith('https://prayagi-store-and-services.github.io/')
        )
        .map((s) => ({ url: s.url, label: s.label ?? '' }));
      if (shots.length > 0) out[key] = { shots };
    }
    cachedMedia = out;
    return out;
  } catch {
    return {};
  }
}
