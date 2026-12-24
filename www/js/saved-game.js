import { MAX_GUESSES } from './game.js';
import { isAllowedGuess, isAnswer } from './words.js';

// Reads a saved unfinished game: { answer, guesses }. Null if there isn't a usable one.
export function parseSavedGame(json) {
  let saved;
  try {
    saved = JSON.parse(json);
  } catch {}
  const { answer, guesses } = saved ?? {};
  const usable = isAnswer(answer) && Array.isArray(guesses) && guesses.length < MAX_GUESSES
    && guesses.every((guess) => isAllowedGuess(guess) && guess !== answer);
  return usable ? { answer, guesses } : null;
}
