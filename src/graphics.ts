/**
 * What the player has chosen for the picture and for the size of the interface. It is kept on this device and not
 * with a character: it belongs to the screen the game is played on. `quality` says how finely the picture is drawn,
 * whether bright things glow, how many lamps shine and how many people are drawn at once; `view` is how far one sees,
 * as a share in percent of each land's own haze; `ui` is the size of the whole interface in percent.
 *
 * A figure has about 110,000 triangles and takes 27 draw calls, so the number of people drawn at once is what a
 * weak device feels most. A tablet starts low, with the haze drawn in and a smaller interface; a computer starts
 * with everything.
 */
export type Quality = 'low' | 'medium' | 'high';
export interface Graphics {
  quality: Quality;
  view: number;
  ui: number;
}

/** What each quality means: the most dots drawn to one of the page's, the glow, the lamps lit and the people drawn. */
export const QUALITY: Record<Quality, { ratio: number; glow: boolean; lamps: number; crowd: number }> = {
  low: { ratio: 1, glow: false, lamps: 4, crowd: 6 },
  medium: { ratio: 1.5, glow: true, lamps: 7, crowd: 12 },
  high: { ratio: 2, glow: true, lamps: 10, crowd: 60 },
};
/** The view and the interface size go in steps of ten percent between these. */
export const VIEW = { least: 30, most: 100 };
export const UI = { least: 60, most: 130 };
/**
 * What the interface needs of the screen, in rem: across, the bar with its skills, menus and bag (67 wide); down, the
 * character sheet over the bar, or the bag under the small map (49 and a half). On a screen that has less, the
 * interface is made smaller until it fits, down to `UI_FLOOR` percent: a laptop's window is often only 600 to 700
 * pixels high, and at full size the windows then lay over each other and ran off its foot.
 */
const UI_FLOOR = 30;
const FIT = { wide: 70, tall: 50 };

const KEY = 'glimmerholt.graphics';
const touched = window.matchMedia('(pointer: coarse)').matches;
const first: Graphics = touched ? { quality: 'low', view: 60, ui: 80 } : { quality: 'high', view: 100, ui: 100 };
const stepped = (value: unknown, range: { least: number; most: number }, or: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(Math.max(Math.round(value / 10) * 10, range.least), range.most) : or;
/** Whatever was kept or is handed in, made into a choice that exists. */
const clean = (given: Partial<Record<keyof Graphics, unknown>>): Graphics => ({
  quality: given.quality === 'low' || given.quality === 'medium' || given.quality === 'high' ? given.quality : first.quality,
  view: stepped(given.view, VIEW, first.view),
  ui: stepped(given.ui, UI, first.ui),
});
function kept(): Graphics {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return clean(saved && typeof saved === 'object' ? saved : first);
  } catch {
    return { ...first };
  }
}

export const graphics: Graphics = kept();
/** Who wants to know when a choice changes, or the screen's size with it. */
const heard: (() => void)[] = [];
/** The largest size, in percent and in steps of five, at which the interface fits the page as it is now. The page's own measures are taken, which stay the same when the page is zoomed. */
const fits = (): number => {
  const { clientWidth, clientHeight } = document.documentElement;
  return Math.max(Math.floor((Math.min(clientWidth / FIT.wide, clientHeight / FIT.tall) / 16) * 20) * 5, UI_FLOOR);
};
/** The size the interface has now: the one chosen, or the largest that fits where that is less. */
export const uiNow = (): number => Math.min(graphics.ui, fits());
/** The largest size the settings can offer on this screen, in the slider's steps of ten. */
export const uiMost = (): number => Math.min(Math.max(Math.floor(fits() / 10) * 10, UI.least), UI.most);
/** The interface's size is a rule of the style sheet for each step, picked by this mark on the page itself. */
const sizeUi = (): void => void (document.documentElement.dataset.ui = String(uiNow()));
sizeUi();
window.addEventListener('resize', () => {
  sizeUi();
  for (const listener of heard) listener();
});

/** Calls back whenever a choice changes. */
export function onGraphics(listener: () => void): void {
  heard.push(listener);
}
export function setGraphics(change: Partial<Graphics>): void {
  Object.assign(graphics, clean({ ...graphics, ...change }));
  localStorage.setItem(KEY, JSON.stringify(graphics));
  sizeUi();
  for (const listener of heard) listener();
}

/** What the chosen quality means. */
export const level = (): (typeof QUALITY)[Quality] => QUALITY[graphics.quality];
/**
 * A distance cut to the chosen view. Under ground (`open` false) it is never cut below three quarters: a cave is
 * close and dark as it is.
 */
export const sightOf = (metres: number, open = true): number => (metres * Math.max(graphics.view, open ? 0 : 75)) / 100;
