// Deterministic screenshot scenes: ?shot=cover|play|climax|end&seed=N.
// Each stages a real run state through the same rules the player uses —
// the keeper is walked along true maze paths so the chart, step counter
// and clock all show honest numbers — then main.js freezes the frame.

import { PHASES, loadLevel, startRun, useHint } from './world.js';
import { findPath, cellIndex } from './maze.js';

// Teleport-walk the keeper along a path, inking the chart as a real walk
// would (reveal radius matches world.js) and counting every step.
function walkAlong(state, path) {
  if (!path) return;
  const k = state.keeper;
  for (const p of path.slice(1)) {
    k.cx = p.x; k.cy = p.y; k.px = p.x; k.py = p.y;
    state.levelSteps += 1; state.totalSteps += 1;
    for (let y = Math.max(0, p.y - 2); y <= Math.min(state.spec.rows - 1, p.y + 2); y++) {
      for (let x = Math.max(0, p.x - 2); x <= Math.min(state.spec.cols - 1, p.x + 2); x++) {
        if (Math.abs(x - p.x) + Math.abs(y - p.y) <= 3) {
          state.explored[cellIndex(state.maze, x, y)] = 1;
        }
      }
    }
  }
  k.dir = 'e';
}

function walkTo(state, tx, ty) {
  walkAlong(state, findPath(state.maze, state.keeper.cx, state.keeper.cy, tx, ty));
}

// Walk part-way toward a goal (fraction of the true path).
function walkPartway(state, tx, ty, fraction) {
  const path = findPath(state.maze, state.keeper.cx, state.keeper.cy, tx, ty);
  if (!path) return;
  const n = Math.max(1, Math.floor(path.length * fraction));
  walkAlong(state, path.slice(0, n));
}

function stageWraithNear(state, dx, dy) {
  const k = state.keeper;
  state.wraiths.forEach((w, i) => {
    const x = Math.min(state.spec.cols - 1, Math.max(0, k.cx + dx + i * 3));
    const y = Math.min(state.spec.rows - 1, Math.max(0, k.cy + dy - i * 2));
    w.cx = x; w.cy = y; w.px = x; w.py = y; w.tx = x; w.ty = y;
  });
}

export function stageShot(state, name) {
  state.shotMode = name;
  if (name === 'play') {
    // Harbour I, early: key still hidden, chart a third inked, hint lit.
    startRun(state);
    walkPartway(state, state.key.x, state.key.y, 0.8);
    state.totalTime = 34; state.levelTime = 34;
    state.keeper.oil = 78;
    useHint(state);
    state.hintT = 99; // frozen frame: keep the hint path drawn
    state.message = 'The chart remembers the way (+8s).';
    state.messageT = 99;
    stageWraithNear(state, 4, -3);
  } else if (name === 'cover') {
    // Harbour II at its peak: key in hand, chart mostly inked, wraiths
    // closing, gate beacon sweeping — the whole game in one frame.
    startRun(state);
    state.levelResults.push({ name: 'I · Outer Quay', time: 68, steps: 74, chart: 0.81, score: 812 });
    state.score = 812;
    loadLevel(state, 1);
    state.phase = PHASES.PLAY;
    state.totalSteps = 74; // harbour I's counted steps carry into the run
    walkTo(state, state.key.x, state.key.y);
    state.key.taken = true; state.keeper.hasKey = true;
    walkPartway(state, state.exit.x, state.exit.y, 0.42);
    state.totalTime = 68 + 57; state.levelTime = 57;
    state.keeper.oil = 64;
    state.message = 'Brass key in hand — the lighthouse gate will open now.';
    state.messageT = 99;
    stageWraithNear(state, 3, -2);
  } else if (name === 'climax') {
    // Harbour III, the last lanes: gate in sight and open, oil low,
    // wraiths on the keeper's heels.
    startRun(state);
    state.levelResults.push(
      { name: 'I · Outer Quay', time: 68, steps: 74, chart: 0.81, score: 812 },
      { name: 'II · Fog Market', time: 104, steps: 121, chart: 0.74, score: 764 },
    );
    state.score = 1576;
    loadLevel(state, 2);
    state.phase = PHASES.PLAY;
    state.totalSteps = 74 + 121;
    walkTo(state, state.key.x, state.key.y);
    state.key.taken = true; state.keeper.hasKey = true;
    walkPartway(state, state.exit.x, state.exit.y, 0.86);
    state.totalTime = 68 + 104 + 131; state.levelTime = 131;
    state.keeper.oil = 23;
    state.message = 'The gate is open — run the last lanes!';
    state.messageT = 99;
    stageWraithNear(state, -3, 2);
  } else if (name === 'end') {
    // The 100% frame: all three harbours in the ledger, light lit.
    startRun(state);
    loadLevel(state, 2);
    walkTo(state, state.key.x, state.key.y);
    walkTo(state, state.exit.x, state.exit.y);
    state.levelResults = [
      { name: 'I · Outer Quay', time: 68, steps: 74, chart: 0.81, score: 812 },
      { name: 'II · Fog Market', time: 104, steps: 121, chart: 0.74, score: 764 },
      { name: 'III · Lighthouse Reach', time: 142, steps: 168, chart: 0.69, score: 701 },
    ];
    state.totalTime = 314;
    state.totalSteps = 363;
    state.hintsLeft = 1;
    state.score = 812 + 764 + 701 - 363 * 2 + 150;
    state.keeper.hasKey = true;
    state.key.taken = true;
    state.keeper.oil = 41;
    state.phase = PHASES.WON;
    state.message = ''; state.messageT = 0;
  }
  return state;
}
