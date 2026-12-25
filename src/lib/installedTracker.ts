/**
 * Optional local installed-version tracker.
 * Defaults strictly to Unknown (no entry) for every app so nothing is assumed or fabricated.
 */

export interface TrackedVersion {
  versionName: string;
  versionCode: number;
  updatedAt: number;
}

export type InstalledVersionMap = Record<string, TrackedVersion>;

const STORAGE_KEY = 'netra_installed_versions_v1';

export function loadInstalledVersions(): InstalledVersionMap {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    const out: InstalledVersionMap = {};
    for (const [appId, val] of Object.entries(parsed as Record<string, unknown>)) {
      if (!val || typeof val !== 'object') continue;
      const v = val as Record<string, unknown>;
      const versionName = typeof v.versionName === 'string' ? v.versionName.trim() : '';
      const versionCode = typeof v.versionCode === 'number' && Number.isFinite(v.versionCode) ? v.versionCode : 0;
      const updatedAt = typeof v.updatedAt === 'number' ? v.updatedAt : Date.now();
      if (versionName) {
        out[appId] = { versionName: versionName.replace(/^v/i, ''), versionCode, updatedAt };
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function saveInstalledVersions(map: InstalledVersionMap): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota
  }
}

export function normalizeVersionInput(raw: string): string | null {
  const cleaned = raw.trim().replace(/^v/i, '');
  if (!/^[0-9]+(\.[0-9]+){0,3}$/.test(cleaned)) return null;
  return cleaned;
}
