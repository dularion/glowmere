import { inLand } from './lands.ts';
import type { Quest } from './quests.ts';
import type { Folk, THINGS } from './story.ts';

/**
 * The Gathering: where the four good peoples meet (Antonia, 2026-12-29: "after a class questline all … (good ppl)
 * folk should meet there. We need dwarves and gnomes too", and on building dwarves: "do something simple so that u
 * can build the storyline"). It plays in Pirate Cove, the first town of the mainland, from level 18: an elf of the
 * Dawnglade, a farmer of Wheelbrook, a dwarf of Hammerdeep and a gnome of Brasswick have each come because the
 * Dimming has reached their home, and the player brings them to one table. Six quests `pact-*`; the last one hangs
 * their banners on the Landward Gate, behind which the next land will open.
 *
 * The dwarf and the gnome are something simple on purpose: the players' own figure with a human's look, set
 * shorter and broader (`girth` in src/villagers.ts). There is no dwarven or gnomish people to play, no land of
 * theirs and no new body. Every name here is a proposal Antonia has not confirmed, and the league the four found
 * is not named at all: the story only calls it a compact.
 *
 * src/story.ts spreads these lists into its own; the German is in src/de-gathering.ts, keyed by id. The places were
 * snapped to reachable ground by `bun _automatic_testing/gathering/spots.ts`.
 */

const at = (dx: number, dz: number): { zone: 'isle'; x: number; z: number } => ({ zone: 'isle', x: inLand('isle', dx, dz)[0], z: dz });
const spots = (list: [number, number][]): [number, number][] => list.map(([x, z]) => inLand('isle', x, z));

export const GATHER_FOLK: Folk[] = [
  { id: 'ottar', name: 'Ottar Kettlebrand', role: 'Forgewarden of Hammerdeep', plain: true, ...at(47, -50), greeting: 'You are tall. Everyone on this island is tall. Say what you want, and say it at a sensible height.', barks: ['A ship is a cellar that moves. I do not hold with it.', 'Nine days from Hammerdeep. I counted every one of them twice.'] },
  { id: 'nettie', name: 'Nettie Thimblewick', role: 'Gauge-reader of Brasswick', plain: true, ...at(8, -53), greeting: 'Stand still, please. Four heads and a hand tall, as I thought. I am Nettie. I measure things, and then they are true.', barks: ['Seventeen palms between here and the pier. Nobody had counted.', 'If it cannot be weighed, it has only not been weighed yet.'] },
  { id: 'faelan', name: 'Faelan Reedlight', role: 'Lamp-warden of the Dawnglade', ...at(-8, -60), greeting: 'You have the look of someone who has carried a lamp into a dark place. Good. We have need of that look.', barks: ['The lamps at home burn steady again. I count them every evening, even from here.', 'The sea is loud. It makes listening hard, and I came to listen.'] },
  { id: 'barleymow', name: 'Wat Barleymow', role: 'Speaker for Wheelbrook', plain: true, ...at(25, -47), greeting: 'Wat Barleymow, of Wheelbrook. They sent me because I am the one who comes home from market with the right change.', barks: ['Sand in the flour, sand in the boots. Nothing grows in sand but arguments.', 'Three weeks to harvest, and here I stand minding other people\'s banners.'] },
];

export const GATHER_THINGS: typeof THINGS = [
  // The dwarf's chests lie on the Jungle Path, where the Redtide stragglers sit: nobody is asked to fight for them, but nobody gets them without.
  { ware: 'pact-chest', shape: 'crate', work: 'Lifting the crate', spots: spots([[-20, 50], [-27, 57], [-17, 60]]) },
  // Eight glow in the jungle between the Chatter Grove and the Still Lagoon; the gnome wants six.
  { ware: 'pact-beetle', shape: 'mote', work: 'Catching the beetle', spots: spots([[-6, 20], [-18, 14], [-24, 28], [-10, 34], [-30, 40], [0, 40], [-16, 44], [-34, 20]]), needs: 'beetle-jar' },
  // The cliff over the mouth of the Drowned Stair.
  { ware: 'pact-reading', shape: 'spot', work: 'Holding up the jar', spots: spots([[-97, 42]]), needs: 'beetle-jar' },
  // Four poles across the Neck right before the Landward Gate, from the left as one faces the mainland. Each banner
  // looks back at the island and stays where it was hung.
  { ware: 'pact-banner', shape: 'pennon', work: 'Hanging the banner', inOrder: true, stays: true, turn: -2.06, spots: spots([[131.2, 66], [130.1, 67.1], [128.7, 69.1], [127.9, 71.4]]), needs: 'four-banners' },
];

export const GATHER_STORY: Quest[] = [
  {
    id: 'pact-strangers', title: 'Four Flags and No Manners', giver: 'ondra', turnIn: 'ottar', after: 'isle-landing', level: 18, xp: 320,
    offer: "Four parties came ashore this week, and not one of them is running from anything. I find that suspicious. One from the elves' glade, one from the farms behind Amberford, and two out of the mountains in the south: a dwarf from Hammerdeep and a gnome from Brasswick. I had to rule a new page for those.\n\nThey all ask for the same thing. Someone who has stood in front of the dark that drinks lamps, and did not run. They ask it at my best table, loudly, each in a different direction. Go and be asked. Start with the dwarf. He is by the Shipwright's Shed, being disappointed in a boat.",
    waiting: "Ottar Kettlebrand, the dwarf from Hammerdeep, stands by the Shipwright's Shed on the east side of the harbour.",
    check: 'So you are what the Harbourmaster sends. Hm. Taller than I asked for.',
    thanks: "Ottar Kettlebrand, Forgewarden of Hammerdeep. Nine days in a wooden bucket to stand here, so listen properly.\n\nAt home the great forges burn cold. Not out. Cold. The coal glows and gives nothing, and the iron comes off the anvil grey as porridge. Our lorekeepers say the elves had the same sickness in their lamps, and that somebody mended it. I came to shake that somebody by the hand and ask how it was done.",
  },
  {
    id: 'pact-chests', title: 'Coal that Gives Nothing', giver: 'ottar', turnIn: 'ottar', after: 'pact-strangers', xp: 760, goal: { ware: 'pact-chest', count: 3, label: 'coal chests recovered' },
    offer: "I brought proof. Three chests of heartcoal from the deep seams, so that anyone who doubted could watch it burn cold. My porters carried them up the jungle path to find the island's shrine keeper. They met men in red scarves, and came back without the chests and without their boots.\n\nThe chests lie on that path still, south of the town, where the red scarves sit. They cannot burn the coal. Nobody can, that is the whole trouble. But it is mine, and I will not have it sat on.",
    waiting: "Ottar's three chests of heartcoal lie on the Jungle Path south of the town, among the Redtide cutthroats. Bring them back to him by the Shipwright's Shed.",
    check: 'Three? Count them out. Dwarves count aloud. It keeps everybody honest.',
    thanks: "Three. And still sealed, which is more than I can say for my porters.\n\nNow watch. One coal, one spark. There. You see it glow? Hold your hand over it. Nothing. A winter morning has more warmth in it. That is what sits in every forge in Hammerdeep.\n\nThe gnome says she can put a number on it. She says that about everything, and the vexing part is that she can. Nettie Thimblewick, by the Net Store. Mind where you step. She is easily overlooked.",
  },
  {
    id: 'pact-beetles', title: 'The Smallest Instrument on the Island', giver: 'nettie', turnIn: 'nettie', after: 'pact-chests', level: 19, xp: 700, goal: { ware: 'pact-beetle', count: 6, label: 'lantern beetles caught' }, carries: 'beetle-jar',
    offer: "Oh good, you are the tall one with the hands. I need hands. Mine are accurate, but there are only two of them and they are very near the ground.\n\nIn Brasswick every lamp has lost a fifth of its light since spring. I measured it. Nobody thanked me. My gauge went overboard in the first swell, so we do it the old way: lantern beetles. A beetle glows exactly as bright as the air lets it. Six of them in this jar, and I have an instrument again. They sit in the jungle between the Chatter Grove and the lagoon. Do not shake the jar. They sulk.",
    waiting: "Catch six lantern beetles in Nettie's jar. They glow in the jungle between the Chatter Grove and the Still Lagoon, south of the town. Then bring the jar back to Nettie by the Net Store.",
    check: 'Hold it level, please. Level. Thank you. One, two, three.',
    thanks: "Six, all glowing, none sulking. You have a gift for this. I shall note it down.\n\nHere by the harbour they shine at full strength. That is my nought mark. Now I need the other end of the scale: a place where the light is being taken.",
  },
  {
    id: 'pact-reading', title: 'A Number for the Dark', giver: 'nettie', turnIn: 'faelan', after: 'pact-beetles', xp: 640, goal: { ware: 'pact-reading', count: 1, label: 'reading taken' }, carries: 'beetle-jar',
    offer: "The pearl diver will not go near the west cliff. When I asked her why, she looked at the water instead of at me. That is where I want my reading.\n\nCarry the jar to the cliff over the cave they call the Drowned Stair and hold it up. Count to twenty. Watch the beetles and remember exactly what they do. Then do not come to me. Go to the elf, Faelan Reedlight, behind the Harbourmaster's House. Elves have seen this before. I want to know whether your beetles and their memory agree.",
    waiting: "Carry the jar of lantern beetles to the cliff above the mouth of the Drowned Stair, on the west shore past the Still Lagoon, and hold it up there. Then tell Faelan Reedlight, the elf behind the Harbourmaster's House, what the beetles did.",
    check: 'You carry a jar of dark beetles and a troubled face. Tell me slowly.',
    thanks: "They went out one by one, from the bottom of the jar upward. Yes. That is how our lamps went, in the Dawnglade. Not blown out. Drunk.\n\nAt home it sat under a barrow, and we called it the Dimming. Here it sits under the tide. In Hammerdeep it sits under the forges, and in Brasswick behind the lamp glass. One thirst with many mouths.\n\nWe held it back in the glade because we held together. So that is what must happen here, on a larger scale, among people who cannot agree on the height of a table.",
  },
  {
    id: 'pact-banners', title: 'Four Banners on One Gate', giver: 'faelan', turnIn: 'barleymow', after: 'pact-reading', level: 20, xp: 760, goal: { ware: 'pact-banner', count: 4, label: 'banners hung' }, carries: 'four-banners',
    offer: "There is a gate on the sand bar at the south-east shore, where the island all but touches the mainland. The Landward Gate. Beyond it lies a whole continent, and whatever drinks the light there, we shall have to walk in and meet it.\n\nNobody walks through alone. Each of us brought a banner, though none of us admitted why. Hang them on the gate side by side: the glade's, the farms', the forge's, the workshop's. Then find Wat Barleymow, who speaks for Wheelbrook. He minds our stores by the tavern, and he will want to hear that it is done before he believes it.",
    waiting: 'Carry the four banners across the island to the Landward Gate, on the sand bar at the south-east shore beyond Gallows Rock. Hang them on the gate one after the other, from the left as you face the mainland. Then tell Wat Barleymow by the Barnacle and Bell.',
    check: 'Rope burns and a pleased look. The banners?',
    thanks: "All four on one gate, and nobody's hangs higher than anybody else's? Then that is the first thing this company has agreed on since it landed.\n\nI do not know much about lamps or forges. I know that when the hail comes, every farm on the brook brings in every other farm's corn, and nobody asks whose it was until it is dry. Seems to me this is hail.",
  },
  {
    id: 'pact-sworn', title: 'One Line in the Book', giver: 'barleymow', turnIn: 'ondra', after: 'pact-banners', level: 20, xp: 1200, coins: 200, gift: 'compact-signet',
    offer: "Here is the trouble with four peoples. The elf wants it sung, the dwarf wants it cut in stone, the gnome wants three copies with the sums checked, and I can sign my name if nobody hurries me.\n\nBut there is one book on this island that everybody believes, pirates included. Go to the Harbourmaster and ask her to write it down. Four peoples, one line: that they stand together against the Dimming, and that the Landward Gate opens for all of them or for none. If it is in her book, it happened.",
    waiting: 'Ask Harbourmaster Ondra Vane, at the head of the pier, to enter the compact of the four peoples in the harbour book.',
    check: 'Four banners on my gate. I saw. I see everything that is hung on this island.',
    thanks: "\"Four peoples, standing together.\" No cargo, no debts, no port of origin. It is the worst entry I have ever written, and I shall write it in my best hand.\n\nThere. Witnessed. You know what that makes you? The only name that stands on both pages: the one who was asked for, and the one who went.\n\nTake this. The dwarf cast it, the gnome weighed it, the elf sang something over it and the farmer paid for it. Four makers, one ring. The gate stays shut until they are ready to go through it. When they are, they will not go without you.",
  },
];
