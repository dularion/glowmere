import { tr } from './lang.ts';
import { SAVED_KINDS, cleanName, isPin, type KeepReply, type KeepRequest, type Look } from '../shared/protocol.ts';

/**
 * Keeping a character on the game server, so its player gets back to it from any device. The game itself goes on
 * working from the browser's own storage; this copies that storage to the server and back. A character is opened
 * with its name and a PIN, which the device remembers once it was entered.
 */

const pinKey = (name: string): string => `glimmerholt.pin.${name}`;
const revKey = (name: string): string => `glimmerholt.rev.${name}`;
const stateKey = (kind: string, name: string): string => `glimmerholt.${kind}.${name}`;

export const pinOf = (name: string): string => localStorage.getItem(pinKey(name)) ?? '';
const revOf = (name: string): number => Number(localStorage.getItem(revKey(name))) || 0;
const setRev = (name: string, rev: number): void => localStorage.setItem(revKey(name), String(rev));

/** One question to the server and its answer. Null when the server cannot be reached. */
function ask(request: KeepRequest): Promise<KeepReply | null> {
  return new Promise((done) => {
    const scheme = location.protocol === 'https:' ? 'wss' : 'ws';
    const socket = new WebSocket(`${scheme}://${location.host}${import.meta.env.BASE_URL}ws`);
    let answered = false;
    const finish = (reply: KeepReply | null): void => {
      if (answered) return;
      answered = true;
      window.clearTimeout(timer);
      socket.close();
      done(reply);
    };
    const timer = window.setTimeout(() => finish(null), 6000);
    socket.addEventListener('open', () => socket.send(JSON.stringify(request)));
    socket.addEventListener('message', (event) => {
      const reply = JSON.parse(String(event.data)) as { t?: string };
      if (reply.t === 'kept') finish(reply as KeepReply);
    });
    socket.addEventListener('close', () => finish(null));
    socket.addEventListener('error', () => finish(null));
  });
}

/** Everything the browser has saved for a character. */
function gather(name: string): Record<string, string> {
  const state: Record<string, string> = {};
  for (const kind of SAVED_KINDS) {
    const text = localStorage.getItem(stateKey(kind, name));
    if (text !== null) state[kind] = text;
  }
  return state;
}

function restore(name: string, state: Record<string, string>): void {
  for (const kind of SAVED_KINDS) {
    if (kind in state) localStorage.setItem(stateKey(kind, name), state[kind]);
    else localStorage.removeItem(stateKey(kind, name));
  }
}

/** What went wrong, as a line for the player. */
function reason(reply: KeepReply | null): string {
  if (!reply) return 'The server cannot be reached right now.';
  if (reply.ok) return '';
  return {
    taken: 'This name already belongs to another elf on the server. If it is yours, enter its PIN.',
    pin: 'Wrong PIN.',
    unknown: 'No elf of this name is kept on the server.',
    wait: 'Too many wrong PINs. Wait five minutes.',
    stale: 'A newer game of this elf is on the server. Reload the page to fetch it.',
    bad: 'A PIN has 4 to 8 digits.',
  }[reply.why];
}

/**
 * A new character takes its name on the server, under its PIN. Names are unique there. Returns nothing when
 * the name is this character's now, otherwise the reason as a line for the player.
 */
export async function claimName(name: string, pin: string, look: Look): Promise<string> {
  if (!isPin(pin)) return 'A PIN has 4 to 8 digits.';
  const reply = await ask({ t: 'keep', op: 'claim', name, pin, look, state: {}, rev: 0 });
  // A name that is there already is taken, whoever knows its PIN: a new character must not overwrite it.
  if (reply && !reply.ok && (reply.why === 'taken' || reply.why === 'stale')) return 'This name is already taken. Choose another one.';
  if (!reply?.ok) return reason(reply);
  localStorage.setItem(pinKey(name), pin);
  setRev(name, reply.rev);
  return '';
}

/**
 * Before a character with a PIN enters: if the server has a newer game than this device, it is fetched. Returns
 * the look saved with it, so the figure is the one last played.
 */
export async function fetchNewer(name: string): Promise<Look | null> {
  const pin = pinOf(name);
  if (!pin) return null;
  const reply = await ask({ t: 'keep', op: 'load', name, pin });
  if (!reply?.ok || reply.rev <= revOf(name) || !reply.state) return null;
  restore(name, reply.state);
  setRev(name, reply.rev);
  return reply.look ?? null;
}

/** While the game runs: whenever something changed, the character is saved on the server again. */
export function keepSaving(name: string, look: () => Look, toast: (text: string) => void): void {
  let sent = '';
  let busy = false;
  let stopped = false;
  async function save(): Promise<void> {
    const pin = pinOf(name);
    if (!pin || busy || stopped) return;
    const state = gather(name);
    const text = JSON.stringify(state);
    if (text === sent) return;
    busy = true;
    // `claim` also puts the character there again if the server has lost it.
    const reply = await ask({ t: 'keep', op: 'claim', name, pin, look: look(), state, rev: revOf(name) });
    busy = false;
    if (reply?.ok) {
      sent = text;
      setRev(name, reply.rev);
    } else if (reply && (reply.why === 'stale' || reply.why === 'taken' || reply.why === 'pin')) {
      // Another device played on, or the PIN no longer fits: saving over it would lose that game.
      stopped = true;
      toast(reason(reply));
    }
  }
  window.setInterval(() => void save(), 10_000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void save();
  });
  void save();
}

export interface KeepDialog {
  /** In the game: the player gives their character a PIN, and it is kept on the server from then on. */
  offerPin(name: string, look: () => Look, done: () => void): void;
  /** On the roster: a character kept on the server is fetched onto this device. */
  offerFetch(done: (name: string, look: Look) => void): void;
  /** True when it was open. */
  close(): boolean;
}

export function buildKeepDialog(): KeepDialog {
  const byId = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
  const panel = byId('keep');
  const nameField = byId<HTMLInputElement>('keep-name');
  const pinField = byId<HTMLInputElement>('keep-pin');
  const note = byId('keep-note');
  const ok = byId<HTMLButtonElement>('keep-ok');
  let confirm: () => Promise<void> = async () => {};

  function open(title: string, text: string, action: string, withName: boolean, act: () => Promise<void>): void {
    byId('keep-title').textContent = tr(title);
    byId('keep-text').textContent = tr(text);
    ok.textContent = tr(action);
    byId('keep-name-row').hidden = !withName;
    nameField.value = pinField.value = note.textContent = '';
    confirm = act;
    panel.hidden = false;
    (withName ? nameField : pinField).focus();
  }
  const close = (): boolean => {
    const was = !panel.hidden;
    panel.hidden = true;
    return was;
  };
  async function submit(): Promise<void> {
    if (!isPin(pinField.value)) {
      note.textContent = tr('A PIN has 4 to 8 digits.');
      return;
    }
    ok.disabled = true;
    await confirm();
    ok.disabled = false;
  }
  ok.addEventListener('click', () => void submit());
  for (const field of [nameField, pinField]) {
    field.addEventListener('keydown', (event) => {
      // Typing here is not walking.
      event.stopPropagation();
      if (event.key === 'Enter') void submit();
      if (event.key === 'Escape') close();
    });
  }
  byId('keep-later').addEventListener('click', close);
  byId('keep-close').addEventListener('click', close);

  return {
    offerPin(name, look, done) {
      open('Keep your elf safe', 'So far this elf is only saved on this device. Upload it to the server? Choose a PIN of 4 to 8 digits: with the name and this PIN you get back to your game on any device.', 'Save', false, async () => {
        const pin = pinField.value;
        const reply = await ask({ t: 'keep', op: 'claim', name, pin, look: look(), state: gather(name), rev: revOf(name) });
        // A newer game under this name and PIN is the player's own, from another device: the PIN is right.
        if (reply?.ok || (reply && reply.why === 'stale')) localStorage.setItem(pinKey(name), pin);
        if (!reply?.ok) {
          note.textContent = tr(reason(reply));
          return;
        }
        setRev(name, reply.rev);
        close();
        done();
      });
    },
    offerFetch(done) {
      open('Fetch an elf', 'Enter the name and the PIN of an elf that is kept on the server.', 'Fetch', true, async () => {
        const name = cleanName(nameField.value);
        const pin = pinField.value;
        const reply = await ask({ t: 'keep', op: 'load', name, pin });
        if (!reply?.ok || !reply.state || !reply.look) {
          note.textContent = tr(reason(reply));
          return;
        }
        restore(name, reply.state);
        localStorage.setItem(pinKey(name), pin);
        setRev(name, reply.rev);
        close();
        done(name, reply.look);
      });
    },
    close,
  };
}
