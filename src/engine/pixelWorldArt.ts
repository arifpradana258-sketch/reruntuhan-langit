import type { Collectible, FlowerPatch, Hazard, Platform, WorldProp } from '../types/game';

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

function pxRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function pxCircle(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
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

export interface WorldArtBank {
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

function buildCloud(variant: number): HTMLCanvasElement {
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

    // Deep sky shadow base
    for (const [cx, cy, r] of puffs) {
      pxCircle(ctx, cx, cy + 3, r, '#9cc0e3');
    }
    // Mid shadow
    for (const [cx, cy, r] of puffs) {
      pxCircle(ctx, cx, cy + 1, r, '#cde4f7');
    }
    // Sunlit white upper puffs
    for (const [cx, cy, r] of puffs) {
      pxCircle(ctx, cx, cy - 1, Math.max(4, r - 2), '#f8fbff');
    }
    // Flat crisp pixel bottom cut
    pxRect(ctx, 8, h - 7, w - 16, 7, 'rgba(0,0,0,0)');
    ctx.clearRect(0, h - 6, w, 6);
  });
}

function buildFloatingIsland(variant: number): HTMLCanvasElement {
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
        Math.floor((w * 0.44) * (1 - progress * progress * 0.88) + Math.sin(row * 0.7 + variant) * 4),
      );
      const y = topY + row;
      const left = center - halfSpan;
      const span = halfSpan * 2;
      pxRect(ctx, left, y, span, 1, '#585f76');
      // Right shadow side
      pxRect(ctx, center + Math.floor(halfSpan * 0.25), y, Math.ceil(halfSpan * 0.75), 1, '#41475a');
      // Left sunlit rock bevel
      pxRect(ctx, left, y, Math.max(2, Math.floor(span * 0.18)), 1, '#79819b');
      // Cracks
      if (row % 6 === 2 && halfSpan > 8) {
        pxRect(ctx, center - Math.floor(halfSpan * 0.35), y, 4, 2, '#303546');
      }
    }

    // Grass cap on top of floating island
    for (let x = 6; x < w - 6; x++) {
      const bump = Math.round(Math.sin(x * 0.18 + variant) * 2);
      pxRect(ctx, x, topY - 4 + bump, 1, 6, '#399646');
      pxRect(ctx, x, topY - 5 + bump, 1, 2, '#64c953');
      if (x % 5 === 0) {
        pxRect(ctx, x, topY - 6 + bump, 1, 2, '#8de666');
      }
    }

    // Small stone monolith on island edge
    const monoX = variant === 0 ? w - 24 : 16;
    pxRect(ctx, monoX, topY - 16, 7, 13, '#6d728a');
    pxRect(ctx, monoX, topY - 16, 2, 13, '#979cb5');
    pxRect(ctx, monoX + 2, topY - 13, 2, 3, '#434759');

    // Pale weeping willow tree on floating island
    const tx = variant === 0 ? 40 : 48;
    const ty = topY - 4;
    // Trunk
    pxRect(ctx, tx - 2, ty - 18, 4, 18, '#4e3932');
    pxRect(ctx, tx - 7, ty - 22, 6, 3, '#4e3932');
    pxRect(ctx, tx + 2, ty - 24, 7, 3, '#4e3932');

    // Pale hanging willow clusters
    const clusters = [
      [tx - 10, ty - 24, 9, 16],
      [tx, ty - 28, 10, 18],
      [tx + 9, ty - 25, 9, 15],
      [tx - 16, ty - 20, 7, 12],
      [tx + 16, ty - 21, 7, 13],
    ];
    for (const [cx, cy, r, drop] of clusters) {
      pxCircle(ctx, cx, cy, r, '#cfc0a3');
      pxCircle(ctx, cx - 1, cy - 2, Math.max(3, r - 2), '#ede3ca');
      for (let fx = cx - r + 1; fx <= cx + r - 1; fx += 2) {
        const len = drop - Math.abs(fx - cx) * 0.6;
        pxRect(ctx, fx, cy, 1, len, '#dfd1b3');
        pxRect(ctx, fx + 1, cy + 2, 1, Math.max(2, len - 3), '#b9a88b');
      }
    }
  });
}

function buildGiantWillowTree(): HTMLCanvasElement {
  // Inspired by the iconic towering weeping cream-leaf tree in Pixel_games_121_f365756d.jpeg
  return createPixelSprite(190, 175, 3, (ctx) => {
    // Sweeping gnarled trunk on right-center leaning left
    const trunkSegments = [
      [134, 146, 16, 29],
      [130, 124, 15, 24],
      [122, 104, 14, 24],
      [112, 86, 13, 22],
      [98, 72, 12, 18],
      [82, 60, 11, 15],
    ];
    for (const [x, y, w, h] of trunkSegments) {
      pxRect(ctx, x, y, w, h, '#3d2520');
      pxRect(ctx, x, y, Math.max(2, Math.floor(w * 0.32)), h, '#5b3931');
      pxRect(ctx, x + w - 3, y, 3, h, '#261512');
    }
    // Spreading branches
    pxRect(ctx, 50, 56, 36, 6, '#3d2520');
    pxRect(ctx, 94, 52, 42, 6, '#3d2520');
    pxRect(ctx, 116, 70, 30, 5, '#3d2520');
    pxRect(ctx, 36, 66, 26, 5, '#4b2f28');

    // Deep warm shadow foliage behind branches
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
      pxCircle(ctx, cx, cy + 4, r, '#8f7d60');
    }
    for (const [cx, cy, r, drop] of canopies) {
      pxCircle(ctx, cx, cy, r, '#cbb998');
      pxCircle(ctx, cx - 2, cy - 3, Math.max(5, r - 3), '#e6d8b8');
      pxCircle(ctx, cx - 3, cy - 5, Math.max(4, r - 7), '#f6edd5');

      // Hanging willow leaf strands
      for (let sx = cx - r + 2; sx <= cx + r - 2; sx += 2) {
        const dist = Math.abs(sx - cx);
        const strandLen = Math.max(8, Math.round(drop - dist * 0.7 + ((sx * 7) % 7)));
        pxRect(ctx, sx, cy + 2, 1, strandLen, '#e4d5b5');
        pxRect(ctx, sx + 1, cy + 4, 1, Math.max(4, strandLen - 4), '#baa786');
        // Sunlit cream tips
        if (sx % 4 === 0) {
          pxRect(ctx, sx, cy + 2, 1, Math.floor(strandLen * 0.5), '#f7eed7');
        }
      }
    }
  });
}

function buildRingMonolith(): HTMLCanvasElement {
  return createPixelSprite(26, 48, 3, (ctx) => {
    // Base pillar
    pxRect(ctx, 5, 22, 16, 26, '#72768c');
    pxRect(ctx, 5, 22, 4, 26, '#9ca0b8');
    pxRect(ctx, 17, 22, 4, 26, '#505469');
    // Carved rune glyph
    pxRect(ctx, 10, 28, 6, 2, '#45485c');
    pxRect(ctx, 12, 30, 2, 8, '#45485c');
    pxRect(ctx, 9, 38, 8, 2, '#45485c');
    // Stone ring top
    pxCircle(ctx, 13, 12, 9, '#72768c');
    pxCircle(ctx, 11, 10, 7, '#9ca0b8');
    pxCircle(ctx, 14, 13, 7, '#64687d');
    // Hollow center
    pxCircle(ctx, 13, 12, 4, 'rgba(0,0,0,0)');
    ctx.globalCompositeOperation = 'destination-out';
    pxCircle(ctx, 13, 12, 4, '#000');
    ctx.globalCompositeOperation = 'source-over';
  });
}

function buildRunePillar(): HTMLCanvasElement {
  return createPixelSprite(20, 42, 3, (ctx) => {
    pxRect(ctx, 4, 8, 12, 34, '#73778d');
    pxRect(ctx, 4, 8, 3, 34, '#9fa3ba');
    pxRect(ctx, 13, 8, 3, 34, '#4e5266');
    pxRect(ctx, 6, 4, 8, 4, '#8d91a8');
    // Glowing ancient blue rune inset
    pxRect(ctx, 8, 14, 4, 4, '#5ec7f5');
    pxRect(ctx, 9, 20, 2, 8, '#495066');
    pxRect(ctx, 7, 24, 6, 2, '#495066');
  });
}

function buildTiltedTablet(): HTMLCanvasElement {
  return createPixelSprite(28, 34, 3, (ctx) => {
    for (let i = 0; i < 24; i++) {
      const shift = Math.floor(i * 0.3);
      pxRect(ctx, 10 - shift, 6 + i, 12, 1, '#797d93');
      pxRect(ctx, 10 - shift, 6 + i, 3, 1, '#a2a6bd');
      pxRect(ctx, 19 - shift, 6 + i, 3, 1, '#52566b');
    }
    pxRect(ctx, 10, 14, 5, 5, '#4c5064');
  });
}

function buildStoneStatue(): HTMLCanvasElement {
  return createPixelSprite(30, 56, 3, (ctx) => {
    // Pedestal
    pxRect(ctx, 4, 42, 22, 14, '#6b6f85');
    pxRect(ctx, 4, 42, 5, 14, '#9599b0');
    pxRect(ctx, 21, 42, 5, 14, '#4a4d61');
    // Body torso
    pxRect(ctx, 7, 20, 16, 22, '#787c92');
    pxRect(ctx, 7, 20, 4, 22, '#a1a5bd');
    pxRect(ctx, 19, 20, 4, 22, '#54586d');
    // Arms crossed
    pxRect(ctx, 9, 26, 12, 5, '#8c90a8');
    pxRect(ctx, 13, 31, 4, 7, '#4e5266');
    // Head
    pxRect(ctx, 9, 6, 12, 14, '#8488a0');
    pxRect(ctx, 9, 6, 3, 14, '#adafca');
    pxRect(ctx, 11, 11, 2, 2, '#3d4052');
    pxRect(ctx, 17, 11, 2, 2, '#3d4052');
  });
}

function buildSanctuaryAltar(): HTMLCanvasElement {
  return createPixelSprite(68, 74, 3, (ctx) => {
    // Wide stepped stone dais
    pxRect(ctx, 4, 62, 60, 12, '#696d83');
    pxRect(ctx, 4, 62, 60, 3, '#9ea3bb');
    pxRect(ctx, 10, 54, 48, 8, '#777b91');
    pxRect(ctx, 10, 54, 48, 2, '#b0b4cc');

    // Twin carved pillars
    pxRect(ctx, 14, 18, 9, 36, '#75798f');
    pxRect(ctx, 14, 18, 3, 36, '#a5a9c2');
    pxRect(ctx, 45, 18, 9, 36, '#75798f');
    pxRect(ctx, 45, 18, 3, 36, '#a5a9c2');

    // Grand archway lintel with ring emblem
    pxRect(ctx, 10, 12, 48, 7, '#898da3');
    pxRect(ctx, 10, 12, 48, 2, '#b8bcd4');
    pxCircle(ctx, 34, 9, 8, '#9599b0');
    ctx.globalCompositeOperation = 'destination-out';
    pxCircle(ctx, 34, 9, 4, '#000');
    ctx.globalCompositeOperation = 'source-over';

    // Glowing sanctuary core crystal
    pxRect(ctx, 30, 32, 8, 14, '#4fd1ff');
    pxRect(ctx, 32, 34, 4, 10, '#c6f4ff');
    pxRect(ctx, 28, 48, 12, 6, '#5c6075');
  });
}

function buildCornerCanopy(side: 'left' | 'right'): HTMLCanvasElement {
  return createPixelSprite(90, 62, 3, (ctx) => {
    if (side === 'left') {
      pxCircle(ctx, 6, 4, 24, '#1b1d2b');
      pxCircle(ctx, 28, 2, 16, '#232638');
      pxCircle(ctx, 10, 22, 14, '#1b1d2b');
      for (let x = 2; x < 44; x += 4) {
        const len = 10 + ((x * 5) % 14);
        pxRect(ctx, x, 10, 2, len, '#26293b');
      }
    } else {
      for (let x = 22; x < 88; x += 3) {
        const len = 16 + Math.round(Math.sin(x * 0.25) * 10 + (x % 9) * 2);
        pxRect(ctx, x, 0, 2, len, '#54453f');
        pxRect(ctx, x + 1, 0, 1, len - 4, '#735e54');
      }
    }
  });
}

function buildHillsLayer(palette: {
  topHighlight: string;
  midGrass: string;
  deepGrass: string;
  heightBase: number;
}): HTMLCanvasElement {
  const w = 480;
  const h = 150;
  return createPixelSprite(w, h, 3, (ctx) => {
    for (let x = 0; x < w; x++) {
      const wave =
        Math.sin((x / w) * Math.PI * 2) * 18 +
        Math.sin((x / w) * Math.PI * 4 + 1.1) * 11 +
        Math.cos((x / w) * Math.PI * 6) * 5;
      const top = Math.round(h - palette.heightBase - wave);
      pxRect(ctx, x, top, 1, h - top, palette.deepGrass);
      pxRect(ctx, x, top, 1, 14, palette.midGrass);
      pxRect(ctx, x, top, 1, 3, palette.topHighlight);
      // Pixel grass speckles
      if ((x * 13) % 7 === 0) {
        pxRect(ctx, x, top + 6 + ((x * 3) % 12), 2, 1, palette.topHighlight);
      }
    }
  });
}

export function createWorldArtBank(): WorldArtBank {
  return {
    clouds: [buildCloud(0), buildCloud(1), buildCloud(2)],
    floatingIslands: [buildFloatingIsland(0), buildFloatingIsland(1)],
    willowTree: buildGiantWillowTree(),
    ringMonolith: buildRingMonolith(),
    runePillar: buildRunePillar(),
    tiltedTablet: buildTiltedTablet(),
    stoneStatue: buildStoneStatue(),
    sanctuaryAltar: buildSanctuaryAltar(),
    cornerCanopyLeft: buildCornerCanopy('left'),
    cornerCanopyRight: buildCornerCanopy('right'),
    hillsFar: buildHillsLayer({
      topHighlight: '#76c77c',
      midGrass: '#4b9b68',
      deepGrass: '#337655',
      heightBase: 76,
    }),
    hillsMid: buildHillsLayer({
      topHighlight: '#8be060',
      midGrass: '#4aa84d',
      deepGrass: '#2b6f43',
      heightBase: 62,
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
) {
  // 1. Crisp stepped pixel-art sky gradient (padded horizontally/vertically for camera zoom-out)
  const skyBands = ['#58a4e6', '#69b4ee', '#7dc3f4', '#94d1f8', '#addffb', '#c5ebfd'];
  const bandH = Math.ceil(viewH / skyBands.length);
  skyBands.forEach((col, i) => {
    ctx.fillStyle = col;
    const yStart = i === 0 ? -240 : i * bandH;
    const hFill = i === 0 ? bandH + 241 : i === skyBands.length - 1 ? bandH + 240 : bandH + 1;
    ctx.fillRect(-320, yStart, viewW + 640, hFill);
  });

  const skyTopOffset = Math.round(worldOffsetY * 0.45);

  // 2. Distant clouds (parallax 0.08)
  const cloudPeriod = 1500;
  const cloudPositions = [
    { x: 90, y: 36, idx: 2 },
    { x: 460, y: 24, idx: 0 },
    { x: 830, y: 58, idx: 1 },
    { x: 1120, y: 32, idx: 2 },
  ];
  for (const cp of cloudPositions) {
    const drift = (time * 8) % cloudPeriod;
    const rawX = cp.x - camX * 0.08 + drift;
    const wrappedX = ((rawX % cloudPeriod) + cloudPeriod) % cloudPeriod - 420;
    for (let k = -1; k <= 1; k++) {
      const drawX = Math.round(wrappedX + k * cloudPeriod);
      if (drawX + 450 >= -240 && drawX <= viewW + 240) {
        ctx.drawImage(art.clouds[cp.idx], drawX, cp.y + skyTopOffset);
      }
    }
  }

  // 3. Distant floating islands (parallax 0.18)
  const islandPositions = [
    { x: 150, y: 28, idx: 0 },
    { x: 760, y: 52, idx: 1 },
    { x: 1320, y: 30, idx: 0 },
    { x: 1920, y: 48, idx: 1 },
  ];
  for (const isl of islandPositions) {
    const bob = Math.round(Math.sin(time * 1.2 + isl.x * 0.01) * 4);
    const drawX = Math.round(isl.x - camX * 0.18);
    const img = art.floatingIslands[isl.idx];
    if (drawX + img.width >= -280 && drawX <= viewW + 280) {
      ctx.drawImage(img, drawX, isl.y + bob + Math.round(worldOffsetY * 0.65));
    }
  }

  // 4. Far rolling hills (parallax 0.32)
  const farW = art.hillsFar.width;
  const farOffset = -(((camX * 0.32) % farW) + farW) % farW;
  const farY = worldOffsetY + 540 - 360;
  for (let x = farOffset - farW; x < viewW + farW; x += farW) {
    ctx.drawImage(art.hillsFar, Math.round(x), farY);
  }
  if (farY + art.hillsFar.height < viewH + 240) {
    ctx.fillStyle = '#337655';
    ctx.fillRect(-320, farY + art.hillsFar.height - 2, viewW + 640, viewH - (farY + art.hillsFar.height) + 260);
  }

  // 5. Mid rolling hills + distant stone silhouettes (parallax 0.52)
  const midW = art.hillsMid.width;
  const midOffset = -(((camX * 0.52) % midW) + midW) % midW;
  const midY = worldOffsetY + 540 - 295;
  for (let x = midOffset - midW; x < viewW + midW; x += midW) {
    ctx.drawImage(art.hillsMid, Math.round(x), midY);
  }
  if (midY + art.hillsMid.height < viewH + 240) {
    ctx.fillStyle = '#2b6f43';
    ctx.fillRect(-320, midY + art.hillsMid.height - 2, viewW + 640, viewH - (midY + art.hillsMid.height) + 260);
  }
}

export function drawWorldProp(ctx: CanvasRenderingContext2D, art: WorldArtBank, prop: WorldProp, camX: number) {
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

export function drawPlatform(ctx: CanvasRenderingContext2D, p: Platform, camX: number) {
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
      ctx.fillStyle = '#6f7489';
      ctx.fillRect(sx, sy, stepSpan, stepH);
      ctx.fillStyle = '#a3a7be';
      ctx.fillRect(sx, sy, stepSpan, 4);
      ctx.fillStyle = '#4e5266';
      ctx.fillRect(sx, sy + stepH - 3, stepSpan, 3);
      // Crisp stone riser accent on the leading edge of each step
      ctx.fillStyle = '#8b90a8';
      ctx.fillRect(dir === 'up' ? sx : sx + stepSpan - 3, sy, 3, stepH);
    }
    return;
  }

  if (p.kind === 'arch_ceiling') {
    // Ancient weathered stone lintel you must crouch under
    ctx.fillStyle = '#5f6378';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#8b8fa6';
    ctx.fillRect(x, y, w, 6);
    ctx.fillStyle = '#3e4152';
    ctx.fillRect(x, y + h - 8, w, 8);
    // Stone block seams
    ctx.fillStyle = '#46495c';
    for (let bx = x + 36; bx < x + w - 12; bx += 42) {
      ctx.fillRect(bx, y + 6, 3, h - 14);
    }
    // Hanging moss tufts strictly inside arch bottom edge
    ctx.fillStyle = '#4aa84d';
    for (let mx = x + 14; mx < x + w - 14; mx += 28) {
      ctx.fillRect(mx, y + h - 4, 8, 4);
      ctx.fillStyle = '#73d953';
      ctx.fillRect(mx + 2, y + h - 4, 4, 2);
      ctx.fillStyle = '#4aa84d';
    }
    return;
  }

  if (p.kind === 'floating' || p.kind === 'sanctuary') {
    // Floating stone island platform
    const bodyH = p.kind === 'sanctuary' ? Math.max(h, 420) : h;
    ctx.fillStyle = p.kind === 'sanctuary' ? '#585d75' : '#4d5368';
    ctx.fillRect(x + 6, y + 10, w - 12, bodyH - 10);
    ctx.fillStyle = '#383d4f';
    ctx.fillRect(x + 14, y + bodyH - 8, w - 28, 8);
    // Left sunlit rock bevel
    ctx.fillStyle = '#787e96';
    ctx.fillRect(x + 6, y + 10, 8, bodyH - 14);

    // Grass top cap
    ctx.fillStyle = '#2d7a3c';
    ctx.fillRect(x, y, w, 14);
    ctx.fillStyle = '#4eb54e';
    ctx.fillRect(x, y, w, 8);
    ctx.fillStyle = '#82e25c';
    ctx.fillRect(x + 2, y, w - 4, 4);

    // Overhanging grass pixel fringes
    for (let gx = x + 6; gx < x + w - 8; gx += 12) {
      ctx.fillStyle = '#4eb54e';
      ctx.fillRect(gx, y + 12, 6, 4);
      ctx.fillStyle = '#82e25c';
      ctx.fillRect(gx + 2, y + 2, 4, 2);
    }
    return;
  }

  // Standard ground terrain matching Pixel_games_121_f365756d.jpeg
  const groundDepth = Math.max(h, 420);
  ctx.fillStyle = '#2b1f20';
  ctx.fillRect(x, y + 18, w, groundDepth - 18);
  // Textured earth/stone cliff lip
  ctx.fillStyle = '#4c3a37';
  ctx.fillRect(x, y + 16, w, 14);
  ctx.fillStyle = '#68514b';
  for (let rx = x + 8; rx < x + w - 12; rx += 24) {
    ctx.fillRect(rx, y + 20, 10, 6);
    ctx.fillStyle = '#352726';
    ctx.fillRect(rx + 12, y + 24, 8, 6);
    ctx.fillStyle = '#68514b';
  }

  // Lush pixel grass surface
  ctx.fillStyle = '#2c7e3e';
  ctx.fillRect(x, y + 6, w, 14);
  ctx.fillStyle = '#4ab54e';
  ctx.fillRect(x, y, w, 10);
  ctx.fillStyle = '#7fe058';
  ctx.fillRect(x, y, w, 4);

  // Tufted grass blades
  for (let gx = x + 4; gx < x + w - 6; gx += 14) {
    ctx.fillStyle = '#9cf267';
    ctx.fillRect(gx, y - 3, 3, 4);
    ctx.fillStyle = '#4ab54e';
    ctx.fillRect(gx + 6, y + 10, 6, 5);
  }
}

export function drawFlowers(ctx: CanvasRenderingContext2D, flowers: FlowerPatch[], camX: number, time: number) {
  for (const f of flowers) {
    const sx = Math.round(f.x - camX);
    const sy = Math.round(f.y);
    const sway = Math.round(Math.sin(time * 2.5 + f.x * 0.05) * 1.5);
    // Stem
    ctx.fillStyle = '#2e7d3b';
    ctx.fillRect(sx, sy - 6, 2, 6);
    // Petals
    const petalColor = f.color === 'blue' ? '#5cc8ff' : f.color === 'gold' ? '#ffd95e' : '#f8f5ec';
    ctx.fillStyle = petalColor;
    ctx.fillRect(sx - 3 + sway, sy - 9, 8, 4);
    ctx.fillRect(sx - 1 + sway, sy - 11, 4, 8);
    // Center
    ctx.fillStyle = f.color === 'blue' ? '#e6f9ff' : '#f28c38';
    ctx.fillRect(sx - 1 + sway, sy - 9, 4, 4);
  }
}

export function drawCollectible(ctx: CanvasRenderingContext2D, c: Collectible, camX: number, time: number) {
  if (c.collected) return;
  const sx = Math.round(c.x - camX);
  const bob = Math.round(Math.sin(time * 3.4 + c.bobOffset) * 5);
  const sy = Math.round(c.y + bob);

  if (c.kind === 'rune') {
    // Golden Sky Rune
    ctx.fillStyle = 'rgba(255, 214, 92, 0.24)';
    ctx.fillRect(sx - 14, sy - 14, 28, 28);
    ctx.fillStyle = '#d98324';
    ctx.fillRect(sx - 9, sy - 11, 18, 22);
    ctx.fillStyle = '#ffd54f';
    ctx.fillRect(sx - 7, sy - 9, 14, 18);
    ctx.fillStyle = '#fff8cf';
    ctx.fillRect(sx - 3, sy - 5, 6, 8);
  } else {
    // Azure Sky Crystal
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

export function drawHazard(ctx: CanvasRenderingContext2D, h: Hazard, camX: number, time: number) {
  const sx = Math.round(h.x - camX);
  const hover = Math.round(Math.sin(time * 4 + h.phase) * 4);
  const sy = Math.round(h.y + hover);

  // Outer stone/ember aura
  ctx.fillStyle = h.kind === 'sentinel' ? 'rgba(235, 92, 72, 0.28)' : 'rgba(92, 200, 255, 0.26)';
  ctx.fillRect(sx - 22, sy - 22, 44, 44);

  // Dark outline & floating stone mask
  ctx.fillStyle = '#232635';
  ctx.fillRect(sx - 18, sy - 18, 36, 36);
  ctx.fillStyle = '#4a4e63';
  ctx.fillRect(sx - 16, sy - 16, 32, 32);
  ctx.fillStyle = '#757a94';
  ctx.fillRect(sx - 14, sy - 14, 28, 8);
  // Horned crown pixels
  ctx.fillStyle = '#8d92ad';
  ctx.fillRect(sx - 16, sy - 22, 6, 6);
  ctx.fillRect(sx + 10, sy - 22, 6, 6);

  // Glowing eyes
  ctx.fillStyle = h.kind === 'sentinel' ? '#ff694a' : '#7ae0ff';
  ctx.fillRect(sx - 10, sy - 3, 7, 7);
  ctx.fillRect(sx + 3, sy - 3, 7, 7);
  ctx.fillStyle = '#fff5d6';
  ctx.fillRect(sx - 7, sy - 1, 3, 3);
  ctx.fillRect(sx + 6, sy - 1, 3, 3);
}

export function drawForegroundFraming(ctx: CanvasRenderingContext2D, art: WorldArtBank, viewW: number, camX: number) {
  // Subtle top-corner foliage/moss hanging silhouettes inspired by Pixel_games_121_f365756d.jpeg
  const sway = Math.round(Math.sin(camX * 0.005) * 3);
  ctx.drawImage(art.cornerCanopyLeft, -10 + sway, -6);
  ctx.drawImage(art.cornerCanopyRight, viewW - art.cornerCanopyRight.width + 10 - sway, -4);
}
