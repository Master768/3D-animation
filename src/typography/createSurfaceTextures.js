import * as THREE from 'three';
import { getFontForScript } from './fontFallbacks.js';

/**
 * Generates a 2048x2048 PURE TEXT petal texture (zero background wash/fill):
 * - Every pixel is either a rendered glyph or 100% transparent
 * - Dense concentric curved rows + radial vein rows + bright rim text
 */
export function createTypographicPetalTexture(
  phrases,
  {
    baseColor = '#9d174d',
    midColor = '#ec4899',
    rimColor = '#fbcfe8',
    seedOffset = 0,
  } = {}
) {
  const size = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // 100% transparent background — NO wash or fillRect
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

  // 1. Dense concentric curved rows (26px spacing, crisp 34-44px glyphs)
  const pivotX = size * 0.5;
  const pivotY = size * 1.12;
  const rMin = 260;
  const rMax = 2250;

  for (let r = rMin; r <= rMax; r += 26) {
    const tR = (r - rMin) / (rMax - rMin);
    const fontSize = Math.round(34 + (1 - Math.abs(tR - 0.5)) * 10);
    ctx.font = getFontForScript(fontSize);
    ctx.fillStyle = textGrad;

    const spanAngle = 0.9;
    let angle = -Math.PI * 0.5 - spanAngle + ((r % 52) * 0.0008);
    const endAngle = -Math.PI * 0.5 + spanAngle;

    while (angle < endAngle) {
      const phrase = nextPhrase();
      const w = ctx.measureText(phrase).width + 12;
      const dA = w / r;
      const midA = angle + dA * 0.5;

      const px = pivotX + Math.cos(midA) * r;
      const py = pivotY + Math.sin(midA) * r;

      if (px >= -80 && px <= size + 80 && py >= 24 && py <= size) {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(midA + Math.PI * 0.5);
        ctx.globalAlpha = 0.7 + tR * 0.28;
        ctx.fillText(phrase, -w * 0.5, 0);
        ctx.restore();
        placedCount++;
      }
      angle += dA;
    }
  }

  // 2. Radial vein-text lines inside the petal
  const veinAngles = [-0.45, -0.22, 0.0, 0.22, 0.45];
  for (const va of veinAngles) {
    ctx.save();
    ctx.font = getFontForScript(36);
    ctx.fillStyle = rimColor;
    ctx.globalAlpha = 0.78;
    let r = 340;
    while (r < 2180) {
      const phrase = nextPhrase();
      const w = ctx.measureText(phrase).width + 16;
      const px = pivotX + Math.sin(va) * r;
      const py = pivotY - Math.cos(va) * r;
      if (px >= 40 && px <= size - 40 && py >= 40 && py <= size - 40) {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(va - Math.PI * 0.5);
        ctx.fillText(phrase, -w * 0.5, 0);
        ctx.restore();
        placedCount++;
      }
      r += w;
    }
    ctx.restore();
  }

  // 3. Bright crisp typographic outline along top, left, and right petal borders
  ctx.save();
  ctx.font = getFontForScript(46);
  ctx.fillStyle = rimColor;
  ctx.globalAlpha = 1.0;

  // Top rim
  let xCursor = 16;
  while (xCursor < size - 24) {
    const phrase = nextPhrase();
    const w = ctx.measureText(phrase).width + 18;
    const yWave = 30 + Math.sin((xCursor / size) * Math.PI) * 10;
    ctx.fillText(phrase, xCursor, yWave);
    xCursor += w;
    placedCount++;
  }

  // Left & Right borders (running from base to tip)
  for (const edgeX of [28, size - 28]) {
    let yCursor = size - 40;
    while (yCursor > 60) {
      const phrase = nextPhrase();
      const w = ctx.measureText(phrase).width + 18;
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
 * Generates a 2048x2048 PURE TEXT botanical leaf texture (zero background wash/fill).
 * Top half angled (+16 deg), bottom half angled (-54 deg), plus crisp midrib & margins.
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

  // 100% transparent background — NO wash or fillRect
  ctx.clearRect(0, 0, size, size);
  ctx.textBaseline = 'middle';

  let idx = 0;
  const nextPhrase = () => phrases[idx++ % phrases.length];
  let placedCount = 0;

  function fillHalf(isTop, angleRad) {
    ctx.save();
    ctx.beginPath();
    if (isTop) {
      ctx.rect(0, 0, size, size * 0.5);
    } else {
      ctx.rect(0, size * 0.5, size, size * 0.5);
    }
    ctx.clip();

    ctx.translate(size * 0.5, size * 0.5);
    ctx.rotate(angleRad);

    for (let y = -size; y < size; y += 34) {
      const fontSize = 34 + Math.floor(((Math.abs(y) / 34) % 3) * 4);
      ctx.font = getFontForScript(fontSize);
      ctx.fillStyle = Math.abs(y) % 68 === 0 ? dimColor : color;

      let x = -size + ((Math.abs(y) * 13) % 120);
      while (x < size) {
        const phrase = nextPhrase();
        ctx.globalAlpha = 0.62 + ((x + size) / (2 * size)) * 0.36;
        ctx.fillText(phrase, x, y);
        x += ctx.measureText(phrase).width + 12;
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
    while (x < size - 16) {
      const phrase = nextPhrase();
      ctx.fillText(phrase, x, yPos);
      x += ctx.measureText(phrase).width + 16;
      placedCount++;
    }
    ctx.restore();
  };

  drawHorizontalRow(size * 0.5, 50, 1.0, '#D1F5E0');
  drawHorizontalRow(28, 46, 1.0, '#D1F5E0');
  drawHorizontalRow(size - 28, 46, 1.0, '#D1F5E0');

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 16;
  texture.needsUpdate = true;

  return { texture, placedCount };
}

/**
 * Generates a 2048x512 PURE TEXT emerald-green typographic stem texture.
 * TubeGeometry maps uv.x along the stem length and uv.y around the circumference,
 * so continuous horizontal rows along X fill the entire stem from top to bottom.
 */
export function createTypographicStemTexture(phrases) {
  const w = 2048;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // 100% transparent background — NO wash or fillRect
  ctx.clearRect(0, 0, w, h);
  ctx.textBaseline = 'middle';

  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, '#D1F5E0');
  grad.addColorStop(0.5, '#86EFAC');
  grad.addColorStop(1, '#6EE7B7');

  let idx = 0;
  const nextPhrase = () => phrases[idx++ % phrases.length];
  let placedCount = 0;

  const rows = 20;
  for (let r = 0; r < rows; r++) {
    const y = ((r + 0.5) / rows) * h;
    const isOutlineRow = r === 0 || r === rows - 1 || r === Math.floor(rows / 2);
    let x = -((r * 73) % 160);
    while (x < w + 40) {
      const phrase = nextPhrase();
      ctx.font = getFontForScript(isOutlineRow ? 28 : 24 + (r % 3) * 3);
      ctx.fillStyle = isOutlineRow ? '#D1F5E0' : grad;
      ctx.globalAlpha = isOutlineRow ? 1.0 : 0.85 + (r % 2) * 0.15;
      ctx.fillText(phrase, x, y);
      x += ctx.measureText(phrase).width + 10;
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
