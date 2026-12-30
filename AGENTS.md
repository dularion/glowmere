# Glimmerholt 3D art direction

- Use the articulated Barrow skeletons in src/undead.ts as the quality reference. Keep the faceted fantasy style. Build distinctive silhouettes and detailed anatomy with real geometry, including details visible from the side and back.
- Check readability at gameplay distance and in the area's actual lighting. Keep faces, weapons, and entrances recognizable in the dark. Use emissive accents sparingly to guide the eye.
- Give creatures movable parts suited to their anatomy. Show weight and follow-through in idle, movement, attacks, and hit reactions. Check ground contact and joint connections.
- Batch fixed details by material or moving part. Keep pose updates cheap for groups. Preserve combat stats, variant identities, and gameplay scale unless the task calls for changes.
- For scenery, align visible openings, collision, and travel triggers. Check both arrival and departure.
- Run bun run typecheck and inspect representative rendered views. Use development ports 5197/5198 for testing. Keep test characters out of the stable playtest world on 5199/5200.

## Hair and beards

- Build each hairstyle as a single mesh and each beard as a single mesh (Antonia, 2026-12-29). Sculpt the silhouette, hair flow and braided crossings into continuous surfaces. Use texture for fine strands. Avoid individual spikes, loose tubes and tufts stuck onto a cap.
- Distinct forms such as buns and jewellery may have their own geometry. Fit clasps and bands to the hair they hold and move them with it. Check the front, profile and back at rest and in motion on both builds.

## Animal design

Use the Glade Deer, Willow Stag and Dusk Sabercat as the visual standard for wildlife. Keep stylized, faceted silhouettes with natural proportions and recognizable species anatomy. Shape the chest, shoulder blades, haunches, neck and muzzle with tapered rings over a jointed skeleton (src/loft.ts). Add expressive eyes with catchlights, ear interiors, contrasting underfur, species-specific coat markings, and shaped paws or hooves. Check front, side and rear views at play distance.

Use a continuous skinned mesh where practical. Animate weight transfer, joint flexion, planted feet, breathing, attention, ear and tail movement, and distinct attacks and recoil. Keep distinctive variants and gameplay stats. Verify ground contact through a full stride and render the result before finishing.

Every creature can walk (Antonia, 2026-12-28). A calm creature strolls at about one metre a second and a hunting or fleeing one goes five to seven times as fast, and its legs have to show both. `Pose.speed` (`src/beasts.ts`) tells a shape how fast it is going over the ground. Give it a walk for the stroll: short steps, one leg after the other, most feet on the ground. Give it a faster gait for the chase. Take as many strides as the speed needs and no more, so that a planted foot stays where it was put while the body passes over it; never show a slow stroll with a fast trot, and never let a creature glide or bounce along without its legs carrying it. Four-legged kinds get all of this from `Gait` in `src/gait.ts` (the deer, the wolf and the sabercat use it); a shape that walks by itself sets `strides`, so the fight loop does not bob it up and down as well. For what has no legs (a slime, a wisp, a bird in the air) the same holds for whatever carries it: its rhythm follows its speed. Check a walk on the test page with one stride laid out in rows, at stroll speed and at running speed (`_automatic_testing/beast.html?kind=stag&stride=8&gap=0.095&speed=1.1`), read the lowest point of every row, and then watch it in `_automatic_testing/animations.html`.

Every animal comes with an attack sound of its own (Antonia, 2026-12-28). A creature is not finished until its attack is heard: a caw with the peck, a snarl with the bite, a squeal with the charge. It has to fit the species and its size, and it plays at the moment the attack lands or goes wide, for everyone near enough to hear it. A kind names its sound as `voice` in `BEASTS` (`src/beasts.ts`), and `cue` in `src/audio.ts` plays it; a kind without one still gets the shared growl, which is a gap to close and not a choice. When you build or rework an animal, add its sound in the same change, and say in your report whether you heard it.

## 3D world design

- Start from the player's approach, spawn point and camera height. Frame a recognizable landmark at each destination. Reserve sightlines and group-sized paths before placing furniture or clutter.
- Give each area an activity. Cluster props and people around that activity, turn speakers toward listeners, and vary spacing, wear and occupancy. Leave deliberate stretches of quiet floor and wall between clusters.
- Build terrain at more than one scale. Continue a cliff into the surrounding ridge and recess openings into the face. Increase the footprint first when a landmark needs more presence.
- Use one coordinate system for visible geometry, ground height, collision, navigation, map, NPCs and travel. Apply scale once at the boundary. Test routes from both sides of each transition and with the camera against walls.
- Decide which visible fixture lights each cluster. Use that same position for surface shading and cast shadows, including the height of raised floors. A tabletop shields the floor from its candle. Add soft contact shadows where feet meet a surface.
- Let the strongest light mark the main destination. Keep skylight cool, use warmer pools around active areas, and test that faces and paths stay readable between them. Switch off a prop's light when removing its visible source.
- Batch fixed geometry. For repeated animated details such as flames, share geometry and a clock, then vary phase and shape per instance. Update only the active zone. Check frame cost in the assembled scene and note the test hardware.

## Shapes: nothing perfectly regular as the norm

- Avoid complete symmetry. A town, a lake, an island, a square or a building that is a perfect circle, or the mirror image of its other half, reads as drawn with a compass. Give outlines an uneven run, set things off-centre, let the two banks of a river or the two sides of a street differ in what stands there and how far apart.
- A fully round or fully symmetrical thing may exist where it means something (a fountain's basin, a stone ring, a pavilion). It is the exception that stands out, never what a land is laid out by.
- This holds for the plan seen from above as much as for the view from the ground: check the map as well as the street.

## Ground, ways and bridges

Antonia approved these in Amberford on 2026-12-28. Apply them to every town and land.

- Pave an elven town with stones as they were found, each fitted to its neighbours, and a town of men with cut stones in courses: `cobbleTexture('natural' | 'coursed')` and `cobbleRelief` in src/textures.ts. Use them for everything that is walked on like a way.
- Never end paving on a cut edge. Lay it wider than the way and fade it with `vergeOver` in src/shade.ts, so the edge wanders, the stones thin out one by one over trodden earth and the ground shows in the joints.
- Build each bridge like the houses of its town: the same stone, metal, arch shape and lamps. An elven town has pale stone bridges with pointed openings framed in metal, a kerb with slender balusters under a metal rail and posts that carry crystals (`bridge(deck, looks, true)` in src/townparts.ts), also where a town of men would lay planks. Landing stages stay wood.
- Draw nothing in a ruled line. No way, bank, border or edge between two kinds of ground runs ruler-straight or stops in a hard cut: let it wander a little and give it a band where one ground turns into the other.

## Maps are painted

- Every map has two layers (Antonia, 2026-12-29). Its ground is a concept drawn by code from the plan, or in its place a painting made from that concept; the concept is the fallback whenever there is no painting or the plan has changed. Names, levels, borders, cities, ships and the player are written over either by the game, so a painting never carries lettering. This holds for lands (`PAINTED` in src/maps.ts) and for the world's sheet, the continents' and the regions' (`PAINTED_SHEETS` in src/worldmap.ts; how to in CLAUDE.md).
- In a concept, do not draw a line round a land or a ring round a place: let its ground thin out into what lies round it.
- Every land's map is a painting in the old ink-and-wash style on parchment (public/maps/<zone>.webp), made by image generation from the land's exact plan. The drawn map is only the stand-in until the painting exists. How it is made is in CLAUDE.md under "Painted maps".
- Paint a land's map only once its plan is relatively final: its water, ways and buildings no longer move. Each painting costs a generation, and a painting of a plan that has since changed shows a land that is not there.
- A painting is tied to the plan it was painted from (`PAINTED` in src/maps.ts holds the plan's mark, `planMark` in src/lands.ts). Change the plan and the game falls back to the drawn map by itself; do not switch it by hand. When the plan has settled again, paint it again and enter the new mark.

## Sounds from Pixabay

Antonia, 2026-12-30: "put in agents md that we can use pixabay like this more often". Recorded sound effects may be taken from Pixabay (https://pixabay.com/sound-effects/): the druid bear's growl and the druid's howl came from there. When a creature, a skill or a place needs a sound and a recording would be better than one made in the browser, look there first. This is for sound effects only: the music stays Glowmere's own.

- Search with the fetch tool or in the browser: `https://pixabay.com/sound-effects/search/<words>/` lists title, author and length. A plain scripted request to pixabay.com is turned away by its bot check (403); leave that alone and use the fetch tool or the real browser, one sound at a time, never in bulk.
- To get a file: open the sound's own page in the browser, press its play button, and read the address the page then loads (an `audio/mpeg` response from `cdn.pixabay.com/audio/…mp3`, also the `src` of the page's `audio` element). Save that one file into the scratchpad, not into the project. No login is needed.
- Nobody but Antonia can hear. Choose by title, author and length, measure with `ffmpeg` (`silencedetect`, `volumedetect`), and when she is at the computer play the candidate to her with `afplay <file>` before it goes in. Say in the report whether she has heard it.
- Trim before it goes in (`ffmpeg`: cut the silence at the start, end with a short fade): an attack sound is about a second, a call a few seconds. Store it as `public/audio/<name>.mp3` and play it through `clip` in `src/audio.ts`; a slightly different rate each time keeps it from sounding the same twice, and a slower rate makes a bigger animal of the same recording.
- Each sound's page says "Free for use under the Pixabay Content License". Read that line on the page of the sound you take, and enter every sound in `docs/sound-sources.md` with its file in the game, title, author and page address.
