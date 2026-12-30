import { levelOf, xpFor } from '../shared/protocol.ts';
/** The Dawnglade's quests: who gives them, what they ask for, and one player's progress through them. */

import { FOLK, STORY } from './story.ts';

/** A villager's id: the four of the glade, and everyone in story.ts. */
export type NpcId = string;
/** What a quest can ask the player to pick up, use or drive off. */
export const WARES = ['dewbell', 'shard', 'ladle', 'lamp', 'thornling', 'gloomcap', 'glowcap', 'beacon', 'crate', 'egg', 'spider', 'queen'] as const;
export type Ware = string;

export const NPCS: Record<NpcId, { name: string; greeting: string; barks: string[]; wares?: string[]; role?: string; teaches?: string }> = {
  ...Object.fromEntries(FOLK.map((one) => [one.id, one])),
  maren: {
    name: 'Maren Dawnreed',
    greeting: 'I keep the ring and the ring keeps the glade. Stay a while. There is always something the stones want done.',
    barks: ['Light on your path, wanderer.', 'Mind the moss. It remembers.', 'The stones are humming today.'],
  },
  tavik: {
    name: 'Tavik Emberfern',
    greeting: 'Every lamp you see here passed through these hands. They do not light themselves, whatever the children say.',
    barks: ['Careful, that one is still warm.', 'A lamp is only a promise until someone lights it.', 'Dusk already? Then I am late.'],
  },
  odra: {
    name: 'Odra Willowpan',
    greeting: 'You are just in time, the pot is nearly ready. Nearly. There are one or two small things in the way.',
    barks: ['Sit, sit. You look hungry.', 'Soup waits for nobody.', 'If it smells burnt, it was the wind.'],
  },
  pell: {
    name: 'Pell Quillfeather',
    greeting: 'Thorns, spores, anything odd you find out there: I pay in glimmer. And I have a few things you will not find in the grass.',
    barks: ['Fair prices, mostly.', 'Everything here fell off a very honest cart.'],
    wares: ['forest-bread', 'dew-tonic', 'moss-tunic', 'linen-shirt', 'reed-boots', 'birch-wand', 'reed-bow', 'peddler-gloves', 'reed-circlet', 'dusk-mantle', 'weaver-gloves', 'cord-sash', 'moss-leggings', 'glow-lantern', 'belt-pouch'],
  },
};

export interface Quest {
  id: string;
  title: string;
  giver: NpcId;
  turnIn: NpcId;
  /** The quest that has to be finished first. */
  after?: string;
  /** The quest that starts by itself the moment this one's work is done, without going back first. */
  then?: string;
  offer: string;
  /** A rule the player has to know before taking it, shown set apart under the offer and in the journal. */
  warning?: string;
  waiting: string;
  /**
   * Said when the player comes back with everything. Not shown since 2026-12-30, when handing in became one page
   * with the thanks on it; the lines are kept in the quests' data.
   */
  check: string;
  thanks: string;
  /** The level the player has to have reached before it is offered. */
  level?: number;
  /** The calling it is for, as its place in `choices.calling`. Nobody of another calling ever sees it. */
  calling?: number;
  /** It can be taken again on every new day after it was handed in. */
  daily?: boolean;
  /** Nothing to gather: the quest only sends the player to the turn-in. */
  goal?: { ware: Ware; count: number; label: string };
  xp: number;
  /** Glimmer paid out at the end. */
  coins?: number;
  /** Item ids from bag.ts; the player picks one of them. */
  rewards?: string[];
  /**
   * An item from bag.ts that is simply handed over at the end. Where it has to suit its owner, a weapon say, it is
   * five: one for each calling, in the order of `choices.calling` (mage, warrior, priest, rogue, druid).
   */
  gift?: string | [string, string, string, string, string];
  /** A trade from trades.ts that has to be held before this is offered: a teacher's task is for whoever has learned from them. */
  trade?: string;
  /**
   * How far that trade has to be learned before this is offered (its skill, 1 to 100): a task for work that takes
   * practice only shows once the pupil can do it (Antonia, 2026-12-29: "some quests should only show up once
   * trade is at a specific level"). Until then it is as locked as a task of a trade not held.
   */
  skill?: number;
  /** An item from bag.ts that is handed over when the quest is taken, for the work it asks, and given back at the end. */
  carries?: string;
}

export const QUESTS: Quest[] = [
  {
    id: 'new-face',
    title: 'A New Face',
    giver: 'maren',
    turnIn: 'tavik',
    offer:
      "You come as the lamps wake, and that is a good hour to arrive. Most wanderers pass the glade by day and never learn why we love it. Stay until dusk and you will.\n\nBut first you should meet the one who makes our evenings possible. Tavik Emberfern keeps every lamp between the pond and the trees, and he grumbles that he has only two hands for it.\n\nGo and see him at the tall hall, across the stone ring. Tell him Maren sent you. He will pretend not to be pleased.",
    waiting: 'Tavik is at the tall hall, across the stone ring.',
    check: 'A new face, and sent by Maren?',
    thanks:
      "Sent by Maren, are you? Hm. She has a good eye, I will give her that. The last one she sent me could not tell a wick from a willow twig, and he still lights the lamps by the pond today.\n\nSo you are welcome here. The glade needs every hand before dark, and dark comes sooner than anyone likes.\n\nLook around, learn where the lamps stand, and then come back to me. I have work that will not wait for tomorrow.",
    xp: 80,
  },
  {
    id: 'dew',
    title: 'Dew for the Lamps',
    giver: 'tavik',
    turnIn: 'tavik',
    after: 'new-face',
    offer:
      "Do you know what burns in our lamps? Not oil. Oil smokes, and smoke makes the moths cough. Our lamps burn dew.\n\nNot any dew, mind you. It has to come from dewbells, the little flowers that open at the pond when the light goes. Each one holds a single cold drop, and that drop glows for a whole night.\n\nI am down to my last jar. Bring me eight dewbells. You will find them around the pond, some a little way off in the grass. Pick them gently, they startle easily.",
    waiting: 'The dewbells grow around the pond, some a little way off in the grass. Eight will do.',
    check: 'Have you brought the dewbells?',
    thanks:
      "Let me see. One, two, three... eight. And still cold from the water. Perfect. You did not squeeze a single one, I can tell, because squeezed dewbells sulk and give no light at all.\n\nThis will keep the hall lamps going for a good while. You have saved an old lampwright a wet walk and a sore back.\n\nNow, I do not let good work go unpaid. Take one of these. I made them on a slow evening, when the lamps were all lit and my hands had nothing to do.",
    goal: { ware: 'dewbell', count: 8, label: 'Dewbells' },
    xp: 120,
    rewards: ['dewglass-charm', 'lampwright-thimble'],
  },
  {
    id: 'dark-lamps',
    title: 'The Dark Lamps',
    giver: 'tavik',
    turnIn: 'tavik',
    after: 'dew',
    offer:
      "I have been counting lights from the doorway, and I come up five short. Five lamps out in the forest, far beyond the last hall, have gone dark.\n\nThat is where the dark is thickest, of course. The children will not go past the last bright lamp, and I cannot blame them. I would go myself, but if I leave the hall, the wicks here burn down and then we have ten dark lamps instead of five.\n\nTake the dew and wake them, would you? One drop each is enough. You will see them from far away once they burn.",
    waiting: 'Five lamps stand unlit out in the forest, far beyond the halls.',
    check: 'Are all five lamps burning again?',
    thanks:
      "I saw them come on, one after the other, like someone threading beads on a string. First the one by the old root, then the far one I had almost given up on.\n\nDo you hear how quiet it has become? That is the forest stepping back. It does not like to be looked at.\n\nWell done. Truly. Tonight the children can run all the way to the trees, and I can sit down for the first time since morning.",
    goal: { ware: 'lamp', count: 5, label: 'Lamps relit' },
    xp: 150,
  },
  {
    id: 'ladle',
    title: 'The Wandering Ladle',
    giver: 'odra',
    turnIn: 'odra',
    // A newcomer is given one piece of work first, and the village's other tasks only once that is handed in
    // (Antonia, 2026-12-30: "the first quest should be just one quest ... we don't overwhelm the user with 6, 7 quests").
    after: 'dew',
    offer:
      "Oh, you have a helpful face. Good. My soup ladle has walked off again.\n\nI know what you are thinking. Ladles do not walk. This one does, I promise you. I put it down for one moment to wave at Maren, and when I turned around it was gone. I had it at one of the benches, I think. Or I was on my way to a bench.\n\nThe soup cannot be stirred with a spoon, it is far too proud for that. Find my ladle, and there is a bowl in it for you.",
    waiting: 'A bench. I am almost sure it was a bench.',
    check: 'Is that my ladle I see?',
    thanks:
      "There it is! Look at it, lying in your hands as if it had done nothing wrong. Where was it? No, do not tell me. I would only be cross with the bench.\n\nThe soup has been waiting, and it has not been waiting kindly. Three more minutes and it would have boiled over out of spite.\n\nNow sit down and eat. I mean it. Nobody leaves my pot hungry, and you look as if you have been running around the whole glade.",
    goal: { ware: 'ladle', count: 1, label: 'Ladle found' },
    xp: 100,
    gift: 'willowpan-soup',
  },
  {
    id: 'thorns',
    title: 'Thorns in the Herb Beds',
    giver: 'odra',
    turnIn: 'odra',
    after: 'ladle',
    offer:
      "Come and look at this. No, do not look, it is too sad. Something has been at my herb beds. The thyme is chewed, the sorrel is gone, and somebody has sat on the mint.\n\nThornlings. I know their little footprints. They come up from the hollow south-west of the pond when they think I am busy with the pot, and they are right, I am always busy with the pot.\n\nThey are prickly and they bite, so mind yourself. Drive off ten of them before they eat the lot. Without herbs my soup is only warm water with opinions.",
    waiting: 'The thornlings nest in the hollow south-west of the pond. Ten fewer would help.',
    check: 'Are my herbs safe from those thornlings?',
    thanks:
      "Ten of them! I heard the squeaking all the way up here and I will admit I enjoyed it a little.\n\nNot a nibble since. The thyme is already standing up straighter, and I have told the mint that everything is going to be all right. Herbs like to hear that sort of thing.\n\nYou have scratches on your arms. That is what thornlings do. Here, pick something. One keeps the bites off, the other lets you answer them from a distance. You earned it.",
    goal: { ware: 'thornling', count: 10, label: 'Thornlings slain' },
    xp: 180,
    rewards: ['thornhide-wraps', 'bramble-sling'],
  },
  {
    id: 'stones',
    title: 'The Humming Stones',
    giver: 'maren',
    turnIn: 'maren',
    after: 'dark-lamps',
    offer:
      "Stand still for a moment and listen. Do you hear it? The stones hum out of tune tonight. It is like a song where someone has forgotten a few of the words.\n\nI walked the ring this morning and found the reason. Six rune shards have come loose. They fall out now and then, when the ground shifts or a badger gets curious, and then they lie scattered in the grass. Some of them have rolled out among the trees.\n\nThey shine a little, so you will know them when you see them. Bring them home. The ring is not whole without them, and neither is the glade.",
    waiting: 'Six shards, somewhere in the grass. They shine a little.',
    check: 'Do you carry all six shards?',
    thanks:
      "All six. Give them here, carefully. They are warm, do you feel it? They know they are nearly home.\n\nListen. There. The ring sings again. Every stone has found its note, and the lamps burn steadier for it. You may not notice it yet, but you will sleep better tonight, and so will everyone in the glade.\n\nYou came here as a stranger at dusk and you have lit our lamps, saved the soup and mended the ring. That is a full evening. Take a piece of its song with you, wherever you go next.",
    goal: { ware: 'shard', count: 6, label: 'Rune shards' },
    xp: 200,
    rewards: ['ring-shard-pendant', 'humming-band'],
  },
  // The second evening: the tasks lead far out, to the cave, the dell and the edges of the land.
  {
    id: 'gloom',
    title: "Shadows in the Dell",
    giver: 'maren',
    turnIn: 'maren',
    after: 'stones',
    offer:
      "The ring sings, and still something answers it from far away. A sour note, north-east of here, past the last lamp and over two hills.\n\nGloomcaps. They grow where light has been gone too long, and they have taken a whole dell for themselves, right in front of an old cave. They are slow, but they hit hard. Drive off six of them, and take food with you. It is a long way.",
    waiting:
      "The dell lies far to the north-east, in front of the cave. Six gloomcaps fewer would quiet it.",
    check:
      "Has the dell gone quiet?",
    thanks:
      "I heard it stop. One sour note after the other, until only the ring was left.\n\nYou walked further tonight than most of us do in a year. The glade will remember it, and so will I. Here, for the road back and the next one.",
    goal: { ware: 'gloomcap', count: 6, label: "Gloomcaps slain" },
    xp: 240,
    coins: 15,
  },
  {
    id: 'glowcaps',
    title: "Caps for the Pot",
    giver: 'odra',
    turnIn: 'odra',
    after: 'thorns',
    offer:
      "The herbs are safe, so now I can think about the feast. And a dusk feast without glowcaps is only supper.\n\nThey are small pale mushrooms that shine a little, and they only grow in the Gloom Cave, far to the north-east, and around its mouth. Bring me six. Mind the big sour ones standing in front of it. Those do not go in the pot.",
    waiting:
      "Six glowcaps, from the cave in the north-east or right in front of it.",
    check:
      "Do I see something glowing in your bag?",
    thanks:
      "Oh, look at them. Still shining. You carried them all that way without squashing one.\n\nThey go in last, when the pot is off the fire, and then the whole soup glows. The children will not sleep tonight. Take a bowl of the ordinary kind for now.",
    goal: { ware: 'glowcap', count: 6, label: "Glowcaps" },
    xp: 220,
    coins: 10,
    gift: 'willowpan-soup',
  },
  {
    id: 'beacons',
    title: "Beacons at the Edge",
    giver: 'tavik',
    turnIn: 'tavik',
    after: 'dark-lamps',
    offer:
      "The forest lamps burn again, and that is more than I hoped for. So I will ask for something I never dared to ask anyone.\n\nFour beacons stand at the far edges of our land. My grandmother lit them last. They show travellers that someone lives here. Take dew and light all four: one where the south way ends, one far in the west, one far in the north, one far in the east.",
    waiting:
      "Four beacons, at the far edges: south, west, north and east.",
    check:
      "Are all four beacons burning?",
    thanks:
      "I climbed onto the roof to see it. Four lights, as far out as the eye goes. I have not seen that since I was small enough to sit on a lamp post.\n\nNow anyone who is lost out there knows which way home is. That is worth more than I can pay, but take this anyway.",
    goal: { ware: 'beacon', count: 4, label: "Beacons lit" },
    xp: 260,
    coins: 20,
  },
  {
    id: 'crates',
    title: "The Honest Cart",
    giver: 'pell',
    turnIn: 'pell',
    after: 'dew',
    offer:
      "You look like someone who walks a lot. Good. I have a small problem, and it is spread over half the south.\n\nMy cart lost a wheel on the way here, far down past the end of the south way, and five crates rolled off into the grass. I would fetch them myself, but then who watches the shop? Bring them back and I pay in honest glimmer.",
    waiting:
      "Five crates, in the grass far to the south, beyond the end of the way.",
    check:
      "Are those my crates?",
    thanks:
      "All five, and not one of them opened. You are either very honest or not very curious, and I like both in a customer.\n\nHere is your pay. If you ever find a wheel out there, I would take that too.",
    goal: { ware: 'crate', count: 5, label: "Crates found" },
    xp: 200,
    coins: 25,
  },
  {
    id: 'feast',
    title: "The Dusk Feast",
    giver: 'odra',
    turnIn: 'maren',
    after: 'glowcaps',
    offer:
      "The pot is ready. Truly ready this time, glowcaps and all. There is only one thing missing, and it is not in any cave.\n\nMaren never comes to eat unless someone asks her. She says the ring needs her. Go and tell her the feast is waiting, and that I will not serve a single bowl before she sits down.",
    waiting:
      "Maren stands at the stone ring, as always.",
    check:
      "Odra sent you, did she not?",
    thanks:
      "A feast. And she will not start without me. That sounds like Odra.\n\nThen the ring can hum by itself for one evening. It has you to thank for that: the lamps burn, the stones are whole, and the dell is quiet. Come, wanderer. Tonight you eat with us, and tomorrow the road will still be there.",
    xp: 300,
    coins: 30,
  },
  // The cave: eggs first, then the nest, then its queen.
  {
    id: 'eggs',
    title: "Eggs in the Dark",
    giver: 'pell',
    turnIn: 'pell',
    after: 'crates',
    offer:
      "You found my crates, so you find things. Good. I have a buyer in the next town who pays silly money for cave spider eggs. Do not ask me why.\n\nThe Gloom Cave, far in the north-east, is full of them. The spiders in there have yellow names: they leave you alone as long as you leave them alone. So do not swing at anything, tiptoe in, and bring me six eggs.",
    waiting:
      "Six eggs, from deep inside the Gloom Cave. Leave the spiders be.",
    check:
      "Careful with that bag. Are they whole?",
    thanks:
      "Six, and not one cracked. My buyer will be delighted and I will be a little richer, which is the natural order of things.\n\nHere is your share. And if I were you, I would tell Maren what you saw in there. That nest is bigger than it should be.",
    goal: { ware: 'egg', count: 6, label: "Spider eggs" },
    xp: 240,
    coins: 35,
  },
  {
    id: 'spiders',
    title: "The Nest",
    giver: 'maren',
    turnIn: 'maren',
    after: 'eggs',
    then: 'queen',
    offer:
      "Pell told me about the eggs. So many? Then the nest in the Gloom Cave has grown far past what the cave can feed, and soon they will come out to hunt in the glade.\n\nGo back in and thin it. Ten spiders. They are peaceful until you strike the first one, so choose your moment, and do not go alone if you can help it.",
    waiting:
      "Ten spiders, in the Gloom Cave.",
    check:
      "Is the nest thinner?",
    thanks:
      "Ten. I could feel each one through the stones, like a string being cut.\n\nThe cave will be quiet for a long while now. This was woven from what the spiders left behind. It is lighter than it looks and stronger than it feels.",
    goal: { ware: 'spider', count: 10, label: "Cave spiders slain" },
    xp: 320,
    coins: 30,
    gift: 'silkweave-tunic',
  },
  {
    id: 'queen',
    title: "The Spider Queen",
    giver: 'maren',
    turnIn: 'maren',
    after: 'spiders',
    offer:
      "There is one more thing in that cave. With her nest thinned, the queen will come out of the back of it. She is the reason there were so many.\n\nShe is far bigger than the others and she does not wait to be struck. End it while you are there.",
    waiting:
      "The queen is at the back of the Gloom Cave.",
    check:
      "The stones have gone still. Is she gone?",
    thanks:
      "She is gone. The whole ring felt it.\n\nYou have done everything this glade could ask of you, and more than we could have done ourselves. Take this. It was cut from the oldest tree here and it has waited a long time for hands like yours.\n\nThere is a town beyond the south way where they will need you next. When you are ready, the road is open.",
    goal: { ware: 'queen', count: 1, label: "Spider Queen defeated" },
    xp: 500,
    coins: 60,
    // A staff is no gift for someone who fights with steel: the warrior gets a blade, the rogue a dagger.
    gift: ['webwood-staff', 'webwood-blade', 'webwood-staff', 'webwood-dagger', 'webwood-staff'],
  },
  ...STORY,
];

/** What a quest hands over at the end to someone of a calling, if anything. */
export const giftOf = (quest: Quest, calling: number): string | undefined => (typeof quest.gift === 'string' ? quest.gift : quest.gift?.[calling]);

export type Phase = 'locked' | 'open' | 'active' | 'ready' | 'done';
interface Saved {
  xp: number;
  /** `day` is the day a daily quest was last handed in on. `listed` says whether a running quest stands in the list on the screen. */
  quests: Record<string, { phase: 'active' | 'ready' | 'done'; got: string[]; day?: number; listed?: boolean }>;
}
/** How many quests the list on the screen takes by itself. Every running quest stands in the quest book. */
export const LISTED_MOST = 6;

/** Today, as a number that grows by one at each local midnight. */
const today = (): number => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);

export { levelOf };

export class QuestLog {
  private saved: Saved = { xp: 0, quests: {} };
  /** The player's calling, as its place in `choices.calling`: quests of another calling stay locked. Set once the character is known. */
  calling = -1;
  /**
   * Whether a trade is held, and with `skill` whether it is learned that far, for the tasks that belong to one
   * (`trade`, `skill`). Set once the character's trades are known.
   */
  knows: (trade: string, skill?: number) => boolean = () => true;

  constructor(
    private readonly key: string,
    private readonly onChange: () => void,
    /** Told each time something counts for a quest, with a line such as "Dewbells: 2/5", and whether that was the last thing it needed. */
    private readonly onCount: (line: string, ready: boolean) => void = () => {},
    /** Told each step the player did themselves, so it can be passed on to the others playing along. */
    private readonly onStep: (ware: Ware, id: string) => void = () => {},
    /** Told each quest the player took themselves. */
    private readonly onTake: (quest: string) => void = () => {},
  ) {
    try {
      const raw = localStorage.getItem(key);
      const parsed: unknown = raw ? JSON.parse(raw) : null;
      if (parsed && typeof parsed === 'object' && 'quests' in parsed && 'xp' in parsed) this.saved = parsed as Saved;
    } catch {
      // unreadable progress: start fresh
    }
  }

  private changed(): void {
    localStorage.setItem(this.key, JSON.stringify(this.saved));
    this.onChange();
  }

  phase(quest: Quest): Phase {
    const entry = this.saved.quests[quest.id];
    // A daily quest that was handed in on an earlier day is there to be taken again.
    const own = entry?.phase === 'done' && quest.daily && entry.day !== today() ? undefined : entry?.phase;
    if (own) return own;
    if (quest.calling !== undefined && quest.calling !== this.calling) return 'locked';
    if (quest.trade && !this.knows(quest.trade, quest.skill)) return 'locked';
    if (quest.level && this.level < quest.level) return 'locked';
    return quest.after && this.saved.quests[quest.after]?.phase !== 'done' ? 'locked' : 'open';
  }

  /** How many of the quest's things the player has so far. */
  count(quest: Quest): number {
    return this.saved.quests[quest.id]?.got.length ?? 0;
  }

  isDone(id: string): boolean {
    return this.saved.quests[id]?.phase === 'done';
  }

  /** How many quests are handed in. A daily one counts once, however often it was done. */
  get finished(): number {
    return Object.values(this.saved.quests).filter((entry) => entry?.phase === 'done').length;
  }

  get xp(): number {
    return this.saved.xp;
  }

  get level(): number {
    return levelOf(this.saved.xp).level;
  }

  /** How far into the current level, from 0 to 1. */
  get levelProgress(): number {
    return levelOf(this.saved.xp).share;
  }

  gain(xp: number): void {
    this.saved.xp += xp;
    this.changed();
  }

  /** Every quest this figure has something to say about, most pressing first. */
  at(npc: NpcId): { quest: Quest; mode: 'turnIn' | 'offer' | 'waiting' }[] {
    const list: { quest: Quest; mode: 'turnIn' | 'offer' | 'waiting' }[] = [];
    for (const quest of QUESTS) if (quest.turnIn === npc && this.phase(quest) === 'ready') list.push({ quest, mode: 'turnIn' });
    for (const quest of QUESTS) if (quest.giver === npc && this.phase(quest) === 'open') list.push({ quest, mode: 'offer' });
    for (const quest of QUESTS) {
      const running = this.phase(quest) === 'active' || (this.phase(quest) === 'ready' && quest.turnIn !== npc);
      if (quest.giver === npc && running) list.push({ quest, mode: 'waiting' });
    }
    return list;
  }

  /** The sign over a villager: a quest to hand in, a new quest, or one of theirs that is still running. */
  marker(npc: NpcId): 'turnIn' | 'offer' | 'waiting' | null {
    return this.at(npc)[0]?.mode ?? null;
  }

  /** `own` is false when another player took the quest and it is passed on. */
  accept(quest: Quest, own = true): void {
    // The list on the screen takes a new quest while it has room; the quest book holds every one.
    const listed = this.tracker().filter((entry) => entry.listed).length < LISTED_MOST;
    this.saved.quests[quest.id] = { phase: quest.goal ? 'active' : 'ready', got: [], listed };
    if (own) this.onTake(quest.id);
    this.changed();
  }

  /** A running quest is given up: it is as if it had never been taken, what was done for it is lost, and its giver offers it again. */
  abandon(quest: Quest): void {
    const phase = this.saved.quests[quest.id]?.phase;
    if (phase !== 'active' && phase !== 'ready') return;
    delete this.saved.quests[quest.id];
    this.changed();
  }

  /**
   * The running tasks of trades that are not held go back to their teachers: nobody without the trade can work
   * them. Returns the ones that went.
   */
  shed(): Quest[] {
    const gone = QUESTS.filter((q) => q.trade && !this.knows(q.trade) && this.saved.quests[q.id]?.phase === 'active');
    for (const quest of gone) delete this.saved.quests[quest.id];
    if (gone.length) this.changed();
    return gone;
  }

  /** Puts a running quest into the list on the screen or takes it out. */
  list(quest: Quest, on: boolean): void {
    const entry = this.saved.quests[quest.id];
    if (!entry || entry.phase === 'done') return;
    entry.listed = on;
    this.changed();
  }

  /** The quests that are running right now: taken and not yet handed in. */
  taken(): string[] {
    return QUESTS.filter((q) => ['active', 'ready'].includes(this.saved.quests[q.id]?.phase ?? '')).map((q) => q.id);
  }

  /** Every step done so far in the running quests (or in one of them), to bring another player up to date. */
  steps(only?: string): { ware: Ware; id: string }[] {
    return QUESTS.filter((q) => q.goal && (!only || q.id === only) && this.saved.quests[q.id]?.phase !== 'done').flatMap((q) =>
      (this.saved.quests[q.id]?.got ?? []).map((id) => ({ ware: (q.goal as { ware: Ware }).ware, id })),
    );
  }

  /** For the workshop: the experience is set so that exactly this level is reached. */
  setLevel(level: number): void {
    this.saved.xp = Array.from({ length: level - 1 }, (_, i) => xpFor(i + 1)).reduce((sum, xp) => sum + xp, 0);
    this.changed();
  }

  /** For the workshop: every quest that leads up to this one counts as done, and this one runs or stands ready to hand in. */
  jumpTo(quest: Quest, ready: boolean): void {
    for (let before = quest.after; before; before = QUESTS.find((q) => q.id === before)?.after) this.saved.quests[before] = { phase: 'done', got: [] };
    this.saved.quests[quest.id] = { phase: ready || !quest.goal ? 'ready' : 'active', got: [] };
    this.changed();
  }

  complete(quest: Quest): void {
    this.saved.quests[quest.id].phase = 'done';
    if (quest.daily) this.saved.quests[quest.id].day = today();
    this.saved.xp += quest.xp;
    this.changed();
  }

  private seeking(ware: Ware): Quest | undefined {
    return QUESTS.find((q) => q.goal?.ware === ware && this.phase(q) === 'active');
  }

  /** Whether a quest is waiting for exactly this thing. */
  /** How many of a ware the running quest about it has counted so far. */
  counted(ware: Ware): number {
    const quest = this.seeking(ware);
    return quest ? this.saved.quests[quest.id].got.length : 0;
  }

  wants(ware: Ware, id: string): boolean {
    const quest = this.seeking(ware);
    return !!quest && !this.saved.quests[quest.id].got.includes(id);
  }

  /** Whether a quest about this kind of thing is running right now: taken and not yet handed in. */
  running(ware: Ware): boolean {
    return QUESTS.some((q) => q.goal?.ware === ware && ['active', 'ready'].includes(this.saved.quests[q.id]?.phase ?? ''));
  }

  /** Whether this thing was already picked up or used, in a running or finished quest. */
  has(ware: Ware, id: string): boolean {
    return QUESTS.some((q) => q.goal?.ware === ware && this.saved.quests[q.id]?.got.includes(id));
  }

  /** Counts a thing for its quest. False when no quest wanted it. `own` is false for a step another player did. */
  note(ware: Ware, id: string, own = true): boolean {
    if (!this.wants(ware, id)) return false;
    if (own) this.onStep(ware, id);
    const quest = this.seeking(ware) as Quest;
    const entry = this.saved.quests[quest.id];
    entry.got.push(id);
    if (quest.goal && entry.got.length >= quest.goal.count) {
      entry.phase = 'ready';
      const next = QUESTS.find((q) => q.id === quest.then);
      if (next && !this.saved.quests[next.id]) this.accept(next);
    }
    if (quest.goal) this.onCount(`${quest.goal.label}: ${entry.got.length}/${quest.goal.count}`, entry.phase === 'ready');
    this.changed();
    return true;
  }

  /** The running quests, as lines for the quest list. */
  tracker(): { id: string; title: string; line: string; ready: boolean; listed: boolean }[] {
    // A quest that came into the log through a party mate, before quest taking became each player's own, may run
    // here although the one before it in its chain was never handed in. The player could not have taken it yet,
    // so it is not listed until they have; what was done for it meanwhile is kept.
    const mine = (q: Quest): boolean => !q.after || this.saved.quests[q.after]?.phase === 'done';
    return QUESTS.filter((q) => ['active', 'ready'].includes(this.phase(q)) && mine(q)).map((q, i) => {
      const ready = this.phase(q) === 'ready';
      const line = ready ? `Return to ${NPCS[q.turnIn].name}` : q.goal ? `${this.count(q)}/${q.goal.count} ${q.goal.label}` : '';
      // In the list on the screen as it was set; of the quests from before there was a choice, the first few.
      return { id: q.id, title: q.title, line, ready, listed: this.saved.quests[q.id]?.listed ?? i < LISTED_MOST };
    });
  }
}
