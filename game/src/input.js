// Keyboard and mouse intent. Every button drawn by hud.js is dispatched
// here by id, and every dispatch lands in a world.js rule — there is no
// painted-but-dead control in the game. Clicking a lane pathfinds there.

import { boardGeometry } from './config.js';
import {
  PHASES, startRun, togglePause, restartLevel, nextLevel, useHint,
  setHeldDir, clickToWalk,
} from './world.js';
import { buttonsFor } from './hud.js';

const KEY_DIRS = {
  ArrowUp: 'n', KeyW: 'n',
  ArrowRight: 'e', KeyD: 'e',
  ArrowDown: 's', KeyS: 's',
  ArrowLeft: 'w', KeyA: 'w',
};

export function pressButton(state, id) {
  switch (id) {
    case 'start': startRun(state); return true;
    case 'again': startRun(state); return true;
    case 'next': return nextLevel(state);
    case 'pause':
      if (state.phase === PHASES.PLAY || state.phase === PHASES.PAUSED) return togglePause(state);
      return false;
    case 'restart': restartLevel(state); return true;
    case 'hint': return useHint(state);
    case 'help':
      if (state.phase === PHASES.PLAY || state.phase === PHASES.TITLE) {
        state.phaseBeforeHelp = state.phase;
        state.phase = PHASES.HELP;
        return true;
      }
      return false;
    case 'back':
      if (state.phase === PHASES.HELP) {
        state.phase = state.phaseBeforeHelp === PHASES.PLAY ? PHASES.PLAY : PHASES.TITLE;
        return true;
      }
      return false;
    default: return false;
  }
}

export function attachInput(canvas, state, view) {
  const held = new Set();
  const refreshHeld = () => {
    const last = [...held].pop();
    setHeldDir(state, last ?? null);
  };
  window.addEventListener('keydown', (ev) => {
    if (KEY_DIRS[ev.code]) {
      ev.preventDefault();
      if (state.phase === PHASES.TITLE) startRun(state);
      held.add(KEY_DIRS[ev.code]);
      refreshHeld();
      return;
    }
    if (ev.code === 'Enter' || ev.code === 'Space') {
      ev.preventDefault();
      if (state.phase === PHASES.TITLE || state.phase === PHASES.WON) startRun(state);
      else if (state.phase === PHASES.LEVEL_DONE) nextLevel(state);
      else if (state.phase === PHASES.HELP) pressButton(state, 'back');
    } else if (ev.code === 'KeyP' || ev.code === 'Escape') {
      if (state.phase === PHASES.HELP) pressButton(state, 'back');
      else togglePause(state);
    } else if (ev.code === 'KeyR') {
      if (state.phase !== PHASES.TITLE) restartLevel(state);
    } else if (ev.code === 'KeyH') {
      useHint(state);
    }
  });
  window.addEventListener('keyup', (ev) => {
    if (KEY_DIRS[ev.code]) { held.delete(KEY_DIRS[ev.code]); refreshHeld(); }
  });
  window.addEventListener('blur', () => { held.clear(); refreshHeld(); });

  const toGame = (ev) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * canvas.width,
      y: ((ev.clientY - rect.top) / rect.height) * canvas.height,
    };
  };
  canvas.addEventListener('mousemove', (ev) => {
    const p = toGame(ev);
    const hit = buttonsFor(state).find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    view.hoverId = hit ? hit.id : null;
    canvas.style.cursor = hit ? 'pointer' : 'default';
  });
  canvas.addEventListener('click', (ev) => {
    const p = toGame(ev);
    // Buttons first (overlay buttons sit above the board), then the lanes.
    const buttons = buttonsFor(state);
    for (let i = buttons.length - 1; i >= 0; i--) {
      const b = buttons[i];
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        pressButton(state, b.id);
        return;
      }
    }
    if (state.phase !== PHASES.PLAY) return;
    const geo = boardGeometry(state);
    const cx = Math.floor((p.x - geo.x) / geo.cell);
    const cy = Math.floor((p.y - geo.y) / geo.cell);
    clickToWalk(state, cx, cy);
  });
}
