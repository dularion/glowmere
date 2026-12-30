import type { Skill, Woe } from './combat.ts';
import type { Form } from './forms.ts';

/**
 * The druid, guardian of the wild: the fifth calling (Antonia, 2026-12-30, from her design paper "Druid — Guardian
 * of the Wild"). A fighter at close quarters who changes shape to stand before the party and to make it stronger:
 * little harm done by their own hand, a great deal turned aside or taken over for others, and no mending at all.
 * Every number of the calling stands in `RULES`; her paper calls them all provisional.
 *
 * Its shapes (src/forms.ts): their own, in which they help single companions; the bear, which stands in front; the
 * wolf, which makes the pack quick; for six seconds an old tree that shelters everyone near; and for eight the
 * spirit bear, which takes half of everything meant for the party. A skill takes the shape it belongs to by itself
 * (`form` on the skill); the three lasting shapes can also be taken by hand.
 *
 * What her paper has and Glowmere has not was laid onto what there is: "attack speed" is how soon the plain attack
 * comes again, "casting speed" how long a spell is drawn up, "hit recovery" the pause after each skill, an
 * "interrupt" a short daze, "armour" how hard a creature is struck by anybody, a "block" a bite that goes wide.
 */
export const DRUID = 4;

export const RULES = {
  /** A druid's health against a mage's: more than anybody's but a warrior's. */
  health: 1.25,
  /** The share of a bite that lands on a druid, by the shape they are in. A bear's hide stays a moment after the bear has gone. */
  hide: { natural: 0.9, wolf: 0.9, bear: 0.7, ancient: 0.5, primal: 0.4 } satisfies Record<Form, number>,
  bearLingers: 4,
  /** However much is turned aside, this share of a blow always lands. */
  least: 0.15,
  /** How near a companion has to stand for anything a druid does for them, and how far a bond reaches once it is made. */
  near: 20,
  tether: 30,
  /** Strength of the Pack: less harm for every companion near, up to a most. */
  pack: { each: 0.05, most: 0.2, within: 15 },
  /** Nature's Rhythm: how much shorter the party's waits run while their druid lives. */
  rhythm: 0.1,
  /** Mark of the Hunt: how long a mark stays, how much harder a marked creature is struck, how much sooner the plain attack comes again against it. */
  mark: { lasts: 12, harder: 0.1, quicker: 0.2 },
  /** Primal Resilience: what a bite that goes wide, or one taken behind a ward, takes off the waits of the druid's own shape, and how often. */
  resilience: { off: 0.5, every: 1 },
  /** Nature's Vigor: the pause after each skill is this much shorter. */
  vigor: { lasts: 30, pause: 0.4 },
  /** Root Bond: this share of what a companion is dealt lands on the druid. */
  bond: { lasts: 15, share: 0.35 },
  instinct: { lasts: 8, harder: 0.3 },
  /** Crushing Paw: the daze, and how much harder the creature is struck by everybody afterwards. */
  paw: { daze: 1.5, rent: 0.1, lasts: 8 },
  pelt: { lasts: 6, off: 0.3 },
  /** Rending Claws: how far in front, and how wide (the least cosine of the angle off the way the wolf faces). */
  claws: { wide: 0.25 },
  howl: { lasts: 10, quicker: 0.2 },
  leap: { lasts: 3 },
  run: { lasts: 6, faster: 0.25 },
  /** A wolf is a little quicker on its feet than anybody. */
  wolfPace: 1.1,
  roots: { lasts: 6, shelter: 0.25 },
  avatar: { lasts: 8, share: 0.5, quicker: 0.25 },
} as const;

/**
 * The druid's skills. The first is the plain attack and belongs to no shape: a staff's blow, a paw's or a bite, by
 * the shape the druid is in. Keys 9 and above are the places of the bar's upper row.
 */
export const DRUID_SKILLS: Skill[] = [
  { id: 'wildblow', key: '1', name: 'Wild Blow', range: 3.2, cast: 0, cooldown: 2.2, level: 1, power: [11, 15], cls: DRUID, colour: '#b9e89a' },
  // The bear: stands in front.
  { id: 'paw', key: '2', name: 'Crushing Paw', range: 3.4, cast: 0, cooldown: 8, level: 2, power: [18, 24], cls: DRUID, form: 'bear', effect: 'crush', does: 'Dazes the creature for a moment. For 8 seconds everybody strikes it 10% harder.', colour: '#e8b070' },
  { id: 'denroar', key: '3', name: 'Roar of the Den', range: 0, cast: 0, cooldown: 15, level: 5, power: [0, 0], cls: DRUID, form: 'bear', effect: 'taunt', does: 'Every creature within 14 m attacks you for 6 seconds.', colour: '#ff9a4a' },
  { id: 'slam', key: '4', name: 'Earthen Slam', range: 3.4, cast: 0, cooldown: 12, level: 6, power: [18, 24], cls: DRUID, form: 'bear', effect: 'whirl', does: 'Strikes and marks every creature within 4 m.', colour: '#c8a070' },
  { id: 'pelt', key: '5', name: 'Winter Pelt', range: 0, cast: 0, cooldown: 30, level: 9, power: [0, 0], cls: DRUID, form: 'bear', effect: 'pelt', does: 'For 6 seconds you take 30% less harm.', colour: '#dfe8f0' },
  // The wolf: makes the pack quick.
  { id: 'claws', key: '6', name: 'Rending Claws', range: 3.4, cast: 0, cooldown: 6, level: 4, power: [14, 18], cls: DRUID, form: 'wolf', effect: 'swipe', does: 'Strikes and marks every creature close in front of you.', colour: '#c8d4e0' },
  { id: 'howl', key: '7', name: 'Hunting Howl', range: 0, cast: 0, cooldown: 45, level: 8, power: [0, 0], cls: DRUID, form: 'wolf', effect: 'howl', aims: 'your party', does: 'For 10 seconds you and your party nearby attack and cast a fifth quicker.', colour: '#a8c8ff' },
  { id: 'leap', key: '8', name: 'Protective Leap', range: 0, cast: 0, cooldown: 20, level: 10, power: [0, 0], cls: DRUID, form: 'wolf', effect: 'leap', aims: 'a companion', does: 'You leap to a companion and take the next blow meant for them within 3 seconds.', colour: '#d8e2ff' },
  { id: 'run', key: '9', name: 'Run with the Pack', range: 0, cast: 0, cooldown: 30, level: 12, power: [0, 0], cls: DRUID, form: 'wolf', effect: 'run', aims: 'your party', does: 'For 6 seconds you and your party nearby run a quarter faster.', colour: '#b8f0d0' },
  // Their own shape: help for one companion at a time.
  { id: 'vigor', key: '10', name: "Nature's Vigor", range: 0, cast: 0, cooldown: 10, level: 3, power: [0, 0], cls: DRUID, form: 'natural', effect: 'vigor', aims: 'a companion', does: 'For 30 seconds a companion, or you, is ready again far sooner after every skill.', colour: '#9be870' },
  { id: 'bond', key: '11', name: 'Root Bond', range: 0, cast: 0, cooldown: 20, level: 7, power: [0, 0], cls: DRUID, form: 'natural', effect: 'bond', aims: 'a companion', does: 'For 15 seconds a third of what a companion is dealt lands on you instead. One bond at a time.', colour: '#c8a878' },
  { id: 'instinct', key: '12', name: "Predator's Instinct", range: 0, cast: 0, cooldown: 30, level: 11, power: [0, 0], cls: DRUID, form: 'natural', effect: 'instinct', aims: 'a companion', does: "A companion's next blow or spell within 8 seconds, or your own, strikes 30% harder.", colour: '#ffb860' },
  // The two shapes that do not last.
  { id: 'roots', key: '13', name: 'Deep Roots', range: 0, cast: 0, cooldown: 60, level: 14, power: [0, 0], cls: DRUID, form: 'ancient', aims: 'your party', effect: 'roots', does: 'For up to 6 seconds you stand as an old tree: you take half the harm, your party nearby a quarter less. You cannot move or strike; a step, or the skill again, ends it.', colour: '#8fc070' },
  { id: 'avatar', key: '14', name: 'Avatar of the Wild', range: 0, cast: 0, cooldown: 180, level: 16, power: [0, 0], cls: DRUID, form: 'primal', aims: 'your party', effect: 'avatar', does: 'For 8 seconds you are a great spirit bear: half of what your party nearby is dealt lands on you, you take far less harm, and all of you attack and cast a quarter quicker.', colour: '#7df0c4' },
];

/** What a druid has without doing anything, in every shape: for the spellbook. */
export const PASSIVES: { id: string; name: string; does: string }[] = [
  { id: 'huntmark', name: 'Mark of the Hunt', does: 'Every blow of yours that lands marks the creature for 12 seconds. You and your party strike a marked creature 10% harder, and the plain attack comes a fifth sooner against it.' },
  { id: 'packstrength', name: 'Strength of the Pack', does: 'You take 5% less harm for every companion of your party within 15 m, up to 20%.' },
  { id: 'rhythm', name: "Nature's Rhythm", does: 'While you live, the waits of your party near you run a tenth shorter.' },
  { id: 'resilience', name: 'Primal Resilience', does: 'A bite that goes wide, or one you take behind Winter Pelt, as the tree or as the spirit bear, takes half a second off the waits of Vigor, Bond and Instinct. At most once a second.' },
];

/** Something a druid has laid on the player, or the player on themselves, for the row of signs beside their frame. */
export interface Boon {
  /** The icon: a skill's or a passive's id. */
  id: string;
  name: string;
  /** Seconds left; none for what lasts as long as its cause. */
  left?: number;
  /** Who it goes to or comes from. */
  with?: string;
}

interface Person {
  id: number;
  x: number;
  z: number;
  hp: number;
  party: number;
  calling?: number;
}

export interface WildHost {
  calling: number;
  me: { x: number; z: number };
  myId(): number;
  players(): Person[];
  send(message: { t: 'act'; kind: string; foe?: number; amount?: number }): void;
  toast(text: string): void;
  cue(kind: 'druid-bear' | 'spirit-bear' | 'bark' | 'howl' | 'whoosh'): void;
  /** The companion the player has picked for their help by a click on their frame, if any. */
  friend(): number | null;
  nameOf(id: number): string;
  /** The druid's shape has changed: the figure and the bar follow. */
  shaped(form: Form): void;
  /** The druid leaps towards a spot. */
  leap(to: { x: number; z: number }): void;
  /** Harm that a bond has passed on to this druid lands on their health. */
  harm(amount: number): void;
  /** Takes time off the waits of the skills of the druid's own shape. */
  hasten(seconds: number): void;
}

/** One player's part in everything druids do: their own shapes and gifts if they are one, and what a druid of their party does for them. */
export function buildWild(host: WildHost) {
  const druid = host.calling === DRUID;
  const mine = (): number => host.myId();
  const { me } = host;
  let form: Form = 'natural';
  /** The lasting shape a short-lived one gives way to again, and the seconds the short-lived one has left. */
  let before: Form = 'natural';
  let lasting = 0;
  let bearLeft = 0;
  let pelt = 0;
  /** As a druid: who is bonded, who is watched over after a leap, when each companion last got Vigor, and the beat of what a tree or a spirit bear tells the party. */
  let bond: { to: number; left: number } | null = null;
  let ward: { to: number; left: number } | null = null;
  const vigored = new Map<number, number>();
  let beat = 0;
  let given = 0;
  let wardedFor = 0;
  /** Seconds since the druid was last the spirit bear, counted down: a companion's share may still be on its way. */
  let lately = 0;
  /** What a druid has laid on this player, in seconds left: of whatever calling they are. */
  let vigor = 0;
  let instinct = 0;
  let howl = 0;
  let run = 0;
  let sheltered = 0;
  let quick = 0;
  let tied: { by: number; left: number } | null = null;
  let kept: { by: number; left: number } | null = null;
  let herd: { by: number; left: number } | null = null;
  /** The creatures this player's party has marked, and those a paw has rent, by their number: seconds left. */
  const marks = new Map<number, number>();
  const rent = new Map<number, number>();
  /** Until Primal Resilience counts again. */
  let resilient = 0;

  const away = (p: Person): number => Math.hypot(p.x - me.x, p.z - me.z);
  /** The living companions of the player's party within reach, the player left out. */
  const mates = (within: number): Person[] => {
    const people = host.players();
    const own = people.find((p) => p.id === mine())?.party ?? 0;
    return own ? people.filter((p) => p.id !== mine() && p.party === own && p.hp > 0 && away(p) <= within) : [];
  };
  /** A druid who holds something for this player has to live and to be near enough. */
  const holds = (by: number): boolean => host.players().some((p) => p.id === by && p.hp > 0 && away(p) <= RULES.tether);

  /** The share of a blow that lands on the druid, after hide, pack and pelt. */
  const shield = (): number => {
    if (!druid) return 1;
    const hide = bearLeft > 0 && (form === 'natural' || form === 'wolf') ? RULES.hide.bear : RULES.hide[form];
    const pack = 1 - Math.min(mates(RULES.pack.within).length * RULES.pack.each, RULES.pack.most);
    return Math.max(hide * pack * (pelt > 0 ? 1 - RULES.pelt.off : 1), RULES.least);
  };
  /** Whether the druid stands behind a ward of their own right now: Primal Resilience counts a bite taken so. */
  const guarding = (): boolean => pelt > 0 || form === 'ancient' || form === 'primal';
  function resilience(): void {
    if (!druid || resilient > 0) return;
    resilient = RULES.resilience.every;
    host.hasten(RULES.resilience.off);
  }

  function enter(next: Form, lasts = 0): void {
    if (next === 'ancient' || next === 'primal') {
      if (form !== 'ancient' && form !== 'primal') before = form;
      lasting = lasts;
    }
    if (next === form) return;
    if (form === 'bear') bearLeft = RULES.bearLingers;
    form = next;
    host.shaped(form);
  }
  /** A short-lived shape ends: back into the one it came from. */
  function settle(): void {
    lasting = 0;
    if (form === 'ancient' || form === 'primal') enter(before);
  }

  /** Whom a skill for one companion goes to: the one picked on the party's frames, else the one `best` finds, else (where that helps) the druid. */
  function whom(self: boolean, best: (near: Person[]) => Person): number | null {
    const near = mates(RULES.near);
    const picked = host.friend();
    if (picked !== null && near.some((p) => p.id === picked)) return picked;
    return near.length ? best(near).id : self ? mine() : null;
  }
  const weakest = (near: Person[]): Person => near.reduce((low, p) => (p.hp < low.hp ? p : low));
  const nearest = (near: Person[]): Person => near.reduce((close, p) => (away(p) < away(close) ? p : close));
  const longestWithout = (near: Person[]): Person => near.reduce((old, p) => ((vigored.get(p.id) ?? 0) < (vigored.get(old.id) ?? 0) ? p : old));
  const tell = (kind: string, foe?: number, amount?: number): void => {
    host.send({ t: 'act', kind, foe, amount });
    act(mine(), kind, foe, amount, true);
  };
  const said = (skill: string, to: number): void => void (to !== mine() && host.toast(`${skill}: ${host.nameOf(to)}`));

  /** What a druid's skill does to a player, whoever sent it. `mate`: it comes from the player or from someone of their party near them. True when the word was one of these. */
  function act(from: number, kind: string, index: number | undefined, amount: number | undefined, mate: boolean): boolean {
    const own = from === mine();
    const meant = index === mine() && mate;
    if (kind === 'mark') {
      if (mate && index !== undefined) marks.set(index, RULES.mark.lasts);
    } else if (kind === 'rend') {
      if (index !== undefined) rent.set(index, RULES.paw.lasts);
    } else if (kind === 'vigor') {
      if (meant) vigor = RULES.vigor.lasts;
      if (meant && !own) host.toast("Nature's Vigor quickens you");
    } else if (kind === 'bond') {
      if (meant && !own) {
        tied = { by: from, left: RULES.bond.lasts };
        host.toast(`Root Bond: ${host.nameOf(from)}`);
      }
    } else if (kind === 'unbond') {
      // The druid has bonded with someone else: one bond at a time.
      if (index === mine() && tied?.by === from) tied = null;
    } else if (kind === 'instinct') {
      if (meant) instinct = RULES.instinct.lasts;
      if (meant && !own) host.toast('Your next blow will strike harder');
    } else if (kind === 'howl') {
      if (mate) howl = RULES.howl.lasts;
      // The pack hears its druid howl.
      if (mate && !own) {
        host.cue('howl');
        host.toast('The howl quickens you');
      }
    } else if (kind === 'run') {
      if (mate) run = RULES.run.lasts;
      if (mate && !own) host.toast('You run with the pack');
    } else if (kind === 'ward') {
      if (meant && !own) kept = { by: from, left: RULES.leap.lasts };
    } else if (kind === 'shelter') {
      if (mate && !own) sheltered = 1.6;
    } else if (kind === 'herd') {
      if (mate) quick = 1.6;
      if (mate && !own) herd = { by: from, left: 1.6 };
    } else if (kind === 'borne') {
      // Harm a companion passes on: only taken from someone this druid really holds something for.
      const owed = druid && index === mine() && !own && (bond?.to === from || ward?.to === from || wardedFor === from || lately > 0);
      if (owed && amount && amount > 0 && amount < 5000) {
        if (wardedFor === from) wardedFor = 0;
        host.harm(Math.max(Math.round(amount * shield()), 1));
        if (guarding()) resilience();
      }
    } else return false;
    return true;
  }

  return {
    get form(): Form {
      return form;
    },
    /** Whether the druid stands as the tree: no step, no blow. */
    get rooted(): boolean {
      return form === 'ancient';
    },
    /** Whether the druid is an animal right now: what needs hands waits. */
    get beast(): boolean {
      return form !== 'natural';
    },
    /**
     * Takes a shape. By a skill (`byHand` false): the spirit bear does everything as it is, any other shape gives
     * way. By hand: only the three lasting shapes, and a short-lived one ends for it.
     */
    shift(to: Form | undefined, byHand = false): void {
      if (!druid || !to) return;
      if (byHand) {
        if (to === 'ancient' || to === 'primal') return;
        lasting = 0;
        before = to;
        return enter(to);
      }
      if (form === 'primal') {
        if (to !== 'ancient') before = to;
        return;
      }
      enter(to);
    },
    /** The tree lets go of the ground. */
    uproot: settle,
    /** Why a skill cannot be used right now, in words for the player; nothing when it can. */
    cannot(skill: Skill): string | null {
      if ((skill.effect === 'bond' || skill.effect === 'leap') && !mates(RULES.near).length) return 'Nobody of your party is near';
      return null;
    },
    /** A skill that does nothing to a creature. False when it is none of the druid's; else whom it went to (a player's number), or true where it is the druid's own or the whole party's. */
    release(skill: Skill): number | boolean {
      let went: number | true = true;
      if (skill.effect === 'pelt') {
        pelt = RULES.pelt.lasts;
        host.cue('druid-bear');
        host.toast('Your pelt thickens');
      } else if (skill.effect === 'vigor') {
        const to = whom(true, longestWithout) ?? mine();
        vigored.set(to, ++given);
        tell('vigor', to);
        went = to;
        said(skill.name, to);
      } else if (skill.effect === 'bond') {
        const to = whom(false, weakest);
        if (to === null) return true;
        if (bond && bond.to !== to) host.send({ t: 'act', kind: 'unbond', foe: bond.to });
        bond = { to, left: RULES.bond.lasts };
        tell('bond', to);
        went = to;
        said(skill.name, to);
      } else if (skill.effect === 'instinct') {
        const to = whom(true, nearest) ?? mine();
        tell('instinct', to);
        went = to;
        said(skill.name, to);
      } else if (skill.effect === 'howl') {
        host.cue('howl');
        tell('howl');
        host.toast('The pack is quick');
      } else if (skill.effect === 'run') {
        host.cue('bark');
        tell('run');
        host.toast('You run with the pack');
      } else if (skill.effect === 'leap') {
        const to = whom(false, weakest);
        const at = host.players().find((p) => p.id === to);
        if (to === null || !at) return true;
        ward = { to, left: RULES.leap.lasts };
        host.cue('whoosh');
        host.leap(at);
        tell('ward', to);
        went = to;
        said(skill.name, to);
      } else if (skill.effect === 'roots') {
        enter('ancient', RULES.roots.lasts);
        beat = 0;
        host.toast('You take root');
      } else if (skill.effect === 'avatar') {
        enter('primal', RULES.avatar.lasts);
        beat = 0;
        host.cue('spirit-bear');
        host.toast('The wild stands in you');
      } else return false;
      return went;
    },
    /** A druid's blow has landed on these creatures: they are marked for the party. */
    mark(struck: number[]): void {
      if (druid) for (const index of struck) if (index >= 0) tell('mark', index);
    },
    /** The druid's signs on a creature, for the row under its frame: the party's mark, and a hide a paw has rent. */
    woes(index: number): Woe[] {
      const list: Woe[] = [];
      const [mark, torn] = [marks.get(index) ?? 0, rent.get(index) ?? 0];
      if (mark > 0) list.push({ id: 'mark', icon: 'huntmark', name: 'Mark of the Hunt', does: 'You and your party strike it 10% harder, and the plain attack comes a fifth sooner against it.', left: mark });
      if (torn > 0) list.push({ id: 'rent', icon: 'paw', name: 'Rent hide', does: 'Everybody strikes it 10% harder.', left: torn });
      return list;
    },
    /** Whether a creature carries the party's mark. */
    marked: (index: number): boolean => (marks.get(index) ?? 0) > 0,
    /** How much harder this player strikes a creature: for its mark, and for a paw that has rent it. */
    bonus: (index: number): number => ((marks.get(index) ?? 0) > 0 ? 1 + RULES.mark.harder : 1) * ((rent.get(index) ?? 0) > 0 ? 1 + RULES.paw.rent : 1),
    /** Predator's Instinct, used up by the blow that asks. */
    blow(): number {
      if (instinct <= 0) return 1;
      instinct = 0;
      return 1 + RULES.instinct.harder;
    },
    /** How much sooner the plain attack comes again, against this creature. */
    quick: (index: number): number => (howl > 0 ? 1 + RULES.howl.quicker : 1) * (quick > 0 ? 1 + RULES.avatar.quicker : 1) * ((marks.get(index) ?? 0) > 0 ? 1 + RULES.mark.quicker : 1),
    /** How much quicker a spell is drawn up. */
    get swift(): number {
      return (howl > 0 ? 1 + RULES.howl.quicker : 1) * (quick > 0 ? 1 + RULES.avatar.quicker : 1);
    },
    /** The share of the pause after a skill that is left. */
    get pause(): number {
      return vigor > 0 ? 1 - RULES.vigor.pause : 1;
    },
    /** How fast the waits run: a little faster with a living druid of the party near, who is not the player. */
    get rate(): number {
      return mates(RULES.near).some((p) => p.calling === DRUID) ? 1 / (1 - RULES.rhythm) : 1;
    },
    /** How fast the player goes, against a walk. */
    get pace(): number {
      return (run > 0 ? 1 + RULES.run.faster : 1) * (form === 'wolf' ? RULES.wolfPace : 1);
    },
    /** A bite went wide. */
    missed: resilience,
    /**
     * A bite meant for this player: what of it lands on them. A druid's hide, pack and pelt come off first; then a
     * tree's shelter; then a leap takes all of it, or a bond or the spirit bear a share, and that part is passed on
     * to the druid who holds it. Nothing is passed on twice: what arrives so lands (`borne`).
     */
    takes(amount: number): number {
      let left = amount * shield();
      if (sheltered > 0) left *= 1 - RULES.roots.shelter;
      if (druid && guarding()) resilience();
      if (kept && holds(kept.by)) {
        host.send({ t: 'act', kind: 'borne', foe: kept.by, amount: left });
        kept = null;
        return 0;
      }
      const shares: [number, number][] = [];
      if (tied && holds(tied.by)) shares.push([RULES.bond.share, tied.by]);
      if (herd && holds(herd.by)) shares.push([RULES.avatar.share, herd.by]);
      // Of a bond and a spirit bear the larger share counts, not both.
      const [share, by] = shares.sort((a, b) => b[0] - a[0])[0] ?? [0, 0];
      if (share > 0) {
        host.send({ t: 'act', kind: 'borne', foe: by, amount: left * share });
        left *= 1 - share;
      }
      return left;
    },
    act,
    /** Beaten: the druid lies in their own shape, and holds nothing for anybody any more. */
    fallen(): void {
      lasting = 0;
      bearLeft = 0;
      pelt = 0;
      bond = null;
      ward = null;
      before = 'natural';
      if (form !== 'natural') {
        form = 'natural';
        host.shaped(form);
      }
    },
    update(dt: number, moving: boolean): void {
      const down = (left: number): number => Math.max(left - dt, 0);
      [vigor, instinct, howl, run, sheltered, quick, pelt, bearLeft, resilient] = [vigor, instinct, howl, run, sheltered, quick, pelt, bearLeft, resilient].map(down);
      for (const held of [tied, kept, herd, bond, ward]) if (held) held.left -= dt;
      if (tied && tied.left <= 0) tied = null;
      if (kept && kept.left <= 0) kept = null;
      if (herd && herd.left <= 0) herd = null;
      if (bond && bond.left <= 0) bond = null;
      if (ward && ward.left <= 0) {
        // The blow may still be on its way from the companion's game: it is owed a moment longer.
        wardedFor = ward.to;
        ward = null;
      }
      for (const row of [marks, rent]) for (const [index, left] of row) left - dt <= 0 ? row.delete(index) : row.set(index, left - dt);
      if (!druid) return;
      lately = form === 'primal' ? 2 : down(lately);
      // The tree cannot walk: the first step lets go of the ground.
      if (form === 'ancient' && moving) settle();
      if (lasting > 0 && (lasting -= dt) <= 0) settle();
      // A tree and a spirit bear say so to the party again and again: whoever stands near has it for as long as they do.
      if ((form === 'ancient' || form === 'primal') && (beat -= dt) <= 0) {
        beat = 1;
        tell(form === 'ancient' ? 'shelter' : 'herd');
      }
    },
    /** What lies on the player right now, for the row of signs beside their frame. */
    boons(): Boon[] {
      const list: Boon[] = [];
      const add = (id: string, name: string, left?: number, who?: number): void => void list.push({ id, name, left, with: who === undefined ? undefined : host.nameOf(who) });
      if (lasting > 0 && form === 'ancient') add('roots', 'Deep Roots', lasting);
      if (lasting > 0 && form === 'primal') add('avatar', 'Avatar of the Wild', lasting);
      if (pelt > 0) add('pelt', 'Winter Pelt', pelt);
      if (bond) add('bond', 'Root Bond', bond.left, bond.to);
      if (ward) add('leap', 'Protective Leap', ward.left, ward.to);
      if (tied) add('bond', 'Root Bond', tied.left, tied.by);
      if (kept) add('leap', 'Protective Leap', kept.left, kept.by);
      if (herd) add('avatar', 'Avatar of the Wild', undefined, herd.by);
      if (sheltered > 0) add('roots', 'Deep Roots');
      if (vigor > 0) add('vigor', "Nature's Vigor", vigor);
      if (instinct > 0) add('instinct', "Predator's Instinct", instinct);
      if (howl > 0) add('howl', 'Hunting Howl', howl);
      if (run > 0) add('run', 'Run with the Pack', run);
      const pack = druid ? Math.min(mates(RULES.pack.within).length * RULES.pack.each, RULES.pack.most) : 0;
      if (pack > 0) add('packstrength', 'Strength of the Pack');
      if (!druid && mates(RULES.near).some((p) => p.calling === DRUID)) add('rhythm', "Nature's Rhythm");
      return list;
    },
  };
}
