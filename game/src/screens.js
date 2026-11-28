// screens.js — everything that is not gameplay: the title screen, the two
// end screens (caught / escaped) and the pause overlay, plus the shared
// wooden-button drawing. Buttons are plain rects; main.js owns the list
// per state and hit-tests clicks against them.

import { VIEW_W, VIEW_H, GROUND_Y, CREAM, LEAF_GOLD, PUMPKIN, RUST, INK } from './config.js';
import { drawBackdrop, drawTurkey, drawFarmer, drawPumpkin } from './sprites.js';
import { roundRect } from './hud.js';

export function makeButton(id, x, y, w, h, label) {
  return { id, x, y, w, h, label };
}

export function drawButton(ctx, button, hover) {
  ctx.save();
  ctx.fillStyle = hover ? '#a34d12' : '#7a2d0c';
  roundRect(ctx, button.x, button.y, button.w, button.h, 10);
  ctx.fill();
  ctx.strokeStyle = LEAF_GOLD;
  ctx.lineWidth = hover ? 3.4 : 2.2;
  roundRect(ctx, button.x, button.y, button.w, button.h, 10);
  ctx.stroke();
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 19px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(button.label, button.x + button.w / 2, button.y + button.h / 2 + 7);
  ctx.restore();
}

export function pointInButton(x, y, button) {
  return x >= button.x && x <= button.x + button.w && y >= button.y && y <= button.y + button.h;
}

// ------------------------------------------------------------------- title

export function drawTitleScreen(ctx, view) {
  const { time, buttons, mouse } = view;
  drawBackdrop(ctx, view.stage, time * 14, time);

  // A big turkey posing on the left, a farmer looming small at the edge.
  ctx.save();
  ctx.translate(238, GROUND_Y + 6);
  ctx.scale(1.9, 1.9);
  drawTurkey(ctx, 0, 0, { duck: false, phase: time * 9, airborne: false, squash: 1 });
  ctx.restore();
  ctx.save();
  ctx.translate(852, GROUND_Y + 4);
  ctx.scale(1.25, 1.25);
  drawFarmer(ctx, 0, 0, { phase: time * 8, pose: 'windup', lookDir: 1, mark: '!', markBounce: time });
  ctx.restore();
  drawPumpkin(ctx, 120, GROUND_Y + 6, 1.2);
  drawPumpkin(ctx, 700, GROUND_Y + 8, 0.9);

  // Title block.
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(43,20,4,0.55)';
  roundRect(ctx, VIEW_W / 2 - 330, 34, 660, 168, 16);
  ctx.fill();
  ctx.font = 'bold 64px Georgia, serif';
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#7a2d0c';
  ctx.strokeText('GOBBLE RUN', VIEW_W / 2, 108);
  ctx.fillStyle = LEAF_GOLD;
  ctx.fillText('GOBBLE RUN', VIEW_W / 2, 108);
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillStyle = CREAM;
  ctx.fillText('The Great Turkey Escape', VIEW_W / 2, 146);
  ctx.font = '16px Georgia, serif';
  ctx.fillText('Thanksgiving is coming. The farmer has a net. You have 1200 metres of legs.', VIEW_W / 2, 178);

  // Controls card.
  ctx.fillStyle = 'rgba(43,20,4,0.55)';
  roundRect(ctx, VIEW_W / 2 - 268, 356, 536, 92, 12);
  ctx.fill();
  ctx.fillStyle = CREAM;
  ctx.font = '15.5px Georgia, serif';
  ctx.fillText('Run: arrow keys / A D    Jump: up / W / Space    Duck & hide: down / S', VIEW_W / 2, 386);
  ctx.fillText('Duck behind hay bales and crates to break the farmer\u2019s trail.', VIEW_W / 2, 410);
  ctx.fillText('Dodge falling knives and oven flames. Grab corn. Reach the Freedom Gate!', VIEW_W / 2, 434);

  for (const button of buttons) {
    drawButton(ctx, button, pointInButton(mouse.x, mouse.y, button));
  }
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = 'rgba(253,243,216,0.85)';
  ctx.fillText('or press Enter', VIEW_W / 2, 330);
}

// --------------------------------------------------------------------- end

export function drawEndScreen(ctx, view) {
  const { escaped, score, best, newBest, meters, corn, seconds, buttons, mouse, time } = view;
  // Dim the frozen game behind the panel.
  ctx.fillStyle = 'rgba(24,10,2,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.fillStyle = '#fdf3d8';
  roundRect(ctx, VIEW_W / 2 - 262, 74, 524, 392, 18);
  ctx.fill();
  ctx.strokeStyle = '#7a2d0c';
  ctx.lineWidth = 4;
  roundRect(ctx, VIEW_W / 2 - 262, 74, 524, 392, 18);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = 'bold 46px Georgia, serif';
  ctx.fillStyle = escaped ? '#4c7a3f' : RUST;
  ctx.fillText(escaped ? 'FREEDOM!' : 'CAUGHT!', VIEW_W / 2, 140);
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillStyle = INK;
  ctx.fillText(
    escaped
      ? 'You burst through the Freedom Gate and into the pines. No gravy today.'
      : 'The net comes down. The farmer is already preheating the oven\u2026',
    VIEW_W / 2, 172,
  );

  // The scene: escaped turkey celebrating, or a turkey under the net.
  ctx.save();
  ctx.translate(VIEW_W / 2, 268);
  ctx.scale(1.5, 1.5);
  drawTurkey(ctx, 0, 0, {
    duck: false,
    phase: time * (escaped ? 12 : 2),
    airborne: false,
    squash: 1,
    happy: escaped,
  });
  ctx.restore();
  if (!escaped) drawNetOver(ctx, VIEW_W / 2, 268);

  // Personal best, on its own line between the scene and the stats.
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillStyle = newBest ? '#4c7a3f' : 'rgba(58,31,13,0.75)';
  ctx.fillText(
    newBest ? '\u2605 New personal best! \u2605' : `Personal best:  ${best}`,
    VIEW_W / 2, 297,
  );

  // Stats.
  ctx.font = '19px Georgia, serif';
  ctx.fillStyle = INK;
  const lines = [
    `Final score:  ${score}`,
    `Distance:  ${Math.floor(meters)} m of 1200 m`,
    `Corn grabbed:  ${corn}`,
    `Time on the run:  ${seconds.toFixed(1)} s`,
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 316 + i * 27));

  for (const button of buttons) {
    drawButton(ctx, button, pointInButton(mouse.x, mouse.y, button));
  }
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = 'rgba(58,31,13,0.75)';
  ctx.fillText('or press R to run again', VIEW_W / 2, 452);
}

function drawNetOver(ctx, cx, feetY) {
  ctx.strokeStyle = 'rgba(207,214,218,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, feetY - 34, 62, 40, 0, Math.PI, Math.PI * 2);
  ctx.stroke();
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(cx + i * 24, feetY - 72 + Math.abs(i) * 8);
    ctx.quadraticCurveTo(cx + i * 26, feetY - 40, cx + i * 28, feetY - 6);
    ctx.stroke();
  }
  for (let j = 0; j < 3; j++) {
    ctx.beginPath();
    ctx.ellipse(cx, feetY - 58 + j * 16, 58 - j * 8, 15, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = '#6f4218';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx + 58, feetY - 66);
  ctx.lineTo(cx + 96, feetY - 96);
  ctx.stroke();
}

// ------------------------------------------------------------------- pause

export function drawPausedOverlay(ctx) {
  ctx.fillStyle = 'rgba(24,10,2,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillStyle = LEAF_GOLD;
  ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2 - 8);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = CREAM;
  ctx.fillText('Press P or Esc to keep running', VIEW_W / 2, VIEW_H / 2 + 28);
}

export { PUMPKIN };
