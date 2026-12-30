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
`public/audio/fight-boss.mp3` (Artlist, Lyria 3 Pro, 2026-12-28). In an inn (`INNS`) the score gives way to
`public/audio/tavern.mp3` (`tavern` in `src/audio.ts`, level `INN_VOLUME`): "Oakbeam Tavern", two and a half
minutes, which Antonia brought on 2026-12-30 ("tavern background music"); her file was downloaded from
aimusicgen.ai, a music generator. It took the
place of a 43-second loop (`kettle-loop.mp3`, removed; it is in the history). A long piece is played as an
`<audio>` element through the music's faders, not decoded whole (that would be some 58 MB in memory); it rests
when the player leaves and goes on from there. That site's music needs its commercial licence before it is in
a public game (`docs/sound-sources.md`). A land can have a piece of its own in place of the score
(`PLACE_MUSIC` and `LAND_MUSIC` in `src/audio.ts`), and since the evening of 2026-12-30 nearly every land has
(Antonia: "can we add more music for more areas?", first "One as a test", which was Amberford's, then of the
list of seven more: "instead of 6 make one for an undead world", 6 being the jungle): Amberford
(`amberford.mp3`), the Willow Road (`willow-road.mp3`), Pirate Cove with the Crossing (`pirate-cove.mp3`), farm
country, that is the Sheaflands, the Drovers' Road and the Lantern Spire (`farmland.mp3`), Stagwall
(`stagwall.mp3`), the Whitestair (`whitestair.mp3`), what lies under ground, that is the Gloom Cave, both
cellars, the Wreckers' Hold and the mine (`underground.mp3`), and Vinegloom with its vaults (`gloom.mp3`).
`undead.mp3` was composed for the undead's country, which is not built: until it is, it plays where the dead
walk today (Hollowroot Barrow, the Drowned Stair, the wreck of the Grey Heron), which was the agent's choice.
The Dawnglade keeps the village score, and so do the Tangle and the Howling Wilds. The eight new ones were
composed with Artlist (Lyria 3 Pro, instrumental, about three minutes, 300 credits each) from descriptions of
our own; nobody has heard them yet, and their levels are worked out from measurements. **A piece is used again
for similar places** (Antonia, the same evening: "those songs can be reused for similar things - maybe tag them
accordingly"): in `PLACE_MUSIC` each is named for its kind of place (`elfcity`, `forest`, `coast`, `farm`,
`castle`, `deep`, `undead`, `snow`, `gloom`, `tavern`) and carries tags for whose land, what sort of place and
what mood it suits; the Music tab shows them under "Suits". A new land first takes the piece whose tags fit (a
second snow land plays `snow`, another town of men `castle`, any cave `deep`); a new one is only composed when
none fits. A new piece is a file in
`public/audio`, a line in `PLACE_MUSIC` with its level and its tags, its lands in `LAND_MUSIC`, a row in
`docs/sound-sources.md` and a line in `PIECES` of the Music tab; the music stays Glowmere's own, so it is
composed, not taken from a sound library (`AGENTS.md`). Open: greetings have no voice yet (Antonia has to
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
- **Callings**: `choices.calling` in the protocol (0 mage, 1 warrior, 2 priest, 3 rogue, 4 druid: see "The druid" below); skills carry `cls` in
  `combat.ts`. What a skill does beyond damage travels as an `act` message and is applied in `act()` there; anything
  that concerns creatures only counts on the leading game.
- **Trades**: `src/trades.ts` (trades, recipes, nodes, the panel). Gathering and making tell the quest log with wares
  such as `got:copper-ore`, `made:copper-bar`, `caught`, `cooked`.
  Herbalism and alchemy are taught like every other trade since 2026-12-29 (Antonia: "why do i have to do a
  quest instead of learning the profession?"): Lin and Zerah (Maribel and Edrik in Stagwall) show "Learn this
  trade"; the rows of quests that used to hand the trade over (`herb-*`, `brew-*`, `stag-herb`, `stag-brew`) are
  now tasks for whoever holds it (`trade` on the quest), Zerah's row beginning with `trade-alchemy`. A quest can
  no longer teach a trade (`teaches` is gone from `Quest`).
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
  is lost). Whoever held more than two from before keeps them and learns no other until there is room. Every trade carries a `start` hint (teacher, quarter, what it takes to begin),
  shown in the Trades window while it is not learned; the window's first row counts the places taken.
- **The way into the trades** (`trades-round`, `trades-market`, `trades-isle`, `trades-choice` in `src/story.ts`,
  from level 15): Tobin sends a newcomer to Dorn, Dorn to Nira, Nira to Syla; each says who teaches what in their
  quarter, and Syla reads out the rule and asks for two trades (`warning` on a quest shows it set apart on the
  offer, the waiting page and in the quest book). The choosing happens at the teachers: the trades tell the quest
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
- **Admin workshop** (`src/admin.ts`; called "Workshop" until 2026-12-30, when Antonia asked for the name to
  say whose it is): a debug and admin panel in the Esc menu, shown to accounts with admin rights
  (`accounts.admin`, given with `bun run admin <user>`, or `GAME_DB=data/glowmere-5198.sqlite bun run admin <user>`
  for the dev copy, or by naming accounts in `GAME_ADMINS`). Its tools change the character saved on the device;
  its list of all players comes from the server (`keep` op `overview`), which checks the rights itself.
  Travel goes by the map (Antonia, 2026-12-29: "map travelling for admins be by picking from the map"): "Pick on
  the map" hides the Workshop and opens the big map through `maps.pickPlace` (`picking`, `placeAt`, `picked`,
  `aim` in `src/maps.ts`; the line `#bigmap-hint` and the cross pointer `.map-picking` say so). The map is walked
  through as ever, and the first click on a land's own map is the place: `landing` in `src/admin.ts` takes the
  spot itself or the nearest ground a walker can stand on. Closing the map lets the choice go. The Crossing has
  no map and cannot be picked; the list of people stayed.
- **What stands in the way fades, all of it and only then** (`OCCLUDERS` and the end of `update` in `src/world.ts`;
  Antonia, 2026-12-29: "why is the roof transparent?"): a registered thing turns see-through while its ring lies
  on the line from the camera to the walker. Two things were wrong and are mended. A material that was first
  drawn solid stays solid until it is told otherwise, so `transparent` is only changed together with
  `needsUpdate`: before, a house's roof faded and its walls did not. And a stone house's ring ends just inside
  where a walker can stand (`stone.blocks - 0.3` in `buildOpen`, `src/lands.ts`), not at 1.9 times its size:
  standing before a barn no longer fades it, only having it between the camera and oneself does. In the creator
  the line runs to the figure on its stage (`editor.spot()`).
- **A quest's goal shows what it asks for as small pictures** (Antonia, 2026-12-29: "wir brauchen mehr icons in
  den quests ... sammel X ... entzünde X ... caste einen Spell X auf 5 Y"; `src/questart.ts`, `src/likeness.ts`):
  `goalArt(quest, host)` works them out from the goal's ware, so a new quest has them by itself. `got:` and
  `made:` show the item as the bag shows it; a thing with a `rite` and a ware in `BESIDE` show the skill's icon
  (of several, the one the player's calling has); a thing in the world and a creature to be driven off show a
  picture of themselves, taken once from their own shape: `likeness(renderer, object, living)` draws the object
  alone under a studio's light into a render target of the game's own renderer and gives back a data address.
  The village hands out the thing (`likeness(ware)` in `src/village.ts`: a fresh one of a common shape as it is
  found, a candle not yet lit; a copy of the glade's own things; nothing for the shape `spot`), the fight code
  one creature of a kind (`effigy(kind)` in `src/combat.ts`). Of someone upright the picture shows head and
  shoulders; a dark thing is lifted until it can be made out. Pictures are kept in `worldPictures`
  (`src/main.ts`); creature pictures for a list are taken one at a time between frames (`portrayNext`) and the
  lists are drawn again when one is there, a page takes its picture at once. They stand in the list on the
  screen, in the quest book (list and page) and on the talk pages (`goalPictures`, class `goal-art`); a way
  line about a thing of the bag carries its picture too (`art` of a `Lead`, `src/leads.ts`). In the
  development copy `glowmereGoalArt()` lists every goal with its pictures: 174 of 185 had one on 2026-12-29,
  the rest ask for something without a shape (a place to stand, fishing, choosing trades).
- **The map's path shows where one is largest** (`.map-crumb`, `.map-crumb-gap` in `src/style.css`): the steps
  before the land that is shown are set smaller than it.
- **Eight faces to a people and body** (Antonia, 2026-12-29: "for every race, produce 8 faces of different ages
  and styles", then "not just makeup, its mouth size, nostril size, eye size and positioning, jaw width,
  wrinkles / age"; first pass, handed on to the session Astra the same day): `choices.face` in the protocol
  (the last key of a look, 0 to 7) picks one of `FACES[folk][body]` in `src/portrait.ts`. A face is numbers:
  what is painted (`lips`, `blush`, `lids`, `kohl`, `freckles`, `lines` for age, `hollow`, `ruddy`, `stubble`,
  `spots`, `rings`, `scar`: all drawn in `facePixels`) and its shape (`eyes`, `apart`, `high`, `slant`: the eye
  joints and brows in `src/ranger.ts`; `mouth`, `full`, `nose`: the painted lips and nostrils; `jaw`, `chin`,
  `nose`: `shapeHead`, which moves the head's own corners on the copy of the body a figure gets, called from
  `rigBody` in `src/body.ts`). The first face of each elf body is the face there was before. The creator's
  "Face" row names them (`faceNames`). `_automatic_testing/faces.html?folk=1` shows a people's sixteen faces
  side by side, `bun _automatic_testing/face-dump.ts <out.ppm> <folk> <body> 0 1 …` writes the painted pictures.
- **Short, bristly men's cuts** occupy slots 11–15 in `choices.style`. The creator reserves those and Swept crest
  (10) for men. Later styles fit both builds. `shortHair` in `src/hair.ts` shapes the ridges and hairline on
  one continuous surface. `faces.html?styles=10,11,12,13,14,15` shows them.
- **A man's arms hang near his sides** (`MAN_ARMS` in `src/ranger.ts`, .25; Antonia, 2026-12-29: "men should not
  spread their arms out wide like this"): his skin is still shaped and bound with the arms at `armOut` (.4), but
  he no longer stands like that. Lower than about .25 the upper arm lies in the ribs.
- **Hair that is let down falls straight past a covered ear** (`full` in `shapeOf`, `src/hair.ts`): an elf's
  hanging hair is drawn in at the ear, where the long ear comes out of it; over a human's ear, which stays under
  the hair, that was a dip in the hair's side.
- **One mesh for the hairstyle and one for the beard** (Antonia, 2026-12-29). Sculpt the flow into the surface.
  `shapeOf` in `src/hair.ts` follows the skull rings in `src/portrait.ts`. Styles with `bound` add plaits or
  knots to the same mesh via `dressHair` in `src/braids.ts`. Keep the whole style around 700–1,400 triangles.
  Batch jewellery separately and use the hair's `sway` weights so the bindings follow it as the figure moves.
  `src/beard.ts` fits the beard to the shaped cheeks and jaw. Check both builds and peoples on
  `_automatic_testing/faces.html?styles=4,7,9,16,17,18,19&body=0&down=.16&far=2.93&palette` and
  `_automatic_testing/faces.html?beards=5,6,7,8,9,10`.
- **Lazy building**: the lands beyond the glade (`whenEntered` / `raise` in `src/lands.ts`, called from
  `world.enter`), their villagers (`settle` in `src/village.ts`) and hand poses are built on first use, because
  building everything at load froze slow computers. Building a figure is the costly part (`sculpt`, `bodyMap`,
  `handGeometry`): `bun _automatic_testing/time-figure.ts` times it. `performance.measure` entries `world` and
  `figure` time the two load steps; throttle the CPU sixfold in a browser test to see what a slow laptop sees.
- **A land's people are built after the player is in** (Antonia, 2026-12-29: "the loading time keeps increasing
  - can we maybe load some people and trees and stuff after the user entered the game?"; `SETTLE_*` and the
  start of `update` in `src/village.ts`). Measured on the dev copy: a figure takes about 130 ms to build, so
  Stagwall's 36 people held the door for nearly five seconds and Amberford's 51 for over six; trees, houses and
  the city wall cost next to nothing (24 trees 18 ms, 30 houses 16 ms). Now the few nearest people stand
  there at once (at most `SETTLE_AT_ONCE`, within `SETTLE_NEAR` metres) and the others follow one at a time,
  the nearest first and whoever has a quest for the player counted `SETTLE_WANTED` metres nearer, every 110 ms
  while the player stands and every 300 ms while they walk. Entering Stagwall went from 9.4 s to 3.1 s,
  Amberford takes 3.6 s. The price is a short hitch for each figure during the first seconds in a town. What is
  left at the door is the land itself and the first frame (about 1.5 to 2 s): not looked into yet. Anything new
  that asks for a villager must not expect them all to be there at the first frame; `whereIs` knows where
  everyone stands from the start.
- **People and creatures exist only near the player** (Antonia, 2026-12-30: "things that are pretty far away
  still render, especially people ... they only render as I approach them. Same goes for animals ... there
  might be worlds that are crazy full of NPCs and mobs"). A villager is built within `PEOPLE_BUILT` (78 m),
  drawn within `PEOPLE_SEEN` (60 m, less with the view drawn in, never past the haze) and given up again
  beyond `PEOPLE_GONE` (112 m) or when the player leaves the land (`release` in `src/village.ts`: out of the
  scene, the targets and the obstacles, its shapes and pictures disposed, its id back among the unsettled).
  Whoever has something for the player keeps a lone mark standing at their place while they are not built
  (`beacons`, `mark`). A creature's body is an empty place that is moved about; its shape (`flesh` of a `Foe`
  in `src/combat.ts`) is made when it comes within the distance it is drawn from, two a frame at most, and
  shed 45 m beyond that or when nobody is in its land. Measured on the dev copy: 10 to 23 of Amberford's 51
  people built at a time, 13 to 15 of the world's 547 creatures shaped. Their names' plates, health bars and
  the whole simulation are still there for every creature; only the shapes come and go.
- **What a playtest asked for** (a playtester, 2026-12-30; Antonia passed his list on: "i got cool feedback from a
  playtest"). Built from it, each checked in a headless browser (`_automatic_testing/playtest/*.js`):
  - **The maps' arrow points where the view looks** (`heading` in `MapsHost`, `view.yaw + Math.PI`), not where
    the figure faces: it is the way W leads. The maps themselves stay north up.
  - **A merchant's wares close when the walker leaves the merchant** (`trading` in `src/main.ts`, six metres, like
    a talk), and the bag goes with them if they brought it up (`lent` in `src/panels.ts`).
  - **The bag no longer takes along a character sheet that was open before it** (`brought` in `src/panels.ts`);
    the bag opens with I as well as B.
  - **A reward can be held against what is worn**: reward cards on the talk pages have a card with the piece's
    facts and "Worn now" beside it (`compare` in `src/dialogue.ts`, `wornBeside` in `src/tip.ts`, which the bag
    and the merchants use too), and with a talk open the character sheet stands beside it, not under it
    (`body:has(#talk:not([hidden])) .panel-sheet`). The hand-in page no longer lists what was asked for: it
    pushed the rewards below the page's edge.
  - **A skill on the bar has a card** (what it does, reach, cast, cooldown, what it deals now); the line of facts
    that used to show above the bar (`#bar-info`) is gone. **The character sheet's numbers have cards too**
    (`NUMBERS` in `src/panels.ts`); the boxes keep their rows while they show the same things, so a card stays
    up although the figures are set anew twice a second.
  - **A new level** shows high in the middle for six seconds (nine with a new skill), lets clicks through, comes
    with a golden glow over the picture (`#levelup-glow`) and golden motes round the figure (`RISEN` in
    `src/sparks.ts`; `mending(tones)` takes its colours now), and leaves a small button above the bar
    (`#levelup-again`) that calls its news up again until closed. Others do not see the motes.
  - **Small trees stand in a walker's way** (`trunks` in `src/trees.ts`, added to the obstacles by the glade,
    Amberford and every land `buildOpen` raises): a ring of 0.38 to 0.6 m round each trunk. Until the small
    trees became real trees a walker passed through them. Pirate Cove's palms are not in it. Fences already
    stopped a walker (`FENCES`). In the development copy `glowmereObstacles` is the list.
  - **A character can be deleted** from the characters' screen ("Delete character" under "Play"): asked a second
    time with "Keep" set apart, then `dropCharacter` in `src/keep.ts` asks the server (`drop` among the `keep`
    ops: the last saved game goes into `character_history` with `why` "deleted" first, so it can be brought back
    by hand, and the name is free again) and takes everything the device holds of it (`forget` in
    `src/roster.ts`). Nothing goes from the device while the server cannot be reached.
  The larger wishes of the same list were built the same day ("do everything now except the house"), see the
  next four entries; the house is not built, and the goal to crave is being talked over (`docs/roadmap.md`).
- **The Great Lanterns: a goal of a character's own** (Antonia, 2026-12-30, of the playtester's wish for "a
  purpose or ultimate goal": "die persönliche sache find ich gut - aber dann muss das auch verbunden werden mit
  einem epischen turm mit wendeltreppe oder so", and of a flame the whole server keeps burning: "lass erst mal
  weg"). Every region is to have one Great Lantern that the Dimming put out; a character wakes it once, for
  themselves, at the end of the region's story. The first is Hearthmoor's, in the Lantern Spire.
  - **The Lantern Spire** (zone `spire`, `src/spireplan.ts`, `src/spire.ts`): a land of its own north of the
    Drovers' Road (a gate north of the Drovers' Stones, `SPIRE_DOOR` in `src/droveplan.ts`), raised by
    `buildOpen` like farm country (`spired`), with the tower added at the end. The ground of this game is one
    height over every spot, so the stair winds round the OUTSIDE of a tower that draws in with every turn: a
    stepped spiral, 4.29 turns, 47 m high, 50 m across at its foot, each turn a ledge 3 m wide with a kerb at
    its outer edge and the wall of the next turn at its inner one (`towerHeight`: the turn a spot lies on is
    worked out from its distance and angle; `SPIRE` holds the numbers). A walker gets over neither kerb nor
    wall (`TOO_STEEP`), so nobody falls off. `spireTower` lays the tower as a ribbon along the spiral (a cut
    through band, kerb and floor every 1.2 m, each triangle turned to face the way it is meant to) in the farm
    country's stone and setts, and builds the lantern house on the platform. `farSpire` is the tower as the
    Drovers' Road sees it, a dark needle on the northern skyline, taller and nearer than it really is. Climbing
    it on foot takes about 66 seconds. `bun _automatic_testing/spire/check.ts` checks the stair (unbroken,
    kerbs and walls hold). The story says "four turns of stair and a bit" and hangs a lantern on each of four
    turns: keep the number of turns when the tower's numbers change.
  - **The tower's walls** (Antonia, 2026-12-30, of the first tower, sixty metres across and all of one stone
    picture: "the pattern on the tower does look weird. It does look very bad from a distance", and "just a
    little less wide"). A wall that large shows a stone picture hundreds of times, and the eye finds its one
    dark stone at once. `unrepeated` in `src/spire.ts` patches the stone material's shader: the picture is read
    at two places that change from patch to patch of wall (the patches' borders wander and follow the joints),
    the normal map with it, and the whole wall is a little lighter here and darker there. Use it for any
    other wall that is much larger than a house. Each turn carries a band and a kerb of pale dressed stone
    (no picture, block by block in slightly different tones, `BAND`), and every fourth piece of a wall that is
    high enough has a blind pointed arch (`NICHE`, `arch`): a niche half a metre deep, framed and silled in
    the dressed stone, dark inside. In the first turn the arches grow with the wall as it rises out of the
    ground. Shade is painted into the corners' colours (under the bands, in the niches, on the floor under
    the next turn's wall), since no shadow is worked out. About 36,000 triangles for tower, lantern house and
    lantern. The niches are in the wall above a sill of 1.4 m and take nothing from the stair's width.
  - **The Great Lantern is a thing of its own** (`greatLantern` in `src/spire.ts`; the same day, of the plain
    glass drum under a cone that stood there: "can you decorate the lantern more?"): a stepped plinth with a
    brass rosette on each of its eight sides, a cage of brass rods that draws in towards the top (a cross in
    each pane's foot, a pointed arch in its head, as in the tower's walls), smoky glass one sees through, a
    swept hood with a drop and a spike at each corner, a ball, a ring and a chain to the roof, and inside a
    burner with a grey heart. Everything still is joined by material (`fuse`). `burn` lights it: the heart
    glows, two tongues of flame stand over it and move, the glass takes a little of the colour. The glow
    sprite that is seen from the ground thins out as the camera comes near (`onBeforeRender`), or it lies as
    a white sheet before the lantern for whoever stands on the platform. A second Great Lantern can use it.
  - **A human land's ways are paved once** (`buildOpen` in `src/lands.ts`): the elves' field stones are laid
    only where the land is not `human`. Until 2026-12-30 the Drovers' Road and the Lantern Spire carried both
    pavings on one way, and the two flickered through each other in stripes.
  - **The lantern burns for whoever has lit it**: `lightSpire(on)` in `src/spire.ts`, told by `keepLights` in
    `src/main.ts` whenever the quest log changes. Other players see it dark or lit by their own log.
  - **Its story** (`src/spirestory.ts`, German `src/de-spire.ts`, by hand): Sergeant Garrow sends the player
    after `drove-report` (`spire-call`); the keeper Hesta Longwatch has them carry a flame up the stair, four
    small lanterns lit in their order (`spire-stair`), and light the Great Lantern at its fire bowl
    (`spire-lantern`; the quest thing shape `firebowl` is new, a bowl that can be lit). Rank: "Light of
    Hearthmoor", which stands before the callings' ranks in `RANKS`.
  - **The waylight** (`waylight` in `Trappings`, `src/attire.ts`; `adorn` in `src/ranger.ts`): whoever has woken
    a Great Lantern carries a small lit lantern at the back of the belt, brighter for each one woken
    (`GREAT_LANTERNS` lists the quests that count). Others see it: it travels after the worn things in the gear
    line as `|w<n>`. A second Great Lantern is a land, a quest whose id goes into `GREAT_LANTERNS`, and a call
    like `lightSpire` for its own tower.
  - Not there: an enemy at the end (the climb and the lighting are all there is), the tower on the land's own
    map, a Great Lantern the elves can reach, voices, a painted loading picture, and anything shared by the
    whole server. All names are proposals. The probe copy for long browser tests is
    `_automatic_testing/camps/probe.config.ts` (5207 with a game server on 5206, no reload when files are saved):
    the climb test (`_automatic_testing/spire/climb.js`) needs it, because the shared dev copy reloads the page
    whenever any session saves.
- **Skills grow by use** (`src/practice.ts`; the playtester: "each time I hit someone with the whirlwind spell, I
  gain 1 whirlwind XP ... it always doubles the requirement ... i can also practice my defense the same way").
  Every skill that deals or mends counts the times it landed (`drilled` in `src/combat.ts`: a blow that hits, a
  shot let fly, a mending cast, a sweep once for each creature it caught and three at most). Ten bring the first
  level of practice, each further level takes twice as many (`practised`), each level makes the skill one
  percent stronger (`rangeOf` is what a skill does now: power, strength, practice). There is no last level.
  Being struck practises `DEFENCE` the same way: one percent of every blow turned a level, `DEFENCE_MOST` (40
  percent) at most; the character sheet shows it as "Defence". A new level is said in a toast and heard. Where
  it stands is a line on the skill's card on the bar and in the spellbook ("Practice 3 (+3%): 12/40 to the
  next"; German by a pattern in `src/de.ts`, which has to stand before the plain "Label: …" patterns). Kept as
  `glimmerholt.practice.<name>`, kind `practice` in `SAVED_KINDS`.
- **Training dummies** (`src/dummy.ts`, the kind `dummy` with `still: true` in `src/beasts.ts`, `CAMPS_DUMMIES`
  in `src/lands.ts`): two on Stagwall's tiltyard, two by Amberford's drill sergeant. A `still` kind neither
  walks nor strikes nor falls: a blow takes its health down to one at most, it is whole again in four seconds,
  no taunt turns it, and it never counts as a fight. Blows on it practise a skill like any other, but only once
  the land's quest for it is handed in (`TRAINING` in `src/combat.ts`: `stag-quintain` in Stagwall, `callings`
  in Amberford); before that a toast says which quest. They are creatures, so they came with a new `PROTOCOL`
  (20; another session's Heron hold took 19 the same hour) and stand at the very end of `CAMPS`. A camp of one
  lands within about five metres of the spot named for it.
- **The bestiary** (`src/bestiary.ts`, key J or the button on the character sheet, `drawBestiary` in
  `src/main.ts`, `#bestiary`): a page for every kind the character brought down while it was there and on its
  feet (`felled` in `src/combat.ts`), the most often felled first: its picture (the one the quest lists use),
  how many, and what it carries (`spoils`, `prizes`, `pelt`, `cloth`): a thing had off it shows as itself, one
  never had as "?". After 100, 500 and 2500 of a kind (`KNOWN`) blows land 5, 10 and 15 percent harder on that
  kind (`bestiary.edge` in `hurt`). Kept as `glimmerholt.beasts.<name>`, kind `beasts` in `SAVED_KINDS`.
- **Achievements** (`src/feats.ts`; Antonia, 2026-12-30: "add achievements, both regular ones you can see, and
  hidden ones you can unlock"). Sixty so far, nine of them hidden, each worth 5 to 40 points; names and texts
  stand there in English and German side by side (`inTongue`), all proposals. Every achievement is a count
  against a number (`goal`), so the list shows how far along each is. Most counts are read from what the game
  keeps anyway: `tallyNow` in `src/main.ts` gathers level, quests handed in (`finished` of the quest log),
  practice and the bestiary (`tally()` of the fight code), trades, the purse and the Great Lanterns woken. What
  nobody else counts is counted by the achievements themselves (`feats.count(what)`, `feats.mark(what)`): jumps,
  sitting down, swimming, being beaten and rising, the homestone, blows on a training dummy (the fight's host
  `feat`), a trade between players (the trade's host `dealt`), things made, cooked, caught and gathered
  (`countWork`, fed by what the trades tell the quest log), lands set foot in (`land:<zone>`). `keepFeats` runs
  every two seconds: it unlocks what the character has now done enough for and shows a banner for each
  (`#feat-won`, one after the other). A character that had no record yet gets those for what it has already
  done with one line and no banners. The window is `#feats` (key Y, or the button on the character sheet): its
  picture with the points on a tag, name, what it takes, progress. A hidden one shows only once unlocked,
  marked "Hidden"; the last row counts how many are found. An achievement that is a quest handed in names the
  quest's title (`quest`), so it needs no text of its own. Kept as `glimmerholt.feats.<name>`, kind `feats` in
  `SAVED_KINDS`.
  **It has a sound of its own** (the same day: "Achievement completion should have its own sound. Can you look
  in Pixabay?"): `audio.achievement()` plays `public/audio/achievement.mp3` with the banner, in place of the
  shimmer that a practice level and a bestiary mark share. Seven recordings were taken from Pixabay with the
  site's own "Free download" button (through the Playwright tool: `page.waitForEvent('download')` and
  `download.saveAs` into the scratchpad) and stand on the Sounds tab as the group `feat`, numbers 28 to 34
  (`GROUPS` in `_automatic_testing/boon-sounds-make.py`); she heard them and chose number 32 ("i like 32"),
  "Fantasy Confirmation Sound" by TommasoMotteran, who also made the Blessing's recording. Number 34, "Magic Twinkle" by
  Universfield, she wants kept for something else ("34 is subtle and cool"): it is on the Sounds tab and in
  `_automatic_testing/boon-sounds/`, not in the game yet.
  **Each has a picture: a heavy ink mark on the page's paper** (`public/feats/<id>.webp`). It took three
  styles on 2026-12-30. Thin sepia outlines she turned down ("doesn't look like it fits the game. It's too
  thin. I want it to be a bit more like runes etched in stone"); runes carved into stone discs she saw in the
  book and answered with a picture of her own ("can we use more a style like this?",
  `_automatic_testing/feats/style.png`): thick, dark, rough strokes like a woodcut or an ink stamp, standing
  bare on the paper with no disc or frame round them. That is what they are now, and she approved it
  ("yeah its good"): keep to this style for any further achievement, and for similar small marks on paper. A locked achievement's mark
  is faint, as if not yet inked; an unlocked one stands in full ink (`.feat-locked .feat-icon`); the banner,
  which is dark, shows the mark on a round of paper. They were drawn by gpt-image-2 as five sheets of twelve
  on white with her picture handed over as the style to keep (`--seed-image`; words alone gave fine hatching
  or smooth clean stamps), by `sh _automatic_testing/feats/make.sh all` or one sheet by its letter, and cut by
  `python3 -I _automatic_testing/feats/cut.py _automatic_testing/feats public/feats
  _automatic_testing/feats/contact.png`, which finds each mark by the white round it and turns darkness into
  ink of one sepia. She had asked for Artlist, whose connector did not connect that day. Count what a sheet
  shows before using it: "four pennants" came back as three, a plain star as a pentagram. A new achievement
  is an entry in `FEATS` and a picture: a place on a sheet in `make.sh` and its id in `IDS` of `cut.py`.
  `bun _automatic_testing/feats-words.ts` checks ids, both languages, the quests named, the pictures and the
  windows' German. The two styles she turned down are kept in `_automatic_testing/feats/ink/` and `stone/`.
- **Leaderboards** (the same message: "leaderboards for the following: levels, skill points (the infinite
  scaling stuff), quests completed, bestiary points, achievement points, bosses killed"). Six numbers a
  character (`SCORES` in `shared/protocol.ts`): its level, the practice levels of all its skills together with
  Defence, quests handed in, bestiary points (`points` in `src/bestiary.ts`: one for every kind brought down,
  5, 10 and 25 more at 100, 500 and 2500 of it), achievement points, and strong creatures brought down (every
  kind marked `elite`, read from the bestiary's counts). The game writes them down as the saved kind `scores`
  whenever they change (`keepFeats`), so they go to the server with the saved game. The server keeps them in a
  column of their own beside each character (`scoresOf` in `server/store.ts`; the column is added to an old
  file by itself and filled from the saved games), and takes level and quests from the saved game itself,
  whatever the game claims. The other four are the game's word: a saved game lives on its player's device, so
  whoever changes it there can stand higher than they should. **A board holds every character of the server
  and is fetched a stretch at a time** (the same day, dictated and first misheard as "a lot more": "don't
  limit it to a certain amount of players. Show all players and the entire server with a load more"): `board`
  among the `keep` requests names a board and a place to begin at, and the server answers with `BOARD_PAGE`
  (50) lines from there, how many characters stand on that board in all, and where the asker's own character
  stands on it (`Board` in `shared/protocol.ts`; `orderOf` and `board` in `server/store.ts`: the characters are
  read anew when a save has changed somebody's numbers and every five seconds anyway, each board's order is
  worked out when it is first asked for after that). Whoever has nought of something does not stand on its
  board. The window is `#board` (key O, or the button on the character sheet; `drawBoard`, `loadBoard`,
  `boardSeen` in `src/main.ts`): six tabs, what the chosen one counts, "Your place: 54 of 134", the list in a
  scroll area of its own with "Load more" at its end, the player's own line under the list for as long as the
  list has not come to it (`#board-own`), and "Shown: 50 of 134". What was fetched of a board stays while
  the window is open; opening it anew fetches afresh, and saves the character first (`keepSaving` hands back
  a way to save at once), so its newest numbers are on the boards. A guest and a character that is only on
  the device see the boards without a place. **The characters of admin and test
  accounts stand on no board** (the same day: "Testfiguren und Admin-Konten nicht auf die Liste"): the server
  leaves them out, and tells such an account so (`off` of a `Board`), and the window says it. A test account
  is marked on the server like an admin: `bun run tester <user>` (`... off` takes it back; with `GAME_DB` for
  another file than the play copy's), or by naming accounts in `GAME_TESTERS`. On a hosted game, run `bun server/grant.ts --test <user>` where its server runs. Spellbook, bestiary, achievements and leaderboards share the middle of the screen:
  one is open at a time (`turnTo`). A server from before this does not answer the request, and the window
  says the server cannot be reached. Checks: `bun _automatic_testing/board-store.ts <throwaway.sqlite>` (the
  server's part), and in the browser `_automatic_testing/board/play.js` (run with `const LANG = 'en';` or
  `'de'` put before it), `more.js` ("Load more" with 134 characters, the same way), `book.js` and `hidden.js`, both on the probe copy (5207 with a throwaway game server on 5206).
- **The version, and "What's new"** (`src/news.ts`; Antonia, 2026-12-30: "we should be able to show an in-game
  'What's New' section after login", "and we show the version number somewhere bottom left", "but only in the
  login screens"; then, of the page opened from the game's menu: "that shouldn't be in the game", and of its
  lines, which first had a small picture each: "no icon, just a small label per row"). **Both belong to the
  screens before the game and are nowhere in the game itself.** The game's version is the one in
  `package.json` and nothing else (`VERSION`). It stands small in the lower left corner of the title, the
  sign-in card and the characters' screen (`#front-version`); pointing at it names the commit a build was made
  from (`BUILD`: `vite.config.ts` hands it in as `VITE_BUILD`, from the pipeline's `CI_COMMIT_SHORT_SHA` or
  from git; the development copy has none). `NEWS` holds an entry for each version players should hear
  about, the newest first: a heading and up to eight short lines, each beginning with a small label that
  names what it is about (a word or two, at most 16 characters), written by hand for somebody who plays (what
  there is to do, which key opens it), English and German side by side. After signing in, the characters'
  screen opens the page (`#news`, `offerNews`, `showNews` in `src/main.ts`) with whatever the device has not
  shown yet, marked "New"; closing it is what counts as seen (`glimmerholt.news` on the device, not on the
  server), and stepping into the game or the creator closes it. A device that has never shown any is told
  the newest entry if somebody has played on it before, and nothing if not. The page opens again from "What's
  new" on the characters' screen and from the version. On that screen it stands at the left and ends above
  the chosen character's name whatever the window's height (what does not fit scrolls inside it); today's
  seven lines fit a window 900 pixels high without scrolling, which is why its type is set small. **Every
  delivery players should hear about raises the version in `package.json` and adds an entry on top of `NEWS`
  with that same version**; `bun _automatic_testing/news-check.ts` says when the two do not agree. Its state
  is read while the page starts, so `newsFresh` and `newsOffered` stand before `showFront`. Browser check:
  `_automatic_testing/news/test.js` (with `const LANG = 'de';` put before it) on the probe copy.
- **Fleetfoot** (the skill `dash`, for every calling but the druid, who has their own running: `except` on a
  `Skill`): from level 4, thirty seconds between uses, ten seconds at 1.42 times the pace (`FLEET`; the game
  server lets a step be half as long again as a walk and no more, so no pace goes beyond 1.46). Its icon was
  painted by gpt-image-2 with the Whirlwind icon as the reference. "Hit recovery", which the playtester named
  with it, is nothing the game has.
- **Paper and drum** (Antonia, 2026-12-30): `audio.paper()` (`public/audio/paper.mp3`, the first sound of a
  foley recording she chose, cut with `ffmpeg -ss 0.06 -t 0.70`) sounds when the quest book opens or closes,
  when a talk's window comes up and when a quest's page is turned to; two within 150 ms are one. The drum is
  for taking a quest (`quest-taken.mp3`) and for finishing one (`quest-drum.mp3`, the old `quest-offer.mp3`,
  under the fanfare) and for nothing else: it used to sound whenever a quest was looked at. Making an inn one's
  home plays the fanfare alone (`audio.fanfare()`).
- **Putting gear on is heard as heavy cloth** (the same day: "when equipping an item, use this sound";
  `audio.wear()`, `public/audio/equip.mp3`, the recording she chose with its ends faded): `hearWorn` in
  `src/main.ts` compares what is worn each time the bag changes, so a piece put on by a click, bought, found or
  handed over and putting itself on is heard alike, once. Taking a piece off, stowing a bag, setting a rune and
  being handed a thing keep the short rustle (`audio.bag('equip')`). Browser check:
  `_automatic_testing/quest-flow/wear.js`.
- **Handing in is one page** (the same day: "why do we have two steps? Combine the two"; `handIn` in
  `src/dialogue.ts`): "Completed", the thanks, what was asked for with its ticks, the reward, and "Complete
  quest", at whose click fanfare and drum sound. A quest's `check` line, which a first page used to say, is no
  longer shown anywhere; the 241 lines are still in the data in both languages.
- **A newcomer has one quest, then one piece of work, then the village's tasks** (the same day: "the first
  quest should be just one quest ... we don't overwhelm the user with 6, 7 quests"). In the Sheaflands only Hob
  Wain's `sheaf-arrival` is offered, then the reeve's `sheaf-sacks`, and once that is handed in five at once
  (weevils, the stranger, Sir Acorn, the lanterns, the windfalls: these three waited for `sheaf-arrival`
  before). In the Dawnglade `ladle` and `crates` now wait for `dew`. Keep to that in every people's first land:
  nothing else is offered until the first piece of work is handed in.
- **A quest's page sums it up under "What to do"** (the same day: "a small summary. Maximum three lines";
  `src/briefs.ts`, German `src/de-briefs.ts`, `brief` in `src/dialogue.ts`, `.talk-brief`): one or two plain
  sentences by quest id, at most `BRIEF_MOST` (115) characters, which is three lines of the page in both
  languages (all 482 measured in the page: none takes more). They are on the offer and in the quest book. The
  first 241 were written by five writers to `_automatic_testing/briefs/BRIEF.md` (`dump.ts` writes what a
  writer needs, `check-slice.py` checks a slice, `make.py` wrote the two files once). A new quest needs a line
  in both files; `bun _automatic_testing/briefs/check.ts` lists what is missing or too long.
- **A thing says its name under the pointer** (the same day: "it should say 'windfall apple'";
  `src/thingnames.ts`, `name` of an `Over` in `src/main.ts`, `.over-word-named`, `.over-word-act`): the name
  stands first, the word for what a click does under it, smaller, then the running quests' lines. A quest's
  thing is named by its ware in `thingnames.ts` (English and German side by side, not through the word table:
  "Lookout" and "Target" mean something else there), a herb, a vein or a dig site by what it gives, a chest is
  "Chest". A new quest thing needs a line there; `bun _automatic_testing/names/check.ts` lists the nameless.
- **A click on something far off walks there** (the same day: "if I'm standing here and I'm clicking on
  something that's farther away, make me walk there"; `walkTo`, `errand` and their part of `steer` in
  `src/main.ts`): a quest's thing, a villager, a door, a seat, the workplace of a trade one holds, a fallen
  creature to search (`walkTo` in the fight's host). The figure goes in a straight line as the keys would take
  it, so rock, houses and slopes stop it like any walker; on arriving it does what the click meant. Held up for
  half a second it does the deed from there if that is within reach, else it gives up ("Something is in the
  way."). A step of the player's own, a spell, Escape or another click ends it. E still only acts on what is
  near, and a skill used from too far still only says so. There is no path finding.
- **A gate can wait for a quest** (`after` and `shut` on a `Door`, `src/lands.ts`; the same day: "I shouldn't
  be allowed to leave the Sheaflands before I finish the main quests there"): the Sheaflands' east gate stays
  shut until `sheaf-supper` is handed in, which is when the reeve's letter for Stagwall is offered; whoever
  steps into it before is told why (`SHEAF_GATE_SHUT`). It holds for a guest of the admin area too.
- **Browser checks without the browser tools** (`_automatic_testing/quest-flow/cdp.ts`): a driver for a muted
  headless Chrome of one's own with a real mouse and keys; `_enter.js` there enters as a guest and retries
  when another session's save reloads the page; `talk.js`, `walk.js`, `handin.js`, `book.js`, `lines.js` and
  `german.js` are the checks for the six entries above (run as `cat _enter.js <test>.js > run.js`).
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
- **The show of light in the creator is a mage's and a priest's** (`cast` in `update`, `src/ranger.ts`; Antonia,
  2026-12-29: "the idle casting animation shouldnt happen for warriors and rogues"): a warrior or a rogue only
  stands, breathes and scratches a cheek there.
- **New colours go at the end of the palette, and the old count stays written down** where it decides something:
  `lookFor` in `src/villagers.ts` draws the villagers without a preset from the first ten skins and nine hair
  colours, so that nobody's face changes when a colour is appended. A game server that was started before a
  colour was added does not know it (`cleanLook`): restart it with the build that brings the colour.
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
  Dawn and the Dusk (German: Morgenbund, Abendpakt; the English names are Antonia's choice of 2026-12-30, out of
  four proposals: the first ones, the Dawnward Accord and the Duskbound Pact, were "mouthfuls and hard to
  pronounce. I mean, Alliance and Horde: that was just clear"; keep league and faction names that short), and
  under their quarrel something older spreads, the Dimming (das Verglimmen), which the game's main quest line
  already fights. The elves were left alone until it reached their glade. A new character's first entry plays the
  opening of its people (`OPENINGS` by `choices.folk` in `src/opening.ts`, played by `beginOpening` in
  `src/main.ts`): a row of shots, each one line of the story with a camera that travels from one place to another
  while it is told, the last one coming down behind the character into the game's own camera. Lines are
  subtitles (German in `src/de.ts`) and recordings (`public/voice/<de/>opening/<name>-<n>.mp3`, listed in
  `voiced`; a line lasts as long as its recording, or as long as it takes to read). The recordings so far were
  spoken by `bun _automatic_testing/opening-voice.ts` (OpenAI's speech model, voice "fable"), because Artlist's
  storyteller voice costs 136 credits a language and 78 were left. One changed line is spoken anew with
  `bun _automatic_testing/opening-voice.ts fable elf 2 en` (opening, line numbers, language), as the two lines
  that name the leagues were on 2026-12-30. It plays once (`glimmerholt.opening.<name>`
  on the device, and only for a character with no experience and no quests), holds walking and the keys, hides
  the game's bars (`body.opening`), ends on Escape, Enter, Space or the Skip button. It could be watched again
  from the Esc menu until 2026-12-30; that button is gone, so it plays once. A new people needs an entry in `OPENINGS`, its German,
  and its recordings.
- **No name floats over a building, in any land** (Antonia, 2026-12-30, with a picture of Staveholt's Gate
  Watch: "buildings shouldn't have labels"). `houseSign` and everything that hung one up are gone (open lands,
  Amberford, Pirate Cove, the dim land, the stair to the Sunken Cellars); a place of a plan still has its `label`
  for the map and the search, and a door still says where it leads under the pointer. Do not bring floating
  house names back; a sign that is part of the building (the elves' `guildSign`, a smithy's anvil) is fine.
- **The opening shows the land with its creatures** (Antonia, 2026-12-29, of two shots of the humans' opening:
  "leave out this title", "no thieves"; the house names it used to put away exist no more). Creatures are drawn by how far they
  are from what the picture shows, not from the player, who stands far off meanwhile: the fight code asks
  `host.viewed()`, which in the opening gives the place the running shot looks at (`subject()` of a `Playing`,
  `src/opening.ts`) and every place the film is going to show (`places`). A kind whose figure is only built once a
  player is near (`humanoid` in `src/beasts.ts`, 90 m) is built ahead of its shot if it lives within `FILM_NEAR`
  (30 m) of such a place; that was why the thieves' camp stood empty. Creatures carry no names while the film
  runs; villagers still do. A new shot that is to show creatures needs nothing more than its `look`. To watch a
  people's opening in the development copy: `glowmereVisit('fields', 1, 1, 1)` (the fourth number is the people),
  then a click on `#settings-opening`.
- **Before the game** (`showFront` in `src/main.ts`): title, sign-in, then the player's characters, which is the
  menu (Antonia, 2026-12-29: "I want to immediately see a list of all my characters in a list on the right, with
  my most recent character at the top, and i can switch them and see their preview and citzy that they are in,
  and i can press play. or i can create a new character"). `src/choosing.ts` is that screen: the list on the right
  (`.roll`: the one played last on top and chosen, drafts after them, "Create new character" under it), the
  chosen character standing in the picture on the glade's stone in what it wears (a figure of the screen's own,
  one at a time; drawn across, it turns), under it name, level and calling, the land it is in with that land's
  loading picture (`landOf` in `src/main.ts`, from `glimmerholt.at.<name>`), and "Play". Up and down go through
  the list, Enter or a double click plays. Options, admin area and signing out are small buttons along the top.
  The options are the game's own settings panel (`showOptions`); the admin area lists everyone with `playerList`
  from `src/admin.ts`. Its classes are `roll-*` and `chosen-*`: `.cast` is the casting bar's. A character only
  known from the server stands after those played here (`remember(name, look, 0)` in `onRoster`).
- **Leaving the game, and what comes back by itself** (Antonia, 2026-12-30: "if I've exited the game manually
  with Escape and Leave Game, I don't want to auto-join next time. The auto-join is only for a sudden
  disconnect", and "on leaving the game, I want to go to my character list immediately, not to the start
  screen where I have to first press Enter Game"). "Leave game" (`settings-leave` in `src/main.ts`) forgets
  `glimmerholt.playing` and loads the page anew at the characters' list. The page only goes back into a game
  by itself while that key names a character: after a reload, a crash, or a tab closed in the middle of a game
  and opened again (also days later: nothing limits that yet). A line that drops is mended in place by `Net`.
  Which screen before the game a tab was on is kept in the tab (`FRONT_SCREEN` in `sessionStorage`, written by
  `showFront`, cleared at the title and on entering the world): a reload on the characters' list, in the admin
  area or after a changed language comes back to that screen, a fresh tab begins at the title. Browser check:
  a throwaway account and character on 5197, as in `_automatic_testing/leave/` (one picture).
- **Creator**: three steps. First the people (`src/peoples.ts`, Antonia, 2026-12-29: "during character creation,
  first choose race visually with a global male/female switcher", then of the 3D figures that stood there: "this
  should instead be generated AI images", "8 images, that turn colorful on hover (otherwise sepia)", and a
  dramatic close-up of a face as the model: "more like this pls, without male female", then of the first,
  lifelike faces: "a bit less realistic looking and a bit more sketched / drawn", and of the woman/man switch
  that stood above them: "leave out this at this point"). Eight cards, each a
  painted face seen from very near with the people's name and a line under it, four to a league (`LEAGUES`:
  the Dawn with Elf, Human, Gnome, Dwarf; the Dusk with Undead, Troll, Orc, Goblin; her
  words were "alliance (good folk)" and "horde (evil side)", which are another game's names, so the screen
  uses the frame story's own two leagues). A face is sepia until the pointer rests on its
  card, the chosen people's too ("should all be sapia until hover"): that one is known by its golden frame.
  Only a people named in `choices.folk` can be chosen; on the others' pictures "Not yet playable" is written
  faintly along the foot (`.people-waits`; "put the 'not playable yet' in a faint font in the image instead"),
  and their cards are greyed out (2026-12-30: "make the unplayable ones more obviously grayed out. Veil over
  them."): the face grey and dull where the others are warm sepia, a cold slate veil over the whole card with
  its name (`.people-waiting::after`), and no colours under the pointer or the keys. "Continue" (or a double
  click) opens the look as a woman of that people; woman or man is chosen there, not here.
  Behind the cards the camera rests on the glade's ring. The faces are `public/peoples/<people>.webp`, painted
  by OpenAI's gpt-image-2 in two passes: `bun _automatic_testing/peoples/make.ts paint elf` paints the first
  faces' anchor from words alone, `… make.ts paint human gnome …` the other first faces with the anchor as
  reference picture (lifelike, kept in `source/first/`), `… make.ts draw elf human …` draws each anew from its
  own first face, stylised and hand-painted, and
  `python3 -I _automatic_testing/peoples/cut.py` puts those into the game and lays a contact sheet. Each face
  is Glowmere's own design (the elf: pale, black hair with a teal lock, amber eyes, fern tattoo, lantern
  earring; elves have glowing eyes without pupils), described in words; no picture of another game was given to
  the model. Behind each row of faces runs the league's war banner of painted cloth, the league's name above the
  row (Antonia: "make the top ones obviously good, and the bottom ones obviously bad with a blue and red cloth war
  banner below the row - one coming from the left and one coming from the right", "dont draw one with css, use an
  ai", and of a first try that laid it under the row: "can the banner be behind the images?"): `… make.ts
  banner accord pact` paints both on flat green (the image models that painted on a see-through ground no longer
  exist), `cut.py` takes the green out and cuts each into its end piece and a length of plain cloth that repeats
  without a seam (`.league-accord`, `.league-pact` in the style sheet lay them). `--people` in
  `src/style.css` is a card's side.
  Then the look, then the name. What a people and
  a body begin with is `beginLook` in `src/main.ts` (first calling, a skin and hair colour the people has, a
  man's cut for a man). A further people a player can be is an entry in `choices.folk` (its card can then
  be chosen by itself). A people that can be played carries its name alone on its card (Antonia, 2026-12-30:
  "remove the subtexts for those 2"); only one that cannot says "Not yet playable" under it. A
  draft opens at its look. Leaving without a name keeps a draft on the device (`loadDrafts` in `src/roster.ts`),
  shown in the characters' list. The clothing switch exists in dev mode only.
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
  The game hands the maps each quest's true place; how a map shows it is `inSight` in `src/maps.ts` (Antonia,
  2026-12-29: a quest on the Willow Road was marked at Amberford's gate and missing on the Willow Road's own map).
  The small map leads the walker: a quest elsewhere stands at the door towards it. The big map shows a land as
  it is: a quest stands on the map of the land it lies in, also when that map is looked at from elsewhere; what
  lies under a land or behind one of its doors stands at that door; a quest in another land is not marked at
  the gate. An inside's own big map still marks the way out.
  The people a skill is worked beside (`BESIDE` in `src/story.ts`: mend, taunt, vanish, heal) count as places
  like things since 2026-12-29 (Antonia: in "Hände, die heilen" nothing showed where the people are): the mark
  stands at the next person not seen to yet (`log.wants`), round from the north like spread-out things.
- **Where a quest leads** (`src/leads.ts`; Antonia, 2026-12-29: "a bold or so summary of where to go, which area, and
  where we get something"): `leadsOf(quest, host)` works out a few lines from the game's own data, none is written
  by hand: the land in bold, then the camp, the side of the land or the quarter of town and the way in to an
  inside, and under it what is got there (`gets`: the material and how many, from which creatures, veins or
  merchant; the workplace; "Learn … first" at the teacher while the trade is missing). It names one way and
  one place, never a choice (see "A quest's summary names one way" below). `handInOf` is the line under "Hand in to".
  The quest pages show them (`whereTo`, `lead` in `src/dialogue.ts`: offer, waiting, the quest book's page). Every word is
  English there and needs its German in `src/de.ts` (the patterns `in the …`, `Way in: …`, `… ×n`, `From: …`,
  `Sold by …`, `Learn … first`). In the development copy `glowmereLeads()` lists every quest's lines in the
  player's language: read them through after adding quests, creatures with drops, recipes or lands.
- **Every running quest has a mark, numbered and golden** (Antonia, 2026-12-29): `objectives` in `src/main.ts`
  gives each quest of the list its number and a place: things and camps as before, a quest that asks for
  something made or gathered where its summary leads first (`ledTo`, the nearest spot of the first line with
  `spots`), and failing all that the villager who takes it in. `badge` in `src/maps.ts` draws the mark: a dark
  disc with a golden rim and number. A click on the number in the list or on a mark on either map picks that
  quest out (`pickQuest`, kept as `glimmerholt.active.<name>` on the device): its mark is bright gold in a glow
  (the number is set by its own ink in figures of one height, `BADGE_TYPE`: the game's type has uneven figures)
  on both maps, its entry in the list too. Marks that would lie on one another stand side by side (`goalsOn`),
  and on the small map's rim they keep clear of the land's name tag and the zoom buttons (`onRim`). The big
  map still shows a quest only on the map of the land it lies in.
- **Day and night** (`src/daylight.ts`; Antonia, 2026-12-29; a first pass, on the development copy only): the
  world's hour is read off the wall clock (`hourNow`: a day lasts `DAY_MINUTES`, 40 real minutes), so everyone
  sees the same hour and the server says nothing. A land's `Air` is its look at one time of day (`time`: night
  unless said, `'evening'` for the Sheaflands and the sea); `airAt` works the two other looks out of it and lays
  the hour between the three, `skyAt` gives the sun's or the moon's place and colour and how bright the stars
  are. `relight` in `src/world.ts` lays that over the scene four times a second and when a land is entered. The
  moon stands where the elven lands' light always came from, so the painted shadows hold. No sky, no hours:
  insides stay as they are. The sign on the minimap's rim is `#minimap-hour` (`hourSign` in `src/maps.ts`).
  `TURNING` holds it all back outside the development copy until she lets it out: there every land shows its own
  air as before. `glowmereHour(12)` holds an hour for a look, `glowmereHour(null)` lets the clock run. A land's
  horizon (`src/horizon.ts`: far mountains, the far shore, clouds) is drawn without fog, so `relight` tells it
  the hour itself (`horizonsAt`): by day its tones go most of the way to the day's haze and its lit windows go
  out (Antonia, 2026-12-30: "this looks weird in daytime", a dark band under a pale sky in Amberford). Not
  done: Pirate Cove's mainland and Amberford's painted lamplight keep their night colours, and lamps burn by
  day too.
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
  kind in `BEASTS` appears there by itself. Its second tab, "Sounds" (`…/animations.html#sounds`,
  `_automatic_testing/sounds-tab.ts`; Antonia, 2026-12-30: "an HTML page where I can listen to the sound
  effects", "maybe that animation HTML, and we add tabs"), plays every sound the game makes through the game's
  own sound code: buffs, fights, quests, windows, the druid, each creature voice once with the kinds that make
  it. A new creature voice appears there by itself; any other new sound is a line in `BOARD` there. Its third
  tab, "Music" (`…/animations.html#music`, `_automatic_testing/music-tab.ts`; the same day: "let's make a
  similar page like the sound page for music"), shows every piece of music: what the game plays, what it played
  before (the files of those lie in `_automatic_testing/music/`) and, once there are any, pieces to choose from.
  Each has a picture of its loudness over its length, all on one scale; a click on the picture plays from
  there, "Round its end" plays the last seconds and on into the start. A switch sets sound and pictures to the
  level the game gives each piece (`MUSIC_VOLUME`, `INN_VOLUME`, `FIGHT_VOLUME`, exported from `src/audio.ts`)
  or to the files' own. A new piece is a line in `PIECES` there. On top it
  shows recordings that are still to be chosen from, in a block for each thing they are for (a buff by its
  skill's id, `glow`, `roar`): each recording with a number to answer by, a picture of its loudness, whole and
  as cut for the game, and what is heard for it in the game today. Since 2026-12-30 ("add for all buffs and
  roar") 27 recordings from Pixabay stand there, two for each of the eleven buffs and for the warrior's roar;
  numbers 1 (the glow) and 4 (the Blessing) are in the game. A chosen one goes in like this: cut it into
  `public/audio/boon-<skill id>.mp3`, give the skill a line in `BOON_CLIPS` (`src/audio.ts`), a row in
  `docs/sound-sources.md`, and in `GROUPS` its number as `chosen` and `own` in place of `chime`. More to choose from: download into a folder of its own, name it in
  `GROUPS` of `_automatic_testing/boon-sounds-make.py` and run
  `python3 -I _automatic_testing/boon-sounds-make.py <folder of downloads> _automatic_testing/boon-sounds`
  (it copies, cuts, measures and writes `candidates.json`; `chosen` there marks what went into the game).
- **What a kind can do beyond walking up and biting** is three fields of `KindOf` (`src/beasts.ts`), heeded in the
  fight loop (`src/combat.ts`): `shoots` (metres: it stops within 85 % of that, draws and shoots; `loose` sends the
  arrow that everyone sees, the Robber Archer), `swims` (it lives where its pool is `SWIM.deep` deep, lies
  `SWIM.under` below the surface, takes only who stands in the water and lets go of whoever leaves it; `floorAt`
  says what a creature stands on, the Reed Lurker) and `as` (a quest for that other kind counts it: an archer is a
  robber). The pose is told `aim` while a shooter stands with its prey in its sights.
- **The minimap names the land** on a tag at its lower rim (`#minimap-name` in `index.html`, `.minimap-name` in
  `src/style.css`, filled by `nameLand` in `src/maps.ts` from `LANDS[zone].name`). A new land needs nothing for it.
  The tag is a button (Antonia, 2026-12-29: "clicking on the name in the map should open map"): a click opens the
  big map and closes it again, as the bar's Map button does (wired beside it in `src/main.ts`); the wheel over it
  zooms the small map as over the map itself.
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
- **Who was played last** stands on top of the characters' list and is chosen, so "Play" goes straight back into
  it. `touch` in `src/roster.ts` keeps its `played` time and party size current every 30 seconds and when the page
  is left; both live in the roster on the device, not on the server, and both are said in the character's row.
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
  walker by sight, they keep off ways and away from people (`roomFor`). Nothing is drawn beyond 46 m
  (`SEEN_FROM`), and **whatever is drawn carries its name and level** (Antonia, 2026-12-30: "when enemies render,
  I need to see their name and their level. I need to see if they're aggro or not"; until then names showed from
  20 m): the plate reads "Risen Watchman · 27", red for a kind that attacks and yellow for one that does not, a
  star before a strong one's name. Beyond `NAME.plain` metres it grows with the distance, its foot staying put,
  so the letters are as large on the screen from 45 m as from near; the haze does not dim it; and the members
  of a group hold their far names at three heights (`row`), or they would lie on each other. A kind's level in
  a land is `levelOfKind`. Deer and sabercats are sprinkled over the glade and the Willow Road
  (`WILD`, `WILD_ROAD`). Screen every land after touching camps: in the dev copy `glowmereFoes()` gives every home.
  Creatures keep away from where people live (`havens` and `sheltered` in `src/combat.ts`): the glade's village as
  a whole (62 m round its middle), elsewhere 20 m round every house and 18 m round every person. Nothing that
  attacks on sight lives or strolls there.
  Being left alone and let go (`refuge`) holds in a city only, that is the glade's village: not under ground and not
  round a lone house or person, where the rings only keep creatures from living there (Antonia, 2026-12-28: "it only
  applies to cities"). A creature that was struck (`provoked`) fights back wherever its attacker stands.
  Any change to camps or this rule changes the creatures' numbers: bump `PROTOCOL` (20 now: 19 for the bosun in the Grey Heron's wreck and 20 for trading between players, both on 2026-12-30; 18 the same day for the Drovers' Road; before that 17: 13 on 2026-12-29
  when Pirate Cove's lagoon was reshaped, 14 and 15 the same night for the shared gathering places, 16 on
  2026-12-30 for the Wreckers' Hold and the Howling Wilds, 17 the same day for the groups and the camps' chiefs)
  and restart the servers.
  A kind added later gets its camp at the very end of `CAMPS` (the troll and the harpies of the Willow Road).
  Each land throws its own dice for its creatures' homes since 2026-12-30 (`seeds`, `diced` in `buildCombat`):
  a change to one land's camps moves no creature of another land. Before, one row of numbers ran through all
  lands, and a change on the Willow Road left one of the Howling Wilds' monkeys without a home.
- **Enemy people stand in groups and fight as a group** (Antonia, 2026-12-30: "In all camps where enemies are,
  people should mostly stay around in clusters of three. When you aggro one, the others should also join but if
  you see one, you don't immediately attract five"; `BAND`, `muster`, `rally` in `src/combat.ts`, `band` on a
  kind in `src/beasts.ts`). A kind marked `band` (robbers and their archers, the Magpies, the Redtide crew, the
  wreckers; not the elite ones) stands in groups under the sky: three to a group, two in a land below level 8
  (the Sheaflands: a beginner cannot take three), 1.9 m from the group's middle, the groups 16 m apart and clear
  of the camp's tents and fire, so whoever fights one group stands outside the sight of the next. Where a camp
  holds two kinds, its first groups keep their last place for the other kind (two robbers and an archer). When
  one of a group turns on a walker, by sight or struck, the others come along against the same walker and
  follow as far as the first; a whole group counts for `PACK`, so no second group notices that walker by sight.
  A camp's planned people look a little further afield for room, any more only fit where the camp's own
  ground has room (the Robbers' Camp holds 12 robbers and 2 archers, before 13 and 2; the Redtide camps 15 and
  3, before 11 and 3; the Magpies 13 and 4, before 13 and 3). Under ground the band people who live in one
  chamber are one group (two and one in a beginners' land), where they always stood; one in a tunnel stands
  alone. Because a group comes as one, six kinds were made weaker (health times 0.8, blows times 0.75: Road
  Robber, Robber Archer, Magpie Cutpurse, Magpie Lookout, Redtide Cutthroat, Redtide Marksman): worked out so
  that a group costs a lone player of the land's level about what two of the old ones did, not played. Animals
  are as they were. Browser checks on a copy of their own (`_automatic_testing/camps/probe.config.ts`: 5207 with
  a throwaway game server on 5206, because on the shared dev copy another session's page may lead the
  creatures with another build): `pull.js`, `homes.js`, `havens.js`.
- **A camp can have a chief** (Antonia, 2026-12-30: "Towards the back of a camp, farthest away from civilization
  in directionality, there should sometimes, especially at higher levels, be some kind of a boss ... some kind
  of gold trim around his picture ... They, of course, drop extra loot. They're extra difficult"; in the genre
  an elite creature's portrait has a golden frame and a rare one's a silver one: only that idea is taken). A
  kind with `chief` (`src/beasts.ts`; also `elite` and with `prizes`) is the one of its kind; its camp entry
  stands at the very end of `CAMPS`, carries the name and the middle of the camp it belongs to, and `rear` in
  `src/combat.ts` puts it at that camp's far side as seen from the middle of where the land's people live, as
  far back as the land lets it. Its place is worked out before anything else is placed (`seats`) and everything
  keeps 16 m and more from it, so it is fought alone. It surely carries one of its three pieces (two uncommon,
  one rare) and a purse of 40 to 80 copper, and stays away ten minutes (`LYING.chief`). Four so far, none where
  a character sets out: Harl Tollhand (Robbers' Camp) and Old Tatter-Ear (the wolves of Howling Rise) on the
  Willow Road, Brack the Keelhauler (the Jungle Path) and Old Nightpelt (the Shade Thicket) on Pirate Cove; names
  and the twelve pieces are proposals, the pieces show other items' icons. Another chief is a kind at the end of
  `BEASTS`, a camp entry at the end of `CAMPS`, its pieces in `src/bag.ts`, German, and a new `PROTOCOL`.
  `_automatic_testing/camps/chiefs.js`, `walk.js` (each place is reached on foot) and `look.js` check them.
- **The chosen creature's frame shows its picture, a strong one's with a golden trim** (the same day; `drawTarget`
  in `src/main.ts`, `.target-pictured` and `.target-elite` in `src/style.css`): the picture is the one the quest
  lists use (`goalArtHost.picture`, taken a moment after the creature is first chosen), the level moves to a
  small round at its foot. Every `elite` kind has the trim, its name in gold and a frame that grows with its
  name. The trim is `public/ui/elite-trim.webp`, a ring of gold with ferns painted by gpt-image-2 on flat green
  (`bun _automatic_testing/camps/trim.ts`, then `python3 -I _automatic_testing/camps/trim-cut.py`, which prints
  how wide the ring's hole is: the rule's `inset` goes by that).
- **A creature that has just come back stands still first** (Antonia, 2026-12-30: "When an animal or an enemy
  responds, let them stand for a moment, and only then start attacking"; read as "respawns", the message was
  dictated): for `BACK_STILL` seconds (4) after `revive` it neither strolls nor notices anybody (`fresh` on a
  `Foe`, `src/combat.ts`), so whoever stands on its spot can step away. Struck in that moment, it fights back at
  once. Not built: a pause before a creature that has merely noticed a walker goes for them.
- **A creature that turns on somebody says so, and a taunted one runs** (Antonia, 2026-12-30: "when an enemy
  gets taunted and starts attacking you, they should make an attack sound and run towards you"; `roused` on a
  `Foe`, `TAUNT_RUSH` in `src/combat.ts`): each time a creature turns angry, by sight, struck or taunted, its
  own sound (`voice`, else the growl) is heard once within twenty metres, a few hundred milliseconds apart when
  several turn at once; a taunt makes one that was angry already say so again. For as long as a taunt holds it
  (six seconds) it comes at one and a half times its pace. Seen in the browser: a Heath Wolf 12 m off turned
  and closed at about 8 m a second (its own pace is 5.2). The sound was not heard, only that it is asked for.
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
  free one. The bar has two rows of `BAR_ROW` (8) places since 2026-12-29 (Antonia: "maybe we can introduce a
  second macro bar or make it wider"): the lower answers to 1 to 8, the upper (`.skill-slot-upper`) to the same
  keys with Shift (`shift1` … from the keydown in `src/main.ts`, by the key's place, not its letter). A touched
  device keeps one row. Whatever keeps clear of the bar adds `--bar-upper` (`src/style.css`). The upper row
  stands above the bar's box, not in it (Antonia, 2026-12-29: "the bar should be transparent and above the level
  bar", "not within a box"): its track in the grid has no height and its places are lifted past the level bar
  and the box's rim (`.bar-skills`, `.bar-skills .skill-slot-upper`), see-through until something stands in
  them. The cast bar, the info line and the windows that open above the bar add `--bar-upper` to stay clear.
  The upper row is only there while it is of use (the same evening: "show this bar only when i drag something
  into it for the first time and after at least 1 slot is used"): while something is carried that could be set
  down in it (`carrying` in `src/combat.ts` sets `bar-carrying` on `#skills`: the bar's own carrying, and the
  browser's drag of anything that carries `CARRIED`), and for as long as one of its places is taken
  (`bar-upper-used` on `#skills` and on the page, set at the end of `seatThings`). `--bar-upper` is nought
  unless the page has `bar-upper-used`, so windows only make room for a row that stays. Browser check:
  `_automatic_testing/bar/row.js`. Beside skills a
  place can hold a `Deed` (`src/bag.ts`, `standsFor` in `src/combat.ts`): a thing of the bag that is used as it
  is, or what the host's `deed(id)` knows: `make:<recipe>` (makes one at the workplace, the count is how many
  the bag's things are enough for) and `trade:<trade>` (opens that trade's page), both from `deed` in
  `src/trades.ts`.
  **Carrying on the bar** (`lifts`, `swap`, `setThing`, `seatThings`, `keepBar` in `src/combat.ts`; Antonia,
  2026-12-29: "i need to be able to reorder spells and drag usable items from my bag in there"): reordering was
  built before but never worked with a mouse, because the browser began dragging the skill's picture by itself
  and that cancels the press the bar's own carrying goes by. Every picture on the bar is therefore
  `draggable = false`: keep that for anything new that stands there. A thing of the bag that is used as it is
  (`useOf` in `src/bag.ts`: tonic, food, scroll, gadget, homestone, fishing rod) is dragged out of the bag onto
  a place (the bag's own drag carries its id as `CARRIED`); it shows how many are left, is greyed at none, and
  a click or the place's key does what a click in the bag does (`use` in `src/panels.ts`, the one place that
  knows how a thing is used). Set down on a skill, the skill moves to the next free place; a skill that is
  learned later comes first and the thing makes room; carried well away from the bar a thing leaves it, a skill
  stays. In what is kept a thing is written `thing:<id>`. A finger can carry on the bar (`touch-action: none`
  on what stands in a place); dragging out of the bag needs a mouse, as sorting the bag does.
- **The level bar** (Antonia, 2026-12-29: "make the level bar look fancier"; `#level-row` in `index.html`,
  `.bar-level`, `.bar-xp`, `.level-gem` in `src/style.css`): a groove in a golden rim between two medallions,
  the level now (`#level-now`) and the next (`#level-next`, filled where the bar is, in `src/main.ts`). Ten
  notches and the light on it are a layer over the `<progress>` (`.bar-level-track::after`); the fill is
  coloured glass with a bright leading edge and a gleam that crosses it every seven seconds (`xp-gleam`, off
  under `prefers-reduced-motion`). The four colours by how full it is are three variables a stage
  (`--xp-light`, `--xp`, `--xp-deep` on `.xp-far-N`), so a new look for the fill is written once. Its height is
  `--level-high` on `.bar`, which the bar's upper row is lifted by. Pointing at it shows the numbers
  (`describe(el('level-row'), …)`). Browser check: `_automatic_testing/bar/level.js`.
- **Skins are steadied far from the world's middle** (`src/steady.ts`; Antonia, 2026-12-30: "the human model
  jitters"): a skin's corners are moved on the graphics card by its bones' places in the world, in numbers of
  seven digits, and a land ten thousand metres out (land N at N * 1000) leaves a millimetre of slack: a face seen
  from near trembled. `steady(mesh)` works the bones out against the skin's own place first and hands over small
  numbers; `bindMatrixInverse` is nothing while the skin is drawn and is put back after. Every skinned mesh goes
  through it once after `bind` (`rigBody` in `src/body.ts`, `skinOver` in `src/loft.ts`): a new one must too.
- **The spirit walk** (Antonia, 2026-12-30: "if you die, you actually don't immediately respawn but you respawn
  at the nearest graveyard. Every village should have something alongside its graveyard, even if it's just a
  small monument. Then you walk there as a ghost ... Only when you're in the vicinity can you press Respond and
  then the ghost that you were walking as turns into a human", "everything is sort of gray and there's this
  sound, not whispers but a little bit like ghosty whispers. The character is semi-transparent"; "Respond" read
  as "respawn", the messages were dictated). Whoever is beaten lies for `DOWN` seconds as before and then does
  not wake: `wake` in `src/combat.ts` asks the game where (`wakeAt` in `src/main.ts`), and where a graveyard
  can be reached by doors (`nearestGraves` in `src/lands.ts`; no ship is taken) the answer is `spirit`: the
  body stays where it fell (`layDown`: a lying figure in what the character wore and a pale column of light,
  `remains`, its place kept on the device as `glimmerholt.spirit.<name>`, so leaving or reloading brings nobody
  back) and the player stands at the graveyard with no health (`ghost` in the fight code; `spirit`, `haunt`,
  `rise` on its outside). A spirit walks, jumps, swims and goes through doors; nothing sees it (every creature
  rule already skips a player without health), no spell mends it, and it can use no skill, thing, seat, person
  or homestone (`pointsAt`, `actOn`, `useNearest`, `use`). Within `RISE_REACH` (18 m) of the body, in the same
  land, the sign's button "Rise again" or the key for "use what is near" (E, the touch button, the controller)
  gives it `RISE_HEALTH` (half) of its health where it stands (`rise` in `src/main.ts`). While it lasts the
  page has the class `as-spirit`: the picture is grey with dark edges (`#scene`'s filter and `.spirit-veil` in
  `src/style.css`, the colour comes back over 1.8 s), the sign `#spirit` says how far the body is, the music is
  dimmed and `audio.spirit` plays `src/whispers.ts` (breath through four moving bands in a long room, made in
  the browser, no file; `_automatic_testing/spirit/whispers.js` renders it to a wave file and numbers). The
  figure is pale and half see-through through `ghostly` in `src/spirit.ts`, which gives each shape a pale copy
  of its material for the time (some materials are shared by every figure, so they are never changed
  themselves); others see a player without health the same way. Both maps then show one thing, the body, as
  a small headstone (`grave` in `MapsHost`, `headstone` in `src/maps.ts`), at the door towards it while it lies
  in another land. A lone player's body keeps a dungeon from counting as empty (`body` in the fight's host).
  The body's place is not among `SAVED_KINDS`: on another device the character is simply alive. Other players
  do not see the body, only the spirit. Browser checks: `_automatic_testing/spirit/walk.js` then `back.js`
  (beaten on the Willow Road, back, rise), `inside.js` (beaten in the cellars, a watcher, a reload, the door),
  `last.js` (German, seen by another).
- **Every land where people live has a graveyard** (`src/graveyard.ts`, the same day): nine graves round a
  monument with a light, in three looks (`Graves`): the elves' pale standing stones with a crystal at each
  foot (Dawnglade, Willow Road, Amberford), the farm country's headstones of the village's own stone inside
  a low wall (Wheelbrook, Stagwall's churchyard west of the chapel), the shore's driftwood markers behind a
  rope round an old anchor (Pirate Cove). It is the prop `graveyard` of a land's plan, always `late` (no tree
  moves; trees in it lose their size, the island keeps its ground clear through `keepClear`, no way lamp
  stands in it), built in `dress` (`src/lands.ts`) with each stone on the ground it stands on; the glade's is
  `GLADE_GRAVES`, built in `src/world.ts`. Its open side is its own +z, and a spirit rises `GRAVE_STAND`
  metres before its middle there (`graveyardOf`). A new land with people needs one such prop and an entry in
  `GRAVES`; an inside needs nothing, its spirits rise in the land outside. Free ground for one:
  `bun _automatic_testing/spirit/spots.ts <zone> <x> <z> [within] [room] [uneven]`; pictures of all six:
  `_automatic_testing/spirit/yards.js`. None has a name on a sign or a place on a map yet.
- **The creator's look step** (Antonia, 2026-12-30): no people row (the people is chosen in the step before);
  the calling's four buttons stand under the figure (`#gate-calling`); the buttons Rotate, Face, Run and
  Wireframe are gone: dragging turns the figure, and the wheel or two fingers drawn apart go nearer to the face
  and back (`near` in `src/creator.ts`; a choice for the head goes near by itself, one for the whole figure goes
  back). A character that is just begun is a woman or a man by chance with a look by chance (`fresh` in
  `showCreator`, `randomize` in `src/creator.ts`: face, eyes, tattoo, hair, beard, skin; people, calling and body
  stay, the tunic keeps its calling's colour), and "Randomize" at the top of the panel throws again. A draft
  opens as it was left.
- **A human's ears lie under every hairstyle that hangs from the crown** (`coversEars` in `src/hair.ts`): the
  short tousled Windswept too, through which an ear showed from behind.
- **The map can be searched** (Antonia, 2026-12-29: "add a big search capability that lets you search for people
  or skills or trades or professions or whatever and you find it, and it highlights on the map in a special way
  until you turn it off again"; `src/finder.ts`, the search block at the end of `buildMaps` in `src/maps.ts`,
  `.map-search`, `.map-found`, `.map-sought`, `.minimap-sought` in `src/style.css`): the field over the big map
  looks what is typed up in an index worked out from the game's own data (`index` in `src/finder.ts`: people by
  name and role, who teaches a trade, a trade's workplaces, who sells a ware, where something is gathered, where
  a recipe is made, houses with a sign, lands), in English and in the player's language; people and places come
  before wares and recipes (`KINDS`). A picked result (`sought`, kept as `glimmerholt.sought.<name>`) is lit on
  both maps with a mark of its own (`beacon`: a pale teal ring that beats round a star), at the door towards it
  where it lies in another land (`standsOn`, which the quest marks use too), and on the small map's rim while out
  of view; the big map turns to a land it lies in. Its tag beside the field and under the small map takes it
  away with a click. A land as a result only opens that land's map. Creatures are left out on purpose (they are
  on no map). A new kind of thing to find is another block in `index`.
- **The Trades window has two panes** (Antonia, 2026-12-29: "make it left shows all trades, greyed out what u
  dont have, colored what u have learned, with quests and skills and spells etc etc - all can be dragged into our
  macro bar"; `draw` in `src/trades.ts`, `.trades-*` and `.trade-pick` in `src/style.css`): on the left every
  trade, the learned ones in colour with their skill; on the right the picked trade's page (`shown`): what it
  is, its workplace or where it is learned, what it makes (`RECIPES`) or gathers (`NODES`), the tasks its
  teachers set (`tasks` in the trades' host, `tradeTasks` in `src/main.ts`: what runs first, tasks of lands out
  of reach left out) and the way to give it up. A learned trade's head row and its recipes are dragged onto the
  bar (`carried`, the same `CARRIED` data the bag uses).
- **A teacher carries their trade's picture over their name** (`signOf`, `ringSign` in `src/village.ts`; Antonia,
  2026-12-29: "herbalist / alchemist should not be traders, they should have the teaching / profession icon above
  them"): whoever has `teaches` shows `TRADES[…].art` in a golden ring, also when they sell what a pupil needs
  (they keep their wares and the "Trade" row); whoever only sells shows the bag. It does not go by the player's
  level: below level 15 the teacher's row reads "Learn this trade (from level 15)" and is switched off. The
  pointer over a teacher says "Talk".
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
- **A child speaks with a child's voice** (Antonia, 2026-12-30, of Little Wren in Staveholt: "kids should have a
  kid's voice"). A child is whoever is set small without being set broad (`CHILD` in `src/villagers.ts`: below
  0.9 of a grown-up's height and no `girth`; dwarves and gnomes are broad): Little Wren, Pip of Wheelbrook, Tam
  Halfpenny of Pirate Cove. `villagerVoice(id)` says how much higher they speak (1.22, 1.18, 1.12: the smaller
  the higher), and `greet` in `src/audio.ts` plays a recording that much faster with the pitch going along
  (`preservesPitch = false`). **A child also says a child's words** (the same evening: "vielleicht sollten
  kinder auch sowas sagen wie 'hallo!' - more innocent"): `CHILD_GREETINGS` in `src/tongue.ts` ("Hello!",
  "Hello, you!", "Oh! Hello!", "Hello! Who are you?", "Hello, hello!"; German beside them in `src/de.ts`) in
  place of the elves' or the plain greetings, whatever its people, and "Bye!" at parting. The talk's host says
  who is a child (`child`), and `greet` is told which greetings the number counts in (`'elven' | 'plain' |
  'child'`). Their recordings are `public/voice/<de/>child-<n>.mp3`, one voice for girls and boys, spoken by
  `bun _automatic_testing/plain-voice.ts child` (OpenAI's speech model, voice "coral", asked for a child's
  manner and not a child's pitch: the pitch comes from the faster playing); `… plain-voice.ts plain` speaks the
  grown-ups' twenty anew. A new child needs nothing but its height. The Sounds tab
  (`_automatic_testing/animations.html#sounds`) has a grown woman's greeting, a small child's and an older
  child's side by side. She has not heard any of it yet; recordings by a real child's voice would be the next
  step if this is not good enough. A child's figure is still a grown-up's set small.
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
  slot where nothing is worn is put on at once, however it was come by: found, given, made, handed over, and
  since 2026-12-30 also bought (Antonia: "gathering something that I haven't yet equipped should auto-equip";
  `placed` in `src/bag.ts`, the one rule `add` and `buy` both go by, also for bags; a full backpack does not
  keep such a piece out). What is worn already stays on. Test page: `_automatic_testing/gear.html?body=0&calling=2&worn=hooded-cloak,cord-sash,…&run=14`.
- **A chest piece has a cut** (Antonia, 2026-12-29: "we need also long sleeved dresses and shirts and armor"; `Cut`
  in `src/body.ts`, `cut` on an item in `src/bag.ts`). Without one it is the short tunic (a man's laced vest) over
  bare arms, as before. `shirt` and `gown` are cloth with sleeves to the wrist: a shirt over trousers, a gown with
  the long skirt on whoever wears it, a dress on a woman and a robe on a man (`trousered` says who shows legs,
  `skirt` in `src/ranger.ts` lets the skirt come and go with what is put on). `leather`, `mail` and `plate` are
  armour over trousers; leggings whose `cut` is one of those three are leg armour (`Garb.legs`). All of it is
  painted in `bodyMap` (`sleeved`, `bodice`, `skirted`, `legged`). The arm's own strip in the picture begins at
  `armFrom`; on a man's shoulder, between the trunk and that strip, the picture lies askew, so nothing with a hard
  edge is painted there (plate's lames fade out towards the breastplate). Mail and plate shine: `bodyMap` hangs a
  second small picture on the first (`userData.sheen`: roughness and metalness) and `wearMap` puts both on the
  material. Plate brings a real plate on each shoulder (`pauldron` in `src/attire.ts`, one mesh a shoulder, turned
  part of the way with the arm). `PLATE_SHINE` is low in metalness on purpose: with more, armour goes black at
  night. New pieces: Linen Shirt, Huntsman's Shirt, Festival Gown, Mail Hauberk (at Pell, Eirin Silk, Mirela
  Plate, Wilkin Buckle and Merrit Tally); the three robes are gowns, the two jerkins leather, the Iron Cuirass
  plate, Iron Greaves and Hide Leggings leg armour, so Stagwall's knights stand in plate. The four new pieces
  show other items' icons. Test page: `_automatic_testing/garb/garb.html?sets=linen-shirt;festival-gown;leather-jerkin,hide-leggings;mail-hauberk;iron-cuirass,iron-greaves`
  (`pose=self|hold|guard|run|sit`, `folk=1`); `bun _automatic_testing/garb/uv-dump.ts <folder>` draws where arms
  and legs lie in the body's picture, `bun _automatic_testing/garb/words.ts` lists every piece with a cut and its
  German name.
- **Helms that cover the whole head** (Antonia, 2026-12-29: "there should also be helmets that cover the whole
  head"; `FullHelm` and `fullHelm` in `src/attire.ts`, `helm: 'great' | 'visored'` on an item; `helm: true` is
  still the open cap). The Great Helm is a flat-topped pot with an eye slit and a cross of brass, the Visored Helm
  a rounded helm with a comb and a visor. Each is one mesh of one metal with a colour at each corner (`tinted`),
  and under it a dull curtain of mail over the neck, which is a mesh of its own: as part of the shining helm one
  of its faces mirrored the light like a strip of bare neck. Under a full helm the figure puts away whatever
  hangs on the head (hair, ears, beard, eyes, brows: `adorn` in `src/ranger.ts`), so an elf's ears do not stick
  through. A band laid on a faceted wall has to share the wall's faces (`band`), or it dips into them. Sold by
  Mirela Plate and Wilkin Buckle; of Stagwall's knights the keep's two guards wear the great helm and the
  palace's two the visored one (`helmed` in `src/villagers.ts`). Both show the Iron Helm's icon.
  A third, the Duskwatch Helm (`barbute`; Antonia, 2026-12-29, with a picture of another game's helm: "add one of
  these too"): only the kind is taken, a closed helm of dusky steel whose face is one T-shaped opening bound in
  brass, with a brass band round the brow and a comb. The shape is our own, not that picture's. Behind the
  opening lies a dark lining, and in it the wearer's eyes: lights in an elf's own eye colour (the figure hands
  `fullHelm` its eye colour and whether its eyes shine), a dull glint for a human. Brass on a helm is worked out
  from the helm's own colour (`BRASS` in `fullHelm`), so it stays brass on any steel.
  `bun _automatic_testing/garb/head-bounds.ts` says how far the head reaches in the space a helm is built in.
- **The pirates' outfit** (Antonia, 2026-12-29: "add pirate outfits - with hat and eye patch and a bigger saber
  sword"). A head piece can be a hat (`hat: 'tricorn'` on an item, `tricorn` in `src/attire.ts`: a three-cornered
  hat in the item's colour with a gold edge and a red plume; the hair stays under it) and can carry a patch over
  the left eye (`patch: true`, `eyePatch`); an item with `patch` alone is the patch and nothing else. The cut
  `coat` (`src/body.ts`) is a captain's coat: open down the front over a white shirt, faced and piped, with gold
  buttons, deep cuffs and skirts over the hips. Leggings may have stripes (`stripe` on the item, `Garb.stripe`):
  only down the front and back of the leg, because the picture is stretched round its sides. `saber` in
  `src/arms.ts` is a longer, broader, curved blade with a shell and a knuckle bow (`carried: 'saber'`; it stands
  and fights like a sword: `stanceOf` in `src/ranger.ts`). Items: Tricorn Hat, Eye Patch, Corsair's Hat (hat and
  patch), Buccaneer Coat, Captain's Coat, Striped Breeches, Boarding Saber, all sold by Brisa Knott in Pirate
  Cove; the Heron Cutlass is a saber now. Three of the town's people wear it (`worn` on `ondra`, `dorro`, `rook`
  in `src/villagers.ts`). They show other items' icons.
  Two more outfits (the same day: "we should have two different ones. One maybe a little bit darker as well:
  darker pants, darker shirt, but the blue and the red look great"): the deckhand's (Deckhand's Shirt, a shirt
  with `hoops`, that is rings of a second colour round body and sleeves; Deckhand's Breeches; Deckhand's Bandana)
  and the dark Blackwater one (Blackwater Vest, the cut `vest`: a black leather vest with pewter buttons, cut
  away at the arms along the same bow as a man's own vest, over a shirt whose colour is the item's `under`;
  Blackwater Breeches; Blackwater Bandana). `under` also colours the shirt under a coat. The head cloth is
  `hat: 'bandana'` (`bandana` in `src/attire.ts`). It lies close to the head (Antonia, 2026-12-30, of the first
  one, a half ball blown up as a whole until the hair fitted in: "the bandana needs to be closer around the
  head"): the cloth is a net of rings round the head, and every point of it lies just clear of what is under it
  there, the bare skull (`skullAt` of `src/hair.ts`) or the hair (the hairstyle hands back its `mesh` for
  that; `strewn` samples its faces, `reach` lifts the net's points), at most `BANDANA.most` off the skull, so
  only a knot, a tail or a crest comes through. The same way fits anything else that is to lie on a head of
  hair. `_automatic_testing/garb/garb.html?…&styles=0,8,16` gives each row of the test page its own hairstyle.
  Brisa Knott sells these six as well; `sibbet` and `tam` wear them.
- **Pirates are humans and trolls** (Antonia, 2026-12-29: "pirates should be humans and trolls mostly"). Pirate
  Cove's townsfolk and the Redtide crew were humans already. The crew now wears the pirates' outfits
  (`REDTIDE_WEARS` in `src/beasts.ts`, one outfit to each look; `humanoid` takes `outfits` and puts them on like
  a player's gear, the weapon stays the kind's own, now a saber) and its two bosuns, Hob and Nail, are trolls:
  the Moss Troll's own shape with `pirate` in its look (`src/troll.ts`: a three-cornered hat on the head bone, a
  sash in place of the hide, a cutlass in place of the club, for one of them a patch over the eye). Kinds and
  camps are the same as before, so no creature's number changed and `PROTOCOL` stayed. Not done: trolls among
  the townsfolk (there is no troll that can be a villager: villagers are the players' figure), further troll
  kinds in the crew (new kinds and camps mean a new `PROTOCOL` and restarted servers).
- **Whether a helm is drawn is the player's choice** (Antonia, 2026-12-29: "whether or not a player wants to render
  a helmet should be a setting in game settings"): "Show helmet" on the Menu's Gameplay page (`#settings-helm`),
  kept on the device as `glimmerholt.helm` (`helmShown`, `showHelm` in `src/bag.ts`). Switched off, `shownOf`
  leaves the helm or hat (any head piece with `helm` or `hat`; a circlet and a patch alone stay) out of what the player shows:
  `showGear` in `src/main.ts` uses it for the figure, the character sheet and the line the other players are told,
  the characters' screen for its preview. The helm is still worn and still counts. The Gameplay page is now
  there on touch and before the game too; only look mode's row and hint (`.setting-look`) are left out there.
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
- **Who plays where** (Antonia, 2026-12-29: "most things on mainland should be collective - so after a class
  questline all alliance (good ppl) folk should meet there. We need dwarves and gnomes too"). The good peoples
  are elves, humans, dwarves and gnomes (`PEOPLES` in `src/worldplan.ts`; `open` says which a player can be:
  elves and humans so far). Each sets out in a land of its own and stays among its kind until its calling's
  quest line ends, about level 18; those lands lie in the areas that name `peoples`. The Lantern Isle is the
  elves' alone (Antonia, 2026-12-29: "shaefland shouldnt be in lantern isle - that is for elves only"): the
  Dawnglade, the Willow Road, Amberford, the ship to Pirate Cove. The humans' homeland is Hearthmoor on
  Tideworld: the Sheaflands and their own city, Stagwall (see "Stagwall" below). **Emberreach is the other
  side's**, the undead's and the evil peoples' (the same day: "emberreah is supposed to be for the undead and
  evil side"): no good people sets out there. Every other area belongs to no one people: all are shared, from
  level 18 up. "Alliance" is her shorthand and another game's name: the league of the good peoples has no name
  in Glowmere yet, and must get one of its own before it is shown. The dwarves and the gnomes have their
  homelands side by side in Tideworld's south-western mountains since the evening of 2026-12-29 (she sent a
  map of another game's dwarven and gnomish lands in the mountains of a continent: "maybe like this"; only the
  idea is taken; they stood in Emberreach's north for an hour, until her word about Emberreach): the Greystair
  Highlands with the city Hammerdeep for the dwarves, the Hollow Hills with the city Brasswick for the gnomes,
  both levels 1 to 18 and both proposals. Neither is built and neither people can be played (Antonia on
  building them: "no dont build darves, or do something simple so that u can build the storyline": see "The
  Gathering" below). With three homelands on Tideworld, the areas that touch one were levelled for whoever
  steps out of it (19 to 30) and the levels rise from there to the south-east and the southern tip; no area's
  ground was changed, so the painted sheets stayed valid. A sheet marks where peoples set out with a pennant;
  an area's card says who sets out there and who is still to come, or "For all peoples together".
- **The Gathering: the four good peoples meet in Pirate Cove** (2026-12-29; `src/gathering.ts`, German in
  `src/de-gathering.ts`, both hooked into `src/story.ts` and `src/de.ts` like the Sheaflands' files). Six
  quests `pact-*` from level 18, the first from Harbourmaster Ondra Vane once `isle-landing` is done: an elf of
  the Dawnglade (Faelan Reedlight), a farmer of Wheelbrook (Wat Barleymow, id `barleymow`: `wat` is Stagwall's
  town crier), a dwarf of Hammerdeep (Ottar Kettlebrand) and a gnome of Brasswick (Nettie Thimblewick) have
  each come because the Dimming has reached their home. The player fetches the dwarf's chests of cold coal from
  the Redtide stragglers, catches lantern beetles in the gnome's jar and holds it up over the Drowned Stair,
  hangs the four banners on the Landward Gate and has the compact written into the harbour book (gift: Signet
  of the Four). The league they found is not named: the texts say "compact". All names are proposals. **The
  dwarf and the gnome are something simple on purpose**: the players' figure with a human's look, set shorter
  and broader by `height` and the new `girth` in `src/villagers.ts` (`_automatic_testing/envoys.html` shows
  the four side by side). What came with it and is there for everyone: `plain: true` on a villager (`Folk` in
  `src/story.ts`) means no greeting in the elves' tongue wherever they stand; a quest thing may say `stays`
  (what was done to it is still there after the quest is handed in) and `turn` (all its pieces face one way);
  the shape `pennon` is a pole whose banner appears when it is worked (`thing` in `src/village.ts` gets the
  piece's number for its colour); and a name plate is as wide as its words (`nameplate` in
  `src/character.ts`: long names and trades were cut off at both ends, "Harbourmaster Ondra Vane" too). A
  broad figure does not pull its plates wide (`src/village.ts`). No creature was added and none counts for
  these quests, so the creatures' numbers are the same as before (551, checked by their homes before and
  after): no new `PROTOCOL`. `bun _automatic_testing/gathering/check.ts` checks people, chain, items, German
  and that no two villagers share an id; `bun _automatic_testing/gathering/spots.ts` snaps places in Pirate
  Cove to reachable ground. Not there yet: voices, the next land behind the gate, a branch for `pact-` in the
  quest mindmap's script.
- **Every land has one place in that world**: `METRES` (10.5 m to a unit of the world's sheet) and an area's
  `heart`, where the first of its open lands lies; the others follow from there by their gates, so a land added
  later moves none of them (`groupOf`, `unitOf`, `unitAt` in `src/maps.ts`). All maps are drawn from it, so they agree: the world's sheet and a sheet for each continent
  (`buildAtlas` in `src/worldmap.ts`), the sheet of a region (the old "realm" sheet in `src/maps.ts`: the area
  the looked-at land lies in, its own coast and neighbours from the world plan under the lands, named after the
  area, never "Glowmere"), and a land's own map, which shows the world round the land instead of a dark void
  (`atlas.ground`). The steps in the map's head are world, continent, region, land, inside; a right click or
  the wheel goes up one step; on the world's sheet only whole continents answer to the pointer (one light
  wash over the continent with its islands, a card with its name; "first we only have continent selection"),
  and a click leads to the continent and nothing nearer. A ship's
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
  aligned, pointing works; a stale mark falls back and does not even fetch the picture). Painted so far, all
  on 2026-12-29 by OpenAI's gpt-image-2 from the concept as the seed image (square, 1024 pixels, one
  generation each; the prompt asks to keep the geometry exactly and for no lettering, compass or frame, and
  says which colour of the concept is which terrain): the world, Tideworld, Emberreach, the Hook Coast and the
  Lantern Isle (painted twice: the second time after the Sheaflands had left the island and its mark had
  changed). Hearthmoor's region is not painted: Stagwall is still being built. **A painting is laid onto its
  concept before it goes in** (`python3 -I _automatic_testing/world/fit.py <concept> <painting> <fitted>`,
  then `paint.py <fitted> <id>`): the model keeps the coasts, but it drew Emberreach's south 3.6 percent too
  long, which would have put every border and name there beside the painted land; `fit.py` compares the
  coast lines piece by piece, says how far the painting lies off (`--check`) and pulls it into place.
  Sources, fitted pictures and overlays are in `_automatic_testing/world/painted/`, the concepts with their
  marks in `_automatic_testing/world/drafts/`. On painted ground the game writes names in full ink with a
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
- **Money is copper, silver and gold** (Antonia, 2026-12-29: "coins should turn into silver and gold, like
  conversion"): a purse is still one number (`coins`, now counted in copper); `COINS` in `src/bag.ts` says a
  hundred copper make one silver and a hundred silver one gold, `coinsOf(amount)` turns an amount into numbers
  with coin pictures (`public/icons/coin-copper.png`, `coin-silver.png`, and `coin.png` for gold; the two new
  ones are the gold coin recoloured), and `withCoins(text)` does that for every "N glimmer" in a text. Texts
  keep writing amounts as "N glimmer" (also in German, "N Glimmer"); tips, toasts (`showToast`), the purse, the
  merchant's prices, the repair row and a quest's reward all show them as coins. Glimmer dust is a thing and is
  left alone. A fallen creature's coins show as one coin with a number when they are of one metal, else as a
  purse. Prices and rewards were not changed: with today's numbers silver comes after a few quests, gold only
  at ten thousand copper, which nothing in the built lands reaches yet.
- **Bags go into the four fields beside the backpack by themselves** (Antonia, 2026-12-29: "collecting bags
  should auto-equip them in the bag row"; `src/bag.ts`): an item of kind `bag` gives the backpack `room` more
  places while it lies in a field (`BAG_FIELDS`, kept as `bags` in the bag's saved state; `bag.size` is the
  backpack's `BAG_SIZE` of 24 plus the bags'). However a bag is come by (`add`: found, given, handed over; `buy`),
  `stow` (through `placed`) lays it into the first free field; with all four taken it lies in the backpack, where a click puts it
  in place of the smallest bag if that one holds less (`carry`). A click on a field takes its bag out (`unpack`),
  only while the places left still hold everything. The fields are drawn by `drawBags` in `src/panels.ts`
  (`#bar-bags`, `.bag-slot-full`); the bag window is four fields wide and grows a column for every six places
  (`data-wide`, up to eight, then downwards). Three bags so far, names proposed: Belt Pouch (4), Traveller's
  Satchel (6), Wayfarer's Pack (8), sold by Pell, Odalys Penny, Merrit Tally, Wilkin Buckle and Brisa Knott;
  their icons were painted by gpt-image-2 with the old bag icon as reference (sources in
  `_automatic_testing/bar/`). No creature drops one and no quest gives one yet. Browser checks:
  `_automatic_testing/bar/test.js` and `test2.js` on the dev copy (guest with a seeded bag; `glowmereBag` is the
  bag in the development copy), `built.js` against a throwaway copy of the built game.
- **The quest book** (Antonia, 2026-12-29: "die müssen in einem Questbuch alle erscheinen, weil man kann aktuell
  gar nicht scrollen", "man muss Quests auch wieder abgeben dürfen"; `src/questbook.ts`, `#questbook` in
  `index.html`, key L and the bar's Quests button, `openBook` in `src/main.ts`): every running quest on the left,
  under the land it was given in and numbered as on the maps, the chosen quest's page on the right
  (`dialogue.page(quest)`: the page the old journal showed), and under it "Highlight on the maps", "Show in list /
  Take out of list" and "Give up", which is asked a second time in the window itself. Giving up is `log.abandon`:
  the quest is as if never taken, its giver offers it again, and `takeBack` in `src/main.ts` takes back what it
  handed out (`carries`). The list on the screen holds a few: a quest's `listed` flag in the quest log
  (`LISTED_MOST`, 6: a new quest is listed while there is room; quests from before are listed by their place),
  plus the quest picked out on the maps; it scrolls when it is too tall and names the rest (`#quests-more`). A
  quest's number is `data-n` on its badge, the same in the book, the list and on the maps. The whole list can be
  switched off in the book (`glimmerholt.questlist` on the device). The talk window and the book are pages in the
  same place: opening one closes the other.
- **A teacher's task is for whoever holds the trade** (Antonia, 2026-12-29: "erst den Beruf annehmen und dann
  hat man einen ersten Beruf-Quest"): a quest may name a `trade` (`src/quests.ts`), and is locked until
  `log.knows(trade)` says it is held (set from the trades in `src/main.ts`). All twenty tasks of the teachers
  name theirs, and `brew-leaves` names herbalism. Learning a trade at its teacher lays the teacher's first task
  before the new pupil at once (`choose` in `src/dialogue.ts`). A running task whose trade is not held goes back
  to its teacher (`log.shed`, at entry and whenever a trade is learned or given up: `changed` in the trades'
  host), and a toast says so. A teacher always shows the row "Learn this trade", also with nothing else to say.
  `bun _automatic_testing/questbook/check.ts` checks that every such task names a real trade, has its German,
  and that whatever asks for a trade's work names the trade.
- **Workplaces answer to the pointer** (Antonia, 2026-12-29: "wo ist denn die Esse?"; `benchUnder` in
  `src/main.ts`, `workAt` and `atHand` in `src/trades.ts`): over the prop of a trade's workplace (`STATIONS`) the
  pointer shows the gear and the trade's name; a click, or E from within `AT_HAND`, opens the Trades window at
  that trade, and says why not when the trade is not learned or the character stands too far off. A fire only
  answers to someone who has learned cooking. The smith's `forge` is built in `src/workshop.ts` like the other
  workplaces (hearth with coals, hood, chimney, bellows, anvil, quench tub, a light of its own); it was a grey
  block nobody took for a forge. It is no `Workshop` kind: in town it keeps its part in the sowing of the trees.
- **Herbs are their own pictures, in fixed places, more kinds with a land's level** (Antonia, 2026-12-29: "plants
  stay in the same location always and they have a look that is very unique to them ... place them as 2D planes
  that are always facing the user ... pretty much exactly the same as they look in the inventory", "in the lower
  levels, only 2 or so different herbs exist ... every 10 levels, 2 new ones ... depending on the area").
  `src/herbs.ts` lists fifteen herbs (`HERBS`: the lowest level of the lands a herb grows in, the herbalism it
  asks for, its worth); the bag's items come from that list. Two kinds for every ten levels, one above all; a land
  whose creatures reach into the next ten levels has those herbs too. Placed so far: silverleaf and lampwort
  (Willow Road, Amberford, Stagwall's pasture), duskbloom and emberthistle (from level 11), tidefern and saltrose
  (Pirate Cove); the other nine wait for lands of their levels. All names but Silverleaf and Duskbloom are
  proposals. A herb's place is an entry of `NODES` (`herb(id, spots)` in `src/trades.ts`) and never moves: new
  ones go at the end, found by `bun _automatic_testing/herbs/spots.ts` (reachable, dry, clear of ways, houses,
  people, quest things and other places). In the world a herb is a `THREE.Sprite` of its picture standing on its
  foot (`herbLook`, `HERB_TALL` in `src/village.ts`); it is not lit, so it shows at night. The pictures were
  painted as two sheets on flat magenta by OpenAI's gpt-image-2 (the models that could paint on a clear ground
  are gone) and cut by `python3 -I _automatic_testing/herbs/cut.py <sheet-a> <sheet-b> public <contact sheet>`
  into `public/herbs/<id>.webp` (the cut-out) and `public/icons/<id>.png` (the same picture on the icons' dark
  ground). A new herb needs a line in `HERBS`, its name in `SHEETS` of that script, German in `src/de-story.ts`
  and places. Not there: recipes that use the thirteen new herbs (they can be picked, handed on and sold).
  **Herbs are few** (an hour later: "i think the herbs are too frequent"): under the sky a land keeps about half
  the places it first had, the ones lying furthest apart (`bun _automatic_testing/herbs/thin.ts`): 12 on the
  Willow Road, 7 in Amberford, 11 round Stagwall, 9 on Pirate Cove. Keep to that when placing herbs in a new
  land: about a dozen places for all its kinds together. Places under ground were left.
- **A gathering place is everybody's** (the same day: "if she reloads the game, they respawn. Since this is
  global for everyone, they shouldn't ... somebody can take it away from another player on the same realm ...
  Same goes for the mining thing"; `src/nodes.ts`, `pick` / `picked` / `nodes` in `shared/protocol.ts`, `pick` in
  `server/index.ts`). When the work on a herb, a vein or a dig site is done, the game asks the server for what
  is there (`pick` with the place's number in `NODES`); the first to ask gets it, every game hides the place for
  `NODE_BACK` seconds (75, on the server's clock), a second asker is told "Someone else was quicker", and a
  player who comes in later is sent the list of empty places. So a reload brings nothing back. The server keeps
  this in memory only: its restart fills every place. A full bag is noticed before the server is asked. Water
  is never used up. `PROTOCOL` went to 14 for this, and to 15 when the herbs were thinned out, because that
  changed the places' numbers.
- **Places gathered at are marked on the maps** ("once I've picked one up, you should mark them on the map and
  with the same icon"): `src/nodes.ts` remembers each place a character has gathered at, by what is there and
  where (`glimmerholt.found.<name>`, kind `found` in `SAVED_KINDS`), and both maps draw the bag's icon of it in a
  small round frame (`finds` in `MapsHost`, `findArt` in `src/maps.ts`), paler while the place is empty, with a
  card when pointed at. Only while the trade is held. Herbs, veins and dig sites alike.
- **Linen comes off seven in ten of those who wore cloth, for anybody** ("every 0.7 or so humanoid ...
  otherwise, the linen stuff won't even work"; `LINEN_ODDS`, `rags` in `src/trades.ts`): until then only a
  tailor or a bandager got any. Read as linen scraps, not finished bandages. Silk still needs a tailor of 25.
- **Fifteen things a brewer makes, and brewing teaches three points a potion** (Antonia, 2026-12-29: "increase
  level for alchemy faster, 1 point per potion is a bit little", then "add way more potions"). `LEARNS` in
  `src/trades.ts` says how far one piece of work takes a trade's skill where that is more than one point
  (alchemy: 3). The alchemy recipes stand in `RECIPES` in the order of their skill, a new one every five or ten
  points: five that mend at once (Glade Tonic to Saltrose Restorative), three elixirs of strength, two draughts
  that harden the skin, three flasks to throw; each of the six placed herbs goes into several. **A drink can
  carry an `effect`** (`bless`, `guard` with `power` in seconds): it is then used through `combat.apply` like a
  scroll of that effect (`use` in `src/panels.ts`), only without the raised hands, and its card shows its `note`
  in place of the healing line. A thrown flask is a plain `gadget`. The twelve new icons were painted as one
  sheet on magenta and cut by `python3 -I _automatic_testing/potions/cut.py <sheet> public <contact sheet>`,
  which uses the herbs' cutting. All names are proposals. Not there: tasks that ask for the new potions.
- **A task can wait for a trade's skill** (Antonia, 2026-12-29, with a picture of the alchemy tasks: "some quests
  should only show up once trade is at a specific level"): a quest with a `trade` may name a `skill`
  (`src/quests.ts`), and is locked until the trade is learned that far (`log.knows(trade, skill)`, set from
  `trades.skill` in `src/main.ts`). A task already running stays. Five have it, each what its goal takes:
  `trade-leather` 10, `trade-feast` 20, `trade-iron` and `trade-draughts` 25, `trade-blades` 35;
  `bun _automatic_testing/questbook/skills.ts` lists every trade task with the skill its goal takes and the one
  it names. The Trades window's task list says "Skill 25" for such a task instead of "Later"; when a skill
  grows the trades tell the game (`grown` in their host), so the mark over the teacher's head appears at once.
- **Things have a quality, shown by colour** (Antonia, 2026-12-30: "gear can have ... blue and yellow and pink ...
  research it and do it the same way as World of Warcraft"; the genre's ladder, in colours tuned to Glowmere's
  panels). `Quality` in `src/bag.ts`: poor (grey), common (no colour of its own), uncommon (green), rare (blue),
  epic (purple), legendary (orange). `qualityOf(id)` decides: an item's own `quality` where it names one; else
  spoils are poor; what any merchant sells is common, however useful (`merchantsSell`, told from `src/main.ts`,
  because the bag knows no people); of the rest, gear with a bonus that sells for more than `PLAIN_WORTH` is
  uncommon (what quests hand out, what the trades make), and so are runes, scrolls, gadgets and drinks with an
  effect; everything else is common. Rare by name were made: the Spider Queen's and Mother Magpie's gifts, the
  Hollow King's three rewards, Saltscar's two, the Pearl Pendant, the Signet of the Four and the four callings'
  last weapons. **Rule for new items**: a dungeon boss's piece is `quality: 'rare'`, a dungeon's last reward
  `'epic'`; a quest's reward with a bonus is uncommon by itself as long as no merchant sells it. No numbers were
  rebalanced: a better colour is meant to mean better numbers for the level, so keep to that when adding gear.
  Where it shows: `showQuality(element, id)` puts `quality quality-<name>` on whatever shows a thing that is not
  common, and `describeItem` (`src/tip.ts`) gives a card whose title has the colour. The `.quality` rules in
  `src/style.css` write a name in `--quality` and frame a tile in it: the bag's tiles (poor ones dimmed a
  little), the bag fields, worn gear (a worn piece's frame is its quality now, pale for a common one; it used to
  be green for anything worn), a merchant's row and name, the loot window (which got a card with "Click to take
  it."), a quest's reward rows on the talk pages and in the quest book (in darker inks on the paper: `.talk`
  sets its own `--quality-*`), things of the bag on the bar, the "Worn now" card. Frail and broken gear and a
  ware that is red because the character cannot use it keep their own frames. `bun
  _automatic_testing/quality/list.ts` lists every item by its quality. Not coloured: toasts ("+1 …"), the Trades
  window's lists, the map's search results. Seen on a test copy in English and German; a merchant's row and a
  loot tile above poor were only seen with the class set by hand, because no merchant sold and no creature
  dropped such a thing then.
- **A dungeon is a land where nothing comes back** (Antonia, 2026-12-30: "build a new dungeon in the pirate area
  ... you go in there, nothing respawns, and you have to clear the entire dungeon. There's multiple people you
  have to kill along the way ... And then there's a pretty big reward at the end"). `dungeon: true` on a land in
  `LANDS` (src/lands.ts) is all that makes one. What falls there stays down for as long as anybody is inside
  (`felled` in src/combat.ts gives it no time to come back, and its body stays lying); once the place has stood
  empty for `DUNGEON_EMPTY` seconds (180) the leading game puts all of it back (`stale`, `emptied`, at the start
  of the frame loop). There are no copies of a dungeon: it is one place for everybody in the world, so a second
  party walks into the first one's work, and the door says so ("Somebody has been at work here: 38 of 41 still
  stand", `combat.standing(zone)`, shown by `doors` in src/main.ts; a fresh one says what a dungeon is). A lone
  player's run survives a reload: what lies fallen is written down on the device every few seconds
  (`glimmerholt.run.<name>`, `keepRun`; not a saved kind, it never reaches the server) and picked up again if
  the player was inside less than `DUNGEON_EMPTY` seconds ago; with others in the world the leading game's word
  counts. A dungeon's camps are `fixed` (exactly as many as planned, whatever a quest asks for: `HERDS`), three
  to a chamber at most, and the fight code warns in the console if one of them found no home. Its keepers are
  elite kinds with `prizes` (src/beasts.ts): each surely carries one of those pieces and a purse of 40 to 80
  copper; a piece travels in the creatures' snapshot as its place in `carriedBy(kind)`, and a piece that is put
  back says which it is. One piece for everybody, taken by whoever clicks first: there is no rolling for it.
- **The Wreckers' Hold is an ordinary cave again** (Antonia, 2026-12-30, with a picture of its mouth: "this
  shouldn't be a dungeon anymore. It's one in Pirate Cove. I want only the other one to be a dungeon"): its land
  no longer says `dungeon`, so what falls there comes back as in any cave (five minutes, a keeper ten), there
  is no ribbon on the frame and no notice at the door. Its camps stay `fixed` (the quest still wants all 37),
  its keepers still stand at their places, and a keeper's piece is a lucky find there, one time in four
  (`PRIZE_ODDS` in src/combat.ts: a piece is sure only in a dungeon). Its quest's warning now only says to go
  with a party. What follows describes it as it was built that morning; read "dungeon" there as "cave".
- **A door says where it leads** (the same message: "when going into this cave, show me a name on hover"):
  `doorOver` in src/main.ts hands the pointer's word the name of the land behind the door, shown above "Enter",
  "Leave" or "Go through".
- **The Wreckers' Hold** (zone `hold`, levels 23 to 25; src/wreckers.ts, German src/de-wreckers.ts, furniture
  src/holdthings.ts, `HOLD` and `CAMPS_HOLD` in src/lands.ts) was built as Pirate Cove's dungeon and the first
  of its kind. Its story: the Light burns again and ships still go onto the reef, because wreckers hang a second light
  on the crag. Their den lies under the crag; its mouth is at the crag's west foot (`SIGHTS.hold` in
  src/isle.ts, `caveMouth` builds both cave mouths), with a ship's lantern beside it. Fifteen chambers, 37 crew
  (`HOLD_CREW`: Hold Wrecker, Hold Lookout, Hull Breaker, Salvage Crab, all counting as `wrecker`) and four
  keepers (`HOLD_KEEPERS`): Quartermaster Dessa Crookfinger, Old Ironshell (a crab the size of a boat), Deadeye
  Kessa Thorn (shoots), and Gorrum, the Wreck-King (a troll) in the last hall. Six quests `hold-*` from level 21
  after `isle-oil`: Ansel Wick's word to the Harbourmaster, then one for the whole crew ("Not One Left
  Standing", 37 of 37, with the dungeon's rule as its `warning`) and one for each keeper, all open at once. The
  big reward: the keepers' pieces are of rare quality, the Wreck-King's quest hands over a weapon of epic
  quality for the player's calling (Stormglass Staff, Reefbreaker, Keeper's Crook, Wrecker's Whisper), and the
  hoard behind his chair holds five silver and the Salvager's Sack, a bag of ten places. All names are
  proposals. The new items show other items' icons. `bun _automatic_testing/hold/check.ts` checks quests,
  creatures, what they carry, German, the chambers' numbers, the chest and the doors; in the development copy
  `glowmereCombat()` is the fight code, for tests that fell a creature by the leading game's own hand
  (`hitFrom`); `_automatic_testing/hold/cdp.ts` drives a headless Chrome of one's own over its debugging port
  (open, eval a file, shot, log) for when both browser tools are taken, and the `*.js` files beside it are the
  tests that were run (homes, fight, reload, reset, two players' loot, the hoard, the way in and out). A hand
  lantern glows in its item's `colour` (`lantern` in src/attire.ts; without one green-white as before): the
  wreckers carry warm ship's lanterns, and so does whoever wins the False Light. Another dungeon is a zone id (also in `SAVED_KINDS`), a warren, `dungeon: true` in `LANDS`, an
  entry in `WARREN_LOOKS` and `LAND_LEVEL`, two `DOORS`, `fixed` camps at the very end of `CAMPS`, its region's
  `lands`, and a new `PROTOCOL` (16 since this one). Not there: rolling for a keeper's piece, pieces that bind
  to whoever picks them up, a recipe among the prizes, voices, a branch for `hold-` in the quest mindmap's
  script, and nobody has yet fought through it as a party.
- **What a running quest wants shows on the thing itself** (Antonia, 2026-12-30: "when you click on them or you
  hover over them ... you used to see that it's them that have the item and it's them that you need to kill",
  "if I need to light up a lamp ... hover over it to see 5 of 6 still need to be lit"; `src/wanted.ts`, `pointsAt`,
  `showOver`, `drawTarget` in `src/main.ts`, `under` in `src/combat.ts`). `wantedBy(log, held)` works out once,
  whenever the quest log changes (`showProgress`), what the running quests want: by creature kind (to be beaten,
  also through `as`; or carrying a thing a `got:` goal counts or a `made:` goal's recipe needs, by `spoils`,
  `pelt` or `cloth`), by thing of the bag (for veins, herbs and dig sites), by ware (quest things in the world)
  and by villager (`BESIDE`, for as long as they are not seen to). A `Wish` gives the quest and a line with its
  count ("Magpies defeated: 3/8", or for a material "Linen Scrap: 2/6" against what the bag holds); a full one
  says nothing. Of two running quests about one ware only the first counts, as in the quest log. The lines show
  in two places: under the word beside the pointer, which then is a small card (`#over-word` with
  `.over-word-card`; quest name and line as `.over-quest` and `.over-goal`), and under the chosen one's frame
  (`#foe-quests`). So it works with the mouse, in look mode (beside the mark in the middle), with the
  controller's pointer, and on touch through the target's frame; a finger's tap on a quest thing shows the card
  for a moment. A living creature a quest wants is the pointer kind `foe` (its word is its name; it has no
  pointer picture). **Hovering must stay cheap**: testing a ray against a figure's skin takes some twenty
  milliseconds, so `under` only asks whether the ray passes through the creature's upright middle (a column half
  its shadow wide), and `carries` tests a fallen one only when the ray passes within its length; a click
  (`pick`) still tests the skin itself. A thing that waits for a skill names that skill as its word. The line
  that shows when something counts and these lines are set with a capital and have one German pattern
  (`Label: n/m` in `src/de.ts`). Not built: choosing a quest thing like a target (things have no name to put
  in a frame), a mark over a wanted creature's head.
- **A quest's summary names one way** (Antonia, 2026-12-30: "just go really specific. Like go to those robbers
  over there and get those items ... showing all those options in the quest is just really confusing";
  `oneCamp`, `sourceOf`, `leadsOf` in `src/leads.ts`). Creatures to beat and creatures a thing comes off are one
  camp: in the land nearest by doors to whoever gave the quest (not to the player any more: a quest's page says
  the same wherever it is read), the largest camp with a name, of equal ones the nearest to the giver, a camp of
  ordinary creatures before one of elite ones; game that roams has no camp, then it is the land and one kind.
  "From:" names that one kind. A quest for a kind names its own camps before those of kinds that only count as
  it (`as`). A material has one source: veins, herbs or dig sites for whoever holds that trade (or when nothing
  else gives it), else creatures, else one merchant, else what it is made of. Things lying in several lands and
  people to see to in several lands are all still listed: those are stops, not choices. The map's mark for a
  quest about creatures stands at that same camp (`nextPlace` asks `ledTo`). The hand-written texts follow the
  same rule: six sentences of the trade tasks that named two ways name one now (`trade-smithing`,
  `trade-tinkering`, `trade-cooking`, `trade-iron`, the two tinkers' hints in `src/trades.ts`). When writing a
  quest, name one place and one way.
- **The Howling Wilds, a dungeon that is a jungle** (zone `wilds`, levels 21 to 23; Antonia, 2026-12-30, passing
  on a young player's idea: "Da sollen ganz viele Affen als Gegner sein, und da soll es einen Endboss geben. Das ist
  dann ein riesiger Gorilla ... Dieser Ort, dieser Dungeon, soll aussehen wie ein Dschungel ... Schlangen und
  ein paar Skorpione ... möglichst groß ... der Skorpion greift dann mit seinem Schwanz von hinten an"). It was
  built as a second dungeon beside the Wreckers' Hold, which stays. Files: src/wilds.ts (story, quests, the
  nest), src/de-wilds.ts, src/jungle.ts (the land), `WILDS`, `CAMPS_WILDS`, `WILDS_KEEPERS` and `WILDS_PACK` in
  src/lands.ts, `SIGHTS.wilds` and the gate of leaning trunks in src/isle.ts (in the island's jungle, a few
  steps west of the jungle path). **A jungle is a warren without rock**: the land is laid out with `makeWarren`
  (17 clearings, 22 paths), so walking, the camera that stays in walkable space, the map, the doors by hand and
  the creatures' chamber rule all hold; it has no entry in `WARREN_LOOKS`, and `raiseJungle` builds it instead:
  one sheet of ground with a colour at each corner (earth where one walks, sand in the clearings named in
  `SANDS`, undergrowth beyond), a close ring of trees round everything walkable and a thinner wood behind
  (`grove` of src/treekinds.ts with kapok, palm, mangrove and acacia, drawn in `STRETCHES` so that far stretches
  are not drawn), a hedge of broad leaves at their feet (one small plant, instanced), and what stands in the
  clearings (fallen trunks, mossy stones, the drum tree, the snake's ring of standing stones, the scorpion's
  nest, the Thunderback's ledge). Its air is a green murk with no sky (`sky: false`). Its loading picture is
  `public/loading/jungle.webp` (scene `jungle` in `SCENES`, `sceneOf` in src/main.ts), painted by gpt-image-2 from
  words alone on 2026-12-30 after Antonia's "a jungle loading picture: yes" (source:
  `_automatic_testing/wilds/loading-jungle-source.png`). Another jungle, or any land of clearings, is
  a warren handed to `raiseJungle` in place of a look. **Creatures**: Howler Monkey (the monkey's shape, 21 of
  them), Canopy Viper, Giant Scorpion, Jungle Prowler (the cat's shape), 44 in all, every one counting as
  `howler` for the quest that wants the place cleared; keepers Okk the Howler (a great white monkey under the
  drum tree), Sissara, the Great Coil (a hooded snake eleven metres long), Old Needletail (a scorpion more than
  twice the size) and Mogrul, the Thunderback (the giant gorilla) at the back of the last hollow. Snake,
  scorpion and gorilla are shapes of their own (src/snake.ts, src/scorpion.ts, src/gorilla.ts), with attack
  sounds `hiss`, `clack` and `pound` (src/audio.ts). Six quests `wilds-*` from level 20 after `isle-king`: Juna
  Shellback's word to the mapmaker, then "Here Be Teeth" (44 of 44) from Liss Farwater and one for each keeper
  from Old Maro, Nem Deepwell, Grizel and Juna. Each keeper carries a rare piece, the last quest gives a chest
  piece of epic quality for the player's calling, and the nest beside the ledge holds 450 copper and the
  Vinewoven Pack (ten places). All names are proposals; the 16 new items show other items' icons.
  `bun _automatic_testing/hold/check.ts wilds` checks it as `… check.ts` checks the Hold.
- **In a dungeon the player's frame says so** (Antonia, 2026-12-30: "a badge or something active that we are in a
  dungeon right now ... a banner around our character picture"): `drawParty` in src/main.ts puts
  `party-in-dungeon` on the frame of whoever stands in a land marked `dungeon` (the player's own by `zone`, a
  companion's by where they stand) and shows its ribbon (`.party-dungeon`, made in `listPlayers`): the
  portrait's ring turns gold inside a red glow, the frame's rim red, and a red swallow-tailed ribbon hangs under
  the life bar. The player's own ribbon counts what still stands ("Dungeon · 48 left", "Dungeon · cleared";
  `dungeonLine`, from `combat.standing`, once a second); a companion's only says "Dungeon".
- **The chosen creature's level and ring take the level colours** (the same day, with a picture of a target
  frame: "the level and circle here should be colorized based on my level. If I'm 20 and they're 19, then they
  should be green"): `drawTarget` adds `target-odds-<grey|green|yellow|red|skull>` to the frame from `oddsOf`
  (src/worldplan.ts) of the creature's level against the player's, and the style sheet colours `.party-face`
  with it (the ring and the level in it). The name and the life bar keep the colour that says whether it
  attacks.
- **"Rise again" is gold once it can be pressed** (the same day; the spirit walk is another session's): the
  enabled `.spirit-rise` wears the game's golden button look, the disabled one stays a pale outline.
- **The rogue's Dagger Throw** (Antonia, 2026-12-30: "rogues should have 'dagger throw' to taunt"; skill
  `dagger-throw` in src/combat.ts, level 5, key 5, 18 m, 8 s): a thrown dagger that strikes lightly and draws
  the creature it hits, which comes for the thrower alone for six seconds. That is the effect `draw`: a taunt
  on one creature, told to the leading game as an `act` of that kind and applied in `act()` like `stun` and
  `slow`. Its icon was painted by gpt-image-2 with the Stab icon as reference.
- **A dungeon has its own sign on the maps** (Antonia, 2026-12-30: "On the map, dungeon should have a special
  icon"; `dungeonSign`, `dungeonDoors`, `DUNGEON_SIGN` in src/maps.ts): a round of dark red in a golden rim with
  a black archway, the colours of the ribbon a frame wears in a dungeon. It stands at the dungeon's door on the
  land's big map, on the small map while the door is in view, and on the region's sheet in place of the dark
  dot an inside gets; pointed at, it says the dungeon's name, "Dungeon" and its rule. A door of any land that
  leads into a land marked `dungeon` gets it by itself.
- **Recorded sounds from Pixabay** (the same day: "Did u look for sounds in pixabay?"; list with pages, makers
  and licence in docs/sound-sources.md): `hiss.mp3` (snakes; the Great Coil plays it slower, voice
  `hiss-great`), `gorilla.mp3` (the Thunderback, voice `pound`), `monkey.mp3` (howlers and the island's palm
  monkeys, voice `monkey`; Okk plays it slower, `monkey-chief`) and `jungle-loop.mp3`, the Howling Wilds'
  background (`audio.jungle`, fed every frame from src/main.ts), and `scorpion.mp3` (the giant scorpions, voice
  `clack`; Old Needletail plays it slower, `clack-great`). No real scorpion can be recorded attacking: that one
  is a made sound effect of claws striking, and its page and the gorilla's mark them as AI generated. They were chosen by name, tags and loudness shape; Antonia has not heard them yet (the
  rule in AGENTS.md, "Sounds from Pixabay", asks to play a candidate to her with `afplay` first when she is at
  the computer). A file is got with the site's own "Free download" button on the sound's page, in the browser;
  its audio server refuses plain requests, and that is not to be worked around.
- **A large creature stands off by its size** (`reach` of a kind in src/beasts.ts; `CLOSE`, `girth`, `awayFrom`
  in src/combat.ts): every creature used to stop 1.45 m from its prey, middle to middle, so the prey of a
  scorpion as long as a cart stood inside its head. A kind with `reach` stops that far off, and the player's
  blades, spells and the whirl's ring are measured to its body, not its middle, so it can still be struck. The
  giant scorpions, the keepers of both dungeons and Old Ironshell name one. A new kind much larger than a
  person needs it. And a shape that makes its own lunge says `lunges: true` (the snake): the fight code then
  does not hop it at its prey, which lifted a biting snake a hand's breadth off the ground.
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
- **Pirate Cove's look** (reworked 2026-12-29; Antonia: "add more love to the beach area", "a pond makes little
  sense for a beach area", then the loading picture: "make piratecove look more like this", and of the first
  houses: "the houses look like they are floating"). What it is made of lives in `src/cove.ts`, where it stands in
  `src/isle.ts`, its shape in `src/isleplan.ts`:
  - **The ground is sand, with the jungle's floor as a second skin** (`grownAt` in `raiseIsle`): one mesh of sand
    (`sandTexture`: grains and the wind's ripples), wet at the water and pale up the strand, and over it the same
    corners again with the grass picture and a see-through edge, only where something grows. The strand's width
    wanders; the town, the Hollow, the shrine and the ways (`TRAILS`, `trailAway` in the plan, which `ISLE.ways` in
    `src/lands.ts` now takes) are trodden bare. The ground is not made where the sea is closed over it.
  - **The sea** is `seaSheet`: rings round the island with a colour and a clearness at each corner, pale turquoise
    and clear over the sand, dark and closed further out. **Surf** is `surf` along `shoreline(isleShore, …)`: bands
    whose picture of foam lines moves towards the land (`offset.y`), fading in out at sea and out on the sand, plus
    a lace at the water's edge; in the lagoon only the lace. Both sheets have to face up: wound the other way they
    are simply not drawn, which cost an hour. The island has no sun disc and no far islets of its own any more:
    the sky's sun is the only one, also at night. The Crossing sails the same `seaSheet`.
  - **The Still Lagoon is an arm of the sea**, no pond (`lagoonShore`, `INLET`): the basin where the pond lay, a
    channel north-west past the lurkers' reeds and west out through the strand between two bottle spots, and an
    ankle-deep bar where it meets the sea (`INLET.bar`), which a walker along the beach wades. `isleShore` is the
    lesser of `seaShore` (open coast and bay) and `lagoonShore`; the current that holds swimmers in
    (`isleCurrent`) and `isleWalkable` go by `seaShore`, so the lagoon can be swum all over.
  - **Walks of planks** (`WALKS`, `planksAt` in the plan; `walk` in `harbourThings`): the pier and the walk over
    the lagoon on the way to the Drowned Stair. Each has a ramp of planks at its landward ends, because a step
    higher than a hand stops a walker (`TOO_STEEP`): before, nobody could walk from the sand onto the pier. A new
    walk is an entry in `WALKS`; its deck, posts and ramps are built from it.
  - **Houses** are `plankHouse` (boards in a dark frame, shingle roof, lit windows with shutters, veranda, steps,
    lantern; a tall one has a balcony), the six named ones in `SHACKS` and seven homes without a sign in `HOMES`,
    all on the plan's `places`. **A house must never float**: everything that carries it (posts, footing, steps)
    goes 1.7 m into the ground (`sunk`), and its shade is painted into the sand under it (`shadeAt`). Each has
    its own materials, because the camera fades what stands in its way.
  - **The harbour's things** (`harbourThings`): lantern posts (`LAMP_POSTS`), crates, barrels, boats on the sand,
    net racks, ropes; all joined into a few meshes. What can be walked into gets an obstacle (`stood`).
  - **What grows**: palms with feathered fronds (a strip with `frondTexture` and `alphaTest`), leaning seaward on
    the strand; the jungle on the rise (`RISE`, `jungleTree`), in patches of one mesh each that are registered
    with the camera's fading, crowns above head height; ferns, dry tufts, reeds in the lagoon, and what the tide
    leaves (`strewn`, `alongShore`). **Nothing is planted on a person or a quest's thing**: `src/story.ts` names
    all its island spots with `keepClear` (`KEPT_CLEAR` in the plan); a palm or tree that chance puts there keeps
    its place in the count and is left out, so the others do not move.
  - **The wreck of the Grey Heron** (`src/wreck.ts`; Antonia, 2026-12-30, of the bare dark hull that lay there:
    "make this boat look more epic"): a three-masted merchantman of 31 m, built upright in her own measure from
    cross-sections (`section`, `skin`, `deck`, `bulkhead`; her planks are the harbour's board picture, toned by
    height: bleached above the old waterline, tar and weed below) and then laid down in two parts (`LIES`). The
    fore part lies heeled over on the sand with the bowsprit, a heron as figurehead and the mainmast still
    standing with its top, shrouds and torn sails; the after part sits in the surf with the tall stern, the
    great cabin's windows and a lantern that still burns (her one light); the foremast went over the side and
    lies down to the sand. Planks that are gone (`GAPS`) show her ribs (`RIBS`). What hangs in a part hangs
    towards the world's down there (`down`). The sails are one canvas picture with the torn parts cut out
    (`sailcloth`) and move in the wind (`tick`, a `wind` uniform); they are kept out of the camera's fading,
    which copies materials and would lose that. Her `rings` are her footprint on the ground up to head height,
    worked out from her shape: they stop walkers, say where she fades, shade the sand and keep palms and trees
    away (each keeps its place in the dice and is only left out, so no other tree moved; never change what the
    island's dice ask before a `rand()`). **She lies where no crab lives** (`WRECK`): the Wreck Strand's crabs
    have their homes on that sand and stroll 6 m round them, and a quest's crates lie there; the old hull at
    (95, 8) had a crab's home inside it, so she lies some 17 m further down the strand. Move her or make her
    larger, and run `bun _automatic_testing/cove/wreck-rings.ts` (her rings, how clear each thing and crab home
    is, her triangles: 17,400 in 11 meshes); crab homes are read from the running game with
    `_automatic_testing/cove/wreck-homes.js`. `wreck.js` there takes her pictures on the island's test page,
    `wreck-game.js` checks her in the game (views, walking at her, fading, crab homes, the sails moving). The
    moored Brine Lark is still `ship()` in `src/ship.ts`, which no longer builds a wreck.
  - **The wreck can be gone into** (zone `heron`, "The Wreck of the Grey Heron", German "Das Wrack der
    Graureiher"; Antonia, 2026-12-30: "can we make the wreck a small cave? but dont make it look like a cave,
    make it look like the inside of a ship, dark, small fire light"). The way in is a breach in her port side
    (`BREACH`, `WRECK_BREACH` in `src/wreck.ts`), a door by hand like every way into an inside. **It must look
    like a hole, not like a portal** (her words, of a first try that was a black square with a glowing oval in
    it): planks, wales, rail and the deck's edge are gone there, every strake ends somewhere else, two ribs
    still stand in the gap, the deck's planks hang broken over it and two beams lie bare across it. Under what
    is left of the deck it is dark because sheets of shade stand in her there (`shade`: each takes a share of
    the light from what is seen through it, since no shadow is worked out in this game), and deep in burns a
    small real fire (the inn's flames made small, drawn after the shade) with a light that flickers. Inside she is a warren of three chambers (`HERON` in `src/lands.ts`,
    numbers in `src/belowplan.ts`) built as a ship by `belowDecks` in `src/belowdecks.ts`: no entry in
    `WARREN_LOOKS`, no rock. Planked floor, a rib at every station up both sides, stringers, deck beams and
    knees overhead, the feet of two masts, crates, barrels, sacks, a ladder to a battened hatch, aft the deck
    that fell in. **She is heeled** (`BELOW.heel`): everything of hers is built upright and turned over as one,
    the floor slants (`belowHeight`, asked by `groundHeight` in `src/world.ts`), the sea stands ankle-deep
    along the low side (`belowWater` in `waterLevel`), and what hangs, floats or burns is built level (the
    second argument of `add`). **The dark is the land's air** (`light: 0.42`), the light one small fire that
    somebody keeps on the high side: the inn's own flames made small (`hearthFire`), a light that is never
    still, a bedroll, and a crate that is a seat. It counts as a fire for the crackle and for cooking
    (`standing` in `src/lands.ts`). A little cold light and a hollow of night sky and sea stand at the breach,
    which is the way out. The camera stays under her deck beams: a land can say how high the camera may rise
    at a spot (`roof` of a `Land`, heeded at the end of the frame loop in `src/main.ts`). Its loading picture
    is the sea's. No quest leads there yet. A new land id means both game servers need the build that knows
    it.
  - **Her bosun keeps the hold** (Antonia, 2026-12-30: "lets add a boss skeleton in here with a good drop"):
    the kind `heronbosun` at the very end of `BEASTS`, "Bosun Marrow, the Last Watch" (German "Bootsmann
    Marrow, die Letzte Wache"), a skeleton half again a man's size with ember eyes and a three-cornered hat
    (`hat` in `undead`, `src/undead.ts`), 1,800 health, elite, so his frame has the golden trim and the boss
    music plays. He stands on the very spot `CAMPS_HERON` names (`src/lands.ts`, the last entry of `CAMPS`): in
    the dark of her bows beyond the fire, further from where a walker comes in than he sees and strolls
    together, so nobody is set upon in the doorway; nothing stands within the few steps he strolls. He may
    carry one of three rare pieces (`prizes`: The Last Watch's Lantern, a hand lantern with an ember light;
    Bosun Marrow's Tricorn; Ring of the Last Watch) with a full purse: one time in four, as every keeper
    outside a dungeon since the same day (`PRIZE_ODDS` in `src/combat.ts`), else a small purse and perhaps an
    old bone. He is back after ten minutes as any elite creature under ground. His blow sounds like dry bones (`rattle`: the scorpion's clatter played higher).
    Her captain and crew are the drowned of the Drowned Stair, so he is neither. All names are proposals; the
    three pieces show other items' icons. `PROTOCOL` went to 19 for him. Browser check:
    `_automatic_testing/cove/bosun-game.js` (calm from the way in, comes when approached, the frame, felled by
    the leading game's hand, what he drops).
  - **The bay's last quest leads to him** (Antonia, 2026-12-30: "connect a quest to him ... The final quest in
    the bay, and then we continue ... we should start continuing to have more undead-type things happening"):
    `isle-watch`, "The Last Watch" (German "Die letzte Wache"), in `src/story.ts` after `isle-friend`, level 22.
    Nem Deepwell counted the Heron's people and is one short; the player lays the bosun down and tells the
    Harbourmaster, who writes him into the book and draws the conclusion that carries the story on: the pearls
    are back in the sea and he walked all the same, so what keeps the dead on their feet came down the old
    road from inland, beyond the Landward Gate. The text says nothing of whether the gate stands open (the
    Gathering shut it, the Tangle opens it). Its reward is one of his three rare pieces, chosen (`rewards`), so
    the quest is the sure way to one of them and his own drop the lucky one. What the next lands could be is a
    proposal in `docs/roadmap.md` ("Die nächsten Gebiete: mehr Untotes"). Browser checks:
    `_automatic_testing/cove/watch-quest.js` (quest book in both languages, the fall counts) and
    `watch-hand-in.js` (the Harbourmaster's page, choosing a piece, the piece in the bag). Browser check: `_automatic_testing/cove/below-game.js`
    (in through the breach with E, round the hold, sitting by the fire, out again).
  - **Test page**: `_automatic_testing/cove.html?at=x,y,z&to=x,y,z&hour=19.4` (also `walk=x,z`, `me=x,z`, `fog=0`,
    `near`, `far`) shows the island by itself, lit as the game lights it at an hour, and `window.cove.clashes`
    lists every person, thing, prop and door that stands in something, in a tree, in water or out of reach.
    `_automatic_testing/cove/shoot.js` takes a set of pictures with the Playwright tool.
  - Seen in the game on the dev copy: up the pier's ramp and down again, over the lagoon dry on the planks and off
    them into the water, three Tide Lurkers at home in basin and channel, 49 creatures on the island, evening and
    night, the land's map. Not seen: the Crossing's new sea, a touch device, frame time on a weak device (about
    300,000 triangles for the island alone, 244,000 before), the play copy. The drawn map still shows the lagoon
    as the plan's round `waters` without its channel.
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
- **Signing in is one card with two tabs of one size** (Antonia, 2026-12-29: "either big sign in or big create
  account"; `.login-card`, `.login-tabs` in `index.html` and `src/style.css`, `showLogin` in `src/main.ts`):
  "Sign in" and "Create account". The chosen tab is gold and says what the one large button under the two
  fields does (`registering`), with a line of help above the fields; Enter in a field does the same as the
  button. No second, smaller button for the other purpose.
- **The menu of a party frame** (Antonia, 2026-12-29: "need to be able to right click on the person here in a
  party to leave party"; `openCardMenu`, `closeCardMenu`, `leaveParty`, `inParty` in `src/main.ts`, `#card-menu`
  in `index.html`, `.card-menu` in `src/style.css`): a right click on one of the frames at the top left opens a
  small menu beside the pointer with the frame's name and "Leave party", on the player's own frame as on a
  companion's; on a touch screen a tap on a frame opens it. The browser's own menu never shows on a frame. It is
  only there while the player is in a party; a press anywhere else, Escape or a change of the party closes it.
  A further choice for a party frame is another `card-menu-item` button there.
- **The controller's pointer** (`padCursor`, `padAct` in `src/main.ts`, `cursor` in `PadHost`, `#pad-cursor`): with the
  world in front the d-pad moves a mark over the picture as a mouse moves its pointer. What it is on is named
  (`pointsAt`, `showOver`), the creature nearest its ray becomes the target and stays it (`combat.aim`, `aimHeld`),
  a button of the bars under it is marked `pad-over` and shows its card, and Y does there what a click does
  (`actOn`, which the mouse's click uses too). It goes after six seconds at rest or when a window opens, where the
  d-pad moves the choice as before. Bag and character are on the sticks' own buttons (R3, L3). The left stick
  pushed forward twice in quick succession walks on by itself, as two taps on W do (`flick` in `PadHost`,
  `tapForward` in `src/main.ts`). Test it with a fake
  pad: override `navigator.getGamepads` and set `glimmerholt.pad` to `on`.
- **The Menu has three pages** (`.setting-tab` and `.setting-page` in `index.html`, `showTab` in `src/main.ts`): Sound
  and language, Graphics, Gameplay (look mode; left out on touch and before the game). Under them only what ends or
  secures a game: Leave party, Leave game, Keep your character safe, and for admins the Admin workshop. "Watch the opening" stood there too until
  2026-12-30; she had it taken out ("You can leave that out, actually").
  A new setting goes on one of the pages as a `.setting` row; an on/off one is a `.setting-switch`. New characters
  are only made from the characters screen before the game (Antonia, 2026-12-29).
- **Graphics settings** (`src/graphics.ts`, kept on the device as `glimmerholt.graphics`, on the Menu's Graphics page):
  `quality` (`QUALITY`: dots drawn to a page dot, glow on or off, lamps lit, people drawn at once), `view` (percent of
  each land's own haze: `sightOf`, used by `world.sight`, the creatures' `seenFrom` and the villagers' reach) and `ui`
  (interface size in percent). A touched device starts at low / 60 / 80, a computer at high / 100 / 100. Without glow
  the picture is drawn straight by the renderer (`paint` in `src/main.ts`), which spares the bloom passes. The Menu
  shows the frames drawn in a second while it is open.
- **The interface always fits the screen** (`fits`, `uiNow`, `uiMost` in `src/graphics.ts`): it needs 70 rem across
  and 50 rem down; on a smaller screen (a laptop's window is often 600 to 700 px high) it shrinks in steps of five
  percent, whatever size was chosen. The step is `data-ui` on `<html>`, and `src/style.css` has one plain-pixel
  `font-size` rule per step. Everything in the interface must therefore be measured in rem.
- **What costs a frame's time** (measured 2026-12-29 in Amberford): a figure is about 110,000 triangles in 27 draw
  calls, so people are what a weak device feels: villagers are drawn nearest first, at most `crowd` of them and none
  beyond the haze (`draw` in `src/village.ts` puts the others' parts on a layer no camera sees; their quest mark
  stays). And three.js used to work out the place of all 23,000 objects in every frame: `src/still.ts`, imported
  first by `src/main.ts`, makes it do so only for what moved (it replaces `Object3D.updateMatrix` for the whole
  page), and `shown(thing, on)` there puts a thing away so that three.js does not even walk through it (creatures
  out of sight or in lands nobody is in, other lands' people). Together: 12 ms of script a frame down to about 6.
  It also wraps `updateWorldMatrix`: asked for one object's place alone (`getWorldPosition`, `localToWorld`),
  three.js takes away the parents' mark without telling their other children, and a figure's body stayed behind
  while its head went on (2026-12-29). Any new way of skipping matrix work has to be tried with a figure that
  jumps and one that is set down elsewhere.
  A far figure still has all its triangles: a coarser figure for the distance is the next step, not built yet.
- **Full screen and a screen that stays on** (`src/awake.ts`): `fullScreen` (the Menu's button, shown where the
  browser can do it; else a hint to use the home screen) and `keepAwake` (a wake lock on https and localhost; over
  the home network's plain address a touched device loops the silent `public/awake.mp4` instead).
- **Playing on a tablet** (`src/touch.ts`, `body.touch` in `src/style.css`; made whole on 2026-12-29 for the iPad): a
  thumb stick, and three round buttons for jump, next target (Tab) and use what is near (E); one finger on the
  picture turns the view, two zoom it. What has a card and acts on a click (a bag's tile, a worn slot, a ware)
  is described with `twice` (`describe` in `src/tip.ts`): a finger's first tap shows the card, the second acts.
  A window that opens over the stick or the buttons hides them (`:has()` rules). Small buttons grow under
  `body.touch`. Double taps do not zoom the page, pinching it is left allowed on purpose, and a page found zoomed
  is put back by itself (`unzoom` in `src/touch.ts`). The page can be put on the home screen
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
  1 human). Humans have small round ears, no face tattoo, and only the skin and hair colours people have
  (`offered`, `HUMAN_SKIN`, `HUMAN_HAIR`, `rows`: the palette's last two skins and last six hair colours were
  added for them; elves keep the tones there were before). Antonia, 2026-12-29: "humans need different bg (from
  their land), regular eyes, be less tall, more stout, regular eyebrows, and default class for them should be
  warrior", then "the eyes are a bit too big, and the pupils look like snake eyes", "dont show ears through let
  down hair for humans", "no face tattoo and no weird skin or hair colors". So, in `src/ranger.ts`: a human's
  eye is smaller than an elf's, a white with an iris (brown, blue or green: the creator names `gaze` so for
  humans), a pupil and a glint laid on it as patches (`onEye`), drawn broader by `round` so that they look
  round from the front although the head is narrow and the eye turned outward; it has no light in it and sits
  nearly level. The brow follows the bone over the eye and ends at its corner (the long sweep past the temple
  and the lashes drawn out are an elf's). Under hair that is let down (`coversEars` in `src/hair.ts`) a human
  has no ear and no earring to poke through it; a human woman's earring is a plain gold bead at the lobe. And
  the figure stands inside the group it
  returns at its people's build (`HUMAN_BUILD`: broader, less tall, deeper), so whoever sizes or turns
  `group` from outside (villagers, creatures that are people) leaves the build alone. In the creator the
  calling follows the people until it is picked by hand (elf: mage, human: warrior; `called`), and the figure
  stands in its people's land: `stageOf` in `src/main.ts` says where (the stone of the glade's ring, the square
  of Wheelbrook), the creator's camera and lights go with the stage, and the frame loop lets the world show
  that land while the creator is open (`landShown`; the glade on the title screens, the player's land in the
  game). Another people needs a row in `stageOf`. What a people brings beyond its look is three things: where it sets out, wakes and
  comes home to (`hearthOf` in `src/main.ts`: start, the way it faces, the homestone's place, the land of its
  first loading picture), its opening (`OPENINGS[folk]` in `src/opening.ts`, with German in `src/de.ts` and
  recordings from `bun _automatic_testing/opening-voice.ts fable <name>`), and the words under its name
  (`human of the Sheaflands`, with its German pattern). A new people needs all three, a button title in the
  creator and a land to stand in. The interface says "character", not "elf", wherever it means the player's figure.
- **The Sheaflands** (zone `fields`, German "Die Garbenlande") lie in Hearthmoor on Tideworld, not on the
  elves' Lantern Isle (they stood beside the Willow Road until Antonia said so on 2026-12-29; that gate and its
  doors are gone). Their east gate leads to Stagwall, the humans' city. Its shape is numbers in `src/fieldplan.ts` (ways, the houses of the
  village of Wheelbrook, the ponds, the seven `FIELDS` with their crops, the small things, `fieldsHeight` with a
  ridge in the north-east and the rim's hills, `fieldsWater`); `buildOpen` in `src/lands.ts` raises it like the
  Willow Road, with what a farm land needs (`farmland`: pale pasture, soil under the fields from `fieldTint`,
  warm lamps, trees in harvest colours, no giant trees). Wheelbrook keeps its name in every language.
- **Humans build in field stone** (`src/stead.ts`): `stead(style, …)` builds a `cottage`, the reeve's `hall`, a
  `barn`, the water `mill` (its wheel turns), a round `tower` and the roofless `ruin` of the old granary, each
  joined into one mesh a material; `steadProp` builds `cross`, `trough`, `woodpile`, `scarecrow`, `hatch` and
  the village's `stonewell`. Their stone is photographed (Antonia, 2026-12-29: "use better stone textures"):
  `stoneMaps(name)` in `src/paving.ts` loads `public/textures/<name>.webp` with its normal map, made from a
  material of her stone pack by `python3 -I _automatic_testing/stone-make.py <material folder> <name>
  public/textures/<out> [--paving] [--light N]`. `field-wall` (large stones in courses) is on every wall, the
  tower, the well's head and the market cross, laid at its real size (`TILE`, `slab`, `drum`: a box or a drum
  whose picture repeats by its metres, not once a side); `village-setts` (setts laid in fans) paves the square
  through `stoneWays(…, places, 'village-setts', 3.4)`, with the wandering, fraying edge every paving has. A
  house's front is its own +z; a place of the plan names its `style`, where its door looks (`face`) and how
  near its middle nobody is placed (`room`). Another town of men uses the same parts.
- **Crops** (`src/fields.ts`): every field is one instanced mesh of a small plant (corn, wheat, stubble, or the
  grey stalks of the blighted field), set in rows, ragged at the edge, kept off the ways; one `wind` uniform
  sways them. Nothing there stops a walker. The fields are drawn on the land's map (`CROP_INK` in `src/maps.ts`).
- **Its people, things and quests** are `src/sheaflands.ts` (`SHEAF_FOLK`, `SHEAF_THINGS`, `SHEAF_CHESTS`,
  `SHEAF_STORY`), spread into the lists of `src/story.ts`; their German is `src/de-sheaf.ts`, merged in
  `src/de.ts`. Twenty-two quests `sheaf-*`: the harvest, the village's small troubles, the Magpies on the
  ridge, the field the Dimming got into (with the elf Maerwen Ashlight), the cellars under the old granary
  (zone `granary`, a warren) with Mother Magpie, the harvest supper, and a letter to the Lord Steward in
  Stagwall.
- **Each people has its own story after its starting land** (Antonia, 2026-12-29): the reeve's letter
  (`sheaf-letter`) goes to Stagwall and no longer counts as the elves' `letter`; the pairing of two quests
  (`unless`, `counts`) that led humans into Amberford's story is taken out of `src/quests.ts`. Humans cannot
  reach Amberford any more, so everything they need up to level 18 (trades, their calling's line, the long
  story) has to be built in Hearthmoor. Whoever handed the letter in at Alda before keeps `letter` as done.
- **Stagwall, the humans' city** (zone `stagwall`, first pass 2026-12-29; Antonia: "eigene Stadt, groß wie
  amberford, mit burg und schloss und rittern und so"). Its shape is numbers in `src/stagwallplan.ts`: the
  land's west gate towards the Sheaflands, the city wall as a ring of points with a tower at each
  (`STAG_WALL`), the West Gate, the streets (`STAG_WAYS`: King's Way, Castle Rise, Lance Street, Chapel Lane,
  Smiths' Row), the market and the palace's forecourt, the houses, the keep on its mound (the Burg), the Hart
  Palace (the Schloss), the chapel, the tiltyard, `stagwallHeight` and `beyondWall`. `src/castle.ts` builds
  what a village has not: `cityWall` (one piece a stretch, gatehouse with portcullis), `castle(style, …)` for
  `townhouse`, `chapel`, `keep` and `palace` (`COURT_STYLES`), and `castleProp` for `statue`, `quintain`,
  `banner`, `lists`, `lances`, `firebowl`. It uses the village's stone and tools (`steadLooks`, `tools`,
  `shell`, `doorway`, `pane`, `fuse` exported from `src/stead.ts`). `buildOpen` raises it as a `walled` land:
  what it shares with farm country is `human` there (pasture, stone, warm lamps), its streets and squares are
  paved with the village's setts (`STREET_HALF`), the tiltyard is sand. A great house says where else it stands
  in the way (`walls`) and how near its middle the camera's line must pass for it to fade (`fades`); a wall
  piece fades by several rings (`more` of `occluder` in `src/world.ts`), so only the stretch between camera
  and walker turns see-through. People and first quests are `src/stagwall.ts` (German `src/de-stagwall.ts`):
  the Lord Steward before the palace, the Knight-Commander at the keep, Ser Alys at the tiltyard, a
  quartermaster who sells armour, knights of the watch at gate, keep and palace; three quests `stag-*` after
  the letter. `bun _automatic_testing/stagwall/check.ts` checks that people, quest spots, props and houses
  stand clear of each other, the streets and the wall. Names (Stagwall, Hart Palace, the people) are proposals.
  Not there yet: an inn to go into, the humans' long story, the wall on the land's map, a loading picture of
  its own (it shows the Sheaflands' for now), proper lantern posts, a painted map, and where Hearthmoor lies
  on Tideworld is only the slot the plan had free.
- **The Drovers' Road lies between the Sheaflands and Stagwall** (zone `drove`, levels 7 to 10; Antonia,
  2026-12-30: "you forgot the in-between between the first-level area and ... that land piece that is kind of
  like a road towards the city ... There needs to be an entire thing in between"). It is to the humans what the
  Willow Road is to the elves. Its shape is numbers in `src/droveplan.ts`: the road from the west gate (the
  Sheaflands) to the east gate (Stagwall), the hamlet of Pennycross at its crossroads (the Drover's Rest, the
  Toll House, the Drovers' Barn, a market cross, a graveyard), the Old Toll Tower in the north-west, the heath
  with the Drovers' Stones, the Sootwood with the colliers' kilns, Reedmere, and the Old Cut, a quarry whose
  rock is a horseshoe of high ground round a level floor (`quarryRock`), `droveHeight`, `droveWater`,
  `droveGround` (heather, soot, reeds, cut stone as tints of the ground). `buildOpen` raises it as farm country
  (`droving`, `rural`: the Sheaflands' houses, paved ways, plain lamp posts, harvest trees). Doors: the
  Sheaflands' east gate leads onto the road, the road's east gate into Stagwall's land. Creatures (the last
  kinds in `BEASTS`, `CAMPS_DROVE` at the very end of `CAMPS`, `PROTOCOL` 18): the Pennymen, false tollmen who
  stand in groups (`pennyman`, `pennybow`, and Old Farthing, `elite`), Heath Wolves, Sootwood Boars, Marsh
  Lights and Grit Hollows, all shapes there were, in new coats. Every camp is `close`, with its own `spread`: an open
  camp sows its creatures over a third of the land (wolves stood in the quarry). A house that creatures hold is a `lair` in the plan (the Old Toll Tower), or the rule that
  keeps what attacks away from houses would push them off it.
  People, things and sixteen quests `drove-*` are `src/drove.ts` and `src/de-drove.ts`, **made by a script**:
  `_automatic_testing/drove/spec.json` is the skeleton (who stands where, what each quest asks), `texts-a.json`
  and `texts-b.json` the prose in both languages (written to `WRITERS.md` there), and
  `bun _automatic_testing/drove/merge.ts` writes both files, the quests' summaries and the things' names.
  Change those, not the two files. A newcomer is offered one quest (Tib Axletree's cart), is sent on to
  Pennycross, and finds the rest there: the toll keeper's line (the Pennymen, the toll rolls, Old Farthing, a
  report to the sergeant at the east gate) and three side lines (the drover, the collier, the herb wife), and
  the quarry, where the Dimming shows itself again. `bun _automatic_testing/drove/check.ts` checks the layout;
  `look.js` and `foes.js` there take pictures and count the creatures. All names are proposals. Not there:
  herbs, veins and dig sites, voices, a loading picture of its own (it shows the Sheaflands'), a painted map, a
  chief, a branch for `drove-` in the quest mindmap's script, rock that looks like rock in the quarry (it is
  tinted ground), and nobody has played its quests through: seen in the browser are the gates in both
  directions, the first offer, a crate's name, what Pennycross offers, the camps, and the land's map.
- **Stagwall is built to look like a city, each house a little different** (Antonia, 2026-12-29, with four
  pictures of another game's capital: "can we make stagwell look more versatile?"). Only what makes any old
  town lively was taken from the pictures (rows of houses, signs, lanterns, street trees), not that city's look:
  no blue roofs, no white cathedral, no row of heroes' statues at the gate. Stagwall keeps its field stone, and
  its slate is weathered grey (`SLATE`), not blue. A `townhouse` in `src/castle.ts` is made by its seed: one
  upper floor or two, a jettied front on brackets, one of six plasters (`PLASTERS`), three ways of timbering,
  gable or eaves to the street (then with a dormer), and some hang out a sign on an iron arm, an awning or
  flower boxes; the side walls are timbered plainly. `tintOf` keeps one material a colour for the whole city.
  The houses stand in rows along the streets (the last block of `STAG_PLACES`, proposed by a script that kept
  clear of every person, thing and prop; the seventeen nameless houses that stood scattered made room): about
  three shoulder to shoulder, then a gap to walk through. The layout check lets town houses that look the same
  way stand that close. Roofs go by quarter (tile and russet at the market, slate towards the palace, thatch
  and shingle on Guild Row). Inside the wall the ground between houses is trodden earth, lawn only where
  nothing stands for a good way round (`dirt` in `buildOpen`). The streets are lit by iron lanterns on posts
  with a light each (`streetLamps` in `src/lamps.ts`; the Sheaflands keep their plain posts), and ten street
  trees stand in stone kerbs (the prop `planter`). Not done: water (a moat or a mill stream), roofs and
  pennants on more wall towers, a taller chapel as a landmark, benches, and the frame rate with 46 houses was
  not measured.
- **Thirty-three kinds of tree: twenty for the world's climates, four of the elves' own, five under snow, five
  dead** (Antonia, 2026-12-29: "improve tree", "can u create 20 different trees for different climates?", then
  "those are beautiful - now add 4 more with elvish magical purpleish look", then "we need more snow trees too
  and some dead trees for the undead areas"; `src/treekinds.ts`): `tree(kind, seed)` grows one tree the way the
  game's own trees are built, a trunk and boughs of tapered wood and a crown of many small cards (leaves,
  needles, fronds, blossom), as one mesh of wood and one for each sort of card, colours in the corners. `TREES`
  names them with their climate: temperate (oak, birch, linden, willow, poplar, apple in blossom, maple in
  autumn), cold (spruce, pine, larch, fir under snow), dry (cypress, olive, umbrella pine), hot (coconut palm,
  jungle giant, thorn acacia, bottle tree), wet (mangrove, dead tree), elven (dusk willow, lantern tree,
  moonbloom, violet elder: violet, with cards that keep their own light, the looks `shine` and `sparks`, and
  small shining solids from `gem`: lantern fruits in the glade's teal and amber, crystals among roots; none
  of it is shaded, so it shows in the dusk and blooms; each elven tree is of one violet with its tones close
  together and only a little of it shines, dimly: with rose and amber in the crowns and many bright shining
  leaves she found them "too contrasty" in the game), snow (fir, spruce and pine under snow, a birch in
  hoarfrost, an oak in winter; `snowOn` lays snow on a bough, `mound` drifts it round the foot) and dead
  (hanging tree with its ropes, ashen pine from `stubs`, bonewood, a blighted tree with glowing sores, a
  hollow stump with a cold light in it), for the undead's country. A kind is a few numbers handed to `leafy`
  (trunk, boughs, a puff of cards at every tip) or a short routine of its own (`tiers` for a conifer's skirts,
  `ribbon` for fronds and hanging withies, `jar` for a swollen trunk). 270 to 1,950 triangles each.
  `_automatic_testing/trees.html?seed=1&turn=0.5` shows them all with a figure-high post, `&night` in the
  elves' dusk. **They grow in every built land** ("place the trees everywhere. snow and undead belong to areas
  not yet built"): `grove(spots, kinds)` stands a tree at every spot a small tree had, as instanced meshes (a
  few seeds a kind), and `forest` in `src/trees.ts` takes `kinds` for it. `GROVES` says what grows where:
  `elven` in the glade, on the Willow Road and in Amberford (lantern tree, moonbloom, dusk willow, birch),
  `farmland` in the Sheaflands and round Stagwall (oak, linden, birch, maple, apple, poplar, pine), `shore`
  for every third inland spot of Pirate Cove (thorn acacia, mangrove; its own palms stay). Only slender kinds
  stand there, because a walker passes through a small tree; the great trees of the elven lands are still the
  fluted giants. No spot moved. The violet elder, the snow kinds and the dead kinds stand nowhere yet. So far only
  Stagwall's street trees use them (the prop `planter` is a linden); the lands' own woods are still
  `forest` in `src/trees.ts`. She found the first bottle tree and mangrove ugly: both were rebuilt.
- **Humans greet plainly, and are heard** (Antonia, 2026-12-29: "a default voice for humans, just like you did
  with the elves ... The humans also need a default greeting"): `PLAIN_GREETINGS` in `src/tongue.ts`, five
  short greetings shown in the player's language over a human's first line (German in `src/de.ts`) and spoken
  from `public/voice/<de/>plain-<f|m>-<n>.mp3`, by the villager's body (`plain` in `greet`, `src/audio.ts`).
  Whoever does not greet in the elves' tongue greets so. The twenty recordings were spoken by
  `bun _automatic_testing/plain-voice.ts` (OpenAI's speech model, voices "coral" and "ash"), because Artlist
  was not connected; she has not heard them yet.
- **Stagwall has an inn to go into** (Antonia, 2026-12-29: "we need a proper inn in stagwall too"): zone
  `staginn`, `STAG_INN` in `src/lands.ts`, the same timber hall as Amberford's inn (`taproom` in
  `src/tavern.ts`), entered by the door of the Stag and Lantern on the market. `INNS` lists the inns by land;
  what used to ask for the zone `inn` asks it now (hearths, the camera under a low roof, the map of the rooms,
  tavern noise, each inn's furniture on first entry). An innkeeper makes the inn they stand in the character's
  home: `glimmerholt.home.<name>` holds that inn's land, and the homestone leads to its taproom. Marda Quill
  stands in the kitchen as Amberford's innkeeper does, with two guests. A third inn is a zone id (also in
  `SAVED_KINDS`), a warren through `timberHall`, an entry in `LANDS`, `INNS`, `LAND_LEVEL` and the inn centres
  of `groundHeight` (`src/world.ts`), two `DOORS` and its region's `lands`. The hall is still Amberford's to
  look at: a look of its own for a human inn is not built.
- **Every trade is taught in Stagwall** (Antonia, 2026-12-29: "und in stagwell sind alle berufe, alle lehrer
  von klassen?", then "ja mach"): Guild Row runs south from the King's Way into the makers' quarter (Tannery,
  Weavers' Hall, Miners' Lodge, Tinker's Workshop, Apothecary's Shop). Fifteen teachers stand at their
  workplaces (`STAG_FOLK` with `teaches`, props of the workshop kinds in `STAG_PROPS`): on Guild Row, at the
  chapel (rune stone, the infirmary's cot), by the Hall of Heralds (writing desk, table of finds), at the cook
  fire behind the inn, on the market (fishing) and at the Castle Forge. Each sells what a beginner needs.
  Veins, herbs and dig sites lie in the pasture outside the city wall (the last entries of `NODES`,
  `src/trades.ts`); linen, hides and meat come from the Sheaflands' creatures. Herbalism and alchemy are
  taught like the others; `stag-herb` and `stag-brew` are their teachers' first tasks. What differs by people: a human reads
  `STARTS_HUMAN` in the Trades window (`folk` in the trades' host), and a quest's summary names the teacher in
  the land nearest by doors (`teacher` in `src/leads.ts`). A teacher's English `role` must differ from every
  role in Amberford: the German of a role is kept by its English word, so two people with one role share one
  German word, whatever their gender. Not there: the humans' own first tasks for each trade (the twenty
  `trade-…` quests belong to Amberford's teachers).
- **The callings in Stagwall** (the same day; `src/stagcallings.ts`, German `src/de-stagcallings.ts`): the
  Knight-Commander takes warriors in hand (`spur-`), the chaplain priests (`altar-`), Court Magister Wystan
  Hale mages (`court-`), Peg Quickpenny, rat-catcher to the crown, rogues (`whisper-`). Each line is six
  quests from level 9 and ends with a name in the Roll of Stagwall at the Lord Steward, a weapon and a rank
  (`RANKS` in `src/main.ts`). They use what the elves' lines use and no creature of their own, so the
  creatures' numbers did not change. They are a first chapter: the elves' lines have thirteen quests, a trial
  and a daily round. **Both files are made by a script**: skeletons in
  `_automatic_testing/goal/humans/spec.py`, prose in `<line>.texts.json` there (written to the brief
  `WRITERS.md` beside them), places of things and people in `merge.py`; `python3 -I spec.py` then
  `python3 -I merge.py` writes them anew. Change those, not the two files. After a change run
  `bun _automatic_testing/stagwall/check.ts` and `bun _automatic_testing/fields/words.ts`. The quest
  mindmap's script has no branch for these prefixes yet.
- **Villagers can wear gear** (`worn` on a villager in `src/villagers.ts`, items of `src/bag.ts` by slot): it
  shows on them as on a player, through `clothe` in `src/bag.ts`, which the player's figure uses too. The
  knights of Stagwall wear `HARNESS`; whoever bears arms is given the warrior's calling, so they go in trousers.
- **A haystack is built like one** (`hayrick(seed)` in `src/hayrick.ts`, the prop `haystack` of every land;
  Antonia, 2026-12-30, of the plain yellow half balls: "make these prettier"): hay in layers round a pole in the
  shape of a beehive, each layer hanging over the one below with a ragged hem, loose hay round the foot, the
  pole's end out of the top, two ropes over it with a stone at each end, a hay fork in every other one. One
  mesh of hay with a painted straw picture whose lower part ends in single stalks (`alphaTest`), one of wood,
  rope and stone; about 800 triangles, no two alike by the seed. Test page:
  `_automatic_testing/farm/hay.html?seeds=1,2,3,4&angles=0,2.1&evening`; `bun _automatic_testing/farm/hay-near.ts`
  lists what stands close to a haystack.
- **Nobody walks through a fence** (the same day: "shouldnt be able to walk through the fence"): each `fence`
  prop puts its line into `FENCES` (`src/lands.ts`) and its two end posts into the obstacles; `steer` in
  `src/main.ts` keeps a walker `FENCE_OFF` off the line on the side they came from and lets them slide along it,
  also when one step is long enough to carry them over (a row of small rings let a walker through at a low
  frame rate: the ring pushed them out on the far side). Past a fence's ends the way is free, so fences must
  leave a gap where people are meant to pass. Furrow Farm's first fence was moved two metres east for it, off
  the lane. `bun _automatic_testing/farm/fences.ts` lists every way, person, quest thing, chest, gathering place
  and door a fence stands in. Moving a prop can move a land's sown trees (the sowing throws more dice for a
  tree that finds room): `_automatic_testing/farm/tree-hash.js`, evaluated in the game before and after, says
  whether any did. Creatures still walk through fences.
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
- **Sacks are cloth over what is in them** (`src/sacks.ts`; Antonia, 2026-12-30, of a grain sack that was a ball
  with a cone on it: "the grain sacks and the flour should look better"). `sack(kind, seed)` lays one skin over
  a row of cross-sections (`skin`: square-cornered and heavy at the foot, folds where the cloth is gathered, its
  picture laid on by the cloth's own length so a mark on a broad face is not drawn out) and gives it a size, a
  lean and a filling by its seed. Three kinds, each a quest shape: `plain` (shape `sack`: burlap tied at the neck
  with a cord; seed sacks, the seed corn, the rogue's drops and bundles), `grain` (the reapers' sack with two
  indigo stripes woven in: by its number it stands open with the corn heaped in it, is tied, or has fallen over
  with the corn run out; the quest's picture shows the open one) and `flour` (the miller's pale linen sack, sewn
  shut with two ears, his mark of an ear of wheat printed on it, flour shaken out round its foot). Cloth, corn
  and mark are painted once in the browser; `paint` in `src/textures.ts` takes a width and a height for that.
  About 1,500 to 2,200 triangles a sack, smooth, not faceted. Driftwood shared the old ball and has a shape of
  its own now (`drift`). Test page `_automatic_testing/sacks/sacks.html?set=grain:0,grain:1,grain:3,flour:0`,
  in the game `_automatic_testing/sacks/field.js` (a guest with the quest running, in five lands).
- **The page's title** names the player and the land they stand in and follows them through every door
  (`retitle` in `src/main.ts`): "Name – Land – Glowmere".
- **A late prop keeps its spot clear** in any land `buildOpen` raises (`late` on a prop): it takes no part in
  the sowing of the trees, and a tree that would stand in it only loses its size.
- Not there yet: an advantage of their own for humans, voices for the villagers, an inn in
  Wheelbrook, walls of masonry in the granary cellars. Seen in the browser on the dev copy only. The play copy
  (5199) and the hosted game have the state of 2026-12-29, about 22:50 (commit `79edf27` and a little more on 5199).

## The druid, the fifth calling (built 2026-12-30)

Antonia: "create this new class", with her design paper "Druid — Guardian of the Wild" (kept as
`docs/druid-class-design.md`; it calls every number provisional). A fighter at close quarters who changes shape to
stand before the party and to make it stronger: little harm by their own hand, a great deal turned aside or taken
over for others, no mending. Seen on a test copy of its own; nobody has played it yet.

- **Where it lives**: `src/druid.ts` (the calling's place `DRUID` = 4 in `choices.calling`, every number in
  `RULES`, the fourteen skills `DRUID_SKILLS`, the four `PASSIVES`, and `buildWild`: one player's part in
  everything druids do, their own shapes and gifts if they are one and what a druid of their party does for them),
  `src/forms.ts` (the shapes), `src/de-druid.ts` (German, merged at the end of `src/de.ts`). The fight code only
  asks `wild` (`src/combat.ts`): `takes` in `bitten`, `bonus` in `hurt`, `shift`, `release`, `blow`, `mark`,
  `quick`, `swift` and `pause` in `release` and `use`, `rate` for the waits, `act` first in `act`. A skill
  carries `form` (the shape it takes by itself) and `aims` (whom it is for, in place of "yourself").
- **Shapes** (`FORMS`: natural, bear, wolf, ancient, primal; on the wire a shape is its place in that list): the
  druid's own, in which they help single companions; the bear (takes 30% less, stands in front; its hide stays
  four seconds after it has gone); the wolf (a tenth quicker on its feet); for six seconds an old tree that
  cannot move or strike (a step, or the skill again, ends it); for eight the spirit bear. A skill takes its shape
  first; the two short-lived ones give way to the shape they came from; the spirit bear does every skill as it
  is. The three lasting shapes are also taken by hand: `#forms`, small round buttons beside the upper row of the
  bar (`drawForms` in `src/main.ts`), there once a second shape is learned. Bear and wolf are the creatures' own
  shapes (`src/bear.ts`, `src/wolf.ts`) with fur in the colour of the druid's hair and green eyes; the tree is an
  oak of `src/treekinds.ts` with a face; the spirit bear the bear at 2.3 times its size, pale and half
  see-through. `reshape` in `src/main.ts` puts the figure away (`figure` of a ranger is the figure itself inside
  `group`) and stands the shape in its place; a shape is built when first taken and kept with the figure. Others
  are told by the `act` message `form`, again every two seconds, and drop the shape six seconds after the last.
  What needs hands, a seat or a word (sitting, working, talking, the homestone, swimming, being a spirit) is done
  in the druid's own shape: the frame loop changes back. The test page
  `_automatic_testing/druid/forms.html?hair=10&turn=0.6&walk=1` shows the four shapes beside the figure.
- **What her paper has and Glowmere has not** was laid onto what there is (say so when she asks why a number
  feels different): attack speed is how soon the plain attack comes again, casting speed how long a spell is
  drawn up, hit recovery the pause after each skill, an interrupt a short daze, armour how hard a creature is
  struck by anybody, a block a bite that goes wide. Reductions multiply, and 15% of a blow always lands.
- **Skills** (level, key; upper row from ⇧1): Wild Blow (1, the plain attack, in any shape); bear: Crushing Paw
  (2), Roar of the Den (5), Earthen Slam (6), Winter Pelt (9); wolf: Rending Claws (4), Hunting Howl (8),
  Protective Leap (10), Run with the Pack (12); own shape: Nature's Vigor (3), Root Bond (7), Predator's Instinct
  (11); Deep Roots (14); Avatar of the Wild (16). Passives from level 1: Mark of the Hunt, Strength of the Pack,
  Nature's Rhythm, Primal Resilience. **Six names of her paper are another game's and were changed** (proposals):
  Symbiosis is Root Bond, Thick Hide is Winter Pelt, Thunderous Roar is Roar of the Den, Earthshaker is Earthen
  Slam, Howl of the Pack is Hunting Howl, Call of the Wild is Run with the Pack. The game never says "treant".
- **For one companion**: nobody is chosen like a creature. A click on a companion's frame picks them
  (`friendId`, class `party-picked`); with nobody picked each skill finds its own (Vigor whoever has gone longest
  without, Bond and Leap whoever is weakest, Instinct whoever is nearest), and Vigor and Instinct fall on the
  druid when nobody is near.
- **Harm taken over** (`takes`, `borne`): what a bonded or watched-over companion is dealt is cut on their side,
  and the share is sent to the druid as `borne`, where it lands after the druid's own hide and is never passed on
  again. A druid only takes it from someone they really hold something for. Of a bond and the spirit bear the
  larger share counts. Harm taken over stops the druid's health from coming back by itself.
- **Words on the wire** (`act` kinds, passed on by the server as they are): `form`, `mark`, `rend`, `daze`,
  `vigor`, `bond`, `unbond`, `instinct`, `howl`, `run`, `ward`, `shelter` and `herd` (said again every second
  while the tree or the spirit bear stands), `borne`. No server change was needed; a page that was not reloaded
  ignores them.
- **Signs**: a marked creature carries a green paw print over its name (`markSign` in `src/combat.ts`); what lies
  on the player shows as small icons with seconds under the party's frames (`#boons`, `drawBoons`), for
  companions of a druid too; the shapes' buttons show which shape is taken; a skill's button carries its shape's
  colour along its foot (`skill-of-<form>`).
- **Sound**: the bear's growl is `public/audio/druid-bear.mp3` (Antonia, 2026-12-30: "for druid bear: use this
  sound", her download `universfield-bear-growl-191995.mp3`, by its name from Pixabay): at every blow as a bear,
  on turning into one and at Winter Pelt; slower and louder for the Roar, slower still for the spirit bear.
  Others hear it from where the bear stands. The wolf barks. The Hunting Howl is a wolf's howl from Pixabay
  (`public/audio/druid-howl.mp3`, "Wolf Howl" by Universfield, cut to 3.8 s; Antonia heard it and said yes), and
  the druid's party hears it too. Recordings and where they come from: `docs/sound-sources.md`; how to take
  more from Pixabay: `AGENTS.md`, "Sounds from Pixabay".
- **What a calling needs** (the druid was the first to be added): its name at the end of `choices.calling`, a row
  in `CALLING_KIT` (moss green, the Rowan Staff), `inTrousers` in `src/body.ts`, a line under its button in
  `src/creator.ts`, a fifth entry in every `gift` that differs by calling (`src/quests.ts`), its skills, German.
  The bar's upper row now also shows on a touched device once a skill stands in it.
- **Not built**: Wild Freedom (nothing in Glowmere stuns, roots or slows a player, so it would do nothing), the
  resource Primal Essence with Renewal, Barkskin and Gift of the Wild (her paper: only after the core kit is
  tested; two of those names are another game's too), a quest line and a rank of the druid's own, a teacher in
  Amberford or Stagwall, a line of light between a druid and whoever they are bonded with.
- **Checks**, on a copy of the druid's own (`_automatic_testing/druid/probe.config.ts`: 5213 with a throwaway
  game server on 5214, which has to be restarted when `PROTOCOL` changes): `solo.js` (bar, shapes, marks, tree,
  spirit bear), `party.js` and `share.js` (a druid and a warrior: what arrives, and the shared harm in numbers),
  `create.js` (a druid made in the creator, levels 1 to 16, the spellbook, German), `looks.js` (the shapes in
  the glade, a tablet). The icons were painted as two sheets by gpt-image-2 and cut by
  `python3 -I _automatic_testing/druid/icons/cut.py <folder with the sheets> public/icons <contact sheet>`.

## A playtester's list (a playtester, 2026-12-30)

Antonia passed on five points from a playtester after his first hour with the druid. Built on the development copy the
same day; names and texts are proposals.

- **What a calling is, in the creator** ("There is no information about the different callings ... gameplay wise
  and lore wise"; Antonia the same day: "did you make that very visual? I like visual storytelling"): a card at
  the picture's right edge (`#gate-about`, `tell` in `src/creator.ts`, `.calling-*` in `src/style.css`). On top
  the calling's painted picture with its name over the picture's foot; under it how the calling plays as four
  rows of five pips (`MARKS`: harm, hardiness, help for others, reach); two sentences on where it stands in the
  world; its part in a party; and the four skills it learns first as their icons with the level of each (read
  from the fight code; pointed at, a card says what the skill does). `src/callings.ts` holds picture, line,
  lore, marks and party line for each calling; German in `src/de-callings.ts`. The card shows the chosen calling,
  or the one whose button the pointer rests on. The pictures are `public/callings/<name>.webp`, painted by
  gpt-image-2 with a people's portrait as the style to keep (`sh _automatic_testing/callings/make.sh <folder
  with a stub "open">`, then `python3 -I _automatic_testing/callings/cut.py _automatic_testing/callings
  public/callings`); the figure's face is hidden in each, so a picture fits every people. While "Druid" is
  chosen, a bear and a wolf stand behind the figure in the fur its hair gives them (`accompany` in
  `src/creator.ts`). A new calling needs an entry in both files and a picture. The lore lines keep to what
  the quests already say (the glimmerwrights, the Town Watch, the Keepers of the Small Lights, the Quiet Hand);
  the druid's is new.
- **A bald head**: `'Bald'` is the last of `choices.style`. No hair is put on the head (`hairstyle` in
  `src/hair.ts`; its entry in `STYLES` has the crop's shape only so that a head cloth still fits); a beard stays.
  Nobody is bald by chance: the creator's "Randomize" leaves it out. A game server started before this does not
  know the style (`cleanLook`): restart it with the build.
- **The spellbook lists skills in the order they are learned** (`drawSpells` in `src/main.ts`), what needs a
  weapon after the calling's own.
- **What lies on the chosen creature shows under its frame** ("show debuffs applied to enemies in the top-left
  ... hover over the debuffs to see what they do, and see their duration"): `WOES` in `src/combat.ts` names what
  a skill or a thrown thing can lay on a creature (stun, daze, slow, lingering hurt, taunt) with its duration,
  which the leading game's rules now read from the same table. Every game keeps the signs (`ail`, `woes` on a
  `Foe`), though only the leading one acts on them; the `act` message carries the skill's id for the icon. A
  druid's mark and a rent hide come from `wild.woes`. `#foe-woes` shows them like the signs under the party's
  frames: one helper draws both rows (`drawSigns` in `src/main.ts`) and counts the seconds down in place, so a
  card that is being read stays. A new lasting effect on creatures is a row in `WOES`.
- **Trading between players** (`src/trade.ts`, the `trade` message in `shared/protocol.ts`, relayed to the one
  player by `server/index.ts`): a right click on another player's face offers "Trade" (for a companion of the
  party beside "Give something", for anybody else beside "Invite to party"). The other is asked; with a yes a
  window opens for both where a merchant's stands (`#trade`, classes `panel-shop panel-trade`), the bag beside
  it. A click on a thing of the bag lays it in (the bag asks `offering()` of its host), a click on it in the
  window takes it back; copper is typed in. Any change to either offer takes both "ready" back. Nothing changes
  hands until both games hold their own seal and the other's on the very same deal (`sealOf`, the `done` word):
  an offer that crosses a "ready" on the wire ends in two seals that differ, and nothing happens. Bags live on
  each device, so each game takes out what it gives and puts in what it gets; the server only passes the words
  on. Up to `TRADE_MOST` (8) kinds of things a side and `TRADE_THINGS` (64) in all; begun within 12 m, off beyond 25 m or when one of them goes.
  No server restart, no trade: a server that does not know the message drops it.
- **A boon is seen and heard** (Antonia, 2026-12-30: "when casting buffs ... there should be a sound, and ...
  either an AOE across the floor or like a little particle effect on each member of the party that received it
  ... the icon ... semi-transparent floating above their heads for a short moment, maybe pulsating"): whoever
  lays a boon says so to every game with the `act` message `boon` (`announce` in `src/combat.ts`: the skill's or
  the thing's id, and the one player it went to where it is for one). Each game works out whom it reached (that
  one; the caster and their party within 20 m for a skill whose `aims` is the party, and for a blessing; else
  the caster) and shows it (`showBoon` in `src/main.ts`, `boonSign`, `boonRing`, `boonTones` in `src/sparks.ts`):
  the boon's icon as a round sign over each head that beats, drifts up and fades in under two seconds, a rise of
  motes in the skill's colour, a wash of light that runs out 12 m over the ground as it lies from whoever called
  a boon for a whole party (no hard edge: a bright crest, a short soft front, a long tail that thins out inward;
  she asked for "more like a gradient" of the first one, a plain band; `RING_ROWS` is its brightness across;
  it is heard too, as `audio.wash`: `public/audio/boon-wash.mp3`, a shimmering swell from Pixabay she chose from
  three on the Sounds tab), and two climbing notes (`boon` in `src/audio.ts`, each kind of boon in notes of its
  own, fainter with distance). A boon named in `BOON_CLIPS` there is heard as a recording of its own in place of
  the notes: so far the Blessing (`public/audio/boon-bless.mp3`, "i like 4 Holy Healing Spell"; taking the
  notes' place and not lying under them was the agent's choice). So far: the druid's Vigor, Bond, Instinct, Leap, Howl, Run, Winter Pelt, Deep
  Roots and Avatar, the priest's Blessing, the warrior's Shield Wall, and scrolls and elixirs of blessing and
  warding. A new boon needs nothing but a call to `announce`.
- Checks on the druid's test copy: `_automatic_testing/druid/feedback.js` (card, bald, spellbook), `words.ts`
  (every new text has its German) and `duo.ts`: two headless Chromes of the test's own, driven over their
  debugging ports, because the shared browser tool stalled (a trade to the end with a late change, one that is
  ended, the signs for the one who laid them and for a companion).

## The Tangle, the mainland behind the Landward Gate (built 2026-12-30)

Antonia, of the Hook Coast's map: "let's make more use of the rest of this land", and of the sketch that answered
it (`_automatic_testing/tangle/proposal.jpg`): "the land sketch, please build it". Zone `tangle`, "The Tangle"
(German "Das Dickicht"), levels 22 to 25, for all peoples together. All names are proposals.

- **Where it lies**: Pirate Cove's Landward Gate stands open now (`landwardGate` in `src/tanglethings.ts`, the same
  gate on both sides, its leaves swung back); a door of `src/lands.ts` lies in its doorway on the island
  (`LANDWARD`) and leads to the Tangle's gate in its north-west (`TANGLE_GATE`, `TANGLE_IN` in
  `src/tangleplan.ts`). The gate waits for no quest: say `after: 'pact-sworn'` and a `shut` line on the island's
  door if it should only open to whoever has seen the compact through. **The gate of the Howling Wilds stands in
  the Tangle's south-east** (`WILDS_GATE`; `jungleGate` in `src/tanglethings.ts`), no longer on the island: the
  dungeon's two doors, its quests' texts and summaries in both languages say so, and the island's `SIGHTS.wilds`
  is gone.
- **Its shape** is numbers in `src/tangleplan.ts`, raised by `buildOpen` as a `jungly` land: lush ground with its
  own tints (`tangleGround`: sand on the flats and the cove's beach, trodden earth in the camp, wet earth at the
  pools, deep shade in the old wood, rock on the hill), bare earth ways without paving, **no lamps along the
  ways**, the hot coast's trees (`GROVES.jungle`: kapok, palm, mangrove, acacia), the air `GREENDUSK`. Places: the
  Four Banners Camp (tents, fire, forge, the sutler's stall, a graveyard of the shore's kind), the fork, three
  Mirror Pools, the Scorpion Flats, the Old Stones (a ring, a roofless house, fallen pillars), Parrot Hill (bald,
  nine metres, walkable from every side) with the Old Lookout, Smugglers' Landing on a cove whose far half lies
  under the rim's hills (boats built in `tanglethings.ts`), and the Wilds' gate. Its loading picture is the
  jungle's. `bun _automatic_testing/tangle/check.ts` checks the layout; what the dice sowed can only be read in
  the running game (`glowmereObstacles` against the skeleton's spots).
- **Creatures** (the last kinds of `BEASTS`, `CAMPS_TANGLE` at the very end of `CAMPS`, `PROTOCOL` 21): Dune
  Scorpions, Pool Vipers and Glass Lurkers, the Blacksail smugglers in groups of three with their lookouts and
  their chief Captain Nell Blackwake (three pieces, one rare), three Vine Hollows at the stones and the Mossbound
  Warden, who only stands while its quest hunts it, Scarlet Screechers on the hill, Howler Scouts before the
  Wilds' gate, Tangle Stalkers in the deep wood. All shapes there were, in new coats.
- **People, things and fifteen quests `tangle-*`** are `src/tangle.ts` and `src/de-tangle.ts`, **made by a
  script**: `_automatic_testing/tangle/spec.json` is the skeleton, `texts-a.json` and `texts-b.json` the prose
  in both languages (written to `WRITERS.md` there), and `bun _automatic_testing/tangle/merge.ts` writes both
  files, the quests' summaries and the things' names. Change those, not the two files. One quest leads in from
  Pirate Cove (Faelan Reedlight, after `pact-sworn`); in camp the marshal's first piece of work comes before
  everything else: **light the six way lanterns** (`stays`: they burn for that player from then on, and are the
  only lights along the land's ways). Then, all at once: the parrots' nests and a bearing from the hill with the
  gnome's sextant (`carries`, `needs`), chitin plates and four burrows to blow in with the dwarf's charges, three
  vials from the pools in order (`inOrder`) and venom for an antidote, the old stones (rubbings, four stone
  lamps in the order east, north, west, south, and the Warden), the smugglers (ten of them, five stolen crates,
  their captain), and the howlers' scouts before the dungeon's gate. Two new quest shapes: `nest`, `burrow`
  (`src/village.ts`).
- **A quest can ask for what creatures carry** (new with this land): a goal `got:<item>` used to count only what a
  trade gathers. Now a thing that comes off a fallen creature into the bag counts too (`taken` in
  `src/combat.ts`, for the leading game and for whoever is handed the piece), each piece once and for that
  player alone. A creature carries its spoils 65 times in 100, so six plates take about nine scorpions.
  `_automatic_testing/questbook/check.ts` lets such a goal go without a trade when the item is some kind's
  `spoils`.
- **A lit quest lantern lights the ground** (`kindle` of the shape `lantern`, `src/village.ts`): it gets a point
  light of its own when lit, in every land that uses the shape (the Sheaflands' field lanterns too).
- Seen in a headless browser of its own on a copy without hot reload (`_automatic_testing/tangle/probe.config.ts`:
  5227 with a throwaway game server on 5226; `_enter.js` there enters as a guest and sets up `window.t`, the other
  `*.js` are run after it with `_automatic_testing/hold/cdp.ts`): through the Landward Gate on foot from the
  island, the camp and its people, the marshal's offer page, the six lanterns lit one by one and their light at
  night, the hand-in and the seven quests offered after it, plates counting as they are taken off scorpions, the
  sextant, the charges and the four burrows, the vials' order, charcoal and paper, the four stone lamps' order,
  the Warden waking for its quest, five nests, five crates, into the Howling Wilds and back out into the Tangle,
  and a beaten guest rising as a spirit at the camp's graveyard. Not seen: a fight with the Warden or the
  captain, each quest handed in by talk (only the first was), a party, a tablet, German on the screen (the data
  check `bun _automatic_testing/tangle/words.ts` finds every word translated).
- Not there: herbs, veins and dig sites, voices, a painted map, a loading picture of its own, a branch for
  `tangle-` in the quest mindmap's script, an inn, sea beyond the cove.

- **Old stones are built as stone, not as boxes** (Antonia, 2026-12-30, with a picture of the Old Stones:
  "improve the look of these rocks"; `src/standingstones.ts`). The prop `stones` is in five lands (Willow Road,
  Drovers' Road, Lantern Spire, Tangle, Whitestair) and was seven dark boxes. `stoneRing(seed, lie, weather,
  stone)` now builds it, called from `dress` in `src/lands.ts` like the graveyard: seven rough slabs (`monolith`:
  broad faces, narrow sides, drawn in to a slanted top, each on its own ground and 0.9 m deep in it), one the
  tallest of its ring, one short and broad, one leaning hard, one broken off with its length lying beside the
  stump; small stones at every foot; soft dark patches on the ground under them (`shades`). The weather is
  painted into the corners by where a spot ended up (`tone`): damp earth at the foot, rain streaks, and by land
  (`OLD_STONE` in `src/lands.ts`, the type `Weathering`) lichen and ochre, heavy moss with cushions on tops and
  feet, or snow caps and small drifts. Each face is laid as four so that a patch has an edge. The stones wear
  the land's stone picture and relief (`kit.stone`). One mesh a ring, 6,100 to 7,300 triangles (`bun _automatic_testing/stones/count.ts`). It asks no land's
  dice (`diceOf`), so no tree moved. `ringPlan(seed)` is the ring as numbers; the stones keep the old places
  (seven round 7.2 m, never further out) and now stand in a walker's way (`walls`). `fallenColumn` is a column
  that broke where it fell (fluted drums, the slab it stood on, pieces): the Tangle's three use it
  (`src/tanglethings.ts`). The roofless ruin's moss cushions (`ruin` in `src/stead.ts`) lie on its wall heads
  now; they used to hang in the air beside them. `bun _automatic_testing/stones/near.ts` lists what stands near
  every ring and column and fails when something stands in a stone; the test page
  `_automatic_testing/stones/stones.html?weather=lichen,moss,snow&views=ring,walk,near,fell,column` (`walls`
  shows the rings on the ground) shows all three weatherings; `visit.js` and `walk.js` there are the checks in
  the game (pictures in five lands; a guest walked at every stone and stopped 0.45 to 0.76 m from its middle).
- **The Dawnglade's ring is built of the same stones and keeps its runes** (the same evening: "glade ring:
  improve"; `stoneRing` in `src/world.ts`, `runeRing` and `runeBand` in `src/standingstones.ts`). It was seven
  smooth five-sided pillars with a glowing hoop each. Now seven tall rough slabs in the weathering `dusk` (pale
  stone, a little moss, no ochre), none broken, and on each a band of runes in the ring's own glowing material:
  a narrow strip that runs level round the stone at two thirds of its height, cut where it meets the stone's own
  faces (so it lies on them, a finger's breadth off), and under it at eye level a mark of a few strokes
  (`MARKS`, our own, no alphabet) on every side broad enough. The dais, its seal and the way the runes burn
  brighter once "The Humming Stones" is done are as they were. **The glade's dice are asked four times a stone,
  as before** (height, lean, turn, the way it leans), so no plant moved; everything else comes from the ring's
  own dice. Three stones were moved a little along the ring (`moved`): the stones stand in a walker's way now
  (`ring.walls`, pushed into `OBSTACLES` after everything is sown), and one stood in the mouth of the
  north-west way. Seen in the game: by day, in the evening, from the middle, on the title screen; a guest walked
  out of the ring along all five ways without being held up and was stopped at every stone
  (`_automatic_testing/stones/walk-glade.js`, on a copy without hot reload). The creator's and the characters'
  screens, which stand a figure on the dais, were not looked at again.

## The Whitestair and the Brightseam Mine (built 2026-12-30)

Antonia: "create a winter, rocky area for the dwarves and the gnomes. It's supposed to be snowy, with snow bears,
snow hares, other snow animals, and snow-related and ice-related tasks. Also, there should be a mine, like a
mining situation. The mines should, of course, have rats, and they should have gold, and they should have maybe
bandits. Overall, there should also be flickers of the evil creeping in somehow." All names are proposals.

- **Two lands**: `frost` (the Whitestair, an open land, level 3) and `mine` (the Brightseam Mine, a warren, level
  6), the last two zone ids. They lie in the Greystair Highlands (`lands` and `heart` in `src/worldplan.ts`), on
  the border with the gnomes' Hollow Hills, and are the land dwarves and gnomes set out in. **Dwarves set out
  in Coldkettle** since the evening of 2026-12-30 (another session made them a people a player can be the same
  day, setting out in the Sheaflands; Antonia, asked: "Ja, in Coldkettle"): `FROST_START` in `src/frostplan.ts`
  is where a new dwarf stands, on the south side of the square, looking at the hearthwarden; `FROST_STAGE` is
  where the creator's figure stands, clear of the square's fire bowls; `hearthOf` and `stageOf` in
  `src/main.ts` name both for the third people, the homestone leads to `wakeSpot('frost')`, and the line under
  the name reads "dwarf of the Whitestair" (German by its pattern in `src/de.ts`). A newcomer is offered the
  hearthwarden's snowdrifts and nothing else: the ice fisher's and the trapper's first quests now wait for it
  like the village's others. **No door leads out of the land or into it**: a dwarf stays in the Whitestair and
  its mine (18 quests, to about level 7), and everybody else reaches it as a guest from the admin area
  (`glowmereVisit('frost', 4, 1, 1)` in the development copy) or by an admin's map travel. A dwarf made before
  this stands where it stood, in the Sheaflands; its homestone now leads to Coldkettle, from where nothing leads
  back. Gnomes cannot be played.
- **The plan** is `src/frostplan.ts`, numbers like the Drovers' Road's: the village Coldkettle with the hot spring
  called the Kettle (the land's only open water; it lies beside the way to the lake, before the Kettleworks), the
  Brightseam Crag across the north (`crag`, `cragFoot`, `cragHigh`: too steep to climb, `onCrag`) with the mine's
  mouth, the Hanging Ice on it, the frozen lake Glassmere (`onGlassmere`, `ICE_LEVEL`: level ground that is walked
  on, not water), the Bear Steps, the Hushwood, the ridge Windscour, the Grey Drift round the Old Stamp Mill, and
  the Stair Gate in the east. `boulders()` gives every boulder's place from `FROST_BOULDERS`, so a check can read
  them without a browser. `frostGround` says where ice, rock, grey snow and thawed earth lie.
- **A land under snow is `snowy` in `buildOpen`** (`src/lands.ts`): white ground with `snowTexture` in place of
  the grass picture, no slate on high ground (mountains stay white), `frostGround`'s tints, the village's setts
  on every way in a cold grey, the trees of `GROVES.snow` (firs and spruces under snow, a birch, a bare oak: the
  pine under snow looked like an umbrella and was taken out), iron lanterns on posts as in Stagwall
  (`streetLamps`), and `frostThings` for the rest. Its air (`WINTER`) is a winter dusk, violet to rose. Another
  snow land needs its zone added there and its own plan. A land's per-frame things now get the time, the frame's
  length and the spot looked at (`ticks` in `buildOpen`), which the snowfall needs.
- **Rock is built from `src/rock.ts`** (Antonia, 2026-12-30, of two grey balls under discs of snow at the mine:
  "this does not look like rock formations"). Two shapes: `rockShape`, a ball that planes were struck off (a few
  broad flat faces, a flattish top; for boulders, rubble and overhanging lumps, never stretched tall: a tall one
  turns into a spike), and `slabShape`, an upright block with six to nine unlike sides that draws in as it rises,
  usually in two lifts with a ledge, under a top that lies askew (for cliffs; `keep` clips its ground by upright
  planes, and what is left too small or too thin is left out). `dress` colours a placed rock face by face (one
  tone a face, by the way it looks; beds of lighter and darker stone level through it; darker where it looks
  down), lays the rock's own picture on each face from the side it looks to, and takes every face that looks up
  out as snow. A `rockery` gathers rocks (`put`, `slab`, `drift` for a heap of snow, `add` for any other shape)
  and builds one mesh of stone and one of snow. Rock has no normals of its own (it is flat-shaded) and is joined
  by stretch, so that a stretch out of view is not drawn. Any other land's rock can use it (the Old Cut of the
  Drovers' Road is still tinted ground).
- **`src/frostcrag.ts`**: the crag is three great steps of slabs standing in each other over the steep ground
  (`CRAG_STEPS`, `ledgeHigh`; each step set back behind the one below, snow banked on every ledge: the stair the
  land is named for), built in stretches of 36 m, left out where the mountains at the land's edge have buried
  it; `mineSpur` is the rock the mine is driven into (two masses beside the timbered adit and a great brow over
  its roof, cut where the timbering stands); `strewnBoulders` the boulders, a mesh a field; `bluffRocks` the rock
  of Coldkettle that has no house in it (`FROST_BLUFFS`).
- **`src/icefall.ts`**: the Hanging Ice (the same day, of a first one that was upright six-sided columns: "this
  does not look like hanging ice"). One sheet of ice laid down the crag's three steps where the stream ran
  (`outline`: over each step a brow that swells out, a curtain under it, a bulge where it lands), fluted like
  wax that ran down a candle, smooth and with a little light of its own; long icicles hang from each brow before
  the curtain, rows of shorter ones from the steps' edges at either side, and a mound of ice lies at its foot.
  Nothing of it stands upright. `icicle(long, thick, seed)` is one hanging spike, used on the houses' eaves too.
  Where the fall hangs the crag's steps are cut straight (`FALL_WIDE`), so the ice lies clear of the rock.
- **Coldkettle is hewn into the rock** (the same day, with a painted picture of a gnomish village among snowed
  rocks and two of another game's snow land: "this is how i want the city to look like - carved into the rock",
  then: "spend energy to make houses, new 3d models well designed and modelled"; only the idea is taken from the
  pictures: a village in a hollow of rock, snow on everything, warm windows, brass domes). Its square lies
  between masses of rock, and each of its six houses is the front half of a building that comes out of one of
  them, the rest being inside (`src/delve.ts`, `hewn(style, place, seed)`; a place of the plan says `rock`: from
  where to where the rock reaches across, how far back, how high, and how far before the house's middle the hewn
  wall stands). Five buildings: the dwarves' gabled hall (`hewn-hall`: leaning walls, stepped corner buttresses,
  a round arch in three orders with the double door, tall arched windows, a round one and the banner in the
  gable, steps between two fire bowls), the smithy (`hewn-forge`: its workshop open under a pent roof on two
  piers with the furnace and its stack, the smith's gabled house beside it, an anvil for a sign), the gnomes'
  Kettleworks (`hewn-works`: a round tower under a ribbed dome of brass with a glass lantern and a wind gauge
  that turns, a stair turret under a pointed roof, round windows and a round door in rings of brass, copper
  pipes, a dial, and the wheel that the spring turns in its stone race), a home (`hewn-home`: door under a hood,
  shuttered window, bench, wood stack, shovel; door left or right and its paint by the seed) and the barn
  (`hewn-barn`: a great arch with one leaf open, the loft's hatch under a hoist, a lean-to with a sledge). What
  they are built of is in that file for further houses: `batter` (a block whose walls lean in), `arched`,
  `archway`, `gable`, `faced` (lays the wall stone on any shape at its real size), and inside `hewn`: `window`,
  `shuttered`, `doorway`, `lantern`, `pitched` and `pent` (roofs of slate under a load of snow, icicles along
  the eaves), `chimney` (with smoke), `barrel`. Dressed stone is the farm country's photographed wall in a cool
  grey. The rock round a building is slabs in two ranks: the front rank hangs over the hewn wall above the
  building (`under(x)` says how high the building reaches there) and stands forward at either hand of it. A
  hewn house says where it fades for the camera (`veil`: rings over rock and building). **Where rock and buildings stand in a walker's way is the plan's to say** (`rockRings` in
  `src/frostplan.ts`, with `hewnGround` for each building's ground), so that the layout check can read it
  without a browser; `FROST_FIRS` are the great firs behind the rock.
- **`src/frostthings.ts`** puts it together: the lake's ice (one glossy sheet a little over the ground, drawn
  with `polygonOffset`), crag, boulders, bluffs, rings and firs, the timbered mouth of the mine with rails and
  an ore cart under its spur, the Hanging Ice, the Stair Gate (a wall with two towers and a shut door; a row of
  obstacles keeps everybody before it), dead trees and a lantern with a violet flame in the Grey Drift, steam
  over the Kettle, white mountains beyond (`horizon`), and the snowfall: 1,500 points in a box round the spot
  looked at, each with its own place in the world, so walking does not drag the snow along. The houses out on
  the land (Assay House, Smokehouse, Trapper's Hut, Stair Watch, the ruin) are still the field stone houses of
  `src/stead.ts` with pale roofs.
- **Test page for all of it**, without the game: `_automatic_testing/frost/rocks.html?show=…&at=x,y,z&to=x,y,z`
  (`&dusk`, `&fov=`), with the shows `rocks`, `pile`, `crag`, `ice`, `hewn&style=hewn-hall` (each house by
  itself) and `village` (Coldkettle as a whole on the land's ground, a post for every person; `&rings` draws
  where the rock stands in the way). A show is a file in `_automatic_testing/frost/shows/`.
  `bun _automatic_testing/frost/near.ts` lists what stands round each village house in the house's own measure.
- **`src/minethings.ts`** (`furnishMine`, called when the mine is first entered): timber sets along every gallery
  (`MINE_GALLERIES` in `src/lands.ts`), rails and ore carts from the adit to the crosscut, the windlass and
  stores in the Winding Hall, veins of gold in the walls of the working chambers, the Night Shift's camp, their
  powder, the counting table in the Deep Gallery, and in the Dull Seam the same veins in grey, hoarfrost on the
  floor and lamps with dead flames. The warren's own crystals are gold coloured (`WARREN_LOOKS.mine`).
- **Creatures** (the last kinds of `BEASTS`, camps `CAMPS_FROST` at the very end of `CAMPS`; `PROTOCOL` went up
  by one for them): Snow Hare, Icetusk Boar, Highland Stag and Snow Sabercat leave a walker alone; Snow Bear,
  Rime Wolf and Frost Crow do not; round the Old Stamp Mill the Rime Hollows (the Dimming's figures, here of
  hoarfrost in miners' coats) and The Rimebound One, which wakes for its quest. In the mine Seam Rats and Shaft
  Bats above, the Night Shift below (dwarves: the players' figure through `humanoid` with the build `DWARF`,
  short and broad; Digger, Lookout, and Shift-Boss Dolf Pennyweight, elite), Pit Lights in the last chamber.
  All are existing shapes in new coats. Nothing makes its home on the crag (`onCrag` in `roomFor`).
- **People, things and quests** are `src/frost.ts` and `src/de-frost.ts`, MADE BY A SCRIPT:
  `python3 -I _automatic_testing/frost/spec.py` writes the skeleton `spec.json` (13 people, 7 things, 18 quests
  `frost-*`, the German of roles, things and names), the prose is `texts.json` beside it (written to
  `WRITERS.md` there), and `bun _automatic_testing/frost/merge.ts` makes both files of them and puts the
  summaries and the things' names into `src/briefs.ts`, `src/de-briefs.ts` and `src/thingnames.ts`. That merge
  script reads everything from the skeleton (zone, inside, warren, prefix), so another land can use it with its
  own folder. Change skeleton and texts, not the two files. `bun _automatic_testing/frost/check.ts` checks
  that everybody and everything stands on reachable ground, out of houses, Coldkettle's rock and firs, boulders
  and the crag, that the rock keeps off ways, small things and the spring, and that givers, chains, goals, gifts
  and wares exist; `bun _automatic_testing/frost/world.ts` that the land's rim
  lies on its region.
- **The story**: shovelling the village out, hares for the pot, clear ice from the Hanging Ice for the gnomes'
  Kettleworks, iced-over weather gauges, way lanterns, fishing lines under the lake's ice, bears and wolves;
  then the mine (rats, the day shift's gold, the Night Shift and its boss). The Dimming shows itself in
  flickers only: a lantern that burns while the snow round it stays dark, a gauge that reads a cold that is no
  weather, gold from the deepest seam that stays grey under a lamp, Pit Lights, the Rime Hollows. The word
  "the Dimming" is first said in `frost-pitlights`. The last quest carries word to the Stair Gate, which is
  snowed shut: the cities Hammerdeep and Brasswick are not built.
- **Dwarves and gnomes among the villagers** are what the envoys of the Gathering are: a human's look set short
  and broad (`height` .74, `girth` 1.24) or small (.56, 1.06) in `src/villagers.ts`, here in winter clothes
  (`WINTER`). They greet plainly (`plain: true`).
- **Six shapes of quest thing** came with it (`thing` in `src/village.ts`): `snowdrift`, `ice`, `gauge`,
  `icehole`, `nugget`, `dross`. Ten items (two spoils, eight pieces of gear) show other items' icons.
- Not there: an opening for the dwarves (`OPENINGS` has none for them, so none plays), gnomes as players, a way
  on for a dwarf who has done the land's quests, a door from another land, a loading picture of snow (the land shows
  the forest's, the mine the cave's), gold as something a miner digs (the gold is quest things, spoils and the
  look of the walls), Glassmere and Coldkettle's rock on the land's drawn map (a hewn house is drawn as a plain
  house), voices, sounds of wind, an inn, teachers of trades, herbs and veins, a branch for `frost-` in the quest
  mindmap's script, houses to go into (every hewn house is a front), and hewn fronts for the houses out on the
  land (the Assay House would sit well in the crag).

## Vinegloom and the Sunken Watch (built 2026-12-30)

Antonia, after two proposals of mine that leaned on spooky tricks: "I think we should do it less spooky ... just have
the world look a little less bright. Things just kind of look like the soil and the earth have gotten darker. It's
all gloomier, and in the day/night cycles, the day almost looks like night", "The villages are smaller, people
huddle together more, and ... put up a wall because they're scared of the undead on the outside. On the outside,
there are these harpies and orcs", "a cave with ghosts ... the spirits of fallen elves or something that fights us",
"what has happened there? ... maybe something like pirate-ish"; and of the build: "spend some energy on making new
models and enemies well modelled in 3d". **The rule for every land under the Dimming: gloomy and sad, never
gruesome, no horror tricks** (no footprints that lead one way, nobody dead without knowing it, nothing that moves
when one looks away: those were turned down). Children play this. All names are proposals.

- **Two lands**: `gloom` (Vinegloom, German "Rankendunkel", an open land, levels 26 to 30) and `sunken` (the Sunken
  Watch, a warren, an ordinary cave and no dungeon), the last two zone ids. `PROTOCOL` went to 23. They are the
  area Vinegloom of the world plan, which changed places with Parrotwood for it (both are jungle, so no painted
  sheet lost its mark): the dim land now lies right south of the Hook Coast, where the old road leaves the Tangle.
  Its `heart` is set a few steps south-west of where its gate would put it, so that all of it lies on its own
  area's ground (`bun _automatic_testing/gloom/world.ts`).
- **The way in**: the old road leaves the Tangle through a gap in its southern hills (`TANGLE_SOUTH`,
  `TANGLE_OLD_ROAD` in `src/tangleplan.ts`: it branches off the way up Parrot Hill and keeps clear of the old
  stones) and comes into Vinegloom from the north. The same broken arch of pale stone stands on both sides
  (`oldRoadGate` in `src/oldroad.ts`, which also has `pointedArch`, `pier` and `Heap`, a helper that gathers many
  small shapes into one mesh a material); the doorway lies under it. A thicket closes the gap (green on the
  jungle's side, dead thorn on the dim land's): `oldRoadThicket` runs it from either flank of the arch back to
  the land's very edge (`hedgeCourse`), each clump on the ground it stands on, with a ring that stops a walker.
  **A barrier beside a gate has to reach the land's edge** (Antonia, 2026-12-30, of the first thicket, a straight
  row fourteen metres to either side: "it's weird that I can step behind this thing"): a land's hills only begin
  eight metres inside its edge and stay low round a gate, and a walker who goes along a slope instead of up it
  climbs any hill, so only the edge itself (`clampToWorld`) closes a land. `bun _automatic_testing/gloom/gap.ts`
  floods the ground at both arches with the walker's rules and fails if a spot behind an arch can be reached
  (`--straight` shows the old row: twelve metres behind the arch were open; `--map` draws it);
  `_automatic_testing/gloom/gap-walk.js` walks there with the W key in a browser. The Landward Gate's wall of
  logs and other gates were not looked at for the same fault.
- **A way that is laid into a land after its trees were sown** is named in the plan's `late` (`OpenPlan` in
  `src/lands.ts`: `ways`, `clearings`, and `sown`, the ground as it was then): the sowing goes by the land as it
  was, so the dice fall as before, and a tree that would stand on the new way only loses its size. The Tangle's
  old road is the first; the Tangle's camps kept their numbers (counted with the road and without).
- **The plan** is `src/gloomplan.ts`: Staveholt in the north behind its palisade (`STAVEHOLT`, `palisadeAt`,
  `beyondPalisade`, `HOLT_GATE`), the old road down to the way stone (`CROSS`), the Old Rows (the watch's grave
  field), the Harpy Tors (three low knolls, `torRocks`), Cinderstead (a burnt farm, the orcs' camp), the
  Stillmere, Gull's Rest (the pirates' old camp), the hill of the Pale Watch and the doorway at its south-east
  foot (`WATCH`, `WATCH_DOOR`). `gloomHeight`, `gloomWater`, `gloomGround`.
- **How a land is made dim**: its `Air` (`GLOOM` in `src/lands.ts`) is a low grey sky with the haze close, and
  says `dim` (0.26): `airAt` in `src/daylight.ts` lets only that share of the day through, so noon is hardly
  brighter than dusk. Where the day does not turn yet (everywhere but the development copy) the land simply
  shows its own dim air. In `buildOpen` it is `gloomy`: dark earth and dull grass, bare ways without paving,
  **no lamps along the ways**, black water, the trees of `GROVES.gloom` (what lives of the old jungle between
  trees that died standing; the hanging tree is left out on purpose), the burnt farm's stone sooty, and dark
  mountains beyond (`horizon`). The only lights are the village's windows, lanterns, torches and fire, the orcs'
  fire and the cold light under the hill: warmth lives inside the wall. Another dim land needs its zone added to
  `gloomy` and a plan of its own.
- **`src/gloomthings.ts`** builds what the plan's small things cannot say: the palisade (pointed logs as instanced
  meshes in six stretches, each fading by itself; its line goes into `FENCES`, so nobody steps over it), the gate
  with its leaves swung in and two torches, three watch stands, the six houses (Pirate Cove's `plankHouse` with
  dark roofs: a place of the plan whose `style` is `own` is built by the land's own things, not by `buildOpen`),
  fires that flicker (`campfire`), the grave stones of the Old Rows, the tors' boulders and nests, the orcs' hide
  tents, totem and spiked logs, the pirates' longboat on rollers with anchor and flag, the Pale Watch (every
  stretch of wall, the arch and the tower stump fade by themselves) and the doorway under the hill.
  `furnishSunken` furnishes the vaults when somebody first goes in: pillars, the armoury, the roll stone, the
  cistern, the plunder heap, the rubble of the court under a shaft of dull daylight.
- **Two new creature shapes**, each built and checked by a helper agent on a test page of its own:
  - **The orc** (`src/orc.ts`, `orc({ skin, paint, eyes, arms, chief, size })`): one rounded skin over 25 bones with
    a second, faceted skin of iron on the same skeleton; `arms` is `axe` (with a round shield), `spear` (it throws:
    `aim` cocks the arm) or `maul` (two hands); `chief` adds a helm of horn and a pelt. It follows the people's
    painted face (`public/peoples/orc.webp`). About 6,000 triangles, three draw calls. Its right is -x.
    `_automatic_testing/gloom/orc.html` (parameters in `orc-page.ts`).
  - **The spirit** (`src/wraith.ts`, `wraith({ kind, glow, stone, size })`): `warden` (an elf of the watch: helm,
    spear, leaf shield), `corsair` (hat or head cloth by turns, cutlass), `captain` (great hat, coat, the stolen
    stone warm in his hand). It hovers and frays into mist below; one see-through skin drawn in two passes (depth,
    then light), so no inner face shows; unlit, with a fourth number a corner for how much light is there.
    `_automatic_testing/gloom/wraith.html`.
- **Creatures** (the last kinds of `BEASTS`, `CAMPS_GLOOM` at the very end of `CAMPS`): Ashpelt Wolves, Dusk
  Crows, Risen Watchmen (the watch's long-buried dead, on the Old Rows), Tor Harpies, Mere Lights, the Cindertusk
  orcs in groups of three with their spearthrowers and their chief Dromm (three pieces, one rare), and the
  spirits: three Wardens on the hill, in the vaults nine Wardens, twelve Corsairs and Captain Oakum, elite, in the
  last one (`fixed` camps: exactly who is named; an elite under ground is back after ten minutes). Wolf, crow,
  risen, harpy and light are shapes there were, in new coats.
- **People, things and eighteen quests `gloom-*`** are `src/gloom.ts` and `src/de-gloom.ts`, MADE BY A SCRIPT:
  `python3 -I _automatic_testing/gloom/spec.py` writes the skeleton `spec.json`, the prose is `texts.json` beside
  it (written by a helper agent to `WRITERS.md` there), and `bun _automatic_testing/gloom/merge.ts` makes both
  files and puts the summaries and the things' names into `src/briefs.ts`, `src/de-briefs.ts` and
  `src/thingnames.ts`. Change skeleton and texts, not the two files. The first quest comes from Harbourmaster
  Ondra Vane after `isle-watch` ("Forty Hands Short"); in Staveholt the warden's first piece of work is the wall
  (six loose stakes), then everybody has work: watch fires, wolves, the risen, the grave stones' names, harpies'
  nests and harpies, the lights at the mere, the orcs and their chief, and two threads that meet under the hill:
  the elf Sylen Ashreed's (what became of the watch) and Old Pip Marling's (he was the pirates' cabin boy).
- **What happened** (told piece by piece): forty years ago the landing party of the pirate ship Gilded Gull
  marched up the old road to plunder the Pale Watch, an elven watch that kept the Heart of the Watch. Captain
  Oakum pried the Heart out of its setting, the court fell in and took both sides down into the vaults. Since
  then the light has thinned. The player lays wardens and crew to rest, takes the Heart from the captain and sets
  it back (`gloom-heart`: the setting on the hill then gives a warm light for that player for good). The last
  line carries on: the Heart was cracked from inside before the captain ever touched it, and the old road goes
  on south.
- **New for every land**: a quest thing may say `told` (what the toast says when it has been worked, where "The
  lamp wakes." does not fit); the shapes `stake` (a loose log of a palisade, upright and wedged once worked) and
  `setting` (the Heart's, lit once worked) in `thing`, `src/village.ts`; a land may have music of its own
  (`audio.score(place)` in `src/audio.ts`, `PLACE_MUSIC`: the inns' piece and Vinegloom's, crossfaded with the
  village score; `audio.tavern` is gone); the loading scene `gloom`.
- **Music and picture**: `public/audio/gloom.mp3` was composed for the land with Artlist (Lyria 3 Pro,
  instrumental, 2:56, 300 credits, 2026-12-30; Antonia asked for it and said yes to the price) and plays in
  Vinegloom and in the vaults. `public/loading/gloom.webp` was painted by gpt-image-2 with the jungle's loading
  picture as the style to keep (source: `_automatic_testing/gloom/loading-gloom-source.png`). Neither was asked
  to be judged yet: she has the piece as a file, and has not seen the picture.
- **Checks**: `bun _automatic_testing/gloom/check.ts` (everybody and everything on reachable ground, houses inside
  the wall, the skeleton hangs together), `words.ts` (every text has its German), `world.ts` (where the land lies).
  In a browser on a copy of its own (`_automatic_testing/gloom/probe.config.ts`: 5237 with a throwaway game server
  on 5236; the scripts are run with the Playwright tool): `look.js`, `look2.js`, `look3.js` (pictures of every
  place, the vaults, a census), `flow.js` (in from the Tangle on foot and back, stakes, fires, kills counting,
  stones, nests, chests, leaves, the vaults by hand, the roll, the captain, the Heart refused to who does not
  carry it), `talk.js` (the first offer, a hand-in with a choice, the Heart set, the graveyard, the maps, German).
- **Seen in the browser**: all of the above, without an error in the console. **Not seen or done**: a real fight
  with anything (creatures were felled by the leading game's hand), the warchief's and the captain's loot, the
  loading picture on the way in, the music heard, a party, a tablet, the frame rate (the palisade is some 300
  logs, the orcs 6,000 triangles each), each quest handed in by talk (one was), the Tangle's trees counted before
  and after (they keep their places by how `late` works, which was not measured). Not there: herbs, veins and dig
  sites, an inn to go into, voices, a painted map, trades' teachers, a branch for `gloom-` in the quest mindmap's
  script, anything beyond the hill in the south.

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
  land's ways are a call to `stoneWays` with its ways, its ground's size and its drawn height (`drawnOn` in
  `src/paving.ts` gives that for any ground laid as a `PlaneGeometry`).
- **The Willow Road's ways look like the glade's** (Antonia, 2026-12-29, with a picture of each: "this walkway
  should look like a view onto this"): `buildOpen` in `src/lands.ts` paves an elven land's ways with the same
  field stones (`PAVED_HALF`, 1.6 m to a side) and stands the glade's fern lamps at the edge of the stones, every
  16 m, left and right in turn, each with its pool of light. The lamp is one thing for both lands
  (`src/lamps.ts`: `fernLamp`, `wayLampLooks`, `wayLampLight`; `fernLamps` draws a whole land's lamps as five
  meshes). A lamp whose spot is in water, on another way's stones, in a prop or too near a house stands on the
  other side of the way, or is left out. Lamps and paving use no dice, so no tree moved. Farm country's roads
  are paved too since 2026-12-30 (Antonia, of the trodden way into Wheelbrook: "make this ground cobblestone"):
  every way of the Sheaflands carries the village's setts (`LANE_HALF` in `src/lands.ts`, the same `stoneWays`
  call that paves the square, so road and square are one floor). Its plain lamp posts stayed: she has not asked
  for those.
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
