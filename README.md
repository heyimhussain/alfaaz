# الفاظ (Alfaaz)

A Wordle-style game in Urdu: guess the five-letter word in six tries.

## Run it

```bash
npm start
```

The game is a static site in `www/` with no build step, so any web server pointed at that folder works.
Opening `www/index.html` directly doesn't, because browsers block JavaScript modules on `file://`.

```bash
npm test
```

## Phone apps

[Capacitor](https://capacitorjs.com) wraps `www/` in the projects in `android/` and `ios/`. It needs Node 24 or newer.

```bash
npm install
```

After every change to `www/`, copy it into both apps:

```bash
npm run sync
```

Then open a project and press Run. Android needs Android Studio:

```bash
npm run android
```

iPhone needs a Mac with Xcode:

```bash
npm run ios
```

The icon and splash screen sources are in `assets/`.

## Where things are

- `www/js/answers.js`, `www/js/guesses.js`: the word lists. See [WORDS.md](WORDS.md) for how to add words and where they came from.
- `www/js/words.js`: picks the answer and checks guesses.
- `www/js/letters.js`: keyboard layout, typing on English and Arabic keyboards, splitting words into letters.
- `www/js/game.js`: rules and scoring, with no browser code.
- `www/js/strings.js`: interface text in Urdu and English.
- `www/js/stats.js`: win counts and streaks, saved in the player's browser.
- `www/js/saved-game.js`: restores an unfinished game.
- `www/js/native.js`: vibration, status bar and back button in the phone apps.
- `www/js/app.js`: board, keyboard and animations.

آ, ؤ and ئ count as their own letters, separate from ا, و and ی. Diacritics are ignored.
