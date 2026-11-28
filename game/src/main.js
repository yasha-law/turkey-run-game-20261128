// main.js — Gobble Run's conductor: owns the canvas, the state machine
// (title → playing ⇄ paused → caught / escaped), the camera, screen shake
// and scoring, and wires input, audio, world, turkey and farmer together
// once per animation frame.

import {
  VIEW_W, GOAL_X, PX_PER_METER, STAGES, stageAt, stageIndexAt,
} from './config.js';
import { Input } from './input.js';
import { SoundEngine } from './audio.js';
import { Turkey } from './turkey.js';
import { Farmer } from './farmer.js';
import { World } from './world.js';
import { drawBackdrop } from './sprites.js';
import { drawHUD } from './hud.js';
import {
  drawTitleScreen, drawEndScreen, drawPausedOverlay, makeButton, pointInButton,
} from './screens.js';

const CORN_POINTS = 25;
const CAMERA_LEAD = 300; // turkey sits this many px from the left edge

class Game {
  constructor(canvas) {
    this.ctx = canvas.getContext('2d');
    this.input = new Input(canvas);
    this.sound = new SoundEngine();
    this.turkey = new Turkey();
    this.farmer = new Farmer();
    this.world = new World();

    this.state = 'title';
    this.time = 0;
    this.lastTs = 0;
    this.shake = 0;
    this.resetRun();

    this.startButton = makeButton('start', VIEW_W / 2 - 135, 246, 270, 56, 'START THE ESCAPE');
    this.restartButton = makeButton('restart', VIEW_W / 2 - 110, 400, 220, 46, 'RUN AGAIN');
  }

  resetRun() {
    this.turkey.reset(120);
    this.farmer.reset(-90);
    this.world.reset();
    this.corn = 0;
    this.elapsed = 0;
    this.lastStageIndex = 0;
    this.banner = STAGES[0].name;
    this.bannerT = 0; // armed when a run actually starts
    this.shake = 0;
  }

  get meters() {
    return Math.max(0, (this.turkey.x - 120) / PX_PER_METER + 3);
  }

  get score() {
    return this.corn * CORN_POINTS + Math.floor(this.meters);
  }

  start() {
    this.sound.ensure();
    this.resetRun();
    this.state = 'playing';
    this.bannerT = 2.2;
    this.sound.startMusic();
    this.sound.gobble();
  }

  endRun(escaped) {
    this.state = escaped ? 'escaped' : 'caught';
    this.sound.stopMusic();
    if (escaped) this.sound.escapeArpeggio();
    else this.sound.alarmSting();
    // Personal best, kept in the browser so it survives between runs.
    this.best = 0;
    this.newBest = false;
    try {
      this.best = Number(localStorage.getItem('gobbleRunBest')) || 0;
      if (this.score > this.best) {
        this.best = this.score;
        this.newBest = true;
        localStorage.setItem('gobbleRunBest', String(this.best));
      }
    } catch {
      this.best = this.score; // storage unavailable: show this run as the mark
      this.newBest = false;
    }
  }

  // --- callbacks used by world.js -----------------------------------------
  onCornPickup() {
    this.corn += 1;
    this.sound.pickupChime();
  }

  onHazardHit() {
    const outcome = this.turkey.hurt(this.sound);
    if (outcome === 'blocked') return; // still invincible: no shake, no shove
    this.shake = 0.42;
    this.turkey.x += 24; // knocked forward, away from the danger
    if (outcome === 'died') this.endRun(false);
  }

  // --- per-frame ------------------------------------------------------------
  frame(ts) {
    const dt = Math.min(0.05, this.lastTs ? (ts - this.lastTs) / 1000 : 0.016);
    this.lastTs = ts;
    this.time += dt;
    this.update(dt);
    this.render();
    this.input.endFrame();
    requestAnimationFrame((next) => this.frame(next));
  }

  update(dt) {
    if (this.input.pressed('KeyM')) this.sound.toggleMuted();
    const clicks = this.input.takeClicks();
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt);

    switch (this.state) {
      case 'title': {
        const hitStart = clicks.some((c) => pointInButton(c.x, c.y, this.startButton));
        if (hitStart || this.input.pressed('Enter')) this.start();
        break;
      }
      case 'playing': {
        this.elapsed += dt;
        if (this.bannerT > 0) this.bannerT -= dt;

        const gapBefore = this.turkey.x - this.farmer.x;
        this.turkey.update(dt, this.input, this.world, gapBefore, this.sound);
        const verdict = this.farmer.update(dt, this.turkey, this.elapsed, this.sound);
        if (verdict === 'caught') {
          this.endRun(false);
          break;
        }
        this.world.update(dt, this.turkey, this);

        const stageIdx = stageIndexAt(this.meters);
        if (stageIdx !== this.lastStageIndex) {
          this.lastStageIndex = stageIdx;
          this.banner = STAGES[stageIdx].name;
          this.bannerT = 2.2;
          this.sound.gobble();
        }

        if (this.turkey.x >= GOAL_X) {
          this.endRun(true);
          break;
        }
        if (this.input.pressed('KeyP', 'Escape')) {
          this.state = 'paused';
          this.sound.stopMusic();
        }
        break;
      }
      case 'paused': {
        if (this.input.pressed('KeyP', 'Escape')) {
          this.state = 'playing';
          this.sound.startMusic();
        }
        break;
      }
      case 'caught':
      case 'escaped': {
        const hitRestart = clicks.some((c) => pointInButton(c.x, c.y, this.restartButton));
        if (hitRestart || this.input.pressed('KeyR', 'Enter')) this.start();
        break;
      }
      default:
        break;
    }

    this.sound.update(dt);
  }

  render() {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0) {
      const mag = this.shake * 13;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    if (this.state === 'title') {
      drawTitleScreen(ctx, {
        time: this.time,
        stage: STAGES[0],
        buttons: [this.startButton],
        mouse: { x: this.input.mouseX, y: this.input.mouseY },
      });
      ctx.restore();
      return;
    }

    const camX = Math.max(0, this.turkey.x - CAMERA_LEAD);
    const stage = stageAt(this.meters);
    drawBackdrop(ctx, stage, camX, this.time);
    this.world.draw(ctx, camX, this.time);
    this.farmer.draw(ctx, camX);
    this.turkey.draw(ctx, camX);
    this.world.drawHidingCover(ctx, this.turkey, camX);

    drawHUD(ctx, {
      lives: this.turkey.lives,
      score: this.score,
      corn: this.corn,
      meters: this.meters,
      stage,
      muted: this.sound.muted,
      banner: this.banner,
      bannerT: this.bannerT,
    });

    if (this.state === 'paused') drawPausedOverlay(ctx);
    if (this.state === 'caught' || this.state === 'escaped') {
      drawEndScreen(ctx, {
        escaped: this.state === 'escaped',
        score: this.score,
        best: this.best || this.score,
        newBest: Boolean(this.newBest),
        meters: this.meters,
        corn: this.corn,
        seconds: this.elapsed,
        buttons: [this.restartButton],
        mouse: { x: this.input.mouseX, y: this.input.mouseY },
        time: this.time,
      });
    }
    ctx.restore();
  }
}

const canvas = document.getElementById('game');
const game = new Game(canvas);
requestAnimationFrame((ts) => game.frame(ts));
