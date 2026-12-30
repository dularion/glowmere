import { inLand } from './lands.ts';
import type { Quest } from './quests.ts';
import type { Folk, Shape } from './story.ts';

/**
 * The Tangle: the people, the things and the quests of the mainland jungle behind Pirate Cove's Landward Gate
 * (Antonia, 2026-12-30, of the Hook Coast's map: "let's make more use of the rest of this land"; the land itself
 * is src/tangleplan.ts). The four peoples' compact has raised its first camp on the continent. Whoever comes
 * lights the way lanterns once with their own hand, and then finds work with the camp's people and out on the
 * land: the parrots' hill, the scorpions' flats, the three still pools the Dimming has begun to drink, the old
 * stones and what wakes in them, the smugglers' cove, and the gate of the Howling Wilds. All names are proposals.
 *
 * MADE BY A SCRIPT: _automatic_testing/tangle/merge.ts writes this file and src/de-tangle.ts from spec.json (the
 * skeleton) and texts-a.json, texts-b.json (the prose) beside it. Change those and run it again.
 * src/story.ts spreads these lists into its own.
 */

const at = (dx: number, dz: number): { zone: 'tangle'; x: number; z: number } => ({ zone: 'tangle', x: inLand('tangle', dx, dz)[0], z: dz });
const spots = (list: number[][]): [number, number][] => list.map(([x, z]) => inLand('tangle', x, z));

export const TANGLE_FOLK: Folk[] = [
  { id: 'thornbrook', name: "Edda Thornbrook", role: "Marshal of the Four Banners", ...at(-68.5, -52.5), greeting: "Twenty-six went out this morning and twenty-six are back. Here, that is a good day. What do you need?", barks: ["Heads at the fire before the light goes. All of them.", "Less talk. The tents will not pitch themselves."], plain: true },
  { id: 'dewlight', name: "Sennet Dewlight", role: "Lamp Keeper", ...at(-66, -48), greeting: "Stand a little to the side, if you would. You are between me and the last of the light, and I am watching how long it stays.", barks: ["The gold goes out of the canopy a breath sooner each evening.", "Still water should hold the whole sky."] },
  { id: 'flintbraid', name: "Dagny Flintbraid", role: "Camp Smith", ...at(-62.4, -51.6), greeting: "If it is bent, I straighten it. If it is broken, I rivet it. If it is talking, it had better be brief.", barks: ["Hah. Hear that note? That is a sound plate.", "No iron, they said. Bring the hammer anyway, I said."], plain: true },
  { id: 'brassbutton', name: "Odwin Brassbutton", role: "Camp Quartermaster", ...at(-86.5, -52), greeting: "Do not lean on the cart. Everything on it is counted, entered and entered twice more, and you are in none of the three copies.", barks: ["Two spoons. Two! From under my very nose!", "Three copies. One to keep, one to check, one in case."], plain: true },
  { id: 'saltbread', name: "Corwin Saltbread", role: "Sutler", ...at(-73, -61.7), greeting: "Stew is hot, tonic is cold, and the prices are what the jungle makes them! Torn gear? Leave it with me while you eat.", barks: ["Cheaper than a viper bite, think it over!", "Last cart before the wild! First one too, as it happens."], wares: ['saltrose-restorative','fish-stew','roast-meat','traveller-satchel'], plain: true },
  { id: 'finch', name: "Yarrow Finch", role: "Chronicler", ...at(-15.5, 23.5), greeting: "Oh, a visitor. Say something. Anything. There, I have it written down. The stones have not said half as much all week.", barks: ["Now then, you old stone. What were you for?", "Do go on, I am listening. So are the stones, I think."], plain: true },
  { id: 'quickbrook', name: "Nessa Quickbrook", role: "Forward Scout", ...at(-88.5, 3), greeting: "Keep low and speak lower. Three nights I have lain here, and I can tell you every crate they carried up that beach.", barks: ["Fourteen fires on the beach. One more than last night.", "You walk loudly. Luckily, so do they."] },
];

export const TANGLE_THINGS: { ware: string; shape: Shape; work: string; spots: [number, number][]; stays?: boolean; inOrder?: boolean; needs?: string }[] = [
  { ware: 'tangle-lantern', shape: 'lantern', work: "Lighting the lantern", spots: spots([[-101.6,-89.7],[-85.1,-75.5],[-64,-36.8],[-42.8,-30.6],[-37.8,-21.2],[-23,-19.8]]), stays: true },
  { ware: 'tangle-nest', shape: 'nest', work: "Searching the nest", spots: spots([[-58,72],[-62,86],[-52,98],[-38,94],[-34,82]]) },
  { ware: 'tangle-bearing', shape: 'spot', work: "Taking bearings", spots: spots([[-44.5,79.5]]), needs: 'gnomish-sextant' },
  { ware: 'tangle-burrow', shape: 'burrow', work: "Setting the charge", spots: spots([[70,-70],[88,-72],[92,-54],[76,-50]]), needs: 'blasting-charge' },
  { ware: 'tangle-vial', shape: 'bottle', work: "Filling the vial", spots: spots([[16.5,-28.9],[47.8,-0.2],[-2.1,2.1]]), inOrder: true },
  { ware: 'tangle-carving', shape: 'rune', work: "Taking a rubbing", spots: spots([[2,30.5],[14,42],[1,56],[-8,49]]), needs: 'charcoal-and-paper' },
  { ware: 'tangle-stonelamp', shape: 'brazier', work: "Lighting the stone lamp", spots: spots([[10.5,45],[2,36.5],[-6.5,45],[2,53.5]]), inOrder: true },
  { ware: 'tangle-cargo', shape: 'crate', work: "Lifting the crate", spots: spots([[-96.5,28],[-87.5,37],[-99,43],[-83,30],[-84,47]]) },
];

export const TANGLE_STORY: Quest[] = [
  {
    id: 'tangle-call', title: "Beyond the Gate", giver: 'faelan', turnIn: 'thornbrook', after: 'pact-sworn', level: 21, xp: 400,
    offer: "Your name stands under the compact, so you should hear this before the harbour does. The four peoples have opened the Landward Gate. Behind it, on the mainland, they have raised a camp under four banners: the first lamp any of us has set on that shore.\n\nA lamp wants tending. The marshal there is Edda Thornbrook, and she needs every hand she can count. Cross the sand bar at the island's south-east shore, go through the gate and follow the way. You will find her by the fire.",
    waiting: "The Landward Gate stands on the sand bar at the island's south-east shore. Go through it and follow the way to the Four Banners Camp, where Marshal Edda Thornbrook stands by the fire.",
    check: "Another one through the gate. Did Reedlight send you, or did you only get lost?",
    thanks: "Reedlight, then. So you are one of the names under the compact. Good. A name I can put to work.\n\nYou will want to know who is who. Dagny Flintbraid keeps the forge. Odwin Brassbutton keeps the stores, and the count of them. Sennet Dewlight keeps the lamps, and Corwin Saltbread keeps his prices high. They all have work, and none of them will give you any until you have done one piece of mine. Camp rule. I made it.",
  },
  {
    id: 'tangle-lanterns', title: "Light Your Own Way", giver: 'thornbrook', turnIn: 'thornbrook', level: 21, xp: 800, coins: 50,
    offer: "Here is the piece of work. We hung six lanterns on crooks along the way, from the gate past this fire to the fork, where the ways part south-east of here. They are dark, and they are dark on purpose.\n\nWhoever comes through that gate lights the way once with their own hand. No speeches, no oath. You walk it, you light it, and after that your feet know it when the sun is gone. I have counted too many heads short at supper to trust a map. Light all six.",
    waiting: "Light the six way lanterns on their crooks along the way: they hang from the Landward Gate past the Four Banners Camp to the fork south-east of the camp. Then come back to Edda Thornbrook at the camp's fire.",
    check: "I can see lights along the way from here. All six?",
    thanks: "Six. Now you can find this fire in the dark, and I can stop counting you twice. Your pay. The compact pays for work.\n\nGo and see the others in camp, they will talk to you now. Two more are further out. Yarrow Finch, a chronicler, camps by the way south of the fork, before the Old Stones. My scout Nessa Quickbrook lies along the way south-west of here, towards the cove. Then come back to me. The nights here are louder than I like.",
    goal: { ware: 'tangle-lantern', count: 6, label: "Way lanterns lit" },
  },
  {
    id: 'tangle-nests', title: "Feathered Thieves", giver: 'brassbutton', turnIn: 'brassbutton', after: 'tangle-lanterns', xp: 900, coins: 60,
    offer: "Two spoons. One brass rule, with my own marks on it. One lens, ground in Brasswick. The lid of my inkwell! I have entered every piece under losses, in three copies, and under cause I have had to write: parrot. Do you know what that does to a ledger?\n\nThe Scarlet Screechers nest on Parrot Hill, the bald hill in the south-west. Take the way south from the fork to the Old Stones, then go south-west and up. Search five of their nests among the rocks on the slopes. They will object. I object more.",
    waiting: "Parrot Hill is the bald hill in the south-west: take the way south from the fork to the Old Stones, then go south-west up the hill. Search five parrot nests among the rocks on its slopes and bring what you find to Odwin Brassbutton by the cart in the Four Banners Camp.",
    check: "You have feathers on your shoulder. Good. Empty your pockets onto the cart. Slowly.",
    thanks: "One rule, mine. One lens, mine, scratched, I shall enter the scratch. One lid. One spoon. Two spoons. Three spoons.\n\nI will count again. Three. I own two spoons. I have always owned two spoons. The third has a handle shaped like a fish and was never mine. Somebody on this coast is eating soup with a fork tonight. Entered under found property, cause: parrot. Here is your due, and for once in one copy only.",
    goal: { ware: 'tangle-nest', count: 5, label: "Nests searched" },
  },
  {
    id: 'tangle-bearings', title: "The Whole Coast", giver: 'brassbutton', turnIn: 'brassbutton', after: 'tangle-nests', xp: 950, gift: 'lookout-band', carries: 'gnomish-sextant',
    offer: "This camp has no map. It has a sketch that somebody from Hammerdeep drew on a barrel lid, with a thumb for scale. I will not issue stores by thumb.\n\nOn top of Parrot Hill stands the Old Lookout, a round tower older than anybody's maps. From beside it you can see the whole coast: the cove in the west, the flats in the north-east, the deep wood in the south-east. Here is my sextant. Gnomish, mine, eleven years without a scratch. Take bearings up there and bring it back in one piece. One.",
    waiting: "Climb to the top of Parrot Hill in the south-west, reached from the Old Stones, and take bearings with the Gnomish Sextant beside the Old Lookout, the round stone tower. Then bring the sextant back to Odwin Brassbutton by the cart in the Four Banners Camp.",
    check: "Is it whole? Show me the sextant first. Then the numbers.",
    thanks: "Not a scratch. Now the numbers. Cove, west. Flats, north-east. Deep wood, south-east, and the angle between them is, oh. Oh, that is clean. Look at that. No, do not look, you would not see it. Forgive me, there is dust in the air.\n\nThe camp will have a true map by morning, and your sighting is the first line on it. Take this ring. I wore it as the camp's lookout, for the two days before somebody noticed that I cannot see over the palisade.",
    goal: { ware: 'tangle-bearing', count: 1, label: "Bearings taken" },
  },
  {
    id: 'tangle-chitin', title: "Plates that Grow on Legs", giver: 'flintbraid', turnIn: 'flintbraid', after: 'tangle-lanterns', xp: 1000, coins: 70,
    offer: "No iron to spare, the marshal says. Every bar goes into nails and tent pegs. Fine. I looked east instead, and out there the armour walks about on eight legs and nobody has collected it yet.\n\nFollow the way east past the Mirror Pools until it gives out. That sand is the Scorpion Flats. Dune Scorpions dig there, big as carts, and their back plates are hard as good steel at half the weight. Bring me six plates. Mind this: you will watch the claws, everybody does. The tail comes over from behind.",
    waiting: "Follow the way east from the fork past the Mirror Pools until it gives out on the dry sand of the Scorpion Flats in the north-east. Take six chitin plates from the Dune Scorpions there and bring them to Dagny Flintbraid at the forge in the Four Banners Camp.",
    check: "That clatter in your pack. That had better be plate and not pots.",
    thanks: "Give one here. Now listen.\n\nHah! Hear that? Clear as a bell, and it will never rust. Hammerdeep would pay for that note. Six plates, and every one of them grew its own curve, so half my work was done by a beast that tried to sting you. That is what I call a fair trade. Here is your share of it. Do not go far. I have rivets, and I have an idea.",
    goal: { ware: 'got:chitin-plate', count: 6, label: "Chitin plates" },
  },
  {
    id: 'tangle-burrows', title: "Stop the Holes", giver: 'flintbraid', turnIn: 'flintbraid', after: 'tangle-chitin', xp: 1100, gift: 'chitin-cuirass', carries: 'blasting-charge',
    offer: "Here is the trouble with your six scorpions. For every one on the sand there are more under it, and they come up as fast as you knock them down. You do not win that one scorpion at a time. You win it with a sapper.\n\nFour charges, dwarven, slow fuses. Take them. There are four great burrows on the Flats, mounds of thrown-up sand round a dark mouth. Set one charge in each and walk away. Walk. Do not run. The fuse is slow enough, and running is undignified. Your plates stay with me meanwhile.",
    waiting: "Set one of the Blasting Charges in each of the four great scorpion burrows on the Scorpion Flats in the north-east: mounds of thrown-up sand round a dark mouth. Then walk back to Dagny Flintbraid at the forge in the Four Banners Camp.",
    check: "One. Two. Three. Four. I counted them from here. Did you walk?",
    thanks: "Four thumps, a good breath apart, and the last one rattled my tongs. Tidy work. The Flats will keep quiet for a season, and what still walks about up top we can collect at leisure.\n\nNow hold still. While you were out I riveted your plates onto a leather coat. Chitin on the outside, dwarf work on the inside, and not an ounce of the marshal's iron in it. Put it on. If it pinches, that is the scorpion, not me.",
    goal: { ware: 'tangle-burrow', count: 4, label: "Burrows blown in" },
  },
  {
    id: 'tangle-mirrors', title: "Three Mirrors", giver: 'dewlight', turnIn: 'dewlight', after: 'tangle-lanterns', xp: 900, coins: 60,
    offer: "East of the fork, south of the way, lie three pools. The water in them is so still that it holds the whole sky, every leaf and every cloud. I went there on my first evening to see it. Each evening since, it has held a little less, as though something drank the light out of it.\n\nI need a vial from each, and the order matters, or I cannot compare them. First the great pool beside the way. Then the far pool, east of it. Last the small pool nearest the fork. Step softly. Pool Vipers lie along the banks, and Glass Lurkers in the great pool.",
    waiting: "Fill a vial at each of the three Mirror Pools east of the fork, south of the way, in this order: first the great pool beside the way, then the far pool to the east of it, last the small pool nearest the fork. Bring the three vials to Sennet Dewlight in the Four Banners Camp.",
    check: "Three vials. Tell me which is which before I lift them to the lamp.",
    thanks: "Let me hold them to my lamp. The first is clear. The second, a shade less. And the third, from the small pool by the fork, the one nearest to us. Do you see? The flame behind it looks further away. It is the same water. It is not the same light.\n\nI have seen this once before, at home, and we have a word for it that I had hoped to leave on the island. The Dimming is here too.",
    goal: { ware: 'tangle-vial', count: 3, label: "Vials filled" },
  },
  {
    id: 'tangle-venom', title: "A Cure Before the Bite", giver: 'dewlight', turnIn: 'dewlight', after: 'tangle-mirrors', xp: 1000, gift: 'poolglass-pendant',
    offer: "Two of ours were bitten at the pools this week. Both will mend, but slowly, and until then the marshal has two fewer for the watch. I would rather have the cure standing ready than go looking for it by lamplight.\n\nAn antidote is brewed from the venom itself. It is an old rule, and a fair one: what harms shows the way to what heals. Bring me five venom sacs from the Pool Vipers. They lie along the banks of the Mirror Pools, east of the fork, and they are the colour of the mud until they move.",
    waiting: "Take five venom sacs from the Pool Vipers that lie along the banks of the Mirror Pools, east of the fork and south of the way. Bring them to Sennet Dewlight in the Four Banners Camp.",
    check: "You were not bitten? Let me see your hands. Good. And the sacs?",
    thanks: "Five, and whole. By morning there will be an antidote in this camp, and the next bite at the pools will cost someone an evening, not a week.\n\nI have something for you, and it is not payment. On my first evening at the pools I sealed a bead of the water in glass, because it was beautiful. It is the old water, from before they began to dim. Wear it. I think someone should carry a little of what we are trying to keep.",
    goal: { ware: 'got:venom-sac', count: 5, label: "Venom sacs" },
  },
  {
    id: 'tangle-rubbings', title: "What the Stones Say", giver: 'finch', turnIn: 'finch', after: 'tangle-lanterns', xp: 950, coins: 60, carries: 'charcoal-and-paper',
    offer: "Stay where you are a moment. Arrived at evening, did not tread on my ink. There, you are written down. I write everything down. The stones like it.\n\nA short walk south of my fire stand the Old Stones: a ring of standing stones and a house with no roof, older than the island's oldest map. Four stones round the ring are carved, one to the north, one east, one south, one west. Here: charcoal and paper. Bring me a rubbing of each. Figures of vine and sacking walk there, with violet eyes. I asked them what they are. They did not care for the question.",
    waiting: "The Old Stones stand a short walk south of Yarrow Finch's camp, on the way south from the fork, and Vine Hollows walk among them. Four stones round the ring are carved, one each to the north, east, south and west: take a rubbing of each with the charcoal and paper and bring all four to Yarrow Finch.",
    check: "Charcoal to the elbows. Good. Did the paper stay dry?",
    thanks: "Lay them here, on the dry side of the blanket. A sun. A heron. A wave. A root. Oh, you beauties. I had guessed at a list of kings. I am crossing that out.\n\nNow look under each sign: small strokes, cut by the same hand. One, two, three, four. Nobody numbers a thing unless the order matters. Leave me a while with these four. This is for your trouble, and yes, I have written down that you earned it.",
    goal: { ware: 'tangle-carving', count: 4, label: "Rubbings taken" },
  },
  {
    id: 'tangle-order', title: "Sun, Heron, Wave, Root", giver: 'finch', turnIn: 'finch', after: 'tangle-rubbings', xp: 1000, coins: 70,
    offer: "I have it. I read it aloud to the rubbings first, and none of them objected. The four signs are a rule for lighting the ring. Inside it stand four stone lamps, bowls on short pillars, one to each side.\n\nThe sun rises in the east, so the east lamp is first. The heron flies north: second. The wave falls in the west: third. The root goes down in the south: last. So: east first, then north, then west, then south. Out of its turn a lamp will not take. I tried the south one, and then the vine figures noticed me. They walk faster than I write.",
    waiting: "Light the four stone lamps inside the ring of the Old Stones, south of Yarrow Finch's camp, in exactly this order: east first, then north, then west, then south. A lamp lit out of its turn will not take.",
    check: "I saw light between the stones. Pale light. Tell me it was all four.",
    thanks: "All four, and I watched each one take. Pale, and steady as a held breath. And the vines on the stones have drawn back a hand's breadth. I measured. With my hand.\n\nI am writing that you lit them and that I only watched. But stand still a moment. Do you feel that, through your boots? It began when the fourth lamp took. Something under the ring has noticed us. I have left the next line empty for it.",
    goal: { ware: 'tangle-stonelamp', count: 4, label: "Stone lamps lit" },
  },
  {
    id: 'tangle-warden', title: "What Wakes", giver: 'finch', turnIn: 'finch', after: 'tangle-order', xp: 1600, coins: 150, gift: 'wardens-keystone',
    offer: "It stood up. I wrote that sentence, and then I had to sit down. In the middle of the ring, between your four lamps, the keeper of the place has risen: a giant of grey stone and moss, old as the ring itself. The Mossbound Warden, I am calling it.\n\nIt guarded these stones long before any of us. But its eyes burn violet, like the vine figures' eyes, and the camp has a word for what does that: the Dimming. It must be brought down. I will be plain, which I rarely am: it is far too strong for one. Do not go alone.",
    waiting: "The Mossbound Warden stands in the middle of the ring of the Old Stones, south of Yarrow Finch's camp. Defeat it, and do not go alone: it is far too strong for one.",
    check: "You are on your feet. I had kept a line free in case you were not. Is it down?",
    thanks: "Then I may write it: it fell, and the violet went out of it like a blown candle. And where it fell, this lay in the moss. The ring's keystone. Grey as ash an hour ago, and look at it now, clear as well water. It is yours. I have the drawing. You have the bruises.\n\nI read the last of the carvings by your lamps. The stones are no grave and no throne. They were built as a lamp, one lamp for the whole coast, and the Warden was the hand that kept the wick. The camp may yet learn to light it. I shall write that down too, and your name beside it, spelled right.",
    goal: { ware: 'mosswarden', count: 1, label: "The Mossbound Warden defeated" },
  },
  {
    id: 'tangle-blacksails', title: "Black Sails in the Cove", giver: 'quickbrook', turnIn: 'quickbrook', after: 'tangle-lanterns', xp: 1100, coins: 80,
    offer: "Three nights in this hide. Three boats, black sails, no lanterns. They land where this way ends: a cove with a beach, Smugglers' Landing. The Blacksails. They buy from the wreckers and sell to anyone, and since the gate opened they have been lifting our camp's stores as well.\n\nI have counted them each night. The number is my business. Yours is ten fewer. Two things, and I say them once. They stand in threes and they come as three: touch one and you have all three. And their lookouts shoot, so do not stand about admiring the sea.",
    waiting: "Defeat ten of the Blacksails at Smugglers' Landing, the cove with the beach in the west, at the end of the way that leaves the camp to the south-west, past Nessa Quickbrook's hide. They stand in threes and come as three, and their lookouts shoot. The lookouts count as well.",
    check: "I heard most of it from here. Give me the number anyway.",
    thanks: "Ten. I make it ten as well. I count them by the noise round their fires, and tonight the cove is ten voices quieter.\n\nThat was a nod. The light is poor, you may have missed it. I do not give many. Here is what the camp owes you. They will be back, mind. People like that come for as long as somebody pays them to. But tonight our stores stay where we stacked them.",
    goal: { ware: 'blacksail', count: 10, label: "Blacksails defeated" },
  },
  {
    id: 'tangle-cargo', title: "Bought, Paid For and Stolen", giver: 'quickbrook', turnIn: 'brassbutton', after: 'tangle-lanterns', xp: 900, coins: 60,
    offer: "I can tell you where the camp's stores went. Five crates, each with the compact's brand burned into the lid. I watched them come up the beach on other people's shoulders, and I wrote nothing down, because I do not forget.\n\nThey stand among the smugglers' tents above the beach at Smugglers' Landing, where this way ends. Bring all five out. Not to me, a hide has no room for crates. Carry them to Odwin Brassbutton in camp, by the cart between the tents. He has been writing them off in three copies, and it is souring him.",
    waiting: "Five supply crates with the compact's brand stand among the smugglers' tents above the beach at Smugglers' Landing, the cove at the end of the way south-west of the camp. Lift all five and carry them to Odwin Brassbutton, by the cart between the tents of the Four Banners Camp.",
    check: "Is that the compact's brand? On my crates? Set them down. In a row. Gently.",
    thanks: "One. Two. Three. Four. Five. All five, and the seals whole on four of them. I shall be writing a letter about the fifth.\n\nDo you see this book? The ledger of losses. Now watch. One line struck. Two. Three, four, five. Oh, that is a pleasure. And again in the second copy. And the third. Stay where you are, you are owed, and it is entered correctly: bought, paid for, stolen, and carried home.",
    goal: { ware: 'tangle-cargo', count: 5, label: "Supply crates recovered" },
  },
  {
    id: 'tangle-captain', title: "The Woman Who Pays Them", giver: 'quickbrook', turnIn: 'thornbrook', after: 'tangle-blacksails', xp: 1600, coins: 150, gift: 'oilskin-mantle',
    offer: "You drove off ten, and the beach is filling again already. The Blacksails come back for as long as their captain stands. Nell Blackwake. She pays them in coin, on the nail, which is the one honest thing about her.\n\nShe keeps to the far end of the landing, the end away from our camp, with nobody near her. I watched her fight once and counted how long it took. Not long. She is far stronger than any of her crew, too strong for you alone. Bring a friend. When it is done, tell Marshal Thornbrook by the camp's fire.",
    waiting: "Captain Nell Blackwake keeps to the far end of Smugglers' Landing, the end away from the camp, with nobody near her. Defeat her, and do not go alone: she is far stronger than her crew. Then report to Edda Thornbrook by the fire in the Four Banners Camp.",
    check: "Quickbrook sent word you had gone down to the cove. And the captain?",
    thanks: "Then nobody is paying the Blacksails, and people like that do not row for nothing. Good. I am not one for speeches, so here is what it comes to: that cove is the camp's harbour now. Boats from Pirate Cove can land our stores where theirs landed.\n\nA harbour is wet work. This is from the camp's stores, and for once Brassbutton did not argue: an oilskin mantle. I count heads every evening. Tonight I count yours with ours.",
    goal: { ware: 'blackwake', count: 1, label: "Captain Nell Blackwake defeated" },
  },
  {
    id: 'tangle-drums', title: "Drums in the Green", giver: 'thornbrook', turnIn: 'thornbrook', after: 'tangle-lanterns', xp: 1000, coins: 80, gift: 'bannerguard-sash',
    offer: "Stay past dark and you will hear it. Every night there is drumming out of the south-east, and every evening I count more heads that have not slept.\n\nTake the way south from the fork to the Old Stones and on south-east, until it ends at two great trunks that lean together like a gate. Behind them lie the Howling Wilds. Pirate Cove has its own business in there. Mine is on this side: Howler Scouts sit before that gate, and each night they sit nearer. Drive off six. And do not go through that gate alone. What is behind it is work for a whole party.",
    waiting: "Take the way south from the fork to the Old Stones and on south-east to its end, at the two great trunks that lean together like a gate. Drive off six of the Howler Scouts that sit before it. Do not go through the gate alone: the Howling Wilds behind it are work for a whole party.",
    check: "Back from the trunks, and in one piece. How many?",
    thanks: "Six. Then their watch has gone back behind the trunks, where it belongs. The drums will still go tonight, I do not expect wonders. But they will go further off, and my people will sleep, and a camp that sleeps does twice the work.\n\nHold out your arm. This is the sash of the banner guard, the ones who stand under the four banners while the rest of us lie down. I do not give it for speeches. I give it for nights like this one.",
    goal: { ware: 'howlscout', count: 6, label: "Howler Scouts driven off" },
  },
];
