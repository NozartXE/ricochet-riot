// Screenshot staging: ?shot=wave1|tracer|late|over (&seed=N).
// Each scene is built from the game's own constructors and stepped with
// its real physics, so the frame is what a short game really looks like
// and the same seed always gives the same frame. Bullets are fired and
// stepped until they have bounced the required number of times, so
// every play shot shows a bullet mid-bounce with its multiplier tag
// and a real tracer web — never a clean single-shot frame.
import { PLAYER, STEP, waveDef } from './config.js';
import { wallsFor } from './world.js';
import { createBullets, fireBullet, stepBullets } from './bullets.js';
import { createEnemies, nearestThreat, spawnEnemy } from './enemies.js';
import { createPlayer } from './player.js';
import { SCREEN_OVER, SCREEN_PLAY } from './render.js';

/** Step the staged bullets until one has at least `bounces` bounces. */
function bounceBullet(state, angle, bounces, maxSteps) {
  const player = state.player;
  fireBullet(state.bullets,
    player.x + Math.cos(angle) * (PLAYER.radius + 8),
    player.y + Math.sin(angle) * (PLAYER.radius + 8), angle);
  const bullet = state.bullets.list[state.bullets.list.length - 1];
  for (let i = 0; i < maxSteps; i += 1) {
    if (bullet.bounces >= bounces) break;
    stepBullets(state.bullets, STEP, state.walls, null);
  }
  return bullet;
}

function baseState(state, wave, score, lives, elapsed) {
  state.score = score;
  state.wave = wave;
  state.lives = lives;
  state.elapsed = elapsed;
  state.banner = 0;
  state.cause = '';
  state.waveDef = waveDef(wave);
  state.walls = wallsFor(state.waveDef.layout);
  state.bullets = createBullets();
  state.enemies = createEnemies();
  state.sparks = [];
  state.player = createPlayer();
  state.queue = [];
}

/** Place a scrap-bot of `kind` at (x, y) with a fixed face seed. */
function placeBot(state, kind, x, y, speedMul, faceSeed) {
  spawnEnemy(state.enemies, kind, x, y, speedMul, faceSeed);
}

function stageWave1(state) {
  baseState(state, 1, 120, 3, 24);
  state.player.x = 430;
  state.player.y = 520;
  state.player.aim = -0.9;
  placeBot(state, 'rivet', 760, 300, 1.0, 0.12);
  placeBot(state, 'rivet', 900, 460, 1.0, 0.47);
  placeBot(state, 'rivet', 560, 240, 1.0, 0.81);
  // One bullet, one bounce: the x2 tag, mid-flight.
  bounceBullet(state, -1.15, 1, 90);
  state.threat = nearestThreat(state.enemies, state.player.x, state.player.y);
  return { screen: SCREEN_PLAY, best: 120 };
}

function stageTracer(state) {
  baseState(state, 3, 1840, 2, 148);
  state.player.x = 640;
  state.player.y = 560;
  state.player.aim = -1.9;
  placeBot(state, 'rivet', 520, 330, 1.12, 0.21);
  placeBot(state, 'rivet', 780, 300, 1.12, 0.63);
  placeBot(state, 'rusher', 430, 420, 1.12, 0.35);
  placeBot(state, 'rusher', 880, 470, 1.12, 0.77);
  placeBot(state, 'rivet', 640, 220, 1.12, 0.52);
  placeBot(state, 'brute', 960, 260, 1.12, 0.09);
  placeBot(state, 'rusher', 300, 560, 1.12, 0.94);
  // Three bullets at three bounce depths: x2, x3 and x4 tags in one web.
  bounceBullet(state, -1.9, 1, 120);
  bounceBullet(state, -0.6, 2, 200);
  bounceBullet(state, -2.4, 3, 300);
  state.threat = nearestThreat(state.enemies, state.player.x, state.player.y);
  return { screen: SCREEN_PLAY, best: 1840 };
}

function stageLate(state) {
  baseState(state, 6, 5870, 1, 342);
  state.player.x = 620;
  state.player.y = 712;
  state.player.aim = -1.4;
  const bots = [
    ['rivet', 420, 280], ['rivet', 700, 240], ['rivet', 940, 380],
    ['rusher', 360, 460], ['rusher', 820, 500], ['rusher', 1040, 500],
    ['rivet', 520, 480], ['rivet', 760, 620], ['brute', 880, 280],
    ['rusher', 240, 320], ['rivet', 1120, 420], ['brute', 480, 660],
  ];
  bots.forEach(([kind, x, y], i) => placeBot(state, kind, x, y, 1.36, (i * 0.37) % 1));
  bounceBullet(state, -1.4, 2, 220);
  bounceBullet(state, -0.4, 3, 320);
  bounceBullet(state, -2.2, 1, 120);
  bounceBullet(state, -2.9, 3, 320);
  state.threat = nearestThreat(state.enemies, state.player.x, state.player.y);
  return { screen: SCREEN_PLAY, best: 5870 };
}

function stageOver(state) {
  baseState(state, 6, 6420, 0, 389);
  state.cause = 'SCRAPPED BY A RUSHER-BOT — IT GOT TOO CLOSE';
  state.player.x = 640;
  state.player.y = 560;
  placeBot(state, 'rusher', 700, 520, 1.36, 0.3);
  placeBot(state, 'rivet', 560, 470, 1.36, 0.7);
  state.threat = nearestThreat(state.enemies, state.player.x, state.player.y);
  return { screen: SCREEN_OVER, best: 6420 };
}

/**
 * Set the game state to the named scene (wave1, tracer, late or over;
 * any other name is wave1) and return the screen to draw and the best
 * score to show.
 */
export function stageShot(name, state, random) {
  if (name === 'tracer') return stageTracer(state);
  if (name === 'late') return stageLate(state);
  if (name === 'over') return stageOver(state);
  return stageWave1(state);
}
