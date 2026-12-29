import { MathUtils } from 'three';

/** When in a stride a leg comes down, as a share of the stride, at a walk and at a trot. */
export interface Beat {
  walk: number;
  trot: number;
}

/**
 * The beat of one of four legs. At a walk they come down one after the other: the hind leg, then the foreleg of the
 * same side, then the other side. At a trot they come down in diagonal pairs.
 */
export const beat = (left: boolean, front: boolean): Beat =>
  left ? { walk: front ? 0.25 : 0, trot: front ? 0.5 : 0 } : { walk: front ? 0.75 : 0.5, trot: front ? 1 : 0.5 };

/**
 * How four legs go at a speed, so that a creature walks when it strolls and trots when it runs, and its feet do not
 * slide. A stride lasts as long as a planted foot needs to pass back under the body at the speed it is going; at a
 * walk the steps are short and each foot is on the ground for most of the stride, at a trot they are longer and it
 * is there for less. Past what the legs can do it takes no more strides in a second, and covers the rest in the air.
 */
export class Gait {
  /** Strides taken so far. */
  strides = 0;
  /** The speed the legs take it to be going at, in metres a second: eased, so they neither jerk into a walk nor freeze out of one. */
  pace = 0;
  /** From 0, standing, to 1, under way. */
  going = 0;
  /** From 0, a walk, to 1, a trot. */
  run = 0;
  /** How far a leg swings to either side of upright at this speed, in radians. */
  swing = 0;
  private planted = 0.62;
  private last = 0;

  /** `long`: the leg from its joint on the body to its sole, in the creature's own measure. `most`: the most strides it takes in a second. `reach`: how far a leg swings at a walk and at a trot. */
  constructor(
    private readonly long: number,
    private readonly most = 2.6,
    private readonly reach: [walk: number, trot: number] = [0.3, 0.45],
  ) {}

  /** To be called once for every pose, with the speed over the ground (nought when it stands). Gives back the seconds since the last pose. */
  at(time: number, speed: number): number {
    const step = Math.min(Math.max(time - this.last, 0), 0.1);
    this.last = time;
    this.pace += (speed - this.pace) * Math.min(step * 6, 1);
    this.going = MathUtils.smoothstep(this.pace, 0.05, 0.5);
    this.run = MathUtils.smoothstep(this.pace, 1.8, 3.6);
    this.swing = MathUtils.lerp(this.reach[0], this.reach[1], this.run);
    this.planted = 0.62 - this.run * 0.14;
    this.strides += step * Math.min((this.pace * this.planted) / (2 * this.long * Math.sin(this.swing)), this.most);
    return step;
  }

  /**
   * Where a leg is in its stride: `reach` from 1 (as far forward as it swings) to -1 (as far back), and `lift` from
   * 0 (planted) to 1 (at the top of its step). Planted, the foot passes back under the body at an even pace; then
   * it is lifted and swung forward. Standing, the leg rests at `rest`.
   */
  limb(legBeat: Beat, rest = 0.35 * Math.cos(legBeat.trot * Math.PI * 2)): { reach: number; lift: number } {
    const at = (((this.strides + legBeat.walk + (legBeat.trot - legBeat.walk) * this.run) % 1) + 1) % 1;
    const air = at < this.planted ? 0 : (at - this.planted) / (1 - this.planted);
    return {
      reach: MathUtils.lerp(rest, at < this.planted ? 1 - (2 * at) / this.planted : -Math.cos(air * Math.PI), this.going),
      lift: Math.sin(air * Math.PI) * this.going * (0.55 + 0.45 * this.run),
    };
  }

  /** Swings from 1 to -1 and back twice in a stride, as each pair of legs takes the weight: for what dips or nods with the steps. */
  get pulse(): number {
    return Math.cos(this.strides * Math.PI * 4);
  }
}
