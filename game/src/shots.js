// Screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, so the frame
// is what a real game looks like and the same seed always gives the same
// frame. The autopilot slides the paddle under the ball whenever the ball
// is falling; the end scene's pilot is lazy on purpose, so it loses all
// three lives and the frame is a real game over.

import { FIELD, PADDLE, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_STEPS = 5 * 60;
const PLAY_STEPS = 26 * 60;
const END_MAX_STEPS = 300 * 60;

/** Paddle target for the autopilot: under the falling ball, else centre. */
function autopilotTarget(state, lazy) {
  const ball = state.ball;
  if (ball.stuck) return FIELD.width / 2;
  if (ball.vy <= 0) return FIELD.width / 2;
  if (lazy) return state.paddleX + PADDLE.width / 2;
  // Aim slightly off-centre so the ball leaves the paddle at an angle
  // instead of bouncing straight up in one cleared column.
  return ball.x + ball.vx * 0.12 + 26;
}

/** Run the world forward; returns true once the game is over. */
function runFor(world, steps, lazy) {
  for (let i = 0; i < steps; i += 1) {
    const state = world.state;
    const target = autopilotTarget(state, lazy);
    if (state.ball.stuck) world.launch();
    const events = world.step(STEP, { dir: 0, targetX: target }, false);
    if (events & EVENT_OVER) return true;
  }
  return world.state.lives <= 0;
}

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_STEPS; i += 1) {
      world.step(STEP, { dir: 0, targetX: null }, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    runFor(world, PLAY_STEPS, false);
    const over = world.state.lives === 0;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  // End: play well for a while so the final score means something, then
  // stop chasing the ball and lose the remaining lives.
  runFor(world, 20 * 60, false);
  runFor(world, END_MAX_STEPS, true);
  return { screen: SCREEN_OVER, best: world.state.score };
}
