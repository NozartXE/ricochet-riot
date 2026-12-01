// Input: keyboard + mouse, nothing else. WASD/arrows move, mouse aims,
// click or space fires, R restarts, P pauses, M mutes. Keys are read
// every frame, so controls answer in the same frame as the press.
import { FIELD } from './config.js';

export const ACTION_RESTART = 'restart';
export const ACTION_PAUSE = 'pause';
export const ACTION_MUTE = 'mute';
export const ACTION_CONFIRM = 'confirm';

export function createInput(canvas, onAction) {
  const keys = { up: false, down: false, left: false, right: false, fire: false };
  const mouse = { x: FIELD.width / 2, y: FIELD.height / 2 - 120, inside: false };
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  /** Called by the renderer whenever the canvas is resized. */
  function setView(viewScale, viewX, viewY) {
    scale = viewScale;
    offsetX = viewX;
    offsetY = viewY;
  }

  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const px = (clientX - rect.left) * (canvas.width / rect.width);
    const py = (clientY - rect.top) * (canvas.height / rect.height);
    mouse.x = (px - offsetX) / scale;
    mouse.y = (py - offsetY) / scale;
    mouse.inside = true;
  }

  function keyDown(event) {
    switch (event.code) {
      case 'KeyW': case 'ArrowUp': keys.up = true; event.preventDefault(); break;
      case 'KeyS': case 'ArrowDown': keys.down = true; event.preventDefault(); break;
      case 'KeyA': case 'ArrowLeft': keys.left = true; event.preventDefault(); break;
      case 'KeyD': case 'ArrowRight': keys.right = true; event.preventDefault(); break;
      case 'Space': keys.fire = true; event.preventDefault(); break;
      case 'KeyR': onAction(ACTION_RESTART); break;
      case 'KeyP': case 'Escape': onAction(ACTION_PAUSE); break;
      case 'KeyM': onAction(ACTION_MUTE); break;
      case 'Enter': onAction(ACTION_CONFIRM); break;
      default: break;
    }
  }

  function keyUp(event) {
    switch (event.code) {
      case 'KeyW': case 'ArrowUp': keys.up = false; break;
      case 'KeyS': case 'ArrowDown': keys.down = false; break;
      case 'KeyA': case 'ArrowLeft': keys.left = false; break;
      case 'KeyD': case 'ArrowRight': keys.right = false; break;
      case 'Space': keys.fire = false; break;
      default: break;
    }
  }

  function mouseMove(event) { toField(event.clientX, event.clientY); }
  function mouseDown(event) {
    toField(event.clientX, event.clientY);
    if (event.button === 0) keys.fire = true;
  }
  function mouseUp(event) { if (event.button === 0) keys.fire = false; }
  function blur() {
    keys.up = false; keys.down = false; keys.left = false; keys.right = false; keys.fire = false;
  }

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('mousemove', mouseMove);
  canvas.addEventListener('mousedown', mouseDown);
  window.addEventListener('mouseup', mouseUp);
  window.addEventListener('blur', blur);

  return { keys, mouse, setView };
}
