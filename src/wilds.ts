import { SIGHTS } from './isle.ts';
import { keepClear } from './isleplan.ts';
import { WILDS, WILDS_PACK } from './lands.ts';
import type { Quest } from './quests.ts';

/**
 * The Howling Wilds: the jungle dungeon inland of Pirate Cove (Antonia, 2026-12-30, passing on a young player's idea:
 * "Da sollen ganz viele Affen als Gegner sein, und da soll es einen Endboss geben. Das ist dann ein riesiger
 * Gorilla ... Dieser Ort, dieser Dungeon, soll aussehen wie ein Dschungel. Füge noch andere Dschungeltiere und
 * Dschungelgegner hinzu ... Es sollen auch Schlangen und ein paar Skorpione geben. Gerne die Skorpione möglichst
 * groß ... der Skorpion greift dann mit seinem Schwanz von hinten an"). It stands beside the Wreckers' Hold, which
 * was built the same day and stays.
 *
 * Its story: the palm monkeys of the Chatter Grove no longer come to the shrine. Something has come down from
 * the high ground into the deep jungle, a gorilla taller than the shrine, and where it sits nothing sleeps: that
 * is the howling. Six quests `wilds-*` from level 20, after the audience with the old grey monkey (`isle-king`):
 * the hermit's word to the mapmaker, then one quest for all the beasts of the Wilds and one for each of the four
 * who keep it, all running side by side. The last hands over a chest piece of epic quality for the player's
 * calling; the Thunderback's nest holds the rest.
 *
 * It is a dungeon like the Hold (`dungeon` in `LANDS`): nothing that falls there comes back while anybody is
 * inside. The land is zone `wilds` (`WILDS` in src/lands.ts, raised by src/jungle.ts). Every name here is a
 * proposal. src/story.ts spreads these lists into its own; the German is in src/de-wilds.ts, keyed by id.
 */

// The gate into the Wilds in the island's jungle, and the few steps before it: no palm and no tree stands there.
keepClear([[SIGHTS.wilds.x, SIGHTS.wilds.z], [SIGHTS.wilds.x + 3, SIGHTS.wilds.z], [SIGHTS.wilds.x + 6, SIGHTS.wilds.z], [SIGHTS.wilds.x - 3, SIGHTS.wilds.z + 2.6], [SIGHTS.wilds.x - 3, SIGHTS.wilds.z - 2.6]]);

/** What the quest that wants the Wilds cleared says before it is taken, and on its page. */
export const WILDS_RULE =
  'The Howling Wilds are a dungeon. Whatever falls there stays down for as long as anybody is inside, so every fight you win stays won. They only fill again once they have stood empty for three minutes. They are meant for a party: do not go alone.';

/** The Thunderback's nest, beside his ledge of rock in the last hollow: each character opens it once. */
export const WILDS_CHESTS: { id: string; x: number; z: number; coins: number; item: string }[] = [
  { id: 'chest-wilds-nest', x: WILDS.inRoom('thunder-hollow', 6.4, -13.6)[0], z: WILDS.inRoom('thunder-hollow', 6.4, -13.6)[1], coins: 450, item: 'vinewoven-pack' },
];

export const WILDS_STORY: Quest[] = [
  {
    id: 'wilds-howl', title: 'What the Monkeys Say', giver: 'juna', turnIn: 'liss', after: 'isle-king', level: 20, xp: 450,
    offer: 'Come closer. Closer. Ah, it is you. Good. Listen. No, not to me. To them.\n\nYou hear nothing? Exactly. The palm monkeys have not come to the shrine in four days. They always come: for the fruit, and to tell me the weather. Last night one came, an old mother, alone. She sat where you are standing, and she shook.\n\nShe says the deep jungle howls at night. She says the howlers have a new master, a great one with a silver back, and that he has made everything in there angry. I cannot see a path any more, let alone find one. Liss Farwater has the only chart with the old trail on it. Tell her the hermit asks.',
    waiting: 'Go to Liss Farwater, the mapmaker, at her table by the Shipwright\'s shed in the harbour, and ask her for the old trail into the deep jungle.',
    check: 'Mind the ink. You have come from the hermit, I can smell the incense. What does she want with my charts?',
    thanks: 'The deep jungle. Of course. The one part of this island I have drawn as a green smear with the words "here be teeth".\n\nThere is an old trail. It leaves the jungle path west of the Chatter Grove, under two great trunks that lean together like a gate. My mother drew it. She also wrote a note beside it: "do not".\n\nI have wanted to chart what lies behind that gate for eleven years. A mapmaker cannot chart a place she cannot walk, and nobody can walk a place that is full of things that bite. So. If the hermit wants it quiet in there, she and I want the same thing for once.',
  },
  {
    id: 'wilds-clear', title: 'Here Be Teeth', giver: 'liss', turnIn: 'liss', after: 'wilds-howl', xp: 2200, coins: 350, goal: { ware: 'howler', count: WILDS_PACK, label: 'beasts of the Wilds brought down' }, warning: WILDS_RULE,
    offer: 'I will say this once and I will say it exactly.\n\nBehind the gate of leaning trunks lie the Howling Wilds. By the sound of it at night I count more than forty animals in there: howler monkeys everywhere, vipers in the wet places, scorpions the size of a rowing boat on the dry ground, and big cats in the shade. I do not count the four large ones. Others on this island want a word with you about those.\n\nI want the forty-four. Every one, so that I can walk every clearing with a pen and come out again. A chart with a hole in it is not a chart.',
    waiting: 'Clear the Howling Wilds: bring down every one of their forty-four beasts. The gate of leaning trunks stands in the jungle south of the town, a few steps west of the jungle path. Then come back to Liss Farwater at her table by the Shipwright\'s shed.',
    check: 'You are dripping on my floor. Is that sap or blood? Never mind. How many are left?',
    thanks: 'None. Then I am going in tomorrow with three pens and a great deal of paper.\n\nSeventeen clearings, you say. My mother guessed nine. I am going to enjoy correcting her. I shall name one after you, a small one. Do not thank me, it is only accurate.\n\nYour fee. I measured it twice.',
  },
  {
    id: 'wilds-okk', title: 'The Word the Parrots Learned', giver: 'maro', turnIn: 'maro', after: 'wilds-howl', xp: 1400, coins: 140, goal: { ware: 'okk', count: 1, label: 'Okk the Howler brought down' },
    offer: 'Eh? No, the other ear. There. Now listen to Pepper. Go on, Pepper. Say it.\n\nYou hear that? That is not a word. That is a howl, and she has it from the jungle. All forty of my birds have it now. They do it all night. I am deaf in one ear and I still cannot sleep.\n\nIt is the big white one. Okk, the old hunters called him. He sits under a hollow tree in there and beats it like a drum, and every howler on the island answers. Stop the drum. I will teach the birds something else. A hymn, maybe. Or just quiet.',
    waiting: 'Bring down Okk the Howler, the great white monkey under the drum tree in the Howling Wilds, south of the town. He is strong, and the troop comes when he calls. Then come back to Old Maro by the Chandlery.',
    check: 'Eh? Speak up. No, wait. Hush, all of you. Listen. Is it quiet in there?',
    thanks: 'Quiet. Hear that, Pepper? No, you would not, you are still doing it.\n\nIt will take me a month to teach them out of it. The last thing they learned was the Harbourmaster\'s opinion of a certain captain, and that took a whole season to stop.\n\nHere. This is for your trouble. And if a parrot ever howls at you in this harbour, it never had that from me.',
  },
  {
    id: 'wilds-coil', title: 'A Track as Wide as a Boat', giver: 'nem', turnIn: 'nem', after: 'wilds-howl', xp: 1400, coins: 140, goal: { ware: 'coilmother', count: 1, label: 'the Great Coil brought down' },
    offer: 'Softly. She drinks where the lagoon runs into the trees, and water carries talk a long way.\n\nI found her track in the mud at first light. One line, as wide as my boat, with no feet beside it. Old Hask\'s goat was tied there. The goat is gone. So is the rope. So is the post.\n\nThe old divers had a name for her: the Great Coil. They said she sleeps in a ring of standing stones in the deep jungle and wakes when the rains fail. I tie a knot for every dive I come back from. I would like to go on tying. End her, and do it in her own bed, not near my water.',
    waiting: 'Bring down Sissara, the Great Coil, in her pit of standing stones in the Howling Wilds, south of the town. Then come back to Nem Deepwell by the lagoon.',
    check: 'You walk like someone who has stopped listening for something. Is it done?',
    thanks: 'Then the water at the lagoon\'s head is only water again.\n\nI went to look at the mud this morning. The track is still there. It will be there until the next rain. I shall leave it. People should see how wide it was, or they will never believe Hask about the post.\n\nTake this. And one knot on my cord is yours: I tied it when you went in. I am glad I do not have to cut it out.',
  },
  {
    id: 'wilds-needle', title: 'Three Names on the Slate', giver: 'grizel', turnIn: 'grizel', after: 'wilds-howl', xp: 1400, coins: 140, goal: { ware: 'needletail', count: 1, label: 'Old Needletail brought down' },
    offer: 'Sit down, sweet one, and look at my slate. Three names at the bottom. Dob, Wicker and Long Sal. Do you know why they have not paid? Because they cannot stand up.\n\nThey went into the deep jungle on a dare. For a scorpion\'s sting, of all things: some fool told them it sells for gold in Amberford. They found the scorpion. Old Needletail. He is as big as my bar, and his tail goes over his head and comes down on you from above. All three were carried out.\n\nThey will mend, I am feeding them. But the next fool will go, and the one after. Bring that beast down before I run out of beds. And eat something first!',
    waiting: 'Bring down Old Needletail, the great scorpion on his nest of pale stones in the Howling Wilds, south of the town. Mind his tail: it strikes over his head. Then come back to Grizel at the Barnacle and Bell.',
    check: 'There you are! Sit. You are not limping. Good. Does that mean what I hope it means?',
    thanks: 'Down! Oh, you lovely thing. Dob! Wicker! Sal! Do you hear? It is dead, and none of you did it.\n\nI am wiping their three scores off the slate. Not because I am soft. Because I shall put them on the slate of whoever told them about the gold, when I find him.\n\nThis is yours. And there is stew. No, do not argue. Nobody fights a thing like that and leaves my house hungry.',
  },
  {
    id: 'wilds-king', title: 'The One with the Silver Back', giver: 'juna', turnIn: 'juna', after: 'wilds-howl', xp: 2600, coins: 200, goal: { ware: 'thunderback', count: 1, label: 'the Thunderback brought down' }, gift: ['canopy-robe', 'thunderback-harness', 'wildheart-vestment', 'prowler-hide', 'prowler-hide'],
    offer: 'The old mother came again last night. She brought her young one and left it with me. Do you understand what that means? A monkey does not give her child to a blind woman unless home is worse.\n\nShe showed me his name. She beat her chest, slowly, like this. Thunder. He came down from the high ground when the rains failed. He is taller than my shrine. Where he sits, nothing sleeps, and what does not sleep goes mad. That is the howling.\n\nI do not ask you to hate him. He is only too big for this island. But he must go, or the grove empties and the shrine with it. He sits at the far end, in a hollow, before a ledge of rock. Do not go alone.',
    waiting: 'Bring down Mogrul, the Thunderback, the giant gorilla in the last hollow of the Howling Wilds, south of the town. He is the strongest beast on the island: go with a party. Then come back to Juna Shellback at the Shell Shrine.',
    check: 'Come closer. You smell of crushed leaves and of something very large. Is the jungle quiet?',
    thanks: 'Quiet. Yes. I heard it stop, a little before you came. Then I heard the grove start again: the small ones, quarrelling over fruit. I have never been so glad of a quarrel.\n\nThe old mother fetched her young one at dusk. She left something on the step. The monkeys keep what they find in there, from all the people who went in and did not come out. This was the best of it. I think it is meant for you.\n\nTake it. And come and sit here some evening. They will tell you the weather too, now.',
  },
];
