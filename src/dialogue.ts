import { ITEMS, icon, itemLine, type Bag } from './bag.ts';
import { tr } from './lang.ts';
import { GREETINGS, elvenFarewell, elvenGreeting, plainFarewell } from './tongue.ts';
import { FREE, TRADES, TRADES_MOST, type TradeId } from './trades.ts';
import { TWO_TRADES } from './story.ts';
import { NPCS, QUESTS, giftOf, type NpcId, type Quest, type QuestLog } from './quests.ts';

/**
 * Talking to someone in the village, page by page: their greeting with the quests they have,
 * then one quest (what it asks, what it gives), then handing it in and choosing a reward.
 */

export interface DialogueHost {
  log: QuestLog;
  bag: Bag;
  /** The player's calling, as its place in `choices.calling`: some gifts differ by it. */
  calling: number;
  /** Opens the merchant's panel. */
  trade(keeper: NpcId, wares: string[]): void;
  toast(text: string): void;
  /** Plays one of the villager's spoken greetings; `line` counts through their barks. */
  /** The spoken greeting: the villager's own line of that number where they have a voice, else the elvish greeting `hail`. */
  greet(npc: NpcId, line: number, hail: number): void;
  /** Whether this villager greets in the elves' tongue. The farm folk of the Sheaflands do not: they are told `hail` -1 and say a plain goodbye. */
  elvish?(npc: NpcId): boolean;
  /** The sounds for taking a quest and for handing one in. */
  questTaken(): void;
  /** A task is laid before the player. */
  questOffered(): void;
  /** Whether this inn is the character's home already, and making it so. */
  homeHere(): boolean;
  makeHome(): void;
  questDone(): void;
  /** For a teacher: whether their trade can be learned now, and learning it. */
  canLearn(trade: string): 'yes' | 'known' | 'level' | 'earned' | 'full';
  learn(trade: string): void;
  /** The trades the character holds that count towards the two it may have. */
  chosenTrades(): string[];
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
    const present = giftOf(quest, host.calling);
    if (present) {
      const gift = node('div', 'talk-reward');
      gift.append(icon(present, 'talk-reward-icon'), node('span', 'talk-reward-name', ITEMS[present].name), node('span', 'talk-reward-line', itemLine(present)));
      parts.push(gift);
    }
    if (quest.teaches) {
      const taught = node('div', 'talk-reward');
      // With both places taken it cannot be learned yet: the teacher keeps the offer open until there is room.
      const room = FREE.includes(quest.teaches as TradeId) || host.chosenTrades().length < TRADES_MOST;
      taught.append(icon(TRADES[quest.teaches as TradeId].art, 'talk-reward-icon'), node('span', 'talk-reward-name', TRADES[quest.teaches as TradeId].name), node('span', 'talk-reward-line', room ? 'You learn this trade' : 'You hold two trades already: give one up, then learn it here'));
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
    show(npc, [node('h3', 'talk-quest', quest.title), node('p', 'talk-line', quest.offer), ...(quest.warning ? [node('p', 'talk-warning', quest.warning)] : []), node('h4', 'talk-head', 'What to do'), needs(quest), ...gives(quest)], [
      ['Accept', () => {
        // What the work needs is handed over with it.
        if (quest.carries && !host.bag.holds(quest.carries) && !host.bag.add(quest.carries)) return host.toast('Your bag is full. Make room first.');
        log.accept(quest);
        close();
        host.questTaken();
        host.toast(`Quest accepted: ${quest.title}`);
      }],
      ['Back', () => greet(npc)],
    ]);
  }

  function waiting(npc: NpcId, quest: Quest): void {
    show(npc, [node('h3', 'talk-quest', quest.title), node('p', 'talk-line', quest.waiting), ...(quest.warning ? [node('p', 'talk-warning', quest.warning)] : []), node('h4', 'talk-head', 'Still needed'), needs(quest)], [['Back', () => greet(npc)]]);
  }

  function handIn(npc: NpcId, quest: Quest): void {
    let chosen: string | undefined;
    const finish = (): void => {
      if (chosen && !host.bag.add(chosen)) return host.toast('Your bag is full. Make room first.');
      const present = giftOf(quest, host.calling);
      if (present && !host.bag.add(present)) return host.toast('Your bag is full. Make room first.');
      if (quest.coins) host.bag.earn(quest.coins);
      if (quest.carries) host.bag.spend(quest.carries);
      log.complete(quest);
      host.toast(`${quest.title} complete`);
      // After the quest counts as done: a trade that has to be earned is only taught to someone who has. What it
      // says comes last, so that a refusal for want of room is what the player reads.
      if (quest.teaches) host.learn(quest.teaches);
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

  /**
   * The page a teacher shows before their trade is learned: what it is, and the rule that only two may be held
   * (cooking and fishing aside). With both places taken it says how to make room instead of teaching.
   */
  function choose(npc: NpcId, id: TradeId): void {
    const trade = TRADES[id];
    const held = host.chosenTrades().map((one) => TRADES[one as TradeId].name);
    const full = host.canLearn(id) === 'full';
    const parts = [node('h3', 'talk-quest', trade.name), node('p', 'talk-line', trade.about)];
    if (FREE.includes(id)) parts.push(node('p', 'talk-line', `${trade.name} does not count towards your two trades. Anyone may learn it.`));
    else {
      parts.push(
        node('p', 'talk-warning', TWO_TRADES),
        node('p', 'talk-line', held.length ? `Your trades so far: ${held.join(' · ')}` : 'You have not chosen a trade yet.'),
        node('p', 'talk-line', full ? 'Both your places are taken. Give a trade up in the Trades window (K) to make room: everything you learned in it is lost.' : 'You can give a trade up later in the Trades window (K), but everything you learned in it is lost.'),
      );
    }
    const back = (): void => greet(npc);
    show(npc, parts, full ? [['Back', back]] : [[`Learn ${trade.name}`, () => {
      host.learn(id);
      close();
    }], ['Not yet', back]]);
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
    if (teaches && ['yes', 'level', 'full'].includes(host.canLearn(teaches))) {
      const row = node('li', 'talk-list-row');
      const pick = node('button', 'talk-pick');
      pick.type = 'button';
      // Nothing is learned by one click: first comes the page with the rule of two trades.
      const ready = host.canLearn(teaches) !== 'level';
      pick.append(icon('trades', 'talk-pick-icon'), node('span', 'talk-pick-title', ready ? 'Learn this trade' : 'Learn this trade (from level 15)'));
      (pick as HTMLButtonElement).disabled = !ready;
      pick.addEventListener('click', () => choose(npc, teaches as TradeId));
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
    hail.hidden = !hailed;
    show(npc, [hail, said, list], [['Goodbye', () => farewell(npc)]]);
  }

  /** Leaving a villager: they send the wanderer off with a word of parting. */
  function farewell(npc: NpcId): void {
    close();
    host.toast(`${NPCS[npc].name}: ${(host.elvish?.(npc) ?? true) ? elvenFarewell() : tr(plainFarewell())}`);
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
          ...(quest.warning ? [node('p', 'talk-warning', quest.warning)] : []),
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
      // What is shown is what is heard: the same greeting in words and in the villager's voice.
      const hail = (host.elvish?.(npc) ?? true) ? elvenGreeting() : -1;
      hailed = GREETINGS[hail] ?? '';
      host.greet(npc, turn % NPCS[npc].barks.length, hail);
      greet(npc);
    },
    close,
    get withNpc() {
      return current;
    },
  };
}
