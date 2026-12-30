import { lang } from './lang.ts';

/**
 * Achievements (Antonia, 2026-12-30: "add achievements, both regular ones you can see, and hidden ones you can
 * unlock"). Each is a thing a character has done, worth a few points; the points of all of them together are one
 * of the numbers the leaderboards go by. A regular one stands in the list from the start with what it takes and
 * how far along it is. A hidden one says nothing until it is unlocked.
 *
 * Every achievement is a count against a number (`goal`): it is unlocked once the count is there. Most counts
 * are read from what the game keeps anyway (level, quests handed in, the bestiary, practice, trades), handed
 * over as a `Tally`; a few things nobody else counts (jumps, swims, blows on a training dummy) are counted
 * here (`count`, `mark`). Names and texts stand in English and German side by side, as the quest things' names
 * do. All names are proposals.
 *
 * Kept per character as `glimmerholt.feats.<name>` (the kind `feats` among `SAVED_KINDS`).
 */

export type FeatGroup = 'journey' | 'quests' | 'fights' | 'craft';
/** The groups in the order the list shows them, with their headings. */
export const FEAT_GROUPS: [FeatGroup, string][] = [['journey', 'The way'], ['quests', 'Quests'], ['fights', 'Fights'], ['craft', 'Trades']];

/** What a character has done so far, as far as the achievements ask. */
export interface Tally {
  level: number;
  /** Quests handed in, and whether one quest is. */
  quests: number;
  done(id: string): boolean;
  /** Practice: the levels of all skills together, the highest of one skill, and the defence's. */
  practice: number;
  drilled: number;
  defence: number;
  /** The bestiary: its pages, creatures felled, the most of one kind, strong ones, different camp chiefs, and deer and hares. */
  kinds: number;
  slain: number;
  most: number;
  bosses: number;
  chiefs: number;
  harmless: number;
  /** Trades learned, and the highest skill in one. */
  trades: number;
  craft: number;
  coins: number;
  /** Great Lanterns woken. */
  lanterns: number;
}

export interface Feat {
  id: string;
  /** English and German. */
  name: [string, string];
  text: [string, string];
  points: number;
  group: FeatGroup;
  /** Says nothing of itself until it is unlocked. */
  hidden?: boolean;
  /** For one that is a quest handed in: the quest, whose title the list names in place of `text`. */
  quest?: string;
  /** What is counted, and how much of it is asked for. `count` gives what the achievements count themselves. */
  goal(tally: Tally, count: (what: string) => number): [number, number];
}

type Counts = (what: string) => number;
const reach = (of: number, read: (tally: Tally, count: Counts) => number): Feat['goal'] => (tally, count) => [Math.min(read(tally, count), of), of];
const quest = (id: string, name: [string, string], points: number): Feat => ({ id: `story-${id}`, name, text: ['', ''], points, group: 'quests', quest: id, goal: (tally) => [tally.done(id) ? 1 : 0, 1] });

export const FEATS: Feat[] = [
  // The way: how far a character has come.
  { id: 'level-5', name: ['Finding Your Feet', 'Erste Schritte'], text: ['Reach level 5.', 'Erreiche Stufe 5.'], points: 5, group: 'journey', goal: reach(5, (t) => t.level) },
  { id: 'level-10', name: ['Seasoned', 'Erfahren'], text: ['Reach level 10.', 'Erreiche Stufe 10.'], points: 10, group: 'journey', goal: reach(10, (t) => t.level) },
  { id: 'level-15', name: ['Well Travelled', 'Weit gereist'], text: ['Reach level 15.', 'Erreiche Stufe 15.'], points: 15, group: 'journey', goal: reach(15, (t) => t.level) },
  { id: 'level-20', name: ['A Name Worth Knowing', 'Ein Name, den man kennt'], text: ['Reach level 20.', 'Erreiche Stufe 20.'], points: 20, group: 'journey', goal: reach(20, (t) => t.level) },
  { id: 'level-25', name: ['Beyond the Maps', 'Jenseits der Karten'], text: ['Reach level 25.', 'Erreiche Stufe 25.'], points: 30, group: 'journey', goal: reach(25, (t) => t.level) },
  { id: 'lands-5', name: ['Wayfarer', 'Unterwegs'], text: ['Set foot in 5 lands.', 'Betritt 5 Länder.'], points: 10, group: 'journey', goal: reach(5, (_t, c) => c('lands')) },
  { id: 'lands-12', name: ['Far Afield', 'In der Ferne'], text: ['Set foot in 12 lands.', 'Betritt 12 Länder.'], points: 20, group: 'journey', goal: reach(12, (_t, c) => c('lands')) },
  { id: 'home', name: ["A Bed of One's Own", 'Ein eigenes Bett'], text: ['Make an inn your home.', 'Mach ein Gasthaus zu deinem Zuhause.'], points: 5, group: 'journey', goal: reach(1, (_t, c) => c('homed')) },
  { id: 'lantern', name: ['The First Flame', 'Die erste Flamme'], text: ['Wake a Great Lantern.', 'Wecke eine Große Laterne.'], points: 40, group: 'journey', goal: reach(1, (t) => t.lanterns) },
  { id: 'party', name: ['Good Company', 'Gute Gesellschaft'], text: ['Join a party.', 'Schließ dich einer Gruppe an.'], points: 5, group: 'journey', goal: reach(1, (_t, c) => c('partied')) },
  { id: 'traded', name: ['Fair Exchange', 'Ehrlicher Tausch'], text: ['Trade with another player.', 'Handle mit einem anderen Spieler.'], points: 10, group: 'journey', goal: reach(1, (_t, c) => c('traded')) },
  { id: 'silver', name: ['Silver in the Purse', 'Silber im Beutel'], text: ['Carry one silver.', 'Trage ein Silberstück bei dir.'], points: 5, group: 'journey', goal: reach(100, (t) => t.coins) },
  { id: 'wealth', name: ['Well Heeled', 'Gut betucht'], text: ['Carry ten silver.', 'Trage zehn Silberstücke bei dir.'], points: 20, group: 'journey', goal: reach(1000, (t) => t.coins) },

  // Quests: how many, and the ends of the lands' stories.
  { id: 'quests-1', name: ['A Favour Done', 'Ein Gefallen'], text: ['Hand in a quest.', 'Gib eine Quest ab.'], points: 5, group: 'quests', goal: reach(1, (t) => t.quests) },
  { id: 'quests-10', name: ['Helping Hand', 'Helfende Hand'], text: ['Hand in 10 quests.', 'Gib 10 Quests ab.'], points: 10, group: 'quests', goal: reach(10, (t) => t.quests) },
  { id: 'quests-25', name: ['Much Obliged', 'Sehr verbunden'], text: ['Hand in 25 quests.', 'Gib 25 Quests ab.'], points: 15, group: 'quests', goal: reach(25, (t) => t.quests) },
  { id: 'quests-50', name: ['Talk of the Town', 'Stadtgespräch'], text: ['Hand in 50 quests.', 'Gib 50 Quests ab.'], points: 20, group: 'quests', goal: reach(50, (t) => t.quests) },
  { id: 'quests-100', name: ['A Hundred Errands', 'Hundert Botengänge'], text: ['Hand in 100 quests.', 'Gib 100 Quests ab.'], points: 40, group: 'quests', goal: reach(100, (t) => t.quests) },
  quest('letter', ['Out of the Glade', 'Aus der Lichtung hinaus'], 10),
  quest('king', ['The Crown Is Empty', 'Die Krone ist leer'], 20),
  quest('sheaf-supper', ['Harvest Home', 'Erntedank'], 10),
  quest('drove-report', ['The Road Is Open', 'Die Straße ist frei'], 15),
  quest('pact-sworn', ['Four Banners', 'Vier Banner'], 20),
  quest('isle-watch', ['The Watch Stands Down', 'Wachablösung'], 20),
  quest('hold-king', ['No More False Lights', 'Keine falschen Lichter mehr'], 30),
  quest('wilds-king', ['Quiet in the Green', 'Ruhe im Grünen'], 30),
  quest('tangle-warden', ['Old Stones, Still Again', 'Alte Steine, wieder still'], 20),

  // Fights: the bestiary, the strong ones, and practice.
  { id: 'slain-1', name: ['First to Fall', 'Der Erste fällt'], text: ['Bring down a creature.', 'Erlege eine Kreatur.'], points: 5, group: 'fights', goal: reach(1, (t) => t.slain) },
  { id: 'slain-100', name: ['Hundredfold', 'Hundertfach'], text: ['Bring down 100 creatures.', 'Erlege 100 Kreaturen.'], points: 10, group: 'fights', goal: reach(100, (t) => t.slain) },
  { id: 'slain-1000', name: ['A Thousand Fallen', 'Tausend Gefallene'], text: ['Bring down 1000 creatures.', 'Erlege 1000 Kreaturen.'], points: 30, group: 'fights', goal: reach(1000, (t) => t.slain) },
  { id: 'kinds-10', name: ['Naturalist', 'Naturkunde'], text: ['Fill 10 pages of the bestiary.', 'Fülle 10 Seiten im Bestiarium.'], points: 10, group: 'fights', goal: reach(10, (t) => t.kinds) },
  { id: 'kinds-30', name: ['Field Scholar', 'Feldforschung'], text: ['Fill 30 pages of the bestiary.', 'Fülle 30 Seiten im Bestiarium.'], points: 20, group: 'fights', goal: reach(30, (t) => t.kinds) },
  { id: 'known-100', name: ['Know Your Enemy', 'Kenne deinen Feind'], text: ['Bring down 100 of one kind.', 'Erlege 100 einer Art.'], points: 15, group: 'fights', goal: reach(100, (t) => t.most) },
  { id: 'known-500', name: ['Old Acquaintance', 'Alte Bekannte'], text: ['Bring down 500 of one kind.', 'Erlege 500 einer Art.'], points: 30, group: 'fights', goal: reach(500, (t) => t.most) },
  { id: 'boss-1', name: ['The Bigger They Are', 'Je größer sie sind'], text: ['Bring down a strong creature (★).', 'Erlege eine starke Kreatur (★).'], points: 10, group: 'fights', goal: reach(1, (t) => t.bosses) },
  { id: 'boss-10', name: ['Bane of the Mighty', 'Schrecken der Mächtigen'], text: ['Bring down 10 strong creatures (★).', 'Erlege 10 starke Kreaturen (★).'], points: 20, group: 'fights', goal: reach(10, (t) => t.bosses) },
  { id: 'boss-50', name: ['Nothing Left Standing', 'Nichts bleibt stehen'], text: ['Bring down 50 strong creatures (★).', 'Erlege 50 starke Kreaturen (★).'], points: 40, group: 'fights', goal: reach(50, (t) => t.bosses) },
  { id: 'chiefs-4', name: ['Chief Among Them', 'Häuptlingssache'], text: ['Bring down four different camp chiefs.', 'Erlege vier verschiedene Lageranführer.'], points: 30, group: 'fights', goal: reach(4, (t) => t.chiefs) },
  { id: 'practice-1', name: ['Practice Makes', 'Übung macht'], text: ['Reach a first level of practice in a skill.', 'Erreiche die erste Übungsstufe einer Fähigkeit.'], points: 5, group: 'fights', goal: reach(1, (t) => t.practice) },
  { id: 'practice-10', name: ['Well Drilled', 'Gut gedrillt'], text: ['Reach 10 levels of practice in all.', 'Erreiche insgesamt 10 Übungsstufen.'], points: 15, group: 'fights', goal: reach(10, (t) => t.practice) },
  { id: 'practice-25', name: ['Tireless', 'Unermüdlich'], text: ['Reach 25 levels of practice in all.', 'Erreiche insgesamt 25 Übungsstufen.'], points: 30, group: 'fights', goal: reach(25, (t) => t.practice) },
  { id: 'drilled-5', name: ['One Thing Well', 'Eine Sache richtig'], text: ['Bring one skill to practice level 5.', 'Bring eine Fähigkeit auf Übungsstufe 5.'], points: 20, group: 'fights', goal: reach(5, (t) => t.drilled) },
  { id: 'defence-3', name: ['Thick Skin', 'Dickes Fell'], text: ['Bring your Defence to practice level 3.', 'Bring deine Verteidigung auf Übungsstufe 3.'], points: 15, group: 'fights', goal: reach(3, (t) => t.defence) },

  // Trades.
  { id: 'trade-1', name: ['Apprentice', 'Lehrling'], text: ['Learn a trade.', 'Erlerne einen Beruf.'], points: 5, group: 'craft', goal: reach(1, (t) => t.trades) },
  { id: 'trade-3', name: ['Many Strings', 'Mehrere Eisen im Feuer'], text: ['Know three trades.', 'Beherrsche drei Berufe.'], points: 10, group: 'craft', goal: reach(3, (t) => t.trades) },
  { id: 'craft-25', name: ['Journeyman', 'Geselle'], text: ['Bring a trade to skill 25.', 'Bring einen Beruf auf Fertigkeit 25.'], points: 15, group: 'craft', goal: reach(25, (t) => t.craft) },
  { id: 'craft-50', name: ['Master of the Bench', 'Meister der Werkbank'], text: ['Bring a trade to skill 50.', 'Bring einen Beruf auf Fertigkeit 50.'], points: 30, group: 'craft', goal: reach(50, (t) => t.craft) },
  { id: 'made-25', name: ['Busy Hands', 'Fleißige Hände'], text: ['Make 25 things.', 'Stelle 25 Dinge her.'], points: 10, group: 'craft', goal: reach(25, (_t, c) => c('made')) },
  { id: 'gathered-25', name: ['Forager', 'Sammelfieber'], text: ['Gather 25 times from herbs, veins or dig sites.', 'Sammle 25-mal an Kräutern, Adern oder Grabungsstellen.'], points: 10, group: 'craft', goal: reach(25, (_t, c) => c('gathered')) },
  { id: 'caught-10', name: ['Patient Angler', 'Geduld am Wasser'], text: ['Catch 10 fish.', 'Fange 10 Fische.'], points: 10, group: 'craft', goal: reach(10, (_t, c) => c('caught')) },
  { id: 'cooked-10', name: ['Camp Cook', 'Lagerküche'], text: ['Cook 10 meals.', 'Koche 10 Mahlzeiten.'], points: 10, group: 'craft', goal: reach(10, (_t, c) => c('cooked')) },

  // Hidden: found by doing them.
  { id: 'rose', hidden: true, name: ['Not Yet', 'Noch nicht'], text: ['Rise again after being beaten.', 'Steh wieder auf, nachdem du besiegt wurdest.'], points: 5, group: 'journey', goal: reach(1, (_t, c) => c('rose')) },
  { id: 'fell-10', hidden: true, name: ['Familiar Ground', 'Vertrauter Boden'], text: ['Be beaten 10 times.', 'Werde 10-mal besiegt.'], points: 10, group: 'fights', goal: reach(10, (_t, c) => c('fell')) },
  { id: 'sat', hidden: true, name: ['Take the Weight Off', 'Füße hoch'], text: ['Sit down on a bench or a chair.', 'Setz dich auf eine Bank oder einen Stuhl.'], points: 5, group: 'journey', goal: reach(1, (_t, c) => c('sat')) },
  { id: 'swam', hidden: true, name: ['In Over Your Head', 'Bis über beide Ohren'], text: ['Go for a swim.', 'Geh schwimmen.'], points: 5, group: 'journey', goal: reach(1, (_t, c) => c('swam')) },
  { id: 'jumped-500', hidden: true, name: ['Spring in the Step', 'Federnder Schritt'], text: ['Jump 500 times.', 'Springe 500-mal.'], points: 10, group: 'journey', goal: reach(500, (_t, c) => c('jumped')) },
  { id: 'homeward-10', hidden: true, name: ['Homesick', 'Heimweh'], text: ['Let the homestone carry you home 10 times.', 'Lass dich 10-mal vom Heimstein nach Hause tragen.'], points: 5, group: 'journey', goal: reach(10, (_t, c) => c('homeward')) },
  { id: 'wreck', hidden: true, name: ['Below Decks', 'Unter Deck'], text: ['Go into the wreck of the Grey Heron.', 'Geh ins Wrack der Graureiher.'], points: 10, group: 'journey', goal: reach(1, (_t, c) => c('land:heron')) },
  { id: 'dummy-500', hidden: true, name: ['It Never Hit Back', 'Sie hat nie zurückgeschlagen'], text: ['Land 500 blows on training dummies.', 'Lande 500 Treffer auf Übungspuppen.'], points: 15, group: 'fights', goal: reach(500, (_t, c) => c('dummy')) },
  { id: 'harmless-25', hidden: true, name: ['Was That Necessary?', 'War das nötig?'], text: ['Bring down 25 deer or hares.', 'Erlege 25 Hirsche oder Hasen.'], points: 10, group: 'fights', goal: reach(25, (t) => t.harmless) },
];

/** A name or a text in the player's language. */
export const inTongue = (pair: [string, string]): string => pair[lang === 'de' ? 1 : 0];

/** One achievement as the list shows it: whether it is unlocked and when, and how far along it is. */
export interface FeatLine { feat: Feat; won: boolean; when: number; now: number; of: number }

export class Feats {
  private won: Record<string, number> = {};
  private counts: Record<string, number> = {};

  constructor(private readonly key: string) {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as { won?: Record<string, unknown>; counts?: Record<string, unknown> } | null;
      for (const [id, when] of Object.entries(saved?.won ?? {})) if (typeof when === 'number' && FEATS.some((feat) => feat.id === id)) this.won[id] = when;
      for (const [what, count] of Object.entries(saved?.counts ?? {})) if (typeof count === 'number' && count > 0) this.counts[what] = Math.floor(count);
    } catch {
      [this.won, this.counts] = [{}, {}];
    }
  }

  private keep(): void {
    localStorage.setItem(this.key, JSON.stringify({ won: this.won, counts: this.counts }));
  }

  /** One more of something the achievements count themselves. */
  count(what: string, by = 1): void {
    if (by <= 0) return;
    this.counts[what] = (this.counts[what] ?? 0) + Math.floor(by);
    this.keep();
  }

  /** Something that either has happened or has not: a land set foot in, an inn made a home. */
  mark(what: string): void {
    if (!this.counts[what]) this.count(what);
  }

  /** How often something was counted. `lands` is how many lands are marked. */
  counted = (what: string): number => (what === 'lands' ? Object.keys(this.counts).filter((one) => one.startsWith('land:')).length : (this.counts[what] ?? 0));

  /** The points of everything unlocked. */
  get points(): number {
    return FEATS.reduce((sum, feat) => sum + (this.won[feat.id] ? feat.points : 0), 0);
  }

  /** How many are unlocked. */
  get unlocked(): number {
    return FEATS.filter((feat) => this.won[feat.id]).length;
  }

  /** Unlocks whatever the character has now done enough for, and gives back what is new. */
  check(tally: Tally): Feat[] {
    const fresh = FEATS.filter((feat) => {
      if (this.won[feat.id]) return false;
      const [now, of] = feat.goal(tally, this.counted);
      return now >= of;
    });
    if (!fresh.length) return [];
    for (const feat of fresh) this.won[feat.id] = Date.now();
    this.keep();
    return fresh;
  }

  /** Every achievement as the list shows it. */
  list(tally: Tally): FeatLine[] {
    return FEATS.map((feat) => {
      const [now, of] = feat.goal(tally, this.counted);
      return { feat, won: !!this.won[feat.id], when: this.won[feat.id] ?? 0, now, of };
    });
  }
}
