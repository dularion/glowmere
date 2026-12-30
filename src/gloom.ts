import { SUNKEN, inLand } from './lands.ts';
import type { Quest } from './quests.ts';
import type { Folk, Shape } from './story.ts';

/**
 * Vinegloom (zone id gloom) and the Sunken Watch (zone id sunken): the dim land south of the Tangle, its palisade village Staveholt, and the vaults under its old elven watch: its people, its quest things and its quests.
 *
 * MADE BY A SCRIPT: _automatic_testing/gloom/merge.ts writes this file and src/de-gloom.ts from spec.json (the
 * skeleton, itself written by spec.py) and texts.json (the prose) beside it. Change those and run it again.
 * src/story.ts spreads these lists into its own. All names are proposals.
 */

const at = (dx: number, dz: number): { zone: 'gloom'; x: number; z: number } => ({ zone: 'gloom', x: inLand('gloom', dx, dz)[0], z: dz });
const spots = (list: number[][]): [number, number][] => list.map(([x, z]) => inLand('gloom', x, z));

export const GLOOM_FOLK: Folk[] = [
  { id: 'stakewright', name: "Berin Stakewright", role: "Warden of Staveholt", ...at(-13.5, -71.2), greeting: "Shut the gate behind you. Not hard, the hinges are Dolla's and she listens for it.", barks: ["Every stake counted, every evening. Twenty years.", "The ones outside do not climb. I check anyway."], plain: true },
  { id: 'ladlewell', name: "Marta Ladlewell", role: "Keeper of the Fire", ...at(-36.2, -72.3), greeting: "There is stew, there is a bench, and nobody eats standing at my fire. Sit.", barks: ["Wood in, ash out, pot on.", "A full bowl keeps out more dark than you would think."], plain: true },
  { id: 'ashreed', name: "Sylen Ashreed", role: "Seeker of the Watch", ...at(-44.5, -79.8), greeting: "Forgive me, I was writing. If you have a name for my book, I will gladly hear it.", barks: ["A name written down is a name not lost.", "The hill is quiet from here. That is the worst of it."] },
  { id: 'marling', name: "Old Pip Marling", role: "Old Deckhand", ...at(-37.5, -86), greeting: "Old Pip, they call me, and old I am. Ask your question. I have been asked worse by better.", barks: ["Forty years ashore and I still sway when I stand.", "The Old Man would have hated this place. No sea in it."], plain: true },
  { id: 'rivetbrand', name: "Dolla Rivetbrand", role: "Wallsmith", ...at(-28.6, -65.6), greeting: "You can judge a place by its hinges. These were a disgrace when I came. Look at them now.", barks: ["Iron does not care how dark it is. I like that in iron.", "Bring it here. I mend straps, hinges, spear heads and pride."], wares: ['mail-hauberk','iron-greaves','iron-helm','leather-boots','iron-sword'], plain: true },
  { id: 'bitterroot', name: "Wenna Bitterroot", role: "Bonesetter", ...at(-45.2, -61.6), greeting: "Where does it hurt? Nowhere? Then you are the first good news today.", barks: ["I have patched everyone here twice. Some of them three times.", "Stop poking it. It will heal if you let it."], wares: ['saltrose-restorative','tidewater-draught','wardleaf-draught','linen-bandage'], plain: true },
  { id: 'halfpenny', name: "Corwin Halfpenny", role: "Stallkeeper", ...at(-28.3, -87), greeting: "Welcome, welcome. Forty-one loaves this morning and thirty-nine now, so somebody owes me for two.", barks: ["I decided to be cheerful years ago. It has mostly held.", "Count your sausages at dusk. That is all I say."], wares: ['forest-bread','roast-meat','fish-stew','apple-cider','traveller-satchel','wayfarer-pack'], plain: true },
  { id: 'greyfletch', name: "Rhosyn Greyfletch", role: "Huntress of Staveholt", ...at(-60, -81), greeting: "Stand beside me, not in front. I am watching the tree line.", barks: ["The deer left when the light did.", "Quiet. Something moved."], plain: true },
  { id: 'wrenkin', name: "Little Wren", role: "Counter of Harpies", ...at(-15.5, -77.8), greeting: "I count the harpies every morning from up there and write the number on my slate. It is my job.", barks: ["I have never been outside the wall. I have looked, though.", "Corwin says shadows used to have edges."], plain: true },
];

export const GLOOM_THINGS: { ware: string; shape: Shape; work: string; spots: [number, number][]; stays?: boolean; inOrder?: boolean; needs?: string; told?: string }[] = [
  { ware: 'gloom-stake', shape: 'stake', work: "Setting the stake", spots: spots([[-28.6,-47],[-16.4,-53.3],[-10.9,-63.3],[-9.3,-85.5],[-17.7,-96],[-30.2,-101.7]]), stays: true, told: "The stake stands." },
  { ware: 'gloom-watchfire', shape: 'firebowl', work: "Lighting the watch fire", spots: spots([[-15,-67.9],[-29.6,-95.9],[-68.3,-79.1],[-28.6,-53.1]]), stays: true, told: "The fire catches." },
  { ware: 'gloom-gravestone', shape: 'rune', work: "Reading the stone", spots: spots([[37.5,3.5],[50.5,1],[54.8,11.4],[44.5,23],[33.5,16.5]]) },
  { ware: 'gloom-nest', shape: 'nest', work: "Searching the nest", spots: spots([[-110.4,22.6],[-98,25],[-104,39],[-118,36],[-95,39.5]]) },
  { ware: 'gloom-chest', shape: 'crate', work: "Lifting the chest", spots: spots([[92.5,-68.5],[111,-67],[121.5,-56.5],[95.5,-39.5],[91,-53]]) },
  { ware: 'gloom-leaf', shape: 'notice', work: "Picking up the leaf", spots: spots([[-80.5,71.5],[-65.5,65.5],[-70,83],[-84.5,76],[-60.5,77]]) },
  { ware: 'gloom-roll', shape: 'rune', work: "Reading the roll", spots: [SUNKEN.inRoom('roll-chamber',0,-2.4)] },
  { ware: 'gloom-setting', shape: 'setting', work: "Setting the Heart", spots: spots([[26,92]]), stays: true, needs: 'watch-heart', told: "The Heart is home." },
];

export const GLOOM_STORY: Quest[] = [
  {
    id: 'gloom-road', title: "Forty Hands Short", giver: 'ondra', turnIn: 'stakewright', after: 'isle-watch', level: 25, xp: 700,
    offer: "I have been reading backwards. It is a poor habit, and it has paid.\n\nForty years ago the Gilded Gull, a pirate, put a landing party ashore: forty hands, inland up the old road to rob an elven watch. She sailed forty hands short. Not one was entered anywhere again. That is forty lines I cannot close, and they lie on the road my new page is about. Go through the Landward Gate and the Tangle, south from the old stones by the old road, through the broken arch. Beyond it lies Staveholt, a village behind a wall of logs. Ask its warden, Berin Stakewright, what became of them.",
    waiting: "Go through the Landward Gate and the Tangle, take the old road south from the old stones and pass the broken arch in the southern hills into Vinegloom. Berin Stakewright, the warden of Staveholt, stands just inside the gate of its palisade.",
    check: "You came down the old road. On purpose?",
    thanks: "Nobody has come down that road on purpose in years. From the harbour, then, about forty pirates and whatever else walks here. Some of it I can tell you. Not yet.\n\nIn Staveholt nothing gets talked about before the wall is whole. That is not rudeness, it is the order things go in. There are stakes loose tonight. Set them, and then ask me what you like.",
  },
  {
    id: 'gloom-stakes', title: "Hold the Wall", giver: 'stakewright', turnIn: 'stakewright', level: 25, xp: 1200, coins: 80,
    offer: "Count along if you like. I set the first stake of this wall twenty years ago, and I have walked the row and counted every evening since. Tonight six lean out of it.\n\nThey are on the outside, where I cannot send the children: to either side of the gate, and on towards the north and the south. Walk the wall from outside. Push each one upright and drive the wedge home. A wall is as whole as its worst stake, and what is out there has all night to find it.",
    waiting: "Walk round the outside of Staveholt's palisade, to either side of the gate and on towards the north and the south. Set the six loose stakes upright and wedge them, then come back to Berin Stakewright inside the gate.",
    check: "All six? I will walk the row myself, mind. I always do.",
    thanks: "Whole. Good. Now you may ask in Staveholt, and people will answer. Marta at the fire. Rhosyn the huntress at the western stand. Wenna the bonesetter, Corwin at the stall. The elf Sylen Ashreed, who is here about the old watch, and Old Pip, who is here about the pirates. And my daughter's friend Little Wren, who counts harpies.\n\nYou asked what the wall is for. The ones outside. They stand in rows on the old grave field east of the road, as if somebody had posted them there.",
    goal: { ware: 'gloom-stake', count: 6, label: "Stakes set" },
  },
  {
    id: 'gloom-fires', title: "Four Fires", giver: 'ladlewell', turnIn: 'ladlewell', after: 'gloom-stakes', xp: 1200, rewards: ['stakewright-gloves','staveholt-cloak'],
    offer: "Sit. No? Then stand where the smoke is not, and listen. This fire has not gone out since the gate was first shut. It is my whole trade: wood in, ash out, pot on.\n\nFour fire bowls stand just inside the wall. By the gate, in the north, in the west, in the south. When the grey fails they are lit from mine, every day, and my knees have done that round long enough. Carry the flame for me tonight. All four. Berin trusts his stakes. I trust a lit fire and a full bowl, and I have not been wrong yet.",
    waiting: "Light the four fire bowls that stand just inside Staveholt's palisade: by the gate, in the north, in the west and in the south. Then go back to Marta Ladlewell at the fire in the middle of the village.",
    check: "Four? Then sit down. Nobody eats standing at my fire.",
    thanks: "There. Stew, and you eat it sitting. I can see all four from here, and so can everything else.\n\nIt was not always like this, you know. My mother told me of noons you had to shade your eyes in. Forty years the light has been getting thinner, a little every year, like broth with too many guests. A fire is the only thing I know that pushes back. So I push.",
    goal: { ware: 'gloom-watchfire', count: 4, label: "Watch fires lit" },
  },
  {
    id: 'gloom-wolves', title: "Grey at the Tree Line", giver: 'greyfletch', turnIn: 'greyfletch', after: 'gloom-stakes', xp: 1400, coins: 90, gift: 'ashpelt-wraps',
    offer: "Look north-west. The tree line. Count the grey.\n\nAshpelt wolves. They used to keep to the hills. The deer left when the light did, and the wolves followed the only meat that stayed, which is ours. Now they sit in plain sight of my stand and wait. People call it the Wolf Wood already. Six fewer, and the rest will think again. I would go myself. Somebody has to keep the stand.",
    waiting: "Go out to the Wolf Wood, the wood north-west of Staveholt, and slay six Ashpelt Wolves. Then come back to Rhosyn Greyfletch at the western watch stand.",
    check: "Six. I watched four of them from here.",
    thanks: "Six. The rest have gone back under the trees. For now.\n\nTake these. Ashpelt, from one I shot last winter, and warmer than it looks. A wolf is no enemy. It goes where the meat is. When the deer come back, the wolves will follow them home. I would like to live to see the deer.",
    goal: { ware: 'gloomwolf', count: 6, label: "Ashpelt Wolves slain" },
  },
  {
    id: 'gloom-risen', title: "They Still Stand Watch", giver: 'stakewright', turnIn: 'stakewright', after: 'gloom-stakes', xp: 1500, coins: 100,
    offer: "The ones outside. You will have to see them sometime.\n\nTake the old road south from the gate to the way stone. Follow the east way a short stretch and turn south. That is the Old Rows, the grave field of the elven watch. Those who were buried there have risen from their graves and stand between the stones in what is left of their grey cloaks, facing the road. More stand on the low ground west of the way stone. They do not come to the wall. They also let nobody pass. Lay eight to rest. And do it decently. Those were people who kept this road safe once.",
    waiting: "Take the old road south to the way stone, follow the east way a short stretch and turn south onto the Old Rows. Lay eight Risen Watchmen to rest there and return to Berin Stakewright at the gate of Staveholt.",
    check: "Eight? Did they give ground?",
    thanks: "Eight. They did not follow you past the stones, did they? They never do. They hold a line somebody drew for them long ago.\n\nI take no joy in it. To lie down is what they are owed, and something keeps them from it. If you want to know what, ask the elf. I only know the wall. And east of here there is something that is not one of them at all, and does climb.",
    goal: { ware: 'risen', count: 8, label: "Risen Watchmen laid to rest" },
  },
  {
    id: 'gloom-stones', title: "Names in the Old Rows", giver: 'ashreed', turnIn: 'ashreed', after: 'gloom-stakes', xp: 1300, coins: 80, gift: 'old-rows-band',
    offer: "I keep a book of names. It is nearly all I brought. My grandmother was a warden of the Pale Watch, the elven watch on the hill in the south, and she did not come home.\n\nThe Old Rows are where the watch buried its own for three hundred years: slim pale stones, row on row, east of the way stone. Five of them still carry letters that can be read. I cannot go there. The risen stand among the stones, and I do not know whose faces I would find. Read the five for me. Only the names.",
    waiting: "Go to the Old Rows, the grave field east of the way stone and south of the east way, and read the five grave stones whose letters can still be made out. The risen stand among them. Then return to Sylen Ashreed in Staveholt.",
    check: "You have them? Slowly, please. I write as you speak.",
    thanks: "Five names. They are in the book now.\n\nBut look at the years. Old age. A fever. A fall from the wall. All five died long before the night I am looking for. So the Old Rows hold the watch's ordinary dead, laid down with care by those who came after.\n\nThen those who stood watch forty years ago are not buried there at all. Nobody buried them. Take this band. The watch gave one to whoever tended its rows.",
    goal: { ware: 'gloom-gravestone', count: 5, label: "Grave stones read" },
  },
  {
    id: 'gloom-nests', title: "What the Harpies Took", giver: 'halfpenny', turnIn: 'halfpenny', after: 'gloom-stakes', xp: 1300, coins: 90,
    offer: "Fourteen sausages. One ham. Two shirts, mine. One whole cheese. And my best ladle, which I had before I had the stall. I count everything, you see. It is how I stay cheerful.\n\nHarpies. They come over the wall at dusk from the Tors, the three rocky knolls at the end of the west way, and take whatever is hung up to dry. They line their nests with it. Search five nests and bring back what can be brought. I ask for little. The ladle.",
    waiting: "Follow the west way from the way stone to its end at the Tors, the three rocky knolls the harpies hold, and search five of their nests. Bring what you find back to Corwin Halfpenny at his stall in Staveholt.",
    check: "Is that a ladle handle I see? Do not tell me yet. Let me hope.",
    thanks: "Let me count it back in. Nine sausages, call it eight. One shirt, not mine. The cheese has been sat on. The ham is past saving, and we will say no more about the ham.\n\nBut the ladle. Look at her. Not a dent. I am a cheerful man again, and this time I did not even have to decide it. Your share, counted fair.",
    goal: { ware: 'gloom-nest', count: 5, label: "Nests searched" },
  },
  {
    id: 'gloom-harpies', title: "Count Them Again", giver: 'wrenkin', turnIn: 'wrenkin', after: 'gloom-nests', xp: 1500, coins: 90, gift: 'tor-feather-charm',
    offer: "This is my slate. I count the harpies on the rocks every morning from the watch stand. Twelve last spring. Nineteen at midsummer. Twenty-six today.\n\nI did the sum. By winter there will be more harpies than people in Staveholt, and we cannot get more people. Seven fewer would make it nineteen again, like midsummer. They sit on the Tors in the west, where the west way ends. I would count while you do it, but I am not allowed outside the wall. I have never been.",
    waiting: "Go to the Tors in the west, at the end of the west way, and slay seven Tor Harpies. Then come back to Little Wren inside the gate of Staveholt, so that she can put the number right.",
    check: "Wait. Do not say it. I want to count first.",
    thanks: "Nineteen. I counted twice. Now I rub out the twenty-six. There.\n\nThis is for you. I made it from feathers that fell inside the wall, so they are ours and not stolen. Corwin says that at noon, long ago, you could see your own shadow with edges on it. I think he made that up. But if it ever comes back, will you tell me what it looks like?",
    goal: { ware: 'gloomharpy', count: 7, label: "Tor Harpies slain" },
  },
  {
    id: 'gloom-lights', title: "Lights on the Stillmere", giver: 'bitterroot', turnIn: 'bitterroot', after: 'gloom-stakes', xp: 1400, coins: 90, gift: 'stillmere-sash',
    offer: "I set bones and I brew, and for the brewing I need what grows on the banks of the Stillmere. That is the black mere south-east of the way stone, beyond the Old Rows. I have not been there since autumn.\n\nPale lights drift over its north bank. No lamp under them, no hand. Whoever walks towards one comes back cold to the bone, or does not come back at once. I have had three such on my cot. Put out five of the things. I do not ask you to understand them.",
    waiting: "Go to the north bank of the Stillmere, the black mere south-east of the way stone beyond the Old Rows, and put out five Mere Lights. Then return to Wenna Bitterroot at the Herb Loft in Staveholt.",
    check: "Show me your hands. Cold? No. Good. Then talk.",
    thanks: "Five. Then I can pick again, at least by day, such as day is.\n\nI will tell you what I saw on those three. It is no fever, and no draught of mine touches it. They were not hurt. They were less. As if something had been taken out of them that light is made of. I do not like saying a thing I cannot mend. Here. I wove it by the mere, when I still went.",
    goal: { ware: 'merelight', count: 5, label: "Mere Lights put out" },
  },
  {
    id: 'gloom-orcs', title: "Cindertusks", giver: 'stakewright', turnIn: 'stakewright', after: 'gloom-risen', xp: 1700, coins: 120,
    offer: "Orcs. They call themselves the Cindertusks. They came over the hills in the east last year and camp in the yard of Cinderstead, the burnt farm at the end of the east way. The farm burned long before them. The name is ours.\n\nThey raid the road. Twice they have tried the wall. And they dig, I do not know what for. I do not hate them. A land without light draws whoever lives off ruins. But my wall has only so many stakes. Defeat nine. They stand in threes and come as threes, and their spearthrowers count.",
    waiting: "Follow the east way from the way stone to its end at Cinderstead, the burnt farm where the orcs camp, and defeat nine Cindertusks. They stand in threes and come at you together. Their spearthrowers count as well.",
    check: "Nine? In threes, as I said?",
    thanks: "Nine. That is three of their threes, and they will feel it.\n\nThey will not leave, though. Not while their warchief stands. I have seen him from the gate stand on a clear evening, such as we get: a head taller than the rest, at the back of the camp. A wall can wait out the ones outside. They are patient, and they do not think. He thinks.",
    goal: { ware: 'cindertusk', count: 9, label: "Cindertusks defeated" },
  },
  {
    id: 'gloom-chests', title: "Dug Up and Carried Off", giver: 'marling', turnIn: 'marling', after: 'gloom-stakes', xp: 1400, coins: 100,
    offer: "You want to know who I am. Sit, it is not long. Forty years ago I was cabin boy on the Gilded Gull. Twelve years old, and left to mind the boat while forty hands marched on. Nobody came back. On the third day I ran. There. Now you know the worst of me.\n\nBefore they marched, the hands buried their sea chests at the camp. This spring the Cindertusks dug them up and carried them off to Cinderstead, the burnt farm in the east. Keep the coin. There were papers in those chests. Bring me four.",
    waiting: "Go to Cinderstead, the burnt farm at the end of the east way where the Cindertusks camp, and lift four of the sea chests they carried off. Bring them to Old Pip Marling by the Long Table in Staveholt.",
    check: "That one was the cooper's. I would know that rope handle anywhere.",
    thanks: "Hold the lid, my hands are not what they were. Coin. Biscuit, gone green. A fiddle with no strings, that was the cook's, and he could not play it with them either.\n\nAnd here. The muster of the landing party. Forty names in the purser's hand. I can still put a face to every one. I did not think I would ever be glad of that.",
    goal: { ware: 'gloom-chest', count: 4, label: "Sea chests brought back" },
  },
  {
    id: 'gloom-warchief', title: "The Warchief", giver: 'stakewright', turnIn: 'stakewright', after: 'gloom-orcs', xp: 2400, coins: 200,
    offer: "His name is Dromm. One of theirs shouted it at the wall, the second time they tried us, the way you shout a thing you are proud of.\n\nHe stands at the back of the camp at Cinderstead, the far side from us, with a maul in both hands and a helm of horn. While he stands they will keep coming. I would not send one person at him if I had two. Take company if you can find it. Defeat him, and the Cindertusks are a band of orcs with nowhere to be.",
    waiting: "Go to Cinderstead at the end of the east way and defeat Dromm, the warchief of the Cindertusks, who stands at the back of the camp on the side away from the village. He is strong: go with company.",
    check: "You are walking. So he is not.",
    thanks: "Then it is done. Sit down a moment, you look as I feel.\n\nThis wall held twenty years against the ones outside, who do not climb. It would not have held another winter against something that thinks. I knew that every evening when I counted, and I counted anyway. Tonight I will count the stakes once, and then I will go to bed. I have not done that in a year.",
    goal: { ware: 'cinderchief', count: 1, label: "Dromm defeated" },
  },
  {
    id: 'gloom-log', title: "The Gull's Last Leaves", giver: 'marling', turnIn: 'marling', after: 'gloom-chests', xp: 1400, coins: 90,
    offer: "The quartermaster kept a log of the march. Neat man. Wrote down every biscuit. When the tents rotted, the wind took its leaves all over the camp, and there they lie.\n\nGull's Rest, we called it. South-west of the way stone, at the end of the south-west way. The longboat still sits on her rollers where I left her, and the flag still hangs, what the wind has left of it. Crows have the place now. I have been as far as the last bend and no further. Find me five leaves.",
    waiting: "Take the south-west way from the way stone to its end at Gull's Rest, the pirates' old camp with the longboat on its rollers, and find five leaves of the log. Bring them to Old Pip Marling by the Long Table in Staveholt.",
    check: "His hand. Look at that. Not a blot, after forty years of rain.",
    thanks: "Give them here. I read, you listen. Biscuit, biscuit, a man sick. Here. The last leaf, and he was in a hurry.\n\n\"The Old Man means to have the stone out of the elves' court. The big warm one in the claw of rock. A thing like that would buy a fleet. The elves will not sell and will not stand aside. We go up at dusk.\"\n\nAnd nothing after. That man never left a page half written in his life.",
    goal: { ware: 'gloom-leaf', count: 5, label: "Leaves of the log found" },
  },
  {
    id: 'gloom-wardens', title: "Relieve the Watch", giver: 'ashreed', turnIn: 'ashreed', after: 'gloom-stones', xp: 1900, coins: 130,
    offer: "On the hill in the south, where the old road ends, stands what is left of the Pale Watch. An arch, a ring of broken wall, the stump of a tower. And its wardens. Not risen bodies. Spirits, pale and armed, on the hill and in the vaults under it. They take every living thing for a raider, and they do not tire.\n\nI am going to ask you the hardest thing I have ever asked anyone. Lay eight of them to rest. One of them may be my grandmother. A watch that is never relieved is not honoured. It is abandoned.",
    waiting: "Follow the old road south to the hill of the Pale Watch and lay eight Wardens of the Pale Watch to rest, on the hill and in the vaults under it. The doorway to the vaults lies at the hill's south-east foot, by the way round the east side of the hill. Then return to Sylen Ashreed in Staveholt.",
    check: "You are back. Tell me only what is true.",
    thanks: "Eight. Then eight of them have been relieved at last, by the only relief that was ever going to come.\n\nDid they say anything? A name, a word of the watch? No. I did not think so. I asked all the same.\n\nThank you. I will not ask which of them. There is another way to learn that, and it is cut in stone.",
    goal: { ware: 'palewarden', count: 8, label: "Wardens laid to rest" },
  },
  {
    id: 'gloom-roll', title: "The Roll of the Watch", giver: 'ashreed', turnIn: 'ashreed', after: 'gloom-wardens', xp: 1500, coins: 90,
    offer: "Every elven watch keeps a roll. A stone with the names of all who serve, and a line cut under a name when that one's watch ends. Whoever is relieved, whoever dies, is given a line. It is the last duty of the day.\n\nThe Pale Watch kept its roll in a chamber of the vaults, east of the first hall. Go down by the doorway at the hill's south-east foot and read it for me. All of it. I need to know whose names stand without a line.",
    waiting: "Go down into the Sunken Watch by the doorway at the south-east foot of the Pale Watch's hill and read the Roll of the Watch in the roll chamber, east of the first hall. Then return to Sylen Ashreed in Staveholt.",
    check: "You read it. Say it as the stone says it.",
    thanks: "Thirty-one names without a line. Thirty-one wardens whose watch never ended. The ninth is hers. I knew it would be there. Knowing is not the same as hearing it.\n\nAnd under the last name, one more line of writing. Cut badly, with a knife, in the trade tongue of sailors. \"The court is gone. It took us all. I am sorry.\"\n\nNo elf wrote that.",
    goal: { ware: 'gloom-roll', count: 1, label: "The roll read" },
  },
  {
    id: 'gloom-crew', title: "Forty Hands", giver: 'marling', turnIn: 'marling', after: 'gloom-log', xp: 1900, coins: 130,
    offer: "They are down there too. I have known it a long while and not said it. In the lower vaults under the Pale Watch, beyond the broken court where the two sides met, the Gull's people still stand by their plunder. Head cloths, old coats, cutlasses. Guarding a heap of silver they never carried one step.\n\nI know what I am asking. They are my shipmates. Lay eight to rest. And take the muster with you. Read a name out, if you have the breath. Somebody down there ought to be called by his name once more.",
    waiting: "Go down into the Sunken Watch by the doorway at the south-east foot of the Pale Watch's hill, pass the broken court and lay eight Corsairs of the Gilded Gull to rest in the lower vaults. Then return to Old Pip Marling in Staveholt.",
    check: "Which ones? No. Sit first. Then tell me which ones.",
    thanks: "The bosun's mate. Aye. The two brothers, they never stood apart in life either. The sailmaker. The cook.\n\nThey were not good men. I will not have anybody say they were. And they were the only family I had. Both of those have been true for forty years, and I have not found the trick of making either one less true.\n\nThere is one name you have not said.",
    goal: { ware: 'gullcorsair', count: 8, label: "Corsairs laid to rest" },
  },
  {
    id: 'gloom-captain', title: "The Captain Keeps His Prize", giver: 'marling', turnIn: 'ashreed', after: 'gloom-crew', level: 28, xp: 2800, coins: 220, rewards: ['oakum-coat','gilded-gull-cutlass','oakum-hat'],
    offer: "The Old Man. Barnaby Oakum, captain of the Gilded Gull. He stands in the last vault, under the hole where the court fell in, and he has the stone in his fist yet. You will know him by it: it is the only warm light down there.\n\nHe will not give it up. He never gave up anything, not a coin, not a grudge, not a boy's share. Lay him to rest and take it from his hand. Do not go alone, he was a terror alive. Then carry the stone to the elf. And tell him the boy held the boat.",
    waiting: "Go down into the Sunken Watch and lay Captain Oakum to rest in the last vault, under the hole where the court fell in. He is very strong: go with company. Then bring the stone from his hand to Sylen Ashreed in Staveholt.",
    check: "What is that you are carrying? It is lighting your hands.",
    thanks: "Oh. I have not felt a noon on my face in two winters.\n\nThis is the Heart of the Watch. While it sat in its setting on the hill, longer than there have been ships on this coast, the dead of this land slept and the day was whole.\n\nNow I see the whole night. The fight in the court, the stone torn from its setting, the hill opening under both sides as it came free. My people have a name for what has thinned the light since. The Dimming.",
    goal: { ware: 'oakum', count: 1, label: "Captain Oakum laid to rest" },
  },
  {
    id: 'gloom-heart', title: "The Heart of the Watch", giver: 'ashreed', turnIn: 'stakewright', after: 'gloom-captain', xp: 3000, coins: 250, gift: 'watch-heart-shard', carries: 'watch-heart',
    offer: "Hold out your hands. No, both. The Heart goes back into them. You took it from the captain, so you should be the one to set it home. That is how the watch would have had it.\n\nCarry it up the old road to the top of the hill. Go through the arch that still stands, to the round floor in the middle of the court. The empty setting waits there, a claw of pale stone. Set the Heart into it. Then go and tell Berin. He has guarded these people for twenty years without knowing what from.",
    waiting: "Carry the Heart of the Watch up the old road to the top of the hill of the Pale Watch, through the arch that still stands, and set it into the empty setting on the round floor of the court. Then tell Berin Stakewright at the gate of Staveholt.",
    check: "I saw it from the gate stand. Tell me I saw it.",
    thanks: "A warm light on the hill. There has been none there in my lifetime.\n\nI am no fool. The ones outside will not lie down tomorrow, and the noon will not come back in a year. It took forty years to get this dark. But tonight, for the first time, the grey did not fail any earlier than it did yesterday. I have waited twenty years to say that.\n\nOne more thing, from Sylen, and your harbourmaster will want it for her book. The Heart was cracked before the captain ever laid a hand on it. An old crack, from inside. Whatever dims this land was at work on the stone already, and it did not come from the sea. The old road goes on south beyond the hill.",
    goal: { ware: 'gloom-setting', count: 1, label: "The Heart set back" },
  },
];
