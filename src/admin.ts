import { ITEMS, type Bag, type Carried } from './bag.ts';
import { tr } from './lang.ts';
import { LANDS, wakeSpot } from './lands.ts';
import { NPCS, QUESTS, type NpcId, type QuestLog } from './quests.ts';
import { ZONE_IDS } from '../shared/protocol.ts';

/**
 * The workshop: a panel for trying things out without playing up to them. It sets the level, travels to any
 * land or person, starts any quest, hands out any item and plays every pose and sound.
 *
 * It opens with a password. Only the password's hash is known here, and only where the build was given one
 * (`VITE_ADMIN_HASH` in `.env.local`); without it the workshop does not exist. The check runs in the browser,
 * so it keeps a curious child out and nobody else: whoever reads the code can get past it, and all it changes
 * is the character saved on that device.
 */

const HASH: string | undefined = import.meta.env.VITE_ADMIN_HASH;
const UNLOCKED = 'glimmerholt.admin';

/** A small string hash (cyrb53). `crypto.subtle` is no help here: the game also runs over plain http in the Wi-Fi. */
export function hashOf(text: string): string {
  let a = 0xdeadbeef ^ text.length;
  let b = 0x41c6ce57 ^ text.length;
  for (const letter of text) {
    const code = letter.codePointAt(0) ?? 0;
    a = Math.imul(a ^ code, 2654435761);
    b = Math.imul(b ^ code, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(16);
}

export const adminOffered = !!HASH;

/** What the workshop may reach of the running game. */
export interface AdminHost {
  log: QuestLog;
  bag: Bag;
  toast(text: string): void;
  /** Puts the player somewhere else, with the loading bar in between. */
  travel(x: number, z: number): void;
  /** Where a villager stands. */
  whereIs(npc: NpcId): { x: number; z: number } | undefined;
  /** After the level or the quests were changed: everything that shows them is drawn again. */
  refresh(): void;
  /** The player's own figure, for its poses. */
  strike(kind: 'swing' | 'throw' | 'loose' | 'flinch'): void;
  channel(kind: 'spell' | 'bow' | null): void;
  wield(kind: Carried | null, shield: boolean): void;
  jump(): void;
  /** Makes the creature nearest to the player show its attack or its flinch. False when none is near. */
  creature(pose: 'attack' | 'hurt'): boolean;
  /** Every sound there is to try, by name. */
  sounds: Record<string, () => void>;
}

export interface Admin {
  toggle(): void;
  /** True when it was open. */
  close(): boolean;
}

export function buildAdmin(host: AdminHost): Admin {
  const panel = document.getElementById('admin') as HTMLElement;
  const body = document.getElementById('admin-body') as HTMLElement;

  const node = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = ''): HTMLElementTagNameMap[K] => {
    const made = document.createElement(tag);
    made.className = className;
    if (text) made.textContent = tr(text);
    return made;
  };
  const button = (label: string, act: () => void): HTMLButtonElement => {
    const made = node('button', 'talk-button admin-button', label);
    made.type = 'button';
    made.addEventListener('click', act);
    return made;
  };
  const select = (options: [value: string, label: string][]): HTMLSelectElement => {
    const made = node('select', 'setting-select admin-select');
    for (const [value, label] of options) {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = label;
      made.append(option);
    }
    return made;
  };
  const part = (title: string, ...rows: HTMLElement[]): HTMLElement => {
    const made = node('section', 'admin-part');
    made.append(node('h3', 'panel-sub', title), ...rows);
    return made;
  };
  const row = (...parts: HTMLElement[]): HTMLElement => {
    const made = node('div', 'admin-row');
    made.append(...parts);
    return made;
  };

  function lock(): void {
    const field = node('input', 'setting-select admin-select');
    field.type = 'password';
    field.autocomplete = 'off';
    field.setAttribute('aria-label', tr('Password'));
    const wrong = node('p', 'panel-hint');
    const tryIt = (): void => {
      if (hashOf(field.value) !== HASH) {
        wrong.textContent = tr('Wrong password');
        return;
      }
      sessionStorage.setItem(UNLOCKED, '1');
      tools();
    };
    field.addEventListener('keydown', (event) => {
      event.stopPropagation();
      if (event.key === 'Enter') tryIt();
    });
    body.replaceChildren(part('Password', row(field, button('Unlock', tryIt)), wrong));
    field.focus();
  }

  function tools(): void {
    const { log, bag } = host;

    const level = node('input', 'setting-select admin-number');
    level.type = 'number';
    level.min = '1';
    level.max = '60';
    level.value = String(log.level);
    level.addEventListener('keydown', (event) => event.stopPropagation());
    const setLevel = (): void => {
      log.setLevel(Math.min(Math.max(Math.round(Number(level.value)) || 1, 1), 60));
      host.refresh();
      host.toast(`Level ${log.level}`);
    };

    const lands = select(ZONE_IDS.map((zone) => [zone, tr(LANDS[zone].name)]));
    const people = select((Object.keys(NPCS) as NpcId[]).filter((id) => host.whereIs(id)).map((id): [string, string] => [id, tr(NPCS[id].name)]).sort((a, b) => a[1].localeCompare(b[1])));
    const toPerson = (id: NpcId): void => {
      const at = host.whereIs(id);
      if (at) host.travel(at.x, at.z + 2.5);
    };

    const quests = select(QUESTS.map((quest) => [quest.id, `${tr(NPCS[quest.giver].name)}: ${tr(quest.title)}`]));
    const chosen = (): (typeof QUESTS)[number] => QUESTS.find((quest) => quest.id === quests.value) ?? QUESTS[0];
    const start = (ready: boolean): void => {
      log.jumpTo(chosen(), ready);
      host.refresh();
      host.toast(chosen().title);
    };

    const items = select(Object.keys(ITEMS).map((id): [string, string] => [id, tr(ITEMS[id].name)]).sort((a, b) => a[1].localeCompare(b[1])));
    const give = (): void => host.toast(bag.add(items.value) ? `+1 ${ITEMS[items.value].name}` : 'Your bag is full. Make room first.');

    const carried: (Carried | null)[] = [null, 'staff', 'bow', 'wand', 'axe', 'dagger', 'sword', 'mace'];
    const held = select(carried.map((kind) => [kind ?? '', tr(kind ? kind[0].toUpperCase() + kind.slice(1) : 'Nothing')]));
    const shield = node('input', 'admin-check');
    shield.type = 'checkbox';
    const shieldLabel = node('label', 'admin-label', 'Shield');
    shieldLabel.prepend(shield);
    const show = (): void => host.wield((held.value || null) as Carried | null, shield.checked);
    held.addEventListener('change', show);
    shield.addEventListener('change', show);

    const nearest = (pose: 'attack' | 'hurt'): void => {
      if (!host.creature(pose)) host.toast('No creature nearby');
    };

    body.replaceChildren(
      part('Level', row(level, button('Set level', setLevel))),
      part('Travel', row(lands, button('Go', () => host.travel(...wakeSpot(lands.value as (typeof ZONE_IDS)[number])))), row(people, button('Go', () => toPerson(people.value as NpcId)))),
      part('Quest', row(quests), row(button('Start quest', () => start(false)), button('Ready to hand in', () => start(true)), button('Go to quest giver', () => toPerson(chosen().giver)), button('Go to hand-in', () => toPerson(chosen().turnIn)))),
      part('Item', row(items, button('Give', give), button('+100 glimmer', () => bag.earn(100)))),
      part(
        'Poses',
        row(button('Swing', () => host.strike('swing')), button('Throw', () => host.strike('throw')), button('Loose arrow', () => host.strike('loose')), button('Flinch', () => host.strike('flinch')), button('Jump', () => host.jump())),
        row(button('Cast', () => host.channel('spell')), button('Draw bow', () => host.channel('bow')), button('Stop', () => host.channel(null))),
        row(node('span', 'admin-label', 'In hand'), held, shieldLabel),
        row(node('span', 'admin-label', 'Nearest creature'), button('Attack', () => nearest('attack')), button('Hit', () => nearest('hurt'))),
      ),
      part('Sounds', row(...Object.entries(host.sounds).map(([name, play]) => button(name, play)))),
    );
  }

  const draw = (): void => (sessionStorage.getItem(UNLOCKED) ? tools() : lock());

  return {
    toggle() {
      panel.hidden = !panel.hidden;
      if (!panel.hidden) draw();
    },
    close() {
      const open = !panel.hidden;
      panel.hidden = true;
      return open;
    },
  };
}
