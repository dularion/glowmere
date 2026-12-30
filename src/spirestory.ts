import { inLand } from './lands.ts';
import type { Quest } from './quests.ts';
import type { Folk, Shape } from './story.ts';
import { GREAT_BOWL, onStair } from './spireplan.ts';

/**
 * The Lantern Spire's keeper, its lanterns and its three quests: the end of Hearthmoor's story, and the first of
 * the Great Lanterns (Antonia, 2026-12-30: a goal for a character to crave, each character's own, "verbunden ...
 * mit einem epischen turm mit wendeltreppe"). The sergeant at the Drovers' Road's east gate sends the player to
 * the keeper; the player carries a flame up the stair, lantern by lantern in their order, and lights the Great
 * Lantern at the top. It then burns for that character (src/spire.ts), and the character carries a waylight at
 * the belt from then on, brighter for every Great Lantern they have woken (`GREAT_LANTERNS`). The German is in
 * src/de-spire.ts. All names are proposals.
 */

/** The quests that each wake a Great Lantern: how many of them a character has done is how bright its waylight is. */
export const GREAT_LANTERNS = ['spire-lantern'];

const at = (dx: number, dz: number): { zone: 'spire'; x: number; z: number } => ({ zone: 'spire', x: inLand('spire', dx, dz)[0], z: dz });
const spots = (list: [number, number][]): [number, number][] => list.map(([x, z]) => inLand('spire', x, z));
const TURN = 2 * Math.PI;

export const SPIRE_FOLK: Folk[] = [
  { id: 'longwatch', name: 'Hesta Longwatch', role: 'Keeper of the Spire', ...at(28, 22.5), greeting: 'Forty years I have kept a lantern nobody remembers how to light. Mind the stair. It is longer than it looks.', barks: ['Four turns of stair and a bit. I have counted the bit.', 'On a clear night it could be seen from the sea. So my mother said.'] },
];

export const SPIRE_THINGS: { ware: string; shape: Shape; work: string; spots: [number, number][]; inOrder?: boolean; stays?: boolean }[] = [
  // One small lantern on each turn of the stair, by the wall of the turn above, lit from the lowest up.
  { ware: 'spire-lamp', shape: 'lantern', work: 'Lighting the lantern', spots: spots([0.85, 1.85, 2.85, 3.85].map((turns) => onStair(turns * TURN, 0.16))), inOrder: true, stays: true },
  { ware: 'great-lantern', shape: 'firebowl', work: 'Lighting the Great Lantern', spots: spots([GREAT_BOWL]), stays: true },
];

export const SPIRE_STORY: Quest[] = [
  {
    id: 'spire-call', title: 'A Tower Without a Light', giver: 'garrow', turnIn: 'longwatch', after: 'drove-report', xp: 180,
    offer: "Before you go in to the city: look north, past the heath. That needle on the skyline is the Lantern Spire. In my grandmother's day its lantern burned every night, and no wolf came down as far as the road.\n\nIt went dark the year the fields first went grey, and nobody has got it burning since. Its keeper sends me the same message every spring: send somebody with steady hands. I have four spears and none to spare. You have steady hands. The way up starts at the gate north of the Drovers' Stones.",
    waiting: "The gate to the Lantern Spire stands just north of the Drovers' Stones, at the end of the way north from Pennycross. Hesta Longwatch keeps the spire and waits at its foot.",
    check: 'Garrow sent you? Then she has finally run out of excuses.',
    thanks: "Steady hands, she says. We shall see.\n\nLook up. Four turns of stair and a bit, and at the top a lantern as tall as two people. My mother lit it, and her mother before her. I have polished it for forty years and never once seen it burn. The grey got into the wick, you see. It will not take a flame from me any more. It might from you.",
  },
  {
    id: 'spire-stair', title: 'Four Flames on the Stair', giver: 'longwatch', turnIn: 'longwatch', after: 'spire-call', xp: 320, coins: 30,
    offer: "A flame has to be carried up, and it has to be carried in order. That is the old way, and I did not make it up.\n\nFour small lanterns hang on the stair, one on each turn. Light the lowest first, then the next, and so on up. Each takes its flame from the one below. Skip one and the next will not catch. Here is a taper. Do not run. Well, you may run. I would.",
    waiting: 'Four small lanterns hang by the inner wall of the stair, one on each turn. Light them in order, the lowest first, then come back down to Hesta Longwatch at the foot of the spire.',
    check: 'I counted from down here. One, two, three, four?',
    thanks: "Four. I watched every one of them catch, and I am not ashamed to say I sat down.\n\nThat is further than the flame has come in my lifetime. The stair is lit. Now there is only the one left, and it is the one that matters.",
    goal: { ware: 'spire-lamp', count: 4, label: 'Stair lanterns lit in order' },
  },
  {
    id: 'spire-lantern', title: 'The Great Lantern', giver: 'longwatch', turnIn: 'longwatch', after: 'spire-stair', xp: 600, coins: 60,
    offer: "Now the Great Lantern of Hearthmoor. Up the whole stair, to the very top, under the roof. There is a bowl at its foot where the flame goes in.\n\nI will not come with you. Forty years I have wanted to see it lit, and I find I want to see it from down here, the way everybody else will. Go on. Carry the flame up from the fourth lantern and put it to the bowl.",
    waiting: 'Climb the stair of the Lantern Spire to the very top. Under the roof stands the Great Lantern, with a fire bowl at its foot. Light it, then come back down to Hesta Longwatch.',
    check: 'Do not tell me. I can see it from here.',
    thanks: "Look at that. Look at it.\n\nThey will see it in Pennycross tonight, and on the wall at Stagwall, and they will not know whom to thank. I know. Take this. Every keeper carried one, lit from the great flame: a waylight. It does not go out while the lantern burns. There are other great lanterns in other lands, all of them dark. If you ever wake another, your waylight will know it.",
    goal: { ware: 'great-lantern', count: 1, label: 'Great Lantern lit' },
  },
];
