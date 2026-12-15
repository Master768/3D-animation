import * as THREE from 'three';
import { getFontForScript } from './fontFallbacks.js';
import { measurePhraseInCell } from './measureText.js';

/**
 * Generates a 4096x4096 transparent CanvasTexture atlas containing all 117 languages.
 * Stores tight UV bounds around each phrase's actual glyph width so curved-row
 * typography packing has zero blank margins or artificial gaps.
 */
export function generateTextAtlas(languages, atlasConfig) {
  const { size = 4096, cols = 9, rows = 13, fontSize = 68 } = atlasConfig;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, size, size);

  const cellW = size / cols;
  const cellH = size / rows;
  const entries = new Array(languages.length);

  for (let i = 0; i < languages.length; i++) {
    const lang = languages[i];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const cellX = col * cellW;
    const cellY = row * cellH;

    const measured = measurePhraseInCell(ctx, lang.text, cellW, cellH, fontSize);
    ctx.font = getFontForScript(measured.fontSize);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';

    const cx = cellX + cellW * 0.5;
    const cy = cellY + cellH * 0.5;
    // Slight stroke reinforcement prevents thin serif strokes from vanishing under mipmapping
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = Math.max(1.5, measured.fontSize * 0.04);
    ctx.lineJoin = 'round';
    ctx.strokeText(lang.text, cx, cy);
    ctx.fillText(lang.text, cx, cy);

    // Tight UV sub-rect centered on the rendered phrase
    const tightX = cx - measured.tightW * 0.5;
    const tightY = cy - measured.tightH * 0.5;

    entries[i] = {
      id: lang.id,
      language: lang.language,
      text: lang.text,
      uvRect: [
        tightX / size,
        1 - (tightY + measured.tightH) / size,
        measured.tightW / size,
        measured.tightH / size,
      ],
      aspect: measured.aspect,
    };
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;

  return { texture, entries };
}
