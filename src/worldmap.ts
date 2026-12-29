import type { ZoneId } from '../shared/protocol.ts';
import { hideTip, showTipAt, type TipLine } from './tip.ts';
import { CELL, GRID, MASSES, PEOPLES, SEA, SKULL, WORLD, areaAt, areaNear, areaOf, continentOf, oddsOf, sheetMark, world, type Area, type Ground, type Mass, type Odds } from './worldplan.ts';

/**
 * The world as every map of the game shows it (src/worldplan.ts holds what lies where). This file paints it at any
 * nearness: the world's sheet with its two continents, a sheet for each continent with all its areas, and the
 * ground under and around a region's sheet or a single land's map, so that an island is an island at every step
 * and a land on a continent has the continent round it. It is painted with the paper, the pen and the lettering of
 * src/maps.ts, which that file hands over as `Inks`: old paper, a hatched sea, a pale band of shallows, the ground
 * tinted where the player has been and left the colour of paper where not.
 *
 * Every sheet has two layers (Antonia, 2026-12-29: "a concept map that is generated, and the generated concept
 * map is the fallback for when there's no pretty image"). Below lies its ground: the concept, drawn here from the
 * plan, or in its place a painting made from that concept by an image model (`PAINTED_SHEETS`). Over either the
 * game writes what it knows and no picture can: the borders, the names in the player's language, the levels, the
 * cities, the ships' ways and where the player is. A painting therefore carries no lettering at all.
 */

/**
 * The sheets that have been painted, each with the mark of the plan it was painted from (`sheetMark` in
 * src/worldplan.ts). The picture is `public/maps/world/<id>.webp`, square, the whole sheet. A sheet that is not
 * listed, or whose plan has changed since, shows its concept. The ids: `world`, a continent's id, and
 * `region-<name>` for an area with lands of the game in it. How one is made: `glowmereMapDrafts()` in the
 * development copy gives every sheet's concept without lettering and its mark; the painting made from it is first
 * laid exactly onto the concept (`python3 -I _automatic_testing/world/fit.py <concept> <painting> <fitted>`: an image
 * model draws a part of a sheet a little short or long now and then), then goes in with
 * `python3 -I _automatic_testing/world/paint.py <fitted> <id>`, and its mark here.
 */
export const PAINTED_SHEETS: Record<string, string> = {
  world: '1w5opha',
  tideworld: '2zpfic',
  emberreach: '1ta0bnf',
  'region-the-lantern-isle': '1aq6dz8',
  'region-the-hook-coast': '12i0kql',
};
/** The name a sheet's painting is kept under. */
export const sheetId = (of: Mass | Area | null): string => (!of ? 'world' : 'coast' in of ? of.id : `region-${of.name.toLowerCase().replace(/[^a-z]+/g, '-')}`);

export interface Inks {
  seeded(seed: number): () => number;
  sign(pen: CanvasRenderingContext2D, kind: 'trees' | 'willows' | 'palms' | 'house' | 'tower', x: number, z: number, s: number): void;
  lettered(pen: CanvasRenderingContext2D, name: string, x: number, y: number, tall: number, room: number, faint?: boolean): void;
  /** How much of a land the player has seen, from 0 to 1. */
  walked(zone: ZoneId): number;
  tr(text: string): string;
}

/** How the world's sheet lies on a picture: pixels to one unit of the sheet, and where its corner comes to lie. */
export interface View {
  k: number;
  ox: number;
  oy: number;
}

export interface AtlasHost {
  big: HTMLCanvasElement;
  inks: Inks;
  /** The player's level: what every place's levels are held against. */
  level(): number;
  /** Where the player is on the world's sheet; at sea, nowhere. */
  where(): [number, number] | null;
  /** The land whose map, or whose region's sheet, is looked at below the continents' sheets. */
  beheld(): ZoneId;
  /** Whether a region's sheet is shown: an area with the game's lands in it. */
  region(): boolean;
  /** Shows the sheet of the region a land lies in. */
  showRegion(zone: ZoneId): void;
  /** The ways by ship that are sailed in the game, from pier to pier on the world's sheet. */
  routes(): { from: [number, number]; to: [number, number] }[];
  redraw(): void;
}

export interface Atlas {
  /** Whether the world's sheet or a continent's is shown in place of the map. */
  shown(): boolean;
  /** Puts the sheets away, for whoever opens a land's own map from elsewhere (the map's search). */
  leave(): void;
  /** The painting of a sheet: only if there is one, it was painted from the plan as `mark` says it is now, and it has arrived. */
  painting(id: string, mark: string): HTMLImageElement | null;
  /** The mark of what a view shows of the world, with whatever `more` the sheet shows besides. */
  markOf(size: number, view: View, more?: string): string;
  /** What is laid over a painting of a region's sheet: the borders, and the neighbouring areas' names and levels. */
  lettering(pen: CanvasRenderingContext2D, size: number, view: View, focus: Area | null): void;
  /** The concept of the world's sheet and of each continent's, without anything written on it: what an image model paints from. */
  drafts(size: number): { id: string; mark: string; canvas: HTMLCanvasElement }[];
  draw(pen: CanvasRenderingContext2D, size: number): void;
  /** The way to the sheet that is shown, for the head of the map: every step before the last leads back to it. */
  steps(): { name: string; go?: () => void }[];
  /** The steps that lie above a land of the game, for the head of its map: the world, and the continent the land lies on. */
  above(zone: ZoneId): { name: string; go: () => void }[];
  /** How the sheet of a region is laid on the paper: an island whole, an area of a continent with its neighbours round it. */
  frame(area: Area, size: number): View;
  /**
   * The world under and around a region's sheet or a land's map: paper, sea, coasts, the ground with what grows
   * wild on it, and with `names` the neighbouring areas' names. `focus` is the area looked at, `clear` the rounds
   * (in pixels) that stay free of signs because something is drawn there afterwards. Kept under `key`. `bare` is
   * the concept alone, all of it in full colour, without borders or names: what an image model paints from.
   */
  ground(size: number, view: View, about: { key: string; focus: Area | null; clear: { x: number; y: number; r: number }[]; names: boolean; bare?: boolean }): HTMLCanvasElement;
}

type Sign = 'trees' | 'willows' | 'palms' | 'peak' | 'reeds' | 'tuft' | 'mesa' | 'dune';
/** How each kind of ground looks: its tint where the player has been, and what stands on it in ink. */
const GROUNDS: Record<Ground, { tint: [number, number, number]; sign: Sign }> = {
  wood: { tint: [143, 166, 114], sign: 'trees' },
  willow: { tint: [185, 168, 94], sign: 'willows' },
  jungle: { tint: [146, 170, 96], sign: 'palms' },
  fen: { tint: [154, 160, 124], sign: 'reeds' },
  grass: { tint: [204, 186, 102], sign: 'tuft' },
  rock: { tint: [196, 147, 106], sign: 'mesa' },
  sand: { tint: [220, 192, 112], sign: 'dune' },
  peaks: { tint: [176, 160, 136], sign: 'peak' },
  snow: { tint: [224, 220, 204], sign: 'peak' },
  ash: { tint: [150, 134, 124], sign: 'peak' },
  fields: { tint: [198, 180, 108], sign: 'tuft' },
};
/** Land nobody has set foot in keeps the colour of the paper, with a breath of its ground in it. */
const PAPER: [number, number, number] = [207, 189, 142];
const UNSEEN = 0.24;
const ink = (share: number): string => `rgba(58, 38, 14, ${share})`;

/**
 * How a place's levels show against the player's own (`oddsOf` in src/worldplan.ts): the wash it is laid under
 * while it is pointed at (red, green, blue, and how thick out of 255), the ink its levels are written in on the
 * paper, and what its card says.
 */
const ODDS: Record<Odds, { wash: [number, number, number, number]; ink: string; says: string }> = {
  grey: { wash: [126, 126, 122, 138], ink: '94, 94, 90', says: 'Far below you: nothing to learn here' },
  green: { wash: [84, 192, 84, 112], ink: '40, 104, 38', says: 'Right for your level' },
  yellow: { wash: [244, 204, 52, 124], ink: '136, 98, 0', says: 'Above your level: much to learn, easy to die' },
  red: { wash: [224, 60, 38, 122], ink: '164, 36, 16', says: 'Far above your level: stay away' },
  skull: { wash: [92, 12, 12, 158], ink: '92, 12, 12', says: 'Deadly: one blow and you are down' },
};
/** What a map says of a place's levels to a player of level `mine`: the colour to wash it in, and the lines for its card. */
export function oddsLook(levels: [number, number], mine: number): { odds: Odds; wash: string; lines: TipLine[] } {
  const odds = oddsOf(levels, mine);
  const [red, green, blue, thick] = ODDS[odds].wash;
  const tone = `odds-${odds}`;
  return {
    odds,
    wash: `rgba(${red}, ${green}, ${blue}, ${(thick / 255).toFixed(2)})`,
    lines: [{ text: levels[0] === levels[1] ? `Level ${levels[0]}` : `Levels ${levels[0]} to ${levels[1]}`, tone }, { text: ODDS[odds].says, tone, sign: odds === 'skull' ? SKULL : undefined }],
  };
}
/** A skull on a map, its middle at a spot: pale, with a dark edge, so it shows on any ground. */
export function skullAt(pen: CanvasRenderingContext2D, x: number, y: number, tall: number): void {
  const shape = new Path2D(SKULL);
  pen.save();
  pen.translate(x - tall / 2, y - tall / 2);
  pen.scale(tall / 24, tall / 24);
  pen.lineJoin = 'round';
  pen.lineWidth = 2.4;
  pen.strokeStyle = '#2a0808';
  pen.stroke(shape);
  pen.fillStyle = '#f6e8cc';
  pen.fill(shape, 'evenodd');
  pen.restore();
}

/**
 * Whose an area is, as its card says it: the peoples that set out there (those a player can be already, and
 * those still to come), or else that it is for all peoples together.
 */
function whoseOf(area: Area): string[] {
  if (!area.peoples) return ['For all peoples together'];
  const [open, coming] = [area.peoples.filter((one) => PEOPLES[one].open), area.peoples.filter((one) => !PEOPLES[one].open)];
  return [...(open.length ? [`Setting out here: ${open.map((one) => PEOPLES[one].name).join(', ')}`] : []), ...(coming.length ? [`Yet to come: ${coming.map((one) => PEOPLES[one].name).join(', ')}`] : [])];
}

/** The corners of a ring of points: west, east, north, south. */
function reach(points: [number, number][]): [number, number, number, number] {
  const [xs, ys] = [points.map((p) => p[0]), points.map((p) => p[1])];
  return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
}
/** The view that shows a stretch of the world's sheet as large as the paper allows. The foot is kept for the name. */
function fitted(size: number, [west, east, north, south]: [number, number, number, number], wide: number, high: number): View {
  const k = Math.min((size * wide) / (east - west), (size * high) / (south - north));
  return { k, ox: size / 2 - ((west + east) / 2) * k, oy: size * 0.44 - ((north + south) / 2) * k };
}
/** How the world's sheet, or one continent with its islands, is laid on a square of `size` pixels. */
function viewOf(size: number, mass: Mass | null): View {
  if (!mass) return { k: (size * 0.92) / 1000, ox: size * 0.04, oy: size * 0.07 };
  return fitted(size, reach(MASSES.filter((one) => continentOf(one) === mass).flatMap((one) => world().shores.get(one) ?? [])), 0.88, 0.83);
}

/** The stretch of the world's sheet a view shows on a square of `size` pixels: west, north, east, south. It does not depend on the size. */
const stretchOf = (size: number, view: View): [number, number, number, number] => [-view.ox / view.k, -view.oy / view.k, (size - view.ox) / view.k, (size - view.oy) / view.k];

const paintings = new Map<string, HTMLImageElement>();
/** The painting of a sheet, if one is listed for the plan as it is now and has arrived. `arrived` is told when it comes in. */
function paintingOf(id: string, mark: string, arrived: () => void): HTMLImageElement | null {
  if (PAINTED_SHEETS[id] === undefined || PAINTED_SHEETS[id] !== mark) return null;
  let picture = paintings.get(id);
  if (!picture) {
    picture = new Image();
    picture.addEventListener('load', arrived);
    picture.src = `${import.meta.env.BASE_URL}maps/world/${id}.webp`;
    paintings.set(id, picture);
  }
  return picture.complete && picture.naturalWidth > 0 ? picture : null;
}

/** The cells of the world's grid that belong to each area. */
let grounds: Map<number, number[]> | undefined;
const washes = new Map<string, HTMLCanvasElement>();
/** A continent's ground with its islands' as a wash of plain light on the world's grid: stretched over the world's sheet while it is pointed at. */
function lightOf(mass: Mass): HTMLCanvasElement {
  const kept = washes.get(mass.id);
  if (kept) return kept;
  const canvas = Object.assign(document.createElement('canvas'), { width: GRID, height: GRID });
  const pen = canvas.getContext('2d');
  if (pen) {
    const cells = pen.createImageData(GRID, GRID);
    for (const area of world().areas) if (continentOf(area.mass) === mass) for (const cell of groundOf(area)) cells.data.set([255, 246, 206, 92], cell * 4);
    pen.putImageData(cells, 0, 0);
  }
  washes.set(mass.id, canvas);
  return canvas;
}
/** An area's ground as a wash of one colour on the world's grid: stretched over a sheet while the area is pointed at. */
function washOf(area: Area, odds: Odds): HTMLCanvasElement {
  const kept = washes.get(`${area.id} ${odds}`);
  if (kept) return kept;
  const canvas = Object.assign(document.createElement('canvas'), { width: GRID, height: GRID });
  const pen = canvas.getContext('2d');
  if (pen) {
    const cells = pen.createImageData(GRID, GRID);
    for (const cell of groundOf(area)) cells.data.set(ODDS[odds].wash, cell * 4);
    pen.putImageData(cells, 0, 0);
  }
  washes.set(`${area.id} ${odds}`, canvas);
  return canvas;
}
function groundOf(area: Area): number[] {
  if (!grounds) {
    grounds = new Map();
    world().owner.forEach((id, cell) => {
      if (id < 0) return;
      const list = grounds!.get(id);
      if (list) list.push(cell);
      else grounds!.set(id, [cell]);
    });
  }
  return grounds.get(area.id) ?? [];
}

/** A small sign in ink that src/maps.ts has no need of: a peak, reeds, a tuft of grass, a table rock, a dune. */
function glyph(pen: CanvasRenderingContext2D, kind: 'peak' | 'reeds' | 'tuft' | 'mesa' | 'dune', x: number, y: number, s: number): void {
  pen.beginPath();
  if (kind === 'peak') {
    pen.moveTo(x - 0.52 * s, y);
    pen.lineTo(x - 0.06 * s, y - 0.92 * s);
    pen.lineTo(x + 0.5 * s, y);
    pen.fill();
    // Its shaded side: a line from the top down into the foot.
    pen.moveTo(x - 0.06 * s, y - 0.92 * s);
    pen.lineTo(x + 0.08 * s, y - 0.4 * s);
    pen.lineTo(x - 0.04 * s, y);
  } else if (kind === 'reeds') {
    for (const [out, tall] of [[-0.24, 0.5], [0, 0.72], [0.22, 0.44]] as const) {
      pen.moveTo(x + out * s, y);
      pen.lineTo(x + out * 1.3 * s, y - tall * s);
    }
    pen.moveTo(x - 0.42 * s, y + 0.08 * s);
    pen.quadraticCurveTo(x - 0.2 * s, y - 0.04 * s, x, y + 0.08 * s);
    pen.quadraticCurveTo(x + 0.2 * s, y + 0.2 * s, x + 0.42 * s, y + 0.08 * s);
  } else if (kind === 'tuft') {
    for (const out of [-0.26, 0, 0.26]) {
      pen.moveTo(x + out * 0.4 * s, y);
      pen.lineTo(x + out * s, y - (0.42 - Math.abs(out) * 0.4) * s);
    }
  } else if (kind === 'mesa') {
    pen.moveTo(x - 0.5 * s, y);
    pen.lineTo(x - 0.34 * s, y - 0.5 * s);
    pen.lineTo(x + 0.3 * s, y - 0.5 * s);
    pen.lineTo(x + 0.5 * s, y);
    pen.fill();
    pen.moveTo(x - 0.1 * s, y - 0.5 * s);
    pen.lineTo(x - 0.14 * s, y - 0.18 * s);
    pen.moveTo(x + 0.14 * s, y - 0.5 * s);
    pen.lineTo(x + 0.18 * s, y - 0.24 * s);
  } else {
    pen.moveTo(x - 0.5 * s, y);
    pen.quadraticCurveTo(x - 0.12 * s, y - 0.46 * s, x + 0.5 * s, y);
  }
  pen.stroke();
}
/** Any sign of the world's sheets, of this file's own or of the map's. */
function stand(pen: CanvasRenderingContext2D, inks: Inks, kind: Sign, x: number, y: number, s: number): void {
  if (kind === 'trees' || kind === 'willows' || kind === 'palms') inks.sign(pen, kind, x, y, s);
  else glyph(pen, kind, x, y, s * (kind === 'peak' ? 1.25 : 1));
}

type Stain = (x: number, y: number, r: number, colour: string) => void;
/** The paper, blotched by its years, and the sea in short strokes of the pen, row on row. Hands back the brush for more blots. */
function paper(pen: CanvasRenderingContext2D, size: number, rand: () => number): Stain {
  const stain: Stain = (x, y, r, colour) => {
    const blot = pen.createRadialGradient(x, y, 0, x, y, r);
    blot.addColorStop(0, colour);
    blot.addColorStop(1, 'rgba(0, 0, 0, 0)');
    pen.fillStyle = blot;
    pen.fillRect(x - r, y - r, r * 2, r * 2);
  };
  pen.fillStyle = '#c9b07c';
  pen.fillRect(0, 0, size, size);
  for (let k = 0; k < 150; k++) stain(rand() * size, rand() * size, size * (0.03 + rand() * 0.1), rand() < 0.55 ? 'rgba(120, 86, 40, 0.1)' : 'rgba(244, 226, 176, 0.13)');
  pen.strokeStyle = 'rgba(96, 66, 30, 0.2)';
  pen.lineWidth = Math.max(size * 0.0012, 1);
  pen.lineCap = 'round';
  for (let y = size * 0.02; y < size; y += size * 0.0125) {
    for (let x = -rand() * size * 0.05; x < size; ) {
      const long = size * (0.03 + rand() * 0.12);
      pen.beginPath();
      pen.moveTo(x, y + (rand() - 0.5) * size * 0.003);
      pen.lineTo(x + long, y + (rand() - 0.5) * size * 0.003);
      pen.stroke();
      x += long + size * (0.008 + rand() * 0.03);
    }
  }
  return stain;
}

/**
 * The land of the world as a view shows it: the shallows round every coast, each area's ground (as strong as
 * `share` says, from the colour of paper to its full tint) and the coast in ink.
 */
function land(pen: CanvasRenderingContext2D, size: number, view: View, rand: () => number, stain: Stain, share: (area: Area) => number): void {
  const made = world();
  const at = (x: number, y: number): [number, number] => [view.ox + x * view.k, view.oy + y * view.k];
  const coasts = new Path2D();
  for (const shore of made.shores.values()) {
    shore.forEach(([x, y], k) => (k ? coasts.lineTo(...at(x, y)) : coasts.moveTo(...at(x, y))));
    coasts.closePath();
  }
  // The shallows: a pale band round all the land, with a line of ink where the deep water begins.
  const band = size * Math.min(0.016 + view.k * 0.004, 0.05);
  pen.lineJoin = 'round';
  for (const [wide, colour] of [[band + size * 0.006, 'rgba(84, 56, 24, 0.5)'], [band, '#dccb9e']] as const) {
    pen.lineWidth = wide;
    pen.strokeStyle = colour;
    pen.stroke(coasts);
  }
  const tints = Object.assign(document.createElement('canvas'), { width: GRID, height: GRID });
  const dabs = tints.getContext('2d');
  if (dabs) {
    const picture = dabs.createImageData(GRID, GRID);
    const shares = made.areas.map(share);
    made.owner.forEach((id, cell) => {
      if (id < 0) return;
      GROUNDS[made.areas[id]!.ground].tint.forEach((part, k) => (picture.data[cell * 4 + k] = Math.round(PAPER[k]! + (part - PAPER[k]!) * shares[id]!)));
      picture.data[cell * 4 + 3] = 255;
    });
    dabs.putImageData(picture, 0, 0);
  }
  pen.save();
  pen.clip(coasts);
  pen.fillStyle = `rgb(${PAPER.join(', ')})`;
  pen.fillRect(0, 0, size, size);
  pen.imageSmoothingEnabled = true;
  pen.drawImage(tints, view.ox, view.oy, 1000 * view.k, 1000 * view.k);
  // The ground is not one flat colour: lighter and darker patches lie on it.
  for (let k = 0; k < 220; k++) stain(rand() * size, rand() * size, size * (0.02 + rand() * 0.05), rand() < 0.5 ? 'rgba(70, 48, 20, 0.1)' : 'rgba(250, 236, 190, 0.13)');
  pen.restore();
  pen.lineWidth = Math.max(size * 0.0024, 1.2);
  pen.strokeStyle = ink(0.72);
  pen.stroke(coasts);
}

/** Where one area ends and the next begins: a row of dots, laid over the concept and over a painting alike. */
function borders(pen: CanvasRenderingContext2D, size: number, view: View): void {
  const made = world();
  const at = (x: number, y: number): [number, number] => [view.ox + x * view.k, view.oy + y * view.k];
  pen.fillStyle = ink(0.5);
  const dot = (x: number, y: number, r: number): void => {
    pen.beginPath();
    pen.arc(x, y, r, 0, Math.PI * 2);
    pen.fill();
  };
  if (view.k < 2) {
    // From afar the borders are read from the world's grid.
    const r = Math.max(size * (view.k > 0.8 ? 0.0014 : 0.001), 0.7);
    for (let j = 0; j < GRID - 1; j++) {
      for (let i = 0; i < GRID - 1; i++) {
        const here = made.owner[j * GRID + i]!;
        if (here < 0 || (view.k <= 0.8 && (i + j) % 2)) continue;
        for (const [di, dj] of [[1, 0], [0, 1]] as const) {
          const there = made.owner[(j + dj) * GRID + i + di]!;
          if (there >= 0 && there !== here) dot(...at((i + 0.5 + di / 2) * CELL, (j + 0.5 + dj / 2) * CELL), r);
        }
      }
    }
    return;
  }
  // From close by the grid would show its steps: there the borders are worked out spot by spot.
  const step = Math.max(Math.round(size / 130), 4);
  const cols = Math.ceil(size / step) + 1;
  const ids = new Int16Array(cols * cols);
  for (let j = 0; j < cols; j++) for (let i = 0; i < cols; i++) ids[j * cols + i] = areaNear((i * step - view.ox) / view.k, (j * step - view.oy) / view.k)?.id ?? -1;
  for (let j = 0; j < cols - 1; j++) {
    for (let i = 0; i < cols - 1; i++) {
      const here = ids[j * cols + i]!;
      if (here < 0 || (i + j) % 2) continue;
      for (const [di, dj] of [[1, 0], [0, 1]] as const) {
        const there = ids[(j + dj) * cols + i + di]!;
        if (there >= 0 && there !== here && made.areas[there]!.mass === made.areas[here]!.mass) dot((i + di / 2) * step, (j + dj / 2) * step, Math.max(size * 0.002, 1.1));
      }
    }
  }
}

/** The levels an area is meant for, in the pen's own hand, in the ink that says how they stand to the player's own. */
function levelled(pen: CanvasRenderingContext2D, area: Area, x: number, y: number, high: number, faint: boolean, mine: number): void {
  pen.save();
  pen.font = `italic 600 ${Math.round(high)}px 'Cormorant Garamond', Georgia, serif`;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.lineJoin = 'round';
  pen.lineWidth = high * 0.22;
  pen.strokeStyle = `rgba(246, 230, 188, ${faint ? 0.5 : 0.8})`;
  pen.fillStyle = `rgba(${ODDS[oddsOf(area.levels, mine)].ink}, ${faint ? 0.82 : 1})`;
  const text = `${area.levels[0]}–${area.levels[1]}`;
  pen.strokeText(text, x, y);
  pen.fillText(text, x, y);
  pen.restore();
}

/** A way by ship: dashes from pier to pier that swing out to sea, and a boat on the way. */
function sailed(pen: CanvasRenderingContext2D, size: number, [ax, ay]: [number, number], [bx, by]: [number, number], s: number): void {
  pen.strokeStyle = ink(0.7);
  pen.lineWidth = Math.max(size * 0.002, 1.1);
  pen.setLineDash([size * 0.008, size * 0.007]);
  pen.beginPath();
  pen.moveTo(ax, ay);
  pen.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + size * 0.012, bx, by);
  pen.stroke();
  pen.setLineDash([]);
  const [mx, my] = [(ax + bx) / 2, (ay + by) / 2 + size * 0.006];
  pen.fillStyle = '#e6d6a6';
  pen.beginPath();
  pen.arc(mx, my, s * 0.72, 0, Math.PI * 2);
  pen.fill();
  pen.fillStyle = ink(0.82);
  pen.beginPath();
  pen.moveTo(mx - 0.46 * s, my + 0.14 * s);
  pen.quadraticCurveTo(mx, my + 0.5 * s, mx + 0.46 * s, my + 0.14 * s);
  pen.closePath();
  pen.moveTo(mx - 0.04 * s, my + 0.06 * s);
  pen.lineTo(mx - 0.04 * s, my - 0.48 * s);
  pen.lineTo(mx + 0.34 * s, my + 0.06 * s);
  pen.closePath();
  pen.fill();
}

/** Whether the player has set foot in an area. */
const seenBy = (inks: Inks) => (area: Area): boolean => !!area.lands?.some((zone) => inks.walked(zone) > 0);
/** What decides whether a kept sheet is still good: what has been seen, the language, and whether the lettering has arrived. */
const stateOf = (inks: Inks): string =>
  `${world().areas.map((area) => (seenBy(inks)(area) ? 1 : 0)).join('')} ${document.fonts.check("600 20px 'Cormorant Garamond'") ? 1 : 0} ${inks.tr(WORLD)}`;

/**
 * The sheet of the world, or of one continent of it: its ground (the `picture` painted of it, or else the concept
 * drawn from the plan) and over that what the game writes. `bare` is the concept alone, all of it in full colour
 * and with nothing written on it: what an image model paints from. Made once and kept until something on it changes.
 */
const sheets = new Map<string, { key: string; canvas: HTMLCanvasElement }>();
function sheet(size: number, mass: Mass | null, inks: Inks, routes: { from: [number, number]; to: [number, number] }[], picture: HTMLImageElement | null, mine: number, bare = false): HTMLCanvasElement {
  const made = world();
  const seen = bare ? () => true : seenBy(inks);
  const key = `${size} ${stateOf(inks)} ${routes.flatMap((route) => [...route.from, ...route.to]).map(Math.round).join(' ')} ${picture ? 'painted' : 'drawn'} ${mine}`;
  const kept = bare ? undefined : sheets.get(mass?.id ?? '');
  if (kept?.key === key) return kept.canvas;
  const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
  if (!bare) sheets.set(mass?.id ?? '', { key, canvas });
  const pen = canvas.getContext('2d');
  if (!pen) return canvas;
  const view = viewOf(size, mass);
  const at = (x: number, y: number): [number, number] => [view.ox + x * view.k, view.oy + y * view.k];
  const rand = inks.seeded(4211 + MASSES.indexOf(mass ?? MASSES[0]!) * 97);
  if (picture) {
    pen.drawImage(picture, 0, 0, size, size);
    // A painting shows all the land. Where the player has not been yet, it is laid under a wash of paper.
    const wash = Object.assign(document.createElement('canvas'), { width: GRID, height: GRID });
    const veil = wash.getContext('2d');
    if (veil) {
      const cells = veil.createImageData(GRID, GRID);
      made.owner.forEach((id, cell) => {
        if (id >= 0 && !seen(made.areas[id]!)) cells.data.set([...PAPER, 134], cell * 4);
      });
      veil.putImageData(cells, 0, 0);
      pen.imageSmoothingEnabled = true;
      pen.drawImage(wash, view.ox, view.oy, 1000 * view.k, 1000 * view.k);
    }
  } else land(pen, size, view, rand, paper(pen, size, rand), (area) => (seen(area) ? 1 : UNSEEN));

  // A continent's own sheet names its areas, its islands and the islands far out; of the other continent it shows the land alone.
  const named = (area: Area): boolean => (mass ? [mass, null].includes(continentOf(area.mass)) : !area.mass.great);
  const told = (area: Area): boolean => !mass || named(area);
  const tall = size * (mass ? 0.0158 : 0.0135);
  const roomOf = (area: Area): number => Math.sqrt(area.cells) * CELL * view.k * (area.mass.areas.length > 1 ? 0.94 : 1.5);
  /** An area's name as it is written: on one line, or on two where it is too long for its room and has a gap to break at. */
  const lines = (area: Area): string[] => {
    if (!named(area)) return [];
    const text = inks.tr(area.name);
    pen.font = `600 ${Math.round(tall)}px 'Cormorant Garamond', Georgia, serif`;
    pen.letterSpacing = `${Math.round(tall * 0.14)}px`;
    const wide = pen.measureText(text.toUpperCase()).width;
    pen.letterSpacing = '0px';
    if (wide <= roomOf(area) || !text.includes(' ')) return [text];
    const words = text.split(' ');
    let cut = 1;
    for (let at = 1; at < words.length; at++) if (Math.abs(words.slice(0, at).join(' ').length - text.length / 2) < Math.abs(words.slice(0, cut).join(' ').length - text.length / 2)) cut = at;
    return [words.slice(0, cut).join(' '), words.slice(cut).join(' ')];
  };

  // The concept's signs in ink: a few on every area, the nearer ones over the farther ones. A painting has its own.
  const signs: { x: number; y: number; area: Area }[] = [];
  for (const area of picture ? [] : made.areas) {
    const ground = groundOf(area);
    const dice = inks.seeded(area.id * 613 + 77);
    const many = mass ? Math.min(Math.max(Math.round(area.cells / 34), 4), 13) : Math.min(Math.max(Math.round(area.cells / 95), 1), 5);
    const [ax, ay] = at(...area.at);
    const clear = { wide: named(area) ? roomOf(area) * 0.56 : tall * 2.4, high: tall * (lines(area).length + 1.4) };
    for (let k = 0, tries = 0; k < many && tries < many * 14; tries++) {
      const cell = ground[Math.floor(dice() * ground.length)]!;
      const [i, j] = [cell % GRID, Math.floor(cell / GRID)];
      // Not on a border and not on the coast: two cells every way belong to the same area.
      if ([[-2, 0], [2, 0], [0, -2], [0, 2]].some(([di, dj]) => made.owner[(j + dj!) * GRID + i + di!] !== area.id)) continue;
      const [x, y] = at((i + dice()) * CELL, (j + dice()) * CELL);
      if (Math.abs(x - ax) < clear.wide && Math.abs(y - ay) < clear.high) continue;
      if (signs.some((other) => Math.hypot(other.x - x, other.y - y) < tall * 1.5)) continue;
      signs.push({ x, y, area });
      k++;
    }
  }
  signs.sort((a, b) => a.y - b.y);
  pen.lineWidth = Math.max(size * 0.0015, 0.9);
  pen.lineCap = pen.lineJoin = 'round';
  for (const { x, y, area } of signs) {
    const known = seen(area);
    pen.strokeStyle = ink(known ? 0.66 : 0.34);
    pen.fillStyle = `rgba(236, 222, 180, ${known ? 0.6 : 0.34})`;
    stand(pen, inks, GROUNDS[area.ground].sign, x, y, size * (mass ? 0.021 : 0.0125));
  }

  if (bare) return canvas;
  // From here on, what the game writes over the ground, whichever of the two it is.
  borders(pen, size, view);
  for (const route of routes) sailed(pen, size, at(...route.from), at(...route.to), size * (mass ? 0.02 : 0.013));

  /** A pennant on its pole: a people sets out from here. */
  const pennant = (x: number, y: number, s: number): void => {
    pen.strokeStyle = ink(0.9);
    pen.lineWidth = Math.max(s * 0.1, 1);
    pen.beginPath();
    pen.moveTo(x, y);
    pen.lineTo(x, y - s);
    pen.stroke();
    pen.fillStyle = '#9c2f1c';
    pen.beginPath();
    pen.moveTo(x, y - s);
    pen.lineTo(x + s * 0.72, y - s * 0.76);
    pen.lineTo(x, y - s * 0.5);
    pen.closePath();
    pen.fill();
  };
  const placed = made.areas
    .filter((area) => told(area))
    .map((area) => {
      const [x, y] = at(...area.at);
      const rows = lines(area);
      pen.font = `600 ${Math.round(tall)}px 'Cormorant Garamond', Georgia, serif`;
      pen.letterSpacing = `${Math.round(tall * 0.14)}px`;
      const wide = Math.max(tall * 3, ...rows.map((row) => pen.measureText(row.toUpperCase()).width)) / 2 + tall * 0.25;
      pen.letterSpacing = '0px';
      return { area, rows, x, y, wide, high: ((rows.length || 0.4) * 1.02 + 1.1) * tall * 0.5 };
    })
    .filter((label) => label.x > -tall && label.y > -tall && label.x < size + tall && label.y < size * 0.9);
  // Where two names would run into each other, both give way a little.
  for (let round = 0; round < 8; round++) {
    for (const [k, one] of placed.entries()) {
      for (const other of placed.slice(k + 1)) {
        const [dx, dy] = [other.x - one.x, other.y - one.y];
        const [ox, oy] = [one.wide + other.wide - Math.abs(dx), one.high + other.high - Math.abs(dy)];
        if (ox <= 0 || oy <= 0) continue;
        const along = ox < oy;
        const step = (Math.min(along ? ox : oy, tall) / 2) * Math.sign((along ? dx : dy) || 1);
        if (along) [one.x, other.x] = [one.x - step, other.x + step];
        else [one.y, other.y] = [one.y - step, other.y + step];
      }
    }
  }
  for (const { area, rows, x, y } of placed) {
    const faint = !seen(area);
    // On a painting a name stands on painted ground: it gets pale light behind it, laid on twice.
    pen.save();
    if (picture) [pen.shadowColor, pen.shadowBlur] = ['rgba(252, 240, 204, 0.95)', size * 0.012];
    for (let coat = picture ? 2 : 1; coat > 0; coat--) rows.forEach((row, k) => inks.lettered(pen, row, x, y + (k - (rows.length - 1) / 2) * tall * 1.02, tall, Infinity, faint));
    pen.restore();
    const foot = y + (rows.length ? tall * (rows.length * 0.5 + 0.62) : 0);
    levelled(pen, area, x, foot, tall * (rows.length ? 0.98 : 1.2), faint, mine);
    const head = y - tall * (rows.length ? rows.length * 0.5 + 0.35 : 0.7);
    if (area.city) {
      pen.lineWidth = Math.max(size * 0.0015, 0.9);
      pen.strokeStyle = ink(0.8);
      pen.fillStyle = '#e9dcb4';
      inks.sign(pen, 'tower', x - (area.peoples ? tall * 0.6 : 0), head, tall * 1.25);
    }
    if (area.peoples) pennant(x + (area.city ? tall * 0.6 : 0), head, tall * 1.5);
  }
  // On the world's sheet the continents are named in large letters across them, and the sea between them in the pen's own hand.
  if (!mass) {
    for (const one of MASSES.filter((each) => each.great)) {
      const [west, east, north, south] = reach(made.shores.get(one)!);
      inks.lettered(pen, one.name, ...at((west + east) / 2, (north + south) / 2), size * 0.046, size * 0.5, true);
    }
    pen.save();
    pen.font = `italic ${Math.round(size * 0.03)}px 'Cormorant Garamond', Georgia, serif`;
    pen.textAlign = 'center';
    pen.fillStyle = ink(0.5);
    pen.fillText(inks.tr(SEA.name), ...at(...SEA.at));
    pen.restore();
  }
  // What the pennant means, in the corner.
  pennant(size * 0.045, size * 0.975, tall * 1.5);
  pen.save();
  pen.font = `italic ${Math.round(tall * 1.1)}px 'Cormorant Garamond', Georgia, serif`;
  pen.textBaseline = 'middle';
  pen.fillStyle = 'rgba(52, 30, 10, 0.86)';
  pen.fillText(inks.tr('The peoples set out here'), size * 0.062, size * 0.962);
  pen.restore();

  // The rose of the winds and the darkened rim belong to the concept's paper; a painting brings its own.
  if (!picture) {
    // A rose of the winds in the corner where there is sea.
    const [cx, cy, c] = [size * 0.925, size * (mass ? 0.9 : 0.075), size * 0.034];
    pen.strokeStyle = ink(0.7);
    pen.fillStyle = ink(0.6);
    pen.lineWidth = Math.max(size * 0.0014, 0.8);
    for (let k = 0; k < 8; k++) {
      const [turn, far] = [(k * Math.PI) / 4, k % 2 ? c * 0.56 : c];
      pen.beginPath();
      pen.moveTo(cx + Math.sin(turn) * far, cy - Math.cos(turn) * far);
      pen.lineTo(cx + Math.sin(turn + 0.5) * c * 0.16, cy - Math.cos(turn + 0.5) * c * 0.16);
      pen.lineTo(cx, cy);
      pen.closePath();
      k % 2 ? pen.stroke() : pen.fill();
      pen.beginPath();
      pen.moveTo(cx + Math.sin(turn) * far, cy - Math.cos(turn) * far);
      pen.lineTo(cx + Math.sin(turn - 0.5) * c * 0.16, cy - Math.cos(turn - 0.5) * c * 0.16);
      pen.lineTo(cx, cy);
      pen.closePath();
      pen.stroke();
    }
    inks.lettered(pen, 'N', cx, cy - c * 1.34, size * 0.024, size);
    // The sheet's rim is darker, as old paper is.
    const rim = pen.createRadialGradient(size / 2, size / 2, size * 0.42, size / 2, size / 2, size * 0.76);
    rim.addColorStop(0, 'rgba(60, 36, 12, 0)');
    rim.addColorStop(1, 'rgba(60, 36, 12, 0.5)');
    pen.fillStyle = rim;
    pen.fillRect(0, 0, size, size);
  }
  inks.lettered(pen, mass ? mass.name : WORLD, size / 2, size * 0.925, size * (mass ? 0.058 : 0.046), size * 0.94);
  return canvas;
}

export function buildAtlas(host: AtlasHost): Atlas {
  const { big, inks } = host;
  /** The sheet that is shown: the world's, a continent's, or none of them. */
  let view: 'world' | Mass | null = null;
  let pointed: Area | null = null;
  /** The continent under the pointer on the world's sheet, where only whole continents answer. */
  let chosen: Mass | null = null;
  const massOf = (): Mass | null => (view === 'world' || !view ? null : view);
  const show = (next: 'world' | Mass | null): void => {
    view = next;
    pointed = null;
    chosen = null;
    hideTip();
    big.classList.remove('map-opening', 'map-pointing');
    host.redraw();
  };
  /** The area under the pointer on the sheet that is shown. */
  const under = (event: MouseEvent): Area | null => {
    const box = big.getBoundingClientRect();
    const at = viewOf(big.width, massOf());
    const [x, y] = [((event.clientX - box.left) * big.width) / box.width, ((event.clientY - box.top) * big.height) / box.height];
    return areaAt((x - at.ox) / at.k, (y - at.oy) / at.k);
  };
  /**
   * What a click on an area leads to. On the world's sheet always to its continent and nothing nearer (Antonia,
   * 2026-12-29); on a continent's sheet to the sheet of the region, where the game has lands in it.
   */
  const leadsTo = (area: Area): (() => void) | null => {
    const home = continentOf(area.mass);
    if (view === 'world') return home ? () => show(home) : null;
    const [land] = area.lands ?? [];
    if (!land) return null;
    return () => {
      view = null;
      host.showRegion(land);
    };
  };
  const back = (): void => {
    if (view && view !== 'world') show('world');
  };
  /** The continent a land of the game lies on. */
  const homeOf = (zone: ZoneId): Mass | null => {
    const area = areaOf(zone);
    return area ? continentOf(area.mass) : null;
  };
  // These listen before the map's own: while one of these sheets is shown, the map below it hears nothing.
  big.addEventListener('click', (event) => {
    if (!view) return;
    event.stopImmediatePropagation();
    const area = under(event);
    if (area) leadsTo(area)?.();
  }, true);
  big.addEventListener('contextmenu', (event) => {
    if (!view && !host.region()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (view) back();
    else show(homeOf(host.beheld()) ?? 'world');
  }, true);
  big.addEventListener('wheel', (event) => {
    if (!view && !(event.deltaY > 0 && host.region())) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!view) return show(homeOf(host.beheld()) ?? 'world');
    if (event.deltaY > 0) return back();
    const area = under(event);
    if (area) leadsTo(area)?.();
  }, { capture: true, passive: false });
  big.addEventListener('pointermove', (event) => {
    if (!view) return;
    event.stopImmediatePropagation();
    const area = under(event);
    const beside = new DOMRect(event.clientX - 7, event.clientY - 7, 14, 14);
    // On the world's sheet only a continent answers, as a whole, with its islands (Antonia, 2026-12-29: "first we
    // only have continent selection"). Its areas answer one by one on its own sheet.
    if (view === 'world') {
      const home = area ? continentOf(area.mass) : null;
      if (home !== chosen) {
        chosen = home;
        host.redraw();
      }
      big.classList.toggle('map-opening', !!home);
      if (!home) return hideTip();
      const levels = world().areas.filter((one) => continentOf(one.mass) === home).flatMap((one) => one.levels);
      return showTipAt(beside, home.name, [`Levels ${Math.min(...levels)} to ${Math.max(...levels)}`, `Click to see ${home.name}`]);
    }
    if (area !== pointed) {
      pointed = area;
      host.redraw();
    }
    big.classList.toggle('map-opening', !!area && !!leadsTo(area));
    if (!area) return hideTip();
    const about: TipLine[] = [...oddsLook(area.levels, host.level()).lines];
    about.push(...whoseOf(area));
    if (area.city) about.push(`City: ${area.city}`);
    about.push(area.lands ? 'Click to see its lands' : 'Not open yet');
    showTipAt(beside, area.name, about);
  }, true);
  big.addEventListener('pointerleave', () => {
    if (!view || (!pointed && !chosen)) return;
    pointed = null;
    chosen = null;
    hideTip();
    host.redraw();
  });

  const backdrops = new Map<string, { key: string; canvas: HTMLCanvasElement }>();
  /** The neighbours of the area a region's sheet is about, named where they lie, faintly: the sheet is not theirs. */
  const neighbours = (pen: CanvasRenderingContext2D, size: number, at: View, focus: Area | null): void => {
    for (const area of world().areas) {
      if (area === focus) continue;
      const [x, y] = [at.ox + area.at[0] * at.k, at.oy + area.at[1] * at.k];
      if (x < size * 0.04 || y < size * 0.05 || x > size * 0.96 || y > size * 0.84) continue;
      inks.lettered(pen, area.name, x, y, size * 0.022, size * 0.3, true);
      levelled(pen, area, x, y + size * 0.027, size * 0.02, true, host.level());
    }
  };
  return {
    shown: () => view !== null,
    leave() {
      view = null;
    },
    above(zone) {
      const home = homeOf(zone);
      return [{ name: WORLD, go: () => show('world') }, ...(home ? [{ name: home.name, go: () => show(home) }] : [])];
    },
    steps() {
      const mass = massOf();
      return mass ? [{ name: WORLD, go: () => show('world') }, { name: mass.name }] : [{ name: WORLD }];
    },
    frame(area, size) {
      // An island is shown whole; an area of a continent with nearly as much again of its neighbours round it.
      if (area.mass.areas.length === 1) return fitted(size, reach(world().shores.get(area.mass) ?? []), 0.84, 0.76);
      const spots = groundOf(area).map((cell): [number, number] => [((cell % GRID) + 0.5) * CELL, (Math.floor(cell / GRID) + 0.5) * CELL]);
      const [west, east, north, south] = reach(spots);
      const [wide, high] = [(east - west) * 0.42, (south - north) * 0.42];
      return fitted(size, [west - wide, east + wide, north - high, south + high], 0.98, 0.84);
    },
    ground(size, at, about) {
      const key = `${size} ${at.k.toFixed(3)} ${Math.round(at.ox)} ${Math.round(at.oy)} ${about.focus?.id} ${about.names} ${!!about.bare} ${host.level()} ${about.clear.map((round) => `${Math.round(round.x)},${Math.round(round.y)},${Math.round(round.r)}`).join(' ')} ${stateOf(inks)}`;
      const kept = backdrops.get(about.key);
      if (kept?.key === key) return kept.canvas;
      const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
      backdrops.set(about.key, { key, canvas });
      const pen = canvas.getContext('2d');
      if (!pen) return canvas;
      const seen = seenBy(inks);
      const rand = inks.seeded(977 + (about.focus?.id ?? 0) * 131);
      land(pen, size, at, rand, paper(pen, size, rand), (area) => (about.bare ? 1 : area === about.focus ? (seen(area) ? 0.5 : UNSEEN) : UNSEEN * 0.8));
      // What grows wild: signs on a loose grid over all the land in view, clear of coasts, of borders and of what is drawn afterwards.
      const gap = size * 0.066;
      const signs: { x: number; y: number; area: Area; kind: Sign }[] = [];
      for (let y = gap / 2; y < size; y += gap) {
        for (let x = gap / 2; x < size; x += gap) {
          const [sx, sy] = [x + (rand() - 0.5) * gap * 0.7, y + (rand() - 0.5) * gap * 0.7];
          const wilder = rand() < 0.66;
          const [u, v, off] = [(sx - at.ox) / at.k, (sy - at.oy) / at.k, (gap * 0.42) / at.k];
          const area = areaNear(u, v);
          if (!area || [[off, 0], [-off, 0], [0, off], [0, -off]].some(([du, dv]) => areaNear(u + du!, v + dv!) !== area)) continue;
          if (about.clear.some((round) => Math.hypot(round.x - sx, round.y - sy) < round.r + gap * 0.32)) continue;
          signs.push({ x: sx, y: sy, area, kind: GROUNDS[wilder ? (area.wild ?? area.ground) : area.ground].sign });
        }
      }
      signs.sort((a, b) => a.y - b.y);
      pen.lineWidth = Math.max(size * 0.0017, 1);
      pen.lineCap = pen.lineJoin = 'round';
      for (const { x, y, area, kind } of signs) {
        const own = about.bare || area === about.focus;
        pen.strokeStyle = ink(own ? 0.6 : 0.34);
        pen.fillStyle = `rgba(236, 222, 180, ${own ? 0.55 : 0.3})`;
        stand(pen, inks, kind, x, y, size * 0.027);
      }
      if (about.bare) return canvas;
      borders(pen, size, at);
      if (about.names) neighbours(pen, size, at, about.focus);
      return canvas;
    },
    lettering(pen, size, at, focus) {
      borders(pen, size, at);
      neighbours(pen, size, at, focus);
    },
    painting: (id, mark) => paintingOf(id, mark, host.redraw),
    markOf: (size, at, more) => sheetMark(stretchOf(size, at), more),
    drafts: (size) => [null, ...MASSES.filter((mass) => mass.great)].map((mass) => ({ id: sheetId(mass), mark: sheetMark(stretchOf(size, viewOf(size, mass))), canvas: sheet(size, mass, inks, [], null, 1, true) })),
    draw(pen, size) {
      const mass = massOf();
      const at = viewOf(size, mass);
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.drawImage(sheet(size, mass, inks, host.routes(), paintingOf(sheetId(mass), sheetMark(stretchOf(size, at)), host.redraw), host.level()), 0, 0);
      // The area under the pointer is laid under the colour that says how its levels stand to the player's own;
      // where one blow would fell them, a skull stands on it.
      // On the world's sheet it is the whole continent under the pointer that lights up, in plain light.
      if (chosen) {
        pen.imageSmoothingEnabled = true;
        pen.drawImage(lightOf(chosen), at.ox, at.oy, 1000 * at.k, 1000 * at.k);
      }
      if (pointed) {
        const odds = oddsOf(pointed.levels, host.level());
        pen.imageSmoothingEnabled = true;
        pen.drawImage(washOf(pointed, odds), at.ox, at.oy, 1000 * at.k, 1000 * at.k);
        if (odds === 'skull') skullAt(pen, at.ox + pointed.at[0] * at.k, at.oy + pointed.at[1] * at.k - size * 0.05, size * 0.056);
      }
      // Where the player is: in their land, or at sea on the way between two harbours.
      const [route] = host.routes();
      const spot = host.where() ?? (route ? [(route.from[0] + route.to[0]) / 2, (route.from[1] + route.to[1]) / 2] : null);
      if (!spot) return;
      const unit = size * 0.0012;
      pen.save();
      pen.translate(at.ox + spot[0]! * at.k, at.oy + spot[1]! * at.k - unit * 12);
      pen.beginPath();
      pen.moveTo(0, -unit * 14);
      pen.lineTo(unit * 9.5, unit * 10);
      pen.lineTo(0, unit * 4.5);
      pen.lineTo(-unit * 9.5, unit * 10);
      pen.closePath();
      pen.fillStyle = '#ffd23a';
      pen.strokeStyle = '#2a1a00';
      pen.lineWidth = unit * 2.4;
      pen.lineJoin = 'round';
      pen.fill();
      pen.stroke();
      pen.restore();
    },
  };
}
