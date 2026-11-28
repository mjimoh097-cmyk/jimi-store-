export type TeeViewAngle = 'duo' | 'front' | 'back';

export interface StudioTeeViews {
  duo: string;
  front: string;
  back: string;
  cutoutFront?: string;
  cutoutBack?: string;
}

const IMAGE_CACHE = new Map<string, Promise<HTMLImageElement>>();
const BRANDED_CACHE = new Map<string, Promise<StudioTeeViews>>();
const PLAIN_CACHE = new Map<string, Promise<StudioTeeViews>>();
const PAIR_CACHE = new Map<string, Promise<StudioTeeViews>>();
const SINGLE_CACHE = new Map<string, Promise<StudioTeeViews>>();

function loadImage(src: string): Promise<HTMLImageElement> {
  const existing = IMAGE_CACHE.get(src);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });

  IMAGE_CACHE.set(src, promise);
  return promise;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return [198, 28, 41];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function findPairSplitX(
  sourceCanvas: HTMLCanvasElement,
  hasHangerTop = false
): number {
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  const ctx = sourceCanvas.getContext('2d', { willReadFrequently: true })!;

  const xStart = Math.max(0, Math.round(w * 0.45));
  const xEnd = Math.min(w - 1, Math.round(w * 0.57));
  const yStart = Math.max(1, Math.round(h * (hasHangerTop ? 0.16 : 0.14)));
  const yEnd = Math.min(h - 2, Math.round(h * 0.85));

  const scanW = xEnd - xStart + 1;
  const scanH = yEnd - yStart + 1;
  const data = ctx.getImageData(xStart, yStart, scanW, scanH).data;

  const midX = Math.round(w * 0.5);
  let bestX = midX;
  let bestScore = Infinity;

  for (let col = 0; col < scanW; col++) {
    let inkCount = 0;
    let prevLuma = -1;
    for (let row = 0; row < scanH; row++) {
      const p = (row * scanW + col) * 4;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const a = data[p + 3];
      if (a < 24) continue;
      const chroma = Math.max(r, g, b) - Math.min(r, g, b);
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      const vGrad = prevLuma < 0 ? 0 : Math.abs(luma - prevLuma);
      prevLuma = luma;
      if (chroma > 13 || luma < 72 || vGrad > 8) {
        inkCount++;
      }
    }
    const worldX = xStart + col;
    const centerBias = Math.abs(worldX - midX) * 0.04;
    const totalScore = inkCount + centerBias;
    if (totalScore < bestScore) {
      bestScore = totalScore;
      bestX = worldX;
    }
  }

  return bestX;
}

function createFramedSingleView(
  sourceCanvas: HTMLCanvasElement,
  side: 'front' | 'back'
): string {
  const srcW = sourceCanvas.width;
  const srcH = sourceCanvas.height;

  const outW = 640;
  const outH = 480;
  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const ctx = out.getContext('2d')!;

  const sCtx = sourceCanvas.getContext('2d')!;
  const topSample = sCtx.getImageData(Math.round(srcW * 0.5), 4, 1, 1).data;
  const botSample = sCtx.getImageData(Math.round(srcW * 0.5), srcH - 5, 1, 1).data;
  const grad = ctx.createLinearGradient(0, 0, 0, outH);
  grad.addColorStop(0, `rgb(${topSample[0]}, ${topSample[1]}, ${topSample[2]})`);
  grad.addColorStop(0.75, `rgb(${topSample[0]}, ${topSample[1]}, ${topSample[2]})`);
  grad.addColorStop(1, `rgb(${botSample[0]}, ${botSample[1]}, ${botSample[2]})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, outW, outH);

  const splitX = findPairSplitX(sourceCanvas, false);
  const cropX = side === 'front' ? 0 : Math.min(splitX, Math.round(srcW * 0.525));
  const cropW = side === 'front' ? Math.max(splitX, Math.round(srcW * 0.568)) : srcW - cropX;
  const scale = Math.min((outW * 0.86) / cropW, (outH * 0.94) / srcH);
  const drawW = cropW * scale;
  const drawH = srcH * scale;
  const dx = (outW - drawW) / 2;
  const dy = (outH - drawH) / 2;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(sourceCanvas, cropX, 0, cropW, srcH, dx, dy, drawW, drawH);

  return out.toDataURL('image/png');
}

interface CutoutOptions {
  /** Optional pre-dyed high-chroma canvas aligned 1:1 with sourceCanvas for clean segmentation */
  maskSourceCanvas?: HTMLCanvasElement;
  /** True when the mask source has saturated garment color against a neutral studio wall */
  highChromaGarment?: boolean;
  /** True for Trousers/Shorts photographed hanging from a closet rail */
  hasHangerTop?: boolean;
}

/**
 * Separates overlapping Front/Back garment bridges via 4-connected edge-guided Dijkstra
 * anchored to the garment's symmetric outer sleeve reach, preserving 100% of both sleeves.
 */
function separatePairByDijkstra(
  isBg: Uint8Array,
  luma: Float32Array,
  grad: Float32Array,
  workW: number,
  workH: number,
  dx: number,
  dy: number,
  drawW: number,
  drawH: number,
  side: 'front' | 'back',
  frontCenterX: number,
  backCenterX: number,
  idealTipX: number
): void {
  const xMin = Math.max(dx + 2, frontCenterX + Math.round(drawW * 0.14));
  const xMax = Math.min(dx + drawW - 3, backCenterX - Math.round(drawW * 0.14));
  if (xMin >= xMax) return;

  const yMinScan = dy + Math.round(drawH * 0.12);
  const yMaxScan = dy + Math.round(drawH * 0.8);

  // Locate the bridged rows where NO wall pixel (isBg) splits left from right
  let yFirstBridge = -1;
  let yLastBridge = -1;
  for (let y = yMinScan; y <= yMaxScan; y++) {
    let hasGap = false;
    for (let x = xMin; x <= xMax; x++) {
      if (isBg[y * workW + x]) {
        hasGap = true;
        break;
      }
    }
    if (!hasGap) {
      if (yFirstBridge < 0) yFirstBridge = y;
      yLastBridge = y;
    }
  }

  if (yFirstBridge < 0 || yLastBridge < yFirstBridge) return;

  const topValleyY = Math.max(dy + 1, yFirstBridge - 1);
  const botValleyY = Math.min(dy + drawH - 2, yLastBridge + 1);

  // Pick a clean wall pixel in Top V-Valley and record valid Bottom V-Valley goal pixels
  const topCandidates: number[] = [];
  for (let x = xMin; x <= xMax; x++) {
    if (isBg[topValleyY * workW + x]) topCandidates.push(x);
  }
  const botGoals = new Uint8Array(workW);
  let hasBotGoal = false;
  for (let x = xMin; x <= xMax; x++) {
    if (isBg[botValleyY * workW + x]) {
      botGoals[x] = 1;
      hasBotGoal = true;
    }
  }
  if (topCandidates.length === 0 || !hasBotGoal) return;

  // Start near the edge of Top V-Valley closest to the garment side we want to keep intact
  const startX =
    side === 'front'
      ? topCandidates[topCandidates.length - 1]
      : topCandidates[0];

  const corrW = xMax - xMin + 1;
  const corrH = botValleyY - topValleyY + 1;
  const corrTotal = corrW * corrH;
  const dist = new Float32Array(corrTotal);
  dist.fill(1e9);
  const prevNode = new Int32Array(corrTotal);
  prevNode.fill(-1);
  const visited = new Uint8Array(corrTotal);

  // Min-heap storing (cost, nodeIndex)
  const heapIdx: number[] = [];
  const heapCost: number[] = [];
  const pushHeap = (node: number, cost: number) => {
    heapIdx.push(node);
    heapCost.push(cost);
    let i = heapIdx.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heapCost[p] <= heapCost[i]) break;
      const ti = heapIdx[p];
      const tc = heapCost[p];
      heapIdx[p] = heapIdx[i];
      heapCost[p] = heapCost[i];
      heapIdx[i] = ti;
      heapCost[i] = tc;
      i = p;
    }
  };
  const popHeap = (): [number, number] => {
    const topI = heapIdx[0];
    const topC = heapCost[0];
    const lastI = heapIdx.pop()!;
    const lastC = heapCost.pop()!;
    if (heapIdx.length > 0) {
      heapIdx[0] = lastI;
      heapCost[0] = lastC;
      let i = 0;
      const n = heapIdx.length;
      while (true) {
        let best = i;
        const l = i * 2 + 1;
        const r = l + 1;
        if (l < n && heapCost[l] < heapCost[best]) best = l;
        if (r < n && heapCost[r] < heapCost[best]) best = r;
        if (best === i) break;
        const ti = heapIdx[i];
        const tc = heapCost[i];
        heapIdx[i] = heapIdx[best];
        heapCost[i] = heapCost[best];
        heapIdx[best] = ti;
        heapCost[best] = tc;
        i = best;
      }
    }
    return [topI, topC];
  };

  const startNode = startX - xMin;
  dist[startNode] = 0;
  pushHeap(startNode, 0);

  let goalNode = -1;
  const wrapZoneStartY = Math.max(topValleyY, botValleyY - 10);

  while (heapIdx.length > 0) {
    const [cur, curCost] = popHeap();
    if (visited[cur]) continue;
    visited[cur] = 1;

    const lx = cur % corrW;
    const ly = (cur - lx) / corrW;
    const gx = xMin + lx;
    const gy = topValleyY + ly;

    if (gy === botValleyY && botGoals[gx]) {
      goalNode = cur;
      break;
    }

    // 4-connected moves (down, left, right, up-only-if-needed? keep down/left/right for crisp seam)
    const dirs = [
      [0, 1],
      [-1, 0],
      [1, 0],
    ];
    for (const [ddx, ddy] of dirs) {
      const nlx = lx + ddx;
      const nly = ly + ddy;
      if (nlx < 0 || nlx >= corrW || nly < 0 || nly >= corrH) continue;
      const next = nly * corrW + nlx;
      if (visited[next]) continue;

      const ngx = xMin + nlx;
      const ngy = topValleyY + nly;
      const worldIdx = ngy * workW + ngx;

      let stepCost = 0.05;
      if (!isBg[worldIdx]) {
        const lum = luma[worldIdx] < 0 ? 120 : luma[worldIdx];
        const gVal = grad[worldIdx];
        // Favor dark shadow creases and crisp cuff boundary gradients
        const edgeBonus = clamp(gVal * 1.15, 0, 22) + clamp((92 - lum) * 0.38, 0, 16);
        let geomPenalty = 0;

        if (side === 'front') {
          if (ngy < wrapZoneStartY) {
            // Strongly protect Front right sleeve cuff from being cut inward
            geomPenalty =
              Math.max(0, idealTipX - 4 - ngx) * 3.0 +
              Math.max(0, ngx - (idealTipX + 10)) * 2.2;
          } else {
            // Allow seam to wrap cleanly leftward under the bottom hem of the Front cuff
            geomPenalty = Math.max(0, ngx - (idealTipX + 10)) * 2.4;
          }
        } else {
          geomPenalty =
            Math.max(0, idealTipX - 8 - ngx) * 2.2 +
            Math.max(0, ngx - (idealTipX + 6)) * 2.6;
        }

        const horizBias = ddy === 0 ? 1.5 : 0;
        stepCost = Math.max(1.5, 38 - edgeBonus + geomPenalty + horizBias);
      }

      const nextCost = curCost + stepCost;
      if (nextCost < dist[next]) {
        dist[next] = nextCost;
        prevNode[next] = cur;
        pushHeap(next, nextCost);
      }
    }
  }

  // Seal a continuous 4-connected barrier of isBg pixels separating Left and Right components
  if (goalNode >= 0) {
    let trace = goalNode;
    while (trace >= 0) {
      const lx = trace % corrW;
      const ly = (trace - lx) / corrW;
      const gx = xMin + lx;
      const gy = topValleyY + ly;
      isBg[gy * workW + gx] = 1;
      trace = prevNode[trace];
    }
  } else {
    // Fallback vertical line at idealTipX if no valley goal matched
    const cutX = clamp(idealTipX, xMin, xMax);
    for (let y = topValleyY; y <= botValleyY; y++) {
      isBg[y * workW + cutX] = 1;
    }
  }
}

/**
 * Extracts a studio-clean, artifact-free transparent garment cutout:
 * - Segments studio wall across the whole pair image (zero straight-line sleeve clipping)
 * - Separates overlapping T-shirt pairs along the sleeve crease anchored to symmetric sleeve reach
 * - Removes detached floor shadow splinters & closet rail bars via connected-component isolation
 * - Defringes studio grey halo and centers the extracted garment on a crisp 760x720 transparent PNG
 */
function createCutoutSingleView(
  sourceCanvas: HTMLCanvasElement,
  side: 'front' | 'back' | 'full',
  opts: CutoutOptions = {}
): string {
  const srcW = sourceCanvas.width;
  const srcH = sourceCanvas.height;
  const maskSrc = opts.maskSourceCanvas ?? sourceCanvas;
  const hasHangerTop = Boolean(opts.hasHangerTop);
  const highChroma = Boolean(opts.highChromaGarment);

  const pad = 16;
  const workW = side === 'full' ? 760 : 940;
  const scale =
    side === 'full'
      ? Math.min((workW - pad * 2) / srcW, (720 - pad * 2) / srcH)
      : (workW - pad * 2) / srcW;
  const drawW = Math.max(1, Math.round(srcW * scale));
  const drawH = Math.max(1, Math.round(srcH * scale));
  const workH = side === 'full' ? 720 : drawH + pad * 2;
  const dx = Math.round((workW - drawW) / 2);
  const dy = Math.round((workH - drawH) / 2);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = workW;
  colorCanvas.height = workH;
  const cCtx = colorCanvas.getContext('2d', { willReadFrequently: true })!;
  cCtx.imageSmoothingEnabled = true;
  cCtx.imageSmoothingQuality = 'high';
  cCtx.drawImage(sourceCanvas, 0, 0, srcW, srcH, dx, dy, drawW, drawH);

  let mData: Uint8ClampedArray;
  if (maskSrc === sourceCanvas) {
    mData = cCtx.getImageData(0, 0, workW, workH).data;
  } else {
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = workW;
    maskCanvas.height = workH;
    const mCtx = maskCanvas.getContext('2d', { willReadFrequently: true })!;
    mCtx.imageSmoothingEnabled = true;
    mCtx.imageSmoothingQuality = 'high';
    mCtx.drawImage(maskSrc, 0, 0, srcW, srcH, dx, dy, drawW, drawH);
    mData = mCtx.getImageData(0, 0, workW, workH).data;
  }

  const cImgData = cCtx.getImageData(0, 0, workW, workH);
  const cData = cImgData.data;
  const total = workW * workH;

  // Strip edge-to-edge horizontal closet rail on Denim/Shorts while keeping central hanger hooks
  if (hasHangerTop) {
    const railMaxY = Math.min(workH, dy + Math.round(drawH * 0.1));
    for (let y = dy; y < railMaxY; y++) {
      const pLeft = (y * workW + dx + 8) * 4;
      const pRight = (y * workW + dx + drawW - 9) * 4;
      const lumL = 0.299 * mData[pLeft] + 0.587 * mData[pLeft + 1] + 0.114 * mData[pLeft + 2];
      const lumR = 0.299 * mData[pRight] + 0.587 * mData[pRight + 1] + 0.114 * mData[pRight + 2];
      if (lumL < 105 && lumR < 105) {
        const keepBands =
          side === 'full'
            ? [[dx + Math.round(drawW * 0.45), dx + Math.round(drawW * 0.55)]]
            : [
                [dx + Math.round(drawW * 0.21), dx + Math.round(drawW * 0.29)],
                [dx + Math.round(drawW * 0.71), dx + Math.round(drawW * 0.79)],
              ];
        for (let x = dx; x < dx + drawW; x++) {
          const inHook = keepBands.some(([a, b]) => x >= a && x <= b);
          if (!inHook) {
            const p = (y * workW + x) * 4;
            mData[p + 3] = 0;
            cData[p + 3] = 0;
          }
        }
      }
    }
  }

  const luma = new Float32Array(total);
  const chroma = new Uint8Array(total);
  const grad = new Float32Array(total);

  for (let i = 0; i < total; i++) {
    const p = i * 4;
    if (mData[p + 3] < 20) {
      luma[i] = -1;
      chroma[i] = 0;
      continue;
    }
    const r = mData[p];
    const g = mData[p + 1];
    const b = mData[p + 2];
    luma[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    chroma[i] = Math.max(r, g, b) - Math.min(r, g, b);
  }

  for (let y = 1; y < workH - 1; y++) {
    for (let x = 1; x < workW - 1; x++) {
      const i = y * workW + x;
      if (luma[i] < 0) continue;
      const gX =
        luma[i + 1] >= 0 && luma[i - 1] >= 0 ? Math.abs(luma[i + 1] - luma[i - 1]) * 0.5 : 0;
      const gY =
        luma[i + workW] >= 0 && luma[i - workW] >= 0
          ? Math.abs(luma[i + workW] - luma[i - workW]) * 0.5
          : 0;
      const cX =
        luma[i + 1] >= 0 && luma[i - 1] >= 0
          ? Math.abs(chroma[i + 1] - chroma[i - 1]) * 0.5
          : 0;
      const cY =
        luma[i + workW] >= 0 && luma[i - workW] >= 0
          ? Math.abs(chroma[i + workW] - chroma[i - workW]) * 0.5
          : 0;
      grad[i] = Math.max(gX, gY) + Math.max(cX, cY) * 0.6;
    }
  }

  const isBg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const maxWallChroma = highChroma ? 18 : 12;
  const maxWallGrad = highChroma ? 17 : 10;
  const maxStep = highChroma ? 11 : 8;
  const floorStartY = dy + Math.round(drawH * 0.76);

  for (let i = 0; i < total; i++) {
    if (luma[i] < 0) {
      isBg[i] = 1;
      queue[tail++] = i;
    }
  }

  const xEndRect = Math.min(workW - 1, dx + drawW - 1);
  const yEndRect = Math.min(workH - 1, dy + drawH - 1);
  for (let x = dx; x <= xEndRect; x++) {
    for (const y of [dy, dy + 1, yEndRect - 1, yEndRect]) {
      if (y < 0 || y >= workH) continue;
      const idx = y * workW + x;
      if (!isBg[idx] && chroma[idx] <= maxWallChroma && luma[idx] >= 42 && grad[idx] <= 12) {
        isBg[idx] = 1;
        queue[tail++] = idx;
      }
    }
  }
  for (let y = dy; y <= yEndRect; y++) {
    for (const x of [dx, dx + 1, xEndRect - 1, xEndRect]) {
      if (x < 0 || x >= workW) continue;
      const idx = y * workW + x;
      if (!isBg[idx] && chroma[idx] <= maxWallChroma && luma[idx] >= 42 && grad[idx] <= 12) {
        isBg[idx] = 1;
        queue[tail++] = idx;
      }
    }
  }

  const canSpreadWall = (curIdx: number, nIdx: number, ny: number): boolean => {
    if (luma[nIdx] < 0) return true;
    const c = chroma[nIdx];
    const lum = luma[nIdx];
    const curLum = luma[curIdx];
    if (c > maxWallChroma) return false;
    if (lum < 32 || lum > 240) return false;
    if (curLum < 0) {
      return grad[nIdx] <= maxWallGrad && lum >= 42;
    }
    const inFloor = ny > floorStartY;
    const stepTol = inFloor ? maxStep + 4 : maxStep;
    const gradTol = inFloor ? maxWallGrad + 6 : maxWallGrad;
    return Math.abs(lum - curLum) <= stepTol && grad[nIdx] <= gradTol;
  };

  while (head < tail) {
    const cur = queue[head++];
    const cx = cur % workW;
    const cy = (cur - cx) / workW;

    if (cx > 0) {
      const n = cur - 1;
      if (!isBg[n] && canSpreadWall(cur, n, cy)) {
        isBg[n] = 1;
        queue[tail++] = n;
      }
    }
    if (cx < workW - 1) {
      const n = cur + 1;
      if (!isBg[n] && canSpreadWall(cur, n, cy)) {
        isBg[n] = 1;
        queue[tail++] = n;
      }
    }
    if (cy > 0) {
      const n = cur - workW;
      if (!isBg[n] && canSpreadWall(cur, n, cy - 1)) {
        isBg[n] = 1;
        queue[tail++] = n;
      }
    }
    if (cy < workH - 1) {
      const n = cur + workW;
      if (!isBg[n] && canSpreadWall(cur, n, cy + 1)) {
        isBg[n] = 1;
        queue[tail++] = n;
      }
    }
  }

  // Trim up to 3px of neutral bottom studio shadow rim on high-chroma garments
  if (highChroma) {
    for (let pass = 0; pass < 3; pass++) {
      const toClear: number[] = [];
      for (let y = dy + Math.round(drawH * 0.72); y <= yEndRect; y++) {
        for (let x = dx + 1; x < xEndRect; x++) {
          const i = y * workW + x;
          if (isBg[i]) continue;
          if (chroma[i] <= 10 && luma[i] < 85) {
            if (isBg[i - 1] || isBg[i + 1] || isBg[i - workW] || isBg[i + workW]) {
              toClear.push(i);
            }
          }
        }
      }
      if (toClear.length === 0) break;
      for (const idx of toClear) isBg[idx] = 1;
    }
  }

  // Separate Front and Back cleanly across any overlapping sleeve bridge before component filtering
  let targetSeedX = Math.round(dx + drawW * 0.5);
  if (side !== 'full') {
    const chestY0 = dy + Math.round(drawH * 0.17);
    const chestY1 = dy + Math.round(drawH * 0.27);
    const midBoundary = dx + Math.round(drawW * 0.49);

    let frontCenterSum = 0;
    let frontCenterCnt = 0;
    let backCenterSum = 0;
    let backCenterCnt = 0;

    for (let y = chestY0; y <= chestY1; y++) {
      let fL = -1;
      let fR = -1;
      for (let x = dx; x < midBoundary; x++) {
        if (!isBg[y * workW + x]) {
          if (fL < 0) fL = x;
          fR = x;
        }
      }
      if (fL >= 0 && fR - fL > drawW * 0.08) {
        frontCenterSum += (fL + fR) * 0.5;
        frontCenterCnt++;
      }

      let bL = -1;
      let bR = -1;
      for (let x = midBoundary + Math.round(drawW * 0.04); x <= xEndRect; x++) {
        if (!isBg[y * workW + x]) {
          if (bL < 0) bL = x;
          bR = x;
        }
      }
      if (bL >= 0 && bR - bL > drawW * 0.08) {
        backCenterSum += (bL + bR) * 0.5;
        backCenterCnt++;
      }
    }

    const frontCenterX =
      frontCenterCnt > 0
        ? Math.round(frontCenterSum / frontCenterCnt)
        : dx + Math.round(drawW * 0.27);
    const backCenterX =
      backCenterCnt > 0
        ? Math.round(backCenterSum / backCenterCnt)
        : dx + Math.round(drawW * 0.75);

    let frontLeftSleeveX = frontCenterX;
    let backRightSleeveX = backCenterX;
    for (let y = dy + Math.round(drawH * 0.16); y <= dy + Math.round(drawH * 0.65); y++) {
      for (let x = dx; x < frontLeftSleeveX; x++) {
        if (!isBg[y * workW + x]) {
          frontLeftSleeveX = x;
          break;
        }
      }
      for (let x = xEndRect; x > backRightSleeveX; x--) {
        if (!isBg[y * workW + x]) {
          backRightSleeveX = x;
          break;
        }
      }
    }

    const expectedFrontRightTipX = clamp(
      Math.round(frontCenterX + (frontCenterX - frontLeftSleeveX) * 1.02),
      dx + Math.round(drawW * 0.51),
      dx + Math.round(drawW * 0.59)
    );
    const expectedBackLeftTipX = clamp(
      Math.round(backCenterX - (backRightSleeveX - backCenterX) * 1.02),
      dx + Math.round(drawW * 0.49),
      dx + Math.round(drawW * 0.58)
    );

    separatePairByDijkstra(
      isBg,
      luma,
      grad,
      workW,
      workH,
      dx,
      dy,
      drawW,
      drawH,
      side,
      frontCenterX,
      backCenterX,
      side === 'front' ? expectedFrontRightTipX : expectedBackLeftTipX
    );

    targetSeedX = side === 'front' ? frontCenterX : backCenterX;
  }

  // Label 4-connected components on !isBg
  const compLabel = new Int32Array(total);
  const compSizes: number[] = [0];
  let nextLabel = 1;
  let maxCompSize = 0;
  let bestLabel = 0;

  for (let i = 0; i < total; i++) {
    if (isBg[i] || compLabel[i] !== 0) continue;
    const label = nextLabel++;
    let size = 0;
    let qHead = 0;
    let qTail = 0;
    compLabel[i] = label;
    queue[qTail++] = i;

    while (qHead < qTail) {
      const cur = queue[qHead++];
      size++;
      const cx = cur % workW;
      const cy = (cur - cx) / workW;

      if (cx > 0) {
        const n = cur - 1;
        if (!isBg[n] && compLabel[n] === 0) {
          compLabel[n] = label;
          queue[qTail++] = n;
        }
      }
      if (cx < workW - 1) {
        const n = cur + 1;
        if (!isBg[n] && compLabel[n] === 0) {
          compLabel[n] = label;
          queue[qTail++] = n;
        }
      }
      if (cy > 0) {
        const n = cur - workW;
        if (!isBg[n] && compLabel[n] === 0) {
          compLabel[n] = label;
          queue[qTail++] = n;
        }
      }
      if (cy < workH - 1) {
        const n = cur + workW;
        if (!isBg[n] && compLabel[n] === 0) {
          compLabel[n] = label;
          queue[qTail++] = n;
        }
      }
    }

    compSizes[label] = size;
    if (size > maxCompSize) {
      maxCompSize = size;
      bestLabel = label;
    }
  }

  // Pick the exact component aligned with targetSeedX (for pairs) or largest component (for single)
  let chosenLabel = bestLabel;
  if (side !== 'full') {
    let minCenterDist = Infinity;
    for (let y = dy + Math.round(drawH * 0.25); y <= dy + Math.round(drawH * 0.65); y += 6) {
      for (let x = targetSeedX - 24; x <= targetSeedX + 24; x += 4) {
        if (x < 0 || x >= workW) continue;
        const lbl = compLabel[y * workW + x];
        if (lbl > 0 && compSizes[lbl] > maxCompSize * 0.35) {
          const d = Math.abs(x - targetSeedX);
          if (d < minCenterDist) {
            minCenterDist = d;
            chosenLabel = lbl;
          }
        }
      }
    }
  }

  let keptPixels = 0;
  for (let i = 0; i < total; i++) {
    if (isBg[i]) continue;
    const lbl = compLabel[i];
    const keep = side === 'full' ? compSizes[lbl] >= maxCompSize * 0.25 : lbl === chosenLabel;
    if (!keep) {
      isBg[i] = 1;
    } else {
      keptPixels++;
    }
  }

  const singleExpectedArea = Math.max(1, (side === 'full' ? drawW : drawW * 0.5) * drawH);
  const fgRatio = keptPixels / singleExpectedArea;
  if (fgRatio < 0.1 || fgRatio > 0.94) {
    return createFramedSingleView(sourceCanvas, side === 'full' ? 'front' : side);
  }

  // Smooth boundary alpha feathering + grey studio halo defringing
  let minX = workW;
  let minY = workH;
  let maxX = 0;
  let maxY = 0;

  for (let y = 1; y < workH - 1; y++) {
    for (let x = 1; x < workW - 1; x++) {
      const i = y * workW + x;
      const p = i * 4;
      if (isBg[i]) {
        cData[p + 3] = 0;
        continue;
      }

      let bgNeighbors = 0;
      if (isBg[i - 1]) bgNeighbors++;
      if (isBg[i + 1]) bgNeighbors++;
      if (isBg[i - workW]) bgNeighbors++;
      if (isBg[i + workW]) bgNeighbors++;

      if (bgNeighbors > 0) {
        let sumR = 0;
        let sumG = 0;
        let sumB = 0;
        let count = 0;
        for (const n of [i - 1, i + 1, i - workW, i + workW]) {
          if (!isBg[n]) {
            const np = n * 4;
            sumR += cData[np];
            sumG += cData[np + 1];
            sumB += cData[np + 2];
            count++;
          }
        }
        if (count > 0) {
          const blend = bgNeighbors >= 2 ? 0.55 : 0.35;
          cData[p] = Math.round(cData[p] * (1 - blend) + (sumR / count) * blend);
          cData[p + 1] = Math.round(cData[p + 1] * (1 - blend) + (sumG / count) * blend);
          cData[p + 2] = Math.round(cData[p + 2] * (1 - blend) + (sumB / count) * blend);
        }
        cData[p + 3] = bgNeighbors >= 3 ? 85 : bgNeighbors === 2 ? 165 : 225;
      } else {
        cData[p + 3] = 255;
      }

      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  cCtx.putImageData(cImgData, 0, 0);

  // Re-center extracted garment precisely onto final crisp 760x720 transparent PNG
  const finalW = 760;
  const finalH = 720;
  const bbW = Math.max(1, maxX - minX + 1);
  const bbH = Math.max(1, maxY - minY + 1);
  const outCanvas = document.createElement('canvas');
  outCanvas.width = finalW;
  outCanvas.height = finalH;
  const outCtx = outCanvas.getContext('2d')!;
  outCtx.imageSmoothingEnabled = true;
  outCtx.imageSmoothingQuality = 'high';

  const fitScale = Math.min((finalW * 0.86) / bbW, (finalH * 0.88) / bbH);
  const fW = bbW * fitScale;
  const fH = bbH * fitScale;
  const fX = (finalW - fW) / 2;
  const fY = (finalH - fH) / 2;
  outCtx.drawImage(colorCanvas, minX, minY, bbW, bbH, fX, fY, fW, fH);

  return outCanvas.toDataURL('image/png');
}

function recolorRedCottonCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  targetHex: string
): void {
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  const [tr, tg, tb] = hexToRgb(targetHex);
  const targetLuma = (0.299 * tr + 0.587 * tg + 0.114 * tb) / 255;

  const specStrength =
    targetLuma < 0.42 ? 8 + 28 * clamp(targetLuma, 0, 1) : 18 + 62 * clamp(targetLuma, 0, 1);

  for (let i = 0; i < width * height; i++) {
    const p = i * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];

    const redExcess = r - Math.max(g, b);
    if (redExcess <= 14) continue;

    const w = smoothstep(14, 46, redExcess);
    const rawShade = clamp(r / 255 / 0.78, 0.11, 1.18);
    const shade =
      targetLuma > 0.78
        ? 0.56 + 0.48 * rawShade
        : targetLuma < 0.2
          ? 0.24 + 0.76 * rawShade
          : rawShade;
    const spec = clamp(Math.min(g, b) / 255, 0, 0.35);

    const dyedR = clamp(tr * Math.pow(shade, 1.05) + spec * specStrength, 0, 255);
    const dyedG = clamp(tg * Math.pow(shade, 1.08) + spec * specStrength, 0, 255);
    const dyedB = clamp(tb * Math.pow(shade, 1.12) + spec * specStrength, 0, 255);

    data[p] = Math.round(r * (1 - w) + dyedR * w);
    data[p + 1] = Math.round(g * (1 - w) + dyedG * w);
    data[p + 2] = Math.round(b * (1 - w) + dyedB * w);
  }

  ctx.putImageData(imgData, 0, 0);
}

/**
 * Gradient-aware flood-fill studio wall segmentation + dynamic luminance-preserving fabric dyeing
 * for isolated studio garments (hoodies, sweatshirts, trousers, denim, shorts, jackets).
 */
function recolorStudioGarmentCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  targetHex: string,
  hasHangerTop = false
): void {
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  const total = width * height;

  const luma = new Float32Array(total);
  const chroma = new Uint8Array(total);
  const grad = new Float32Array(total);

  for (let i = 0; i < total; i++) {
    const p = i * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    luma[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    chroma[i] = Math.max(r, g, b) - Math.min(r, g, b);
  }

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      const gX = Math.abs(luma[i + 1] - luma[i - 1]) * 0.5;
      const gY = Math.abs(luma[i + width] - luma[i - width]) * 0.5;
      grad[i] = Math.max(gX, gY);
    }
  }

  const isBg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;
  const floorStartY = Math.round(height * 0.76);

  const canSpread = (cur: number, n: number, ny: number): boolean => {
    if (chroma[n] > 14 || luma[n] < 36 || luma[n] > 238) return false;
    const stepTol = ny > floorStartY ? 12 : 8;
    const gradTol = ny > floorStartY ? 15 : 10;
    return Math.abs(luma[n] - luma[cur]) <= stepTol && grad[n] <= gradTol;
  };

  for (let x = 0; x < width; x++) {
    for (const y of [0, height - 1]) {
      const idx = y * width + x;
      if (!isBg[idx] && chroma[idx] <= 14 && luma[idx] >= 42) {
        isBg[idx] = 1;
        queue[tail++] = idx;
      }
    }
  }
  for (let y = 0; y < height; y++) {
    for (const x of [0, width - 1]) {
      const idx = y * width + x;
      if (!isBg[idx] && chroma[idx] <= 14 && luma[idx] >= 42) {
        isBg[idx] = 1;
        queue[tail++] = idx;
      }
    }
  }

  while (head < tail) {
    const cur = queue[head++];
    const cx = cur % width;
    const cy = (cur - cx) / width;

    if (cx > 0 && !isBg[cur - 1] && canSpread(cur, cur - 1, cy)) {
      isBg[cur - 1] = 1;
      queue[tail++] = cur - 1;
    }
    if (cx < width - 1 && !isBg[cur + 1] && canSpread(cur, cur + 1, cy)) {
      isBg[cur + 1] = 1;
      queue[tail++] = cur + 1;
    }
    if (cy > 0 && !isBg[cur - width] && canSpread(cur, cur - width, cy - 1)) {
      isBg[cur - width] = 1;
      queue[tail++] = cur - width;
    }
    if (cy < height - 1 && !isBg[cur + width] && canSpread(cur, cur + width, cy + 1)) {
      isBg[cur + width] = 1;
      queue[tail++] = cur + width;
    }
  }

  const hangerCutoffY = hasHangerTop ? Math.round(height * 0.195) : 0;

  let lumaSum = 0;
  let garmentCount = 0;
  for (let i = 0; i < total; i++) {
    if (isBg[i]) continue;
    const y = (i / width) | 0;
    if (y < hangerCutoffY) continue;
    lumaSum += luma[i] / 255;
    garmentCount++;
  }
  const baseLuma = clamp(garmentCount > 0 ? lumaSum / garmentCount : 0.4, 0.12, 0.8);

  const [tr, tg, tb] = hexToRgb(targetHex);
  const targetLuma = (0.299 * tr + 0.587 * tg + 0.114 * tb) / 255;
  const specBoost = 12 + 32 * clamp(targetLuma, 0, 1);

  for (let i = 0; i < total; i++) {
    if (isBg[i]) continue;
    const y = (i / width) | 0;
    if (y < hangerCutoffY) continue;

    const p = i * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const pxLuma = luma[i] / 255;

    let bgNeighbors = 0;
    if (i > 0 && isBg[i - 1]) bgNeighbors++;
    if (i < total - 1 && isBg[i + 1]) bgNeighbors++;
    if (i >= width && isBg[i - width]) bgNeighbors++;
    if (i < total - width && isBg[i + width]) bgNeighbors++;
    const edgeWeight = bgNeighbors > 0 ? 0.65 : 1;

    const rel = clamp(pxLuma / baseLuma, 0.25, 1.75);
    const shade =
      targetLuma > 0.78
        ? 0.72 + 0.32 * rel
        : targetLuma < 0.16
          ? 0.45 + 0.55 * rel
          : 0.22 + 0.78 * rel;

    const dyedR = clamp(tr * shade + (rel > 1.15 ? (rel - 1.15) * specBoost : 0), 0, 255);
    const dyedG = clamp(tg * shade + (rel > 1.15 ? (rel - 1.15) * specBoost : 0), 0, 255);
    const dyedB = clamp(tb * shade + (rel > 1.15 ? (rel - 1.15) * specBoost : 0), 0, 255);

    data[p] = Math.round(r * (1 - edgeWeight) + dyedR * edgeWeight);
    data[p + 1] = Math.round(g * (1 - edgeWeight) + dyedG * edgeWeight);
    data[p + 2] = Math.round(b * (1 - edgeWeight) + dyedB * edgeWeight);
  }

  ctx.putImageData(imgData, 0, 0);
}

/**
 * Produces clean 2D & transparent cutout Front/Back studio views for each JIMI Logo colorway.
 * Uses the vivid pre-dyed red canvas as the segmentation source so even Jet Black,
 * Chalk White, Charcoal Grey, and Espresso Brown cutouts stay 100% artifact-free.
 */
export function getBrandedStudioViews(
  referenceSrc: string,
  targetHex: string,
  keepOriginalColor = false
): Promise<StudioTeeViews> {
  const key = `${referenceSrc}::${keepOriginalColor ? 'ORIG' : targetHex.toUpperCase()}`;
  const existing = BRANDED_CACHE.get(key);
  if (existing) return existing;

  const job = (async () => {
    const img = await loadImage(referenceSrc);
    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;

    // Trim black outer vertical frame margins cleanly
    const trimX = Math.round(natW * 0.036);
    const trimY = Math.round(natH * 0.025);
    const cropW = natW - trimX * 2;
    const cropH = natH - trimY * 2;

    // Full-bleed natural-aspect canvas (no synthetic side bars!) for cutout & dyeing
    const workW = 840;
    const workH = Math.max(480, Math.round(workW * (cropH / cropW)));
    const preDyeCanvas = document.createElement('canvas');
    preDyeCanvas.width = workW;
    preDyeCanvas.height = workH;
    const preCtx = preDyeCanvas.getContext('2d', { willReadFrequently: true })!;
    preCtx.imageSmoothingEnabled = true;
    preCtx.imageSmoothingQuality = 'high';
    preCtx.drawImage(img, trimX, trimY, cropW, cropH, 0, 0, workW, workH);

    const dyedCanvas = document.createElement('canvas');
    dyedCanvas.width = workW;
    dyedCanvas.height = workH;
    const dCtx = dyedCanvas.getContext('2d', { willReadFrequently: true })!;
    dCtx.drawImage(preDyeCanvas, 0, 0);

    if (!keepOriginalColor) {
      recolorRedCottonCanvas(dCtx, workW, workH, targetHex);
    }

    // 4:3 framed canvas for 2D Duo spread
    const duoW = 760;
    const duoH = 570;
    const duoCanvas = document.createElement('canvas');
    duoCanvas.width = duoW;
    duoCanvas.height = duoH;
    const duoCtx = duoCanvas.getContext('2d')!;
    duoCtx.imageSmoothingEnabled = true;
    duoCtx.imageSmoothingQuality = 'high';

    const scale = Math.min(duoW / workW, duoH / workH);
    const drawW = workW * scale;
    const drawH = workH * scale;
    const dx = Math.round((duoW - drawW) / 2);
    const dy = Math.round((duoH - drawH) / 2);

    // Extend outer edge studio columns seamlessly across horizontal padding for 2D cards
    duoCtx.drawImage(dyedCanvas, 0, 0, workW, workH, dx, dy, drawW, drawH);
    if (dx > 0) {
      duoCtx.drawImage(dyedCanvas, 2, 0, 4, workH, 0, dy, dx, drawH);
      duoCtx.drawImage(dyedCanvas, workW - 6, 0, 4, workH, dx + drawW, dy, duoW - (dx + drawW), drawH);
    }

    const cutoutOpts: CutoutOptions = {
      maskSourceCanvas: preDyeCanvas,
      highChromaGarment: true,
    };

    return {
      duo: duoCanvas.toDataURL('image/png'),
      front: createFramedSingleView(dyedCanvas, 'front'),
      back: createFramedSingleView(dyedCanvas, 'back'),
      cutoutFront: createCutoutSingleView(dyedCanvas, 'front', cutoutOpts),
      cutoutBack: createCutoutSingleView(dyedCanvas, 'back', cutoutOpts),
    };
  })();

  BRANDED_CACHE.set(key, job);
  return job;
}

/**
 * Extracts crisp 2D & transparent cutout Front/Back studio views for each Plain colorway.
 */
export function getPlainStudioViews(
  sheetSrc: string,
  colIndex: number,
  rowIndex: number,
  highResOverrideSrc?: string,
  targetHex?: string
): Promise<StudioTeeViews> {
  const dyeKey = targetHex ? `::DYE::${targetHex.toUpperCase()}` : '';
  const key = highResOverrideSrc
    ? `HIGHRES::${highResOverrideSrc}${dyeKey}`
    : `CELL::${sheetSrc}::${colIndex}::${rowIndex}${dyeKey}`;
  const existing = PLAIN_CACHE.get(key);
  if (existing) return existing;

  const job = (async () => {
    const outW = 760;
    const outH = 570;
    const preDyeCanvas = document.createElement('canvas');
    preDyeCanvas.width = outW;
    preDyeCanvas.height = outH;
    const pCtx = preDyeCanvas.getContext('2d', { willReadFrequently: true })!;
    pCtx.imageSmoothingEnabled = true;
    pCtx.imageSmoothingQuality = 'high';

    if (highResOverrideSrc) {
      const img = await loadImage(highResOverrideSrc);
      const natW = img.naturalWidth || img.width;
      const natH = img.naturalHeight || img.height;

      const scale = Math.max(outW / natW, outH / natH);
      const drawW = natW * scale;
      const drawH = natH * scale;
      const dx = (outW - drawW) / 2;
      const dy = (outH - drawH) / 2;
      pCtx.drawImage(img, dx, dy, drawW, drawH);
    } else {
      const sheet = await loadImage(sheetSrc);
      const natW = sheet.naturalWidth || sheet.width;
      const natH = sheet.naturalHeight || sheet.height;

      const innerX = 5;
      const innerY = 4;
      const innerW = natW - 10;
      const innerH = natH - 6;

      const cellW = innerW / 3;
      const cellH = innerH / 2;

      const sx = Math.round(innerX + colIndex * cellW + 2);
      const sy = Math.round(innerY + rowIndex * cellH + 2);
      const sw = Math.round(cellW - 4);
      const sh = Math.round(cellH - 4);

      pCtx.drawImage(sheet, sx, sy, sw, sh, 0, 0, outW, outH);
    }

    const dyedCanvas = document.createElement('canvas');
    dyedCanvas.width = outW;
    dyedCanvas.height = outH;
    const dCtx = dyedCanvas.getContext('2d', { willReadFrequently: true })!;
    dCtx.drawImage(preDyeCanvas, 0, 0);

    if (targetHex && !highResOverrideSrc) {
      recolorRedCottonCanvas(dCtx, outW, outH, targetHex);
    }

    const cutoutOpts: CutoutOptions = {
      maskSourceCanvas: preDyeCanvas,
      highChromaGarment: true,
    };

    return {
      duo: dyedCanvas.toDataURL('image/png'),
      front: createFramedSingleView(dyedCanvas, 'front'),
      back: createFramedSingleView(dyedCanvas, 'back'),
      cutoutFront: createCutoutSingleView(dyedCanvas, 'front', cutoutOpts),
      cutoutBack: createCutoutSingleView(dyedCanvas, 'back', cutoutOpts),
    };
  })();

  PLAIN_CACHE.set(key, job);
  return job;
}

/**
 * Slices side-by-side studio garment imagery (Hoodies, Sweatshirts, Trousers, Denim, Shorts)
 * into clean 4:3 Duo, Front, Back, and transparent cutout views.
 */
export function getPairStudioViews(
  src: string,
  targetHex?: string,
  isDefaultColor = true,
  hasHangerTop = false
): Promise<StudioTeeViews> {
  const key = isDefaultColor || !targetHex
    ? `${src}::ORIG`
    : `${src}::DYE::${targetHex.toUpperCase()}::H${hasHangerTop ? '1' : '0'}`;
  const existing = PAIR_CACHE.get(key);
  if (existing) return existing;

  const job = (async () => {
    const img = await loadImage(src);
    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;

    const outW = 760;
    const outH = 570;
    const origCanvas = document.createElement('canvas');
    origCanvas.width = outW;
    origCanvas.height = outH;
    const oCtx = origCanvas.getContext('2d', { willReadFrequently: true })!;
    oCtx.imageSmoothingEnabled = true;
    oCtx.imageSmoothingQuality = 'high';

    const scale = Math.max(outW / natW, outH / natH);
    const drawW = natW * scale;
    const drawH = natH * scale;
    const dx = (outW - drawW) / 2;
    const dy = (outH - drawH) / 2;
    oCtx.drawImage(img, dx, dy, drawW, drawH);

    // Shorts have warm high-chroma fabric; hoodies/sweatshirts/trousers/denim use smooth edge flood-fill
    const lowerSrc = src.toLowerCase();
    const isHighChroma = lowerSrc.includes('shorts');

    if (!isDefaultColor && targetHex) {
      const dyedCanvas = document.createElement('canvas');
      dyedCanvas.width = outW;
      dyedCanvas.height = outH;
      const dCtx = dyedCanvas.getContext('2d', { willReadFrequently: true })!;
      dCtx.drawImage(origCanvas, 0, 0);
      recolorStudioGarmentCanvas(dCtx, outW, outH, targetHex, hasHangerTop);

      const cutoutOpts: CutoutOptions = {
        maskSourceCanvas: origCanvas,
        highChromaGarment: isHighChroma,
        hasHangerTop,
      };

      return {
        duo: dyedCanvas.toDataURL('image/png'),
        front: createFramedSingleView(dyedCanvas, 'front'),
        back: createFramedSingleView(dyedCanvas, 'back'),
        cutoutFront: createCutoutSingleView(dyedCanvas, 'front', cutoutOpts),
        cutoutBack: createCutoutSingleView(dyedCanvas, 'back', cutoutOpts),
      };
    }

    const cutoutOpts: CutoutOptions = {
      maskSourceCanvas: origCanvas,
      highChromaGarment: isHighChroma,
      hasHangerTop,
    };

    return {
      duo: src,
      front: createFramedSingleView(origCanvas, 'front'),
      back: createFramedSingleView(origCanvas, 'back'),
      cutoutFront: createCutoutSingleView(origCanvas, 'front', cutoutOpts),
      cutoutBack: createCutoutSingleView(origCanvas, 'back', cutoutOpts),
    };
  })();

  PAIR_CACHE.set(key, job);
  return job;
}

/**
 * Produces a garment-isolated re-dyed studio view and clean cutout for single-garment studio shots.
 */
export function getSingleStudioViews(
  src: string,
  targetHex?: string,
  isDefaultColor = true
): Promise<StudioTeeViews> {
  const key = isDefaultColor || !targetHex
    ? `${src}::ORIG`
    : `${src}::SINGLE::${targetHex.toUpperCase()}`;
  const existing = SINGLE_CACHE.get(key);
  if (existing) return existing;

  const job = (async () => {
    const img = await loadImage(src);
    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;

    const outW = 760;
    const outH = 570;
    const origCanvas = document.createElement('canvas');
    origCanvas.width = outW;
    origCanvas.height = outH;
    const oCtx = origCanvas.getContext('2d', { willReadFrequently: true })!;
    oCtx.imageSmoothingEnabled = true;
    oCtx.imageSmoothingQuality = 'high';

    const scale = Math.max(outW / natW, outH / natH);
    const drawW = natW * scale;
    const drawH = natH * scale;
    const dx = (outW - drawW) / 2;
    const dy = (outH - drawH) / 2;
    oCtx.drawImage(img, dx, dy, drawW, drawH);

    if (!isDefaultColor && targetHex) {
      const dyedCanvas = document.createElement('canvas');
      dyedCanvas.width = outW;
      dyedCanvas.height = outH;
      const dCtx = dyedCanvas.getContext('2d', { willReadFrequently: true })!;
      dCtx.drawImage(origCanvas, 0, 0);
      recolorStudioGarmentCanvas(dCtx, outW, outH, targetHex, false);

      const outUrl = dyedCanvas.toDataURL('image/png');
      const cutout = createCutoutSingleView(dyedCanvas, 'full', {
        maskSourceCanvas: origCanvas,
        highChromaGarment: true,
      });
      return {
        duo: outUrl,
        front: outUrl,
        back: outUrl,
        cutoutFront: cutout,
        cutoutBack: cutout,
      };
    }

    const cutout = createCutoutSingleView(origCanvas, 'full', {
      maskSourceCanvas: origCanvas,
      highChromaGarment: true,
    });
    return {
      duo: src,
      front: src,
      back: src,
      cutoutFront: cutout,
      cutoutBack: cutout,
    };
  })();

  SINGLE_CACHE.set(key, job);
  return job;
}

/**
 * Compresses an admin-uploaded product image client-side so it fits comfortably
 * in Firestore documents (< 600,000 chars) while remaining sharp on high-DPI displays.
 */
export async function compressUploadedImage(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Unable to read image file.'));
    reader.readAsDataURL(file);
  });

  const img = await loadImage(dataUrl);
  const natW = img.naturalWidth || img.width;
  const natH = img.naturalHeight || img.height;
  const maxDim = 820;
  const scale = Math.min(1, maxDim / Math.max(natW, natH));
  const targetW = Math.max(1, Math.round(natW * scale));
  const targetH = Math.max(1, Math.round(natH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetW, targetH);

  let out = canvas.toDataURL('image/jpeg', 0.8);
  if (out.length > 500000) {
    out = canvas.toDataURL('image/jpeg', 0.62);
  }
  return out;
}
