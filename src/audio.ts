import { lang } from './lang.ts';

/**
 * The glade's sound: its own score (public/audio/dusk-village.mp3, composed for Glowmere) on a loop,
 * and a short harp figure for greetings. The files ship with the game, so it also plays without internet.
 */

const midi = (note: number): number => 440 * 2 ** ((note - 69) / 12);
const MUSIC_VOLUME = 0.7;
const FIGHT_VOLUME = 0.6;
const VOLUME_KEY = 'glimmerholt.volume';
const EFFECTS_KEY = 'glimmerholt.effects';
const saved = (key: string, fallback: number): number => Math.min(Math.max(Number(localStorage.getItem(key) ?? fallback) || 0, 0), 1);
/** How long a fight has to be over before the village music returns, in milliseconds. */
const CALM_AFTER = 4000;

/** The villagers whose greetings are recorded, in public/voice. */
const VOICED = ['maren', 'tavik', 'odra', 'pell'];

export class GladeAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private hush: GainNode | null = null;
  private saidAt = 0;
  private fightGain: GainNode | null = null;
  private fightLoop: AudioBuffer | null = null;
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
    ctx.createMediaElementSource(music).connect(musicGain).connect(hush).connect(ctx.destination);
    this.hush = hush;
    // A game that came back by itself after a reload had no click yet: the sound then starts with the first one.
    void music.play().catch(() => {
      const wake = (): void => {
        void ctx.resume();
        void music.play().catch(() => {});
      };
      window.addEventListener('pointerdown', wake, { once: true });
      window.addEventListener('keydown', wake, { once: true });
    });
    this.musicGain = musicGain;

    // The fight music is a short loop (public/audio/fight-loop.wav); a decoded buffer loops without a gap.
    const fightGain = ctx.createGain();
    fightGain.gain.value = 0;
    fightGain.connect(ctx.destination);
    this.fightGain = fightGain;
    void fetch(`${import.meta.env.BASE_URL}audio/fight-loop.wav`)
      .then((response) => response.arrayBuffer())
      .then((bytes) => ctx.decodeAudioData(bytes))
      .then((buffer) => (this.fightLoop = buffer));
  }

  /** Switches between the village score and the fight loop. Leaving a fight waits a moment, so a short lull does not flip the music. */
  setFighting(fighting: boolean): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicGain || !this.fightGain || !this.fightLoop) return;
    const now = ctx.currentTime;
    if (fighting) {
      // A fight that flares up again cancels the return to the village score.
      window.clearTimeout(this.calmTimer);
      this.calmTimer = 0;
      if (this.fightSource) return;
      const source = ctx.createBufferSource();
      source.buffer = this.fightLoop;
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

  private clip(name: string, share = 1): void {
    if (!this.ctx) return;
    const clip = new Audio(`${import.meta.env.BASE_URL}audio/${name}.mp3`);
    clip.volume = this.effectsLevel * share;
    void clip.play();
  }

  /** One step of a quest done: something picked up, lit or driven off. */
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

  /** A villager lays a task before the player: one short drum. */
  questOffered(): void {
    this.clip('quest-offer');
  }

  /** A blow landing in a fight. `share` is how loud it is: full for the player's own hit, less for a bite taken. */
  hit(share: number): void {
    this.clip('whack', share);
  }

  /** The player's own voice when a bite lands: one grunt for a man, one of six pain noises for a woman. */
  hurt(male: boolean): void {
    this.clip(male ? 'hurt' : `hurt-f-${1 + Math.floor(Math.random() * 6)}`, 0.8);
  }

  /** A burst of fire, for the flare. */
  fire(): void {
    this.clip('fire', 0.9);
  }

  /** An arrow leaving the bow. */
  arrow(): void {
    this.clip('arrow', 0.9);
  }

  /** A blow that goes wide: the swoosh of a miss. */
  miss(): void {
    this.clip('miss', 0.8);
  }

  /** The rustle of a backpack: long when a bag is opened, short when something is put on or taken off. */
  bag(what: 'open' | 'equip'): void {
    this.clip(`bag-${what}`);
  }

  /** The rustle of hands busy with something on the ground, for as long as the work lasts (public/audio/rustle.mp3). */
  private rustling: HTMLAudioElement | null = null;

  rustle(on: boolean): void {
    if (!on) {
      this.rustling?.pause();
      this.rustling = null;
      return;
    }
    if (!this.ctx || this.rustling) return;
    const clip = new Audio(`${import.meta.env.BASE_URL}audio/rustle.mp3`);
    clip.loop = true;
    clip.volume = this.effectsLevel * 0.6;
    void clip.play();
    this.rustling = clip;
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

  /** A quest handed in: the victory fanfare. */
  questDone(): void {
    this.tune('quest-won', 0.7);
  }

  /** A new level: the last, held note of the orchestral win (level-up.mp3 is the whole of it, with its build-up). */
  levelUp(): void {
    this.tune('level-up-end', 0.75);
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

  /** A villager's spoken greeting: public/voice/<who>-<line>.mp3. A new one cuts off the one before. */
  greet(who: string, line: number): void {
    if (!this.ctx) return;
    this.speaking?.pause();
    // Only the four of the glade have recorded voices so far; everyone else greets with the small chime.
    if (!VOICED.includes(who)) return this.greetingChime();
    const clip = new Audio(`${import.meta.env.BASE_URL}voice/${lang === 'de' ? 'de/' : ''}${who}-${line}.mp3`);
    clip.volume = this.effectsLevel;
    void clip.play();
    this.speaking = clip;
  }

  /** The player's own figure says that something is too far away, in a woman's or a man's voice. Not more than once a second. */
  tooFar(male: boolean): void {
    if (!this.ctx || performance.now() - this.saidAt < 1200) return;
    this.saidAt = performance.now();
    const clip = new Audio(`${import.meta.env.BASE_URL}voice/${lang === 'de' ? 'de/' : ''}too-far-${male ? 'm' : 'f'}.mp3`);
    clip.volume = this.effectsLevel;
    void clip.play();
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

  /** The small sounds of fights and trades that have no recording: each is a tone or two, shaped to suggest the thing. */
  cue(kind: 'growl' | 'roar' | 'shimmer' | 'whoosh' | 'thud' | 'frost' | 'clink' | 'splash'): void {
    if (kind === 'growl') this.glide('sawtooth', 95, 52, 0.32, 0.1);
    else if (kind === 'roar') {
      this.glide('sawtooth', 170, 70, 0.55, 0.16);
      this.glide('square', 85, 40, 0.55, 0.07);
    } else if (kind === 'shimmer') [660, 880, 1320].forEach((note, i) => this.glide('sine', note, note * 1.5, 0.5, 0.07, i * 0.09));
    else if (kind === 'whoosh') this.glide('sine', 900, 160, 0.45, 0.06);
    else if (kind === 'thud') this.glide('sine', 130, 38, 0.3, 0.2);
    else if (kind === 'frost') [2100, 1700].forEach((note, i) => this.glide('triangle', note, note * 0.4, 0.3, 0.06, i * 0.06));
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
