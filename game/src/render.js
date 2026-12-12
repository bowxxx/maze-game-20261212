// Canvas rendering for Tidebloom: the sunken-garden board (coral-stone
// walls, glowing pearls, the golden Tide Gate, wardens, tide gates) and
// the explored minimap that fills in as the swimmer charts the maze.
import { PALETTE } from "./config.js";
import { key } from "./maze.js";
import { gateIsOpen, exitIsOpen } from "./world.js";

export function boardGeometry(canvas, maze) {
  const pad = 18;
  const cell = Math.min(
    (canvas.width - pad * 2) / maze.cols,
    (canvas.height - pad * 2) / maze.rows,
  );
  return {
    cell,
    ox: (canvas.width - cell * maze.cols) / 2,
    oy: (canvas.height - cell * maze.rows) / 2,
  };
}

function cellCenter(geo, x, y) {
  return { cx: geo.ox + (x + 0.5) * geo.cell, cy: geo.oy + (y + 0.5) * geo.cell };
}

function drawWater(ctx, canvas, nowMs) {
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, "#0a3d5c");
  grad.addColorStop(0.55, "#072c46");
  grad.addColorStop(1, "#041c30");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  // Drifting light caustics.
  ctx.save();
  ctx.globalAlpha = 0.10;
  ctx.fillStyle = "#7fe7ff";
  for (let i = 0; i < 26; i++) {
    const x = ((i * 173 + nowMs * 0.012 * (1 + (i % 3))) % (canvas.width + 120)) - 60;
    const y = 30 + ((i * 97) % (canvas.height - 60)) + Math.sin(nowMs / 900 + i) * 8;
    ctx.beginPath();
    ctx.ellipse(x, y, 42 + (i % 4) * 14, 7, -0.25, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Rising bubbles.
  ctx.save();
  ctx.strokeStyle = "rgba(190,240,255,0.5)";
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 22; i++) {
    const x = (i * 211) % canvas.width;
    const y = canvas.height - ((nowMs * 0.03 * (1 + (i % 4) * 0.4) + i * 137) % (canvas.height + 30));
    ctx.beginPath();
    ctx.arc(x, y, 2 + (i % 3), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFloors(ctx, level, geo) {
  const { maze } = level;
  for (const cell of maze.cells) {
    const seen = level.explored.has(key(cell.x, cell.y));
    const x = geo.ox + cell.x * geo.cell;
    const y = geo.oy + cell.y * geo.cell;
    ctx.fillStyle = seen
      ? ((cell.x + cell.y) % 2 ? PALETTE.floorSeen : "#0d425f")
      : ((cell.x + cell.y) % 2 ? PALETTE.floorA : PALETTE.floorB);
    ctx.fillRect(x, y, geo.cell + 0.5, geo.cell + 0.5);
    // Sandy speckle on charted floors.
    if (seen && (cell.x * 31 + cell.y * 17) % 5 === 0) {
      ctx.fillStyle = "rgba(255,230,170,0.20)";
      ctx.beginPath();
      ctx.arc(x + geo.cell * 0.3, y + geo.cell * 0.65, geo.cell * 0.07, 0, Math.PI * 2);
      ctx.arc(x + geo.cell * 0.68, y + geo.cell * 0.35, geo.cell * 0.05, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawRoute(ctx, level, geo, nowMs) {
  const drawDots = (route, color, radius, alpha) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    route.forEach((step, i) => {
      const { cx, cy } = cellCenter(geo, step.x, step.y);
      const pulse = 1 + 0.35 * Math.sin(nowMs / 180 - i * 0.7);
      ctx.beginPath();
      ctx.arc(cx, cy, radius * pulse, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  };
  if (level.route.length) drawDots(level.route, "#a8fff0", geo.cell * 0.15, 0.95);
  if (level.hintRoute.length && nowMs < level.hintUntil) {
    drawDots(level.hintRoute, PALETTE.gold, geo.cell * 0.17, 0.98);
  }
}

function drawChalk(ctx, level, geo) {
  ctx.save();
  ctx.strokeStyle = PALETTE.chalk;
  ctx.lineWidth = Math.max(2, geo.cell * 0.09);
  ctx.lineCap = "round";
  ctx.globalAlpha = 0.9;
  for (const mark of level.chalk) {
    const [x, y] = mark.split(",").map(Number);
    const { cx, cy } = cellCenter(geo, x, y);
    const r = geo.cell * 0.16;
    ctx.beginPath();
    ctx.moveTo(cx - r, cy - r);
    ctx.lineTo(cx + r, cy + r);
    ctx.moveTo(cx + r, cy - r);
    ctx.lineTo(cx - r, cy + r);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPearls(ctx, level, geo, nowMs) {
  for (const pearl of level.pearls) {
    if (pearl.taken) continue;
    const { cx, cy } = cellCenter(geo, pearl.x, pearl.y);
    const bob = Math.sin(nowMs / 420 + pearl.x) * geo.cell * 0.05;
    const r = geo.cell * 0.30;
    const glow = ctx.createRadialGradient(cx, cy + bob, 1, cx, cy + bob, r * 2.6);
    glow.addColorStop(0, "rgba(255,183,213,0.85)");
    glow.addColorStop(1, "rgba(255,183,213,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy + bob, r * 2.6, 0, Math.PI * 2);
    ctx.fill();
    // Open clam shell.
    ctx.fillStyle = "#c65b8f";
    ctx.beginPath();
    ctx.ellipse(cx, cy + bob + r * 0.55, r * 1.15, r * 0.5, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = "#e87cab";
    ctx.beginPath();
    ctx.ellipse(cx, cy + bob + r * 0.5, r * 1.15, r * 0.42, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    // The pearl itself.
    const orb = ctx.createRadialGradient(cx - r * 0.3, cy + bob - r * 0.35, 1, cx, cy + bob, r);
    orb.addColorStop(0, "#ffffff");
    orb.addColorStop(0.55, PALETTE.pearl);
    orb.addColorStop(1, "#e87cab");
    ctx.fillStyle = orb;
    ctx.beginPath();
    ctx.arc(cx, cy + bob, r * 0.78, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawExitGate(ctx, level, geo, nowMs) {
  const { cx, cy } = cellCenter(geo, level.exit.x, level.exit.y);
  const open = exitIsOpen(level);
  const w = geo.cell * 1.02;
  const h = geo.cell * 1.08;
  const x = cx - w / 2;
  const y = cy - h / 2;
  // Halo so the way out is findable at a glance.
  const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, geo.cell * 1.7);
  halo.addColorStop(0, open ? "rgba(255,201,77,0.75)" : "rgba(255,201,77,0.38)");
  halo.addColorStop(1, "rgba(255,201,77,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, geo.cell * 1.7, 0, Math.PI * 2);
  ctx.fill();
  // Arch.
  ctx.fillStyle = open ? "#ffe08a" : "#c9962e";
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + h * 0.32);
  ctx.quadraticCurveTo(cx, y - h * 0.18, x + w, y + h * 0.32);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w * 0.78, y + h);
  ctx.lineTo(x + w * 0.78, y + h * 0.38);
  ctx.quadraticCurveTo(cx, y + h * 0.06, x + w * 0.22, y + h * 0.38);
  ctx.lineTo(x + w * 0.22, y + h);
  ctx.closePath();
  ctx.fill();
  // Doorway light / sealed door.
  ctx.fillStyle = open ? "#fff7d6" : "#5c3d10";
  ctx.beginPath();
  ctx.moveTo(x + w * 0.22, y + h);
  ctx.lineTo(x + w * 0.22, y + h * 0.38);
  ctx.quadraticCurveTo(cx, y + h * 0.06, x + w * 0.78, y + h * 0.38);
  ctx.lineTo(x + w * 0.78, y + h);
  ctx.closePath();
  ctx.fill();
  if (open) {
    ctx.save();
    ctx.globalAlpha = 0.55 + 0.3 * Math.sin(nowMs / 260);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(cx, cy + h * 0.18, w * 0.16, h * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    // Pearl sockets on the sealed door.
    level.pearls.forEach((pearl, i) => {
      const sx = cx + (i - (level.pearls.length - 1) / 2) * w * 0.24;
      ctx.fillStyle = pearl.taken ? PALETTE.pearl : "rgba(0,0,0,0.55)";
      ctx.beginPath();
      ctx.arc(sx, cy, Math.max(3, geo.cell * 0.09), 0, Math.PI * 2);
      ctx.fill();
    });
  }
  // EXIT label pill, placed inside the board so it always reads.
  const labelW = Math.max(52, geo.cell * 1.7);
  const labelH = Math.max(20, geo.cell * 0.58);
  const labelX = Math.min(Math.max(cx - labelW / 2, geo.ox + 2),
    geo.ox + level.maze.cols * geo.cell - labelW - 2);
  const labelY = level.exit.y === 0 ? y + h + 4 : y - labelH - 4;
  ctx.fillStyle = open ? "#ffc94d" : "#8a5f14";
  ctx.strokeStyle = "#ffe6ae";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(labelX, labelY, labelW, labelH, labelH / 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = open ? "#2a1a00" : "#ffe6ae";
  ctx.font = "800 " + Math.max(13, geo.cell * 0.42) + "px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(open ? "EXIT ▸" : "🔒 EXIT", labelX + labelW / 2, labelY + labelH / 2 + 1);
}

function drawTideGates(ctx, level, geo, nowMs) {
  for (const gate of level.tideGates) {
    const open = gateIsOpen(gate, nowMs);
    const x = geo.ox + gate.x * geo.cell;
    const y = geo.oy + gate.y * geo.cell;
    const { cx, cy } = cellCenter(geo, gate.x, gate.y);
    ctx.save();
    if (open) {
      ctx.strokeStyle = "rgba(84,224,255,0.85)";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 5]);
      ctx.strokeRect(x + 3, y + 3, geo.cell - 6, geo.cell - 6);
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(84,224,255,0.95)";
      ctx.font = "800 " + Math.max(9, geo.cell * 0.3) + "px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("≈", cx, cy);
    } else {
      const grad = ctx.createLinearGradient(x, y, x, y + geo.cell);
      grad.addColorStop(0, "rgba(84,224,255,0.85)");
      grad.addColorStop(1, "rgba(20,110,190,0.9)");
      ctx.fillStyle = grad;
      ctx.fillRect(x + 2, y + 2, geo.cell - 4, geo.cell - 4);
      ctx.strokeStyle = "rgba(255,255,255,0.75)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const wy = y + geo.cell * (0.28 + i * 0.22) + Math.sin(nowMs / 240 + i * 2) * 2;
        ctx.beginPath();
        ctx.moveTo(x + 4, wy);
        ctx.quadraticCurveTo(cx, wy - geo.cell * 0.14, x + geo.cell - 4, wy);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

function drawWalls(ctx, level, geo) {
  const { maze } = level;
  const thick = Math.max(4.5, geo.cell * 0.27);
  ctx.lineCap = "round";
  // Wall bodies (drawn per cell edge, shared edges overdraw harmlessly).
  for (const cell of maze.cells) {
    const x = geo.ox + cell.x * geo.cell;
    const y = geo.oy + cell.y * geo.cell;
    const edges = [
      [x, y, x + geo.cell, y],
      [x + geo.cell, y, x + geo.cell, y + geo.cell],
      [x, y + geo.cell, x + geo.cell, y + geo.cell],
      [x, y, x, y + geo.cell],
    ];
    cell.walls.forEach((isWall, i) => {
      if (!isWall) return;
      const [x1, y1, x2, y2] = edges[i];
      ctx.strokeStyle = PALETTE.wallFace;
      ctx.lineWidth = thick;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.wallTop;
      ctx.lineWidth = thick * 0.55;
      ctx.beginPath();
      ctx.moveTo(x1, y1 - thick * 0.16);
      ctx.lineTo(x2, y2 - thick * 0.16);
      ctx.stroke();
    });
  }
  // Coral tufts on some wall corners.
  for (const cell of maze.cells) {
    if ((cell.x * 13 + cell.y * 29) % 11 !== 0) continue;
    if (!cell.walls[0] && !cell.walls[3]) continue;
    const x = geo.ox + cell.x * geo.cell;
    const y = geo.oy + cell.y * geo.cell;
    ctx.fillStyle = PALETTE.coral;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(x + (i - 1) * geo.cell * 0.12, y - geo.cell * 0.06 - (i % 2) * geo.cell * 0.08,
        geo.cell * 0.09, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#ffb59d";
    ctx.beginPath();
    ctx.arc(x, y - geo.cell * 0.14, geo.cell * 0.055, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWardens(ctx, level, geo, nowMs) {
  for (const warden of level.wardens) {
    const { cx, cy } = cellCenter(geo, warden.px, warden.py);
    const r = geo.cell * 0.34;
    const scuttle = Math.sin(nowMs / 90 + warden.x * 3) * r * 0.08;
    ctx.save();
    ctx.translate(cx, cy + scuttle * 0.4);
    // Legs.
    ctx.strokeStyle = "#b81f31";
    ctx.lineWidth = Math.max(2, geo.cell * 0.07);
    ctx.lineCap = "round";
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(side * r * 0.7, r * (0.1 + i * 0.28));
        ctx.lineTo(side * r * 1.35, r * (0.45 + i * 0.3) + scuttle * side);
        ctx.stroke();
      }
      // Claw.
      ctx.fillStyle = PALETTE.warden;
      ctx.beginPath();
      ctx.arc(side * r * 1.15, -r * 0.55, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#7d1220";
      ctx.beginPath();
      ctx.moveTo(side * r * 1.15, -r * 0.55);
      ctx.lineTo(side * r * 1.6, -r * 0.95);
      ctx.lineTo(side * r * 1.05, -r * 0.2);
      ctx.closePath();
      ctx.fill();
    }
    // Shell.
    const shell = ctx.createRadialGradient(-r * 0.3, -r * 0.4, 1, 0, 0, r * 1.2);
    shell.addColorStop(0, "#ff8a94");
    shell.addColorStop(0.6, PALETTE.warden);
    shell.addColorStop(1, "#b81f31");
    ctx.fillStyle = shell;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.05, r * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Eyes on stalks.
    for (const side of [-1, 1]) {
      ctx.strokeStyle = "#7d1220";
      ctx.lineWidth = Math.max(2, geo.cell * 0.06);
      ctx.beginPath();
      ctx.moveTo(side * r * 0.35, -r * 0.6);
      ctx.lineTo(side * r * 0.45, -r * 1.05);
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(side * r * 0.45, -r * 1.1, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#1a0508";
      ctx.beginPath();
      ctx.arc(side * r * 0.45, -r * 1.1, r * 0.11, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawPlayer(ctx, level, geo, nowMs) {
  const player = level.player;
  const { cx, cy } = cellCenter(geo, player.px, player.py);
  const r = geo.cell * 0.36;
  const bob = Math.sin(nowMs / 300) * r * 0.08;
  // Wake trail.
  ctx.save();
  level.trail.forEach((ghost, i) => {
    const pos = cellCenter(geo, ghost.x, ghost.y);
    ctx.globalAlpha = 0.05 + 0.16 * (i / Math.max(1, level.trail.length));
    ctx.fillStyle = "#8ff5e2";
    ctx.beginPath();
    ctx.arc(pos.cx, pos.cy, r * (0.4 + 0.5 * (i / Math.max(1, level.trail.length))), 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
  // Glow.
  const glow = ctx.createRadialGradient(cx, cy + bob, 1, cx, cy + bob, r * 2.8);
  glow.addColorStop(0, "rgba(255,243,196,0.8)");
  glow.addColorStop(1, "rgba(255,243,196,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy + bob, r * 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.scale(player.facing, 1);
  // Flippers.
  ctx.fillStyle = "#ff9d5c";
  const kick = Math.sin(nowMs / 110) * r * 0.18;
  ctx.beginPath();
  ctx.ellipse(-r * 0.85, r * 0.55 + kick, r * 0.5, r * 0.22, -0.5, 0, Math.PI * 2);
  ctx.ellipse(-r * 0.85, r * 0.55 - kick, r * 0.5, r * 0.22, 0.5, 0, Math.PI * 2);
  ctx.fill();
  // Suit body.
  const suit = ctx.createRadialGradient(-r * 0.3, -r * 0.4, 1, 0, 0, r * 1.25);
  suit.addColorStop(0, "#ffe9a8");
  suit.addColorStop(0.6, "#ffb84d");
  suit.addColorStop(1, "#e07b24");
  ctx.fillStyle = suit;
  ctx.beginPath();
  ctx.ellipse(0, r * 0.18, r * 0.82, r * 0.95, 0, 0, Math.PI * 2);
  ctx.fill();
  // Glass helmet.
  const glass = ctx.createRadialGradient(-r * 0.25, -r * 0.65, 1, 0, -r * 0.35, r * 0.85);
  glass.addColorStop(0, "rgba(255,255,255,0.95)");
  glass.addColorStop(0.45, "rgba(190,240,255,0.75)");
  glass.addColorStop(1, "rgba(90,180,220,0.55)");
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.arc(0, -r * 0.35, r * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#c9962e";
  ctx.lineWidth = Math.max(2, geo.cell * 0.07);
  ctx.stroke();
  // Face.
  ctx.fillStyle = "#5b3a1e";
  ctx.beginPath();
  ctx.arc(r * 0.22, -r * 0.42, r * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#5b3a1e";
  ctx.lineWidth = Math.max(1.6, geo.cell * 0.05);
  ctx.beginPath();
  ctx.arc(r * 0.18, -r * 0.22, r * 0.2, 0.15 * Math.PI, 0.75 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,150,150,0.75)";
  ctx.beginPath();
  ctx.arc(r * 0.42, -r * 0.2, r * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, level, geo) {
  ctx.save();
  for (const p of level.particles) {
    const { cx, cy } = cellCenter(geo, p.x, p.y);
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(cx, cy, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawStartMarker(ctx, level, geo) {
  const { cx, cy } = cellCenter(geo, level.start.x, level.start.y);
  ctx.save();
  ctx.fillStyle = "rgba(143,245,226,0.9)";
  ctx.font = "800 " + Math.max(9, geo.cell * 0.3) + "px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("START", cx + geo.cell * 0.28, cy + geo.cell * 0.3);
  ctx.restore();
}

export function drawBoard(ctx, canvas, level, nowMs) {
  const geo = boardGeometry(canvas, level.maze);
  drawWater(ctx, canvas, nowMs);
  drawFloors(ctx, level, geo);
  drawRoute(ctx, level, geo, nowMs);
  drawChalk(ctx, level, geo);
  drawStartMarker(ctx, level, geo);
  drawWalls(ctx, level, geo);
  drawTideGates(ctx, level, geo, nowMs);
  drawPearls(ctx, level, geo, nowMs);
  drawExitGate(ctx, level, geo, nowMs);
  drawWardens(ctx, level, geo, nowMs);
  drawPlayer(ctx, level, geo, nowMs);
  drawParticles(ctx, level, geo);
  if (level.message && nowMs < level.messageUntil) {
    ctx.save();
    ctx.font = "800 25px Trebuchet MS, sans-serif";
    const width = ctx.measureText(level.message).width + 44;
    const x = (canvas.width - width) / 2;
    ctx.fillStyle = "rgba(3,20,34,0.88)";
    ctx.strokeStyle = "rgba(255,201,77,0.8)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, 14, width, 44, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffe6ae";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(level.message, canvas.width / 2, 37);
    ctx.restore();
  }
  return geo;
}

// The minimap: only charted cells are drawn, so it visibly fills as you go.
export function drawMinimap(ctx, canvas, level, nowMs) {
  const { maze } = level;
  ctx.fillStyle = "#03101d";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const pad = 8;
  const cell = Math.min((canvas.width - pad * 2) / maze.cols, (canvas.height - pad * 2) / maze.rows);
  const ox = (canvas.width - cell * maze.cols) / 2;
  const oy = (canvas.height - cell * maze.rows) / 2;
  for (const c of maze.cells) {
    if (!level.explored.has(key(c.x, c.y))) continue;
    const x = ox + c.x * cell;
    const y = oy + c.y * cell;
    ctx.fillStyle = "#14506e";
    ctx.fillRect(x, y, cell, cell);
    ctx.strokeStyle = "#35c4b5";
    ctx.lineWidth = Math.max(1, cell * 0.22);
    const edges = [
      [x, y, x + cell, y],
      [x + cell, y, x + cell, y + cell],
      [x, y + cell, x + cell, y + cell],
      [x, y, x, y + cell],
    ];
    c.walls.forEach((isWall, i) => {
      if (!isWall) return;
      ctx.beginPath();
      ctx.moveTo(edges[i][0], edges[i][1]);
      ctx.lineTo(edges[i][2], edges[i][3]);
      ctx.stroke();
    });
  }
  const dot = (x, y, color, r) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ox + (x + 0.5) * cell, oy + (y + 0.5) * cell, r, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const pearl of level.pearls) {
    if (!pearl.taken && level.explored.has(key(pearl.x, pearl.y))) {
      dot(pearl.x, pearl.y, PALETTE.pearl, Math.max(2.5, cell * 0.32));
    }
  }
  if (level.explored.has(key(level.exit.x, level.exit.y))) {
    dot(level.exit.x, level.exit.y, PALETTE.gold, Math.max(3.5, cell * 0.42));
  }
  for (const warden of level.wardens) {
    if (level.explored.has(key(warden.x, warden.y))) {
      dot(warden.x, warden.y, PALETTE.warden, Math.max(2.5, cell * 0.3));
    }
  }
  // Player with a pulsing ring.
  const px = ox + (level.player.px + 0.5) * cell;
  const py = oy + (level.player.py + 0.5) * cell;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(px, py, Math.max(4, cell * 0.45) + Math.sin(nowMs / 240) * 1.5, 0, Math.PI * 2);
  ctx.stroke();
  dot(level.player.px, level.player.py, "#ffffff", Math.max(2.5, cell * 0.28));
}
