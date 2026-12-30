import { Database } from 'bun:sqlite';

/**
 * Gives an account admin rights, or takes them away: `bun run admin <user name>` and `bun run admin <user name> off`.
 * With `--test` first it marks an account as a test account instead (`bun run tester <user name>`, `... off`):
 * its characters stand on no leaderboard, as an admin's do not. It works on the play copy's characters unless
 * GAME_DB names another file. The account has to exist already.
 */
const given = process.argv.slice(2);
const test = given[0] === '--test';
const [user, off] = test ? given.slice(1) : given;
if (!user) {
  console.log(`Usage: bun run ${test ? 'tester' : 'admin'} <user name> [off]`);
  process.exit(1);
}
const db = new Database(process.env.GAME_DB || `${import.meta.dir}/../data/glowmere-5200.sqlite`);
// A file the game server has not opened since test accounts came does not have their column yet.
if (test && !db.query<{ name: string }, []>('PRAGMA table_info(accounts)').all().some((column) => column.name === 'test')) db.run('ALTER TABLE accounts ADD COLUMN test INTEGER NOT NULL DEFAULT 0');
const changed = db.run(`UPDATE accounts SET ${test ? 'test' : 'admin'} = ? WHERE id = ?`, [off === 'off' ? 0 : 1, user.toLowerCase()]).changes;
const what = test ? `${off === 'off' ? 'no longer a test account' : 'a test account now'}. The leaderboards follow within a few seconds.` : `admin rights ${off === 'off' ? 'taken away' : 'given'}. They apply from the next sign-in.`;
console.log(changed ? `${user}: ${what}` : `There is no account named ${user}.`);
