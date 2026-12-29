import {
  Block,
  CAMERA_ZOOM,
  EndingState,
  FlyAssist,
  GAME_HEIGHT,
  GAME_WIDTH,
  GameModeId,
  InputState,
  LevelData,
  Particle,
  PlayModeId,
  PlayerAnimState,
  PlayerState,
  Ramp,
  RankId,
  SimEvent,
  Swing,
} from './types';

export interface RectLike {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface SimulationState {
  level: LevelData;
  player: PlayerState;
  playMode: PlayModeId;
  seed: number;
  rngState: number;
  cam: number;
  stars: number;
  score: number;
  time: number;
  frame: number;
  trauma: number;
  hitstop: number;
  damageTaken: number;
  distancePx: number;
  secretFoundId: string | null;
  ending: EndingState | null;
  status: 'playing' | 'cine' | 'win' | 'gameover';
}

/**
 * Deterministic Mulberry32 PRNG step for reproducible physics & particle testing.
 */
export function nextSimRandom(sim: SimulationState): number {
  let t = (sim.rngState + 0x6d2b79f5) | 0;
  sim.rngState = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export class ParticlePool {
  readonly items: Particle[];
  private cursor = 0;

  constructor(capacity = 200) {
    this.items = Array.from({ length: capacity }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      color: '#ffffff',
      size: 5,
      kind: 'dust',
    }));
  }

  clear(): void {
    for (let i = 0; i < this.items.length; i++) {
      this.items[i].active = false;
    }
  }

  spawn(
    x: number,
    y: number,
    vx: number,
    vy: number,
    life: number,
    color: string,
    kind: Particle['kind'] = 'dust',
    size = 5
  ): void {
    const p = this.items[this.cursor];
    this.cursor = (this.cursor + 1) % this.items.length;
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.life = life;
    p.maxLife = life;
    p.color = color;
    p.kind = kind;
    p.size = size;
  }

  burst(x: number, y: number, color: string, count = 10, rng: () => number = Math.random): void {
    for (let i = 0; i < count; i++) {
      this.spawn(
        x,
        y,
        (rng() - 0.5) * 5.2,
        -rng() * 4.4 - 0.5,
        24 + Math.floor(rng() * 12),
        color,
        'dust',
        4 + rng() * 3
      );
    }
  }

  step(): void {
    for (let i = 0; i < this.items.length; i++) {
      const p = this.items[i];
      if (!p.active) continue;
      p.x += p.vx;
      p.y += p.vy;
      if (p.kind === 'dust' || p.kind === 'spark') {
        p.vy += 0.24;
      } else if (p.kind === 'heart') {
        p.vy *= 0.98;
      }
      p.life--;
      if (p.life <= 0) {
        p.active = false;
      }
    }
  }
}

export function createPlayer(spawnX = 200, playMode: PlayModeId = 'normal'): PlayerState {
  const maxHp = playMode === 'challenge' ? 1 : 3;
  return {
    x: spawnX,
    y: 436,
    w: 30,
    h: 44,
    vx: 0,
    vy: 0,
    face: 1,
    ground: false,
    coyote: 0,
    mode: 0,
    mt: 0,
    dbl: false,
    pound: false,
    hp: maxHp,
    maxHp,
    inv: 0,
    ride: null,
    cool: 0,
    launch: false,
    fly: null,
    on: null,
    safe: spawnX,
    scaleX: 1,
    scaleY: 1,
    walkDist: 0,
    hurtFlash: 0,
    actionAnim: 0,
    actionKind: 'none',
    dashTimer: 0,
    wheelie: 0,
    motoRevCool: 0,
    landTimer: 0,
    doubleJumpTimer: 0,
    animState: 'idle',
  };
}

export function createInput(): InputState {
  return {
    left: false,
    right: false,
    jump: false,
    act: false,
    down: false,
    jumpBuf: 0,
    jumpReleased: false,
    actPressed: false,
  };
}

export function createSimulation(
  level: LevelData,
  initialScore = 0,
  playMode: PlayModeId = 'normal',
  seed = 1337 + level.n * 97
): SimulationState {
  return {
    level,
    player: createPlayer(200, playMode),
    playMode,
    seed,
    rngState: seed | 0,
    cam: 0,
    stars: 0,
    score: initialScore,
    time: 0,
    frame: 0,
    trauma: 0,
    hitstop: 0,
    damageTaken: 0,
    distancePx: 0,
    secretFoundId: null,
    ending: null,
    status: 'playing',
  };
}

export function computePlayerAnimState(sim: SimulationState): PlayerAnimState {
  const P = sim.player;
  if (sim.status === 'gameover' || P.hp <= 0) return 'defeat';
  if (sim.status === 'win' || sim.status === 'cine') return 'victory';
  if (P.hurtFlash > 0) return 'hurt';
  if (P.ride) return 'ride';
  if (P.actionAnim > 0) {
    if (P.actionKind === 'dig') return 'dig';
    if (P.actionKind === 'dash' || P.actionKind === 'motoBoost') return 'dash';
    return 'ability';
  }
  if (P.pound) return 'dig';
  if (P.mode === 1 || P.mode === 5) return 'ride';
  if (!P.ground) {
    if (P.doubleJumpTimer > 0) return 'doubleJump';
    return P.vy < 0 ? 'jump' : 'fall';
  }
  if (P.landTimer > 0) return 'land';
  const speed = Math.abs(P.vx);
  if (speed > 4.4) return 'run';
  if (speed > 0.35) return 'walk';
  return 'idle';
}

export function rectsOverlap(a: RectLike, b: RectLike): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function rampSurfaceY(r: Ramp, cx: number): number {
  return r.y0 + ((r.y1 - r.y0) * (cx - r.x)) / r.w;
}

export function swingSeatPos(s: Swing): { x: number; y: number } {
  return {
    x: s.ax + Math.sin(s.a) * s.len,
    y: s.ay + Math.cos(s.a) * s.len,
  };
}

export function aimSwing(level: LevelData, player: PlayerState, from: Swing): FlyAssist {
  const T = 36;
  const idx = level.swings.indexOf(from);
  const next = idx >= 0 ? level.swings[idx + 1] : undefined;
  let tx = level.bank ?? 2130;
  let ty = 480;
  if (next) {
    let a = next.a;
    let v = next.v;
    for (let i = 0; i < T; i++) {
      v += -(0.0016 / (next.len / 100)) * Math.sin(a);
      a += v;
    }
    tx = next.ax + Math.sin(a) * next.len;
    ty = next.ay + Math.cos(a) * next.len;
  }
  return {
    from,
    t: T + 4,
    vx: (tx - (player.x + player.w / 2)) / T,
    vy: (ty - (player.y + player.h) - 0.21 * T * (T + 1)) / T,
  };
}

export function setPlayerMode(player: PlayerState, mode: GameModeId, durationFrames: number): void {
  player.mode = mode;
  player.mt = durationFrames;
  player.pound = false;
  player.dbl = mode === 4 || mode === 5;
  player.dashTimer = 0;
  player.wheelie = mode === 5 ? 16 : 0;
  if (mode === 0) {
    player.actionAnim = 0;
    player.actionKind = 'none';
  }
}

export function computeRank(stars: number, totalStars: number): RankId {
  if (stars >= totalStars) return 'ORO';
  if (stars >= Math.ceil(totalStars * 0.6)) return 'PLATA';
  return 'BRONCE';
}

export function getTiaX(level: LevelData): number {
  return level.goal.x - 45;
}

export function getMesaX(level: LevelData): number {
  return level.goal.x + 95;
}

export function getModeMaxDurationFrames(mode: GameModeId): number {
  if (mode === 1) return 1080;
  if (mode === 2) return 1200;
  if (mode === 3) return 600;
  if (mode === 4) return 1080;
  if (mode === 5) return 1080;
  return 0;
}

function smashBlock(
  sim: SimulationState,
  block: Block,
  particles: ParticlePool,
  events: SimEvent[]
): void {
  const idx = sim.level.blocks.indexOf(block);
  if (idx < 0) return;
  sim.level.blocks.splice(idx, 1);
  const color = block.t === 'dirt' ? '#b07a35' : block.t === 'fence' ? '#a06a5d' : '#4e6e3a';
  particles.burst(block.x + block.w / 2, block.y + block.h / 2, color, 16, () => nextSimRandom(sim));
  sim.trauma = Math.min(1, sim.trauma + 0.42);
  sim.hitstop = Math.max(sim.hitstop, 3);
  events.push({ type: 'smash', x: block.x + block.w / 2, y: block.y + block.h / 2, color });
}

function triggerShockwave(
  sim: SimulationState,
  particles: ParticlePool,
  events: SimEvent[],
  radiusX = 72
): number {
  const cx = sim.player.x + sim.player.w / 2;
  const fy = sim.player.y + sim.player.h;
  let broken = 0;
  for (const b of [...sim.level.blocks]) {
    if (
      (b.t === 'dirt' || b.t === 'brush' || b.t === 'fence') &&
      b.x - radiusX < cx &&
      b.x + b.w + radiusX > cx &&
      b.y >= sim.player.y - 24 &&
      b.y <= fy + 52
    ) {
      smashBlock(sim, b, particles, events);
      broken++;
    }
  }
  particles.spawn(cx, fy, 0, -0.25, 20, '#fde68a', 'ring', 10);
  sim.trauma = Math.min(1, sim.trauma + 0.32);
  events.push({ type: 'poundLand', x: cx, y: fy });
  return broken;
}

function triggerShovelDig(
  sim: SimulationState,
  particles: ParticlePool,
  events: SimEvent[]
): number {
  const P = sim.player;
  const cx = P.x + P.w / 2 + P.face * 10;
  const fy = P.y + P.h;
  P.actionAnim = 18;
  P.actionKind = 'dig';
  P.scaleX = 1.18;
  P.scaleY = 0.84;

  let broken = 0;
  for (const b of [...sim.level.blocks]) {
    const overlapsHoriz = b.x - 68 < cx && b.x + b.w + 68 > cx;
    const overlapsVert = b.y + b.h >= P.y - 10 && b.y <= fy + 48;
    if ((b.t === 'dirt' || b.t === 'brush' || b.t === 'fence') && overlapsHoriz && overlapsVert) {
      smashBlock(sim, b, particles, events);
      broken++;
    }
  }

  particles.burst(cx, fy - 2, '#c58f5a', broken > 0 ? 18 : 10, () => nextSimRandom(sim));
  particles.spawn(cx, fy, 0, -0.2, 18, '#fef3c7', 'ring', 9);
  events.push({ type: 'dig', x: cx, y: fy });
  if (broken > 0) {
    P.ground = false;
    P.vy = Math.max(P.vy, 1.5);
  }
  return broken;
}

function triggerForwardSmash(
  sim: SimulationState,
  particles: ParticlePool,
  events: SimEvent[],
  reachX: number
): number {
  const P = sim.player;
  const frontX = P.face > 0 ? P.x + P.w : P.x - reachX;
  const hitBox: RectLike = {
    x: frontX - 8,
    y: P.y - 12,
    w: reachX + 16,
    h: P.h + 24,
  };
  let broken = 0;
  for (const b of [...sim.level.blocks]) {
    if ((b.t === 'brush' || b.t === 'fence' || b.t === 'dirt') && rectsOverlap(hitBox, b)) {
      smashBlock(sim, b, particles, events);
      broken++;
    }
  }
  return broken;
}

function applyDamage(sim: SimulationState, events: SimEvent[]): boolean {
  const P = sim.player;
  if (P.inv > 0) return false;
  P.hp--;
  sim.damageTaken++;
  P.inv = 90;
  P.hurtFlash = 8;
  sim.trauma = Math.min(1, sim.trauma + 0.55);
  sim.hitstop = Math.max(sim.hitstop, 4);
  events.push({ type: 'hurt', x: P.x + P.w / 2, y: P.y + P.h / 2 });
  if (P.hp <= 0) {
    sim.status = 'gameover';
    P.animState = 'defeat';
    events.push({ type: 'gameOver' });
  }
  return true;
}

function handlePitfallRespawn(sim: SimulationState, events: SimEvent[]): void {
  const P = sim.player;
  P.inv = 0;
  applyDamage(sim, events);
  if (sim.status !== 'playing') return;
  P.on = null;
  P.x = P.safe;
  P.y = 380;
  P.vx = 0;
  P.vy = 0;
  P.ride = null;
  P.fly = null;
  P.pound = false;
  P.launch = false;
  P.dashTimer = 0;
  P.wheelie = 0;
}

function stepEnding(sim: SimulationState, particles: ParticlePool, events: SimEvent[]): void {
  const E = sim.ending;
  if (!E) return;
  const P = sim.player;
  const L = sim.level;
  E.t++;
  E.all++;
  P.y += (436 - P.y) * 0.3;
  P.ground = true;
  sim.cam += (L.width - GAME_WIDTH / CAMERA_ZOOM - sim.cam) * 0.08;

  const walk = (to: number, speed: number): boolean => {
    const d = to - P.x;
    P.vx = Math.sign(d) * Math.min(speed, Math.abs(d));
    P.x += P.vx;
    P.walkDist += Math.abs(P.vx);
    return Math.abs(d) < 1;
  };

  const next = (p: EndingState['phase']) => {
    E.phase = p;
    E.t = 0;
  };

  if (E.phase === 'run') {
    E.crouch += (1 - E.crouch) * 0.12;
    if (walk(getTiaX(L) - P.w - 4, 3.4)) {
      next('hug');
      events.push({ type: 'hug' });
    }
  } else if (E.phase === 'hug') {
    P.vx = 0;
    E.crouch += (1 - E.crouch) * 0.2;
    if (E.t % 14 === 0) {
      particles.spawn(
        getTiaX(L) - 14 + nextSimRandom(sim) * 24,
        390,
        (nextSimRandom(sim) - 0.5) * 0.9,
        -2.6,
        42,
        '#ef4444',
        'heart',
        18
      );
    }
    if (E.t > 110) next('food');
  } else if (E.phase === 'food') {
    E.crouch += (0 - E.crouch) * 0.08;
    if (E.t % 48 === 1 && E.shout < 3) {
      E.shout++;
      events.push({ type: 'shout' });
    }
    if (walk(getMesaX(L) - P.w - 6, 2.6) && E.shout >= 3) {
      next('eat');
    }
  } else {
    P.vx = 0;
    if (E.t % 16 === 1) {
      particles.burst(getMesaX(L) + 4, 438, '#fbbf24', 3, () => nextSimRandom(sim));
      events.push({ type: 'chomp' });
    }
    if (E.t > 100) {
      sim.ending = null;
      sim.status = 'win';
      events.push({ type: 'finish' });
    }
  }
}

export function stepSimulation(
  sim: SimulationState,
  input: InputState,
  particles: ParticlePool
): SimEvent[] {
  const events: SimEvent[] = [];
  sim.frame++;

  const P = sim.player;
  const rng = () => nextSimRandom(sim);

  if (sim.trauma > 0) {
    sim.trauma = Math.max(0, sim.trauma - 0.045);
  }
  if (P.hurtFlash > 0) P.hurtFlash--;
  if (P.landTimer > 0) P.landTimer--;
  if (P.doubleJumpTimer > 0) P.doubleJumpTimer--;
  if (P.actionAnim > 0) {
    P.actionAnim--;
    if (P.actionAnim === 0) {
      P.actionKind = 'none';
    }
  }
  if (P.dashTimer > 0) P.dashTimer--;
  if (P.wheelie > 0) P.wheelie--;
  if (P.motoRevCool > 0) P.motoRevCool--;

  // Smooth spring recovery for squash-and-stretch
  P.scaleX += (1 - P.scaleX) * 0.22;
  P.scaleY += (1 - P.scaleY) * 0.22;

  if (sim.status !== 'playing' && sim.status !== 'cine') {
    input.jumpReleased = false;
    input.actPressed = false;
    P.animState = computePlayerAnimState(sim);
    return events;
  }

  if (sim.hitstop > 0) {
    sim.hitstop--;
    particles.step();
    P.animState = computePlayerAnimState(sim);
    return events;
  }

  const L = sim.level;

  if (sim.status === 'playing') {
    sim.time++;
  }

  // Moving platforms
  for (const m of L.movers) {
    m.t++;
    const a = Math.sin(m.t * 0.018 + m.ph);
    const nx = m.cx - m.w / 2 + a * m.ax;
    const ny = m.cy + a * m.ay;
    m.dx = nx - m.x;
    m.dy = ny - m.y;
    m.x = nx;
    m.y = ny;
  }

  // Pendulum swings (undamped)
  for (const s of L.swings) {
    s.v += -(0.0016 / (s.len / 100)) * Math.sin(s.a);
    s.a += s.v;
  }

  particles.step();

  if (sim.status === 'cine') {
    stepEnding(sim, particles, events);
    input.jumpReleased = false;
    input.actPressed = false;
    P.animState = computePlayerAnimState(sim);
    return events;
  }

  if (P.mt > 0 && --P.mt === 0) {
    setPlayerMode(P, 0, 0);
  }
  if (P.inv > 0) P.inv--;
  if (P.cool > 0) P.cool--;

  const buffered = input.jumpBuf > 0;
  if (input.jumpBuf > 0) input.jumpBuf--;

  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (dir !== 0) {
    P.face = dir > 0 ? 1 : -1;
  }

  if (P.ride) {
    const s = P.ride;
    const q = swingSeatPos(s);
    P.x = q.x - P.w / 2;
    P.y = q.y - P.h;
    P.vx = 0;
    P.vy = 0;
    if (buffered) {
      P.vx = P.face * 6.5;
      P.vy = -10;
      P.ride = null;
      P.cool = 24;
      P.launch = true;
      input.jumpBuf = 0;
      P.scaleX = 0.85;
      P.scaleY = 1.18;
      events.push({ type: 'jump', x: P.x + P.w / 2, y: P.y + P.h });
      P.fly = P.face > 0 ? aimSwing(L, P, s) : null;
      if (P.fly) P.vy = P.fly.vy;
      if (P.mode === 4 || P.mode === 5) P.dbl = true;
    }
    input.actPressed = false;
    input.jumpReleased = false;
  } else {
    // Active Power Button (PODER / X / E / Shift / Down) handling for EVERY mode!
    if (input.actPressed) {
      if (P.mode === 1) {
        P.dashTimer = 18;
        P.actionAnim = 18;
        P.actionKind = 'dash';
        P.vx = P.face * 7.6;
        P.scaleX = 1.22;
        P.scaleY = 0.84;
        particles.burst(P.x + P.w / 2 - P.face * 12, P.y + P.h - 4, '#fbbf24', 10, rng);
        triggerForwardSmash(sim, particles, events, 48);
        events.push({ type: 'dash', x: P.x + P.w / 2, y: P.y + P.h });
      } else if (P.mode === 2) {
        if (P.ground) {
          triggerShovelDig(sim, particles, events);
        } else if (!P.pound) {
          P.pound = true;
          P.vy = 12.5;
          P.vx = 0;
          P.actionAnim = 18;
          P.actionKind = 'dig';
          P.scaleX = 0.78;
          P.scaleY = 1.26;
          events.push({ type: 'dig', x: P.x + P.w / 2, y: P.y + P.h });
        }
      } else if (P.mode === 3) {
        P.dashTimer = 14;
        P.actionAnim = 16;
        P.actionKind = 'mateBoost';
        P.vx = P.face * 7.5;
        if (P.ground) {
          P.vy = -5.6;
          P.ground = false;
        }
        P.scaleX = 1.18;
        P.scaleY = 0.88;
        particles.burst(P.x + P.w / 2, P.y + P.h - 8, '#4ade80', 12, rng);
        events.push({ type: 'mateBoost', x: P.x + P.w / 2, y: P.y + P.h / 2 });
      } else if (P.mode === 4) {
        P.dashTimer = 14;
        P.actionAnim = 18;
        P.actionKind = 'roar';
        P.vx = P.face * 6.8;
        P.scaleX = 1.2;
        P.scaleY = 0.86;
        particles.burst(P.x + P.w / 2 + P.face * 18, P.y + P.h / 2, '#34d399', 12, rng);
        particles.spawn(P.x + P.w / 2 + P.face * 22, P.y + P.h / 2, P.face * 1.4, 0, 14, '#a7f3d0', 'ring', 8);
        triggerForwardSmash(sim, particles, events, 64);
        events.push({ type: 'roar', x: P.x + P.w / 2, y: P.y + P.h / 2 });
      } else if (P.mode === 5) {
        P.dashTimer = 26;
        P.wheelie = 26;
        P.actionAnim = 26;
        P.actionKind = 'motoBoost';
        P.vx = P.face * 9.4;
        P.scaleX = 1.18;
        P.scaleY = 0.88;
        P.motoRevCool = 26;
        sim.trauma = Math.min(1, sim.trauma + 0.16);
        particles.burst(P.x + P.w / 2 - P.face * 16, P.y + P.h - 4, '#38bdf8', 10, rng);
        particles.burst(P.x + P.w / 2 - P.face * 14, P.y + P.h - 6, '#facc15', 8, rng);
        triggerForwardSmash(sim, particles, events, 58);
        events.push({ type: 'motoRev', x: P.x + P.w / 2, y: P.y + P.h });
      }
    }
    input.actPressed = false;

    // Mode movement profiles (balanced strengths & identity)
    let maxSpeed = 4.25;
    let accel = P.ground ? 0.58 : 0.44;
    let jumpVel = -9.5;

    if (P.mode === 1) {
      maxSpeed = input.act || P.dashTimer > 0 ? 7.6 : 5.0;
      accel = P.ground ? 0.5 : 0.38;
      jumpVel = -7.4;
    } else if (P.mode === 2) {
      maxSpeed = 4.1;
      accel = P.ground ? 0.55 : 0.42;
      jumpVel = -9.3;
    } else if (P.mode === 3) {
      maxSpeed = P.dashTimer > 0 ? 7.6 : 6.0;
      accel = P.ground ? 0.72 : 0.52;
      jumpVel = -10.5;
    } else if (P.mode === 4) {
      maxSpeed = P.dashTimer > 0 ? 7.0 : 4.6;
      accel = P.ground ? 0.58 : 0.46;
      jumpVel = -9.7;
    } else if (P.mode === 5) {
      maxSpeed = input.act || P.dashTimer > 0 ? 9.4 : 6.8;
      accel = P.ground ? 0.68 : 0.5;
      jumpVel = -10.3;
    }

    if (
      P.mode === 2 &&
      input.jump &&
      (input.down || input.act) &&
      !P.ground &&
      !P.pound &&
      P.vy > -4
    ) {
      P.pound = true;
      P.vy = 12.5;
      P.vx = 0;
    }

    if (P.mode === 5 && input.act) {
      P.wheelie = Math.max(P.wheelie, 8);
      if (dir === 0) {
        P.vx += P.face * 0.55;
      }
      if (P.motoRevCool === 0) {
        P.motoRevCool = 28;
        events.push({ type: 'motoRev', x: P.x + P.w / 2, y: P.y + P.h });
      }
    } else if (P.mode === 1 && input.act && dir === 0) {
      P.vx += P.face * 0.4;
    }

    if (P.pound) {
      P.vx = 0;
    } else if (P.dashTimer > 0 && dir === 0) {
      P.vx += P.face * 0.35;
    } else if (dir !== 0) {
      // Snappy turn-around braking when reversing on ground
      if (P.ground && P.vx !== 0 && Math.sign(P.vx) !== dir) {
        P.vx *= 0.65;
      }
      P.vx += dir * accel;
    } else {
      P.vx *= P.ground ? 0.82 : 0.96;
      if (Math.abs(P.vx) < 0.08) P.vx = 0;
    }

    const lim = P.launch ? Math.max(maxSpeed, 6.5) : maxSpeed;
    P.vx = Math.max(-lim, Math.min(lim, P.vx));

    if (P.ground) {
      P.coyote = 6;
    } else if (P.coyote > 0) {
      P.coyote--;
    }

    // Jump & double-jump
    if (buffered && !P.pound) {
      if (P.coyote > 0) {
        P.vy = jumpVel;
        // Inherit moving platform horizontal velocity slightly on takeoff for natural feel
        if (P.on) {
          P.vx += P.on.dx * 0.4;
          P.on = null;
        }
        P.coyote = 0;
        input.jumpBuf = 0;
        P.ground = false;
        P.scaleX = 0.85;
        P.scaleY = 1.18;
        if (P.mode === 5) {
          P.wheelie = Math.max(P.wheelie, 16);
          particles.burst(P.x + P.w / 2 - P.face * 10, P.y + P.h, '#facc15', 6, rng);
          if (P.motoRevCool <= 6) {
            P.motoRevCool = 20;
            events.push({ type: 'motoPurr', x: P.x + P.w / 2, y: P.y + P.h });
          }
        } else {
          particles.burst(P.x + P.w / 2, P.y + P.h, '#e2e8f0', 4, rng);
        }
        events.push({ type: 'jump', x: P.x + P.w / 2, y: P.y + P.h });
      } else if ((P.mode === 4 || P.mode === 5) && P.dbl) {
        P.vy = P.mode === 5 ? -9.2 : -8.5;
        P.dbl = false;
        P.doubleJumpTimer = 14;
        input.jumpBuf = 0;
        P.scaleX = 0.86;
        P.scaleY = 1.16;
        if (P.mode === 5) {
          P.wheelie = 20;
          particles.burst(P.x + P.w / 2, P.y + P.h, '#38bdf8', 9, rng);
          events.push({ type: 'motoPurr', x: P.x + P.w / 2, y: P.y + P.h });
        } else {
          particles.burst(P.x + P.w / 2, P.y + P.h, '#e5e7eb', 6, rng);
        }
        events.push({ type: 'doubleJump', x: P.x + P.w / 2, y: P.y + P.h });
      }
    }

    // Variable jump height cut on early release
    if (input.jumpReleased && P.vy < -3 && !P.launch && !P.fly) {
      P.vy *= 0.55;
    }
    input.jumpReleased = false;

    P.vy = Math.min(P.vy + (P.pound ? 0.9 : 0.42), P.pound ? 14 : 13);

    // Carried by moving platform
    if (P.on) {
      P.x += P.on.dx;
      P.y = P.on.y - P.h;
    }

    // Horizontal axis
    if (P.fly) {
      P.vx = P.fly.vx;
      if (--P.fly.t <= 0) P.fly = null;
    }
    const prevX = P.x;
    P.x += P.vx;
    const movedDx = Math.abs(P.x - prevX);
    sim.distancePx += movedDx;
    if (P.ground) {
      P.walkDist += movedDx;
    }

    // Red Electric Motorbike spark trail & rhythmic engine purr
    if (P.mode === 5 && Math.abs(P.vx) > 2.2) {
      if (sim.frame % 3 === 0) {
        particles.spawn(
          P.x + P.w / 2 - P.face * 18,
          P.y + P.h - 5,
          -P.face * (1.2 + rng() * 1.4),
          -0.6 - rng() * 1.0,
          16,
          sim.frame % 6 === 0 ? '#38bdf8' : '#facc15',
          'spark',
          4.5
        );
      }
      if (P.ground && P.motoRevCool === 0 && sim.frame % 26 === 0) {
        P.motoRevCool = 22;
        events.push({ type: 'motoPurr', x: P.x + P.w / 2, y: P.y + P.h });
      }
    }

    for (const b of [...L.blocks]) {
      if (!rectsOverlap(P, b)) continue;
      const canRam =
        (P.mode === 1 && (b.t === 'brush' || b.t === 'fence' || (P.dashTimer > 0 && b.t === 'dirt'))) ||
        (P.mode === 5 && (b.t === 'brush' || b.t === 'fence' || b.t === 'dirt')) ||
        (P.mode === 4 && P.dashTimer > 0 && (b.t === 'brush' || b.t === 'fence'));
      if (canRam) {
        smashBlock(sim, b, particles, events);
        continue;
      }
      if (P.vx > 0) P.x = b.x - P.w;
      else if (P.vx < 0) P.x = b.x + b.w;
      P.vx = 0;
    }
    P.x = Math.max(0, Math.min(L.width - P.w, P.x));

    // Vertical axis
    const wasGround = P.ground;
    P.y += P.vy;
    P.ground = false;

    for (const b of [...L.blocks]) {
      if (!rectsOverlap(P, b)) continue;
      if (P.vy > 0) {
        if (P.pound && (b.t === 'dirt' || b.t === 'brush' || b.t === 'fence')) {
          triggerShockwave(sim, particles, events);
          smashBlock(sim, b, particles, events);
          continue;
        }
        P.y = b.y - P.h;
        if (b.t === 'chair') {
          P.vy = -12.5;
          P.pound = false;
          P.launch = true;
          if (P.mode === 4 || P.mode === 5) P.dbl = true;
          input.jumpBuf = 0;
          P.scaleX = 0.8;
          P.scaleY = 1.24;
          particles.burst(b.x + b.w / 2, b.y, '#94a3b8', 6, rng);
          events.push({ type: 'bounce', x: b.x + b.w / 2, y: b.y });
          break;
        }
        if (P.pound) {
          particles.burst(P.x + P.w / 2, P.y + P.h, '#d6b485', 12, rng);
          triggerShockwave(sim, particles, events);
          P.landTimer = 8;
        } else if (!wasGround && P.vy > 4.5) {
          P.scaleX = 1.22;
          P.scaleY = 0.78;
          P.landTimer = 7;
          particles.burst(P.x + P.w / 2, P.y + P.h, '#d6b485', 4, rng);
          events.push({ type: 'land', x: P.x + P.w / 2, y: P.y + P.h });
        }
        P.vy = 0;
        P.ground = true;
        P.pound = false;
        P.launch = false;
        P.fly = null;
        if (P.mode === 4 || P.mode === 5) P.dbl = true;
        if (
          b.t === 'ground' &&
          P.x > b.x + 40 &&
          P.x + P.w < b.x + b.w - 90 &&
          !L.hazards.some((h) => Math.abs(h.x + h.w / 2 - P.x) < h.w / 2 + 70)
        ) {
          P.safe = P.x;
        }
      } else if (P.vy < 0) {
        P.y = b.y + b.h;
        P.vy = 0;
      }
    }

    // Slopes / ramps
    const cx = P.x + P.w / 2;
    for (const r of L.ramps) {
      if (r.w <= 0 || cx < r.x || cx >= r.x + r.w || P.vy < 0) continue;
      const y = rampSurfaceY(r, cx);
      const foot = P.y + P.h;
      if (foot >= y || (wasGround && y - foot < 12)) {
        if (P.pound) triggerShockwave(sim, particles, events);
        if (!wasGround && P.vy > 4.5) {
          P.landTimer = 6;
          events.push({ type: 'land', x: cx, y });
        }
        P.y = y - P.h;
        P.vy = 0;
        P.ground = true;
        P.pound = false;
        P.launch = false;
        P.fly = null;
        if (P.mode === 4 || P.mode === 5) P.dbl = true;
      }
    }

    // Mate mode trail particles
    if (P.mode === 3 && Math.abs(P.vx) > 1 && sim.frame % 3 === 0) {
      particles.spawn(
        P.x + P.w / 2 - P.face * 14,
        P.y + P.h - 6,
        -P.face * 0.6,
        -0.6,
        22,
        '#4ade80',
        'dust',
        5
      );
    }

    // Moving platforms (one-way solid from above)
    P.on = null;
    for (const m of L.movers) {
      const foot = P.y + P.h;
      if (
        P.vy >= 0 &&
        P.x + P.w > m.x &&
        P.x < m.x + m.w &&
        foot >= m.y &&
        foot - P.vy <= m.y - m.dy + 8
      ) {
        if (P.pound) triggerShockwave(sim, particles, events);
        if (!wasGround && P.vy > 4.5) {
          P.landTimer = 6;
          events.push({ type: 'land', x: P.x + P.w / 2, y: m.y });
        }
        P.y = m.y - P.h;
        P.vy = 0;
        P.ground = true;
        P.on = m;
        P.pound = false;
        P.launch = false;
        P.fly = null;
        if (P.mode === 4 || P.mode === 5) P.dbl = true;
      }
    }

    // Catch pendulum swings
    if (P.cool === 0 && !P.ground) {
      for (const s of L.swings) {
        if (P.fly && P.fly.from === s) continue;
        const q = swingSeatPos(s);
        if (Math.abs(P.x + P.w / 2 - q.x) < 44 && q.y > P.y - 20 && q.y < P.y + P.h + 30) {
          P.ride = s;
          P.fly = null;
          P.launch = false;
          P.pound = false;
          input.jumpBuf = 0;
          events.push({ type: 'bounce', x: q.x, y: q.y });
          break;
        }
      }
    }
  }

  // Hazards
  for (const h of L.hazards) {
    if (P.mode !== 4 && P.mode !== 5 && rectsOverlap(P, h) && applyDamage(sim, events)) {
      P.vy = -7;
      P.vx = -P.face * 4;
      P.pound = false;
    } else if (P.mode === 5 && rectsOverlap(P, h) && sim.frame % 4 === 0) {
      particles.spawn(P.x + P.w / 2, h.y, -P.face * 2, -2, 12, '#facc15', 'spark', 4);
    }
  }
  if (sim.status !== 'playing') {
    P.animState = computePlayerAnimState(sim);
    return events;
  }

  // Pitfall
  if (P.y > GAME_HEIGHT + 20) {
    handlePitfallRespawn(sim, events);
    if (sim.status !== 'playing') {
      P.animState = computePlayerAnimState(sim);
      return events;
    }
  }

  // Collectibles, Secrets & Power-up pickups
  for (const it of L.items) {
    const isCostume =
      it.t === 'trike' || it.t === 'shovel' || it.t === 'shark' || it.t === 'moto';
    if (it.got) {
      if (isCostume && P.mode === 0 && Math.abs(P.x - it.x) > 260) {
        it.got = false;
      }
      continue;
    }
    if (!rectsOverlap(P, it)) continue;
    it.got = true;
    particles.burst(
      it.x + it.w / 2,
      it.y + it.h / 2,
      it.t === 'moto' ? '#ef4444' : it.t === 'secret' ? '#38bdf8' : '#fbbf24',
      it.t === 'moto' || it.t === 'secret' ? 18 : 10,
      rng
    );
    if (it.t === 'star') {
      sim.stars++;
      sim.score += 100;
      events.push({ type: 'star', x: it.x + 12, y: it.y + 12 });
    } else if (it.t === 'secret') {
      sim.score += 300;
      sim.secretFoundId = it.secretId ?? null;
      particles.spawn(it.x + 14, it.y + 14, 0, -0.3, 24, '#38bdf8', 'ring', 12);
      events.push({ type: 'secret', x: it.x + 14, y: it.y + 14, secretId: it.secretId });
    } else if (it.t === 'mate') {
      P.hp = Math.min(P.maxHp, P.hp + 1);
      setPlayerMode(P, 3, getModeMaxDurationFrames(3));
      events.push({ type: 'mate', x: it.x + 12, y: it.y + 12, mode: 3 });
    } else if (it.t === 'moto') {
      setPlayerMode(P, 5, getModeMaxDurationFrames(5));
      P.motoRevCool = 26;
      sim.score += 150;
      particles.burst(it.x + it.w / 2, it.y + it.h / 2, '#facc15', 10, rng);
      events.push({ type: 'motoPickup', x: it.x + 12, y: it.y + 12, mode: 5 });
    } else {
      const nextMode: GameModeId = it.t === 'trike' ? 1 : it.t === 'shovel' ? 2 : 4;
      setPlayerMode(P, nextMode, getModeMaxDurationFrames(nextMode));
      events.push({ type: 'costume', x: it.x + 12, y: it.y + 12, mode: nextMode });
    }
  }

  // Checkpoint flag
  if (!L.cp.on && P.ground && P.x >= L.cp.x) {
    L.cp.on = true;
    P.hp = Math.min(P.maxHp, P.hp + 1);
    particles.burst(L.cp.x, 420, '#fbbf24', 14, rng);
    events.push({ type: 'checkpoint', x: L.cp.x, y: 420 });
  }

  // Goal reached -> start ending cutscene
  if (P.x + P.w >= L.goal.x - 100 && P.y + P.h <= 482) {
    sim.status = 'cine';
    sim.ending = { t: 0, all: 0, phase: 'run', crouch: 0, shout: 0 };
    setPlayerMode(P, 0, 0);
    P.inv = 0;
    P.ride = null;
    P.on = null;
    P.fly = null;
    P.face = 1;
    P.vy = 0;
    P.animState = 'victory';
    events.push({ type: 'startEnding' });
    return events;
  }

  // Camera follow with subtle look-ahead in facing direction
  const targetCam = P.x - 240 + P.face * 24;
  sim.cam += (targetCam - sim.cam) * 0.1;
  sim.cam = Math.max(0, Math.min(L.width - GAME_WIDTH / CAMERA_ZOOM, sim.cam));

  P.animState = computePlayerAnimState(sim);
  return events;
}
