import type {
  ArchmageRenderState,
  BiomeId,
  BossProjectileEntity,
  Collectible,
  EnemyProjectileEntity,
  FlowerPatch,
  Hazard,
  ManaOrbEntity,
  Platform,
  SkyWarningEntity,
  WorldProp,
} from '../types/game';

/**
 * Helper to create a crisp offscreen pixel-art canvas at native low-res pixels,
 * then draw it scaled up by `pixelScale` with imageSmoothingEnabled = false.
 */
function createPixelSprite(
  gridW: number,
  gridH: number,
  pixelScale: number,
  paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): HTMLCanvasElement {
  const low = document.createElement('canvas');
  low.width = gridW;
  low.height = gridH;
  const lCtx = low.getContext('2d')!;
  lCtx.imageSmoothingEnabled = false;
  paint(lCtx, gridW, gridH);

  const out = document.createElement('canvas');
  out.width = gridW * pixelScale;
  out.height = gridH * pixelScale;
  const oCtx = out.getContext('2d')!;
  oCtx.imageSmoothingEnabled = false;
  oCtx.drawImage(low, 0, 0, out.width, out.height);
  return out;
}

function pxRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function pxCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
) {
  ctx.fillStyle = color;
  const r2 = r * r;
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy <= r2) {
        ctx.fillRect(Math.round(cx + dx), Math.round(cy + dy), 1, 1);
      }
    }
  }
}

export interface BiomeTheme {
  id: BiomeId;
  skyBands: [string, string, string, string, string, string];
  celestial: 'none' | 'sun' | 'moon' | 'storm';
  starfield: boolean;
  cloudShadow: string;
  cloudMid: string;
  cloudTop: string;
  farProfile: 'rolling' | 'arches' | 'spires' | 'peaks' | 'crags';
  farHighlight: string;
  farMid: string;
  farDeep: string;
  midHighlight: string;
  midMid: string;
  midDeep: string;
  islandRockLight: string;
  islandRockMid: string;
  islandRockDark: string;
  islandRockCrack: string;
  islandGrassDark: string;
  islandGrassMid: string;
  islandGrassTop: string;
  trunkDark: string;
  trunkMid: string;
  trunkShadow: string;
  willowShadow: string;
  willowMid: string;
  willowLight: string;
  willowHighlight: string;
  stoneLight: string;
  stoneMid: string;
  stoneDark: string;
  stoneRune: string;
  earthDeep: string;
  earthMid: string;
  earthHighlight: string;
  earthShadow: string;
  grassDeep: string;
  grassMid: string;
  grassTop: string;
  grassTip: string;
  canopyLeftDark: string;
  canopyLeftMid: string;
  canopyRightDark: string;
  canopyRightMid: string;
  ambientMoteColor: string;
}

export const BIOME_THEMES: Record<BiomeId, BiomeTheme> = {
  sunlit_meadow: {
    id: 'sunlit_meadow',
    skyBands: ['#58a4e6', '#69b4ee', '#7dc3f4', '#94d1f8', '#addffb', '#c5ebfd'],
    celestial: 'none',
    starfield: false,
    cloudShadow: '#9cc0e3',
    cloudMid: '#cde4f7',
    cloudTop: '#f8fbff',
    farProfile: 'rolling',
    farHighlight: '#76c77c',
    farMid: '#4b9b68',
    farDeep: '#337655',
    midHighlight: '#8be060',
    midMid: '#4aa84d',
    midDeep: '#2b6f43',
    islandRockLight: '#79819b',
    islandRockMid: '#585f76',
    islandRockDark: '#41475a',
    islandRockCrack: '#303546',
    islandGrassDark: '#399646',
    islandGrassMid: '#64c953',
    islandGrassTop: '#8de666',
    trunkDark: '#3d2520',
    trunkMid: '#5b3931',
    trunkShadow: '#261512',
    willowShadow: '#8f7d60',
    willowMid: '#cbb998',
    willowLight: '#e6d8b8',
    willowHighlight: '#f6edd5',
    stoneLight: '#9ea3bb',
    stoneMid: '#73778d',
    stoneDark: '#4e5266',
    stoneRune: '#5ec7f5',
    earthDeep: '#2b1f20',
    earthMid: '#4c3a37',
    earthHighlight: '#68514b',
    earthShadow: '#352726',
    grassDeep: '#2c7e3e',
    grassMid: '#4ab54e',
    grassTop: '#7fe058',
    grassTip: '#9cf267',
    canopyLeftDark: '#1b1d2b',
    canopyLeftMid: '#26293b',
    canopyRightDark: '#54453f',
    canopyRightMid: '#735e54',
    ambientMoteColor: '#fff9d6',
  },
  golden_sunset: {
    id: 'golden_sunset',
    skyBands: ['#4c3563', '#824367', '#bd5a5d', '#e48358', '#f6b162', '#fde08e'],
    celestial: 'sun',
    starfield: false,
    cloudShadow: '#b85c6b',
    cloudMid: '#f09b7d',
    cloudTop: '#ffe3ad',
    farProfile: 'arches',
    farHighlight: '#b8686f',
    farMid: '#7d445d',
    farDeep: '#522c47',
    midHighlight: '#e89d4c',
    midMid: '#b56338',
    midDeep: '#783c2a',
    islandRockLight: '#b38b7d',
    islandRockMid: '#856058',
    islandRockDark: '#5e403e',
    islandRockCrack: '#3d2628',
    islandGrassDark: '#94522e',
    islandGrassMid: '#d6833c',
    islandGrassTop: '#f5b858',
    trunkDark: '#452423',
    trunkMid: '#693934',
    trunkShadow: '#2b1414',
    willowShadow: '#9e533e',
    willowMid: '#d67c4b',
    willowLight: '#f2ac5e',
    willowHighlight: '#ffe18c',
    stoneLight: '#c49d89',
    stoneMid: '#947266',
    stoneDark: '#634844',
    stoneRune: '#ffd15c',
    earthDeep: '#2e1b1f',
    earthMid: '#593632',
    earthHighlight: '#7a4b41',
    earthShadow: '#3d2224',
    grassDeep: '#8c4727',
    grassMid: '#cc7a35',
    grassTop: '#f2b149',
    grassTip: '#ffd86b',
    canopyLeftDark: '#261724',
    canopyLeftMid: '#3a2230',
    canopyRightDark: '#66342b',
    canopyRightMid: '#8c4b39',
    ambientMoteColor: '#ffd470',
  },
  twilight_mist: {
    id: 'twilight_mist',
    skyBands: ['#19334d', '#244d69', '#356f87', '#5394a1', '#7dbdb9', '#b0e0d4'],
    celestial: 'none',
    starfield: false,
    cloudShadow: '#497d8c',
    cloudMid: '#84bdbd',
    cloudTop: '#d4f2ea',
    farProfile: 'spires',
    farHighlight: '#5ba8a0',
    farMid: '#387578',
    farDeep: '#214d57',
    midHighlight: '#67d1aa',
    midMid: '#39967f',
    midDeep: '#1f5e57',
    islandRockLight: '#6e8c94',
    islandRockMid: '#4c656e',
    islandRockDark: '#33464f',
    islandRockCrack: '#202d36',
    islandGrassDark: '#236e63',
    islandGrassMid: '#3ead93',
    islandGrassTop: '#6ce6be',
    trunkDark: '#26333d',
    trunkMid: '#3d515e',
    trunkShadow: '#161f26',
    willowShadow: '#4f7a7c',
    willowMid: '#7ab3ad',
    willowLight: '#a9dbd0',
    willowHighlight: '#d9f7ed',
    stoneLight: '#8ea8b0',
    stoneMid: '#617a85',
    stoneDark: '#3e525c',
    stoneRune: '#66fff2',
    earthDeep: '#18242b',
    earthMid: '#2e454d',
    earthHighlight: '#45646b',
    earthShadow: '#203138',
    grassDeep: '#1f6b5f',
    grassMid: '#36a388',
    grassTop: '#62deb4',
    grassTip: '#8ef5ce',
    canopyLeftDark: '#122029',
    canopyLeftMid: '#1d323d',
    canopyRightDark: '#2d474c',
    canopyRightMid: '#446b6c',
    ambientMoteColor: '#8affeb',
  },
  starlit_night: {
    id: 'starlit_night',
    skyBands: ['#0d1229', '#161f42', '#212e5e', '#304380', '#445ba1', '#607bbf'],
    celestial: 'moon',
    starfield: true,
    cloudShadow: '#354880',
    cloudMid: '#5972b0',
    cloudTop: '#9cb5eb',
    farProfile: 'peaks',
    farHighlight: '#556eb3',
    farMid: '#344780',
    farDeep: '#1f2b57',
    midHighlight: '#7a94de',
    midMid: '#475fa3',
    midDeep: '#27386e',
    islandRockLight: '#6b78a8',
    islandRockMid: '#4b5580',
    islandRockDark: '#32395c',
    islandRockCrack: '#1d223b',
    islandGrassDark: '#395294',
    islandGrassMid: '#587ad1',
    islandGrassTop: '#8ab0ff',
    trunkDark: '#252642',
    trunkMid: '#3d4066',
    trunkShadow: '#151529',
    willowShadow: '#535f96',
    willowMid: '#808fd1',
    willowLight: '#b3c1f5',
    willowHighlight: '#e0e8ff',
    stoneLight: '#8b99c9',
    stoneMid: '#5e6b9c',
    stoneDark: '#3a446b',
    stoneRune: '#7cf2ff',
    earthDeep: '#14172b',
    earthMid: '#283052',
    earthHighlight: '#3d4875',
    earthShadow: '#1b2038',
    grassDeep: '#314987',
    grassMid: '#4d70bf',
    grassTop: '#7ca2f2',
    grassTip: '#a8c7ff',
    canopyLeftDark: '#0b0e1f',
    canopyLeftMid: '#181e3b',
    canopyRightDark: '#2a3154',
    canopyRightMid: '#414b7a',
    ambientMoteColor: '#b5d6ff',
  },
  obsidian_storm: {
    id: 'obsidian_storm',
    skyBands: ['#1b1326', '#331b36', '#59273d', '#8c3b40', '#ba5a43', '#e0854c'],
    celestial: 'storm',
    starfield: false,
    cloudShadow: '#422536',
    cloudMid: '#733b44',
    cloudTop: '#b56150',
    farProfile: 'crags',
    farHighlight: '#85454e',
    farMid: '#522938',
    farDeep: '#301726',
    midHighlight: '#a85a4a',
    midMid: '#693433',
    midDeep: '#3b1c22',
    islandRockLight: '#736570',
    islandRockMid: '#4d424d',
    islandRockDark: '#312933',
    islandRockCrack: '#1d171f',
    islandGrassDark: '#475742',
    islandGrassMid: '#6f875e',
    islandGrassTop: '#9cb578',
    trunkDark: '#291c1e',
    trunkMid: '#452e31',
    trunkShadow: '#170f11',
    willowShadow: '#614a42',
    willowMid: '#916c56',
    willowLight: '#bf8e65',
    willowHighlight: '#e8b474',
    stoneLight: '#827785',
    stoneMid: '#59505e',
    stoneDark: '#37303b',
    stoneRune: '#ff6b4a',
    earthDeep: '#1b141a',
    earthMid: '#382a30',
    earthHighlight: '#544044',
    earthShadow: '#241a1f',
    grassDeep: '#404d3c',
    grassMid: '#637855',
    grassTop: '#8ea36d',
    grassTip: '#b5c787',
    canopyLeftDark: '#120d17',
    canopyLeftMid: '#241826',
    canopyRightDark: '#3d2528',
    canopyRightMid: '#5e3836',
    ambientMoteColor: '#ff8754',
  },
};

export interface WorldArtBank {
  biome: BiomeId;
  theme: BiomeTheme;
  clouds: HTMLCanvasElement[];
  floatingIslands: HTMLCanvasElement[];
  willowTree: HTMLCanvasElement;
  ringMonolith: HTMLCanvasElement;
  runePillar: HTMLCanvasElement;
  tiltedTablet: HTMLCanvasElement;
  stoneStatue: HTMLCanvasElement;
  sanctuaryAltar: HTMLCanvasElement;
  cornerCanopyLeft: HTMLCanvasElement;
  cornerCanopyRight: HTMLCanvasElement;
  hillsFar: HTMLCanvasElement;
  hillsMid: HTMLCanvasElement;
}

function buildCloud(variant: number, theme: BiomeTheme): HTMLCanvasElement {
  const w = variant === 0 ? 110 : variant === 1 ? 82 : 140;
  const h = variant === 0 ? 46 : variant === 1 ? 36 : 56;
  return createPixelSprite(w, h, 3, (ctx) => {
    const puffs =
      variant === 0
        ? [
            [24, 28, 14],
            [42, 20, 17],
            [62, 18, 18],
            [82, 26, 13],
            [52, 28, 15],
          ]
        : variant === 1
          ? [
              [20, 22, 11],
              [38, 16, 14],
              [56, 21, 12],
            ]
          : [
              [26, 36, 16],
              [48, 26, 20],
              [72, 20, 22],
              [96, 26, 19],
              [116, 34, 14],
              [64, 36, 18],
            ];

    for (const [cx, cy, r] of puffs) {
      pxCircle(ctx, cx, cy + 3, r, theme.cloudShadow);
    }
    for (const [cx, cy, r] of puffs) {
      pxCircle(ctx, cx, cy + 1, r, theme.cloudMid);
    }
    for (const [cx, cy, r] of puffs) {
      pxCircle(ctx, cx, cy - 1, Math.max(4, r - 2), theme.cloudTop);
    }
    ctx.clearRect(0, h - 6, w, 6);
  });
}

function buildFloatingIsland(variant: number, theme: BiomeTheme): HTMLCanvasElement {
  const w = variant === 0 ? 112 : 84;
  const h = variant === 0 ? 104 : 84;
  return createPixelSprite(w, h, 3, (ctx) => {
    const topY = variant === 0 ? 48 : 38;
    const center = Math.floor(w / 2);

    // Jagged inverted rocky underside
    for (let row = 0; row < 38; row++) {
      const progress = row / 38;
      const halfSpan = Math.max(
        3,
        Math.floor(
          w * 0.44 * (1 - progress * progress * 0.88) + Math.sin(row * 0.7 + variant) * 4,
        ),
      );
      const y = topY + row;
      const left = center - halfSpan;
      const span = halfSpan * 2;
      pxRect(ctx, left, y, span, 1, theme.islandRockMid);
      pxRect(ctx, center + Math.floor(halfSpan * 0.25), y, Math.ceil(halfSpan * 0.75), 1, theme.islandRockDark);
      pxRect(ctx, left, y, Math.max(2, Math.floor(span * 0.18)), 1, theme.islandRockLight);
      if (row % 6 === 2 && halfSpan > 8) {
        pxRect(ctx, center - Math.floor(halfSpan * 0.35), y, 4, 2, theme.islandRockCrack);
      }
    }

    // Grass cap on top of floating island
    for (let x = 6; x < w - 6; x++) {
      const bump = Math.round(Math.sin(x * 0.18 + variant) * 2);
      pxRect(ctx, x, topY - 4 + bump, 1, 6, theme.islandGrassDark);
      pxRect(ctx, x, topY - 5 + bump, 1, 2, theme.islandGrassMid);
      if (x % 5 === 0) {
        pxRect(ctx, x, topY - 6 + bump, 1, 2, theme.islandGrassTop);
      }
    }

    // Small stone monolith / glowing crystal spire on island edge
    const monoX = variant === 0 ? w - 24 : 16;
    pxRect(ctx, monoX, topY - 16, 7, 13, theme.stoneMid);
    pxRect(ctx, monoX, topY - 16, 2, 13, theme.stoneLight);
    pxRect(ctx, monoX + 2, topY - 13, 3, 4, theme.stoneRune);

    // Pale/tinted weeping willow tree on floating island
    const tx = variant === 0 ? 40 : 48;
    const ty = topY - 4;
    pxRect(ctx, tx - 2, ty - 18, 4, 18, theme.trunkMid);
    pxRect(ctx, tx - 7, ty - 22, 6, 3, theme.trunkMid);
    pxRect(ctx, tx + 2, ty - 24, 7, 3, theme.trunkMid);

    const clusters = [
      [tx - 10, ty - 24, 9, 16],
      [tx, ty - 28, 10, 18],
      [tx + 9, ty - 25, 9, 15],
      [tx - 16, ty - 20, 7, 12],
      [tx + 16, ty - 21, 7, 13],
    ];
    for (const [cx, cy, r, drop] of clusters) {
      pxCircle(ctx, cx, cy, r, theme.willowMid);
      pxCircle(ctx, cx - 1, cy - 2, Math.max(3, r - 2), theme.willowLight);
      for (let fx = cx - r + 1; fx <= cx + r - 1; fx += 2) {
        const len = drop - Math.abs(fx - cx) * 0.6;
        pxRect(ctx, fx, cy, 1, len, theme.willowLight);
        pxRect(ctx, fx + 1, cy + 2, 1, Math.max(2, len - 3), theme.willowShadow);
      }
    }
  });
}

function buildGiantWillowTree(theme: BiomeTheme): HTMLCanvasElement {
  return createPixelSprite(190, 175, 3, (ctx) => {
    const trunkSegments = [
      [134, 146, 16, 29],
      [130, 124, 15, 24],
      [122, 104, 14, 24],
      [112, 86, 13, 22],
      [98, 72, 12, 18],
      [82, 60, 11, 15],
    ];
    for (const [x, y, w, h] of trunkSegments) {
      pxRect(ctx, x, y, w, h, theme.trunkDark);
      pxRect(ctx, x, y, Math.max(2, Math.floor(w * 0.32)), h, theme.trunkMid);
      pxRect(ctx, x + w - 3, y, 3, h, theme.trunkShadow);
    }
    pxRect(ctx, 50, 56, 36, 6, theme.trunkDark);
    pxRect(ctx, 94, 52, 42, 6, theme.trunkDark);
    pxRect(ctx, 116, 70, 30, 5, theme.trunkDark);
    pxRect(ctx, 36, 66, 26, 5, theme.trunkMid);

    const canopies = [
      [44, 62, 20, 34],
      [68, 48, 22, 36],
      [96, 40, 24, 38],
      [124, 46, 22, 36],
      [148, 62, 19, 32],
      [82, 64, 21, 34],
      [114, 68, 20, 34],
      [58, 76, 16, 28],
      [138, 80, 16, 28],
    ];

    for (const [cx, cy, r] of canopies) {
      pxCircle(ctx, cx, cy + 4, r, theme.willowShadow);
    }
    for (const [cx, cy, r, drop] of canopies) {
      pxCircle(ctx, cx, cy, r, theme.willowMid);
      pxCircle(ctx, cx - 2, cy - 3, Math.max(5, r - 3), theme.willowLight);
      pxCircle(ctx, cx - 3, cy - 5, Math.max(4, r - 7), theme.willowHighlight);

      for (let sx = cx - r + 2; sx <= cx + r - 2; sx += 2) {
        const dist = Math.abs(sx - cx);
        const strandLen = Math.max(8, Math.round(drop - dist * 0.7 + ((sx * 7) % 7)));
        pxRect(ctx, sx, cy + 2, 1, strandLen, theme.willowLight);
        pxRect(ctx, sx + 1, cy + 4, 1, Math.max(4, strandLen - 4), theme.willowShadow);
        if (sx % 4 === 0) {
          pxRect(ctx, sx, cy + 2, 1, Math.floor(strandLen * 0.5), theme.willowHighlight);
        }
      }
    }
  });
}

function buildRingMonolith(theme: BiomeTheme): HTMLCanvasElement {
  return createPixelSprite(26, 48, 3, (ctx) => {
    pxRect(ctx, 5, 22, 16, 26, theme.stoneMid);
    pxRect(ctx, 5, 22, 4, 26, theme.stoneLight);
    pxRect(ctx, 17, 22, 4, 26, theme.stoneDark);
    pxRect(ctx, 10, 28, 6, 2, theme.stoneRune);
    pxRect(ctx, 12, 30, 2, 8, theme.stoneRune);
    pxRect(ctx, 9, 38, 8, 2, theme.stoneDark);
    pxCircle(ctx, 13, 12, 9, theme.stoneMid);
    pxCircle(ctx, 11, 10, 7, theme.stoneLight);
    pxCircle(ctx, 14, 13, 7, theme.stoneDark);
    ctx.globalCompositeOperation = 'destination-out';
    pxCircle(ctx, 13, 12, 4, '#000');
    ctx.globalCompositeOperation = 'source-over';
  });
}

function buildRunePillar(theme: BiomeTheme): HTMLCanvasElement {
  return createPixelSprite(20, 42, 3, (ctx) => {
    pxRect(ctx, 4, 8, 12, 34, theme.stoneMid);
    pxRect(ctx, 4, 8, 3, 34, theme.stoneLight);
    pxRect(ctx, 13, 8, 3, 34, theme.stoneDark);
    pxRect(ctx, 6, 4, 8, 4, theme.stoneLight);
    pxRect(ctx, 8, 14, 4, 4, theme.stoneRune);
    pxRect(ctx, 9, 20, 2, 8, theme.stoneDark);
    pxRect(ctx, 7, 24, 6, 2, theme.stoneDark);
  });
}

function buildTiltedTablet(theme: BiomeTheme): HTMLCanvasElement {
  return createPixelSprite(28, 34, 3, (ctx) => {
    for (let i = 0; i < 24; i++) {
      const shift = Math.floor(i * 0.3);
      pxRect(ctx, 10 - shift, 6 + i, 12, 1, theme.stoneMid);
      pxRect(ctx, 10 - shift, 6 + i, 3, 1, theme.stoneLight);
      pxRect(ctx, 19 - shift, 6 + i, 3, 1, theme.stoneDark);
    }
    pxRect(ctx, 10, 14, 5, 5, theme.stoneRune);
  });
}

function buildStoneStatue(theme: BiomeTheme): HTMLCanvasElement {
  return createPixelSprite(30, 56, 3, (ctx) => {
    pxRect(ctx, 4, 42, 22, 14, theme.stoneMid);
    pxRect(ctx, 4, 42, 5, 14, theme.stoneLight);
    pxRect(ctx, 21, 42, 5, 14, theme.stoneDark);
    pxRect(ctx, 7, 20, 16, 22, theme.stoneMid);
    pxRect(ctx, 7, 20, 4, 22, theme.stoneLight);
    pxRect(ctx, 19, 20, 4, 22, theme.stoneDark);
    pxRect(ctx, 9, 26, 12, 5, theme.stoneLight);
    pxRect(ctx, 13, 31, 4, 7, theme.stoneDark);
    pxRect(ctx, 9, 6, 12, 14, theme.stoneMid);
    pxRect(ctx, 9, 6, 3, 14, theme.stoneLight);
    pxRect(ctx, 11, 11, 2, 2, theme.stoneRune);
    pxRect(ctx, 17, 11, 2, 2, theme.stoneRune);
  });
}

function buildSanctuaryAltar(theme: BiomeTheme): HTMLCanvasElement {
  return createPixelSprite(68, 74, 3, (ctx) => {
    pxRect(ctx, 4, 62, 60, 12, theme.stoneMid);
    pxRect(ctx, 4, 62, 60, 3, theme.stoneLight);
    pxRect(ctx, 10, 54, 48, 8, theme.stoneMid);
    pxRect(ctx, 10, 54, 48, 2, theme.stoneLight);

    pxRect(ctx, 14, 18, 9, 36, theme.stoneMid);
    pxRect(ctx, 14, 18, 3, 36, theme.stoneLight);
    pxRect(ctx, 45, 18, 9, 36, theme.stoneMid);
    pxRect(ctx, 45, 18, 3, 36, theme.stoneLight);

    pxRect(ctx, 10, 12, 48, 7, theme.stoneMid);
    pxRect(ctx, 10, 12, 48, 2, theme.stoneLight);
    pxCircle(ctx, 34, 9, 8, theme.stoneLight);
    ctx.globalCompositeOperation = 'destination-out';
    pxCircle(ctx, 34, 9, 4, '#000');
    ctx.globalCompositeOperation = 'source-over';

    pxRect(ctx, 30, 32, 8, 14, theme.stoneRune);
    pxRect(ctx, 32, 34, 4, 10, '#ffffff');
    pxRect(ctx, 28, 48, 12, 6, theme.stoneDark);
  });
}

function buildCornerCanopy(side: 'left' | 'right', theme: BiomeTheme): HTMLCanvasElement {
  return createPixelSprite(90, 62, 3, (ctx) => {
    if (side === 'left') {
      pxCircle(ctx, 6, 4, 24, theme.canopyLeftDark);
      pxCircle(ctx, 28, 2, 16, theme.canopyLeftMid);
      pxCircle(ctx, 10, 22, 14, theme.canopyLeftDark);
      for (let x = 2; x < 44; x += 4) {
        const len = 10 + ((x * 5) % 14);
        pxRect(ctx, x, 10, 2, len, theme.canopyLeftMid);
      }
    } else {
      for (let x = 22; x < 88; x += 3) {
        const len = 16 + Math.round(Math.sin(x * 0.25) * 10 + (x % 9) * 2);
        pxRect(ctx, x, 0, 2, len, theme.canopyRightDark);
        pxRect(ctx, x + 1, 0, 1, len - 4, theme.canopyRightMid);
      }
    }
  });
}

function buildHillsLayer(palette: {
  profile: BiomeTheme['farProfile'];
  topHighlight: string;
  midGrass: string;
  deepGrass: string;
  heightBase: number;
  isFarLayer: boolean;
  stoneAccent: string;
  runeAccent: string;
}): HTMLCanvasElement {
  const w = 480;
  const h = 150;
  return createPixelSprite(w, h, 3, (ctx) => {
    // Draw distant architectural silhouettes on the far layer for biome identity
    if (palette.isFarLayer) {
      if (palette.profile === 'arches') {
        // Distant ruined sky aqueduct silhouette
        for (let bx = 48; bx < 420; bx += 42) {
          pxRect(ctx, bx, 52, 8, 56, palette.midGrass);
          if (bx < 360) {
            pxRect(ctx, bx, 48, 42, 6, palette.topHighlight);
          }
        }
      } else if (palette.profile === 'spires') {
        // Glowing distant crystal monolith silhouettes
        const spireXs = [70, 195, 310, 415];
        for (const sx of spireXs) {
          pxRect(ctx, sx, 44, 10, 62, palette.midGrass);
          pxRect(ctx, sx + 2, 36, 6, 8, palette.topHighlight);
          pxRect(ctx, sx + 4, 48, 2, 8, palette.runeAccent);
        }
      } else if (palette.profile === 'peaks') {
        // Ancient observatory tower silhouettes
        pxRect(ctx, 118, 36, 18, 68, palette.midGrass);
        pxCircle(ctx, 127, 36, 9, palette.topHighlight);
        pxRect(ctx, 336, 46, 14, 58, palette.midGrass);
        pxRect(ctx, 341, 38, 4, 8, palette.runeAccent);
      } else if (palette.profile === 'crags') {
        // Volcanic obsidian obelisks
        for (const cx of [84, 240, 392]) {
          pxRect(ctx, cx, 38, 12, 66, palette.deepGrass);
          pxRect(ctx, cx + 2, 30, 8, 8, palette.midGrass);
          pxRect(ctx, cx + 4, 44, 4, 6, palette.runeAccent);
        }
      }
    }

    for (let x = 0; x < w; x++) {
      let wave: number;
      if (palette.profile === 'peaks' || palette.profile === 'crags') {
        // Sharp angular mountain ridges
        const tri1 = Math.abs(((x % 160) / 80) - 1) * 34;
        const tri2 = Math.abs((((x + 55) % 120) / 60) - 1) * 18;
        wave = 28 - tri1 + (10 - tri2) + Math.sin((x / w) * Math.PI * 4) * 5;
      } else if (palette.profile === 'spires') {
        // Stepped plateau highland ridges
        const raw =
          Math.sin((x / w) * Math.PI * 2) * 16 +
          Math.sin((x / w) * Math.PI * 6 + 0.5) * 9;
        wave = Math.round(raw / 6) * 6;
      } else {
        wave =
          Math.sin((x / w) * Math.PI * 2) * 18 +
          Math.sin((x / w) * Math.PI * 4 + 1.1) * 11 +
          Math.cos((x / w) * Math.PI * 6) * 5;
      }

      const top = Math.round(h - palette.heightBase - wave);
      pxRect(ctx, x, top, 1, h - top, palette.deepGrass);
      pxRect(ctx, x, top, 1, 14, palette.midGrass);
      pxRect(ctx, x, top, 1, 3, palette.topHighlight);
      if ((x * 13) % 7 === 0) {
        pxRect(ctx, x, top + 6 + ((x * 3) % 12), 2, 1, palette.topHighlight);
      }
    }
  });
}

export function createWorldArtBank(biome: BiomeId = 'sunlit_meadow'): WorldArtBank {
  const theme = BIOME_THEMES[biome] ?? BIOME_THEMES.sunlit_meadow;
  return {
    biome,
    theme,
    clouds: [buildCloud(0, theme), buildCloud(1, theme), buildCloud(2, theme)],
    floatingIslands: [buildFloatingIsland(0, theme), buildFloatingIsland(1, theme)],
    willowTree: buildGiantWillowTree(theme),
    ringMonolith: buildRingMonolith(theme),
    runePillar: buildRunePillar(theme),
    tiltedTablet: buildTiltedTablet(theme),
    stoneStatue: buildStoneStatue(theme),
    sanctuaryAltar: buildSanctuaryAltar(theme),
    cornerCanopyLeft: buildCornerCanopy('left', theme),
    cornerCanopyRight: buildCornerCanopy('right', theme),
    hillsFar: buildHillsLayer({
      profile: theme.farProfile,
      topHighlight: theme.farHighlight,
      midGrass: theme.farMid,
      deepGrass: theme.farDeep,
      heightBase: 76,
      isFarLayer: true,
      stoneAccent: theme.stoneMid,
      runeAccent: theme.stoneRune,
    }),
    hillsMid: buildHillsLayer({
      profile: theme.farProfile === 'crags' ? 'peaks' : 'rolling',
      topHighlight: theme.midHighlight,
      midGrass: theme.midMid,
      deepGrass: theme.midDeep,
      heightBase: 62,
      isFarLayer: false,
      stoneAccent: theme.stoneMid,
      runeAccent: theme.stoneRune,
    }),
  };
}

export function drawSkyAndParallax(
  ctx: CanvasRenderingContext2D,
  art: WorldArtBank,
  camX: number,
  worldOffsetY: number,
  viewW: number,
  viewH: number,
  time: number,
  layoutSeed = 0,
) {
  const theme = art.theme;

  // 1. Crisp stepped pixel-art sky gradient (padded horizontally/vertically for camera zoom-out)
  const skyBands = theme.skyBands;
  const bandH = Math.ceil(viewH / skyBands.length);
  skyBands.forEach((col, i) => {
    ctx.fillStyle = col;
    const yStart = i === 0 ? -240 : i * bandH;
    const hFill = i === 0 ? bandH + 241 : i === skyBands.length - 1 ? bandH + 240 : bandH + 1;
    ctx.fillRect(-320, yStart, viewW + 640, hFill);
  });

  const skyTopOffset = Math.round(worldOffsetY * 0.45);
  const seedHash = (layoutSeed >>> 0) % 9973;

  // 1b. Starfield / Celestial Disc (Sun, Crescent Moon, or Storm Glow)
  if (theme.starfield) {
    for (let i = 0; i < 42; i++) {
      const sx = ((i * 197 + 41 + seedHash * 7) % (viewW + 180)) - Math.round((camX * 0.03) % 180);
      const sy = ((i * 89 + 19 + seedHash * 3) % Math.max(180, Math.round(viewH * 0.48))) + Math.round(skyTopOffset * 0.3);
      const twinkle = Math.sin(time * 2.6 + i * 1.3) > 0.25;
      ctx.fillStyle = twinkle ? '#ffffff' : '#94b2ff';
      const size = i % 5 === 0 ? 4 : 2;
      ctx.fillRect(Math.round(sx), Math.round(sy), size, size);
    }
  }

  if (theme.celestial === 'sun') {
    const sunX = Math.round(viewW * (0.62 + ((seedHash % 24) / 100)) - camX * 0.02);
    const sunY = Math.round(74 + (seedHash % 38) + skyTopOffset * 0.5);
    ctx.fillStyle = 'rgba(255, 224, 142, 0.22)';
    ctx.fillRect(sunX - 44, sunY - 44, 88, 88);
    ctx.fillStyle = '#ffc766';
    ctx.fillRect(sunX - 30, sunY - 30, 60, 60);
    ctx.fillStyle = '#fff3b8';
    ctx.fillRect(sunX - 22, sunY - 22, 44, 44);
  } else if (theme.celestial === 'moon') {
    const moonX = Math.round(viewW * (0.64 + ((seedHash % 22) / 100)) - camX * 0.02);
    const moonY = Math.round(72 + (seedHash % 34) + skyTopOffset * 0.5);
    ctx.fillStyle = 'rgba(181, 214, 255, 0.2)';
    ctx.fillRect(moonX - 32, moonY - 32, 64, 64);
    ctx.fillStyle = '#eaf2ff';
    ctx.fillRect(moonX - 20, moonY - 20, 40, 40);
    // Crescent cutout matching dark upper sky
    ctx.fillStyle = skyBands[1];
    ctx.fillRect(moonX - 6, moonY - 24, 28, 32);
  } else if (theme.celestial === 'storm') {
    const pulse = 0.14 + Math.max(0, Math.sin(time * 2.2)) * 0.12;
    ctx.fillStyle = `rgba(255, 118, 72, ${pulse})`;
    ctx.fillRect(-320, Math.round(viewH * 0.36), viewW + 640, 120);
  }

  // 2. Distant clouds (parallax 0.08, seed-shifted per level)
  const cloudPeriod = 1500;
  const cloudShift = (seedHash * 137) % cloudPeriod;
  const cloudPositions = [
    { x: 90, y: 24 + (seedHash % 28), idx: (2 + seedHash) % 3 },
    { x: 460, y: 20 + ((seedHash * 3) % 32), idx: (0 + seedHash) % 3 },
    { x: 830, y: 42 + ((seedHash * 5) % 28), idx: (1 + seedHash) % 3 },
    { x: 1120, y: 28 + ((seedHash * 7) % 30), idx: (2 + seedHash) % 3 },
  ];
  for (const cp of cloudPositions) {
    const drift = (time * 8) % cloudPeriod;
    const rawX = cp.x + cloudShift - camX * 0.08 + drift;
    const wrappedX = ((rawX % cloudPeriod) + cloudPeriod) % cloudPeriod - 420;
    for (let k = -1; k <= 1; k++) {
      const drawX = Math.round(wrappedX + k * cloudPeriod);
      if (drawX + 450 >= -240 && drawX <= viewW + 240) {
        ctx.drawImage(art.clouds[cp.idx], drawX, cp.y + skyTopOffset);
      }
    }
  }

  // 3. Distant floating islands (parallax 0.18, seed-shifted per level)
  const islandPositions = [
    { x: 130 + (seedHash % 140), y: 24 + (seedHash % 30), idx: seedHash % 2 },
    { x: 720 + ((seedHash * 3) % 160), y: 42 + ((seedHash * 2) % 28), idx: (seedHash + 1) % 2 },
    { x: 1310 + ((seedHash * 5) % 140), y: 26 + ((seedHash * 3) % 30), idx: seedHash % 2 },
    { x: 1900 + ((seedHash * 7) % 150), y: 44 + ((seedHash * 5) % 28), idx: (seedHash + 1) % 2 },
  ];
  for (const isl of islandPositions) {
    const bob = Math.round(Math.sin(time * 1.2 + isl.x * 0.01) * 4);
    const drawX = Math.round(isl.x - camX * 0.18);
    const img = art.floatingIslands[isl.idx];
    if (drawX + img.width >= -280 && drawX <= viewW + 280) {
      ctx.drawImage(img, drawX, isl.y + bob + Math.round(worldOffsetY * 0.65));
    }
  }

  // 4. Far rolling hills / biome silhouettes (parallax 0.32, seed phase offset)
  const farW = art.hillsFar.width;
  const farOffset = -(((camX * 0.32 + seedHash * 53) % farW) + farW) % farW;
  const farY = worldOffsetY + 540 - 360;
  for (let x = farOffset - farW; x < viewW + farW; x += farW) {
    ctx.drawImage(art.hillsFar, Math.round(x), farY);
  }
  if (farY + art.hillsFar.height < viewH + 240) {
    ctx.fillStyle = theme.farDeep;
    ctx.fillRect(
      -320,
      farY + art.hillsFar.height - 2,
      viewW + 640,
      viewH - (farY + art.hillsFar.height) + 260,
    );
  }

  // 5. Mid rolling hills (parallax 0.52, seed phase offset)
  const midW = art.hillsMid.width;
  const midOffset = -(((camX * 0.52 + seedHash * 97) % midW) + midW) % midW;
  const midY = worldOffsetY + 540 - 295;
  for (let x = midOffset - midW; x < viewW + midW; x += midW) {
    ctx.drawImage(art.hillsMid, Math.round(x), midY);
  }
  if (midY + art.hillsMid.height < viewH + 240) {
    ctx.fillStyle = theme.midDeep;
    ctx.fillRect(
      -320,
      midY + art.hillsMid.height - 2,
      viewW + 640,
      viewH - (midY + art.hillsMid.height) + 260,
    );
  }

  // 6. Subtle drifting ambient biome motes (pollen, sunset embers, mist fireflies, starlight)
  ctx.fillStyle = theme.ambientMoteColor;
  for (let m = 0; m < 16; m++) {
    const mx = ((m * 173 + time * (12 + (m % 4) * 4) - camX * 0.65) % (viewW + 120) + viewW + 120) % (viewW + 120) - 60;
    const rise = theme.id === 'obsidian_storm' ? -time * 18 : Math.sin(time * 1.8 + m) * 14;
    const my = ((m * 97 + 120 + rise) % (viewH - 80) + viewH - 80) % (viewH - 80) + 40;
    const size = m % 3 === 0 ? 4 : 2;
    ctx.fillRect(Math.round(mx), Math.round(my), size, size);
  }
}

export function drawWorldProp(
  ctx: CanvasRenderingContext2D,
  art: WorldArtBank,
  prop: WorldProp,
  camX: number,
) {
  const sx = Math.round(prop.x - camX);
  let img: HTMLCanvasElement;
  switch (prop.kind) {
    case 'willow_tree':
      img = art.willowTree;
      break;
    case 'ring_monolith':
      img = art.ringMonolith;
      break;
    case 'rune_pillar':
      img = art.runePillar;
      break;
    case 'tilted_tablet':
      img = art.tiltedTablet;
      break;
    case 'stone_statue':
      img = art.stoneStatue;
      break;
    case 'sanctuary_altar':
      img = art.sanctuaryAltar;
      break;
    default:
      img = art.runePillar;
  }
  const scale = prop.scale ?? 1;
  const w = Math.round(img.width * scale);
  const h = Math.round(img.height * scale);
  const drawX = Math.round(sx - w / 2);
  const drawY = Math.round(prop.y - h);
  ctx.drawImage(img, drawX, drawY, w, h);
}

export function drawPlatform(
  ctx: CanvasRenderingContext2D,
  p: Platform,
  camX: number,
  theme: BiomeTheme = BIOME_THEMES.sunlit_meadow,
) {
  const x = Math.round(p.x - camX);
  const y = Math.round(p.y);
  const w = Math.round(p.w);
  const h = Math.round(p.h);

  if (p.kind === 'stairs') {
    const steps = Math.max(4, Math.min(8, Math.round(h / 12)));
    const stepH = Math.ceil(h / steps);
    const dir = p.stairDir ?? 'up';
    for (let i = 0; i < steps; i++) {
      const frac = i / steps;
      const stepSpan = Math.max(18, Math.round(w * (1 - frac * 0.78)));
      const sx = dir === 'up' ? x + (w - stepSpan) : x;
      const sy = y + h - (i + 1) * stepH;
      ctx.fillStyle = theme.stoneMid;
      ctx.fillRect(sx, sy, stepSpan, stepH);
      ctx.fillStyle = theme.stoneLight;
      ctx.fillRect(sx, sy, stepSpan, 4);
      ctx.fillStyle = theme.stoneDark;
      ctx.fillRect(sx, sy + stepH - 3, stepSpan, 3);
      ctx.fillStyle = theme.stoneLight;
      ctx.fillRect(dir === 'up' ? sx : sx + stepSpan - 3, sy, 3, stepH);
    }
    return;
  }

  if (p.kind === 'arch_ceiling') {
    ctx.fillStyle = theme.stoneMid;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = theme.stoneLight;
    ctx.fillRect(x, y, w, 6);
    ctx.fillStyle = theme.stoneDark;
    ctx.fillRect(x, y + h - 8, w, 8);
    ctx.fillStyle = theme.stoneDark;
    for (let bx = x + 36; bx < x + w - 12; bx += 42) {
      ctx.fillRect(bx, y + 6, 3, h - 14);
    }
    ctx.fillStyle = theme.grassMid;
    for (let mx = x + 14; mx < x + w - 14; mx += 28) {
      ctx.fillRect(mx, y + h - 4, 8, 4);
      ctx.fillStyle = theme.grassTop;
      ctx.fillRect(mx + 2, y + h - 4, 4, 2);
      ctx.fillStyle = theme.grassMid;
    }
    return;
  }

  if (p.kind === 'floating' || p.kind === 'sanctuary') {
    const bodyH = p.kind === 'sanctuary' ? Math.max(h, 420) : h;
    ctx.fillStyle = theme.islandRockMid;
    ctx.fillRect(x + 6, y + 10, w - 12, bodyH - 10);
    ctx.fillStyle = theme.islandRockDark;
    ctx.fillRect(x + 14, y + bodyH - 8, w - 28, 8);
    ctx.fillStyle = theme.islandRockLight;
    ctx.fillRect(x + 6, y + 10, 8, bodyH - 14);

    ctx.fillStyle = theme.grassDeep;
    ctx.fillRect(x, y, w, 14);
    ctx.fillStyle = theme.grassMid;
    ctx.fillRect(x, y, w, 8);
    ctx.fillStyle = theme.grassTop;
    ctx.fillRect(x + 2, y, w - 4, 4);

    for (let gx = x + 6; gx < x + w - 8; gx += 12) {
      ctx.fillStyle = theme.grassMid;
      ctx.fillRect(gx, y + 12, 6, 4);
      ctx.fillStyle = theme.grassTop;
      ctx.fillRect(gx + 2, y + 2, 4, 2);
    }
    return;
  }

  const groundDepth = Math.max(h, 420);
  ctx.fillStyle = theme.earthDeep;
  ctx.fillRect(x, y + 18, w, groundDepth - 18);
  ctx.fillStyle = theme.earthMid;
  ctx.fillRect(x, y + 16, w, 14);
  ctx.fillStyle = theme.earthHighlight;
  for (let rx = x + 8; rx < x + w - 12; rx += 24) {
    ctx.fillRect(rx, y + 20, 10, 6);
    ctx.fillStyle = theme.earthShadow;
    ctx.fillRect(rx + 12, y + 24, 8, 6);
    ctx.fillStyle = theme.earthHighlight;
  }

  ctx.fillStyle = theme.grassDeep;
  ctx.fillRect(x, y + 6, w, 14);
  ctx.fillStyle = theme.grassMid;
  ctx.fillRect(x, y, w, 10);
  ctx.fillStyle = theme.grassTop;
  ctx.fillRect(x, y, w, 4);

  for (let gx = x + 4; gx < x + w - 6; gx += 14) {
    ctx.fillStyle = theme.grassTip;
    ctx.fillRect(gx, y - 3, 3, 4);
    ctx.fillStyle = theme.grassMid;
    ctx.fillRect(gx + 6, y + 10, 6, 5);
  }
}

export function drawFlowers(
  ctx: CanvasRenderingContext2D,
  flowers: FlowerPatch[],
  camX: number,
  time: number,
  theme: BiomeTheme = BIOME_THEMES.sunlit_meadow,
) {
  for (const f of flowers) {
    const sx = Math.round(f.x - camX);
    const sy = Math.round(f.y);
    const sway = Math.round(Math.sin(time * 2.5 + f.x * 0.05) * 1.5);
    ctx.fillStyle = theme.grassDeep;
    ctx.fillRect(sx, sy - 6, 2, 6);
    const petalColor =
      f.color === 'blue' ? theme.stoneRune : f.color === 'gold' ? '#ffd95e' : '#f8f5ec';
    ctx.fillStyle = petalColor;
    ctx.fillRect(sx - 3 + sway, sy - 9, 8, 4);
    ctx.fillRect(sx - 1 + sway, sy - 11, 4, 8);
    ctx.fillStyle = f.color === 'blue' ? '#e6f9ff' : '#f28c38';
    ctx.fillRect(sx - 1 + sway, sy - 9, 4, 4);
  }
}

export function drawCollectible(
  ctx: CanvasRenderingContext2D,
  c: Collectible,
  camX: number,
  time: number,
) {
  if (c.collected) return;
  const sx = Math.round(c.x - camX);
  const bob = Math.round(Math.sin(time * 3.4 + c.bobOffset) * 5);
  const sy = Math.round(c.y + bob);

  if (c.kind === 'rune') {
    ctx.fillStyle = 'rgba(255, 214, 92, 0.24)';
    ctx.fillRect(sx - 14, sy - 14, 28, 28);
    ctx.fillStyle = '#d98324';
    ctx.fillRect(sx - 9, sy - 11, 18, 22);
    ctx.fillStyle = '#ffd54f';
    ctx.fillRect(sx - 7, sy - 9, 14, 18);
    ctx.fillStyle = '#fff8cf';
    ctx.fillRect(sx - 3, sy - 5, 6, 8);
  } else {
    ctx.fillStyle = 'rgba(92, 200, 255, 0.22)';
    ctx.fillRect(sx - 11, sy - 11, 22, 22);
    ctx.fillStyle = '#2579b8';
    ctx.fillRect(sx - 6, sy - 9, 12, 18);
    ctx.fillStyle = '#5cd0ff';
    ctx.fillRect(sx - 4, sy - 7, 8, 14);
    ctx.fillStyle = '#dff7ff';
    ctx.fillRect(sx - 2, sy - 5, 3, 6);
  }
}

export function drawHazard(
  ctx: CanvasRenderingContext2D,
  h: Hazard,
  camX: number,
  time: number,
) {
  const sx = Math.round(h.x - camX);
  const hoverSpeed = h.kind === 'ember_imp' ? 6.5 : h.kind === 'iron_guardian' || h.kind === 'frost_knight' ? 2.6 : 4;
  const hoverAmp = h.kind === 'ember_imp' ? 5 : h.kind === 'iron_guardian' ? 2 : 4;
  const hover = Math.round(Math.sin(time * hoverSpeed + h.phase) * hoverAmp);
  const sy = Math.round(h.y + hover);
  const flashing = (h.hurtFlashTimer ?? 0) > 0 && Math.floor(time * 32) % 2 === 0;

  if (h.kind === 'ember_imp') {
    // Nimble fiery horned spirit with flickering wings
    const wingY = Math.round(Math.sin(time * 14 + h.phase) * 3);
    ctx.fillStyle = 'rgba(255, 132, 46, 0.28)';
    ctx.fillRect(sx - 21, sy - 20, 42, 40);

    // Flickering ember wings
    ctx.fillStyle = flashing ? '#fff7ed' : '#ff7b29';
    ctx.fillRect(sx - 23, sy - 8 + wingY, 7, 12);
    ctx.fillRect(sx + 16, sy - 8 - wingY, 7, 12);
    ctx.fillStyle = '#ffd15c';
    ctx.fillRect(sx - 21, sy - 5 + wingY, 4, 6);
    ctx.fillRect(sx + 17, sy - 5 - wingY, 4, 6);

    // Core body & horns
    ctx.fillStyle = flashing ? '#ffffff' : '#3a1816';
    ctx.fillRect(sx - 15, sy - 15, 30, 30);
    ctx.fillStyle = flashing ? '#ffe7c2' : '#8c2d19';
    ctx.fillRect(sx - 13, sy - 13, 26, 26);
    ctx.fillStyle = flashing ? '#ffffff' : '#d94e1f';
    ctx.fillRect(sx - 11, sy - 11, 22, 10);
    // Curved horns
    ctx.fillStyle = '#ffb347';
    ctx.fillRect(sx - 14, sy - 21, 5, 6);
    ctx.fillRect(sx + 9, sy - 21, 5, 6);
    ctx.fillRect(sx - 16, sy - 23, 3, 4);
    ctx.fillRect(sx + 13, sy - 23, 3, 4);

    // Glowing yellow-white eyes
    ctx.fillStyle = '#fff066';
    ctx.fillRect(sx - 9, sy - 3, 6, 6);
    ctx.fillRect(sx + 3, sy - 3, 6, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx - 7, sy - 1, 2, 2);
    ctx.fillRect(sx + 5, sy - 1, 2, 2);
  } else if (h.kind === 'iron_guardian') {
    // Heavy Armored Ruin Guardian (Thick HP #1: 30 HP / 2 fireballs)
    ctx.fillStyle = 'rgba(245, 158, 11, 0.24)';
    ctx.fillRect(sx - 28, sy - 26, 56, 52);

    // Heavy iron shoulder pauldrons
    ctx.fillStyle = flashing ? '#ffffff' : '#1e222d';
    ctx.fillRect(sx - 26, sy - 14, 52, 34);
    ctx.fillStyle = flashing ? '#fef3c7' : '#4b5563';
    ctx.fillRect(sx - 24, sy - 12, 48, 28);
    ctx.fillStyle = flashing ? '#ffffff' : '#9ca3af';
    ctx.fillRect(sx - 24, sy - 12, 10, 12);
    ctx.fillRect(sx + 14, sy - 12, 10, 12);

    // Armored helm & crest
    ctx.fillStyle = flashing ? '#ffffff' : '#334155';
    ctx.fillRect(sx - 17, sy - 23, 34, 38);
    ctx.fillStyle = flashing ? '#fde68a' : '#64748b';
    ctx.fillRect(sx - 15, sy - 21, 30, 12);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(sx - 5, sy - 27, 10, 6);
    ctx.fillRect(sx - 18, sy - 24, 4, 7);
    ctx.fillRect(sx + 14, sy - 24, 4, 7);

    // Glowing amber visor slit
    ctx.fillStyle = '#18181b';
    ctx.fillRect(sx - 13, sy - 5, 26, 9);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(sx - 10, sy - 3, 8, 5);
    ctx.fillRect(sx + 2, sy - 3, 8, 5);
    ctx.fillStyle = '#fffbeb';
    ctx.fillRect(sx - 8, sy - 2, 3, 3);
    ctx.fillRect(sx + 4, sy - 2, 3, 3);
  } else if (h.kind === 'frost_knight') {
    // Crystal Obsidian Warden (Thick HP #2: 45 HP / 3 fireballs)
    const orbit = Math.round(Math.sin(time * 5 + h.phase) * 4);
    ctx.fillStyle = 'rgba(139, 92, 246, 0.26)';
    ctx.fillRect(sx - 28, sy - 28, 56, 56);

    // Orbiting crystal shield plates
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(sx - 27, sy - 8 + orbit, 6, 18);
    ctx.fillRect(sx + 21, sy - 8 - orbit, 6, 18);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(sx - 26, sy - 4 + orbit, 3, 10);
    ctx.fillRect(sx + 23, sy - 4 - orbit, 3, 10);

    // Tall obsidian-crystal chassis
    ctx.fillStyle = flashing ? '#ffffff' : '#1e1b4b';
    ctx.fillRect(sx - 19, sy - 21, 38, 42);
    ctx.fillStyle = flashing ? '#e0e7ff' : '#312e81';
    ctx.fillRect(sx - 17, sy - 19, 34, 38);
    ctx.fillStyle = flashing ? '#ffffff' : '#6366f1';
    ctx.fillRect(sx - 14, sy - 16, 28, 10);

    // Jagged crystal crown spikes
    ctx.fillStyle = '#67e8f9';
    ctx.fillRect(sx - 15, sy - 27, 5, 7);
    ctx.fillRect(sx - 3, sy - 30, 6, 10);
    ctx.fillRect(sx + 10, sy - 27, 5, 7);

    // Glowing cyan-violet core & eyes
    ctx.fillStyle = '#a5f3fc';
    ctx.fillRect(sx - 11, sy - 3, 8, 6);
    ctx.fillRect(sx + 3, sy - 3, 8, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx - 8, sy - 2, 3, 3);
    ctx.fillRect(sx + 6, sy - 2, 3, 3);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(sx - 4, sy + 8, 8, 7);
  } else {
    // Classic 'wisp' & 'sentinel'
    ctx.fillStyle = h.kind === 'sentinel' ? 'rgba(235, 92, 72, 0.28)' : 'rgba(92, 200, 255, 0.26)';
    ctx.fillRect(sx - 22, sy - 22, 44, 44);

    ctx.fillStyle = flashing ? '#ffffff' : '#232635';
    ctx.fillRect(sx - 18, sy - 18, 36, 36);
    ctx.fillStyle = flashing ? '#e2e8f0' : '#4a4e63';
    ctx.fillRect(sx - 16, sy - 16, 32, 32);
    ctx.fillStyle = flashing ? '#ffffff' : '#757a94';
    ctx.fillRect(sx - 14, sy - 14, 28, 8);
    ctx.fillStyle = '#8d92ad';
    ctx.fillRect(sx - 16, sy - 22, 6, 6);
    ctx.fillRect(sx + 10, sy - 22, 6, 6);

    ctx.fillStyle = h.kind === 'sentinel' ? '#ff694a' : '#7ae0ff';
    ctx.fillRect(sx - 10, sy - 3, 7, 7);
    ctx.fillRect(sx + 3, sy - 3, 7, 7);
    ctx.fillStyle = '#fff5d6';
    ctx.fillRect(sx - 7, sy - 1, 3, 3);
    ctx.fillRect(sx + 6, sy - 1, 3, 3);
  }

  // Chilled frost overlay when hit by Ice Attack (primes Fire+Ice Shatter combo!)
  if ((h.chilledTimer ?? 0) > 0) {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.fillRect(sx - 18, sy - 18, 36, 36);
    const sparkle = Math.floor(time * 10) % 2 === 0;
    ctx.fillStyle = sparkle ? '#e0f2fe' : '#38bdf8';
    ctx.fillRect(sx - 17, sy - 12, 4, 4);
    ctx.fillRect(sx + 13, sy - 6, 4, 4);
    ctx.fillRect(sx - 8, sy + 11, 4, 4);
  }

  // Attack telegraph indicator when enemy is charging an attack
  if ((h.attackWindup ?? 0) > 0) {
    const pulse = Math.floor(time * 24) % 2 === 0;
    const aimX = sx + (h.attackAimDir ?? 1) * 18;
    const telegraphColor =
      h.kind === 'frost_knight'
        ? '#67e8f9'
        : h.kind === 'iron_guardian'
          ? '#fbbf24'
          : '#ff8a3d';
    ctx.fillStyle = pulse ? '#ffffff' : telegraphColor;
    ctx.fillRect(aimX - 4, sy - 4, 8, 8);
    ctx.fillStyle = telegraphColor;
    ctx.fillRect(aimX - 7, sy - 1, 14, 2);
    ctx.fillRect(aimX - 1, sy - 7, 2, 14);
  }

  // Pixel HP bar above multi-HP enemies (iron_guardian & frost_knight)
  if (h.maxHp > 15) {
    const barW = h.maxHp >= 45 ? 38 : 30;
    const barH = 6;
    const barX = sx - Math.round(barW / 2);
    const barY = sy - (h.kind === 'frost_knight' ? 38 : 35);
    const ratio = Math.max(0, Math.min(1, h.hp / h.maxHp));
    const fillW = Math.max(0, Math.round((barW - 4) * ratio));

    ctx.fillStyle = '#111827';
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = '#374151';
    ctx.fillRect(barX + 1, barY + 1, barW - 2, barH - 2);
    ctx.fillStyle = (h.chilledTimer ?? 0) > 0 ? '#7dd3fc' : h.kind === 'frost_knight' ? '#38bdf8' : '#fbbf24';
    ctx.fillRect(barX + 2, barY + 2, fillW, barH - 4);
  }
}

export function drawManaOrb(
  ctx: CanvasRenderingContext2D,
  orb: ManaOrbEntity,
  camX: number,
  time: number,
) {
  const sx = Math.round(orb.x - camX);
  const bob = Math.round(Math.sin(time * 6 + orb.id) * 3);
  const sy = Math.round(orb.y + bob);
  const pulse = Math.floor(time * 12) % 2 === 0;

  ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
  ctx.fillRect(sx - 12, sy - 12, 24, 24);
  ctx.fillStyle = '#0ea5e9';
  ctx.fillRect(sx - 7, sy - 9, 14, 18);
  ctx.fillRect(sx - 9, sy - 7, 18, 14);
  ctx.fillStyle = pulse ? '#a5f3fc' : '#67e8f9';
  ctx.fillRect(sx - 5, sy - 5, 10, 10);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(sx - 2, sy - 3, 4, 4);
  ctx.fillStyle = '#ffd866';
  ctx.fillRect(sx - 1, sy + 2, 2, 2);
}

export function drawSkyWarning(
  ctx: CanvasRenderingContext2D,
  warn: SkyWarningEntity,
  camX: number,
  time: number,
) {
  const sx = Math.round(warn.x - camX);
  const ty = Math.round(warn.targetY);
  const urgent = warn.timer < 0.24 && Math.floor(time * 28) % 2 === 0;

  let bandCol = urgent ? 'rgba(244, 114, 182, 0.34)' : 'rgba(56, 189, 248, 0.22)';
  let lineCol = urgent ? '#f472b6' : '#38bdf8';
  let capCol = urgent ? '#ffffff' : '#a5f3fc';

  if (warn.kind === 'meteor') {
    bandCol = urgent ? 'rgba(251, 146, 60, 0.38)' : 'rgba(239, 68, 68, 0.22)';
    lineCol = urgent ? '#fef08a' : '#f97316';
    capCol = urgent ? '#ffffff' : '#fde047';
  } else if (warn.kind === 'lightning') {
    bandCol = urgent ? 'rgba(254, 240, 138, 0.42)' : 'rgba(56, 189, 248, 0.24)';
    lineCol = urgent ? '#ffffff' : '#facc15';
    capCol = urgent ? '#fef08a' : '#7dd3fc';
  } else if (warn.kind === 'abyss') {
    bandCol = urgent ? 'rgba(217, 70, 239, 0.36)' : 'rgba(88, 28, 135, 0.28)';
    lineCol = urgent ? '#f0abfc' : '#a855f7';
    capCol = urgent ? '#ffffff' : '#e879f9';
  }

  ctx.fillStyle = bandCol;
  ctx.fillRect(sx - 12, 0, 24, ty);
  ctx.fillStyle = lineCol;
  ctx.fillRect(sx - 2, 0, 4, ty);
  // Ground impact reticle
  ctx.fillStyle = capCol;
  ctx.fillRect(sx - 14, ty - 4, 28, 4);
  ctx.fillRect(sx - 8, ty - 8, 16, 4);
}

export function drawCrystalArchmageBoss(
  ctx: CanvasRenderingContext2D,
  boss: ArchmageRenderState,
  camX: number,
  groundY: number,
  time: number,
) {
  const isDefeat = boss.anim === 'defeat';
  const defeatT = isDefeat ? (boss.defeatTimer ?? 0) : 0;
  const shattered = isDefeat && defeatT >= 0.85;

  const baseSx = Math.round(boss.x - camX);
  const shakeX =
    isDefeat && !shattered
      ? Math.round(Math.sin(defeatT * 68) * (2 + Math.min(6, defeatT * 7)))
      : 0;
  const sx = baseSx + shakeX;
  const hover = isDefeat ? 0 : Math.round(Math.sin(time * 3.2) * 7);
  const sy = Math.round(boss.y + hover);
  const overloadFlash = isDefeat && !shattered && Math.floor(defeatT * 26) % 2 === 0;
  const flashing =
    overloadFlash || (boss.hurtFlashTimer > 0 && Math.floor(time * 30) % 2 === 0);
  const chilled = boss.chilledTimer > 0;
  const dir: 1 | -1 = boss.facing === 'right' ? 1 : -1;

  // Ground shadow directly beneath Archmage
  if (!shattered) {
    ctx.fillStyle = isDefeat ? 'rgba(18, 28, 22, 0.2)' : 'rgba(18, 24, 38, 0.38)';
    ctx.fillRect(sx - 34, Math.round(groundY) - 4, 68, 7);
  }

  // Post-detonation pixel shatter shockwave & flying crystal fragments
  if (shattered) {
    const p = Math.min(1, (defeatT - 0.85) / 0.65);
    const cy = sy - 64;
    const alpha = Math.max(0, 1 - p);

    ctx.save();
    // Bright initial core flash
    if (p < 0.35) {
      const flashR = Math.round((1 - p / 0.35) * 48 + 16);
      ctx.globalAlpha = (1 - p / 0.35) * 0.9;
      ctx.fillStyle = p < 0.15 ? '#ffffff' : '#fef08a';
      ctx.fillRect(baseSx - flashR, cy - flashR, flashR * 2, flashR * 2);
    }

    // Expanding square-pixel arcane shockwave rings
    const outerR = Math.round(28 + p * 118);
    const innerR = Math.round(16 + p * 82);
    ctx.globalAlpha = alpha * 0.85;
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 4;
    ctx.strokeRect(baseSx - outerR, cy - outerR, outerR * 2, outerR * 2);

    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 3;
    ctx.strokeRect(baseSx - innerR, cy - innerR, innerR * 2, innerR * 2);

    // 12 Radiating broken crystal shards spinning outward
    for (let s = 0; s < 12; s++) {
      const ang = (s * Math.PI * 2) / 12 + 0.22;
      const dist = 18 + p * (95 + (s % 3) * 34);
      const fx = Math.round(baseSx + Math.cos(ang) * dist);
      const fy = Math.round(cy + Math.sin(ang) * dist + p * p * 34);
      const sz = Math.max(3, Math.round((1 - p * 0.6) * (s % 2 === 0 ? 10 : 7)));
      ctx.globalAlpha = Math.max(0, 1 - p * 0.9);
      ctx.fillStyle = s % 3 === 0 ? '#67e8f9' : s % 3 === 1 ? '#f472b6' : '#fef08a';
      ctx.fillRect(fx - Math.floor(sz / 2), fy - Math.floor(sz / 2), sz, sz);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(fx - 1, fy - 1, 3, 3);
    }
    ctx.restore();
    return;
  }

  if (boss.teleportFlash > 0) {
    ctx.fillStyle = 'rgba(165, 243, 252, 0.45)';
    ctx.fillRect(sx - 44, sy - 118, 88, 120);
  }

  ctx.save();
  ctx.translate(sx, sy);
  if (dir === -1) {
    ctx.scale(-1, 1);
  }

  // Mystic floating aura (intensifies brightly when about to shatter)
  const auraColor = isDefeat
    ? 'rgba(244, 114, 182, 0.42)'
    : boss.castKind === 'sky_rain'
      ? 'rgba(232, 121, 249, 0.28)'
      : boss.castKind === 'frost_nova'
        ? 'rgba(56, 189, 248, 0.3)'
        : 'rgba(129, 140, 248, 0.24)';
  ctx.fillStyle = auraColor;
  ctx.fillRect(-44, -112, 88, 108);

  // Flowing astral cloak / lower robes (bottom up to waist)
  const robeDark = flashing ? '#ffffff' : chilled ? '#164e63' : '#1e1b4b';
  const robeMid = flashing ? '#e0e7ff' : chilled ? '#0e7490' : '#3730a3';
  const robeLight = flashing ? '#ffffff' : chilled ? '#38bdf8' : '#6366f1';
  const trimGold = flashing ? '#fef3c7' : '#f59e0b';

  ctx.fillStyle = robeDark;
  ctx.fillRect(-26, -54, 52, 46);
  ctx.fillRect(-32, -32, 64, 24);
  ctx.fillStyle = robeMid;
  ctx.fillRect(-22, -52, 44, 42);
  ctx.fillRect(-28, -28, 56, 18);
  ctx.fillStyle = robeLight;
  ctx.fillRect(-10, -50, 20, 40);
  // Jagged floating cloak hem
  if (!isDefeat) {
    const hemWave = Math.round(Math.sin(time * 7) * 3);
    ctx.fillStyle = robeDark;
    ctx.fillRect(-30, -10 + hemWave, 14, 10);
    ctx.fillRect(-8, -8 - hemWave, 16, 12);
    ctx.fillRect(16, -10 + hemWave, 14, 10);
  }

  // Shoulder pauldrons & arcane collar
  ctx.fillStyle = robeDark;
  ctx.fillRect(-34, -76, 68, 24);
  ctx.fillStyle = robeMid;
  ctx.fillRect(-30, -74, 60, 20);
  ctx.fillStyle = trimGold;
  ctx.fillRect(-32, -76, 14, 6);
  ctx.fillRect(18, -76, 14, 6);
  ctx.fillRect(-14, -70, 28, 6);

  // Hooded head & floating crystal crown
  ctx.fillStyle = robeDark;
  ctx.fillRect(-18, -104, 36, 30);
  ctx.fillStyle = robeMid;
  ctx.fillRect(-14, -100, 28, 24);
  // Arcane void face & luminous cyan eyes
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-10, -94, 22, 16);
  ctx.fillStyle = isDefeat ? '#f472b6' : '#67e8f9';
  ctx.fillRect(-6, -89, 6, 5);
  ctx.fillRect(4, -89, 6, 5);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-4, -88, 2, 3);
  ctx.fillRect(6, -88, 2, 3);

  // Floating Crystal Crown
  ctx.fillStyle = trimGold;
  ctx.fillRect(-16, -110, 32, 6);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(-14, -120, 6, 10);
  ctx.fillRect(-4, -126, 8, 16);
  ctx.fillRect(8, -120, 6, 10);
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(-2, -123, 4, 10);

  // Floating Runic Staff on forward hand
  const castLift = boss.castKind ? -12 : 0;
  ctx.fillStyle = '#78350f';
  ctx.fillRect(24, -92 + castLift, 6, 76);
  ctx.fillStyle = trimGold;
  ctx.fillRect(20, -102 + castLift, 14, 12);
  ctx.fillStyle = boss.castKind === 'sky_rain' ? '#f472b6' : '#67e8f9';
  ctx.fillRect(22, -110 + castLift, 10, 12);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(25, -107 + castLift, 4, 6);

  // Fracture / glowing energy cracks when about to explode
  if (isDefeat) {
    const crackGrow = Math.min(1, defeatT / 0.85);
    ctx.fillStyle = overloadFlash ? '#ffffff' : '#67e8f9';
    ctx.fillRect(-4, -72, 8, Math.round(28 + crackGrow * 26));
    ctx.fillRect(-18, -62, Math.round(16 + crackGrow * 16), 4);
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(4, -52, Math.round(12 + crackGrow * 14), 4);
    ctx.fillRect(-8, -98, 4, 16);
  }

  // 3 Orbiting Crystal Shards (spiral outward during defeat overload)
  const orbitRadius = isDefeat ? 42 + defeatT * 34 : 42;
  const orbitSpeed = isDefeat ? 8.5 : 3.2;
  for (let c = 0; c < 3; c++) {
    const ang = time * orbitSpeed + (c * Math.PI * 2) / 3;
    const ox = Math.round(Math.cos(ang) * orbitRadius);
    const oy = Math.round(-68 + Math.sin(ang * 1.4) * 14);
    ctx.fillStyle = c === 1 ? '#f472b6' : '#38bdf8';
    ctx.fillRect(ox - 4, oy - 7, 8, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox - 2, oy - 4, 4, 6);
  }

  ctx.restore();
}

function drawBossShatterBurst(
  ctx: CanvasRenderingContext2D,
  baseSx: number,
  cy: number,
  defeatT: number,
  outerColor: string,
  innerColor: string,
  shardColors: readonly [string, string, string],
) {
  const p = Math.min(1, (defeatT - 0.85) / 0.65);
  const alpha = Math.max(0, 1 - p);

  ctx.save();
  if (p < 0.35) {
    const flashR = Math.round((1 - p / 0.35) * 48 + 16);
    ctx.globalAlpha = (1 - p / 0.35) * 0.9;
    ctx.fillStyle = p < 0.15 ? '#ffffff' : shardColors[2];
    ctx.fillRect(baseSx - flashR, cy - flashR, flashR * 2, flashR * 2);
  }

  const outerR = Math.round(28 + p * 124);
  const innerR = Math.round(16 + p * 86);
  ctx.globalAlpha = alpha * 0.85;
  ctx.strokeStyle = outerColor;
  ctx.lineWidth = 4;
  ctx.strokeRect(baseSx - outerR, cy - outerR, outerR * 2, outerR * 2);
  ctx.strokeStyle = innerColor;
  ctx.lineWidth = 3;
  ctx.strokeRect(baseSx - innerR, cy - innerR, innerR * 2, innerR * 2);

  for (let s = 0; s < 12; s++) {
    const ang = (s * Math.PI * 2) / 12 + 0.22;
    const dist = 18 + p * (98 + (s % 3) * 34);
    const fx = Math.round(baseSx + Math.cos(ang) * dist);
    const fy = Math.round(cy + Math.sin(ang) * dist + p * p * 34);
    const sz = Math.max(3, Math.round((1 - p * 0.6) * (s % 2 === 0 ? 11 : 7)));
    ctx.globalAlpha = Math.max(0, 1 - p * 0.9);
    ctx.fillStyle = shardColors[s % 3];
    ctx.fillRect(fx - Math.floor(sz / 2), fy - Math.floor(sz / 2), sz, sz);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(fx - 1, fy - 1, 3, 3);
  }
  ctx.restore();
}

export function drawEmberWyvernBoss(
  ctx: CanvasRenderingContext2D,
  boss: ArchmageRenderState,
  camX: number,
  groundY: number,
  time: number,
) {
  const isDefeat = boss.anim === 'defeat';
  const defeatT = isDefeat ? (boss.defeatTimer ?? 0) : 0;
  const shattered = isDefeat && defeatT >= 0.85;

  const baseSx = Math.round(boss.x - camX);
  const shakeX =
    isDefeat && !shattered
      ? Math.round(Math.sin(defeatT * 68) * (2 + Math.min(6, defeatT * 7)))
      : 0;
  const sx = baseSx + shakeX;
  const hover = isDefeat ? 0 : Math.round(Math.sin(time * 4.4) * 8);
  const sy = Math.round(boss.y + hover);
  const overloadFlash = isDefeat && !shattered && Math.floor(defeatT * 26) % 2 === 0;
  const flashing =
    overloadFlash || (boss.hurtFlashTimer > 0 && Math.floor(time * 30) % 2 === 0);
  const chilled = boss.chilledTimer > 0;
  const dir: 1 | -1 = boss.facing === 'right' ? 1 : -1;

  if (!shattered) {
    ctx.fillStyle = isDefeat ? 'rgba(28, 12, 10, 0.2)' : 'rgba(28, 12, 10, 0.36)';
    ctx.fillRect(sx - 46, Math.round(groundY) - 4, 92, 7);
  } else {
    drawBossShatterBurst(ctx, baseSx, sy - 58, defeatT, '#ef4444', '#facc15', [
      '#f97316',
      '#ef4444',
      '#fef08a',
    ]);
    return;
  }

  ctx.save();
  ctx.translate(sx, sy);
  if (dir === -1) ctx.scale(-1, 1);

  const scaleDark = flashing ? '#ffffff' : chilled ? '#164e63' : '#450a0a';
  const scaleMid = flashing ? '#fee2e2' : chilled ? '#0e7490' : '#991b1b';
  const scaleBright = flashing ? '#ffffff' : chilled ? '#38bdf8' : '#dc2626';
  const bellyGold = flashing ? '#fef9c3' : '#f59e0b';
  const hornGold = flashing ? '#ffffff' : '#fcd34d';
  const wingFlap = isDefeat ? 10 : Math.round(Math.sin(time * 10) * 16);

  // Fiery telegraph aura during dive dash / flame sweep / meteor rain
  if (boss.castKind === 'dive_dash' || boss.castKind === 'flame_sweep' || boss.castKind === 'meteor_rain') {
    ctx.fillStyle =
      boss.castKind === 'dive_dash'
        ? 'rgba(251, 191, 36, 0.28)'
        : 'rgba(239, 68, 68, 0.28)';
    ctx.fillRect(-58, -112, 116, 104);
  }

  // Far dragon wing
  ctx.fillStyle = scaleDark;
  ctx.fillRect(-38, -116 - wingFlap, 34, 42);
  ctx.fillStyle = '#7c2d12';
  ctx.fillRect(-34, -108 - wingFlap, 26, 28);
  ctx.fillStyle = '#f97316';
  ctx.fillRect(-30, -96 - wingFlap, 18, 12);

  // Curled magma tail extending behind
  const tailWave = isDefeat ? 0 : Math.round(Math.sin(time * 6.5) * 5);
  ctx.fillStyle = scaleDark;
  ctx.fillRect(-62, -40 + tailWave, 32, 16);
  ctx.fillRect(-76, -54 + tailWave, 18, 22);
  ctx.fillStyle = scaleMid;
  ctx.fillRect(-58, -36 + tailWave, 28, 10);
  ctx.fillRect(-72, -50 + tailWave, 12, 16);
  ctx.fillStyle = '#f97316';
  ctx.fillRect(-80, -64 + tailWave, 12, 12);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(-77, -61 + tailWave, 6, 6);

  // Armored wyvern torso & glowing magma belly
  ctx.fillStyle = scaleDark;
  ctx.fillRect(-30, -76, 62, 52);
  ctx.fillStyle = scaleMid;
  ctx.fillRect(-26, -72, 54, 44);
  ctx.fillStyle = scaleBright;
  ctx.fillRect(-18, -70, 34, 24);
  ctx.fillStyle = bellyGold;
  ctx.fillRect(0, -56, 24, 28);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(4, -50, 14, 6);
  ctx.fillRect(6, -38, 12, 6);

  // Clawed hind & front talons
  ctx.fillStyle = scaleDark;
  ctx.fillRect(-24, -26, 18, 22);
  ctx.fillRect(10, -26, 18, 22);
  ctx.fillStyle = hornGold;
  ctx.fillRect(-26, -8, 10, 6);
  ctx.fillRect(18, -8, 14, 6);

  // Near dragon wing (broad bat-like membrane)
  ctx.fillStyle = scaleDark;
  ctx.fillRect(-54, -104 + wingFlap, 42, 34);
  ctx.fillRect(-66, -120 + wingFlap, 28, 24);
  ctx.fillStyle = scaleMid;
  ctx.fillRect(-48, -98 + wingFlap, 32, 24);
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(-58, -112 + wingFlap, 20, 14);
  ctx.fillStyle = hornGold;
  ctx.fillRect(-66, -122 + wingFlap, 8, 8);
  ctx.fillRect(-40, -104 + wingFlap, 8, 6);

  // Horned dragon neck & head
  ctx.fillStyle = scaleDark;
  ctx.fillRect(18, -94, 34, 30);
  ctx.fillRect(30, -86, 28, 24);
  ctx.fillStyle = scaleMid;
  ctx.fillRect(22, -90, 28, 24);
  ctx.fillRect(34, -82, 22, 16);
  // Swept-back golden horns
  ctx.fillStyle = hornGold;
  ctx.fillRect(10, -104, 18, 8);
  ctx.fillRect(4, -110, 10, 8);
  ctx.fillRect(24, -100, 12, 8);
  // Glowing fiery eye & open jaw ember glow
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(34, -84, 8, 6);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(38, -83, 3, 4);
  ctx.fillStyle = boss.castKind === 'flame_sweep' ? '#fef08a' : '#f97316';
  ctx.fillRect(46, -70, 14, boss.castKind === 'flame_sweep' ? 12 : 6);

  if (isDefeat) {
    ctx.fillStyle = overloadFlash ? '#ffffff' : '#fef08a';
    ctx.fillRect(-10, -68, 20, 8);
    ctx.fillRect(-4, -82, 6, 36);
  }

  ctx.restore();
}

export function drawStormColossusBoss(
  ctx: CanvasRenderingContext2D,
  boss: ArchmageRenderState,
  camX: number,
  groundY: number,
  time: number,
) {
  const isDefeat = boss.anim === 'defeat';
  const defeatT = isDefeat ? (boss.defeatTimer ?? 0) : 0;
  const shattered = isDefeat && defeatT >= 0.85;

  const baseSx = Math.round(boss.x - camX);
  const shakeX =
    isDefeat && !shattered
      ? Math.round(Math.sin(defeatT * 68) * (2 + Math.min(6, defeatT * 7)))
      : 0;
  const sx = baseSx + shakeX;
  const hover = isDefeat ? 0 : Math.round(Math.sin(time * 2.8) * 6);
  const sy = Math.round(boss.y + hover);
  const overloadFlash = isDefeat && !shattered && Math.floor(defeatT * 26) % 2 === 0;
  const flashing =
    overloadFlash || (boss.hurtFlashTimer > 0 && Math.floor(time * 30) % 2 === 0);
  const chilled = boss.chilledTimer > 0;
  const dir: 1 | -1 = boss.facing === 'right' ? 1 : -1;

  if (!shattered) {
    ctx.fillStyle = isDefeat ? 'rgba(15, 23, 42, 0.22)' : 'rgba(15, 23, 42, 0.42)';
    ctx.fillRect(sx - 44, Math.round(groundY) - 4, 88, 7);
  } else {
    drawBossShatterBurst(ctx, baseSx, sy - 66, defeatT, '#facc15', '#38bdf8', [
      '#facc15',
      '#38bdf8',
      '#e0f2fe',
    ]);
    return;
  }

  ctx.save();
  ctx.translate(sx, sy);
  if (dir === -1) ctx.scale(-1, 1);

  const armorDark = flashing ? '#ffffff' : chilled ? '#164e63' : '#0f172a';
  const armorMid = flashing ? '#e0f2fe' : chilled ? '#0e7490' : '#1e3a8a';
  const armorLight = flashing ? '#ffffff' : chilled ? '#38bdf8' : '#2563eb';
  const brass = flashing ? '#fef9c3' : '#eab308';
  const arcGlow = Math.floor(time * 24) % 2 === 0 ? '#fef08a' : '#38bdf8';

  // Electric surge aura
  if (boss.castKind === 'lightning_strikes' || boss.castKind === 'surge_slam' || boss.castKind === 'volt_orb') {
    ctx.fillStyle =
      boss.castKind === 'surge_slam'
        ? 'rgba(250, 204, 21, 0.26)'
        : 'rgba(56, 189, 248, 0.24)';
    ctx.fillRect(-52, -124, 104, 120);
  }

  // Hovering lower thruster base
  ctx.fillStyle = armorDark;
  ctx.fillRect(-26, -34, 52, 24);
  ctx.fillStyle = armorMid;
  ctx.fillRect(-20, -30, 40, 16);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(-14, -10, 28, 8);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(-8, -4 + (Math.floor(time * 18) % 2) * 3, 16, 6);

  // Broad armored chest & lightning core
  ctx.fillStyle = armorDark;
  ctx.fillRect(-38, -88, 76, 56);
  ctx.fillStyle = armorMid;
  ctx.fillRect(-34, -84, 68, 48);
  ctx.fillStyle = armorLight;
  ctx.fillRect(-24, -80, 48, 22);
  ctx.fillStyle = brass;
  ctx.fillRect(-36, -86, 14, 10);
  ctx.fillRect(22, -86, 14, 10);
  ctx.fillRect(-22, -46, 44, 8);
  // Pulsing Storm Core
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-12, -72, 24, 22);
  ctx.fillStyle = arcGlow;
  ctx.fillRect(-8, -68, 16, 14);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-4, -64, 8, 6);

  // Floating heavy gauntlets
  const fistLift = boss.castKind === 'lightning_strikes' ? -18 : boss.castKind === 'surge_slam' ? 14 : 0;
  ctx.fillStyle = armorDark;
  ctx.fillRect(-54, -74 + fistLift, 20, 34);
  ctx.fillRect(34, -74 + fistLift, 20, 34);
  ctx.fillStyle = armorLight;
  ctx.fillRect(-50, -70 + fistLift, 12, 24);
  ctx.fillRect(38, -70 + fistLift, 12, 24);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(-52, -44 + fistLift, 16, 6);
  ctx.fillRect(36, -44 + fistLift, 16, 6);

  // Crowned helm & glowing visor
  ctx.fillStyle = armorDark;
  ctx.fillRect(-18, -114, 36, 28);
  ctx.fillStyle = armorMid;
  ctx.fillRect(-14, -110, 28, 22);
  ctx.fillStyle = brass;
  ctx.fillRect(-16, -120, 32, 8);
  ctx.fillRect(-4, -128, 8, 10);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-10, -104, 22, 10);
  ctx.fillStyle = arcGlow;
  ctx.fillRect(-6, -102, 16, 6);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(2, -101, 6, 4);

  // Twin orbiting thunder pylons
  const pylonLift = boss.castKind === 'lightning_strikes' ? -22 : 0;
  for (const side of [-1, 1] as const) {
    const px = side * 48;
    const py = -108 + pylonLift + Math.round(Math.sin(time * 6 + side) * 6);
    ctx.fillStyle = armorDark;
    ctx.fillRect(px - 6, py - 14, 12, 28);
    ctx.fillStyle = brass;
    ctx.fillRect(px - 4, py - 18, 8, 6);
    ctx.fillStyle = arcGlow;
    ctx.fillRect(px - 4, py - 6, 8, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px - 2, py - 4, 4, 8);
  }

  // Crackling lightning arc across shoulders
  if (Math.floor(time * 16) % 2 === 0 || isDefeat) {
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-38, -104 + pylonLift, 16, 3);
    ctx.fillRect(22, -100 + pylonLift, 16, 3);
  }

  ctx.restore();
}

export function drawShadowReaperBoss(
  ctx: CanvasRenderingContext2D,
  boss: ArchmageRenderState,
  camX: number,
  groundY: number,
  time: number,
) {
  const isDefeat = boss.anim === 'defeat';
  const defeatT = isDefeat ? (boss.defeatTimer ?? 0) : 0;
  const shattered = isDefeat && defeatT >= 0.85;

  const baseSx = Math.round(boss.x - camX);
  const shakeX =
    isDefeat && !shattered
      ? Math.round(Math.sin(defeatT * 68) * (2 + Math.min(6, defeatT * 7)))
      : 0;
  const sx = baseSx + shakeX;
  const hover = isDefeat ? 0 : Math.round(Math.sin(time * 3.8) * 9);
  const sy = Math.round(boss.y + hover);
  const overloadFlash = isDefeat && !shattered && Math.floor(defeatT * 26) % 2 === 0;
  const flashing =
    overloadFlash || (boss.hurtFlashTimer > 0 && Math.floor(time * 30) % 2 === 0);
  const chilled = boss.chilledTimer > 0;
  const dir: 1 | -1 = boss.facing === 'right' ? 1 : -1;

  if (!shattered) {
    ctx.fillStyle = isDefeat ? 'rgba(15, 5, 25, 0.2)' : 'rgba(15, 5, 25, 0.44)';
    ctx.fillRect(sx - 36, Math.round(groundY) - 4, 72, 7);
  } else {
    drawBossShatterBurst(ctx, baseSx, sy - 64, defeatT, '#a855f7', '#2dd4bf', [
      '#c084fc',
      '#2dd4bf',
      '#f5d0fe',
    ]);
    return;
  }

  if (boss.teleportFlash > 0) {
    ctx.fillStyle = 'rgba(192, 132, 252, 0.42)';
    ctx.fillRect(sx - 46, sy - 122, 92, 122);
  }

  ctx.save();
  ctx.translate(sx, sy);
  if (dir === -1) ctx.scale(-1, 1);

  const cloakDark = flashing ? '#ffffff' : chilled ? '#164e63' : '#09090b';
  const cloakMid = flashing ? '#f5d0fe' : chilled ? '#0e7490' : '#2e1065';
  const cloakEdge = flashing ? '#ffffff' : chilled ? '#38bdf8' : '#7e22ce';
  const soulEye = isDefeat ? '#f43f5e' : '#2dd4bf';

  // Dark spectral aura
  ctx.fillStyle =
    boss.castKind === 'abyss_rain'
      ? 'rgba(168, 85, 247, 0.34)'
      : 'rgba(45, 212, 191, 0.16)';
  ctx.fillRect(-44, -120, 88, 114);

  // Floating shattered violet halo behind hood
  ctx.fillStyle = '#581c87';
  ctx.fillRect(-26, -126, 52, 6);
  ctx.fillRect(-30, -118, 6, 22);
  ctx.fillRect(24, -118, 6, 22);
  ctx.fillStyle = '#e879f9';
  ctx.fillRect(-16, -126, 32, 3);

  // Flowing tattered shadow cloak
  ctx.fillStyle = cloakDark;
  ctx.fillRect(-26, -78, 52, 62);
  ctx.fillRect(-34, -46, 68, 30);
  ctx.fillStyle = cloakMid;
  ctx.fillRect(-20, -74, 40, 52);
  ctx.fillStyle = cloakEdge;
  ctx.fillRect(-22, -74, 6, 48);
  ctx.fillRect(16, -74, 6, 48);
  if (!isDefeat) {
    const hem = Math.round(Math.sin(time * 8.5) * 4);
    ctx.fillStyle = cloakDark;
    ctx.fillRect(-32, -16 + hem, 14, 16);
    ctx.fillRect(-10, -12 - hem, 20, 18);
    ctx.fillRect(18, -16 + hem, 14, 16);
  }

  // Ribbed silver shoulder mantle
  ctx.fillStyle = '#475569';
  ctx.fillRect(-34, -82, 68, 14);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(-30, -82, 12, 6);
  ctx.fillRect(18, -82, 12, 6);
  ctx.fillRect(-8, -76, 16, 12);

  // Deep hood & piercing spectral eyes
  ctx.fillStyle = cloakDark;
  ctx.fillRect(-18, -110, 36, 32);
  ctx.fillStyle = cloakMid;
  ctx.fillRect(-14, -106, 28, 24);
  ctx.fillStyle = '#020617';
  ctx.fillRect(-10, -98, 22, 16);
  ctx.fillStyle = soulEye;
  ctx.fillRect(-4, -93, 6, 4);
  ctx.fillRect(6, -93, 6, 4);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-2, -92, 2, 2);
  ctx.fillRect(8, -92, 2, 2);

  // Giant Crescent Spectral Scythe
  ctx.save();
  const scytheAngle =
    boss.castKind === 'scythe_slash'
      ? 0.48
      : boss.castKind === 'soul_barrage'
        ? -0.22
        : -0.06 + Math.sin(time * 3.5) * 0.08;
  ctx.translate(22, -60);
  ctx.rotate(scytheAngle);
  // Long obsidian pole
  ctx.fillStyle = '#334155';
  ctx.fillRect(-4, -64, 8, 118);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(-2, -64, 3, 114);
  // Sweeping glowing crescent blade
  ctx.fillStyle = '#581c87';
  ctx.fillRect(0, -68, 44, 12);
  ctx.fillRect(28, -56, 22, 20);
  ctx.fillRect(36, -36, 14, 16);
  ctx.fillStyle = '#e879f9';
  ctx.fillRect(4, -66, 38, 6);
  ctx.fillRect(34, -56, 14, 16);
  ctx.fillStyle = '#2dd4bf';
  ctx.fillRect(8, -60, 28, 3);
  ctx.fillRect(40, -52, 6, 28);
  ctx.restore();

  if (isDefeat) {
    ctx.fillStyle = overloadFlash ? '#ffffff' : '#e879f9';
    ctx.fillRect(-4, -72, 8, 36);
    ctx.fillRect(-16, -60, 32, 4);
  }

  ctx.restore();
}

export function drawArchmageProjectile(
  ctx: CanvasRenderingContext2D,
  proj: BossProjectileEntity,
  camX: number,
  time: number,
) {
  const sx = Math.round(proj.x - camX);
  const sy = Math.round(proj.y);
  const flash = Math.floor(time * 20) % 2 === 0;

  if (proj.kind === 'sky_shard') {
    ctx.fillStyle = 'rgba(244, 114, 182, 0.32)';
    ctx.fillRect(sx - 10, sy - 20, 20, 38);
    ctx.fillStyle = '#a21caf';
    ctx.fillRect(sx - 7, sy - 16, 14, 28);
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(sx - 5, sy - 14, 10, 24);
    ctx.fillStyle = '#fdf4ff';
    ctx.fillRect(sx - 2, sy - 8, 4, 14);
  } else if (proj.kind === 'frost_wave') {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.fillRect(sx - 16, sy - 24, 32, 48);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(sx - 11, sy - 20, 22, 40);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(sx - 7, sy - 16, 14, 32);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(sx - 3 + proj.dir * 3, sy - 12, 6, 24);
  } else if (proj.kind === 'ember_fireball') {
    ctx.fillStyle = 'rgba(249, 115, 22, 0.34)';
    ctx.fillRect(sx - 15, sy - 15, 30, 30);
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(sx - 11 - proj.dir * 4, sy - 10, 22, 20);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(sx - 8, sy - 8, 16, 16);
    ctx.fillStyle = flash ? '#fef08a' : '#fdba74';
    ctx.fillRect(sx - 4, sy - 4, 8, 8);
  } else if (proj.kind === 'meteor_shard') {
    ctx.fillStyle = 'rgba(239, 68, 68, 0.34)';
    ctx.fillRect(sx - 14, sy - 24, 28, 44);
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(sx - 10, sy - 16, 20, 28);
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(sx - 7, sy - 12, 14, 22);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(sx - 4, sy - 4, 8, 10);
  } else if (proj.kind === 'lightning_bolt') {
    const zig = flash ? -4 : 4;
    ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
    ctx.fillRect(sx - 12, sy - 38, 24, 72);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(sx - 6, sy - 34, 12, 64);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(sx - 4 + zig, sy - 32, 8, 24);
    ctx.fillRect(sx - 4 - zig, sy - 8, 8, 24);
    ctx.fillRect(sx - 4 + zig, sy + 14, 8, 18);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx - 2, sy - 28, 4, 54);
  } else if (proj.kind === 'volt_orb') {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.34)';
    ctx.fillRect(sx - 14, sy - 14, 28, 28);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(sx - 10, sy - 10, 20, 20);
    ctx.fillStyle = flash ? '#fef08a' : '#38bdf8';
    ctx.fillRect(sx - 7, sy - 7, 14, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx - 3, sy - 3, 6, 6);
  } else if (proj.kind === 'volt_wave') {
    ctx.fillStyle = 'rgba(250, 204, 21, 0.32)';
    ctx.fillRect(sx - 14, sy - 26, 28, 52);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(sx - 10, sy - 22, 20, 44);
    ctx.fillStyle = flash ? '#fef08a' : '#38bdf8';
    ctx.fillRect(sx - 6, sy - 18, 12, 36);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx - 2 + proj.dir * 2, sy - 12, 4, 24);
  } else if (proj.kind === 'scythe_wave') {
    ctx.fillStyle = 'rgba(168, 85, 247, 0.32)';
    ctx.fillRect(sx - 16, sy - 34, 32, 68);
    ctx.fillStyle = '#581c87';
    ctx.fillRect(sx - 10, sy - 30, 20, 60);
    ctx.fillStyle = '#e879f9';
    ctx.fillRect(sx - 5 + proj.dir * 4, sy - 26, 12, 52);
    ctx.fillStyle = '#2dd4bf';
    ctx.fillRect(sx - 2 + proj.dir * 7, sy - 20, 6, 40);
  } else if (proj.kind === 'soul_orb') {
    ctx.fillStyle = 'rgba(45, 212, 191, 0.32)';
    ctx.fillRect(sx - 13, sy - 13, 26, 26);
    ctx.fillStyle = '#581c87';
    ctx.fillRect(sx - 9, sy - 9, 18, 18);
    ctx.fillStyle = flash ? '#2dd4bf' : '#e879f9';
    ctx.fillRect(sx - 6, sy - 6, 12, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx - 2, sy - 2, 4, 4);
  } else if (proj.kind === 'abyss_shard') {
    ctx.fillStyle = 'rgba(88, 28, 135, 0.42)';
    ctx.fillRect(sx - 12, sy - 26, 24, 50);
    ctx.fillStyle = '#3b0764';
    ctx.fillRect(sx - 8, sy - 20, 16, 38);
    ctx.fillStyle = '#a855f7';
    ctx.fillRect(sx - 5, sy - 16, 10, 30);
    ctx.fillStyle = '#f0abfc';
    ctx.fillRect(sx - 2, sy - 10, 4, 18);
  } else {
    // 'arcane_orb'
    ctx.fillStyle = 'rgba(139, 92, 246, 0.34)';
    ctx.fillRect(sx - 14, sy - 14, 28, 28);
    ctx.fillStyle = '#6d28d9';
    ctx.fillRect(sx - 10, sy - 10, 20, 20);
    ctx.fillStyle = flash ? '#67e8f9' : '#c084fc';
    ctx.fillRect(sx - 7, sy - 7, 14, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx - 3, sy - 3, 6, 6);
  }
}

export function drawEnemyProjectile(
  ctx: CanvasRenderingContext2D,
  proj: EnemyProjectileEntity,
  camX: number,
  time: number,
) {
  const sx = Math.round(proj.x - camX);
  const sy = Math.round(proj.y);
  const spin = Math.floor(time * 18) % 2 === 0;

  if (proj.kind === 'ember_bolt') {
    ctx.fillStyle = 'rgba(255, 120, 40, 0.35)';
    ctx.fillRect(sx - 9, sy - 9, 18, 18);
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(sx - 6 - proj.dir * 3, sy - 4, 12, 8);
    ctx.fillStyle = '#fb923c';
    ctx.fillRect(sx - 5, sy - 5, 10, 10);
    ctx.fillStyle = spin ? '#fef08a' : '#ffffff';
    ctx.fillRect(sx - 2, sy - 2, 4, 4);
  } else if (proj.kind === 'iron_orb') {
    ctx.fillStyle = 'rgba(245, 158, 11, 0.3)';
    ctx.fillRect(sx - 11, sy - 11, 22, 22);
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(sx - 8, sy - 8, 16, 16);
    ctx.fillStyle = '#4b5563';
    ctx.fillRect(sx - 6, sy - 6, 12, 12);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(sx - 4, sy - 4, 8, 8);
    ctx.fillStyle = spin ? '#fde68a' : '#fffbeb';
    ctx.fillRect(sx - 2, sy - 2, 4, 4);
  } else {
    // 'frost_shard'
    ctx.fillStyle = 'rgba(56, 189, 248, 0.32)';
    ctx.fillRect(sx - 10, sy - 7, 20, 14);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(sx - 8, sy - 4, 16, 8);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(sx - 6, sy - 5, 12, 10);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(sx - 3 + proj.dir * 2, sy - 2, 6, 4);
  }
}

export function drawForegroundFraming(
  ctx: CanvasRenderingContext2D,
  art: WorldArtBank,
  viewW: number,
  camX: number,
) {
  const sway = Math.round(Math.sin(camX * 0.005) * 3);
  ctx.drawImage(art.cornerCanopyLeft, -10 + sway, -6);
  ctx.drawImage(art.cornerCanopyRight, viewW - art.cornerCanopyRight.width + 10 - sway, -4);
}
