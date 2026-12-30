import { ITEMS } from './bag.ts';
import { KINDS } from './combat.ts';
import { QUESTS, type Quest, type QuestLog } from './quests.ts';
import { BESIDE } from './story.ts';
import { RECIPES } from './trades.ts';

/**
 * What the running quests want, to be looked up for whatever the pointer rests on or the player has chosen
 * (Antonia, 2026-12-30: "when you click on them or you hover over them ... you used to see that it's them that have
 * the item and it's them that you need to kill", "hover over it to see 5 of 6 still need to be lit"). It is worked
 * out once whenever the quest log changes, never while the pointer moves; only a line's count is read when it shows.
 */
export interface Wish {
  quest: Quest;
  /** What the quest still wants of this, with its count: "Cutpurses defeated: 3/8". Nothing once that is full. */
  line(): string;
}

export interface Wanted {
  /** By kind of creature: the quests that want it beaten, and those that want something it carries. */
  kinds: Map<string, Wish[]>;
  /** By thing of the bag: the quests that count it when it is got, and those that make something out of it. */
  items: Map<string, Wish[]>;
  /** By ware: the quest that counts the things in the world of that ware. */
  wares: Map<string, Wish>;
  /** By villager: the quests that want a skill worked beside them, for as long as they have not been seen to. */
  folk: Map<string, Wish[]>;
}

export const NOTHING_WANTED: Wanted = { kinds: new Map(), items: new Map(), wares: new Map(), folk: new Map() };

/** The kinds of creature a thing comes off: found on them, skinned off them, or taken as cloth. Not those that only wake for a quest of their own. */
const carriers = (item: string): string[] => Object.keys(KINDS).filter((kind) => !KINDS[kind].wakes && [KINDS[kind].spoils, KINDS[kind].pelt, KINDS[kind].cloth].includes(item));

/** `held` says how many of a thing the bag holds. */
export function wantedBy(log: QuestLog, held: (item: string) => number): Wanted {
  const wanted: Wanted = { kinds: new Map(), items: new Map(), wares: new Map(), folk: new Map() };
  const add = (map: Map<string, Wish[]>, key: string, wish: Wish): void => void map.set(key, [...(map.get(key) ?? []), wish]);
  for (const quest of QUESTS) {
    const goal = quest.goal;
    // Of two running quests about one ware only the first counts at a time, as in the quest log itself.
    if (!goal || log.phase(quest) !== 'active' || wanted.wares.has(goal.ware)) continue;
    const wish: Wish = { quest, line: () => `${goal.label}: ${log.count(quest)}/${goal.count}` };
    wanted.wares.set(goal.ware, wish);
    for (const id of BESIDE[goal.ware]?.whom ?? []) add(wanted.folk, id, { quest, line: () => (log.wants(goal.ware, id) ? wish.line() : '') });
    if (goal.ware.startsWith('got:')) {
      const item = goal.ware.slice(4);
      add(wanted.items, item, wish);
      for (const kind of carriers(item)) add(wanted.kinds, kind, wish);
    } else if (goal.ware.startsWith('made:')) {
      // What the thing is made of: wanted until the bag holds enough for all that is still to make.
      const recipe = RECIPES.filter((one) => one.makes === goal.ware.slice(5)).sort((a, b) => a.skill - b.skill)[0];
      for (const [need, each] of Object.entries(recipe?.needs ?? {})) {
        const part: Wish = {
          quest,
          line: () => {
            const [most, have] = [each * (goal.count - log.count(quest)), held(need)];
            return have >= most ? '' : `${ITEMS[need]?.name ?? need}: ${have}/${most}`;
          },
        };
        add(wanted.items, need, part);
        for (const kind of carriers(need)) add(wanted.kinds, kind, part);
      }
    } else {
      // Creatures to beat: the kind itself and every kind that counts as it.
      for (const kind of Object.keys(KINDS)) if (kind === goal.ware || KINDS[kind].as === goal.ware) add(wanted.kinds, kind, wish);
    }
  }
  return wanted;
}

/** The lines to show for some wishes: each quest's name, and under it what it still wants. Wishes that are full say nothing. */
export function wishLines(wishes: Wish[] | undefined): { quest: string; line: string }[] {
  return (wishes ?? []).flatMap((wish) => {
    const line = wish.line();
    return line ? [{ quest: wish.quest.title, line }] : [];
  });
}
