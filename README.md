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

- `js/words.js`: the answer list (just الفاظ for now) and the guess check. The dictionary goes here.
- `js/letters.js`: keyboard layout, typing on English and Arabic keyboards, splitting words into letters.
- `js/game.js`: rules and scoring, with no browser code.
- `js/strings.js`: interface text in Urdu and English.
- `js/app.js`: board, keyboard and animations.

آ, ؤ and ئ count as their own letters, separate from ا, و and ی. Diacritics are ignored.
