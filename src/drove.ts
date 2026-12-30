import { inLand } from './lands.ts';
import type { Quest } from './quests.ts';
import type { Folk, Shape } from './story.ts';

/**
 * The Drovers' Road: the people, the things and the quests of the land between the Sheaflands and Stagwall
 * (Antonia, 2026-12-30: "there needs to be an entire thing in between"). A newcomer meets a carter with a broken
 * wheel, is sent on to the hamlet of Pennycross, and finds work there and out on the land: false tollmen at the
 * old toll tower (the land's own line, which ends at the east gate, a step from the city), wolves on the heath,
 * the colliers' wood, the mere, and the old quarry, where the Dimming shows itself a second time. The reeve's
 * letter from Wheelbrook is carried through all of it. All names are proposals.
 *
 * MADE BY A SCRIPT: _automatic_testing/drove/merge.ts writes this file and src/de-drove.ts from spec.json (the
 * skeleton) and texts-a.json, texts-b.json (the prose) beside it. Change those and run it again.
 * src/story.ts spreads these lists into its own.
 */

const at = (dx: number, dz: number): { zone: 'drove'; x: number; z: number } => ({ zone: 'drove', x: inLand('drove', dx, dz)[0], z: dz });
const spots = (list: number[][]): [number, number][] => list.map(([x, z]) => inLand('drove', x, z));

export const DROVE_FOLK: Folk[] = [
  { id: 'axletree', name: "Tib Axletree", role: "Grain Hauler", ...at(-113.5, -3.5), greeting: "Mind the ditch, it has my cart in it. Nine years she has carried Wheelbrook's corn and never once complained. Have you, old girl?", barks: ["By axle and spoke, what a morning.", "Hush now, old girl. A wheel is only a wheel."] },
  { id: 'pikeward', name: "Gerent Pikeward", role: "Toll Keeper", ...at(-5.2, -5.6), greeting: "A penny a cart, and nothing for those on foot. You owe the crown nothing. I checked.", barks: ["Fourteen carts since dawn. It used to be forty.", "Thirty years, and not one sum out of place."] },
  { id: 'tapwell', name: "Joan Tapwell", role: "Alewife", ...at(12.2, -5.4), greeting: "Come in or stand there, but eat something either way! I know who you are. I know who everybody is, it saves time.", barks: ["Pie is hot, cider is cold, sit down!", "Hal Dunmow, your cattle are at my hedge again!"], wares: ['oat-loaf','apple-cider','harvest-pie'] },
  { id: 'packstaff', name: "Marlo Packstaff", role: "Pedlar", ...at(3.2, -0.5), greeting: "Bags, pouches and a shirt worn by nobody of note. Every piece has a story, and the story costs nothing extra.", barks: ["This pouch has crossed three rivers. Two of them on purpose.", "A pack is a shop that follows you about."], wares: ['belt-pouch','traveller-satchel','linen-shirt'] },
  { id: 'dunmow', name: "Hal Dunmow", role: "Drover", ...at(12.5, 13.2), greeting: "Mm. Good day. A herd goes at the pace of its slowest beast, and so do I.", barks: ["No hurry. The grass is not going anywhere.", "They lie down before rain. They are thinking about it."] },
  { id: 'ashby', name: "Sib Ashby", role: "Collier", ...at(-69.5, 91), greeting: "Stay upwind and touch nothing that smokes. A kiln burns five days. I can wait longer than you can talk.", barks: ["Blue smoke is good. White smoke is trouble.", "Every blade in Stagwall began as my black bread."] },
  { id: 'sedge', name: "Goody Sedge", role: "Herb Wife", ...at(57.2, 85.5), greeting: "Wipe your feet or do not, the mere comes in either way. You have a cough coming. I can hear it from here.", barks: ["A whole life of marsh lights, and these are not the old ones.", "Sweet flag for the chest. Sense you must bring yourself."] },
  { id: 'hewer', name: "Odo Hewer", role: "Quarry Foreman", ...at(74.5, -47.5), greeting: "Bound for Stagwall? Lay a hand on the wall when you get there. Every stone of it came out of my Cut.", barks: ["Good stone rings when you strike it.", "Seventeen towers, and I know which bed each one came from."] },
  { id: 'garrow', name: "Sergeant Brida Garrow", role: "Sergeant of the Road Watch", ...at(136, -1.5), greeting: "State your business and keep it short. I have four spears and a whole road. Stagwall is through the gate behind me.", barks: ["Four spears. I count them every morning, in case one has had young.", "Eyes on the road. Not on me, on the road."] },
];

export const DROVE_THINGS: { ware: string; shape: Shape; work: string; spots: [number, number][] }[] = [
  { ware: 'drove-crate', shape: 'crate', work: "Lifting the crate", spots: spots([[-128,13],[-104,-19],[-92,5],[-124,-15],[-98,13],[-136,-5]]) },
  { ware: 'drove-roll', shape: 'book', work: "Taking the toll roll", spots: spots([[-90,-78],[-109.5,-78.5],[-85,-94],[-104,-99]]) },
  { ware: 'drove-lantern', shape: 'lantern', work: "Lighting the lantern", spots: spots([[-30,-52],[-10,-96],[30,-90],[44,-48]]) },
  { ware: 'charcoal-sack', shape: 'sack', work: "Gathering", spots: spots([[-58,70],[-86,106],[-50,92],[-94,84],[-58,114],[-76,114],[-42,78]]) },
  { ware: 'drove-kiln', shape: 'brazier', work: "Lighting the kiln", spots: spots([[-62.5,94.5],[-70.5,102],[-61.5,103]]) },
  { ware: 'sweet-flag', shape: 'root', work: "Cutting the root", spots: spots([[61,96],[87,109],[80,87],[99,92],[65,117],[46,100],[88,96]]) },
  { ware: 'mason-tool', shape: 'steel', work: "Gathering the tools", spots: spots([[91,-73],[103,-71],[105,-85],[93,-87],[99,-78]]) },
  { ware: 'drove-notice', shape: 'notice', work: "Posting the warning", spots: spots([[48,9.5],[58.5,-11.5],[76,-50.5]]) },
];

export const DROVE_STORY: Quest[] = [
  {
    id: 'drove-crates', title: "A Wheel in the Ditch", giver: 'axletree', turnIn: 'axletree', xp: 200, coins: 12,
    offer: "From Wheelbrook? Then you know whose cheese that is in the grass. Three rough folk stepped out at the fork and asked a toll I have never owed. The mare bolted, the wheel found the ditch, and five crates went rolling. By axle and spoke, what a morning.\n\nI cannot leave the cart, she sulks when she is left. The crates lie along the road and in the grass on both sides of it, between the gate behind you and the fork where the way to the old toll tower turns off. Bring me five and Stagwall still gets its supper.",
    waiting: "The crates of cheese lie along the road and in the grass on both sides of it, between the Sheaflands' gate and the fork where the way to the Old Toll Tower turns off. Lift five and carry them back to Tib Axletree at her cart.",
    check: "Is that cheese I smell, or only hope?",
    thanks: "Five, and not a rind cracked. Do you hear that, old girl? We are a cart again, as soon as somebody finds us a wheel.\n\nThose folk at the fork, though. They had a fire going and a strongbox for the coin, as if they did it every day. I have paid the king's penny at Pennycross since I could reach the reins, and never to them. Somebody there ought to be told. Here, for your trouble. Wheelbrook pays its help.",
    goal: { ware: 'drove-crate', count: 5, label: "Crates of cheese saved" },
  },
  {
    id: 'drove-word', title: "Word for Pennycross", giver: 'axletree', turnIn: 'pikeward', after: 'drove-crates', xp: 120,
    offer: "One more thing, since your legs work and my wheel does not. Walk on east along the road until four ways meet. That is Pennycross, and you cannot miss it, it has the only inn between here and the wall.\n\nThe toll keeper there is Gerent Pikeward, a man who counts his own buttons. He stands before the Toll House by the market cross. Tell him his colleagues are stopping carts at the fork again, and that Tib Axletree would like to know which of them the king is paying.",
    waiting: "Follow the road east to Pennycross, the hamlet at the crossroads. Gerent Pikeward, the toll keeper, stands before the Toll House by the market cross.",
    check: "You came by the fork, then. How many of them today?",
    thanks: "Colleagues. Tib Axletree has a tongue like a cart whip, and today she is right.\n\nPeople call them the Pennymen. This autumn they turned me out of the Old Toll Tower, where I kept the crown's toll for thirty years, and now they take the king's penny for their own purse. Pennycross has work for a strong arm. I have some. Hal Dunmow by the barn has some. Out on the land the collier, the herb wife and the quarry foreman would each tell you the same.",
  },
  {
    id: 'drove-pennymen', title: "The King's Penny", giver: 'pikeward', turnIn: 'pikeward', after: 'drove-word', xp: 320, coins: 30,
    offer: "A penny a cart. It is not much. That is the point of it: a toll everyone can pay keeps a road everyone can use, and the Pennymen ask whatever a carter has in her purse.\n\nI want eight of them gone. They sit at the Old Toll Tower in the north-west, at the end of the way that leaves the road west of here, and at a fire where that way turns off. Note this: they stand in threes. I counted. Strike one and you have struck three, so choose your three before they choose you.",
    waiting: "Defeat eight of the Pennymen who camp round the Old Toll Tower in the north-west, at the end of the way that leaves the road west of Pennycross, and at their fire where that way turns off. They stand in threes and come at you together. Their bowmen count as well.",
    check: "Eight? I will have the number before the story.",
    thanks: "Eight. I shall enter it. For thirty years I wrote down what came along this road, and today for once I write down what has left it.\n\nThe carters will hear of this before nightfall, Joan Tapwell will see to that. But do not think the road is free. The Pennymen were hungry folk before somebody taught them to keep a toll, and that somebody is still sitting behind my tower. Your due, counted twice.",
    goal: { ware: 'pennyman', count: 8, label: "Pennymen defeated" },
  },
  {
    id: 'drove-rolls', title: "Thirty Years of Ink", giver: 'pikeward', turnIn: 'pikeward', after: 'drove-word', xp: 260, coins: 20,
    offer: "When they turned me out, I took my coat and my signet. I could not carry the rolls. Thirty years of them: every cart, every beast, every sack that passed my tower, in my own hand.\n\nThey are lying in the Pennymen's tents round the Old Toll Tower now, and I would wager they are being used to light pipes. Without them I cannot prove what the crown is owed, and a toll keeper who cannot prove a sum is only an old man at a crossroads. Bring me three, and I can reckon the rest.",
    waiting: "The toll rolls lie in the Pennymen's tents round the Old Toll Tower in the north-west, at the end of the way that leaves the road west of Pennycross. Take three and bring them to Gerent Pikeward.",
    check: "Is that my hand on that parchment? Unroll it. Carefully.",
    thanks: "Mine. This one is the wet spring seven years ago, I know it by the mud on the edge. And here, look: the day the palace's own wagons came through and I charged them the penny like anyone else.\n\nSomebody has been adding to them. Under my last entry there are sums in another hand, a neat one. I taught that hand. It is a bitter thing to see it keep good accounts for bad people. Your pay, and it is entered.",
    goal: { ware: 'drove-roll', count: 3, label: "Toll rolls recovered" },
  },
  {
    id: 'drove-farthing', title: "The Last Farthing", giver: 'pikeward', turnIn: 'pikeward', after: 'drove-pennymen', xp: 420, gift: 'tollkeepers-signet',
    offer: "Their head calls himself Old Farthing. I knew him as my clerk. Twelve years he sat at my elbow and copied my sums, and never once got one wrong. I should have asked myself what he was learning.\n\nHe knows that tower better than anyone alive, me included, and he keeps to the back of the camp, behind it, where nobody comes at him unseen. He is strong, and he was never a fool. Do not go alone if you have anyone to go with. End it, and the road is the king's again.",
    waiting: "Old Farthing keeps to the back of the Pennymen's camp, behind the Old Toll Tower in the north-west. He is strong, so take companions if you can.",
    check: "You come down the tower way with your head up. Is it done?",
    thanks: "Then it is done. In a few years he could have had my place, honestly. I will never understand a man who steals what he was about to be given.\n\nThe tower is mine again, and the first thing I shall do there is sweep. Hold out your hand. This is my signet. I carried it out so that one thing of the crown's stayed honest, and the tower can say that for me now. Wear it. On this road it is as good as my word.",
    goal: { ware: 'farthing', count: 1, label: "Old Farthing defeated" },
  },
  {
    id: 'drove-report', title: "A Road Worth a Penny", giver: 'pikeward', turnIn: 'garrow', after: 'drove-farthing', xp: 220, coins: 40, gift: 'traveller-satchel',
    offer: "I have written it all down. The Pennymen driven off, their head answered for, and a road on which a cart may once more pass for a penny. It comes to two pages. I checked the sums.\n\nCarry it east for me, to Sergeant Brida Garrow of the road watch. She stands at the road's east gate, the last gate before Stagwall, and she has been asking for news from this end since the leaves turned. Joan Tapwell tells me you already carry one letter east. A second will not slow you.",
    waiting: "Follow the road east from Pennycross to its east gate, the last gate before Stagwall. Sergeant Brida Garrow of the road watch stands there.",
    check: "From Pikeward? I know that hand. Give it here.",
    thanks: "Two pages, and every line of them numbered. That is Pikeward. Weeks I have stood here with four spears, sending word west that I could not ride out, and getting none back. And now you come walking up the road with the whole thing done.\n\nSpears I cannot give you, I never had them to spare. Take this from the watch's stores instead: a satchel made for long roads. Stagwall lies just beyond my gate. Go through. The Lord Steward is waiting on news from the west, and he will want this from your own mouth, not from my pen.",
  },
  {
    id: 'drove-wolves', title: "Teeth on the Heath", giver: 'dunmow', turnIn: 'dunmow', after: 'drove-word', xp: 300, coins: 18,
    offer: "Mm. You see the pen there. Forty head, and every one of them should be half way to Stagwall by now. They are not. They are eating Joan Tapwell's hedge, and she has noticed.\n\nIt is the heath. North of here, both sides of the way to the Drovers' Stones. A herd feeds there before the last stretch, and wolves have it. Two calves this week. Cattle will not walk where they smell wolf, and I will not make them. Eight wolves fewer and the rest will think it over. Then I can move. No hurry. But soon would be good.",
    waiting: "The wolves roam the heath north of Pennycross, on both sides of the way that leads north to the Drovers' Stones. Slay eight of them.",
    check: "Mm. You smell of wolf. The cattle say so.",
    thanks: "Eight. Mm. I heard the heath go quiet round noon. The old cow lifted her head and put it down again. That is as good as a letter from her.\n\nA wolf is not wicked. A wolf is hungry and has worked out where the calves are. Now it has worked out something else. Here. This is yours. I will move them tomorrow. Or the day after. There are lanterns to think about first.",
    goal: { ware: 'heathwolf', count: 8, label: "Heath Wolves slain" },
  },
  {
    id: 'drove-lanterns', title: "Lights for the Herds", giver: 'dunmow', turnIn: 'dunmow', after: 'drove-wolves', xp: 240, gift: 'harvest-pie',
    offer: "A herd comes off the heath at dusk. It is the best time. Cool, no flies. But a cow sees less than you think, and a drover in a mist sees less than a cow.\n\nSo there are four lanterns out there, on crooks taller than a man. Two west of the way to the stones, two east of it, and one of them far out by the stones themselves. Nobody has dared light them since the wolves came. You have thinned the wolves. Light all four, and my beasts can find the road without me shouting.",
    waiting: "Four drovers' lanterns stand on tall crooks on the heath north of Pennycross: two west and two east of the way to the Drovers' Stones, one of them far out by the stones. Light all four.",
    check: "Mm. I count four lights. I counted slowly.",
    thanks: "Four. You can see them from the pen. The beasts have seen them too. They are all facing north now. That is a herd making up its mind.\n\nWe go at first light. Slowly. Stagwall has waited this long for its beef, it can wait until we get there. Here. Joan Tapwell baked this, and I was saving it for the road. But a pie you save too long is only a worry. Eat it warm.",
    goal: { ware: 'drove-lantern', count: 4, label: "Drovers' lanterns lit" },
  },
  {
    id: 'drove-charcoal', title: "Black Bread", giver: 'ashby', turnIn: 'ashby', after: 'drove-word', xp: 240, coins: 14,
    offer: "Mind your feet. That black under them is a week of my work.\n\nBoars came through the camp in the night and dragged my sacked charcoal all over the Sootwood. Black bread, we colliers call it, because the forges eat it, and the Castle Forge in Stagwall eats mine. It will not eat it wet. Rain is coming, I can smell it through the smoke. Six sacks lie out among the trees round this hut. Bring them in before the rain finds them.",
    waiting: "Six sacks of charcoal lie scattered among the trees of the Sootwood, on every side of the Colliers' Hut. The Sootwood lies south-west of Pennycross: the way to it leaves the road west of the hamlet and runs south.",
    check: "Dry? Give one here, let me feel it.",
    thanks: "Dry, every one. Good. A wet sack is so much mud, and no smith in Stagwall pays for mud.\n\nYou carry like someone who has carried before, and you did not ask me twice what a sack looks like. That is rarer than you would think. The boars that did this are still in my wood, mind, and they left me worse than scattered sacks. Stay a while. There is more to mend here.",
    goal: { ware: 'charcoal-sack', count: 6, label: "Sacks of charcoal gathered" },
  },
  {
    id: 'drove-boars', title: "Tusks Among the Kilns", giver: 'ashby', turnIn: 'ashby', after: 'drove-charcoal', xp: 300, coins: 16,
    offer: "A boar is afraid of fire. Every collier's child knows it, and that is why we sleep beside our kilns and not behind a door. These ones walked through my embers as if through wet leaves.\n\nI do not know what took the fear out of them, and I have no time to wonder. A beast that does not mind fire will be back, and a kiln cannot run away. Six of them, the big ones. They root in the wood east of the kilns and north-west of them, past my hut. Go carefully. They do not mind you either.",
    waiting: "The Sootwood Boars root among the trees round the Colliers' Hut, east of the three kilns and north-west of them. Slay six of them.",
    check: "I heard squealing, and then I heard none. Six?",
    thanks: "Six. Then tonight I sleep by the kilns again, and not with one eye on the trees.\n\nI have burned charcoal in this wood since I could lift a spade, and no boar ever came nearer a fire than its own shadow. A beast that has lost its fear of fire has lost something else first. I do not know what. I burn wood, I do not read signs. If you get as far as Stagwall, tell someone who does.",
    goal: { ware: 'sootboar', count: 6, label: "Sootwood Boars slain" },
  },
  {
    id: 'drove-kilns', title: "Five Days of Smoke", giver: 'ashby', turnIn: 'ashby', after: 'drove-charcoal', xp: 220, coins: 16,
    offer: "Do you know what a kiln is? A heap of wood under turf and earth, lit at the heart and shut up tight. Then it smoulders five days without a breath of air, and I sit beside it and listen. Give it air and you get ash.\n\nThe boars broke all three of mine open with their snouts, and the fires went out. I have patched the turf, and my hands are full keeping it patched. Here, take this burning brand. Relight the three kilns beside the hut, low down, at the foot.",
    waiting: "Three charcoal kilns stand beside the Colliers' Hut in the Sootwood, south-west of Pennycross. Relight each of them.",
    check: "I smell smoke from three sides. That is the smell I wanted.",
    thanks: "All three smoking, and not a flame to be seen. That is how it should look: as if nothing were happening.\n\nFive days from now I open them, and what comes out goes up the road to the Castle Forge. When you stand in Stagwall and hear a hammer ring, some of that is this wood, and from today a little of it is you. Do not let it go to your head. You lit them. I still have to sit with them.",
    goal: { ware: 'drove-kiln', count: 3, label: "Kilns relit" },
  },
  {
    id: 'drove-flag', title: "What the Mere Gives", giver: 'sedge', turnIn: 'sedge', after: 'drove-word', xp: 240, gift: 'apple-cider',
    offer: "You have good knees. I can tell by how you came down that path. Mine have had seventy years of this mud and want no more of it.\n\nEvery winter the drovers come coughing to my door, and I boil them sweet flag, and they curse the taste and come back for more. I need six roots. It grows on the banks of Reedmere, beyond the cottage, where the blades stand like swords in the wet. Cut low and take the root whole. And if you see lights over the water, let them be. Do not follow them, not one step.",
    waiting: "Sweet flag grows on the banks of Reedmere, the mere beyond Sedge Cottage, where the way south-east from Pennycross ends. Cut six roots there, round the big pool and the two small ones.",
    check: "Mud to the knee and nothing broken. Did you take the root whole?",
    thanks: "Six, and cut low, as I said. You listen. Most who come here want a cure and no instructions.\n\nThis will see the drovers through to spring, the ones who admit they are ill. Here, this is yours. Joan Tapwell pays me in cider for the syrup, and I never touch the stuff. And you saw them, did you not? The lights. I can tell by your face. Sit down a moment. I want a word with you about those.",
    goal: { ware: 'sweet-flag', count: 6, label: "Sweet flag roots cut" },
  },
  {
    id: 'drove-lights', title: "False Lanterns", giver: 'sedge', turnIn: 'sedge', after: 'drove-flag', xp: 320, coins: 22,
    offer: "I have watched the lights on this mere since I was a girl. Pale little things, blue as skimmed milk and shy as herons. One step and they were gone. My mother called them the mere's own lanterns and left a crust out for them.\n\nThese are not those. These are green, a sick green, like a bruise going bad, and they do not run from you. They come. A drover's boy followed one in to the waist last week. Six of them hang over the banks south and east of the big pool. Put them out. I will not have false lanterns on my water.",
    waiting: "The Marsh Lights drift over the banks of Reedmere south and east of the big pool, beyond Sedge Cottage. Put out six of them.",
    check: "The water is darker tonight. I like it darker. How many?",
    thanks: "Six gone, and the mere is only a mere again. For tonight.\n\nI will tell you what I think, and you may call it an old woman's fancy. Something has got into this water that was not in it last year. The frogs know it. The flag grows thin where the green ones hang. A drover from Wheelbrook sat at my fire and told me of an elf there, a lamp-keeper, who sat by a grey field and gave the thing a name. The Dimming, she called it. I had no word for it before. I do not like having one now. Take this, and when you reach the city, say that Reedmere has it too.",
    goal: { ware: 'marshlight', count: 6, label: "Marsh Lights put out" },
  },
  {
    id: 'drove-tools', title: "Left in the Dust", giver: 'hewer', turnIn: 'hewer', after: 'drove-word', xp: 260, coins: 18,
    offer: "See that hole behind me? Every stone in Stagwall's wall came out of it. Seventeen towers. My grandfather cut the footings of three of them, and I can show you which.\n\nMy crew will not go in, and I do not blame them. The dust on the floor has taken to standing up, in old sacking, like people with nobody in them. They ran and left everything where it lay: wedges, mauls, chisels. A year's wages in steel. I am too big to be quick. You look quick. Four bundles lie on the quarry floor. Bring them out, and keep clear of whatever stands about in there.",
    waiting: "The crew's tools lie in bundles on the floor of the Old Cut, the quarry at the end of the way that leaves the road east of Pennycross and runs north-east. Gather four bundles.",
    check: "That is good steel I hear clinking. All four?",
    thanks: "Wedges, mauls, the long chisels. And this maul is our youngest hewer's, see the notch she cuts in the haft. She cried over it. I will not tell her I told you.\n\nYou have spared four families a hard winter. And you saw them in there, so you know I am not a fool with a story. Tools are steel. Steel I can carry out. The quarry I cannot carry out, and they are standing in it.",
    goal: { ware: 'mason-tool', count: 4, label: "Quarry tools recovered" },
  },
  {
    id: 'drove-hollows', title: "Dust That Walks", giver: 'hewer', turnIn: 'hewer', after: 'drove-tools', xp: 360, coins: 20,
    offer: "A carter from Wheelbrook told me of straw men that walk in a field gone grey there. I laughed at him. I owe that man a drink.\n\nOurs are made of what a quarry has most of: stone dust, and the old sacks we carry it out in. They stand up off the floor and turn to watch you go by. Grit Hollows, the crew call them, because there is nothing in them but grit. I cannot cut one block while they walk, and the city will want stone before the frost. Six of them, on the quarry floor. Break them, and breathe through your sleeve.",
    waiting: "The Grit Hollows stand on the floor of the Old Cut, the quarry north-east of Pennycross, beyond the Winding House. Slay six of them.",
    check: "You are grey from head to foot. Is that them, on you?",
    thanks: "Six down. I watched from the lip, and I will be honest: I held on to the rock.\n\nHere is what I do not like. I know this stone. I know every vein in it like the lines of my own hand. And where they fell, the dust did not lie still. It crept back towards the face, as if the rock were calling it home. This did not wander into my quarry. It is in the quarry. Give me a moment to reckon what that means.",
    goal: { ware: 'grithollow', count: 6, label: "Grit Hollows slain" },
  },
  {
    id: 'drove-warnings', title: "Keep Out of the Old Cut", giver: 'hewer', turnIn: 'hewer', after: 'drove-hollows', xp: 240, coins: 24,
    offer: "They are back. I counted while you got your breath. As many as before, standing in the same places. You could break them from now till midwinter. The grey sits in the stone itself, and stone I have plenty of.\n\nSo I am doing the one thing a foreman hates. I am shutting my own quarry. Until the city sends someone who understands this, nobody goes in: no child on a dare, no drover after a strayed calf. I have written three warnings. Nail them to the posts along the way here: where it leaves the road, half way along, and by the Winding House.",
    waiting: "Three posts stand along the way to the Old Cut: where it leaves the road east of Pennycross, half way along, and by the Winding House. Post a warning on each of them.",
    check: "Three boards up? Then nobody can say they were not told.",
    thanks: "Thank you. I have opened that quarry every morning for twenty-six years. I never thought I would be the one to shut it.\n\nNow hear what keeps me awake. Stagwall's wall was cut from this stone. Every tower, every gate, the footings under the keep. If the grey is in the rock here, I cannot swear it is not in the rock there, and a wall is no place to find out. You are bound for the city. Say it there, to the Lord Steward himself if he will hear you. Say Odo Hewer shut the Old Cut, and say why. They know me. They know I would not do it lightly.",
    goal: { ware: 'drove-notice', count: 3, label: "Warnings posted" },
  },
];
