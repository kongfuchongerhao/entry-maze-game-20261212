// The right rail and the overlays: the keeper's chart (a minimap that fills
// in cell by cell as you walk), the run ledger (clock, step counter, oil,
// key, hints), every button in the game, and the title / help / pause /
// harbour-cleared / run-complete panels. Button rectangles are defined here
// once and shared by painting and mouse input, so no button can be drawn
// without being clickable (the dead-button trap).

import { VIEW_W, VIEW_H, RAIL, PALETTE, FONT_TITLE, FONT_UI, FONT_NUM, OIL_MAX, LEVELS } from './config.js';
import { PHASES, exploredFraction, formatTime } from './world.js';
import { drawOverlays } from './panels.js';
import { cellIndex } from './maze.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const RAIL_BUTTONS = [
  { id: 'hint', label: 'Chart Hint' },
  { id: 'pause', label: 'Pause' },
  { id: 'restart', label: 'Restart' },
  { id: 'help', label: 'How to Play' },
];

// Every clickable button for the current phase, with its rectangle.
export function buttonsFor(state) {
  const out = [];
  const railY = RAIL.y + RAIL.h - 118;
  const railLive = state.phase === PHASES.PLAY || state.phase === PHASES.PAUSED;
  RAIL_BUTTONS.forEach((b, i) => {
    if (!railLive) return;
    if (state.phase === PHASES.PAUSED && (b.id === 'hint' || b.id === 'help')) return;
    out.push({
      id: b.id,
      label: b.id === 'pause' && state.phase === PHASES.PAUSED ? 'Resume' : b.label,
      x: RAIL.x + (i % 2) * 156, y: railY + Math.floor(i / 2) * 56, w: 148, h: 48,
      primary: false,
    });
  });
  const cx = VIEW_W / 2;
  if (state.phase === PHASES.TITLE) {
    out.push({ id: 'start', label: 'Light the Lantern — Start', x: cx - 190, y: 486, w: 380, h: 56, primary: true });
    out.push({ id: 'help', label: 'How to Play', x: cx - 130, y: 556, w: 260, h: 46, primary: false });
  } else if (state.phase === PHASES.HELP) {
    out.push({ id: 'back', label: 'Back', x: cx - 110, y: 584, w: 220, h: 50, primary: true });
  } else if (state.phase === PHASES.PAUSED) {
    out.push({ id: 'pause', label: 'Resume the Run', x: cx - 170, y: 400, w: 340, h: 54, primary: true });
    out.push({ id: 'restart', label: 'Restart Harbour', x: cx - 150, y: 468, w: 300, h: 48, primary: false });
  } else if (state.phase === PHASES.LEVEL_DONE) {
    out.push({ id: 'next', label: 'On to the Next Harbour', x: cx - 200, y: 470, w: 400, h: 56, primary: true });
  } else if (state.phase === PHASES.WON) {
    out.push({ id: 'again', label: 'Play Again — New Fog', x: cx - 190, y: 566, w: 380, h: 54, primary: true });
  }
  return out;
}

function drawButton(ctx, b, hoverId, t) {
  const hover = hoverId === b.id && b.x > 900 || (hoverId === b.id && b.primary);
  const g = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
  if (b.primary) { g.addColorStop(0, '#f0c25e'); g.addColorStop(1, '#c98f2e'); }
  else { g.addColorStop(0, '#24425e'); g.addColorStop(1, '#182f47'); }
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  roundRect(ctx, b.x, b.y + 3, b.w, b.h, 10); ctx.fill();
  ctx.fillStyle = g;
  roundRect(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
  ctx.strokeStyle = b.primary ? '#ffe1a0' : 'rgba(150,190,220,0.55)';
  ctx.lineWidth = hover ? 2.4 : 1.4;
  roundRect(ctx, b.x, b.y, b.w, b.h, 10); ctx.stroke();
  if (b.primary) { // lantern glow breathing behind the main call to action
    const glow = ctx.createRadialGradient(b.x + b.w / 2, b.y + b.h / 2, 6, b.x + b.w / 2, b.y + b.h / 2, b.w * 0.62);
    glow.addColorStop(0, `rgba(255,205,110,${0.16 + 0.07 * Math.sin(t * 2.6)})`);
    glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(b.x - 60, b.y - 40, b.w + 120, b.h + 80);
  }
  ctx.fillStyle = b.primary ? '#2c1e08' : PALETTE.parchment;
  ctx.font = `700 ${b.primary ? 19 : 16}px ${FONT_UI}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
}

function drawChart(ctx, state, t) {
  const x = RAIL.x, y = RAIL.y, w = RAIL.w, h = 252;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  roundRect(ctx, x, y + 4, w, h, 12); ctx.fill();
  const parch = ctx.createLinearGradient(x, y, x + w, y + h);
  parch.addColorStop(0, '#e9dcc0'); parch.addColorStop(1, '#d8c69e');
  ctx.fillStyle = parch;
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 2;
  roundRect(ctx, x + 5, y + 5, w - 10, h - 10, 9); ctx.stroke();
  ctx.fillStyle = '#4a3a20';
  ctx.font = `700 16px ${FONT_TITLE}`;
  ctx.fillText("KEEPER'S CHART", x + 16, y + 28);
  ctx.font = `13px ${FONT_UI}`;
  ctx.fillStyle = '#6a5636';
  const pct = Math.round(exploredFraction(state) * 100);
  ctx.fillText(`inked in as you walk — ${pct}% charted`, x + 16, y + 48);

  const mx = x + 16, my = y + 60, mw = w - 32, mh = h - 76;
  const cell = Math.min(mw / state.spec.cols, mh / state.spec.rows);
  const ox = mx + (mw - cell * state.spec.cols) / 2;
  const oy = my + (mh - cell * state.spec.rows) / 2;
  ctx.fillStyle = 'rgba(90,70,45,0.16)';
  ctx.fillRect(ox, oy, cell * state.spec.cols, cell * state.spec.rows);
  for (let cy = 0; cy < state.spec.rows; cy++) {
    for (let cx = 0; cx < state.spec.cols; cx++) {
      if (!state.explored[cellIndex(state.maze, cx, cy)]) continue;
      const px = ox + cx * cell, py = oy + cy * cell;
      ctx.fillStyle = 'rgba(255,250,235,0.75)';
      ctx.fillRect(px, py, cell, cell);
      const c = state.maze.cells[cellIndex(state.maze, cx, cy)];
      ctx.strokeStyle = '#4a3a20'; ctx.lineWidth = Math.max(1.2, cell * 0.16);
      ctx.beginPath();
      if (c.walls.n) { ctx.moveTo(px, py); ctx.lineTo(px + cell, py); }
      if (c.walls.w) { ctx.moveTo(px, py); ctx.lineTo(px, py + cell); }
      if (c.walls.s) { ctx.moveTo(px, py + cell); ctx.lineTo(px + cell, py + cell); }
      if (c.walls.e) { ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell); }
      ctx.stroke();
    }
  }
  const dot = (cx, cy, r, colour) => {
    ctx.fillStyle = colour;
    ctx.beginPath(); ctx.arc(ox + (cx + 0.5) * cell, oy + (cy + 0.5) * cell, r, 0, 6.29); ctx.fill();
  };
  // The gate is always marked on the chart (a way out worth finding);
  // the key only once your own eyes have found its lane.
  dot(state.exit.x, state.exit.y, Math.max(3.4, cell * 0.34), '#1d8a68');
  ctx.strokeStyle = '#1d8a68'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(ox + (state.exit.x + 0.5) * cell, oy + (state.exit.y + 0.5) * cell,
    Math.max(5, cell * 0.5) + Math.sin(t * 3) * 1.4, 0, 6.29);
  ctx.stroke();
  if (!state.key.taken && state.explored[cellIndex(state.maze, state.key.x, state.key.y)]) {
    dot(state.key.x, state.key.y, Math.max(3, cell * 0.3), '#b57f1e');
  }
  for (const oil of state.oils) {
    if (!oil.taken && state.explored[cellIndex(state.maze, oil.x, oil.y)]) {
      dot(oil.x, oil.y, Math.max(2.2, cell * 0.2), '#d98a2b');
    }
  }
  const k = state.keeper;
  dot(k.px, k.py, Math.max(3.6, cell * 0.36), '#c94f42');
  ctx.strokeStyle = '#fff3cf'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(ox + (k.px + 0.5) * cell, oy + (k.py + 0.5) * cell, Math.max(3.6, cell * 0.36), 0, 6.29); ctx.stroke();
}

function ledgerRow(ctx, x, y, label, value, valueColour = PALETTE.parchment) {
  ctx.fillStyle = PALETTE.parchmentDim;
  ctx.font = `700 12px ${FONT_UI}`;
  ctx.fillText(label, x, y);
  ctx.fillStyle = valueColour;
  ctx.font = `700 21px ${FONT_NUM}`;
  ctx.textAlign = 'right';
  ctx.fillText(value, x + RAIL.w - 32, y + 1);
  ctx.textAlign = 'left';
}

function drawLedger(ctx, state) {
  const x = RAIL.x, y = RAIL.y + 266, w = RAIL.w, h = 190;
  ctx.fillStyle = 'rgba(13,27,46,0.88)';
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(150,190,220,0.4)'; ctx.lineWidth = 1.4;
  roundRect(ctx, x, y, w, h, 12); ctx.stroke();
  ctx.fillStyle = PALETTE.brass;
  ctx.font = `700 15px ${FONT_TITLE}`;
  ctx.fillText('THE RUN, TIMED & COUNTED', x + 16, y + 28);
  ledgerRow(ctx, x + 16, y + 58, 'CLOCK', formatTime(state.totalTime));
  ledgerRow(ctx, x + 16, y + 88, 'STEPS', String(state.totalSteps));
  ledgerRow(ctx, x + 16, y + 118, 'HARBOUR', `${state.levelIndex + 1} / ${LEVELS.length}`);
  ledgerRow(ctx, x + 16, y + 148, 'SCORE', String(state.score), PALETTE.brass);
  // Oil bar + key/hint pips along the bottom of the ledger.
  const k = state.keeper;
  ctx.fillStyle = PALETTE.parchmentDim;
  ctx.font = `700 12px ${FONT_UI}`;
  ctx.fillText('LAMP OIL', x + 16, y + 172);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x + 92, y + 162, 110, 11, 5); ctx.fill();
  const oilFrac = k.oil / OIL_MAX;
  ctx.fillStyle = oilFrac < 0.25 ? '#c94f42' : '#e8b34b';
  if (oilFrac > 0.01) { roundRect(ctx, x + 92, y + 162, Math.max(8, 110 * oilFrac), 11, 5); ctx.fill(); }
  ctx.fillStyle = k.hasKey ? PALETTE.brass : 'rgba(184,168,136,0.45)';
  ctx.font = `700 13px ${FONT_UI}`;
  ctx.fillText(k.hasKey ? 'KEY HELD' : 'NO KEY', x + 214, y + 172);
  ctx.fillStyle = PALETTE.parchmentDim;
  ctx.font = `12px ${FONT_UI}`;
  ctx.textAlign = 'right';
  ctx.fillText(`hints left ${state.hintsLeft}`, x + w - 32, y + 134);
  ctx.textAlign = 'left';
}

function drawMessage(ctx, state) {
  if (!state.message || state.messageT <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, state.messageT / 0.8);
  ctx.font = `600 17px ${FONT_UI}`;
  const w = ctx.measureText(state.message).width + 44;
  const x = 36 + (876 - w) / 2, y = 700 - 34;
  ctx.fillStyle = 'rgba(8,18,32,0.88)';
  roundRect(ctx, x, y, w, 34, 17); ctx.fill();
  ctx.strokeStyle = 'rgba(232,179,75,0.6)'; ctx.lineWidth = 1.2;
  roundRect(ctx, x, y, w, 34, 17); ctx.stroke();
  ctx.fillStyle = PALETTE.parchment;
  ctx.textAlign = 'center';
  ctx.fillText(state.message, x + w / 2, y + 22);
  ctx.restore();
  ctx.textAlign = 'left';
}

export function drawHud(ctx, state, hoverId, t) {
  drawChart(ctx, state, t);
  drawLedger(ctx, state);
  drawMessage(ctx, state);
  drawOverlays(ctx, state, t);
  for (const b of buttonsFor(state)) drawButton(ctx, b, hoverId, t);
}
