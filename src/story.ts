import type { ZoneId } from '../shared/protocol.ts';
import { BARROW, CELLARS, INN, inLand, landChart } from './lands.ts';
import type { Quest } from './quests.ts';

/**
 * The second act: the people of the Willow Road and of Amberford, the things their quests ask for, and the quests
 * themselves. One long chain leads from the glade's keeper to the magistrate, down into the cellars under the inn
 * and at last into the barrow; around it stand the small troubles of the road and the town, and the trades.
 */

export interface Folk {
  id: string;
  name: string;
  /** Their trade, shown under the name. */
  role?: string;
  zone: ZoneId;
  x: number;
  z: number;
  greeting: string;
  barks: string[];
  wares?: string[];
  /** The trade they teach (see trades.ts). */
  teaches?: string;
}

const on = (zone: ZoneId, dx: number, dz: number): { zone: ZoneId; x: number; z: number } => ({ zone, x: inLand(zone, dx, dz)[0], z: dz });
const inCellar = (room: string, dx = 0, dz = 0): { zone: ZoneId; x: number; z: number } => ({ zone: 'cellars', x: CELLARS.inRoom(room, dx, dz)[0], z: CELLARS.inRoom(room, dx, dz)[1] });
const inInn = (room: string, dx = 0, dz = 0): { zone: ZoneId; x: number; z: number } => ({ zone: 'inn', x: INN.inRoom(room, dx, dz)[0], z: INN.inRoom(room, dx, dz)[1] });
const inBarrow = (room: string, dx = 0, dz = 0): { zone: ZoneId; x: number; z: number } => ({ zone: 'barrow', x: BARROW.inRoom(room, dx, dz)[0], z: BARROW.inRoom(room, dx, dz)[1] });

export const FOLK: Folk[] = [
  // The Willow Road.
  { id: 'bram', name: 'Bram Hollowheel', role: 'Wagoner', ...on('road', -23, -70), greeting: 'Mind the wheel, it bites. Everything I own was on this cart an hour ago.', barks: ['Robbers. On this road. In my day we only had wolves.', 'If you see a grey mare, she is mine.'] },
  { id: 'sela', name: 'Sela Hollowheel', role: 'Farmer', ...on('road', 40, 97), greeting: 'You have honest boots. Good. This farm eats honest boots for breakfast.', barks: ['The turnips will not pull themselves.', 'Bram is late again, I take it?'] },
  { id: 'joss', name: 'Old Joss', role: 'Angler', ...on('road', 51, 37), greeting: 'Hush. They can hear you. The fish, I mean. And the other things.', barks: ['Bit of a nibble. Could be a boot.', 'The creek was clear when I was a boy.'] },
  { id: 'ysolde', name: 'Sister Ysolde', role: 'Shrine Keeper', ...on('road', 88, -9), greeting: 'Light keep you, traveller. The shrine is small, but it has seen every pair of feet that ever walked this road.', barks: ['Walk gently.', 'A candle is a small thing until it is the only one.'] },
  { id: 'garrick', name: 'Garrick Fenn', role: 'Hunter', ...on('road', -50, 95), greeting: 'Downwind of me, if you please. You smell of lamp oil, and the stags know it.', barks: ['Quiet feet, full pot.', 'The wolves are bolder this year.'] },
  { id: 'hask', name: 'Gatewarden Hask', role: 'Town Watch', ...on('road', 5, 131), greeting: 'Amberford lies through this gate. State your business, and wipe your feet in spirit.', barks: ['Move along.', 'No carts after dusk. Well. No carts at all, lately.'] },
  { id: 'wren', name: 'Wren Underbough', role: 'Scout', ...on('road', 108, 25), greeting: 'Keep your voice down near the mound. It listens better than my old captain ever did.', barks: ['The roots moved again last night.', 'Do not touch the pale ones.'] },
  // Amberford.
  { id: 'pike', name: 'Watchman Pike', role: 'Town Watch', ...on('town', 5, -126), greeting: 'Welcome to Amberford. Mind the cobbles, they are older than the magistrate and twice as hard.', barks: ['All quiet. Mostly.', 'Eyes up, purse down.'] },
  { id: 'roderic', name: 'Captain Roderic Stane', role: 'Captain of the Watch', ...on('town', 6, -62), greeting: 'I have twelve watchmen, one road and a town that thinks trouble is something that happens elsewhere.', barks: ['Report.', 'A quiet shift is a suspicious shift.'] },
  { id: 'alda', name: 'Magistrate Alda Vey', role: 'Magistrate', ...on('town', -15, -15), greeting: 'Amberford keeps its doors open and its ledgers closed. What do you bring me?', barks: ['The council meets at dusk. The council always meets at dusk.', 'Put it in writing.'] },
  { id: 'hulda', name: 'Hulda Kettleby', role: 'Innkeeper', ...inInn('kitchen', -3.5, 1), greeting: 'Welcome to the Gilded Kettle! Best stew on the river. Do not ask about the cellar.', barks: ['Mind the third stair.', 'Supper at the bell!'], wares: ['honey-loaf', 'roast-meat', 'fish-stew', 'glade-tonic'] },
  { id: 'dorn', name: 'Dorn Ashhammer', role: 'Blacksmith', ...on('town', -40, 9), greeting: 'If it is iron and it is broken, I can mend it. If it is iron and it is not broken, give me a minute.', barks: ['Hot! Hot. Still hot.', 'Good steel sings.'], teaches: 'smithing' },
  { id: 'mirela', name: 'Mirela Plate', role: 'Armourer', ...on('town', -67, -8), greeting: 'Stand straight. No, straighter. I can tell your size from here, and I can tell you are under-dressed.', barks: ['A dented helm is a helm that worked.', 'Leather breathes. Iron forgives.'], wares: ['leather-jerkin', 'iron-cuirass', 'acolyte-robe', 'iron-helm', 'hooded-cloak', 'iron-greaves', 'leather-boots', 'iron-gauntlets', 'leather-gloves', 'leather-belt', 'round-shield'] },
  { id: 'kest', name: 'Kest Farrow', role: 'Weaponsmith', ...on('town', -93, 8), greeting: 'Axes on the left, blades on the right, regrets at the back. What suits your hand?', barks: ['Try the balance.', 'That one has a story. Mostly a short one.'], wares: ['iron-axe', 'iron-sword', 'iron-mace', 'iron-dagger', 'oak-staff', 'reed-bow'] },
  { id: 'pim', name: 'Pim Butterloaf', role: 'Baker and Cook', ...on('town', 41, 9), greeting: 'You are just in time, they are still warm! Everything is still warm. I never stop.', barks: ['Flour! I need flour!', 'Do not poke the dough.'], wares: ['honey-loaf', 'farm-pie'], teaches: 'cooking' },
  { id: 'zerah', name: 'Zerah Vialwright', role: 'Alchemist', ...on('town', 67, -8), greeting: 'Do not breathe in near the green jar. Or the blue one. Perhaps stand over there.', barks: ['It is supposed to smoke.', 'Fascinating. Unfortunate, but fascinating.'], wares: ['empty-vial', 'glade-tonic', 'healing-draught'], teaches: 'alchemy' },
  { id: 'lin', name: 'Lin Greenfinger', role: 'Herbalist', ...on('town', 93, 8), greeting: 'Every weed is a herb somebody has not met yet. Come, I will introduce you.', barks: ['Pick above the second leaf.', 'Smell that? Rain by morning.'], teaches: 'herbalism' },
  { id: 'bodo', name: 'Bodo Hideman', role: 'Tanner', ...on('town', -41, 67), greeting: 'You get used to the smell. I am told. I have not, yet.', barks: ['Stretch it, scrape it, wait.', 'Good leather outlives its owner.'], teaches: 'leatherworking' },
  { id: 'tessa', name: 'Tessa Quickknife', role: 'Skinner', ...on('town', -52, 63), greeting: 'A clean cut wastes nothing. A clumsy one wastes the whole beast and my afternoon.', barks: ['Sharp knife, light hand.', 'Mind the grain.'], teaches: 'skinning' },
  { id: 'grum', name: 'Grum Deepdelve', role: 'Miner', ...on('town', -87, 67), greeting: 'The hills round here are full of copper, and the hills beyond are full of iron. You only have to ask them firmly.', barks: ['Listen to the rock before you hit it.', 'Never trust a quiet tunnel.'], teaches: 'mining' },
  { id: 'odalys', name: 'Odalys Penny', role: 'General Goods', ...on('town', 41, 67), greeting: 'If I do not have it, you do not need it. If you need it anyway, come back Thursday.', barks: ['No haggling before noon.', 'That is the last one. Probably.'], wares: ['mining-pick', 'skinning-knife', 'fishing-rod', 'empty-vial', 'forest-bread', 'dew-tonic', 'cord-sash', 'glow-lantern'] },
  { id: 'elowen', name: 'Master Elowen', role: 'Keeper of Callings', ...on('town', 87, 67), greeting: 'Warrior, priest, mage or rogue: a calling is not a coat you put on. But it does help to know which one fits.', barks: ['Know your own strength.', 'Stand with your friends, not behind them.'] },
  { id: 'marek', name: 'Marek Longline', role: 'Fisher', ...on('town', 15, 90), greeting: 'The river gives, the river takes, and mostly the river keeps you waiting.', barks: ['Wait for the second tug.', 'Pike this long, I swear.'], teaches: 'fishing' },
  { id: 'nan', name: 'Nan Applecheek', role: 'Fruit Seller', ...on('town', -12, 15), greeting: 'Apples! Sweet as a Sunday, round as the magistrate! Oh, do not tell her I said that.', barks: ['Three for two!', 'They bruise if you look at them wrong.'], wares: ['honey-loaf', 'forest-bread'] },
  { id: 'tobin', name: 'Tobin', role: 'Errand Boy', ...on('town', 6, 6), greeting: 'I know everybody and everybody owes me a favour. What do you need?', barks: ['I did not do it.', 'Whiskers? Whiskers!'] },
  { id: 'ilse', name: 'Ilse Wickham', role: 'Lamplighter', ...on('town', -5, 32), greeting: 'A hundred and twelve lamps, one ladder and two knees. Guess which gives out first.', barks: ['Evening.', 'Mind the ladder.'] },
  { id: 'aldous', name: 'Brother Aldous', role: 'Shrine Brother', ...on('town', -13, -49), greeting: 'Peace, friend. If you have come to confess, I should warn you that I gossip.', barks: ['Blessings.', 'The shrine on the road is older than this one. Do not tell the magistrate.'] },
  // Down below.
  { id: 'mott', name: 'Cellarhand Mott', role: 'Cellarhand', ...inCellar('stairs', -4, -3), greeting: 'I only came down for a cask of the red. That was Tuesday. I am not going past that door alone.', barks: ['Did you hear that?', 'The big ones carry keys. Do not ask me why.'] },
  { id: 'scout', name: 'Wren Underbough', role: 'Scout', ...inBarrow('threshold', 4, -3), greeting: 'So you came down after all. Good. Step where I step, and if the roots twitch, do not.', barks: ['Something old is awake in here.', 'Stay close.'] },
];

// Nobody stands inside a house: whoever was placed within a building's terrace steps out to its edge.
for (const one of FOLK) {
  for (const place of landChart(one.zone)?.places ?? []) {
    const gap = Math.hypot(one.x - place.x, one.z - place.z);
    const room = place.r * 1.85 + 1.2;
    if (gap >= room || gap === 0) continue;
    one.x = place.x + ((one.x - place.x) / gap) * room;
    one.z = place.z + ((one.z - place.z) / gap) * room;
  }
}

/** What a thing a quest asks for looks like. */
export type Shape = 'crate' | 'sack' | 'candle' | 'trap' | 'notice' | 'cask' | 'root' | 'rune' | 'apple' | 'cat' | 'steel';

/** The things quests ask the player to pick up or use: each kind with its shape and every place one lies. */
export const THINGS: { ware: string; shape: Shape; work: string; spots: [number, number][] }[] = [
  { ware: 'stolen-crate', shape: 'crate', work: 'Gathering', spots: [[-90, -31], [-99, -45], [-104, -33], [-86, -48], [-94, -52], [-108, -42]].map(([x, z]) => inLand('road', x, z)) },
  { ware: 'seed-sack', shape: 'sack', work: 'Gathering', spots: [[-6, -110], [-14, -62], [8, -20], [-4, 8], [2, 52], [9, 104], [-12, -84]].map(([x, z]) => inLand('road', x, z)) },
  { ware: 'fish-trap', shape: 'trap', work: 'Gathering', spots: [[49, 46], [73, 37], [80, 52], [70, 70], [56, 68], [44, 56]].map(([x, z]) => inLand('road', x, z)) },
  { ware: 'way-candle', shape: 'candle', work: 'Lighting the candle', spots: [[30, -34], [60, -22], [-4, -4], [22, 64], [100, 4]].map(([x, z]) => inLand('road', x, z)) },
  { ware: 'snare', shape: 'trap', work: 'Gathering', spots: [[-64, 78], [-78, 96], [-38, 112], [-30, 86], [-66, 112], [-84, 74]].map(([x, z]) => inLand('road', x, z)) },
  { ware: 'flour-sack', shape: 'sack', work: 'Gathering', spots: [[50, 93], [58, 106], [36, 108], [44, 114], [60, 98], [34, 92]].map(([x, z]) => inLand('road', x, z)) },
  { ware: 'stolen-steel', shape: 'steel', work: 'Gathering', spots: [[-97, -30], [-84, -42], [-102, -48], [-91, -56], [-110, -36]].map(([x, z]) => inLand('road', x, z)) },
  { ware: 'pale-root', shape: 'root', work: 'Gathering', spots: [[104, 44], [116, 46], [124, 16], [110, 10], [98, 34], [128, 44], [118, 58]].map(([x, z]) => inLand('road', x, z)) },
  { ware: 'moon-bulb', shape: 'root', work: 'Digging up', spots: [[-48, -22], [-60, 6], [-30, -14], [-54, 18], [-26, 10], [-44, 30], [-66, -12]].map(([x, z]) => inLand('road', x, z)) },
  { ware: 'notice', shape: 'notice', work: 'Posting the notice', spots: [[-50, 4], [50, 4], [-80, 54], [80, 54], [4, 50], [-4, -90]].map(([x, z]) => inLand('town', x, z)) },
  { ware: 'apple', shape: 'apple', work: 'Gathering', spots: [[-8, 6], [9, -8], [3, 12], [-11, -5], [12, 3], [-3, -12], [6, 18], [-16, 10]].map(([x, z]) => inLand('town', x, z)) },
  { ware: 'town-lamp', shape: 'candle', work: 'Lighting the lamp', spots: [[-30, 4], [30, 4], [-46, 40], [46, 40], [4, 80], [-70, 4], [70, 4]].map(([x, z]) => inLand('town', x, z)) },
  { ware: 'whiskers', shape: 'cat', work: 'Catching the cat', spots: [inLand('town', 28, 108)] },
  { ware: 'cask', shape: 'cask', work: 'Gathering', spots: [CELLARS.inRoom('west-store', 3, -2), CELLARS.inRoom('east-store', -3, 2), CELLARS.inRoom('wine-vault', 5, 3), CELLARS.inRoom('wine-vault', -5, -4), CELLARS.inRoom('cold-store', 4, -4), CELLARS.inRoom('brewery', -3, 3), CELLARS.inRoom('west-run', 2, 2)] },
  { ware: 'seal-stone', shape: 'rune', work: 'Taking a rubbing', spots: [BARROW.inRoom('west-crypt', -3, 2), BARROW.inRoom('east-crypt', 3, 2), BARROW.inRoom('sunken-shrine', 0, -5), BARROW.inRoom('ember-pit', 0, -5), BARROW.inRoom('great-roots', -7, 4), BARROW.inRoom('great-roots', 7, -4)] },
];

/** Treasure chests beyond the glade. */
export const CHESTS_BEYOND: { id: string; x: number; z: number; coins: number; item: string }[] = [
  { id: 'chest-robbers', x: inLand('road', -104, -50)[0], z: -50, coins: 30, item: 'leather-gloves' },
  { id: 'chest-creek', x: inLand('road', 92, 66)[0], z: 66, coins: 22, item: 'healing-draught' },
  { id: 'chest-cellar-brewery', x: CELLARS.inRoom('brewery', 4, -4)[0], z: CELLARS.inRoom('brewery', 4, -4)[1], coins: 45, item: 'leather-belt' },
  { id: 'chest-cellar-bones', x: CELLARS.inRoom('bone-store', -4, -4)[0], z: CELLARS.inRoom('bone-store', -4, -4)[1], coins: 45, item: 'iron-helm' },
  { id: 'chest-barrow-west', x: BARROW.inRoom('west-ward', -3, 0)[0], z: BARROW.inRoom('west-ward', -3, 0)[1], coins: 70, item: 'silver-ring' },
  { id: 'chest-barrow-east', x: BARROW.inRoom('east-ward', 3, 0)[0], z: BARROW.inRoom('east-ward', 3, 0)[1], coins: 70, item: 'amber-amulet' },
];

const kill = (ware: string, count: number, label: string): Quest['goal'] => ({ ware, count, label });

export const STORY: Quest[] = [
  // The long chain, part one: the letter.
  {
    id: 'letter', title: 'A Letter for Amberford', giver: 'maren', turnIn: 'alda', after: 'feast', xp: 260, coins: 12,
    offer: "The ring sings again, but thinly, like a voice through a wall. Something beyond the glade is drinking the glow before it reaches us.\n\nI have written to Magistrate Alda Vey in Amberford. She keeps the old ledgers, and the old ledgers remember things the stones have forgotten.\n\nTake the south way out of the glade and follow the Willow Road. It is a long walk and not a safe one. Help whoever asks on the way, but do not lose the letter.",
    waiting: 'Amberford lies at the end of the Willow Road, south of the glade. The magistrate sits in the Town Hall.',
    check: 'A letter? From the Dawnglade? Give it here.',
    thanks: "Maren Dawnreed. I have not seen that hand in twenty years, and it has not got any neater.\n\nShe writes that the glow is being drawn away. Hm. I would call it nonsense, except that our own lamps have burned low since midsummer and nobody on the council can say why.\n\nYou have walked a long way. Rest, and then I will have work for you.",
  },
  // The Willow Road.
  {
    id: 'cart', title: 'Raided on the Road', giver: 'bram', turnIn: 'bram', xp: 200, coins: 10, goal: kill('robber', 6, 'robbers driven off'),
    offer: "They came out of the willows, a dozen of them, hoods and clubs. Took everything and laughed about the wheel.\n\nTheir camp is west of here, beyond the trees. I can see their fire from the cart, the cheek of it.\n\nDrive off six of them for me. I am a wagoner, not a fighter, and my knees agree.",
    waiting: "The robbers' camp lies west of the cart, beyond the willows.",
    check: 'Have you taught those robbers some manners?',
    thanks: 'Six of them! Ha! I heard the shouting from here. That will keep them off the road for a night or two, and a night or two is all a wagoner asks.',
  },
  {
    id: 'cargo', title: 'What Fell off the Cart', giver: 'bram', turnIn: 'bram', after: 'cart', xp: 200, coins: 14, goal: { ware: 'stolen-crate', count: 5, label: 'stolen crates' }, rewards: ['leather-belt', 'leather-gloves'],
    offer: "Now that they are busy nursing their heads: my crates are still in their camp. Five of them, marked with a wheel.\n\nThey are bound for the inn at Amberford, and Hulda Kettleby does not take excuses in place of onions.",
    waiting: 'The crates lie about the robbers\' camp, west of the cart.',
    check: 'Did you find my crates?',
    thanks: 'All five, and hardly a dent. You are worth three mules and a boy. Take your pick of these, they were meant for the market.',
  },
  {
    id: 'crows', title: 'Crows on the Cargo', giver: 'bram', turnIn: 'bram', xp: 150, coins: 6, goal: kill('crow', 4, 'crows chased off'),
    offer: 'And as if robbers were not enough, the crows have found what is left. Big ones, mean eyes. They roost just north-west of here and come down the moment I turn my back.\n\nChase off four and the rest will think again.',
    waiting: 'The crows roost north-west of the cart.',
    check: 'Are those crows gone?',
    thanks: 'Quiet at last. I could almost enjoy sitting by a broken cart in the dusk.',
  },
  {
    id: 'boars', title: 'Tusks in the Turnips', giver: 'sela', turnIn: 'sela', xp: 210, coins: 10, goal: kill('boar', 5, 'boars driven off'),
    offer: "Boars. Every night they come up from the wallow in the west and plough my turnips better than my own ox does.\n\nDrive five of them off. Mind the tusks. They do not look fast, and then they are.",
    waiting: 'The boars wallow west of the road, across from the farm.',
    check: 'Are the boars out of my turnips?',
    thanks: 'Five fewer snouts in my field. Bless you. There is stew in it for you whenever you pass.',
  },
  {
    id: 'seeds', title: 'A Trail of Seed', giver: 'sela', turnIn: 'sela', xp: 180, coins: 8, goal: { ware: 'seed-sack', count: 6, label: 'seed sacks' },
    offer: "Bram was bringing my seed for the spring sowing. If I know that cart, it has been dropping sacks all the way from the glade.\n\nWalk the road and bring back six. Without them there is no harvest, and without a harvest there is no pie.",
    waiting: 'The seed sacks lie along the Willow Road, all the way up to the glade.',
    check: 'Did you find my seed?',
    thanks: 'Six sacks. Dusty, but dry. You have just saved next year, did you know that?',
  },
  {
    id: 'pie', title: 'A Pie for Hulda', giver: 'sela', turnIn: 'hulda', after: 'seeds', xp: 160, coins: 8, gift: 'farm-pie',
    offer: 'If you are walking on to Amberford anyway: take this pie to Hulda Kettleby at the Gilded Kettle. She has been asking since harvest, and I have been promising since harvest.\n\nThere is a second one for you. Do not mix them up, hers has the lattice.',
    waiting: 'Hulda Kettleby keeps the Gilded Kettle, the inn on the square in Amberford.',
    check: 'Is that a Hollowheel pie I smell?',
    thanks: 'Sela Hollowheel finally remembered! Oh, it is still warm. Bless that woman and bless your feet.',
  },
  {
    id: 'mud', title: 'Mud in the Nets', giver: 'joss', turnIn: 'joss', xp: 190, coins: 8, goal: kill('mudling', 4, 'mudlings driven off'),
    offer: "See those lumps on the far bank? Not rocks. Rocks do not blink.\n\nMudlings. They came down the creek after the rains and they chew my nets to string. Drive off four and the fish might come back.",
    waiting: 'The mudlings sit on the east bank of the creek.',
    check: 'Are the mudlings gone?',
    thanks: 'Ah, listen. Hear that? Nothing. That is the sound of fish thinking about coming back.',
  },
  {
    id: 'traps', title: 'Empty Traps', giver: 'joss', turnIn: 'joss', after: 'mud', xp: 180, coins: 8, goal: { ware: 'fish-trap', count: 5, label: 'fish traps' }, gift: 'fish-stew',
    offer: 'My traps are still out there, all round the water, and my legs are not what they were. Bring in five, will you? Whatever is in them, we share.',
    waiting: 'The fish traps lie around the creek ponds.',
    check: 'Have you brought my traps in?',
    thanks: 'Two trout and a boot. I will take the boot. The stew is for you.',
  },
  {
    id: 'candles', title: 'Lights along the Way', giver: 'ysolde', turnIn: 'ysolde', xp: 180, coins: 6, goal: { ware: 'way-candle', count: 5, label: 'wayside candles lit' },
    offer: 'There are five wayside candles between the glade and the town. They are meant to burn every night, so that nobody walks the whole road in the dark.\n\nI have not managed the walk since the wolves came. Would you light them for me?',
    waiting: 'The wayside candles stand along the road and the paths that branch from it.',
    check: 'Do the candles burn?',
    thanks: 'I can see the nearest one from here. Thank you. The road is a little shorter tonight.',
  },
  {
    id: 'howling', title: 'The Howling', giver: 'ysolde', turnIn: 'ysolde', after: 'candles', xp: 230, coins: 10, goal: kill('wolf', 6, 'wolves driven off'), rewards: ['hooded-cloak', 'amber-amulet'],
    offer: 'The wolves have their run north of the shrine. They used to keep to the hills. Now they come down to the road, thin and bold, as if something had driven them out of their own country.\n\nDrive off six. I take no joy in it, but pilgrims walk here.',
    waiting: 'The wolves run north and east of the shrine.',
    check: 'Is the howling quieter?',
    thanks: 'Quieter. Not gone, but quieter. Take one of these with my blessing. They were left at the shrine by travellers luckier than most.',
  },
  {
    id: 'venison', title: 'Meat for the Camp', giver: 'garrick', turnIn: 'garrick', xp: 180, coins: 8, goal: kill('stag', 3, 'stags brought down'),
    offer: 'Stags graze up in the north meadow, near where the road leaves the glade. Fine beasts. I have a camp to feed and a bad shoulder.\n\nBring down three. They will not come at you unless you strike first, so strike well.',
    waiting: 'The stags graze in the meadow at the north end of the road.',
    check: 'Any luck with the stags?',
    thanks: 'Three. Clean work. If you ever learn to skin, come and find me again. There is good coin in hides.',
  },
  {
    id: 'snares', title: 'Snares in the Grass', giver: 'garrick', turnIn: 'garrick', xp: 170, coins: 8, goal: { ware: 'snare', count: 5, label: 'snares' },
    offer: 'Somebody has been laying snares round my camp. Not mine. Mine are tidy. These are a robber\'s work and they will take a child\'s foot off.\n\nFind five and bring them in.',
    waiting: 'The snares are hidden in the grass around the hunter\'s camp.',
    check: 'Did you find the snares?',
    thanks: 'Nasty things. I will melt them down. Thank you, the woods are safer for it.',
  },
  {
    id: 'hares', title: 'Hare Stew', giver: 'garrick', turnIn: 'garrick', after: 'venison', xp: 140, coins: 6, goal: kill('hare', 4, 'hares caught'),
    offer: 'Stag is for selling. Hare is for supper. There is a field of them in the middle of the road\'s west side, fat and slow this time of year. Four will do.',
    waiting: 'The hares live in the field west of the road, halfway down.',
    check: 'Supper?',
    thanks: 'That is a pot of stew, that is. Sit down a moment. No? Well, the road calls, I know.',
  },
  {
    id: 'watchword', title: 'Word for the Watch', giver: 'hask', turnIn: 'roderic', xp: 150, coins: 6,
    offer: 'You have come down the whole road? Then you have seen more of it than the Watch has this month.\n\nGo and tell Captain Stane what is out there. He stands on the north street, inside the gate. He will want to hear it from someone with mud on their boots.',
    waiting: 'Captain Roderic Stane stands on the north street of Amberford, just inside the gate.',
    check: 'You came down the Willow Road? Report.',
    thanks: 'Robbers, wolves, boars and worse. And my watchmen tell me the road is "a bit lively". Thank you for an honest report. It is rarer than you think.',
  },
  // Amberford: the Watch and the square.
  {
    id: 'notices', title: 'Notices for the Watch', giver: 'roderic', turnIn: 'roderic', after: 'watchword', xp: 180, coins: 10, goal: { ware: 'notice', count: 5, label: 'notices posted' },
    offer: 'The town should know the road is not safe. Post these notices where people will read them: by the smithy, by the bakery, down by the store and the tannery, and on the square.\n\nYou will learn your way about while you are at it.',
    waiting: 'Notice boards stand by the trades of Amberford and on the south square.',
    check: 'Are the notices up?',
    thanks: 'Good. Half the town will ignore them and the other half will blame me, but they are warned.',
  },
  {
    id: 'clear-road', title: 'Clear the Road', giver: 'roderic', turnIn: 'roderic', after: 'notices', xp: 280, coins: 16, goal: kill('robber', 8, 'robbers driven off'), rewards: ['iron-helm', 'iron-gauntlets', 'leather-boots'],
    offer: 'I cannot spare a patrol, but I can pay one good pair of hands. Go back up the road and break that robbers\' camp properly. Eight of them, and I want them to remember it.',
    waiting: "The robbers' camp lies west of the Willow Road, near its north end.",
    check: 'Is the camp broken?',
    thanks: 'That is Watch work, done better than the Watch. Take your pick from the armoury.',
  },
  {
    id: 'gate-crows', title: 'Crows over the Gate', giver: 'pike', turnIn: 'pike', xp: 150, coins: 6, goal: kill('crow', 5, 'crows chased off'),
    offer: 'The crows from the road have started sitting on my gate. On my gate! Staring. Go and thin out their roost, would you? It is up the road, on the west side.',
    waiting: 'The crows roost on the west side of the Willow Road, near its north end.',
    check: 'Are the crows fewer?',
    thanks: 'Much obliged. A watchman should not be out-stared by a bird.',
  },
  {
    id: 'apples', title: 'Apples Astray', giver: 'nan', turnIn: 'nan', xp: 120, coins: 5, goal: { ware: 'apple', count: 6, label: 'apples' }, gift: 'honey-loaf',
    offer: 'That errand boy ran into my stall and now half my apples are all over the square! Six of the good ones, rolled who knows where. Be a dear?',
    waiting: 'The apples have rolled all over the town square.',
    check: 'My apples?',
    thanks: 'Not a bruise! Well. Two bruises. Have a loaf, you have earned it.',
  },
  {
    id: 'whiskers', title: 'Whiskers', giver: 'tobin', turnIn: 'tobin', xp: 130, coins: 5, goal: { ware: 'whiskers', count: 1, label: 'cat caught' },
    offer: 'It was not my fault about the apples. I was chasing Whiskers. She is the inn\'s cat and she has run off towards the docks again, and Hulda will have my ears.\n\nShe likes you. She likes everybody but me.',
    waiting: 'Whiskers was last seen down at the docks, by the river.',
    check: 'Did you find her?',
    thanks: 'Whiskers! You rotten, wonderful cat. I owe you one. I owe everybody one, but I really owe you one.',
  },
  {
    id: 'lamps', title: 'The Lamps of Amberford', giver: 'ilse', turnIn: 'ilse', xp: 170, coins: 8, goal: { ware: 'town-lamp', count: 6, label: 'street lamps lit' },
    offer: 'The lamps burn lower every week and I cannot be everywhere. Six of them have gone out altogether, along the market street and down the lanes.\n\nHere is a taper. Mind your sleeves.',
    waiting: 'The dark lamps stand along the market street and the lanes south of it.',
    check: 'Are they lit?',
    thanks: 'Look at that. A proper evening. Thank you, my knees are grateful.',
  },
  {
    id: 'blessing', title: 'Blessings Owed', giver: 'aldous', turnIn: 'ysolde', xp: 150, coins: 6,
    offer: 'Sister Ysolde keeps the shrine on the Willow Road, alone, with wolves at the door. I owe her a letter, a blessing and, if I am honest, an apology.\n\nCarry all three to her? I have written the apology down so that I cannot spoil it.',
    waiting: 'Sister Ysolde keeps the wayside shrine on the Willow Road, east of the way.',
    check: 'From Brother Aldous? What has he done now?',
    thanks: 'An apology. In writing. I shall frame it. Thank you for the walk, it cannot have been a pleasant one.',
  },
  {
    id: 'flour', title: 'The Flour Run', giver: 'pim', turnIn: 'pim', xp: 170, coins: 8, goal: { ware: 'flour-sack', count: 5, label: 'flour sacks' }, gift: 'farm-pie',
    offer: 'No flour! No flour means no bread, no bread means no Amberford. The Hollowheels mill it, out on the road, and their cart has not come.\n\nFive sacks from the farm. Run!',
    waiting: 'The flour sacks stand at Hollowheel Farm, near the south end of the Willow Road.',
    check: 'Flour?',
    thanks: 'Flour! Oh, you beautiful, dusty hero. The ovens live!',
  },
  {
    id: 'steel', title: 'Stolen Steel', giver: 'mirela', turnIn: 'mirela', xp: 200, coins: 12, goal: { ware: 'stolen-steel', count: 4, label: 'bundles of steel' }, rewards: ['leather-jerkin', 'round-shield', 'acolyte-robe'],
    offer: 'A shipment of good plate steel went missing on the road a fortnight ago. I will give you one guess who is sitting on it, using it for a stew pot.\n\nFour bundles. They will be in that robbers\' camp.',
    waiting: "The steel is in the robbers' camp, west of the Willow Road.",
    check: 'My steel?',
    thanks: 'Scratched, but sound. Choose something that fits. On the house, and it is not often I say that.',
  },
  {
    id: 'fangs', title: 'A Fang for a Hilt', giver: 'kest', turnIn: 'kest', xp: 220, coins: 10, goal: kill('wolf', 5, 'wolves driven off'), rewards: ['iron-axe', 'iron-dagger', 'iron-mace', 'oak-staff'],
    offer: 'I set wolf fang into my best hilts. It is tradition, and it sells. But the trapper who brought them has not been seen since spring.\n\nFive wolves, on the road. Bring me the proof and take a weapon for it.',
    waiting: 'The wolves run on the east side of the Willow Road.',
    check: 'Fangs?',
    thanks: 'Fine teeth. Fine work. Go on, pick one. Mind the edge.',
  },
  {
    id: 'delivery', title: 'The Missing Delivery', giver: 'odalys', turnIn: 'sela', xp: 150, coins: 8,
    offer: 'Sela Hollowheel ordered lamp oil, nails and a new kettle, paid in full, and nobody will carry it up the road any more.\n\nYou look like somebody who walks towards trouble. Take it to the farm for me.',
    waiting: 'Hollowheel Farm lies near the south end of the Willow Road.',
    check: 'Is that my order from Odalys?',
    thanks: 'A kettle! I have been boiling water in a helmet. Thank you, and thank Odalys.',
  },
  {
    id: 'riverbank', title: 'Scared Fish', giver: 'marek', turnIn: 'marek', xp: 190, coins: 8, goal: kill('mudling', 5, 'mudlings driven off'),
    offer: 'Old Joss sends word the creek is full of mudlings, and what is in the creek today is in my river tomorrow. Go and thin them out before they come downstream. Five should do it.',
    waiting: 'The mudlings sit on the bank of the creek, on the Willow Road.',
    check: 'Mudlings?',
    thanks: 'Good. The river is trouble enough without lumps that bite.',
  },
  // The long chain, part two: the cellars.
  {
    id: 'dimming', title: 'The Dimming', giver: 'alda', turnIn: 'hulda', after: 'letter', xp: 160, coins: 6,
    offer: 'I have read the ledgers. The last time the lamps burned low like this, the entry reads: "trouble under the Kettle". Nothing more. My predecessors were not writers.\n\nThe Kettle is the inn across the square. Ask Hulda Kettleby what is under it. She will say "nothing". Ask again.',
    waiting: 'Hulda Kettleby keeps the Gilded Kettle, across the square from the Town Hall.',
    check: 'The magistrate sent you? About the cellar?',
    thanks: 'Nothing is under the Kettle! ...Fine. Something is under the Kettle. It started with scratching, then the casks went missing, then Mott went down for the red on Tuesday and has not come up.\n\nThe stairs are by the side door. I am not going down there.',
  },
  {
    id: 'cellar-rats', title: 'Something in the Cellar', giver: 'hulda', turnIn: 'mott', after: 'dimming', xp: 260, coins: 12, goal: kill('rat', 8, 'cellar rats driven off'),
    offer: 'Take the stairs by the side door, the stone arch. Find Mott, he will be hiding by the bottom step if he has any sense.\n\nAnd whatever is scratching down there: I want eight fewer of it.',
    waiting: 'The cellar stairs are under the stone arch beside the Gilded Kettle. The rats are in the first rooms.',
    check: 'You are not a rat. Thank the stars. Are they gone?',
    thanks: 'Eight? There were eight? I counted three before I shut my eyes. Listen: these cellars go on far further than Hulda thinks. Somebody dug them out. Or something.',
  },
  {
    id: 'cellar-sludge', title: 'Sludge in the Cistern', giver: 'mott', turnIn: 'mott', after: 'cellar-rats', xp: 280, coins: 12, goal: kill('sludge', 6, 'sludges driven off'),
    offer: 'The cistern is past the tap room. It used to hold rainwater. Now it holds things that hold you back. Six of them, if you can, and do not let them corner you.',
    waiting: 'The sludges sit in the cistern and the flooded hall beyond it.',
    check: 'Is the cistern clear?',
    thanks: 'I can hear water again instead of gurgling. That is better. That is a bit better.',
  },
  {
    id: 'cellar-bats', title: 'Bats in the Vault', giver: 'mott', turnIn: 'mott', after: 'cellar-rats', xp: 280, coins: 12, goal: kill('bat', 8, 'bats driven off'),
    offer: 'The side runs and the vaults are full of bats, big as cats. They did not use to be big as cats. Eight, and mind your hair.',
    waiting: 'The bats roost in the runs and vaults on both sides of the cistern.',
    check: 'Are the bats gone?',
    thanks: 'Good riddance. Something down here is feeding them up. Nothing grows like that on its own.',
  },
  {
    id: 'casks', title: 'The Lost Casks', giver: 'mott', turnIn: 'hulda', after: 'cellar-rats', xp: 240, coins: 16, goal: { ware: 'cask', count: 6, label: 'casks of red' }, rewards: ['leather-belt', 'silver-ring'],
    offer: 'I came down for the red, and I am not going up without it. Hulda will skin me. There are casks of it dragged off all over these rooms.\n\nSix casks. Take them up to her yourself, she likes you better.',
    waiting: 'The casks lie in the stores, the vaults and the brewery of the cellars.',
    check: 'Is that my red?',
    thanks: 'Six casks! And Mott is alive? Well, that is two surprises. Here, take one of these, a guest left them in place of payment.',
  },
  {
    id: 'brutes', title: 'The Brutes Below', giver: 'hulda', turnIn: 'hulda', after: 'casks', xp: 420, coins: 24, goal: kill('brute', 4, 'cellar brutes brought down'),
    offer: 'Mott says there are big ones deeper in. Brutes, with clubs, carrying keys as if they were butlers. You will not manage those alone. Bring friends.\n\nFour of them. I will make it worth your while.',
    waiting: 'The brutes guard the brewery, the bone store and the gate hall, deep in the cellars. They are too strong for one alone.',
    check: 'The brutes?',
    thanks: 'Four brutes. In MY cellar. I am putting the stew up by a copper to pay for this, but you have earned every glimmer.',
  },
  {
    id: 'matron', title: 'The Cellar Matron', giver: 'hulda', turnIn: 'alda', after: 'brutes', xp: 700, coins: 40, goal: kill('matron', 1, 'the Cellar Matron brought down'), rewards: ['steel-axe', 'fang-dagger', 'hardened-jerkin', 'acolyte-robe'],
    offer: 'There is a den at the very bottom, past the gate hall. Mott saw the thing that lives in it, once, and has not slept since. A rat the size of an ox cart, and all the others bring it food.\n\nEnd it. Then go straight to the magistrate. She will want to know what was under her town.',
    waiting: 'The Matron lairs in the deepest den of the cellars, beyond the gate hall. Bring your party.',
    check: 'You have been under the Kettle. What did you find?',
    thanks: "A rat as large as a cart, fed fat on... what? Show me. This root, wound through its nest. Pale, and warm, and it glows. Faintly, but it glows.\n\nThat is where our lamplight has gone. Something is drawing the glow down through the ground, and the vermin grow monstrous on what it spills.\n\nYou have done this town a service it does not yet understand. Choose your reward.",
  },
  // The long chain, part three: the barrow.
  {
    id: 'root', title: 'What the Matron Carried', giver: 'alda', turnIn: 'zerah', after: 'matron', xp: 180, coins: 8,
    offer: 'Take this root to Zerah Vialwright, the alchemist, on the east side of the market street. She is impossible, but she is never wrong.',
    waiting: 'Zerah Vialwright keeps the alchemist\'s house on the east side of the market street.',
    check: 'What is that? No, do not tell me. Put it on the bench. Gently.',
    thanks: 'Remarkable. It is not a plant. It is a root in the way a river is a road: it carries something. This one carries light, and it carries it away from here.\n\nI need more of it, fresh, to say where it leads.',
  },
  {
    id: 'pale-roots', title: 'Roots that Drink Light', giver: 'zerah', turnIn: 'zerah', after: 'root', xp: 260, coins: 12, goal: { ware: 'pale-root', count: 6, label: 'pale roots' }, gift: 'strong-draught',
    offer: 'Roots like this break the surface where they run thick. My guess is the old mound, east of the Willow Road. Nobody goes there, which is exactly why.\n\nSix fresh ones. Cut, do not pull.',
    waiting: 'The pale roots break the ground around the mound, at the east end of the Willow Road.',
    check: 'Fresh roots?',
    thanks: 'All of them point the same way. Down, and into the mound. There is a barrow under it, older than Amberford, and something in it is drinking the light of two valleys.\n\nThe Watch has a scout out there. Find her.',
  },
  {
    id: 'scout', title: 'The Scout at the Mound', giver: 'zerah', turnIn: 'wren', after: 'pale-roots', xp: 160, coins: 6,
    offer: 'Her name is Wren Underbough. She will be near the mouth of the mound, pretending to be a bush. Tell her what the roots told us.',
    waiting: 'Wren Underbough keeps watch by the mound, at the east end of the Willow Road.',
    check: 'You found me. So I am a worse bush than I thought. What does the alchemist say?',
    thanks: 'A barrow that drinks light. That explains the wolves leaving the hills, and the things I have seen walking in the mouth of it at night.\n\nI am going in. Come and find me inside when you are ready, and do not come alone if you can help it.',
  },
  {
    id: 'husks', title: 'Husks at the Door', giver: 'scout', turnIn: 'scout', after: 'scout', xp: 320, coins: 14, goal: kill('husk', 8, 'husks laid to rest'),
    offer: 'The dead of this barrow are up and walking. Husks. They are slow, but they do not stop, and there are a great many of them between here and anything worth knowing.\n\nLay eight to rest.',
    waiting: 'The husks walk the first halls and crypts of the barrow.',
    check: 'Are the halls quieter?',
    thanks: 'Quieter. I counted them as they fell. Did you see their eyes? The same light as the roots.',
  },
  {
    id: 'wisps', title: 'Grave Lights', giver: 'scout', turnIn: 'scout', after: 'husks', xp: 320, coins: 14, goal: kill('wisp', 6, 'wisps put out'),
    offer: 'The lights in the shrine and the ember pit are not lamps. They follow you. They are what is left when the glow is torn out of a living thing, and they are angry about it.\n\nPut out six.',
    waiting: 'The wisps drift in the sunken shrine and the ember pit.',
    check: 'The lights?',
    thanks: 'Out. It felt like a kindness, did it not? I think it was one.',
  },
  {
    id: 'seals', title: 'Rubbings of the Seals', giver: 'scout', turnIn: 'scout', after: 'husks', xp: 300, coins: 14, goal: { ware: 'seal-stone', count: 5, label: 'seal rubbings' },
    offer: 'There are carved stones set into the walls down here. Seals. Somebody shut something in, long ago, and wrote down how.\n\nTake rubbings of five. The magistrate\'s ledgers may know the script.',
    waiting: 'The seal stones stand in the crypts, the shrine, the ember pit and the hall of the great roots.',
    check: 'Rubbings?',
    thanks: 'Five seals, and every one of them cracked from the inside. It is not that something got in. Something is getting out.',
  },
  {
    id: 'crawlers', title: 'Crawling Roots', giver: 'scout', turnIn: 'scout', after: 'wisps', xp: 340, coins: 16, goal: kill('crawler', 8, 'root crawlers cut down'), rewards: ['iron-cuirass', 'iron-greaves', 'hooded-cloak'],
    offer: 'The roots themselves have started to walk. Knots of them, dragging over the floor of the great hall and the mazes below it. Cut down eight, and we can reach the lower stair.',
    waiting: 'The root crawlers drag themselves through the hall of the great roots and the mazes below.',
    check: 'Is the way down open?',
    thanks: 'Open. I found these on those who came before us. They would want them used.',
  },
  {
    id: 'wardens', title: 'The Wardens', giver: 'scout', turnIn: 'scout', after: 'crawlers', xp: 520, coins: 30, goal: kill('warden', 4, 'wardens brought down'),
    offer: 'Four wardens still keep their posts: two in the side wards and two before the last door. They were set here to guard the seals, and now they guard whatever broke them.\n\nYou cannot take a warden alone. Nobody can. Bring your party.',
    waiting: 'The wardens stand in the west and east wards and in the seal hall. They are too strong for one alone.',
    check: 'The wardens?',
    thanks: 'All four. Then there is only one door left, and I think we both know who is behind it.',
  },
  {
    id: 'king', title: 'The Hollow King', giver: 'scout', turnIn: 'alda', after: 'wardens', xp: 1000, coins: 80, goal: kill('king', 1, 'the Hollow King brought down'), rewards: ['kings-edge', 'hollow-staff', 'warden-shield'],
    offer: 'The seals name him: a king who would not die, and bound the glow of his whole land into his barrow so that he need not. They buried him with it. He has been drinking ever since, a little further every year.\n\nHe is in the last hall. End him, and the light goes home. Take everyone you trust.',
    waiting: "The Hollow King waits in the King's Rest, the last and deepest hall of the barrow. Bring your whole party.",
    check: 'You are back from the barrow. And the lamps... the lamps are burning high. What have you done?',
    thanks: "The lamps of Amberford have not burned like this in my lifetime. People are standing in the street looking at them.\n\nA king under a hill, drinking the light of two valleys. It will go into the ledgers, and for once I shall write more than one line.\n\nAmberford owes you. Take what you will from the vault, and then go home to your glade. I think you will find it brighter.",
  },
  {
    id: 'homecoming', title: 'The Glow Returns', giver: 'alda', turnIn: 'maren', after: 'king', xp: 600, coins: 60, gift: 'amber-amulet',
    offer: 'Carry my answer to Maren Dawnreed. It is short: "It is done. Come and see our lamps." She will understand.',
    waiting: 'Maren Dawnreed keeps the stone ring in the Dawnglade, at the north end of the Willow Road.',
    check: 'You are back. I knew before you came: the ring has been singing since yesterday.',
    thanks: "Listen to it. Full-throated, the way it was when I was a girl.\n\nYou left here carrying a letter and you come back having mended two valleys. Alda writes that I should come and see her lamps. Perhaps I will. It has been twenty years.\n\nThe glade is yours, wanderer, for as long as you care to stay. Thank you.",
  },
  // The trades: one first task from every teacher.
  {
    id: 'trade-mining', title: 'First Strike', giver: 'grum', turnIn: 'grum', level: 15, xp: 220, coins: 10, goal: { ware: 'got:copper-ore', count: 6, label: 'copper ore mined' },
    offer: 'So you want to mine. Learn the trade from me first, buy a pick from Odalys, then find the copper veins: reddish rock, out on the Willow Road and in the corners of town. Bring up six lumps and we will talk.',
    waiting: 'Learn mining, carry a pick, and break copper ore from the reddish veins on the Willow Road and around Amberford.',
    check: 'Any copper?',
    thanks: 'Six lumps, and you still have all your fingers. You will do.',
  },
  {
    id: 'trade-smithing', title: 'Nails for the Watch', giver: 'dorn', turnIn: 'dorn', level: 15, xp: 240, coins: 12, goal: { ware: 'made:copper-bar', count: 3, label: 'copper bars smelted' }, gift: 'iron-mace',
    offer: 'Smithing starts with a bar. Learn the trade, get ore, from the miner or with your own pick, and smelt me three copper bars. The Watch needs nails, and nails need copper I do not have to dig myself.',
    waiting: 'Learn blacksmithing and smelt three copper bars from copper ore.',
    check: 'Bars?',
    thanks: 'Square, clean, no slag. That is a smith\'s bar. Here, one of my own. Mind your thumbs.',
  },
  // Herbs and potions are not simply taught. Each has to be earned in Amberford, from level 15: first the herbs
  // from Lin, then, with herbs in hand, the brewing from Zerah.
  {
    id: 'herb-beds', title: 'Snouts in the Silverleaf', giver: 'lin', turnIn: 'lin', level: 15, xp: 240, coins: 10, goal: kill('boar', 5, 'boars driven off'),
    offer: "You want to learn the herbs? Everybody wants to learn the herbs. Then they pull a plant up by the neck and call it picking.\n\nI do not teach people. I teach people who have looked after something first. The boars on the Willow Road are rooting up every silverleaf bed between here and the glade. Drive off five of them, and we will see.",
    waiting: 'The boars root about the turnip field on the Willow Road.',
    check: 'Are my beds safe?',
    thanks: 'Five fewer snouts in the silverleaf. The meadow thanks you, in its quiet way. That was the easy part.',
  },
  {
    id: 'herb-bulbs', title: 'Moon Bulbs', giver: 'lin', turnIn: 'zerah', after: 'herb-beds', level: 15, xp: 260, coins: 10, goal: { ware: 'moon-bulb', count: 6, label: 'moon bulbs dug up' },
    offer: "Now the patient part. Moon bulbs sit in the meadow by the hare field, on the Willow Road. You will not see a flower. You will see a pale tip, no bigger than a thumbnail.\n\nDig six of them out, with your hands and all the way down, and carry them to Zerah Vialwright. She ordered them a month ago and has been unbearable ever since.",
    waiting: 'The moon bulbs show as pale tips in the meadow by the hare field, on the Willow Road. Take six to Zerah Vialwright, the alchemist.',
    check: 'Bulbs? From Lin? Finally. Show me the roots.',
    thanks: 'Whole. Every one of them whole, with the hair roots on. Do you know how often that happens? It does not happen.\n\nGo back and tell Lin Greenfinger that I said so. She will know what it means.',
  },
  {
    id: 'herb-word', title: "The Alchemist's Word", giver: 'zerah', turnIn: 'lin', after: 'herb-bulbs', level: 15, xp: 300, coins: 12, teaches: 'herbalism',
    offer: 'Tell Lin: six out of six. And tell her that if she does not teach you, I shall, and I shall do it badly, and it will be her fault.',
    waiting: 'Lin Greenfinger keeps the herb garden on the east side of the market street.',
    check: 'Well? What did the impossible woman say?',
    thanks: "Six out of six. She has never said that about mine.\n\nThen it is settled. Give me your hands. Here: this is silverleaf, and this is where you cut. Above the second leaf, so that it grows back. Duskbloom you take at dusk or in the dark, never in sunlight. And you always leave the root.\n\nThat is all of it, and it will take you years. You are a herbalist now.",
  },
  {
    id: 'brew-leaves', title: 'First, the Leaves', giver: 'zerah', turnIn: 'zerah', after: 'herb-word', level: 15, xp: 260, coins: 10, goal: { ware: 'got:silverleaf', count: 8, label: 'silverleaf picked' },
    offer: "So Lin took you on. Good. Nobody brews in my house who cannot tell a leaf from a weed.\n\nYou want the potions next, I can see it. Then start where every potion starts. Eight sprigs of silverleaf, picked by you, today. Not bought.",
    waiting: 'Pick eight sprigs of silverleaf in the meadows of the Willow Road and around Amberford.',
    check: 'Leaves?',
    thanks: 'Fresh, and cut above the second leaf. She did teach you. Put them in the cold jar.',
  },
  {
    id: 'brew-sludge', title: 'What Makes It Stick', giver: 'zerah', turnIn: 'zerah', after: 'brew-leaves', level: 15, xp: 320, coins: 14, goal: kill('sludge', 4, 'sludges rendered down'),
    offer: 'A leaf in water is tea. What turns it into a tonic is the binder, and the best binder in Amberford is crawling about under the Golden Kettle.\n\nSludges. In the cistern, down in the cellars. Four of them will fill my jar. Do not get any on you. If you do, do not come in.',
    waiting: 'The sludges sit in the cistern and the flooded hall, in the cellars under the Golden Kettle.',
    check: 'Stand there. Not on the rug. Did you get it?',
    thanks: 'Grey, cold and perfectly revolting. Exactly right. Now watch, and do not touch anything.',
  },
  {
    id: 'brew-taste', title: 'The Taste Test', giver: 'zerah', turnIn: 'hulda', after: 'brew-sludge', level: 15, xp: 200, coins: 8,
    offer: 'There. The first tonic you have helped to make. I never drink my own work, and I certainly do not drink a pupil\'s.\n\nHulda Kettleby has a head like a boulder and an honest tongue. Take it to her at the Golden Kettle and have her taste it.',
    waiting: 'Hulda Kettleby keeps the Golden Kettle, the inn of Amberford.',
    check: 'From Zerah? And I am to drink it? The last one turned my tongue blue for a week.',
    thanks: 'Hm. Hmm! That is... good. My knee has stopped aching. My knee has ached since the flood year.\n\nGo and tell her. And tell her I want a crate of it.',
  },
  {
    id: 'brew-verdict', title: "Hulda's Verdict", giver: 'hulda', turnIn: 'zerah', after: 'brew-taste', level: 15, xp: 340, coins: 14, teaches: 'alchemy', gift: 'empty-vial',
    offer: 'Tell Zerah it works, tell her nothing turned blue, and tell her the Kettle will take a crate. That last one will please her more than she lets on.',
    waiting: 'Zerah Vialwright keeps the alchemist\'s house on the east side of the market street.',
    check: 'She drank it? And?',
    thanks: "A crate. She wants a crate.\n\nThen you had better learn to do it without me standing over you. The still, the cold jar, the binder. One leaf to a vial, and you take it off the flame the moment it clears, not a breath later.\n\nHere is a vial to begin with. You are an alchemist now. Try not to burn down my street.",
  },
  {
    id: 'trade-herbs', title: 'Greens for Lin', giver: 'lin', turnIn: 'lin', after: 'herb-word', level: 15, xp: 220, coins: 10, goal: { ware: 'got:silverleaf', count: 6, label: 'silverleaf picked' },
    offer: 'Now you may call yourself a herbalist, so be one. Silverleaf grows wherever the grass is left alone: the meadows of the road, the edges of town. Bring six sprigs. Above the second leaf, remember.',
    waiting: 'Pick silverleaf in the meadows of the Willow Road and around Amberford.',
    check: 'Silverleaf?',
    thanks: 'Lovely. And you left the roots in! Somebody listened.',
  },
  {
    id: 'trade-alchemy', title: 'A Tonic that Works', giver: 'zerah', turnIn: 'zerah', after: 'brew-verdict', level: 15, xp: 240, coins: 12, goal: { ware: 'made:glade-tonic', count: 2, label: 'glade tonics brewed' }, gift: 'healing-draught',
    offer: 'Anybody can boil a leaf. An alchemist knows when to stop. Take silverleaf and a vial, and brew me two glade tonics that do not explode.',
    waiting: 'Brew two glade tonics from silverleaf and empty vials.',
    check: 'Tonics? Intact?',
    thanks: 'Clear, green and entirely unexploded. I am almost disappointed.',
  },
  {
    id: 'trade-skinning', title: 'Clean Cuts', giver: 'tessa', turnIn: 'tessa', level: 15, xp: 220, coins: 10, goal: { ware: 'got:light-hide', count: 5, label: 'light hides skinned' },
    offer: 'Learn the knife from me, buy one from Odalys, and go and practise on the road: wolves, boars, stags, hares. Once a beast is down and searched, skin it. Five hides, and no holes.',
    waiting: 'Learn skinning, carry a knife, and skin beasts on the Willow Road once they have fallen.',
    check: 'Hides?',
    thanks: 'One hole. I will allow one hole. You have the hands for it.',
  },
  {
    id: 'trade-leather', title: 'A Proper Pair', giver: 'bodo', turnIn: 'bodo', level: 15, xp: 240, coins: 12, goal: { ware: 'made:hide-wraps', count: 1, label: 'hide wraps made' },
    offer: 'Hides are not leather until somebody patient has been at them. Learn the trade, cure your hides, and make me a pair of hide wraps. If they fit, you may keep them.',
    waiting: 'Learn leatherworking, cure light hides into leather and make a pair of hide wraps.',
    check: 'Wraps?',
    thanks: 'They fit. They even match. Keep them, and keep at it.',
  },
  {
    id: 'trade-fishing', title: 'First Catch', giver: 'marek', turnIn: 'marek', level: 15, xp: 220, coins: 10, goal: { ware: 'caught', count: 5, label: 'fish caught' },
    offer: 'Learn the cast from me and buy a rod. Then find a place where the water rings, on my river or on the creek up the road, and wait for the second tug. Five fish.',
    waiting: 'Learn fishing, carry a rod, and fish where the water rings: at the docks of Amberford or at the creek on the Willow Road.',
    check: 'Any bites?',
    thanks: 'Five! And none of them a boot. Joss will be jealous.',
  },
  {
    id: 'trade-cooking', title: 'Supper Sorted', giver: 'pim', turnIn: 'pim', level: 15, xp: 240, coins: 12, goal: { ware: 'cooked', count: 4, label: 'meals cooked' },
    offer: 'Cooking! The only trade you can eat. Learn it from me, bring meat or fish, and cook four meals. Anything. Surprise me. Do not poison me.',
    waiting: 'Learn cooking and cook four meals from meat or fish.',
    check: 'Is that supper I smell?',
    thanks: 'Edible! Better than edible. You may stay.',
  },
  {
    id: 'trade-iron', title: 'Iron for the Gate', giver: 'grum', turnIn: 'dorn', after: 'trade-mining', level: 15, xp: 280, coins: 14, goal: { ware: 'got:iron-ore', count: 5, label: 'iron ore mined' },
    offer: 'Copper is for learning. Iron is for earning. There are dark veins in the cellars under the Kettle and in the old barrow, if you dare. Five lumps, straight to Dorn at the smithy. The town gate wants new hinges.',
    waiting: 'Break five lumps of iron ore from the dark veins in the cellars or the barrow, and take them to Dorn Ashhammer.',
    check: 'Iron? From Grum?',
    thanks: 'Good dark ore. The gate will hang straight for another hundred years.',
  },
  {
    id: 'trade-blades', title: 'Blades for the Watch', giver: 'dorn', turnIn: 'roderic', after: 'trade-smithing', level: 15, xp: 320, coins: 20, goal: { ware: 'made:iron-sword', count: 2, label: 'iron swords forged' },
    offer: 'Captain Stane has twelve watchmen and nine swords. Forge two iron swords and take them to him yourself. A smith should see where the work ends up.',
    waiting: 'Forge two iron swords from iron bars and take them to Captain Stane.',
    check: 'Swords? From the smithy?',
    thanks: 'Straight and sharp. Eleven swords for twelve watchmen. We are nearly an army.',
  },
  {
    id: 'trade-feast', title: 'A Feast for the Kettle', giver: 'pim', turnIn: 'hulda', after: 'trade-cooking', level: 15, xp: 300, coins: 16, goal: { ware: 'made:fish-stew', count: 3, label: 'fish stews cooked' },
    offer: 'Hulda says her stew is the best on the river. Hulda is wrong: mine is, and you are going to prove it. Three fish stews, made by my pupil, on her counter.',
    waiting: 'Cook three fish stews and take them to Hulda Kettleby.',
    check: 'Stew? From Pim\'s kitchen?',
    thanks: 'Hmph. It is good. It is very good. Do not tell Pim I said so.',
  },
  {
    id: 'trade-draughts', title: 'Draughts for the Deep', giver: 'zerah', turnIn: 'zerah', after: 'trade-alchemy', level: 15, xp: 300, coins: 16, goal: { ware: 'made:healing-draught', count: 3, label: 'healing draughts brewed' },
    offer: 'Whoever goes down into that barrow will want something stronger than a tonic. Duskbloom grows where the light is thin. Brew three healing draughts.',
    waiting: 'Brew three healing draughts from duskbloom, silverleaf and empty vials.',
    check: 'Draughts?',
    thanks: 'Red as a sunset and twice as useful. Keep them. You will need them before I do.',
  },
  {
    id: 'callings', title: 'A Calling Answered', giver: 'elowen', turnIn: 'roderic', xp: 150, coins: 6,
    offer: 'Every calling is proven the same way: by standing where you are needed. Captain Stane needs people. Go and tell him the Hall of Callings vouches for you.',
    waiting: 'Captain Roderic Stane stands on the north street of Amberford.',
    check: 'Elowen vouches for you? She does not vouch for the magistrate.',
    thanks: 'Then you are welcome on my street. There is always work.',
  },
];
