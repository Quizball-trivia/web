# New games

One file per game: `<key>.tsx`, which exports `game: StudioGame` (see `../types.ts`). Bigger games may use a folder next to it.

- **It plays without a backend.** All rules run in the browser: keep them in plain functions (state in, state out) apart from the components, so that the real backend can take them over later. Timers and the bot are part of those rules.
- **It plays against bots.** A bot thinks for a believable time, is sometimes wrong, and never sees more than a player would.
- **It has a beginning and an end.** A short "how to play", the match with score and clock, a result that says who won and why, and "Play again".
- **All data is invented**: clubs, players, questions, answers. This repository is public. `src/features/playground/fixtures` has invented clubs and players to use.
- **It fits a 390 px wide phone** and does not look stretched on a desktop. Colours and fonts are the brand's (`src/styles/globals.css`): flat surfaces, no chunky 3D buttons, `font-poppins`, headline yellow and blue.
- **Every moment can be opened on its own.** Add a `kind: "screen"` flow for each state worth looking at (start, your turn, bot's turn, right, wrong, time up, win, loss, draw), rendered from a fixed state.
- `ctx.locale` is the language, `ctx.log("…")` reports an action to the Studio.
