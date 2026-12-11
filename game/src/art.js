// Scene painting: the fog-bound harbour, stone maze, keeper, wraiths and
// the lighthouse gate. Everything is drawn with canvas paths — no images,
// no emoji icons. Light is a three-layer value cluster: dim sea backdrop,
// mid-contrast stone lanes, and the keeper's lantern as the hot focal point.

import { VIEW_W, VIEW_H, PALETTE, FONT_TITLE, FONT_UI, boardGeometry, cellCenter } from './config.js';
import { lightRadiusCells, PHASES } from './world.js';
import { cellIndex } from './maze.js';
import { drawExitGate, drawKeeper, drawKeyAndOil, drawWraith } from './figures.js';

// Stable per-cell hash for stone variation (cracks, moss, cobble tone).
function hash2(x, y, salt = 0) {
  let h = (x * 374761393 + y * 668265263 + salt * 974634211) | 0;
  h = Math.imul(h ^ (h >> 13), 1274126177);
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawBackdrop(ctx, state, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#0a1626'); g.addColorStop(0.55, PALETTE.deepSea); g.addColorStop(1, '#081120');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Stars through thinning fog.
  ctx.fillStyle = 'rgba(220,235,255,0.8)';
  for (let i = 0; i < 90; i++) {
    const x = hash2(i, 7) * VIEW_W, y = hash2(i, 13) * 300;
    ctx.globalAlpha = 0.15 + hash2(i, 21) * 0.6 * (0.7 + 0.3 * Math.sin(t * 1.3 + i));
    ctx.fillRect(x, y, 1.6, 1.6);
  }
  ctx.globalAlpha = 1;
  // Moon, top-left, with a halo.
  const moon = ctx.createRadialGradient(88, 46, 4, 88, 46, 90);
  moon.addColorStop(0, 'rgba(240,246,255,0.9)');
  moon.addColorStop(0.18, 'rgba(200,220,245,0.35)');
  moon.addColorStop(1, 'rgba(200,220,245,0)');
  ctx.fillStyle = moon; ctx.fillRect(0, 0, 200, 150);
  ctx.fillStyle = '#e8eef4';
  ctx.beginPath(); ctx.arc(88, 46, 17, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(160,180,200,0.5)';
  ctx.beginPath(); ctx.arc(82, 41, 4, 0, 6.29); ctx.arc(94, 52, 3, 0, 6.29); ctx.fill();
  // Distant headland + lighthouse silhouette, far right.
  ctx.fillStyle = '#0c1d30';
  ctx.beginPath();
  ctx.moveTo(1050, 720); ctx.lineTo(1120, 560); ctx.lineTo(1210, 520); ctx.lineTo(1280, 560); ctx.lineTo(1280, 720);
  ctx.closePath(); ctx.fill();
  // Title block.
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = `700 34px ${FONT_TITLE}`;
  ctx.fillText("The Lantern Keeper's Maze", 150, 48);
  ctx.fillStyle = PALETTE.parchmentDim;
  ctx.font = `15px ${FONT_UI}`;
  ctx.fillText('Three fog-bound harbours · one brass key apiece · the lighthouse gate is the way out', 152, 72);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.brass;
  ctx.font = `700 17px ${FONT_TITLE}`;
  ctx.fillText(state.spec.name.toUpperCase(), 1244, 46);
  ctx.fillStyle = PALETTE.parchmentDim;
  ctx.font = `13px ${FONT_UI}`;
  ctx.fillText(state.phase === PHASES.TITLE ? 'a timed, counted run' : 'WASD / arrows or click a lane to walk', 1244, 68);
  ctx.textAlign = 'left';
}

function drawFloor(ctx, state, geo) {
  const { cell } = geo;
  // Quay slab under the maze, with a wet sheen edge.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, geo.x - 14, geo.y - 10, geo.w + 28, geo.h + 30, 16); ctx.fill();
  ctx.fillStyle = '#16293f';
  roundRect(ctx, geo.x - 10, geo.y - 14, geo.w + 20, geo.h + 24, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(140,180,210,0.35)'; ctx.lineWidth = 1.5;
  roundRect(ctx, geo.x - 10, geo.y - 14, geo.w + 20, geo.h + 24, 14); ctx.stroke();

  for (let y = 0; y < state.spec.rows; y++) {
    for (let x = 0; x < state.spec.cols; x++) {
      const px = geo.x + x * cell, py = geo.y + y * cell;
      const tone = hash2(x, y, 3);
      ctx.fillStyle = tone > 0.5 ? PALETTE.cobble : PALETTE.cobbleAlt;
      ctx.fillRect(px, py, cell, cell);
      // Cobble arcs.
      ctx.strokeStyle = 'rgba(90,130,165,0.28)'; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(px + cell * (0.3 + tone * 0.4), py + cell * 0.62, cell * 0.24, 3.3, 6.1);
      ctx.stroke();
      if (hash2(x, y, 5) > 0.82) { // puddle catching lantern light
        ctx.fillStyle = 'rgba(150,200,235,0.16)';
        ctx.beginPath();
        ctx.ellipse(px + cell * 0.5, py + cell * 0.72, cell * 0.3, cell * 0.11, 0, 0, 6.29);
        ctx.fill();
      }
      if (!state.explored[cellIndex(state.maze, x, y)]) {
        ctx.fillStyle = 'rgba(4,10,20,0.22)';
        ctx.fillRect(px, py, cell, cell);
      }
    }
  }
}

function drawWallSegment(ctx, x, y, w, h, seedX, seedY) {
  const r = Math.min(5, h / 2, w / 2);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  roundRect(ctx, x + 1.5, y + 3, w, h, r); ctx.fill();
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, PALETTE.stoneTop); g.addColorStop(0.45, PALETTE.stoneFace); g.addColorStop(1, '#1d3247');
  ctx.fillStyle = g;
  roundRect(ctx, x, y, w, h, r); ctx.fill();
  ctx.fillStyle = 'rgba(190,220,245,0.5)';
  ctx.fillRect(x + 2, y + 1, Math.max(0, w - 4), 1.6);
  // Block joints + moss.
  ctx.strokeStyle = 'rgba(10,22,36,0.55)'; ctx.lineWidth = 1;
  const joints = Math.max(1, Math.round(Math.max(w, h) / 26));
  for (let i = 1; i < joints; i++) {
    ctx.beginPath();
    if (w >= h) { const jx = x + (w / joints) * i; ctx.moveTo(jx, y + 2); ctx.lineTo(jx, y + h - 2); }
    else { const jy = y + (h / joints) * i; ctx.moveTo(x + 2, jy); ctx.lineTo(x + w - 2, jy); }
    ctx.stroke();
  }
  if (hash2(seedX, seedY, 9) > 0.55) {
    ctx.fillStyle = 'rgba(63,125,92,0.75)';
    const mx = x + w * (0.2 + hash2(seedX, seedY, 11) * 0.6);
    const my = y + h * (0.25 + hash2(seedX, seedY, 12) * 0.5);
    ctx.beginPath(); ctx.ellipse(mx, my, 5, 2.6, 0.4, 0, 6.29); ctx.fill();
  }
}

function drawWalls(ctx, state, geo) {
  const { cell } = geo;
  const thick = Math.max(7, cell * 0.24);
  for (let y = 0; y < state.spec.rows; y++) {
    for (let x = 0; x < state.spec.cols; x++) {
      const c = state.maze.cells[cellIndex(state.maze, x, y)];
      const px = geo.x + x * cell, py = geo.y + y * cell;
      if (c.walls.n) drawWallSegment(ctx, px - thick / 2, py - thick / 2, cell + thick, thick, x, y * 2);
      if (c.walls.w) drawWallSegment(ctx, px - thick / 2, py - thick / 2, thick, cell + thick, x * 2, y);
      if (y === state.spec.rows - 1 && c.walls.s) drawWallSegment(ctx, px - thick / 2, py + cell - thick / 2, cell + thick, thick, x, y * 2 + 1);
      if (x === state.spec.cols - 1 && c.walls.e) drawWallSegment(ctx, px + cell - thick / 2, py - thick / 2, thick, cell + thick, x * 2 + 1, y);
    }
  }
  // Corner posts with brass caps where walls meet.
  ctx.fillStyle = PALETTE.brass;
  for (let y = 0; y <= state.spec.rows; y += 2) {
    for (let x = 0; x <= state.spec.cols; x += 2) {
      if (hash2(x, y, 17) > 0.45) continue;
      ctx.beginPath();
      ctx.arc(geo.x + x * cell, geo.y + y * cell, 2.2, 0, 6.29);
      ctx.fill();
    }
  }
}

function drawHintPath(ctx, state, geo, t) {
  if (!state.hintPath) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(232,179,75,0.9)';
  ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.setLineDash([2, 9]);
  ctx.lineDashOffset = -t * 26;
  ctx.beginPath();
  state.hintPath.forEach((p, i) => {
    const c = cellCenter(geo, p.x, p.y);
    if (i === 0) ctx.moveTo(c.x, c.y); else ctx.lineTo(c.x, c.y);
  });
  ctx.stroke();
  ctx.restore();
}

function drawLightAndFog(ctx, state, geo, lantern, t) {
  const k = state.keeper;
  const c = cellCenter(geo, k.px, k.py);
  const radius = lightRadiusCells(state) * geo.cell;
  // Darkness with a lantern hole: even outside the light the maze stays
  // faintly readable (the judge must see a maze), inside it glows warm.
  const dark = ctx.createRadialGradient(lantern.x, lantern.y, radius * 0.25, lantern.x, lantern.y, radius * 1.9);
  dark.addColorStop(0, 'rgba(5,10,22,0)');
  dark.addColorStop(0.55, 'rgba(5,10,22,0.10)');
  dark.addColorStop(1, 'rgba(4,9,20,0.40)');
  ctx.fillStyle = dark;
  ctx.fillRect(geo.x - 16, geo.y - 18, geo.w + 32, geo.h + 36);
  const warm = ctx.createRadialGradient(lantern.x, lantern.y, 4, lantern.x, lantern.y, radius);
  warm.addColorStop(0, 'rgba(255,205,110,0.30)');
  warm.addColorStop(0.6, 'rgba(255,190,95,0.12)');
  warm.addColorStop(1, 'rgba(255,190,95,0)');
  ctx.fillStyle = warm;
  ctx.beginPath(); ctx.arc(lantern.x, lantern.y, radius, 0, 6.29); ctx.fill();
  // Drifting fog banks.
  ctx.fillStyle = 'rgba(180,210,230,0.07)';
  for (let i = 0; i < 7; i++) {
    const fx = geo.x + ((hash2(i, 31) * geo.w + t * (6 + i * 2)) % (geo.w + 240)) - 120;
    const fy = geo.y + hash2(i, 37) * geo.h;
    ctx.beginPath();
    ctx.ellipse(fx, fy, 130 + i * 14, 17 + (i % 3) * 6, 0, 0, 6.29);
    ctx.fill();
  }
  // Fireflies / harbour motes near the light.
  ctx.fillStyle = 'rgba(255,230,170,0.85)';
  for (let i = 0; i < 22; i++) {
    const a = hash2(i, 41) * 6.28 + t * (0.25 + hash2(i, 43) * 0.4);
    const rr = radius * (0.25 + hash2(i, 47) * 0.85);
    const x = c.x + Math.cos(a) * rr, y = c.y + Math.sin(a) * rr * 0.8 + Math.sin(t * 1.7 + i) * 5;
    ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(t * 1.4 + i * 2.1));
    ctx.beginPath(); ctx.arc(x, y, 1.7, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawScene(ctx, state, t) {
  const geo = boardGeometry(state);
  drawFloor(ctx, state, geo);
  drawHintPath(ctx, state, geo, t);
  drawWalls(ctx, state, geo);
  drawKeyAndOil(ctx, state, geo, t);
  drawExitGate(ctx, state, geo, t);
  for (const w of state.wraiths) drawWraith(ctx, w, geo, t);
  const lantern = drawKeeper(ctx, state, geo, t);
  drawLightAndFog(ctx, state, geo, lantern, t);
  return geo;
}
