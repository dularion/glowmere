import type { ZoneId } from '../shared/protocol.ts';
import { BARROW, CELLARS, INN, inLand, landChart } from './lands.ts';
import { keepClear } from './isleplan.ts';
import { GATHER_FOLK, GATHER_STORY, GATHER_THINGS } from './gathering.ts';
import { HOLD_CHESTS, HOLD_STORY } from './wreckers.ts';
import { WILDS_CHESTS, WILDS_STORY } from './wilds.ts';
import { TANGLE_FOLK, TANGLE_STORY, TANGLE_THINGS } from './tangle.ts';
import type { Quest } from './quests.ts';
import { SHEAF_CHESTS, SHEAF_FOLK, SHEAF_STORY, SHEAF_THINGS } from './sheaflands.ts';
import { DROVE_FOLK, DROVE_STORY, DROVE_THINGS } from './drove.ts';
import { SPIRE_FOLK, SPIRE_STORY, SPIRE_THINGS } from './spirestory.ts';
import { FROST_FOLK, FROST_STORY, FROST_THINGS } from './frost.ts';
import { GLOOM_FOLK, GLOOM_STORY, GLOOM_THINGS } from './gloom.ts';
import { STAG_FOLK, STAG_STORY, STAG_THINGS } from './stagwall.ts';
import { CALLING_BESIDE } from './stagcallings.ts';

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
  /** They are no elf and speak plainly: no greeting in the elves' tongue, wherever they stand. */
  plain?: boolean;
}

const on = (zone: ZoneId, dx: number, dz: number): { zone: ZoneId; x: number; z: number } => ({ zone, x: inLand(zone, dx, dz)[0], z: dz });
const inCellar = (room: string, dx = 0, dz = 0): { zone: ZoneId; x: number; z: number } => ({ zone: 'cellars', x: CELLARS.inRoom(room, dx, dz)[0], z: CELLARS.inRoom(room, dx, dz)[1] });
const inInn = (room: string, dx = 0, dz = 0): { zone: ZoneId; x: number; z: number } => ({ zone: 'inn', x: INN.inRoom(room, dx, dz)[0], z: INN.inRoom(room, dx, dz)[1] });
const inBarrow = (room: string, dx = 0, dz = 0): { zone: ZoneId; x: number; z: number } => ({ zone: 'barrow', x: BARROW.inRoom(room, dx, dz)[0], z: BARROW.inRoom(room, dx, dz)[1] });

function citizen(id: string, name: string, role: string, x: number, z: number, greeting: string, wares?: string[]): Folk {
  return { id, name, role, ...on('town', x, z), greeting, barks: [greeting.split(/(?<=\.) /)[0]], wares };
}

/** The quest ware that counts the trades a character has chosen: told by the trades (src/trades.ts), asked for by `trades-choice`. */
export const CHOSEN = 'trade-chosen';
/** The rule of two trades as it is put to the player, by the quest that asks for the choice and by every teacher. */
/** Where the middle of Pirate Cove's land lies in the world. */
const ISLE_AT = inLand('isle', 0, 0)[0];
export const TWO_TRADES = 'Choose with care: you may hold only two trades at a time. Cooking and fishing do not count.';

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
  { id: 'pike', name: 'Watchman Pike', role: 'Town Watch', ...on('town', -7, -95.5), greeting: 'Welcome to Amberford. Mind the cobbles, they are older than the magistrate and twice as hard.', barks: ['All quiet. Mostly.', 'Eyes up, purse down.'] },
  { id: 'roderic', name: 'Captain Roderic Stane', role: 'Captain of the Watch', ...on('town', -1, -64.5), greeting: 'I have twelve watchmen, one road and a town that thinks trouble is something that happens elsewhere.', barks: ['Report.', 'A quiet shift is a suspicious shift.'] },
  { id: 'alda', name: 'Magistrate Alda Vey', role: 'Magistrate', ...on('town', 3.5, 11.5), greeting: 'Amberford keeps its doors open and its ledgers closed. What do you bring me?', barks: ['The council meets at dusk. The council always meets at dusk.', 'Put it in writing.'] },
  { id: 'nell', name: 'Nell Barley', role: 'Tapster', ...inInn('kitchen', -6, -2.2), greeting: 'If you want the pear cider, ask for the little green bottle. The big green bottle is what I clean the taps with.', barks: ['Two bowls for the fireside!', 'Leave the mugs on the counter, love.'] },
  { id: 'orren', name: 'Orren Ashford', role: 'Cooper', ...inInn('hearth', 1.4, -0.5), greeting: 'I put my mark under every cask I make. Yesterday I found one on a barrel I have yet to finish.', barks: ['Hear that? Loose hoop.', 'Oak takes its own sweet time.'] },
  { id: 'tilda', name: 'Tilda Reed', role: 'Ferrywoman', ...inInn('taproom', 9.36, 3.7), greeting: 'The last ferry leaves when the lamps come on. Unless I am here. Then it leaves when I finish my pie.', barks: ['Save me a corner piece.', 'River is running high tonight.'] },
  { id: 'iven', name: 'Iven Thistle', role: 'Storyteller', ...inInn('hearth', 2.9, -1.5), greeting: 'You may sit in on the story if you promise to gasp when the mouse draws his sword.', barks: ['Now, where was I?', 'The mouse was a lefty, of course.'] },
  { id: 'sorrel', name: 'Sorrel Finch', role: 'Wayfarer', ...inInn('taproom', 5.64, 3.7), greeting: 'Nothing for me, thank you. Tell me, which door did you come in by, and who held it open for you?', barks: ['Nothing for me, thank you.', 'And what makes you ask?'] },
  { id: 'hulda', name: 'Hulda Kettleby', role: 'Innkeeper', ...inInn('kitchen', -3.5, 1), greeting: 'Welcome to the Golden Kettle! Best stew on the river. Do not ask about the cellar.', barks: ['Mind the third stair.', 'Supper at the bell!'], wares: ['honey-loaf', 'roast-meat', 'fish-stew', 'glade-tonic'] },
  { id: 'dorn', name: 'Dorn Ashhammer', role: 'Blacksmith', ...on('town', -65, -13), greeting: 'If it is iron and it is broken, I can mend it. If it is iron and it is not broken, give me a minute.', barks: ['Hot! Hot. Still hot.', 'Good steel sings.'], teaches: 'smithing' },
  { id: 'mirela', name: 'Mirela Plate', role: 'Armourer', ...on('town', -93.5, -19), greeting: 'Stand straight. No, straighter. I can tell your size from here, and I can tell you are under-dressed.', barks: ['A dented helm is a helm that worked.', 'Leather breathes. Iron forgives.'], wares: ['leather-jerkin', 'mail-hauberk', 'iron-cuirass', 'acolyte-robe', 'iron-helm', 'visored-helm', 'great-helm', 'duskwatch-helm', 'hooded-cloak', 'iron-greaves', 'leather-boots', 'iron-gauntlets', 'leather-gloves', 'leather-belt', 'round-shield'] },
  { id: 'kest', name: 'Kest Farrow', role: 'Weaponsmith', ...on('town', -83, -18), greeting: 'Axes on the left, blades on the right, regrets at the back. What suits your hand?', barks: ['Try the balance.', 'That one has a story. Mostly a short one.'], wares: ['iron-axe', 'iron-sword', 'iron-mace', 'iron-dagger', 'oak-staff', 'reed-bow'] },
  { id: 'pim', name: 'Pim Butterloaf', role: 'Baker and Cook', ...on('town', 71.5, -0.5), greeting: 'You are just in time, they are still warm! Everything is still warm. I never stop.', barks: ['Flour! I need flour!', 'Do not poke the dough.'], wares: ['honey-loaf', 'farm-pie'], teaches: 'cooking' },
  { id: 'zerah', name: 'Zerah Vialwright', role: 'Alchemist', ...on('town', 96.5, 0.5), greeting: 'Do not breathe in near the green jar. Or the blue one. Perhaps stand over there.', barks: ['It is supposed to smoke.', 'Fascinating. Unfortunate, but fascinating.'], wares: ['empty-vial', 'glade-tonic', 'healing-draught'], teaches: 'alchemy' },
  { id: 'lin', name: 'Lin Greenfinger', role: 'Herbalist', ...on('town', 86, -0.5), greeting: 'Every weed is a herb somebody has not met yet. Come, I will introduce you.', barks: ['Pick above the second leaf.', 'Smell that? Rain by morning.'], wares: ['silverleaf'], teaches: 'herbalism' },
  { id: 'bodo', name: 'Bodo Hideman', role: 'Tanner', ...on('town', -78.5, 25.5), greeting: 'You get used to the smell. I am told. I have not, yet.', barks: ['Stretch it, scrape it, wait.', 'Good leather outlives its owner.'], teaches: 'leatherworking' },
  { id: 'tessa', name: 'Tessa Quickknife', role: 'Skinner', ...on('town', -87.5, 25.5), greeting: 'A clean cut wastes nothing. A clumsy one wastes the whole beast and my afternoon.', barks: ['Sharp knife, light hand.', 'Mind the grain.'], teaches: 'skinning' },
  { id: 'grum', name: 'Grum Deepdelve', role: 'Miner', ...on('town', -99, 21.5), greeting: 'The hills round here are full of copper, and the hills beyond are full of iron. You only have to ask them firmly.', barks: ['Listen to the rock before you hit it.', 'Never trust a quiet tunnel.'], teaches: 'mining' },
  { id: 'odalys', name: 'Odalys Penny', role: 'General Goods', ...on('town', 72.5, 30), greeting: 'If I do not have it, you do not need it. If you need it anyway, come back Thursday.', barks: ['No haggling before noon.', 'That is the last one. Probably.'], wares: ['mining-pick', 'skinning-knife', 'fishing-rod', 'empty-vial', 'forest-bread', 'dew-tonic', 'cord-sash', 'glow-lantern', 'belt-pouch', 'traveller-satchel'] },
  { id: 'elowen', name: 'Master Elowen', role: 'Keeper of Callings', ...on('town', 93, 32), greeting: 'Warrior, priest, mage or rogue: a calling is not a coat you put on. But it does help to know which one fits.', barks: ['Know your own strength.', 'Stand with your friends, not behind them.'] },
  { id: 'marek', name: 'Marek Longline', role: 'Fisher', ...on('town', 20.5, 81), greeting: 'The river gives, the river takes, and mostly the river keeps you waiting.', barks: ['Wait for the second tug.', 'Pike this long, I swear.'], teaches: 'fishing' },
  { id: 'nan', name: 'Nan Applecheek', role: 'Fruit Seller', ...on('town', -12.5, -17.5), greeting: 'Apples! Sweet as a Sunday, round as the magistrate! Oh, do not tell her I said that.', barks: ['Three for two!', 'They bruise if you look at them wrong.'], wares: ['honey-loaf', 'forest-bread'] },
  { id: 'tobin', name: 'Tobin', role: 'Errand Boy', ...on('town', 6, 5), greeting: 'I know everybody and everybody owes me a favour. What do you need?', barks: ['I did not do it.', 'Whiskers? Whiskers!'] },
  { id: 'ilse', name: 'Ilse Wickham', role: 'Lamplighter', ...on('town', -16, 8), greeting: 'A hundred and twelve lamps, one ladder and two knees. Guess which gives out first.', barks: ['Evening.', 'Mind the ladder.'] },
  { id: 'aldous', name: 'Brother Aldous', role: 'Shrine Brother', ...on('town', -16.5, -73), greeting: 'Peace, friend. If you have come to confess, I should warn you that I gossip.', barks: ['Blessings.', 'The shrine on the road is older than this one. Do not tell the magistrate.'] },
  // Fountain Isle
  { ...citizen('syla', 'Syla Quill', 'Scribe', -22.8, -6.2, 'The silver ink dries blue. Hold it up to moonlight.', ['moon-ink', 'parchment', 'empty-vial', 'glow-lantern']), teaches: 'scribing' },
  { id: 'vesper', name: 'Vesper Runehand', role: 'Runebinder', ...on('town', -22, -2), greeting: 'Everything made holds a little light. I only ask it, politely, to move somewhere more useful.', barks: ['Do not touch that one. It is still deciding.', 'Dust first. Runes after.'], teaches: 'runebinding' },
  citizen('ettle', 'Ettle Rowan', 'Guesthouse Host', -17, 12, 'Leave your boots downstairs. The boards sing at night.'),
  { ...citizen('lume', 'Lume Vale', 'Visiting Scholar', -21, 12, 'The tower shadows used to mark the hours. Then the trees grew.', ['delver-trowel']), teaches: 'delving' },
  citizen('rill', 'Rill', 'Street Musician', 11, -7, 'Drop a copper in the bowl and I will play the ferryman’s reel.'),
  // Makers’ Bank
  citizen('brin', 'Brin Cinder', 'Fuel Merchant', -62.5, -36.5, 'A handful keeps the forge alive until morning.', ['forge-coal', 'copper-ore']),
  citizen('oswin', 'Oswin Fell', 'Wheelwright', -86.5, -0.5, 'A wheel is only as good as its weakest spoke.', ['mining-pick', 'skinning-knife']),
  citizen('fen', 'Fen Ember', 'Forge Apprentice', -66.5, -14.5, 'Dorn lets me strike the first blow now.'),
  citizen('noll', 'Noll Reed', 'Cart Repairer', -88.6, 2.6, 'Mind the axle. I have yet to pin it.'),
  { id: 'tamsin', name: 'Tamsin Sprocket', role: 'Tinker', ...on('town', -83, -3), greeting: 'It ticks, so it works. If it stops ticking, step back and count to five.', barks: ['Who took my small hammer?', 'One cog too many is still one cog too few.'], wares: ['copper-bar'], teaches: 'tinkering' },
  { id: 'corin', name: 'Corin Brightfacet', role: 'Gemcutter', ...on('town', -93, 21.5), greeting: 'A stone is like a guest: find its good side and turn that to the light.', barks: ['Breathe out, then cut.', 'Grum digs them up, I wake them up.'], wares: ['rough-moonstone'], teaches: 'gemcutting' },
  citizen('vessa', 'Vessa Brook', 'Water Carrier', -106.5, -23, 'One more trip to the pump before supper.'),
  // Market Bank
  citizen('sani', 'Sani Bloom', 'Tea Merchant', 65.5, -22.5, 'Steep the petals until the water turns violet.', ['petal-tea', 'honey-loaf']),
  citizen('davin', 'Davin Briar', 'Tea Drinker', 65.5, -18.5, 'I come for the tea and stay for the gossip.'),
  citizen('eirin', 'Eirin Silk', 'Cloth Merchant', 106.5, 15.5, 'Two lengths of mooncloth make a fine cloak.', ['mooncloth', 'acolyte-robe', 'linen-shirt', 'huntsman-shirt', 'festival-gown']),
  citizen('senn', 'Senn Knot', 'Bag Merchant', 106.5, 19.5, 'Double stitched, even along the lining.', ['coin-purse', 'leather-belt']),
  // (His id must not be `pell`: that is Pell Quillfeather, the merchant of the glade, whose name and wares he then wore.)
  citizen('pell-oak', 'Pell Oak', 'Porter', 111, -1, 'Those crates came upriver at dawn.'),
  { ...citizen('nira', 'Nira Spindle', 'Weaver', 90, -17.5, 'The warp is silver and the weft is blue.'), teaches: 'tailoring' },
  citizen('orla', 'Orla Moss', 'Shopper', 86, 17, 'Have you seen the price of silk lately?'),
  // Gate Side
  citizen('lark', 'Lark Willow', 'Tack Merchant', -6.5, -87.5, 'A little oil keeps the reins supple.', ['leather', 'leather-gloves']),
  citizen('tarn', 'Tarn', 'Groom', 2.5, -80.5, 'Brush with the grain. She hates being tickled.'),
  citizen('renna', 'Renna Thorn', 'Relief Guard', -6.5, -93, 'Pike gets the early watch this week.'),
  citizen('fael', 'Fael Swift', 'Courier', 14, -80, 'Three letters for the shore and one for the mill.'),
  citizen('elvi', 'Elvi Root', 'Gardener', -28.5, -84.5, 'The moon lilies open all at once.'),
  { id: 'maud', name: 'Maud Softhand', role: 'Wound Dresser', ...on('town', -12, -93.4), greeting: 'Sit. Show me. No, the other arm, the one you are hiding.', barks: ['Clean linen, clean hands.', 'It will sting. That is how you know I am right.'], teaches: 'bandaging' },
  // Fishers’ Shore
  citizen('oona', 'Oona Salt', 'Fishmonger', 10, 74.5, 'Alder smoke gives the trout its sweet edge.', ['smoked-trout', 'fish-stew']),
  citizen('jory', 'Jory Hook', 'Fishing Supplies', 10.5, 84, 'The pike are biting under the western pier.', ['fishing-rod', 'raw-trout']),
  citizen('kel', 'Kel River', 'Dockhand', 28.5, 89.5, 'Another barge coming in. Keep the landing clear.'),
  citizen('mirren', 'Mirren Twine', 'Net Mender', 25, 82.5, 'A single torn knot can cost you the catch.'),
  // Down below.
  { id: 'mott', name: 'Cellarhand Mott', role: 'Cellarhand', ...inCellar('stairs', -4, -3), greeting: 'I only came down for a cask of the red. That was Tuesday. I am not going past that door alone.', barks: ['Did you hear that?', 'The big ones carry keys. Do not ask me why.'] },
  { id: 'scout', name: 'Wren Underbough', role: 'Scout', ...inBarrow('threshold', 4, -3), greeting: 'So you came down after all. Good. Step where I step, and if the roots twitch, do not.', barks: ['Something old is awake in here.', 'Stay close.'] },
  // weave: the people of its quests.
  { id: 'orrin', name: 'Osric Fallow', role: 'Glimmerwright', ...on('town', -30, -19.5), greeting: 'If you want sparks, wait for a festival. If you want to learn, mind the barrel.', barks: ['Rain by evening, with luck.', 'If it bangs, you wasted it.'] },
  // oath: the people of its quests.
  { id: 'brannoch', name: 'Sergeant Brannoch', role: 'Drill Sergeant', ...on('town', 11, -90.5), greeting: 'Feet apart! Not you. Yes, you. Everybody. Feet apart!', barks: ['I heard that shuffle.', 'Shield up, chin down. And the feet, the feet!'] },
  // hush: the people of its quests.
  { id: 'nix', name: 'Nix Underbough', role: 'Net Mender', ...on('town', 8, 90), greeting: 'Mind the needle, cousin. Hold that end for me, would you? There. Now, what can a net mender do for you?', barks: ['A net is mostly holes, cousin, and it still holds.', 'Everybody is somebody\'s cousin.'] },
  // isle: the people of its quests.
  { id: 'kett', name: 'Bosun Kett Marrow', role: 'Bosun of the Brine Lark', ...on('sea', 1.5, 5.2), greeting: 'Hold the rail if you must. She won\'t mind, and I won\'t tell.', barks: ['Wind\'s fair. Don\'t thank it, it hears.', 'Lake folk. You can always tell by the knees.'] },
  { id: 'ondra', name: 'Harbourmaster Ondra Vane', role: 'Harbourmaster', ...on('isle', 2.6, -73), greeting: 'Everything that lands here goes in the book. Where it came from does not.', barks: ['Forty-one hulls in the bay. There were forty-one this morning. Good.', 'The tide keeps no book. That is why I do.'] },
  { id: 'grizel', name: 'Grizel Two-Thumbs', role: 'Tavern Keeper', ...on('isle', 13.7, -67), greeting: 'In you come, sweet one, you look half starved! Sit. And if your name\'s on my slate, pay before you sit.', barks: ['I never forget a face or a score. Mostly the score.', 'Eat something! You can be mysterious on a full stomach.'] },
  { id: 'sibbet', name: 'Cook Sibbet Brine', role: 'Harbour Cook', ...on('isle', 27, -54), greeting: 'It will rain, the fish will be small and the pot will crack. The stew, though. The stew is good.', barks: ['Everything ends. Supper ends last, if I can help it.', 'Salt I trust. Salt never promised me anything.'] },
  { id: 'tam', name: 'Tam Halfpenny', role: 'Beachcomber', ...on('isle', -12, -77), greeting: 'Need something carried, found or told? I do all three. Prices to be argued.', barks: ['That shell\'s worth two glimmer. One. All right, it\'s a present.', 'The tide brings it, I find it. Fair\'s fair.'] },
  { id: 'ansel', name: 'Ansel Wick', role: 'Keeper of the Light', ...on('isle', 44.5, -88), greeting: 'Forty years I have kept this Light. Mind the step. And do not look at my knee.', barks: ['A light is a promise. I do not care to break one.', 'I know every boat by its lantern. Every one.'] },
  { id: 'liss', name: 'Liss Farwater', role: 'Mapmaker', ...on('isle', 34, -61), greeting: 'Do not lean on the table. Do not breathe on the ink. What do you want?', barks: ['People say "not far". Paper says how far.', 'If it\'s not on my chart, it\'s not there. Yet.'] },
  { id: 'maro', name: 'Old Maro Feathersleeve', role: 'Parrot Keeper', ...on('isle', -32, -65), greeting: 'Eh? Other ear, if you please. And whatever the birds just said, they never had it from me.', barks: ['Hush, Pepper! Not in front of company.', 'They only repeat what they hear. That\'s the trouble with them.'] },
  { id: 'juna', name: 'Juna Shellback', role: 'Shrine Hermit', ...on('isle', 9.5, 71), greeting: 'Come closer. A little closer. Ah: two legs, no tail. A visitor. Welcome to the shrine.', barks: ['The monkeys say it will rain. They are usually right.', 'Mind the offering bowl. It is nearer than I think it is.'] },
  { id: 'rook', name: 'Rook Saltlip', role: 'Lookout', ...on('isle', -4, -34), greeting: 'Path\'s quiet. I\'ve stopped trusting quiet. What do you need?', barks: ['Nine years under a red sail. I don\'t tell stories about it.', 'Go easy south of here. They watch the path too.'] },
  { id: 'dorro', name: 'Gunner Dorro Flint', role: 'Gunner', ...on('isle', -38.5, -86.5), greeting: 'Don\'t touch the brass, I\'ve only just polished her. Seven spoons a charge, not a grain more. Now, what is it?', barks: ['Manners is pulling left again. She sulks in damp weather.', 'Dry powder, clean bore, quiet mind. In that order.'] },
  { id: 'nem', name: 'Nem Deepwell', role: 'Pearl Diver', ...on('isle', -45, 12), greeting: 'Speak softly by the water. It listens, and it remembers who was rude.', barks: ['One knot for every dive I came back from. I am still tying.', 'Never whistle near the west cliff. Just never.'] },
  { id: 'brisa', name: 'Brisa Knott', role: 'Chandler', ...on('isle', -27.5, -57.5), greeting: 'Rope, biscuit, tonic, lamp wick. Name your price and I\'ll tell you why it\'s wrong.', barks: ['Fair weight, fair price. The arguing is free.', 'That rope will hold a ship. Or your breeches. Same price.'], wares: ['fish-stew', 'roast-meat', 'healing-draught', 'strong-draught', 'forest-bread', 'traveller-satchel', 'wayfarer-pack', 'tricorn-hat', 'eye-patch', 'corsair-hat', 'buccaneer-coat', 'captain-coat', 'striped-breeches', 'deckhand-bandana', 'deckhand-shirt', 'deckhand-breeches', 'blackwater-bandana', 'blackwater-vest', 'blackwater-breeches', 'boarding-saber'] },
];

// The humans' starting land keeps its people, things and quests in a file of its own.
FOLK.push(...SHEAF_FOLK, ...STAG_FOLK);
// The Drovers' Road between them (src/drove.ts), added after everyone else.
FOLK.push(...DROVE_FOLK);
// The keeper of the Lantern Spire (src/spirestory.ts).
FOLK.push(...SPIRE_FOLK);
// The dwarves and gnomes of the Whitestair and its mine (src/frost.ts).
FOLK.push(...FROST_FOLK);
// Staveholt, the palisade village of Vinegloom, the dim land south of the Tangle (src/gloom.ts).
FOLK.push(...GLOOM_FOLK);
// The envoys of the four peoples in Pirate Cove (src/gathering.ts).
FOLK.push(...GATHER_FOLK);
// The compact's camp on the mainland behind the Landward Gate, and the Tangle round it (src/tangle.ts).
FOLK.push(...TANGLE_FOLK);

// Nobody stands inside a house: whoever was placed within a building's terrace steps out to its edge.
for (const one of FOLK) {
  for (const place of landChart(one.zone)?.places ?? []) {
    const gap = Math.hypot(one.x - place.x, one.z - place.z);
    const room = place.room ?? place.r * 1.85 + 1.2;
    if (gap >= room || gap === 0) continue;
    one.x = place.x + ((one.x - place.x) / gap) * room;
    one.z = place.z + ((one.z - place.z) / gap) * room;
  }
}

/** What a thing a quest asks for looks like. */
export type Shape = 'crate' | 'sack' | 'grain' | 'flour' | 'drift' | 'candle' | 'trap' | 'notice' | 'cask' | 'root' | 'rune' | 'apple' | 'cat' | 'steel'
  | 'brazier' | 'mote' | 'post' | 'straw' | 'pot' | 'banner' | 'quartz' | 'spot' | 'book' | 'barrel' | 'board' | 'spade' | 'bottle' | 'idol' | 'cage' | 'cannon' | 'chart' | 'bell' | 'lantern' | 'ears' | 'pennon' | 'nest' | 'burrow' | 'snowdrift' | 'ice' | 'gauge' | 'icehole' | 'nugget' | 'dross' | 'firebowl' | 'stake' | 'setting';

/** The things quests ask the player to pick up or use: each kind with its shape and every place one lies. */
export const THINGS: {
  ware: string;
  shape: Shape;
  work: string;
  spots: [number, number][];
  /** Not worked by hand: it counts when the player uses this skill standing at it. */
  rite?: string;
  /** It can only be taken by someone who is unseen (a rogue's Vanish): somebody is watching it. */
  unseen?: boolean;
  /** Its spots count only in the order they are listed in. */
  inOrder?: boolean;
  /** What was done to it stays for good, also after its quest is handed in (the banners on the Landward Gate). Only for shapes that change when worked. */
  stays?: boolean;
  /** All its pieces face this way (radians about the upright), instead of each its own. */
  turn?: number;
  /** It can only be worked by someone who carries this item (a quest hands it out: `carries`). */
  needs?: string;
  /** What is said when a thing that changes has been worked, where it is no lamp ("The lamp wakes." otherwise): in English, German in the word table. */
  told?: string;
}[] = [
  { ware: 'stolen-crate', shape: 'crate', work: 'Gathering', spots: [[-90, -31], [-99, -45], [-104, -33], [-86, -48], [-94, -52], [-108, -42]].map(([x, z]) => inLand('road', x, z)) },
  { ware: 'seed-sack', shape: 'sack', work: 'Gathering', spots: [[-6, -110], [-14, -62], [8, -20], [-4, 8], [2, 52], [9, 104], [-12, -84]].map(([x, z]) => inLand('road', x, z)) },
  { ware: 'fish-trap', shape: 'trap', work: 'Gathering', spots: [[49, 46], [73, 37], [80, 52], [70, 70], [56, 68], [44, 56]].map(([x, z]) => inLand('road', x, z)) },
  { ware: 'way-candle', shape: 'candle', work: 'Lighting the candle', spots: [[30, -34], [60, -22], [-4, -4], [22, 64], [100, 4]].map(([x, z]) => inLand('road', x, z)) },
  { ware: 'snare', shape: 'trap', work: 'Gathering', spots: [[-64, 78], [-78, 96], [-38, 112], [-30, 86], [-66, 112], [-84, 74]].map(([x, z]) => inLand('road', x, z)) },
  { ware: 'flour-sack', shape: 'flour', work: 'Gathering', spots: [[50, 93], [58, 106], [36, 108], [44, 114], [60, 98], [34, 92]].map(([x, z]) => inLand('road', x, z)) },
  { ware: 'stolen-steel', shape: 'steel', work: 'Gathering', spots: [[-97, -30], [-84, -42], [-102, -48], [-91, -56], [-110, -36]].map(([x, z]) => inLand('road', x, z)) },
  // Seven grow on the meadow before the mound, where a walker gets to them; the quest wants six. The eighth grows up on
  // top of the rock on purpose, out of reach: it shows from below where the roots come from (Antonia, 2026-12-29).
  // Until then four of the seven could not be had: two stood up on that rock, which `roadHeight` raises from x = 116
  // on, and two were buried in the cliff that `cave` (src/trees.ts) builds before it. `_automatic_testing/road/check.ts`
  // and `rock.ts` look for both.
  { ware: 'pale-root', shape: 'root', work: 'Gathering', spots: [[104, 44], [100, 51], [111, 19], [110, 10], [98, 34], [112, 37], [104, 56], [128, 44]].map(([x, z]) => inLand('road', x, z)) },
  { ware: 'moon-bulb', shape: 'root', work: 'Digging up', spots: [[-48, -22], [-60, 6], [-30, -14], [-54, 18], [-26, 10], [-44, 30], [-66, -12]].map(([x, z]) => inLand('road', x, z)) },
  { ware: 'notice', shape: 'notice', work: 'Posting the notice', spots: [[-80, -11], [83, 6], [-91, 20], [85.5, 32], [12.5, 59.5], [-8.5, -84.5]].map(([x, z]) => inLand('town', x, z)) },
  { ware: 'apple', shape: 'apple', work: 'Gathering', spots: [[-8, -9], [9, -11], [7, 6], [-10, 6], [14, 2], [-5, -15], [9, 10], [-17, 1]].map(([x, z]) => inLand('town', x, z)) },
  { ware: 'town-lamp', shape: 'candle', work: 'Lighting the lamp', spots: [[-30, 2], [30, 2], [-68.5, 25], [62, 29.5], [18, 67.5], [-68.5, -9], [71, 5.5]].map(([x, z]) => inLand('town', x, z)) },
  { ware: 'whiskers', shape: 'cat', work: 'Catching the cat', spots: [inLand('town', 34.5, 89)] },
  { ware: 'cask', shape: 'cask', work: 'Gathering', spots: [CELLARS.inRoom('west-store', 3, -2), CELLARS.inRoom('east-store', -3, 2), CELLARS.inRoom('wine-vault', 5, 3), CELLARS.inRoom('wine-vault', -5, -4), CELLARS.inRoom('cold-store', 4, -4), CELLARS.inRoom('brewery', -3, 3), CELLARS.inRoom('west-run', 2, 2)] },
  { ware: 'seal-stone', shape: 'rune', work: 'Taking a rubbing', spots: [BARROW.inRoom('west-crypt', -3, 2), BARROW.inRoom('east-crypt', 3, 2), BARROW.inRoom('sunken-shrine', 0, -5), BARROW.inRoom('ember-pit', 0, -5), BARROW.inRoom('great-roots', -7, 4), BARROW.inRoom('great-roots', 7, -4)] },
  // The priest's line. A thing with a `rite` is not worked by hand: it counts when the player casts that skill standing at it.
  { ware: 'vigil-flame', shape: 'candle', work: 'Lighting the vigil candle', spots: [inLand('road', 83.5, -4.5)] },
  { ware: 'vigil-cairn', shape: 'rune', work: 'Blessing', rite: 'bless', spots: [[-4, -58], [8, 2], [-6, 66]].map(([x, z]) => inLand('road', x, z)) },
  { ware: 'vigil-page', shape: 'notice', work: 'Taking the leaf', spots: [[9, 8], [-8, 12], [17, -9], [3, -34], [-20, -4], [22, 14]].map(([x, z]) => inLand('town', x, z)) },
  { ware: 'vigil-lamp', shape: 'candle', work: 'Blessing', rite: 'bless', spots: [[-2, -36], [-31, -6], [39, -5], [21, 33]].map(([x, z]) => inLand('town', x, z)) },
  { ware: 'vigil-deep', shape: 'candle', work: 'Lighting the vigil candle', spots: [CELLARS.inRoom('stairs', 4, 3), CELLARS.inRoom('tap-room', -4, 3), CELLARS.inRoom('west-store', 2, -3)] },
  { ware: 'vigil-night', shape: 'candle', work: 'Lighting the candle', spots: [[-104.0, 81.4], [-101.3, 80.1], [-100.7, 77.2], [-102.5, 74.9], [-105.5, 74.9], [-107.3, 77.2], [-106.7, 80.1]].map(([x, z]) => inLand('road', x, z)) },
  { ware: 'vigil-round', shape: 'candle', work: 'Seeing to the light', spots: [[-15.5, -69.5], [-3, -28], [11, -12], [6, 11], [16, 79]].map(([x, z]) => inLand('town', x, z)) },
  // weave: what its quests work on.
  { ware: 'weave-still', shape: 'barrel', work: 'Stilling the water', spots: [[-27.5, -20], [-12, 16], [8, 15]].map(([x, z]): [number, number] => inLand('town', x, z)), rite: 'frost' },
  { ware: 'weave-brazier', shape: 'brazier', work: 'Lighting the brazier', spots: [[-13, -86], [13, -34], [9, 78]].map(([x, z]): [number, number] => inLand('road', x, z)), rite: 'flare' },
  { ware: 'weave-mote', shape: 'mote', work: 'Gathering a glimmer mote', spots: [[-8, -2], [9, 3], [-12, 24], [14, 16], [-2, 36], [20, -6]].map(([x, z]): [number, number] => inLand('town', x, z)) },
  { ware: 'weave-rune', shape: 'rune', work: 'Waking the rune', spots: [[30, 4], [5, 35], [-28, 6], [2, -30], [2, 0]].map(([x, z]): [number, number] => inLand('town', x, z)), rite: 'bolt', inOrder: true },
  { ware: 'weave-quartz', shape: 'quartz', work: 'Gathering quartz', spots: [[3996, 48], [4005, 42], [3995, -23], [4004, -29]] },
  { ware: 'weave-crack', shape: 'rune', work: 'Freezing the crack', spots: [[4024, 5], [3976, 5], [3952, -46]], rite: 'frost' },
  { ware: 'weave-seal', shape: 'rune', work: 'Reading the seal', spots: [[5003, 111], [4995, 88], [5002, 55], [4964, 31]], rite: 'bolt', inOrder: true },
  { ware: 'weave-glass', shape: 'quartz', work: 'Gathering ember glass', spots: [[5032, 38], [5040, 39], [5036, 31]] },
  { ware: 'weave-lamp', shape: 'candle', work: 'Charging the lamp', spots: [[-12, -10], [16, -12], [-16, 27], [16, 28]].map(([x, z]): [number, number] => inLand('town', x, z)), rite: 'bolt' },
  // oath: what its quests work on.
  { ware: 'oath-post', shape: 'post', work: 'Striking the pell', spots: [[13, -89], [16, -94], [18.5, -86.5], [16.5, -85]].map(([x, z]): [number, number] => inLand('town', x, z)), rite: 'bash' },
  { ware: 'oath-watch', shape: 'spot', work: 'Standing watch', spots: [[-3, -101], [2, -36], [-32, -2], [40, -2], [12, 90]].map(([x, z]): [number, number] => inLand('town', x, z)) },
  { ware: 'oath-crate', shape: 'crate', work: 'Lifting the crate', spots: [[-79, -19], [-86.5, -20], [-89.5, -20.5], [-97, -20], [-75, -32.5]].map(([x, z]): [number, number] => inLand('town', x, z)) },
  { ware: 'oath-hold', shape: 'spot', work: 'Holding the narrow place', spots: [[4000, 115], [4000, 74], [4030, 70]], rite: 'guard' },
  { ware: 'oath-straw', shape: 'straw', work: 'Striking the straw men', spots: [[50, -2], [52.1, -4.9], [49.4, -6.4], [46.6, -5], [47.9, -2.1]].map(([x, z]): [number, number] => inLand('road', x, z)), rite: 'whirl' },
  { ware: 'oath-banner', shape: 'banner', work: 'Lifting the banner', spots: [[4941, 2]] },
  { ware: 'oath-evening', shape: 'spot', work: 'Standing watch', spots: [[5, -33], [-29, 1], [37, 2], [20, 30]].map(([x, z]): [number, number] => inLand('town', x, z)) },
  // hush: what its quests work on.
  { ware: 'hush-ear', shape: 'spot', work: 'Listening', spots: [[95.5, 23], [69, -19], [-8, 15]].map(([x, z]): [number, number] => inLand('town', x, z)), rite: 'vanish' },
  { ware: 'hush-drop', shape: 'sack', work: 'Emptying the drop', spots: [[69, 9], [83, 24], [92, 7], [104, 29], [80, -17.5]].map(([x, z]): [number, number] => inLand('town', x, z)) },
  { ware: 'hush-ledger', shape: 'book', work: 'Taking the ledger', spots: [[-11, -98], [-2, -98], [-12, -90], [-1, -90]].map(([x, z]): [number, number] => inLand('town', x, z)), unseen: true },
  { ware: 'hush-pot', shape: 'pot', work: 'Dosing the pot', spots: [[-93, -43], [-99, -38], [-90, -36]].map(([x, z]): [number, number] => inLand('road', x, z)), rite: 'poison' },
  { ware: 'hush-loot', shape: 'sack', work: 'Taking the bundle', spots: [[-101, -44], [-88, -46], [-86, -39], [-97, -31], [-104, -35]].map(([x, z]): [number, number] => inLand('road', x, z)), unseen: true },
  { ware: 'hush-cask', shape: 'cask', work: 'Reading the chalk mark', spots: [[3965, 8], [3974, 0], [3957, -37], [3947, -43]] },
  { ware: 'hush-seal', shape: 'steel', work: 'Taking the seal', spots: [[4006, -113]], unseen: true },
  { ware: 'hush-notice', shape: 'board', work: 'Posting the notice', spots: [[5, -59], [-25, -6], [68.5, 33], [-70, -15]].map(([x, z]): [number, number] => inLand('town', x, z)), needs: 'forged-notices' },
  { ware: 'hush-step', shape: 'spot', work: 'Listening', spots: [[8, 72], [9.5, 88], [13, 93.5], [23, 79]].map(([x, z]): [number, number] => inLand('town', x, z)), rite: 'vanish', inOrder: true },
  { ware: 'hush-lock', shape: 'crate', work: 'Picking the lock', spots: [[4957, 77], [4963, 72], [5042, 77]], needs: 'lockpicks' },
  { ware: 'hush-evening', shape: 'sack', work: 'Emptying the drop', spots: [[8, 80], [18, 86], [30, 87.5], [19.5, 70]].map(([x, z]): [number, number] => inLand('town', x, z)) },
  // isle: what its quests work on.
  { ware: 'isle-crate', shape: 'crate', work: 'Lifting the crate', spots: [[88, 2], [90, 14], [84, 20], [94, 20], [82, -4]].map(([x, z]): [number, number] => inLand('isle', x, z)) },
  { ware: 'isle-grog', shape: 'apple', work: 'Gathering cane and limes', spots: [[16, 2], [28, 4], [30, 14], [20, 18], [12, 12], [24, -4]].map(([x, z]): [number, number] => inLand('isle', x, z)) },
  { ware: 'isle-bottle', shape: 'bottle', work: 'Picking up the bottle', spots: [[-102, 10], [-100, 22], [-98, -4], [-96, -18], [-99, 47], [-91, 55]].map(([x, z]): [number, number] => inLand('isle', x, z)) },
  { ware: 'isle-beacon', shape: 'brazier', work: 'Filling the lamp', spots: [[52, -95], [55, -89], [50, -99]].map(([x, z]): [number, number] => inLand('isle', x, z)), needs: 'lamp-oil' },
  { ware: 'isle-lookout', shape: 'spot', work: 'Looking out to sea', spots: [[-74, -64], [50, 43], [2, 109]].map(([x, z]): [number, number] => inLand('isle', x, z)), needs: 'spyglass' },
  { ware: 'isle-chart', shape: 'chart', work: 'Taking the piece of the chart', spots: [[34, 10], [18, 24], [8, -4], [26, -12]].map(([x, z]): [number, number] => inLand('isle', x, z)) },
  { ware: 'isle-cross', shape: 'spade', work: 'Digging', spots: [[-44, 32], [12, 82], [80, 10]].map(([x, z]): [number, number] => inLand('isle', x, z)), needs: 'spade' },
  { ware: 'isle-cage', shape: 'cage', work: 'Luring the parrot', spots: [[-36, -83], [14, 6], [-46, 6], [2, 70]].map(([x, z]): [number, number] => inLand('isle', x, z)), needs: 'seed-cake' },
  { ware: 'isle-banana', shape: 'apple', work: 'Gathering bananas', spots: [[-6, 64], [16, 64], [22, 78], [-4, 84], [10, 92], [-14, 74]].map(([x, z]): [number, number] => inLand('isle', x, z)) },
  { ware: 'isle-trade', shape: 'idol', work: 'Laying down the bananas', spots: [[22, 10]].map(([x, z]): [number, number] => inLand('isle', x, z)), needs: 'bananas' },
  { ware: 'isle-idol', shape: 'idol', work: 'Taking the idol', spots: [[-50, 74], [-44, 80], [-53.5, 83], [-46, 86]].map(([x, z]): [number, number] => inLand('isle', x, z)) },
  { ware: 'isle-bell', shape: 'bell', work: 'Ringing the bell', spots: [[45, -85], [0.7, -84], [-43.5, -85]].map(([x, z]): [number, number] => inLand('isle', x, z)), inOrder: true },
  { ware: 'isle-cannon', shape: 'cannon', work: 'Loading the cannon', spots: [[-44, -93], [-40, -95.5], [-36, -93]].map(([x, z]): [number, number] => inLand('isle', x, z)), needs: 'powder' },
  { ware: 'isle-pearl', shape: 'quartz', work: 'Gathering a pearl', spots: [[8963, 64], [8971, 59], [9030, 60], [9037, 66], [8966, -17], [8972, -24]] },
  { ware: 'isle-leaf', shape: 'book', work: 'Taking the leaf', spots: [[8995, 47], [8961, 21], [9039, 25], [9028, -25], [9035, -19]] },
  { ware: 'isle-drift', shape: 'drift', work: 'Gathering driftwood', spots: [[60, -76], [93.5, -8], [-60, -78], [-20, 106], [40, 102]].map(([x, z]): [number, number] => inLand('isle', x, z)) },
  // The Sheaflands.
  ...SHEAF_THINGS,
  ...DROVE_THINGS,
  ...SPIRE_THINGS,
  ...FROST_THINGS,
  // Vinegloom and the Sunken Watch.
  ...GLOOM_THINGS,
  ...STAG_THINGS,
  // The Gathering in Pirate Cove.
  ...GATHER_THINGS,
  // The Tangle.
  ...TANGLE_THINGS,
];

/** Treasure chests beyond the glade. */
export const CHESTS_BEYOND: { id: string; x: number; z: number; coins: number; item: string }[] = [
  { id: 'chest-robbers', x: inLand('road', -104, -50)[0], z: -50, coins: 30, item: 'leather-gloves' },
  { id: 'chest-creek', x: inLand('road', 92, 66)[0], z: 66, coins: 22, item: 'healing-draught' },
  { id: 'chest-cellar-brewery', x: CELLARS.inRoom('brewery', 4, -4)[0], z: CELLARS.inRoom('brewery', 4, -4)[1], coins: 45, item: 'leather-belt' },
  { id: 'chest-cellar-bones', x: CELLARS.inRoom('bone-store', -4, -4)[0], z: CELLARS.inRoom('bone-store', -4, -4)[1], coins: 45, item: 'iron-helm' },
  { id: 'chest-barrow-west', x: BARROW.inRoom('west-ward', -3, 0)[0], z: BARROW.inRoom('west-ward', -3, 0)[1], coins: 70, item: 'silver-ring' },
  { id: 'chest-barrow-east', x: BARROW.inRoom('east-ward', 3, 0)[0], z: BARROW.inRoom('east-ward', 3, 0)[1], coins: 70, item: 'amber-amulet' },
  ...SHEAF_CHESTS,
  ...HOLD_CHESTS,
  ...WILDS_CHESTS,
];

// Pirate Cove plants its palms and its jungle by chance (src/isle.ts): it is told where its people stand and where
// its quests' things lie, so that none of them ends up inside a tree.
keepClear([...FOLK.filter((one) => one.zone === 'isle').map((one): [number, number] => [one.x, one.z]), ...THINGS.flatMap((thing) => thing.spots ?? [])].filter(([x]) => Math.abs(x - ISLE_AT) < 400).map(([x, z]): [number, number] => [x - ISLE_AT, z]));

/**
 * People a skill can be worked on for a quest: one of these skills used while standing beside one of them counts
 * for the quest that asks for this ware, each person once. A priest mends them, a mage's Mend eases the lamp-sick,
 * a warrior calls them out with a Taunt, a rogue lifts their purse from out of a Vanish.
 */
export const BESIDE: Record<string, { skills: string[]; whom: string[] }> = {
  'vigil-mended': { skills: ['heal', 'circle'], whom: ['bram', 'joss', 'garrick'] },
  'vigil-fever': { skills: ['heal', 'circle'], whom: ['marek', 'jory', 'kel', 'mirren', 'oona'] },
  'weave-mended': { skills: ['mend'], whom: ['ilse', 'vessa', 'tobin'] },
  'oath-sparred': { skills: ['taunt'], whom: ['pike', 'renna', 'hask'] },
  'hush-purse': { skills: ['vanish'], whom: ['davin', 'orla', 'eirin'] },
  // The humans' lines in Stagwall.
  ...CALLING_BESIDE,
};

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
    id: 'cart', title: 'Raided on the Road', giver: 'bram', turnIn: 'bram', xp: 200, coins: 10, goal: kill('robber', 6, 'robbers defeated'),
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
    id: 'crows', title: 'Crows on the Cargo', giver: 'bram', turnIn: 'bram', xp: 150, coins: 6, goal: kill('crow', 4, 'crows slain'),
    offer: 'And as if robbers were not enough, the crows have found what is left. Big ones, mean eyes. They roost just north-west of here and come down the moment I turn my back.\n\nChase off four and the rest will think again.',
    waiting: 'The crows roost north-west of the cart.',
    check: 'Are those crows gone?',
    thanks: 'Quiet at last. I could almost enjoy sitting by a broken cart in the dusk.',
  },
  {
    id: 'boars', title: 'Tusks in the Turnips', giver: 'sela', turnIn: 'sela', xp: 210, coins: 10, goal: kill('boar', 5, 'boars slain'),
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
    offer: 'If you are walking on to Amberford anyway: take this pie to Hulda Kettleby at the Golden Kettle. She has been asking since harvest, and I have been promising since harvest.\n\nThere is a second one for you. Do not mix them up, hers has the lattice.',
    waiting: 'Hulda Kettleby keeps the Golden Kettle, the inn on the square in Amberford.',
    check: 'Is that a Hollowheel pie I smell?',
    thanks: 'Sela Hollowheel finally remembered! Oh, it is still warm. Bless that woman and bless your feet.',
  },
  {
    id: 'mud', title: 'Mud in the Nets', giver: 'joss', turnIn: 'joss', xp: 190, coins: 8, goal: kill('mudling', 4, 'mudlings slain'),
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
    id: 'howling', title: 'The Howling', giver: 'ysolde', turnIn: 'ysolde', after: 'candles', xp: 230, coins: 10, goal: kill('wolf', 6, 'wolves slain'), rewards: ['hooded-cloak', 'amber-amulet'],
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
    id: 'clear-road', title: 'Clear the Road', giver: 'roderic', turnIn: 'roderic', after: 'notices', xp: 280, coins: 16, goal: kill('robber', 8, 'robbers defeated'), rewards: ['iron-helm', 'iron-gauntlets', 'leather-boots'],
    offer: 'I cannot spare a patrol, but I can pay one good pair of hands. Go back up the road and break that robbers\' camp properly. Eight of them, and I want them to remember it.',
    waiting: "The robbers' camp lies west of the Willow Road, near its north end.",
    check: 'Is the camp broken?',
    thanks: 'That is Watch work, done better than the Watch. Take your pick from the armoury.',
  },
  {
    id: 'gate-crows', title: 'Crows over the Gate', giver: 'pike', turnIn: 'pike', xp: 150, coins: 6, goal: kill('crow', 5, 'crows slain'),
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
    id: 'fangs', title: 'A Fang for a Hilt', giver: 'kest', turnIn: 'kest', xp: 220, coins: 10, goal: kill('wolf', 5, 'wolves slain'), rewards: ['iron-axe', 'iron-dagger', 'iron-mace', 'oak-staff'],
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
    id: 'riverbank', title: 'Trouble Upstream', giver: 'marek', turnIn: 'marek', xp: 190, coins: 8, goal: kill('mudling', 5, 'mudlings slain'),
    offer: 'Old Joss sends word the creek is full of mudlings, and what is in the creek today is in my river tomorrow. Go and thin them out before they come downstream. Five should do it.',
    waiting: 'The mudlings sit on the bank of the creek, on the Willow Road.',
    check: 'Mudlings?',
    thanks: 'Good. The river is trouble enough without lumps that bite.',
  },
  // The long chain, part two: the cellars.
  {
    id: 'dimming', title: 'The Dimming', giver: 'alda', turnIn: 'hulda', after: 'letter', xp: 160, coins: 6,
    offer: 'I have read the ledgers. The last time the lamps burned low like this, the entry reads: "trouble under the Kettle". Nothing more. My predecessors were not writers.\n\nThe Kettle is the inn across the square. Ask Hulda Kettleby what is under it. She will say "nothing". Ask again.',
    waiting: 'Hulda Kettleby keeps the Golden Kettle, across the square from the Town Hall.',
    check: 'The magistrate sent you? About the cellar?',
    thanks: 'Nothing is under the Kettle! ...Fine. Something is under the Kettle. It started with scratching, then the casks went missing, then Mott went down for the red on Tuesday and has not come up.\n\nThe stairs are by the side door. I am not going down there.',
  },
  {
    id: 'cellar-rats', title: 'Something in the Cellar', giver: 'hulda', turnIn: 'mott', after: 'dimming', xp: 260, coins: 12, goal: kill('rat', 8, 'cellar rats slain'),
    offer: 'Take the stairs by the side door, the stone arch. Find Mott, he will be hiding by the bottom step if he has any sense.\n\nAnd whatever is scratching down there: I want eight fewer of it.',
    waiting: 'The cellar stairs are under the stone arch beside the Golden Kettle. The rats are in the first rooms.',
    check: 'You are not a rat. Thank the stars. Are they gone?',
    thanks: 'Eight? There were eight? I counted three before I shut my eyes. Listen: these cellars go on far further than Hulda thinks. Somebody dug them out. Or something.',
  },
  {
    id: 'cellar-sludge', title: 'Sludge in the Cistern', giver: 'mott', turnIn: 'mott', after: 'cellar-rats', xp: 280, coins: 12, goal: kill('sludge', 6, 'sludges slain'),
    offer: 'The cistern is past the tap room. It used to hold rainwater. Now it holds things that hold you back. Six of them, if you can, and do not let them corner you.',
    waiting: 'The sludges sit in the cistern and the flooded hall beyond it.',
    check: 'Is the cistern clear?',
    thanks: 'I can hear water again instead of gurgling. That is better. That is a bit better.',
  },
  {
    id: 'cellar-bats', title: 'Bats in the Vault', giver: 'mott', turnIn: 'mott', after: 'cellar-rats', xp: 280, coins: 12, goal: kill('bat', 8, 'bats slain'),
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
  // The way into the trades (Antonia, 2026-12-29): Tobin sends a newcomer round the three quarters where the
  // trades are taught, each stop says who teaches what there, and at the end the scribe reads out the rule that
  // only two trades may be held (cooking and fishing aside) and asks for the choice. The choosing itself happens
  // at the teachers; `CHOSEN` is told by the trades (src/trades.ts). They stand before the teachers' own tasks,
  // so that whoever hands one in is offered the next stop of the round first and not that teacher's task.
  {
    id: 'trades-round', title: 'Everybody Works', giver: 'tobin', turnIn: 'dorn', level: 15, xp: 120,
    offer: 'Look at you: seen the road, seen the cellars, and still two idle hands. In Amberford that is nearly a crime.\n\nEverybody here makes something, and most of them will teach you. But nobody learns everything, so hear them out before you choose. Start on the Makers\' Bank, over the west bridge. Ask for Dorn at the forge and tell him Tobin sent you. He owes me for a run of nails.',
    waiting: 'Dorn Ashhammer stands by the forge on the Makers\' Bank, over the west bridge from the Fountain Isle.',
    check: 'Tobin sent you?',
    thanks: 'Tobin sent you. Of course he did, the boy sends me everyone.\n\nRight. This is the Makers\' Bank, and here is who does what. I smith: bars from ore, blades and shields from bars, all of it at this forge. Grum by the Miners\' Lodge digs the ore, and you will want a pick from Odalys before you ask him. Tessa takes the hides off what you hunt, Bodo cures them on his rack and sews leather. Corin cuts the stones that come out of the veins, and Tamsin builds things that tick out of my copper.\n\nMiner and smith go well together. So do skinner and tanner. But do not choose yet: hear the other bank first.',
  },
  {
    id: 'trades-market', title: 'The Other Bank', giver: 'dorn', turnIn: 'nira', after: 'trades-round', level: 15, xp: 120,
    offer: 'Go back over the island and take the east bridge to the Market Bank. Softer work over there, and better smells. Ask for Nira, the weaver. The loom stands north of the herb garden.',
    waiting: 'Nira Spindle stands at the loom on the Market Bank, over the east bridge and north of the Herb Garden.',
    check: 'Dorn sent you? You still have both eyebrows. Good.',
    thanks: 'From Dorn? Then you have heard the loud half of town. This is the quiet half.\n\nI weave and sew: linen you take off robbers when you search them, silk off the spiders once your hands are good enough. Lin knows every herb that grows, and Zerah next door brews them into tonics. Both take pupils, and both put a pupil to work at once. And Pim at the bakery will teach anyone to cook, at any fire.\n\nCooking is one of the two that everybody may learn on top. The other is fishing. For everything else there is a rule, and the scribe keeps it.',
  },
  {
    id: 'trades-isle', title: 'The First Page of the Ledger', giver: 'nira', turnIn: 'syla', after: 'trades-market', level: 15, xp: 120,
    offer: 'Go to the Fountain Isle and ask Syla Quill at the Scriptorium for the rule. She will tell you about the island\'s own trades too. They work with their heads over there. It shows.',
    waiting: 'Syla Quill stands at her writing desk in front of the Scriptorium, on the Fountain Isle.',
    check: 'You have come about the ledger?',
    thanks: 'The weaver sent you for the rule. You shall have it, but first the rest, so that the list is complete.\n\nHere on the island I press ink and write scrolls: a ward or a blessing that you read once. Vesper binds runes into what you wear, and gets her dust by unbinding old gear. Lume, the scholar, digs up what the ground has kept: buy her trowel and look for the pegged trenches along the Willow Road.\n\nTwo more live elsewhere. Maud, by the gate watch, dresses wounds and will show you how to roll a bandage. Marek, down at the Fishers\' Shore, teaches the rod.\n\nThat is all fifteen. Now the rule.',
  },
  {
    id: 'trades-choice', title: 'Two Trades, No More', giver: 'syla', turnIn: 'tobin', after: 'trades-isle', level: 15, xp: 320, coins: 20, goal: { ware: CHOSEN, count: 2, label: 'trades chosen' }, warning: TWO_TRADES,
    offer: 'This is the town\'s rule, written on the first page of my ledger:\n\nNobody holds more than two trades at a time. Cooking and fishing do not count: anyone may learn those on top.\n\nSo choose with care. Take two that feed each other, one that gathers and one that makes something of it: mining and smithing, skinning and leatherworking, herbs and potions.\n\nIf you choose badly, you can give a trade up in your Trades window and take another. But everything you learned in it is gone, and its teacher starts you at the beginning.\n\nGo to the teachers and choose your two. Then tell Tobin: he has a wager running on you.',
    waiting: 'Learn two trades from their teachers in Amberford. Cooking and fishing do not count. The Trades window (K) says where each teacher stands and what it takes to begin.',
    check: 'Well? Which two? No, do not tell me. Let me guess.',
    thanks: 'Ha! I said so. I said so to Pim, and now Pim owes me a bun.\n\nHere, your share of the winnings. And when you have made something worth selling, remember who knows everybody.',
  },
  // The trades: one first task from every teacher.
  {
    id: 'trade-mining', title: 'First Strike', giver: 'grum', turnIn: 'grum', trade: 'mining', level: 15, xp: 220, coins: 10, goal: { ware: 'got:copper-ore', count: 6, label: 'copper ore mined' },
    offer: 'So you are a miner now. Then mine. Buy a pick from Odalys and find the copper veins: reddish rock, out on the Willow Road and in the corners of town. Bring up six lumps and we will talk.',
    waiting: 'Carry a pick and break copper ore from the reddish veins on the Willow Road and around Amberford.',
    check: 'Any copper?',
    thanks: 'Six lumps, and you still have all your fingers. You will do.',
  },
  {
    id: 'trade-smithing', title: 'Nails for the Watch', giver: 'dorn', turnIn: 'dorn', trade: 'smithing', level: 15, xp: 240, coins: 12, goal: { ware: 'made:copper-bar', count: 3, label: 'copper bars smelted' }, gift: 'iron-mace',
    offer: 'Smithing starts with a bar. You have the trade now, so buy copper ore from Brin Cinder and smelt me three copper bars at my forge. The Watch needs nails, and nails need copper I do not have to dig myself.',
    waiting: 'Smelt three copper bars from copper ore at the forge beside Dorn: click the forge and your Trades window opens there. A bar takes two lumps of ore.',
    check: 'Bars?',
    thanks: 'Square, clean, no slag. That is a smith\'s bar. Here, one of my own. Mind your thumbs.',
  },
  // The seven trades that came later: one first task from each of their teachers too.
  {
    id: 'trade-tailoring', title: 'A Bolt to Begin With', giver: 'nira', turnIn: 'nira', trade: 'tailoring', level: 15, xp: 240, coins: 12, goal: { ware: 'made:linen-bolt', count: 3, label: 'bolts of linen woven' }, gift: 'linen-sash',
    offer: 'Thread is patience you can hold. You are my pupil now, so search the robbers on the Willow Road once they have stopped objecting: their shirts are poor, but the linen is honest. Two scraps make a bolt. Weave me three.',
    waiting: 'Take linen scraps from fallen robbers when you search them, and weave three bolts of linen at the loom beside Nira.',
    check: 'Let me feel the weave.',
    thanks: 'Tight, even, and only one thumb in it. That will do. Here, I sewed this one on a slow afternoon.',
  },
  {
    id: 'trade-bandaging', title: 'Clean Linen', giver: 'maud', turnIn: 'maud', trade: 'bandaging', level: 15, xp: 220, coins: 10, goal: { ware: 'made:linen-bandage', count: 4, label: 'linen bandages rolled' },
    offer: 'The Watch comes back from the road with more holes in it every week, and I have two hands. Now there are four. Take the linen off the robbers that made the holes, and roll me four bandages.',
    waiting: 'Take linen scraps from fallen robbers when you search them, and roll four linen bandages.',
    check: 'Bandages? Show me the rolls.',
    thanks: 'Tight and clean. Keep a few in your own bag. You will thank me, and you will not have the breath to say so.',
  },
  {
    id: 'trade-gemcutting', title: 'The First Cut', giver: 'corin', turnIn: 'corin', trade: 'gemcutting', level: 15, xp: 240, coins: 12, goal: { ware: 'made:moonstone', count: 2, label: 'moonstones cut' }, gift: 'copper-band',
    offer: 'Your first stones, then. Rough moonstone comes out of the copper veins now and then, if you mine, and I sell a few to those who do not. Cut me two, and do not sneeze.',
    waiting: 'Cut two rough moonstones at the bench beside Corin. They come out of copper veins now and then, and Corin sells them.',
    check: 'Hold them to the lamp.',
    thanks: 'Look at that. It was a pebble this morning. Take this band, it is waiting for a stone of your own.',
  },
  {
    id: 'trade-runebinding', title: 'Dust to Begin With', giver: 'vesper', turnIn: 'vesper', trade: 'runebinding', level: 15, xp: 240, coins: 12, goal: { ware: 'unbound', count: 2, label: 'pieces of gear unbound' },
    offer: 'Before you bind, you unbind. Take two things you no longer wear, a sash, an old pair of gloves, and unbind them in your Trades window. What is left is glimmer dust, and a little regret.',
    waiting: 'Unbind two pieces of gear from your bag in the Trades window (K).',
    check: 'Do your fingers still tingle?',
    thanks: 'Good. That tingle is the light looking for somewhere to go. Three pinches of dust make your first rune.',
  },
  {
    id: 'trade-scribing', title: 'Ink Before Words', giver: 'syla', turnIn: 'syla', trade: 'scribing', level: 15, xp: 220, coins: 10, goal: { ware: 'made:leaf-ink', count: 2, label: 'vials of leaf ink pressed' }, gift: 'parchment',
    offer: 'A scribe who buys her ink is only a customer. Press silverleaf into a vial, Lin sells the leaves if you do not pick your own, and bring me two vials of leaf ink.',
    waiting: 'Press two vials of leaf ink from silverleaf and empty vials at the writing desk beside Syla.',
    check: 'Is it dark enough to read by?',
    thanks: 'It runs a little, but so did mine. Here is a sheet. Write something worth the ink.',
  },
  {
    id: 'trade-tinkering', title: 'Teeth for a Wheel', giver: 'tamsin', turnIn: 'tamsin', trade: 'tinkering', level: 15, xp: 240, coins: 12, goal: { ware: 'made:copper-cog', count: 3, label: 'copper cogs cut' }, gift: 'spring-snare',
    offer: 'Everything I build starts with a cog. Buy copper bars from me and cut me three cogs. Count the teeth twice.',
    waiting: 'Cut three copper cogs from copper bars at the bench beside Tamsin.',
    check: 'Do they turn?',
    thanks: 'They turn, and in the same direction. Better than my first. Take this snare, and mind which end you hold.',
  },
  {
    id: 'trade-delving', title: 'What the Ground Kept', giver: 'lume', turnIn: 'lume', trade: 'delving', level: 15, xp: 260, coins: 12, goal: { ware: 'got:relic-shard', count: 5, label: 'relic shards dug up' },
    offer: 'This land was lived in long before Amberford, and the ground has kept the pieces. You know how to look now. Take a trowel, and search along the Willow Road for turned earth with pegs and a cord round it. Bring me five shards.',
    waiting: 'Carry a trowel and dig at the marked sites along the Willow Road.',
    check: 'What did the ground give up?',
    thanks: 'Glazed on the inside, do you see? Somebody ate their supper out of this a thousand years ago. Four shards make an urn again, if you are patient.',
  },
  // Herbs and potions are taught like every trade, by Lin and by Zerah, from level 15. These are the tasks they
  // set whoever has learned from them (until 2026-12-29 the trade was only handed over at the end of them).
  // "First, the Leaves" asks for herbs picked, so it is a herbalist's; the alchemist's row begins with her own
  // first task, `trade-alchemy`.
  {
    id: 'herb-beds', title: 'Snouts in the Silverleaf', giver: 'lin', turnIn: 'lin', trade: 'herbalism', level: 15, xp: 240, coins: 10, goal: kill('boar', 5, 'boars slain'),
    offer: "So you are my pupil now. Good. Most who want the herbs pull a plant up by the neck and call it picking.\n\nYour first lesson is not picking. It is looking after. The boars on the Willow Road are rooting up every silverleaf bed between here and the glade. Drive off five of them, and then we will talk about leaves.",
    waiting: 'The boars root about the turnip field on the Willow Road.',
    check: 'Are my beds safe?',
    thanks: 'Five fewer snouts in the silverleaf. The meadow thanks you, in its quiet way. That was the easy part.',
  },
  {
    id: 'herb-bulbs', title: 'Moon Bulbs', giver: 'lin', turnIn: 'zerah', after: 'herb-beds', trade: 'herbalism', level: 15, xp: 260, coins: 10, goal: { ware: 'moon-bulb', count: 6, label: 'moon bulbs dug up' },
    offer: "Now the patient part. Moon bulbs sit in the meadow by the hare field, on the Willow Road. You will not see a flower. You will see a pale tip, no bigger than a thumbnail.\n\nDig six of them out, with your hands and all the way down, and carry them to Zerah Vialwright. She ordered them a month ago and has been unbearable ever since.",
    waiting: 'The moon bulbs show as pale tips in the meadow by the hare field, on the Willow Road. Take six to Zerah Vialwright, the alchemist.',
    check: 'Bulbs? From Lin? Finally. Show me the roots.',
    thanks: 'Whole. Every one of them whole, with the hair roots on. Do you know how often that happens? It does not happen.\n\nGo back and tell Lin Greenfinger that I said so. She will know what it means.',
  },
  {
    id: 'herb-word', title: "The Alchemist's Word", giver: 'zerah', turnIn: 'lin', after: 'herb-bulbs', trade: 'herbalism', level: 15, xp: 300, coins: 12,
    offer: 'Tell Lin: six out of six. And tell her that if she does not keep you on, I shall take you myself, and I shall teach you badly, and it will be her fault.',
    waiting: 'Lin Greenfinger keeps the herb garden on the east side of the market street.',
    check: 'Well? What did the impossible woman say?',
    thanks: "Six out of six. She has never said that about mine.\n\nThen you are past the beginner's bench. Give me your hands. Here: this is silverleaf, and this is where you cut. Above the second leaf, so that it grows back. Duskbloom you take at dusk or in the dark, never in sunlight. And you always leave the root.\n\nThat is all of it, and it will take you years. Now you are a herbalist in more than name.",
  },
  {
    id: 'brew-leaves', title: 'First, the Leaves', giver: 'zerah', turnIn: 'zerah', after: 'herb-word', trade: 'herbalism', level: 15, xp: 260, coins: 10, goal: { ware: 'got:silverleaf', count: 8, label: 'silverleaf picked' },
    offer: "So Lin took you on. Good. I only buy from people who can tell a leaf from a weed.\n\nEvery potion starts with a leaf. Eight sprigs of silverleaf, picked by you, today. Not bought.",
    waiting: 'Pick eight sprigs of silverleaf in the meadows of the Willow Road and around Amberford.',
    check: 'Leaves?',
    thanks: 'Fresh, and cut above the second leaf. She did teach you. Put them in the cold jar.',
  },
  {
    id: 'brew-sludge', title: 'What Makes It Stick', giver: 'zerah', turnIn: 'zerah', after: 'trade-alchemy', trade: 'alchemy', level: 15, xp: 320, coins: 14, goal: kill('sludge', 4, 'sludges rendered down'),
    offer: 'A leaf in water is tea, and yours were not much more. What turns it into a real tonic is the binder, and the best binder in Amberford is crawling about under the Golden Kettle.\n\nSludges. In the cistern, down in the cellars. Four of them will fill my jar. Do not get any on you. If you do, do not come in.',
    waiting: 'The sludges sit in the cistern and the flooded hall, in the cellars under the Golden Kettle.',
    check: 'Stand there. Not on the rug. Did you get it?',
    thanks: 'Grey, cold and perfectly revolting. Exactly right. Now watch, and do not touch anything.',
  },
  {
    id: 'brew-taste', title: 'The Taste Test', giver: 'zerah', turnIn: 'hulda', after: 'brew-sludge', trade: 'alchemy', level: 15, xp: 200, coins: 8,
    offer: 'There. The first proper tonic you have helped to make. I never drink my own work, and I certainly do not drink a pupil\'s.\n\nHulda Kettleby has a head like a boulder and an honest tongue. Take it to her at the Golden Kettle and have her taste it.',
    waiting: 'Hulda Kettleby keeps the Golden Kettle, the inn of Amberford.',
    check: 'From Zerah? And I am to drink it? The last one turned my tongue blue for a week.',
    thanks: 'Hm. Hmm! That is... good. My knee has stopped aching. My knee has ached since the flood year.\n\nGo and tell her. And tell her I want a crate of it.',
  },
  {
    id: 'brew-verdict', title: "Hulda's Verdict", giver: 'hulda', turnIn: 'zerah', after: 'brew-taste', trade: 'alchemy', level: 15, xp: 340, coins: 14, gift: 'empty-vial',
    offer: 'Tell Zerah it works, tell her nothing turned blue, and tell her the Kettle will take a crate. That last one will please her more than she lets on.',
    waiting: 'Zerah Vialwright keeps the alchemist\'s house on the east side of the market street.',
    check: 'She drank it? And?',
    thanks: "A crate. She wants a crate.\n\nThen you had better learn to do it without me standing over you. The still, the cold jar, the binder. One leaf to a vial, and you take it off the flame the moment it clears, not a breath later.\n\nHere is a vial for the first of them. Now you are an alchemist in more than name. Try not to burn down my street.",
  },
  {
    id: 'trade-herbs', title: 'Greens for Lin', giver: 'lin', turnIn: 'lin', after: 'herb-word', trade: 'herbalism', level: 15, xp: 220, coins: 10, goal: { ware: 'got:silverleaf', count: 6, label: 'silverleaf picked' },
    offer: 'Now you may call yourself a herbalist, so be one. Silverleaf grows wherever the grass is left alone: the meadows of the road, the edges of town. Bring six sprigs. Above the second leaf, remember.',
    waiting: 'Pick silverleaf in the meadows of the Willow Road and around Amberford.',
    check: 'Silverleaf?',
    thanks: 'Lovely. And you left the roots in! Somebody listened.',
  },
  {
    id: 'trade-alchemy', title: 'A Tonic that Works', giver: 'zerah', turnIn: 'zerah', trade: 'alchemy', level: 15, xp: 240, coins: 12, goal: { ware: 'made:glade-tonic', count: 2, label: 'glade tonics brewed' }, gift: 'healing-draught',
    offer: 'Anybody can boil a leaf. An alchemist knows when to stop. Take silverleaf and a vial, and brew me two glade tonics that do not explode.',
    waiting: 'Brew two glade tonics at the bench beside Zerah: each takes one silverleaf (Lin Greenfinger next door sells it) and one empty vial (Zerah sells them).',
    check: 'Tonics? Intact?',
    thanks: 'Clear, green and entirely unexploded. I am almost disappointed.',
  },
  {
    id: 'trade-skinning', title: 'Clean Cuts', giver: 'tessa', turnIn: 'tessa', trade: 'skinning', level: 15, xp: 220, coins: 10, goal: { ware: 'got:light-hide', count: 5, label: 'light hides skinned' },
    offer: 'You know the knife now, so buy one from Odalys and go and practise on the road: wolves, boars, stags, hares. Once a beast is down and searched, skin it. Five hides, and no holes.',
    waiting: 'Carry a knife and skin beasts on the Willow Road once they have fallen.',
    check: 'Hides?',
    thanks: 'One hole. I will allow one hole. You have the hands for it.',
  },
  {
    id: 'trade-leather', title: 'A Proper Pair', giver: 'bodo', turnIn: 'bodo', trade: 'leatherworking', skill: 10, level: 15, xp: 240, coins: 12, goal: { ware: 'made:hide-wraps', count: 1, label: 'hide wraps made' },
    offer: 'Hides are not leather until somebody patient has been at them. Cure your hides, and make me a pair of hide wraps. If they fit, you may keep them.',
    waiting: 'Cure light hides into leather and make a pair of hide wraps at the rack beside Bodo.',
    check: 'Wraps?',
    thanks: 'They fit. They even match. Keep them, and keep at it.',
  },
  {
    id: 'trade-fishing', title: 'First Catch', giver: 'marek', turnIn: 'marek', trade: 'fishing', level: 15, xp: 220, coins: 10, goal: { ware: 'caught', count: 5, label: 'fish caught' },
    offer: 'You know the cast now, so buy a rod. Then stand at the water, on my river or at the creek up the road, and wait for the second tug. Five fish.',
    waiting: 'Carry a rod and fish at any water: stand at the bank and use the rod from your bag.',
    check: 'Any bites?',
    thanks: 'Five! And none of them a boot. Joss will be jealous.',
  },
  {
    id: 'trade-cooking', title: 'Supper Sorted', giver: 'pim', turnIn: 'pim', trade: 'cooking', level: 15, xp: 240, coins: 12, goal: { ware: 'cooked', count: 4, label: 'meals cooked' },
    offer: 'Cooking! The only trade you can eat. Bring meat or fish, and cook four meals. Anything. Surprise me. Do not poison me.',
    waiting: 'Cook four meals from meat or fish at the fire by the bakery.',
    check: 'Is that supper I smell?',
    thanks: 'Edible! Better than edible. You may stay.',
  },
  {
    id: 'trade-iron', title: 'Iron for the Gate', giver: 'grum', turnIn: 'dorn', after: 'trade-mining', trade: 'mining', skill: 25, level: 15, xp: 280, coins: 14, goal: { ware: 'got:iron-ore', count: 5, label: 'iron ore mined' },
    offer: 'Copper is for learning. Iron is for earning, and it does not give to a green hand: stay with the copper until your mining stands at 25. Then there are dark veins in the cellars under the Kettle, in the rooms past the rats. Five lumps, straight to Dorn at the smithy. The town gate wants new hinges.',
    waiting: 'Break five lumps of iron ore from the dark veins in the Sunken Cellars and take them to Dorn Ashhammer. Iron needs Mining 25: mine copper until then. The veins lie in the rooms beyond the rats.',
    check: 'Iron? From Grum?',
    thanks: 'Good dark ore. The gate will hang straight for another hundred years.',
  },
  {
    id: 'trade-blades', title: 'Blades for the Watch', giver: 'dorn', turnIn: 'roderic', after: 'trade-smithing', trade: 'smithing', skill: 35, level: 15, xp: 320, coins: 20, goal: { ware: 'made:iron-sword', count: 2, label: 'iron swords forged' },
    offer: 'Captain Stane has twelve watchmen and nine swords. Forge two iron swords and take them to him yourself. A smith should see where the work ends up.',
    waiting: 'Forge two iron swords from iron bars at the forge beside Dorn and take them to Captain Stane.',
    check: 'Swords? From the smithy?',
    thanks: 'Straight and sharp. Eleven swords for twelve watchmen. We are nearly an army.',
  },
  {
    id: 'trade-feast', title: 'A Feast for the Kettle', giver: 'pim', turnIn: 'hulda', after: 'trade-cooking', trade: 'cooking', skill: 20, level: 15, xp: 300, coins: 16, goal: { ware: 'made:fish-stew', count: 3, label: 'fish stews cooked' },
    offer: 'Hulda says her stew is the best on the river. Hulda is wrong: mine is, and you are going to prove it. Three fish stews, made by my pupil, on her counter.',
    waiting: 'Cook three fish stews at a fire or at the inn\'s hearth and take them to Hulda Kettleby.',
    check: 'Stew? From Pim\'s kitchen?',
    thanks: 'Hmph. It is good. It is very good. Do not tell Pim I said so.',
  },
  {
    id: 'trade-draughts', title: 'Draughts for the Deep', giver: 'zerah', turnIn: 'zerah', after: 'trade-alchemy', trade: 'alchemy', skill: 25, level: 15, xp: 300, coins: 16, goal: { ware: 'made:healing-draught', count: 3, label: 'healing draughts brewed' },
    offer: 'Whoever goes down into that barrow will want something stronger than a tonic. Duskbloom grows where the light is thin. Brew three healing draughts.',
    waiting: 'Brew three healing draughts from duskbloom, silverleaf and empty vials at the bench beside Zerah.',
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
  // The priest's own line, from level 10: the Keepers of the Small Lights. Only a priest is offered it. Its tasks
  // lean on what a priest can do and nobody else: a Blessing cast at a place (`rite` in THINGS), a Heal cast beside
  // someone who is hurt (`MENDING`). It ends with a trial at the Unlit Shrine, the last Keeper's crosier, and a
  // round that is walked again every evening.
  {
    id: 'vigil-call', title: 'A Candle Meant for You', giver: 'ysolde', turnIn: 'ysolde', calling: 2, level: 10, xp: 420, coins: 8, goal: { ware: 'vigil-flame', count: 1, label: 'vigil candle lit' },
    offer: 'Wait. Let me look at your hands.\n\nI thought so. You mend with them. There is a warmth in a healer\'s hands that the rest of us never quite manage, and I have not felt it in a visitor for a long time.\n\nThere was an order once, the Keepers of the Small Lights. They carried no great fire. They kept candles burning where people were afraid: at crossroads, at sickbeds, at graves. I am the last who knows their rites, and I am too old to walk them.\n\nBeside the shrine stands the vigil candle. It has been dark since my teacher died. Light it, if it will take a flame from you. It never would from me.',
    waiting: 'The vigil candle stands just beside the shrine. Put your hand to the wick.',
    check: 'Did it take?',
    thanks: 'It burns. Thirty years dark, and it burns for a stranger.\n\nThen it is true, and I am not just an old woman telling herself stories. The Small Lights have a keeper again, or the beginning of one. Sit a moment. There is a great deal I have to teach you, and less time than I would like.',
  },
  {
    id: 'vigil-names', title: 'The Names on the Stones', giver: 'ysolde', turnIn: 'ysolde', calling: 2, after: 'vigil-call', xp: 480, coins: 8, goal: { ware: 'vigil-cairn', count: 3, label: 'graves blessed' },
    offer: 'The first rite is the plainest, and the hardest to do well.\n\nThree travellers lie buried along this road. No family ever came for them, so the Keepers took them as their own: a wagoner who froze by the ford, a girl the fever took, a watchman nobody could name. Their stones stand by the wayside.\n\nGo to each. Do not light anything, do not say anything clever. Stand close and give them your Blessing, the same one you would give the living. A blessing spoken over the forgotten is the whole of what we are.',
    waiting: 'Three grave stones stand close by the road, one in the north, one in the middle, one in the south. Stand at each and cast your Blessing there.',
    check: 'Did you stand with all three?',
    thanks: 'You felt it, did you not? How still it goes for a breath, as if somebody had been waiting to be spoken to.\n\nMost people think a blessing is something you hand over, like a coin. It is not. It is something you keep someone company with.',
  },
  {
    id: 'vigil-mend', title: 'Hands that Mend', giver: 'ysolde', turnIn: 'ysolde', calling: 2, after: 'vigil-names', xp: 520, coins: 10, goal: { ware: 'vigil-mended', count: 3, label: 'stubborn people mended' },
    offer: 'Now the living, who are a good deal less patient than the dead.\n\nThis road has been hard on its people. Bram the wagoner took a robber\'s cudgel across the ribs and will not admit it. Old Joss by the creek was bitten by something in the mud and wraps it in a rag. And Garrick the hunter limps and says it is the weather.\n\nNone of them will come to me. Proud, every one. So you will go to them. Stand by each and mend them with your own art, whether they thank you or not. Mostly they will not.',
    waiting: 'Bram sits by his cart in the north, Old Joss at the creek in the east, Garrick at his camp in the south-west. Stand beside each and cast Heal.',
    check: 'Three stubborn people. Are they whole?',
    thanks: 'Bram sent a boy with a jar of honey and no message. That is as close to thanks as that man gets.\n\nRemember how that felt. You did not mend them to be thanked. A Keeper who needs thanking burns out in a winter.',
  },
  {
    id: 'vigil-ember', title: 'An Ember for Amberford', giver: 'ysolde', turnIn: 'aldous', calling: 2, after: 'vigil-mend', xp: 300, coins: 6,
    offer: 'You have the first rites. The rest I cannot give you, because the rest was never mine.\n\nThe Keepers had two houses: this shrine on the road, and a chapel in Amberford. Brother Aldous keeps the chapel now. He is a kind man and a lazy one, and he has let himself forget what his own house was built for.\n\nTake an ember from the vigil candle. Carry it to him and set it in his hands. He will know what it is. If he pretends not to, stand there until he stops pretending.',
    waiting: 'Brother Aldous keeps the little shrine on Amberford\'s north bank, not far inside the gate.',
    check: 'Peace, friend. What is that you are carrying so carefully?',
    thanks: 'Is that from the road shrine? From the vigil candle?\n\nIt has not burned since before I took my vows. I was told it never would again, and I confess I found that restful. An order that is finished asks very little of a man.\n\nWell. Ysolde always did know how to ruin a quiet life. Come in. If the Small Lights are lit again, I had better remember where I put everything.',
  },
  {
    id: 'vigil-book', title: 'The Book of Small Lights', giver: 'aldous', turnIn: 'aldous', calling: 2, after: 'vigil-ember', level: 11, xp: 600, coins: 10, goal: { ware: 'vigil-page', count: 6, label: 'leaves of the book found' },
    offer: 'The order kept one book. Not a holy book: a working one. Every Keeper wrote down what they had learned at a bedside or a graveside, so the next one need not learn it the hard way.\n\nWhen the order faded, my old master was afraid the book would be thrown out with the chapel\'s rubbish. So he unbound it and hid the leaves about the Fountain Isle, where people would walk past them every day and never look. He thought that was very funny.\n\nSix leaves. Tucked behind stones, under benches, in the places people hurry through. Find them, and we will have our memory back.',
    waiting: 'Six leaves of the book are hidden on the Fountain Isle: round the square, by the Town Hall, near the inn and towards the bridges.',
    check: 'How many leaves did the old joker leave us?',
    thanks: 'All six. Look: his hand, and hers before him, and a dozen hands before that. "For a fever in children: cool cloths, and stay." "For the dying: do not talk so much."\n\nIt is not a grand book. It is a true one. Read it tonight. It is yours as much as anybody\'s now.',
  },
  {
    id: 'vigil-lamps', title: 'Light on the Water', giver: 'aldous', turnIn: 'aldous', calling: 2, after: 'vigil-book', xp: 600, coins: 10, goal: { ware: 'vigil-lamp', count: 4, label: 'bridge lights blessed' },
    offer: 'Here is a leaf in my master\'s hand: "The four small lights at the isle\'s bridge heads are ours. The lamplighter trims them. We bless them, so that nobody crossing water at night crosses alone."\n\nNobody has blessed them in my lifetime. Ilse lights them every evening and they burn well enough, but people do hurry over the bridges after dark, have you noticed? As if something were missing from the light.\n\nGo to each of the four and give it your Blessing. Then stand a while and watch people cross.',
    waiting: 'The four small lights stand on the isle at its bridge heads: north, west, east, and at the footbridge in the south. Cast your Blessing at each.',
    check: 'Did you watch them cross?',
    thanks: 'They slow down. I saw it from here: a woman with a basket stopped in the middle of the west bridge and just looked at the water. Nobody has stopped on that bridge in years.\n\nIt is the same lamp and the same oil. That is the part I never could explain to the council.',
  },
  {
    id: 'vigil-fever', title: 'The Fever on the Shore', giver: 'aldous', turnIn: 'aldous', calling: 2, after: 'vigil-lamps', level: 12, xp: 700, coins: 14, goal: { ware: 'vigil-fever', count: 3, label: 'fishers mended' }, rewards: ['hooded-cloak', 'amber-amulet'],
    offer: 'Now I need you, and not for a lesson.\n\nThere is a fever on the Fishers\' Shore. It came up off the river with the damp and it has gone through the huts in a week. They are proud people down there and they have told nobody, but Oona\'s stall has been shut three days and Marek was seen holding on to a post.\n\nThe book says: "cool cloths, and stay." You can do better than cloths. Go down to the shore, stand with the sick, and mend three of them. And stay a little, afterwards. That part matters more than you would think.',
    waiting: 'The fishers live on the shore south of the lake: Marek, Jory, Kel, Mirren and Oona. Stand beside the sick and cast Heal. Three will do.',
    check: 'How is it on the shore?',
    thanks: 'Oona\'s stall is open, and she sent up smoked trout, which I am told is how the shore says it is sorry for having doubted you.\n\nYou broke the fever. But listen to what they will remember: not that somebody cast a spell. That somebody came down.',
  },
  {
    id: 'vigil-deep', title: 'A Light Carried Down', giver: 'aldous', turnIn: 'mott', calling: 2, after: 'vigil-fever', level: 13, xp: 760, coins: 14, goal: { ware: 'vigil-deep', count: 3, label: 'candles lit below' },
    offer: 'There is one more leaf, and I have been keeping it from you.\n\n"Under the Kettle the dark is old. We keep three candles in the cellars: at the stair, in the tap store and in the west store. While they burn, what lives down there keeps to its own halls."\n\nThey have been out for forty years. And for a year now the inn\'s cellars have been getting darker and stranger, and nobody could say why.\n\nI should go myself. I will not, because I am a coward, and you already knew that. Carry the flame down. Mind yourself. Things down there do not love a light.',
    waiting: 'The three vigil candles stand in the Sunken Cellars under the Golden Kettle: by the stair, in the tap store and in the west store. Cellarhand Mott stands at the foot of the stair.',
    check: 'You have a light with you. Are you from the chapel?',
    thanks: 'All three? I could see the tap store from here for the first time since I came down. I had forgotten it had a ceiling.\n\nMy gran used to say the chapel folk kept candles down here, and that was why the cellar was safe in her day. We thought it was a story to keep children off the stairs.',
  },
  {
    id: 'vigil-word', title: 'What the Dark Said', giver: 'mott', turnIn: 'ysolde', calling: 2, after: 'vigil-deep', xp: 360, coins: 6,
    offer: 'There is something you should hear, and then you should tell it to whoever sent you.\n\nWhen the last candle caught, something left. I felt it go past me on the stair, cold, like a door opening in winter. And it said something. Not to me. It said: "Then I will go where the first one stands."\n\nI do not know what that means. But I know I did not like how pleased it sounded.',
    waiting: 'Sister Ysolde keeps the shrine on the Willow Road. Tell her what Mott heard.',
    check: 'You have come in a hurry, and you are pale. Sit. Tell me.',
    thanks: '"Where the first one stands."\n\nI had hoped it was gone. My teacher called it the Snuffer. It is not a beast and it is not a ghost: it is whatever is left when a place has been frightened for long enough. It cannot bear a kept light, and the first kept light of all was never this shrine.\n\nThere is an older one, in the woods to the south-west. We let it go dark when there were too few of us. That is where it is going. And so, I am afraid, are you.',
  },
  {
    id: 'vigil-night', title: 'The Long Vigil', giver: 'ysolde', turnIn: 'ysolde', calling: 2, after: 'vigil-word', level: 15, xp: 860, coins: 16, goal: { ware: 'vigil-night', count: 7, label: 'candles lit at the Unlit Shrine' },
    offer: 'The first shrine of the order stands in the woods south-west of here, past the boars\' wallow. We call it the Unlit Shrine now, which tells you how well we kept it.\n\nSeven candles stand round it, one for each of the first Keepers. Light them all. Not for the Snuffer: for the seven, who would be ashamed of us.\n\nIt will be dark there, and quiet in the way that is not peaceful. Light them anyway. That is the vigil: not being unafraid, but lighting them anyway.',
    waiting: 'The Unlit Shrine stands in the woods in the south-west of the Willow Road. Seven candles stand in a ring round it.',
    check: 'I saw a glow in the south-west, where there has been none in my lifetime. Seven?',
    thanks: 'Seven. Then the first house of the Small Lights is kept again, and by you.\n\nAnd now it will come. It cannot help itself, any more than a moth can. I would give a great deal to be thirty years younger tonight.',
  },
  {
    id: 'vigil-snuffer', title: 'What Fears a Kept Light', giver: 'ysolde', turnIn: 'ysolde', calling: 2, after: 'vigil-night', level: 16, xp: 1150, coins: 30, goal: kill('snuffer', 1, 'the Snuffer put out'),
    offer: 'It is at the Unlit Shrine. I can feel the candles guttering from here.\n\nListen to me, because this is the last thing I have to teach. You cannot out-fight it by hating it. It is made of fear and it feeds on that. Smite it, yes, with everything you have, and mend yourself when it bites. But stand in the ring of candles while you do it, and remember the stones by the road, and the shore, and Bram\'s honey.\n\nIt has never once met a Keeper who was not alone. You are not. Go.',
    waiting: 'The Snuffer waits at the Unlit Shrine, in the woods in the south-west of the Willow Road.',
    check: 'The candles are steady again. I watched them steady, one after the other. Is it done?',
    thanks: 'Done. Not for ever: fear comes back, it always does. But it will come back to a road with its lights kept, and that is a different matter.\n\nMy teacher died thinking she was the last. I very nearly did too.',
  },
  {
    id: 'vigil-keeper', title: 'Keeper of the Small Lights', giver: 'ysolde', turnIn: 'aldous', calling: 2, after: 'vigil-snuffer', level: 17, xp: 1300, coins: 80, gift: 'vigil-crosier',
    offer: 'There is one thing left, and it is not a task.\n\nEvery Keeper carried a crosier: a staff with a ring at its head that holds a small light. Not a weapon, though it has knocked sense into a few people. When the last Keeper of the chapel died, hers was laid up in Amberford, and Aldous has been hanging his hat on it ever since.\n\nGo and tell him the vigil is kept, and that I said he is to give it to you with a straight face. It is yours. It has been waiting longer than the candle.',
    waiting: 'Brother Aldous has the last Keeper\'s crosier at the shrine on Amberford\'s north bank.',
    check: 'I heard. The whole shore heard: the fishers were watching the south-west half the night. Is it true the Unlit Shrine is burning?',
    thanks: 'Then this is yours, and I am glad to be rid of the reproach of it.\n\nShe was the last Keeper this chapel had. She told me it would go to someone who walked in off the road, and I did not believe her. Carry it well. The light in the ring is not a spell. It is only a small light. That was always the point.\n\nYsolde and I will keep the two houses. You keep the road between them. Come by in the evenings: there is always a round to walk.',
  },
  {
    id: 'vigil-round', title: 'The Evening Round', giver: 'aldous', turnIn: 'aldous', calling: 2, after: 'vigil-keeper', daily: true, xp: 150, coins: 12, goal: { ware: 'vigil-round', count: 5, label: 'evening lights seen to' },
    offer: 'Evening. The lamps are lit, the bridges are quiet, and somewhere somebody is sitting up with a sick child.\n\nWalk the round for me. Five small lights between the chapel and the shore: see that each is burning, and trim the ones that are not. It is not exciting. It was never meant to be. It is what the crosier is for.',
    waiting: 'Five small lights stand along the way from the chapel over the isle to the Fishers\' Shore. See to each.',
    check: 'All quiet?',
    thanks: 'All kept. Sleep well, Keeper. I will, which I could not have said a year ago.\n\nThe round is walked every evening. Come again tomorrow.',
  },
  // The Loom of Light.
  {
    id: 'weave-call', title: 'The Ledger Says Mage', giver: 'elowen', turnIn: 'orrin', calling: 0, level: 10, xp: 240,
    offer: 'Here you are in my ledger, in my own hand: "mage". It is a good word. But a calling is only a word until somebody teaches it, and I have watched you long enough to know that nobody has.\n\nGo to Osric Fallow, the glimmerwright. He teaches in the yard behind the Scriptorium, on the Fountain Isle. He will not flatter you, and he will set you to work on rain barrels. Go anyway. The few he has finished with, I have had to write down a second time.',
    waiting: 'Osric Fallow teaches in the yard behind the Scriptorium, in the north-west of the Fountain Isle.',
    check: 'From Elowen? Then show me what you do. Throw something at that wall.',
    thanks: 'Stop. Thank you. That was loud, bright, and half of it went into the hedge.\n\nYou throw glimmer. Everybody does at first: it is quick, and it impresses people at inns. Here we do not throw it. We weave it, and weaving begins with knowing where the thread lies. Mind the barrel behind you. It rained in the night, so you are in luck: that barrel is your first lesson.',
  },
  {
    id: 'weave-still', title: 'Still Water', giver: 'orrin', turnIn: 'orrin', calling: 0, after: 'weave-call', xp: 420, goal: { ware: 'weave-still', count: 3, label: 'rain barrels stilled' },
    offer: 'First lesson. Glimmer rests in still water. Not in rivers, not in fountains: in water that has stopped. That is why I keep rain barrels, and why I am fond of a wet week. A full barrel is a full purse, if you know how to draw the string.\n\nThree stand on this isle: mine here behind the Scriptorium, one at the guesthouse, one by the Town Hall steps. Still each with a Frost Shard. Not at a creature. At the barrel. A skin of ice, no more. If you split the staves, you were showing off.',
    waiting: 'Stand at each of the three rain barrels on the Fountain Isle, behind the Scriptorium, at the guesthouse and by the Town Hall steps, and cast Frost Shard.',
    check: 'Three barrels. Are the staves whole?',
    thanks: 'Whole, and the ice no thicker than a leaf. Good. I went and looked at the one by the Town Hall: you can see the glimmer lying under it, like lamplight in the bottom of a cup.\n\nThat is all a barrel is for. Not water. Keeping. You did less than you could have, and that was the lesson. Most take a month to learn to do less.',
  },
  {
    id: 'weave-kindle', title: 'Three Cold Braziers', giver: 'orrin', turnIn: 'orrin', calling: 0, after: 'weave-still', xp: 460, goal: { ware: 'weave-brazier', count: 3, label: 'watch braziers lit' },
    offer: 'Second lesson, and the other half of the first. Glimmer rests in still water. It wakes in fire. A flame is glimmer standing up.\n\nThe Town Watch kept three braziers burning along the Willow Road, so that nobody walked it blind. They have stood cold since the robbers came, and the Watch has no hands to spare. You have two. Go to each and wake it with a Dusk Flare. One flare, into the bowl. I do not want to hear from the wagoners that somebody set a willow alight.',
    waiting: 'Three cold watch braziers stand beside the Willow Road, two in its northern half and one in the south near the gate of Amberford. Stand at each and cast Dusk Flare.',
    check: 'Three fires. And the willows?',
    thanks: 'Standing, I hear. Good. A wagoner came through at noon and said the road looked like a road again. He did not know whom to thank, which is as it should be.\n\nDid you see the flame lean towards you as it caught? It knew its own. Remember that: fire is the one place glimmer is ever in a hurry. Do not join it.',
  },
  {
    id: 'weave-motes', title: 'What Gathers at Lamps', giver: 'orrin', turnIn: 'orrin', calling: 0, after: 'weave-kindle', xp: 420, goal: { ware: 'weave-mote', count: 6, label: 'glimmer motes gathered' },
    offer: 'No spell today. Take this jar. At dusk the glimmer that has slipped out of the lamps hangs round them in motes, like midges over a pond. Loose thread, if you like. It belongs to nobody, so we may gather it.\n\nCatch me six, here on the isle. Lid on after each one: they wander. And count how many lamps it takes you. I shall not say why. If you have learned anything from me, you will know before you are back.',
    waiting: 'Gather six glimmer motes in Osric\'s jar. They hang near the lamps on the Fountain Isle.',
    check: 'Six? And how many lamps did it take?',
    thanks: 'Too many. Yes. When I was learning, I filled that jar at a single lamp and was home before the dew.\n\nI have kept a count for eleven years, and every year the jar takes longer. The council does not care for my count, so the council does not read it. Something is drinking at the far end of the cloth, and I mean to find out where. But first you must learn to read.',
  },
  {
    id: 'weave-sentence', title: 'A Sentence of Light', giver: 'orrin', turnIn: 'orrin', calling: 0, after: 'weave-motes', level: 11, xp: 600, goal: { ware: 'weave-rune', count: 5, label: 'rune stones woken in order' },
    offer: 'Five rune stones stand on this isle. People sit on them to eat their bread. They are a sentence, and glimmer runs along stone as sense runs along words: in order, or not at all.\n\nThe order follows the sun: east, south, west, north, and last the stone in the middle. Wake each with a Glimmer Bolt. A small one, you are knocking, not breaking in. A stone out of its turn will not answer. It only sulks. When the fifth wakes, be quiet and listen.',
    waiting: 'Cast Glimmer Bolt at the five rune stones on the Fountain Isle in this order: east, south, west, north, then the one in the middle. A stone out of turn does not answer.',
    check: 'I heard them from the yard. What did they say?',
    thanks: '"What is kept, keeps." Yes. They have not said it aloud since my own teacher woke them, and she is forty years dead.\n\nIt is the whole craft in four words, and it took our forebears five stones to say it. Keep the glimmer and it keeps you: your lamps, your wells, your town. Somewhere down the years, somebody stopped keeping. That is what your jar was telling us.',
  },
  {
    id: 'weave-lens', title: 'A Favour from the Gemcutter', giver: 'orrin', turnIn: 'corin', calling: 0, after: 'weave-sentence', level: 12, xp: 260,
    offer: 'I can count what we lose. I cannot see where it goes, and I will not guess. Guessing is how wizards get statues and towns get poorer.\n\nI need a lens: clear quartz, ground so that glimmer shows in it as a current shows in a stream. One man in Amberford can cut it. Corin Brightfacet, the gemcutter on the Makers\' Bank. Tell him it is for me, and that I want it true, not pretty. He will be rude about it. That means he is listening.',
    waiting: 'Corin Brightfacet, the gemcutter, has his bench on the Makers\' Bank, on the west shore of Amberford.',
    check: 'I am not scowling, I am squinting. You smell of rain barrel. What does Osric want cut this time?',
    thanks: 'A seeing lens. True, not pretty. He says that every time, as though I had ever cut him a pretty one.\n\nI can do it. I cannot do it out of nothing. My last clear quartz went into a councillor\'s brooch, and what is left on my shelf is cloudy. It sulks. It will not let light through for anybody. Good quartz grows in the wet and the dark, and I know where. You will not like it.',
  },
  {
    id: 'weave-quartz', title: 'Clear Quartz', giver: 'corin', turnIn: 'orrin', calling: 0, after: 'weave-lens', level: 13, xp: 640, goal: { ware: 'weave-quartz', count: 4, label: 'clear quartz found' }, rewards: ['silver-ring', 'reed-circlet'],
    offer: 'The only quartz worth my wheel grows under this town, in the Sunken Cellars. The stair goes down beside the Golden Kettle. It likes the wet rooms: the cistern, and the flooded hall behind it. Down there it comes up clear, because nothing has ever stared at it. Stone is shy.\n\nFind me four pieces. Four, because one will have a flaw, one will lose its temper on the wheel, and one I keep for my trouble. The fourth is Osric\'s lens. I grind, you carry it to him. I do not deliver.',
    waiting: 'Find four pieces of clear quartz in the Sunken Cellars under Amberford, at the cistern and in the flooded hall. Then carry the finished lens to Osric Fallow, behind the Scriptorium on the Fountain Isle.',
    check: 'Corin\'s wheel has screamed across the water all afternoon. Is that my lens?',
    thanks: 'Hold it up. To the lamp, not to me. There. Do you see the light lean? Left, and down. Every lamp I look at through it leans the same way, as if the whole town stood on a slope. Corin has cut it true. Do not tell him I said so, he will raise his price.\n\nThese were my teacher\'s. Take one. You went into the dark for a piece of stone, and that deserves more than a lesson.',
  },
  {
    id: 'weave-drain', title: 'Where It Drains', giver: 'orrin', turnIn: 'orrin', calling: 0, after: 'weave-quartz', xp: 680, goal: { ware: 'weave-crack', count: 3, label: 'drinking cracks frozen shut' },
    offer: 'I have walked the town with Corin\'s lens since dawn. Every light leans towards the cellars, and under the cellars it leans to three places: a crack in the cold store, one in the wine vault, one in the brewery. They drink. Steadily, the way a root drinks.\n\nYou know what puts glimmer to rest. It was the first thing I taught you. Go down and close each crack with a Frost Shard. It will not hold for ever: ice is a patch, not a wall. But a patch buys the town time.',
    waiting: 'In the Sunken Cellars under Amberford, find the three drinking cracks in the cold store, the wine vault and the brewery, and cast Frost Shard at each.',
    check: 'The lamp over my door stopped leaning an hour ago. All three?',
    thanks: 'All three. Look in the barrel: the glimmer lies flat for the first time this year. You did that with the plainest thing you know, and nobody in the square so much as turned round. I could not ask for better work.\n\nBut I have been at the lens all the while. The cracks do not end under the town. They run on, outward and down, to something that is still thirsty.',
  },
  {
    id: 'weave-kind', title: 'A Kinder Use', giver: 'lume', turnIn: 'lume', calling: 0, after: 'weave-drain', level: 14, xp: 560, goal: { ware: 'weave-mended', count: 3, label: 'lamp-sick mended' },
    offer: 'You are the one learning from Osric, yes? The one who froze the cellar walls? Good. Wait, I am writing that down.\n\nI keep a list. People who are out among the lamps from dusk to dawn: tired, grey about the mouth, cold hands in warm weather. I call it lamp-sick. My guess is that when the glimmer thins, whoever stands nearest thins with it. Osric has you working on barrels and stones. Try people. Ilse the lamplighter, Vessa the water carrier and Tobin the errand boy are the worst. Stand beside each and cast Mend.',
    waiting: 'Ilse the lamplighter and Tobin the errand boy are on the Fountain Isle, Vessa the water carrier on the Makers\' Bank. Stand beside each and cast Mend.',
    check: 'Wait, my pen. There. Did it take on all three?',
    thanks: 'Ilse went up her ladder without stopping halfway. Tobin ran the length of the square and back, for nothing, to see if he could. Vessa laughed at something. I did not catch what, so I have written "laughed".\n\nIt can be mended, then, so it is no sickness. It is a lack. Someone is short of glimmer and the town pays the difference in people. Tell Osric. He will say he knew. He did not, I have read his notes.',
  },
  {
    id: 'weave-seal', title: 'Reading the Seal', giver: 'orrin', turnIn: 'orrin', calling: 0, after: 'weave-kind', level: 15, xp: 820, goal: { ware: 'weave-seal', count: 4, label: 'seal stones read in order' },
    offer: 'The ice in the cellars is thinning from below, and Lume\'s list is growing again. I followed the cracks with the lens as far as my knees allow. They run to the Root Barrow, east of the Willow Road.\n\nIts makers wrote a seal on four stones on the way in. It is a sentence, like ours on the isle, so you know the rule. Read each with a Glimmer Bolt, from the door inward: the threshold, the root hall, the bone walk, and last the sunken shrine. In that order. I want to know what they shut in.',
    waiting: 'In the Root Barrow east of the Willow Road, cast Glimmer Bolt at the four seal stones in order from the entrance inward: the threshold, the root hall, the bone walk, then the sunken shrine. A stone out of turn does not answer.',
    check: 'You have the look of someone who has read something. Say it as the stones said it.',
    thanks: '"Here lies a king who would not let his light go out. He drinks, that it need not." So. Not a leak. A mouth.\n\nHe kept his own glimmer, and went on keeping, and when his own ran short he began on everyone\'s. The old line cuts both ways: what is kept, keeps. Nobody told him when to stop. That is past mending with ice, and past a pupil\'s stick. You will want a proper staff.',
  },
  {
    id: 'weave-glass', title: 'Ember Glass', giver: 'orrin', turnIn: 'orrin', calling: 0, after: 'weave-seal', xp: 700, goal: { ware: 'weave-glass', count: 3, label: 'ember glass gathered' },
    offer: 'A staff is a stick until it has a heart. Wizards put a jewel in theirs, the bigger the better, and then wonder why it shouts. Ours takes ember glass.\n\nIn that barrow there is an ember pit, where the old fires burned so long they ran to glass. Fire is where glimmer wakes. Glass is where it has learned to wait. Two lessons in one stone. Bring me three pieces: one for the heart, and two because my hand with a setting tool is not what it was.',
    waiting: 'Gather three pieces of ember glass in the ember pit of the Root Barrow, east of the Willow Road.',
    check: 'Three? Let me see them against the lamp.',
    thanks: 'Good pieces. See the red thread in the middle of this one? That is a fire that never went out. It only slowed down. It will sit at the head of your staff and do nothing whatever until you ask. I have no higher praise for anything.\n\nLeave them with me. Setting takes days and a quiet yard. But there is one matter first, and it is not a lesson. Sit down a moment.',
  },
  {
    id: 'weave-echo', title: 'Your Own Echo', giver: 'orrin', turnIn: 'orrin', calling: 0, after: 'weave-glass', level: 16, xp: 1100, goal: { ware: 'echo', count: 1, label: 'your Echo unmade' },
    offer: 'I was hard on you that first day, about throwing. The rest of it I will say kindly, because it was never your fault. Nobody had taught you.\n\nEvery spell thrown carelessly leaves a little behind. Yours has drifted, as it does, to the old stone circle west of the Willow Road, and gathered, and stood up. An Echo. It has your shape and all your first habits. I cannot unmake it. Nobody can but the hand that threw it. Go and undo it. Do not hate it. It is only you, before the barrels.',
    waiting: 'Go to the old stone circle west of the Willow Road and unmake your Echo. Nobody else can do it for you.',
    check: 'You are back, and quieter than you left. Is it unmade?',
    thanks: 'Then you have seen what I saw the day Elowen sent you. Loud, was it not? Bright, and wasteful, and rather brave.\n\nI had one too. Mine stood in a turnip field and took me two tries. When I came home my teacher said nothing. She had put a second stool by the rain barrel, that was all. It was years before I understood her. Go and rest. Tomorrow I finish your staff.',
  },
  {
    id: 'weave-wright', title: 'Glimmerwright', giver: 'orrin', turnIn: 'elowen', calling: 0, after: 'weave-echo', level: 17, xp: 1300, coins: 80, gift: 'emberglass-staff',
    offer: 'The ember glass is set. Four evenings, and only one piece of the three: my hands are steadier than I feared. Do not expect me to say so twice.\n\nYou are no longer my pupil. I do not say it to be kind. It is simply accurate, and I cannot abide a ledger that is wrong. Elowen still has you down as a mage. Go to the Hall of Callings and have her put it right. I left something with her this morning. I am no good at handing things over.',
    waiting: 'Elowen, Keeper of Callings, stands at the Hall of Callings on the Market Bank. Osric has left something with her for you.',
    check: 'Osric Fallow came to my desk this morning. In person. What have you done to him?',
    thanks: 'Then watch, so that you can say you saw it. Here: "mage". I strike it through, so, and beside it I write the word he asked for. Glimmerwright. In all my years at this ledger I have written it eleven times.\n\nThis is yours. He carried it here himself, wrapped in sacking against the rain, and would not let me call it a gift. He left two messages. The first: you are not to wave it about. The second: there is another stool by the barrel now, if you care to sit there of an evening. He said you would know what that meant.',
  },
  {
    id: 'weave-evening', title: 'The Evening Charge', giver: 'orrin', turnIn: 'orrin', calling: 0, after: 'weave-wright', daily: true, xp: 180, goal: { ware: 'weave-lamp', count: 4, label: 'lamps charged' },
    offer: 'Sit. No, the other stool. That one is mine.\n\nEvery evening four lamps on this isle run thin before the rest. I mark them in chalk, low on the post, where the council never looks. They want a little glimmer given back: one small Glimmer Bolt each, and no more than the lamp can hold. It is not grand work. It is the work. A glimmerwright who only takes is a wizard with better manners.',
    waiting: 'Cast Glimmer Bolt at each of the four marked lamps on the Fountain Isle.',
    check: 'Four lamps. Are they burning steady?',
    thanks: 'Steady, all four. I watched the last one settle from here. Nobody crossing the square tonight will know why the evening feels kinder, and that is exactly as it should be.\n\nSame hour tomorrow. They will be thin again: a lamp has no memory. And bring a coat. I can smell rain, and I intend to enjoy it.',
  },
  // The Shield Oath.
  {
    id: 'oath-call', title: 'The Ledger Says Warrior', giver: 'elowen', turnIn: 'roderic', calling: 1, level: 10, xp: 240,
    offer: 'Let me find you. Here: your name, the day you came through the gate, and one word after it. Warrior.\n\nIt is an honest word, but it is only half a line. A warrior without a duty is only someone with a sword, and Amberford has enough of those leaning on its bridges. The Town Watch is short of people. Go to Captain Roderic on the north street, between the Fountain Isle and the gate, and tell him my ledger sent you.',
    waiting: 'Captain Roderic stands on the north street of Amberford, between the Fountain Isle and the north gate. Tell him Elowen\'s ledger sent you.',
    check: 'Elowen\'s ledger sent you? Then stand still a moment and let me look at you.',
    thanks: 'I will not dress it up. I have twelve people for a town, a road and a cellar nobody wants to talk about, and I count them every evening to be sure it is still twelve. I need you more than you need me.\n\nSo: you are not sworn yet, the pay is bad, and you start today. Report to Sergeant Brannoch in the drill yard, just inside the north gate. He will shout. It means he has noticed you.',
  },
  {
    id: 'oath-posts', title: 'Wood Does Not Hit Back', giver: 'brannoch', turnIn: 'brannoch', calling: 1, after: 'oath-call', xp: 420, goal: { ware: 'oath-post', count: 4, label: 'pells struck with the shield' },
    offer: 'So you are what the Captain sent me. Stand up straight. No. Straighter. We will work on it.\n\nSee those four pells? Posts, to you. Wood does not hit back, which makes it the only opponent I trust you with today. Go to each one and give it a Shield Bash. With the shield, not with your good intentions. I will be listening. A good strike rings. A bad one sounds the way your feet look.',
    waiting: 'Four pells, the wooden training posts, stand in the drill yard just inside the north gate of Amberford. Stand at each one and use Shield Bash.',
    check: 'I heard four. I counted, in case you had not.',
    thanks: 'The third one rang. Did you hear it? That is the sound. The other three sounded like somebody dropping a bucket, but the third one rang.\n\nYour arm is fine. Your feet are a tragedy in two parts. Never mind. Arms I cannot teach. Feet I can, and I have all year.',
  },
  {
    id: 'oath-taunt', title: 'Three Who Will Not Yield', giver: 'brannoch', turnIn: 'brannoch', calling: 1, after: 'oath-posts', xp: 440, goal: { ware: 'oath-sparred', count: 3, label: 'watch members called out' },
    offer: 'Here is the whole trade in one line: the blow that was meant for somebody else lands on you. On purpose. Yours.\n\nYou do that with your voice before you do it with your shield. So go and practise on people who cannot hit you without writing a report. Watchman Pike and Renna Thorn at the north gate, Gatewarden Hask outside it on the road. Stand beside each and Taunt them. They will scowl. Good. A scowl means it worked.',
    waiting: 'Watchman Pike and Renna Thorn stand at the north gate of Amberford, Gatewarden Hask just outside it on the Willow Road. Stand beside each of the three and use Taunt.',
    check: 'Three scowls? I can see Pike\'s from here.',
    thanks: 'Pike came by to complain. Renna came by to ask who taught you that, which from Renna is a love letter. Hask sends word that you are to wipe your feet.\n\nThat was three people who looked at you and at nothing else. Remember the feeling. One day it will be something with teeth, and whoever stands behind you will get to go home.',
  },
  {
    id: 'oath-round', title: 'The Long Round', giver: 'brannoch', turnIn: 'brannoch', calling: 1, after: 'oath-taunt', xp: 460, goal: { ware: 'oath-watch', count: 5, label: 'watch posts stood' },
    offer: 'Now the part nobody sings about. Nine days in ten, the Watch is a pair of feet in the right place and a face that says not tonight.\n\nFive posts. The north gate. The three bridge heads of the Fountain Isle. The landing stages down on the Fishers\' Shore. Go to each and stand your watch there until it has been stood. No leaning. No humming. If a fisher offers you smoked trout, the answer is no. Then the answer is yes, but you eat it standing.',
    waiting: 'Stand watch at the five watch posts of Amberford: at the north gate, at each of the three bridge heads of the Fountain Isle, and at the landing stages on the Fishers\' Shore.',
    check: 'Five posts. Did anything happen?',
    thanks: 'Nothing happened. Say it again, slowly, because that is the finest report a watch can make. Nothing happened, and you were standing there while it did not.\n\nThe Captain counts us every evening. He does not count swords. He counts who was standing where. Today he counted you, though he will not say so.',
  },
  {
    id: 'oath-arms', title: 'A Notched Blade', giver: 'brannoch', turnIn: 'kest', calling: 1, after: 'oath-round', level: 11, xp: 260, carries: 'notched-blade',
    offer: 'Hold this. Careful, it bites both ways. That is the worst practice sword in my yard. Every recruit for thirty years has learned on it, and every one of them has left a notch. It is more saw than sword.\n\nIt wants regrinding or burying, and I cannot decide which. Carry it to Kest at the Weaponsmith on the Makers\' Bank and let her decide. She will not say much. Count her words. If you get more than ten, tell me, and I will mark the day.',
    waiting: 'Carry the notched blade to Kest at the Weaponsmith on the Makers\' Bank of Amberford.',
    check: 'Brannoch sent that? Give it here.',
    thanks: 'Do not talk. I am looking.\n\nNo edge left to test. Thirty years of beginners in one blade. Every notch is a mistake somebody made in the yard and not out on the road. I will not regrind this. I will keep it. Brannoch gets a new one. That was more than ten words. Do not tell him.',
  },
  {
    id: 'oath-crates', title: 'Drill Arms', giver: 'kest', turnIn: 'brannoch', calling: 1, after: 'oath-arms', xp: 480, goal: { ware: 'oath-crate', count: 5, label: 'crates of drill arms carried' }, rewards: ['round-shield', 'iron-helm'],
    offer: 'While you are here. The Watch\'s drill arms are done: reground, rewrapped, every edge tried on my thumbnail. Five crates. They are standing about wherever there was room, some by my forge, some by the Armourer\'s next door.\n\nI am not carrying them. Brannoch is not carrying them. That leaves you. Take all five to the drill yard. Do not drop one. I will hear it from here.',
    waiting: 'Pick up the five crates of drill arms standing round the Weaponsmith and the Armourer on the Makers\' Bank, and carry them to Sergeant Brannoch in the drill yard inside the north gate.',
    check: 'Five crates and no dents? In the crates, I mean.',
    thanks: 'All five, and carried the way a shield line carries its wounded. I am not saying that to be kind. I am saying it because it is rare.\n\nHow many words did you get out of Kest? You are not telling. Hm. More than ten, then. I shall mark the day. Now: the Watch\'s store is open to you. One piece, your choice. Pick the one that will still fit when you are tired.',
  },
  {
    id: 'oath-robbers', title: 'Notices Do Not Stop Robbers', giver: 'roderic', turnIn: 'roderic', calling: 1, after: 'oath-crates', level: 12, xp: 700, goal: { ware: 'robber', count: 8, label: 'robbers defeated' },
    offer: 'For a year the Watch has posted notices against the robbers on the Willow Road. Good notices. I wrote some of them myself. The robbers light their fires with them.\n\nI cannot send a patrol. If I send four, I have eight left for the whole town, and I have done that sum every night this month. So I am sending you. Their camp lies west of the way. Eight of them, taught in a language they can read.',
    waiting: 'Go out through the north gate onto the Willow Road and defeat eight robbers. Their camp lies west of the way.',
    check: 'You are back, and walking. How many?',
    thanks: 'Eight. Then for once the road has read something of ours.\n\nDo you know what I did while you were gone? I counted. Twelve at their posts, and you out on the road, though I have no right to count you yet. I counted you anyway. Do not make a habit of worrying me. Go and eat something.',
  },
  {
    id: 'oath-wall', title: 'Hold the Stair', giver: 'roderic', turnIn: 'mott', calling: 1, after: 'oath-robbers', level: 13, xp: 680, goal: { ware: 'oath-hold', count: 3, label: 'narrow places held' },
    offer: 'The cellars under the town are overrun, and I have nobody to send down. I have said that sentence so often this year that it has worn smooth.\n\nThe cellarhands will bar the worst of it themselves, if someone holds three narrow places while they work: the stairs, the tap room and the east store. Go down, plant your feet in each and raise your Shield Wall until the bars are in. Cellarhand Mott sits at the foot of the stairs. He will know when it is done.',
    waiting: 'In the Sunken Cellars under Amberford, raise your Shield Wall at the three narrow places: at the stairs, in the tap room and in the east store. Then speak to Cellarhand Mott at the foot of the stairs.',
    check: 'Was that you? The banging stopped. It never stops.',
    thanks: 'Three bars in, and I heard every one drop. You stood in the door of the east store with all of that coming at you, and you just stood. I would have been up these stairs so fast my boots would still be down here.\n\nI counted while you held. It helps. I got to two hundred. Nothing got past you. Not one. Listen, since you are so good at standing: there is something else.',
  },
  {
    id: 'oath-brutes', title: 'The Big Ones Carry Keys', giver: 'mott', turnIn: 'roderic', calling: 1, after: 'oath-wall', xp: 760, goal: { ware: 'brute', count: 3, label: 'Cellar Brutes felled' },
    offer: 'The big ones carry keys. I have told everybody. Hulda laughed. The Captain wrote it down, which is worse. But I have seen them: great brutes with a ring of keys at the belt, opening doors nobody ever gave them.\n\nA bar is no good against something with a key. Three brutes less and I think I could sleep. Sitting up, mind, with one eye open, but sleep. Then go and tell Captain Roderic. He would sooner hear it from you than from me.',
    waiting: 'Fell three Cellar Brutes deep in the Sunken Cellars under Amberford, then report to Captain Roderic on the north street.',
    check: 'Mott says the big ones carry keys. Well?',
    thanks: 'So they do carry keys. Town keys, by the look of these. Somebody has been losing them for years and not reporting it, and I think I would rather fight the brutes.\n\nThree fewer, and three places barred. That was a patrol\'s work, and you were the patrol. I will sleep tonight. So will Mott, sitting up. Go and see Brannoch. He has put something up in a field and he is far too pleased with it.',
  },
  {
    id: 'oath-ring', title: 'The Circle Drill', giver: 'brannoch', turnIn: 'brannoch', calling: 1, after: 'oath-brutes', level: 14, xp: 560, goal: { ware: 'oath-straw', count: 5, label: 'straw men struck in one turn' },
    offer: 'East of the Willow Road lies the old muster field, where the Watch stood in rows back when there were enough of us to make a row. I have put five straw men there, in a ring.\n\nThe drill is older than I am. Stand in the middle. One turn, one Whirlwind, all five struck. Not four and an apology. Five. In thirty years I have seen it done four times, and one of those was me, so call it three.',
    waiting: 'Go to the muster field east of the Willow Road, stand in the middle of the ring of five straw men and use Whirlwind.',
    check: 'Straw in your hair. That is either very good or very bad.',
    thanks: 'Five? All five, in one turn? Do not move. Let me look at how you are standing. Hm.\n\nIt was your feet. You turned on the back foot and the rest of you followed as if it had been told to. Thirty years I have shouted about feet, and at last somebody listened. That makes five times. I shall have to cut a new mark in the gatepost.',
  },
  {
    id: 'oath-champion', title: 'Two Shields', giver: 'brannoch', turnIn: 'brannoch', calling: 1, after: 'oath-ring', xp: 900, goal: { ware: 'champion', count: 1, label: 'the champion bested' },
    offer: 'Hadrik Two-Shields is the Watch\'s champion. Two shields, no sword, and no losses in eleven years. It has made him unbearable. He yawns in the middle of a bout. Last spring he ate an apple during one, and the bout was mine.\n\nHe is waiting on the muster field east of the Willow Road, and he is bored, so be interesting. Nobody dies in a bout. Pride does, and his has had a long and happy life. Go and best him.',
    waiting: 'Meet Hadrik Two-Shields on the muster field east of the Willow Road and best him in a bout.',
    check: 'You are grinning. Hadrik is not with you. Tell me, and tell it slowly.',
    thanks: 'On his back? In the grass? Both shields in the air like a beetle? Oh, say it again. No, do not, I will only want it a third time.\n\nHe sent word ahead of you. He says it is the first bout in eleven years he did not want to end, and he wants another on the first fine day. That is Hadrik saying well fought. This is me saying it: your feet were acceptable.',
  },
  {
    id: 'oath-banner', title: 'The Lost Patrol', giver: 'roderic', turnIn: 'roderic', calling: 1, after: 'oath-champion', level: 15, xp: 780, goal: { ware: 'oath-banner', count: 1, label: 'banner of the Lost Patrol found' },
    offer: 'Forty years ago a patrol of the Watch went down into the Root Barrow. Nine of them. Their captain came out alone, said nothing to anyone at the gate, and the next morning went back in. Nobody has seen him since.\n\nWe read their names at the evening count, and nobody answers. Their banner still lies in the barrow\'s west ward. My grandmother carried it. I have never been able to ask anyone to fetch it. I am asking you.',
    waiting: 'Find the banner of the Lost Patrol in the west ward of the Root Barrow, off the Willow Road, and bring it to Captain Roderic.',
    check: 'Is that it? Do not unroll it yet. Give me a moment.',
    thanks: 'Her stitching. She mended this hem the night before they went down. My mother told me so often that I thought I had seen it myself. Thank you. It is a small word and I have no larger one.\n\nOne thing more. Everyone who comes up out of that barrow tells of the same thing: a figure in the seal hall, in Watch armour of the old cut. Standing. As if on a post.',
  },
  {
    id: 'oath-breaker', title: 'The Oathbreaker', giver: 'roderic', turnIn: 'roderic', calling: 1, after: 'oath-banner', level: 16, xp: 1200, goal: { ware: 'oathbreaker', count: 1, label: 'the Oathbreaker brought down' },
    offer: 'The figure in the seal hall is their captain. We cut his name out of the roll and call him the Oathbreaker, and for forty years that has been all we say of him. He stood at the door of that hall, the one way out the patrol had, and he ran.\n\nThe year after, the Watch threw out its old oath and wrote a new one, a single line, so that nobody could forget what he should have done. He stirs for no one. He will wake for the banner. Carry it down past him, and end his watch.',
    waiting: 'Go down to the seal hall of the Root Barrow, off the Willow Road, and bring down the Oathbreaker.',
    check: 'You are back. So is the banner. And he?',
    thanks: 'Then he is relieved. Forty years on one post, and nobody came until you did.\n\nI have hated that man since I was old enough to count. He ran, and eight of ours died for it. He also went back down, alone, and stood at that door ever after. Both are true. Tonight I will read nine names at the evening count, not eight. Go and rest. Tomorrow the Watch has something to ask of you.',
  },
  {
    id: 'oath-sworn', title: 'I Stand Where Others Cannot', giver: 'roderic', turnIn: 'elowen', calling: 1, after: 'oath-breaker', level: 17, xp: 1300, coins: 80, gift: 'oathblade',
    offer: 'The whole Watch is in the yard: twelve, I counted. The banner hangs over the gate, and Brannoch is blowing his nose and blaming the dust. We make no speech of it. One line, since the Lost Patrol. Say it after me: I stand where others cannot.\n\nGood. You say it as if you had done it already, and you have. On the cellar stair. In the seal hall. Tonight I count thirteen. Now go to Elowen at the Hall of Callings. Her ledger has the wrong word beside your name.',
    waiting: 'Elowen, Keeper of Callings, stands at the Hall of Callings on the Market Bank of Amberford. Tell her you have sworn the oath.',
    check: 'You stand differently. Wait, let me open the ledger at your page.',
    thanks: 'Here you are. Your name, the day you came through the gate, and one word. Warrior. I wrote that when you were someone with a sword. I am striking it out, one clean line, and beside it I write: Shield of Amberford.\n\nThe Watch left this for you. Kest forged it and would not say what went into the steel, only that Brannoch is short one very bad practice sword. Every notch in it was somebody learning to stand. I stand where others cannot. People hear a boast in that. It is not about you at all. It is about the others: a cellarhand on a stair, a town asleep behind a gate. Keep your word, Shield.',
  },
  {
    id: 'oath-evening', title: 'The Evening Round', giver: 'brannoch', turnIn: 'brannoch', calling: 1, after: 'oath-sworn', daily: true, xp: 180, goal: { ware: 'oath-evening', count: 4, label: 'evening posts stood' },
    offer: 'Evening, Shield. Yes, I said Shield. Do not let it go to your feet.\n\nThe lamps are lit and the Captain will count us at dusk, and when he does I want somebody standing at each of the four evening posts round the Fountain Isle. Somebody is you. It is a short round. Nothing will happen. See that it goes on not happening.',
    waiting: 'Stand watch at the four evening posts round the Fountain Isle in Amberford, then report to Sergeant Brannoch in the drill yard.',
    check: 'All four? Anything to report?',
    thanks: 'Nothing happened. The finest two words in the trade. The Captain counted thirteen at dusk and very nearly smiled.\n\nFour posts stood, and the town went to bed without ever knowing it needed them. That is the work. Same again tomorrow evening. Bring your feet.',
  },
  // The Quiet Hand.
  {
    id: 'hush-call', title: 'A Blank in the Ledger', giver: 'elowen', turnIn: 'sorrel', calling: 3, level: 10, xp: 240,
    offer: 'Forgive me. I have kept this ledger for forty years, and every name in it has a calling written beside it. Yours has a blank. There is a word people use for your kind of skill, and I will not write it: it is an accusation, not a calling.\n\nAnd now this: a folded note between two pages I turned a moment ago. It is not in my hand. "The Golden Kettle. The one who never orders." I do not care for riddles in my ledger, but this one seems to be addressed to you.',
    waiting: 'Go to the Golden Kettle, the inn on the Fountain Isle in the middle of Amberford. Sorrel sits at the table by the hearth: she is the one who never orders.',
    check: 'You stood outside the door for a while first. Were you counting the windows, or your doubts?',
    thanks: 'Sit down. Nothing for me, Hulda gave up asking years ago.\n\nI knew you were coming an hour before you did. Does that trouble you? Elowen has only an ugly word for what you are, and she is too kind to write it. We have a better one. We simply never write it down. Shall we find out whether it fits you?',
  },
  {
    id: 'hush-ears', title: 'Three Conversations', giver: 'sorrel', turnIn: 'sorrel', calling: 3, after: 'hush-call', xp: 420, goal: { ware: 'hush-ear', count: 3, label: 'conversations overheard' },
    offer: 'What does a town say when it thinks nobody is listening? That is the first of our trades, and the only one I will not forgive you for doing badly.\n\nThree conversations are going on today that I would dearly like to have heard: one at the Covered Exchange, one at the Tea House, one on the Town Hall steps. Go to each, use Vanish, and be nobody for as long as it takes. Then come back and tell me what was said. Or better, what was not.',
    waiting: 'Go to the three listening places in Amberford, at the Covered Exchange, at the Tea House and by the Town Hall steps, and use Vanish at each. Then come back to Sorrel in the Golden Kettle.',
    check: 'And did anybody lower their voice when you came near?',
    thanks: 'So. At the Exchange they wonder how the robbers always know which cart carries the good cloth. At the Tea House they blame the carters. On the steps the Watch blames nobody and has locked something away.\n\nThree conversations, and what do they have in common? Somebody in this town is selling what they hear. We only listen. Do you see the difference? You will.',
  },
  {
    id: 'hush-fingers', title: 'Light Fingers', giver: 'sorrel', turnIn: 'sorrel', calling: 3, after: 'hush-ears', xp: 440, goal: { ware: 'hush-purse', count: 3, label: 'purses lifted' },
    offer: 'Listening is half. Can you guess the other half? Hands.\n\nThree purses, then. Davin, who has sat in the Tea House since morning and will sit there till dark. Orla, who is at the market deciding between two cabbages. And Eirin the cloth merchant at the Covered Exchange, who counts coins so often that their weight has stopped meaning anything. Stand beside each, use Vanish, and lift the purse. Nobody is to feel a thing. Would you call that hard? Bring them to me and we shall see.',
    waiting: 'Stand beside Davin at the Tea House, Orla at the market and Eirin the cloth merchant at the Covered Exchange, and use Vanish beside each: that is how the purse comes away unseen. Then bring the three purses to Sorrel in the Golden Kettle.',
    check: 'You look pleased with yourself. Should you be?',
    thanks: 'Three purses, and not one of them felt it. Are you proud? You may be, for a moment.\n\nDavin makes one pot of tea last all day, and not because of the taste. Orla counted those coins twice before leaving home. So the purses go back before sundown, by another hand, each a coin heavier. That is the whole law of the Quiet Hand: take nothing that will be missed by someone poorer than you. Can you live by it? Then we have work for you.',
  },
  {
    id: 'hush-drops', title: 'Dead Drops', giver: 'sorrel', turnIn: 'nix', calling: 3, after: 'hush-fingers', xp: 440, goal: { ware: 'hush-drop', count: 5, label: 'dead drops emptied' },
    offer: 'Where would you hide a letter in a town that reads everything? Where nobody looks: under a loose cobble, behind a rain pipe, in the gap a mason left and never mentioned. We call them drops. Five of them on the Market Bank are full today.\n\nEmpty them. Do not read anything, you would not enjoy it half as much as you think. Then take the lot down to the Fishers\' Shore, to Nix Underbough, who mends nets beside the Net Loft. Nix keeps our things. Will she like you? She likes everybody. Do not let that fool you.',
    waiting: 'Empty the five dead drops hidden on the Market Bank. Then take the letters to Nix Underbough, who mends nets beside the Net Loft on the Fishers\' Shore.',
    check: 'Hold this end, cousin. Tighter. Now, is that Sorrel\'s post under your coat?',
    thanks: 'Five drops, eleven letters, and you read none of them. I can tell, cousin: people who have read our post go a funny colour.\n\nI keep what the Hand carries until it can go home again, and I mend nets so that nobody asks. A net is mostly holes and it still holds. So do we. But here is a hole I did not make: the Watch has four of our ledgers. Stay close. I will want you for that.',
  },
  {
    id: 'hush-ledgers', title: 'Under Their Noses', giver: 'nix', turnIn: 'nix', calling: 3, after: 'hush-drops', level: 11, xp: 620, goal: { ware: 'hush-ledger', count: 4, label: 'ledgers taken unseen' },
    offer: 'Here, cousin, hold the twine. The Watch turned out one of our cellars last week and carried off four ledgers. They cannot read them, bless them, we keep our own tallies. But they have stacked them in the guard post at the north gate, right between Pike and Renna, and sooner or later somebody clever will walk past.\n\nFetch them home. Nobody sees you and nobody gets hurt: Pike once carried my mother\'s shopping up the hill. Use Vanish first, then lift them one at a time. I would like the Watch never to know they are gone.',
    waiting: 'The four ledgers are stacked in the guard post at the north gate of Amberford. They can only be taken while nobody sees you: use Vanish first, then take each one and bring them to Nix beside the Net Loft.',
    check: 'Four ledgers, cousin? And nobody shouting?',
    thanks: 'One, two, three, four, and not a shout from the gate. Pike will count that shelf tonight and decide he miscounted this morning. Lovely man. Terrible counter.\n\nNow hush a moment, cousin, I am reading. This fourth one has been out of my keeping before. Somebody has written prices in the margins, in grey. Our secrets, sold by the page. Come back when I have stopped swearing.',
  },
  {
    id: 'hush-stew', title: 'A Stew for Robbers', giver: 'nix', turnIn: 'nix', calling: 3, after: 'hush-ledgers', level: 12, xp: 640, goal: { ware: 'hush-pot', count: 3, label: 'cook pots dosed' },
    offer: 'I have stopped swearing, cousin, mostly. Beside every grey price stands the same buyer: the camp on the Willow Road. The robbers have been buying what we know. Which cart, which day, what is under the canvas.\n\nSo they get a present. This powder kills nobody. I do not keep the other kind. It only turns a belly inside out for two days, and nobody forgets it. Go to their camp, west of the road. Three cook pots stand on the fires. Put the powder on your Poisoned Blade and give each pot a stir.',
    waiting: 'Go to the robbers\' camp west of the Willow Road and use Poisoned Blade at each of the three cook pots. Then come back to Nix beside the Net Loft on the Fishers\' Shore.',
    check: 'You smell of woodsmoke, cousin. Three pots?',
    thanks: 'Three pots, and they will have supper within the hour. By midnight the whole camp will be behind the willows, wishing it had taken up farming. Nobody dies of it. They only remember.\n\nAnd while they are busy remembering, cousin, nobody is watching their store. Catch your breath and hold this knot for me. There are things lying in that camp that were never theirs.',
  },
  {
    id: 'hush-back', title: 'What Was Never Theirs', giver: 'nix', turnIn: 'nix', calling: 3, after: 'hush-stew', xp: 700, goal: { ware: 'hush-loot', count: 5, label: 'bundles taken back unseen' }, rewards: ['shadow-shroud', 'silver-ring'],
    offer: 'Listen to that, cousin. No, you cannot hear it from here, but I can imagine it: a whole camp groaning. Nobody there is looking at anything but the ground.\n\nFive bundles lie among their tents. A carter\'s winter cloth, a farmer\'s seed money, somebody\'s wedding linen. None of it was ever theirs, and all of it is missed by people poorer than any of us. Go back, use Vanish first so that not even a sick robber sees you, and take the five bundles. I know the doors they belong to.',
    waiting: 'Five bundles of stolen goods lie in the robbers\' camp west of the Willow Road. They can only be taken while you are unseen: use Vanish first, then take each bundle and bring them to Nix beside the Net Loft.',
    check: 'Put them down gently, cousin. All five?',
    thanks: 'Five. This one is Hollowheel\'s, I know that stitching. They will all be on the right doorsteps before the lamps are lit, and nobody will know whom to thank. That is how we like it.\n\nBut the Hand does thank its own, cousin. Pick something off my shelf. It comes from the Hand\'s store, so nobody poorer than you is missing it. I checked.',
  },
  {
    id: 'hush-casks', title: 'Chalk on the Casks', giver: 'nix', turnIn: 'nix', calling: 3, after: 'hush-back', level: 13, xp: 640, goal: { ware: 'hush-cask', count: 4, label: 'marked casks found' },
    offer: 'Here is what will not let me sleep, cousin. The robbers take the goods on the road. But somebody sells them on, and you cannot roll stolen casks through the north gate past Pike. Even Pike would count those.\n\nSo they go under the town. One of ours swears she has seen casks in the Sunken Cellars with a stroke of grey chalk on the lid. Go down and find four of them. Look in the wine vault and the brewery. Touch nothing else, just read the mark and tell me how it is drawn.',
    waiting: 'Find the four casks marked with a stroke of grey chalk in the Sunken Cellars under Amberford: they stand in the wine vault and in the brewery. Then tell Nix on the Fishers\' Shore what you saw.',
    check: 'You have cobwebs in your hair, cousin. How is the stroke drawn?',
    thanks: 'One stroke, slanting left, with a little hook at the foot. Wait. Let me put the needle down.\n\nI know that hook, cousin. I taught the hand that draws it to tie its first knot. He was one of ours, years ago, until he worked out that what we carry is worth more sold than delivered. He calls himself the Grey Factor now. I had hoped he was dead. No. I had hoped he was sorry.',
  },
  {
    id: 'hush-seal', title: 'The Harbour Seal', giver: 'nix', turnIn: 'nix', calling: 3, after: 'hush-casks', level: 14, xp: 900, goal: { ware: 'hush-seal', count: 1, label: 'the harbour seal taken' },
    offer: 'I asked round the landing stages, cousin, and it is worse than chalk. The harbour seal is gone from its drawer. Whatever carries that seal leaves Amberford unopened and unasked. With it the Grey Factor could ship half the town downriver in casks.\n\nHe has not used it yet. He hid it first, in the one place nobody goes: the Cellar Matron\'s den, at the bottom of the Sunken Cellars. Right under her. Do not fight her, you would wake the whole cellar. Use Vanish first, take the seal, and leave her dreaming.',
    waiting: 'The harbour seal lies in the Cellar Matron\'s den, the deepest room of the Sunken Cellars under Amberford, beyond the gate hall. It can only be taken while you are unseen: use Vanish first, then take it and bring it to Nix.',
    check: 'You are breathing, cousin, so she is sleeping. Have you got it?',
    thanks: 'There it is. Heavier than it looks, is it not? Whole fortunes have gone downriver under that bit of brass.\n\nIt will be back in its drawer before anybody at the landing stages has finished breakfast, and nobody will know it ever went for a walk. So: no seal for the Factor. Now go up to the Kettle, cousin. Sorrel has been practising her handwriting, and that is never good news for somebody.',
  },
  {
    id: 'hush-notices', title: 'In a Careful Hand', giver: 'sorrel', turnIn: 'sorrel', calling: 3, after: 'hush-seal', xp: 520, goal: { ware: 'hush-notice', count: 4, label: 'forged notices posted' }, carries: 'forged-notices',
    offer: 'Do you know what a man\'s handwriting is? A door he forgets to lock. I have had three of the Grey Factor\'s letters on this table since noon, and by now I write his hook better than he does.\n\nHere are four notices in his own hand. They call his buyers to a meeting he knows nothing about. Post them on four notice boards in town, where his people read. What will he do when they all turn up? What would you do? Go on. And do not smudge them, the ink is younger than it looks.',
    waiting: 'Post the four forged notices on the notice boards of Amberford, one on each of four boards. Then come back to Sorrel in the Golden Kettle.',
    check: 'Four boards. Did anybody watch you pin them, and would you know if they had?',
    thanks: 'Good. By supper every one of his buyers will have read that the Grey Factor wants them at the old drowned mill, in his own unmistakable hand. Can he tell them he never wrote it? Who would believe a man like that?\n\nHe will be uneasy now, and when he is uneasy he walks. Always the same walk. Would you like to know where a careful man keeps his pay? Then we shall go walking with him.',
  },
  {
    id: 'hush-tail', title: 'A Shadow\'s Shadow', giver: 'sorrel', turnIn: 'sorrel', calling: 3, after: 'hush-notices', level: 15, xp: 760, goal: { ware: 'hush-step', count: 4, label: 'steps of the walk shadowed' },
    offer: 'He walks the Fishers\' Shore before every meeting, to settle his nerves and count his money in his head. Always the same way: first the Smokehouse, then the Net Loft, then the landing stage, and last the Fishers\' Hut. And at each he stops and looks round. Careful men are so easy to predict, are they not?\n\nBe at each place before he is, in that order, and use Vanish before he turns his head. Do not follow his heels. Be his shadow\'s shadow. And listen at the hut: that is where he mutters.',
    waiting: 'Follow the Grey Factor\'s walk along the Fishers\' Shore and use Vanish at each stop, in this order: first the Smokehouse, then the Net Loft, then the landing stage, and last the Fishers\' Hut.',
    check: 'He looked round four times. What did he see?',
    thanks: 'The shore, four times over, and nobody on it. I do admire good work.\n\nAnd at the hut? "Three locks, where the dead keep watch." So that is where he keeps his pay: in the Root Barrow, among people who will never ask for a share. Clever. Would the Watch ever look there? Would you? Go and see Nix. She has something to lend you, and she will pretend not to mind.',
  },
  {
    id: 'hush-locks', title: 'What the Dead Keep Locked', giver: 'nix', turnIn: 'nix', calling: 3, after: 'hush-tail', xp: 780, goal: { ware: 'hush-lock', count: 3, label: 'grave locks picked' }, carries: 'lockpicks',
    offer: 'Sorrel told me. Three locks, where the dead keep watch. He always did think the dead were on his side, cousin, because they never argue.\n\nHere. My picks. They were my mother\'s, and her mother\'s, and if you bend one I shall hear it from here. The grave locks are in the west crypt and the east crypt of the Root Barrow, off the Willow Road. Open all three. Whatever he has laid by in there was taken from somebody, and every piece of it is going home. Not a coin stays with us.',
    waiting: 'Pick the three grave locks in the west and east crypts of the Root Barrow, off the Willow Road: you need Nix\'s lockpicks for it. Then bring what you find to Nix on the Fishers\' Shore.',
    check: 'Show me the picks first, cousin. Straight? Good. Now the rest.',
    thanks: 'A baker\'s ring. Hollowheel\'s harvest purse. Coin from carts that never reached the gate. He was not poor, cousin, and he took from people who count twice before they buy bread. That is our rule broken clean in half, by somebody I taught it to myself.\n\nIt all goes home tonight. And he has nothing left: no seal, no buyers, no pay. Go and tell Sorrel. She will know where a man goes when he has nothing left.',
  },
  {
    id: 'hush-factor', title: 'The Grey Factor', giver: 'sorrel', turnIn: 'sorrel', calling: 3, after: 'hush-locks', level: 16, xp: 1200, goal: { ware: 'factor', count: 1, label: 'the Grey Factor outplayed' },
    offer: 'Where does a man go when he has nothing left? To the meeting he never called, to see who else was fooled. He is at the old drowned mill by the creek pools, east of the Willow Road, and he is alone. His buyers are still holding their bellies.\n\nHe will want to talk. He talks beautifully, he learned it here, at this table. He will offer you a share, then a larger one. Do not let him finish a sentence. Outplay him, and leave him breathing for the Watch to find. Even he would be missed by somebody.',
    waiting: 'The Grey Factor waits at the Drowned Mill by the creek pools, east of the Willow Road. Find him there and outplay him, then come back to Sorrel in the Golden Kettle.',
    check: 'You are back, and you are not richer. So he did offer?',
    thanks: 'Of course he offered. Half, was it? He offered me half once, at this very table. I told him what I tell Hulda: nothing for me, thank you.\n\nPike will find him at sunrise, tied with a knot only net menders know, his own accounts pinned to his coat. Pike will believe he solved it all by himself. Shall we let him? The town is safer, and nobody knows why. That is the work. Come back to this table soon. There is one thing I have never done.',
  },
  {
    id: 'hush-hand', title: 'The Quiet Hand', giver: 'sorrel', turnIn: 'elowen', calling: 3, after: 'hush-factor', level: 17, xp: 1300, coins: 80, gift: 'nightglass-dagger',
    offer: 'Hulda? One cup of amber wine, please. Yes, I am ordering. Yes, I shall pay. Do close your mouth, dear, people are looking.\n\nIt is not for me. It is for you. You listened, you lifted, you carried, you put back, and nobody in Amberford could say that you were ever there. Do you know how rare that is? Drink it slowly. Then go and see Elowen at the Hall of Callings. I believe something in her ledger has been troubling her, and I should hate her to lose sleep over a blank.',
    waiting: 'Go and see Elowen, Keeper of Callings, at the Hall of Callings on Amberford\'s Market Bank.',
    check: 'Ah, it is you. Would you look at this page with me? I do not trust my own eyes this morning.',
    thanks: 'The blank beside your name is gone. It reads "Quiet Hand" now, in a careful hand that is not mine, pressed hard, as if the writer had never set those two words down before. I keep this ledger locked, and the lock has not been touched. And this dagger was lying across the page, which is no way to treat vellum.\n\nThere is a line beneath it, very small: "Take nothing that will be missed by someone poorer than you." I have sworn people to worse. So that is the word I could not find. Take your dagger off my book. And if you should meet whoever writes so neatly, tell them the Keeper of Callings has never heard of them, and is grateful.',
  },
  {
    id: 'hush-evening', title: 'Evening Post', giver: 'nix', turnIn: 'nix', calling: 3, after: 'hush-hand', daily: true, xp: 180, goal: { ware: 'hush-evening', count: 4, label: 'evening drops emptied' },
    offer: 'Evening, cousin. Hold this a moment. The town does its talking by day and its writing at dusk, and by the time the lamps are lit, four drops along the Fishers\' Shore are full again. Every evening. Regular as the last ferry.\n\nI would go myself, but a net mender poking behind fish barrels at nightfall gets asked questions. Nobody asks you anything, do they? Empty the four and bring me what is in them. Unread, mind.',
    waiting: 'Empty the four evening drops on the Fishers\' Shore and bring what is in them to Nix beside the Net Loft.',
    check: 'All four, cousin? And all unread?',
    thanks: 'Four drops, and the shore none the wiser. Put them in the basket under the floats, cousin, not that one, the other one.\n\nHalf of this is gossip and half of the rest is wrong. But somewhere in here somebody poorer than us is asking for help, quietly, and now it will reach the right ear. Same again tomorrow? The town never stops writing.',
  },
  // Pirate Cove.
  {
    id: 'isle-passage', title: 'A Berth on the Brine Lark', giver: 'tilda', turnIn: 'kett', level: 17, xp: 300,
    offer: 'You have walked round this lake twice, I counted. Sixty-one lamps, and you have looked at every one. That is the look of someone who has run out of water.\n\nThe lake is not the end of it. There is a ship at the landing stages on the Fishers\' Shore, the Brine Lark, broad as a barn and in less of a hurry than I am. She sails for Pirate Cove, out on the salt. Tell Bosun Kett I sent you, and keep your purse on the inside.',
    waiting: 'The Brine Lark lies at the landing stages on the Fishers\' Shore, in the south of Amberford. Go aboard, and during the crossing speak to Bosun Kett Marrow at the helm.',
    check: 'Tilda Reed sent you? Then let go of the rail. It isn\'t going anywhere, and neither are you.',
    thanks: 'You walk like a table with one short leg. No shame in it. The lake teaches people that water lies still, and then they meet the real thing.\n\nKnees soft. Eyes on the far water, not on your boots. There, see? It passes, sure as the ebb. Tilda only sends me the ones her lake has got too small for. Stay by the helm. I\'ll tell you about Pirate Cove before Pirate Cove tells you itself.',
  },
  {
    id: 'isle-landing', title: 'Pirate Cove Does Not Ask', giver: 'kett', turnIn: 'ondra', after: 'isle-passage', xp: 300,
    offer: 'See that smudge? Give it an hour and it\'ll have palms on it. That\'s Pirate Cove. Half of it used to be pirates. The other half still is, but they\'ve taken up paying for things.\n\nOne rule, and it has two ends. Nobody asks where you\'re from. Everybody pays their score. Break the first and they\'ll stop talking to you. Break the second and Grizel will start. When we tie up, go to the head of the pier and give your name to Harbourmaster Ondra Vane. Only the name.',
    waiting: 'When the Brine Lark has tied up in Pirate Cove, go to the head of the pier. Harbourmaster Ondra Vane stands there with the harbour book: give her your name.',
    check: 'Name. Only the name. Where you are from is not a column in this book.',
    thanks: 'There. "One more, unexplained." It is the commonest entry I have. The cook is unexplained, half the shipyard is unexplained, and I was unexplained myself for six years. Nobody died of it.\n\nYou are in the book now, so the harbour feeds you, and you pay your score at the Barnacle and Bell. If you wish to be useful: Cook Sibbet, at his pot outside the tavern, has lost his stores, and Grizel is running short of limes.',
  },
  {
    id: 'isle-hardtack', title: 'Hardtack and Worse', giver: 'sibbet', turnIn: 'sibbet', after: 'isle-landing', level: 18, xp: 520, goal: { ware: 'isle-crate', count: 5, label: 'crates of biscuit saved' },
    offer: 'The lighter went down off the Wreck Strand with all my stores in it. Of course it did. Things that float are only things that haven\'t sunk yet.\n\nFive crates of ship\'s biscuit have washed up there, east of the town, and the crabs are at them. Now, biscuit. Biscuit is the one food that has never let anybody down, because nobody ever hoped for anything from it. Dipped in broth, though, with a little lime. Bring me my five crates before the crabs learn that.',
    waiting: 'Five crates of ship\'s biscuit lie washed up on the Wreck Strand, on the east coast of the island. Lift them out of the sand and bring them to Cook Sibbet at his pot outside the Barnacle and Bell.',
    check: 'Crates. I had made my peace with never seeing them again.',
    thanks: 'All five. Wet at the corners, chewed at one end, and still biscuit. You can\'t kill it. I\'ve tried, with cooking.\n\nThat\'s the harbour fed for a week, and fed sadly, which gives them something to complain of. But those crabs have tasted my stores now, and a crab doesn\'t forget a free meal. Neither do I. I have had a thought about that.',
  },
  {
    id: 'isle-crabs', title: 'Claws for the Pot', giver: 'sibbet', turnIn: 'sibbet', after: 'isle-hardtack', xp: 600, goal: { ware: 'crab', count: 8, label: 'reef crabs caught' },
    offer: 'The crabs ate the harbour\'s biscuit. So the harbour will eat the crabs. It\'s the only justice I\'ve ever seen work, and I mean to watch it work with butter.\n\nEight reef crabs, off the Wreck Strand. The big ones, with claws like a shipwright\'s tongs. Mind your fingers: they\'ll fight you for it, and I can\'t say they\'re in the wrong. I\'d be cross too. But I have a pot and they have not, and that is how the world is arranged.',
    waiting: 'Catch eight reef crabs on the Wreck Strand, on the east coast of the island, and bring them to Cook Sibbet outside the Barnacle and Bell.',
    check: 'Is that claws I hear rattling? Don\'t tell me. Let me hope for a moment.',
    thanks: 'Eight. Look at the weight of them. Fed on my own biscuit, so in a way I raised them.\n\nButter, lime, a spoon of Grizel\'s cane, and nobody speaks to me until it\'s done. For as long as this takes to cook there is nothing wrong with the world. After that, I expect, it will rain. Come back at supper. You caught them. You get the claws.',
  },
  {
    id: 'isle-grog', title: 'The Barnacle\'s Own', giver: 'grizel', turnIn: 'grizel', after: 'isle-landing', level: 18, xp: 520, goal: { ware: 'isle-grog', count: 6, label: 'cane and limes gathered' },
    offer: 'Ha! Look at you, all salt and no supper. Sit down. No, stand up, I need you. The Barnacle\'s Own is nearly out, and a tavern without its grog is just a room where people owe me money.\n\nIt wants sugar cane and limes, and both grow in the Chatter Grove, in the middle of the island. The monkeys think they own the lot. They\'ve never paid a score in their lives, so I don\'t see how. Six good handfuls, sweet one, and wear a hat. They throw things.',
    waiting: 'Gather six lots of sugar cane and limes in the Chatter Grove, in the middle of the island, and bring them to Grizel at the Barnacle and Bell.',
    check: 'Tide and tar, is that lime I smell on you? Come here and let me see!',
    thanks: 'Six! And you\'ve still got both ears, so the monkeys were in a good mood. Ha!\n\nCane in the press, limes in the pot, and by tonight this harbour will be singing, badly. Your first cup is on the house. The second goes on the slate like everybody else\'s. I love you like my own, and my own pay their scores.',
  },
  {
    id: 'isle-bottles', title: 'Letters Nobody Sent', giver: 'tam', turnIn: 'tam', after: 'isle-landing', level: 18, xp: 520, goal: { ware: 'isle-bottle', count: 6, label: 'bottles found' },
    offer: 'Want in on a secret? Costs you nothing. Well, it costs you a walk. Look: bottles. I find them on the west beach by the Still Lagoon, and every one has a strip of paper in it. Same writing on all of them, very curly.\n\nI\'ve read them, obviously. They\'re just out of order, so they don\'t count yet. Six more and it\'ll make sense, I\'m nearly sure. I can\'t go, Grizel has me running eggs. You fetch the bottles, I\'ll do the thinking. That\'s half each. That\'s fair, tide\'s honour.',
    waiting: 'Pick up six bottles along the beach by the Still Lagoon, in the west of the island, and bring them to Tam Halfpenny at the harbour.',
    check: 'Six? Don\'t shake them! The words fall to the bottom.',
    thanks: 'Lay them out on the plank. This one first, then that one. No, that one, it has the big letter.\n\nRight. I\'ve read it. Now you read it out loud, and I\'ll stop you if you get it wrong. Go on. Slowly, mind. Some of us like to listen properly.',
  },
  {
    id: 'isle-letter', title: 'To the Keeper of the Light', giver: 'tam', turnIn: 'ansel', after: 'isle-bottles', xp: 320,
    offer: 'So that\'s what it says. I knew that. Mostly.\n\n"To Ansel Wick, keeper of the Light." And no name at the bottom, only a little pearl somebody drew. "I did not leave. I was kept." That\'s old Ansel, out on the east horn of the bay. He shouts at me when I climb his rocks. He\'s been asking the boats for a letter since before I was born. Take it to him. No charge. I don\'t bargain on this one.',
    waiting: 'Take the letter to Ansel Wick at the Light, the lighthouse on the east horn of the harbour bay.',
    check: 'If Tam sent you about my rocks, the answer is still no. What is that in your hand?',
    thanks: '"I did not leave. I was kept." Again. Let me read it again. Yes. That is her pearl. Nobody else draws it with the shine on the left side.\n\nEleven years I have told this harbour that she left me for the sea. I said it so often that I came to believe it. Give me a moment. No, do not go. Only give me a moment.',
  },
  {
    id: 'isle-oil', title: 'A Dark Light', giver: 'ansel', turnIn: 'ansel', after: 'isle-letter', xp: 640, goal: { ware: 'isle-beacon', count: 3, label: 'beacon lamps lit' }, carries: 'lamp-oil',
    offer: 'The Light has been dark five weeks, and the whole harbour has been kind enough not to mention it. It is my knee. It will not take the headland path, and the three beacon lamps stand out there on the rock.\n\nTonight it burns. If she was kept, then one day she may get loose, and she will need something to steer by. I will not have it said that the Light was dark that night. Here is the oil. Mainland lamps drink dew. Mine want feeding. Fill all three and light them.',
    waiting: 'Carry the lamp oil out along the headland by the Light, on the east horn of the bay. Fill each of the three beacon lamps there and light it.',
    check: 'I have been watching the headland from the door. Tell me I counted right.',
    thanks: 'Three. I can see all three from my chair. I had forgotten how far it throws. Clear out past the reef.\n\nI shall sit up tonight. I have sat up a great many nights, mind you, but always in the dark, and that is only waiting. With the lamps lit it is keeping watch. There is a difference. I hope you never have cause to learn it.',
  },
  {
    id: 'isle-spyglass', title: 'Three Looks at the Sea', giver: 'liss', turnIn: 'liss', after: 'isle-landing', level: 19, xp: 620, goal: { ware: 'isle-lookout', count: 3, label: 'lookouts used' }, carries: 'spyglass',
    offer: 'You. You have two eyes and nothing to do. I have a chart to finish, and people keep telling me things about the sea. "A few sails." "Some boats." A few is not a number.\n\nThis is my spyglass. It is worth more than the Shipwright\'s Shed and everyone in it. Drop it and I will draw you onto every chart I ever make, as a rock. Look out to sea from three places: the north-west headland, the foot of Gallows Rock, the south point. Tell me what moves. Count it.',
    waiting: 'Take the spyglass to the three lookouts and look out to sea from each: the north-west headland, the foot of Gallows Rock in the south-east, and the south point. Then report to Liss Farwater at her table by the Shipwright\'s Shed.',
    check: 'Is the glass whole? Show me the glass first. Then talk.',
    thanks: 'Red sails. How many? No, not "a lot". Four off the headland, three under the Rock, five past the point. Twelve. Yesterday the fishers said "some".\n\nTwelve red sails standing off an island that has only one harbour. I will put them on the chart in pencil. I should very much like to be able to rub them out again. You may go. You counted. That is rarer than you think.',
  },
  {
    id: 'isle-map', title: 'A Map in Four Minds', giver: 'liss', turnIn: 'liss', after: 'isle-spyglass', xp: 620, goal: { ware: 'isle-chart', count: 4, label: 'pieces of the chart found' },
    offer: 'Do not ask me how my morning went. I will tell you. I laid my best chart out to dry, two years of soundings, every reef on the west side, and the monkeys of the Chatter Grove came down and tore it in four. Four monkeys, one piece each. I am told this shows a sense of fairness.\n\nThe pieces are in their nests in the grove. I would go myself, but I would say things, and they would remember my face. Bring me all four. Do not fold them. Do not let anything eat them.',
    waiting: 'Find the four pieces of the chart in the monkeys\' nests in the Chatter Grove, in the middle of the island, and bring them to Liss Farwater by the Shipwright\'s Shed.',
    check: 'Four? Flat? Give them here. Carefully. More carefully than that.',
    thanks: 'North-west quarter. South. The lagoon. And the east strand, with a bite out of it, which I shall take up with the monkey concerned.\n\nIt will mend. Paste, patience, and nobody breathing near me until dusk. Paper forgives you, if you are careful. People never manage it. Come back when the paste is dry. There is something on this chart that I did not put there.',
  },
  {
    id: 'isle-dig', title: 'Where the Ink Runs Out', giver: 'liss', turnIn: 'liss', after: 'isle-map', xp: 760, goal: { ware: 'isle-cross', count: 3, label: 'crosses dug up' }, rewards: ['corsair-sash', 'tidewalker-boots', 'reef-buckler'], carries: 'spade',
    offer: 'Look at it. Mended, flat, perfect, and three crosses on it that I never drew. One by the Still Lagoon, one behind the Shell Shrine, one on the Wreck Strand. It is where the ink ran when the monkeys had it. That is all it is. Blots.\n\nI do not believe in treasure. I believe in ink. But a cross on a chart is a claim, and I will not have my chart claim things that are not there. Take the spade. Dig at all three, find nothing, and let me sleep.',
    waiting: 'Take the spade and dig at the three crosses on the chart: by the Still Lagoon in the west, behind the Shell Shrine in the south, and on the Wreck Strand in the east. Then go back to Liss Farwater by the Shipwright\'s Shed.',
    check: 'Three holes and nothing in them. Say it. Why are you not saying it?',
    thanks: 'A strongbox. Out of a blot. With a grey heron on the lid, so it went down with that wreck on the strand and has sat there ever since, waiting for a monkey to spill my ink.\n\nI do not believe in treasure. I am writing that down, so that I remember it. Whatever is inside is yours: I only want the box\'s measurements, for the chart. Two blots and a strongbox. It will be the most honest chart on the island.',
  },
  {
    id: 'isle-parrots', title: 'Every One of Them Knows a Secret', giver: 'maro', turnIn: 'maro', after: 'isle-landing', level: 19, xp: 600, goal: { ware: 'isle-cage', count: 4, label: 'parrots lured home' }, carries: 'seed-cake',
    offer: 'Eh? Come round to this ear. I\'ve a trouble, and it\'s a loud one. My four have got out, Pepper, Biscuit, Madam and Squall, and a parrot only says what it\'s heard. Mine sit by the Chandlery all day. They\'ve heard everything.\n\nThe word for the powder store. What Grizel thinks of the Harbourmaster\'s hat. What I sing in the wash tub. All of it, at the top of their voices, all over the island. I\'ve set their cages out where they\'ve settled. They\'ll walk in for seed cake and for nothing else. Here\'s a bag of it.',
    waiting: 'Take the seed cake to the four cages and lure a parrot into each: one cage stands at the Battery, one in the Chatter Grove, one by the Still Lagoon and one at the Shell Shrine. Then come back to Old Maro by the Chandlery.',
    check: 'Are they in? Did they say anything? No. Don\'t tell me what they said.',
    thanks: 'All four, and the doors latched! Hush, Madam. Hush! She had that one from Dorro, not from me.\n\nI\'m obliged to you. So is the harbour, though it had better never know why. If Squall told you anything on the way, about the wash tub, say, I\'d take it kindly if you forgot it. I\'ll have the powder store\'s word changed tonight. I thought of "seed cake". Nobody would guess that.',
  },
  {
    id: 'isle-monkeys', title: 'The Spectacle Thief', giver: 'juna', turnIn: 'juna', after: 'isle-landing', level: 19, xp: 520, goal: { ware: 'isle-banana', count: 6, label: 'bunches of bananas gathered' },
    offer: 'Stand still a moment, so that I can tell you from the tree. Thank you. I must ask a favour, and it is a slightly foolish one. A monkey has my spectacles. A young one. He wears them on top of his head, which is not where they go, and without them I cannot find my own shrine\'s steps.\n\nI am not angry. The monkeys do not steal: they borrow, and then they trade. The price is always bananas. Six bunches, ripe, from the jungle round the shrine. I would pick them myself, but I have twice picked a wasps\' nest.',
    waiting: 'Gather six ripe bunches of bananas in the jungle round the Shell Shrine, in the south of the island, and bring them to Juna Shellback at the shrine.',
    check: 'Something yellow is coming towards me. I am going to hope it is you.',
    thanks: 'Six bunches, and ripe: I can tell by the smell, which is the one sense the monkeys have left me.\n\nNow, this is only the price. The trade itself is another matter, and it is not made with the young one who has them on his head. It is made with his grandfather. He is old, he is grey, and he will not be hurried. Sit a moment, and I will tell you how to be polite to him.',
  },
  {
    id: 'isle-king', title: 'An Audience', giver: 'juna', turnIn: 'juna', after: 'isle-monkeys', xp: 420, goal: { ware: 'isle-trade', count: 1, label: 'the trade made' }, carries: 'bananas',
    offer: 'In the Chatter Grove lies a fallen idol, older than my shrine, and on its head sits the old grey one. The others bring him everything they find. He decides what it is worth. I call him the Harbourmaster, though not where Ondra can hear.\n\nTake your six bunches back, carry them to him and lay them down before the idol. Do not hand them to him: that is begging. Then wait. He will consider them for an unreasonably long time. I hurried him once, seven years ago. He has not forgotten, and neither has my hat.',
    waiting: 'Carry the bananas to the fallen idol in the Chatter Grove, in the middle of the island, and lay them down before the old grey monkey who sits on it. Then return to Juna Shellback at the Shell Shrine.',
    check: 'Did he take them? And did you wait? You have the look of someone who waited.',
    thanks: 'My spectacles. Oh, there you all are. Leaves have edges. You have a face, and rather a kind one.\n\nHe sent them back wiped clean, do you see? That is his way of saying the price was fair. Now let me look at my shrine properly, for the first time in a month. I have been bowing to it from memory, and I have a feeling my memory was being polite.',
  },
  {
    id: 'isle-idols', title: 'What Was Taken from the Shrine', giver: 'juna', turnIn: 'juna', after: 'isle-king', xp: 760, goal: { ware: 'isle-idol', count: 4, label: 'shell idols taken back' },
    offer: 'I was right about my memory. Four niches, four shell idols, and for a month I have been bowing to four empty holes and thinking how tidy the shrine looked.\n\nThe Redtide crew took them. They carried them off to Deadman\'s Hollow, their camp in the south-west, to set by the fire as trophies. They do not know what they are. This shrine keeps the sea quiet. It is the reason the bay is a bay and not a graveyard. I should like them back before the sea notices that nobody is asking.',
    waiting: 'Take back the four shell idols from Deadman\'s Hollow, the Redtide camp in the south-west of the island, and carry them to Juna Shellback at the Shell Shrine. The crew will not hand them over.',
    check: 'I hear shells knocking together. Gently, please. They are older than the harbour.',
    thanks: 'One, two, three, four. Back in their niches, and each one facing the water, as it should. Listen to the surf. It has dropped by half. You did that.\n\nThey used one as a cup, I think. It smells of grog. I shall wash it and say nothing to it about the matter. The sea is quiet again, here. But there is another shrine, lower down, and I do not think anyone is keeping that one.',
  },
  {
    id: 'isle-bells', title: 'Three Bells for a Storm', giver: 'ondra', turnIn: 'ondra', after: 'isle-oil', level: 19, xp: 620, goal: { ware: 'isle-bell', count: 3, label: 'storm bells rung in order' },
    offer: 'The glass has fallen two marks since noon, and eleven boats are out past the reef. I have their names here. I should like to tick every one of them tonight.\n\nPirate Cove calls its boats home with three storm bells, rung from east to west. First the bell at the Light. Then the bell on the pier. Last the bell at the Battery. In that order and no other. Rung out of order they mean "stay out", and I will not write eleven lines because somebody could not count to three.',
    waiting: 'Ring the three storm bells in this order: first the bell at the Light on the east horn, then the bell on the pier, and last the bell at the Battery on the west horn. Then report to Harbourmaster Ondra Vane at the head of the pier.',
    check: 'East, middle, west. I listened. So did eleven boats.',
    thanks: 'Light, pier, Battery. Correct, and in good time. Look out past the reef: they are turning. Nine lanterns. Ten. There is the eleventh, late as ever. That will be the Hake sisters.\n\nEleven ticks. I enjoy a full column more than I can decently say. The storm may now do as it pleases: it will find the bay full and the sea empty. Thank you. That is in the book too.',
  },
  {
    id: 'isle-redtide', title: 'Red Sails', giver: 'rook', turnIn: 'rook', after: 'isle-landing', level: 20, xp: 900, goal: { ware: 'cutthroat', count: 10, label: 'Redtide crew defeated' },
    offer: 'I sailed under the red sail nine years. I\'m not proud of it, and I\'m not going to weep about it for you. I\'m telling you so you know I don\'t ask this lightly.\n\nI know what they do to a harbour that pays its scores. I helped do it, twice. First the slate burns, then the tavern, then they ask who kept the book. They\'re on the jungle path and all round Deadman\'s Hollow. Ten of them fewer, and the rest start counting. I\'d go myself. I\'ve done enough of it myself.',
    waiting: 'Defeat ten of the Redtide crew on the jungle path and round Deadman\'s Hollow, in the south-west of the island. Then come back to Rook Saltlip on the path south of the town.',
    check: 'You\'re back, and that\'s not your blood. How many?',
    thanks: 'Ten. I\'d know most of them if you told me their faces. Don\'t tell me their faces.\n\nIt was needed. I keep saying that, and it keeps being true, and it never once makes it lighter. The rest will sit close to the fire tonight and count heads. Frightened crews count badly. That only leaves the two who do the frightening.',
  },
  {
    id: 'isle-bosuns', title: 'The Two Bosuns', giver: 'rook', turnIn: 'rook', after: 'isle-redtide', xp: 1000, goal: { ware: 'bosun', count: 2, label: 'bosuns brought down' },
    offer: 'Saltscar doesn\'t keep that crew. Hob and Nail keep it, his two bosuns. Hob laughs when he hits you. Nail doesn\'t laugh at anything, and of the two I\'d take Hob. Half that crew would row home tomorrow if those two weren\'t standing behind them.\n\nThey\'re in the Hollow, and they stand together. Always have: back to back, since before I joined. Don\'t go alone. I mean that. Bring friends, as many as will come, and don\'t let the two of them split you. Take them down and the Redtide comes apart at the seams.',
    waiting: 'Bring down Hob and Nail, the two Redtide bosuns, in Deadman\'s Hollow in the south-west of the island. They are strong and they stand together: do not go alone, bring friends.',
    check: 'Both of them? Don\'t nod. Say it, so I hear it said.',
    thanks: 'Both. Tide and tar. I didn\'t think I\'d live to hear it.\n\nHob taught me my knots. Then he broke two of my fingers for tying them slow. I find I can remember both, and neither one gets in the other\'s way. By morning half the Redtide will be rowing for somewhere else. The half that stays is the half that likes it. And him.',
  },
  {
    id: 'isle-cannons', title: 'Powder and Patience', giver: 'dorro', turnIn: 'dorro', after: 'isle-redtide', level: 20, xp: 700, goal: { ware: 'isle-cannon', count: 3, label: 'cannons fired' }, carries: 'powder',
    offer: 'Longboats! Redtide longboats, tar take them, putting out for the harbour, and me with three guns and one good arm. Don\'t just stand there. No, do stand there, you\'re on my powder cloth. Off.\n\nMercy, Manners and Last Word. Seven spoons of powder each. Seven. Eight, and Manners takes your eyebrows off. Six, and you\'ve only cleared her throat. Ram it twice, not thrice. Stand to the left of Last Word, she kicks right. Here\'s the powder: I counted it this morning, and I\'ll count it again when you bring it back. Load them and fire all three!',
    waiting: 'Carry the powder to the three cannons at the Battery, on the west horn of the bay. Load each one and fire it at the Redtide longboats.',
    check: 'I heard three. I counted three. Was it seven spoons? Look me in the eye.',
    thanks: 'Three shots, three hits, and Last Word took the lead boat clean in two. Did you see her? Of course you did, you were standing on the correct side.\n\nThey\'re swimming for the Hollow, what\'s left of them. Saltscar\'s got no boats now. Mind, you ram like a baker, and you spilled near half a spoon by Manners. I saw. I\'ll sweep it up. Go on, before I say something kind.',
  },
  {
    id: 'isle-captain', title: 'Saltscar', giver: 'rook', turnIn: 'ondra', after: 'isle-bosuns', level: 21, xp: 1500, goal: { ware: 'saltscar', count: 1, label: 'Captain Saltscar defeated' }, rewards: ['heron-cutlass', 'saltglass-ring'],
    offer: 'His boats are on the bottom of the bay. Hob and Nail are down. So he\'ll be sitting at the fire in the Hollow, alone. He always sat alone when he lost.\n\nI won\'t come. I would hesitate. He pulled me out of the water when I was fifteen, and I spent nine years paying that score in other people\'s blood. You owe him nothing. That\'s why it has to be you. End it. And when it\'s done, don\'t come to me. Go to the Harbourmaster. She has a page that\'s been open too long.',
    waiting: 'Find Captain Mordane Saltscar at the fire in Deadman\'s Hollow, in the south-west of the island, and end it. Then go to Harbourmaster Ondra Vane at the head of the pier and tell her.',
    check: 'You have come from the Hollow. Is there something I should write down?',
    thanks: 'Then I have a page to see to. The first page of this book, from before the harbour was honest. It lists every captain who ever took what he liked from Pirate Cove. All struck out: drowned, hanged, dead of old age. All but one.\n\nMordane Saltscar. There. I have wanted to rule that line for twenty years, and my hand is quite steady. I sailed under him once. That is not in the book. Take these: the harbour pays its scores. And tell Rook it is finished.',
  },
  {
    id: 'isle-pearls', title: 'Black Pearls', giver: 'nem', turnIn: 'nem', after: 'isle-landing', level: 20, xp: 760, goal: { ware: 'isle-pearl', count: 6, label: 'black pearls gathered' },
    offer: 'Sit where the water cannot hear us. Further. Good. I dive for pearls, and I do not dive near the west cliff any more. Something has changed in there. The white ones are ours. The lagoon gives them. The black ones are not given.\n\nThey come from the Drowned Stair, the sea cave in the cliff beyond the lagoon. I went in once. I came out, and I have not whistled since. Bring six from the pools inside. Do not keep one. Juna at the Shell Shrine must see them. She will know whose they are.',
    waiting: 'Go into the Drowned Stair, the sea cave whose mouth is in the west cliff beyond the Still Lagoon, and gather six black pearls from the pools inside. Bring them to Nem Deepwell by the lagoon.',
    check: 'Do not hold them out to me. Put them on the cloth. How many?',
    thanks: 'Six. Look at them. No. Feel one. Cold. A pearl out of living water is never cold.\n\nI will carry them to Juna in the cloth, and I will not touch them with my skin. I think they are owed to something. And I saw them in there, when I went in. People, walking. Wet through, and walking. I knew the coat on one of them. I should like to tell you who they are.',
  },
  {
    id: 'isle-drowned', title: 'The Heron\'s Crew', giver: 'nem', turnIn: 'nem', after: 'isle-pearls', xp: 900, goal: { ware: 'drowned', count: 8, label: 'drowned crew laid to rest' },
    offer: 'They are the crew of the Grey Heron. She broke up on the east strand, you have seen her ribs there. But the sea carried her people round the island and set them down in the Stair. Now they walk it, up and down, as if they were still standing their watches.\n\nThey are not cruel. Understand that before you go. They are only unable to stop. The cook owed me a drink, and I would give a good deal not to collect it. Lay eight of them down. It is not killing. It is the kindest thing left to do.',
    waiting: 'Go into the Drowned Stair, in the west cliff beyond the Still Lagoon, and lay eight of the drowned crew to rest. Then come back to Nem Deepwell by the lagoon.',
    check: 'You were in a long time. Did they go quietly?',
    thanks: 'Eight. I counted from here. Eight times the water in the cave mouth went still, the way a pot does when you lift it off the fire.\n\nThank you. I tied a knot for each of them, in the line I keep for my own dives. They had no one else to count them. But there are more below, and they will stand up again for as long as he sits down there, keeping them to their watches. Their captain. He wrote everything down. He was that kind.',
  },
  {
    id: 'isle-log', title: 'The Captain\'s Log', giver: 'nem', turnIn: 'nem', after: 'isle-drowned', level: 21, xp: 760, goal: { ware: 'isle-leaf', count: 5, label: 'leaves of the log found' },
    offer: 'A captain who writes everything down leaves it lying about. I saw leaves of the Heron\'s log in the Stair when I was inside, stuck to the rock like wet leaves in autumn. Five that I could see. I did not touch them. You do not read a dead man\'s book while he is still walking.\n\nBut I think we must. Nobody on this island knows why the Heron went down, or why her crew cannot lie still. He knew. Find the five leaves and bring them to me. I can read. My mother thought a diver should.',
    waiting: 'Find the five leaves of the Grey Heron\'s log in the Drowned Stair, in the west cliff beyond the Still Lagoon, and bring them to Nem Deepwell by the lagoon.',
    check: 'Five? Lay them on the line to dry. No. Give them here. I cannot wait.',
    thanks: '"Took the black pearls from the shrine below the tide. The crew uneasy. I am not." Then the storm. Then the same hand, slower: "We do not sleep."\n\nThe last leaf is in another hand. Curly. "He keeps one of us breathing, to write for him, since the drowned cannot hold a pen. I write his log. When he does not look, I write to the Light." And no name. Only a little pearl, drawn. Somebody is still alive down there.',
  },
  {
    id: 'isle-heron', title: 'What the Sea Wants Back', giver: 'nem', turnIn: 'juna', after: 'isle-log', level: 22, xp: 1600, goal: { ware: 'heroncaptain', count: 1, label: 'the Drowned Captain laid to rest' },
    offer: 'He is in the lowest chamber of the Stair, where the shrine below the tide stands. He is still guarding what he took. While he holds the pearls his crew cannot lie down, and whoever writes those letters cannot come up.\n\nI will not go with you. I came out of there once, and the sea does not make that offer twice. Lay him to rest. Then gather up everything he took and carry it to Juna at the Shell Shrine. She knows how to give a thing back. I only know how to bring them up.',
    waiting: 'Go down to the lowest chamber of the Drowned Stair, in the west cliff beyond the Still Lagoon, and lay the Drowned Captain to rest. Then carry the pearls to Juna Shellback at the Shell Shrine in the south.',
    check: 'You smell of deep water, and you are carrying something cold. Is he lying still?',
    thanks: 'Then we give them back. Not to my shrine: to the water, one at a time. One. Two. I shall not count aloud, the sea can count.\n\nThere, the last. Do you hear how quiet it is? Nobody down there is being kept any longer. Now look north, towards the Light. I have my spectacles, and I can see it plainly: a small boat coming round the east horn, one lantern in its bow, rowing for the Light.',
  },
  {
    id: 'isle-friend', title: 'Your Name in the Harbour Book', giver: 'ondra', turnIn: 'grizel', after: 'isle-heron', level: 22, xp: 1200, coins: 150, gift: 'pearl-pendant',
    offer: 'Stand there. I have something to correct, and I do not correct things. Ask anyone. A struck line is an untidy line, and I have kept this book tidy for twenty years.\n\nHere is yours. "One more, unexplained." I am striking out the last word. And I am writing after it, in ink, so that it stays: "of Pirate Cove". There. Do not thank me, it is only accurate. Now go to the Barnacle and Bell. Grizel has been keeping something for you, and she is very bad at keeping things. Go, before she bursts.',
    waiting: 'Go to the Barnacle and Bell, the tavern on the harbour bay of Pirate Cove. Grizel Two-Thumbs is waiting for you there.',
    check: 'There you are! Stop in the door a moment, sweet one. Let them all get a look at you.',
    thanks: 'Ha! Don\'t gape, they\'re all here for you. Sibbet\'s done his crab and nearly smiled. Dorro brought a spoon of powder for luck, counted twice. Liss has pinned up a chart with your name on a cove. Tam\'s selling the seat next to yours. Rook has the bench by the door, out of habit. And Ansel sent a lamp down for your table: he\'ll not leave his Light tonight, and I\'ll not be the one to ask why.\n\nNow hold still. A pearl, a white one, the honest kind. Nem brought it up, Brisa strung it, and I\'ve had it under the counter a week, near bursting. And look at the slate: your own line. Everybody in Pirate Cove owes me something. Now you do too. Welcome home.',
  },
  {
    // The bay's last chapter (Antonia, 2026-12-30: "connect a quest to him ... The final quest in the bay, and then
    // we continue ... we should start continuing to have more undead-type things happening"): the Heron's bosun
    // still keeps his watch in her wreck (src/belowdecks.ts) although the pearls are given back. So it was never
    // only the pearls, and what keeps the dead on their feet came down the old road from inland. The text says
    // nothing of whether the Landward Gate stands open: that is the Gathering's and the Tangle's to say.
    id: 'isle-watch', title: 'The Last Watch', giver: 'nem', turnIn: 'ondra', after: 'isle-friend', level: 22, xp: 1500, coins: 150, rewards: ['last-watch-lantern', 'bosun-tricorn', 'heron-watch-ring'], goal: { ware: 'heronbosun', count: 1, label: 'Bosun Marrow laid to rest' },
    offer: 'I counted wrong. I, of all people.\n\nI tied a knot for every one of the Heron\'s people that lies still, and when the pearls went back to the sea I thought the line was full. It is one short. Her bosun never went into the water. He stayed aboard when she struck, as a bosun does, and he is aboard still. Look at her ribs on the east strand after dark. There is a fire in her, and no living hand keeps it.\n\nThe pearls are given back, and he is on his feet all the same. So it was never only the pearls. Climb in through her broken side and lay him down. Mind him: he is a big man, and he has had years to practise his watch. Then tell the Harbourmaster what you found. She will want it in the book.',
    waiting: 'Climb into the wreck of the Grey Heron through the hole in her side, on the Wreck Strand in the east of the island, and lay Bosun Marrow to rest. Then go to Harbourmaster Ondra Vane at the head of the pier.',
    check: 'Sand to the knee and soot on your sleeve. You have been inside the Heron. Well?',
    thanks: '"Marrow, bosun of the Grey Heron. Stood his watch to the end, and some years past it." There. He is in the book, and a man who is in the book may lie down.\n\nNow hear what you have told me. The pearls are back in the sea, and he walked all the same. His fire burned for years, and nobody brought it wood. Then nothing in our water was holding him up. I have had letters from the mainland this past year that I filed under gossip: lamps that burn with nobody to fill them, and graves along the old road that do not stay shut.\n\nIt did not come up out of the sea. It came down that road, from far inland, beyond the Landward Gate. Take what he left, one piece, and choose well. I have begun a new page for whatever is walking down to us, and I have left room on it for your name.',
  },
  {
    id: 'isle-combing', title: 'Beachcombing', giver: 'tam', turnIn: 'tam', after: 'isle-bottles', daily: true, xp: 220, goal: { ware: 'isle-drift', count: 5, label: 'driftwood gathered' },
    offer: 'Every tide leaves something, and whoever gets there first owns it. That\'s the law. I made it up, but it\'s still the law.\n\nI need driftwood. Five good pieces, dry at the heart, off any of the beaches. The Shipwright pays me for it, and I pay you. In news. News is better than coin: you can spend coin only once, and I\'ve got none anyway. Deal? You have to say "deal". Otherwise it doesn\'t count.',
    waiting: 'Gather five good pieces of driftwood along the island\'s beaches and bring them to Tam Halfpenny at the harbour.',
    check: 'Is it dry at the heart? Knock on it. Go on, knock.',
    thanks: 'Five, and only one of them rubbish. I\'ll take it anyway. No, that\'s me being generous.\n\nYour pay, as agreed. Sibbet said something cheerful this morning and had to sit down. One of Maro\'s birds knows a new word, and Maro won\'t say which. And there\'s weather coming, or else there isn\'t. Come back tomorrow. The tide will have been, and I\'ll know more.',
  },
  // The Sheaflands, where the humans set out (src/sheaflands.ts).
  ...SHEAF_STORY,
  // The Drovers' Road, between the Sheaflands and Stagwall.
  ...DROVE_STORY,
  // The Lantern Spire: Hearthmoor's Great Lantern.
  ...SPIRE_STORY,
  // The Whitestair and the Brightseam Mine, the dwarves' and gnomes' snowed-in valley.
  ...FROST_STORY,
  // Vinegloom: what became of the Gilded Gull's landing party and of the Pale Watch (src/gloom.ts).
  ...GLOOM_STORY,
  ...STAG_STORY,
  // The Gathering: the four peoples meet in Pirate Cove (src/gathering.ts).
  ...GATHER_STORY,
  // The Wreckers' Hold, Pirate Cove's dungeon (src/wreckers.ts).
  ...HOLD_STORY,
  // The Howling Wilds, the jungle dungeon inland of Pirate Cove (src/wilds.ts).
  ...WILDS_STORY,
  // The Tangle: the mainland jungle behind the Landward Gate (src/tangle.ts).
  ...TANGLE_STORY,
];
