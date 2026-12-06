# Working on NBA Fantasy RPG

## The game is the play-calling version

**The game lives in `prototypes/play-calling/`.** It started as a prototype and is now the primary version: battles are basketball games (a scoreboard, possessions, a playbook of set plays). The folder keeps its old name so links and scripts don't break, but "the game" means this app, and new features, UI and setup-flow work go here.

- **Start with `docs/play-calling-handoff.md`** (links, how the user works, the tuning method, open decisions). The design history is `docs/concept-play-calling.md`. Keep the handoff file current as the work changes.
- **The game's artifact** is https://claude.ai/artifact/MMemEKiBujoQHu4G9GaSbF. After each change, run `node prototypes/play-calling/build.mjs` and republish `prototypes/play-calling/dist/page.html` to that URL. Never make a new one. Another thread may be tuning the game at the same time: `git pull --rebase origin main` right before you build, so you never publish over a newer build.
- **Setup screens** (Roster, Encounter, Heroes, Games) are in `prototypes/play-calling/src/setup/Setup.tsx`; the rest of the game is in `prototypes/play-calling/src/` (`App.tsx`, `engine.ts`, `content.ts`).
- **Checks before committing a change to the game:** `npx tsc -p prototypes/play-calling/tsconfig.json`, `npm run format:check`, `npm run check:game` (the reference run: play must not change unless the change is meant to; re-record with `-- --update` only then, and say so in the commit), and the full checks below if you touched shared code. CI runs all three.
- **Teaching material:** the title screen, the Guide and the term pop-ups (`terms.tsx`, `<Rich>`) describe the game in words. The Practice coach's tips are worded in the **"Practice coach text" doc** (https://claude.ai/artifact/VNGgsmYsr7nsTXAqnPChsS), which the user edits in Claude; `prototypes/play-calling/coach-text.yaml` is made from it, never in code. When the user says to apply the coach text: read the doc, save its text as markdown in the scratchpad, run `node prototypes/play-calling/coach-doc.mjs yaml <file>`, check the diff, build and republish. When you change wording yourself, change it in the doc first, then apply it the same way (`coach-doc.mjs md` prints the YAML as the doc's markdown, to compare). Update them when a control, rule or flow they mention changes.
- **Always check the Practice walkthrough after a game change.** Any change to rules, the engine, UI, content (moves, plays, the playbook), encounters or tuning, `PRACTICE_TUNING` or the sample week can change what the coach's walkthrough shows: its fixed dice (`PRACTICE_SALT`) give a scripted run (Split Crit Shot, then Lockdown and its stop, then the built Spacing → Aimed Shot), and the tips name its plays, targets, numbers and the elements they ring. Replay the Practice game through halftime (a Playwright run at 390×844, or a script replay of the four possessions) and compare with the handoff's account; if anything moved, fix the script or the doc's words, and tell the user what changed.
- **Balance** uses the game's own simulators and targets (the handoff's "Tuning method"), not the legacy ones below.

## The legacy app (`src/ui/`, frozen)

The original turn-based app (`src/App.tsx`, `src/ui/`, battles in `src/engine/combat.ts`) is the **legacy app**. Don't build features or UI there unless the user asks for it by name. Its test artifact is https://claude.ai/artifact/2C61RY3DSCSKkhJZ4JKLoN (rebuild with `npm run build:artifact` only after a change to the legacy app).

**Shared code still feeds the game:** `src/rules/`, `src/data/`, `src/engine/` (ratings, horde, encounters, week) and `src/app/autoDraft.ts`. A change there must keep both apps building, and the legacy checks still apply:

- **Checks:** `npx tsc -b`, `npx vitest run`, `npm run format:check`, and `npm run check:golden` (battle results must not change unless the change is meant to; re-record with `-- --update` only then).
- **Saves (legacy):** a change to the shape of `SaveGame` bumps `SAVE_VERSION` in `src/app/saves.ts` and adds a migration to `MIGRATIONS`, with a test.
- **Balance (legacy):** `npm run data:simulate`, `npm run data:season`, `npm run data:lair-combo`; difficulty multipliers in `src/rules/difficulty.json`; new encounters follow `docs/adding-an-encounter.md`.
- **Legacy teaching material:** the Sample turn (`src/ui/SampleTurn.tsx`, `src/ui/sampleTurnScript.ts`), coach tips (`src/ui/coachTips.ts`, guarded by `tests/coachTargets.test.ts`), Basics cards, Glossary and setup banners.
- **Docs:** `docs/design-doc.md` describes the legacy app; `docs/backlog.md` holds both.

## Everywhere

- **Effects:** write `useEffect(() => { … })` with braces. The artifact frame's `window.scrollTo` returns a value, and an expression-bodied effect hands it to React as a cleanup, which crashed the game. `tests/effects.test.ts` guards this in the legacy app.
- **New content starts at the top:** when the screen changes, scroll to the top; inside a pop-up, scroll its body to the top when a tab or picker swaps the content (`useScrollToTop` in `src/ui/scroll.ts` for the legacy app).
- **Branches and deploys:** `main` is the game's branch. Build a major feature on its own branch off `main` and merge it back when it's done; small changes go straight to `main`. The Monday **Refresh season data** job commits new games to `main` and builds the game to check them, so pull before you push. `possession-prototype` was the working branch until Dec 4, 2026 and is retired. CI (`.github/workflows/ci.yml`) runs on every push.
- **Friends' link:** https://vigabool.github.io/nbarpg/ is deployed by `.github/workflows/pages.yml` on every push to `playtest`. It builds **the game** (`prototypes/play-calling`, switched Dec 4, 2026); the legacy app is no longer deployed there. Push to `playtest` only when the user says to ship to friends. `playtest` carries a merge that joined the legacy app's history, so a plain push from `main` is refused: from `main`, `git checkout -B ship-playtest && git merge -s ours --no-edit origin/playtest && git push origin HEAD:playtest` (the merge keeps `main`'s files exactly; no force-push), then go back to `main` and delete `ship-playtest`. The session container can't reach github.io, so check a deploy with `gh run list --branch playtest`, and have the user check the page (the game has no build label yet).
- **Browser checks:** Playwright needs `chromium.launch({ executablePath: '/opt/pw-browsers/chromium' })` here; check UI changes on a phone-sized viewport (390×844).
