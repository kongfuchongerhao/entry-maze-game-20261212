// Brass-and-parchment panels: HUD, the inking chart, buttons, and the
// title / help / end-of-watch screens. Drawn through the gfx interface so
// the browser canvas is the only renderer that ever runs this code.

import { drawText, textWidth } from './font.js';
import { fmtTime, chartPct, LEVELS } from './engine.js';
import { buttonsFor, VIEW_W, VIEW_H } from './ui.js';

export const INK = '#e8d9b0';
export const BRASS = '#c9973f';
export const AMBER = '#ffb84d';
export const FOG = '#9fb4c0';
export const DEEP = '#0a1622';

export function drawButton(gfx, b, t) {
  const pulse = 0.5 + 0.5 * Math.sin(t * 2.2);
  gfx.rect(b.x, b.y, b.w, b.h, 'rgba(24,38,52,0.92)');
  gfx.rect(b.x, b.y, b.w, 2, BRASS);
  gfx.rect(b.x, b.y + b.h - 2, b.w, 2, 'rgba(201,151,63,0.55)');
  gfx.rect(b.x, b.y, 2, b.h, 'rgba(201,151,63,0.55)');
  gfx.rect(b.x + b.w - 2, b.y, 2, b.h, 'rgba(201,151,63,0.55)');
  for (const [rx, ry] of [[b.x + 7, b.y + 7], [b.x + b.w - 7, b.y + 7],
    [b.x + 7, b.y + b.h - 7], [b.x + b.w - 7, b.y + b.h - 7]]) {
    gfx.circle(rx, ry, 2.2, BRASS);
  }
  const size = Math.min(b.h > 50 ? 24 : 20, (b.w - 20) / (b.label.length * 0.99));
  drawText(gfx, b.label, b.x + b.w / 2, b.y + (b.h - size) / 2, size,
    `rgba(255,214,140,${0.86 + 0.14 * pulse})`, 'center');
}

export function drawButtons(gfx, ui, t) {
  for (const b of buttonsFor(ui)) drawButton(gfx, b, t);
}

// The keeper's chart: parchment that inks in every corridor walked.
export function drawChart(gfx, g, x, y, w, h) {
  gfx.rect(x - 6, y - 6, w + 12, h + 12, '#3a2c18');
  gfx.rect(x, y, w, h, '#d9c48f');
  gfx.rect(x, y, w, h, 'rgba(120,90,40,0.18)');
  const { cols, rows, walls } = g.maze;
  const cw = w / cols, ch = h / rows;
  for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) {
    const i = cy * cols + cx;
    if (!g.explored.has(i)) continue;
    gfx.rect(x + cx * cw, y + cy * ch, cw, ch, 'rgba(146,110,58,0.35)');
    const px = x + cx * cw, py = y + cy * ch, ink = '#4a3517';
    if (walls[i] & 1) gfx.line(px, py, px + cw, py, 1.6, ink);
    if (walls[i] & 8) gfx.line(px, py, px, py + ch, 1.6, ink);
    if (walls[i] & 2) gfx.line(px + cw, py, px + cw, py + ch, 1.6, ink);
    if (walls[i] & 4) gfx.line(px, py + ch, px + cw, py + ch, 1.6, ink);
  }
  const dot = (i, color, r) => gfx.circle(
    x + ((i % cols) + 0.5) * cw, y + (((i / cols) | 0) + 0.5) * ch, r, color);
  if (!g.keyTaken && g.explored.has(g.key)) dot(g.key, '#8a5a10', 4);
  dot(g.gate, '#7a1f1f', 4.5);
  dot(g.player, '#14324a', 4);
  gfx.ring(x + ((g.player % cols) + 0.5) * cw,
    y + (((g.player / cols) | 0) + 0.5) * ch, 7, 1.6, '#14324a');
  drawText(gfx, `CHART ${chartPct(g)}% INKED`, x + w, y - 24, 16, FOG, 'right');
}

function statLine(gfx, label, value, x, y, color = INK) {
  drawText(gfx, label, x, y, 16, FOG);
  drawText(gfx, value, x + 330, y, 17, color, 'right');
}

export function drawHud(gfx, ui, t) {
  const g = ui.game;
  const px = 896;
  drawText(gfx, `WATCH ${g.level + 1} OF 3`, px, 66, 20, BRASS);
  drawText(gfx, g.cfg.name, px, 92, 23, INK);
  drawChart(gfx, g, px + 12, 140, 330, 218);
  const sy = 392;
  // Lamp-oil timer: a brass gauge that reddens as the light dies.
  const frac = Math.max(0, g.timeLeft / g.cfg.time);
  drawText(gfx, 'LAMP OIL', px, sy, 17, FOG);
  drawText(gfx, fmtTime(g.timeLeft), px + 330, sy - 4, 26,
    g.timeLeft < 30 ? '#ff7a5c' : AMBER, 'right');
  gfx.rect(px, sy + 26, 330, 10, 'rgba(255,255,255,0.10)');
  gfx.rect(px, sy + 26, 330 * frac, 10, g.timeLeft < 30 ? '#c94f30' : BRASS);
  statLine(gfx, 'STEPS THIS WATCH', String(g.levelSteps), px, sy + 48);
  statLine(gfx, 'SCORE', String(g.score), px, sy + 74);
  statLine(gfx, 'BRASS KEY', g.hasKey ? 'IN HAND' : 'IN THE FOG', px, sy + 100,
    g.hasKey ? AMBER : FOG);
  if (g.messageT > 0 && g.message) {
    const lines = wrap(g.message, 20);
    lines.forEach((ln, i) =>
      drawText(gfx, ln, px + 165, 526 + i * 22, 17, '#ffd98c', 'center'));
  }
}

export function wrap(text, max) {
  const words = text.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > max && cur) { lines.push(cur); cur = w; }
    else cur = (cur + ' ' + w).trim();
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 3);
}

function dim(gfx, alpha = 0.62) {
  gfx.rect(0, 0, VIEW_W, VIEW_H, `rgba(4,10,18,${alpha})`);
}

export function drawTitle(gfx, ui, t) {
  dim(gfx, 0.34);
  drawText(gfx, "THE LANTERN KEEPER'S", VIEW_W / 2, 128, 64, INK, 'center', 0.13);
  drawText(gfx, 'MAZE', VIEW_W / 2, 204, 64, AMBER, 'center', 0.13);
  drawText(gfx, 'THREE FOG-BOUND HARBOUR MAZES', VIEW_W / 2, 292, 24, FOG, 'center');
  drawText(gfx, 'FIND THE BRASS KEY - OPEN THE LIGHTHOUSE GATE', VIEW_W / 2, 330, 22, INK, 'center');
  drawText(gfx, 'BEFORE THE LAMP OIL BURNS OUT', VIEW_W / 2, 362, 22, INK, 'center');
  drawText(gfx, 'ARROWS OR WASD TO WALK - H HINT - P PAUSE', VIEW_W / 2, 660, 18, FOG, 'center');
  drawButtons(gfx, ui, t);
}

export function drawHelp(gfx, ui, t) {
  dim(gfx, 0.78);
  const x = 290, y = 84, w = 700, h = 470;
  gfx.rect(x, y, w, h, 'rgba(13,26,40,0.97)');
  gfx.rect(x, y, w, 3, BRASS);
  drawText(gfx, 'HOW TO KEEP THE LIGHT', VIEW_W / 2, y + 30, 34, INK, 'center');
  const lines = [
    ['WALK', 'ARROWS / WASD, ONE QUAY STONE AT A TIME'],
    ['THE FOG', 'YOUR LANTERN SHOWS ONLY A FEW STONES'],
    ['THE CHART', 'EVERY CORRIDOR WALKED INKS ITSELF IN'],
    ['BRASS KEY', 'HIDDEN IN A DEAD END, OFF THE DIRECT ROUTE'],
    ['THE GATE', 'NORTH-EAST LIGHTHOUSE, LOCKED WITHOUT THE KEY'],
    ['LAMP OIL', 'THE TIMER. FLASKS IN THE FOG BUY +18S'],
    ['HINT', 'A GLOWING ROUTE ON THE CHART, COSTS 10S OIL'],
    ['SCORE', 'SPEED AND FEW STEPS PAY. THREE WATCHES.'],
  ];
  lines.forEach(([k, v], i) => {
    drawText(gfx, k, x + 48, y + 104 + i * 42, 20, AMBER);
    drawText(gfx, v, x + 232, y + 104 + i * 42, 19, INK);
  });
  drawButtons(gfx, ui, t);
}

export function drawOverlay(gfx, ui, t) {
  const g = ui.game;
  if (ui.phase !== 'play') return;
  if (g.paused && g.status === 'playing') {
    dim(gfx, 0.55);
    drawText(gfx, 'THE FOG WAITS', VIEW_W / 2, 300, 48, INK, 'center');
    drawText(gfx, `OIL HELD AT ${fmtTime(g.timeLeft)}`, VIEW_W / 2, 366, 22, FOG, 'center');
    drawButtons(gfx, ui, t);
    return;
  }
  if (g.status === 'playing') return;
  dim(gfx, g.status === 'complete' ? 0.58 : 0.7);
  const head = g.status === 'complete' ? 'THE LIGHT IS LIT'
    : g.status === 'failed' ? 'THE LAMP DIED' : 'GATE OPEN';
  drawText(gfx, head, VIEW_W / 2, 210, 56, g.status === 'failed' ? '#ff9a7a' : AMBER, 'center');
  drawText(gfx, g.message, VIEW_W / 2, 286, 21, INK, 'center');
  let y = 332;
  for (const c of g.cleared) {
    drawText(gfx,
      `W${c.level + 1} ${LEVELS[c.level].name} - ${c.steps} STEPS - ${fmtTime(c.timeLeft)} OIL - CHART ${c.chart}% - +${c.gained}`,
      VIEW_W / 2, y, 18, FOG, 'center');
    y += 34;
  }
  drawText(gfx, `TOTAL SCORE ${g.score} - ${g.totalSteps} STEPS - ${g.hintsUsed} HINTS`,
    VIEW_W / 2, y + 8, 24, INK, 'center');
  drawButtons(gfx, ui, t);
}

export { textWidth };
