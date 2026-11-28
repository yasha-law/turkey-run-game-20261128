// hud.js — the in-play overlay: lives, score, the 1200 m progress bar with
// its stage ticks and Freedom Gate flag, the current stage name, the mute
// indicator, and the big stage-change banner.

import { VIEW_W, GOAL_METERS, STAGES, CREAM, LEAF_GOLD, INK } from './config.js';
import { drawHeart, drawCorn } from './sprites.js';

const BAR_X = 252;
const BAR_W = 456;
const BAR_Y = 18;
const BAR_H = 13;

export function drawHUD(ctx, view) {
  const { lives, score, corn, meters, stage, muted, banner, bannerT } = view;

  // Panel shadow strip so the HUD reads over bright skies.
  ctx.fillStyle = 'rgba(43,20,4,0.45)';
  ctx.fillRect(0, 0, VIEW_W, 52);

  // Lives.
  for (let i = 0; i < 3; i++) {
    drawHeart(ctx, 34 + i * 32, 27, i < lives, 1.05);
  }

  // Score + corn tally.
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 19px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE ${score}`, 128, 34);
  drawCorn(ctx, 252 + BAR_W + 26, 30, 0);
  ctx.fillText(`${corn}`, 252 + BAR_W + 40, 34);

  // Progress bar to the Freedom Gate.
  ctx.fillStyle = 'rgba(20,10,0,0.6)';
  roundRect(ctx, BAR_X - 3, BAR_Y - 3, BAR_W + 6, BAR_H + 6, 7);
  ctx.fill();
  const frac = Math.min(1, meters / GOAL_METERS);
  // Stage segments in three autumn shades.
  const stageColors = ['#e8762c', '#a52a1d', '#7a4fd0'];
  STAGES.forEach((s, i) => {
    const x0 = BAR_X + (s.from / GOAL_METERS) * BAR_W;
    const x1 = BAR_X + (s.to / GOAL_METERS) * BAR_W;
    ctx.fillStyle = stageColors[i];
    ctx.fillRect(x0, BAR_Y, x1 - x0, BAR_H);
  });
  // Unrun portion dimmed.
  ctx.fillStyle = 'rgba(15,8,0,0.62)';
  ctx.fillRect(BAR_X + frac * BAR_W, BAR_Y, BAR_W * (1 - frac), BAR_H);
  // Stage ticks.
  ctx.fillStyle = CREAM;
  for (const s of STAGES.slice(1)) {
    ctx.fillRect(BAR_X + (s.from / GOAL_METERS) * BAR_W - 1, BAR_Y - 2, 2, BAR_H + 4);
  }
  // Turkey marker + gate flag.
  ctx.fillStyle = LEAF_GOLD;
  ctx.beginPath();
  const mx = BAR_X + frac * BAR_W;
  ctx.moveTo(mx, BAR_Y + BAR_H + 4);
  ctx.lineTo(mx - 5, BAR_Y + BAR_H + 11);
  ctx.lineTo(mx + 5, BAR_Y + BAR_H + 11);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = CREAM;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(BAR_X + BAR_W, BAR_Y - 6);
  ctx.lineTo(BAR_X + BAR_W, BAR_Y + BAR_H);
  ctx.stroke();
  ctx.fillStyle = '#7ac74f';
  ctx.beginPath();
  ctx.moveTo(BAR_X + BAR_W, BAR_Y - 6);
  ctx.lineTo(BAR_X + BAR_W + 11, BAR_Y - 2.5);
  ctx.lineTo(BAR_X + BAR_W, BAR_Y + 1);
  ctx.closePath();
  ctx.fill();

  // Distance readout under the bar.
  ctx.fillStyle = CREAM;
  ctx.font = '13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.floor(meters)} m / ${GOAL_METERS} m`, BAR_X + BAR_W / 2, BAR_Y + BAR_H + 24);

  // Stage name, top right area under the strip.
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = LEAF_GOLD;
  ctx.fillText(stage.name.toUpperCase(), VIEW_W - 52, 34);

  // Mute indicator.
  drawSpeaker(ctx, VIEW_W - 30, 26, muted);

  // Stage-change banner.
  if (banner && bannerT > 0) {
    const alpha = Math.min(1, bannerT / 0.4, (2.2 - bannerT) / 0.5);
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.fillStyle = 'rgba(43,20,4,0.72)';
    roundRect(ctx, VIEW_W / 2 - 240, 118, 480, 74, 12);
    ctx.fill();
    ctx.fillStyle = LEAF_GOLD;
    ctx.font = 'bold 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(banner, VIEW_W / 2, 166);
    ctx.restore();
  }

  // Low-lives heartbeat vignette.
  if (lives === 1) {
    ctx.fillStyle = 'rgba(190,20,10,0.10)';
    ctx.fillRect(0, 0, VIEW_W, 540);
  }
}

function drawSpeaker(ctx, x, y, muted) {
  ctx.fillStyle = CREAM;
  ctx.beginPath();
  ctx.moveTo(x - 9, y - 3);
  ctx.lineTo(x - 4, y - 3);
  ctx.lineTo(x + 2, y - 8);
  ctx.lineTo(x + 2, y + 8);
  ctx.lineTo(x - 4, y + 3);
  ctx.lineTo(x - 9, y + 3);
  ctx.closePath();
  ctx.fill();
  if (muted) {
    ctx.strokeStyle = '#e23b30';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x + 5, y - 6);
    ctx.lineTo(x + 13, y + 6);
    ctx.moveTo(x + 13, y - 6);
    ctx.lineTo(x + 5, y + 6);
    ctx.stroke();
  } else {
    ctx.strokeStyle = CREAM;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(x + 4, y, 6, -0.9, 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + 4, y, 10, -0.9, 0.9);
    ctx.stroke();
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

export { INK };
