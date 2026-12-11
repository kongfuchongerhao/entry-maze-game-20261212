// Headless rule tests for The Lantern Keeper's Maze. Pure Node, no browser:
// world.js and maze.js are DOM-free, so the full game loop — generation,
// movement, key/gate, oil, wraiths, hints, buttons, scoring — is driven
// here exactly as input.js drives it. Run: node test.mjs

import { generateMaze, findPath, distanceField, canMove } from './game/src/maze.js';
import {
  createRun, startRun, update, loadLevel, nextLevel, useHint, togglePause,
  restartLevel, clickToWalk, setHeldDir, exploredFraction, lightRadiusCells,
  gradeFor, formatTime, PHASES,
} from './game/src/world.js';
import { buttonsFor } from './game/src/hud.js';
import { pressButton } from './game/src/input.js';
import { LEVELS } from './game/src/config.js';

let pass = 0, fail = 0;
function check(name, cond) {
  if (cond) { pass++; console.log(`  ok ${name}`); }
  else { fail++; console.log(`FAIL ${name}`); }
}
function tick(state, seconds) {
  const steps = Math.ceil(seconds / (1 / 60));
  for (let i = 0; i < steps; i++) update(state, 1 / 60);
}
// Walk the keeper cell-to-cell through real movement until he arrives.
function walkTo(state, tx, ty, maxSeconds = 120) {
  let t = 0;
  while ((state.keeper.cx !== tx || state.keeper.cy !== ty || state.keeper.moving) && t < maxSeconds) {
    if (!state.keeper.moving && state.phase === PHASES.PLAY) {
      if (!clickToWalk(state, tx, ty)) break;
    }
    update(state, 1 / 60);
    t += 1 / 60;
    if (state.phase !== PHASES.PLAY) break;
  }
  return state.keeper.cx === tx && state.keeper.cy === ty;
}

// --- generation: every harbour, many seeds, always solvable -------------
for (const spec of LEVELS) {
  let solvable = true, loops = false;
  for (let seed = 1; seed <= 40; seed++) {
    const maze = generateMaze(spec.cols, spec.rows, seed * 131);
    const dist = distanceField(maze, 0, spec.rows - 1);
    if ([...dist].some((d) => d === -1)) solvable = false;
    let openings = 0;
    for (const c of maze.cells) openings += Object.values(c.walls).filter((w) => !w).length;
    if (openings / 2 > spec.cols * spec.rows - 1) loops = true; // braided: more than a tree
  }
  check(`${spec.name}: 40 seeds fully connected`, solvable);
  check(`${spec.name}: braiding creates loops`, loops);
}
{
  const maze = generateMaze(19, 13, 42);
  const path = findPath(maze, 0, 12, 18, 0);
  check('A* finds a start-to-corner path', Array.isArray(path) && path.length > 20);
  let legal = true;
  for (let i = 1; i < path.length; i++) {
    const dx = path[i].x - path[i - 1].x, dy = path[i].y - path[i - 1].y;
    const dir = dx === 1 ? 'e' : dx === -1 ? 'w' : dy === 1 ? 's' : 'n';
    if (Math.abs(dx) + Math.abs(dy) !== 1 || !canMove(maze, path[i - 1].x, path[i - 1].y, dir)) legal = false;
  }
  check('A* path never crosses a wall', legal);
  check('A* refuses out-of-bounds goal', findPath(maze, 0, 12, 99, 99) === null);
  const a = generateMaze(15, 11, 7), b = generateMaze(15, 11, 7);
  check('same seed builds the same maze', JSON.stringify(a.cells) === JSON.stringify(b.cells));
}

// --- a full honest run through all three harbours ------------------------
{
  const s = createRun(20261212);
  check('run opens on the title phase', s.phase === PHASES.TITLE);
  startRun(s);
  check('start enters play at harbour I', s.phase === PHASES.PLAY && s.levelIndex === 0);
  const explored0 = exploredFraction(s);
  check('chart starts nearly blank', explored0 > 0 && explored0 < 0.15);

  // Gate refuses without the key.
  s.wraiths = [];
  walkTo(s, s.exit.x, s.exit.y);
  check('locked gate does not finish the harbour', s.phase === PHASES.PLAY && !s.keeper.hasKey);
  check('locked gate explains itself', /chained/.test(s.message));

  // Key, then gate.
  walkTo(s, s.key.x, s.key.y);
  check('walking over the key picks it up', s.keeper.hasKey && s.key.taken);
  check('chart filled in as we walked', exploredFraction(s) > explored0 + 0.2);
  check('steps were counted', s.totalSteps > 30);
  walkTo(s, s.exit.x, s.exit.y);
  check('key + gate clears harbour I', s.phase === PHASES.LEVEL_DONE && s.levelResults.length === 1);
  check('harbour score banked', s.score > 500);
  check('next harbour loads', nextLevel(s) && s.levelIndex === 1 && s.phase === PHASES.PLAY);

  for (let lvl = 1; lvl < 3; lvl++) {
    s.wraiths = [];
    walkTo(s, s.key.x, s.key.y);
    walkTo(s, s.exit.x, s.exit.y);
    if (lvl < 2) nextLevel(s);
  }
  check('third gate wins the run', s.phase === PHASES.WON && s.levelResults.length === 3);
  check('final score positive after step tax', s.score > 0);
  check('grade is awarded', typeof gradeFor(s) === 'string' && gradeFor(s).length > 3);
}

// --- oil, light, wraiths, hints: the pressure systems --------------------
{
  const s = createRun(99);
  startRun(s);
  s.wraiths = [];
  const lightFull = lightRadiusCells(s);
  tick(s, 20);
  check('oil drains over time', s.keeper.oil < 100);
  check('light shrinks as oil falls', lightRadiusCells(s) < lightFull);
  s.keeper.oil = 10;
  const flask = s.oils[0];
  walkTo(s, flask.x, flask.y);
  check('oil flask refills the lamp', flask.taken && s.keeper.oil > 30);
  s.keeper.oil = 0.01;
  tick(s, 5);
  check('oil never goes negative', s.keeper.oil === 0);
  check('dead lamp still sees past your boots', lightRadiusCells(s) >= 1.6);
}
{
  const s = createRun(7);
  startRun(s);
  const w = s.wraiths[0];
  const before = s.totalTime;
  w.px = s.keeper.px; w.py = s.keeper.py; w.tx = w.px; w.ty = w.py; w.cx = s.keeper.cx; w.cy = s.keeper.cy;
  update(s, 1 / 60);
  check('wraith touch adds the time penalty', s.totalTime >= before + 6);
  check('wraith touch grants brief safety', s.keeper.invulnT > 0);
  const t2 = s.totalTime;
  w.px = s.keeper.px; w.py = s.keeper.py; w.tx = w.px; w.ty = w.py;
  update(s, 1 / 60);
  check('no double penalty while blinking safe', s.totalTime < t2 + 1);
}
{
  const s = createRun(11);
  startRun(s);
  const t0 = s.totalTime;
  check('hint draws a path', useHint(s) && Array.isArray(s.hintPath) && s.hintPath.length > 2);
  check('hint costs 8 seconds', s.totalTime === t0 + 8);
  useHint(s); useHint(s);
  check('fourth hint refused (3 per run)', !useHint(s) && s.hintsLeft === 0);
}

// --- adversarial: wall-hugging, spam, state abuse ------------------------
{
  const s = createRun(5);
  startRun(s);
  s.wraiths = [];
  // Hold into a wall for 5 seconds: no clipping, no phantom steps.
  const wallDir = ['n', 'e', 's', 'w'].find((d) => !canMove(s.maze, s.keeper.cx, s.keeper.cy, d));
  setHeldDir(s, wallDir);
  tick(s, 5);
  check('holding into a wall never clips through', s.keeper.cx === s.start.x && s.keeper.cy === s.start.y);
  check('wall-hugging counts no steps', s.totalSteps === 0);
  setHeldDir(s, null);
  // Click spam to unreachable / same cell.
  check('clicking own cell is a no-op', clickToWalk(s, s.keeper.cx, s.keeper.cy) === false);
  check('clicking outside the maze is a no-op', clickToWalk(s, -3, 99) === false);
  // Pause freezes the clock.
  togglePause(s);
  const frozen = s.totalTime;
  tick(s, 3);
  check('pause freezes clock and steps', s.totalTime === frozen && s.phase === PHASES.PAUSED);
  togglePause(s);
  check('resume returns to play', s.phase === PHASES.PLAY);
  // Restart spam keeps a coherent state.
  for (let i = 0; i < 10; i++) restartLevel(s);
  check('restart spam leaves a playable harbour', s.phase === PHASES.PLAY && s.keeper.oil === 100);
}

// --- every painted button actually does something -------------------------
{
  const s = createRun(3);
  const seen = new Set();
  const phases = [PHASES.TITLE, PHASES.HELP, PHASES.PLAY, PHASES.PAUSED, PHASES.LEVEL_DONE, PHASES.WON];
  for (const phase of phases) {
    s.phase = phase;
    if (phase === PHASES.LEVEL_DONE) s.levelResults = [{ name: 'x', time: 1, steps: 1, chart: 0.5, score: 1 }];
    for (const b of buttonsFor(s)) {
      seen.add(b.id);
      const probe = createRun(3);
      probe.phase = phase;
      probe.levelResults = s.levelResults;
      probe.keeper.oil = 37;
      const before = JSON.stringify([probe.phase, probe.totalTime, probe.hintsLeft, probe.levelIndex, probe.keeper.oil]);
      const acted = pressButton(probe, b.id);
      const after = JSON.stringify([probe.phase, probe.totalTime, probe.hintsLeft, probe.levelIndex, probe.keeper.oil]);
      check(`button "${b.id}" in ${phase} acts`, acted && before !== after);
    }
  }
  check('all eight buttons exist across phases', seen.size === 8);
}

check('clock formats mm:ss', formatTime(0) === '00:00' && formatTime(75) === '01:15' && formatTime(314) === '05:14');

console.log(`\n${pass}/${pass + fail} tests PASS`);
process.exit(fail ? 1 : 0);
