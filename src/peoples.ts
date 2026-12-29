import * as T from 'three';
import { choices } from '../shared/protocol.ts';
import { FLOOR } from './creator.ts';
import { tr } from './lang.ts';

/** What the first step of the creator needs from the game. */
export interface PeoplesHost {
  /** One line about a people a player can be, under its name: where it sets out. */
  line(folk: number): string;
  /** On with this people, into the creator's look. */
  next(folk: number): void;
  /** The place the picture behind the peoples looks at: the floor of the glade's stone ring. */
  spot: { x: number; y: number; z: number };
}

/**
 * The two leagues the peoples stand in (docs/story.md; the names are proposals), each with its peoples in the order
 * they are shown. A people a player can be is one that `choices.folk` names; the others are shown and wait. Each
 * has a painted face in `public/peoples/<name in small letters>.webp`, and each league a painted war banner of
 * cloth that runs behind its row of faces: the good peoples' blue one comes in from the left, the others' red
 * one from the right (`public/peoples/banner-<id>-…webp`, laid by the rules `.league-<id>` in the style
 * sheet). How they were made: `_automatic_testing/peoples/make.ts`.
 */
const LEAGUES = [
  { id: 'accord', name: 'The Dawnward Accord', peoples: ['Elf', 'Human', 'Gnome', 'Dwarf'] },
  { id: 'pact', name: 'The Duskbound Pact', peoples: ['Undead', 'Troll', 'Orc', 'Goblin'] },
];
/** How far off the picture behind is seen from, and how far its view sways to either side. */
const VIEW = { far: 8.5, high: 1.5, sway: 0.3, pace: 0.06 };

const el = <E extends HTMLElement>(id: string): E => document.getElementById(id) as E;
const made = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, textContent = ''): HTMLElementTagNameMap[K] =>
  Object.assign(document.createElement(tag), { className, textContent });

/**
 * The creator's first step (Antonia, 2026-12-29: "during character creation, first choose race visually with a
 * global male/female switcher", then, of the figures that stood here: "this should instead be generated AI images",
 * "8 images, that turn colorful on hover (otherwise sepia)"). Every people of the world is a card with its painted
 * face, its name and a line under it, the cards of a league together under the league's name, its banner behind them. A face is sepia
 * until the pointer is on its card; the chosen people's stays in colour. Only a people a player can be is chosen
 * by a click; a tap on one of the others shows its colours and nothing more. "Continue" goes on to the look with
 * that people; woman or man is chosen there (the switch that stood here is gone: "leave out this at this point").
 * A further people a player can be is a further entry in `choices.folk` and can be chosen here by itself.
 */
export function choosingPeople(host: PeoplesHost) {
  const panel = el('peoples'), row = el('peoples-row');
  let folk = 0;
  /** The pictures are fetched when the step is first opened, not with the game. */
  let fetched = false;

  const cards: { card: HTMLButtonElement; art: HTMLImageElement; file: string; folk: number }[] = [];
  row.replaceChildren(...LEAGUES.map((league) => {
    const group = made('section', `league league-${league.id}`), peoples = made('div', 'league-peoples');
    for (const name of league.peoples) {
      const playable = choices.folk.indexOf(name as (typeof choices.folk)[number]);
      const card = Object.assign(made('button', 'people-card'), { type: 'button' as const });
      const art = Object.assign(made('img', 'people-art'), { alt: '', draggable: false });
      const label = made('span', 'people-label');
      label.append(made('strong', 'people-name', tr(name)), made('span', 'people-line', tr(playable < 0 ? 'Not yet playable' : host.line(playable))));
      card.append(art, label);
      const entry = { card, art, file: `${import.meta.env.BASE_URL}peoples/${name.toLowerCase()}.webp`, folk: playable };
      if (playable < 0) {
        card.classList.add('people-waiting');
        card.setAttribute('aria-disabled', 'true');
        card.addEventListener('click', () => look(entry.card));
      } else {
        card.addEventListener('click', () => pick(playable));
        // Twice in a row means it: on with this people.
        card.addEventListener('dblclick', () => host.next(folk));
      }
      cards.push(entry);
      peoples.append(card);
    }
    group.append(made('h2', 'league-name', tr(league.name)), peoples);
    return group;
  }));
  /** Shows the colours of a people that cannot be chosen yet: what the pointer does by resting on it, for a finger. */
  function look(at: HTMLButtonElement | null): void {
    for (const { card } of cards) card.classList.toggle('people-looked', card === at);
  }
  function pick(next: number): void {
    folk = next;
    look(null);
    for (const entry of cards) if (entry.folk >= 0) entry.card.setAttribute('aria-pressed', String(entry.folk === folk));
  }
  el('peoples-next').addEventListener('click', () => host.next(folk));

  return {
    /** Opens the step: the first people is chosen, as a new character begins. */
    open(): void {
      if (!fetched) for (const { art, file } of cards) art.src = file;
      fetched = true;
      pick(0);
      panel.hidden = false;
    },
    close(): void {
      panel.hidden = true;
    },
    /**
     * One frame of the step. While it is `on`, the camera rests on the glade's stone ring behind the cards and
     * sways slowly from side to side; says whether it took the camera.
     */
    frame(camera: T.PerspectiveCamera, on: boolean): boolean {
      if (!on) return false;
      const turn = Math.sin(performance.now() / 1000 * VIEW.pace) * VIEW.sway, lift = host.spot.y - FLOOR;
      camera.position.set(host.spot.x + Math.sin(turn) * VIEW.far, lift + VIEW.high + 0.4, host.spot.z + Math.cos(turn) * VIEW.far);
      camera.lookAt(host.spot.x, lift + VIEW.high, host.spot.z);
      return true;
    },
  };
}
