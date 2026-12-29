import {
  BlockType,
  ItemType,
  LEVEL_NAMES,
  LevelData,
  LevelTheme,
} from './types';

export const LEVEL_THEMES: LevelTheme[] = [
  { sky: ['#6cc4ea', '#dff3fb'], ground: '#c8a97e', edge: '#6d9b4d', sun: '#fff6c9', bgKey: 'camino' },
  { sky: ['#88cef0', '#fbeeda'], ground: '#d6b485', edge: '#b85d3b', sun: '#fff6c9', bgKey: 'patio' },
  { sky: ['#1e1b4b', '#5b3a7d'], ground: '#649e4f', edge: '#3f7333', sun: '#fde68a', bgKey: 'plaza' },
  { sky: ['#3aa7e0', '#c9f0f6'], ground: '#ecd39a', edge: '#d3b06a', sun: '#fff3b0' },
  { sky: ['#060b1f', '#1f3a5f'], ground: '#3f6b4a', edge: '#2a4a34', sun: '#e2e8f0' },
  { sky: ['#2a0f4a', '#b8487a'], ground: '#7c6a93', edge: '#f59e0b', sun: '#fde68a' },
];

const CHECKPOINT_X = [1720, 2120, 1420, 2140, 1640, 2580];

export function buildLevel(n: number): LevelData {
  const clamped = Math.max(1, Math.min(LEVEL_NAMES.length, n));
  const L: LevelData = {
    n: clamped,
    name: LEVEL_NAMES[clamped - 1],
    width: 3800,
    blocks: [],
    items: [],
    swings: [],
    hazards: [],
    ramps: [],
    movers: [],
    cp: { x: CHECKPOINT_X[clamped - 1], on: false },
    goal: { x: 3500, y: 370, w: 180, h: 110 },
    total: 0,
  };

  const B = (x: number, y: number, w: number, h: number, t: BlockType) =>
    L.blocks.push({ x, y, w, h, t });
  const I = (x: number, y: number, t: ItemType) =>
    L.items.push({ x, y, w: 26, h: 26, t, got: false });
  const S = (x: number, y: number, secretId: string) => {
    L.secretId = secretId;
    L.items.push({ x, y, w: 28, h: 28, t: 'secret', got: false, secretId });
  };
  const Z = (x: number, w: number) =>
    L.hazards.push({ x, y: 464, w, h: 16 });
  const F = (x: number, w: number) => B(x, 480, w, 60, 'ground');
  const M = (cx: number, y: number, w: number, ax: number, ay: number, ph = 0) =>
    L.movers.push({ x: cx - w / 2, y, w, h: 16, cx, cy: y, ax, ay, ph, t: 0, dx: 0, dy: 0 });

  if (clamped === 1) {
    F(0, 700);
    F(790, 790);
    F(1670, 1080);
    F(2850, 950);
    B(400, 430, 36, 50, 'brush');
    B(1000, 400, 140, 20, 'shelf');
    B(1300, 430, 36, 50, 'brush');
    B(1900, 390, 160, 20, 'shelf');
    B(2150, 310, 160, 20, 'shelf');
    // Secret high sky route above the double shelves
    B(2370, 248, 92, 18, 'shelf');
    B(2520, 430, 36, 50, 'brush');
    B(3100, 430, 36, 50, 'brush');
    B(3250, 450, 24, 30, 'fence');
    Z(1830, 60);
    Z(3000, 50);
    I(250, 430, 'star');
    I(300, 450, 'trike');
    // Bonus Super Power: Red Electric Motorbike right after the first bush
    I(560, 446, 'moto');
    I(1060, 360, 'star');
    I(1500, 430, 'mate');
    I(1970, 350, 'star');
    I(2220, 260, 'star');
    S(2402, 208, 'secret_camino');
    I(2410, 446, 'moto');
    I(2780, 390, 'star');
    I(3180, 440, 'star');
  } else if (clamped === 2) {
    F(0, 900);
    B(900, 536, 90, 20, 'floor');
    B(900, 480, 90, 16, 'dirt');
    F(990, 1010);
    B(2000, 536, 90, 20, 'floor');
    B(2000, 480, 90, 16, 'dirt');
    F(2090, 660);
    // Secret third underground dig chamber past the brick steps!
    B(2750, 536, 100, 20, 'floor');
    B(2750, 480, 100, 16, 'dirt');
    F(2850, 950);
    B(380, 455, 54, 25, 'chair');
    B(500, 320, 120, 20, 'shelf');
    B(1200, 455, 54, 25, 'chair');
    B(1340, 290, 150, 20, 'shelf');
    B(2300, 455, 54, 25, 'chair');
    B(2420, 300, 140, 20, 'shelf');
    Z(700, 50);
    Z(1650, 70);
    Z(3100, 70);
    I(200, 450, 'shovel');
    I(550, 270, 'star');
    I(820, 450, 'shovel');
    I(933, 508, 'star');
    I(1090, 446, 'moto');
    I(1400, 240, 'mate');
    I(1850, 450, 'shovel');
    I(2033, 508, 'star');
    I(2480, 250, 'star');
    S(2786, 506, 'secret_patio');
    I(3135, 380, 'star');
  } else if (clamped === 3) {
    F(0, 1500);
    F(2060, 1740);
    B(850, 400, 140, 20, 'shelf');
    B(2500, 390, 160, 20, 'shelf');
    // Secret twilight perch reachable via Dino-Shark double jump or high leap
    B(2680, 315, 92, 18, 'shelf');
    B(3000, 430, 36, 50, 'brush');
    Z(600, 70);
    Z(1150, 90);
    Z(2350, 70);
    Z(2800, 90);
    L.swings.push(
      { ax: 1640, ay: 200, len: 200, a: 0.6, v: 0 },
      { ax: 1900, ay: 200, len: 200, a: -0.6, v: 0 }
    );
    I(300, 450, 'shark');
    I(920, 350, 'star');
    I(1195, 370, 'star');
    I(1360, 446, 'moto');
    I(1640, 340, 'star');
    I(1900, 340, 'star');
    I(2200, 450, 'mate');
    I(2570, 340, 'star');
    S(2712, 275, 'secret_plaza');
    I(2720, 450, 'shark');
    I(2845, 370, 'star');
  } else if (clamped === 4) {
    L.width = 4200;
    F(0, 700);
    F(1040, 700);
    F(2080, 800);
    F(2980, 1220);
    M(870, 480, 120, 70, 0);
    M(1910, 480, 120, 70, 0, 2);
    B(380, 455, 54, 25, 'chair');
    B(520, 320, 130, 20, 'shelf');
    B(1300, 455, 54, 25, 'chair');
    B(1420, 300, 150, 20, 'shelf');
    // Secret beach sea-breeze upper shelf above second chair route
    B(1605, 228, 96, 18, 'shelf');
    B(2460, 400, 140, 20, 'shelf');
    B(3450, 450, 24, 30, 'fence');
    B(3600, 430, 36, 50, 'brush');
    Z(1620, 50);
    Z(2500, 70);
    Z(3300, 60);
    I(250, 430, 'star');
    I(575, 270, 'star');
    I(860, 410, 'star');
    I(1485, 250, 'star');
    S(1638, 188, 'secret_playa');
    I(1900, 410, 'star');
    I(2150, 450, 'mate');
    I(2280, 446, 'moto');
    I(2520, 350, 'star');
    I(3050, 450, 'trike');
    I(3750, 440, 'star');
  } else if (clamped === 5) {
    L.width = 4200;
    F(0, 600);
    F(940, 560);
    F(1600, 500);
    F(2780, 250);
    B(3030, 536, 90, 20, 'floor');
    B(3030, 480, 90, 16, 'dirt');
    F(3120, 260);
    F(3480, 720);
    M(770, 480, 110, 70, 0);
    M(2265, 480, 110, 60, 0);
    M(2610, 480, 110, 60, 0, 3.14);
    M(1800, 370, 100, 0, 80);
    B(300, 430, 36, 50, 'brush');
    B(1900, 260, 130, 20, 'shelf');
    // Secret forest treetop canopy ledge beyond the vertical elevator
    B(2065, 205, 96, 18, 'shelf');
    B(3600, 400, 140, 20, 'shelf');
    Z(380, 60);
    Z(1150, 90);
    Z(1330, 70);
    Z(3250, 60);
    Z(3680, 70);
    I(200, 450, 'star');
    I(760, 400, 'star');
    I(1000, 450, 'shark');
    I(1190, 370, 'star');
    I(1450, 446, 'moto');
    I(1950, 210, 'star');
    S(2100, 165, 'secret_bosque');
    I(2430, 370, 'mate');
    I(2860, 450, 'shovel');
    I(3063, 508, 'star');
    I(3660, 350, 'star');
  } else {
    L.width = 5000;
    F(0, 800);
    F(1140, 800);
    F(2500, 700);
    F(3540, 1460);
    M(970, 480, 120, 70, 0);
    M(3370, 480, 120, 70, 0, 1.5);
    L.bank = 2570;
    L.swings.push(
      { ax: 2080, ay: 200, len: 200, a: 0.6, v: 0 },
      { ax: 2340, ay: 200, len: 200, a: -0.6, v: 0 }
    );
    B(350, 455, 54, 25, 'chair');
    B(470, 310, 140, 20, 'shelf');
    B(1450, 450, 24, 30, 'fence');
    B(1600, 430, 36, 50, 'brush');
    B(1750, 450, 24, 30, 'fence');
    B(2750, 430, 36, 50, 'brush');
    B(3900, 455, 54, 25, 'chair');
    B(4050, 300, 140, 20, 'shelf');
    // Secret fiesta VIP balcony reached from final bounce chair shelf
    B(4230, 236, 96, 18, 'shelf');
    Z(660, 40);
    Z(3040, 50);
    Z(4440, 60);
    I(530, 260, 'star');
    I(960, 410, 'star');
    I(1200, 450, 'trike');
    I(2080, 340, 'star');
    I(2340, 340, 'star');
    I(2620, 450, 'mate');
    I(2700, 446, 'moto');
    I(3650, 450, 'mate');
    I(3065, 370, 'star');
    I(3360, 410, 'star');
    I(4110, 250, 'star');
    S(4264, 196, 'secret_fiesta');
    I(4200, 450, 'shark');
    I(4470, 370, 'star');
  }

  const addHill = (x: number, a: number, f: number, h: number) =>
    L.ramps.push(
      { x, w: a, y0: 480, y1: 480 - h },
      { x: x + a, w: f, y0: 480 - h, y1: 480 - h },
      { x: x + a + f, w: a, y0: 480 - h, y1: 480 }
    );

  if (clamped === 1) {
    addHill(820, 64, 40, 32);
    addHill(3330, 56, 30, 28);
  }
  if (clamped === 2) {
    B(2640, 450, 50, 30, 'wall');
    B(2690, 420, 50, 60, 'wall');
  }
  if (clamped === 3) {
    addHill(3200, 80, 60, 40);
  }
  if (clamped === 4) {
    addHill(2700, 60, 30, 30);
    addHill(3650, 50, 30, 24);
  }
  if (clamped === 5) {
    addHill(1660, 60, 30, 30);
  }

  L.goal = { x: L.width - 300, y: 370, w: 180, h: 110 };
  L.total = L.items.filter((i) => i.t === 'star').length;
  return L;
}
