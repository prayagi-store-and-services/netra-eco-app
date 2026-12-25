/** Core data models and pure verification helpers ported from Models.kt, StoreLayout.kt, AppSort.kt, and HumanSafetyHold.kt. */

export interface CatalogApp {
  id: string;
  name: string;
  type: string;
  summary: string;
  repo: string;
  packageName: string;
  latestJsonUrl: string;
  siteUrl: string;
  categories: string[];
  privacyUrl: string;
  iconUrl?: string;
  minAndroid?: string;
}

export interface LatestRelease {
  tag: string;
  versionName: string;
  versionCode: number;
  notes: string;
  apkUrl: string;
  sha256: string;
  size: number;
  publishedAtMillis: number | null;
  minSdk: number | null;
}

export type AppStatus =
  | 'NotInstalled'
  | 'UpdateAvailable'
  | 'UpToDate'
  | 'InstalledNewer'
  | 'Unavailable';

export interface AppRow {
  app: CatalogApp;
  installed: { versionCode: number; versionName: string } | null;
  latest: LatestRelease | null;
  /** On the web, browser sandboxes cannot inspect installed Android packages. */
  deviceStateKnown: boolean;
}

export const ORG = 'prayagi-store-and-services';
export const SELF_REPO = 'prayagi-store-and-services/netra-eco-app';
export const SELF_VERSION = '1.3.4';
export const SELF_PACKAGE = 'com.prayagi.netraeco';
export const CATALOG_URL =
  'https://raw.githubusercontent.com/prayagi-store-and-services/netra-eco/main/projects.json';
export const CATALOG_FALLBACK =
  'https://prayagi-store-and-services.github.io/netra-eco/projects.json';
export const ROADMAP_URL =
  'https://raw.githubusercontent.com/prayagi-store-and-services/netra-eco/main/roadmap.json';
export const ROADMAP_FALLBACK =
  'https://prayagi-store-and-services.github.io/netra-eco/roadmap.json';
export const MEDIA_URL =
  'https://prayagi-store-and-services.github.io/netra-eco/media.json';
export const SOCIAL_POSTS_URL =
  'https://prayagi-store-and-services.github.io/netra-eco/data/social-posts.json';

export const GUARDIAN_ID = 'netra-battery-guardian';
export const GUARDIAN_REPO = 'prayagideepak-collab/Netra-Battery-Guardian';
export const GUARDIAN_PACKAGE = 'com.aistudio.netrabattery.kxmzqr';

export const HumanSafetyHold = {
  REPO: 'prayagi-store-and-services/netra-hub',
  PACKAGE: 'com.aistudio.netrasensorhub.kxmpzq',
  TAG: 'v1.5.8',
  VERSION: '1.5.8',
  CODE: 84,
  SIZE: 4455670,
  MIN_SDK: 24,
  SHA: '1353f45452b34a3ba26509969f27caf4b067af340ca8708e12a2637295bcc665',
  URL: 'https://github.com/prayagi-store-and-services/netra-hub/releases/download/v1.5.8/app-release.apk',
  MESSAGE:
    'Only the checked Human Safety v1.5.8 file is allowed. Older or unverified installers stay paused.',
  matches(repo = '', packageName = ''): boolean {
    return repo === this.REPO || packageName === this.PACKAGE;
  },
  allowed(release: LatestRelease | null): boolean {
    return (
      release !== null &&
      release.tag === this.TAG &&
      release.versionName === this.VERSION &&
      release.versionCode === this.CODE &&
      release.size === this.SIZE &&
      release.sha256 === this.SHA &&
      release.apkUrl === this.URL
    );
  },
  parseRelease(raw: string): LatestRelease | null {
    try {
      const x = JSON.parse(raw) as Record<string, unknown>;
      if (x.tag_name !== this.TAG || x.draft === true || x.prerelease === true) return null;
      const published = releaseTimeMillis(typeof x.published_at === 'string' ? x.published_at : null);
      if (published === null) return null;
      const assets = Array.isArray(x.assets) ? x.assets : [];
      const valid = assets.some((entry) => {
        if (!entry || typeof entry !== 'object') return false;
        const a = entry as Record<string, unknown>;
        return (
          a.name === 'app-release.apk' &&
          a.state === 'uploaded' &&
          a.size === this.SIZE &&
          a.digest === `sha256:${this.SHA}` &&
          a.browser_download_url === this.URL
        );
      });
      if (!valid) return null;
      return {
        tag: this.TAG,
        versionName: this.VERSION,
        versionCode: this.CODE,
        notes:
          'App-local updater removed. Owner reported heating/battery resolved on the tested build; not a measured guarantee.',
        apkUrl: this.URL,
        sha256: this.SHA,
        size: this.SIZE,
        publishedAtMillis: published,
        minSdk: this.MIN_SDK,
      };
    } catch {
      return null;
    }
  },
};

export function isValidTag(tag: string): boolean {
  return /^v[0-9]+\.[0-9]+\.[0-9]+$/.test(tag);
}

export function isValidSha256(sha: string): boolean {
  return /^[0-9a-f]{64}$/.test(sha);
}

export function isTrustedRepo(repo: string): boolean {
  if (repo === GUARDIAN_REPO) return true;
  const escapedOrg = ORG.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^${escapedOrg}/[A-Za-z0-9._-]+$`).test(repo);
}

export function isTrustedCatalogIdentity(id: string, repo: string, pkg: string): boolean {
  if (id === GUARDIAN_ID || repo === GUARDIAN_REPO || pkg === GUARDIAN_PACKAGE) {
    return id === GUARDIAN_ID && repo === GUARDIAN_REPO && pkg === GUARDIAN_PACKAGE;
  }
  return isTrustedRepo(repo) && pkg.trim().length > 0;
}

export function catalogPrivacyUrl(raw: string): string {
  if (!raw || !raw.trim()) return '';
  try {
    const resolved = raw.startsWith('../../legal/')
      ? `https://prayagi-store-and-services.github.io/netra-eco/${raw.slice(6)}`
      : raw;
    const url = new URL(resolved);
    if (
      url.protocol === 'https:' &&
      url.hostname === 'prayagi-store-and-services.github.io' &&
      !url.username &&
      !url.password
    ) {
      return url.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function formatSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return 'Unavailable';
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

export function usefulNotes(raw: string): string {
  const t = raw.trim();
  if (!t || t.toLowerCase().startsWith('backup update source')) return '';
  return t;
}

export function statusLabel(status: AppStatus): string {
  switch (status) {
    case 'NotInstalled':
      return 'Not installed';
    case 'UpdateAvailable':
      return 'Update available';
    case 'UpToDate':
      return 'Up to date';
    case 'InstalledNewer':
      return 'Newer than published';
    case 'Unavailable':
      return 'Unavailable';
  }
}

export function compareVersions(a: string, b: string): number {
  const pa = a
    .replace(/^v/, '')
    .split('.')
    .map((p) => {
      const n = parseInt(p, 10);
      return Number.isNaN(n) ? 0 : n;
    });
  const pb = b
    .replace(/^v/, '')
    .split('.')
    .map((p) => {
      const n = parseInt(p, 10);
      return Number.isNaN(n) ? 0 : n;
    });
  const max = Math.max(pa.length, pb.length);
  for (let i = 0; i < max; i++) {
    const c = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (c !== 0) return c;
  }
  return 0;
}

export function statusForRelease(
  installedCode: number | null,
  installedName: string | null,
  latest: LatestRelease | null
): AppStatus {
  if (!latest) return 'Unavailable';
  if (installedCode === null) return 'NotInstalled';
  if (latest.versionCode > 0) {
    if (latest.versionCode > installedCode) return 'UpdateAvailable';
    if (latest.versionCode === installedCode) return 'UpToDate';
    return 'InstalledNewer';
  }
  if (!installedName || !installedName.trim()) return 'Unavailable';
  const c = compareVersions(installedName, latest.versionName);
  if (c < 0) return 'UpdateAvailable';
  if (c === 0) return 'UpToDate';
  return 'InstalledNewer';
}

export function storeStatus(row: AppRow): AppStatus {
  if (!row.deviceStateKnown) return 'Unavailable';
  return statusForRelease(
    row.installed?.versionCode ?? null,
    row.installed?.versionName ?? null,
    row.latest
  );
}

export function matchesQuery(query: string, ...fields: string[]): boolean {
  const words = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 0);
  if (words.length === 0) return true;
  const hay = fields.join(' ').toLowerCase();
  return words.every((w) => hay.includes(w));
}

export function releaseTimeMillis(raw: string | null | undefined): number | null {
  if (!raw || !raw.trim()) return null;
  const parsed = Date.parse(raw);
  return Number.isNaN(parsed) ? null : parsed;
}

export function sortKey(name: string): string {
  let k = name.trim().toLowerCase();
  if (k.startsWith('netra')) k = k.slice(5).trimStart();
  if (k.startsWith('x ')) k = k.slice(2).trimStart();
  return k;
}

/** Current apps use the latest actual publication time, newest first; unknown dates last. */
export function sortCurrentRows(rows: AppRow[]): AppRow[] {
  return [...rows].sort((a, b) => {
    const ta = a.latest?.publishedAtMillis ?? -Infinity;
    const tb = b.latest?.publishedAtMillis ?? -Infinity;
    if (tb !== ta) return tb - ta;
    const ka = sortKey(a.app.name);
    const kb = sortKey(b.app.name);
    if (ka !== kb) return ka.localeCompare(kb);
    return a.app.id.localeCompare(b.app.id);
  });
}

export function storeReleaseDate(millis: number | null): string {
  if (millis === null) return 'Unavailable';
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(millis));
}

export function androidVersionLabel(minSdk: number | null): string | null {
  if (minSdk === null) return null;
  const map: Record<number, string> = {
    24: '7.0',
    25: '7.1',
    26: '8.0',
    27: '8.1',
    28: '9',
    29: '10',
    30: '11',
    31: '12',
    32: '12L',
    33: '13',
    34: '14',
    35: '15',
    36: '16',
  };
  return map[minSdk] ? `Android ${map[minSdk]} (API ${minSdk})` : `Android API ${minSdk}`;
}
