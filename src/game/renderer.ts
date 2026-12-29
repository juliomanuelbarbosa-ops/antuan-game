import { GameAssets } from './assets';
import { LEVEL_THEMES } from './levels';
import {
  ParticlePool,
  SimulationState,
  getMesaX,
  getTiaX,
  swingSeatPos,
} from './physics';
import {
  CAMERA_ZOOM,
  GAME_HEIGHT,
  GAME_WIDTH,
  OutfitId,
} from './types';

const INK = '#2a1a1a';

function fillRect(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  c: string | CanvasGradient
): void {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
}

function fillCircle(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  c: string
): void {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}

function drawLine(
  g: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  c: string,
  w: number
): void {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x0, y0);
  g.lineTo(x1, y1);
  g.stroke();
}

function drawStarFallback(g: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const q = i % 2 ? r * 0.45 : r;
    g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  g.closePath();
  g.fillStyle = '#f59e0b';
  g.fill();
  g.lineWidth = 2;
  g.strokeStyle = '#92400e';
  g.stroke();
}

function drawShape(
  g: CanvasRenderingContext2D,
  color: string,
  fn: () => void
): void {
  g.beginPath();
  fn();
  g.closePath();
  g.fillStyle = color;
  g.fill();
  g.lineWidth = 1.5;
  g.strokeStyle = INK;
  g.stroke();
}

function drawLimb(
  g: CanvasRenderingContext2D,
  pts: [number, number][],
  color: string,
  width: number
): void {
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const [col, lw] of [
    [INK, width + 3],
    [color, width],
  ] as const) {
    g.strokeStyle = col;
    g.lineWidth = lw;
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      g.lineTo(pts[i][0], pts[i][1]);
    }
    g.stroke();
  }
}

function drawBackground(
  g: CanvasRenderingContext2D,
  sim: SimulationState,
  assets: GameAssets,
  viewWidth: number
): void {
  const n = sim.level.n;
  const theme = LEVEL_THEMES[n - 1];
  const bgImg = theme.bgKey ? assets.backgrounds[theme.bgKey] : null;

  if (bgImg && bgImg.width > 0 && bgImg.height > 0) {
    // Smooth horizontal parallax tiling with alternating mirror so edges never seam
    const scale = GAME_HEIGHT / bgImg.height;
    const tileW = Math.ceil(bgImg.width * scale);
    const scroll = sim.cam * 0.28;
    const firstTile = Math.floor(scroll / tileW);
    const offsetX = -(scroll % tileW);

    for (let i = -1; i <= 3; i++) {
      const tileIdx = firstTile + i;
      const drawX = offsetX + i * tileW;
      if (drawX + tileW < 0 || drawX > viewWidth) continue;
      g.save();
      if (Math.abs(tileIdx) % 2 === 1) {
        g.translate(drawX + tileW, 0);
        g.scale(-1, 1);
        g.drawImage(bgImg, 0, 0, tileW + 1, GAME_HEIGHT);
      } else {
        g.drawImage(bgImg, drawX, 0, tileW + 1, GAME_HEIGHT);
      }
      g.restore();
    }

    // Subtle atmospheric ground-horizon readability veil so foreground gameplay pops crisply
    const veil = g.createLinearGradient(0, GAME_HEIGHT * 0.62, 0, GAME_HEIGHT);
    veil.addColorStop(0, 'rgba(15, 23, 42, 0)');
    veil.addColorStop(1, n === 3 ? 'rgba(15, 18, 46, 0.32)' : 'rgba(20, 16, 12, 0.16)');
    fillRect(g, 0, GAME_HEIGHT * 0.62, viewWidth, GAME_HEIGHT * 0.38, veil);
    return;
  }

  // Illustrated procedural panoramas for Levels 4, 5, 6 (or fallback before images load)
  const gr = g.createLinearGradient(0, 0, 0, GAME_HEIGHT);
  gr.addColorStop(0, theme.sky[0]);
  gr.addColorStop(1, theme.sky[1]);
  fillRect(g, 0, 0, viewWidth, GAME_HEIGHT, gr);

  if (n === 5 || n === 3) {
    for (let i = 0; i < 55; i++) {
      const sx = (i * 197) % GAME_WIDTH;
      const sy = (i * 89) % 290;
      fillRect(g, sx, sy, 2.5, 2.5, (i + (sim.frame >> 4)) % 7 ? '#ffffffcc' : '#ffffff44');
    }
  }

  fillCircle(g, 780, 98, 46, theme.sun);
  if (n === 5) {
    fillCircle(g, 798, 88, 40, theme.sky[0]);
  }

  const off = sim.cam * 0.3;
  for (let i = 0; i < 14; i++) {
    const x = i * 220 - (off % 220) - 220;
    const k = i + Math.floor(off / 220);
    if (n === 1) {
      fillCircle(g, x + 60, 500, 90 + (Math.abs(k) % 3) * 18, '#8fae7a');
    } else if (n === 2) {
      const yBase = 340 + (Math.abs(k) % 3) * 20;
      fillRect(g, x, yBase, 200, 200, '#d9a273');
      fillRect(g, x + 40, yBase + 30, 36, 40, '#8c5a3c');
      fillRect(g, x - 6, yBase - 8, 212, 12, '#b85d3b');
    } else if (n === 3) {
      fillRect(g, x + 100, 360, 8, 130, '#312e5a');
      fillCircle(g, x + 104, 340, 50 + (Math.abs(k) % 3) * 10, '#312e5a');
    } else if (n === 4) {
      fillRect(g, x, 396, 222, 144, '#2f8fbf');
      fillRect(
        g,
        x + 30 + ((sim.frame * 0.3 + k * 40) % 120),
        420 + (Math.abs(k) % 3) * 22,
        42,
        3,
        '#ffffff77'
      );
      if (Math.abs(k) % 3 === 0) {
        drawLine(g, x + 110, 480, x + 130, 298, '#8a5a32', 10);
        for (const [dx, dy] of [
          [-45, 10],
          [-30, -25],
          [30, -28],
          [48, 8],
        ]) {
          drawLine(g, x + 130, 298, x + 130 + dx, 298 + dy, '#2f855a', 9);
        }
      }
    } else if (n === 5) {
      const h = 190 + (Math.abs(k) % 3) * 40;
      g.fillStyle = '#0d2436';
      g.beginPath();
      g.moveTo(x + 40, 500);
      g.lineTo(x + 110, 500 - h);
      g.lineTo(x + 180, 500);
      g.fill();
      fillCircle(
        g,
        x + 60 + ((sim.frame * 0.4 + k * 31) % 90),
        330 + Math.sin(sim.frame * 0.04 + k) * 30,
        2.8,
        '#fde68a'
      );
    } else {
      const yBase = 330 + (Math.abs(k) % 2) * 30;
      fillRect(g, x + 30, yBase, 140, 200, '#43205f');
      for (let j = 0; j < 6; j++) {
        fillRect(
          g,
          x + 45 + (j % 3) * 40,
          yBase + 20 + Math.floor(j / 3) * 46,
          16,
          20,
          (j + k) % 3 ? '#fde68a' : '#6b3b86'
        );
      }
      for (let j = 0; j < 8; j++) {
        const bx = x + j * 28;
        const by = 170 + Math.sin((j / 7) * Math.PI) * 36;
        fillCircle(
          g,
          bx,
          by,
          5,
          ['#f87171', '#fbbf24', '#34d399', '#60a5fa'][Math.abs(j + k + (sim.frame >> 4)) % 4]
        );
      }
      const fw = (sim.frame + Math.abs(k) * 47) % 150;
      if (fw < 40) {
        for (let j = 0; j < 10; j++) {
          fillCircle(
            g,
            x + 110 + Math.cos(j * 0.63) * fw,
            110 + Math.sin(j * 0.63) * fw,
            2.6,
            ['#f472b6', '#fbbf24', '#38bdf8'][Math.abs(k) % 3]
          );
        }
      }
    }
  }
}

function drawVectorPlayer(g: CanvasRenderingContext2D, mode: number, step: number): void {
  const skin = '#e8ad80';
  const hair = '#4a2c1a';
  const top = ['#8b93a3', '#f4a582', '#c8a97e', '#facc15', '#166534'][mode];
  const legs = ['#b85d3b', '#facc15', '#b85d3b', '#14b8a6', '#1f2937'][mode];
  const shoe = ['#fff', '#fff', '#2563eb', '#3b82f6', '#fff'][mode];

  if (mode === 1) {
    drawLine(g, -12, -8, 0, -20, '#111827', 4);
    drawLine(g, 0, -20, 15, -8, '#111827', 4);
    drawLine(g, 15, -8, 13, -30, '#6b7280', 3);
    fillCircle(g, -12, -7, 7, '#111827');
    fillCircle(g, 15, -7, 7, '#111827');
    fillCircle(g, -12, -7, 3, '#9ca3af');
    fillCircle(g, 15, -7, 3, '#9ca3af');
    g.save();
    g.translate(-1, -9);
    drawLine(g, 0, -10, 10, -6, legs, 8);
    fillCircle(g, 12, -4, 4, shoe);
  } else {
    g.save();
    drawLine(g, -5, -14, -6 - step, -4, legs, 8);
    drawLine(g, 5, -14, 6 + step, -4, legs, 8);
    fillRect(g, -11 - step, -5, 11, 5, shoe);
    fillRect(g, 2 + step, -5, 11, 5, shoe);
  }

  g.fillStyle = top;
  g.beginPath();
  g.roundRect(-11, -32, 22, 20, 6);
  g.fill();

  if (mode === 0) {
    fillCircle(g, -4, -24, 1.5, '#e5e7eb');
    fillCircle(g, 5, -19, 1.5, '#e5e7eb');
    fillCircle(g, 3, -28, 1.5, '#e5e7eb');
  }
  if (mode === 3) {
    fillCircle(g, -1, -21, 4, '#16a34a');
    fillRect(g, 1, -27, 5, 5, '#16a34a');
  }
  if (mode === 4) {
    fillCircle(g, 0, -42, 15, '#166534');
    g.fillStyle = '#166534';
    g.beginPath();
    g.moveTo(-10, -52);
    g.lineTo(-20, -56);
    g.lineTo(-15, -42);
    g.fill();
  }
  fillCircle(g, 1, -41, 11, skin);
  if (mode === 4) {
    g.fillStyle = '#fff';
    for (let i = -8; i < 8; i += 5) {
      g.beginPath();
      g.moveTo(i, -52);
      g.lineTo(i + 5, -52);
      g.lineTo(i + 2.5, -46);
      g.fill();
    }
  } else {
    g.fillStyle = hair;
    g.beginPath();
    g.arc(0, -43, 11.5, Math.PI, Math.PI * 2.05);
    g.fill();
    fillRect(g, -11, -44, 5, 8, hair);
  }
  fillCircle(g, 5, -41, 1.8, '#111827');
  drawLine(g, 3, -35, 8, mode === 1 ? -35 : -36, '#7c2d12', 1.5);
  if (mode === 2) {
    drawLine(g, 4, -22, 18, -40, '#78350f', 3);
    g.fillStyle = '#cbd5e1';
    g.beginPath();
    g.ellipse(21, -45, 6, 9, 0.6, 0, Math.PI * 2);
    g.fill();
  }
  if (mode === 3) {
    fillCircle(g, 14, -21, 6, '#7e22ce');
    drawLine(g, 14, -25, 19, -34, '#e2e8f0', 2);
  }
  drawLine(g, -2, -27, mode === 1 ? 13 : 9, mode === 1 ? -24 : -19, top, 6);
  fillCircle(g, mode === 1 ? 14 : 10, mode === 1 ? -23 : -18, 3, skin);
  g.restore();
}

function drawRedMotorbikePlayer(
  g: CanvasRenderingContext2D,
  walkDist: number,
  wheelie: number,
  frame: number
): void {
  const wheelAngle = walkDist * 0.28;
  const tilt = wheelie > 0 ? -Math.min(0.32, wheelie * 0.022) : 0;
  const bounce = Math.sin(walkDist * 0.24) * 1.4;

  g.save();
  g.translate(0, bounce);
  // Pivot around rear wheel during wheelie!
  g.translate(-14, -10);
  g.rotate(tilt);
  g.translate(14, 10);

  // Glowing LED Headlight beam
  const beam = g.createLinearGradient(26, -24, 96, -16);
  beam.addColorStop(0, 'rgba(254, 240, 138, 0.52)');
  beam.addColorStop(0.55, 'rgba(56, 189, 248, 0.22)');
  beam.addColorStop(1, 'rgba(56, 189, 248, 0)');
  g.fillStyle = beam;
  g.beginPath();
  g.moveTo(26, -28);
  g.lineTo(96, -42);
  g.lineTo(96, -4);
  g.lineTo(26, -18);
  g.closePath();
  g.fill();

  // Rear & Front Tires with spinning spokes
  for (const wx of [-17, 19]) {
    fillCircle(g, wx, -10, 10.5, '#111827');
    g.lineWidth = 2;
    g.strokeStyle = INK;
    g.stroke();
    fillCircle(g, wx, -10, 5.5, '#e2e8f0');
    g.save();
    g.translate(wx, -10);
    g.rotate(wheelAngle);
    drawLine(g, -4.5, 0, 4.5, 0, '#475569', 1.6);
    drawLine(g, 0, -4.5, 0, 4.5, '#475569', 1.6);
    g.restore();
    fillCircle(g, wx, -10, 2.2, '#dc2626');
  }

  // Electric battery core & swingarm
  drawLine(g, -17, -10, -2, -16, '#334155', 4.5);
  drawShape(g, '#1e293b', () => g.roundRect(-8, -22, 18, 12, 3));
  // Glowing cyan electric battery bars
  fillRect(g, -5, -19, 4, 6, frame % 8 < 4 ? '#38bdf8' : '#7dd3fc');
  fillRect(g, 1, -19, 4, 6, '#38bdf8');
  fillRect(g, 7, -19, 2, 6, '#facc15');

  // Front fork
  drawLine(g, 19, -10, 12, -33, '#cbd5e1', 3.6);
  drawLine(g, 19, -10, 12, -33, INK, 1);

  // Sporty Crimson-Red Electric Motorbike Body Fairing
  drawShape(g, '#dc2626', () => {
    g.moveTo(-22, -23);
    g.quadraticCurveTo(-14, -30, -2, -28);
    g.lineTo(13, -34);
    g.quadraticCurveTo(25, -31, 27, -21);
    g.lineTo(14, -15);
    g.lineTo(-14, -17);
  });
  // Glossy red highlight stripe
  drawLine(g, -8, -26, 15, -31, '#fca5a5', 2.4);
  // Front red fender
  drawShape(g, '#ef4444', () => {
    g.arc(19, -12, 11, Math.PI * 1.15, Math.PI * 1.85);
    g.lineTo(19, -18);
  });

  // Electric Yellow Lightning Bolt Decal on Side Panel
  g.fillStyle = '#facc15';
  g.strokeStyle = INK;
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(4, -29);
  g.lineTo(-2, -21);
  g.lineTo(3, -21);
  g.lineTo(-1, -15);
  g.lineTo(9, -23);
  g.lineTo(4, -23);
  g.closePath();
  g.fill();
  g.stroke();

  // Headlight lens
  fillCircle(g, 25, -24, 3.8, '#fef08a');
  g.strokeStyle = INK;
  g.lineWidth = 1.2;
  g.stroke();

  // Black sporty seat & handlebars
  drawShape(g, '#1f2937', () => g.roundRect(-16, -31, 16, 6, 3));
  drawLine(g, 11, -33, 6, -37, '#111827', 3.2);

  // Antuan riding the Red Electric Motorbike!
  // Leg & white sneaker on footpeg
  drawLimb(g, [[-6, -28], [2, -20], [5, -13]], '#b85d3b', 6.5);
  drawShape(g, '#ffffff', () => g.roundRect(1, -15, 10, 5, 2));

  // Antuan's red/grey sporty hoodie torso leaning forward
  drawShape(g, '#9ca3af', () => g.roundRect(-12, -46, 17, 19, 6));
  // Arm gripping handlebars
  drawLimb(g, [[-2, -42], [4, -39], [8, -36]], '#9ca3af', 5.5);
  fillCircle(g, 9, -36, 3, '#e8ad80');

  // Antuan's happy head + sporty red racing helmet
  fillCircle(g, -2, -54, 11, '#e8ad80');
  g.strokeStyle = INK;
  g.lineWidth = 1.5;
  g.stroke();
  // Red electric racing helmet with white stripe & visor
  drawShape(g, '#dc2626', () => {
    g.arc(-3, -56, 12.2, Math.PI * 0.92, Math.PI * 2.08);
    g.lineTo(-14, -52);
  });
  drawLine(g, -11, -64, 5, -64, '#ffffff', 2.6);
  // Goggles / visor shine
  drawShape(g, '#38bdf8', () => g.roundRect(1, -60, 9, 5, 2));
  // Happy eye & big excited smile
  fillCircle(g, 4, -53, 1.7, '#111827');
  g.strokeStyle = '#7c2d12';
  g.lineWidth = 1.6;
  g.beginPath();
  g.arc(3, -50, 3.8, 0.15, Math.PI * 0.85);
  g.stroke();

  g.restore();
}

function drawMotoPickupIcon(g: CanvasRenderingContext2D, x: number, y: number, frame: number): void {
  const pulse = 22 + Math.sin(frame * 0.16) * 2.5;
  fillCircle(g, x, y, pulse, 'rgba(239, 68, 68, 0.28)');
  fillCircle(g, x, y, 18.5, '#fef2f2');
  g.lineWidth = 2.8;
  g.strokeStyle = '#dc2626';
  g.stroke();

  // Mini red electric motorbike inside pickup badge
  g.save();
  g.translate(x, y + 6);
  g.scale(0.56, 0.56);
  fillCircle(g, -14, -2, 8, '#111827');
  fillCircle(g, 15, -2, 8, '#111827');
  fillCircle(g, -14, -2, 3.5, '#e2e8f0');
  fillCircle(g, 15, -2, 3.5, '#e2e8f0');
  drawShape(g, '#dc2626', () => {
    g.moveTo(-18, -10);
    g.lineTo(10, -22);
    g.lineTo(22, -11);
    g.lineTo(10, -6);
    g.lineTo(-12, -7);
  });
  // Yellow lightning bolt
  g.fillStyle = '#facc15';
  g.beginPath();
  g.moveTo(2, -26);
  g.lineTo(-5, -13);
  g.lineTo(1, -13);
  g.lineTo(-3, -4);
  g.lineTo(8, -16);
  g.lineTo(2, -16);
  g.closePath();
  g.fill();
  g.restore();
}

function drawSecretPickupIcon(g: CanvasRenderingContext2D, x: number, y: number, frame: number): void {
  const pulse = 23 + Math.sin(frame * 0.14) * 3;
  fillCircle(g, x, y, pulse, 'rgba(168, 85, 247, 0.25)');
  fillCircle(g, x, y, 16, 'rgba(254, 240, 138, 0.34)');

  // Rotating sparkle satellites
  for (let i = 0; i < 4; i++) {
    const a = frame * 0.06 + (i * Math.PI) / 2;
    const sx = x + Math.cos(a) * 18;
    const sy = y + Math.sin(a) * 14;
    fillCircle(g, sx, sy, 2.2, i % 2 === 0 ? '#fef08a' : '#e9d5ff');
  }

  // Faceted gleaming gem relic
  g.save();
  g.translate(x, y);
  g.beginPath();
  g.moveTo(0, -14);
  g.lineTo(12, -3);
  g.lineTo(0, 14);
  g.lineTo(-12, -3);
  g.closePath();
  const gemGrad = g.createLinearGradient(-10, -14, 10, 14);
  gemGrad.addColorStop(0, '#fef08a');
  gemGrad.addColorStop(0.45, '#c084fc');
  gemGrad.addColorStop(1, '#7e22ce');
  g.fillStyle = gemGrad;
  g.fill();
  g.lineWidth = 2;
  g.strokeStyle = INK;
  g.stroke();

  // Inner diamond facet shine
  g.beginPath();
  g.moveTo(0, -10);
  g.lineTo(6, -3);
  g.lineTo(0, 5);
  g.lineTo(-6, -3);
  g.closePath();
  g.fillStyle = 'rgba(255,255,255,0.52)';
  g.fill();
  g.restore();
}

function drawPlayer(
  g: CanvasRenderingContext2D,
  sim: SimulationState,
  assets: GameAssets,
  outfit: OutfitId
): void {
  const P = sim.player;
  if (P.inv > 0 && ((sim.frame >> 2) & 1)) return;

  // Ground shadow
  if (P.ground) {
    g.fillStyle = 'rgba(15, 23, 42, 0.28)';
    g.beginPath();
    g.ellipse(
      P.x + P.w / 2,
      P.y + P.h + 1,
      P.mode === 5 ? 25 : 17,
      4.5,
      0,
      0,
      Math.PI * 2
    );
    g.fill();
  }

  // Subtle PlayerAnimState expressive modifiers (breathing, air lean, double-jump tuck, victory bounce, defeat slump)
  let extraScaleX = 1;
  let extraScaleY = 1;
  let extraRotate = 0;
  let extraOffsetY = 0;

  if (P.animState === 'idle') {
    const breathe = Math.sin(sim.frame * 0.075) * 0.016;
    extraScaleX = 1 - breathe * 0.6;
    extraScaleY = 1 + breathe;
  } else if (P.animState === 'jump') {
    extraRotate = Math.max(-0.08, Math.min(0.08, P.vx * P.face * 0.012));
  } else if (P.animState === 'fall') {
    extraRotate = Math.max(-0.1, Math.min(0.1, P.vx * P.face * 0.015));
  } else if (P.animState === 'doubleJump') {
    const spinPct = P.doubleJumpTimer / 14;
    extraRotate = -0.22 * spinPct;
    extraScaleY = 1.06;
  } else if (P.animState === 'victory') {
    extraOffsetY = -Math.abs(Math.sin(sim.frame * 0.14)) * 3.5;
  } else if (P.animState === 'defeat') {
    extraRotate = -0.18;
    extraScaleY = 0.92;
  }

  g.save();
  g.translate(Math.round(P.x + P.w / 2), Math.round(P.y + P.h + extraOffsetY));
  g.scale(P.face * P.scaleX * extraScaleX, P.scaleY * extraScaleY);
  if (extraRotate !== 0) {
    g.rotate(extraRotate);
  }

  const bobPhase = P.walkDist * 0.14;
  const isMovingGround = P.ground && Math.abs(P.vx) > 0.35;

  const customImg =
    P.mode === 0 && outfit === 'granjero'
      ? assets.outfits.granjero
      : P.mode === 0 && outfit === 'gala'
        ? assets.outfits.gala
        : null;

  if (P.mode === 5) {
    drawRedMotorbikePlayer(g, P.walkDist, P.wheelie, sim.frame);
  } else if (customImg && customImg.width > 0 && customImg.height > 0) {
    const h = outfit === 'granjero' ? 84 : 74;
    const w = (h * customImg.width) / customImg.height;
    if (isMovingGround) {
      g.translate(0, -Math.abs(Math.sin(bobPhase)) * 4);
      g.rotate(Math.sin(bobPhase) * 0.055);
    }
    g.drawImage(customImg, -w / 2, -h, w, h);
  } else if (assets.sheet && P.mode < assets.sheet.boxes.length) {
    const box = assets.sheet.boxes[P.mode];
    const w = box.w * assets.sheet.scale;
    const h = box.h * assets.sheet.scale;
    if (P.mode === 2 && P.actionAnim > 0) {
      // Dynamic shovel dig lunge tilt!
      const swing = Math.sin((P.actionAnim / 18) * Math.PI);
      g.rotate(swing * 0.24);
      g.translate(swing * 5, swing * 3);
    } else if (isMovingGround && P.mode !== 1) {
      g.translate(0, -Math.abs(Math.sin(bobPhase)) * 4);
      g.rotate(Math.sin(bobPhase) * 0.05);
    } else if (P.mode === 1 && isMovingGround) {
      g.translate(0, Math.sin(bobPhase * 1.4) * 1.2);
    }
    g.drawImage(assets.sheet.canvas, box.x, box.y, box.w, box.h, -w / 2, -h, w, h);
  } else {
    drawVectorPlayer(
      g,
      Math.min(4, P.mode),
      isMovingGround ? Math.sin(bobPhase) * 5 : P.ground || P.ride ? 0 : 4
    );
  }

  // Active Power Visual Effects (Shovel dig slash, Tricycle/Moto speed lines, Dino roar wave)
  if (P.actionAnim > 0) {
    const p = P.actionAnim / 18;
    if (P.actionKind === 'dig') {
      g.save();
      g.strokeStyle = 'rgba(254, 243, 199, 0.92)';
      g.lineWidth = 4.5;
      g.beginPath();
      g.arc(10, -14, 30, -0.5, 1.35);
      g.stroke();
      g.strokeStyle = 'rgba(245, 158, 11, 0.85)';
      g.lineWidth = 2.5;
      g.beginPath();
      g.arc(10, -14, 24, -0.35, 1.25);
      g.stroke();
      g.restore();
    } else if (P.actionKind === 'roar') {
      g.save();
      g.strokeStyle = `rgba(52, 211, 153, ${Math.min(1, p)})`;
      g.lineWidth = 3.5;
      const r = 16 + (1 - p) * 26;
      g.beginPath();
      g.arc(22, -26, r, -0.75, 0.75);
      g.stroke();
      g.restore();
    } else if (P.actionKind === 'dash' || P.actionKind === 'motoBoost') {
      const col = P.actionKind === 'motoBoost' ? '#38bdf8' : '#fbbf24';
      drawLine(g, -28, -32, -46, -32, col, 2.6);
      drawLine(g, -24, -20, -48, -20, '#facc15', 2.4);
      drawLine(g, -26, -10, -42, -10, col, 2.2);
    }
  }

  // Brief white hurt flash overlay
  if (P.hurtFlash > 0) {
    g.globalAlpha = 0.45;
    fillCircle(g, 0, -32, 26, '#ffffff');
    g.globalAlpha = 1;
  }

  g.restore();

  // Comic "¡BRRRR!" pop above Red Electric Motorbike during turbo wheelie!
  if (P.mode === 5 && P.actionKind === 'motoBoost' && P.actionAnim > 6) {
    g.save();
    g.font = '900 13px "Fredoka", "Nunito", ui-rounded, system-ui, sans-serif';
    g.textAlign = 'center';
    const bx = P.x + P.w / 2 - P.face * 10;
    const by = P.y - 26 - (26 - P.actionAnim) * 0.5;
    g.lineWidth = 3.5;
    g.strokeStyle = INK;
    g.strokeText('¡BRRRR!', bx, by);
    g.fillStyle = '#facc15';
    g.fillText('¡BRRRR!', bx, by);
    g.restore();
  }

  // Diegetic active power-up ring above Antuan when timer < 3 seconds
  if (P.mode !== 0 && P.mt > 0 && P.mt < 180) {
    const pct = P.mt / 180;
    const cx = P.x + P.w / 2;
    const cy = P.y - 26;
    g.fillStyle = 'rgba(15, 23, 42, 0.72)';
    g.beginPath();
    g.roundRect(cx - 18, cy, 36, 5, 3);
    g.fill();
    g.fillStyle = pct < 0.35 ? '#f87171' : '#fbbf24';
    g.beginPath();
    g.roundRect(cx - 17, cy + 1, Math.max(2, 34 * pct), 3, 2);
    g.fill();
  }
}

const BLOUSE = '#16443a';
const SKIN = '#eab491';
const HAIR = '#2b1518';

function drawTia(
  g: CanvasRenderingContext2D,
  x: number,
  k: number,
  hug: boolean,
  front: boolean
): void {
  g.save();
  g.translate(x, 480);
  const d = k * 34;

  const arm = (side: number) => {
    const sh: [number, number] = [side * 13, -92 + d];
    const el: [number, number] = hug
      ? [side * 8 - 22, -62 + d]
      : [side * (20 + k * 12) - k * 8, -70 + d];
    const hand: [number, number] = hug
      ? [-40 + side * 4, -52 + d + side * 5]
      : [side * (22 + k * 24) - k * 12, -52 + d - k * 14];
    drawLimb(g, [sh, el, hand], BLOUSE, 10);
    g.beginPath();
    g.arc(hand[0], hand[1], 4.5, 0, Math.PI * 2);
    g.fillStyle = SKIN;
    g.fill();
    g.lineWidth = 1.2;
    g.strokeStyle = INK;
    g.stroke();
  };

  if (front) {
    arm(-1);
    g.restore();
    return;
  }

  if (k > 0.5) {
    drawLimb(g, [[6, -52 + d], [-14, -26], [-6, -6]], '#1b1b22', 13);
    drawLimb(g, [[2, -50 + d], [20, -8], [34, -6]], '#1b1b22', 13);
  } else {
    drawLimb(g, [[-7, -55 + d], [-8, -6]], '#1b1b22', 13);
    drawLimb(g, [[7, -55 + d], [8, -6]], '#1b1b22', 13);
  }
  drawLimb(g, [[-10, -4], [-17, -3]], '#3b2a24', 7);
  drawLimb(g, [[9, -4], [2, -3]], '#3b2a24', 7);

  drawShape(g, HAIR, () => {
    g.moveTo(-15, -122 + d);
    g.quadraticCurveTo(-2, -142 + d, 13, -128 + d);
    g.quadraticCurveTo(24, -100 + d, 22, -62 + d);
    g.quadraticCurveTo(8, -70 + d, 2, -90 + d);
    g.lineTo(-17, -84 + d);
    g.quadraticCurveTo(-19, -105 + d, -15, -122 + d);
  });
  arm(1);
  drawShape(g, BLOUSE, () => {
    g.moveTo(-14, -95 + d);
    g.quadraticCurveTo(0, -102 + d, 14, -95 + d);
    g.lineTo(11, -52 + d);
    g.lineTo(-11, -52 + d);
  });
  drawShape(g, SKIN, () => {
    g.moveTo(-8, -98 + d);
    g.lineTo(5, -98 + d);
    g.lineTo(-3, -78 + d);
  });
  drawShape(g, BLOUSE, () => {
    g.moveTo(-3, -78 + d);
    g.lineTo(-8, -62 + d);
    g.lineTo(-3, -64 + d);
    g.lineTo(1, -60 + d);
    g.lineTo(1, -76 + d);
  });
  drawShape(g, SKIN, () => g.ellipse(-3, -115 + d, 12.5, 15, 0, 0, Math.PI * 2));
  drawShape(g, HAIR, () => {
    g.moveTo(-4, -133 + d);
    g.quadraticCurveTo(-18, -130 + d, -17, -108 + d);
    g.quadraticCurveTo(-13, -124 + d, -4, -133 + d);
  });
  drawShape(g, HAIR, () => {
    g.moveTo(-4, -133 + d);
    g.quadraticCurveTo(14, -132 + d, 12, -96 + d);
    g.lineTo(17, -72 + d);
    g.lineTo(7, -92 + d);
    g.quadraticCurveTo(10, -116 + d, -4, -133 + d);
  });
  drawLine(g, -13, -121 + d, -7, -122 + d, HAIR, 2);
  drawLine(g, -1, -122 + d, 5, -121 + d, HAIR, 2);
  if (hug) {
    drawLine(g, -12, -116 + d, -7, -117 + d, INK, 1.5);
    drawLine(g, 0, -117 + d, 5, -116 + d, INK, 1.5);
  } else {
    fillCircle(g, -9, -116 + d, 1.9, INK);
    fillCircle(g, 2, -116 + d, 1.9, INK);
  }
  drawLine(g, -5, -112 + d, -6, -109 + d, '#c58a68', 1.3);
  g.beginPath();
  g.moveTo(-10, -108 + d);
  g.quadraticCurveTo(-4, -104 + d, 3, -108 + d);
  g.quadraticCurveTo(-4, -99 + d, -10, -108 + d);
  g.fillStyle = '#9f2f3f';
  g.fill();
  fillCircle(g, 9, -109 + d, 2.4, '#fdf6e3');
  if (!hug) arm(-1);
  g.restore();
}

function drawSpeechBubble(
  g: CanvasRenderingContext2D,
  levelWidth: number,
  x: number,
  y: number,
  text: string
): void {
  g.font = '700 16px "Fredoka", "Nunito", system-ui, sans-serif';
  g.textAlign = 'center';
  const w = g.measureText(text).width + 24;
  const cx = Math.min(x, levelWidth - w / 2 - 8);
  g.fillStyle = '#fffdf8';
  g.strokeStyle = INK;
  g.lineWidth = 2.2;
  g.beginPath();
  g.roundRect(cx - w / 2, y - 25, w, 31, 13);
  g.fill();
  g.stroke();
  g.beginPath();
  g.moveTo(cx - 6, y + 5);
  g.lineTo(cx - 2, y + 15);
  g.lineTo(cx + 8, y + 5);
  g.fill();
  g.fillStyle = INK;
  g.fillText(text, cx, y - 4);
}

function drawMesa(g: CanvasRenderingContext2D, sim: SimulationState): void {
  const x = getMesaX(sim.level);
  drawLimb(g, [[x - 12, 480], [x - 8, 452]], '#8a5a32', 4);
  drawLimb(g, [[x + 22, 480], [x + 18, 452]], '#8a5a32', 4);
  drawShape(g, '#c58f5a', () => g.roundRect(x - 18, 446, 46, 7, 3));
  drawShape(g, '#f8fafc', () => g.ellipse(x + 5, 445, 17, 4, 0, 0, Math.PI * 2));
  const left = sim.ending && sim.ending.phase === 'eat' ? Math.max(0, 1 - sim.ending.t / 100) : 1;
  for (const [dx, col] of [
    [-6, '#f59e0b'],
    [2, '#ef4444'],
    [10, '#f59e0b'],
  ] as const) {
    fillCircle(g, x + dx + 4, 441, 5 * left, col);
  }
}

export function renderGame(
  g: CanvasRenderingContext2D,
  sim: SimulationState,
  particles: ParticlePool,
  assets: GameAssets,
  outfit: OutfitId,
  viewWidth = GAME_WIDTH
): void {
  const L = sim.level;
  const theme = LEVEL_THEMES[L.n - 1];

  drawBackground(g, sim, assets, viewWidth);

  // Camera shake from trauma^2
  const shakeMag = sim.trauma * sim.trauma * 9;
  const shakeX = shakeMag > 0.1 ? (Math.random() - 0.5) * 2 * shakeMag : 0;
  const shakeY = shakeMag > 0.1 ? (Math.random() - 0.5) * 2 * shakeMag : 0;

  g.save();
  g.translate(shakeX, GAME_HEIGHT * (1 - CAMERA_ZOOM) + shakeY);
  g.scale(CAMERA_ZOOM, CAMERA_ZOOM);
  g.translate(-Math.round(sim.cam), 0);

  // Blocks & terrain
  for (const b of L.blocks) {
    if (b.t === 'ground') {
      fillRect(g, b.x, b.y, b.w, b.h, theme.ground);
      fillRect(g, b.x, b.y, b.w, 10, theme.edge);
      fillRect(g, b.x, b.y + 1, b.w, 2.5, 'rgba(255,255,255,0.3)');
      // Comic ink top & side edges to integrate cleanly with illustrated backdrops
      fillRect(g, b.x, b.y, b.w, 2, INK);
      fillRect(g, b.x, b.y + 10, b.w, 1.5, 'rgba(42,26,26,0.35)');
      fillRect(g, b.x, b.y, 2, b.h, INK);
      fillRect(g, b.x + b.w - 2, b.y, 2, b.h, INK);
      for (let x = b.x + 20; x < b.x + b.w - 14; x += 47) {
        fillRect(g, x, b.y + 22 + (x % 3) * 8, 9, 4, 'rgba(42,26,26,0.16)');
      }
    } else if (b.t === 'brush') {
      if (assets.props.bush) {
        g.drawImage(assets.props.bush, b.x - 14, b.y - 4, b.w + 28, b.h + 8);
      } else {
        fillRect(g, b.x + 14, b.y + 20, 8, b.h - 20, '#5b3a1e');
        for (const [dx, dy] of [
          [8, 12],
          [28, 14],
          [18, 26],
          [10, 36],
          [28, 38],
        ]) {
          fillCircle(g, b.x + dx, b.y + dy, 11, '#4e6e3a');
        }
        fillCircle(g, b.x + 18, b.y + 18, 6, '#6b8f4e');
      }
    } else if (b.t === 'chair') {
      if (assets.props.chair) {
        g.drawImage(assets.props.chair, b.x - 4, b.y - 26, b.w + 8, b.h + 30);
      } else {
        fillRect(g, b.x + 4, b.y + 8, 5, 17, '#2b2d30');
        fillRect(g, b.x + b.w - 9, b.y + 8, 5, 17, '#2b2d30');
        fillRect(g, b.x, b.y, b.w, 10, '#2b2d30');
        fillRect(g, b.x + 4, b.y + 2, b.w - 8, 3, '#6b7280');
      }
    } else if (b.t === 'dirt') {
      if (assets.props.dirt) {
        g.drawImage(assets.props.dirt, b.x - 2, b.y - 6, b.w + 4, b.h + 18);
      } else {
        fillRect(g, b.x, b.y, b.w, b.h, '#8a5a22');
        for (let x = 8; x < b.w; x += 18) {
          fillCircle(g, b.x + x, b.y + 8, 3, '#b98a45');
        }
        drawLine(g, b.x + 20, b.y + 1, b.x + 45, b.y + 14, '#3f2a10', 2);
        drawLine(g, b.x + 45, b.y + 14, b.x + 70, b.y + 3, '#3f2a10', 2);
      }
      if (sim.player.mode === 2 && Math.abs(sim.player.x - b.x) < 220) {
        const pulseY = b.y - 8 + Math.sin(sim.frame * 0.18) * 3;
        fillCircle(g, b.x + b.w / 2, pulseY, 3.5, '#fde68a');
        drawLine(g, b.x + b.w / 2, pulseY - 7, b.x + b.w / 2, pulseY + 3, '#fbbf24', 2);
      }
    } else if (b.t === 'floor') {
      fillRect(g, b.x, b.y, b.w, b.h, '#5c3b17');
    } else if (b.t === 'wall') {
      fillRect(g, b.x, b.y, b.w, b.h, '#b85d3b');
      for (let y = b.y + 10; y < b.y + b.h; y += 10) {
        fillRect(g, b.x, y, b.w, 2, '#7c3a22');
      }
      fillRect(g, b.x, b.y, b.w, 4, '#d98b66');
    } else if (b.t === 'fence') {
      // Illustrated wooden picket obstacle
      fillRect(g, b.x, b.y + 6, b.w, 5, '#8a5638');
      fillRect(g, b.x, b.y + 18, b.w, 5, '#8a5638');
      for (let px = b.x + 2; px < b.x + b.w - 2; px += 9) {
        g.fillStyle = '#c48657';
        g.strokeStyle = INK;
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(px, b.y + b.h);
        g.lineTo(px, b.y + 5);
        g.lineTo(px + 3.5, b.y);
        g.lineTo(px + 7, b.y + 5);
        g.lineTo(px + 7, b.y + b.h);
        g.closePath();
        g.fill();
        g.stroke();
      }
    } else {
      // Elevated shelf platform with warm brick/wood storybook framing
      g.fillStyle = '#9a5b3e';
      g.strokeStyle = INK;
      g.lineWidth = 1.5;
      g.beginPath();
      g.roundRect(b.x, b.y, b.w, b.h, 5);
      g.fill();
      g.stroke();
      fillRect(g, b.x + 3, b.y + 2, b.w - 6, 4, '#d89b72');
      for (let sx = b.x + 22; sx < b.x + b.w - 10; sx += 28) {
        fillRect(g, sx, b.y + 6, 2, b.h - 8, 'rgba(42,26,26,0.35)');
      }
    }
  }

  // Slopes / ramps
  for (const r of L.ramps) {
    g.fillStyle = theme.ground;
    g.beginPath();
    g.moveTo(r.x, 481);
    g.lineTo(r.x, r.y0);
    g.lineTo(r.x + r.w, r.y1);
    g.lineTo(r.x + r.w, 481);
    g.fill();
    drawLine(g, r.x, r.y0 + 3, r.x + r.w, r.y1 + 3, theme.edge, 6);
  }

  // Moving platforms
  for (const m of L.movers) {
    g.fillStyle = L.n === 6 ? '#f59e0b' : '#8a5a32';
    g.strokeStyle = INK;
    g.lineWidth = 1.5;
    g.beginPath();
    g.roundRect(m.x, m.y, m.w, m.h, 6);
    g.fill();
    g.stroke();
    for (let x = m.x + 18; x < m.x + m.w - 4; x += 22) {
      fillRect(g, x, m.y + 2, 2, m.h - 4, 'rgba(0,0,0,0.28)');
    }
    fillRect(g, m.x + 4, m.y + 1, m.w - 8, 3, 'rgba(255,255,255,0.45)');
  }

  // Checkpoint flag
  const cp = L.cp;
  drawLine(g, cp.x, 480, cp.x, 416, '#e2e8f0', 4.5);
  fillCircle(g, cp.x, 414, 4, '#fbbf24');
  g.fillStyle = cp.on ? '#f59e0b' : '#64748b';
  g.strokeStyle = INK;
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(cp.x + 2, 416);
  g.lineTo(cp.x + 36, 428 + (cp.on ? Math.sin(sim.frame * 0.16) * 3.5 : 0));
  g.lineTo(cp.x + 2, 442);
  g.closePath();
  g.fill();
  g.stroke();

  // Hazards (spiky thorns)
  for (const h of L.hazards) {
    for (let x = h.x; x < h.x + h.w - 4; x += 12) {
      g.fillStyle = '#991b1b';
      g.strokeStyle = INK;
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(x, 480);
      g.lineTo(x + 6, h.y);
      g.lineTo(x + 12, 480);
      g.closePath();
      g.fill();
      g.stroke();
    }
  }

  // Pendulum bucket swings
  for (const s of L.swings) {
    const q = swingSeatPos(s);
    fillRect(g, s.ax - 60, s.ay - 10, 120, 10, '#4a5568');
    drawLine(g, s.ax - 60, s.ay, s.ax - 90, 540, '#4a5568', 7);
    drawLine(g, s.ax + 60, s.ay, s.ax + 90, 540, '#4a5568', 7);
    drawLine(g, s.ax - 10, s.ay, q.x - 14, q.y - 6, '#e2e8f0', 2.4);
    drawLine(g, s.ax + 10, s.ay, q.x + 14, q.y - 6, '#e2e8f0', 2.4);
    if (assets.props.swing) {
      // Draw lower half of swing sprite (the blue baby bucket seat)
      const sw = assets.props.swing;
      const cropY = Math.floor(sw.height * 0.56);
      const cropH = sw.height - cropY;
      g.drawImage(sw, 0, cropY, sw.width, cropH, q.x - 20, q.y - 10, 40, 28);
    } else {
      g.fillStyle = '#3b82f6';
      g.beginPath();
      g.roundRect(q.x - 17, q.y - 3, 34, 14, 5);
      g.fill();
    }
  }

  // Collectibles & power-ups
  for (const it of L.items) {
    if (it.got) continue;
    const x = it.x + 13;
    const y = it.y + 13 + Math.sin((sim.frame + it.x) * 0.075) * 3.5;

    if (it.t === 'star') {
      if (assets.props.star) {
        g.drawImage(assets.props.star, x - 16, y - 16, 32, 32);
      } else {
        drawStarFallback(g, x, y, 13);
      }
    } else if (it.t === 'mate') {
      if (assets.props.mate) {
        g.drawImage(assets.props.mate, x - 16, y - 20, 32, 38);
      } else {
        fillCircle(g, x, y + 3, 10, '#7e22ce');
        fillRect(g, x - 7, y - 8, 14, 4, '#c4b5fd');
        drawLine(g, x + 2, y - 6, x + 10, y - 17, '#f1f5f9', 3);
      }
    } else if (it.t === 'moto') {
      drawMotoPickupIcon(g, x, y, sim.frame);
    } else if (it.t === 'secret') {
      drawSecretPickupIcon(g, x, y, sim.frame);
    } else {
      const badge =
        it.t === 'trike'
          ? assets.uiCanvas.badgeTrike
          : it.t === 'shovel'
            ? assets.uiCanvas.badgeShovel
            : assets.uiCanvas.badgeDino;
      if (badge) {
        // Gentle golden aura under the illustrated power-up badge
        fillCircle(g, x, y, 21, 'rgba(251, 191, 36, 0.28)');
        g.drawImage(badge, x - 19, y - 19, 38, 38);
      } else {
        fillCircle(g, x, y, 16, '#fff7e8');
        g.lineWidth = 3;
        g.strokeStyle = '#10b981';
        g.stroke();
      }
    }
  }

  // Goal: El Tortugón food truck
  const G = L.goal;
  const glow = g.createRadialGradient(G.x + 90, G.y + 30, 10, G.x + 90, G.y + 30, 175);
  glow.addColorStop(0, 'rgba(245, 158, 11, 0.52)');
  glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
  fillRect(g, G.x - 90, G.y - 150, 360, 290, glow);

  g.fillStyle = '#1f2937';
  g.strokeStyle = INK;
  g.lineWidth = 2;
  g.beginPath();
  g.roundRect(G.x, G.y, G.w, G.h - 12, 14);
  g.fill();
  g.stroke();

  fillCircle(g, G.x + 35, G.y + G.h - 12, 13, '#0b0f19');
  fillCircle(g, G.x + 35, G.y + G.h - 12, 5, '#94a3b8');
  fillCircle(g, G.x + G.w - 35, G.y + G.h - 12, 13, '#0b0f19');
  fillCircle(g, G.x + G.w - 35, G.y + G.h - 12, 5, '#94a3b8');

  fillRect(g, G.x + 18, G.y + 40, 92, 40, '#fde68a');
  fillRect(g, G.x + 12, G.y + 34, 104, 8, '#b85d3b');
  fillRect(g, G.x + 128, G.y + 40, 34, 28, '#93c5fd');
  fillRect(g, G.x + 10, G.y + 8, 160, 22, '#0f172a');
  g.fillStyle = '#fbbf24';
  g.font = '700 15px "Fredoka", "Nunito", system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText('EL TORTUGÓN', G.x + 90, G.y + 24);

  // Dining table & Tía
  drawMesa(g, sim);
  const E = sim.ending;
  const hug = Boolean(E && E.phase === 'hug');
  const kn = E ? E.crouch : 0;
  const tx = getTiaX(L) - (hug ? 3 : 0);
  drawTia(g, tx, kn, hug, false);

  // Antuan
  drawPlayer(g, sim, assets, outfit);
  if (hug) {
    drawTia(g, tx, kn, true, true);
  }

  // Ending cutscene dialogue bubbles
  if (E) {
    if (E.phase === 'run') {
      drawSpeechBubble(g, L.width, getTiaX(L), 310 + kn * 34, '¡Antuan, ven!');
    }
    if (E.phase === 'food' && E.shout > 0) {
      const shouts = ['¡Papa!', '¡Papa, papa!', '¡Papa, papa, papa!'];
      drawSpeechBubble(
        g,
        L.width,
        sim.player.x + sim.player.w / 2,
        372 - (E.t % 48 < 8 ? 5 : 0),
        shouts[E.shout - 1]
      );
    }
    if (E.phase === 'eat') {
      drawSpeechBubble(g, L.width, sim.player.x + sim.player.w / 2, 372, '¡Ñam, ñam!');
    }
  }

  // Pooled particles
  for (let i = 0; i < particles.items.length; i++) {
    const f = particles.items[i];
    if (!f.active) continue;
    const alpha = Math.max(0, Math.min(1, f.life / f.maxLife));
    g.globalAlpha = alpha;
    if (f.kind === 'heart') {
      g.fillStyle = '#ef4444';
      g.font = 'bold 18px system-ui';
      g.textAlign = 'center';
      g.fillText('♥', f.x, f.y);
    } else if (f.kind === 'ring') {
      g.strokeStyle = f.color;
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(f.x, f.y, 48 * (1 - f.life / f.maxLife) + 8, 8, 0, 0, Math.PI * 2);
      g.stroke();
    } else {
      fillRect(g, f.x, f.y, f.size, f.size, f.color);
    }
  }
  g.globalAlpha = 1;

  g.restore();

  // Lightweight deterministic biome atmosphere (zero per-frame allocations)
  const ambCount = 10;
  for (let i = 0; i < ambCount; i++) {
    const seed = i * 97 + L.n * 53;
    const ax = ((seed * 19 + sim.frame * (0.28 + (i % 3) * 0.14) - sim.cam * 0.45) % (viewWidth + 40) + viewWidth + 40) % (viewWidth + 40) - 20;
    const ay = 90 + ((seed * 29) % 300) + Math.sin(sim.frame * 0.035 + i) * 14;
    if (L.n === 3 || L.n === 5) {
      const glowA = 0.25 + Math.abs(Math.sin(sim.frame * 0.05 + i * 1.3)) * 0.55;
      g.globalAlpha = glowA;
      fillCircle(g, ax, ay, 2.2, '#fde68a');
    } else if (L.n === 6) {
      g.globalAlpha = 0.45;
      fillRect(g, ax, ay, 3.5, 2.2, ['#f472b6', '#fbbf24', '#38bdf8', '#34d399'][i % 4]);
    } else {
      g.globalAlpha = 0.22;
      fillCircle(g, ax, ay, 1.8, L.n === 4 ? '#e0f2fe' : '#fef9c3');
    }
  }
  g.globalAlpha = 1;

  // Subtle critical-HP warm red peripheral pulse vignette
  if (sim.player.hp === 1 && sim.status === 'playing') {
    const pulse = 0.14 + Math.sin(sim.frame * 0.14) * 0.06;
    const vig = g.createRadialGradient(
      viewWidth / 2,
      GAME_HEIGHT / 2,
      viewWidth * 0.32,
      viewWidth / 2,
      GAME_HEIGHT / 2,
      viewWidth * 0.62
    );
    vig.addColorStop(0, 'rgba(220, 38, 38, 0)');
    vig.addColorStop(1, `rgba(220, 38, 38, ${pulse.toFixed(3)})`);
    fillRect(g, 0, 0, viewWidth, GAME_HEIGHT, vig);
  }
}
