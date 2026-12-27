import { ITEMS, icon, itemLine, type Bag } from './bag.ts';
import { tr } from './lang.ts';
import { elvenFarewell, elvenGreeting } from './tongue.ts';
import { TRADES, type TradeId } from './trades.ts';
import { NPCS, QUESTS, type NpcId, type Quest, type QuestLog } from './quests.ts';

/**
 * Talking to someone in the village, page by page: their greeting with the quests they have,
 * then one quest (what it asks, what it gives), then handing it in and choosing a reward.
 */

export interface DialogueHost {
  log: QuestLog;
  bag: Bag;
  /** Opens the merchant's panel. */
  trade(keeper: NpcId, wares: string[]): void;
  toast(text: string): void;
  /** Plays one of the villager's spoken greetings; `line` counts through their barks. */
  greet(npc: NpcId, line: number): void;
  /** The sounds for taking a quest and for handing one in. */
  questTaken(): void;
  /** A task is laid before the player. */
  questOffered(): void;
  /** Whether this inn is the character's home already, and making it so. */
  homeHere(): boolean;
  makeHome(): void;
  questDone(): void;
  /** For a teacher: whether their trade can be learned now, and learning it. */
  canLearn(trade: string): 'yes' | 'known' | 'level' | 'earned';
  learn(trade: string): void;
}

export interface Dialogue {
  open(npc: NpcId): void;
  /** Opens the journal page of a running quest: its story, what it still needs, where to hand it in, what it gives. */
  journal(questId: string): void;
  close(): void;
  /** Whom the panel is open for, so walking away can close it. */
  readonly withNpc: NpcId | null;
}

const byId = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

function node<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = ''): HTMLElementTagNameMap[K] {
  const made = document.createElement(tag);
  made.className = className;
  made.textContent = tr(text);
  return made;
}

export function buildDialogue(host: DialogueHost): Dialogue {
  const { log } = host;
  const panel = byId('talk');
  const body = byId('talk-body');
  const actions = byId('talk-actions');
  let current: NpcId | null = null;
  let barkTimer = 0;
  const barkTurn = new Map<NpcId, number>();
  const voiceTurn = new Map<NpcId, number>();
  /** The elven word this visit began with; it stays the same while the pages of one visit are turned. */
  let hailed = '';

  function close(): void {
    panel.hidden = true;
    current = null;
    window.clearTimeout(barkTimer);
  }

  byId('talk-close').addEventListener('click', close);

  /** Fills the page. `who` is the villager being talked to, or 'journal' for a page that belongs to nobody. */
  function show(who: NpcId | 'journal', parts: HTMLElement[], buttons: [string, () => void, boolean?][]): void {
    window.clearTimeout(barkTimer);
    current = who === 'journal' ? null : who;
    byId('talk-name').textContent = who === 'journal' ? tr('Quest journal') : NPCS[who].name;
    body.replaceChildren(...parts);
    actions.hidden = buttons.length === 0;
    actions.replaceChildren(
      ...buttons.map(([label, act, off], i) => {
        const button = node('button', i === 0 ? 'talk-button talk-button-main' : 'talk-button', label);
        button.type = 'button';
        button.disabled = off === true;
        button.addEventListener('click', act);
        return button;
      }),
    );
    panel.hidden = false;
  }

  function needs(quest: Quest): HTMLElement {
    const list = node('ul', 'talk-needs');
    if (quest.goal) {
      const got = Math.min(log.count(quest), quest.goal.count);
      const row = node('li', got >= quest.goal.count ? 'talk-need talk-need-met' : 'talk-need', `${got}/${quest.goal.count} ${quest.goal.label}`);
      list.append(row);
    } else {
      list.append(node('li', 'talk-need', `Speak with ${NPCS[quest.turnIn].name}`));
    }
    return list;
  }

  function gives(quest: Quest, pick?: (reward: string) => void): HTMLElement[] {
    const parts: HTMLElement[] = [node('h4', 'talk-head', 'Rewards'), node('p', 'talk-xp', `${quest.xp} experience`)];
    if (quest.coins) parts.push(node('p', 'talk-xp', `${quest.coins} glimmer`));
    if (quest.gift) {
      const gift = node('div', 'talk-reward');
      gift.append(icon(quest.gift, 'talk-reward-icon'), node('span', 'talk-reward-name', ITEMS[quest.gift].name), node('span', 'talk-reward-line', itemLine(quest.gift)));
      parts.push(gift);
    }
    if (quest.teaches) {
      const taught = node('div', 'talk-reward');
      taught.append(icon(TRADES[quest.teaches as TradeId].art, 'talk-reward-icon'), node('span', 'talk-reward-name', TRADES[quest.teaches as TradeId].name), node('span', 'talk-reward-line', 'You learn this trade'));
      parts.push(taught);
    }
    if (!quest.rewards) return parts;
    parts.push(node('p', 'talk-hint', pick ? 'Choose one:' : 'You will choose one of:'));
    const list = node('div', 'talk-rewards');
    for (const reward of quest.rewards) {
      const card = node(pick ? 'button' : 'div', 'talk-reward');
      card.append(icon(reward, 'talk-reward-icon'), node('span', 'talk-reward-name', ITEMS[reward].name), node('span', 'talk-reward-line', itemLine(reward)));
      if (pick && card instanceof HTMLButtonElement) {
        card.type = 'button';
        card.setAttribute('aria-pressed', 'false');
        card.addEventListener('click', () => {
          for (const other of list.children) other.setAttribute('aria-pressed', String(other === card));
          pick(reward);
        });
      }
      list.append(card);
    }
    parts.push(list);
    return parts;
  }

  function offer(npc: NpcId, quest: Quest): void {
    host.questOffered();
    show(npc, [node('h3', 'talk-quest', quest.title), node('p', 'talk-line', quest.offer), node('h4', 'talk-head', 'What to do'), needs(quest), ...gives(quest)], [
      ['Accept', () => {
        log.accept(quest);
        close();
        host.questTaken();
        host.toast(`Quest accepted: ${quest.title}`);
      }],
      ['Back', () => greet(npc)],
    ]);
  }

  function waiting(npc: NpcId, quest: Quest): void {
    show(npc, [node('h3', 'talk-quest', quest.title), node('p', 'talk-line', quest.waiting), node('h4', 'talk-head', 'Still needed'), needs(quest)], [['Back', () => greet(npc)]]);
  }

  function handIn(npc: NpcId, quest: Quest): void {
    let chosen: string | undefined;
    const finish = (): void => {
      if (chosen && !host.bag.add(chosen)) return host.toast('Your bag is full. Make room first.');
      if (quest.gift && !host.bag.add(quest.gift)) return host.toast('Your bag is full. Make room first.');
      if (quest.coins) host.bag.earn(quest.coins);
      if (quest.teaches) host.learn(quest.teaches);
      log.complete(quest);
      host.toast(`${quest.title} complete`);
      // Whoever has more to say right away keeps talking: the next quest opens without closing the page.
      const next = log.at(npc).find((entry) => entry.mode !== 'waiting');
      if (!next) close();
      else if (next.mode === 'offer') offer(npc, next.quest);
      else handIn(npc, next.quest);
    };
    // The fanfare starts with the thanks, so it has time to play while they are read.
    const page = (): void => {
      host.questDone();
      show(npc, [node('h3', 'talk-quest', quest.title), node('p', 'talk-line', quest.thanks), ...gives(quest, (reward) => {
        chosen = reward;
        actions.querySelector('button')?.removeAttribute('disabled');
      })], [['Complete quest', finish, !!quest.rewards], ['Cancel', close]]);
    };
    if (!quest.goal) return page();
    // First the check that everything is there, then the thanks and the reward.
    show(npc, [node('h3', 'talk-quest', quest.title), node('p', 'talk-done', 'Completed'), node('p', 'talk-line', quest.check), node('h4', 'talk-head', 'Required'), needs(quest)], [['Continue', page], ['Cancel', close]]);
  }

  function greet(npc: NpcId): void {
    const about = log.at(npc);
    const wares = NPCS[npc].wares;
    if (about.length === 0 && !wares) {
      const turn = barkTurn.get(npc) ?? 0;
      barkTurn.set(npc, turn + 1);
      show(npc, [node('p', 'talk-line', NPCS[npc].barks[turn % NPCS[npc].barks.length])], []);
      barkTimer = window.setTimeout(close, 4200);
      return;
    }
    const list = node('ul', 'talk-list');
    for (const { quest, mode } of about) {
      const row = node('li', 'talk-list-row');
      const pick = node('button', `talk-pick talk-pick-${mode}`);
      pick.type = 'button';
      pick.append(node('span', 'talk-pick-mark', mode === 'turnIn' ? '!' : '?'), node('span', 'talk-pick-title', quest.title));
      pick.addEventListener('click', () => (mode === 'offer' ? offer(npc, quest) : mode === 'turnIn' ? handIn(npc, quest) : waiting(npc, quest)));
      row.append(pick);
      list.append(row);
    }
    // A teacher offers their trade in the same list, until it is learned.
    const teaches = NPCS[npc].teaches;
    if (teaches && (host.canLearn(teaches) === 'yes' || host.canLearn(teaches) === 'level')) {
      const row = node('li', 'talk-list-row');
      const pick = node('button', 'talk-pick');
      pick.type = 'button';
      const ready = host.canLearn(teaches) === 'yes';
      pick.append(icon('trades', 'talk-pick-icon'), node('span', 'talk-pick-title', ready ? 'Learn this trade' : 'Learn this trade (from level 15)'));
      (pick as HTMLButtonElement).disabled = !ready;
      pick.addEventListener('click', () => {
        host.learn(teaches);
        close();
      });
      row.append(pick);
      list.append(row);
    }
    // An innkeeper lets a wanderer make the inn their home: the homestone brings them back to it from anywhere.
    if (NPCS[npc].role === 'Innkeeper' && !host.homeHere()) {
      const row = node('li', 'talk-list-row');
      const pick = node('button', 'talk-pick');
      pick.type = 'button';
      pick.append(icon('homestone', 'talk-pick-icon'), node('span', 'talk-pick-title', 'Make this inn your home'));
      pick.addEventListener('click', () => {
        host.makeHome();
        close();
      });
      row.append(pick);
      list.append(row);
    }
    // Trading stands in the list like a quest does, with the bag for its mark.
    if (wares) {
      const row = node('li', 'talk-list-row');
      const pick = node('button', 'talk-pick');
      pick.type = 'button';
      pick.append(icon('bag', 'talk-pick-icon'), node('span', 'talk-pick-title', 'Trade'));
      pick.addEventListener('click', () => {
        close();
        host.trade(npc, wares);
      });
      row.append(pick);
      list.append(row);
    }
    // A word in the elves' tongue first, then what this one has to say today: their greeting, or one of the
    // things they mutter, a different one on each visit.
    const lines = [NPCS[npc].greeting, ...NPCS[npc].barks];
    const said = node('p', 'talk-line', lines[((voiceTurn.get(npc) ?? 1) - 1) % lines.length]);
    const hail = node('p', 'talk-tongue');
    hail.textContent = hailed;
    show(npc, [hail, said, list], [['Goodbye', () => farewell(npc)]]);
  }

  /** Leaving a villager: they send the wanderer off with a word of parting. */
  function farewell(npc: NpcId): void {
    close();
    host.toast(`${NPCS[npc].name}: ${elvenFarewell()}`);
  }

  return {
    journal(questId) {
      const quest = QUESTS.find((q) => q.id === questId);
      if (!quest) return;
      const ready = log.phase(quest) === 'ready';
      show(
        'journal',
        [
          node('h3', 'talk-quest', quest.title),
          ...(ready ? [node('p', 'talk-done', 'Completed')] : []),
          node('p', 'talk-hint', `Given by ${NPCS[quest.giver].name}`),
          node('p', 'talk-line', quest.offer),
          node('h4', 'talk-head', ready ? 'Done' : 'What to do'),
          needs(quest),
          node('h4', 'talk-head', 'Hand in to'),
          node('p', 'talk-line', NPCS[quest.turnIn].name),
          ...gives(quest),
        ],
        [['Close', close]],
      );
    },
    open(npc) {
      // Every visit starts with a short spoken greeting, a different one each time.
      const turn = voiceTurn.get(npc) ?? 0;
      voiceTurn.set(npc, turn + 1);
      hailed = elvenGreeting();
      host.greet(npc, turn % NPCS[npc].barks.length);
      greet(npc);
    },
    close,
    get withNpc() {
      return current;
    },
  };
}
