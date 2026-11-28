// sprites.js — every visible thing in Gobble Run is drawn here with canvas
// paths; there are no image assets. One function per character or prop,
// plus the stage backdrops. All drawing uses the shared autumn palette
// from config.js so the whole game reads as one place.

import {
  VIEW_W, VIEW_H, GROUND_Y,
  INK, CREAM, PUMPKIN, RUST, BARN_RED, LEAF_GOLD,
  TURKEY_BODY, TURKEY_DARK, TURKEY_CREAM, WATTLE_RED,
  FARMER_SHIRT, FARMER_DENIM, STRAW,
} from './config.js';

// Stable pseudo-random from an integer seed, so backdrop props sit still
// instead of shimmering between frames.
function hash01(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function ellipse(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fill();
}

// ---------------------------------------------------------------- backdrop

export function drawBackdrop(ctx, stage, camX, time) {
  // Sky / wall wash.
  const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  grad.addColorStop(0, stage.sky[0]);
  grad.addColorStop(0.6, stage.sky[1]);
  grad.addColorStop(1, stage.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y);

  if (stage.id === 'farmyard') drawFarmyardFar(ctx, camX, time);
  else if (stage.id === 'barn') drawBarnFar(ctx, camX, time);
  else drawKitchenFar(ctx, camX, time);

  // Ground band with a darker lip and deterministic speckles.
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = stage.groundDark;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 7);
  ctx.fillStyle = 'rgba(0,0,0,0.13)';
  const seg = 46;
  const first = Math.floor(camX / seg);
  for (let i = first; i < first + VIEW_W / seg + 2; i++) {
    const sx = i * seg - camX + hash01(i) * 26;
    const sy = GROUND_Y + 16 + hash01(i + 900) * 48;
    ctx.fillRect(sx, sy, 9 + hash01(i + 40) * 14, 3);
  }
  if (stage.id === 'farmyard') drawGroundTufts(ctx, camX);
}

function drawFarmyardFar(ctx, camX, time) {
  // Sun with a slow pulse.
  const sunX = 800 - (camX * 0.05) % 300;
  ctx.fillStyle = 'rgba(255,236,170,0.9)';
  ellipse(ctx, sunX, 78, 34 + Math.sin(time * 1.4) * 2, 34 + Math.sin(time * 1.4) * 2);
  ctx.fillStyle = 'rgba(255,214,110,0.35)';
  ellipse(ctx, sunX, 78, 52, 52);

  // Rolling hills (slow parallax).
  ctx.fillStyle = '#d98e3f';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= VIEW_W; x += 40) {
    const wx = x + camX * 0.25;
    ctx.lineTo(x, GROUND_Y - 92 - Math.sin(wx * 0.006) * 26 - Math.sin(wx * 0.017) * 9);
  }
  ctx.lineTo(VIEW_W, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  // A distant red barn that drifts by on the mid layer.
  const barnX = 1500 - (camX * 0.45) % 1900;
  ctx.fillStyle = BARN_RED;
  ctx.fillRect(barnX, GROUND_Y - 148, 120, 74);
  ctx.fillStyle = '#7e1d12';
  ctx.beginPath();
  ctx.moveTo(barnX - 10, GROUND_Y - 148);
  ctx.lineTo(barnX + 60, GROUND_Y - 188);
  ctx.lineTo(barnX + 130, GROUND_Y - 148);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = CREAM;
  ctx.fillRect(barnX + 46, GROUND_Y - 122, 28, 48);

  // Fence posts marching past (near parallax).
  ctx.fillStyle = '#8a5a2b';
  const spacing = 130;
  const first = Math.floor((camX * 0.8) / spacing);
  for (let i = first; i < first + 10; i++) {
    const sx = i * spacing - camX * 0.8;
    ctx.fillRect(sx, GROUND_Y - 44, 9, 44);
    ctx.fillRect(sx - 4, GROUND_Y - 40, spacing + 8, 6);
    ctx.fillRect(sx - 4, GROUND_Y - 20, spacing + 8, 6);
  }
}

function drawGroundTufts(ctx, camX) {
  // Pumpkins and grass tufts pinned to world segments.
  const seg = 210;
  const first = Math.floor(camX / seg);
  for (let i = first; i < first + 7; i++) {
    const r = hash01(i + 31);
    const sx = i * seg - camX + r * 120;
    if (r > 0.45) {
      drawPumpkin(ctx, sx, GROUND_Y + 4, 0.7 + hash01(i + 7) * 0.5);
    } else {
      ctx.strokeStyle = '#7d9b3a';
      ctx.lineWidth = 2.5;
      for (let b = -2; b <= 2; b++) {
        ctx.beginPath();
        ctx.moveTo(sx + b * 4, GROUND_Y + 5);
        ctx.quadraticCurveTo(sx + b * 6, GROUND_Y - 8, sx + b * 8, GROUND_Y - 13 - Math.abs(b));
        ctx.stroke();
      }
    }
  }
}

function drawBarnFar(ctx, camX) {
  // Plank wall seams.
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 3;
  const spacing = 92;
  const first = Math.floor(camX / spacing);
  for (let i = first; i < first + 13; i++) {
    const sx = i * spacing - camX;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, GROUND_Y);
    ctx.stroke();
  }
  // Windows spilling warm light, on the slow layer.
  const winSpacing = 620;
  const wFirst = Math.floor((camX * 0.6) / winSpacing);
  ctx.fillStyle = 'rgba(255,214,120,0.85)';
  for (let i = wFirst; i < wFirst + 4; i++) {
    const sx = i * winSpacing - camX * 0.6 + 180;
    ctx.fillRect(sx, 92, 86, 108);
    ctx.strokeStyle = '#3a1f0d';
    ctx.lineWidth = 5;
    ctx.strokeRect(sx, 92, 86, 108);
    ctx.beginPath();
    ctx.moveTo(sx + 43, 92);
    ctx.lineTo(sx + 43, 200);
    ctx.moveTo(sx, 146);
    ctx.lineTo(sx + 86, 146);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,220,140,0.13)';
    ctx.beginPath();
    ctx.moveTo(sx + 6, 200);
    ctx.lineTo(sx + 80, 200);
    ctx.lineTo(sx + 130, GROUND_Y);
    ctx.lineTo(sx - 44, GROUND_Y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,214,120,0.85)';
  }
  // Hay bales stacked at the back.
  ctx.fillStyle = '#caa14e';
  const hayX = 900 - (camX * 0.75) % 1500;
  ellipse(ctx, hayX, GROUND_Y - 26, 62, 30);
  ellipse(ctx, hayX + 40, GROUND_Y - 66, 46, 24);
}

function drawKitchenFar(ctx, camX) {
  // Tile grid.
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 2;
  const tile = 54;
  const first = Math.floor(camX / tile);
  for (let i = first; i < first + 20; i++) {
    const sx = i * tile - camX;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, GROUND_Y);
    ctx.stroke();
  }
  for (let y = tile; y < GROUND_Y; y += tile) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW_W, y);
    ctx.stroke();
  }
  // Hanging pans on the slow layer.
  const panSpacing = 340;
  const pFirst = Math.floor((camX * 0.55) / panSpacing);
  for (let i = pFirst; i < pFirst + 5; i++) {
    const sx = i * panSpacing - camX * 0.55 + 120;
    ctx.strokeStyle = '#22262c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, 58);
    ctx.stroke();
    ctx.fillStyle = '#9aa1a9';
    ellipse(ctx, sx, 92, 30, 34);
    ctx.fillStyle = '#767d85';
    ellipse(ctx, sx, 92, 21, 25);
  }
  // Counter line along the back.
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(0, GROUND_Y - 64, VIEW_W, 12);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, GROUND_Y - 52, VIEW_W, 52);
}

// ------------------------------------------------------------------- props

export function drawPumpkin(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = PUMPKIN;
  ellipse(ctx, 0, -10, 17, 12);
  ellipse(ctx, -9, -10, 11, 11);
  ellipse(ctx, 9, -10, 11, 11);
  ctx.strokeStyle = '#a34d12';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -21);
  ctx.quadraticCurveTo(2, -27, 7, -27);
  ctx.stroke();
  ctx.restore();
}

export function drawCorn(ctx, x, y, wobble = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(wobble);
  // Husk leaves.
  ctx.fillStyle = '#5d8a35';
  ctx.beginPath();
  ctx.moveTo(-6, 10);
  ctx.quadraticCurveTo(-14, -2, -9, -12);
  ctx.quadraticCurveTo(-3, -2, -2, 10);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(6, 10);
  ctx.quadraticCurveTo(14, -2, 9, -12);
  ctx.quadraticCurveTo(3, -2, 2, 10);
  ctx.closePath();
  ctx.fill();
  // Cob.
  ctx.fillStyle = '#f7c948';
  ctx.beginPath();
  ctx.ellipse(0, -4, 7.5, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e0a81e';
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 3; col++) {
      ellipse(ctx, -4 + col * 4, -14 + row * 5.4, 1.5, 1.5);
    }
  }
  ctx.restore();
}

export function drawHidingSpot(ctx, kind, x, groundY) {
  // Each spot is ~70 wide and ~62 tall: big enough for a ducking turkey
  // (about 36 tall) to vanish behind.
  if (kind === 'hay') {
    ctx.fillStyle = '#d9ab4a';
    ellipse(ctx, x, groundY - 30, 38, 31);
    ctx.fillStyle = '#c1912f';
    ellipse(ctx, x, groundY - 30, 27, 21);
    ctx.strokeStyle = '#a8741c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, groundY - 30, 38, 31, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 38, groundY - 30);
    ctx.lineTo(x + 38, groundY - 30);
    ctx.stroke();
  } else if (kind === 'crate') {
    ctx.fillStyle = '#a06a33';
    ctx.fillRect(x - 34, groundY - 60, 68, 60);
    ctx.strokeStyle = '#6f4218';
    ctx.lineWidth = 4;
    ctx.strokeRect(x - 34, groundY - 60, 68, 60);
    ctx.beginPath();
    ctx.moveTo(x - 34, groundY - 60);
    ctx.lineTo(x + 34, groundY);
    ctx.moveTo(x + 34, groundY - 60);
    ctx.lineTo(x - 34, groundY);
    ctx.stroke();
  } else if (kind === 'barrel') {
    ctx.fillStyle = '#7c4a21';
    ctx.beginPath();
    ctx.ellipse(x, groundY - 30, 27, 31, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3f2712';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 26, groundY - 44);
    ctx.lineTo(x + 26, groundY - 44);
    ctx.moveTo(x - 26, groundY - 16);
    ctx.lineTo(x + 26, groundY - 16);
    ctx.stroke();
  } else if (kind === 'sack') {
    ctx.fillStyle = '#cbb27f';
    ctx.beginPath();
    ctx.moveTo(x - 30, groundY);
    ctx.quadraticCurveTo(x - 36, groundY - 46, x - 12, groundY - 52);
    ctx.quadraticCurveTo(x, groundY - 66, x + 12, groundY - 52);
    ctx.quadraticCurveTo(x + 36, groundY - 46, x + 30, groundY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a98f56';
    ctx.fillRect(x - 11, groundY - 58, 22, 7);
    ctx.fillStyle = '#7a6435';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('FLOUR', x, groundY - 24);
  } else {
    // cabinet (kitchen): a low cupboard with a countertop slab.
    ctx.fillStyle = '#6e5136';
    ctx.fillRect(x - 36, groundY - 58, 72, 58);
    ctx.fillStyle = '#8d9299';
    ctx.fillRect(x - 40, groundY - 64, 80, 8);
    ctx.strokeStyle = '#4a331d';
    ctx.lineWidth = 3;
    ctx.strokeRect(x - 28, groundY - 50, 24, 38);
    ctx.strokeRect(x + 4, groundY - 50, 24, 38);
    ctx.fillStyle = LEAF_GOLD;
    ellipse(ctx, x - 10, groundY - 31, 2.6, 2.6);
    ellipse(ctx, x + 14, groundY - 31, 2.6, 2.6);
  }
}

export function drawKnifeWarning(ctx, x, groundY, t) {
  // A growing shadow on the ground plus a twinkling glint up high: the
  // knife is coming, move!
  const pulse = 0.55 + 0.45 * Math.sin(t * 26);
  ctx.fillStyle = `rgba(20,8,0,${0.28 + 0.25 * pulse})`;
  ellipse(ctx, x, groundY + 6, 16 + 9 * pulse, 4.5);
  ctx.strokeStyle = `rgba(255,255,240,${0.5 + 0.5 * pulse})`;
  ctx.lineWidth = 2;
  const gx = x;
  const gy = 54;
  const r = 7 + 3 * pulse;
  ctx.beginPath();
  ctx.moveTo(gx - r, gy);
  ctx.lineTo(gx + r, gy);
  ctx.moveTo(gx, gy - r);
  ctx.lineTo(gx, gy + r);
  ctx.stroke();
}

export function drawKnife(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // Blade pointing down.
  ctx.fillStyle = '#d7dde3';
  ctx.beginPath();
  ctx.moveTo(-6, -16);
  ctx.lineTo(6, -16);
  ctx.lineTo(3, 12);
  ctx.lineTo(0, 20);
  ctx.lineTo(-3, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#aeb6bd';
  ctx.fillRect(-1, -16, 2.5, 30);
  // Handle.
  ctx.fillStyle = '#5f3a17';
  ctx.fillRect(-5, -30, 10, 14);
  ctx.fillStyle = LEAF_GOLD;
  ellipse(ctx, 0, -17, 6, 2.6);
  ctx.restore();
}

export function drawOven(ctx, x, groundY, oven, time) {
  const w = 88;
  const h = 96;
  const left = x - w / 2;
  const top = groundY - h;
  // Body.
  ctx.fillStyle = '#3c4148';
  ctx.fillRect(left, top, w, h);
  ctx.fillStyle = '#2c3036';
  ctx.fillRect(left, top, w, 16);
  // Burner knobs.
  ctx.fillStyle = '#c8ccd1';
  for (let i = 0; i < 4; i++) ellipse(ctx, left + 14 + i * 20, top + 8, 4, 4);
  // Door + window.
  const warning = oven.phase === 'warn';
  const bursting = oven.phase === 'burst';
  ctx.fillStyle = '#22252a';
  ctx.fillRect(left + 10, top + 24, w - 20, 56);
  const glow = bursting ? 1 : warning ? 0.45 + 0.4 * Math.sin(time * 18) : 0.12;
  ctx.fillStyle = `rgba(255,${110 + Math.floor(60 * glow)},30,${0.35 + 0.6 * glow})`;
  ctx.fillRect(left + 16, top + 32, w - 32, 40);
  ctx.strokeStyle = '#14161a';
  ctx.lineWidth = 3;
  ctx.strokeRect(left + 10, top + 24, w - 20, 56);
  ctx.fillStyle = '#14161a';
  ctx.fillRect(left + 10, top + 20, w - 20, 4);
  // Warning puffs of steam while the door is about to blow.
  if (warning) {
    ctx.fillStyle = 'rgba(240,240,240,0.5)';
    for (let i = 0; i < 3; i++) {
      const px = left + 8 + i * 6;
      const py = top + 66 - ((time * 60 + i * 17) % 34);
      ellipse(ctx, px, py, 4.5, 6);
    }
  }
  // The flame jet itself, bursting out to the left toward the turkey.
  if (bursting) {
    const len = oven.flameLen;
    const flick = Math.sin(time * 47) * 7;
    const baseY = top + 52;
    const layers = [
      ['rgba(232,80,20,0.85)', 1.0, 17],
      ['rgba(246,150,40,0.9)', 0.72, 12],
      ['rgba(255,220,120,0.95)', 0.45, 7],
    ];
    for (const [color, frac, halfH] of layers) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(left + 4, baseY - halfH);
      ctx.quadraticCurveTo(left - len * frac * 0.6, baseY - halfH * 0.5 + flick * 0.3, left - len * frac, baseY + flick * 0.4);
      ctx.quadraticCurveTo(left - len * frac * 0.6, baseY + halfH * 0.5 - flick * 0.3, left + 4, baseY + halfH);
      ctx.closePath();
      ctx.fill();
    }
  }
}

export function drawGate(ctx, x, groundY, time) {
  // The Freedom Gate: a rough timber arch at the forest edge.
  ctx.fillStyle = '#4c7a3f';
  for (let i = 0; i < 5; i++) {
    const tx = x + 60 + i * 52;
    const th = 120 + hash01(i + 3) * 60;
    ctx.beginPath();
    ctx.moveTo(tx - 30, groundY - th + 46);
    ctx.lineTo(tx, groundY - th);
    ctx.lineTo(tx + 30, groundY - th + 46);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5f3a17';
    ctx.fillRect(tx - 4, groundY - th + 42, 8, th - 42);
    ctx.fillStyle = '#4c7a3f';
  }
  ctx.fillStyle = '#6f4218';
  ctx.fillRect(x - 52, groundY - 128, 14, 128);
  ctx.fillRect(x + 40, groundY - 128, 14, 128);
  ctx.fillRect(x - 60, groundY - 136, 122, 14);
  // Sign.
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(x - 46, groundY - 118, 94, 26);
  ctx.strokeStyle = '#5f3a17';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 46, groundY - 118, 94, 26);
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('FREEDOM', x + 1, groundY - 100);
  // A little sunbeam shimmer over the gate.
  ctx.fillStyle = `rgba(255,240,170,${0.1 + 0.05 * Math.sin(time * 2)})`;
  ctx.beginPath();
  ctx.moveTo(x - 40, groundY - 122);
  ctx.lineTo(x + 44, groundY - 122);
  ctx.lineTo(x + 90, groundY);
  ctx.lineTo(x - 86, groundY);
  ctx.closePath();
  ctx.fill();
}

export function drawHeart(ctx, x, y, filled, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.moveTo(0, 9);
  ctx.bezierCurveTo(-13, -2, -9, -13, 0, -6);
  ctx.bezierCurveTo(9, -13, 13, -2, 0, 9);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = '#e23b30';
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ellipse(ctx, -4, -5, 2.6, 1.8, -0.6);
  } else {
    ctx.fillStyle = 'rgba(30,10,0,0.45)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(253,243,216,0.6)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSweatDrop(ctx, x, y, alpha) {
  ctx.fillStyle = `rgba(120,190,255,${alpha})`;
  ctx.beginPath();
  ctx.moveTo(x, y - 6);
  ctx.quadraticCurveTo(x + 4.4, y + 1, x + 3.4, y + 4);
  ctx.quadraticCurveTo(x, y + 7, x - 3.4, y + 4);
  ctx.quadraticCurveTo(x - 4.4, y + 1, x, y - 6);
  ctx.fill();
}

// ------------------------------------------------------------------ turkey

// opts: { duck, phase (run cycle), airborne, squash (1 = neutral), happy }
export function drawTurkey(ctx, x, feetY, opts) {
  const duck = opts.duck;
  const bodyY = feetY - (duck ? 17 : 27);
  const squash = opts.squash ?? 1;
  ctx.save();
  ctx.translate(x, 0);

  // Legs (skip most of them when ducking: folded under the body).
  ctx.strokeStyle = '#e08a1e';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  if (!duck) {
    const swing = opts.airborne ? 0.4 : Math.sin(opts.phase) * 11;
    const swing2 = opts.airborne ? -0.25 : Math.sin(opts.phase + Math.PI) * 11;
    const lift = opts.airborne ? 5 : Math.max(0, Math.sin(opts.phase)) * 4;
    const lift2 = opts.airborne ? 5 : Math.max(0, Math.sin(opts.phase + Math.PI)) * 4;
    ctx.beginPath();
    ctx.moveTo(-4, bodyY + 12);
    ctx.lineTo(-4 + swing, feetY - lift);
    ctx.moveTo(-4 + swing, feetY - lift);
    ctx.lineTo(-4 + swing + 5, feetY - lift);
    ctx.moveTo(7, bodyY + 12);
    ctx.lineTo(7 + swing2, feetY - lift2);
    ctx.moveTo(7 + swing2, feetY - lift2);
    ctx.lineTo(7 + swing2 + 5, feetY - lift2);
    ctx.stroke();
  }

  ctx.translate(0, bodyY);
  // Squash & stretch that preserves volume: taller means narrower.
  ctx.scale(1 / Math.sqrt(squash), squash);

  // Tail fan: five feathers fanned up behind the body.
  const fanSpread = duck ? 0.55 : 1;
  for (let i = 0; i < 5; i++) {
    const ang = (-0.95 + i * 0.34) * fanSpread;
    ctx.save();
    ctx.translate(-16, -2);
    ctx.rotate(ang - 0.5);
    ctx.fillStyle = i % 2 === 0 ? TURKEY_DARK : TURKEY_BODY;
    ctx.beginPath();
    ctx.ellipse(-13, 0, 15, 5.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = TURKEY_CREAM;
    ctx.beginPath();
    ctx.ellipse(-24, 0, 4.4, 4.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Body.
  ctx.fillStyle = TURKEY_BODY;
  ctx.beginPath();
  ctx.ellipse(0, 0, 27, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = TURKEY_CREAM;
  ctx.beginPath();
  ctx.ellipse(4, 5, 18, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing with feather strokes.
  ctx.fillStyle = TURKEY_DARK;
  ctx.beginPath();
  ctx.ellipse(-2, -1, 15, 10, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(253,243,216,0.5)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-12 + i * 2, 2 + i * 2.6);
    ctx.quadraticCurveTo(-2, 6 + i * 2.4, 8 - i * 2, 1 + i * 2.4);
    ctx.stroke();
  }

  // Neck and head: stretched forward on the run, tucked low when ducking.
  const headX = duck ? 24 : 27;
  const headY = duck ? 6 : -17;
  ctx.strokeStyle = '#7a7f8a';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(16, duck ? 2 : -8);
  ctx.quadraticCurveTo(22, headY + 6, headX, headY + 3);
  ctx.stroke();
  ctx.fillStyle = '#8d9299';
  ctx.beginPath();
  ctx.ellipse(headX, headY, 10.5, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wattle + snood.
  ctx.fillStyle = WATTLE_RED;
  ctx.beginPath();
  ctx.ellipse(headX + 4, headY + 7, 4.6, 6.4, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(headX + 9, headY - 3, 2.4, 5, 0.5, 0, Math.PI * 2);
  ctx.fill();
  // Beak.
  ctx.fillStyle = '#f0a51e';
  ctx.beginPath();
  ctx.moveTo(headX + 8, headY - 2);
  ctx.lineTo(headX + 19, headY + 1);
  ctx.lineTo(headX + 8, headY + 4);
  ctx.closePath();
  ctx.fill();
  // Eye: a happy closed arc on the end screens, a determined dot in play.
  if (opts.happy) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(headX + 3, headY - 2, 3, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  } else {
    ctx.fillStyle = INK;
    ellipse(ctx, headX + 3, headY - 2, 1.9, 1.9);
    ctx.fillStyle = '#fff';
    ellipse(ctx, headX + 3.8, headY - 2.8, 0.8, 0.8);
  }
  ctx.restore();
}

// ------------------------------------------------------------------ farmer

// opts: { phase, pose: 'run'|'windup'|'lunge'|'search'|'confused'|'hold',
//         lookDir (-1|1) for searching, mark: '!'|'?'|null, markBounce }
export function drawFarmer(ctx, x, feetY, opts) {
  const pose = opts.pose;
  const crouch = pose === 'windup' ? 7 : pose === 'confused' ? 4 : 0;
  const lean = pose === 'lunge' ? 0.3 : pose === 'run' ? 0.1 : 0;
  ctx.save();
  ctx.translate(x, feetY);
  ctx.rotate(lean);

  // Legs: denim, running cycle unless he is standing and searching.
  ctx.fillStyle = FARMER_DENIM;
  const running = pose === 'run' || pose === 'lunge' || pose === 'windup';
  const s1 = running ? Math.sin(opts.phase) * 12 : 0;
  const s2 = running ? Math.sin(opts.phase + Math.PI) * 12 : 6;
  ctx.fillRect(-9 + s1 * 0.4, -34 + crouch, 10, 30 - Math.abs(s1) * 0.5);
  ctx.fillRect(3 + s2 * 0.4, -34 + crouch, 10, 30 - Math.abs(s2) * 0.5);
  // Boots.
  ctx.fillStyle = '#4a2c12';
  ctx.fillRect(-11 + s1, -6 - Math.max(0, s1) * 0.3, 15, 6);
  ctx.fillRect(1 + s2, -6 - Math.max(0, -s2) * 0.3, 15, 6);

  const torsoY = -34 + crouch;
  // Back arm pumping.
  ctx.strokeStyle = FARMER_SHIRT;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  const pump = running ? Math.sin(opts.phase + Math.PI) * 9 : 3;
  ctx.beginPath();
  ctx.moveTo(-6, torsoY - 26);
  ctx.lineTo(-14, torsoY - 10 + pump);
  ctx.stroke();

  // Torso: shirt + overalls bib.
  ctx.fillStyle = FARMER_SHIRT;
  ctx.fillRect(-14, torsoY - 32, 30, 34);
  ctx.fillStyle = FARMER_DENIM;
  ctx.fillRect(-10, torsoY - 20, 22, 22);
  ctx.fillStyle = STRAW;
  ctx.fillRect(-10, torsoY - 20, 4, 20);
  ctx.fillRect(8, torsoY - 20, 4, 20);

  // Front arm + the catching net, posed by state.
  ctx.strokeStyle = FARMER_SHIRT;
  let handX = 20;
  let handY = torsoY - 12;
  if (pose === 'lunge') { handX = 34; handY = torsoY - 18; }
  if (pose === 'windup') { handX = 4; handY = torsoY - 26; }
  if (pose === 'search') { handX = 14; handY = torsoY - 34; }
  ctx.beginPath();
  ctx.moveTo(12, torsoY - 26);
  ctx.lineTo(handX, handY);
  ctx.stroke();
  if (pose === 'search') {
    // Hand up shading his eyes while he scans.
    ctx.strokeStyle = '#e8b08a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(handX, handY);
    ctx.lineTo(handX + 8 * (opts.lookDir ?? 1), handY - 2);
    ctx.stroke();
  }
  drawNet(ctx, handX, handY, pose);

  // Head, turned by lookDir when searching.
  const headShift = pose === 'search' ? (opts.lookDir ?? 1) * 3 : 0;
  const headY = torsoY - 44;
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath();
  ctx.ellipse(headShift + 1, headY, 11, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  // Nose + angry brow + mouth.
  ctx.fillStyle = '#d99a6c';
  ctx.beginPath();
  ctx.ellipse(headShift + 11, headY + 1, 3.4, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(headShift + 3, headY - 5);
  ctx.lineTo(headShift + 9, headY - 3);
  ctx.stroke();
  ctx.fillStyle = INK;
  if (pose === 'lunge' || pose === 'windup') {
    ctx.beginPath();
    ctx.ellipse(headShift + 7, headY + 6, 3, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillRect(headShift + 4, headY + 6, 7, 2);
  }
  // Straw hat.
  ctx.fillStyle = STRAW;
  ctx.beginPath();
  ctx.ellipse(headShift + 1, headY - 9, 17, 4.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(headShift + 1, headY - 13, 9.5, 6.4, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = RUST;
  ctx.fillRect(headShift - 8, headY - 11.4, 19, 3);

  ctx.restore();

  // The thought mark floats above the hat, outside the lean transform.
  if (opts.mark) {
    const bounce = Math.sin((opts.markBounce ?? 0) * 6) * 3;
    ctx.font = 'bold 30px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(58,31,13,0.85)';
    const my = feetY - 118 + crouch + bounce;
    ctx.strokeText(opts.mark, x + 2, my);
    ctx.fillStyle = opts.mark === '!' ? '#e23b30' : LEAF_GOLD;
    ctx.fillText(opts.mark, x + 2, my);
  }
}

function drawNet(ctx, handX, handY, pose) {
  // A long-handled catching net: pole, hoop and a few mesh arcs.
  const reach = pose === 'lunge' ? 30 : pose === 'windup' ? -8 : 16;
  const tipX = handX + reach + 16;
  const tipY = handY - 10;
  ctx.strokeStyle = '#6f4218';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(handX, handY);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = '#cfd6da';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(tipX + 12, tipY - 2, 15, 18, 0.35, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(207,214,218,0.55)';
  ctx.lineWidth = 1;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(tipX + 1, tipY - 2 + i * 9);
    ctx.quadraticCurveTo(tipX + 12, tipY + 2 + i * 9, tipX + 23, tipY - 2 + i * 9);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(tipX + 12 + i * 7, tipY - 18);
    ctx.quadraticCurveTo(tipX + 10 + i * 7, tipY - 2, tipX + 12 + i * 7, tipY + 14);
    ctx.stroke();
  }
}
