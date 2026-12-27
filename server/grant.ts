import { Database } from 'bun:sqlite';

/**
 * Gives an account admin rights, or takes them away: `bun run admin <user name>` and `bun run admin <user name> off`.
 * It works on the play copy's characters unless GAME_DB names another file. The account has to exist already.
 */
const [user, off] = process.argv.slice(2);
if (!user) {
  console.log('Usage: bun run admin <user name> [off]');
  process.exit(1);
}
const db = new Database(process.env.GAME_DB || `${import.meta.dir}/../data/glowmere-5200.sqlite`);
const changed = db.run('UPDATE accounts SET admin = ? WHERE id = ?', [off === 'off' ? 0 : 1, user.toLowerCase()]).changes;
console.log(changed ? `${user}: admin rights ${off === 'off' ? 'taken away' : 'given'}. They apply from the next sign-in.` : `There is no account named ${user}.`);
