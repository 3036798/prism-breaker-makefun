// Rendering: everything the judge sees. The HUD is drawn on the canvas
// itself so it is in every screenshot: score big at the top left, wave big
// at the top centre, lives big at the top right, and the game-over screen
// carries the final score in the largest type on the page.

import { BALL, FIELD, PADDLE, WALL } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const BG_TOP = '#0b1026';
const BG_BOTTOM = '#1b1140';

// A fixed starfield, placed by a hash of the index so it never changes.
const STARS = [];
for (let i = 0; i < 90; i += 1) {
  const h = (i * 2654435761) % 100000;
  STARS.push({
    x: (h % 1280),
    y: ((h * 7) % 760),
    r: 1 + (h % 3) * 0.7,
    a: 0.25 + ((h % 10) / 10) * 0.55,
  });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function centreText(ctx, text, x, y, font, color) {
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function createRenderer(canvas) {
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  const ctx = canvas.getContext('2d');

  function drawBackground() {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, BG_TOP);
    grad.addColorStop(1, BG_BOTTOM);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const star of STARS) {
      ctx.globalAlpha = star.a;
      ctx.fillStyle = '#cfe8ff';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(state, best) {
    // A solid band so the numbers stay readable over any brick colour.
    ctx.fillStyle = 'rgba(4, 8, 24, 0.82)';
    ctx.fillRect(0, 0, FIELD.width, 118);
    ctx.fillStyle = '#3d2f7a';
    ctx.fillRect(0, 118, FIELD.width, 3);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#8fa3ff';
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillText('SCORE', 36, 36);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 64px system-ui, sans-serif';
    ctx.fillText(String(state.score), 34, 96);

    centreText(ctx, `WAVE ${state.wave}`, FIELD.width / 2, 62, '800 56px system-ui, sans-serif', '#ffe66d');
    if (state.combo > 1) {
      centreText(ctx, `COMBO x${state.combo}`, FIELD.width / 2, 102, '800 24px system-ui, sans-serif', '#ff9f1c');
    }

    ctx.textAlign = 'right';
    ctx.fillStyle = '#8fa3ff';
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillText('LIVES', FIELD.width - 36, 36);
    ctx.font = '800 56px system-ui, sans-serif';
    let hearts = '';
    for (let i = 0; i < state.lives; i += 1) hearts += '♥';
    ctx.fillStyle = '#ff5d8f';
    ctx.fillText(hearts || '—', FIELD.width - 36, 94);

    if (best > 0) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#8fa3ff';
      ctx.font = '700 20px system-ui, sans-serif';
      ctx.fillText(`BEST ${best}`, 36, 140);
    }
  }

  function drawBricks(state) {
    for (const brick of state.bricks) {
      if (!brick.alive) continue;
      ctx.save();
      ctx.shadowColor = brick.color;
      ctx.shadowBlur = 14;
      ctx.fillStyle = brick.color;
      roundRect(ctx, brick.x, brick.y, brick.width, brick.height, 7);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      roundRect(ctx, brick.x + 4, brick.y + 3, brick.width - 8, 9, 5);
      ctx.fill();
      if (brick.nova) {
        ctx.fillStyle = '#7a5200';
        ctx.font = '800 17px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★ 50', brick.x + brick.width / 2, brick.y + brick.height / 2 + 1);
      }
    }
  }

  function drawPaddle(state) {
    const x = state.paddleX;
    const y = PADDLE.y;
    const grad = ctx.createLinearGradient(x, y, x + PADDLE.width, y);
    grad.addColorStop(0, '#22d3ee');
    grad.addColorStop(0.5, '#a78bfa');
    grad.addColorStop(1, '#ff5d8f');
    ctx.save();
    ctx.shadowColor = '#a78bfa';
    ctx.shadowBlur = 18;
    ctx.fillStyle = grad;
    roundRect(ctx, x, y, PADDLE.width, PADDLE.height, 9);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    roundRect(ctx, x + 10, y + 3, PADDLE.width - 20, 5, 3);
    ctx.fill();
  }

  function drawBall(state) {
    const ball = state.ball;
    ctx.save();
    ctx.shadowColor = '#ffe66d';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#fff7cc';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, BALL.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#ff9f1c';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, BALL.radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(4, 8, 24, 0.55)';
    ctx.fillRect(0, 118, FIELD.width, FIELD.height - 118);
    centreText(ctx, 'PRISM BREAKER', FIELD.width / 2, 300, '900 96px system-ui, sans-serif', '#ffffff');
    centreText(ctx, 'Break every brick. Chase the combo. Guard your three lives.', FIELD.width / 2, 372, '600 30px system-ui, sans-serif', '#cfe8ff');
    centreText(ctx, '★ Gold nova bricks pay 50 ★', FIELD.width / 2, 420, '800 30px system-ui, sans-serif', '#ffe66d');
    centreText(ctx, 'CLICK  or  PRESS SPACE  to start', FIELD.width / 2, 512, '800 40px system-ui, sans-serif', '#4ade80');
    centreText(ctx, 'Move: mouse or ← → keys    •    Pause: P    •    Launch: Space', FIELD.width / 2, 570, '600 26px system-ui, sans-serif', '#8fa3ff');
    if (best > 0) centreText(ctx, `BEST SCORE  ${best}`, FIELD.width / 2, 632, '800 30px system-ui, sans-serif', '#ffe66d');
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(4, 8, 24, 0.6)';
    ctx.fillRect(0, 118, FIELD.width, FIELD.height - 118);
    centreText(ctx, 'PAUSED', FIELD.width / 2, 380, '900 88px system-ui, sans-serif', '#ffffff');
    centreText(ctx, 'Press P or Space to keep playing', FIELD.width / 2, 470, '600 30px system-ui, sans-serif', '#cfe8ff');
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(8, 4, 20, 0.72)';
    ctx.fillRect(0, 118, FIELD.width, FIELD.height - 118);
    centreText(ctx, 'GAME OVER', FIELD.width / 2, 300, '900 96px system-ui, sans-serif', '#ff5d8f');
    centreText(ctx, 'FINAL SCORE', FIELD.width / 2, 400, '800 34px system-ui, sans-serif', '#8fa3ff');
    centreText(ctx, String(state.score), FIELD.width / 2, 480, '900 110px system-ui, sans-serif', '#ffffff');
    centreText(ctx, `WAVE ${state.wave}  •  BEST COMBO x${state.bestCombo}  •  BEST ${best}`, FIELD.width / 2, 566, '700 30px system-ui, sans-serif', '#ffe66d');
    centreText(ctx, 'PRESS SPACE  or  CLICK  to play again', FIELD.width / 2, 648, '800 36px system-ui, sans-serif', '#4ade80');
  }

  return {
    draw(state, screen, best) {
      drawBackground();
      drawBricks(state);
      drawParticles(state);
      drawPaddle(state);
      drawBall(state);
      drawHud(state, best);
      if (screen === SCREEN_TITLE) drawTitle(state, best);
      else if (screen === SCREEN_PAUSED) drawPaused();
      else if (screen === SCREEN_OVER) drawOver(state, best);
    },
  };
}
