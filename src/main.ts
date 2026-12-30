// First of all: from here on three.js only works out the place of what has moved (src/still.ts).
import './still.ts';
import { oddsOf } from './worldplan.ts';
import '@fontsource/cormorant-garamond/400.css';
import { lang, setLang, tr, translatePage, type Lang } from './lang.ts';
import '@fontsource/cormorant-garamond/400-italic.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/uncial-antiqua/latin-400.css';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { choices, MOVE_SPEED, SAVED_KINDS, SCORES, SNAPSHOT_HZ, clampToWorld, cleanLook, cleanName, xpFor, zoneAt, zoneDisc, type Board, type BoardRow, type Look, type PlayerState, type Score, type Scores, type ZoneId } from '../shared/protocol.ts';
import { GladeAudio, LAND_MUSIC } from './audio.ts';
import { OPENINGS, playOpening, type Playing } from './opening.ts';
import { buildNodes, type Nodes } from './nodes.ts';
import { ranger, type Channel } from "./ranger.ts";
import { FLOOR, creator, type Stage } from "./creator.ts";
import { choosing } from './choosing.ts';
import { choosingPeople } from './peoples.ts';
import { blobShadow, nameplate } from './character.ts';
import { Net } from './net.ts';
import { CALLING_KIT, ITEMS, attireOf, clothe, gearLine, helmShown, icon, merchantsSell, showHelm, shownOf, tintIcon, withCoins, wornFrom, Bag, type Slot } from './bag.ts';
import { boonRing, boonSign, boonTones, flare, mending, RISEN, type Rising } from './sparks.ts';
import { FORMS, shapeOf, type Beastly, type Form, type Shape } from './forms.ts';
import { DRUID, PASSIVES, type Boon } from './druid.ts';
import { RISE_HEALTH, RISE_REACH, bodyLight, ghostly } from './spirit.ts';
import { buildPad, WINDOWS } from './gamepad.ts';
import { CAMPS, KINDS, LUNGE, SKILLS, buildCombat, effigy, levelNews, skillName, type Combat, type FightKept } from './combat.ts';
import { buildDialogue, type Dialogue } from './dialogue.ts';
import { buildQuestBook, type QuestBook } from './questbook.ts';
import { BEARINGS, handInOf, leadsOf, stepsFrom, type LeadsHost } from './leads.ts';
import { findAll } from './finder.ts';
import { goalPictures, type GoalArtHost } from './questart.ts';
import { likeness } from './likeness.ts';
import { holdHour } from './daylight.ts';
import { buildMaps, type Maps } from './maps.ts';
import { buildPanels, type Panels } from './panels.ts';
import { buildTrade, type Trade } from './trade.ts';
import { createPreview, portraitOf, type Preview } from './preview.ts';
import { dropDraft, forget, keepDraft, loadDrafts, loadRoster, remember, story, touch, type Character } from './roster.ts';
import { describe, describeItem } from './tip.ts';
import { NPCS, QUESTS, QuestLog, giftOf, type NpcId, type Phase, type Quest } from './quests.ts';
import { villagerLook, villagerVoice } from './villagers.ts';
import { amend, resettle, resettledKey } from './amends.ts';
import { BESIDE, FOLK } from './story.ts';
import { NOTHING_WANTED, wantedBy, wishLines, type Wanted } from './wanted.ts';
import { thingName } from './thingnames.ts';
import { GREAT_LANTERNS } from './spirestory.ts';
import { lightSpire } from './spire.ts';
import { FIELD_START } from './fieldplan.ts';
import { FROST_STAGE, FROST_START } from './frostplan.ts';

/**
 * The quest at the end of each calling's own line, and what its owner is called from then on: the line under their
 * name says so. (Each rank needs its German pattern in de.ts.)
 */
const RANKS: [quest: string, rank: string][] = [['spire-lantern', 'Light of Hearthmoor'], ['weave-wright', 'Glimmerwright'], ['oath-sworn', 'Shield of Amberford'], ['vigil-keeper', 'Keeper of the Small Lights'], ['hush-hand', 'Quiet Hand'],
  // The humans' lines end with a name in the Roll of Stagwall.
  ['spur-sworn', 'Sword of Stagwall'], ['altar-keeper', 'Keeper of the First Sheaf'], ['court-roll', 'Adept of the Hart Court'], ['whisper-hand', 'Ear of the Crown']];
const rankOf = (log: QuestLog): string | undefined => RANKS.find(([id]) => { const quest = QUESTS.find((one) => one.id === id); return quest && log.phase(quest) === 'done'; })?.[1];
import { buildVillage, type Target, type Village } from './village.ts';
import { OBSTACLES, buildWorld, groundHeight, waterLevel } from './world.ts';
import { DOORS, FENCES, FENCE_OFF, INN, INNS, LANDS, fires, landWalkable, nearestGraves, standing as propsOf, wakeSpot, type Door , SHIP_TO_ISLE, SHIP_TO_TOWN } from './lands.ts';
import { isleCurrent } from './isleplan.ts';
import { FOUNTAIN, stemmed } from './townplan.ts';
import { TOO_STEEP } from './rim.ts';
import { roofOver } from './warren.ts';
import { SEATS, perchOn, placeOn, seatAt, seatUnder, type Perch, type Place, type Seat } from './seats.ts';
import { AT_HAND, FISHING, STATIONS, TRADES, TRADE_LEVEL, buildTrades, type TradeId, type Trades } from './trades.ts';
import { buildAdmin, guestTools, playerList, type Admin } from './admin.ts';
import { buildTouch } from './touch.ts';
import { UI, VIEW, graphics, level, onGraphics, setGraphics, uiMost, uiNow, type Quality } from './graphics.ts';
import { fullScreen, keepAwake } from './awake.ts';
import { clothRibbon } from './ribbon.ts';
import { account, board as askBoard, buildKeepDialog, claimName, dropCharacter, isKept, keepSaving, mine, pull, signIn, signOut } from './keep.ts';
import { FEATS, FEAT_GROUPS, Feats, inTongue, type Feat, type Tally } from './feats.ts';
import { BUILD, NEWS, VERSION, markSeen, unseen, type News } from './news.ts';

const el = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

// What a merchant sells is common, however useful (`qualityOf` in src/bag.ts). The bag knows no people, so it is told here.
{
  const wares = new Set(Object.values(NPCS).flatMap((one) => one.wares ?? []));
  merchantsSell((id) => wares.has(id));
}

const canvas = el<HTMLCanvasElement>('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
// How finely the picture is drawn is the player's choice (src/graphics.ts): a tablet's screen has four dots to each of the
// page's, and a far weaker chip to fill them than a computer.
const dotsNow = (): number => Math.min(window.devicePixelRatio, level().ratio);
renderer.setPixelRatio(dotsNow());
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.98;

/**
 * The loading screen: the logo and a bar. Building the world keeps the browser busy, so the bar is moved
 * and then the page is given a moment to paint it before the next heavy piece starts.
 */
async function loading(share: number): Promise<void> {
  el<HTMLProgressElement>('loading-bar').value = share;
  el('loading').hidden = share >= 1;
  if (share < 1) await new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())));
}

/** The pictures a loading screen can show: open country, the town, anything under ground, the inside of an inn, the open sea, Pirate Cove's island. */
const SCENES = ['forest', 'city', 'cave', 'tavern', 'sea', 'isle', 'fields', 'jungle', 'gloom'] as const;
const sceneFile = (scene: (typeof SCENES)[number]): string => `${import.meta.env.BASE_URL}loading/${scene}.webp`;
/** A picture that shows one town and no other carries that town's name on a ribbon in its corner; the rest stand for a kind of land. */
const SCENE_TOWNS: Partial<Record<(typeof SCENES)[number], ZoneId>> = { city: 'town', isle: 'isle' };
/** The ribbon's lettering as the style sheet names it, for the browser's font loader. */
const ribbonFont = (): string => `1em ${getComputedStyle(el('loading-name')).fontFamily}`;
/**
 * Puts up the loading screen with the picture of the land the way leads to, and only comes back once that picture
 * is really on the screen. Building a land keeps the browser busy for a moment: whoever clicked a door sees where
 * they are going first, and the wait comes after, behind the picture.
 */
async function curtain(scene: (typeof SCENES)[number]): Promise<void> {
  const picture = el<HTMLImageElement>('loading-scene');
  if (picture.dataset.scene !== scene) {
    picture.dataset.scene = scene;
    picture.src = sceneFile(scene);
  }
  picture.hidden = false;
  el('loading').dataset.scene = scene;
  const town = SCENE_TOWNS[scene];
  el('loading-name').hidden = !town;
  // The ribbon is cut to the name's width, and cut again once the lettering itself has arrived.
  const letter = town ? (): void => clothRibbon(document.querySelector<SVGSVGElement>('#loading-ribbon')!, tr(LANDS[town].name)) : undefined;
  letter?.();
  const lettering = letter ? document.fonts.load(ribbonFont()).then(letter, () => undefined) : undefined;
  // A picture or a lettering that cannot be had (not loaded yet, no network) must not hold the way up: the plain
  // screen does, and the name stands in the page's own font.
  await Promise.race([Promise.all([picture.decode().catch(() => undefined), lettering]), new Promise((done) => window.setTimeout(done, 700))]);
  await loading(0.5);
}

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 600);
await loading(0.2);
performance.mark('world');
const world = buildWorld(scene);
performance.measure('world', 'world');
await loading(0.65);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
// Only what shines brighter than the lit meadow blooms: runes, lamps, windows, sashes.
composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.38, 0.5, 1.1));
composer.addPass(new OutputPass());

function resize(): void {
  const { innerWidth: w, innerHeight: h } = window;
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
/** Draws the picture: with the glow of everything bright where the chosen quality has it, and plainly where it has not, which spares a weak device several passes over the whole screen. */
const paint = (): void => (level().glow ? composer.render() : renderer.render(scene, camera));
onGraphics(() => {
  renderer.setPixelRatio(dotsNow());
  composer.setPixelRatio(dotsNow());
  resize();
  world.sight();
});
window.addEventListener('resize', resize);
resize();

/** When the others were last told that this player stands in a fight (0: they know it is over). */
let guardTold = 0;
/** The storyteller's opening while it plays (src/opening.ts), and the new character it is still owed to. */
let prologue: Playing | null = null;
let prologueDue: string | null = null;

interface Figure {
  elf: ReturnType<typeof ranger>;
  target: PlayerState;
  /** Height above the ground right now, during a jump. */
  lift: number;
  /** Whether the figure is in the water. */
  wet?: boolean;
  /** The pose the figure holds: drawing up a spell or a bowshot, or none. */
  channel: Channel | null;
  /** What another player's figure sits on, as their game tells it. */
  seat?: Perch;
  /** Until when another player's figure holds the fight stance: their game says so again every few seconds while they fight. */
  guardUntil?: number;
  /** What the figure was last dressed in, as the others' games tell it. */
  gear?: string;
  /** The level the figure was last seen at: when it rises, sparks fly. */
  level?: number;
  /** The sparks and glow of a new level, while they last. */
  flare?: ReturnType<typeof flare>;
  /** The green light of a spell of mending that has just reached the figure, while it lasts. */
  mend?: ReturnType<typeof mending>;
  /** The icon of a boon that has just been laid on the figure, floating over its head while it shows (src/sparks.ts). */
  boon?: ReturnType<typeof boonSign>;
  /** The shape a druid's figure shows in place of itself (src/forms.ts), and every shape it has shown, kept for the next time. */
  shape?: { form: Beastly; made: Shape };
  shapes?: Partial<Record<Beastly, Shape>>;
  /** Until when another player's figure keeps the shape their game last named: it says so again every two seconds. */
  shapeUntil?: number;
}
function footing(x:number,z:number){
  return groundHeight(x,z)+.225*THREE.MathUtils.smoothstep(2.5-Math.hypot(x,z),0,.45);
}
/** A walker wades until the water reaches the chest, and from there on it carries them more and more. */
const WADE_DEEP = 0.95, SWIM_DEEP = 1.3;
/** How far under the water's surface the feet hang of someone it carries. */
const FLOAT = 1.38;
/**
 * Whether a figure is in the water at a spot. Whoever is, stays so under a bridge and past a stepping stone, which
 * no longer lift them out, until the ground comes up out of the water. Whoever is not, gets in by stepping off the land.
 */
function wetAt(was: boolean, x: number, z: number): boolean {
  const level = waterLevel(x, z);
  return was ? groundHeight(x, z, true) < level : groundHeight(x, z) < level - 0.05;
}
/** Where a figure's feet are at a spot, and how far it is afloat there: from 0, on its feet, to 1, swimming. */
function standing(x: number, z: number, wet = false): { y: number; afloat: number } {
  if (!wet) return { y: footing(x, z), afloat: 0 };
  const [bed, level] = [groundHeight(x, z, true), waterLevel(x, z)];
  return { y: Math.max(bed, level - FLOAT), afloat: THREE.MathUtils.smoothstep(level - bed, WADE_DEEP, SWIM_DEEP) };
}
const figures = new Map<number, Figure>();
/** What this player's figure wears and carries, in the short form the others are told. */
let gearCode = '';
/** Set from the workshop: the player's own figure moves at a quarter of its speed, so a pose can be studied. */
let slowPoses = false;
let myId = 0;
const me = { x: 0, z: 9, ry: Math.PI, moving: false };
/** The player's own jump: height above the ground and upward speed. */
const air = { y: 0, v: 0 };
// Test aid, in the development copy only: lets a test put the player somewhere without walking there.
if (import.meta.env.DEV) Object.assign(window, { glowmereObstacles: OBSTACLES, glowmereMe: me, glowmereRenderer: renderer, glowmereScene: scene, glowmereFigures: figures, glowmereCamera: camera, glowmereSeats: SEATS, glowmereFoes: () => combat?.foes ?? [], glowmereCombat: () => combat,
  // Every quest's summary of where it leads, one line a quest, in the player's language: to read them all through.
  glowmereLeads: () => {
    const say = (words: (string | string[])[]): string => words.map((word) => (typeof word === 'string' ? tr(word) : word.map(tr).join(', '))).join(' · ');
    const line = (lead: { bold: string; rest: (string | string[])[]; gets?: (string | string[])[][] }): string => `${tr(lead.bold)}${lead.rest.length ? ` · ${say(lead.rest)}` : ''}${(lead.gets ?? []).map((got) => ` >> ${say(got)}`).join('')}`;
    return QUESTS.map((quest) => `${quest.id} [${quest.goal?.ware ?? '-'}]: ${leadsOf(quest, leadsHost).map(line).join(' || ') || '(none)'} ## ${[handInOf(quest, leadsHost)].flatMap((lead) => (lead ? [line(lead)] : ['?'])).join('')}`);
  } });
/** Whether the player keeps walking forwards on their own, and when W was last tapped. */
let autoWalk = false;
let lastForward = 0;
/**
 * A tap forward, on the W key or with the controller's left stick: two of them within `within` milliseconds start
 * walking on by itself, and one more ends it.
 */
function tapForward(within: number): void {
  const now = performance.now();
  if (autoWalk) autoWalk = false;
  else if (now - lastForward < within) autoWalk = true;
  lastForward = now;
}

const audio = new GladeAudio();
const gate = el('gate');
performance.mark('figure');
/**
 * Where the creator's figure stands for each people: an elf on the stone in the middle of the glade's ring, a human
 * on the square of Wheelbrook, the well, the market cross and the reeve's hall behind them, a dwarf (the third
 * people of `choices.folk`) on the square of Coldkettle in the Whitestair, the hewn houses behind them.
 */
function stageOf(folk: number): Stage {
  if (folk === 2) return { x: zoneDisc('frost').x + FROST_STAGE.x, y: 0.02, z: FROST_STAGE.z, land: 'frost' };
  return folk > 0 ? { x: zoneDisc('fields').x + 2.5, y: 0.02, z: 7.5, land: 'fields' } : { x: 0, y: FLOOR, z: 0, land: 'glade' };
}
/**
 * Dwarves set out in Coldkettle. One that was made while they still set out with the humans stands in the
 * Sheaflands or in the cellars under them, where nothing leads to its own people's land: it is taken home
 * (`resettle` in src/amends.ts), for the characters' list and again when the character goes in. Says whether
 * it moved the character.
 */
function homeDwarf(name: string, folk: number): boolean {
  if (folk !== 2) return false;
  const home = { x: zoneDisc('frost').x + FROST_START.x, z: FROST_START.z, ry: FROST_START.ry, yaw: 0, pitch: 0.38, distance: 5.5 };
  return resettle(name, (x) => zoneAt(x) === 'fields' || zoneAt(x) === 'granary', home, 'sheaf-');
}
function homeDwarves(): void {
  for (const one of loadRoster()) if (mine(one.name)) homeDwarf(one.name, one.look.folk);
}
const editor = creator(scene, stageOf);
performance.measure('figure', 'figure');
await loading(0.9);
const gateNote = el('gate-note');
const hudPlayers = el('hud-players');
const banner = el('banner');
const toast = el('toast');
let net: Net | null = null;
let log: QuestLog | null = null;
let village: Village | null = null;
let combat: Combat | null = null;
let dialogue: Dialogue | null = null;
let questbook: QuestBook | null = null;
let panels: Panels | null = null;
let preview: Preview | null = null;
let maps: Maps | null = null;
let shownLevel = 0;
let shownXp = -1;

function showBanner(text: string | null): void {
  banner.hidden = text === null;
  banner.textContent = tr(text ?? '');
}

/**
 * The tasks a trade's teachers set, for the trade's page in the Trades window: what runs first, then what is to be
 * had, what comes later and what is done. A task set in a land the character cannot walk or sail to from where it
 * stands (another people's teachers) is left out unless it was taken.
 */
function tradeTasks(trade: string, log: QuestLog): { title: string; from: string; state: Phase; skill?: number }[] {
  const reach = stepsFrom(zone), rank: Phase[] = ['ready', 'active', 'open', 'locked', 'done'];
  return QUESTS.filter((quest) => quest.trade === trade)
    .map((quest) => ({ title: quest.title, from: NPCS[quest.giver].name, state: log.phase(quest), skill: quest.skill, at: village?.whereIs(quest.giver) }))
    .filter((task) => !['open', 'locked'].includes(task.state) || !task.at || reach.has(zoneAt(task.at.x)))
    .sort((a, b) => rank.indexOf(a.state) - rank.indexOf(b.state));
}
/** What the summary of where a quest leads has to ask the running game: the things lying about, where people stand, the trades learned. */
const leadsHost: LeadsHost = {
  things: (ware) => village?.targets.filter((target) => target.ware === ware) ?? [],
  person: (id) => village?.whereIs(id),
  knows: (trade) => trades?.knows(trade) ?? false,
  here: () => zone,
};

/** The pictures of what quests ask for in the world, things and creatures: each taken once from its own shape and kept. */
const worldPictures = new Map<string, string | null>();
/** Creatures whose picture is still to be taken, one after the other between frames, so that no list waits for them. */
const models: string[] = [];
let portraying = 0;
let portrayTries = 0;
/** Throws away what was made for a picture alone. */
function discard(thing: THREE.Object3D): void {
  thing.traverse((part) => {
    if (part instanceof THREE.SkinnedMesh) part.skeleton.dispose();
    if (!(part instanceof THREE.Mesh)) return;
    part.geometry.dispose();
    for (const material of [part.material].flat() as THREE.MeshStandardMaterial[]) {
      material.map?.dispose();
      material.dispose();
    }
  });
}
/** Takes a creature's picture. False while its shape cannot be made just now. */
function portray(kind: string): boolean {
  const body = effigy(kind);
  if (!body) return false;
  worldPictures.set(kind, likeness(renderer, body, true));
  discard(body);
  return true;
}
/** The next creature in the row has its picture taken; the quest lists are drawn again once it is there. */
function portrayNext(): void {
  portraying = 0;
  const kind = models[0];
  if (kind && (portray(kind) || ++portrayTries > 20)) {
    models.shift();
    portrayTries = 0;
    showProgress();
    // The chosen creature's frame was waiting for this picture, perhaps, or its page in the bestiary.
    drawTarget();
    drawBestiary();
  }
  if (models.length) portraying = window.setTimeout(portrayNext, 180);
}
/** What the small pictures beside a quest's goal are made from. */
const goalArtHost: GoalArtHost = {
  skill: (id) => {
    const skill = SKILLS.find((one) => one.id === id);
    return skill && { name: skill.name, own: skill.cls === editor.look.calling };
  },
  picture: (ware, soon) => {
    if (!village) return null;
    if (worldPictures.has(ware)) return worldPictures.get(ware) ?? null;
    if (ware in KINDS) {
      // A creature's shape can be costly to make (a robber is a whole figure): a list gets it a moment later.
      if (!soon && portray(ware)) return worldPictures.get(ware) ?? null;
      if (!models.includes(ware)) models.push(ware);
      portraying ||= window.setTimeout(portrayNext, 180);
      return null;
    }
    const thing = village.likeness(ware);
    worldPictures.set(ware, thing ? likeness(renderer, thing.object) : null);
    if (thing?.spare) discard(thing.object);
    return worldPictures.get(ware) ?? null;
  },
};

/**
 * Where each running quest wants the player to go, numbered like the quest list: the villager to hand
 * it in to, the creatures' camps, or the things still lying about (one mark for a close group).
 */
/** What a running quest still wants, where it is handed in and what it pays: the card of its entry and of its mark on the map. */
function questCard(entry: { id: string; line: string; ready: boolean }): string[] {
  const quest = QUESTS.find((one) => one.id === entry.id);
  if (!quest) return [entry.line];
  const where = entry.ready ? undefined : nextPlace(quest)?.where;
  const lines = [entry.line, ...(where ? [`Next: in the ${where}`] : []), `Hand in to ${NPCS[quest.turnIn].name}`, `${quest.xp} experience`];
  if (quest.coins) lines.push(`${quest.coins} glimmer`);
  const present = giftOf(quest, editor.look.calling);
  if (present) lines.push(ITEMS[present].name);
  if (quest.rewards?.length) lines.push('Choose one:', ...quest.rewards.map((id) => ITEMS[id].name));
  return lines;
}
/**
 * Where a running quest sends the player next: one place, for the area to go to; finding the things there is up
 * to the player. Things that lie close together are marked in their middle. Things spread far apart are taken one
 * after the other, round from the north, and `where` says in which part of the land the next one lies. Of several
 * camps it is the one the quest's summary names (`leadsOf`). The people a skill is to be worked beside (`BESIDE`)
 * count like things.
 */
function nextPlace(quest: (typeof QUESTS)[number]): { x: number; z: number; where?: string } | null {
  if (!quest.goal || !village) return null;
  const ware = quest.goal.ware;
  // Creatures to drive off: the one camp the quest's summary names.
  if (CAMPS.some((one) => one.kind === ware || KINDS[one.kind].as === ware)) return ledTo(quest);
  // People a skill is worked beside have their place like things: whoever has not been seen to yet is still to do.
  const folk = (BESIDE[ware]?.whom ?? []).flatMap((id) => {
    const at = village?.whereIs(id as NpcId);
    return at ? [{ x: at.x, z: at.z, live: !!log?.wants(ware, id) }] : [];
  });
  const every: { x: number; z: number; live: boolean }[] = [...village.targets.filter((t) => t.ware === ware), ...folk];
  // Nothing lies about for it: something to make or to gather. Its mark stands where its summary leads first.
  if (every.length === 0) return ledTo(quest);
  const left = every.filter((t) => t.live);
  if (left.length === 0) return null;
  const middle = (list: typeof every): { x: number; z: number } => ({ x: list.reduce((sum, t) => sum + t.x, 0) / list.length, z: list.reduce((sum, t) => sum + t.z, 0) / list.length });
  const here = middle(left);
  if (left.every((t) => Math.hypot(t.x - here.x, t.z - here.z) < 25)) return here;
  // North is towards smaller z. The turn is counted from north round by east.
  const hub = middle(every);
  const turn = (t: { x: number; z: number }): number => (Math.atan2(t.x - hub.x, hub.z - t.z) + Math.PI * 2) % (Math.PI * 2);
  const first = left.reduce((best, t) => (turn(t) < turn(best) ? t : best));
  return { x: first.x, z: first.z, where: BEARINGS[Math.round(turn(first) / (Math.PI / 4)) % 8] };
}
/**
 * Where the summary of a quest leads first (`leadsOf`): the nearest of that line's spots. Asked for on every
 * drawing of a map, so it is worked out anew only once a second.
 */
const led = new Map<string, { at: number; spots: { x: number; z: number }[] }>();
function ledTo(quest: (typeof QUESTS)[number]): { x: number; z: number } | null {
  let known = led.get(quest.id);
  if (!known || performance.now() - known.at > 1000) {
    known = { at: performance.now(), spots: leadsOf(quest, leadsHost).find((lead) => lead.spots?.length)?.spots ?? [] };
    led.set(quest.id, known);
  }
  const far = (spot: { x: number; z: number }): number => Math.hypot(spot.x - me.x, spot.z - me.z);
  return known.spots.length ? known.spots.reduce((best, spot) => (far(spot) < far(best) ? spot : best)) : null;
}
/**
 * The quest the player has picked out of the list (a click on its number, there or on a map): its mark is the
 * bright one on both maps. Kept on the device for each character.
 */
let activeQuest: string | null = null;
let activeKey = '';
function pickQuest(id: string): void {
  activeQuest = activeQuest === id ? null : id;
  if (activeQuest) localStorage.setItem(activeKey, activeQuest);
  else localStorage.removeItem(activeKey);
  showProgress();
}
function objectives(): { n: number; x: number; z: number; ready: boolean; active: boolean }[] {
  if (!log || !village) return [];
  return log.tracker().flatMap((entry, i): { n: number; x: number; z: number; ready: boolean; active: boolean }[] => {
    const quest = QUESTS.find((q) => q.id === entry.id);
    if (!quest) return [];
    const n = i + 1;
    const active = entry.id === activeQuest;
    // Where they stand is known even while their land, and they with it, is not built yet.
    const giver = village?.whereIs(quest.turnIn);
    if (entry.ready || !quest.goal) return giver ? [{ n, x: giver.x, z: giver.z, ready: true, active }] : [];
    // Every running quest has its mark (Antonia, 2026-12-29): where nothing else says where, it stands at whoever takes the quest in.
    const place = nextPlace(quest) ?? giver;
    return place ? [{ n, x: place.x, z: place.z, ready: false, active }] : [];
  });
}

/**
 * The area the player is in. Walking into a door (the cave's mouth outside, the pale arch inside) brings up the
 * loading screen and puts the player into the other area.
 */
let zone: ZoneId = 'glade';
/** The land the world is showing now: the player's own, or the one the creator's figure stands in. */
let landShown: ZoneId = 'glade';
/** The page's title names who is playing and the land they stand in: it follows the player through every door. */
let titled = '';
const retitle = (): void => {
  if (titled) document.title = `${titled} – ${tr(LANDS[zone].name)} – Glowmere`;
};
/** Which picture stands for a land. */
const sceneOf = (land: ZoneId): (typeof SCENES)[number] => (land === 'town' ? 'city' : land === 'wilds' || land === 'tangle' ? 'jungle' : land === 'gloom' ? 'gloom' : land === 'heron' ? 'sea' : land === 'sea' || land === 'isle' || land === 'fields' ? land : land === 'stagwall' || land === 'drove' || land === 'spire' ? 'fields' : LANDS[land].house ? 'tavern' : LANDS[land].warren ? 'cave' : 'forest');
/** On the way through a door or home: the picture is going up, and nobody walks or goes through a second door meanwhile. */
let travelling = false;
function travel([x, z]: [number, number], ry: number): void {
  if (travelling) return;
  cancelHome();
  standUp();
  autoWalk = false;
  travelling = true;
  // First the picture of where the way leads, then the step itself: the land there is built behind the picture.
  void curtain(sceneOf(zoneAt(x))).then(() => {
    Object.assign(me, { x, z, ry });
    travelling = false;
    window.setTimeout(() => void loading(1), 900);
  });
}
function doors(): void {
  const now = zoneAt(me.x);
  if (now !== zone) {
    const from = zone;
    zone = now;
    retitle();
    landShown = zone;
    world.enter(zone);
    // An inn has the inns' music, a land named in `LAND_MUSIC` its own; everywhere else the village score plays.
    audio.score(INNS[zone] ? 'tavern' : LAND_MUSIC[zone] ?? null);
    // A dungeon says at its door what it is, or how far somebody has already come in it. A moment later, so that
    // a game that only mirrors the creatures has heard how they stand.
    if (LANDS[zone].dungeon) {
      const entered = zone;
      window.setTimeout(() => {
        if (zone !== entered || !combat) return;
        const { up, all } = combat.standing(entered);
        showToast(up === all ? 'A dungeon: what falls here stays down. It fills again once it has stood empty for three minutes.' : `Somebody has been at work here: ${up} of ${all} still stand.`);
      }, 2600);
    }
    // On the deck of the Brine Lark the crossing begins: she sails for the shore her passenger did not come from.
    // Someone found on her deck with no shore behind them (a game opened at sea) is brought to Amberford.
    if (zone === 'sea') {
      const home = from !== 'town';
      voyage = { until: performance.now() + (from === 'town' || from === 'isle' ? VOYAGE : 6) * 1000, to: home ? SHIP_TO_TOWN : SHIP_TO_ISLE, ry: home ? Math.PI : 0 };
      showToast(home ? 'The Brine Lark casts off for Amberford.' : 'The Brine Lark casts off for Pirate Cove.');
    } else voyage = null;
  }
  if (travelling) return;
  // Nobody is put ashore in the middle of a talk with the bosun: the ship takes a few breaths longer.
  if (voyage && !el('talk').hidden) voyage.until = Math.max(voyage.until, performance.now() + 4000);
  if (voyage && performance.now() > voyage.until) {
    const { to, ry } = voyage;
    voyage = null;
    showToast('Land ho!');
    return travel(to, ry);
  }
  const door = DOORS.find((one) => one.zone === zone && Math.hypot(me.x - one.x, me.z - one.z) < one.r);
  // A gate between two lands is walked through. A door into or out of an inside is gone through on purpose:
  // whoever steps up to it is told how, once for each time they come to it.
  // Some gates open only once a land's own story is done.
  const held = !!door?.after && log?.phase(QUESTS.find((quest) => quest.id === door.after) ?? QUESTS[0]) !== 'done';
  if (door && !byHand(door) && held) {
    if (door !== doorTold) showToast(door.shut ?? 'This way is not open to you yet.');
  } else if (door && !byHand(door)) travel(door.to, door.ry);
  else if (door && door !== doorTold) showToast(door.ship ? 'Click the gangway or press E to board the Brine Lark' : 'Click the door or press E to go through');
  doorTold = door;
}
/** Doors into and out of an inside (an inn, a cave, a cellar, a barrow) open to a click or to E, not to walking into them. */
const byHand = (door: Door): boolean => !!(door.ship || LANDS[door.zone].warren || LANDS[zoneAt(door.to[0])].warren);
/** How long the Brine Lark is at sea, in seconds, and the crossing that is under way: when it ends and where. */
const VOYAGE = 34;
let voyage: { until: number; to: [number, number]; ry: number } | null = null;
let doorTold: Door | undefined;
/** Whether the swimmer has just been told that the current holds them: said once each time they swim out against it. */
let currentTold = false;
const doorSpot = new THREE.Vector3();
/** The door of this land that the pointer is over, if any. A door has no shape of its own: whatever passes close by its middle counts. */
function doorUnder(ray: THREE.Raycaster): Door | undefined {
  return DOORS.find((door) => door.zone === zone && byHand(door) && ray.ray.distanceToPoint(doorSpot.set(door.x, groundHeight(door.x, door.z) + 1.5, door.z)) < door.r + 0.6);
}
/**
 * The workplace of a trade under the pointer (Antonia, 2026-12-29: "wo ist denn die Esse?"): a forge, a loom, a
 * tanning rack. Fires burn in every camp, so only a cook's pointer takes one for a workplace.
 */
const benchSpot = new THREE.Vector3();
function benchUnder(ray: THREE.Raycaster): TradeId | undefined {
  return (Object.keys(STATIONS) as TradeId[]).find((trade) => (trade !== 'cooking' || trades?.knows('cooking')) && propsOf(zone, STATIONS[trade]?.kinds ?? []).some(([x, z]) =>
    ray.ray.distanceToPoint(benchSpot.set(x, groundHeight(x, z) + 0.9, z)) < 1.2 && benchSpot.distanceTo(ray.ray.origin) < 45));
}
/** Goes through a door from close by. A click on one further off walks up to it first (`walk`). */
function goThrough(door: Door, walk = false): void {
  if (walk && Math.hypot(me.x - door.x, me.z - door.z) > door.r + 4) return walkTo(door.x, door.z, door.r + 2, door.r + 4, () => goThrough(door));
  if (Math.hypot(me.x - door.x, me.z - door.z) <= door.r + 4) {
    if (door.ship && combat?.spirit) return showToast('No ship takes a spirit aboard.');
    // The Brine Lark takes nobody who has not seen enough of the first land.
    if (door.level && (log?.level ?? 1) < door.level) return showToast('The bosun shakes her head: not yet. Come back when you have seen more of the world.');
    // Into a house or out of one, a door opens.
    if (LANDS[door.zone].house || LANDS[zoneAt(door.to[0])].house) audio.door();
    return travel(door.to, door.ry);
  }
  audio.tooFar(editor.look.body === 1);
  showToast('Too far away');
}

let countTimer = 0;
/** The small line that says how far a quest has come, each time something counts for it. */
/** A line that begins with what a quest counts ("copper ore mined: 2/6") is set with a capital. */
const headed = (line: string): string => line.charAt(0).toUpperCase() + line.slice(1);
function showCount(line: string, ready: boolean): void {
  const count = el('count');
  count.textContent = headed(tr(line));
  count.hidden = false;
  // The last thing a quest needed gets the bigger sound: everything is done, time to go back.
  if (ready) audio.questReady();
  else audio.questStep();
  window.clearTimeout(countTimer);
  countTimer = window.setTimeout(() => (count.hidden = true), 2800);
}

let toastTimer = 0;
function showToast(text: string): void {
  // An amount of money in a line shows as its coins.
  toast.replaceChildren(...withCoins(tr(text)));
  toast.hidden = false;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (toast.hidden = true), 3200);
}

/**
 * The party: one frame per player with portrait, level, name and health. The player's own frame is
 * always the first. The frames are built when someone comes or goes and filled in every frame.
 */
/** The party this player is in; 0 while they play on their own. */
const myParty = (): number => figures.get(myId)?.target.party ?? 0;
/** Whether the player is in a party with at least one other: only then is there a party to leave. */
const inParty = (): boolean => !!myParty() && [...figures].some(([id, figure]) => id !== myId && figure.target.party === myParty());

/**
 * A small question in the middle of the screen with two answers: asking someone into the party, or being asked.
 * The first answer is the one set apart; `otherwise` is what the plain one does beyond closing the question, for a
 * question whose safe answer is to stand first (deleting a character: "Keep" first, "Delete for good" plain).
 */
function ask(text: string, yes: string, then: () => void, no: string, more?: [string, () => void], otherwise?: () => void): void {
  el('ask-text').textContent = text;
  el('ask-more').hidden = !more;
  if (more) {
    el('ask-more').textContent = tr(more[0]);
    el('ask-more').onclick = () => {
      el('ask').hidden = true;
      more[1]();
    };
  }
  el('ask-yes').textContent = tr(yes);
  el('ask-no').textContent = tr(no);
  el('ask-yes').onclick = () => {
    el('ask').hidden = true;
    then();
  };
  el('ask-no').onclick = () => {
    el('ask').hidden = true;
    otherwise?.();
  };
  el('ask').hidden = false;
}
/** Leaves the party, from the menu's button or from the menu of a party frame. */
function leaveParty(): void {
  net?.send({ t: 'leave' });
  el('settings').hidden = true;
  closeCardMenu();
}
el('party-leave').addEventListener('click', leaveParty);

/**
 * The menu of a party frame (Antonia, 2026-12-29: "need to be able to right click on the person here in a party
 * to leave party"): a right click on one of the frames at the top left opens it beside the pointer, in place of
 * the browser's own menu; on a touch screen, where there is no right click, a tap on a frame does. It is there
 * while the player is in a party, and so far holds one thing: leaving it. Anything pressed outside it, or
 * Escape, closes it.
 */
const cardMenu = el('card-menu');
function openCardMenu(name: string, at: { x: number; y: number }): void {
  el('card-menu-name').textContent = name;
  cardMenu.hidden = false;
  // It stays inside the window: near an edge it opens towards the middle.
  const box = cardMenu.getBoundingClientRect();
  cardMenu.style.left = `${Math.max(8, Math.min(at.x, window.innerWidth - box.width - 8))}px`;
  cardMenu.style.top = `${Math.max(8, Math.min(at.y, window.innerHeight - box.height - 8))}px`;
}
/** Closes the menu of a party frame. True when it was open. */
function closeCardMenu(): boolean {
  const open = !cardMenu.hidden;
  cardMenu.hidden = true;
  return open;
}
const cardUnder = (event: Event): HTMLElement | null => (event.target instanceof Element ? event.target.closest<HTMLElement>('.party-card') : null);
hudPlayers.addEventListener('contextmenu', (event) => {
  // The browser's menu (save the portrait as an image, and so on) never shows on a frame.
  event.preventDefault();
  const card = cardUnder(event);
  if (card && inParty()) openCardMenu(card.dataset.name ?? '', { x: event.clientX, y: event.clientY });
});
hudPlayers.addEventListener('pointerup', (event) => {
  const card = event.pointerType === 'touch' ? cardUnder(event) : null;
  if (card && inParty()) openCardMenu(card.dataset.name ?? '', { x: event.clientX, y: event.clientY });
});
window.addEventListener('pointerdown', (event) => {
  if (!(event.target instanceof Node && cardMenu.contains(event.target))) closeCardMenu();
}, true);
el('card-menu-leave').addEventListener('click', leaveParty);

/**
 * The companion a druid's help goes to (src/druid.ts): picked by a click on their frame and let go by another. With
 * nobody picked, each skill finds whoever needs it most.
 */
let friendId: number | null = null;
hudPlayers.addEventListener('click', (event) => {
  const id = Number(cardUnder(event)?.dataset.id ?? 0);
  if (!id || id === myId || editor.look.calling !== DRUID) return;
  friendId = friendId === id ? null : id;
  for (const card of hudPlayers.querySelectorAll<HTMLElement>('.party-card')) card.classList.toggle('party-picked', Number(card.dataset.id) === friendId);
  showToast(friendId ? `Your help goes to ${figures.get(id)?.target.name ?? ''}` : 'Your help finds its own way again');
});
/** Where a shape's head is, for a click on a druid who wears it: how high, how far before its middle, and how far round that counts. */
const FORM_HEADS: Record<Beastly, [high: number, ahead: number, round: number]> = { bear: [0.95, 0.75, 0.6], wolf: [0.85, 0.6, 0.5], ancient: [2.4, 0.4, 0.6], primal: [2.2, 1.7, 1.3] };
/** The voice of a druid's shape as it strikes: the bear's growl, the spirit bear's deeper one, a wolf's bark. A tree makes no sound. */
const shapeVoice = (form: Beastly): 'druid-bear' | 'spirit-bear' | 'bark' | null => (form === 'bear' ? 'druid-bear' : form === 'primal' ? 'spirit-bear' : form === 'wolf' ? 'bark' : null);
/** The player's own shape gives voice: as it strikes, and a bear as the druid turns into it. Not twice in the same breath (a skill that takes the shape strikes at once). */
let voicedAt = 0;
function voiceShape(form: Beastly): void {
  const voice = shapeVoice(form);
  if (!voice || performance.now() - voicedAt < 450) return;
  voicedAt = performance.now();
  audio.cue(voice);
}
/** What the others were last told of this player's shape, and when. */
let formTold: Form = 'natural';
let formToldAt = 0;

/**
 * A druid's lasting shapes as small buttons beside the skills (src/druid.ts): the one taken is lit, a click takes
 * another. They are there once a second shape is learned, so for nobody but a druid.
 */
const FORM_WORDS: Record<Form, [name: string, does: string]> = {
  natural: ['Your own shape', 'For Vigor, Bond and Instinct, and for whatever needs hands.'],
  bear: ['Bear', 'Takes 30% less harm, and stands in front.'],
  wolf: ['Wolf', 'A tenth quicker on its feet, and makes the pack quick.'],
  ancient: ['Old tree', ''],
  primal: ['Spirit bear', ''],
};
function drawForms(): void {
  const strip = el('forms');
  const known = combat?.forms() ?? [];
  strip.hidden = known.length < 2;
  if (strip.hidden) return;
  if (strip.dataset.known !== known.join()) {
    strip.dataset.known = known.join();
    strip.replaceChildren(...known.map((form) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'form-button';
      button.dataset.form = form;
      button.setAttribute('aria-label', tr(FORM_WORDS[form][0]));
      button.append(Object.assign(icon(`form-${form}`, 'form-icon'), { draggable: false }));
      describe(button, FORM_WORDS[form][0], () => [FORM_WORDS[form][1]]);
      button.addEventListener('click', () => combat?.shift(form));
      return button;
    }));
  }
  for (const button of strip.querySelectorAll<HTMLElement>('.form-button')) button.setAttribute('aria-pressed', String(button.dataset.form === combat?.form));
}

/**
 * A row of small signs, each an icon with the seconds it has left and, pointed at, a card that says what it is.
 * The row is only laid anew when what stands in it changes; otherwise the seconds are counted down in place, so
 * a card that is being read stays.
 */
const signsShown = new WeakMap<HTMLElement, string>();
function drawSigns(row: HTMLElement, list: { icon: string; name: string; left?: number; lines: string[] }[]): void {
  const key = list.map((sign) => `${sign.icon}:${sign.name}:${sign.lines.join('/')}:${sign.left === undefined ? '' : 's'}`).join('|');
  const seconds = (sign: { left?: number }): string => (sign.left === undefined ? '' : String(Math.ceil(sign.left)));
  if (signsShown.get(row) === key) {
    list.forEach((sign, at) => {
      const left = row.children[at]?.querySelector('.boon-left');
      if (left && left.textContent !== seconds(sign)) left.textContent = seconds(sign);
    });
    return;
  }
  signsShown.set(row, key);
  row.replaceChildren(...list.map((sign) => {
    const made = document.createElement('li');
    made.className = 'boon';
    made.append(icon(sign.icon, 'boon-icon'));
    if (sign.left !== undefined) {
      const left = document.createElement('span');
      left.className = 'boon-left';
      left.textContent = seconds(sign);
      made.append(left);
    }
    describe(made, sign.name, () => sign.lines);
    return made;
  }));
}
/**
 * What a druid has laid on the player, or the player as a druid on themselves (src/druid.ts), under the party's
 * frames; and what lies on the chosen creature (a stun, a slowing, a lingering hurt, a taunt, a druid's mark),
 * under its frame (a playtester, 2026-12-30).
 */
function drawBoons(): void {
  const boons: Boon[] = combat?.boons() ?? [];
  drawSigns(el('boons'), boons.map((boon) => ({ icon: boon.id, name: boon.name, left: boon.left, lines: boon.with ? [`With ${boon.with}`] : [] })));
  drawSigns(el('foe-woes'), (combat?.woes() ?? []).map((woe) => ({ icon: woe.icon, name: woe.name, left: woe.left, lines: [woe.does] })));
}

const partyCards = new Map<number, { hp: HTMLProgressElement; text: HTMLElement; level: HTMLElement; ribbon: HTMLElement }>();
const faces = new Map<string, string>();
/** The portrait of a look, drawn once and kept. */
function faceOf(look: Parameters<typeof portraitOf>[0]): string {
  const key = JSON.stringify(look);
  if (!faces.has(key)) faces.set(key, portraitOf(look));
  return faces.get(key) ?? '';
}
function listPlayers(players: PlayerState[]): void {
  partyCards.clear();
  // A picked companion who has left the party is picked no longer.
  if (!players.some((p) => p.id === friendId && myParty() && p.party === myParty())) friendId = null;
  hudPlayers.replaceChildren(
    ...players.filter((p) => p.id === myId || (myParty() && p.party === myParty())).sort((a, b) => Number(b.id === myId) - Number(a.id === myId)).map((p) => {
      const part = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string): HTMLElementTagNameMap[K] => {
        const made = document.createElement(tag);
        made.className = className;
        return made;
      };
      const card = part('li', `party-card seat-${p.hue}${p.id === friendId ? ' party-picked' : ''}`);
      card.dataset.name = p.name;
      card.dataset.id = String(p.id);
      const face = part('span', 'party-face');
      const picture = part('img', 'party-portrait');
      picture.src = faceOf(p.look);
      picture.alt = '';
      const level = part('span', 'party-level');
      face.append(picture, level);
      const name = part('span', 'party-name');
      name.textContent = p.name;
      const hp = part('progress', 'party-hp frame-hp');
      hp.max = 1;
      hp.setAttribute('aria-label', tr('Health'));
      const text = part('span', 'party-hp-text');
      // The ribbon that says "in a dungeon" (see `drawParty`): hidden until its player is in one.
      const ribbon = part('span', 'party-dungeon');
      ribbon.hidden = true;
      card.append(face, name, hp, text, ribbon);
      partyCards.set(p.id, { hp, text, level, ribbon });
      return card;
    }),
  );
}

function drawParty(): void {
  drawBoons();
  drawForms();
  for (const [id, card] of partyCards) {
    const mine = id === myId ? combat?.vitals : undefined;
    const other = figures.get(id)?.target;
    const share = mine ? mine.health / mine.most : (other?.hp ?? 1);
    card.hp.value = share;
    card.text.textContent = mine ? `${Math.ceil(mine.health)} / ${mine.most}` : `${Math.round(share * 100)} %`;
    card.level.textContent = String(mine ? (log?.level ?? 1) : (other?.level ?? 1));
    // In a dungeon the frame says so (Antonia, 2026-12-30: "a badge or something active that we are in a dungeon
    // right now ... a banner around our character picture"): the portrait's ring turns red and gold and a ribbon
    // hangs under the name. The player's own ribbon also counts what still stands there.
    const land = id === myId ? zone : other ? zoneAt(other.x) : null;
    const inside = !!land && !!LANDS[land].dungeon;
    if (card.ribbon.hidden === inside) {
      card.ribbon.hidden = !inside;
      card.ribbon.parentElement?.classList.toggle('party-in-dungeon', inside);
    }
    if (inside && land) {
      const line = id === myId ? dungeonLine(land) : tr('Dungeon');
      if (card.ribbon.textContent !== line) card.ribbon.textContent = line;
    }
  }
}

/** What the player's own ribbon says in a dungeon: how many still stand there, counted afresh once a second. */
let dungeonTally = { at: -Infinity, land: '', line: '' };
function dungeonLine(land: ZoneId): string {
  if (performance.now() - dungeonTally.at < 1000 && dungeonTally.land === land) return dungeonTally.line;
  const up = combat?.standing(land).up;
  dungeonTally = { at: performance.now(), land, line: tr(up === undefined ? 'Dungeon' : up > 0 ? `Dungeon · ${up} left` : 'Dungeon · cleared') };
  return dungeonTally.line;
}

/**
 * The frame of whoever is chosen, beside the player's own: a creature with its name, level and life, or the
 * villager the player is talking to, with their face.
 */
let chosenFoe: { kind: string; name: string; level: number; health: number; most: number; mood: 'foe' | 'tame' | 'elite' } | null = null;
let chosenNpc: NpcId | null = null;
/**
 * What the running quests want of creatures, things and people (src/wanted.ts): worked out anew whenever the quest
 * log changes, and looked up for whatever the pointer rests on and for whoever is chosen.
 */
let wanted: Wanted = NOTHING_WANTED;
/** A quest's name and what it still wants, as two rows: under the word at the pointer and under the target's frame. */
function questRows(lines: { quest: string; line: string }[], className: string): HTMLElement[] {
  return lines.flatMap(({ quest, line }) => [[`${className}-quest`, tr(quest)], [`${className}-goal`, headed(tr(line))]].map(([name, words]) => {
    const row = document.createElement('span');
    row.className = name;
    row.textContent = words;
    return row;
  }));
}
/** What stands under the target's frame right now, so that it is only laid anew when it changes. */
let targetWishes = '';
/** The villager who is turned towards the player: the one last spoken to, while the player is still near them. */
let attending: NpcId | null = null;
function drawTarget(): void {
  const frame = el('foe-frame');
  const face = el<HTMLImageElement>('foe-face');
  frame.hidden = !chosenFoe && !chosenNpc;
  // Under the frame: the running quests that want this creature beaten or something it carries, or this villager seen to.
  const wishes = wishLines(chosenFoe ? wanted.kinds.get(chosenFoe.kind) : chosenNpc ? wanted.folk.get(chosenNpc) : undefined);
  const told = JSON.stringify(wishes);
  if (told !== targetWishes) {
    targetWishes = told;
    el('foe-quests').replaceChildren(...questRows(wishes, 'target'));
    el('foe-quests').hidden = wishes.length === 0;
  }
  if (frame.hidden) return;
  // A creature shows its picture too, once that is taken (a moment after it is first chosen); until then, and for
  // one that has no shape of its own, the round holds its level alone. A strong one's picture has a golden trim.
  const picture = chosenFoe ? goalArtHost.picture(chosenFoe.kind, true) : null;
  // The round and the level in it take the tone of how the creature's level stands to the player's own, the same
  // five tones the maps use (Antonia, 2026-12-30: "the level and circle here should be colorized based on my
  // level. If I'm 20 and they're 19, then they should be green"). The name keeps the colour that says whether it attacks.
  const odds = chosenFoe ? ` target-odds-${oddsOf([chosenFoe.level, chosenFoe.level], log?.level ?? 1)}` : '';
  frame.className = `party-card target-card target-${chosenFoe ? chosenFoe.mood : 'friend'}${picture ? ' target-pictured' : ''}${odds}`;
  face.hidden = !!chosenFoe && !picture;
  el('foe-level').hidden = !chosenFoe;
  if (chosenFoe) {
    if (picture && face.dataset.kind !== chosenFoe.kind) {
      face.src = picture;
      face.dataset.kind = chosenFoe.kind;
    }
    el('foe-name').textContent = `${chosenFoe.mood === 'elite' ? '★ ' : ''}${tr(chosenFoe.name)}`;
    el('foe-level').textContent = String(chosenFoe.level);
    el<HTMLProgressElement>('foe-hp').value = chosenFoe.health / chosenFoe.most;
    el('foe-hp-text').textContent = `${chosenFoe.health} / ${chosenFoe.most}`;
  } else if (chosenNpc) {
    el('foe-name').textContent = tr(NPCS[chosenNpc].name);
    face.src = faceOf(villagerLook(chosenNpc));
    delete face.dataset.kind;
    el<HTMLProgressElement>('foe-hp').value = 1;
    el('foe-hp-text').textContent = '';
  }
}

/** What is worn shows on the player's own figure, in the world and on the character sheet. */
/** The merchant whose wares were opened last: walking away from them closes the window. */
let trading: NpcId | null = null;
let wornNow: () => Readonly<Partial<Record<Slot, string>>> = () => ({});
/**
 * What was worn when the bag last changed. A place that holds another piece than before has had something put on,
 * however that came about (a click in the bag, a piece bought, found or handed over that put itself on), and that
 * is heard: `audio.wear`.
 */
let wornBefore: Partial<Record<Slot, string>> | null = null;
function hearWorn(): void {
  const now = wornNow();
  const put = !!wornBefore && (Object.keys(now) as Slot[]).some((slot) => now[slot] !== wornBefore?.[slot]);
  if (wornBefore) wornBefore = { ...now };
  if (put) audio.wear();
}
function showGear(): void {
  // Without the helm, if the player does not want it drawn.
  const worn = shownOf(wornNow());
  // The same, as one short line for the other players' games.
  // After the worn things comes the waylight, for whoever has woken a Great Lantern: `w` and how many.
  gearCode = gearLine(worn) + (waylight ? `|w${waylight}` : '');
  const attire = attireOf(worn);
  attire.trappings.waylight = waylight || undefined;
  const elf = figures.get(myId)?.elf;
  if (elf) clothe(elf, attire);
  if (preview) clothe(preview, attire);
}

/** Gives back what a figure that has left the scene held on the graphics card. */
function scrap(figure: THREE.Object3D): void {
  figure.traverse(o=>{
    if(o instanceof THREE.Mesh || o instanceof THREE.Sprite){
      if(o instanceof THREE.Mesh) o.geometry.dispose();
      if(o instanceof THREE.SkinnedMesh) o.skeleton.dispose();
      for (const material of [o.material].flat()) {
        material.map?.dispose();
        material.dispose();
      }
    }
  });
}

let listed = '';
function onState(players: PlayerState[]): void {
  const seen = new Set<number>();
  for (const p of players) {
    seen.add(p.id);
    let figure = figures.get(p.id);
    if (!figure) {
      // Each player starts somewhere else in the idle routine, so two of them never scratch their noses in step.
      const elf = ranger(p.look, false, Math.random() * 14);
      // Turn first, then tilt: a figure that falls, falls along the way it faces.
      elf.group.rotation.order = 'YXZ';
      // Everyone else carries their name over their head. The player's own figure does not: they know who they are.
      if (p.id !== myId) elf.group.add(nameplate(p.name, `hsl(${p.hue} 80% 75%)`));
      elf.group.add(blobShadow(0.55));
      elf.group.position.set(p.x, footing(p.x, p.z), p.z);
      scene.add(elf.group);
      figure = { elf, target: p, lift: 0, channel: null };
      figures.set(p.id, figure);
      if (p.id === myId) {
        Object.assign(me, { x: p.x, z: p.z, ry: firstFacing ?? p.ry });
        firstFacing = null;
        showGear();
        // Only now is it known where the player stands. The land there is built behind the loading screen, which
        // goes once it has been drawn: the starting village is never shown on the way to somewhere else.
        doors();
        requestAnimationFrame(() => requestAnimationFrame(() => void loading(1)));
      }
    }
    figure.target = p;
    // Someone else changed what they wear: their figure changes with it.
    if (p.id !== myId && p.gear !== undefined && p.gear !== figure.gear) {
      figure.gear = p.gear;
      const theirs = attireOf(wornFrom(p.gear));
      theirs.trappings.waylight = Number(p.gear.split('|').find((part) => /^w\d+$/.test(part))?.slice(1)) || undefined;
      clothe(figure.elf, theirs);
    }
  }
  for (const [id, figure] of figures) {
    if (seen.has(id)) continue;
    scene.remove(figure.elf.group);
    // A tree's materials are every tree's: a druid's shapes give back what is theirs themselves.
    for (const made of Object.values(figure.shapes ?? {})) {
      figure.elf.group.remove(made.group);
      made.dispose();
    }
    scrap(figure.elf.group);
    figures.delete(id);
  }
  const key = players.map((p) => `${p.id}:${p.name}:${p.party}`).join('|');
  if (key !== listed) {
    listed = key;
    listPlayers(players);
    const mates = players.filter((p) => myParty() && p.party === myParty()).length;
    el('party-name').textContent = mates > 1 ? tr(`Party of ${mates}`) : '';
    el('party-leave').hidden = mates < 2;
    // The party has changed: a menu that was open on one of its frames no longer fits.
    closeCardMenu();
  }
}

/** Whether the list of quests on the screen is shown at all: switched in the quest book, kept on the device. */
const LIST_KEY = 'glimmerholt.questlist';
const listShown = (): boolean => localStorage.getItem(LIST_KEY) !== 'off';
/** Opens the quest book, at a quest if one is named. A talk that is open ends: both are pages in the same place. */
function openBook(id?: string): void {
  dialogue?.close();
  questbook?.open(id);
}
/** What quests handed out for their work is taken back, unless another running quest works with the same thing. */
function takeBack(quests: Quest[]): void {
  const still = new Set(log?.taken().map((id) => QUESTS.find((quest) => quest.id === id)?.carries));
  for (const { carries } of quests) if (carries && !still.has(carries)) bagNow?.spend(carries);
}
/** A quest is given up in the quest book: the log forgets it, and its giver offers it again. */
function giveUp(quest: Quest): void {
  if (!log) return;
  if (activeQuest === quest.id) {
    activeQuest = null;
    localStorage.removeItem(activeKey);
  }
  log.abandon(quest);
  takeBack([quest]);
  showToast(`Quest given up: ${quest.title}`);
}
/**
 * A teacher's tasks are for whoever holds the trade (Antonia, 2026-12-29): the ones that were taken without it, or
 * whose trade was given up, have gone back to their teachers. Says so.
 */
function wentBack(quests: Quest[]): void {
  if (!quests.length) return;
  takeBack(quests);
  showToast(quests.length === 1 ? `Given back: ${quests[0].title}. Learn its trade first.` : `${quests.length} trade tasks were given back. Learn a trade first, then its teacher has the task for you.`);
}

/** Redraws everything that shows quest progress: tracker, level, markers, what lies in the grass. */
/**
 * The Great Lanterns this character has woken (src/spirestory.ts): the Lantern Spire burns for whoever has lit
 * it, and their waylight is as bright as the number of lanterns they have woken.
 */
let waylight = 0;
function keepLights(): void {
  const mine = log;
  if (!mine) return;
  const phaseOf = (id: string): string => {
    const quest = QUESTS.find((one) => one.id === id);
    return quest ? mine.phase(quest) : 'locked';
  };
  const spire = phaseOf('spire-lantern');
  lightSpire(spire === 'done' || spire === 'ready' || (spire === 'active' && mine.counted('great-lantern') > 0));
  const woken = GREAT_LANTERNS.filter((id) => phaseOf(id) === 'done').length;
  if (woken === waylight) return;
  waylight = woken;
  showGear();
}
function showProgress(): void {
  if (!log || !village) return;
  village.refresh();
  keepLights();
  // What the running quests want now; the word at the pointer and the target's frame are brought up to date with it.
  wanted = wantedBy(log, (item) => bagNow?.stacks.find((stack) => stack.id === item)?.count ?? 0);
  drawTarget();
  lookUnder();
  // The list on the screen holds a few quests: the ones set to stand in it, and the one picked out on the maps.
  // Each keeps the number it has in the quest book, which holds them all.
  const running = log.tracker().map((entry, i) => ({ ...entry, n: i + 1 }));
  const listed = running.filter((entry) => entry.listed || entry.id === activeQuest);
  el('quests-list').replaceChildren(
    ...listed.map((entry) => {
      const row = document.createElement('li');
      const active = entry.id === activeQuest;
      row.className = `quest${entry.ready ? ' quest-ready' : ''}${active ? ' quest-active' : ''}`;
      // The whole entry is a button: a click opens the quest's page in the quest book.
      const open = document.createElement('button');
      open.type = 'button';
      open.className = 'quest-open';
      open.addEventListener('click', () => openBook(entry.id));
      // Pointed at, the entry says what the quest still wants, where it is handed in and what it pays.
      describe(open, entry.title, () => [...questCard(entry), 'Click to open it in the quest book.']);
      // Its number is a button of its own: a click picks the quest out, and its mark is the bright one on the maps.
      const gem = document.createElement('button');
      gem.type = 'button';
      gem.className = 'quest-gem';
      gem.dataset.n = String(entry.n);
      gem.setAttribute('aria-pressed', String(active));
      gem.setAttribute('aria-label', tr(entry.title));
      gem.addEventListener('click', () => pickQuest(entry.id));
      describe(gem, entry.title, () => [active ? 'Highlighted on the maps. Click to end that.' : 'Click to highlight it on the maps.']);
      const title = document.createElement('span');
      title.className = 'quest-title';
      title.textContent = tr(entry.title);
      const line = document.createElement('span');
      line.className = 'quest-line';
      line.textContent = tr(entry.line);
      // While there is work left, what it asks for stands before the line as small pictures.
      const quest = QUESTS.find((one) => one.id === entry.id);
      if (quest && !entry.ready) line.prepend(...goalPictures(quest, goalArtHost, 'goal-art', false, true));
      open.append(title, line);
      row.append(gem, open);
      return row;
    }),
  );
  // What does not stand in the list is one click away, in the quest book.
  const more = el('quests-more');
  more.hidden = listed.length === running.length;
  more.textContent = tr(`${running.length - listed.length} more in the quest book`);
  el('quests').hidden = running.length === 0 || !listShown();
  questbook?.draw();
  const xp = el<HTMLProgressElement>('level-bar');
  xp.value = log.levelProgress;
  // The medallions at the bar's ends: the level now and the one to come.
  el('level-now').textContent = String(log.level);
  el('level-next').textContent = String(log.level + 1);
  // The level bar changes colour the further it fills.
  for (let far = 0; far < 4; far++) xp.classList.toggle(`xp-far-${far}`, far === Math.min(Math.floor(log.levelProgress * 4), 3));
  if (log.isDone('stones')) world.awaken();
  if (shownXp >= 0 && log.xp > shownXp) showXpGain(log.xp - shownXp);
  shownXp = log.xp;
  if (shownLevel && log.level > shownLevel) showLevelUp(log.level);
  shownLevel = log.level;
  combat?.levelChanged();
}

/** Experience gained: the amount floats up from the level bar and the bar flashes. */
function showXpGain(amount: number): void {
  const pop = document.createElement('p');
  pop.className = 'xp-pop';
  pop.textContent = tr(`+${amount} XP`);
  pop.addEventListener('animationend', () => pop.remove());
  document.body.append(pop);
  const bar = el('level-bar');
  bar.classList.remove('bar-xp-flash');
  void bar.offsetWidth; // lets the flash start again when XP comes in quick succession
  bar.classList.add('bar-xp-flash');
}

let levelUpTimer = 0;
/** The level whose news the small button above the bar still offers. */
let levelToRead = 0;
/**
 * A new level: its news in the middle of the screen, a golden glow over the picture and golden motes rising
 * round the figure (a playtester, 2026-12-30: "more visual feedback when you level up", and "i got a levelup
 * midcombat but i didnt have time to read what i gained because it went away so quickly"). The news stays six
 * seconds, nine with a new skill, lets clicks through to the fight, and can be called up again from a small
 * button above the bar for as long as it has not been read: opened from there (`again`) it stays until closed.
 */
function showLevelUp(level: number, again = false): void {
  el('levelup-title').textContent = tr(`Level ${level}`);
  const { lines, skills } = levelNews(level, editor.look.calling);
  const part = (className: string, text: string): HTMLElement => {
    const made = document.createElement('span');
    made.className = className;
    made.textContent = tr(text);
    return made;
  };
  el('levelup-news').replaceChildren(
    ...lines.map((line) => {
      const row = document.createElement('li');
      row.textContent = tr(line);
      return row;
    }),
    // A new skill gets a card of its own: its picture, its name and the key that uses it.
    ...skills.map((skill) => {
      const row = document.createElement('li');
      row.className = 'levelup-skill';
      row.append(icon(skill.id, 'levelup-skill-icon'), part('levelup-skill-over', 'New skill'), part('levelup-skill-name', skill.name), part('levelup-skill-key', `Press ${skill.key} to use it`));
      return row;
    }),
  );
  el('levelup').hidden = false;
  el('levelup').classList.toggle('levelup-kept', again);
  window.clearTimeout(levelUpTimer);
  if (again) return;
  audio.levelUp();
  const glow = el('levelup-glow');
  glow.hidden = true;
  void glow.offsetWidth; // lets the glow start again when two levels come close together
  glow.hidden = false;
  const mine = figures.get(myId);
  if (mine) greenLight(mine, RISEN);
  levelToRead = level;
  const chip = el('levelup-again');
  chip.textContent = `${tr(`Level ${level}`)}: ${tr('what is new?')}`;
  chip.hidden = false;
  levelUpTimer = window.setTimeout(() => (el('levelup').hidden = true), skills.length ? 9000 : 6000);
}
el('levelup-glow').addEventListener('animationend', () => (el('levelup-glow').hidden = true));
el('levelup-again').addEventListener('click', () => {
  el('levelup-again').hidden = true;
  showLevelUp(levelToRead, true);
});
el('levelup-close').addEventListener('click', () => {
  window.clearTimeout(levelUpTimer);
  el('levelup').hidden = true;
});

/** Motes rise round a figure: green for mending, golden for a new level. A light that still showed is put out and given back before the new one starts. */
/**
 * A boon has reached these players (Antonia, 2026-12-30: "there should be a sound, and ... a little particle effect
 * on each member of the party that received it ... the icon ... floating above their heads for a short moment,
 * maybe pulsating"): over each of them the boon's icon floats for a moment in a rise of motes of its colour; where
 * it was for a whole party a ring of light runs out over the ground from whoever called it; and whoever stands near
 * hears it, each kind of boon in notes of its own.
 */
const rings: ReturnType<typeof boonRing>[] = [];
function showBoon(reached: number[], sign: string, colour: string, around?: number): void {
  let near = Infinity;
  const away = (id: number, at: { x: number; z: number }): number => (id === myId ? 0 : Math.hypot(at.x - me.x, at.z - me.z));
  for (const id of reached) {
    const figure = figures.get(id);
    if (!figure) continue;
    greenLight(figure, boonTones(colour));
    if (figure.boon) {
      figure.elf.group.remove(figure.boon.sign);
      figure.boon.sign.material.dispose();
    }
    // Over the head of whatever stands there: a druid's shape is lower or far taller than a figure.
    figure.boon = boonSign(icon(sign, '').src, figure.shape ? FORM_HEADS[figure.shape.form][0] + 1 : 2.75);
    figure.elf.group.add(figure.boon.sign);
    near = Math.min(near, away(id, figure.target));
  }
  const caller = around === undefined ? undefined : figures.get(around);
  if (caller && around !== undefined) {
    const at = around === myId ? me : caller.target;
    // It runs over the ground as it lies, and over the water's surface where there is water.
    const ring = boonRing(colour, { x: at.x, z: at.z }, (x, z) => Math.max(footing(x, z), waterLevel(x, z)));
    scene.add(ring.ring);
    rings.push(ring);
    near = Math.min(near, away(around, at));
  }
  const share = Math.max(1 - near / 26, 0) ** 2;
  if (share > 0) audio.boon(share, sign);
  // The wash over the ground is heard as well as seen.
  if (share > 0 && caller) audio.wash(share);
}

function greenLight(figure: Figure, tones?: Rising): void {
  if (figure.mend) {
    figure.mend.update(60);
    figure.elf.group.remove(figure.mend.group);
  }
  figure.mend = mending(tones);
  figure.elf.group.add(figure.mend.group);
}

/**
 * A druid's figure takes a shape, or its own again (src/forms.ts): the figure itself is put away and the shape
 * stands in its place, in a rise of green motes. A shape is built the first time it is taken and kept with the figure.
 */
function reshape(figure: Figure, form: Form): void {
  if ((figure.shape?.form ?? 'natural') === form) return;
  if (figure.shape) figure.elf.group.remove(figure.shape.made.group);
  figure.shape = undefined;
  figure.elf.figure.visible = form === 'natural';
  if (form !== 'natural') {
    const made = ((figure.shapes ??= {})[form] ??= shapeOf(form, figure.target.look));
    made.appear();
    figure.elf.group.add(made.group);
    figure.shape = { form, made };
  }
  greenLight(figure);
}

/**
 * A spell of mending has reached these players: green motes rise round each of them, and whoever stands within
 * earshot hears the spell. Mending again while the light still shows starts it afresh.
 */
function showMending(reached: number[]): void {
  let heard = false;
  for (const id of reached) {
    const figure = figures.get(id);
    if (!figure) continue;
    greenLight(figure);
    heard ||= id === myId || Math.hypot(figure.target.x - me.x, figure.target.z - me.z) < 20;
  }
  if (heard) audio.cue('mend');
}

/**
 * Working on a thing takes a moment: gathering, lighting a lamp, opening a chest. Walking off, starting a skill
 * or being bitten breaks it off.
 */
let bagNow: Bag | null = null;
let trades: Trades | null = null;
/** A trade with another player, asked for or open (src/trade.ts). */
let trade: Trade | null = null;
/** The gathering places as the world keeps them (src/nodes.ts), and what the server said was empty before they were built. */
let nodes: Nodes | null = null;
let emptyOnEntry: [number, number][] = [];
let admin: Admin | null = null;
let noted = 0;
let opening: { target: Target; left: number; whole: number; all: boolean } | null = null;
/** What is still in a chest that was opened but not emptied, so nothing in it can be taken twice. */
const chestLeft = new Map<string, { coins: number; item: string | null }>();
/** Whether a thing lies on the ground and is worked on bent down to it. A lamp on its post and a line in the water are worked standing. */
const liesLow = (target: Target): boolean => !target.kindle && target.node?.shape !== 'water';
/** The float of a fishing line, on the water while someone fishes. */
const bobber = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffe2d0' }));
bobber.visible = false;
scene.add(bobber);
function stopOpening(why?: string): void {
  if (!opening) return;
  opening = null;
  bobber.visible = false;
  audio.rustle(false);
  el('cast').hidden = true;
  if (why) showToast(why);
}
function keepOpening(dt: number): void {
  if (!opening || !bagNow) return;
  if (me.moving || combat?.casting || combat?.fallen) return stopOpening('Interrupted');
  opening.left -= dt;
  el<HTMLProgressElement>('cast-bar').value = 1 - opening.left / opening.whole;
  if (opening.left > 0) return;
  const { target, all } = opening;
  stopOpening();
  if (target.node) {
    // The water is never used up. A vein, a herb or a dig site is everybody's: the server says who gets what is
    // there, and the place is empty for all until it comes back.
    if (target.node.shape === 'water') trades?.gathered(target.node);
    else nodes?.want(target);
    return;
  }
  if (!target.chest) {
    if (target.ware && log?.note(target.ware, target.id) && target.kindle) showToast(target.told ?? 'The lamp wakes.');
    return;
  }
  // The chest shows what is in it; it counts as opened for good once it is empty.
  const inside = chestLeft.get(target.id) ?? { coins: target.chest.coins, item: target.chest.item };
  chestLeft.set(target.id, inside);
  audio.questStep();
  combat?.search(inside, all, () => {
    chestLeft.delete(target.id);
    bagNow?.open(target.id);
    village?.refresh();
  });
}

/**
 * Fishing: whoever has learned it and carries a rod uses the rod wherever they stand at water. The line goes into
 * the nearest water deep enough for a fish, the way the figure looks first; there are no marked fishing spots.
 */
function fish(): void {
  if (!log || !trades || homeLeft > 0 || opening || combat?.casting || combat?.spirit) return;
  const refusal = trades.refuses(FISHING);
  if (refusal) return showToast(refusal === 'You have not learned Fishing' ? `You have not learned Fishing. Marek Longline in Amberford teaches it from level ${TRADE_LEVEL}.` : refusal);
  if (combat?.fighting) return showToast('Not in a fight');
  if (figures.get(myId)?.wet) return showToast('Fish from the bank, not from in the water.');
  let spot: [number, number] | null = null;
  search: for (const out of [2.5, 4, 5.5, 7]) {
    for (let turn = 0; turn < 12; turn++) {
      const way = me.ry + (turn % 2 ? 1 : -1) * Math.ceil(turn / 2) * (Math.PI / 6);
      const [x, z] = [me.x + Math.sin(way) * out, me.z + Math.cos(way) * out];
      if (waterLevel(x, z) - groundHeight(x, z, true) > 0.4) {
        spot = [x, z];
        break search;
      }
    }
  }
  if (!spot) return showToast('Stand at the water to fish.');
  bobber.position.set(spot[0], waterLevel(spot[0], spot[1]) + 0.04, spot[1]);
  bobber.visible = true;
  use({ id: 'fishing', object: bobber, x: spot[0], z: spot[1], range: 9, live: true, node: FISHING, work: FISHING.work });
}

/**
 * How near a quest thing somebody has to stand to work a skill on it: within arm's reach for a blow, a few steps
 * for a spell or for what is done to oneself, four metres for a blow that goes all round.
 */
const riteReach = (skill: string): number => {
  const used = SKILLS.find((one) => one.id === skill);
  const range = used?.range ?? 0;
  // A blow that goes all round reaches as far round a thing as it does round a creature.
  return used?.effect === 'whirl' ? 4 : range > 0 && range < 5 ? 2.6 : 7;
};
/** Whether the player carries an item; set once the bag is there. */
let carrying: (item: string) => boolean = () => false;
/** A live quest thing right here that waits for this skill: the fight code gives the skill to it instead of to a creature. */
function riteSpot(skill: string): { x: number; z: number } | null {
  if (!village) return null;
  const near = village.targets.filter((target) => target.rite === skill && target.live && Math.hypot(target.x - me.x, target.z - me.z) <= riteReach(skill));
  return near.sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0] ?? null;
}

/**
 * What a skill does for a quest besides its own work: a thing that waits for a rite counts when its skill is cast
 * within a few steps of it, and someone who can be mended counts when a healing skill is cast beside them.
 */
function rite(skill: string): void {
  if (!log || !village) return;
  let counted = false, early = false;
  // Whose turn it is among things that have an order: read once, so one cast never wakes two in a row.
  const turn = new Map<string, number>();
  for (const target of village.targets) {
    if (target.rite !== skill || !target.live || !target.ware || Math.hypot(target.x - me.x, target.z - me.z) > riteReach(skill)) continue;
    if (!turn.has(target.ware)) turn.set(target.ware, log.counted(target.ware));
    // Things that have an order answer only in their turn.
    if (target.order !== undefined && target.order !== turn.get(target.ware)) {
      early = true;
      continue;
    }
    if (log.note(target.ware, target.id)) counted = true;
  }
  if (early && !counted) showToast('Not this one yet.');
  for (const [ware, mend] of Object.entries(BESIDE)) {
    if (!mend.skills.includes(skill)) continue;
    for (const id of mend.whom) {
      const at = village.whereIs(id as NpcId);
      if (at && Math.hypot(at.x - me.x, at.z - me.z) <= 7 && log.note(ware, id)) counted = true;
    }
  }
  if (counted) {
    audio.questStep();
    village.refresh();
  }
}

function use(target: Target, all = false): void {
  if (!log) return;
  if (target.npc) {
    questbook?.close();
    dialogue?.open(target.npc);
    return;
  }
  // A thing that waits for a skill is not worked by hand.
  if (target.rite) return showToast(`${tr('Stand here and use')} ${tr(skillName(target.rite))}.`);
  // Watched things are only taken unseen, and some work needs what a quest handed out for it.
  if (target.unseen && !combat?.hidden) return showToast('Someone is watching. Vanish first.');
  if (target.needs && !carrying(target.needs)) return showToast(`${tr('You need this for it:')} ${tr(ITEMS[target.needs]?.name ?? target.needs)}`);
  if (target.order !== undefined && target.ware && target.order !== log.counted(target.ware)) return showToast('Not this one yet.');
  if (homeLeft > 0 || opening || combat?.casting || !target.live) return;
  const refusal = target.node ? trades?.refuses(target.node) : null;
  if (refusal) return showToast(refusal);
  const whole = target.chest ? 3 : target.node?.shape === 'water' ? 4 : 1.8;
  opening = { target, left: whole, whole, all };
  el('cast-name').textContent = tr(target.chest ? 'Opening the chest' : (target.work ?? (target.kindle ? 'Lighting the lamp' : 'Gathering')));
  el<HTMLProgressElement>('cast-bar').value = 0;
  el('cast').hidden = false;
  if (target.chest) audio.bag('open');
  if (liesLow(target)) audio.rustle(true);
  // The figure turns to what it works on, so it bends down to the thing and not past it.
  if (Math.hypot(target.x - me.x, target.z - me.z) > 0.2) me.ry = Math.atan2(target.x - me.x, target.z - me.z);
}

/**
 * Sitting down on a bench or a chair (`src/seats.ts`), by a click on it or with E from close by. The figure walks to
 * where its feet will stand before the seat, turns its back to it and sits; its place in the world stays where its
 * feet are. A step, a jump, a spell, work or a fight gets it up again.
 */
let sitting: (Place & { seat: Seat; down: boolean; told: number }) | null = null;
function sitOn(seat: Seat): void {
  if (!myId || combat?.fallen || combat?.spirit || combat?.casting || opening || homeLeft > 0) return;
  if (combat?.fighting) return showToast('Not in the middle of a fight.');
  const place = placeOn(seat, me, footing);
  // Already sitting right there: nothing to do.
  if (sitting?.down && Math.hypot(sitting.x - place.x, sitting.z - place.z) < 0.1) return;
  // From further off the figure walks up to the seat first, and sits down then.
  if (Math.hypot(me.x - place.x, me.z - place.z) > 3.6) return walkTo(place.x, place.z, 2.6, 3.6, () => sitOn(seat));
  // Somebody else sits there already, or stands in the way.
  const near = (x: number, z: number): boolean => Math.hypot(x - place.x, z - place.z) < 0.55;
  if ([...figures].some(([id, figure]) => id !== myId && near(figure.target.x, figure.target.z)) || village?.targets.some((t) => t.npc && near(t.x, t.z))) return showToast('That seat is taken');
  autoWalk = false;
  sitting = { ...place, seat, down: false, told: 0 };
}
function standUp(): void {
  if (sitting?.down) net?.send({ t: 'act', kind: 'stand' });
  sitting = null;
}
/** The way to the seat, with nobody steering: round the chair if need be, up to it, the back turned to it, and down. */
function settle(dt: number): void {
  if (!sitting || sitting.down) return;
  const to = sitting.via ?? sitting;
  const [dx, dz] = [to.x - me.x, to.z - me.z];
  const gap = Math.hypot(dx, dz);
  // Carried off meanwhile (a door, the homestone): nobody walks back across the land to a bench.
  if (gap > 8) return standUp();
  if (gap > 0.03) {
    const step = Math.min(MOVE_SPEED * dt, gap);
    me.x += (dx / gap) * step;
    me.z += (dz / gap) * step;
    if (gap > 0.3) me.ry = Math.atan2(dx, dz);
    me.moving = true;
    return;
  }
  if (sitting.via) return void (sitting.via = undefined);
  Object.assign(me, { x: sitting.x, z: sitting.z, ry: sitting.ry, moving: false });
  const turned = figures.get(myId)?.elf.group.rotation.y ?? sitting.ry;
  if (Math.abs(Math.atan2(Math.sin(sitting.ry - turned), Math.cos(sitting.ry - turned))) < 0.4) {
    sitting.down = true;
    feats?.mark('sat');
  }
}
/** Once a frame: what gets a sitter up without a step of their own, and the others are told now and then who sits. */
function keepSitting(dt: number): void {
  if (!sitting) return;
  if (combat?.fallen || combat?.casting || combat?.channel || combat?.fighting || opening || homeLeft > 0 || figures.get(myId)?.wet) return standUp();
  if (!sitting.down) return;
  if (Math.hypot(me.x - sitting.x, me.z - sitting.z) > 0.05) return standUp();
  // Said again every two seconds, so someone who comes by later sees it too.
  if ((sitting.told -= dt) <= 0) {
    sitting.told = 2;
    net?.send({ t: 'act', kind: 'sit' });
  }
}
const seatOver = (ray: THREE.Raycaster): Seat | undefined => seatUnder(ray.ray, zone, footing);

/**
 * What the pointer is over: the name of the pointer picture for it (`kind`) and the word shown beside the pointer
 * for what a click would do there (`word`, in English; it is translated when shown).
 */
interface Over {
  /** `foe` is a living creature a running quest wants: it has no pointer picture of its own. */
  kind: 'quest-ready' | 'quest-offer' | 'quest-waiting' | 'trade' | 'talk' | 'work' | 'take' | 'door' | 'foe';
  word: string;
  /** What a thing is called, in the player's language: it then stands first, and the word for what a click does under it. */
  name?: string;
  /** The running quests that want this thing, creature or person, each with what it still wants: shown under the word. */
  quests?: { quest: string; line: string }[];
}
/** What the pointer is over, or `null` over nothing a click would act on. */
/** A door under the pointer, over the way into or out of an inn, a cave, a cellar. */
function doorOver(ray: THREE.Raycaster): Over | null {
  const door = doorUnder(ray);
  if (!door) return null;
  const [inside, leadsInside] = [!!LANDS[door.zone].warren, !!LANDS[zoneAt(door.to[0])].warren];
  // Its name first: the land it leads to (Antonia, 2026-12-30, of a cave mouth that only said "Enter": "show me a
  // name on hover"), and under it what a click does.
  return { kind: 'door', word: inside === leadsInside ? 'Go through' : leadsInside ? 'Enter' : 'Leave', name: tr(LANDS[zoneAt(door.to[0])].name) };
}
function pointsAt(ray: THREE.Raycaster): Over | null {
  // A spirit touches nothing but doors.
  if (combat?.spirit) return doorOver(ray);
  const over = village?.targets.find((t) => (t.npc || t.live) && ray.intersectObject(t.object, true).length > 0);
  if (over?.npc) {
    // Whoever a running quest wants a skill worked beside says so.
    const quests = wishLines(wanted.folk.get(over.npc));
    // Someone with a quest shows its sign, a merchant the bag, anyone else the hand.
    const sign = log?.marker(over.npc);
    if (sign) return sign === 'turnIn' ? { kind: 'quest-ready', word: 'Hand in', quests } : sign === 'offer' ? { kind: 'quest-offer', word: 'Quest', quests } : { kind: 'quest-waiting', word: 'Talk', quests };
    // A teacher is talked to, also one who sells what a pupil needs: the bag's pointer is a merchant's.
    return NPCS[over.npc].wares && !NPCS[over.npc].teaches ? { kind: 'trade', word: 'Trade', quests } : { kind: 'talk', word: 'Talk', quests };
  }
  // A small gear over a thing to work on, a reaching hand over a fallen creature that can be searched. A thing a
  // running quest counts, and a vein or a herb whose yield one wants, say which quest and how far it is.
  if (over) {
    const wishes = over.node ? wanted.items.get(over.node.item) : over.ware ? [wanted.wares.get(over.ware)].flatMap((wish) => (wish ? [wish] : [])) : undefined;
    // What is not worked by hand names the skill it waits for.
    // A thing says what it is (Antonia, 2026-12-30: "it should say the name"): a quest's thing by its ware, a herb or a vein by what it gives.
    const name = over.chest ? thingName('chest') : over.node ? (ITEMS[over.node.item] ? tr(ITEMS[over.node.item].name) : undefined) : thingName(over.ware);
    return { kind: 'work', word: over.chest ? 'Open' : over.rite ? skillName(over.rite) : over.kindle ? 'Light' : over.node ? (over.node.shape === 'dig' ? 'Dig' : 'Gather') : 'Take', name, quests: wishLines(wishes) };
  }
  if (combat?.carries(ray)) return { kind: 'take', word: 'Search' };
  // A living creature that a running quest wants beaten, or that carries what one asks for: its name, the quest and how far it is.
  const foe = wanted.kinds.size ? combat?.under(ray, (kind) => wanted.kinds.has(kind)) : null;
  const hunted = foe ? wishLines(wanted.kinds.get(foe.kind)) : [];
  if (foe && hunted.length) return { kind: 'foe', word: foe.name, quests: hunted };
  const door = doorOver(ray);
  if (door) return door;
  // The gear over the workplace of a trade, with the trade's name: a click opens the Trades window at it.
  const bench = benchUnder(ray);
  if (bench) return { kind: 'work', word: TRADES[bench].name };
  // The gear again over a bench or a chair to sit on, but not over the one the player sits on already.
  const seat = seatOver(ray);
  return seat && seat !== sitting?.seat ? { kind: 'work', word: 'Sit' } : null;
}
const overWord = el('over-word');
let overSaid = '';
/**
 * Shows what the pointer is over: its picture on `on` (the scene under a free pointer, the mark in the middle of the
 * view in look mode) and its word beside it. The word follows a free pointer (`at`); in look mode its place is the
 * style sheet's.
 */
function showOver(on: HTMLElement, over: Over | null, at?: { x: number; y: number }): void {
  if (over) on.dataset.over = over.kind;
  else delete on.dataset.over;
  overWord.hidden = !over;
  if (!over) return;
  // The word, and under it each quest that wants what is pointed at. Laid anew only when it changes: this runs
  // with every move of the pointer.
  const said = JSON.stringify([over.word, over.name ?? '', over.quests ?? []]);
  if (said !== overSaid) {
    overSaid = said;
    // A thing with a name says the name first and what a click does under it, smaller.
    const lines = (over.name ? [['over-word-word', over.name], ['over-word-act', tr(over.word)]] : [['over-word-word', tr(over.word)]]).map(([name, words]) => {
      const line = document.createElement('span');
      line.className = name;
      line.textContent = words;
      return line;
    });
    overWord.replaceChildren(...lines, ...questRows(over.quests ?? [], 'over'));
    overWord.classList.toggle('over-word-named', !!over.name);
    overWord.classList.toggle('over-word-card', !!over.quests?.length);
  }
  overWord.classList.toggle('over-word-middle', !at);
  // Near the right edge of the window the word stands left of the pointer, so it is never cut off; a card with
  // quest lines needs more room there, and near the foot of the window it stands above the pointer.
  overWord.classList.toggle('over-word-left', !!at && at.x > window.innerWidth - (over.quests?.length ? 320 : 150));
  overWord.classList.toggle('over-word-up', !!at && at.y > window.innerHeight - 150);
  overWord.style.left = at ? `${at.x}px` : '';
  overWord.style.top = at ? `${at.y}px` : '';
}
/** Where a free pointer was last seen over the scene, to look again at what is under it once a click has changed that. */
let hovered: { x: number; y: number } | null = null;
function lookUnder(): void {
  if (!hovered || !myId || !village) return;
  ray.setFromCamera(new THREE.Vector2((hovered.x / window.innerWidth) * 2 - 1, -(hovered.y / window.innerHeight) * 2 + 1), camera);
  showOver(canvas, pointsAt(ray), hovered);
}

/**
 * The game has changed since this page was loaded: creatures stand still, what others do is not seen right, and
 * nothing here can be trusted until the page is loaded anew. A window says so and stays until it is answered.
 */
let toldOutOfDate = 0;
function outOfDate(): void {
  // Asked again every two minutes for as long as the page stays old.
  if (Date.now() - toldOutOfDate < 120_000) return;
  toldOutOfDate = Date.now();
  ask(tr('The game was updated. This page is out of date: reload it to play on.'), 'Reload now', () => location.reload(), 'Later');
}
// The built game checks once a minute whether a newer build is being served: the page names the script it was
// built with, and a page that no longer names this one is a newer one.
if (!import.meta.env.DEV) {
  const mine = new URL(import.meta.url).pathname.split('/').pop() ?? '';
  window.setInterval(() => {
    void fetch(import.meta.env.BASE_URL, { cache: 'no-store' })
      .then((reply) => (reply.ok ? reply.text() : ''))
      .then((page) => {
        if (page && mine && !page.includes(mine)) outOfDate();
      })
      .catch(() => {});
  }, 60_000);
}

/**
 * A click or E on someone or something: it works from close by. A click on what is further off walks there first
 * (`walk`), to a step or two before it; E, which is for what is near, only says that it is too far.
 */
function reach(target: Target, all = false, walk = false): void {
  const near = target.npc ? 5 : Math.max(target.range, 3.2);
  if (Math.hypot(me.x - target.x, me.z - target.z) <= near) return use(target, all);
  if (walk) return walkTo(target.x, target.z, target.npc ? 2.8 : Math.min(near, 1.8), near, () => (target.npc || target.live ? use(target, all) : undefined));
  audio.tooFar(editor.look.body === 1);
  showToast('Too far away');
}

/**
 * A click on something out of reach walks the figure there, and what the click meant is done on arriving
 * (Antonia, 2026-12-30: "if I'm standing here and I'm clicking on something that's farther away, make me walk
 * there"). It goes in a straight line, as the keys would take it (`steer`), so rock, houses and slopes stop it
 * as they stop any walker: held up within reach of the thing it does the deed from there, held up further off
 * it gives up and says so. A step of the player's own, a spell, a fall or another click ends it.
 */
interface Errand {
  x: number;
  z: number;
  /** How near the figure walks, and from how near the deed can be done at all. */
  within: number;
  reach: number;
  then: () => void;
  /** For how long it has made no headway. */
  held: number;
  zone: ZoneId;
}
let errand: Errand | null = null;
function walkTo(x: number, z: number, within: number, reach: number, then: () => void): void {
  if (!myId || combat?.fallen || travelling || prologue || opening || homeLeft > 0) return;
  standUp();
  autoWalk = false;
  errand = { x, z, within, reach, then, held: 0, zone };
}

// Before the game: a title screen, signing in, then the player's characters (the menu), then the creator for a new one.
const front = el('front');
type FrontScreen = 'title' | 'login' | 'menu' | 'admin';
/**
 * The screen before the game this tab was on last. A page that is loaded anew in the same tab comes back to it
 * (a reload on the characters' list, a changed language, leaving the game); a tab opened fresh begins at the title.
 */
const FRONT_SCREEN = 'glimmerholt.front-screen';
// What's new (further down): which entries the open page marks as new, and whether it was offered since the last
// signing in. They stand here because the page's start already shows a screen, before the rest of the file has run.
let newsFresh: string[] = [];
let newsOffered = false;
function showFront(screen: FrontScreen): void {
  // Nobody sees the menu or chooses a character before signing in, and the admin area is for admins.
  if (screen !== 'title' && screen !== 'login' && !account()) screen = 'login';
  if (screen === 'admin' && !account()?.admin) screen = 'menu';
  front.dataset.screen = screen;
  if (screen === 'title') sessionStorage.removeItem(FRONT_SCREEN);
  else sessionStorage.setItem(FRONT_SCREEN, screen);
  front.hidden = false;
  gate.hidden = true;
  peoples.close();
  showOptions(false);
  if (screen === 'menu') {
    el('menu-user').textContent = account()?.user ?? '';
    el('menu-admin').hidden = !account()?.admin;
    homeDwarves();
    cast.draw();
    offerNews();
    // What another device played since is fetched, and the list drawn again with it.
    void pull().then((kept) => {
      if (!kept) return;
      onRoster(kept);
      homeDwarves();
      if (!front.hidden && front.dataset.screen === 'menu') cast.draw();
    });
  }
}
/** Goes into the world as a character from the roster. */
function enterAs(character: Character): void {
  Object.assign(editor.look, character.look);
  creating = false;
  el<HTMLInputElement>('gate-name').value = character.name;
  el<HTMLFormElement>('gate-form').requestSubmit();
}
/** The land a character was last in on this device: where it stands, or where its people sets out. */
function landOf(character: Character): ZoneId {
  try {
    const x = (JSON.parse(localStorage.getItem(`glimmerholt.at.${character.name}`) ?? 'null') as { x?: unknown } | null)?.x;
    if (typeof x === 'number') return zoneAt(x);
  } catch {
    // A place that cannot be read is no place: the character is where its people sets out.
  }
  return stageOf(character.look.folk).land;
}
/**
 * The menu after signing in is the player's characters (src/choosing.ts): the list on the right, whoever is chosen
 * standing in the picture, "Play" under them. Only the signed-in player's own: on a shared device everyone sees theirs.
 */
const cast = choosing(scene, {
  characters: () => loadRoster().filter((character) => mine(character.name)),
  drafts: () => loadDrafts(account()?.user ?? ''),
  where: (character) => {
    const land = landOf(character);
    return { land: tr(LANDS[land].name), picture: sceneFile(sceneOf(land)) };
  },
  // What another device played since is fetched before the character goes in.
  play: (character) => void pull().then((kept) => {
    if (kept) onRoster(kept);
    enterAs(character);
  }),
  create: (from) => showCreator(from),
  // Deleting is asked a second time, by name and with what is lost, and nothing goes while the server is not reached.
  // "Keep" stands first and set apart; the plain answer under it deletes.
  drop: (character, gone) => ask(`${tr('Delete this character for good?')} ${character.name}, ${tr(`Level ${story(character.name).level}`)}. ${tr('Everything it has done and owns is lost.')}`, 'Keep', () => {}, 'Delete for good', undefined, () => {
    void dropCharacter(character.name).then((why) => {
      if (why) return showToast(why);
      forget(character.name);
      if (localStorage.getItem(PLAYING) === character.name) localStorage.removeItem(PLAYING);
      gone();
      showToast(`${character.name}: ${tr('deleted')}`);
    });
  }),
  spot: stageOf(0),
});
/** Before the game, the options are the game's own settings panel, opened over the menu without what belongs to a running game. */
/** The menu has three pages (sound and language, graphics, gameplay); it opens on the first. */
const settingTabs = [...document.querySelectorAll<HTMLButtonElement>('.setting-tab')];
function showTab(chosen: HTMLButtonElement): void {
  for (const tab of settingTabs) {
    tab.setAttribute('aria-selected', String(tab === chosen));
    el(tab.getAttribute('aria-controls') ?? '').hidden = tab !== chosen;
  }
}
for (const tab of settingTabs) tab.addEventListener('click', () => showTab(tab));
function showOptions(on: boolean): void {
  if (on) showTab(settingTabs[0]);
  el('settings').classList.toggle('front-options', on);
  el('settings').querySelector('.panel-title')!.textContent = tr(on ? 'Options' : 'Menu');
  el('settings').hidden = !on;
}
/** Whether the form is making a new character; a character from the roster goes through it too. */
let creating = false;
/** The draft that is open in the creator, if the elf was begun before. */
let draft: string | undefined;
/** The creator has two steps: first the look, then the name. */
function showStep(step: 'look' | 'name'): void {
  el('options').hidden = el('gate-next').hidden = el('gate-calling').hidden = el('gate-about').hidden = step === 'name';
  el('gate-naming').hidden = step === 'look';
  gateNote.hidden = true;
  if (step === 'name') el<HTMLInputElement>('gate-name').focus();
}
/**
 * The look a new character of a people and a body begins with: the people's own first calling in its colours
 * (an elf a mage, a human a warrior), a skin and a hair colour that people has, and for a man one of the men's
 * cuts (an elf the swept crest, a human the crop) instead of the long hair a woman begins with.
 */
function beginLook(folk: number, body: number): Look {
  const calling = folk > 0 ? 1 : 0;
  if (folk === 2) return cleanLook({ folk, body, calling, skin: 1, hair: 8, style: body ? 6 : 4, beard: body ? 11 : 0, tunic: CALLING_KIT[calling].tunic });
  return cleanLook({ folk, body, calling, skin: 1, hair: folk === 1 ? 10 : 1, tunic: CALLING_KIT[calling].tunic, style: body ? (folk === 1 ? 11 : 10) : 0 });
}
/**
 * The creator's first step (src/peoples.ts): which people. It opens the look as a woman of that people; the
 * body is chosen there. A character that was begun before opens at its look.
 */
const peoples = choosingPeople({
  // A character that is just begun is a woman or a man by chance, with a look by chance (Antonia, 2026-12-30).
  next: (folk) => showCreator({ look: beginLook(folk, Math.random() < 0.5 ? 0 : 1), fresh: true }),
  spot: stageOf(0),
});
/** Opens the creator: for a new character at the choice of its people, with a look (a draft's, or the one the people's choice gave) at the look itself. */
function showCreator(from?: { id?: string; look: Look; fresh?: boolean }): void {
  front.hidden = true;
  if (!from) {
    gate.hidden = true;
    peoples.open();
    return;
  }
  peoples.close();
  gate.hidden = false;
  creating = true;
  draft = from.id;
  editor.load(from.look);
  if (from.fresh) editor.randomize();
  el('gate-discard').hidden = !from.id;
  el<HTMLInputElement>('gate-name').value = '';
  showStep('look');
}
/** Leaving the creator keeps what was begun as a draft, so it stands on the start screen. */
function leaveCreator(): void {
  const user = account()?.user;
  if (creating && user && (draft || editor.touched())) keepDraft(user, editor.look, draft);
  creating = false;
  draft = undefined;
  showFront('menu');
}
const keep = buildKeepDialog();
/**
 * The characters the account has on the server stand on this device's roster too. They come most recently saved
 * first and were not played here: they stand after those that were, in the server's order.
 */
function onRoster(kept: { name: string; look: Look }[]): void {
  const known = new Set(loadRoster().map((one) => one.name));
  for (const one of [...kept].reverse()) if (!known.has(one.name)) remember(one.name, one.look, 0);
}
async function sign(register: boolean): Promise<void> {
  const note = el('login-note');
  note.hidden = true;
  const kept = await signIn(el<HTMLInputElement>('login-user').value, el<HTMLInputElement>('login-pin').value, register);
  if (typeof kept === 'string') {
    note.textContent = tr(kept);
    note.hidden = false;
    return;
  }
  el<HTMLInputElement>('login-pin').value = '';
  onRoster(kept);
  showFront('menu');
}
/**
 * The screen before the menu is one of two things, each as large as the other (Antonia, 2026-12-29: "either big
 * sign in or big create account"): signing in, or making a new account. The tab that is chosen says what the one
 * large button below the two fields does.
 */
let registering = false;
function showLogin(register: boolean): void {
  registering = register;
  el('login-tab-in').setAttribute('aria-selected', String(!register));
  el('login-tab-new').setAttribute('aria-selected', String(register));
  el('login-hint').textContent = tr(register ? 'New here? Choose a user name and a PIN of 4 to 8 digits. You sign in with them on every device.' : 'Welcome back. Sign in with your user name and your PIN.');
  el('login-go').textContent = tr(register ? 'Create account' : 'Sign in');
  el<HTMLInputElement>('login-pin').autocomplete = register ? 'new-password' : 'current-password';
  el('login-note').hidden = true;
}
showLogin(false);
el('login-tab-in').addEventListener('click', () => showLogin(false));
el('login-tab-new').addEventListener('click', () => showLogin(true));
el('login-go').addEventListener('click', () => void sign(registering));
el('login-back').addEventListener('click', () => showFront('title'));
for (const id of ['login-user', 'login-pin']) {
  el(id).addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key === 'Enter') void sign(registering);
  });
}
el('menu-signout').addEventListener('click', () => {
  closeNews();
  newsOffered = false;
  localStorage.removeItem(PLAYING);
  signOut();
  showFront('login');
});
el('front-start').addEventListener('click', () => showFront('menu'));
el('menu-options').addEventListener('click', () => showOptions(el('settings').hidden !== false));
// The admin area before the game: everyone who plays here, and the tools that need no elf of one's own.
el('menu-admin').addEventListener('click', () => {
  showFront('admin');
  const { players, list } = playerList();
  const note = document.createElement('p');
  note.className = 'panel-hint';
  note.textContent = tr('The admin workshop for your own character opens inside the game, in the menu.');
  const tools: HTMLElement[] = [players, guestTools(visit), note];
  if (import.meta.env.DEV) {
    const sculpt = document.createElement('a');
    sculpt.className = 'talk-button';
    sculpt.href = '/sculpt.html';
    sculpt.textContent = tr('Body sculpting tool');
    tools.push(sculpt);
  }
  el('front-admin-body').replaceChildren(...tools);
  void list();
});
el('front-admin-back').addEventListener('click', () => showFront('menu'));
el('peoples-back').addEventListener('click', () => showFront('menu'));
el('gate-back').addEventListener('click', leaveCreator);
el('gate-next').addEventListener('click', () => showStep('name'));
el('gate-look').addEventListener('click', () => showStep('look'));
el('gate-discard').addEventListener('click', () => {
  const user = account()?.user;
  if (user && draft) dropDraft(user, draft);
  creating = false;
  draft = undefined;
  showFront('menu');
});
/** Keeps "last played" and the party's size current for the main menu, while a character is in the game. */
function stamp(): void {
  const playing = localStorage.getItem(PLAYING);
  if (playing && myId) touch(playing, partyCards.size);
}
setInterval(stamp, 30000);
addEventListener('pagehide', stamp);
/** The character that is in the game right now. A reload, or a crash, comes straight back into it; leaving the game forgets it. */
const PLAYING = 'glimmerholt.playing';

// The music starts with the first click or key anywhere (browsers allow no sound before that), so it already
// plays on the title screen, in the menu and while a character is made.
for (const kind of ['pointerdown', 'keydown'] as const) window.addEventListener(kind, () => audio.start(), { once: true });

let entering = false;
/**
 * An admin's visit: into any land as a guest without a name. The game keeps a nameless player's things under
 * `wanderer` on this device and never sends them to the server; they are cleared first, so each visit starts afresh.
 */
const GUEST = 'wanderer';
function visit(to: ZoneId, level: number, calling: number, folk?: number): void {
  // A guest of another people than the one last looked at comes in that people's first look.
  if (folk !== undefined && folk !== editor.look.folk) Object.assign(editor.look, beginLook(folk, editor.look.body));
  for (const kind of [...SAVED_KINDS, 'fight', 'run', 'spirit']) if (kind !== 'key') localStorage.removeItem(`glimmerholt.${kind}.${GUEST}`);
  localStorage.removeItem('glimmerholt.trades.');
  const [x, z] = wakeSpot(to);
  localStorage.setItem(`glimmerholt.at.${GUEST}`, JSON.stringify({ x, z }));
  new QuestLog(`glimmerholt.quests.${GUEST}`, () => {}).setLevel(level);
  editor.look.calling = calling;
  creating = false;
  el<HTMLInputElement>('gate-name').value = '';
  el('gate-form').dispatchEvent(new SubmitEvent('submit', { cancelable: true }));
}
// Test aid, in the development copy only: a guest of any calling and level, in any land, without the admin area.
if (import.meta.env.DEV) Object.assign(window, { glowmereVisit: visit, glowmereLog: () => log, glowmereHour: holdHour,
  // Every quest goal with the pictures that stand beside it, to look them all through on one sheet.
  glowmereGoalArt: () => QUESTS.filter((quest) => quest.goal).map((quest) => ({ id: quest.id, label: tr(quest.goal?.label ?? ''), pictures: goalPictures(quest, goalArtHost, 'goal-art', false).map((img) => img.src) })) });
el<HTMLFormElement>('gate-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (entering) return;
  entering = true;
  const name = cleanName(el<HTMLInputElement>('gate-name').value);
  audio.start();
  gateNote.hidden = true;
  const refuse = (line: string): void => {
    entering = false;
    gateNote.textContent = tr(line);
    gateNote.hidden = false;
  };
  // A new elf needs a name nobody else has, here and on the server.
  if (creating) {
    if (!name) return refuse('Give your character a name.');
    if (loadRoster().some((one) => one.name.toLowerCase() === name.toLowerCase())) return refuse('You already have a character of this name.');
    const problem = await claimName(name, { ...editor.look });
    if (problem) return refuse(problem);
    // The draft has become a character.
    const user = account()?.user;
    if (user && draft) dropDraft(user, draft);
    draft = undefined;
    creating = false;
  }
  // Entering builds the village, the creatures and the panels: the loading screen covers that, with the picture of
  // the land this character last stood in (the forest for one that is new on this device).
  let stoodAt = 0;
  try {
    stoodAt = Number((JSON.parse(localStorage.getItem(`glimmerholt.at.${name || 'wanderer'}`) ?? 'null') as { x?: unknown } | null)?.x) || 0;
  } catch {
    stoodAt = 0;
  }
  // A character kept on the server comes back as it was last played, on whichever device that was.
  const kept = (await pull())?.find((one) => one.name === name);
  if (kept) Object.assign(editor.look, kept.look);
  // A dwarf that still stands where the humans set out is taken home first (see `homeDwarf`).
  if (name && homeDwarf(name, editor.look.folk)) stoodAt = zoneDisc('frost').x + FROST_START.x;
  // Someone who has no place yet stands where their people set out.
  const hearth = hearthOf(editor.look.folk);
  const placed = !!localStorage.getItem(`glimmerholt.at.${name || 'wanderer'}`);
  void curtain(sceneOf(placed ? zoneAt(stoodAt) : hearth.land));
  // The character's token and last place are kept on this device, so a reload brings it back to its party and its spot.
  const who = name || 'wanderer';
  const keyName = `glimmerholt.key.${who}`;
  const atName = `glimmerholt.at.${who}`;
  // Made from plain random numbers: the browser's own id maker only exists on https and on localhost, not on a
  // device that reaches the game over the home network.
  if (!localStorage.getItem(keyName)) localStorage.setItem(keyName, Array.from({ length: 4 }, () => Math.random().toString(36).slice(2, 10)).join('-'));
  // With the place go the way the figure and the camera look, and a fight that is running: a reload picks all of it
  // up again. The fight is only good for a short while, after that the creatures have long calmed down.
  const fightName = `glimmerholt.fight.${who}`;
  const savePlace = (): void => {
    if (!myId) return;
    const round = (n: number): number => Math.round(n * 100) / 100;
    localStorage.setItem(atName, JSON.stringify({ x: Math.round(me.x * 10) / 10, z: Math.round(me.z * 10) / 10, ry: round(me.ry), yaw: round(view.yaw), pitch: round(view.pitch), distance: round(view.distance) }));
    if (combat) localStorage.setItem(fightName, JSON.stringify({ at: Date.now(), ...combat.keep() }));
  };
  const lastLook = (): Partial<typeof view> & { ry?: number } => {
    try {
      const at = JSON.parse(localStorage.getItem(atName) ?? 'null') as Record<string, unknown> | null;
      const num = (key: string): number | undefined => (typeof at?.[key] === 'number' && Number.isFinite(at[key]) ? (at[key] as number) : undefined);
      const [ry, yaw, pitch, distance] = [num('ry'), num('yaw'), num('pitch'), num('distance')];
      return yaw === undefined || pitch === undefined || distance === undefined ? {} : { ry, yaw, pitch: Math.min(Math.max(pitch, -0.45), 1.25), distance: Math.min(Math.max(distance, 1.4), 22) };
    } catch {
      return {};
    }
  };
  window.setInterval(savePlace, 3000);
  window.addEventListener('pagehide', savePlace);
  const resume = (): { key: string; x?: number; z?: number } => {
    const key = localStorage.getItem(keyName) ?? '';
    // While the game runs, a reconnect comes back to where the player stands now.
    if (myId) return { key, x: me.x, z: me.z };
    try {
      const at = JSON.parse(localStorage.getItem(atName) ?? 'null') as { x?: unknown; z?: unknown } | null;
      if (at && typeof at.x === 'number' && typeof at.z === 'number') {
        // A land may have been rebuilt since the place was saved: whoever would now stand in water or in rock
        // wakes where one comes into that land.
        const [x, z] = landWalkable(zoneAt(at.x), at.x, at.z) ? [at.x, at.z] : wakeSpot(zoneAt(at.x));
        return { key, x, z };
      }
    } catch {
      // unreadable place: start where the character's people set out
    }
    // An elf with no place yet is put at the stone ring by the server; a human is sent to Wheelbrook.
    return editor.look.folk > 0 ? { key, x: hearth.start[0], z: hearth.start[1] } : { key };
  };
  net = new Net({...editor.look},name, resume, {
    onWelcome(id) {
      // The first welcome is stepping into the world; later ones are the line coming back.
      const stepsIn = !myId;
      if (stepsIn) audio.entered();
      myId = id;
      if (name) remember(name, editor.look);
      if (name) localStorage.setItem(PLAYING, name);
      // In the game there is no screen before it to come back to: a reload goes back into the game or to the title.
      sessionStorage.removeItem(FRONT_SCREEN);
      if (name && !log) {
        // A character of the account is saved on the server as the game goes. One that is only on this device is offered for upload.
        const saving = (): void => void (saveNow = keepSaving(name, () => ({ ...editor.look }), (line) => ask(tr(line), 'Reload now', () => location.reload(), 'Later')));
        const offer = (): void => keep.offerUpload(name, () => ({ ...editor.look }), () => {
          el('settings-keep').hidden = true;
          showToast('Your character is kept on the server now.');
          saving();
        });
        if (isKept(name)) saving();
        else {
          el('settings-keep').hidden = false;
          el('settings-keep').addEventListener('click', () => {
            el('settings').hidden = true;
            offer();
          });
          offer();
        }
      }
      front.hidden = true;
      // Whoever was taken home to their people's land since they last played is told so, once.
      if (stepsIn && name && localStorage.getItem(resettledKey(name))) {
        localStorage.removeItem(resettledKey(name));
        window.setTimeout(() => showToast('Your people has a land of its own now: you are home in Coldkettle.'), 3500);
      }
      const { ry, ...looked } = lastLook();
      // A character without a place yet looks the way its people set out, the camera behind it.
      firstFacing = placed || !stepsIn ? null : hearth.ry;
      Object.assign(view, { yaw: placed ? 0 : hearth.ry + Math.PI, pitch: 0.38, distance: 5.5 }, looked);
      if (ry !== undefined) me.ry = ry;
      gate.hidden = true;
      editor.close(camera);
      el('hud').hidden = false;
      document.body.classList.add('in-game');
      el('bar').hidden = false;
      titled = name || tr('Wanderer');
      retitle();
      if (!log) {
        // Corrections written down for this character are carried out before its log is read.
        amend(name || 'wanderer');
        // When the task that asks for two trades is taken, the trades already chosen count for it at once.
        log = new QuestLog(`glimmerholt.quests.${name || 'wanderer'}`, showProgress, showCount, undefined, (quest) => { if (quest === 'trades-choice') trades?.announce(); });
        log.calling = editor.look.calling;
        // A character that has never done anything is told where it comes from, once, when the land is on the screen.
        prologueDue = name && log.xp === 0 && log.taken().length === 0 && !localStorage.getItem(`glimmerholt.opening.${name}`) ? name : null;
        const who = name || 'wanderer';
        beginFeats(who, name);
        const bag = new Bag(`glimmerholt.bag.${who}`, () => {
          panels?.draw();
          combat?.levelChanged();
          showGear();
          hearWorn();
          drawSpells();
        }, () => audio.coin(), CALLING_KIT[editor.look.calling]);
        wornNow = () => bag.worn;
        wornBefore = { ...bag.worn };
        carrying = (item) => bag.holds(item);
        if (import.meta.env.DEV) Object.assign(window, { glowmereBag: bag });
        // What a running quest handed out for its work is still there, or is handed out again.
        for (const id of log.taken()) {
          const item = QUESTS.find((quest) => quest.id === id)?.carries;
          if (item && !bag.holds(item)) bag.add(item);
        }
        // A gift that differs by calling was once the same for all: whoever holds the wrong one gets their own for it.
        for (const quest of QUESTS) {
          const present = giftOf(quest, editor.look.calling);
          if (typeof quest.gift === 'string' || !quest.gift || !present) continue;
          for (const other of quest.gift) if (other !== present) bag.exchange(other, present);
        }
        // The starting tunic's picture takes the colour chosen for this character.
        tintIcon('wanderer-tunic', choices.tunic[editor.look.tunic], () => panels?.draw());
        bagNow = bag;
        const questLog = log;
        trades = buildTrades({ key: `glimmerholt.trades.${name}`, bag, level: () => questLog.level, folk: () => editor.look.folk, at: () => me, toast: showToast, sound: (trade) => (trade === 'mining' || trade === 'smithing' ? audio.cue('clink') : trade === 'fishing' ? audio.cue('splash') : audio.questStep()), note: (ware, mine) => { countWork(ware); questLog.note(ware, mine ?? `${ware}-${Date.now()}-${noted++}`, !mine); }, changed: () => { wentBack(questLog.shed()); showProgress(); }, grown: () => showProgress(), tasks: (trade) => tradeTasks(trade, questLog) });
        // A teacher's tasks are for whoever holds the trade. The ones taken without it go back; said once the land is on the screen.
        const held = trades;
        log.knows = (trade, skill = 1) => held.skill(trade as TradeId) >= skill;
        const back = log.shed();
        if (back.length) window.setTimeout(() => wentBack(back), 6000);
        village = buildVillage(scene, log, (chest) => bag.opened(chest));
        nodes = buildNodes({ targets: () => village?.targets ?? [], ask: (node) => (net?.open ? (net.send({ t: 'pick', node }), true) : false), mine: () => myId, room: (item) => bag.room(item), take: (node) => held.gathered(node), toast: showToast, key: `glimmerholt.found.${who}` });
        nodes.empty(emptyOnEntry);
        el('settings-admin').hidden = !account()?.admin;
        if (account()?.admin) {
          const male = (): boolean => editor.look.body === 1;
          const mine = (): Figure['elf'] | undefined => figures.get(myId)?.elf;
          admin = buildAdmin({
            log, bag, toast: showToast,
            travel: (x, z) => travel([x, z], Math.PI),
            pickPlace: (done) => (maps ? maps.pickPlace(done) : done(null)),
            whereIs: (npc) => village?.whereIs(npc),
            refresh: () => { combat?.levelChanged(); drawSpells(); showProgress(); panels?.draw(); },
            strike: (kind) => mine()?.strike(kind),
            channel: (kind) => mine()?.channel(kind),
            wield: (kind, shield) => mine()?.wield(kind, shield),
            jump,
            slow: (on) => (slowPoses = on),
            creature(pose) {
              const near = combat?.foes.filter((foe) => foe.mood !== 'gone').sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0];
              if (!near || Math.hypot(near.x - me.x, near.z - me.z) > 40) return false;
              if (pose === 'attack') near.lunge = LUNGE;
              else near.flinch = 1;
              return true;
            },
            sounds: {
              'Hit landed': () => audio.hit(1), Miss: () => audio.miss(), Hurt: () => audio.hurt(male()), 'Attack (man)': () => audio.attack(true), Wingbeat: () => audio.flap(1), 'Fire bolt': () => audio.fire(), Arrow: () => audio.arrow(), Jump: () => audio.jump(male()),
              Coin: () => audio.coin(), 'Quest step': () => audio.questStep(), 'Quest ready': () => audio.questReady(), 'Quest taken': () => audio.questTaken(), 'Quest done': () => audio.questDone(), Paper: () => audio.paper(),
              'Level up': () => audio.levelUp(), 'Party call': () => audio.partyCall(), 'Bag open': () => audio.bag('open'), Equip: () => audio.wear(), 'Take off': () => audio.bag('equip'), 'Too far': () => audio.tooFar(male()),
              Fail: () => audio.fail(), Fallen: () => audio.fallen(), Chime: () => audio.greetingChime(), Growl: () => audio.cue('growl'), Caw: () => audio.cue('caw'), Snarl: () => audio.cue('snarl'), Spider: () => audio.cue('spider'), 'Spider Queen': () => audio.cue('spider-queen'), Squeak: () => audio.cue('squeak'), Bark: () => audio.cue('bark'), Grunt: () => audio.cue('grunt'), Screech: () => audio.cue('screech'), Bellow: () => audio.cue('bellow'), Wail: () => audio.cue('wail'), Squelch: () => audio.cue('squelch'), Troll: () => audio.cue('troll'), Shriek: () => audio.cue('shriek'), Bear: () => audio.cue('bear'), Bowstring: () => audio.cue('twang'), Snap: () => audio.cue('snap'), Rat: () => audio.cue('rat'), Matron: () => audio.cue('matron'), Roar: () => audio.cue('roar'), Shimmer: () => audio.cue('shimmer'),
              Whoosh: () => audio.cue('whoosh'), Thud: () => audio.cue('thud'), Frost: () => audio.cue('frost'), Mend: () => audio.cue('mend'), Clink: () => audio.cue('clink'), Splash: () => audio.cue('splash'),
            },
          });
        }
        combat = buildCombat({ scene, log, bag, me, viewed: () => (prologue ? { at: prologue.subject(), shows: prologue.places } : null), name: name || 'Wanderer', storeAs: who, cast: rite, riteSpot, calling: editor.look.calling, wakeSpot: () => wakeAt(who), body: () => remains, toast: showToast, useThing: (item) => panels?.use(item), deed: (id) => trades?.deed(id) ?? null, chime: () => audio.greetingChime(), fail: () => audio.fail(), hit: (share) => audio.hit(share), flap: (share) => audio.flap(share), miss: () => audio.miss(), arrow: (share) => audio.arrow(share), fire: (share) => audio.fire(share), hurt: () => { audio.hurt(editor.look.body === 1); cancelHome(); stopOpening('Interrupted'); }, tooFar: () => audio.tooFar(editor.look.body === 1), walkTo, myId: () => myId, send: (message) => net?.send(message), players: () => [...figures].map(([id, figure]) => (id === myId ? { id, x: me.x, z: me.z, hp: combat ? combat.vitals.health / combat.vitals.most : 1, party: figure.target.party ?? 0, calling: editor.look.calling } : { id, x: figure.target.x, z: figure.target.z, hp: figure.target.hp ?? 1, party: figure.target.party ?? 0, away: figure.target.away, calling: figure.target.look.calling })), loot: () => audio.bag('equip'), strike: (kind) => { const own = figures.get(myId); own?.elf.strike(kind); if (kind === 'flinch') own?.shape?.made.flinch(); else own?.shape?.made.strike(); if (kind === 'swing' || kind === 'loose' || kind === 'throw') { if (own?.shape) voiceShape(own.shape.form); else audio.attack(editor.look.body === 1); } net?.send({ t: 'act', kind: kind === 'self' ? 'raise' : kind }); }, fallen: () => { audio.fallen(); el('fallen').hidden = false; feats?.count('fell'); }, feat: (what, by) => feats?.count(what, by), woke: () => (el('fallen').hidden = true), searched: (pelt) => trades?.skin(pelt), rags: (cloth) => trades?.rags(cloth), cue: (kind) => audio.cue(kind), mended: showMending, target: (chosen) => { chosenFoe = chosen; drawTarget(); }, friend: () => friendId, nameOf: (id) => figures.get(id)?.target.name ?? '', booned: showBoon, shaped: (form) => { const own = figures.get(myId); if (own) reshape(own, form); if (form === 'bear') voiceShape(form); drawForms(); }, leap: leapTo });
        try {
          const fight = JSON.parse(localStorage.getItem(fightName) ?? 'null') as ({ at?: unknown } & Partial<FightKept>) | null;
          const sound = fight && typeof fight.at === 'number' && Date.now() - fight.at < 20000 && typeof fight.health === 'number' && Array.isArray(fight.foes)
            && fight.foes.every((row) => Array.isArray(row) && row.length === 5 && row.slice(0, 4).every((n) => typeof n === 'number' && Number.isFinite(n)) && typeof row[4] === 'boolean');
          if (fight && sound) combat.resume({ health: fight.health as number, foes: fight.foes as FightKept['foes'] });
        } catch {
          // an unreadable fight is simply over
        }
        // Whoever left the game as a spirit comes back as one, the body where it fell.
        try {
          const lying = JSON.parse(localStorage.getItem(remainsKey(who)) ?? 'null') as { x?: unknown; z?: unknown; ry?: unknown } | null;
          if (lying && typeof lying.x === 'number' && typeof lying.z === 'number' && Number.isFinite(lying.x) && Number.isFinite(lying.z)) {
            combat.haunt();
            layDown(who, lying.x, lying.z, typeof lying.ry === 'number' && Number.isFinite(lying.ry) ? lying.ry : 0);
          }
        } catch {
          localStorage.removeItem(remainsKey(who));
        }
        preview = createPreview(el<HTMLCanvasElement>('sheet-figure'), editor.look);
        showGear();
        trade = buildTrade({
          bag, me, myId: () => myId,
          player: (id) => {
            const other = id === myId ? undefined : figures.get(id)?.target;
            return other ? { name: other.name, x: other.x, z: other.z } : null;
          },
          send: (to, op, more) => net?.send({ t: 'trade', to, op, ...more }),
          toast: showToast,
          ask: (text, yes, then, no, otherwise) => ask(tr(text), yes, then, no, undefined, otherwise),
          able: () => !combat?.spirit && !combat?.fallen,
          showBag: () => panels?.showBag(),
          rustle: () => audio.bag('equip'),
          dealt: () => feats?.count('traded'),
        });
        panels = buildPanels({
          bag,
          offering: () => trade?.offering() ?? null,
          toast: showToast,
          rustle: (what) => audio.bag(what),
          eat: (heals) => combat?.eat(heals) ?? false,
          home: () => goHome(who),
          fish,
          title: () => ({ name: name || 'Wanderer', rank: log && rankOf(log) ? `Level ${log.level} ${rankOf(log)}` : `Level ${log?.level ?? 1} ${editor.look.folk === 2 ? 'dwarf of the Whitestair' : editor.look.folk === 1 ? 'human of the Sheaflands' : 'elf of the Dawnglade'}` }),
          numbers: () => combat?.numbers() ?? { base: [], skills: [] }, drink: (heals) => combat?.mend(heals) ?? false, apply: (item) => combat?.apply(item) ?? false,
          learned: (trade) => trades?.knows(trade) ?? false, clink: () => audio.cue('clink') });
        dialogue = buildDialogue({ log, bag, calling: editor.look.calling, toast: showToast, greet: (npc, line, hail, tongue) => audio.greet(npc, line, hail, villagerLook(npc).body === 1, tongue, villagerVoice(npc)), child: (npc) => villagerVoice(npc) > 1, elvish: (npc) => { const one = FOLK.find((who) => who.id === npc); return !(one?.plain || (villagerLook(npc).folk === 1 && ['fields', 'drove', 'spire', 'stagwall', 'staginn'].includes(one?.zone ?? ''))); }, questTaken: () => audio.questTaken(), paper: () => audio.paper(), homeHere: () => localStorage.getItem(`glimmerholt.home.${who}`) === (INNS[zone] ? zone : 'inn'), makeHome: () => { localStorage.setItem(`glimmerholt.home.${who}`, INNS[zone] ? zone : 'inn'); if (!bag.stacks.some((stack) => stack.id === 'homestone')) bag.add('homestone'); audio.fanfare(); showToast(`${LANDS[INNS[zone] ? zone : 'inn'].name} is your home now. Your homestone brings you back here.`); }, questDone: () => audio.questDone(), trade: (keeper, wares) => { trading = keeper; panels?.openShop(NPCS[keeper].name, faceOf(villagerLook(keeper)), wares); }, canLearn: (trade) => trades?.canLearn(trade as TradeId) ?? 'level', learn: (trade) => trades?.learn(trade as TradeId), chosenTrades: () => trades?.chosen() ?? [], leads: (quest) => leadsOf(quest, leadsHost), handIn: (quest) => handInOf(quest, leadsHost), art: goalArtHost });
        const talk = dialogue;
        questbook = buildQuestBook({
          log,
          paper: () => audio.paper(),
          page: (quest) => talk.page(quest),
          pictures: (quest) => goalPictures(quest, goalArtHost, 'goal-art', false, true),
          landOf: (quest) => {
            const at = village?.whereIs(quest.giver);
            return at ? LANDS[zoneAt(at.x)].name : '';
          },
          picked: () => activeQuest,
          pick: pickQuest,
          abandon: giveUp,
          listShown,
          showList: (on) => {
            if (on) localStorage.removeItem(LIST_KEY);
            else localStorage.setItem(LIST_KEY, 'off');
            showProgress();
          },
        });
        activeKey = `glimmerholt.active.${who}`;
        activeQuest = localStorage.getItem(activeKey);
        maps = buildMaps({
          name: who,
          me,
          // The way the view looks, as a walker's facing: the maps' arrow points there.
          heading: () => view.yaw + Math.PI,
          targets: village.targets,
          // A spirit's maps show one thing: where its body lies.
          grave: () => (combat?.spirit && remains ? { x: remains.x, z: remains.z } : null),
          others: () => (combat?.spirit ? [] : [...figures].filter(([id]) => id !== myId).map(([, figure]) => ({ ...figure.target, friend: !!myParty() && figure.target.party === myParty() }))),
          objectives: () => (combat?.spirit ? [] : objectives()),
          pick: (n) => {
            const entry = log?.tracker()[n - 1];
            if (entry) pickQuest(entry.id);
          },
          about: (n) => {
            const entry = log?.tracker()[n - 1];
            return entry ? { title: entry.title, lines: questCard(entry) } : null;
          },
          // The places gathered at before show what grows there, for as long as the trade is held.
          search: (query) => findAll(query, { person: (id) => village?.whereIs(id) }),
          finds: () => (combat?.spirit ? [] : nodes?.finds() ?? []).filter((find) => held.knows(find.node.trade)).map((find) => ({ x: find.x, z: find.z, item: find.item, name: ITEMS[find.item].name, away: find.away })),
          zone: () => zone,
          level: () => log?.level ?? 1,
          toast: showToast,
          gain: (xp) => log?.gain(xp),
        });
        panels.draw();
        showProgress();
      }
    },
    onState,
    // A step another player did counts here too, if the same quest is running and still wants it.
    onStep(ware, id) {
      log?.note(ware, id, false);
    },
    // Taking a quest is each player's own business: what a party mate takes is not taken here. (A page that was
    // not reloaded may still tell; it is not listened to.)
    onTake() {},
    onFoes(list) {
      combat?.foesFrom(list);
    },
    onHit(foe, amount, from) {
      combat?.hitFrom(foe, amount, from);
    },
    // What another player's figure does: a pose held, a move made, a spell or an arrow sent on its way.
    onAct(from, kind, foe, skill, amount) {
      const figure = figures.get(from);
      if (!figure) return;
      // Sitting down and getting up. Which seat it is, is found here from where they stand.
      if (kind === 'sit' || kind === 'stand') {
        const seat = kind === 'sit' ? seatAt(figure.target.x, figure.target.z) : undefined;
        figure.seat = seat && perchOn(seat, figure.target, footing);
        return;
      }
      // In a fight, or out of it again: the stance is held a few seconds past the last word of it, so a lost
      // message cannot leave anyone standing ready for ever.
      if (kind === 'guard' || kind === 'unguard') {
        figure.guardUntil = kind === 'guard' ? performance.now() + 5000 : 0;
        return;
      }
      // A druid's shape (src/forms.ts), by its place in `FORMS`: kept a few seconds past the last word of it, like the stance.
      if (kind === 'form') {
        figure.shapeUntil = performance.now() + 6000;
        reshape(figure, FORMS[amount ?? 0] ?? 'natural');
        return;
      }
      if (kind === 'spell' || kind === 'bow' || kind === 'self' || kind === 'hold' || kind === 'stoop' || kind === 'rest') {
        figure.channel = kind === 'rest' ? null : kind;
        // The skill names the colour of the light they are gathering.
        figure.elf.channel(figure.channel, SKILLS.find((one) => one.id === skill)?.colour);
        figure.elf.hands(kind === 'rest' || kind === 'bow' || kind === 'stoop' ? 'rest' : 'cast');
      }
      // The quick raising of the hands is told as `raise`: `self` is the pose that is held while a spell is drawn
      // up over oneself, and a figure told to hold it for a quick one never let go of it again.
      else if (kind === 'raise') {
        figure.elf.strike('self');
        figure.shape?.made.strike();
      } else if (kind === 'swing' || kind === 'throw' || kind === 'loose' || kind === 'flinch') {
        figure.elf.strike(kind);
        if (kind === 'flinch') figure.shape?.made.flinch();
        else figure.shape?.made.strike();
        // Another druid's bear is heard growling as it strikes, fainter with every step between.
        const voice = kind !== 'flinch' && figure.shape ? shapeVoice(figure.shape.form) : null;
        const near = 1 - Math.hypot(figure.target.x - me.x, figure.target.z - me.z) / 24;
        if (voice && near > 0) audio.cue(voice, near * near);
      }
      else if (kind === 'shot' && foe !== undefined && skill) combat?.shotFrom(figure.target.x, figure.target.z, foe, skill);
      else combat?.actFrom(from, kind, foe, amount, skill);
    },
    // Something handed over by another player goes into the bag. If the bag is full it goes back to them once.
    onTrade(from, name, op, items, coins, seal) {
      trade?.from(from, name, op, items, coins, seal);
    },
    onGiven(from, name, item, back) {
      if (!(item in ITEMS) || !bagNow) return;
      if (bagNow.add(item)) {
        audio.bag('equip');
        showToast(back ? `Their bag is full, you keep it: ${ITEMS[item].name}` : `${name} gave you: ${ITEMS[item].name}`);
      } else if (!back) {
        net?.send({ t: 'give', to: from, item, back: true });
        showToast('Your bag is full. Make room first.');
      }
    },
    // A gathering place was emptied, by this player or another: it is gone for everyone until it comes back.
    onPicked(node, by, back) {
      nodes?.picked(node, by, back);
    },
    onNodes(list) {
      if (nodes) nodes.empty(list);
      else emptyOnEntry = list;
    },
    onInvited(from, name) {
      audio.partyCall();
      ask(tr(`${name} invites you to a party`), 'Accept', () => net?.send({ t: 'accept', from }), 'Decline');
    },
    // The page is older than the game that is running: it must be loaded anew, and says so until it is.
    onOld() {
      outOfDate();
    },
    onFull() {
      entering = false;
      void loading(1);
      gateNote.textContent = tr('The glade is full: four wanderers are already here.');
      gateNote.hidden = false;
    },
    onConnection(online) {
      if (!online) void loading(1);
      showBanner(online ? null : 'Lost the way to the glade, trying again...');
    },
  });
});

// A reload in the middle of a game, or a crash, comes straight back into it: same character, same place, same party.
{
  const playing = localStorage.getItem(PLAYING);
  const back = playing && account() && mine(playing) ? loadRoster().find((one) => one.name === playing) : undefined;
  if (back && gate.hidden) {
    Object.assign(editor.look, back.look);
    el<HTMLInputElement>('gate-name').value = back.name;
    el<HTMLFormElement>('gate-form').requestSubmit();
  }
}

// The language: German or English, remembered on this device. Changing it loads the page again.
translatePage();
// It can be chosen in the menu of the running game and on every screen before it; there the page comes back to
// the screen it was on (`FRONT_SCREEN`).
for (const id of ['language', 'front-language']) {
  const language = el<HTMLSelectElement>(id);
  language.value = lang;
  language.addEventListener('change', () => {
    setLang(language.value as Lang);
    location.reload();
  });
}
// A page loaded anew in the same tab opens on the screen before the game it was on, unless it is already on its
// way back into a running game.
{
  const screen = sessionStorage.getItem(FRONT_SCREEN);
  if ((screen === 'login' || screen === 'menu' || screen === 'admin') && !front.hidden && !entering) showFront(screen);
}

// Settings: the two loudness sliders, leaving to the start screen, and starting over with a new elf.
const musicSlider = el<HTMLInputElement>('volume-music');
musicSlider.value = String(Math.round(audio.musicVolume * 100));
musicSlider.addEventListener('input', () => (audio.musicVolume = Number(musicSlider.value) / 100));
const effectsSlider = el<HTMLInputElement>('volume-effects');
effectsSlider.value = String(Math.round(audio.effectsVolume * 100));
effectsSlider.addEventListener('input', () => (audio.effectsVolume = Number(effectsSlider.value) / 100));
// The picture and the interface: how finely it is drawn, how far one sees, how large everything on the screen is.
const qualitySelect = el<HTMLSelectElement>('graphics-quality');
qualitySelect.value = graphics.quality;
qualitySelect.addEventListener('change', () => setGraphics({ quality: qualitySelect.value as Quality }));
for (const [id, range, which] of [['graphics-view', VIEW, 'view'], ['graphics-ui', UI, 'ui']] as const) {
  const slider = el<HTMLInputElement>(id);
  const says = el<HTMLOutputElement>(`${id}-says`);
  const say = (): void => void (says.textContent = `${slider.value} %`);
  // The interface can only be made as large as fits this screen: the slider ends there, and stands where the interface really is.
  const set = (): void => {
    slider.min = String(range.least);
    slider.max = String(which === 'ui' ? uiMost() : range.most);
    slider.value = String(which === 'ui' ? Math.min(Math.round(uiNow() / 10) * 10, uiMost()) : graphics[which]);
    say();
  };
  set();
  onGraphics(set);
  slider.addEventListener('input', say);
  // The view follows the finger. The interface's size is only taken when the slider is let go: it would move under the finger otherwise.
  slider.addEventListener(which === 'view' ? 'input' : 'change', () => setGraphics({ [which]: Number(slider.value) }));
}
// The whole screen for the game, where the browser gives it; where it does not, the way over the home screen is said instead.
const fullButton = el<HTMLButtonElement>('settings-full');
const drawFull = (): void => {
  fullButton.textContent = tr(fullScreen.on ? 'On' : 'Off');
  fullButton.setAttribute('aria-pressed', String(fullScreen.on));
};
// Where the browser cannot do it, or the game already has the whole screen from the home screen, the row is left out.
fullButton.hidden = !fullScreen.can || fullScreen.alone;
fullButton.parentElement?.toggleAttribute('hidden', fullButton.hidden);
el('settings-full-hint').hidden = fullScreen.can || fullScreen.alone || !window.matchMedia('(pointer: coarse)').matches;
drawFull();
fullButton.addEventListener('click', () => fullScreen.toggle());
fullScreen.watch(drawFull);
// The screen stays on while the game is played.
keepAwake(() => document.body.classList.contains('in-game'));
el('menu-settings').addEventListener('click', () => {
  // The merchant's panel opens in the same place; settings take it over.
  panels?.closeShop();
  el('settings').hidden = !el('settings').hidden;
  if (!el('settings').hidden) showTab(settingTabs[0]);
});
el('settings-close').addEventListener('click', () => showOptions(false));
el('spirit-rise').addEventListener('click', rise);
// Progress is saved as it happens, so leaving is simply loading the page anew. Whoever leaves by this button meant
// to: the character in the game is forgotten, so that no later visit goes back into it by itself (that is for a
// line that dropped, a reload or a crash), and the page comes back at the player's characters, not at the
// title with its "Enter game" (Antonia, 2026-12-30).
el('settings-leave').addEventListener('click', () => {
  stamp();
  localStorage.removeItem(PLAYING);
  sessionStorage.setItem(FRONT_SCREEN, 'menu');
  location.reload();
});
el('settings-admin').addEventListener('click', () => {
  el('settings').hidden = true;
  admin?.toggle();
});
el('admin-close').addEventListener('click', () => admin?.close());
describe(el('level-row'), 'Experience', () => {
  if (!log) return [];
  const need = xpFor(log.level), into = Math.round(log.levelProgress * need);
  return [`Level ${log.level}`, `${into} of ${need} experience`, `${need - into} more to level ${log.level + 1}`];
});
describe(el('menu-quests'), 'Quests', () => ['Opens your quest book: every quest you have taken. Key L.']);
describe(el('menu-map'), 'Map', () => ['Opens the map of the Dawnglade. Key M.']);
describe(el('menu-gear'), 'Character', () => ['Your character, the gear you wear and your numbers. Key C.']);
describe(el('menu-settings'), 'Settings', () => ['Music, sound effects, leaving the game.']);
describe(el('menu-bag'), 'Bag', () => ['What you carry, and your glimmer. Key B.']);
el('menu-map').addEventListener('click', () => maps?.toggleBig());
// The land's name on the minimap's rim opens the map too (Antonia, 2026-12-29).
el('minimap-name').addEventListener('click', () => maps?.toggleBig());
el('bigmap-close').addEventListener('click', () => maps?.closeBig());
el('menu-gear').addEventListener('click', () => panels?.toggleSheet());

/** The spellbook: every skill on a page of its own parchment; what is not learned yet is greyed, with what it takes. */
function drawSpells(): void {
  if (el('spells').hidden || !combat) return;
  const part = (className: string, text: string): HTMLElement => {
    const made = document.createElement('span');
    made.className = className;
    made.textContent = text;
    return made;
  };
  el('spells-list').replaceChildren(
    // In the order the skills are learned (a playtester, 2026-12-30: "the spellbook shows spells in a strange order");
    // what needs a weapon in the hand comes after the calling's own.
    ...[...combat.book()].sort((a, b) => Number(!!a.skill.needs) - Number(!!b.skill.needs) || a.skill.level - b.skill.level).map(({ skill, key, known, facts, power, practice }) => {
      const row = document.createElement('li');
      row.className = known ? 'book-spell' : 'book-spell book-locked';
      const lock = skill.needs && log && log.level >= skill.level ? tr(skill.needs === 'bramble-sling' ? 'Needs a sling' : 'Needs a bow') : tr(`Learned at level ${skill.level}`);
      row.append(
        icon(skill.id, 'book-icon'),
        part('book-name', tr(skill.name)),
        part('book-key', known ? tr(`Key ${key}`) : ''),
        part('book-line', facts.map(tr).join(' · ')),
        part('book-line', skill.does ? tr(skill.does) : ''),
        part('book-line book-power', known ? (skill.power[1] > 0 ? tr(`${skill.mends ? 'Heals' : 'Damage'} ${power}`) : '') : lock),
        // How far the skill has grown by use (src/practice.ts).
        part('book-line', known && practice ? tr(practice) : ''),
      );
      return row;
    }),
    // What a druid has without doing anything, and how their help finds its companion.
    ...(editor.look.calling === DRUID ? [...PASSIVES, { id: 'vigor', name: 'A companion of your choice', does: "A click on a companion's frame sends Vigor, Bond, Instinct and the Leap to them. With nobody picked, each finds whoever needs it most." }] : []).map(({ id, name, does }) => {
      const row = document.createElement('li');
      row.className = 'book-spell book-always';
      row.append(icon(id, 'book-icon'), part('book-name', tr(name)), part('book-key', tr('Always')), part('book-line', tr(does)));
      return row;
    }),
  );
}
function toggleSpells(): void {
  el('spells').hidden = !el('spells').hidden;
  if (!el('spells').hidden) {
    audio.bag('open');
    for (const one of ['bestiary', 'feats', 'board']) el(one).hidden = true;
  }
  drawSpells();
}

/**
 * The bestiary's window (key J, or the button on the character sheet; src/bestiary.ts): a page for every kind of
 * creature the character has brought down, the most often felled first. Its picture, how many fell, what the
 * character has learned about fighting it (blows land harder after a hundred, five hundred and twenty-five
 * hundred), and what it carries: a thing had off it shows as itself, one never had as a question mark.
 */
function drawBestiary(): void {
  if (el('bestiary').hidden || !combat) return;
  const part = (className: string, text: string): HTMLElement => Object.assign(document.createElement('span'), { className, textContent: text });
  const pages = combat.beasts();
  el('bestiary-none').hidden = pages.length > 0;
  el('bestiary-list').replaceChildren(...pages.map((page) => {
    const row = document.createElement('li');
    row.className = 'book-spell beast';
    const picture = goalArtHost.picture(page.kind, true);
    const face = picture ? Object.assign(document.createElement('img'), { className: 'book-icon beast-face', src: picture, alt: '' }) : part('book-icon beast-face beast-face-none', '');
    const percent = (share: number): number => Math.round(share * 100);
    const learned = [
      page.edge > 0 ? tr(`Known: +${percent(page.edge)}% damage against its kind`) : '',
      page.next ? tr(`At ${page.next[0]} felled: +${percent(page.next[1])}% damage`) : '',
    ].filter(Boolean).join(' · ');
    const carries = part('book-line beast-drops', '');
    for (const drop of page.drops) {
      if (!drop.seen) {
        const unknown = part('beast-drop beast-drop-unknown', '?');
        describe(unknown, 'Not found yet', () => ['It carries something you have not had off it yet.']);
        carries.append(unknown);
        continue;
      }
      const found = icon(drop.item, 'beast-drop');
      describeItem(found, drop.item, () => []);
      carries.append(found);
    }
    row.append(face, part('book-name', tr(page.name)), part('book-key', `${tr('Felled')}: ${page.slain}`), part('book-line', learned), carries);
    return row;
  }));
}
function toggleBestiary(): void {
  turnTo('bestiary');
  drawBestiary();
}
el('bestiary-close').addEventListener('click', () => (el('bestiary').hidden = true));
el('sheet-bestiary').addEventListener('click', toggleBestiary);

/**
 * Achievements and leaderboards (Antonia, 2026-12-30: leaderboards for levels, skill points, quests completed,
 * bestiary points, achievement points and bosses killed; "add achievements, both regular ones you can see, and
 * hidden ones you can unlock"). The achievements are src/feats.ts. Every two seconds, and whenever something
 * they count has happened, the game works out what the character has done (`tallyNow`), unlocks what that is
 * enough for, and writes the six numbers the leaderboards go by down as the saved kind `scores`, which goes to
 * the server with the saved game. The boards themselves are the server's (`board` among the `keep` requests).
 */
let feats: Feats | null = null;
/** The name the character's things are kept under, and its name on the server (none for a guest). */
let keptAs = '';
let boardAs = '';
/** Saves the character on the server at once, where it is kept there. */
let saveNow: (() => Promise<void>) | null = null;
/** A character that had no record of achievements yet gets those for what it has already done without a banner for each. */
let featsQuiet = false;
let scoresKept = '';
function beginFeats(who: string, name: string): void {
  [keptAs, boardAs] = [who, name];
  featsQuiet = !localStorage.getItem(`glimmerholt.feats.${who}`);
  feats = new Feats(`glimmerholt.feats.${who}`);
  scoresKept = localStorage.getItem(`glimmerholt.scores.${who}`) ?? '';
}
/** What the trades tell the quest log is counted for the achievements too: things made, cooked, caught, gathered. */
function countWork(ware: string): void {
  if (ware === 'caught' || ware === 'cooked') feats?.count(ware);
  else if (ware.startsWith('made:')) feats?.count('made');
  else if (ware.startsWith('got:')) feats?.count('gathered');
}
function tallyNow(): (Tally & { beasts: number }) | null {
  if (!log || !combat) return null;
  const mine = log;
  const learned = trades ? (Object.keys(TRADES) as TradeId[]).map((trade) => trades!.skill(trade)).filter((skill) => skill > 0) : [];
  return { level: mine.level, quests: mine.finished, done: (id) => mine.isDone(id), ...combat.tally(), trades: learned.length, craft: Math.max(0, ...learned), coins: bagNow?.coins ?? 0, lanterns: waylight };
}
function keepFeats(): void {
  const tally = tallyNow();
  if (!feats || !tally || !myId) return;
  // What only shows in where the character is and how it stands.
  feats.mark(`land:${zone}`);
  if (inParty()) feats.mark('partied');
  if (localStorage.getItem(`glimmerholt.home.${keptAs}`)) feats.mark('homed');
  if (standing(me.x, me.z, figures.get(myId)?.wet).afloat > 0.5) feats.mark('swam');
  const fresh = feats.check(tally);
  if (featsQuiet && fresh.length > 1) showToast(`Achievements for what you have done so far: ${fresh.length}`);
  else fresh.forEach((feat) => hail(feat));
  featsQuiet = false;
  const scores: Scores = { level: tally.level, skill: tally.practice, quests: tally.quests, beasts: tally.beasts, feats: feats.points, bosses: tally.bosses };
  const text = JSON.stringify(scores);
  if (text !== scoresKept) {
    scoresKept = text;
    localStorage.setItem(`glimmerholt.scores.${keptAs}`, text);
  }
  if (fresh.length) drawFeats();
}
window.setInterval(keepFeats, 2000);

/** An achievement's picture: a heavy ink mark, one for each (public/feats, cut from their sheets by _automatic_testing/feats/cut.py). */
const featIcon = (feat: Feat): string => `${import.meta.env.BASE_URL}feats/${feat.id}.webp`;
/** An achievement has just been unlocked: a banner with its drawing, its points and its name, one after the other when several come at once. */
const hailed: Feat[] = [];
let hailing = 0;
function hail(feat?: Feat): void {
  if (feat) hailed.push(feat);
  if (hailing || !hailed.length) return;
  const next = hailed.shift()!;
  el<HTMLImageElement>('feat-won-icon').src = featIcon(next);
  el('feat-won-points').textContent = String(next.points);
  el('feat-won-name').textContent = inTongue(next.name);
  el('feat-won').hidden = false;
  audio.cue('shimmer');
  hailing = window.setTimeout(() => {
    el('feat-won').hidden = true;
    hailing = window.setTimeout(() => {
      hailing = 0;
      hail();
    }, 350);
  }, 3800);
}

/**
 * The achievements' window (key Y, or the button on the character sheet): every regular achievement under its
 * heading with its drawing and the points it is worth, what it takes and how far along it is; a hidden one only
 * once it is unlocked. The last line says how many hidden ones are still to be found.
 */
function drawFeats(): void {
  const tally = tallyNow();
  if (el('feats').hidden || !feats || !tally) return;
  const part = (className: string, text: string): HTMLElement => Object.assign(document.createElement('span'), { className, textContent: text });
  const lines = feats.list(tally);
  el('feats-sum').textContent = `${feats.points} ${tr('points')} · ${feats.unlocked}/${FEATS.length}`;
  const rows: HTMLElement[] = [];
  for (const [group, heading] of FEAT_GROUPS) {
    const shown = lines.filter((line) => line.feat.group === group && (line.won || !line.feat.hidden));
    if (!shown.length) continue;
    rows.push(Object.assign(document.createElement('li'), { className: 'feat-head', textContent: tr(heading) }));
    // What is unlocked stands first, the newest on top; then what is nearest to being done.
    shown.sort((a, b) => Number(b.won) - Number(a.won) || b.when - a.when || b.now / b.of - a.now / a.of);
    for (const line of shown) {
      const row = document.createElement('li');
      row.className = `book-spell feat ${line.won ? 'feat-done' : 'feat-locked'}`;
      const quest = line.feat.quest ? QUESTS.find((one) => one.id === line.feat.quest) : undefined;
      const text = quest ? `${tr('Complete the quest:')} ${tr(quest.title)}` : inTongue(line.feat.text);
      const name = part('book-name', inTongue(line.feat.name));
      if (line.feat.hidden) name.append(' ', part('feat-secret', tr('Hidden')));
      const art = part(`feat-art${line.won ? ' feat-art-won' : ''}`, '');
      art.append(Object.assign(document.createElement('img'), { className: 'feat-icon', src: featIcon(line.feat), alt: '', loading: 'lazy' }), part('feat-points', String(line.feat.points)));
      row.append(art, name, part('book-key', line.won ? '✓' : line.of > 1 ? `${line.now}/${line.of}` : ''), part('book-line', text));
      rows.push(row);
    }
  }
  const secrets = lines.filter((line) => line.feat.hidden);
  const row = document.createElement('li');
  row.className = 'book-spell feat feat-locked';
  row.append(part('feat-medal', '?'), part('book-name', tr('Hidden achievements')), part('book-key', `${secrets.filter((line) => line.won).length}/${secrets.length}`), part('book-line', tr('They say nothing of themselves until you have done what they are for.')));
  rows.push(Object.assign(document.createElement('li'), { className: 'feat-head', textContent: tr('Hidden') }), row);
  el('feats-list').replaceChildren(...rows);
}
/** Of the pages that share the middle of the screen (spellbook, bestiary, achievements, leaderboards) one is open at a time. */
function turnTo(page: 'spells' | 'bestiary' | 'feats' | 'board'): boolean {
  const open = !!el(page).hidden;
  for (const one of ['spells', 'bestiary', 'feats', 'board']) el(one).hidden = true;
  el(page).hidden = !open;
  if (open) audio.paper();
  return open;
}
function toggleFeats(): void {
  if (!turnTo('feats')) return;
  keepFeats();
  drawFeats();
}
el('feats-close').addEventListener('click', () => (el('feats').hidden = true));
el('sheet-feats').addEventListener('click', toggleFeats);

/**
 * The leaderboards' window (key O, or the button on the character sheet): a tab for each of the six numbers,
 * what the chosen one counts, where the player's own character stands on it, and the board itself, the most
 * first. A board holds every character of the server that has any of what it counts; the window shows its
 * first lines and fetches the next ones at "Load more" (Antonia, 2026-12-30: "Show all players and the entire
 * server with a load more"). While the player's own line is not among those shown, it stands under the list.
 * A board is asked of the server when it is first turned to; the window's opening saves the character first,
 * so that its newest numbers are on the boards.
 */
const BOARDS: Record<Score, [string, string]> = {
  level: ['Level', "A character's level."],
  skill: ['Practice', 'The levels of practice of all skills together, Defence included.'],
  quests: ['Quests', 'Quests handed in.'],
  beasts: ['Bestiary', 'Bestiary points: one for every kind brought down, and 5, 10 and 25 more at 100, 500 and 2500 of it.'],
  feats: ['Achievements', 'The points of all achievements unlocked.'],
  bosses: ['Bosses', 'Strong creatures (★) brought down.'],
};
/** What is fetched of one board so far: its lines from the top, how many stand on it in all, and the player's own place. */
interface BoardSeen { rows: BoardRow[]; of: number; mine?: Board['mine']; kept: boolean; off: boolean }
const boardSeen = new Map<Score, BoardSeen>();
let boardShown: Score = 'level';
let boardNote = '';
let boardBusy = false;
/** Counts the window's openings: an answer that was asked for at an earlier opening is let go. */
let boardOpened = 0;
function drawBoard(): void {
  if (el('board').hidden) return;
  const part = (className: string, text: string): HTMLElement => Object.assign(document.createElement('span'), { className, textContent: text });
  const line = (rank: number, entry: BoardRow): HTMLElement[] => {
    const calling = tr(choices.calling[entry.calling] ?? '');
    return [part('board-rank', `${rank}.`), part('board-name', entry.name), part('board-who', boardShown === 'level' ? calling : `${tr('Level')} ${entry.level} · ${calling}`), part('board-score', String(entry.score))];
  };
  el('board-tabs').replaceChildren(...SCORES.map((score) => {
    const tab = Object.assign(document.createElement('button'), { type: 'button', className: `board-tab${score === boardShown ? ' board-tab-on' : ''}`, textContent: tr(BOARDS[score][0]) });
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-selected', String(score === boardShown));
    tab.addEventListener('click', () => {
      boardShown = score;
      boardNote = '';
      el('board-list').scrollTop = 0;
      drawBoard();
      if (!boardSeen.has(score)) void loadBoard();
    });
    return tab;
  }));
  el('board-about').textContent = tr(BOARDS[boardShown][1]);
  const seen = boardSeen.get(boardShown);
  const list = el('board-list');
  const scrolled = list.scrollTop;
  const rows: HTMLElement[] = (seen?.rows ?? []).map((entry, place) => {
    const row = document.createElement('li');
    row.className = `board-row${place === 0 ? ' board-row-first' : ''}${entry.name === boardAs ? ' board-row-mine' : ''}`;
    row.append(...line(place + 1, entry));
    return row;
  });
  if (boardNote || !rows.length) rows.push(Object.assign(document.createElement('li'), { className: 'board-none', textContent: tr(boardNote || (seen ? 'Nobody stands on this board yet.' : 'Asking the server')) }));
  // More of the board than is shown: the next lines are fetched at a click.
  if (seen && seen.rows.length < seen.of) {
    const more = Object.assign(document.createElement('button'), { type: 'button', className: 'talk-button board-more', textContent: tr(boardBusy ? 'Asking the server' : 'Load more'), disabled: boardBusy });
    more.addEventListener('click', () => void loadBoard());
    const holder = document.createElement('li');
    holder.className = 'board-more-row';
    holder.append(more);
    rows.push(holder);
  }
  list.replaceChildren(...rows);
  list.scrollTop = scrolled;
  // The player's own line stands under the list for as long as the list has not come to it.
  const own = el('board-own');
  const below = !!seen?.mine && seen.mine.rank > seen.rows.length;
  own.hidden = !below;
  if (below && seen?.mine) own.replaceChildren(...line(seen.mine.rank, { name: boardAs, calling: editor.look.calling, level: log?.level ?? 1, score: seen.mine.score }));
  el('board-mine').textContent = !seen ? '' : seen.off ? tr('Characters of admin and test accounts stand on no board.') : !seen.kept ? tr('This character is not kept on the server, so it stands on no board.') : seen.mine ? `${tr(`Your place: ${seen.mine.rank} of ${seen.of}`)} · ${seen.mine.score}` : tr('Your character does not stand on this board yet.');
  el('board-count').textContent = seen && seen.of ? tr(`Shown: ${seen.rows.length} of ${seen.of}`) : '';
}
/** Fetches the next lines of the board that is shown. `first`: the window has just been opened, and the character is saved before the server is asked. */
async function loadBoard(first = false): Promise<void> {
  if (boardBusy) return;
  const [score, opened] = [boardShown, boardOpened];
  boardBusy = true;
  boardNote = '';
  drawBoard();
  if (first) {
    keepFeats();
    await saveNow?.();
  }
  const got = await askBoard(boardAs, score, boardSeen.get(score)?.rows.length ?? 0);
  boardBusy = false;
  // The window was opened anew meanwhile: what it shows is fetched afresh.
  if (opened !== boardOpened) return void loadBoard(true);
  if (typeof got === 'string') boardNote = got;
  else {
    const seen = boardSeen.get(score) ?? { rows: [], of: 0, kept: false, off: false };
    if (got.from === seen.rows.length) seen.rows.push(...got.rows);
    boardSeen.set(score, Object.assign(seen, { of: got.of, mine: got.mine, kept: !!got.kept, off: !!got.off }));
  }
  drawBoard();
  // Another board was turned to while this one was being fetched.
  if (!boardNote && !boardSeen.has(boardShown)) void loadBoard();
}
function toggleBoard(): void {
  if (!turnTo('board')) return;
  boardOpened++;
  boardSeen.clear();
  boardNote = '';
  void loadBoard(true);
}
el('board-close').addEventListener('click', () => (el('board').hidden = true));
el('sheet-board').addEventListener('click', toggleBoard);

/**
 * What's new, and the game's version (src/news.ts). The version stands small in the lower left corner of the
 * screens before the game and nowhere else. After signing in, the characters' screen opens the page with
 * whatever this device has not shown yet, marked "New"; it is there again at any time from "What's new" on
 * that screen, from the version itself and from the Esc menu. Closing it is what counts as having seen it.
 */
function drawNews(): void {
  const part = (className: string, text: string): HTMLElement => Object.assign(document.createElement('span'), { className, textContent: text });
  const rows: HTMLElement[] = [];
  for (const entry of NEWS) {
    const day = new Date(`${entry.date}T12:00:00`).toLocaleDateString(lang === 'de' ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    const head = document.createElement('li');
    head.className = 'feat-head news-head';
    head.append(part('', `${tr('Version')} ${entry.version} · ${day}`));
    if (newsFresh.includes(entry.version)) head.append(part('news-new', tr('New')));
    rows.push(head, Object.assign(document.createElement('li'), { className: 'news-title', textContent: inTongue(entry.title) }));
    for (const line of entry.lines) {
      const row = document.createElement('li');
      row.className = 'book-spell news-line';
      const art = part('feat-art', '');
      if (line.art) art.append(Object.assign(document.createElement('img'), { className: 'feat-icon', src: `${import.meta.env.BASE_URL}${line.art}`, alt: '' }));
      row.append(art, part('news-text', inTongue(line.text)));
      rows.push(row);
    }
  }
  el('news-list').replaceChildren(...rows);
}
function showNews(fresh: News[] = []): void {
  newsFresh = fresh.map((entry) => entry.version);
  for (const one of ['spells', 'bestiary', 'feats', 'board']) el(one).hidden = true;
  drawNews();
  el('news').hidden = false;
}
/** True when it was open. */
function closeNews(): boolean {
  if (el('news').hidden) return false;
  el('news').hidden = true;
  markSeen();
  return true;
}
/** On the characters' screen, once after each signing in: what this device has not shown yet. */
function offerNews(): void {
  if (newsOffered) return;
  newsOffered = true;
  const fresh = unseen(loadRoster().length > 0);
  if (fresh.length) showNews(fresh);
}
el('news-close').addEventListener('click', closeNews);
el('menu-news').addEventListener('click', () => (closeNews() ? undefined : showNews()));
el('settings-news').addEventListener('click', () => {
  el('settings').hidden = true;
  audio.paper();
  showNews();
});
const versionLabel = el('front-version');
versionLabel.textContent = `v${VERSION}`;
versionLabel.title = `${tr("What's new")}${BUILD ? ` · Build ${BUILD}` : ''}`;
versionLabel.addEventListener('click', () => (closeNews() ? undefined : showNews()));
// Before the game the keys are not the game's: Escape closes the page there by itself.
window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !myId) closeNews();
});
el('menu-spells').addEventListener('click', toggleSpells);
el('menu-trades').addEventListener('click', () => trades?.toggle());
el('trades-close').addEventListener('click', () => trades?.close());
describe(el('menu-trades'), 'Trades', () => ['What you have learned to gather and to make. Key K.']);
el('spells-close').addEventListener('click', toggleSpells);
describe(el('menu-spells'), 'Spellbook', () => ['Everything you can do and will learn. Key P.']);
el('menu-bag').addEventListener('click', () => panels?.toggleBag());
el('settings-look').addEventListener('click', () => {
  el('settings').hidden = true;
  setLook(!lookWanted);
});
// Whether the player's own helm is drawn: on the figure in the world, on the character sheet, before the game on
// the characters' screen, and in the other players' games.
const helmSwitch = el<HTMLButtonElement>('settings-helm');
const drawHelm = (): void => {
  helmSwitch.textContent = tr(helmShown() ? 'On' : 'Off');
  helmSwitch.setAttribute('aria-pressed', String(helmShown()));
};
helmSwitch.addEventListener('click', () => {
  showHelm(!helmShown());
  drawHelm();
  showGear();
  if (front.dataset.screen === 'menu') cast.draw();
});
drawHelm();
el('sheet-turn-left').addEventListener('click', () => preview?.turn(-0.6));
el('sheet-turn-right').addEventListener('click', () => preview?.turn(0.6));
const toggleBook = (): void => {
  if (!questbook?.close()) openBook();
};
el('menu-quests').addEventListener('click', toggleBook);
el('quests-more').addEventListener('click', () => openBook());

// Looking around: drag turns the camera, a tap without a drag walks, talks or picks up.
const view = { yaw: 0.5, pitch: 0.3, distance: 11.5 };
if (import.meta.env.DEV) Object.assign(window, { glowmereView: view });
const keys = new Set<string>();
const pointer = { down: false, dragged: false, x: 0, y: 0 };
let pointerDownAt = 0;
const ray = new THREE.Raycaster();
const turnView = (yaw: number, pitch: number): void => {
  view.yaw += yaw;
  view.pitch = Math.min(Math.max(view.pitch + pitch, -0.45), 1.25);
};

/**
 * Look mode, for a trackpad: the picture holds the pointer, a finger moved over the pad turns the view with no
 * button held, and a click acts on what is in the middle of the view. Key V starts and ends it. Escape frees the
 * pointer (the browser's own rule) and a click on the picture takes it back. An open window gets the pointer for as
 * long as it is open.
 */
const LOOK_KEY = 'glimmerholt.look';
const MIDDLE = new THREE.Vector2(0, 0);
const cross = el('cross');
let lookWanted = localStorage.getItem(LOOK_KEY) === '1';
/** The game itself let the pointer go for a window, and takes it back when the window closes. */
let lookLent = false;
/** The click that took the pointer back does nothing else. */
let lookClick = false;
const looking = (): boolean => document.pointerLockElement === canvas;
const takePointer = (): void => void Promise.resolve(canvas.requestPointerLock()).catch(() => {});
const windowOpen = (): boolean => WINDOWS.some((id) => id !== '#levelup' && document.querySelector<HTMLElement>(id)?.hidden === false);
const lookSwitch = el<HTMLButtonElement>('settings-look');
const drawLook = (): void => {
  lookSwitch.textContent = tr(lookWanted ? 'On' : 'Off');
  lookSwitch.setAttribute('aria-pressed', String(lookWanted));
};
// The switch says where it stands from the start; before, it was blank until look mode was first used.
drawLook();
function setLook(on: boolean): void {
  lookWanted = on;
  drawLook();
  lookLent = false;
  localStorage.setItem(LOOK_KEY, on ? '1' : '0');
  if (on) takePointer();
  else if (looking()) document.exitPointerLock();
  showToast(on ? 'Look mode on. Escape frees the pointer, V ends it.' : 'Look mode off');
}
document.addEventListener('pointerlockchange', () => {
  cross.hidden = !looking();
  hovered = null;
  showOver(cross, null);
});
/** Once a frame: a window that opens gets the pointer, and the picture takes it back afterwards. */
function lendPointer(): void {
  if (!lookWanted) return;
  const open = windowOpen();
  if (open && looking()) {
    lookLent = true;
    document.exitPointerLock();
  } else if (!open && lookLent && !looking()) {
    lookLent = false;
    takePointer();
  }
}

/** The fingers on the picture, and how far apart two of them were: two fingers zoom instead of turning. */
const fingers = new Map<number, { x: number; y: number }>();
let spread = 0;
// The middle mouse button starts and stops walking on, like tapping W twice. The browser's own scrolling with that
// button is kept off the picture.
canvas.addEventListener('mousedown', (event) => {
  if (event.button === 1) event.preventDefault();
});
canvas.addEventListener('pointerdown', (event) => {
  if (event.button === 1) {
    if (myId) autoWalk = !autoWalk;
    return;
  }
  if (lookWanted && !looking() && event.pointerType === 'mouse') {
    lookClick = true;
    takePointer();
    return;
  }
  if (event.pointerType === 'touch') fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  spread = 0;
  // A held pointer cannot be captured as well.
  if (!looking()) canvas.setPointerCapture(event.pointerId);
  Object.assign(pointer, { down: true, dragged: false, x: event.clientX, y: event.clientY });
  pointerDownAt = performance.now();
});
canvas.addEventListener('pointermove', (event) => {
  if (looking()) {
    aimHeld = false;
    turnView(-event.movementX * 0.004, event.movementY * 0.003);
    ray.setFromCamera(MIDDLE, camera);
    showOver(cross, myId && village ? pointsAt(ray) : null);
    return;
  }
  if (!pointer.down) {
    if (!myId || !village) return;
    // The pointer shows what a click would do. The name `pointsAt` gives picks the picture in the style sheet
    // (`#scene[data-over='…']`): a new kind of thing needs a name there, a rule in the sheet and a picture in
    // public/cursors. Its word stands beside the pointer.
    hovered = event.pointerType === 'mouse' ? { x: event.clientX, y: event.clientY } : null;
    lookUnder();
    return;
  }
  if (fingers.has(event.pointerId)) fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (fingers.size === 2) {
    const [a, b] = [...fingers.values()];
    const apart = Math.hypot(a.x - b.x, a.y - b.y);
    if (spread) view.distance = Math.min(Math.max((view.distance * spread) / apart, 1.4), 22);
    spread = apart;
    pointer.dragged = true;
    Object.assign(pointer, { x: event.clientX, y: event.clientY });
    return;
  }
  const dx = event.clientX - pointer.x;
  const dy = event.clientY - pointer.y;
  if (!pointer.dragged && Math.hypot(dx, dy) < 6) return;
  pointer.dragged = true;
  // While the view is turned, the pointer says nothing about what is under it.
  overWord.hidden = true;
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  turnView(-dx * 0.006, dy * 0.004);
});
canvas.addEventListener('pointerup', (event) => {
  fingers.delete(event.pointerId);
  spread = 0;
  pointer.down = fingers.size > 0;
  if (lookClick) {
    lookClick = false;
    return;
  }
  if (pointer.dragged || !myId || event.button === 1) return;
  ray.setFromCamera(looking() ? MIDDLE : new THREE.Vector2((event.clientX / window.innerWidth) * 2 - 1, -(event.clientY / window.innerHeight) * 2 + 1), camera);
  // A short right click on another player's face, held still: their menu.
  if (event.button === 2 && performance.now() - pointerDownAt < 450 && playerMenu()) return;
  // A finger cannot rest on anything: where it taps something a running quest wants, the card shows for a moment.
  const touched = event.pointerType === 'touch' && village ? pointsAt(ray) : null;
  actOn(event.ctrlKey || event.metaKey);
  if (!touched?.quests?.length) return;
  showOver(canvas, touched, { x: event.clientX, y: event.clientY });
  window.clearTimeout(touchedTimer);
  touchedTimer = window.setTimeout(() => {
    if (!hovered) showOver(canvas, null);
  }, 2600);
});
let touchedTimer = 0;
/**
 * Does what a click does on whatever the ray points at, which whoever calls has set: a creature is chosen or a
 * fallen one searched (`all`: take everything), someone is spoken to, a thing worked on, a door gone through, a
 * seat sat on. A click on the ground or into the air does nothing: walking is done with the keys. True when there
 * was something to act on.
 */
function actOn(all: boolean): boolean {
  // A spirit touches nothing but doors.
  if (combat?.spirit) {
    const way = doorUnder(ray);
    if (way) goThrough(way, true);
    return !!way;
  }
  if (combat?.pick(ray, all)) return true;
  const tapped = village?.targets.find((t) => (t.npc || t.live) && ray.intersectObject(t.object, true).length > 0);
  if (tapped) {
    reach(tapped, all, true);
    return true;
  }
  const door = doorUnder(ray);
  if (door) {
    goThrough(door, true);
    return true;
  }
  const bench = benchUnder(ray);
  if (bench) {
    // `benchUnder` leaves where that workplace stands in `benchSpot`. Whoever holds the trade walks up to it first.
    const [x, z] = [benchSpot.x, benchSpot.z];
    if (trades?.knows(bench) && Math.hypot(me.x - x, me.z - z) > AT_HAND) walkTo(x, z, AT_HAND - 2.5, AT_HAND, () => trades?.workAt(bench));
    else trades?.workAt(bench);
    return true;
  }
  const seat = seatOver(ray);
  if (!seat) return false;
  sitOn(seat);
  // On the way to the seat, the pointer no longer offers it.
  lookUnder();
  return true;
}
// Off the scene, over a window or the bars, the pointer's word goes.
canvas.addEventListener('pointerleave', () => {
  hovered = null;
  overWord.hidden = true;
});
canvas.addEventListener('pointercancel', (event) => {
  fingers.delete(event.pointerId);
  pointer.down = false;
});

/**
 * A right click on another player opens a small menu: ask them into the party, or hand them
 * something from the bag. The ray has been set by whoever calls. True when a player was under the pointer.
 */
/**
 * The menu for another player (invite, give). It is meant, not stumbled upon: a right click on the player's face,
 * without dragging. A right-drag turns the camera and passes over other players all the time.
 */
const faceAt = new THREE.Vector3();
function playerMenu(): boolean {
  const other = [...figures].find(([id, figure]) => {
    if (id === myId) return false;
    // The head sits about 1.7 m up a figure of full height; a hand's breadth round it counts. A druid in another
    // shape is clicked on that shape's head and shoulders.
    const group = figure.elf.group;
    group.updateWorldMatrix(true, false);
    const [high, ahead, round] = figure.shape ? FORM_HEADS[figure.shape.form] : [1.7, 0, 0.24];
    faceAt.set(0, high, ahead).applyMatrix4(group.matrixWorld);
    return ray.ray.distanceToPoint(faceAt) < round * group.scale.y;
  });
  if (!other) return false;
  const [id, figure] = other;
  const name = figure.target.name;
  const give: [string, () => void] = ['Give something', () => {
    panels?.giveTo(name, (item) => {
      if (!bagNow?.spend(item)) return;
      net?.send({ t: 'give', to: id, item });
      showToast(`Given to ${name}: ${ITEMS[item].name}`);
    });
  }];
  // Trading is for anybody (a playtester, 2026-12-30); a plain gift stays for companions of the party, and a trade in
  // which only one side lays something in is a gift too.
  const swap: [string, () => void] = ['Trade', () => trade?.ask(id)];
  if (myParty() && figure.target.party === myParty()) ask(name, swap[0], swap[1], 'Close', give);
  else ask(name, 'Invite to party', () => { net?.send({ t: 'invite', to: id }); audio.partyCall(); showToast('Invitation sent'); }, 'Close', swap);
  return true;
}
// The browser's own menu stays away. What a right click means is decided when the button is let go (see `pointerup`).
canvas.addEventListener('contextmenu', (event) => event.preventDefault());
canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  view.distance = Math.min(Math.max(view.distance * (1 + event.deltaY * 0.0012), 1.4), 22);
}, { passive: false });

window.addEventListener('keydown', (event) => {
  if (!myId || event.target instanceof HTMLInputElement) return;
  // With Shift held a number key is the bar's upper row: the key's own letter then differs by keyboard, its place does not.
  const key = event.shiftKey && /^Digit[1-8]$/.test(event.code) ? `shift${event.code.slice(5)}` : event.key.toLowerCase();
  if (key === 'tab' || key === ' ') event.preventDefault();
  pressKey(key, event.repeat);
});
/** A key of the game, from the keyboard or from a controller's button that stands for it. */
function pressKey(key: string, repeat = false): void {
  if (!myId) return;
  // While the opening plays the keys do one thing only: Escape, Enter or Space ends it.
  if (prologue) {
    if (!repeat && (key === 'escape' || key === 'enter' || key === ' ')) prologue.skip();
    return;
  }
  if (key === ' ') {
    if (!repeat) jump();
    return;
  }
  // Walking on by itself: two quick taps on W start it; one more tap on W, or S, stops it.
  if (!repeat && (key === 'w' || key === 'arrowup')) tapForward(320);
  if (key === 's' || key === 'arrowdown') autoWalk = false;
  if (key === 'escape' && closeCardMenu()) return;
  if (key === 'escape' && homeLeft > 0) return cancelHome();
  if (combat?.key(key)) return;
  if (key === 'm') maps?.toggleBig();
  // The bag answers to B and to I (a playtester, 2026-12-30: "i am used to open inventory with i").
  if (key === 'b' || key === 'i') panels?.toggleBag();
  if (key === 'c') panels?.toggleSheet();
  if (key === 'j') toggleBestiary();
  if (key === 'y') toggleFeats();
  if (key === 'o') toggleBoard();
  if (key === 'p') toggleSpells();
  if (key === 'k') trades?.toggle();
  if (key === 'l') toggleBook();
  if (key === 'v' && !repeat) setLook(!lookWanted);
  if (key === 'escape') {
    // Escape closes what is open, one thing at a time. With nothing open, it brings up the menu.
    if (!el('settings').hidden) el('settings').hidden = true;
    else if (errand) errand = null;
    else if (!el('spells').hidden) el('spells').hidden = true;
    else if (!el('bestiary').hidden) el('bestiary').hidden = true;
    else if (!el('feats').hidden) el('feats').hidden = true;
    else if (!el('board').hidden) el('board').hidden = true;
    else if (closeNews()) return;
    else if (keep.close() || admin?.close() || trades?.close() || questbook?.close()) return;
    else if (combat?.closeLoot()) return;
    else if (maps?.closeBig() || panels?.closeAll()) return;
    else if (!el('talk').hidden) dialogue?.close();
    else if (myId) el('settings').hidden = false;
    return;
  }
  keys.add(key);
  if (key === 'e') useNearest(false);
}
/**
 * E picks up or lights the nearest thing a quest is waiting for; people are talked to by clicking them. A
 * controller has no pointer, so its button takes whoever or whatever is nearest, people included.
 */
function useNearest(folkToo: boolean): void {
  if (!village) return;
  // A spirit goes through a door it stands at; anywhere else the same key is "rise again".
  if (combat?.spirit) {
    const way = DOORS.find((one) => one.zone === zone && byHand(one) && Math.hypot(me.x - one.x, me.z - one.z) < one.r + 1.5);
    return way ? goThrough(way) : rise();
  }
  // With a controller the same button searches a fallen creature at the player's feet, and takes all it carries.
  if (folkToo && combat?.searchNearest(true)) return;
  const next = village.targets
    .filter((t) => (folkToo && t.npc) || (!t.npc && t.live))
    .map((t) => ({ t, d: Math.hypot(me.x - t.x, me.z - t.z) }))
    .sort((a, b) => a.d - b.d)[0];
  // A door the player stands at comes before anything further off.
  const door = DOORS.find((one) => one.zone === zone && byHand(one) && Math.hypot(me.x - one.x, me.z - one.z) < one.r + 1.5);
  // A seat right beside the player comes before a thing that is out of reach.
  const seat = sitting ? undefined : seatAt(me.x, me.z);
  const near = !!next && next.d <= Math.max(next.t.range, 3.2);
  // The workplace of a trade the character holds, within reach of the hands, comes before a thing that is far off.
  const bench = near ? null : (trades?.atHand() ?? null);
  if (door) goThrough(door);
  else if (seat && !near) sitOn(seat);
  else if (bench) trades?.workAt(bench);
  else if (next) reach(next.t);
  else audio.fail();
}
window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
window.addEventListener('blur', () => keys.clear());

/**
 * The homestone, which everyone carries from the start: from anywhere back home. That is the inn the character has
 * made its home, and until then the stone ring of the Dawnglade. Not in the middle of a fight, and not again for a
 * while.
 */
const HOME_REST = 5 * 60_000;
let homeUsed = 0;
const HOME_CAST = 3;
let homeLeft = 0;
/** Where the cast that is running leads: into the inn, or to the stone ring. */
/** The inn the homestone leads to, as its land, if an innkeeper has made one the character's home. */
let homeInn: ZoneId | null = null;
/** The way a character faces that enters the game for the very first time, until its figure stands. */
let firstFacing: number | null = null;
/**
 * Where a people sets out: where a new character of it first stands and which way it looks, and the place its
 * homestone leads to and it wakes at until an inn is home. Elves have the stone ring of the Dawnglade, humans the
 * well of Wheelbrook in the Sheaflands, dwarves the square of Coldkettle in the Whitestair.
 */
const hearthOf = (folk: number): { start: [number, number]; ry: number; home: [number, number]; land: ZoneId } =>
  folk === 2
    ? { start: [zoneDisc('frost').x + FROST_START.x, FROST_START.z], ry: FROST_START.ry, home: wakeSpot('frost'), land: 'frost' }
    : folk > 0
      ? { start: [zoneDisc('fields').x + FIELD_START.x, FIELD_START.z], ry: FIELD_START.ry, home: wakeSpot('fields'), land: 'fields' }
      : { start: [0, 9], ry: Math.PI, home: [0, 9], land: 'glade' };
/**
 * Where a beaten player wakes. A dungeon has its own way back in: its entrance. The glade's small quest cave has
 * none: from there, as from the glade itself, the homestone decides. That is the inn made home, or the stone ring
 * for whoever has no inn yet.
 */
function wakeAt(who: string): { at?: [number, number]; ry?: number; line: string; spirit?: boolean } {
  // Where a graveyard can be reached, nobody simply wakes: the body stays where it fell, and the player rises
  // there as a spirit and walks back to it (src/spirit.ts).
  const yard = nearestGraves(zone);
  if (yard) {
    layDown(who, me.x, me.z, me.ry);
    const line = 'You are a spirit now. Walk back to your body.';
    if (yard.zone === zone) return { at: yard.at, ry: yard.ry, line, spirit: true };
    // The graveyard of the land outside: the way there is a step through a door, behind that land's picture.
    travel(yard.at, yard.ry);
    return { line, spirit: true };
  }
  // In the Sheaflands that is the well of Wheelbrook, for everyone who is beaten there.
  if (zone === 'fields') return { at: wakeSpot('fields'), line: 'You wake at the well of Wheelbrook.' };
  if (zone !== 'glade' && zone !== 'cave') return { at: wakeSpot(zone), line: 'You wake where you came in.' };
  if (zone === 'cave' && localStorage.getItem(`glimmerholt.home.${who}`) === 'inn') return { at: INN.inRoom('taproom', 0, 5), line: 'You wake at your inn.' };
  return { at: [0, 9], line: 'You wake at the stone ring.' };
}

/**
 * The body a spirit has left behind: where it lies, and what stands for it in the world, a lying figure in what
 * the character wore and a pale light over it. Its place is kept on the device (`glimmerholt.spirit.<name>`), so
 * leaving the game or loading the page again brings nobody back to life.
 */
let remains: { key: string; x: number; z: number; figure: ReturnType<typeof ranger>; light: THREE.Mesh } | null = null;
const remainsKey = (who: string): string => `glimmerholt.spirit.${who}`;
function layDown(who: string, x: number, z: number, ry: number): void {
  buryRemains();
  const figure = ranger(editor.look, false, 0);
  clothe(figure, attireOf(shownOf(wornNow())));
  const y = standing(x, z).y;
  // As the player's own figure lies once it has fallen: tipped back along the way it faced.
  figure.group.rotation.order = 'YXZ';
  figure.group.rotation.set(-1.45, ry, 0);
  figure.group.position.set(x, y, z);
  figure.update(0.4, false);
  const light = bodyLight();
  light.position.set(x, y, z);
  scene.add(figure.group, light);
  remains = { key: remainsKey(who), x, z, figure, light };
  localStorage.setItem(remains.key, JSON.stringify({ x, z, ry }));
}
/** Takes the body out of the world: its spirit is back in it. */
function buryRemains(): void {
  if (!remains) return;
  scene.remove(remains.figure.group, remains.light);
  scrap(remains.figure.group);
  scrap(remains.light);
  localStorage.removeItem(remains.key);
  remains = null;
}
/** A spirit that stands by its body lives again, where it stands. */
function rise(): void {
  if (!combat?.spirit || travelling) return;
  if (remains && (zoneAt(remains.x) !== zone || Math.hypot(me.x - remains.x, me.z - remains.z) > RISE_REACH)) {
    audio.fail();
    return showToast('You are too far from your body.');
  }
  buryRemains();
  combat.rise(RISE_HEALTH);
  feats?.count('rose');
  showMending([myId]);
  showToast('You live again.');
}
/** What a spirit is shown and hears: the grey world, the whispering, and the sign that says how far the body is. */
let spiritSaid = '';
function showSpirit(): void {
  const on = combat?.spirit ?? false;
  audio.spirit(on);
  if (document.body.classList.contains('as-spirit') !== on) {
    document.body.classList.toggle('as-spirit', on);
    el('spirit').hidden = !on;
    spiritSaid = '';
  }
  if (!on) return;
  const here = !remains || zoneAt(remains.x) === zone;
  const away = remains && here ? Math.round(Math.hypot(me.x - remains.x, me.z - remains.z)) : 0;
  const near = here && away <= RISE_REACH;
  const line = !remains || near ? 'Your body lies here.' : here ? `Your body lies ${away} m from here.` : `Your body lies elsewhere: ${LANDS[zoneAt(remains.x)].name}`;
  if (line === spiritSaid) return;
  spiritSaid = line;
  el('spirit-line').textContent = tr(line);
  el<HTMLButtonElement>('spirit-rise').disabled = !near;
}

function goHome(who: string): void {
  if (!myId || homeLeft > 0 || combat?.fallen || opening || combat?.casting) return;
  if (combat?.spirit) return showToast('A spirit can do nothing but walk.');
  if (me.moving || air.y > 0 || air.v !== 0) return showToast('Stand still to cast');
  if (combat?.fighting) return showToast('Not in the middle of a fight.');
  const wait = Math.ceil((homeUsed + HOME_REST - Date.now()) / 60_000);
  if (wait > 0) return showToast(`Your homestone is resting: ${wait} more minutes.`);
  panels?.closeAll();
  const kept = localStorage.getItem(`glimmerholt.home.${who}`) as ZoneId | null;
  homeInn = kept && INNS[kept] ? kept : null;
  homeLeft = HOME_CAST;
  el('cast-name').textContent = tr('Homestone');
  el<HTMLProgressElement>('cast-bar').value = 0;
  el('cast').hidden = false;
}

function cancelHome(): void {
  if (homeLeft <= 0) return;
  homeLeft = 0;
  // A new spell may have taken over the shared progress bar this frame.
  if (!combat?.casting) el('cast').hidden = true;
  showToast('Interrupted');
}

function keepHome(dt: number): void {
  if (homeLeft <= 0) return;
  if (me.moving || air.y > 0 || air.v !== 0 || combat?.casting || combat?.fighting || combat?.fallen) return cancelHome();
  homeLeft = Math.max(0, homeLeft - dt);
  el<HTMLProgressElement>('cast-bar').value = 1 - homeLeft / HOME_CAST;
  if (homeLeft > 0) return;
  el('cast').hidden = true;
  homeUsed = Date.now();
  feats?.count('homeward');
  // Home is the inn an innkeeper has made it, and until then the place where the character's people set out:
  // the stone ring for an elf, the well of Wheelbrook for a human.
  travel(INNS[homeInn ?? 'glade']?.inRoom('taproom', 0, 5) ?? hearthOf(editor.look.folk).home, Math.PI);
}

/** A jump, from the space bar, the touch button or the workshop: only from the ground, and not while beaten. */
function jump(): void {
  if (!myId || air.y !== 0 || combat?.fallen) return;
  // Whoever sits, gets up first.
  if (sitting) return standUp();
  // There is nothing to push off from where the water carries.
  if (standing(me.x, me.z, figures.get(myId)?.wet).afloat > 0.5) return;
  air.v = 6.4;
  feats?.count('jumped');
  audio.jump(editor.look.body === 1);
}
const aimWay = new THREE.Vector3();
let aimHeld = false;
const stick = buildTouch({ jump, target: () => void combat?.key('tab'), use: () => useNearest(false) });
// A controller: its buttons press the game's keys, its sticks walk and look.
/**
 * The controller's pointer. The d-pad moves a mark over the picture as a mouse moves its pointer: what it is on is
 * named beside it, the creature nearest to it becomes the target and stays the target, and Y does there what a click
 * would do, on the world and on the buttons of the bars alike (their cards show as under a mouse). The mark starts
 * in the middle of the view, quickens the longer the d-pad is held, and goes away a few seconds after it was last
 * moved, or when a window opens, where the d-pad moves the choice instead.
 */
const padMark = el('pad-cursor');
const PAD_MARK_STAYS = 6;
let padAt: { x: number; y: number } | null = null;
/** For how long the d-pad has been held, and for how long the mark has rested. */
let padHeld = 0;
let padRested = 0;
/** The button of a bar that the mark is on, and when the world under the mark was last looked at. */
let padOn: HTMLElement | null = null;
let padLooked = 0;
function leavePadOn(): void {
  padOn?.classList.remove('pad-over');
  padOn?.dispatchEvent(new PointerEvent('pointerleave'));
  padOn = null;
}
function hidePadMark(): void {
  if (!padAt) return;
  padAt = null;
  padMark.hidden = true;
  leavePadOn();
  showOver(padMark, null);
}
/** Sets the ray through the mark. */
const padRay = (at: { x: number; y: number }): void => ray.setFromCamera(new THREE.Vector2((at.x / window.innerWidth) * 2 - 1, -(at.y / window.innerHeight) * 2 + 1), camera);
function padCursor(dx: number, dy: number, dt: number): void {
  if (!myId || prologue || windowOpen()) return hidePadMark();
  if (dx || dy) {
    padAt ??= { x: window.innerWidth / 2, y: window.innerHeight * 0.42 };
    padHeld += dt;
    padRested = 0;
    // Slow at first, for small corrections, and across the screen in about a second when held.
    const speed = Math.min(window.innerWidth, window.innerHeight) * (0.28 + Math.min(padHeld / 0.45, 1) * 1.0);
    const far = Math.hypot(dx, dy);
    padAt.x = Math.min(Math.max(padAt.x + (dx / far) * speed * dt, 6), window.innerWidth - 6);
    padAt.y = Math.min(Math.max(padAt.y + (dy / far) * speed * dt, 6), window.innerHeight - 6);
    // What the pointer chooses stays chosen, as a target chosen with LT does, until the player looks elsewhere.
    aimHeld = true;
  } else {
    padHeld = 0;
    padRested += dt;
    if (padAt && padRested > PAD_MARK_STAYS) hidePadMark();
  }
  if (!padAt) return;
  padMark.hidden = false;
  padMark.style.left = `${padAt.x}px`;
  padMark.style.top = `${padAt.y}px`;
  // What lies under the mark is looked at while it moves, and a few times a second while it rests.
  if (!(dx || dy) && performance.now() - padLooked < 150) return;
  padLooked = performance.now();
  const under = document.elementFromPoint(padAt.x, padAt.y);
  const button = under && under !== canvas ? under.closest<HTMLElement>('button, select, input, a') : null;
  if (button !== padOn) {
    leavePadOn();
    padOn = button;
    button?.classList.add('pad-over');
    button?.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
  }
  if (under !== canvas) return showOver(padMark, null);
  padRay(padAt);
  showOver(padMark, pointsAt(ray), padAt);
  combat?.aim(ray.ray.origin, ray.ray.direction);
}
/** Y while the mark is shown: what a click would do where it stands. False when the mark is away or on nothing. */
function padAct(): boolean {
  if (!padAt) return false;
  padRested = 0;
  if (padOn) {
    padOn.click();
    return true;
  }
  if (document.elementFromPoint(padAt.x, padAt.y) !== canvas) return false;
  padRay(padAt);
  return actOn(true);
}
const pad = buildPad({
  key: (key) => {
    // A target chosen by hand stays until the player looks elsewhere.
    if (key === 'tab') aimHeld = true;
    pressKey(key);
    // A key held on the keyboard is let go by its key-up; a button's press is over at once.
    keys.delete(key);
  },
  look: (yaw, pitch) => {
    aimHeld = false;
    turnView(yaw, pitch);
  },
  interact: () => {
    if (!padAct()) useNearest(true);
  },
  // A stick takes longer to come back to rest than a key to come up: its two pushes may lie a little further apart.
  flick: (way) => (way === 'forward' ? tapForward(450) : void (autoWalk = false)),
  cursor: padCursor,
  toast: showToast,
  wake: () => audio.start(),
  cancel: () => homeLeft > 0 ? cancelHome() : void combat?.key('escape'),
});
if (import.meta.env.DEV) Object.assign(window, { glowmerePad: pad });

/**
 * Starts the opening of the character's people, if it has one and the character stands in the land it shows.
 * The storyteller's camera has the picture until it ends or is skipped; nothing is steered meanwhile.
 */
function beginOpening(): boolean {
  const story = OPENINGS[editor.look.folk];
  if (!story || prologue || zone !== story.zone || !myId) return false;
  dialogue?.close();
  el('settings').hidden = true;
  prologue = playOpening(story, focus, {
    floor: (x, z) => Math.max(groundHeight(x, z), waterLevel(x, z)),
    speak: (file) => audio.narrate(file),
    hush: () => audio.silence(),
    over: () => {
      prologue = null;
    },
  });
  return true;
}

/**
 * A druid's leap to a companion (src/druid.ts): a quick flight along the straight way to them, as far as a walker
 * could go on it, ending a step short of them and clear of whatever stands there.
 */
let dash: { x: number; z: number; left: number } | null = null;
function leapTo(to: { x: number; z: number }): void {
  const gap = Math.hypot(to.x - me.x, to.z - me.z);
  if (gap < 2.4) return;
  const [ux, uz] = [(to.x - me.x) / gap, (to.z - me.z) / gap];
  let reach = 0;
  for (let far = 0.5; far <= gap - 1.2; far += 0.5) {
    const [x, z] = [me.x + ux * far, me.z + uz * far];
    if (!landWalkable(zone, x, z, -0.5, false, Infinity)) break;
    if (!OBSTACLES.some((o) => Math.hypot(x - o.x, z - o.z) < o.r)) reach = far;
  }
  if (reach < 1) return;
  dash = { x: me.x + ux * reach, z: me.z + uz * reach, left: 0.3 };
  me.ry = Math.atan2(ux, uz);
  if (air.y === 0) air.v = 4.6;
}

function steer(dt: number): void {
  // Beaten and lying down: no walking until the player wakes. Nor on the way through a door, nor while the opening plays.
  if (combat?.fallen || travelling || prologue) {
    autoWalk = false;
    me.moving = false;
    return;
  }
  // A druid's leap carries them along its way; nothing steers meanwhile.
  if (dash) {
    const share = Math.min(dt / dash.left, 1);
    me.x += (dash.x - me.x) * share;
    me.z += (dash.z - me.z) * share;
    me.moving = true;
    if ((dash.left -= dt) <= 0) dash = null;
    return;
  }
  // The keys and the thumb stick together; the stick also says how fast.
  const ahead = (autoWalk ? 1 : Number(keys.has('w') || keys.has('arrowup')) - Number(keys.has('s') || keys.has('arrowdown'))) - stick.y - pad.y;
  const side = Number(keys.has('d') || keys.has('arrowright')) - Number(keys.has('a') || keys.has('arrowleft')) + stick.x + pad.x;
  let dx = -Math.sin(view.yaw) * ahead + Math.cos(view.yaw) * side;
  let dz = -Math.cos(view.yaw) * ahead - Math.sin(view.yaw) * side;
  let length = Math.hypot(dx, dz);
  // An errand (a click on something far off) walks by itself until the player takes a step of their own.
  if (errand) {
    if (length > 0 || errand.zone !== zone || combat?.casting || combat?.channel || opening || homeLeft > 0) errand = null;
    else {
      const [ex, ez] = [errand.x - me.x, errand.z - me.z];
      const gap = Math.hypot(ex, ez);
      if (gap <= errand.within) {
        const { then } = errand;
        errand = null;
        me.moving = false;
        return then();
      }
      [dx, dz, length] = [ex / gap, ez / gap, 1];
    }
  }
  // On the way to a seat or on it, nobody steers; the first step taken ends it.
  if (sitting && length === 0) return settle(dt);
  standUp();
  me.moving = length > 0;
  // Nobody stands in solid rock. Whoever is found there under ground, however they got there, is set back on the
  // nearest floor before anything else. Not someone who has just gone through a door: they already stand in the
  // next land while `zone` still names the one they left, and would be fetched back into it.
  const rock = zoneAt(me.x) === zone ? LANDS[zone].warren : undefined;
  if (rock && !rock.walkable(me.x, me.z, -0.3)) {
    // The way in, if no floor is found any nearer.
    let floor = rock.entry;
    search: for (let out = 0.4; out < 80; out += 0.4) {
      for (let turn = 0; turn < 6.28; turn += Math.min(0.3, 2 / out)) {
        const [x, z] = [me.x + Math.sin(turn) * out, me.z + Math.cos(turn) * out];
        if (rock.walkable(x, z, -0.7)) {
          floor = [x, z];
          break search;
        }
      }
    }
    [me.x, me.z] = floor;
  }
  if (!me.moving) return;
  // In water the going gets slower the deeper it is: swimming is a little more than half as fast as walking.
  const wet = figures.get(myId)?.wet ?? false;
  const deep = wet ? THREE.MathUtils.clamp((waterLevel(me.x, me.z) - groundHeight(me.x, me.z, true)) / SWIM_DEEP, 0, 1) : 0;
  // Unseen, the player goes at a sneak: a little more than half as fast.
  // A wolf is a little quicker than a walker, and so is whoever runs with a druid's pack.
  const step = MOVE_SPEED * (combat?.hidden ? 0.55 : 1) * (combat?.pace ?? 1) * (1 - 0.45 * deep) * dt * Math.min(length, 1);
  const from = { x: me.x, z: me.z };
  [me.x, me.z] = clampToWorld(me.x + (dx / length) * step, me.z + (dz / length) * step);
  // Amberford is open to the river: out there the current holds a swimmer back, more and more, until no stroke leads further.
  if (wet && zone === 'town') {
    const town = zoneDisc('town').x;
    const stroke = stemmed(from.x - town, from.z, me.x - town, me.z);
    [me.x, me.z] = [stroke.x + town, stroke.z];
    if (stroke.held && !currentTold) showToast('The current is too strong here.');
    currentTold = stroke.held;
  }
  // Round Pirate Cove's island lies open sea: the further out, the less headway, until no stroke leads further.
  if (wet && zone === 'isle') {
    const isle = zoneDisc('isle').x;
    const hold = isleCurrent(me.x - isle, me.z);
    if (hold < 1 && Math.hypot(me.x - isle, me.z) > Math.hypot(from.x - isle, from.z)) {
      [me.x, me.z] = [from.x + (me.x - from.x) * hold, from.z + (me.z - from.z) * hold];
      if (hold < 0.08 && !currentTold) showToast('The current is too strong here.');
      currentTold = hold < 0.08;
    }
  }
  // Inside the cave only chambers and tunnels can be walked. Against rock the walker slides along it, or stops.
  // A low wall is no rock: in the middle of a jump the feet are over its top, and the walker passes.
  const stood = standing(from.x, from.z, wet).y;
  const feet = wet ? -Infinity : stood + air.y;
  if (!landWalkable(zone, me.x, me.z, -0.5, wet, feet)) {
    if (landWalkable(zone, me.x, from.z, -0.5, wet, feet)) me.z = from.z;
    else if (landWalkable(zone, from.x, me.z, -0.5, wet, feet)) me.x = from.x;
    else Object.assign(me, from);
  }
  for (const o of OBSTACLES) {
    const gap = Math.hypot(me.x - o.x, me.z - o.z);
    if (gap < o.r && gap > 0) {
      me.x = o.x + ((me.x - o.x) / gap) * o.r;
      me.z = o.z + ((me.z - o.z) / gap) * o.r;
    }
  }
  // A fence is a line nobody steps over, however long the step: the walker stays on the side they came from, a
  // little off the rails, and slides along them. Past its ends the way is free.
  for (const fence of FENCES) {
    const [dx, dz] = [fence.bx - fence.ax, fence.bz - fence.az];
    const long = Math.hypot(dx, dz);
    const off = (x: number, z: number): number => ((fence.az - z) * dx + (x - fence.ax) * dz) / long;
    const along = (x: number, z: number): number => ((x - fence.ax) * dx + (z - fence.az) * dz) / long;
    const [was, now] = [off(from.x, from.z), off(me.x, me.z)];
    const over = was * now < 0;
    // Where the step meets the fence's line, or failing that where it ends.
    const meets = over ? along(from.x, from.z) + (along(me.x, me.z) - along(from.x, from.z)) * (was / (was - now)) : along(me.x, me.z);
    if (meets < 0 || meets > long || (!over && Math.abs(now) >= FENCE_OFF)) continue;
    const back = (was < 0 ? -1 : 1) * FENCE_OFF - now;
    me.x += (dz / long) * back;
    me.z -= (dx / long) * back;
  }
  // Being pushed aside by something that stands in the way must not carry a walker through a wall of rock.
  if (!landWalkable(zone, me.x, me.z, -0.5, wet, feet)) Object.assign(me, from);
  // Nobody walks up a wall of earth: where the ground rises steeper than a walker can climb, the step is not
  // taken, or only the part of it that runs along the slope. That, and no unseen wall, is what closes a land at its rim.
  if (!wet) {
    const climb = (x: number, z: number): number => (footing(x, z) - footing(from.x, from.z)) / Math.max(Math.hypot(x - from.x, z - from.z), 0.01);
    if (climb(me.x, me.z) > TOO_STEEP) {
      if (me.x !== from.x && climb(me.x, from.z) <= TOO_STEEP) me.z = from.z;
      else if (me.z !== from.z && climb(from.x, me.z) <= TOO_STEEP) me.x = from.x;
      else Object.assign(me, from);
    }
  }
  // Where the floor ends under the walker, off a bridge or the terrace, they do not drop at once: they fall.
  const drop = stood - standing(me.x, me.z, wet).y;
  if (drop > 0.45) air.y += drop;
  me.ry = Math.atan2(dx, dz);
  // An errand that makes no headway for a moment is over: done from here if the thing is within reach, else given up.
  if (errand) {
    errand.held = Math.hypot(me.x - from.x, me.z - from.z) < step * 0.3 ? errand.held + dt : 0;
    if (errand.held > 0.5) {
      const { then, reach: far, x, z } = errand;
      errand = null;
      if (Math.hypot(x - me.x, z - me.z) <= far) then();
      else showToast('Something is in the way.');
    }
  }

  // Nothing happens by walking up to it: things are worked on and people are spoken to by a click.
  // Walking away from a talk ends it, and walking away from a merchant closes their wares (a playtester,
  // 2026-12-30: "if you start trading with an npc then walk away, the trade dialogue should close").
  const partner = village?.targets.find((t) => t.npc && t.npc === dialogue?.withNpc);
  if (partner && Math.hypot(me.x - partner.x, me.z - partner.z) > 6) {
    dialogue?.close();
    panels?.closeShop();
  }
  const merchant = trading ? village?.whereIs(trading) : null;
  if (trading && (!merchant || Math.hypot(me.x - merchant.x, me.z - merchant.z) > 6)) {
    panels?.closeShop();
    trading = null;
  }
}

const turnTowards = (from: number, to: number, amount: number): number => {
  const delta = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + delta * amount;
};

const timer = new THREE.Timer();
let sinceSend = 0;
const focus = new THREE.Vector3(0, 1.6, 0);
/** How far the player's figure is down on a seat, from 0 to 1, as the camera follows it. */
let sunk = 0;

/**
 * Every lamp costs every lit pixel a little, however far away it stands. So only the nearest few shine at a
 * time: as many as the chosen quality has (`lamps` in src/graphics.ts). Their number stays the same until that
 * choice changes, which spares the renderer rebuilding its shaders. A lamp grows dim as it
 * comes close to being left out, so it is already dark when another takes its place: nothing pops on or off.
 */
/** Over how many metres before the cut a lamp dims. */
const LAMP_DUSK = 9;
let lamps: THREE.PointLight[] = [];
let lampsFound = 0;
let lampsSorted = 0;
const lampAt = new THREE.Vector3();
/** A lamp's own strength, the share of it that shines now and the share it is heading for. */
const glow = new WeakMap<THREE.PointLight, { full: number; set: number; now: number; goal: number }>();
const ORIGIN = { x: 0, z: 0 };
function lightNearest(x: number, z: number, time: number, dt: number): void {
  if (time - lampsFound > 5 || !lamps.length) {
    lampsFound = time;
    lamps = [];
    scene.traverse((part) => {
      if (part instanceof THREE.PointLight) lamps.push(part);
    });
  }
  const state = (lamp: THREE.PointLight): { full: number; set: number; now: number; goal: number } => {
    let one = glow.get(lamp);
    if (!one) glow.set(lamp, (one = { full: lamp.intensity, set: lamp.intensity, now: 0, goal: 0 }));
    // Somebody else set the lamp's strength (a lamp relit, a land entered): that is its own strength from now on.
    if (lamp.intensity !== one.set) one.full = lamp.intensity;
    return one;
  };
  if (time - lampsSorted >= 0.15) {
    lampsSorted = time;
    const far = (lamp: THREE.PointLight): number => Math.sqrt(lamp.getWorldPosition(lampAt).distanceToSquared({ x, y: lampAt.y, z }));
    const ranked = lamps.map((lamp) => ({ lamp, gap: far(lamp) })).sort((a, b) => a.gap - b.gap);
    const cut = ranked[level().lamps]?.gap ?? Infinity;
    ranked.forEach(({ lamp, gap }, place) => {
      lamp.visible = place < level().lamps;
      state(lamp).goal = lamp.visible ? Math.min(Math.max((cut - gap) / LAMP_DUSK, 0), 1) : 0;
    });
  }
  for (const lamp of lamps) {
    const one = state(lamp);
    one.now = lamp.visible ? one.now + (one.goal - one.now) * Math.min(dt * 5, 1) : 0;
    lamp.intensity = one.set = one.full * one.now;
  }
}

/** For the settings, where the pictures drawn in a second are shown while they are open: how many since when. */
let framesDrawn = 0;
let framesSince = 0;
const framesSay = el<HTMLOutputElement>('graphics-fps');
renderer.setAnimationLoop(() => {
  timer.update();
  const dt = Math.min(timer.getDelta(), 0.1);
  const time = timer.getElapsed();
  framesDrawn++;
  if (time - framesSince >= 0.5) {
    if (!el('settings').hidden) framesSay.textContent = String(Math.round(framesDrawn / (time - framesSince)));
    framesDrawn = 0;
    framesSince = time;
  }
  // The lamps nearest the walker burn; while the opening plays, the ones nearest the storyteller's camera.
  // The lamps nearest to whoever is looked at burn: the player, the opening's camera, or the creator's figure.
  const lit = prologue ? camera.position : myId ? me : !gate.hidden ? editor.spot() : ORIGIN;
  lightNearest(lit.x, lit.z, time, dt);
  pad.update(dt);
  lendPointer();
  // With a controller the creature in the middle of the view is the target, since there is nothing to click with.
  // In look mode that is not so: there a click on the middle of the view chooses, or Tab. A creature that merely
  // walks into view is not chosen for the player (Antonia, 2026-12-29).
  if (pad.on && combat && myId && !aimHeld && !padAt) combat.aim(camera.position, camera.getWorldDirection(aimWay));
  // What stands between the camera and whoever is looked at fades: the player, or the figure in the creator.
  world.update(camera.position, !gate.hidden ? editor.spot() : focus);
  // The fountain of Amberford is heard on its square, louder the nearer one stands.
  // A fire is heard from sixteen metres off, and loudest from two.
  audio.hearth(Math.max(0, ...fires(zone).map(([x, z]) => 1 - (Math.hypot(me.x - x, me.z - z) - 2) / 14)));
  // The jungle is heard for as long as the player is in the Howling Wilds.
  audio.jungle(zone === 'wilds' && !!myId);
  audio.water(zone === 'town' ? 1 - (Math.hypot(me.x - zoneDisc('town').x - FOUNTAIN.x, me.z - FOUNTAIN.z) - 6) / 30 : 0);
  drawParty();
  // Whoever was spoken to keeps their eyes on the player, through the talk, their shop and after, for as long as the
  // player stays near them; they turn back to their work when the player walks off.
  attending = dialogue?.withNpc ?? attending;
  const attended = attending ? village?.whereIs(attending) : undefined;
  if (attending && (!attended || Math.hypot(me.x - attended.x, me.z - attended.z) > 7)) attending = null;
  village?.update(time, dt, me, dialogue?.withNpc ?? null, attending);
  if ((dialogue?.withNpc ?? null) !== chosenNpc) {
    chosenNpc = dialogue?.withNpc ?? null;
    drawTarget();
  }
  // The creator's figure stands on its stage while the creator is open, and on the title screens, where it idles.
  const fronting = !front.hidden;
  // On the menu the chosen character stands there instead (src/choosing.ts), with the camera on it.
  const choosingNow = cast.frame(camera, dt, fronting && front.dataset.screen === 'menu');
  // The creator's first step shows the peoples as pictures; behind them the camera rests on the ring (src/peoples.ts).
  const peopling = peoples.frame(camera, !el('peoples').hidden);
  editor.show(!gate.hidden || (fronting && !choosingNow));
  // The world shows the land of whoever stands in the creator; on the title screens that is the glade, and in the
  // game the land the player is in.
  const staged: ZoneId = !gate.hidden ? editor.land() : fronting ? 'glade' : zone;
  if (staged !== landShown) {
    landShown = staged;
    world.enter(staged);
  }
  if (!gate.hidden) { editor.frame(camera,dt); paint(); return; }
  if (choosingNow || peopling) { paint(); return; }
  if (fronting) editor.idle(dt);

  if (myId) {
    steer(dt);
    doors();
    if (air.v !== 0 || air.y > 0) {
      air.v -= 17 * dt;
      air.y = Math.max(air.y + air.v * dt, 0);
      if (air.y === 0) air.v = 0;
    }
    combat?.update(dt, time);
    keepOpening(dt);
    keepHome(dt);
    keepSitting(dt);
    showSpirit();
    audio.setFighting((combat?.fighting || combat?.bossFight) ?? false, combat?.bossFight ?? false);
    panels?.tick(dt);
    trades?.tick();
    trade?.tick();
    if (panels?.sheetOpen) preview?.frame(dt);
    maps?.update();
    sinceSend += dt;
    if (sinceSend >= 1 / SNAPSHOT_HZ) {
      sinceSend = 0;
      net?.send({ t: 'move', x: me.x, z: me.z, ry: me.ry, moving: me.moving, y: air.y, hp: combat ? combat.vitals.health / combat.vitals.most : 1, level: log?.level ?? 1, gear: gearCode });
    }
  } else {
    view.yaw += dt * 0.06;
  }

  const ease = 1 - Math.exp(-dt * 10);
  for (const [id, figure] of figures) {
    const body = figure.elf.group;
    const goal = id === myId ? me : figure.target;
    if (id === myId) {
      body.position.x = me.x;
      body.position.z = me.z;
    } else {
      body.position.x += (goal.x - body.position.x) * ease;
      body.position.z += (goal.z - body.position.z) * ease;
    }
    // Other players' jumps arrive in steps; easing towards them makes the arc smooth again.
    const lifted = figure.lift;
    figure.lift = id === myId ? air.y : figure.lift + ((figure.target.y ?? 0) - figure.lift) * Math.min(dt * 18, 1);
    figure.elf.leap(figure.lift, (figure.lift - lifted) / Math.max(dt, 0.001));
    figure.elf.veil(combat?.unseenIs(id) ?? false);
    // A spirit is pale and half see-through: the player's own while they walk as one, another's for as long as they have no health.
    ghostly(body, id === myId ? (combat?.spirit ?? false) : figure.target.hp <= 0, dt);
    // In water a figure wades on the bed, and swims where it is out of its depth.
    // Nobody is in the water while still in the air over it.
    figure.wet = !figure.wet && figure.lift > 0.3 ? false : wetAt(figure.wet ?? false, body.position.x, body.position.z);
    const stand = standing(body.position.x, body.position.z, figure.wet);
    figure.elf.swim(stand.afloat);
    // Whoever walks on has got up, whatever was last heard of them.
    if (id !== myId && goal.moving) figure.seat = undefined;
    figure.elf.sit(id === myId ? (sitting?.down ? sitting : null) : (figure.seat ?? null));
    body.position.y = stand.y + figure.lift;
    body.rotation.y = turnTowards(body.rotation.y, goal.ry, Math.min(dt * 12, 1));
    // In a fight a figure stands ready: the player's own for as long as something is after it, another's for as
    // long as their game says so.
    const ready = id === myId ? (combat?.fighting ?? false) && !combat?.fallen : (figure.guardUntil ?? 0) > performance.now();
    figure.elf.guard(ready);
    if (id === myId && (ready ? performance.now() > guardTold + 2500 : guardTold > 0)) {
      net?.send({ t: 'act', kind: ready ? 'guard' : 'unguard' });
      guardTold = ready ? performance.now() : 0;
    }
    // A druid's shape acts in place of the figure, which is put away meanwhile and rests. Another player's shape
    // goes when their game stops naming it.
    if (id !== myId && figure.shape && performance.now() > (figure.shapeUntil ?? 0)) reshape(figure, 'natural');
    if (figure.shape) figure.shape.made.update(dt, goal.moving, MOVE_SPEED * (id === myId ? (combat?.pace ?? 1) : 1));
    else figure.elf.update(id === myId && slowPoses ? dt * 0.25 : dt, goal.moving);
    // A new level, the player's own or another's: sparks fly from the figure and it glows for a moment.
    const level = id === myId ? (log?.level ?? 1) : figure.target.level;
    if (figure.level !== undefined && level > figure.level && !figure.flare) {
      figure.flare = flare();
      body.add(figure.flare.group);
    }
    figure.level = level;
    if (figure.flare && !figure.flare.update(dt)) {
      body.remove(figure.flare.group);
      figure.flare = undefined;
    }
    if (figure.mend && !figure.mend.update(dt)) {
      body.remove(figure.mend.group);
      figure.mend = undefined;
    }
    if (figure.boon && !figure.boon.update(dt)) {
      body.remove(figure.boon.sign);
      figure.boon = undefined;
    }
    // The player's own figure shows what it is doing: drawing up a spell or a bowshot, or lying beaten.
    if (id === myId) {
      const low = opening && liesLow(opening.target);
      const channel = combat?.channel ?? (homeLeft > 0 ? 'self' : low ? 'stoop' : null);
      // The others are told when the pose changes, so they see the spell or the bowshot being drawn up.
      const drawing = combat?.channelSkill;
      audio.kindle(drawing === 'flare');
      if (channel !== figure.channel) net?.send({ t: 'act', kind: channel ?? 'rest', skill: drawing });
      figure.channel = channel;
      figure.elf.channel(channel, SKILLS.find((one) => one.id === drawing)?.colour);
      figure.elf.hands(channel && channel !== 'bow' && channel !== 'stoop' ? 'cast' : 'rest');
      // Beaten, the figure sinks back slowly. Waking, it simply stands again.
      body.rotation.x = combat?.fallen ? body.rotation.x + (-1.45 - body.rotation.x) * Math.min(dt * 2.2, 1) : 0;
      // A druid's shape: what needs hands, a seat or a word is done in their own, and nobody swims as a bear. The
      // others are told the shape when it changes, and again every two seconds for as long as it is not the druid's own.
      const form = combat?.form ?? 'natural';
      if (form !== 'natural' && (sitting || opening || homeLeft > 0 || dialogue?.withNpc || stand.afloat > 0.5 || combat?.spirit)) combat?.shift('natural');
      if (form !== formTold || (form !== 'natural' && performance.now() > formToldAt + 2000)) {
        net?.send({ t: 'act', kind: 'form', amount: FORMS.indexOf(form) });
        formTold = form;
        formToldAt = performance.now();
      }
    }
  }

  // The rings of light of boons for a whole party run out and go.
  for (let i = rings.length - 1; i >= 0; i--) {
    if (rings[i].update(dt)) continue;
    scene.remove(rings[i].ring);
    rings.splice(i, 1);
  }
  // Seated, the head is lower and the body sits behind the feet: the camera's eye goes with it.
  sunk += ((sitting?.down ? 1 : 0) - sunk) * Math.min(dt * 4, 1);
  if (myId) focus.set(me.x - Math.sin(me.ry) * 0.3 * sunk, standing(me.x, me.z, figures.get(myId)?.wet).y + 1.4 - 0.38 * sunk + air.y * 0.5, me.z - Math.cos(me.ry) * 0.3 * sunk);
  const flat = Math.cos(view.pitch) * view.distance;
  camera.position.set(focus.x + Math.sin(view.yaw) * flat, focus.y + Math.sin(view.pitch) * view.distance, focus.z + Math.cos(view.yaw) * flat);
  // The camera never dips below the hills, nor under water.
  camera.position.y = Math.max(camera.position.y, Math.max(groundHeight(camera.position.x, camera.position.z), waterLevel(camera.position.x, camera.position.z)) + 0.25);
  // Under a roof the camera stays in the room with the walker: below the rock overhead, and never behind a wall.
  // It is drawn in along its line to the walker until it stands in the open.
  const warren = LANDS[zone].warren;
  if (warren) {
    const reach = Math.hypot(camera.position.x - focus.x, camera.position.z - focus.z);
    let free = 0;
    for (let gone = 0.3; gone <= reach && landWalkable(zone, focus.x + ((camera.position.x - focus.x) * gone) / reach, focus.z + ((camera.position.z - focus.z) * gone) / reach, -0.9); gone += 0.3) free = gone;
    // It never comes closer than an arm's length and a bit, or the walker's own back would fill the picture.
    if (reach > 0 && free < reach - 0.3) {
      const arm = Math.min(1.3, reach);
      let along = Math.max(free, arm);
      // Rock stands back from the walkable ground, so in a cave that arm's length may reach past its edge. The walls
      // of a hall are thin and stand on the edge: there the camera stays on this side of them, clear of their
      // timber and windows, and rises instead, to look down on the walker.
      if (INNS[zone] && free < arm) {
        const inside = (gone: number): boolean => landWalkable(zone, focus.x + ((camera.position.x - focus.x) * gone) / reach, focus.z + ((camera.position.z - focus.z) * gone) / reach, -0.45);
        let [near, far] = [0.05, arm];
        if (inside(far)) near = far;
        else for (let halving = 0; halving < 6; halving++) [near, far] = inside((near + far) / 2) ? [(near + far) / 2, far] : [near, (near + far) / 2];
        along = near;
      }
      camera.position.lerpVectors(focus, camera.position, along / reach);
      if (along < arm) camera.position.y = Math.max(camera.position.y, focus.y + (arm - along) * 1.7);
    }
    camera.position.y = Math.min(camera.position.y, LANDS[zone].roof?.(camera.position.x, camera.position.z) ?? (INNS[zone] ? 6.45 : roofOver(warren.edge(camera.position.x, camera.position.z)) - 0.9));
  }
  camera.lookAt(focus);
  if (prologueDue && myId && figures.has(myId) && el('loading').hidden) {
    localStorage.setItem(`glimmerholt.opening.${prologueDue}`, '1');
    prologueDue = null;
    beginOpening();
  }
  // The storyteller's camera takes the picture over from the game's own, and gives it back where that one stands.
  prologue?.frame(dt, camera);

  paint();
});

// Everything is built and the first picture is on its way: the loading screen goes. It stays if the page is
// already on its way back into a running game, and goes when the player stands in their place.
if (!entering) void loading(1);
// The pictures for the loading screen are fetched once the game runs, so that a door shows its picture at once.
window.setTimeout(() => {
  for (const scene of SCENES) new Image().src = sceneFile(scene);
  void document.fonts.load(ribbonFont());
}, 2500);
