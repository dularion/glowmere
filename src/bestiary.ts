/**
 * The bestiary (a playtester, 2026-12-30: "a beastiary compendium, where i can see all the types of enemies that i
 * have slain, and how many of them. i want to see all the different things you can loot from them, and '?' if
 * there is a drop that i have not yet gotten from them. When i fight the same type of beast a lot, i learn their
 * weaknesses, and should get bonuses vs them ... 100 times ... 500 times ... 2500 times"). It counts, for each
 * kind of creature, how many fell while the character was there and on its feet, and remembers which of the
 * things that kind carries the character has had off it. Whoever has felled a kind often knows where to strike:
 * blows against it land harder, by `KNOWN` after each of the three counts.
 *
 * Kept per character as `glimmerholt.beasts.<name>` (the kind `beasts` among `SAVED_KINDS`).
 */

/** After how many of a kind the character knows it better, and how much harder its blows land on that kind then. */
export const KNOWN: [number, number][] = [[100, 0.05], [500, 0.1], [2500, 0.15]];

/**
 * The bestiary's points, which a leaderboard goes by: one for every kind brought down, and so many more for each
 * of the three counts of `KNOWN` that a kind has reached.
 */
export const KIND_POINT = 1;
export const KNOWN_POINTS = [5, 10, 25];

export interface Page { slain: number; seen: string[] }

export class Bestiary {
  private pages: Record<string, Page> = {};

  constructor(private readonly key: string) {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as Record<string, Partial<Page>> | null;
      for (const [kind, page] of Object.entries(saved ?? {})) {
        this.pages[kind] = { slain: Math.max(Math.floor(Number(page?.slain) || 0), 0), seen: Array.isArray(page?.seen) ? page.seen.filter((item): item is string => typeof item === 'string') : [] };
      }
    } catch {
      this.pages = {};
    }
  }

  private keep(): void {
    localStorage.setItem(this.key, JSON.stringify(this.pages));
  }

  /** What is known of a kind; nothing at all of one that was never felled or searched. */
  page(kind: string): Page | undefined {
    return this.pages[kind];
  }

  /** Every kind there is a page of, the most often felled first. */
  kinds(): string[] {
    return Object.keys(this.pages).sort((a, b) => this.pages[b].slain - this.pages[a].slain);
  }

  /** The points of all pages together (see `KNOWN_POINTS`). */
  get points(): number {
    return Object.values(this.pages).reduce((sum, page) => sum + (page.slain > 0 ? KIND_POINT : 0) + KNOWN.reduce((more, [count], at) => more + (page.slain >= count ? KNOWN_POINTS[at] : 0), 0), 0);
  }

  /** How much harder blows land on a kind the character has felled often. */
  edge(kind: string): number {
    const slain = this.pages[kind]?.slain ?? 0;
    return KNOWN.reduce((most, [count, more]) => (slain >= count ? more : most), 0);
  }

  /** The next count at which a kind is known better, or nothing past the last. */
  next(kind: string): [number, number] | undefined {
    const slain = this.pages[kind]?.slain ?? 0;
    return KNOWN.find(([count]) => slain < count);
  }

  /** One more of a kind fell. Gives back the share its blows now land harder by when that has just grown, else nothing. */
  slain(kind: string): number | null {
    const before = this.edge(kind);
    (this.pages[kind] ??= { slain: 0, seen: [] }).slain++;
    this.keep();
    const now = this.edge(kind);
    return now > before ? now : null;
  }

  /** A thing was had off a kind. True when that is new to its page. */
  found(kind: string, item: string): boolean {
    const page = (this.pages[kind] ??= { slain: 0, seen: [] });
    if (page.seen.includes(item)) return false;
    page.seen.push(item);
    this.keep();
    return true;
  }
}
