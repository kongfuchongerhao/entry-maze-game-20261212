// Maze generation and pathfinding. Pure logic, no DOM: the headless tests
// import this module directly and prove every generated maze is solvable.
//
// A maze is a grid of cells; each cell carries four walls (n/e/s/w). The
// generator is a recursive backtracker, then "braided": a fraction of the
// remaining interior walls are knocked through so the harbour has loops to
// flee a wraith around instead of only dead ends.

export const DIRS = [
  { key: 'n', dx: 0, dy: -1, opp: 's' },
  { key: 'e', dx: 1, dy: 0, opp: 'w' },
  { key: 's', dx: 0, dy: 1, opp: 'n' },
  { key: 'w', dx: -1, dy: 0, opp: 'e' },
];

// Deterministic RNG (mulberry32) so a seed always builds the same harbour —
// screenshots and tests rely on it.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function cellIndex(maze, x, y) { return y * maze.cols + x; }
export function inBounds(maze, x, y) { return x >= 0 && y >= 0 && x < maze.cols && y < maze.rows; }

export function generateMaze(cols, rows, seed, braid = 0.14) {
  const rng = makeRng(seed);
  const cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      cells.push({ x, y, walls: { n: true, e: true, s: true, w: true }, seen: false });
    }
  }
  const maze = { cols, rows, cells, seed };
  const at = (x, y) => cells[y * cols + x];

  // Recursive backtracker (iterative, explicit stack).
  const stack = [at(0, rows - 1)];
  stack[0].seen = true;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = DIRS.filter((d) => {
      const nx = cur.x + d.dx, ny = cur.y + d.dy;
      return inBounds(maze, nx, ny) && !at(nx, ny).seen;
    });
    if (!options.length) { stack.pop(); continue; }
    const d = options[Math.floor(rng() * options.length)];
    const nxt = at(cur.x + d.dx, cur.y + d.dy);
    cur.walls[d.key] = false;
    nxt.walls[d.opp] = false;
    nxt.seen = true;
    stack.push(nxt);
  }
  for (const c of cells) delete c.seen;

  // Braid: open some interior walls to create loops.
  for (const c of cells) {
    for (const d of DIRS) {
      const nx = c.x + d.dx, ny = c.y + d.dy;
      if (!inBounds(maze, nx, ny) || !c.walls[d.key]) continue;
      if (rng() < braid) {
        c.walls[d.key] = false;
        at(nx, ny).walls[d.opp] = false;
      }
    }
  }
  return maze;
}

// Open neighbours of a cell: [{x, y, dir}] respecting walls.
export function openNeighbours(maze, x, y) {
  const cell = maze.cells[cellIndex(maze, x, y)];
  const out = [];
  for (const d of DIRS) {
    if (cell.walls[d.key]) continue;
    const nx = x + d.dx, ny = y + d.dy;
    if (inBounds(maze, nx, ny)) out.push({ x: nx, y: ny, dir: d.key });
  }
  return out;
}

export function canMove(maze, x, y, dirKey) {
  const cell = maze.cells[cellIndex(maze, x, y)];
  if (!cell || cell.walls[dirKey]) return false;
  const d = DIRS.find((v) => v.key === dirKey);
  return inBounds(maze, x + d.dx, y + d.dy);
}

// Breadth-first distances from a start cell over open passages.
// Returns an Int32Array, -1 for unreachable.
export function distanceField(maze, sx, sy) {
  const dist = new Int32Array(maze.cols * maze.rows).fill(-1);
  const queue = [[sx, sy]];
  dist[cellIndex(maze, sx, sy)] = 0;
  for (let head = 0; head < queue.length; head++) {
    const [x, y] = queue[head];
    const d0 = dist[cellIndex(maze, x, y)];
    for (const nb of openNeighbours(maze, x, y)) {
      const i = cellIndex(maze, nb.x, nb.y);
      if (dist[i] === -1) { dist[i] = d0 + 1; queue.push([nb.x, nb.y]); }
    }
  }
  return dist;
}

// A* shortest path from (sx,sy) to (tx,ty), inclusive of both ends,
// or null when unreachable. Used by mouse click-to-walk and the chart hint.
export function findPath(maze, sx, sy, tx, ty) {
  if (!inBounds(maze, tx, ty)) return null;
  const open = new Map();
  const cameFrom = new Map();
  const gScore = new Map();
  const startKey = cellIndex(maze, sx, sy);
  const goalKey = cellIndex(maze, tx, ty);
  const h = (x, y) => Math.abs(x - tx) + Math.abs(y - ty);
  open.set(startKey, h(sx, sy));
  gScore.set(startKey, 0);
  const pos = new Map([[startKey, [sx, sy]]]);
  while (open.size) {
    let curKey = -1, curF = Infinity;
    for (const [k, f] of open) if (f < curF) { curF = f; curKey = k; }
    if (curKey === goalKey) {
      const path = [];
      let k = curKey;
      while (k !== undefined) { path.push(pos.get(k)); k = cameFrom.get(k); }
      return path.reverse().map(([x, y]) => ({ x, y }));
    }
    open.delete(curKey);
    const [cx, cy] = pos.get(curKey);
    for (const nb of openNeighbours(maze, cx, cy)) {
      const nk = cellIndex(maze, nb.x, nb.y);
      const g = gScore.get(curKey) + 1;
      if (g < (gScore.get(nk) ?? Infinity)) {
        gScore.set(nk, g);
        cameFrom.set(nk, curKey);
        pos.set(nk, [nb.x, nb.y]);
        open.set(nk, g + h(nb.x, nb.y));
      }
    }
  }
  return null;
}

// The farthest reachable cell from a start (by true maze distance) —
// where the lighthouse gate and the brass key like to hide.
export function farthestCell(maze, sx, sy, exclude = new Set()) {
  const dist = distanceField(maze, sx, sy);
  let best = null, bestD = -1;
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const i = cellIndex(maze, x, y);
      if (exclude.has(i)) continue;
      if (dist[i] > bestD) { bestD = dist[i]; best = { x, y, dist: dist[i] }; }
    }
  }
  return best;
}
