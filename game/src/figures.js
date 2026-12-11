// The figures that live in the lanes: the lighthouse gate (the marked way
// out), the brass key and oil flasks, the fog wraiths, and the lantern
// keeper himself — sou'wester, scarf, oilskin coat and a caged flame.
// Silhouettes are deliberately asymmetric so each reads at a glance.

import { PALETTE, FONT_UI } from './config.js';
import { cellCenter } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawExitGate(ctx, state, geo, t) {
  const c = cellCenter(geo, state.exit.x, state.exit.y);
  const cell = geo.cell;
  const open = state.keeper.hasKey;
  // Beacon beam sweeping from the gate tower.
  const beamA = -0.9 + Math.sin(t * 0.55) * 0.85;
  const beam = ctx.createRadialGradient(c.x, c.y - cell * 0.7, 4, c.x, c.y - cell * 0.7, cell * 5.2);
  beam.addColorStop(0, 'rgba(127,227,192,0.30)');
  beam.addColorStop(1, 'rgba(127,227,192,0)');
  ctx.save();
  ctx.translate(c.x, c.y - cell * 0.7); ctx.rotate(beamA);
  ctx.fillStyle = beam;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(cell * 5.2, -cell * 0.75); ctx.lineTo(cell * 5.2, cell * 0.75); ctx.closePath(); ctx.fill();
  ctx.restore();
  // Glow pool on the stones.
  const pool = ctx.createRadialGradient(c.x, c.y, 2, c.x, c.y, cell * 1.15);
  pool.addColorStop(0, open ? 'rgba(127,227,192,0.55)' : 'rgba(127,227,192,0.28)');
  pool.addColorStop(1, 'rgba(127,227,192,0)');
  ctx.fillStyle = pool;
  ctx.beginPath(); ctx.arc(c.x, c.y, cell * 1.15, 0, 6.29); ctx.fill();
  // Tower: striped lighthouse rising behind the gate arch.
  const tw = cell * 0.52, th = cell * 1.16;
  const tx = c.x - tw / 2, ty = c.y - th + cell * 0.44;
  ctx.fillStyle = '#e6ddc8';
  ctx.beginPath();
  ctx.moveTo(tx + tw * 0.14, ty + th); ctx.lineTo(tx + tw * 0.3, ty); ctx.lineTo(tx + tw * 0.7, ty); ctx.lineTo(tx + tw * 0.86, ty + th);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.scarf;
  for (let i = 0; i < 3; i++) {
    const yy = ty + th * (0.18 + i * 0.3);
    ctx.beginPath();
    ctx.moveTo(tx + tw * (0.26 - i * 0.045), yy); ctx.lineTo(tx + tw * (0.74 + i * 0.045), yy);
    ctx.lineTo(tx + tw * (0.78 + i * 0.045), yy + th * 0.15); ctx.lineTo(tx + tw * (0.22 - i * 0.045), yy + th * 0.15);
    ctx.closePath(); ctx.fill();
  }
  // Lamp room.
  ctx.fillStyle = '#20344a';
  ctx.fillRect(tx + tw * 0.22, ty - cell * 0.3, tw * 0.56, cell * 0.3);
  const lamp = ctx.createRadialGradient(c.x, ty - cell * 0.15, 1, c.x, ty - cell * 0.15, cell * 0.55);
  lamp.addColorStop(0, 'rgba(255,243,207,0.95)'); lamp.addColorStop(1, 'rgba(255,217,138,0)');
  ctx.fillStyle = lamp;
  ctx.beginPath(); ctx.arc(c.x, ty - cell * 0.15, cell * 0.55, 0, 6.29); ctx.fill();
  ctx.fillStyle = PALETTE.lanternHot;
  ctx.beginPath(); ctx.arc(c.x, ty - cell * 0.15, cell * 0.11, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#16293f';
  ctx.beginPath();
  ctx.moveTo(tx + tw * 0.12, ty - cell * 0.3); ctx.lineTo(c.x, ty - cell * 0.52); ctx.lineTo(tx + tw * 0.88, ty - cell * 0.3);
  ctx.closePath(); ctx.fill();
  // Gate arch + chain when locked, open doorway when the key is held.
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(c.x, c.y + cell * 0.3, cell * 0.3, Math.PI, 0);
  ctx.lineTo(c.x + cell * 0.3, c.y + cell * 0.42);
  ctx.moveTo(c.x - cell * 0.3, c.y + cell * 0.42);
  ctx.lineTo(c.x - cell * 0.3, c.y + cell * 0.3);
  ctx.stroke();
  if (!open) {
    ctx.strokeStyle = 'rgba(200,215,230,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(c.x - cell * 0.3, c.y + cell * 0.12); ctx.lineTo(c.x + cell * 0.3, c.y + cell * 0.34);
    ctx.moveTo(c.x + cell * 0.3, c.y + cell * 0.12); ctx.lineTo(c.x - cell * 0.3, c.y + cell * 0.34);
    ctx.stroke();
    ctx.fillStyle = PALETTE.brass;
    roundRect(ctx, c.x - 5, c.y + cell * 0.16, 10, 9, 2); ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(255,243,207,0.9)';
    ctx.beginPath();
    ctx.arc(c.x, c.y + cell * 0.3, cell * 0.26, Math.PI, 0);
    ctx.lineTo(c.x + cell * 0.26, c.y + cell * 0.42); ctx.lineTo(c.x - cell * 0.26, c.y + cell * 0.42);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = PALETTE.exitGlow;
  ctx.font = `700 ${Math.max(11, cell * 0.3)}px ${FONT_UI}`;
  ctx.textAlign = 'center';
  ctx.fillText('WAY OUT', Math.min(c.x, geo.x + geo.w - cell * 0.85), c.y + cell * 0.66);
  ctx.textAlign = 'left';
}

export function drawKeyAndOil(ctx, state, geo, t) {
  const cell = geo.cell;
  if (!state.key.taken) {
    const c = cellCenter(geo, state.key.x, state.key.y);
    const bob = Math.sin(t * 2.6) * 2.5;
    const glow = ctx.createRadialGradient(c.x, c.y + bob, 1, c.x, c.y + bob, cell * 0.7);
    glow.addColorStop(0, 'rgba(232,179,75,0.55)'); glow.addColorStop(1, 'rgba(232,179,75,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(c.x, c.y + bob, cell * 0.7, 0, 6.29); ctx.fill();
    ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(c.x - cell * 0.14, c.y + bob - cell * 0.1, cell * 0.14, 0, 6.29); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(c.x - cell * 0.04, c.y + bob);
    ctx.lineTo(c.x + cell * 0.3, c.y + bob + cell * 0.24);
    ctx.moveTo(c.x + cell * 0.18, c.y + bob + cell * 0.15);
    ctx.lineTo(c.x + cell * 0.3, c.y + bob + cell * 0.05);
    ctx.moveTo(c.x + cell * 0.27, c.y + bob + cell * 0.21);
    ctx.lineTo(c.x + cell * 0.38, c.y + bob + cell * 0.12);
    ctx.stroke();
  }
  for (const oil of state.oils) {
    if (oil.taken) continue;
    const c = cellCenter(geo, oil.x, oil.y);
    const bob = Math.sin(t * 2 + oil.x) * 1.6;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(c.x, c.y + cell * 0.3, cell * 0.2, cell * 0.07, 0, 0, 6.29); ctx.fill();
    // Flask: glass body, amber oil, cork.
    ctx.fillStyle = 'rgba(190,225,240,0.85)';
    roundRect(ctx, c.x - cell * 0.15, c.y - cell * 0.08 + bob, cell * 0.3, cell * 0.38, 5); ctx.fill();
    ctx.fillStyle = '#d98a2b';
    roundRect(ctx, c.x - cell * 0.12, c.y + cell * 0.04 + bob, cell * 0.24, cell * 0.23, 4); ctx.fill();
    ctx.fillStyle = '#8a6a42';
    ctx.fillRect(c.x - cell * 0.07, c.y - cell * 0.22 + bob, cell * 0.14, cell * 0.15);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(c.x - cell * 0.1, c.y - cell * 0.04 + bob, 2.4, cell * 0.26);
  }
}

export function drawWraith(ctx, w, geo, t) {
  const c = cellCenter(geo, w.px, w.py);
  const cell = geo.cell;
  const sway = Math.sin(t * 2.2 + w.phase) * cell * 0.06;
  const r = cell * 0.34;
  const glow = ctx.createRadialGradient(c.x, c.y, 1, c.x, c.y, r * 2.1);
  glow.addColorStop(0, 'rgba(159,216,232,0.4)'); glow.addColorStop(1, 'rgba(159,216,232,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(c.x, c.y, r * 2.1, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(196,232,244,0.82)';
  ctx.beginPath();
  ctx.arc(c.x + sway, c.y - r * 0.25, r, Math.PI, 0);
  for (let i = 0; i <= 4; i++) {
    const fx = c.x + sway + r - (i / 4) * r * 2;
    const fy = c.y + r * 0.95 + Math.sin(t * 5 + w.phase + i * 1.7) * r * 0.22;
    ctx.lineTo(fx, fy);
  }
  ctx.closePath(); ctx.fill();
  // Hollow eyes + mouth.
  ctx.fillStyle = '#0d2438';
  ctx.beginPath();
  ctx.ellipse(c.x + sway - r * 0.42, c.y - r * 0.32, r * 0.13, r * 0.24, 0, 0, 6.29);
  ctx.ellipse(c.x + sway + r * 0.42, c.y - r * 0.32, r * 0.13, r * 0.24, 0, 0, 6.29);
  ctx.ellipse(c.x + sway, c.y + r * 0.28, r * 0.15, r * 0.24, 0, 0, 6.29);
  ctx.fill();
  // Tattered arms reaching.
  ctx.strokeStyle = 'rgba(196,232,244,0.7)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(c.x + sway - r * 0.9, c.y + r * 0.1);
  ctx.quadraticCurveTo(c.x - r * 1.5, c.y + Math.sin(t * 3 + w.phase) * 4, c.x - r * 1.7, c.y - r * 0.4);
  ctx.moveTo(c.x + sway + r * 0.9, c.y + r * 0.1);
  ctx.quadraticCurveTo(c.x + r * 1.5, c.y + Math.cos(t * 3 + w.phase) * 4, c.x + r * 1.7, c.y - r * 0.4);
  ctx.stroke();
}

export function drawKeeper(ctx, state, geo, t) {
  const k = state.keeper;
  const c = cellCenter(geo, k.px, k.py);
  const cell = geo.cell;
  const s = cell / 33; // figure scale
  const bob = k.moving ? Math.abs(Math.sin(k.walkCycle)) * 2.2 * s : Math.sin(t * 2) * 0.7 * s;
  const face = k.dir === 'w' ? -1 : 1;
  const blink = k.invulnT > 0 && Math.floor(t * 10) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.45;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.ellipse(c.x, c.y + 17 * s, 13 * s, 4.5 * s, 0, 0, 6.29); ctx.fill();
  const hipY = c.y + 6 * s - bob;
  // Legs + boots, scissoring with the walk cycle.
  const swing = k.moving ? Math.sin(k.walkCycle) * 7 * s : 3 * s;
  ctx.strokeStyle = '#1c2f42'; ctx.lineWidth = 5 * s; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(c.x - 3 * s, hipY); ctx.lineTo(c.x - 3 * s + swing * face, c.y + 16 * s);
  ctx.moveTo(c.x + 3 * s, hipY); ctx.lineTo(c.x + 3 * s - swing * face, c.y + 16 * s);
  ctx.stroke();
  // Oilskin coat, flared.
  const coat = ctx.createLinearGradient(c.x, hipY - 16 * s, c.x, hipY + 9 * s);
  coat.addColorStop(0, '#33617f'); coat.addColorStop(1, PALETTE.coat);
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(c.x - 7 * s, hipY - 15 * s);
  ctx.quadraticCurveTo(c.x, hipY - 19 * s, c.x + 7 * s, hipY - 15 * s);
  ctx.lineTo(c.x + 10.5 * s, hipY + 9 * s);
  ctx.quadraticCurveTo(c.x, hipY + 12 * s, c.x - 10.5 * s, hipY + 9 * s);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.65)'; ctx.lineWidth = 1.4 * s;
  ctx.beginPath(); ctx.moveTo(c.x, hipY - 15 * s); ctx.lineTo(c.x, hipY + 9 * s); ctx.stroke();
  ctx.fillStyle = PALETTE.brass;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(c.x, hipY - 10 * s + i * 6 * s, 1.5 * s, 0, 6.29); ctx.fill(); }
  // Scarf, streaming behind.
  ctx.fillStyle = PALETTE.scarf;
  ctx.beginPath();
  const tailX = c.x - face * (12 + Math.sin(t * 4.2) * 2.5) * s;
  ctx.moveTo(c.x - 5 * s, hipY - 16 * s);
  ctx.quadraticCurveTo(tailX, hipY - 13 * s, tailX - face * 3 * s, hipY - 6 * s);
  ctx.quadraticCurveTo(c.x - face * 5 * s, hipY - 9 * s, c.x + 5 * s, hipY - 13 * s);
  ctx.closePath(); ctx.fill();
  // Head + sou'wester hat.
  const headY = hipY - 22 * s;
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(c.x, headY, 6.4 * s, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#5a3d28'; // beard
  ctx.beginPath(); ctx.arc(c.x + face * 1.5 * s, headY + 3.4 * s, 4.6 * s, 0.15, Math.PI - 0.4); ctx.fill();
  ctx.fillStyle = '#20344a';
  ctx.beginPath(); ctx.arc(c.x + face * 2.6 * s, headY - 0.6 * s, 1.15 * s, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.ellipse(c.x, headY - 4.6 * s, 10.5 * s, 3 * s, -0.06 * face, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(c.x, headY - 5 * s, 6 * s, Math.PI, 0); ctx.fill();
  ctx.fillStyle = PALETTE.scarf;
  ctx.fillRect(c.x - 6 * s, headY - 6.4 * s, 12 * s, 2.2 * s);
  // Arm out to the lantern, held ahead.
  const handX = c.x + face * 14 * s, handY = hipY - 4 * s + Math.sin(t * 2.4) * 1.2 * s;
  ctx.strokeStyle = '#2c526e'; ctx.lineWidth = 4.6 * s;
  ctx.beginPath();
  ctx.moveTo(c.x + face * 6 * s, hipY - 13 * s);
  ctx.quadraticCurveTo(c.x + face * 12 * s, hipY - 10 * s, handX, handY);
  ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(handX, handY, 2.6 * s, 0, 6.29); ctx.fill();
  // Lantern: cage, glass, flame.
  const lx = handX, ly = handY + 8 * s;
  const flame = ctx.createRadialGradient(lx, ly, 1, lx, ly, 17 * s);
  flame.addColorStop(0, 'rgba(255,243,207,0.95)');
  flame.addColorStop(0.4, 'rgba(255,205,110,0.55)');
  flame.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = flame;
  ctx.beginPath(); ctx.arc(lx, ly, 17 * s, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#3a2c18'; ctx.lineWidth = 1.8 * s;
  ctx.beginPath(); ctx.moveTo(handX, handY); ctx.lineTo(lx, ly - 7 * s); ctx.stroke();
  ctx.fillStyle = '#4a3a20';
  roundRect(ctx, lx - 4.6 * s, ly - 7 * s, 9.2 * s, 3 * s, 1.5 * s); ctx.fill();
  roundRect(ctx, lx - 5.2 * s, ly + 4.6 * s, 10.4 * s, 3 * s, 1.5 * s); ctx.fill();
  ctx.fillStyle = 'rgba(255,225,160,0.92)';
  roundRect(ctx, lx - 3.8 * s, ly - 4 * s, 7.6 * s, 8.6 * s, 2 * s); ctx.fill();
  ctx.fillStyle = '#fff8e2';
  ctx.beginPath();
  ctx.ellipse(lx + Math.sin(t * 9) * 0.7 * s, ly + 0.6 * s, 1.9 * s, 3.2 * s, 0, 0, 6.29);
  ctx.fill();
  ctx.restore();
  return { x: lx, y: ly };
}

