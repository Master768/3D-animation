import { createSeededRandom } from '../algorithms/seededRandom.js';

/**
 * Generates a balanced, deterministic assignment of all 117 languages
 * across `totalCount` instances using shuffled cycles so no petal is monolingual.
 */
export function createLanguageAssignment(totalCount, languageCount, seed = 20261215) {
  const rng = createSeededRandom(seed + 909);
  const indices = new Uint16Array(totalCount);

  const deck = new Uint16Array(languageCount);
  for (let i = 0; i < languageCount; i++) deck[i] = i;

  let cursor = 0;
  while (cursor < totalCount) {
    // Fisher-Yates shuffle each 117-language cycle
    for (let i = languageCount - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = deck[i];
      deck[i] = deck[j];
      deck[j] = tmp;
    }

    for (let i = 0; i < languageCount && cursor < totalCount; i++) {
      indices[cursor++] = deck[i];
    }
  }

  return indices;
}
