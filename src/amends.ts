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
