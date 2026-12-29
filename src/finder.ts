import { ZONE_IDS, zoneAt, type ZoneId } from '../shared/protocol.ts';
import { ITEMS } from './bag.ts';
import { LANDS, landChart, standing } from './lands.ts';
import { tr } from './lang.ts';
import { NPCS, type NpcId } from './quests.ts';
import { NODES, RECIPES, STATIONS, TRADES, type TradeId } from './trades.ts';

/**
 * Something a search of the map has found (Antonia, 2026-12-29: "add a big search capability that lets you search
 * for people or skills or trades or professions or whatever and you find it, and it highlights on the map in a
 * special way until you turn it off again"): what it is, a line about it, a picture where it has one, and every
 * place of the world it is at. `kind` and `title` are English and are translated where they are shown.
 */
export interface Found {
  key: string;
  kind: string;
  title: string;
  line: string;
  picture?: string;
  spots: { x: number; z: number }[];
  /** A land as a whole: its own map is the answer, and nothing is lit. */
  land?: ZoneId;
}

/** What the search has to ask the running game: where someone stands. */
export interface FinderHost {
  person(id: NpcId): { x: number; z: number } | undefined;
}

/** A found thing with every word it answers to, in both languages and small letters. */
interface Entry extends Found {
  words: string;
}

/** The lands a row of spots lies in, named in the player's language. */
const landsOf = (spots: { x: number }[]): string => [...new Set(spots.map((spot) => tr(LANDS[zoneAt(spot.x)].name)))].join(', ');

/**
 * Everything that can be searched for, worked out once from the game's own data: nothing is listed by hand, so a
 * new villager, trade, ware, recipe, gathering place or house can be found by itself. Creatures are left out on
 * purpose: they are on no map (Antonia, 2026-12-28).
 */
function index(host: FinderHost): Entry[] {
  const list: Entry[] = [];
  // The line under a title names lands, and is not searched: or everything on the Willow Road would answer to "willow".
  const add = (found: Found, ...more: string[]): void =>
    void list.push({ ...found, words: [found.title, found.kind, ...more].flatMap((word) => [word, tr(word)]).join(' | ').toLowerCase() });
  const people = (Object.keys(NPCS) as NpcId[]).flatMap((id) => {
    const at = host.person(id);
    return at ? [{ id, at, ...NPCS[id] }] : [];
  });
  // People: by name, by what they are, by what they do for a player.
  for (const one of people) {
    add({ key: `person:${one.id}`, kind: 'Person', title: one.name, line: [one.role ? tr(one.role) : '', landsOf([one.at])].filter(Boolean).join(' · '), spots: [one.at] },
      one.role ?? '', one.wares ? 'Merchant' : '', one.teaches ? TRADES[one.teaches as TradeId].name : '');
  }
  // Trades: who teaches one, and where it is worked.
  const benches = new Map<TradeId, { x: number; z: number }[]>();
  for (const id of Object.keys(TRADES) as TradeId[]) {
    const teachers = people.filter((one) => one.teaches === id);
    if (teachers.length) add({ key: `teach:${id}`, kind: 'Teacher', title: TRADES[id].name, line: teachers.map((one) => `${one.name} (${landsOf([one.at])})`).join(', '), picture: TRADES[id].art, spots: teachers.map((one) => one.at) }, 'Trades', 'Profession', ...teachers.map((one) => one.name));
    const station = STATIONS[id];
    const places = station ? ZONE_IDS.flatMap((zone) => standing(zone, station.kinds).map(([x, z]) => ({ x, z }))) : [];
    benches.set(id, places);
    if (station && places.length) add({ key: `work:${id}`, kind: 'Workplace', title: TRADES[id].name, line: `${tr(station.where)} · ${landsOf(places)}`, picture: TRADES[id].art, spots: places }, station.where);
  }
  // Wares: who sells a thing.
  const sold = new Map<string, typeof people>();
  for (const one of people) for (const ware of one.wares ?? []) sold.set(ware, [...(sold.get(ware) ?? []), one]);
  for (const [item, sellers] of sold) add({ key: `ware:${item}`, kind: 'Sold by', title: ITEMS[item].name, line: sellers.map((one) => `${one.name} (${landsOf([one.at])})`).join(', '), picture: item, spots: sellers.map((one) => one.at) }, 'Merchant', ...sellers.map((one) => one.name));
  // What is gathered: every vein, herb and dig site of a kind.
  for (const item of new Set(NODES.map((node) => node.item))) {
    const nodes = NODES.filter((node) => node.item === item);
    add({ key: `node:${item}`, kind: 'Gathered', title: ITEMS[item].name, line: `${tr(TRADES[nodes[0].trade].name)} ${nodes[0].skill} · ${landsOf(nodes)}`, picture: item, spots: nodes.map(({ x, z }) => ({ x, z })) }, TRADES[nodes[0].trade].name);
  }
  // What is made: at its trade's workplace, or where that trade is taught when it needs none.
  for (const recipe of RECIPES) {
    const at = benches.get(recipe.trade)?.length ? benches.get(recipe.trade)! : people.filter((one) => one.teaches === recipe.trade).map((one) => one.at);
    add({ key: `make:${recipe.id}`, kind: 'Made', title: ITEMS[recipe.makes].name, line: `${tr(TRADES[recipe.trade].name)} ${recipe.skill}`, picture: recipe.makes, spots: at }, TRADES[recipe.trade].name);
  }
  // Houses with a sign, and the lands themselves.
  for (const zone of ZONE_IDS) {
    for (const place of landChart(zone)?.places ?? []) if (place.label) add({ key: `place:${zone}:${place.label}`, kind: 'Place', title: place.label, line: tr(LANDS[zone].name), spots: [{ x: place.x, z: place.z }] });
    add({ key: `land:${zone}`, kind: 'Land', title: LANDS[zone].name, line: '', spots: [], land: zone });
  }
  return list;
}

let made: Entry[] | null = null;
/** Of two things that answer equally well, which comes first: who and where before what is sold or made. */
const KINDS = ['Person', 'Teacher', 'Workplace', 'Gathered', 'Place', 'Land', 'Sold by', 'Made'];
/**
 * What a search finds: titles that begin with what was typed first, then titles that hold it, then anything that
 * answers to it; among those, people and places before wares and recipes, then by name.
 */
export function findAll(query: string, host: FinderHost, most = 20): Found[] {
  const asked = query.trim().toLowerCase();
  if (asked.length < 2) return [];
  made ??= index(host);
  const rank = (entry: Entry): number => {
    const titles = [entry.title.toLowerCase(), tr(entry.title).toLowerCase()];
    return titles.some((title) => title.startsWith(asked)) ? 0 : titles.some((title) => title.includes(asked)) ? 1 : entry.words.includes(asked) ? 2 : 3;
  };
  return made.map((entry) => ({ entry, at: rank(entry) })).filter((one) => one.at < 3)
    .sort((a, b) => a.at - b.at || KINDS.indexOf(a.entry.kind) - KINDS.indexOf(b.entry.kind) || tr(a.entry.title).localeCompare(tr(b.entry.title))).slice(0, most).map((one) => one.entry);
}
