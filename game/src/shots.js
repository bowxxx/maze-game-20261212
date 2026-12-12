// Deterministic screenshot staging: ?shot=cover|deep|gate|win puts the real
// game into a rich mid-run state so the maker's screenshots show the maze,
// the golden exit, pearls, wardens, tide gates, the filling map and the
// timed, counted run exactly as a player sees them.
import { findRoute, key } from "./maze.js";
import { revealAround, burst } from "./world.js";

// Walk the explored map along a real route, as if the player swam it.
function chartAlong(level, route, radius) {
  for (const step of route) revealAround(level, step.x, step.y, radius);
}

function placePlayer(level, cell) {
  level.player.x = cell.x;
  level.player.y = cell.y;
  level.player.px = cell.x;
  level.player.py = cell.y;
  level.player.facing = 1;
  level.trail = [];
  for (let i = 0; i < 7; i++) {
    level.trail.push({ x: cell.x - (7 - i) * 0.14, y: cell.y + Math.sin(i) * 0.08 });
  }
}

// Freeze the staged run so the capture shows the exact moment staged:
// no auto-swim drift, no level banner covering the exit gate.
function freeze(level) {
  level.message = "";
  level.messageUntil = 0;
  if (level.state === "playing") level.state = "paused";
}

export function applyShot(game, shot) {
  const { run } = game;
  if (shot === "cover") {
    // Level 3 mid-run: two pearls banked, route charted to the third.
    game.loadLevel(2);
    const level = game.level;
    const first = level.pearls[0];
    const second = level.pearls[1];
    const third = level.pearls[2];
    chartAlong(level, findRoute(level.maze, level.start.x, level.start.y, first.x, first.y, null) || [], 2);
    chartAlong(level, findRoute(level.maze, first.x, first.y, second.x, second.y, null) || [], 2);
    const onward = findRoute(level.maze, second.x, second.y, third.x, third.y, null) || [];
    const midway = onward[Math.floor(onward.length * 0.45)] || second;
    chartAlong(level, onward.slice(0, Math.floor(onward.length * 0.5)), 2);
    revealAround(level, level.exit.x, level.exit.y, 2);
    first.taken = true;
    second.taken = true;
    level.pearlsTaken = 2;
    placePlayer(level, midway);
    level.route = findRoute(level.maze, midway.x, midway.y, third.x, third.y, null) || [];
    level.chalk.add(key(second.x, second.y));
    level.moves = 87;
    level.elapsedMs = 64200;
    run.totalScore = 1840;
    burst(level, midway.x, midway.y, "#ffb7d5", 14);
    freeze(level);
    return true;
  }
  if (shot === "deep") {
    // Level 5, the Sunken Observatory: wardens and tide gates everywhere.
    game.loadLevel(4);
    const level = game.level;
    const firstPearl = level.pearls[0];
    const target = level.pearls[1];
    chartAlong(level, findRoute(level.maze, level.start.x, level.start.y, firstPearl.x, firstPearl.y, null) || [], 2);
    firstPearl.taken = true;
    level.pearlsTaken = 1;
    const route = findRoute(level.maze, firstPearl.x, firstPearl.y, target.x, target.y, null) || [];
    chartAlong(level, route.slice(0, Math.floor(route.length * 0.75)), 2);
    const midway = route[Math.floor(route.length * 0.55)] || level.start;
    revealAround(level, level.exit.x, level.exit.y, 2);
    for (const warden of level.wardens) revealAround(level, warden.x, warden.y, 1);
    for (const gate of level.tideGates) revealAround(level, gate.x, gate.y, 1);
    placePlayer(level, midway);
    level.route = findRoute(level.maze, midway.x, midway.y, target.x, target.y, null) || [];
    level.moves = 143;
    level.elapsedMs = 118400;
    level.penaltyMs = 5000;
    run.totalScore = 4210;
    freeze(level);
    return true;
  }
  if (shot === "gate") {
    // Level 2 with the Tide Gate unsealed: every pearl found, exit glowing.
    game.loadLevel(1);
    const level = game.level;
    let cursor = level.start;
    for (const pearl of level.pearls) {
      chartAlong(level, findRoute(level.maze, cursor.x, cursor.y, pearl.x, pearl.y, null) || [], 2);
      pearl.taken = true;
      cursor = pearl;
    }
    level.pearlsTaken = level.pearls.length;
    const toExit = findRoute(level.maze, cursor.x, cursor.y, level.exit.x, level.exit.y, null) || [];
    chartAlong(level, toExit.slice(0, Math.floor(toExit.length * 0.6)), 2);
    const midway = toExit[Math.floor(toExit.length * 0.45)] || cursor;
    revealAround(level, level.exit.x, level.exit.y, 2);
    placePlayer(level, midway);
    // Keep the warden in frame but off the gate itself.
    for (const warden of level.wardens) {
      warden.x = Math.max(0, level.exit.x - 4);
      warden.y = Math.min(level.maze.rows - 1, level.exit.y + 3);
      warden.px = warden.x;
      warden.py = warden.y;
      revealAround(level, warden.x, warden.y, 1);
    }
    level.route = findRoute(level.maze, midway.x, midway.y, level.exit.x, level.exit.y, null) || [];
    level.moves = 96;
    level.elapsedMs = 58900;
    run.totalScore = 2360;
    burst(level, level.exit.x, level.exit.y, "#ffc94d", 22);
    freeze(level);
    return true;
  }
  if (shot === "win") {
    // Campaign victory over the final garden.
    game.loadLevel(4);
    const level = game.level;
    let cursor = level.start;
    for (const pearl of level.pearls) {
      chartAlong(level, findRoute(level.maze, cursor.x, cursor.y, pearl.x, pearl.y, null) || [], 2);
      pearl.taken = true;
      cursor = pearl;
    }
    chartAlong(level, findRoute(level.maze, cursor.x, cursor.y, level.exit.x, level.exit.y, null) || [], 2);
    level.pearlsTaken = level.pearls.length;
    placePlayer(level, level.exit);
    level.moves = 212;
    level.elapsedMs = 141300;
    run.totalScore = 6985;
    run.totalMoves = 612;
    run.totalTimeMs = 402800;
    game.showVictory();
    level.message = "";
    level.messageUntil = 0;
    return true;
  }
  return false;
}
