import { getFontForScript } from './fontFallbacks.js';

/**
 * Measures rendered phrase dimensions in Canvas 2D and fits fontSize cleanly within cellW.
 * Returns exact pixel width and tight aspect ratio so packed rows have zero wasted margins.
 */
export function measurePhraseInCell(ctx, text, cellW, cellH, baseFontSize = 68) {
  let fontSize = baseFontSize;
  ctx.font = getFontForScript(fontSize);
  let width = ctx.measureText(text).width;

  const maxW = cellW * 0.88;
  if (width > maxW && width > 0) {
    fontSize = Math.max(24, Math.floor(fontSize * (maxW / width)));
    ctx.font = getFontForScript(fontSize);
    width = ctx.measureText(text).width;
  }

  // Tight box around the actual rendered phrase (with small glyph padding)
  const padX = Math.max(10, fontSize * 0.14);
  const tightW = Math.min(cellW, width + padX * 2);
  const tightH = Math.min(cellH, fontSize * 1.45);
  const aspect = tightW / tightH;

  return { fontSize, width, tightW, tightH, aspect };
}
