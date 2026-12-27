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
