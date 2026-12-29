export type GameModeId = 0 | 1 | 2 | 3 | 4 | 5;

export type OutfitId = 'clasico' | 'granjero' | 'gala';

export type PlayModeId = 'normal' | 'challenge' | 'speedrun';

export type RankId = 'BRONCE' | 'PLATA' | 'ORO';

export type AppScreenState = 'title' | 'playing' | 'paused' | 'cine' | 'win' | 'gameover';

export type BlockType = 'ground' | 'brush' | 'shelf' | 'fence' | 'chair' | 'dirt' | 'floor' | 'wall';

export type ItemType = 'star' | 'mate' | 'trike' | 'shovel' | 'shark' | 'moto' | 'secret';

export type PlayerAnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'fall'
  | 'land'
  | 'hurt'
  | 'ability'
  | 'dash'
  | 'dig'
  | 'doubleJump'
  | 'ride'
  | 'victory'
  | 'defeat';

export interface Block {
  x: number;
  y: number;
  w: number;
  h: number;
  t: BlockType;
}

export interface CollectibleItem {
  x: number;
  y: number;
  w: number;
  h: number;
  t: ItemType;
  got: boolean;
  secretId?: string;
}

export interface Hazard {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Ramp {
  x: number;
  w: number;
  y0: number;
  y1: number;
}

export interface MovingPlatform {
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
  ax: number;
  ay: number;
  ph: number;
  t: number;
  dx: number;
  dy: number;
}

export interface Swing {
  ax: number;
  ay: number;
  len: number;
  a: number;
  v: number;
}

export interface Checkpoint {
  x: number;
  on: boolean;
}

export interface GoalZone {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  kind: 'dust' | 'ring' | 'heart' | 'spark';
}

export interface LevelData {
  n: number;
  name: string;
  width: number;
  blocks: Block[];
  items: CollectibleItem[];
  swings: Swing[];
  hazards: Hazard[];
  ramps: Ramp[];
  movers: MovingPlatform[];
  cp: Checkpoint;
  goal: GoalZone;
  total: number;
  bank?: number;
  secretId?: string;
}

export interface FlyAssist {
  from: Swing;
  t: number;
  vx: number;
  vy: number;
}

export type PlayerActionKind = 'none' | 'dig' | 'dash' | 'roar' | 'motoBoost' | 'mateBoost';

export interface PlayerState {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  face: 1 | -1;
  ground: boolean;
  coyote: number;
  mode: GameModeId;
  mt: number;
  dbl: boolean;
  pound: boolean;
  hp: number;
  maxHp: number;
  inv: number;
  ride: Swing | null;
  cool: number;
  launch: boolean;
  fly: FlyAssist | null;
  on: MovingPlatform | null;
  safe: number;
  scaleX: number;
  scaleY: number;
  walkDist: number;
  hurtFlash: number;
  actionAnim: number;
  actionKind: PlayerActionKind;
  dashTimer: number;
  wheelie: number;
  motoRevCool: number;
  landTimer: number;
  doubleJumpTimer: number;
  animState: PlayerAnimState;
}

export interface InputState {
  left: boolean;
  right: boolean;
  jump: boolean;
  act: boolean;
  down: boolean;
  jumpBuf: number;
  jumpReleased: boolean;
  actPressed: boolean;
}

export interface EndingState {
  t: number;
  all: number;
  phase: 'run' | 'hug' | 'food' | 'eat';
  crouch: number;
  shout: number;
}

export type SimEventType =
  | 'jump'
  | 'doubleJump'
  | 'land'
  | 'bounce'
  | 'star'
  | 'secret'
  | 'mate'
  | 'costume'
  | 'smash'
  | 'dig'
  | 'dash'
  | 'roar'
  | 'mateBoost'
  | 'motoPickup'
  | 'motoRev'
  | 'motoPurr'
  | 'poundLand'
  | 'hurt'
  | 'checkpoint'
  | 'startEnding'
  | 'gameOver'
  | 'hug'
  | 'shout'
  | 'chomp'
  | 'finish';

export interface SimEvent {
  type: SimEventType;
  x?: number;
  y?: number;
  color?: string;
  count?: number;
  kind?: Particle['kind'];
  secretId?: string;
  mode?: GameModeId;
}

export type TouchHandedness = 'right' | 'left';

export interface UserSettings {
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  ambienceEnabled: boolean;
  hapticsEnabled: boolean;
  touchScale: number; // 0.8..1.25
  touchOpacity: number; // 0.45..1.0
  touchOffsetY: number; // 0..40 px extra lift
  touchHandedness: TouchHandedness;
}

export interface PlayerStats {
  totalPlaySeconds: number;
  levelsCompleted: number;
  starsCollected: number;
  deaths: number;
  distanceMeters: number;
  sessions: number;
  bestTimes: Record<number, number>;
  bestScores: Record<number, number>;
  bestStars: Record<number, number>;
  usedModes: GameModeId[];
  challengeClears: number[];
  noDamageClears: number[];
}

export interface SaveData {
  schemaVersion: number;
  unlocked: number;
  lastLevel: number;
  playMode: PlayModeId;
  best: Record<number, RankId>;
  muted: boolean;
  music: boolean;
  outfit: OutfitId;
  settings: UserSettings;
  stats: PlayerStats;
  achievements: string[];
  discoveredSecrets: string[];
}

export interface HudSnapshot {
  screen: AppScreenState;
  level: number;
  levelName: string;
  playMode: PlayModeId;
  hp: number;
  maxHp: number;
  stars: number;
  totalStars: number;
  score: number;
  mode: GameModeId;
  modeSeconds: number;
  modeMaxSeconds: number;
  elapsedSeconds: number;
  checkpointOn: boolean;
  secretFoundInRun: boolean;
  rank?: RankId;
  clearSeconds?: number;
  isNewBestTime?: boolean;
  newAchievements?: string[];
  hitstop?: number;
}

export interface LevelTheme {
  sky: [string, string];
  ground: string;
  edge: string;
  sun: string;
  bgKey?: 'camino' | 'patio' | 'plaza';
}

export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 540;
export const FIXED_STEP_MS = 1000 / 60;
export const MAX_STEPS_PER_FRAME = 4;
export const CAMERA_ZOOM = 1.3;
export const SAVE_SCHEMA_VERSION = 2;

export const MODE_NAMES: Record<GameModeId, string> = {
  0: 'ESTÁNDAR',
  1: 'TRICICLO',
  2: 'PALA',
  3: 'MATE',
  4: 'DINO-TIBURÓN',
  5: 'MOTO ROJA',
};

export const MODE_DESCRIPTIONS: Record<GameModeId, string> = {
  0: 'Explorador ágil',
  1: 'Embestida turbo · Rompe arbustos y cercas',
  2: 'Cava tierra con PODER o golpe aéreo',
  3: 'Súper velocidad, salto e impulso · +1 ♥',
  4: 'Doble salto, mordida e inmune a pinchos',
  5: '¡Súper Moto Eléctrica Roja! Turbo ¡Brrrr brrrr!',
};

export const MODE_ACTION_LABELS: Record<GameModeId, string> = {
  0: 'PODER',
  1: 'TURBO',
  2: 'CAVAR',
  3: 'IMPULSO',
  4: 'RUGIR',
  5: '¡BRRRR!',
};

export const LEVEL_NAMES = [
  'El Camino',
  'El Patio',
  'La Plaza',
  'La Playa',
  'El Bosque',
  'La Fiesta',
] as const;

export const LEVEL_COUNT = LEVEL_NAMES.length;
