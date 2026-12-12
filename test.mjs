// Headless tests: engine rules, adversarial cases, and a click on every
// button in every phase (the exact hit boxes the renderer draws).

import { newGame, loadLevel, move, tick, useHint, chartPct, fogRadius,
  fmtTime, LEVELS, HINT_COST, OIL_BONUS } from './game/src/engine.js';
import { generateMaze, bfsDistances, bfsPath, neighbours } from './game/src/maze.js';
import { createUi, buttonsFor, clickUi, keyUi } from './game/src/ui.js';

let passed = 0, failed = 0;
function ok(cond, name) {
  if (cond) { passed++; console.log(`  ok ${name}`); }
  else { failed++; console.log(`  FAIL ${name}`); }
}

function walkTo(g, target) {
  const path = bfsPath(g.maze, g.player, target);
  const cols = g.maze.cols;
  let last = 'moved';
  for (let k = 1; k < path.length; k++) {
    const dx = (path[k] % cols) - (path[k - 1] % cols);
    const dy = ((path[k] / cols) | 0) - ((path[k - 1] / cols) | 0);
    last = move(g, dy < 0 ? 0 : dx > 0 ? 1 : dy > 0 ? 2 : 3);
  }
  return last;
}

function snapshot(ui) {
  const g = ui.game;
  return JSON.stringify({
    phase: ui.phase, status: g.status, paused: g.paused, level: g.level,
    steps: g.totalSteps, time: Math.round(g.timeLeft), message: g.message,
    hasKey: g.hasKey, score: g.score, seed: g.seed, hints: g.hintsUsed,
  });
}

// --- Maze generation -------------------------------------------------------
for (const [i, cfg] of LEVELS.entries()) {
  const maze = generateMaze(cfg.cols, cfg.rows, 4242 + i);
  const dist = bfsDistances(maze, 0);
  ok(dist.every((d) => d >= 0), `watch ${i + 1} maze fully connected`);
  const again = generateMaze(cfg.cols, cfg.rows, 4242 + i);
  ok(JSON.stringify(again.walls) === JSON.stringify(maze.walls),
    `watch ${i + 1} maze deterministic per seed`);
}
ok(LEVELS[0].cols < LEVELS[1].cols && LEVELS[1].cols < LEVELS[2].cols,
  'three mazes grow in size');
ok(LEVELS[0].fog > LEVELS[2].fog, 'fog thickens on later watches');

// --- Core rules ------------------------------------------------------------
{
  const g = newGame();
  ok(g.status === 'playing' && !g.hasKey, 'new game starts keyless');
  ok(g.key !== g.gate && g.key !== g.player, 'key placed away from start and gate');
  // Wall collision: find a walled direction and ram it.
  const walled = [0, 1, 2, 3].find((d) => g.maze.walls[g.player] & [1, 2, 4, 8][d]);
  const before = g.player;
  ok(move(g, walled) === 'blocked' && g.player === before, 'wall collision blocks movement');
  ok(g.steps === 0, 'blocked move costs no step');
}
{
  const g = newGame();
  // Gate refuses the keyless: stand beside it and try to enter.
  const beside = neighbours(g.maze, g.gate)[0];
  g.player = beside;
  const cols = g.maze.cols;
  const dx = (g.gate % cols) - (beside % cols);
  const dy = ((g.gate / cols) | 0) - ((beside / cols) | 0);
  const dir = dy < 0 ? 0 : dx > 0 ? 1 : dy > 0 ? 2 : 3;
  ok(move(g, dir) === 'locked' && g.player === beside, 'gate locked without brass key');
  g.hasKey = true; g.keyTaken = true;
  ok(move(g, dir) === 'gate' && g.status === 'level-clear', 'key opens the gate');
  ok(g.score > 0 && g.cleared.length === 1, 'clearing a watch scores');
}
{
  const g = newGame();
  const pct0 = chartPct(g);
  ok(walkTo(g, g.key) === 'key' && g.hasKey, 'walking to the key picks it up');
  ok(chartPct(g) > pct0, 'chart inks in as you explore');
  ok(walkTo(g, g.gate) === 'gate', 'key carrier reaches the gate');
}
{
  const g = newGame();
  const lamp = [...g.lamps][0];
  g.timeLeft = 50;
  const ev = walkTo(g, lamp);
  ok(ev === 'oil' || g.timeLeft > 50, 'oil flask buys lamp time');
  ok(!g.lamps.has(lamp), 'oil flask consumed once');
  ok(OIL_BONUS > 0, 'oil bonus is positive');
}
{
  const g = newGame();
  const t0 = g.timeLeft;
  ok(useHint(g) && g.timeLeft === t0 - HINT_COST, 'hint costs lamp oil');
  ok(g.hintPath.length > 1 && g.hintPath[g.hintPath.length - 1] === g.key,
    'hint routes to the key before pickup');
  walkTo(g, g.key);
  useHint(g);
  ok(g.hintPath[g.hintPath.length - 1] === g.gate, 'hint routes to the gate with key');
  g.timeLeft = HINT_COST;
  ok(!useHint(g), 'hint refused when oil too low');
}
{
  const g = newGame();
  tick(g, g.cfg.time + 5);
  ok(g.status === 'failed' && g.timeLeft === 0, 'lamp dies when oil runs out');
  ok(move(g, 0) === 'ignored', 'no movement after failure');
}
{
  const g = newGame();
  g.paused = true;
  const t0 = g.timeLeft;
  tick(g, 10);
  ok(g.timeLeft === t0, 'pause freezes the oil timer');
  ok(move(g, 1) === 'ignored', 'no movement while paused');
  ok(!useHint(g), 'no hint while paused');
}
{
  const g = newGame();
  const r0 = fogRadius(g);
  g.timeLeft = g.cfg.time * 0.1;
  ok(fogRadius(g) < r0, 'lantern light shrinks as oil dies');
  ok(fmtTime(65) === '1:05' && fmtTime(9) === '0:09' && fmtTime(0) === '0:00',
    'clock formats mm:ss');
}
{
  // Full playthrough: all three watches, in order, to completion.
  const g = newGame();
  for (let lv = 0; lv < 3; lv++) {
    walkTo(g, g.key);
    const ev = walkTo(g, g.gate);
    ok(ev === 'gate', `watch ${lv + 1} cleared by walking`);
    if (lv < 2) loadLevel(g, lv + 1);
  }
  ok(g.status === 'complete' && g.cleared.length === 3, 'all three watches complete the night');
  ok(g.score > 1000, 'full night scores well');
}

// --- Buttons in every phase -------------------------------------------------
function uiInPhase(phase) {
  const ui = createUi();
  if (phase === 'title') return ui;
  if (phase === 'help') { ui.phase = 'help'; return ui; }
  ui.phase = 'play';
  if (phase === 'paused') ui.game.paused = true;
  if (phase === 'level-clear') { walkTo(ui.game, ui.game.key); walkTo(ui.game, ui.game.gate); }
  if (phase === 'failed') tick(ui.game, ui.game.cfg.time + 1);
  if (phase === 'complete') {
    for (let lv = 0; lv < 3; lv++) {
      walkTo(ui.game, ui.game.key); walkTo(ui.game, ui.game.gate);
      if (lv < 2) loadLevel(ui.game, lv + 1);
    }
  }
  return ui;
}

const seenButtons = new Set();
for (const phase of ['title', 'help', 'play', 'paused', 'level-clear', 'complete', 'failed']) {
  const probe = uiInPhase(phase);
  for (const b of buttonsFor(probe)) {
    seenButtons.add(b.id);
    const ui = uiInPhase(phase);
    const before = snapshot(ui);
    const hit = clickUi(ui, b.x + b.w / 2, b.y + b.h / 2);
    ok(hit && snapshot(ui) !== before, `button "${b.id}" in ${phase} acts`);
  }
}
ok(seenButtons.size >= 10, `button coverage across phases (${seenButtons.size} distinct)`);

{
  const ui = createUi();
  ok(!clickUi(ui, 4, 4), 'clicking empty sea does nothing');
  ok(keyUi(ui, 'Enter') && ui.phase === 'play', 'Enter starts from title');
  const p0 = ui.game.player;
  // Walk east or north, whichever is open, via keyboard codes.
  const open = [1, 0, 2, 3].find((d) => !(ui.game.maze.walls[p0] & [1, 2, 4, 8][d]));
  ok(keyUi(ui, ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'][open])
    && ui.game.player !== p0, 'arrow keys walk the keeper');
  ok(keyUi(ui, 'KeyP') && ui.game.paused, 'P pauses');
  ok(keyUi(ui, 'KeyP') && !ui.game.paused, 'P resumes');
  const t0 = ui.game.timeLeft;
  ok(keyUi(ui, 'KeyH') && ui.game.timeLeft < t0, 'H buys a hint');
}
{
  // Restart spam: hammering restart always leaves a playable harbour.
  const ui = uiInPhase('play');
  const restart = buttonsFor(ui).find((b) => b.id === 'restart');
  let allOk = true;
  for (let i = 0; i < 25; i++) {
    walkTo(ui.game, ui.game.key);
    if (!clickUi(ui, restart.x + restart.w / 2, restart.y + restart.h / 2)) allOk = false;
    if (ui.game.status !== 'playing' || ui.game.hasKey || ui.game.level !== 0) allOk = false;
  }
  ok(allOk, 'restart spam leaves a playable harbour');
}
{
  // Help from play pauses the fog; back resumes it.
  const ui = uiInPhase('play');
  const help = buttonsFor(ui).find((b) => b.id === 'help');
  clickUi(ui, help.x + help.w / 2, help.y + help.h / 2);
  ok(ui.phase === 'help' && ui.game.paused, 'help from play pauses the game');
  const back = buttonsFor(ui).find((b) => b.id === 'back');
  clickUi(ui, back.x + back.w / 2, back.y + back.h / 2);
  ok(ui.phase === 'play' && !ui.game.paused, 'back from help resumes play');
}

console.log(`\n${passed}/${passed + failed} tests PASS`);
process.exit(failed ? 1 : 0);
