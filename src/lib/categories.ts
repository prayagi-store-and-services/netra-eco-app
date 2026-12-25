/** Ported from AppCategories.kt */

export type AppCategoryId = 'MEDIA' | 'SAFETY' | 'DEVICE' | 'GAMES' | 'LIFESTYLE' | 'UTILITY';

export interface AppCategoryDef {
  id: AppCategoryId;
  label: string;
}

export const APP_CATEGORIES: AppCategoryDef[] = [
  { id: 'MEDIA', label: 'Media' },
  { id: 'SAFETY', label: 'Safety & Privacy' },
  { id: 'DEVICE', label: 'Battery & Device' },
  { id: 'GAMES', label: 'Games & Learning' },
  { id: 'LIFESTYLE', label: 'Lifestyle' },
  { id: 'UTILITY', label: 'Utility' },
];

const RULES: Array<[AppCategoryId, string[]]> = [
  ['MEDIA', ['video', 'mp3', 'music', 'audio', 'media player', 'player', 'podcast', 'radio']],
  [
    'SAFETY',
    [
      'safety',
      'emergency',
      'alert',
      'security',
      'privacy',
      'microphone',
      'camera',
      'vpn',
      'earthquake',
      'disaster',
      'firewall',
    ],
  ],
  [
    'DEVICE',
    ['battery', 'charging', 'hardware', 'device health', 'sensor', 'storage', 'performance'],
  ],
  ['GAMES', ['game', 'quiz', 'learning', 'reasoning', 'study', 'exam']],
  [
    'LIFESTYLE',
    ['astrology', 'kundli', 'panchang', 'rashifal', 'horoscope', 'festival', 'recipe', 'fitness'],
  ],
];

export function classifyApp(
  name: string,
  type: string,
  summary: string,
  declared: string[] = []
): AppCategoryId[] {
  const text = `${name} ${type} ${summary}`.toLowerCase();
  const found = new Set<AppCategoryId>();
  for (const [cat, words] of RULES) {
    if (words.some((w) => text.includes(w))) found.add(cat);
  }
  for (const d of declared) {
    const trimmed = d.trim().toLowerCase();
    const match = APP_CATEGORIES.find(
      (c) => c.id.toLowerCase() === trimmed || c.label.toLowerCase() === trimmed
    );
    if (match) found.add(match.id);
  }
  if (found.size === 0) found.add('UTILITY');
  return Array.from(found);
}

export function categoryLabel(id: AppCategoryId): string {
  return APP_CATEGORIES.find((c) => c.id === id)?.label ?? 'Utility';
}
