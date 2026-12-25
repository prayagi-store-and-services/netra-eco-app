/** Ported from GamesDirectory.kt */

import { classifyApp } from './categories';
import type { AppRow, CatalogApp } from './models';
import type { UpcomingApp } from './upcoming';

export const PLANNED_GAMES: UpcomingApp[] = [
  {
    id: 'netra-ludo',
    name: 'Netra Ludo',
    type: 'Game · Planned',
    summary:
      'Offline Ludo with 1-4 human seats and AI fill. Snakes & Ladders is planned inside the same app with a game switch. Easy / Medium / Hard AI for Ludo. Not released.',
    etaMillis: null,
    features: [],
  },
  {
    id: 'netra-chess',
    name: 'Netra Chess',
    type: 'Game · Planned',
    summary:
      'Same-device two-player chess or on-device AI at Easy / Medium / Hard. Not released.',
    etaMillis: null,
    features: [],
  },
  {
    id: 'netra-sudoku',
    name: 'Netra Sudoku',
    type: 'Puzzle game · Planned',
    summary: 'Separate Sudoku app with Easy / Medium / Hard puzzles. Not released.',
    etaMillis: null,
    features: [],
  },
  {
    id: 'netra-tictactoe',
    name: 'Tic Tac Toe (confirmation pending)',
    type: 'Game · Awaiting confirmation',
    summary:
      'Proposed same-device two-player or on-device AI game. Scope confirmation pending; development has not started. Not released.',
    etaMillis: null,
    features: [],
  },
  {
    id: 'netra-match3',
    name: 'Match-3 game (name pending)',
    type: 'Game · Planned',
    summary:
      'Original match-3 puzzles with advancing levels. Weekly level additions are planned, not available yet. Not released.',
    etaMillis: null,
    features: [],
  },
];

export function isGameApp(app: CatalogApp): boolean {
  return classifyApp(app.name, app.type, app.summary, app.categories).includes('GAMES');
}

export function gamePlansNotInCatalog(rows: AppRow[]): UpcomingApp[] {
  return PLANNED_GAMES.filter((plan) => !rows.some((r) => r.app.id === plan.id));
}
