// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred, the margin filled
// with the backdrop colour. Everything is drawn from flat canvas shapes: a
// turkey, a farmer, the farm and the kitchen, an autumn palette, and canvas
// text for the HUD and the panels. Numbers are rebuilt only when they change,
// so a frame allocates nothing.
import { FIELD, LIVES, PALETTE, STAGES } from './config.js';
import {
  KIND_CORN, KIND_FENCE, KIND_HAY, KIND_KNIFE, KIND_OVEN, KIND_PIE,
} from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

const PANEL = { width: 640, top: 120, line: 36, bottom: 78 };
const HEART = 22;

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('Score ');
  const distLabel = cachedLabel('');
  const bestLabel = cachedLabel('Best ');
  const finalLabel = cachedLabel('Score ');
  const finalDistLabel = cachedLabel('Distance ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }
  window.addEventListener('resize', resize);
  resize();

  function text(value, x, y, size, color, align, weight) {
    ctx.font = `${weight || 700} ${size}px system-ui, sans-serif`;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  }

  function panel(x, y, w, h, title) {
    ctx.fillStyle = PALETTE.panel;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 18);
    ctx.fill();
    ctx.stroke();
    if (title !== undefined) {
      text(title, x + w / 2, y + 58, 44, PALETTE.hudText, 'center', 800);
    }
  }

  function heart(x, y, filled) {
    ctx.fillStyle = filled ? '#e8452c' : 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.moveTo(x + 11, y + 18);
    ctx.bezierCurveTo(x - 2, y + 8, x + 2, y - 2, x + 11, y + 5);
    ctx.bezierCurveTo(x + 20, y - 2, x + 24, y + 8, x + 11, y + 18);
    ctx.fill();
  }

  function drawSky(stage, elapsed) {
    const tints = [PALETTE.skyFarm, PALETTE.skyBarn, PALETTE.skyKitchen];
    const [top, bottom] = tints[stage];
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Sun and drifting clouds.
    ctx.fillStyle = 'rgba(255, 236, 170, 0.95)';
    ctx.beginPath();
    ctx.arc(1080, 110, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 244, 214, 0.85)';
    for (let i = 0; i < 3; i++) {
      const cx = ((i * 430 + elapsed * 12) % 1500) - 120;
      const cy = 70 + i * 52;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 70, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 44, cy + 8, 50, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Distant barn and trees, darker with the stage.
    ctx.fillStyle = stage === 2 ? '#2a1410' : '#5a2e1a';
    ctx.fillRect(880, FIELD.groundY - 150, 150, 150);
    ctx.beginPath();
    ctx.moveTo(870, FIELD.groundY - 150);
    ctx.lineTo(955, FIELD.groundY - 210);
    ctx.lineTo(1040, FIELD.groundY - 150);
    ctx.fill();
    ctx.fillStyle = stage === 2 ? '#1e1008' : '#3d5a1e';
    for (const tx of [120, 300, 640, 1180]) {
      ctx.beginPath();
      ctx.arc(tx, FIELD.groundY - 40, 52, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(tx - 8, FIELD.groundY - 40, 16, 48);
    }
  }

  function drawGround(stage) {
    const grounds = [PALETTE.groundFarm, PALETTE.groundBarn, PALETTE.groundKitchen];
    const grasses = [PALETTE.grassFarm, PALETTE.grassBarn, PALETTE.grassKitchen];
    ctx.fillStyle = grounds[stage];
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = grasses[stage];
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 14);
    // Scattered autumn leaves on the ground.
    ctx.fillStyle = 'rgba(217, 138, 42, 0.5)';
    for (let i = 0; i < 24; i++) {
      const lx = (i * 173) % FIELD.width;
      ctx.beginPath();
      ctx.ellipse(lx, FIELD.groundY + 30 + ((i * 37) % 50), 7, 3, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawTurkey(t, blink) {
    const x = t.x;
    const y = t.y;
    const run = Math.sin(t.runPhase * 6) * 5;
    const sliding = t.sliding > 0;
    ctx.save();
    ctx.translate(x, y);
    if (sliding) ctx.translate(0, 22);
    // Tail feathers, fanned.
    ctx.fillStyle = PALETTE.turkeyTail[0];
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.translate(10, 18);
      ctx.rotate(i * 0.42 - 0.5);
      ctx.beginPath();
      ctx.ellipse(-16, 0, 20, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = PALETTE.turkeyTail[1];
    ctx.beginPath();
    ctx.ellipse(8, 16, 16, 9, -0.3, 0, Math.PI * 2);
    ctx.fill();
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(32, 30, 30, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing, flapping with the run.
    ctx.fillStyle = PALETTE.turkeyWing;
    ctx.beginPath();
    ctx.ellipse(28, 28 + run * 0.4, 18, 11, -0.4 + run * 0.02, 0, Math.PI * 2);
    ctx.fill();
    // Legs, alternating.
    ctx.strokeStyle = '#e8a34a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(26, 48);
    ctx.lineTo(24 + run, 58);
    ctx.moveTo(40, 48);
    ctx.lineTo(42 - run, 58);
    ctx.stroke();
    // Head and beak.
    ctx.fillStyle = PALETTE.turkeyHead;
    ctx.beginPath();
    ctx.arc(56, 10, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyBeak;
    ctx.beginPath();
    ctx.moveTo(66, 8);
    ctx.lineTo(78, 12);
    ctx.lineTo(66, 16);
    ctx.fill();
    // Wattle and eye.
    ctx.fillStyle = PALETTE.turkeyWattle;
    ctx.beginPath();
    ctx.ellipse(62, 20, 4, 7, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(59, 7, 2.5, 0, Math.PI * 2);
    ctx.fill();
    if (blink) {
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.beginPath();
      ctx.ellipse(32, 30, 30, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawFarmer(gap, yell, elapsed) {
    const x = 250 - gap - 76;
    const y = FIELD.groundY - 108;
    const bob = Math.sin(elapsed * 10) * 3;
    ctx.save();
    ctx.translate(x, y + bob);
    // Legs, mid-stride.
    ctx.strokeStyle = PALETTE.farmerPants;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(28, 70);
    ctx.lineTo(18, 104);
    ctx.moveTo(48, 70);
    ctx.lineTo(60, 104);
    ctx.stroke();
    // Body and shirt.
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.beginPath();
    ctx.roundRect(14, 34, 52, 44, 10);
    ctx.fill();
    // Overalls straps.
    ctx.fillStyle = PALETTE.farmerPants;
    ctx.fillRect(22, 34, 8, 26);
    ctx.fillRect(48, 34, 8, 26);
    // Reaching arms.
    ctx.strokeStyle = PALETTE.farmerSkin;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(62, 44);
    ctx.lineTo(86, 34 + Math.sin(elapsed * 8) * 4);
    ctx.moveTo(62, 58);
    ctx.lineTo(84, 56);
    ctx.stroke();
    // Head, hat and beard.
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(40, 20, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8e0d0';
    ctx.beginPath();
    ctx.ellipse(40, 30, 12, 7, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(40, 8, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(26, -8, 28, 14);
    // Yell: a shout bubble when he is close.
    if (yell > 0) {
      ctx.fillStyle = '#fff3d6';
      ctx.strokeStyle = '#2a1608';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(66, -26, 92, 30, 8);
      ctx.fill();
      ctx.stroke();
      text('COME BACK!', 112, -6, 15, '#b3271e', 'center', 800);
    }
    ctx.restore();
  }

  function drawObstacle(o, elapsed) {
    if (o.kind === KIND_FENCE) {
      ctx.fillStyle = PALETTE.fence;
      ctx.fillRect(o.x, o.y, 6, o.height);
      ctx.fillRect(o.x + o.width - 6, o.y, 6, o.height);
      ctx.fillRect(o.x - 4, o.y + 12, o.width + 8, 8);
      ctx.fillRect(o.x - 4, o.y + 38, o.width + 8, 8);
    } else if (o.kind === KIND_HAY) {
      ctx.fillStyle = PALETTE.hay;
      ctx.beginPath();
      ctx.ellipse(o.x + o.width / 2, o.y + o.height / 2, o.width / 2, o.height / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.hayDark;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(o.x + o.width / 2, o.y + o.height / 2, o.width / 2 - 10, o.height / 2 - 10, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(o.x + 10, o.y + 14);
      ctx.lineTo(o.x + o.width - 12, o.y + o.height - 12);
      ctx.moveTo(o.x + o.width - 12, o.y + 14);
      ctx.lineTo(o.x + 10, o.y + o.height - 12);
      ctx.stroke();
    } else if (o.kind === KIND_KNIFE) {
      ctx.save();
      ctx.translate(o.x + o.width / 2, o.y + o.height / 2);
      ctx.rotate(0.35);
      ctx.fillStyle = PALETTE.knifeBlade;
      ctx.beginPath();
      ctx.moveTo(-6, -34);
      ctx.lineTo(6, -34);
      ctx.lineTo(10, 6);
      ctx.lineTo(0, 14);
      ctx.lineTo(-10, 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.knifeHandle;
      ctx.fillRect(-7, 12, 14, 22);
      ctx.restore();
    } else if (o.kind === KIND_OVEN) {
      // A kitchen oven, its fire roaring.
      ctx.fillStyle = PALETTE.ovenBody;
      ctx.beginPath();
      ctx.roundRect(o.x, o.y, o.width, o.height, 10);
      ctx.fill();
      ctx.fillStyle = '#2a2e38';
      ctx.beginPath();
      ctx.roundRect(o.x + 14, o.y + 18, o.width - 28, 54, 6);
      ctx.fill();
      const flick = Math.sin(elapsed * 14) * 6;
      ctx.fillStyle = PALETTE.ovenFire;
      ctx.beginPath();
      ctx.moveTo(o.x + 24, o.y + 66);
      ctx.quadraticCurveTo(o.x + 40, o.y + 30 + flick, o.x + 58, o.y + 66);
      ctx.quadraticCurveTo(o.x + 76, o.y + 34 - flick, o.x + 94, o.y + 66);
      ctx.quadraticCurveTo(o.x + 112, o.y + 30 + flick, o.x + 126, o.y + 66);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.ovenFireHot;
      ctx.beginPath();
      ctx.ellipse(o.x + o.width / 2, o.y + 60, 26, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c8ccd4';
      ctx.fillRect(o.x + 14, o.y + 84, o.width - 28, 8);
      ctx.fillStyle = '#8a8f9a';
      ctx.beginPath();
      ctx.arc(o.x + o.width / 2, o.y + 112, 9, 0, Math.PI * 2);
      ctx.fill();
      text('OVEN', o.x + o.width / 2, o.y + 12, 13, '#ffb03a', 'center', 800);
    }
  }

  function drawPickup(p) {
    const bobY = p.y + Math.sin(p.bob) * 5;
    if (p.kind === KIND_CORN) {
      ctx.fillStyle = PALETTE.cornHusk;
      ctx.beginPath();
      ctx.ellipse(p.x + 6, bobY + p.size - 6, 12, 7, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.corn;
      ctx.beginPath();
      ctx.ellipse(p.x + p.size / 2, bobY + p.size / 2 - 2, 11, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c98f1a';
      ctx.lineWidth = 1.5;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(p.x + p.size / 2 + i * 6, bobY + 6);
        ctx.lineTo(p.x + p.size / 2 + i * 6, bobY + p.size - 8);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = '#c97a2e';
      ctx.beginPath();
      ctx.moveTo(p.x, bobY + p.size);
      ctx.lineTo(p.x + p.size, bobY + p.size);
      ctx.lineTo(p.x + p.size / 2, bobY + 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.pie;
      ctx.beginPath();
      ctx.moveTo(p.x + 4, bobY + p.size - 4);
      ctx.lineTo(p.x + p.size - 4, bobY + p.size - 4);
      ctx.lineTo(p.x + p.size / 2, bobY + 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#d33a2c';
      ctx.beginPath();
      ctx.arc(p.x + p.size / 2, bobY + p.size - 12, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(state, best, muted) {
    ctx.fillStyle = 'rgba(20, 10, 4, 0.55)';
    ctx.beginPath();
    ctx.roundRect(14, 12, 420, 54, 12);
    ctx.fill();
    text(scoreLabel(Math.floor(state.score)), 30, 50, 28, PALETTE.hudText, 'left', 800);
    text(distLabel(Math.floor(state.distance)) + ' m', 210, 50, 28, PALETTE.hudText, 'left', 800);
    text(bestLabel(best), 1080, 50, 22, PALETTE.hudText, 'right', 700);
    for (let i = 0; i < LIVES; i++) heart(452 + i * 30, 24, i < state.lives);
    text(STAGES[state.stage].name, FIELD.width / 2, 50, 24, PALETTE.hudText, 'center', 800);
    if (muted) text('MUTED (M)', 1266, 96, 16, PALETTE.hudText, 'right', 600);
    // Escape progress bar.
    const prog = Math.min(1, state.distance / 1500);
    ctx.fillStyle = 'rgba(20, 10, 4, 0.55)';
    ctx.beginPath();
    ctx.roundRect(FIELD.width / 2 - 160, 66, 320, 12, 6);
    ctx.fill();
    ctx.fillStyle = '#7fae3f';
    ctx.beginPath();
    ctx.roundRect(FIELD.width / 2 - 160, 66, 320 * prog, 12, 6);
    ctx.fill();
    text('FREEDOM', FIELD.width / 2 + 172, 78, 13, PALETTE.hudText, 'left', 700);
  }

  function drawTitle(state, best) {
    drawSky(0, state.elapsed);
    drawGround(0);
    // A big turkey on the title, standing on the grass.
    const t = { x: 580, y: FIELD.groundY - 58, width: 64, height: 58, runPhase: state.elapsed, sliding: 0 };
    const cx = t.x + 32;
    const cy = t.y + 29;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(2.1, 2.1);
    ctx.translate(-cx, -cy);
    drawTurkey(t, false);
    ctx.restore();
    panel(320, 96, PANEL.width, 300, 'TURKEY RUN');
    text('The Great Thanksgiving Escape', 640, 190, 24, '#f2a541', 'center', 700);
    text('The farmer is coming. The oven is hot.', 640, 232, 20, PALETTE.hudText, 'center', 600);
    text('Run 1500 m to freedom. Jump the fences,', 640, 264, 20, PALETTE.hudText, 'center', 600);
    text('dodge the knives, and do not get caught.', 640, 296, 20, PALETTE.hudText, 'center', 600);
    text('SPACE / W / ↑  jump      S / ↓  slide      SHIFT  dash', 640, 340, 19, '#ffd23f', 'center', 700);
    text('Press SPACE or tap to run', 640, 380, 22, PALETTE.hudText, 'center', 800);
    if (best > 0) text(bestLabel(best) + ' m', 640, 452, 20, PALETTE.hudText, 'center', 700);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(10, 6, 2, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(320, 240, PANEL.width, 190, 'PAUSED');
    text('Take a breath. The farmer waits.', 640, 330, 20, PALETTE.hudText, 'center', 600);
    text('Press P or SPACE to keep running', 640, 372, 20, PALETTE.hudText, 'center', 700);
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(30, 8, 4, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(320, 150, PANEL.width, 330, 'CAUGHT!');
    text('The farmer got you. Thanksgiving dinner', 640, 244, 21, PALETTE.hudText, 'center', 600);
    text('is served... better luck next year.', 640, 276, 21, PALETTE.hudText, 'center', 600);
    text(finalLabel(Math.floor(state.score)), 640, 336, 30, '#ffd23f', 'center', 800);
    text(finalDistLabel(Math.floor(state.distance)) + ' m', 640, 376, 22, PALETTE.hudText, 'center', 700);
    if (state.newBest) text('NEW BEST!', 640, 410, 22, '#7fae3f', 'center', 800);
    else if (best > 0) text(bestLabel(best) + ' m', 640, 410, 20, PALETTE.hudText, 'center', 700);
    text('Press SPACE to run again', 640, 452, 20, PALETTE.hudText, 'center', 800);
  }

  function drawWin(state, best) {
    ctx.fillStyle = 'rgba(8, 24, 8, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(320, 150, PANEL.width, 330, 'ESCAPED!');
    text('1500 m and free! The turkey outran', 640, 244, 21, PALETTE.hudText, 'center', 600);
    text('the farmer, the knives and the oven.', 640, 276, 21, PALETTE.hudText, 'center', 600);
    text(finalLabel(Math.floor(state.score)), 640, 336, 30, '#ffd23f', 'center', 800);
    text(finalDistLabel(Math.floor(state.distance)) + ' m', 640, 376, 22, PALETTE.hudText, 'center', 700);
    if (state.newBest) text('NEW BEST!', 640, 410, 22, '#7fae3f', 'center', 800);
    text('Press SPACE to run again', 640, 452, 20, PALETTE.hudText, 'center', 800);
  }

  function draw(state, screen, best, muted) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
      return;
    }
    drawSky(state.stage, state.elapsed);
    drawGround(state.stage);
    for (const o of state.obstacles) if (o.active) drawObstacle(o, state.elapsed);
    for (const p of state.pickups) if (p.active) drawPickup(p);
    drawParticles(state);
    drawFarmer(state.farmer.gap, state.farmer.yell, state.elapsed);
    const blink = state.turkey.invulnerable > 0 && Math.floor(state.elapsed * 12) % 2 === 0;
    drawTurkey(state.turkey, blink);
    drawHud(state, best, muted);
    if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
    else if (screen === SCREEN_WIN) drawWin(state, best);
  }

  return { draw };
}
