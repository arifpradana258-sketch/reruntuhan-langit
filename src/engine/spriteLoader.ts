import type {
  AttackFrameDef,
  FinalAttackConfig,
  GolemJsonConfig,
  JongkokJalanConfig,
  LoadedAttackAssets,
  LoadedCrouchWalkAssets,
  LoadedFinalAttackAssets,
  LoadedGolemAssets,
  LoadedSpriteAssets,
  SeranganConfig,
  SpriteConfig,
} from '../types/game';

function resolveAssetUrl(path: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = path.startsWith('/') ? path.slice(1) : path;
  return `${normalizedBase}${cleanPath}`;
}

const CONFIG_URL = resolveAssetUrl('assets/aistudio/animasi_5823daed.json');
const SPRITESHEET_URL = resolveAssetUrl('assets/aistudio/spritesheet_rapi_c9b7103f.png');
const SERANGAN_CONFIG_URL = resolveAssetUrl('assets/aistudio/serangan_8835376c.json');
const JONGKOK_JALAN_CONFIG_URL = resolveAssetUrl('assets/aistudio/jongkok_jalan_84152492.json');
const GOLEM_CONFIG_URL = resolveAssetUrl('assets/aistudio/golem_batu_1989bbc7.json');
const FINAL_ATTACK_CONFIG_URL = resolveAssetUrl('assets/aistudio/final_attack_c0355db5.json');
const CREATOR_LOGO_URL = resolveAssetUrl('assets/aistudio/logo_arif_55543f44.png');

const SERANGAN_IMAGE_CANDIDATES = [
  resolveAssetUrl('assets/aistudio/serangan_8da44b7e.png'),
  resolveAssetUrl('assets/aistudio/serangan.png'),
  resolveAssetUrl('assets/aistudio/serangan_2.png'),
  resolveAssetUrl('serangan.png'),
  resolveAssetUrl('serangan_2.png'),
];

const JONGKOK_JALAN_IMAGE_CANDIDATES = [
  resolveAssetUrl('assets/aistudio/jongkok_jalan_52815db8.png'),
  resolveAssetUrl('assets/aistudio/jongkok_jalan.png'),
  resolveAssetUrl('jongkok_jalan.png'),
];

const GOLEM_IMAGE_CANDIDATES = [
  resolveAssetUrl('assets/aistudio/golem_batu_746d87f2.png'),
  resolveAssetUrl('assets/aistudio/golem_batu.png'),
  resolveAssetUrl('golem_batu.png'),
];

const FINAL_ATTACK_IMAGE_CANDIDATES = [
  resolveAssetUrl('assets/aistudio/final_attack_64abaeac.png'),
  resolveAssetUrl('assets/aistudio/final_attack.png'),
  resolveAssetUrl('final_attack.png'),
];

const BOLA_API_IMAGE_CANDIDATES = [
  resolveAssetUrl('assets/aistudio/bola_api.png'),
  resolveAssetUrl('assets/bola_api.png'),
  resolveAssetUrl('bola_api.png'),
];

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Gagal memuat sprite sheet: ${src}`));
    img.src = src;
  });
}

async function loadFirstAvailableImage(candidates: string[]): Promise<HTMLImageElement | null> {
  for (const src of candidates) {
    try {
      return await loadImage(src);
    } catch {
      // Try next candidate
    }
  }
  return null;
}

function isNearWhite(r: number, g: number, b: number, a: number): boolean {
  if (a < 16) return false;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return r >= 232 && g >= 232 && b >= 232 && max - min <= 24;
}

/**
 * Flood-fills connected near-white pixels starting from the frame's outer edges.
 * Removes solid white backgrounds cleanly without punching holes in interior white pixels.
 */
function stripExteriorWhiteBackground(canvas: HTMLCanvasElement): boolean {
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  const w = canvas.width;
  const h = canvas.height;
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const tryEnqueue = (x: number, y: number) => {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const idx = y * w + x;
    if (visited[idx]) return;
    const p = idx * 4;
    if (data[p + 3] === 0 || isNearWhite(data[p], data[p + 1], data[p + 2], data[p + 3])) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    tryEnqueue(x, 0);
    tryEnqueue(x, h - 1);
  }
  for (let y = 1; y < h - 1; y++) {
    tryEnqueue(0, y);
    tryEnqueue(w - 1, y);
  }

  let clearedAny = false;
  while (head < tail) {
    const idx = queue[head++];
    const p = idx * 4;
    if (data[p + 3] > 0 && isNearWhite(data[p], data[p + 1], data[p + 2], data[p + 3])) {
      data[p + 3] = 0;
      clearedAny = true;
    }

    const x = idx % w;
    const y = (idx / w) | 0;
    if (x > 0) tryEnqueue(x - 1, y);
    if (x < w - 1) tryEnqueue(x + 1, y);
    if (y > 0) tryEnqueue(x, y - 1);
    if (y < h - 1) tryEnqueue(x, y + 1);
  }

  if (clearedAny) {
    ctx.putImageData(imgData, 0, 0);
  }
  return clearedAny;
}

function sliceFramesFromCoords(
  source: HTMLImageElement | HTMLCanvasElement,
  frames: AttackFrameDef[],
  frameW: number,
  frameH: number,
): HTMLCanvasElement[] {
  return frames.map((f) => {
    const c = document.createElement('canvas');
    c.width = frameW;
    c.height = frameH;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(source, f.x, f.y, frameW, frameH, 0, 0, frameW, frameH);
      stripExteriorWhiteBackground(c);
    }
    return c;
  });
}

/**
 * Generates a crisp pixel-art fireball & explosion sheet matching serangan_8835376c.json
 * (1536x256: frames at x=0, 384, 768 for bolaApi + x=1152 for ledakan, pivot [288, 128])
 * when bola_api.png is not provided in the workspace.
 */
function buildProceduralBolaApiSheet(cfg: SeranganConfig): HTMLCanvasElement {
  const frameW = cfg.bolaApi.lebarFrame; // 384
  const frameH = cfg.bolaApi.tinggiFrame; // 256
  const sheet = document.createElement('canvas');
  sheet.width = frameW * 4;
  sheet.height = frameH;
  const ctx = sheet.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const px = 4; // crisp 4px pixel blocks at native 384x256 (scales by 0.63 cleanly)
  const plot = (ox: number, oy: number, gx: number, gy: number, gw: number, gh: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(ox + gx * px, oy + gy * px, gw * px, gh * px);
  };

  // Frames 0, 1, 2: Fireball projectile centered around pivot [288, 128]
  for (let i = 0; i < 3; i++) {
    const ox = i * frameW;
    const oy = 0;
    const pivX = Math.floor(cfg.bolaApi.pivot[0] / px); // 72
    const pivY = Math.floor(cfg.bolaApi.pivot[1] / px); // 32
    const tailReach = 12 + i * 7;

    // Outer crimson flame aura & trailing comet tail (extending left of pivot)
    for (let dx = -tailReach; dx <= 8; dx++) {
      const t = (dx + tailReach) / (tailReach + 8);
      const halfH = Math.max(1, Math.round(t * 7 + (dx % 2 === 0 ? 1 : -1) * (i % 2)));
      plot(ox, oy, pivX + dx, pivY - halfH, 1, halfH * 2 + 1, '#c92a1d');
    }
    // Flickering tail sparks
    plot(ox, oy, pivX - tailReach - 4, pivY - 2, 2, 2, '#ff6d24');
    plot(ox, oy, pivX - tailReach - 2, pivY + 3, 2, 2, '#ff9f1c');

    // Mid orange fireball body
    for (let dy = -6; dy <= 6; dy++) {
      for (let dx = -10 - i * 3; dx <= 6; dx++) {
        if ((dx * dx) / ((10 + i * 2) ** 2) + (dy * dy) / 36 <= 0.85) {
          plot(ox, oy, pivX + dx, pivY + dy, 1, 1, '#ff731d');
        }
      }
    }

    // Bright gold core
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -5; dx <= 5; dx++) {
        if (dx * dx + dy * dy <= 22) {
          plot(ox, oy, pivX + dx, pivY + dy, 1, 1, '#ffd447');
        }
      }
    }

    // White-hot center highlight
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 3; dx++) {
        if (dx * dx + dy * dy <= 7) {
          plot(ox, oy, pivX + dx, pivY + dy, 1, 1, '#fff9d6');
        }
      }
    }
  }

  // Frame 3 (x = 1152, y = 0): Explosion burst centered around pivot [288, 128]
  {
    const ox = 3 * frameW;
    const oy = 0;
    const pivX = Math.floor(cfg.ledakan.pivot[0] / px);
    const pivY = Math.floor(cfg.ledakan.pivot[1] / px);

    // Radial crimson blast spikes
    for (let a = 0; a < 12; a++) {
      const ang = (a / 12) * Math.PI * 2;
      const dist = 14 + (a % 2) * 5;
      for (let r = 4; r <= dist; r++) {
        const gx = Math.round(pivX + Math.cos(ang) * r);
        const gy = Math.round(pivY + Math.sin(ang) * r);
        plot(ox, oy, gx - 1, gy - 1, 3, 3, r > 11 ? '#d9311e' : '#ff7b1c');
      }
    }

    // Bright explosion core
    for (let dy = -9; dy <= 9; dy++) {
      for (let dx = -9; dx <= 9; dx++) {
        const d2 = dx * dx + dy * dy;
        if (d2 <= 81) {
          const color = d2 <= 18 ? '#fffbe0' : d2 <= 44 ? '#ffd645' : '#ff7a22';
          plot(ox, oy, pivX + dx, pivY + dy, 1, 1, color);
        }
      }
    }
  }

  return sheet;
}

async function loadAttackAssets(): Promise<LoadedAttackAssets> {
  const cfg = await fetch(SERANGAN_CONFIG_URL).then((r) => {
    if (!r.ok) throw new Error(`Gagal memuat konfigurasi serangan: ${r.status}`);
    return r.json() as Promise<SeranganConfig>;
  });

  const seranganImg = await loadFirstAvailableImage(SERANGAN_IMAGE_CANDIDATES);
  if (!seranganImg) {
    throw new Error('Gagal memuat sprite sheet serangan.');
  }

  const bolaApiImg = await loadFirstAvailableImage(BOLA_API_IMAGE_CANDIDATES);
  const usingFallbackBolaApi = !bolaApiImg;
  const bolaSource = bolaApiImg ?? buildProceduralBolaApiSheet(cfg);

  const seranganFrames = sliceFramesFromCoords(
    seranganImg,
    cfg.serangan.frames,
    cfg.serangan.lebarFrame,
    cfg.serangan.tinggiFrame,
  );

  const bolaApiFrames = sliceFramesFromCoords(
    bolaSource,
    cfg.bolaApi.frames,
    cfg.bolaApi.lebarFrame,
    cfg.bolaApi.tinggiFrame,
  );

  const ledakanFrames = sliceFramesFromCoords(
    bolaSource,
    cfg.ledakan.frames,
    cfg.ledakan.lebarFrame,
    cfg.ledakan.tinggiFrame,
  );

  return {
    config: cfg,
    seranganFrames,
    bolaApiFrames,
    ledakanFrames,
    usingFallbackBolaApi,
  };
}

async function loadCrouchWalkAssets(): Promise<LoadedCrouchWalkAssets> {
  const cfg = await fetch(JONGKOK_JALAN_CONFIG_URL).then((r) => {
    if (!r.ok) throw new Error(`Gagal memuat konfigurasi jongkokJalan: ${r.status}`);
    return r.json() as Promise<JongkokJalanConfig>;
  });

  const img = await loadFirstAvailableImage(JONGKOK_JALAN_IMAGE_CANDIDATES);
  if (!img) {
    throw new Error('Gagal memuat sprite sheet jongkok_jalan.png.');
  }

  let cleanedBackground = false;
  const byIndex = new Map<number, HTMLCanvasElement>();

  for (const f of cfg.frames) {
    const fw = f.w || cfg.lebarFrame;
    const fh = f.h || cfg.tinggiFrame;
    const c = document.createElement('canvas');
    c.width = fw;
    c.height = fh;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, fw, fh);
      ctx.drawImage(img, f.x, f.y, fw, fh, 0, 0, fw, fh);
      if (stripExteriorWhiteBackground(c)) {
        cleanedBackground = true;
      }
    }
    byIndex.set(f.index, c);
  }

  const orderedFrames = cfg.animasi.jongkokJalan.urutan
    .map((idx) => byIndex.get(idx))
    .filter((c): c is HTMLCanvasElement => Boolean(c));

  return {
    config: cfg,
    frames: orderedFrames,
    cleanedBackground,
  };
}

const LOGO_PALETTE: ReadonlyArray<readonly [number, number, number, string]> = [
  [235, 92, 71, '#eb5c47'],   // Coral red inner A
  [252, 236, 94, '#fcec5e'],  // Bright yellow outer body
  [244, 184, 217, '#f4b8d9'], // Pale pink glitch layer
  [253, 241, 189, '#fdf1bd'], // Warm cream glitch layer
  [234, 238, 245, '#eaeef5'], // Crisp light glitch sliver
];

function snapToLogoPalette(r: number, g: number, b: number): string {
  let bestHex = LOGO_PALETTE[1][3];
  let bestDist = Infinity;
  for (const [pr, pg, pb, hex] of LOGO_PALETTE) {
    const dr = r - pr;
    const dg = g - pg;
    const db = b - pb;
    const dist = dr * dr + dg * dg + db * db;
    if (dist < bestDist) {
      bestDist = dist;
      bestHex = hex;
    }
  }
  return bestHex;
}

async function loadCreatorLogoPixelArt(): Promise<HTMLCanvasElement | null> {
  try {
    const img = await loadImage(CREATOR_LOGO_URL);
    const workW = 224;
    const workH = Math.max(64, Math.round((img.height / img.width) * workW));
    const work = document.createElement('canvas');
    work.width = workW;
    work.height = workH;
    const wCtx = work.getContext('2d');
    if (!wCtx) return null;

    wCtx.imageSmoothingEnabled = false;
    wCtx.drawImage(img, 0, 0, workW, workH);

    const imgData = wCtx.getImageData(0, 0, workW, workH);
    const data = imgData.data;

    // Strip white background and soft gray outer shadow via border flood-fill
    const isBgOrShadow = (r: number, g: number, b: number, a: number): boolean => {
      if (a < 180) return true;
      const min = Math.min(r, g, b);
      const max = Math.max(r, g, b);
      return min >= 214 && max - min <= 26;
    };

    const visited = new Uint8Array(workW * workH);
    const queue = new Int32Array(workW * workH);
    let head = 0;
    let tail = 0;

    const tryEnqueue = (x: number, y: number) => {
      if (x < 0 || x >= workW || y < 0 || y >= workH) return;
      const idx = y * workW + x;
      if (visited[idx]) return;
      const p = idx * 4;
      if (isBgOrShadow(data[p], data[p + 1], data[p + 2], data[p + 3])) {
        visited[idx] = 1;
        queue[tail++] = idx;
      }
    };

    for (let x = 0; x < workW; x++) {
      tryEnqueue(x, 0);
      tryEnqueue(x, workH - 1);
    }
    for (let y = 1; y < workH - 1; y++) {
      tryEnqueue(0, y);
      tryEnqueue(workW - 1, y);
    }

    while (head < tail) {
      const idx = queue[head++];
      data[idx * 4 + 3] = 0;
      const x = idx % workW;
      const y = (idx / workW) | 0;
      if (x > 0) tryEnqueue(x - 1, y);
      if (x < workW - 1) tryEnqueue(x + 1, y);
      if (y > 0) tryEnqueue(x, y - 1);
      if (y < workH - 1) tryEnqueue(x, y + 1);
    }

    // Find tight bounding box of logo pixels
    let minX = workW;
    let minY = workH;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < workH; y++) {
      for (let x = 0; x < workW; x++) {
        const a = data[(y * workW + x) * 4 + 3];
        if (a >= 180) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX < minX || maxY < minY) return null;

    const boxW = maxX - minX + 1;
    const boxH = maxY - minY + 1;
    const gridW = 42;
    const gridH = Math.max(24, Math.round((boxH / boxW) * gridW));

    const pixelColors: (string | null)[][] = Array.from({ length: gridH }, () =>
      Array<string | null>(gridW).fill(null),
    );

    // Point-sample and quantize each cell onto a crisp pixel-art grid
    for (let gy = 0; gy < gridH; gy++) {
      for (let gx = 0; gx < gridW; gx++) {
        const cx = minX + Math.min(boxW - 1, Math.floor(((gx + 0.5) / gridW) * boxW));
        const cy = minY + Math.min(boxH - 1, Math.floor(((gy + 0.5) / gridH) * boxH));
        const cIdx = (cy * workW + cx) * 4;

        let chosenR = data[cIdx];
        let chosenG = data[cIdx + 1];
        let chosenB = data[cIdx + 2];
        let opaque = data[cIdx + 3] >= 180;

        if (!opaque) {
          // Check small 3x3 neighborhood so sharp glitch streaks aren't lost
          let hits = 0;
          let bestChroma = -1;
          for (let oy = -1; oy <= 1; oy++) {
            for (let ox = -1; ox <= 1; ox++) {
              const sx = Math.max(minX, Math.min(maxX, cx + ox));
              const sy = Math.max(minY, Math.min(maxY, cy + oy));
              const sIdx = (sy * workW + sx) * 4;
              if (data[sIdx + 3] >= 180) {
                hits++;
                const r = data[sIdx];
                const g = data[sIdx + 1];
                const b = data[sIdx + 2];
                const chroma = Math.max(r, g, b) - Math.min(r, g, b);
                if (chroma > bestChroma) {
                  bestChroma = chroma;
                  chosenR = r;
                  chosenG = g;
                  chosenB = b;
                }
              }
            }
          }
          if (hits >= 4) {
            opaque = true;
          }
        }

        if (opaque) {
          pixelColors[gy][gx] = snapToLogoPalette(chosenR, chosenG, chosenB);
        }
      }
    }

    const out = document.createElement('canvas');
    out.width = gridW + 2;
    out.height = gridH + 2;
    const oCtx = out.getContext('2d');
    if (!oCtx) return null;
    oCtx.imageSmoothingEnabled = false;

    // Pass 1: Hard 1px pixel drop-shadow for contrast against bright sky
    oCtx.fillStyle = '#1b2233';
    for (let gy = 0; gy < gridH; gy++) {
      for (let gx = 0; gx < gridW; gx++) {
        if (pixelColors[gy][gx]) {
          oCtx.fillRect(gx + 2, gy + 2, 1, 1);
        }
      }
    }

    // Pass 2: Crisp quantized pixel logo
    for (let gy = 0; gy < gridH; gy++) {
      for (let gx = 0; gx < gridW; gx++) {
        const col = pixelColors[gy][gx];
        if (col) {
          oCtx.fillStyle = col;
          oCtx.fillRect(gx + 1, gy + 1, 1, 1);
        }
      }
    }

    return out;
  } catch {
    return null;
  }
}

function stripPureWhitePockets(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imgData.data;
  let changed = false;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    if (min >= 242 && max - min <= 10) {
      data[i + 3] = 0;
      changed = true;
    }
  }
  if (changed) {
    ctx.putImageData(imgData, 0, 0);
  }
}

async function loadGolemAssets(): Promise<LoadedGolemAssets> {
  const cfg = await fetch(GOLEM_CONFIG_URL).then((r) => {
    if (!r.ok) throw new Error(`Gagal memuat konfigurasi golem_batu: ${r.status}`);
    return r.json() as Promise<GolemJsonConfig>;
  });

  const img = await loadFirstAvailableImage(GOLEM_IMAGE_CANDIDATES);
  if (!img) {
    throw new Error('Gagal memuat sprite sheet golem_batu.png.');
  }

  const orderedFrames: HTMLCanvasElement[] = [];
  const sorted = [...cfg.frames].sort((a, b) => a.index - b.index);
  for (const f of sorted) {
    const fw = f.width || cfg.meta.frameWidth;
    const fh = f.height || cfg.meta.frameHeight;
    const c = document.createElement('canvas');
    c.width = fw;
    c.height = fh;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, fw, fh);
      ctx.drawImage(img, f.x, f.y, fw, fh, 0, 0, fw, fh);
      stripExteriorWhiteBackground(c);
      stripPureWhitePockets(c);
    }
    orderedFrames[f.index] = c;
  }

  return {
    config: cfg,
    frames: orderedFrames,
  };
}

async function loadFinalAttackAssets(): Promise<LoadedFinalAttackAssets> {
  const cfg = await fetch(FINAL_ATTACK_CONFIG_URL).then((r) => {
    if (!r.ok) throw new Error(`Gagal memuat konfigurasi final_attack: ${r.status}`);
    return r.json() as Promise<FinalAttackConfig>;
  });

  const img = await loadFirstAvailableImage(FINAL_ATTACK_IMAGE_CANDIDATES);
  if (!img) {
    throw new Error('Gagal memuat sprite sheet final_attack.png.');
  }

  const orderedFrames: HTMLCanvasElement[] = [];
  const sorted = [...cfg.frames].sort((a, b) => a.index - b.index);
  for (const f of sorted) {
    const fw = f.width || cfg.meta.frameWidth;
    const fh = f.height || cfg.meta.frameHeight;
    const c = document.createElement('canvas');
    c.width = fw;
    c.height = fh;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, fw, fh);
      ctx.drawImage(img, f.x, f.y, fw, fh, 0, 0, fw, fh);

      // Only strip white background if the frame outer corners actually have opaque near-white pixels
      const cornerPx = ctx.getImageData(0, 0, 1, 1).data;
      if (cornerPx[3] > 16 && isNearWhite(cornerPx[0], cornerPx[1], cornerPx[2], cornerPx[3])) {
        stripExteriorWhiteBackground(c);
      }
    }
    orderedFrames[f.index] = c;
  }

  return {
    config: cfg,
    frames: orderedFrames,
  };
}

export async function loadSpriteAssets(): Promise<LoadedSpriteAssets> {
  const [
    configRes,
    sheetImg,
    attackAssets,
    crouchWalkAssets,
    golemAssets,
    finalAttackAssets,
    creatorLogoCanvas,
  ] = await Promise.all([
    fetch(CONFIG_URL).then((r) => {
      if (!r.ok) throw new Error(`Gagal memuat konfigurasi animasi: ${r.status}`);
      return r.json() as Promise<SpriteConfig>;
    }),
    loadImage(SPRITESHEET_URL),
    loadAttackAssets(),
    loadCrouchWalkAssets(),
    loadGolemAssets(),
    loadFinalAttackAssets(),
    loadCreatorLogoPixelArt(),
  ]);

  const { frameWidth, frameHeight, animations } = configRes;
  const animNames = Object.keys(animations) as Array<'idle' | 'jalan' | 'lompat' | 'jongkok'>;
  const frames = {} as Record<'idle' | 'jalan' | 'lompat' | 'jongkok', HTMLCanvasElement[]>;
  let cleanedBackground = false;

  for (const animName of animNames) {
    const def = animations[animName];
    const animFrames: HTMLCanvasElement[] = [];

    for (let col = 0; col < def.frames; col++) {
      const frameCanvas = document.createElement('canvas');
      frameCanvas.width = frameWidth;
      frameCanvas.height = frameHeight;
      const fCtx = frameCanvas.getContext('2d');
      if (fCtx) {
        fCtx.imageSmoothingEnabled = false;
        fCtx.clearRect(0, 0, frameWidth, frameHeight);
        fCtx.drawImage(
          sheetImg,
          col * frameWidth,
          def.row * frameHeight,
          frameWidth,
          frameHeight,
          0,
          0,
          frameWidth,
          frameHeight,
        );
        if (stripExteriorWhiteBackground(frameCanvas)) {
          cleanedBackground = true;
        }
      }
      animFrames.push(frameCanvas);
    }

    frames[animName] = animFrames;
  }

  return {
    config: configRes,
    frames,
    cleanedBackground: cleanedBackground || crouchWalkAssets.cleanedBackground,
    attack: attackAssets,
    crouchWalk: crouchWalkAssets,
    golem: golemAssets,
    finalAttack: finalAttackAssets,
    creatorLogoCanvas,
  };
}
