import { version } from '../package.json';

/**
 * The game's version and what is new in it (Antonia, 2026-12-30: "we should be able to show an in-game 'What's
 * New' section after login", "and we show the version number somewhere bottom left", "but only in the login
 * screens").
 *
 * The version is the one in package.json and nothing else. Each version that players should hear about has an
 * entry here, the newest first: a heading and a few short lines, written by hand for somebody who plays (what
 * there is to do and which key opens it), in English and German side by side. A device remembers the newest
 * version it has shown (`glimmerholt.news`); after signing in, the characters' screen shows what has come since.
 *
 * A delivery that players should hear about raises the version in package.json and adds an entry on top with
 * that same version; `bun _automatic_testing/news-check.ts` checks that the two agree.
 */

export const VERSION: string = version;
/** The commit a build was made from, where the build knows it (vite.config.ts hands it in); nothing in the development copy. */
export const BUILD = String(import.meta.env?.VITE_BUILD ?? '');

export interface NewsLine {
  /** A small picture beside the line, as a path under the page's own address. */
  art?: string;
  /** English and German. */
  text: [string, string];
}
export interface News {
  version: string;
  /** The day it came out, as year-month-day. */
  date: string;
  title: [string, string];
  lines: NewsLine[];
}

export const NEWS: News[] = [
  {
    version: '0.2.0',
    date: '2026-12-30',
    title: ['Achievements, leaderboards and a tower', 'Erfolge, Bestenlisten und ein Turm'],
    lines: [
      { art: 'feats/quests-25.webp', text: ['Sixty achievements to unlock, nine of them hidden. Press Y.', 'Sechzig Erfolge zum Freischalten, neun davon versteckt. Taste Y.'] },
      { art: 'feats/level-20.webp', text: ['Leaderboards for level, practice, quests, bestiary, achievements and bosses. Press O.', 'Bestenlisten für Stufe, Übung, Quests, Bestiarium, Erfolge und Bosse. Taste O.'] },
      { art: 'feats/lantern.webp', text: ["The Lantern Spire: climb the tower north of the Drovers' Road and light its Great Lantern.", 'Der Laternenturm: Steig nördlich der Viehtrift auf den Turm und entzünde die Große Laterne.'] },
      { art: 'feats/practice-10.webp', text: ['Skills grow stronger the more you use them. Training dummies stand in Stagwall and Amberford.', 'Fähigkeiten werden stärker, je öfter du sie benutzt. Übungspuppen stehen in Stagwall und Amberford.'] },
      { art: 'feats/kinds-30.webp', text: ['The bestiary counts what you bring down and shows what it carries. Press J.', 'Das Bestiarium zählt, was du erlegst, und zeigt, was es bei sich trägt. Taste J.'] },
      { art: 'feats/traded.webp', text: ['Trade with other players: right click on their picture.', 'Handle mit anderen Spielern: Rechtsklick auf ihr Bild.'] },
      { art: 'feats/lands-12.webp', text: ["New lands: the Tangle behind Pirate Cove's gate, the Whitestair with its mine, and Vinegloom.", 'Neue Länder: das Dickicht hinter dem Tor von Pirate Cove, die Weißtreppe mit ihrer Mine und Rankendunkel.'] },
    ],
  },
];

const SEEN = 'glimmerholt.news';
const parts = (of: string): number[] => of.split('.').map((part) => Number(part) || 0);
/** Whether one version is newer than another. */
export function newer(one: string, other: string): boolean {
  const [a, b] = [parts(one), parts(other)];
  for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  return false;
}

/** The device has shown everything there is. */
export function markSeen(): void {
  if (NEWS.length) localStorage.setItem(SEEN, NEWS[0].version);
}

/**
 * The entries this device has not shown yet. A device that has never shown any is told the newest one if somebody
 * has played on it before (`returning`), and nothing at all if not: to a newcomer everything is new.
 */
export function unseen(returning: boolean): News[] {
  const seen = localStorage.getItem(SEEN);
  if (seen !== null) return NEWS.filter((entry) => newer(entry.version, seen));
  if (returning) return NEWS.slice(0, 1);
  markSeen();
  return [];
}
