// Game: the one loop and the state machine. Screens: title, play,
// paused, game over. Fixed 1/60 s steps, several per slow frame, none
// per fast one. Waves escalate in density, speed and wall layout; a
// wave clears when its queue is spawned and every bot is scrapped.
// Death always names its cause on the game-over screen.
//
// ?shot=wave1|tracer|late|over (&seed=N) stages a screenshot scene
// instead of running the loop, paints it twice and sets
// window.__shotReady for the screenshot driver.
import { BEST_KEY, PLAYER, STEP, WAVE_BANNER_SECONDS, waveDef } from './config.js';
import { buildWaveQueue, createRandom, edgeSpawn, wallsFor } from './world.js';
import { bulletHit, bulletPoints, createBullets, fireBullet, stepBullets } from './bullets.js';
import { createEnemies, enemyTouchesPlayer, nearestThreat, spawnEnemy, stepEnemies } from './enemies.js';
import { createPlayer, resetPlayer, stepPlayer } from './player.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const SPAWN_INTERVAL = 0.7;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
const audio = createAudio();
const random = createRandom(seed);

const state = {
  score: 0,
  wave: 1,
  lives: PLAYER.maxLives,
  elapsed: 0,
  best: 0,
  banner: 0,
  cause: '',
  walls: wallsFor(0),
  bullets: createBullets(),
  enemies: createEnemies(),
  player: createPlayer(),
  sparks: [],
  threat: null,
  queue: [],
  spawnTimer: 0,
  waveDef: waveDef(1),
  kills: 0,
};

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts
    // this visit only.
  }
}

function startWave(wave) {
  state.wave = wave;
  state.waveDef = waveDef(wave);
  state.walls = wallsFor(state.waveDef.layout);
  const built = buildWaveQueue(wave, random);
  state.queue = built.queue;
  state.spawnTimer = 0.4;
  state.banner = WAVE_BANNER_SECONDS;
  audio.wave();
}

function startGame() {
  state.score = 0;
  state.elapsed = 0;
  state.cause = '';
  state.kills = 0;
  state.bullets = createBullets();
  state.enemies = createEnemies();
  state.sparks = [];
  resetPlayer(state.player);
  startWave(1);
}

function addSparks(x, y, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = random() * Math.PI * 2;
    const speed = 60 + random() * 180;
    state.sparks.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.35 + random() * 0.25,
      max: 0.6,
    });
  }
  if (state.sparks.length > 120) state.sparks.splice(0, state.sparks.length - 120);
}

function killEnemy(enemy, bullet) {
  enemy.hp -= 1;
  enemy.flash = 0.12;
  addSparks(bullet.x, bullet.y, 6);
  if (enemy.hp > 0) return;
  enemy.dead = true;
  state.kills += 1;
  const earned = bulletPoints(bullet, enemy.points);
  state.score += earned;
  addSparks(enemy.x, enemy.y, 14);
  audio.kill();
}

function hurtPlayer(cause) {
  if (state.player.invulnerable > 0) return;
  state.lives -= 1;
  state.player.invulnerable = PLAYER.invulnerable;
  addSparks(state.player.x, state.player.y, 18);
  audio.hurt();
  if (state.lives <= 0) {
    state.cause = cause;
    state.best = Math.max(state.best, state.score);
    saveBest(state.best);
    audio.over();
    screen = SCREEN_OVER;
    status.textContent = `Game over. Final score ${state.score}, reached wave ${state.wave}. Press R to restart.`;
  }
}

function stepPlay(dt) {
  state.elapsed += dt;
  if (state.banner > 0) state.banner -= dt;
  const player = state.player;
  stepPlayer(player, dt, input.keys, input.mouse, input.keys.fire, state.walls,
    (x, y, angle) => {
      fireBullet(state.bullets, x, y, angle);
      audio.shoot();
    });
  stepBullets(state.bullets, dt, state.walls, (bullet) => {
    addSparks(bullet.x, bullet.y, 3);
    audio.bounce();
  });
  for (const bullet of state.bullets.list) {
    const hit = bulletHit(bullet, state.enemies.list);
    if (hit) {
      bullet.dead = true;
      killEnemy(hit, bullet);
    }
  }
  state.bullets.list = state.bullets.list.filter((b) => !b.dead);
  // Spawn the wave queue on a timer.
  if (state.queue.length > 0) {
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      state.spawnTimer = SPAWN_INTERVAL;
      const kind = state.queue.shift();
      const spot = edgeSpawn(random, player.x, player.y);
      spawnEnemy(state.enemies, kind, spot.x, spot.y, state.waveDef.speed, random());
    }
  } else if (state.enemies.list.length === 0 && state.banner <= 0) {
    startWave(state.wave + 1);
  }
  stepEnemies(state.enemies, dt, player.x, player.y, state.walls);
  state.threat = nearestThreat(state.enemies, player.x, player.y);
  for (const enemy of state.enemies.list) {
    if (enemyTouchesPlayer(enemy, player.x, player.y, PLAYER.radius)) {
      const names = { rivet: 'RIVET-BOT', rusher: 'RUSHER-BOT', brute: 'BRUTE-BOT' };
      hurtPlayer(`SCRAPPED BY A ${names[enemy.kind] || 'SCRAP-BOT'} — IT GOT TOO CLOSE`);
      break;
    }
  }
  for (const spark of state.sparks) {
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    spark.life -= dt;
  }
  state.sparks = state.sparks.filter((s) => s.life > 0);
}

let screen = SCREEN_TITLE;
state.best = readBest();

const input = createInput(canvas, (action) => {
  audio.unlock();
  if (action === ACTION_RESTART) {
    startGame();
    screen = SCREEN_PLAY;
    status.textContent = 'New game. Bounce your shots for x2, x3, x4.';
  } else if (action === ACTION_PAUSE) {
    if (screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
    else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
  } else if (action === ACTION_MUTE) {
    audio.toggleMute();
  } else if (action === ACTION_CONFIRM) {
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      startGame();
      screen = SCREEN_PLAY;
    }
  }
});

canvas.addEventListener('mousedown', () => {
  audio.unlock();
  if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
    startGame();
    screen = SCREEN_PLAY;
  }
});

function runShot(name) {
  const staged = stageShot(name, state, random);
  state.best = staged.best;
  screen = staged.screen;
  let painted = 0;
  function paint() {
    renderer.draw(state, screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    const elapsed = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    accumulator += elapsed;
    while (accumulator >= STEP) {
      if (screen === SCREEN_PLAY) stepPlay(STEP);
      accumulator -= STEP;
    }
    renderer.draw(state, screen);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else if (params.get('selftest') === '1') runSelfTest();
else runGame();

/**
 * Headless playability check (?selftest=1): plays the real loop with
 * scripted input for 10 simulated seconds, fires, moves, takes the
 * R-restart path through the real key handler, and reports the result
 * in document.title and window.__selftest. Not part of normal play.
 */
function runSelfTest() {
  const errors = [];
  window.addEventListener('error', (event) => errors.push(String(event.message)));
  startGame();
  screen = SCREEN_PLAY;
  const keys = input.keys;
  const mouse = input.mouse;
  mouse.x = 900;
  mouse.y = 300;
  keys.fire = true;
  keys.right = true;
  for (let i = 0; i < 300; i += 1) stepPlay(STEP);
  keys.right = false;
  keys.left = true;
  mouse.x = 300;
  mouse.y = 200;
  for (let i = 0; i < 300; i += 1) stepPlay(STEP);
  keys.fire = false;
  keys.left = false;
  const beforeRestart = { score: state.score, kills: state.kills, wave: state.wave, lives: state.lives, enemies: state.enemies.list.length };
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyR' }));
  const afterRestart = { score: state.score, lives: state.lives, wave: state.wave };
  renderer.draw(state, screen);
  const result = {
    ...beforeRestart,
    restartScore: afterRestart.score,
    restartLives: afterRestart.lives,
    restartWave: afterRestart.wave,
    errors: errors.length,
  };
  window.__selftest = result;
  document.title = `SELFTEST ${JSON.stringify(result)}`;
}
