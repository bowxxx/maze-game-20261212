// Maze generation and route-finding for Tidebloom.
// Cells carry four walls [north, east, south, west]; a recursive-backtracker
// carves a perfect maze, then braiding knocks out extra walls so loops give
// the swimmer real route choices (and wrong turns worth regretting).
import { makeRandom, shuffled } from "./random.js";

export const DIRS = [
  { dx: 0, dy: -1, wall: 0, opposite: 2, name: "north" },
  { dx: 1, dy: 0, wall: 1, opposite: 3, name: "east" },
  { dx: 0, dy: 1, wall: 2, opposite: 0, name: "south" },
  { dx: -1, dy: 0, wall: 3, opposite: 1, name: "west" },
];

export function key(x, y) {
  return x + "," + y;
}

export function generateMaze(cols, rows, seed, braid) {
  const rand = makeRandom(seed);
  const cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      cells.push({ x, y, walls: [true, true, true, true], visited: false });
    }
  }
  const at = (x, y) => cells[y * cols + x];
  const stack = [at(0, 0)];
  at(0, 0).visited = true;
  while (stack.length) {
    const cell = stack[stack.length - 1];
    const options = DIRS.filter((d) => {
      const nx = cell.x + d.dx;
      const ny = cell.y + d.dy;
      return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !at(nx, ny).visited;
    });
    if (!options.length) {
      stack.pop();
      continue;
    }
    const dir = options[Math.floor(rand() * options.length)];
    const next = at(cell.x + dir.dx, cell.y + dir.dy);
    cell.walls[dir.wall] = false;
    next.walls[dir.opposite] = false;
    next.visited = true;
    stack.push(next);
  }
  // Braid: remove a share of remaining interior walls to create loops.
  for (const cell of cells) {
    for (const dir of [DIRS[1], DIRS[2]]) {
      const nx = cell.x + dir.dx;
      const ny = cell.y + dir.dy;
      if (nx >= cols || ny >= rows) continue;
      if (cell.walls[dir.wall] && rand() < braid) {
        cell.walls[dir.wall] = false;
        at(nx, ny).walls[dir.opposite] = false;
      }
    }
  }
  return { cols, rows, cells, at };
}

// Breadth-first distances from a cell, honouring an optional blocked set
// (closed tide gates). Returns a Map of "x,y" -> distance.
export function distancesFrom(maze, sx, sy, blocked) {
  const dist = new Map([[key(sx, sy), 0]]);
  const queue = [{ x: sx, y: sy }];
  while (queue.length) {
    const cell = queue.shift();
    const here = maze.at(cell.x, cell.y);
    for (const dir of DIRS) {
      if (here.walls[dir.wall]) continue;
      const nx = cell.x + dir.dx;
      const ny = cell.y + dir.dy;
      if (nx < 0 || ny < 0 || nx >= maze.cols || ny >= maze.rows) continue;
      if (blocked && blocked.has(key(nx, ny))) continue;
      const k = key(nx, ny);
      if (!dist.has(k)) {
        dist.set(k, dist.get(key(cell.x, cell.y)) + 1);
        queue.push({ x: nx, y: ny });
      }
    }
  }
  return dist;
}

// Shortest route as a list of cells (excluding the start), or null.
export function findRoute(maze, sx, sy, tx, ty, blocked) {
  if (sx === tx && sy === ty) return [];
  const prev = new Map([[key(sx, sy), null]]);
  const queue = [{ x: sx, y: sy }];
  while (queue.length) {
    const cell = queue.shift();
    const here = maze.at(cell.x, cell.y);
    for (const dir of DIRS) {
      if (here.walls[dir.wall]) continue;
      const nx = cell.x + dir.dx;
      const ny = cell.y + dir.dy;
      if (nx < 0 || ny < 0 || nx >= maze.cols || ny >= maze.rows) continue;
      if (blocked && blocked.has(key(nx, ny)) && !(nx === tx && ny === ty)) continue;
      const k = key(nx, ny);
      if (prev.has(k)) continue;
      prev.set(k, cell);
      if (nx === tx && ny === ty) {
        const route = [];
        let cursor = { x: nx, y: ny };
        while (cursor && !(cursor.x === sx && cursor.y === sy)) {
          route.unshift(cursor);
          cursor = prev.get(key(cursor.x, cursor.y));
        }
        return route;
      }
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}

// Cells that are dead ends (three walls) — good hiding spots for pearls.
export function deadEnds(maze) {
  return maze.cells.filter((c) => c.walls.filter(Boolean).length === 3);
}

// Spread n picks far apart: greedy max-min distance over shuffled candidates.
export function spreadPicks(candidates, n, rand, distanceOf) {
  const pool = shuffled(candidates, rand);
  const picks = [];
  while (picks.length < n && pool.length) {
    let best = pool[0];
    let bestScore = -1;
    for (const candidate of pool) {
      let nearest = Infinity;
      for (const chosen of picks) {
        nearest = Math.min(nearest, distanceOf(candidate, chosen));
      }
      const score = picks.length ? nearest : rand() * 1000;
      if (score > bestScore) {
        bestScore = score;
        best = candidate;
      }
    }
    picks.push(best);
    pool.splice(pool.indexOf(best), 1);
  }
  return picks;
}
