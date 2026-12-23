# JFam: rules for Claude sessions

Family app for AJ, his wife and their two kids. They use only iPhone and iPad, touch only.
The repo is public: never put names, birthdays, photos, tokens or any family data in it. Family data lives only in the HQ Data Sheet, tab `jflog`.

- Plain HTML, CSS and JS, no framework, no build step. Bump `?v=N` in index.html and `V` in sw.js on every change.
- All UI text in English, short and plain, kid-friendly. No AI-sounding copy, no colon setups.
- Never fail silently: anything that can fail says why in plain words.
- `jflog` is append-only. Never write code that edits or removes rows; changes are new events, deletes are `del: 1` records.
- Kids' duties count at once. A paid job a kid marks waits for a parent's OK. Only a parent profile can OK, mark Not yet or approve rewards, and parent actions on a kid's device need the parent PIN (stored hashed).
- Tap targets at least 44 px, safe areas respected, works on iPhone portrait and iPad portrait and landscape.
- Keep the Today screen calm. Three main duties per part of the day, the rest are extra. School holidays hide school quests and repeating school events.
- Family time (read, talk, pray) is the only shared Bible flow. Its answers are `talk` events (see the list at the top of js/core.js).
- Each Bible plan is its own `js/plan-*.js` file, added to index.html and `SHELL` in sw.js. Events without a plan id are December 2026.
- Devices hold JFam's own key (`conn.own`), which opens only `jflog`. Never send the HQ secret code anywhere else, and never do a full write with the JFam key.
- Run `node tests/core.test.js` before pushing.
- Small commits with plain messages.
- The live site is served from `main` (GitHub Pages). Pushing `main` is all it takes to go live. The old `gh-pages` branch is not used.
