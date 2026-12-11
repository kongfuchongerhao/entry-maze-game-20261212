// World state and rules for Lantern Keeper's Maze. DOM-free on purpose:
// main.js renders and feeds input, test.mjs drives this module headless.
//
// The run: three harbour mazes. Each hides a brass key; the lighthouse gate
// (the marked way out) only opens with the key in hand. Lamp oil drains as
// you walk — flasks refill it, and a dying lamp shrinks your light. Fog
// wraiths patrol the lanes; a touch costs time and throws you back to the
// last junction you marked. The chart fills in every cell you have seen.
// The clock and the step counter never stop counting while you play.

import { LEVELS, OIL_MAX, OIL_FLASK, HINTS_PER_RUN, HINT_PENALTY_S, WRAITH_PENALTY_S } from './config.js';
import { generateMaze, findPath, farthestCell, distanceField, cellIndex, openNeighbours, makeRng, canMove, DIRS } from './maze.js';

export const PHASES = { TITLE: 'title', PLAY: 'play', PAUSED: 'paused', HELP: 'help', LEVEL_DONE: 'levelDone', WON: 'won' };

const MOVE_CELLS_PER_S = 5.2;   // keeper walking speed
const WRAITH_CELLS_PER_S = 2.6;

export function createRun(seed = 20261212) {
  const state = {
    seed,
    phase: PHASES.TITLE,
    levelIndex: 0,
    totalTime: 0,
    totalSteps: 0,
    hintsLeft: HINTS_PER_RUN,
    score: 0,
    levelResults: [],
    message: '',
    messageT: 0,
    shotMode: null,
  };
  loadLevel(state, 0);
  return state;
}

export function loadLevel(state, index) {
  const spec = LEVELS[index];
  const maze = generateMaze(spec.cols, spec.rows, state.seed + index * 7919);
  const start = { x: 0, y: spec.rows - 1 };
  const exit = farthestCell(maze, start.x, start.y);
  // The key hides far from the start AND far from the exit, so the run is a
  // triangle: quay -> key -> gate, never a straight line.
  const distStart = distanceField(maze, start.x, start.y);
  const distExit = distanceField(maze, exit.x, exit.y);
  let key = null, keyScore = -1;
  for (let y = 0; y < spec.rows; y++) for (let x = 0; x < spec.cols; x++) {
    if ((x === start.x && y === start.y) || (x === exit.x && y === exit.y)) continue;
    const i = cellIndex(maze, x, y);
    const s = Math.min(distStart[i], distExit[i]) + distStart[i] * 0.25;
    if (s > keyScore) { keyScore = s; key = { x, y }; }
  }
  const rng = makeRng(state.seed * 31 + index * 101);
  const taken = new Set([cellIndex(maze, start.x, start.y), cellIndex(maze, exit.x, exit.y), cellIndex(maze, key.x, key.y)]);
  const scatter = (count, minDist) => {
    const placed = [];
    let guard = 0;
    while (placed.length < count && guard++ < 4000) {
      const x = Math.floor(rng() * spec.cols), y = Math.floor(rng() * spec.rows);
      const i = cellIndex(maze, x, y);
      if (taken.has(i) || distStart[i] < minDist) continue;
      taken.add(i); placed.push({ x, y });
    }
    return placed;
  };
  const oils = scatter(spec.oils, 5).map((p) => ({ ...p, taken: false }));
  const wraithSpawns = scatter(spec.wraiths, Math.floor(spec.cols * 0.55));

  state.levelIndex = index;
  state.spec = spec;
  state.maze = maze;
  state.start = start;
  state.exit = { x: exit.x, y: exit.y };
  state.key = { ...key, taken: false };
  state.oils = oils;
  state.keeper = {
    cx: start.x, cy: start.y,       // current cell
    px: start.x, py: start.y,       // smooth position in cell units
    dir: 'e', moving: false, walkCycle: 0,
    hasKey: false, oil: OIL_MAX,
    checkpoint: { ...start },
    invulnT: 0,
  };
  state.wraiths = wraithSpawns.map((p, i) => ({
    cx: p.x, cy: p.y, px: p.x, py: p.y, tx: p.x, ty: p.y, phase: rng() * 6.28, seed: i * 17 + 3,
  }));
  state.explored = new Uint8Array(spec.cols * spec.rows);
  state.levelTime = 0;
  state.levelSteps = 0;
  state.hintPath = null;
  state.hintT = 0;
  state.pathQueue = [];
  state.heldDir = null;
  revealAround(state, start.x, start.y, 2);
  return state;
}

function revealAround(state, cx, cy, radius) {
  const { cols, rows } = state.spec;
  for (let y = Math.max(0, cy - radius); y <= Math.min(rows - 1, cy + radius); y++) {
    for (let x = Math.max(0, cx - radius); x <= Math.min(cols - 1, cx + radius); x++) {
      if (Math.abs(x - cx) + Math.abs(y - cy) <= radius + 1) {
        state.explored[cellIndex(state.maze, x, y)] = 1;
      }
    }
  }
}

export function exploredFraction(state) {
  let n = 0;
  for (const v of state.explored) n += v;
  return n / state.explored.length;
}

export function startRun(state) {
  state.totalTime = 0; state.totalSteps = 0; state.score = 0;
  state.hintsLeft = HINTS_PER_RUN; state.levelResults = [];
  loadLevel(state, 0);
  state.phase = PHASES.PLAY;
  say(state, 'Find the brass key, then make for the lighthouse gate.');
}

export function say(state, text) { state.message = text; state.messageT = 4.5; }

// --- player intent -------------------------------------------------------

export function setHeldDir(state, dir) { state.heldDir = dir; if (dir) state.pathQueue = []; }

export function clickToWalk(state, tx, ty) {
  if (state.phase !== PHASES.PLAY) return false;
  const k = state.keeper;
  const path = findPath(state.maze, k.cx, k.cy, tx, ty);
  if (!path || path.length < 2) return false;
  state.pathQueue = path.slice(1);
  state.heldDir = null;
  return true;
}

export function useHint(state) {
  if (state.phase !== PHASES.PLAY || state.hintsLeft <= 0) return false;
  const k = state.keeper;
  const goal = k.hasKey ? state.exit : state.key;
  const path = findPath(state.maze, k.cx, k.cy, goal.x, goal.y);
  if (!path) return false;
  state.hintsLeft -= 1;
  state.totalTime += HINT_PENALTY_S;
  state.levelTime += HINT_PENALTY_S;
  state.hintPath = path;
  state.hintT = 3.2;
  say(state, `The chart remembers the way (+${HINT_PENALTY_S}s).`);
  return true;
}

export function togglePause(state) {
  if (state.phase === PHASES.PLAY) { state.phase = PHASES.PAUSED; return true; }
  if (state.phase === PHASES.PAUSED) { state.phase = PHASES.PLAY; return true; }
  return false;
}

export function restartLevel(state) {
  if (state.phase === PHASES.TITLE || state.phase === PHASES.WON) { startRun(state); return; }
  loadLevel(state, state.levelIndex);
  state.phase = PHASES.PLAY;
  say(state, 'Back to the quay steps. The fog resets its board.');
}

// --- simulation ----------------------------------------------------------

function tryStep(state, dirKey) {
  const k = state.keeper;
  if (k.moving) return false;
  k.dir = dirKey;
  if (!canMove(state.maze, k.cx, k.cy, dirKey)) return false;
  const d = DIRS.find((v) => v.key === dirKey);
  k.tx = k.cx + d.dx; k.ty = k.cy + d.dy;
  k.moving = true;
  return true;
}

function arriveAtCell(state) {
  const k = state.keeper;
  k.cx = k.tx; k.cy = k.ty; k.px = k.cx; k.py = k.cy; k.moving = false;
  state.levelSteps += 1; state.totalSteps += 1;
  revealAround(state, k.cx, k.cy, 2);
  // Junctions (3+ open ways) become the mark a wraith throws you back to.
  if (openNeighbours(state.maze, k.cx, k.cy).length >= 3) k.checkpoint = { x: k.cx, y: k.cy };

  if (!state.key.taken && k.cx === state.key.x && k.cy === state.key.y) {
    state.key.taken = true; k.hasKey = true;
    say(state, 'Brass key in hand — the lighthouse gate will open now.');
  }
  for (const oil of state.oils) {
    if (!oil.taken && k.cx === oil.x && k.cy === oil.y) {
      oil.taken = true;
      k.oil = Math.min(OIL_MAX, k.oil + OIL_FLASK);
      say(state, 'Lamp oil topped up. The light breathes again.');
    }
  }
  if (k.cx === state.exit.x && k.cy === state.exit.y) {
    if (k.hasKey) finishLevel(state);
    else say(state, 'The gate is chained. It wants the brass key first.');
  }
}

function finishLevel(state) {
  const spec = state.spec;
  const timeBonus = Math.max(0, Math.round((spec.par - state.levelTime) * 12));
  const chartBonus = Math.round(exploredFraction(state) * 300);
  const levelScore = 500 + timeBonus + chartBonus;
  state.score += levelScore;
  state.levelResults.push({
    name: spec.name, time: state.levelTime, steps: state.levelSteps,
    chart: exploredFraction(state), score: levelScore,
  });
  state.phase = state.levelIndex >= LEVELS.length - 1 ? PHASES.WON : PHASES.LEVEL_DONE;
  if (state.phase === PHASES.WON) {
    state.score = Math.max(0, state.score - state.totalSteps * 2 + state.hintsLeft * 150);
  }
}

export function nextLevel(state) {
  if (state.phase !== PHASES.LEVEL_DONE) return false;
  loadLevel(state, state.levelIndex + 1);
  state.phase = PHASES.PLAY;
  say(state, `${state.spec.name} — thicker fog, longer lanes.`);
  return true;
}

function updateWraith(state, w, dt) {
  const dx = w.tx - w.px, dy = w.ty - w.py;
  const dist = Math.hypot(dx, dy);
  const step = WRAITH_CELLS_PER_S * dt;
  if (dist <= step || dist === 0) {
    w.px = w.tx; w.py = w.ty; w.cx = w.tx; w.cy = w.ty;
    // Patrol: prefer drifting toward the keeper's half of the harbour,
    // but never perfectly — a wraith is weather, not a homing missile.
    const options = openNeighbours(state.maze, w.cx, w.cy);
    if (options.length) {
      const k = state.keeper;
      const scored = options.map((o) => ({
        o, s: Math.abs(o.x - k.cx) + Math.abs(o.y - k.cy) + Math.sin(state.totalTime * 0.7 + w.seed + o.x) * 2.4,
      })).sort((a, b) => a.s - b.s);
      const pick = scored[0].o;
      w.tx = pick.x; w.ty = pick.y;
    }
  } else {
    w.px += (dx / dist) * step;
    w.py += (dy / dist) * step;
  }
}

function wraithTouch(state) {
  const k = state.keeper;
  if (k.invulnT > 0) return;
  for (const w of state.wraiths) {
    if (Math.hypot(w.px - k.px, w.py - k.py) < 0.55) {
      k.invulnT = 2.5;
      state.totalTime += WRAITH_PENALTY_S;
      state.levelTime += WRAITH_PENALTY_S;
      k.cx = k.checkpoint.x; k.cy = k.checkpoint.y;
      k.px = k.cx; k.py = k.cy; k.moving = false;
      state.pathQueue = [];
      say(state, `A fog wraith unmakes your bearings (+${WRAITH_PENALTY_S}s). Back to your last junction.`);
      return;
    }
  }
}

export function update(state, dt) {
  if (state.messageT > 0) state.messageT -= dt;
  if (state.hintT > 0) { state.hintT -= dt; if (state.hintT <= 0) state.hintPath = null; }
  if (state.phase !== PHASES.PLAY) return;

  state.totalTime += dt;
  state.levelTime += dt;
  const k = state.keeper;
  if (k.invulnT > 0) k.invulnT -= dt;
  k.oil = Math.max(0, k.oil - state.spec.oilDrain * dt * (k.moving ? 1.35 : 1));

  if (!k.moving) {
    if (state.pathQueue.length) {
      const next = state.pathQueue[0];
      const dir = DIRS.find((d) => k.cx + d.dx === next.x && k.cy + d.dy === next.y);
      if (dir && tryStep(state, dir.key)) state.pathQueue.shift();
      else state.pathQueue = [];
    } else if (state.heldDir) {
      tryStep(state, state.heldDir);
    }
  }
  if (k.moving) {
    const dx = k.tx - k.px, dy = k.ty - k.py;
    const dist = Math.hypot(dx, dy);
    const step = MOVE_CELLS_PER_S * dt;
    k.walkCycle += dt * 11;
    if (dist <= step) arriveAtCell(state);
    else { k.px += (dx / dist) * step; k.py += (dy / dist) * step; }
  }

  for (const w of state.wraiths) updateWraith(state, w, dt);
  wraithTouch(state);
}

// Light radius in cells, from lamp oil: a full lamp sees ~4.6 cells,
// a dead one barely past your boots.
export function lightRadiusCells(state) {
  return 1.6 + (state.keeper.oil / OIL_MAX) * 3.0;
}

export function gradeFor(state) {
  const parTotal = LEVELS.reduce((s, l) => s + l.par, 0);
  if (state.totalTime <= parTotal * 0.85) return 'S — Keeper of the First Light';
  if (state.totalTime <= parTotal * 1.15) return 'A — Sure-footed in fog';
  if (state.totalTime <= parTotal * 1.6) return 'B — The harbour knows your step';
  return 'C — Out, and that is what counts';
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
