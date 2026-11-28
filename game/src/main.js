// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between five screens: title, play,
// paused, game over and escaped. A jump is edge-triggered (a fresh press while
// grounded), so holding space does not bounce the turkey forever.
// ?seed=N fixes the run. ?shot=title|play|kitchen|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_CORN, EVENT_DASH, EVENT_ESCAPED, EVENT_HIT, EVENT_OVER, EVENT_PIE, EVENT_STAGE, EVENT_STUMBLE } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const audio = createAudio();
let screen = SCREEN_TITLE;
let best = readBest();
let jumpArmed = true;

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
    // Storage can be off: the best then lasts this visit only.
  }
}

function announce(text) {
  status.textContent = text;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function startRun() {
  world.reset();
  screen = SCREEN_PLAY;
  jumpArmed = true;
  audio.unlock();
  announce('Run! Jump the fences, dodge the knives, outrun the farmer.');
}

function finishRun() {
  const dist = Math.floor(world.state.distance);
  if (dist > best) {
    best = dist;
    world.state.newBest = true;
    saveBest(best);
  }
}

function handleEvents(events) {
  if (events & EVENT_CORN) audio.corn();
  if (events & EVENT_PIE) audio.pie();
  if (events & EVENT_DASH) audio.dash();
  if (events & EVENT_STUMBLE) audio.stumble();
  if (events & EVENT_HIT) {
    audio.hit();
    audio.yell();
    announce(`Caught! ${world.state.lives} ${world.state.lives === 1 ? 'life' : 'lives'} left.`);
  }
  if (events & EVENT_STAGE) {
    announce(`Now entering ${['The Farmyard', 'The Barn', 'The Kitchen'][world.state.stage]}.`);
  }
  if (events & EVENT_OVER) {
    screen = SCREEN_OVER;
    audio.lose();
    finishRun();
    announce('Caught! The farmer got the turkey. Press Space to run again.');
  }
  if (events & EVENT_ESCAPED) {
    screen = SCREEN_WIN;
    audio.win();
    finishRun();
    announce('Escaped! The turkey is free. Press Space to run again.');
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(MAX_FRAME, (now - last) / 1000);
  last = now;
  const actions = input.takeActions();
  if (actions & ACTION_MUTE) {
    const muted = audio.toggleMute();
    announce(muted ? 'Sound off.' : 'Sound on.');
  }
  if (screen === SCREEN_TITLE) {
    if (actions & ACTION_CONFIRM) startRun();
  } else if (screen === SCREEN_PLAY) {
    if (actions & ACTION_PAUSE) {
      screen = SCREEN_PAUSED;
      announce('Paused. Press P or Space to keep running.');
    } else {
      // Jump only on a fresh press while grounded.
      const jumpHeld = input.jumpHeld();
      const jump = jumpHeld && jumpArmed;
      if (jumpHeld) jumpArmed = false;
      else jumpArmed = true;
      let acc = 0;
      let remaining = dt;
      while (remaining > 0) {
        const stepDt = Math.min(STEP, remaining);
        const events = world.step({ jump, slide: input.slideHeld(), dash: input.dashHeld() }, stepDt);
        handleEvents(events);
        if (screen !== SCREEN_PLAY) break;
        remaining -= stepDt;
        acc += stepDt;
        // Only the first sub-step takes the fresh jump press.
        if (acc > 0) jumpArmed = jumpHeld ? false : true;
      }
      // Re-arm the jump when the key is released.
      if (!jumpHeld) jumpArmed = true;
    }
  } else if (screen === SCREEN_PAUSED) {
    if (actions & (ACTION_PAUSE | ACTION_CONFIRM)) {
      screen = SCREEN_PLAY;
      announce('Running again.');
    }
  } else if (screen === SCREEN_OVER || screen === SCREEN_WIN) {
    if (actions & ACTION_CONFIRM) startRun();
  }
  renderer.draw(world.state, screen, best, audio.isMuted());
  requestAnimationFrame(frame);
}

if (shot !== null) {
  runShot(shot);
} else {
  announce('Turkey Run. Press Space to run from the farmer.');
  requestAnimationFrame(frame);
}
