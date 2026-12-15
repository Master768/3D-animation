import * as THREE from 'three';
import { getFontForScript } from './fontFallbacks.js';

/**
 * Generates a 2048x2048 PURE TEXT petal texture with ZERO overlapping text:
 * - Strictly spaced concentric curved rows (rowStep > fontSize) so every phrase is crystal clear
 * - Interior rows stop cleanly inside the top/left/right outline borders
 * - High density via crisp 28-34px typography without cross-hatching collisions
 */
export function createTypographicPetalTexture(
  phrases,
  {
    baseColor = '#8A1C4A',
    midColor = '#C92A6D',
    rimColor = '#FF85BC',
    seedOffset = 0,
  } = {}
) {
  const size = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, size, size);
  ctx.textBaseline = 'middle';

  const textGrad = ctx.createLinearGradient(0, size, 0, 0);
  textGrad.addColorStop(0, baseColor);
  textGrad.addColorStop(0.35, midColor);
  textGrad.addColorStop(0.75, '#E8438A');
  textGrad.addColorStop(1, rimColor);

  let idx = seedOffset * 23;
  const nextPhrase = () => phrases[idx++ % phrases.length];
  let placedCount = 0;

  // 1. High-density, zero-overlap concentric curved rows (30px font, 36px radial step)
  const pivotX = size * 0.5;
  const pivotY = size * 1.12;
  const rMin = 280;
  const rMax = 2190; // Stops cleanly below top outline
  const rowStep = 36;

  for (let r = rMin; r <= rMax; r += rowStep) {
    const tR = (r - rMin) / (rMax - rMin);
    const fontSize = Math.round(28 + (1 - Math.abs(tR - 0.5)) * 5); // 28..33px (< 36px step = 0 overlap)
    ctx.font = getFontForScript(fontSize);
    ctx.fillStyle = textGrad;

    const spanAngle = 0.82;
    let angle = -Math.PI * 0.5 - spanAngle + ((r % 72) * 0.0007);
    const endAngle = -Math.PI * 0.5 + spanAngle;

    while (angle < endAngle) {
      const phrase = nextPhrase();
      const w = ctx.measureText(phrase).width + 14;
      const dA = w / r;
      const midA = angle + dA * 0.5;

      const px = pivotX + Math.cos(midA) * r;
      const py = pivotY + Math.sin(midA) * r;

      // Stay strictly inside left/right/top outline margins (60px inset)
      if (px >= 64 && px <= size - 64 && py >= 64 && py <= size - 20) {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(midA + Math.PI * 0.5);
        ctx.globalAlpha = 0.78 + tR * 0.22;
        ctx.fillText(phrase, -w * 0.5, 0);
        ctx.restore();
        placedCount++;
      }
      angle += dA;
    }
  }

  // 2. Crisp non-overlapping typographic outline along top, left, and right borders
  ctx.save();
  ctx.font = getFontForScript(38);
  ctx.fillStyle = rimColor;
  ctx.globalAlpha = 1.0;

  // Top rim
  let xCursor = 60;
  while (xCursor < size - 60) {
    const phrase = nextPhrase();
    const w = ctx.measureText(phrase).width + 18;
    if (xCursor + w > size - 56) break;
    const yWave = 28 + Math.sin((xCursor / size) * Math.PI) * 8;
    ctx.fillText(phrase, xCursor, yWave);
    xCursor += w;
    placedCount++;
  }

  // Left & Right borders (running from base to top rim)
  for (const edgeX of [26, size - 26]) {
    let yCursor = size - 36;
    while (yCursor > 70) {
      const phrase = nextPhrase();
      const w = ctx.measureText(phrase).width + 18;
      if (yCursor - w < 56) break;
      ctx.save();
      ctx.translate(edgeX, yCursor);
      ctx.rotate(-Math.PI * 0.5);
      ctx.fillText(phrase, 0, 0);
      ctx.restore();
      yCursor -= w;
      placedCount++;
    }
  }
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 16;
  texture.needsUpdate = true;

  return { texture, placedCount };
}

/**
 * Generates a 2048x2048 PURE TEXT botanical leaf texture with ZERO overlap:
 * - Top half (+16 deg) and bottom half (-54 deg) clipped cleanly away from midrib & edges
 * - High density 28-32px glyphs with 36px line spacing
 */
export function createTypographicLeafTexture(
  phrases,
  color = '#7CB598',
  midribColor = '#B3DFC7',
  dimColor = '#4F8268'
) {
  const size = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, size, size);
  ctx.textBaseline = 'middle';

  let idx = 0;
  const nextPhrase = () => phrases[idx++ % phrases.length];
  let placedCount = 0;

  function fillHalf(isTop, angleRad) {
    ctx.save();
    ctx.beginPath();
    // Leave clean 54px margin around top/bottom edges and central midrib so rows never collide
    if (isTop) {
      ctx.rect(0, 56, size, size * 0.5 - 92);
    } else {
      ctx.rect(0, size * 0.5 + 36, size, size * 0.5 - 92);
    }
    ctx.clip();

    ctx.translate(size * 0.5, size * 0.5);
    ctx.rotate(angleRad);

    for (let y = -size; y < size; y += 36) {
      const fontSize = 27 + Math.floor(((Math.abs(y) / 36) % 3) * 2); // 27..31px (< 36px step)
      ctx.font = getFontForScript(fontSize);
      ctx.fillStyle = Math.abs(y) % 72 === 0 ? dimColor : color;

      let x = -size + ((Math.abs(y) * 13) % 120);
      while (x < size) {
        const phrase = nextPhrase();
        ctx.globalAlpha = 0.72 + ((x + size) / (2 * size)) * 0.28;
        ctx.fillText(phrase, x, y);
        x += ctx.measureText(phrase).width + 14;
        placedCount++;
      }
    }
    ctx.restore();
  }

  fillHalf(true, 0.28);   // +16 deg
  fillHalf(false, -0.95); // -54 deg

  const drawHorizontalRow = (yPos, fontSize, alpha, col) => {
    ctx.save();
    ctx.font = getFontForScript(fontSize);
    ctx.fillStyle = col;
    ctx.globalAlpha = alpha;
    let x = 18;
    while (x < size - 18) {
      const phrase = nextPhrase();
      const w = ctx.measureText(phrase).width + 16;
      if (x + w > size - 12) break;
      ctx.fillText(phrase, x, yPos);
      x += w;
      placedCount++;
    }
    ctx.restore();
  };

  drawHorizontalRow(size * 0.5, 42, 1.0, '#D1F5E0');
  drawHorizontalRow(26, 38, 1.0, '#D1F5E0');
  drawHorizontalRow(size - 26, 38, 1.0, '#D1F5E0');

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 16;
  texture.needsUpdate = true;

  return { texture, placedCount };
}

/**
 * Generates a 2048x512 PURE TEXT emerald-green typographic stem texture with zero row overlap.
 */
export function createTypographicStemTexture(phrases) {
  const w = 2048;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, w, h);
  ctx.textBaseline = 'middle';

  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, '#D1F5E0');
  grad.addColorStop(0.5, '#86EFAC');
  grad.addColorStop(1, '#6EE7B7');

  let idx = 0;
  const nextPhrase = () => phrases[idx++ % phrases.length];
  let placedCount = 0;

  // 16 rows in 512px -> 32px per row; 22-26px font guarantees zero vertical overlap
  const rows = 16;
  for (let r = 0; r < rows; r++) {
    const y = ((r + 0.5) / rows) * h;
    const isOutlineRow = r === 0 || r === rows - 1 || r === Math.floor(rows / 2);
    let x = -((r * 73) % 160);
    while (x < w + 40) {
      const phrase = nextPhrase();
      ctx.font = getFontForScript(isOutlineRow ? 26 : 22 + (r % 3) * 2);
      ctx.fillStyle = isOutlineRow ? '#D1F5E0' : grad;
      ctx.globalAlpha = isOutlineRow ? 1.0 : 0.88 + (r % 2) * 0.12;
      ctx.fillText(phrase, x, y);
      x += ctx.measureText(phrase).width + 14;
      placedCount++;
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 16;
  texture.needsUpdate = true;

  return { texture, placedCount };
}
