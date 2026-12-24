import { MAX_GUESSES, WORD_LENGTH } from './game.js';
import { isAllowedGuess, isAnswer } from './words.js';

// Reads a saved unfinished game: { answer, guesses, hint }, where hint is the position
// of the revealed letter or null. Null if there isn't a usable one.
export function parseSavedGame(json) {
  let saved;
  try {
    saved = JSON.parse(json);
  } catch {}
  const { answer, guesses, hint } = saved ?? {};
  const usable = isAnswer(answer) && Array.isArray(guesses) && guesses.length < MAX_GUESSES
    && guesses.every((guess) => isAllowedGuess(guess) && guess !== answer);
  if (!usable) return null;
  return { answer, guesses, hint: Number.isInteger(hint) && hint >= 0 && hint < WORD_LENGTH ? hint : null };
}
