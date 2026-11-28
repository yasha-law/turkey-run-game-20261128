// farmer.js — the chaser. A small state machine:
//
//   chase    run at the turkey; speed ramps up over time (stage-capped)
//   windup   close enough to strike: crouch, flash "!", get ready
//   lunge    a short fast dash with the net out — jump it or lose ground
//   tired    brief breather after a lunge
//   search   the turkey ducked into a hiding spot: stop at the spot and
//            scan left/right with a "?" while the turkey stays hidden
//   confused the trail is lost: jog back the way he came, slowly, then
//            pick the chase up again with his speed bonus knocked down
//
// Catch rule: his hands reach the turkey's x while the turkey is visible
// and low enough to grab (not mid-jump over the swing).

import {
  GROUND_Y, PX_PER_METER,
  FARMER_BASE_SPEED, FARMER_SPEED_RAMP, FARMER_LUNGE_RANGE, FARMER_CATCH_GAP,
  stageAt,
} from './config.js';
import { drawFarmer } from './sprites.js';

export class Farmer {
  constructor() {
    this.reset(-90);
  }

  reset(startX) {
    this.x = startX;
    this.state = 'chase';
    this.stateT = 0;
    this.runPhase = 0;
    this.speedBonus = 0;
    this.lungeCooldown = 1.4;
    this.searchSpot = null;
    this.lookDir = 1;
    this.lookTimer = 0;
    this.mark = null;
  }

  get gapToTurkey() {
    return this.lastGap;
  }

  // Returns 'caught' on the frame he grabs the turkey, else null.
  update(dt, turkey, elapsed, sound) {
    this.stateT += dt;
    this.lastGap = turkey.x - this.x;
    const meters = turkey.x / PX_PER_METER;
    const cap = stageAt(meters).farmerCap;
    let moveSpeed = 0;

    switch (this.state) {
      case 'chase': {
        this.speedBonus = Math.min(cap - FARMER_BASE_SPEED, this.speedBonus + FARMER_SPEED_RAMP * dt);
        moveSpeed = FARMER_BASE_SPEED + this.speedBonus;
        // Gentle rubber-banding: never let the chase fully deflate.
        if (this.lastGap > 520) moveSpeed += 46;
        this.mark = this.lastGap < 190 ? '!' : null;
        this.lungeCooldown -= dt;
        if (turkey.hidden && turkey.hiddenSpot) {
          this.beginSearch(turkey.hiddenSpot);
        } else if (this.lastGap < FARMER_LUNGE_RANGE && this.lungeCooldown <= 0) {
          this.state = 'windup';
          this.stateT = 0;
          this.mark = '!';
        }
        break;
      }
      case 'windup': {
        moveSpeed = 40;
        this.mark = '!';
        if (this.stateT > 0.32) {
          this.state = 'lunge';
          this.stateT = 0;
        }
        break;
      }
      case 'lunge': {
        moveSpeed = 545;
        this.mark = '!';
        if (this.stateT > 0.42) {
          this.state = 'tired';
          this.stateT = 0;
          this.mark = null;
          this.lungeCooldown = 2.3;
        }
        break;
      }
      case 'tired': {
        moveSpeed = 120;
        if (this.stateT > 0.55) {
          this.state = 'chase';
          this.stateT = 0;
        }
        break;
      }
      case 'search': {
        moveSpeed = 0;
        this.mark = '?';
        // Trudge up to the hiding spot, then scan.
        const spotFront = this.searchSpot.x - this.searchSpot.w / 2 - 16;
        if (this.x < spotFront) {
          moveSpeed = 150;
        } else {
          this.lookTimer -= dt;
          if (this.lookTimer <= 0) {
            this.lookTimer = 0.55;
            this.lookDir = this.lookDir === 1 ? -1 : 1;
          }
        }
        // If the turkey breaks cover right next to him, the search is over.
        if (!turkey.hidden && this.lastGap < 130 && this.x >= spotFront - 4) {
          this.state = 'chase';
          this.stateT = 0;
          this.mark = '!';
          this.searchSpot = null;
        } else if (this.stateT > 2.1 && this.x >= spotFront - 4) {
          // Trail lost: he gives up and jogs back, speed bonus knocked down.
          this.state = 'confused';
          this.stateT = 0;
          this.speedBonus = Math.max(0, this.speedBonus * 0.35);
          this.searchSpot = null;
        }
        break;
      }
      case 'confused': {
        moveSpeed = -95; // back the way he came, scratching his head
        this.mark = '?';
        if (this.stateT > 1.9) {
          this.state = 'chase';
          this.stateT = 0;
          this.mark = null;
        }
        break;
      }
      default:
        break;
    }

    this.x += moveSpeed * dt;
    if (moveSpeed > 30) this.runPhase += dt * (moveSpeed / 15);

    // --- the grab ----------------------------------------------------------
    const turkeyLowEnough = turkey.y > GROUND_Y - 58;
    const canGrab =
      this.state !== 'search' &&
      this.state !== 'confused' &&
      !turkey.hidden &&
      turkeyLowEnough;
    if (canGrab && this.lastGap <= FARMER_CATCH_GAP && this.lastGap > -46) {
      return 'caught';
    }
    return null;
  }

  beginSearch(spot) {
    this.state = 'search';
    this.stateT = 0;
    this.searchSpot = spot;
    this.lookDir = 1;
    this.lookTimer = 0.4;
    this.mark = '?';
  }

  draw(ctx, camX) {
    const poseByState = {
      chase: 'run',
      windup: 'windup',
      lunge: 'lunge',
      tired: 'run',
      search: 'search',
      confused: 'confused',
    };
    drawFarmer(ctx, this.x - camX, GROUND_Y, {
      phase: this.runPhase,
      pose: poseByState[this.state],
      lookDir: this.lookDir,
      mark: this.mark,
      markBounce: this.stateT,
    });
  }
}
