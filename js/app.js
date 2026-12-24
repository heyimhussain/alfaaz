import { Game, MAX_GUESSES, WORD_LENGTH } from './game.js';
import { KEY_ROWS, toLetter } from './letters.js';
import { isAllowedGuess, pickAnswer } from './words.js';

const $ = (id) => document.getElementById(id);
const board = $('board');
const keyboard = $('keyboard');
const preview = $('preview');
const message = $('message');
const again = $('again');
const help = $('help');

const STATE_LABELS = {
  correct: 'درست جگہ پر',
  present: 'لفظ میں ہے، جگہ غلط ہے',
  absent: 'لفظ میں نہیں ہے',
};
const STATE_RANK = { absent: 1, present: 2, correct: 3 };
const urduNumber = (n) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

let game;
let busy = false; // true while a row is being revealed
let keys = new Map();

function el(tag, className, text = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function animate(node, frames, options) {
  if (reducedMotion.matches) return Promise.resolve();
  return node.animate(frames, options).finished;
}

function buildKeyboard() {
  keyboard.replaceChildren(
    ...KEY_ROWS.map((letters, i) => {
      const row = el('div', 'key-row');
      row.append(...letters.map((letter) => {
        const key = el('button', 'key', letter);
        key.type = 'button';
        key.addEventListener('click', () => typeLetter(letter));
        keys.set(letter, key);
        return key;
      }));
      if (i === KEY_ROWS.length - 1) {
        const enter = el('button', 'key key-wide key-enter', 'درج');
        const erase = el('button', 'key key-wide', 'مٹائیں');
        enter.type = erase.type = 'button';
        enter.addEventListener('click', submit);
        erase.addEventListener('click', eraseLetter);
        row.prepend(enter);
        row.append(erase);
      }
      return row;
    }),
  );
}

function newGame() {
  game = new Game(pickAnswer());
  board.replaceChildren(
    ...Array.from({ length: MAX_GUESSES }, () => {
      const row = el('div', 'row');
      row.append(...Array.from({ length: WORD_LENGTH }, () => el('div', 'tile')));
      return row;
    }),
  );
  for (const [letter, key] of keys) {
    delete key.dataset.state;
    key.setAttribute('aria-label', letter);
  }
  again.hidden = true;
  showStatus('پہلا لفظ لکھیں');
}

function showStatus(text) {
  preview.textContent = '';
  message.textContent = text;
}

function renderCurrent() {
  [...board.children[game.guessCount].children].forEach((tile, i) => {
    tile.textContent = game.current[i] ?? '';
    tile.classList.toggle('filled', i < game.current.length);
  });
  // The tiles show separate letters; the preview shows them joined, as they're really written.
  message.textContent = '';
  preview.textContent = game.current.join('');
}

function typeLetter(letter) {
  if (busy || !game.type(letter)) return;
  const tile = board.children[game.guessCount].children[game.current.length - 1];
  renderCurrent();
  animate(tile, [{ transform: 'scale(1.1)' }, { transform: 'none' }], 110);
}

function eraseLetter() {
  if (busy || game.status !== 'playing') return;
  game.erase();
  renderCurrent();
}

function rejectGuess(text) {
  showStatus(text);
  const x = [0, -7, 7, -4, 4, 0].map((px) => ({ transform: `translateX(${px}px)` }));
  animate(board.children[game.guessCount], x, 320);
}

async function submit() {
  if (busy || game.status !== 'playing') return;
  if (game.current.length < WORD_LENGTH) return rejectGuess('پانچ حروف پورے کریں');
  if (!isAllowedGuess(game.current.join(''))) return rejectGuess('یہ لفظ فہرست میں نہیں ہے');

  busy = true;
  const row = board.children[game.guessCount];
  const { letters, result } = game.submit();
  await Promise.all([...row.children].map((tile, i) => revealTile(tile, letters[i], result[i], i * 230)));
  letters.forEach((letter, i) => markKey(letter, result[i]));

  if (game.status === 'won') {
    await joinRow(row);
    showStatus(game.guessCount === 1
      ? 'کمال! پہلی ہی کوشش میں بوجھ لیا'
      : `شاباش! ${urduNumber(game.guessCount)} کوششوں میں بوجھ لیا`);
  } else if (game.status === 'lost') {
    showStatus(`درست لفظ «${game.answerWord}» تھا`);
  } else {
    showStatus(`${urduNumber(MAX_GUESSES - game.guessCount)} کوششیں باقی ہیں`);
    if (MAX_GUESSES - game.guessCount === 1) showStatus('آخری کوشش');
  }
  again.hidden = game.status === 'playing';
  busy = false;
}

async function revealTile(tile, letter, state, delay) {
  await animate(tile, [{ transform: 'none' }, { transform: 'rotateX(90deg)' }], { duration: 170, delay, easing: 'ease-in' });
  tile.dataset.state = state;
  tile.setAttribute('role', 'img');
  tile.setAttribute('aria-label', `${letter}: ${STATE_LABELS[state]}`);
  await animate(tile, [{ transform: 'rotateX(90deg)' }, { transform: 'none' }], { duration: 170, easing: 'ease-out' });
}

function markKey(letter, state) {
  const key = keys.get(letter);
  if ((STATE_RANK[key.dataset.state] ?? 0) >= STATE_RANK[state]) return;
  key.dataset.state = state;
  key.setAttribute('aria-label', `${letter}: ${STATE_LABELS[state]}`);
}

// On a win, the five separate tiles close up into the word as it's really written.
async function joinRow(row) {
  const word = el('div', 'joined', game.answerWord);
  row.append(word);
  row.classList.add('solved');
  await animate(word, [{ opacity: 0, transform: 'scaleX(1.12)' }, { opacity: 1, transform: 'none' }], {
    duration: 420, delay: 120, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.2,1)',
  });
}

document.addEventListener('keydown', (e) => {
  if (help.open || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Enter') {
    if (e.target.closest?.('button')) return; // let a focused button do its own thing
    if (game.status === 'playing') submit();
    else if (!busy) newGame();
  } else if (e.key === 'Backspace') {
    eraseLetter();
  } else if ([...e.key].length === 1) {
    const letter = toLetter(e.key);
    if (letter) typeLetter(letter);
  }
});

// Keep clicks from focusing buttons, or a later Enter would press them again.
document.addEventListener('mousedown', (e) => {
  if (e.target.closest('button')) e.preventDefault();
});

again.addEventListener('click', newGame);
$('help-open').addEventListener('click', () => help.showModal());
help.addEventListener('click', (e) => {
  if (e.target === help) help.close(); // click on the backdrop
});

buildKeyboard();
newGame();
