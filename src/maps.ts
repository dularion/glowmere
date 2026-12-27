import { WORLD_RADIUS, zoneAt, zoneDisc, type ZoneId } from '../shared/protocol.ts';
import { LANDS, landChart } from './lands.ts';
import { tr } from './lang.ts';
import { CAMPS, type Foe } from './combat.ts';
import type { Target } from './village.ts';
import { grassTexture, stoneTexture } from './textures.ts';
import { CAVE, ELDERS, HALLS, POND, WAYS } from './world.ts';

/**
 * The round minimap and the big map. Both draw the same picture of the Dawnglade; what the player
 * has not walked near yet stays covered, and named places are discovered by reaching them.
 */

const EXTENT = WORLD_RADIUS + 6;
const CELLS = 96;
const SIGHT = 18;

/** How many metres the minimap shows to each side, from closest to widest. */
const SPANS = [18, 32, 56, 95];
const SPAN_KEY = 'glimmerholt.minimap';

const PLACES: { name: string; x: number; z: number; reach: number }[] = [
  { name: 'The Stone Ring', x: 0, z: 0, reach: 8 },
  { name: 'Stillwater Pond', x: POND.x, z: POND.z, reach: 10 },
  { name: "Keeper's Hall", x: HALLS[0].x, z: HALLS[0].z, reach: 8 },
  { name: "Lampwright's Hall", x: HALLS[1].x, z: HALLS[1].z, reach: 8 },
  { name: 'Willowpan Kitchen', x: HALLS[2].x, z: HALLS[2].z, reach: 7 },
  { name: 'The South Way', x: 0, z: 44, reach: 8 },
  { name: 'The Pond Way', x: -30, z: 18, reach: 8 },
  { name: 'The Gloom Cave', x: CAVE.x, z: CAVE.z, reach: 12 },
  { name: 'The North Elder', x: ELDERS[1].x, z: ELDERS[1].z, reach: 9 },
  ...CAMPS.filter((camp) => !camp.inside).map((camp) => ({ name: camp.name, x: camp.x, z: camp.z, reach: 12 })),
];
const DISCOVERY_XP = 15;

export interface MapsHost {
  name: string;
  me: { x: number; z: number; ry: number };
  foes: Foe[];
  targets: Target[];
  /** The area the player is in: each has a map of its own. */
  zone(): ZoneId;
  /** The other players, each with the hue of their party frame. */
  others(): { x: number; z: number; hue: number; friend: boolean }[];
  /** Where the running quests want the player to go: the quest's number in the list, a spot, and whether it is ready to hand in. */
  objectives(): { n: number; x: number; z: number; ready: boolean }[];
  toast(text: string): void;
  gain(xp: number): void;
}

export interface Maps {
  update(): void;
  toggleBig(): void;
  /** Closes the big map. True when it was open. */
  closeBig(): boolean;
}

export function buildMaps(host: MapsHost): Maps {
  const mini = document.getElementById('minimap') as HTMLCanvasElement;
  const big = document.getElementById('bigmap-canvas') as HTMLCanvasElement;
  const panel = document.getElementById('bigmap') as HTMLElement;
  const key = `glimmerholt.map.${host.name}`;

  let seen = new Uint8Array(CELLS * CELLS);
  let found = new Set<string>();
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as { seen?: string; found?: string[] } | null;
    if (saved?.seen?.length === CELLS * CELLS) seen = Uint8Array.from(saved.seen, (c) => (c === '1' ? 1 : 0));
    if (Array.isArray(saved?.found)) found = new Set(saved.found.filter((name) => PLACES.some((p) => p.name === name)));
  } catch {
    // unreadable map: start covered
  }
  const save = (): void => localStorage.setItem(key, JSON.stringify({ seen: Array.from(seen).join(''), found: [...found] }));

  const cellSize = (EXTENT * 2) / CELLS;
  let lastCell = -1;

  /** Uncovers the cells around the player and finds places. Returns whether anything changed. */
  // Inside the cave the map grows chamber by chamber: a chamber is drawn once the player has stood in it.
  const chambers = new Map<ZoneId, Set<string>>();
  const roomsKey = (zone: ZoneId): string => (zone === 'cave' ? `glimmerholt.den.${host.name}` : `glimmerholt.rooms.${zone}.${host.name}`);
  const roomsOf = (zone: ZoneId): Set<string> => {
    let rooms = chambers.get(zone);
    if (!rooms) {
      rooms = new Set<string>(JSON.parse(localStorage.getItem(roomsKey(zone)) ?? '[]') as string[]);
      chambers.set(zone, rooms);
    }
    return rooms;
  };
  /** A warren's map: the tunnels and chambers found so far, and the way out. */
  function warrenLand(pen: CanvasRenderingContext2D, zone: ZoneId): void {
    const warren = LANDS[zone].warren;
    if (!warren) return;
    const rooms = roomsOf(zone);
    const [tunnelInk, roomInk] = LANDS[zone].ink ?? ['#3d4a4d', '#4a595d'];
    pen.lineCap = 'round';
    for (const [from, to] of warren.tunnels) {
      if (!rooms.has(from) && !rooms.has(to)) continue;
      const a = warren.rooms.find((r) => r.id === from);
      const b = warren.rooms.find((r) => r.id === to);
      if (!a || !b) continue;
      pen.beginPath();
      pen.moveTo(a.x, a.z);
      pen.lineTo(b.x, b.z);
      pen.strokeStyle = tunnelInk;
      pen.lineWidth = 6.2;
      pen.stroke();
    }
    for (const room of warren.rooms) {
      if (!rooms.has(room.id)) continue;
      pen.beginPath();
      pen.arc(room.x, room.z, room.r, 0, Math.PI * 2);
      pen.fillStyle = roomInk;
      pen.fill();
    }
    // The way out, as a pale mark.
    if (rooms.has(warren.rooms[0].id)) {
      pen.beginPath();
      pen.arc(warren.exit[0], warren.exit[1] + 1, 2.2, 0, Math.PI * 2);
      pen.fillStyle = '#9fd0d6';
      pen.fill();
    }
  }
  /** An open land's map: meadow, water, ways, squares and the roofs of its buildings. It is known from the start. */
  function openLand(pen: CanvasRenderingContext2D, zone: ZoneId): void {
    const chart = landChart(zone);
    if (!chart) return;
    const disc = zoneDisc(zone);
    pen.beginPath();
    pen.arc(disc.x, disc.z, disc.r + 4, 0, Math.PI * 2);
    pen.fillStyle = '#2f6a4a';
    pen.fill();
    for (const water of chart.waters) {
      pen.beginPath();
      pen.arc(water.x, water.z, water.r, 0, Math.PI * 2);
      pen.fillStyle = '#3f7f90';
      pen.fill();
    }
    pen.lineCap = 'round';
    for (const [colour, width] of [['#6f6248', 5], ['#c9b48a', 3.4]] as const) {
      for (const [ax, az, bx, bz] of chart.ways) {
        pen.beginPath();
        pen.moveTo(ax, az);
        pen.lineTo(bx, bz);
        pen.strokeStyle = colour;
        pen.lineWidth = width;
        pen.stroke();
      }
    }
    for (const square of chart.squares) {
      pen.beginPath();
      pen.arc(square.x, square.z, square.r, 0, Math.PI * 2);
      pen.fillStyle = '#c9c2ae';
      pen.fill();
    }
    for (const place of chart.places) {
      pen.beginPath();
      pen.arc(place.x, place.z, place.r * 1.25, 0, Math.PI * 2);
      pen.fillStyle = '#1c1612';
      pen.fill();
      pen.beginPath();
      pen.arc(place.x, place.z, place.r * 1.05, 0, Math.PI * 2);
      pen.fillStyle = place.roof;
      pen.fill();
    }
  }
  /** Draws the land of an area, whatever kind it is. */
  function landOf(pen: CanvasRenderingContext2D, zone: ZoneId): void {
    if (zone === 'glade') land(pen);
    else if (LANDS[zone].warren) warrenLand(pen, zone);
    else openLand(pen, zone);
  }

  function explore(): boolean {
    const { x, z } = host.me;
    const zone = host.zone();
    const warren = LANDS[zone].warren;
    if (warren) {
      // Inside a warren the map grows chamber by chamber: a chamber is drawn once the player has stood in it.
      const room = warren.roomAt(x, z);
      const rooms = roomsOf(zone);
      if (!room || rooms.has(room.id)) return false;
      rooms.add(room.id);
      localStorage.setItem(roomsKey(zone), JSON.stringify([...rooms]));
      return true;
    }
    if (zone !== 'glade') return false;
    const here = Math.floor((x + EXTENT) / cellSize) + Math.floor((z + EXTENT) / cellSize) * CELLS;
    if (here === lastCell) return false;
    lastCell = here;
    let changed = false;
    for (let cz = 0; cz < CELLS; cz++) {
      for (let cx = 0; cx < CELLS; cx++) {
        const wx = -EXTENT + (cx + 0.5) * cellSize;
        const wz = -EXTENT + (cz + 0.5) * cellSize;
        if (!seen[cx + cz * CELLS] && Math.hypot(wx - x, wz - z) < SIGHT) {
          seen[cx + cz * CELLS] = 1;
          changed = true;
        }
      }
    }
    for (const place of PLACES) {
      if (found.has(place.name) || Math.hypot(place.x - x, place.z - z) > place.reach) continue;
      found.add(place.name);
      changed = true;
      host.toast(`Discovered: ${place.name}  +${DISCOVERY_XP} XP`);
      host.gain(DISCOVERY_XP);
    }
    if (changed) {
      drawCover();
      save();
    }
    return changed;
  }

  // What has not been seen lies under a soft cover: one pixel per cell, stretched smoothly over the land.
  const cover = document.createElement('canvas');
  cover.width = cover.height = CELLS;
  function drawCover(): void {
    const pen = cover.getContext('2d');
    if (!pen) return;
    const image = pen.createImageData(CELLS, CELLS);
    for (let i = 0; i < seen.length; i++) image.data.set([7, 20, 26, seen[i] ? 0 : 255], i * 4);
    pen.putImageData(image, 0, 0);
  }
  drawCover();

  // The map is painted with the land's own textures: the brushed grass of the ground and the mottled
  // stone of the ways. They are laid over the colours, so the map reads as the glade seen from above.
  const grassTile = grassTexture().image as HTMLCanvasElement;
  const stoneTile = stoneTexture().image as HTMLCanvasElement;
  function brushed(pen: CanvasRenderingContext2D, tile: HTMLCanvasElement, metres: number): CanvasPattern | string {
    const pattern = pen.createPattern(tile, 'repeat');
    if (!pattern) return 'rgba(0, 0, 0, 0)';
    pattern.setTransform(new DOMMatrix().scale(metres / tile.width));
    return pattern;
  }

  /** Draws the glade in world metres; the caller has already set scale and origin. */
  function land(pen: CanvasRenderingContext2D): void {
    const disc = (x: number, z: number, r: number, fill: string | CanvasGradient | CanvasPattern): void => {
      pen.beginPath();
      pen.arc(x, z, r, 0, Math.PI * 2);
      pen.fillStyle = fill;
      pen.fill();
    };

    // Forest floor, then the lighter meadow of the clearing fading out into it.
    disc(0, 0, EXTENT, '#1d4638');
    const meadow = pen.createRadialGradient(0, 0, 6, 0, 0, 27);
    meadow.addColorStop(0, '#5f9a68');
    meadow.addColorStop(0.75, '#3f7d5a');
    meadow.addColorStop(1, 'rgba(29, 70, 56, 0)');
    disc(0, 0, 27, meadow);
    pen.globalCompositeOperation = 'multiply';
    disc(0, 0, EXTENT, brushed(pen, grassTile, 14));
    pen.globalCompositeOperation = 'source-over';

    // The pond: a pale shore, deep water, a lighter shallow patch.
    disc(POND.x, POND.z, POND.r + 1.1, '#7fa08a');
    const water = pen.createRadialGradient(POND.x - 1.5, POND.z - 1.5, 1, POND.x, POND.z, POND.r);
    water.addColorStop(0, '#4fa9a6');
    water.addColorStop(1, '#236f78');
    disc(POND.x, POND.z, POND.r, water);

    // Cobbled ways: a dark edge under a pale middle.
    pen.lineCap = 'round';
    for (const [colour, width] of [['#5c574c', 3.2], ['#c9c0ac', 2]] as const) {
      pen.strokeStyle = colour;
      pen.lineWidth = width;
      for (const [ax, az, bx, bz] of WAYS) {
        pen.beginPath();
        pen.moveTo(ax, az);
        pen.lineTo(bx, bz);
        pen.stroke();
      }
    }

    pen.globalCompositeOperation = 'multiply';
    pen.strokeStyle = brushed(pen, stoneTile, 7);
    pen.lineWidth = 3.2;
    for (const [ax, az, bx, bz] of WAYS) {
      pen.beginPath();
      pen.moveTo(ax, az);
      pen.lineTo(bx, bz);
      pen.stroke();
    }
    pen.globalCompositeOperation = 'source-over';

    // The stone ring on its patch of bare earth.
    const earth = pen.createRadialGradient(0, 0, 2, 0, 0, 8.5);
    earth.addColorStop(0, '#b79c6a');
    earth.addColorStop(1, '#8f7a52');
    disc(0, 0, 8.5, earth);
    pen.globalCompositeOperation = 'multiply';
    disc(0, 0, 8.5, brushed(pen, stoneTile, 9));
    pen.globalCompositeOperation = 'source-over';
    // The standing stones are plain grey marks; nothing on the map glows except what a quest points at.
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.3;
      disc(Math.sin(a) * 6.4, Math.cos(a) * 6.4, 0.85, '#59636a');
    }

    // No trees on the map: it shows the land, the ways, the water and the halls, and what a quest points at.

    // The halls from above: stone terrace, gold eave, scaled teal roof, the gem on the spire.
    for (const hall of HALLS) {
      disc(hall.x + 0.6, hall.z + 0.8, hall.r * 1.75, 'rgba(8, 24, 20, 0.45)');
      disc(hall.x, hall.z, hall.r * 1.75, '#a9aeb0');
      disc(hall.x, hall.z, hall.r * 1.3, '#8f7c52');
      const roof = pen.createRadialGradient(hall.x - hall.r * 0.3, hall.z - hall.r * 0.3, 0.2, hall.x, hall.z, hall.r * 1.15);
      roof.addColorStop(0, '#4f9a92');
      roof.addColorStop(1, '#2a6a68');
      disc(hall.x, hall.z, hall.r * 1.15, roof);
    }

    pen.imageSmoothingEnabled = true;
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(cover, -EXTENT, -EXTENT, EXTENT * 2, EXTENT * 2);
  }

  /** `reach` is how far the map shows around the player; what lies further is marked at the rim, in its direction. */
  function marks(pen: CanvasRenderingContext2D, unit: number, withFoes: boolean, reach: number): void {
    const dot = (x: number, z: number, r: number, fill: string): void => {
      pen.beginPath();
      pen.arc(x, z, r, 0, Math.PI * 2);
      pen.fillStyle = fill;
      pen.strokeStyle = '#0c1a1e';
      pen.lineWidth = unit * 1.3;
      pen.fill();
      pen.stroke();
    };
    /** A golden sign, upright whatever the map's scale: `?` for a new quest, `!` for one to hand in. */
    const sign = (x: number, z: number, glyph: string, silver: boolean): void => {
      pen.save();
      pen.translate(x, z);
      pen.scale(unit, unit);
      pen.font = "700 26px 'Cormorant Garamond', Georgia, serif";
      pen.textAlign = 'center';
      pen.textBaseline = 'middle';
      pen.lineWidth = 5;
      pen.lineJoin = 'round';
      pen.strokeStyle = silver ? '#20262c' : '#3a2400';
      pen.strokeText(glyph, 0, 0);
      pen.fillStyle = silver ? '#d3dbe2' : '#ffd23a';
      pen.fillText(glyph, 0, 0);
      pen.restore();
    };
    const here = host.zone();
    for (const target of host.targets) {
      if (target.npc && zoneAt(target.x) === here) {
        if (target.marked) sign(target.x, target.z, target.marked === 'turnIn' ? '!' : '?', target.marked === 'waiting');
        else dot(target.x, target.z, unit * 2.2, '#b9b3a3');
      }
      // Things a quest wants are not drawn one by one; the numbered badge says where to look.
    }
    if (withFoes) for (const foe of host.foes) if (foe.mood !== 'gone' && zoneAt(foe.x) === here) dot(foe.x, foe.z, unit * 2.4, '#b8584a');
    const { x, z, ry } = host.me;
    // The other players, in the colour of their party frame. Someone further away than the map shows
    // sits at its rim, in their direction.
    for (const other of host.others()) {
      if (zoneAt(other.x) !== here) continue;
      // Someone who is not in the party is a small grey dot, and only while they are in view.
      if (!other.friend) {
        if (Math.hypot(other.x - x, other.z - z) <= reach) dot(other.x, other.z, unit * 2.6, '#aab4b8');
        continue;
      }
      const away = Math.hypot(other.x - x, other.z - z);
      const pull = away > reach ? reach / away : 1;
      const ox = x + (other.x - x) * pull;
      const oz = z + (other.z - z) * pull;
      // Big enough to find at a glance: a dark rim, a white ring, the friend's colour in the middle.
      dot(ox, oz, unit * 9, '#0c1a1e');
      dot(ox, oz, unit * 7.6, '#ffffff');
      dot(ox, oz, unit * 5.4, `hsl(${other.hue} 90% 60%)`);
    }
    // Where to go for each running quest: a round badge with the quest's number from the list.
    for (const goal of host.objectives()) {
      // Inside the cave a badge only shows in a chamber the player has found: the rest has to be explored.
      const warren = LANDS[here].warren;
      if (warren && !roomsOf(here).has(warren.roomAt(goal.x, goal.z)?.id ?? warren.rooms[0].id)) continue;
      let gx = goal.x;
      let gz = goal.z;
      const away = Math.hypot(gx - x, gz - z);
      if (away > reach) {
        gx = x + ((gx - x) / away) * reach;
        gz = z + ((gz - z) / away) * reach;
      }
      // A quest that is ready to hand in shows as the golden `!`, also at the map's edge while its taker is far away.
      if (goal.ready) {
        sign(gx, gz, '!', false);
        continue;
      }
      pen.save();
      pen.translate(gx, gz);
      pen.scale(unit, unit);
      pen.beginPath();
      pen.arc(0, 0, 9, 0, Math.PI * 2);
      pen.fillStyle = '#7ff0dc';
      pen.strokeStyle = '#0c1a1e';
      pen.lineWidth = 2;
      pen.fill();
      pen.stroke();
      pen.font = "700 13px 'Cormorant Garamond', Georgia, serif";
      pen.textAlign = 'center';
      pen.textBaseline = 'middle';
      pen.fillStyle = '#10201c';
      pen.fillText(String(goal.n), 0, 1);
      pen.restore();
    }
    pen.save();
    pen.translate(x, z);
    pen.rotate(-ry + Math.PI);
    pen.beginPath();
    pen.moveTo(0, -unit * 9);
    pen.lineTo(unit * 6, unit * 6.5);
    pen.lineTo(0, unit * 3);
    pen.lineTo(-unit * 6, unit * 6.5);
    pen.closePath();
    pen.fillStyle = '#ffffff';
    pen.strokeStyle = '#0c1a1e';
    pen.lineWidth = unit * 1.6;
    pen.lineJoin = 'round';
    pen.fill();
    pen.stroke();
    pen.restore();
  }

  // The minimap zooms in steps, with its two buttons or the wheel over it; the step is remembered on this device.
  let span = Math.min(Math.max(Number(localStorage.getItem(SPAN_KEY) ?? 1) || 0, 0), SPANS.length - 1);
  const zoom = (by: number): void => {
    span = Math.min(Math.max(span + by, 0), SPANS.length - 1);
    localStorage.setItem(SPAN_KEY, String(span));
    drawMini();
  };
  document.getElementById('minimap-in')?.addEventListener('click', () => zoom(-1));
  document.getElementById('minimap-out')?.addEventListener('click', () => zoom(1));
  mini.addEventListener('wheel', (event) => {
    event.preventDefault();
    zoom(Math.sign(event.deltaY));
  });

  function drawMini(): void {
    const pen = mini.getContext('2d');
    if (!pen) return;
    const size = mini.width;
    const scale = size / (SPANS[span] * 2);
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, size, size);
    pen.save();
    pen.beginPath();
    pen.arc(size / 2, size / 2, size / 2 - 2, 0, Math.PI * 2);
    pen.clip();
    pen.fillStyle = '#0a1a20';
    pen.fillRect(0, 0, size, size);
    pen.translate(size / 2, size / 2);
    pen.scale(scale, scale);
    pen.translate(-host.me.x, -host.me.z);
    landOf(pen, host.zone());
    marks(pen, 1 / scale, true, SPANS[span] * 0.875);
    pen.restore();
    // A soft shade towards the rim, then the frame: dark ring, gold ring, a small N at the top.
    const shade = pen.createRadialGradient(size / 2, size / 2, size * 0.3, size / 2, size / 2, size / 2);
    shade.addColorStop(0, 'rgba(6, 16, 20, 0)');
    shade.addColorStop(1, 'rgba(6, 16, 20, 0.55)');
    pen.fillStyle = shade;
    pen.beginPath();
    pen.arc(size / 2, size / 2, size / 2 - 2, 0, Math.PI * 2);
    pen.fill();
    for (const [colour, width, inset] of [['#10181c', 7, 4], ['#c9a25a', 3, 3], ['#ffe3a3', 1, 2]] as const) {
      pen.beginPath();
      pen.arc(size / 2, size / 2, size / 2 - inset, 0, Math.PI * 2);
      pen.strokeStyle = colour;
      pen.lineWidth = width;
      pen.stroke();
    }
    pen.font = "700 15px 'Cormorant Garamond', Georgia, serif";
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.lineWidth = 4;
    pen.strokeStyle = '#10181c';
    pen.strokeText('N', size / 2, 15);
    pen.fillStyle = '#ffe3a3';
    pen.fillText('N', size / 2, 15);
  }

  /** Writes an area's name into its map like on an old chart: spaced, slanted, in faded ink. */
  function inked(pen: CanvasRenderingContext2D, size: number, name: string, y: number): void {
    pen.save();
    pen.font = `italic 600 ${Math.round(size * 0.04)}px 'Cormorant Garamond', Georgia, serif`;
    pen.textAlign = 'center';
    pen.letterSpacing = `${Math.round(size * 0.012)}px`;
    pen.fillStyle = 'rgba(232, 222, 190, 0.34)';
    pen.fillText(tr(name), size / 2, y);
    pen.restore();
  }

  function drawBig(): void {
    const pen = big.getContext('2d');
    if (!pen) return;
    const size = big.width;
    const zone = host.zone();
    const disc = zoneDisc(zone);
    const inside = zone !== 'glade';
    // A small inside, such as an inn, fills the sheet as a wide one does.
    const scale = size / ((inside ? (LANDS[zone].warren?.r ?? disc.r) + 8 : EXTENT) * 2);
    const title = panel.querySelector('.panel-title');
    if (title) title.textContent = tr(LANDS[zone].name);
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.fillStyle = LANDS[zone].ink?.[2] ?? '#0a1a20';
    pen.fillRect(0, 0, size, size);
    pen.save();
    pen.translate(size / 2, size / 2);
    pen.scale(scale, scale);
    if (inside) {
      // Every other area has a map of its own, centred on its middle.
      pen.translate(-disc.x, -disc.z);
      landOf(pen, zone);
      marks(pen, 1 / scale, false, Infinity);
      pen.restore();
      if (!LANDS[zone].warren) inked(pen, size, LANDS[zone].name, size * 0.2);
      return;
    }
    land(pen);
    pen.restore();
    // The village's name is written into the map like on an old chart: spaced, slanted, in faded ink, under
    // everything that is marked. No other place carries a name; only what a quest points at stands out.
    inked(pen, size, 'The Dawnglade', size / 2 - 54 * scale);
    pen.save();
    pen.translate(size / 2, size / 2);
    pen.scale(scale, scale);
    marks(pen, 1 / scale, false, Infinity);
    pen.restore();
  }

  mini.hidden = false;
  const zoomButtons = document.getElementById('minimap-zoom');
  if (zoomButtons) zoomButtons.hidden = false;
  explore();
  let frame = 0;
  return {
    update() {
      const changed = explore();
      // The minimap follows the player; a few redraws a second are enough.
      if (frame++ % 6 === 0 || changed) drawMini();
      if (!panel.hidden && (frame % 12 === 0 || changed)) drawBig();
    },
    toggleBig() {
      panel.hidden = !panel.hidden;
      if (!panel.hidden) drawBig();
    },
    closeBig() {
      const open = !panel.hidden;
      panel.hidden = true;
      return open;
    },
  };
}
