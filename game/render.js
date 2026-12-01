// Render: canvas drawing only — the world's state and the current screen
// in, pixels out. The 1280x800 field is scaled to fit the window and
// centred, the margin filled with the ink backdrop. Flat fills and hard
// edges only: no glow, no gradients that read as neon.
//
// HUD CONTRACT (criterion 1): every play frame carries a solid top bar
// with SCORE big at top centre, lives as wrench icons top-left, WAVE
// top-right, and the elapsed timer. The game-over screen shows FINAL
// SCORE, the wave reached, and "PRESS R TO RESTART".
import { BULLET, FIELD, FONT, PALETTE, PLAYER, multiplierFor } from './config.js';
import { BORDER } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const HUD_HEIGHT = 64;
const LIFE_SIZE = 26;

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function font(size, bold) {
    const key = `${bold ? 'bold ' : ''}${size}px`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? 'bold ' : ''}${size}px ${FONT}`);
    return fonts.get(key);
  }

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
    return view;
  }

  function text(value, x, y, size, color, align, bold) {
    context.font = font(size, bold);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function circle(x, y, radius, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  }

  function bolt(x, y, radius) {
    circle(x, y, radius, PALETTE.wallBolt);
    circle(x, y, radius * 0.45, PALETTE.wallDark);
  }

  function drawFloor() {
    context.fillStyle = PALETTE.floor;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Riveted steel floor panels.
    context.strokeStyle = PALETTE.floorLine;
    context.lineWidth = 2;
    for (let x = 0; x <= FIELD.width; x += 160) {
      context.beginPath(); context.moveTo(x, HUD_HEIGHT); context.lineTo(x, FIELD.height); context.stroke();
    }
    for (let y = HUD_HEIGHT; y <= FIELD.height; y += 160) {
      context.beginPath(); context.moveTo(0, y); context.lineTo(FIELD.width, y); context.stroke();
    }
    context.fillStyle = PALETTE.floorRivet;
    for (let x = 80; x < FIELD.width; x += 160) {
      for (let y = HUD_HEIGHT + 80; y < FIELD.height; y += 160) {
        context.beginPath(); context.arc(x, y, 3, 0, Math.PI * 2); context.fill();
      }
    }
    // Scattered spent shells and scrap flecks — the salvage-yard signature.
    context.fillStyle = '#3d2c17';
    const flecks = [[210, 300], [700, 210], [1050, 470], [420, 660], [980, 690], [330, 430], [860, 300]];
    for (const [fx, fy] of flecks) {
      context.fillRect(fx, fy, 10, 4);
      context.fillRect(fx + 4, fy + 8, 6, 3);
    }
    // Rust patches: large, low-contrast, so the floor never reads empty
    // at contact-sheet shrink but never competes with the threat.
    for (const [rx, ry, rw, rh] of [[180, 420, 190, 90], [980, 180, 170, 80], [640, 640, 210, 90], [1120, 620, 150, 70]]) {
      context.fillStyle = '#2b1e10';
      context.beginPath();
      context.ellipse(rx, ry, rw / 2, rh / 2, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#332614';
      context.beginPath();
      context.ellipse(rx - 20, ry - 8, rw / 4, rh / 4, 0, 0, Math.PI * 2);
      context.fill();
    }
    // Scrap piles: bolted plates and bent bars left on the floor.
    for (const [px, py] of [[300, 250], [1020, 330], [500, 720], [880, 660], [180, 660], [1150, 480]]) {
      context.fillStyle = '#4a3820';
      context.fillRect(px, py, 26, 10);
      context.fillStyle = '#3d2c17';
      context.fillRect(px + 6, py - 8, 18, 8);
      context.fillStyle = PALETTE.wallBolt;
      context.beginPath();
      context.arc(px + 5, py + 5, 2, 0, Math.PI * 2);
      context.fill();
    }
    // Faded hazard chevrons painted on the floor, echoing the border.
    context.fillStyle = 'rgba(232, 163, 61, 0.10)';
    for (let i = 0; i < 5; i += 1) {
      context.beginPath();
      context.moveTo(90 + i * 26, 140);
      context.lineTo(104 + i * 26, 140);
      context.lineTo(88 + i * 26, 170);
      context.lineTo(74 + i * 26, 170);
      context.closePath();
      context.fill();
    }
    for (let i = 0; i < 5; i += 1) {
      context.beginPath();
      context.moveTo(1090 + i * 26, 730);
      context.lineTo(1104 + i * 26, 730);
      context.lineTo(1088 + i * 26, 760);
      context.lineTo(1074 + i * 26, 760);
      context.closePath();
      context.fill();
    }
  }

  function drawBorderAndWalls(walls) {
    // Outer steel frame with hazard chevrons along the top.
    context.fillStyle = PALETTE.wallDark;
    context.fillRect(0, HUD_HEIGHT, FIELD.width, BORDER);
    context.fillRect(0, FIELD.height - BORDER, FIELD.width, BORDER);
    context.fillRect(0, HUD_HEIGHT, BORDER, FIELD.height - HUD_HEIGHT);
    context.fillRect(FIELD.width - BORDER, HUD_HEIGHT, BORDER, FIELD.height - HUD_HEIGHT);
    context.fillStyle = PALETTE.hazard;
    for (let x = 20; x < FIELD.width - 20; x += 56) {
      context.beginPath();
      context.moveTo(x, HUD_HEIGHT + 3);
      context.lineTo(x + 14, HUD_HEIGHT + 3);
      context.lineTo(x + 7, HUD_HEIGHT + BORDER - 3);
      context.closePath();
      context.fill();
    }
    for (const wall of walls) {
      context.fillStyle = PALETTE.wall;
      context.fillRect(wall.x, wall.y, wall.w, wall.h);
      context.fillStyle = PALETTE.wallEdge;
      context.fillRect(wall.x, wall.y, wall.w, 5);
      context.fillStyle = PALETTE.wallDark;
      context.fillRect(wall.x, wall.y + wall.h - 5, wall.w, 5);
      bolt(wall.x + 12, wall.y + 12, 4);
      bolt(wall.x + wall.w - 12, wall.y + 12, 4);
      bolt(wall.x + 12, wall.y + wall.h - 12, 4);
      bolt(wall.x + wall.w - 12, wall.y + wall.h - 12, 4);
    }
  }

  /** Tracer web: fading bounce trails, brightest at the bullet head. */
  function drawTrails(bullets) {
    for (const bullet of bullets.list) {
      const trail = bullet.trail;
      if (trail.length < 2) continue;
      context.lineWidth = 3;
      context.lineJoin = 'round';
      for (let i = 1; i < trail.length; i += 1) {
        const alpha = 0.25 + 0.65 * (i / trail.length);
        context.strokeStyle = `rgba(255, 181, 46, ${alpha.toFixed(2)})`;
        context.beginPath();
        context.moveTo(trail[i - 1].x, trail[i - 1].y);
        context.lineTo(trail[i].x, trail[i].y);
        context.stroke();
      }
      // A small amber dot at each bounce point — the ricochet, marked.
      for (const point of trail) {
        if (point.bounce) circle(point.x, point.y, 4, PALETTE.spark);
      }
    }
  }

  function drawBullets(bullets) {
    for (const bullet of bullets.list) {
      circle(bullet.x, bullet.y, BULLET.radius + 2, PALETTE.bulletTracer);
      circle(bullet.x, bullet.y, BULLET.radius - 1, PALETTE.bulletCore);
      // Multiplier tag travels with every bounced bullet, big enough to
      // read at contact-sheet shrink. Clamped inside the play area so
      // it never slides under the HUD bar or off the right edge.
      if (bullet.bounces >= 1) {
        const tag = `x${multiplierFor(bullet.bounces)}`;
        context.font = font(20, true);
        const width = context.measureText(tag).width + 12;
        const tx = Math.min(bullet.x + 12, FIELD.width - width - 8);
        const ty = Math.max(bullet.y - 16, HUD_HEIGHT + 28);
        context.fillStyle = PALETTE.bulletTagBack;
        context.fillRect(tx, ty - 20, width, 26);
        context.strokeStyle = PALETTE.bulletTag;
        context.lineWidth = 2;
        context.strokeRect(tx, ty - 20, width, 26);
        text(tag, tx + 6, ty, 20, PALETTE.bulletTag, 'left', true);
      }
    }
  }

  /**
   * One scrap-bot: a riveted hull with a face — two eyes and a grill
   * mouth — plus corner bolts and a dented plate. `bright` marks the
   * nearest threat: lifted fill, amber ring, drawn last so it sits on top.
   */
  function drawEnemy(enemy, bright) {
    const { x, y, radius } = enemy;
    const body = bright ? '#d96a35' : enemy.body;
    context.fillStyle = body;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = enemy.dark;
    context.beginPath();
    context.arc(x, y, radius * 0.72, 0, Math.PI * 2);
    context.fill();
    // Hull plates and bolts: a dark plate ring so the amber threat ring
    // stays the one bright ring in the frame.
    context.strokeStyle = enemy.dark;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(x, y, radius * 0.86, 0, Math.PI * 2);
    context.stroke();
    const boltR = Math.max(3, radius * 0.12);
    bolt(x - radius * 0.62, y - radius * 0.62, boltR);
    bolt(x + radius * 0.62, y - radius * 0.62, boltR);
    bolt(x - radius * 0.62, y + radius * 0.62, boltR);
    bolt(x + radius * 0.62, y + radius * 0.62, boltR);
    // Face: eyes look toward the player, grill mouth below.
    const look = Math.atan2(enemy.vy, enemy.vx);
    const ex = Math.cos(look) * radius * 0.18;
    const ey = Math.sin(look) * radius * 0.18;
    const eyeR = Math.max(3.5, radius * 0.16);
    circle(x - radius * 0.26 + ex, y - radius * 0.22 + ey, eyeR, '#ffe9a8');
    circle(x + radius * 0.26 + ex, y - radius * 0.22 + ey, eyeR, '#ffe9a8');
    circle(x - radius * 0.26 + ex, y - radius * 0.22 + ey, eyeR * 0.45, '#241608');
    circle(x + radius * 0.26 + ex, y - radius * 0.22 + ey, eyeR * 0.45, '#241608');
    context.strokeStyle = '#241608';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(x - radius * 0.34, y + radius * 0.34);
    context.lineTo(x + radius * 0.34, y + radius * 0.34);
    context.stroke();
    for (let i = -1; i <= 1; i += 1) {
      context.beginPath();
      context.moveTo(x + i * radius * 0.2, y + radius * 0.26);
      context.lineTo(x + i * radius * 0.2, y + radius * 0.42);
      context.stroke();
    }
    // Brutes wear a dented brow plate; hurt bots flash pale.
    if (enemy.kind === 'brute') {
      context.fillStyle = PALETTE.wallBolt;
      context.fillRect(x - radius * 0.5, y - radius * 0.62, radius, 7);
    }
    if (enemy.flash > 0) {
      context.fillStyle = 'rgba(255, 243, 196, 0.55)';
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fill();
    }
    // Hit points for brutes: small rivets under the hull.
    if (enemy.maxHp > 1) {
      for (let i = 0; i < enemy.maxHp; i += 1) {
        circle(x - (enemy.maxHp - 1) * 8 + i * 16, y + radius + 12, 5, i < enemy.hp ? PALETTE.bulletTag : PALETTE.wallDark);
      }
    }
    if (bright) {
      context.strokeStyle = PALETTE.threatRing;
      context.lineWidth = 4;
      context.beginPath();
      context.arc(x, y, radius + 7, 0, Math.PI * 2);
      context.stroke();
    }
  }

  /** The player rig: amber hull, cream panels, barrel toward the aim. */
  function drawPlayer(player) {
    if (player.invulnerable > 0 && Math.floor(player.invulnerable * 12) % 2 === 0) return;
    const { x, y, aim } = player;
    // Bright amber rim + dark outer ring so the rig pops off the brown
    // floor and survives contact-sheet shrink.
    circle(x, y, PLAYER.radius + 6, PALETTE.hudText);
    circle(x, y, PLAYER.radius + 3, '#241608');
    // Barrel first (under the hull).
    context.fillStyle = PALETTE.playerBarrel;
    context.save();
    context.translate(x, y);
    context.rotate(aim);
    context.fillRect(PLAYER.radius - 4, -6, 34, 12);
    context.restore();
    circle(x, y, PLAYER.radius, PALETTE.playerDark);
    circle(x, y, PLAYER.radius - 4, PALETTE.player);
    context.fillStyle = PALETTE.playerCream;
    context.beginPath();
    context.arc(x, y, PLAYER.radius - 11, 0, Math.PI * 2);
    context.fill();
    // Rivets round the hull, and a sight dot.
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      circle(x + Math.cos(a) * (PLAYER.radius - 7), y + Math.sin(a) * (PLAYER.radius - 7), 3, PALETTE.playerDark);
    }
    circle(x + Math.cos(aim) * 10, y + Math.sin(aim) * 10, 4, PALETTE.playerDark);
  }

  function drawSparks(sparks) {
    for (const spark of sparks) {
      const alpha = Math.max(0, spark.life / spark.max);
      context.fillStyle = `rgba(255, 207, 92, ${alpha.toFixed(2)})`;
      context.fillRect(spark.x - 2, spark.y - 2, 4, 4);
    }
  }

  function drawWrench(x, y, size) {
    context.strokeStyle = PALETTE.hudText;
    context.lineWidth = 3;
    context.lineCap = 'round';
    context.beginPath();
    context.arc(x, y, size * 0.32, Math.PI * 0.7, Math.PI * 1.9);
    context.stroke();
    context.beginPath();
    context.moveTo(x + size * 0.2, y + size * 0.2);
    context.lineTo(x + size * 0.45, y + size * 0.45);
    context.stroke();
  }

  /** The HUD bar: SCORE big top-centre, lives top-left, WAVE top-right. */
  function drawHud(state) {
    context.fillStyle = PALETTE.hudBar;
    context.fillRect(0, 0, FIELD.width, HUD_HEIGHT);
    context.fillStyle = PALETTE.hudEdge;
    context.fillRect(0, HUD_HEIGHT - 3, FIELD.width, 3);
    // Lives: wrench icons, top-left.
    text('LIVES', 24, 40, 16, PALETTE.hudMuted, 'left', true);
    for (let i = 0; i < PLAYER.maxLives; i += 1) {
      const wx = 108 + i * (LIFE_SIZE + 10);
      if (i < state.lives) drawWrench(wx, 32, LIFE_SIZE);
      else {
        context.strokeStyle = PALETTE.hudMuted;
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(wx - 8, 24); context.lineTo(wx + 8, 40);
        context.moveTo(wx + 8, 24); context.lineTo(wx - 8, 40);
        context.stroke();
      }
    }
    // Score: the dominant number, top centre.
    text('SCORE', FIELD.width / 2, 26, 15, PALETTE.hudMuted, 'center', true);
    text(String(state.score), FIELD.width / 2, 58, 34, PALETTE.hudText, 'center', true);
    // Wave + timer, top-right.
    text(`WAVE ${state.wave}`, FIELD.width - 24, 32, 22, PALETTE.hudText, 'right', true);
    text(formatTime(state.elapsed), FIELD.width - 24, 54, 15, PALETTE.hudMuted, 'right', true);
  }

  function formatTime(seconds) {
    const total = Math.floor(seconds);
    const minutes = Math.floor(total / 60);
    const rest = total % 60;
    return `${minutes}:${rest < 10 ? '0' : ''}${rest}`;
  }

  function drawWaveBanner(state) {
    if (state.banner <= 0) return;
    const alpha = Math.min(1, state.banner);
    context.fillStyle = `rgba(36, 22, 8, ${0.55 * alpha})`;
    context.fillRect(0, 300, FIELD.width, 110);
    text(`WAVE ${state.wave}`, FIELD.width / 2, 352, 46, PALETTE.hudText, 'center', true);
    text(state.wave === 1 ? 'SCRAP-BOTS INCOMING — BOUNCE YOUR SHOTS FOR x2 · x3 · x4' : 'THE YARD GETS DENSER — RICOCHETS PAY DOUBLE', FIELD.width / 2, 388, 19, PALETTE.muted, 'center', true);
  }

  function drawTitle(state) {
    drawFloor();
    drawBorderAndWalls(state.walls);
    context.fillStyle = 'rgba(23, 16, 9, 0.72)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    text('RICOCHET RIOT', FIELD.width / 2, 250, 84, PALETTE.hudText, 'center', true);
    text('A SALVAGE-YARD ARENA SHOOTER', FIELD.width / 2, 296, 22, PALETTE.muted, 'center', true);
    text('Every bullet bounces. Every bounce multiplies the score.', FIELD.width / 2, 360, 24, PALETTE.text, 'center');
    text('WASD / ARROWS — MOVE      MOUSE — AIM      CLICK / SPACE — FIRE', FIELD.width / 2, 420, 20, PALETTE.hudText, 'center', true);
    text('BOUNCE x2 · x3 · x4 — RISK PAYS.      R — RESTART      P — PAUSE', FIELD.width / 2, 456, 20, PALETTE.muted, 'center');
    text('CLICK OR PRESS ENTER TO PLAY', FIELD.width / 2, 540, 24, PALETTE.hudText, 'center', true);
    if (state.best > 0) text(`BEST ${state.best}`, FIELD.width / 2, 590, 18, PALETTE.muted, 'center', true);
  }

  function drawPaused(state) {
    drawHud(state);
    context.fillStyle = 'rgba(23, 16, 9, 0.66)';
    context.fillRect(0, HUD_HEIGHT, FIELD.width, FIELD.height - HUD_HEIGHT);
    text('PAUSED', FIELD.width / 2, 380, 56, PALETTE.hudText, 'center', true);
    text('P — RESUME      R — RESTART', FIELD.width / 2, 430, 22, PALETTE.text, 'center');
  }

  function drawOver(state) {
    drawHud(state);
    context.fillStyle = 'rgba(23, 16, 9, 0.78)';
    context.fillRect(0, HUD_HEIGHT, FIELD.width, FIELD.height - HUD_HEIGHT);
    text('SCRAPPED!', FIELD.width / 2, 300, 72, PALETTE.hudDanger, 'center', true);
    text('FINAL SCORE', FIELD.width / 2, 372, 20, PALETTE.hudMuted, 'center', true);
    text(String(state.score), FIELD.width / 2, 440, 64, PALETTE.hudText, 'center', true);
    text(`REACHED WAVE ${state.wave}  ·  BEST ${Math.max(state.best, state.score)}`, FIELD.width / 2, 492, 20, PALETTE.text, 'center');
    if (state.cause) text(state.cause, FIELD.width / 2, 534, 20, PALETTE.causeText, 'center');
    text('PRESS R TO RESTART', FIELD.width / 2, 600, 24, PALETTE.hudText, 'center', true);
  }

  function draw(state, screen) {
    const v = resize();
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(v.scale, 0, 0, v.scale, v.x, v.y);
    if (screen === SCREEN_TITLE) { drawTitle(state); return; }
    if (screen === SCREEN_OVER) { drawOver(state); return; }
    drawFloor();
    drawBorderAndWalls(state.walls);
    drawTrails(state.bullets);
    // Nearest threat brightest: draw it last, with its ring.
    const threat = state.threat;
    for (const enemy of state.enemies.list) {
      if (enemy !== threat) drawEnemy(enemy, false);
    }
    if (threat) drawEnemy(threat, true);
    drawBullets(state.bullets);
    drawPlayer(state.player);
    drawSparks(state.sparks);
    drawHud(state);
    drawWaveBanner(state);
    if (screen === SCREEN_PAUSED) drawPaused(state);
  }

  return { draw, resize, get view() { return view; } };
}
