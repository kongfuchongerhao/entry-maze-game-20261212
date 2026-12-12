// The Lantern Keeper's Maze — pure game state, no DOM, no canvas.
// Three fog-bound harbour mazes. Each watch: find the brass key in the fog,
// carry it to the lighthouse gate before the lamp-oil timer burns out.
// Your chart inks in every corridor you walk; oil flasks buy time and light.

import { generateMaze, bfsDistances, bfsPath, neighbours, makeRng, DIRS } from './maze.js';

export const LEVELS = [
  { name: 'LOW TIDE QUAY', cols: 15, rows: 11, time: 150, fog: 3.4 },
  { name: 'FOG BELL REACH', cols: 19, rows: 13, time: 185, fog: 3.0 },
  { name: 'LIGHTHOUSE STAIR', cols: 23, rows: 15, time: 220, fog: 2.7 },
];

export const HINT_COST = 10;   // seconds of lamp oil per hint
export const OIL_BONUS = 18;   // seconds per oil flask

function placeLevel(levelIdx, seed) {
  const cfg = LEVELS[levelIdx];
  const maze = generateMaze(cfg.cols, cfg.rows, seed + levelIdx * 7919);
  const start = (cfg.rows - 1) * cfg.cols;              // south-west quay
  const gate = cfg.cols - 1;                            // north-east lighthouse
  const dist = bfsDistances(maze, start);
  const rng = makeRng(seed * 31 + levelIdx * 131);
  // Brass key: a far dead-end, off the direct start->gate route.
  const route = new Set(bfsPath(maze, start, gate));
  let key = -1, best = -1;
  for (let i = 0; i < dist.length; i++) {
    if (i === start || i === gate || route.has(i)) continue;
    const deadEnd = neighbours(maze, i).length === 1;
    const score = dist[i] + (deadEnd ? 14 : 0) + rng() * 4;
    if (score > best) { best = score; key = i; }
  }
  // Oil flasks: spread out, moderately far from start, never on key/gate.
  const lamps = new Set();
  const candidates = dist.map((d, i) => [d, i])
    .filter(([d, i]) => d > 8 && i !== key && i !== gate && i !== start)
    .sort((a, b) => (b[0] + rng() * 30) - (a[0] + rng() * 30));
  for (const [, i] of candidates) {
    if (lamps.size >= 3) break;
    let far = true;
    for (const other of lamps) {
      const dx = (i % cfg.cols) - (other % cfg.cols);
      const dy = ((i / cfg.cols) | 0) - ((other / cfg.cols) | 0);
      if (Math.abs(dx) + Math.abs(dy) < 6) far = false;
    }
    if (far) lamps.add(i);
  }
  return { cfg, maze, start, gate, key, lamps };
}

export function newGame(seed = 20261212) {
  const g = {
    seed, level: 0, status: 'playing', // playing | level-clear | complete | failed
    paused: false, steps: 0, totalSteps: 0, elapsed: 0,
    score: 0, hintsUsed: 0, message: '', messageT: 0,
    hintPath: [], hintT: 0, cleared: [], flash: 0,
  };
  loadLevel(g, 0);
  return g;
}

export function loadLevel(g, levelIdx) {
  const placed = placeLevel(levelIdx, g.seed);
  Object.assign(g, placed);
  g.level = levelIdx;
  g.player = placed.start;
  g.facing = 0; // DIRS index, for the keeper's lantern arm
  g.hasKey = false;
  g.keyTaken = false;
  g.timeLeft = placed.cfg.time;
  g.levelSteps = 0;
  g.explored = new Set();
  g.hintPath = [];
  g.hintT = 0;
  g.status = 'playing';
  g.paused = false;
  reveal(g);
  g.message = `WATCH ${levelIdx + 1}: FIND THE BRASS KEY`;
  g.messageT = 4;
  return g;
}

// The chart inks in the player's cell and its open neighbours.
function reveal(g) {
  g.explored.add(g.player);
  for (const n of neighbours(g.maze, g.player)) g.explored.add(n);
}

export function chartPct(g) {
  return Math.round((g.explored.size / (g.maze.cols * g.maze.rows)) * 100);
}

// dirIdx into DIRS. Returns an event string for the shell to react to.
export function move(g, dirIdx) {
  if (g.status !== 'playing' || g.paused) return 'ignored';
  const d = DIRS[dirIdx];
  g.facing = dirIdx;
  if (g.maze.walls[g.player] & d.wall) {
    g.message = 'STONE WALL. THE FOG LAUGHS.';
    g.messageT = 1.6;
    return 'blocked';
  }
  const x = (g.player % g.maze.cols) + d.dx;
  const y = ((g.player / g.maze.cols) | 0) + d.dy;
  const next = y * g.maze.cols + x;
  if (next === g.gate && !g.hasKey) {
    g.message = 'THE LIGHTHOUSE GATE IS LOCKED. BRASS KEY FIRST.';
    g.messageT = 2.6;
    return 'locked';
  }
  g.player = next;
  g.steps++; g.totalSteps++; g.levelSteps++;
  reveal(g);
  if (next === g.key && !g.keyTaken) {
    g.keyTaken = true; g.hasKey = true; g.flash = 1;
    g.message = 'BRASS KEY IN HAND. NOW THE LIGHTHOUSE GATE.';
    g.messageT = 3.2;
    return 'key';
  }
  if (g.lamps.has(next)) {
    g.lamps.delete(next);
    g.timeLeft += OIL_BONUS; g.flash = 0.6;
    g.message = `LAMP OIL +${OIL_BONUS}S. THE LIGHT HOLDS.`;
    g.messageT = 2.4;
    return 'oil';
  }
  if (next === g.gate && g.hasKey) {
    const bonus = Math.max(0, Math.round(g.timeLeft)) * 4;
    const gained = 400 + bonus - g.levelSteps;
    g.score += gained;
    g.cleared.push({ level: g.level, steps: g.levelSteps, timeLeft: Math.round(g.timeLeft), gained, chart: chartPct(g) });
    g.flash = 1;
    if (g.level >= LEVELS.length - 1) {
      g.status = 'complete';
      g.message = 'THE LIGHT IS LIT. ALL THREE WATCHES KEPT.';
    } else {
      g.status = 'level-clear';
      g.message = `GATE OPEN. +${gained} PTS. NEXT WATCH AWAITS.`;
    }
    g.messageT = 99;
    return 'gate';
  }
  return 'moved';
}

export function tick(g, dt) {
  if (g.messageT > 0 && g.messageT < 90) g.messageT -= dt;
  if (g.hintT > 0) { g.hintT -= dt; if (g.hintT <= 0) g.hintPath = []; }
  if (g.flash > 0) g.flash = Math.max(0, g.flash - dt * 1.4);
  if (g.status !== 'playing' || g.paused) return;
  g.elapsed += dt;
  g.timeLeft -= dt;
  if (g.timeLeft <= 0) {
    g.timeLeft = 0;
    g.status = 'failed';
    g.message = 'THE LAMP DIED IN THE FOG.';
    g.messageT = 99;
  }
}

// Hint: chart a glowing route to the current objective, paid in lamp oil.
export function useHint(g) {
  if (g.status !== 'playing' || g.paused) return false;
  if (g.timeLeft <= HINT_COST + 1) {
    g.message = 'NOT ENOUGH OIL TO SPARE FOR A HINT.';
    g.messageT = 2.2;
    return false;
  }
  g.timeLeft -= HINT_COST;
  g.hintsUsed++;
  const target = g.hasKey ? g.gate : g.key;
  g.hintPath = bfsPath(g.maze, g.player, target);
  g.hintT = 6;
  g.message = `THE CHART WHISPERS A ROUTE. -${HINT_COST}S OIL.`;
  g.messageT = 2.6;
  return true;
}

// Every drawn button, with its hit box in 1280x720 logical space. The shell
// and the headless tests click these exact boxes: no dead buttons.
export const BUTTONS = [
  { id: 'hint', label: 'HINT -10S', x: 920, y: 652, w: 150, h: 48 },
  { id: 'pause', label: 'PAUSE', x: 1082, y: 652, w: 150, h: 48 },
  { id: 'restart', label: 'RESTART', x: 920, y: 592, w: 150, h: 48 },
  { id: 'action', label: 'NEXT WATCH', x: 1082, y: 592, w: 150, h: 48 },
];

export function buttonLabel(g, id) {
  if (id === 'pause') return g.paused ? 'RESUME' : 'PAUSE';
  if (id === 'action') {
    if (g.status === 'level-clear') return 'NEXT WATCH';
    if (g.status === 'complete' || g.status === 'failed') return 'PLAY AGAIN';
    return 'OBJECTIVE';
  }
  return BUTTONS.find((b) => b.id === id).label;
}

// Returns true when the click landed on a button and changed state.
export function clickButton(g, px, py) {
  for (const b of BUTTONS) {
    if (px < b.x || px > b.x + b.w || py < b.y || py > b.y + b.h) continue;
    if (b.id === 'hint') return useHint(g);
    if (b.id === 'pause') {
      if (g.status !== 'playing') return false;
      g.paused = !g.paused;
      g.message = g.paused ? 'THE FOG WAITS WITH YOU.' : 'BACK INTO THE FOG.';
      g.messageT = 2;
      return true;
    }
    if (b.id === 'restart') {
      const seed = g.seed;
      Object.assign(g, newGame(seed));
      g.message = 'A FRESH NIGHT. WATCH 1 BEGINS AGAIN.';
      g.messageT = 3;
      return true;
    }
    if (b.id === 'action') {
      if (g.status === 'level-clear') { loadLevel(g, g.level + 1); return true; }
      if (g.status === 'complete' || g.status === 'failed') {
        Object.assign(g, newGame(g.seed + 1));
        return true;
      }
      g.message = g.hasKey ? 'OBJECTIVE: THE LIGHTHOUSE GATE, NORTH-EAST.'
        : 'OBJECTIVE: THE BRASS KEY HIDES IN A DEAD END.';
      g.messageT = 3;
      return true;
    }
  }
  return false;
}

export function fogRadius(g) {
  // Lantern light shrinks as oil runs low; the endgame is genuinely darker.
  const frac = Math.max(0, Math.min(1, g.timeLeft / g.cfg.time));
  return g.cfg.fog * (0.72 + 0.38 * frac);
}

export function fmtTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${(s / 60) | 0}:${String(s % 60).padStart(2, '0')}`;
}
