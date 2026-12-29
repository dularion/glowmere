/**
 * A name on a ribbon of cloth: a band that waves a little, two swallow tails folded behind it and hanging lower,
 * a row of stitches along each edge, and the lettering laid along the wave. Every shape is worked out from the
 * width of the name, in units of which a hundred are the lettering's height: the style sheet sizes the whole
 * ribbon with one font size. The drawing's skeleton (the parts and their colours) stands in `index.html`.
 */

/** How tall the band is, how far it swings, and the tails: their length, how much lower they hang, how far they reach behind the band, their notch and their sag. */
const [BAND, SWING, TAIL, DROP, FOLD, NOTCH, SAG] = [150, 26, 105, 34, 46, 34, 9];
/** Cloth at each side of the name, the room between two letters, and how far the lettering sits under the band's middle. */
const [ROOM, SPACED, BASELINE] = [72, 5, 33];
/** The stitches' distance from the band's edge, and the air round the drawing for its rounded corners. */
const [STITCH, AIR] = [15, 8];

const pen = document.createElement('canvas').getContext('2d');

export function clothRibbon(drawing: SVGSVGElement, name: string): void {
  const part = (which: string): SVGElement => drawing.querySelector<SVGElement>(`[data-part="${which}"]`)!;
  const lettering = part('name');
  lettering.setAttribute('letter-spacing', String(SPACED));
  part('letters').textContent = name;
  // Measured on a canvas, which also works while the loading screen is not shown yet.
  let wide = name.length * 62;
  if (pen) {
    pen.font = `100px ${getComputedStyle(drawing).fontFamily}`;
    wide = pen.measureText(name).width + SPACED * name.length;
  }
  const long = wide + ROOM * 2;
  const left = TAIL - FOLD + AIR;
  const middle = AIR + SWING * 0.46 + BAND / 2;
  // The band's middle line: it sets out a little low, rises, dips and ends a little high.
  const [yLeft, yRight] = [middle + SWING / 4, middle - SWING / 4];
  const [rise, dip] = [middle - SWING * 1.6, middle + SWING * 1.6];
  const wave = (dy: number, inset = 0): string =>
    `M ${left + inset} ${yLeft + dy} C ${left + long * 0.32} ${rise + dy}, ${left + long * 0.68} ${dip + dy}, ${left + long - inset} ${yRight + dy}`;
  const back = (dy: number): string => `C ${left + long * 0.68} ${dip + dy}, ${left + long * 0.32} ${rise + dy}, ${left} ${yLeft + dy}`;
  part('band').setAttribute('d', `${wave(-BAND / 2)} L ${left + long} ${yRight + BAND / 2} ${back(BAND / 2)} Z`);
  part('stitch-top').setAttribute('d', wave(-BAND / 2 + STITCH, STITCH));
  part('stitch-foot').setAttribute('d', wave(BAND / 2 - STITCH, STITCH));
  part('line').setAttribute('d', wave(BASELINE));
  for (const [side, edge, y] of [[-1, left, yLeft], [1, left + long, yRight]] as const) {
    const which = side < 0 ? 'left' : 'right';
    const inner = edge - side * FOLD;
    const end = inner + side * TAIL;
    const [top, foot] = [y + DROP - BAND / 2, y + DROP + BAND / 2];
    part(`tail-${which}`).setAttribute(
      'd',
      `M ${inner} ${top} Q ${(inner + end) / 2} ${top + SAG}, ${end} ${top - 4} L ${end - side * NOTCH} ${(top + foot) / 2 + 2} L ${end} ${foot + 4} Q ${(inner + end) / 2} ${foot + SAG}, ${inner} ${foot} Z`,
    );
    // The fold that joins the band's corner to the tail behind it.
    part(`fold-${which}`).setAttribute('d', `M ${edge} ${y + BAND / 2} L ${inner} ${y + BAND / 2} L ${inner} ${foot} Z`);
  }
  const [across, tall] = [long + left * 2, middle + SWING / 4 + DROP + BAND / 2 + SAG + AIR];
  drawing.setAttribute('viewBox', `0 0 ${across} ${tall}`);
  drawing.setAttribute('width', `${across / 100}em`);
  drawing.setAttribute('height', `${tall / 100}em`);
}
