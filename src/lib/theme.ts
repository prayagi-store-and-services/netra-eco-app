/** Theme preference manager supporting Light, Dark, and System modes. */

export type ThemePreference = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'netra_theme_preference';

export function getThemePreference(): ThemePreference {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
    return 'system';
  } catch {
    return 'system';
  }
}

export function setThemePreference(pref: ThemePreference): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, pref);
  } catch {
    // ignore storage quota
  }
}

export function applyThemePreference(pref: ThemePreference, isFestive: boolean): void {
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const shouldBeDark = pref === 'dark' || (pref === 'system' && prefersDark);
  document.documentElement.classList.toggle('dark', shouldBeDark);
  document.documentElement.classList.toggle('festive-theme', isFestive);

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', shouldBeDark ? '#111614' : '#01875f');
  }
}
