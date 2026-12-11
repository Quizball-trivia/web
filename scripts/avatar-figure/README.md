# Full-body avatar figure

`master-kit.png` is the GPT-drawn master (gpt-image-2, from the editor reference): the waist-up avatar's bald head on a
full body in the Retro Playmaker Away kit, on a green screen. `build_figure.py` cuts it into the layers in
`public/assets/store/avatars/figure/` that `src/components/AvatarFigure.tsx` colours per item and skin tone. The figure
only supplies the legs, shorts, socks and boots; the waist-up avatar (body, original jersey, head items) is drawn on top.

    python3 scripts/avatar-figure/build_figure.py scripts/avatar-figure/master-kit.png \
      public/assets/store/avatars/avatar_male_white.webp public/assets/store/avatars/figure

It prints `figure.json` (the master's head transform); `UPPER` in AvatarFigure.tsx is that, lowered so the jersey
meets the shorts.
Needs Python 3 with numpy, scipy and Pillow.

Then trace the garment masks into `src/lib/avatars/figurePaths.ts` (needs the `potrace` npm package):

    node scripts/avatar-figure/trace_figure.mjs <out>/trace src/lib/avatars/figurePaths.ts

## Boot and sock item pictures

`boot-master.png` (side-view boot), `boot-collar-master.png` (the same boot with a knit ankle collar) and
`socks-master.png` (sock pair) are GPT-drawn in the store reference's style,
in flat zone colours. `build_items.py` cuts them into masks; trace those into `src/lib/avatars/itemPaths.ts`, which
`src/components/KitItemArt.tsx` colours per item:

    python3 scripts/avatar-figure/build_items.py scripts/avatar-figure/boot-master.png \
      scripts/avatar-figure/boot-collar-master.png scripts/avatar-figure/socks-master.png <items out>
    node scripts/avatar-figure/trace_figure.mjs <items out> src/lib/avatars/itemPaths.ts ITEM_PATHS
