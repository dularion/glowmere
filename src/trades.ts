import { CARRIED, ITEMS, icon, type Bag, type Deed } from './bag.ts';
import { zoneAt } from '../shared/protocol.ts';
import { BARROW, CELLARS, inLand, standing } from './lands.ts';
import { tr } from './lang.ts';
import { herbSkill } from './herbs.ts';
import { CHOSEN } from './story.ts';

/**
 * The trades of Amberford. Four gather (mining, herbalism, skinning, fishing) and four make things out of what
 * was gathered (blacksmithing, alchemy, leatherworking, cooking). Seven more came on 2026-12-29: tailoring and
 * bandaging work the cloth taken from fallen robbers and husks, gemcutting the rough stones that come out of the
 * veins with the ore, runebinding unbinds gear into dust and binds the dust into runes for what is worn, scribing
 * writes scrolls and tinkering builds gadgets (each used once), and delving digs up what lies in old ground and
 * pieces it together. What is made is made at the trade's workplace (`STATIONS`). A trade is learned from its
 * teacher once the character has reached level 15, herbalism and alchemy like every other (until 2026-12-29 those
 * two were handed over at the end of a row of tasks; Antonia: "why do i have to do a quest instead of learning
 * the profession?"). A skill grows from 1 to 100 by using it, and better veins, herbs and recipes ask for more skill.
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
/** How often someone who wore cloth leaves a scrap of linen to whoever searches them. */
const LINEN_ODDS = 0.7;
/**
 * How far one piece of work takes a trade's skill, where that is more than one point. A potion costs herbs, and
 * herbs are few: brewing teaches three points a potion (Antonia, 2026-12-29: "increase level for alchemy faster,
 * 1 point per potion is a bit little").
 */
const LEARNS: Partial<Record<TradeId, number>> = { alchemy: 3 };

export const TRADES: Record<TradeId, { name: string; art: string; tool?: string; about: string; /** Where to learn it and what it takes to begin, for someone who has not learned it. */ start: string }> = {
  mining: { name: 'Mining', art: 'pickaxe', tool: 'mining-pick', about: 'Break ore from veins in the rock. Needs a pick.', start: 'Teacher: Grum Deepdelve at the Miners\' Lodge, Makers\' Bank. Buy a pick from Odalys Penny. Copper veins are reddish rock along the Willow Road and at the corners of town.' },
  smithing: { name: 'Blacksmithing', art: 'anvil', about: 'Smelt ore into bars and forge weapons and armour.', start: 'Teacher: Dorn Ashhammer at the forge, Makers\' Bank. Needs ore from a miner\'s veins; Tamsin sells copper bars. Goes well with mining.' },
  herbalism: { name: 'Herbalism', art: 'silverleaf', about: 'Pick the herbs that grow in meadows and dark places.', start: 'Teacher: Lin Greenfinger at the Herb Garden, Market Bank. Herbs grow in meadows and in dark places.' },
  alchemy: { name: 'Alchemy', art: 'red-potion', about: 'Brew tonics and draughts from herbs.', start: 'Teacher: Zerah Vialwright, the alchemist on the Market Bank. Needs herbs (Lin Greenfinger sells silverleaf) and empty vials. Goes well with herbalism.' },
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
  herbalism: "Teacher: Sister Maribel at the Apothecary's Shop, Guild Row, Stagwall. Herbs grow in the pasture outside the city wall.",
  alchemy: "Teacher: Edrik Alembic at the Apothecary's Shop, Guild Row, Stagwall. Needs herbs (Sister Maribel sells silverleaf) and empty vials. Goes well with herbalism.",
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
  // Fifteen things a brewer can make, a new one every five or ten points of skill (Antonia, 2026-12-29: "add way
  // more potions"). Each of the six herbs that grow so far goes into several, so every herb is worth picking.
  { id: 'glade-tonic', trade: 'alchemy', makes: 'glade-tonic', skill: 1, needs: { silverleaf: 1, 'empty-vial': 1 } },
  { id: 'lampwort-cordial', trade: 'alchemy', makes: 'lampwort-cordial', skill: 10, needs: { lampwort: 1, silverleaf: 1, 'empty-vial': 1 } },
  { id: 'lantern-elixir', trade: 'alchemy', makes: 'lantern-elixir', skill: 15, needs: { lampwort: 2, 'empty-vial': 1 } },
  { id: 'wardleaf-draught', trade: 'alchemy', makes: 'wardleaf-draught', skill: 20, needs: { silverleaf: 2, lampwort: 1, 'empty-vial': 1 } },
  { id: 'healing-draught', trade: 'alchemy', makes: 'healing-draught', skill: 25, needs: { duskbloom: 1, silverleaf: 1, 'empty-vial': 1 } },
  { id: 'thistlefire-flask', trade: 'alchemy', makes: 'thistlefire-flask', skill: 30, needs: { emberthistle: 2, 'empty-vial': 1 } },
  { id: 'ember-elixir', trade: 'alchemy', makes: 'ember-elixir', skill: 35, needs: { emberthistle: 1, lampwort: 1, 'empty-vial': 1 } },
  { id: 'emberwarm-draught', trade: 'alchemy', makes: 'emberwarm-draught', skill: 40, needs: { emberthistle: 1, silverleaf: 1, 'empty-vial': 1 } },
  { id: 'brine-flask', trade: 'alchemy', makes: 'brine-flask', skill: 45, needs: { tidefern: 1, silverleaf: 1, 'empty-vial': 1 } },
  { id: 'saltskin-draught', trade: 'alchemy', makes: 'saltskin-draught', skill: 50, needs: { saltrose: 1, duskbloom: 1, 'empty-vial': 1 } },
  { id: 'strong-draught', trade: 'alchemy', makes: 'strong-draught', skill: 55, needs: { duskbloom: 2, silverleaf: 2, 'empty-vial': 1 } },
  { id: 'dusk-smoke', trade: 'alchemy', makes: 'dusk-smoke', skill: 60, needs: { duskbloom: 2, saltrose: 1, 'empty-vial': 1 } },
  { id: 'tidefire-elixir', trade: 'alchemy', makes: 'tidefire-elixir', skill: 65, needs: { emberthistle: 1, tidefern: 1, 'empty-vial': 1 } },
  { id: 'tidewater-draught', trade: 'alchemy', makes: 'tidewater-draught', skill: 70, needs: { tidefern: 1, duskbloom: 1, 'empty-vial': 1 } },
  { id: 'saltrose-restorative', trade: 'alchemy', makes: 'saltrose-restorative', skill: 85, needs: { saltrose: 2, tidefern: 1, 'empty-vial': 1 } },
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
  /** A herb is its own picture (src/herbs.ts); the others are shapes built in src/village.ts. */
  shape: 'copper' | 'iron' | 'herb' | 'water' | 'dig';
  work: string;
  x: number;
  z: number;
}

const spread = (trade: TradeId, item: string, skill: number, shape: Node['shape'], work: string, spots: [number, number][]): Node[] => spots.map(([x, z]) => ({ trade, item, skill, shape, work, x, z }));
const road = (spots: [number, number][]): [number, number][] => spots.map(([x, z]) => inLand('road', x, z));
const town = (spots: [number, number][]): [number, number][] => spots.map(([x, z]) => inLand('town', x, z));
const stagwall = (spots: [number, number][]): [number, number][] => spots.map(([x, z]) => inLand('stagwall', x, z));
const isle = (spots: [number, number][]): [number, number][] => spots.map(([x, z]) => inLand('isle', x, z));
/** The places a herb grows at. They are written down once and never move: a herbalist learns where to look. */
const herb = (id: string, spots: [number, number][]): Node[] => spread('herbalism', id, herbSkill(id), 'herb', 'Picking', spots);

/**
 * Fishing has no spots of its own: whoever has learned it and carries a rod fishes wherever they stand at water,
 * by using the rod (`fish` in src/main.ts). This is what such a cast is, for the same checks and the same catch as
 * any other gathering.
 */
export const FISHING: Node = { trade: 'fishing', item: 'raw-trout', skill: 1, shape: 'water', work: 'Fishing', x: 0, z: 0 };

export const NODES: Node[] = [
  ...spread('mining', 'copper-ore', 1, 'copper', 'Mining', [...road([[-120, -10], [-112, 62], [-60, -120], [88, -112], [130, -40], [-34, 132], [96, 96], [-126, 34], [26, -128]]), ...town([[-100, -51.5], [-89, 77.5], [103.5, -35], [104, 55.5], [-43.5, -98.5], [40, -100]])]),
  ...spread('mining', 'iron-ore', 25, 'iron', 'Mining', [CELLARS.inRoom('west-run', -3, -3), CELLARS.inRoom('east-run', 3, -3), CELLARS.inRoom('wine-vault', -7, 5), CELLARS.inRoom('cold-store', 7, 5), CELLARS.inRoom('bone-store', 5, 4), CELLARS.inRoom('brewery', -5, -4), BARROW.inRoom('west-crypt', 4, -4), BARROW.inRoom('east-crypt', -4, -4), BARROW.inRoom('west-ward', 3, 4), BARROW.inRoom('east-ward', -3, 4), BARROW.inRoom('west-maze', -4, 2), BARROW.inRoom('east-maze', 4, 2)]),
  ...spread('herbalism', 'silverleaf', 1, 'herb', 'Picking', [...road([[-40, -30], [52, -92], [-90, 20], [28, 20], [92, 84], [-104, 96]]), ...town([[-82.5, -73], [87.5, -64.5], [111, 40.5], [-45.5, 84]])]),
  ...spread('herbalism', 'duskbloom', 25, 'herb', 'Picking', [...road([[102, 52], [126, 8]]), CELLARS.inRoom('cistern', 8, -6), CELLARS.inRoom('flooded-hall', -8, 6), CELLARS.inRoom('tap-room', 6, 4), BARROW.inRoom('root-hall', 7, -4), BARROW.inRoom('sunken-shrine', 6, 5), BARROW.inRoom('ember-pit', -6, 5), BARROW.inRoom('great-roots', 0, 9), BARROW.inRoom('seal-hall', 6, 0)]),
  // Dig sites for delvers: along the Willow Road, and richer ones in the old ground under Amberford and in the barrow.
  ...spread('delving', 'relic-shard', 1, 'dig', 'Digging', road([[-78, -50], [18, -96], [88, 24], [-46, 56], [102, -74], [-96, 74]])),
  ...spread('delving', 'relic-shard', 25, 'dig', 'Digging', [CELLARS.inRoom('bone-store', 2, -3), CELLARS.inRoom('west-store', -3, 2), BARROW.inRoom('west-crypt', 2, 2), BARROW.inRoom('east-crypt', -2, 2), BARROW.inRoom('sunken-shrine', 3, -2), BARROW.inRoom('ember-pit', 3, 3)]),
  // The humans' ground: the pasture round Stagwall, outside the city wall, reached through the West Gate. They stand
  // after all others, so every older place keeps its number.
  ...spread('mining', 'copper-ore', 1, 'copper', 'Mining', stagwall([[118, -45], [60, -118], [-35, -124], [-118, -62], [-110, 72], [-20, 128], [75, 108]])),
  ...spread('mining', 'iron-ore', 25, 'iron', 'Mining', stagwall([[125, 30], [20, -130], [-95, -95], [30, 130]])),
  ...spread('herbalism', 'silverleaf', 1, 'herb', 'Picking', stagwall([[100, -70], [-70, -100], [-122, 40], [48, 116]])),
  ...spread('herbalism', 'duskbloom', 25, 'herb', 'Picking', stagwall([[128, -12], [-90, 100]])),
  ...spread('delving', 'relic-shard', 1, 'dig', 'Digging', stagwall([[-124, -48], [88, -96], [106, 80], [-45, 120], [40, -120]])),
  // Herbs are few (Antonia, 2026-12-29, an hour after they got their pictures: "i think the herbs are too frequent"):
  // under the sky a land keeps about half the places it had, the ones lying furthest apart, picked by
  // `bun _automatic_testing/herbs/thin.ts`. A place under ground was left: there each chamber has one at most.
  // The herbs that came with the herbs' own pictures (2026-12-29), two kinds for every ten levels of a land. Found
  // by `bun _automatic_testing/herbs/spots.ts` on reachable, dry ground clear of everything else, and fixed since.
  // Lampwort, the second herb of the first lands, beside silverleaf.
  ...herb('lampwort', [...road([[-7.5, 112], [10, -63], [46, -19.5], [-73, -83.5]]), ...town([[48, -68], [-33.5, 14], [3.5, -70]]), ...stagwall([[135.5, 12], [11.5, 131], [-55.5, -123.5]])]),
  // Emberthistle, with duskbloom the herb of the lands from level 11: Stagwall's pasture and the dry rise of Pirate Cove.
  ...herb('emberthistle', [...stagwall([[-112, -87.5], [-110.5, -17.5]]), ...isle([[-68, -26.5], [59.5, 26.5], [-20.5, 35.5]])]),
  // Pirate Cove's creatures reach past level 20, so the first herbs of the next ten levels grow there: tidefern
  // where the sand is wet, saltrose up the strand.
  ...herb('tidefern', isle([[71.5, -74.5], [62.5, 103], [10.5, 109.5]])),
  ...herb('saltrose', isle([[42.5, 89], [104.5, 36.5], [-31.5, 87.5]])),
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
  /** The sound of something learned, made or gathered in a trade. */
  sound(trade?: TradeId): void;
  /** A trade was learned or given up: its teacher's tasks are open now, or go back. */
  changed(): void;
  /** The tasks a trade's teachers set, and how each stands for this character: for the trade's page. */
  /** `skill`: how far the trade has to be learned before the task is offered, where it asks for that. */
  tasks(trade: TradeId): { title: string; from: string; state: 'locked' | 'open' | 'active' | 'ready' | 'done'; skill?: number }[];
  /** A trade's skill has grown: a task that waited for it may be there now. */
  grown(): void;
}

export interface Trades {
  knows(trade: TradeId): boolean;
  /** How far a trade is learned: nought when it is not held, else 1 to 100. */
  skill(trade: TradeId): number;
  /** Whether a trade can be learned now, and if not, why. */
  canLearn(trade: TradeId): 'yes' | 'known' | 'level' | 'full';
  /** What `make:<recipe>` or `trade:<trade>` is on the skill bar, where it was dragged out of the Trades window. */
  deed(id: string): Deed | null;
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
  const all = document.getElementById('trades-all') as HTMLElement;
  const list = document.getElementById('trades-list') as HTMLElement;
  const skillOf = (trade: TradeId): number => saved.skills[trade] ?? 0;
  /** The trade whose page the window shows: the first one learned, until another is picked on the left. */
  let shown: TradeId = (Object.keys(TRADES) as TradeId[]).find((trade) => skillOf(trade) > 0) ?? 'mining';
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
  const canLearn = (trade: TradeId): 'yes' | 'known' | 'level' | 'full' =>
    skillOf(trade) > 0 ? 'known' : host.level() < TRADE_LEVEL ? 'level' : !FREE.includes(trade) && chosen().length >= TRADES_MOST ? 'full' : 'yes';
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
    const now = Math.min(skill + (LEARNS[trade] ?? 1), SKILL_MOST);
    saved.skills[trade] = now;
    store();
    host.toast(`${TRADES[trade].name}: ${now}`);
    host.grown();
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
    // From the bar there is no greyed button to say why not, so it is said.
    if (!skillOf(recipe.trade)) return host.toast(`You have not learned ${TRADES[recipe.trade].name}`);
    if (skillOf(recipe.trade) < recipe.skill) return host.toast(`${ITEMS[recipe.makes].name} needs ${TRADES[recipe.trade].name} at ${recipe.skill}`);
    if (Object.entries(recipe.needs).some(([item, count]) => have(item) < count)) return host.toast(`You lack what ${ITEMS[recipe.makes].name} takes`);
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

  /** How many of a recipe the bag's things are enough for right now. */
  const enoughFor = (recipe: Recipe): number => Math.min(...Object.entries(recipe.needs).map(([item, count]) => Math.floor(have(item) / count)));
  /** A row of the window that can be carried onto the skill bar: there it is `id` (see `deed`). */
  function carried(row: HTMLElement, id: string): void {
    row.draggable = true;
    row.classList.add('trade-carried');
    row.addEventListener('dragstart', (event) => event.dataTransfer?.setData(CARRIED, id));
  }

  /**
   * The Trades window (Antonia, 2026-12-29: "make it left shows all trades, greyed out what u dont have, colored
   * what u have learned, with quests and skills and spells etc etc - all can be dragged into our macro bar"). On
   * the left stands every trade, the learned ones in colour with their skill; a click picks one. On the right is
   * the picked trade's page: what it is and where it is learned or worked, what it makes or gathers, the tasks
   * its teachers set, and for a learned one the way to give it up. A learned trade's page and whatever it can
   * make are carried onto the skill bar by dragging.
   */
  function draw(): void {
    if (panel.hidden) return;
    drawnAt = places();
    const part = (className: string, text: string): HTMLElement => {
      const made = document.createElement('span');
      made.className = className;
      made.textContent = text;
      return made;
    };
    const heading = (text: string): HTMLElement => Object.assign(document.createElement('li'), { className: 'trades-head', textContent: tr(text) });
    // Left: the rule of two, then every trade.
    const held = chosen();
    const rule = document.createElement('li');
    rule.className = 'trades-rule';
    rule.append(part('trades-rule-name', tr('Your trades')), part('trades-rule-count', `${held.length} / ${TRADES_MOST}`), part('trades-rule-line', tr('You may hold two trades at a time. Cooking and fishing do not count.')));
    if (held.length > TRADES_MOST) rule.append(part('trades-rule-line book-power', tr('You hold more than two from before this rule. You keep them, but can learn no other until you hold fewer than two.')));
    all.replaceChildren(rule, ...(Object.keys(TRADES) as TradeId[]).map((one) => {
      const item = document.createElement('li');
      const pick = document.createElement('button');
      pick.type = 'button';
      pick.className = skillOf(one) ? 'trade-pick' : 'trade-pick trade-unlearned';
      pick.setAttribute('aria-current', String(one === shown));
      pick.append(icon(TRADES[one].art, 'trade-pick-icon'), part('trade-pick-name', tr(TRADES[one].name)), part('trade-pick-skill', skillOf(one) ? `${skillOf(one)} / ${SKILL_MOST}` : tr('Not learned')));
      pick.addEventListener('click', () => {
        shown = one;
        parting = null;
        draw();
      });
      item.append(pick);
      return item;
    }));
    // Right: the picked trade's page.
    const id = shown, trade = TRADES[id], skill = skillOf(id), station = STATIONS[id], here = atWork(id);
    const rows: HTMLElement[] = [];
    const head = document.createElement('li');
    head.className = skill ? 'book-spell' : 'book-spell book-locked';
    head.append(
      icon(trade.art, 'book-icon'),
      part('book-name', tr(trade.name)),
      part('book-key', skill ? `${skill} / ${SKILL_MOST}` : ''),
      part('book-line', tr(trade.about)),
      part('book-line book-power', skill ? (station ? `${tr(station.where)}${here ? '' : ` · ${tr('Go there to make something')}`}` : '') : host.level() < TRADE_LEVEL ? tr(`Learned in Amberford from level ${TRADE_LEVEL}`) : ''),
      part('book-line', skill ? (FREE.includes(id) ? tr('Does not count towards your two trades') : '') : `${tr(host.folk() === 1 ? STARTS_HUMAN[id] : trade.start)}${FREE.includes(id) ? ` ${tr('Does not count towards your two trades')}.` : ''}`),
    );
    if (skill) carried(head, `trade:${id}`);
    rows.push(head);
    const recipes = RECIPES.filter((one) => one.trade === id);
    if (recipes.length) rows.push(heading('What it makes'));
    for (const recipe of recipes) {
      const able = skill >= recipe.skill;
      const enough = enoughFor(recipe) > 0;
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
      if (skill) carried(row, `make:${recipe.id}`);
      rows.push(row);
    }
    // What a gathering trade takes from the land, each kind once, by the skill it asks for.
    const found = NODES.filter((node) => node.trade === id).filter((node, at, list) => list.findIndex((one) => one.item === node.item) === at);
    if (found.length) rows.push(heading('What it gathers'));
    for (const node of found) {
      const row = document.createElement('li');
      row.className = skill >= node.skill ? 'book-spell recipe' : 'book-spell recipe book-locked';
      row.append(icon(node.item, 'book-icon'), part('book-name', tr(ITEMS[node.item].name)), part('book-key', tr(`Skill ${node.skill}`)), part('book-line', `${have(node.item)} ${tr('in your bag')}`));
      rows.push(row);
    }
    const tasks = host.tasks(id);
    if (tasks.length) rows.push(heading('Tasks'));
    for (const task of tasks) {
      const row = document.createElement('li');
      row.className = task.state === 'done' || task.state === 'locked' ? 'book-spell recipe book-locked' : 'book-spell recipe';
      row.append(icon('quests', 'book-icon'), part('book-name', tr(task.title)), part('book-key', tr(task.state === 'locked' && task.skill && skill < task.skill ? `Skill ${task.skill}` : { locked: 'Later', open: 'Not taken yet', active: 'Running', ready: 'Hand in', done: 'Done' }[task.state])), part('book-line', tr(`From ${task.from}`)));
      rows.push(row);
    }
    if (skill && recipes.length) rows.push(Object.assign(document.createElement('li'), { className: 'trades-hint', textContent: tr('Drag a picture onto your bar to make it from there.') }));
    if (skill && !FREE.includes(id)) {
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
    if (skill && id === 'runebinding') {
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
    skill: (trade) => skillOf(trade),
    canLearn,
    deed(id) {
      const [kind, what] = id.split(':');
      const recipe = kind === 'make' ? RECIPES.find((one) => one.id === what) : undefined;
      if (recipe) {
        return {
          name: ITEMS[recipe.makes].name,
          picture: recipe.makes,
          facts: () => [`Make it: ${TRADES[recipe.trade].name} ${recipe.skill}`, Object.entries(recipe.needs).map(([item, count]) => `${have(item)}/${count} ${tr(ITEMS[item].name)}`).join(' · '), STATIONS[recipe.trade]?.where ?? ''],
          count: () => enoughFor(recipe),
          use: () => make(recipe),
        };
      }
      if (kind !== 'trade' || !(what in TRADES)) return null;
      const trade = what as TradeId;
      return {
        name: TRADES[trade].name,
        picture: TRADES[trade].art,
        facts: () => [TRADES[trade].about, 'Opens its page in the Trades window.'],
        count: () => skillOf(trade),
        use() {
          shown = trade;
          panel.hidden = false;
          parting = null;
          draw();
        },
      };
    },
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
      // Linen comes off about seven in ten of those who wore it, for anybody who searches them, trade or no trade:
      // without it neither bandages nor a tailor's first pieces can be made, and it can be handed on or sold
      // (Antonia, 2026-12-29). Silk only comes off whole in a practised tailor's hands.
      if (cloth === 'spider-silk' ? skillOf('tailoring') < 25 : Math.random() >= LINEN_ODDS) return;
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
      shown = trade;
      panel.hidden = false;
      parting = null;
      draw();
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
