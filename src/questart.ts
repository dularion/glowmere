import { ITEMS, icon, itemLine } from './bag.ts';
import { describe, describeItem } from './tip.ts';
import { BESIDE, THINGS } from './story.ts';
import type { Quest } from './quests.ts';

/**
 * The small pictures beside what a quest asks for (Antonia, 2026-12-29: "wir brauchen mehr icons in den quests"):
 * a thing to gather or to make shows as it does in the bag, a skill to be worked shows as it does on the bar, and
 * a thing in the world (a candle to light, a crate to lift) shows as a picture of itself. Worked out from the
 * quest's own goal, so a new quest has its pictures by itself.
 */
export interface GoalArtHost {
  /** A skill's name, and whether the player's calling has it. */
  skill(id: string): { name: string; own: boolean } | undefined;
  /**
   * A picture of what a quest's ware is in the world: the thing that lies there, or the creature to be driven off.
   * Nothing for what has no shape of its own. With `soon` it need not be there at once: a picture that is costly
   * to take comes a moment later, and whoever asked is told to draw again then.
   */
  picture(ware: string, soon: boolean): string | null;
}

export type GoalArt = { item: string } | { skill: string } | { thing: string };

/** What stands beside a quest's goal, in the order it is shown: the skill first, then what it is worked on or who is hunted. */
export function goalArt(quest: Quest, host: GoalArtHost): GoalArt[] {
  const ware = quest.goal?.ware;
  if (!ware) return [];
  // `got:` and `made:` name a thing of the bag.
  if (ware.includes(':')) {
    const item = ware.slice(ware.indexOf(':') + 1);
    return ITEMS[item] ? [{ item }] : [];
  }
  // A skill worked beside people: of several that count, the one the player's calling has.
  const beside = BESIDE[ware];
  if (beside) return [{ skill: beside.skills.find((id) => host.skill(id)?.own) ?? beside.skills[0] }];
  const rite = THINGS.find((one) => one.ware === ware)?.rite;
  return [...(rite ? [{ skill: rite }] : []), { thing: ware }];
}

/** A picture of a thing of the bag, as it stands in a quest's lines; pointed at, it says what the thing is. */
export function itemArt(item: string, className: string, tips = true): HTMLImageElement {
  const img = icon(item, className);
  if (tips) describeItem(img, item, () => [itemLine(item)].filter(Boolean));
  return img;
}

/**
 * The goal's pictures as elements of class `className`. With `tips` a picture says what it is when pointed at;
 * inside something that has a card of its own (a row of the quest list) that is left out. With `soon` a costly
 * picture may be missing the first time (see `GoalArtHost.picture`).
 */
export function goalPictures(quest: Quest, host: GoalArtHost, className: string, tips = true, soon = false): HTMLImageElement[] {
  return goalArt(quest, host).flatMap((art) => {
    if ('item' in art) return [itemArt(art.item, className, tips)];
    if ('skill' in art) {
      const img = icon(art.skill, className);
      const name = host.skill(art.skill)?.name;
      if (tips && name) describe(img, name, () => []);
      return [img];
    }
    const picture = host.picture(art.thing, soon);
    if (!picture) return [];
    const img = document.createElement('img');
    img.className = `${className} goal-art-thing`;
    img.src = picture;
    img.alt = '';
    return [img];
  });
}
