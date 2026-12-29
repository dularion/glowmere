import * as THREE from 'three';
import { lang, tr } from './lang.ts';
import { zoneDisc, type ZoneId } from '../shared/protocol.ts';
import { CAVE, CAVE_OUTSIDE, POND } from './world.ts';

/**
 * The opening: a storyteller's voice over a slow journey through the land a new character comes from, ending
 * behind that character where the game begins (Antonia, 2026-12-29: "a pan-over-the-world story teller voiceover
 * for elves (and new races later) that show the world, and then lands on my character").
 *
 * Each people has its own opening (`OPENINGS`, by its place in `choices.folk`): a row of shots, each one line of
 * the story with a camera that travels from one place to another while it is told. The last shot ends where the
 * game's own camera stands. A line lasts as long as its recording (public/voice/<de/>opening/<name>-<n>.mp3,
 * named in `voiced` once it exists), or as long as it takes to read. A new people needs an entry here, its German
 * in src/de.ts and, to be heard, its recordings.
 *
 * The story it tells is the game's frame (docs/story.md): the peoples stand in two leagues, the Dawnward Accord
 * and the Duskbound Pact, and under their quarrel something older spreads, the Dimming.
 */

type Spot = [x: number, y: number, z: number];
interface Shot {
  line: string;
  /** Where the camera starts and ends, and what it looks at. The last shot's end is the game's own camera. */
  from: { at: Spot; look: Spot };
  to?: { at: Spot; look: Spot };
}
export interface Opening {
  /** The name its recordings are kept under. */
  name: string;
  /** The land it is shown in: it only plays there. */
  zone: ZoneId;
  shots: Shot[];
  /** The languages its lines are recorded in. Where a language is missing the lines are only read. */
  voiced: ('en' | 'de')[];
}

// The cave's mouth looks out along this line.
const mouth = new THREE.Vector2(CAVE_OUTSIDE[0] - CAVE.x, CAVE_OUTSIDE[1] - CAVE.z).normalize();
const before = (far: number, high: number): Spot => [CAVE.x + mouth.x * far, high, CAVE.z + mouth.y * far];

/** A spot of the Sheaflands, given in the land's own coordinates. */
const sheaf = (x: number, y: number, z: number): Spot => [zoneDisc('fields').x + x, y, z];

export const OPENINGS: Record<number, Opening> = {
  // The elves of the Dawnglade.
  0: {
    name: 'elf',
    zone: 'glade',
    // Spoken by `_automatic_testing/opening-voice.ts` (OpenAI's speech model, voice "fable"), 2026-12-29.
    voiced: ['en', 'de'],
    shots: [
      {
        line: 'For longer than the oldest lamp has burned, the elves of the Dawnglade kept to themselves. They tended their lights, and the world beyond the hills left them alone.',
        from: { at: [-40, 24, -46], look: [0, 3, 0] },
        to: { at: [-25, 16, -30], look: [0, 3, 4] },
      },
      {
        line: 'Out there the peoples drew up in two great leagues, the Dawnward Accord and the Duskbound Pact, and watched each other across every river. Their quarrel never reached the glade.',
        from: { at: [7, 10, 26], look: [0, 3, 80] },
        to: { at: [2, 6.5, 58], look: [0, 3, 118] },
      },
      {
        line: 'But something older than any quarrel has woken under the hills. The elves call it the Dimming: a dark that drinks light, and leaves hollow things behind.',
        from: { at: before(42, 12), look: [CAVE.x, 5, CAVE.z] },
        to: { at: before(27, 6), look: [CAVE.x, 4, CAVE.z] },
      },
      {
        line: 'It spreads from below, from cellar to barrow to root. And now the lamps of the glade burn thin.',
        from: { at: [POND.x + 24, 8, POND.z + 16], look: [POND.x, 1.5, POND.z] },
        to: { at: [POND.x + 13, 5, POND.z + 9], look: [POND.x - 3, 1.5, POND.z - 2] },
      },
      {
        line: 'Someone has to hold it back. Light by light, land by land.',
        from: { at: [17, 9, -15], look: [0, 2.2, 0] },
        to: { at: [19, 6.5, 7], look: [0, 2.2, 0] },
      },
      {
        line: 'This is where your part begins.',
        // Filled in when it plays: it starts high behind the character and comes down to the game's camera.
        from: { at: [0, 0, 0], look: [0, 0, 0] },
      },
    ],
  },
  // The humans of the Sheaflands: over the corn to the village, the mill, the field that went bad, the thieves'
  // ridge and the old granary, and down to the cart that has just brought the character in.
  1: {
    name: 'human',
    zone: 'fields',
    // Spoken like the elves' (`bun _automatic_testing/opening-voice.ts fable human`), 2026-12-29.
    voiced: ['en', 'de'],
    shots: [
      {
        line: 'For as long as anyone has kept a tally, the people of the Sheaflands have asked little of the world: rain in spring, sun at harvest, and a fair price for their corn in Amberford.',
        from: { at: sheaf(96, 30, 74), look: sheaf(24, 2, 12) },
        to: { at: sheaf(62, 19, 44), look: sheaf(0, 2, 0) },
      },
      {
        line: 'The great leagues, the Dawnward Accord and the Duskbound Pact, kept their quarrel far away. Here there was a mill to feed, and a bell that rang for supper.',
        from: { at: sheaf(-36, 10, 24), look: sheaf(-62, 3, -3) },
        to: { at: sheaf(-47, 6, 13), look: sheaf(-64, 3, -2) },
      },
      {
        line: 'But this year the corn came up strange. One field went grey and would not be cut, and its scarecrows no longer stand where they were set.',
        from: { at: sheaf(-44, 13, 74), look: sheaf(-72, 1.5, 100) },
        to: { at: sheaf(-57, 6, 86), look: sheaf(-76, 1.5, 104) },
      },
      {
        line: 'On the ridge, hungry neighbours have turned thieves. And someone is paying them to leave the village nothing to sow.',
        from: { at: sheaf(68, 16, -58), look: sheaf(100, 5, -90) },
        to: { at: sheaf(84, 10, -74), look: sheaf(100, 4.5, -90) },
      },
      {
        line: 'The elves have a name for what is reaching into these fields. They call it the Dimming, and it does not stop at a hedge.',
        from: { at: sheaf(-64, 13, -68), look: sheaf(-94, 3, -94) },
        to: { at: sheaf(-78, 7, -80), look: sheaf(-94, 2.5, -94) },
      },
      {
        line: 'A cart has just come in by the east gate. This is where your part begins.',
        from: { at: [0, 0, 0], look: [0, 0, 0] },
      },
    ],
  },
};

export interface OpeningHost {
  /** The height of the ground or the water at a spot: the camera stays above it. */
  floor(x: number, z: number): number;
  /** Speaks a recorded line and tells how long it is in seconds, or null where it cannot be played. */
  speak(file: string): Promise<number | null>;
  /** Stops the voice. */
  hush(): void;
  /** Told when the opening is over, however it ended. */
  over(): void;
}

export interface Playing {
  /** Once a frame, after the game has set its own camera: takes the picture over. */
  frame(dt: number, camera: THREE.PerspectiveCamera): void;
  /**
   * The place the storyteller's camera looks at in the shot that is shown next frame, or null while it comes down
   * to the character: what is only drawn near the player (creatures) is drawn near this place meanwhile.
   */
  subject(): { x: number; z: number } | null;
  /** Every place its shots look at: a figure that is only built once someone is near is built for these ahead of its shot. */
  places: readonly { x: number; z: number }[];
  /** Ends it at once. */
  skip(): void;
}

const byId = (id: string): HTMLElement => document.getElementById(id) as HTMLElement;
/** How long a line stays when it is only read: a moment to find it, then about as fast as it is read aloud. */
const readingTime = (line: string): number => 1.6 + line.split(/\s+/).length / 2.5;

/** Plays an opening. `focus` is the point the game's camera looks at (the character), `name` what the character is called. */
export function playOpening(opening: Opening, focus: THREE.Vector3, host: OpeningHost): Playing {
  const screen = byId('opening');
  const words = byId('opening-line');
  const heard = opening.voiced.includes(lang === 'de' ? 'de' : 'en');
  let shot = -1;
  let spent = 0;
  let lasts = 0;
  let done = false;
  // A camera of its own to aim with: only a camera turns its eye, and not its back, to what it is told to look at.
  const eye = new THREE.PerspectiveCamera();
  const [at, look, homeAt] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const homeTurn = new THREE.Quaternion();
  const ease = (t: number): number => t * t * (3 - 2 * t);

  function next(): void {
    shot++;
    spent = 0;
    if (shot >= opening.shots.length) return finish();
    const { line } = opening.shots[shot];
    lasts = readingTime(tr(line));
    words.classList.remove('opening-line-in');
    // The line is set a breath later, so that it fades in anew each time.
    window.setTimeout(() => {
      if (done) return;
      words.textContent = tr(line);
      words.classList.add('opening-line-in');
    }, 260);
    const told = shot;
    if (heard) void host.speak(`${opening.name}-${shot + 1}`).then((seconds) => {
      // The recording says how long the line takes; a pause follows it before the next one.
      if (seconds && told === shot && !done) lasts = Math.max(seconds + 0.9, 2.5);
    });
  }

  function finish(): void {
    if (done) return;
    done = true;
    host.hush();
    screen.classList.remove('opening-on');
    document.body.classList.remove('opening');
    window.setTimeout(() => (screen.hidden = true), 700);
    host.over();
  }

  screen.hidden = false;
  document.body.classList.add('opening');
  // The bars slide in and the picture comes up out of black on the next frame, so that the change is seen.
  requestAnimationFrame(() => screen.classList.add('opening-on'));
  byId('opening-skip').onclick = finish;
  next();

  return {
    frame(dt, camera) {
      if (done) return;
      // Where the game's own camera stands this frame: the last shot ends there.
      homeAt.copy(camera.position);
      homeTurn.copy(camera.quaternion);
      spent += dt;
      if (spent >= lasts) next();
      if (done) return;
      const { from, to } = opening.shots[shot];
      const t = ease(Math.min(spent / lasts, 1));
      if (to) {
        at.set(...from.at).lerp(look.set(...to.at), t);
        look.set(...from.look).lerp(eye.position.set(...to.look), t);
        at.y = Math.max(at.y, host.floor(at.x, at.z) + 2.2);
        eye.position.copy(at);
        eye.lookAt(look);
        camera.position.copy(at);
        camera.quaternion.copy(eye.quaternion);
      } else {
        // Down out of the sky behind the character, along the line the game's camera looks, and into its place.
        at.copy(homeAt).sub(focus).multiplyScalar(3.2).add(focus);
        at.y = focus.y + 15;
        eye.position.copy(at);
        eye.lookAt(focus);
        camera.position.lerpVectors(at, homeAt, t);
        camera.position.y = Math.max(camera.position.y, host.floor(camera.position.x, camera.position.z) + 0.6);
        camera.quaternion.copy(eye.quaternion).slerp(homeTurn, t);
      }
    },
    places: opening.shots.flatMap((one) => (one.to ? [one.from.look, one.to.look].map(([x, , z]) => ({ x, z })) : [])),
    subject() {
      if (done) return null;
      // A shot that has run its time is followed by the next one in the frame to come.
      const due = opening.shots[spent >= lasts ? shot + 1 : shot];
      if (!due?.to) return null;
      const t = due === opening.shots[shot] ? ease(Math.min(spent / lasts, 1)) : 0;
      return { x: due.from.look[0] + (due.to.look[0] - due.from.look[0]) * t, z: due.from.look[2] + (due.to.look[2] - due.from.look[2]) * t };
    },
    skip: finish,
  };
}
