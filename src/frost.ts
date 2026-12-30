import { MINE, inLand } from './lands.ts';
import type { Quest } from './quests.ts';
import type { Folk, Shape } from './story.ts';

/**
 * The Whitestair (zone id frost) and the Brightseam Mine (zone id mine): the snowed-in high valley of dwarves and gnomes: its people, its quest things and its quests.
 *
 * MADE BY A SCRIPT: _automatic_testing/frost/merge.ts writes this file and src/de-frost.ts from spec.json (the
 * skeleton, itself written by spec.py) and texts.json (the prose) beside it. Change those and run it again.
 * src/story.ts spreads these lists into its own. All names are proposals.
 */

const at = (dx: number, dz: number): { zone: 'frost'; x: number; z: number } => ({ zone: 'frost', x: inLand('frost', dx, dz)[0], z: dz });
const inRoom = (room: string, dx = 0, dz = 0): { zone: 'mine'; x: number; z: number } => ({ zone: 'mine', x: MINE.inRoom(room, dx, dz)[0], z: MINE.inRoom(room, dx, dz)[1] });
const spots = (list: number[][]): [number, number][] => list.map(([x, z]) => inLand('frost', x, z));

export const FROST_FOLK: Folk[] = [
  { id: 'brunna', name: "Brunna Kettlecairn", role: "Hearthwarden", ...at(0.5, -1.5), greeting: "Forty loads of firewood to the thaw, if nobody gets clever. Shut the door behind you, wherever you go.", barks: ["A warm village is a counted village.", "Tilly! Your wheel is whistling again!"], plain: true },
  { id: 'sigga', name: "Sigga Emberloaf", role: "Hall Cook", ...at(7.4, -7.8), greeting: "Sit, eat, then talk! Eleven winters this pot has never been empty, and it will not start with you.", barks: ["Bowls! Who has not had a bowl?", "You eat like a sparrow. Come back and do it properly!"], wares: ['oat-loaf','roast-meat','fish-stew','apple-cider'], plain: true },
  { id: 'ketil', name: "Ketil Coldiron", role: "Village Smith", ...at(-7, -8.5), greeting: "Iron holds. Brass shines. You pick.", barks: ["Hot. Stand back.", "Brass. Hm. Pretty."], wares: ['leather-jerkin','hide-leggings','leather-boots','iron-helm'], plain: true },
  { id: 'marit', name: "Marit Packframe", role: "Sutler", ...at(7.8, 4), greeting: "Everything here came up the Stair on my back, and it is priced by the step. Look as long as you like, looking is the one thing I give away.", barks: ["Good cloth, honest seams, my own two knees.", "The price is the price. The snow does not haggle either."], wares: ['belt-pouch','traveller-satchel','linen-shirt','hooded-cloak'], plain: true },
  { id: 'tilly', name: "Tilly Buttonwhistle", role: "Steamwright", ...at(-16.4, 11.2), greeting: "Hello, yes, you, I know you! Mind Huffkin, she spits when she is warm. The spring gives me heat for nothing, and getting rid of it costs me all day.", barks: ["Three turns, not four. I counted, Huffkin, do not argue.", "The wheel is running sweet today. Listen to that!"], plain: true },
  { id: 'wendel', name: "Wendel Copperkettle", role: "Weather Reader", ...at(-3, 12.5), greeting: "Two hands and a thumb of new snow since midnight, wind from the Stair. It is all in the ledger, if anybody ever asks. Nobody asks.", barks: ["Snowfall, hour, depth. In that order, always.", "That cannot be right. Add it again, Wendel."], plain: true },
  { id: 'posy', name: "Posy Lampwick", role: "Lamp Keeper", ...at(-2.5, -7.5), greeting: "Every lamp in this valley has had my hands on it today. If you see one dark, tell me which, and I will take it personally.", barks: ["Trim the wick, fill the oil, mind your fingers.", "A dark lamp is just a lamp that has not met me yet."], plain: true },
  { id: 'hroald', name: "Hroald Pickhand", role: "Mine Foreman", ...at(-3.5, -106.5), greeting: "That is the Brightseam behind me. She has fed this valley for two hundred winters, and I will thank you to knock the snow off your boots.", barks: ["She creaks when she is cold. That is all it is.", "Day shift! Keep that fire up!"], plain: true },
  { id: 'cobb', name: "Cobb Tinderwick", role: "Assayer", ...at(4.2, -97.5), greeting: "Hold still. Hm. No gold on you. Then we can talk like honest folk.", barks: ["The scale has never lied to me. I cannot say that of anyone else.", "A hair too light. Somebody will explain that."], plain: true },
  { id: 'tove', name: "Tove Lampblack", role: "Miner", ...inRoom('winding-hall',2,5), greeting: "Welcome to the Winding Hall. Finest hall in the mine, and I should know, I have not left it in four days.", barks: ["Sleep is for the day shift. Oh, wait.", "I heard that, rat. I know where you live."], plain: true },
  { id: 'dagny', name: "Dagny Icehook", role: "Ice Fisher", ...at(-45, 54.5), greeting: "Hush a moment. Hear that crack, far out? That is Glassmere saying the cold will hold another week. Thank you, neighbour.", barks: ["Morning, old neighbour. What have you kept for me?", "Slow smoke, slow fish. Nothing good is hurried."], plain: true },
  { id: 'kolli', name: "Kolli Snowshoe", role: "Trapper", ...at(52.5, 67.5), greeting: "You came up the path on your heels. I heard you from the third pine. Sit down, I will not tell the hares.", barks: ["Fox, last night. Limping a little, poor fellow.", "Quiet. The wood is saying something."], plain: true },
  { id: 'hallgerd', name: "Hallgerd Stairkeep", role: "Warden of the Stair Gate", ...at(138.5, -1), greeting: "The Stair is shut. It was shut yesterday and it will be shut tomorrow. I tell you so you need not ask.", barks: ["Nothing up, nothing down. A quiet watch.", "I will sleep at the thaw. Somebody remind me."], plain: true },
];

export const FROST_THINGS: { ware: string; shape: Shape; work: string; spots: [number, number][] }[] = [
  { ware: 'frost-snowdrift', shape: 'snowdrift', work: "Shovelling", spots: spots([[-6.5,7],[7.5,11.5],[18.5,0],[2,-13.5],[-9.5,-1],[13,-4.5]]) },
  { ware: 'frost-ice', shape: 'ice', work: "Cutting the ice", spots: spots([[-74,-108],[-66,-108],[-58,-110],[-78,-103],[-70,-101],[-83,-108]]) },
  { ware: 'frost-gauge', shape: 'gauge', work: "Knocking off the ice", spots: spots([[58,-28],[-52,-44],[22,84],[104,36]]) },
  { ware: 'frost-lantern', shape: 'lantern', work: "Lighting the lantern", spots: spots([[7,-22],[-1,-52],[2,-70],[-2,-92],[30,-55],[58,-61.5]]) },
  { ware: 'frost-icehole', shape: 'icehole', work: "Hauling in the line", spots: spots([[-70,66],[-88,68],[-80,84],[-64,80],[-92,82],[-76,57]]) },
  { ware: 'frost-nugget', shape: 'nugget', work: "Prying loose the gold", spots: [MINE.inRoom('winding-hall',-5,3), MINE.inRoom('rat-drift',2,-3), MINE.inRoom('rat-drift',-4,2), MINE.inRoom('ore-bins',3,2), MINE.inRoom('ore-bins',-3,-3), MINE.inRoom('old-stope',0,4), MINE.inRoom('old-stope',4,-2)] },
  { ware: 'frost-dullgold', shape: 'dross', work: "Breaking off a sample", spots: [MINE.inRoom('dull-seam',3,2), MINE.inRoom('dull-seam',-4,1), MINE.inRoom('dull-seam',0,-5), MINE.inRoom('dull-seam',5,-3)] },
];

export const FROST_STORY: Quest[] = [
  {
    id: 'frost-drifts', title: "Dig Out the Doors", giver: 'brunna', turnIn: 'brunna', xp: 80,
    offer: "There you are. Good. It snowed the whole night, and I make it a full load of firewood lost if the doors stay shut till noon: nobody bakes, nobody smiths, and the gnomes cannot get at their wheel.\n\nThere are drifts before the forge, the Long Hearth, the Kettleworks and the stalls, and more across the square. Clear five of them. You know where the shovels hang. Everybody in Coldkettle digs, and today that means you.",
    waiting: "Clear five snowdrifts in Coldkettle: they lie before the forge, the Long Hearth, the Kettleworks and the stalls, and across the square. Then come back to Brunna Kettlecairn on the square.",
    check: "Five? I counted from here, but say it yourself.",
    thanks: "Five drifts, and the doors swing. That is how this valley works: everybody digs, nobody asks who started.\n\nSo now you may ask for work at any door here and not be laughed at. Sigga wants something for her pot. The gnomes are in a state, all three: Tilly at the Kettleworks, Wendel with his gauges, Posy with her lamps. And I have a message that needs carrying up to the mine. Go on. The day is short and already paid for.",
    goal: { ware: 'frost-snowdrift', count: 5, label: "Snowdrifts cleared" },
  },
  {
    id: 'frost-hares', title: "Something for the Pot", giver: 'sigga', turnIn: 'sigga', after: 'frost-drifts', xp: 150, gift: 'roast-meat',
    offer: "You! You dug, I saw you, so you get fed. But look in there first. See the bottom of that pot? Neither do I, and I mean to keep it so. Eleven winters it has never been empty!\n\nSix snow hares, that is what it wants. They run in the Hushwood, the pines south-east of the village, all along the way to the trapper's hut, and down on the shore of Glassmere in the south-west. Fat ones, mind. A thin hare is only broth with ambitions.",
    waiting: "Catch six Snow Hares for Sigga Emberloaf's pot. They run in the Hushwood, south-east of Coldkettle along the way to the Trapper's Hut, and on the shore of Glassmere, the frozen lake in the south-west.",
    check: "Is that six pairs of ears I see?",
    thanks: "Six! And fat, look at that. In they go. By tonight the whole hall will smell of it, and Ketil will pretend he only came by for the warmth.\n\nNow you. Sit. No, sit. Here is a cut off the spit, and you will eat it where I can watch. I know everything I need to know about a body from how it eats. There. Now that is an appetite I can respect!",
    goal: { ware: 'snowhare', count: 6, label: "Snow Hares caught" },
  },
  {
    id: 'frost-ice', title: "Clear Ice for the Kettleworks", giver: 'tilly', turnIn: 'tilly', after: 'frost-drifts', xp: 160, rewards: ['kettle-mittens','snowshoe-boots'],
    offer: "Oh good, hands! Listen. The spring turns my wheel for nothing, lovely, but Huffkin, that is the condenser, needs cold to work, and snow is no use. Snow is half air. I measured. It is like cooling her with a feather pillow.\n\nWhat she wants is clear blue ice, and that grows in one place: the Hanging Ice, the frozen waterfall on the crag. Take the mine way north. Shortly before the mine a way forks west along the foot of the crag. Follow it to the fall and cut me five blocks at its foot.",
    waiting: "Take the mine way north from Coldkettle and, where the way forks shortly before the mine, turn west along the foot of the crag to the Hanging Ice. Cut five blocks of clear ice at the foot of the frozen fall and bring them to Tilly Buttonwhistle at the Kettleworks.",
    check: "Is it blue? Hold one up. Tell me it is blue.",
    thanks: "Blue all the way through, not one bubble! Oh, you can cut. In she goes. Listen. Hear that? That is Huffkin not complaining, and I have not heard it since the first snow.\n\nFive blocks will keep her sweet for a good while. Now, I do not let work go unpaid, and I made two things this week when I should have been sleeping. Pick one. Both are warmer than anything a dwarf ever knitted, and you may tell Brunna I said so.",
    goal: { ware: 'frost-ice', count: 5, label: "Blocks of clear ice cut" },
  },
  {
    id: 'frost-gauges', title: "What the Weather Did", giver: 'wendel', turnIn: 'wendel', after: 'frost-drifts', xp: 180, coins: 10,
    offer: "Ah. You have two arms and no ledger. Excellent. I keep four weather gauges on the heights round this valley, and last night every one of them iced over. An iced gauge reads nothing, and a morning with no reading is a hole in my book.\n\nKnock the ice off all four, gently. One stands on the rise north-east of the village, one west of the mine way, one in the south beyond the Hushwood, one above the road to the Stair Gate in the east. I read them from here, through the glass.",
    waiting: "Knock the ice off Wendel Copperkettle's four Weather Gauges on the heights round the valley: on the rise north-east of Coldkettle, west of the mine way, in the south beyond the Hushwood, and above the road to the Stair Gate in the east.",
    check: "Four? Gently, I hope. They are not anvils.",
    thanks: "Four freed, four read. Three read exactly as they should: cold, clear, wind off the Stair. I could have written those in my sleep.\n\nThe fourth is the one towards the north-east, towards the old stamp mill. It shows a cold that is no weather. No wind brings it, no cloud, and it sits in one place. I have added it three times. I do not like a number I cannot explain, and I like this one less the longer I look at it. Your pay, counted.",
    goal: { ware: 'frost-gauge', count: 4, label: "Weather gauges freed" },
  },
  {
    id: 'frost-lanterns', title: "Lamps Against the White", giver: 'posy', turnIn: 'posy', after: 'frost-drifts', xp: 150, coins: 8,
    offer: "Oh, the storm, the rotten storm! It blew out my way lanterns, every one, and I filled them myself yesterday. In driving snow those lanterns are how the miners find home. No lamp, no way, and then somebody is walking in circles in the white.\n\nI have the miners' lamps to trim before the shift, so be my legs. Light five. They stand beside the way north from the village to the mine, and beside the way that branches off it north-east towards the old stamp mill. I will watch from the square. I can tell my lamps apart from here.",
    waiting: "Light five Way Lanterns for Posy Lampwick. They stand beside the mine way that runs north from Coldkettle to the mine, and beside the way that branches off it north-east towards the Old Stamp Mill.",
    check: "I counted them coming on. Five, was it?",
    thanks: "I watched every one from the square. The ones on the mine way shine just as they should, a good round glow on the snow. Lovely.\n\nBut the last one on the stamp mill way. It burns. I can see the flame from here, steady as you like. And the snow round it stays dark. A lamp that burns and gives no light! I have kept lamps since I could reach a wick, and I have never seen that. I do not like it one bit. Here, you earned this.",
    goal: { ware: 'frost-lantern', count: 5, label: "Way lanterns lit" },
  },
  {
    id: 'frost-holes', title: "Lines Under the Ice", giver: 'dagny', turnIn: 'dagny', after: 'frost-drifts', xp: 160, gift: 'fish-stew',
    offer: "You are from the village. Good, then you have hands that work. Mine are bad today, the cold has got into the knuckles, and my lines have hung since yesterday. A line left too long feeds the lake, not the smokehouse.\n\nThey hang in holes cut through the ice, all over Glassmere. Walk out and haul in five for me. The ice holds. It holds, I say, I have walked it forty winters. It holds. He will groan under you a little, the old neighbour. He does that to everyone.",
    waiting: "Walk out onto the ice of Glassmere, the frozen lake south-west of Coldkettle, and haul in five of Dagny Icehook's lines at the Ice Holes. Then bring the catch back to Dagny at the Smokehouse on the shore.",
    check: "Did he give you anything, the old neighbour?",
    thanks: "A good catch. Fat ones, cold ones, the kind that smoke well. Thank you, neighbour, and thank you too.\n\nBut look here. Two of these lines are bitten clean through, and the fish gone off them. No fish does that. A pike takes the bait, not the line. Something with white fur has been coming down from the Bear Steps, and it has learned what a hole in the ice is for. Eat first. Here, from the pot. Then we talk about it.",
    goal: { ware: 'frost-icehole', count: 5, label: "Lines hauled in" },
  },
  {
    id: 'frost-bears', title: "The Smokehouse Thief", giver: 'dagny', turnIn: 'dagny', after: 'frost-holes', xp: 240, coins: 15,
    offer: "It is the snow bears. They have learned that smoke over this roof means fish, and now they do not even wait for the dark. One sat on my drying rack yesterday at noon and looked at me as if I were the one trespassing.\n\nI am sorry for it. We were good neighbours once, they kept to their rocks and I to my ice. But this winter they are thin and bold, and thin and bold comes through a door. They den among the broken rock of the Bear Steps, the rise west of the lake. Take the way that branches west off the lake way. Four of them.",
    waiting: "Slay four Snow Bears at the Bear Steps, the rise of broken rock west of Glassmere: take the way that branches west off the lake way. Then return to Dagny Icehook at the Smokehouse.",
    check: "Four? Tell me it was quick.",
    thanks: "Four. Then the rest will remember what rocks are for, and keep to them. Bears are not stupid. Only hungry.\n\nI take no pleasure in it, and I would think less of you if you did. Lean years make bad neighbours of everybody. Did you hear that, old one? You may freeze your holes shut in peace tonight, nobody will come pawing at them. Here. This is fairly earned, and the smokehouse door will stay on its hinges a while longer.",
    goal: { ware: 'snowbear', count: 4, label: "Snow Bears slain" },
  },
  {
    id: 'frost-wolves', title: "Teeth on Windscour", giver: 'kolli', turnIn: 'kolli', after: 'frost-drifts', xp: 220, coins: 12, rewards: ['hushwood-cloak','trapper-wraps'],
    offer: "Sit. No, the other stump, that one wobbles. Three nights running my traps have been emptied. Not sprung, emptied, and tidy about it. Rime wolves, off Windscour. Last night they followed my own tracks back to this door and stood there, breathing.\n\nFive of them need to stop. Windscour is the bare ridge beyond my hut, at the end of the way south-east. I would go myself. I have gone myself for fifty winters. But my knees have opinions these days, and they voice them on every slope.",
    waiting: "Slay five Rime Wolves on Windscour, the bare ridge beyond the Trapper's Hut, at the end of the way south-east through the Hushwood. Then return to Kolli Snowshoe at his hut.",
    check: "Five sets of tracks went up. How many came down?",
    thanks: "Five. I read it in the snow before you opened your mouth: you went up heavy and came down light. Good.\n\nThe rest of the pack will pull back over the ridge now. A wolf counts as well as any dwarf, and five is a number it understands. My traps are mine again, and I may even sleep with the shutter open. Here is your glimmer, and something I stitched on long evenings. Take the one you like. Both are quiet. I do not make loud things.",
    goal: { ware: 'rimewolf', count: 5, label: "Rime Wolves slain" },
  },
  {
    id: 'frost-foreman', title: "Word for the Foreman", giver: 'brunna', turnIn: 'hroald', after: 'frost-drifts', xp: 100,
    offer: "Now the message. I have counted the woodstore twice. The village has firewood for nine more days of smelting, and not a day more unless we burn what we cook with. Hroald knows what a smelter eats. He does not know I am counting.\n\nTake the mine way north to the Brightseam Mine, the mine in the crag. Hroald Pickhand is the foreman. You will find him at its mouth, by the day shift's fire. Tell him nine days, and ask him from me when the gold comes up again. He will growl. Let him.",
    waiting: "Follow the mine way north from Coldkettle to the Brightseam Mine in the crag. Hroald Pickhand, the foreman, stands at the mine's mouth by the day shift's fire.",
    check: "From Brunna, are you? Then it is a number. It is always a number.",
    thanks: "Nine days. Tell Brunna the gold comes up when my mine is mine again.\n\nThere are rats in her upper galleries. And in the lower ones a gang that calls itself the Night Shift, digging my seam by candle and carrying the gold off down the back ways. Thieves, in her. My day shift will not go below the first hall. There is work for a strong arm: from me, from the assayer Cobb at the Assay House beside the mine, and from Tove, who holds the first hall inside.",
  },
  {
    id: 'frost-rats', title: "Rats in the Brightseam", giver: 'tove', turnIn: 'tove', after: 'frost-foreman', xp: 180, coins: 12,
    offer: "Company! Sit on a crate. Not that one, that one is my bed. I stayed down when the others went up, because somebody has to keep these lamps lit, and because I am apparently an idiot.\n\nThe trouble is the seam rats. They have got into the stores. They gnaw the lamp wicks, and worse, they gnaw the ropes that hold the timbering, and I like the roof where it is. Six fewer would make a difference. They are here in the hall and in the galleries that lead off it to either side. I would help, but if I leave the lamps, the lamps go out.",
    waiting: "Slay six Seam Rats in the Brightseam Mine: in the Winding Hall, the first hall, and in the galleries that lead off it to either side. Then return to Tove Lampblack in the Winding Hall.",
    check: "Six? I only heard five squeals, but I was yawning.",
    thanks: "Six rats fewer. Do you know what that is in wicks? Neither do I, I am too tired to count, but it is a lot of wicks.\n\nAnd the ropes will hold now, which means the roof will hold, which means I might shut one eye tonight. One. The other stays on the crosscut, where the candles are. Here, the day shift left its pay box with me, and I say you have worked a shift. Do not tell Hroald I said that. No, do. He will pretend to mind.",
    goal: { ware: 'seamrat', count: 6, label: "Seam Rats slain" },
  },
  {
    id: 'frost-nuggets', title: "The Day Shift's Gold", giver: 'cobb', turnIn: 'cobb', after: 'frost-foreman', xp: 200, coins: 25, rewards: ['assayer-charm','brightseam-band'],
    offer: "You want work. Hm. Show me your hands. Empty. Good, keep them so until you are back. When the Night Shift came up from below, the day shift ran, and it left its last day's gold lying. Nuggets pried half out of the rock, as plain as buttons on a coat.\n\nThey are in the upper galleries: in the Winding Hall, in the galleries to either side of it, and in the old stope beyond. Gather six before the thieves do. Bring them straight to me. I will weigh every one, and I know to the grain what a day shift digs.",
    waiting: "Gather six Gold Nuggets in the upper galleries of the Brightseam Mine: in the Winding Hall, in the galleries to either side of it and in the old stope beyond. Bring them to Cobb Tinderwick at the Assay House beside the mine.",
    check: "On the scale. All of them. Pockets too.",
    thanks: "One. Two. Hm. Three, four, five. Six. And the weight is right. To the grain. Do you know how seldom I get to say that?\n\nI trust scales, not people. I have said so for forty years, and it has saved me a great deal of disappointment. But the scale says you are honest, and I do not argue with the scale. So. Your pay, and one of these two besides, made from Brightseam gold that I passed myself. Choose. I shall write your name in the good column.",
    goal: { ware: 'frost-nugget', count: 6, label: "Gold nuggets gathered" },
  },
  {
    id: 'frost-nightshift', title: "The Night Shift", giver: 'hroald', turnIn: 'hroald', after: 'frost-foreman', xp: 260, coins: 20,
    offer: "I want them out of her. The Night Shift, they call themselves, as if it were a shift and not a theft. They are dwarves, I will say that to my shame. Turned out of honest shifts elsewhere, every one, and now they dig mine.\n\nSix of them, driven off. They hold the lower galleries beyond the crosscut, which lies straight on from the Winding Hall: the crosscut itself, their camp east of it, and the powder store. Mind this. They stand in pairs and they come together, and their lookouts shoot. A lookout counts the same as a digger.",
    waiting: "Defeat six of the Night Shift in the lower galleries of the Brightseam Mine, beyond the crosscut that lies straight on from the Winding Hall: in the crosscut itself, in their camp east of it and in the powder store. They stand in pairs and come together, and their lookouts shoot. Lookouts count too.",
    check: "Six? Say it plainly. I have waited long enough.",
    thanks: "Six. Then they know now that she has a foreman.\n\nThat is the first good news I have had since the snow came, and I will not pretend otherwise. The day shift can go down as far as the crosscut again, and that is half a mine. But a gang does not dig a seam that neatly by itself. Somebody down there knows this mine as well as I do, and I am afraid I know his name. Your pay first. Then I will tell you.",
    goal: { ware: 'nightdigger', count: 6, label: "Night Shift defeated" },
  },
  {
    id: 'frost-pennyweight', title: "Weighed and Found Wanting", giver: 'hroald', turnIn: 'hroald', after: 'frost-nightshift', xp: 420, coins: 45, gift: 'day-shift-jerkin',
    offer: "His name is Dolf Pennyweight. He was my own shift-boss, eleven years, and I would have left him the mine. Then I caught him weighing gold with his thumb on the scale. I turned him out that same hour. It seems he did not go far.\n\nHe is the head of the Night Shift, and a gang with its head on keeps coming back. He sits in the Deep Gallery, at the bottom of the mine, beyond their camp, with two of his diggers beside him. Defeat him. He knows her as well as I do. He never loved her.",
    waiting: "Go down through the Brightseam Mine, past the Night Shift's camp east of the crosscut, to the Deep Gallery at the bottom of the mine and defeat Shift-Boss Dolf Pennyweight. Two of his diggers stand with him.",
    check: "You have been to the bottom. I can see it on you. Well?",
    thanks: "So Dolf is done. I thought I would be glad, and mostly I am tired. Still, she is mine again, top to bottom. Take this jerkin. It is a day shift's, and you have earned it.\n\nOne thing sits badly. His people shouted as they ran. That they were glad to be out. That nobody would dig the seam beyond the Deep Gallery, because the gold down there has gone wrong. Gold does not go wrong. Thirty years I have mined, and it is the one thing that does not.",
    goal: { ware: 'pennyweight', count: 1, label: "Shift-Boss Pennyweight defeated" },
  },
  {
    id: 'frost-dullseam', title: "Gold That Will Not Shine", giver: 'cobb', turnIn: 'cobb', after: 'frost-pennyweight', xp: 240, coins: 15,
    offer: "I have heard what the Night Shift shouted. Gold that has gone wrong. Hm. Thieves say a great many things, and I would give it no weight at all, except that they left it lying. A thief does not leave gold lying.\n\nBeyond the Deep Gallery, at the very bottom of the mine, there is a chamber the miners call the Dull Seam. Break off three samples of the gold there and bring them up to me. One warning. Pale lights drift in that chamber, with no lamp under them. Keep away from them, or put them out.",
    waiting: "Go down to the Dull Seam, the chamber beyond the Deep Gallery at the very bottom of the Brightseam Mine, and break off three samples of Dull Gold. Keep away from the pale lights that drift there or put them out, then bring the samples to Cobb Tinderwick at the Assay House.",
    check: "Do not hand it to me. Put it on the pan.",
    thanks: "I have weighed it. I have bitten it. I have put acid on it, twice. It is gold by every measure I own.\n\nBut look. I hold the lamp to it, so. It stays grey. It gives back no light at all. In forty years I have assayed nothing like it, and I do not have a column for it. Posy must see this. Lamps are her trade, and this is a matter of light, not of weight. Take your pay. I counted it under a good lamp.",
    goal: { ware: 'frost-dullgold', count: 3, label: "Samples of dull gold taken" },
  },
  {
    id: 'frost-pitlights', title: "Lights With No Lamp", giver: 'posy', turnIn: 'posy', after: 'frost-dullseam', xp: 280, coins: 18,
    offer: "Cobb showed me his grey gold. I held my best lamp to it, the one I never lend, and nothing came back. Do you remember my lantern on the stamp mill way? Burning, and the snow dark round it. That is the same thing twice, and I do not believe in twice.\n\nNow the pale lights in the Dull Seam, at the bottom of the mine. One has drifted up into the old stope. They are no lamps of mine. No oil, no wick, nothing under them. The miners call them Pit Lights. Put out four. A light I did not light has no business in my valley.",
    waiting: "Put out four Pit Lights in the Brightseam Mine. They drift in the Dull Seam at the very bottom of the mine, and one has drifted up into the old stope.",
    check: "Are they out? I will know if you fib. I always know with lights.",
    thanks: "Four out. Good. And I have a word for it now, from a gnome trader who had it from the lowlands. I made her say it twice. The Dimming. Light that is eaten.\n\nThere. It has a name, and a thing with a name can be looked at. So look with me: the same dark that sits in the seam stands out in the snow, at the old stamp mill. Under the mountain and on top of it. Take this. I think better when I have paid my debts.",
    goal: { ware: 'pitlight', count: 4, label: "Pit Lights put out" },
  },
  {
    id: 'frost-hollows', title: "What Walks in the Grey Drift", giver: 'wendel', turnIn: 'wendel', after: 'frost-gauges', xp: 260, coins: 15,
    offer: "I have followed my wrong number. On paper first, then on foot, as far as I cared to go. Round the Old Stamp Mill the snow has gone grey, and it does not glitter. Not at noon, not under a lamp. People have started calling it the Grey Drift. I dislike the name. It is accurate.\n\nAnd things walk in it. Figures of hoarfrost, in old miners' coats: the Rime Hollows. Five of them, if you please. The ruin stands at the end of the way that branches north-east off the mine way. I want to know whether my gauge reads true once they are gone.",
    waiting: "Defeat five Rime Hollows in the Grey Drift round the Old Stamp Mill, the ruin at the end of the way that branches north-east off the mine way. Then return to Wendel Copperkettle in Coldkettle.",
    check: "Five? Wait. Let me look at the gauge before you tell me.",
    thanks: "Five gone. I thank you, and I mean it. Now the number.\n\nIt does not read true. I looked the moment you came into sight, and again just now. The same cold, in the same place, to the mark. So the Rime Hollows are not the cause. They are a result. Whatever makes them is still there, and it does not show on any instrument I own. I shall enter that in the ledger, in ink, and I shall hate every letter of it. Your pay.",
    goal: { ware: 'rimehollow', count: 5, label: "Rime Hollows defeated" },
  },
  {
    id: 'frost-rimebound', title: "The Rimebound One", giver: 'posy', turnIn: 'posy', after: 'frost-pitlights', xp: 340, coins: 30, gift: 'lampwick-pendant',
    offer: "I went to the edge of the Grey Drift with a lamp in each hand, and neither would light. For me! But I saw it. In the middle of the Drift, before the Old Stamp Mill, stands one Rime Hollow taller than all the rest. It wears the coat of the stamp mill's last master.\n\nThe miners have a name for it already: the Rimebound One. It did not turn its head for me. I think it only shows itself to whoever comes for it. So go for it. The mill lies north-east, where the way off the mine way ends. Defeat it, and I will watch my far lantern.",
    waiting: "Go to the Old Stamp Mill in the north-east, at the end of the way that branches off the mine way, and defeat the Rimebound One in the middle of the Grey Drift before the ruin. It only shows itself to whoever comes for it.",
    check: "Wait. Do not say anything. Look north-east with me first.",
    thanks: "My far lantern gives light again tonight. I can see the snow round it shine from here, gold on white, just as a lamp should. Oh, I could cry, and I will not. Here. I made this from the wick of the first lamp I ever lit. It is yours.\n\nBut the grey has not gone from the Drift. It has only stopped spreading. I looked twice. This is bigger than one valley, and we are one valley. Brunna must send word up the Stair.",
    goal: { ware: 'rimebound', count: 1, label: "The Rimebound One defeated" },
  },
  {
    id: 'frost-gate', title: "Word Up the Stair", giver: 'brunna', turnIn: 'hallgerd', after: 'frost-rimebound', xp: 260, coins: 20, gift: 'belt-pouch',
    offer: "Posy has told me. Cobb has told me, with figures. Wendel has shown me his ledger, which I did not ask for. I keep fires. I do not know what to do with a dark that eats them, and I am old enough to say so.\n\nSo the cities must hear it. Here is a lump of the dull gold, and here is my message for Hammerdeep up the Stair and for Brasswick beyond it. Carry both east along the road to the Stair Gate, to its warden, Hallgerd Stairkeep. She is not a cheerful woman. She is a reliable one, and that is worth more.",
    waiting: "Carry the lump of dull gold and Brunna's message east along the road from Coldkettle to the Stair Gate at its end. Hallgerd Stairkeep, the warden, stands at the gate.",
    check: "From Brunna? She does not send a runner through this snow for nothing. Show me.",
    thanks: "Hold it to the fire. Hm. I turn it in the light and it stays grey. Nineteen winters I have stood at this gate, and I know what firelight does to gold.\n\nNow the bad part. The pass behind me is snowed shut, and it stays shut until the thaw crews dig down from above. Nobody gets up the Stair this side of spring. But a gate warden has a horn, and there are signals that mean send help and are older than I am. I will blow them tonight. You have done what this valley could do. When the Stair opens, Hammerdeep will want to hear it from the one who was there. Take this. You will want a pouch for the road.",
  },
];
