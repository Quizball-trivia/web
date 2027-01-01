# The Quizball system

One set of colours, sizes and parts for every screen of the web app. The values live in
`src/styles/theme-tokens.css` ("THE QUIZBALL SYSTEM"); the shared parts in `src/components/ui/`.

## Colours, by meaning

| Meaning | Class | Value |
|---|---|---|
| Page | `bg-ground`, with the brand's dark shapes on it (`AppShellPageChrome`) | #03101F |
| Panel on the page | `bg-surface` | #051A32 |
| Part on a panel, second button, text field | `bg-raised` | #0D2A4A |
| Thin line, pressed part | `border-line`, `bg-line` | #1D3D62 |
| Text, and whatever is selected | `text-white`, `bg-white text-black` | #FDEEC2 (cream) |
| Quiet text, disabled text | `text-white/70`, `text-white/50` | |
| The one button that moves you on | `bg-brand-yellow text-play-ink` | #FFE500 |
| Right / win, wrong / loss (as text, or a fill with `text-play-ink`) | `win`, `loss` | #4BC81E, #FF6660 |
| You / your rival, in every game (as text: `text-info` / `text-loss`) | `bg-friends` / `bg-tictactoe` | #0643FB / #DC3E41 |
| Kick Off, Tic Tac Toe, Auction, friends, Longshot | `kickoff`, `tictactoe`, `auction`, `friends`, `longshot` | their cards and art only |

- Yellow means "go". Aim for one yellow button in view; the others are `bg-raised`.
- Selected is cream, never a brand colour.
- Panels are flat: no outline, gradient, shadow or background picture.

## Type and shape

- Poppins. Sizes 12, 14, 16, 20, 28, 40, 56, 72. Reading text is 500; titles and buttons are 700.
- Sentence case. Capitals and slanted 900 are only for game names on posters.
- Buttons are 40, 48 or 56 high. Corners are 8 (small), 16 (panels, buttons) or round (faces, chips).

## Checking a branch

```sh
node scripts/design-system.mjs         # lists class names outside the system
node scripts/design-system.mjs --fix   # rewrites them
```

Run `--fix` on a branch started before the system, before merging staging into it.

Left alone on purpose: 3D scenes, kits, cards, trophies and other art, the animated game previews, the ads site,
the developer pages, the partner games (`src/features/partner`: their own look, `PAPER` in `PlayFrame.tsx`), and
`zone-match-legacy` (a frozen copy with its own test).
