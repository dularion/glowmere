import { tr } from './lang.ts';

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
export type Carried = 'staff' | 'stick' | 'branch' | 'crosier' | 'arcane' | 'wand' | 'bow' | 'axe' | 'dagger' | 'sword' | 'mace' | 'shield';

export interface Item {
  name: string;
  /** Gear is worn, food is eaten in peace, a tonic works at once, spoils are only good for selling. */
  kind: 'gear' | 'food' | 'tonic' | 'spoils' | 'material' | 'tool';
  /** The picture it uses, where that is not the one named like the item. */
  art?: string;
  slot?: Slot;
  health?: number;
  /** Extra damage and mending, as a fraction: 0.05 is five percent. */
  might?: number;
  /** Health that food or a tonic gives back. */
  heals?: number;
  /** What a merchant pays for it. Buying costs three times as much. */
  worth: number;
  /** What else it does, as a line for its card. */
  note?: string;
  /** How a weapon shows on the figure: a staff beside it, a wand in the hand, a bow on the back. */
  carried?: Carried;
  /** The colour it gives the figure's clothes while it is worn: cloth for a tunic, leather for boots and wraps. */
  colour?: string;
}

export const ITEMS: Record<string, Item> = {
  'dewglass-charm': { name: 'Dewglass Charm', kind: 'gear', slot: 'charm', health: 15, worth: 6 },
  'lampwright-thimble': { name: "Lampwright's Thimble", kind: 'gear', slot: 'band', might: 0.05, worth: 6 },
  'thornhide-wraps': { name: 'Thornhide Wraps', kind: 'gear', slot: 'wraps', health: 20, worth: 8, colour: '#7a5230' },
  'bramble-sling': { name: 'Bramble Sling', kind: 'gear', slot: 'weapon', might: 0.08, worth: 8 },
  'ring-shard-pendant': { name: 'Ring-Shard Pendant', kind: 'gear', slot: 'charm', health: 30, worth: 12 },
  'humming-band': { name: 'Humming Band', kind: 'gear', slot: 'band', might: 0.1, worth: 12 },
  'reed-bow': { name: 'Reed Bow', kind: 'gear', slot: 'weapon', might: 0.06, worth: 9, note: 'Lets you shoot arrows.', carried: 'bow' },
  'webwood-staff': { name: 'Webwood Staff', kind: 'gear', slot: 'weapon', might: 0.15, worth: 30, carried: 'staff' },
  'silkweave-tunic': { name: 'Silkweave Tunic', kind: 'gear', slot: 'tunic', health: 35, worth: 24, colour: '#cfc6e2' },
  'reed-circlet': { name: 'Reed Circlet', kind: 'gear', slot: 'circlet', health: 10, worth: 6 },
  'dusk-mantle': { name: 'Dusk Mantle', kind: 'gear', slot: 'mantle', health: 15, worth: 8 },
  'weaver-gloves': { name: "Weaver's Gloves", kind: 'gear', slot: 'gloves', might: 0.03, worth: 6 },
  'cord-sash': { name: 'Cord Sash', kind: 'gear', slot: 'sash', health: 10, worth: 5 },
  'moss-leggings': { name: 'Moss Leggings', kind: 'gear', slot: 'leggings', health: 15, worth: 8 },
  'glow-lantern': { name: 'Glow Lantern', kind: 'gear', slot: 'offhand', might: 0.05, worth: 9 },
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
  'oak-staff': { name: 'Oak Staff', kind: 'gear', slot: 'weapon', might: 0.12, worth: 20, carried: 'staff' },
  'kings-edge': { name: "King's Edge", kind: 'gear', slot: 'weapon', might: 0.3, worth: 90, carried: 'sword', art: 'iron-sword' },
  'hollow-staff': { name: 'Hollowroot Staff', kind: 'gear', slot: 'weapon', might: 0.3, worth: 90, carried: 'staff', art: 'oak-staff' },
  'round-shield': { name: 'Round Shield', kind: 'gear', slot: 'offhand', health: 40, worth: 18, carried: 'shield' },
  'warden-shield': { name: "Warden's Shield", kind: 'gear', slot: 'offhand', health: 80, worth: 50, carried: 'shield', art: 'round-shield' },
  // Given by an innkeeper to whoever makes the inn their home.
  homestone: { name: 'Homestone', kind: 'tool', worth: 0, note: 'Click it to return to the inn you call home.', art: 'ring-shard-pendant' },
  // What each calling sets out with.
  'worn-sword': { name: 'Worn Sword', kind: 'gear', slot: 'weapon', might: 0.04, worth: 3, carried: 'sword', art: 'iron-sword' },
  'plank-shield': { name: 'Plank Shield', kind: 'gear', slot: 'offhand', health: 10, worth: 3, carried: 'shield', art: 'round-shield' },
  'pilgrim-staff': { name: "Pilgrim's Staff", kind: 'gear', slot: 'weapon', might: 0.04, worth: 3, carried: 'stick', art: 'oak-staff' },
  'worn-dagger': { name: 'Worn Dagger', kind: 'gear', slot: 'weapon', might: 0.04, worth: 3, carried: 'dagger', art: 'dagger' },
  // Armour.
  'leather-jerkin': { name: 'Leather Jerkin', kind: 'gear', slot: 'tunic', health: 30, worth: 16, colour: '#7a5230' },
  'hardened-jerkin': { name: 'Hardened Jerkin', kind: 'gear', slot: 'tunic', health: 48, worth: 30, colour: '#5c3c22', art: 'leather-jerkin' },
  'iron-cuirass': { name: 'Iron Cuirass', kind: 'gear', slot: 'tunic', health: 55, worth: 34, colour: '#8a9098' },
  'acolyte-robe': { name: "Acolyte's Robe", kind: 'gear', slot: 'tunic', health: 25, might: 0.05, worth: 22, colour: '#e8dcb8', art: 'cloth-robe' },
  'iron-helm': { name: 'Iron Helm', kind: 'gear', slot: 'circlet', health: 30, worth: 20 },
  'hooded-cloak': { name: 'Hooded Cloak', kind: 'gear', slot: 'mantle', health: 25, worth: 16 },
  'iron-greaves': { name: 'Iron Greaves', kind: 'gear', slot: 'leggings', health: 35, worth: 22 },
  'hide-leggings': { name: 'Hide Leggings', kind: 'gear', slot: 'leggings', health: 26, worth: 16, art: 'leather' },
  'leather-boots': { name: 'Leather Boots', kind: 'gear', slot: 'boots', health: 20, worth: 12, colour: '#6a4a30' },
  'iron-gauntlets': { name: 'Iron Gauntlets', kind: 'gear', slot: 'gloves', health: 25, worth: 18 },
  'leather-gloves': { name: 'Leather Gloves', kind: 'gear', slot: 'gloves', health: 12, might: 0.04, worth: 12 },
  'hide-wraps': { name: 'Hide Wraps', kind: 'gear', slot: 'wraps', health: 30, worth: 14, colour: '#6a4a30', art: 'leather-gloves' },
  'leather-belt': { name: 'Leather Belt', kind: 'gear', slot: 'sash', health: 20, worth: 10 },
  'silver-ring': { name: 'Silver Ring', kind: 'gear', slot: 'band', might: 0.12, worth: 26 },
  'amber-amulet': { name: 'Amber Amulet', kind: 'gear', slot: 'charm', health: 45, worth: 28, art: 'amulet' },
  // What the trades gather and make.
  'copper-ore': { name: 'Copper Ore', kind: 'material', worth: 2 },
  'iron-ore': { name: 'Iron Ore', kind: 'material', worth: 4 },
  'copper-bar': { name: 'Copper Bar', kind: 'material', worth: 6 },
  'iron-bar': { name: 'Iron Bar', kind: 'material', worth: 11 },
  'light-hide': { name: 'Light Hide', kind: 'material', worth: 3, art: 'hide' },
  'heavy-hide': { name: 'Heavy Hide', kind: 'material', worth: 7, art: 'hide' },
  leather: { name: 'Cured Leather', kind: 'material', worth: 8 },
  silverleaf: { name: 'Silverleaf', kind: 'material', worth: 2 },
  duskbloom: { name: 'Duskbloom', kind: 'material', worth: 4 },
  'empty-vial': { name: 'Empty Vial', kind: 'material', worth: 1 },
  'raw-trout': { name: 'Raw Trout', kind: 'material', worth: 2, art: 'raw-fish' },
  'raw-pike': { name: 'Raw Pike', kind: 'material', worth: 4, art: 'raw-fish' },
  'boar-meat': { name: 'Boar Meat', kind: 'material', worth: 2, art: 'raw-meat' },
  venison: { name: 'Venison', kind: 'material', worth: 3, art: 'raw-meat' },
  'hare-meat': { name: 'Hare Meat', kind: 'material', worth: 1, art: 'raw-meat' },
  'glade-tonic': { name: 'Glade Tonic', kind: 'tonic', heals: 90, worth: 4, art: 'green-potion' },
  'healing-draught': { name: 'Healing Draught', kind: 'tonic', heals: 160, worth: 8, art: 'red-potion' },
  'strong-draught': { name: 'Strong Draught', kind: 'tonic', heals: 300, worth: 16, art: 'blue-potion' },
  'roast-meat': { name: 'Roast Meat', kind: 'food', heals: 180, worth: 4 },
  'fish-stew': { name: 'Fish Stew', kind: 'food', heals: 280, worth: 7 },
  'farm-pie': { name: 'Hollowheel Pie', kind: 'food', heals: 220, worth: 5, art: 'pie' },
  'honey-loaf': { name: 'Honey Loaf', kind: 'food', heals: 130, worth: 2, art: 'forest-bread' },
  'mining-pick': { name: "Miner's Pick", kind: 'tool', worth: 5, note: 'Needed to break ore from a vein.', art: 'pickaxe' },
  'skinning-knife': { name: 'Skinning Knife', kind: 'tool', worth: 5, note: 'Needed to skin a fallen beast.' },
  'fishing-rod': { name: 'Fishing Rod', kind: 'tool', worth: 5, note: 'Needed to fish.' },
  // What the creatures of the road and the dungeons carry.
  'wolf-fang': { name: 'Wolf Fang', kind: 'spoils', worth: 5, art: 'fang' },
  'crow-feather': { name: 'Crow Feather', kind: 'spoils', worth: 3, art: 'feather' },
  'stolen-coin-purse': { name: 'Stolen Coin Purse', kind: 'spoils', worth: 9, art: 'coin-purse' },
  'river-clay': { name: 'River Clay', kind: 'spoils', worth: 3, art: 'clay' },
  'rat-tail': { name: 'Rat Tail', kind: 'spoils', worth: 5, art: 'bone' },
  'sludge-drop': { name: 'Sludge Drop', kind: 'spoils', worth: 6, art: 'clay' },
  'bat-wing': { name: 'Bat Wing', kind: 'spoils', worth: 5, art: 'feather' },
  'brute-key': { name: 'Rusty Cellar Key', kind: 'spoils', worth: 14, art: 'key' },
  'matron-fang': { name: "Matron's Fang", kind: 'spoils', worth: 40, art: 'fang' },
  'old-bone': { name: 'Old Bone', kind: 'spoils', worth: 6, art: 'bone' },
  'wisp-dust': { name: 'Wisp Dust', kind: 'spoils', worth: 8, art: 'root' },
  heartroot: { name: 'Heartroot', kind: 'spoils', worth: 8, art: 'root' },
  'warden-seal': { name: "Warden's Seal", kind: 'spoils', worth: 20, art: 'key' },
  'hollow-crown': { name: 'The Hollow Crown', kind: 'spoils', worth: 120, art: 'crown' },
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

/** A text in which every amount of glimmer shows the coin instead of the word: "8 glimmer" becomes 8 and a coin. */
export function withCoins(text: string): (string | HTMLImageElement)[] {
  return text.split(/(\d+) [Gg]limmer/).flatMap((part, i) => (i % 2 ? [`${part} `, icon('coin', 'coin-inline')] : part ? [part] : []));
}

/** How many different things fit in the bag; equal things share a place. */
export const BAG_SIZE = 24;
export const buyPrice = (id: string): number => ITEMS[id].worth * 3;

/** What an item is and does, as short lines for the card that shows while it is pointed at. */
export function itemFacts(id: string): string[] {
  const item = ITEMS[id];
  const slot = SLOTS.find((s) => s.slot === item.slot)?.label;
  return [
    item.kind === 'gear' ? `Gear · ${slot}` : item.kind === 'food' ? 'Food' : item.kind === 'tonic' ? 'Tonic' : item.kind === 'material' ? 'Material' : item.kind === 'tool' ? 'Tool' : 'Spoils',
    item.health ? `+${item.health} health` : '',
    item.might ? `+${Math.round(item.might * 100)}% damage and mending` : '',
    item.kind === 'food' ? `Restores ${item.heals} health over a few moments. Not while fighting.` : '',
    item.kind === 'tonic' ? `Restores ${item.heals} health at once.` : '',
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
}

/**
 * How each calling sets out, in the order of `choices.calling`: the colour of its clothes (a place in
 * `choices.tunic`) and what it carries. Mage red with a staff, warrior leather with sword and shield, priest white with a long
 * staff, rogue dark with a dagger.
 */
export const CALLING_KIT: { tunic: number; weapon?: string; offhand?: string }[] = [
  { tunic: 4, weapon: 'birch-wand' },
  { tunic: 5, weapon: 'worn-sword', offhand: 'plank-shield' },
  { tunic: 7, weapon: 'pilgrim-staff' },
  { tunic: 6, weapon: 'worn-dagger' },
];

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
  }

  /** Keeps the places in step with what is in the bag: a kind that is gone frees its place, a new kind takes the first free one. */
  private settle(): (string | null)[] {
    const places = Array.from({ length: BAG_SIZE }, (_, i) => this.saved.places?.[i] ?? null).map((id) => (id && this.saved.items.includes(id) ? id : null));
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
    if (from === to || !places[from] || to < 0 || to >= BAG_SIZE) return;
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
    return this.saved.items.includes(id) || this.stacks.length < BAG_SIZE;
  }

  /** What the worn gear adds up to. */
  get bonus(): { health: number; might: number } {
    const worn = Object.values(this.saved.worn).map((id) => ITEMS[id]);
    return { health: worn.reduce((sum, item) => sum + (item.health ?? 0), 0), might: worn.reduce((sum, item) => sum + (item.might ?? 0), 0) };
  }

  /** False when the bag is full. Coins always arrive. */
  add(id: string, coins = 0): boolean {
    const fits = this.fits(id);
    if (fits) this.saved.items.push(id);
    this.saved.coins += coins;
    if (coins > 0) this.onCoins();
    this.changed();
    return fits;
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

  takeOff(slot: Slot): void {
    const id = this.saved.worn[slot];
    if (!id || !this.fits(id)) return;
    delete this.saved.worn[slot];
    this.saved.items.push(id);
    this.changed();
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
    if (this.saved.coins < buyPrice(id) || !this.fits(id)) return false;
    this.saved.coins -= buyPrice(id);
    // Coins changing hands clink, whichever way they go.
    this.onCoins();
    this.saved.items.push(id);
    this.changed();
    return true;
  }
}
