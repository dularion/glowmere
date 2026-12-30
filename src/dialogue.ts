import { ITEMS, icon, itemFacts, itemLine, showQuality, withCoins, type Bag } from './bag.ts';
import { describeItem, wornBeside } from './tip.ts';
import { tr } from './lang.ts';
import { CHILD_GREETINGS, GREETINGS, PLAIN_GREETINGS, childFarewell, childGreeting, elvenFarewell, elvenGreeting, plainFarewell, plainGreeting } from './tongue.ts';
import { FREE, TRADES, type TradeId } from './trades.ts';
import { TWO_TRADES } from './story.ts';
import { NPCS, giftOf, type NpcId, type Quest, type QuestLog } from './quests.ts';
import type { Lead } from './leads.ts';
import { goalPictures, itemArt, type GoalArtHost } from './questart.ts';
import { BRIEFS } from './briefs.ts';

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
  /** `tongue` says which greetings `hail` counts in: the elves', the plain ones, or a child's. */
  greet(npc: NpcId, line: number, hail: number, tongue: 'elven' | 'plain' | 'child'): void;
  /** Whether this villager is a child: a child greets and parts in a child's words, whatever its people. */
  child?(npc: NpcId): boolean;
  /** Whether this villager greets in the elves' tongue. The farm folk of the Sheaflands do not: they are told `hail` -1 and say a plain goodbye. */
  elvish?(npc: NpcId): boolean;
  /** The sounds for taking a quest and for handing one in. */
  questTaken(): void;
  /** Paper is taken in hand: the window comes up, or a quest's page is turned to. */
  paper(): void;
  /** Whether this inn is the character's home already, and making it so. */
  homeHere(): boolean;
  makeHome(): void;
  questDone(): void;
  /** For a teacher: whether their trade can be learned now, and learning it. */
  canLearn(trade: string): 'yes' | 'known' | 'level' | 'full';
  learn(trade: string): void;
  /** The trades the character holds that count towards the two it may have. */
  chosenTrades(): string[];
  /** Where a quest's work is done, and where whoever takes it in stands: the lines of its summary. */
  leads(quest: Quest): Lead[];
  handIn(quest: Quest): Lead | null;
  /** What the pictures beside a quest's goal are made from: the skills' names and the pictures of things in the world. */
  art: GoalArtHost;
}

export interface Dialogue {
  open(npc: NpcId): void;
  /** The page of a running quest, for the quest book: its story, what it still needs, where to hand it in, what it gives. */
  page(quest: Quest): HTMLElement[];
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

  /** Fills the page. `who` is the villager being talked to. */
  function show(who: NpcId, parts: HTMLElement[], buttons: [string, () => void, boolean?][]): void {
    window.clearTimeout(barkTimer);
    current = who;
    byId('talk-name').textContent = NPCS[who].name;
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

  /** The quest in a sentence or two, to stand under "What to do" (src/briefs.ts); nothing for a quest that has none yet. */
  const brief = (quest: Quest): HTMLElement[] => (BRIEFS[quest.id] ? [node('p', 'talk-brief', BRIEFS[quest.id])] : []);

  function needs(quest: Quest): HTMLElement {
    const list = node('ul', 'talk-needs');
    if (quest.goal) {
      const got = Math.min(log.count(quest), quest.goal.count);
      const row = node('li', got >= quest.goal.count ? 'talk-need talk-need-met' : 'talk-need');
      // What is asked for stands before the line as a picture: the thing as the bag shows it, the skill, the thing in the world.
      row.append(...goalPictures(quest, host.art, 'goal-art'), node('span', 'talk-need-words', `${got}/${quest.goal.count} ${quest.goal.label}`));
      list.append(row);
    } else {
      list.append(node('li', 'talk-need', `Speak with ${NPCS[quest.turnIn].name}`));
    }
    return list;
  }

  /** One line of the way: the place in bold, a few words on where that is, and under it what is got or done there. */
  function lead(line: Lead): HTMLElement {
    const said = (words: (string | string[])[]): string => words.map((word) => (typeof word === 'string' ? tr(word) : word.map(tr).join(', '))).join(' · ');
    const row = node('p', 'talk-lead');
    row.append(node('strong', 'talk-lead-place', line.bold));
    if (line.rest.length) row.append(` · ${said(line.rest)}`);
    (line.gets ?? []).forEach((got, i) => {
      // Already in the player's language: not put through the dictionary a second time.
      const gets = node('span', 'talk-lead-gets');
      gets.textContent = said(got);
      // A thing of the bag shows as the bag shows it.
      const item = line.art?.[i];
      if (item) gets.prepend(itemArt(item, 'goal-art goal-art-small'));
      row.append(gets);
    });
    return row;
  }

  /** Where to go for a quest: the land, the place in it, and what is got there. Nothing for a quest that only sends its taker to someone. */
  function whereTo(quest: Quest): HTMLElement[] {
    const lines = host.leads(quest);
    return lines.length ? [node('h4', 'talk-head', 'Where to go'), ...lines.map(lead)] : [];
  }

  /**
   * A reward's card: what it is, and beside it what is worn in its place now (a playtester, 2026-12-30: "i didnt
   * know what quest reward to pick because i wasnt sure what gear i wanted to replace"). On a touched screen a
   * reward to choose shows the card at the first tap and is picked at the second.
   */
  const compare = (card: HTMLElement, id: string, twice = false): void => describeItem(card, id, () => itemFacts(id), () => wornBeside(id, (slot) => host.bag.worn[slot]), twice);

  function gives(quest: Quest, pick?: (reward: string) => void): HTMLElement[] {
    const parts: HTMLElement[] = [node('h4', 'talk-head', 'Rewards'), node('p', 'talk-xp', `${quest.xp} experience`)];
    if (quest.coins) {
      const pay = node('p', 'talk-xp');
      pay.append(...withCoins(tr(`${quest.coins} glimmer`)));
      parts.push(pay);
    }
    const present = giftOf(quest, host.calling);
    if (present) {
      const gift = showQuality(node('div', 'talk-reward'), present);
      gift.append(icon(present, 'talk-reward-icon'), node('span', 'talk-reward-name', ITEMS[present].name), node('span', 'talk-reward-line', itemLine(present)));
      compare(gift, present);
      parts.push(gift);
    }
    if (!quest.rewards) return parts;
    parts.push(node('p', 'talk-hint', pick ? 'Choose one:' : 'You will choose one of:'));
    const list = node('div', 'talk-rewards');
    for (const reward of quest.rewards) {
      const card = showQuality(node(pick ? 'button' : 'div', 'talk-reward'), reward);
      card.append(icon(reward, 'talk-reward-icon'), node('span', 'talk-reward-name', ITEMS[reward].name), node('span', 'talk-reward-line', itemLine(reward)));
      compare(card, reward, !!pick);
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
    show(npc, [node('h3', 'talk-quest', quest.title), node('p', 'talk-line', quest.offer), ...(quest.warning ? [node('p', 'talk-warning', quest.warning)] : []), node('h4', 'talk-head', 'What to do'), ...brief(quest), needs(quest), ...whereTo(quest), ...gives(quest)], [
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
    show(npc, [node('h3', 'talk-quest', quest.title), node('p', 'talk-line', quest.waiting), ...(quest.warning ? [node('p', 'talk-warning', quest.warning)] : []), node('h4', 'talk-head', 'Still needed'), needs(quest), ...whereTo(quest)], [['Back', () => greet(npc)]]);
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
      // The fanfare and the drum belong to the moment the quest is finished.
      host.questDone();
      host.toast(`${quest.title} complete`);
      // Whoever has more to say right away keeps talking: the next quest opens without closing the page.
      const next = log.at(npc).find((entry) => entry.mode !== 'waiting');
      if (!next) close();
      else if (next.mode === 'offer') offer(npc, next.quest);
      else handIn(npc, next.quest);
    };
    // Handing in is one page (Antonia, 2026-12-30: "why do we have two steps? Combine the two"): that it is done,
    // the thanks and the reward. A quest's `check` line, which a first page used to say before this one, is no
    // longer shown, and neither is the list of what was asked for: it is all done, and it pushed the rewards to
    // choose from below the page's edge.
    show(npc, [
      node('h3', 'talk-quest', quest.title),
      node('p', 'talk-done', 'Completed'),
      node('p', 'talk-line', quest.thanks),
      ...gives(quest, (reward) => {
        chosen = reward;
        actions.querySelector('button')?.removeAttribute('disabled');
      }),
    ], [['Complete quest', finish, !!quest.rewards], ['Cancel', close]]);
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
      // A teacher's first task is for whoever has learned from them: it is laid before the new pupil at once.
      const first = log.at(npc).find((entry) => entry.mode === 'offer' && entry.quest.trade === id);
      if (first) offer(npc, first.quest);
      else close();
    }], ['Not yet', back]]);
  }

  function greet(npc: NpcId): void {
    const about = log.at(npc);
    const wares = NPCS[npc].wares;
    // A teacher offers their trade until it is learned, an innkeeper a home until theirs is the wanderer's.
    const teaches = NPCS[npc].teaches;
    const teaching = !!teaches && ['yes', 'level', 'full'].includes(host.canLearn(teaches));
    const lodging = NPCS[npc].role === 'Innkeeper' && !host.homeHere();
    // Whoever has nothing to offer says one of their lines and that is all.
    if (about.length === 0 && !wares && !teaching && !lodging) {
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
      pick.addEventListener('click', () => {
        host.paper();
        if (mode === 'offer') offer(npc, quest);
        else if (mode === 'turnIn') handIn(npc, quest);
        else waiting(npc, quest);
      });
      row.append(pick);
      list.append(row);
    }
    // A teacher offers their trade in the same list, until it is learned.
    if (teaches && teaching) {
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
    if (lodging) {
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
    host.toast(`${NPCS[npc].name}: ${host.child?.(npc) ? tr(childFarewell()) : (host.elvish?.(npc) ?? true) ? elvenFarewell() : tr(plainFarewell())}`);
  }

  return {
    page(quest) {
      const ready = log.phase(quest) === 'ready';
      return [
        node('h3', 'talk-quest', quest.title),
        ...(ready ? [node('p', 'talk-done', 'Completed')] : []),
        node('p', 'talk-hint', `Given by ${NPCS[quest.giver].name}`),
        node('p', 'talk-line', quest.offer),
        ...(quest.warning ? [node('p', 'talk-warning', quest.warning)] : []),
        node('h4', 'talk-head', ready ? 'Done' : 'What to do'),
        ...(ready ? [] : brief(quest)),
        needs(quest),
        ...(ready ? [] : whereTo(quest)),
        node('h4', 'talk-head', 'Hand in to'),
        lead(host.handIn(quest) ?? { bold: NPCS[quest.turnIn].name, rest: [] }),
        ...gives(quest),
      ];
    },
    open(npc) {
      // Every visit starts with a short spoken greeting, a different one each time.
      const turn = voiceTurn.get(npc) ?? 0;
      voiceTurn.set(npc, turn + 1);
      // What is shown is what is heard: the same greeting in words and in the villager's voice.
      // An elf greets in the elves' tongue, anyone else plainly, in the player's own, and a child as children do:
      // the same number shows the words and plays the voice.
      const tongue = host.child?.(npc) ? 'child' : (host.elvish?.(npc) ?? true) ? 'elven' : 'plain';
      const hail = tongue === 'child' ? childGreeting() : tongue === 'elven' ? elvenGreeting() : plainGreeting();
      hailed = tongue === 'child' ? tr(CHILD_GREETINGS[hail]) : tongue === 'elven' ? GREETINGS[hail] : tr(PLAIN_GREETINGS[hail]);
      host.greet(npc, turn % NPCS[npc].barks.length, hail, tongue);
      host.paper();
      greet(npc);
    },
    close,
    get withNpc() {
      return current;
    },
  };
}
