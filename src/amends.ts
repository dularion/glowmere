/**
 * Corrections to single characters' saved games. A saved game lives on its player's device and is only copied to
 * the server, so it cannot be mended there while that player is in the game: the next save would bring the old
 * state back, or the mended one would overwrite what was played since. So a correction is written down here and
 * carried out on the character's own device, once, the next time it enters the game.
 */
interface Amend {
  /** Its own name: a device carries each correction out once. */
  id: string;
  /** The character it is for. */
  who: string;
  /** Quests to take out of the log. One that is already done is never taken out. */
  drop: string[];
  /** The day after which it is no longer carried out, so that it cannot undo something the player did much later. */
  until: string;
}

const AMENDS: Amend[] = [
  // One character got these three of the Willow Road while quests taken by one of a party were still taken for
  // all of it. He is still in the Dawnglade and never spoke to their giver (Antonia, 2026-12-28).
  { id: '2026-12-28-first-area-only', who: 'max', drop: ['cart', 'cargo', 'crows'], until: '2027-01-12' },
];

/** Carries out what is written down for a character, before its quest log is read. */
export function amend(who: string): void {
  const doneKey = `glimmerholt.amended.${who}`;
  let done: string[] = [];
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(doneKey) ?? '[]');
    if (Array.isArray(kept)) done = kept.filter((one): one is string => typeof one === 'string');
  } catch {
    done = [];
  }
  for (const one of AMENDS) {
    if (one.who.toLowerCase() !== who.toLowerCase() || done.includes(one.id) || Date.now() > Date.parse(one.until)) continue;
    const key = `glimmerholt.quests.${who}`;
    const raw = localStorage.getItem(key);
    // Nothing saved here yet: there is nothing to mend on this device, and it is tried again next time.
    if (raw === null) continue;
    try {
      const saved = JSON.parse(raw) as { quests?: Record<string, { phase?: string }> };
      for (const quest of one.drop) if (saved.quests?.[quest] && saved.quests[quest].phase !== 'done') delete saved.quests[quest];
      localStorage.setItem(key, JSON.stringify(saved));
      done.push(one.id);
    } catch {
      // An unreadable log is left as it is; the game starts it afresh by itself.
    }
  }
  localStorage.setItem(doneKey, JSON.stringify(done));
}

/** Says on the device that a character was taken home, until the game has told its player so. */
export const resettledKey = (who: string): string => `glimmerholt.resettled.${who}`;

/**
 * Takes a character home that stands in a land its people no longer sets out in (Antonia, 2026-12-30, of a dwarf
 * that still stood in the Sheaflands after the dwarves had been given Coldkettle: "can we fix those dwarves?").
 * On the character's own device, like every correction here: its saved place becomes `home`, and the quests of
 * the land it leaves that are still running are taken out of its log (`quests`: how their ids begin), because
 * nothing leads back there; what it handed in stays, with all it earned. It goes by where the character stands
 * and keeps no mark of having been done: so it holds on every device the character is played on, and is over
 * once the place has changed. Says whether it moved the character.
 */
export function resettle(who: string, strayed: (x: number) => boolean, home: Record<string, number>, quests: string): boolean {
  const atKey = `glimmerholt.at.${who}`;
  let x: unknown;
  try {
    x = (JSON.parse(localStorage.getItem(atKey) ?? 'null') as { x?: unknown } | null)?.x;
  } catch {
    return false;
  }
  // No place on this device: such a character sets out where its people does, by itself.
  if (typeof x !== 'number' || !strayed(x)) return false;
  localStorage.setItem(atKey, JSON.stringify(home));
  localStorage.setItem(resettledKey(who), '1');
  const key = `glimmerholt.quests.${who}`;
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as { quests?: Record<string, { phase?: string }> } | null;
    if (saved?.quests) {
      for (const id of Object.keys(saved.quests)) if (id.startsWith(quests) && saved.quests[id].phase !== 'done') delete saved.quests[id];
      localStorage.setItem(key, JSON.stringify(saved));
    }
  } catch {
    // An unreadable log is left as it is; the game starts it afresh by itself.
  }
  return true;
}
