import { thornling } from './thornling.ts';
import { sightOf } from './graphics.ts';
import { shown } from './still.ts';
import { spider } from './spider.ts';
import * as THREE from 'three';
import { tr } from './lang.ts';
import { DEFENCE, Practice } from './practice.ts';
import { Bestiary } from './bestiary.ts';
import { blobShadow, nameplate } from './character.ts';
import { CARRIED, COINS, ITEMS, icon, itemFacts, qualityClass, showQuality, useOf, type Bag, type Deed } from './bag.ts';
import { describe, describeItem, hideTip } from './tip.ts';
import { QUESTS, type QuestLog } from './quests.ts';
import { FOLK } from './story.ts';
import { CAMP_SPOTS, SPIDER_HALLS, WAYS, groundHeight, pondAway, HALLS, waterLevel } from './world.ts';
import { sparkle, twinkle } from './sparks.ts';
import { BEASTS, type Beast, type KindOf, type Voice } from './beasts.ts';
import { CAMPS_BEYOND, CAMPS_FROST, CAMPS_DROVE, CAMPS_DUMMIES, CAMPS_FIELDS, CAMPS_GLOOM, CAMPS_HERON, CAMPS_HOLD, CAMPS_TANGLE, CAMPS_WILDS, LANDS, landChart, openPlan } from './lands.ts';
import { onQuarryRock } from './droveplan.ts';
import { onCrag } from './frostplan.ts';
import { isleShore } from './isleplan.ts';
import { OUTGROWN } from './worldplan.ts';
import { WORLD_RADIUS, ZONE_IDS, zoneAt, zoneDisc, type ZoneId } from '../shared/protocol.ts';
import type { Channel, Strike } from './ranger.ts';
import type { Room } from './warren.ts';
import { RIM_FOOT } from './rim.ts';
import { DRUID, DRUID_SKILLS, RULES as DRUID_RULES, buildWild, type Boon } from './druid.ts';
import type { Form } from './forms.ts';

/** Something that lies on a creature for a while: a sign under its frame while it is chosen, with the seconds it has left. */
export interface Woe {
  id: string;
  /** The icon: the skill it came from, or the kind's own. */
  icon: string;
  name: string;
  does: string;
  left: number;
}

/**
 * What a skill or a thrown thing can lay on a creature, by the word that travels: what it is called, what it does,
 * its icon where no skill names one, and how long it lasts. Only the leading game acts on it; every game shows it
 * (a playtester, 2026-12-30: "show debuffs applied to enemies in the top-left when I have them selected").
 */
const WOES: Record<string, { as: string; name: string; does: string; icon: string; lasts: number }> = {
  stun: { as: 'stun', name: 'Stunned', does: 'It can neither move nor strike.', icon: 'bash', lasts: 2.5 },
  daze: { as: 'stun', name: 'Dazed', does: 'It can neither move nor strike.', icon: 'paw', lasts: DRUID_RULES.paw.daze },
  slow: { as: 'slow', name: 'Slowed', does: 'It moves half as fast.', icon: 'frost', lasts: 5 },
  poison: { as: 'poison', name: 'Lingering hurt', does: 'It loses health every second.', icon: 'poison', lasts: 6 },
  taunt: { as: 'taunt', name: 'Taunted', does: 'It attacks whoever drew it on.', icon: 'taunt', lasts: 6 },
  draw: { as: 'taunt', name: 'Taunted', does: 'It attacks whoever drew it on.', icon: 'taunt', lasts: 6 },
};

/** What the player can do in a fight. Distances in metres, times in seconds. */
export interface Skill {
  id: string;
  key: string;
  name: string;
  range: number;
  cast: number;
  cooldown: number;
  /** The level that unlocks it. */
  level: number;
  /** Lowest and highest amount at level 1: damage, or health given back by a mending skill. */
  power: [number, number];
  mends?: boolean;
  /** The calling it belongs to, as its place in `choices.calling`. Without one, anybody can use it. */
  cls?: number;
  /** A calling that does not get a skill meant for anybody: it has its own of that kind. */
  except?: number;
  /** What it does beyond damage or mending. */
  effect?: 'taunt' | 'draw' | 'stun' | 'slow' | 'whirl' | 'vanish' | 'poison' | 'bless' | 'backstab' | 'guard' | 'party' | 'friend' | 'dash'
    // The druid's (src/druid.ts).
    | 'crush' | 'swipe' | 'pelt' | 'howl' | 'leap' | 'run' | 'vigor' | 'bond' | 'instinct' | 'roots' | 'avatar';
  /** The shape a druid takes to use it. */
  form?: Form;
  /** Whom it is for, where that is not the caster alone: said in place of "yourself". */
  aims?: string;
  /** One line for the spellbook that says so. */
  does?: string;
  /** A weapon that has to be worn for it; the skill is on the bar only while it is. */
  needs?: string;
  /** While its weapon is worn, it stands in the place of the calling's own first attack, and is the plain attack. */
  first?: boolean;
  colour: string;
}

export const SKILLS: Skill[] = [
  // Each calling's first attack is its plain one, which goes on by itself: a blow every two seconds or so (its
  // `cooldown`; the rogue a little quicker, the sling a little slower), not one a second.
  // The mage: thorn, light, fire and ice from afar, and a little mending.
  { id: 'lash', key: '1', name: 'Thorn Lash', range: 3.2, cast: 0, cooldown: 2.2, level: 1, power: [10, 14], cls: 0, colour: '#b6e06a' },
  { id: 'bolt', key: '2', name: 'Glimmer Bolt', range: 22, cast: 1.5, cooldown: 0, level: 2, power: [18, 24], cls: 0, colour: '#8ff5e4' },
  { id: 'flare', key: '3', name: 'Dusk Flare', range: 18, cast: 2.5, cooldown: 10, level: 3, power: [40, 48], cls: 0, colour: '#ffb347' },
  { id: 'mend', key: '4', name: 'Mend', range: 0, cast: 2, cooldown: 15, level: 4, power: [20, 25], mends: true, cls: 0, colour: '#ffe9a8' },
  { id: 'frost', key: '6', name: 'Frost Shard', range: 20, cast: 1.2, cooldown: 8, level: 6, power: [26, 32], cls: 0, effect: 'slow', does: 'Slows the creature for 5 seconds.', colour: '#9fd8ff' },
  // The warrior: close blows, a hide like oak, and the trick of making everything attack them instead of their friends.
  { id: 'cleave', key: '1', name: 'Cleave', range: 3.4, cast: 0, cooldown: 2.2, level: 1, power: [13, 17], cls: 1, colour: '#e8e2d0' },
  { id: 'bash', key: '2', name: 'Shield Bash', range: 3.4, cast: 0, cooldown: 8, level: 2, power: [20, 26], cls: 1, effect: 'stun', does: 'Stuns the creature for a moment.', colour: '#ffe27a' },
  { id: 'taunt', key: '3', name: 'Taunt', range: 0, cast: 0, cooldown: 12, level: 3, power: [0, 0], cls: 1, effect: 'taunt', does: 'Every creature within 14 m attacks you for 6 seconds.', colour: '#ff7a4a' },
  { id: 'whirl', key: '4', name: 'Whirlwind', range: 3.4, cast: 0, cooldown: 10, level: 4, power: [22, 28], cls: 1, effect: 'whirl', does: 'Strikes every creature within 4 m.', colour: '#e8e2d0' },
  { id: 'guard', key: '6', name: 'Shield Wall', range: 0, cast: 0, cooldown: 20, level: 6, power: [0, 0], cls: 1, effect: 'guard', does: 'For 6 seconds you take far less damage.', colour: '#c8d8ff' },
  // The priest: light that burns from afar (four of seven) and mending, for themselves and for their party.
  { id: 'smite', key: '1', name: 'Smite', range: 20, cast: 1.2, cooldown: 1.2, level: 1, power: [13, 17], cls: 2, colour: '#ffe9a8' },
  { id: 'heal', key: '2', name: 'Heal', range: 0, cast: 1.5, cooldown: 4, level: 2, power: [34, 42], mends: true, cls: 2, effect: 'friend', does: 'Mends whoever in your party needs it most, or yourself.', colour: '#ffe9a8' },
  { id: 'circle', key: '3', name: 'Circle of Light', range: 0, cast: 2, cooldown: 14, level: 3, power: [26, 32], mends: true, cls: 2, effect: 'party', does: 'Mends you and everyone of your party within 18 m.', colour: '#fff3c8' },
  { id: 'bless', key: '4', name: 'Blessing', range: 0, cast: 0, cooldown: 45, level: 4, power: [0, 0], cls: 2, effect: 'bless', does: 'You and your party nearby strike 20% harder for a minute.', colour: '#ffd27a' },
  { id: 'radiance', key: '6', name: 'Radiance', range: 3.6, cast: 0, cooldown: 8, level: 6, power: [18, 24], cls: 2, effect: 'whirl', does: 'Burns every creature within 4 m.', colour: '#fff3c8' },
  { id: 'sear', key: '5', name: 'Sear', range: 20, cast: 0, cooldown: 8, level: 2, power: [8, 11], cls: 2, effect: 'poison', does: 'The light goes on burning for 6 seconds.', colour: '#ffd98a' },
  { id: 'lance', key: '7', name: 'Sunlance', range: 20, cast: 2, cooldown: 10, level: 5, power: [36, 44], cls: 2, colour: '#fff0b8' },
  // The rogue: quick blades, best from behind, and a way of not being there.
  { id: 'stab', key: '1', name: 'Stab', range: 3.0, cast: 0, cooldown: 1.9, level: 1, power: [12, 16], cls: 3, colour: '#d8e2e8' },
  { id: 'backstab', key: '2', name: 'Backstab', range: 3.0, cast: 0, cooldown: 6, level: 2, power: [26, 32], cls: 3, effect: 'backstab', does: 'Twice as hard against a creature that is not after you.', colour: '#ff8a8a' },
  { id: 'vanish', key: '3', name: 'Vanish', range: 0, cast: 0, cooldown: 20, level: 3, power: [0, 0], cls: 3, effect: 'vanish', does: 'For 8 seconds no creature sees you. Your next blow strikes twice as hard.', colour: '#aab4bc' },
  { id: 'poison', key: '4', name: 'Poisoned Blade', range: 3.0, cast: 0, cooldown: 12, level: 4, power: [10, 14], cls: 3, effect: 'poison', does: 'The wound goes on hurting for 6 seconds.', colour: '#b6e06a' },
  { id: 'flurry', key: '6', name: 'Flurry', range: 3.0, cast: 0, cooldown: 9, level: 6, power: [36, 44], cls: 3, colour: '#d8e2e8' },
  // The rogue's way of calling one creature out of a group (Antonia, 2026-12-30: "rogues should have 'dagger throw'
  // to taunt"): a thrown dagger from afar, and for six seconds the creature it strikes comes for the thrower alone.
  { id: 'dagger-throw', key: '5', name: 'Dagger Throw', range: 18, cast: 0, cooldown: 8, level: 5, power: [12, 16], cls: 3, effect: 'draw', does: 'The creature it strikes comes for you alone for 6 seconds.', colour: '#d8e2e8' },
  // The druid: a bear, a wolf, a tree and help for the party (src/druid.ts).
  ...DRUID_SKILLS,
  // For anybody: a short burst of speed (a playtester, 2026-12-30: "something with 30s cooldown that makes me much
  // faster for 10 seconds"). The druid, who runs as a wolf and with the pack, has their own.
  { id: 'dash', key: '8', name: 'Fleetfoot', range: 0, cast: 0, cooldown: 30, level: 4, power: [0, 0], except: DRUID, effect: 'dash', does: 'For 10 seconds you run nearly half as fast again.', colour: '#ffe9a8' },
  // For anybody who wears a bow.
  { id: 'arrow', key: '5', name: 'Leaf Arrow', range: 20, cast: 0.6, cooldown: 3, level: 1, power: [14, 19], needs: 'reed-bow', colour: '#c8ff9a' },
  // Whoever wears the sling strikes from a distance: its stone takes the place of their first attack.
  { id: 'stone', key: '1', name: 'Sling Stone', range: 18, cast: 0, cooldown: 2.4, level: 1, power: [9, 13], needs: 'bramble-sling', first: true, colour: '#cfc6b4' },
];

/** A skill's reach, casting time and waiting time, as short words for the bar and the spellbook. */
function factsOf(skill: Skill): string[] {
  return [skill.aims ?? (skill.mends || skill.range === 0 ? 'yourself' : `${skill.range < 5 ? 'close' : `${skill.range} m`}`), skill.cast ? `${skill.cast} s cast` : 'instant', skill.cooldown ? `${skill.cooldown} s wait` : 'no wait'];
}

/**
 * How many places the skill bar has, in rows of `BAR_ROW`; the ones without a skill stay empty. The lower row
 * answers to the number keys, the row above it to the same keys with Shift held (Antonia, 2026-12-29: "maybe we
 * can introduce a second macro bar or make it wider").
 */
const BAR_ROW = 8;
const BAR_PLACES = BAR_ROW * 2;
/** What is written on a place: its key. */
const keyOf = (at: number): string => (at < BAR_ROW ? String(at + 1) : `⇧${at - BAR_ROW + 1}`);
/** How long a creature takes to topple over, and how long the player lies before waking. */
const DYING = 0.9;
/**
 * How long a fallen creature lies before it is back, in seconds. It depends on two things. Whether it attacks on
 * sight: one that does closes the way behind whoever fought past it if it is back at once, one that leaves walkers
 * alone is only prey for a quest and may be back soon. And where it lives: under ground there is no way round, so
 * what attacks stays away five minutes there (Antonia, 2026-12-28: "respawn of slime is too fast", "respawn
 * underground needs to be even longer", then: "differentiate between cooldown times of non-aggro mob and aggro
 * mob"). Elite kinds take far longer; what only wakes for a quest is back in a minute wherever it lives, so the
 * next hunter is not kept waiting.
 */
const LYING = {
  calm: { sky: 30, under: 60 },
  hostile: { sky: 30, under: 300 },
  elite: { sky: 240, under: 600 },
  quest: 60,
  // A camp's chief is a rare sight: ten minutes, wherever it lives.
  chief: 600,
};
/**
 * A dungeon (`dungeon` on a land): what falls there stays down for as long as anybody is inside. Only once the
 * place has stood empty this many seconds is all of it back, for the next party. The same span holds a lone
 * player's run over a reload (`RUN_KEY`).
 */
const DUNGEON_EMPTY = 180;
/** How often a keeper outside a dungeon carries one of its `prizes`: there it comes back, so its piece is not sure. */
const PRIZE_ODDS = 0.25;
/** The lands that are dungeons. */
const DUNGEONS = (Object.keys(LANDS) as ZoneId[]).filter((zone) => LANDS[zone].dungeon);
const FADING = 0.6;
const LOOT_REACH = 4.5;
/** Fleetfoot: how long it lasts, how much faster it makes a walker, and the most any pace may be (the game server lets a step be half as long again as a walk and no more). */
const FLEET = { lasts: 10, faster: 1.42, most: 1.46 };
/** The quest that gives leave to train at a land's dummies: until it is done, blows on them teach nothing. */
const TRAINING: Partial<Record<ZoneId, string>> = { stagwall: 'stag-quintain', town: 'callings' };
/** How much faster than its own pace a taunted creature runs at whoever taunted it. */
const TAUNT_RUSH = 1.5;
const DOWN = 2.8;
/** How long a creature's lunge at the player lasts. */
export const LUNGE = 0.6;

const GLOBAL_COOLDOWN = 1;
/** How often a close blow goes wide: the player's own, and a creature's bite. */
const PLAYER_MISS = 0.12;
const CREATURE_MISS = 0.2;
const maxHealth = (level: number): number => 100 + (level - 1) * 20;
/** How much harder a calling is to bring down than the others: a warrior far harder, a druid a good deal. */
const toughness = (calling: number): number => (calling === 1 ? 1.4 : calling === DRUID ? DRUID_RULES.health : 1);
const might = (level: number): number => 1 + (level - 1) * 0.1;

/** What a new level brings: lines for the level-up panel, and the skills that are learned with it. */
export function levelNews(level: number, calling: number): { lines: string[]; skills: Skill[] } {
  return {
    lines: [`Health +${Math.round(20 * toughness(calling))} (now ${Math.round(maxHealth(level) * toughness(calling))})`, 'Damage and mending +10%'],
    skills: SKILLS.filter((skill) => skill.level === level && !skill.needs && (skill.cls === undefined || skill.cls === calling)),
  };
}

type Kind = string;
/**
 * The colour of a creature's name says how it meets a walker: yellow leaves them alone until it is struck, red
 * attacks whoever comes into range. An elite one is marked by its star, not by a colour of its own.
 */
/** How far a gadget from the bag can be thrown. */
const THROWN = 18;
const NAME_CALM = '#ffe27a';
const NAME_HOSTILE = '#ff6a55';

/** How near a creature of a person's size comes to its prey, from middle to middle. */
const CLOSE = 1.45;
/** How much further than that a large kind's body reaches (`reach` of the kind): a blow that reaches its skin reaches it. */
const girth = (kind: Kind): number => Math.max((KINDS[kind].reach ?? CLOSE) - CLOSE, 0);

/** Everything a kind may carry when it falls: its spoils first, then a keeper's prizes. A snapshot names a piece by its place here, from one. */
const carriedBy = (kind: Kind): string[] => [KINDS[kind].spoils, ...(KINDS[kind].prizes ?? [])];

/** `tame`: it leaves a walker alone until it is struck. `wakes`: it is only there while a quest hunts for it. */
/** How strong the creatures of each land are: the level a wanderer should have there. The strong ones stand two above it. */
const LAND_LEVEL: Record<ZoneId, number> = { glade: 3, cave: 6, road: 10, town: 10, cellars: 13, barrow: 16, inn: 10, sea: 18, isle: 19, grotto: 21, fields: 3, granary: 6, stagwall: 8, staginn: 8, hold: 23, wilds: 21, drove: 8, heron: 19, tangle: 23, spire: 10, frost: 3, mine: 6, gloom: 27, sunken: 29 };

export const KINDS: Record<Kind, KindOf> = {
  ...BEASTS,
  thornling: { make: thornling, name: 'Thornling', level: 2, health: 68, hit: [8, 12], speed: 4.1, xp: 25, spoils: 'thorn', tall: 1.5, shadow: 0.5 },
  gloomcap: { name: 'Gloomcap', level: 4, health: 130, hit: [14, 20], speed: 2.9, xp: 40, spoils: 'gloom-spore', tall: 2, shadow: 0.8 },
  spider: { name: 'Cave Spider', health: 95, hit: [10, 15], speed: 4.4, xp: 32, spoils: 'gloom-spore', cloth: 'spider-silk', tame: true, tall: 1, shadow: 0.8, voice: 'spider', make: () => spider({ size: 0.8 }) },
  queen: { name: 'Spider Queen', health: 460, hit: [20, 28], speed: 3.4, xp: 180, spoils: 'gloom-spore', cloth: 'spider-silk', wakes: true, tall: 2.4, shadow: 0.8, elite: true, voice: 'spider-queen', make: () => spider({ size: 2.4, royal: true }) },
};

/** Where the creatures live. The maps show these once they are discovered. */
/** Deer and sabercats all over the glade, outside the village: fourteen deer, ten cats, each with room to itself. */
const WILD = ([
  ['deer', -62, -14, 2], ['deer', -30, 88, 2], ['deer', 42, 98, 2], ['deer', 96, 28, 2], ['deer', 60, -30, 2], ['deer', -24, -92, 2], ['deer', -100, 14, 2],
  ['sabercat', -96, -40, 2], ['sabercat', -58, -84, 2], ['sabercat', 26, -98, 2], ['sabercat', 104, -18, 2], ['sabercat', -8, 108, 2],
] as const).map(([kind, x, z, count]) => ({ name: 'Wild', kind, x, z, count, spread: 20, wild: true }));
/** The same along the Willow Road: deer and sabercats between the wolves, crows and boars, so its woods are not only teeth. */
const WILD_ROAD = ([
  ['deer', -118, -92, 2], ['deer', -62, -122, 2], ['deer', 24, -62, 2], ['deer', 118, -40, 2], ['deer', -112, 14, 2], ['deer', -24, 58, 2], ['deer', 96, 96, 2], ['deer', -92, 108, 2],
  ['sabercat', -128, -52, 2], ['sabercat', 58, -128, 2], ['sabercat', 124, 68, 2], ['sabercat', -36, 126, 2],
] as const).map(([kind, x, z, count]) => ({ name: 'Wild', kind, x: zoneDisc('road').x + x, z, count, spread: 20, wild: true }));

export const CAMPS: { name: string; kind: Kind; x: number; z: number; count: number; /** A true camp, people round their tents: its creatures live close together. */ close?: boolean; /** Inside the cave: the map names the cave, not the nest. */ inside?: boolean; /** How far from its middle the camp reaches, in metres, when it is wider than usual. */ spread?: number; /** Game that lives all over the land: no place of its own on the map. */ wild?: boolean; /** Exactly this many, whatever a quest asks for: a dungeon's creatures, which do not come back. */ fixed?: boolean }[] = [
  // Fifteen thornlings in all, scattered thinly over two wide camps: more than the ten the herb quest asks for.
  { name: 'Thornling Hollow', kind: 'thornling', ...CAMP_SPOTS.hollow, count: 8, spread: 22 },
  { name: 'Bramble Rise', kind: 'thornling', ...CAMP_SPOTS.rise, count: 7, spread: 24 },
  { name: 'Gloomcap Dell', kind: 'gloomcap', ...CAMP_SPOTS.dell, count: 3 },
  // Forty-one spiders in the cave: six in each nest and the rest through its halls, far apart.
  { name: 'Spider Nest', kind: 'spider', ...CAMP_SPOTS.cavern, count: 6, inside: true, spread: 10 },
  { name: 'Deep Nest', kind: 'spider', ...CAMP_SPOTS.deep, count: 6, inside: true, spread: 8 },
  // The cave is large: spiders also live in its halls, so no stretch of it lies empty.
  ...SPIDER_HALLS.map((hall) => ({ name: 'Spider Hall', kind: 'spider' as const, ...hall, inside: true })),
  { name: "The Queen's Web", kind: 'queen', ...CAMP_SPOTS.web, count: 1, inside: true },
  ...CAMPS_BEYOND,
  // Last, so every other creature keeps its number.
  ...WILD,
  ...WILD_ROAD,
  // Added later, and so after the last of them: the troll of the Willow Road, alone in its hollow deep in the western woods,
  // far from every house and way.
  { name: 'Troll Hollow', kind: 'troll', x: zoneDisc('road').x - 80, z: -4, count: 1 },
  // And the harpies, over the woods west of the way.
  { name: 'Harpy Eyrie', kind: 'harpy', x: zoneDisc('road').x - 54, z: -42, count: 3 },
  // Bears in the far north-west, a lurker in each of the two larger pools, and two archers with the robbers at their tents.
  { name: 'Bear Den', kind: 'bear', x: zoneDisc('road').x - 84, z: -80, count: 2 },
  { name: 'Reed Pool', kind: 'lurker', x: zoneDisc('road').x + 62, z: 48, count: 1, spread: 5 },
  { name: 'Reed Pool', kind: 'lurker', x: zoneDisc('road').x + 78, z: 60, count: 1, spread: 3 },
  { name: "Robbers' Camp", kind: 'archer', x: zoneDisc('road').x - 95, z: -40, count: 2, close: true, spread: 13 },
  // The Sheaflands and the cellars under their granary: the humans' starting land, added on 2026-12-29.
  ...(CAMPS_FIELDS as { name: string; kind: Kind; x: number; z: number; count: number; inside?: boolean; close?: boolean; spread?: number }[]),
  // The Wreckers' Hold under Pirate Cove's crag: the first dungeon where nothing comes back, added on 2026-12-30.
  ...(CAMPS_HOLD as { name: string; kind: Kind; x: number; z: number; count: number; inside: true; fixed: true }[]),
  // And the Howling Wilds, the jungle dungeon inland of Pirate Cove, the same day.
  ...(CAMPS_WILDS as { name: string; kind: Kind; x: number; z: number; count: number; inside: true; fixed: true }[]),
  // The chiefs of four camps, added on 2026-12-30 (`chief` on a kind, src/beasts.ts): each is named after the camp
  // it belongs to and lies on that camp's middle; where it stands is worked out (`rear`): the camp's far side as
  // seen from where people live. None in the lands where a character sets out; more of them where the levels are higher.
  { name: "Robbers' Camp", kind: 'tollhand', x: zoneDisc('road').x - 95, z: -40, count: 1 },
  { name: 'Howling Rise', kind: 'tatterear', x: zoneDisc('road').x + 104, z: -84, count: 1 },
  { name: 'The Jungle Path', kind: 'keelhauler', x: zoneDisc('isle').x - 22, z: 54, count: 1 },
  { name: 'The Shade Thicket', kind: 'nightpelt', x: zoneDisc('isle').x + 38, z: 42, count: 1 },
  // The Drovers' Road between the Sheaflands and Stagwall, added on 2026-12-30.
  ...(CAMPS_DROVE as { name: string; kind: Kind; x: number; z: number; count: number; close?: boolean; spread?: number }[]),
  // The bosun in the hold of the Grey Heron's wreck on Pirate Cove, added on 2026-12-30 after all the others.
  ...(CAMPS_HERON as { name: string; kind: Kind; x: number; z: number; count: number; inside: true; fixed: true }[]),
  // Training dummies in Stagwall's tiltyard and Amberford's drill yard (2026-12-30): the last camps of all.
  ...(CAMPS_DUMMIES as { name: string; kind: Kind; x: number; z: number; count: number; close: boolean; spread: number }[]),
  // The Tangle, the mainland jungle behind Pirate Cove's Landward Gate (2026-12-30): after all the others, its
  // smugglers' captain last of all.
  ...(CAMPS_TANGLE as { name: string; kind: Kind; x: number; z: number; count: number; close?: boolean; spread?: number }[]),
  // The Whitestair and the Brightseam Mine, the dwarves' and gnomes' snowed-in valley (2026-12-30): the last camps of all.
  ...(CAMPS_FROST as { name: string; kind: Kind; x: number; z: number; count: number; inside?: boolean; close?: boolean; spread?: number }[]),
  // Vinegloom and the Sunken Watch, the dim land south of the Tangle (2026-12-30): the last camps of all, the
  // orcs' warchief last among them.
  ...(CAMPS_GLOOM as { name: string; kind: Kind; x: number; z: number; count: number; inside?: boolean; close?: boolean; spread?: number; fixed?: boolean }[]),
];

/** How many of each kind the quests ask for at most. */
const ASKED = new Map<string, number>();
for (const quest of QUESTS) if (quest.goal && quest.goal.ware in KINDS) ASKED.set(quest.goal.ware, Math.max(ASKED.get(quest.goal.ware) ?? 0, quest.goal.count));

/**
 * Creatures never stand in a huddle, in any land. Each keeps room to itself (`ROOM`), and no two make their homes
 * nearer than both their rooms together, whatever their kinds: in open land, a wood or a meadow, that is some twenty
 * metres between two that attack; only a camp marked `close` (people round their tents) and the chambers under
 * ground are denser. Where a camp has no such room left, it simply holds fewer. A calm creature strolls only a few
 * steps from its home (`STROLL`), so neighbours never meet. One that attacks on sight notices a walker from `SIGHT`
 * metres, and no more than `PACK` are after one walker by sight alone: whoever is struck fights back, the rest go
 * on with their day. One fight stays one fight. And no creature is drawn from further than `SEEN_FROM`. Whatever
 * is drawn carries its name and level (Antonia, 2026-12-30: "when enemies render, I need to see their name and
 * their level. I need to see if they're aggro or not"): the name's colour says whether it attacks, and the plate
 * grows with the distance (`NAME`), so that it can be read from where a creature first comes into view. Until
 * then names only showed from twenty metres.
 */
const ROOM = { wood: 11, close: 4.5, ground: 4.25, tame: 6 };
const STROLL = { wood: 6, close: 2.5, ground: 2.5, water: 5 };
/**
 * People keep together (Antonia, 2026-12-30: "people should mostly stay around in clusters of three. When you aggro
 * one, the others should also join but if you see one, you don't immediately attract five"). A kind marked `band`
 * stands in groups under the sky: three to a group (two in a land for beginners, below level `threesFrom`), each
 * `near` metres from the group's middle, the groups `apart` from each other, so whoever fights one group stands
 * outside the sight of the next. A group fights as one: when one of it turns on a walker, by sight or because it
 * was struck, the others come along against the same walker (`rally`), and no other group does. A whole group
 * counts for `PACK`, so a second group does not notice a walker who already has one after them. Under ground the
 * band people who live in one chamber are one group, standing where they always stood (one out in a tunnel stands
 * alone). A group's people stroll only a step or two (`roam`). A camp's chief (`chief` on a kind) keeps the same
 * distance from every group.
 */
const BAND = { apart: 16, near: 1.9, roam: 1.3, threesFrom: 8 };
/** How deep the water over a spot is; nought and less on dry land. */
const depthAt = (x: number, z: number): number => waterLevel(x, z) - groundHeight(x, z);
/** A kind that swims needs water this deep to move in, keeps this far under the surface, and takes whoever stands this deep in it. */
const SWIM = { deep: 0.9, under: 0.24, wading: 0.35 };
/** What a creature of a kind stands on at a spot: the ground, or for one that swims the water it lies in. */
const floorAt = (kind: KindOf, x: number, z: number): number => (kind.swims && waterLevel(x, z) > -Infinity ? waterLevel(x, z) - SWIM.under : groundHeight(x, z));
/** An arrow's shaft, lying along the way it flies: the players' and the archers'. */
const shaftShape = (): THREE.BufferGeometry => new THREE.CylinderGeometry(0.02, 0.02, 0.95, 5).rotateX(Math.PI / 2);
const SIGHT = 6.5, SIGHT_ELITE = 8, PACK = 2;
/**
 * How many seconds a creature that has just come back stands where it came back before it notices anybody
 * (Antonia, 2026-12-30: "let them stand for a moment, and only then start attacking"): whoever is still standing
 * on that spot has time to step away. One that is struck in that moment fights back at once.
 */
const BACK_STILL = 4;
/** Under ground, how many creatures that attack on sight may live in one chamber (Antonia, 2026-12-29). Tame ones do not count. */
const DEN_MOST = 3;
/** How far from home a creature follows whoever it is after: one that saw a walker, and one that was struck. */
const LEASH = 24, LEASH_STRUCK = 50;
const SEEN_FROM = 46;
/**
 * A creature's name plate: up to `plain` metres from the player it has its plain size, beyond that it grows with
 * the distance from the camera (which stands some `eye` metres behind the player), `most` times at most, so that
 * the name is as large on the screen from afar as from near.
 */
const NAME = { plain: 5, eye: 7, most: 4.6 };
/** How near a place the opening shows a creature has to live for its figure to be built ahead of the shot. */
const FILM_NEAR = 30;
/** How far off a creature is drawn: `SEEN_FROM` with the view at its widest, less as the player has drawn the view in (src/graphics.ts), and never so near that one could walk into it unseen. */
const seenFrom = (): number => Math.max(sightOf(SEEN_FROM), 22);

/** What a skill is called, for a hint that names it. */
export const skillName = (id: string): string => SKILLS.find((skill) => skill.id === id)?.name ?? id;

/**
 * How many of each kind a land aims for: about four times what its largest quest asks for (twice for the strong
 * ones that are meant for a party, two and a half times in a `close` camp; what there is one of stays one), each camp growing by its share and wide enough
 * for all of them. The room each needs comes first: see `APART`.
 */
// (A camp of a kind that does not exist is left out: a land's plan may name a creature before its shape is built.)
const HERDS = CAMPS.filter((camp) => camp.kind in KINDS).map((camp) => {
  const kind = KINDS[camp.kind];
  const all = CAMPS.filter((one) => one.kind === camp.kind).reduce((sum, one) => sum + one.count, 0);
  const want = all === 1 || kind.wakes || camp.fixed ? all : Math.max(all, (ASKED.get(camp.kind) ?? 0) * (kind.elite ? 2 : camp.close ? 2.5 : 4));
  const count = Math.max(Math.round((camp.count / all) * want), camp.count);
  const room = camp.inside ? LANDS[zoneAt(camp.x)].warren?.roomAt(camp.x, camp.z) : undefined;
  return { ...camp, count, spread: Math.max(camp.spread ?? 0, room ? room.r - 1.5 : camp.inside ? 5.5 : (camp.close ? 5 : 16) * Math.sqrt(count)), base: camp.count };
});

/**
 * Where people live, nothing that attacks on sight makes its home or strolls: the village in the glade as a whole,
 * and in the other lands every house and everyone who stands there, each with a wide ring round it. A `city` is
 * more than that: there a walker is safe (see `refuge`).
 */
const HAVENS = new Map<ZoneId, { x: number; z: number; r: number; city?: boolean }[]>();
function havens(zone: ZoneId): { x: number; z: number; r: number; city?: boolean }[] {
  let known = HAVENS.get(zone);
  if (!known) {
    known = zone === 'glade'
      ? [{ x: 0, z: 0, r: Math.max(...HALLS.map((hall) => Math.hypot(hall.x, hall.z) + hall.r)) + 22, city: true }]
      : [...(landChart(zone)?.places ?? []).filter((place) => !place.lair).map((place) => ({ x: place.x, z: place.z, r: place.r + 20 })), ...FOLK.filter((one) => one.zone === zone).map((one) => ({ x: one.x, z: one.z, r: 18 }))];
    HAVENS.set(zone, known);
  }
  return known;
}
/** Whether a spot lies in such a place, or within `margin` of one. */
const sheltered = (x: number, z: number, margin = 0): boolean => havens(zoneAt(x)).some((haven) => Math.hypot(x - haven.x, z - haven.z) < haven.r + margin);
/**
 * Whether a walker there is safe: left alone by what attacks on sight, and let go by what is after them. That is so
 * in a city only (the village of the glade; Amberford has no creatures at all), never under ground and not round
 * a lone house or wayfarer. And it never shields someone from a creature they struck themselves (`provoked`).
 */
const refuge = (x: number, z: number): boolean => havens(zoneAt(x)).some((haven) => haven.city && Math.hypot(x - haven.x, z - haven.z) < haven.r);

/** Whether a creature may make its home at a spot under the open sky: inside its land, out of the water, and, if it attacks on sight, off the ways and away from the people who stand in the land. */
function roomFor(kind: KindOf, x: number, z: number): boolean {
  const zone = zoneAt(x);
  const disc = zoneDisc(zone);
  // Nobody makes their home on the rim's slope, where no walker could reach them.
  if (Math.hypot(x - disc.x, z - disc.z) > (zone === 'glade' ? WORLD_RADIUS : disc.r) - RIM_FOOT - 4) return false;
  const chart = landChart(zone);
  if (zone === 'glade' ? pondAway(x, z) < 2 : chart?.waters.some((water) => Math.hypot(x - water.x, z - water.z) < water.r + 1)) return false;
  // On Pirate Cove's island nothing lives in the sea or on the wet sand.
  if (zone === 'isle' && isleShore(x - disc.x, z) < 4) return false;
  // Nor on the rock of the Drovers' Road's quarry, where the walking dust would stand on a cliff.
  if (zone === 'drove' && onQuarryRock(x - disc.x, z)) return false;
  if (zone === 'frost' && onCrag(x - disc.x, z)) return false;
  if (kind.tame) return true;
  const ways = zone === 'glade' ? WAYS : (chart?.ways ?? []);
  const fromWay = ([ax, az, bx, bz]: [number, number, number, number]): number => {
    const t = Math.min(Math.max(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1), 0), 1);
    return Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t));
  };
  // Far enough from where people live that no stroll leads there.
  return ways.every((way) => fromWay(way) > 9) && !sheltered(x, z, STROLL.wood);
}

export interface Foe {
  kind: Kind;
  name: string;
  body: THREE.Group;
  /** Holds the body: hidden while the creature is further off than anyone sees. */
  shell: THREE.Group;
  health: number;
  x: number;
  z: number;
  home: { x: number; z: number };
  /** How far from home it strolls when calm. */
  roam: number;
  /** The group it belongs to, if it is one of a band of people: they turn on a walker together (`BAND`). */
  band?: string;
  /** It was struck in this fight: it fights back wherever its attacker stands, also where people live. */
  provoked?: boolean;
  /** When this player last called for it to wake (a quest creature, seen from a game that does not lead). */
  called?: number;
  /** The name over its head. */
  plate: THREE.Object3D;
  /** Lives in a chamber under ground, where there is little room to roam. */
  inside: boolean;
  mood: 'calm' | 'angry' | 'homing' | 'gone';
  /** Seconds until the next bite, the next stroll or the return to life, depending on the mood. */
  wait: number;
  /** Seconds left of the moment it stands still after coming back (`BACK_STILL`): it notices nobody yet. */
  fresh: number;
  stroll: { x: number; z: number } | null;
  /** Where a calm walk goes on to after `stroll`: under ground a walk leads through the middle of a chamber, so it never cuts through rock. */
  /** How far from home it was while it was last calm: a fight that starts out in a tunnel is not broken off for being far from home. */
  strayed?: number;
  /** Seconds left of toppling over after the last blow. */
  dying: number;
  /** The health bar over its head, shown in a fight, and the health it was last painted for. */
  bar: THREE.Sprite;
  painted: number;
  /** The sign over its head while it carries a druid's mark for the player's party: made when it is first marked. */
  sign?: THREE.Sprite;
  /** What lies on it right now (`WOES`), for the signs under its frame: by what it is, so the same thing twice only starts anew. */
  woes?: Map<string, Woe>;
  /** What it carries once it has fallen, until someone takes it; the small golden light that says so. */
  loot: { coins: number; item: string | null } | null;
  glint: THREE.Points;
  /** Seconds it has been sinking away. */
  fading: number;
  /** Seconds left of the lunge that goes with a bite. */
  lunge: number;
  /** The player it is after (0: nobody), how often it has bitten, whom last and how hard (0: it missed), how often it has fallen. */
  prey: number;
  bites: number;
  biteTo: number;
  biteAmount: number;
  deaths: number;
  /** Where the leading game last said it is; the others glide towards that. */
  tx: number;
  tz: number;
  /** The moving shape of a creature that has one, its own offset in time, and how fresh the last blow it took is (1 to 0). */
  beast?: Beast;
  /** Its shape, while a player is near enough to see it: the beast's own, or the gloomcap's, hung into `body`. */
  flesh: THREE.Object3D | null;
  phase: number;
  flinch: number;
  /** Whether the leading game has spoken about it yet. */
  heard: boolean;
  /** How many of its wingbeats were heard so far, for a bird. */
  flapped?: number;
  /** Who called it to themselves with a taunt, and for how many more seconds it obeys. */
  taunt: { by: number; left: number } | null;
  /** It has said that it turns on somebody: its sound is heard once each time it does, and again when it is taunted. */
  roused: boolean;
  /** Seconds it stands stunned, seconds it moves slowly, and the poison in it: whose, for how long, and how much each second. */
  stun: number;
  slow: number;
  poison: { by: number; left: number; tick: number; amount: number } | null;
  /** Whether its hide has been taken since it last fell. */
  skinned: boolean;
}

/** A small health bar that floats over a creature: a dark frame with a red filling. */
function healthBar(): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 20;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const bar = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
  bar.scale.set(0.95, 0.15, 1);
  bar.visible = false;
  return bar;
}

/**
 * The mark of the hunt over a creature's head (src/druid.ts): a pale green paw print in a ring, one picture for
 * every marked creature. It is not dimmed by the haze, so it is seen in the dusk.
 */
let huntMark: THREE.SpriteMaterial | undefined;
function markSign(): THREE.Sprite {
  if (!huntMark) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const pen = canvas.getContext('2d')!;
    pen.strokeStyle = pen.fillStyle = '#b6ffb0';
    pen.shadowColor = '#3cff7a';
    pen.shadowBlur = 6;
    pen.lineWidth = 3;
    pen.beginPath();
    pen.arc(32, 32, 26, 0, Math.PI * 2);
    pen.stroke();
    // A pad and four toes.
    pen.beginPath();
    pen.ellipse(32, 39, 11, 9, 0, 0, Math.PI * 2);
    for (const [x, y] of [[17, 27], [26, 18], [38, 18], [47, 27]]) pen.ellipse(x, y, 4.2, 5.6, 0, 0, Math.PI * 2);
    pen.fill();
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    huntMark = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, fog: false });
  }
  const sign = new THREE.Sprite(huntMark);
  sign.scale.setScalar(0.42);
  return sign;
}

function paintBar(bar: THREE.Sprite, share: number): void {
  const texture = bar.material.map as THREE.CanvasTexture;
  const canvas = texture.image as HTMLCanvasElement;
  const pen = canvas.getContext('2d');
  if (!pen) return;
  pen.clearRect(0, 0, canvas.width, canvas.height);
  pen.fillStyle = '#f2e6c8';
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.fillStyle = '#1a1210';
  pen.fillRect(2, 2, canvas.width - 4, canvas.height - 4);
  pen.fillStyle = '#d8483a';
  pen.fillRect(3, 3, Math.max(share, 0) * (canvas.width - 6), canvas.height - 6);
  texture.needsUpdate = true;
}

/** A sullen toadstool that hops: a dark cap with pale glowing spots over a stubby stalk. */
/** How far beyond the distance it is drawn from a creature keeps its shape, and how many shapes are made in one frame. */
const [FLESH_FAR, FLESH_A_FRAME] = [45, 2];
/** A creature's shape is given up: out of its body and out of memory. It is made anew when somebody comes near again. */
function shed(foe: Foe): void {
  const flesh = foe.flesh;
  if (!flesh) return;
  foe.body.remove(flesh);
  flesh.traverse((part) => {
    if (part instanceof THREE.SkinnedMesh) part.skeleton.dispose();
    if (!(part instanceof THREE.Mesh)) return;
    part.geometry.dispose();
    for (const material of [part.material].flat() as THREE.MeshStandardMaterial[]) {
      material.map?.dispose();
      material.dispose();
    }
  });
  foe.flesh = null;
  foe.beast = undefined;
}

/**
 * One creature of a kind as it stands when calm, hanging nowhere: for a picture of it. Nothing while its shape
 * cannot be made just now (people among the creatures are built one at a time): ask again a little later.
 */
export function effigy(kind: string): THREE.Object3D | null {
  const own = KINDS[kind];
  if (!own) return null;
  const beast = own.make?.();
  if (!beast) return gloomcap();
  // A shape that is costly to build waits until somebody is near.
  for (const time of [0, 0.02]) beast.pose(time, { moving: false, attack: 0, hurt: 0, near: true });
  return beast.group.children.length ? beast.group : null;
}

export function gloomcap(): THREE.Group {
  const group = new THREE.Group();
  const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.42, 0.9, 7), new THREE.MeshStandardMaterial({ color: '#cfc6b4', roughness: 1, flatShading: true }));
  stalk.position.y = 0.45;
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.85, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#3a2f4a', roughness: 0.9, flatShading: true }),
  );
  cap.scale.y = 0.7;
  cap.position.y = 0.85;
  const spot = new THREE.MeshStandardMaterial({ color: '#101820', emissive: '#bfe8ff', emissiveIntensity: 2.2 });
  group.add(stalk, cap);
  for (let i = 0; i < 6; i++) {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 4), spot);
    const a = i * 1.05;
    dot.position.set(Math.sin(a) * 0.55, 1.2 + (i % 2) * 0.12, Math.cos(a) * 0.55);
    group.add(dot);
  }
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), spot);
    eye.position.set(side * 0.13, 0.62, 0.34);
    group.add(eye);
  }
  return group;
}

export interface FightKept {
  health: number;
  /** Index, place, health, and whether it was after the player. */
  foes: [number, number, number, number, boolean][];
}

export interface CombatHost {
  scene: THREE.Scene;
  log: QuestLog;
  bag: Bag;
  /** The player's own position; combat turns the player towards a target and moves them when they fall. */
  me: { x: number; z: number; ry: number; moving: boolean };
  /**
   * While the picture is not the player's own view (the opening): the place it shows now (`at`, null while it comes
   * back to the player) and every place it is going to show (`shows`). Else null. Creatures are drawn by how far
   * they are from `at`, carry no names meanwhile, and those near a place in `shows` get their figures built.
   */
  viewed(): { at: { x: number; z: number } | null; shows: readonly { x: number; z: number }[] } | null;
  name: string;
  /** What the character is: mage, warrior, priest or rogue, as its place in `choices.calling`. */
  calling: number;
  /** Where the player wakes after being beaten. */
  /** Where a beaten player wakes, and the line that tells them where that is. */
  /**
   * With `spirit` the player does not wake at all: they go on as a spirit, with no health, until they are back at
   * their body (src/spirit.ts). Without `at` the game moves the player itself.
   */
  wakeSpot(): { at?: [number, number]; ry?: number; line: string; spirit?: boolean };
  /** Where the player's body lies while they walk as a spirit: a dungeon does not count as empty with it inside. */
  body?(): { x: number; z: number } | null;
  /** The name the character's things are kept under on this device (`glimmerholt.<kind>.<this>`). */
  storeAs: string;
  /** Told each skill the player lets go, by its id: some quest things answer to a skill cast beside them. */
  cast(skill: string): void;
  /**
   * A quest thing that waits for this skill and stands near enough to work it on (`rite` in story.ts): a spell or a
   * blow that would need a creature is then given to the thing instead.
   */
  riteSpot(skill: string): { x: number; z: number } | null;
  toast(text: string): void;
  /** Told of something the achievements count: what, and how many of it. */
  feat?(what: string, by?: number): void;
  /** Uses a thing of the bag that stands in a place of the skill bar, as a click on it in the bag does. */
  useThing(item: string): void;
  /** What else may stand on the bar: a deed that is no thing of the bag (something a trade makes, a trade's page). */
  deed(id: string): Deed | null;
  chime(): void;
  /** The small sound for something that did not work. */
  fail(): void;
  /** The sound of a blow landing; `share` from 0 to 1 is its loudness. */
  hit(share: number): void;
  /** The swoosh of a blow that goes wide. */
  miss(): void;
  /** One beat of a bird's wings near by; `share` from 0 to 1 is its loudness. */
  flap(share: number): void;
  /** An arrow leaving the bow. */
  /** `share`: how loud, from 0 to 1; another player's shot is quieter the further off they stand. */
  arrow(share: number): void;
  /** A burst of fire. */
  fire(share: number): void;
  /** The player's own voice when a bite lands. */
  hurt(): void;
  /** The player's own voice saying that something is too far away. */
  tooFar(): void;
  /** Walks the player to within `within` metres of a spot and does `then` there; `reach` is from how far that can be done at all. */
  walkTo(x: number, z: number, within: number, reach: number, then: () => void): void;
  /** Everyone in the round, this player included: where they stand and their health as a share from 0 to 1. */
  /** `away`: their page is asleep; they cannot lead the creatures. */
  /** `calling`: what they are, as its place in `choices.calling`: a druid's party knows it has one. */
  players(): { id: number; x: number; z: number; hp: number; party: number; away?: boolean; calling?: number }[];
  myId(): number;
  /** To the other players: the creatures' state from the leading game, or a hit on one of them. */
  send(message: { t: 'foes'; list: number[][] } | { t: 'hit'; foe: number; amount: number } | { t: 'act'; kind: string; foe?: number; skill?: string; amount?: number }): void;
  /** The rustle of taking what a fallen creature carried. */
  loot(): void;
  /** The player's figure makes the move that goes with a skill (a swing, a thrown spell, a loosed arrow) or flinches from a bite. */
  strike(kind: Strike): void;
  /** The player has been beaten and lies down; a little later they wake at the stone ring. */
  fallen(): void;
  woke(): void;
  /** A spell of mending has reached these players, the player's own figure or others: its green light shows on them and it is heard. */
  mended(reached: number[]): void;
  /** A small sound that goes with something in the fight: a creature's growl, a taunt's roar, the shimmer of a blessing. */
  cue(kind: 'growl' | Voice | 'roar' | 'shimmer' | 'whoosh' | 'thud' | 'frost' | 'howl' | 'druid-bear' | 'druid-roar' | 'spirit-bear'): void;
  /** The chosen creature, for the frame beside the player's own: its name, level and life. Null when none is chosen. */
  target(chosen: { kind: string; name: string; level: number; health: number; most: number; mood: 'foe' | 'tame' | 'elite' } | null): void;
  /** A fallen creature is being searched for the first time; `pelt` is what a skinner can take from it. */
  searched(pelt: string): void;
  /** The same for someone who wore cloth, or a spider with silk on it: `cloth` is what a tailor or a bandager can take. */
  rags(cloth: string): void;
  /** The companion the player has picked on the party's frames for the help a druid gives one at a time, if any. */
  friend(): number | null;
  /** A player's name, for a line that says whom something went to. */
  nameOf(id: number): string;
  /** A druid's shape has changed: the figure shows it and the others are told. */
  shaped(form: Form): void;
  /** A druid leaps towards a spot, as far as the ground lets them. */
  leap(to: { x: number; z: number }): void;
  /**
   * A boon has been laid on these players (a blessing, a ward, a druid's gift): its icon (a skill's or a thing's
   * id) floats over each of them for a moment in a rise of motes of its colour, a ring of light runs out over the
   * ground from the player `around` where it was for a whole party, and whoever is near hears it.
   */
  booned(reached: number[], icon: string, colour: string, around?: number): void;
}

export interface Combat {
  foes: Foe[];
  /** Whether the player is in the middle of casting a skill. */
  readonly casting: boolean;
  /** Whether a creature is after the player right now. */
  readonly fighting: boolean;
  /** What the player is drawing up right now: a spell, a bowshot, or nothing. */
  readonly channel: Channel | null;
  /** The skill that is being drawn up, for the colour of its light. */
  readonly channelSkill: string | undefined;
  /** Whether the player lies beaten on the ground. */
  readonly fallen: boolean;
  /** Whether the player walks as a spirit: beaten, risen at a graveyard and not yet back at the body. Nothing sees a spirit and it can do nothing. */
  readonly spirit: boolean;
  /** A character that left the game as a spirit comes back as one. */
  haunt(): void;
  /** The spirit stands by its body and lives again, with this share of its health. */
  rise(share: number): void;
  /** From the leading game: where every creature is and how it fares. */
  foesFrom(list: number[][]): void;
  /** Another player's spell or arrow, shown flying from where they stand to the creature. */
  shotFrom(x: number, z: number, foe: number, skill: string): void;
  /** What another player's skill does beyond damage: a taunt, a stun, mending for the party, a blessing. */
  actFrom(from: number, kind: string, foe: number | undefined, amount: number | undefined, skill?: string): void;
  /** Whether no creature sees the player right now. */
  readonly hidden: boolean;
  /** A strong creature is in a fight close by. */
  readonly bossFight: boolean;
  /** Whether this player, the own one or another, is unseen right now: they sneak and are shown half faded. */
  unseenIs(id: number): boolean;
  /** On the leading game: another player's hit on a creature. */
  hitFrom(foe: number, amount: number, from: number): void;
  /**
   * With a controller there is no pointer to pick a creature with: whatever living creature stands nearest the
   * middle of the view becomes the target. `eye` is where the camera is, `forward` the way it looks.
   */
  aim(eye: THREE.Vector3, forward: THREE.Vector3): void;
  /** Searches the nearest fallen creature within reach, for a controller, which has no pointer to click it with. False when there is none. */
  searchNearest(all: boolean): boolean;
  /** Shows what lies in an opened chest in the loot window, to be taken piece by piece, or all at once with `all`. `done` is called when it is empty. */
  search(loot: { coins: number; item: string | null }, all: boolean, done: () => void): void;
  /** Closes the loot window. True when it was open. */
  closeLoot(): boolean;
  /** The fight as it stands, to be picked up again after a reload: the player's health and every creature that is not at rest. */
  keep(): FightKept;
  /** How many creatures of a land are on their feet and how many live there: a dungeon says so at its door. */
  standing(zone: ZoneId): { up: number; all: number };
  /** Picks a kept fight up again: the creatures stand where they stood, hurt as they were, and those that hunted the player still do. */
  resume(kept: FightKept): void;
  /** Every skill there is, for the spellbook: whether it is learned, its facts and what it does right now. */
  /** Every skill of the calling, for the spellbook; `key` is the key of the place it stands in on the bar. */
  book(): { skill: Skill; key: string; known: boolean; facts: string[]; power: string; /** Where its practice stands, as a line; nothing for a skill that neither deals nor mends. */ practice: string }[];
  /**
   * The bestiary: every kind the character has felled or searched, the most often felled first, with how many,
   * how much harder blows land on it by now, the next count that teaches more, and what it carries (`seen`: had
   * off it already).
   */
  beasts(): { kind: string; name: string; slain: number; edge: number; next: [number, number] | null; drops: { item: string; seen: boolean }[] }[];
  /**
   * What the character has done in fights, for the achievements and the leaderboards: practice (the levels of all
   * skills together with the defence's, the highest of one skill, the defence's own), and the bestiary (its pages,
   * creatures felled, the most of one kind, strong ones, different camp chiefs, deer and hares, its points).
   */
  tally(): { practice: number; drilled: number; defence: number; kinds: number; slain: number; most: number; bosses: number; chiefs: number; harmless: number; beasts: number };
  /** The player's health now and at most, for the party frame. */
  readonly vitals: { health: number; most: number };
  update(dt: number, time: number): void;
  /** A number key, Tab or Escape. True when the key meant something here. */
  key(key: string): boolean;
  /** Whether the pointer is over a fallen creature that still carries something. */
  carries(ray: THREE.Raycaster): boolean;
  /** The living creature under the pointer, of the kinds `of` asks about (those a running quest wants): its kind and its name. */
  under(ray: THREE.Raycaster, of: (kind: string) => boolean): { kind: string; name: string } | null;
  /** Picks the creature under the pointer as the target. */
  /** A click into the world. With `all` (Ctrl held) a fallen creature's loot is taken at once, as far as the bag has room. */
  pick(ray: THREE.Raycaster, all?: boolean): boolean;
  /** Redraws what depends on the level and the worn gear: health, locked skills. */
  levelChanged(): void;
  /** Gives health back, e.g. from a tonic. False at full health. */
  mend(amount: number): boolean;
  /** Starts a meal that gives health back over a few moments. False, with the reason shown, when that cannot be. */
  eat(amount: number): boolean;
  /** A scroll is read or a gadget thrown at the chosen creature. False, with the reason shown, when that cannot be; the thing is then kept. */
  apply(item: string): boolean;
  /** The numbers for the character sheet: the figure's own, and what each learned skill does. */
  numbers(): { base: [string, string][]; skills: [string, string][] };
  /** The shape a druid is in; anybody else is always in their own. */
  readonly form: Form;
  /** The lasting shapes the character has learned a skill of, their own first: more than one only for a druid. */
  forms(): Form[];
  /** Takes one of the lasting shapes by hand. */
  shift(form: Form): void;
  /** How fast the player goes right now, against a walk: a wolf, and whoever runs with the pack, is quicker. */
  readonly pace: number;
  /** What a druid has laid on the player, for the row of signs beside their frame. */
  boons(): Boon[];
  /** What lies on the chosen creature, for the row of signs under its frame; nothing when none is chosen. */
  woes(): Woe[];
}

const byId = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const between = ([low, high]: [number, number]): number => low + Math.random() * (high - low);

/** A kind's level in a land: its own where it has one, else the land's; a strong one stands two above. */
const levelOfKind = (kind: string, zone: ZoneId): number => KINDS[kind].level ?? LAND_LEVEL[zone] + (KINDS[kind].elite ? 2 : 0);

/**
 * The levels of the creatures that live in a land, the lowest and the highest; none where nothing lives. A creature
 * that only wakes for its own quest is left out: it says nothing about whom the land is for.
 */
export function levelsIn(zone: ZoneId): [number, number] | null {
  const levels = CAMPS.filter((camp) => zoneAt(camp.x) === zone && camp.kind in KINDS && !KINDS[camp.kind].wakes).map((camp) => levelOfKind(camp.kind, zone));
  return levels.length ? [Math.min(...levels), Math.max(...levels)] : null;
}

export function buildCombat(host: CombatHost): Combat {
  const { scene, log, bag, me } = host;
  const calling = host.calling;
  /** The skills of this character's calling, and those open to anybody. */
  const MINE = SKILLS.filter((skill) => (skill.cls === undefined || skill.cls === calling) && skill.except !== calling);
  // A warrior is far harder to bring down than anybody else.
  const most = (): number => Math.round(maxHealth(log.level) * toughness(calling)) + bag.bonus.health;
  /** Seconds left of a blessing, of a shield wall and of being unseen; who else is unseen, on the leading game. */
  let blessed = 0;
  let guarded = 0;
  /** Fleetfoot: for how many more seconds the player runs faster. */
  let fleet = 0;
  let unseen = 0;
  const veiled = new Map<number, number>();
  const strength = (): number => might(log.level) + bag.bonus.might + (blessed > 0 ? 0.2 : 0);
  /** Skills that grow by use, and what the character knows of each kind of creature (src/practice.ts, src/bestiary.ts). */
  const practice = new Practice(`glimmerholt.practice.${host.storeAs}`);
  const bestiary = new Bestiary(`glimmerholt.beasts.${host.storeAs}`);
  /** What a skill does at one blow right now, from its weakest to its strongest: its own power, the character's strength and what practice adds. */
  const rangeOf = (skill: Skill): string => skill.power.map((amount) => Math.round(amount * strength() * (1 + practice.bonus(skill.id)))).join('-');
  /** Where a skill's practice stands, as a line for its card: "Practice 3 (+3%): 12/40 to the next". */
  const practiceLine = (id: string): string => {
    const { level, into, next } = practice.of(id);
    return `Practice ${level} (+${level}%): ${into}/${next} to the next`;
  };
  let trainTold = 0;
  /** Whether blows on this training dummy teach anything: only once the land's quest for it is done. Says so otherwise, now and then. */
  function mayTrain(foe: Foe): boolean {
    const need = TRAINING[zoneAt(foe.home.x)];
    const quest = need ? QUESTS.find((one) => one.id === need) : undefined;
    if (!quest || log.phase(quest) === 'done') return true;
    if (performance.now() - trainTold > 8000) {
      trainTold = performance.now();
      host.toast(`${tr('You learn nothing here yet. Finish this first:')} ${tr(quest.title)}`);
    }
    return false;
  }
  /** A skill landed (`at`: on which creature), or a blow was taken (`DEFENCE`): its practice grows, and a new level is said and heard. */
  function drilled(id: string, times = 1, at?: Foe): void {
    if (at && KINDS[at.kind].still && !mayTrain(at)) return;
    if (at && KINDS[at.kind].still) host.feat?.('dummy', times);
    const level = practice.gain(id, times);
    if (level === null) return;
    host.cue('shimmer');
    host.toast(`${tr(id === DEFENCE ? 'Defence' : (SKILLS.find((skill) => skill.id === id)?.name ?? id))}: ${tr(`practice level ${level}`)}`);
  }
  const foes: Foe[] = [];
  /**
   * The dice the creatures' homes are thrown with: a row of numbers for each land, the same in every game. Each
   * land has a row of its own (`diced` says whose turn it is), so that a change to one land's camps moves no
   * creature of another land: a dungeon's crew, which a quest counts to the last one, stays where it is.
   */
  const seeds = new Map<ZoneId, number>();
  let diced: ZoneId = 'glade';
  const rand = (): number => {
    const seed = ((seeds.get(diced) ?? 7 + ZONE_IDS.indexOf(diced) * 7919) * 16807) % 2147483647;
    seeds.set(diced, seed);
    return (seed % 1000) / 1000;
  };

  // Falls are counted on from the moment this game was opened, not from nought: a quest remembers each fall by
  // its creature and this number, and after a reload the same numbers came round again and were not counted.
  const born = Math.floor(Date.now() / 1000);
  /** How much room each creature that has been placed keeps to itself, in the order of `foes`. */
  const rooms: number[] = [];
  /** How many creatures that attack on sight have made their home in each chamber under ground, by land and chamber. */
  const denned = new Map<string, number>();
  /** The chambers a spot under ground belongs to: the one it lies in, and any whose mouth it lies just outside. */
  const dens = (warren: NonNullable<(typeof LANDS)[ZoneId]['warren']>, spot: { x: number; z: number }) => warren.rooms.filter((one) => Math.hypot(spot.x - one.x, spot.z - one.z) < one.r + 2);
  /** How many people make a group in a land: three, and two where a character is still a beginner. */
  const bandSize = (zone: ZoneId): number => (LAND_LEVEL[zone] < BAND.threesFrom ? 2 : 3);
  /** How many band people have made their home in each chamber under ground, by land and chamber. */
  const lairs = new Map<string, number>();
  /** How many of each group have their name plate already: each holds its far name at a height of its own. */
  const rows = new Map<string, number>();
  /** The groups people stand in under the sky (`BAND`): where each has its places, and which kinds have taken one. */
  const bands: { zone: ZoneId; camp: string; x: number; z: number; spots: { x: number; z: number }[]; kinds: Kind[] }[] = [];
  /**
   * Where each camp's chief is going to stand (`rear`): worked out before anything is placed, and kept free by
   * everything that is placed before the chief, so the far side of its camp is still there when its turn comes.
   */
  const seats = new Map<(typeof HERDS)[number], { x: number; z: number }>();
  /** The room a chief keeps to itself: with a group's own room, as far as the groups keep from each other. */
  const CHIEF_ROOM = BAND.apart - ROOM.close;
  /** How near a spot comes to a chief's place, less `room` and the chief's own: nought or more means it keeps clear. */
  const fromSeats = (zone: ZoneId, spot: { x: number; z: number }, room: number): number => Math.min(Infinity, ...[...seats.values()].filter((seat) => zoneAt(seat.x) === zone).map((seat) => Math.hypot(seat.x - spot.x, seat.z - spot.z) - room - CHIEF_ROOM));
  /**
   * Whether a spot keeps `room` and their own room away from every creature that has a home in the land so far
   * and from every chief's place, and stands in none of the land's small things (a camp's tents, its fire, its crates).
   */
  const clear = (zone: ZoneId, spot: { x: number; z: number }, room: number): boolean =>
    foes.every((foe, at) => zoneAt(foe.home.x) !== zone || Math.hypot(foe.home.x - spot.x, foe.home.z - spot.z) >= room + rooms[at]) &&
    fromSeats(zone, spot, room) >= 0 &&
    (openPlan(zone)?.props ?? []).every((prop) => Math.hypot(prop.x + zoneDisc(zone).x - spot.x, prop.z - spot.z) > 3.2);
  /**
   * A place for one of a band under the sky: the next free place in a group of its camp, or the first place of a
   * new group, which is put where it keeps `BAND.apart` from every other group and clear of everything else. Where
   * a camp holds two kinds (robbers and their archers), the last place of its first groups is kept for the other
   * kind until every camp has the creatures it was planned with (`extra`), so the groups are mixed.
   */
  const muster = (camp: (typeof HERDS)[number], own: KindOf, extra: boolean): { spot: { x: number; z: number }; band: string } | null => {
    const zone = zoneAt(camp.x);
    const size = bandSize(zone);
    const others = HERDS.filter((one) => one.name === camp.name && one.kind !== camp.kind && !one.inside && zoneAt(one.x) === zone && KINDS[one.kind].band).reduce((sum, one) => sum + one.base, 0);
    let group = bands.filter((band) => band.zone === zone && band.camp === camp.name).find((band, at) => band.kinds.length < size && (extra || at >= others || band.kinds.length < size - 1 || !band.kinds.includes(camp.kind)));
    for (let tries = 0; tries < 320 && !group; tries++) {
      // A true camp stays round its tents: for those it was planned with it looks a little further afield when
      // its ground is full, so none of them is missing; for any more it grows no wider and simply holds fewer.
      // At the last the groups move a little closer together.
      const reach = camp.spread * (extra ? 1 : 1 + Math.floor(tries / 80) * 0.4);
      const apart = tries < 240 ? BAND.apart : BAND.apart - 3;
      const [turn, out, face] = [rand() * Math.PI * 2, Math.sqrt(rand()) * reach, rand() * Math.PI * 2];
      const [x, z] = [camp.x + Math.sin(turn) * out, camp.z + Math.cos(turn) * out];
      if (bands.some((band) => band.zone === zone && Math.hypot(band.x - x, band.z - z) < apart)) continue;
      const spots = Array.from({ length: size }, (_, i) => ({ x: x + Math.sin(face + (i * Math.PI * 2) / size) * BAND.near, z: z + Math.cos(face + (i * Math.PI * 2) / size) * BAND.near }));
      if (!spots.every((spot) => roomFor(own, spot.x, spot.z) && clear(zone, spot, ROOM.close))) continue;
      group = { zone, camp: camp.name, x, z, spots, kinds: [] };
      bands.push(group);
    }
    if (!group) return null;
    group.kinds.push(camp.kind);
    return { spot: group.spots[group.kinds.length - 1], band: `${zone}:${bands.indexOf(group)}` };
  };
  /**
   * Where a camp's chief stands: at the far side of the camp it is named after, as seen from where the land's
   * people live (from the land's middle where nobody does): as far back as the land lets it, so a camp at the
   * land's rim has its chief nearer its middle. Everything placed later keeps as far from it as the groups keep
   * from each other, so that the chief is fought alone. Nothing if no such place is there: then it is placed
   * like any other creature.
   */
  const rear = (camp: (typeof HERDS)[number], own: KindOf): { x: number; z: number } | null => {
    const zone = zoneAt(camp.x);
    const lived = havens(zone);
    const from = lived.length ? { x: lived.reduce((sum, one) => sum + one.x, 0) / lived.length, z: lived.reduce((sum, one) => sum + one.z, 0) / lived.length } : zoneDisc(zone);
    const way = Math.atan2(camp.x - from.x, camp.z - from.z);
    const reach = Math.max(...HERDS.filter((one) => one.name === camp.name && one.kind !== camp.kind && zoneAt(one.x) === zone).map((one) => one.spread), 12);
    for (const out of [0.85, 1, 0.7, 0.55, 0.4, 0.25]) {
      for (const turn of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9]) {
        const spot = { x: camp.x + Math.sin(way + turn) * reach * out, z: camp.z + Math.cos(way + turn) * reach * out };
        if (roomFor(own, spot.x, spot.z) && clear(zone, spot, CHIEF_ROOM)) return spot;
      }
    }
    return null;
  };
  for (const camp of HERDS) {
    const seat = KINDS[camp.kind].chief && rear(camp, KINDS[camp.kind]);
    if (seat) seats.set(camp, seat);
  }
  /** Finds one creature of a camp a home and puts it there, if the land still has room for it. `extra`: it is one more than the camp was planned with. */
  const settle = (camp: (typeof HERDS)[number], extra = false): void => {
    {
      // Some live near the middle of their camp and some far out, and nobody nearer to a neighbour than both their
      // rooms together: places are tried until one is free, the camp growing wider as they run out. If none is,
      // this one is left out.
      const near = camp.inside ? 1 : KINDS[camp.kind].swims ? 0 : 4;
      const zone = zoneAt(camp.x);
      diced = zone;
      const own = KINDS[camp.kind];
      const room = camp.inside || own.swims ? ROOM.ground : own.tame ? ROOM.tame : camp.close ? ROOM.close : ROOM.wood;
      // Under ground a camp also takes its half of every tunnel that leaves its chamber, so the walkways are lived in too.
      const warren = camp.inside ? LANDS[zone].warren : undefined;
      const den = warren?.roomAt(camp.x, camp.z);
      const tunnels = den && warren ? warren.tunnels.filter((pair) => pair.includes(den.id)).flatMap((pair) => warren.rooms.filter((one) => one.id === (pair[0] === den.id ? pair[1] : pair[0]))) : [];
      // The one keeper of a dungeon's chamber stands on the very spot its camp names.
      let home: { x: number; z: number } | null = camp.fixed && camp.count === 1 ? { x: camp.x, z: camp.z } : null;
      let second = { x: camp.x, z: camp.z };
      let least = -Infinity;
      // A band's people under the sky stand in groups and a camp's chief stands at its far side: each has a place of
      // its own kind.
      let band: string | undefined;
      if (!home && own.chief) home = seats.get(camp) ?? null;
      if (!home && own.band && !camp.inside) {
        const place = muster(camp, own, extra);
        if (!place) return;
        [home, band] = [place.spot, place.band];
      }
      for (let tries = 0; tries < 320 && !home; tries++) {
        let spot: { x: number; z: number };
        const next = tunnels[Math.floor(rand() * tunnels.length)];
        if (den && next && rand() < 0.5) {
          const length = Math.hypot(next.x - den.x, next.z - den.z);
          const far = (den.r + rand() * Math.max(length * 0.5 - den.r, 0)) / length;
          const side = (rand() - 0.5) * 3.4;
          spot = { x: den.x + (next.x - den.x) * far - ((next.z - den.z) / length) * side, z: den.z + (next.z - den.z) * far + ((next.x - den.x) / length) * side };
        } else {
          // A true camp stays round its tents; the scattered kinds may look further afield.
          const reach = camp.spread * (camp.inside || camp.close ? 1 : 1 + Math.floor(tries / 80) * 0.25);
          const [turn, out] = [rand() * Math.PI * 2, near + Math.sqrt(rand()) * (reach - near)];
          spot = { x: camp.x + Math.sin(turn) * out, z: camp.z + Math.cos(turn) * out };
        }
        // One that swims lives wherever its pool is deep enough, and nowhere else.
        if (own.swims ? depthAt(spot.x, spot.z) < SWIM.deep : camp.inside ? (warren && !warren.walkable(spot.x, spot.z, -0.5)) || (!own.tame && sheltered(spot.x, spot.z, STROLL.ground)) : !roomFor(own, spot.x, spot.z)) continue;
        // A chamber that already holds `DEN_MOST` attackers takes no more; a spot just outside its mouth counts as in it.
        if (warren && !own.tame && dens(warren, spot).some((den) => (denned.get(`${zone}:${den.id}`) ?? 0) >= DEN_MOST)) continue;
        let free = Infinity;
        for (const [at, foe] of foes.entries()) if (zoneAt(foe.home.x) === zone) free = Math.min(free, Math.hypot(foe.home.x - spot.x, foe.home.z - spot.z) - room - rooms[at]);
        // And clear of where a camp's chief is going to stand.
        free = Math.min(free, fromSeats(zone, spot, room));
        if (free >= 0) home = spot;
        else if (free > least) [least, second] = [free, spot];
      }
      // What there is one of, and what a quest calls up, is always there: it takes the freest place that was found.
      if (!home) {
        if (camp.count > 1 && !own.wakes) return;
        home = second;
      }
      // Under ground the band people who live in one chamber are one group (at most `DEN_MOST`, then; in a land
      // for beginners two and one); one whose home is out in a tunnel stands alone.
      const lair = own.band && warren ? dens(warren, home)[0] : undefined;
      if (lair) {
        const housed = lairs.get(`${zone}:${lair.id}`) ?? 0;
        lairs.set(`${zone}:${lair.id}`, housed + 1);
        band = `${zone}:${lair.id}:${Math.floor(housed / bandSize(zone))}`;
      }
      // A chief keeps every group as far off as the groups keep each other.
      rooms.push(own.chief ? CHIEF_ROOM : room);
      if (warren && !own.tame) for (const den of dens(warren, home)) denned.set(`${zone}:${den.id}`, (denned.get(`${zone}:${den.id}`) ?? 0) + 1);
      // Its shape is not made here: a creature is only given one when a player comes near it (`FLESH_FAR`), so that
      // a world full of creatures does not sit in memory. Until then its body is an empty place that is moved about.
      const body = new THREE.Group();
      // Yellow name: it leaves a walker alone. Red: it attacks. Its level stands after the name.
      const plate = nameplate(`${KINDS[camp.kind].elite ? '★ ' : ''}${tr(KINDS[camp.kind].name)} · ${levelOfKind(camp.kind, zone)}`, KINDS[camp.kind].tame ? NAME_CALM : NAME_HOSTILE);
      plate.position.y = KINDS[camp.kind].tall;
      plate.scale.multiplyScalar(0.8);
      plate.userData.size = plate.scale.clone();
      plate.userData.row = band ? rows.get(band) ?? 0 : 0;
      if (band) rows.set(band, plate.userData.row + 1);
      // The haze does not dim a name: whoever is drawn can be read.
      plate.material.fog = false;
      const bar = healthBar();
      bar.position.y = plate.position.y - 0.27;
      // Golden sparks over the fallen body while it still carries something. They stand in the world, not on the
      // body, so they rise straight up however it lies.
      const glint = sparkle('#ffd27a');
      glint.visible = false;
      scene.add(glint);
      body.add(plate, bar, blobShadow(KINDS[camp.kind].shadow));
      // It stands at home from the start: a land nobody is in is never moved, and would otherwise sit at the world's origin.
      body.position.set(home.x, floorAt(KINDS[camp.kind], home.x, home.z), home.z);
      // The body stands in a shell of its own, which is all that is switched off when the creature is too far to be seen.
      const shell = new THREE.Group();
      shell.add(body);
      scene.add(shell);
      foes.push({ kind: camp.kind, name: KINDS[camp.kind].name, body, shell, plate, health: KINDS[camp.kind].health, ...home, home, inside: !!camp.inside, band, roam: band && !camp.inside ? BAND.roam : KINDS[camp.kind].swims ? STROLL.water : camp.inside ? STROLL.ground : camp.close ? STROLL.close : STROLL.wood, mood: 'calm', wait: 2 + rand() * 4, stroll: null, dying: 0, bar, painted: -1, loot: null, glint, fading: 0, lunge: 0, prey: 0, bites: 0, biteTo: 0, biteAmount: 0, deaths: born, tx: home.x, tz: home.z, flesh: null, phase: rand() * 20, flinch: 0, heard: false, taunt: null, roused: false, stun: 0, slow: 0, poison: null, skinned: false, fresh: 0 });
      // What only wakes for a quest starts out away.
      if (KINDS[camp.kind].wakes) {
        const sleeper = foes[foes.length - 1];
        sleeper.mood = 'gone';
        sleeper.wait = 0;
        body.visible = false;
      }
    }
  };
  // Every camp first gets the creatures it was planned with, in the camps' order; then, while the land still has
  // room, the ones that bring a kind up to what its quests ask for. So no kind is crowded out by one placed before it.
  for (const camp of HERDS) for (let i = 0; i < Math.min(camp.base, camp.count); i++) settle(camp);
  for (const camp of HERDS) for (let i = camp.base; i < camp.count; i++) settle(camp, true);
  /** Who belongs to each group of a band, by the group's name. */
  const mates = new Map<string, Foe[]>();
  for (const foe of foes) if (foe.band) mates.set(foe.band, [...(mates.get(foe.band) ?? []), foe]);
  /**
   * A band stands together: when one of a group has turned on a walker, the others of that group who are at home
   * or on their way there come along, against the same walker, and follow as far as the first one does. Says how
   * many came. Only the leading game calls this; the others hear of it through the creatures' state.
   */
  function rally(foe: Foe): number {
    let came = 0;
    for (const mate of (foe.band && mates.get(foe.band)) || []) {
      if (mate === foe || (mate.mood !== 'calm' && mate.mood !== 'homing') || mate.dying > 0) continue;
      Object.assign(mate, { mood: 'angry', prey: foe.prey, provoked: mate.provoked || foe.provoked, wait: Math.min(mate.wait, 1.2), fresh: 0 });
      came++;
    }
    return came;
  }
  // A dungeon's quests count on every one of its creatures having found a home: say so loudly if one did not.
  for (const kind of new Set(HERDS.filter((camp) => camp.fixed).map((camp) => camp.kind))) {
    const planned = HERDS.filter((camp) => camp.kind === kind).reduce((sum, camp) => sum + camp.count, 0);
    const placed = foes.filter((foe) => foe.kind === kind).length;
    if (placed !== planned) console.warn(`Only ${placed} of ${planned} ${kind} found a home.`);
  }

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.9, 0.05, 5, 24),
    new THREE.MeshStandardMaterial({ color: '#201008', emissive: '#ff7a4a', emissiveIntensity: 2.6 }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.visible = false;
  scene.add(ring);

  let health = most();
  /** Beaten and walking as a spirit (src/spirit.ts): no health, and none comes back until `rise`. */
  let ghost = false;
  let target: Foe | null = null;
  let casting: { skill: Skill; left: number; whole: number; spot: { x: number; z: number } | null } | null = null;
  let globalWait = 0;
  /**
   * The first skill of a calling is its plain attack (see `plain`). Once the player has used it on a creature, it
   * stays on against that creature: it goes on by itself in every pause between the other things the player does,
   * until that creature has fallen or the player chooses another. It never moves on to the next one by itself:
   * that blow is the player's to start (Antonia, 2026-12-29). This is the creature it is going on at.
   */
  let onward: Foe | null = null;
  /** A skill asked for in the short pause after another: it is kept and comes next, before the plain attack. */
  let next: Skill | null = null;
  let calmFor = 0;
  let inFight = false;
  /** Health still to come from the meal being eaten, and how fast it comes. */
  let meal = 0;
  let mealRate = 0;
  const MEAL_SECONDS = 8;
  const cooling = new Map<string, number>();
  /** What druids do (src/druid.ts): this player's own shapes and gifts if they are one, and what a druid of their party does for them. */
  const wild = buildWild({
    calling, me, myId: () => host.myId(), players: () => host.players(), send: (message) => host.send(message), toast: (text) => host.toast(text), cue: (kind) => host.cue(kind),
    friend: () => host.friend(), nameOf: (id) => host.nameOf(id), leap: (to) => host.leap(to),
    shaped(form) {
      host.shaped(form);
      // An animal throws no sling stone: the first attack is its own again, and the sling's when the druid is.
      for (const { skill, button } of buttons) if (skill === BASIC || skill.first) button.hidden = !knows(skill);
      firstPicture();
    },
    harm(amount) {
      if (down > 0 || ghost) return;
      health -= amount;
      // Harm taken over for a companion is a fight too: health does not come back by itself meanwhile.
      calmFor = 0;
      host.hit(0.4);
      host.strike('flinch');
      float(String(Math.round(amount)), me.x, groundHeight(me.x, me.z) + 2.3, me.z, '#c8f0a8');
      if (health <= 0) fall();
      drawFrames();
    },
    hasten(seconds) {
      for (const skill of MINE) if (skill.form === 'natural') cooling.set(skill.id, Math.max((cooling.get(skill.id) ?? 0) - seconds, 0));
    },
  });
  const shots: { orb: THREE.Mesh; foe: Foe; skill: Skill }[] = [];
  /** Arrows that creatures have let fly, each on its way to a player. They only show the shot: what it does was settled as it was loosed. */
  const darts: { shaft: THREE.Mesh; to: number; left: number }[] = [];
  const dartShape = shaftShape();
  const dartLook = new THREE.MeshStandardMaterial({ color: '#7a5a3a', emissive: '#d8b070', emissiveIntensity: 0.5 });
  function loose(foe: Foe, to: number): void {
    if (Math.hypot(foe.x - me.x, foe.z - me.z) > seenFrom()) return;
    const shaft = new THREE.Mesh(dartShape, dartLook);
    shaft.position.set(foe.x, floorAt(KINDS[foe.kind], foe.x, foe.z) + 1.4, foe.z);
    scene.add(shaft);
    darts.push({ shaft, to, left: 1.5 });
  }
  const numbers: { sprite: THREE.Sprite; left: number }[] = [];

  // The skill bar: a row of places, numbered like their keys. A learned skill sits in its place;
  // the others stay empty until something fills them: a thing of the bag that is used as it is can be dragged
  // into one (Antonia, 2026-12-29), and is then used from there by a click or the place's key.
  const bar = byId('skills');
  const places = Array.from({ length: BAR_PLACES }, (_, i) => {
    const place = document.createElement('div');
    place.className = i < BAR_ROW ? 'skill-slot' : 'skill-slot skill-slot-upper';
    place.dataset.key = keyOf(i);
    place.addEventListener('dragover', (event) => {
      if (!event.dataTransfer?.types.includes(CARRIED)) return;
      event.preventDefault();
      place.classList.add('skill-drop');
    });
    place.addEventListener('dragleave', () => place.classList.remove('skill-drop'));
    place.addEventListener('drop', (event) => {
      place.classList.remove('skill-drop');
      const id = event.dataTransfer?.getData(CARRIED);
      if (!id || !standsFor(id)) return;
      event.preventDefault();
      setThing(i, id);
    });
    bar.append(place);
    return place;
  });
  /** The calling's own first attack, and the weapon skill that stands in its place while that weapon is worn. */
  const BASIC = MINE.find((skill) => skill.key === '1' && !skill.first);
  const stands = (): Skill | undefined => (wild.beast ? undefined : MINE.find((skill) => skill.first && bag.worn.weapon === skill.needs && log.level >= skill.level));
  /** The plain attack as it is right now: the sling's stone for whoever wears the sling, else the calling's own. */
  const plain = (): Skill | undefined => stands() ?? BASIC;
  const knows = (skill: Skill): boolean => log.level >= skill.level && (!skill.needs || bag.worn.weapon === skill.needs) && !(skill === BASIC && stands()) && !(skill.first && wild.beast);
  /**
   * Which skill stands in which place of the bar. It starts from each skill's own key and is the player's to change:
   * a skill dragged onto another place changes places with whatever stands there. Kept with the character.
   */
  const barKey = `glimmerholt.bar.${host.storeAs}`;
  const slotOf = new Map<string, number>();
  /** The thing of the bag, or the deed, that stands in each place, where one does. In what is kept it is written `thing:<id>`. */
  const carried: (string | null)[] = places.map(() => null);
  const THING = 'thing:';
  /** What such an id is on the bar: a thing of the bag that is used as it is, or one of the game's deeds; nothing for anything else. */
  const standsFor = (id: string): Deed | null => {
    if (!ITEMS[id]) return id ? host.deed(id) : null;
    const does = useOf(id);
    return does ? { name: ITEMS[id].name, picture: id, facts: () => [...itemFacts(id), does], count: () => bag.stacks.find((stack) => stack.id === id)?.count ?? 0, use: () => host.useThing(id) } : null;
  };
  {
    const taken = new Set<number>();
    let kept: unknown = null;
    try {
      kept = JSON.parse(localStorage.getItem(barKey) ?? 'null');
    } catch {
      kept = null;
    }
    if (Array.isArray(kept)) {
      kept.forEach((id, at) => {
        const thing = typeof id === 'string' && id.startsWith(THING) ? id.slice(THING.length) : '';
        if (at < BAR_PLACES && standsFor(thing) && !carried.includes(thing)) carried[at] = thing;
        const skill = MINE.find((one) => one.id === id && !one.first);
        if (skill && at < BAR_PLACES && !slotOf.has(skill.id) && !taken.has(at)) {
          slotOf.set(skill.id, at);
          taken.add(at);
        }
      });
    }
    // Whatever has no place yet takes the one its key names, or the first that is free.
    for (const skill of MINE) {
      if (skill.first || slotOf.has(skill.id)) continue;
      const own = Number(skill.key) - 1;
      const at = taken.has(own) ? (places.findIndex((_, i) => !taken.has(i)) + BAR_PLACES) % BAR_PLACES : own;
      slotOf.set(skill.id, at);
      taken.add(at);
    }
  }
  /** Sets every skill's button in its place and writes the place's key on it. A weapon's stand-in shares the place of the first attack. */
  function seat(): void {
    for (const { skill, button, keyLabel } of buttons) {
      const at = slotOf.get(skill.first ? (BASIC?.id ?? '') : skill.id) ?? 0;
      places[at].append(button);
      keyLabel.textContent = keyOf(at);
    }
    seatThings();
  }
  const placeOf = (skill: Skill): number => slotOf.get(skill.first ? (BASIC?.id ?? '') : skill.id) ?? 0;
  /** Whether a skill the character knows stands in a place. */
  const skilled = (at: number): boolean => MINE.some((skill) => knows(skill) && placeOf(skill) === at);
  /** What stands in two places changes places: the skills, known or still to come, and the things from the bag. */
  function swap(a: number, b: number): void {
    for (const one of MINE) {
      if (one.first) continue;
      const was = slotOf.get(one.id);
      if (was === a) slotOf.set(one.id, b);
      else if (was === b) slotOf.set(one.id, a);
    }
    [carried[a], carried[b]] = [carried[b], carried[a]];
  }
  /** Writes the bar down: each place's skill, or the thing from the bag that stands there. */
  const keepBar = (): void =>
    localStorage.setItem(barKey, JSON.stringify(places.map((_, i) => (carried[i] ? `${THING}${carried[i]}` : (MINE.find((one) => !one.first && slotOf.get(one.id) === i)?.id ?? null)))));
  /**
   * Sets a thing from the bag down on a place. A thing stands on the bar once: set down again, it changes places
   * with what stands there. Else a skill that stands there moves to the next free place (without one the thing is
   * not set down), and another thing there leaves the bar.
   */
  function setThing(at: number, id: string): void {
    const from = carried.indexOf(id);
    if (from === at) return;
    if (from >= 0) swap(from, at);
    else {
      if (skilled(at)) {
        const free = places.findIndex((_, i) => i !== at && !carried[i] && !skilled(i));
        if (free < 0) return host.toast('There is no free place on the bar');
        swap(at, free);
      }
      carried[at] = id;
    }
    seat();
    keepBar();
  }
  /** The buttons of the things that stand on the bar, by place. */
  const things: ({ id: string; button: HTMLButtonElement; count: HTMLSpanElement; keyLabel: HTMLSpanElement } | null)[] = places.map(() => null);
  /**
   * Keeps the things on the bar in step: a skill that is known comes first, so a thing in its place moves to the
   * first free one or, without one, leaves the bar; each thing shows how many of it the bag holds, and is greyed
   * when there is none left.
   */
  function seatThings(): void {
    let moved = false;
    carried.forEach((id, at) => {
      if (!id || !skilled(at)) return;
      const free = places.findIndex((_, i) => !carried[i] && !skilled(i));
      carried[at] = null;
      if (free >= 0) carried[free] = id;
      moved = true;
    });
    if (moved) keepBar();
    places.forEach((place, at) => {
      const id = carried[at];
      let thing = things[at];
      if (thing && thing.id !== id) {
        thing.button.remove();
        thing = things[at] = null;
      }
      const deed = id ? standsFor(id) : null;
      if (!id || !deed) return;
      if (!thing) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'skill skill-thing';
        button.setAttribute('aria-label', tr(deed.name));
        button.append(Object.assign(icon(deed.picture, 'skill-icon'), { draggable: false }));
        const span = (className: string): HTMLSpanElement => {
          const made = document.createElement('span');
          made.className = className;
          button.append(made);
          return made;
        };
        thing = things[at] = { id, button, keyLabel: span('skill-key'), count: span('skill-count') };
        // A thing of the bag shows its quality here as it does in the bag; a deed of the game's has none.
        if (ITEMS[id]) showQuality(button, id);
        describe(button, deed.name, () => [...deed.facts(), 'Drag it off the bar to take it away.'].filter(Boolean), () => null, false, ITEMS[id] ? qualityClass(id) : '');
        button.addEventListener('click', () => {
          if (!setDown) deed.use();
        });
        lifts(button, deed.picture, () => carried.indexOf(id), true);
        place.append(button);
      }
      const count = deed.count();
      thing.keyLabel.textContent = keyOf(at);
      thing.count.textContent = String(count);
      thing.button.classList.toggle('skill-spent', count === 0);
    });
    // The upper row stays in sight for as long as one of its places is taken; whatever keeps clear of it asks the page.
    const used = places.some((_, at) => at >= BAR_ROW && (skilled(at) || !!things[at]));
    bar.classList.toggle('bar-upper-used', used);
    document.body.classList.toggle('bar-upper-used', used);
  }
  /**
   * The upper row is only there while it is of use (Antonia, 2026-12-29: "show this bar only when i drag something
   * into it for the first time and after at least 1 slot is used"): while something is being carried that could be
   * set down in it, and from then on for as long as one of its places is taken (`seatThings`).
   */
  const carrying = (on: boolean): void => void bar.classList.toggle('bar-carrying', on);
  // Carried out of a window (the bag, the trades), a thing is the browser's to drag: the row shows itself for it.
  document.addEventListener('dragstart', (event) => {
    if (event.dataTransfer?.types.includes(CARRIED)) carrying(true);
  });
  for (const over of ['dragend', 'drop'] as const) document.addEventListener(over, () => carrying(false));
  /**
   * Rearranging: what stands in a place is picked up by pressing on it and moving, and set down on another place;
   * whatever stood there takes the place it came from. A thing from the bag that is let go away from the bar
   * leaves it; a skill stays where it was.
   */
  function lifts(button: HTMLButtonElement, picture: string, placed: () => number, thing = false): void {
    button.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      const from = { x: event.clientX, y: event.clientY };
      const at = placed();
      let ghost: HTMLImageElement | null = null;
      let over = -1;
      let last = from;
      const move = (to: PointerEvent): void => {
        if (!ghost) {
          if (Math.hypot(to.clientX - from.x, to.clientY - from.y) < 8) return;
          ghost = icon(picture, 'skill-ghost');
          document.body.append(ghost);
          button.classList.add('skill-lifted');
          carrying(true);
          hideTip();
        }
        last = { x: to.clientX, y: to.clientY };
        ghost.style.translate = `${to.clientX}px ${to.clientY}px`;
        const under = document.elementFromPoint(to.clientX, to.clientY)?.closest('.skill-slot');
        over = under ? places.findIndex((place) => place === under) : -1;
        places.forEach((place, i) => place.classList.toggle('skill-drop', i === over && over !== at));
      };
      const drop = (): void => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', drop);
        window.removeEventListener('pointercancel', drop);
        if (!ghost) return;
        ghost.remove();
        button.classList.remove('skill-lifted');
        places.forEach((place) => place.classList.remove('skill-drop'));
        setDown = true;
        window.setTimeout(() => (setDown = false), 0);
        // Where both rows lie, measured while the upper one still shows.
        const rows = places.map((place) => place.getBoundingClientRect()).filter((box) => box.width > 0);
        carrying(false);
        if (over === at) return;
        if (over >= 0) swap(at, over);
        else {
          // Let go between two places, or just beside the rows, nothing happens: only well away from the bar a thing leaves it.
          const off = Math.max(Math.min(...rows.map((box) => box.left)) - last.x, last.x - Math.max(...rows.map((box) => box.right)), Math.min(...rows.map((box) => box.top)) - last.y, last.y - Math.max(...rows.map((box) => box.bottom)));
          if (!thing || off < rows[0].height / 2) return;
          carried[at] = null;
        }
        seat();
        keepBar();
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', drop);
      window.addEventListener('pointercancel', drop);
    });
  }
  /** True for the moment after a skill was set down: the click that ends a drag is not a use of it. */
  let setDown = false;
  let known: Set<string> | null = null;
  let down = 0;
  const buttons = MINE.map((skill) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `skill skill-${skill.id}${skill.form ? ` skill-of-${skill.form}` : ''}`;
    const add = (className: string, text: string): HTMLSpanElement => {
      const span = document.createElement('span');
      span.className = className;
      span.textContent = text;
      button.append(span);
      return span;
    };
    // The browser must not start dragging the picture by itself: that ends the press the bar's own carrying goes by.
    button.append(Object.assign(icon(skill.id, 'skill-icon'), { draggable: false }));
    const keyLabel = add('skill-key', skill.key);
    button.setAttribute('aria-label', skill.name);
    // A card says what the skill is (a playtester, 2026-12-30: "i want tool-tips when i hover over my abilities"):
    // what it does, its reach, cast and cooldown, and what it deals or mends right now. Before that only a line
    // of facts showed in the bar.
    describe(button, skill.name, () => [
      skill.does ?? '',
      factsOf(skill).map(tr).join(' · '),
      skill.power[1] > 0 ? `${skill.mends ? 'Heals' : 'Damage'} ${rangeOf(skill)}` : '',
      skill.power[1] > 0 ? practiceLine(skill.id) : '',
    ].filter(Boolean));
    const cool = document.createElement('progress');
    cool.className = 'skill-cool';
    cool.max = 1;
    cool.value = 0;
    button.append(cool);
    button.addEventListener('click', () => {
      if (setDown) return;
      use(skill);
      if (skill === plain() && target) onward = target;
    });
    lifts(button, skill.id, () => placeOf(skill));
    return { skill, button, cool, keyLabel };
  });
  seat();

  /** The two ends of a creature's upright middle, for `under`. */
  const underFoot = new THREE.Vector3(), underHead = new THREE.Vector3();
  function drawFrames(): void {
    if (!target) return host.target(null);
    const kind = KINDS[target.kind];
    host.target({ kind: target.kind, name: target.name, level: levelOfFoe(target), health: Math.max(Math.ceil(target.health), 0), most: kind.health, mood: kind.elite ? 'elite' : kind.tame ? 'tame' : 'foe' });
  }

  /** The first attack carries the picture of the weapon in the hand; with empty hands, and for a druid who is an animal, its own. */
  function firstPicture(): void {
    for (const { skill, button } of buttons) {
      if (skill !== BASIC && !skill.first) continue;
      const picture = button.querySelector<HTMLImageElement>('.skill-icon');
      if (picture) picture.src = icon(wild.beast ? skill.id : (bag.worn.weapon ?? skill.id), 'skill-icon').src;
    }
  }

  function levelChanged(): void {
    // A skill that is not learned yet leaves its place empty. A newly learned one glows for a while.
    const now = new Set(MINE.filter(knows).map((skill) => skill.id));
    for (const { skill, button } of buttons) {
      button.hidden = !now.has(skill.id);
      if (known && now.has(skill.id) && !known.has(skill.id)) {
        button.classList.add('skill-new');
        window.setTimeout(() => button.classList.remove('skill-new'), 12000);
      }
    }
    known = now;
    // What the bag holds may have changed, or a new skill wants the place a thing stood in.
    seatThings();
    firstPicture();
    health = ghost ? 0 : Math.min(Math.max(health, 1), most());
    drawFrames();
  }

  function float(text: string, x: number, y: number, z: number, colour: string): void {
    const sprite = nameplate(text, colour);
    sprite.position.set(x, y, z);
    sprite.scale.multiplyScalar(0.7);
    scene.add(sprite);
    numbers.push({ sprite, left: 1.1 });
  }

  // The creatures are the same for everyone in the round. One player's game leads them (the one who has been
  // here longest); the others show what the leader sends and tell the leader about their hits.
  const MOODS = ['calm', 'angry', 'homing', 'gone'] as const;
  const mine = (): number => host.myId();
  // The game of the lowest id leads the creatures. A game whose page is asleep is passed over: it moves nothing.
  const leads = (): boolean => host.players().every((p) => p.id >= mine() || p.away);
  /** How far a creature is from the player, measured to its body and not to its middle: a large one is reached sooner. */
  const awayFrom = (foe: Foe): number => Math.max(Math.hypot(foe.x - me.x, foe.z - me.z) - girth(foe.kind), 0);
  let sinceSent = 0;

  /**
   * Dungeons (see `DUNGEON_EMPTY`). `stale`: the ones in which something has fallen since they last filled.
   * `emptied`: for how many seconds each has stood without anybody in it. What lies fallen is also written down on
   * the device (`RUN_KEY`, with the moment the player was last inside), so that a lone player's reload does not fill
   * the place again around them; with others in the world the leading game's word counts instead.
   */
  const stale = new Set<ZoneId>();
  const emptied = new Map<ZoneId, number>();
  const RUN_KEY = `glimmerholt.run.${host.storeAs}`;
  let runKept = 0;
  function keepRun(): void {
    const lying = foes.flatMap((foe, i) => (foe.mood === 'gone' && LANDS[zoneAt(foe.home.x)].dungeon ? [i] : []));
    localStorage.setItem(RUN_KEY, JSON.stringify({ at: Date.now(), down: lying }));
  }
  try {
    const run = JSON.parse(localStorage.getItem(RUN_KEY) ?? 'null') as { at?: unknown; down?: unknown } | null;
    if (run && typeof run.at === 'number' && Date.now() - run.at < DUNGEON_EMPTY * 1000 && Array.isArray(run.down)) {
      for (const place of run.down) {
        const foe = typeof place === 'number' ? foes[place] : undefined;
        const land = foe && zoneAt(foe.home.x);
        if (!foe || !land || !LANDS[land].dungeon) continue;
        Object.assign(foe, { mood: 'gone', wait: Infinity, dying: 0, loot: null });
        foe.body.visible = false;
        stale.add(land);
        emptied.set(land, (Date.now() - run.at) / 1000);
      }
    }
  } catch {
    // an unreadable run is simply over
  }

  /**
   * A calm walk under ground: across its chamber, or out into one of the chamber's tunnels, part of the way to the
   * next chamber. Every walk leads through the middle of the chamber first, and the tunnels run straight from
   * middle to middle, so no leg of it crosses rock. False where the creature's home is in no chamber.
   */
  /** The chamber a creature belongs to under ground: the one its home is in, or, for a home in a tunnel, the nearest. */
  function denOf(foe: Foe): Room | undefined {
    const warren = LANDS[zoneAt(foe.home.x)].warren;
    if (!warren) return undefined;
    return warren.roomAt(foe.home.x, foe.home.z) ?? warren.rooms.reduce((best, one) => (Math.hypot(one.x - foe.home.x, one.z - foe.home.z) - one.r < Math.hypot(best.x - foe.home.x, best.z - foe.home.z) - best.r ? one : best));
  }

  /** A creature's level: its own where it has one, else that of the land it lives in; a strong one stands two above. */
  const levelOfFoe = (foe: Foe): number => levelOfKind(foe.kind, zoneAt(foe.home.x));

  /** A hit on a creature, by this player or (on the leader's side) by someone else. */
  /** The gear takes its share: of a blow struck, a bite taken or a fall. What breaks of it is said at once. */
  function scuffed(how: 'strike' | 'bite' | 'fall'): void {
    for (const name of bag.scuff(how)) host.toast(`${tr(name)}: ${tr('broken. A merchant can repair it.')}`);
  }

  function hurt(foe: Foe, amount: number, by = mine()): void {
    if (foe.mood === 'gone') return;
    // A creature that carries the party's mark, or that a druid's paw has rent, is struck harder.
    // And one of a kind the character has felled often: they know where to strike (the bestiary).
    if (by === mine()) amount *= wild.bonus(foes.indexOf(foe)) * (1 + bestiary.edge(foe.kind));
    if (by === mine() && amount > 0) scuffed('strike');
    if (by === mine()) float(String(Math.round(amount)), foe.x, floorAt(KINDS[foe.kind], foe.x, foe.z) + 1.8, foe.z, '#ffe9a8');
    if (!leads()) return host.send({ t: 'hit', foe: foes.indexOf(foe), amount });
    // A training dummy takes the blow and stands: it never turns on anybody and never falls.
    if (KINDS[foe.kind].still) {
      foe.health = Math.max(foe.health - amount, 1);
      foe.flinch = 1;
      return drawFrames();
    }
    foe.health -= amount;
    foe.flinch = 1;
    foe.provoked = true;
    if (foe.mood !== 'angry') {
      foe.mood = 'angry';
      foe.prey = by;
      foe.wait = 0.8;
      rally(foe);
    }
    if (foe.health <= 0) {
      foe.mood = 'gone';
      foe.deaths++;
      felled(foe);
    }
    drawFrames();
  }

  /** What everyone sees and gets when a creature falls: it topples, and those nearby earn experience and can search it. */
  function felled(foe: Foe): void {
    foe.mood = 'gone';
    const fallen = KINDS[foe.kind];
    const land = zoneAt(foe.home.x);
    // In a dungeon nothing comes back by the clock: only the place standing empty brings it back (see `DUNGEON_EMPTY`).
    foe.wait = LANDS[land].dungeon ? Infinity : fallen.wakes ? LYING.quest : fallen.chief ? LYING.chief : (fallen.elite ? LYING.elite : fallen.tame ? LYING.calm : LYING.hostile)[foe.inside ? 'under' : 'sky'];
    if (LANDS[land].dungeon) {
      stale.add(land);
      keepRun();
    }
    foe.dying = DYING;
    if (Math.hypot(foe.x - me.x, foe.z - me.z) < 30) host.cue('thud');
    foe.skinned = false;
    foe.fading = 0;
    foe.lunge = 0;
    foe.body.rotation.x = 0;
    if (target === foe) target = null;
    foe.woes = undefined;
    // It counts for a quest when the player or someone of their party was there. The same name for this fall
    // in every game, so it counts once however many saw it.
    const people = host.players();
    const own = people.find((p) => p.id === mine())?.party ?? 0;
    const there = people.some((p) => (p.id === mine() || (own && p.party === own)) && Math.hypot(foe.x - p.x, foe.z - p.z) <= 45);
    if (there) log.note(KINDS[foe.kind].as ?? foe.kind, `fallen-${foes.indexOf(foe)}-${foe.deaths}`, false);
    // What it carried is one find for everybody: the leading game decides it, tells the others, and whoever takes
    // it has it. Then it is gone for all.
    // A dungeon's keeper surely carries one of its pieces and a full purse.
    // In an ordinary cave, where the keeper is back after ten minutes, its piece is a lucky find (`PRIZE_ODDS`).
    const prizes = fallen.prizes && (LANDS[land].dungeon || Math.random() < PRIZE_ODDS) ? fallen.prizes : undefined;
    if (leads()) foe.loot = prizes ? { coins: 40 + Math.floor(Math.random() * 41), item: prizes[Math.floor(Math.random() * prizes.length)] } : { coins: fallen.prizes ? 12 + Math.floor(Math.random() * 14) : 1 + Math.floor(Math.random() * 3), item: Math.random() < 0.65 ? fallen.spoils : null };
    // Experience is for those who are there and on their feet: whoever lies beaten gets none, though the fall
    // still counts for their quest.
    if (Math.hypot(foe.x - me.x, foe.z - me.z) > 45 || down > 0) return drawFrames();
    // It goes into the bestiary; at a hundred, five hundred and twenty-five hundred of a kind the character knows it better.
    const known = bestiary.slain(foe.kind);
    if (known) {
      host.cue('shimmer');
      host.toast(`${tr(fallen.name)}: ${tr(`you know its kind better now (+${Math.round(known * 100)}% damage)`)}`);
    }
    // A creature teaches less the further the player has outgrown it: a fifth less for every level above its own,
    // and nothing from five levels above.
    const above = log.level - levelOfFoe(foe);
    const xp = Math.round(KINDS[foe.kind].xp * Math.min(Math.max(1 - above / OUTGROWN, 0), 1));
    const before = log.level;
    if (xp > 0) log.gain(xp);
    if (log.level === before) host.toast(xp > 0 ? `${foe.name} slain  +${xp} XP` : `${foe.name} slain: too weak to learn from`);
    drawFrames();
  }

  /** Back on its feet at home. */
  function revive(foe: Foe): void {
    Object.assign(foe, { ...foe.home, tx: foe.home.x, tz: foe.home.z, health: KINDS[foe.kind].health, mood: 'calm', provoked: false, wait: BACK_STILL, fresh: BACK_STILL, loot: null, dying: 0, fading: 0, prey: 0, stroll: null });
    foe.body.rotation.z = 0;
    foe.body.scale.setScalar(1);
    foe.glint.visible = false;
    foe.body.visible = true;
  }

  // Searching a fallen creature opens a small bag with what it carried; each thing is taken with a click.
  let searching: Foe | null = null;
  /** What lies in an opened chest, shown in the same window as a creature's loot; `done` is called once it is empty. */
  let pile: { loot: { coins: number; item: string | null }; done(): void } | null = null;
  /** Everything at once. What does not fit stays, and the window opens on it. */
  function takeAll(loot: { coins: number; item: string | null }): void {
    bag.earn(loot.coins);
    loot.coins = 0;
    if (loot.item && bag.add(loot.item)) loot.item = null;
    if (loot.item) host.toast('I have no more space.');
  }
  /**
   * Takes the coins or the piece a fallen creature carries. A creature's loot is one for everybody, kept by the
   * leading game: there it is handed out at once; from any other game it is asked for, and comes with the answer
   * (`gave`, `gaveitem` in `act`), so two players reaching for the same thing cannot both get it.
   */
  function takeFrom(foe: Foe, what: 'coins' | 'item'): void {
    const loot = foe.loot;
    if (!loot || (what === 'coins' ? loot.coins <= 0 : !loot.item)) return;
    if (!leads()) return host.send({ t: 'act', kind: what === 'coins' ? 'takecoins' : 'takeitem', foe: foes.indexOf(foe) });
    if (what === 'coins') {
      bag.earn(loot.coins);
      loot.coins = 0;
    } else if (loot.item && bag.add(loot.item)) {
      bestiary.found(foe.kind, loot.item);
      taken(loot.item);
      loot.item = null;
    } else return host.toast('I have no more space.');
    host.loot();
    if (searching === foe) drawLoot();
  }

  /**
   * A thing that came off a fallen creature into the bag counts for a running quest that asks for it (a goal
   * `got:<item>`: the Tangle's chitin plates and venom sacs), each piece once and for this player alone.
   */
  let takings = 0;
  const taken = (item: string): void => void log.note(`got:${item}`, `loot-${Date.now()}-${takings++}`, false);

  /** Searches a fallen creature that lies within reach: its loot window opens, or with `all` everything is taken at once. */
  function searchFoe(foe: Foe, all: boolean): void {
    if (!foe.loot) return;
    searching = foe;
    pile = null;
    const { pelt, cloth } = KINDS[foe.kind];
    if ((pelt || cloth) && !foe.skinned) {
      foe.skinned = true;
      if (pelt) host.searched(pelt);
      if (cloth) host.rags(cloth);
      for (const thing of [pelt, cloth]) if (thing) bestiary.found(foe.kind, thing);
    }
    if (all) {
      takeFrom(foe, 'coins');
      takeFrom(foe, 'item');
    }
    host.loot();
    drawLoot();
  }

  function drawLoot(): void {
    const foe = searching;
    const loot = foe ? foe.loot : pile?.loot;
    const panel = byId('loot');
    if (!loot || (loot.coins <= 0 && !loot.item)) {
      if (foe && loot) foe.loot = null;
      if (!foe && loot) pile?.done();
      searching = null;
      pile = null;
      panel.hidden = true;
      return;
    }
    const tile = (picture: string, count: number, label: string, take: () => void): HTMLButtonElement => {
      const made = document.createElement('button');
      made.type = 'button';
      made.className = 'tile';
      made.setAttribute('aria-label', label);
      made.append(icon(picture, 'tile-icon'));
      if (count > 1) {
        const number = document.createElement('span');
        number.className = 'tile-count';
        number.textContent = String(count);
        made.append(number);
      }
      made.addEventListener('click', take);
      return made;
    };
    const tiles: HTMLElement[] = [];
    if (loot.coins > 0) {
      // Coins of one metal show as that coin with their number; a mixed sum is a purse, told as coins once it is taken.
      const metal = COINS.find((coin) => loot.coins % coin.worth === 0 && loot.coins / coin.worth < 100);
      tiles.push(tile(metal ? metal.art : 'coin-purse', metal ? loot.coins / metal.worth : 1, tr(`${loot.coins} glimmer`), () => {
        if (foe) return takeFrom(foe, 'coins');
        bag.earn(loot.coins);
        loot.coins = 0;
        host.loot();
        drawLoot();
      }));
    }
    const item = loot.item;
    if (item) {
      const found = showQuality(tile(item, 1, tr(ITEMS[item].name), () => {
        if (foe) return takeFrom(foe, 'item');
        if (!bag.add(item)) return host.toast('Your bag is full. Make room first.');
        loot.item = null;
        host.loot();
        drawLoot();
      }), item);
      describeItem(found, item, () => [...itemFacts(item), 'Click to take it.']);
      tiles.push(found);
    }
    byId('loot-tiles').replaceChildren(...tiles);
    panel.hidden = false;
  }
  byId('loot-close').addEventListener('click', () => {
    searching = null;
    pile = null;
    byId('loot').hidden = true;
  });

  /** A creature's bite lands on this player, or goes wide when `amount` is 0. */
  function bitten(amount: number): void {
    if (down > 0 || ghost) return;
    if (amount <= 0) {
      host.miss();
      wild.missed();
      float(tr('Miss'), me.x, groundHeight(me.x, me.z) + 2.3, me.z, '#d9e2e6');
      return;
    }
    // A warrior's hide turns a quarter of every blow; a shield wall turns most of it. Then a druid's part: their
    // own hide, and whatever a druid of the party takes over (all of it after a leap: then nothing lands here).
    // Practised defence turns a share of every blow as well: one percent for each of its levels.
    const lands = wild.takes(amount * (calling === 1 ? 0.75 : 1) * (guarded > 0 ? 0.35 : 1) * (1 - practice.turned));
    if (lands <= 0) return float(tr('Shielded'), me.x, groundHeight(me.x, me.z) + 2.3, me.z, '#c8f0a8');
    amount = Math.max(Math.round(lands), 1);
    health -= amount;
    host.hit(0.55);
    host.hurt();
    host.strike('flinch');
    float(String(Math.round(amount)), me.x, groundHeight(me.x, me.z) + 2.3, me.z, '#ff9a8a');
    scuffed('bite');
    drilled(DEFENCE);
    if (health <= 0) fall();
    drawFrames();
  }

  /** Health given back, by oneself or by a priest of the party. */
  function mendBy(amount: number): void {
    // No spell of mending reaches a spirit.
    if (ghost || down > 0) return;
    health = Math.min(health + amount, most());
    float(`+${Math.round(amount)}`, me.x, groundHeight(me.x, me.z) + 2.4, me.z, '#b6f5a8');
    drawFrames();
  }

  /** What a skill does beyond damage or mending, whoever used it. What concerns creatures only counts on the leading game. */
  /**
   * Says to every game that a boon has been laid (Antonia, 2026-12-30: "there should be a sound, and ... a little
   * particle effect on each member of the party that received it ... the icon ... floating above their heads"):
   * the skill or the thing of the bag it came from, and the one player it went to where it is for one.
   */
  function announce(from: string, to?: number): void {
    host.send({ t: 'act', kind: 'boon', skill: from, foe: to });
    act(mine(), 'boon', to, undefined, from);
  }

  /** Lays a sign on a creature for what a skill has done to it (`WOES`); `skill` names the skill, for its icon and, where the hurt lingers, its name. */
  function ail(foe: Foe, kind: string, skill?: string): void {
    const woe = WOES[kind];
    if (!woe || foe.mood === 'gone') return;
    const from = SKILLS.find((one) => one.id === skill);
    (foe.woes ??= new Map()).set(woe.as, { id: woe.as, icon: from?.id ?? woe.icon, name: kind === 'poison' && from ? from.name : woe.name, does: woe.does, left: woe.lasts });
  }

  function act(from: number, kind: string, index: number | undefined, amount: number | undefined, piece?: string): void {
    const people = host.players();
    const who = people.find((p) => p.id === from);
    const own = people.find((p) => p.id === mine())?.party ?? 0;
    const mate = from === mine() || (who !== undefined && own !== 0 && who.party === own && Math.hypot(who.x - me.x, who.z - me.z) < 20);
    const foe = index === undefined ? undefined : foes[index];
    if (wild.act(from, kind, index, amount, mate)) return;
    // A boon shows on whoever it reaches: the one it was sent to, the caster and all of the caster's party near them
    // where it is for a party, else the caster alone.
    if (kind === 'boon') {
      const skill = SKILLS.find((one) => one.id === piece);
      if (!who || !piece || (!skill && !(piece in ITEMS))) return;
      const wide = !!skill && (skill.aims === 'your party' || skill.effect === 'bless');
      const reached = index !== undefined ? [index] : wide ? people.filter((p) => p.id === from || (who.party !== 0 && p.party === who.party && Math.hypot(p.x - who.x, p.z - who.z) < 20)).map((p) => p.id) : [from];
      return host.booned(reached.filter((id) => people.some((p) => p.id === id)), piece, skill?.colour ?? '#ffe9a8', wide ? from : undefined);
    }
    // What is laid on a creature shows under its frame in every game: a taunt on all it reaches, anything else on the one.
    if (kind === 'taunt' && who) {
      for (const one of foes) if (Math.hypot(one.x - who.x, one.z - who.z) < 14) ail(one, kind, piece);
    } else if (foe) ail(foe, kind, piece);
    // A creature's loot, asked for and handed out. The asking is heard by the leading game only.
    if (kind === 'takecoins' || kind === 'takeitem' || kind === 'putback') {
      if (!leads() || !foe) return;
      if (kind === 'putback') foe.loot = { coins: foe.loot?.coins ?? 0, item: piece && carriedBy(foe.kind).includes(piece) ? piece : KINDS[foe.kind].spoils };
      else if (kind === 'takecoins' && foe.loot && foe.loot.coins > 0) {
        // Who gets it travels where a creature's number usually does; the creature it came from needs no telling.
        host.send({ t: 'act', kind: 'gave', foe: from, amount: foe.loot.coins });
        foe.loot.coins = 0;
      } else if (kind === 'takeitem' && foe.loot?.item) {
        host.send({ t: 'act', kind: 'gaveitem', foe: from, skill: foe.loot.item, amount: index });
        foe.loot.item = null;
      }
      if (searching === foe) drawLoot();
      return;
    }
    if (kind === 'gave' || kind === 'gaveitem') {
      if (index !== mine()) return;
      if (kind === 'gave') bag.earn(amount ?? 0);
      else if (!piece || !(piece in ITEMS)) return;
      else if (!bag.add(piece)) {
        // No room after all: it goes back onto the creature for whoever has.
        host.toast('I have no more space.');
        return host.send({ t: 'act', kind: 'putback', foe: amount, skill: piece });
      }
      if (kind === 'gaveitem' && piece && searching) bestiary.found(searching.kind, piece);
      if (kind === 'gaveitem' && piece) taken(piece);
      return host.loot();
    }
    if (kind === 'mendone' || kind === 'mendall') {
      // Everyone who stands by sees whom the mending reached: the one it was sent to, or the caster and all of
      // the caster's party near them.
      const reached = kind === 'mendone' ? (index === undefined ? [] : [index])
        : who ? people.filter((p) => p.id === from || (who.party !== 0 && p.party === who.party && Math.hypot(p.x - who.x, p.z - who.z) < 20)).map((p) => p.id) : [];
      host.mended(reached);
      if (amount && mate && (kind === 'mendone' ? index === mine() : from !== mine())) mendBy(amount);
    } else if (kind === 'bless' && mate) {
      blessed = Math.max(blessed, 60);
      if (from !== mine()) host.toast('A blessing settles on you');
    } else if (kind === 'hide') {
      veiled.set(from, 8);
      if (from === mine()) unseen = 8;
      // Whatever was after them loses them and goes home.
      if (leads()) for (const one of foes) if (one.prey === from && one.mood === 'angry') one.mood = 'homing';
    } else if (kind === 'show') veiled.delete(from);
    else if (!leads()) return;
    else if (kind === 'taunt' && who) {
      for (const one of foes) if (one.mood !== 'gone' && Math.hypot(one.x - who.x, one.z - who.z) < 14) Object.assign(one, { taunt: { by: from, left: WOES.taunt.lasts }, roused: false });
    } else if (kind === 'draw' && foe) Object.assign(foe, { taunt: { by: from, left: WOES.draw.lasts }, roused: false });
    else if (kind === 'stun' && foe) foe.stun = WOES.stun.lasts;
    else if (kind === 'daze' && foe) foe.stun = Math.max(foe.stun, WOES.daze.lasts);
    else if (kind === 'slow' && foe) foe.slow = WOES.slow.lasts;
    else if (kind === 'poison' && foe && amount) foe.poison = { by: from, left: WOES.poison.lasts, tick: 1, amount: amount * 0.5 };
  }

  function release(skill: Skill, spot: { x: number; z: number } | null = null): void {
    // Nature's Vigor shortens the pause after a skill; a howl, a mark on the creature and the spirit bear bring the plain attack back sooner.
    globalWait = GLOBAL_COOLDOWN * wild.pause;
    host.cast(skill.id);
    if (skill.cooldown) cooling.set(skill.id, skill.cooldown / (skill === plain() ? wild.quick(target ? foes.indexOf(target) : -1) : 1));
    // A druid's skill takes its shape first; what needs a weapon in the hand needs the druid's own.
    wild.shift(skill.form ?? (skill.needs ? 'natural' : undefined));
    // Worked on a quest thing, not on a creature: the move is made and that is all (the host counts it in `cast`).
    if (spot) {
      host.strike(skill.range < 5 ? 'swing' : 'throw');
      if (skill.effect === 'slow') host.cue('frost');
      return;
    }
    let amount = between(skill.power) * strength() * (1 + practice.bonus(skill.id));
    // What a druid does for themselves or their party touches no creature.
    const went = wild.release(skill);
    if (went !== false) {
      announce(skill.id, typeof went === 'number' ? went : undefined);
      return host.strike('self');
    }
    if (skill.mends) {
      host.strike('self');
      drilled(skill.id);
      // A priest's Heal goes to whoever of the party is worst off; the Circle goes to all of them.
      const people = host.players();
      const own = people.find((p) => p.id === mine())?.party ?? 0;
      const mates = people.filter((p) => p.id !== mine() && own && p.party === own && p.hp > 0 && Math.hypot(p.x - me.x, p.z - me.z) < 20);
      const worst = mates.sort((a, b) => a.hp - b.hp)[0];
      if (skill.effect === 'friend' && worst && worst.hp < health / most()) {
        host.mended([worst.id]);
        return host.send({ t: 'act', kind: 'mendone', foe: worst.id, amount });
      }
      // The others are told as well when someone mends only themselves, so they see its light: a mending sent to
      // the caster's own number heals nobody else.
      host.send(skill.effect === 'party' ? { t: 'act', kind: 'mendall', amount } : { t: 'act', kind: 'mendone', foe: mine(), amount });
      host.mended(skill.effect === 'party' ? [mine(), ...mates.map((p) => p.id)] : [mine()]);
      mendBy(amount);
      return;
    }
    if (skill.effect === 'dash') {
      host.cue('whoosh');
      fleet = FLEET.lasts;
      return host.toast('You run like the wind');
    }
    if (skill.effect === 'taunt' || skill.effect === 'vanish' || skill.effect === 'bless' || skill.effect === 'guard') {
      host.strike('self');
      // A druid's taunt is the bear's own roar.
      if (skill.effect === 'taunt' || skill.effect === 'vanish') host.cue(skill.effect === 'taunt' ? (skill.form === 'bear' ? 'druid-roar' : 'roar') : 'whoosh');
      // A blessing and a ward are boons: seen and heard as such, by everyone near.
      else announce(skill.id);
      if (skill.effect === 'guard') guarded = 6;
      else {
        const kind = skill.effect === 'vanish' ? 'hide' : skill.effect;
        host.send({ t: 'act', kind, skill: skill.id });
        act(mine(), kind, undefined, undefined, skill.id);
      }
      host.toast(skill.effect === 'taunt' ? 'They all turn on you!' : skill.effect === 'vanish' ? 'You fade from sight' : skill.effect === 'bless' ? 'A blessing settles on you' : 'You raise your guard');
      return;
    }
    const foe = target;
    if (!foe) return;
    amount *= wild.blow();
    // Out of hiding, the first blow lands twice as hard; so does a backstab on a creature that is busy with someone else.
    if (unseen > 0) {
      amount *= 2;
      unseen = 0;
      host.send({ t: 'act', kind: 'show' });
      act(mine(), 'show', undefined, undefined);
    }
    if (skill.effect === 'backstab' && foe.prey !== mine()) amount *= 2;
    host.strike(skill.range < 5 ? 'swing' : skill.id === 'arrow' ? 'loose' : 'throw');
    if (skill.effect === 'whirl' || skill.effect === 'swipe') {
      host.hit(1);
      // All round, or (a wolf's claws) only what stands in front.
      const [ahead, across] = [Math.sin(me.ry), Math.cos(me.ry)];
      const struck = foes.filter((one) => one.mood !== 'gone' && awayFrom(one) < 4.2 && (skill.effect === 'whirl' || ((one.x - me.x) * ahead + (one.z - me.z) * across) / Math.max(Math.hypot(one.x - me.x, one.z - me.z), 0.01) > DRUID_RULES.claws.wide));
      for (const one of struck) hurt(one, amount);
      // One sweep practises the skill once for each creature it caught, three at most.
      if (struck.length) drilled(skill.id, Math.min(struck.length, 3), struck[0]);
      wild.mark(struck.map((one) => foes.indexOf(one)));
      return;
    }
    // A bear's paw dazes, and rends the hide for everybody.
    if (skill.effect === 'crush') {
      for (const kind of ['daze', 'rend']) {
        host.send({ t: 'act', kind, foe: foes.indexOf(foe) });
        act(mine(), kind, foes.indexOf(foe), undefined);
      }
    }
    if (skill.effect === 'slow') host.cue('frost');
    if (skill.effect === 'stun' || skill.effect === 'slow' || skill.effect === 'poison' || skill.effect === 'draw') {
      host.send({ t: 'act', kind: skill.effect, foe: foes.indexOf(foe), amount, skill: skill.id });
      act(mine(), skill.effect, foes.indexOf(foe), amount, skill.id);
    }
    if (skill.range < 5) {
      if (Math.random() < PLAYER_MISS) {
        host.miss();
        float(tr('Miss'), foe.x, floorAt(KINDS[foe.kind], foe.x, foe.z) + 1.8, foe.z, '#d9e2e6');
        // A swing that misses still wakes the creature up.
        if (foe.mood === 'calm') foe.mood = 'angry';
        return;
      }
      host.hit(1);
      hurt(foe, amount);
      drilled(skill.id, 1, foe);
      wild.mark([foes.indexOf(foe)]);
      return;
    }
    host.send({ t: 'act', kind: 'shot', foe: foes.indexOf(foe), skill: skill.id });
    launch(me.x, me.z, foe, skill, amount);
    drilled(skill.id, 1, foe);
  }

  /** How loud something another player does is heard here, by how far off it happens: half as loud at their side, silent beyond `HEARD` metres. */
  const HEARD = 28;
  const heard = (x: number, z: number): number => 0.5 * Math.max(1 - Math.hypot(x - me.x, z - me.z) / HEARD, 0) ** 2;

  /** A spell or an arrow on its way to a creature. One that only shows another player's shot carries no damage. */
  function launch(x: number, z: number, foe: Foe, skill: Skill, amount: number): void {
    // An arrow is a thin shaft that points where it flies; the spells are balls of light.
    const shaft = skill.id === 'arrow';
    // The player's own shot is heard in full. Another's is heard from where they stand: fainter with every
    // step between, and not at all from further off than `HEARD`.
    const loud = amount > 0 ? 1 : heard(x, z);
    if (shaft && loud > 0) host.arrow(loud);
    if (skill.id === 'flare' && loud > 0) host.fire(loud);
    const orb = new THREE.Mesh(
      shaft ? shaftShape() : new THREE.SphereGeometry(skill.id === 'flare' ? 0.3 : 0.17, 8, 6),
      new THREE.MeshStandardMaterial({ color: shaft ? '#7a5a3a' : '#101010', emissive: skill.colour, emissiveIntensity: shaft ? 0.5 : 4 }),
    );
    orb.position.set(x, groundHeight(x, z) + 1.4, z);
    orb.userData.amount = amount;
    scene.add(orb);
    shots.push({ orb, foe, skill });
  }

  function nearest(reach: number): Foe | null {
    let best: Foe | null = null;
    let bestGap = reach;
    for (const foe of foes) {
      const gap = Math.hypot(foe.x - me.x, foe.z - me.z);
      if (foe.mood !== 'gone' && gap < bestGap) {
        best = foe;
        bestGap = gap;
      }
    }
    return best;
  }

  /** Uses a skill. `quiet` is the plain attack going on by itself: where it cannot strike, it says nothing and waits. */
  function use(skill: Skill, quiet = false): void {
    if (!knows(skill) || down > 0) return;
    if (ghost) return quiet ? undefined : host.toast('A spirit can do nothing but walk.');
    // A druid who stands as a tree strikes nothing; the same skill again lets go of the ground.
    if (wild.rooted) {
      if (skill.effect === 'roots') wild.uproot();
      else if (!quiet) host.toast('You stand rooted. Deep Roots again lets go.');
      return;
    }
    if (casting || globalWait > 0 || (cooling.get(skill.id) ?? 0) > 0) {
      // Asked for in the short pause after another skill: it is kept, and comes as soon as the pause is over.
      if (!quiet && !casting && (cooling.get(skill.id) ?? 0) <= globalWait) next = skill;
      else if (!quiet) host.toast('Not ready yet');
      return;
    }
    const unfit = quiet ? null : wild.cannot(skill);
    if (unfit) {
      host.fail();
      return host.toast(unfit);
    }
    // What is done to oneself or to everything around needs no target.
    const aimed = !skill.mends && skill.range > 0;
    // A quest thing that waits for this very skill, right here, takes it: unless a creature is chosen and in reach.
    const spot = aimed && !quiet && !(target && awayFrom(target) <= skill.range) ? host.riteSpot(skill.id) : null;
    if (spot) me.ry = Math.atan2(spot.x - me.x, spot.z - me.z);
    if (aimed && !spot) {
      if (!quiet) target ??= nearest(26);
      if (!target) {
        if (quiet) return;
        host.fail();
        return host.toast('Nothing to fight here');
      }
      // Out of reach: nothing happens but a sound and a word. The player decides whether to go closer.
      if (awayFrom(target) > skill.range) {
        if (quiet) return;
        host.tooFar();
        return host.toast('Too far away');
      }
      me.ry = Math.atan2(target.x - me.x, target.z - me.z);
    }
    if (skill.cast > 0) {
      if (me.moving) return quiet ? undefined : host.toast('Stand still to cast');
      // A howl and the spirit bear make a spell quicker to draw up.
      const whole = skill.cast / wild.swift;
      casting = { skill, left: whole, whole, spot };
      byId('cast-name').textContent = tr(skill.name);
      byId('cast').hidden = false;
    } else {
      release(skill, spot);
    }
    drawFrames();
  }

  function stopCast(done: boolean): void {
    if (!casting) return;
    const { skill, spot } = casting;
    casting = null;
    byId('cast').hidden = true;
    if (!done) return;
    if (!spot && !skill.mends && skill.range > 0 && (!target || awayFrom(target) > skill.range * 1.25)) return host.toast('Your target got away');
    release(skill, spot);
  }

  /** Beaten: the player lies down where they stand, the creatures go home. */
  function fall(): void {
    health = 0;
    down = DOWN;
    scuffed('fall');
    target = null;
    onward = null;
    next = null;
    stopCast(false);
    wild.fallen();
    // Whatever was after this player lets go; the leading game sees the health at nothing and sends them home.
    host.fallen();
    drawFrames();
  }

  function wake(): void {
    const { at, ry, line, spirit } = host.wakeSpot();
    // Where there is a graveyard to rise at, the player goes on as a spirit and lives again only at the body.
    ghost = spirit === true;
    health = ghost ? 0 : most();
    if (at) Object.assign(me, { x: at[0], z: at[1], ry: ry ?? Math.PI });
    host.woke();
    host.toast(line);
    drawFrames();
  }

  byId('frames').hidden = false;
  bar.hidden = false;
  levelChanged();

  return {
    foes,
    get casting() {
      return casting !== null;
    },
    get bossFight() {
      // A strong creature in a fight close by, whoever it is after: the whole party hears its music.
      return foes.some((foe) => KINDS[foe.kind].elite && foe.mood === 'angry' && Math.hypot(foe.x - me.x, foe.z - me.z) < 45);
    },
    get fighting() {
      return inFight;
    },
    get channel() {
      if (!casting) return null;
      // What is cast on the caster or their party is drawn up with raised hands; what flies at a creature is gathered.
      return casting.skill.id === 'arrow' ? 'bow' : casting.skill.mends || casting.skill.range === 0 ? 'self' : 'spell';
    },
    get channelSkill() {
      return casting?.skill.id;
    },
    get fallen() {
      return down > 0;
    },
    get spirit() {
      return ghost;
    },
    get form() {
      return wild.form;
    },
    forms: () => ['natural', ...new Set(MINE.filter((skill) => knows(skill) && (skill.form === 'bear' || skill.form === 'wolf')).map((skill) => skill.form as Form))],
    shift: (form) => wild.shift(form, true),
    get pace() {
      return fleet > 0 ? Math.max(wild.pace, Math.min(wild.pace * FLEET.faster, FLEET.most)) : wild.pace;
    },
    boons: () => wild.boons(),
    woes: () => (target && target.mood !== 'gone' ? [...wild.woes(foes.indexOf(target)), ...(target.woes?.values() ?? [])] : []),
    haunt() {
      ghost = true;
      health = 0;
      target = null;
      onward = null;
      next = null;
      drawFrames();
    },
    rise(share) {
      if (!ghost) return;
      ghost = false;
      health = Math.max(Math.round(most() * share), 1);
      calmFor = 0;
      drawFrames();
    },
    get vitals() {
      return { health, most: most() };
    },
    foesFrom(list) {
      if (leads()) return;
      // Each row names its creature first: the leader only speaks about those in a land where somebody is.
      list.forEach((row) => {
        const foe = foes[row[0]];
        if (!foe || row.length < 12) return;
        const [, x, z, hp, mood, prey, bites, biteTo, biteAmount, deaths, coins, piece] = row;
        // What a fallen creature still carries is the leader's to say.
        const carried = (): void => {
          const had = foe.loot ? `${foe.loot.coins}/${foe.loot.item}` : '';
          foe.loot = MOODS[mood] === 'gone' && (coins > 0 || piece) ? { coins, item: piece ? (carriedBy(foe.kind)[piece - 1] ?? KINDS[foe.kind].spoils) : null } : null;
          if (searching === foe && had !== (foe.loot ? `${foe.loot.coins}/${foe.loot.item}` : '')) drawLoot();
        };
        const was = foe.mood;
        const now = MOODS[mood] ?? 'calm';
        if (hp < foe.health) foe.flinch = 1;
        Object.assign(foe, { tx: x, tz: z, health: hp, prey });
        if (!foe.heard) {
          foe.heard = true;
          // The first word from the leader: take the state as it is, without acting anything out.
          Object.assign(foe, { x, z, mood: now, bites, deaths });
          foe.body.visible = now !== 'gone';
          carried();
          return;
        }
        foe.deaths = deaths;
        if (now === 'gone') {
          if (was !== 'gone') felled(foe);
        } else {
          if (was === 'gone') {
            revive(foe);
            Object.assign(foe, { x, z, tx: x, tz: z });
          }
          foe.mood = now;
        }
        carried();
        if (bites > foe.bites) {
          foe.bites = bites;
          foe.lunge = LUNGE;
          if (Math.hypot(foe.x - me.x, foe.z - me.z) < 20) host.cue(KINDS[foe.kind].voice ?? 'growl');
          if (KINDS[foe.kind].shoots) loose(foe, biteTo);
          if (biteTo === mine()) bitten(biteAmount);
        }
      });
    },
    shotFrom(x, z, index, id) {
      const foe = foes[index];
      const skill = SKILLS.find((s) => s.id === id);
      if (foe && skill && foe.mood !== 'gone') launch(x, z, foe, skill, 0);
    },
    actFrom(from, kind, index, amount, skill) {
      act(from, kind, index, amount, skill);
    },
    get hidden() {
      return unseen > 0;
    },
    unseenIs: (id) => (id === mine() ? unseen > 0 : veiled.has(id)),
    hitFrom(index, amount, from) {
      const foe = foes[index];
      if (foe && leads() && amount > 0 && amount < 500) hurt(foe, amount, from);
      // A blow of nothing is a call: someone else hunts for a creature that only wakes for its quest.
      else if (foe && leads() && amount === 0 && KINDS[foe.kind].wakes && foe.mood === 'gone' && foe.dying <= 0 && foe.wait <= 0) revive(foe);
    },
    standing(zone) {
      const there = foes.filter((foe) => zoneAt(foe.home.x) === zone && !KINDS[foe.kind].wakes);
      return { up: there.filter((foe) => foe.mood !== 'gone').length, all: there.length };
    },
    keep() {
      const stirred = foes.flatMap((foe, i): FightKept['foes'] => {
        const hunting = foe.mood === 'angry' && foe.prey === mine();
        if (foe.mood === 'gone' || foe.dying > 0 || (!hunting && foe.health >= KINDS[foe.kind].health)) return [];
        return [[i, Math.round(foe.x * 10) / 10, Math.round(foe.z * 10) / 10, Math.round(foe.health), hunting]];
      });
      return { health: Math.round(health), foes: stirred };
    },
    resume(kept) {
      if (kept.health > 0) health = Math.min(kept.health, most());
      for (const [i, x, z, left, hunting] of kept.foes) {
        const foe = foes[i];
        if (!foe || foe.mood === 'gone' || left <= 0) continue;
        Object.assign(foe, { x, z, tx: x, tz: z, health: Math.min(left, KINDS[foe.kind].health), stroll: null });
        if (hunting) Object.assign(foe, { mood: 'angry', prey: mine(), wait: 1.2 });
      }
    },
    aim(eye, forward) {
      // Within about twenty degrees of the middle of the view. The creature already chosen has a small lead, so
      // the choice does not flicker between two that stand side by side.
      let best: Foe | null = null;
      let most = 0.94;
      for (const foe of foes) {
        if (foe.mood === 'gone' || !foe.body.visible || Math.hypot(foe.x - me.x, foe.z - me.z) > 32) continue;
        const [dx, dy, dz] = [foe.x - eye.x, floorAt(KINDS[foe.kind], foe.x, foe.z) + 0.8 - eye.y, foe.z - eye.z];
        const along = (dx * forward.x + dy * forward.y + dz * forward.z) / Math.hypot(dx, dy, dz) + (foe === target ? 0.015 : 0);
        if (along > most) [best, most] = [foe, along];
      }
      if (best && best !== target) {
        target = best;
        drawFrames();
      }
    },
    searchNearest(all) {
      const near = foes
        .filter((foe) => foe.body.visible && !!foe.loot && Math.hypot(foe.x - me.x, foe.z - me.z) <= LOOT_REACH)
        .sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0];
      if (!near) return false;
      searchFoe(near, all);
      return true;
    },
    search(loot, all, done) {
      searching = null;
      pile = { loot, done };
      if (all) takeAll(loot);
      host.loot();
      drawLoot();
    },
    closeLoot() {
      if (!searching && !pile) return false;
      searching = null;
      pile = null;
      byId('loot').hidden = true;
      return true;
    },
    book() {
      return MINE.map((skill) => ({
        skill,
        key: keyOf(placeOf(skill)),
        known: knows(skill),
        facts: factsOf(skill),
        power: rangeOf(skill),
        practice: skill.power[1] > 0 ? practiceLine(skill.id) : '',
      }));
    },
    beasts() {
      return bestiary.kinds().filter((kind) => kind in KINDS).map((kind) => {
        const of = KINDS[kind as Kind];
        const page = bestiary.page(kind) ?? { slain: 0, seen: [] };
        const carries = [...new Set([of.spoils, ...(of.prizes ?? []), ...(of.pelt ? [of.pelt] : []), ...(of.cloth ? [of.cloth] : [])])].filter((item) => item in ITEMS);
        return { kind, name: of.name, slain: page.slain, edge: bestiary.edge(kind), next: bestiary.next(kind) ?? null, drops: carries.map((item) => ({ item, seen: page.seen.includes(item) })) };
      });
    },
    tally() {
      // Deer and hares: the creatures nobody has to bring down.
      const GENTLE = ['stag', 'hare', 'deer', 'snowhare', 'fellstag'];
      const levels = practice.levels();
      const fought = { kinds: 0, slain: 0, most: 0, bosses: 0, chiefs: 0, harmless: 0 };
      for (const kind of bestiary.kinds()) {
        const [of, count] = [KINDS[kind as Kind], bestiary.page(kind)?.slain ?? 0];
        if (!of || count <= 0) continue;
        fought.kinds++;
        fought.slain += count;
        fought.most = Math.max(fought.most, count);
        if (of.elite) fought.bosses += count;
        if (of.chief) fought.chiefs++;
        if (GENTLE.includes(kind)) fought.harmless += count;
      }
      return {
        practice: levels.reduce((sum, [, level]) => sum + level, 0),
        drilled: Math.max(0, ...levels.filter(([id]) => id !== DEFENCE).map(([, level]) => level)),
        defence: practice.of(DEFENCE).level,
        ...fought,
        beasts: bestiary.points,
      };
    },
    levelChanged,
    eat(amount) {
      if (ghost || down > 0) return false;
      if (inFight) {
        host.toast('You cannot eat while something is after you');
        return false;
      }
      if (health >= most()) {
        host.toast('You are in full health');
        return false;
      }
      meal = amount;
      mealRate = amount / MEAL_SECONDS;
      host.toast('You sit down to eat');
      return true;
    },
    numbers() {
      const base: [string, string][] = [
        ['Level', String(log.level)],
        ['Health', `${Math.ceil(health)} / ${most()}`],
        ['Might', `+${Math.round((strength() - 1) * 100)}%`],
        ['Defence', `-${Math.round(practice.turned * 100)}%`],
      ];
      const skills: [string, string][] = MINE.filter((skill) => knows(skill) && skill.power[1] > 0).map((skill) => [
        skill.name,
        rangeOf(skill),
      ]);
      return { base, skills };
    },
    apply(id) {
      const item = ITEMS[id];
      if (down > 0 || ghost || !item?.effect) return false;
      if (item.kind === 'scroll' || item.kind === 'tonic') {
        // A scroll is read with raised hands; an elixir is simply drunk.
        const drunk = item.kind === 'tonic';
        if (!drunk) host.strike('self');
        announce(id);
        if (item.effect === 'guard') guarded = Math.max(guarded, item.power ?? 6);
        else blessed = Math.max(blessed, item.power ?? 60);
        host.toast(item.effect === 'guard' ? (drunk ? 'Your skin turns hard as bark' : 'A ward closes round you') : drunk ? 'Strength runs through you' : 'A blessing settles on you');
        return true;
      }
      const foe = target;
      if (!foe || foe.mood === 'gone') {
        host.toast('Choose a creature first');
        return false;
      }
      if (Math.hypot(foe.x - me.x, foe.z - me.z) > THROWN) {
        host.toast('Too far away');
        return false;
      }
      me.ry = Math.atan2(foe.x - me.x, foe.z - me.z);
      host.strike('throw');
      host.cue('thud');
      if (item.effect === 'burn') hurt(foe, item.power ?? 0);
      else {
        // A snare or a flash does no harm, but the creature knows who threw it.
        host.send({ t: 'act', kind: item.effect, foe: foes.indexOf(foe) });
        act(mine(), item.effect, foes.indexOf(foe), undefined);
        hurt(foe, 1);
      }
      return true;
    },
    mend(amount) {
      if (ghost || down > 0 || health >= most()) return false;
      health = Math.min(health + amount, most());
      float(`+${Math.round(amount)}`, me.x, groundHeight(me.x, me.z) + 2.4, me.z, '#b6f5a8');
      drawFrames();
      return true;
    },
    key(key) {
      // A number key uses whatever stands in that place of the bar's lower row; with Shift held (`shift1` …) of the upper.
      const upper = /^shift[1-8]$/.test(key);
      const at = upper ? Number(key.slice(5)) - 1 + BAR_ROW : /^[1-8]$/.test(key) ? Number(key) - 1 : NaN;
      const skill = Number.isInteger(at) ? MINE.find((one) => placeOf(one) === at && knows(one)) : undefined;
      if (skill) {
        use(skill);
        // The plain attack, once chosen, stays on.
        if (skill === plain() && target) onward = target;
        return true;
      }
      // Or the thing from the bag that stands there.
      const thing = Number.isInteger(at) ? carried[at] : null;
      if (thing) {
        standsFor(thing)?.use();
        return true;
      }
      if (key === 'tab') {
        const alive = foes.filter((f) => f.mood !== 'gone' && Math.hypot(f.x - me.x, f.z - me.z) < 32).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z));
        target = alive.length ? alive[(alive.indexOf(target as Foe) + 1) % alive.length] : null;
        drawFrames();
        return true;
      }
      if (key === 'escape' && (target || casting)) {
        stopCast(false);
        target = null;
        onward = null;
        next = null;
        drawFrames();
        return true;
      }
      return false;
    },
    // Both of these run with every move of the pointer, and testing a ray against a creature's skin is costly
    // (some twenty milliseconds for a figure that is a person). So a fallen one is only tested when the ray passes
    // within its own length of where it lies, and a living one is not tested at all: the ray has to pass through its upright middle,
    // a column as wide as half its shadow from its feet to under its name. Of several, the nearest to the eye.
    carries: (ray) => foes.some((f) => f.body.visible && !!f.loot && ray.ray.distanceSqToPoint(underFoot.set(f.x, floorAt(KINDS[f.kind], f.x, f.z) + 0.4, f.z)) < (KINDS[f.kind].tall + 1) ** 2 && ray.intersectObject(f.body, true).length > 0),
    under(ray, of) {
      let hit: Foe | null = null, near = Infinity;
      for (const f of foes) {
        if (!f.shell.visible || !f.body.visible || f.mood === 'gone' || !of(f.kind)) continue;
        const kind = KINDS[f.kind];
        const foot = floorAt(kind, f.x, f.z);
        const wide = Math.max(kind.shadow * 0.5, 0.3);
        if (ray.ray.distanceSqToSegment(underFoot.set(f.x, foot + wide, f.z), underHead.set(f.x, foot + Math.max(kind.tall - 0.4, wide), f.z)) > wide * wide) continue;
        const far = ray.ray.origin.distanceToSquared(underFoot);
        if (far < near) [hit, near] = [f, far];
      }
      return hit ? { kind: hit.kind, name: hit.name } : null;
    },
    pick(ray, all = false) {
      const hit = foes.find((f) => f.shell.visible && f.body.visible && (f.mood !== 'gone' || f.loot) && ray.intersectObject(f.body, true).length > 0);
      if (!hit) return false;
      // A fallen creature is searched: what it carried goes into the bag.
      if (hit.loot) {
        if (Math.hypot(hit.x - me.x, hit.z - me.z) > LOOT_REACH) {
          // A click on one further off walks up to it first.
          host.walkTo(hit.x, hit.z, LOOT_REACH - 2.3, LOOT_REACH, () => (hit.loot ? searchFoe(hit, all) : undefined));
        } else {
          searchFoe(hit, all);
        }
        return true;
      }
      target = hit;
      drawFrames();
      return true;
    },
    update(dt, time) {
      if (down > 0) {
        down -= dt;
        if (down <= 0) wake();
      }
      globalWait = Math.max(globalWait - dt, 0);
      // With a druid of the party near, every wait runs a little faster.
      const ran = dt * wild.rate;
      for (const entry of buttons) {
        const left = Math.max((cooling.get(entry.skill.id) ?? 0) - ran, 0);
        cooling.set(entry.skill.id, left);
        entry.cool.value = entry.skill.cooldown ? left / entry.skill.cooldown : globalWait / GLOBAL_COOLDOWN;
        // A skill that cannot reach the chosen creature from here is greyed out.
        entry.button.classList.toggle('skill-far', !!target && !entry.skill.mends && awayFrom(target) > entry.skill.range);
        entry.button.classList.toggle('skill-on', !!onward && entry.skill === plain());
      }
      // In each pause between skills: what the player asked for meanwhile comes first, and otherwise the plain
      // attack goes on at the creature it was started on. When that one has fallen, or another is chosen, it rests.
      if (!casting && globalWait <= 0 && down <= 0) {
        if (next) {
          const asked = next;
          next = null;
          use(asked);
        } else if (onward && (target !== onward || onward.mood === 'gone')) {
          onward = null;
        } else if (onward && unseen <= 0) {
          // (Not while unseen: the blow that ends that is the player's to choose.)
          const attack = plain();
          if (attack) use(attack, true);
        }
      }

      if (casting) {
        if (me.moving) {
          stopCast(false);
          host.toast('Casting interrupted');
        } else {
          casting.left -= dt;
          byId<HTMLProgressElement>('cast-bar').value = 1 - casting.left / casting.whole;
          if (casting.left <= 0) stopCast(true);
        }
      }

      wild.update(dt, me.moving);
      blessed = Math.max(blessed - dt, 0);
      guarded = Math.max(guarded - dt, 0);
      fleet = Math.max(fleet - dt, 0);
      unseen = Math.max(unseen - dt, 0);
      for (const [id, left] of veiled) left - dt <= 0 ? veiled.delete(id) : veiled.set(id, left - dt);
      let fighting = false;
      const lead = leads();
      const people = host.players();
      const peopled = new Set(people.map((p) => zoneAt(p.x)));
      // A dungeon fills again once it has stood empty long enough; while somebody is inside, nothing in it comes back.
      // A spirit on its way back counts as inside, for the game that knows where its body lies.
      const lying = host.body?.();
      for (const zone of DUNGEONS) {
        if (peopled.has(zone) || (lying && zoneAt(lying.x) === zone)) {
          emptied.set(zone, 0);
          continue;
        }
        const empty = (emptied.get(zone) ?? 0) + dt;
        emptied.set(zone, empty);
        if (lead && empty >= DUNGEON_EMPTY && stale.delete(zone)) {
          for (const foe of foes) if (foe.mood === 'gone' && zoneAt(foe.home.x) === zone && !KINDS[foe.kind].wakes) revive(foe);
          keepRun();
        }
      }
      // Whoever is inside one says so on their device every few seconds: a run is good for as long as that is fresh.
      if (LANDS[zoneAt(me.x)].dungeon && time - runKept > 5) {
        runKept = time;
        keepRun();
      }
      // What is drawn is counted from where the picture looks: the player, or the place the opening shows.
      const film = host.viewed();
      const seen = film?.at ?? me;
      /** Whether the opening is going to show this creature: its figure is built although the player is far off. */
      const filmed = (foe: Foe): boolean => !!film && film.shows.some((spot) => Math.hypot(foe.x - spot.x, foe.z - spot.z) < FILM_NEAR);
      // How many are already after each walker.
      const packs = new Map<number, number>();
      for (const foe of foes) if (foe.mood === 'angry' && foe.dying <= 0 && foe.prey) packs.set(foe.prey, (packs.get(foe.prey) ?? 0) + 1);
      /** How many shapes were made in this frame: a camp coming into view is made over a few frames, not in one. */
      let made = 0;
      for (const [place, foe] of foes.entries()) {
        // A land nobody is in stands still, and nothing of it is drawn or even looked through for drawing.
        if (!peopled.has(zoneAt(foe.home.x))) {
          shown(foe.shell, false);
          if (foe.flesh) shed(foe);
          continue;
        }
        const kind = KINDS[foe.kind];
        // From afar a creature is not drawn at all.
        const away = Math.hypot(foe.x - seen.x, foe.z - seen.z);
        shown(foe.shell, away < seenFrom());
        // Its shape exists only while somebody is near (Antonia, 2026-12-30: "they only render as I approach them.
        // Same goes for animals"): made as it comes into view, given up once it is left well behind.
        if (!foe.flesh && away < seenFrom() && made < FLESH_A_FRAME) {
          made++;
          foe.beast = kind.make?.();
          foe.flesh = foe.beast ? foe.beast.group : gloomcap();
          foe.flesh.traverse((part) => {
            if (part instanceof THREE.Mesh) part.castShadow = true;
          });
          foe.body.add(foe.flesh);
        } else if (foe.flesh && away > seenFrom() + FLESH_FAR) shed(foe);
        foe.wait -= dt;
        foe.fresh = Math.max(foe.fresh - dt, 0);
        foe.flinch = Math.max(foe.flinch - dt * 2.2, 0);
        if (foe.taunt && (foe.taunt.left -= dt) <= 0) foe.taunt = null;
        foe.stun = Math.max(foe.stun - dt, 0);
        if (foe.woes) for (const [id, woe] of foe.woes) if ((woe.left -= dt) <= 0) foe.woes.delete(id);
        foe.slow = Math.max(foe.slow - dt, 0);
        if (lead && foe.poison && foe.mood !== 'gone') {
          foe.poison.left -= dt;
          if ((foe.poison.tick -= dt) <= 0) {
            foe.poison.tick = 1;
            hurt(foe, foe.poison.amount, foe.poison.by);
          }
          if (foe.poison.left <= 0) foe.poison = null;
        }
        // In a fight, and while it is the chosen one, a creature shows how much life it has left.
        foe.bar.visible = foe.mood !== 'gone' && (foe.mood === 'angry' || foe === target || foe.health < kind.health);
        // A fallen creature carries no name: only the living are named, and every one that is drawn. Further off
        // the plate is larger, its foot staying where it is, so the name keeps the size it has from near. Those
        // who stand in a group hold their far names at three heights (`row`), or the names would lie on each other.
        foe.plate.visible = !film && foe.mood !== 'gone';
        if (foe.plate.visible) {
          const grow = Math.min(Math.max((away + NAME.eye) / (NAME.plain + NAME.eye), 1), NAME.most);
          const size = foe.plate.userData.size as THREE.Vector3;
          foe.plate.scale.set(size.x * grow, size.y * grow, 1);
          foe.plate.position.y = kind.tall + (grow - 1) * size.y * (0.5 + (foe.plate.userData.row % 3) * 0.85);
        }
        if (foe.bar.visible && foe.painted !== foe.health) {
          paintBar(foe.bar, foe.health / kind.health);
          foe.painted = foe.health;
        }
        // A creature that carries a druid's mark for the player's party shows it over its name.
        const marked = foe.mood !== 'gone' && wild.marked(place);
        if (marked && !foe.sign) {
          foe.sign = markSign();
          foe.sign.position.y = kind.tall + 0.42;
          foe.body.add(foe.sign);
        }
        if (foe.sign) foe.sign.visible = marked;
        if (foe.mood === 'gone') {
          if (foe.dying > 0) {
            // It tips over and stays lying where it fell.
            foe.dying = Math.max(foe.dying - dt, 0);
            foe.body.rotation.z = Math.min((1 - foe.dying / DYING) * 2.2, 1) * 1.5;
          } else if (foe.body.visible) {
            // It lies where it fell, searched or not, until shortly before it comes back: then it sinks into the ground.
            foe.glint.visible = foe.loot !== null && away < seenFrom();
            if (foe.glint.visible) {
              foe.glint.position.set(foe.x, floorAt(kind, foe.x, foe.z), foe.z);
              twinkle(foe.glint, time, away);
            }
            if (foe.wait < 4) {
              foe.fading += dt;
              foe.body.scale.setScalar(Math.max(1 - foe.fading / FADING, 0.01));
              if (foe.fading >= FADING) {
                foe.body.visible = false;
                foe.glint.visible = false;
              }
            }
          }
          // A creature that only wakes for a quest stays away until someone hunts for it. Only the leading game
          // can wake it, and it knows its own player's quests alone: whoever else hunts for it calls for it there.
          if (lead && foe.wait <= 0 && (!kind.wakes || log.running(foe.kind))) revive(foe);
          else if (!lead && kind.wakes && foe.dying <= 0 && log.running(foe.kind) && zoneAt(me.x) === zoneAt(foe.home.x) && time - (foe.called ?? -Infinity) > 3) {
            foe.called = time;
            host.send({ t: 'hit', foe: place, amount: 0 });
          }
          continue;
        }
        // A taunt outranks whoever it was after.
        if (lead && foe.taunt && foe.mood !== 'homing' && !kind.still) Object.assign(foe, { mood: 'angry', prey: foe.taunt.by });
        // A training dummy is whole again a few breaths after the last blow.
        if (lead && kind.still && foe.health < kind.health) foe.health = Math.min(foe.health + (kind.health * dt) / 4, kind.health);
        // A creature that turns on somebody says so with its own sound (Antonia, 2026-12-30: "when an enemy gets
        // taunted and starts attacking you, they should make an attack sound and run towards you"): once each time
        // it turns, by sight, struck or taunted, heard within twenty metres. Several at once are a ragged chorus,
        // not one blow of sound.
        if (foe.mood !== 'angry') foe.roused = false;
        else if (!foe.roused) {
          foe.roused = true;
          if (away < 20) window.setTimeout(() => host.cue(kind.voice ?? 'growl'), Math.random() * 320);
        }
        let prey = people.find((p) => p.id === foe.prey);
        if (foe.mood === 'angry' && foe.prey === mine()) fighting = true;
        let goal: { x: number; z: number } | null = null;
        // Where it stood before this moment's step: from that its shape knows how fast it is going.
        const [wasX, wasZ] = [foe.x, foe.z];
        if (lead) {
          const fromHome = Math.hypot(foe.x - foe.home.x, foe.z - foe.home.z);
          // A taunted creature runs at whoever taunted it, half as fast again as it would come by itself.
          let speed = kind.speed * (foe.slow > 0 ? 0.5 : 1) * (foe.taunt ? TAUNT_RUSH : 1);
          if (foe.mood === 'calm') {
            foe.strayed = fromHome;
            // Whoever comes too close is hunted, unless enough are after them already.
            const near = people.filter((p) => !kind.tame && p.hp > 0 && !veiled.has(p.id) && !refuge(p.x, p.z) && (!kind.swims || depthAt(p.x, p.z) > SWIM.wading) && (packs.get(p.id) ?? 0) < PACK && Math.hypot(p.x - foe.x, p.z - foe.z) < (kind.elite ? SIGHT_ELITE : SIGHT)).sort((a, b) => Math.hypot(a.x - foe.x, a.z - foe.z) - Math.hypot(b.x - foe.x, b.z - foe.z))[0];
            if (near && foe.fresh <= 0) {
              foe.mood = 'angry';
              foe.prey = near.id;
              // Its group comes with it, and counts: no second group notices this walker now.
              packs.set(near.id, (packs.get(near.id) ?? 0) + 1 + rally(foe));
              // One that shoots has only to draw: its first shot comes soon.
              if (kind.shoots) foe.wait = Math.min(foe.wait, 0.9);
              // The hunt starts in this same moment: without its prey named here it would give up at once.
              prey = near;
            } else if (foe.wait <= 0 && !kind.still) {
              // A calm creature goes about its day round its home: mostly a step or two, now and then a few more,
              // with a rest in between. It never goes further, so it never meets a neighbour.
              const roam = foe.roam * (Math.random() < 0.3 ? 1 : 0.5);
              const way = Math.random() * Math.PI * 2;
              const to = { x: foe.home.x + Math.sin(way) * roam * Math.random(), z: foe.home.z + Math.cos(way) * roam * Math.random() };
              // Under ground a step that would lead into rock is not taken.
              // Nor is one that would lead a swimmer into the shallows.
              foe.stroll = (kind.swims ? depthAt(to.x, to.z) >= SWIM.deep : !foe.inside || LANDS[zoneAt(foe.home.x)].warren?.walkable(to.x, to.z, -0.4)) ? to : foe.home;
              foe.wait = 2.5 + Math.random() * 6;
            }
            goal = foe.stroll;
            speed = foe.inside ? 1.5 : 1.1;
          }
          if (foe.mood === 'angry') {
            // It gives up when it is led too far from home, when its prey is beaten or gone, or when its prey has
            // reached a place where people live. Whoever struck it first finds no shelter there.
            // One that was struck follows about twice as far as one that only saw a walker: that is what lets a
            // fighter draw a single creature out of its chamber and down a corridor.
            // One that swims lets go of whoever is out of the water, even of someone who struck it from the bank.
            if (fromHome > (foe.provoked ? LEASH_STRUCK : LEASH) + (foe.strayed ?? 0) || !prey || prey.hp <= 0 || (!kind.tame && !foe.provoked && refuge(prey.x, prey.z)) || (kind.swims && depthAt(prey.x, prey.z) <= SWIM.wading)) foe.mood = 'homing';
            else {
              // Each one takes a place of its own around its prey, so a pack surrounds instead of piling up.
              const near = kind.reach ?? CLOSE;
              const stand = { x: prey.x + Math.sin(place * 2.4) * near, z: prey.z + Math.cos(place * 2.4) * near };
              const gap = Math.hypot(prey.x - foe.x, prey.z - foe.z);
              // One that shoots comes only as near as its shots carry well, and stands there; the others close in.
              const inReach = gap <= (kind.shoots ? kind.shoots * 0.85 : near + 0.85);
              if (kind.shoots ? !inReach : Math.hypot(stand.x - foe.x, stand.z - foe.z) > 0.35) goal = kind.shoots ? { x: prey.x, z: prey.z } : stand;
              if (inReach && foe.wait <= 0 && foe.stun <= 0) {
                foe.wait = kind.shoots ? 2.4 : 1.6;
                foe.lunge = LUNGE;
                foe.bites++;
                foe.biteTo = prey.id;
                foe.biteAmount = Math.random() < CREATURE_MISS ? 0 : Math.round(between(kind.hit));
                if (Math.hypot(foe.x - me.x, foe.z - me.z) < 20) host.cue(KINDS[foe.kind].voice ?? 'growl');
                if (kind.shoots) loose(foe, prey.id);
                if (prey.id === mine()) bitten(foe.biteAmount);
              }
            }
          }
          if (foe.mood === 'homing') {
            // Under ground the way home leads through the middle of its chamber, as its walks do.
            // A home in a tunnel is reached along that tunnel: straight from the chamber's middle, never across a corner of rock.
            const room = foe.inside ? denOf(foe) : undefined;
            const inRoom = room && Math.hypot(foe.home.x - room.x, foe.home.z - room.z) < room.r;
            const span = room ? Math.hypot(foe.home.x - room.x, foe.home.z - room.z) || 1 : 1;
            const along = room ? Math.min(Math.max(((foe.x - room.x) * (foe.home.x - room.x) + (foe.z - room.z) * (foe.home.z - room.z)) / (span * span), 0), 1) : 0;
            const onLine = room && Math.hypot(foe.x - (room.x + (foe.home.x - room.x) * along), foe.z - (room.z + (foe.home.z - room.z) * along)) < 2.2;
            goal = room && (inRoom ? Math.hypot(foe.x - room.x, foe.z - room.z) > room.r : !onLine) ? room : foe.home;
            speed = kind.speed * 1.4;
            foe.prey = 0;
            if (fromHome < 0.6) Object.assign(foe, { mood: 'calm', health: kind.health, wait: 3, stroll: null, provoked: false });
          }
          if (foe.stun > 0) goal = null;
          if (goal) {
            const dx = goal.x - foe.x;
            const dz = goal.z - foe.z;
            const far = Math.hypot(dx, dz);
            const [nx, nz] = [foe.x + (dx / far) * Math.min(speed * dt, far), foe.z + (dz / far) * Math.min(speed * dt, far)];
            // One that swims takes no stroke that would strand it.
            if (far > 0.15 && !(kind.swims && depthAt(nx, nz) < SWIM.deep - 0.2)) {
              foe.x = nx;
              foe.z = nz;
              foe.body.rotation.y = Math.atan2(dx, dz);
            } else goal = null;
          }
        } else {
          // Not leading: the creature glides to where the leader last said it is.
          const dx = foe.tx - foe.x;
          const dz = foe.tz - foe.z;
          if (Math.hypot(dx, dz) > 0.05) {
            foe.x += dx * Math.min(dt * 9, 1);
            foe.z += dz * Math.min(dt * 9, 1);
            if (Math.hypot(dx, dz) > 0.25) {
              foe.body.rotation.y = Math.atan2(dx, dz);
              goal = { x: foe.tx, z: foe.tz };
            }
          }
        }
        const hop = foe.kind === 'gloomcap' ? Math.abs(Math.sin(time * 4 + foe.home.x)) * 0.35 : Math.abs(Math.sin(time * 9 + foe.home.x)) * 0.08;
        // A bite is a lunge: the creature throws itself at its prey, tips forward and springs back.
        foe.lunge = Math.max(foe.lunge - dt, 0);
        const leap = kind.shoots || foe.beast?.lunges ? 0 : Math.sin((1 - foe.lunge / LUNGE) * Math.PI) * (foe.lunge > 0 ? 1 : 0);
        const at = prey ?? me;
        const toPrey = Math.atan2(at.x - foe.x, at.z - foe.z);
        if (foe.mood === 'angry' && !goal) foe.body.rotation.y = toPrey;
        // A creature with a moving shape acts its attack out itself; the others tip forward as a whole.
        foe.body.rotation.x = foe.beast ? 0 : leap * 0.5 - foe.flinch * 0.35;
        foe.beast?.pose(time + foe.phase, { moving: goal !== null, attack: foe.lunge > 0 ? 1 - foe.lunge / LUNGE : 0, hurt: foe.flinch, near: Math.hypot(foe.x - me.x, foe.z - me.z) < 90 || filmed(foe), speed: Math.hypot(foe.x - wasX, foe.z - wasZ) / Math.max(dt, 0.001), aim: !!kind.shoots && foe.mood === 'angry' && !goal });
        // A bird's wings are heard beat by beat, fainter with every step away and not at all beyond twelve metres.
        if (foe.beast?.flaps !== undefined && foe.beast.flaps !== foe.flapped) {
          foe.flapped = foe.beast.flaps;
          const close = 1 - Math.hypot(foe.x - me.x, foe.z - me.z) / 12;
          if (close > 0) host.flap(close * close);
        }
        foe.body.position.set(foe.x + Math.sin(toPrey) * leap * 0.7, floorAt(kind, foe.x, foe.z) + (goal && !foe.beast?.strides ? hop : 0) + leap * 0.35, foe.z + Math.cos(toPrey) * leap * 0.7);
      }
      // Walking away from a searched creature, or its sinking away, closes its bag.
      if (searching && (!searching.body.visible || !searching.loot || Math.hypot(searching.x - me.x, searching.z - me.z) > LOOT_REACH + 2)) {
        searching = null;
        byId('loot').hidden = true;
      }
      // The leader tells the others where every creature is and how it fares, a few times a second.
      sinceSent += dt;
      if (lead && people.length > 1 && sinceSent > 0.12) {
        sinceSent = 0;
        const rows = foes.flatMap((f, i) => (peopled.has(zoneAt(f.home.x)) ? [[i, Math.round(f.x * 100) / 100, Math.round(f.z * 100) / 100, Math.max(Math.round(f.health), 0), MOODS.indexOf(f.mood), f.prey, f.bites, f.biteTo, f.biteAmount, f.deaths, f.loot?.coins ?? 0, f.loot?.item ? Math.max(carriedBy(f.kind).indexOf(f.loot.item), 0) + 1 : 0]] : []));
        for (let from = 0; from < rows.length; from += 60) host.send({ t: 'foes', list: rows.slice(from, from + 60) });
      }

      // Out of a fight, health comes back by itself.
      inFight = fighting;
      // A meal gives its health back bit by bit and ends when a fight starts.
      if (meal > 0) {
        if (fighting) meal = 0;
        else {
          const bite = Math.min(meal, mealRate * dt);
          meal -= bite;
          health = Math.min(health + bite, most());
          if (health >= most()) meal = 0;
          drawFrames();
        }
      }
      calmFor = fighting ? 0 : calmFor + dt;
      if (!ghost && calmFor > 8 && health < most()) {
        health = Math.min(health + most() * 0.02 * dt, most());
        drawFrames();
      }

      for (let i = darts.length - 1; i >= 0; i--) {
        const dart = darts[i];
        const at = host.players().find((p) => p.id === dart.to);
        const aim = at && new THREE.Vector3(at.x, groundHeight(at.x, at.z) + 1.2, at.z);
        const gap = aim ? dart.shaft.position.distanceTo(aim) : 0;
        dart.left -= dt;
        if (!aim || gap < 0.5 || dart.left <= 0) {
          scene.remove(dart.shaft);
          darts.splice(i, 1);
        } else {
          dart.shaft.lookAt(aim);
          dart.shaft.position.lerp(aim, Math.min((30 * dt) / gap, 1));
        }
      }
      for (let i = shots.length - 1; i >= 0; i--) {
        const { orb, foe } = shots[i];
        const aim = new THREE.Vector3(foe.x, floorAt(KINDS[foe.kind], foe.x, foe.z) + 0.7, foe.z);
        const gap = orb.position.distanceTo(aim);
        if (gap < 0.6 || foe.mood === 'gone') {
          if (foe.mood !== 'gone') {
            const loud = (orb.userData.amount as number) > 0 ? 1 : heard(foe.x, foe.z);
            if (loud > 0) host.hit(0.8 * loud);
            if ((orb.userData.amount as number) > 0) hurt(foe, orb.userData.amount as number);
          }
          scene.remove(orb);
          shots.splice(i, 1);
        } else {
          orb.lookAt(aim);
          orb.position.lerp(aim, Math.min((28 * dt) / gap, 1));
        }
      }
      for (let i = numbers.length - 1; i >= 0; i--) {
        const number = numbers[i];
        number.left -= dt;
        number.sprite.position.y += dt * 1.2;
        number.sprite.material.opacity = Math.min(number.left * 2, 1);
        if (number.left <= 0) {
          scene.remove(number.sprite);
          number.sprite.material.map?.dispose();
          number.sprite.material.dispose();
          numbers.splice(i, 1);
        }
      }

      ring.visible = target !== null;
      if (target) {
        ring.position.set(target.x, floorAt(KINDS[target.kind], target.x, target.z) + (KINDS[target.kind].swims ? SWIM.under + 0.03 : 0.08), target.z);
        ring.rotation.z = time;
      }
    },
  };
}
