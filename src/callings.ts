/**
 * What each calling is, for whoever chooses one in the creator (a playtester, 2026-12-30: "There is no information about
 * the different callings. I have no idea what a mage, warrior, priest, rogue and druid does. There needs to be
 * more information here, gameplay wise and lore wise"; Antonia the same day: "did you make that very visual? I
 * like visual storytelling"). In the order of `choices.calling`: its painted picture (public/callings/<picture>.webp),
 * a line that says it in a breath, where the calling stands in Glowmere's world, how it plays as four marks from 1
 * to 5 (`MARKS`), and its part in a party. The skills a calling learns first are read from the fight code, not
 * written down here. German: src/de-callings.ts. A new calling needs an entry in both, and a picture.
 */
export const MARKS = ['Harm', 'Hardiness', 'Help for others', 'Reach'] as const;
export const CALLINGS: { picture: string; role: string; lore: string; marks: [harm: number, hardiness: number, help: number, reach: number]; party: string }[] = [
  {
    picture: 'mage', role: 'Spells from afar', marks: [5, 1, 1, 5],
    lore: 'Mages work the glimmer, the light that gathers in the glades at dusk, into thorn, fire and frost. In Amberford the glimmerwrights teach the craft in the yard behind the Scriptorium.',
    party: 'In a party: brings creatures down from behind the others.',
  },
  {
    picture: 'warrior', role: 'Blade and shield, in front', marks: [3, 5, 3, 1],
    lore: 'A warrior without a duty is only someone with a sword. The Town Watch of Amberford and the knights of Stagwall take in those who will stand where they are needed.',
    party: 'In a party: stands in front and draws the creatures onto themselves.',
  },
  {
    picture: 'priest', role: 'Light that burns and mends', marks: [2, 2, 5, 5],
    lore: 'The Keepers of the Small Lights carried no great fire: they kept candles burning where people were afraid, at crossroads, at sickbeds, at graves. A priest carries that light on.',
    party: 'In a party: keeps everyone on their feet.',
  },
  {
    picture: 'rogue', role: 'Quick blades, unseen', marks: [5, 2, 1, 2],
    lore: 'There is a word people use for a rogue\'s skill, and it is an accusation, not a calling. Those who can keep quiet find other words for it, and work: for the Quiet Hand in Amberford, for the crown\'s own ears in Stagwall.',
    party: 'In a party: strikes from behind while the others hold the creature.',
  },
  {
    picture: 'druid', role: 'Shapes of the wild, guardian of the party', marks: [2, 4, 5, 1],
    lore: 'Druids keep the oldest bond in Glowmere: with the bear, the wolf and the elder trees, whose shapes they borrow. Where the Dimming creeps into the woods, they are the first to feel it.',
    party: 'In a party: stands in front and makes everyone quicker and stronger.',
  },
];
