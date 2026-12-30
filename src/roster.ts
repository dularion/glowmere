import { cleanLook, cleanName, type Look } from '../shared/protocol.ts';
import { portraitOf } from './preview.ts';
import { levelOf } from './quests.ts';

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
  /** How many were in its party when it was last played, itself included; 1 or nothing for none. */
  party?: number;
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
      list.push({ name, look, portrait, played: Number(entry.played) || 0, party: Number(entry.party) || undefined });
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

/**
 * Puts a character on the roster, or brings its look, portrait and last-played time up to date. One that is only
 * known from the server was not played here: it is remembered with `played` nought and stands after the others.
 */
export function remember(name: string, look: Look, played = Date.now()): void {
  const others = loadRoster().filter((c) => c.name !== name);
  const mine: Character = { name, look: { ...look }, portrait: portraitOf(look), played };
  localStorage.setItem(KEY, JSON.stringify([mine, ...others]));
  localStorage.removeItem(OLD_KEY);
}

/** Takes a character off this device's list: it was deleted. */
export function forget(name: string): void {
  localStorage.setItem(KEY, JSON.stringify(loadRoster().filter((character) => character.name !== name)));
}

/** Notes that a character is being played right now, and with how many in its party. Its portrait stays as it is. */
export function touch(name: string, party: number): void {
  const list = loadRoster();
  const mine = list.find((c) => c.name === name);
  if (!mine) return;
  mine.played = Date.now();
  mine.party = party > 1 ? party : undefined;
  localStorage.setItem(KEY, JSON.stringify(list));
}

/** How long ago a moment was, in words: "just now", "2 minutes ago", "3 days ago". */
export function ago(then: number): string {
  const minutes = Math.floor((Date.now() - then) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return minutes === 1 ? 'a minute ago' : `${minutes} minutes ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours === 1 ? 'an hour ago' : `${hours} hours ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? 'yesterday' : `${days} days ago`;
}

/** An elf that was begun in the creator and not named yet. Drafts stay on this device. */
export interface Draft {
  id: string;
  look: Look;
  portrait: string;
  /** When it was last worked on, in milliseconds since 1970. */
  saved: number;
}

const draftsKey = (user: string): string => `glimmerholt.drafts.${user.toLowerCase()}`;

/** The drafts of one account, the most recent first. */
export function loadDrafts(user: string): Draft[] {
  const saved = read(draftsKey(user));
  if (!Array.isArray(saved)) return [];
  return (saved as Partial<Draft>[])
    .filter((entry) => typeof entry?.id === 'string')
    .map((entry) => {
      const look = cleanLook(entry.look);
      return { id: entry.id!, look, portrait: portraitOf(look), saved: Number(entry.saved) || 0 };
    })
    .sort((a, b) => b.saved - a.saved);
}

/** Keeps a draft, new or worked on again, and returns its id. */
export function keepDraft(user: string, look: Look, id?: string): string {
  const mine = id ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const others = loadDrafts(user).filter((draft) => draft.id !== mine);
  localStorage.setItem(draftsKey(user), JSON.stringify([{ id: mine, look: { ...look }, saved: Date.now() }, ...others.map(({ id, look, saved }) => ({ id, look, saved }))].slice(0, 12)));
  return mine;
}

/** Forgets a draft: it became a character, or was thrown away. */
export function dropDraft(user: string, id: string): void {
  localStorage.setItem(draftsKey(user), JSON.stringify(loadDrafts(user).filter((draft) => draft.id !== id).map(({ id, look, saved }) => ({ id, look, saved }))));
}

/** What a character has done so far: its level and the places it has found. */
export function story(name: string): { level: number; places: string[] } {
  const quests = read(`glimmerholt.quests.${name}`) as { xp?: unknown } | null;
  const map = read(`glimmerholt.map.${name}`) as { found?: unknown } | null;
  const places = Array.isArray(map?.found) ? map.found.filter((p): p is string => typeof p === 'string') : [];
  return { level: levelOf(Number(quests?.xp) || 0).level, places };
}
