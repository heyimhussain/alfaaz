# الفاظ (Alfaaz)

A Wordle-style game in Urdu: guess the five-letter word in six tries.

## Run it

```bash
npm start
```

It's a static site with no build step, so any web server pointed at this folder works.
Opening `index.html` directly doesn't, because browsers block JavaScript modules on `file://`.

```bash
npm test
```

## Where things are

- `js/answers.js`, `js/guesses.js`: the word lists. See [WORDS.md](WORDS.md) for how to add words and where they came from.
- `js/words.js`: picks the answer and checks guesses.
- `js/letters.js`: keyboard layout, typing on English and Arabic keyboards, splitting words into letters.
- `js/game.js`: rules and scoring, with no browser code.
- `js/strings.js`: interface text in Urdu and English.
- `js/stats.js`: win counts and streaks, saved in the player's browser.
- `js/app.js`: board, keyboard and animations.

آ, ؤ and ئ count as their own letters, separate from ا, و and ی. Diacritics are ignored.
