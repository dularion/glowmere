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
2026-12-26), looped by `src/audio.ts`; loudness is the Sound slider. Open: greetings have no voice yet (Antonia has to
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
- **Creatures**: `src/beasts.ts` (`BEASTS`): stats and a `make()` that returns a shape with a `pose()` for idle, walk,
  attack and flinch. The four old ones keep their shapes in `combat.ts`. Elite ones are meant for a party.
- **Callings**: `choices.calling` in the protocol (0 mage, 1 warrior, 2 priest, 3 rogue); skills carry `cls` in
  `combat.ts`. What a skill does beyond damage travels as an `act` message and is applied in `act()` there; anything
  that concerns creatures only counts on the leading game.
- **Trades**: `src/trades.ts` (trades, recipes, nodes, the panel). Gathering and making tell the quest log with wares
  such as `got:copper-ore`, `made:copper-bar`, `caught`, `cooked`.
  Herbalism and alchemy are `earned`: no "Learn this trade" row, they are taught by handing in a quest with
  `teaches` (`herb-word` at Lin, `brew-verdict` at Zerah, both chains in `src/story.ts`, level 15).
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
- **Before the game** (`showFront` in `src/main.ts`): title, sign-in, then the main menu (enter the world, options,
  admin area for admins, sign out), then the characters. The options are the game's own settings panel
  (`showOptions`); the admin area lists everyone with `playerList` from `src/admin.ts`.
- **Creator**: look first, then the name as a second step. Leaving without a name keeps a draft on the device
  (`loadDrafts` in `src/roster.ts`), shown on the start screen. The clothing switch exists in dev mode only.
- **Pointer over the world**: `pointsAt` in `src/main.ts` names what the pointer is over (`quest-offer`, `quest-ready`,
  `quest-waiting`, `trade`, `talk`, `work`, `take`), written to `data-over` on the canvas; the picture is a rule
  `[data-over='…']` in `src/style.css` and a file in `public/cursors/`. A new kind needs all three.
- **Quest marks**: one mark a quest (`nextPlace` in `src/main.ts`); spread-out things come one after the other, round
  from the north. The maps show a quest's card when its mark is pointed at (`about` in `MapsHost`).
- **The pond's bank** is `pondRim` / `pondAway` in `src/world.ts`; ground, water, walking, plants, lanterns and the
  map all use it. Camps may carry `spread` (metres) in `CAMPS`.
- **A reload keeps** where the player looks and a running fight (`glimmerholt.at.<name>`, `glimmerholt.fight.<name>`,
  the fight for 20 seconds; `keep` / `resume` in `src/combat.ts`). Creatures are still simulated in the leading
  browser, so a reload by a lone player resets them otherwise; falls are counted on from the time the game was opened.
- In dev mode `window.glowmereMe`, `glowmereRenderer` and `glowmereScene` are there for tests and measuring.
- **Creature snapshots are sparse**: each row starts with the creature's index, only creatures of areas with a player
  in them are sent, at most 60 rows a message. `PROTOCOL` is 3; restart the game server after changing the protocol.
- Test characters on the dev copy (5197): `Prüfer` (mage, level 5), `Kriegerin`, `Priesterin`, `Diebin` (level 16).
  Their state is set through `localStorage` keys `glimmerholt.{bag,quests,at,trades}.<name>`.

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

Taking a quest is shared too (`take` message): whoever has that quest on offer gets it as well, and everyone who already has it resends their steps so the taker catches up. Steps are also resent when the player list changes. Handing in stays per player. Do not test with probes or test characters in the 5199/5200 world while Antonia is playing: their steps and takes reach her game.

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
