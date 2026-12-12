// Browser shell: canvas adapter for the gfx interface, keyboard/mouse
// input, the animation loop, and deterministic staging for screenshots
// (?shot=cover|play|climax|end walks the real engine to a peak moment).

import { createUi, clickUi, keyUi, VIEW_W, VIEW_H } from './ui.js';
import { drawScene } from './render.js';
import { tick, move, useHint, loadLevel } from './engine.js';
import { bfsPath } from './maze.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const gfx = {
  rect(x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); },
  circle(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, Math.PI * 2); ctx.fill();
  },
  ring(x, y, r, w, color) {
    ctx.strokeStyle = color; ctx.lineWidth = w;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  },
  line(x1, y1, x2, y2, w, color) {
    ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  },
  poly(points, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath(); ctx.fill();
  },
  glow(x, y, r, inner, outer) {
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, inner);
    grad.addColorStop(1, outer);
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  },
};

const ui = createUi();
window.__ui = ui;

// Walk the keeper along the true shortest route, through engine moves only.
function walkTo(g, target, stopShort = 0) {
  const path = bfsPath(g.maze, g.player, target);
  const cols = g.maze.cols;
  const upto = Math.max(1, path.length - stopShort);
  for (let k = 1; k < upto; k++) {
    const dx = (path[k] % cols) - (path[k - 1] % cols);
    const dy = ((path[k] / cols) | 0) - ((path[k - 1] / cols) | 0);
    move(g, dy < 0 ? 0 : dx > 0 ? 1 : dy > 0 ? 2 : 3);
  }
}

function clearWatch(g) {
  walkTo(g, g.key);
  walkTo(g, g.gate);
}

// Stage a peak moment for the dossier screenshots, deterministically.
function stageShot(name) {
  const g = ui.game;
  ui.phase = 'play';
  if (name === 'play') {
    walkTo(g, g.key, Math.floor(bfsPath(g.maze, g.player, g.key).length * 0.55));
    g.message = 'THE CHART INKS IN BEHIND YOU.';
    g.messageT = 99;
  } else if (name === 'cover') {
    loadLevel(g, 0);
    walkTo(g, g.key);
    walkTo(g, g.gate, Math.floor(bfsPath(g.maze, g.player, g.gate).length * 0.45));
    useHint(g);
    g.message = 'KEY IN HAND. THE GATE BURNS THROUGH THE FOG.';
    g.messageT = 99;
  } else if (name === 'climax') {
    loadLevel(g, 2);
    walkTo(g, g.key);
    walkTo(g, g.gate, 3);
    g.timeLeft = 24;
    g.message = 'OIL LOW. THREE STONES FROM THE GATE.';
    g.messageT = 99;
  } else if (name === 'end') {
    clearWatch(g);
    loadLevel(g, 1); clearWatch(g);
    loadLevel(g, 2); clearWatch(g);
  }
  drawScene(gfx, ui, 2.4); // fixed clock: identical frame every capture
}

const shot = window.__SHOT || new URLSearchParams(location.search).get('shot');
if (shot) {
  stageShot(shot);
} else {
  // Behind the title, stage a lived-in harbour so the cover breathes.
  const g = ui.game;
  loadLevel(g, 1);
  walkTo(g, g.key);
  walkTo(g, g.gate, 9);
  g.message = '';
  g.messageT = 0;

  canvas.addEventListener('pointerdown', (ev) => {
    const r = canvas.getBoundingClientRect();
    const x = (ev.clientX - r.left) * (VIEW_W / r.width);
    const y = (ev.clientY - r.top) * (VIEW_H / r.height);
    clickUi(ui, x, y);
  });
  window.addEventListener('keydown', (ev) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(ev.code)) {
      ev.preventDefault();
    }
    keyUi(ui, ev.code);
  });

  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (ui.phase === 'play') tick(ui.game, dt);
    drawScene(gfx, ui, now / 1000);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
