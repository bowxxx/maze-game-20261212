// World state for one Tidebloom run: the maze, the swimmer, Sun Pearls,
// the sealed Tide Gate exit, breathing tide gates and patrolling wardens.
import { LEVELS, RULES } from "./config.js";
import { generateMaze, distancesFrom, deadEnds, spreadPicks, key, DIRS } from "./maze.js";
import { makeRandom, shuffled } from "./random.js";

export function createRun() {
  return {
    levelIndex: 0,
    totalScore: 0,
    totalMoves: 0,
    totalTimeMs: 0,
    hintsLeft: RULES.hintCharges,
    finished: false,
  };
}

export function startLevel(run, levelIndex) {
  const spec = LEVELS[levelIndex];
  const maze = generateMaze(spec.cols, spec.rows, spec.seed, spec.braid);
  const rand = makeRandom(spec.seed * 7 + 13);
  const start = { x: 0, y: spec.rows - 1 };
  const fromStart = distancesFrom(maze, start.x, start.y, null);

  // The exit is the farthest reachable cell from the start: worth finding.
  let exit = start;
  let exitDist = -1;
  for (const cell of maze.cells) {
    const d = fromStart.get(key(cell.x, cell.y)) || 0;
    if (d > exitDist) {
      exitDist = d;
      exit = { x: cell.x, y: cell.y };
    }
  }

  // Pearls hide in dead ends, spread across the garden, away from both ends.
  const pearlSpots = deadEnds(maze).filter((c) => {
    const d = fromStart.get(key(c.x, c.y)) || 0;
    return d > 6 && !(c.x === exit.x && c.y === exit.y);
  });
  const pearlCells = spreadPicks(pearlSpots, spec.pearls, rand, (a, b) =>
    Math.abs(a.x - b.x) + Math.abs(a.y - b.y));
  const pearls = pearlCells.map((c) => ({ x: c.x, y: c.y, taken: false }));

  // Tide gates sit on corridor cells (two open sides) away from the start.
  const corridorCells = maze.cells.filter((c) => {
    const open = c.walls.filter((w) => !w).length;
    const d = fromStart.get(key(c.x, c.y)) || 0;
    return open === 2 && d > 8 && !(c.x === exit.x && c.y === exit.y)
      && !pearls.some((p) => p.x === c.x && p.y === c.y);
  });
  const gateCells = spreadPicks(corridorCells, spec.tideGates, rand, (a, b) =>
    Math.abs(a.x - b.x) + Math.abs(a.y - b.y));
  const tideGates = gateCells.map((c, i) => ({
    x: c.x, y: c.y, phase: (i * 1730) % RULES.tideCycleMs,
  }));

  // Wardens patrol the far half of the garden.
  const wardenSpots = shuffled(maze.cells.filter((c) => {
    const d = fromStart.get(key(c.x, c.y)) || 0;
    return d > exitDist * 0.45 && !(c.x === exit.x && c.y === exit.y);
  }), rand);
  const wardenCells = spreadPicks(wardenSpots, spec.wardens, rand, (a, b) =>
    Math.abs(a.x - b.x) + Math.abs(a.y - b.y));
  const wardens = wardenCells.map((c) => ({
    x: c.x, y: c.y, px: c.x, py: c.y, moveAt: 0, stunUntil: 0,
  }));

  const level = {
    spec,
    maze,
    start,
    exit,
    exitDist,
    pearls,
    tideGates,
    wardens,
    player: { x: start.x, y: start.y, px: start.x, py: start.y, facing: 1, moving: null },
    explored: new Set(),
    chalk: new Set(),
    route: [],
    hintRoute: [],
    hintUntil: 0,
    moves: 0,
    pearlsTaken: 0,
    elapsedMs: 0,
    penaltyMs: 0,
    bumps: 0,
    state: "playing", // playing | paused | cleared | won
    message: "",
    messageUntil: 0,
    particles: [],
    trail: [],
  };
  revealAround(level, start.x, start.y, 2);
  return level;
}

export function gateIsOpen(gate, nowMs) {
  const t = (nowMs + gate.phase) % RULES.tideCycleMs;
  return t < RULES.tideOpenMs;
}

export function closedGateCells(level, nowMs) {
  const blocked = new Set();
  for (const gate of level.tideGates) {
    if (!gateIsOpen(gate, nowMs)) blocked.add(key(gate.x, gate.y));
  }
  return blocked;
}

export function exitIsOpen(level) {
  return level.pearlsTaken >= level.pearls.length;
}

// The explored map fills as you go: your cell plus what you can glimpse.
export function revealAround(level, x, y, radius) {
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= level.maze.cols || ny >= level.maze.rows) continue;
      if (Math.abs(dx) + Math.abs(dy) <= radius) level.explored.add(key(nx, ny));
    }
  }
}

export function chartedPct(level) {
  return Math.round((level.explored.size / (level.maze.cols * level.maze.rows)) * 100);
}

// Can the swimmer step from (x,y) in direction dir right now?
export function canStep(level, x, y, dir, nowMs) {
  const cell = level.maze.at(x, y);
  if (cell.walls[dir.wall]) return false;
  const nx = x + dir.dx;
  const ny = y + dir.dy;
  if (nx < 0 || ny < 0 || nx >= level.maze.cols || ny >= level.maze.rows) return false;
  const gate = level.tideGates.find((g) => g.x === nx && g.y === ny);
  if (gate && !gateIsOpen(gate, nowMs)) return false;
  return true;
}

export function openDirections(level, x, y, nowMs) {
  return DIRS.filter((dir) => canStep(level, x, y, dir, nowMs));
}

export function levelScore(level) {
  const seconds = (level.elapsedMs + level.penaltyMs) / 1000;
  const parBonus = Math.max(0, Math.round((level.spec.par - seconds) * 10));
  const pearlPoints = level.pearlsTaken * RULES.pearlScore;
  const chartPoints = chartedPct(level) * RULES.chartScorePerPct;
  const movePenalty = Math.max(0, level.moves - level.exitDist) * 2;
  return Math.max(0, 500 + pearlPoints + chartPoints + parBonus - movePenalty);
}

export function say(level, text, nowMs, holdMs) {
  level.message = text;
  level.messageUntil = nowMs + (holdMs || 2600);
}

export function burst(level, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.4 + Math.random() * 1.6;
    level.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.4,
      life: 1,
      decay: 0.012 + Math.random() * 0.02,
      color,
      size: 2 + Math.random() * 3.5,
    });
  }
}
