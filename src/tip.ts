import { tr } from './lang.ts';
import { ITEMS, icon, itemFacts, qualityClass, withCoins, type Slot } from './bag.ts';

/**
 * The small card that shows while something is pointed at or focused: a title and a few lines.
 * There is one card for the whole page. It hangs on <body>, so no panel can clip it, and it is
 * placed beside whatever it describes.
 */

/** A second card beside the first: what is worn in the same place right now, to compare with. */
export interface Compared {
  label: string;
  picture: HTMLImageElement;
  title: string;
  lines: string[];
  /** Classes for the title, such as a thing's quality. */
  look?: string;
}

/**
 * For a piece of gear: what is worn in its place at the moment, as a card to compare with. Nothing where the place
 * is bare or holds that very piece. The bag, a merchant's wares and a quest's rewards all show it.
 */
export function wornBeside(id: string, wornIn: (slot: Slot) => string | undefined): Compared | null {
  const slot = ITEMS[id].slot;
  const current = slot ? wornIn(slot) : undefined;
  if (!current || current === id) return null;
  return { label: 'Worn now', picture: icon(current, 'tip-picture'), title: ITEMS[current].name, lines: itemFacts(current), look: qualityClass(current) };
}

/** A line of a card: plain text, or text in a tone of its own (a class `tip-<tone>`), with a small sign before it (the path of a drawing 24 units wide and high). */
export type TipLine = string | { text: string; tone: string; sign?: string };

let card: HTMLElement | null = null;
let beside: HTMLElement | null = null;

function make(): HTMLElement {
  const made = document.createElement('aside');
  made.className = 'tip';
  made.hidden = true;
  made.setAttribute('role', 'tooltip');
  document.body.append(made);
  return made;
}

function rows(lines: TipLine[], lastIsAction: boolean): HTMLElement[] {
  return lines.map((line, i) => {
    const row = document.createElement('span');
    row.className = lastIsAction && i === lines.length - 1 ? 'tip-line tip-last' : 'tip-line';
    if (typeof line === 'string') row.append(...withCoins(tr(line)));
    else {
      row.classList.add(`tip-${line.tone}`);
      if (line.sign) {
        const sign = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        sign.setAttribute('viewBox', '0 0 24 24');
        sign.setAttribute('class', 'tip-sign');
        sign.setAttribute('aria-hidden', 'true');
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', line.sign);
        path.setAttribute('fill-rule', 'evenodd');
        sign.append(path);
        row.append(sign);
      }
      row.append(tr(line.text));
    }
    return row;
  });
}

function show(anchor: { getBoundingClientRect(): DOMRect }, title: string, lines: TipLine[], other: Compared | null, look = ''): void {
  card ??= make();
  beside ??= make();
  const head = document.createElement('strong');
  head.className = look ? `tip-title ${look}` : 'tip-title';
  head.textContent = tr(title);
  card.replaceChildren(head, ...rows(lines, true));
  card.hidden = false;
  // Beside the thing, on whichever side has room; never off the screen.
  const box = anchor.getBoundingClientRect();
  const size = card.getBoundingClientRect();
  const onLeft = box.left - size.width - 10 > 8;
  const left = onLeft ? box.left - size.width - 10 : box.right + 10;
  const top = Math.min(Math.max(box.top, 8), window.innerHeight - size.height - 8);
  card.style.left = `${Math.round(left)}px`;
  card.style.top = `${Math.round(top)}px`;
  beside.hidden = other === null;
  if (!other) return;
  const label = document.createElement('span');
  label.className = 'tip-label';
  label.textContent = tr(other.label);
  const name = document.createElement('strong');
  name.className = other.look ? `tip-title tip-head ${other.look}` : 'tip-title tip-head';
  other.picture.className = 'tip-picture';
  name.append(other.picture, tr(other.title));
  beside.replaceChildren(label, name, ...rows(other.lines, false));
  // The comparison stands on the far side of the first card, away from the thing.
  const width = beside.getBoundingClientRect().width;
  const next = onLeft ? left - width - 8 : left + size.width + 8;
  beside.style.left = `${Math.round(Math.min(Math.max(next, 8), window.innerWidth - width - 8))}px`;
  beside.style.top = `${Math.round(top)}px`;
}

export function hideTip(): void {
  if (card) card.hidden = true;
  if (beside) beside.hidden = true;
}

/** Shows a card beside a spot on the screen, for things that are drawn and are no elements of their own (marks on a map). */
export function showTipAt(spot: DOMRect, title: string, lines: TipLine[]): void {
  show({ getBoundingClientRect: () => spot }, title, lines, null);
}

/** The thing whose card a finger has just opened: a second tap on it does what a click does. */
let armed: HTMLElement | null = null;
// A tap anywhere else puts the card away again.
document.addEventListener('pointerdown', (event) => {
  if (!armed || (event.target instanceof Node && armed.contains(event.target))) return;
  armed = null;
  hideTip();
}, true);

/**
 * Gives an element a card. `lines` is asked each time, so the card is always current; `other` adds a comparison.
 * With `twice`, a finger's first tap on the element only shows its card and the second one acts: on a touch screen
 * nothing can be pointed at without tapping it, and what a bag's tile or a merchant's ware does should be read first.
 * Call it before the element is given its own click, so that this one is asked first. `look` is classes for the title.
 */
export function describe(element: HTMLElement, title: string, lines: () => string[], other: () => Compared | null = () => null, twice = false, look = ''): void {
  const open = (): void => show(element, title, lines(), other(), look);
  if (twice) {
    let finger = false;
    element.addEventListener('pointerdown', (event) => (finger = event.pointerType === 'touch'), true);
    element.addEventListener('click', (event) => {
      if (!finger) return;
      if (armed === element) {
        armed = null;
        return;
      }
      armed = element;
      show(element, title, [...lines(), 'Tap again to do that.'], other(), look);
      event.stopImmediatePropagation();
      event.preventDefault();
    }, true);
  }
  element.addEventListener('pointerenter', (event) => {
    if (!(twice && event.pointerType === 'touch')) open();
  });
  element.addEventListener('focus', open);
  element.addEventListener('pointerleave', hideTip);
  element.addEventListener('blur', hideTip);
  element.addEventListener('click', hideTip);
}

/** The card of a thing of the bag: its name as the title, in the colour of its quality. Otherwise as `describe`. */
export function describeItem(element: HTMLElement, id: string, lines: () => string[], other: () => Compared | null = () => null, twice = false): void {
  describe(element, ITEMS[id].name, lines, other, twice, qualityClass(id));
}
