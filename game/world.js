// World: wall layouts, wave spawning and the shared collision helpers.
// The arena is a scrapyard floor ringed by riveted steel walls; three
// layouts rotate as waves escalate, so the ramp reads across screenshots.
import { FIELD, STEP, waveDef } from './config.js';

/** Deterministic RNG (mulberry32) so staged shots reproduce exactly. */
export function createRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Wall layouts. Each wall is { x, y, w, h } in field coordinates.
 * Layout 0: four corner blocks + centre pillar (wave 1, open and sparse).
 * Layout 1: cross walls + side blocks (mid waves, bounce lanes appear).
 * Layout 2: staggered bars (late waves, a visibly different maze).
 */
export const LAYOUTS = [
  [
    { x: 150, y: 170, w: 150, h: 46 },
    { x: 980, y: 170, w: 150, h: 46 },
    { x: 150, y: 584, w: 150, h: 46 },
    { x: 980, y: 584, w: 150, h: 46 },
    { x: 590, y: 360, w: 100, h: 80 },
  ],
  [
    { x: 300, y: 120, w: 46, h: 220 },
    { x: 934, y: 120, w: 46, h: 220 },
    { x: 300, y: 460, w: 46, h: 220 },
    { x: 934, y: 460, w: 46, h: 220 },
    { x: 490, y: 377, w: 300, h: 46 },
  ],
  [
    { x: 120, y: 200, w: 260, h: 46 },
    { x: 900, y: 200, w: 260, h: 46 },
    { x: 510, y: 330, w: 260, h: 46 },
    { x: 120, y: 554, w: 260, h: 46 },
    { x: 900, y: 554, w: 260, h: 46 },
    { x: 617, y: 120, w: 46, h: 130 },
    { x: 617, y: 550, w: 46, h: 130 },
  ],
];

export function wallsFor(layout) {
  return LAYOUTS[layout % LAYOUTS.length].map((w) => ({ ...w }));
}

/** Arena border thickness (the outer steel frame). */
export const BORDER = 14;

/** True when a circle of `radius` at (x, y) overlaps a rect. */
export function circleHitsRect(x, y, radius, rect) {
  const cx = Math.max(rect.x, Math.min(x, rect.x + rect.w));
  const cy = Math.max(rect.y, Math.min(y, rect.y + rect.h));
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy < radius * radius;
}

/**
 * Push a circle out of every wall it overlaps and out of the arena border.
 * Returns true when a wall was touched (used by bullets to count a bounce).
 */
export function resolveCircleWalls(x, y, radius, walls) {
  let hit = false;
  for (const wall of walls) {
    if (!circleHitsRect(x, y, radius, wall)) continue;
    hit = true;
    const left = x - (wall.x - radius);
    const right = wall.x + wall.w + radius - x;
    const top = y - (wall.y - radius);
    const bottom = wall.y + wall.h + radius - y;
    const smallest = Math.min(left, right, top, bottom);
    if (smallest === left) x = wall.x - radius;
    else if (smallest === right) x = wall.x + wall.w + radius;
    else if (smallest === top) y = wall.y - radius;
    else y = wall.y + wall.h + radius;
  }
  if (x < BORDER + radius) { x = BORDER + radius; hit = true; }
  if (x > FIELD.width - BORDER - radius) { x = FIELD.width - BORDER - radius; hit = true; }
  if (y < BORDER + radius + 64) { y = BORDER + radius + 64; hit = true; }
  if (y > FIELD.height - BORDER - radius) { y = FIELD.height - BORDER - radius; hit = true; }
  return { x, y, hit };
}

/** A spawn point on the arena edge, away from the player. */
export function edgeSpawn(random, playerX, playerY) {
  const margin = 60;
  const side = Math.floor(random() * 4);
  let x;
  let y;
  if (side === 0) { x = margin + random() * (FIELD.width - margin * 2); y = 120; }
  else if (side === 1) { x = margin + random() * (FIELD.width - margin * 2); y = FIELD.height - margin; }
  else if (side === 2) { x = margin; y = 140 + random() * (FIELD.height - 200); }
  else { x = FIELD.width - margin; y = 140 + random() * (FIELD.height - 200); }
  const dx = x - playerX;
  const dy = y - playerY;
  if (dx * dx + dy * dy < 260 * 260) return edgeSpawn(random, playerX, playerY);
  return { x, y };
}

/**
 * Build the spawn queue for a wave: shuffled kinds, so the mix the player
 * meets is the table's mix in a random order.
 */
export function buildWaveQueue(wave, random) {
  const def = waveDef(wave);
  const queue = [];
  for (let i = 0; i < def.rivet; i += 1) queue.push('rivet');
  for (let i = 0; i < def.rusher; i += 1) queue.push('rusher');
  for (let i = 0; i < def.brute; i += 1) queue.push('brute');
  for (let i = queue.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const tmp = queue[i];
    queue[i] = queue[j];
    queue[j] = tmp;
  }
  return { queue, def };
}

export { STEP };
