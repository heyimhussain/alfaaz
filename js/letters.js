// On-screen keyboard, in alphabetical order. The last row also gets Enter and Backspace.
export const KEY_ROWS = [
  ['آ', 'ا', 'ب', 'پ', 'ت', 'ٹ', 'ث', 'ج', 'چ'],
  ['ح', 'خ', 'د', 'ڈ', 'ذ', 'ر', 'ڑ', 'ز', 'ژ'],
  ['س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ع', 'غ', 'ف'],
  ['ق', 'ک', 'گ', 'ل', 'م', 'ن', 'ں', 'و', 'ؤ'],
  ['ہ', 'ھ', 'ء', 'ئ', 'ی', 'ے'],
];

const LETTERS = new Set(KEY_ROWS.flat());

// Arabic keyboards send lookalike code points for some Urdu letters.
const ARABIC_TO_URDU = { 'ي': 'ی', 'ى': 'ی', 'ك': 'ک', 'ه': 'ہ', 'ة': 'ہ', 'أ': 'ا', 'إ': 'ا' };

// Phonetic layout, so people on an English keyboard can type too.
const LATIN_TO_URDU = {
  q: 'ق', w: 'و', e: 'ع', r: 'ر', t: 'ت', y: 'ے', u: 'ئ', i: 'ی', o: 'ہ', p: 'پ',
  a: 'ا', s: 'س', d: 'د', f: 'ف', g: 'گ', h: 'ح', j: 'ج', k: 'ک', l: 'ل',
  z: 'ز', x: 'ش', c: 'چ', v: 'ط', b: 'ب', n: 'ن', m: 'م',
  W: 'ؤ', R: 'ڑ', T: 'ٹ', U: 'ء', A: 'آ', S: 'ص', D: 'ڈ', G: 'غ', H: 'ھ',
  J: 'ض', K: 'خ', Z: 'ذ', X: 'ژ', C: 'ث', V: 'ظ', N: 'ں',
};

// Maps a typed character to a game letter, or null if it isn't one.
export function toLetter(char) {
  const c = char.normalize('NFC');
  const letter = ARABIC_TO_URDU[c] ?? LATIN_TO_URDU[c] ?? LATIN_TO_URDU[c.toLowerCase()] ?? c;
  return LETTERS.has(letter) ? letter : null;
}

// Splits a word into game letters, dropping diacritics such as zabar and tashdeed.
export function splitWord(word) {
  return [...word.normalize('NFC')].map(toLetter).filter(Boolean);
}
