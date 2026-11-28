// turkey.js — the player character: movement, jumping, ducking, hiding,
// damage and the little panic details (sweat drops, squash & stretch).
//
// The turkey lives in world coordinates. `x` is its centre, `y` is where
// its feet are (GROUND_Y when standing). Hiding is resolved here because
// it is a property of the turkey's pose: ducking + on the ground + inside
// a hiding spot's span means the farmer cannot see it.

import {
  GROUND_Y, GRAVITY,
  TURKEY_SPEED_SLOW, TURKEY_SPEED_CRUISE, TURKEY_SPEED_DASH,
  TURKEY_JUMP_VELOCITY, START_LIVES,
} from './config.js';
import { drawTurkey, drawSweatDrop } from './sprites.js';

const DUCK_KEYS = ['ArrowDown', 'KeyS'];
const LEFT_KEYS = ['ArrowLeft', 'KeyA'];
const RIGHT_KEYS = ['ArrowRight', 'KeyD'];
const JUMP_KEYS = ['ArrowUp', 'KeyW', 'Space'];

export class Turkey {
  constructor() {
    this.reset(120);
  }

  reset(startX) {
    this.x = startX;
    this.y = GROUND_Y;
    this.vy = 0;
    this.currentSpeed = TURKEY_SPEED_CRUISE;
    this.onGround = true;
    this.ducking = false;
    this.hidden = false;
    this.hiddenSpot = null;
    this.lives = START_LIVES;
    this.invincible = 0;
    this.runPhase = 0;
    this.squash = 1;
    this.wasAirborne = false;
    this.sweat = []; // {x, y, vx, vy, life}
    this.sweatTimer = 0;
  }

  get speed() {
    return this.currentSpeed;
  }

  update(dt, input, world, farmerGap, sound) {
    // --- horizontal speed from input -------------------------------------
    let target = TURKEY_SPEED_CRUISE;
    if (input.held(...LEFT_KEYS)) target = TURKEY_SPEED_SLOW;
    if (input.held(...RIGHT_KEYS)) target = TURKEY_SPEED_DASH;
    this.ducking = this.onGround && input.held(...DUCK_KEYS);
    if (this.ducking) target = 0;
    this.currentSpeed = target;
    this.x += target * dt;
    if (target > 0) this.runPhase += dt * (target / 16);

    // --- jumping ----------------------------------------------------------
    if (this.onGround && !this.ducking && input.pressed(...JUMP_KEYS)) {
      this.vy = TURKEY_JUMP_VELOCITY;
      this.onGround = false;
      this.squash = 1.22; // stretch up off the ground
      sound.jumpSound();
    }
    if (!this.onGround) {
      this.vy += GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.onGround = true;
        this.squash = 0.72; // squash on landing
        sound.landThud();
      }
    }
    // Squash & stretch relaxes back to neutral.
    this.squash += (1 - this.squash) * Math.min(1, dt * 11);

    // --- hiding ------------------------------------------------------------
    const spot = world.spotAt(this.x);
    const nowHidden = this.ducking && this.onGround && spot !== null;
    if (nowHidden && !this.hidden) sound.hiddenChime();
    this.hidden = nowHidden;
    this.hiddenSpot = nowHidden ? spot : null;

    // --- timers ------------------------------------------------------------
    if (this.invincible > 0) this.invincible -= dt;

    // --- sweat drops when the farmer is breathing down our neck ------------
    if (farmerGap < 175 && farmerGap > -20) {
      this.sweatTimer -= dt;
      if (this.sweatTimer <= 0) {
        this.sweatTimer = 0.14;
        this.sweat.push({
          x: this.x - 16 - Math.random() * 8,
          y: this.y - 46 - Math.random() * 8,
          vx: -60 - Math.random() * 50,
          vy: -30 - Math.random() * 40,
          life: 0.55,
        });
      }
    }
    for (const drop of this.sweat) {
      drop.x += drop.vx * dt;
      drop.y += drop.vy * dt;
      drop.vy += 300 * dt;
      drop.life -= dt;
    }
    this.sweat = this.sweat.filter((d) => d.life > 0);
  }

  // Take one hit. Returns 'blocked' while invincible (no life lost),
  // 'hurt' when a life was lost, or 'died' when it was the last one.
  hurt(sound) {
    if (this.invincible > 0) return 'blocked';
    this.lives -= 1;
    this.invincible = 1.6;
    sound.squawk();
    return this.lives <= 0 ? 'died' : 'hurt';
  }

  draw(ctx, camX) {
    // Invincibility flicker: skip every other slice of time.
    if (this.invincible > 0 && Math.floor(this.invincible * 14) % 2 === 0) {
      // still draw sweat, just not the body
    } else {
      drawTurkey(ctx, this.x - camX, this.y, {
        duck: this.ducking,
        phase: this.runPhase,
        airborne: !this.onGround,
        squash: this.squash,
      });
    }
    for (const drop of this.sweat) {
      drawSweatDrop(ctx, drop.x - camX, drop.y, Math.min(1, drop.life * 2.4));
    }
  }
}
