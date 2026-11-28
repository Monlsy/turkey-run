// The screenshot scenes behind ?shot=title|play|kitchen|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered by
// a simple autopilot (jump when an obstacle is close and the turkey is grounded,
// slide when a knife is overhead), so the frame is what a real run looks like
// and the same seed always gives the same frame. The end scene's pilot is
// clumsy on purpose, so the farmer catches it, as a hurried player is caught.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER, KIND_KNIFE, KIND_OVEN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const TITLE_SECONDS = 2;
const PLAY_SECONDS = 14;
const END_LIMIT_SECONDS = 600;

/** How far ahead, in seconds, the pilot looks for trouble. */
const HORIZON_PLAY = 0.75;
const HORIZON_END = 0.16;

/** Seconds until the turkey, running on, reaches the obstacle. */
function timeToReach(state, o) {
  const gap = o.x - (state.turkey.x + state.turkey.width);
  if (gap <= 0) return 0;
  return gap / state.speed;
}

/** The autopilot's control for this step: jump, slide, or run on. */
function autopilot(state, horizon) {
  const t = state.turkey;
  let jump = false;
  let slide = false;
  let dash = false;
  for (const o of state.obstacles) {
    if (!o.active) continue;
    const tt = timeToReach(state, o);
    if (tt > horizon) continue;
    if (o.kind === KIND_KNIFE && o.y < t.y) {
      // A knife dropping onto the turkey: slide out from under it.
      slide = true;
    } else if (o.kind === KIND_OVEN || o.y + o.height >= FIELD.groundY - 4) {
      if (t.grounded) jump = true;
    }
  }
  // Dash when the farmer is breathing down the turkey's neck.
  if (state.farmer.gap < 110 && t.grounded) dash = true;
  return { jump, slide, dash };
}

function playFor(world, seconds, horizon) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) {
    const ctrl = autopilot(world.state, horizon);
    const events = world.step(ctrl, STEP);
    if (events & EVENT_OVER) return true;
  }
  return false;
}

/**
 * Stage the named scene on a fresh world and return { screen, best } for the
 * renderer. `best` is a fixed number so the title and end frames are stable.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'title') {
    world.state.elapsed = TITLE_SECONDS;
    return { screen: SCREEN_TITLE, best: 1234 };
  }
  if (name === 'play') {
    playFor(world, PLAY_SECONDS, HORIZON_PLAY);
    return { screen: SCREEN_PLAY, best: 1234 };
  }
  if (name === 'kitchen') {
    // Start the run already in the kitchen so the frame shows the oven, the
    // falling knives and the darker kitchen sky.
    world.state.distance = 950;
    world.state.stage = 2;
    world.state.score = 950;
    playFor(world, 8, HORIZON_PLAY);
    return { screen: SCREEN_PLAY, best: 1234 };
  }
  // end: a player who never presses a key runs into the first fence and is caught.
  const caught = playFor(world, END_LIMIT_SECONDS, 0);
  if (world.state.escaped) return { screen: SCREEN_WIN, best: 1500 };
  if (caught || world.state.over) return { screen: SCREEN_OVER, best: 1234 };
  world.state.lives = 0;
  world.state.over = true;
  return { screen: SCREEN_OVER, best: 1234 };
}
