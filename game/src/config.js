// Every tuning number and colour for Turkey Run, in one place. The playfield is a
// fixed 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size. The turkey runs right through three places:
// the farmyard, the barn and the kitchen, and the farmer chases from the left.

export const FIELD = { width: 1280, height: 720, groundY: 624 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** The run's base speed in pixels a second, and how much faster it gets per stage. */
export const RUN = { base: 330, perStage: 55, dash: 620, dashTime: 0.45 };

export const TURKEY = {
  x: 250,
  width: 64,
  height: 58,
  jumpSpeed: 980,
  gravity: 2600,
  slideTime: 0.55,
  stumbleTime: 0.7,
};

export const FARMER = {
  width: 76,
  height: 108,
  /** How far behind the turkey he starts, in pixels. */
  startGap: 260,
  /** The gap at which he catches the turkey. */
  catchGap: 58,
  /** How fast he closes the gap when the turkey stumbles, px/s. */
  chaseSpeed: 130,
  /** How fast the gap re-opens while the turkey runs clean, px/s. */
  fallBack: 55,
};

export const LIVES = 3;

/** Distance in metres at which each stage begins; the last is the escape. */
export const STAGES = [
  { name: 'The Farmyard', at: 0, tint: 'farm' },
  { name: 'The Barn', at: 420, tint: 'barn' },
  { name: 'The Kitchen', at: 900, tint: 'kitchen' },
];
/** Reaching this distance means the turkey is free. */
export const ESCAPE_AT = 1500;

/** Obstacles: fences and hay bales to jump, knives to dodge, the oven to clear. */
export const OBSTACLE = {
  fence: { width: 26, height: 74 },
  hay: { width: 84, height: 62 },
  knife: { width: 30, height: 64 },
  oven: { width: 150, height: 132 },
  /** Seconds between spawns at stage 1, shrinking as the run goes on. */
  interval: 1.05,
  intervalMin: 0.5,
  intervalPerMetre: 0.00045,
  /** Falling knives only start once the run passes this distance. */
  knivesFrom: 380,
  knifeFall: 520,
};

/** Pickups: corn for points, pie for a feast. */
export const PICKUP = {
  corn: { size: 30, points: 10 },
  pie: { size: 34, points: 25 },
  interval: 1.6,
  intervalJitter: 0.9,
  height: 96,
};

/** Points per metre run, and per near miss. */
export const SCORE = { perMetre: 1, nearMiss: 5 };

/** How many things can exist at once; the pools are allocated once, at boot. */
export const POOL_OBSTACLES = 24;
export const POOL_PICKUPS = 16;
export const POOL_PARTICLES = 90;

/** The best distance, kept across visits. */
export const BEST_KEY = 'turkey-run-best';

export const PALETTE = {
  backdrop: '#1a120b',
  skyFarm: ['#f7b733', '#fc4a1a'],
  skyBarn: ['#8e4d2a', '#3d1e12'],
  skyKitchen: ['#5b2a3a', '#1e0f1a'],
  groundFarm: '#7a5230',
  groundBarn: '#4a2f1d',
  groundKitchen: '#3a2a33',
  grassFarm: '#7fae3f',
  grassBarn: '#6b7a2e',
  grassKitchen: '#5a4a3a',
  turkeyBody: '#8a5a2e',
  turkeyWing: '#6e4520',
  turkeyHead: '#a06a35',
  turkeyWattle: '#d33a2c',
  turkeyBeak: '#f2a541',
  turkeyTail: ['#7a3f1d', '#a86a2a', '#c98f3f'],
  farmerShirt: '#3f6fb5',
  farmerPants: '#4a3a28',
  farmerHat: '#e8c85a',
  farmerSkin: '#e8b88a',
  ovenBody: '#5a5f6b',
  ovenFire: '#ff7a1a',
  ovenFireHot: '#ffd23f',
  knifeBlade: '#dfe6ee',
  knifeHandle: '#5a2e1a',
  corn: '#ffd23f',
  cornHusk: '#5da83f',
  pie: '#e89a4a',
  fence: '#8a6a42',
  hay: '#d9a441',
  hayDark: '#b9822e',
  hudText: '#fff3d6',
  hudShadow: '#2a1608',
  panel: '#2a1a10',
  panelEdge: '#f2a541',
  button: '#d33a2c',
  buttonText: '#fff3d6',
};
