// The world: paddle, ball, brick wall, waves, scoring and lives. It knows
// nothing about the screen or the keyboard; the loop feeds it a control
// ({ dir, targetX }) and a fixed step, and it answers with events.
//
// Scoring, the risk-reward heart of the game: every brick pays its value
// times the combo. The combo climbs by one with each brick the ball breaks
// without touching the paddle, up to x5 — so a long rally pays far more
// than safe, short ones. Nova bricks (gold) pay 50, plain bricks 10.
// Losing the ball resets the combo to x1. Clearing a wave pays a bonus
// that grows with the wave, then the next wave comes faster, with more
// rows and more nova bricks.

import {
  BALL,
  COMBO_MAX,
  FIELD,
  LIVES,
  PADDLE,
  ROW_COLORS,
  SCORE_NOVA,
  SCORE_NORMAL,
  STEP,
  WALL,
  WAVE_BONUS,
  WAVE_BONUS_PER_WAVE,
  NOVA_COLOR,
} from './config.js';

export const EVENT_BRICK = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_WAVE = 8;

export function createWorld(random) {
  const state = {
    paddleX: (FIELD.width - PADDLE.width) / 2,
    ball: { x: FIELD.width / 2, y: PADDLE.y - BALL.radius - 2, vx: 0, vy: 0, stuck: true },
    bricks: [],
    particles: [],
    score: 0,
    lives: LIVES,
    wave: 1,
    combo: 1,
    bestCombo: 1,
    broken: 0,
    time: 0,
  };

  /** Deal a fresh wall for `wave`: rows grow with the wave, nova bricks too. */
  function buildWall(wave) {
    const rows = Math.min(4 + Math.floor((wave - 1) / 2), 6);
    const bricks = [];
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < WALL.cols; col += 1) {
        const nova = random.next() < 0.10 + wave * 0.012;
        bricks.push({
          x: WALL.left + col * (WALL.brickWidth + WALL.gapX),
          y: WALL.top + row * (WALL.brickHeight + WALL.gapY),
          width: WALL.brickWidth,
          height: WALL.brickHeight,
          color: nova ? NOVA_COLOR : ROW_COLORS[row % ROW_COLORS.length],
          nova,
          alive: true,
        });
      }
    }
    return bricks;
  }

  function parkBall() {
    const ball = state.ball;
    ball.stuck = true;
    ball.x = state.paddleX + PADDLE.width / 2;
    ball.y = PADDLE.y - BALL.radius - 2;
    ball.vx = 0;
    ball.vy = 0;
  }

  function ballSpeed() {
    return Math.min(
      BALL.baseSpeed + (state.wave - 1) * BALL.speedPerWave + state.broken * BALL.speedPerBrick,
      BALL.maxSpeed,
    );
  }

  function launch() {
    const ball = state.ball;
    if (!ball.stuck) return;
    ball.stuck = false;
    const speed = ballSpeed();
    const tilt = (random.next() - 0.5) * 0.7;
    ball.vx = Math.sin(tilt) * speed;
    ball.vy = -Math.cos(tilt) * speed;
  }

  function burst(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      const angle = random.next() * Math.PI * 2;
      const speed = 60 + random.next() * 220;
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        life: 0.45 + random.next() * 0.35,
        max: 0.8,
        color,
        size: 3 + random.next() * 5,
      });
    }
    if (state.particles.length > 220) state.particles.splice(0, state.particles.length - 220);
  }

  function breakBrick(brick) {
    brick.alive = false;
    state.broken += 1;
    const value = (brick.nova ? SCORE_NOVA : SCORE_NORMAL) * state.combo;
    state.score += value;
    if (state.combo > state.bestCombo) state.bestCombo = state.combo;
    state.combo = Math.min(state.combo + 1, COMBO_MAX);
    burst(brick.x + brick.width / 2, brick.y + brick.height / 2, brick.color, brick.nova ? 14 : 8);
    const speed = ballSpeed();
    const mag = Math.hypot(state.ball.vx, state.ball.vy) || 1;
    state.ball.vx = (state.ball.vx / mag) * speed;
    state.ball.vy = (state.ball.vy / mag) * speed;
  }

  function stepBall(dt) {
    const ball = state.ball;
    if (ball.stuck) {
      ball.x = state.paddleX + PADDLE.width / 2;
      ball.y = PADDLE.y - BALL.radius - 2;
      return 0;
    }
    const px = ball.x;
    const py = ball.y;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    if (ball.x - BALL.radius < 0) {
      ball.x = BALL.radius;
      ball.vx = Math.abs(ball.vx);
    } else if (ball.x + BALL.radius > FIELD.width) {
      ball.x = FIELD.width - BALL.radius;
      ball.vx = -Math.abs(ball.vx);
    }
    if (ball.y - BALL.radius < 0) {
      ball.y = BALL.radius;
      ball.vy = Math.abs(ball.vy);
    }

    // Paddle: the bounce angle follows where the ball lands on the bar.
    if (
      ball.vy > 0 &&
      ball.y + BALL.radius >= PADDLE.y &&
      ball.y + BALL.radius <= PADDLE.y + PADDLE.height + 14 &&
      ball.x >= state.paddleX - BALL.radius &&
      ball.x <= state.paddleX + PADDLE.width + BALL.radius
    ) {
      const offset = (ball.x - (state.paddleX + PADDLE.width / 2)) / (PADDLE.width / 2);
      // A dead-centre hit would send the ball straight up forever, bouncing
      // in the same cleared column; keep a minimum tilt so every return
      // sends the ball somewhere new.
      let tilt = Math.max(-1, Math.min(1, offset)) * PADDLE.maxTilt;
      if (Math.abs(tilt) < 0.18) {
        tilt = 0.18 * (offset !== 0 ? Math.sign(offset) : ball.x >= FIELD.width / 2 ? 1 : -1);
      }
      const speed = Math.hypot(ball.vx, ball.vy);
      ball.vx = Math.sin(tilt) * speed;
      ball.vy = -Math.cos(tilt) * speed;
      ball.y = PADDLE.y - BALL.radius - 1;
      state.combo = 1;
      return 0;
    }

    // Bricks: closest-point circle test; the side the ball came from
    // decides which velocity component flips.
    for (let i = 0; i < state.bricks.length; i += 1) {
      const brick = state.bricks[i];
      if (!brick.alive) continue;
      const cx = Math.max(brick.x, Math.min(ball.x, brick.x + brick.width));
      const cy = Math.max(brick.y, Math.min(ball.y, brick.y + brick.height));
      const dx = ball.x - cx;
      const dy = ball.y - cy;
      if (dx * dx + dy * dy > BALL.radius * BALL.radius) continue;
      const cameFromTop = py + BALL.radius <= brick.y + 2;
      const cameFromBottom = py - BALL.radius >= brick.y + brick.height - 2;
      if (cameFromTop || cameFromBottom) ball.vy = -ball.vy;
      else ball.vx = -ball.vx;
      breakBrick(brick);
      return EVENT_BRICK;
    }

    if (ball.y - BALL.radius > FIELD.height) {
      state.lives -= 1;
      state.combo = 1;
      if (state.lives <= 0) return EVENT_OVER;
      parkBall();
      return EVENT_HIT;
    }
    return 0;
  }

  function reset() {
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.combo = 1;
    state.bestCombo = 1;
    state.broken = 0;
    state.particles = [];
    state.paddleX = (FIELD.width - PADDLE.width) / 2;
    state.bricks = buildWall(1);
    parkBall();
  }

  reset();

  return {
    state,
    reset,
    launch,
    ballSpeed,
    /** Advance one fixed step. `control` is { dir, targetX }; `attract`
     *  true runs the title-screen drift instead of playing. */
    step(dt, control, attract) {
      state.time += dt;
      if (attract) {
        state.paddleX =
          FIELD.width / 2 - PADDLE.width / 2 + Math.sin(state.time * 0.45) * 260;
        state.ball.x = state.paddleX + PADDLE.width / 2;
        state.ball.y = PADDLE.y - BALL.radius - 2;
        return 0;
      }
      if (control.targetX !== null && control.targetX !== undefined) {
        const centre = state.paddleX + PADDLE.width / 2;
        const diff = control.targetX - centre;
        const move = Math.max(-PADDLE.speed * dt, Math.min(PADDLE.speed * dt, diff));
        state.paddleX += move;
      } else {
        state.paddleX += control.dir * PADDLE.speed * dt;
      }
      state.paddleX = Math.max(0, Math.min(FIELD.width - PADDLE.width, state.paddleX));

      for (let i = state.particles.length - 1; i >= 0; i -= 1) {
        const p = state.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 320 * dt;
        p.life -= dt;
        if (p.life <= 0) state.particles.splice(i, 1);
      }

      let events = stepBall(dt);
      if (events & EVENT_OVER) return events;
      if (state.bricks.every((b) => !b.alive)) {
        state.score += WAVE_BONUS + WAVE_BONUS_PER_WAVE * state.wave;
        state.wave += 1;
        state.bricks = buildWall(state.wave);
        parkBall();
        events |= EVENT_WAVE;
      }
      return events;
    },
  };
}

// Re-exported so other modules can use the step constant without importing
// config twice.
export { STEP };
