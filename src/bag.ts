import { tr } from './lang.ts';
import { HERBS } from './herbs.ts';
import type { Cut, Garb } from './body.ts';
import type { FullHelm, Hat, Trappings } from './attire.ts';

/** Everything a player can carry, wear, eat, drink or sell, and the bag that holds it. */

export type Slot = 'circlet' | 'charm' | 'mantle' | 'tunic' | 'wraps' | 'gloves' | 'sash' | 'leggings' | 'boots' | 'band' | 'weapon' | 'offhand';
/** The gear slots and where they sit on the character sheet: left of the figure, right of it, or below. */
export const SLOTS: { slot: Slot; label: string; side: 'left' | 'right' | 'hands' }[] = [
  { slot: 'circlet', label: 'Circlet', side: 'left' },
  { slot: 'charm', label: 'Charm', side: 'left' },
  { slot: 'mantle', label: 'Mantle', side: 'left' },
  { slot: 'tunic', label: 'Tunic', side: 'left' },
  { slot: 'wraps', label: 'Wraps', side: 'left' },
  { slot: 'gloves', label: 'Gloves', side: 'right' },
  { slot: 'sash', label: 'Sash', side: 'right' },
  { slot: 'leggings', label: 'Leggings', side: 'right' },
  { slot: 'boots', label: 'Boots', side: 'right' },
  { slot: 'band', label: 'Band', side: 'right' },
  { slot: 'weapon', label: 'Weapon', side: 'hands' },
  { slot: 'offhand', label: 'Off hand', side: 'hands' },
];

/** How a weapon or a shield shows on the figure. */
export type Carried = 'staff' | 'stick' | 'branch' | 'crosier' | 'arcane' | 'wand' | 'bow' | 'axe' | 'dagger' | 'sword' | 'saber' | 'mace' | 'sling' | 'shield' | 'lantern';

/**
 * How good a thing is for its level, lowest first: the genre's ladder, shown by the colour of its name and of its
 * frame (grey, white, green, blue, purple, orange).
 */
export type Quality = 'poor' | 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export interface Item {
  name: string;
  /** Its quality, where it is not what `qualityOf` works out by itself. */
  quality?: Quality;
  /**
   * Gear is worn, food is eaten in peace, a tonic works at once, spoils are only good for selling. A scroll is read
   * and a gadget thrown, each once (`effect`); a rune is set on what is worn in one place (`fits`) and stays there.
   * A bag lies in one of the four fields beside the backpack and gives it more places (`room`).
   */
  kind: 'gear' | 'food' | 'tonic' | 'spoils' | 'material' | 'tool' | 'scroll' | 'gadget' | 'rune' | 'bag';
  /** The picture it uses, where that is not the one named like the item. */
  art?: string;
  slot?: Slot;
  health?: number;
  /** Extra damage and mending, as a fraction: 0.05 is five percent. */
  might?: number;
  /** Health that food or a tonic gives back. */
  heals?: number;
  /** What a scroll or a gadget does, and how strongly: seconds for a blessing, a guard, a slowing or a stun, damage for a burn. */
  effect?: 'bless' | 'guard' | 'slow' | 'stun' | 'burn';
  power?: number;
  /** The place whose gear a rune is set on. */
  fits?: Slot;
  /** How many more places the backpack has while this bag lies in one of the fields beside it. */
  room?: number;
  /** What a click on it in the bag says it does, where "drink it" would be wrong. */
  use?: string;
  /** What a merchant pays for it. Buying costs three times as much. */
  worth: number;
  /** What else it does, as a line for its card. */
  note?: string;
  /** How a weapon shows on the figure: a staff beside it, a wand in the hand, a bow on the back. */
  carried?: Carried;
  /**
   * The colour it has on the figure while it is worn: cloth for a tunic, a sash, a cloak or leggings, leather for
   * boots, wraps and gloves, metal for a ring, a circlet or a helm.
   */
  colour?: string;
  /** A piece for the head that is a helm, not a circlet: `true` is the open cap, a name one that covers the whole head (`FullHelm` in src/attire.ts). */
  helm?: boolean | FullHelm;
  /** A piece for the head that is a hat (`Hat` in src/attire.ts), and whether it comes with a patch over one eye. A piece with `patch` alone is the patch and nothing else. */
  hat?: Hat;
  patch?: boolean;
  /**
   * How a piece for the chest is cut (`Cut` in src/body.ts): a long-sleeved `shirt`, a `gown` with the long skirt
   * (a dress on a woman, a robe on a man), or armour of `leather`, `mail` or `plate`. Without it the piece is the
   * short tunic. On leggings one of the three armours makes them leg armour of that make.
   */
  cut?: Cut;
  /** Leggings with stripes of this colour down them. */
  stripe?: string;
  /** For a coat or a vest: the colour of the shirt under it (cream without). For any shirt, worn or under something: hoops of this colour round it. */
  under?: string;
  hoops?: string;
  /** A staff that looks its own: the colour of its wood and of the light in its stone. Without it a staff is plain grey-brown with a green stone. */
  make?: [wood: string, stone: string];
}

export const ITEMS: Record<string, Item> = {
  'dewglass-charm': { name: 'Dewglass Charm', kind: 'gear', slot: 'charm', health: 15, worth: 6, colour: '#8fe6dc' },
  'lampwright-thimble': { name: "Lampwright's Thimble", kind: 'gear', slot: 'band', might: 0.05, worth: 6, colour: '#c79a3e' },
  'thornhide-wraps': { name: 'Thornhide Wraps', kind: 'gear', slot: 'wraps', health: 20, worth: 8, colour: '#7a5230' },
  'bramble-sling': { name: 'Bramble Sling', kind: 'gear', slot: 'weapon', might: 0.08, worth: 8, carried: 'sling' },
  'ring-shard-pendant': { name: 'Ring-Shard Pendant', kind: 'gear', slot: 'charm', health: 30, worth: 12, colour: '#b9a8e6' },
  'humming-band': { name: 'Humming Band', kind: 'gear', slot: 'band', might: 0.1, worth: 12, colour: '#d9a93c' },
  'reed-bow': { name: 'Reed Bow', kind: 'gear', slot: 'weapon', might: 0.06, worth: 9, note: 'Lets you shoot arrows.', carried: 'bow' },
  'webwood-staff': { name: 'Webwood Staff', kind: 'gear', quality: 'rare', slot: 'weapon', might: 0.15, worth: 30, carried: 'staff', make: ['#b4b2a4', '#6ff0d0'] },
  // The same gift for those who fight with steel: a warrior's blade and a rogue's dagger, hilted in the same old wood.
  'webwood-blade': { name: 'Webwood Blade', kind: 'gear', quality: 'rare', slot: 'weapon', might: 0.15, worth: 30, carried: 'sword', art: 'iron-sword' },
  'webwood-dagger': { name: 'Webwood Dagger', kind: 'gear', quality: 'rare', slot: 'weapon', might: 0.15, worth: 30, carried: 'dagger', art: 'dagger' },
  'silkweave-tunic': { name: 'Silkweave Tunic', kind: 'gear', slot: 'tunic', health: 35, worth: 24, colour: '#cfc6e2' },
  'reed-circlet': { name: 'Reed Circlet', kind: 'gear', slot: 'circlet', health: 10, worth: 6, colour: '#8a9a52' },
  'dusk-mantle': { name: 'Dusk Mantle', kind: 'gear', slot: 'mantle', health: 15, worth: 8, colour: '#2f4470' },
  'weaver-gloves': { name: "Weaver's Gloves", kind: 'gear', slot: 'gloves', might: 0.03, worth: 6, colour: '#7a4e2c' },
  'cord-sash': { name: 'Cord Sash', kind: 'gear', slot: 'sash', health: 10, worth: 5, colour: '#73803a' },
  'moss-leggings': { name: 'Moss Leggings', kind: 'gear', slot: 'leggings', health: 15, worth: 8, colour: '#5e5c2b' },
  'glow-lantern': { name: 'Glow Lantern', kind: 'gear', slot: 'offhand', might: 0.05, worth: 9, carried: 'lantern' },
  'birch-wand': { name: 'Birch Wand', kind: 'gear', slot: 'weapon', might: 0.04, worth: 5, carried: 'branch' },
  'peddler-gloves': { name: "Peddler's Gloves", kind: 'gear', slot: 'wraps', health: 10, worth: 4, colour: '#6f6a8c' },
  // No colour of its own: it shows the cloth colour chosen for the character.
  'wanderer-tunic': { name: "Wanderer's Tunic", kind: 'gear', slot: 'tunic', health: 5, worth: 2 },
  'moss-tunic': { name: 'Moss Tunic', kind: 'gear', slot: 'tunic', health: 12, worth: 6, colour: '#5f7d3a' },
  'reed-boots': { name: 'Reed Boots', kind: 'gear', slot: 'boots', health: 8, worth: 5, colour: '#b3a25e' },
  'forest-bread': { name: 'Forest Bread', kind: 'food', heals: 60, worth: 1 },
  'willowpan-soup': { name: 'Willowpan Soup', kind: 'food', heals: 110, worth: 3 },
  'dew-tonic': { name: 'Dew Tonic', kind: 'tonic', heals: 45, worth: 2 },
  thorn: { name: 'Curled Thorn', kind: 'spoils', worth: 2 },
  'gloom-spore': { name: 'Gloom Spore', kind: 'spoils', worth: 4 },
  // Weapons and shields of Amberford.
  'iron-axe': { name: 'Iron Axe', kind: 'gear', slot: 'weapon', might: 0.12, worth: 20, carried: 'axe', art: 'war-axe' },
  'steel-axe': { name: 'Steel War Axe', kind: 'gear', slot: 'weapon', might: 0.2, worth: 46, carried: 'axe', art: 'war-axe' },
  'iron-dagger': { name: 'Iron Dagger', kind: 'gear', slot: 'weapon', might: 0.12, worth: 18, carried: 'dagger', art: 'dagger' },
  'fang-dagger': { name: 'Fang Dagger', kind: 'gear', slot: 'weapon', might: 0.2, worth: 44, carried: 'dagger', art: 'dagger' },
  'iron-sword': { name: 'Iron Sword', kind: 'gear', slot: 'weapon', might: 0.14, worth: 24, carried: 'sword' },
  'iron-mace': { name: 'Iron Mace', kind: 'gear', slot: 'weapon', might: 0.12, worth: 20, carried: 'mace' },
  // The last Keeper's staff, for the priest who has walked the whole vigil: pale wood bound in gold, a ring that holds a small light.
  // Pirate Cove: what its creatures leave, what its quests hand out for the work, and what they pay.
  'crab-claw': { name: 'Crab Claw', kind: 'spoils', worth: 6, art: 'fang' },
  'monkey-charm': { name: 'Monkey Charm', kind: 'spoils', worth: 7, art: 'amulet' },
  'parrot-feather': { name: 'Parrot Feather', kind: 'spoils', worth: 4, art: 'feather' },
  'redtide-coin': { name: 'Redtide Coin', kind: 'spoils', worth: 12, art: 'old-coin' },
  'drowned-locket': { name: 'Drowned Locket', kind: 'spoils', worth: 14, art: 'amulet' },
  'black-pearl': { name: 'Black Pearl', kind: 'spoils', worth: 40, art: 'moonstone' },
  'lamp-oil': { name: 'Lamp Oil', kind: 'tool', worth: 0, note: 'For the three beacon lamps on the headland by the Light.', art: 'empty-vial' },
  spyglass: { name: 'Spyglass', kind: 'tool', worth: 0, note: 'Lent by Liss Farwater, with threats. For the three lookouts.', art: 'star-chart' },
  spade: { name: 'Spade', kind: 'tool', worth: 0, note: 'For the three crosses on the chart.', art: 'delver-trowel' },
  'seed-cake': { name: 'Seed Cake', kind: 'tool', worth: 0, note: "For Old Maro's parrots, and for nothing else.", art: 'pie' },
  bananas: { name: 'Bananas', kind: 'tool', worth: 0, note: 'Six bunches, ripe. For the old grey monkey in the Chatter Grove.', art: 'forest-bread' },
  powder: { name: 'Powder Keg', kind: 'tool', worth: 0, note: 'Counted out by the spoon. For the three cannons of the Battery.', art: 'fire-pot' },
  'corsair-sash': { name: 'Corsair Sash', kind: 'gear', slot: 'sash', health: 40, might: 0.05, worth: 40, colour: '#a8382c', art: 'silk-sash' },
  'tidewalker-boots': { name: 'Tidewalker Boots', kind: 'gear', slot: 'boots', health: 44, worth: 40, colour: '#3f6a6a', art: 'leather-boots' },
  'reef-buckler': { name: 'Reef Buckler', kind: 'gear', slot: 'offhand', health: 110, worth: 60, carried: 'shield', art: 'round-shield' },
  'heron-cutlass': { name: 'Heron Cutlass', kind: 'gear', quality: 'rare', slot: 'weapon', might: 0.34, worth: 120, carried: 'saber', art: 'iron-sword' },
  'saltglass-ring': { name: 'Saltglass Ring', kind: 'gear', quality: 'rare', slot: 'band', might: 0.16, worth: 60, colour: '#7fe8d8', art: 'moonstone-ring' },
  'pearl-pendant': { name: 'Pearl Pendant', kind: 'gear', quality: 'rare', slot: 'charm', health: 80, might: 0.05, worth: 90, colour: '#4a4a66', art: 'moonstone-pendant' },
  // The Gathering in Pirate Cove (src/gathering.ts): what its quests hand out, and the ring at its end.
  'beetle-jar': { name: 'Beetle Jar', kind: 'tool', worth: 0, note: "Nettie Thimblewick's jar. For lantern beetles, and for holding up where the light is taken.", art: 'glow-lantern' },
  'four-banners': { name: 'Four Banners', kind: 'tool', worth: 0, note: 'The banners of the glade, the farms, the forge and the workshop. For the Landward Gate.', art: 'silk-bolt' },
  'compact-signet': { name: 'Signet of the Four', kind: 'gear', quality: 'rare', slot: 'band', might: 0.17, health: 40, worth: 90, colour: '#e8c060', art: 'garnet-ring' },
  // What the other callings earn at the end of their own lines, and what their quests hand out for the work.
  'emberglass-staff': { name: 'Emberglass Staff', kind: 'gear', quality: 'rare', slot: 'weapon', might: 0.26, worth: 90, carried: 'arcane', art: 'oak-staff' },
  oathblade: { name: 'Oathblade', kind: 'gear', quality: 'rare', slot: 'weapon', might: 0.26, worth: 90, carried: 'sword', art: 'iron-sword' },
  'nightglass-dagger': { name: 'Nightglass Dagger', kind: 'gear', quality: 'rare', slot: 'weapon', might: 0.26, worth: 90, carried: 'dagger', art: 'dagger' },
  'shadow-shroud': { name: 'Shadow Shroud', kind: 'gear', slot: 'mantle', health: 30, might: 0.04, worth: 30, colour: '#2c2a36', art: 'dusk-mantle' },
  'notched-blade': { name: 'Notched Blade', kind: 'tool', worth: 0, note: 'A practice sword notched like a saw. For Kest the weaponsmith.', art: 'iron-sword' },
  'forged-notices': { name: 'Forged Notices', kind: 'tool', worth: 0, note: 'Four notices in a careful hand. For the notice boards of Amberford.', art: 'parchment' },
  lockpicks: { name: 'Lockpicks', kind: 'tool', worth: 0, note: 'Lent by Nix. For the grave locks in the Root Barrow.', art: 'key' },
  'vigil-crosier': { name: 'Crosier of the Small Lights', kind: 'gear', quality: 'rare', slot: 'weapon', might: 0.26, worth: 90, carried: 'crosier', art: 'oak-staff' },
  'oak-staff': { name: 'Oak Staff', kind: 'gear', slot: 'weapon', might: 0.12, worth: 20, carried: 'staff', make: ['#7a5230', '#ffa23c'] },
  'kings-edge': { name: "King's Edge", kind: 'gear', quality: 'rare', slot: 'weapon', might: 0.3, worth: 90, carried: 'sword', art: 'iron-sword' },
  'hollow-staff': { name: 'Hollowroot Staff', kind: 'gear', quality: 'rare', slot: 'weapon', might: 0.3, worth: 90, carried: 'staff', art: 'oak-staff', make: ['#3a3340', '#8fb8ff'] },
  'round-shield': { name: 'Round Shield', kind: 'gear', slot: 'offhand', health: 40, worth: 18, carried: 'shield' },
  'warden-shield': { name: "Warden's Shield", kind: 'gear', quality: 'rare', slot: 'offhand', health: 80, worth: 50, carried: 'shield', art: 'round-shield' },
  // Given by an innkeeper to whoever makes the inn their home.
  homestone: { name: 'Homestone', kind: 'tool', worth: 0, note: 'Stand still for 3 seconds to return home: to your inn, or to the stone ring of the Dawnglade until an innkeeper has given you one.', art: 'ring-shard-pendant' },
  // What each calling sets out with.
  'worn-sword': { name: 'Worn Sword', kind: 'gear', slot: 'weapon', might: 0.04, worth: 3, carried: 'sword', art: 'iron-sword' },
  'plank-shield': { name: 'Plank Shield', kind: 'gear', slot: 'offhand', health: 10, worth: 3, carried: 'shield', art: 'round-shield' },
  'pilgrim-staff': { name: "Pilgrim's Staff", kind: 'gear', slot: 'weapon', might: 0.04, worth: 3, carried: 'stick', art: 'oak-staff' },
  'worn-dagger': { name: 'Worn Dagger', kind: 'gear', slot: 'weapon', might: 0.04, worth: 3, carried: 'dagger', art: 'dagger' },
  'rowan-staff': { name: 'Rowan Staff', kind: 'gear', slot: 'weapon', might: 0.04, worth: 3, carried: 'stick', art: 'oak-staff' },
  // Armour.
  'leather-jerkin': { name: 'Leather Jerkin', kind: 'gear', slot: 'tunic', health: 30, worth: 16, colour: '#7a5230', cut: 'leather' },
  'hardened-jerkin': { name: 'Hardened Jerkin', kind: 'gear', slot: 'tunic', health: 48, worth: 30, colour: '#5c3c22', art: 'leather-jerkin', cut: 'leather' },
  'iron-cuirass': { name: 'Iron Cuirass', kind: 'gear', slot: 'tunic', health: 55, worth: 34, colour: '#8a9098', cut: 'plate' },
  'acolyte-robe': { name: "Acolyte's Robe", kind: 'gear', slot: 'tunic', health: 25, might: 0.05, worth: 22, colour: '#e8dcb8', art: 'cloth-robe', cut: 'gown' },
  // Long sleeves (Antonia, 2026-12-29): a shirt, a dress and a mail shirt, sold in Amberford, Stagwall and Wheelbrook.
  'linen-shirt': { name: 'Linen Shirt', kind: 'gear', slot: 'tunic', health: 10, worth: 5, colour: '#e4dcc6', art: 'silkweave-tunic', cut: 'shirt' },
  'huntsman-shirt': { name: "Huntsman's Shirt", kind: 'gear', slot: 'tunic', health: 22, worth: 12, colour: '#4c5f38', art: 'moss-tunic', cut: 'shirt' },
  'festival-gown': { name: 'Festival Gown', kind: 'gear', slot: 'tunic', health: 14, might: 0.03, worth: 14, colour: '#8c2f4e', art: 'cloth-robe', cut: 'gown' },
  'mail-hauberk': { name: 'Mail Hauberk', kind: 'gear', slot: 'tunic', health: 44, worth: 26, colour: '#9a9ea6', art: 'iron-cuirass', cut: 'mail' },
  'iron-helm': { name: 'Iron Helm', kind: 'gear', slot: 'circlet', health: 30, worth: 20, colour: '#8a8f96', helm: true },
  // Helms that cover the whole head (Antonia, 2026-12-29), sold by the armourers of Amberford and Stagwall.
  'great-helm': { name: 'Great Helm', kind: 'gear', slot: 'circlet', health: 42, worth: 30, colour: '#8a8f96', helm: 'great', art: 'iron-helm' },
  'visored-helm': { name: 'Visored Helm', kind: 'gear', slot: 'circlet', health: 38, worth: 27, colour: '#949aa3', helm: 'visored', art: 'iron-helm' },
  // The pirates' outfit (Antonia, 2026-12-29: "add pirate outfits - with hat and eye patch and a bigger saber sword"), sold in Pirate Cove.
  'tricorn-hat': { name: 'Tricorn Hat', kind: 'gear', slot: 'circlet', health: 18, worth: 14, colour: '#2b2623', hat: 'tricorn', art: 'linen-hood' },
  'eye-patch': { name: 'Eye Patch', kind: 'gear', slot: 'circlet', might: 0.03, worth: 8, patch: true, art: 'linen-hood' },
  'corsair-hat': { name: "Corsair's Hat", kind: 'gear', slot: 'circlet', health: 26, might: 0.03, worth: 30, colour: '#4a1f1e', hat: 'tricorn', patch: true, art: 'linen-hood' },
  'buccaneer-coat': { name: 'Buccaneer Coat', kind: 'gear', slot: 'tunic', health: 28, worth: 20, colour: '#27364e', cut: 'coat', art: 'cloth-robe' },
  'captain-coat': { name: "Captain's Coat", kind: 'gear', slot: 'tunic', health: 40, might: 0.03, worth: 34, colour: '#7a2230', cut: 'coat', art: 'cloth-robe' },
  'striped-breeches': { name: 'Striped Breeches', kind: 'gear', slot: 'leggings', health: 18, worth: 12, colour: '#e6dfcc', stripe: '#a8382c', art: 'moss-leggings' },
  // Two more pirates' outfits (Antonia, 2026-12-29: "we should have two different ones. One maybe a little bit darker as well: darker pants, darker shirt"):
  // a deckhand's, with a hooped shirt and a head cloth, and the dark one of the Blackwater crews, a black vest over a dark shirt.
  'deckhand-shirt': { name: "Deckhand's Shirt", kind: 'gear', slot: 'tunic', health: 16, worth: 10, colour: '#e6dfcc', cut: 'shirt', hoops: '#2f4a7a', art: 'silkweave-tunic' },
  'deckhand-breeches': { name: "Deckhand's Breeches", kind: 'gear', slot: 'leggings', health: 14, worth: 9, colour: '#8a7650', art: 'moss-leggings' },
  'deckhand-bandana': { name: "Deckhand's Bandana", kind: 'gear', slot: 'circlet', health: 10, worth: 7, colour: '#a8281f', hat: 'bandana', art: 'linen-hood' },
  'blackwater-vest': { name: 'Blackwater Vest', kind: 'gear', slot: 'tunic', health: 34, might: 0.03, worth: 26, colour: '#2a2523', cut: 'vest', under: '#3d3e45', art: 'leather-jerkin' },
  'blackwater-breeches': { name: 'Blackwater Breeches', kind: 'gear', slot: 'leggings', health: 20, worth: 13, colour: '#26262c', stripe: '#3d2730', art: 'moss-leggings' },
  'blackwater-bandana': { name: 'Blackwater Bandana', kind: 'gear', slot: 'circlet', health: 12, might: 0.02, worth: 10, colour: '#1f1d1e', hat: 'bandana', art: 'linen-hood' },
  'boarding-saber': { name: 'Boarding Saber', kind: 'gear', slot: 'weapon', might: 0.3, worth: 80, carried: 'saber', art: 'iron-sword' },
  'duskwatch-helm': { name: 'Duskwatch Helm', kind: 'gear', slot: 'circlet', health: 46, worth: 38, colour: '#4c4a6c', helm: 'barbute', art: 'iron-helm' },
  'hooded-cloak': { name: 'Hooded Cloak', kind: 'gear', slot: 'mantle', health: 25, worth: 16, colour: '#55632f' },
  'iron-greaves': { name: 'Iron Greaves', kind: 'gear', slot: 'leggings', health: 35, worth: 22, colour: '#7c828a', cut: 'plate' },
  'hide-leggings': { name: 'Hide Leggings', kind: 'gear', slot: 'leggings', health: 26, worth: 16, art: 'leather', colour: '#6a4a30', cut: 'leather' },
  'leather-boots': { name: 'Leather Boots', kind: 'gear', slot: 'boots', health: 20, worth: 12, colour: '#6a4a30' },
  'iron-gauntlets': { name: 'Iron Gauntlets', kind: 'gear', slot: 'gloves', health: 25, worth: 18, colour: '#8c9098' },
  'leather-gloves': { name: 'Leather Gloves', kind: 'gear', slot: 'gloves', health: 12, might: 0.04, worth: 12, colour: '#4e4034' },
  'hide-wraps': { name: 'Hide Wraps', kind: 'gear', slot: 'wraps', health: 30, worth: 14, colour: '#6a4a30', art: 'leather-gloves' },
  'leather-belt': { name: 'Leather Belt', kind: 'gear', slot: 'sash', health: 20, worth: 10, colour: '#6a4326' },
  'silver-ring': { name: 'Silver Ring', kind: 'gear', slot: 'band', might: 0.12, worth: 26, colour: '#c8ccd2' },
  'amber-amulet': { name: 'Amber Amulet', kind: 'gear', slot: 'charm', health: 45, worth: 28, art: 'amulet', colour: '#e8a23c' },
  'moon-ink': { name: 'Moon Ink', kind: 'material', worth: 2, art: 'empty-vial' },
  'forge-coal': { name: 'Forge Coal', kind: 'material', worth: 1, art: 'iron-ore' },
  'mooncloth': { name: 'Mooncloth', kind: 'material', worth: 5, art: 'cloth-robe' },
  'coin-purse': { name: 'Embroidered Purse', kind: 'gear', slot: 'sash', health: 8, worth: 8, art: 'bag', colour: '#8a5a34' },
  'smoked-trout': { name: 'Smoked Trout', kind: 'food', heals: 58, worth: 3, art: 'raw-fish' },
  'petal-tea': { name: 'Moonpetal Tea', kind: 'food', heals: 40, worth: 2, art: 'dew-tonic' },
  // What the trades gather and make.
  'copper-ore': { name: 'Copper Ore', kind: 'material', worth: 2 },
  'iron-ore': { name: 'Iron Ore', kind: 'material', worth: 4 },
  'copper-bar': { name: 'Copper Bar', kind: 'material', worth: 6 },
  'iron-bar': { name: 'Iron Bar', kind: 'material', worth: 11 },
  'light-hide': { name: 'Light Hide', kind: 'material', worth: 3, art: 'hide' },
  'heavy-hide': { name: 'Heavy Hide', kind: 'material', worth: 7, art: 'hide' },
  leather: { name: 'Cured Leather', kind: 'material', worth: 8 },
  // Every herb there is (src/herbs.ts): silverleaf, duskbloom and the thirteen that came with them.
  ...Object.fromEntries(HERBS.map((herb): [string, Item] => [herb.id, { name: herb.name, kind: 'material', worth: herb.worth }])),
  'empty-vial': { name: 'Empty Vial', kind: 'material', worth: 1 },
  'raw-trout': { name: 'Raw Trout', kind: 'material', worth: 2, art: 'raw-fish' },
  'raw-pike': { name: 'Raw Pike', kind: 'material', worth: 4, art: 'raw-fish' },
  'boar-meat': { name: 'Boar Meat', kind: 'material', worth: 2, art: 'raw-meat' },
  venison: { name: 'Venison', kind: 'material', worth: 3, art: 'raw-meat' },
  'hare-meat': { name: 'Hare Meat', kind: 'material', worth: 1, art: 'raw-meat' },
  'glade-tonic': { name: 'Glade Tonic', kind: 'tonic', heals: 90, worth: 4, art: 'green-potion' },
  'healing-draught': { name: 'Healing Draught', kind: 'tonic', heals: 160, worth: 8, art: 'red-potion' },
  'strong-draught': { name: 'Strong Draught', kind: 'tonic', heals: 300, worth: 16, art: 'blue-potion' },
  // The alchemist's wider shelf (Antonia, 2026-12-29: "add way more potions"): four more that mend, three that give
  // strength for a while, two that harden the skin, and three flasks to throw. A drink with an `effect` works like
  // a scroll of that effect; a flask is a gadget.
  'lampwort-cordial': { name: 'Lampwort Cordial', kind: 'tonic', heals: 125, worth: 6 },
  'emberwarm-draught': { name: 'Emberwarm Draught', kind: 'tonic', heals: 230, worth: 12 },
  'tidewater-draught': { name: 'Tidewater Draught', kind: 'tonic', heals: 420, worth: 22 },
  'saltrose-restorative': { name: 'Saltrose Restorative', kind: 'tonic', heals: 560, worth: 30 },
  'lantern-elixir': { name: 'Lantern Elixir', kind: 'tonic', effect: 'bless', power: 60, worth: 7, note: 'Drink it: for a minute you strike and mend a fifth harder.' },
  'ember-elixir': { name: 'Ember Elixir', kind: 'tonic', effect: 'bless', power: 150, worth: 12, note: 'Drink it: for two and a half minutes you strike and mend a fifth harder.' },
  'tidefire-elixir': { name: 'Tidefire Elixir', kind: 'tonic', effect: 'bless', power: 300, worth: 24, note: 'Drink it: for five minutes you strike and mend a fifth harder.' },
  'wardleaf-draught': { name: 'Wardleaf Draught', kind: 'tonic', effect: 'guard', power: 8, worth: 8, note: 'Drink it: for 8 seconds blows hurt you far less.' },
  'saltskin-draught': { name: 'Saltskin Draught', kind: 'tonic', effect: 'guard', power: 14, worth: 18, note: 'Drink it: for 14 seconds blows hurt you far less.' },
  'thistlefire-flask': { name: 'Thistlefire Flask', kind: 'gadget', effect: 'burn', power: 130, worth: 11, note: 'Throw it: the flask bursts on the creature you have chosen and burns it.' },
  'brine-flask': { name: 'Brine Flask', kind: 'gadget', effect: 'slow', power: 8, worth: 14, note: 'Throw it: the creature you have chosen is slowed for 8 seconds.' },
  'dusk-smoke': { name: 'Dusk Smoke', kind: 'gadget', effect: 'stun', power: 4, worth: 18, note: 'Throw it: the creature you have chosen stands dazed for 4 seconds.' },
  'roast-meat': { name: 'Roast Meat', kind: 'food', heals: 180, worth: 4 },
  'fish-stew': { name: 'Fish Stew', kind: 'food', heals: 280, worth: 7 },
  'farm-pie': { name: 'Hollowheel Pie', kind: 'food', heals: 220, worth: 5, art: 'pie' },
  'honey-loaf': { name: 'Honey Loaf', kind: 'food', heals: 130, worth: 2, art: 'forest-bread' },
  'mining-pick': { name: "Miner's Pick", kind: 'tool', worth: 5, note: 'Needed to break ore from a vein.', art: 'pickaxe' },
  'skinning-knife': { name: 'Skinning Knife', kind: 'tool', worth: 5, note: 'Needed to skin a fallen beast.' },
  'fishing-rod': { name: 'Fishing Rod', kind: 'tool', worth: 5, note: 'Stand at any water and click it to fish, once you have learned fishing (from level 15).' },
  // What the creatures of the road and the dungeons carry.
  'wolf-fang': { name: 'Wolf Fang', kind: 'spoils', worth: 5, art: 'fang' },
  'troll-tooth': { name: 'Troll Tusk', kind: 'spoils', worth: 46, art: 'fang' },
  'harpy-feather': { name: 'Harpy Pinion', kind: 'spoils', worth: 7, art: 'feather' },
  'bear-claw': { name: 'Bear Claw', kind: 'spoils', worth: 9, art: 'fang' },
  'lurker-scale': { name: 'Lurker Scale', kind: 'spoils', worth: 8, art: 'hide' },
  'saber-fang': { name: 'Saber Fang', kind: 'spoils', worth: 4, art: 'fang' },
  'crow-feather': { name: 'Crow Feather', kind: 'spoils', worth: 3, art: 'feather' },
  'stolen-coin-purse': { name: 'Stolen Coin Purse', kind: 'spoils', worth: 9, art: 'coin-purse' },
  'river-clay': { name: 'River Clay', kind: 'spoils', worth: 3, art: 'clay' },
  'rat-tail': { name: 'Rat Tail', kind: 'spoils', worth: 5, art: 'bone' },
  // What the Sheaflands give and sell: plain things of wool, leather and horn, as farmers make them.
  'harvest-charm': { name: 'Harvest Charm', kind: 'gear', slot: 'charm', health: 15, worth: 6, colour: '#e0b84a', art: 'amulet' },
  'millers-band': { name: "Miller's Band", kind: 'gear', slot: 'band', might: 0.05, worth: 6, colour: '#cfc8b4', art: 'moonstone-ring' },
  'drover-wraps': { name: "Drover's Wraps", kind: 'gear', slot: 'wraps', health: 20, worth: 8, colour: '#8a6a42', art: 'leather' },
  'hedger-gloves': { name: "Hedger's Gloves", kind: 'gear', slot: 'gloves', health: 12, worth: 8, colour: '#6a5a3c', art: 'leather-gloves' },
  'watch-band': { name: 'Band of the Field Watch', kind: 'gear', slot: 'band', might: 0.1, worth: 12, colour: '#8a8f9a', art: 'moonstone-ring' },
  'watch-cloak': { name: 'Watch Cloak', kind: 'gear', slot: 'mantle', health: 15, worth: 8, colour: '#3c4a5c', art: 'dusk-mantle' },
  'lampkeeper-pendant': { name: "Lamp-keeper's Pendant", kind: 'gear', slot: 'charm', health: 25, might: 0.03, worth: 14, colour: '#b98cff', art: 'ring-shard-pendant' },
  'harvest-tunic': { name: 'Harvest Tunic', kind: 'gear', slot: 'tunic', health: 35, worth: 24, colour: '#c9a24a', art: 'cloth-robe' },
  'threshing-staff': { name: 'Threshing Staff', kind: 'gear', quality: 'rare', slot: 'weapon', might: 0.15, worth: 30, carried: 'staff', make: ['#8a6a42', '#ffd27a'], art: 'oak-staff' },
  'reaper-blade': { name: "Reaper's Blade", kind: 'gear', quality: 'rare', slot: 'weapon', might: 0.15, worth: 30, carried: 'sword', art: 'iron-sword' },
  'gleaner-knife': { name: "Gleaner's Knife", kind: 'gear', quality: 'rare', slot: 'weapon', might: 0.15, worth: 30, carried: 'dagger', art: 'dagger' },
  'homespun-tunic': { name: 'Homespun Tunic', kind: 'gear', slot: 'tunic', health: 12, worth: 6, colour: '#a8905a', art: 'cloth-robe' },
  'field-boots': { name: 'Field Boots', kind: 'gear', slot: 'boots', health: 8, worth: 5, colour: '#6a4a30', art: 'leather-boots' },
  'plough-belt': { name: 'Plough Belt', kind: 'gear', slot: 'sash', health: 10, worth: 5, colour: '#7a5a3a', art: 'silk-sash' },
  'drover-leggings': { name: "Drover's Leggings", kind: 'gear', slot: 'leggings', health: 15, worth: 8, colour: '#5a5040', art: 'leather' },
  'oat-loaf': { name: 'Oat Loaf', kind: 'food', heals: 60, worth: 1, art: 'forest-bread' },
  'harvest-pie': { name: 'Harvest Pie', kind: 'food', heals: 110, worth: 3, art: 'pie' },
  'apple-cider': { name: 'Apple Cider', kind: 'tonic', heals: 45, worth: 2, art: 'dew-tonic' },
  // From the creatures of the Sheaflands.
  'weevil-shell': { name: 'Weevil Shell', kind: 'spoils', worth: 2, art: 'clay' },
  'blighted-straw': { name: 'Blighted Straw', kind: 'spoils', worth: 4, art: 'root' },
  'magpie-feather-token': { name: 'Magpie Token', kind: 'spoils', worth: 5, art: 'feather' },
  'chewed-collar': { name: 'Chewed Collar', kind: 'spoils', worth: 4, art: 'leather' },
  'magpie-ring': { name: "Mother Magpie's Signet", kind: 'spoils', worth: 30, art: 'moonstone-ring' },
  'sludge-drop': { name: 'Sludge Drop', kind: 'spoils', worth: 6, art: 'clay' },
  'bat-wing': { name: 'Bat Wing', kind: 'spoils', worth: 5, art: 'feather' },
  'brute-key': { name: 'Rusty Cellar Key', kind: 'spoils', worth: 14, art: 'key' },
  'matron-fang': { name: "Matron's Fang", kind: 'spoils', worth: 40, art: 'fang' },
  'old-bone': { name: 'Old Bone', kind: 'spoils', worth: 6, art: 'bone' },
  'wisp-dust': { name: 'Wisp Dust', kind: 'spoils', worth: 8, art: 'root' },
  heartroot: { name: 'Heartroot', kind: 'spoils', worth: 8, art: 'root' },
  'warden-seal': { name: "Warden's Seal", kind: 'spoils', worth: 20, art: 'key' },
  'hollow-crown': { name: 'The Hollow Crown', kind: 'spoils', worth: 120, art: 'crown' },
  // Tailoring: cloth taken from those who wore it, woven into bolts and sewn into light gear.
  'linen-scrap': { name: 'Linen Scrap', kind: 'material', worth: 1 },
  'linen-bolt': { name: 'Bolt of Linen', kind: 'material', worth: 3 },
  'spider-silk': { name: 'Spider Silk', kind: 'material', worth: 4 },
  'silk-bolt': { name: 'Bolt of Silk', kind: 'material', worth: 9 },
  'linen-sash': { name: 'Linen Sash', kind: 'gear', slot: 'sash', health: 10, worth: 6 },
  'linen-wraps': { name: 'Linen Wraps', kind: 'gear', slot: 'wraps', health: 10, might: 0.02, worth: 8, colour: '#d8d2c0' },
  'linen-hood': { name: 'Linen Hood', kind: 'gear', slot: 'circlet', health: 14, might: 0.03, worth: 12 },
  'travel-mantle': { name: 'Travel Mantle', kind: 'gear', slot: 'mantle', health: 22, worth: 14 },
  'linen-robe': { name: 'Linen Robe', kind: 'gear', slot: 'tunic', health: 30, might: 0.04, worth: 18, colour: '#d8d2c0', cut: 'gown' },
  'silk-sash': { name: 'Silk Sash', kind: 'gear', slot: 'sash', health: 18, might: 0.04, worth: 22 },
  'silk-gloves': { name: 'Silk Gloves', kind: 'gear', slot: 'gloves', health: 16, might: 0.06, worth: 26 },
  'moonweave-robe': { name: 'Moonweave Robe', kind: 'gear', slot: 'tunic', health: 48, might: 0.08, worth: 40, colour: '#b9c4e6', cut: 'gown' },
  // Bandaging: dressings from the same cloth. They work at once, like a tonic.
  'linen-bandage': { name: 'Linen Bandage', kind: 'tonic', heals: 70, worth: 2, use: 'Click to bind your wounds.' },
  'leaf-poultice': { name: 'Leaf Poultice', kind: 'tonic', heals: 130, worth: 5, use: 'Click to bind your wounds.' },
  'dusk-dressing': { name: 'Duskbloom Dressing', kind: 'tonic', heals: 220, worth: 10, use: 'Click to bind your wounds.' },
  // Gemcutting: stones that come out of the veins with the ore, cut and set in rings and pendants.
  'rough-moonstone': { name: 'Rough Moonstone', kind: 'material', worth: 4 },
  moonstone: { name: 'Cut Moonstone', kind: 'material', worth: 9 },
  'rough-garnet': { name: 'Rough Garnet', kind: 'material', worth: 7 },
  garnet: { name: 'Cut Garnet', kind: 'material', worth: 15 },
  'copper-band': { name: 'Copper Band', kind: 'gear', slot: 'band', might: 0.05, worth: 8 },
  'moonstone-ring': { name: 'Moonstone Ring', kind: 'gear', slot: 'band', health: 10, might: 0.09, worth: 20 },
  'moonstone-pendant': { name: 'Moonstone Pendant', kind: 'gear', slot: 'charm', health: 36, worth: 22 },
  'garnet-ring': { name: 'Garnet Ring', kind: 'gear', slot: 'band', might: 0.13, worth: 34 },
  'garnet-amulet': { name: 'Garnet Amulet', kind: 'gear', slot: 'charm', health: 55, might: 0.04, worth: 44 },
  // Runebinding: gear is unbound into dust, and the dust bound into runes that are set on what is worn.
  'glimmer-dust': { name: 'Glimmer Dust', kind: 'material', worth: 3 },
  'vigour-rune': { name: 'Rune of Vigour', kind: 'rune', fits: 'tunic', health: 20, worth: 8 },
  'stride-rune': { name: 'Rune of the Long Stride', kind: 'rune', fits: 'boots', health: 14, worth: 8 },
  'deft-rune': { name: 'Rune of Deft Hands', kind: 'rune', fits: 'gloves', might: 0.03, worth: 12 },
  'edge-rune': { name: 'Rune of the Keen Edge', kind: 'rune', fits: 'weapon', might: 0.04, worth: 14 },
  'great-vigour-rune': { name: 'Great Rune of Vigour', kind: 'rune', fits: 'tunic', health: 40, worth: 26 },
  'great-edge-rune': { name: 'Great Rune of the Keen Edge', kind: 'rune', fits: 'weapon', might: 0.08, worth: 32 },
  // Scribing: ink from leaves, and scrolls that are read once.
  'leaf-ink': { name: 'Leaf Ink', kind: 'material', worth: 3 },
  parchment: { name: 'Parchment', kind: 'material', worth: 1 },
  'warding-scroll': { name: 'Scroll of Warding', kind: 'scroll', effect: 'guard', power: 12, worth: 6, note: 'Read it: for 12 seconds blows hurt you far less.' },
  'blessing-scroll': { name: 'Scroll of Blessing', kind: 'scroll', effect: 'bless', power: 60, worth: 9, note: 'Read it: for a minute you strike and mend a fifth harder.' },
  'long-blessing-scroll': { name: 'Scroll of the Long Blessing', kind: 'scroll', effect: 'bless', power: 300, worth: 20, note: 'Read it: for five minutes you strike and mend a fifth harder.' },
  // Tinkering: small works of copper, clay and spore, thrown at the creature you have chosen.
  'copper-cog': { name: 'Copper Cog', kind: 'material', worth: 2 },
  'spring-snare': { name: 'Spring Snare', kind: 'gadget', effect: 'slow', power: 5, worth: 5, note: 'Throw it: the creature you have chosen is slowed for 5 seconds.' },
  'flash-pot': { name: 'Flash Pot', kind: 'gadget', effect: 'stun', power: 2.5, worth: 8, note: 'Throw it: the creature you have chosen stands dazed for a moment.' },
  'fire-pot': { name: 'Fire Pot', kind: 'gadget', effect: 'burn', power: 90, worth: 10, note: 'Throw it: it bursts on the creature you have chosen and burns it.' },
  // Delving: what lies in the old ground, dug up shard by shard and pieced together.
  'delver-trowel': { name: "Delver's Trowel", kind: 'tool', worth: 5, note: 'Needed to dig where old things lie buried.' },
  'relic-shard': { name: 'Relic Shard', kind: 'material', worth: 3 },
  'old-coin': { name: 'Old Coin', kind: 'spoils', worth: 8 },
  'mended-urn': { name: 'Mended Urn', kind: 'spoils', worth: 30 },
  'barrow-seal': { name: 'Barrow Seal', kind: 'gear', slot: 'charm', health: 26, might: 0.03, worth: 24 },
  'star-chart': { name: 'Old Star Chart', kind: 'spoils', worth: 80 },
  // What the chiefs of four camps carry (src/beasts.ts, `chief`): each surely has one of its three pieces, two of
  // uncommon quality and one rare. They show other items' icons. Names are proposals.
  'tollhand-gloves': { name: "Toll-Taker's Gloves", kind: 'gear', slot: 'gloves', health: 22, might: 0.06, worth: 26, colour: '#3a2c22', art: 'leather-gloves' },
  'strongbox-belt': { name: 'Strongbox Belt', kind: 'gear', slot: 'sash', health: 32, might: 0.03, worth: 24, colour: '#5a4630', art: 'leather-belt' },
  // The Drovers' Road: the toll keeper's own ring, handed over when his tower is his again.
  'tollkeepers-signet': { name: "Tollkeeper's Signet", kind: 'gear', slot: 'band', health: 12, might: 0.08, worth: 24, colour: '#c79a3e', art: 'silver-ring' },
  // The Whitestair and the Brightseam Mine: what the Dimming's frost leaves, what the Night Shift carries, and what the valley hands out.
  'grey-rime': { name: 'Grey Rime', kind: 'spoils', worth: 6, art: 'root' },
  'gold-dust': { name: 'Pinch of Gold Dust', kind: 'spoils', worth: 14, art: 'coin-purse' },
  'kettle-mittens': { name: 'Kettle Mittens', kind: 'gear', slot: 'gloves', health: 12, worth: 8, colour: '#a8452f', art: 'leather-gloves' },
  'snowshoe-boots': { name: 'Snowshoe Boots', kind: 'gear', slot: 'boots', health: 12, worth: 8, colour: '#8a6f4c', art: 'leather-boots' },
  'hushwood-cloak': { name: 'Hushwood Cloak', kind: 'gear', slot: 'mantle', health: 15, worth: 8, colour: '#e3e7ec', art: 'dusk-mantle' },
  'trapper-wraps': { name: "Trapper's Wraps", kind: 'gear', slot: 'wraps', health: 20, worth: 8, colour: '#7a5f44', art: 'leather' },
  'assayer-charm': { name: "Assayer's Charm", kind: 'gear', slot: 'charm', health: 15, worth: 8, colour: '#d9b24a', art: 'amulet' },
  'brightseam-band': { name: 'Brightseam Band', kind: 'gear', slot: 'band', might: 0.05, worth: 8, colour: '#e0b84a', art: 'moonstone-ring' },
  'day-shift-jerkin': { name: 'Day Shift Jerkin', kind: 'gear', slot: 'tunic', health: 35, worth: 24, colour: '#6f5236', cut: 'leather', art: 'leather-jerkin' },
  'lampwick-pendant': { name: 'Lampwick Pendant', kind: 'gear', slot: 'charm', health: 25, might: 0.03, worth: 14, colour: '#ffd27a', art: 'ring-shard-pendant' },
  'tollhand-signet': { name: "Tollhand's Signet", kind: 'gear', quality: 'rare', slot: 'band', health: 16, might: 0.15, worth: 50, colour: '#c79a3e', art: 'silver-ring' },
  'tatterear-pelt': { name: "Tatter-Ear's Pelt", kind: 'gear', slot: 'mantle', health: 36, might: 0.03, worth: 28, colour: '#6a7684', art: 'travel-mantle' },
  'packleader-fang': { name: "Pack Leader's Fang", kind: 'gear', slot: 'charm', health: 30, might: 0.05, worth: 30, colour: '#e8e0c8', art: 'fang' },
  'greypad-boots': { name: 'Greypad Boots', kind: 'gear', quality: 'rare', slot: 'boots', health: 44, might: 0.05, worth: 50, colour: '#5c6470', art: 'leather-boots' },
  'keelhauler-belt': { name: "Keelhauler's Rope Belt", kind: 'gear', slot: 'sash', health: 52, might: 0.06, worth: 56, colour: '#b8a678', art: 'cord-sash' },
  'brack-seaboots': { name: "Brack's Sea Boots", kind: 'gear', slot: 'boots', health: 58, might: 0.04, worth: 56, colour: '#2b2622', art: 'leather-boots' },
  'deck-whistle': { name: 'Brass Deck Whistle', kind: 'gear', quality: 'rare', slot: 'charm', health: 70, might: 0.1, worth: 100, colour: '#d0a84a', art: 'amulet' },
  'nightpelt-mantle': { name: 'Nightpelt Mantle', kind: 'gear', slot: 'mantle', health: 60, might: 0.05, worth: 60, colour: '#2c2a36', art: 'dusk-mantle' },
  'shadehide-wraps': { name: 'Shade-Hide Wraps', kind: 'gear', slot: 'wraps', health: 40, might: 0.07, worth: 56, colour: '#33303e', art: 'thornhide-wraps' },
  'panther-eye': { name: "Panther's Eye", kind: 'gear', quality: 'rare', slot: 'band', health: 20, might: 0.19, worth: 100, colour: '#9fe8a0', art: 'moonstone-ring' },
  // Bags: each goes into one of the four fields beside the backpack by itself and gives it more places.
  'belt-pouch': { name: 'Belt Pouch', kind: 'bag', room: 4, worth: 8 },
  'traveller-satchel': { name: "Traveller's Satchel", kind: 'bag', room: 6, worth: 20 },
  'wayfarer-pack': { name: "Wayfarer's Pack", kind: 'bag', room: 8, worth: 45 },
  // The Wreckers' Hold (src/wreckers.ts), a dungeon: what its crew leaves, the piece each of its four keepers
  // carries (rare), what lies in the Wreck-King's hoard, and what the Light's keeper gives for him (epic, one for
  // each calling). They show other items' icons.
  'wreck-tally': { name: "Wrecker's Tally", kind: 'spoils', worth: 16, art: 'old-coin' },
  'tallymaster-coat': { name: "Quartermaster's Coat", kind: 'gear', quality: 'rare', slot: 'tunic', health: 78, might: 0.06, worth: 110, colour: '#1f3a3d', cut: 'coat', under: '#d8cfb8', art: 'cloth-robe' },
  'ledger-chain': { name: 'Ledger Chain', kind: 'gear', quality: 'rare', slot: 'charm', health: 96, might: 0.07, worth: 100, colour: '#c79a3e', art: 'moonstone-pendant' },
  'ironshell-buckler': { name: 'Ironshell Buckler', kind: 'gear', quality: 'rare', slot: 'offhand', health: 160, worth: 110, carried: 'shield', art: 'round-shield' },
  'pincer-gauntlets': { name: 'Pincer Gauntlets', kind: 'gear', quality: 'rare', slot: 'gloves', health: 44, might: 0.09, worth: 90, colour: '#55666a', art: 'leather-gloves' },
  'ironshell-greaves': { name: 'Ironshell Greaves', kind: 'gear', quality: 'rare', slot: 'leggings', health: 84, worth: 100, colour: '#4a5a5e', cut: 'plate', art: 'iron-greaves' },
  'deadeye-tricorn': { name: "Deadeye's Tricorn", kind: 'gear', quality: 'rare', slot: 'circlet', health: 52, might: 0.08, worth: 100, colour: '#26303a', hat: 'tricorn', art: 'linen-hood' },
  'reefshot-bracers': { name: 'Reefshot Bracers', kind: 'gear', quality: 'rare', slot: 'wraps', health: 30, might: 0.1, worth: 90, colour: '#3a2c22', art: 'thornhide-wraps' },
  'false-light': { name: 'False Light', kind: 'gear', quality: 'rare', slot: 'offhand', health: 30, might: 0.15, worth: 110, carried: 'lantern', colour: '#ffb060', note: 'It has drowned ships. Now it lights your way.', art: 'glow-lantern' },
  'wreck-king-mantle': { name: "Wreck-King's Mantle", kind: 'gear', quality: 'rare', slot: 'mantle', health: 88, might: 0.07, worth: 130, colour: '#3b2f4a', art: 'dusk-mantle' },
  'drowned-crown-ring': { name: 'Ring of the Drowned Crown', kind: 'gear', quality: 'rare', slot: 'band', health: 30, might: 0.21, worth: 130, colour: '#c8b068', art: 'garnet-ring' },
  'salvage-sack': { name: "Salvager's Sack", kind: 'bag', quality: 'rare', room: 10, worth: 80, art: 'wayfarer-pack' },
  // What the bosun of the Grey Heron may carry, in her hold on the Wreck Strand (src/belowdecks.ts): one of these three, as often as any keeper outside a dungeon carries a piece. Names are proposals.
  'last-watch-lantern': { name: "The Last Watch's Lantern", kind: 'gear', quality: 'rare', slot: 'offhand', health: 28, might: 0.14, worth: 110, carried: 'lantern', colour: '#ff9648', note: 'It burned in a dead ship for years and never asked for oil.', art: 'glow-lantern' },
  'bosun-tricorn': { name: "Bosun Marrow's Tricorn", kind: 'gear', quality: 'rare', slot: 'circlet', health: 50, might: 0.08, worth: 100, colour: '#3a2a26', hat: 'tricorn', art: 'linen-hood' },
  'heron-watch-ring': { name: 'Ring of the Last Watch', kind: 'gear', quality: 'rare', slot: 'band', health: 22, might: 0.2, worth: 110, colour: '#9fb4c8', art: 'silver-ring' },
  'stormglass-staff': { name: 'Stormglass Staff', kind: 'gear', quality: 'epic', slot: 'weapon', health: 60, might: 0.48, worth: 260, carried: 'staff', make: ['#2b3440', '#8fd8ff'], art: 'webwood-staff' },
  reefbreaker: { name: 'Reefbreaker', kind: 'gear', quality: 'epic', slot: 'weapon', health: 60, might: 0.48, worth: 260, carried: 'saber', art: 'iron-sword' },
  'keepers-crook': { name: "Keeper's Crook", kind: 'gear', quality: 'epic', slot: 'weapon', health: 60, might: 0.48, worth: 260, carried: 'crosier', art: 'oak-staff' },
  'wreckers-whisper': { name: "Wrecker's Whisper", kind: 'gear', quality: 'epic', slot: 'weapon', health: 60, might: 0.48, worth: 260, carried: 'dagger', art: 'dagger' },
  // The Howling Wilds (src/wilds.ts), the jungle dungeon: what its beasts leave, the piece each of its four keepers
  // carries (rare), what lies in the Thunderback's nest, and what is given for him (epic, a chest piece for each
  // calling). They show other items' icons.
  'howler-tooth': { name: "Howler's Tooth", kind: 'spoils', worth: 14, art: 'fang' },
  'viper-fang': { name: 'Viper Fang', kind: 'spoils', worth: 14, art: 'fang' },
  'scorpion-sting': { name: 'Scorpion Sting', kind: 'spoils', worth: 16, art: 'fang' },
  'coilskin-sash': { name: 'Coilskin Sash', kind: 'gear', quality: 'rare', slot: 'sash', health: 62, might: 0.07, worth: 90, colour: '#3f6a4a', art: 'silk-sash' },
  'serpent-eye': { name: "Serpent's Eye", kind: 'gear', quality: 'rare', slot: 'charm', health: 88, might: 0.08, worth: 100, colour: '#ffb347', art: 'moonstone-pendant' },
  'stingtail-dirk': { name: 'Stingtail Dirk', kind: 'gear', quality: 'rare', slot: 'weapon', health: 20, might: 0.36, worth: 120, carried: 'dagger', art: 'dagger' },
  'chitin-greaves': { name: 'Chitin Greaves', kind: 'gear', quality: 'rare', slot: 'leggings', health: 80, worth: 100, colour: '#3a3040', cut: 'plate', art: 'iron-greaves' },
  'howler-mask': { name: "Howler's Mask", kind: 'gear', quality: 'rare', slot: 'circlet', health: 50, might: 0.08, worth: 100, colour: '#d8d0b8', helm: true, art: 'iron-helm' },
  'whitefur-mantle': { name: 'Whitefur Mantle', kind: 'gear', quality: 'rare', slot: 'mantle', health: 82, might: 0.06, worth: 120, colour: '#e8e0d0', art: 'dusk-mantle' },
  'thunderback-fists': { name: "Thunderback's Fists", kind: 'gear', quality: 'rare', slot: 'gloves', health: 46, might: 0.11, worth: 120, colour: '#2a2628', art: 'leather-gloves' },
  'silverback-signet': { name: 'Silverback Signet', kind: 'gear', quality: 'rare', slot: 'band', health: 30, might: 0.21, worth: 130, colour: '#b8bcc0', art: 'garnet-ring' },
  'vinewoven-pack': { name: 'Vinewoven Pack', kind: 'bag', quality: 'rare', room: 10, worth: 80, art: 'wayfarer-pack' },
  'canopy-robe': { name: 'Robe of the Green Dark', kind: 'gear', quality: 'epic', slot: 'tunic', health: 120, might: 0.13, worth: 240, colour: '#2f6a4a', cut: 'gown', art: 'cloth-robe' },
  'thunderback-harness': { name: 'Thunderback Harness', kind: 'gear', quality: 'epic', slot: 'tunic', health: 185, might: 0.07, worth: 240, colour: '#55585a', cut: 'plate', art: 'iron-cuirass' },
  'wildheart-vestment': { name: 'Wildheart Vestment', kind: 'gear', quality: 'epic', slot: 'tunic', health: 130, might: 0.12, worth: 240, colour: '#e6dfc0', cut: 'gown', art: 'cloth-robe' },
  'prowler-hide': { name: "Prowler's Hide", kind: 'gear', quality: 'epic', slot: 'tunic', health: 145, might: 0.1, worth: 240, colour: '#3a2f22', cut: 'leather', art: 'leather-jerkin' },
  // The Tangle (src/tangle.ts, src/tangleplan.ts): what its creatures carry, what its quests hand out and ask
  // for, and the three pieces of the smugglers' captain. Names are proposals; the gear shows other items' icons.
  'chitin-plate': { name: 'Chitin Plate', kind: 'spoils', worth: 16, art: 'hide' },
  'venom-sac': { name: 'Venom Sac', kind: 'spoils', worth: 15, art: 'fang' },
  'smugglers-token': { name: "Smuggler's Token", kind: 'spoils', worth: 14, art: 'old-coin' },
  'dimmed-vine': { name: 'Dimmed Vine', kind: 'spoils', worth: 12, art: 'root' },
  'bright-feather': { name: 'Bright Feather', kind: 'spoils', worth: 9, art: 'feather' },
  'charcoal-and-paper': { name: 'Charcoal and Paper', kind: 'tool', worth: 0, note: 'For taking rubbings of the carved stones. For Yarrow Finch.', art: 'parchment' },
  'blasting-charge': { name: 'Blasting Charges', kind: 'tool', worth: 0, note: "Dwarven charges on a slow fuse, for the scorpions' burrows. For Dagny Flintbraid.", art: 'spring-snare' },
  'gnomish-sextant': { name: 'Gnomish Sextant', kind: 'tool', worth: 0, note: 'For taking bearings from the Old Lookout. For Odwin Brassbutton.', art: 'amulet' },
  'chitin-cuirass': { name: 'Chitin Cuirass', kind: 'gear', slot: 'tunic', health: 96, might: 0.03, worth: 70, colour: '#b89a62', cut: 'plate', art: 'iron-cuirass' },
  'lookout-band': { name: "Lookout's Band", kind: 'gear', slot: 'band', health: 24, might: 0.12, worth: 60, colour: '#d0a84a', art: 'silver-ring' },
  'poolglass-pendant': { name: 'Poolglass Pendant', kind: 'gear', slot: 'charm', health: 64, might: 0.06, worth: 64, colour: '#7fd0d8', art: 'moonstone-pendant' },
  'wardens-keystone': { name: "Warden's Keystone", kind: 'gear', quality: 'rare', slot: 'charm', health: 96, might: 0.1, worth: 120, colour: '#9a8cff', art: 'garnet-amulet' },
  'oilskin-mantle': { name: 'Oilskin Mantle', kind: 'gear', slot: 'mantle', health: 66, might: 0.05, worth: 62, colour: '#2f3a34', art: 'dusk-mantle' },
  'bannerguard-sash': { name: "Bannerguard's Sash", kind: 'gear', slot: 'sash', health: 56, might: 0.06, worth: 58, colour: '#c9a23e', art: 'silk-sash' },
  'blackwake-coat': { name: "Blackwake's Coat", kind: 'gear', slot: 'tunic', health: 84, might: 0.06, worth: 76, colour: '#1f2226', cut: 'coat', under: '#7a2230', art: 'cloth-robe' },
  'blackwake-cutlass': { name: "Blackwake's Cutlass", kind: 'gear', slot: 'weapon', might: 0.38, worth: 110, carried: 'saber', art: 'iron-sword' },
  'smugglers-compass': { name: "Smuggler's Compass", kind: 'gear', quality: 'rare', slot: 'charm', health: 82, might: 0.11, worth: 120, colour: '#d0a84a', art: 'amulet' },
  // Vinegloom and the Sunken Watch (src/gloomplan.ts, 2026-12-30): what its creatures carry, what its quests hand
  // out, the pieces of the orcs' warchief and of the pirates' captain. Names are proposals; the pictures are other items'.
  'notched-tusk': { name: 'Notched Tusk', kind: 'spoils', worth: 16, art: 'fang' },
  'watch-leaf': { name: 'Bronze Watch Leaf', kind: 'spoils', worth: 18, art: 'old-coin' },
  'gull-doubloon': { name: 'Tarnished Doubloon', kind: 'spoils', worth: 20, art: 'old-coin' },
  'watch-heart': { name: 'The Heart of the Watch', kind: 'tool', worth: 0, note: 'Warm in the hand. It belongs in its setting on the hill of the Pale Watch. For Sylen Ashreed.', art: 'amulet' },
  'stakewright-gloves': { name: "Stakewright's Gloves", kind: 'gear', slot: 'gloves', health: 54, might: 0.05, worth: 60, colour: '#5a4636', art: 'leather-gloves' },
  'staveholt-cloak': { name: 'Staveholt Watch Cloak', kind: 'gear', slot: 'mantle', health: 78, might: 0.05, worth: 70, colour: '#343a38', art: 'dusk-mantle' },
  'ashpelt-wraps': { name: 'Ashpelt Wraps', kind: 'gear', slot: 'wraps', health: 60, might: 0.05, worth: 64, colour: '#55555a', art: 'thornhide-wraps' },
  'tor-feather-charm': { name: 'Tor Feather Charm', kind: 'gear', slot: 'charm', health: 74, might: 0.07, worth: 72, colour: '#8a8690', art: 'amulet' },
  'old-rows-band': { name: 'Band of the Old Rows', kind: 'gear', slot: 'band', health: 28, might: 0.14, worth: 70, colour: '#b9c6d0', art: 'silver-ring' },
  'stillmere-sash': { name: 'Stillmere Sash', kind: 'gear', slot: 'sash', health: 64, might: 0.07, worth: 66, colour: '#2f4046', art: 'silk-sash' },
  'cinder-warbelt': { name: 'Cindertusk War Belt', kind: 'gear', slot: 'sash', health: 70, might: 0.07, worth: 84, colour: '#7c2c22', art: 'silk-sash' },
  'dromm-maul': { name: "Dromm's Maul", kind: 'gear', slot: 'weapon', might: 0.44, worth: 124, carried: 'mace', art: 'war-axe' },
  'warchief-tusk-ring': { name: "Warchief's Tusk Ring", kind: 'gear', quality: 'rare', slot: 'band', health: 30, might: 0.22, worth: 130, colour: '#d9d2bc', art: 'garnet-ring' },
  'oakum-coat': { name: "Captain Oakum's Coat", kind: 'gear', quality: 'rare', slot: 'tunic', health: 124, might: 0.08, worth: 150, colour: '#2a3038', cut: 'coat', under: '#b9984a', art: 'cloth-robe' },
  'gilded-gull-cutlass': { name: "The Gilded Gull's Cutlass", kind: 'gear', quality: 'rare', slot: 'weapon', might: 0.5, worth: 160, carried: 'saber', art: 'iron-sword' },
  'oakum-hat': { name: "Oakum's Great Hat", kind: 'gear', quality: 'rare', slot: 'circlet', health: 62, might: 0.09, worth: 140, colour: '#23262c', hat: 'tricorn', art: 'linen-hood' },
  'watch-heart-shard': { name: "Shard of the Watch's Heart", kind: 'gear', quality: 'rare', slot: 'charm', health: 112, might: 0.11, worth: 160, colour: '#ffb85a', note: 'A splinter the Heart left in your hand when it went back into its setting. It keeps a little of its warmth.', art: 'ring-shard-pendant' },
};

/** The painted picture of an item, or of anything else in public/icons. */
/** Pictures that were recoloured for this player, such as the starting tunic in the character's own colour. */
const tinted = new Map<string, string>();

/** Recolours an item's picture: its light parts take the colour, its dark background stays. Calls back when it is ready. */
export function tintIcon(name: string, colour: string, done: () => void): void {
  const picture = new Image();
  picture.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = picture.width;
    canvas.height = picture.height;
    const pen = canvas.getContext('2d');
    if (!pen) return;
    pen.drawImage(picture, 0, 0);
    pen.globalCompositeOperation = 'multiply';
    pen.fillStyle = colour;
    pen.fillRect(0, 0, canvas.width, canvas.height);
    // A little of the original back on top, so folds and highlights keep their light.
    pen.globalCompositeOperation = 'soft-light';
    pen.drawImage(picture, 0, 0);
    tinted.set(name, canvas.toDataURL('image/png'));
    done();
  };
  picture.src = `${import.meta.env.BASE_URL}icons/${name}.png`;
}

export function icon(name: string, className: string): HTMLImageElement {
  const img = document.createElement('img');
  img.className = className;
  img.src = tinted.get(name) ?? `${import.meta.env.BASE_URL}icons/${ITEMS[name]?.art ?? name}.png`;
  img.alt = '';
  return img;
}

/**
 * Money is one number, counted in copper, and is shown as coins (Antonia, 2026-12-29: "coins should turn into
 * silver and gold, like conversion"): a hundred copper make one silver, a hundred silver one gold. The texts
 * still write an amount as "N glimmer"; wherever one is put on the screen it turns into its coins.
 */
export const COINS: { metal: string; worth: number; art: string }[] = [
  { metal: 'gold', worth: 10_000, art: 'coin' },
  { metal: 'silver', worth: 100, art: 'coin-silver' },
  { metal: 'copper', worth: 1, art: 'coin-copper' },
];
/** An amount of money as its coins, the largest first: a number and a coin for each metal there is some of. Nothing at all is a nought in copper. */
export function coinsOf(amount: number): (string | HTMLImageElement)[] {
  let left = Math.max(Math.floor(amount), 0);
  const parts: (string | HTMLImageElement)[] = [];
  for (const coin of COINS) {
    const count = Math.floor(left / coin.worth);
    left -= count * coin.worth;
    if (count === 0 && (coin.worth > 1 || parts.length)) continue;
    const picture = icon(coin.art, 'coin-inline');
    picture.alt = tr(coin.metal);
    parts.push(`${parts.length ? ' ' : ''}${count} `, picture);
  }
  return parts;
}
/** A text in which every amount of glimmer shows as coins instead of the word: "108 glimmer" becomes one silver and eight copper. */
export function withCoins(text: string): (string | HTMLImageElement)[] {
  // Glimmer dust is a thing and no money.
  return text.split(/(\d+) [Gg]limmer(?!\w| dust)/).flatMap((part, i) => (i % 2 ? coinsOf(Number(part)) : part ? [part] : []));
}

/** How many different things fit in the backpack itself; equal things share a place. Bags in the fields beside it add theirs. */
export const BAG_SIZE = 24;
/** The fields beside the backpack: one bag each. */
export const BAG_FIELDS = 4;
/** What a thing dragged out of the bag is called while it is carried: the skill bar reads its id under this name. */
export const CARRIED = 'application/x-glowmere-thing';
/**
 * What stands on the skill bar beside the skills: a thing of the bag that is used as it is, or a deed of the
 * game's that is no thing: making something of a trade (`make:<recipe>`), opening a trade's page
 * (`trade:<trade>`). The bar shows its picture and its count, greyed at nought, and uses it on a click or a key.
 */
export interface Deed {
  name: string;
  picture: string;
  facts(): string[];
  count(): number;
  use(): void;
}
/**
 * What a click on a thing does that is used as it is, in the bag and from a place of the skill bar; nothing for a
 * thing that is not used that way (gear, runes, materials, spoils).
 */
export function useOf(id: string): string | null {
  const item = ITEMS[id];
  if (!item) return null;
  if (id === 'homestone') return 'Return home (3 second cast).';
  if (id === 'fishing-rod') return 'Click to cast your line into the water you stand at.';
  if (item.kind === 'scroll') return 'Click to read it.';
  if (item.kind === 'gadget') return 'Click to throw it at the creature you have chosen.';
  if (item.kind === 'tonic') return item.use ?? 'Click to drink it.';
  if (item.kind === 'food') return 'Click to eat it.';
  return null;
}
export const buyPrice = (id: string): number => ITEMS[id].worth * 3;

/** Gear that sells for no more than this is plain: what a character sets out with. */
const PLAIN_WORTH = 5;

/** Whether some merchant sells a thing. The bag knows no people: the game says so once they are known (src/main.ts). */
let sold: (id: string) => boolean = () => false;
export function merchantsSell(rule: (id: string) => boolean): void {
  sold = rule;
}

/**
 * How good a thing is. Its own `quality` where it names one (the pieces at the end of a long line are rare, a
 * dungeon's last reward is epic); else by what it is and where it comes from. What is only good for selling is
 * poor. What any merchant sells is common, however useful: it can simply be bought. Of the rest, gear that gives
 * something is uncommon (what quests hand out, what the trades make, what is found), and so is what a trade makes
 * to be read, thrown, set on gear or drunk for its effect. Everything else is common: materials, food, tools,
 * plain tonics, bags, plain gear.
 */
export function qualityOf(id: string): Quality {
  const item = ITEMS[id];
  if (!item) return 'common';
  if (item.quality) return item.quality;
  if (item.kind === 'spoils') return 'poor';
  if (sold(id)) return 'common';
  if (item.kind === 'gear') return (item.health || item.might) && item.worth > PLAIN_WORTH ? 'uncommon' : 'common';
  if (item.kind === 'rune' || item.kind === 'scroll' || item.kind === 'gadget' || (item.kind === 'tonic' && item.effect)) return 'uncommon';
  return 'common';
}

/**
 * The classes that show a thing's quality (`.quality` rules in src/style.css): on a name its colour, on a tile its
 * frame. Nothing for a common thing, which looks as things always did.
 */
export function qualityClass(id: string): string {
  const quality = qualityOf(id);
  return quality === 'common' ? '' : `quality quality-${quality}`;
}

/** Marks an element (a name, a tile, a row) as showing this thing, and hands it back. */
export function showQuality<Shown extends Element>(element: Shown, id: string): Shown {
  const look = qualityClass(id);
  if (look) element.classList.add(...look.split(' '));
  return element;
}

/** What an item is and does, as short lines for the card that shows while it is pointed at. */
export function itemFacts(id: string): string[] {
  const item = ITEMS[id];
  const slot = SLOTS.find((s) => s.slot === item.slot)?.label;
  return [
    item.kind === 'gear' ? `Gear · ${slot}` : item.kind === 'food' ? 'Food' : item.kind === 'tonic' ? (item.use ? 'Dressing' : 'Tonic') : item.kind === 'material' ? 'Material' : item.kind === 'tool' ? 'Tool'
      : item.kind === 'scroll' ? 'Scroll' : item.kind === 'gadget' ? 'Gadget' : item.kind === 'rune' ? `Rune · ${SLOTS.find((s) => s.slot === item.fits)?.label}` : item.kind === 'bag' ? 'Bag' : 'Spoils',
    item.kind === 'rune' ? 'Set it on what you wear there. It stays until another rune takes its place.' : '',
    item.kind === 'bag' ? `${item.room} more places in your backpack` : '',
    item.health ? `+${item.health} health` : '',
    item.might ? `+${Math.round(item.might * 100)}% damage and mending` : '',
    item.kind === 'food' ? `Restores ${item.heals} health over a few moments. Not while fighting.` : '',
    item.kind === 'tonic' && item.heals ? `Restores ${item.heals} health at once.` : '',
    item.note ?? '',
    item.kind === 'spoils' ? 'A merchant will buy this.' : '',
    `Sells for ${item.worth} glimmer`,
  ]
    .filter(Boolean)
    .map(tr);
}

/** The one line that says what an item does, for reward lists. */
export function itemLine(id: string): string {
  return itemFacts(id).slice(1, -1).join(', ');
}

interface Saved {
  coins: number;
  items: string[];
  worn: Partial<Record<Slot, string>>;
  /** Whether the starting tunic has been handed out. */
  kit?: boolean;
  /** The treasure chests this character has opened. */
  chests?: string[];
  /** Which kind of thing lies in which place of the bag. A place stays where it is when another one empties. */
  places?: (string | null)[];
  /** The rune set on each place of the gear. It belongs to the place, not to the piece worn there. */
  runes?: Partial<Record<Slot, string>>;
  /** How worn each kind of gear this character owns is, from 0 (as new) to 1 (broken). Pieces of one kind share it. */
  wear?: Record<string, number>;
  /** The bag that lies in each of the fields beside the backpack. */
  bags?: (string | null)[];
}

/**
 * How fast gear wears: the weapon with every blow struck, one worn piece with every bite taken, everything worn
 * with every fall. And what a merchant asks for mending a piece that is quite broken, as a share of what it sells for.
 */
const SCUFF = { strike: 0.0015, bite: 0.006, fall: 0.1 };
const REPAIR = 1.2;

/**
 * How each calling sets out, in the order of `choices.calling`: the colour of its clothes (a place in
 * `choices.tunic`) and what it carries. Mage red with a staff, warrior leather with sword and shield, priest white with a long
 * staff, rogue dark with a dagger, druid moss green with a staff cut in the forest.
 */
export const CALLING_KIT: { tunic: number; weapon?: string; offhand?: string }[] = [
  { tunic: 4, weapon: 'birch-wand' },
  { tunic: 5, weapon: 'worn-sword', offhand: 'plank-shield' },
  { tunic: 7, weapon: 'pilgrim-staff' },
  { tunic: 6, weapon: 'worn-dagger' },
  { tunic: 1, weapon: 'rowan-staff' },
];

/** How worn gear shows on a figure: what is painted on its clothes, what it carries, and the pieces that are shapes of their own. */
export interface Attire {
  garb: Garb;
  /** The colour of the charm round the neck. */
  charm?: string;
  carried: Carried | null;
  shield: boolean;
  trappings: Trappings;
}

/** Puts everything a figure wears on it: the painted clothes, the charm, what it carries, and the shapes of their own. */
export function clothe(figure: { charm(colour: string | undefined): void; dress(garb: Garb): void; wield(carried: Carried | null, shield: boolean): void; adorn(trappings: Trappings): void }, attire: Attire): void {
  figure.charm(attire.charm);
  figure.dress(attire.garb);
  figure.wield(attire.carried, attire.shield);
  figure.adorn(attire.trappings);
}

/** The colour a worn piece shows in when its item names none: plain linen, leather, wool, brass, silver. */
const PLAIN: Partial<Record<Slot, string>> = { sash: '#9a8a66', gloves: '#6a5a48', mantle: '#4a4f6a', circlet: '#c9a94e', band: '#d9a93c', charm: '#cfd6e6' };

/** What a figure that wears this shows: every worn piece that can be seen is in it, so nothing is worn unseen. */
export function attireOf(worn: Readonly<Partial<Record<Slot, string>>>): Attire {
  const item = (slot: Slot): Item | undefined => ITEMS[worn[slot] ?? ''];
  const colour = (slot: Slot): string | undefined => (item(slot) ? item(slot)!.colour ?? PLAIN[slot] : undefined);
  const offhand = item('offhand')?.carried;
  const carried = item('weapon')?.carried ?? null;
  // How the chest piece is cut, and whether the leggings are armour (a shirt or a gown is no make of leggings).
  const cut = item('tunic')?.cut, legs = item('leggings')?.cut;
  return {
    garb: { tunic: colour('tunic'), boots: colour('boots'), wraps: colour('wraps'), sash: colour('sash'), gloves: colour('gloves'), leggings: colour('leggings'), cut, legs: legs === 'leather' || legs === 'mail' || legs === 'plate' ? legs : undefined, stripe: item('leggings')?.stripe, under: item('tunic')?.under, hoops: item('tunic')?.hoops },
    charm: colour('charm'),
    carried: carried === 'shield' || carried === 'lantern' ? null : carried,
    shield: offhand === 'shield',
    trappings: { mantle: colour('mantle'), band: colour('band'), circlet: colour('circlet'), helm: item('circlet')?.helm, lantern: offhand === 'lantern' ? (item('offhand')?.colour ?? true) : false, staff: item('weapon')?.make, pauldrons: cut === 'plate' ? colour('tunic') : undefined, hat: item('circlet')?.hat, patch: item('circlet')?.patch },
  };
}

/**
 * Whether a player wants their helm drawn (Antonia, 2026-12-29: "whether or not a player wants to render a helmet
 * should be a setting in game settings"). Kept on the device; the switch is on the Menu's Gameplay page.
 */
const HELM_KEY = 'glimmerholt.helm';
export const helmShown = (): boolean => localStorage.getItem(HELM_KEY) !== '0';
export const showHelm = (on: boolean): void => localStorage.setItem(HELM_KEY, on ? '1' : '0');
/**
 * What of the worn gear a player shows: without the helm when they have switched it off. The helm is still worn
 * and still counts; it is only left out of what the figure shows, here and in the other players' games.
 */
export function shownOf<Worn extends Readonly<Partial<Record<Slot, string>>>>(worn: Worn): Worn {
  // A hat goes the way of a helm; a patch over the eye alone stays.
  const head = ITEMS[worn.circlet ?? ''];
  if (helmShown() || !(head?.helm || head?.hat)) return worn;
  return { ...worn, circlet: undefined };
}

/** What is worn, as the one short line the other players' games are told: the item of each gear slot, in the order of `SLOTS`. */
export const gearLine = (worn: Readonly<Partial<Record<Slot, string>>>): string => SLOTS.map(({ slot }) => worn[slot] ?? '').join('|');
/** And back: what such a line says is worn. Items this game does not know are left out. */
export function wornFrom(line: string): Partial<Record<Slot, string>> {
  const ids = line.split('|');
  const worn: Partial<Record<Slot, string>> = {};
  SLOTS.forEach(({ slot }, i) => {
    if (ids[i] && ITEMS[ids[i]]?.slot === slot) worn[slot] = ids[i];
  });
  return worn;
}

export class Bag {
  private saved: Saved = { coins: 0, items: [], worn: {} };

  constructor(
    private readonly key: string,
    private readonly onChange: () => void,
    /** Told whenever glimmer comes in: picked up, paid out or earned by selling. */
    private readonly onCoins: () => void = () => {},
    /** What the character's calling carries from the start. */
    kit: { weapon?: string; offhand?: string } = {},
  ) {
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
      if (parsed && typeof parsed === 'object' && 'items' in parsed && 'coins' in parsed && 'worn' in parsed) {
        const loaded = parsed as Saved;
        // Items that no longer exist are dropped, so an old save cannot break the bag.
        this.saved = {
          coins: Number(loaded.coins) || 0,
          items: loaded.items.filter((id) => id in ITEMS),
          worn: Object.fromEntries(Object.entries(loaded.worn).filter(([slot, id]) => id in ITEMS && ITEMS[id].slot === slot)),
          kit: loaded.kit === true,
          chests: Array.isArray(loaded.chests) ? loaded.chests.filter((id) => typeof id === 'string') : [],
          places: Array.isArray(loaded.places) ? loaded.places.map((id) => (typeof id === 'string' ? id : null)) : undefined,
          runes: Object.fromEntries(Object.entries(loaded.runes ?? {}).filter(([slot, id]) => ITEMS[id]?.fits === slot)),
          wear: Object.fromEntries(Object.entries(loaded.wear ?? {}).filter(([id, worn]) => ITEMS[id]?.kind === 'gear' && typeof worn === 'number' && worn > 0).map(([id, worn]) => [id, Math.min(worn, 1)])),
          bags: Array.from({ length: BAG_FIELDS }, (_, i) => (Array.isArray(loaded.bags) && ITEMS[loaded.bags[i] ?? '']?.kind === 'bag' ? loaded.bags[i] : null)),
        };
      }
    } catch {
      // unreadable bag: start empty
    }
    // Everyone sets out in a plain tunic of their own colour. It is handed out once, also to a character from before it existed.
    if (!this.saved.kit) {
      this.saved.kit = true;
      if (this.saved.worn.tunic) this.saved.items.push('wanderer-tunic');
      else this.saved.worn.tunic = 'wanderer-tunic';
      for (const slot of ['weapon', 'offhand'] as const) {
        const id = kit[slot];
        if (!id) continue;
        if (this.saved.worn[slot]) this.saved.items.push(id);
        else this.saved.worn[slot] = id;
      }
      localStorage.setItem(key, JSON.stringify(this.saved));
    }
    // Everyone carries a homestone from their first day. A character from before that is handed one as well.
    if (!this.saved.items.includes('homestone')) {
      this.saved.items.push('homestone');
      localStorage.setItem(key, JSON.stringify(this.saved));
    }
  }

  /** Keeps the places in step with what is in the bag: a kind that is gone frees its place, a new kind takes the first free one. */
  private settle(): (string | null)[] {
    const places = Array.from({ length: this.size }, (_, i) => this.saved.places?.[i] ?? null).map((id) => (id && this.saved.items.includes(id) ? id : null));
    for (const id of this.saved.items) {
      if (places.includes(id)) continue;
      const free = places.indexOf(null);
      if (free >= 0) places[free] = id;
    }
    this.saved.places = places;
    return places;
  }

  /** The bag's places as they lie: what is in each, and how many, or nothing. */
  get places(): ({ id: string; count: number } | null)[] {
    return this.settle().map((id) => (id ? { id, count: this.saved.items.filter((item) => item === id).length } : null));
  }

  /** Puts what lies in one place into another; what lay there goes the other way. */
  move(from: number, to: number): void {
    const places = this.settle();
    if (from === to || !places[from] || to < 0 || to >= places.length) return;
    [places[from], places[to]] = [places[to], places[from]];
    this.changed();
  }

  private changed(): void {
    this.settle();
    localStorage.setItem(this.key, JSON.stringify(this.saved));
    this.onChange();
  }

  get coins(): number {
    return this.saved.coins;
  }
  get worn(): Readonly<Partial<Record<Slot, string>>> {
    return this.saved.worn;
  }

  /** The bag's places in the order things were first picked up: what lies there, and how many. */
  get stacks(): { id: string; count: number }[] {
    const stacks: { id: string; count: number }[] = [];
    for (const id of this.saved.items) {
      const stack = stacks.find((s) => s.id === id);
      if (stack) stack.count++;
      else stacks.push({ id, count: 1 });
    }
    return stacks;
  }

  private fits(id: string): boolean {
    return this.saved.items.includes(id) || this.stacks.length < this.size;
  }

  /** Whether one more of a thing would find room: asked before something is taken that is then gone for everyone. */
  room(id: string): boolean {
    return this.fits(id);
  }

  /** The bag in each of the fields beside the backpack, or nothing. */
  get bags(): (string | null)[] {
    return Array.from({ length: BAG_FIELDS }, (_, i) => this.saved.bags?.[i] ?? null);
  }

  /** How many places the backpack has: its own and those of the bags beside it. */
  get size(): number {
    return BAG_SIZE + this.bags.reduce((sum, id) => sum + (id ? (ITEMS[id].room ?? 0) : 0), 0);
  }

  /** Lays a bag into the first free field beside the backpack. False when it is no bag or no field is free. */
  private stow(id: string): boolean {
    const free = ITEMS[id]?.kind === 'bag' ? this.bags.indexOf(null) : -1;
    if (free < 0) return false;
    this.saved.bags = this.bags.map((one, i) => (i === free ? id : one));
    return true;
  }

  /**
   * A bag from the backpack goes into a field beside it: a free one, or in place of the smallest bag there when
   * that one holds less, which then lies in the backpack instead. False when neither is so.
   */
  carry(id: string): boolean {
    if (ITEMS[id]?.kind !== 'bag' || !this.saved.items.includes(id)) return false;
    if (this.stow(id)) this.take(id);
    else {
      const fields = this.bags as string[];
      const least = fields.reduce((best, one, i) => ((ITEMS[one].room ?? 0) < (ITEMS[fields[best]].room ?? 0) ? i : best), 0);
      if ((ITEMS[fields[least]].room ?? 0) >= (ITEMS[id].room ?? 0)) return false;
      this.take(id);
      this.saved.items.push(fields[least]);
      this.saved.bags = fields.map((one, i) => (i === least ? id : one));
    }
    this.changed();
    return true;
  }

  /** Takes the bag out of a field and puts it into the backpack. False while the places that would be left do not hold everything, the bag included. */
  unpack(field: number): boolean {
    const id = this.bags[field];
    if (!id) return false;
    const kinds = this.stacks.length + (this.saved.items.includes(id) ? 0 : 1);
    if (kinds > this.size - (ITEMS[id].room ?? 0)) return false;
    this.saved.bags = this.bags.map((one, i) => (i === field ? null : one));
    this.saved.items.push(id);
    this.changed();
    return true;
  }

  /** What the worn gear adds up to. */
  get bonus(): { health: number; might: number } {
    // A rune counts while something is worn in its place.
    // What is broken gives nothing, and neither does a rune on it, until a merchant has repaired it.
    const sound = (slot: string): boolean => !!this.saved.worn[slot as Slot] && this.condition(this.saved.worn[slot as Slot] as string) > 0;
    const runes = Object.entries(this.saved.runes ?? {}).filter(([slot]) => sound(slot)).map(([, id]) => ITEMS[id]);
    const worn = [...Object.entries(this.saved.worn).filter(([slot]) => sound(slot)).map(([, id]) => ITEMS[id]), ...runes];
    return { health: worn.reduce((sum, item) => sum + (item.health ?? 0), 0), might: worn.reduce((sum, item) => sum + (item.might ?? 0), 0) };
  }

  /** How sound a piece of gear is, from 1 (as new) down to 0 (broken). */
  condition(id: string): number {
    return 1 - (this.saved.wear?.[id] ?? 0);
  }

  /**
   * Gear wears: the weapon a little with every blow struck, one worn piece with every bite taken, everything worn a
   * tenth with every fall. A piece worn down to nothing is broken and gives nothing until a merchant has repaired
   * it. Gives back what broke just now. The panels are told only when a piece has lost another twentieth or has
   * broken, not at every blow.
   */
  scuff(how: keyof typeof SCUFF): string[] {
    const worn = Object.entries(this.saved.worn) as [Slot, string][];
    const armour = worn.filter(([slot]) => slot !== 'weapon');
    const hit = how === 'fall' ? worn : how === 'strike' ? worn.filter(([slot]) => slot === 'weapon') : armour.length ? [armour[Math.floor(Math.random() * armour.length)]] : [];
    const broke: string[] = [];
    let tell = false;
    for (const [, id] of hit) {
      const before = this.saved.wear?.[id] ?? 0;
      if (before >= 1) continue;
      const after = Math.min(before + SCUFF[how], 1);
      this.saved.wear = { ...this.saved.wear, [id]: after };
      if (after >= 1) broke.push(ITEMS[id].name);
      if (after >= 1 || Math.floor(after * 20) !== Math.floor(before * 20)) tell = true;
    }
    if (tell) this.changed();
    return broke;
  }

  /** What a merchant asks for repairing everything this character owns, worn or in the bag. Nought when all is sound. */
  get repairCost(): number {
    const owned = new Set([...this.saved.items, ...Object.values(this.saved.worn)]);
    return Object.entries(this.saved.wear ?? {}).reduce((sum, [id, worn]) => sum + (owned.has(id) && worn >= 0.005 ? Math.max(Math.ceil(ITEMS[id].worth * worn * REPAIR), 1) : 0), 0);
  }

  /** Has a merchant repair everything. False when there is nothing to repair or the glimmer does not reach. */
  repair(): boolean {
    const cost = this.repairCost;
    if (cost <= 0 || this.saved.coins < cost) return false;
    this.saved.coins -= cost;
    this.saved.wear = {};
    this.changed();
    return true;
  }

  /** One thing becomes another where it is, in the bag or worn: for a gift that turned out wrong for its owner. */
  exchange(from: string, to: string): boolean {
    let found = false;
    this.saved.items = this.saved.items.map((id) => (id === from ? ((found = true), to) : id));
    for (const [slot, id] of Object.entries(this.saved.worn) as [Slot, string][]) {
      if (id !== from || ITEMS[to]?.slot !== slot) continue;
      this.saved.worn[slot] = to;
      found = true;
    }
    if (found) this.changed();
    return found;
  }

  /**
   * What comes in takes its own place where it has one, however it was come by: found, given, made, handed over or
   * bought (Antonia, 2026-12-29, and of buying on 2026-12-30: "gathering something that I haven't yet equipped
   * should auto-equip"). A bag goes into a free field beside the backpack; a piece of gear is put on, and shows on
   * the figure, while nothing is worn in its place. What is worn already stays on: changing it is the player's own
   * choice. False when the thing has to lie in the backpack.
   */
  private placed(id: string): boolean {
    if (this.stow(id)) return true;
    const slot = ITEMS[id]?.kind === 'gear' ? ITEMS[id].slot : undefined;
    if (!slot || this.saved.worn[slot]) return false;
    this.saved.worn[slot] = id;
    return true;
  }

  /** False when the bag is full. Coins always arrive. */
  add(id: string, coins = 0): boolean {
    let taken = this.placed(id);
    if (!taken && this.fits(id)) {
      this.saved.items.push(id);
      taken = true;
    }
    this.saved.coins += coins;
    if (coins > 0) this.onCoins();
    this.changed();
    return taken;
  }

  earn(coins: number): void {
    this.saved.coins += coins;
    if (coins > 0) this.onCoins();
    this.changed();
  }

  /** Whether this character has already opened a treasure chest, and the note that it now has. */
  opened(chest: string): boolean {
    return this.saved.chests?.includes(chest) ?? false;
  }

  open(chest: string): void {
    this.saved.chests = [...(this.saved.chests ?? []), chest];
    this.changed();
  }

  /** Takes one of an item out of the bag. False when there is none. */
  private take(id: string): boolean {
    const index = this.saved.items.indexOf(id);
    if (index < 0) return false;
    this.saved.items.splice(index, 1);
    return true;
  }

  /** Puts a piece of gear from the bag on; what was worn in that slot goes back into the bag. */
  wear(id: string): void {
    const slot = ITEMS[id]?.slot;
    if (!slot || !this.take(id)) return;
    const before = this.saved.worn[slot];
    if (before) this.saved.items.push(before);
    this.saved.worn[slot] = id;
    this.changed();
  }

  /** The rune set on each place of the gear. */
  get runes(): Partial<Record<Slot, string>> {
    return { ...this.saved.runes };
  }

  /** Sets a rune from the bag on what is worn in its place; a rune that was there is lost. False when nothing is worn there. */
  bind(id: string): boolean {
    const slot = ITEMS[id]?.fits;
    if (!slot || !this.saved.worn[slot] || !this.take(id)) return false;
    this.saved.runes = { ...this.saved.runes, [slot]: id };
    this.changed();
    return true;
  }

  takeOff(slot: Slot): void {
    const id = this.saved.worn[slot];
    if (!id || !this.fits(id)) return;
    delete this.saved.worn[slot];
    this.saved.items.push(id);
    this.changed();
  }

  /** Whether one of an item lies in the bag. */
  holds(id: string): boolean {
    return this.saved.items.includes(id);
  }

  /** Uses up one of an item, e.g. bread that was eaten. */
  /** Takes one of an item out of the bag for good. False when there was none. */
  spend(id: string): boolean {
    if (!this.take(id)) return false;
    this.changed();
    return true;
  }

  sell(id: string): void {
    if (!this.take(id)) return;
    this.saved.coins += ITEMS[id].worth;
    this.onCoins();
    this.changed();
  }

  /** False when the coins or the room in the bag do not suffice. */
  buy(id: string): boolean {
    if (this.saved.coins < buyPrice(id)) return false;
    // What has a place of its own goes straight there; anything else needs room in the backpack.
    if (!this.placed(id)) {
      if (!this.fits(id)) return false;
      this.saved.items.push(id);
    }
    this.saved.coins -= buyPrice(id);
    // Coins changing hands clink, whichever way they go.
    this.onCoins();
    this.changed();
    return true;
  }
}
