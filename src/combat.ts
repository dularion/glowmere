import * as THREE from 'three';
import { tr } from './lang.ts';
import { blobShadow, nameplate } from './character.ts';
import { ITEMS, icon, type Bag } from './bag.ts';
import type { QuestLog } from './quests.ts';
import { CAMP_SPOTS, groundHeight } from './world.ts';
import { sparkle, twinkle } from './sparks.ts';
import { BEASTS, type Beast, type KindOf } from './beasts.ts';
import { CAMPS_BEYOND } from './lands.ts';
import { zoneAt } from '../shared/protocol.ts';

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
  /** A weapon that has to be worn for it; the skill is on the bar only while it is. */
  needs?: string;
  colour: string;
}

export const SKILLS: Skill[] = [
  { id: 'lash', key: '1', name: 'Thorn Lash', range: 3.2, cast: 0, cooldown: 0, level: 1, power: [10, 14], colour: '#b6e06a' },
  { id: 'bolt', key: '2', name: 'Glimmer Bolt', range: 22, cast: 1.5, cooldown: 0, level: 2, power: [18, 24], colour: '#8ff5e4' },
  { id: 'flare', key: '3', name: 'Dusk Flare', range: 18, cast: 2.5, cooldown: 10, level: 3, power: [40, 48], colour: '#ffb347' },
  { id: 'mend', key: '4', name: 'Mend', range: 0, cast: 2, cooldown: 15, level: 4, power: [20, 25], mends: true, colour: '#ffe9a8' },
  { id: 'arrow', key: '5', name: 'Leaf Arrow', range: 20, cast: 0.6, cooldown: 3, level: 1, power: [14, 19], needs: 'reed-bow', colour: '#c8ff9a' },
];

/** A skill's reach, casting time and waiting time, as short words for the bar and the spellbook. */
function factsOf(skill: Skill): string[] {
  return [skill.mends ? 'yourself' : `${skill.range < 5 ? 'close' : `${skill.range} m`}`, skill.cast ? `${skill.cast} s cast` : 'instant', skill.cooldown ? `${skill.cooldown} s wait` : 'no wait'];
}

/** How many places the skill bar has; the ones without a skill stay empty. */
const BAR_PLACES = 8;
/** How long a creature takes to topple over, and how long the player lies before waking. */
const DYING = 0.9;
/** How long a fallen creature lies before it is back, how long it takes to sink away, and from how far it can be searched. */
const LYING = 30;
const LYING_ELITE = 240;
const FADING = 0.6;
const LOOT_REACH = 4.5;
const DOWN = 2.8;
/** How long a creature's lunge at the player lasts. */
const LUNGE = 0.38;

const GLOBAL_COOLDOWN = 1;
/** How often a close blow goes wide: the player's own, and a creature's bite. */
const PLAYER_MISS = 0.12;
const CREATURE_MISS = 0.2;
const maxHealth = (level: number): number => 100 + (level - 1) * 20;
const might = (level: number): number => 1 + (level - 1) * 0.1;

/** What a new level brings: lines for the level-up panel, and the skills that are learned with it. */
export function levelNews(level: number): { lines: string[]; skills: Skill[] } {
  return {
    lines: [`Health +20 (now ${maxHealth(level)})`, 'Damage and mending +10%'],
    skills: SKILLS.filter((skill) => skill.level === level && !skill.needs),
  };
}

type Kind = string;
/** `tame`: it leaves a walker alone until it is struck. `wakes`: it is only there while a quest hunts for it. */
const KINDS: Record<Kind, KindOf> = {
  ...BEASTS,
  thornling: { name: 'Thornling', health: 68, hit: [8, 12], speed: 4.1, xp: 25, spoils: 'thorn', tall: 1.5, shadow: 0.5 },
  gloomcap: { name: 'Gloomcap', health: 130, hit: [14, 20], speed: 2.9, xp: 40, spoils: 'gloom-spore', tall: 2, shadow: 0.8 },
  spider: { name: 'Cave Spider', health: 95, hit: [10, 15], speed: 4.4, xp: 32, spoils: 'gloom-spore', tame: true, tall: 1, shadow: 0.8 },
  queen: { name: 'Spider Queen', health: 460, hit: [20, 28], speed: 3.4, xp: 180, spoils: 'gloom-spore', wakes: true, tall: 2.4, shadow: 0.8, elite: true },
};

/** Where the creatures live. The maps show these once they are discovered. */
export const CAMPS: { name: string; kind: Kind; x: number; z: number; count: number; /** Inside the cave: the map names the cave, not the nest. */ inside?: boolean }[] = [
  { name: 'Thornling Hollow', kind: 'thornling', ...CAMP_SPOTS.hollow, count: 5 },
  { name: 'Bramble Rise', kind: 'thornling', ...CAMP_SPOTS.rise, count: 4 },
  { name: 'Gloomcap Dell', kind: 'gloomcap', ...CAMP_SPOTS.dell, count: 3 },
  { name: 'Spider Nest', kind: 'spider', ...CAMP_SPOTS.cavern, count: 6, inside: true },
  { name: 'Deep Nest', kind: 'spider', ...CAMP_SPOTS.deep, count: 6, inside: true },
  { name: "The Queen's Web", kind: 'queen', ...CAMP_SPOTS.web, count: 1, inside: true },
  ...CAMPS_BEYOND,
];

export interface Foe {
  kind: Kind;
  name: string;
  body: THREE.Group;
  health: number;
  x: number;
  z: number;
  home: { x: number; z: number };
  mood: 'calm' | 'angry' | 'homing' | 'gone';
  /** Seconds until the next bite, the next stroll or the return to life, depending on the mood. */
  wait: number;
  stroll: { x: number; z: number } | null;
  /** Seconds left of toppling over after the last blow. */
  dying: number;
  /** The health bar over its head, shown in a fight, and the health it was last painted for. */
  bar: THREE.Sprite;
  painted: number;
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
  phase: number;
  flinch: number;
  /** Whether the leading game has spoken about it yet. */
  heard: boolean;
  /** Who called it to themselves with a taunt, and for how many more seconds it obeys. */
  taunt: { by: number; left: number } | null;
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

/** A cave spider: a dark body on eight bent legs, with a row of pale eyes. The queen is the same, far bigger, with a glowing back. */
function spider(size: number, royal: boolean): THREE.Group {
  const group = new THREE.Group();
  const hide = new THREE.MeshStandardMaterial({ color: royal ? '#2a1838' : '#2b2a24', roughness: 0.9, flatShading: true });
  const eyes = new THREE.MeshStandardMaterial({ color: '#201808', emissive: royal ? '#ff5a8a' : '#ffe27a', emissiveIntensity: 2.4 });
  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), hide);
  head.position.set(0, 0.5, 0.3);
  const back = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), royal ? new THREE.MeshStandardMaterial({ color: '#3a1c4a', emissive: '#a03cff', emissiveIntensity: 0.6, flatShading: true }) : hide);
  back.position.set(0, 0.56, -0.38);
  back.scale.set(1, 0.85, 1.25);
  group.add(head, back);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const turn = side * (0.5 + i * 0.5);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.6, 4), hide);
      upper.position.set(Math.sin(turn) * 0.42, 0.62, Math.cos(turn) * 0.42 * 0.6);
      upper.rotation.set(0, turn, side * -1.0, 'YXZ');
      const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.66, 4), hide);
      lower.position.set(Math.sin(turn) * 0.78, 0.36, Math.cos(turn) * 0.78 * 0.6);
      lower.rotation.set(0, turn, side * 0.35, 'YXZ');
      group.add(upper, lower);
    }
    for (let i = 0; i < 2; i++) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 4), eyes);
      eye.position.set(side * (0.07 + i * 0.08), 0.56 + i * 0.05, 0.54 - i * 0.04);
      group.add(eye);
    }
  }
  const scaled = new THREE.Group();
  group.scale.setScalar(size);
  scaled.add(group);
  return scaled;
}

/** A small bramble creature: a spiky ball on two feet with ember eyes. */
function thornling(): THREE.Group {
  const group = new THREE.Group();
  const hide = new THREE.MeshStandardMaterial({ color: '#3d5a2c', roughness: 1, flatShading: true });
  const thorn = new THREE.MeshStandardMaterial({ color: '#8a6a3c', roughness: 1, flatShading: true });
  const ember = new THREE.MeshStandardMaterial({ color: '#201008', emissive: '#ff8a3c', emissiveIntensity: 3 });
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), hide);
  ball.position.y = 0.6;
  group.add(ball);
  for (let i = 0; i < 9; i++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.4, 4), thorn);
    const a = i * 2.4;
    const up = 0.3 + (i % 3) * 0.45;
    spike.position.set(Math.sin(a) * 0.4 * Math.cos(up), 0.6 + Math.sin(up) * 0.45, -Math.abs(Math.cos(a)) * 0.4 * Math.cos(up));
    spike.lookAt(spike.position.x * 3, 0.6 + (spike.position.y - 0.6) * 3, spike.position.z * 3);
    spike.rotateX(Math.PI / 2);
    group.add(spike);
  }
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), ember);
    eye.position.set(side * 0.16, 0.68, 0.36);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.26), thorn);
    foot.position.set(side * 0.18, 0.1, 0.04);
    group.add(eye, foot);
  }
  return group;
}

/** A sullen toadstool that hops: a dark cap with pale glowing spots over a stubby stalk. */
function gloomcap(): THREE.Group {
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

export interface CombatHost {
  scene: THREE.Scene;
  log: QuestLog;
  bag: Bag;
  /** The player's own position; combat turns the player towards a target and moves them when they fall. */
  me: { x: number; z: number; ry: number; moving: boolean };
  name: string;
  toast(text: string): void;
  chime(): void;
  /** The small sound for something that did not work. */
  fail(): void;
  /** The sound of a blow landing; `share` from 0 to 1 is its loudness. */
  hit(share: number): void;
  /** The swoosh of a blow that goes wide. */
  miss(): void;
  /** An arrow leaving the bow. */
  arrow(): void;
  /** A burst of fire. */
  fire(): void;
  /** The player's own voice when a bite lands. */
  hurt(): void;
  /** The player's own voice saying that something is too far away. */
  tooFar(): void;
  /** Everyone in the round, this player included: where they stand and their health as a share from 0 to 1. */
  players(): { id: number; x: number; z: number; hp: number; party: number }[];
  myId(): number;
  /** To the other players: the creatures' state from the leading game, or a hit on one of them. */
  send(message: { t: 'foes'; list: number[][] } | { t: 'hit'; foe: number; amount: number } | { t: 'act'; kind: string; foe?: number; skill?: string }): void;
  /** The rustle of taking what a fallen creature carried. */
  loot(): void;
  /** The player's figure makes the move that goes with a skill (a swing, a thrown spell, a loosed arrow) or flinches from a bite. */
  strike(kind: 'swing' | 'throw' | 'loose' | 'flinch'): void;
  /** The player has been beaten and lies down; a little later they wake at the stone ring. */
  fallen(): void;
  woke(): void;
}

export interface Combat {
  foes: Foe[];
  /** Whether the player is in the middle of casting a skill. */
  readonly casting: boolean;
  /** Whether a creature is after the player right now. */
  readonly fighting: boolean;
  /** What the player is drawing up right now: a spell, a bowshot, or nothing. */
  readonly channel: 'spell' | 'bow' | null;
  /** Whether the player lies beaten on the ground. */
  readonly fallen: boolean;
  /** From the leading game: where every creature is and how it fares. */
  foesFrom(list: number[][]): void;
  /** Another player's spell or arrow, shown flying from where they stand to the creature. */
  shotFrom(x: number, z: number, foe: number, skill: string): void;
  /** On the leading game: another player's hit on a creature. */
  hitFrom(foe: number, amount: number, from: number): void;
  /** Closes the bag of a searched creature. True when it was open. */
  closeLoot(): boolean;
  /** Every skill there is, for the spellbook: whether it is learned, its facts and what it does right now. */
  book(): { skill: Skill; known: boolean; facts: string[]; power: string }[];
  /** The player's health now and at most, for the party frame. */
  readonly vitals: { health: number; most: number };
  update(dt: number, time: number): void;
  /** A number key, Tab or Escape. True when the key meant something here. */
  key(key: string): boolean;
  /** Picks the creature under the pointer as the target. */
  pick(ray: THREE.Raycaster): boolean;
  /** Redraws what depends on the level and the worn gear: health, locked skills. */
  levelChanged(): void;
  /** Gives health back, e.g. from a tonic. False at full health. */
  mend(amount: number): boolean;
  /** Starts a meal that gives health back over a few moments. False, with the reason shown, when that cannot be. */
  eat(amount: number): boolean;
  /** The numbers for the character sheet: the figure's own, and what each learned skill does. */
  numbers(): { base: [string, string][]; skills: [string, string][] };
}

const byId = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const between = ([low, high]: [number, number]): number => low + Math.random() * (high - low);

export function buildCombat(host: CombatHost): Combat {
  const { scene, log, bag, me } = host;
  const most = (): number => maxHealth(log.level) + bag.bonus.health;
  const strength = (): number => might(log.level) + bag.bonus.might;
  const foes: Foe[] = [];
  let seed = 7;
  const rand = (): number => ((seed = (seed * 16807) % 2147483647) % 1000) / 1000;

  for (const camp of CAMPS) {
    for (let i = 0; i < camp.count; i++) {
      const a = (i / camp.count) * Math.PI * 2 + rand();
      const home = { x: camp.x + Math.sin(a) * (2.5 + rand() * 3), z: camp.z + Math.cos(a) * (2.5 + rand() * 3) };
      const beast = KINDS[camp.kind].make?.();
      const body = beast ? beast.group : camp.kind === 'thornling' ? thornling() : camp.kind === 'gloomcap' ? gloomcap() : spider(camp.kind === 'queen' ? 2.4 : 0.8, camp.kind === 'queen');
      body.traverse((part) => {
        if (part instanceof THREE.Mesh) part.castShadow = true;
      });
      // Yellow name: it leaves a walker alone. Red: it attacks.
      const plate = nameplate(`${KINDS[camp.kind].elite ? '★ ' : ''}${tr(KINDS[camp.kind].name)}`, KINDS[camp.kind].tame ? '#ffe27a' : KINDS[camp.kind].elite ? '#ffc94a' : '#ffb9a3');
      plate.position.y = KINDS[camp.kind].tall;
      plate.scale.multiplyScalar(0.8);
      const bar = healthBar();
      bar.position.y = plate.position.y - 0.27;
      // Golden sparks over the fallen body while it still carries something. They stand in the world, not on the
      // body, so they rise straight up however it lies.
      const glint = sparkle('#ffd27a');
      glint.visible = false;
      scene.add(glint);
      body.add(plate, bar, blobShadow(KINDS[camp.kind].shadow));
      scene.add(body);
      foes.push({ kind: camp.kind, name: KINDS[camp.kind].name, body, health: KINDS[camp.kind].health, ...home, home, mood: 'calm', wait: 2 + rand() * 4, stroll: null, dying: 0, bar, painted: -1, loot: null, glint, fading: 0, lunge: 0, prey: 0, bites: 0, biteTo: 0, biteAmount: 0, deaths: 0, tx: home.x, tz: home.z, beast, phase: rand() * 20, flinch: 0, heard: false, taunt: null });
      // What only wakes for a quest starts out away.
      if (KINDS[camp.kind].wakes) {
        const sleeper = foes[foes.length - 1];
        sleeper.mood = 'gone';
        sleeper.wait = 0;
        body.visible = false;
      }
    }
  }

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.9, 0.05, 5, 24),
    new THREE.MeshStandardMaterial({ color: '#201008', emissive: '#ff7a4a', emissiveIntensity: 2.6 }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.visible = false;
  scene.add(ring);

  let health = most();
  let target: Foe | null = null;
  let casting: { skill: Skill; left: number } | null = null;
  let globalWait = 0;
  let calmFor = 0;
  let inFight = false;
  /** Health still to come from the meal being eaten, and how fast it comes. */
  let meal = 0;
  let mealRate = 0;
  const MEAL_SECONDS = 8;
  const cooling = new Map<string, number>();
  const shots: { orb: THREE.Mesh; foe: Foe; skill: Skill }[] = [];
  const numbers: { sprite: THREE.Sprite; left: number }[] = [];

  // The skill bar: a row of places, numbered like their keys. A learned skill sits in its place;
  // the others stay empty until something fills them.
  const bar = byId('skills');
  const places = Array.from({ length: BAR_PLACES }, (_, i) => {
    const place = document.createElement('div');
    place.className = 'skill-slot';
    place.dataset.key = String(i + 1);
    bar.append(place);
    return place;
  });
  const knows = (skill: Skill): boolean => log.level >= skill.level && (!skill.needs || bag.worn.weapon === skill.needs);
  let known: Set<string> | null = null;
  let down = 0;
  const buttons = SKILLS.map((skill) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `skill skill-${skill.id}`;
    const add = (className: string, text: string): HTMLSpanElement => {
      const span = document.createElement('span');
      span.className = className;
      span.textContent = text;
      button.append(span);
      return span;
    };
    button.append(icon(skill.id, 'skill-icon'));
    add('skill-key', skill.key);
    button.setAttribute('aria-label', skill.name);
    const facts = factsOf(skill);
    const strip = byId('bar-info');
    const tell = (): void => void (strip.textContent = tr(`${skill.name}: ${facts.join(' · ')}`));
    button.addEventListener('pointerenter', tell);
    button.addEventListener('focus', tell);
    button.addEventListener('pointerleave', () => (strip.textContent = ''));
    button.addEventListener('blur', () => (strip.textContent = ''));
    const cool = document.createElement('progress');
    cool.className = 'skill-cool';
    cool.max = 1;
    cool.value = 0;
    button.append(cool);
    button.addEventListener('click', () => use(skill));
    places[Number(skill.key) - 1].append(button);
    return { skill, button, cool };
  });

  function drawFrames(): void {
    const frame = byId('foe-frame');
    frame.hidden = target === null;
    if (target) {
      byId('foe-name').textContent = tr(target.name);
      byId<HTMLProgressElement>('foe-hp').value = target.health / KINDS[target.kind].health;
      byId('foe-hp-text').textContent = `${Math.ceil(target.health)} / ${KINDS[target.kind].health}`;
    }
  }

  function levelChanged(): void {
    // A skill that is not learned yet leaves its place empty. A newly learned one glows for a while.
    const now = new Set(SKILLS.filter(knows).map((skill) => skill.id));
    for (const { skill, button } of buttons) {
      button.hidden = !now.has(skill.id);
      if (known && now.has(skill.id) && !known.has(skill.id)) {
        button.classList.add('skill-new');
        window.setTimeout(() => button.classList.remove('skill-new'), 12000);
      }
    }
    known = now;
    health = Math.min(Math.max(health, 1), most());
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
  const leads = (): boolean => host.players().every((p) => p.id >= mine());
  let sinceSent = 0;

  /** A hit on a creature, by this player or (on the leader's side) by someone else. */
  function hurt(foe: Foe, amount: number, by = mine()): void {
    if (foe.mood === 'gone') return;
    if (by === mine()) float(String(Math.round(amount)), foe.x, groundHeight(foe.x, foe.z) + 1.8, foe.z, '#ffe9a8');
    if (!leads()) return host.send({ t: 'hit', foe: foes.indexOf(foe), amount });
    foe.health -= amount;
    foe.flinch = 1;
    if (foe.mood !== 'angry') {
      foe.mood = 'angry';
      foe.prey = by;
      foe.wait = 0.8;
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
    foe.wait = KINDS[foe.kind].elite ? LYING_ELITE : LYING;
    foe.dying = DYING;
    foe.fading = 0;
    foe.lunge = 0;
    foe.body.rotation.x = 0;
    if (target === foe) target = null;
    // It counts for a quest when the player or someone of their party was there. The same name for this fall
    // in every game, so it counts once however many saw it.
    const people = host.players();
    const own = people.find((p) => p.id === mine())?.party ?? 0;
    const there = people.some((p) => (p.id === mine() || (own && p.party === own)) && Math.hypot(foe.x - p.x, foe.z - p.z) <= 45);
    if (there) log.note(foe.kind, `fallen-${foes.indexOf(foe)}-${foe.deaths}`, false);
    if (Math.hypot(foe.x - me.x, foe.z - me.z) > 45) return drawFrames();
    const before = log.level;
    log.gain(KINDS[foe.kind].xp);
    // What it carried stays on it until the player searches it. Everyone nearby finds something of their own.
    foe.loot = { coins: 1 + Math.floor(Math.random() * 3), item: Math.random() < 0.65 ? KINDS[foe.kind].spoils : null };
    if (log.level === before) host.toast(`${foe.name} driven off  +${KINDS[foe.kind].xp} XP`);
    drawFrames();
  }

  /** Back on its feet at home. */
  function revive(foe: Foe): void {
    Object.assign(foe, { ...foe.home, tx: foe.home.x, tz: foe.home.z, health: KINDS[foe.kind].health, mood: 'calm', wait: 3, loot: null, dying: 0, fading: 0, prey: 0, stroll: null });
    foe.body.rotation.z = 0;
    foe.body.scale.setScalar(1);
    foe.glint.visible = false;
    foe.body.visible = true;
  }

  // Searching a fallen creature opens a small bag with what it carried; each thing is taken with a click.
  let searching: Foe | null = null;
  function drawLoot(): void {
    const foe = searching;
    const loot = foe?.loot;
    const panel = byId('loot');
    if (!foe || !loot || (loot.coins <= 0 && !loot.item)) {
      if (foe && loot) foe.loot = null;
      searching = null;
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
      tiles.push(tile('coin', loot.coins, tr(`${loot.coins} glimmer`), () => {
        bag.earn(loot.coins);
        loot.coins = 0;
        host.loot();
        drawLoot();
      }));
    }
    const item = loot.item;
    if (item) {
      tiles.push(tile(item, 1, tr(ITEMS[item].name), () => {
        if (!bag.add(item)) return host.toast('Your bag is full. Make room first.');
        loot.item = null;
        host.loot();
        drawLoot();
      }));
    }
    byId('loot-tiles').replaceChildren(...tiles);
    panel.hidden = false;
  }
  byId('loot-close').addEventListener('click', () => {
    searching = null;
    byId('loot').hidden = true;
  });

  /** A creature's bite lands on this player, or goes wide when `amount` is 0. */
  function bitten(amount: number): void {
    if (down > 0) return;
    if (amount <= 0) {
      host.miss();
      float(tr('Miss'), me.x, groundHeight(me.x, me.z) + 2.3, me.z, '#d9e2e6');
      return;
    }
    health -= amount;
    host.hit(0.55);
    host.hurt();
    host.strike('flinch');
    float(String(Math.round(amount)), me.x, groundHeight(me.x, me.z) + 2.3, me.z, '#ff9a8a');
    if (health <= 0) fall();
    drawFrames();
  }

  function release(skill: Skill): void {
    globalWait = GLOBAL_COOLDOWN;
    if (skill.cooldown) cooling.set(skill.id, skill.cooldown);
    const amount = between(skill.power) * strength();
    if (skill.mends) {
      health = Math.min(health + amount, most());
      float(`+${Math.round(amount)}`, me.x, groundHeight(me.x, me.z) + 2.4, me.z, '#b6f5a8');
      host.chime();
      drawFrames();
      return;
    }
    const foe = target;
    if (!foe) return;
    host.strike(skill.range < 5 ? 'swing' : skill.id === 'arrow' ? 'loose' : 'throw');
    if (skill.range < 5) {
      if (Math.random() < PLAYER_MISS) {
        host.miss();
        float(tr('Miss'), foe.x, groundHeight(foe.x, foe.z) + 1.8, foe.z, '#d9e2e6');
        // A swing that misses still wakes the creature up.
        if (foe.mood === 'calm') foe.mood = 'angry';
        return;
      }
      host.hit(1);
      hurt(foe, amount);
      return;
    }
    host.send({ t: 'act', kind: 'shot', foe: foes.indexOf(foe), skill: skill.id });
    launch(me.x, me.z, foe, skill, amount);
  }

  /** A spell or an arrow on its way to a creature. One that only shows another player's shot carries no damage. */
  function launch(x: number, z: number, foe: Foe, skill: Skill, amount: number): void {
    // An arrow is a thin shaft that points where it flies; the spells are balls of light.
    const shaft = skill.id === 'arrow';
    if (shaft) host.arrow();
    if (skill.id === 'flare') host.fire();
    const orb = new THREE.Mesh(
      shaft ? new THREE.CylinderGeometry(0.02, 0.02, 0.95, 5).rotateX(Math.PI / 2) : new THREE.SphereGeometry(skill.id === 'flare' ? 0.3 : 0.17, 8, 6),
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

  function use(skill: Skill): void {
    if (!knows(skill) || down > 0) return;
    if (casting || globalWait > 0 || (cooling.get(skill.id) ?? 0) > 0) return host.toast('Not ready yet');
    if (!skill.mends) {
      target ??= nearest(26);
      if (!target) {
        host.fail();
        return host.toast('Nothing to fight here');
      }
      // Out of reach: nothing happens but a sound and a word. The player decides whether to go closer.
      if (Math.hypot(target.x - me.x, target.z - me.z) > skill.range) {
        host.tooFar();
        return host.toast('Too far away');
      }
      me.ry = Math.atan2(target.x - me.x, target.z - me.z);
    }
    if (skill.cast > 0) {
      if (me.moving) return host.toast('Stand still to cast');
      casting = { skill, left: skill.cast };
      byId('cast-name').textContent = tr(skill.name);
      byId('cast').hidden = false;
    } else {
      release(skill);
    }
    drawFrames();
  }

  function stopCast(done: boolean): void {
    if (!casting) return;
    const { skill } = casting;
    casting = null;
    byId('cast').hidden = true;
    if (!done) return;
    if (!skill.mends && (!target || Math.hypot(target.x - me.x, target.z - me.z) > skill.range * 1.25)) return host.toast('Your target got away');
    release(skill);
  }

  /** Beaten: the player lies down where they stand, the creatures go home. */
  function fall(): void {
    health = 0;
    down = DOWN;
    target = null;
    stopCast(false);
    // Whatever was after this player lets go; the leading game sees the health at nothing and sends them home.
    host.fallen();
    drawFrames();
  }

  function wake(): void {
    health = most();
    Object.assign(me, { x: 0, z: 9, ry: Math.PI });
    host.woke();
    host.toast('You wake at the stone ring.');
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
    get fighting() {
      return inFight;
    },
    get channel() {
      return casting ? (casting.skill.id === 'arrow' ? 'bow' : 'spell') : null;
    },
    get fallen() {
      return down > 0;
    },
    get vitals() {
      return { health, most: most() };
    },
    foesFrom(list) {
      if (leads()) return;
      // Each row names its creature first: the leader only speaks about those in a land where somebody is.
      list.forEach((row) => {
        const foe = foes[row[0]];
        if (!foe || row.length < 10) return;
        const [, x, z, hp, mood, prey, bites, biteTo, biteAmount, deaths] = row;
        const was = foe.mood;
        const now = MOODS[mood] ?? 'calm';
        if (hp < foe.health) foe.flinch = 1;
        Object.assign(foe, { tx: x, tz: z, health: hp, prey });
        if (!foe.heard) {
          foe.heard = true;
          // The first word from the leader: take the state as it is, without acting anything out.
          Object.assign(foe, { x, z, mood: now, bites, deaths });
          foe.body.visible = now !== 'gone';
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
        if (bites > foe.bites) {
          foe.bites = bites;
          foe.lunge = LUNGE;
          if (biteTo === mine()) bitten(biteAmount);
        }
      });
    },
    shotFrom(x, z, index, id) {
      const foe = foes[index];
      const skill = SKILLS.find((s) => s.id === id);
      if (foe && skill && foe.mood !== 'gone') launch(x, z, foe, skill, 0);
    },
    hitFrom(index, amount, from) {
      const foe = foes[index];
      if (foe && leads() && amount > 0 && amount < 500) hurt(foe, amount, from);
    },
    closeLoot() {
      if (!searching) return false;
      searching = null;
      byId('loot').hidden = true;
      return true;
    },
    book() {
      return SKILLS.map((skill) => ({
        skill,
        known: knows(skill),
        facts: factsOf(skill),
        power: `${Math.round(skill.power[0] * strength())}-${Math.round(skill.power[1] * strength())}`,
      }));
    },
    levelChanged,
    eat(amount) {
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
      ];
      const skills: [string, string][] = SKILLS.filter(knows).map((skill) => [
        skill.name,
        `${Math.round(skill.power[0] * strength())}-${Math.round(skill.power[1] * strength())}`,
      ]);
      return { base, skills };
    },
    mend(amount) {
      if (health >= most()) return false;
      health = Math.min(health + amount, most());
      float(`+${Math.round(amount)}`, me.x, groundHeight(me.x, me.z) + 2.4, me.z, '#b6f5a8');
      drawFrames();
      return true;
    },
    key(key) {
      const skill = SKILLS.find((s) => s.key === key);
      if (skill && knows(skill)) {
        use(skill);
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
        drawFrames();
        return true;
      }
      return false;
    },
    pick(ray) {
      const hit = foes.find((f) => f.body.visible && (f.mood !== 'gone' || f.loot) && ray.intersectObject(f.body, true).length > 0);
      if (!hit) return false;
      // A fallen creature is searched: what it carried goes into the bag.
      if (hit.loot) {
        if (Math.hypot(hit.x - me.x, hit.z - me.z) > LOOT_REACH) {
          host.tooFar();
          host.toast('Too far away');
        } else {
          searching = hit;
          host.loot();
          drawLoot();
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
      for (const entry of buttons) {
        const left = Math.max((cooling.get(entry.skill.id) ?? 0) - dt, 0);
        cooling.set(entry.skill.id, left);
        entry.cool.value = entry.skill.cooldown ? left / entry.skill.cooldown : globalWait / GLOBAL_COOLDOWN;
        // A skill that cannot reach the chosen creature from here is greyed out.
        entry.button.classList.toggle('skill-far', !!target && !entry.skill.mends && Math.hypot(target.x - me.x, target.z - me.z) > entry.skill.range);
      }

      if (casting) {
        if (me.moving) {
          stopCast(false);
          host.toast('Casting interrupted');
        } else {
          casting.left -= dt;
          byId<HTMLProgressElement>('cast-bar').value = 1 - casting.left / casting.skill.cast;
          if (casting.left <= 0) stopCast(true);
        }
      }

      let fighting = false;
      const lead = leads();
      const people = host.players();
      const peopled = new Set(people.map((p) => zoneAt(p.x)));
      for (const [place, foe] of foes.entries()) {
        // A land nobody is in stands still.
        if (!peopled.has(zoneAt(foe.home.x))) continue;
        const kind = KINDS[foe.kind];
        foe.wait -= dt;
        foe.flinch = Math.max(foe.flinch - dt * 3.5, 0);
        if (foe.taunt && (foe.taunt.left -= dt) <= 0) foe.taunt = null;
        // In a fight, and while it is the chosen one, a creature shows how much life it has left.
        foe.bar.visible = foe.mood !== 'gone' && (foe.mood === 'angry' || foe === target || foe.health < kind.health);
        if (foe.bar.visible && foe.painted !== foe.health) {
          paintBar(foe.bar, foe.health / kind.health);
          foe.painted = foe.health;
        }
        if (foe.mood === 'gone') {
          if (foe.dying > 0) {
            // It tips over and stays lying where it fell.
            foe.dying = Math.max(foe.dying - dt, 0);
            foe.body.rotation.z = Math.min((1 - foe.dying / DYING) * 2.2, 1) * 1.5;
          } else if (foe.body.visible) {
            // Emptied, or left lying too long: it sinks away into the ground.
            foe.glint.visible = foe.loot !== null;
            if (foe.glint.visible) {
              foe.glint.position.set(foe.x, groundHeight(foe.x, foe.z), foe.z);
              twinkle(foe.glint, time);
            }
            if (foe.loot === null || foe.wait < 4) {
              foe.fading += dt;
              foe.body.scale.setScalar(Math.max(1 - foe.fading / FADING, 0.01));
              if (foe.fading >= FADING) {
                foe.body.visible = false;
                foe.glint.visible = false;
              }
            }
          }
          // A creature that only wakes for a quest stays away until someone hunts for it.
          if (lead && foe.wait <= 0 && (!kind.wakes || log.running(foe.kind))) revive(foe);
          continue;
        }
        // A taunt outranks whoever it was after.
        if (lead && foe.taunt && foe.mood !== 'homing') Object.assign(foe, { mood: 'angry', prey: foe.taunt.by });
        const prey = people.find((p) => p.id === foe.prey);
        if (foe.mood === 'angry' && foe.prey === mine()) fighting = true;
        let goal: { x: number; z: number } | null = null;
        if (lead) {
          const fromHome = Math.hypot(foe.x - foe.home.x, foe.z - foe.home.z);
          let speed = kind.speed;
          if (foe.mood === 'calm') {
            // Whoever comes too close is hunted.
            const near = people.filter((p) => !kind.tame && p.hp > 0 && Math.hypot(p.x - foe.x, p.z - foe.z) < 9.5).sort((a, b) => Math.hypot(a.x - foe.x, a.z - foe.z) - Math.hypot(b.x - foe.x, b.z - foe.z))[0];
            if (near) {
              foe.mood = 'angry';
              foe.prey = near.id;
            } else if (foe.wait <= 0) {
              foe.stroll = { x: foe.home.x + (Math.random() - 0.5) * 6, z: foe.home.z + (Math.random() - 0.5) * 6 };
              foe.wait = 4 + Math.random() * 5;
            }
            goal = foe.stroll;
            speed = 1.1;
          }
          if (foe.mood === 'angry') {
            // It gives up when it is led too far from home, or when its prey is beaten or gone.
            if (fromHome > 24 || !prey || prey.hp <= 0) foe.mood = 'homing';
            else {
              // Each one takes a place of its own around its prey, so a pack surrounds instead of piling up.
              const stand = { x: prey.x + Math.sin(place * 2.4) * 1.45, z: prey.z + Math.cos(place * 2.4) * 1.45 };
              if (Math.hypot(stand.x - foe.x, stand.z - foe.z) > 0.35) goal = stand;
              if (Math.hypot(prey.x - foe.x, prey.z - foe.z) <= 2.3 && foe.wait <= 0) {
                foe.wait = 1.6;
                foe.lunge = LUNGE;
                foe.bites++;
                foe.biteTo = prey.id;
                foe.biteAmount = Math.random() < CREATURE_MISS ? 0 : Math.round(between(kind.hit));
                if (prey.id === mine()) bitten(foe.biteAmount);
              }
            }
          }
          if (foe.mood === 'homing') {
            goal = foe.home;
            speed = kind.speed * 1.4;
            foe.prey = 0;
            if (fromHome < 0.6) Object.assign(foe, { mood: 'calm', health: kind.health, wait: 3, stroll: null });
          }
          if (goal) {
            const dx = goal.x - foe.x;
            const dz = goal.z - foe.z;
            const far = Math.hypot(dx, dz);
            if (far > 0.15) {
              foe.x += (dx / far) * Math.min(speed * dt, far);
              foe.z += (dz / far) * Math.min(speed * dt, far);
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
        const leap = Math.sin((1 - foe.lunge / LUNGE) * Math.PI) * (foe.lunge > 0 ? 1 : 0);
        const at = prey ?? me;
        const toPrey = Math.atan2(at.x - foe.x, at.z - foe.z);
        if (foe.mood === 'angry' && !goal) foe.body.rotation.y = toPrey;
        // A creature with a moving shape acts its attack out itself; the others tip forward as a whole.
        foe.body.rotation.x = foe.beast ? 0 : leap * 0.5 - foe.flinch * 0.35;
        foe.beast?.pose(time + foe.phase, { moving: goal !== null, attack: foe.lunge > 0 ? 1 - foe.lunge / LUNGE : 0, hurt: foe.flinch });
        foe.body.position.set(foe.x + Math.sin(toPrey) * leap * 0.7, groundHeight(foe.x, foe.z) + (goal ? hop : 0) + leap * 0.35, foe.z + Math.cos(toPrey) * leap * 0.7);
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
        const rows = foes.flatMap((f, i) => (peopled.has(zoneAt(f.home.x)) ? [[i, Math.round(f.x * 100) / 100, Math.round(f.z * 100) / 100, Math.max(Math.round(f.health), 0), MOODS.indexOf(f.mood), f.prey, f.bites, f.biteTo, f.biteAmount, f.deaths]] : []));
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
      if (calmFor > 8 && health < most()) {
        health = Math.min(health + most() * 0.02 * dt, most());
        drawFrames();
      }

      for (let i = shots.length - 1; i >= 0; i--) {
        const { orb, foe } = shots[i];
        const aim = new THREE.Vector3(foe.x, groundHeight(foe.x, foe.z) + 0.7, foe.z);
        const gap = orb.position.distanceTo(aim);
        if (gap < 0.6 || foe.mood === 'gone') {
          if (foe.mood !== 'gone') {
            host.hit(0.8);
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
        ring.position.set(target.x, groundHeight(target.x, target.z) + 0.08, target.z);
        ring.rotation.z = time;
      }
    },
  };
}
