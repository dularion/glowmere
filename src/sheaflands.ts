import { GRANARY, inLand } from './lands.ts';
import type { Quest } from './quests.ts';
import type { Folk, Shape } from './story.ts';

/**
 * The Sheaflands: the people, the things and the quests of the land where the humans set out (Antonia, 2026-12-29).
 * It is the humans' Dawnglade: a village with its small troubles (a harvest to bring in, weevils, crows, a lost
 * toy), thieves who grow bolder (the Magpies on the ridge and in the cellars under the old granary), and under both
 * the first sign of the Dimming in one field that went bad. Its last quest carries a letter to Stagwall, the
 * humans' own city at the far end of the Drovers' Road (src/drove.ts, src/stagwall.ts).
 *
 * src/story.ts spreads these lists into its own; the German is in src/de-sheaf.ts, keyed by id.
 */

const at = (dx: number, dz: number): { zone: 'fields'; x: number; z: number } => ({ zone: 'fields', x: inLand('fields', dx, dz)[0], z: dz });
const spots = (list: [number, number][]): [number, number][] => list.map(([x, z]) => inLand('fields', x, z));

export const SHEAF_FOLK: Folk[] = [
  { id: 'hob', name: 'Hob Wain', role: 'Carter', ...at(40.4, 5.6), greeting: 'End of the road, and I only charged you half. Wheelbrook. Mind the step, the cart bites.', barks: ['The mare knows the way better than I do.', 'Harvest week. Everybody wants a cart and nobody wants to load one.'] },
  { id: 'aldith', name: 'Reeve Aldith Barleycross', role: 'Reeve', ...at(6.2, -13.6), greeting: 'Two hands and a strong back? Good. In harvest week Wheelbrook asks no other questions.', barks: ['Count the sacks twice. Then count them again.', 'A village is forty people agreeing not to starve.'] },
  { id: 'osmund', name: 'Osmund Millward', role: 'Miller', ...at(-58.5, 4.5), greeting: 'Speak up, the wheel never stops. Unless you have grain with you, then speak up faster.', barks: ['The stones want feeding.', 'Flour in my beard, flour in my soup. I have made my peace with it.'] },
  { id: 'hesper', name: 'Hesper Oatcake', role: 'Cook', ...at(21.5, -8.2), greeting: 'Sit, sit. Nobody ever solved anything on an empty stomach, and I have watched them try.', barks: ['It wants salt. Everything wants salt.', 'If the pot is quiet, somebody is in trouble.'], teaches: 'cooking' },
  { id: 'merrit', name: 'Merrit Tally', role: 'Chandler', ...at(-13, -5.2), greeting: 'Rope, lamp oil, boots, and one hat nobody will buy. Tally by name, tally by nature.', barks: ['Fair weight. I have the scales to prove it.', 'I do not haggle before noon. It is noon somewhere.'], wares: ['oat-loaf', 'apple-cider', 'homespun-tunic', 'linen-shirt', 'festival-gown', 'field-boots', 'plough-belt', 'drover-leggings', 'watch-cloak', 'glow-lantern', 'belt-pouch'] },
  { id: 'edric', name: 'Edric Stile', role: 'Field Watch', ...at(81.5, -34.8), greeting: 'Keep your voice down and your head lower. They have eyes on the ridge and I would rather they counted one of us.', barks: ['Nine years of watching sheep. Now this.', 'A thief is only a neighbour who gave up.'] },
  { id: 'wyn', name: 'Old Wyn Furrow', role: 'Farmer', ...at(48.5, 86.5), greeting: 'Sixty harvests, and every one of them tried to kill me. Still here. What do you want?', barks: ['Rain by Thursday. My knee is never wrong.', 'In my day the crows had manners.'] },
  { id: 'pip', name: 'Pip', ...at(3.2, -3.4), greeting: 'Are you a knight? You have a knight sort of face. I had a knight. He was wood.', barks: ['I can count to forty. Do you want to hear?', 'The well goes all the way down. I checked with a stone.'] },
  { id: 'maerwen', name: 'Maerwen Ashlight', role: 'Lamp-keeper of the Dawnglade', ...at(-45, 55), greeting: 'You are the first of your village to come and ask what I am looking at. Come, then. Look with me.', barks: ['I have seen this colour before. In my own glade.', 'A field does not go bad by itself.'] },
];

export const SHEAF_THINGS: { ware: string; shape: Shape; work: string; spots: [number, number][]; inOrder?: boolean }[] = [
  // Ten lie in and round Wellfield, south of the square; the reeve wants eight.
  { ware: 'grain-sack', shape: 'grain', work: 'Gathering', spots: spots([[-6, 40], [12, 38], [18, 56], [-4, 62], [8, 70], [-8, 50], [16, 46], [2, 48], [20, 66], [-2, 72]]) },
  { ware: 'toy-knight', shape: 'idol', work: 'Picking it up', spots: spots([[53.6, -48.6]]) },
  { ware: 'windfall-apple', shape: 'apple', work: 'Gathering', spots: spots([[-22, 30], [-28, 36], [-18, 40], [-32, 27], [-24, 46], [-36, 41], [-14, 34], [-30, 48]]) },
  { ware: 'field-lantern', shape: 'lantern', work: 'Lighting the lantern', spots: spots([[38, 7.5], [84, 2.5], [31, 30], [-13, -49], [71.5, -13]]) },
  // From the mill yard past Northfield to the foot of the ridge: each one is only found once the one before it was read.
  { ware: 'cart-track', shape: 'spot', work: 'Reading the tracks', inOrder: true, spots: spots([[-49, -13], [-3, -47], [45, -80], [67, -50]]) },
  { ware: 'stolen-grain', shape: 'crate', work: 'Gathering', spots: spots([[94, -84], [107, -86], [103, -97], [92, -95], [109, -93], [98, -103], [88, -88]]) },
  { ware: 'signal-fire', shape: 'brazier', work: 'Dousing the fire', spots: spots([[86.5, -67], [60.5, -103], [76, -84]]) },
  { ware: 'black-ear', shape: 'ears', work: 'Gathering', spots: spots([[-62, 92], [-80, 90], [-70, 96], [-84, 102], [-64, 104], [-76, 110], [-58, 100], [-72, 88]]) },
  { ware: 'seed-corn', shape: 'sack', work: 'Gathering', spots: [GRANARY.inRoom('seed-vault', -3, 2), GRANARY.inRoom('seed-vault', 3, -3), GRANARY.inRoom('sack-store', -3, -2), GRANARY.inRoom('sack-store', 2, 3), GRANARY.inRoom('threshing-floor', 5, -3)] },
  { ware: 'magpie-ledger', shape: 'book', work: 'Taking the ledger', spots: [GRANARY.inRoom('counting-room', -4, -5)] },
  { ware: 'harvest-bell', shape: 'bell', work: 'Ringing the bell', spots: spots([[7.6, 6.4]]) },
];

export const SHEAF_CHESTS: { id: string; x: number; z: number; coins: number; item: string }[] = [
  { id: 'chest-magpie-camp', x: inLand('fields', 110, -96)[0], z: -96, coins: 14, item: 'drover-leggings' },
  { id: 'chest-blackfield', x: inLand('fields', -86, 112)[0], z: 112, coins: 10, item: 'apple-cider' },
  { id: 'chest-granary-loot', x: GRANARY.inRoom('loot-hall', 4, -4)[0], z: GRANARY.inRoom('loot-hall', 4, -4)[1], coins: 28, item: 'watch-cloak' },
  { id: 'chest-granary-nest', x: GRANARY.inRoom('magpie-nest', -6, -7)[0], z: GRANARY.inRoom('magpie-nest', -6, -7)[1], coins: 40, item: 'field-boots' },
];

const kill = (ware: string, count: number, label: string): Quest['goal'] => ({ ware, count, label });

export const SHEAF_STORY: Quest[] = [
  // Arrival, and the harvest.
  {
    id: 'sheaf-arrival', title: 'A Seat on the Cart', giver: 'hob', turnIn: 'aldith', xp: 80,
    offer: "There. Wheelbrook, as promised, and you still have all your teeth. Most roads cannot say as much.\n\nYou will want the reeve first. Aldith Barleycross. She looks at every new face before supper, and if she likes it she finds it work, and if she does not like it she finds it harder work.\n\nStraight down this way to the well, then look for the big house with the bell on its roof. Tell her Hob brought you. On second thought, do not. I still owe her for a wheel.",
    waiting: "The reeve's hall is the long house with the bell, north of the well. She is usually standing in front of it, counting something.",
    check: 'A new face. Let me look at it properly.',
    thanks: "Hob's cart, was it? Then you have already survived the worst Wheelbrook has to offer.\n\nI am Aldith. I keep the tally, settle the quarrels and ring the bell, and in harvest week I do all three before breakfast. We bring the corn in, we send the crown's share up the King's Way to Stagwall, and what is left has to last forty people until spring.\n\nYou picked a strange year to arrive. But you came, and that is more than some did. Welcome.",
  },
  {
    id: 'sheaf-sacks', title: "The Harvest Won't Wait", giver: 'aldith', turnIn: 'osmund', after: 'sheaf-arrival', xp: 120, rewards: ['harvest-charm', 'millers-band'],
    offer: "Here is your first lesson in farming. The corn does not care that you have only just arrived.\n\nThe reapers filled their sacks in Wellfield, south of the square, and then the supper bell rang and every one of them dropped what they were carrying. The sacks are still lying there, and the sky has a look I do not like.\n\nBring eight of them in and take them to Osmund at the mill, west along the brook. He will complain. That is how you know he is pleased.",
    waiting: 'The sacks lie in and around Wellfield, the wheat field south of the well. Osmund Millward waits at the mill, west of the village.',
    check: 'Sacks? Tell me those are sacks. Tell me they are full.',
    thanks: "Eight! And dry! I had bet Hesper a week of bread that half of them would sprout where they lay.\n\nListen to that. That is the wheel taking up the strain, and that is the stones biting. Tomorrow this is flour, and the day after it is bread, and the day after that somebody tells me it was too coarse.\n\nHere. The reeve said the choosing was yours.",
    goal: { ware: 'grain-sack', count: 8, label: 'Grain sacks gathered' },
  },
  {
    id: 'sheaf-weevils', title: 'Snouts in the Corn', giver: 'osmund', turnIn: 'osmund', after: 'sheaf-sacks', xp: 180, rewards: ['drover-wraps', 'hedger-gloves'],
    offer: "Look at this ear. No, closer. See the holes? Every one of them was a kernel this morning.\n\nWeevils. We get them every year, the size of your thumbnail, and you shake them out of the sack and think no more of it. This year they are the size of a dog and they shake the sack.\n\nThey are in Longacre, east of the south road, and up in Northfield. They will not come for you, they have corn to eat. That is rather the problem. Eight fewer, and I can mill without something looking back at me from the hopper.",
    waiting: 'The weevils sit in the corn of Longacre, south-east of the village, and in Northfield beyond the reeve\'s hall. They only fight when they are struck.',
    check: 'Well? Is my corn its own again?',
    thanks: "Eight. I counted the quiet. You can hear a field when nothing is chewing it.\n\nI will tell you what I told the reeve, and what she did not want to hear. A weevil does not grow that big on corn. Something else is feeding them, and whatever it is, it came up out of the ground this year and not before.\n\nBut that is a thought for people who are paid to think. I am paid to grind. Take these, you have earned them.",
    goal: kill('weevil', 8, 'Corn Weevils slain'),
  },
  {
    id: 'sheaf-tracks', title: 'Lighter by Morning', giver: 'osmund', turnIn: 'edric', after: 'sheaf-weevils', xp: 160,
    offer: "While you are here. I stack forty sacks in the yard at dusk and count thirty-six at dawn. Three nights running.\n\nNow, a weevil eats corn. It does not carry it off in a cart. And there are wheel ruts behind my woodshed that were not made by any wheel of mine.\n\nFollow them. Start at my yard, behind the cart, and see where they go. I would do it myself, but the wheel never stops and neither do I. If they lead where I think they lead, Edric Stile at the watch post will want to hear it before I do.",
    waiting: 'The ruts begin in the mill yard, by the cart. Each one shows where the next lies. Edric Stile keeps the watch post north-east of the village.',
    check: 'You have the look of someone who followed something further than they meant to.',
    thanks: "From the mill, past the reeve's hall, round the top of Northfield and up towards the ridge. Four sacks a night.\n\nThen it is them. I have been telling the reeve since midsummer. They call themselves the Magpies, and a year ago they were six hungry people behind a hedge. Now there are tents up there, and lookouts, and somebody who can count.\n\nSit down. If you have walked their road once, you can walk it again with me telling you where to step.",
    goal: { ware: 'cart-track', count: 4, label: 'Cart tracks read' },
  },
  // The village's small troubles. They wait for the first piece of work, the sacks: a newcomer has one task before
  // the village has several (Antonia, 2026-12-30: "the first quest should be just one quest").
  {
    id: 'sheaf-knight', title: 'Sir Acorn Is Missing', giver: 'pip', turnIn: 'pip', after: 'sheaf-sacks', xp: 100, gift: 'harvest-pie',
    offer: "I had a knight. His name is Sir Acorn and he is wood, and he has a sword but it broke, so now he has a stick.\n\nI took him to the duck pond to fight the ducks. He was winning. Then the big crow came and I ran, and Sir Acorn did not run, because he is brave and also because he cannot.\n\nThe duck pond is north, past the reeve's house, behind the corn. I am not allowed to go back. You are big. Nobody tells big people where they are allowed.",
    waiting: 'Sir Acorn stayed at the duck pond, north-east of the village behind Northfield.',
    check: 'Did you find him? Was he still fighting?',
    thanks: "Sir Acorn! He is wet. Did he win? He says he won.\n\nMam says a favour has to be paid for or it goes sour. So this is for you. It is a pie. I only ate the corner.",
    goal: { ware: 'toy-knight', count: 1, label: 'Sir Acorn found' },
  },
  {
    id: 'sheaf-lanterns', title: 'Lanterns Before Dark', giver: 'merrit', turnIn: 'merrit', after: 'sheaf-sacks', xp: 150, coins: 8,
    offer: "You have a steady hand? Show me. Good enough.\n\nWheelbrook hangs five lanterns on its ways in harvest week, so that the reapers find their way home and anybody who is not a reaper thinks twice. I fill them, the watch lights them. This year the watch is busy staring at the ridge, and the lanterns hang dark.\n\nHere is a flask of oil and a taper. One on the way in from the gate, one further out towards it, one on the south road, one on the north way and one on the path to the watch post. Light all five, and the oil is on the house.",
    waiting: 'Five lanterns stand along the ways out of the village: two towards the east gate, one south, one north and one towards the watch post.',
    check: 'Do they burn? I can see two from here if I stand on the crate.',
    thanks: "All five. I walked out to look, and then I walked back in again very quickly, which is exactly what a lantern is for.\n\nPeople say light keeps thieves away. It does not. It keeps honest people from becoming thieves, which is cheaper.\n\nYour pay. Count it, I would.",
    goal: { ware: 'field-lantern', count: 5, label: 'Field lanterns lit' },
  },
  {
    id: 'sheaf-apples', title: 'Windfalls', giver: 'hesper', turnIn: 'hesper', after: 'sheaf-sacks', xp: 160, gift: 'harvest-pie',
    offer: "You look like someone who has never been properly fed. Do not argue, I can tell by the wrists.\n\nThe harvest supper wants pies, and pies want apples, and the apple trees stand in the meadow south-west of the village, on the way to the old field. The wind brought half of them down last night. A windfall keeps three days if it is lucky.\n\nSix good ones. Not the ones with a hole. A hole means somebody got there first, and I do not cook somebody.",
    waiting: 'The apples lie in the meadow south-west of the village, either side of the path that leads to the bad field.',
    check: 'Apples? Let me smell them.',
    thanks: "Six, and not a hole in them. You have an eye. Or the worms were busy elsewhere, which this year I would believe.\n\nNow watch. Butter, flour from Osmund, a little of the honey the reeve thinks I do not know about. This one is yours, and do not let Pip talk you out of it.\n\nIf you want more work with more thanks in it, walk south to Furrow Farm. Old Wyn has not asked anyone for help in sixty years, which means he needs it badly.",
    goal: { ware: 'windfall-apple', count: 6, label: 'Windfall apples gathered' },
  },
  {
    id: 'sheaf-crows', title: 'A Murder on the Stubble', giver: 'wyn', turnIn: 'wyn', after: 'sheaf-apples', xp: 150, coins: 10,
    offer: "Hesper sent you. She would. That woman thinks I cannot lift my own spoon.\n\nSee Gatefield, east of the corn, the one we cut last week? There is a year's gleaning lying in that stubble, and the widows of this village live on gleaning. And there sit the crows, eating it, and when I walk out with my stick they do not fly. They look at me. One of them laughed.\n\nI have scarecrows. The crows sit on them. Five of those birds, and the rest may remember what a farmer is.",
    waiting: 'The crows sit on Gatefield, the stubble field east of Longacre, and in the elms south-west of the village. They come at whoever walks near.',
    check: 'Are those birds any fewer? My eyes are not what they were.',
    thanks: "Five. I heard them go. Not a sound I will lose sleep over.\n\nCrows used to keep away from a man. This year they come at you, and the weevils grow like calves, and my scarecrow in the far field is gone from its post, and I did not move it.\n\nSixty harvests. I know a bad one. This is not a bad one. This is a different thing wearing a bad one's coat.",
    goal: kill('fieldcrow', 5, 'Stubble Crows slain'),
  },
  {
    id: 'sheaf-hogs', title: 'Hogs in the Turnips', giver: 'wyn', turnIn: 'wyn', after: 'sheaf-crows', xp: 200, coins: 10,
    offer: "Since you are useful. My turnips.\n\nSomebody left the wood gate open, I am not saying who, his name is Hob, and now every hog between here and the hills is rooting in my turnip patch west of the barn. A hog can turn a row faster than a plough and to less purpose.\n\nFour of them should teach the others. They will leave you be until you start it, and then they will not. Mind the tusks. I have a scar I can show you, but not in daylight.",
    waiting: 'The hogs root in the turnip patch west of Furrow Farm, in the south of the Sheaflands.',
    check: 'Do I still have turnips, or do I have a hog wallow?',
    thanks: "Four, and the rest gone over the hill. That will do. That will do nicely.\n\nI will say a thing now and I will not say it twice. You work like someone from here. Take that to the reeve when she asks what you are made of.\n\nAnd take this. A farm that cannot pay its help is only a field with opinions.",
    goal: kill('hog', 4, 'Root Hogs slain'),
  },
  // The Magpies on the ridge.
  {
    id: 'sheaf-cutpurses', title: 'Magpies on the Ridge', giver: 'edric', turnIn: 'edric', after: 'sheaf-tracks', xp: 240, coins: 15,
    offer: "This is how it stands. The ridge north of here was sheep pasture. Now it is a camp, and there is a second one behind the hedge at the top of Northfield, and every night a cart goes up full and comes down empty.\n\nI am the field watch. All of it. The reeve asked Stagwall for six spears at midsummer and Stagwall sent a letter.\n\nSo it is you and me, and I have to stay where the village can see me. Go up. They wear black and white, like the bird. Eight of them, and they will start to wonder whether our corn is worth the walk.",
    waiting: 'The Magpies camp on the ridge north-east of the watch post, and behind the hedge north of Northfield. Their bruisers count as well.',
    check: 'You are walking, that is a start. How many?',
    thanks: "Eight. I watched the fire from here, and I saw them run about it like ants when you kick the hill.\n\nThey were neighbours once, some of them. Two bad harvests and a hard winter, and a clever voice telling them that corn belongs to whoever carries it. I knew one of them by name. I will not ask you whether you met him.\n\nTake your pay. It comes out of the watch chest, which is to say out of my pocket.",
    goal: kill('cutpurse', 8, 'Magpies defeated'),
  },
  {
    id: 'sheaf-loot', title: 'What Was Taken', giver: 'edric', turnIn: 'edric', after: 'sheaf-tracks', xp: 200, coins: 25,
    offer: "While you are up there. What they took is still ours.\n\nThey stack it round their fire on the ridge, in our own crates with the mill's mark on the lid. They have not even had the decency to scratch it off.\n\nFive crates is a week of bread for Wheelbrook. Carry down what you can. If a Magpie objects, you may tell him the field watch sends his regards.",
    waiting: 'The crates with the mill\'s mark stand round the fire of the Magpie camp, on the ridge north-east of the watch post.',
    check: 'Is that the mill\'s mark I see on your shoulder?',
    thanks: "Five. Set them down, set them down. Osmund will weep. He will say it is the flour.\n\nI opened one while you caught your breath. Our corn, and under it a purse, and in the purse coin that was never struck in this valley. Somebody is paying them. For grain they have already stolen.\n\nThink about that on your way back up. I am.",
    goal: { ware: 'stolen-grain', count: 5, label: 'Stolen crates recovered' },
  },
  {
    id: 'sheaf-fires', title: 'Blind the Lookouts', giver: 'edric', turnIn: 'edric', after: 'sheaf-cutpurses', xp: 260, coins: 20, rewards: ['watch-band', 'watch-cloak'],
    offer: "You have seen their fires. Three of them, in iron baskets: one below the ridge where the bowmen sit, one on the ridge's west shoulder, and one at the hedge camp.\n\nThey are not for warmth. One fire means the way is clear, two means the watch is out, three means run. They have been reading my movements off those baskets since midsummer.\n\nPut all three out. A bucket of sand each will do it. The bowmen will not like you being near, and they shoot further than you can throw. Go in from the side.",
    waiting: 'Three signal fires burn in iron baskets: at the lookouts\' fire below the ridge, on the ridge\'s west shoulder and at the hedge camp north of Northfield.',
    check: 'I have been watching the ridge. Tell me what I am not seeing.',
    thanks: "Dark. All three. For the first time since midsummer I can walk to the well without half the ridge knowing.\n\nAnd I saw what happened when the last one went out. They did not run for the hills. They ran west, every one of them, along the top of the fields towards the old granary. That is where their nest is, then. Under our noses, in our own stone.\n\nThe reeve must hear it. And you must have something from the watch for this. Choose.",
    goal: { ware: 'signal-fire', count: 3, label: 'Signal fires doused' },
  },
  // The field that went bad.
  {
    id: 'sheaf-warning', title: 'The Stranger at the Bad Field', giver: 'aldith', turnIn: 'maerwen', after: 'sheaf-sacks', xp: 60,
    offer: "One more thing, and I would rather it stayed between us.\n\nBlackfield, down in the south-west. It was Wyn's best wheat. This spring it came up grey, and by midsummer nobody would cut it, and now nobody will walk past it after dark.\n\nThree days ago an elf came up the road from the Dawnglade. An elf, here. They have not left their woods in my lifetime. She took one look at that field, sat down at the bend of the path, and has not moved since. Go and ask her what she sees. Be polite. I am told they notice.",
    waiting: 'Maerwen Ashlight sits at the bend of the path that leads south-west from the mill way to Blackfield.',
    check: 'The reeve sent you. Good. She listens better than she pretends.',
    thanks: "I am Maerwen. I keep lamps in the Dawnglade, and until this year that was all there was to keep.\n\nWe elves were left alone for a long time, and we were content to be. Then the light in our own glade began to thin, as if something were drinking it. We called it the Dimming, because we did not want to call it anything worse.\n\nI followed it south, hoping I was wrong. And here it is, in a wheat field, in a land that has never done anyone harm. So it is not ours alone. I am sorry. I would have liked to bring you better news.",
  },
  {
    id: 'sheaf-ears', title: 'Black Ears', giver: 'maerwen', turnIn: 'maerwen', after: 'sheaf-warning', xp: 220, coins: 10,
    offer: "I need to know how deep it goes, and I cannot enter that field. What is in it knows my kind, and it would wake all at once.\n\nYou it does not know yet. Go into Blackfield and bring me six ears of the grey corn. Take them from different rows. Do not taste one, whatever it smells of. They smell of bread, I am told. That is the cruel part.\n\nThe scarecrows there no longer stand where they were set. Walk between them, not towards them.",
    waiting: 'Blackfield lies at the end of the path, south-west of Maerwen. The grey ears stand among its rows.',
    check: 'Show me. Hold them out, do not hand them to me.',
    thanks: "Six rows, and every ear the same. Look, the kernel is whole, and inside it there is nothing. It has kept its shape and given away everything else.\n\nThat is what the Dimming does. It does not kill a thing. It empties it and leaves it standing, and then something else moves in.\n\nYour weevils fed on this. Your crows too. And the straw men of that field have been standing in it since spring.",
    goal: { ware: 'black-ear', count: 6, label: 'Black ears gathered' },
  },
  {
    id: 'sheaf-hollows', title: 'Straw That Walks', giver: 'maerwen', turnIn: 'maerwen', after: 'sheaf-ears', xp: 240, coins: 15,
    offer: "A scarecrow is a coat, a sack and a little straw. There is nothing in it. That is exactly why it was the first thing here to be filled.\n\nI count more than a dozen in Blackfield, and Wyn says he only ever set four. The rest walked in from other fields. They are gathering, and I would rather not learn what for.\n\nUnmake five of them. They are slow, and they are dry. But there are many, and they stand close. Do not let them come at you from two sides.",
    waiting: 'The straw hollows stand in Blackfield, at the end of the south-west path. Their eyes are lit.',
    check: 'There is straw in your hair. I take that for a good sign.',
    thanks: "Five. And when they fell, was there anything in them? No. There never is. Only the coat, and the smell of bread.\n\nYou have done more than thin them out. Each one you unmade, the field grew a little lighter. I could see it from here. Whatever sits in the middle of it has had to spend itself to hold the rest together.\n\nThat means it can be reached. Rest a moment. Then I will tell you the part I have been keeping back.",
    goal: kill('strawman', 5, 'Straw Hollows slain'),
  },
  {
    id: 'sheaf-harrowed', title: 'The Harrowed One', giver: 'maerwen', turnIn: 'maerwen', after: 'sheaf-hollows', xp: 320, coins: 30, gift: 'lampkeeper-pendant',
    offer: "In the middle of Blackfield stood the oldest scarecrow in the valley. Wyn's grandfather built it. The children called it the Harrowed One, because it wore a broken harrow tine for a hat pin, and they were only a little afraid of it.\n\nIt was the first to be filled, and the others were made in its likeness. While it stands, the field stays as it is.\n\nIt will not show itself to me. It will show itself to someone who walks into the middle of its field meaning to end it. I am asking you to be that person. I will hold what light I have over you from here. It is not much. It is everything I brought.",
    waiting: 'The Harrowed One wakes in the middle of Blackfield for whoever comes to end it.',
    check: 'I felt it go. The whole field let out a breath.',
    thanks: "It is done. Look at the field. Still grey, still dead, and it will be a year before anything grows there. But it is only dead now. That is a great deal better than what it was.\n\nI will go back to the Dawnglade and tell them what I saw: that the Dimming is in the lands of men too, and that it was a woman of Wheelbrook, or a man, I am still bad at telling, who put out its first root here.\n\nThis was my mother's. It holds a little of our glade's light. Wear it. I think the time is coming when our peoples will need to know each other's faces.",
    goal: kill('harrowed', 1, 'The Harrowed One slain'),
  },
  // Under the old granary.
  {
    id: 'sheaf-rats', title: 'Fat on Our Corn', giver: 'osmund', turnIn: 'osmund', after: 'sheaf-fires', xp: 180, coins: 20,
    offer: "Edric says they have gone to ground under the old granary. That place has been a ruin since my father's day. Good stone, bad roof. The cellars are sound, mind, I played in them as a boy.\n\nIf the Magpies store our corn down there, then every rat in the valley knows it by now. And a rat that has eaten its fill of stolen grain for a season is not a rat you shoo with a broom.\n\nSix of them. Call it a favour to an old mill. The way down is the hatch at the foot of the ruin, north-west along the old cart way.",
    waiting: 'The grain rats live in the first cellars under the Old Granary, north-west of the village. The hatch lies at the ruin\'s foot.',
    check: 'You smell of cellar. How fat were they?',
    thanks: "Six, and each the size of a lapdog? I knew it. I said so. Nobody listens to a miller.\n\nThat is our corn they are made of, you understand. Every one of those rats is a sack I ground in my head and never saw.\n\nHere. From the mill. And if anyone asks, the flour was always this fine.",
    goal: kill('grainrat', 6, 'Grain Rats slain'),
  },
  {
    id: 'sheaf-seedcorn', title: 'Next Year in a Sack', giver: 'aldith', turnIn: 'aldith', after: 'sheaf-fires', xp: 200, coins: 35,
    offer: "Edric has told me where they ran. The old granary. I should have thought of it. We all stopped seeing that ruin years ago, and that is exactly the kind of place a clever thief would choose.\n\nListen. I can stand to lose bread. What I cannot lose is the seed corn. It went missing from the tithe barn a month ago, the best of the best, kept back for sowing. Without it we do not have a bad winter. We have no spring.\n\nIt will be in marked sacks, tied with red cord. Four of them. The way down is the hatch at the ruin's foot. Bring them back and I will sleep for the first time since midsummer.",
    waiting: 'The seed corn lies in sacks tied with red cord, in the store rooms under the Old Granary. The hatch is at the ruin\'s foot, north-west of the village.',
    check: 'Red cord. Is that red cord?',
    thanks: "Four. All four. Give me a moment.\n\nThere. A reeve does not do that in front of people. You saw nothing.\n\nThis is next year, do you understand? Every loaf in Wheelbrook between now and the harvest after next is in these four sacks. You did not bring back grain. You brought back the village.",
    goal: { ware: 'seed-corn', count: 4, label: 'Seed corn recovered' },
  },
  {
    id: 'sheaf-ledger', title: "The Magpies' Ledger", giver: 'aldith', turnIn: 'aldith', after: 'sheaf-seedcorn', xp: 300, coins: 30, gift: 'harvest-tunic',
    offer: "Now that I can think again. Edric found foreign coin in one of our crates. Somebody is buying what the Magpies steal, and thieves who sell keep count.\n\nSomewhere in those cellars there is a room where they do their sums. A table, a candle, and a book. I want that book. I want to know who in this world pays good silver for a poor village's corn, and why they want us hungry.\n\nIt will be deeper in than the store rooms, and better guarded. Take care down there. You are worth more to me than a book. But only just, so bring the book.",
    waiting: 'The Magpies keep their ledger in the counting room, in the middle of the cellars under the Old Granary.',
    check: 'Is that it? Put it on the bench. Let me read.',
    thanks: "Grain in, silver out. Dates. Weights, and they are honest weights, curse them. And every entry signed with the same mark: a bird, drawn in one line.\n\nBut look here, at the buyer. No name. A drawing. A lamp, upside down, with no flame in it. Forty sacks to the lamp without a flame. Sixty. A hundred. And beside the last one, in another hand: 'Leave them nothing to sow.'\n\nThis was never thieving. Someone wants this valley empty. Wear this, it was my husband's best. I need you to look like someone people follow.",
    goal: { ware: 'magpie-ledger', count: 1, label: 'Ledger found' },
  },
  {
    id: 'sheaf-mother', title: 'Mother Magpie', giver: 'aldith', turnIn: 'aldith', after: 'sheaf-ledger', xp: 500, coins: 60, gift: ['threshing-staff', 'reaper-blade', 'threshing-staff', 'gleaner-knife', 'threshing-staff'],
    offer: "The mark in the ledger. I know that hand. Her name was Morwenna Pye, and twenty years ago she kept the tithe barn for my mother. She could count faster than anyone in the valley, and one winter she counted that the barn would feed her own before it fed the rest of us.\n\nThey call her Mother Magpie now. She sits in the last cellar, the deep one, with the biggest of them either side of her. She will not leave, and they will not scatter while she is there.\n\nI will not dress it up. She is dangerous, and she is clever, and she is not alone. Take friends if you have them. End it, and come home.",
    waiting: 'Mother Magpie holds court in the deepest cellar under the Old Granary. She is more than one fighter should take on alone.',
    check: 'You are back. Say it plainly.',
    thanks: "Then it is over. Twenty years. I thought I would feel more, and I mostly feel tired.\n\nShe took the lamp-maker's silver, but I do not think she ever knew what it was for. She thought she was robbing a village. Somebody else was starving one. There is a difference, and it will matter where you are going.\n\nThe village made this for whoever ended it. We did not know who that would be. I am glad it is you.",
    goal: kill('mothermagpie', 1, 'Mother Magpie defeated'),
  },
  // The end of the harvest, and the road out.
  {
    id: 'sheaf-supper', title: 'The Harvest Supper', giver: 'hesper', turnIn: 'hesper', after: 'sheaf-mother', xp: 240, coins: 30,
    offer: "There you are. I have had forty people asking me when, and I have told every one of them: when the one who did it says so.\n\nThe pies are out. The seed corn is back in the barn, the ridge is dark, and Wyn has shaved, which nobody alive has seen before.\n\nThe harvest bell hangs at the market cross by the well. Whoever rings it calls Wheelbrook to supper, and this year that is not the reeve's place and it is not mine. Go on. Give it a proper pull.",
    waiting: 'The harvest bell hangs at the market cross, beside the well in the middle of the village.',
    check: 'I heard it. The whole valley heard it.',
    thanks: "Listen to them. Forty people and one fiddle that has never been in tune.\n\nOsmund is telling everyone the flour was his idea. Edric has not looked at the ridge for a whole hour. Pip has introduced Sir Acorn to the elf.\n\nYou came in on a cart with nothing, and you are going to leave with half this village in your pockets. Eat first. Then go and see the reeve. She has that face again.",
    goal: { ware: 'harvest-bell', count: 1, label: 'Harvest bell rung' },
  },
  {
    id: 'sheaf-letter', title: 'A Letter for the Steward', giver: 'aldith', turnIn: 'halric', after: 'sheaf-supper', xp: 260, coins: 12,
    offer: "Sit down. I have been writing all night, and my hand is better at tallies than at letters.\n\nA field that went grey. An elf who walked out of her woods to tell us why. A ledger with a lamp in it that has no flame. Each alone I could explain away. All three in one harvest, I cannot.\n\nThe Lord Steward in Stagwall keeps the realm's old ledgers, and he owes this valley six spears and an answer. Take him my letter and the Magpies' book. Out by the east gate and along the King's Way until you see the wall. It is a longer road than any you have walked here, and a city is a stranger place than a field.\n\nWheelbrook will keep. We always have. Go and find out what is doing this to us.",
    waiting: "Stagwall lies at the far end of the Drovers' Road, which begins at the east gate of the Sheaflands. The Lord Steward stands before the Hart Palace, at the far end of the city from its gate.",
    check: 'A letter? From the Sheaflands? Give it here.',
    thanks: "Aldith Barleycross does not write to the palace unless the sky is falling, and she writes four pages.\n\nA grey field. Hollow corn. And this drawing: a lamp, turned over, with no flame. I have seen that mark before, in ledgers far older than hers, and I had hoped never to see it in fresh ink.\n\nYou are not the first to bring me this news this season, and that frightens me more than the news does. Three other valleys have sent riders. Stand easy. You have walked a long way to find out that your village's trouble is the realm's.",
  },
];
