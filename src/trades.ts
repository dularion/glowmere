import { ITEMS, icon, type Bag } from './bag.ts';
import { zoneAt } from '../shared/protocol.ts';
import { BARROW, CELLARS, inLand, standing } from './lands.ts';
import { tr } from './lang.ts';
import { CHOSEN } from './story.ts';

/**
 * The trades of Amberford. Four gather (mining, herbalism, skinning, fishing) and four make things out of what
 * was gathered (blacksmithing, alchemy, leatherworking, cooking). Seven more came on 2026-12-29: tailoring and
 * bandaging work the cloth taken from fallen robbers and husks, gemcutting the rough stones that come out of the
 * veins with the ore, runebinding unbinds gear into dust and binds the dust into runes for what is worn, scribing
 * writes scrolls and tinkering builds gadgets (each used once), and delving digs up what lies in old ground and
 * pieces it together. What is made is made at the trade's workplace (`STATIONS`). A trade is learned from its
 * teacher once the character has reached level 15. Herbalism and alchemy are not simply taught: their teachers hand them over at
 * the end of a row of tasks (a quest with `teaches`). A skill grows from 1 to 100 by using it, and better veins, herbs and recipes
 * ask for more skill.
 */

export type TradeId = 'mining' | 'smithing' | 'herbalism' | 'alchemy' | 'skinning' | 'leatherworking' | 'fishing' | 'cooking'
  | 'tailoring' | 'bandaging' | 'gemcutting' | 'runebinding' | 'scribing' | 'tinkering' | 'delving';
export const TRADE_LEVEL = 15;

/**
 * Where the making trades are worked (Antonia, 2026-12-29: "build all"): a recipe can only be made within `AT_HAND`
 * metres of its trade's workplace, a prop of one of these kinds in the land the character is in (the pieces of
 * src/workshop.ts, a forge, and for cooking any camp fire or a hearth of the inn). `where` is the line the Trades
 * window shows. Bandages are rolled anywhere and gear is unbound anywhere: a trade without an entry needs no place.
 */
export const STATIONS: Partial<Record<TradeId, { kinds: string[]; where: string }>> = {
  smithing: { kinds: ['forge'], where: 'Workplace: a forge' },
  alchemy: { kinds: ['still'], where: "Workplace: an alchemist's bench" },
  leatherworking: { kinds: ['rack'], where: 'Workplace: a tanning rack' },
  cooking: { kinds: ['fire'], where: 'Workplace: any fire or hearth' },
  tailoring: { kinds: ['loom'], where: 'Workplace: a loom' },
  gemcutting: { kinds: ['gembench'], where: "Workplace: a gemcutter's bench" },
  runebinding: { kinds: ['runestone'], where: 'Workplace: a rune stone' },
  scribing: { kinds: ['lectern'], where: 'Workplace: a writing desk' },
  tinkering: { kinds: ['tinkerbench'], where: "Workplace: a tinker's bench" },
  delving: { kinds: ['finds'], where: 'Workplace: a table of finds' },
};
export const AT_HAND = 6;

/**
 * How many trades a character may hold at a time (Antonia, 2026-12-29: "u may only have two except cooking and
 * fishing"), and the two that anyone may learn on top. A trade can be given up in the Trades window to make room;
 * its skill is lost. Whoever held more from before the rule keeps them, but learns no other until there is room.
 */
export const TRADES_MOST = 2;
export const FREE: readonly TradeId[] = ['cooking', 'fishing'];
const SKILL_MOST = 100;

export const TRADES: Record<TradeId, { name: string; art: string; tool?: string; about: string; /** Where to learn it and what it takes to begin, for someone who has not learned it. */ start: string; earned?: true }> = {
  mining: { name: 'Mining', art: 'pickaxe', tool: 'mining-pick', about: 'Break ore from veins in the rock. Needs a pick.', start: 'Teacher: Grum Deepdelve at the Miners\' Lodge, Makers\' Bank. Buy a pick from Odalys Penny. Copper veins are reddish rock along the Willow Road and at the corners of town.' },
  smithing: { name: 'Blacksmithing', art: 'anvil', about: 'Smelt ore into bars and forge weapons and armour.', start: 'Teacher: Dorn Ashhammer at the forge, Makers\' Bank. Needs ore from a miner\'s veins; Tamsin sells copper bars. Goes well with mining.' },
  herbalism: { name: 'Herbalism', art: 'silverleaf', about: 'Pick the herbs that grow in meadows and dark places.', start: 'Earned from Lin Greenfinger at the Herb Garden, Market Bank: do her tasks first. Herbs grow in meadows and in dark places.', earned: true },
  alchemy: { name: 'Alchemy', art: 'red-potion', about: 'Brew tonics and draughts from herbs.', start: 'Earned from Zerah Vialwright, the alchemist on the Market Bank, after Lin\'s tasks. Needs herbs and empty vials. Goes well with herbalism.', earned: true },
  skinning: { name: 'Skinning', art: 'skinning-knife', tool: 'skinning-knife', about: 'Take the hide of a fallen beast when you search it. Needs a knife.', start: 'Teacher: Tessa Quickknife by the Tannery, Makers\' Bank. Buy a knife from Odalys Penny, then search the beasts you fell.' },
  leatherworking: { name: 'Leatherworking', art: 'leather', about: 'Cure hides and sew leather gear.', start: 'Teacher: Bodo Hideman by the Tannery, Makers\' Bank. Needs hides from a skinner. Goes well with skinning.' },
  fishing: { name: 'Fishing', art: 'fishing-rod', tool: 'fishing-rod', about: 'Stand at any water and use your rod. Needs a rod.', start: 'Teacher: Marek Longline on the Fishers\' Shore. Buy a rod, stand at any water and use it.' },
  cooking: { name: 'Cooking', art: 'roast-meat', about: 'Turn meat and fish into meals that restore far more than bread.', start: 'Teacher: Pim Butterloaf at the Bakery, Market Bank. Needs meat or fish, and a fire to cook at.' },
  tailoring: { name: 'Tailoring', art: 'linen-bolt', about: 'Take the cloth off fallen robbers and husks when you search them, weave it and sew light gear.', start: 'Teacher: Nira Spindle at her loom, Market Bank. Take linen off robbers when you search them.' },
  bandaging: { name: 'Bandaging', art: 'linen-bandage', about: 'Make dressings from cloth and leaves that close wounds at once.', start: 'Teacher: Maud Softhand by the gate watch, Gate Side. Needs linen scraps from robbers. Rolled anywhere, no workplace needed.' },
  gemcutting: { name: 'Gemcutting', art: 'moonstone', about: 'Cut the rough stones that miners find with their ore, and set them in rings and pendants.', start: 'Teacher: Corin Brightfacet, Makers\' Bank. Rough stones come out of ore veins now and then, and Corin sells some. Goes well with mining.' },
  runebinding: { name: 'Runebinding', art: 'vigour-rune', about: 'Unbind gear into glimmer dust, and bind the dust into runes for what you wear.', start: 'Teacher: Vesper Runehand at the rune stone, Fountain Isle. Unbind gear you no longer wear for the dust.' },
  scribing: { name: 'Scribing', art: 'blessing-scroll', about: 'Press ink from leaves and write scrolls that are read once.', start: 'Teacher: Syla Quill at the Scriptorium, Fountain Isle. Needs silverleaf (Lin sells it), empty vials and parchment.' },
  tinkering: { name: 'Tinkering', art: 'copper-cog', about: 'Build snares and pots to throw at the creature you have chosen.', start: 'Teacher: Tamsin Sprocket in the makers\' yard, Makers\' Bank. Needs copper bars: smelt them or buy hers.' },
  delving: { name: 'Delving', art: 'delver-trowel', tool: 'delver-trowel', about: 'Dig where old things lie buried, and piece them together. Needs a trowel.', start: 'Teacher: Lume Vale, the scholar on the Fountain Isle. Buy her trowel and dig at the pegged sites along the Willow Road.' },
};

/**
 * Where a human learns each trade and what it takes to begin (Antonia, 2026-12-29: "und in Stagwall sind alle
 * Berufe?"): humans cannot reach Amberford, their teachers stand in Stagwall and what they gather lies in the
 * pasture outside its wall and in the Sheaflands. An elf reads the trade's own `start`.
 */
export const STARTS_HUMAN: Record<TradeId, string> = {
  mining: "Teacher: Orwin Pickard at the Miners' Lodge, Guild Row, Stagwall. He sells picks. Copper veins are reddish rock in the pasture outside the city wall.",
  smithing: "Teacher: Brom Anvilhand at the Castle Forge, Smiths' Row, Stagwall. Needs ore from a miner's veins; Perkin Latch sells copper bars. Goes well with mining.",
  herbalism: "Earned from Sister Maribel at the Apothecary's Shop, Guild Row, Stagwall: do her task first. Herbs grow in the pasture outside the city wall.",
  alchemy: "Earned from Edrik Alembic at the Apothecary's Shop, Guild Row, Stagwall: do his task first. Needs herbs and empty vials. Goes well with herbalism.",
  skinning: 'Teacher: Agnes Flay at the Tannery, Guild Row, Stagwall. She sells knives. Then search the beasts you fell.',
  leatherworking: 'Teacher: Rolf Tanner at the Tannery, Guild Row, Stagwall. Needs hides from a skinner. Goes well with skinning.',
  fishing: 'Teacher: Old Emmet Creel on the market of Stagwall. He sells rods. Stand at any water, the ponds of Wheelbrook for one, and use it.',
  cooking: 'Teacher: Bess Ladle at the cook fire behind the Stag and Lantern, Stagwall. Needs meat or fish, and a fire to cook at.',
  tailoring: 'Teacher: Clarice Threadgold at her loom, Guild Row, Stagwall. Take linen off the Magpies when you search them.',
  bandaging: "Teacher: Sister Odile at the chapel's infirmary, Stagwall. Needs linen scraps from the Magpies. Rolled anywhere, no workplace needed.",
  gemcutting: "Teacher: Ivo Garnet at the Miners' Lodge, Guild Row, Stagwall. Rough stones come out of ore veins now and then, and Ivo sells some. Goes well with mining.",
  runebinding: 'Teacher: Gytha Markwright at the rune stone by the chapel, Stagwall. Unbind gear you no longer wear for the dust.',
  scribing: 'Teacher: Herald Symon Vellum at the Hall of Heralds, Stagwall. Needs silverleaf (Sister Maribel sells it), empty vials and parchment.',
  tinkering: "Teacher: Perkin Latch at the Tinker's Workshop, Guild Row, Stagwall. Needs copper bars: smelt them or buy his.",
  delving: 'Teacher: Master Cuthbert Loam by the Hall of Heralds, Stagwall. Buy his trowel and dig at the pegged sites in the pasture outside the city wall.',
};

export interface Recipe {
  id: string;
  trade: TradeId;
  /** The item it makes. */
  makes: string;
  /** The skill it asks for. */
  skill: number;
  needs: Record<string, number>;
}

export const RECIPES: Recipe[] = [
  { id: 'copper-bar', trade: 'smithing', makes: 'copper-bar', skill: 1, needs: { 'copper-ore': 2 } },
  { id: 'round-shield', trade: 'smithing', makes: 'round-shield', skill: 15, needs: { 'copper-bar': 3 } },
  { id: 'iron-bar', trade: 'smithing', makes: 'iron-bar', skill: 25, needs: { 'iron-ore': 2 } },
  { id: 'iron-dagger', trade: 'smithing', makes: 'iron-dagger', skill: 30, needs: { 'iron-bar': 1, 'copper-bar': 1 } },
  { id: 'iron-mace', trade: 'smithing', makes: 'iron-mace', skill: 30, needs: { 'iron-bar': 2, 'copper-bar': 1 } },
  { id: 'iron-sword', trade: 'smithing', makes: 'iron-sword', skill: 35, needs: { 'iron-bar': 3 } },
  { id: 'iron-axe', trade: 'smithing', makes: 'iron-axe', skill: 35, needs: { 'iron-bar': 3 } },
  { id: 'iron-helm', trade: 'smithing', makes: 'iron-helm', skill: 40, needs: { 'iron-bar': 3 } },
  { id: 'iron-gauntlets', trade: 'smithing', makes: 'iron-gauntlets', skill: 45, needs: { 'iron-bar': 3 } },
  { id: 'iron-greaves', trade: 'smithing', makes: 'iron-greaves', skill: 50, needs: { 'iron-bar': 4 } },
  { id: 'iron-cuirass', trade: 'smithing', makes: 'iron-cuirass', skill: 60, needs: { 'iron-bar': 5 } },
  { id: 'steel-axe', trade: 'smithing', makes: 'steel-axe', skill: 75, needs: { 'iron-bar': 6, 'wolf-fang': 2 } },
  { id: 'glade-tonic', trade: 'alchemy', makes: 'glade-tonic', skill: 1, needs: { silverleaf: 1, 'empty-vial': 1 } },
  { id: 'healing-draught', trade: 'alchemy', makes: 'healing-draught', skill: 25, needs: { duskbloom: 1, silverleaf: 1, 'empty-vial': 1 } },
  { id: 'strong-draught', trade: 'alchemy', makes: 'strong-draught', skill: 55, needs: { duskbloom: 2, silverleaf: 2, 'empty-vial': 1 } },
  { id: 'leather', trade: 'leatherworking', makes: 'leather', skill: 1, needs: { 'light-hide': 2 } },
  { id: 'hide-wraps', trade: 'leatherworking', makes: 'hide-wraps', skill: 10, needs: { leather: 2 } },
  { id: 'leather-belt', trade: 'leatherworking', makes: 'leather-belt', skill: 15, needs: { leather: 2 } },
  { id: 'leather-gloves', trade: 'leatherworking', makes: 'leather-gloves', skill: 20, needs: { leather: 2 } },
  { id: 'leather-boots', trade: 'leatherworking', makes: 'leather-boots', skill: 25, needs: { leather: 3 } },
  { id: 'hide-leggings', trade: 'leatherworking', makes: 'hide-leggings', skill: 35, needs: { leather: 4 } },
  { id: 'leather-jerkin', trade: 'leatherworking', makes: 'leather-jerkin', skill: 40, needs: { leather: 4 } },
  { id: 'hardened-jerkin', trade: 'leatherworking', makes: 'hardened-jerkin', skill: 65, needs: { leather: 4, 'heavy-hide': 2 } },
  { id: 'roast-boar', trade: 'cooking', makes: 'roast-meat', skill: 1, needs: { 'boar-meat': 1 } },
  { id: 'roast-hare', trade: 'cooking', makes: 'roast-meat', skill: 1, needs: { 'hare-meat': 2 } },
  { id: 'roast-venison', trade: 'cooking', makes: 'roast-meat', skill: 10, needs: { venison: 1 } },
  { id: 'trout-stew', trade: 'cooking', makes: 'fish-stew', skill: 20, needs: { 'raw-trout': 2 } },
  { id: 'pike-stew', trade: 'cooking', makes: 'fish-stew', skill: 30, needs: { 'raw-pike': 1 } },
  { id: 'hunters-pie', trade: 'cooking', makes: 'farm-pie', skill: 35, needs: { venison: 1, 'hare-meat': 1 } },
  { id: 'linen-bolt', trade: 'tailoring', makes: 'linen-bolt', skill: 1, needs: { 'linen-scrap': 2 } },
  { id: 'linen-sash', trade: 'tailoring', makes: 'linen-sash', skill: 5, needs: { 'linen-bolt': 1 } },
  { id: 'linen-wraps', trade: 'tailoring', makes: 'linen-wraps', skill: 10, needs: { 'linen-bolt': 2 } },
  { id: 'linen-hood', trade: 'tailoring', makes: 'linen-hood', skill: 20, needs: { 'linen-bolt': 2 } },
  { id: 'travel-mantle', trade: 'tailoring', makes: 'travel-mantle', skill: 30, needs: { 'linen-bolt': 3 } },
  { id: 'linen-robe', trade: 'tailoring', makes: 'linen-robe', skill: 35, needs: { 'linen-bolt': 4 } },
  { id: 'silk-bolt', trade: 'tailoring', makes: 'silk-bolt', skill: 40, needs: { 'spider-silk': 2 } },
  { id: 'silk-sash', trade: 'tailoring', makes: 'silk-sash', skill: 45, needs: { 'silk-bolt': 1, 'linen-bolt': 1 } },
  { id: 'silk-gloves', trade: 'tailoring', makes: 'silk-gloves', skill: 50, needs: { 'silk-bolt': 2 } },
  { id: 'moonweave-robe', trade: 'tailoring', makes: 'moonweave-robe', skill: 65, needs: { 'silk-bolt': 4, moonstone: 1 } },
  { id: 'linen-bandage', trade: 'bandaging', makes: 'linen-bandage', skill: 1, needs: { 'linen-scrap': 2 } },
  { id: 'leaf-poultice', trade: 'bandaging', makes: 'leaf-poultice', skill: 25, needs: { 'linen-bandage': 1, silverleaf: 1 } },
  { id: 'dusk-dressing', trade: 'bandaging', makes: 'dusk-dressing', skill: 50, needs: { 'linen-bolt': 1, duskbloom: 1 } },
  { id: 'moonstone', trade: 'gemcutting', makes: 'moonstone', skill: 1, needs: { 'rough-moonstone': 1 } },
  { id: 'copper-band', trade: 'gemcutting', makes: 'copper-band', skill: 10, needs: { 'copper-bar': 2 } },
  { id: 'moonstone-ring', trade: 'gemcutting', makes: 'moonstone-ring', skill: 25, needs: { 'copper-bar': 1, moonstone: 1 } },
  { id: 'moonstone-pendant', trade: 'gemcutting', makes: 'moonstone-pendant', skill: 35, needs: { 'copper-bar': 1, moonstone: 2 } },
  { id: 'garnet', trade: 'gemcutting', makes: 'garnet', skill: 40, needs: { 'rough-garnet': 1 } },
  { id: 'garnet-ring', trade: 'gemcutting', makes: 'garnet-ring', skill: 50, needs: { 'iron-bar': 1, garnet: 1 } },
  { id: 'garnet-amulet', trade: 'gemcutting', makes: 'garnet-amulet', skill: 65, needs: { 'iron-bar': 2, garnet: 2 } },
  { id: 'vigour-rune', trade: 'runebinding', makes: 'vigour-rune', skill: 1, needs: { 'glimmer-dust': 3 } },
  { id: 'stride-rune', trade: 'runebinding', makes: 'stride-rune', skill: 10, needs: { 'glimmer-dust': 3 } },
  { id: 'deft-rune', trade: 'runebinding', makes: 'deft-rune', skill: 20, needs: { 'glimmer-dust': 5 } },
  { id: 'edge-rune', trade: 'runebinding', makes: 'edge-rune', skill: 30, needs: { 'glimmer-dust': 6 } },
  { id: 'great-vigour-rune', trade: 'runebinding', makes: 'great-vigour-rune', skill: 55, needs: { 'glimmer-dust': 8, moonstone: 1 } },
  { id: 'great-edge-rune', trade: 'runebinding', makes: 'great-edge-rune', skill: 70, needs: { 'glimmer-dust': 10, garnet: 1 } },
  { id: 'leaf-ink', trade: 'scribing', makes: 'leaf-ink', skill: 1, needs: { silverleaf: 1, 'empty-vial': 1 } },
  { id: 'warding-scroll', trade: 'scribing', makes: 'warding-scroll', skill: 10, needs: { 'leaf-ink': 1, parchment: 1 } },
  { id: 'blessing-scroll', trade: 'scribing', makes: 'blessing-scroll', skill: 30, needs: { 'leaf-ink': 2, parchment: 1 } },
  { id: 'long-blessing-scroll', trade: 'scribing', makes: 'long-blessing-scroll', skill: 60, needs: { 'leaf-ink': 2, 'moon-ink': 1, parchment: 2 } },
  { id: 'copper-cog', trade: 'tinkering', makes: 'copper-cog', skill: 1, needs: { 'copper-bar': 1 } },
  { id: 'spring-snare', trade: 'tinkering', makes: 'spring-snare', skill: 10, needs: { 'copper-cog': 2 } },
  { id: 'flash-pot', trade: 'tinkering', makes: 'flash-pot', skill: 25, needs: { 'copper-cog': 1, 'gloom-spore': 2, 'river-clay': 1 } },
  { id: 'fire-pot', trade: 'tinkering', makes: 'fire-pot', skill: 40, needs: { 'copper-cog': 1, 'river-clay': 1, duskbloom: 1 } },
  { id: 'mended-urn', trade: 'delving', makes: 'mended-urn', skill: 10, needs: { 'relic-shard': 4 } },
  { id: 'barrow-seal', trade: 'delving', makes: 'barrow-seal', skill: 30, needs: { 'relic-shard': 6 } },
  { id: 'star-chart', trade: 'delving', makes: 'star-chart', skill: 50, needs: { 'relic-shard': 8, parchment: 1 } },
];

/** A place where something can be gathered: a vein, a herb, a ring on the water. */
export interface Node {
  trade: TradeId;
  item: string;
  /** The skill it asks for. */
  skill: number;
  shape: 'copper' | 'iron' | 'silverleaf' | 'duskbloom' | 'water' | 'dig';
  work: string;
  x: number;
  z: number;
}

const spread = (trade: TradeId, item: string, skill: number, shape: Node['shape'], work: string, spots: [number, number][]): Node[] => spots.map(([x, z]) => ({ trade, item, skill, shape, work, x, z }));
const road = (spots: [number, number][]): [number, number][] => spots.map(([x, z]) => inLand('road', x, z));
const town = (spots: [number, number][]): [number, number][] => spots.map(([x, z]) => inLand('town', x, z));
const stagwall = (spots: [number, number][]): [number, number][] => spots.map(([x, z]) => inLand('stagwall', x, z));

/**
 * Fishing has no spots of its own: whoever has learned it and carries a rod fishes wherever they stand at water,
 * by using the rod (`fish` in src/main.ts). This is what such a cast is, for the same checks and the same catch as
 * any other gathering.
 */
export const FISHING: Node = { trade: 'fishing', item: 'raw-trout', skill: 1, shape: 'water', work: 'Fishing', x: 0, z: 0 };

export const NODES: Node[] = [
  ...spread('mining', 'copper-ore', 1, 'copper', 'Mining', [...road([[-120, -10], [-112, 62], [-60, -120], [88, -112], [130, -40], [-34, 132], [96, 96], [-126, 34], [26, -128]]), ...town([[-100, -51.5], [-89, 77.5], [103.5, -35], [104, 55.5], [-43.5, -98.5], [40, -100]])]),
  ...spread('mining', 'iron-ore', 25, 'iron', 'Mining', [CELLARS.inRoom('west-run', -3, -3), CELLARS.inRoom('east-run', 3, -3), CELLARS.inRoom('wine-vault', -7, 5), CELLARS.inRoom('cold-store', 7, 5), CELLARS.inRoom('bone-store', 5, 4), CELLARS.inRoom('brewery', -5, -4), BARROW.inRoom('west-crypt', 4, -4), BARROW.inRoom('east-crypt', -4, -4), BARROW.inRoom('west-ward', 3, 4), BARROW.inRoom('east-ward', -3, 4), BARROW.inRoom('west-maze', -4, 2), BARROW.inRoom('east-maze', 4, 2)]),
  ...spread('herbalism', 'silverleaf', 1, 'silverleaf', 'Picking', [...road([[-40, -30], [-56, -8], [36, -70], [52, -92], [-30, 60], [-90, 20], [28, 20], [92, 84], [-104, 96], [12, -128], [70, 12]]), ...town([[-82.5, -73], [87.5, -64.5], [-115.5, 24], [111, 40.5], [-45.5, 84], [64.5, 86.5], [-24.5, -86.5]])]),
  ...spread('herbalism', 'duskbloom', 25, 'duskbloom', 'Picking', [...road([[102, 52], [126, 8], [114, 62]]), CELLARS.inRoom('cistern', 8, -6), CELLARS.inRoom('flooded-hall', -8, 6), CELLARS.inRoom('tap-room', 6, 4), BARROW.inRoom('root-hall', 7, -4), BARROW.inRoom('sunken-shrine', 6, 5), BARROW.inRoom('ember-pit', -6, 5), BARROW.inRoom('great-roots', 0, 9), BARROW.inRoom('seal-hall', 6, 0)]),
  // Dig sites for delvers: along the Willow Road, and richer ones in the old ground under Amberford and in the barrow.
  ...spread('delving', 'relic-shard', 1, 'dig', 'Digging', road([[-78, -50], [18, -96], [88, 24], [-46, 56], [102, -74], [-96, 74]])),
  ...spread('delving', 'relic-shard', 25, 'dig', 'Digging', [CELLARS.inRoom('bone-store', 2, -3), CELLARS.inRoom('west-store', -3, 2), BARROW.inRoom('west-crypt', 2, 2), BARROW.inRoom('east-crypt', -2, 2), BARROW.inRoom('sunken-shrine', 3, -2), BARROW.inRoom('ember-pit', 3, 3)]),
  // The humans' ground: the pasture round Stagwall, outside the city wall, reached through the West Gate. They stand
  // after all others, so every older place keeps its number.
  ...spread('mining', 'copper-ore', 1, 'copper', 'Mining', stagwall([[118, -45], [60, -118], [-35, -124], [-118, -62], [-110, 72], [-20, 128], [75, 108]])),
  ...spread('mining', 'iron-ore', 25, 'iron', 'Mining', stagwall([[125, 30], [20, -130], [-95, -95], [30, 130]])),
  ...spread('herbalism', 'silverleaf', 1, 'silverleaf', 'Picking', stagwall([[100, -70], [0, -122], [-70, -100], [-125, -35], [-122, 40], [-60, 112], [48, 116], [122, 58]])),
  ...spread('herbalism', 'duskbloom', 25, 'duskbloom', 'Picking', stagwall([[-12, -126], [128, -12], [-90, 100]])),
  ...spread('delving', 'relic-shard', 1, 'dig', 'Digging', stagwall([[-124, -48], [88, -96], [106, 80], [-45, 120], [40, -120]])),
];

interface Saved {
  skills: Partial<Record<TradeId, number>>;
}

export interface TradesHost {
  key: string;
  bag: Bag;
  level(): number;
  /** The character's people, as its place in `choices.folk`: where a trade is learned differs by it. */
  folk(): number;
  /** Where the character stands, for the workplaces. */
  at(): { x: number; z: number };
  toast(text: string): void;
  /** Tells the quests that something was gathered or made. With `mine` it is told once only, and to nobody else's quests. */
  note(ware: string, mine?: string): void;
  /** Whether a trade that is not simply taught has been earned: the task that teaches it is handed in. */
  earned(trade: TradeId): boolean;
  /** The sound of something learned, made or gathered in a trade. */
  sound(trade?: TradeId): void;
  /** A trade was learned or given up: its teacher's tasks are open now, or go back. */
  changed(): void;
}

export interface Trades {
  knows(trade: TradeId): boolean;
  /** Whether a trade can be learned now, and if not, why. */
  canLearn(trade: TradeId): 'yes' | 'known' | 'level' | 'earned' | 'full';
  learn(trade: TradeId): void;
  /** The trades that count towards the two a character may hold. */
  chosen(): TradeId[];
  /** Tells the quest log which trades are chosen, each once: for the task that asks the character to choose. */
  announce(): void;
  /** Whether a node can be worked: null if so, otherwise the reason as a line for the player. */
  refuses(node: Node): string | null;
  /** The work on a node is done: what it gave goes into the bag. False when the bag is full. */
  gathered(node: Node): boolean;
  /** Searching a fallen beast: a skinner with a knife takes its hide. */
  skin(pelt: string): void;
  /** Searching someone fallen who wore cloth: a tailor or a bandager takes it. */
  rags(cloth: string): void;
  toggle(): void;
  /**
   * A click on a workplace: opens the window at the trade worked there. Says why not when the trade is not learned
   * or the character stands too far off.
   */
  workAt(trade: TradeId): void;
  /** The trade whose workplace is nearest within reach of the hands, if any: for the key that uses what is near. */
  atHand(): TradeId | null;
  close(): boolean;
  /** Keeps an open window current while the character walks to or from a workplace. Call once a frame. */
  tick(): void;
}

/** One character's trades, kept on this device, and the panel that shows them. */
export function buildTrades(host: TradesHost): Trades {
  const { bag } = host;
  let saved: Saved = { skills: {} };
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(host.key) ?? 'null');
    if (parsed && typeof parsed === 'object' && 'skills' in parsed) saved = parsed as Saved;
  } catch {
    // unreadable: start without trades
  }
  const panel = document.getElementById('trades') as HTMLElement;
  const list = document.getElementById('trades-list') as HTMLElement;
  const skillOf = (trade: TradeId): number => saved.skills[trade] ?? 0;
  const have = (item: string): number => bag.stacks.find((stack) => stack.id === item)?.count ?? 0;
  const store = (): void => localStorage.setItem(host.key, JSON.stringify(saved));
  /** Whether the character stands at the workplace of a trade, or the trade needs none. */
  const atWork = (trade: TradeId): boolean => {
    const station = STATIONS[trade];
    if (!station) return true;
    const { x, z } = host.at();
    return standing(zoneAt(x), station.kinds).some(([sx, sz]) => Math.hypot(sx - x, sz - z) < AT_HAND);
  };
  /** Which workplaces are at hand right now, as one word: the open window is drawn again when it changes. */
  const places = (): string => (Object.keys(STATIONS) as TradeId[]).filter((trade) => skillOf(trade) > 0 && atWork(trade)).join(' ');
  let drawnAt = '';
  let frames = 0;
  const chosen = (): TradeId[] => (Object.keys(TRADES) as TradeId[]).filter((trade) => skillOf(trade) > 0 && !FREE.includes(trade));
  const announce = (): void => chosen().forEach((trade) => host.note(CHOSEN, `chosen-${trade}`));
  const canLearn = (trade: TradeId): 'yes' | 'known' | 'level' | 'earned' | 'full' =>
    skillOf(trade) > 0 ? 'known' : TRADES[trade].earned && !host.earned(trade) ? 'earned' : host.level() < TRADE_LEVEL ? 'level' : !FREE.includes(trade) && chosen().length >= TRADES_MOST ? 'full' : 'yes';
  /** The trade the Trades window is asking about giving up, between the first click and the second. */
  let parting: TradeId | null = null;
  /** A trade is given up: its place is free again, and everything learned in it is gone. */
  function forget(trade: TradeId): void {
    if (!skillOf(trade)) return;
    delete saved.skills[trade];
    store();
    parting = null;
    host.sound();
    host.toast(`You have given up ${TRADES[trade].name}`);
    draw();
    host.changed();
  }

  /** Practice makes better: always while the work is still hard, less and less often once it is easy. */
  function practise(trade: TradeId, asked: number): void {
    const skill = skillOf(trade);
    if (skill >= SKILL_MOST || skill === 0) return;
    if (skill - asked > 40 && Math.random() > 0.2) return;
    if (skill - asked > 20 && Math.random() > 0.5) return;
    saved.skills[trade] = skill + 1;
    store();
    host.toast(`${TRADES[trade].name}: ${skill + 1}`);
  }

  /** Runebinding: a piece of gear from the bag is unbound into glimmer dust, the more the more it was worth. */
  function unbind(id: string): void {
    if (!skillOf('runebinding') || !bag.spend(id)) return;
    const dust = Math.max(1, Math.round(ITEMS[id].worth / 6));
    let kept = 0;
    for (let i = 0; i < dust; i++) if (bag.add('glimmer-dust')) kept++;
    host.sound('runebinding');
    host.toast(`+${kept} ${ITEMS['glimmer-dust'].name}`);
    host.note('unbound');
    practise('runebinding', 1);
    draw();
  }

  function make(recipe: Recipe): void {
    if (skillOf(recipe.trade) < recipe.skill || Object.entries(recipe.needs).some(([item, count]) => have(item) < count)) return;
    if (!atWork(recipe.trade)) return host.toast('You are not at your workplace');
    for (const [item, count] of Object.entries(recipe.needs)) for (let i = 0; i < count; i++) bag.spend(item);
    if (!bag.add(recipe.makes)) {
      // No room for it: what went in comes back.
      for (const [item, count] of Object.entries(recipe.needs)) for (let i = 0; i < count; i++) bag.add(item);
      return host.toast('Your bag is full. Make room first.');
    }
    host.sound(recipe.trade);
    host.note(`made:${recipe.makes}`);
    if (recipe.trade === 'cooking') host.note('cooked');
    practise(recipe.trade, recipe.skill);
    draw();
  }

  function draw(): void {
    if (panel.hidden) return;
    drawnAt = places();
    const part = (className: string, text: string): HTMLElement => {
      const made = document.createElement('span');
      made.className = className;
      made.textContent = text;
      return made;
    };
    const rows: HTMLElement[] = [];
    // First the rule: how many of the two places are taken.
    const held = chosen();
    const rule = document.createElement('li');
    rule.className = 'book-spell';
    rule.append(
      icon('trades', 'book-icon'),
      part('book-name', tr('Your trades')),
      part('book-key', `${held.length} / ${TRADES_MOST}`),
      part('book-line', tr('You may hold two trades at a time. Cooking and fishing do not count.')),
      part('book-line book-power', held.length > TRADES_MOST ? tr('You hold more than two from before this rule. You keep them, but can learn no other until you hold fewer than two.') : ''),
    );
    rows.push(rule);
    for (const id of Object.keys(TRADES) as TradeId[]) {
      const trade = TRADES[id];
      const skill = skillOf(id);
      const station = STATIONS[id];
      const here = atWork(id);
      const head = document.createElement('li');
      head.className = skill ? 'book-spell' : 'book-spell book-locked';
      head.dataset.trade = id;
      head.append(
        icon(trade.art, 'book-icon'),
        part('book-name', tr(trade.name)),
        part('book-key', skill ? `${skill} / ${SKILL_MOST}` : ''),
        part('book-line', tr(trade.about)),
        part('book-line book-power', skill ? (station ? `${tr(station.where)}${here ? '' : ` · ${tr('Go there to make something')}`}` : '') : host.level() < TRADE_LEVEL ? tr(trade.earned ? `Earned through tasks for its teacher in Amberford, from level ${TRADE_LEVEL}` : `Learned in Amberford from level ${TRADE_LEVEL}`) : ''),
        part('book-line', skill ? (FREE.includes(id) ? tr('Does not count towards your two trades') : '') : `${tr(host.folk() === 1 ? STARTS_HUMAN[id] : trade.start)}${FREE.includes(id) ? ` ${tr('Does not count towards your two trades')}.` : ''}`),
      );
      rows.push(head);
      if (!skill) continue;
      for (const recipe of RECIPES.filter((one) => one.trade === id)) {
        const able = skill >= recipe.skill;
        const enough = Object.entries(recipe.needs).every(([item, count]) => have(item) >= count);
        const row = document.createElement('li');
        row.className = able ? 'book-spell recipe' : 'book-spell recipe book-locked';
        const needs = Object.entries(recipe.needs).map(([item, count]) => `${have(item)}/${count} ${tr(ITEMS[item].name)}`).join(' · ');
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'talk-button recipe-make';
        button.textContent = tr('Make');
        button.disabled = !able || !enough || !here;
        button.addEventListener('click', () => make(recipe));
        row.append(icon(recipe.makes, 'book-icon'), part('book-name', tr(ITEMS[recipe.makes].name)), able ? button : part('book-key', tr(`Skill ${recipe.skill}`)), part('book-line', needs));
        rows.push(row);
      }
      if (!FREE.includes(id)) {
        // The last row of a trade that counts: giving it up, asked twice.
        const row = document.createElement('li');
        row.className = 'book-spell recipe';
        const asked = parting === id;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'talk-button recipe-make';
        button.textContent = tr(asked ? 'Give it up for good' : 'Give up');
        button.addEventListener('click', () => {
          if (asked) return forget(id);
          parting = id;
          draw();
        });
        row.append(icon(trade.art, 'book-icon'), part('book-name', tr(`Give up ${trade.name}`)), button,
          part('book-line', tr(asked ? `Everything you learned in it is lost: skill ${skill}. Click again to give it up, or close this window to keep it.` : 'Frees one of your two places for another trade. Everything you learned in it is lost.')));
        rows.push(row);
      }
      if (id !== 'runebinding') continue;
      // A runebinder also sees the runes that are set, and every piece of gear in the bag that could be unbound.
      const set = Object.values(bag.runes).map((rune) => tr(ITEMS[rune].name));
      if (set.length) {
        const row = document.createElement('li');
        row.className = 'book-spell recipe';
        row.append(icon('vigour-rune', 'book-icon'), part('book-name', tr('Runes on your gear')), part('book-key', ''), part('book-line', set.join(' · ')));
        rows.push(row);
      }
      for (const stack of bag.stacks.filter((one) => ITEMS[one.id].kind === 'gear')) {
        const row = document.createElement('li');
        row.className = 'book-spell recipe';
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'talk-button recipe-make';
        button.textContent = tr('Unbind');
        button.addEventListener('click', () => unbind(stack.id));
        row.append(icon(stack.id, 'book-icon'), part('book-name', tr(ITEMS[stack.id].name)), button, part('book-line', tr(`Gives ${Math.max(1, Math.round(ITEMS[stack.id].worth / 6))} glimmer dust. The piece is lost.`)));
        rows.push(row);
      }
    }
    list.replaceChildren(...rows);
  }

  return {
    knows: (trade) => skillOf(trade) > 0,
    canLearn,
    chosen,
    announce,
    learn(trade) {
      const may = canLearn(trade);
      // No room for it: the teacher keeps the offer open until one of the two places is free.
      if (may === 'full') return host.toast('You already hold two trades. Give one up in the Trades window first.');
      if (may !== 'yes') return;
      saved.skills[trade] = 1;
      store();
      host.sound();
      host.toast(`You have learned ${TRADES[trade].name}`);
      announce();
      draw();
      host.changed();
    },
    refuses(node) {
      const trade = TRADES[node.trade];
      if (!skillOf(node.trade)) return `You have not learned ${trade.name}`;
      if (trade.tool && !have(trade.tool)) return `You need a ${ITEMS[trade.tool].name}`;
      if (skillOf(node.trade) < node.skill) return `${trade.name} ${node.skill} needed`;
      return null;
    },
    gathered(node) {
      // A practised fisher lands a pike now and then, and a practised delver turns up an old coin.
      const item = node.trade === 'fishing' && skillOf('fishing') >= 25 && Math.random() < 0.35 ? 'raw-pike'
        : node.trade === 'delving' && skillOf('delving') >= 25 && Math.random() < 0.3 ? 'old-coin' : node.item;
      if (!bag.add(item)) {
        host.toast('Your bag is full. Make room first.');
        return false;
      }
      host.sound(node.trade);
      host.toast(`+1 ${ITEMS[item].name}`);
      host.note(`got:${item}`);
      // Now and then a rough stone comes out of a vein with the ore: moonstone with copper, garnet with iron.
      const stone = node.item === 'copper-ore' ? 'rough-moonstone' : node.item === 'iron-ore' ? 'rough-garnet' : null;
      if (stone && Math.random() < 0.18 && bag.add(stone)) {
        host.toast(`+1 ${ITEMS[stone].name}`);
        host.note(`got:${stone}`);
      }
      if (node.trade === 'fishing') host.note('caught');
      practise(node.trade, node.skill);
      draw();
      return true;
    },
    skin(pelt) {
      if (!skillOf('skinning') || !have('skinning-knife')) return;
      if (pelt === 'heavy-hide' && skillOf('skinning') < 25) return host.toast('Skinning 25 needed for this hide');
      if (!bag.add(pelt)) return;
      host.toast(`+1 ${ITEMS[pelt].name}`);
      host.note(`got:${pelt}`);
      practise('skinning', pelt === 'heavy-hide' ? 25 : 1);
    },
    rags(cloth) {
      // Linen is for tailors and bandagers alike; silk only comes off whole in a practised tailor's hands.
      if (!skillOf('tailoring') && !skillOf('bandaging')) return;
      if (cloth === 'spider-silk' && skillOf('tailoring') < 25) return;
      if (!bag.add(cloth)) return;
      host.toast(`+1 ${ITEMS[cloth].name}`);
      host.note(`got:${cloth}`);
      if (skillOf('tailoring')) practise('tailoring', cloth === 'spider-silk' ? 25 : 1);
    },
    toggle() {
      panel.hidden = !panel.hidden;
      parting = null;
      draw();
    },
    workAt(trade) {
      if (!skillOf(trade)) return host.toast(`You have not learned ${TRADES[trade].name}`);
      if (!atWork(trade)) return host.toast('Too far away');
      panel.hidden = false;
      parting = null;
      draw();
      list.querySelector<HTMLElement>(`[data-trade='${trade}']`)?.scrollIntoView({ block: 'start' });
    },
    atHand() {
      const { x, z } = host.at();
      const near = (Object.keys(STATIONS) as TradeId[]).flatMap((trade) =>
        skillOf(trade) > 0 ? standing(zoneAt(x), STATIONS[trade]?.kinds ?? []).map(([sx, sz]) => ({ trade, far: Math.hypot(sx - x, sz - z) })) : [],
      ).filter((one) => one.far < AT_HAND).sort((a, b) => a.far - b.far)[0];
      return near?.trade ?? null;
    },
    tick() {
      // Looked at a few times a second is enough: nobody walks to a forge faster than that.
      if (panel.hidden || ++frames % 20) return;
      if (places() !== drawnAt) draw();
    },
    close() {
      const open = !panel.hidden;
      panel.hidden = true;
      parting = null;
      return open;
    },
  };
}
