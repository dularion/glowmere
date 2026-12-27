import { Database } from 'bun:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { cleanLook, cleanName, isPin, isSavedState, type KeepReply, type KeepRequest, type KeptCharacter } from '../shared/protocol.ts';

/**
 * The players' accounts and their characters, so everyone gets back to their game from any device. An account
 * is a user name and a PIN. Each character belongs to one account and is kept with its look, its saved state
 * (the same texts the game keeps in the browser) and a counter that goes up with every save. Account names and
 * character names are each unique, whatever their capitals.
 */

const PIN_TRIES = 5;
const PIN_LOCK_MS = 5 * 60_000;

interface CharacterRow {
  name: string;
  account: string;
  look: string;
  state: string;
  rev: number;
}

export interface Store {
  answer(request: KeepRequest): Promise<KeepReply>;
}

export function openStore(file: string): Store {
  mkdirSync(dirname(file), { recursive: true });
  const db = new Database(file, { create: true });
  db.run('PRAGMA journal_mode = WAL');
  db.run('CREATE TABLE IF NOT EXISTS accounts (id TEXT PRIMARY KEY, name TEXT NOT NULL, pin TEXT NOT NULL)');
  const characters = `(
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    account TEXT NOT NULL,
    look TEXT NOT NULL,
    state TEXT NOT NULL,
    rev INTEGER NOT NULL,
    updated INTEGER NOT NULL
  )`;
  db.run(`CREATE TABLE IF NOT EXISTS characters ${characters}`);
  // The first version kept a PIN with each character. Each of those becomes an account of the same name and PIN
  // that owns the character, so nothing saved then is lost.
  if (db.query<{ name: string }, []>('PRAGMA table_info(characters)').all().some((column) => column.name === 'pin')) {
    db.transaction(() => {
      db.run('INSERT OR IGNORE INTO accounts (id, name, pin) SELECT id, name, pin FROM characters');
      db.run(`CREATE TABLE characters_next ${characters}`);
      db.run('INSERT INTO characters_next (id, name, account, look, state, rev, updated) SELECT id, name, id, look, state, rev, updated FROM characters');
      db.run('DROP TABLE characters');
      db.run('ALTER TABLE characters_next RENAME TO characters');
    })();
  }

  const findAccount = db.query<{ pin: string }, [string]>('SELECT pin FROM accounts WHERE id = ?');
  const createAccount = db.query('INSERT INTO accounts (id, name, pin) VALUES (?, ?, ?)');
  const findCharacter = db.query<CharacterRow, [string]>('SELECT name, account, look, state, rev FROM characters WHERE id = ?');
  const charactersOf = db.query<CharacterRow, [string]>('SELECT name, account, look, state, rev FROM characters WHERE account = ? ORDER BY updated DESC');
  const createCharacter = db.query('INSERT INTO characters (id, name, account, look, state, rev, updated) VALUES (?, ?, ?, ?, ?, 1, ?)');
  const updateCharacter = db.query('UPDATE characters SET look = ?, state = ?, rev = ?, updated = ? WHERE id = ?');

  // A PIN is short, so guessing is slowed down: after a few wrong ones the account stays shut for a while.
  const wrong = new Map<string, { count: number; until: number }>();
  const locked = (id: string): boolean => (wrong.get(id)?.until ?? 0) > Date.now();
  function missed(id: string): void {
    const tries = wrong.get(id) ?? { count: 0, until: 0 };
    tries.count++;
    if (tries.count >= PIN_TRIES) Object.assign(tries, { count: 0, until: Date.now() + PIN_LOCK_MS });
    wrong.set(id, tries);
  }
  const no = (why: Extract<KeepReply, { ok: false }>['why'], rev?: number): KeepReply => ({ t: 'kept', ok: false, why, rev });

  return {
    async answer(request) {
      const user = cleanName(request.user);
      const id = user.toLowerCase();
      if (!user || !isPin(request.pin)) return no('bad');
      if (locked(id)) return no('wait');
      const account = findAccount.get(id);
      if (request.op === 'register') {
        if (account) return no('taken');
        createAccount.run(id, user, await Bun.password.hash(request.pin));
        return { t: 'kept', ok: true, characters: [] };
      }
      if (!account) return no('unknown');
      if (!(await Bun.password.verify(request.pin, account.pin))) {
        missed(id);
        return no('pin');
      }
      wrong.delete(id);
      if (request.op === 'login') {
        const kept: KeptCharacter[] = charactersOf.all(id).map((row) => ({ name: row.name, look: cleanLook(JSON.parse(row.look)), rev: row.rev, state: JSON.parse(row.state) as Record<string, string> }));
        return { t: 'kept', ok: true, characters: kept };
      }
      const name = cleanName(request.name);
      if (!name || !isSavedState(request.state)) return no('bad');
      const look = JSON.stringify(cleanLook(request.look));
      const state = JSON.stringify(request.state);
      const row = findCharacter.get(name.toLowerCase());
      if (!row) {
        createCharacter.run(name.toLowerCase(), name, id, look, state, Date.now());
        return { t: 'kept', ok: true, rev: 1 };
      }
      if (row.account !== id) return no('taken');
      // Somebody played on from another device in the meantime: their game is the newer one and stays.
      if ((request.rev ?? 0) < row.rev) return no('stale', row.rev);
      updateCharacter.run(look, state, row.rev + 1, Date.now(), name.toLowerCase());
      return { t: 'kept', ok: true, rev: row.rev + 1 };
    },
  };
}
