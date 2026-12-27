import { tr } from './lang.ts';
import { withCoins } from './bag.ts';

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
}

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

function rows(lines: string[], lastIsAction: boolean): HTMLElement[] {
  return lines.map((line, i) => {
    const row = document.createElement('span');
    row.className = lastIsAction && i === lines.length - 1 ? 'tip-line tip-last' : 'tip-line';
    row.append(...withCoins(tr(line)));
    return row;
  });
}

function show(anchor: { getBoundingClientRect(): DOMRect }, title: string, lines: string[], other: Compared | null): void {
  card ??= make();
  beside ??= make();
  const head = document.createElement('strong');
  head.className = 'tip-title';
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
  name.className = 'tip-title tip-head';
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
export function showTipAt(spot: DOMRect, title: string, lines: string[]): void {
  show({ getBoundingClientRect: () => spot }, title, lines, null);
}

/** Gives an element a card. `lines` is asked each time, so the card is always current; `other` adds a comparison. */
export function describe(element: HTMLElement, title: string, lines: () => string[], other: () => Compared | null = () => null): void {
  const open = (): void => show(element, title, lines(), other());
  element.addEventListener('pointerenter', open);
  element.addEventListener('focus', open);
  element.addEventListener('pointerleave', hideTip);
  element.addEventListener('blur', hideTip);
  element.addEventListener('click', hideTip);
}
