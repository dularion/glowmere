/**
 * What a spirit hears (Antonia, 2026-12-30: "there's this sound, not whispers but a little bit like ghosty
 * whispers"): no words and no voice, only breath. Noise is let through four narrow bands that open and close like
 * syllables and wander like the shapes of a mouth, each from its own side, in a long empty room, over a far hollow
 * tone and a breath of wind. Made in the browser; there is no file.
 *
 * The breaths are written ahead onto the sound's own clock (`plan`), so the same code plays live and can be
 * rendered to a file for a check (`_automatic_testing/spirit/whispers.js`).
 */

/** Each band: from and to (Hz), how narrow, how loud, and the side it starts on. The upper two are the hiss of s and sh. */
const BANDS: [low: number, high: number, narrow: number, loud: number, side: number][] = [
  [520, 1050, 7, 8, -0.6],
  [1300, 2300, 8, 7, 0.5],
  [2700, 4100, 5, 2.2, -0.25],
  [5200, 7400, 3.5, 0.8, 0.7],
];

export interface Whispers {
  /** The fader of the whole sound: nought until it is opened. */
  level: GainNode;
  /** Writes the breaths of the next `seconds` seconds, from `from` on the sound's clock. */
  plan(from: number, seconds: number): void;
}

export function whispers(ctx: BaseAudioContext, out: AudioNode): Whispers {
  const level = ctx.createGain();
  level.gain.value = 0;
  level.connect(out);

  const hiss = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const grains = hiss.getChannelData(0);
  for (let i = 0; i < grains.length; i++) grains[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource();
  noise.buffer = hiss;
  noise.loop = true;
  noise.start();

  // The room: a long tail that dies away, made of noise itself.
  const room = ctx.createConvolver();
  const echo = ctx.createBuffer(2, Math.round(ctx.sampleRate * 2.8), ctx.sampleRate);
  for (let side = 0; side < 2; side++) {
    const tail = echo.getChannelData(side);
    for (let i = 0; i < tail.length; i++) tail[i] = (Math.random() * 2 - 1) * (1 - i / tail.length) ** 2.8;
  }
  room.buffer = echo;
  const far = ctx.createGain();
  far.gain.value = 0.5;
  const near = ctx.createGain();
  near.gain.value = 0.55;
  near.connect(level);
  room.connect(far).connect(level);

  const voices = BANDS.map(([low, high, narrow, loud, side]) => {
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = narrow;
    band.frequency.value = (low + high) / 2;
    const breath = ctx.createGain();
    breath.gain.value = 0;
    const from = ctx.createStereoPanner();
    from.pan.value = side;
    noise.connect(band).connect(breath).connect(from);
    from.connect(near);
    from.connect(room);
    return { band, breath, from, low, high, loud };
  });

  // Under it a breath of wind, and far off a hollow tone of two notes a fifth apart.
  const wind = ctx.createBiquadFilter();
  wind.type = 'lowpass';
  wind.frequency.value = 300;
  const draught = ctx.createGain();
  draught.gain.value = 0.3;
  noise.connect(wind).connect(draught).connect(near);
  for (const note of [98, 146.8]) {
    const tone = ctx.createOscillator();
    tone.frequency.value = note;
    const soft = ctx.createGain();
    soft.gain.value = 0.05;
    tone.connect(soft).connect(room);
    tone.start();
  }

  return {
    level,
    plan(from, seconds) {
      for (const voice of voices) {
        for (let at = from + Math.random() * 0.3; at < from + seconds; ) {
          // A syllable: the band opens, moves a little, and closes; now and then it stays shut for a breath's length.
          const long = 0.16 + Math.random() * 0.46;
          const open = Math.random() < 0.28 ? 0 : (0.25 + Math.random() * 0.75) * voice.loud;
          voice.breath.gain.setTargetAtTime(open, at, long * 0.22);
          voice.breath.gain.setTargetAtTime(0, at + long * 0.6, long * 0.2);
          voice.band.frequency.setTargetAtTime(voice.low + Math.random() * (voice.high - voice.low), at, 0.07);
          voice.from.pan.setTargetAtTime(Math.random() * 1.6 - 0.8, at, 0.7);
          at += long + Math.random() * 0.22;
        }
      }
    },
  };
}
