/** What the browser and the game server agree on. Both sides import this file. */

/** How many players the world holds, and how many of them can form one party. */
export const MAX_PLAYERS = 16;
export const PARTY_SIZE = 4;
export const WORLD_RADIUS = 130;
/** Raised when the server starts passing on a new kind of message. A client that has not been reloaded keeps the old number. */
export const PROTOCOL = 23;
/**
 * How many seconds a gathering place stays empty once someone has taken what was there. The server keeps the time,
 * so a place is empty for everyone and a reload brings nothing back.
 */
export const NODE_BACK = 75;
export const MOVE_SPEED = 6.5;
export const SNAPSHOT_HZ = 12;
export const NAME_MAX = 16;

/** One sash colour per seat, as a hue in degrees. */
export const SEAT_HUES = [172, 38, 286, 338, 96, 210, 18, 258] as const;

export interface PlayerState {
  id: number;
  name: string;
  look: Look;
  hue: number;
  x: number;
  z: number;
  ry: number;
  moving: boolean;
  /** Height above the ground in metres: more than 0 during a jump. */
  y: number;
  /** For the others' party frames: health as a share from 0 to 1, and the level. */
  hp: number;
  level: number;
  /** The party the player belongs to; 0 while they play on their own. Parties are formed by invitation. */
  party: number;
  /** What the figure wears and carries, for the others to see: see `gearCode` in the client. */
  gear?: string;
  /**
   * Set by the server when nothing was heard from this player for a while: their page is hidden or asleep, and a
   * sleeping game cannot lead the creatures.
   */
  away?: boolean;
}

export type ClientMessage =
  /** `v` is the client's protocol version; newer kinds of message are only passed on to clients that say they know them. */
  /** `key` is a token the character keeps on its device: with it the server knows a returning player's party. `x`, `z`: where they stood last. */
  | { t: 'join'; look: Look; name: string; v?: number; key?: string; x?: number; z?: number }
  /** Asking another player into one's party, saying yes to such an invitation, and leaving one's party. */
  | { t: 'invite'; to: number }
  | { t: 'accept'; from: number }
  | { t: 'leave' }
  /** Handing one thing from the bag to another player. `back` marks a thing that comes back because their bag was full. */
  | { t: 'give'; to: number; item: string; back?: boolean }
  /**
   * A trade between two players (src/trade.ts): asked for and answered, each side's whole offer whenever it changes,
   * ready, and the seal both have to set on the same deal before anything changes hands. The server only passes
   * it on to `to`; the two games do the rest.
   */
  | { t: 'trade'; to: number; op: TradeOp; items?: string[]; coins?: number; seal?: string }
  | { t: 'move'; x: number; z: number; ry: number; moving: boolean; y: number; hp: number; level: number; gear?: string }
  /** One step of a quest done (a thing picked up, a creature driven off), told to the others so it counts for them too. */
  | { t: 'step'; ware: string; id: string }
  /** A quest taken from its giver, told to the others so they have it too. */
  | { t: 'take'; quest: string }
  /** From the game that leads the creatures: one row of numbers per creature. */
  | { t: 'foes'; list: number[][] }
  /** A hit on a creature, for the leading game to apply. */
  | { t: 'hit'; foe: number; amount: number }
  /** What the player's figure is doing, for the others to see: a pose, or a spell or arrow on its way to a creature. */
  | { t: 'act'; kind: string; foe?: number; skill?: string; amount?: number }
  /** Asking for what grows or lies at a gathering place (a herb, a vein, a dig site), by its number in the list of places. */
  | { t: 'pick'; node: number }
  | KeepRequest;

export type ServerMessage =
  | KeepReply
  | { t: 'welcome'; id: number }
  | { t: 'full' }
  /** Told to a page whose protocol is not the server's: it must be loaded anew. */
  | { t: 'old' }
  | { t: 'state'; players: PlayerState[] }
  | { t: 'invited'; from: number; name: string }
  | { t: 'given'; from: number; name: string; item: string; back: boolean }
  | { t: 'trade'; from: number; name: string; op: TradeOp; items?: string[]; coins?: number; seal?: string }
  | { t: 'step'; from: number; ware: string; id: string }
  | { t: 'take'; from: number; quest: string }
  | { t: 'foes'; from: number; list: number[][] }
  | { t: 'hit'; from: number; foe: number; amount: number }
  | { t: 'act'; from: number; kind: string; foe?: number; skill?: string; amount?: number }
  /**
   * A gathering place has been emptied, for everyone: `by` is the player who got what was there (nought when it
   * was empty already and the asker comes away with nothing), `back` the seconds until it is there again.
   */
  | { t: 'picked'; node: number; by: number; back: number }
  /** To a player who has just come in: the gathering places that are empty right now, each with the seconds until it is back. */
  | { t: 'nodes'; list: [node: number, back: number][] };

/**
 * Experience a level takes: every level costs 150 more than the one before (350, 500, 650 and so on). The glade
 * and its cave take a character to about level 8, the road and the town on from there. Until 2026-12-28 the
 * first ten levels all cost 320, which was far too quick; a character's level is counted from its experience, so
 * everyone dropped to where the new costs put them.
 */
export const xpFor = (level: number): number => 200 + 150 * level;
/** The level a sum of experience amounts to, and how far into that level it reaches (0 to 1). */
export function levelOf(xp: number): { level: number; share: number } {
  let level = 1;
  let left = xp;
  while (left >= xpFor(level)) left -= xpFor(level++);
  return { level, share: left / xpFor(level) };
}

/**
 * Accounts and their characters on the server. `register` makes an account of a user name and a PIN, `login`
 * answers with all its characters, `save` stores one character (a new name is taken by it). `rev` is the save
 * the device last knew of.
 */
export interface KeepRequest {
  t: 'keep';
  /**
   * `overview` is for accounts with admin rights: everyone's accounts and characters. `drop` deletes the
   * character `name` of the account that asks: its last saved game is put into the history first, so it can
   * still be brought back by hand. `board` asks for a stretch of one leaderboard: the one named in `board`,
   * from place `from` on, and where the character `name` stands on it.
   */
  op: 'register' | 'login' | 'save' | 'overview' | 'drop' | 'board';
  user: string;
  pin: string;
  /** The character, for `save`, `drop` and `board`. */
  name?: string;
  look?: Look;
  state?: Record<string, string>;
  rev?: number;
  /** For `board`: which leaderboard, and from which place on (nought is the first). */
  board?: Score;
  from?: number;
}

/** The words of a trade between two players, and how much one side can lay into it: so many kinds of things, and so many things in all. */
export const TRADE_OPS = ['ask', 'yes', 'no', 'offer', 'ready', 'done', 'cancel'] as const;
export type TradeOp = (typeof TRADE_OPS)[number];
export const TRADE_MOST = 8;
export const TRADE_THINGS = 64;
export const isTradeOp = (raw: unknown): raw is TradeOp => TRADE_OPS.includes(raw as TradeOp);

/** One character as the overview of all accounts shows it. */
export interface CharacterSummary {
  account: string;
  admin: boolean;
  name: string;
  level: number;
  /** The land it stood in when it was last saved. */
  zone: string;
  calling: number;
  /** Quests handed in, and quests running. */
  done: number;
  running: number;
  coins: number;
  saves: number;
  /** When it was last saved, in milliseconds since 1970. */
  saved: number;
}

export interface KeptCharacter {
  name: string;
  look: Look;
  rev: number;
  state: Record<string, string>;
}

/**
 * What the leaderboards go by, one number each for a character: its level, the levels of practice of all its
 * skills together, the quests it has handed in, its bestiary's points, its achievements' points and the strong
 * creatures it has brought down. The game works them out and keeps them with the character (the kind `scores`
 * among `SAVED_KINDS`); the server reads them when a game is saved.
 */
export const SCORES = ['level', 'skill', 'quests', 'beasts', 'feats', 'bosses'] as const;
export type Score = (typeof SCORES)[number];
export type Scores = Record<Score, number>;
/** A character's numbers out of whatever was sent: whole, not below nought, none beyond belief. */
export function cleanScores(raw: unknown): Scores {
  const given = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const clean = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? Math.min(Math.max(Math.floor(value), 0), 9_999_999) : 0);
  return Object.fromEntries(SCORES.map((score) => [score, clean(given[score])])) as Scores;
}
/** One line of a leaderboard: a character, its calling, its level and its number on that board. */
export interface BoardRow {
  name: string;
  calling: number;
  level: number;
  score: number;
}
/** How many lines of a leaderboard the server hands out at a time. */
export const BOARD_PAGE = 50;
/**
 * A stretch of one leaderboard (Antonia, 2026-12-30: "don't limit it to a certain amount of players. Show all
 * players and the entire server with a load more"): `BOARD_PAGE` lines from place `from` on, how many
 * characters stand on that board in all (`of`), and where the asked-for character stands on it (`mine`;
 * missing while it has nought of what the board counts). Every character the server keeps stands on the
 * boards, but for those of admin and test accounts. `kept` says whether the server keeps the asked-for
 * character at all, `off` that the asker's account is an admin's or a test account.
 */
export interface Board {
  score: Score;
  from: number;
  rows: BoardRow[];
  of: number;
  mine?: { rank: number; score: number };
  kept?: boolean;
  off?: boolean;
}

/**
 * `why`: `taken` the user name or the character's name belongs to someone else, `pin` wrong PIN, `unknown` no such
 * account, `wait` too many wrong PINs, `stale` a newer save exists, `bad` unusable request, `denied` not an admin.
 */
export type KeepReply =
  | { t: 'kept'; ok: true; rev?: number; characters?: KeptCharacter[]; admin?: boolean; overview?: CharacterSummary[]; board?: Board }
  | { t: 'kept'; ok: false; why: 'taken' | 'pin' | 'unknown' | 'wait' | 'stale' | 'bad' | 'denied'; rev?: number };

/** The kinds of saved text a character has: `glimmerholt.<kind>.<name>` in the browser, `<kind>` on the server. */
export const SAVED_KINDS = ['quests', 'bag', 'map', 'den', 'key', 'at', 'trades', 'home', 'bar', 'found', 'practice', 'beasts', 'feats', 'scores', ...['glade', 'cave', 'road', 'town', 'cellars', 'barrow', 'inn', 'sea', 'isle', 'grotto', 'fields', 'granary', 'stagwall', 'staginn', 'hold', 'wilds', 'drove', 'heron', 'tangle', 'spire', 'frost', 'mine', 'gloom', 'sunken'].map((zone) => `rooms.${zone}`)];
const SAVED_MOST = 300_000;

export function isPin(raw: unknown): raw is string {
  return typeof raw === 'string' && /^[0-9]{4,8}$/.test(raw);
}

/** Whether something is a character's saved state: known kinds only, texts only, and not too much of it. */
export function isSavedState(raw: unknown): raw is Record<string, string> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return false;
  let size = 0;
  for (const [kind, text] of Object.entries(raw)) {
    if (!SAVED_KINDS.includes(kind) || typeof text !== 'string') return false;
    size += text.length;
  }
  return size <= SAVED_MOST;
}

/** Whether a text is a short plain token, as quest steps are named. */
export function isToken(raw: unknown): raw is string {
  return typeof raw === 'string' && /^[a-z0-9-]{1,48}$/i.test(raw);
}

export function cleanName(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, NAME_MAX);
}

/**
 * The areas of the game. Each is a round piece of the same map of coordinates, far enough from the others that
 * they never meet: the glade outside, and insides such as the Gloom Cave that are entered through a door.
 */
/** The areas of the world lie far apart on the east-west line: one every `ZONE_SPAN` metres, each a disc. */
export const ZONE_SPAN = 1000;
export const ZONE_IDS = ['glade', 'cave', 'road', 'town', 'cellars', 'barrow', 'inn', 'sea', 'isle', 'grotto', 'fields', 'granary', 'stagwall', 'staginn', 'hold', 'wilds', 'drove', 'heron', 'tangle', 'spire', 'frost', 'mine', 'gloom', 'sunken'] as const;
export type ZoneId = (typeof ZONE_IDS)[number];
const zoneIndex = (x: number): number => Math.min(Math.max(Math.round(x / ZONE_SPAN), 0), ZONE_IDS.length - 1);
/** The area a spot lies in. */
export const zoneAt = (x: number): ZoneId => ZONE_IDS[zoneIndex(x)];
/** Where an area's middle lies, and how far it reaches. */
export const zoneDisc = (zone: ZoneId): { x: number; z: number; r: number } => ({ x: ZONE_IDS.indexOf(zone) * ZONE_SPAN, z: 0, r: zone === 'glade' ? WORLD_RADIUS : zone === 'town' ? 132 : 160 });

/** Keeps a position inside its area. */
export function clampToWorld(x: number, z: number): [number, number] {
  const zone = zoneDisc(zoneAt(x));
  const d = Math.hypot(x - zone.x, z - zone.z);
  if (d <= zone.r) return [x, z];
  return [zone.x + ((x - zone.x) / d) * zone.r, zone.z + ((z - zone.z) / d) * zone.r];
}

/** What a figure wears, as one short line: the item worn in each gear slot, joined by `|` (`gearLine` in the client). Only these characters may appear in it. */
export const isGear = (value: unknown): value is string => typeof value === 'string' && value.length <= 320 && /^[#a-z0-9|-]*$/.test(value);

export const choices = {
  // What the character is: it decides the skills. Characters made before there was a choice are mages.
  // The druid came fifth (2026-12-30): new callings go at the end, so every character keeps its own.
  calling: ['Mage','Warrior','Priest','Rogue','Druid'],
  body: ['Female','Male'],
  outfit:['Robe','Bikini'],
  gaze: ['Amber','Ice','Pearl'],
  mark:['None','Thorn','Wing','Flame','Rain','Ivy'],
  dye:['#bc1237','#83af27','#288050','#184540','#583887','#a02778','#f2f0ea'],
  // Indices 10 through 15 are men's cuts. The braids after them fit both builds.
  style: ['Riverfall','High knot','Windswept','Bob','Twins','Ponytail','Mane','War braids','Topknot','Knot and braids','Swept crest','Crop','Bristle','Spikes','Short fringe','High brow',
    'Side braid','Crown braid','High braid','Twin coils',
    // No hair at all (a playtester, 2026-12-30: "there is no bald hairstyle"). It comes last, so every look keeps its style.
    'Bald'],
  beard: ['None','Short','Full','Long','Braided','Horseshoe','Goatee','Boxed','Handlebar','Forked','Sideburns','Twin braids','High king','Anvil','Flame','Oath knot','Three braids'],
  // Glowmere's own elves: birch-pale to bark-brown, then very soft fantasy tones (moss, lilac, rose, mist).
  // The last two are the deep browns of humans (2026-12-29); they come last so the older tones keep their numbers.
  skin: ['#f3e6d4','#f0c4a0','#cc8b6a','#b99a6a','#975c46','#57353c','#b7c4ae','#d8cbe4','#f0d3da','#cdd8e4','#6b4530','#4a2f22'],
  // From the tenth on: the hair colours people have (black, dark brown, brown, dark blond, grey, white), for humans.
  hair: ['#e9e3fa','#202038','#075c71','#903838','#e2ad58','#684796','#374cb0','#159c66','#ac5831','#231f1d','#4a3324','#7a5636','#b08d5c','#9a9590','#e6e2da'],
  tunic: ['#126963','#566227','#344691','#793d87','#95354a','#84572b','#29303c','#ece1c3'],
  // Which folk the figure is of. Elves have the long ears; humans have the same body with small round ones. So
  // far robbers and some tavern folk are human. It comes last, so every
  // look that was kept before it existed is an elf.
  folk: ['Elf','Human','Dwarf'],
  brow: ['Natural','Heavy','Arched','Stern','Fine'],
  // Which of its people's eight faces the figure has: its age, what it wears on lips and lids, what life has left
  // on it (`FACES` in src/portrait.ts, by people and body). It comes last, so every look kept before has the first.
  face: ['1','2','3','4','5','6','7','8'],
} as const;
export type Look = Record<keyof typeof choices,number>;
export function cleanLook(raw: unknown): Look {
  const look = {calling:0,body:0,outfit:0,mark:0,dye:0,gaze:0,style:0,beard:0,skin:0,hair:0,tunic:0,folk:0,face:0,brow:0};
  for(const key of Object.keys(look) as (keyof Look)[]) {
    const n = (raw as Partial<Look> | null)?.[key];
    if(typeof n==='number' && Number.isInteger(n) && n>=0 && n<choices[key].length) look[key]=n;
  }
  return look;
}
