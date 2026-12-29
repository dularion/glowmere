/**
 * The gathering places as the world keeps them (Antonia, 2026-12-29: "if she reloads the game, they respawn. Since
 * this is global for everyone, they shouldn't ... somebody can take it away from another player on the same realm").
 *
 * A herb, a vein or a dig site is everybody's. Whoever finishes working one asks the server for what is there; the
 * first to ask gets it, and every game is told that the place is empty and for how long (`NODE_BACK`,
 * shared/protocol.ts). The server keeps the time, so a page loaded anew finds the place as empty as it was.
 *
 * The places a character has gathered at are remembered for the maps ("once I've picked one up, you should mark
 * them on the map and with the same icon"): by what grows there and where, not by a number, so that a place added
 * to the list later moves none of them.
 */
import type { Node } from './trades.ts';
import type { Target } from './village.ts';

/** How long the server is given to answer, in milliseconds. */
const ANSWER_WITHIN = 4000;

export interface NodesHost {
  /** The things of the world; the gathering places among them are called `node-<number>`. */
  targets(): Target[];
  /** Asks the server for what is at a place. False when the server cannot be reached. */
  ask(node: number): boolean;
  /** This player's number. */
  mine(): number;
  /** Whether one more of a thing has room in the bag. */
  room(item: string): boolean;
  /** Puts what was there into the bag and tells the trade and the quests; false when it could not be taken. */
  take(node: Node): boolean;
  toast(text: string): void;
  /** Where the places this character has found are kept on the device. */
  key: string;
}

/** A place the character has gathered at before: for the maps. */
export interface Find {
  x: number;
  z: number;
  /** What is gathered there: its icon marks the place. */
  item: string;
  node: Node;
  /** Empty right now. */
  away: boolean;
}

export interface Nodes {
  /** The work on a place is done: asks for what is there. */
  want(target: Target): void;
  /** The server's word that a place was emptied: `by` got what was there, and it is back in `back` seconds. */
  picked(node: number, by: number, back: number): void;
  /** On coming in: the places that are empty right now. */
  empty(list: [number, number][]): void;
  finds(): Find[];
}

const nameOf = (node: Node): string => `${node.item}@${Math.round(node.x * 2) / 2},${Math.round(node.z * 2) / 2}`;

export function buildNodes(host: NodesHost): Nodes {
  /** The gathering places by their number, read off the world once it stands. */
  let places: Map<number, Target> | null = null;
  const placeOf = (node: number): Target | undefined => {
    places ??= new Map(host.targets().flatMap((target): [number, Target][] => (target.node && target.id.startsWith('node-') ? [[Number(target.id.slice(5)), target]] : [])));
    return places.get(node);
  };
  /** The places that are empty, each with the timer that fills it again. */
  const gone = new Map<number, number>();
  /** What this game has asked the server for and not heard back about. */
  let asked: { node: number; timer: number } | null = null;

  let known = new Set<string>();
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(host.key) ?? '[]');
    if (Array.isArray(kept)) known = new Set(kept.filter((one): one is string => typeof one === 'string'));
  } catch {
    // Nothing kept, or nothing readable: the character has found no place yet.
  }
  const remember = (node: Node): void => {
    if (known.has(nameOf(node))) return;
    known.add(nameOf(node));
    localStorage.setItem(host.key, JSON.stringify([...known]));
  };

  /** Empties a place for so many seconds. */
  function away(node: number, seconds: number): void {
    const target = placeOf(node);
    if (!target) return;
    window.clearTimeout(gone.get(node));
    target.live = false;
    target.object.visible = false;
    gone.set(node, window.setTimeout(() => {
      gone.delete(node);
      target.live = true;
      target.object.visible = true;
    }, seconds * 1000));
  }

  return {
    want(target) {
      const node = target.node;
      if (!node || asked) return;
      // Asked before the place is emptied for everyone: a full bag must not cost the others their herb.
      if (!host.room(node.item)) return host.toast('Your bag is full. Make room first.');
      const number = Number(target.id.slice(5));
      if (!host.ask(number)) return host.toast('The world does not answer right now. Try again in a moment.');
      asked = { node: number, timer: window.setTimeout(() => {
        asked = null;
        host.toast('The world does not answer right now. Try again in a moment.');
      }, ANSWER_WITHIN) };
    },
    picked(node, by, back) {
      away(node, back);
      if (asked?.node !== node) return;
      window.clearTimeout(asked.timer);
      asked = null;
      const target = placeOf(node);
      if (by !== host.mine() || !target?.node) return host.toast('Someone else was quicker.');
      if (host.take(target.node)) remember(target.node);
    },
    empty(list) {
      for (const [node, back] of list) away(node, back);
    },
    finds() {
      if (!known.size) return [];
      placeOf(0);
      const list: Find[] = [];
      for (const [number, target] of places ?? []) {
        if (target.node && known.has(nameOf(target.node))) list.push({ x: target.x, z: target.z, item: target.node.item, node: target.node, away: gone.has(number) });
      }
      return list;
    },
  };
}
