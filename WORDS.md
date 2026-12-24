# Word lists

- `www/js/answers.js`: words that can be the answer. Common dictionary words, picked by hand to leave out
  names, most English loanwords, offensive words and obscure terms. Everyday verb, adjective and pronoun forms
  (دیکھا, چھوٹی) are included; noun plurals (راتوں, باتیں) are not.
- `www/js/guesses.js`: everything else the game accepts as a guess. This list is automatic and lenient, so it
  includes names, plurals and some oddities.

To add a word, put it on its own line in either file, then run `npm test`. It checks that every word is
exactly five game letters and isn't listed twice.

## Sources and licence

The two lists are adapted (filtered to five letters, normalized and merged) from:

- [wordfreq](https://pypi.org/project/wordfreq/) 3.1.1, Urdu word frequencies, by Robyn Speer. Data: CC BY-SA 4.0.
- [@langle/en-ur](https://www.npmjs.com/package/@langle/en-ur) 2026.1223.0, from Wiktionary contributors and others. CC BY-SA 4.0.
- [urdumagic](https://www.npmjs.com/package/urdumagic) 0.5.0, English–Urdu dictionary. MIT.
- [LughaatNLP](https://pypi.org/project/LughaatNLP/) 1.3.1, Urdu lemma list. MIT.
- [spacy-lookups-data](https://pypi.org/project/spacy-lookups-data/) 1.0.5, Urdu lemma table. MIT.

Because of the first two, the word lists are shared under
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). This covers the lists, not the game's code.
