import { SIGHTS } from './isle.ts';
import { keepClear } from './isleplan.ts';
import { HOLD, HOLD_CREW } from './lands.ts';
import type { Quest } from './quests.ts';

/**
 * The Wreckers' Hold: a cave of Pirate Cove with four strong keepers. It was built as the dungeon she asked for
 * (Antonia, 2026-12-30: "build a new dungeon in the pirate area ... you go in there, nothing respawns, and you have
 * to clear the entire dungeon. There's multiple people you have to kill along the way ... And then there's a pretty
 * big reward at the end"), and is an ordinary cave since the same day, when the jungle became the dungeon
 * ("this shouldn't be a dungeon anymore. It's one in Pirate Cove. I want only the other one to be a dungeon").
 *
 * Its story: the Light burns again, and still ships go onto the reef, because somebody hangs a second light on
 * the crag. Wreckers: they board nothing, they let the reef break a ship and carry off what floats in. Their den
 * lies under the crag (zone `hold`, `HOLD` in src/lands.ts). Six quests `hold-*` from level 21, after Ansel Wick's
 * lamps are lit again (`isle-oil`): his word to the Harbourmaster, then one quest for the Hold's whole crew and
 * one for each of the four who keep it, all running side by side so that one visit can do them all. The last one
 * hands over the big reward: a weapon of epic quality for the player's calling. The Wreck-King's hoard stands
 * behind his chair.
 *
 * What falls here comes back as in any cave (ten minutes for a keeper), and a keeper's piece is a lucky find, one
 * time in four (`PRIZE_ODDS` in src/combat.ts). Every name here is a proposal Antonia has not confirmed. src/story.ts
 * spreads these lists into its own; the German is in src/de-wreckers.ts, keyed by id.
 */

// The mouth of the Hold at the crag's foot, and the few steps before it: no palm and no jungle tree stands there.
keepClear([[SIGHTS.hold.x, SIGHTS.hold.z], [SIGHTS.hold.x - 3, SIGHTS.hold.z], [SIGHTS.hold.x - 6, SIGHTS.hold.z], [SIGHTS.hold.x + 3, SIGHTS.hold.z]]);

/** What the quest that wants the Hold cleared says before it is taken, and on its page. */
export const HOLD_RULE = "The Wreckers' Hold is no place to go alone: its crew is many and its four keepers are strong. Go with a party.";

/** The Wreck-King's hoard, behind his chair in the last hall: each character opens it once. */
export const HOLD_CHESTS: { id: string; x: number; z: number; coins: number; item: string }[] = [
  // A little to the side: straight behind the chair the cave has grown a cluster of crystals.
  { id: 'chest-hold-hoard', x: HOLD.inRoom('wreck-throne', -3.2, -11.5)[0], z: HOLD.inRoom('wreck-throne', -3.2, -11.5)[1], coins: 500, item: 'salvage-sack' },
];

export const HOLD_STORY: Quest[] = [
  {
    id: 'hold-lights', title: 'A Light Where No Light Is', giver: 'ansel', turnIn: 'ondra', after: 'isle-oil', level: 21, xp: 500,
    offer: 'Sit. No, stand, there is one chair and it is mine. I have kept this Light forty years and I know every lamp between here and the horizon. Three nights running there has been one too many.\n\nIt burns low on the west side of the crag, where there is nothing but rock. It burns steady, the way a harbour light burns. A pilot coming in tired sees two lights and steers between them. Between them is the reef. The Gull\'s Promise went onto it on Tuesday. By morning there was not a plank of her left on the rock, nor a barrel. Somebody had carried all of it off.\n\nTell the Harbourmaster what I saw. She will want it for her book, and she will know what it is called.',
    waiting: 'Go to Harbourmaster Ondra Vane at the head of the pier and tell her about the second light on the crag.',
    check: 'Ansel sent you. He does not send people down those steps for nothing. What has he seen?',
    thanks: 'A second light, low on the crag. Then it has a name, and I had hoped not to write that name again. Wreckers.\n\nThey do not board a ship. They let the reef do it and take what floats in. There is a hole in the west foot of the crag. I have known of it for years as a place where smugglers kept rope. It seems somebody keeps more than rope there now.\n\nFour ships in my book are marked "lost on the reef" since the spring. I am going to cross that out and write what happened to them. For that I need the Hold emptied.',
  },
  {
    id: 'hold-clear', title: 'Not One Left Standing', giver: 'ondra', turnIn: 'ondra', after: 'hold-lights', xp: 2400, coins: 400, goal: { ware: 'wrecker', count: HOLD_CREW, label: 'Hold crew brought down' }, warning: HOLD_RULE,
    offer: 'I do not send people to places like this lightly, so listen to all of it.\n\nThe Wreckers\' Hold lies under the crag. Its mouth is at the crag\'s west foot, with a ship\'s lantern hung beside it. That lantern is the light Ansel saw. Inside there are thirty-seven that I can account for, people and the beasts they keep, and four who give the orders. The four have their own lines in my book, and others on this island will speak to you about those.\n\nI want the thirty-seven. Every one. A hold that is half emptied fills up again within a week.',
    waiting: 'Clear the Wreckers\' Hold under the crag, in the south-east of the island: bring down every one of its crew, people and beasts alike. Its mouth is at the west foot of the crag. Then come back to Harbourmaster Ondra Vane at the head of the pier.',
    check: 'You smell of tar and lamp smoke. How many are left in there?',
    thanks: 'None. Then I can write it.\n\nThe Gull\'s Promise, the Marigold, the Patient Anne, the Third Sister. Not lost on the reef. Drowned by a false light, for their cargo. It is an uglier line and a truer one, and this book is kept for the true ones.\n\nThe harbour pays its scores. This score is large, so the purse is too.',
  },
  {
    id: 'hold-ledger', title: 'Her Book and Mine', giver: 'ondra', turnIn: 'ondra', after: 'hold-lights', xp: 1500, coins: 150, goal: { ware: 'tallymaster', count: 1, label: 'Quartermaster Crookfinger defeated' },
    offer: 'The wreckers keep a book too. I know, because I know who keeps it. Dessa Crookfinger was my clerk for two winters. She had the neatest hand on the island and she never once miscounted. Then one spring she was gone, and so was the harbour\'s cash box.\n\nShe is their quartermaster now. Every ship they drowned is in her ledger, with what it carried and what it fetched. She sits in the counting house, not far inside the Hold, with two of the crew at her door.\n\nI will not ask you to bring me the ledger. I know what is in it. I am asking you to see that nothing more is written in it.',
    waiting: 'Bring down Quartermaster Dessa Crookfinger in the counting house of the Wreckers\' Hold, under the crag in the south-east of the island. She is strong and she is not alone. Then come back to Harbourmaster Ondra Vane.',
    check: 'The counting house. Is her book closed?',
    thanks: 'Closed. Good.\n\nShe wrote a finer seven than I do. I noticed that when she worked for me, and I find I still mind it. Two winters at the next desk, and I never saw what she was adding up.\n\nI have ruled a line under her name in my own book. It is not a neat line. It will do.',
  },
  {
    id: 'hold-shell', title: 'No Pot Big Enough', giver: 'sibbet', turnIn: 'sibbet', after: 'hold-lights', xp: 1500, coins: 120, goal: { ware: 'ironshell', count: 1, label: 'Old Ironshell brought down' },
    offer: 'You are going down into the Hold. Everyone says so. You will likely not come back, most do not, and then who eats the stew.\n\nBut if you do go: there is a crab down there. The wreckers call it Old Ironshell and they feed it what they cannot sell. It is as big as a longboat. I saw one of its claws once, washed up after a storm. I could have boiled soup in it for the whole harbour.\n\nI have cooked small crabs all my life. Small crabs, small fish, small thanks. Bring that one down. I shall never have a pot big enough, and I should still like to know it can be done.',
    waiting: 'Bring down Old Ironshell, the giant crab in the flooded hold of the Wreckers\' Hold, under the crag in the south-east of the island. Then come back to Cook Sibbet Brine at the cookhouse in the harbour.',
    check: 'You are back. I had already stopped laying a place for you. Is it true about the crab?',
    thanks: 'Down. As big as a longboat, and down.\n\nI will never cook it. It lies under a mountain, it would not fit through the door, and it has eaten things I would rather not think about. So that is that. The best crab of my life, and no pot.\n\nStill. Somebody on this island did a thing properly for once. Sit down. The stew is good today. I will deny having said so.',
  },
  {
    id: 'hold-deadeye', title: 'The One Who Shoots the Pilots', giver: 'rook', turnIn: 'rook', after: 'hold-lights', xp: 1500, coins: 150, goal: { ware: 'deadeye', count: 1, label: 'Deadeye Kessa Thorn defeated' },
    offer: 'A false light gets a ship close. It doesn\'t always put her on the rock. A good pilot sees the trick at the last and puts the helm over. So the wreckers keep someone for the good pilots.\n\nKessa Thorn. Deadeye. She stands on the crag with a longbow and takes the pilot off the deck at two hundred paces, in the dark, off a rolling ship. I know because I\'ve seen her shoot. She sailed with the Redtide one season. Saltscar threw her out. Think about what it takes for Saltscar to throw you out.\n\nShe keeps a gallery deep in the Hold, past the flooded part. Don\'t cross open floor to her. Get close fast, or don\'t go.',
    waiting: 'Bring down Deadeye Kessa Thorn in her gallery, deep in the Wreckers\' Hold under the crag in the south-east of the island. She shoots from far off: close the distance quickly. Then come back to Rook Saltlip on the path south of the town.',
    check: 'You walked back. So she missed, or she\'s done. Which?',
    thanks: 'Done. Good.\n\nI used to tell myself the Redtide was the worst there was on this coast. Made it easier. Then you meet somebody like her, who does it from far off and never has to look at a face. I at least had to look.\n\nThe pilots won\'t know your name. They\'ll just get home. That\'s how it ought to go.',
  },
  {
    id: 'hold-king', title: 'The Wreck-King', giver: 'ansel', turnIn: 'ansel', after: 'hold-lights', xp: 2600, coins: 200, goal: { ware: 'wreckking', count: 1, label: 'the Wreck-King brought down' }, gift: ['stormglass-staff', 'reefbreaker', 'keepers-crook', 'wreckers-whisper', 'stormglass-staff'],
    offer: 'I have a name for the one who hung that lantern. Gorrum. A troll, big even for a troll, and he calls himself the Wreck-King. He sits in the last hall of the Hold on a chair built from ships\' timbers. Every ship\'s lantern he has taken hangs over him. I am told there are more than sixty.\n\nSixty lanterns. Each one was somebody\'s way home.\n\nI cannot go. Look at this knee. But I have kept something for forty years, for a day when the Light needed more than oil. End him. Then come back up these steps and I will put it in your hands.',
    waiting: 'Bring down Gorrum, the Wreck-King, in the last hall of the Wreckers\' Hold, under the crag in the south-east of the island. He is the strongest thing on the island and he has guards: go with a party. Then come back to Ansel Wick at the Light.',
    check: 'The second light is out. I watched it go, an hour ago. Was that you?',
    thanks: 'Then it is done, and tonight there is one light on this coast again. One. As there should be.\n\nI said I had kept something. The keepers before me left it, and the keepers before them. It was made for whoever keeps the dark off this harbour, and for forty years I thought that was me. It is not much use to someone who cannot manage his own stairs.\n\nIt is yours. You have done the Light\'s work better than I could have. Mind the step on your way down.',
  },
];
