import { splitWord } from './letters.js';

export const WORD_LENGTH = 5;
export const MAX_GUESSES = 6;

// Returns 'correct' | 'present' | 'absent' for each letter. A repeated letter is only
// marked as many times as it appears in the answer, with exact matches taking priority.
export function scoreGuess(guess, answer) {
  const result = guess.map((letter, i) => (letter === answer[i] ? 'correct' : 'absent'));
  const unmatched = answer.filter((letter, i) => letter !== guess[i]);
  guess.forEach((letter, i) => {
    const at = unmatched.indexOf(letter);
    if (result[i] === 'absent' && at !== -1) {
      result[i] = 'present';
      unmatched.splice(at, 1);
    }
  });
  return result;
}

// Positions of the answer that no guess has got right yet.
export function unsolvedPositions(answer, guesses) {
  return answer.map((_, i) => i).filter((i) => !guesses.some((guess) => guess[i] === answer[i]));
}

export class Game {
  constructor(answerWord) {
    this.answerWord = answerWord;
    this.answer = splitWord(answerWord);
    if (this.answer.length !== WORD_LENGTH) {
      throw new Error(`"${answerWord}" is not ${WORD_LENGTH} letters long`);
    }
    this.guessCount = 0;
    this.current = [];
    this.status = 'playing'; // 'playing' | 'won' | 'lost'
  }

  type(letter) {
    if (this.status !== 'playing' || this.current.length === WORD_LENGTH) return false;
    this.current.push(letter);
    return true;
  }

  erase() {
    this.current.pop();
  }

  // Scores the current row. Only call once it is full.
  submit() {
    const letters = this.current;
    const result = scoreGuess(letters, this.answer);
    this.guessCount += 1;
    this.current = [];
    if (result.every((r) => r === 'correct')) this.status = 'won';
    else if (this.guessCount === MAX_GUESSES) this.status = 'lost';
    return { letters, result };
  }
}
