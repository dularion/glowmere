import { ITEMS, icon, type Bag } from './bag.ts';
import { BARROW, CELLARS, inLand } from './lands.ts';
import { tr } from './lang.ts';

/**
 * The trades of Amberford. Four gather (mining, herbalism, skinning, fishing) and four make things out of what
 * was gathered (blacksmithing, alchemy, leatherworking, cooking). A trade is learned from its teacher once the
 * character has reached level 15. Herbalism and alchemy are not simply taught: their teachers hand them over at
 * the end of a row of tasks (a quest with `teaches`). A skill grows from 1 to 100 by using it, and better veins, herbs and recipes
 * ask for more skill.
 */

export type TradeId = 'mining' | 'smithing' | 'herbalism' | 'alchemy' | 'skinning' | 'leatherworking' | 'fishing' | 'cooking';
export const TRADE_LEVEL = 15;
const SKILL_MOST = 100;

export const TRADES: Record<TradeId, { name: string; art: string; tool?: string; about: string; earned?: true }> = {
  mining: { name: 'Mining', art: 'pickaxe', tool: 'mining-pick', about: 'Break ore from veins in the rock. Needs a pick.' },
  smithing: { name: 'Blacksmithing', art: 'anvil', about: 'Smelt ore into bars and forge weapons and armour.' },
  herbalism: { name: 'Herbalism', art: 'silverleaf', about: 'Pick the herbs that grow in meadows and dark places.', earned: true },
  alchemy: { name: 'Alchemy', art: 'red-potion', about: 'Brew tonics and draughts from herbs.', earned: true },
  skinning: { name: 'Skinning', art: 'skinning-knife', tool: 'skinning-knife', about: 'Take the hide of a fallen beast when you search it. Needs a knife.' },
  leatherworking: { name: 'Leatherworking', art: 'leather', about: 'Cure hides and sew leather gear.' },
  fishing: { name: 'Fishing', art: 'fishing-rod', tool: 'fishing-rod', about: 'Fish where the water rings. Needs a rod.' },
  cooking: { name: 'Cooking', art: 'roast-meat', about: 'Turn meat and fish into meals that restore far more than bread.' },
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
];

/** A place where something can be gathered: a vein, a herb, a ring on the water. */
export interface Node {
  trade: TradeId;
  item: string;
  /** The skill it asks for. */
  skill: number;
  shape: 'copper' | 'iron' | 'silverleaf' | 'duskbloom' | 'ring';
  work: string;
  x: number;
  z: number;
}

const spread = (trade: TradeId, item: string, skill: number, shape: Node['shape'], work: string, spots: [number, number][]): Node[] => spots.map(([x, z]) => ({ trade, item, skill, shape, work, x, z }));
const road = (spots: [number, number][]): [number, number][] => spots.map(([x, z]) => inLand('road', x, z));
const town = (spots: [number, number][]): [number, number][] => spots.map(([x, z]) => inLand('town', x, z));

export const NODES: Node[] = [
  ...spread('mining', 'copper-ore', 1, 'copper', 'Mining', [...road([[-120, -10], [-112, 62], [-60, -120], [88, -112], [130, -40], [-34, 132], [96, 96], [-126, 34], [26, -128]]), ...town([[-128, -40], [-120, 100], [124, -44], [128, 60], [-60, -124], [64, -122]])]),
  ...spread('mining', 'iron-ore', 25, 'iron', 'Mining', [CELLARS.inRoom('west-run', -3, -3), CELLARS.inRoom('east-run', 3, -3), CELLARS.inRoom('wine-vault', -7, 5), CELLARS.inRoom('cold-store', 7, 5), CELLARS.inRoom('bone-store', 5, 4), CELLARS.inRoom('brewery', -5, -4), BARROW.inRoom('west-crypt', 4, -4), BARROW.inRoom('east-crypt', -4, -4), BARROW.inRoom('west-ward', 3, 4), BARROW.inRoom('east-ward', -3, 4), BARROW.inRoom('west-maze', -4, 2), BARROW.inRoom('east-maze', 4, 2)]),
  ...spread('herbalism', 'silverleaf', 1, 'silverleaf', 'Picking', [...road([[-40, -30], [-56, -8], [36, -70], [52, -92], [-30, 60], [-90, 20], [28, 20], [92, 84], [-104, 96], [12, -128], [70, 12]]), ...town([[-110, -70], [108, -74], [-118, 40], [116, 36], [-70, 104], [70, 104], [-30, -110]])]),
  ...spread('herbalism', 'duskbloom', 25, 'duskbloom', 'Picking', [...road([[102, 52], [126, 8], [114, 62]]), CELLARS.inRoom('cistern', 8, -6), CELLARS.inRoom('flooded-hall', -8, 6), CELLARS.inRoom('tap-room', 6, 4), BARROW.inRoom('root-hall', 7, -4), BARROW.inRoom('sunken-shrine', 6, 5), BARROW.inRoom('ember-pit', -6, 5), BARROW.inRoom('great-roots', 0, 9), BARROW.inRoom('seal-hall', 6, 0)]),
  ...spread('fishing', 'raw-trout', 1, 'ring', 'Fishing', [...road([[58, 46], [70, 54], [80, 60]]), ...town([[0, 120], [30, 121], [-40, 119], [62, 120]])]),
];

interface Saved {
  skills: Partial<Record<TradeId, number>>;
}

export interface TradesHost {
  key: string;
  bag: Bag;
  level(): number;
  toast(text: string): void;
  /** Tells the quests that something was gathered or made. */
  note(ware: string): void;
  /** The sound of something learned, made or gathered in a trade. */
  sound(trade?: TradeId): void;
}

export interface Trades {
  knows(trade: TradeId): boolean;
  /** Whether a trade can be learned now, and if not, why. */
  canLearn(trade: TradeId): 'yes' | 'known' | 'level' | 'earned';
  learn(trade: TradeId): void;
  /** Whether a node can be worked: null if so, otherwise the reason as a line for the player. */
  refuses(node: Node): string | null;
  /** The work on a node is done: what it gave goes into the bag. False when the bag is full. */
  gathered(node: Node): boolean;
  /** Searching a fallen beast: a skinner with a knife takes its hide. */
  skin(pelt: string): void;
  toggle(): void;
  close(): boolean;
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

  function make(recipe: Recipe): void {
    if (skillOf(recipe.trade) < recipe.skill || Object.entries(recipe.needs).some(([item, count]) => have(item) < count)) return;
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
    const part = (className: string, text: string): HTMLElement => {
      const made = document.createElement('span');
      made.className = className;
      made.textContent = text;
      return made;
    };
    const rows: HTMLElement[] = [];
    for (const id of Object.keys(TRADES) as TradeId[]) {
      const trade = TRADES[id];
      const skill = skillOf(id);
      const head = document.createElement('li');
      head.className = skill ? 'book-spell' : 'book-spell book-locked';
      head.append(
        icon(trade.art, 'book-icon'),
        part('book-name', tr(trade.name)),
        part('book-key', skill ? `${skill} / ${SKILL_MOST}` : ''),
        part('book-line', tr(trade.about)),
        part('book-line book-power', skill ? '' : tr(trade.earned ? `Earned through tasks for its teacher in Amberford, from level ${TRADE_LEVEL}` : host.level() < TRADE_LEVEL ? `Learned in Amberford from level ${TRADE_LEVEL}` : 'Learn it from its teacher in Amberford')),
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
        button.disabled = !able || !enough;
        button.addEventListener('click', () => make(recipe));
        row.append(icon(recipe.makes, 'book-icon'), part('book-name', tr(ITEMS[recipe.makes].name)), able ? button : part('book-key', tr(`Skill ${recipe.skill}`)), part('book-line', needs));
        rows.push(row);
      }
    }
    list.replaceChildren(...rows);
  }

  return {
    knows: (trade) => skillOf(trade) > 0,
    canLearn: (trade) => (skillOf(trade) > 0 ? 'known' : TRADES[trade].earned ? 'earned' : host.level() < TRADE_LEVEL ? 'level' : 'yes'),
    learn(trade) {
      if (skillOf(trade) > 0 || host.level() < TRADE_LEVEL) return;
      saved.skills[trade] = 1;
      store();
      host.sound();
      host.toast(`You have learned ${TRADES[trade].name}`);
      draw();
    },
    refuses(node) {
      const trade = TRADES[node.trade];
      if (!skillOf(node.trade)) return `You have not learned ${trade.name}`;
      if (trade.tool && !have(trade.tool)) return `You need a ${ITEMS[trade.tool].name}`;
      if (skillOf(node.trade) < node.skill) return `${trade.name} ${node.skill} needed`;
      return null;
    },
    gathered(node) {
      // A practised fisher lands a pike now and then.
      const item = node.trade === 'fishing' && skillOf('fishing') >= 25 && Math.random() < 0.35 ? 'raw-pike' : node.item;
      if (!bag.add(item)) {
        host.toast('Your bag is full. Make room first.');
        return false;
      }
      host.sound(node.trade);
      host.toast(`+1 ${ITEMS[item].name}`);
      host.note(`got:${item}`);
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
    toggle() {
      panel.hidden = !panel.hidden;
      draw();
    },
    close() {
      const open = !panel.hidden;
      panel.hidden = true;
      return open;
    },
  };
}
