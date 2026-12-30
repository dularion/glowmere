/**
 * Skills grow by use (a playtester, 2026-12-30: "each time I hit someone with the whirlwind spell, I gain 1
 * whirlwind XP ... it always doubles the requirement so it starts to level up very very slowly at some point ...
 * that way i can always make progress even if i am max level. i can also practice my defense the same way").
 * Every skill that deals or mends keeps a count of the times it landed; ten bring its first level of practice,
 * each further level takes twice as many as the one before, and each level makes the skill one percent
 * stronger. There is no last level: the doubling is the brake. Being struck practises the defence in the same
 * way, each level turning one percent of every blow, up to `DEFENCE_MOST`.
 *
 * Kept per character as `glimmerholt.practice.<name>` (the kind `practice` among `SAVED_KINDS`).
 */

/** How many times a skill has to land for its first level; every further level takes twice as many as the last. */
export const PRACTICE_FIRST = 10;
/** The name the defence is counted under, beside the skills' ids. */
export const DEFENCE = 'defence';
/** No practice turns more of a blow than this share. */
export const DEFENCE_MOST = 0.4;

/** Where a count of practice stands: its level, how far into the next it is and how much the next takes. */
export function practised(points: number): { level: number; into: number; next: number } {
  let [level, need, left] = [0, PRACTICE_FIRST, Math.max(Math.floor(points), 0)];
  while (left >= need) {
    left -= need;
    need *= 2;
    level++;
  }
  return { level, into: left, next: need };
}

export class Practice {
  private points: Record<string, number> = {};

  constructor(private readonly key: string) {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as Record<string, unknown> | null;
      for (const [id, count] of Object.entries(saved ?? {})) if (typeof count === 'number' && count > 0) this.points[id] = Math.floor(count);
    } catch {
      this.points = {};
    }
  }

  /** Where a skill's practice stands (or the defence's, under `DEFENCE`). */
  of(id: string): { level: number; into: number; next: number } {
    return practised(this.points[id] ?? 0);
  }

  /** Everything practised so far with its level, the defence among it. */
  levels(): [string, number][] {
    return Object.keys(this.points).map((id) => [id, this.of(id).level]);
  }

  /** How much stronger practice makes a skill: one percent a level. */
  bonus(id: string): number {
    return this.of(id).level / 100;
  }

  /** The share of every blow that practised defence turns. */
  get turned(): number {
    return Math.min(this.of(DEFENCE).level / 100, DEFENCE_MOST);
  }

  /** Counts `times` more uses. Gives back the new level when one was reached, else nothing. */
  gain(id: string, times = 1): number | null {
    if (times <= 0) return null;
    const before = this.of(id).level;
    this.points[id] = (this.points[id] ?? 0) + times;
    localStorage.setItem(this.key, JSON.stringify(this.points));
    const now = this.of(id).level;
    return now > before ? now : null;
  }
}
