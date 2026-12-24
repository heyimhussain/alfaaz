import { Game, MAX_GUESSES, WORD_LENGTH, unsolvedPositions } from './game.js';
import { KEY_ROWS, toLetter } from './letters.js';
import { onBackButton, setSystemBars, vibrate } from './native.js';
import { parseSavedGame } from './saved-game.js';
import { parseStats, recordGame, summarize } from './stats.js';
import { STRINGS } from './strings.js';
import { isAllowedGuess, pickAnswer } from './words.js';

const $ = (id) => document.getElementById(id);
const board = $('board');
const keyboard = $('keyboard');
const preview = $('preview');
const message = $('message');
const toast = $('toast');
const again = $('again');
const hintButton = $('hint');
const help = $('help');
const languageButtons = document.querySelectorAll('[data-lang]');

const STATE_RANK = { absent: 1, present: 2, correct: 3 };
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

let game;
let guessed = []; // the words guessed so far
let hint = null; // position of the letter revealed by the hint, once it's used
let toastStatus = null; // like status, for the toast
let toastTimer;
let busy = false; // true while a row is being revealed
const keys = new Map();
let lang = load('alfaaz-language') === 'en' ? 'en' : 'ur';
let stats = parseStats(load('alfaaz-stats'));
let status = null; // [string name, argument], kept so it can be redrawn in the other language

const text = (name, arg) => {
  const value = STRINGS[lang][name];
  return typeof value === 'function' ? value(arg) : value;
};

// Storage can be blocked, in which case choices just aren't remembered.
function load(name) {
  try {
    return localStorage.getItem(name);
  } catch {
    return null;
  }
}

function save(name, value) {
  try {
    localStorage.setItem(name, value);
  } catch {}
}

function setLanguage(next) {
  lang = next;
  save('alfaaz-language', lang);
  renderLanguage();
}

// The starting mode is set in index.html: the saved choice, or else the device's setting.
function toggleTheme() {
  const root = document.documentElement;
  crossfade(() => {
    root.dataset.mode = root.dataset.mode === 'dark' ? 'light' : 'dark';
    save('alfaaz-theme', root.dataset.mode);
    renderTheme();
  });
}

// Fades the whole page through a change. Browsers without view transitions just switch.
function crossfade(change) {
  if (reducedMotion.matches || !document.startViewTransition) return change();
  document.startViewTransition(change).ready.catch(() => {}); // rejects if a second click cuts it short
}

function renderTheme() {
  const dark = document.documentElement.dataset.mode === 'dark';
  const label = text(dark ? 'toLight' : 'toDark');
  $('theme').setAttribute('aria-label', label);
  $('theme').title = label;
  document.querySelector('meta[name="theme-color"]').content = dark ? '#121213' : '#ffffff';
  setSystemBars(dark);
}

function renderLanguage() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
  for (const node of document.querySelectorAll('[data-text]')) node.textContent = text(node.dataset.text);
  for (const node of document.querySelectorAll('[data-label]')) {
    node.title = text(node.dataset.label);
    node.setAttribute('aria-label', node.title);
  }
  for (const button of languageButtons) button.setAttribute('aria-pressed', button.dataset.lang === lang);
  renderTheme();
  for (const node of document.querySelectorAll('[data-letter][data-state]')) labelLetter(node);
  if (status) message.textContent = text(...status);
  if (toastStatus) toast.textContent = text(...toastStatus);
  renderHome();
  renderStats();
}

// The address decides the screen, so the back button works: #play, #stats, or anything else for home.
function showScreen() {
  const screen = { '#play': 'game', '#stats': 'stats' }[location.hash] ?? 'home';
  for (const id of ['home', 'stats', 'game']) $(id).hidden = id !== screen;
  $('home-open').hidden = screen === 'home';
  $('help-open').hidden = screen !== 'home';
  $('header-logo').classList.toggle('away', screen === 'home');
  help.close();
  renderHome();
  renderStats();
}

function play() {
  if (!busy && game.status !== 'playing') newGame();
  location.hash = 'play';
}

// Closes whatever is open and returns to the home screen. False if already there.
function goHome() {
  if (help.open) help.close();
  else if ($('home').hidden) location.replace('#home');
  else return false;
  return true;
}

function renderHome() {
  const started = game && game.status === 'playing' && (game.guessCount > 0 || game.current.length > 0);
  $('play').textContent = text(started || busy ? 'resume' : 'play');
}

function renderStats() {
  const { played, winRate } = summarize(stats);
  $('stat-played').textContent = text('number', played);
  $('stat-rate').textContent = text('percent', winRate);
  $('stat-streak').textContent = text('number', stats.streak);
  $('stat-best').textContent = text('number', stats.bestStreak);

  const most = Math.max(...stats.wins, 1);
  $('win-bars').replaceChildren(...stats.wins.map((wins, i) => {
    const row = el('li', '');
    const bar = el('span', 'bar');
    bar.style.setProperty('--share', wins / most);
    row.setAttribute('aria-label', text('winsIn', [i + 1, wins]));
    row.append(el('span', '', text('number', i + 1)), bar, el('span', '', text('number', wins)));
    return row;
  }));
}

function labelLetter(node) {
  node.setAttribute('aria-label', `${node.dataset.letter}: ${text(node.dataset.state)}`);
}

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
        key.dataset.letter = letter;
        key.addEventListener('click', () => typeLetter(letter));
        keys.set(letter, key);
        return key;
      }));
      if (i === KEY_ROWS.length - 1) {
        const enter = el('button', 'key key-wide');
        const erase = el('button', 'key key-wide');
        enter.dataset.text = 'enter';
        erase.dataset.text = 'erase';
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
  startGame(pickAnswer());
  saveGame();
}

// Picks up an unfinished game after the app or page was closed.
function resumeGame({ answer, guesses, hint: savedHint }) {
  startGame(answer);
  for (const guess of guesses) {
    const row = board.children[game.guessCount];
    [...guess].forEach((letter) => game.type(letter));
    const { letters, result } = game.submit();
    letters.forEach((letter, i) => {
      row.children[i].textContent = letter;
      markTile(row.children[i], letter, result[i]);
      markKey(letter, result[i]);
    });
    guessed.push(guess);
  }
  if (guesses.length) showStatus('triesLeft', MAX_GUESSES - game.guessCount);
  hint = savedHint;
  renderHint();
}

function saveGame() {
  save('alfaaz-game', JSON.stringify(game.status === 'playing' ? { answer: game.answerWord, guesses: guessed, hint } : null));
}

function startGame(answer) {
  game = new Game(answer);
  guessed = [];
  hint = null;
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
  hintButton.hidden = false;
  renderHint();
  showStatus('start');
}

function showStatus(name, arg) {
  status = [name, arg];
  preview.textContent = '';
  message.textContent = text(name, arg);
}

function renderCurrent() {
  hideToast();
  [...board.children[game.guessCount].children].forEach((tile, i) => {
    tile.textContent = game.current[i] ?? '';
    tile.classList.toggle('filled', i < game.current.length);
  });
  // The tiles show separate letters; the preview shows them joined, as they're really written.
  status = null;
  message.textContent = '';
  preview.textContent = game.current.join('');
}

function typeLetter(letter) {
  if (busy || !game.type(letter)) return;
  vibrate.key();
  const tile = board.children[game.guessCount].children[game.current.length - 1];
  renderCurrent();
  animate(tile, [{ transform: 'scale(1.1)' }, { transform: 'none' }], 110);
}

function eraseLetter() {
  if (busy || game.status !== 'playing') return;
  game.erase();
  vibrate.key();
  renderCurrent();
}

// A short message floating over the board, for guesses that can't be entered.
function showToast(name, arg) {
  clearTimeout(toastTimer);
  toastStatus = [name, arg];
  toast.textContent = text(name, arg);
  // It covers the bottom row, so move it up when that row is being typed in.
  toast.classList.toggle('raised', game.guessCount === MAX_GUESSES - 1);
  toast.classList.add('visible');
  toastTimer = setTimeout(hideToast, 1600);
}

function hideToast() {
  clearTimeout(toastTimer);
  toast.classList.remove('visible');
}

// Reveals one letter the player hasn't placed yet. One per game.
function useHint() {
  if (busy || hint !== null || game.status !== 'playing') return;
  const open = unsolvedPositions(game.answer, guessed);
  if (!open.length) return showToast('hintNotNeeded');
  hint = open[Math.floor(Math.random() * open.length)];
  saveGame();
  renderHint();
  vibrate.key();
  showToast('hintLetter', [hint + 1, game.answer[hint]]);
  animate(board.children[game.guessCount].children[hint], [{ transform: 'scale(1.25)' }, { transform: 'none' }], 250);
}

// Shows the hinted letter faintly in the row being typed, until a letter covers it.
function renderHint() {
  hintButton.disabled = hint !== null;
  if (hint !== null) board.children[game.guessCount].children[hint].dataset.hint = game.answer[hint];
}

function rejectGuess(reason) {
  showToast(reason);
  vibrate.rejected();
  const x = [0, -7, 7, -4, 4, 0].map((px) => ({ transform: `translateX(${px}px)` }));
  animate(board.children[game.guessCount], x, 320);
}

async function submit() {
  if (busy || game.status !== 'playing') return;
  if (game.current.length < WORD_LENGTH) return rejectGuess('tooShort');
  if (!isAllowedGuess(game.current.join(''))) return rejectGuess('notInList');

  busy = true;
  const row = board.children[game.guessCount];
  const { letters, result } = game.submit();
  guessed.push(letters.join(''));
  saveGame();
  if (game.status !== 'playing') {
    // Saved before the reveal, so leaving early doesn't lose the result.
    stats = recordGame(stats, game.status === 'won', game.guessCount);
    save('alfaaz-stats', JSON.stringify(stats));
  }
  await Promise.all([...row.children].map((tile, i) => revealTile(tile, letters[i], result[i], i * 230)));
  letters.forEach((letter, i) => markKey(letter, result[i]));

  if (game.status === 'won') {
    vibrate.won();
    await joinRow(row);
    showStatus('won', game.guessCount);
  } else if (game.status === 'lost') {
    showStatus('lost', game.answerWord);
  } else {
    showStatus('triesLeft', MAX_GUESSES - game.guessCount);
  }
  again.hidden = game.status === 'playing';
  hintButton.hidden = game.status !== 'playing';
  if (game.status === 'playing') renderHint();
  busy = false;
  renderHome();
  renderStats();
}

async function revealTile(tile, letter, state, delay) {
  await animate(tile, [{ transform: 'none' }, { transform: 'rotateX(90deg)' }], { duration: 170, delay, easing: 'ease-in' });
  markTile(tile, letter, state);
  await animate(tile, [{ transform: 'rotateX(90deg)' }, { transform: 'none' }], { duration: 170, easing: 'ease-out' });
}

function markTile(tile, letter, state) {
  tile.dataset.state = state;
  tile.dataset.letter = letter;
  tile.setAttribute('role', 'img');
  labelLetter(tile);
}

function markKey(letter, state) {
  const key = keys.get(letter);
  if ((STATE_RANK[key.dataset.state] ?? 0) >= STATE_RANK[state]) return;
  key.dataset.state = state;
  labelLetter(key);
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
    if (!$('home').hidden) play();
    else if ($('game').hidden) return;
    else if (game.status === 'playing') submit();
    else if (!busy) newGame();
  } else if ($('game').hidden) {
    return;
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
hintButton.addEventListener('click', useHint);
$('play').addEventListener('click', play);
$('home-open').addEventListener('click', goHome);
onBackButton(goHome);
addEventListener('hashchange', () => crossfade(showScreen));
for (const button of languageButtons) button.addEventListener('click', () => setLanguage(button.dataset.lang));
$('theme').addEventListener('click', toggleTheme);
$('help-open').addEventListener('click', () => help.showModal());
$('stats-open').addEventListener('click', () => { location.hash = 'stats'; });
help.addEventListener('click', (e) => {
  if (e.target === help) help.close(); // click on the backdrop
});

buildKeyboard();
renderLanguage();
const unfinished = parseSavedGame(load('alfaaz-game'));
if (unfinished) resumeGame(unfinished);
else newGame();
showScreen();
