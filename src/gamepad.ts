/**
 * Playing with a controller (the standard layout of an Xbox pad, which browsers also give other pads):
 *
 *   left stick   walk; pushed forward twice in quick succession: walk on by itself (once more, or pulled back, ends it)
 *   right stick  look around
 *   A            jump, or press the chosen button of an open window
 *   B            close what is open, break off a cast, let go of the target (it never opens anything)
 *   X, RT        use the chosen skill      LB, RB        choose the skill before or after it
 *   Y            what the d-pad's pointer is on (as a click would), else search a fallen creature at your feet
 *                (takes everything), else talk to or use what is nearest
 *   LT           next target (the creature in the middle of the view is the target by itself)
 *   Back         map                       left stick pressed   character
 *   Start        menu                      right stick pressed  bag
 *   d-pad        moves a pointer over the picture, as a mouse would: what it is on is named, a creature near it
 *                becomes the target, and Y acts there, on the world and on the bars' buttons alike. In a window
 *                it moves the choice instead.
 *
 * Every window works the same way, before the game and in it: the d-pad moves the choice by where things stand on
 * the page, A presses it, B goes back. On a list or a slider LB and RB change the value. A on a field for text
 * brings up a small keyboard (X rubs out).
 *
 * A controller that is plugged in (browsers show it from its first button press on) is not used unasked: the game
 * asks once whether to play with it, and remembers the answer on this device (`glimmerholt.pad`).
 *
 * The pad is read once a frame, as the Gamepad API wants it. Nothing here knows the game: it presses the same keys a
 * keyboard would and clicks the same buttons a mouse would, through `PadHost`.
 */

import { tr } from './lang.ts';

export interface PadHost {
  /** Presses a key as the keyboard would: ' ', 'escape', 'tab', 'm', 'b', 'c'. */
  key(key: string): void;
  /** Turns the camera by so much, in radians. */
  look(yaw: number, pitch: number): void;
  /** Acts on what the pointer is on, or else talks to or uses whoever or whatever is nearest. */
  interact(): void;
  /**
   * The left stick was pushed forward or pulled back from rest. It counts as a tap on the key that walks that way:
   * two quick pushes forward walk on by themselves, one more or a pull back ends it.
   */
  flick(way: 'forward' | 'back'): void;
  /**
   * The d-pad while the world is in front: the way it is held (each -1, 0 or 1; right and down are positive), for the
   * game's pointer. Told every frame, with noughts while the d-pad is at rest or a window is open.
   */
  cursor(dx: number, dy: number, dt: number): void;
  toast(text: string): void;
  /** Starts the sound, if it has not started yet. */
  wake(): void;
  /** Breaks off a cast and lets go of the target; never opens anything. */
  cancel(): void;
}

export interface Pad {
  /** The left stick, as the touch stick gives it: x to the right, y towards the player. 0 without a pad. */
  x: number;
  y: number;
  /** The player has chosen to play with the controller, and it is there. */
  on: boolean;
  update(dt: number): void;
}

const DEAD = 0.18;
/** How far the left stick has to be pushed for it to count as a push, and how near its rest it has to come back before the next one counts. */
const PUSHED = 0.6, RESTED = 0.3;
const BUTTONS = { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, lt: 6, rt: 7, back: 8, start: 9, l3: 10, r3: 11, up: 12, down: 13, left: 14, right: 15 } as const;
/**
 * Every window of the game, the foremost first: the pad works in the first one that is open. The screens before
 * the game (title, sign-in, menu, characters) and the creator come last: they fill the page.
 */
export const WINDOWS = ['.pad-keys', '#ask', '#settings', '#keep', '#admin', '#talk', '#loot', '#levelup', '#shop', '#trades', '#questbook', '#spells', '#bestiary', '#feats', '#board', '#news', '#gear', '#sheet', '#bigmap', '#gate', '#peoples', '#front'];
/** These stand side by side (a merchant's wares beside the bag, the bag beside the character): the pad walks all that are open. */
const SIDE_BY_SIDE = ['#shop', '#trades', '#spells', '#gear', '#sheet', '#bigmap'];
/** What a pad can choose in a window. */
type Control = HTMLButtonElement | HTMLSelectElement | HTMLInputElement;
/** The keys of the small keyboard for names, and the ones for a PIN. */
const LETTERS = ['1234567890', 'qwertzuiopü', 'asdfghjklöä', 'yxcvbnmß- '];
const DIGITS = ['123', '456', '789', '0'];

/** A stick's rest is never exactly nought: what lies inside the dead ring counts as rest, the remainder is stretched to the full way. */
const eased = (value: number): number => (Math.abs(value) < DEAD ? 0 : (Math.sign(value) * (Math.abs(value) - DEAD)) / (1 - DEAD));

export function buildPad(host: PadHost): Pad {
  const pad: Pad = { x: 0, y: 0, on: false, update };
  const held = new Set<number>();
  // Whether to play with the controller: 'on', 'off', or not yet asked.
  const REMEMBERED = 'glimmerholt.pad';
  let mode: 'on' | 'off' | 'asking' | null = (['on', 'off'] as const).find((one) => one === localStorage.getItem(REMEMBERED)) ?? null;
  let seen = false;
  const ask = document.createElement('section');
  ask.className = 'pad-ask';
  ask.hidden = true;
  ask.setAttribute('role', 'dialog');
  const question = document.createElement('p');
  question.className = 'pad-ask-text';
  const answers = document.createElement('div');
  answers.className = 'pad-ask-answers';
  const answer = (label: string, hint: string, on: boolean): HTMLButtonElement => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = on ? 'pad-ask-button pad-ask-yes' : 'pad-ask-button';
    const key = document.createElement('span');
    key.className = 'pad-ask-key';
    key.textContent = hint;
    button.append(key, tr(label));
    button.addEventListener('click', () => decide(on));
    return button;
  };
  answers.append(answer('Use the controller', 'A', true), answer('Not now', 'B', false));
  ask.append(question, answers);
  document.body.append(ask);
  function decide(on: boolean): void {
    mode = on ? 'on' : 'off';
    localStorage.setItem(REMEMBERED, mode);
    ask.hidden = true;
    document.body.classList.toggle('with-pad', on);
    if (on) {
      mark();
      host.toast('Controller on: LB and RB choose a skill, X uses it.');
    }
  }
  /** A controller has shown up: ask, or go by what was answered before. */
  function found(name: string): void {
    seen = true;
    if (mode === 'on') {
      document.body.classList.add('with-pad');
      mark();
      host.toast('Controller on: LB and RB choose a skill, X uses it.');
    } else if (mode === null) {
      mode = 'asking';
      // The browser's name for it is long and ends in numbers: the part before the bracket is enough.
      question.textContent = tr(`Controller found: ${name.split('(')[0].trim() || 'Controller'}. Play with it?`);
      ask.hidden = false;
    }
  }
  function lost(): void {
    if (!seen) return;
    seen = false;
    held.clear();
    pushed = null;
    pad.x = pad.y = 0;
    ask.hidden = true;
    if (mode === 'asking') mode = null;
    if (document.body.classList.contains('with-pad')) host.toast('Controller unplugged.');
    document.body.classList.remove('with-pad');
    document.querySelectorAll('.skill-chosen, .pad-choice').forEach((one) => one.classList.remove('skill-chosen', 'pad-choice'));
    hideKeys();
  }
  let chosen = 0;
  let focus = 0;
  /** Which way the left stick is held pushed, until it has come back to rest. */
  let pushed: 'forward' | 'back' | null = null;

  const skills = (): HTMLButtonElement[] => [...document.querySelectorAll<HTMLButtonElement>('#skills .skill')].filter((button) => !button.hidden);
  /** Marks the chosen skill on the bar. */
  function mark(): void {
    const list = skills();
    if (list.length) chosen = ((chosen % list.length) + list.length) % list.length;
    document.querySelectorAll('.skill-chosen').forEach((button) => button.classList.remove('skill-chosen'));
    list[chosen]?.classList.add('skill-chosen');
  }
  /** The foremost open window, with those that stand beside it. */
  function windows(): HTMLElement[] {
    const open = WINDOWS.map((id) => document.querySelector<HTMLElement>(id)).filter((one): one is HTMLElement => !!one && !one.hidden);
    if (!open.length) return [];
    const side = open.filter((one) => SIDE_BY_SIDE.some((id) => one.matches(id)));
    return side.includes(open[0]) ? side : [open[0]];
  }
  /** What can be chosen in the foremost open window, or nothing when the world is in front. */
  function choices(): Control[] {
    return windows().flatMap((open) => [...open.querySelectorAll<Control>('button, select, input')]).filter((one) => !one.disabled && one.offsetParent !== null && one.type !== 'hidden' && !/close/.test(one.className));
  }
  function point(list: Control[]): void {
    document.querySelectorAll('.pad-choice').forEach((button) => button.classList.remove('pad-choice'));
    if (!list.length) return;
    focus = ((focus % list.length) + list.length) % list.length;
    list[focus].classList.add('pad-choice');
    list[focus].scrollIntoView({ block: 'nearest' });
  }

  // A small keyboard for a name or a PIN: it writes into the field it was opened for.
  const keysBox = document.createElement('section');
  keysBox.className = 'pad-keys';
  keysBox.hidden = true;
  let writing: HTMLInputElement | null = null;
  let capitals = true;
  const told = (field: HTMLInputElement): void => void field.dispatchEvent(new Event('input', { bubbles: true }));
  function showKeys(field: HTMLInputElement): void {
    writing = field;
    const pin = field.inputMode === 'numeric' || field.type === 'number';
    const key = (label: string, act: () => void, wide = false): HTMLButtonElement => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = wide ? 'pad-key pad-key-wide' : 'pad-key';
      button.textContent = label;
      button.addEventListener('click', act);
      return button;
    };
    const rows = (pin ? DIGITS : LETTERS).map((letters) => {
      const row = document.createElement('div');
      row.className = 'pad-keys-row';
      row.append(...[...letters].map((letter) => {
        const sign = capitals && !pin ? letter.toUpperCase() : letter;
        // A capital for the first letter of a name, small letters after it.
        return key(sign === ' ' ? '␣' : sign, () => {
          if (field.maxLength < 0 || field.value.length < field.maxLength) field.value += sign === 'SS' ? 'ß' : sign;
          told(field);
          if (capitals && !pin) {
            capitals = false;
            showKeys(field);
          }
        });
      }));
      return row;
    });
    const last = document.createElement('div');
    last.className = 'pad-keys-row';
    if (!pin) last.append(key('⇧', () => { capitals = !capitals; showKeys(field); }, true));
    last.append(key('⌫', () => { field.value = field.value.slice(0, -1); told(field); }, true), key('OK', hideKeys, true));
    keysBox.replaceChildren(...rows, last);
    keysBox.hidden = false;
    focus = 0;
  }
  function hideKeys(): void {
    keysBox.hidden = true;
    writing = null;
  }
  document.body.append(keysBox);

  /**
   * The button that lies next in a direction, by where the buttons stand on the page: so the d-pad walks a grid of
   * swatches or a row of tabs as the eye does. With nothing that way, the choice stays.
   */
  function towards(list: Control[], dx: number, dy: number): number {
    const from = list[Math.min(focus, list.length - 1)].getBoundingClientRect();
    const [fx, fy] = [from.left + from.width / 2, from.top + from.height / 2];
    let best = focus;
    let least = Infinity;
    list.forEach((button, i) => {
      const box = button.getBoundingClientRect();
      const [x, y] = [box.left + box.width / 2 - fx, box.top + box.height / 2 - fy];
      const along = x * dx + y * dy;
      if (i === focus || along < 4) return;
      // Straight ahead counts for more than near but off to the side.
      const cost = along + 2.5 * Math.abs(x * dy + y * dx);
      if (cost < least) [best, least] = [i, cost];
    });
    return best;
  }

  /** A on what is chosen: a button is pressed, a box ticked, a list moves on by one, a field for text gets the keyboard. */
  function act(one: Control): void {
    if (one instanceof HTMLSelectElement) return turn(one, 1);
    if (one instanceof HTMLInputElement && !['checkbox', 'radio', 'range', 'button', 'submit'].includes(one.type)) {
      capitals = one.value === '' && one.type !== 'password';
      return showKeys(one);
    }
    if (!(one instanceof HTMLInputElement && one.type === 'range')) one.click();
  }
  /** LB and RB on a list or a slider: one choice or one step back or on. */
  function turn(one: Control, by: number): void {
    if (one instanceof HTMLSelectElement) {
      one.selectedIndex = (one.selectedIndex + by + one.options.length) % one.options.length;
    } else if (one instanceof HTMLInputElement && one.type === 'range') {
      const [low, high] = [Number(one.min || 0), Number(one.max || 100)];
      one.value = String(Math.min(Math.max(Number(one.value) + (by * (high - low)) / 20, low), high));
    } else return;
    one.dispatchEvent(new Event('input', { bubbles: true }));
    one.dispatchEvent(new Event('change', { bubbles: true }));
  }
  /** B: the keyboard goes away, then whatever is open closes; before the game it is the screen's own way back. */
  function back(): void {
    if (writing) return hideKeys();
    const way = windows().flatMap((open) => [...open.querySelectorAll<HTMLButtonElement>('button[id$="-back"]')]).find((button) => button.offsetParent !== null);
    if (way) way.click();
    else host.key('escape');
  }

  function press(button: number): void {
    const list = choices();
    if (list.length) {
      // A window is open: the pad works in it.
      const at = list[Math.min(focus, list.length - 1)];
      const way = button === BUTTONS.up ? [0, -1] : button === BUTTONS.down ? [0, 1] : button === BUTTONS.left ? [-1, 0] : button === BUTTONS.right ? [1, 0] : null;
      if (way) focus = towards(list, way[0], way[1]);
      else if (button === BUTTONS.a) return act(at);
      else if (button === BUTTONS.lb) return turn(at, -1);
      else if (button === BUTTONS.rb) return turn(at, 1);
      else if (button === BUTTONS.b || button === BUTTONS.start) return back();
      else if (button === BUTTONS.x && writing) return void (writing.value = writing.value.slice(0, -1), told(writing));
      return point(list);
    }
    if (button === BUTTONS.a) host.key(' ');
    // B only ever takes something away: a cast, the target. With nothing to take away it does nothing; the menu is on Start.
    else if (button === BUTTONS.b) host.cancel();
    else if (button === BUTTONS.start) host.key('escape');
    else if (button === BUTTONS.x || button === BUTTONS.rt) skills()[chosen]?.click();
    else if (button === BUTTONS.y) host.interact();
    else if (button === BUTTONS.lb) chosen--;
    else if (button === BUTTONS.rb) chosen++;
    else if (button === BUTTONS.lt) host.key('tab');
    else if (button === BUTTONS.back) host.key('m');
    // The d-pad is the pointer here (see `update`): bag and character are on the sticks' own buttons.
    else if (button === BUTTONS.r3) host.key('b');
    else if (button === BUTTONS.l3) host.key('c');
    mark();
  }

  function update(dt: number): void {
    const now = navigator.getGamepads?.().find((one) => one?.connected && one.mapping === 'standard') ?? null;
    pad.on = !!now && mode === 'on';
    if (!now) return lost();
    if (!seen) found(now.id);
    pad.on = mode === 'on';
    if (mode !== 'on') {
      // Not in use. While the question is up, A and B answer it.
      if (mode === 'asking') {
        const [yes, no] = [now.buttons[BUTTONS.a]?.pressed, now.buttons[BUTTONS.b]?.pressed];
        if ((yes && !held.has(BUTTONS.a)) || (no && !held.has(BUTTONS.b))) decide(!!yes);
        for (const i of [BUTTONS.a, BUTTONS.b]) now.buttons[i]?.pressed ? held.add(i) : held.delete(i);
      }
      return;
    }
    pad.x = eased(now.axes[0] ?? 0);
    pad.y = eased(now.axes[1] ?? 0);
    // A push of the left stick from rest is told once, as a key's press is: forward (up) or back.
    if (Math.abs(pad.y) < RESTED) pushed = null;
    else if (!pushed && Math.abs(pad.y) > PUSHED) host.flick((pushed = pad.y < 0 ? 'forward' : 'back'));
    const [rx, ry] = [eased(now.axes[2] ?? 0), eased(now.axes[3] ?? 0)];
    if (rx || ry) host.look(-rx * 2.8 * dt, ry * 1.7 * dt);
    now.buttons.forEach((button, i) => {
      // The triggers are pressed by degrees: half way counts.
      const down = button.pressed || button.value > 0.5;
      if (down && !held.has(i)) {
        // A button press counts as the first touch the browser wants before it lets sound play.
        host.wake();
        press(i);
      }
      if (down) held.add(i);
      else held.delete(i);
    });
    // A window that opened or closed since: its choice starts at the top, and the mark follows what is there.
    const list = choices();
    // With the world in front the d-pad moves the game's pointer for as long as it is held.
    const held1 = (button: number): number => (now.buttons[button]?.pressed ? 1 : 0);
    host.cursor(list.length ? 0 : held1(BUTTONS.right) - held1(BUTTONS.left), list.length ? 0 : held1(BUTTONS.down) - held1(BUTTONS.up), dt);
    if (!list.some((button) => button.classList.contains('pad-choice'))) {
      focus = 0;
      point(list);
    }
    if (!document.querySelector('.skill-chosen')) mark();
  }

  return pad;
}
