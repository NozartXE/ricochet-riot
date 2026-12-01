// Enemies: riveted scrap-bots with faces and bolts. Three kinds, one job
// each: rivets shamble in, rushers sprint in, brutes soak bullets.
// A bot's face (two eyes, a grill mouth) and its corner bolts are drawn
// by render.js from the data here — never a bare geometric shard.
import { ENEMY } from './config.js';
import { circleHitsRect, resolveCircleWalls } from './world.js';

export function createEnemies() {
  return { list: [] };
}

/** Spawn one scrap-bot of `kind` at (x, y), with a face seed for variety. */
export function spawnEnemy(enemies, kind, x, y, speedMul, faceSeed) {
  const spec = ENEMY[kind];
  enemies.list.push({
    kind,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: spec.radius,
    speed: spec.speed * speedMul,
    hp: spec.hp,
    maxHp: spec.hp,
    points: spec.points,
    body: spec.body,
    dark: spec.dark,
    wobble: faceSeed * Math.PI * 2,
    face: faceSeed,
    dead: false,
    flash: 0,
  });
}

/** Chase the player with a slow wobble; slide along walls, never through. */
export function stepEnemies(enemies, dt, playerX, playerY, walls) {
  for (const enemy of enemies.list) {
    if (enemy.dead) continue;
    if (enemy.flash > 0) enemy.flash -= dt;
    const dx = playerX - enemy.x;
    const dy = playerY - enemy.y;
    const dist = Math.hypot(dx, dy) || 1;
    const wobble = Math.sin(enemy.wobble + performance.now() / 900) * 0.35;
    const angle = Math.atan2(dy, dx) + wobble;
    const nx = enemy.x + Math.cos(angle) * enemy.speed * dt;
    const ny = enemy.y + Math.sin(angle) * enemy.speed * dt;
    // Try the full step; if a wall blocks it, slide along one axis.
    const full = resolveCircleWalls(nx, ny, enemy.radius, walls);
    if (!full.hit) {
      enemy.x = nx;
      enemy.y = ny;
    } else {
      const slideX = resolveCircleWalls(nx, enemy.y, enemy.radius, walls);
      if (!slideX.hit) { enemy.x = nx; enemy.y = slideX.y; }
      else {
        const slideY = resolveCircleWalls(enemy.x, ny, enemy.radius, walls);
        if (!slideY.hit) { enemy.x = slideY.x; enemy.y = ny; }
      }
    }
    enemy.vx = Math.cos(angle) * enemy.speed;
    enemy.vy = Math.sin(angle) * enemy.speed;
  }
  // Gentle separation so bots do not stack into one blob.
  for (let i = 0; i < enemies.list.length; i += 1) {
    for (let j = i + 1; j < enemies.list.length; j += 1) {
      const a = enemies.list[i];
      const b = enemies.list[j];
      if (a.dead || b.dead) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const min = a.radius + b.radius - 4;
      if (dist > 0 && dist < min) {
        const push = (min - dist) / 2;
        const nx = dx / dist;
        const ny = dy / dist;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
  enemies.list = enemies.list.filter((e) => !e.dead);
}

/** The live enemy nearest the player — drawn brightest (render.js). */
export function nearestThreat(enemies, playerX, playerY) {
  let best = null;
  let bestDist = Infinity;
  for (const enemy of enemies.list) {
    if (enemy.dead) continue;
    const dx = enemy.x - playerX;
    const dy = enemy.y - playerY;
    const d = dx * dx + dy * dy;
    if (d < bestDist) { bestDist = d; best = enemy; }
  }
  return best;
}

/** True when an enemy's body overlaps the player. */
export function enemyTouchesPlayer(enemy, playerX, playerY, playerRadius) {
  const dx = enemy.x - playerX;
  const dy = enemy.y - playerY;
  const reach = enemy.radius + playerRadius - 4;
  return dx * dx + dy * dy < reach * reach;
}

export { circleHitsRect };
