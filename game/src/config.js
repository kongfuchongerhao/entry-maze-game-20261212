// Lantern Keeper's Maze — shared constants: board geometry, levels, palette.
// A fog-bound harbour at night: you are the keeper, your lantern is the only
// light, and the lighthouse gate at the far end of each stone maze is the way out.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// The maze board occupies the left of the frame; the right rail carries the
// chart (minimap that fills in as you walk), the run ledger and the buttons.
export const BOARD = { x: 36, y: 92, w: 876, h: 592 };
export const RAIL = { x: 940, y: 92, w: 304, h: 592 };

// Three harbours, each bigger, darker and better patrolled than the last.
// par = the keeper's par time in seconds; beating it earns the time bonus.
export const LEVELS = [
  { name: 'I · Outer Quay', cols: 15, rows: 11, wraiths: 1, oils: 3, par: 75, oilDrain: 0.55 },
  { name: 'II · Fog Market', cols: 19, rows: 13, wraiths: 2, oils: 4, par: 110, oilDrain: 0.7 },
  { name: 'III · Lighthouse Reach', cols: 23, rows: 15, wraiths: 3, oils: 5, par: 150, oilDrain: 0.85 },
];

export const OIL_MAX = 100;
export const OIL_FLASK = 34;      // one flask of lamp oil
export const HINTS_PER_RUN = 3;   // chart hints: brief true path, +8s on the clock
export const HINT_PENALTY_S = 8;
export const WRAITH_PENALTY_S = 6;
export const STEP_SCORE = 2;      // every counted step costs a little score

export const PALETTE = {
  ink: '#0a1220',
  deepSea: '#0d1b2e',
  harbour: '#12263d',
  stoneTop: '#4d7090',
  stoneFace: '#2a4258',
  stoneEdge: '#5b7d99',
  cobble: '#26445f',
  cobbleAlt: '#2c4e6c',
  moss: '#3f7d5c',
  brass: '#e8b34b',
  lantern: '#ffd98a',
  lanternHot: '#fff3cf',
  scarf: '#c94f42',
  coat: '#274b63',
  parchment: '#e9dcc0',
  parchmentDim: '#b8a888',
  wraith: '#9fd8e8',
  exitGlow: '#7fe3c0',
};

export const FONT_TITLE = 'Georgia, "Times New Roman", serif';
export const FONT_UI = '"Trebuchet MS", Verdana, sans-serif';
export const FONT_NUM = '"Courier New", monospace';

// Board geometry helpers (shared by painting, input and screenshots).
export function boardGeometry(state) {
  const cell = Math.min(BOARD.w / state.spec.cols, BOARD.h / state.spec.rows);
  const w = cell * state.spec.cols, h = cell * state.spec.rows;
  return { cell, x: BOARD.x + (BOARD.w - w) / 2, y: BOARD.y + (BOARD.h - h) / 2, w, h };
}
export function cellCenter(geo, cx, cy) {
  return { x: geo.x + (cx + 0.5) * geo.cell, y: geo.y + (cy + 0.5) * geo.cell };
}

