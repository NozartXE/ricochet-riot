// RICOCHET RIOT — tuning, palette and field constants in one place.
//
// PALETTE LOCK (P0): amber / ink scrapyard. Warm amber and rust on dark
// ink-brown, riveted steel, hazard chevrons. NO cyan, NO magenta, NO neon
// glow anywhere — a stranger must never read this as Geometry Wars.
// Enemies are riveted scrap-bots with faces and bolts, never glowing
// geometric shards. The nearest threat is always the brightest object.

export const FIELD = { width: 1280, height: 800 };

/** Fixed simulation step: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 22,
  speed: 340,
  fireCooldown: 0.16,
  maxLives: 3,
  invulnerable: 2.0,
  respawnX: 640,
  respawnY: 560,
};

export const BULLET = {
  radius: 6,
  speed: 720,
  maxBounces: 6,
  /** Score for a hit: base points times the bounce multiplier. */
  basePoints: 10,
  /** Trail points kept per bullet, for the tracer web. */
  trailLength: 26,
};

/** Multiplier shown on a bullet after N bounces: 1 bounce -> x2, and so on. */
export function multiplierFor(bounces) {
  return Math.min(1 + bounces, 4);
}

export const ENEMY = {
  rivet: { radius: 24, speed: 62, hp: 1, points: 10, body: '#b4552d', dark: '#7a3a1e' },
  rusher: { radius: 18, speed: 132, hp: 1, points: 15, body: '#c07a28', dark: '#8a5a1d' },
  brute: { radius: 34, speed: 42, hp: 3, points: 30, body: '#8a6a2f', dark: '#5e4a20' },
};

/** Wave table: count, mix and speed multiplier per wave (waves loop past 8). */
export const WAVES = [
  { rivet: 4, rusher: 0, brute: 0, speed: 1.0, layout: 0 },
  { rivet: 6, rusher: 2, brute: 0, speed: 1.05, layout: 0 },
  { rivet: 6, rusher: 4, brute: 1, speed: 1.12, layout: 1 },
  { rivet: 8, rusher: 5, brute: 1, speed: 1.2, layout: 1 },
  { rivet: 8, rusher: 7, brute: 2, speed: 1.28, layout: 2 },
  { rivet: 10, rusher: 8, brute: 2, speed: 1.36, layout: 2 },
  { rivet: 11, rusher: 10, brute: 3, speed: 1.44, layout: 0 },
  { rivet: 12, rusher: 12, brute: 3, speed: 1.52, layout: 1 },
];

export function waveDef(wave) {
  const base = WAVES[Math.min(wave - 1, WAVES.length - 1)];
  const extra = Math.max(0, wave - WAVES.length);
  return {
    rivet: base.rivet + extra,
    rusher: base.rusher + extra,
    brute: base.brute + Math.floor(extra / 2),
    speed: base.speed + extra * 0.06,
    layout: (base.layout + extra) % 3,
  };
}

/** Seconds a wave banner shows before spawning resumes. */
export const WAVE_BANNER_SECONDS = 1.6;

export const PALETTE = {
  // Backdrop and floor: ink-brown, never black, never neon.
  backdrop: '#171009',
  floor: '#241a0e',
  floorPanel: '#2e2113',
  floorLine: '#3a2c18',
  floorRivet: '#4a3820',
  // Walls: riveted steel with an amber top edge.
  wall: '#6e5233',
  wallDark: '#4a351f',
  wallEdge: '#e8a33d',
  wallBolt: '#d8c49a',
  hazard: '#e8a33d',
  hazardDark: '#1a120a',
  // Player: amber salvage rig with cream panels.
  player: '#f2b13c',
  playerDark: '#8a5a1d',
  playerCream: '#f7e3b0',
  playerBarrel: '#5e4218',
  // Bullets: warm amber tracer, white-hot core. No glow, hard shapes only.
  bulletCore: '#fff3c4',
  bulletTracer: '#ffb52e',
  bulletTag: '#ffd76a',
  bulletTagBack: '#241608',
  // Enemies: rust, burnt orange, olive drab. Nearest threat gets the
  // brightest treatment (see render.js: highlight ring + lifted fill).
  threatRing: '#ffd76a',
  spark: '#ffcf5c',
  // HUD: solid dark steel bar, amber text.
  hudBar: '#201608',
  hudEdge: '#e8a33d',
  hudText: '#f5c95c',
  hudMuted: '#c9a35e',
  hudDanger: '#e86a2d',
  panel: '#2a1d0e',
  panelEdge: '#e8a33d',
  text: '#f7e3b0',
  muted: '#c9a35e',
  // Death cause line on the game-over screen.
  causeText: '#ff9a4d',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Best-score key (this browser only). */
export const BEST_KEY = 'ricochet-riot.best';
