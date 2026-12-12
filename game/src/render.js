// The fog-bound harbour itself: stone quays, a lantern's small circle of
// light, the brass key, oil flasks, and the lighthouse gate whose beam
// sweeps the murk. One theme throughout: fog, harbour stone, brass, amber.

import { drawText } from './font.js';
import { fogRadius } from './engine.js';
import { drawHud, drawButtons, drawTitle, drawHelp, drawOverlay, INK, BRASS, AMBER, FOG } from './panels.js';
import { VIEW_W, VIEW_H } from './ui.js';

const BOARD = { x: 16, y: 68, w: 848, h: 636 };

function hash(i) { return ((i * 2654435761) >>> 0) % 100; }

function drawSea(gfx, t) {
  for (let i = 0; i < 24; i++) {
    const f = i / 24;
    gfx.rect(0, f * VIEW_H, VIEW_W, VIEW_H / 24 + 1,
      `rgb(${6 + f * 8},${16 + f * 14},${26 + f * 18})`);
  }
  // Distant harbour silhouettes and moored masts along the bottom edge.
  gfx.poly([[0, 720], [0, 688], [120, 688], [150, 664], [300, 664], [330, 690],
    [520, 690], [560, 668], [760, 668], [800, 692], [1280, 692], [1280, 720]],
    'rgba(4,10,17,0.85)');
  for (const mx of [180, 430, 690, 1010, 1180]) {
    gfx.line(mx, 692, mx, 640 + Math.sin(t * 0.7 + mx) * 2, 2, 'rgba(4,10,17,0.9)');
    gfx.line(mx, 648, mx + 22, 686, 1.4, 'rgba(4,10,17,0.7)');
  }
  for (let i = 0; i < 40; i++) { // harbour lights in the murk
    const x = (hash(i * 7) / 100) * VIEW_W, y = 640 + (hash(i * 13) / 100) * 60;
    gfx.circle(x, y, 1.6, `rgba(255,184,77,${0.25 + 0.2 * Math.sin(t * 2 + i)})`);
  }
}

function cellGeom(g) {
  const { cols, rows } = g.maze;
  const s = Math.min(BOARD.w / cols, BOARD.h / rows);
  return { s, ox: BOARD.x + (BOARD.w - s * cols) / 2, oy: BOARD.y + (BOARD.h - s * rows) / 2 };
}

function drawKey(gfx, cx, cy, s, t) {
  const bob = Math.sin(t * 3) * s * 0.04;
  gfx.glow(cx, cy + bob, s * 0.85, 'rgba(255,190,80,0.5)', 'rgba(255,190,80,0)');
  gfx.ring(cx - s * 0.16, cy + bob, s * 0.17, Math.max(2, s * 0.09), '#e0aa4e');
  gfx.line(cx - s * 0.02, cy + bob, cx + s * 0.34, cy + bob, Math.max(2, s * 0.09), '#e0aa4e');
  gfx.line(cx + s * 0.24, cy + bob, cx + s * 0.24, cy + bob + s * 0.16, Math.max(2, s * 0.08), '#e0aa4e');
  gfx.line(cx + s * 0.34, cy + bob, cx + s * 0.34, cy + bob + s * 0.2, Math.max(2, s * 0.08), '#e0aa4e');
}

function drawFlask(gfx, cx, cy, s, t) {
  gfx.glow(cx, cy, s * 0.7, 'rgba(255,160,60,0.42)', 'rgba(255,160,60,0)');
  gfx.rect(cx - s * 0.13, cy - s * 0.05, s * 0.26, s * 0.34, '#8a5a20');
  gfx.rect(cx - s * 0.13, cy + s * 0.08, s * 0.26, s * 0.21, AMBER);
  gfx.rect(cx - s * 0.06, cy - s * 0.22, s * 0.12, s * 0.17, '#5c3d14');
  gfx.circle(cx, cy - s * 0.3 + Math.sin(t * 4 + cx) * 1.5, s * 0.05, '#ffd98c');
}

function drawLighthouse(gfx, cx, cy, s, t, open) {
  // Sweeping beam first, so the tower stands in front of it.
  const ang = t * 0.45;
  for (const a of [ang, ang + Math.PI]) {
    const ex = cx + Math.cos(a) * s * 9, ey = cy - s * 0.42 + Math.sin(a) * s * 2.4;
    gfx.poly([[cx, cy - s * 0.42], [ex, ey - s * 0.9], [ex, ey + s * 0.9]],
      'rgba(255,214,140,0.10)');
  }
  const w = s * 0.52;
  gfx.poly([[cx - w / 2, cy + s * 0.48], [cx - w * 0.32, cy - s * 0.3],
    [cx + w * 0.32, cy - s * 0.3], [cx + w / 2, cy + s * 0.48]], '#d8d2c4');
  gfx.poly([[cx - w * 0.44, cy + s * 0.14], [cx - w * 0.38, cy - s * 0.08],
    [cx + w * 0.38, cy - s * 0.08], [cx + w * 0.44, cy + s * 0.14]], '#8a3324');
  gfx.rect(cx - w * 0.34, cy - s * 0.52, w * 0.68, s * 0.24, '#22384a');
  gfx.glow(cx, cy - s * 0.4, s * 0.95, 'rgba(255,220,150,0.75)', 'rgba(255,220,150,0)');
  gfx.circle(cx, cy - s * 0.4, s * 0.13, '#ffe9b0');
  gfx.poly([[cx - w * 0.42, cy - s * 0.52], [cx, cy - s * 0.78], [cx + w * 0.42, cy - s * 0.52]], '#16283a');
  // The brass gate door at the tower's foot.
  gfx.rect(cx - s * 0.14, cy + s * 0.14, s * 0.28, s * 0.34, open ? '#3d2c10' : '#6e4f16');
  gfx.ring(cx, cy + s * 0.3, s * 0.055, 2, open ? AMBER : '#2c1e08');
}

function drawKeeper(gfx, cx, cy, s, facing, t) {
  const bob = Math.sin(t * 5) * s * 0.02;
  gfx.glow(cx, cy, s * 1.5, 'rgba(255,184,77,0.34)', 'rgba(255,184,77,0)');
  gfx.poly([[cx - s * 0.24, cy + s * 0.42], [cx - s * 0.13, cy - s * 0.12],
    [cx + s * 0.13, cy - s * 0.12], [cx + s * 0.24, cy + s * 0.42]], '#1d3a52');
  gfx.poly([[cx - s * 0.24, cy + s * 0.42], [cx, cy - s * 0.2], [cx + s * 0.24, cy + s * 0.42]],
    'rgba(201,151,63,0.25)');
  gfx.circle(cx, cy - s * 0.24 + bob, s * 0.15, '#d9b48c');
  gfx.poly([[cx - s * 0.2, cy - s * 0.3 + bob], [cx, cy - s * 0.52 + bob],
    [cx + s * 0.2, cy - s * 0.3 + bob]], '#122636'); // sou'wester hat
  const dirs = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const [dx, dy] = dirs[facing];
  const hx = cx + dx * s * 0.34, hy = cy + dy * s * 0.2 + s * 0.05;
  gfx.line(cx, cy - s * 0.05, hx, hy, Math.max(2, s * 0.08), '#1d3a52');
  gfx.rect(hx - s * 0.09, hy - s * 0.02, s * 0.18, s * 0.24, '#3a2c18');
  gfx.circle(hx, hy + s * 0.1, s * 0.07, '#ffe9b0');
  gfx.glow(hx, hy + s * 0.1, s * 0.55, 'rgba(255,200,100,0.6)', 'rgba(255,200,100,0)');
}

function drawBoard(gfx, g, t) {
  const { cols, rows, walls } = g.maze;
  const { s, ox, oy } = cellGeom(g);
  gfx.rect(ox - 10, oy - 10, s * cols + 20, s * rows + 20, 'rgba(8,18,30,0.9)');
  gfx.rect(ox - 10, oy - 10, s * cols + 20, 3, BRASS);
  const px = g.player % cols, py = (g.player / cols) | 0;
  const fogR = fogRadius(g);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = y * cols + x;
    const cx = ox + x * s, cy = oy + y * s;
    const shade = hash(i) % 3;
    gfx.rect(cx, cy, s, s, ['#1e3448', '#1a2f42', '#223a50'][shade]);
    if (hash(i * 3) < 22) gfx.line(cx + s * 0.15, cy + s * 0.8, cx + s * 0.85, cy + s * 0.8, 1, 'rgba(159,180,192,0.10)');
  }
  // Hint route: dotted brass thread through the fog.
  if (g.hintPath.length > 1) {
    for (let k = 1; k < g.hintPath.length; k++) {
      const i = g.hintPath[k];
      const cx = ox + ((i % cols) + 0.5) * s, cy = oy + (((i / cols) | 0) + 0.5) * s;
      gfx.circle(cx, cy, Math.max(2, s * 0.09), `rgba(255,214,140,${0.45 + 0.35 * Math.sin(t * 5 - k)})`);
    }
  }
  const centre = (i) => [ox + ((i % cols) + 0.5) * s, oy + (((i / cols) | 0) + 0.5) * s];
  for (const lamp of g.lamps) { const [cx, cy] = centre(lamp); drawFlask(gfx, cx, cy, s, t); }
  if (!g.keyTaken) { const [cx, cy] = centre(g.key); drawKey(gfx, cx, cy, s, t); }
  { const [cx, cy] = centre(g.gate); drawLighthouse(gfx, cx, cy, s, t, g.hasKey); }
  // Stone walls with a brass-lit top edge.
  const wallW = Math.max(3, s * 0.16);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = y * cols + x, cx = ox + x * s, cy = oy + y * s;
    if (walls[i] & 1) { gfx.line(cx, cy, cx + s, cy, wallW, '#3d607c'); gfx.line(cx, cy - wallW * 0.3, cx + s, cy - wallW * 0.3, 1.4, 'rgba(201,151,63,0.65)'); }
    if (walls[i] & 8) { gfx.line(cx, cy, cx, cy + s, wallW, '#3d607c'); gfx.line(cx - wallW * 0.3, cy, cx - wallW * 0.3, cy + s, 1.4, 'rgba(201,151,63,0.45)'); }
    if (x === cols - 1 && (walls[i] & 2)) gfx.line(cx + s, cy, cx + s, cy + s, wallW, '#3d607c');
    if (y === rows - 1 && (walls[i] & 4)) gfx.line(cx, cy + s, cx + s, cy + s, wallW, '#3d607c');
  }
  // Fog: darkness by distance, explored stones stay dimly charted.
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = y * cols + x;
    const d = Math.hypot(x - px, y - py);
    let a = Math.max(0, Math.min(0.84, (d - fogR * 0.55) / (fogR * 0.95)));
    if (g.explored.has(i)) a = Math.min(a, 0.34);
    if (a > 0.02) gfx.rect(ox + x * s, oy + y * s, s, s, `rgba(7,14,24,${a})`);
  }
  for (let k = 0; k < 7; k++) { // drifting fog wisps
    const wx = ox + ((hash(k * 31) / 100 + t * 0.008 * (k % 3 + 1)) % 1) * s * cols;
    const wy = oy + (hash(k * 47) / 100) * s * rows;
    for (let j = 0; j < 4; j++) {
      gfx.circle(wx + j * s * 0.7, wy + Math.sin(t + k + j) * 3, s * (0.8 - j * 0.14),
        'rgba(159,180,192,0.055)');
    }
  }
  const [kx, ky] = centre(g.player);
  drawKeeper(gfx, kx, ky, s, g.facing, t);
  if (g.flash > 0) gfx.rect(0, 0, VIEW_W, VIEW_H, `rgba(255,200,110,${g.flash * 0.16})`);
}

export function drawScene(gfx, ui, t) {
  drawSea(gfx, t);
  drawText(gfx, "THE LANTERN KEEPER'S MAZE", 16, 14, 30, INK);
  drawText(gfx, ui.phase === 'play'
    ? (ui.game.hasKey ? 'CARRY THE KEY TO THE LIGHTHOUSE GATE' : 'FIND THE BRASS KEY IN THE FOG')
    : 'A HARBOUR OF FOG AND BRASS', 16, 50, 16, FOG);
  drawBoard(gfx, ui.game, t);
  gfx.rect(880, 58, 384, 646, 'rgba(10,22,34,0.72)');
  gfx.rect(880, 58, 3, 646, 'rgba(201,151,63,0.6)');
  if (ui.phase === 'play') {
    drawHud(gfx, ui, t);
    if (!ui.game.paused && ui.game.status === 'playing') drawButtons(gfx, ui, t);
    drawOverlay(gfx, ui, t);
  } else if (ui.phase === 'title') {
    drawHud(gfx, ui, t);
    drawTitle(gfx, ui, t);
  } else {
    drawHud(gfx, ui, t);
    drawHelp(gfx, ui, t);
  }
}
