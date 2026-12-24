import assert from 'node:assert/strict';
import test from 'node:test';
import { Game, scoreGuess } from '../js/game.js';
import { splitWord, toLetter } from '../js/letters.js';
import { ANSWERS } from '../js/words.js';

const score = (guess, answer = 'الفاظ') =>
  scoreGuess(splitWord(guess), splitWord(answer)).map((r) => r[0]).join('');

test('scores guesses, including repeated letters', () => {
  assert.equal(score('الفاظ'), 'ccccc');
  assert.equal(score('ببببب'), 'aaaaa');
  assert.equal(score('لابظف'), 'ppapp');
  assert.equal(score('ااااا'), 'caaca'); // only two alifs in the answer
  assert.equal(score('باباا'), 'apaca'); // exact match first, then one leftover
});

test('normalizes typed characters', () => {
  assert.equal(toLetter('ي'), 'ی');
  assert.equal(toLetter('ك'), 'ک');
  assert.equal(toLetter('a'), 'ا');
  assert.equal(toLetter('T'), 'ٹ');
  assert.equal(toLetter('Q'), 'ق'); // no shifted letter, falls back to q
  assert.equal(toLetter('5'), null);
  assert.deepEqual(splitWord('ا\u0653م'), ['آ', 'م']); // decomposed alif madda
});

test('every answer is five letters', () => {
  for (const word of ANSWERS) assert.doesNotThrow(() => new Game(word), word);
});

test('ends in a win or after six guesses', () => {
  const play = (game, word) => { splitWord(word).forEach((l) => game.type(l)); game.submit(); };
  const won = new Game('الفاظ');
  play(won, 'الفاظ');
  assert.equal(won.status, 'won');
  const lost = new Game('الفاظ');
  for (let i = 0; i < 6; i++) play(lost, 'ببببب');
  assert.equal(lost.status, 'lost');
});
