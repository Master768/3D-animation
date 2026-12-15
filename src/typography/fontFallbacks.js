/**
 * Comprehensive Unicode font fallback stack supporting Latin, CJK, Hangul,
 * Indic scripts (Devanagari, Bengali, Tamil, Telugu, Kannada, Malayalam, etc.),
 * Arabic, Hebrew, Cyrillic, Georgian, Armenian, Ethiopic, Thai, Khmer, Burmese, Cherokee.
 */
export const UNICODE_FONT_STACK = [
  '"Noto Serif"',
  '"Noto Sans"',
  '"Segoe UI"',
  '"PingFang SC"',
  '"Hiragino Sans"',
  '"Microsoft YaHei"',
  '"Malgun Gothic"',
  '"Noto Sans Devanagari"',
  '"Nirmala UI"',
  '"Noto Sans Bengali"',
  '"Noto Sans Tamil"',
  '"Noto Sans Arabic"',
  '"Arial Unicode MS"',
  'Georgia',
  'serif',
].join(', ');

export function getFontForScript(fontSize = 64) {
  return `700 ${fontSize}px ${UNICODE_FONT_STACK}`;
}
