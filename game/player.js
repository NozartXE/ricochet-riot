// Player: the salvage rig. WASD / arrows move, mouse aims, click or
// space fires. Movement answers in the same frame the key is read;
// firing is instant on the press. R restarts, P pauses (handled by
// game.js); this file owns only the rig's motion, aim and firing.
import { FIELD, PLAYER } from './config.js';
import { resolveCircleWalls } from './world.js';

export function createPlayer() {
  return {
    x: PLAYER.respawnX,
    y: PLAYER.respawnY,
    aim: -Math.PI / 2,
    cooldown: 0,
    lives: PLAYER.maxLives,
    invulnerable: 0,
    moving: false,
  };
}

export function resetPlayer(player) {
  player.x = PLAYER.respawnX;
  player.y = PLAYER.respawnY;
  player.aim = -Math.PI / 2;
  player.cooldown = 0;
  player.lives = PLAYER.maxLives;
  player.invulnerable = PLAYER.invulnerable;
  player.moving = false;
}

/**
 * Move and aim one step. `keys` is the input state ({ up, down, left,
 * right }); `mouse` is { x, y } in field coordinates; `firing` is true
 * while the fire button is held. Returns true when a shot was fired.
 */
export function stepPlayer(player, dt, keys, mouse, firing, walls, onFire) {
  let mx = 0;
  let my = 0;
  if (keys.left) mx -= 1;
  if (keys.right) mx += 1;
  if (keys.up) my -= 1;
  if (keys.down) my += 1;
  player.moving = mx !== 0 || my !== 0;
  if (player.moving) {
    const len = Math.hypot(mx, my);
    const nx = player.x + (mx / len) * PLAYER.speed * dt;
    const ny = player.y + (my / len) * PLAYER.speed * dt;
    const resolved = resolveCircleWalls(nx, ny, PLAYER.radius, walls);
    if (!resolved.hit) {
      player.x = nx;
      player.y = ny;
    } else {
      const slideX = resolveCircleWalls(nx, player.y, PLAYER.radius, walls);
      if (!slideX.hit) player.x = nx;
      else {
        const slideY = resolveCircleWalls(player.x, ny, PLAYER.radius, walls);
        if (!slideY.hit) player.y = ny;
      }
    }
  }
  player.aim = Math.atan2(mouse.y - player.y, mouse.x - player.x);
  if (player.cooldown > 0) player.cooldown -= dt;
  if (player.invulnerable > 0) player.invulnerable -= dt;
  if (firing && player.cooldown <= 0) {
    player.cooldown = PLAYER.fireCooldown;
    onFire(player.x + Math.cos(player.aim) * (PLAYER.radius + 8),
      player.y + Math.sin(player.aim) * (PLAYER.radius + 8), player.aim);
    return true;
  }
  return false;
}

/** Field-coordinate clamp helper, kept here so input.js stays input-only. */
export { FIELD };
