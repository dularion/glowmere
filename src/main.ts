import '@fontsource/cormorant-garamond/400.css';
import { lang, setLang, tr, translatePage, type Lang } from './lang.ts';
import '@fontsource/cormorant-garamond/400-italic.css';
import '@fontsource/cormorant-garamond/600.css';
import './style.css';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { choices, MOVE_SPEED, SNAPSHOT_HZ, clampToWorld, cleanLook, cleanName, zoneAt, type Look, type PlayerState, type ZoneId } from '../shared/protocol.ts';
import { GladeAudio } from './audio.ts';
import { ranger, type Channel } from "./ranger.ts";
import { creator } from "./creator.ts";
import { blobShadow, nameplate } from './character.ts';
import { Net } from './net.ts';
import { CALLING_KIT, ITEMS, icon, tintIcon, Bag, type Carried, type Slot } from './bag.ts';
import { CAMPS, LUNGE, SKILLS, buildCombat, levelNews, type Combat, type FightKept } from './combat.ts';
import { buildDialogue, type Dialogue } from './dialogue.ts';
import { buildMaps, type Maps } from './maps.ts';
import { buildPanels, type Panels } from './panels.ts';
import { createPreview, portraitOf, type Preview } from './preview.ts';
import { dropDraft, keepDraft, loadDrafts, loadRoster, remember, story } from './roster.ts';
import { describe } from './tip.ts';
import { NPCS, QUESTS, QuestLog, type NpcId } from './quests.ts';
import { villagerLook } from './villagers.ts';
import { buildVillage, type Target, type Village } from './village.ts';
import { OBSTACLES, buildWorld, groundHeight } from './world.ts';
import { DOORS, INN, LANDS, doorToward, landWalkable, wakeSpot } from './lands.ts';
import { roofOver } from './warren.ts';
import { buildTrades, type TradeId, type Trades } from './trades.ts';
import { buildAdmin, playerList, type Admin } from './admin.ts';
import { buildTouch } from './touch.ts';
import { account, buildKeepDialog, claimName, isKept, keepSaving, mine, pull, signIn, signOut } from './keep.ts';

const el = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

const canvas = el<HTMLCanvasElement>('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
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
window.addEventListener('resize', resize);
resize();

interface Figure {
  elf: ReturnType<typeof ranger>;
  target: PlayerState;
  /** Height above the ground right now, during a jump. */
  lift: number;
  /** The pose the figure holds: drawing up a spell or a bowshot, or none. */
  channel: Channel | null;
  /** What the figure was last dressed in, as the others' games tell it. */
  gear?: string;
}
function footing(x:number,z:number){
  return groundHeight(x,z)+.225*THREE.MathUtils.smoothstep(2.5-Math.hypot(x,z),0,.45);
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
if (import.meta.env.DEV) Object.assign(window, { glowmereMe: me, glowmereRenderer: renderer, glowmereScene: scene, glowmereFigures: figures, glowmereCamera: camera });
/** Whether the player keeps walking forwards on their own, and when W was last tapped. */
let autoWalk = false;
let lastForward = 0;

const audio = new GladeAudio();
const gate = el('gate');
performance.mark('figure');
const editor = creator(scene);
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
  if (quest.gift) lines.push(ITEMS[quest.gift].name);
  if (quest.rewards?.length) lines.push('Choose one:', ...quest.rewards.map((id) => ITEMS[id].name));
  return lines;
}
const BEARINGS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
/**
 * Where a running quest sends the player next: one place, for the area to go to; finding the things there is up
 * to the player. Things that lie close together are marked in their middle. Things spread far apart are taken one
 * after the other, round from the north, and `where` says in which part of the land the next one lies. Camps are
 * taken in the order they are listed.
 */
function nextPlace(quest: (typeof QUESTS)[number]): { x: number; z: number; where?: string } | null {
  if (!quest.goal || !village) return null;
  const ware = quest.goal.ware;
  const camp = CAMPS.find((one) => one.kind === ware);
  if (camp) return { x: camp.x, z: camp.z };
  const every = village.targets.filter((t) => t.ware === ware);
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
function objectives(): { n: number; x: number; z: number; ready: boolean }[] {
  if (!log || !village) return [];
  return log.tracker().flatMap((entry, i): { n: number; x: number; z: number; ready: boolean }[] => {
    const quest = QUESTS.find((q) => q.id === entry.id);
    if (!quest) return [];
    const n = i + 1;
    if (entry.ready || !quest.goal) {
      // Where they stand is known even while their land, and they with it, is not built yet.
      const giver = village?.whereIs(quest.turnIn);
      return giver ? [{ n, x: giver.x, z: giver.z, ready: true }] : [];
    }
    const place = nextPlace(quest);
    return place ? [{ n, x: place.x, z: place.z, ready: false }] : [];
  }).map((goal) => {
    // What lies in another area is shown at the door that leads there.
    if (zoneAt(goal.x) === zone) return goal;
    const door = doorToward(zone, zoneAt(goal.x));
    return door ? { ...goal, x: door.x, z: door.z } : goal;
  });
}

/**
 * The area the player is in. Walking into a door (the cave's mouth outside, the pale arch inside) brings up the
 * loading screen and puts the player into the other area.
 */
let zone: ZoneId = 'glade';
function travel([x, z]: [number, number], ry: number): void {
  autoWalk = false;
  void loading(0.5);
  Object.assign(me, { x, z, ry });
  window.setTimeout(() => void loading(1), 800);
}
function doors(): void {
  const now = zoneAt(me.x);
  if (now !== zone) {
    zone = now;
    world.enter(zone);
  }
  const door = DOORS.find((one) => one.zone === zone && Math.hypot(me.x - one.x, me.z - one.z) < one.r);
  if (door) travel(door.to, door.ry);
}

let countTimer = 0;
/** The small line that says how far a quest has come, each time something counts for it. */
function showCount(line: string, ready: boolean): void {
  const count = el('count');
  count.textContent = tr(line);
  count.hidden = false;
  // The last thing a quest needed gets the bigger sound: everything is done, time to go back.
  if (ready) audio.questReady();
  else audio.questStep();
  window.clearTimeout(countTimer);
  countTimer = window.setTimeout(() => (count.hidden = true), 2800);
}

let toastTimer = 0;
function showToast(text: string): void {
  toast.textContent = tr(text);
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

/**
 * A small question in the middle of the screen with two answers: asking someone into the party, or being asked.
 */
function ask(text: string, yes: string, then: () => void, no: string, more?: [string, () => void]): void {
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
  el('ask-no').onclick = () => (el('ask').hidden = true);
  el('ask').hidden = false;
}
el('party-leave').addEventListener('click', () => {
  net?.send({ t: 'leave' });
  el('settings').hidden = true;
});

const partyCards = new Map<number, { hp: HTMLProgressElement; text: HTMLElement; level: HTMLElement }>();
const faces = new Map<string, string>();
/** The portrait of a look, drawn once and kept. */
function faceOf(look: Parameters<typeof portraitOf>[0]): string {
  const key = JSON.stringify(look);
  if (!faces.has(key)) faces.set(key, portraitOf(look));
  return faces.get(key) ?? '';
}
function listPlayers(players: PlayerState[]): void {
  partyCards.clear();
  hudPlayers.replaceChildren(
    ...players.filter((p) => p.id === myId || (myParty() && p.party === myParty())).sort((a, b) => Number(b.id === myId) - Number(a.id === myId)).map((p) => {
      const part = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string): HTMLElementTagNameMap[K] => {
        const made = document.createElement(tag);
        made.className = className;
        return made;
      };
      const card = part('li', `party-card seat-${p.hue}`);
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
      card.append(face, name, hp, text);
      partyCards.set(p.id, { hp, text, level });
      return card;
    }),
  );
}

function drawParty(): void {
  for (const [id, card] of partyCards) {
    const mine = id === myId ? combat?.vitals : undefined;
    const other = figures.get(id)?.target;
    const share = mine ? mine.health / mine.most : (other?.hp ?? 1);
    card.hp.value = share;
    card.text.textContent = mine ? `${Math.ceil(mine.health)} / ${mine.most}` : `${Math.round(share * 100)} %`;
    card.level.textContent = String(mine ? (log?.level ?? 1) : (other?.level ?? 1));
  }
}

/**
 * The frame of whoever is chosen, beside the player's own: a creature with its name, level and life, or the
 * villager the player is talking to, with their face.
 */
let chosenFoe: { name: string; level: number; health: number; most: number; mood: 'foe' | 'tame' | 'elite' } | null = null;
let chosenNpc: NpcId | null = null;
function drawTarget(): void {
  const frame = el('foe-frame');
  const face = el<HTMLImageElement>('foe-face');
  frame.hidden = !chosenFoe && !chosenNpc;
  if (frame.hidden) return;
  frame.className = `party-card target-card target-${chosenFoe ? chosenFoe.mood : 'friend'}`;
  face.hidden = !!chosenFoe;
  el('foe-level').hidden = !chosenFoe;
  if (chosenFoe) {
    el('foe-name').textContent = `${chosenFoe.mood === 'elite' ? '★ ' : ''}${tr(chosenFoe.name)}`;
    el('foe-level').textContent = String(chosenFoe.level);
    el<HTMLProgressElement>('foe-hp').value = chosenFoe.health / chosenFoe.most;
    el('foe-hp-text').textContent = `${chosenFoe.health} / ${chosenFoe.most}`;
  } else if (chosenNpc) {
    el('foe-name').textContent = tr(NPCS[chosenNpc].name);
    face.src = faceOf(villagerLook(chosenNpc));
    el<HTMLProgressElement>('foe-hp').value = 1;
    el('foe-hp-text').textContent = '';
  }
}

/** What is worn shows on the player's own figure, in the world and on the character sheet. */
let wornNow: () => Readonly<Partial<Record<Slot, string>>> = () => ({});
function showGear(): void {
  const worn = wornNow();
  const colour = (slot: Slot): string | undefined => ITEMS[worn[slot] ?? '']?.colour;
  const garb = { tunic: colour('tunic'), boots: colour('boots'), wraps: colour('wraps') };
  const elf = figures.get(myId)?.elf;
  const carried = ITEMS[worn.weapon ?? '']?.carried ?? null;
  const shield = ITEMS[worn.offhand ?? '']?.carried === 'shield';
  // The same, as one short line for the other players' games.
  gearCode = [garb.tunic ?? '', garb.boots ?? '', garb.wraps ?? '', carried ?? '', shield ? '1' : '', worn.charm ?? ''].join('|');
  elf?.charm(worn.charm);
  elf?.dress(garb);
  elf?.wield(carried, shield);
  preview?.charm(worn.charm);
  preview?.dress(garb);
  preview?.wield(carried, shield);
}

/** Tells the other players which quests are running here and what has been done in them. */
function shareProgress(): void {
  // Only which quests are running. What each player gathers is their own; creatures driven off count through the fight itself.
  for (const quest of log?.taken() ?? []) net?.send({ t: 'take', quest });
}
// Told again every now and then, so players who met before this existed, or missed a message, end up level.
window.setInterval(shareProgress, 12000);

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
        Object.assign(me, { x: p.x, z: p.z, ry: p.ry });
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
      const [tunic, boots, wraps, weapon, shield, charm] = p.gear.split('|');
      figure.elf.dress({ tunic: tunic || undefined, boots: boots || undefined, wraps: wraps || undefined });
      figure.elf.wield((weapon || null) as Carried | null, shield === '1');
      figure.elf.charm(charm || undefined);
    }
  }
  for (const [id, figure] of figures) {
    if (seen.has(id)) continue;
    scene.remove(figure.elf.group);
    figure.elf.group.traverse(o=>{
      if(o instanceof THREE.Mesh || o instanceof THREE.Sprite){
        if(o instanceof THREE.Mesh) o.geometry.dispose();
        if(o instanceof THREE.SkinnedMesh) o.skeleton.dispose();
        o.material.map?.dispose();
        o.material.dispose();
      }
    });
    figures.delete(id);
  }
  const key = players.map((p) => `${p.id}:${p.name}:${p.party}`).join('|');
  if (key !== listed) {
    // Someone came or went: the running quests and everything done in them are told again, so a newcomer catches up.
    if (listed) shareProgress();
    listed = key;
    listPlayers(players);
    const mates = players.filter((p) => myParty() && p.party === myParty()).length;
    el('party-name').textContent = mates > 1 ? tr(`Party of ${mates}`) : '';
    el('party-leave').hidden = mates < 2;
  }
}

/** Redraws everything that shows quest progress: tracker, level, markers, what lies in the grass. */
function showProgress(): void {
  if (!log || !village) return;
  village.refresh();
  el('quests-list').replaceChildren(
    ...log.tracker().map((entry) => {
      const row = document.createElement('li');
      row.className = entry.ready ? 'quest quest-ready' : 'quest';
      // The whole entry is a button: a click opens the quest's page in the journal.
      const open = document.createElement('button');
      open.type = 'button';
      open.className = 'quest-open';
      open.addEventListener('click', () => dialogue?.journal(entry.id));
      // Pointed at, the entry says what the quest still wants, where it is handed in and what it pays.
      describe(open, entry.title, () => [...questCard(entry), 'Click to open it in the journal.']);
      const gem = document.createElement('span');
      gem.className = 'quest-gem';
      const title = document.createElement('span');
      title.className = 'quest-title';
      title.textContent = tr(entry.title);
      const line = document.createElement('span');
      line.className = 'quest-line';
      line.textContent = tr(entry.line);
      open.append(gem, title, line);
      row.append(open);
      return row;
    }),
  );
  el('quests').hidden = log.tracker().length === 0;
  const xp = el<HTMLProgressElement>('level-bar');
  xp.value = log.levelProgress;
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
function showLevelUp(level: number): void {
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
  audio.levelUp();
  window.clearTimeout(levelUpTimer);
  levelUpTimer = window.setTimeout(() => (el('levelup').hidden = true), skills.length ? 2800 : 1800);
}

/**
 * Working on a thing takes a moment: gathering, lighting a lamp, opening a chest. Walking off, starting a skill
 * or being bitten breaks it off.
 */
let bagNow: Bag | null = null;
let trades: Trades | null = null;
let admin: Admin | null = null;
let noted = 0;
let opening: { target: Target; left: number; whole: number } | null = null;
/** Whether a thing lies on the ground and is worked on bent down to it. A lamp on its post and a line in the water are worked standing. */
const liesLow = (target: Target): boolean => !target.kindle && target.node?.shape !== 'ring';
function stopOpening(why?: string): void {
  if (!opening) return;
  opening = null;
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
  const { target } = opening;
  stopOpening();
  if (target.node) {
    // A vein or a herb is used up for a while; the water never is.
    if (trades?.gathered(target.node) && target.node.shape !== 'ring') {
      target.live = false;
      target.object.visible = false;
      window.setTimeout(() => {
        target.live = true;
        target.object.visible = true;
      }, 75000);
    }
    return;
  }
  if (!target.chest) {
    if (target.ware && log?.note(target.ware, target.id) && target.kindle) showToast('The lamp wakes.');
    return;
  }
  if (!bagNow.add(target.chest.item)) return showToast('Your bag is full. Make room first.');
  bagNow.earn(target.chest.coins);
  bagNow.open(target.id);
  village?.refresh();
  audio.questStep();
  showToast(`Chest: ${ITEMS[target.chest.item].name}, ${target.chest.coins} glimmer`);
}

function use(target: Target): void {
  if (!log) return;
  if (target.npc) {
    dialogue?.open(target.npc);
    return;
  }
  if (opening || combat?.casting || !target.live) return;
  const refusal = target.node ? trades?.refuses(target.node) : null;
  if (refusal) return showToast(refusal);
  const whole = target.chest ? 3 : target.node?.shape === 'ring' ? 4 : 1.8;
  opening = { target, left: whole, whole };
  el('cast-name').textContent = tr(target.chest ? 'Opening the chest' : (target.work ?? (target.kindle ? 'Lighting the lamp' : 'Gathering')));
  el<HTMLProgressElement>('cast-bar').value = 0;
  el('cast').hidden = false;
  if (target.chest) audio.bag('open');
  if (liesLow(target)) audio.rustle(true);
  // The figure turns to what it works on, so it bends down to the thing and not past it.
  if (Math.hypot(target.x - me.x, target.z - me.z) > 0.2) me.ry = Math.atan2(target.x - me.x, target.z - me.z);
}

/** What the pointer is over, as the name of the pointer picture for it: `null` over nothing a click would act on. */
function pointsAt(ray: THREE.Raycaster): 'quest-ready' | 'quest-offer' | 'quest-waiting' | 'trade' | 'talk' | 'work' | 'take' | null {
  const over = village?.targets.find((t) => (t.npc || t.live) && ray.intersectObject(t.object, true).length > 0);
  if (over?.npc) {
    // Someone with a quest shows its sign, a merchant the bag, anyone else the hand.
    const sign = log?.marker(over.npc);
    if (sign) return sign === 'turnIn' ? 'quest-ready' : sign === 'offer' ? 'quest-offer' : 'quest-waiting';
    return NPCS[over.npc].wares ? 'trade' : 'talk';
  }
  // A small gear over a thing to work on, a reaching hand over a fallen creature that can be searched.
  if (over) return 'work';
  return combat?.carries(ray) ? 'take' : null;
}

/** A click or E on someone or something: it works from close by. From further off nothing moves; the player walks there themselves. */
function reach(target: Target): void {
  if (Math.hypot(me.x - target.x, me.z - target.z) <= (target.npc ? 5 : Math.max(target.range, 3.2))) return use(target);
  audio.tooFar(editor.look.body === 1);
  showToast('Too far away');
}

// Before the game: a title screen, then the characters played here as tiles, then the creator for a new one.
const front = el('front');
type FrontScreen = 'title' | 'login' | 'menu' | 'select' | 'admin';
function showFront(screen: FrontScreen): void {
  // Nobody sees the menu or chooses a character before signing in, and the admin area is for admins.
  if (screen !== 'title' && screen !== 'login' && !account()) screen = 'login';
  if (screen === 'admin' && !account()?.admin) screen = 'menu';
  front.dataset.screen = screen;
  front.hidden = false;
  gate.hidden = true;
  showOptions(false);
  if (screen === 'select') drawRoster();
  if (screen === 'menu') {
    el('menu-user').textContent = account()?.user ?? '';
    el('menu-admin').hidden = !account()?.admin;
  }
}
/** Before the game, the options are the game's own settings panel, opened over the menu without what belongs to a running game. */
function showOptions(on: boolean): void {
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
  el('options').hidden = el('gate-next').hidden = step === 'name';
  el('gate-naming').hidden = step === 'look';
  gateNote.hidden = true;
  if (step === 'name') el<HTMLInputElement>('gate-name').focus();
}
function showCreator(from?: { id: string; look: Look }): void {
  front.hidden = true;
  gate.hidden = false;
  creating = true;
  draft = from?.id;
  editor.load(from?.look ?? cleanLook({ skin: 1, hair: 1, tunic: 4 }));
  el('gate-discard').hidden = !from;
  el<HTMLInputElement>('gate-name').value = '';
  showStep('look');
}
/** Leaving the creator keeps what was begun as a draft, so it stands on the start screen. */
function leaveCreator(): void {
  const user = account()?.user;
  if (creating && user && (draft || editor.touched())) keepDraft(user, editor.look, draft);
  creating = false;
  draft = undefined;
  showFront('select');
}
function drawRoster(): void {
  const text = (className: string, value: string): HTMLSpanElement => {
    const made = document.createElement('span');
    made.className = className;
    made.textContent = tr(value);
    return made;
  };
  el('front-user').textContent = account()?.user ?? '';
  // Only the signed-in player's own characters: on a shared device everyone sees theirs.
  const tiles = loadRoster().filter((character) => mine(character.name)).map((character) => {
    const { level, places } = story(character.name);
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'roster-tile';
    const portrait = document.createElement('img');
    portrait.className = 'roster-portrait';
    portrait.src = character.portrait;
    portrait.alt = '';
    const been = places.length === 0 ? 'Has not left the stone ring yet' : `Has been to ${places.slice(-3).reverse().join(', ')}${places.length > 3 ? ` and ${places.length - 3} more` : ''}`;
    tile.append(portrait, text('roster-name', character.name), text('roster-level', `Level ${level}`), text('roster-places', been));
    tile.addEventListener('click', () => {
      Object.assign(editor.look, character.look);
      creating = false;
      el<HTMLInputElement>('gate-name').value = character.name;
      el<HTMLFormElement>('gate-form').requestSubmit();
    });
    return tile;
  });
  // Elves that were begun and not named yet stand here too, and open the creator where it was left.
  const drafts = loadDrafts(account()?.user ?? '').map((begun) => {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'roster-tile roster-draft';
    const portrait = document.createElement('img');
    portrait.className = 'roster-portrait';
    portrait.src = begun.portrait;
    portrait.alt = '';
    tile.append(portrait, text('roster-name', 'Draft'), text('roster-places', 'Not named yet'));
    tile.addEventListener('click', () => showCreator(begun));
    return tile;
  });
  const fresh = document.createElement('button');
  fresh.type = 'button';
  fresh.className = 'roster-tile roster-new';
  fresh.append(text('roster-plus', '+'), text('roster-name', 'Create new elf'));
  fresh.addEventListener('click', () => showCreator());
  el('front-roster').replaceChildren(...tiles, ...drafts, fresh);
}
const keep = buildKeepDialog();
/** The characters the account has on the server stand on this device's roster too. */
function onRoster(kept: { name: string; look: Look }[]): void {
  const known = new Set(loadRoster().map((one) => one.name));
  for (const one of kept) if (!known.has(one.name)) remember(one.name, one.look);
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
el('login-go').addEventListener('click', () => void sign(false));
el('login-new').addEventListener('click', () => void sign(true));
el('login-back').addEventListener('click', () => showFront('title'));
for (const id of ['login-user', 'login-pin']) {
  el(id).addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key === 'Enter') void sign(false);
  });
}
el('front-signout').addEventListener('click', () => {
  localStorage.removeItem(PLAYING);
  signOut();
  showFront('login');
});
el('front-start').addEventListener('click', () => showFront('menu'));
el('menu-enter').addEventListener('click', async () => {
  // What another device played since is fetched before the characters are shown.
  const kept = await pull();
  if (kept) onRoster(kept);
  showFront('select');
});
el('menu-options').addEventListener('click', () => showOptions(el('settings').hidden !== false));
el('menu-signout').addEventListener('click', () => el('front-signout').click());
// The admin area before the game: everyone who plays here, and the tools that need no elf of one's own.
el('menu-admin').addEventListener('click', () => {
  showFront('admin');
  const { players, list } = playerList();
  const note = document.createElement('p');
  note.className = 'panel-hint';
  note.textContent = tr('The Workshop for your own elf opens inside the game, in the menu.');
  const tools: HTMLElement[] = [players, note];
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
el('front-back').addEventListener('click', () => showFront('menu'));
el('gate-back').addEventListener('click', leaveCreator);
el('gate-next').addEventListener('click', () => showStep('name'));
el('gate-look').addEventListener('click', () => showStep('look'));
el('gate-discard').addEventListener('click', () => {
  const user = account()?.user;
  if (user && draft) dropDraft(user, draft);
  creating = false;
  draft = undefined;
  showFront('select');
});
// "Start a new elf" in the settings comes back here and goes straight to the creator.
const OPEN_CREATOR = 'glimmerholt.open-creator';
/** The character that is in the game right now. A reload, or a crash, comes straight back into it; leaving the game forgets it. */
const PLAYING = 'glimmerholt.playing';
if (sessionStorage.getItem(OPEN_CREATOR)) {
  sessionStorage.removeItem(OPEN_CREATOR);
  showCreator();
}

let entering = false;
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
    if (!name) return refuse('Give your elf a name.');
    if (loadRoster().some((one) => one.name.toLowerCase() === name.toLowerCase())) return refuse('You already have an elf of this name.');
    const problem = await claimName(name, { ...editor.look });
    if (problem) return refuse(problem);
    // The draft has become a character.
    const user = account()?.user;
    if (user && draft) dropDraft(user, draft);
    draft = undefined;
    creating = false;
  }
  // Entering builds the village, the creatures and the panels: the loading screen covers that.
  void loading(0.5);
  // A character kept on the server comes back as it was last played, on whichever device that was.
  const kept = (await pull())?.find((one) => one.name === name);
  if (kept) Object.assign(editor.look, kept.look);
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
      if (at && typeof at.x === 'number' && typeof at.z === 'number') return { key, x: at.x, z: at.z };
    } catch {
      // unreadable place: start at the ring
    }
    return { key };
  };
  net = new Net({...editor.look},name, resume, {
    onWelcome(id) {
      myId = id;
      if (name) remember(name, editor.look);
      if (name) localStorage.setItem(PLAYING, name);
      if (name && !log) {
        // A character of the account is saved on the server as the game goes. One that is only on this device is offered for upload.
        const saving = (): void => keepSaving(name, () => ({ ...editor.look }), showToast);
        const offer = (): void => keep.offerUpload(name, () => ({ ...editor.look }), () => {
          el('settings-keep').hidden = true;
          showToast('Your elf is kept on the server now.');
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
      const { ry, ...looked } = lastLook();
      Object.assign(view, { yaw: 0, pitch: 0.38, distance: 5.5 }, looked);
      if (ry !== undefined) me.ry = ry;
      gate.hidden = true;
      editor.close(camera);
      el('hud').hidden = false;
      document.body.classList.add('in-game');
      el('bar').hidden = false;
      document.title = tr(`${name || 'Wanderer'} in the Dawnglade – Glowmere`);
      if (!log) {
        log = new QuestLog(`glimmerholt.quests.${name || 'wanderer'}`, showProgress, showCount, undefined, (quest) => net?.send({ t: 'take', quest }));
        const who = name || 'wanderer';
        const bag = new Bag(`glimmerholt.bag.${who}`, () => {
          panels?.draw();
          combat?.levelChanged();
          showGear();
          drawSpells();
        }, () => audio.coin(), CALLING_KIT[editor.look.calling]);
        wornNow = () => bag.worn;
        // The starting tunic's picture takes the colour chosen for this character.
        tintIcon('wanderer-tunic', choices.tunic[editor.look.tunic], () => panels?.draw());
        bagNow = bag;
        const questLog = log;
        trades = buildTrades({ key: `glimmerholt.trades.${name}`, bag, level: () => questLog.level, toast: showToast, sound: (trade) => (trade === 'mining' || trade === 'smithing' ? audio.cue('clink') : trade === 'fishing' ? audio.cue('splash') : audio.questStep()), note: (ware) => void questLog.note(ware, `${ware}-${Date.now()}-${noted++}`) });
        village = buildVillage(scene, log, (chest) => bag.opened(chest));
        el('settings-admin').hidden = !account()?.admin;
        if (account()?.admin) {
          const male = (): boolean => editor.look.body === 1;
          const mine = (): Figure['elf'] | undefined => figures.get(myId)?.elf;
          admin = buildAdmin({
            log, bag, toast: showToast,
            travel: (x, z) => travel([x, z], Math.PI),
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
              'Hit landed': () => audio.hit(1), Miss: () => audio.miss(), Hurt: () => audio.hurt(male()), 'Fire bolt': () => audio.fire(), Arrow: () => audio.arrow(), Jump: () => audio.jump(male()),
              Coin: () => audio.coin(), 'Quest step': () => audio.questStep(), 'Quest ready': () => audio.questReady(), 'Quest taken': () => audio.questTaken(), 'Quest done': () => audio.questDone(),
              'Level up': () => audio.levelUp(), 'Party call': () => audio.partyCall(), 'Bag open': () => audio.bag('open'), Equip: () => audio.bag('equip'), 'Too far': () => audio.tooFar(male()),
              Fail: () => audio.fail(), Fallen: () => audio.fallen(), Chime: () => audio.greetingChime(), Growl: () => audio.cue('growl'), Roar: () => audio.cue('roar'), Shimmer: () => audio.cue('shimmer'),
              Whoosh: () => audio.cue('whoosh'), Thud: () => audio.cue('thud'), Frost: () => audio.cue('frost'), Clink: () => audio.cue('clink'), Splash: () => audio.cue('splash'),
            },
          });
        }
        combat = buildCombat({ scene, log, bag, me, name: name || 'Wanderer', calling: editor.look.calling, wakeSpot: () => wakeSpot(zone), toast: showToast, chime: () => audio.greetingChime(), fail: () => audio.fail(), hit: (share) => audio.hit(share), miss: () => audio.miss(), arrow: () => audio.arrow(), fire: () => audio.fire(), hurt: () => { audio.hurt(editor.look.body === 1); stopOpening('Interrupted'); }, tooFar: () => audio.tooFar(editor.look.body === 1), myId: () => myId, send: (message) => net?.send(message), players: () => [...figures].map(([id, figure]) => (id === myId ? { id, x: me.x, z: me.z, hp: combat ? combat.vitals.health / combat.vitals.most : 1, party: figure.target.party ?? 0 } : { id, x: figure.target.x, z: figure.target.z, hp: figure.target.hp ?? 1, party: figure.target.party ?? 0 })), loot: () => audio.bag('equip'), strike: (kind) => { figures.get(myId)?.elf.strike(kind); net?.send({ t: 'act', kind }); }, fallen: () => { audio.fallen(); el('fallen').hidden = false; }, woke: () => (el('fallen').hidden = true), searched: (pelt) => trades?.skin(pelt), cue: (kind) => audio.cue(kind), target: (chosen) => { chosenFoe = chosen; drawTarget(); } });
        try {
          const fight = JSON.parse(localStorage.getItem(fightName) ?? 'null') as ({ at?: unknown } & Partial<FightKept>) | null;
          const sound = fight && typeof fight.at === 'number' && Date.now() - fight.at < 20000 && typeof fight.health === 'number' && Array.isArray(fight.foes)
            && fight.foes.every((row) => Array.isArray(row) && row.length === 5 && row.slice(0, 4).every((n) => typeof n === 'number' && Number.isFinite(n)) && typeof row[4] === 'boolean');
          if (fight && sound) combat.resume({ health: fight.health as number, foes: fight.foes as FightKept['foes'] });
        } catch {
          // an unreadable fight is simply over
        }
        preview = createPreview(el<HTMLCanvasElement>('sheet-figure'), editor.look);
        showGear();
        panels = buildPanels({
          bag,
          toast: showToast,
          rustle: (what) => audio.bag(what),
          eat: (heals) => combat?.eat(heals) ?? false,
          home: () => goHome(who),
          title: () => ({ name: name || 'Wanderer', rank: `Level ${log?.level ?? 1} elf of the Dawnglade` }),
          numbers: () => combat?.numbers() ?? { base: [], skills: [] }, drink: (heals) => combat?.mend(heals) ?? false });
        dialogue = buildDialogue({ log, bag, toast: showToast, greet: (npc, line) => audio.greet(npc, line), questTaken: () => audio.questTaken(), questOffered: () => audio.questOffered(), homeHere: () => localStorage.getItem(`glimmerholt.home.${who}`) === 'inn', makeHome: () => { localStorage.setItem(`glimmerholt.home.${who}`, 'inn'); if (!bag.stacks.some((stack) => stack.id === 'homestone')) bag.add('homestone'); audio.questDone(); showToast('The Golden Kettle is your home now. Your homestone brings you back here.'); }, questDone: () => audio.questDone(), trade: (keeper, wares) => panels?.openShop(NPCS[keeper].name, faceOf(villagerLook(keeper)), wares), canLearn: (trade) => trades?.canLearn(trade as TradeId) ?? 'level', learn: (trade) => trades?.learn(trade as TradeId) });
        maps = buildMaps({
          name: who,
          me,
          foes: combat.foes,
          targets: village.targets,
          others: () => [...figures].filter(([id]) => id !== myId).map(([, figure]) => ({ ...figure.target, friend: !!myParty() && figure.target.party === myParty() })),
          objectives,
          about: (n) => {
            const entry = log?.tracker()[n - 1];
            return entry ? { title: entry.title, lines: questCard(entry) } : null;
          },
          zone: () => zone,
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
    // A quest someone in the party has running runs here too from now on.
    onTake(quest) {
      const taken = log?.join(quest);
      if (taken) {
        audio.questTaken();
        showToast(`Quest accepted: ${taken.title}`);
      }
    },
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
      if (kind === 'spell' || kind === 'bow' || kind === 'self' || kind === 'hold' || kind === 'stoop' || kind === 'rest') {
        figure.channel = kind === 'rest' ? null : kind;
        // The skill names the colour of the light they are gathering.
        figure.elf.channel(figure.channel, SKILLS.find((one) => one.id === skill)?.colour);
        figure.elf.hands(kind === 'rest' || kind === 'bow' || kind === 'stoop' ? 'rest' : 'cast');
      } else if (kind === 'swing' || kind === 'throw' || kind === 'loose' || kind === 'flinch' || kind === 'self') figure.elf.strike(kind);
      else if (kind === 'shot' && foe !== undefined && skill) combat?.shotFrom(figure.target.x, figure.target.z, foe, skill);
      else combat?.actFrom(from, kind, foe, amount);
    },
    // Something handed over by another player goes into the bag. If the bag is full it goes back to them once.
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
    onInvited(from, name) {
      audio.partyCall();
      ask(tr(`${name} invites you to a party`), 'Accept', () => net?.send({ t: 'accept', from }), 'Decline');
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
// the screen it was on.
const FRONT_SCREEN = 'glimmerholt.front-screen';
for (const id of ['language', 'front-language']) {
  const language = el<HTMLSelectElement>(id);
  language.value = lang;
  language.addEventListener('change', () => {
    setLang(language.value as Lang);
    if (!front.hidden && front.dataset.screen) sessionStorage.setItem(FRONT_SCREEN, front.dataset.screen);
    location.reload();
  });
}
{
  const screen = sessionStorage.getItem(FRONT_SCREEN);
  sessionStorage.removeItem(FRONT_SCREEN);
  if ((screen === 'login' || screen === 'select' || screen === 'menu' || screen === 'admin') && !front.hidden) showFront(screen);
}

// Settings: the two loudness sliders, leaving to the start screen, and starting over with a new elf.
const musicSlider = el<HTMLInputElement>('volume-music');
musicSlider.value = String(Math.round(audio.musicVolume * 100));
musicSlider.addEventListener('input', () => (audio.musicVolume = Number(musicSlider.value) / 100));
const effectsSlider = el<HTMLInputElement>('volume-effects');
effectsSlider.value = String(Math.round(audio.effectsVolume * 100));
effectsSlider.addEventListener('input', () => (audio.effectsVolume = Number(effectsSlider.value) / 100));
el('menu-settings').addEventListener('click', () => {
  // The merchant's panel opens in the same place; settings take it over.
  panels?.closeShop();
  el('settings').hidden = !el('settings').hidden;
});
el('settings-close').addEventListener('click', () => showOptions(false));
// Progress is saved as it happens, so leaving is simply going back to the start screen.
el('settings-leave').addEventListener('click', () => {
  localStorage.removeItem(PLAYING);
  location.reload();
});
el('settings-admin').addEventListener('click', () => {
  el('settings').hidden = true;
  admin?.toggle();
});
el('admin-close').addEventListener('click', () => admin?.close());
el('settings-new').addEventListener('click', () => {
  localStorage.removeItem(PLAYING);
  sessionStorage.setItem(OPEN_CREATOR, '1');
  location.reload();
});
describe(el('menu-quests'), 'Quests', () => ['Shows or hides your quest list.']);
describe(el('menu-map'), 'Map', () => ['Opens the map of the Dawnglade. Key M.']);
describe(el('menu-gear'), 'Character', () => ['Your elf, the gear you wear and your numbers. Key C.']);
describe(el('menu-settings'), 'Settings', () => ['Music, sound effects, leaving the game.']);
describe(el('menu-bag'), 'Bag', () => ['What you carry, and your glimmer. Key B.']);
el('menu-map').addEventListener('click', () => maps?.toggleBig());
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
    ...combat.book().map(({ skill, known, facts, power }) => {
      const row = document.createElement('li');
      row.className = known ? 'book-spell' : 'book-spell book-locked';
      const lock = skill.needs && log && log.level >= skill.level ? tr('Needs a bow') : tr(`Learned at level ${skill.level}`);
      row.append(
        icon(skill.id, 'book-icon'),
        part('book-name', tr(skill.name)),
        part('book-key', known ? tr(`Key ${skill.key}`) : ''),
        part('book-line', facts.map(tr).join(' · ')),
        part('book-line', skill.does ? tr(skill.does) : ''),
        part('book-line book-power', known ? (skill.power[1] > 0 ? tr(`${skill.mends ? 'Heals' : 'Damage'} ${power}`) : '') : lock),
      );
      return row;
    }),
  );
}
function toggleSpells(): void {
  el('spells').hidden = !el('spells').hidden;
  if (!el('spells').hidden) audio.bag('open');
  drawSpells();
}
el('menu-spells').addEventListener('click', toggleSpells);
el('menu-trades').addEventListener('click', () => trades?.toggle());
el('trades-close').addEventListener('click', () => trades?.close());
describe(el('menu-trades'), 'Trades', () => ['What you have learned to gather and to make. Key K.']);
el('spells-close').addEventListener('click', toggleSpells);
describe(el('menu-spells'), 'Spellbook', () => ['Everything you can do and will learn. Key P.']);
el('menu-bag').addEventListener('click', () => panels?.toggleBag());
el('sheet-turn-left').addEventListener('click', () => preview?.turn(-0.6));
el('sheet-turn-right').addEventListener('click', () => preview?.turn(0.6));
el('menu-quests').addEventListener('click', (event) => {
  const list = el('quests');
  list.classList.toggle('quests-folded');
  (event.currentTarget as HTMLElement).setAttribute('aria-pressed', String(!list.classList.contains('quests-folded')));
});

// Looking around: drag turns the camera, a tap without a drag walks, talks or picks up.
const view = { yaw: 0.5, pitch: 0.3, distance: 11.5 };
const keys = new Set<string>();
const pointer = { down: false, dragged: false, x: 0, y: 0 };
const ray = new THREE.Raycaster();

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
  if (event.pointerType === 'touch') fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  spread = 0;
  canvas.setPointerCapture(event.pointerId);
  Object.assign(pointer, { down: true, dragged: false, x: event.clientX, y: event.clientY });
});
canvas.addEventListener('pointermove', (event) => {
  if (!pointer.down) {
    if (!myId || !village) return;
    ray.setFromCamera(new THREE.Vector2((event.clientX / window.innerWidth) * 2 - 1, -(event.clientY / window.innerHeight) * 2 + 1), camera);
    // The pointer shows what a click would do. The name set here picks the picture in the style sheet
    // (`#scene[data-over='…']`): a new kind of thing needs a name here, a rule there and a picture in public/cursors.
    const kind = pointsAt(ray);
    if (kind) canvas.dataset.over = kind;
    else delete canvas.dataset.over;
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
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  view.yaw -= dx * 0.006;
  view.pitch = Math.min(Math.max(view.pitch + dy * 0.004, -0.45), 1.25);
});
canvas.addEventListener('pointerup', (event) => {
  fingers.delete(event.pointerId);
  spread = 0;
  pointer.down = fingers.size > 0;
  if (pointer.dragged || !myId || event.button === 1) return;
  ray.setFromCamera(new THREE.Vector2((event.clientX / window.innerWidth) * 2 - 1, -(event.clientY / window.innerHeight) * 2 + 1), camera);
  if (combat?.pick(ray, event.ctrlKey || event.metaKey)) return;
  const tapped = village?.targets.find((t) => (t.npc || t.live) && ray.intersectObject(t.object, true).length > 0);
  // A click on the ground or into the air does nothing: walking is done with the keys.
  if (tapped) reach(tapped);
});
canvas.addEventListener('pointercancel', (event) => {
  fingers.delete(event.pointerId);
  pointer.down = false;
});

/**
 * A right click on another player opens a small menu: ask them into the party, or hand them
 * something from the bag. The ray has been set by whoever calls. True when a player was under the pointer.
 */
function playerMenu(): boolean {
  const other = [...figures].find(([id, figure]) => id !== myId && ray.intersectObject(figure.elf.group, true).length > 0);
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
  if (myParty() && figure.target.party === myParty()) ask(name, give[0], give[1], 'Close');
  else ask(name, 'Invite to party', () => { net?.send({ t: 'invite', to: id }); audio.partyCall(); showToast('Invitation sent'); }, 'Close', give);
  return true;
}
canvas.addEventListener('contextmenu', (event) => {
  event.preventDefault();
  if (!myId) return;
  ray.setFromCamera(new THREE.Vector2((event.clientX / window.innerWidth) * 2 - 1, -(event.clientY / window.innerHeight) * 2 + 1), camera);
  playerMenu();
});
canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  view.distance = Math.min(Math.max(view.distance * (1 + event.deltaY * 0.0012), 1.4), 22);
}, { passive: false });

window.addEventListener('keydown', (event) => {
  if (!myId || event.target instanceof HTMLInputElement) return;
  const key = event.key.toLowerCase();
  if (key === 'tab' || key === ' ') event.preventDefault();
  if (key === ' ') {
    if (!event.repeat) jump();
    return;
  }
  // Walking on by itself: two quick taps on W start it; one more tap on W, or S, stops it.
  if (!event.repeat && (key === 'w' || key === 'arrowup')) {
    const now = performance.now();
    if (autoWalk) autoWalk = false;
    else if (now - lastForward < 320) autoWalk = true;
    lastForward = now;
  }
  if (key === 's' || key === 'arrowdown') autoWalk = false;
  if (combat?.key(key)) return;
  if (key === 'm') maps?.toggleBig();
  if (key === 'b') panels?.toggleBag();
  if (key === 'c') panels?.toggleSheet();
  if (key === 'p') toggleSpells();
  if (key === 'k') trades?.toggle();
  if (key === 'escape') {
    // Escape closes what is open, one thing at a time. With nothing open, it brings up the menu.
    if (!el('settings').hidden) el('settings').hidden = true;
    else if (!el('spells').hidden) el('spells').hidden = true;
    else if (keep.close() || admin?.close() || trades?.close()) return;
    else if (combat?.closeLoot()) return;
    else if (maps?.closeBig() || panels?.closeAll()) return;
    else if (!el('talk').hidden) dialogue?.close();
    else if (myId) el('settings').hidden = false;
    return;
  }
  keys.add(key);
  if (key !== 'e' || !village) return;
  // E picks up or lights the nearest thing a quest is waiting for. People are talked to by clicking them.
  const next = village.targets
    .filter((t) => !t.npc && t.live)
    .map((t) => ({ t, d: Math.hypot(me.x - t.x, me.z - t.z) }))
    .sort((a, b) => a.d - b.d)[0];
  if (next) reach(next.t);
  else audio.fail();
});
window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
window.addEventListener('blur', () => keys.clear());

/**
 * The homestone: from anywhere back into the inn the character calls home. Not in the middle of a fight, and not
 * again for a while.
 */
const HOME_REST = 5 * 60_000;
let homeUsed = 0;
function goHome(who: string): void {
  if (localStorage.getItem(`glimmerholt.home.${who}`) !== 'inn') return showToast('You have not made an inn your home yet. Ask an innkeeper.');
  if (combat?.fighting) return showToast('Not in the middle of a fight.');
  const wait = Math.ceil((homeUsed + HOME_REST - Date.now()) / 60_000);
  if (wait > 0) return showToast(`Your homestone is resting: ${wait} more minutes.`);
  homeUsed = Date.now();
  panels?.closeAll();
  travel(INN.inRoom('taproom', 0, 5), Math.PI);
}

/** A jump, from the space bar, the touch button or the workshop: only from the ground, and not while beaten. */
function jump(): void {
  if (!myId || air.y !== 0 || combat?.fallen) return;
  air.v = 6.4;
  audio.jump(editor.look.body === 1);
}
const stick = buildTouch(jump);

function steer(dt: number): void {
  // Beaten and lying down: no walking until the player wakes.
  if (combat?.fallen) {
    autoWalk = false;
    me.moving = false;
    return;
  }
  // The keys and the thumb stick together; the stick also says how fast.
  const ahead = (autoWalk ? 1 : Number(keys.has('w') || keys.has('arrowup')) - Number(keys.has('s') || keys.has('arrowdown'))) - stick.y;
  const side = Number(keys.has('d') || keys.has('arrowright')) - Number(keys.has('a') || keys.has('arrowleft')) + stick.x;
  const dx = -Math.sin(view.yaw) * ahead + Math.cos(view.yaw) * side;
  const dz = -Math.cos(view.yaw) * ahead - Math.sin(view.yaw) * side;
  const length = Math.hypot(dx, dz);
  me.moving = length > 0;
  if (!me.moving) return;
  const step = MOVE_SPEED * dt * Math.min(length, 1);
  const from = { x: me.x, z: me.z };
  [me.x, me.z] = clampToWorld(me.x + (dx / length) * step, me.z + (dz / length) * step);
  // Inside the cave only chambers and tunnels can be walked. Against rock the walker slides along it, or stops.
  if (!landWalkable(zone, me.x, me.z, -0.5)) {
    if (landWalkable(zone, me.x, from.z, -0.5)) me.z = from.z;
    else if (landWalkable(zone, from.x, me.z, -0.5)) me.x = from.x;
    else Object.assign(me, from);
  }
  for (const o of OBSTACLES) {
    const gap = Math.hypot(me.x - o.x, me.z - o.z);
    if (gap < o.r && gap > 0) {
      me.x = o.x + ((me.x - o.x) / gap) * o.r;
      me.z = o.z + ((me.z - o.z) / gap) * o.r;
    }
  }
  me.ry = Math.atan2(dx, dz);

  // Nothing happens by walking up to it: things are worked on and people are spoken to by a click.
  // Walking away from a talk ends it.
  const partner = village?.targets.find((t) => t.npc && t.npc === dialogue?.withNpc);
  if (partner && Math.hypot(me.x - partner.x, me.z - partner.z) > 6) {
    dialogue?.close();
    panels?.closeShop();
  }
}

const turnTowards = (from: number, to: number, amount: number): number => {
  const delta = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + delta * amount;
};

const timer = new THREE.Timer();
let sinceSend = 0;
const focus = new THREE.Vector3(0, 1.6, 0);

/**
 * Every lamp costs every lit pixel a little, however far away it stands. So only the nearest few shine at a
 * time. Their number stays the same, which spares the renderer rebuilding its shaders. A lamp grows dim as it
 * comes close to being left out, so it is already dark when another takes its place: nothing pops on or off.
 */
const LAMPS_LIT = 10;
/** Over how many metres before the cut a lamp dims. */
const LAMP_DUSK = 9;
let lamps: THREE.PointLight[] = [];
let lampsFound = 0;
let lampsSorted = 0;
const lampAt = new THREE.Vector3();
/** A lamp's own strength, the share of it that shines now and the share it is heading for. */
const glow = new WeakMap<THREE.PointLight, { full: number; set: number; now: number; goal: number }>();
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
    const cut = ranked[LAMPS_LIT]?.gap ?? Infinity;
    ranked.forEach(({ lamp, gap }, place) => {
      lamp.visible = place < LAMPS_LIT;
      state(lamp).goal = lamp.visible ? Math.min(Math.max((cut - gap) / LAMP_DUSK, 0), 1) : 0;
    });
  }
  for (const lamp of lamps) {
    const one = state(lamp);
    one.now = lamp.visible ? one.now + (one.goal - one.now) * Math.min(dt * 5, 1) : 0;
    lamp.intensity = one.set = one.full * one.now;
  }
}

renderer.setAnimationLoop(() => {
  timer.update();
  const dt = Math.min(timer.getDelta(), 0.1);
  const time = timer.getElapsed();
  lightNearest(myId ? me.x : 0, myId ? me.z : 0, time, dt);
  world.update(camera.position, focus);
  drawParty();
  village?.update(time, dt, me, dialogue?.withNpc ?? null);
  if ((dialogue?.withNpc ?? null) !== chosenNpc) {
    chosenNpc = dialogue?.withNpc ?? null;
    drawTarget();
  }
  // The creator's figure stands on its stage while the creator is open, and on the title screens, where it idles.
  const fronting = !front.hidden;
  editor.show(!gate.hidden || fronting);
  if (!gate.hidden) { editor.frame(camera,dt); composer.render(); return; }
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
    audio.setFighting(combat?.fighting ?? false);
    panels?.tick(dt);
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
    body.position.y = footing(body.position.x, body.position.z) + figure.lift;
    body.rotation.y = turnTowards(body.rotation.y, goal.ry, Math.min(dt * 12, 1));
    figure.elf.update(id === myId && slowPoses ? dt * 0.25 : dt, goal.moving);
    // The player's own figure shows what it is doing: drawing up a spell or a bowshot, or lying beaten.
    if (id === myId) {
      const low = opening && liesLow(opening.target);
      const channel = combat?.channel ?? (low ? 'stoop' : null);
      // The others are told when the pose changes, so they see the spell or the bowshot being drawn up.
      const drawing = combat?.channelSkill;
      if (channel !== figure.channel) net?.send({ t: 'act', kind: channel ?? 'rest', skill: drawing });
      figure.channel = channel;
      figure.elf.channel(channel, SKILLS.find((one) => one.id === drawing)?.colour);
      figure.elf.hands(channel && channel !== 'bow' && channel !== 'stoop' ? 'cast' : 'rest');
      // Beaten, the figure sinks back slowly. Waking, it simply stands again.
      body.rotation.x = combat?.fallen ? body.rotation.x + (-1.45 - body.rotation.x) * Math.min(dt * 2.2, 1) : 0;
    }
  }

  if (myId) focus.set(me.x, footing(me.x, me.z) + 1.4 + air.y * 0.5, me.z);
  const flat = Math.cos(view.pitch) * view.distance;
  camera.position.set(focus.x + Math.sin(view.yaw) * flat, focus.y + Math.sin(view.pitch) * view.distance, focus.z + Math.cos(view.yaw) * flat);
  // The camera never dips below the hills.
  camera.position.y = Math.max(camera.position.y, groundHeight(camera.position.x, camera.position.z) + 0.25);
  // Under a roof the camera stays in the room with the walker: below the rock overhead, and never behind a wall.
  // It is drawn in along its line to the walker until it stands in the open.
  const warren = LANDS[zone].warren;
  if (warren) {
    const reach = Math.hypot(camera.position.x - focus.x, camera.position.z - focus.z);
    let free = 0;
    for (let gone = 0.3; gone <= reach && landWalkable(zone, focus.x + ((camera.position.x - focus.x) * gone) / reach, focus.z + ((camera.position.z - focus.z) * gone) / reach, -0.9); gone += 0.3) free = gone;
    // It never comes closer than an arm's length and a bit, or the walker's own back would fill the picture.
    if (reach > 0 && free < reach - 0.3) camera.position.lerpVectors(focus, camera.position, Math.max(free / reach, Math.min(1.3 / reach, 1)));
    camera.position.y = Math.min(camera.position.y, roofOver(warren.edge(camera.position.x, camera.position.z)) - 0.9);
  }
  camera.lookAt(focus);

  composer.render();
});

// Everything is built and the first picture is on its way: the loading screen goes. It stays if the page is
// already on its way back into a running game, and goes when the player stands in their place.
if (!entering) void loading(1);
