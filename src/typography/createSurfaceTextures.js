import * as THREE from 'three';
import { getFontForScript } from './fontFallbacks.js';

/**
 * Generates a 2048x2048 PURE TEXT petal texture with ZERO overlapping text:
 * - Strictly non-overlapping concentric rows (fontSize 22-24px inside 28px row step)
 * - Interior rows clipped away from borders so they never collide with the crisp outline
 */
export function createTypographicPetalTexture(
  phrases,
  {
    baseColor = '#8A1C4A',
    midColor = '#C92A6D',
    rimColor = '#FF70B0',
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
  textGrad.addColorStop(0.75, '#E07294');
  textGrad.addColorStop(1, rimColor);

  let idx = seedOffset * 23;
  const nextPhrase = () => phrases[idx++ % phrases.length];
  let placedCount = 0;

  // 1. Interior concentric curved rows — clipped inside [62 .. size - 62] so zero border collision
  ctx.save();
  ctx.beginPath();
  ctx.rect(58, 56, size - 116, size - 76);
  ctx.clip();

  const pivotX = size * 0.5;
  const pivotY = size * 1.12;
  const rMin = 260;
  const rMax = 2200;
  const rowStep = 28; // Strictly larger than 22-24px fontSize -> zero row overlap

  for (let r = rMin; r <= rMax; r += rowStep) {
    const tR = (r - rMin) / (rMax - rMin);
    const fontSize = Math.round(22 + (1 - Math.abs(tR - 0.5)) * 2);
    ctx.font = getFontForScript(fontSize);
    ctx.fillStyle = textGrad;

    const spanAngle = 0.88;
    let angle = -Math.PI * 0.5 - spanAngle + ((r % 56) * 0.0007);
    const endAngle = -Math.PI * 0.5 + spanAngle;

    while (angle < endAngle) {
      const phrase = nextPhrase();
      const w = ctx.measureText(phrase).width + 16; // Clean horizontal gap between phrases
      const dA = w / r;
      const midA = angle + dA * 0.5;

      const px = pivotX + Math.cos(midA) * r;
      const py = pivotY + Math.sin(midA) * r;

      if (px >= 58 && px <= size - 58 && py >= 58 && py <= size - 20) {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(midA + Math.PI * 0.5);
        ctx.globalAlpha = 0.78 + tR * 0.22;
        ctx.fillText(phrase, -w * 0.5 + 8, 0);
        ctx.restore();
        placedCount++;
      }
      angle += dA;
    }
  }
  ctx.restore();

  // 2. Crisp non-overlapping typographic outline along top, left, and right petal borders
  ctx.save();
  ctx.font = getFontForScript(30);
  ctx.fillStyle = rimColor;
  ctx.globalAlpha = 1.0;

  let xCursor = 56;
  while (xCursor < size - 64) {
    const phrase = nextPhrase();
    const w = ctx.measureText(phrase).width + 18;
    if (xCursor + w > size - 52) break;
    const yWave = 26 + Math.sin((xCursor / size) * Math.PI) * 8;
    ctx.fillText(phrase, xCursor, yWave);
    xCursor += w;
    placedCount++;
  }

  for (const edgeX of [26, size - 26]) {
    let yCursor = size - 36;
    while (yCursor > 72) {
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
 * Generates a 2048x2048 PURE TEXT botanical leaf texture with ZERO overlapping text:
 * - Top half (+16 deg) and bottom half (-54 deg) clipped away from midrib & outer edges
 * - 30px row step with 22-24px glyphs for dense, crystal-clear readability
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
    if (isTop) {
      ctx.rect(0, 52, size, size * 0.5 - 86);
    } else {
      ctx.rect(0, size * 0.5 + 34, size, size * 0.5 - 86);
    }
    ctx.clip();

    ctx.translate(size * 0.5, size * 0.5);
    ctx.rotate(angleRad);

    for (let y = -size; y < size; y += 30) {
      const fontSize = 22 + ((Math.abs(y) / 30) % 2) * 2;
      ctx.font = getFontForScript(fontSize);
      ctx.fillStyle = Math.abs(y) % 60 === 0 ? dimColor : color;

      let x = -size + ((Math.abs(y) * 13) % 120);
      while (x < size) {
        const phrase = nextPhrase();
        ctx.globalAlpha = 0.72 + ((x + size) / (2 * size)) * 0.28;
        ctx.fillText(phrase, x, y);
        x += ctx.measureText(phrase).width + 16;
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
    let x = 16;
    while (x < size - 24) {
      const phrase = nextPhrase();
      const w = ctx.measureText(phrase).width + 18;
      if (x + w > size - 16) break;
      ctx.fillText(phrase, x, yPos);
      x += w;
      placedCount++;
    }
    ctx.restore();
  };

  drawHorizontalRow(size * 0.5, 32, 1.0, '#D1F5E0');
  drawHorizontalRow(26, 28, 1.0, '#D1F5E0');
  drawHorizontalRow(size - 26, 28, 1.0, '#D1F5E0');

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

  const rows = 16; // 32px per row, 20-24px glyphs -> zero vertical overlap
  for (let r = 0; r < rows; r++) {
    const y = ((r + 0.5) / rows) * h;
    const isOutlineRow = r === 0 || r === rows - 1 || r === Math.floor(rows / 2);
    let x = -((r * 73) % 160);
    while (x < w + 40) {
      const phrase = nextPhrase();
      ctx.font = getFontForScript(isOutlineRow ? 24 : 20 + (r % 2) * 2);
      ctx.fillStyle = isOutlineRow ? '#D1F5E0' : grad;
      ctx.globalAlpha = isOutlineRow ? 1.0 : 0.85 + (r % 2) * 0.15;
      ctx.fillText(phrase, x, y);
      x += ctx.measureText(phrase).width + 16;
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
