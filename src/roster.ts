import { cleanLook, cleanName, type Look } from '../shared/protocol.ts';
import { portraitOf } from './preview.ts';
import { XP_PER_LEVEL } from './quests.ts';

/**
 * The characters that were played on this device and address. Each one keeps its name, its look and a
 * portrait; level and discovered places are read from the progress saved under the character's name.
 */
export interface Character {
  name: string;
  look: Look;
  /** A picture of the character's face, as a data URL. */
  portrait: string;
  /** When the character was last played, in milliseconds since 1970. */
  played: number;
}

const KEY = 'glimmerholt.characters';
/** Before there was a roster, only the last character was remembered. */
const OLD_KEY = 'glimmerholt.character';

function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

/** Everyone on the roster, the most recently played first. */
export function loadRoster(): Character[] {
  const saved = read(KEY);
  const list: Character[] = [];
  if (Array.isArray(saved)) {
    for (const entry of saved as Partial<Character>[]) {
      const name = cleanName(entry?.name);
      if (!name || list.some((c) => c.name === name)) continue;
      const look = cleanLook(entry.look);
      const portrait = typeof entry.portrait === 'string' && entry.portrait.startsWith('data:image/') ? entry.portrait : portraitOf(look);
      list.push({ name, look, portrait, played: Number(entry.played) || 0 });
    }
  }
  const old = read(OLD_KEY) as { name?: unknown; look?: unknown } | null;
  const oldName = cleanName(old?.name);
  if (oldName && !list.some((c) => c.name === oldName)) {
    const look = cleanLook(old?.look);
    list.push({ name: oldName, look, portrait: portraitOf(look), played: 0 });
  }
  return list.sort((a, b) => b.played - a.played);
}

/** Puts a character on the roster, or brings its look, portrait and last-played time up to date. */
export function remember(name: string, look: Look): void {
  const others = loadRoster().filter((c) => c.name !== name);
  const mine: Character = { name, look: { ...look }, portrait: portraitOf(look), played: Date.now() };
  localStorage.setItem(KEY, JSON.stringify([mine, ...others]));
  localStorage.removeItem(OLD_KEY);
}

/** What a character has done so far: its level and the places it has found. */
export function story(name: string): { level: number; places: string[] } {
  const quests = read(`glimmerholt.quests.${name}`) as { xp?: unknown } | null;
  const map = read(`glimmerholt.map.${name}`) as { found?: unknown } | null;
  const places = Array.isArray(map?.found) ? map.found.filter((p): p is string => typeof p === 'string') : [];
  return { level: 1 + Math.floor((Number(quests?.xp) || 0) / XP_PER_LEVEL), places };
}
