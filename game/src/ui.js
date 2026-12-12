// Screen flow around the pure engine: title, help, play, and the overlays
// for pause / watch-clear / complete / failed. Every button the renderer
// draws is listed here with its hit box, so tests click exactly what a
// player clicks and no button can be dead.

import { newGame, clickButton, BUTTONS, buttonLabel, move } from './engine.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;

const centre = (id, label, y, w = 300) => ({ id, label, x: (VIEW_W - w) / 2, y, w, h: 54 });

export function createUi(seed = 20261212) {
  return {
    phase: 'title',          // title | help | play
    helpReturn: 'title',     // where HELP's BACK lands
    game: newGame(seed),
    seed,
  };
}

export function startRun(ui) {
  ui.game = newGame(ui.seed);
  ui.phase = 'play';
  return true;
}

// Buttons visible right now, labels resolved against game state.
export function buttonsFor(ui) {
  const g = ui.game;
  if (ui.phase === 'title') {
    return [centre('start', 'BEGIN THE WATCH', 470), centre('help', 'HOW TO KEEP', 540)];
  }
  if (ui.phase === 'help') {
    return [centre('back', 'BACK', 596, 220), centre('start', 'BEGIN THE WATCH', 596, 300)]
      .map((b, i) => ({ ...b, x: i === 0 ? 340 : 640 }));
  }
  if (g.status === 'level-clear') {
    return [centre('next', 'NEXT WATCH', 470), centre('restart-run', 'RESTART NIGHT', 540)];
  }
  if (g.status === 'complete' || g.status === 'failed') {
    return [centre('again', 'PLAY AGAIN', 520), centre('title', 'TITLE', 590)];
  }
  if (g.paused) {
    return [centre('resume', 'RESUME', 430), centre('help', 'HOW TO KEEP', 500),
      centre('restart-run', 'RESTART NIGHT', 570)];
  }
  const panel = BUTTONS.map((b) => ({ ...b, label: buttonLabel(g, b.id) }));
  panel.push({ id: 'help', label: 'HELP', x: 1152, y: 14, w: 112, h: 38 });
  return panel;
}

function openHelp(ui) {
  ui.helpReturn = ui.phase === 'play' ? 'play' : 'title';
  if (ui.phase === 'play') ui.game.paused = true; // the fog waits while you read
  ui.phase = 'help';
  return true;
}

// Returns true when the click landed on a live button and changed state.
export function clickUi(ui, px, py) {
  const g = ui.game;
  for (const b of buttonsFor(ui)) {
    if (px < b.x || px > b.x + b.w || py < b.y || py > b.y + b.h) continue;
    switch (b.id) {
      case 'start': return startRun(ui);
      case 'help': return openHelp(ui);
      case 'back':
        ui.phase = ui.helpReturn;
        if (ui.phase === 'play') g.paused = false;
        return true;
      case 'resume': g.paused = false; g.message = 'BACK INTO THE FOG.'; g.messageT = 2; return true;
      case 'restart-run': return startRun(ui);
      case 'next': return clickButton(g, centreOf('action').x, centreOf('action').y);
      case 'again': return clickButton(g, centreOf('action').x, centreOf('action').y);
      case 'title': ui.phase = 'title'; ui.game = newGame(ui.seed); return true;
      default: return clickButton(g, px, py); // hint / pause / restart / action
    }
  }
  return false;
}

function centreOf(id) {
  const b = BUTTONS.find((x) => x.id === id);
  return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
}

const KEY_DIRS = {
  ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1,
  ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3,
};

// Keyboard: arrows/WASD walk, H hint, P pause, R restart, Enter advances.
export function keyUi(ui, code) {
  const g = ui.game;
  if (ui.phase === 'title' && (code === 'Enter' || code === 'Space')) return startRun(ui);
  if (ui.phase === 'help' && (code === 'Escape' || code === 'Enter')) {
    return clickUi(ui, 450, 623); // BACK button centre
  }
  if (ui.phase !== 'play') return false;
  if (code in KEY_DIRS) return move(g, KEY_DIRS[code]) !== 'ignored';
  if (code === 'KeyH') return clickButton(g, centreOf('hint').x, centreOf('hint').y);
  if (code === 'KeyP' || code === 'Escape') {
    if (g.status !== 'playing') return false;
    return clickButton(g, centreOf('pause').x, centreOf('pause').y);
  }
  if (code === 'KeyR') return clickButton(g, centreOf('restart').x, centreOf('restart').y);
  if (code === 'Enter' && g.status !== 'playing') {
    return clickButton(g, centreOf('action').x, centreOf('action').y);
  }
  return false;
}
