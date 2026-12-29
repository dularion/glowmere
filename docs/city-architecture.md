# Shared city plan and racial architecture

## First playable street

Start with the walk from the east bridge to the alchemist. A player should see a kettle swinging above the inn steps across the water, pick out a green flask down the street, then find the herbalist next door. Test the same street with human and elven buildings before rebuilding the rest of the city.

Every city instantiates one 33-plot plan and the same [shop and character checklist](city-roster.md). Amberford is the first migration. Keep district positions, paths, footprints, collision, doors, signs, services, staffing and tavern interiors identical. Select one visual kit from the city's race, independent of the visitor. Race changes meshes, materials, ornament, planting and sign fittings only.

Store plot and role definitions once. Scope runtime IDs by city so two cities can share a plan without sharing quest state or return destinations. Validate that swapping visual kits leaves all gameplay coordinates and service IDs unchanged.

## 1. Shorter walks, busier streets

Amberford currently has 17 building plots. The lake separates the square from the two main shopping streets. Adding houses alone would leave the longest errands unchanged. Record walking time along actual paths from the fountain to the smith, alchemist, inn and docks before moving anything.

| Area | Proposed change | New plots |
| --- | --- | ---: |
| Fountain Isle | Keep clear views between the fountain, hall and inn. Add a narrow scribe’s shop and a guesthouse beside the approach. | 2 |
| Makers’ Bank | Bring the forge, armourer and weaponsmith to the west bridge landing. Put a coal shed, apprentice lodging, wheelwright and row house around a shared yard. | 4 |
| Market Bank | Move the herbalist beside the alchemist. Put the bakery and general trader near the bridge. Add the tea house, two homes, a covered exchange and a small warehouse. | 5 |
| Gate Side | Pull the four scattered houses toward the gate road. Add a gate lodge, stable and courier office along the walk to the north bridge. | 3 |
| Fishers’ Shore | Move the hut toward the landing. Add a smokehouse and net loft facing the water. Keep the pier ends clear. | 2 |

Target 33 plots including small outbuildings. New decorative buildings need no shop icon or false entrance. Only advertise usable services.

- [ ] Prototype the banks in simple geometry. Try moving both outer shores 12–16 m toward the island and rebuilding the bridge ends, riverside paths and market squares together. Preserve visible water between the districts.
- [ ] Move outer services near the bridge approaches. The weaponsmith and herb garden are currently about 139 m either side of the centre. Try 85–95 m. Aim for 25% shorter median walking time to frequently visited services. Measure the result before adopting the layout.
- [ ] Aim for 2–4 m gaps between houses, 6–8 m clear main streets and 3–4 m side lanes. Keep delivery yards, a gathering space and one view of the water per district. Test the camera under eaves and through alleys.
- [ ] Reposition NPCs, quest objects, crafting stations, resource nodes, lamps, gardens, carts and trees with their plots. Preserve the road arrival, tavern approach, separate cellar access and homestone destination. Check old saves for positions inside new walls or water and move affected players to the nearest clear path.

## 2. Two architectural families

| Feature | Human | Elven |
| --- | --- | --- |
| Street silhouette | Staggered gables, dormers, chimneys, projecting upper floors | Tall leaf-shaped gables, swept eaves, slender round turrets, open arcades |
| Structure | Oak framing, lime plaster, rough stone foundations | Ivory stone, branching copper ribs, recessed pointed arches |
| Roof | Weathered clay and slate | Overlapping jade scales with raised seams and curled tips |
| Glazing and light | Small diamond panes, iron lanterns | Tall blue lancets, gold leaf tracery and suspended amber lanterns |
| Tavern | Existing timber porch, barrels and stepped entry | Split pointed arch around a recessed door, carved posts, warm windows, matching kettle emblem |

Use the reference images at three distances. From across the lake read the roofline and towers. From the street read the doors, shop symbols and windows. At arm’s length show carved grain, chains, worn edges and metal fasteners. Give a civic landmark the grandest crown, high connecting gallery and crescent sculpture. Keep smaller shops simpler. Use crimson trees in small groups to frame pale walls.

- [ ] Build interchangeable wall bays, corner posts, window surrounds, doors, roof ends and sign mounts. Generate three silhouettes per culture before adding colour variants.
- [ ] Fit both tavern fronts to a shared doorway and porch clearance. Keep the existing taproom, music, guests and lighting. Store the originating inn ID for return travel and the bound inn ID for homestones before adding a second city. Default existing saves to Amberford.
- [ ] Preview a fully elven street and its human equivalent in daylight and at dusk. Buildings must remain recognizable with all floating labels hidden.

## 3. Wooden hanging signs everywhere

Make one reusable sign with a wall socket or freestanding post, projecting bracket, two short chains and a double-sided carved wooden board. Hang it perpendicular to the street. Mount the pivot at the bracket and swing the chains and board together in a faint breeze. Keep the bottom at least 2.6 m above the walking surface, clear of doors and camera paths.

Human signs use dark oak, iron scrollwork and brass pins. Elven signs use tapered pale wood, leaf edges and a curling bronze bracket. Keep the emblem consistent across cultures. Give the inn its recognizable kettle on both sides. Use a short translated name on approach or focus, with the same symbol on the map. Retain the existing shop names for quests and accessibility.

| Service | Carved emblem | Service | Carved emblem |
| --- | --- | --- | --- |
| Inn | Steaming kettle | General trader | Coin pouch |
| Blacksmith | Hammer over anvil | Armourer | Breastplate |
| Weaponsmith | Crossed blades | Alchemist | Round green flask |
| Herbalist | Three leaves | Baker | Scored loaf |
| Tanner | Stretched hide | Miner | Pickaxe |
| Fishing | Hook and fish | Hall of Callings | Four-point star |

- [ ] Test kettle, anvil and flask first on an inn, workshop and market post. Check from both directions at 10 and 25 m, in greyscale and at night. Adjust size before producing the remaining emblems.
- [ ] Reuse the board for stalls, trail junctions and village shops. Give directional boards separate arrows for each face. Avoid a point light per sign.

## 4. Implementation and release checks

1. Add stable plot IDs, service, frontage width, depth, facing, entrance and sign sockets to the places in `src/lands.ts`. Keep building purpose separate from the city’s racial style. Derive world positions by transforming local sockets.
2. Coordinate water, roads, level ground and bridge endpoints in `src/townplan.ts`. Use the same plot data for `src/town.ts`, `src/maps.ts`, `src/story.ts` and `src/trades.ts`. Replace circular building clearance estimates with footprint checks where dense rows need them.
3. Reuse the material batching in `src/townparts.ts`. Add elven parts and a shared sign builder. Extract the existing kettle sign from `src/tavern.ts`. Keep shared interiors separate from exterior selection. Batch fixed fittings, instance repeated trim and animate only nearby signs.
4. On development ports 5197/5198, walk gate → fountain → both markets → inn → cellar → docks. Verify conversations, trading, quest targets, stairs, exits, saved positions and map markers. Check bridges and doors with two players passing.
5. Compare path times, draw calls and frame times at the same camera positions before and after. Capture both city styles from bridge, street and doorway. Revisit any view where signs overlap, a roof blocks the player, or a destination disappears behind clutter.
