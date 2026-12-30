import { BAG_SIZE, CARRIED, ITEMS, SLOTS, buyPrice, coinsOf, icon, itemFacts, showQuality, useOf, type Bag, type Slot } from './bag.ts';
import { TRADES, type TradeId } from './trades.ts';
import { tr } from './lang.ts';
import { describe, describeItem, hideTip, wornBeside, type Compared } from './tip.ts';

/**
 * The character sheet (figure in the middle, gear slots around it, numbers below), the bag and the
 * merchant's panel. All three are redrawn from the bag whenever it changes.
 */

export interface PanelsHost {
  bag: Bag;
  /** While a trade with another player is open: whom the things of the bag are offered to by a click. */
  offering(): { name: string; give(id: string): void } | null;
  toast(text: string): void;
  /** The backpack sound: opening a bag, or putting gear on and taking it off. */
  rustle(what: 'open' | 'equip'): void;
  /** Drinks a tonic. False when it would do nothing, e.g. at full health. */
  drink(heals: number): boolean;
  /** Eats food. False, with the reason shown, when that is not possible right now. */
  eat(heals: number): boolean;
  /** Reads a scroll or throws a gadget. False, with the reason shown, when that is not possible right now. */
  apply(item: string): boolean;
  /** The homestone is used: back to the inn the character calls home. */
  home(): void;
  /** The fishing rod is used: a line is cast into the water the character stands at. */
  fish(): void;
  /** The name and the line under it on the character sheet. */
  title(): { name: string; rank: string };
  /** The numbers on the character sheet: the figure's own, and what each learned skill does. */
  numbers(): { base: [string, string][]; skills: [string, string][] };
  /** Whether the character has learned a trade. */
  learned(trade: TradeId): boolean;
  /** The ring of a hammer on an anvil: gear has been repaired. */
  clink(): void;
}

export interface Panels {
  draw(): void;
  /** Keeps the numbers on an open character sheet current. Call once a frame. */
  tick(dt: number): void;
  toggleBag(): void;
  toggleSheet(): void;
  /** Whether the character sheet is showing, so its figure only needs drawing then. */
  readonly sheetOpen: boolean;
  /** Uses a thing of the bag that is used as it is (`useOf` in src/bag.ts): what a click on it in the bag does, also from a place of the skill bar. */
  use(id: string): void;
  /** Opens the bag for handing things to another player: a click on a thing gives it away. Ends when the bag is closed. */
  giveTo(name: string, give: (id: string) => void): void;
  /** Brings the bag up beside an open trade, where a merchant's wares would stand, and draws it anew. */
  showBag(): void;
  /** Opens a merchant's wares under their name and face. */
  openShop(keeper: string, face: string, wares: string[]): void;
  closeShop(): void;
  /** Closes whatever is open. True when something was. */
  closeAll(): boolean;
}

const byId = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

/** How many fields a merchant's window shows, two to a row; a merchant with fewer wares leaves the rest empty. */
const WARE_FIELDS = 12;

function span(className: string, text: string): HTMLSpanElement {
  const made = document.createElement('span');
  made.className = className;
  made.textContent = tr(text);
  return made;
}

/**
 * One place in the bag or at the merchant's: the item's picture and, for a stack, how many. What the
 * item is and what a click does is on the card that shows while it is pointed at.
 */
/** The picture that stands, greyed, in an empty gear place. */
const GHOSTS: Record<Slot, string> = { circlet: 'reed-circlet', charm: 'dewglass-charm', mantle: 'dusk-mantle', tunic: 'moss-tunic', wraps: 'thornhide-wraps', gloves: 'weaver-gloves', sash: 'cord-sash', leggings: 'moss-leggings', boots: 'reed-boots', band: 'humming-band', weapon: 'birch-wand', offhand: 'glow-lantern' };

/** What each number of the character sheet means, for its card. */
const NUMBERS: Record<string, string[]> = {
  Level: ['Grows with the experience that quests and fights bring.', 'Each level gives more health, harder blows and, now and then, a new skill.'],
  Health: ['How much you can take before you fall.', 'It comes back by itself once a fight is over; food and tonics bring it back sooner.'],
  Might: ['How much harder all your skills hit and heal than they did at level one.', 'It grows with every level, with gear that gives Might, and for a while with a blessing.'],
  Defence: ['The share of every blow that your practised defence turns.', 'It grows a little with every blow you take, more slowly each time.'],
};

/** What is worn in each place right now; set when the panels are built. */
let wornNow: (slot: Slot) => string | undefined = () => undefined;
/** The line a card shows about how sound a piece of gear is; nothing while it is as new. Set once the bag is known. */
let soundness: (id: string) => string[] = () => [];

/** For a piece of gear: what is worn in its place at the moment, as a card to compare with. */
const worn = (id: string): Compared | null => wornBeside(id, wornNow);

export function tile(id: string | undefined, count: number, action: string, act?: () => void): HTMLElement {
  const made = document.createElement(act ? 'button' : 'div');
  made.className = id ? 'tile' : 'tile tile-empty';
  if (!id) return made;
  showQuality(made, id);
  if (made instanceof HTMLButtonElement) {
    made.type = 'button';
    made.setAttribute('aria-label', `${ITEMS[id].name}. ${action}`);
  }
  // The card first, so that on a touch screen a first tap shows it before the tile's own click is asked.
  describeItem(made, id, () => [...itemFacts(id), ...soundness(id), action], () => worn(id), !!act);
  if (act) made.addEventListener('click', act);
  made.append(icon(id, 'tile-icon'));
  if (count > 1) made.append(span('tile-count', String(count)));
  return made;
}

export function buildPanels(host: PanelsHost): Panels {
  const { bag } = host;
  wornNow = (slot) => bag.worn[slot];
  soundness = (id) => (ITEMS[id].kind !== 'gear' || bag.condition(id) >= 0.995 ? [] : [bag.condition(id) <= 0 ? 'Broken: it gives nothing until a merchant repairs it.' : `Condition ${Math.max(Math.round(bag.condition(id) * 100), 1)} %`]);
  /**
   * Why the character cannot use a thing, or nothing when they can: a tool of a trade they have not learned, a rune
   * for a place where they wear nothing. A merchant shows such wares in red.
   */
  const unfit = (id: string): string | null => {
    const item = ITEMS[id];
    const trade = item.kind === 'tool' ? (Object.keys(TRADES) as TradeId[]).find((one) => TRADES[one].tool === id) : undefined;
    if (trade && !host.learned(trade)) return `You have not learned ${TRADES[trade].name}`;
    if (item.kind === 'rune' && item.fits && !bag.worn[item.fits]) return 'You wear nothing it could be set on';
    return null;
  };
  const gear = byId('gear');
  const shop = byId('shop');
  const sheet = byId('sheet');
  let wares: string[] = [];
  let giving: { name: string; give: (id: string) => void } | null = null;
  /** The place of the bag that is being dragged, while it is. */
  let dragged: number | null = null;
  let sinceNumbers = 0;

  /** Uses one of a thing that is used as it is: drinks, eats, reads or throws it, casts the line, goes home. */
  function use(id: string): void {
    const item = ITEMS[id];
    if (!useOf(id)) return;
    if (!bag.holds(id)) return host.toast('There is none of it left in your bag');
    if (id === 'homestone') return host.home();
    if (id === 'fishing-rod') return host.fish();
    if (item.kind === 'scroll' || item.kind === 'gadget') {
      if (host.apply(id)) bag.spend(id);
    } else if (item.kind === 'tonic' && item.effect) {
      // A drink that does something else than mend works like a scroll of that effect.
      if (host.apply(id)) bag.spend(id);
    } else if (item.kind === 'tonic') {
      if (host.drink(item.heals ?? 0)) bag.spend(id);
      else host.toast('You are in full health');
    } else if (host.eat(item.heals ?? 0)) bag.spend(id);
  }

  /** The four fields beside the backpack: the bag that lies in each, taken out by a click, or a free place. */
  function drawBags(): void {
    byId('bar-bags').replaceChildren(
      ...bag.bags.map((id, field) => {
        const made = document.createElement(id ? 'button' : 'span');
        made.className = id ? 'bag-slot bag-slot-full' : 'bag-slot';
        if (id && made instanceof HTMLButtonElement) {
          made.type = 'button';
          made.setAttribute('aria-label', `${tr(ITEMS[id].name)}. ${tr('Click to take it out.')}`);
          made.append(Object.assign(icon(id, 'bag-slot-icon'), { draggable: false }));
          showQuality(made, id);
          describeItem(made, id, () => [...itemFacts(id), 'Click to take it out.'], () => null, true);
          made.addEventListener('click', () => {
            if (bag.unpack(field)) host.rustle('equip');
            else host.toast('Make room in your backpack first: this bag still holds things');
          });
        } else {
          made.setAttribute('role', 'img');
          made.setAttribute('aria-label', tr('Free bag place'));
          describe(made, 'Free bag place', () => ['A bag you come by goes here by itself and gives your backpack more places.']);
        }
        return made;
      }),
    );
  }

  /** One gear slot on the character sheet: the worn item's picture, or the slot's name while it is empty. */
  function slot(which: Slot, label: string): HTMLElement {
    const id = bag.worn[which];
    const made = document.createElement(id ? 'button' : 'div');
    made.className = id ? 'slot slot-worn' : 'slot';
    if (id && made instanceof HTMLButtonElement) {
      made.type = 'button';
      made.setAttribute('aria-label', `${label}: ${ITEMS[id].name}. Take off.`);
      made.append(icon(id, 'slot-icon'));
      showQuality(made, id);
      // How sound the piece is: a thin bar along its foot once it has worn, amber when it is nearly gone. A broken piece
      // is grey and carries a small anvil: it wants repairing. It is not red, which at a merchant's means "not for you".
      const sound = bag.condition(id);
      if (sound < 0.995) {
        made.classList.add(sound <= 0 ? 'slot-broken' : sound <= 0.2 ? 'slot-frail' : 'slot-scuffed');
        made.append(Object.assign(document.createElement('progress'), { className: 'slot-wear', max: 100, value: Math.round(sound * 100) }));
        if (sound <= 0) made.append(icon('anvil', 'slot-repair'));
      }
      // A rune set on this place shows as a small mark in the corner and is named with what it gives.
      const rune = bag.runes[which];
      if (rune) made.append(icon(rune, 'slot-rune'));
      const runed = rune ? [`Rune: ${ITEMS[rune].name}`, ITEMS[rune].health ? `+${ITEMS[rune].health} health` : '', ITEMS[rune].might ? `+${Math.round((ITEMS[rune].might ?? 0) * 100)}% damage and mending` : ''].filter(Boolean) : [];
      describeItem(made, id, () => [...itemFacts(id), ...soundness(id), ...runed, 'Click to take it off.'], () => null, true);
      made.addEventListener('click', () => {
        host.rustle('equip');
        bag.takeOff(which);
      });
    } else {
      // An empty place shows a grey picture of the kind of thing that goes there; its name is for hovering and screen readers.
      made.setAttribute('role', 'img');
      made.setAttribute('aria-label', tr(label));
      made.append(icon(GHOSTS[which], 'slot-icon slot-ghost'));
      describe(made, label, () => ['Nothing worn here.']);
    }
    return made;
  }

  /**
   * The sheet's numbers, each with a card that says what it is (a playtester, 2026-12-30: "when I hover over
   * Might i cant see what it means"). They are drawn anew twice a second while the sheet is open, so a box keeps
   * its rows for as long as it shows the same things and only the figures are set: a card stays up while it is read.
   */
  function drawNumbers(): void {
    const { base, skills } = host.numbers();
    const fill = (box: HTMLElement, lines: [string, string][], about: (label: string) => string[]): void => {
      const shown = lines.map(([label]) => label).join('|');
      if (box.dataset.shown !== shown) {
        box.dataset.shown = shown;
        box.replaceChildren(...lines.flatMap(([label]) => {
          const term = document.createElement('dt');
          term.textContent = tr(label);
          const figure = document.createElement('dd');
          for (const part of [term, figure]) describe(part, label, () => about(label));
          return [term, figure];
        }));
      }
      lines.forEach(([, value], row) => {
        const figure = box.children[row * 2 + 1];
        if (figure.textContent !== value) figure.textContent = value;
      });
    };
    fill(byId('sheet-base'), base, (label) => NUMBERS[label] ?? []);
    fill(byId('sheet-skills'), skills, () => ['What this skill does at one blow right now, from its weakest to its strongest.', 'It grows with your level and with Might.']);
  }

  function draw(): void {
    const selling = !shop.hidden;
    const { name, rank } = host.title();
    byId('sheet-name').textContent = name;
    byId('sheet-rank').textContent = tr(rank);
    for (const side of ['left', 'right', 'hands'] as const) {
      byId(`sheet-${side}`).replaceChildren(...SLOTS.filter((s) => s.side === side).map((s) => slot(s.slot, s.label)));
    }
    drawNumbers();

    hideTip();
    const places = bag.places;
    const filled = ({ id, count }: { id: string; count: number }): HTMLElement => {
      const item = ITEMS[id];
      // While a trade is open, a click lays a thing into it (src/trade.ts).
      const trading = host.offering();
      if (trading) return tile(id, count, `Click to offer it to ${trading.name}.`, () => trading.give(id));
      const to = giving;
      if (to) return tile(id, count, `Click to give it to ${to.name}.`, () => to.give(id));
      if (selling) return tile(id, count, `Click to sell one for ${item.worth} glimmer.`, () => bag.sell(id));
      if (item.kind === 'gear')
        // Putting a piece on is heard by itself, wherever it happens (`hearWorn` in src/main.ts).
        return tile(id, count, 'Click to wear it.', () => {
          bag.wear(id);
        });
      const action = useOf(id);
      if (action) return tile(id, count, action, () => use(id));
      if (item.kind === 'bag')
        return tile(id, count, 'Click to put it into a bag place.', () => {
          if (bag.carry(id)) host.rustle('equip');
          else host.toast('No bag place is free, and none holds a smaller bag');
        });
      if (item.kind === 'rune')
        return tile(id, count, 'Click to set it on what you wear there.', () => {
          if (bag.bind(id)) {
            host.rustle('equip');
            host.toast(`${item.name} is set`);
          } else host.toast('You wear nothing there to set it on');
        });
      return tile(id, count, 'Sell it to a merchant.');
    };
    // Every thing keeps its place; a place can be dragged onto another to sort the bag as one likes.
    const slots: HTMLElement[] = places.map((entry, index) => {
      const made = entry ? filled(entry) : tile(undefined, 0, '');
      made.draggable = entry !== null;
      made.addEventListener('dragstart', (event) => {
        dragged = index;
        event.dataTransfer?.setData('text/plain', String(index));
        // What is used as it is can also be set down on a place of the skill bar, which reads this.
        if (entry && useOf(entry.id)) event.dataTransfer?.setData(CARRIED, entry.id);
        hideTip();
      });
      made.addEventListener('dragover', (event) => event.preventDefault());
      made.addEventListener('drop', (event) => {
        event.preventDefault();
        if (dragged !== null) bag.move(dragged, index);
        dragged = null;
      });
      return made;
    });
    // The backpack is four fields wide and grows sideways with the bags beside it, up to eight; beyond that it grows down.
    byId('gear-bag').dataset.wide = String(Math.min(Math.ceil(places.length / (BAG_SIZE / 4)), 8));
    byId('gear-bag').replaceChildren(...slots);
    byId('gear-coins').replaceChildren(...coinsOf(bag.coins));
    byId('bag-count').textContent = tr(`${places.filter(Boolean).length} of ${places.length} places`);
    drawBags();
    const hint = byId('gear-hint');
    const trading = host.offering();
    hint.hidden = giving === null && !trading;
    if (trading) hint.textContent = tr(`Trading with ${trading.name}: click what you want to offer.`);
    else if (giving) hint.textContent = tr(`Giving to ${giving.name}: click what you want to hand over.`);
    // The merchant's wares as a list: picture, name and price, two to a row. What costs too much shows its price in red.
    // There is always the same number of fields, the unused ones empty, so the window is the same size at every merchant's.
    byId('shop-wares').replaceChildren(
      ...wares.map((id) => {
        const row = document.createElement('button');
        row.type = 'button';
        // What the character cannot use is red all over; what only costs too much has a red price.
        const why = unfit(id);
        row.className = `ware${bag.coins < buyPrice(id) ? ' ware-dear' : ''}${why ? ' ware-unfit' : ''}`;
        showQuality(row, id);
        const price = span('ware-price', '');
        price.append(...coinsOf(buyPrice(id)));
        row.append(icon(id, 'tile-icon'), span('ware-name', ITEMS[id].name), price);
        describeItem(row, id, () => [...itemFacts(id), ...(why ? [why] : []), `Click to buy it for ${buyPrice(id)} glimmer.`], () => worn(id), true);
        row.addEventListener('click', () => {
          // Gear for a place where nothing is worn is put on as it is bought, and heard like any piece put on (`hearWorn` in src/main.ts).
          if (!bag.buy(id)) host.toast(bag.coins < buyPrice(id) ? 'Not enough glimmer' : 'Your bag is full');
        });
        return row;
      }),
      ...Array.from({ length: Math.max(WARE_FIELDS - wares.length, wares.length % 2) }, () => Object.assign(document.createElement('div'), { className: 'ware ware-empty' })),
    );
    // Every merchant repairs gear: the button says what all of it costs, and is dimmed while nothing is worn down.
    const cost = bag.repairCost;
    const repair = byId<HTMLButtonElement>('shop-repair');
    repair.disabled = cost <= 0;
    repair.className = cost > bag.coins ? 'shop-repair shop-repair-dear' : 'shop-repair';
    const price = span('ware-price', '');
    price.append(...coinsOf(cost));
    repair.replaceChildren(icon('anvil', 'shop-repair-icon'), span('shop-repair-word', tr(cost > 0 ? 'Repair gear' : 'Nothing to repair')), ...(cost > 0 ? [price] : []));
  }

  byId('shop-repair').addEventListener('click', () => {
    if (bag.repair()) {
      host.clink();
      host.toast('Your gear is repaired');
    } else if (bag.repairCost > 0) host.toast('Not enough glimmer');
  });
  describe(byId('shop-repair'), 'Repair gear', () => (bag.repairCost > 0 ? [`Repairs everything you own for ${bag.repairCost} glimmer.`, 'Gear wears with every blow, every bite taken and every fall. What is broken gives nothing.'] : ['Nothing you own is worn down.']));
  byId('gear-close').addEventListener('click', () => {
    gear.hidden = true;
    giving = null;
  });
  byId('sheet-close').addEventListener('click', () => {
    sheet.hidden = true;
    brought = false;
  });
  /** Whether the open wares brought the bag up with them: then it goes when they go. */
  let lent = false;
  function closeShop(): void {
    if (shop.hidden) return;
    shop.hidden = true;
    if (lent) gear.hidden = true;
    lent = false;
    draw();
  }
  byId('shop-close').addEventListener('click', closeShop);

  drawBags();
  /** Whether the open bag brought the character sheet up with it: only then does it go when the bag goes. */
  let brought = false;
  return {
    draw,
    use,
    tick(dt) {
      if (sheet.hidden) return;
      sinceNumbers += dt;
      if (sinceNumbers < 0.5) return;
      sinceNumbers = 0;
      drawNumbers();
    },
    // The bag brings the character sheet with it, so putting something on is seen at once. A sheet that was open
    // already stays when the bag goes again (a playtester, 2026-12-30: "if i have my inventory open, then open my
    // bag and close it again, the inventory will also close").
    toggleBag() {
      gear.hidden = !gear.hidden;
      giving = null;
      if (!gear.hidden) {
        brought = !!sheet.hidden;
        sheet.hidden = false;
        host.rustle('open');
      } else if (brought) sheet.hidden = true;
      draw();
    },
    toggleSheet() {
      sheet.hidden = !sheet.hidden;
      // Opened or closed by hand, it is the player's own: the bag no longer takes it along.
      brought = false;
      if (!sheet.hidden) host.rustle('open');
      draw();
    },
    get sheetOpen() {
      return !sheet.hidden;
    },
    showBag() {
      shop.hidden = true;
      gear.hidden = false;
      draw();
    },
    giveTo(name, give) {
      giving = { name, give };
      shop.hidden = true;
      gear.hidden = false;
      host.rustle('open');
      draw();
    },
    openShop(keeper, face, list) {
      wares = list;
      byId('shop-name').textContent = keeper;
      byId<HTMLImageElement>('shop-face').src = face;
      shop.hidden = false;
      // The wares bring the bag up with them; a bag that was open already is the player's own and stays later.
      lent = !!gear.hidden;
      gear.hidden = false;
      host.rustle('open');
      draw();
    },
    closeShop,
    closeAll() {
      const open = !gear.hidden || !shop.hidden || !sheet.hidden;
      gear.hidden = shop.hidden = sheet.hidden = true;
      hideTip();
      return open;
    },
  };
}
