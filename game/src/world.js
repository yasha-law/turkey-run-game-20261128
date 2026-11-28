// world.js — the scrolling world: it generates hiding spots, corn and
// ovens ahead of the turkey, runs the two hazard systems (knives that fall
// from the sky after a warning glint, and kitchen ovens whose doors burst
// flame on a cycle), checks corn pickups, and draws all of it.
//
// Content is generated in world coordinates as the turkey advances and is
// never un-generated, so a spot the farmer is searching stays put.

import {
  VIEW_W, GROUND_Y, PX_PER_METER, GOAL_X, KNIFE_INTERVAL, stageAt,
} from './config.js';
import {
  drawHidingSpot, drawCorn, drawKnife, drawKnifeWarning, drawOven, drawGate,
} from './sprites.js';

const SPOT_KINDS_BY_STAGE = {
  farmyard: ['hay', 'barrel', 'hay'],
  barn: ['crate', 'barrel', 'hay', 'crate'],
  kitchen: ['sack', 'cabinet', 'crate', 'sack'],
};

const OVEN_FLAME_LEN = 118;
const OVEN_PHASE_SECONDS = { idle: 2.3, warn: 0.65, burst: 0.85 };

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

export class World {
  constructor() {
    this.reset();
  }

  reset() {
    this.spots = [];
    this.corns = [];
    this.knives = [];
    this.ovens = [];
    this.nextSpotX = 760;
    this.nextCornX = 430;
    this.nextOvenX = 800 * PX_PER_METER + 620; // first oven inside the kitchen
    this.knifeTimer = 2.4;
    this.ensureAhead(2400);
  }

  // Generate content until the world is filled up to world-x `toX`.
  ensureAhead(toX) {
    while (this.nextSpotX < toX && this.nextSpotX < GOAL_X - 300) {
      const stage = stageAt(this.nextSpotX / PX_PER_METER);
      this.spots.push({
        x: this.nextSpotX,
        w: 78,
        kind: pick(SPOT_KINDS_BY_STAGE[stage.id]),
      });
      this.nextSpotX += rand(400, 660);
    }
    while (this.nextCornX < toX && this.nextCornX < GOAL_X - 200) {
      const airy = Math.random() < 0.38;
      const count = 3 + Math.floor(Math.random() * 3);
      const phase = rand(0, Math.PI * 2);
      for (let i = 0; i < count; i++) {
        this.corns.push({
          x: this.nextCornX + i * 36,
          yOff: airy ? -96 : 0,
          taken: false,
          phase,
        });
      }
      this.nextCornX += rand(320, 560);
    }
    while (this.nextOvenX < toX && this.nextOvenX < GOAL_X - 700) {
      this.ovens.push({ x: this.nextOvenX, phase: 'idle', t: rand(0, 1.4), flameLen: OVEN_FLAME_LEN });
      this.nextOvenX += rand(640, 900);
    }
  }

  spotAt(x) {
    for (const spot of this.spots) {
      if (Math.abs(x - spot.x) < spot.w / 2 + 8) return spot;
    }
    return null;
  }

  // Advance hazards and pickups. `game` supplies onHazardHit / onCornPickup
  // and the sound engine.
  update(dt, turkey, game) {
    this.ensureAhead(turkey.x + 1500);
    const stage = stageAt(turkey.x / PX_PER_METER);

    // --- falling knives ----------------------------------------------------
    this.knifeTimer -= dt;
    if (this.knifeTimer <= 0 && turkey.x > 500 && turkey.x < GOAL_X - 500) {
      const interval = KNIFE_INTERVAL[stage.id];
      this.knifeTimer = interval * rand(0.65, 1.35);
      const lead = turkey.speed * rand(0.1, 0.6);
      this.knives.push({
        x: turkey.x + lead + rand(-30, 190),
        y: 20,
        vy: 0,
        state: 'warn',
        t: 0.78,
      });
    }
    for (const knife of this.knives) {
      if (knife.state === 'warn') {
        knife.t -= dt;
        if (knife.t <= 0) {
          knife.state = 'fall';
          knife.vy = 260;
          game.sound.knifeWhistle();
        }
      } else if (knife.state === 'fall') {
        knife.vy = Math.min(1500, knife.vy + 2600 * dt);
        knife.y += knife.vy * dt;
        if (knife.y >= GROUND_Y - 8) {
          knife.state = 'stuck';
          knife.t = 0.55;
          knife.y = GROUND_Y - 4;
          // The bale shields a hidden turkey; a high jump clears the blade.
          const connects =
            Math.abs(turkey.x - knife.x) < 30 &&
            turkey.y > GROUND_Y - 76 &&
            !turkey.hidden;
          if (connects) game.onHazardHit('knife');
        }
      } else {
        knife.t -= dt;
      }
    }
    this.knives = this.knives.filter((k) => k.state !== 'stuck' || k.t > 0);

    // --- ovens ---------------------------------------------------------------
    for (const oven of this.ovens) {
      if (Math.abs(oven.x - turkey.x) > 1100) continue;
      oven.t += dt;
      if (oven.t >= OVEN_PHASE_SECONDS[oven.phase]) {
        oven.t = 0;
        oven.phase = oven.phase === 'idle' ? 'warn' : oven.phase === 'warn' ? 'burst' : 'idle';
        if (oven.phase === 'burst' && Math.abs(oven.x - turkey.x) < 900) {
          game.sound.flameWhoosh();
        }
      }
      if (oven.phase === 'burst') {
        const flameReach = oven.x - 44 - oven.flameLen;
        const inFlame = turkey.x > flameReach && turkey.x < oven.x - 26;
        const lowEnough = turkey.y > GROUND_Y - 58;
        if (inFlame && lowEnough && !turkey.hidden) game.onHazardHit('oven');
      }
    }

    // --- corn pickups ----------------------------------------------------------
    for (const corn of this.corns) {
      if (corn.taken) continue;
      const cornY = GROUND_Y - 24 + corn.yOff;
      const turkeyChestY = turkey.y - 28;
      if (Math.abs(turkey.x - corn.x) < 30 && Math.abs(turkeyChestY - cornY) < 46) {
        corn.taken = true;
        game.onCornPickup();
      }
    }
  }

  draw(ctx, camX, time) {
    const onScreen = (wx, pad = 150) => wx - camX > -pad && wx - camX < VIEW_W + pad;

    if (onScreen(GOAL_X, 260)) drawGate(ctx, GOAL_X - camX, GROUND_Y, time);

    for (const oven of this.ovens) {
      if (onScreen(oven.x)) drawOven(ctx, oven.x - camX, GROUND_Y, oven, time);
    }
    for (const spot of this.spots) {
      if (onScreen(spot.x)) drawHidingSpot(ctx, spot.kind, spot.x - camX, GROUND_Y);
    }
    for (const corn of this.corns) {
      if (corn.taken || !onScreen(corn.x, 60)) continue;
      const bob = Math.sin(time * 3 + corn.phase) * 3;
      drawCorn(ctx, corn.x - camX, GROUND_Y - 24 + corn.yOff + bob, Math.sin(time * 2 + corn.phase) * 0.12);
    }
    for (const knife of this.knives) {
      if (!onScreen(knife.x, 60)) continue;
      const sx = knife.x - camX;
      if (knife.state === 'warn') {
        drawKnifeWarning(ctx, sx, GROUND_Y, time);
        drawKnife(ctx, sx, 26 + Math.sin(time * 30) * 1.5, 0);
      } else if (knife.state === 'fall') {
        drawKnife(ctx, sx, knife.y - 20, 0);
      } else {
        ctx.save();
        ctx.globalAlpha = Math.min(1, knife.t * 2.4);
        drawKnife(ctx, sx, knife.y - 12, 0.5);
        ctx.restore();
      }
    }
  }

  // When the turkey is hidden, the spot it hides behind is redrawn over it
  // so the bird visually vanishes behind the bale / crate / sack.
  drawHidingCover(ctx, turkey, camX) {
    if (turkey.hiddenSpot) {
      drawHidingSpot(ctx, turkey.hiddenSpot.kind, turkey.hiddenSpot.x - camX, GROUND_Y);
    }
  }
}
