import type {
  AttackFrameDef,
  BoltJsonConfig,
  FinalAttackConfig,
  FinalBossJsonConfig,
  GolemJsonConfig,
  HujanEsConfig,
  HujanEsEffectName,
  IceEffectName,
  JongkokJalanConfig,
  LoadedAttackAssets,
  LoadedBoltAssets,
  LoadedCrouchWalkAssets,
  LoadedFinalAttackAssets,
  LoadedFinalBossAssets,
  LoadedGolemAssets,
  LoadedHujanEsAssets,
  LoadedIceAttackAssets,
  LoadedSpriteAssets,
  SeranganConfig,
  SeranganEsConfig,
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
const BOLT_CONFIG_URL = resolveAssetUrl('assets/aistudio/bolt_91c6341a.json');
const BOLT_SPRITESHEET_URL = resolveAssetUrl('assets/aistudio/bolt_4e177f04.png');
const BOLT_EFFECT_URL = resolveAssetUrl('assets/aistudio/bolt_efek_37f8b4bf.png');
const BOLT_PORTRAIT_URL = resolveAssetUrl('assets/aistudio/bolt_portrait_bd70b692.png');
const FINAL_BOSS_CONFIG_URL = resolveAssetUrl('assets/aistudio/final_boss_eade71b1.json');
const FINAL_BOSS_IMAGE_URL = resolveAssetUrl('assets/aistudio/final_boss_67e9ad0b.png');
const FINAL_BOSS_EFFECT_URL = resolveAssetUrl('assets/aistudio/final_boss_efek_3e61f9ac.png');
const FINAL_BOSS_PORTRAIT_URL = resolveAssetUrl('assets/aistudio/final_boss_portrait_8750265f.png');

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

const SERANGAN_ES_CONFIG_URL = resolveAssetUrl('assets/aistudio/serangan_es_7343e5ae.json');

const ES_KARAKTER_IMAGE_CANDIDATES = [
  resolveAssetUrl('assets/aistudio/es_karakter_f9563ef5.png'),
  resolveAssetUrl('assets/aistudio/es_karakter.png'),
  resolveAssetUrl('assets/es_karakter.png'),
  resolveAssetUrl('es_karakter.png'),
];

const ES_EFEK_IMAGE_CANDIDATES = [
  resolveAssetUrl('assets/aistudio/es_efek_849a0a5d.png'),
  resolveAssetUrl('assets/aistudio/es_efek.png'),
  resolveAssetUrl('assets/es_efek.png'),
  resolveAssetUrl('es_efek.png'),
];

const HUJAN_ES_CONFIG_URL = resolveAssetUrl('assets/aistudio/hujan_es_c2966677.json');

const HUJAN_ES_KARAKTER_IMAGE_CANDIDATES = [
  resolveAssetUrl('assets/aistudio/hujan_es_karakter_fa88500e.png'),
  resolveAssetUrl('assets/aistudio/hujan_es_karakter.png'),
  resolveAssetUrl('assets/hujan_es_karakter.png'),
  resolveAssetUrl('hujan_es_karakter.png'),
];

const HUJAN_ES_EFEK_IMAGE_CANDIDATES = [
  resolveAssetUrl('assets/aistudio/hujan_es_efek_207e7cb7.png'),
  resolveAssetUrl('assets/aistudio/hujan_es_efek.png'),
  resolveAssetUrl('assets/hujan_es_efek.png'),
  resolveAssetUrl('hujan_es_efek.png'),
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

function hasOpaqueWhiteCorner(canvas: HTMLCanvasElement): boolean {
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  const w = canvas.width;
  const h = canvas.height;
  const corners: Array<[number, number]> = [
    [0, 0],
    [w - 1, 0],
    [0, h - 1],
    [w - 1, h - 1],
  ];
  for (const [cx, cy] of corners) {
    const px = ctx.getImageData(cx, cy, 1, 1).data;
    if (px[3] > 16 && isNearWhite(px[0], px[1], px[2], px[3])) {
      return true;
    }
  }
  return false;
}

/**
 * Generates crisp pixel-art ice eruption spikes and shatter shards matching
 * serangan_es_7343e5ae.json (384x208 cells, pivot [24, 200]) when es_efek.png
 * is absent from the workspace.
 */
function buildProceduralEsEfekSheet(cfg: SeranganEsConfig): HTMLCanvasElement {
  const frameW = cfg.effects.frameWidth; // 384
  const frameH = cfg.effects.frameHeight; // 208
  const [pivX, pivY] = cfg.effects.pivot; // [24, 200]
  const sheet = document.createElement('canvas');
  sheet.width = frameW * 4;
  sheet.height = frameH * 2;
  const ctx = sheet.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const snap4 = (n: number) => Math.round(n / 4) * 4;

  // Draws a slanted diagonal faceted ice blade leaning forward like es_efek.png
  const drawSlantedCrystal = (
    ox: number,
    oy: number,
    baseX: number,
    baseY: number,
    baseHalfW: number,
    reachX: number,
    heightY: number,
  ) => {
    const steps = Math.max(4, Math.ceil(heightY / 4));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const curY = snap4(baseY - t * heightY);
      const centerX = snap4(baseX + Math.pow(t, 0.92) * reachX);
      const halfSpan = Math.max(2, Math.round(baseHalfW * (1 - t * 0.9)));
      const leftX = snap4(centerX - halfSpan);
      const spanW = Math.max(4, snap4(halfSpan * 2));

      // Crisp steel-blue crystal outline
      ctx.fillStyle = '#1e5b96';
      ctx.fillRect(ox + leftX - 4, oy + curY, spanW + 8, 4);

      // Shaded lower/right ice facet
      ctx.fillStyle = '#4ea3d1';
      ctx.fillRect(ox + leftX, oy + curY, spanW, 4);

      // Mid glacial cyan facet
      const midW = Math.max(4, snap4(spanW * 0.68));
      ctx.fillStyle = '#8ad8f0';
      ctx.fillRect(ox + leftX, oy + curY, midW, 4);

      // Bright frost-white upper ridge
      const hiW = Math.max(4, snap4(spanW * 0.34));
      ctx.fillStyle = t > 0.62 ? '#f4fbff' : '#c9f0fc';
      ctx.fillRect(ox + leftX + (t > 0.8 ? 0 : 4), oy + curY, hiW, 4);
    }

    // Razor tip pixel
    ctx.fillStyle = '#f4fbff';
    ctx.fillRect(ox + snap4(baseX + reachX), oy + snap4(baseY - heightY), 4, 4);
  };

  const drawFrostMist = (ox: number, oy: number, startX: number, width: number, puffs: number) => {
    ctx.fillStyle = 'rgba(186, 230, 253, 0.38)';
    for (let i = 0; i < puffs; i++) {
      const px = snap4(startX + (i / Math.max(1, puffs)) * width);
      const ph = 12 + ((i * 7) % 20);
      ctx.fillRect(ox + px, oy + pivY - ph, 16, ph);
    }
    ctx.fillStyle = '#7ebce0';
    ctx.fillRect(ox + snap4(startX), oy + pivY - 4, snap4(width), 4);
    ctx.fillStyle = '#d8f3fd';
    for (let x = 8; x < width - 8; x += 20) {
      ctx.fillRect(ox + snap4(startX + x), oy + pivY - 8, 8, 4);
    }
  };

  const drawDiamondShard = (
    ox: number,
    oy: number,
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    tilt = 0,
  ) => {
    for (let dy = -ry; dy <= ry; dy += 4) {
      const wFrac = 1 - Math.abs(dy) / Math.max(4, ry + 4);
      const hw = Math.max(2, snap4(rx * wFrac));
      const sx = snap4(cx + Math.round((dy / Math.max(4, ry)) * tilt) - hw);
      const sy = snap4(cy + dy);
      ctx.fillStyle = '#1e5b96';
      ctx.fillRect(ox + sx - 4, oy + sy, hw * 2 + 8, 4);
      ctx.fillStyle = dy < 0 ? '#d8f3fd' : '#6bc2e8';
      ctx.fillRect(ox + sx, oy + sy, hw * 2, 4);
      if (hw >= 4 && dy <= 0) {
        ctx.fillStyle = '#f4fbff';
        ctx.fillRect(ox + sx, oy + sy, hw, 4);
      }
    }
  };

  // Frame 0: duri_kecil (x=0, y=0) — aligns with hitbox x:+10..+82, height:62
  {
    const def = cfg.effects.frames.duri_kecil;
    drawFrostMist(def.x, def.y, pivX + 8, 76, 4);
    drawSlantedCrystal(def.x, def.y, pivX + 24, pivY, 12, 34, 42);
    drawSlantedCrystal(def.x, def.y, pivX + 34, pivY, 14, 48, 62);
    drawSlantedCrystal(def.x, def.y, pivX + 54, pivY, 10, 26, 30);
    // Tiny flying frost droplets
    ctx.fillStyle = '#8ad8f0';
    ctx.fillRect(def.x + pivX + 24, def.y + pivY - 32, 4, 4);
    ctx.fillRect(def.x + pivX + 72, def.y + pivY - 40, 4, 4);
  }

  // Frame 1: duri_sedang (x=384, y=0) — aligns with hitbox x:+10..+209, height:84
  {
    const def = cfg.effects.frames.duri_sedang;
    drawFrostMist(def.x, def.y, pivX + 8, 200, 7);
    drawSlantedCrystal(def.x, def.y, pivX + 40, pivY, 16, 44, 46);
    drawSlantedCrystal(def.x, def.y, pivX + 78, pivY, 20, 62, 68);
    drawSlantedCrystal(def.x, def.y, pivX + 124, pivY, 22, 82, 84);
    drawSlantedCrystal(def.x, def.y, pivX + 162, pivY, 16, 46, 52);
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(def.x + pivX + 196, def.y + pivY - 52, 4, 4);
    ctx.fillRect(def.x + pivX + 184, def.y + pivY - 68, 4, 4);
  }

  // Frame 2: duri_besar (x=768, y=0) — aligns with hitbox x:+10..+272, height:126
  {
    const def = cfg.effects.frames.duri_besar;
    drawFrostMist(def.x, def.y, pivX + 6, 268, 10);
    drawSlantedCrystal(def.x, def.y, pivX + 42, pivY, 22, 48, 56);
    drawSlantedCrystal(def.x, def.y, pivX + 86, pivY, 26, 78, 92);
    drawSlantedCrystal(def.x, def.y, pivX + 132, pivY, 28, 92, 114);
    drawSlantedCrystal(def.x, def.y, pivX + 172, pivY, 30, 100, 126);
    drawSlantedCrystal(def.x, def.y, pivX + 220, pivY, 20, 52, 74);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(def.x + pivX + 120, def.y + pivY - 108, 4, 4);
    ctx.fillRect(def.x + pivX + 252, def.y + pivY - 88, 4, 4);
  }

  // Frame 3: pecahan (x=1152, y=0) — shattered ice rubble + radial flying diamond shards
  {
    const def = cfg.effects.frames.pecahan;
    drawFrostMist(def.x, def.y, pivX + 10, 232, 9);
    drawSlantedCrystal(def.x, def.y, pivX + 36, pivY, 18, 30, 36);
    drawSlantedCrystal(def.x, def.y, pivX + 76, pivY, 22, 26, 44);
    drawSlantedCrystal(def.x, def.y, pivX + 158, pivY, 22, 28, 40);
    drawSlantedCrystal(def.x, def.y, pivX + 204, pivY, 18, 28, 32);

    drawDiamondShard(def.x, def.y, pivX + 68, pivY - 84, 8, 16, 8);
    drawDiamondShard(def.x, def.y, pivX + 106, pivY - 118, 8, 20, 4);
    drawDiamondShard(def.x, def.y, pivX + 144, pivY - 104, 10, 18, -4);
    drawDiamondShard(def.x, def.y, pivX + 186, pivY - 96, 8, 16, -8);
    drawDiamondShard(def.x, def.y, pivX + 222, pivY - 68, 8, 12, -10);
    drawDiamondShard(def.x, def.y, pivX + 124, pivY - 64, 6, 12, 0);
  }

  // Row 2 elements (elemen_duri_kecil, elemen_duri_besar, elemen_serpihan)
  {
    const d1 = cfg.effects.frames.elemen_duri_kecil;
    drawSlantedCrystal(d1.x, d1.y, pivX + 28, pivY, 14, 56, 68);
    const d2 = cfg.effects.frames.elemen_duri_besar;
    drawSlantedCrystal(d2.x, d2.y, pivX + 36, pivY, 26, 94, 118);
    const d3 = cfg.effects.frames.elemen_serpihan;
    drawDiamondShard(d3.x, d3.y, pivX + 42, pivY - 48, 8, 14, 8);
    drawDiamondShard(d3.x, d3.y, pivX + 74, pivY - 68, 8, 18, 0);
    drawDiamondShard(d3.x, d3.y, pivX + 104, pivY - 44, 8, 14, -8);
  }

  return sheet;
}

async function loadIceAttackAssets(): Promise<LoadedIceAttackAssets> {
  const cfg = await fetch(SERANGAN_ES_CONFIG_URL).then((r) => {
    if (!r.ok) throw new Error(`Gagal memuat konfigurasi serangan_es: ${r.status}`);
    return r.json() as Promise<SeranganEsConfig>;
  });

  const charImg = await loadFirstAvailableImage(ES_KARAKTER_IMAGE_CANDIDATES);
  if (!charImg) {
    throw new Error('Gagal memuat sprite sheet es_karakter.png.');
  }

  const efekImg = await loadFirstAvailableImage(ES_EFEK_IMAGE_CANDIDATES);
  const usingFallbackEffects = !efekImg;
  const efekSource = efekImg ?? buildProceduralEsEfekSheet(cfg);

  // Slice character frames in sequence order (0..9)
  const charFw = cfg.character.frameWidth;
  const charFh = cfg.character.frameHeight;
  const characterFrames: HTMLCanvasElement[] = cfg.character.sequence.map((seq) => {
    const def = cfg.characterFrames[seq.name];
    const fw = def?.width || charFw;
    const fh = def?.height || charFh;
    const c = document.createElement('canvas');
    c.width = fw;
    c.height = fh;
    const ctx = c.getContext('2d');
    if (ctx && def) {
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, fw, fh);
      ctx.drawImage(charImg, def.x, def.y, fw, fh, 0, 0, fw, fh);
      if (hasOpaqueWhiteCorner(c)) {
        stripExteriorWhiteBackground(c);
      }
    }
    return c;
  });

  // Slice effect frames
  const efFw = cfg.effects.frameWidth;
  const efFh = cfg.effects.frameHeight;
  const effectFrames = {} as Record<IceEffectName, HTMLCanvasElement>;
  (Object.keys(cfg.effects.frames) as IceEffectName[]).forEach((name) => {
    const def = cfg.effects.frames[name];
    const fw = def.width || efFw;
    const fh = def.height || efFh;
    const c = document.createElement('canvas');
    c.width = fw;
    c.height = fh;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, fw, fh);
      ctx.drawImage(efekSource, def.x, def.y, fw, fh, 0, 0, fw, fh);
      if (!usingFallbackEffects && hasOpaqueWhiteCorner(c)) {
        stripExteriorWhiteBackground(c);
      }
    }
    effectFrames[name] = c;
  });

  return {
    config: cfg,
    characterFrames,
    effectFrames,
    usingFallbackEffects,
  };
}

function buildProceduralHujanEsEfekSheet(cfg: HujanEsConfig): HTMLCanvasElement {
  const frameW = cfg.effects.frameWidth; // 256
  const frameH = cfg.effects.frameHeight; // 192
  const [pivX, pivY] = cfg.effects.pivot; // [128, 184]
  const sheet = document.createElement('canvas');
  sheet.width = frameW * 5;
  sheet.height = frameH;
  const ctx = sheet.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const snap4 = (n: number) => Math.round(n / 4) * 4;

  const drawFallingLance = (
    ox: number,
    oy: number,
    tipX: number,
    tipY: number,
    length: number,
    width: number,
    angleDeg = -20,
  ) => {
    const rad = (angleDeg * Math.PI) / 180;
    const cosA = Math.cos(rad);
    const sinA = Math.sin(rad);
    const steps = Math.max(4, Math.ceil(length / 4));

    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const dist = t * length;
      const cx = snap4(tipX - sinA * dist);
      const cy = snap4(tipY - cosA * dist);
      const halfW = Math.max(2, snap4(width * (1 - Math.pow(1 - t, 2)) * 0.5));
      const leftX = cx - halfW;
      const spanW = Math.max(4, halfW * 2);

      ctx.fillStyle = '#103960';
      ctx.fillRect(ox + leftX - 4, oy + cy, spanW + 8, 4);

      ctx.fillStyle = '#3884b0';
      ctx.fillRect(ox + leftX, oy + cy, spanW, 4);

      const midW = Math.max(4, snap4(spanW * 0.65));
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(ox + leftX, oy + cy, midW, 4);

      const hiW = Math.max(4, snap4(spanW * 0.32));
      ctx.fillStyle = t < 0.2 ? '#ffffff' : '#e0f2fe';
      ctx.fillRect(ox + leftX + (t > 0.5 ? 2 : 0), oy + cy, hiW, 4);
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + snap4(tipX) - 2, oy + snap4(tipY) - 2, 4, 4);
  };

  // Frame 0: es_tunggal (x=0)
  {
    const ox = 0;
    const oy = 0;
    ctx.fillStyle = 'rgba(186, 230, 253, 0.45)';
    ctx.fillRect(ox + pivX + 32, oy + pivY - 96, 6, 6);
    ctx.fillRect(ox + pivX + 44, oy + pivY - 120, 4, 4);
    ctx.fillRect(ox + pivX + 22, oy + pivY - 76, 4, 4);
    drawFallingLance(ox, oy, pivX, pivY, 86, 22, -20);
  }

  // Frame 1: kelompok_kecil (x=256)
  {
    const ox = 256;
    const oy = 0;
    ctx.fillStyle = 'rgba(186, 230, 253, 0.4)';
    ctx.fillRect(ox + pivX - 40, oy + pivY - 110, 8, 8);
    ctx.fillRect(ox + pivX + 40, oy + pivY - 130, 6, 6);
    drawFallingLance(ox, oy, pivX - 22, pivY - 14, 72, 18, -18);
    drawFallingLance(ox, oy, pivX + 4, pivY, 92, 24, -20);
    drawFallingLance(ox, oy, pivX + 32, pivY - 26, 68, 16, -22);
  }

  // Frame 2: hujan_lebat (x=512)
  {
    const ox = 512;
    const oy = 0;
    ctx.fillStyle = 'rgba(224, 242, 254, 0.35)';
    ctx.fillRect(ox + pivX - 60, oy + pivY - 140, 120, 4);
    ctx.fillRect(ox + pivX - 40, oy + pivY - 110, 100, 4);
    drawFallingLance(ox, oy, pivX - 52, pivY - 32, 74, 18, -20);
    drawFallingLance(ox, oy, pivX - 24, pivY - 8, 96, 26, -20);
    drawFallingLance(ox, oy, pivX + 6, pivY, 114, 30, -20);
    drawFallingLance(ox, oy, pivX + 38, pivY - 18, 92, 24, -20);
    drawFallingLance(ox, oy, pivX + 66, pivY - 44, 76, 18, -20);
  }

  // Frame 3: benturan_tanah (x=768)
  {
    const ox = 768;
    const oy = 0;
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(ox + pivX - 74, oy + pivY - 6, 148, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox + pivX - 48, oy + pivY - 10, 96, 4);

    const shards: Array<[number, number, number, number]> = [
      [-62, -26, 14, 20],
      [-38, -48, 16, 28],
      [-12, -72, 18, 36],
      [14, -68, 18, 34],
      [42, -42, 16, 26],
      [64, -22, 14, 18],
      [-20, -28, 12, 16],
      [22, -26, 12, 16],
    ];
    for (const [sx, sy, sw, sh] of shards) {
      ctx.fillStyle = '#103960';
      ctx.fillRect(ox + pivX + sx - 2, oy + pivY + sy - 2, sw + 4, sh + 4);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(ox + pivX + sx, oy + pivY + sy, sw, sh);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(ox + pivX + sx, oy + pivY + sy, Math.max(3, snap4(sw * 0.5)), sh);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ox + pivX + sx, oy + pivY + sy, 3, 3);
    }
  }

  // Frame 4: duri_beku (x=1024)
  {
    const ox = 1024;
    const oy = 0;
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(ox + pivX - 68, oy + pivY - 4, 136, 4);
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(ox + pivX - 46, oy + pivY - 6, 92, 2);

    const spikes: Array<[number, number, number, number, number]> = [
      [-54, 0, 14, -28, -6],
      [-34, 0, 18, -48, -4],
      [-12, 0, 22, -68, -2],
      [12, 0, 20, -58, 2],
      [36, 0, 16, -42, 4],
      [54, 0, 12, -26, 6],
    ];

    for (const [bx, by, bw, bh, tilt] of spikes) {
      const topY = pivY + bh;
      const botY = pivY + by;
      const h = botY - topY;
      const steps = Math.max(4, Math.ceil(h / 4));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const cy = snap4(botY - t * h);
        const curW = Math.max(2, snap4(bw * (1 - t * 0.85)));
        const cx = snap4(pivX + bx + t * tilt);
        ctx.fillStyle = '#103960';
        ctx.fillRect(ox + cx - curW - 2, oy + cy, curW * 2 + 4, 4);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(ox + cx - curW, oy + cy, curW * 2, 4);
        ctx.fillStyle = '#bae6fd';
        ctx.fillRect(ox + cx - curW, oy + cy, curW, 4);
        ctx.fillStyle = t > 0.7 ? '#ffffff' : '#f0f9ff';
        ctx.fillRect(ox + cx - curW, oy + cy, Math.max(2, snap4(curW * 0.4)), 4);
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ox + snap4(pivX + bx + tilt) - 1, oy + snap4(topY) - 1, 3, 3);
    }
  }

  return sheet;
}

async function loadIceRainAssets(
  fallbackIceAttack?: LoadedIceAttackAssets,
): Promise<LoadedHujanEsAssets> {
  const cfg = await fetch(HUJAN_ES_CONFIG_URL).then((r) => {
    if (!r.ok) throw new Error(`Gagal memuat konfigurasi hujan_es: ${r.status}`);
    return r.json() as Promise<HujanEsConfig>;
  });

  const charImg = await loadFirstAvailableImage(HUJAN_ES_KARAKTER_IMAGE_CANDIDATES);
  const efekImg = await loadFirstAvailableImage(HUJAN_ES_EFEK_IMAGE_CANDIDATES);
  const usingFallbackEffects = !efekImg;
  const efekSource = efekImg ?? buildProceduralHujanEsEfekSheet(cfg);

  const charFw = cfg.character.frameWidth;
  const charFh = cfg.character.frameHeight;
  const [targetPivX, targetPivY] = cfg.character.pivot;

  const characterFrames: HTMLCanvasElement[] = cfg.characterFrames.map((def, idx) => {
    const fw = def.width || charFw;
    const fh = def.height || charFh;
    const c = document.createElement('canvas');
    c.width = fw;
    c.height = fh;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, fw, fh);
      if (charImg) {
        ctx.drawImage(charImg, def.x, def.y, fw, fh, 0, 0, fw, fh);
        if (hasOpaqueWhiteCorner(c)) {
          stripExteriorWhiteBackground(c);
        }
      } else if (fallbackIceAttack && fallbackIceAttack.characterFrames.length > 0) {
        const srcIdx = Math.min(idx, fallbackIceAttack.characterFrames.length - 1);
        const srcCanvas = fallbackIceAttack.characterFrames[srcIdx];
        const [srcPivX, srcPivY] = fallbackIceAttack.config.character.pivot;
        const drawX = Math.round(targetPivX - srcPivX);
        const drawY = Math.round(targetPivY - srcPivY);
        ctx.drawImage(srcCanvas, drawX, drawY);
        // Subtle frost aura ring during charge/release phases
        if (idx >= 0 && idx <= 6) {
          ctx.fillStyle = idx <= 2 ? 'rgba(125, 211, 252, 0.25)' : 'rgba(186, 230, 253, 0.35)';
          const r = 18 + idx * 4;
          ctx.fillRect(targetPivX - r, targetPivY - 120 - Math.round(r * 0.4), r * 2, 4);
        }
      }
    }
    return c;
  });

  const efFw = cfg.effects.frameWidth;
  const efFh = cfg.effects.frameHeight;
  const effectFrames = {} as Record<HujanEsEffectName, HTMLCanvasElement>;
  for (const def of cfg.effects.frames) {
    const fw = def.width || efFw;
    const fh = def.height || efFh;
    const c = document.createElement('canvas');
    c.width = fw;
    c.height = fh;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, fw, fh);
      ctx.drawImage(efekSource, def.x, def.y, fw, fh, 0, 0, fw, fh);
      if (!usingFallbackEffects && hasOpaqueWhiteCorner(c)) {
        stripExteriorWhiteBackground(c);
      }
    }
    effectFrames[def.name] = c;
  }

  return {
    config: cfg,
    characterFrames,
    effectFrames,
    usingFallbackEffects,
  };
}

async function loadBoltAssets(): Promise<LoadedBoltAssets | null> {
  try {
    const [cfg, sheetImg, effectImg, portraitImg] = await Promise.all([
      fetch(BOLT_CONFIG_URL).then((r) => {
        if (!r.ok) throw new Error(`Gagal memuat bolt.json: ${r.status}`);
        return r.json() as Promise<BoltJsonConfig>;
      }),
      loadImage(BOLT_SPRITESHEET_URL),
      loadImage(BOLT_EFFECT_URL),
      loadImage(BOLT_PORTRAIT_URL),
    ]);

    const characterFrames: HTMLCanvasElement[] = [];
    const frameIndexByName: Record<string, number> = { ...(cfg.meta.frameIndexByName ?? {}) };
    const sorted = [...cfg.characterFrames].sort((a, b) => a.index - b.index);
    for (const f of sorted) {
      const fw = f.width || cfg.character.frameWidth;
      const fh = f.height || cfg.character.frameHeight;
      const c = document.createElement('canvas');
      c.width = fw;
      c.height = fh;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, fw, fh);
        ctx.drawImage(sheetImg, f.x, f.y, fw, fh, 0, 0, fw, fh);
        if (hasOpaqueWhiteCorner(c)) {
          stripExteriorWhiteBackground(c);
        }
      }
      characterFrames[f.index] = c;
      if (f.name) {
        frameIndexByName[f.name] = f.index;
      }
    }

    const effectFrames: Record<string, HTMLCanvasElement> = {};
    const effectMetaByName: Record<string, BoltJsonConfig['effects']['frames'][number]> = {};
    for (const ef of cfg.effects.frames) {
      const c = document.createElement('canvas');
      c.width = ef.width;
      c.height = ef.height;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, ef.width, ef.height);
        ctx.drawImage(effectImg, ef.x, ef.y, ef.width, ef.height, 0, 0, ef.width, ef.height);
        if (hasOpaqueWhiteCorner(c)) {
          stripExteriorWhiteBackground(c);
        }
      }
      effectFrames[ef.name] = c;
      effectMetaByName[ef.name] = ef;
    }

    const portraitCanvas = document.createElement('canvas');
    portraitCanvas.width = cfg.portrait.width || portraitImg.naturalWidth;
    portraitCanvas.height = cfg.portrait.height || portraitImg.naturalHeight;
    const pCtx = portraitCanvas.getContext('2d');
    if (pCtx) {
      pCtx.imageSmoothingEnabled = false;
      pCtx.clearRect(0, 0, portraitCanvas.width, portraitCanvas.height);
      pCtx.drawImage(portraitImg, 0, 0, portraitCanvas.width, portraitCanvas.height);
      if (hasOpaqueWhiteCorner(portraitCanvas)) {
        stripExteriorWhiteBackground(portraitCanvas);
      }
    }

    return {
      config: cfg,
      characterFrames,
      frameIndexByName,
      effectFrames,
      effectMetaByName,
      portraitCanvas,
    };
  } catch {
    return null;
  }
}

async function loadFinalBossAssets(): Promise<LoadedFinalBossAssets | null> {
  try {
    const [cfg, sheetImg, effectImg, portraitImg] = await Promise.all([
      fetch(FINAL_BOSS_CONFIG_URL).then((r) => {
        if (!r.ok) throw new Error(`Gagal memuat final_boss.json: ${r.status}`);
        return r.json() as Promise<FinalBossJsonConfig>;
      }),
      loadImage(FINAL_BOSS_IMAGE_URL),
      loadImage(FINAL_BOSS_EFFECT_URL),
      loadImage(FINAL_BOSS_PORTRAIT_URL),
    ]);

    const characterFrames: HTMLCanvasElement[] = [];
    const sorted = [...cfg.characterFrames].sort((a, b) => a.index - b.index);
    for (const f of sorted) {
      const fw = f.width || cfg.character.frameWidth;
      const fh = f.height || cfg.character.frameHeight;
      const c = document.createElement('canvas');
      c.width = fw;
      c.height = fh;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, fw, fh);
        ctx.drawImage(sheetImg, f.x, f.y, fw, fh, 0, 0, fw, fh);
        stripExteriorWhiteBackground(c);
      }
      characterFrames[f.index] = c;
    }

    const effectFrames: Record<string, HTMLCanvasElement> = {};
    for (const ef of cfg.effects.frames) {
      const c = document.createElement('canvas');
      c.width = ef.width;
      c.height = ef.height;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, ef.width, ef.height);
        ctx.drawImage(effectImg, ef.x, ef.y, ef.width, ef.height, 0, 0, ef.width, ef.height);
        stripExteriorWhiteBackground(c);
      }
      effectFrames[ef.name] = c;
    }

    const portraitCanvas = document.createElement('canvas');
    portraitCanvas.width = cfg.portrait.width || portraitImg.width;
    portraitCanvas.height = cfg.portrait.height || portraitImg.height;
    const pCtx = portraitCanvas.getContext('2d');
    if (pCtx) {
      pCtx.imageSmoothingEnabled = false;
      pCtx.clearRect(0, 0, portraitCanvas.width, portraitCanvas.height);
      pCtx.drawImage(portraitImg, 0, 0, portraitCanvas.width, portraitCanvas.height);
      stripExteriorWhiteBackground(portraitCanvas);
    }

    return {
      config: cfg,
      characterFrames,
      effectFrames,
      portraitCanvas,
    };
  } catch {
    return null;
  }
}

export async function loadSpriteAssets(): Promise<LoadedSpriteAssets> {
  const [
    configRes,
    sheetImg,
    attackAssets,
    crouchWalkAssets,
    golemAssets,
    finalAttackAssets,
    iceAttackAssets,
    boltAssets,
    finalBossAssets,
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
    loadIceAttackAssets(),
    loadBoltAssets(),
    loadFinalBossAssets(),
    loadCreatorLogoPixelArt(),
  ]);
  const iceRainAssets = await loadIceRainAssets(iceAttackAssets);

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
    iceAttack: iceAttackAssets,
    iceRain: iceRainAssets,
    bolt: boltAssets,
    finalBoss: finalBossAssets,
    creatorLogoCanvas,
  };
}
