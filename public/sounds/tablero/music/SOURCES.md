# Sources: Tablero Futbolero / Treble Run music

Every sound in `board-loop.mp3`, `board-tense.mp3` and `stings/*.mp3` is a real
acoustic or electric instrument recording from one of the four sample libraries
below. All four are **CC0 1.0 Universal** (public-domain dedication), so they
need no attribution. No synthesizer oscillators, AI music services, Freesound or
Pixabay material, or vocals were used.

`compose.py` only resamples (for pitch), mixes, filters, EQs, saturates, ducks
against the kick, adds tape wow, and applies a convolution room. The room's
impulse response is a generated decaying-noise tail. It is an effect, not an
instrument, and is never heard on its own.

Files were fetched individually from `raw.githubusercontent.com` at the pinned
commits below (`scripts/fetch_list.py` builds the list and `scripts/fetch.sh`
downloads it). This works like a sparse checkout of only the needed instruments.

| Library | Repo @ commit | Licence (file in repo) | What was used |
|---|---|---|---|
| VS Chamber Orchestra: Community Edition (VSCO-2 CE), Versilian Studios | `sgossner/VSCO-2-CE` @ `440300901dfe9275fd84e0b7763af1f8443ae62e` | CC0 1.0 (`LICENSE`) | `Keys/Upright Nr1/UR1_{C,G}{1-7}_{pp,mf}_RR{1,2}.wav` (upright piano: chords); `Percussion/Glock/glock_medium_*.wav` (glockenspiel: sparkles, stings); `Percussion/Marimba/Marimba_hit_Outrigger_*_loud_01.wav` (marimba: colour figures, tense ostinato, stings) |
| Virtuosity Drums, Versilian Studios and Karoryfer Samples | `sfzinstruments/virtuosity_drums` @ `9f04cf9a734527edfbb0a4eee1f674e45bbf71bc` | CC0 1.0 (`LICENSE`) | "lofi" mic position: `Samples/lofi/kick/lofi_kick_snoff_vl*_rr{1,2}`, `lofi/snare/lofi_snare_{center,crossstick,roll}_*`, `lofi/hh/lofi_hh_{closed,half,open}_*`, `lofi/crash/lofi_crash_crash_*`; percussion: `Samples/perc/close/shaker/LShaker_Shake1{D,U}_*`, `perc/close/tambourine/Tamb1_Shake_*` |
| Sneakybass (double bass, pizzicato), Karoryfer Samples | `sfzinstruments/karoryfer.sneakybass` @ `cc1a67e5c913678b85eaad1a3b5cb180d3be3e2d` | CC0 1.0 (`LICENSE`) | `Samples/pluck/sneakybass_*_pluck_rr{1,2}.wav`; tuning from `Programs/modules/maps/sneakybass_pluck_map.sfz` |
| Emilyguitar (Epiphone electric guitar, DI), Karoryfer Samples / D. Smolken | `sfzinstruments/karoryfer.emilyguitar` @ `b4920dc662fd9cad6dcaccdeecffdd91c8725d8c` | CC0 1.0 (`LICENSE`) | `notes/*_{mp,mf}_rr1.wav` (double-stops and arpeggios) |

Pitch notes, verified by spectral analysis in `scripts/pitchcheck.py` and
`scripts/specpeaks.py`:

- The VSCO marimba and glockenspiel files sound one octave above their filename.
- Sneakybass files sound one octave below their filename. They are also flat by
  the SFZ `tune` value in cents.
- The piano and guitar sound at their filenames.

`compose.py` applies all of these corrections.

Downloaded but not used: `Percussion/Triangle3-*` (VSCO).
