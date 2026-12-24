# Moien Lëtzebuerg

A mobile-first, installable web app for learning Luxembourgish: preparing for the Sproochentest and everyday life in Luxembourg. Interface in French, English, Portuguese and German.

## Run it

Needs Node 22 and PostgreSQL 16.

```sh
npm install
cp .env.example .env      # set DATABASE_URL and a long ADMIN_PASSWORD
npm run seed              # creates the tables and loads the content
npm run build && npm start
```

Learner app: `/`. Teacher review: `/admin`. Installing the app and using the microphone need HTTPS (or localhost).

## Tests

```sh
npm test                  # logic and database rules (database: moien_test)
npm run build && npm run test:e2e   # real browser; set CHROMIUM to its path if needed
```

## Content and licences

| Content | Source | Licence |
|---|---|---|
| Words, translations, IPA, example sentences, word audio | LOD, Zenter fir d'Lëtzebuerger Sprooch, via data.public.lu | CC0 |
| Sentence audio (female voice) | same | CC0 |
| Sentence audio (male voice) | same | CC BY-NC, **not used** |
| Sentence translations, grammar notes, quiz questions | written for this app | shown as not reviewed |

`scripts/build_content.py` rebuilds the content from the official files and stops if anything is missing. The database publishes only text marked `from_source` or `approved`.

## LuxASR

The LuxASR site asks anyone integrating it into an application to contact the University of Luxembourg first. The connection is written but off. Set `LUXASR_PERMISSION_CONFIRMED=true` only after receiving permission. It has been tested only with simulated replies, never against the real service.

## Exam rules

All in `src/config/exam.ts`, each with its source and last-checked date. The fee has not been verified on guichet.lu.

## Test version without a server

`npm run build && npm run build:preview` writes `dist-preview/`: one page with the same lessons, cards, speaking and mock exam. Progress stays in the visitor's browser. It has no accounts, offline mode, teacher page or transcript check. `npm run test:preview` checks it at phone width.

The test version also has a conversation screen (`preview/chat.tsx`). It asks Claude through the claude.ai page, on the visitor's own account. The full app does not have it yet: that needs a server route and an API key. Its Luxembourgish is written by AI, is labelled as such, and is never stored as lesson content.

In the conversation, LOD entries for the learner's words are added to the question, and every Luxembourgish word in the answer is compared with the forms found in LOD (`content/dictionary.json`, built with `scripts/build_dictionary.py`, CC0). This does not train the model and does not check grammar.
