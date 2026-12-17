# Localized layout release checks

Run these checks for every supported language whenever a locale, question pack, font or shared game component changes. Preserve the source snapshot identifiers and revision alongside the results. Keep private question exports and screenshots outside Git.

## Browser stress test

From the web root, install the normal web dependencies. The optional audit also needs Playwright with Chromium and esbuild. If they live outside the project, set PLAYWRIGHT_PATH and ESBUILD_PATH to their absolute package directories.

```sh
node scripts/audit-localized-layout.mjs
node scripts/audit-localized-layout.mjs /absolute/path/to/private/inventory
```

The first run exercises web dictionary strings and sample game panels. For the second, provide a JSON file per message locale, such as ar.json, with arrays of strings keyed by category. Use prompt, answer, clue, explanation, word, name, label, hint, body and title. Keep every distinct string per locale and category. Reconcile missing translations and snapshot drift separately. Compare counts with the extraction manifest before accepting results.

The audit uses the compiled stylesheet and local fonts at widths of 320, 390, 768 and 1440 CSS pixels. It checks representative question cards, answers, buttons, header labels and compact Live Show answers with artwork and a 100% share. The Arabic fixture measures glyph positions for a score, a season and Arabic-Indic digits. A failure reports indices within the locale and category. Use the corresponding private file to reproduce the case.

## In-game verification

A clean audit establishes fit in the tested containers only. It does not exercise the entire viewport, native rendering, translated routing or game state. Live Show's English and Georgian host contract is separate from its typography test.

- Check each available game in portrait and landscape, including browser zoom, enlarged OS text, narrow phones, tablets and desktop. Repeat on iOS and Android. Record the device, language, game, state and revision.
- Exercise long translations with actual names, substituted counts, clue reveals, disabled and wrong selections, result screens, dialogs, timers, on-screen keyboards and reconnects. Reach the final answer and action with the bottom dock and safe area visible. Allow vertical scrolling where appropriate.
- Inspect fixed tiles and projected stage labels for legibility. A label scaled down to fit can still be unreadable. Check focus order and full accessible names.
- For Arabic, compare scores, dates, formations and seasons against source order. Verify mixed Arabic and Latin player names, physical pitch directions and mirrored navigation. Keep display formatting out of stored answer keys.
- Record any unreadable, clipped, hidden or overlapping content as a release issue. Report unavailable modes and untested devices explicitly.
