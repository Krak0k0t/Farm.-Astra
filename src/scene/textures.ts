import * as THREE from 'three';

export interface ProceduralTextureSet {
  grassColor: THREE.Texture;
  grassBump: THREE.CanvasTexture;
  soilColor: THREE.CanvasTexture;
  soilNormal: THREE.CanvasTexture;
  soilRoughness: THREE.CanvasTexture;
  woodColor: THREE.Texture;
  woodNormal: THREE.Texture;
  woodRoughness: THREE.CanvasTexture;
  stoneColor: THREE.Texture;
  stoneNormal: THREE.Texture;
  woolColor: THREE.CanvasTexture;
  woolNormal: THREE.CanvasTexture;
  metalScratchRoughness: THREE.CanvasTexture;
  porcelainNormal: THREE.CanvasTexture;
  eyeIrisColor: THREE.CanvasTexture;
  eyeIrisNormal: THREE.CanvasTexture;
  scleraVeinColor: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  denimColor: THREE.CanvasTexture;
  denimNormal: THREE.CanvasTexture;
  strawColor: THREE.CanvasTexture;
  strawNormal: THREE.CanvasTexture;
  leatherColor: THREE.CanvasTexture;
  leatherNormal: THREE.CanvasTexture;
  skinColor: THREE.CanvasTexture;
  skinNormal: THREE.CanvasTexture;
  heroIrisColor: THREE.CanvasTexture;
  heroIrisNormal: THREE.CanvasTexture;
  heroSkinRoughness: THREE.CanvasTexture;
  heroHairNormal: THREE.CanvasTexture;
  milaGinghamColor: THREE.CanvasTexture;
  featherNormal: THREE.CanvasTexture;
  beekeeperVeilAlpha: THREE.CanvasTexture;
  copperPatinaRoughness: THREE.CanvasTexture;
  knittedCableNormal: THREE.CanvasTexture;
  beehiveWickerNormal: THREE.CanvasTexture;
  warmSpillAlpha: THREE.CanvasTexture;
  frostRoughness: THREE.CanvasTexture;
}

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeat = 1,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Converts a grayscale height canvas into a true tangent-space RGB normal map texture
 * using direct integer indexing (zero closure allocation in inner loop).
 */
function heightCanvasToNormalTexture(
  heightCanvas: HTMLCanvasElement,
  strength = 2.4,
  repeat = 1,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d')!;
  const srcData = srcCtx.getImageData(0, 0, w, h).data;

  const [outCan, outCtx] = makeCanvas(w);
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;
  const scaleFactor = strength / 255;

  for (let y = 0; y < h; y++) {
    const yUp = ((y === 0 ? h - 1 : y - 1) * w) << 2;
    const yRow = (y * w) << 2;
    const yDown = ((y === h - 1 ? 0 : y + 1) * w) << 2;
    for (let x = 0; x < w; x++) {
      const xL = (x === 0 ? w - 1 : x - 1) << 2;
      const xC = x << 2;
      const xR = (x === w - 1 ? 0 : x + 1) << 2;

      const dx = (srcData[yRow + xL] - srcData[yRow + xR]) * scaleFactor;
      const dy = (srcData[yUp + xC] - srcData[yDown + xC]) * scaleFactor;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + 1);

      const idx = yRow + xC;
      dst[idx] = ((dx * invLen) * 0.5 + 0.5) * 255 + 0.5;
      dst[idx + 1] = ((dy * invLen) * 0.5 + 0.5) * 255 + 0.5;
      dst[idx + 2] = (invLen * 0.5 + 0.5) * 255 + 0.5;
      dst[idx + 3] = 255;
    }
  }

  outCtx.putImageData(outImg, 0, 0);
  return finalizeTexture(outCan, false, repeat, maxAnisotropy);
}

// Precomputed 256-entry grayscale CSS string LUT avoiding >10,000 template allocations during procedural canvas generation
const GRAY_PALETTE: string[] = Array.from({ length: 256 }, (_, v) => `rgb(${v},${v},${v})`);

// Deterministic pseudo-random helper so textures never flicker
function prng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createProceduralTextures(maxAnisotropy = 4): ProceduralTextureSet {
  const rand = prng(41201);
  const partial: Partial<ProceduralTextureSet> = {};
  buildTextureChunk0(partial, rand, maxAnisotropy);
  buildTextureChunk1(partial, rand, maxAnisotropy);
  buildTextureChunk2(partial, rand, maxAnisotropy);
  buildTextureChunk3(partial, rand, maxAnisotropy);
  return partial as ProceduralTextureSet;
}

function buildTextureChunk0(
  out: Partial<ProceduralTextureSet>,
  rand: () => number,
  maxAnisotropy: number
): void {

  // 1. Grass color + bump
  const [gCan, gCtx] = makeCanvas(256);
  gCtx.fillStyle = '#4e7442';
  gCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    gCtx.fillStyle = i % 3 === 0 ? '#5a834c' : i % 3 === 1 ? '#3f6134' : '#658f55';
    gCtx.fillRect(x, y, 2, 5);
  }

  const [gbCan, gbCtx] = makeCanvas(256);
  gbCtx.fillStyle = '#808080';
  gbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const v = 90 + Math.floor(rand() * 80);
    gbCtx.fillStyle = GRAY_PALETTE[v];
    gbCtx.fillRect(rand() * 256, rand() * 256, 3, 4);
  }

  // 2. Soil color, height -> normal, roughness (clods & moisture)
  const [sCan, sCtx] = makeCanvas(256);
  sCtx.fillStyle = '#53382c';
  sCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 22) {
    sCtx.fillStyle = 'rgba(32, 19, 14, 0.42)';
    sCtx.fillRect(0, y, 256, 8);
  }
  for (let i = 0; i < 1400; i++) {
    sCtx.fillStyle = i % 2 === 0 ? '#3f2920' : '#654638';
    sCtx.fillRect(rand() * 256, rand() * 256, 3, 3);
  }

  const [shCan, shCtx] = makeCanvas(256);
  shCtx.fillStyle = '#808080';
  shCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 22) {
    shCtx.fillStyle = '#404040';
    shCtx.fillRect(0, y, 256, 7);
    shCtx.fillStyle = '#b4b4b4';
    shCtx.fillRect(0, y + 8, 256, 5);
  }
  for (let i = 0; i < 1100; i++) {
    const v = 70 + Math.floor(rand() * 115);
    shCtx.fillStyle = GRAY_PALETTE[v];
    shCtx.fillRect(rand() * 256, rand() * 256, 3, 3);
  }

  const [srCan, srCtx] = makeCanvas(256);
  srCtx.fillStyle = '#d6d6d6';
  srCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 500; i++) {
    const v = 165 + Math.floor(rand() * 80);
    srCtx.fillStyle = GRAY_PALETTE[v];
    srCtx.fillRect(rand() * 256, rand() * 256, 4, 4);
  }

  // 3. Wood planks color, normal, and micro-scratch roughness
  const [wCan, wCtx] = makeCanvas(256);
  wCtx.fillStyle = '#9b704b';
  wCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    wCtx.fillStyle = '#5e4028';
    wCtx.fillRect(0, y, 256, 2);
    for (let g = 0; g < 22; g++) {
      wCtx.fillStyle = 'rgba(78, 50, 30, 0.28)';
      wCtx.fillRect(0, y + 3 + rand() * 25, 256, 1.5);
    }
  }
  // Micro-scratches across wood grain
  for (let s = 0; s < 48; s++) {
    wCtx.strokeStyle = 'rgba(215, 185, 145, 0.16)';
    wCtx.lineWidth = 1;
    wCtx.beginPath();
    const sx = rand() * 256;
    const sy = rand() * 256;
    wCtx.moveTo(sx, sy);
    wCtx.lineTo(sx + (rand() - 0.5) * 44, sy + (rand() - 0.5) * 14);
    wCtx.stroke();
  }

  const [whCan, whCtx] = makeCanvas(256);
  whCtx.fillStyle = '#929292';
  whCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    whCtx.fillStyle = '#252525';
    whCtx.fillRect(0, y, 256, 3);
    for (let g = 0; g < 20; g++) {
      const v = 115 + Math.floor(rand() * 55);
      whCtx.fillStyle = GRAY_PALETTE[v];
      whCtx.fillRect(0, y + 4 + rand() * 24, 256, 1.5);
    }
  }

  const [wrCan, wrCtx] = makeCanvas(256);
  wrCtx.fillStyle = '#c8c8c8';
  wrCtx.fillRect(0, 0, 256, 256);
  for (let s = 0; s < 90; s++) {
    const v = 90 + Math.floor(rand() * 140);
    wrCtx.strokeStyle = GRAY_PALETTE[v];
    wrCtx.beginPath();
    const sx = rand() * 256;
    const sy = rand() * 256;
    wrCtx.moveTo(sx, sy);
    wrCtx.lineTo(sx + (rand() - 0.5) * 52, sy + (rand() - 0.5) * 20);
    wrCtx.stroke();
  }

  // 4. Cobblestone path + normal
  const [stCan, stCtx] = makeCanvas(256);
  const [sthCan, sthCtx] = makeCanvas(256);
  stCtx.fillStyle = '#68625f';
  stCtx.fillRect(0, 0, 256, 256);
  sthCtx.fillStyle = '#383838';
  sthCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 64; i++) {
    const x = (i % 8) * 32 + ((Math.floor(i / 8) % 2) * 14);
    const y = Math.floor(i / 8) * 32;
    const shade = 118 + Math.floor(rand() * 38);
    stCtx.fillStyle = `rgb(${shade},${shade - 3},${shade - 8})`;
    stCtx.beginPath();
    stCtx.roundRect(x + 2, y + 2, 26, 26, 6);
    stCtx.fill();
    stCtx.strokeStyle = 'rgba(210, 204, 195, 0.24)';
    stCtx.lineWidth = 1.2;
    stCtx.stroke();

    sthCtx.fillStyle = '#c4c4c4';
    sthCtx.beginPath();
    sthCtx.roundRect(x + 3, y + 3, 24, 24, 5);
    sthCtx.fill();
    sthCtx.strokeStyle = '#ececec';
    sthCtx.lineWidth = 1.0;
    sthCtx.stroke();
  }
  // Subtle damp moss & mineral grain along stone mortar seams
  for (let m = 0; m < 180; m++) {
    stCtx.fillStyle = m % 3 === 0 ? 'rgba(84, 108, 72, 0.24)' : 'rgba(54, 48, 44, 0.22)';
    stCtx.fillRect(rand() * 256, rand() * 256, 3, 3);
  }

  out.grassColor = finalizeTexture(gCan, true, 18, maxAnisotropy);
  out.grassBump = finalizeTexture(gbCan, false, 18, maxAnisotropy);
  out.soilColor = finalizeTexture(sCan, true, 2, maxAnisotropy);
  out.soilNormal = heightCanvasToNormalTexture(shCan, 2.2, 2, maxAnisotropy);
  out.soilRoughness = finalizeTexture(srCan, false, 2, maxAnisotropy);
  out.woodColor = finalizeTexture(wCan, true, 2, maxAnisotropy);
  out.woodNormal = heightCanvasToNormalTexture(whCan, 2.5, 2, maxAnisotropy);
  out.woodRoughness = finalizeTexture(wrCan, false, 2, maxAnisotropy);
  out.stoneColor = finalizeTexture(stCan, true, 4, maxAnisotropy);
  out.stoneNormal = heightCanvasToNormalTexture(sthCan, 2.6, 4, maxAnisotropy);
}

function buildTextureChunk1(
  out: Partial<ProceduralTextureSet>,
  rand: () => number,
  maxAnisotropy: number
): void {

  // 5. Wool texture + knitted chevron normal
  const [woCan, woCtx] = makeCanvas(128);
  const [wohCan, wohCtx] = makeCanvas(128);
  woCtx.fillStyle = '#eabcc5';
  woCtx.fillRect(0, 0, 128, 128);
  wohCtx.fillStyle = '#707070';
  wohCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    for (let x = 0; x < 128; x += 8) {
      woCtx.strokeStyle = 'rgba(155, 88, 108, 0.4)';
      woCtx.lineWidth = 1.4;
      woCtx.beginPath();
      woCtx.moveTo(x, y + 5);
      woCtx.lineTo(x + 4, y + 1);
      woCtx.lineTo(x + 8, y + 5);
      woCtx.stroke();

      wohCtx.strokeStyle = '#dcdcdc';
      wohCtx.lineWidth = 2;
      wohCtx.beginPath();
      wohCtx.moveTo(x, y + 5);
      wohCtx.lineTo(x + 4, y + 1);
      wohCtx.lineTo(x + 8, y + 5);
      wohCtx.stroke();
    }
  }

  // 6. Brushed metal / leather micro-scratches roughness map
  const [msCan, msCtx] = makeCanvas(256);
  msCtx.fillStyle = '#606060';
  msCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 320; i++) {
    const v = 35 + Math.floor(rand() * 165);
    msCtx.strokeStyle = `rgba(${v},${v},${v},0.45)`;
    msCtx.lineWidth = 0.8 + rand() * 0.9;
    msCtx.beginPath();
    const x = rand() * 256;
    const y = rand() * 256;
    const ang = rand() * Math.PI * 2;
    const len = 8 + rand() * 34;
    msCtx.moveTo(x, y);
    msCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    msCtx.stroke();
  }

  // 7. Porcelain mask craze & hairline cracks height -> normal
  const [pcCan, pcCtx] = makeCanvas(256);
  pcCtx.fillStyle = '#b0b0b0';
  pcCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 34; i++) {
    pcCtx.strokeStyle = i < 8 ? '#5a5a5a' : '#969696';
    pcCtx.lineWidth = i < 8 ? 1.4 : 0.7;
    pcCtx.beginPath();
    let cx = rand() * 256;
    let cy = rand() * 256;
    pcCtx.moveTo(cx, cy);
    for (let seg = 0; seg < 4; seg++) {
      cx += (rand() - 0.5) * 42;
      cy += (rand() - 0.5) * 42;
      pcCtx.lineTo(cx, cy);
    }
    pcCtx.stroke();
  }

  // 8. Giant Eye Radial Fibrous Iris Color & Normal + Sclera Capillary Texture
  const [irCan, irCtx] = makeCanvas(256);
  const [irhCan, irhCtx] = makeCanvas(256);
  const gradIris = irCtx.createRadialGradient(128, 128, 18, 128, 128, 124);
  gradIris.addColorStop(0, '#3a141c');
  gradIris.addColorStop(0.35, '#8f303e');
  gradIris.addColorStop(0.78, '#b8564c');
  gradIris.addColorStop(1, '#3b1c22');
  irCtx.fillStyle = gradIris;
  irCtx.fillRect(0, 0, 256, 256);
  irhCtx.fillStyle = '#808080';
  irhCtx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 160; i++) {
    const a = (i / 160) * Math.PI * 2 + rand() * 0.03;
    const r0 = 24 + rand() * 14;
    const r1 = 105 + rand() * 18;
    irCtx.strokeStyle = i % 2 === 0 ? 'rgba(235, 165, 130, 0.34)' : 'rgba(42, 12, 20, 0.45)';
    irCtx.lineWidth = 1.2;
    irCtx.beginPath();
    irCtx.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0);
    irCtx.lineTo(128 + Math.cos(a) * r1, 128 + Math.sin(a) * r1);
    irCtx.stroke();

    const hv = 85 + Math.floor(rand() * 110);
    irhCtx.strokeStyle = GRAY_PALETTE[hv];
    irhCtx.lineWidth = 1.5;
    irhCtx.beginPath();
    irhCtx.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0);
    irhCtx.lineTo(128 + Math.cos(a) * r1, 128 + Math.sin(a) * r1);
    irhCtx.stroke();
  }

  const [scCan, scCtx] = makeCanvas(256);
  scCtx.fillStyle = '#efe5d6';
  scCtx.fillRect(0, 0, 256, 256);
  for (let v = 0; v < 28; v++) {
    scCtx.strokeStyle = 'rgba(155, 58, 68, 0.28)';
    scCtx.lineWidth = 1;
    let vx = rand() > 0.5 ? 0 : 256;
    let vy = rand() * 256;
    scCtx.beginPath();
    scCtx.moveTo(vx, vy);
    for (let s = 0; s < 5; s++) {
      vx += (vx < 128 ? 1 : -1) * (12 + rand() * 18);
      vy += (rand() - 0.5) * 26;
      scCtx.lineTo(vx, vy);
    }
    scCtx.stroke();
  }

  // 9. Soft radial contact shadow disc
  const [csCan, csCtx] = makeCanvas(128);
  const grad = csCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(12, 10, 22, 0.65)');
  grad.addColorStop(0.6, 'rgba(12, 10, 22, 0.28)');
  grad.addColorStop(1, 'rgba(12, 10, 22, 0.0)');
  csCtx.fillStyle = grad;
  csCtx.fillRect(0, 0, 128, 128);

  // 10. Indigo Denim Twill (diagonal weave + subtle seam fading)
  const [dnCan, dnCtx] = makeCanvas(256);
  const [dnhCan, dnhCtx] = makeCanvas(256);
  dnCtx.fillStyle = '#3f5777';
  dnCtx.fillRect(0, 0, 256, 256);
  dnhCtx.fillStyle = '#808080';
  dnhCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    for (let x = 0; x < 256; x += 3) {
      const diag = ((x + y) % 6) < 3;
      dnCtx.fillStyle = diag ? 'rgba(92, 124, 166, 0.34)' : 'rgba(28, 40, 58, 0.32)';
      dnCtx.fillRect(x, y, 2, 2);
      const hv = diag ? 155 : 102;
      dnhCtx.fillStyle = GRAY_PALETTE[hv];
      dnhCtx.fillRect(x, y, 2, 2);
    }
  }
  for (let s = 0; s < 32; s++) {
    dnCtx.fillStyle = 'rgba(210, 224, 242, 0.08)';
    dnCtx.fillRect(rand() * 256, rand() * 256, 18 + rand() * 30, 4);
  }

  // 11. Woven Straw Hat Braid (concentric & basket-weave fiber strips)
  const [stwCan, stwCtx] = makeCanvas(256);
  const [stwhCan, stwhCtx] = makeCanvas(256);
  stwCtx.fillStyle = '#c89b5a';
  stwCtx.fillRect(0, 0, 256, 256);
  stwhCtx.fillStyle = '#7a7a7a';
  stwhCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 10) {
    for (let x = 0; x < 256; x += 14) {
      const ox = (Math.floor(y / 10) % 2) * 7;
      const tone = 185 + Math.floor(rand() * 38);
      stwCtx.fillStyle = `rgb(${tone}, ${Math.floor(tone * 0.78)}, ${Math.floor(tone * 0.46)})`;
      stwCtx.fillRect((x + ox) % 256, y + 1, 11, 7);
      stwCtx.strokeStyle = 'rgba(92, 62, 28, 0.35)';
      stwCtx.strokeRect((x + ox) % 256, y + 1, 11, 7);

      stwhCtx.fillStyle = '#d4d4d4';
      stwhCtx.fillRect((x + ox) % 256, y + 1, 10, 6);
      stwhCtx.fillStyle = '#4a4a4a';
      stwhCtx.fillRect((x + ox) % 256, y + 8, 12, 2);
    }
  }

  out.woolColor = finalizeTexture(woCan, true, 3, maxAnisotropy);
  out.woolNormal = heightCanvasToNormalTexture(wohCan, 2.0, 3, maxAnisotropy);
  out.metalScratchRoughness = finalizeTexture(msCan, false, 1, maxAnisotropy);
  out.porcelainNormal = heightCanvasToNormalTexture(pcCan, 1.4, 1, maxAnisotropy);
  out.eyeIrisColor = finalizeTexture(irCan, true, 1, maxAnisotropy);
  out.eyeIrisNormal = heightCanvasToNormalTexture(irhCan, 2.4, 1, maxAnisotropy);
  out.scleraVeinColor = finalizeTexture(scCan, true, 1, maxAnisotropy);
  out.contactShadow = finalizeTexture(csCan, true, 1, 1);
  out.denimColor = finalizeTexture(dnCan, true, 2.5, maxAnisotropy);
  out.denimNormal = heightCanvasToNormalTexture(dnhCan, 1.95, 2.5, maxAnisotropy);
  out.strawColor = finalizeTexture(stwCan, true, 3.6, maxAnisotropy);
  out.strawNormal = heightCanvasToNormalTexture(stwhCan, 2.65, 3.6, maxAnisotropy);
}

function buildTextureChunk2(
  out: Partial<ProceduralTextureSet>,
  rand: () => number,
  maxAnisotropy: number
): void {

  // 12. Aged Saddle Leather (grain pores + subtle scuff creases + warm wear)
  const [lthCan, lthCtx] = makeCanvas(256);
  const [lthhCan, lthhCtx] = makeCanvas(256);
  lthCtx.fillStyle = '#472c20';
  lthCtx.fillRect(0, 0, 256, 256);
  lthhCtx.fillStyle = '#888888';
  lthhCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const px = rand() * 256;
    const py = rand() * 256;
    const r = 1 + rand() * 2.4;
    lthCtx.fillStyle = i % 2 === 0 ? 'rgba(92, 58, 40, 0.36)' : 'rgba(28, 16, 11, 0.32)';
    lthCtx.beginPath();
    lthCtx.arc(px, py, r, 0, Math.PI * 2);
    lthCtx.fill();

    const lv = 98 + Math.floor(rand() * 58);
    lthhCtx.fillStyle = GRAY_PALETTE[lv];
    lthhCtx.fillRect(px, py, 2.2, 2.2);
  }
  for (let sc = 0; sc < 42; sc++) {
    lthCtx.strokeStyle = 'rgba(130, 86, 58, 0.25)';
    lthCtx.lineWidth = 1.1;
    lthCtx.beginPath();
    const sx = rand() * 256;
    const sy = rand() * 256;
    lthCtx.moveTo(sx, sy);
    lthCtx.lineTo(sx + (rand() - 0.5) * 40, sy + (rand() - 0.5) * 24);
    lthCtx.stroke();

    lthhCtx.strokeStyle = '#525252';
    lthhCtx.beginPath();
    lthhCtx.moveTo(sx, sy);
    lthhCtx.lineTo(sx + (rand() - 0.5) * 40, sy + (rand() - 0.5) * 24);
    lthhCtx.stroke();
  }

  // 13. Realistic Warm Skin (subtle pores, freckles, warm rosy undertone)
  const [skCan, skCtx] = makeCanvas(256);
  const [skhCan, skhCtx] = makeCanvas(256);
  const skGrad = skCtx.createRadialGradient(128, 128, 22, 128, 128, 140);
  skGrad.addColorStop(0, '#f3ceba');
  skGrad.addColorStop(0.65, '#eec3aa');
  skGrad.addColorStop(1, '#e4b397');
  skCtx.fillStyle = skGrad;
  skCtx.fillRect(0, 0, 256, 256);
  skhCtx.fillStyle = '#828282';
  skhCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1050; i++) {
    const sx = rand() * 256;
    const sy = rand() * 256;
    skCtx.fillStyle =
      i % 8 === 0
        ? 'rgba(196, 126, 98, 0.26)'
        : i % 3 === 0
          ? 'rgba(224, 156, 128, 0.2)'
          : 'rgba(250, 222, 204, 0.24)';
    skCtx.fillRect(sx, sy, 2, 2);
    const sv = 114 + Math.floor(rand() * 28);
    skhCtx.fillStyle = GRAY_PALETTE[sv];
    skhCtx.fillRect(sx, sy, 2, 2);
  }

  // 14. Hero Hazel-Amber Eye Iris Color & Fibrous Normal (warm expressive realism + collarette & limbal ring)
  const [hirCan, hirCtx] = makeCanvas(256);
  const [hirhCan, hirhCtx] = makeCanvas(256);
  const gradHeroIris = hirCtx.createRadialGradient(128, 128, 14, 128, 128, 124);
  gradHeroIris.addColorStop(0, '#24150c');
  gradHeroIris.addColorStop(0.24, '#a66d2d');
  gradHeroIris.addColorStop(0.42, '#7d5b2e');
  gradHeroIris.addColorStop(0.72, '#53452a');
  gradHeroIris.addColorStop(0.91, '#261e16');
  gradHeroIris.addColorStop(1, '#120e0c');
  hirCtx.fillStyle = gradHeroIris;
  hirCtx.fillRect(0, 0, 256, 256);
  hirhCtx.fillStyle = '#808080';
  hirhCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 200; i++) {
    const a = (i / 200) * Math.PI * 2 + rand() * 0.04;
    const r0 = 18 + rand() * 14;
    const r1 = 104 + rand() * 18;
    hirCtx.strokeStyle =
      i % 3 === 0 ? 'rgba(238, 194, 112, 0.44)' : i % 5 === 0 ? 'rgba(32, 20, 12, 0.45)' : 'rgba(64, 48, 28, 0.36)';
    hirCtx.lineWidth = 1.25;
    hirCtx.beginPath();
    hirCtx.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0);
    hirCtx.lineTo(128 + Math.cos(a) * r1, 128 + Math.sin(a) * r1);
    hirCtx.stroke();

    const hv = 88 + Math.floor(rand() * 112);
    hirhCtx.strokeStyle = GRAY_PALETTE[hv];
    hirhCtx.lineWidth = 1.4;
    hirhCtx.beginPath();
    hirhCtx.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0);
    hirhCtx.lineTo(128 + Math.cos(a) * r1, 128 + Math.sin(a) * r1);
    hirhCtx.stroke();
  }
  // Golden collarette ring around pupil for life-like iris catchlight depth
  hirCtx.strokeStyle = 'rgba(242, 198, 122, 0.35)';
  hirCtx.lineWidth = 2.2;
  hirCtx.beginPath();
  hirCtx.arc(128, 128, 42, 0, Math.PI * 2);
  hirCtx.stroke();

  // 15. Hero Skin Micro-Pore Roughness (soft satin forehead/bridge vs velvety matte cheeks)
  const [hsrCan, hsrCtx] = makeCanvas(256);
  hsrCtx.fillStyle = '#9a9a9a';
  hsrCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1200; i++) {
    const px = rand() * 256;
    const py = rand() * 256;
    const rv = 122 + Math.floor(rand() * 68);
    hsrCtx.fillStyle = GRAY_PALETTE[rv];
    hsrCtx.fillRect(px, py, 2, 2);
  }
  const sheenBand = hsrCtx.createRadialGradient(128, 118, 12, 128, 128, 108);
  sheenBand.addColorStop(0, 'rgba(105, 105, 105, 0.35)');
  sheenBand.addColorStop(1, 'rgba(185, 185, 185, 0.2)');
  hsrCtx.fillStyle = sheenBand;
  hsrCtx.fillRect(0, 0, 256, 256);

  // 16. Hero Hair Combed Strand Height -> Normal Map (fine silk strand relief)
  const [hhnCan, hhnCtx] = makeCanvas(256);
  hhnCtx.fillStyle = '#7e7e7e';
  hhnCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 3) {
    const shade = 92 + Math.floor(rand() * 98);
    hhnCtx.strokeStyle = GRAY_PALETTE[shade];
    hhnCtx.lineWidth = 1.3;
    hhnCtx.beginPath();
    hhnCtx.moveTo(x, 0);
    hhnCtx.quadraticCurveTo(x + (rand() - 0.5) * 6, 128, x + (rand() - 0.5) * 4, 256);
    hhnCtx.stroke();
  }

  // 17. Mila Dusty-Rose & Cream Woven Gingham Fabric (crisp linen weave + cross-checked threads)
  const [mgCan, mgCtx] = makeCanvas(256);
  mgCtx.fillStyle = '#f3e4e7';
  mgCtx.fillRect(0, 0, 256, 256);
  const checkSize = 32;
  for (let y = 0; y < 256; y += checkSize) {
    mgCtx.fillStyle = 'rgba(208, 134, 155, 0.36)';
    mgCtx.fillRect(0, y, 256, checkSize / 2);
  }
  for (let x = 0; x < 256; x += checkSize) {
    mgCtx.fillStyle = 'rgba(196, 118, 142, 0.36)';
    mgCtx.fillRect(x, 0, checkSize / 2, 256);
  }
  for (let i = 0; i < 640; i++) {
    mgCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(120,64,82,0.08)';
    mgCtx.fillRect(rand() * 256, rand() * 256, 3, 1);
  }

  out.leatherColor = finalizeTexture(lthCan, true, 1.8, maxAnisotropy);
  out.leatherNormal = heightCanvasToNormalTexture(lthhCan, 2.35, 1.8, maxAnisotropy);
  out.skinColor = finalizeTexture(skCan, true, 1, maxAnisotropy);
  out.skinNormal = heightCanvasToNormalTexture(skhCan, 0.95, 1, maxAnisotropy);
  out.heroIrisColor = finalizeTexture(hirCan, true, 1, maxAnisotropy);
  out.heroIrisNormal = heightCanvasToNormalTexture(hirhCan, 2.2, 1, maxAnisotropy);
  out.heroSkinRoughness = finalizeTexture(hsrCan, false, 1, maxAnisotropy);
  out.heroHairNormal = heightCanvasToNormalTexture(hhnCan, 1.8, 2, maxAnisotropy);
  out.milaGinghamColor = finalizeTexture(mgCan, true, 2.6, maxAnisotropy);
}

function buildTextureChunk3(
  out: Partial<ProceduralTextureSet>,
  rand: () => number,
  maxAnisotropy: number
): void {

  // 18. Chicken Overlapping Plumage / Feather Rachis Height -> Normal Map
  const [fhCan, fhCtx] = makeCanvas(256);
  fhCtx.fillStyle = '#787878';
  fhCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 16; row++) {
    const oy = row * 16;
    const oxOffset = (row % 2) * 14;
    for (let col = -1; col < 10; col++) {
      const cx = col * 28 + oxOffset;
      const tone = 135 + Math.floor(rand() * 48);
      fhCtx.fillStyle = GRAY_PALETTE[tone];
      fhCtx.beginPath();
      fhCtx.ellipse(cx + 14, oy + 10, 13, 10, 0, 0, Math.PI * 2);
      fhCtx.fill();
      // Central feather shaft (rachis)
      fhCtx.strokeStyle = '#ececec';
      fhCtx.lineWidth = 1.6;
      fhCtx.beginPath();
      fhCtx.moveTo(cx + 14, oy + 2);
      fhCtx.lineTo(cx + 14, oy + 18);
      fhCtx.stroke();
      // Shadow overlap rim
      fhCtx.strokeStyle = '#484848';
      fhCtx.lineWidth = 1.2;
      fhCtx.beginPath();
      fhCtx.arc(cx + 14, oy + 10, 12, 0.15 * Math.PI, 0.85 * Math.PI);
      fhCtx.stroke();
    }
  }

  // 19. Hexagonal Woven Beekeeper Veil Netting (alpha map for crisp gauze weave)
  const [bvCan, bvCtx] = makeCanvas(128);
  bvCtx.fillStyle = '#484848';
  bvCtx.fillRect(0, 0, 128, 128);
  bvCtx.strokeStyle = '#ececec';
  bvCtx.lineWidth = 2.0;
  const hexR = 8;
  for (let row = 0; row < 14; row++) {
    for (let col = 0; col < 14; col++) {
      const hx = col * 14 + ((row % 2) * 7);
      const hy = row * 12;
      bvCtx.beginPath();
      for (let k = 0; k < 6; k++) {
        const ang = (k / 6) * Math.PI * 2 + Math.PI / 6;
        const px = hx + Math.cos(ang) * hexR;
        const py = hy + Math.sin(ang) * hexR;
        if (k === 0) bvCtx.moveTo(px, py);
        else bvCtx.lineTo(px, py);
      }
      bvCtx.closePath();
      bvCtx.stroke();
    }
  }

  // 20. Hammered Copper Patina Roughness Map (fine hand-peened dimples + verdigris micro-wear)
  const [cpCan, cpCtx] = makeCanvas(256);
  cpCtx.fillStyle = '#5c5c5c';
  cpCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const cx = rand() * 256;
    const cy = rand() * 256;
    const r = 2.2 + rand() * 4.8;
    const shade = 52 + Math.floor(rand() * 110);
    cpCtx.fillStyle = `rgba(${shade},${shade},${shade},0.42)`;
    cpCtx.beginPath();
    cpCtx.arc(cx, cy, r, 0, Math.PI * 2);
    cpCtx.fill();
  }
  for (let p = 0; p < 180; p++) {
    cpCtx.fillStyle = 'rgba(205, 205, 205, 0.35)';
    cpCtx.fillRect(rand() * 256, rand() * 256, 3 + rand() * 5, 2 + rand() * 4);
  }

  // 21. Sculpted Aran Cable-Knit Height -> Normal Map (chunky twisted wool braids)
  const [kcCan, kcCtx] = makeCanvas(256);
  kcCtx.fillStyle = '#686868';
  kcCtx.fillRect(0, 0, 256, 256);
  for (let col = 0; col < 8; col++) {
    const cx = col * 32 + 16;
    const isCable = col % 2 === 0;
    for (let y = 0; y < 256; y += 8) {
      if (isCable) {
        const twist = Math.sin((y / 256) * Math.PI * 8) * 5.5;
        kcCtx.fillStyle = '#d4d4d4';
        kcCtx.beginPath();
        kcCtx.ellipse(cx + twist, y + 4, 6.5, 4.5, twist * 0.06, 0, Math.PI * 2);
        kcCtx.fill();
        kcCtx.fillStyle = '#9e9e9e';
        kcCtx.beginPath();
        kcCtx.ellipse(cx - twist * 0.7, y + 4, 4.8, 3.8, -twist * 0.05, 0, Math.PI * 2);
        kcCtx.fill();
      } else {
        kcCtx.strokeStyle = '#bcbcbc';
        kcCtx.lineWidth = 2.0;
        kcCtx.beginPath();
        kcCtx.moveTo(cx - 8, y + 6);
        kcCtx.lineTo(cx, y + 1);
        kcCtx.lineTo(cx + 8, y + 6);
        kcCtx.stroke();
      }
    }
  }

  // 22. Coiled Straw Beehive Skep Height -> Normal Map
  const [bwCan, bwCtx] = makeCanvas(256);
  bwCtx.fillStyle = '#505050';
  bwCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    const bandGrad = bwCtx.createLinearGradient(0, y, 0, y + 15);
    bandGrad.addColorStop(0, '#3a3a3a');
    bandGrad.addColorStop(0.5, '#dcdcdc');
    bandGrad.addColorStop(1, '#363636');
    bwCtx.fillStyle = bandGrad;
    bwCtx.fillRect(0, y, 256, 15);
    for (let x = 0; x < 256; x += 12) {
      bwCtx.strokeStyle = 'rgba(40,40,40,0.45)';
      bwCtx.lineWidth = 1.6;
      bwCtx.beginPath();
      bwCtx.moveTo(x + (rand() - 0.5) * 2, y + 1);
      bwCtx.lineTo(x + 4, y + 14);
      bwCtx.stroke();
    }
  }

  // 23. Warm Ground Light-Pool Soft Radial Alpha Map
  const [wsCan, wsCtx] = makeCanvas(128);
  const wsGrad = wsCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
  wsGrad.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
  wsGrad.addColorStop(0.45, 'rgba(255, 240, 210, 0.36)');
  wsGrad.addColorStop(1, 'rgba(255, 220, 175, 0.0)');
  wsCtx.fillStyle = wsGrad;
  wsCtx.fillRect(0, 0, 128, 128);

  // 24. Winter Frost Crystal & Fracture Roughness Map
  const [frCan, frCtx] = makeCanvas(256);
  frCtx.fillStyle = '#484848';
  frCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 950; i++) {
    const shade = 75 + Math.floor(rand() * 145);
    frCtx.fillStyle = GRAY_PALETTE[shade];
    frCtx.fillRect(rand() * 256, rand() * 256, 2 + rand() * 4, 2 + rand() * 4);
  }
  frCtx.strokeStyle = 'rgba(235, 235, 235, 0.55)';
  frCtx.lineWidth = 1.15;
  for (let c = 0; c < 36; c++) {
    const cx = rand() * 256;
    const cy = rand() * 256;
    const a = rand() * Math.PI * 2;
    const len = 10 + rand() * 26;
    frCtx.beginPath();
    frCtx.moveTo(cx, cy);
    frCtx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
    frCtx.stroke();
  }

  out.featherNormal = heightCanvasToNormalTexture(fhCan, 2.15, 2.2, maxAnisotropy);
  out.beekeeperVeilAlpha = finalizeTexture(bvCan, false, 4.5, maxAnisotropy);
  out.copperPatinaRoughness = finalizeTexture(cpCan, false, 2, maxAnisotropy);
  out.knittedCableNormal = heightCanvasToNormalTexture(kcCan, 2.4, 3, maxAnisotropy);
  out.beehiveWickerNormal = heightCanvasToNormalTexture(bwCan, 2.55, 2.5, maxAnisotropy);
  out.warmSpillAlpha = finalizeTexture(wsCan, true, 1, 1);
  out.frostRoughness = finalizeTexture(frCan, false, 2.2, maxAnisotropy);
}
