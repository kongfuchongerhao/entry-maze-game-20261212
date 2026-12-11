// Boot and frame loop: fixed-step simulation, canvas painting, and the
// deterministic screenshot freeze (?shot=cover|play|climax|end&seed=N)
// that shot.mjs captures. Exposes window.__maze for the headless tests.

import { VIEW_W, VIEW_H } from './config.js';
import { createRun, update } from './world.js';
import { drawBackdrop, drawScene } from './art.js';
import { drawHud } from './hud.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261212;
const state = createRun(seed);
const view = { hoverId: null };
attachInput(canvas, state, view);

const shot = params.get('shot');
if (shot) stageShot(state, shot);

let last = performance.now();
let clock = shot ? 12.5 : 0; // frozen, flattering light for screenshots
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) {
    clock += dt;
    update(state, dt);
  }
  drawBackdrop(ctx, state, clock);
  drawScene(ctx, state, clock);
  drawHud(ctx, state, view.hoverId, clock);
  if (shot) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.__maze = { state, view };
