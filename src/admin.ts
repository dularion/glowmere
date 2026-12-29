import { ITEMS, type Bag, type Carried } from './bag.ts';
import { tr } from './lang.ts';
import { LANDS, landWalkable, wakeSpot } from './lands.ts';
import { NPCS, QUESTS, type NpcId, type QuestLog } from './quests.ts';
import { overview } from './keep.ts';
import { ZONE_IDS, choices, zoneDisc, type ZoneId } from '../shared/protocol.ts';

/**
 * The workshop: a panel for trying things out without playing up to them, and for looking after the game. It
 * sets the level, travels to any place picked on the map or to any person, starts any quest, hands out any item,
 * plays every pose and sound, and lists every account with its characters.
 *
 * It is there for accounts with admin rights, which the server hands out (`bun run admin <user name>`). What the
 * tools change is the character saved on this device; the list of everyone's characters comes from the server,
 * which checks the rights itself before it answers.
 */

/** What the workshop may reach of the running game. */
export interface AdminHost {
  log: QuestLog;
  bag: Bag;
  toast(text: string): void;
  /** Puts the player somewhere else, with the loading bar in between. */
  travel(x: number, z: number): void;
  /**
   * Opens the big map to pick a place on. `done` hears the spot that was clicked on a land's own map, or nothing
   * when the map was closed without a choice.
   */
  pickPlace(done: (spot: { zone: ZoneId; x: number; z: number } | null) => void): void;
  /** Where a villager stands. */
  whereIs(npc: NpcId): { x: number; z: number } | undefined;
  /** After the level or the quests were changed: everything that shows them is drawn again. */
  refresh(): void;
  /** The player's own figure, for its poses. */
  strike(kind: 'swing' | 'throw' | 'loose' | 'flinch'): void;
  channel(kind: 'spell' | 'bow' | null): void;
  wield(kind: Carried | null, shield: boolean): void;
  jump(): void;
  /** Lets the player's own figure move in slow motion. */
  slow(on: boolean): void;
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
const landSelect = (): HTMLSelectElement => select(ZONE_IDS.map((zone) => [zone, tr(LANDS[zone].name)]));
const levelField = (level: number): HTMLInputElement => {
  const made = node('input', 'setting-select admin-number');
  made.type = 'number';
  made.min = '1';
  made.max = '60';
  made.value = String(level);
  made.addEventListener('keydown', (event) => event.stopPropagation());
  return made;
};
const levelOf = (field: HTMLInputElement): number => Math.min(Math.max(Math.round(Number(field.value)) || 1, 1), 60);

/** An open land ends in hills some metres inside its rim: nobody is set down in them. */
const RIM = 10;
/** Under ground, how far from the wall the nearest floor is taken: right at the rock the camera has no room. */
const OFF_WALL = 1.5;
/**
 * Where a traveller is set down who picked a spot on a land's map: the spot itself where a walker can stand, else
 * the nearest ground round it, else where the land is entered.
 */
export function landing(zone: ZoneId, x: number, z: number): [number, number] {
  const disc = zoneDisc(zone);
  const stands = (px: number, pz: number, slack = 0): boolean => Math.hypot(px - disc.x, pz - disc.z) <= disc.r - RIM && landWalkable(zone, px, pz, slack);
  // A spot beyond the land's rim is drawn in to it first.
  const out = Math.hypot(x - disc.x, z - disc.z);
  const pull = Math.min(1, (disc.r - RIM) / (out || 1));
  const [sx, sz] = [disc.x + (x - disc.x) * pull, disc.z + (z - disc.z) * pull];
  if (stands(sx, sz)) return [sx, sz];
  for (let away = 1; away <= 90; away++)
    for (let k = 0; k < 32; k++) {
      const a = (k / 32) * Math.PI * 2;
      const [px, pz] = [sx + Math.sin(a) * away, sz + Math.cos(a) * away];
      if (stands(px, pz, -OFF_WALL)) return [px, pz];
    }
  return wakeSpot(zone);
}

/**
 * For the admin area before the game: go to any land as a guest of a chosen calling and level. The guest is nobody's
 * elf: it lives on this device only and starts afresh each time.
 */
export function guestTools(go: (zone: ZoneId, level: number, calling: number) => void): HTMLElement {
  const lands = landSelect();
  const calling = select(choices.calling.map((name, index) => [String(index), tr(name)]));
  const level = levelField(20);
  return part('Visit a land as a guest', row(lands, calling, level, button('Go', () => go(lands.value as ZoneId, levelOf(level), Number(calling.value)))), node('p', 'panel-hint', 'The guest is not one of your characters: no quest of theirs is touched, and nothing of it is saved on the server.'));
}

/** Everyone who plays here, as a table: asked from the server each time `list` is called. Admins only. */
export function playerList(): { players: HTMLDivElement; list: () => Promise<void> } {
  const players = node('div', 'admin-players');
  const list = async (): Promise<void> => {
    players.textContent = tr('Loading...');
    const all = await overview();
    if (typeof all === 'string') {
      players.textContent = tr(all);
      return;
    }
    const table = node('table', 'admin-table');
    const head = table.createTHead().insertRow();
    for (const title of ['Account', 'Elf', 'Level', 'Calling', 'Land', 'Quests', 'Glimmer', 'Saved']) head.append(node('th', '', title));
    const rows = table.createTBody();
    for (const one of all) {
      const row = rows.insertRow();
      const when = new Date(one.saved).toLocaleString(document.documentElement.lang || undefined, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
      const cells = [`${one.account}${one.admin ? ' ★' : ''}`, one.name, String(one.level), tr(choices.calling[one.calling]), tr(LANDS[one.zone as ZoneId]?.name ?? one.zone), `${one.done} ✓ · ${one.running} …`, String(one.coins), when];
      for (const text of cells) row.insertCell().textContent = text;
    }
    players.replaceChildren(table);
  };
  return { players, list };
}

export function buildAdmin(host: AdminHost): Admin {
  const panel = document.getElementById('admin') as HTMLElement;
  const body = document.getElementById('admin-body') as HTMLElement;


  function tools(): void {
    const { log, bag } = host;

    const level = levelField(log.level);
    const setLevel = (): void => {
      log.setLevel(levelOf(level));
      host.refresh();
      host.toast(`Level ${log.level}`);
    };

    // Travelling goes by the map (Antonia, 2026-12-29): the workshop steps aside, the map opens, and a click on a
    // land's own map sets the character down there. The workshop comes back when a place was picked or the map closed.
    const pick = (): void => {
      panel.hidden = true;
      host.pickPlace((spot) => {
        panel.hidden = false;
        if (spot) host.travel(...landing(spot.zone, spot.x, spot.z));
      });
    };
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

    const carried: (Carried | null)[] = [null, 'staff', 'stick', 'branch', 'crosier', 'arcane', 'bow', 'wand', 'axe', 'dagger', 'sword', 'saber', 'mace'];
    const held = select(carried.map((kind) => [kind ?? '', tr(kind ? kind[0].toUpperCase() + kind.slice(1) : 'Nothing')]));
    let shielded = false;
    const show = (): void => host.wield((held.value || null) as Carried | null, shielded);
    held.addEventListener('change', show);

    // A pose can be played again and again, and slowly, so it can be looked at in peace.
    let last: (() => void) | null = null;
    let again = 0, played = 0, slowed = false;
    const pose = (label: string, act: () => void): HTMLButtonElement =>
      button(label, () => {
        last = act;
        played = performance.now();
        act();
      });
    const check = (label: string, changed: (on: boolean) => void): HTMLLabelElement => {
      const box = node('input', 'admin-check');
      box.type = 'checkbox';
      box.addEventListener('change', () => changed(box.checked));
      const made = node('label', 'admin-label', label);
      made.prepend(box);
      return made;
    };
    const repeat = check('Repeat', (on) => {
      window.clearInterval(again);
      // A slowed pose takes four times as long, so the next round waits for it.
      if (on)
        again = window.setInterval(() => {
          if (panel.hidden || !last || performance.now() - played < (slowed ? 4200 : 1800)) return;
          played = performance.now();
          last();
        }, 200);
    });
    const slowly = check('Slow motion', (on) => host.slow((slowed = on)));

    const nearest = (which: 'attack' | 'hurt'): void => {
      if (!host.creature(which)) host.toast('No creature nearby');
    };

    const { players, list } = playerList();

    body.replaceChildren(
      part('Players', row(button('Show everyone', () => void list())), players),
      part('Level', row(level, button('Set level', setLevel))),
      part('Travel', row(button('Pick on the map', pick)), row(people, button('Go', () => toPerson(people.value as NpcId)))),
      part('Quest', row(quests), row(button('Start quest', () => start(false)), button('Ready to hand in', () => start(true)), button('Go to quest giver', () => toPerson(chosen().giver)), button('Go to hand-in', () => toPerson(chosen().turnIn)))),
      part('Item', row(items, button('Give', give), button('+100 glimmer', () => bag.earn(100)))),
      part(
        'Poses',
        row(pose('Swing', () => host.strike('swing')), pose('Throw', () => host.strike('throw')), pose('Loose arrow', () => host.strike('loose')), pose('Flinch', () => host.strike('flinch')), pose('Jump', () => host.jump())),
        row(button('Cast', () => host.channel('spell')), button('Draw bow', () => host.channel('bow')), button('Stop', () => host.channel(null)), repeat, slowly),
        row(node('span', 'admin-label', 'In hand'), held, check('Shield', (on) => { shielded = on; show(); })),
        row(node('span', 'admin-label', 'Nearest creature'), pose('Attack', () => nearest('attack')), pose('Hit', () => nearest('hurt'))),
      ),
      part('Sounds', row(...Object.entries(host.sounds).map(([name, play]) => button(name, play)))),
    );
  }

  return {
    toggle() {
      panel.hidden = !panel.hidden;
      if (!panel.hidden) tools();
    },
    close() {
      const open = !panel.hidden;
      panel.hidden = true;
      return open;
    },
  };
}
