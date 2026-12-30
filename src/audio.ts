import { lang } from './lang.ts';
import { whispers, type Whispers } from './whispers.ts';
import type { Voice } from './beasts.ts';
import type { ZoneId } from '../shared/protocol.ts';

/**
 * The glade's sound: its own score (public/audio/dusk-village.mp3, composed for Glowmere) on a loop,
 * and a short harp figure for greetings. The files ship with the game, so it also plays without internet.
 */

const midi = (note: number): number => 440 * 2 ** ((note - 69) / 12);
export const MUSIC_VOLUME = 0.7;
export const FIGHT_VOLUME = 0.6;
/** How loud an inn's music is against the village score's place: it is a steady piece, set to lie well under the score's loud passages. */
export const INN_VOLUME = 0.65;
/** How loud Vinegloom's own piece is against the village score's place: it is about as loud as the score, and plays a little under it. */
export const GLOOM_VOLUME = 0.85;
/** How loud Amberford's own piece is against the village score's place: it measures as loud as the score, and plays a little under it, for the long stays in town. */
export const AMBERFORD_VOLUME = 0.9;
/**
 * The pieces that take the village score's place somewhere: each with its file in public/audio, how loud it
 * plays against the score's place, and what it suits. A piece is named and tagged for the kind of place it is for
 * (whose land, what sort of place, what mood), not for the one land it was first made for, so that it is used
 * again (Antonia, 2026-12-30: "those songs can be reused for similar things - maybe tag them accordingly"): a new
 * land takes the piece whose tags fit it, and a new piece is only composed when none does. The game does not read
 * the tags; the Music tab of the test page shows them. The seven without a name for their level were composed on
 * 2026-12-30 and measure about as loud as the score: a piece that holds one level all through is set lower than
 * one with quiet stretches, and the dark places lower than a town.
 */
export const PLACE_MUSIC = {
  tavern: ['tavern.mp3', INN_VOLUME, ['inn', 'indoors', 'cheerful']],
  gloom: ['gloom.mp3', GLOOM_VOLUME, ['dimming', 'ruins', 'wilds', 'sad']],
  elfcity: ['amberford.mp3', AMBERFORD_VOLUME, ['elves', 'city', 'water', 'night', 'calm']],
  forest: ['willow-road.mp3', 0.9, ['elves', 'forest', 'road', 'calm']],
  coast: ['pirate-cove.mp3', 0.85, ['pirates', 'coast', 'sea', 'ship', 'cheerful']],
  farm: ['farmland.mp3', 0.9, ['humans', 'farmland', 'village', 'road', 'calm']],
  castle: ['stagwall.mp3', 0.9, ['humans', 'city', 'castle', 'proud']],
  deep: ['underground.mp3', 0.7, ['cave', 'cellar', 'mine', 'wary']],
  undead: ['undead.mp3', 0.8, ['undead', 'graves', 'haunted', 'sad']],
  snow: ['whitestair.mp3', 0.9, ['snow', 'mountains', 'dwarves', 'gnomes', 'calm']],
} as const;
export type PlaceMusic = keyof typeof PLACE_MUSIC;
/**
 * The lands with music of their own, and which piece each plays (several lands may share one). An inn plays the
 * inns' piece by being an inn; a land that is not named here plays the village score (the Dawnglade, and the
 * jungle of the Tangle and the Howling Wilds). `undead` was composed for the undead's country, which is not built:
 * until it is, the piece plays where the dead walk today.
 */
export const LAND_MUSIC: Partial<Record<ZoneId, PlaceMusic>> = {
  gloom: 'gloom', sunken: 'gloom',
  town: 'elfcity',
  road: 'forest',
  sea: 'coast', isle: 'coast',
  fields: 'farm', drove: 'farm', spire: 'farm',
  stagwall: 'castle',
  cave: 'deep', cellars: 'deep', granary: 'deep', hold: 'deep', mine: 'deep',
  barrow: 'undead', grotto: 'undead', heron: 'undead',
  frost: 'snow',
};
const VOLUME_KEY = 'glimmerholt.volume';
/** Where the three wingbeats lie in public/audio/flap.mp3: start and length in seconds. */
const FLAPS: [from: number, long: number][] = [[0.06, 0.3], [0.86, 0.36], [1.85, 0.34]];
const EFFECTS_KEY = 'glimmerholt.effects';
const saved = (key: string, fallback: number): number => Math.min(Math.max(Number(localStorage.getItem(key) ?? fallback) || 0, 0), 1);
/** How long a fight has to be over before the village music returns, in milliseconds. */
const CALM_AFTER = 4000;

/** The villagers whose greetings are recorded, in public/voice. */
const VOICED = ['maren', 'tavik', 'odra', 'pell'];

/**
 * The boons that are heard as a recording of their own in place of the chime, by the skill that lays them:
 * public/audio/boon-<skill>.mp3, and how loud it is played (docs/sound-sources.md says where each comes from).
 */
const BOON_CLIPS: Record<string, number> = { bless: 1 };

export class GladeAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private place: PlaceMusic | null = null;
  private villageGain: GainNode | null = null;
  private readonly pieces = new Map<PlaceMusic, { music: HTMLAudioElement; gain: GainNode; rest: number }>();
  private musicGain: GainNode | null = null;
  private hush: GainNode | null = null;
  private saidAt = 0;
  private fightGain: GainNode | null = null;
  private fightLoop: AudioBuffer | null = null;
  private bossLoop: AudioBuffer | null = null;
  /** Whether the loop that is playing is the one for a strong creature. */
  private fightIsBoss = false;
  private fightSource: AudioBufferSourceNode | null = null;
  private calmTimer = 0;
  private musicLevel = saved(VOLUME_KEY, 0.6);
  private effectsLevel = saved(EFFECTS_KEY, 0.8);

  /** Must be called from a click or key press, browsers do not start sound on their own. */
  start(): void {
    if (this.ctx) return;
    const ctx = new AudioContext();
    const master = ctx.createGain();
    master.gain.value = 0.5 * this.effectsLevel;
    master.connect(ctx.destination);
    this.ctx = ctx;
    this.master = master;

    // The village score runs through its own fader, so it can make room for the fight music.
    const music = new Audio(`${import.meta.env.BASE_URL}audio/dusk-village.mp3`);
    music.loop = true;
    const musicGain = ctx.createGain();
    musicGain.gain.value = MUSIC_VOLUME * this.musicLevel;
    // The village music runs through one more gain, which closes while a success tune plays.
    const hush = ctx.createGain();
    this.villageGain = ctx.createGain();
    // And through a last one, which a spirit hears the music through: far off.
    this.dim = ctx.createGain();
    ctx.createMediaElementSource(music).connect(this.villageGain).connect(musicGain).connect(hush).connect(this.dim).connect(ctx.destination);
    this.hush = hush;
    this.begin(music);
    this.musicGain = musicGain;
    if (this.place) this.score(this.place);

    // The fight music is a short loop (public/audio/fight-loop.wav); a decoded buffer loops without a gap.
    const fightGain = ctx.createGain();
    fightGain.gain.value = 0;
    fightGain.connect(ctx.destination);
    this.fightGain = fightGain;
    void fetch(`${import.meta.env.BASE_URL}audio/fight-loop.wav`)
      .then((response) => response.arrayBuffer())
      .then((bytes) => ctx.decodeAudioData(bytes))
      .then((buffer) => (this.fightLoop = buffer))
      // Without the file a fight is simply fought without drums.
      .catch(() => {});
    // A fight with a strong creature has music of its own (public/audio/fight-boss.mp3). While that file is not
    // there, such a fight is played to the ordinary fight loop.
    void fetch(`${import.meta.env.BASE_URL}audio/fight-boss.mp3`)
      .then((response) => (response.ok && (response.headers.get('content-type') ?? '').startsWith('audio') ? response.arrayBuffer() : Promise.reject(new Error('no boss music'))))
      .then((bytes) => ctx.decodeAudioData(bytes))
      .then((buffer) => (this.bossLoop = buffer))
      .catch(() => {});
  }

  /**
   * Starts a piece of music. A game that came back by itself after a reload had no click yet, and a browser plays
   * nothing before one: the piece then starts with the first click or key, if `still` holds by then.
   */
  private begin(music: HTMLAudioElement, still: () => boolean = () => true): void {
    void music.play().catch(() => {
      const wake = (): void => {
        void this.ctx?.resume();
        if (still()) void music.play().catch(() => {});
      };
      window.addEventListener('pointerdown', wake, { once: true });
      window.addEventListener('keydown', wake, { once: true });
    });
  }

  /**
   * Where a place has music of its own, the village score gives way to it: in an inn to the inns' piece
   * (public/audio/tavern.mp3, "Oakbeam Tavern", which Antonia brought on 2026-12-30), in Vinegloom and the vaults
   * under it to that land's (public/audio/gloom.mp3, composed for it with Artlist the same day), and in the lands
   * `LAND_MUSIC` names to theirs (eight pieces composed the same way that evening). `place` names the piece, null
   * brings the village score back. The two are crossfaded before the common music fader, so combat and success
   * cues still take priority. A piece is minutes long: it is played as it arrives and not decoded whole, rests
   * once the player has left, and goes on from there at the next visit.
   */
  score(place: PlaceMusic | null): void {
    this.place = place;
    const ctx = this.ctx;
    const music = this.musicGain;
    if (!ctx || !music || !this.villageGain) return;
    if (place && !this.pieces.has(place)) {
      const piece = new Audio(`${import.meta.env.BASE_URL}audio/${PLACE_MUSIC[place][0]}`);
      piece.loop = true;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      ctx.createMediaElementSource(piece).connect(gain).connect(music);
      this.pieces.set(place, { music: piece, gain, rest: 0 });
    }
    for (const [key, piece] of this.pieces) {
      const on = key === place;
      window.clearTimeout(piece.rest);
      if (on) this.begin(piece.music, () => this.place === key);
      // Away from its place it plays on until it has faded, then rests.
      else if (!piece.music.paused) piece.rest = window.setTimeout(() => piece.music.pause(), 2500);
      piece.gain.gain.setTargetAtTime(on ? PLACE_MUSIC[key][1] : 0, ctx.currentTime, 0.42);
    }
    this.villageGain.gain.setTargetAtTime(place ? 0 : 1, ctx.currentTime, 0.42);
  }

  /** Switches between the village score and the fight loop. Leaving a fight waits a moment, so a short lull does not flip the music. */
  setFighting(fighting: boolean, boss = false): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicGain || !this.fightGain || !this.fightLoop) return;
    const now = ctx.currentTime;
    if (fighting) {
      // A fight that flares up again cancels the return to the village score.
      window.clearTimeout(this.calmTimer);
      this.calmTimer = 0;
      const grand = boss && !!this.bossLoop;
      // A strong creature joins the fight, or the last one falls: the other loop takes over.
      if (this.fightSource && grand !== this.fightIsBoss) {
        this.fightSource.stop(now + 0.4);
        this.fightSource = null;
      }
      if (this.fightSource) return;
      this.fightIsBoss = grand;
      const source = ctx.createBufferSource();
      source.buffer = grand && this.bossLoop ? this.bossLoop : this.fightLoop;
      source.loop = true;
      source.connect(this.fightGain);
      source.start();
      this.fightSource = source;
      this.fightGain.gain.setTargetAtTime(FIGHT_VOLUME * this.musicLevel, now, 0.15);
      this.musicGain.gain.setTargetAtTime(0, now, 0.4);
      return;
    }
    // This is asked every frame: the wait is started once and then left to run out.
    if (!this.fightSource || this.calmTimer) return;
    this.calmTimer = window.setTimeout(() => {
      this.calmTimer = 0;
      const source = this.fightSource;
      if (!source || !this.fightGain || !this.musicGain) return;
      this.fightSource = null;
      this.fightGain.gain.setTargetAtTime(0, ctx.currentTime, 0.8);
      this.musicGain.gain.setTargetAtTime(MUSIC_VOLUME * this.musicLevel, ctx.currentTime, 1.2);
      source.stop(ctx.currentTime + 4);
    }, CALM_AFTER);
  }

  /** Loudness of the music, from 0 (silent) to 1. Remembered on this device. */
  get musicVolume(): number {
    return this.musicLevel;
  }

  set musicVolume(level: number) {
    this.musicLevel = Math.min(Math.max(level, 0), 1);
    localStorage.setItem(VOLUME_KEY, String(this.musicLevel));
    if (!this.ctx || !this.musicGain || !this.fightGain) return;
    const now = this.ctx.currentTime;
    this.musicGain.gain.setTargetAtTime(this.fightSource ? 0 : MUSIC_VOLUME * this.musicLevel, now, 0.05);
    this.fightGain.gain.setTargetAtTime(this.fightSource ? FIGHT_VOLUME * this.musicLevel : 0, now, 0.05);
  }

  /** Loudness of voices and sound effects, from 0 (silent) to 1. Remembered on this device. */
  get effectsVolume(): number {
    return this.effectsLevel;
  }

  set effectsVolume(level: number) {
    this.effectsLevel = Math.min(Math.max(level, 0), 1);
    localStorage.setItem(EFFECTS_KEY, String(this.effectsLevel));
    if (this.ctx && this.master) this.master.gain.setTargetAtTime(0.5 * this.effectsLevel, this.ctx.currentTime, 0.05);
  }

  private pluck(frequency: number, at: number, level: number, ring = 2.2): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = frequency;
    const fade = ctx.createGain();
    fade.gain.setValueAtTime(0, at);
    fade.gain.linearRampToValueAtTime(level, at + 0.012);
    fade.gain.exponentialRampToValueAtTime(0.0001, at + ring);
    osc.connect(fade);
    fade.connect(this.master);
    osc.start(at);
    osc.stop(at + ring + 0.1);
  }

  /** Plays one of the short recorded sounds in public/audio. */
  private playing: HTMLAudioElement | null = null;

  // A browser refuses a sound until the player has touched the page (after a reload straight back into the game,
  // say): such a sound is simply not heard. Every `play()` here catches that refusal.
  private clip(name: string, share = 1, rate = 1): void {
    if (!this.ctx) return;
    const clip = new Audio(`${import.meta.env.BASE_URL}audio/${name}.mp3`);
    clip.volume = this.effectsLevel * share;
    // Played slower or faster, a clip sinks or rises in pitch with it: a bigger animal, a voice that is never quite the same twice.
    clip.preservesPitch = rate === 1;
    clip.playbackRate = rate;
    void clip.play().catch(() => {});
  }

  /** One step of a quest done: something picked up, lit or slain. */
  questStep(): void {
    this.clip('quest-step', 0.7);
  }

  /**
   * Everything a quest asked for is done out in the field; now it only has to be handed in. A short swell of a
   * cymbal over the music, which plays on.
   */
  questReady(): void {
    this.clip('quest-ready', 0.75);
  }

  /** Glimmer coming in: picked up, paid out or earned by selling. */
  coin(): void {
    this.clip('coin', 0.8);
  }

  /** Asking someone into the party, or being asked: a short drum call. */
  partyCall(): void {
    this.clip('party-call', 0.85);
  }

  /** A new quest: a drum figure. */
  questTaken(): void {
    this.clip('quest-taken');
  }

  /**
   * Paper taken in hand: the quest book opening or closing, a talk's window coming up, a quest's page turned to
   * (Antonia, 2026-12-30; public/audio/paper.mp3 is the first sound of a foley recording she chose, cut out by
   * `ffmpeg -ss 0.06 -t 0.70`). Never quite the same twice, and once where two pages change in one moment.
   */
  private papered = 0;
  paper(): void {
    const now = performance.now();
    if (now - this.papered < 150) return;
    this.papered = now;
    this.clip('paper', 0.75, 0.94 + Math.random() * 0.12);
  }

  /** A blow landing in a fight. `share` is how loud it is: full for the player's own hit, less for a bite taken. */
  hit(share: number): void {
    this.clip('whack', share);
  }

  /**
   * One beat of a bird's wings (public/audio/flap.mp3 holds three, of which one is played), `share` loud: fainter the
   * further off the bird is. The recording is decoded once, so a beat costs next to nothing.
   */
  private flaps: AudioBuffer | null = null;
  private flapsLoading = false;

  flap(share: number): void {
    const ctx = this.ctx;
    if (!ctx || share <= 0) return;
    if (!this.flaps) {
      if (this.flapsLoading) return;
      this.flapsLoading = true;
      void fetch(`${import.meta.env.BASE_URL}audio/flap.mp3`)
        .then((response) => response.arrayBuffer())
        .then((bytes) => ctx.decodeAudioData(bytes))
        .then((buffer) => (this.flaps = buffer))
        .catch(() => {
          this.flapsLoading = false;
        });
      return;
    }
    const [from, long] = FLAPS[Math.floor(Math.random() * FLAPS.length)];
    const beat = ctx.createBufferSource();
    beat.buffer = this.flaps;
    beat.playbackRate.value = 0.92 + Math.random() * 0.16;
    const loud = ctx.createGain();
    loud.gain.value = 0.35 * this.effectsLevel * Math.min(share, 1);
    beat.connect(loud).connect(ctx.destination);
    beat.start(0, from, long);
  }

  /**
   * The player's own voice with a blow, a shot or a thrown spell: a man's short grunt (public/audio/attack-m.mp3),
   * never twice at quite the same pitch. A woman strikes without a sound of her own: with a blow every second it
   * was one long grunting (Antonia, 2026-12-28).
   */
  attack(male: boolean): void {
    if (male) this.clip('attack-m', 0.55, 0.95 + Math.random() * 0.1);
  }

  /** The player's own voice when a bite lands: one grunt for a man, one of six pain noises for a woman. */
  hurt(male: boolean): void {
    this.clip(male ? 'hurt' : `hurt-f-${1 + Math.floor(Math.random() * 6)}`, 0.8);
  }

  /** Running water, made here from hushed noise: the fountain of Amberford, louder the nearer the listener stands (0 to 1). */
  private waterGain: GainNode | null = null;

  water(share: number): void {
    const ctx = this.ctx;
    if (!ctx || (!this.waterGain && share <= 0)) return;
    if (!this.waterGain) {
      const hiss = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
      const samples = hiss.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      const source = ctx.createBufferSource();
      source.buffer = hiss;
      source.loop = true;
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 1500;
      band.Q.value = 0.55;
      const low = ctx.createBiquadFilter();
      low.type = 'highpass';
      low.frequency.value = 450;
      this.waterGain = ctx.createGain();
      this.waterGain.gain.value = 0;
      source.connect(band).connect(low).connect(this.waterGain).connect(ctx.destination);
      source.start();
    }
    this.waterGain.gain.setTargetAtTime(0.08 * this.effectsLevel * Math.min(Math.max(share, 0), 1), ctx.currentTime, 0.4);
  }

  /** A door opened, going into a house or out of it (public/audio/door.mp3). */
  door(): void {
    this.clip('door', 0.8);
  }

  /**
   * A fire crackling (public/audio/kindle.mp3), louder the nearer the listener stands to one (0 to 1): a hearth in
   * the inn, a camp fire, a forge. It is decoded first, so that it goes round without a gap.
   */
  private hearthGain: GainNode | null = null;
  private hearthLoading = false;

  hearth(share: number): void {
    const ctx = this.ctx;
    if (!ctx || (!this.hearthGain && share <= 0)) return;
    if (!this.hearthGain) {
      if (this.hearthLoading) return;
      this.hearthLoading = true;
      void fetch(`${import.meta.env.BASE_URL}audio/kindle.mp3`)
        .then((response) => response.arrayBuffer())
        .then((bytes) => ctx.decodeAudioData(bytes))
        .then((buffer) => {
          const loop = ctx.createBufferSource();
          loop.buffer = buffer;
          loop.loop = true;
          this.hearthGain = ctx.createGain();
          this.hearthGain.gain.value = 0;
          loop.connect(this.hearthGain).connect(ctx.destination);
          loop.start();
        })
        .catch(() => {
          this.hearthLoading = false;
        });
      return;
    }
    this.hearthGain.gain.setTargetAtTime(0.5 * this.effectsLevel * Math.min(Math.max(share, 0), 1), ctx.currentTime, 0.3);
  }

  /**
   * What a spirit hears instead of the world (src/whispers.ts): breath like whispering in a long room, and the
   * music far off. Asked every frame; it only acts when the answer changes, and waits until sound has started.
   */
  private dim: GainNode | null = null;
  private whisper: Whispers | null = null;
  private whisperOn = false;
  private whisperTimer = 0;
  private whisperUntil = 0;

  spirit(on: boolean): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || on === this.whisperOn) return;
    this.whisperOn = on;
    this.whisper ??= whispers(ctx, this.master);
    const voice = this.whisper;
    voice.level.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, on ? 0.9 : 0.45);
    this.dim?.gain.setTargetAtTime(on ? 0.28 : 1, ctx.currentTime, 0.7);
    window.clearInterval(this.whisperTimer);
    if (!on) return;
    // The breaths are written a few seconds ahead, and more is added before they run out.
    const ahead = (): void => {
      if (this.whisperUntil - ctx.currentTime > 2) return;
      const from = Math.max(ctx.currentTime, this.whisperUntil);
      voice.plan(from, 4);
      this.whisperUntil = from + 4;
    };
    ahead();
    this.whisperTimer = window.setInterval(ahead, 1000);
  }

  /** A burst of fire, for the flare. */
  fire(share = 1): void {
    this.clip('fire', 0.9 * share);
  }

  /** An arrow leaving the bow. */
  arrow(share = 1): void {
    this.clip('arrow', 0.9 * share);
  }

  /** A blow that goes wide: the swoosh of a miss. */
  miss(): void {
    this.clip('miss', 0.8);
  }

  /** The rustle of a backpack: long when a bag is opened, short when something is taken off, stowed or handed over. */
  bag(what: 'open' | 'equip'): void {
    this.clip(`bag-${what}`);
  }

  /**
   * Something is put on: heavy cloth (Antonia, 2026-12-30: "when equipping an item, use this sound";
   * public/audio/equip.mp3 is the recording she chose, its ends faded). Never quite the same twice.
   */
  wear(): void {
    this.clip('equip', 0.45, 0.96 + Math.random() * 0.08);
  }

  /**
   * An achievement unlocked: a flourish of its own (public/audio/achievement.mp3, a recording from Pixabay, see
   * docs/sound-sources.md), in place of the shimmer that a practice level and a bestiary mark share.
   */
  achievement(): void {
    this.clip('achievement', 0.55);
  }

  /** The rustle of hands busy with something on the ground, for as long as the work lasts (public/audio/rustle.mp3). */
  rustle(on: boolean): void {
    this.loop('rustle', on, 0.6);
  }

  /**
   * The jungle all around: birds, insects and far water, for as long as the player is in the Howling Wilds
   * (public/audio/jungle-loop.mp3, a minute of a field recording from Pixabay: docs/sound-sources.md). It may be
   * asked for every frame: a loop that is running is left alone.
   */
  jungle(on: boolean): void {
    this.loop('jungle-loop', on, 0.45);
  }

  /** Fire crackling while the Dusk Flare is gathered (public/audio/kindle.mp3). */
  kindle(on: boolean): void {
    this.loop('kindle', on, 0.7);
  }

  /** The sounds that go round for as long as something lasts, by file name. */
  private loops = new Map<string, HTMLAudioElement>();

  private loop(name: string, on: boolean, share: number): void {
    const running = this.loops.get(name);
    if (!on) {
      running?.pause();
      this.loops.delete(name);
      return;
    }
    if (!this.ctx || running) return;
    const clip = new Audio(`${import.meta.env.BASE_URL}audio/${name}.mp3`);
    clip.loop = true;
    clip.volume = this.effectsLevel * share;
    void clip.play().catch(() => {});
    this.loops.set(name, clip);
  }

  /** A long tune for a big moment. Only one plays at a time; the next one cuts the last one short. */
  private tune(name: string, share: number): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    this.playing?.pause();
    const tune = new Audio(`${import.meta.env.BASE_URL}audio/${name}.mp3`);
    this.playing = tune;
    tune.volume = this.effectsLevel * share;
    // The background music is silent for as long as the tune plays, then comes back softly.
    this.hush?.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
    const back = (): void => {
      if (this.playing === tune) this.hush?.gain.setTargetAtTime(1, ctx.currentTime, 0.7);
    };
    tune.addEventListener('ended', back);
    tune.addEventListener('error', back);
    void tune.play().catch(back);
  }

  /**
   * A quest handed in: the short fanfare over one short drum. The drum belongs to taking a quest and to
   * finishing one and to nothing else (Antonia, 2026-12-30: it used to sound whenever a quest was looked at).
   */
  questDone(): void {
    this.fanfare();
    this.clip('quest-drum', 0.6);
  }

  /** The short fanfare alone (public/audio/fanfare.mp3): an inn made one's home. */
  fanfare(): void {
    this.tune('fanfare', 0.7);
  }

  /** Stepping into the world: the same fanfare, a little softer. */
  entered(): void {
    this.tune('fanfare', 0.55);
  }

  /** A new level: a bright rising chime (level-up.mp3). */
  levelUp(): void {
    this.tune('level-up', 0.75);
  }

  /**
   * The short "hup" of someone jumping. A man's is made in the browser: a breath of noise, then a buzzing tone
   * that rises through two mouth-shaped filters.
   */
  jump(male: boolean): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    // A woman's jump is a recorded breath (public/audio/jump-f.mp3); a man's is still made here.
    if (!male) {
      this.clip('jump-f', 0.6);
      return;
    }
    const now = ctx.currentTime;
    const pitch = 138;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0, now);
    out.gain.linearRampToValueAtTime(0.55, now + 0.035);
    out.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
    out.connect(this.master);

    const voice = ctx.createOscillator();
    voice.type = 'sawtooth';
    voice.frequency.setValueAtTime(pitch, now);
    voice.frequency.exponentialRampToValueAtTime(pitch * 1.45, now + 0.13);
    voice.frequency.exponentialRampToValueAtTime(pitch * 1.2, now + 0.3);
    for (const [centre, level] of male ? [[620, 1], [1080, 0.5]] : [[820, 1], [1350, 0.5]]) {
      const mouth = ctx.createBiquadFilter();
      mouth.type = 'bandpass';
      mouth.frequency.value = centre;
      mouth.Q.value = 6;
      const share = ctx.createGain();
      share.gain.value = level;
      voice.connect(mouth).connect(share).connect(out);
    }
    voice.start(now);
    voice.stop(now + 0.32);

    const breath = ctx.createBufferSource();
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.07), ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length);
    breath.buffer = buffer;
    const airy = ctx.createBiquadFilter();
    airy.type = 'highpass';
    airy.frequency.value = 1800;
    const hush = ctx.createGain();
    hush.gain.value = 0.12;
    breath.connect(airy).connect(hush).connect(this.master);
    breath.start(now);
  }

  private speaking: HTMLAudioElement | null = null;

  /**
   * A villager's spoken greeting. The four of the glade have voices of their own (public/voice/<who>-<line>.mp3).
   * Everyone else says the elvish greeting that is shown, in a woman's or a man's voice
   * (public/voice/hail-<f|m>-<hail>.mp3); only where that cannot be played is there the small chime. A new greeting
   * cuts off the one before. `tongue` says which greeting `hail` is: one of the elves', a plain one, or a child's
   * (public/voice/<de/>child-<hail>.mp3, one recording for girls and boys). A child's voice is the grown-up's
   * recording played faster by `pitch` (above 1, from `villagerVoice`) with the pitch going along, which makes a
   * voice smaller as well as higher.
   */
  greet(who: string, line: number, hail: number, male: boolean, tongue: 'elven' | 'plain' | 'child' = 'elven', pitch = 1): void {
    if (!this.ctx) return;
    this.speaking?.pause();
    const own = VOICED.includes(who);
    // Someone who has no voice of their own and does not greet in the elves' tongue (`hail` below nought) is only chimed in.
    if (!own && hail < 0) return this.greetingChime();
    // A plain greeting is in the player's language, so it has a recording for each; the elves' tongue is one for all.
    const spoken = lang === 'de' ? 'de/' : '';
    const voice = male && pitch === 1 ? 'm' : 'f';
    const clip: HTMLAudioElement & { webkitPreservesPitch?: boolean } = new Audio(`${import.meta.env.BASE_URL}voice/${own ? `${spoken}${who}-${line}` : tongue === 'child' ? `${spoken}child-${hail}` : tongue === 'plain' ? `${spoken}plain-${voice}-${hail}` : `hail-${voice}-${hail}`}.mp3`);
    clip.volume = this.effectsLevel;
    if (pitch !== 1) {
      // Safari knew this switch under its own name for a long time.
      clip.preservesPitch = clip.webkitPreservesPitch = false;
      clip.playbackRate = pitch;
    }
    clip.play().catch(() => {
      if (!own) this.greetingChime();
    });
    this.speaking = clip;
  }

  /**
   * One line of the storyteller's voice over an opening (public/voice/<de/>opening/<name>.mp3). Tells how long the
   * line is, in seconds, or null where it cannot be played: then the line is only read. A new line cuts off the
   * one before, as a greeting does.
   */
  narrate(name: string): Promise<number | null> {
    this.speaking?.pause();
    const clip = new Audio(`${import.meta.env.BASE_URL}voice/${lang === 'de' ? 'de/' : ''}opening/${name}.mp3`);
    clip.volume = this.effectsLevel;
    this.speaking = clip;
    return new Promise((resolve) => {
      clip.addEventListener('loadedmetadata', () => resolve(Number.isFinite(clip.duration) ? clip.duration : null), { once: true });
      clip.addEventListener('error', () => resolve(null), { once: true });
      clip.play().catch(() => resolve(null));
    });
  }

  /** Stops whoever is speaking: a greeting, or the storyteller. */
  silence(): void {
    this.speaking?.pause();
  }

  /** The player's own figure says that something is too far away, in a woman's or a man's voice. Not more than once a second. */
  tooFar(male: boolean): void {
    if (!this.ctx || performance.now() - this.saidAt < 1200) return;
    this.saidAt = performance.now();
    const clip = new Audio(`${import.meta.env.BASE_URL}voice/${lang === 'de' ? 'de/' : ''}too-far-${male ? 'm' : 'f'}.mp3`);
    clip.volume = this.effectsLevel;
    void clip.play().catch(() => {});
  }

  /** One gliding tone: the building block of the small made-up sounds below. `at` delays it by so many seconds. */
  private glide(shape: OscillatorType, from: number, to: number, seconds: number, level: number, at = 0): void {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime + at;
    const voice = this.ctx.createOscillator();
    voice.type = shape;
    voice.frequency.setValueAtTime(from, now);
    voice.frequency.exponentialRampToValueAtTime(to, now + seconds);
    const loud = this.ctx.createGain();
    loud.gain.setValueAtTime(level, now);
    loud.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    voice.connect(loud).connect(this.master);
    voice.start(now);
    voice.stop(now + seconds + 0.05);
  }

  /**
   * A crow's caw, made here: a rough, nasal cry that falls a little, twice in a row. A harsh tone is torn by a fast
   * rattle and squeezed through the narrow band a beak gives it.
   */
  private caw(): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    for (const [at, long, pitch] of [[0, 0.22, 1], [0.27, 0.3, 0.94]]) {
      const now = ctx.currentTime + at;
      const voice = ctx.createOscillator();
      voice.type = 'sawtooth';
      voice.frequency.setValueAtTime(640 * pitch, now);
      voice.frequency.exponentialRampToValueAtTime(430 * pitch, now + long);
      const rattle = ctx.createOscillator();
      rattle.type = 'square';
      rattle.frequency.value = 68;
      const depth = ctx.createGain();
      depth.gain.value = 0.5;
      const torn = ctx.createGain();
      torn.gain.value = 0.5;
      rattle.connect(depth).connect(torn.gain);
      const beak = ctx.createBiquadFilter();
      beak.type = 'bandpass';
      beak.frequency.value = 1700;
      beak.Q.value = 1.4;
      const loud = ctx.createGain();
      loud.gain.setValueAtTime(0.0001, now);
      loud.gain.exponentialRampToValueAtTime(0.3, now + 0.02);
      loud.gain.setValueAtTime(0.3, now + long * 0.6);
      loud.gain.exponentialRampToValueAtTime(0.001, now + long);
      voice.connect(torn).connect(beak).connect(loud).connect(this.master);
      for (const part of [voice, rattle]) {
        part.start(now);
        part.stop(now + long + 0.05);
      }
    }
  }

  /** The small sounds of fights and trades that have no recording: each is a tone or two, shaped to suggest the thing. */
  /**
   * A boon lands (a blessing, a ward, a druid's gift); `from` is the skill or the thing that laid it, `share` how
   * loud, from 0 to 1. One with a recording of its own (`BOON_CLIPS`) is heard as that. Any other chimes: two
   * bright notes that climb, and a soft one over them, in one of five pitches by the letters of `from`, so each
   * kind of boon has its own.
   */
  boon(share: number, from: string): void {
    const level = BOON_CLIPS[from];
    if (level !== undefined) return this.clip(`boon-${from}`, level * share);
    const note = [523, 587, 659, 784, 880][[...from].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 5];
    this.glide('sine', note, note * 1.5, 0.26, 0.085 * share);
    this.glide('sine', note * 1.5, note * 2, 0.34, 0.07 * share, 0.11);
    this.glide('triangle', note * 3, note * 4, 0.5, 0.022 * share, 0.16);
  }

  /**
   * The wash of light that a boon for a whole party sends over the ground, heard under the boon's own sound
   * (public/audio/boon-wash.mp3: a shimmering swell from Pixabay that Antonia chose on 2026-12-30,
   * docs/sound-sources.md), a touch higher or lower each time. `share`, from 0 to 1, is how near it was called.
   */
  wash(share: number): void {
    this.clip('boon-wash', 0.9 * share, 0.96 + Math.random() * 0.08);
  }

  /** `share`, from 0 to 1, is how loud a druid's voice is heard: another player's is fainter the further off they stand. */
  cue(kind: 'growl' | Voice | 'roar' | 'shimmer' | 'whoosh' | 'thud' | 'frost' | 'mend' | 'clink' | 'splash' | 'howl' | 'druid-bear' | 'druid-roar' | 'spirit-bear', share = 1): void {
    if (kind === 'growl') this.glide('sawtooth', 95, 52, 0.32, 0.1);
    // A druid as a bear: the growl Antonia chose on 2026-12-30 (public/audio/druid-bear.mp3), never quite the same
    // twice. The bear's roar is the same growl slower and louder, the spirit bear's slower still and so deeper.
    else if (kind === 'druid-bear') this.clip('druid-bear', 0.75 * share, 0.94 + Math.random() * 0.12);
    else if (kind === 'druid-roar') this.clip('druid-bear', share, 0.82);
    else if (kind === 'spirit-bear') this.clip('druid-bear', share, 0.68);
    // A druid's howl to the pack: a wolf's own howl (public/audio/druid-howl.mp3, from Pixabay, chosen by Antonia
    // on 2026-12-30), a touch higher or lower each time.
    else if (kind === 'howl') this.clip('druid-howl', 0.8 * share, 0.97 + Math.random() * 0.06);
    else if (kind === 'caw') this.caw();
    // A great cat's snarl: one of three takes of the same animal (public/audio/snarl-1.mp3 to snarl-3.mp3), so two bites in a row differ.
    else if (kind === 'snarl') this.clip(`snarl-${1 + Math.floor(Math.random() * 3)}`, 0.5);
    // A spider's attack (public/audio/spider.mp3); its queen makes the same sound, far deeper.
    else if (kind === 'spider') this.clip('spider', 0.9, 0.96 + Math.random() * 0.08);
    else if (kind === 'spider-queen') this.clip('spider', 1, 0.7);
    // A wolf's bite: a short hoarse bark that drops into a growl.
    else if (kind === 'bark') {
      this.glide('sawtooth', 250, 130, 0.14, 0.12);
      this.glide('square', 125, 80, 0.14, 0.05);
      this.glide('sawtooth', 105, 58, 0.36, 0.08, 0.1);
    }
    // A boar's charge: a deep grunt with a squeal on top of it.
    else if (kind === 'grunt') {
      this.glide('sawtooth', 150, 72, 0.3, 0.13);
      this.glide('square', 75, 48, 0.3, 0.06);
      this.glide('triangle', 780, 1250, 0.16, 0.05, 0.05);
    }
    // A bat's screech: three thin cries, each falling.
    else if (kind === 'screech') [0, 0.07, 0.14].forEach((at, i) => this.glide('triangle', 4300 - i * 250, 2700, 0.06, 0.05, at));
    // A brute's bellow: long, low and rough.
    else if (kind === 'bellow') {
      this.glide('sawtooth', 135, 58, 0.6, 0.16);
      this.glide('square', 68, 36, 0.6, 0.08);
      this.glide('sawtooth', 205, 90, 0.35, 0.05, 0.05);
    }
    // A wisp's wail: a thin voice that rises, wavers and sinks away.
    else if (kind === 'wail') {
      this.glide('sine', 520, 1050, 0.35, 0.07);
      this.glide('sine', 1050, 430, 0.55, 0.06, 0.3);
      this.glide('triangle', 1570, 640, 0.5, 0.025, 0.32);
    }
    // A sludge falling on its prey: a wet slap, and a bubble that bursts after it.
    else if (kind === 'squelch') {
      this.glide('sine', 230, 52, 0.22, 0.17);
      this.glide('triangle', 430, 110, 0.13, 0.07, 0.04);
      this.glide('sine', 160, 330, 0.07, 0.06, 0.22);
    }
    // A rat's squeak (public/audio/rat.mp3: one short squeak), twice in quick succession and never quite at the same pitch; the
    // Matron, who is far bigger, squeaks an octave lower.
    else if (kind === 'rat' || kind === 'matron') {
      const deep = kind === 'matron' ? 0.5 : 1;
      this.clip('rat', 0.8, deep * (0.94 + Math.random() * 0.12));
      setTimeout(() => this.clip('rat', 0.6, deep * (1.05 + Math.random() * 0.12)), 150 / deep);
    }
    // A bear's roar: long and from deep in the chest, with a rattle on top.
    else if (kind === 'bear') {
      this.glide('sawtooth', 150, 58, 0.75, 0.17);
      this.glide('square', 76, 36, 0.75, 0.08);
      this.glide('sawtooth', 230, 110, 0.35, 0.05, 0.05);
    }
    // A bowstring let go, and the arrow's hiss after it.
    else if (kind === 'twang') {
      this.glide('triangle', 330, 170, 0.14, 0.12);
      this.glide('sine', 1500, 520, 0.22, 0.05, 0.04);
    }
    // Jaws that snap shut in a burst of water.
    else if (kind === 'snap') {
      this.glide('sine', 560, 120, 0.3, 0.12);
      this.glide('square', 260, 90, 0.07, 0.1, 0.1);
    }
    // A harpy's shriek as she stoops: high, rasping, rising and then falling away, with a second voice a little off it.
    else if (kind === 'shriek') {
      this.glide('sawtooth', 980, 1900, 0.16, 0.1);
      this.glide('sawtooth', 1900, 760, 0.42, 0.1, 0.16);
      this.glide('square', 1030, 1760, 0.16, 0.04);
      this.glide('square', 1760, 690, 0.42, 0.04, 0.16);
    }
    // A troll's roar as its club comes down: long, very low, and cracking at the top.
    else if (kind === 'troll') {
      this.glide('sawtooth', 115, 42, 0.8, 0.18);
      this.glide('square', 58, 28, 0.8, 0.09);
      this.glide('sawtooth', 190, 80, 0.45, 0.06, 0.08);
    }
    // A weevil's chitter as its snout stabs: five dry clicks, quick and uneven.
    else if (kind === 'chitter') [0, 0.045, 0.085, 0.14, 0.18].forEach((at, i) => this.glide('square', 2100 - i * 160, 1500 - i * 90, 0.022, 0.035, at));
    // Dry straw thrown about as a scarecrow strikes: a rasp that falls, with a low knock of wood under it.
    else if (kind === 'rustle') {
      [0, 0.05, 0.11, 0.16].forEach((at, i) => this.glide('sawtooth', 3200 - i * 350, 900, 0.07, 0.022, at));
      this.glide('triangle', 150, 70, 0.16, 0.12, 0.05);
    }
    // A snake's hiss as it strikes (public/audio/hiss.mp3, a recording from Pixabay: docs/sound-sources.md), never
    // quite the same twice; the great one's is the same hiss played slower, and so deeper and longer.
    else if (kind === 'hiss') this.clip('hiss', 0.8, 0.92 + Math.random() * 0.16);
    else if (kind === 'hiss-great') this.clip('hiss', 1, 0.68);
    // A monkey's screech as it bites (public/audio/monkey.mp3, from Pixabay); a troop's chief screeches far deeper.
    else if (kind === 'monkey') this.clip('monkey', 0.55, 0.94 + Math.random() * 0.2);
    else if (kind === 'monkey-chief') this.clip('monkey', 0.8, 0.6);
    // A giant scorpion: its pincers snap shut twice as the tail comes over (public/audio/scorpion.mp3, from Pixabay);
    // the old one's is the same sound played slower, and so heavier.
    else if (kind === 'clack') this.clip('scorpion', 0.75, 0.94 + Math.random() * 0.16);
    else if (kind === 'clack-great') this.clip('scorpion', 0.95, 0.7);
    // Dry bones: the same clatter, higher and shorter.
    else if (kind === 'rattle') this.clip('scorpion', 0.8, 1.32 + Math.random() * 0.12);
    // A great ape's roar as its fists come down (public/audio/gorilla.mp3, a silverback's bark from Pixabay).
    else if (kind === 'pound') this.clip('gorilla', 1, 0.92 + Math.random() * 0.1);
    // A hare's squeal as it boxes: two quick rising chirps.
    else if (kind === 'squeak') [0, 0.11].forEach((at, i) => this.glide('triangle', 1500 + i * 220, 2350 + i * 150, 0.09, 0.07, at));
    else if (kind === 'roar') {
      this.glide('sawtooth', 170, 70, 0.55, 0.16);
      this.glide('square', 85, 40, 0.55, 0.07);
    } else if (kind === 'shimmer') [660, 880, 1320].forEach((note, i) => this.glide('sine', note, note * 1.5, 0.5, 0.07, i * 0.09));
    else if (kind === 'whoosh') this.glide('sine', 900, 160, 0.45, 0.06);
    else if (kind === 'thud') this.glide('sine', 130, 38, 0.3, 0.2);
    else if (kind === 'frost') this.clip('frost', 0.8);
    // A spell of mending, on oneself or on another (public/audio/mend.mp3).
    else if (kind === 'mend') this.clip('mend', 0.8);
    else if (kind === 'clink') [1900, 2500].forEach((note, i) => this.glide('triangle', note, note * 0.9, 0.09, 0.1, i * 0.12));
    else this.glide('sine', 520, 110, 0.28, 0.12);
  }

  /** Two low falling notes: that did not work. */
  fail(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [50, 45].forEach((note, i) => this.pluck(midi(note), now + i * 0.09, 0.16));
  }

  /** Being beaten: four low notes going down. */
  fallen(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [55, 50, 46, 38].forEach((note, i) => this.pluck(midi(note), now + i * 0.17, 0.22));
  }

  /** Three rising harp notes. Stands in for a spoken greeting until voice clips exist. */
  greetingChime(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [74, 77, 81].forEach((note, i) => this.pluck(midi(note), now + i * 0.11, 0.2));
  }
}
