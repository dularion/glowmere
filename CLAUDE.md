# Glowmere

The game was called Glimmerholt until 2026-12-27; Antonia renamed it to Glowmere because it is meant to hold more
than elves. The folder, the package name and the keys in the browser's storage (`glimmerholt.*`) keep the old name on
purpose: renaming the keys would lose every saved character.

An original online fantasy RPG for the home Wi-Fi: own world, own elven folk, own quests and music. The genre is the
classic MMO (third-person, quest givers, short NPC greetings), but nothing is taken from an existing game: no names,
races, zones, quests, voice lines, music or look of another title. Keep it that way when adding content.

## State (2026-12-26): first village with quests

The Dawnglade at night: stone ring, pond, three bud halls (`src/buildings.ts`), cobbled ways, fixed lamps (fern lamps,
lanterns hanging from the elder trees, low stone lanterns), teal haze, painted textures (`src/textures.ts`), trees and
plants from Kenney's Nature Kit (CC0, `public/models/nature/`, recoloured in `src/flora.ts`). Houses, elders and
figures block walking (`OBSTACLES`, checked in the browser only); small trees do not.

Quests (`src/quests.ts`, figures and quest things in `src/village.ts`, the talk pages in `src/dialogue.ts`): six
quests from three quest givers (Maren Dawnreed, Tavik Emberfern, Odra Willowpan). A rose leaf with `!` or `?` floats
over a quest giver; talking goes greeting with quest list, quest page (tasks, rewards), check page, reward page.

Combat (`src/combat.ts`): four skills with reach, cast time and cooldown (keys 1 to 4, Tab picks a target, a skill
used from too far walks into reach first), two kinds of creatures in three camps (Thornlings, Gloomcaps), loot and
glimmer, health that returns out of a fight, a level-up panel. Bag, gear and the merchant Pell Quillfeather:
`src/bag.ts`, `src/panels.ts`. Minimap and big map with discovery: `src/maps.ts`. Bottom bar: level bar, skills,
menu (Quests, Map, Gear, Sound), bag.

Everything a player owns (quests, XP, bag, map) is saved per player name in the browser's localStorage. The server
only knows positions, so creatures, loot and quests are each player's own and not shared between players.

The character creator, players and villagers share the elf model in `src/ranger.ts`. Edit the rig in
`src/body.ts`, faces in `src/portrait.ts` and NPC appearance presets and props in `src/villagers.ts`.
The shared palette in `shared/protocol.ts` uses numeric indices on the wire. Append options to keep indices stable.

Music: `public/audio/dusk-village.mp3`, an instrumental composed for Glowmere with Artlist (Lyria 3 Pro,
2026-12-26), looped by `src/audio.ts`; loudness is the Sound slider. Fights with an elite creature play
`public/audio/fight-boss.mp3` (Artlist, Lyria 3 Pro, 2026-12-28). Open: greetings have no voice yet (Antonia has to
pick the voices), there is no fight music, and the merchant's panel, wearing gear and choosing a reward were not
tested in the browser yet.

## The second act (built 2026-12-28)

- **Areas are data.** `shared/protocol.ts` lists `ZONE_IDS`; area N lies at x = N * 1000. `src/lands.ts` holds every
  area beyond the glade: open lands (`ROAD`, `TOWN`: ways, buildings, water, props) and warrens (`CELLARS`, `BARROW`,
  made with `src/warren.ts`), their air and light (`LANDS`), the doors between them (`DOORS`) and their creature camps
  (`CAMPS_BEYOND`). A new area is a new id, a plan and a door. Insides for taverns go the same way.
- **People and quests are data** in `src/story.ts` (`FOLK`, `THINGS`, `STORY`, `CHESTS_BEYOND`). German for them is
  keyed by id in `src/de-story.ts` and merged into the word table at the end of `src/de.ts`. A new quest needs an
  entry in both files, or it shows in English.
  **A city keeps its name in every language** (Antonia, 2026-12-28): Amberford is Amberford in German too. Give a
  city no entry in the word table and write its English name in translated lines. Other places (lands, inns,
  quarters) are still translated.
- **Creatures**: `src/beasts.ts` (`BEASTS`): stats and a `make()` that returns a shape with a `pose()` for idle, walk,
  attack and flinch. The four old ones keep their shapes in `combat.ts`. Elite ones are meant for a party.
- **Callings**: `choices.calling` in the protocol (0 mage, 1 warrior, 2 priest, 3 rogue); skills carry `cls` in
  `combat.ts`. What a skill does beyond damage travels as an `act` message and is applied in `act()` there; anything
  that concerns creatures only counts on the leading game.
- **Trades**: `src/trades.ts` (trades, recipes, nodes, the panel). Gathering and making tell the quest log with wares
  such as `got:copper-ore`, `made:copper-bar`, `caught`, `cooked`.
  Herbalism and alchemy are `earned`: no "Learn this trade" row, they are taught by handing in a quest with
  `teaches` (`herb-word` at Lin, `brew-verdict` at Zerah, both chains in `src/story.ts`, level 15).
- **The seven later trades** (2026-12-29, Antonia: "add all for us too"; own names and rules, nothing taken from
  another game): tailoring (Nira Spindle), bandaging (Maud Softhand), gemcutting (Corin Brightfacet), runebinding
  (Vesper Runehand), scribing (Syla Quill), tinkering (Tamsin Sprocket) and delving (Lume Vale). They live in
  `src/trades.ts` like the first eight, each with a first task (`trade-<id>` in `src/story.ts`). Where their materials come from: a creature kind's `cloth` (`src/beasts.ts`: linen from
  robbers, brutes and husks, silk from spiders at tailoring 25), handed out by `rags` when it is searched; rough
  stones come out of copper and iron veins with the ore (18 in 100, in `gathered`); `unbind` in the Trades window
  turns a piece of gear into glimmer dust (note `unbound`); dig sites are nodes of shape `dig` and need the
  Delver's Trowel. Tamsin sells copper bars, Corin rough moonstones, Lin silverleaf and Syla parchment, so each
  trade can be begun without another one.
- **Two trades to a character** (Antonia, 2026-12-29: "u may only have two except cooking and fishing";
  `TRADES_MOST`, `FREE`, `chosen`, `canLearn` and `forget` in `src/trades.ts`): cooking and fishing do not count.
  A teacher's "Learn this trade" row never teaches at once: it opens `choose` in `src/dialogue.ts`, the page with
  the rule (`TWO_TRADES` in `src/story.ts`, shown in a `.talk-warning` box) and the trades held so far; with both
  places taken it says how to make room instead. A trade is given up in the Trades window (asked twice, the skill
  is lost). Whoever held more than two from before keeps them and learns no other until there is room. A trade
  that has to be earned is taught by its quest only when there is room; otherwise its teacher keeps offering it
  (`earned` in the trades' host). Every trade carries a `start` hint (teacher, quarter, what it takes to begin),
  shown in the Trades window while it is not learned; the window's first row counts the places taken.
- **The way into the trades** (`trades-round`, `trades-market`, `trades-isle`, `trades-choice` in `src/story.ts`,
  from level 15): Tobin sends a newcomer to Dorn, Dorn to Nira, Nira to Syla; each says who teaches what in their
  quarter, and Syla reads out the rule and asks for two trades (`warning` on a quest shows it set apart on the
  offer, the waiting page and in the journal). The choosing happens at the teachers: the trades tell the quest
  log `CHOSEN` once a trade (`announce`, also when the quest is taken, so trades held already count). These four
  stand before the teachers' own tasks in `STORY`, because whoever hands a quest in is offered that villager's
  next one in list order.
- **Making needs the workplace** (Antonia, 2026-12-29: "build all"; `STATIONS`, `AT_HAND` and `atWork` in
  `src/trades.ts`): a recipe can only be made within 6 m of its trade's workplace in the land the character is in.
  That is a prop of the kinds the trade names (`standing(zone, kinds)` in `src/lands.ts`): the forge for smithing,
  the alchemist's bench (`still`) for alchemy, the tanning `rack` for leatherworking, any `fire` or a hearth of the
  inn for cooking, and the seven later trades' own pieces. Bandages are rolled anywhere and gear is unbound
  anywhere. The Trades window names the workplace under each learned trade, switches the Make buttons off away
  from it and keeps itself current while the character walks (`tick`). A new making trade needs an entry in
  `STATIONS` and a prop to work at; a workplace in another land is just another prop of that kind there. The
  tasks that ask for made things say where in their `waiting` line.
- **Scrolls, gadgets and runes** (`src/bag.ts`): a `scroll` is read and a `gadget` thrown at the chosen creature
  (within `THROWN`, 18 m); both carry `effect` and `power` and go through `combat.apply`, which keeps the thing
  when it cannot be used. A `rune` is set on what is worn in the place its `fits` names (`bag.bind`), kept as
  `runes` inside the bag, counted in `bag.bonus` while something is worn there and shown as a small mark on the
  gear place (`.slot-rune`). A tonic with `use` is a dressing (the bandages).
- **Workshop pieces and dig sites** (`src/workshop.ts`): the prop kinds `loom`, `gembench`, `runestone`,
  `tinkerbench`, `lectern`, `cot` and `finds` stand beside the seven teachers in `TOWN.props`, `still` beside
  Zerah and `rack` beside Bodo, each turned so that the working side (its own +z) looks at the teacher; Syla
  Quill stands at her desk; `digSite` is the node's shape. Built in code, a few dozen
  faceted shapes joined by material (6,100 triangles for all ten): generated 3D models were not affordable on
  Artlist (78 credits left, 300 a model). In town they take no part in sowing the small trees (`late` in
  `src/town.ts`): a new one moves no other tree, a tree in its spot only loses its size. Test page
  `_automatic_testing/workshop.html`. Their 46 icons were generated as four sheets
  (`_automatic_testing/icons/trades-sheet-*.png`) and cut by `python3 -I _automatic_testing/trades-icons-cut.py
  <folder with sheet-a..d.png> public/icons <contact sheet>`. Before placing anything new in town or a dig site:
  `bun _automatic_testing/trades-spots.ts '{"name":[[x,z]]}' 1.9 [--near id,id] [--walls]` (houses, pavilions,
  fixed trees, people, props, ways) and `bun _automatic_testing/trades-digs.ts`; the road's sown trees can only be
  read from the running game (instanced meshes of 260 and 29 in the scene).
- **Accounts and saved games on the server**: `server/store.ts` (bun:sqlite): `accounts` (user name, argon2 PIN
  hash) and `characters` (name unique, owning account, look, state, `rev`), file `data/glowmere-<port>.sqlite` or
  `GAME_DB` (git-ignored; dev and play copy each have their own). The client (`src/keep.ts`) signs in before the
  roster (`glimmerholt.account` in `localStorage`), still plays from `localStorage` and copies the kinds in
  `SAVED_KINDS` (`shared/protocol.ts`) up and down over short-lived sockets with `keep` messages (`register`,
  `login`, `save`). A new per-character `localStorage` kind must be added to `SAVED_KINDS`, or it is not carried
  to other devices. The server refuses a save whose `rev` is older than its own (`stale`). The hosted container
  needs a volume for `data/`. `glimmerholt.playing` names the character in the game, for the automatic re-entry
  after a reload.
- **Workshop** (`src/admin.ts`): a debug and admin panel in the Esc menu, shown to accounts with admin rights
  (`accounts.admin`, given with `bun run admin <user>`, or `GAME_DB=data/glowmere-5198.sqlite bun run admin <user>`
  for the dev copy, or by naming accounts in `GAME_ADMINS`). Its tools change the character saved on the device;
  its list of all players comes from the server (`keep` op `overview`), which checks the rights itself.
- **Hair is low-poly and laid on the skull** (`src/hair.ts`): `STYLES` lists each style as a hairline (`SWEPT` or
  `PARTED`), an optional `fall` (hanging hair) and optional `strands` (tubes for knots, tails, plaits). `shapeOf`
  builds one grid of 28 columns on the head's own rings (`CROWN` in `src/portrait.ts`); every column ends on the
  hairline or runs on down as hanging hair with broad points. 700 to 1,400 triangles a style: keep it that way, many
  figures share a screen. Movement is a vertex attribute `sway` and one `drift` uniform (back when running via
  `stream()`, up when falling, found from the head's own movement).
- **Lazy building**: the lands beyond the glade (`whenEntered` / `raise` in `src/lands.ts`, called from
  `world.enter`), their villagers (`settle` in `src/village.ts`) and hand poses are built on first use, because
  building everything at load froze slow computers. Building a figure is the costly part (`sculpt`, `bodyMap`,
  `handGeometry`): `bun _automatic_testing/time-figure.ts` times it. `performance.measure` entries `world` and
  `figure` time the two load steps; throttle the CPU sixfold in a browser test to see what a slow laptop sees.
- **Lights and far lands**: only the `LAMPS_LIT` nearest point lights are visible (`lightNearest` in `src/main.ts`),
  and the village draws only the folk of the player's area. Every new `PointLight` is picked up by itself.
- **The inn is a land**: zone `inn` (`INN` in `src/lands.ts`, a small warren with `tidy: true`), entered through
  a door in town. Another house becomes enterable the same way: a zone id in `shared/protocol.ts` (and in
  `SAVED_KINDS`), a warren, an entry in `LANDS`, `WARREN_LOOKS` and `LAND_LEVEL`, two `DOORS`, furniture in
  `whenEntered`. The homestone (`goHome` in `src/main.ts`) returns to the inn named in `glimmerholt.home.<name>`.
- **Warrens are closed rooms**: `buildWarren` stands tall boulders from floor to roof (`WARREN_ROOF`) and hangs a
  roof over them; in a warren the camera is pulled in along its line to the walker until it is in walkable space
  (end of the frame loop in `src/main.ts`).
- **Callings set out with a kit**: `CALLING_KIT` in `src/bag.ts` (tunic colour, weapon, off hand), used by the
  creator and by a new character's bag.
- **Shaping bodies by hand**: `sculpt.html` (development copy only, `src/sculptor.ts`) is a brush that pushes the
  skin out or in, with a wireframe view and the figure's movements. Its strokes are places in space, saved to
  `src/dabs.json` through the dev server (`/__dabs` in `vite.config.ts`, this computer only) and laid over every
  body when it is built (`applyDabs` in `src/dabs.ts`). They survive changes to the code that shapes the body.
- **The body's picture has a front half and a back half** (`frontAndBack` in `src/body.ts`): `paint(…, back)` paints
  what differs behind (a vest closed at the back, a bikini's strap, the spine instead of the belly).
- **Shoulders**: the arm turns about the middle of the shoulder ball (`SHOULDER`), and the skin round it is shared
  between chest and arm gradually (`along` in `sculpt`). The test page `_automatic_testing/hair.html` shows every
  hairstyle or a body in three views (`?body=1&outfit=1&skin=2&channel=spell&run=9`).
- **Casting poses** (`src/ranger.ts`): `channel(kind, colour)` holds `spell` (gathering, side-on with a ball of
  light), `self` (hands raised, for what is cast on the caster), `hold` (arms thrust forward) or `bow`;
  `stoop` is bending down to something on the ground (a chest, a herb, a vein: `opening` in `src/main.ts`).
  `strike('throw')` lets a spell go, `strike('self')` raises the hands for an instant. `combat.channel` picks the
  pose from the skill, and the `act` message carries the skill id so other players see the colour.
- **The fight stance** (Antonia, 2026-12-29: "players should have an active fight pose ... the legs need to be
  forward backward like that, shoulders square"; `guard(on)`, `GUARD` and `st` in `src/ranger.ts`): for as long as
  a fight is on (`combat.fighting`) and the figure stands, the left foot leads on a bent knee, the right stands
  behind it on the ball of the foot, the body is a little lowered and leans in, and the shoulders stay square.
  The arms go by what is carried (`stanceOf`): fists raised, a dagger forward with the free hand up, a shield
  before the body with the blade ready beside it, a blade alone held out with the free hand at the chest, a
  staff in both hands across the body (it leaves the ground and runs from the right hand through the left). The
  stance is a base pose: walking, swimming, sitting, kneeling and sneaking take it away, and every casting pose
  and the swing are laid over it. A new kind of weapon needs a row in `GUARD` and a word in `stanceOf`. Other
  players are told by `act` messages `guard` (again every 2.5 s) and `unguard`; a figure lets the stance go five
  seconds after the last `guard`. The test page shows it with `guard=1`:
  `_automatic_testing/sit.html?sat=0&bench=0&guard=1&calling=1&wield=sword&shield=1&angles=0.7,1.57,2.5,3.14`.
- **The frame story and the opening** (Antonia, 2026-12-29; `docs/story.md`): the peoples stand in two leagues, the
  Dawnward Accord and the Duskbound Pact (German: Morgenbund, Abendpakt; names proposed, not yet confirmed), and
  under their quarrel something older spreads, the Dimming (das Verglimmen), which the game's main quest line
  already fights. The elves were left alone until it reached their glade. A new character's first entry plays the
  opening of its people (`OPENINGS` by `choices.folk` in `src/opening.ts`, played by `beginOpening` in
  `src/main.ts`): a row of shots, each one line of the story with a camera that travels from one place to another
  while it is told, the last one coming down behind the character into the game's own camera. Lines are
  subtitles (German in `src/de.ts`) and recordings (`public/voice/<de/>opening/<name>-<n>.mp3`, listed in
  `voiced`; a line lasts as long as its recording, or as long as it takes to read). The recordings so far were
  spoken by `bun _automatic_testing/opening-voice.ts` (OpenAI's speech model, voice "fable"), because Artlist's
  storyteller voice costs 136 credits a language and 78 were left. It plays once (`glimmerholt.opening.<name>`
  on the device, and only for a character with no experience and no quests), holds walking and the keys, hides
  the game's bars (`body.opening`), ends on Escape, Enter, Space or the Skip button, and can be watched again
  from the Esc menu while standing in that people's land. A new people needs an entry in `OPENINGS`, its German,
  and its recordings.
- **Before the game** (`showFront` in `src/main.ts`): title, sign-in, then the main menu (enter the world, options,
  admin area for admins, sign out), then the characters. The options are the game's own settings panel
  (`showOptions`); the admin area lists everyone with `playerList` from `src/admin.ts`.
- **Creator**: look first, then the name as a second step. Leaving without a name keeps a draft on the device
  (`loadDrafts` in `src/roster.ts`), shown on the start screen. The clothing switch exists in dev mode only.
- **Pointer over the world**: `pointsAt` in `src/main.ts` names what the pointer is over (`quest-offer`, `quest-ready`,
  `quest-waiting`, `trade`, `talk`, `work`, `take`, `door`), written to `data-over` on the canvas; the picture is a rule
  `[data-over='…']` in `src/style.css` and a file in `public/cursors/`. A new kind needs all three. It also gives
  the word shown in gold beside the pointer for what a click does there (`Sit`, `Trade`, `Talk`, `Open` …, shown by
  `showOver` in `#over-word`, beside the mark in the middle in look mode). The word is English in the code and
  needs its German in `src/de.ts`.
- **Sitting** (`src/seats.ts`, `sitOn` in `src/main.ts`): whoever builds a bench or a chair names it with `seat({ x, z,
  ry, top, wide, deep, back, sides })` and it can be sat on, by a click (gear pointer, word `Sit`) or with E from
  right beside it. Nothing else is needed for a new seat. The glade's benches (`src/world.ts`), the pavilions'
  benches (`PAVILION_BENCH` in `src/townparts.ts`, named in `src/town.ts`) and the inn's chairs and feast benches
  (`sitOn` in `taproom`, `src/tavern.ts`) have it. The player's place in the world stays where the feet stand before
  the seat; `sit(perch)` in `src/ranger.ts` moves the hips back and down onto it (`seated` in `src/seats.ts` gives
  the legs' angles for a seat's height), rests the hands on the thighs by a two-bone reach (`reach`, also the cheek
  scratch) and bends a worn skirt after the legs (`bend` and `Lap` in `src/robe.ts`). A step, a jump, a spell, work
  or a fight gets the sitter up. Others are told by `act` messages `sit` and `stand`; `sit` is said again every two
  seconds, and each game finds the seat itself from where the sitter stands (`seatAt`). The test page
  `_automatic_testing/sit.html?top=0.7&deep=0.595&back=0.8&calling=3&body=1&sat=0.5` shows a figure on a seat in
  four views.
- **The man's build** (reshaped 2026-12-28 after Antonia's liquified picture, `_automatic_testing/liquify-target.png`):
  lean, with narrow sloping shoulders (`shoulderX` in `src/body.ts`, now the woman's .19), a chest only a little
  broader than the waist (`manSide`), even arms and a slim neck (`neck` in `joinHead`, `src/portrait.ts`). His arms
  are shaped held out from his sides (`armOut`, turned about the shoulder joints) and the skeleton is bound in that
  pose (`arm.rotation.z` before `rigBody` in `src/ranger.ts`): with shoulders this narrow an arm hanging straight
  down lies in the ribs, and only so are chest and arm one skin with a real armpit. `straight` in `sculpt` gives
  where a point lies with the arm straightened; the arm is shaped, weighted and painted there. Two things broke on
  the way and must stay as they are: arm, chest and hip have to be clearly apart where the skin is shared out
  between the bones (hip skin that went with the forearm was pulled into a web), and no edge of cloth may lie on
  the armpit's stretching skin (the vest's armhole is cut to below it). At rest the arms are held out by
  `arm.rotation.z` .41. `python3 _automatic_testing/liquify-read.py <tag>` compares a render of
  `sit.html?sat=0&bench=0&body=1…` with her picture, line by line; after any change to a body look at it from all
  sides and with the arms raised, thrust forward and at the bow (`hair.html?body=1&channel=self|hold|bow`).
- **Sparks mark what is near** (`twinkle` in `src/sparks.ts`): the sparks over a thing a quest wants, an unopened
  chest or a fallen creature's loot shine fully within `SPARKS_NEAR` (14 m) and are gone beyond `SPARKS_FAR` (26 m).
  The haze does not dim them (`fog: false`), so every caller passes how far off the player stands.
- **The light a caster gathers** is `spellOrb` in `src/sparks.ts`: a heart in a glow with motes circling it on rings of
  their own, each with a short tail. `src/ranger.ts` scales and tints it.
- **Mending shows and sounds** (`mending` in `src/sparks.ts`, `showMending` in `src/main.ts`): green motes rise round
  whoever a spell of mending reaches, and everyone within 20 m hears `public/audio/mend.mp3`. The fight says whom it
  reached through `host.mended(ids)`; the others learn it from the `act` messages `mendone` (the player numbered in
  `foe`) and `mendall` (the caster and the caster's party near them). Someone who mends only themselves sends
  `mendone` with their own number, which heals nobody else.
- **The page links its style sheet itself** (`<link rel="stylesheet" href="/src/style.css">` in `index.html`), it is
  not imported by `src/main.ts`: in the development copy the styles otherwise arrive only once the whole game script
  has loaded, and until then the bare page shows (white, huge logo).
- **Quest marks**: one mark a quest (`nextPlace` in `src/main.ts`); spread-out things come one after the other, round
  from the north. The maps show a quest's card when its mark is pointed at (`about` in `MapsHost`).
- **The pond's bank** is `pondRim` / `pondAway` in `src/world.ts`; ground, water, walking, plants, lanterns and the
  map all use it. Camps may carry `spread` (metres) in `CAMPS`.
- **A reload keeps** where the player looks and a running fight (`glimmerholt.at.<name>`, `glimmerholt.fight.<name>`,
  the fight for 20 seconds; `keep` / `resume` in `src/combat.ts`). Creatures are still simulated in the leading
  browser, so a reload by a lone player resets them otherwise; falls are counted on from the time the game was opened.
- **Look mode** (key V, `setLook` in `src/main.ts`): for a trackpad. The picture holds the pointer (Pointer Lock), moving
  turns the view, and a click acts on the middle of the view (`#cross`): that is also how a creature is chosen there.
  Only with a controller does the creature in the middle become the target by itself. An open window (`WINDOWS` in `src/gamepad.ts`) gets the pointer while it is open. Automated browsers
  refuse the lock, so tests have to fake `document.pointerLockElement`.
- **Guest visit** (`visit` in `src/main.ts`, `guestTools` in `src/admin.ts`): from the admin area before the game, into
  any land as a nameless guest of a chosen calling and level. Its things live under `glimmerholt.*.wanderer` on the
  device, are cleared at each visit and never reach the server.
- **Wild game**: camps with `wild: true` (`WILD` in `src/combat.ts`: deer and sabercats all over the glade) have no
  place on the map. They stand last in `CAMPS` so every other creature keeps its number.
- **Cave detail** (`boulders` in `src/warren.ts`): every warren that is not `tidy` gets broken rock laid over its smooth
  skin (instanced, flat-shaded: boulders up the walls, rubble at their foot, an arch round the way out), clusters of
  crystals with a light each, and dry roots. `wallAt` gives the skin's height at a spot for anything that has to sit on it.
- **Market stalls carry wares**: a `stall` prop says what it `sells` (`fruit`, `greens`, `bread`, `cloth`, `pots`,
  `herbs`), and `wares` in `src/stall.ts` lays that on it as one mesh with a colour at each corner, with a rail, a
  lantern and its light. A stall without `sells` stays bare. The buyer's side is the stall's own -z.
- **Creatures walk by their speed**: the fight loop tells a shape how fast it is going (`speed` in `Pose`,
  `src/beasts.ts`: a calm stroll is 1.1 m/s). `Gait` in `src/gait.ts` turns that into a walk or a trot for four legs,
  with planted feet that do not slide; the deer, the wolf and the sabercat use it. A shape that moves by itself sets
  `strides`, and the fight loop then leaves out its own bobbing. Every creature is to walk (rule in `AGENTS.md`).
- **All animated things on one page**: `_automatic_testing/animations.html` on the dev copy shows every creature,
  the elf's movements and a few effects live, with switches for standing, walking, running, attack and hit. A new
  kind in `BEASTS` appears there by itself.
- **What a kind can do beyond walking up and biting** is three fields of `KindOf` (`src/beasts.ts`), heeded in the
  fight loop (`src/combat.ts`): `shoots` (metres: it stops within 85 % of that, draws and shoots; `loose` sends the
  arrow that everyone sees, the Robber Archer), `swims` (it lives where its pool is `SWIM.deep` deep, lies
  `SWIM.under` below the surface, takes only who stands in the water and lets go of whoever leaves it; `floorAt`
  says what a creature stands on, the Reed Lurker) and `as` (a quest for that other kind counts it: an archer is a
  robber). The pose is told `aim` while a shooter stands with its prey in its sights.
- **The minimap names the land** on a tag at its lower rim (`#minimap-name` in `index.html`, `.minimap-name` in
  `src/style.css`, filled by `nameLand` in `src/maps.ts` from `LANDS[zone].name`). A new land needs nothing for it.
- **People without a part carry no name** (`hasPart` in `src/village.ts`): no quest to give or take in, no wares,
  no trade to teach, no inn, no place in `MENDING` means neither name nor trade over the head. Whoever is given a
  part gets both by itself.
- **Nothing a quest needs may stand on the Willow Road's eastern rock**: `roadHeight` raises it from x = 116 on and
  `cave` (`src/trees.ts`) stands a cliff before it. `bun _automatic_testing/road/check.ts` finds what stands on
  ground nobody can reach, `bun _automatic_testing/road/rock.ts "x,z;x,z"` what lies under rock. The eighth pale
  root is up there on purpose.
- **A creature's attack sound** is `voice` in `BEASTS` (`src/beasts.ts`), played by `cue` in `src/audio.ts` at each
  bite; a kind without one growls. Every animal is to have its own (rule in `AGENTS.md`); so far the crow, the hare and the wolf (`caw`, `squeak`, `bark`, made in the browser), the
  sabercat (`snarl`, three takes in `public/audio/snarl-*.mp3`) and the spiders (`spider`, and `spider-queen`: the same
  clip played slower and so deeper) have, and since 2026-12-29 the boar, bat, brute, wisp, sludge, troll, harpy, bear, lurker and archer
  (made in the browser) and the rats (`rat`, `matron`: `public/audio/rat.mp3`, the Matron an octave lower). The names
  are the type `Voice` in `src/beasts.ts`.
- **Stairs into the ground** (Amberford's way down to the cellars): `STAIRWELLS` in `src/townplan.ts` says where a
  well lies; `stairDepth` puts its floor under the ground in `townHeight`, its rails are `WALLS`, and its spot is kept
  level and clear of trees and lamp posts. `src/town.ts` cuts a hole for it into the lawn (the grid's lines are pulled
  onto the well's edges) and into the sheet of water, which lies under the whole town, and builds `stairwell` from
  `src/townparts.ts` into it. The door spot in `DOORS` lies at the foot of the stairs. Another well is another entry
  in `STAIRWELLS` and a door; they all go down towards -z so far.
- **Bow, arrow and quiver** are `longbow` and `quiver` in `src/arms.ts`; the bow's string is laid anew whenever it is
  drawn (`draw`), with an arrow on it.
- **Sword and shield** are built in `src/arms.ts` (`sword`, `shield`: a few meshes each, joined by material, the
  materials shared by all figures) and put on the figure by `wield` in `src/ranger.ts`. Every sword and every shield in
  the bag shows as that one shape. The other weapons are still plain shapes inside `wield`.
- **A bird's wings are heard**: a `Beast` may count its wingbeats in `flaps` (the crow does); the fight loop plays
  `audio.flap` for each new beat of a bird within twelve metres.
- **The homestone** is in every bag from the start (handed out in the `Bag` constructor, also to characters from
  before). It leads to the stone ring of the glade until an innkeeper has made an inn the character's home.
- **Creatures with a file of their own that are no skin**: the spider (`src/spider.ts`: eight legs whose feet are
  planted and whose knees follow, also the queen), the grave wisp (`src/wisp.ts`), the cellar sludge
  (`src/sludge.ts`, a ball whose points are moved every frame). People among the creatures (robbers, the Cellar
  Brute) are the players' own figure through `humanoid` in `src/beasts.ts`, which can also make one bigger and
  broader; the old block shapes (`fourLegs`, `twoLegs`, `flyer`, `blob`) are gone.
- **Skinned creatures**: the sabercat (`cat` in `src/sabercat.ts`), the wolf and the boar (`src/wolf.ts`,
  `src/boar.ts`, built like the cat; `plant` in `src/loft.ts` keeps their feet on the ground), the bat (`src/bat.ts`), the
  Moss Troll (`src/troll.ts`, two legs on a `Gait`, a club in the fist), the Gale Harpy (`src/harpy.ts`, upright
  in the air, flat feathers made by its `quill`), the Dusk Bear (`src/bear.ts`, built like the wolf) and the Reed
  Lurker (`src/lurker.ts`, a pike whose spine lies at nought), the
  hare (`src/hare.ts`), the crow (`src/crow.ts`) and the rat (`src/rat.ts`, also the Cellar Matron)
  are one skin over a skeleton, lofted from rings that each hang on one or two bones. Both build it with `skinOver`
  in `src/loft.ts` (`loft` for a piece of skin, `build(flat)` for the mesh and its bones; the rat is rounded, the cat
  faceted). The other four-legged kinds are still built from separate shapes (`fourLegs`). The test page
  `_automatic_testing/beast.html?kind=rat` shows a creature in five views and seven poses (`cols`, `rows`, `cell`,
  `far`, `at` pick and zoom) and leaves the lowest and highest point of each posed skin in `window.reach`.
- **Water can be waded and swum**: `waterLevel(x, z)` in `src/world.ts` gives the surface over a spot (the glade's
  pond, the road's pools via `roadWater`, Amberford's `WATER_LEVEL`); the water is as deep as `groundHeight` lies under
  it. A figure that steps off the land is `wet` (`wetAt` in `src/main.ts`), wades on the bed, and from chest depth is
  carried (`standing` gives its feet and how far it is `afloat`; `swim` in `src/ranger.ts` is the stroke and treading
  water). `groundHeight(x, z, true)`, `townHeight` and `townWalkable` with `afloat` are for someone in the water: a
  bridge or stepping stone does not lift them and parapet walls do not stop them. Other players' figures work it out
  from their place, nothing travels. New water needs a level in `waterLevel` and ground that dips under it.
- **Relief**: the road's meadows roll (`roll` in `src/lands.ts`, level round `ROAD.places`, `props` and `waters`),
  Amberford's lawns swell (`swell` in `src/townplan.ts`). The floors of the caves are still flat.
- **Cobbles** (`cobbleTexture` and `cobbleRelief` in `src/textures.ts`): two layouts, `'coursed'` (cut stones in
  courses) and `'natural'` (stones as found, fitted to each other), each as a picture and as a bump map of the same
  layout. The picture is see-through in degrees (joints, and each stone by how firmly it sits), which a paving with
  `alphaTest: FRAYED` and the `vergeOver` picture as `alphaMap` turns into an edge that wanders and frays; a solid
  material ignores it. Amberford's ways, squares and bridge decks use them (`looks.cobbles` in `src/town.ts`; one
  tile is 3.2 m). Terrace, pavilion floors and the fountain's foot keep `looks.paving`, whose shapes have no
  fitting `uv` for a pattern. See the rules for ground, ways and bridges below.
- **Stone** (`stoneTexture` and `stoneRelief`): one painter, `dressStone`, makes both, so the bump lies over the
  picture. Every stone look descends from `kit.stone` in `src/world.ts` and carries both.
- **Climbing roses** are a painted strip (`roseTexture` in `src/textures.ts`, laid by `vine` in `src/townparts.ts`:
  bent round a column or tower, flat on a wall), not shapes.
- **Shadows and lamplight on the ground are painted, not worked out** (`src/shade.ts`): `shadeOver(size)` takes what
  stands in a land as plain shapes (`block` for a house, `round` for a crown or dome, `pool` for a lamp), paints two
  pictures once, and `apply` lays them on a ground material as `aoMap` and `lightMap`. The ground's `uv` must run
  once across the land; a ground with its own texture carries that as `uv1` (the town's paving). Shadows fall
  south-east, as the moon light in `src/world.ts` shines. Amberford uses it (`dusk` in `src/town.ts`); its air in
  `LANDS` is dark so lamps and windows carry the scene. There are still no shadow maps anywhere.
- **Beyond a land's rim** (`src/horizon.ts`): two lines of pale mountains and long clouds with fog off, added to
  Amberford as `beyond`. They are sized to look over the rim of hills (`src/rim.ts`). Where the rim is open to
  water (`shore`: Amberford's river in the south), a wooded far shore with lit windows and mist stands in front of
  them, and the land's water sheet has to reach it.
- **A figure's body is about 77,000 triangles.** It is skipped when out of view through a fixed `boundingSphere`
  (`src/body.ts`); before that a town of 50 people drew 4 million triangles a frame wherever one looked.
- **Doors and fires are heard**: going into or out of a land marked `house: true` in `LANDS` (the inn) plays
  `audio.door()`; `fires(zone)` in `src/lands.ts` lists where fire burns (props of kind `fire` and `forge`, and the
  inn's `HEARTHS` from `src/tavern.ts`), and the frame loop feeds `audio.hearth()` the nearest one's distance.
- **Camera in the inn**: its walls are thin and stand on the walkable edge, so there the camera stays 0.45 m inside
  them and rises over the walker instead of keeping its arm's length (camera block at the end of the frame loop).
- **Continue playing** (`drawContinue` in `src/main.ts`): the main menu's first button goes straight back into the
  character played last on this device. `touch` in `src/roster.ts` keeps its `played` time and party size current
  every 30 seconds and when the page is left; both live in the roster on the device, not on the server.
- **Amberford is a town on water** (rebuilt 2026-12-28). Its shape is plain numbers in `src/townplan.ts`: the lake
  with its island and islets, the river, the channel and the stream (`shore(x, z)`: above nought on land, below in
  water), the bridges and landing stages (`DECKS`), the ways, the pavilions, the Town Hall's terrace, the walls a walker
  cannot cross (`WALLS`), and from those `townWalkable` and `townHeight`. `src/town.ts` raises it (ground with the
  lake's bed, one sheet of water, paving, trees, lamps, lilies, drifting lights, falling leaves) from the parts in
  `src/townparts.ts` (`bridge`, `townHouse`, `townHall`, `pavilion`, `fountain`). Houses, people and props stay data in
  `src/lands.ts` (`TOWN`) and `src/story.ts`. `bun _automatic_testing/town/check.ts out.ppm` checks that every person,
  quest spot, trade spot, door and house stands on ground a walker can reach, and draws the plan. Move something in
  town, run it. The inn keeps its old spot (26, -24): its front and porch (`src/tavern.ts`) are built for it.
- **A land's own life and sky**: `tickLand` in `src/lands.ts` runs a land's per-frame things (set with `lively`), and
  `Air.heaven` gives a land its own sky colours; `world.enter` applies them.
- **The map is drawn from the start** (`veilOf` in `src/maps.ts`): what was not walked yet shows as a sketch in ink
  on old paper, made once from the land's full picture; walking colours it in (`seenOf`, a grid per open land, saved
  inside the `map` kind). Under ground, unfound chambers are a faint sketch.
- **Creatures by rule** (`HERDS`, `ROOM`, `STROLL`, `SIGHT`, `PACK` in `src/combat.ts`; Antonia, 2026-12-28: "you
  stack mobs too close together, this needs to be a general rule"). Room comes first, numbers second: each creature
  keeps room to itself and no two make their homes nearer than both rooms together, so two that attack are 22 m
  apart in open land, 9 m in a camp marked `close` (people round their tents: the robbers), 8.5 m under ground,
  and tame ones 12 m. A camp that has no room left holds fewer; the aim is four times a kind's largest quest (twice
  for elite kinds, two and a half times in a close camp, one stays one). Calm creatures stroll only a few steps from
  home and never through a chamber's middle, hostile kinds notice a walker from 6.5 m and at most two are after one
  walker by sight, they keep off ways and away from people (`roomFor`). Nothing is drawn beyond 46 m or named
  beyond 20 m (`SEEN_FROM`, `NAMED_FROM`). Deer and sabercats are sprinkled over the glade and the Willow Road
  (`WILD`, `WILD_ROAD`). Screen every land after touching camps: in the dev copy `glowmereFoes()` gives every home.
  Creatures keep away from where people live (`havens` and `sheltered` in `src/combat.ts`): the glade's village as
  a whole (62 m round its middle), elsewhere 20 m round every house and 18 m round every person. Nothing that
  attacks on sight lives or strolls there.
  Being left alone and let go (`refuge`) holds in a city only, that is the glade's village: not under ground and not
  round a lone house or person, where the rings only keep creatures from living there (Antonia, 2026-12-28: "it only
  applies to cities"). A creature that was struck (`provoked`) fights back wherever its attacker stands.
  Any change to camps or this rule changes the creatures' numbers: bump `PROTOCOL` (12 now) and restart the servers.
  A kind added later gets its camp at the very end of `CAMPS` (the troll and the harpies of the Willow Road).
- **Painted maps**: a land in `PAINTED` (`src/maps.ts`) shows `public/maps/<zone>.webp` instead of the drawn map, as
  long as the land's plan still has the mark the painting was made from (`planMark` in `src/lands.ts`; the draft page
  shows it as `window.mark`). The sketch of unwalked land is made from the painting by the same code. Every land's map
  is to be painted, but only once its plan is relatively final (see `AGENTS.md`, which also holds the art direction
  for every agent: read it before building creatures, lands or maps). Amberford's was painted by an image model from
  the exact plan that `_automatic_testing/town/draft.html` draws (open it on the dev copy, save `window.draft`), then
  `python3 -I _automatic_testing/town/paint.py <painting.png> public/maps/town.webp`, and its mark goes into `PAINTED`.
  If the town's plan changes, the drawn map shows again by itself until the map is painted anew.
- **Amberford's lawns swell** (`swell` in `src/townplan.ts`); whatever needs level ground says so in `LEVEL`.
- **Amberford is uneven and close-built** (2026-12-28, Antonia: less regular, everything closer together). The
  island's bank and the width of the water round it are two tables in `src/townplan.ts` (`ISLE_RIM`, `STRAIT`, one
  value every twelfth of a turn, joined by `ring`): the island is wide towards the Town Hall and the inn and drawn in
  on the north and west, the strait is 9 m in the east and up to 25 m in the west. The banks are turned against each
  other, so no bridge lies on another's line, the river runs at a slant, and the land reaches 132 m (`TOWN_REACH`,
  `zoneDisc` in `shared/protocol.ts`), not 160. The numbers were made from the old plan by
  `_automatic_testing/town/tighten.ts`, which also moved every house, person, prop, quest spot and node; it keeps
  the old files in `_automatic_testing/town/before/` and refuses to write over a file someone else changed.
- **Low walls can be jumped** (`WALL_HIGH` and `townWalkable(…, feet)` in `src/townplan.ts`): a bridge's parapet or
  the terrace's rail stops a walker, but not one whose feet are as high as its top in the middle of a jump. Where the
  floor ends under a walker (`drop` at the end of `steer` in `src/main.ts`), they fall instead of dropping at once,
  and nobody counts as in the water while still in the air over it.
- **The plain attack stays on** (`PLAIN`, `onward`, `next` in `src/combat.ts`): the first skill of a calling, once
  used, goes on by itself against the chosen creature in every pause between skills (`use(skill, quiet)`),
  and ends when that creature has fallen or another is chosen: it never moves on to the next one by itself
  (Antonia, 2026-12-29). Any other skill pressed during the pause is kept in `next` and comes first. Escape or
  being beaten ends it; its button carries `skill-on`.
- **Creatures are on no map** (since 2026-12-28): neither as dots on the small map nor under the pointer.
- **Mending one character's saved game** (`src/amends.ts`): a saved game lives on its player's device, so it is
  never changed in the database while that player is in the game. A correction is written into `AMENDS` (the
  character, the quests to take out, a last day) and carried out on that device, once, before the quest log is read.
- **The first attack shows the worn weapon** (`levelChanged` in `src/combat.ts`): its button carries the icon of the
  weapon in the hand, and its own with empty hands. The spellbook keeps the skill's own icon.
- **The bar is the player's to arrange** (`slotOf`, `seat`, `placeOf` in `src/combat.ts`): a skill dragged onto another
  place changes places with what stands there; the number keys use whatever stands in a place. The layout is kept as
  `glimmerholt.bar.<name>` (kind `bar` in `SAVED_KINDS`). A new skill takes the place its `key` names, or the first
  free one; a calling may have at most `BAR_PLACES` (8) skills at once, the bow's arrow included.
- **A weapon can stand in for the first attack** (`first: true` on a skill, `stands` and `plain` in `src/combat.ts`):
  whoever wears the Bramble Sling has Sling Stone (18 m) in the place of their calling's first attack, and that is
  then the plain attack that stays on.
- **The priest** has four attacks of seven skills since 2026-12-28: Smite, Sear (level 2, burns on), Sunlance
  (level 5), Radiance. Skill icons are 160 px PNGs in `public/icons/<skill id>.png`; the three new ones were cut
  from `_automatic_testing/icons-new-sheet.png`, which also holds a fourth, unused one.
- **How long the fallen stay away** is one table (`LYING` in `src/combat.ts`): by whether the kind attacks on sight
  and whether it lives under ground. Calm kinds 30 s under the sky and 60 s under ground, hostile kinds 30 s and
  5 minutes, elite kinds 4 and 10 minutes, a quest's own creature 1 minute.
  Cellar rats are `tame`. A creature that was struck follows for 50 m (`LEASH_STRUCK`), one that only saw a walker
  for 24 m: that is what makes drawing a single creature down a corridor work.
- **No land is a circle on its map** (`coast`, `outline`, `sheetOf` in `src/maps.ts`): each open land's map has a
  coast that wanders in and out, never nearer than a walker gets. `sheetOf(zone).half` is the reach of the grid of
  walked cells and must not change (saved maps are kept by it); `wide` is how far the drawing reaches. The fringe
  beyond the grid always stays a sketch. A painted map is laid over the coast, on the old `half`.
- **Everyone speaks a greeting** (`GREETINGS` in `src/tongue.ts`, `greet` in `src/audio.ts`): whoever has no voice of
  their own says the elvish greeting that is shown, from `public/voice/hail-<f|m>-<n>.mp3` (Artlist voices Grace and
  Father Christmas, 2026-12-28), by the villager's body. A new greeting needs both recordings.
- **Kill quests say so**: their goals read "… slain" ("… defeated" for robbers), German "erlegt" / "besiegt".
- **The big map zooms out to the realm** (`realmPlaces`, `realmSheet`, `drawRealm` in `src/maps.ts`): one sheet of old paper with the sea hatched in, every open land as a plain tinted ground
  inside a pale band of shallows, a few signs in ink on it, and its name written across it (redone 2026-12-29, Antonia:
  the lands' own maps scaled down were too detailed). Lands joined by a gate lie against each other (worked out from
  `DOORS`); a land reached by a door with `ship` lies over the sea, `SEA_GAP` away in the direction `SAIL`, with the
  crossing drawn as a dashed line and a ship. A new land appears by itself; `REALM_LOOKS` gives it a tint and a kind
  of sign (`trees`, `willows`, `town`, `palms`), else it is woodland. A land nobody has set foot in keeps the paper's
  colour. The sheet is painted once and kept (`sheet`) until that changes. Pointing at a land lights it up and says
  how much of it is known (`walked`, `known`); a click opens that land's own map, also for a land the player is not
  in (`looking`, `shown`, `lookAt`), with the share discovered in its corner (`tally`). Insides are dots at their
  doors and open the same way. The realm is called Glowmere.
  The way between the levels is the genre's: the map opens on the land the player stands in; its head shows the path
  (`crumbs`: Glowmere › land › inside), each earlier step a button back to it; a right click on the map or the wheel
  goes back one step (`up`); a click on a land or a door's dot goes in. The big map has no zoom buttons.
- **Quest creatures wake for whoever hunts them** (`hitFrom` and the `called` field in `src/combat.ts`): only the
  leading game can wake a `wakes` kind, and it knows its own player's quests alone, so every other game that has the
  quest running sends a `hit` of nought for it, which the leader takes as a call. Such a creature is back a minute
  after it fell (`LYING_QUEST`).
- **Nobody stands in rock** (start of `steer` in `src/main.ts`): under ground a walker found outside the walkable
  floor is set on the nearest floor, and an obstacle's push that would carry a walker through a wall is undone.
- **The cave's rock face stands on `CAVE_LEVEL`** (`src/world.ts`), not on the ground at the cave's middle, which is
  the top of the cliff that `src/ridge.ts` raises over it.
- **A quest's gift can differ by calling** (`gift` as four ids and `giftOf` in `src/quests.ts`): the Spider Queen gives
  a staff to mage and priest, a blade to the warrior, a dagger to the rogue. Whoever still holds another calling's
  version gets their own for it when the game is entered (`bag.exchange`, in `src/main.ts` after the bag is made).
- **In Amberford water stands only where the plan has water** (`waterLevel` in `src/world.ts`): on dry land there is
  none however deep the ground goes, or a walker on the stairs down to the cellar (`STAIRWELLS`) would swim.
- **All quests at a glance**: `docs/quest-mindmap.html`, a local page made from the game's own quest data (194
  quests by branch and chain on 2026-12-29). It does not update itself: after adding quests, make it again with
  `bun _automatic_testing/quest-mindmap-dump.ts <quests.json>`, then
  `python3 _automatic_testing/quest-mindmap-make.py <quests.json>`. The script stops if a quest has no place in
  `BRANCHES`: a group that shares a prefix gets one with `rows=chains('<prefix>-')`, which lays it out by what each
  quest comes after; the older branches are laid out by hand.
- **The gate of Amberford** (`src/citygate.ts`, the prop `citygate` in `ROAD.props`, `CITY_GATE` and `BEYOND_GATE` in
  `src/lands.ts`): at the road's south end stands a gatehouse with a pointed archway, two towers and a curtain wall
  that runs into the hills. Nothing of the town is built behind it (Antonia, 2026-12-29: a made-up town there
  looked wrong; show the gate only). The ground behind the gate is level and treeless; nobody walks there: the
  door lies in the archway, so stepping into it loads Amberford.
- **Fishing has no spots** (`fish` in `src/main.ts`, `FISHING` in `src/trades.ts`): whoever has learned it clicks the
  rod in the bag while standing at any water; the line goes into the nearest water that is deep enough.
- **A quest can belong to one calling and can come round daily** (`calling`, `daily` in `src/quests.ts`). The priest's
  line (thirteen quests `vigil-*` in `src/story.ts`, from level 10) uses both, and two things only a priest can do:
  a thing with a `rite` counts when its skill is cast at it, and the people in `MENDING` count when a healing
  skill is cast beside them (`rite` in `src/main.ts`, told by `host.cast` from the fight code). Until Antonia
  releases it, its first quest is only offered on the development copy (`import.meta.env.DEV` in its `level`).
  Test aids there: `glowmereVisit(zone, level, calling)` and `glowmereLog()`.
- **Worn gear shows on the figure** (2026-12-29): `attireOf(worn)` in `src/bag.ts` says what a figure in this gear
  shows, and `clothe` in `src/main.ts` puts it on: the player's own figure, the character sheet's and other
  players' (who are told the worn item of every slot as one line, `gearLine` / `wornFrom`). Painted on the body
  (`bodyMap` in `src/body.ts`): tunic, boots, wraps, a sash in place of the tunic's belt, glove cuffs, leggings,
  the charm, and the cord that holds a cloak round the neck (it lies on the skin like a necklace: Antonia,
  2026-12-29, a ring that stood off the neck looked wrong). Shapes of their own (`src/attire.ts`, hung on by `adorn` in `src/ranger.ts`): a cloak whose cloth is laid anew each frame (`hang`) and
  whose hood lies thrown back as draped cloth with an open rim (`hood`, not a ball), a lantern with its own light in the hand that holds no weapon, a ring,
  a circlet or a helm, the forked sling; a staff item may name its own wood and light (`make`). An item's look
  is its `colour` (and `helm`, `make`, `carried`) in `ITEMS`; a worn piece without a colour shows in the plain
  one of its slot (`PLAIN`). The figure holds its weapon in its left hand: `limbs[1]`, at +x. New gear for a
  slot where nothing is worn is put on at once (`Bag.add`). Test page: `_automatic_testing/gear.html?body=0&calling=2&worn=hooded-cloak,cord-sash,…&run=14`.
- **Loading pictures** (`curtain` and `sceneOf` in `src/main.ts`,
  `public/loading/<forest|city|cave|tavern|sea|isle>.webp`): a door first puts up the picture of the land it leads
  to, waits until that is on the screen, and only then takes the step, so the pause while a land is built lies
  behind the picture (`travelling` holds the walker meanwhile). A new kind of land needs a picture and a line in
  `sceneOf`. A picture that shows one named town carries that town's name (Antonia, 2026-12-29): `SCENE_TOWNS` in
  `src/main.ts` says which (Amberford on `city`, Pirate Cove on `isle`), the name comes from `LANDS`, and
  `clothRibbon` in `src/ribbon.ts` draws it as a small waving ribbon of cloth in the lower left corner (the
  drawing's parts and colours stand in `index.html`, its size is the font size of `.loading-name`), lettered in
  Uncial Antiqua (`@fontsource/uncial-antiqua`). She wants it small, rounded and clothlike, not a stiff bar.
- **The stone ring's floor is paved** like the glade's ways (Antonia, 2026-12-29): `stoneWays` in `src/paving.ts`
  takes round `places` (a middle and a radius) beside the straight ways, and the glade names one, `RING_FLOOR` in
  `src/world.ts`. Its edge wanders and frays as a way's does. Another round paved place is another entry there.
- **One world under every map** (Antonia, 2026-12-29: two large continents, a starting land for every people,
  the pirate town "just a tiny corner of a continent with 27 more areas", every area with its levels; and "make sure
  it really is consistent that every piece of land makes sense to be part of the continent in that area").
  `src/worldplan.ts` is the world as data: `MASSES` (a coast as a ring of points, and its areas row by row from
  the north, each with name, levels, ground, and where it applies the people that sets out there, a city, and
  the game's `lands` that lie in it). The western continent is Tideworld (her name), the Lantern Isle belongs to
  it (`of`), the eastern one is Emberreach. Areas find their places by themselves (`world()`); one that names
  `at` stands there, `slight` makes it a small corner. Only areas with `lands` exist in the game (the Lantern
  Isle with the three elven lands, the Hook Coast with Pirate Cove); the other 55 are planned, and their names
  are proposals she has not confirmed.
- **Every land has one place in that world**: `METRES` (10.5 m to a unit of the world's sheet) and an area's
  `heart`, where the first of its open lands lies; the others follow from there by their gates, so a land added
  later moves none of them (`groupOf`, `unitOf`, `unitAt` in `src/maps.ts`). All maps are drawn from it, so they agree: the world's sheet and a sheet for each continent
  (`buildAtlas` in `src/worldmap.ts`), the sheet of a region (the old "realm" sheet in `src/maps.ts`: the area
  the looked-at land lies in, its own coast and neighbours from the world plan under the lands, named after the
  area, never "Glowmere"), and a land's own map, which shows the world round the land instead of a dark void
  (`atlas.ground`). The steps in the map's head are world, continent, region, land, inside; a right click or
  the wheel goes up one step; on the world's sheet a click leads to the continent and nothing nearer. A ship's
  way is drawn from the real piers (`sailings`) and runs off a region's sheet towards the other harbour.
  `bun <scratch>/world-fit.ts`-style checks: every land's rim must lie on its own region's ground (`areaNear`)
  and the ship's way over water (the Sheaflands and their granary, added by another session on 2026-12-29,
  were entered that way). A new land needs its region's `lands` entry (and a `heart` if it is the region's first),
  or its map has no surroundings and it is missing on its region's sheet; a new region is an area with `lands`. A new area needs its German name in `src/de.ts`; a
  city keeps its name.
- **Every map has two layers: a concept and, where there is one, a painting** (Antonia, 2026-12-29: "a concept map
  that is generated, and then the generated concept map is the fallback for when there's no pretty image"). The
  ground of a sheet is its concept, drawn by code from the plan, or in its place a painting made from that
  concept by an image model. Over either the game writes what it knows: borders, names in the player's
  language, levels, cities, ships' ways, the ways in to what is under ground, the player. So a painting carries
  no lettering, and a sheet that is not painted, or whose plan has changed, shows its concept by itself. For the
  world's sheet, the continents' and the regions': `PAINTED_SHEETS` in `src/worldmap.ts` (id and mark; ids
  `world`, `tideworld`, `emberreach`, `region-the-lantern-isle`, `region-the-hook-coast`), the picture is
  `public/maps/world/<id>.webp`, the mark is `sheetMark` in `src/worldplan.ts` (the stretch shown, the coasts
  and areas in it, for a region also where its lands lie). To paint one: in the development copy
  `glowmereMapDrafts(1536)` gives every sheet's concept without lettering and its mark (`glowmereMapDrafts(1536,
  true)` saves them as files; the last export lies in `_automatic_testing/world/drafts/` with `marks.json`),
  an image model paints it square and edge to edge, `python3 -I _automatic_testing/world/paint.py <painting>
  <id>` puts it in place, and its mark goes into `PAINTED_SHEETS`. On a painted world or continent, areas the
  player has not seen lie under a wash of paper. Lands have had the same since Amberford (`PAINTED`, "Painted
  maps" above). Tested 2026-12-29 with a recoloured stand-in in place of a painting (shown under the lettering,
  aligned, pointing works; a stale mark falls back and does not even fetch the picture). The first real one is
  the Lantern Isle (`region-the-lantern-isle`, painted 2026-12-29 by OpenAI's gpt-image-2 from its concept as
  the seed image, square, 1024 pixels, one generation; the prompt asks to keep the geometry exactly and for no
  lettering, compass or frame, and the result lay on the concept's lines within a few pixels; source and an
  overlay in `_automatic_testing/world/painted/`). On painted ground the game writes names in full ink with a
  pale glow behind them. In the concept a land has no line round it (she disliked "circles around every
  land"): each is a soft patch of its own ground on its region's.
- **A place's levels are shown against the player's own, by colour** (Antonia, 2026-12-29): grey where no kill
  teaches anything any more, green for the right range, yellow a little above (much to learn, a real risk), red
  "don't even go there", a skull where one blow fells the player. The rule is `oddsOf` in `src/worldplan.ts`:
  grey from `OUTGROWN` (5) levels above a place's highest level, which is the number the fight uses for
  experience too; else by how far the place's lowest level lies above the player: yellow from 2, red from 5,
  skull from 10. `ODDS`, `oddsLook`, `washOf` and `skullAt` in `src/worldmap.ts`: an area pointed at on the
  world's or a continent's sheet is laid under a wash of its colour, with a skull on it where it is deadly; its
  card says the levels and what they mean in the same tone (a card's line can carry a `tone` and a `sign`:
  `TipLine` in `src/tip.ts`, classes `tip-odds-*`); the level numbers printed on the sheets are in the same ink.
  A land on a region's sheet does the same with the levels of the creatures that live in it (`levelsIn` in
  `src/combat.ts`, without creatures that only wake for a quest); a land where nothing lives says no level.
- **Pirate Cove was called Brinehook until 2026-12-29** (Antonia: "rename ... to something more piraty", and
  after an hour as Cutthroat Cove, the agent's proposal: "why don't we just call it Pirate Cove?"). The name is
  hers. The zone stays `isle`, its quests `isle-*`. It is a town on
  the Hook Coast of Tideworld and no island of its own: the island it stands on lies off the coast's corner with
  open sea to the north and west, and to the east and south the continent across a channel some fifty metres
  wide (`MAINLAND`, `mainlandShore`, `mainlandHeight` in `src/isleplan.ts`; `mainland` in `src/isle.ts` raises
  its beach, jungle and hills, about 41,000 triangles, nobody walks there). The Neck, a bar of sand from the
  island's south-east shore (`NECK`, `neckAt`), leads over and is shut by the Landward Gate (`landwardGate`),
  where the way inland will open once the next land exists. Nobody gets behind the gate (`pastGate` in
  `isleWalkable`; walked and swum against on 2026-12-29). The town's own map shows channel, mainland, Neck and
  gate (`isleSea` in `src/maps.ts`). The next land of the Hook Coast goes behind that gate.
- **Under ground a chamber holds at most three creatures that attack on sight** (`DEN_MOST`, `dens` in `settle`,
  `src/combat.ts`); tame kinds and the tunnels between chambers are not counted.
- **Amberford has the same gatehouse on its own side** (the same prop `citygate`, `TOWN_GATE` and `GATE_GAP` in
  `src/townplan.ts`): turned so its banners look into the town, the hills open behind it, the door in its archway.
- **Every calling has a quest line of its own** (2026-12-29; `weave-*` mage, `oath-*` warrior, `vigil-*` priest,
  `hush-*` rogue in `src/story.ts`, each from level 10 to 17, a trial that wakes for its own quest, a weapon at
  the end and a daily round). What makes them differ is what a quest thing asks for (`THINGS` in `src/story.ts`):
  `rite` (a skill worked on the thing: any calling's, since `use` in `src/combat.ts` asks `host.riteSpot` and
  gives a spell or a blow to a thing when no creature is in reach; how near is `riteReach` in `src/main.ts`),
  `inOrder` (its spots count only in their order), `unseen` (taken only from out of a rogue's Vanish), `needs`
  (worked only by whoever carries the item the quest handed out: `carries` on the quest, given when it is taken
  and taken back at the end). `BESIDE` lists people a skill is worked beside (Mend, Taunt, Vanish, Heal). The
  rank under the name comes from `RANKS` in `src/main.ts` and needs its German pattern in `src/de.ts`.
- **How the lines were written**: skeletons and texts are kept in `_automatic_testing/goal/` (not in git):
  `WRITERS.md` is the brief for whoever writes quest prose, `spec_*.py` hold each line's skeleton, `*.texts.json`
  the prose in both languages, `spots*.ts` snap intended places to reachable ground, `merge.py <line>` writes a
  line into `story.ts` and `de-story.ts`, `validate.ts` checks people, chains, goals, rewards and German.
- **Beyond the sea** (2026-12-29): three lands after `inn`. `sea` is the Crossing: the deck of the Brine Lark
  (`src/ship.ts`, `raiseCrossing` in `src/isle.ts`) is its only ground; whoever boards (a door with `ship: true`,
  from level `level`, at Amberford's eastern landing stage and at Pirate Cove's pier) sails for `VOYAGE` seconds
  and is put ashore on the other side (`voyage` in `doors`, `src/main.ts`). `isle` is Pirate Cove, a pirate town
  on an island: its shape is numbers in `src/isleplan.ts` (`isleShore`, `isleHeight`, bay, lagoon, crag, pier;
  swimmers are held near the coast by `isleCurrent`), `src/isle.ts` raises it (sand, palms, plank houses in
  `SHACKS`, the Light, the wreck, the shrine, a low sun), its plan `ISLE` in `src/lands.ts` gives ways, houses
  and props to the map and the creatures. `grotto` is the Drowned Stair, a warren (`GROTTO`). Their air is
  `SUNSET`. Creatures: crab and monkey have shapes of their own (`src/crab.ts`, `src/monkey.ts`), the rest are
  existing shapes in new colours (`BEASTS`). Twenty-six quests `isle-*`, the first from Tilda Reed in the inn.
- **A land's name on its map is a ribbon** (`ribbon` in `src/maps.ts`): gold capitals on a band with two swallow
  tails at the foot of the big map, drawn over everything else. Amberford's quarters are still written in ink.
- **A land ends in hills, not at an unseen wall** (`src/rim.ts`): `rim(x, z, radius, gates)` pulls the ground up to
  some thirty metres from eight metres inside a land's edge, and `steer` in `src/main.ts` takes no step that climbs
  steeper than `TOO_STEEP`. A walker stops about six metres short of the edge. The glade, the Willow Road and
  Amberford have it (`groundHeight`, `roadHeight`, `townRim`); Amberford's is open along the river. There the
  current holds a swimmer in instead (`stemmed` in `src/townplan.ts`): the further out, the less headway. A gate on the rim
  is named in `gates` and stays level. Nothing that must be reached may stand in the last twelve metres, and any new
  slope on a walkable route has to stay below `TOO_STEEP`.
- **Great trees are rooted** (`rooted` in `src/trees.ts`): a giant stands at the lowest ground under its wide foot, so
  on a slope no part of it hangs in the air.
- **A villager keeps facing the player** after a talk for as long as the player stays within 7 m (`attending` in
  `src/main.ts`), not only while the talk window is open.
- **The casting bar** (`#cast`) is a child of the action bar, so it always sits centred just above it.
- **Playing on a tablet** (`src/touch.ts`, `body.touch` in `src/style.css`; made whole on 2026-12-29 for the iPad): a
  thumb stick, and three round buttons for jump, next target (Tab) and use what is near (E); one finger on the
  picture turns the view, two zoom it. What has a card and acts on a click (a bag's tile, a worn slot, a ware)
  is described with `twice` (`describe` in `src/tip.ts`): a finger's first tap shows the card, the second acts.
  A window that opens over the stick or the buttons hides them (`:has()` rules). Small buttons grow under
  `body.touch`; on a touch screen narrower than 70rem the root font size shrinks so the bar fits (everything is in
  rem). The picture is drawn at a pixel ratio of at most 1.5 there. The page can be put on the home screen
  (`apple-touch-icon.png`, the `apple-mobile-web-app-*` metas) and then opens without the browser's bars. Rule:
  nothing may need a key, a right click, a wheel or hovering alone; every such thing needs a button or a tap too.
  Test with touch emulation over CDP (`Emulation.setTouchEmulationEnabled`, `Input.dispatchTouchEvent`), not with
  mouse events: only then `(pointer: coarse)` matches and pointers are of type `touch`.
- **Gear wears and merchants repair it** (since 2026-12-29): `wear` in the bag's saved state says how worn each kind of
  gear is (by item id: two pieces of one kind share it). `bag.scuff('strike' | 'bite' | 'fall')` is called from the
  fight (`scuffed` in `src/combat.ts`); the rates are `SCUFF` in `src/bag.ts`. A broken piece gives nothing in
  `bag.bonus`. Every merchant's window has `#shop-repair` (`bag.repairCost`, `bag.repair()`); a worn slot shows a
  `<progress class="slot-wear">` and `slot-frail` (amber) or `slot-broken` (grey, with a small anvil: never red, red
  means "not for you"). The panels are only told at every twentieth lost.
- **A merchant shows in red what the character cannot use** (`unfit` in `src/panels.ts`, class `ware-unfit`): so far a
  tool of a trade not learned and a rune with nothing to set it on. A new rule about who may use what belongs there.
- **The merchant's window** has one place and one size (`.bar .panel-shop` in `src/style.css`): just left of the
  screen's middle, as tall as the bag, which stands right of the middle while a merchant is open. It always shows
  `WARE_FIELDS` fields (`src/panels.ts`), the unused ones empty; more wares than fields scroll. Its height is the
  bag's: change the bag's rows and it has to follow.
- **Doors by hand** (`byHand`, `doorUnder`, `goThrough` in `src/main.ts`): a door into or out of an inside (a land
  with a warren on either side) opens to a click on it or to E from close by, and shows the door cursor (`door` in
  `pointsAt`); stepping onto it only says so. Gates between open lands are still walked through.
- In dev mode `window.glowmereMe`, `glowmereRenderer` and `glowmereScene` are there for tests and measuring.
- **Creature snapshots are sparse**: each row starts with the creature's index, only creatures of areas with a player
  in them are sent, at most 60 rows a message. `PROTOCOL` is 5; restart the game server after changing the protocol.
- Test characters on the dev copy (5197): `Prüfer` (mage, level 5), `Kriegerin`, `Priesterin`, `Diebin` (level 16).
  Their state is set through `localStorage` keys `glimmerholt.{bag,quests,at,trades}.<name>`.

## The humans and the Sheaflands (built 2026-12-29)

Antonia: "make a whole starting location for humans ... a little bit more about fields and corn, and maybe thieves
... the buildings should be more like stone buildings ... you can choose a human at the start, and the whole
thing". Humans are the second people a player can be. All names are proposals she has not confirmed yet.

- **A people is a choice of the creator** (`folk` in `src/creator.ts`, `choices.folk` in the protocol: 0 elf,
  1 human). Humans have the elves' body with small round ears, and only the skin and hair colours people have
  (`offered`, `HUMAN_HAIR`). What a people brings beyond its look is three things: where it sets out, wakes and
  comes home to (`hearthOf` in `src/main.ts`: start, the way it faces, the homestone's place, the land of its
  first loading picture), its opening (`OPENINGS[folk]` in `src/opening.ts`, with German in `src/de.ts` and
  recordings from `bun _automatic_testing/opening-voice.ts fable <name>`), and the words under its name
  (`human of the Sheaflands`, with its German pattern). A new people needs all three, a button title in the
  creator and a land to stand in. The interface says "character", not "elf", wherever it means the player's figure.
- **The Sheaflands** (zone `fields`, German "Die Garbenlande") lie beside the Willow Road: a plain gate beyond
  the end of the road's south-western side way (`FIELD_STILE` in `src/lands.ts`, a `late` prop, so no tree of the
  road moved) leads to the land's east gate. Its shape is numbers in `src/fieldplan.ts` (ways, the houses of the
  village of Wheelbrook, the ponds, the seven `FIELDS` with their crops, the small things, `fieldsHeight` with a
  ridge in the north-east and the rim's hills, `fieldsWater`); `buildOpen` in `src/lands.ts` raises it like the
  Willow Road, with what a farm land needs (`farmland`: pale pasture, soil under the fields from `fieldTint`,
  warm lamps, trees in harvest colours, no giant trees). Wheelbrook keeps its name in every language.
- **Humans build in field stone** (`src/stead.ts`): `stead(style, …)` builds a `cottage`, the reeve's `hall`, a
  `barn`, the water `mill` (its wheel turns), a round `tower` and the roofless `ruin` of the old granary, each
  joined into one mesh a material; `steadProp` builds `cross`, `trough`, `woodpile`, `scarecrow` and `hatch`. A
  house's front is its own +z; a place of the plan names its `style`, where its door looks (`face`) and how
  near its middle nobody is placed (`room`). Another town of men uses the same parts.
- **Crops** (`src/fields.ts`): every field is one instanced mesh of a small plant (corn, wheat, stubble, or the
  grey stalks of the blighted field), set in rows, ragged at the edge, kept off the ways; one `wind` uniform
  sways them. Nothing there stops a walker. The fields are drawn on the land's map (`CROP_INK` in `src/maps.ts`).
- **Its people, things and quests** are `src/sheaflands.ts` (`SHEAF_FOLK`, `SHEAF_THINGS`, `SHEAF_CHESTS`,
  `SHEAF_STORY`), spread into the lists of `src/story.ts`; their German is `src/de-sheaf.ts`, merged in
  `src/de.ts`. Twenty-two quests `sheaf-*`: the harvest, the village's small troubles, the Magpies on the
  ridge, the field the Dimming got into (with the elf Maerwen Ashlight), the cellars under the old granary
  (zone `granary`, a warren) with Mother Magpie, the harvest supper, and a letter to Amberford.
- **Two roads into one story** (`unless` and `counts` on a quest, `src/quests.ts`): `sheaf-letter` counts as
  `letter` when it is handed in, so the main story goes on for humans as for elves; each of the two is never
  offered to whoever took the other. Use the pair for every further people's last starting quest.
- **Its creatures** stand in `BEASTS` after all others, their camps (`CAMPS_FIELDS` in `src/lands.ts`) at the
  very end of `CAMPS`. Corn Weevil and Straw Hollow have shapes of their own (`src/fieldfolk.ts`) and voices
  (`chitter`, `rustle`); crow, hog, mastiff and grain rat are existing shapes in new colours; the Magpies are
  the players' figure in black and white (`MAGPIES`), the lookout shoots, bruiser and lookout count as
  cutpurses (`as`). The Harrowed One `wakes` for its quest; Mother Magpie is `elite`.
- **Farm folk do not greet in the elves' tongue** (`elvish` in the dialogue's host, `src/main.ts`): a human
  villager of the Sheaflands shows no elvish line, is chimed in instead of spoken, and parts with a plain
  goodbye (`PLAIN_FAREWELLS` in `src/tongue.ts`). The humans of Amberford still greet as the town does.
- **Two villagers must never share an id**: the second is found, clothed and greeted as the first (a carter
  called `jory` got the look and the zone of Amberford's fishmonger, a miller `brannoch` clashed with the
  sergeant). `bun _automatic_testing/fields/check.ts` looks for it; it also checks that every person, thing,
  chest and door of the Sheaflands stands on ground a walker reaches and that no hostile camp lies where
  people live. `bun _automatic_testing/fields/words.ts` checks that every text of the land has its German,
  `bun _automatic_testing/fields-spot.ts <zone> <x> <z> [reach]` lists what stands near a spot of any land.
- **Quest things** have two more shapes (`thing` in `src/village.ts`): `lantern` (a field lantern on a crook,
  lit when worked) and `ears` (a handful of grey ears).
- **The page's title** names the player and the land they stand in and follows them through every door
  (`retitle` in `src/main.ts`): "Name – Land – Glowmere".
- **A late prop keeps its spot clear** in any land `buildOpen` raises (`late` on a prop): it takes no part in
  the sowing of the trees, and a tree that would stand in it only loses its size.
- Not there yet: a build and advantage of their own for humans, voices for the villagers, an inn in
  Wheelbrook, walls of masonry in the granary cellars. Seen in the browser on the dev copy only; nothing of it
  is on the play copy or online.

## Rules for ground, ways and bridges (Antonia, 2026-12-28)

She approved these three in Amberford ("perfect - save this as rules"). They hold for every town and land built
from now on.

- **Cobbles follow the town's people.** An elven town paves with stones as they were found, each fitted to its
  neighbours (`cobbleTexture('natural')`); a town of men paves with cut stones in courses (`'coursed'`). Use these
  two from `src/textures.ts` with `cobbleRelief`; do not go back to plain blotched stone for anything that is
  walked on like a way.
- **Paving never ends on a cut edge.** Lay it wider than the way (`VERGE`) and let `vergeOver` in `src/shade.ts`
  say where it really ends: the edge wanders, the stones thin out one by one over trodden earth, and the ground
  shows in the joints (`alphaTest: FRAYED`).
- **A bridge is built like the houses of its town**: the same stone, the same metal, the same shape of arch and the
  same lamps. In an elven town that is pale stone with pointed openings framed in metal, a kerb with slender
  balusters under a metal rail and posts that carry crystals (`bridge(deck, looks, true)` in `src/townparts.ts`),
  also where a town of men would lay planks. Landing stages stay wood. A new style of town brings its own bridge.
- **Ways are a picture on the ground, not single stones** (Antonia, 2026-12-29, on the glade: "instead of real 3d
  this should be a texture like in the city, but more natural"). The glade's ways are laid by `stoneWays` in
  `src/paving.ts`: a photographed floor of rounded field stones she chose (`public/textures/glade-way.webp` and
  `glade-way-normal.jpg`, made from her pack by `python3 -I _automatic_testing/stone-way-make.py <material folder>
  <name> public/textures`, which lifts the stones to a pale warm grey, darkens the gravel to earth and writes an
  alpha that is full on the stones and faint between them), draped over the rolling ground in small squares
  (`drawnHeight` in `src/world.ts`: the height of the ground as it is drawn, not as it is walked), with the
  wandering, fading edge of `vergeOver(size, soft)`, so the stones thin out one by one. The picture lies askew to
  every way. The ground under the ways is tinted to trodden earth. The dice the old stones were placed by are
  still thrown as often (`cobbles` in `src/world.ts`), so the glade's plants stand where they stood. Another open
  land's ways are a call to `stoneWays` with its ways, its ground's size and its drawn height.
- **Nothing in a ruled line.** No way, bank, border or edge between two kinds of ground runs ruler-straight or
  stops in a hard cut. Let it wander by a hand's breadth or two and give it a band where one ground turns into
  the other. This goes with "Shapes: nothing perfectly regular as the norm" in `AGENTS.md`.

## Run

- `bun install`, then `bun run start`: web client on **5197** (Vite, `--host`, so other devices in the Wi-Fi can open
  `http://<this Mac's address>:5197/`), game server on **5198** (Bun WebSocket, bound to 127.0.0.1).
- No CORS settings: the browser only talks to 5197, Vite proxies `/ws` to 5198 (`vite.config.ts`).
- `bun run build` type-checks and builds.
- `bun run play`: the stable copy for playtesting, the built game on **5199** with its own game server on **5200**.
  It never reloads by itself; `bun run build` updates it (reload the page afterwards). It can run next to `bun run start`.

## Layout

- `shared/protocol.ts`: messages, limits (4 players, world radius, speed), name cleaning. Used by both sides.
- `server/index.ts`: seats, snapshots 12 times a second, drops steps that are longer than walking speed allows.
- `src/world.ts`: the glade, seeded so every device builds the same one. `src/audio.ts`: the score, played live in the
  browser (no files). `src/main.ts`: camera, input, greeting, HUD.
- Screenshots from browser checks: `_automatic_testing/` (the Playwright tool can only write below
  `game-dev/company/`, so the first ones are in `company/_automatic_testing/glimmerholt-*.jpg`).

## To-do and roadmap

Antonia asked for both on 2026-12-27. `docs/todo.md` collects what comes up while playing (open decisions, things built but not yet seen, what is next); `docs/roadmap.md` holds the larger plans. Keep both current: move finished items to "Erledigt", add every new wish.

Playing together: a quest step one player does (`step` message, relayed by the server) counts for every other player who has the same quest running. Creatures are still simulated per player.

Taking a quest is each player's own (since 2026-12-28, Antonia: "quest accepting should be individual"); the `take` message still exists in the protocol but nobody sends or heeds it. Handing in stays per player. Do not test with probes or test characters in the 5199/5200 world while Antonia is playing: their steps and takes reach her game.

Testing: use the development copy at http://localhost:5197/ (own server on 5198, own saves). It is a separate world from the playtest copy on 5199/5200.

Shared creatures (since 2026-12-27): the player with the lowest id leads the creatures (AI, health, bites) and sends a `foes` snapshot about eight times a second; the others mirror it and send `hit` for their own blows. Bites and falls travel inside the snapshot as counters. A page that was not reloaded joins with protocol version 1 and gets none of this (`PROTOCOL` in shared/protocol.ts).

Parties (since 2026-12-27, Antonia: "public, but joining doesn't auto-party", then: invitations like in the genre): one world for everyone (`MAX_PLAYERS`), parties of up to `PARTY_SIZE` formed by `invite` / `accept` / `leave`; the server keeps each player's `party` in the state. Quest steps and takes are relayed within a party only; creatures, hits and poses go to everyone. Parties do not survive a reload. Other players' poses and shots travel as `act` messages.

## Hosting

- The game is a static page and one small server. `bun run build` type-checks and writes the page to `dist/`
  (`bunx vite build --base /some/path/` for an address that is not the root); the server is `bun server/index.ts`.
- Any web server can serve `dist/`. It has to hand the path `ws` beside the page (a WebSocket) on to the game
  server: the browser only ever talks to the page's own origin.
- The game server reads `GAME_PORT` (5198), `GAME_HOST` (127.0.0.1), `GAME_DB` (the SQLite file with accounts and
  saved games; keep it on a volume that a new deploy does not replace) and `GAME_ADMINS` (account names with
  admin rights, separated by commas). `bun run admin <user>` gives an existing account admin rights.
- A game server only talks to pages of its own `PROTOCOL` (`shared/protocol.ts`): page and server have to come
  from the same commit, and open pages have to be loaded again after a deploy that changed it.
- A browser keeps its saved games by address; accounts and characters live in the server's file.

Test over a plain http address in the local network too, not only on localhost: that origin is not a secure
context, so browser features such as `crypto.randomUUID` do not exist there.
