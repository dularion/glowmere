/**
 * The herbs of the world (Antonia, 2026-12-29: "plants stay in the same location always and they have a look that
 * is very unique to them", "in the lower levels, only 2 or so different herbs exist ... every 10 levels, 2 new
 * ones ... not depending on the user, but depending on the area").
 *
 * Fifteen kinds: two for every ten levels of the lands they grow in, and one above all others. A land has the
 * herbs of its own ten levels; one whose creatures reach into the next ten (Pirate Cove, 19 to 24) has those too.
 * Each herb has one picture, which stands in the world as an upright cut-out that always faces whoever looks
 * (`public/herbs/<id>.webp`) and is the bag's icon (`public/icons/<id>.png`). Both are cut from the same painted
 * sheet by `_automatic_testing/herbs/cut.py`, so a herb in the grass looks like the herb in the bag.
 *
 * Only the first six grow in the lands built so far (their places are in `NODES`, src/trades.ts, and never move).
 * The others wait for lands of their levels. All names but Silverleaf and Duskbloom are proposals.
 */
export interface Herb {
  id: string;
  name: string;
  /** The lowest level of the lands it grows in. */
  from: number;
  /** The herbalism it asks for. */
  skill: number;
  /** What a merchant gives for one. */
  worth: number;
}

export const HERBS: Herb[] = [
  { id: 'silverleaf', name: 'Silverleaf', from: 1, skill: 1, worth: 2 },
  { id: 'lampwort', name: 'Lampwort', from: 1, skill: 1, worth: 2 },
  { id: 'duskbloom', name: 'Duskbloom', from: 11, skill: 25, worth: 4 },
  { id: 'emberthistle', name: 'Emberthistle', from: 11, skill: 25, worth: 4 },
  { id: 'tidefern', name: 'Tidefern', from: 21, skill: 40, worth: 7 },
  { id: 'saltrose', name: 'Saltrose', from: 21, skill: 40, worth: 7 },
  { id: 'barrowcap', name: 'Barrowcap', from: 31, skill: 55, worth: 10 },
  { id: 'hoarbell', name: 'Hoarbell', from: 31, skill: 55, worth: 10 },
  { id: 'sunspur', name: 'Sunspur', from: 41, skill: 65, worth: 14 },
  { id: 'adderleaf', name: 'Adderleaf', from: 41, skill: 65, worth: 14 },
  { id: 'starpetal', name: 'Starpetal', from: 51, skill: 75, worth: 19 },
  { id: 'gloomroot', name: 'Gloomroot', from: 51, skill: 75, worth: 19 },
  { id: 'stormcress', name: 'Stormcress', from: 61, skill: 85, worth: 25 },
  { id: 'ashlily', name: 'Ashlily', from: 61, skill: 85, worth: 25 },
  { id: 'glimmerheart', name: 'Glimmerheart', from: 71, skill: 95, worth: 40 },
];

/** The herbalism a herb asks for. */
export const herbSkill = (id: string): number => HERBS.find((herb) => herb.id === id)?.skill ?? 1;
