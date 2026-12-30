import * as T from 'three';
import { choices } from '../shared/protocol.ts';
import { CALLING_KIT, ITEMS, attireOf, shownOf, type Slot } from './bag.ts';
import { FLOOR } from './creator.ts';
import { tr } from './lang.ts';
import { buildHeight, ranger } from './ranger.ts';
import { ago, story, type Character, type Draft } from './roster.ts';

/** What the screen needs from the game. */
export interface ChoosingHost {
  /** The signed-in player's characters, the one played last first. */
  characters(): Character[];
  /** What the player began in the creator and has not named yet. */
  drafts(): Draft[];
  /** The land a character stands in, in the player's language, and a picture of it. */
  where(character: Character): { land: string; picture: string };
  /** Into the game as this character. */
  play(character: Character): void;
  /** Into the creator: for a new character, or to go on with one that was begun. */
  create(from?: Draft): void;
  /** Deletes a character, once the player has said so a second time; `gone` is called when it is done. */
  drop(character: Character, gone: () => void): void;
  /** Where the chosen character stands in the picture: the floor under its feet. */
  spot: { x: number; y: number; z: number };
}

const el = <E extends HTMLElement>(id: string): E => document.getElementById(id) as E;

/**
 * The screen after signing in (Antonia, 2026-12-29: "I want to immediately see a list of all my characters in a
 * list on the right, with my most recent character at the top, and i can switch them and see their preview and
 * citzy that they are in, and i can press play. or i can create a new character"). The list stands on the right,
 * the character played last on top and chosen; whoever is chosen stands in the picture as they are, in what they
 * wear, with their name, their level and the land they are in under them, and "Play" leads into the game. Under
 * the list is the way into the creator; what was begun there and not named stands in the list too.
 *
 * The figure is this screen's own, built when a character is chosen and given up when another is, or when the
 * screen is left: a figure's picture alone is several megabytes, so only one is kept.
 */
export function choosing(scene: T.Scene, host: ChoosingHost) {
  const list = el('roll-list'), room = el('roll-stage'), under = el('chosen');
  const stage = new T.Group();
  stage.position.set(host.spot.x, host.spot.y, host.spot.z);
  stage.visible = false;
  // The same two lights the creator stands its figure in: a warm one from the front, a teal one from behind.
  const light = new T.PointLight('#ffe3d7', 5, 5);
  light.position.set(-1, 2.1, 1.6);
  const rim = new T.PointLight('#67fff0', 4, 4);
  rim.position.set(0.66, 1.8, -0.72);
  stage.add(light, rim);
  scene.add(stage);

  let cast: Character[] = [];
  /** The name of the character that is chosen. */
  let chosen: string | undefined;
  let figure: ReturnType<typeof ranger> | undefined;
  /** Who the figure in the picture is and what they wear: when that changes, the figure is built anew. */
  let standing = '';
  let angle = 0.16;
  let shown = false;
  const who = (): Character | undefined => cast.find((character) => character.name === chosen);

  /** What a character wears, from the bag saved on this device; nothing if it was never played here. */
  function wornBy(name: string): Partial<Record<Slot, string>> | null {
    try {
      const saved = JSON.parse(localStorage.getItem(`glimmerholt.bag.${name}`) ?? 'null') as { worn?: Record<string, unknown> } | null;
      if (!saved?.worn) return null;
      // Without the helm, if the player does not want it drawn (the Menu's Gameplay page).
      return shownOf(Object.fromEntries(Object.entries(saved.worn).filter(([slot, id]) => typeof id === 'string' && id in ITEMS && ITEMS[id].slot === slot)) as Partial<Record<Slot, string>>);
    } catch {
      return null;
    }
  }
  function giveUp(): void {
    if (!figure) return;
    stage.remove(figure.group);
    figure.bodyMesh.skeleton.dispose();
    figure.group.traverse((part) => {
      if (!(part instanceof T.Mesh)) return;
      part.geometry.dispose();
      for (const material of [part.material].flat() as T.MeshStandardMaterial[]) {
        material.map?.dispose();
        material.dispose();
      }
    });
    figure = undefined;
    standing = '';
  }
  /** Stands the chosen character in the picture, in what it wears. */
  function stand(): void {
    const character = who();
    const worn = character && wornBy(character.name);
    const key = character ? `${character.name}|${JSON.stringify(character.look)}|${JSON.stringify(worn)}` : '';
    if (key === standing) return;
    giveUp();
    standing = key;
    if (!character) return;
    figure = ranger(character.look, true);
    if (worn) {
      const attire = attireOf(worn);
      figure.charm(attire.charm);
      figure.dress(attire.garb);
      figure.wield(attire.carried, attire.shield);
      figure.adorn(attire.trappings);
    } else {
      // Never played on this device: it carries what its calling sets out with.
      const kit = CALLING_KIT[character.look.calling];
      figure.wield(ITEMS[kit.weapon ?? '']?.carried ?? null, ITEMS[kit.offhand ?? '']?.carried === 'shield');
    }
    stage.add(figure.group);
  }

  const rank = (character: Character): string => `${tr(`Level ${story(character.name).level}`)} · ${tr(choices.calling[character.look.calling])}`;
  /** Under the figure: who it is, how far it has come, where it is. */
  function describe(): void {
    const character = who();
    under.hidden = !character;
    if (!character) return;
    const { land, picture } = host.where(character);
    el('chosen-name').textContent = character.name;
    el('chosen-rank').textContent = rank(character);
    el('chosen-land').textContent = land;
    el<HTMLImageElement>('chosen-scene').src = picture;
  }
  function choose(name: string): void {
    chosen = name;
    for (const row of list.querySelectorAll<HTMLElement>('.roll-row[data-name]')) row.setAttribute('aria-selected', String(row.dataset.name === name));
    describe();
  }
  function play(): void {
    const character = who();
    if (character) host.play(character);
  }

  function draw(): void {
    cast = host.characters();
    if (!who()) chosen = cast[0]?.name;
    const line = (className: string, value: string): HTMLSpanElement => Object.assign(document.createElement('span'), { className, textContent: value });
    const face = (source: string): HTMLImageElement => Object.assign(document.createElement('img'), { className: 'roll-face', src: source, alt: '' });
    const row = (extra: string): HTMLButtonElement => Object.assign(document.createElement('button'), { type: 'button', className: `roll-row${extra}` });
    const rows = cast.map((character) => {
      const made = row('');
      made.setAttribute('role', 'option');
      made.dataset.name = character.name;
      // When it was played, and with how many, as the old menu's "Continue playing" said it.
      const when = [tr(character.played ? `Last played ${ago(character.played)}` : 'Not played on this device yet'), ...(character.party ? [tr(`Party of ${character.party}`)] : [])].join(' · ');
      made.append(face(character.portrait), line('roll-name', character.name), line('roll-rank', rank(character)), line('roll-place', host.where(character).land), line('roll-when', when));
      made.addEventListener('click', () => choose(character.name));
      // Twice in a row means it: straight into the game.
      made.addEventListener('dblclick', play);
      return made;
    });
    // What was begun in the creator and not named yet opens the creator where it was left.
    const drafts = host.drafts().map((begun) => {
      const made = row(' roll-draft');
      made.append(face(begun.portrait), line('roll-name', tr('Draft')), line('roll-rank', tr('Not named yet')));
      made.addEventListener('click', () => host.create(begun));
      return made;
    });
    const none = cast.length || drafts.length ? [] : [Object.assign(document.createElement('p'), { className: 'roll-empty', textContent: tr('You have no character yet.') })];
    list.replaceChildren(...rows, ...drafts, ...none);
    if (chosen) choose(chosen);
    else describe();
  }

  el('chosen-play').addEventListener('click', play);
  // Deleting the chosen character: the host asks again first. Afterwards the list is drawn anew and the next one is chosen.
  el('chosen-drop').addEventListener('click', () => {
    const character = who();
    if (!character) return;
    host.drop(character, () => {
      chosen = undefined;
      draw();
    });
  });
  el('roll-new').addEventListener('click', () => host.create());
  // The figure turns with a finger or the pointer drawn across the picture.
  let held: number | null = null;
  room.addEventListener('pointerdown', (event) => {
    held = event.clientX;
    room.setPointerCapture(event.pointerId);
  });
  room.addEventListener('pointermove', (event) => {
    if (held === null) return;
    angle += (event.clientX - held) * 0.012;
    held = event.clientX;
  });
  for (const over of ['pointerup', 'pointercancel'] as const) room.addEventListener(over, () => (held = null));
  // Up and down go through the list, Enter plays: the keys the genre has on this screen.
  window.addEventListener('keydown', (event) => {
    if (!shown || event.defaultPrevented || !cast.length || el('settings').hidden === false) return;
    const from = event.target instanceof HTMLElement ? event.target : document.body;
    if (from.closest('input, select, textarea')) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      const next = cast[(cast.findIndex((character) => character.name === chosen) + (event.key === 'ArrowDown' ? 1 : cast.length - 1)) % cast.length];
      choose(next.name);
      list.querySelector<HTMLElement>('.roll-row[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
      event.preventDefault();
    } else if (event.key === 'Enter') {
      // Also from a character's own row, where the last click left the keys. Any other button keeps its Enter.
      const button = from.closest<HTMLElement>('button');
      if (button && !button.dataset.name) return;
      play();
      event.preventDefault();
    }
  });

  return {
    /** Draws the list anew: the characters, who is chosen, what is said under the figure. */
    draw,
    /**
     * One frame of the screen. While it is `on`, the chosen character stands in the picture and the camera looks
     * at it, in the middle of the part of the picture the list leaves free; says whether it took the camera.
     */
    frame(camera: T.PerspectiveCamera, dt: number, on: boolean): boolean {
      if (!on) {
        if (shown) {
          shown = stage.visible = false;
          giveUp();
          camera.zoom = 1;
          camera.clearViewOffset();
          camera.updateProjectionMatrix();
        }
        return false;
      }
      shown = stage.visible = true;
      stand();
      const w = innerWidth, h = innerHeight, free = room.getBoundingClientRect();
      // The figure's middle comes to the middle of the free part, and it is as large as fits there from head to
      // foot. The heights were found on an elf in the creator; a human's middle lies lower by their build.
      camera.setViewOffset(w, h, w / 2 - (free.left + free.width / 2), h / 2 - (free.top + free.height / 2), w, h);
      const middle = FLOOR + (1.245 - FLOOR) * buildHeight(who()?.look.folk), lift = stage.position.y - FLOOR;
      camera.zoom = 1.5;
      camera.updateProjectionMatrix();
      const far = camera.zoom * Math.max((2.42 * h) / Math.max(free.height, 1), (1.88 * h) / Math.max(free.width, 1));
      camera.position.set(stage.position.x, lift + middle + 0.1, stage.position.z + far);
      camera.lookAt(stage.position.x, lift + middle, stage.position.z);
      if (figure) {
        figure.group.rotation.y = angle;
        figure.update(dt, false);
      }
      return true;
    },
  };
}
