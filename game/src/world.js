// The game's rules and state, with no drawing and no browser in it: the turkey,
// the farmer on its tail, the obstacles and pickups, the three stages, the
// distance and the score. step() advances one fixed step and returns what
// happened as bit flags, so the caller can react without the world knowing
// about screens or sound. Nothing here allocates after createWorld returns.
import {
  ESCAPE_AT, FARMER, FIELD, LIVES, OBSTACLE, PICKUP, POOL_OBSTACLES,
  POOL_PARTICLES, POOL_PICKUPS, RUN, SCORE, STAGES, TURKEY,
} from './config.js';

export const KIND_FENCE = 0;
export const KIND_HAY = 1;
export const KIND_KNIFE = 2;
export const KIND_OVEN = 3;
export const KIND_CORN = 4;
export const KIND_PIE = 5;

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_PIE = 4;
export const EVENT_OVER = 8;
export const EVENT_ESCAPED = 16;
export const EVENT_STAGE = 32;
export const EVENT_STUMBLE = 64;
export const EVENT_DASH = 128;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

/** The turkey's hitbox, smaller than its drawing when sliding. */
function turkeyBox(state) {
  const t = state.turkey;
  if (t.sliding > 0) return { x: t.x + 4, y: t.y + 26, width: t.width - 8, height: 30 };
  return { x: t.x + 8, y: t.y + 4, width: t.width - 16, height: t.height - 6 };
}

export function createWorld(random) {
  const turkey = {
    x: TURKEY.x, y: FIELD.groundY - TURKEY.height, vy: 0,
    width: TURKEY.width, height: TURKEY.height,
    grounded: true, sliding: 0, invulnerable: 0, stumble: 0, dash: 0, runPhase: 0,
  };
  const farmer = { gap: FARMER.startGap, caught: false, yell: 0 };
  const obstacles = [];
  for (let i = 0; i < POOL_OBSTACLES; i++) {
    obstacles.push({ active: false, kind: KIND_FENCE, x: 0, y: 0, width: 0, height: 0, vy: 0, passed: false });
  }
  const pickups = [];
  for (let i = 0; i < POOL_PICKUPS; i++) {
    pickups.push({ active: false, kind: KIND_CORN, x: 0, y: 0, size: 0, bob: 0 });
  }
  const particles = [];
  for (let i = 0; i < POOL_PARTICLES; i++) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 3, color: '#fff' });
  }
  const state = {
    turkey, farmer, obstacles, pickups, particles,
    score: 0, distance: 0, lives: LIVES, stage: 0,
    speed: RUN.base, elapsed: 0, spawnTimer: 1.2, pickupTimer: 0.8,
    over: false, escaped: false, newBest: false,
  };

  function stageAt(distance) {
    let s = 0;
    for (let i = 0; i < STAGES.length; i++) if (distance >= STAGES[i].at) s = i;
    return s;
  }

  function burst(x, y, color, count, spread) {
    let made = 0;
    for (const p of particles) {
      if (made >= count) break;
      if (p.active) continue;
      p.active = true;
      p.x = x; p.y = y;
      p.vx = (random() - 0.5) * spread;
      p.vy = -random() * spread * 0.7;
      p.life = p.max = 0.4 + random() * 0.35;
      p.size = 3 + random() * 4;
      p.color = color;
      made++;
    }
  }

  function freeObstacle() {
    for (const o of obstacles) if (!o.active) return o;
    return null;
  }
  function freePickup() {
    for (const p of pickups) if (!p.active) return p;
    return null;
  }

  function spawnObstacle() {
    const o = freeObstacle();
    if (o === null) return;
    const d = state.distance;
    const roll = random();
    // The kitchen brings the oven; knives start falling once the barn begins.
    if (d >= STAGES[2].at && roll < 0.22) {
      o.kind = KIND_OVEN;
      o.width = OBSTACLE.oven.width;
      o.height = OBSTACLE.oven.height;
      o.y = FIELD.groundY - o.height;
      o.vy = 0;
    } else if (d >= OBSTACLE.knivesFrom && roll < 0.45) {
      o.kind = KIND_KNIFE;
      o.width = OBSTACLE.knife.width;
      o.height = OBSTACLE.knife.height;
      o.x = FIELD.width + 40 + random() * 300;
      o.y = -o.height - random() * 120;
      o.vy = OBSTACLE.knifeFall + d * 0.08;
      o.active = true;
      o.passed = false;
      return;
    } else if (roll < 0.72) {
      o.kind = KIND_FENCE;
      o.width = OBSTACLE.fence.width;
      o.height = OBSTACLE.fence.height;
      o.y = FIELD.groundY - o.height;
      o.vy = 0;
    } else {
      o.kind = KIND_HAY;
      o.width = OBSTACLE.hay.width;
      o.height = OBSTACLE.hay.height;
      o.y = FIELD.groundY - o.height;
      o.vy = 0;
    }
    o.x = FIELD.width + 40;
    o.active = true;
    o.passed = false;
  }

  function spawnPickup() {
    const p = freePickup();
    if (p === null) return;
    p.kind = random() < 0.82 ? KIND_CORN : KIND_PIE;
    p.size = p.kind === KIND_CORN ? PICKUP.corn.size : PICKUP.pie.size;
    p.x = FIELD.width + 40;
    // Corn rides low enough to grab on the run, pie floats where a jump earns it.
    p.y = p.kind === KIND_CORN
      ? FIELD.groundY - PICKUP.height - random() * 60
      : FIELD.groundY - PICKUP.height - 120 - random() * 60;
    p.bob = random() * Math.PI * 2;
    p.active = true;
  }

  function reset() {
    turkey.x = TURKEY.x;
    turkey.y = FIELD.groundY - turkey.height;
    turkey.vy = 0;
    turkey.grounded = true;
    turkey.sliding = 0;
    turkey.invulnerable = 0;
    turkey.stumble = 0;
    turkey.dash = 0;
    farmer.gap = FARMER.startGap;
    farmer.caught = false;
    farmer.yell = 0;
    for (const o of obstacles) o.active = false;
    for (const p of pickups) p.active = false;
    for (const p of particles) p.active = false;
    state.score = 0;
    state.distance = 0;
    state.lives = LIVES;
    state.stage = 0;
    state.speed = RUN.base;
    state.elapsed = 0;
    state.spawnTimer = 1.1;
    state.pickupTimer = 0.7;
    state.over = false;
    state.escaped = false;
    state.newBest = false;
  }

  /**
   * One fixed step. `ctrl` is { jump, slide, dash } from the input, edge-triggered
   * for jump and dash by the caller. Returns a bitmask of EVENT_* flags.
   */
  function step(ctrl, dt) {
    if (state.over || state.escaped) return 0;
    let events = 0;
    state.elapsed += dt;

    // Speed grows with the stage; a dash is a short burst.
    const stage = stageAt(state.distance);
    if (stage !== state.stage) {
      state.stage = stage;
      events |= EVENT_STAGE;
    }
    let speed = RUN.base + state.stage * RUN.perStage;
    if (turkey.dash > 0) {
      turkey.dash -= dt;
      speed = RUN.dash;
    } else if (ctrl.dash && turkey.grounded) {
      turkey.dash = RUN.dashTime;
      events |= EVENT_DASH;
      burst(turkey.x + 10, turkey.y + turkey.height - 8, '#e8d8b0', 8, 260);
    }
    state.speed = speed;

    // Stumbling slows the turkey and lets the farmer close in.
    const stumbling = turkey.stumble > 0;
    if (stumbling) turkey.stumble -= dt;
    const runSpeed = stumbling ? speed * 0.45 : speed;
    state.distance += (runSpeed * dt) / 28;
    state.score += runSpeed * dt * SCORE.perMetre / 28;
    turkey.runPhase += runSpeed * dt * 0.055;

    // The farmer: he closes in while the turkey stumbles, falls back while it runs.
    // The gap never opens past 170, so he stays on screen, always in pursuit.
    if (stumbling) farmer.gap -= FARMER.chaseSpeed * dt;
    else farmer.gap += FARMER.fallBack * dt;
    if (farmer.gap > 170) farmer.gap = 170;
    if (farmer.gap < FARMER.catchGap && turkey.invulnerable <= 0) {
      // Caught: lose a life, the farmer is shoved back, brief mercy.
      state.lives -= 1;
      farmer.gap = FARMER.startGap;
      turkey.invulnerable = 1.6;
      farmer.yell = 0.9;
      events |= EVENT_HIT;
      burst(turkey.x + 30, turkey.y + 20, '#ff5a3c', 16, 420);
      if (state.lives <= 0) {
        state.over = true;
        events |= EVENT_OVER;
        return events;
      }
    }
    if (farmer.yell > 0) farmer.yell -= dt;
    if (turkey.invulnerable > 0) turkey.invulnerable -= dt;

    // Jump, slide and gravity.
    if (ctrl.jump && turkey.grounded && !stumbling) {
      turkey.vy = -TURKEY.jumpSpeed;
      turkey.grounded = false;
      events |= EVENT_STUMBLE; // reused as a "left the ground" tick for the sound
      burst(turkey.x + 30, FIELD.groundY, '#d9c9a8', 6, 180);
    }
    if (ctrl.slide && turkey.grounded) turkey.sliding = TURKEY.slideTime;
    else if (turkey.sliding > 0) turkey.sliding -= dt;
    turkey.vy += TURKEY.gravity * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y >= FIELD.groundY - turkey.height) {
      turkey.y = FIELD.groundY - turkey.height;
      turkey.vy = 0;
      turkey.grounded = true;
    } else {
      turkey.grounded = false;
    }

    // Spawn obstacles and pickups.
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnObstacle();
      const interval = Math.max(
        OBSTACLE.intervalMin,
        OBSTACLE.interval - state.distance * OBSTACLE.intervalPerMetre,
      );
      state.spawnTimer = interval * (0.75 + random() * 0.5);
    }
    state.pickupTimer -= dt;
    if (state.pickupTimer <= 0) {
      spawnPickup();
      state.pickupTimer = PICKUP.interval * (0.7 + random() * PICKUP.intervalJitter);
    }

    // Move the world left; falling knives drop; collect and collide.
    const box = turkeyBox(state);
    const scroll = runSpeed * dt;
    for (const o of obstacles) {
      if (!o.active) continue;
      o.x -= scroll;
      if (o.kind === KIND_KNIFE) o.y += o.vy * dt;
      if (o.x + o.width < -80 || o.y > FIELD.height + 80) {
        o.active = false;
        continue;
      }
      // A near miss on a knife or oven the turkey clears: small bonus, once.
      if (!o.passed && o.x + o.width < box.x) {
        o.passed = true;
        if (o.kind === KIND_KNIFE || o.kind === KIND_OVEN) state.score += SCORE.nearMiss;
      }
      if (turkey.invulnerable <= 0 && overlaps(box, o)) {
        o.active = false;
        turkey.stumble = TURKEY.stumbleTime;
        turkey.invulnerable = 1.1;
        events |= EVENT_STUMBLE;
        burst(box.x + box.width / 2, box.y + box.height / 2, '#ffb03a', 12, 320);
        // A stumble is not a life lost; the farmer does the catching.
      }
    }
    for (const p of pickups) {
      if (!p.active) continue;
      p.x -= scroll;
      p.bob += dt * 4;
      if (p.x + p.size < -40) {
        p.active = false;
        continue;
      }
      const pb = { x: p.x, y: p.y + Math.sin(p.bob) * 5, width: p.size, height: p.size };
      if (overlaps(box, pb)) {
        p.active = false;
        if (p.kind === KIND_CORN) {
          state.score += PICKUP.corn.points;
          events |= EVENT_CORN;
          burst(p.x + 15, p.y + 15, '#ffd23f', 8, 200);
        } else {
          state.score += PICKUP.pie.points;
          events |= EVENT_PIE;
          burst(p.x + 17, p.y + 17, '#e89a4a', 12, 260);
        }
      }
    }
    for (const p of particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 900 * dt;
    }

    // Escape: the turkey outruns the farm.
    if (state.distance >= ESCAPE_AT) {
      state.escaped = true;
      events |= EVENT_ESCAPED;
    }
    return events;
  }

  return { state, reset, step, burst, stageAt };
}
