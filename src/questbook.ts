import { tr } from './lang.ts';
import { NPCS, QUESTS, type Quest, type QuestLog } from './quests.ts';

/**
 * The quest book (Antonia, 2026-12-29: "ein gesamtes Questlog, und man muss Quests auch wieder abgeben dürfen"):
 * every running quest in one window, by the land it was given in, with the chosen quest's page beside the list.
 * From here a quest is picked out on the maps, put into the list on the screen or taken out of it, and given up.
 * The list on the screen only ever shows a few; this window holds them all and scrolls.
 */

export interface QuestBookHost {
  log: QuestLog;
  /** The parts of a running quest's page: its story, what it still needs, where to go, whom to hand it to, what it gives. */
  page(quest: Quest): HTMLElement[];
  /** The small pictures of what a running quest asks for, to stand before its line in the list. */
  pictures(quest: Quest): HTMLElement[];
  /** The land a quest was given in, as the name its group stands under. */
  landOf(quest: Quest): string;
  /** The quest picked out on the maps, and picking one (or letting it go again). */
  picked(): string | null;
  pick(id: string): void;
  /** Gives a quest up: the log forgets it, and what it handed out for its work is taken back. */
  abandon(quest: Quest): void;
  /** Whether the list on the screen is shown at all, and switching it. */
  listShown(): boolean;
  showList(on: boolean): void;
  /** Paper is taken in hand: the book opens or closes. */
  paper(): void;
}

export interface QuestBook {
  /** Opens the book, at this quest if one is named. */
  open(id?: string): void;
  /** Closes it. True if it was open. */
  close(): boolean;
  /** Draws an open book again: something about the quests has changed. */
  draw(): void;
}

const byId = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

function node<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = ''): HTMLElementTagNameMap[K] {
  const made = document.createElement(tag);
  made.className = className;
  made.textContent = tr(text);
  return made;
}

export function buildQuestBook(host: QuestBookHost): QuestBook {
  const { log } = host;
  const panel = byId('questbook');
  const list = byId('questbook-list');
  const body = byId('questbook-body');
  const actions = byId('questbook-actions');
  const onScreen = byId<HTMLButtonElement>('questbook-onscreen');
  /** The quest whose page is open. */
  let chosen: string | null = null;
  /** The quest the book is asking about giving up, between the first click and the second. */
  let parting: string | null = null;

  function button(label: string, act: () => void, main = false): HTMLButtonElement {
    const made = node('button', main ? 'talk-button talk-button-main' : 'talk-button', label);
    made.type = 'button';
    made.addEventListener('click', act);
    return made;
  }

  function draw(): void {
    if (panel.hidden) return;
    const running = log.tracker();
    if (!running.some((entry) => entry.id === chosen)) chosen = running.find((entry) => entry.id === host.picked())?.id ?? running[0]?.id ?? null;
    if (parting !== chosen) parting = null;
    byId('questbook-count').textContent = running.length ? String(running.length) : '';
    onScreen.setAttribute('aria-pressed', String(host.listShown()));
    onScreen.textContent = tr(host.listShown() ? 'On' : 'Off');

    // The list: every running quest under the land it was given in, numbered as on the maps.
    const rows: HTMLElement[] = [];
    let land = '';
    running.forEach((entry, i) => {
      const quest = QUESTS.find((one) => one.id === entry.id);
      if (!quest) return;
      const from = host.landOf(quest);
      if (from !== land) rows.push(node('li', 'questbook-land', (land = from)));
      const row = node('li', `questbook-row${entry.ready ? ' quest-ready' : ''}${entry.id === host.picked() ? ' quest-active' : ''}${entry.id === chosen ? ' questbook-chosen' : ''}`);
      const pick = node('button', 'questbook-pick');
      pick.type = 'button';
      pick.setAttribute('aria-pressed', String(entry.id === chosen));
      const gem = node('span', 'quest-gem');
      gem.dataset.n = String(i + 1);
      const title = node('span', 'quest-title', entry.title);
      const line = node('span', 'quest-line', entry.line);
      if (!entry.ready) line.prepend(...host.pictures(quest));
      // A small eye says that the quest also stands in the list on the screen.
      const eye = node('span', entry.listed ? 'questbook-eye' : 'questbook-eye questbook-eye-off');
      eye.setAttribute('aria-label', tr(entry.listed ? 'In the list on the screen' : 'Not in the list on the screen'));
      pick.append(gem, title, eye, line);
      pick.addEventListener('click', () => {
        chosen = entry.id;
        draw();
      });
      row.append(pick);
      rows.push(row);
    });
    list.replaceChildren(...rows);

    // The page of the chosen quest, and what can be done with it.
    const quest = QUESTS.find((one) => one.id === chosen);
    const entry = running.find((one) => one.id === chosen);
    if (!quest || !entry) {
      body.replaceChildren(node('p', 'talk-line', 'You have no quests yet. Whoever has a task for you carries a sign over their head.'));
      actions.replaceChildren();
      actions.hidden = true;
      return;
    }
    body.replaceChildren(...host.page(quest));
    actions.hidden = false;
    if (parting === quest.id) {
      // Asked a second time, in the book itself: giving up loses what was done.
      const ask = node('p', 'questbook-ask');
      ask.textContent = `${tr('Give this quest up? What you did for it is lost.')} ${tr(`${NPCS[quest.giver].name} offers it again.`)}`;
      actions.replaceChildren(ask, button('Give it up', () => {
        parting = null;
        host.abandon(quest);
      }, true), button('Keep it', () => {
        parting = null;
        draw();
      }));
      return;
    }
    const picked = host.picked() === quest.id;
    actions.replaceChildren(
      button(picked ? 'End highlight' : 'Highlight on the maps', () => host.pick(quest.id), true),
      button(entry.listed ? 'Take out of list' : 'Show in list', () => log.list(quest, !entry.listed)),
      button('Give up', () => {
        parting = quest.id;
        draw();
      }),
    );
  }

  function close(): boolean {
    const open = !panel.hidden;
    panel.hidden = true;
    parting = null;
    if (open) host.paper();
    return open;
  }

  byId('questbook-close').addEventListener('click', close);
  onScreen.addEventListener('click', () => {
    host.showList(!host.listShown());
    draw();
  });

  return {
    open(id) {
      if (id) chosen = id;
      if (panel.hidden) host.paper();
      panel.hidden = false;
      draw();
      // A quest far down the list is brought into view.
      list.querySelector('.questbook-chosen')?.scrollIntoView({ block: 'nearest' });
    },
    close,
    draw,
  };
}
