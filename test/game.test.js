import assert from 'node:assert/strict';
import test from 'node:test';
import { Game, scoreGuess, unsolvedPositions } from '../www/js/game.js';
import { splitWord, toLetter } from '../www/js/letters.js';
import { ANSWERS } from '../www/js/answers.js';
import { EXTRA_GUESSES } from '../www/js/guesses.js';
import { parseSavedGame } from '../www/js/saved-game.js';
import { parseStats, recordGame, summarize } from '../www/js/stats.js';
import { isAllowedGuess } from '../www/js/words.js';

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

test('every listed word is five game letters, spelled the way the game types it', () => {
  const words = [...ANSWERS, ...EXTRA_GUESSES];
  const bad = words.filter((w) => splitWord(w).length !== 5 || splitWord(w).join('') !== w);
  assert.deepEqual(bad, []);
  assert.deepEqual(words.filter((w, i) => words.indexOf(w) !== i), []);
});

test('accepts listed words as guesses and rejects the rest', () => {
  assert.ok(isAllowedGuess('الفاظ'));
  assert.ok(isAllowedGuess(EXTRA_GUESSES[0]));
  assert.ok(!isAllowedGuess('ببببب'));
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

test('tracks streaks, win rate and wins by number of tries', () => {
  let stats = parseStats(null);
  assert.deepEqual(summarize(stats), { played: 0, winRate: 0 });
  for (const [won, tries] of [[true, 3], [true, 1], [false, 6], [true, 6]]) stats = recordGame(stats, won, tries);
  assert.deepEqual(stats, { streak: 1, bestStreak: 2, losses: 1, wins: [1, 0, 1, 0, 0, 1] });
  assert.deepEqual(summarize(stats), { played: 4, winRate: 75 });
  assert.deepEqual(parseStats(JSON.stringify(stats)), stats);
});

test('ignores damaged saved stats', () => {
  for (const bad of ['{oops', 'null', '5', '{"wins":"x","streak":-1}', '{"wins":[1.5,null]}']) {
    assert.deepEqual(parseStats(bad), parseStats(null), bad);
  }
});

test('restores an unfinished game and ignores anything else', () => {
  const saved = { answer: 'الفاظ', guesses: ['زندگی', 'چھوٹی'], hint: 2 };
  assert.deepEqual(parseSavedGame(JSON.stringify(saved)), saved);
  for (const hint of [undefined, null, 5, -1, 'x']) assert.equal(parseSavedGame(JSON.stringify({ ...saved, hint })).hint, null);
  const bad = [
    null, 'null', '{oops', '{}',
    JSON.stringify({ answer: 'ببببب', guesses: [] }), // not an answer
    JSON.stringify({ answer: 'الفاظ', guesses: ['ببببب'] }), // not a word
    JSON.stringify({ answer: 'الفاظ', guesses: ['الفاظ'] }), // already won
    JSON.stringify({ answer: 'الفاظ', guesses: Array(6).fill('زندگی') }), // already lost
  ];
  for (const json of bad) assert.equal(parseSavedGame(json), null, json);
});

test('hints only offer letters that have not been placed yet', () => {
  const open = (...guesses) => unsolvedPositions(splitWord('الفاظ'), guesses.map(splitWord));
  assert.deepEqual(open(), [0, 1, 2, 3, 4]);
  assert.deepEqual(open('افواج'), [1, 2, 4]);
  assert.deepEqual(open('افواج', 'الفاظ'), []);
});
