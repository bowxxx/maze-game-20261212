// Keyboard and mouse input for Tidebloom. Held keys keep the swimmer
// moving; a mouse click on the board asks the game to chart a route there.
import { DIRS } from "./maze.js";

const KEY_DIRS = {
  ArrowUp: DIRS[0], KeyW: DIRS[0],
  ArrowRight: DIRS[1], KeyD: DIRS[1],
  ArrowDown: DIRS[2], KeyS: DIRS[2],
  ArrowLeft: DIRS[3], KeyA: DIRS[3],
};

export function createInput(handlers) {
  const held = [];
  let dash = false;

  window.addEventListener("keydown", (event) => {
    if (KEY_DIRS[event.code]) {
      event.preventDefault();
      if (!held.includes(event.code)) held.push(event.code);
      handlers.onDirection(KEY_DIRS[event.code]);
    } else if (event.code === "ShiftLeft" || event.code === "ShiftRight") {
      dash = true;
    } else if (event.code === "Space") {
      event.preventDefault();
      handlers.onChalk();
    } else if (event.code === "KeyH") {
      handlers.onHint();
    } else if (event.code === "KeyR") {
      handlers.onRestart();
    } else if (event.code === "KeyP") {
      handlers.onPause();
    } else if (event.code === "KeyM") {
      handlers.onMute();
    } else if (event.code === "Enter") {
      handlers.onConfirm();
    }
  });

  window.addEventListener("keyup", (event) => {
    const i = held.indexOf(event.code);
    if (i >= 0) held.splice(i, 1);
    if (event.code === "ShiftLeft" || event.code === "ShiftRight") dash = false;
  });

  return {
    // Most recently pressed direction still held, or null.
    currentDirection() {
      for (let i = held.length - 1; i >= 0; i--) {
        if (KEY_DIRS[held[i]]) return KEY_DIRS[held[i]];
      }
      return null;
    },
    dashing() {
      return dash;
    },
    attachBoardClick(canvas, toCell) {
      canvas.addEventListener("pointerdown", (event) => {
        const rect = canvas.getBoundingClientRect();
        const px = ((event.clientX - rect.left) / rect.width) * canvas.width;
        const py = ((event.clientY - rect.top) / rect.height) * canvas.height;
        const cell = toCell(px, py);
        if (cell) handlers.onChartRoute(cell.x, cell.y);
      });
    },
  };
}
