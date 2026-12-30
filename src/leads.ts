import { zoneAt, zoneDisc, type ZoneId } from '../shared/protocol.ts';
import { ITEMS } from './bag.ts';
import { CAMPS, KINDS } from './combat.ts';
import { DOORS, LANDS, standing } from './lands.ts';
import { NPCS, type Quest } from './quests.ts';
import { BESIDE, CHOSEN } from './story.ts';
import { QUARTERS, quarterOf } from './townplan.ts';
import { FISHING, NODES, RECIPES, STATIONS, TRADES, type Node, type TradeId } from './trades.ts';

type Spot = { x: number; z: number };

/**
 * Where a quest leads (Antonia, 2026-12-29: "a bold or so summary of where to go, which area, and where we get
 * something"): a few lines worked out from the game's own data, so every quest has them and none is written by
 * hand. Each line is a place to make for, set in bold on the page, with a few words on where in its land that is,
 * and under it what is got or done there. The words are English and each has its German in src/de.ts.
 */
export interface Lead {
  /** Where to go: a land, a person, or "Anywhere". */
  bold: string;
  /** Short words about that place; a list is a row of names. */
  rest: (string | string[])[];
  /** What is got or done there: one row for each thing. */
  gets?: (string | string[])[][];
  /** The thing of the bag each row of `gets` is about, where it is one: its picture stands before the row. */
  art?: (string | undefined)[];
  /** Where in the world that is, for the mark on the maps: every such spot of the one land. A line about anywhere has none. */
  spots?: Spot[];
}

export interface LeadsHost {
  /** Every thing in the world that counts as this ware, and whether a running quest still wants it. */
  things(ware: string): { x: number; z: number; live: boolean }[];
  /** Where a villager stands. */
  person(id: string): { x: number; z: number } | undefined;
  /** Whether the character has learned a trade. */
  knows(trade: TradeId): boolean;
  /** The land the character is in: of several places for one thing, the summary names the nearest from there. */
  here(): ZoneId;
}

export const BEARINGS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
/** Nearer than this to a land's middle is "in the middle"; things further apart than `APART` from their own middle are "all over the land". */
const MIDDLE = 30;
const APART = 48;
/** More lines than this are no summary any more, and more names in a row than this are no help. */
const LINES_MOST = 5;
const NAMES_MOST = 3;
const TRADES_WINDOW = 'Made in the Trades window (K)';
const NODE_WORDS: Record<Node['shape'], string> = { copper: 'Copper veins', iron: 'Iron veins', herb: 'Herbs', dig: 'Dig sites', water: 'Any water' };

const middleOf = (spots: Spot[]): Spot => ({ x: spots.reduce((sum, at) => sum + at.x, 0) / spots.length, z: spots.reduce((sum, at) => sum + at.z, 0) / spots.length });
const inside = (zone: ZoneId): boolean => !!LANDS[zone].warren;

/** A few words for where in its land a spot lies: the quarter in town, else the side of the land. Under ground and at sea there is none. */
function sideOf(zone: ZoneId, at: Spot): string | null {
  if (inside(zone) || zone === 'sea') return null;
  const mid = zoneDisc(zone);
  if (zone === 'town') return QUARTERS[quarterOf(at.x - mid.x, at.z)].name;
  const [dx, dz] = [at.x - mid.x, at.z - mid.z];
  if (Math.hypot(dx, dz) < MIDDLE) return 'in the middle';
  // North is towards smaller z; the turn is counted from north round by east.
  const turn = (Math.atan2(dx, -dz) + Math.PI * 2) % (Math.PI * 2);
  return `in the ${BEARINGS[Math.round(turn / (Math.PI / 4)) % 8]}`;
}

/** The same for several spots of one land: where they lie together, or that they lie all over it. */
function sidesOf(zone: ZoneId, spots: Spot[]): string[] {
  if (inside(zone) || zone === 'sea' || spots.length === 0) return [];
  if (zone === 'town') {
    const quarters = [...new Set(spots.map((at) => sideOf(zone, at) as string))];
    return quarters.length > 2 ? ['all over the town'] : quarters;
  }
  const mid = middleOf(spots);
  if (spots.some((at) => Math.hypot(at.x - mid.x, at.z - mid.z) > APART)) return ['all over the land'];
  return [sideOf(zone, mid) as string];
}

/** How a place under a roof or under ground is reached: the land its door stands in, and where there. */
function wayIn(zone: ZoneId): string[] {
  if (!inside(zone)) return [];
  const door = DOORS.find((one) => zoneAt(one.to[0]) === zone && !inside(one.zone)) ?? DOORS.find((one) => zoneAt(one.to[0]) === zone);
  if (!door) return [];
  const side = sideOf(door.zone, door);
  return [`Way in: ${LANDS[door.zone].name}`, ...(side ? [side] : [])];
}

/** A land as a line: its name, then what is there by name, where in the land, and how to get in. */
function placeLine(zone: ZoneId, spots: Spot[], names: string[] = []): Lead {
  return { bold: LANDS[zone].name, rest: [...(names.length ? [names] : []), ...sidesOf(zone, spots), ...wayIn(zone)], spots };
}

/** How many doors lie between a land and every other one. */
export function stepsFrom(from: ZoneId): Map<ZoneId, number> {
  const steps = new Map<ZoneId, number>([[from, 0]]);
  const queue = [from];
  for (let i = 0; i < queue.length; i++) {
    for (const door of DOORS) {
      const to = zoneAt(door.to[0]);
      if (door.zone !== queue[i] || steps.has(to)) continue;
      steps.set(to, (steps.get(queue[i]) ?? 0) + 1);
      queue.push(to);
    }
  }
  return steps;
}

/** Spots sorted into their lands, the lands nearest to `from` first; of two equally near, the one under the open sky. */
function byLand<T extends Spot>(spots: T[], from: ZoneId): [ZoneId, T[]][] {
  const lands = new Map<ZoneId, T[]>();
  for (const at of spots) lands.set(zoneAt(at.x), [...(lands.get(zoneAt(at.x)) ?? []), at]);
  const steps = stepsFrom(from);
  const far = (zone: ZoneId): number => (steps.get(zone) ?? 99) * 2 + (inside(zone) ? 1 : 0);
  return [...lands.entries()].sort((a, b) => far(a[0]) - far(b[0]));
}

/** The camps of some kinds of creature in one land, as a line: the camps by name unless they are game that roams. */
function campLine(zone: ZoneId, camps: (typeof CAMPS)[number][]): Lead {
  // Under ground the map names the place, not the nest; and a long row of camps says less than "all over the land".
  const names = [...new Set(camps.filter((camp) => !camp.wild && !camp.inside && camp.name !== LANDS[zone].name).map((camp) => camp.name))];
  return camps.every((camp) => camp.wild) && !inside(zone) ? { bold: LANDS[zone].name, rest: ['all over the land'], spots: camps } : placeLine(zone, camps, names.length > NAMES_MOST ? [] : names);
}

type Camp = (typeof CAMPS)[number];

/**
 * One place out of several that would do (Antonia, 2026-12-30: "just go really specific. Like go to those robbers
 * over there and get those items ... showing all those options in the quest is just really confusing"): the land
 * nearest by doors to whoever gave the quest; there a camp with a name, the largest, and of equally large ones the
 * one nearest the giver. Game that roams has no camp to name: then the land is the place, for one kind of it.
 * Strong ones are meant for a party, so a land and a camp where others would do come first.
 */
function oneCamp(camps: Camp[], from: ZoneId, near: Spot | undefined): [ZoneId, Camp[]] | null {
  const weak = (camp: Camp): boolean => !KINDS[camp.kind].elite;
  const lands = byLand(camps, from);
  const [zone, all] = lands.find(([, list]) => list.some(weak)) ?? lands[0] ?? [];
  if (!zone || !all) return null;
  const there = all.some(weak) ? all.filter(weak) : all;
  const named = there.filter((camp) => !camp.wild);
  if (!named.length) return [zone, there.filter((camp) => camp.kind === there[0].kind)];
  const far = (camp: Camp): number => (near && zoneAt(near.x) === zone ? Math.hypot(camp.x - near.x, camp.z - near.z) : 0);
  return [zone, [named.reduce((best, camp) => (camp.count > best.count || (camp.count === best.count && far(camp) < far(best)) ? camp : best))]];
}

const itemLine = (item: string, count: number): string => `${ITEMS[item]?.name ?? item} ×${count}`;

/**
 * Where a material comes from: one way, never a choice of several. Gathered from veins, herbs and dig sites by
 * whoever holds that trade (or when nothing else gives it); else taken from creatures, one kind in one camp; else
 * bought, from one merchant; else made from something that is found the same way. What a `got:` task counts is
 * never bought. `near` is where the quest's giver stands.
 */
function sourceOf(item: string, count: number, from: ZoneId, host: LeadsHost, bought: boolean, near: Spot | undefined, depth = 0): Lead[] {
  const what = itemLine(item, count);
  const nodes = NODES.filter((node) => node.item === item);
  const sellers = bought ? Object.keys(NPCS).filter((id) => NPCS[id].wares?.includes(item) && host.person(id)) : [];
  const sold = (): Lead[] => {
    const [zone, [first]] = byLand(sellers.map((id) => ({ ...(host.person(id) as Spot), id })), from)[0];
    return [{ ...placeLine(zone, [first]), gets: [[what, `Sold by ${NPCS[first.id].name}`]], art: [item] }];
  };
  if (item === FISHING.item || item === 'raw-pike') return [{ bold: 'Any water', rest: [], gets: [[what, 'Use the fishing rod in your bag']], art: [item] }];
  if (item === 'glimmer-dust') return [{ bold: 'Anywhere', rest: [], gets: [[what, 'Unbind a piece of gear in the Trades window (K)']], art: [item] }];
  if (nodes.length && (host.knows(nodes[0].trade) || !sellers.length)) {
    const [zone, there] = byLand(nodes, from)[0];
    // A vein or a herb that asks for practice says how much (Antonia, 2026-12-29: someone looked for iron in vain
    // with a miner's skill of a few points): the same words the vein itself answers with.
    const { trade, skill, shape } = there[0];
    return [{ ...placeLine(zone, there), gets: [[what, NODE_WORDS[shape], skill > 1 ? `${TRADES[trade].name} ${skill} needed` : TRADES[trade].name]], art: [item] }];
  }
  // Creatures that only wake for a quest of their own are nobody's source.
  const kinds = Object.keys(KINDS).filter((kind) => !KINDS[kind].wakes && (KINDS[kind].cloth === item || KINDS[kind].pelt === item || KINDS[kind].spoils === item));
  const hide = kinds.some((kind) => KINDS[kind].pelt === item);
  if (kinds.length && (!hide || host.knows('skinning') || !sellers.length)) {
    const [zone, there] = oneCamp(CAMPS.filter((camp) => kinds.includes(camp.kind)), from, near) ?? [];
    if (zone && there) return [{ ...campLine(zone, there), gets: [[what, `From: ${KINDS[there[0].kind].name}`, ...(hide ? [TRADES.skinning.name] : [])]], art: [item] }];
  }
  if (sellers.length) return sold();
  // Made from something else: one step further down, where that comes from.
  const recipe = RECIPES.filter((one) => one.makes === item).sort((a, b) => a.skill - b.skill)[0];
  if (recipe && depth < 2) return Object.entries(recipe.needs).flatMap(([need, each]) => sourceOf(need, each * count, from, host, bought, near, depth + 1));
  return [];
}

/** Where a trade's things are made: its workplace nearest to `from`, or anywhere for a trade that needs none. */
function workplace(trade: TradeId, from: ZoneId, near: Spot | undefined, made?: string): Lead {
  const station = STATIONS[trade];
  const doing = [...(made ? [ITEMS[made]?.name ?? made] : []), TRADES_WINDOW];
  if (!station) return { bold: 'Anywhere', rest: [], gets: [doing] };
  const places = (Object.keys(LANDS) as ZoneId[]).flatMap((zone) => standing(zone, station.kinds).map(([x, z]) => ({ x, z })));
  const [zone, there] = byLand(places, from)[0] ?? [];
  if (!zone) return { bold: 'Anywhere', rest: [], gets: [[station.where, ...doing]] };
  // Of several in one land, the one nearest to whoever gave the task.
  const far = (at: Spot): number => (near ? Math.hypot(at.x - near.x, at.z - near.z) : 0);
  return { ...placeLine(zone, [there.reduce((best, at) => (far(at) < far(best) ? at : best))]), gets: [[station.where, ...doing]] };
}

/** Whoever teaches a trade, as a line, for a character that has not learned it yet. */
function teacher(trade: TradeId, host: LeadsHost): Lead[] {
  if (host.knows(trade)) return [];
  // Each people has teachers of its own: of several who teach a trade, the one in the land nearest by its doors.
  const all = Object.keys(NPCS).filter((one) => NPCS[one].teaches === trade).flatMap((id) => {
    const at = host.person(id);
    return at ? [{ ...at, id }] : [];
  });
  const first = byLand(all, host.here())[0]?.[1][0];
  return first ? [{ ...personLine(first.id, first), gets: [[`Learn ${TRADES[trade].name} first`]] }] : [];
}

function personLine(id: string, at: Spot): Lead {
  const zone = zoneAt(at.x);
  const side = sideOf(zone, at);
  return { bold: NPCS[id].name, rest: [LANDS[zone].name, ...(side ? [side] : []), ...wayIn(zone)], spots: [at] };
}

/** Two lines about the same place become one. */
function gathered(lines: Lead[]): Lead[] {
  const out: Lead[] = [];
  for (const line of lines) {
    const same = out.find((one) => one.bold === line.bold && JSON.stringify(one.rest) === JSON.stringify(line.rest));
    if (!same) out.push({ ...line });
    else {
      // The pictures stay beside their rows.
      if (line.gets && (same.art || line.art)) same.art = [...Array.from({ length: same.gets?.length ?? 0 }, (_, i) => same.art?.[i]), ...(line.art ?? [])];
      if (line.gets) same.gets = same.gets ? [...same.gets, ...line.gets] : line.gets;
      if (line.spots) same.spots = [...(same.spots ?? []), ...line.spots];
    }
  }
  return out.slice(0, LINES_MOST);
}

/** Where a quest's work is done: nothing for a quest that only sends its taker to someone. */
export function leadsOf(quest: Quest, host: LeadsHost): Lead[] {
  if (!quest.goal) return [];
  const { ware, count } = quest.goal;
  const giver = host.person(quest.giver) ?? host.person(quest.turnIn);
  // Counted from where the quest was given: its page says the same wherever it is read.
  const from = giver ? zoneAt(giver.x) : host.here();

  if (ware.startsWith('made:')) {
    const item = ware.slice(5);
    const recipe = RECIPES.filter((one) => one.makes === item).sort((a, b) => a.skill - b.skill)[0];
    if (!recipe) return [];
    return gathered([...teacher(recipe.trade, host), ...Object.entries(recipe.needs).flatMap(([need, each]) => sourceOf(need, each * count, from, host, true, giver)), workplace(recipe.trade, from, giver, item)]);
  }
  if (ware.startsWith('got:')) {
    const item = ware.slice(4);
    const trade = NODES.find((node) => node.item === item)?.trade ?? (Object.values(KINDS).some((kind) => kind.pelt === item) ? 'skinning' : undefined);
    return gathered([...(trade ? teacher(trade, host) : []), ...sourceOf(item, count, from, host, false, giver)]);
  }
  if (ware === 'caught') return gathered([...teacher('fishing', host), { bold: 'Any water', rest: [], gets: [['Use the fishing rod in your bag']] }]);
  if (ware === 'cooked') return gathered([...teacher('cooking', host), workplace('cooking', from, giver)]);
  if (ware === 'unbound') return gathered([...teacher('runebinding', host), { bold: 'Anywhere', rest: [], gets: [['Unbind a piece of gear in the Trades window (K)']] }]);
  if (ware === CHOSEN) return [{ ...placeLine(giver ? zoneAt(giver.x) : from, []), gets: [['Choose two trades at their teachers']] }];

  // Creatures to drive off: one camp of the kind itself, or failing that of a kind that counts as it.
  const own = CAMPS.filter((camp) => camp.kind === ware);
  const hunted = oneCamp(own.length ? own : CAMPS.filter((camp) => KINDS[camp.kind].as === ware), from, giver);
  if (hunted) return [campLine(...hunted)];

  // People a skill is worked beside.
  const beside = (BESIDE[ware]?.whom ?? []).flatMap((id) => {
    const at = host.person(id);
    return at ? [{ ...at, id }] : [];
  });
  if (beside.length) return gathered(byLand(beside, from).map(([zone, there]) => placeLine(zone, there, there.map((one) => NPCS[one.id].name))));

  // Things lying about: those still wanted, or all of them while the quest is not running.
  const every = host.things(ware);
  const left = every.some((thing) => thing.live) ? every.filter((thing) => thing.live) : every;
  return gathered(byLand(left, from).map(([zone, there]) => placeLine(zone, there)));
}

/** Whom a quest is handed in to, and where they stand. */
export function handInOf(quest: Quest, host: LeadsHost): Lead | null {
  const at = host.person(quest.turnIn);
  return at ? personLine(quest.turnIn, at) : null;
}
