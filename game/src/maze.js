// Seeded harbour mazes: recursive-backtracker carving, a little braiding so
// loops reward chart-reading, BFS distances for key/gate/lamp placement.

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export const DIRS = [
  { dx: 0, dy: -1, wall: 1, opp: 4 }, // north
  { dx: 1, dy: 0, wall: 2, opp: 8 },  // east
  { dx: 0, dy: 1, wall: 4, opp: 1 },  // south
  { dx: -1, dy: 0, wall: 8, opp: 2 }, // west
];

// walls[i] is a bitmask of standing walls (1=N 2=E 4=S 8=W).
export function generateMaze(cols, rows, seed) {
  const rng = makeRng(seed);
  const walls = new Array(cols * rows).fill(15);
  const seen = new Array(cols * rows).fill(false);
  const stack = [0];
  seen[0] = true;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const cx = cur % cols, cy = (cur / cols) | 0;
    const options = [];
    for (const d of DIRS) {
      const nx = cx + d.dx, ny = cy + d.dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (!seen[ny * cols + nx]) options.push({ d, n: ny * cols + nx });
    }
    if (!options.length) { stack.pop(); continue; }
    const { d, n } = options[(rng() * options.length) | 0];
    walls[cur] &= ~d.wall;
    walls[n] &= ~d.opp;
    seen[n] = true;
    stack.push(n);
  }
  // Braid: knock through ~12% of remaining interior walls to open loops.
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = y * cols + x;
    if (x + 1 < cols && (walls[i] & 2) && rng() < 0.12) { walls[i] &= ~2; walls[i + 1] &= ~8; }
    if (y + 1 < rows && (walls[i] & 4) && rng() < 0.12) { walls[i] &= ~4; walls[i + cols] &= ~1; }
  }
  return { cols, rows, walls };
}

export function neighbours(maze, i) {
  const { cols, rows, walls } = maze;
  const x = i % cols, y = (i / cols) | 0, out = [];
  for (const d of DIRS) {
    if (walls[i] & d.wall) continue;
    const nx = x + d.dx, ny = y + d.dy;
    if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
    out.push(ny * cols + nx);
  }
  return out;
}

export function bfsDistances(maze, from) {
  const dist = new Array(maze.cols * maze.rows).fill(-1);
  dist[from] = 0;
  const queue = [from];
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    for (const n of neighbours(maze, cur)) {
      if (dist[n] === -1) { dist[n] = dist[cur] + 1; queue.push(n); }
    }
  }
  return dist;
}

export function bfsPath(maze, from, to) {
  if (from === to) return [from];
  const prev = new Array(maze.cols * maze.rows).fill(-2);
  prev[from] = -1;
  const queue = [from];
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    for (const n of neighbours(maze, cur)) {
      if (prev[n] !== -2) continue;
      prev[n] = cur;
      if (n === to) {
        const path = [to];
        let p = cur;
        while (p !== -1) { path.push(p); p = prev[p]; }
        return path.reverse();
      }
      queue.push(n);
    }
  }
  return [];
}

export const idx = (maze, x, y) => y * maze.cols + x;
export const cellX = (maze, i) => i % maze.cols;
export const cellY = (maze, i) => (i / maze.cols) | 0;
