import { tr } from './lang.ts';
import { SAVED_KINDS, cleanName, isPin, type Board, type CharacterSummary, type KeepReply, type KeepRequest, type KeptCharacter, type Look, type Score } from '../shared/protocol.ts';

/**
 * The player's account on the game server and the characters kept there, so they get back to their game from
 * any device. A player signs in with a user name and a PIN before anything else; the device remembers both until
 * they sign out. The game itself goes on working from the browser's own storage: this copies that storage to
 * the server and back.
 */

const ACCOUNT = 'glimmerholt.account';
const ownerKey = (name: string): string => `glimmerholt.owner.${name}`;
const revKey = (name: string): string => `glimmerholt.rev.${name}`;
const stateKey = (kind: string, name: string): string => `glimmerholt.${kind}.${name}`;

/** The game that was on this device before the server's replaced it: kept so that nothing is lost for good. */
const backupKey = (name: string): string => `glimmerholt.backup.${name}`;
/** How far a saved game has come: its experience, which only ever grows. */
function xpOf(quests: string | undefined): number {
  try {
    return Number((JSON.parse(quests ?? 'null') as { xp?: unknown } | null)?.xp) || 0;
  } catch {
    return 0;
  }
}
const revOf = (name: string): number => Number(localStorage.getItem(revKey(name))) || 0;

interface Account {
  user: string;
  pin: string;
  /** What the server said at the last sign-in. It only decides what is shown: the server checks again whenever it matters. */
  admin: boolean;
}

/** Who is signed in on this device, if anyone. */
export function account(): Account | null {
  try {
    const saved = JSON.parse(localStorage.getItem(ACCOUNT) ?? 'null') as Partial<Account> | null;
    return saved && typeof saved.user === 'string' && isPin(saved.pin) ? { user: saved.user, pin: saved.pin, admin: saved.admin === true } : null;
  } catch {
    return null;
  }
}

export function signOut(): void {
  localStorage.removeItem(ACCOUNT);
}

/** Whether a character on this device is the signed-in player's: kept under their account, or not kept anywhere yet. */
export function mine(name: string): boolean {
  const owner = localStorage.getItem(ownerKey(name));
  return !owner || owner === account()?.user.toLowerCase();
}

/** Whether a character is kept on the server already. */
export const isKept = (name: string): boolean => !!localStorage.getItem(ownerKey(name));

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

/**
 * Deletes a character for good: on the server, which puts its last game aside first, and then everything this
 * device holds of it. Returns nothing, or why it did not work as a line for the player; nothing is taken off the
 * device while the server still has it.
 */
export async function dropCharacter(name: string): Promise<string | null> {
  if (isKept(name)) {
    const who = account();
    if (!who) return 'Sign in first.';
    const reply = await ask({ t: 'keep', op: 'drop', user: who.user, pin: who.pin, name });
    if (!reply?.ok) return reason(reply, 'elf');
  }
  // Everything kept for one character ends in its name; an account's drafts end in the account's.
  const tail = `.${name}`;
  for (const key of Object.keys(localStorage)) if (key.startsWith('glimmerholt.') && !key.startsWith('glimmerholt.drafts.') && key.endsWith(tail)) localStorage.removeItem(key);
  return null;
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

/** What went wrong, as a line for the player. `what` says whether a user name or an elf's name was asked for. */
function reason(reply: KeepReply | null, what: 'user' | 'elf' = 'user'): string {
  if (!reply) return 'The server cannot be reached right now.';
  if (reply.ok) return '';
  return {
    taken: what === 'user' ? 'This user name is already taken.' : 'This name is already taken. Choose another one.',
    pin: 'Wrong PIN.',
    unknown: 'There is no account of this name. Create it first.',
    wait: 'Too many wrong PINs. Wait five minutes.',
    stale: 'A game of this character that has come further is on the server. Saving has stopped: reload the page to fetch it.',
    bad: 'Enter a user name and a PIN of 4 to 8 digits.',
    denied: 'This account has no admin rights.',
  }[reply.why];
}

/** The server's characters come onto this device: each one whose game there is newer than the one here. */
function take(user: string, characters: KeptCharacter[]): void {
  for (const one of characters) {
    localStorage.setItem(ownerKey(one.name), user.toLowerCase());
    if (one.rev <= revOf(one.name)) continue;
    // The server's game has more saves than the one here. That alone does not make it the better one: this
    // device may have played on without its saves getting through. The game that has come further is kept. If
    // that is the one here, it stays and is saved up next; otherwise it is put aside before it is replaced.
    const here = localStorage.getItem(stateKey('quests', one.name));
    if (here !== null) {
      if (xpOf(here) > xpOf(one.state.quests)) {
        localStorage.setItem(revKey(one.name), String(one.rev));
        continue;
      }
      localStorage.setItem(backupKey(one.name), JSON.stringify({ at: Date.now(), rev: revOf(one.name), state: gather(one.name) }));
    }
    for (const kind of SAVED_KINDS) {
      if (kind in one.state) localStorage.setItem(stateKey(kind, one.name), one.state[kind]);
      else localStorage.removeItem(stateKey(kind, one.name));
    }
    localStorage.setItem(revKey(one.name), String(one.rev));
  }
}

/**
 * Signs in, or makes the account first. On success the device remembers the account and holds all its
 * characters. Returns them, or the reason it did not work as a line for the player.
 */
export async function signIn(user: string, pin: string, register: boolean): Promise<KeptCharacter[] | string> {
  const name = cleanName(user);
  if (!name || !isPin(pin)) return 'Enter a user name and a PIN of 4 to 8 digits.';
  const reply = await ask({ t: 'keep', op: register ? 'register' : 'login', user: name, pin });
  if (!reply?.ok) return reason(reply);
  localStorage.setItem(ACCOUNT, JSON.stringify({ user: name, pin, admin: reply.admin === true }));
  take(name, reply.characters ?? []);
  return reply.characters ?? [];
}

/** Asks the server again for the signed-in player's characters, so what another device played is here too. Null when that did not work. */
export async function pull(): Promise<KeptCharacter[] | null> {
  const me = account();
  if (!me) return null;
  const kept = await signIn(me.user, me.pin, false);
  return typeof kept === 'string' ? null : kept;
}

/** For an account with admin rights: every account's characters, or the reason there is no answer. */
export async function overview(): Promise<CharacterSummary[] | string> {
  const me = account();
  if (!me) return 'Sign in';
  const reply = await ask({ t: 'keep', op: 'overview', user: me.user, pin: me.pin });
  return reply?.ok ? (reply.overview ?? []) : reason(reply);
}

/** A stretch of one leaderboard from place `from` on, and where the character `name` stands on it; or the reason there is no answer. */
export async function board(name: string, score: Score, from: number): Promise<Board | string> {
  const me = account();
  if (!me) return 'Sign in';
  const reply = await ask({ t: 'keep', op: 'board', user: me.user, pin: me.pin, name, board: score, from });
  return reply?.ok && reply.board ? reply.board : reason(reply);
}

/** Saves one character under the account. Returns nothing when it worked, otherwise the reply to look at. */
async function save(name: string, look: Look, state: Record<string, string>): Promise<KeepReply | null> {
  const me = account();
  if (!me) return null;
  const reply = await ask({ t: 'keep', op: 'save', user: me.user, pin: me.pin, name, look, state, rev: revOf(name) });
  if (reply?.ok) {
    localStorage.setItem(ownerKey(name), me.user.toLowerCase());
    localStorage.setItem(revKey(name), String(reply.rev ?? 1));
  }
  return reply;
}

/**
 * A new character takes its name on the server; names are unique there. Returns nothing when the name is this
 * character's now, otherwise the reason as a line for the player.
 */
export async function claimName(name: string, look: Look): Promise<string> {
  const reply = await save(name, look, {});
  // A name that is there already is taken, even by the player's own other elf: a new character must not overwrite it.
  if (reply && !reply.ok && reply.why === 'stale') return 'This name is already taken. Choose another one.';
  return reply?.ok ? '' : reason(reply, 'elf');
}

/** A character that was only on this device goes up to the account. Returns nothing when it worked, otherwise the reason. */
export async function upload(name: string, look: Look): Promise<string> {
  const reply = await save(name, look, gather(name));
  return reply?.ok ? '' : reason(reply, 'elf');
}

/**
 * While the game runs: whenever something changed, the character is saved on the server again. Gives back a way
 * to save at once, for whoever is about to ask the server something that goes by the saved game.
 */
export function keepSaving(name: string, look: () => Look, toast: (text: string) => void): () => Promise<void> {
  let sent = '';
  let busy = false;
  let stopped = false;
  async function again(): Promise<void> {
    if (busy || stopped) return;
    const state = gather(name);
    const text = JSON.stringify(state);
    if (text === sent) return;
    busy = true;
    const reply = await save(name, look(), state);
    busy = false;
    if (reply?.ok) sent = text;
    else if (reply && (reply.why === 'stale' || reply.why === 'taken' || reply.why === 'pin')) {
      // Another device played on, or the account no longer fits: saving over it would lose that game.
      stopped = true;
      toast(reason(reply, 'elf'));
    }
  }
  window.setInterval(() => void again(), 10_000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void again();
  });
  void again();
  return again;
}

/** The small page that asks before something is done, with a line for what went wrong. */
export interface KeepDialog {
  /** Asks whether a character that is only on this device should go up to the account. `done` is told when it has. */
  offerUpload(name: string, look: () => Look, done: () => void): void;
  /** True when it was open. */
  close(): boolean;
}

export function buildKeepDialog(): KeepDialog {
  const byId = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
  const panel = byId('keep');
  const note = byId('keep-note');
  const ok = byId<HTMLButtonElement>('keep-ok');
  let confirm: () => Promise<void> = async () => {};
  const close = (): boolean => {
    const was = !panel.hidden;
    panel.hidden = true;
    return was;
  };
  ok.addEventListener('click', () => {
    ok.disabled = true;
    void confirm().finally(() => (ok.disabled = false));
  });
  byId('keep-later').addEventListener('click', close);
  byId('keep-close').addEventListener('click', close);

  return {
    offerUpload(name, look, done) {
      byId('keep-title').textContent = tr('Keep your character safe');
      byId('keep-text').textContent = tr('So far this character is only saved on this device. Upload it to your account? Then you get back to your game on any device.');
      ok.textContent = tr('Upload');
      note.textContent = '';
      confirm = async () => {
        const problem = await upload(name, look());
        if (problem) {
          note.textContent = tr(problem);
          return;
        }
        close();
        done();
      };
      panel.hidden = false;
    },
    close,
  };
}
