import { Database } from 'bun:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { BOARD_PAGE, SCORES, cleanLook, cleanName, cleanScores, isPin, isSavedState, levelOf, zoneAt, type Board, type CharacterSummary, type KeepReply, type KeepRequest, type KeptCharacter, type Score, type Scores } from '../shared/protocol.ts';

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
  /** Its numbers for the leaderboards, where the row was read with them. */
  scores?: string;
}

export interface Store {
  answer(request: KeepRequest): Promise<KeepReply>;
  /** The parties as they were kept: which party each character is in, by the character's token. */
  parties(): Map<string, number>;
  /** Keeps a character's party, or with 0 that it is in none. */
  setParty(key: string, party: number): void;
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

  // Admin rights belong to an account. They are given on the server, by `bun run admin <user name>` or by naming
  // the account in GAME_ADMINS, never from inside the game.
  if (!db.query<{ name: string }, []>('PRAGMA table_info(accounts)').all().some((column) => column.name === 'admin')) db.run('ALTER TABLE accounts ADD COLUMN admin INTEGER NOT NULL DEFAULT 0');
  // A character's numbers for the leaderboards stand beside its saved game (see `scoresOf` below).
  if (!db.query<{ name: string }, []>('PRAGMA table_info(characters)').all().some((column) => column.name === 'scores')) db.run("ALTER TABLE characters ADD COLUMN scores TEXT NOT NULL DEFAULT ''");
  const named = (process.env.GAME_ADMINS ?? '').split(',').map((one) => one.trim().toLowerCase()).filter(Boolean);
  for (const one of named) db.run('UPDATE accounts SET admin = 1 WHERE id = ?', [one]);
  // A test account is one whose characters are for trying things out: like an admin's, they stand on no
  // leaderboard (Antonia, 2026-12-30: "Testfiguren und Admin-Konten nicht auf die Liste"). Marked on the server
  // by `bun run tester <user name>` or by naming the account in GAME_TESTERS.
  if (!db.query<{ name: string }, []>('PRAGMA table_info(accounts)').all().some((column) => column.name === 'test')) db.run('ALTER TABLE accounts ADD COLUMN test INTEGER NOT NULL DEFAULT 0');
  const testers = (process.env.GAME_TESTERS ?? '').split(',').map((one) => one.trim().toLowerCase()).filter(Boolean);
  for (const one of testers) db.run('UPDATE accounts SET test = 1 WHERE id = ?', [one]);
  const findAccount = db.query<{ pin: string; admin: number; test: number }, [string]>('SELECT pin, admin, test FROM accounts WHERE id = ?');
  const everyone = db.query<CharacterRow & { owner: string; admin: number; updated: number }, []>(
    'SELECT c.name, c.account, c.look, c.state, c.rev, c.updated, a.name AS owner, a.admin FROM characters c JOIN accounts a ON a.id = c.account ORDER BY c.updated DESC',
  );
  const read = (text: string | undefined): Record<string, unknown> => {
    try {
      const parsed: unknown = JSON.parse(text ?? 'null');
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  };
  /** What the overview says about one character, read from its saved state. */
  function summary(row: CharacterRow & { owner: string; admin: number; updated: number }): CharacterSummary {
    const state = read(row.state) as Record<string, string>;
    const quests = read(state.quests);
    const phases = Object.values((quests.quests ?? {}) as Record<string, { phase?: string }>).map((one) => one?.phase);
    const at = read(state.at);
    return {
      account: row.owner,
      admin: row.admin === 1,
      name: row.name,
      level: levelOf(Number(quests.xp) || 0).level,
      zone: typeof at.x === 'number' ? zoneAt(at.x) : 'glade',
      calling: cleanLook(read(row.look)).calling,
      done: phases.filter((phase) => phase === 'done').length,
      running: phases.filter((phase) => phase === 'active' || phase === 'ready').length,
      coins: Number(read(state.bag).coins) || 0,
      saves: row.rev,
      saved: row.updated,
    };
  }
  const createAccount = db.query('INSERT INTO accounts (id, name, pin) VALUES (?, ?, ?)');
  const findCharacter = db.query<CharacterRow, [string]>('SELECT name, account, look, state, rev, scores FROM characters WHERE id = ?');
  const charactersOf = db.query<CharacterRow, [string]>('SELECT name, account, look, state, rev FROM characters WHERE account = ? ORDER BY updated DESC');
  const createCharacter = db.query('INSERT INTO characters (id, name, account, look, state, rev, updated, scores) VALUES (?, ?, ?, ?, ?, 1, ?, ?)');
  const updateCharacter = db.query('UPDATE characters SET look = ?, state = ?, rev = ?, updated = ?, scores = ? WHERE id = ?');
  const dropCharacter = db.query('DELETE FROM characters WHERE id = ?');

  // The leaderboards. A character's numbers are kept beside its saved game, so that a board is read from a few
  // short texts and not from every saved game. The game works them out and sends them as the saved kind
  // `scores`; its level and the quests it handed in are read from the saved game itself, which is there for
  // every character, also one saved before there were leaderboards.
  function scoresOf(state: Record<string, unknown>): Scores {
    const scores = cleanScores(read(state.scores as string | undefined));
    const quests = read(state.quests as string | undefined);
    scores.level = levelOf(Number(quests.xp) || 0).level;
    scores.quests = Object.values((quests.quests ?? {}) as Record<string, { phase?: string }>).filter((one) => one?.phase === 'done').length;
    return scores;
  }
  // Characters from before there were leaderboards get their numbers once, from their saved games.
  const unscored = db.query<{ id: string; state: string }, []>("SELECT id, state FROM characters WHERE scores = ''").all();
  if (unscored.length) {
    const fill = db.query('UPDATE characters SET scores = ? WHERE id = ?');
    db.transaction(() => {
      for (const row of unscored) fill.run(JSON.stringify(scoresOf(read(row.state))), row.id);
    })();
  }
  // Everybody but the characters of admin and test accounts. They are read anew when a save has changed
  // somebody's numbers, and every few seconds anyway (an account may have been marked meanwhile); each board's
  // order is worked out the first time it is asked for after that, and handed out a stretch at a time.
  const scored = db.query<{ id: string; name: string; look: string; scores: string }, []>('SELECT c.id, c.name, c.look, c.scores FROM characters c JOIN accounts a ON a.id = c.account WHERE a.admin = 0 AND a.test = 0');
  const BOARD_FRESH = 5000;
  type Standing = { id: string; name: string; calling: number; scores: Scores };
  let standing: { at: number; all: Standing[]; orders: Map<Score, Standing[]> } = { at: 0, all: [], orders: new Map() };
  let boardsStale = true;
  function orderOf(score: Score): Standing[] {
    if (boardsStale || Date.now() - standing.at > BOARD_FRESH) {
      standing = { at: Date.now(), all: scored.all().map((row) => ({ id: row.id, name: row.name, calling: cleanLook(read(row.look)).calling, scores: cleanScores(read(row.scores)) })), orders: new Map() };
      boardsStale = false;
    }
    let order = standing.orders.get(score);
    if (!order) {
      // Whoever has any of what the board counts, the most first; of equal numbers the name decides, so a
      // board reads the same every time.
      order = standing.all.filter((row) => row.scores[score] > 0).sort((a, b) => b.scores[score] - a.scores[score] || a.name.localeCompare(b.name));
      standing.orders.set(score, order);
    }
    return order;
  }
  function board(score: Score, from: number, name: string): Board {
    const order = orderOf(score);
    const start = Math.min(Math.max(Math.floor(from) || 0, 0), order.length);
    const place = name ? order.findIndex((row) => row.id === name.toLowerCase()) : -1;
    return {
      score,
      from: start,
      rows: order.slice(start, start + BOARD_PAGE).map((row) => ({ name: row.name, calling: row.calling, level: row.scores.level, score: row.scores[score] })),
      of: order.length,
      mine: place >= 0 ? { rank: place + 1, score: order[place].scores[score] } : undefined,
    };
  }

  // No saved game is ever simply written over. The version a save replaces goes into a history: at most one every
  // two minutes while a game runs on, and always when the new save is not a plain step on from it (another device,
  // or less progress than before). A game that was lost can be brought back from here by hand.
  db.run('CREATE TABLE IF NOT EXISTS character_history (id TEXT NOT NULL, rev INTEGER NOT NULL, look TEXT NOT NULL, state TEXT NOT NULL, saved INTEGER NOT NULL, why TEXT NOT NULL)');
  db.run('CREATE INDEX IF NOT EXISTS character_history_id ON character_history (id, saved)');
  const HISTORY_EVERY = 2 * 60_000;
  const HISTORY_MOST = 400;
  const lastKept = db.query<{ saved: number }, [string]>('SELECT saved FROM character_history WHERE id = ? ORDER BY saved DESC LIMIT 1');
  const keepOld = db.query('INSERT INTO character_history (id, rev, look, state, saved, why) VALUES (?, ?, ?, ?, ?, ?)');
  const thinOut = db.query('DELETE FROM character_history WHERE id = ? AND rowid NOT IN (SELECT rowid FROM character_history WHERE id = ? ORDER BY saved DESC LIMIT ?)');
  function archive(id: string, row: CharacterRow, why: 'time' | 'other-device' | 'less-progress' | 'deleted'): void {
    if (why === 'time' && Date.now() - (lastKept.get(id)?.saved ?? 0) < HISTORY_EVERY) return;
    keepOld.run(id, row.rev, row.look, row.state, Date.now(), why);
    thinOut.run(id, id, HISTORY_MOST);
  }
  /** How far a saved game has come: its experience, which only ever grows while a character is played. */
  const progress = (state: Record<string, unknown>): number => Number(read(state.quests as string | undefined).xp) || 0;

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

  // Parties are part of the game's state like the saved games: they are kept here, so they outlast a restart.
  db.run('CREATE TABLE IF NOT EXISTS parties (key TEXT PRIMARY KEY, party INTEGER NOT NULL)');
  const allParties = db.query<{ key: string; party: number }, []>('SELECT key, party FROM parties');
  const putParty = db.query('INSERT INTO parties (key, party) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET party = excluded.party');
  const dropParty = db.query('DELETE FROM parties WHERE key = ?');

  return {
    parties: () => new Map(allParties.all().map((row) => [row.key, row.party])),
    setParty(key, party) {
      if (party > 0) putParty.run(key, party);
      else dropParty.run(key);
    },
    async answer(request) {
      const user = cleanName(request.user);
      const id = user.toLowerCase();
      if (!user || !isPin(request.pin)) return no('bad');
      if (locked(id)) return no('wait');
      const account = findAccount.get(id);
      if (request.op === 'register') {
        if (account) return no('taken');
        createAccount.run(id, user, await Bun.password.hash(request.pin));
        if (named.includes(id)) db.run('UPDATE accounts SET admin = 1 WHERE id = ?', [id]);
        if (testers.includes(id)) db.run('UPDATE accounts SET test = 1 WHERE id = ?', [id]);
        return { t: 'kept', ok: true, characters: [], admin: named.includes(id) };
      }
      if (!account) return no('unknown');
      if (!(await Bun.password.verify(request.pin, account.pin))) {
        missed(id);
        return no('pin');
      }
      wrong.delete(id);
      if (request.op === 'login') {
        const kept: KeptCharacter[] = charactersOf.all(id).map((row) => ({ name: row.name, look: cleanLook(JSON.parse(row.look)), rev: row.rev, state: JSON.parse(row.state) as Record<string, string> }));
        return { t: 'kept', ok: true, characters: kept, admin: account.admin === 1 };
      }
      if (request.op === 'overview') {
        if (account.admin !== 1) return no('denied');
        return { t: 'kept', ok: true, overview: everyone.all().map(summary) };
      }
      const name = cleanName(request.name);
      if (request.op === 'board') {
        const score = SCORES.includes(request.board as Score) ? (request.board as Score) : 'level';
        return { t: 'kept', ok: true, board: { ...board(score, request.from ?? 0, name), kept: !!name && !!findCharacter.get(name.toLowerCase()), off: account.admin === 1 || account.test === 1 } };
      }
      // A player deletes a character of their own (a playtester, 2026-12-30: "i cant delete characters i
      // created"). Its last saved game goes into the history first, so it can be brought back by hand; its
      // name is free again. One that is not there is as gone as one that was deleted.
      if (request.op === 'drop') {
        const row = name ? findCharacter.get(name.toLowerCase()) : null;
        if (!row) return { t: 'kept', ok: true };
        if (row.account !== id) return no('taken');
        archive(name.toLowerCase(), row, 'deleted');
        dropCharacter.run(name.toLowerCase());
        boardsStale = true;
        return { t: 'kept', ok: true };
      }
      if (!name || !isSavedState(request.state)) return no('bad');
      const look = JSON.stringify(cleanLook(request.look));
      const state = JSON.stringify(request.state);
      const scores = JSON.stringify(scoresOf(request.state));
      const row = findCharacter.get(name.toLowerCase());
      // The boards are read anew once somebody's numbers have changed.
      if (!row || row.scores !== scores) boardsStale = true;
      if (!row) {
        createCharacter.run(name.toLowerCase(), name, id, look, state, Date.now(), scores);
        return { t: 'kept', ok: true, rev: 1 };
      }
      if (row.account !== id) return no('taken');
      const [had, has] = [progress(read(row.state)), progress(request.state)];
      const behind = (request.rev ?? 0) < row.rev;
      // A save from a device that did not see the latest one: another device (or another address of the same one)
      // saved in between. Whichever game has come further is kept; the one here stays if it is ahead, and a save
      // that brings no game at all (a new name being claimed) never replaces one.
      if (behind && (!('quests' in request.state) || has < had)) return no('stale', row.rev);
      archive(name.toLowerCase(), row, behind ? 'other-device' : has < had ? 'less-progress' : 'time');
      updateCharacter.run(look, state, row.rev + 1, Date.now(), scores, name.toLowerCase());
      return { t: 'kept', ok: true, rev: row.rev + 1 };
    },
  };
}
