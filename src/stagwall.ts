import { STAG_INN, inLand } from './lands.ts';
import type { Quest } from './quests.ts';
import type { Folk, Shape } from './story.ts';
import { CALLING_FOLK, CALLING_STORY, CALLING_THINGS } from './stagcallings.ts';

/**
 * Stagwall: the people, the things and the first quests of the humans' city (Antonia, 2026-12-29: "eigene Stadt,
 * groß wie amberford, mit burg und schloss und rittern und so"). The reeve's letter from the Sheaflands is carried
 * here, to the Lord Steward before the Hart Palace; from him the way leads up to the keep and down to the
 * tiltyard. It is a beginning: the city's trades, its inn and the humans' long story are still to be written.
 *
 * src/story.ts spreads these lists into its own; the German is in src/de-stagwall.ts, keyed by id.
 */

const at = (dx: number, dz: number): { zone: 'stagwall'; x: number; z: number } => ({ zone: 'stagwall', x: inLand('stagwall', dx, dz)[0], z: dz });
/** Inside the Stag and Lantern, by its chambers. */
const inInn = (room: string, dx = 0, dz = 0): { zone: 'staginn'; x: number; z: number } => ({ zone: 'staginn', x: STAG_INN.inRoom(room, dx, dz)[0], z: STAG_INN.inRoom(room, dx, dz)[1] });
const spots = (list: [number, number][]): [number, number][] => list.map(([x, z]) => inLand('stagwall', x, z));
/** Someone of the watch: they stand their post and say little. */
const guard = (id: string, dx: number, dz: number, greeting: string): Folk => ({ id, name: 'Knight of the Watch', ...at(dx, dz), greeting, barks: [greeting] });

export const STAG_FOLK: Folk[] = [
  { id: 'halric', name: 'Lord Steward Halric Vane', role: 'Steward of the Crown', ...at(75.4, 6.2), greeting: 'The Queen hears petitions on the first day of the month. I hear them on all the others. Speak.', barks: ['A realm is a ledger with a flag on it.', 'Everything reaches the palace in the end. Usually late.'] },
  { id: 'garran', name: 'Knight-Commander Garran Thorne', role: 'Commander of the Keep', ...at(40.7, -47.6), greeting: 'You are standing where recruits stand. Is that what you are?', barks: ['A wall is only as good as whoever is awake on it.', 'Polish it again.'] },
  { id: 'alys', name: 'Ser Alys Wren', role: 'Master of the Lists', ...at(-15.5, 59.5), greeting: 'Lance, horse, nerve. You may borrow the first two. What do you want at my tiltyard?', barks: ['Sit deep, look where you mean to hit.', 'The quintain has unhorsed better than you.'] },
  { id: 'osric', name: 'Wilkin Buckle', role: 'Quartermaster', ...at(-14.6, 12.4), greeting: 'Crown issue on the left, your own coin on the right. Everything is on the right.', barks: ['Sign for it.', 'A dented helm is a helm that worked.'], wares: ['iron-helm', 'visored-helm', 'great-helm', 'duskwatch-helm', 'mail-hauberk', 'iron-cuirass', 'iron-greaves', 'iron-gauntlets', 'leather-boots', 'round-shield', 'iron-sword', 'watch-cloak', 'belt-pouch', 'traveller-satchel'] },
  { id: 'marda', name: 'Marda Quill', role: 'Innkeeper', ...inInn('kitchen', -3.5, 1), greeting: 'The Stag and Lantern. Knights drink on the left, everybody who works for a living on the right.', barks: ['Wipe your boots, this is a city.', 'No swords at table. Yes, that one too.'], wares: ['oat-loaf', 'apple-cider'] },
  { id: 'brom', name: 'Brom Anvilhand', role: 'Castle Smith', ...at(45.4, 45.2), greeting: 'If it is bent, I straighten it. If it is straight, give it a week with the garrison.', barks: ['Hot iron has no patience.', 'Forty horseshoes before noon. The crown has many horses.'], teaches: 'smithing' },
  { id: 'tibalt', name: 'Brother Tibalt', role: 'Chaplain', ...at(-44.4, -50.2), greeting: 'The first sheaf of every harvest is laid on our altar. This year it came in grey. Come in out of the wind.', barks: ['Bread first, then blessings.', 'The bell is for everyone, even the late.'] },
  { id: 'wat', name: 'Wat Bellows', role: 'Town Crier', ...at(3.4, 4.6), greeting: 'Hear ye, and all that. Ask me what day it is, I am the only one in Stagwall who is paid to know.', barks: ['Oyez! No, wait, that is later.', 'By order of the crown: mind the cart.'] },
  { id: 'hugh', name: 'Hugh Halter', role: 'Master of Horse', ...at(0.8, 56.4), greeting: 'Mind her back end, she kicks at squires. You are not a squire? She cannot tell.', barks: ['Oats, water, a kind word.', 'A knight is half horse. The better half.'] },
  // The watch: two at the West Gate, two at the keep's door, two at the palace steps.
  guard('gate-north', -93.4, -1.8, 'Welcome to Stagwall. Keep to the King\'s Way and keep your blade in its sheath.'),
  guard('gate-south', -93.4, 8.4, 'From the Sheaflands? Then you have walked far enough. Go on in.'),
  guard('keep-left', 39.8, -50.6, 'The keep is the garrison\'s. State your business to the Commander.'),
  guard('keep-right', 44, -47.5, 'Eyes front. Mine, I mean. Yours may wander.'),
  guard('palace-left', 78.4, 2.3, 'The Hart Palace. Petitions go to the Lord Steward, not to the door.'),
  guard('palace-right', 78.4, 10.1, 'Her Majesty is not receiving. The Steward is, and he is standing right there.'),
  // The trades (src/trades.ts): whoever teaches one stands at its workplace, on Guild Row in the south-west, at the
  // chapel, by the heralds' hall, behind the inn or on the market. Each sells what a beginner needs for it.
  { id: 'orwin', name: 'Orwin Pickard', role: 'Master Miner', ...at(-69.4, 51), greeting: 'Copper sits in the red rock outside the wall, iron in the grey. The wall itself is not for mining. I am tired of saying it.', barks: ['Strike where it rings dull.', 'Every stone of this city came out of a hole I know.'], wares: ['mining-pick'], teaches: 'mining' },
  { id: 'ivo', name: 'Ivo Garnet', role: 'Lapidary', ...at(-68.4, 47.6), greeting: 'The crown wears what I cut. The crown does not know my name. That is how a jeweller wants it.', barks: ['Steady hand, slow wheel.', 'A flaw is only a flaw until you turn it inward.'], wares: ['rough-moonstone'], teaches: 'gemcutting' },
  { id: 'agnes', name: 'Agnes Flay', role: 'Furrier', ...at(-74.6, 37.2), greeting: 'A hog gives you bacon once and a hide for ten years. Guess which one people thank me for.', barks: ['Belly first, then the legs.', 'Keep the knife flat.'], wares: ['skinning-knife'], teaches: 'skinning' },
  { id: 'rolf', name: 'Rolf Tanner', role: 'Master Tanner', ...at(-71.2, 35.4), greeting: 'They put us by the wall so the wind would take the smell out of town. The wind has other ideas.', barks: ['Oak bark and patience.', 'A saddle is a hide that went to school.'], teaches: 'leatherworking' },
  { id: 'clarice', name: 'Clarice Threadgold', role: 'Banner Weaver', ...at(-64.6, 29), greeting: 'Every banner on that wall came off this loom. Every tear in them comes back to it.', barks: ['Tension, dear. Always tension.', 'Linen forgives. Silk remembers.'], teaches: 'tailoring' },
  { id: 'perkin', name: 'Perkin Latch', role: 'Locksmith and Tinker', ...at(-57.9, 45.6), greeting: 'The portcullis sticks, the palace clock runs slow and the Steward wants a lock nobody can pick. One thing at a time.', barks: ['Where is the small file?', 'It worked on the bench.'], wares: ['copper-bar'], teaches: 'tinkering' },
  { id: 'maribel', name: 'Sister Maribel', role: 'Sister Herbalist', ...at(-55.5, 57.4), greeting: 'The pasture outside the wall is a physic garden with the labels left off. I can teach you to read it.', barks: ['Roots in autumn, leaves in spring.', 'If the sheep leave it alone, so should you.'], wares: ['silverleaf'], teaches: 'herbalism' },
  { id: 'edrik', name: 'Edrik Alembic', role: 'Apothecary', ...at(-60, 59.6), greeting: 'The garrison wants something for sore heads, the court wants something for sore tempers. It is the same bottle.', barks: ['Measure twice, pour once.', 'Do not sniff that.'], wares: ['empty-vial', 'glade-tonic'], teaches: 'alchemy' },
  { id: 'bess', name: 'Bess Ladle', role: 'Cook of the Stag and Lantern', ...at(-23.2, -19.6), greeting: 'Knights eat like horses and tip like squires. Sit down, I will show you what a fire is for.', barks: ['Salt it now, not later.', 'If it sticks, it is not ready to turn.'], teaches: 'cooking' },
  { id: 'emmet', name: 'Old Emmet Creel', role: 'Fishmonger', ...at(2.4, 14.4), greeting: 'No river in Stagwall, so I walk to the ponds of Wheelbrook before the cock crows. Fresh by noon, or I eat it myself.', barks: ['Trout! Pond trout!', 'Patience is bait.'], wares: ['fishing-rod'], teaches: 'fishing' },
  { id: 'symon', name: 'Herald Symon Vellum', role: 'Scribe of the Heralds', ...at(44.5, 10.2), greeting: 'Every knight has a coat of arms and every coat of arms has a spelling. I am the one who checks.', barks: ['Blot, do not rub.', 'A word once written is very hard to deny.'], wares: ['parchment', 'empty-vial'], teaches: 'scribing' },
  { id: 'cuthbert', name: 'Master Cuthbert Loam', role: 'Keeper of the Old Rolls', ...at(54, 11.4), greeting: 'There was a town here before the wall and a fort before the town. They left their rubbish. I call it history.', barks: ['Brush, never scrape.', 'Label everything.'], wares: ['delver-trowel'], teaches: 'delving' },
  { id: 'gytha', name: 'Gytha Markwright', role: 'Runemason', ...at(-35.4, -45.8), greeting: 'The masons cut a mark into every stone of the chapel, so each would remember its place. I learned the marks. The rest followed.', barks: ['A rune is a promise cut small.', 'Dust first, then the mark.'], teaches: 'runebinding' },
  { id: 'odile', name: 'Sister Odile', role: 'Infirmarer', ...at(-56.2, -46.2), greeting: 'The tiltyard sends me a broken squire most weeks. Hold this end. No, tighter.', barks: ['Clean linen, tight knot.', 'Lie still or I start again.'], teaches: 'bandaging' },
  // Who takes the callings in hand, and whoever else their lines need (src/stagcallings.ts).
  ...CALLING_FOLK,
  // Guests of the Stag and Lantern.
  { id: 'rowena', name: 'Ser Rowena Pike', ...inInn('taproom', 9.36, 3.7), greeting: 'Off duty until the bell. If the bell rings early, you did not see me.', barks: ['To the wall. May it never be needed.', 'One more, Marda, and then I am a knight again.'] },
  { id: 'dunstan', name: 'Dunstan Carter', ...inInn('taproom', -8.5, 6.2), greeting: 'Four days from the Applewolds with a cart of pears, and the gate wanted to count every one.', barks: ['Roads are long, ale is short.', 'My horse has a room here. I am told I may share it.'] },
  // Townsfolk about the market and the streets.
  { id: 'lettice', name: 'Lettice', ...at(6.4, -4.4), greeting: 'Pears from the Applewolds, and do not squeeze them, I saw that.', barks: ['Fresh this morning.', 'Two for a copper, three if you smile.'] },
  { id: 'piers', name: 'Piers', ...at(-55, 4.4), greeting: 'Three years a squire and I have polished more armour than I have worn. Next year, they say.', barks: ['Ser Alys says I sit like a sack.', 'Next year.'] },
  { id: 'mabel', name: 'Mabel', ...at(27.5, 9.6), greeting: 'You are new. Everybody new looks up at the keep first. It is the palace you should watch.', barks: ['I have lived on this street for sixty years.', 'The banners were red when I was a girl.'] },
  { id: 'godric', name: 'Godric', ...at(-27, 57.6), greeting: 'I was at the lists when Ser Alys took the ring nine times running. I tell everybody. I am telling you.', barks: ['Nine times!', 'You should have seen it.'] },
];

export const STAG_THINGS: { ware: string; shape: Shape; work: string; spots: [number, number][]; rite?: string; unseen?: boolean; inOrder?: boolean }[] = [
  // The two quintains of the tiltyard, and the straw man beside the rack of lances.
  { ware: 'quintain-blow', shape: 'spot', work: 'Striking the quintain', spots: spots([[-22.2, 62.9], [-0.9, 77.6], [-8.4, 58.6]]) },
  // What the herbalist and the apothecary ask of whoever would learn from them: wallwort at the foot of the wall,
  // outside it, and the dew flasks set out overnight in the city.
  { ware: 'stag-wallwort', shape: 'root', work: 'Gathering', spots: spots([[-104, 28], [-104, -20], [-60, -88], [-20, -108], [25, -110]]) },
  { ware: 'stag-flask', shape: 'bottle', work: 'Picking up the flask', spots: spots([[-36, -64], [24, -62], [4.5, -11], [15, 70]]) },
  ...CALLING_THINGS,
];

export const STAG_STORY: Quest[] = [
  {
    id: 'stag-writ', title: 'Six Spears', giver: 'halric', turnIn: 'garran', after: 'sheaf-letter', xp: 180, coins: 8,
    offer: "Reeve Barleycross asked for six spears at midsummer. She was sent a letter, and I wrote it, and I am not proud of the hand.\n\nShe shall have them now. Here is my writ, with the seal on it. Carry it up Castle Rise to the keep and put it into the hand of Knight-Commander Thorne, and into no other.\n\nHe will ask who you are. Tell him what you told me. He listens better than he looks.",
    waiting: 'The keep stands on its mound in the north-east of the city, at the top of Castle Rise. The Commander stands before its door.',
    check: 'A writ. With the Steward\'s seal. Hand it over.',
    thanks: "Six spears for Wheelbrook. About time, and I said so in spring.\n\nThey ride tomorrow. Tonight I want to know something else: who cleared a ridge of thieves and a cellar of worse with a borrowed blade and no orders? The reeve's letter names you four times. She does not waste ink.\n\nI can use that. The keep is short of people who do things before they are told.",
  },
  {
    id: 'stag-lists', title: 'The Master of the Lists', giver: 'garran', turnIn: 'alys', after: 'stag-writ', xp: 160, coins: 6,
    offer: "Courage I believe. The reeve wrote it down and she is not given to poetry. What I do not know is whether you can hit what you aim at.\n\nSer Alys Wren keeps the tiltyard, down Lance Street, south of the market, under the wall. Go to her. Say I sent you, and say it before she asks, she likes that even less than I do.\n\nShe will put a lance in your hand or tell you to go home. Either way I will have my answer.",
    waiting: 'The tiltyard lies in the south of the city, at the end of Lance Street. Ser Alys Wren is there from first light.',
    check: 'Thorne sent you. I can tell, you are standing like a spear.',
    thanks: "So you are the one from the Sheaflands. The whole keep has read that letter by now, and half of it believes it.\n\nI am the other half. I believe what I see on my own sand.\n\nNo horse today. You would only fall off, and I have a quintain for that already.",
  },
  {
    id: 'stag-quintain', title: 'Wood Hits Back', giver: 'alys', turnIn: 'alys', after: 'stag-lists', xp: 320, coins: 14, gift: 'iron-helm',
    offer: "That thing with the shield on one arm and the sandbag on the other is a quintain. Strike the shield square and it turns away. Strike it badly and the bag comes round and tells you so.\n\nThere are two on the sand and a straw man by the lances. Hit each of them once, on foot, with whatever you carry. I am not looking for pretty. I am looking for someone who is still standing afterwards.\n\nThen come back, and bring your head with you.",
    waiting: 'Two quintains stand on the tiltyard, one at either end of the lists, and a straw man beside the rack of lances.',
    check: 'Still upright? Let me look at you.',
    thanks: "Three blows, and the bag only caught you once. I have knighted worse.\n\nNot you, not yet, do not look at me like that. But you will not go back to the Commander bareheaded. That helm has been through two campaigns and one very bad wedding. It will fit.\n\nStagwall does not make knights in a day. It does notice who turns up. Come back tomorrow. There is always tomorrow's work in a city with a wall.",
    goal: { ware: 'quintain-blow', count: 3, label: 'Targets struck' },
  },
  // Herbalism and alchemy are taught like every trade; these are the first tasks their teachers set a pupil.
  {
    id: 'stag-herb', title: 'The Labels Left Off', giver: 'maribel', turnIn: 'maribel', trade: 'herbalism', level: 15, xp: 300, coins: 12,
    offer: "Every squire in this city can name ten kinds of horse and not one kind of leaf. You have the names from me now. They are worth nothing until you have knelt in the wet for them.\n\nWallwort grows in the shade of the city wall, on the outside, where the mortar weeps: pale sprigs, low, with a faint light of their own. Bring me five. Go out by the West Gate and follow the wall north. Pick them whole, root and all.",
    waiting: 'Wallwort grows at the foot of the city wall, on the outside: leave by the West Gate and follow the wall round by the north. Five sprigs.',
    check: 'Let me see your knees. Wet. Good.',
    thanks: "Root and all, every one. You would be surprised how many pull the tops off and call it a harvest.\n\nThat is the first lesson and the only hard one: the plant is the whole plant. The rest is names, and those you have. The pasture is yours to read. Silverleaf first, it forgives beginners.",
    goal: { ware: 'stag-wallwort', count: 5, label: 'sprigs of wallwort gathered' },
  },
  {
    id: 'stag-brew', title: 'The Same Bottle', giver: 'edrik', turnIn: 'edrik', trade: 'alchemy', level: 15, xp: 340, coins: 14, gift: 'empty-vial',
    offer: "Dew, caught overnight in clean glass, is the base of everything I brew. I set four flasks out last evening, and my knees have opinions about fetching them.\n\nOne is behind the chapel, one at the foot of the keep's mound, one on the market by the fruit stall, one in the stable yard by the haystack. Bring them in before the sun gets into them. Do not shake them. Do not, under any circumstances, taste them.",
    waiting: "Four dew flasks stand in the city: behind the chapel in the north-west, at the foot of the keep's mound, on the market by the fruit stall, and in the stable yard by the haystack.",
    check: 'Four? Unshaken? Untasted?',
    thanks: "All four, and clear as the day they were blown. You carried them like eggs. That is most of the trade, I am sorry to tell you: carrying things carefully and writing down what you did.\n\nKeep one of the flasks. The first thing you brew in it will be terrible. Drink it anyway. Nobody learns this any other way.",
    goal: { ware: 'stag-flask', count: 4, label: 'dew flasks brought in' },
  },
  ...CALLING_STORY,
];
