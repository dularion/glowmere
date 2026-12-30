import { ITEMS, withCoins, type Bag } from './bag.ts';
import { tr } from './lang.ts';
import { tile } from './panels.ts';
import { TRADE_MOST, TRADE_THINGS, type TradeOp } from '../shared/protocol.ts';

/**
 * Trading between two players (a playtester, 2026-12-30: "add trading with other players"). One asks, the other says
 * yes, and a window opens for both beside the bag: each lays things of their bag and coins into it, sees what the
 * other lays in, and says when they are ready. Any change to either offer takes both "ready" back. Nothing changes
 * hands until both have set their seal on the very same deal (a short mark worked out from both offers): only a
 * game that holds its own seal and the other's, and finds them alike, swaps. So a change that crosses a "ready" on
 * the wire ends in two seals that differ, and nothing happens.
 *
 * The server only passes the words on (`trade` in shared/protocol.ts). Bags live on each player's device, so each
 * game takes out what it gives and puts in what it gets.
 */
export interface TradeHost {
  bag: Bag;
  me: { x: number; z: number };
  myId(): number;
  /** Another player's name and place; nothing once they have gone. */
  player(id: number): { name: string; x: number; z: number } | null;
  send(to: number, op: TradeOp, more?: { items?: string[]; coins?: number; seal?: string }): void;
  toast(text: string): void;
  /** A question with two answers; `otherwise` when the second is given. */
  ask(text: string, yes: string, then: () => void, no: string, otherwise: () => void): void;
  /** Whether the player can trade right now: not as a spirit, not lying beaten. */
  able(): boolean;
  /** The bag comes up beside the trade, and is drawn anew when what is offered from it changes. */
  showBag(): void;
  /** The sound of things changing hands. */
  rustle(): void;
  /** Told when a trade has gone through. */
  dealt?(): void;
}

export interface Trade {
  /** Asks another player to trade. */
  ask(id: number): void;
  /** A word about a trade from another player. */
  from(id: number, name: string, op: TradeOp, items?: string[], coins?: number, mark?: string): void;
  /** While a trade is open, whom the things of the bag are offered to by a click: the bag window asks. */
  offering(): { name: string; give(id: string): void } | null;
  /** Every frame: a partner who has gone, or walked off, ends the trade. */
  tick(): void;
  /** Ends an open trade. True when one was open. */
  close(): boolean;
}

/** How near two players have to stand to begin a trade, and how far apart ends it. */
const TRADE_REACH = 12;
const TRADE_FAR = 25;
/** The most coins one side can lay into a trade: what the server passes on. */
const COINS_MOST = 100_000_000;

interface Side {
  items: string[];
  coins: number;
}

const byId = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

export function buildTrade(host: TradeHost): Trade {
  const { bag, me } = host;
  /** Whom this player has asked and not yet heard from. */
  let asked: number | null = null;
  let deal: { with: number; name: string; mine: Side; theirs: Side; ready: boolean; theirReady: boolean; seal: string | null; theirSeal: string | null } | null = null;
  const panel = byId('trade');
  const coinsField = byId<HTMLInputElement>('trade-coins');

  const held = (id: string): number => bag.stacks.find((stack) => stack.id === id)?.count ?? 0;
  const offered = (side: Side, id: string): number => side.items.filter((one) => one === id).length;
  /** Whether everything this player has laid in is still theirs to give. */
  const holds = (side: Side): boolean => side.coins <= bag.coins && [...new Set(side.items)].every((id) => offered(side, id) <= held(id));
  /** Whether what the other lays in would find room: every kind of thing not in the bag yet needs a place. */
  const roomFor = (side: Side): boolean => bag.stacks.length + new Set(side.items.filter((id) => held(id) === 0)).size <= bag.size;
  /**
   * The mark of a deal, the same in both games: who gives what, the player with the lower number first. A short
   * token, because that is what the server passes on.
   */
  function sealOf(): string {
    if (!deal) return '';
    const sides: [number, Side][] = [[host.myId(), deal.mine], [deal.with, deal.theirs]];
    const text = sides.sort((a, b) => a[0] - b[0]).map(([id, side]) => `${id}:${[...side.items].sort().join(',')}:${side.coins}`).join('|');
    let hash = 5381;
    for (let i = 0; i < text.length; i++) hash = (Math.imul(hash, 33) ^ text.charCodeAt(i)) >>> 0;
    return `${hash.toString(36)}-${text.length}`;
  }

  function draw(): void {
    panel.hidden = !deal;
    if (!deal) return;
    const now = deal;
    byId('trade-name').textContent = tr(`Trade with ${now.name}`);
    byId('trade-their-head').textContent = tr(`${now.name} gives`);
    const tiles = (side: Side, take?: (id: string) => void): HTMLElement[] => {
      const kinds = [...new Set(side.items)];
      return Array.from({ length: TRADE_MOST }, (_, at) => {
        const id = kinds[at];
        return id ? tile(id, offered(side, id), take ? 'Click to take it back.' : '', take && (() => take(id))) : tile(undefined, 0, '');
      });
    };
    byId('trade-mine').replaceChildren(...tiles(now.mine, (id) => {
      now.mine.items.splice(now.mine.items.lastIndexOf(id), 1);
      changed();
    }));
    byId('trade-theirs').replaceChildren(...tiles(now.theirs));
    if (document.activeElement !== coinsField) coinsField.value = String(now.mine.coins);
    coinsField.max = String(Math.min(bag.coins, COINS_MOST));
    byId('trade-their-coins').replaceChildren(...(now.theirs.coins > 0 ? withCoins(tr(`${now.theirs.coins} glimmer`)) : [tr('No coins')]));
    const state = (ready: boolean): string => tr(ready ? 'Ready' : 'Still choosing');
    byId('trade-mine-state').textContent = state(now.ready);
    byId('trade-mine-state').classList.toggle('trade-ready', now.ready);
    byId('trade-their-state').textContent = state(now.theirReady);
    byId('trade-their-state').classList.toggle('trade-ready', now.theirReady);
    byId('trade-go').textContent = tr(now.ready ? 'Not ready after all' : 'Ready to trade');
    host.showBag();
  }

  /** An offer has changed, this player's or the other's: nobody is ready any more, and no seal holds. */
  function unsettle(): void {
    if (deal) Object.assign(deal, { ready: false, theirReady: false, seal: null, theirSeal: null });
  }
  function changed(): void {
    if (!deal) return;
    unsettle();
    host.send(deal.with, 'offer', { items: deal.mine.items, coins: deal.mine.coins });
    draw();
  }
  function begin(id: number, name: string): void {
    asked = null;
    deal = { with: id, name, mine: { items: [], coins: 0 }, theirs: { items: [], coins: 0 }, ready: false, theirReady: false, seal: null, theirSeal: null };
    draw();
  }
  function end(why?: string): void {
    if (!deal) return;
    deal = null;
    draw();
    if (why) host.toast(why);
  }
  /** Both are ready: this game sets its seal on the deal as it sees it. */
  function seal(): void {
    if (!deal) return;
    // What was laid in may have been used up meanwhile: then the offer is no longer true.
    if (!holds(deal.mine)) {
      deal.mine = { items: deal.mine.items.filter((id, at, all) => all.slice(0, at + 1).filter((one) => one === id).length <= held(id)), coins: Math.min(deal.mine.coins, bag.coins) };
      host.toast('You no longer have all of what you offered');
      return changed();
    }
    deal.seal = sealOf();
    host.send(deal.with, 'done', { seal: deal.seal });
    settle();
  }
  /** With both seals on the same deal, the things change hands; two seals that differ mean the offers crossed. */
  function settle(): void {
    if (!deal?.seal || !deal.theirSeal) return;
    if (deal.seal !== deal.theirSeal) return changed();
    const { mine, theirs, name } = deal;
    for (const id of mine.items) bag.spend(id);
    for (const id of theirs.items) bag.add(id);
    if (theirs.coins - mine.coins !== 0) bag.earn(theirs.coins - mine.coins);
    host.rustle();
    host.dealt?.();
    end(`Traded with ${name}`);
  }

  coinsField.addEventListener('input', () => {
    if (!deal) return;
    const coins = Math.min(Math.max(Math.floor(Number(coinsField.value) || 0), 0), bag.coins, COINS_MOST);
    if (coins === deal.mine.coins) return;
    deal.mine.coins = coins;
    changed();
  });
  coinsField.addEventListener('change', () => {
    if (deal) coinsField.value = String(deal.mine.coins);
  });
  byId('trade-go').addEventListener('click', () => {
    if (!deal) return;
    // Taking "ready" back is saying the offer anew, which takes the other's back as well.
    if (deal.ready) return changed();
    if (!roomFor(deal.theirs)) return host.toast('Make room in your bag first');
    deal.ready = true;
    host.send(deal.with, 'ready');
    if (deal.theirReady) seal();
    draw();
  });
  byId('trade-close').addEventListener('click', () => void close());

  function close(): boolean {
    if (!deal) return false;
    host.send(deal.with, 'cancel');
    end();
    return true;
  }

  return {
    ask(id) {
      const other = host.player(id);
      if (!other || !host.able()) return;
      if (deal) return host.toast('You are trading already');
      if (Math.hypot(other.x - me.x, other.z - me.z) > TRADE_REACH) return host.toast('Too far away to trade');
      asked = id;
      host.send(id, 'ask');
      host.toast(`Asked ${other.name} to trade`);
    },
    from(id, name, op, items, coins, mark) {
      if (op === 'ask') {
        // Busy, or in no state to trade: the asker hears a no.
        if (deal || !host.able()) return host.send(id, 'no');
        return host.ask(`${name} wants to trade with you`, 'Trade', () => {
          if (deal || !host.player(id)) return;
          host.send(id, 'yes');
          begin(id, name);
        }, 'Decline', () => host.send(id, 'no'));
      }
      if (op === 'yes' || op === 'no') {
        if (asked !== id) return;
        asked = null;
        if (op === 'yes' && !deal) begin(id, name || host.player(id)?.name || '');
        else if (op === 'no') host.toast(name ? `${name} does not want to trade right now` : 'Nobody there to trade with');
        return;
      }
      if (!deal || deal.with !== id) return;
      if (op === 'offer') {
        // Only things that exist, and no more of them than a trade holds.
        deal.theirs = { items: (items ?? []).filter((item) => item in ITEMS).slice(0, TRADE_THINGS), coins: Math.min(Math.max(coins ?? 0, 0), COINS_MOST) };
        unsettle();
        draw();
      } else if (op === 'ready') {
        deal.theirReady = true;
        if (deal.ready) seal();
        draw();
      } else if (op === 'done') {
        deal.theirSeal = mark ?? '';
        // Their seal on a deal this player is not ready for: the offers crossed, and they are told the offer anew.
        if (!deal.ready) return changed();
        if (deal.seal) settle();
        else seal();
      } else if (op === 'cancel') end(`${name} has ended the trade`);
    },
    offering() {
      if (!deal) return null;
      const now = deal;
      return {
        name: now.name,
        give(id) {
          if (offered(now.mine, id) >= held(id)) return host.toast('You have no more of that to offer');
          if (new Set([...now.mine.items, id]).size > TRADE_MOST || now.mine.items.length >= TRADE_THINGS) return host.toast('A trade holds no more than that');
          now.mine.items.push(id);
          changed();
        },
      };
    },
    tick() {
      if (!deal) return;
      const other = host.player(deal.with);
      if (!other) return end(`${deal.name} has gone: the trade is off`);
      if (Math.hypot(other.x - me.x, other.z - me.z) > TRADE_FAR) {
        host.send(deal.with, 'cancel');
        end('Too far apart: the trade is off');
      }
    },
    close,
  };
}
