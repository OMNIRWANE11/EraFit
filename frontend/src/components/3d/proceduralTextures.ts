import * as THREE from 'three';
import { TextileType } from '@/components/3d/types';
import { ClothingItem } from '@/types/erafit';

export interface PBRFabricMaps {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

const pbrCache = new Map<string, PBRFabricMaps>();
let skinRoughnessCache: THREE.CanvasTexture | null = null;

export function getTextileForItem(item: ClothingItem): TextileType {
  const fabricLower = item.fabric.toLowerCase();
  if (fabricLower.includes('satin') || fabricLower.includes('silk') || fabricLower.includes('crepe')) {
    return 'silk';
  }
  if (fabricLower.includes('denim')) {
    return 'denim';
  }
  if (fabricLower.includes('leather') || fabricLower.includes('suede')) {
    return 'leather';
  }
  if (
    fabricLower.includes('wool') ||
    fabricLower.includes('knit') ||
    fabricLower.includes('felt') ||
    fabricLower.includes('bamboo') ||
    fabricLower.includes('terry')
  ) {
    return 'knit';
  }
  if (item.category === 'Shoes' && item.styleVariant !== 'sneakers') {
    return 'leather';
  }
  return 'cotton';
}

function buildNormalAndRoughness(
  heightField: Float32Array,
  size: number,
  normalStrength: number,
  roughBase: number,
  roughContrast: number
): { normalMap: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const normCanvas = document.createElement('canvas');
  normCanvas.width = size;
  normCanvas.height = size;
  const normCtx = normCanvas.getContext('2d')!;
  const normImg = normCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const roughCtx = roughCanvas.getContext('2d')!;
  const roughImg = roughCtx.createImageData(size, size);

  const sample = (x: number, y: number) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return heightField[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const h = sample(x, y);
      const dx = (sample(x + 1, y) - sample(x - 1, y)) * normalStrength;
      const dy = (sample(x, y + 1) - sample(x, y - 1)) * normalStrength;

      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const nx = -dx * invLen;
      const ny = -dy * invLen;
      const nz = invLen;

      const p = (y * size + x) * 4;
      normImg.data[p] = Math.round((nx * 0.5 + 0.5) * 255);
      normImg.data[p + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      normImg.data[p + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      normImg.data[p + 3] = 255;

      const rVal = Math.max(
        0,
        Math.min(255, Math.round((roughBase + (0.5 - h) * roughContrast) * 255))
      );
      roughImg.data[p] = rVal;
      roughImg.data[p + 1] = rVal;
      roughImg.data[p + 2] = rVal;
      roughImg.data[p + 3] = 255;
    }
  }

  normCtx.putImageData(normImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  const normalMap = new THREE.CanvasTexture(normCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(3, 3);
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 3);
  roughnessMap.needsUpdate = true;

  return { normalMap, roughnessMap };
}

function hash2D(x: number, y: number): number {
  const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return n - Math.floor(n);
}

export function getPBRFabricMaps(item: ClothingItem): PBRFabricMaps | null {
  if (typeof document === 'undefined') return null;

  const textile = getTextileForItem(item);
  const key = `${item.colorHex}|${item.secondaryColorHex || ''}|${item.eraSlug || 'std'}|${item.styleVariant}|${textile}`;
  const cached = pbrCache.get(key);
  if (cached) return cached;

  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = item.colorHex;
  ctx.fillRect(0, 0, size, size);

  const accent = item.secondaryColorHex || '#ffffff';
  const heightField = new Float32Array(size * size);

  // Era-authentic pattern layer on color map
  if (item.eraSlug === '1990s' && item.styleVariant === 'collar-shirt') {
    ctx.globalAlpha = 0.44;
    ctx.fillStyle = accent;
    for (let i = 0; i < size; i += 64) {
      ctx.fillRect(i, 0, 18, size);
      ctx.fillRect(0, i, size, 18);
    }
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = '#ffffff';
    for (let i = 32; i < size; i += 64) {
      ctx.fillRect(i, 0, 4, size);
      ctx.fillRect(0, i, size, 4);
    }
  } else if (item.eraSlug === '1970s' && item.styleVariant === 'flare' && textile !== 'denim') {
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#000000';
    for (let x = 0; x < size; x += 6) {
      ctx.fillRect(x, 0, 2, size);
    }
  } else if (item.eraSlug === '1980s' && item.styleVariant === 'blazer') {
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = accent;
    for (let x = 0; x < size; x += 22) {
      ctx.fillRect(x, 0, 2, size);
    }
  } else if (item.eraSlug === '2000s' && (item.styleVariant === 'cargo' || item.styleVariant === 'jacket')) {
    ctx.globalAlpha = 0.15;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1;
    for (let i = 0; i < size; i += 16) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }
  }

  // Generate textile-specific heightfield for normalMap & roughnessMap + subtle albedo micro-shading
  let normalStrength = 2.4;
  let roughBase = 0.78;
  let roughContrast = 0.18;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let h = 0.5;
      if (textile === 'cotton') {
        const warp = Math.sin((x / 4) * Math.PI * 2);
        const weft = Math.sin((y / 4) * Math.PI * 2);
        h = 0.5 + 0.24 * warp + 0.24 * weft + (hash2D(x, y) - 0.5) * 0.08;
        normalStrength = 2.2;
        roughBase = 0.82;
        roughContrast = 0.16;
      } else if (textile === 'denim') {
        const twill = Math.sin(((x + y) / 6) * Math.PI * 2);
        const slub = Math.sin((y / 20) * Math.PI * 2) * 0.12;
        h = 0.5 + 0.34 * twill + slub + (hash2D(x, y) - 0.5) * 0.12;
        normalStrength = 3.1;
        roughBase = 0.78;
        roughContrast = 0.22;
      } else if (textile === 'silk') {
        const sheenLine = Math.sin((x / 3) * Math.PI * 2) * 0.14;
        const drape = Math.sin((y / 32) * Math.PI * 2) * 0.1;
        h = 0.5 + sheenLine + drape;
        normalStrength = 1.0;
        roughBase = 0.28;
        roughContrast = 0.12;
      } else if (textile === 'knit') {
        const vStitch = Math.sin((x / 8) * Math.PI * 2) * Math.cos(((y + Math.abs((x % 8) - 4)) / 8) * Math.PI * 2);
        h = 0.5 + 0.4 * vStitch + (hash2D(x, y) - 0.5) * 0.1;
        normalStrength = 3.2;
        roughBase = 0.88;
        roughContrast = 0.15;
      } else {
        // Matte Leather pebble grain
        const cellX = Math.floor(x / 8);
        const cellY = Math.floor(y / 8);
        const cx = (cellX + 0.25 + hash2D(cellX, cellY) * 0.5) * 8;
        const cy = (cellY + 0.25 + hash2D(cellY + 7, cellX + 3) * 0.5) * 8;
        const dist = Math.hypot(x - cx, y - cy) / 5.5;
        h = Math.max(0, 1 - dist * dist) * 0.85 + hash2D(x, y) * 0.08;
        normalStrength = 2.8;
        roughBase = 0.52;
        roughContrast = 0.2;
      }
      heightField[y * size + x] = h;
    }
  }

  // Subtle fabric micro-contrast on color canvas
  if (textile === 'denim') {
    ctx.globalAlpha = 0.09;
    for (let y = 0; y < size; y += 2) {
      ctx.fillStyle = y % 4 === 0 ? '#ffffff' : '#000000';
      ctx.fillRect(0, y, size, 1);
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;

  const { normalMap, roughnessMap } = buildNormalAndRoughness(
    heightField,
    size,
    normalStrength,
    roughBase,
    roughContrast
  );

  const maps = { map, normalMap, roughnessMap };
  pbrCache.set(key, maps);
  return maps;
}

export function getSkinRoughnessMap(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  if (skinRoughnessCache) return skinRoughnessCache;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const pore = (hash2D(x, y) - 0.5) * 0.09;
      const val = Math.round((0.54 + pore) * 255);
      const p = (y * size + x) * 4;
      img.data[p] = val;
      img.data[p + 1] = val;
      img.data[p + 2] = val;
      img.data[p + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.needsUpdate = true;
  skinRoughnessCache = tex;
  return tex;
}
