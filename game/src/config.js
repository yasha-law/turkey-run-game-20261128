// config.js — every shared constant for Gobble Run lives here: geometry,
// pacing, the stage table and the autumn palette. Other modules import from
// this file instead of hard-coding numbers of their own.

export const VIEW_W = 960;
export const VIEW_H = 540;

// The ground line: the y coordinate (in view pixels) where feet rest.
export const GROUND_Y = 462;

// World scale: the whole escape is measured in metres, the world in pixels.
export const PX_PER_METER = 40;
export const GOAL_METERS = 1200;
export const GOAL_X = GOAL_METERS * PX_PER_METER;

export const GRAVITY = 1900;

export const START_LIVES = 3;

// Turkey pacing (pixels per second).
export const TURKEY_SPEED_SLOW = 165;
export const TURKEY_SPEED_CRUISE = 262;
export const TURKEY_SPEED_DASH = 342;
export const TURKEY_JUMP_VELOCITY = -800;

// Farmer pacing: he starts a touch slower than the turkey's cruise speed
// and gains a steady speed bonus the longer the chase runs, capped per
// stage so later stages press harder. Every cap stays below the turkey's
// dash speed (342), so a dashing turkey can always hold the gap — the
// pressure comes from his lunges and the hazards, never from a chase the
// player mathematically cannot win.
export const FARMER_BASE_SPEED = 232;
export const FARMER_SPEED_RAMP = 1.35; // extra px/s gained per second of chase
export const FARMER_LUNGE_RANGE = 118;
export const FARMER_CATCH_GAP = 30;

// Knife rain cadence per stage (seconds between drops, randomised ±35%).
export const KNIFE_INTERVAL = { farmyard: 3.1, barn: 2.4, kitchen: 1.8 };

// The three stages of the escape, in order, by distance in metres.
export const STAGES = [
  {
    id: 'farmyard',
    name: 'The Farmyard',
    from: 0,
    to: 400,
    farmerCap: 302,
    sky: ['#ffd98a', '#ffb45e', '#f08a3c'],
    ground: '#b5722f',
    groundDark: '#96581f',
  },
  {
    id: 'barn',
    name: 'The Barn',
    from: 400,
    to: 800,
    farmerCap: 326,
    sky: ['#8a4b26', '#6e3418', '#53230d'],
    ground: '#7c4a21',
    groundDark: '#613712',
  },
  {
    id: 'kitchen',
    name: 'The Kitchen',
    from: 800,
    to: 1200,
    farmerCap: 334,
    sky: ['#5d6672', '#454e5a', '#333b45'],
    ground: '#8d9299',
    groundDark: '#6f747b',
  },
];

export function stageAt(meters) {
  for (const stage of STAGES) {
    if (meters < stage.to) return stage;
  }
  return STAGES[STAGES.length - 1];
}

export function stageIndexAt(meters) {
  return STAGES.indexOf(stageAt(meters));
}

// The autumn palette every sprite draws from.
export const INK = '#3a1f0d';
export const CREAM = '#fdf3d8';
export const PUMPKIN = '#e8762c';
export const RUST = '#c24914';
export const BARN_RED = '#a52a1d';
export const LEAF_GOLD = '#f6c453';
export const TURKEY_BODY = '#8a5a2b';
export const TURKEY_DARK = '#5f3a17';
export const TURKEY_CREAM = '#e8c07a';
export const WATTLE_RED = '#d23b2e';
export const FARMER_SHIRT = '#b3402a';
export const FARMER_DENIM = '#33526e';
export const STRAW = '#e9c46a';
