# Glowmere: 3D model brief for Astra (Codex)

Glowmere is our own fantasy game: a small elven village in an old forest at dusk, lit by lamps. Everything in it is
an original design. Do not base any model on characters, races, buildings or props from an existing game, film or book.

## Look

- Stylised low-poly with flat shading, soft and friendly, readable from 10 metres away.
- Colour comes from flat material colours, no photo textures. If a texture is needed, hand-painted, 512 px at most.
- Palette: pale silverwood `#ece6d6`, old gold `#c9a25a`, teal roof `#2f9a94`, bark `#7a5a44`, leaf teal `#3f9a84`,
  leaf gold `#d6a243`, lamp amber `#ffc061`, lamp teal `#8ff5e4`.
- Parts that glow (lamp flames, window panes, gems, rune bands) get their own material whose name starts with `glow_`,
  so the game can make them shine.

## Technical rules (the game loads the files as they are)

- Format: binary glTF, one `.glb` per model, no external files, no Draco compression.
- Units: metres. Y is up. The model faces +Z. Its feet or its base stand on Y = 0, centred on X = 0 and Z = 0.
- Apply all transforms. One root node.
- Triangle budget: character 3,000, building 6,000, prop 800, tree 1,500.
- File names in kebab-case as listed below. Put them in `public/models/glimmerholt/`.

## Characters (first priority)

The elves of Glowmere, the Veyari: slender, about 1.75 m tall, long pointed ears that sweep back, long braids,
robes with a glowing sash at the waist (`glow_sash`). Friendly faces, simple features.

Each character is rigged to one shared skeleton (hips, spine, chest, neck, head, upper and lower arm, hand, upper and
lower leg, foot, left and right) and carries three animations with exactly these names: `idle` (2 s loop, gentle
breathing), `walk` (1 s loop, in place), `talk` (2 s loop, small hand gestures).

| File | Who | Notes |
|---|---|---|
| `veyari-player.glb` | Player figure | Plain travelling robe in a neutral grey-white, so the game can tint it. Sash `glow_sash`. Hood down. |
| `maren-dawnreed.glb` | Keeper of the glade | Tall, calm woman, cream robe, auburn braid, a staff with a glowing drop on top (`glow_staff`). |
| `tavik-emberfern.glb` | Lampwright | Older man, leather apron over a brown robe, white hair tied back, a small unlit lamp on his belt. |
| `odra-willowpan.glb` | Cook | Short, round, cheerful woman, moss-green dress, copper-red bun, a wooden spoon tucked in her apron. |

## Buildings (second)

Bud halls: round houses that look like a closed flower bud. A slender body that narrows at the waist, tall windows with
pointed tops (`glow_window`), a ring of thin gold columns, a teal roof of overlapping leaf scales that runs up into a
spire with a gem (`glow_gem`), six gold leaf blades curling up from the eave. A round stone terrace with one step.
The door faces +Z.

| File | Size |
|---|---|
| `bud-hall-small.glb` | Body 4.5 m wide, 4 m to the eave |
| `bud-hall-tall.glb` | Body 6 m wide, 6.5 m to the eave, a balcony ring halfway up |

## Props (third)

| File | What |
|---|---|
| `fern-lamp.glb` | 3.2 m post that curls over like a young fern, a lantern hangs from the tip: a glowing drop (`glow_flame`) in two thin gold rings |
| `hanging-lantern.glb` | The same lantern alone, 0.6 m, hanging point at Y = 0, the lantern below it |
| `stone-lantern.glb` | 1.2 m, a stone foot, an open cage with a flame (`glow_flame`), a small stone roof |
| `ring-stone.glb` | 4 m leaning standing stone with a band of runes around it (`glow_runes`); invent the rune shapes |
| `bench.glb` | 1.9 m wooden bench, slightly curved seat |
| `elder-tree.glb` | 30 m giant: very broad trunk on spread roots, three thick boughs at 8 to 11 m, wide crown in leaf teal with gold patches. Budget 4,000 triangles |
| `dewbell.glb` | 0.7 m bent stem with one glowing bell flower (`glow_bell`) |

## Delivery

Send each batch with a screenshot per model from the front and from three-quarters. Characters first: once
`veyari-player.glb` loads and walks in the game, the rest follows the same rules.
