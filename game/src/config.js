// Prism Breaker: every number that tunes the game lives here, in one place.
// The field is a fixed logical size; the renderer scales it to the window.
export const FIELD = { width: 1280, height: 800 };
export const STEP = 1 / 60;
export const BEST_KEY = 'prism-breaker-best';

// The paddle (the "prism bar") the player slides along the bottom.
export const PADDLE = {
  width: 150,
  height: 18,
  y: 736,
  speed: 920,
  // How far the ball's bounce angle can tilt from straight up, in radians.
  maxTilt: 1.05,
};

// The ball (the "spark orb").
export const BALL = {
  radius: 11,
  baseSpeed: 430,
  // Each wave adds this much speed, and each brick broken adds a little.
  speedPerWave: 34,
  speedPerBrick: 1.5,
  maxSpeed: 880,
};

// Brick wall geometry: 10 columns, rows grow with the wave.
export const WALL = {
  cols: 10,
  left: 90,
  top: 150,
  brickWidth: 104,
  brickHeight: 30,
  gapX: 6,
  gapY: 10,
};

export const LIVES = 3;
export const SCORE_NORMAL = 10;
export const SCORE_NOVA = 50;
// Clearing a wave pays a bonus that grows with the wave number.
export const WAVE_BONUS = 100;
export const WAVE_BONUS_PER_WAVE = 25;
// Consecutive brick hits without the ball touching the paddle raise the
// multiplier, one step per hit, up to this cap. Risk: chasing a high
// multiplier means letting the ball fly instead of catching it.
export const COMBO_MAX = 5;

// Rainbow rows, top to bottom, as [normal, nova] colours.
export const ROW_COLORS = ['#ff5d8f', '#ff9f1c', '#ffd60a', '#4ade80', '#22d3ee', '#a78bfa'];
export const NOVA_COLOR = '#ffe66d';
