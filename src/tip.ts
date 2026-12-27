import { tr } from './lang.ts';

/**
 * The small card that shows while something is pointed at or focused: a title and a few lines.
 * There is one card for the whole page. It hangs on <body>, so no panel can clip it, and it is
 * placed beside whatever it describes.
 */

let card: HTMLElement | null = null;

function ensure(): HTMLElement {
  if (!card) {
    card = document.createElement('aside');
    card.className = 'tip';
    card.hidden = true;
    card.setAttribute('role', 'tooltip');
    document.body.append(card);
  }
  return card;
}

function show(anchor: HTMLElement, title: string, lines: string[]): void {
  const tip = ensure();
  const head = document.createElement('strong');
  head.className = 'tip-title';
  head.textContent = tr(title);
  tip.replaceChildren(
    head,
    ...lines.map((line, i) => {
      const row = document.createElement('span');
      row.className = i === lines.length - 1 ? 'tip-line tip-last' : 'tip-line';
      row.textContent = tr(line);
      return row;
    }),
  );
  tip.hidden = false;
  // Beside the thing, on whichever side has room; never off the screen.
  const box = anchor.getBoundingClientRect();
  const size = tip.getBoundingClientRect();
  const left = box.left - size.width - 10 > 8 ? box.left - size.width - 10 : box.right + 10;
  const top = Math.min(Math.max(box.top, 8), window.innerHeight - size.height - 8);
  tip.style.left = `${Math.round(left)}px`;
  tip.style.top = `${Math.round(top)}px`;
}

export function hideTip(): void {
  if (card) card.hidden = true;
}

/** Gives an element a card. `lines` is asked each time, so the card is always current. */
export function describe(element: HTMLElement, title: string, lines: () => string[]): void {
  const open = (): void => show(element, title, lines());
  element.addEventListener('pointerenter', open);
  element.addEventListener('focus', open);
  element.addEventListener('pointerleave', hideTip);
  element.addEventListener('blur', hideTip);
  element.addEventListener('click', hideTip);
}
