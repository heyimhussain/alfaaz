import { ANSWERS } from './answers.js';
import { EXTRA_GUESSES } from './guesses.js';

const ALLOWED = new Set([...ANSWERS, ...EXTRA_GUESSES]);

export function isAllowedGuess(word) {
  return ALLOWED.has(word);
}

export function isAnswer(word) {
  return ANSWERS.includes(word);
}

export function pickAnswer() {
  return ANSWERS[Math.floor(Math.random() * ANSWERS.length)];
}
