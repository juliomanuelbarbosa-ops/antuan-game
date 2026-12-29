export const ASSET_URLS = {
  cover: '/assets/aistudio/portada_02cdc04c.jpg',
  spritesheet: '/assets/aistudio/spritesheet_0a82fd74.png',
  granjero: '/assets/aistudio/granjero_57094e3f.png',
  gala: '/assets/aistudio/gala_4501cee2.png',
  bgCamino: '/assets/aistudio/1798469579356_d2bf7eb8.jpg',
  bgPatio: '/assets/aistudio/1798469583206_042ae49e.jpg',
  bgPlaza: '/assets/aistudio/1798469595101_dcec7d9c.jpg',
  itemsSheet: '/assets/aistudio/1798469567387_9388a0d8.jpg',
  uiSheet: '/assets/aistudio/1798469570984_f78dc6fd.jpg',
} as const;

export interface SpriteBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CharacterSheet {
  canvas: HTMLCanvasElement;
  boxes: SpriteBox[];
  scale: number;
}

export interface ExtractedProps {
  mate: HTMLCanvasElement | null;
  star: HTMLCanvasElement | null;
  heart: HTMLCanvasElement | null;
  chair: HTMLCanvasElement | null;
  bush: HTMLCanvasElement | null;
  dirt: HTMLCanvasElement | null;
  swing: HTMLCanvasElement | null;
}

export interface ExtractedUiUrls {
  clasicoPreview: string | null;
  heartFull: string | null;
  heartEmpty: string | null;
  star: string | null;
  mate: string | null;
  badgeTrike: string | null;
  badgeShovel: string | null;
  badgeDino: string | null;
  badgeMate: string | null;
  btnLeft: string | null;
  btnRight: string | null;
  btnJump: string | null;
  btnPower: string | null;
  btnPause: string | null;
  soundOn: string | null;
  soundOff: string | null;
}

export interface GameAssets {
  sheet: CharacterSheet | null;
  outfits: {
    granjero: HTMLCanvasElement | null;
    gala: HTMLCanvasElement | null;
  };
  backgrounds: {
    camino: HTMLCanvasElement | null;
    patio: HTMLCanvasElement | null;
    plaza: HTMLCanvasElement | null;
  };
  props: ExtractedProps;
  uiCanvas: {
    badgeTrike: HTMLCanvasElement | null;
    badgeShovel: HTMLCanvasElement | null;
    badgeDino: HTMLCanvasElement | null;
    badgeMate: HTMLCanvasElement | null;
  };
  uiUrls: ExtractedUiUrls;
  ready: boolean;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function prescaleToCanvas(
  img: HTMLImageElement,
  maxWidth: number,
  maxHeight: number
): HTMLCanvasElement {
  const natW = img.naturalWidth || img.width;
  const natH = img.naturalHeight || img.height;
  const ratio = Math.min(1, maxWidth / natW, maxHeight / natH);
  const w = Math.max(1, Math.round(natW * ratio));
  const h = Math.max(1, Math.round(natH * ratio));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (ctx) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, w, h);
  }
  return c;
}

function isPureMagenta(r: number, g: number, b: number): boolean {
  return r > 185 && b > 185 && g < 110 && Math.abs(r - b) < 60;
}

function chromaKeyMagenta(img: HTMLImageElement, maxWidth = 1024): HTMLCanvasElement {
  const c = prescaleToCanvas(img, maxWidth, Math.round((maxWidth * 9) / 16) + 64);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return c;

  const imgData = ctx.getImageData(0, 0, c.width, c.height);
  const d = imgData.data;
  const w = c.width;
  const h = c.height;
  const total = w * h;
  const mask = new Uint8Array(total);

  for (let i = 0; i < total; i++) {
    const p = i * 4;
    if (isPureMagenta(d[p], d[p + 1], d[p + 2])) {
      mask[i] = 1;
      d[p + 3] = 0;
    }
  }

  const fringe = new Uint8Array(total);
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        if (mask[idx]) continue;
        const nearKey =
          mask[idx - 1] || mask[idx + 1] || mask[idx - w] || mask[idx + w];
        if (!nearKey) continue;
        const p = idx * 4;
        const r = d[p];
        const g = d[p + 1];
        const b = d[p + 2];
        const magentaExcess = Math.min(r, b) - g;
        if (magentaExcess > 46 && r > 120 && b > 120 && Math.abs(r - b) < 70) {
          if (magentaExcess > 92 && g < 115) {
            fringe[idx] = 1;
            d[p + 3] = 0;
          } else {
            const cap = Math.min(255, g + 34);
            d[p] = Math.min(r, cap);
            d[p + 2] = Math.min(b, cap);
            d[p + 3] = Math.round(d[p + 3] * 0.62);
          }
        }
      }
    }
    for (let i = 0; i < total; i++) {
      if (fringe[i]) mask[i] = 1;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return c;
}

function cropTightRegion(
  source: HTMLCanvasElement,
  rx0: number,
  ry0: number,
  rx1: number,
  ry1: number
): HTMLCanvasElement | null {
  const sx = Math.max(0, Math.floor(source.width * rx0));
  const sy = Math.max(0, Math.floor(source.height * ry0));
  const ex = Math.min(source.width, Math.ceil(source.width * rx1));
  const ey = Math.min(source.height, Math.ceil(source.height * ry1));
  const rw = ex - sx;
  const rh = ey - sy;
  if (rw <= 2 || rh <= 2) return null;

  const ctx = source.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  const data = ctx.getImageData(sx, sy, rw, rh).data;

  let minX = rw;
  let minY = rh;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < rh; y++) {
    for (let x = 0; x < rw; x++) {
      if (data[(y * rw + x) * 4 + 3] > 32) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) return null;

  const pad = 2;
  const bx = Math.max(0, minX - pad);
  const by = Math.max(0, minY - pad);
  const bw = Math.min(rw - bx, maxX - minX + 1 + pad * 2);
  const bh = Math.min(rh - by, maxY - minY + 1 + pad * 2);

  const out = document.createElement('canvas');
  out.width = bw;
  out.height = bh;
  const octx = out.getContext('2d');
  if (!octx) return null;
  octx.drawImage(source, sx + bx, sy + by, bw, bh, 0, 0, bw, bh);
  return out;
}

function processCharacterSheet(img: HTMLImageElement): CharacterSheet | null {
  const c = prescaleToCanvas(img, 1200, 320);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  const d = ctx.getImageData(0, 0, c.width, c.height);
  const p = d.data;

  for (let i = 0; i < p.length; i += 4) {
    if (p[i + 3] > 0 && isPureMagenta(p[i], p[i + 1], p[i + 2])) {
      p[i + 3] = 0;
    }
  }
  ctx.putImageData(d, 0, 0);

  const fw = Math.floor(c.width / 5);
  const boxes: SpriteBox[] = [];
  for (let f = 0; f < 5; f++) {
    let x0 = fw;
    let y0 = c.height;
    let x1 = -1;
    let y1 = -1;
    for (let y = 0; y < c.height; y++) {
      for (let x = 0; x < fw; x++) {
        if (p[(y * c.width + f * fw + x) * 4 + 3] > 35) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
      }
    }
    if (x1 < 0) return null;
    boxes.push({ x: f * fw + x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 });
  }
  return { canvas: c, boxes, scale: 72 / boxes[0].h };
}

function toDataUrl(canvas: HTMLCanvasElement | null): string | null {
  if (!canvas) return null;
  try {
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}

export function createEmptyAssets(): GameAssets {
  return {
    sheet: null,
    outfits: { granjero: null, gala: null },
    backgrounds: { camino: null, patio: null, plaza: null },
    props: {
      mate: null,
      star: null,
      heart: null,
      chair: null,
      bush: null,
      dirt: null,
      swing: null,
    },
    uiCanvas: {
      badgeTrike: null,
      badgeShovel: null,
      badgeDino: null,
      badgeMate: null,
    },
    uiUrls: {
      clasicoPreview: null,
      heartFull: null,
      heartEmpty: null,
      star: null,
      mate: null,
      badgeTrike: null,
      badgeShovel: null,
      badgeDino: null,
      badgeMate: null,
      btnLeft: null,
      btnRight: null,
      btnJump: null,
      btnPower: null,
      btnPause: null,
      soundOn: null,
      soundOff: null,
    },
    ready: false,
  };
}

export async function loadGameAssets(): Promise<GameAssets> {
  const assets = createEmptyAssets();

  const [
    sheetImg,
    granjeroImg,
    galaImg,
    bgCamino,
    bgPatio,
    bgPlaza,
    itemsImg,
    uiImg,
  ] = await Promise.all([
    loadImage(ASSET_URLS.spritesheet),
    loadImage(ASSET_URLS.granjero),
    loadImage(ASSET_URLS.gala),
    loadImage(ASSET_URLS.bgCamino),
    loadImage(ASSET_URLS.bgPatio),
    loadImage(ASSET_URLS.bgPlaza),
    loadImage(ASSET_URLS.itemsSheet),
    loadImage(ASSET_URLS.uiSheet),
  ]);

  if (sheetImg) {
    assets.sheet = processCharacterSheet(sheetImg);
    if (assets.sheet) {
      const b0 = assets.sheet.boxes[0];
      const preview = document.createElement('canvas');
      preview.width = b0.w;
      preview.height = b0.h;
      const pctx = preview.getContext('2d');
      if (pctx) {
        pctx.drawImage(assets.sheet.canvas, b0.x, b0.y, b0.w, b0.h, 0, 0, b0.w, b0.h);
        assets.uiUrls.clasicoPreview = toDataUrl(preview);
      }
    }
  }

  // Pre-scale outfits & parallax backgrounds once for silky 60fps Android rendering
  assets.outfits.granjero = granjeroImg ? prescaleToCanvas(granjeroImg, 180, 220) : null;
  assets.outfits.gala = galaImg ? prescaleToCanvas(galaImg, 180, 220) : null;
  assets.backgrounds.camino = bgCamino ? prescaleToCanvas(bgCamino, 1120, 630) : null;
  assets.backgrounds.patio = bgPatio ? prescaleToCanvas(bgPatio, 1120, 630) : null;
  assets.backgrounds.plaza = bgPlaza ? prescaleToCanvas(bgPlaza, 1120, 630) : null;

  if (itemsImg) {
    const keyed = chromaKeyMagenta(itemsImg, 1024);
    assets.props.mate = cropTightRegion(keyed, 0.04, 0.05, 0.21, 0.41);
    assets.props.star = cropTightRegion(keyed, 0.22, 0.08, 0.39, 0.40);
    assets.props.heart = cropTightRegion(keyed, 0.62, 0.12, 0.77, 0.38);
    assets.props.chair = cropTightRegion(keyed, 0.03, 0.45, 0.25, 0.94);
    assets.props.bush = cropTightRegion(keyed, 0.26, 0.50, 0.51, 0.90);
    assets.props.dirt = cropTightRegion(keyed, 0.52, 0.54, 0.77, 0.91);
    assets.props.swing = cropTightRegion(keyed, 0.79, 0.44, 0.95, 0.92);
  }

  if (uiImg) {
    const keyed = chromaKeyMagenta(uiImg, 1024);
    const heartFull = cropTightRegion(keyed, 0.02, 0.08, 0.15, 0.32);
    const heartEmpty = cropTightRegion(keyed, 0.15, 0.08, 0.26, 0.32);
    const star = cropTightRegion(keyed, 0.26, 0.08, 0.38, 0.32);
    const mate = cropTightRegion(keyed, 0.39, 0.08, 0.49, 0.33);

    const badgeTrike = cropTightRegion(keyed, 0.84, 0.085, 0.902, 0.175);
    const badgeShovel = cropTightRegion(keyed, 0.908, 0.085, 0.972, 0.175);
    const badgeDino = cropTightRegion(keyed, 0.84, 0.212, 0.902, 0.305);
    const badgeMate = cropTightRegion(keyed, 0.908, 0.212, 0.972, 0.305);

    const btnLeft = cropTightRegion(keyed, 0.02, 0.39, 0.21, 0.66);
    const btnRight = cropTightRegion(keyed, 0.23, 0.39, 0.41, 0.66);
    const btnJump = cropTightRegion(keyed, 0.44, 0.37, 0.62, 0.69);
    const btnPower = cropTightRegion(keyed, 0.64, 0.37, 0.82, 0.69);
    const btnPause = cropTightRegion(keyed, 0.83, 0.41, 0.98, 0.66);

    const soundOn = cropTightRegion(keyed, 0.635, 0.77, 0.715, 0.91);
    const soundOff = cropTightRegion(keyed, 0.72, 0.77, 0.805, 0.91);

    assets.uiCanvas = {
      badgeTrike,
      badgeShovel,
      badgeDino,
      badgeMate,
    };

    assets.uiUrls = {
      clasicoPreview: assets.uiUrls.clasicoPreview,
      heartFull: toDataUrl(heartFull),
      heartEmpty: toDataUrl(heartEmpty),
      star: toDataUrl(star),
      mate: toDataUrl(mate),
      badgeTrike: toDataUrl(badgeTrike),
      badgeShovel: toDataUrl(badgeShovel),
      badgeDino: toDataUrl(badgeDino),
      badgeMate: toDataUrl(badgeMate),
      btnLeft: toDataUrl(btnLeft),
      btnRight: toDataUrl(btnRight),
      btnJump: toDataUrl(btnJump),
      btnPower: toDataUrl(btnPower),
      btnPause: toDataUrl(btnPause),
      soundOn: toDataUrl(soundOn),
      soundOff: toDataUrl(soundOff),
    };
  }

  assets.ready = true;
  return assets;
}
