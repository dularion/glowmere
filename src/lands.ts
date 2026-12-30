import { cityStyles, guildSign, moonHouse } from './mooncourt.ts';
import { cityGate } from './citygate.ts';
import type { TownLooks } from './townparts.ts';
import { HEARTHS, innScale, taproom, tavernFront, timberHall } from './tavern.ts';
import { furnishHold } from './holdthings.ts';
import { belowDecks } from './belowdecks.ts';
import { BELOW, BELOW_ROOMS, BELOW_WAYS, belowRoof } from './belowplan.ts';
import { WRECK_BREACH } from './wreck.ts';
import { raiseJungle } from './jungle.ts';
import { ridge, uplands } from './ridge.ts';
import { rim } from './rim.ts';
import { wares, type Wares } from './stall.ts';
import { workshop, type Workshop } from './workshop.ts';
import { GLADE_GRAVES, GRAVE_REACH, GRAVE_STAND, graveyard, type Graves } from './graveyard.ts';
import { stoneRing, type Weathering } from './standingstones.ts';
import { FIELD_CLEARINGS, FIELD_GATE, FIELD_PLACES, FIELD_PROPS, FIELD_SQUARES, FIELD_WATERS, FIELD_WAYS, FIELD_WELL, GRANARY_DOOR, fieldsHeight, type Stead } from './fieldplan.ts';
import { TANGLE_CLEARINGS, TANGLE_GATE, TANGLE_IN, TANGLE_OLD_ROAD, TANGLE_PLACES, TANGLE_PROPS, TANGLE_SOUTH, TANGLE_SQUARES, TANGLE_WATERS, TANGLE_WAYS, WILDS_GATE, tangleGround, tangleHeight, tangleSown } from './tangleplan.ts';
import { DOOR_OUT, GLOOM_CLEARINGS, GLOOM_GATE, GLOOM_IN, GLOOM_PLACES, GLOOM_PROPS, GLOOM_SQUARES, GLOOM_WATERS, GLOOM_WAYS, WATCH_DOOR, gloomGround, gloomHeight } from './gloomplan.ts';
import { furnishSunken, gloomThings } from './gloomthings.ts';
import { tangleThings } from './tanglethings.ts';
import { DROVE_CLEARINGS, DROVE_EAST, DROVE_PLACES, DROVE_PROPS, DROVE_SQUARES, DROVE_WATERS, DROVE_WAYS, DROVE_WEST, SPIRE_DOOR, droveGround, droveHeight } from './droveplan.ts';
import { SPIRE_ARRIVAL, SPIRE_CLEARINGS, SPIRE_GATE, SPIRE_PLACES, SPIRE_PROPS, SPIRE_WAYS, spireGround } from './spireplan.ts';
import { farSpire, spireTower } from './spire.ts';
import { cornFields, fieldTint } from './fields.ts';
import { drawnOn, stoneWays } from './paving.ts';
import { hayrick } from './hayrick.ts';
import { LAMP_POOL, STREET_LAMP, fernLamps, streetLamps, wayLampLight, wayLampLooks, type LampSpot } from './lamps.ts';
import { stead, steadProp, STEAD_PROPS, type SteadProp } from './stead.ts';
import { COURT_STYLES, TILTYARD, STAG_CLEARINGS, STAG_GATE, STAG_PLACES, STAG_PROPS, STAG_SQUARES, STAG_WAYS, beyondWall, stagwallHeight, type Court } from './stagwallplan.ts';
import { CASTLE_PROPS, castle, castleProp, cityWall, type CastleProp } from './castle.ts';
import * as THREE from 'three';
import { ZONE_IDS, zoneAt, zoneDisc, type ZoneId } from '../shared/protocol.ts';
import { budHall, type HallLooks } from './buildings.ts';
import { DEN } from './den.ts';
import { grassTexture } from './textures.ts';
import { hewn, type HewnPlace } from './delve.ts';
import { FROST_CLEARINGS, FROST_PLACES, FROST_PROPS, FROST_SQUARES, FROST_WATERS, FROST_WAYS, HEWN_STYLES, MINE_MOUTH, frostGround, frostHeight, type Hewn } from './frostplan.ts';
import { frostThings, snowTexture } from './frostthings.ts';
import { furnishMine } from './minethings.ts';
import { cave, forest, rooted, type TreeSpot, trunks } from './trees.ts';
import { GROVES } from './treekinds.ts';
import { buildWarren, makeWarren, type Warren, type WarrenLook } from './warren.ts';
import { buildTown } from './town.ts';
import { DECKS, LEVEL, SQUARES as TOWN_SQUARES, TOWN_GATE, WAYS as TOWN_WAYS, townHeight, townWalkable } from './townplan.ts';
import { LANDING, LAGOON, NECK, NECK_WAY, PIER, TRAILS, isleHeight, isleWalkable, keepClear, onDeck } from './isleplan.ts';
import { HOMES, SHACKS, SIGHTS, raiseCrossing, raiseIsle } from './isle.ts';
import { ship } from './ship.ts';

/**
 * The lands of the world beyond the Dawnglade: the Willow Road, the town of Amberford and two dungeons. Each is
 * an area of its own (see `ZONE_IDS`); doors lead from one to the next. Open lands are level meadow with ways,
 * buildings and water; dungeons are warrens.
 */

/** Air and light of an area. */
export interface Air {
  fog: string;
  near: number;
  far: number;
  /** Whether the sky and the stars show. */
  sky: boolean;
  light: number;
  tint: string;
  sun: number;
  /** The sky's own colours, overhead and at the horizon, where a land has a sky unlike the glade's. */
  heaven?: [string, string];
  /** The time of day this air is the land's look at: night unless said. Its other hours are worked out from it (src/daylight.ts). */
  time?: 'night' | 'evening';
  /** How much of the day's light reaches the land, from nought to one: a land under the Dimming has a day that is hardly brighter than its dusk. Without it, all of it. */
  dim?: number;
}

const DUSK: Air = { fog: '', near: 14, far: 105, sky: true, light: 1.0, tint: '#86c6d6', sun: 0.36 };
/** The air over the Sheaflands: a harvest evening, the sun low and gold over the corn, the sky from plum to honey. */
const HARVEST: Air = { fog: '#d6ad78', near: 48, far: 250, sky: true, light: 1.42, tint: '#ffe2b8', sun: 0.95, heaven: ['#3b2f6a', '#f4ac62'], time: 'evening' };
/** The air over the sea and over Pirate Cove: early evening, warm and clear. */
/** The mainland jungle at the same hour as the island: the low sun comes green and gold through the leaves. */
const GREENDUSK: Air = { fog: '#a9b487', near: 30, far: 190, sky: true, light: 1.6, tint: '#fff0c8', sun: 0.9, heaven: ['#27457a', '#ffc27a'], time: 'evening' };
/** The air over the Whitestair: a winter dusk, the sky from deep violet to rose over the snow, lilac in the haze. */
const WINTER: Air = { fog: '#b6b5d9', near: 44, far: 240, sky: true, light: 1.5, tint: '#f3efff', sun: 0.9, heaven: ['#3a2e78', '#f4b2b8'], time: 'evening' };
/**
 * The air over Vinegloom (Antonia, 2026-12-30: "have the world look a little less bright ... It's all gloomier, and
 * in the day/night cycles, the day almost looks like night"): a low grey sky without warmth, the haze close and
 * the colours drained. Of the day's light only a quarter gets through.
 */
const GLOOM: Air = { fog: '#2c333b', near: 16, far: 132, sky: true, light: 0.84, tint: '#a9b7c4', sun: 0.26, heaven: ['#0b0f1a', '#2d3742'], dim: 0.26 };
const SUNSET: Air = { fog: '#d9a07c', near: 40, far: 230, sky: true, light: 1.55, tint: '#ffe0bc', sun: 1.0, heaven: ['#27357a', '#ffad76'], time: 'evening' };

/** A spot in an area: so far east and south of its middle. */
export const inLand = (zone: ZoneId, dx: number, dz: number): [number, number] => [zoneDisc(zone).x + dx, dz];

/** The cellars under the old granary of the Sheaflands: the Magpies' own house, and their queen's. */
export const GRANARY = makeWarren(zoneDisc('granary').x, 0, 90, [
  [0, 56, 8, 'steps'], [0, 30, 10, 'threshing-floor'], [-30, 22, 8, 'sack-store'], [30, 22, 8, 'seed-vault'], [0, 0, 11, 'counting-room'],
  [-32, -10, 8, 'rat-run'], [32, -14, 9, 'loot-hall'], [0, -36, 13, 'magpie-nest'],
], [
  ['steps', 'threshing-floor'], ['threshing-floor', 'sack-store'], ['threshing-floor', 'seed-vault'], ['threshing-floor', 'counting-room'], ['sack-store', 'rat-run'],
  ['seed-vault', 'loot-hall'], ['counting-room', 'rat-run'], ['counting-room', 'loot-hall'], ['counting-room', 'magpie-nest'], ['rat-run', 'magpie-nest'], ['loot-hall', 'magpie-nest'],
]);

/**
 * Training dummies in the yards of the two cities (a playtester, 2026-12-30: "training dummys in the town so you
 * can level up your characters skills while still being safe"): two on the sand of Stagwall's tiltyard, two on
 * the lawn by Amberford's drill sergeant. Each camp is one dummy, which stands within a few steps of the spot
 * named here. Added on 2026-12-30 after the Drovers' Road, at the very end of the list of camps.
 */
export const CAMPS_DUMMIES: { name: string; kind: string; x: number; z: number; count: number; close: boolean; spread: number }[] = ([
  ['stagwall', 'The Tiltyard', -27, 77], ['stagwall', 'The Tiltyard', 5, 62],
  ['town', 'The Drill Yard', 2, -103], ['town', 'The Drill Yard', 12, -108],
] as const).map(([zone, name, dx, dz]) => ({ name, kind: 'dummy', x: zoneDisc(zone).x + dx, z: dz, count: 1, close: true, spread: 2 }));

/**
 * The creatures of the Drovers' Road: the false tollmen at the old tower and at the fire where its way leaves the
 * road, wolves on the heath, boars in the colliers' wood, lights over the mere, and in the old quarry what the
 * Dimming raised from its dust. Added on 2026-12-30, at the very end of the list of camps.
 */
export const CAMPS_DROVE: { name: string; kind: string; x: number; z: number; count: number; close?: boolean; spread?: number }[] = ([
  // Every one is a close camp, so that its creatures stay where the land's story has them (an open camp sows its
  // creatures over a third of the land): the wolves and the lights only get a wider round than people at a fire.
  ['The Old Toll Tower', 'pennyman', -98, -80, 6, 16, true], ['The Old Toll Tower', 'pennybow', -90, -92, 2, 12, true], ['The Old Toll Tower', 'farthing', -110, -96, 1, 3, true],
  ["The Tollmen's Fire", 'pennyman', -76, -30, 3, 8, true], ["The Tollmen's Fire", 'pennybow', -72, -35, 1, 6, true],
  ['The Heath', 'heathwolf', -26, -74, 4, 30, true], ['The Heath', 'heathwolf', 38, -66, 4, 30, true],
  ['The Sootwood', 'sootboar', -50, 108, 4, 16, true], ['The Sootwood', 'sootboar', -88, 70, 3, 14, true],
  ['Reedmere', 'marshlight', 64, 118, 4, 14, true], ['Reedmere', 'marshlight', 96, 92, 3, 12, true],
  ['The Old Cut', 'grithollow', 96, -78, 6, 12, true],
] as const).map(([name, kind, dx, dz, count, spread, close]) => ({ name, kind, x: zoneDisc('drove').x + dx, z: dz, count, close, spread }));

/**
 * What lives in the Tangle (src/tangleplan.ts), levels 22 to 25: scorpions on the dry flats, vipers round the
 * Mirror Pools and lurkers in the largest of them, the Blacksail smugglers at their landing in the cove, what the
 * Dimming raised at the old stones, parrots on their hill, the howlers' scouts before the gate of the Wilds and
 * cats in the deep wood. Every one is a close camp, so that its creatures stay where the land's story has them.
 * Added on 2026-12-30, at the very end of the list of camps; the smugglers' captain is a chief and stands last.
 */
/**
 * The Brightseam Mine under the Whitestair's crag (Antonia, 2026-12-30: "there should be a mine ... The mines
 * should, of course, have rats, and they should have gold, and they should have maybe bandits"): the day shift's
 * halls above, the lower galleries the Night Shift has taken, and at the very bottom the seam whose gold has
 * stopped giving light back.
 */
const MINE_GALLERIES: [string, string][] = [
  ['adit', 'winding-hall'], ['winding-hall', 'rat-drift'], ['winding-hall', 'ore-bins'], ['winding-hall', 'crosscut'], ['rat-drift', 'old-stope'],
  ['ore-bins', 'night-camp'], ['crosscut', 'old-stope'], ['crosscut', 'night-camp'], ['crosscut', 'powder-store'], ['night-camp', 'deep-gallery'],
  ['powder-store', 'deep-gallery'], ['deep-gallery', 'dull-seam'],
];
export const MINE = makeWarren(zoneDisc('mine').x, 0, 92, [
  [0, 60, 8, 'adit'], [0, 34, 10, 'winding-hall'], [-30, 26, 8, 'rat-drift'], [30, 24, 8, 'ore-bins'], [0, 4, 10, 'crosscut'],
  [-34, -8, 8, 'old-stope'], [34, -10, 9, 'night-camp'], [-16, -34, 8, 'powder-store'], [22, -38, 10, 'deep-gallery'], [0, -66, 11, 'dull-seam'],
], MINE_GALLERIES);

/**
 * What lives in the Whitestair (src/frostplan.ts) and in its mine: hares, boars and stags that leave a walker
 * alone, bears on the Bear Steps, wolves on Windscour, crows along the road, and round the old stamp mill what
 * the Dimming makes of hoarfrost. In the mine rats and bats above, the Night Shift below, pale lights in the
 * last chamber. Added on 2026-12-30 after every other camp, so no older creature changes its number.
 */
export const CAMPS_FROST: { name: string; kind: string; x: number; z: number; count: number; inside?: boolean; close?: boolean; spread?: number }[] = [
  ...([
    ['The Hushwood', 'snowhare', 34, 52, 4, 20, true], ['Glassmere', 'snowhare', -46, 94, 3, 14, true], ['The Mine Way', 'icetusk', 40, -28, 3, 18, true],
    ['Glassmere', 'fellstag', -24, 96, 3, 20, true], ['The High Snows', 'snowsaber', -112, 40, 2, 18, false],
    ['The Bear Steps', 'snowbear', -112, -18, 4, 22, false], ['Windscour', 'rimewolf', 94, 94, 4, 24, false], ['Windscour', 'rimewolf', 116, 58, 2, 14, false],
    ['The Stair Road', 'frostcrow', 98, -30, 3, 16, true],
    // The snow that went grey, and what stands in its middle for whoever comes for it.
    ['The Grey Drift', 'rimehollow', 92, -84, 5, 18, true], ['The Grey Drift', 'rimebound', 84, -76, 1, 4, true],
  ] as const).map(([name, kind, dx, dz, count, spread, close]) => ({ name, kind, x: zoneDisc('frost').x + dx, z: dz, count, close, spread })),
  ...([
    ['adit', 'seamrat', 2], ['winding-hall', 'seamrat', 3], ['rat-drift', 'seamrat', 3], ['rat-drift', 'shaftbat', 1], ['ore-bins', 'seamrat', 2], ['ore-bins', 'shaftbat', 2],
    ['old-stope', 'shaftbat', 2], ['old-stope', 'pitlight', 1], ['crosscut', 'nightdigger', 2], ['night-camp', 'nightdigger', 2], ['night-camp', 'nightshot', 1],
    ['powder-store', 'nightdigger', 2], ['deep-gallery', 'nightdigger', 2], ['deep-gallery', 'pennyweight', 1], ['dull-seam', 'pitlight', 3],
  ] as const).map(([room, kind, count]) => ({ name: 'The Brightseam Mine', kind, x: MINE.inRoom(room)[0], z: MINE.inRoom(room)[1], count, inside: true })),
];

export const CAMPS_TANGLE: { name: string; kind: string; x: number; z: number; count: number; close?: boolean; spread?: number }[] = ([
  ['Scorpion Flats', 'dunestinger', 78, -62, 7, 24, true],
  ['The Mirror Pools', 'poolviper', 22, 0, 3, 12, true], ['The Mirror Pools', 'poolviper', 30, -34, 2, 9, true], ['The Mirror Pools', 'glasslurker', 22, -18, 2, 7, true],
  ["Smugglers' Landing", 'blacksail', -92, 38, 9, 18, true], ["Smugglers' Landing", 'blacksailshot', -90, 46, 3, 14, true],
  ['The Old Stones', 'vinehollow', 8, 48, 3, 14, true], ['The Old Stones', 'mosswarden', 2, 45, 1, 2, true],
  ['Parrot Hill', 'screecher', -48, 82, 5, 17, true],
  ['The Howling Gate', 'howlscout', 48, 62, 6, 14, true],
  ['The Deep Green', 'tanglecat', 100, 24, 4, 24, true], ['The Deep Green', 'tanglecat', 24, 104, 4, 24, true],
  ["Smugglers' Landing", 'blackwake', -92, 38, 1, 3, true],
] as const).map(([name, kind, dx, dz, count, spread, close]) => ({ name, kind, x: zoneDisc('tangle').x + dx, z: dz, count, close, spread }));

/**
 * The Sunken Watch: the vaults of the Pale Watch, which fell in under it on the night the Gilded Gull's landing
 * party came for its silver (Antonia, 2026-12-30: "a cave with ghosts, spirits of fallen enemies ... the spirits
 * of fallen elves or something that fights us"). An ordinary cave, no dungeon: the watch's dead hold its upper
 * halls, the pirates' the lower ones, and in the last vault their captain still holds what he took.
 */
const SUNKEN_WAYS: [string, string][] = [
  ['fallen-stair', 'guard-hall'], ['guard-hall', 'armoury'], ['guard-hall', 'roll-chamber'], ['guard-hall', 'broken-court'], ['armoury', 'cistern'],
  ['roll-chamber', 'plunder-heap'], ['broken-court', 'cistern'], ['broken-court', 'plunder-heap'], ['broken-court', 'long-dark'], ['plunder-heap', 'captains-stand'],
  ['long-dark', 'captains-stand'], ['captains-stand', 'heart-vault'],
];
export const SUNKEN = makeWarren(zoneDisc('sunken').x, 0, 92, [
  [0, 62, 8, 'fallen-stair'], [0, 36, 10, 'guard-hall'], [-30, 30, 8, 'armoury'], [30, 28, 8, 'roll-chamber'], [0, 6, 11, 'broken-court'],
  [-34, -4, 8, 'cistern'], [34, -8, 9, 'plunder-heap'], [-18, -32, 8, 'long-dark'], [20, -36, 10, 'captains-stand'], [0, -66, 12, 'heart-vault'],
], SUNKEN_WAYS);

/**
 * What lives in Vinegloom (src/gloomplan.ts), levels 26 to 30: wolves in the wood north-west of the village and
 * crows along the old road, the watch's dead on their grave field, harpies on their rocks, pale lights at the
 * mere, the Cindertusk orcs in the burnt farm, and on the hill and in the vaults under it the spirits of the
 * watch and of the pirates who came for it. Every camp under the sky is a close camp, so that its creatures stay
 * where the land's story has them; the vaults hold exactly who is named. Added on 2026-12-30 after every other
 * camp; the orcs' warchief is a chief and stands last.
 */
export const CAMPS_GLOOM: { name: string; kind: string; x: number; z: number; count: number; inside?: boolean; close?: boolean; spread?: number; fixed?: boolean }[] = [
  ...([
    ['The Wolf Wood', 'gloomwolf', -84, -102, 5, 18, true], ['The Old Road', 'gloomcrow', 42, -104, 4, 18, true], ["Gull's Rest", 'gloomcrow', -72, 74, 3, 12, true],
    ['The Old Rows', 'risen', 46, 12, 6, 18, true], ['The Low Ground', 'risen', -34, 20, 3, 12, true],
    ['The Harpy Tors', 'gloomharpy', -106, 30, 7, 22, true],
    ['The Stillmere', 'merelight', 66, 26, 5, 22, true],
    ['Cinderstead', 'cindertusk', 104, -56, 8, 20, true], ['Cinderstead', 'cinderspear', 100, -50, 3, 16, true],
  ] as const).map(([name, kind, dx, dz, count, spread, close]) => ({ name, kind, x: zoneDisc('gloom').x + dx, z: dz, count, close, spread })),
  // Three wardens still stand on the hill, among what is left of their watch: exactly three, as the vaults hold exactly who is named.
  { name: 'The Pale Watch', kind: 'palewarden', x: zoneDisc('gloom').x + 26, z: 92, count: 3, close: true, spread: 8, fixed: true },
  ...([
    ['guard-hall', 'palewarden', 3], ['armoury', 'palewarden', 2], ['roll-chamber', 'palewarden', 2], ['broken-court', 'palewarden', 2], ['broken-court', 'gullcorsair', 1],
    ['cistern', 'merelight', 2], ['plunder-heap', 'gullcorsair', 3], ['long-dark', 'gullcorsair', 3], ['captains-stand', 'gullcorsair', 3],
    ['heart-vault', 'gullcorsair', 2], ['heart-vault', 'oakum', 1],
  ] as const).map(([room, kind, count]) => ({ name: 'The Sunken Watch', kind, x: SUNKEN.inRoom(room)[0], z: SUNKEN.inRoom(room)[1], count, inside: true, fixed: true })),
  { name: 'Cinderstead', kind: 'cinderchief', x: zoneDisc('gloom').x + 104, z: -56, count: 1, close: true, spread: 3 },
];

/**
 * The creatures of the Sheaflands and of the cellars under their old granary. They came after every other camp
 * and so stand at the very end of the list of camps (src/combat.ts): no older creature changes its number.
 */
export const CAMPS_FIELDS: { name: string; kind: string; x: number; z: number; count: number; inside?: boolean; close?: boolean; spread?: number }[] = [
  ...([
    // What eats the harvest: weevils all through the corn, crows on the stubble, hogs in the turnips.
    ['Longacre', 'weevil', 64, 46, 4, 21], ['Northfield', 'weevil', 24, -60, 3, 18], ['Ridgefield', 'weevil', 116, -40, 3, 15],
    ['Gatefield', 'fieldcrow', 102, 48, 3, 16], ['The Crow Elms', 'fieldcrow', -16, 88, 2, 14], ['The Turnip Patch', 'hog', 8, 102, 4, 18],
    // The field the Dimming has got into, and what waits in its middle for whoever comes to burn it.
    ['Blackfield', 'strawman', -72, 100, 5], ['Blackfield', 'harrowed', -76, 104, 1],
    // The Magpies: their camp on the ridge, a second one behind the hedge, their lookouts below, their dogs round the granary.
    ['The Magpie Camp', 'cutpurse', 100, -90, 6], ['The Hedge Camp', 'cutpurse', 58, -100, 4], ["The Lookouts' Fire", 'lookout', 84, -64, 3], ['The Hedge Camp', 'lookout', 62, -96, 1],
    ['The Granary Yard', 'mastiff', -64, -106, 2], ['The Granary Yard', 'mastiff', -112, -64, 2],
  // Every one of them is a close camp: the weevils stay in their corn, the crows on their stubble, the thieves round their fires.
  ] as const).map(([name, kind, dx, dz, count, spread]) => ({ name, kind, x: zoneDisc('fields').x + dx, z: dz, count, close: true, spread })),
  ...([
    ['steps', 'grainrat', 2], ['threshing-floor', 'grainrat', 3], ['sack-store', 'grainrat', 3], ['rat-run', 'grainrat', 3], ['seed-vault', 'mastiff', 2],
    ['counting-room', 'cutpurse', 3], ['loot-hall', 'bruiser', 2], ['loot-hall', 'cutpurse', 1], ['magpie-nest', 'bruiser', 2], ['magpie-nest', 'mothermagpie', 1],
  ] as const).map(([room, kind, count]) => ({ name: 'The Granary Cellars', kind, x: GRANARY.inRoom(room)[0], z: GRANARY.inRoom(room)[1], count, inside: true })),
];

/** The dungeon under Amberford: wet cellars that run far beyond the inn they belong to. */
export const CELLARS = makeWarren(zoneDisc('cellars').x, 0, 130, [
  [0, 110, 9, 'stairs'], [0, 80, 10, 'tap-room'], [-35, 70, 9, 'west-store'], [35, 70, 9, 'east-store'], [0, 45, 13, 'cistern'],
  [-52, 35, 8, 'west-run'], [52, 35, 8, 'east-run'], [-30, 5, 11, 'wine-vault'], [30, 5, 11, 'cold-store'], [0, -25, 13, 'flooded-hall'],
  [-48, -40, 10, 'brewery'], [48, -45, 10, 'bone-store'], [0, -65, 9, 'gate-hall'], [0, -105, 16, 'matrons-den'],
], [
  ['stairs', 'tap-room'], ['tap-room', 'west-store'], ['tap-room', 'east-store'], ['tap-room', 'cistern'], ['west-store', 'west-run'],
  ['east-store', 'east-run'], ['cistern', 'wine-vault'], ['cistern', 'cold-store'], ['west-run', 'wine-vault'], ['east-run', 'cold-store'],
  ['wine-vault', 'flooded-hall'], ['cold-store', 'flooded-hall'], ['wine-vault', 'brewery'], ['cold-store', 'bone-store'],
  ['flooded-hall', 'gate-hall'], ['brewery', 'gate-hall'], ['bone-store', 'gate-hall'], ['gate-hall', 'matrons-den'],
]);

/** The Drowned Stair: a sea cave in the west cliff of Pirate Cove's island, where the crew of the Grey Heron walk. */
export const GROTTO = makeWarren(zoneDisc('grotto').x, 0, 125, [
  [0, 104, 9, 'mouth'], [0, 76, 10, 'tide-hall'], [-33, 62, 9, 'west-pool'], [33, 63, 9, 'east-pool'], [0, 44, 11, 'shell-gallery'],
  [-42, 24, 9, 'net-room'], [42, 22, 9, 'bone-shelf'], [0, 8, 12, 'drowned-deck'], [-31, -20, 9, 'pearl-bed'], [31, -22, 9, 'log-room'],
  [0, -48, 10, 'the-stair'], [0, -90, 15, 'low-shrine'],
], [
  ['mouth', 'tide-hall'], ['tide-hall', 'west-pool'], ['tide-hall', 'east-pool'], ['tide-hall', 'shell-gallery'], ['west-pool', 'net-room'],
  ['east-pool', 'bone-shelf'], ['shell-gallery', 'drowned-deck'], ['net-room', 'drowned-deck'], ['bone-shelf', 'drowned-deck'],
  ['drowned-deck', 'pearl-bed'], ['drowned-deck', 'log-room'], ['pearl-bed', 'the-stair'], ['log-room', 'the-stair'], ['the-stair', 'low-shrine'],
]);

/**
 * The Wreckers' Hold: the den under the crag of Pirate Cove's island, where the people live who set false lights on
 * the rock and strip what the reef breaks. One way in, three who keep it along the way, and the Wreck-King in the
 * last hall. It was built as a dungeon and is an ordinary cave since the same day (Antonia, 2026-12-30: "this
 * shouldn't be a dungeon anymore ... I want only the other one to be a dungeon"): what falls here comes back as
 * in any cave. Its camps stay `fixed`, so the quest that wants all 37 of its crew finds them.
 */
export const HOLD = makeWarren(zoneDisc('hold').x, 0, 135, [
  [0, 116, 9, 'sea-gate'], [0, 88, 11, 'salvage-yard'], [-36, 78, 9, 'rope-walk'], [36, 78, 9, 'tar-store'], [0, 58, 12, 'counting-house'],
  [-40, 38, 10, 'tide-cellar'], [40, 38, 10, 'lamp-store'], [0, 22, 13, 'flooded-hold'], [-38, -4, 9, 'bone-reef'], [38, -4, 9, 'chain-room'],
  [0, -26, 12, 'gallery'], [-32, -54, 10, 'trophy-hall'], [32, -54, 10, 'powder-room'], [0, -76, 9, 'the-throat'], [0, -116, 17, 'wreck-throne'],
], [
  ['sea-gate', 'salvage-yard'], ['salvage-yard', 'rope-walk'], ['salvage-yard', 'tar-store'], ['salvage-yard', 'counting-house'], ['rope-walk', 'tide-cellar'],
  ['tar-store', 'lamp-store'], ['counting-house', 'flooded-hold'], ['tide-cellar', 'flooded-hold'], ['lamp-store', 'flooded-hold'],
  ['flooded-hold', 'bone-reef'], ['flooded-hold', 'chain-room'], ['flooded-hold', 'gallery'], ['bone-reef', 'gallery'], ['chain-room', 'gallery'],
  ['gallery', 'trophy-hall'], ['gallery', 'powder-room'], ['trophy-hall', 'the-throat'], ['powder-room', 'the-throat'], ['the-throat', 'wreck-throne'],
]);

/**
 * Who lives in the Wreckers' Hold, chamber by chamber: never more than three to a chamber, the keeper of a chamber
 * named first. `fixed`: exactly these and no more, however many a quest asks for, because here nothing comes back
 * and the quest that wants the place cleared counts every one of them (`HOLD_CREW` is that number, without the
 * four who have a quest of their own). A keeper stands on the very spot its camp names (so far from the chamber's
 * middle): the quartermaster by her desk, the crab in the middle of its pool, Deadeye at the far end of her
 * gallery, the Wreck-King before his chair. They came last and stand at the very end of the list of camps.
 */
export const CAMPS_HOLD: { name: string; kind: string; x: number; z: number; count: number; inside: true; fixed: true }[] = ([
  ['salvage-yard', 'wrecker', 3], ['rope-walk', 'wrecker', 2], ['rope-walk', 'wrecklookout', 1], ['tar-store', 'holdcrab', 3],
  ['counting-house', 'tallymaster', 1, -5.5, -1.5], ['counting-house', 'wrecker', 2], ['tide-cellar', 'holdcrab', 3], ['lamp-store', 'wrecker', 2], ['lamp-store', 'wrecklookout', 1],
  ['flooded-hold', 'ironshell', 1], ['flooded-hold', 'holdcrab', 2], ['bone-reef', 'holdcrab', 3], ['chain-room', 'breaker', 2], ['chain-room', 'wrecker', 1],
  ['gallery', 'deadeye', 1, 0, -6.5], ['gallery', 'wrecklookout', 2], ['trophy-hall', 'wrecker', 3], ['powder-room', 'wrecklookout', 2], ['powder-room', 'breaker', 1],
  ['the-throat', 'breaker', 2], ['wreck-throne', 'wreckking', 1, 0, -4], ['wreck-throne', 'breaker', 2],
] as const).map(([room, kind, count, dx = 0, dz = 0]) => ({ name: "The Wreckers' Hold", kind, x: HOLD.inRoom(room, dx, dz)[0], z: HOLD.inRoom(room, dx, dz)[1], count, inside: true, fixed: true }));
/** The four who keep the Hold, each with a quest of their own. */
export const HOLD_KEEPERS = ['tallymaster', 'ironshell', 'deadeye', 'wreckking'];
/** How many others live there: what the quest that wants the Hold cleared asks for. */
export const HOLD_CREW = CAMPS_HOLD.filter((camp) => !HOLD_KEEPERS.includes(camp.kind)).reduce((sum, camp) => sum + camp.count, 0);

/**
 * The Howling Wilds: the deep jungle inland of Pirate Cove, and a dungeon like the Hold (Antonia's son, 2026-12-30:
 * "ganz viele Affen als Gegner ... einen Endboss ... ein riesiger Gorilla ... Es soll eigentlich wie ein Dschungel
 * sein ... Schlangen und ein paar Skorpione"). It is laid out as a warren, so walking, the camera, the map and the
 * creatures' rules all hold, but nothing of it is rock: its chambers are clearings, its tunnels are trodden
 * paths, and its walls are trees (src/jungle.ts raises it; it has no entry in `WARREN_LOOKS`).
 */
export const WILDS = makeWarren(zoneDisc('wilds').x, 0, 140, [
  [10, 118, 9, 'trailhead'], [-8, 90, 11, 'chatter-glade'], [-42, 82, 9, 'fallen-giant'], [26, 76, 10, 'fern-hollow'], [-20, 56, 12, 'drum-tree'],
  [-56, 48, 9, 'orchid-bank'], [24, 44, 10, 'thorn-ring'], [50, 58, 9, 'sun-patch'], [2, 22, 13, 'coil-pit'], [-40, 14, 10, 'hanging-garden'],
  [44, 16, 10, 'sting-sands'], [20, -14, 12, 'needle-nest'], [-28, -22, 10, 'bone-glade'], [-4, -52, 10, 'howling-steps'], [38, -48, 9, 'vine-maze'],
  [0, -84, 9, 'the-hush'], [0, -118, 17, 'thunder-hollow'],
], [
  ['trailhead', 'chatter-glade'], ['chatter-glade', 'fallen-giant'], ['chatter-glade', 'fern-hollow'], ['chatter-glade', 'drum-tree'], ['fallen-giant', 'orchid-bank'],
  ['fern-hollow', 'thorn-ring'], ['fern-hollow', 'sun-patch'], ['drum-tree', 'coil-pit'], ['drum-tree', 'orchid-bank'], ['thorn-ring', 'coil-pit'],
  ['sun-patch', 'sting-sands'], ['orchid-bank', 'hanging-garden'], ['coil-pit', 'hanging-garden'], ['coil-pit', 'needle-nest'], ['sting-sands', 'needle-nest'],
  ['hanging-garden', 'bone-glade'], ['needle-nest', 'vine-maze'], ['bone-glade', 'howling-steps'], ['needle-nest', 'howling-steps'], ['vine-maze', 'the-hush'],
  ['howling-steps', 'the-hush'], ['the-hush', 'thunder-hollow'],
]);

/**
 * Who lives in the Howling Wilds, clearing by clearing, never more than three to a clearing and `fixed` like the
 * Hold's: monkeys everywhere, vipers in the wet hollows, giant scorpions on the dry ground, prowlers in the shade.
 * Its four keepers stand on the spot their camp names: Okk under the drum tree, the Great Coil in her pit, Old
 * Needletail on his nest, and the Thunderback at the back of the last hollow.
 */
export const CAMPS_WILDS: { name: string; kind: string; x: number; z: number; count: number; inside: true; fixed: true }[] = ([
  ['chatter-glade', 'howler', 3], ['fallen-giant', 'howler', 2], ['fallen-giant', 'prowler', 1], ['fern-hollow', 'viper', 3],
  ['drum-tree', 'okk', 1, 0, -3], ['drum-tree', 'howler', 2], ['orchid-bank', 'prowler', 2], ['orchid-bank', 'viper', 1], ['thorn-ring', 'stinger', 3], ['sun-patch', 'howler', 3],
  ['coil-pit', 'coilmother', 1], ['coil-pit', 'viper', 2], ['hanging-garden', 'howler', 3], ['sting-sands', 'stinger', 3],
  ['needle-nest', 'needletail', 1], ['needle-nest', 'stinger', 2], ['bone-glade', 'prowler', 3], ['howling-steps', 'howler', 3],
  ['vine-maze', 'viper', 2], ['vine-maze', 'howler', 1], ['the-hush', 'howler', 2], ['the-hush', 'prowler', 1], ['thunder-hollow', 'thunderback', 1, 0, -6], ['thunder-hollow', 'howler', 2],
] as const).map(([room, kind, count, dx = 0, dz = 0]) => ({ name: 'The Howling Wilds', kind, x: WILDS.inRoom(room, dx, dz)[0], z: WILDS.inRoom(room, dx, dz)[1], count, inside: true, fixed: true }));
/** The four who keep the Wilds, each with a quest of their own. */
export const WILDS_KEEPERS = ['okk', 'coilmother', 'needletail', 'thunderback'];
/** How many others live there: what the quest that wants the Wilds cleared asks for. */
export const WILDS_PACK = CAMPS_WILDS.filter((camp) => !WILDS_KEEPERS.includes(camp.kind)).reduce((sum, camp) => sum + camp.count, 0);

/** The old barrow east of the road, grown through with roots: the second dungeon, and the end of the long quest. */
export const BARROW = makeWarren(zoneDisc('barrow').x, 0, 135, [
  [0, 115, 9, 'threshold'], [0, 85, 11, 'root-hall'], [-40, 75, 9, 'west-crypt'], [40, 75, 9, 'east-crypt'], [0, 52, 8, 'bone-walk'],
  [-36, 36, 11, 'sunken-shrine'], [36, 36, 11, 'ember-pit'], [0, 10, 14, 'great-roots'], [-56, 0, 9, 'west-ward'], [56, 0, 9, 'east-ward'],
  [0, -26, 8, 'lower-stair'], [-30, -46, 9, 'west-maze'], [30, -46, 9, 'east-maze'], [0, -72, 11, 'seal-hall'], [0, -114, 17, 'kings-rest'],
], [
  ['threshold', 'root-hall'], ['root-hall', 'west-crypt'], ['root-hall', 'east-crypt'], ['root-hall', 'bone-walk'], ['west-crypt', 'sunken-shrine'],
  ['east-crypt', 'ember-pit'], ['bone-walk', 'great-roots'], ['sunken-shrine', 'great-roots'], ['ember-pit', 'great-roots'],
  ['sunken-shrine', 'west-ward'], ['ember-pit', 'east-ward'], ['great-roots', 'lower-stair'], ['lower-stair', 'west-maze'],
  ['lower-stair', 'east-maze'], ['west-maze', 'seal-hall'], ['east-maze', 'seal-hall'], ['west-ward', 'west-maze'], ['east-ward', 'east-maze'],
  ['seal-hall', 'kings-rest'],
]);

/** Where the creatures of these lands live: a name for the map, the kind, the spot and how many. */
export const CAMPS_BEYOND: { name: string; kind: string; x: number; z: number; count: number; inside?: boolean; close?: boolean }[] = [
  ...([
    ['Wolf Run', 'wolf', 70, -62, 5], ['Howling Rise', 'wolf', 104, -84, 4], ["Robbers' Camp", 'robber', -95, -40, 6], ['Boar Wallow', 'boar', -72, 50, 5],
    ['Creek Bank', 'mudling', 86, 42, 4], ['Crow Roost', 'crow', -44, -88, 4], ['Stag Meadow', 'stag', 34, -104, 3], ['Hare Field', 'hare', -40, -2, 4],
    // The priest's trial waits at the Unlit Shrine, and only while its quest runs.
    ['The Unlit Shrine', 'snuffer', -104, 82, 1],
    // And the other callings' trials: each wakes for its own quest only.
    ['The Old Stone Circle', 'echo', -112, 8, 1], ['The Muster Field', 'champion', 56, -9, 1], ['The Drowned Mill', 'factor', 100, 66, 1],
  // The robbers sit round their tents: theirs is the one true camp, everything else lives scattered through the woods.
  ] as const).map(([name, kind, dx, dz, count]) => ({ name, kind, x: inLand('road', dx, dz)[0], z: dz, count, close: kind === 'robber' })),
  ...([
    ['tap-room', 'rat', 4], ['west-store', 'rat', 4], ['east-store', 'rat', 3], ['cistern', 'sludge', 4], ['flooded-hall', 'sludge', 5], ['west-run', 'bat', 3],
    ['east-run', 'bat', 3], ['wine-vault', 'bat', 4], ['cold-store', 'bat', 4], ['brewery', 'brute', 2], ['bone-store', 'brute', 2], ['gate-hall', 'brute', 2], ['matrons-den', 'matron', 1],
  ] as const).map(([room, kind, count]) => ({ name: 'The Sunken Cellars', kind, x: CELLARS.inRoom(room)[0], z: CELLARS.inRoom(room)[1], count, inside: true })),
  ...([
    ['root-hall', 'husk', 4], ['west-crypt', 'husk', 3], ['east-crypt', 'husk', 3], ['bone-walk', 'husk', 3], ['sunken-shrine', 'wisp', 4], ['ember-pit', 'wisp', 4],
    ['great-roots', 'crawler', 5], ['west-maze', 'crawler', 3], ['east-maze', 'crawler', 3], ['west-ward', 'warden', 1], ['east-ward', 'warden', 1], ['seal-hall', 'warden', 2], ['kings-rest', 'king', 1], ['seal-hall', 'oathbreaker', 1],
  ] as const).map(([room, kind, count]) => ({ name: 'Hollowroot Barrow', kind, x: BARROW.inRoom(room)[0], z: BARROW.inRoom(room)[1], count, inside: true })),
  // Pirate Cove's island: crabs on the strands, monkeys and parrots in the grove, a panther or two in the shade, lurkers
  // in the lagoon's reeds, gulls over the harbour, and the Redtide crew round their fire in Deadman's Hollow.
  ...([
    ['Wreck Strand', 'crab', 86, 16, 6], ['The East Sands', 'crab', 92, -26, 4], ['Chatter Grove', 'monkey', 26, 16, 6], ['The Grove Edge', 'monkey', 46, -10, 4],
    ['Chatter Grove', 'parrot', 10, 2, 4], ['The Harbour', 'gull', 14, -82, 3], ['The Shade Thicket', 'panther', 38, 42, 3], ['Lagoon Reeds', 'tidelurker', -80, 6, 3],
    ["Deadman's Hollow", 'cutthroat', -48, 78, 6], ['The Jungle Path', 'cutthroat', -22, 54, 4], ['The Hollow Watch', 'marksman', -64, 62, 3],
    ["The Bosuns' Fire", 'bosun', -22, 91, 2], ["Deadman's Hollow", 'saltscar', -46, 73, 1],
  ] as const).map(([name, kind, dx, dz, count]) => ({ name, kind, x: inLand('isle', dx, dz)[0], z: dz, count, close: name !== 'Wreck Strand' && name !== 'The East Sands' && kind !== 'monkey' && kind !== 'panther' && kind !== 'tidelurker' && kind !== 'parrot' && kind !== 'gull' })),
  ...([
    ['tide-hall', 'brine', 3], ['west-pool', 'brine', 3], ['east-pool', 'reefbat', 3], ['shell-gallery', 'drowned', 3], ['net-room', 'drowned', 3], ['bone-shelf', 'drowned', 3],
    ['drowned-deck', 'drowned', 3], ['pearl-bed', 'brine', 3], ['log-room', 'reefbat', 3], ['the-stair', 'drowned', 3], ['low-shrine', 'heroncaptain', 1],
  ] as const).map(([room, kind, count]) => ({ name: 'The Drowned Stair', kind, x: GROTTO.inRoom(room)[0], z: GROTTO.inRoom(room)[1], count, inside: true })),
];

export interface Land {
  id: ZoneId;
  name: string;
  air: Air;
  warren?: Warren;
  /** Colours of a warren's map: tunnels, chambers, the paper behind them. */
  ink?: [string, string, string];
  /**
   * A dungeon in the genre's sense (Antonia, 2026-12-30: "you go in there, nothing respawns, and you have to clear
   * the entire dungeon"): what falls here stays down for as long as anybody is inside, and all of it is back once
   * the place has stood empty for a while (`DUNGEON_EMPTY` in src/combat.ts).
   */
  dungeon?: boolean;
  /** The inside of a house: whoever goes in or out of it opens a door, and it is heard. */
  house?: boolean;
  /** How high the camera may rise at a spot of the world, where a land's ceiling is its own: the deck over a ship's hold. */
  roof?(x: number, z: number): number;
}

/**
 * The Grey Heron from the inside: the hold of the wreck on Pirate Cove's east strand, entered through the breach in
 * her port side. It is laid out as a warren and built as a ship (src/belowdecks.ts): it has no entry in
 * `WARREN_LOOKS`. Nothing lives in it.
 */
export const HERON = makeWarren(zoneDisc('heron').x, 0, 30, BELOW_ROOMS, BELOW_WAYS);
/**
 * Who keeps the wreck's hold: her bosun, a skeleton, on the very spot named here, in the dark of her bows beyond
 * his fire (Antonia, 2026-12-30: "lets add a boss skeleton in here with a good drop"). That is further from where
 * a walker comes in than he sees and strolls together, so nobody is set upon in the doorway, and nothing stands
 * within the few steps he strolls. He stands beside her keel's line, not on it, or the foot of the foremast would
 * hide him from the way in. He came last and stands at the very end of the list of camps.
 */
export const CAMPS_HERON: { name: string; kind: string; x: number; z: number; count: number; inside: true; fixed: true }[] = [
  { name: 'The Wreck of the Grey Heron', kind: 'heronbosun', x: HERON.inRoom('forehold', -2.6, 1)[0], z: 1, count: 1, inside: true, fixed: true },
];

/**
 * The inn of Amberford from the inside: a warm hall under the roots of the house, with a hearth to one side, the
 * kitchen to the other and a snug at the back. The first chamber is the doorway.
 */
export const INN = timberHall(makeWarren(zoneDisc('inn').x, 0, 40, [
  [0, 19, 4.5, 'doorway'], [0, 3, 10, 'taproom'], [-15, -3, 5.5, 'hearth'], [15, -3, 5.5, 'kitchen'], [0, -16, 5.5, 'snug'],
], [['doorway', 'taproom'], ['taproom', 'hearth'], ['taproom', 'kitchen'], ['taproom', 'snug']]));

/**
 * The Stag and Lantern of Stagwall from the inside (Antonia, 2026-12-29: "we need a proper inn in stagwall too"):
 * the same hall of timber as Amberford's inn, with its hearth, kitchen and snug, standing in a land of its own.
 */
export const STAG_INN = timberHall(makeWarren(zoneDisc('staginn').x, 0, 40, [
  [0, 19, 4.5, 'doorway'], [0, 3, 10, 'taproom'], [-15, -3, 5.5, 'hearth'], [15, -3, 5.5, 'kitchen'], [0, -16, 5.5, 'snug'],
], [['doorway', 'taproom'], ['taproom', 'hearth'], ['taproom', 'kitchen'], ['taproom', 'snug']]));
/** The inns: houses a walker goes into, each a hall with hearths, benches and an innkeeper who can make it a character's home. */
export const INNS: Partial<Record<ZoneId, typeof INN>> = { inn: INN, staginn: STAG_INN };

export const LANDS: Record<ZoneId, Land> = {
  glade: { id: 'glade', name: 'The Dawnglade', air: DUSK },
  cave: { id: 'cave', name: 'The Gloom Cave', air: { fog: '#071417', near: 9, far: 60, sky: false, light: 1.5, tint: '#a8e6de', sun: 0 }, warren: DEN, ink: ['#3d4a4d', '#4a595d', '#060c0e'] },
  road: { id: 'road', name: 'The Willow Road', air: { ...DUSK, far: 120, tint: '#9cc9c4' } },
  // Amberford lies in a warm haze: amber and rose where the glade is teal.
  town: { id: 'town', name: 'Amberford', air: cityStyles.town === 'elf' ? { ...DUSK, fog: '#23223f', near: 12, far: 124, light: 0.84, tint: '#b6b8ea', sun: 0.3, heaven: ['#070617', '#3a3566'] } : { ...DUSK, fog: '#54404a', near: 12, far: 118, light: 1.1, tint: '#ecd4c2', sun: 0.42, heaven: ['#12101e', '#54404a'] } },
  cellars: { id: 'cellars', name: 'The Sunken Cellars', air: { fog: '#0e0c08', near: 9, far: 58, sky: false, light: 1.45, tint: '#e6cfa0', sun: 0 }, warren: CELLARS, ink: ['#4d4436', '#5d5240', '#0c0a06'] },
  staginn: { id: 'staginn', name: 'The Stag and Lantern', air: { fog: '#21130d', near: 10, far: 54, sky: false, light: 1.42, tint: '#ffdfb4', sun: 0 }, warren: STAG_INN, ink: ['#6a4f30', '#7c5f3c', '#140c06'], house: true },
  inn: { id: 'inn', name: 'The Golden Kettle', air: { fog: '#21130d', near: 10, far: 54, sky: false, light: 1.42, tint: '#ffdfb4', sun: 0 }, warren: INN, ink: ['#6a4f30', '#7c5f3c', '#140c06'], house: true },
  barrow: { id: 'barrow', name: 'Hollowroot Barrow', air: { fog: '#0c0812', near: 9, far: 58, sky: false, light: 1.4, tint: '#c8b0e8', sun: 0 }, warren: BARROW, ink: ['#42364d', '#52445d', '#08060c'] },
  // Beyond the sea the hour is another: a low sun, warm haze, a sky that runs from deep blue to apricot.
  sea: { id: 'sea', name: 'The Crossing', air: SUNSET },
  isle: { id: 'isle', name: 'Pirate Cove', air: SUNSET },
  grotto: { id: 'grotto', name: 'The Drowned Stair', air: { fog: '#06141a', near: 9, far: 58, sky: false, light: 1.45, tint: '#a8e6e0', sun: 0 }, warren: GROTTO, ink: ['#36504d', '#44625d', '#060c0c'] },
  // The wreckers' den under the island's crag: tarred timber and lamp smoke, lit by the lanterns they took off wrecks.
  hold: { id: 'hold', name: "The Wreckers' Hold", air: { fog: '#140d07', near: 9, far: 58, sky: false, light: 1.42, tint: '#f2c98a', sun: 0 }, warren: HOLD, ink: ['#57452f', '#69543a', '#0f0a05'] },
  // The wreck's hold: dark as a hold is, lit by one small fire. The land's own light is almost nothing.
  heron: { id: 'heron', name: 'The Wreck of the Grey Heron', air: { fog: '#070504', near: 4, far: 34, sky: false, light: 0.42, tint: '#ffd9b0', sun: 0 }, warren: HERON, ink: ['#4a3a28', '#5c4832', '#0b0805'], roof: (x, z) => belowRoof(x - HERON.x, z) },
  // The deep jungle inland of Pirate Cove: green murk under a closed canopy, no sky to be seen.
  wilds: { id: 'wilds', name: 'The Howling Wilds', air: { fog: '#2a4d30', near: 12, far: 72, sky: false, light: 1.85, tint: '#e4f4bc', sun: 0 }, warren: WILDS, ink: ['#3f5a34', '#4f6c3f', '#0c1409'], dungeon: true },
  // Where the humans set out, in Hearthmoor: farm country, the cellars under its old granary, and their city
  // behind its wall, a walk east of the fields.
  fields: { id: 'fields', name: 'The Sheaflands', air: HARVEST },
  // Between them the Drovers' Road: the green road the corn and the cattle take to the city.
  drove: { id: 'drove', name: "The Drovers' Road", air: HARVEST },
  // North of it the Lantern Spire: the tower of Hearthmoor's Great Lantern, in a land of its own.
  spire: { id: 'spire', name: 'The Lantern Spire', air: HARVEST },
  tangle: { id: 'tangle', name: 'The Tangle', air: GREENDUSK },
  // South of it the old road runs into Vinegloom, where the day is hardly brighter than the dusk.
  gloom: { id: 'gloom', name: 'Vinegloom', air: GLOOM },
  // And the vaults that sank under its old watch: cold stone, a pale light of its own.
  sunken: { id: 'sunken', name: 'The Sunken Watch', air: { fog: '#05080c', near: 8, far: 54, sky: false, light: 1.22, tint: '#b8d2ea', sun: 0 }, warren: SUNKEN, ink: ['#465364', '#566578', '#06090d'] },
  // The dwarves' and gnomes' high valley: a winter afternoon, the low sun pale gold on the snow, the shadows blue.
  frost: { id: 'frost', name: 'The Whitestair', air: WINTER },
  // And the mine under its crag: timber, lamp smoke and gold in the rock.
  mine: { id: 'mine', name: 'The Brightseam Mine', air: { fog: '#100d09', near: 9, far: 58, sky: false, light: 1.45, tint: '#ffe0a8', sun: 0 }, warren: MINE, ink: ['#57503f', '#69604b', '#0f0c07'] },
  stagwall: { id: 'stagwall', name: 'Stagwall', air: HARVEST },
  granary: { id: 'granary', name: 'The Granary Cellars', air: { fog: '#120e08', near: 9, far: 56, sky: false, light: 1.45, tint: '#f0d6a0', sun: 0 }, warren: GRANARY, ink: ['#54482f', '#655839', '#0e0b06'] },
};

const WARREN_LOOKS: Partial<Record<ZoneId, WarrenLook>> = {
  cellars: { floor: '#8a7c64', rock: '#8f8068', glow: '#ffc46a', out: '#e8c890', seed: 911 },
  barrow: { floor: '#6c627c', rock: '#7a6c8e', glow: '#b98cff', out: '#a9b8d8', seed: 1297 },
  grotto: { floor: '#5c7a7a', rock: '#4f6f78', glow: '#7fe8d8', out: '#ffd9a0', seed: 1731 },
  granary: { floor: '#8a7a5c', rock: '#7c6c54', glow: '#ffcf7a', out: '#f0d090', seed: 2203 },
  hold: { floor: '#6f6250', rock: '#5c5448', glow: '#ffb85a', out: '#ffd9a0', seed: 2741 },
  // The mine's crystals are the colour of what is dug there.
  mine: { floor: '#7c756a', rock: '#6e685e', glow: '#ffc94a', out: '#e4ecf6', seed: 3307 },
  // The vaults under the Pale Watch: grey rock, crystals with a cold light, a dull day at the way out.
  sunken: { floor: '#6a6f7a', rock: '#5a606a', glow: '#9fd4ff', out: '#8a96a4', seed: 3907 },
};

/**
 * Where the small things of some kinds stand in a land, in world coordinates: its forges, its looms. The inn's
 * hearths count as its fires. The trades ask this for the places their work is done at.
 */
export function standing(zone: ZoneId, kinds: readonly string[]): [x: number, z: number][] {
  const hall = INNS[zone];
  if (hall) return kinds.includes('fire') ? HEARTHS.map(([x, z]): [number, number] => [hall.x + x * innScale, z * innScale]) : [];
  // In the wreck's hold burns the one small fire somebody keeps there.
  if (zone === 'heron') return kinds.includes('fire') ? [HERON.inRoom('hold', BELOW.fire[0] + 1, BELOW.fire[1])] : [];
  return (OPEN.find((one) => one.zone === zone)?.props ?? []).filter((item) => kinds.includes(item.kind)).map((item) => inLand(zone, item.x, item.z));
}

const burning = new Map<ZoneId, [number, number][]>();
/** Where fire burns in a land: its camp fires and forges, and in the inn its hearths. From close by they are heard crackling. */
export function fires(zone: ZoneId): [x: number, z: number][] {
  let known = burning.get(zone);
  if (!known) {
    known = standing(zone, ['fire', 'forge']);
    burning.set(zone, known);
  }
  return known;
}

/** Whether a walker can stand at a spot, as far as the area's own shape goes. */
export function landWalkable(zone: ZoneId, x: number, z: number, slack = 0, afloat = false, feet = -Infinity): boolean {
  const warren = LANDS[zone].warren;
  // Amberford stands on water, and all of it can be walked or swum: only its walls stop a walker.
  if (zone === 'isle') return isleWalkable(x - zoneDisc('isle').x, z);
  // At sea there is the ship's deck and nothing else.
  if (zone === 'sea') return onDeck(x - zoneDisc('sea').x, z);
  return warren ? warren.walkable(x, z, slack) : zone === 'town' ? townWalkable(x - zoneDisc('town').x, z, afloat, feet) : true;
}

/** A way from one area into another: walking into it brings up the loading screen and moves the walker. */
export interface Door {
  zone: ZoneId;
  x: number;
  z: number;
  r: number;
  to: [number, number];
  /** The way the walker faces on arrival. */
  ry: number;
  /** The gangway of a ship: it is boarded on purpose, like a door into a house, and only by whoever has reached this level. */
  ship?: boolean;
  level?: number;
  /**
   * A quest that has to be handed in before this way opens, and what the walker is told until then (in English;
   * German in src/de.ts). Antonia, 2026-12-30: "I shouldn't be allowed to leave the Sheaflands before I finish
   * the main quests there."
   */
  after?: string;
  shut?: string;
}

/** The doorway of the Landward Gate on Pirate Cove's sand bar, a step before its line of logs, in the island's own coordinates. */
const LANDWARD = { x: NECK.from[0] + NECK_WAY[0] * (NECK.gate - 1), z: NECK.from[1] + NECK_WAY[1] * (NECK.gate - 1) };

/** What a walker is told at the Sheaflands' east gate while Wheelbrook's own story is not done. */
export const SHEAF_GATE_SHUT = 'Not yet. Wheelbrook still needs you: see the harvest through before you take the road to Stagwall.';
const NORTH = Math.PI;
const SOUTH = 0;
const EAST = Math.PI / 2;
const WEST = -Math.PI / 2;
/**
 * Where the gate of Amberford stands at the road's south end, and the ground behind it: level, without hills or
 * trees, so that the archway looks out into the haze and not at a hillside. Nobody walks there.
 */
const CITY_GATE = { x: 0, z: 141 };
const BEYOND_GATE = { x: 0, z: 166, r: 30 };

/** Where the Brine Lark lies at Amberford's eastern landing stage, and where her passengers step ashore at either end. */
const SHIP_AT_TOWN = { x: 38.4, z: 105 };
export const SHIP_TO_TOWN: [number, number] = inLand('town', 32, 96);
export const SHIP_TO_ISLE: [number, number] = inLand('isle', LANDING[0], LANDING[1]);

export const DOORS: Door[] = [
  { zone: 'glade', x: 0, z: 124, r: 3, to: inLand('road', 0, -131), ry: SOUTH },
  { zone: 'road', x: inLand('road', 0, -140)[0], z: -140, r: 3.5, to: [0, 116], ry: NORTH },
  // The gate of Amberford: whoever steps into its archway is in the town.
  { zone: 'road', x: inLand('road', CITY_GATE.x, 142)[0], z: CITY_GATE.z + 1, r: 3.4, to: inLand('town', -7, -99.5), ry: SOUTH },
  { zone: 'town', x: inLand('town', TOWN_GATE.x, TOWN_GATE.z)[0], z: TOWN_GATE.z - 1, r: 3.4, to: inLand('road', 0, 131), ry: NORTH },
  // The door at the foot of the stairs down to the cellars.
  { zone: 'town', x: inLand('town', 36, -11.2)[0], z: -11.2, r: 1.6, to: CELLARS.entry, ry: NORTH },
  { zone: 'cellars', x: CELLARS.exit[0], z: CELLARS.exit[1], r: 2.2, to: inLand('town', 36, -2), ry: SOUTH },
  // The door of the Golden Kettle, and the doorway inside that leads back out to the street.
  { zone: 'town', x: inLand('town', 21, -14)[0], z: -14, r: 1.8, to: INN.inRoom('taproom', 0, 9), ry: NORTH },
  { zone: 'inn', x: INN.exit[0], z: INN.exit[1], r: 1.8, to: inLand('town', 21, -9), ry: SOUTH },
  // The door of the Stag and Lantern on Stagwall's market, and the doorway inside that leads back out.
  { zone: 'stagwall', x: inLand('stagwall', -12.4, -12.2)[0], z: -12.2, r: 1.8, to: STAG_INN.inRoom('taproom', 0, 9), ry: NORTH },
  { zone: 'staginn', x: STAG_INN.exit[0], z: STAG_INN.exit[1], r: 1.8, to: inLand('stagwall', -9.4, -9), ry: SOUTH },
  // The Brine Lark: boarded from Amberford's eastern landing stage and from Pirate Cove's pier. From her deck nobody
  // walks off: the crossing ends by itself (`voyage` in main.ts); the two doors in the Crossing are only there so that
  // the way from land to land can be found.
  { zone: 'town', x: inLand('town', 32, 100.6)[0], z: 100.6, r: 1.7, to: inLand('sea', 0, 4), ry: NORTH, ship: true, level: 17 },
  { zone: 'isle', x: inLand('isle', PIER.x, PIER.to + 1.6)[0], z: PIER.to + 1.6, r: 1.7, to: inLand('sea', 0, 4), ry: NORTH, ship: true },
  { zone: 'sea', x: inLand('sea', 0, -400)[0], z: -400, r: 1, to: SHIP_TO_ISLE, ry: SOUTH },
  { zone: 'sea', x: inLand('sea', 0, 400)[0], z: 400, r: 1, to: SHIP_TO_TOWN, ry: NORTH },
  // The Drowned Stair in the west cliff of Pirate Cove's island.
  { zone: 'isle', x: inLand('isle', SIGHTS.grotto.x, SIGHTS.grotto.z)[0], z: SIGHTS.grotto.z, r: 2.4, to: GROTTO.entry, ry: NORTH },
  { zone: 'grotto', x: GROTTO.exit[0], z: GROTTO.exit[1], r: 1.8, to: inLand('isle', SIGHTS.grotto.x + 5, SIGHTS.grotto.z), ry: EAST },
  // The breach in the Grey Heron's port side on the Wreck Strand, and the same hole from inside her.
  { zone: 'isle', x: inLand('isle', ...WRECK_BREACH.door)[0], z: WRECK_BREACH.door[1], r: 2.4, to: HERON.inRoom('hold', 0, 0.6), ry: NORTH },
  { zone: 'heron', x: HERON.inRoom('hold', 0, 3.8)[0], z: 3.8, r: 1.2, to: inLand('isle', ...WRECK_BREACH.out), ry: SOUTH },
  // The Wreckers' Hold under the crag of Pirate Cove's island: its mouth looks west, at the crag's foot.
  { zone: 'isle', x: inLand('isle', SIGHTS.hold.x, SIGHTS.hold.z)[0], z: SIGHTS.hold.z, r: 2.4, to: HOLD.entry, ry: NORTH },
  { zone: 'hold', x: HOLD.exit[0], z: HOLD.exit[1], r: 1.8, to: inLand('isle', SIGHTS.hold.x - 5, SIGHTS.hold.z), ry: WEST },
  // The Howling Wilds: a gate of leaning trunks in the island's jungle, a few steps west of the jungle path.
  // The Landward Gate on Pirate Cove's sand bar opens onto the mainland: the Tangle (src/tangleplan.ts). Both
  // doors lie in the gate's doorway and are walked through.
  { zone: 'isle', x: inLand('isle', LANDWARD.x, LANDWARD.z)[0], z: LANDWARD.z, r: 2.2, to: inLand('tangle', TANGLE_GATE.x + TANGLE_IN[0] * 9, TANGLE_GATE.z + TANGLE_IN[1] * 9), ry: Math.atan2(TANGLE_IN[0], TANGLE_IN[1]) },
  { zone: 'tangle', x: inLand('tangle', TANGLE_GATE.x - TANGLE_IN[0] * 1.5, TANGLE_GATE.z - TANGLE_IN[1] * 1.5)[0], z: TANGLE_GATE.z - TANGLE_IN[1] * 1.5, r: 3.2, to: inLand('isle', LANDWARD.x - NECK_WAY[0] * 7, LANDWARD.z - NECK_WAY[1] * 7), ry: Math.atan2(-NECK_WAY[0], -NECK_WAY[1]) },
  // The old road leaves the Tangle through a gap in its southern hills and comes into Vinegloom from the north
  // (src/gloomplan.ts): the same broken arch stands on both sides, the doorway in it.
  { zone: 'tangle', x: inLand('tangle', TANGLE_SOUTH.x, TANGLE_SOUTH.z - 1.5)[0], z: TANGLE_SOUTH.z - 1.5, r: 3.2, to: inLand('gloom', GLOOM_GATE.x + GLOOM_IN[0] * 9, GLOOM_GATE.z + GLOOM_IN[1] * 9), ry: Math.atan2(GLOOM_IN[0], GLOOM_IN[1]) },
  { zone: 'gloom', x: inLand('gloom', GLOOM_GATE.x - GLOOM_IN[0] * 1.5, GLOOM_GATE.z - GLOOM_IN[1] * 1.5)[0], z: GLOOM_GATE.z - GLOOM_IN[1] * 1.5, r: 3.2, to: inLand('tangle', TANGLE_SOUTH.x - 0.3, TANGLE_SOUTH.z - 10), ry: NORTH },
  // The doorway at the foot of the Pale Watch's hill leads down into the vaults that sank under it.
  { zone: 'gloom', x: inLand('gloom', WATCH_DOOR.x, WATCH_DOOR.z)[0], z: WATCH_DOOR.z, r: 2.2, to: SUNKEN.entry, ry: NORTH },
  { zone: 'sunken', x: SUNKEN.exit[0], z: SUNKEN.exit[1], r: 1.8, to: inLand('gloom', WATCH_DOOR.x + DOOR_OUT[0] * 6, WATCH_DOOR.z + DOOR_OUT[1] * 6), ry: Math.atan2(DOOR_OUT[0], DOOR_OUT[1]) },
  // The gate of leaning trunks into the Howling Wilds stands in the Tangle's south-east (it stood on the island
  // until the mainland was built).
  { zone: 'tangle', x: inLand('tangle', WILDS_GATE.x, WILDS_GATE.z)[0], z: WILDS_GATE.z, r: 2.4, to: WILDS.entry, ry: NORTH },
  { zone: 'wilds', x: WILDS.exit[0], z: WILDS.exit[1], r: 1.8, to: inLand('tangle', WILDS_GATE.x - 5, WILDS_GATE.z), ry: WEST },
  // The Sheaflands, the Drovers' Road and Stagwall: the fields' east gate leads onto the road, and the road's
  // east gate to the city land's west gate. The first stays shut until Wheelbrook's own story is done.
  { zone: 'fields', x: inLand('fields', FIELD_GATE.x + 1.5, FIELD_GATE.z)[0], z: FIELD_GATE.z, r: 3.2, to: inLand('drove', DROVE_WEST.x + 9, DROVE_WEST.z), ry: EAST, after: 'sheaf-supper', shut: SHEAF_GATE_SHUT },
  { zone: 'drove', x: inLand('drove', DROVE_WEST.x - 1.5, DROVE_WEST.z)[0], z: DROVE_WEST.z, r: 3.2, to: inLand('fields', FIELD_GATE.x - 9, FIELD_GATE.z), ry: WEST },
  { zone: 'drove', x: inLand('drove', DROVE_EAST.x + 1.5, DROVE_EAST.z)[0], z: DROVE_EAST.z, r: 3.2, to: inLand('stagwall', STAG_GATE.x + 9, STAG_GATE.z), ry: EAST },
  { zone: 'stagwall', x: inLand('stagwall', STAG_GATE.x - 1.5, STAG_GATE.z)[0], z: STAG_GATE.z, r: 3.2, to: inLand('drove', DROVE_EAST.x - 9, DROVE_EAST.z), ry: WEST },
  // The gate north of the Drovers' Stones, and the way up to the Lantern Spire behind it.
  { zone: 'drove', x: inLand('drove', SPIRE_DOOR.x, SPIRE_DOOR.z)[0], z: SPIRE_DOOR.z, r: 3.2, to: inLand('spire', SPIRE_ARRIVAL.x, SPIRE_ARRIVAL.z), ry: NORTH },
  { zone: 'spire', x: inLand('spire', SPIRE_GATE.x, SPIRE_GATE.z)[0], z: SPIRE_GATE.z, r: 3.2, to: inLand('drove', SPIRE_DOOR.x, SPIRE_DOOR.z + 9), ry: SOUTH },
  // The hatch at the foot of the old granary, and the steps back up.
  { zone: 'fields', x: inLand('fields', GRANARY_DOOR.x, GRANARY_DOOR.z)[0], z: GRANARY_DOOR.z, r: 2.2, to: GRANARY.entry, ry: NORTH },
  { zone: 'granary', x: GRANARY.exit[0], z: GRANARY.exit[1], r: 1.8, to: inLand('fields', GRANARY_DOOR.x + 4, GRANARY_DOOR.z + 4), ry: Math.PI / 4 },
  // The mouth of the Brightseam Mine in the Whitestair's crag, and the way back out into the snow.
  { zone: 'frost', x: inLand('frost', MINE_MOUTH.x, MINE_MOUTH.z)[0], z: MINE_MOUTH.z, r: 2.2, to: MINE.entry, ry: NORTH },
  { zone: 'mine', x: MINE.exit[0], z: MINE.exit[1], r: 1.8, to: inLand('frost', MINE_MOUTH.x, MINE_MOUTH.z + 6), ry: SOUTH },
  { zone: 'road', x: inLand('road', 116.5, 30)[0], z: 30, r: 2.6, to: BARROW.entry, ry: NORTH },
  { zone: 'barrow', x: BARROW.exit[0], z: BARROW.exit[1], r: 2.2, to: inLand('road', 112, 30), ry: Math.PI * 1.5 },
];

/** Where someone who was beaten in an area wakes: at the stone ring in the glade, elsewhere where they came in. */
export function wakeSpot(zone: ZoneId): [number, number] {
  if (zone === 'glade') return [0, 9];
  // In the Sheaflands that is the well on Wheelbrook's square, as the stone ring is in the glade.
  if (zone === 'fields') return inLand('fields', FIELD_WELL.x + 2.6, FIELD_WELL.z + 3);
  // In the Whitestair, on Coldkettle's square.
  if (zone === 'frost') return inLand('frost', -1.5, 3.5);
  return LANDS[zone].warren?.entry ?? DOORS.find((door) => zoneAt(door.to[0]) === zone)?.to ?? [0, 9];
}

/** The door to walk through first to get from one area to another, however many areas lie between. */
export function doorToward(from: ZoneId, to: ZoneId): Door | undefined {
  const first = new Map<ZoneId, Door>();
  const queue: ZoneId[] = [from];
  const seen = new Set<ZoneId>([from]);
  while (queue.length) {
    const here = queue.shift() as ZoneId;
    for (const door of DOORS.filter((one) => one.zone === here)) {
      const next = zoneAt(door.to[0]);
      if (seen.has(next)) continue;
      seen.add(next);
      first.set(next, first.get(here) ?? door);
      if (next === to) return first.get(next);
      queue.push(next);
    }
  }
  return undefined;
}

/** A building of an open land. */
export interface Place {
  x: number;
  z: number;
  r: number;
  h: number;
  /** What the sign over it says. */
  label?: string;
  roof: string;
  /** In Amberford: a timber house, the Town Hall, or the inn with its own front. Without it, a round bud hall. `own`: the land's own things build it (Vinegloom's plank houses, the Pale Watch). */
  style?: 'house' | 'townhall' | 'tavern' | Stead | Court | Hewn | 'own';
  /** The way its front looks (0 is south, a quarter turn is east). Without it, towards the nearest way. */
  face?: number;
  /** How far from its middle people keep who would otherwise stand in it. */
  room?: number;
  /** Creatures hold it: it is no place where people live, and what attacks on sight may make its home right beside it. */
  lair?: boolean;
}

type PropKind = 'cart' | 'stall' | 'forge' | 'well' | 'tent' | 'fire' | 'dock' | 'shrine' | 'crates' | 'fence' | 'trapdoor' | 'gate' | 'citygate' | 'haystack' | 'stones' | 'mill' | 'graveyard' | Workshop | SteadProp | CastleProp;

interface OpenPlan {
  zone: ZoneId;
  ways: [number, number, number, number][];
  /** A paved square around a spot. */
  squares: { x: number; z: number; r: number }[];
  places: Place[];
  waters: { x: number; z: number; r: number }[];
  /** A stall says what it `sells`, and that lies on it. */
  props: { kind: PropKind; x: number; z: number; turn?: number; sells?: Wares; /** It came after the land's trees were sown and takes no part in the sowing: a tree in its spot only loses its size. */ late?: boolean }[];
  /** Where no tree stands, beyond ways, buildings and water. */
  clearings: { x: number; z: number; r: number }[];
  saplings: number;
  giants: number;
  seed: number;
  /**
   * What was laid into the land after its trees were sown: these ways (they are among `ways` too) and clearings
   * take no part in the sowing, which also goes by the ground as it was then (`sown`). A tree that would stand
   * in one of them keeps its place in the list and only loses its size, so no other tree moves.
   */
  late?: { ways: [number, number, number, number][]; clearings: { x: number; z: number; r: number }[]; sown?: (x: number, z: number) => number };
}

/** The Willow Road: a winding way south through meadows, with a creek, a farm, a robbers' camp and the barrow. */
const ROAD: OpenPlan = {
  zone: 'road',
  ways: [
    [0, -146, -18, -92], [-18, -92, 14, -40], [14, -40, -10, 22], [-10, 22, 10, 84], [10, 84, 0, 146],
    [14, -40, 84, -14], [-10, 22, 52, 40], [10, 84, 42, 96], [-10, 22, -52, 98], [52, 40, 118, 30],
  ],
  squares: [],
  places: [
    { x: 46, z: 104, r: 5.5, h: 3.2, label: 'Hollowheel Farm', roof: '#a8643c' },
    { x: 92, z: -12, r: 3.6, h: 2.6, label: 'Wayside Shrine', roof: '#5a8a9a' },
  ],
  waters: [{ x: 62, z: 48, r: 11 }, { x: 78, z: 60, r: 8 }, { x: 48, z: 62, r: 6 }],
  props: [
    // In the north the plain gate to the glade; in the south the gate of Amberford (src/citygate.ts).
    { kind: 'gate', x: 0, z: -143 }, { kind: 'citygate', x: CITY_GATE.x, z: CITY_GATE.z },
    { kind: 'cart', x: -27, z: -72, turn: 0.7 }, { kind: 'crates', x: -31, z: -68 },
    { kind: 'tent', x: -92, z: -44, turn: 0.4 }, { kind: 'tent', x: -100, z: -36, turn: 1.9 }, { kind: 'fire', x: -95, z: -39 }, { kind: 'crates', x: -88, z: -34 },
    { kind: 'tent', x: -54, z: 102, turn: 2.6 }, { kind: 'fire', x: -50, z: 98 },
    { kind: 'haystack', x: 54, z: 96 }, { kind: 'haystack', x: 58, z: 100 }, { kind: 'fence', x: 38, z: 112, turn: 0 }, { kind: 'fence', x: 54, z: 112, turn: 0 }, { kind: 'well', x: 38, z: 98 },
    { kind: 'dock', x: 55, z: 39, turn: 0.5 }, { kind: 'shrine', x: 86, z: -6 },
    // The Unlit Shrine: the first house of the Keepers of the Small Lights, in the woods in the south-west.
    { kind: 'shrine', x: -104, z: 78, turn: 2.2 },
    // Where three callings meet their trials: the old stone circle, the Watch's muster field (its straw men are quest things), the drowned mill.
    { kind: 'stones', x: -112, z: 8 }, { kind: 'mill', x: 104, z: 70, turn: 0.6 },
    // The Wayside Graves, half way down the road: where the beaten rise as spirits (src/graveyard.ts).
    { kind: 'graveyard', x: 9, z: 12, turn: -1.94, late: true },
  ],
  clearings: [{ x: -95, z: -40, r: 16 }, { x: 46, z: 104, r: 18 }, { x: -52, z: 100, r: 10 }, { x: 70, z: -62, r: 20 }, { x: -72, z: 50, r: 20 }, { x: 121, z: 30, r: 14 }, { x: -112, z: 8, r: 13 }, { x: 53, z: -6, r: 11 }, { x: 102, z: 68, r: 10 }, { x: BEYOND_GATE.x, z: BEYOND_GATE.z, r: BEYOND_GATE.r + 14 }, { x: CITY_GATE.x, z: CITY_GATE.z - 20, r: 17 }],
  saplings: 260,
  giants: 14,
  seed: 4201,
};

/** A timber house of Amberford. */
const house = (x: number, z: number, r: number, h: number, roof: string, label?: string, face?: number): Place => ({ x, z, r, h, roof, label, face, style: 'house', room: r * 1.4 + 1.2 });

/**
 * Amberford: a town on a lake. Its shape (water, islands, bridges, ways) is in townplan.ts and it is raised by
 * town.ts; here stand its houses and the small things that dress it. The inn stays where its own front and porch
 * were built for.
 */
const TOWN: OpenPlan = {
  zone: 'town',
  // For the map and for whoever asks where the ways are, the bridges are ways too.
  ways: [...TOWN_WAYS, ...DECKS.map((deck): [number, number, number, number] => [deck.ax, deck.az, deck.bx, deck.bz])],
  squares: TOWN_SQUARES,
  places: [
    { x: 0, z: 24, r: 7.5, h: 5.2, label: 'Town Hall', roof: '#8a3c3c', style: 'townhall', face: NORTH, room: 13 },
    { x: 26, z: -24, r: 6.8, h: 4.2, label: 'The Golden Kettle', roof: '#c08a3c', style: 'tavern', room: 13 },
    // Each looks onto its street: south on the north side, north on the south side, and the two at the street's ends along it.
    house(-70.2, -24.3, 5.6, 3.4, '#5a5a62', 'Smithy', SOUTH - 0.16), house(-93.1, -28.6, 5.2, 3.4, '#6a6f7a', 'Armourer', SOUTH - 0.16), house(-81.8, -27, 5.0, 3.4, '#7a5a4a', 'Weaponsmith', SOUTH - 0.16),
    house(75, -10, 5.4, 3.4, '#c9a25a', 'Bakery', SOUTH - 0.05), house(98.1, -8.9, 5.2, 3.6, '#6a4a9a', 'Alchemist', SOUTH - 0.06), house(86.6, -9.7, 5.0, 3.2, '#4a8a5a', 'Herb Garden', SOUTH - 0.06),
    house(-81.7, 34.2, 5.2, 3.2, '#8a6240', 'Tannery', NORTH - 0.03), house(-102.3, 30.1, 5.2, 3.2, '#6a6258', "Miners' Lodge", NORTH - 0.06),
    house(75, 39.2, 5.4, 3.4, '#3c7a8a', 'General Store', NORTH - 0.05), house(95.3, 41.3, 5.6, 4.0, '#2f9a94', 'Hall of Callings', NORTH - 0.06),
    house(-33.3, -92.3, 4.6, 3.0, '#a8643c', undefined, SOUTH), house(23.7, -92.4, 4.6, 3.0, '#8a6a4a', undefined, SOUTH + 0.11), house(-44.6, -80.4, 4.4, 3.0, '#9a5a44', undefined, EAST - 0.07), house(43.2, -82.3, 4.4, 3.0, '#7a6a52', undefined, WEST + 0.09),
    // Shared infill around the island, workshop yard, market, gate and docks.
    house(-27.3, -12.8, 4, 3.4, '#805535', 'Scriptorium', SOUTH), house(-17.8, 20, 4, 4, '#958165', undefined, NORTH),
    house(-70.1, -38.9, 4, 3, '#554448', 'Coal Shed', EAST - 0.17), house(-81.4, -40.7, 4, 4, '#795a46', undefined, SOUTH - 0.17),
    house(-99.4, -2.3, 4, 3, '#755047', 'Wheelwright', EAST - 0.12), house(-108.1, -31.2, 4, 4, '#775849', undefined, SOUTH - 0.16),
    house(73.8, -24.5, 4, 3, '#b06145', 'Tea House', WEST - 0.03), house(87, -23.8, 4, 4, '#784a42', undefined, SOUTH - 0.04),
    house(100.2, -23, 4, 3, '#538682', undefined, SOUTH - 0.04), house(99.6, 17.1, 4, 3, '#90654a', 'Covered Exchange', EAST - 0.07),
    house(114.3, -8.6, 4, 3, '#754752', undefined, SOUTH - 0.06),
    // (The two houses that flanked the way just inside the gate, one of them the stable, are gone: Antonia,
    // 2026-12-29, "Amberford starts with too many buildings". The gate now opens onto the green.)
    house(14.7, -72.1, 4, 4, '#665044', undefined, NORTH + 0.11),
    house(2.1, 75.8, 4, 3, '#814738', 'Smokehouse', EAST + 0.14), house(2.6, 85.2, 4, 3, '#487462', 'Net Loft', EAST + 0.14),
    house(26.7, 72.4, 4.4, 2.8, '#4a7a8a', 'Fishers’ Hut', WEST + 0.11),
  ],
  waters: [],
  props: [
    // The same gatehouse as on the road, its banners and lanterns turned into the town.
    { kind: 'citygate', x: TOWN_GATE.x, z: TOWN_GATE.z, turn: Math.PI }, { kind: 'trapdoor', x: 36, z: -11.5 },
    // Amberford's garden of standing stones on the north-west bank: its graveyard.
    { kind: 'graveyard', x: -66, z: -56, turn: 0.79, late: true },
    { kind: 'forge', x: -58.5, z: -14.5, turn: 0.44 }, { kind: 'cart', x: -88.5, z: -1.5, turn: 0.59 }, { kind: 'crates', x: -84, z: 3.5 },
    { kind: 'stall', x: -10, z: -20, turn: 0.5, sells: 'fruit' }, { kind: 'stall', x: 10, z: -18, turn: -0.5, sells: 'herbs' },
    { kind: 'stall', x: 81.5, z: 12.5, turn: 0.33, sells: 'bread' }, { kind: 'stall', x: 91, z: 12.5, turn: -0.47, sells: 'cloth' }, { kind: 'stall', x: 81.5, z: 20, turn: 2.63, sells: 'pots' }, { kind: 'stall', x: 90.5, z: 21.5, turn: -2.77, sells: 'greens' },
    { kind: 'crates', x: 81.5, z: 32.5 }, { kind: 'crates', x: 33.5, z: 78.5 }, { kind: 'haystack', x: 51.5, z: -81 }, { kind: 'fire', x: 69, z: -3 },
    { kind: 'fence', x: 88.5, z: -19, turn: -0.06 }, { kind: 'fence', x: 92, z: -12.5, turn: -0.06 }, { kind: 'shrine', x: -18, z: -75.5 },
    // Beside the teachers of the later trades (src/workshop.ts); each is turned so that its working side looks at its teacher.
    { kind: 'loom', x: 92.5, z: -20, turn: -0.79 }, { kind: 'gembench', x: -93, z: 23.5, turn: 3.14 }, { kind: 'runestone', x: -22, z: 1.5, turn: 3.14 },
    { kind: 'tinkerbench', x: -83, z: -1, turn: 3.14 }, { kind: 'lectern', x: -21.4, z: -7.1, turn: -1 }, { kind: 'cot', x: -13.2, z: -95.8, turn: 0.46 },
    { kind: 'finds', x: -22.8, z: 12.8, turn: 1.99 },
    // The two older making trades that had no workplace of their own: the alchemist's bench by Zerah, the tanner's rack by Bodo.
    { kind: 'still', x: 94, z: -0.6, turn: 1.16 }, { kind: 'rack', x: -75.9, z: 26.7, turn: -2 },
  ],
  clearings: [],
  saplings: 0,
  giants: 0,
  seed: 5303,
};

// Amberford's lawns rise and fall; under every house and every small thing the ground stays level.
LEVEL.push(...TOWN.places.map((place) => ({ x: place.x, z: place.z, r: (place.room ?? place.r * 1.5) + 2 })), ...TOWN.props.map((item) => ({ x: item.x, z: item.z, r: 3.5 })));

/**
 * Pirate Cove: a pirate town round a bay on a hot island (its shape is in isleplan.ts, it is raised by isle.ts). The
 * plan here is what the map, the creatures and the quest marks ask about: its sandy paths, its houses, the lagoon,
 * and the small things: the Redtide crew's tents in Deadman's Hollow, crates on the quay, the cook's fire.
 */
const ISLE: OpenPlan = {
  zone: 'isle',
  ways: [...TRAILS, [PIER.x, PIER.from, PIER.x, PIER.to]],
  squares: [{ x: 0, z: -72, r: 8 }],
  // The named houses, and the homes between them, which carry no sign.
  places: [...SHACKS, ...HOMES].map((one) => ({ x: one.x, z: one.z, r: Math.max(one.wide, one.deep) / 2, h: one.high, label: 'label' in one ? (one.label as string) : undefined, roof: one.roof })),
  waters: [{ x: LAGOON.x, z: LAGOON.z, r: LAGOON.r }],
  props: [
    { kind: 'tent', x: -53, z: 71, turn: 0.5 }, { kind: 'tent', x: -43, z: 83, turn: 2.2 }, { kind: 'tent', x: -56, z: 82, turn: 1.2 }, { kind: 'fire', x: -48, z: 77 }, { kind: 'crates', x: -41, z: 73 },
    { kind: 'crates', x: -7, z: -73 }, { kind: 'crates', x: 9, z: -75 }, { kind: 'fire', x: 29, z: -52 }, { kind: 'well', x: -11, z: -55 }, { kind: 'stall', x: -30, z: -55, turn: 0.4, sells: 'fruit' },
    // The Sailors' Rest above the town: driftwood markers round an old anchor.
    { kind: 'graveyard', x: -27, z: -30, turn: 0.67, late: true },
  ],
  clearings: [],
  saplings: 0,
  giants: 0,
  seed: 4471,
};

/**
 * The Sheaflands (their shape is in fieldplan.ts; stead.ts builds their stone houses, fields.ts their corn): the
 * village of Wheelbrook, the mill, Furrow Farm, the watch post, the Magpies' camp and the old granary.
 */
const FIELDLAND: OpenPlan = {
  zone: 'fields',
  ways: FIELD_WAYS,
  squares: FIELD_SQUARES,
  places: FIELD_PLACES,
  waters: FIELD_WATERS,
  props: FIELD_PROPS as OpenPlan['props'],
  clearings: FIELD_CLEARINGS,
  saplings: 130,
  giants: 0,
  seed: 6113,
};

/** Stagwall, the humans' city (its shape is in stagwallplan.ts; castle.ts builds its wall, keep, palace and town houses). */
const STAGWALL: OpenPlan = {
  zone: 'stagwall',
  ways: STAG_WAYS,
  squares: STAG_SQUARES,
  places: STAG_PLACES,
  waters: [],
  props: STAG_PROPS as OpenPlan['props'],
  clearings: STAG_CLEARINGS,
  saplings: 150,
  giants: 0,
  seed: 7331,
};

/** The Drovers' Road between the Sheaflands and Stagwall (its shape is in droveplan.ts; its houses are the farm country's). */
const DROVE: OpenPlan = {
  zone: 'drove',
  ways: DROVE_WAYS,
  squares: DROVE_SQUARES,
  places: DROVE_PLACES,
  waters: DROVE_WATERS,
  props: DROVE_PROPS as OpenPlan['props'],
  clearings: DROVE_CLEARINGS,
  saplings: 230,
  giants: 0,
  seed: 8123,
};

/** The Tangle, the mainland jungle behind Pirate Cove's Landward Gate (its shape is in tangleplan.ts). */
const TANGLE: OpenPlan = {
  zone: 'tangle',
  ways: [...TANGLE_WAYS, ...TANGLE_OLD_ROAD],
  late: { ways: TANGLE_OLD_ROAD, clearings: [{ x: TANGLE_SOUTH.x, z: TANGLE_SOUTH.z, r: 14 }], sown: tangleSown },
  squares: TANGLE_SQUARES,
  places: TANGLE_PLACES,
  waters: TANGLE_WATERS,
  props: TANGLE_PROPS as OpenPlan['props'],
  clearings: TANGLE_CLEARINGS,
  saplings: 330,
  giants: 0,
  seed: 7741,
};

/** The Lantern Spire (its shape is in spireplan.ts, the tower itself in spire.ts): the way in, the keeper's lodge, and the tower in the middle. */
const SPIRELAND: OpenPlan = {
  zone: 'spire',
  ways: SPIRE_WAYS,
  squares: [],
  places: SPIRE_PLACES,
  waters: [],
  props: SPIRE_PROPS as OpenPlan['props'],
  clearings: SPIRE_CLEARINGS,
  saplings: 170,
  giants: 0,
  seed: 9157,
};

/** The Whitestair, the snowed-in valley of dwarves and gnomes (its shape is in frostplan.ts; its village is hewn into rock, src/delve.ts). */
const FROSTLAND: OpenPlan = {
  zone: 'frost',
  ways: FROST_WAYS,
  squares: FROST_SQUARES,
  places: FROST_PLACES,
  waters: FROST_WATERS,
  props: FROST_PROPS as OpenPlan['props'],
  clearings: FROST_CLEARINGS,
  saplings: 210,
  giants: 0,
  seed: 4409,
};

/** Vinegloom, the dim land south of the Tangle (its shape is in gloomplan.ts). */
const GLOOMLAND: OpenPlan = {
  zone: 'gloom',
  ways: GLOOM_WAYS,
  squares: GLOOM_SQUARES,
  places: GLOOM_PLACES,
  waters: GLOOM_WATERS,
  props: GLOOM_PROPS as OpenPlan['props'],
  clearings: GLOOM_CLEARINGS,
  saplings: 250,
  giants: 0,
  seed: 5501,
};

const OPEN: OpenPlan[] = [ROAD, TOWN, ISLE, FIELDLAND, STAGWALL, DROVE, TANGLE, SPIRELAND, FROSTLAND, GLOOMLAND];
/** How each land buries its dead: the look of its graveyard (src/graveyard.ts). */
const GRAVES: Partial<Record<ZoneId, Graves>> = { road: 'elven', town: 'elven', isle: 'shore', fields: 'farm', stagwall: 'farm', drove: 'farm', tangle: 'shore', frost: 'farm', gloom: 'farm' };
// Nothing grows in the island's graveyard.
for (const item of ISLE.props) {
  if (item.kind !== 'graveyard') continue;
  const spots: [number, number][] = [];
  for (let x = -GRAVE_REACH; x <= GRAVE_REACH; x += 1.7) for (let z = -GRAVE_REACH; z <= GRAVE_REACH; z += 1.7) if (Math.hypot(x, z) <= GRAVE_REACH + 0.6) spots.push([item.x + x, item.z + z]);
  keepClear(spots);
}
/**
 * A land's graveyard: where a spirit rises in it, before the monument on the yard's open side, and the way it
 * looks then. None for a land without one (every inside, the sea).
 */
export function graveyardOf(zone: ZoneId): { at: [number, number]; ry: number } | null {
  const yard = zone === 'glade' ? GLADE_GRAVES : OPEN.find((plan) => plan.zone === zone)?.props.find((item) => item.kind === 'graveyard');
  if (!yard) return null;
  const turn = yard.turn ?? 0;
  return { at: inLand(zone, yard.x + Math.sin(turn) * GRAVE_STAND, yard.z + Math.cos(turn) * GRAVE_STAND), ry: turn };
}
/**
 * The graveyard nearest to a land by its doors: its own, or the one of the land outside. No ship is taken: a
 * spirit never has to cross the sea.
 */
export function nearestGraves(from: ZoneId): { zone: ZoneId; at: [number, number]; ry: number } | null {
  const queue: ZoneId[] = [from];
  const seen = new Set<ZoneId>([from]);
  while (queue.length) {
    const here = queue.shift() as ZoneId;
    const yard = graveyardOf(here);
    if (yard) return { zone: here, ...yard };
    for (const door of DOORS) {
      const next = zoneAt(door.to[0]);
      if (door.zone !== here || door.ship || seen.has(next)) continue;
      seen.add(next);
      queue.push(next);
    }
  }
  return null;
}
export const openPlan = (zone: ZoneId): OpenPlan | undefined => OPEN.find((plan) => plan.zone === zone);
/** The ways, buildings and water of an open land in world coordinates, for its map. */
export function landChart(zone: ZoneId): { ways: [number, number, number, number][]; places: Place[]; waters: { x: number; z: number; r: number }[]; squares: { x: number; z: number; r: number }[] } | null {
  const plan = openPlan(zone);
  if (!plan) return null;
  const cx = zoneDisc(zone).x;
  return {
    ways: plan.ways.map(([ax, az, bx, bz]) => [ax + cx, az, bx + cx, bz]),
    places: plan.places.map((place) => ({ ...place, x: place.x + cx })),
    waters: plan.waters.map((water) => ({ ...water, x: water.x + cx })),
    squares: plan.squares.map((square) => ({ ...square, x: square.x + cx })),
  };
}

/**
 * A short mark of an open land's plan: its ways and where its buildings stand. A painted map carries the mark of
 * the plan it was painted from, and is only shown while the land still has that plan.
 */
export function planMark(zone: ZoneId): string {
  const chart = landChart(zone);
  if (!chart) return '';
  const cx = zoneDisc(zone).x;
  const text = JSON.stringify([chart.ways.map((way) => way.map((n, at) => Math.round((at % 2 ? n : n - cx) * 10))), chart.places.map((place) => [Math.round(place.x - cx), Math.round(place.z), place.r, place.face ?? ''])]);
  let mark = 5381;
  for (let i = 0; i < text.length; i++) mark = ((mark * 33) ^ text.charCodeAt(i)) >>> 0;
  return mark.toString(36);
}

function seeded(seed: number): () => number {
  let state = seed;
  return () => ((state = (state * 16807) % 2147483647) % 100000) / 100000;
}

function fromWay(x: number, z: number, [ax, az, bx, bz]: [number, number, number, number]): number {
  const length = (bx - ax) ** 2 + (bz - az) ** 2 || 1;
  const t = Math.min(Math.max(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / length, 0), 1);
  return Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t));
}
const smooth = (from: number, to: number, value: number): number => {
  const t = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};

/** What building a land needs from the world it stands in. */
export interface LandKit {
  stone: THREE.MeshStandardMaterial;
  bark: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  hall: HallLooks;
  obstacles: { x: number; z: number; r: number }[];
  /** `more` are further rings of the same thing: a long wall is in the way wherever the line crosses one of them. */
  occluder(thing: THREE.Object3D, x: number, z: number, r: number, more?: { x: number; z: number; r: number }[]): void;
}

/** Small things that dress a land: carts, stalls, a forge. Each is a handful of plain shapes. */
/** How long a stretch of fence is, rail end to rail end, and how near to its rails a walker gets. */
export const FENCE_LONG = 9.8, FENCE_OFF = 0.38;
/**
 * The fences that stand in the lands built so far, each a line on the ground from one end to the other (world
 * coordinates). Nobody steps over one (Antonia, 2026-12-30: "shouldnt be able to walk through the fence"): a row of
 * rings would do at sixty frames a second, but one long step in a slow frame carries a walker past the middle
 * of a small ring, and the ring then pushes them out on the far side. The walker's own code keeps to the line.
 */
export const FENCES: { ax: number; az: number; bx: number; bz: number }[] = [];
/** The small things of an open land's plan, in the land's own coordinates (for checks). */
export function propsOf(zone: ZoneId): OpenPlan['props'] {
  return openPlan(zone)?.props ?? [];
}

function prop(kind: PropKind, kit: LandKit, sells?: Wares, seed = 1): { group: THREE.Group; blocks: number; walls?: { x: number; z: number; r: number }[]; rail?: number } {
  const group = new THREE.Group();
  const wood = kit.wood;
  const cloth = (colour: string): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ color: colour, roughness: 1, side: THREE.DoubleSide });
  const glow = (colour: string, strength = 2): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ color: '#201008', emissive: colour, emissiveIntensity: strength });
  const box = (w: number, h: number, d: number, material: THREE.Material, x: number, y: number, z: number): THREE.Mesh => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };
  const tube = (top: number, bottom: number, h: number, material: THREE.Material, x: number, y: number, z: number, sides = 8): THREE.Mesh => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, h, sides), material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };
  let blocks = 0;
  // The small things of a farm village (src/stead.ts).
  if ((STEAD_PROPS as readonly string[]).includes(kind)) return steadProp(kind as SteadProp, kit.stone, wood, seed);
  if ((CASTLE_PROPS as readonly string[]).includes(kind)) return castleProp(kind as CastleProp);
  switch (kind) {
    // The workplaces: the smith's forge, and what stands beside the teachers of the later trades (src/workshop.ts).
    case 'forge': case 'loom': case 'gembench': case 'runestone': case 'tinkerbench': case 'lectern': case 'cot': case 'finds': case 'still': case 'rack': {
      const made = workshop(kind, wood, kit.stone);
      group.add(made.group);
      blocks = made.blocks;
      break;
    }
    case 'cart': {
      box(2.6, 0.5, 1.4, wood, 0, 0.75, 0).rotation.z = 0.16;
      for (const [x, z] of [[-0.8, 0.8], [0.9, -0.8], [-0.8, -0.8]]) tube(0.48, 0.48, 0.1, wood, x, 0.5, z, 12).rotation.x = Math.PI / 2;
      // The fourth wheel has come off and lies beside the cart.
      tube(0.48, 0.48, 0.1, wood, 1.7, 0.06, 1.3, 12);
      box(1.6, 0.08, 0.08, wood, 2.0, 0.55, 0).rotation.z = -0.3;
      blocks = 1.6;
      break;
    }
    case 'stall': {
      box(2.2, 0.9, 1.0, wood, 0, 0.45, 0);
      // The awning is high on the buyer's side, and each post ends under it.
      for (const x of [-1.05, 1.05]) for (const [z, tall] of [[-0.45, 2.45], [0.45, 2.23]]) tube(0.05, 0.05, tall, wood, x, tall / 2, z, 5);
      const roof = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), cloth(['#a8483c', '#3c7a8a', '#c9a25a', '#6a4a9a'][Math.abs(Math.round(group.id)) % 4]));
      roof.rotation.x = -Math.PI / 2 + 0.25;
      roof.position.y = 2.35;
      group.add(roof);
      if (sells) group.add(wares(sells, seed));
      blocks = 1.3;
      break;
    }
    case 'well': {
      tube(1.3, 1.4, 0.8, kit.stone, 0, 0.4, 0, 10);
      tube(1.05, 1.05, 0.05, new THREE.MeshStandardMaterial({ color: '#2a5a6a', roughness: 0.2, metalness: 0.3 }), 0, 0.72, 0, 10);
      for (const x of [-1.15, 1.15]) tube(0.07, 0.07, 2.4, wood, x, 1.6, 0, 5);
      box(2.7, 0.14, 0.9, wood, 0, 2.85, 0);
      blocks = 1.6;
      break;
    }
    case 'tent': {
      const canvas = new THREE.Mesh(new THREE.ConeGeometry(2.1, 2.6, 5, 1, true), cloth('#8a7a5c'));
      canvas.position.y = 1.3;
      group.add(canvas);
      blocks = 2;
      break;
    }
    case 'fire': {
      for (let i = 0; i < 6; i++) tube(0.16, 0.2, 0.18, kit.stone, Math.sin(i * 1.05) * 0.55, 0.09, Math.cos(i * 1.05) * 0.55, 5);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.7, 6), glow('#ff9a3a', 3));
      flame.position.y = 0.45;
      flame.name = 'flame';
      group.add(flame);
      for (const turn of [0.4, 1.9]) box(0.9, 0.12, 0.12, wood, 0, 0.1, 0).rotation.y = turn;
      blocks = 0.7;
      break;
    }
    case 'dock': {
      box(2.6, 0.14, 9, wood, 0, 0.22, 4.5);
      for (const z of [1.5, 4.5, 8]) for (const x of [-1.2, 1.2]) tube(0.1, 0.1, 1.2, wood, x, 0, z, 5);
      break;
    }
    case 'shrine': {
      tube(0.5, 0.7, 1.9, kit.stone, 0, 0.95, 0, 5);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), glow('#8ff5e4', 1.8));
      gem.position.y = 2.3;
      group.add(gem);
      blocks = 0.9;
      break;
    }
    case 'crates': {
      box(0.9, 0.8, 0.9, wood, 0, 0.4, 0);
      box(0.7, 0.6, 0.7, wood, 0.95, 0.3, 0.2).rotation.y = 0.5;
      box(0.6, 0.55, 0.6, wood, 0.2, 1.08, 0.05).rotation.y = 0.3;
      blocks = 1.1;
      break;
    }
    case 'fence': {
      for (let i = -3; i <= 3; i++) tube(0.07, 0.07, 1.1, wood, i * 1.6, 0.55, 0, 5);
      for (const y of [0.45, 0.85]) box(FENCE_LONG, 0.08, 0.06, wood, 0, y, 0);
      // Nobody walks through it: its line goes into `FENCES`, and its two end posts stand in the way as rings.
      return { group, blocks: 0, rail: FENCE_LONG / 2, walls: [-1, 1].map((end) => ({ x: (end * FENCE_LONG) / 2, z: 0, r: FENCE_OFF })) };
    }
    case 'trapdoor': {
      // The way down into a cellar is a stairwell with a door at its foot, raised with the town (`STAIRWELLS` in
      // src/townplan.ts, `stairwell` in src/townparts.ts). This only keeps the spot level and clear of trees.
      break;
    }
    case 'citygate': {
      const made = cityGate(kit.stone);
      return { group: made.group, blocks: 0, walls: made.walls };
    }
    case 'gate': {
      for (const x of [-3.2, 3.2]) tube(0.32, 0.4, 4.6, wood, x, 2.3, 0, 7);
      box(7.4, 0.36, 0.5, wood, 0, 4.5, 0);
      for (const x of [-3.2, 3.2]) {
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), glow('#ffc667', 2));
        lamp.position.set(x * 0.8, 4.0, 0);
        group.add(lamp);
      }
      break;
    }
    case 'mill': {
      // What the creek left of a mill: three broken walls, a wheel that leans in the mud.
      const wall = new THREE.MeshStandardMaterial({ color: '#8a8478', roughness: 1, flatShading: true });
      const beam = new THREE.MeshStandardMaterial({ color: '#4a3a2c', roughness: 1, flatShading: true });
      for (const [w, h, d, x, y, z] of [[5, 2.6, 0.5, 0, 1.3, -2.2], [0.5, 1.9, 4.4, -2.5, 0.95, 0], [0.5, 3.1, 2.4, 2.5, 1.55, -1], [2.2, 1.2, 0.5, 1.4, 0.6, 2.2]] as const) {
        const part = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wall);
        part.position.set(x, y, z);
        group.add(part);
      }
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.16, 5, 14), beam);
      wheel.position.set(3.4, 1.3, 1.4);
      wheel.rotation.set(0.25, Math.PI / 2 - 0.3, 0);
      group.add(wheel);
      for (let i = 0; i < 4; i++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.3, 0.12), beam);
        spoke.position.copy(wheel.position);
        spoke.rotation.set(0.25 + (i * Math.PI) / 4, Math.PI / 2 - 0.3, 0);
        group.add(spoke);
      }
      blocks = 3.4;
      break;
    }
    case 'haystack':
      return hayrick(seed);
  }
  return { group, blocks };
}

/** Local Willow Road coordinates. Leave the north and south gates on level ground. */
export function roadHeight(x: number, z: number): number {
  const hills = uplands(x, z, 160) * smooth(9, 33, Math.abs(x));
  // The rock in the east stands as it is; the meadow's swells die away where it rises.
  const rock = ridge(z - 30, x - 116.5);
  // Behind the city gate the ground lies level and bare: the archway opens onto haze, not onto a hillside.
  const open = smooth(BEYOND_GATE.r, BEYOND_GATE.r + 12, Math.hypot(x - BEYOND_GATE.x, z - BEYOND_GATE.z));
  let land = (Math.max(hills, rock) + roll(x, z) * (1 - smooth(0, 2, rock))) * open;
  // Each pool lies in a bowl of its own.
  for (const pool of ROAD.waters) land -= poolDepth(pool.r) * (1 - smooth(pool.r * 0.35, pool.r, Math.hypot(x - pool.x, z - pool.z)));
  // At the land's edge the ground is pulled up too steeply to climb. The gates stand well inside it.
  return land + rim(x, z, zoneDisc('road').r, [BEYOND_GATE]);
}

/**
 * The meadows by the road roll: long swells as high as a house door, with smaller ones on them, and the ways run
 * over them. They ease out to level ground wherever something stands on it: the buildings, the camps and the other
 * small things, the two gates, and the banks of the pools.
 */
function roll(x: number, z: number): number {
  const wave = Math.sin(x * 0.052 + 0.7) * Math.cos(z * 0.047 - 1.1) * 1.9 + Math.sin((x - z) * 0.031 + 2.2) * 1.3 + Math.sin(x * 0.13 + z * 0.11) * Math.cos(z * 0.15 - x * 0.06) * 0.45;
  let room = 999;
  for (const place of ROAD.places) room = Math.min(room, Math.hypot(x - place.x, z - place.z) - place.r - 4);
  for (const item of ROAD.props) room = Math.min(room, Math.hypot(x - item.x, z - item.z) - 8);
  for (const pool of ROAD.waters) room = Math.min(room, Math.hypot(x - pool.x, z - pool.z) - pool.r - 3);
  return wave * smooth(0, 16, room);
}

/** How deep a pool by the road is in its middle: a small one comes up to the hip, the largest is deep enough to swim in. */
const poolDepth = (r: number): number => Math.min(r * 0.17, 1.9);
/** The pools' water lies a little under the meadow round it, so the land itself cuts its edge. */
const POOL_LEVEL = -0.12;

/** The surface of the water over a spot of the Willow Road, in its own coordinates: far below everything where there is no pool. */
export function roadWater(x: number, z: number): number {
  return ROAD.waters.some((pool) => Math.hypot(x - pool.x, z - pool.z) < pool.r) ? POOL_LEVEL : -Infinity;
}

/** How old stone has weathered in a land: moss in the hot wet Tangle, snow on the Whitestair, lichen everywhere else. */
const OLD_STONE: Partial<Record<ZoneId, Weathering>> = { tangle: 'moss', frost: 'snow', gloom: 'lichen' };

/** Lays a plan's small things into its land, each in the walker's way as far as it blocks. */
function dress(plan: OpenPlan, kit: LandKit, group: THREE.Group): void {
  const disc = zoneDisc(plan.zone);
  for (const item of plan.props) {
    const seed = Math.abs(Math.round(item.x * 31 + item.z * 17)) + 7;
    const [cos, sin] = [Math.cos(item.turn ?? 0), Math.sin(item.turn ?? 0)];
    // Pirate Cove's ground is nowhere level: its small things stand on it where they are.
    const base = plan.zone === 'frost' ? frostHeight(item.x, item.z) : plan.zone === 'isle' ? isleHeight(item.x, item.z) : plan.zone === 'fields' ? fieldsHeight(item.x, item.z) : plan.zone === 'stagwall' ? stagwallHeight(item.x, item.z) : plan.zone === 'drove' ? droveHeight(item.x, item.z) : plan.zone === 'spire' ? spireGround(item.x, item.z) : plan.zone === 'tangle' ? tangleHeight(item.x, item.z) : plan.zone === 'gloom' ? gloomHeight(item.x, item.z) : 0;
    // A graveyard is wide: each of its stones stands on the ground it is on.
    const high = plan.zone === 'frost' ? frostHeight : plan.zone === 'isle' ? isleHeight : plan.zone === 'fields' ? fieldsHeight : plan.zone === 'stagwall' ? stagwallHeight : plan.zone === 'drove' ? droveHeight : plan.zone === 'spire' ? spireGround : plan.zone === 'tangle' ? tangleHeight : plan.zone === 'gloom' ? gloomHeight : plan.zone === 'town' ? townHeight : plan.zone === 'road' ? roadHeight : (): number => 0;
    const made: ReturnType<typeof prop> = item.kind === 'graveyard'
      ? { ...graveyard(GRAVES[plan.zone] ?? 'elven', seed, (x, z) => high(item.x + x * cos + z * sin, item.z - x * sin + z * cos) - base, GRAVES[plan.zone] === 'farm' ? kit.stone : undefined), blocks: 0 }
      // An old ring of standing stones is wide too, and weathered as its land is (src/standingstones.ts).
      : item.kind === 'stones'
        ? { ...stoneRing(seed, (x, z) => high(item.x + x * cos + z * sin, item.z - x * sin + z * cos) - base, OLD_STONE[plan.zone] ?? 'lichen', kit.stone), blocks: 0 }
        : prop(item.kind, kit, item.sells, seed);
    made.group.position.set(disc.x + item.x, base, item.z);
    made.group.rotation.y = item.turn ?? 0;
    group.add(made.group);
    if (made.blocks) kit.obstacles.push({ x: disc.x + item.x, z: item.z, r: made.blocks });
    for (const wall of made.walls ?? []) kit.obstacles.push({ x: disc.x + item.x + wall.x * cos + wall.z * sin, z: item.z - wall.x * sin + wall.z * cos, r: wall.r });
    // A fence's rail runs along its own x, half its length to either side.
    if (made.rail) FENCES.push({ ax: disc.x + item.x - made.rail * cos, az: item.z + made.rail * sin, bx: disc.x + item.x + made.rail * cos, bz: item.z - made.rail * sin });
  }
}

/** The Golden Kettle from the street: the timber house with its porch, its sign, and its walls in the walker's way. */
function kettle(looks: TownLooks, place: Place, cx: number, group: THREE.Group, kit: LandKit): void {
  const x = cx + place.x;
  const front = cityStyles.town === 'elf' ? moonHouse(place, looks, 0) : tavernFront();
  if (cityStyles.town === 'elf') {
    const sign = guildSign(looks, place.label!);
    sign.position.set(-2.48,.88,10.9);
    front.add(sign);
  }
  front.position.set(x, 0, place.z);
  group.add(front);
  kit.occluder(front, x, place.z, 8.1);
  for (const s of [-1, 1]) {
    for (let i = -8; i <= 8; i += 2) kit.obstacles.push({ x: x + i, z: place.z + s * 6.8, r: 1.82 });
    for (let i = -6; i <= 6; i += 2) kit.obstacles.push({ x: x + s * 8.2, z: place.z + i, r: 1.82 });
    kit.obstacles.push({ x: x - 5 + s * 2.52, z: -13.1, r: 0.47 });
  }
}

/** What moves in a land while a walker is in it: a fountain running, leaves falling. */
const lively = new Map<ZoneId, (time: number, dt: number, focus: THREE.Vector3) => void>();
/** Once a frame, for the land the walker is in. */
export function tickLand(zone: ZoneId, time: number, dt: number, focus: THREE.Vector3): void {
  lively.get(zone)?.(time, dt, focus);
}

/** Amberford is raised by its own builder; the inn's front and the small things are laid into it here. */
function raiseTown(plan: OpenPlan, kit: LandKit): THREE.Group {
  // The gatehouse is wide: trees and way lamps keep off the whole of its wall and off the ground before its arch.
  const kept = plan.props.flatMap((item) => {
    if (item.kind !== 'citygate') return [item];
    const along = Array.from({ length: 31 }, (_, i) => ({ x: item.x - 75 + i * 5, z: item.z }));
    const before = [3.4, 5.8].flatMap((off) => Array.from({ length: 9 }, (_, i) => ({ x: item.x - 10 + i * 2.5, z: item.z + off })));
    return [item, ...along, ...before];
  });
  const town = buildTown(plan.places.filter((place) => place.style !== 'tavern'), kept, kit, cityStyles[plan.zone]);
  for (const inn of plan.places.filter((place) => place.style === 'tavern')) kettle(town.looks, inn, zoneDisc(plan.zone).x, town.group, kit);
  dress(plan, kit, town.group);
  lively.set(plan.zone, town.tick);
  return town.group;
}

/** How many squares a side the ground of an open land is drawn in. */
const GROUND_CELLS = 220;
/** Half the width of a paved way of an open land: a road, a little wider than the glade's paths. */
const PAVED_HALF = 1.6;
/** Half the width of a street in a city of men. */
const STREET_HALF = 2.3;
/** Half the width of a paved road through the farm country of men. */
const LANE_HALF = 1.8;

/** Builds one open land: ground, ways, water, buildings with their signs, trees, lamps and the small things. */
function buildOpen(plan: OpenPlan, kit: LandKit): THREE.Group {
  const group = new THREE.Group();
  const disc = zoneDisc(plan.zone);
  const height = plan.zone === 'frost' ? frostHeight : plan.zone === 'road' ? roadHeight : plan.zone === 'fields' ? fieldsHeight : plan.zone === 'stagwall' ? stagwallHeight : plan.zone === 'drove' ? droveHeight : plan.zone === 'spire' ? spireGround : plan.zone === 'tangle' ? tangleHeight : plan.zone === 'gloom' ? gloomHeight : () => 0;
  const farmland = plan.zone === 'fields';
  // The road between the farm country and the city: lit like the farm country, by plain posts on one side.
  const droving = plan.zone === 'drove';
  // The land of the Lantern Spire is raised like farm country too; its tower is added at the end.
  const spired = plan.zone === 'spire';
  // The high valley under snow: white ground, rock where it is steep, stone ways swept clear, trees under snow.
  const snowy = plan.zone === 'frost';
  const rural = farmland || droving || spired || snowy;
  // The city of men behind its wall, and what it shares with their farm country: pasture, stone, warm light.
  const walled = plan.zone === 'stagwall';
  const human = rural || walled;
  // The mainland jungle: lush ground, bare earth ways without stones or lamps, the trees of the hot coast.
  const jungly = plan.zone === 'tangle';
  // The land under the Dimming: dark earth, dull grass, bare ways without stones or lamps, half its trees dead.
  const gloomy = plan.zone === 'gloom';
  const ticks: ((time: number, dt: number, focus: THREE.Vector3) => void)[] = [];
  const rand = seeded(plan.seed);
  const nearWay = (x: number, z: number): number => Math.min(...plan.ways.map((way) => fromWay(x, z, way)));
  const nearWater = (x: number, z: number): number => Math.min(...plan.waters.map((water) => Math.hypot(x - water.x, z - water.z) - water.r), 999);
  const nearSquare = (x: number, z: number): number => Math.min(...plan.squares.map((square) => Math.hypot(x - square.x, z - square.z) - square.r), 999);

  // The ground: meadow, trodden earth along the ways, pale stone on the squares, a lighter shore at the water.
  const size = (disc.r + 30) * 2;
  const geometry = new THREE.PlaneGeometry(size, size, GROUND_CELLS, GROUND_CELLS).rotateX(-Math.PI / 2);
  const position = geometry.attributes.position as THREE.BufferAttribute;
  const colours = new Float32Array(position.count * 3);
  const slate = new THREE.Color('#696778');
  // Farm country is sun-bleached pasture, where the woods of the road are deep green.
  const meadow = new THREE.Color(snowy ? '#f1f5fa' : gloomy ? '#56604c' : human ? '#93a352' : jungly ? '#4f8f3f' : '#4f8a55');
  const moss = new THREE.Color(snowy ? '#dbe6f2' : gloomy ? '#3d4a3f' : human ? '#6f8f4a' : jungly ? '#2f6c36' : '#2c6c5a');
  const earth = new THREE.Color(snowy ? '#c2ccd8' : gloomy ? '#5a4c3e' : '#b99a6c');
  const dirt = new THREE.Color('#a08a66');
  const paving = new THREE.Color('#b9b4a6');
  const shore = new THREE.Color(snowy ? '#8c9896' : gloomy ? '#3c4a48' : '#8fc0aa');
  const sand = new THREE.Color('#d8c592');
  const [heather, soot, reed, cut] = ['#8a6a86', '#4a4238', '#6f9a58', '#d9cbd0'].map((colour) => new THREE.Color(colour));
  const [shade, mud, crag, dune] = ['#235030', '#4a5238', '#8f8878', '#dcc79a'].map((colour) => new THREE.Color(colour));
  const [frozen, bare, dulled, thawed] = ['#a9cfe4', '#565861', '#8f8a9c', '#5c5548'].map((colour) => new THREE.Color(colour));
  const [trodden, ashen, bleached, mire, tor, flagged] = ['#5c5044', '#3a3836', '#8a8a72', '#2c3430', '#6e6c6a', '#9a978c'].map((colour) => new THREE.Color(colour));
  const tint = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const elevation = height(x, z);
    position.setY(i, elevation);
    tint.copy(meadow).lerp(moss, (0.5 + 0.5 * Math.sin(x * 0.19 + Math.sin(z * 0.15) * 2)) * 0.7);
    // Inside a city wall the ground between the houses is trodden earth: lawn is left only where nothing stands for
    // a good way round (a garden, the chapel's yard).
    if (walled && beyondWall(x, z) < 0) {
      let near = nearWay(x, z) - 2;
      for (const place of plan.places) near = Math.min(near, Math.hypot(x - place.x, z - place.z) - place.r);
      tint.lerp(dirt, (1 - smooth(7, 19, near)) * (0.86 + 0.1 * Math.sin(x * 0.7 + z * 0.9)));
    }
    tint.lerp(earth, 1 - smooth(1.6, 3.6, nearWay(x, z)));
    tint.lerp(paving, 1 - smooth(-1, 1.5, nearSquare(x, z)));
    tint.lerp(shore, 1 - smooth(0, 3, nearWater(x, z)));
    // Mountains under snow stay white to their tops; elsewhere high ground turns to bare slate.
    if (!snowy) tint.lerp(slate, smooth(human ? 6 : 3, human ? 16 : 12, elevation));
    // The Whitestair: blue ice on the lake, grey rock where the crag and the ridges show through, snow gone dull
    // round the old stamp mill, wet earth where the spring's warmth reaches.
    if (snowy) {
      const lies = frostGround(x, z);
      tint.lerp(frozen, lies.ice * 0.9).lerp(bare, lies.rock * 0.95).lerp(dulled, lies.grey * 0.78).lerp(thawed, lies.thaw * 0.8);
    }
    // Ploughed earth, stubble and the dark soil of the field that went bad.
    if (farmland) fieldTint(x, z, tint);
    // The Drovers' Road: heather on the heath, the black floor of the colliers' wood, reeds at the mere, cut stone in the quarry.
    if (droving) {
      const lies = droveGround(x, z);
      tint.lerp(heather, lies.heath * 0.62).lerp(soot, lies.soot * 0.7).lerp(reed, lies.reed * 0.55).lerp(cut, lies.stone * 0.94);
    }
    // The Tangle: deep shade in the old wood, wet earth at the pools, trodden earth in the camp, pale sand on the
    // flats and the cove's beach, bare rock on the hill.
    if (jungly) {
      const lies = tangleGround(x, z);
      tint.lerp(shade, lies.deep * 0.5).lerp(mud, lies.wet * 0.55).lerp(dirt, lies.bare * 0.8).lerp(dune, lies.sand * 0.96).lerp(crag, lies.rock * 0.85);
    }
    // Vinegloom: trodden earth inside the palisade and in the camps, ash round the burnt farm, bleached grass on
    // the grave field, black mud at the mere, rock on the harpies' knolls, old flagstones on the Watch's hill.
    if (gloomy) {
      const lies = gloomGround(x, z);
      tint.lerp(bleached, lies.pale * 0.6).lerp(trodden, lies.bare * 0.85).lerp(ashen, lies.ash * 0.85).lerp(mire, lies.wet * 0.7).lerp(tor, lies.rock * 0.9).lerp(flagged, lies.flags * 0.8);
    }
    // The tiltyard's sand, raked long the way the riders go.
    if (walled) tint.lerp(sand, 1 - smooth(11, 15, Math.hypot((x - TILTYARD.x) / 1.75, z - TILTYARD.z)));
    colours.set([tint.r, tint.g, tint.b], i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  geometry.computeVertexNormals();
  const grass = snowy ? snowTexture() : grassTexture();
  grass.repeat.set(70, 70);
  const ground = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map: grass, vertexColors: true, roughness: 1 }));
  ground.position.set(disc.x, 0, 0);
  group.add(ground);

  // Water fills the bowls the ground makes for it (`roadHeight`): a walker wades in, and swims where it is deep.
  const waterLook = new THREE.MeshStandardMaterial({ color: gloomy ? '#141c22' : '#2f6f7c', roughness: 0.15, metalness: 0.35, transparent: true, opacity: gloomy ? 0.93 : 0.86 });
  for (const water of plan.waters) {
    const pool = new THREE.Mesh(new THREE.CircleGeometry(water.r, 28).rotateX(-Math.PI / 2), waterLook);
    pool.position.set(disc.x + water.x, POOL_LEVEL, water.z);
    group.add(pool);
  }

  // Buildings, each with the colours of its trade and a sign over the door. In Vinegloom the one farm of stone burned long ago: its walls are black with it.
  const sooty = kit.stone.clone();
  sooty.color.set('#6c6862');
  for (const place of plan.places) {
    // What the land's own things build is not built here.
    if (place.style === 'own') continue;
    const roof = (kit.hall.roof as THREE.MeshStandardMaterial).clone();
    roof.color.set(place.roof);
    const wall = (kit.hall.wall as THREE.MeshStandardMaterial).clone();
    wall.color.set('#e2d6bc');
    // In the Sheaflands a house is built of field stone (src/stead.ts); elsewhere it is a round bud hall.
    const seed = Math.round(place.x * 13 + place.z * 7);
    // In the Whitestair a village house is a front hewn into a mass of rock (src/delve.ts).
    const delved = (HEWN_STYLES as readonly string[]).includes(place.style ?? '') ? hewn(place.style as Hewn, place as HewnPlace, seed) : null;
    const court = delved ?? ((COURT_STYLES as readonly string[]).includes(place.style ?? '') ? castle(place.style as Court, place, seed) : null);
    const stone = court ?? (place.style && place.style !== 'house' && place.style !== 'townhall' && place.style !== 'tavern' ? stead(place.style as Stead, place, gloomy ? sooty : kit.stone, kit.wood, seed) : null);
    const built = stone?.group ?? budHall({ x: 0, z: 0, r: place.r, h: place.h }, 0, { ...kit.hall, roof, wall });
    const x = disc.x + place.x;
    built.position.set(x, height(place.x, place.z), place.z);
    // The door looks towards the nearest way, unless the plan says where it looks.
    let best = 0;
    let nearest = Infinity;
    for (let turn = 0; turn < 6.28; turn += 0.39) {
      const d = nearWay(place.x + Math.sin(turn) * (place.r + 6), place.z + Math.cos(turn) * (place.r + 6));
      if (d < nearest) [nearest, best] = [d, turn];
    }
    if (place.face !== undefined) best = place.face;
    built.rotation.y = best;
    if (stone && 'tick' in stone && stone.tick) ticks.push(stone.tick);
    // A house fades when it stands between the camera and the walker. A stone house does so only then: its ring
    // ends just inside where a walker can stand, so that nobody makes a barn see-through by standing before it
    // (Antonia, 2026-12-29: "why is the roof transparent?").
    // A hewn house fades by the rings laid along its rock, turned as it is turned.
    const veil = (delved?.veil ?? []).map((ring) => ({ x: x + ring.x * Math.cos(best) + ring.z * Math.sin(best), z: place.z - ring.x * Math.sin(best) + ring.z * Math.cos(best), r: ring.r }));
    if (veil.length) kit.occluder(built, veil[0].x, veil[0].z, veil[0].r, veil.slice(1));
    else kit.occluder(built, x, place.z, court?.fades ?? (stone ? Math.max(stone.blocks - 0.3, place.r * 0.9) : place.r * 1.9));
    if (!court || court.blocks) kit.obstacles.push({ x, z: place.z, r: stone?.blocks ?? place.r * 1.3 + 0.4 });
    // A great house stands in the way with its wings and towers too, turned as it is turned.
    for (const wall of court?.walls ?? []) kit.obstacles.push({ x: x + wall.x * Math.cos(best) + wall.z * Math.sin(best), z: place.z - wall.x * Math.sin(best) + wall.z * Math.cos(best), r: wall.r });
    group.add(built);
  }

  dress(plan, kit, group);
  // The Tangle's own things: its two gates, the smugglers' boats, what lies on the flats and at the old stones.
  if (jungly) group.add(tangleThings(disc.x, height, kit));
  // Vinegloom's own things: the palisade and the houses of Staveholt, the grave field, the harpies' rocks, the
  // orcs' camp, what the pirates left, the Pale Watch and the doorway under it, the gate in the north.
  if (gloomy) {
    const things = gloomThings(disc.x, height, kit);
    group.add(things.group);
    FENCES.push(...things.rails);
    ticks.push(things.tick);
  }
  // What stands in the way of a tree without being a house: the stretches of a city's wall.
  const fenced: { x: number; z: number; r: number }[] = [];
  if (human) {
    // A village's square is paved with setts laid in fans, a photographed floor draped over the ground; its edge
    // wanders and loses its stones one by one, as every paving's does. In the city the streets are paved so too,
    // and so are the roads of the farm country (Antonia, 2026-12-30, of the trodden way into Wheelbrook: "make
    // this ground cobblestone"), a little narrower than a street.
    const lie = drawnOn(height, size, GROUND_CELLS);
    const setts = stoneWays(plan.ways, walled ? STREET_HALF : LANE_HALF, size, (x, z) => lie(x, z) + 0.03, plan.squares.map((square): [number, number, number] => [square.x, square.z, square.r + 1.5]), 'village-setts', 3.4);
    // Under snow the stones are cold and grey, not sun-warmed.
    if (snowy) (setts.material as THREE.MeshStandardMaterial).color.set('#aeb8c6');
    setts.position.x = disc.x;
    group.add(setts);
  }
  if (farmland) {
    const corn = cornFields(disc.x, height);
    group.add(corn.group);
    ticks.push(corn.tick);
  } else if (walled) {
    // The city wall: each stretch a thing of its own, so that only the stretch between the camera and the walker fades.
    for (const piece of cityWall()) {
      piece.group.position.x = disc.x;
      group.add(piece.group);
      const rings = piece.walls.map((wall) => ({ x: disc.x + wall.x, z: wall.z, r: wall.r }));
      kit.obstacles.push(...rings);
      fenced.push(...rings);
      if (rings.length) kit.occluder(piece.group, rings[0].x, rings[0].z, rings[0].r + 0.3, rings.slice(1).map((ring) => ({ ...ring, r: ring.r + 0.5 })));
    }
  } else if (!human && !jungly && !gloomy) {
    // An elven land's ways are paved as the glade's are (Antonia, 2026-12-29: the Willow Road's walkway "should look
    // like" the glade's): the same field stones as a picture on the rolling ground, their edge wandering and
    // thinning out.
    const drawn = drawnOn(height, size, GROUND_CELLS);
    const stones = stoneWays(plan.ways, PAVED_HALF, size, (x, z) => drawn(x, z) + 0.03);
    stones.position.x = disc.x;
    group.add(stones);
  }
  // What moves by itself in this land: a mill wheel, the corn in the wind.
  if (spired) {
    const tower = spireTower(disc.x, kit.obstacles);
    tower.group.position.x = disc.x;
    group.add(tower.group);
    ticks.push(tower.tick);
  }
  // From the Drovers' Road the spire is seen on the northern skyline, beyond the hills.
  if (droving) group.add(farSpire(disc.x + SPIRE_DOOR.x, -430));
  // The Whitestair's own things: the lake's ice, boulders, the mine's mouth, the Hanging Ice, the shut gate, and the snow that falls.
  if (snowy) {
    const things = frostThings(disc.x, height, kit);
    group.add(things.group);
    ticks.push(things.tick);
  }
  if (ticks.length) lively.set(plan.zone, (time, dt, focus) => ticks.forEach((tick) => tick(time, dt, focus)));

  // Trees keep off the ways, the buildings, the water and the clearings.
  // What was laid into the land after its trees were sown takes no part in the sowing (`late` of the plan).
  const sownWays = plan.late ? plan.ways.filter((way) => !plan.late!.ways.includes(way)) : plan.ways;
  const sownHeight = plan.late?.sown ?? height;
  const sownWay = (x: number, z: number): number => Math.min(...sownWays.map((way) => fromWay(x, z, way)));
  const free = (x: number, z: number, room: number): boolean =>
    Math.hypot(x, z) < disc.r + 22 &&
    sownHeight(x, z) < 6 &&
    sownWay(x, z) > 4.5 + room &&
    nearWater(x, z) > 2 + room &&
    plan.places.every((place) => Math.hypot(x - place.x, z - place.z) > place.r * 2 + 3 + room) &&
    plan.props.every((item) => item.late || Math.hypot(x - item.x, z - item.z) > 4 + room) &&
    plan.clearings.every((clear) => Math.hypot(x - clear.x, z - clear.z) > clear.r);
  const giants: TreeSpot[] = [];
  for (let tries = 0; giants.length < plan.giants && tries < 4000; tries++) {
    const x = (rand() * 2 - 1) * (disc.r + 14);
    const z = (rand() * 2 - 1) * (disc.r + 14);
    const trunk = 1.2 + rand() * 0.9;
    if (!free(x, z, 5) || giants.some((g) => Math.hypot(g.x - disc.x - x, g.z - z) < 22)) continue;
    giants.push({ x: disc.x + x, y: rooted(height, x, z, trunk), z, turn: rand() * 6.28, size: trunk });
    kit.obstacles.push({ x: disc.x + x, z, r: trunk * 1.7 });
  }
  const saplings: TreeSpot[] = [];
  for (let tries = 0; saplings.length < plan.saplings && tries < 30000; tries++) {
    const x = (rand() * 2 - 1) * (disc.r + 20);
    const z = (rand() * 2 - 1) * (disc.r + 20);
    // Loose groves: more trees where a slow wave says so, open meadow between.
    if (Math.sin(x * 0.045 + 1) * Math.cos(z * 0.05) + rand() * 0.8 < 0.35 && Math.hypot(x, z) < disc.r - 6) continue;
    if (!free(x, z, 0) || giants.some((g) => Math.hypot(g.x - disc.x - x, g.z - z) < g.size * 2.4)) continue;
    saplings.push({ x: disc.x + x, y: height(x, z) - 0.1, z, turn: rand() * 6.28, size: 5 + rand() * 5 });
  }
  // What was set down after the trees were sown keeps its spot clear without moving any other tree: a tree that
  // would stand in it keeps its place in the list (a tree's colour goes by its number) and loses its size.
  for (const tree of saplings) if (plan.props.some((item) => item.late && Math.hypot(tree.x - disc.x - item.x, tree.z - item.z) < 6) || fenced.some((ring) => Math.hypot(tree.x - ring.x, tree.z - ring.z) < ring.r + 2.4)) tree.size = 0;
  // Nor does a tree stand on a way or in a clearing that came later.
  if (plan.late) {
    const { ways, clearings } = plan.late;
    for (const tree of saplings) if (ways.some((way) => fromWay(tree.x - disc.x, tree.z, way) < 4.5) || clearings.some((clear) => Math.hypot(tree.x - disc.x - clear.x, tree.z - clear.z) < clear.r)) tree.size = 0;
  }
  // Farm country stands in the colours of harvest: green going to gold and rust.
  group.add(forest(saplings, giants, kit.bark, human && !snowy ? { saplings: ['#7c9a3c', '#93ab45', '#c9963f', '#b5702c', '#8a9a3c', '#d6ab48', '#6f8a3a'], giants: ['#7c9a3c', '#b5702c', '#c9963f'] } : undefined, snowy ? GROVES.snow : gloomy ? GROVES.gloom : human ? GROVES.farmland : jungly ? GROVES.jungle : GROVES.elven).group);
  // A small tree stands in a walker's way too, by its trunk.
  kit.obstacles.push(...trunks(saplings));

  // Lamps along the ways, on alternating sides. Along a paved way they stand at the edge of the stones and a little
  // closer together, as in the glade; along a cart track they stand back from it.
  const [apart, off] = rural ? [19, 3.4] : walled ? [15, STREET_HALF + 0.35] : [16, PAVED_HALF + 0.7];
  const posts: { x: number; z: number; turn: number }[] = [];
  for (const [ax, az, bx, bz] of plan.ways) {
    const length = Math.hypot(bx - ax, bz - az);
    const [nx, nz] = [-(bz - az) / length, (bx - ax) / length];
    for (let d = 9, side = 1; d < length - 4; d += apart, side = -side) {
      // A fern lamp whose side of the way is taken stands on the other side instead; a plain post is left out.
      for (const at of rural ? [side] : [side, -side]) {
        const x = ax + ((bx - ax) * d) / length + nx * off * at;
        const z = az + ((bz - az) * d) / length + nz * off * at;
        // No way lamp stands in the city gate's own light, or in its archway.
        if (plan.zone === 'road' && Math.hypot(x - CITY_GATE.x, z - CITY_GATE.z) < 18) continue;
        // Nor in a graveyard, which has a light of its own.
        if (plan.props.some((item) => item.kind === 'graveyard' && Math.hypot(x - item.x, z - item.z) < GRAVE_REACH + 1.4)) continue;
        // Nor in water, on the stones of another way where two meet, or in a small thing that stands by the way.
        if (!rural && (nearWater(x, z) < 1 || nearWay(x, z) < off - 0.1 || plan.props.some((item) => Math.hypot(x - item.x, z - item.z) < 2.5) || fenced.some((ring) => Math.hypot(disc.x + x - ring.x, z - ring.z) < ring.r + 1))) continue;
        if (!plan.places.every((place) => Math.hypot(x - place.x, z - place.z) > place.r * 1.6) || nearSquare(x, z) <= 0 || !posts.every((post) => Math.hypot(post.x - x, post.z - z) > 9)) continue;
        // The curl of a fern lamp points at the way (its own curl runs towards -x).
        posts.push({ x, z, turn: Math.atan2(-nz * at, nx * at) });
        break;
      }
    }
  }
  // No lamp stands along a way of the Tangle: whoever comes lights their own (the camp's first piece of work).
  // Nor along a way of Vinegloom: the only lights there are the village's and the fires people keep.
  if (jungly || gloomy) posts.length = 0;
  if (walled || snowy) {
    // A city's streets are lit by iron lanterns on posts, each with its pool of warm light; so are the ways of the
    // Whitestair, where a lamp has to be seen through falling snow.
    const spots = posts.map(({ x, z, turn }) => ({ x: disc.x + x, y: height(x, z), z, turn }));
    group.add(streetLamps(spots));
    for (const spot of spots) {
      const pool = new THREE.PointLight('#ffc27a', 10, 15, 2);
      pool.position.set(spot.x - Math.cos(spot.turn) * STREET_LAMP.out, spot.y + STREET_LAMP.up, spot.z + Math.sin(spot.turn) * STREET_LAMP.out);
      group.add(pool);
    }
  } else if (human) {
    const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.1, 3.2, 6).translate(0, 1.6, 0), new THREE.MeshStandardMaterial({ color: '#5a4030', roughness: 1 }), posts.length);
    const bulb = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 8, 6).translate(0, 3.3, 0), new THREE.MeshStandardMaterial({ color: '#201408', emissive: '#ffc667', emissiveIntensity: 1.6 }), posts.length);
    const dummy = new THREE.Object3D();
    posts.forEach(({ x, z }, i) => {
      dummy.position.set(disc.x + x, height(x, z), z);
      dummy.updateMatrix();
      pole.setMatrixAt(i, dummy.matrix);
      bulb.setMatrixAt(i, dummy.matrix);
    });
    group.add(pole, bulb);
  } else {
    // The glade's fern lamps, each with its pool of light: warm, teal and pale warm by turns.
    const spots = posts.map(({ x, z, turn }, flame): LampSpot => ({ x: disc.x + x, y: height(x, z), z, turn, flame }));
    group.add(fernLamps(wayLampLooks(), spots));
    for (const spot of spots) {
      const pool = wayLampLight(spot.flame);
      // Under the lantern: towards the way, where the curl points (a turn about y carries -x to (-cos, sin)).
      pool.position.set(spot.x - Math.cos(spot.turn) * LAMP_POOL.out, spot.y + LAMP_POOL.up, spot.z + Math.sin(spot.turn) * LAMP_POOL.out);
      group.add(pool);
    }
  }
  return group;
}

/**
 * A land beyond the glade is raised when a walker first steps into it, not while the game loads: building all
 * of them at once kept a slow computer busy for so long that the browser called the page unresponsive.
 */
const unbuilt = new Map<ZoneId, (() => void)[]>();
export function whenEntered(zone: ZoneId, build: () => void): void {
  unbuilt.set(zone, [...(unbuilt.get(zone) ?? []), build]);
}
/** Raises whatever of a land is still waiting to be built. */
export function raise(zone: ZoneId): void {
  const waiting = unbuilt.get(zone);
  unbuilt.delete(zone);
  for (const build of waiting ?? []) build();
}

/** Sets up every land beyond the glade and its cave, each to be built on first entry, and the gate that leads out of the glade. */
/** Pirate Cove is raised by its own builder; its small things are laid into it here. */
function raisePirateCove(plan: OpenPlan, kit: LandKit): THREE.Group {
  const isle = raiseIsle(zoneDisc('isle').x, kit);
  dress(plan, kit, isle.group);
  lively.set('isle', isle.tick);
  return isle.group;
}

export function buildLands(kit: LandKit): THREE.Group {
  const group = new THREE.Group();
  for (const plan of OPEN) whenEntered(plan.zone, () => group.add(plan.zone === 'town' ? raiseTown(plan, kit) : plan.zone === 'isle' ? raisePirateCove(plan, kit) : buildOpen(plan, kit)));
  // The Crossing has no plan: it is a ship and the sea.
  whenEntered('sea', () => {
    const crossing = raiseCrossing(zoneDisc('sea').x, kit);
    group.add(crossing.group);
    lively.set('sea', crossing.tick);
  });
  // The Brine Lark at Amberford's landing stage, before she sails.
  whenEntered('town', () => {
    const lark = ship({ furled: true });
    lark.position.set(inLand('town', SHIP_AT_TOWN.x, 0)[0], -0.1, SHIP_AT_TOWN.z);
    group.add(lark);
    kit.occluder(lark, lark.position.x, SHIP_AT_TOWN.z, 9);
  });
  for (const zone of ZONE_IDS) {
    const look = WARREN_LOOKS[zone];
    const warren = LANDS[zone].warren;
    if (look && warren) whenEntered(zone, () => group.add(buildWarren(warren, look)));
  }
  // Where the south way leaves the glade stands the same gate as at the ends of the road.
  const gate = prop('gate', kit).group;
  gate.position.set(0, 0, 127);
  group.add(gate);
  // The Howling Wilds are raised as a jungle, not as rock, when somebody first goes in.
  whenEntered('wilds', () => group.add(raiseJungle(WILDS, kit.obstacles)));
  // The Grey Heron's hold is built when somebody first climbs in through her side.
  whenEntered('heron', () => {
    const below = belowDecks(HERON.x, kit.obstacles);
    group.add(below.group);
    lively.set('heron', below.tick);
  });
  // The Wreckers' Hold gets what the wreckers keep there, when somebody first goes in.
  whenEntered('hold', () => group.add(furnishHold(HOLD, kit.obstacles)));
  // The Brightseam Mine gets its timbering, rails, lamps and gold when somebody first goes in.
  whenEntered('mine', () => group.add(furnishMine(MINE, MINE_GALLERIES, kit.obstacles)));
  // The Sunken Watch gets its fallen pillars, the watch's arms and the pirates' plunder when somebody first goes in.
  whenEntered('sunken', () => group.add(furnishSunken(SUNKEN, kit.obstacles)));
  // Each inn is furnished when somebody first goes in.
  for (const [zone, hall] of Object.entries(INNS) as [ZoneId, typeof INN][]) whenEntered(zone, () => {
    const inn = taproom(hall.x, kit.obstacles);
    group.add(inn.group);
    lively.set(zone, inn.tick);
  });
  whenEntered('road', () => {
    const [bx, bz] = inLand('road', 128, 30);
    const mound = cave(bx, -0.3, bz, -Math.PI / 2, 8, new THREE.MeshStandardMaterial({ map: kit.stone.map, color: '#6a6478', roughness: 1, flatShading: true }));
    kit.obstacles.push(...mound.walls, { x: bx, z: bz, r: 7.5 });
    group.add(mound.group);
  });
  return group;
}
