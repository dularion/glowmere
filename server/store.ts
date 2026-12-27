import { Database } from 'bun:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { cleanLook, cleanName, isPin, isSavedState, type KeepReply, type KeepRequest } from '../shared/protocol.ts';

/**
 * The characters kept on the server, so a player gets back to their game from any device: one row per
 * character with its look, its saved state (the same texts the game keeps in the browser) and a counter that
 * goes up with every save. A character is opened with its name and its PIN.
 */

const PIN_TRIES = 5;
const PIN_LOCK_MS = 5 * 60_000;

interface Row {
  pin: string;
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
  db.run(`CREATE TABLE IF NOT EXISTS characters (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    pin TEXT NOT NULL,
    look TEXT NOT NULL,
    state TEXT NOT NULL,
    rev INTEGER NOT NULL,
    updated INTEGER NOT NULL
  )`);
  const find = db.query<Row, [string]>('SELECT pin, look, state, rev FROM characters WHERE id = ?');
  const create = db.query('INSERT INTO characters (id, name, pin, look, state, rev, updated) VALUES (?, ?, ?, ?, ?, 1, ?)');
  const update = db.query('UPDATE characters SET look = ?, state = ?, rev = ?, updated = ? WHERE id = ?');

  // A PIN is short, so guessing is slowed down: after a few wrong ones the character stays shut for a while.
  const wrong = new Map<string, { count: number; until: number }>();
  const locked = (id: string): boolean => (wrong.get(id)?.until ?? 0) > Date.now();
  function missed(id: string): void {
    const tries = wrong.get(id) ?? { count: 0, until: 0 };
    tries.count++;
    if (tries.count >= PIN_TRIES) Object.assign(tries, { count: 0, until: Date.now() + PIN_LOCK_MS });
    wrong.set(id, tries);
  }

  return {
    async answer(request) {
      const name = cleanName(request.name);
      // One character per name, whatever its capitals.
      const id = name.toLowerCase();
      if (!name || !isPin(request.pin)) return { t: 'kept', ok: false, why: 'bad' };
      if (locked(id)) return { t: 'kept', ok: false, why: 'wait' };
      const row = find.get(id);
      if (row && !(await Bun.password.verify(request.pin, row.pin))) {
        missed(id);
        return { t: 'kept', ok: false, why: request.op === 'claim' ? 'taken' : 'pin' };
      }
      wrong.delete(id);
      if (request.op === 'load') {
        if (!row) return { t: 'kept', ok: false, why: 'unknown' };
        return { t: 'kept', ok: true, rev: row.rev, look: cleanLook(JSON.parse(row.look)), state: JSON.parse(row.state) as Record<string, string> };
      }
      if (!isSavedState(request.state)) return { t: 'kept', ok: false, why: 'bad' };
      const look = JSON.stringify(cleanLook(request.look));
      const state = JSON.stringify(request.state);
      if (!row) {
        if (request.op !== 'claim') return { t: 'kept', ok: false, why: 'unknown' };
        create.run(id, name, await Bun.password.hash(request.pin), look, state, Date.now());
        return { t: 'kept', ok: true, rev: 1 };
      }
      // Somebody played on from another device in the meantime: their game is the newer one and stays.
      if ((request.rev ?? 0) < row.rev) return { t: 'kept', ok: false, why: 'stale', rev: row.rev };
      update.run(look, state, row.rev + 1, Date.now(), id);
      return { t: 'kept', ok: true, rev: row.rev + 1 };
    },
  };
}
