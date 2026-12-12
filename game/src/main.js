// Tidebloom main loop: movement, wardens, tide gates, pearls, the sealed
// exit, scoring, HUD and level flow for the Maze of the Sunken Garden.
import { LEVELS, RULES } from "./config.js";
import { DIRS, findRoute, key } from "./maze.js";
import {
  createRun, startLevel, canStep, closedGateCells, exitIsOpen,
  revealAround, chartedPct, levelScore, say, burst,
} from "./world.js";
import { drawBoard, drawMinimap, boardGeometry } from "./render.js";
import { createInput } from "./input.js";
import { sfx, setSoundEnabled, soundEnabled } from "./audio.js";
import { applyShot } from "./shots.js";

const board = document.getElementById("board");
const minimap = document.getElementById("minimap");
const boardCtx = board.getContext("2d");
const minimapCtx = minimap.getContext("2d");
const banner = document.getElementById("banner");
const el = (id) => document.getElementById(id);

const game = {
  run: createRun(),
  level: null,
  lastFrame: performance.now(),
  queuedDir: null,
  loadLevel(index) {
    this.run.levelIndex = index;
    this.level = startLevel(this.run, index);
    this.queuedDir = null;
    banner.hidden = true;
    el("level-name").textContent = (index + 1) + " · " + LEVELS[index].name;
    el("objective").textContent =
      "Find all " + LEVELS[index].pearls + " Sun Pearls, then escape through the golden Tide Gate. Par " +
      LEVELS[index].par + "s.";
    say(this.level, "Level " + (index + 1) + " — " + LEVELS[index].name, performance.now(), 2200);
  },
  showVictory() {
    this.level.state = "won";
    this.run.finished = true;
    const totalSec = Math.round(this.run.totalTimeMs / 1000);
    banner.innerHTML =
      "<h2>THE GARDEN BLOOMS AGAIN</h2>" +
      "<p>You charted all five sunken gardens, gathered every Sun Pearl and slipped through the final Tide Gate.</p>" +
      "<div class='big-score'>Final score " + this.run.totalScore.toLocaleString("en-US") + "</div>" +
      "<p>" + this.run.totalMoves + " moves · " + Math.floor(totalSec / 60) + ":" +
      String(totalSec % 60).padStart(2, "0") + " total time · map " + chartedPct(this.level) + "% charted</p>" +
      "<button type='button' id='banner-btn'>Swim again</button>";
    banner.hidden = false;
    el("banner-btn").addEventListener("click", () => restartCampaign());
  },
};

function restartCampaign() {
  game.run = createRun();
  game.loadLevel(0);
}

function formatTime(ms) {
  const total = ms / 1000;
  const minutes = Math.floor(total / 60);
  const seconds = total - minutes * 60;
  return minutes + ":" + seconds.toFixed(1).padStart(4, "0");
}

function beginStep(dir, nowMs) {
  const level = game.level;
  const player = level.player;
  if (player.moving || level.state !== "playing") return false;
  if (!canStep(level, player.x, player.y, dir, nowMs)) {
    level.bumps++;
    sfx.bump();
    const nx = player.x + dir.dx;
    const ny = player.y + dir.dy;
    const gate = level.tideGates.find((g) => g.x === nx && g.y === ny);
    if (gate) say(level, "The tide gate is shut — wait for it to breathe open", nowMs);
    return false;
  }
  const dashing = input.dashing();
  player.moving = {
    fromX: player.x, fromY: player.y,
    toX: player.x + dir.dx, toY: player.y + dir.dy,
    startedAt: nowMs,
    duration: dashing ? RULES.dashMs : RULES.stepMs,
  };
  if (dir.dx !== 0) player.facing = dir.dx;
  level.moves++;
  if (dashing) sfx.dash(); else sfx.step();
  return true;
}

function arrive(nowMs) {
  const level = game.level;
  const player = level.player;
  player.x = player.moving.toX;
  player.y = player.moving.toY;
  player.px = player.x;
  player.py = player.y;
  player.moving = null;
  revealAround(level, player.x, player.y, 2);

  for (const pearl of level.pearls) {
    if (!pearl.taken && pearl.x === player.x && pearl.y === player.y) {
      pearl.taken = true;
      level.pearlsTaken++;
      burst(level, player.x, player.y, "#ffb7d5", 26);
      if (exitIsOpen(level)) {
        sfx.gateOpen();
        say(level, "Every Sun Pearl found — the golden Tide Gate is OPEN!", nowMs, 3400);
        burst(level, level.exit.x, level.exit.y, "#ffc94d", 34);
      } else {
        sfx.pearl();
        say(level, "Sun Pearl " + level.pearlsTaken + " of " + level.pearls.length +
          " — " + (level.pearls.length - level.pearlsTaken) + " still hidden", nowMs);
      }
    }
  }

  if (player.x === level.exit.x && player.y === level.exit.y) {
    if (exitIsOpen(level)) {
      clearLevel(nowMs);
    } else {
      say(level, "The Tide Gate is sealed — it needs every Sun Pearl", nowMs);
      sfx.bump();
    }
  }
}

function clearLevel(nowMs) {
  const level = game.level;
  const gained = levelScore(level);
  game.run.totalScore += gained;
  game.run.totalMoves += level.moves;
  game.run.totalTimeMs += level.elapsedMs + level.penaltyMs;
  burst(level, level.exit.x, level.exit.y, "#ffc94d", 46);
  burst(level, level.player.x, level.player.y, "#2ee6c8", 30);
  if (game.run.levelIndex >= LEVELS.length - 1) {
    sfx.win();
    game.showVictory();
    return;
  }
  level.state = "cleared";
  sfx.clear();
  const next = LEVELS[game.run.levelIndex + 1];
  banner.innerHTML =
    "<h2>GARDEN CLEARED</h2>" +
    "<p>" + LEVELS[game.run.levelIndex].name + " charted " + chartedPct(level) + "% in " +
    formatTime(level.elapsedMs + level.penaltyMs) + " and " + level.moves + " moves.</p>" +
    "<div class='big-score'>+" + gained.toLocaleString("en-US") + " points</div>" +
    "<p>Next: " + next.name + " — " + next.cols + "×" + next.rows + ", " + next.pearls +
    " pearls, " + next.wardens + " wardens, " + next.tideGates + " tide gates.</p>" +
    "<button type='button' id='banner-btn'>Dive deeper (Enter)</button>";
  banner.hidden = false;
  el("banner-btn").addEventListener("click", () => game.loadLevel(game.run.levelIndex + 1));
}

function stepWardens(nowMs) {
  const level = game.level;
  for (const warden of level.wardens) {
    // Smooth glide toward the current cell.
    warden.px += (warden.x - warden.px) * 0.16;
    warden.py += (warden.y - warden.py) * 0.16;
    if (nowMs < warden.moveAt || nowMs < warden.stunUntil) continue;
    warden.moveAt = nowMs + RULES.wardenStepMs;
    const player = level.player;
    const distToPlayer = Math.abs(warden.x - player.x) + Math.abs(warden.y - player.y);
    const options = DIRS.filter((dir) => canStep(level, warden.x, warden.y, dir, nowMs));
    if (!options.length) continue;
    // Wardens hunt when close, wander otherwise.
    let dir;
    if (distToPlayer <= 6) {
      const route = findRoute(level.maze, warden.x, warden.y, player.x, player.y,
        closedGateCells(level, nowMs));
      if (route && route.length) {
        const step = route[0];
        dir = DIRS.find((d) => warden.x + d.dx === step.x && warden.y + d.dy === step.y);
      }
    }
    if (!dir) dir = options[Math.floor(Math.random() * options.length)];
    warden.x += dir.dx;
    warden.y += dir.dy;
    if (warden.x === player.x && warden.y === player.y && level.state === "playing") {
      level.penaltyMs += RULES.wardenPenaltySec * 1000;
      warden.stunUntil = nowMs + 1600;
      burst(level, player.x, player.y, "#ff4d5e", 24);
      sfx.warden();
      say(level, "A warden snapped you! +" + RULES.wardenPenaltySec + " seconds", nowMs);
    }
  }
}

function useHint(nowMs) {
  const level = game.level;
  if (level.state !== "playing") return;
  if (game.run.hintsLeft <= 0) {
    say(level, "No hint threads left — trust your map", nowMs);
    return;
  }
  const player = level.player;
  const targets = level.pearls.filter((p) => !p.taken);
  const goal = targets.length ? targets[0] : level.exit;
  const route = findRoute(level.maze, player.x, player.y, goal.x, goal.y,
    closedGateCells(level, nowMs));
  if (!route) {
    say(level, "The thread fades — a tide gate blocks the way for now", nowMs);
    return;
  }
  game.run.hintsLeft--;
  level.hintRoute = route;
  level.hintUntil = nowMs + 6000;
  sfx.hint();
  say(level, "Hint thread lit (" + game.run.hintsLeft + " left) — follow the gold dots", nowMs);
}

function chartRoute(tx, ty, nowMs) {
  const level = game.level;
  if (level.state !== "playing") return;
  const player = level.player;
  const route = findRoute(level.maze, player.x, player.y, tx, ty, closedGateCells(level, nowMs));
  if (!route || !route.length) {
    say(level, "No open route there right now", nowMs);
    return;
  }
  level.route = route;
  say(level, "Route charted — " + route.length + " swims", nowMs, 1600);
}

const input = createInput({
  onDirection(dir) {
    game.level.route = [];
    if (!beginStep(dir, performance.now())) game.queuedDir = dir;
  },
  onChalk() {
    const level = game.level;
    const k = key(level.player.x, level.player.y);
    if (level.chalk.has(k)) level.chalk.delete(k); else level.chalk.add(k);
    sfx.chalk();
  },
  onHint() { useHint(performance.now()); },
  onRestart() {
    if (game.level.state === "won") restartCampaign();
    else game.loadLevel(game.run.levelIndex);
  },
  onPause() {
    const level = game.level;
    if (level.state === "playing") {
      level.state = "paused";
      say(level, "Paused — press P to keep swimming", performance.now(), 60000);
    } else if (level.state === "paused") {
      level.state = "playing";
      level.messageUntil = 0;
    }
  },
  onMute() { toggleSound(); },
  onConfirm() {
    if (game.level.state === "cleared") game.loadLevel(game.run.levelIndex + 1);
    else if (game.level.state === "won") restartCampaign();
  },
  onChartRoute(x, y) { chartRoute(x, y, performance.now()); },
});

input.attachBoardClick(board, (px, py) => {
  const geo = boardGeometry(board, game.level.maze);
  const x = Math.floor((px - geo.ox) / geo.cell);
  const y = Math.floor((py - geo.oy) / geo.cell);
  if (x < 0 || y < 0 || x >= game.level.maze.cols || y >= game.level.maze.rows) return null;
  return { x, y };
});

function toggleSound() {
  setSoundEnabled(!soundEnabled());
  el("btn-sound").textContent = "Sound: " + (soundEnabled() ? "on" : "off");
}

el("btn-hint").addEventListener("click", () => useHint(performance.now()));
el("btn-restart").addEventListener("click", () => game.loadLevel(game.run.levelIndex));
el("btn-sound").addEventListener("click", toggleSound);

function updateHud() {
  const level = game.level;
  el("hud-level").textContent = (game.run.levelIndex + 1) + " / " + LEVELS.length;
  el("hud-time").textContent = formatTime(level.elapsedMs + level.penaltyMs);
  el("hud-moves").textContent = String(level.moves);
  el("hud-pearls").textContent = level.pearlsTaken + " / " + level.pearls.length;
  el("hud-score").textContent = (game.run.totalScore + (level.state === "playing" ? 0 : 0)).toLocaleString("en-US");
  el("map-pct").textContent = chartedPct(level) + "% charted";
  const gate = el("gate-state");
  if (exitIsOpen(level)) {
    gate.textContent = "TIDE GATE OPEN — swim to the golden EXIT";
    gate.classList.add("open");
  } else {
    gate.textContent = "TIDE GATE SEALED — " + (level.pearls.length - level.pearlsTaken) + " pearl(s) needed";
    gate.classList.remove("open");
  }
  el("ticker-text").textContent =
    LEVELS[game.run.levelIndex].name + " · par " + LEVELS[game.run.levelIndex].par +
    "s · shortest escape " + level.exitDist + " swims · hints left " + game.run.hintsLeft +
    " · wrong turns cost time, wardens cost +" + RULES.wardenPenaltySec + "s";
}

function frame(nowMs) {
  const dt = Math.min(100, nowMs - game.lastFrame);
  game.lastFrame = nowMs;
  const level = game.level;
  const player = level.player;

  if (level.state === "playing") {
    level.elapsedMs += dt;
    if (player.moving) {
      const t = Math.min(1, (nowMs - player.moving.startedAt) / player.moving.duration);
      const ease = t * t * (3 - 2 * t);
      player.px = player.moving.fromX + (player.moving.toX - player.moving.fromX) * ease;
      player.py = player.moving.fromY + (player.moving.toY - player.moving.fromY) * ease;
      if (t >= 1) arrive(nowMs);
    }
    if (!player.moving && level.state === "playing") {
      const held = input.currentDirection();
      if (held) beginStep(held, nowMs);
      else if (level.route.length) {
        const next = level.route[0];
        const dir = DIRS.find((d) => player.x + d.dx === next.x && player.y + d.dy === next.y);
        if (dir && beginStep(dir, nowMs)) level.route.shift();
        else if (!dir) level.route = [];
        // If a tide gate shut on the route, wait beside it.
      }
    }
    stepWardens(nowMs);
  }

  // Trail and particles always animate for feel.
  level.trail.push({ x: player.px, y: player.py });
  if (level.trail.length > 14) level.trail.shift();
  for (const p of level.particles) {
    p.x += p.vx * 0.016;
    p.y += p.vy * 0.016;
    p.vy -= 0.008;
    p.life -= p.decay;
  }
  level.particles = level.particles.filter((p) => p.life > 0);

  drawBoard(boardCtx, board, level, nowMs);
  drawMinimap(minimapCtx, minimap, level, nowMs);
  updateHud();
  requestAnimationFrame(frame);
}

game.loadLevel(0);
const shot = new URLSearchParams(window.location.search).get("shot");
if (shot) applyShot(game, shot);
requestAnimationFrame(frame);
