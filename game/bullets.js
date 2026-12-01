// Bullets: fire, fly, ricochet off walls, and pay for risk.
// Every bounce multiplies the bullet's value: 1 bounce -> x2, 2 -> x3,
// 3 or more -> x4. The multiplier tag travels with the bullet and is
// drawn by render.js, so the rule reads in a still frame.
import { BULLET, FIELD, multiplierFor } from './config.js';
import { BORDER, circleHitsRect } from './world.js';

export function createBullets() {
  return { list: [] };
}

export function fireBullet(bullets, x, y, angle) {
  if (bullets.list.length >= 48) return;
  bullets.list.push({
    x,
    y,
    vx: Math.cos(angle) * BULLET.speed,
    vy: Math.sin(angle) * BULLET.speed,
    bounces: 0,
    trail: [{ x, y }],
    dead: false,
  });
}

/**
 * Move one bullet a step. Wall hits reflect the velocity and record the
 * bounce point in the trail, so the tracer web shows the ricochet path.
 * Returns 'wall' when it bounced this step, else null.
 */
function stepBullet(bullet, dt, walls) {
  bullet.x += bullet.vx * dt;
  bullet.y += bullet.vy * dt;
  let bounced = false;
  const top = BORDER + 64;
  if (bullet.x - BULLET.radius < BORDER) {
    bullet.x = BORDER + BULLET.radius;
    bullet.vx = Math.abs(bullet.vx);
    bounced = true;
  } else if (bullet.x + BULLET.radius > FIELD.width - BORDER) {
    bullet.x = FIELD.width - BORDER - BULLET.radius;
    bullet.vx = -Math.abs(bullet.vx);
    bounced = true;
  }
  if (bullet.y - BULLET.radius < top) {
    bullet.y = top + BULLET.radius;
    bullet.vy = Math.abs(bullet.vy);
    bounced = true;
  } else if (bullet.y + BULLET.radius > FIELD.height - BORDER) {
    bullet.y = FIELD.height - BORDER - BULLET.radius;
    bullet.vy = -Math.abs(bullet.vy);
    bounced = true;
  }
  for (const wall of walls) {
    if (!circleHitsRect(bullet.x, bullet.y, BULLET.radius, wall)) continue;
    // Reflect off the shallowest penetration axis.
    const left = bullet.x - (wall.x - BULLET.radius);
    const right = wall.x + wall.w + BULLET.radius - bullet.x;
    const above = bullet.y - (wall.y - BULLET.radius);
    const below = wall.y + wall.h + BULLET.radius - bullet.y;
    const smallest = Math.min(left, right, above, below);
    if (smallest === left) { bullet.x = wall.x - BULLET.radius; bullet.vx = -Math.abs(bullet.vx); }
    else if (smallest === right) { bullet.x = wall.x + wall.w + BULLET.radius; bullet.vx = Math.abs(bullet.vx); }
    else if (smallest === above) { bullet.y = wall.y - BULLET.radius; bullet.vy = -Math.abs(bullet.vy); }
    else { bullet.y = wall.y + wall.h + BULLET.radius; bullet.vy = Math.abs(bullet.vy); }
    bounced = true;
  }
  if (bounced) {
    bullet.bounces += 1;
    bullet.trail.push({ x: bullet.x, y: bullet.y, bounce: true });
    if (bullet.bounces > BULLET.maxBounces) bullet.dead = true;
  } else {
    bullet.trail.push({ x: bullet.x, y: bullet.y });
  }
  while (bullet.trail.length > BULLET.trailLength) bullet.trail.shift();
  return bounced;
}

/**
 * Advance all bullets. `onWallBounce` fires once per bounce (sound +
 * sparks). Returns nothing; bullets that hit an enemy are marked dead
 * by the caller through `hitTest`.
 */
export function stepBullets(bullets, dt, walls, onWallBounce) {
  for (const bullet of bullets.list) {
    if (bullet.dead) continue;
    if (stepBullet(bullet, dt, walls) && onWallBounce) onWallBounce(bullet);
  }
  bullets.list = bullets.list.filter((b) => !b.dead);
}

/** Points a bullet earns for killing an enemy of `basePoints`. */
export function bulletPoints(bullet, basePoints) {
  return basePoints * multiplierFor(bullet.bounces);
}

/** First live enemy the bullet overlaps, or null. */
export function bulletHit(bullet, enemies) {
  for (const enemy of enemies) {
    if (enemy.dead || enemy.hp <= 0) continue;
    const dx = bullet.x - enemy.x;
    const dy = bullet.y - enemy.y;
    const reach = BULLET.radius + enemy.radius;
    if (dx * dx + dy * dy < reach * reach) return enemy;
  }
  return null;
}
