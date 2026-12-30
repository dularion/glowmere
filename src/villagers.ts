import * as T from 'three';
import { choices, type Look } from '../shared/protocol.ts';
import { ranger } from './ranger.ts';
import { attireOf, clothe, type Slot } from './bag.ts';
import { batch, sweep } from './sculpt.ts';
import type { NpcId } from './quests.ts';

// Presets refer to the creator's actual options, so reordering swatches won't
// change a villager's identity. Only the player protocol needs numeric indices.
type Preset = { [K in Exclude<keyof Look, 'calling' | 'beard' | 'folk' | 'face' | 'brow'>]: (typeof choices)[K][number] };
/** `face` is which of the people's eight faces they have (`FACES` in src/portrait.ts), counted from nought. */
function preset(values: Preset, beard: (typeof choices)['beard'][number] = 'None', folk: (typeof choices.folk)[number] = 'Elf', face = 0): Look {
  const look = { calling: 0, brow: 0, folk: choices.folk.indexOf(folk), beard: choices.beard.indexOf(beard), face } as Look;
  for (const key of Object.keys(values) as (keyof Preset)[]) {
    const options: readonly string[] = choices[key];
    look[key] = options.indexOf(values[key]);
  }
  return look;
}

// Five of Pirate Cove's people go in the pirates' outfits (`worn`: items of src/bag.ts by slot): the harbourmaster in
// the captain's coat and hat, the gunner with a patch over his eye and a saber, the lookout in the hat that has both,
// the cook as a deckhand in a hooped shirt and head cloth, the beachcomber in the dark Blackwater vest.
/** What the people of a land under snow wear: a jerkin over long hide leggings, boots and a hooded cloak. */
const WINTER: Partial<Record<Slot, string>> = { tunic: 'leather-jerkin', leggings: 'hide-leggings', boots: 'leather-boots', mantle: 'hooded-cloak' };

export const villagers = {
  nell: { height: 0.97, offset: 1.2, look: preset({body:'Female', style:'High knot', hair:'#ac5831', skin:'#f0c4a0', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#566227'}, 'None', 'Human') },
  orren: { height: 1.07, offset: 3.8, look: preset({body:'Male', style:'Windswept', hair:'#e9e3fa', skin:'#975c46', gaze:'Ice', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#84572b'}, 'Full', 'Human') },
  tilda: { height: 1.04, offset: 5.6, look: preset({body:'Female', style:'War braids', hair:'#202038', skin:'#cc8b6a', gaze:'Ice', mark:'Rain', dye:'#184540', outfit:'Robe', tunic:'#344691'}, 'None', 'Human') },
  iven: { height: 1.08, offset: 2.4, look: preset({body:'Male', style:'Mane', hair:'#e2ad58', skin:'#b99a6a', gaze:'Pearl', mark:'Ivy', dye:'#288050', outfit:'Robe', tunic:'#793d87'}, 'Braided') },
  sorrel: { height: 0.99, offset: 6.7, look: preset({body:'Female', style:'Ponytail', hair:'#903838', skin:'#d8cbe4', gaze:'Amber', mark:'Wing', dye:'#f2f0ea', outfit:'Robe', tunic:'#126963'}) },
  // The teachers of the trades that came on 2026-12-29.
  vesper: { height: 1.05, offset: 2.9, look: preset({body:'Female', style:'Riverfall', hair:'#e9e3fa', skin:'#d8cbe4', gaze:'Ice', mark:'Rain', dye:'#583887', outfit:'Robe', tunic:'#793d87'}) },
  tamsin: { height: 0.96, offset: 5.1, look: preset({body:'Female', style:'Topknot', hair:'#ac5831', skin:'#f0c4a0', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#84572b'}, 'None', 'Human') },
  corin: { height: 1.03, offset: 1.7, look: preset({body:'Male', style:'Swept crest', hair:'#202038', skin:'#b99a6a', gaze:'Pearl', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#344691'}, 'Short') },
  maud: { height: 1.0, offset: 4.4, look: preset({body:'Female', style:'High knot', hair:'#e2ad58', skin:'#cc8b6a', gaze:'Amber', mark:'None', dye:'#f2f0ea', outfit:'Robe', tunic:'#ece1c3'}, 'None', 'Human') },
  // The teachers of the callings' own lines, and the people of Pirate Cove, who are humans and mostly in trousers (2026-12-29).
  orrin: { height: 1.06, offset: 2.2, look: preset({body:'Male', style:'Ponytail', hair:'#e9e3fa', skin:'#d8cbe4', gaze:'Ice', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#29303c'}, 'Short') },
  brannoch: { height: 1.1, offset: 4.1, look: { ...preset({body:'Male', style:'War braids', hair:'#ac5831', skin:'#cc8b6a', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#84572b'}, 'Full'), calling: 1 } },
  nix: { height: 0.98, offset: 5.9, look: { ...preset({body:'Female', style:'Twins', hair:'#075c71', skin:'#b7c4ae', gaze:'Amber', mark:'Wing', dye:'#184540', outfit:'Robe', tunic:'#29303c'}), calling: 3 } },
  kett: { height: 1.04, offset: 1.4, look: { ...preset({body:'Female', style:'War braids', hair:'#202038', skin:'#975c46', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#344691'}, 'None', 'Human'), calling: 1 } },
  ondra: { height: 1.02, offset: 3.3, look: preset({body:'Female', style:'High knot', hair:'#e9e3fa', skin:'#cc8b6a', gaze:'Ice', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#29303c'}, 'None', 'Human'), worn: { tunic: 'captain-coat', circlet: 'tricorn-hat', sash: 'corsair-sash', boots: 'tidewalker-boots' } },
  grizel: { height: 1.08, offset: 6.2, look: preset({body:'Female', style:'Mane', hair:'#903838', skin:'#f0c4a0', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#95354a'}, 'None', 'Human') },
  sibbet: { height: 1.03, offset: 0.8, look: { ...preset({body:'Male', style:'Topknot', hair:'#202038', skin:'#b99a6a', gaze:'Pearl', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#ece1c3'}, 'Short', 'Human'), calling: 1 }, worn: { tunic: 'deckhand-shirt', circlet: 'deckhand-bandana', leggings: 'deckhand-breeches', sash: 'corsair-sash' } },
  tam: { height: 0.84, offset: 4.9, look: { ...preset({body:'Female', style:'Bob', hair:'#e2ad58', skin:'#f0c4a0', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#566227'}, 'None', 'Human'), calling: 3 }, worn: { tunic: 'blackwater-vest', circlet: 'blackwater-bandana', leggings: 'blackwater-breeches' } },
  ansel: { height: 1.05, offset: 2.7, look: preset({body:'Male', style:'Windswept', hair:'#e9e3fa', skin:'#f0c4a0', gaze:'Ice', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#344691'}, 'Long', 'Human') },
  liss: { height: 1.0, offset: 5.3, look: preset({body:'Female', style:'Ponytail', hair:'#ac5831', skin:'#f3e6d4', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#126963'}, 'None', 'Human') },
  maro: { height: 1.01, offset: 3.9, look: preset({body:'Male', style:'Mane', hair:'#e9e3fa', skin:'#975c46', gaze:'Pearl', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#793d87'}, 'Full', 'Human') },
  juna: { height: 0.99, offset: 1.9, look: preset({body:'Female', style:'Riverfall', hair:'#e9e3fa', skin:'#57353c', gaze:'Pearl', mark:'Ivy', dye:'#184540', outfit:'Robe', tunic:'#ece1c3'}, 'None', 'Human') },
  rook: { height: 1.07, offset: 6.6, look: { ...preset({body:'Male', style:'Swept crest', hair:'#202038', skin:'#cc8b6a', gaze:'Ice', mark:'Thorn', dye:'#184540', outfit:'Robe', tunic:'#29303c'}, 'Short', 'Human'), calling: 3 }, worn: { circlet: 'corsair-hat', leggings: 'striped-breeches', sash: 'corsair-sash' } },
  dorro: { height: 1.0, offset: 0.4, look: { ...preset({body:'Male', style:'Topknot', hair:'#ac5831', skin:'#f0c4a0', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#84572b'}, 'Braided', 'Human'), calling: 1 }, worn: { tunic: 'buccaneer-coat', circlet: 'eye-patch', leggings: 'striped-breeches', boots: 'leather-boots', weapon: 'boarding-saber' } },
  nem: { height: 1.01, offset: 4.6, look: { ...preset({body:'Female', style:'Bob', hair:'#202038', skin:'#b99a6a', gaze:'Ice', mark:'Rain', dye:'#184540', outfit:'Robe', tunic:'#126963'}, 'None', 'Human'), calling: 3 } },
  brisa: { height: 1.0, offset: 2.5, look: preset({body:'Female', style:'Knot and braids', hair:'#e2ad58', skin:'#f3e6d4', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#566227'}, 'None', 'Human') },
  maren: {
    height: 1.12, offset: 0.6,
    look: preset({body:'Female', style:'Ponytail', hair:'#903838', skin:'#f0c4a0',
      gaze:'Pearl', mark:'Thorn', dye:'#184540', outfit:'Robe', tunic:'#ece1c3'}),
  },
  tavik: {
    height: 1.08, offset: 2.2,
    look: preset({body:'Male', style:'High knot', hair:'#e9e3fa', skin:'#975c46',
      gaze:'Ice', mark:'Rain', dye:'#184540', outfit:'Robe', tunic:'#84572b'}, 'Full'),
  },
  odra: {
    height: .98, offset: 3.5,
    look: preset({body:'Female', style:'High knot', hair:'#ac5831', skin:'#cc8b6a',
      gaze:'Amber', mark:'None', dye:'#288050', outfit:'Robe', tunic:'#566227'}),
  },
  pell: {
    height: 1.02, offset: 4.1,
    look: preset({body:'Male', style:'Windswept', hair:'#202038', skin:'#b99a6a',
      gaze:'Pearl', mark:'Wing', dye:'#583887', outfit:'Robe', tunic:'#793d87'}),
  },
  // The people of Wheelbrook in the Sheaflands: humans, in the plain colours of farm country. Maerwen is an elf.
  hob: { height: 1.03, offset: 0.7, look: preset({body:'Male', style:'Ponytail', hair:'#ac5831', skin:'#cc8b6a', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#84572b'}, 'Short', 'Human') },
  aldith: { height: 1.0, offset: 2.3, look: preset({body:'Female', style:'High knot', hair:'#e6e2da', skin:'#f0c4a0', gaze:'Ice', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#344691'}, 'None', 'Human') },
  osmund: { height: 1.09, offset: 3.1, look: preset({body:'Male', style:'Bob', hair:'#e2ad58', skin:'#f0c4a0', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#ece1c3'}, 'Full', 'Human') },
  hesper: { height: 0.98, offset: 4.4, look: preset({body:'Female', style:'Twins', hair:'#7a5636', skin:'#cc8b6a', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#95354a'}, 'None', 'Human') },
  merrit: { height: 1.01, offset: 5.2, look: preset({body:'Male', style:'Windswept', hair:'#231f1d', skin:'#975c46', gaze:'Pearl', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#566227'}, 'Short', 'Human') },
  edric: { height: 1.06, offset: 1.9, look: preset({body:'Male', style:'Topknot', hair:'#4a3324', skin:'#b99a6a', gaze:'Ice', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#29303c'}, 'Braided', 'Human') },
  wyn: { height: 0.99, offset: 0.2, look: preset({body:'Male', style:'Mane', hair:'#9a9590', skin:'#cc8b6a', gaze:'Pearl', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#84572b'}, 'Long', 'Human') },
  pip: { height: 0.74, offset: 3.6, look: preset({body:'Female', style:'Ponytail', hair:'#e2ad58', skin:'#f3e6d4', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#126963'}, 'None', 'Human') },
  maerwen: { height: 1.02, offset: 2.8, look: preset({body:'Female', style:'Riverfall', hair:'#e9e3fa', skin:'#d8cbe4', gaze:'Pearl', mark:'Ivy', dye:'#f2f0ea', outfit:'Robe', tunic:'#793d87'}) },
  // The people of the Drovers' Road (src/drove.ts): humans, between farm country and the city.
  axletree: { height: 1.0, offset: 1.1, look: preset({body:'Female', style:'Ponytail', hair:'#ac5831', skin:'#cc8b6a', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#84572b'}, 'None', 'Human') },
  pikeward: { height: 1.04, offset: 2.9, look: preset({body:'Male', style:'Bob', hair:'#e6e2da', skin:'#f0c4a0', gaze:'Ice', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#344691'}, 'Short', 'Human') },
  tapwell: { height: 0.99, offset: 4.0, look: preset({body:'Female', style:'High knot', hair:'#231f1d', skin:'#975c46', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#95354a'}, 'None', 'Human') },
  packstaff: { height: 1.02, offset: 0.4, look: preset({body:'Male', style:'Ponytail', hair:'#7a5636', skin:'#cc8b6a', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#566227'}, 'Full', 'Human') },
  dunmow: { height: 1.08, offset: 5.5, look: preset({body:'Male', style:'Windswept', hair:'#b08d5c', skin:'#b99a6a', gaze:'Pearl', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#84572b'}, 'Long', 'Human') },
  ashby: { height: 1.01, offset: 3.3, look: preset({body:'Female', style:'Windswept', hair:'#231f1d', skin:'#b99a6a', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#29303c'}, 'None', 'Human') },
  sedge: { height: 0.95, offset: 2.2, look: preset({body:'Female', style:'High knot', hair:'#e6e2da', skin:'#f0c4a0', gaze:'Pearl', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#126963'}, 'None', 'Human') },
  hewer: { height: 1.11, offset: 1.7, look: preset({body:'Male', style:'Topknot', hair:'#4a3324', skin:'#975c46', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#ece1c3'}, 'Braided', 'Human') },
  // The keeper of the Lantern Spire (src/spirestory.ts).
  longwatch: { height: 0.97, offset: 3.9, look: preset({body:'Female', style:'High knot', hair:'#9a9590', skin:'#cc8b6a', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#29303c'}, 'None', 'Human') },
  garrow: { height: 1.03, offset: 4.7, look: preset({body:'Female', style:'Twins', hair:'#7a5636', skin:'#f0c4a0', gaze:'Ice', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#344691'}, 'None', 'Human') },
  // The Four Banners Camp and the Tangle round it (src/tangle.ts): the compact's people on the mainland. The dwarf
  // and the gnome are the players' figure set shorter and broader, like the envoys below.
  thornbrook: { height: 1.05, offset: 1.9, look: { ...preset({body:'Female', style:'High knot', hair:'#7a5636', skin:'#cc8b6a', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#344691'}, 'None', 'Human'), calling: 1 }, worn: { tunic: 'mail-hauberk', leggings: 'hide-leggings', boots: 'leather-boots', mantle: 'watch-cloak', weapon: 'iron-sword' } },
  dewlight: { height: 1.02, offset: 3.1, look: preset({body:'Female', style:'Riverfall', hair:'#e9e3fa', skin:'#d8cbe4', gaze:'Pearl', mark:'Ivy', dye:'#f2f0ea', outfit:'Robe', tunic:'#126963'}) },
  flintbraid: { height: 0.74, girth: 1.24, offset: 0.7, look: preset({body:'Female', style:'War braids', hair:'#ac5831', skin:'#f0c4a0', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#84572b'}, 'None', 'Human', 3) },
  brassbutton: { height: 0.56, girth: 1.06, offset: 4.4, look: preset({body:'Male', style:'Bob', hair:'#e6e2da', skin:'#f3e6d4', gaze:'Ice', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#126963'}, 'Short', 'Human', 4) },
  saltbread: { height: 1.03, offset: 2.6, look: preset({body:'Male', style:'Ponytail', hair:'#231f1d', skin:'#975c46', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#95354a'}, 'Full', 'Human') },
  finch: { height: 0.98, offset: 5.0, look: preset({body:'Female', style:'Bob', hair:'#b08d5c', skin:'#b99a6a', gaze:'Pearl', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#566227'}, 'None', 'Human') },
  quickbrook: { height: 1.0, offset: 0.9, look: { ...preset({body:'Female', style:'Ponytail', hair:'#231f1d', skin:'#d8cbe4', gaze:'Amber', mark:'Thorn', dye:'#184540', outfit:'Robe', tunic:'#29303c'}), calling: 3 }, worn: { tunic: 'leather-jerkin', leggings: 'hide-leggings', boots: 'leather-boots', mantle: 'hooded-cloak' } },
  // The envoys in Pirate Cove (src/gathering.ts). The dwarf and the gnome are something simple on purpose: a human's
  // look, set shorter and broader by `height` and `girth`. Wat is a farmer of Wheelbrook, Faelan an elf of the glade.
  ottar: { height: 0.74, girth: 1.24, offset: 1.3, look: preset({body:'Male', style:'War braids', hair:'#ac5831', skin:'#f0c4a0', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#84572b'}, 'Braided', 'Human', 5) },
  nettie: { height: 0.56, girth: 1.06, offset: 2.9, look: preset({body:'Female', style:'Twin coils', hair:'#e6e2da', skin:'#f3e6d4', gaze:'Ice', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#126963'}, 'None', 'Human', 2) },
  faelan: { height: 1.03, offset: 4.7, look: preset({body:'Female', style:'Crown braid', hair:'#075c71', skin:'#b7c4ae', gaze:'Amber', mark:'Thorn', dye:'#83af27', outfit:'Robe', tunic:'#344691'}, 'None', 'Elf', 3) },
  barleymow: { height: 1.05, offset: 0.9, look: preset({body:'Male', style:'Crop', hair:'#7a5636', skin:'#cc8b6a', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#566227'}, 'Short', 'Human', 1) },
  // The Whitestair (src/frost.ts): dwarves and gnomes as the envoys are, a human's look set short and broad or small, in winter clothes.
  brunna: { height: 0.74, girth: 1.24, offset: 0.6, look: preset({body:'Female', style:'War braids', hair:'#9a9590', skin:'#f0c4a0', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#95354a'}, 'None', 'Human', 5), worn: { ...WINTER, tunic: 'festival-gown' } },
  sigga: { height: 0.74, girth: 1.24, offset: 2.1, look: preset({body:'Female', style:'High knot', hair:'#ac5831', skin:'#cc8b6a', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#84572b'}, 'None', 'Human', 3), worn: { tunic: 'linen-shirt', leggings: 'hide-leggings', boots: 'leather-boots' } },
  ketil: { height: 0.74, girth: 1.24, offset: 3.4, look: { ...preset({body:'Male', style:'Crop', hair:'#231f1d', skin:'#cc8b6a', gaze:'Ice', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#29303c'}, 'Full', 'Human', 4), calling: 1 }, worn: { tunic: 'leather-jerkin', leggings: 'hide-leggings', boots: 'leather-boots' } },
  marit: { height: 0.74, girth: 1.24, offset: 4.9, look: preset({body:'Female', style:'Ponytail', hair:'#7a5636', skin:'#f0c4a0', gaze:'Pearl', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#566227'}, 'None', 'Human', 2), worn: WINTER },
  tilly: { height: 0.56, girth: 1.06, offset: 1.1, look: preset({body:'Female', style:'Twins', hair:'#e2ad58', skin:'#f3e6d4', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#126963'}, 'None', 'Human', 1), worn: { tunic: 'huntsman-shirt', leggings: 'hide-leggings', boots: 'leather-boots' } },
  wendel: { height: 0.56, girth: 1.06, offset: 2.7, look: preset({body:'Male', style:'High brow', hair:'#e6e2da', skin:'#f3e6d4', gaze:'Ice', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#344691'}, 'Goatee', 'Human', 6), worn: WINTER },
  posy: { height: 0.56, girth: 1.06, offset: 5.5, look: preset({body:'Female', style:'Bob', hair:'#ac5831', skin:'#f0c4a0', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#95354a'}, 'None', 'Human', 2), worn: WINTER },
  hroald: { height: 0.74, girth: 1.24, offset: 0.2, look: { ...preset({body:'Male', style:'Bristle', hair:'#4a3324', skin:'#b99a6a', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#84572b'}, 'Braided', 'Human', 5), calling: 1 }, worn: { tunic: 'mail-hauberk', leggings: 'hide-leggings', boots: 'leather-boots', mantle: 'hooded-cloak' } },
  cobb: { height: 0.56, girth: 1.06, offset: 3.9, look: preset({body:'Male', style:'Short fringe', hair:'#9a9590', skin:'#f3e6d4', gaze:'Pearl', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#29303c'}, 'Sideburns', 'Human', 7), worn: WINTER },
  tove: { height: 0.74, girth: 1.24, offset: 6.1, look: { ...preset({body:'Female', style:'Twins', hair:'#231f1d', skin:'#cc8b6a', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#84572b'}, 'None', 'Human', 1), calling: 1 }, worn: { tunic: 'leather-jerkin', leggings: 'hide-leggings', boots: 'leather-boots' } },
  dagny: { height: 0.74, girth: 1.24, offset: 1.8, look: preset({body:'Female', style:'Mane', hair:'#e6e2da', skin:'#cc8b6a', gaze:'Ice', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#344691'}, 'None', 'Human', 6), worn: WINTER },
  kolli: { height: 0.74, girth: 1.24, offset: 4.3, look: preset({body:'Male', style:'Windswept', hair:'#e6e2da', skin:'#b99a6a', gaze:'Pearl', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#566227'}, 'Long', 'Human', 7), worn: WINTER },
  hallgerd: { height: 0.74, girth: 1.24, offset: 5.0, look: { ...preset({body:'Female', style:'High knot', hair:'#7a5636', skin:'#f0c4a0', gaze:'Ice', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#29303c'}, 'None', 'Human', 4), calling: 1 }, worn: { tunic: 'mail-hauberk', leggings: 'iron-greaves', boots: 'leather-boots', mantle: 'hooded-cloak', circlet: 'iron-helm' } },
  // Staveholt, the palisade village of Vinegloom (src/gloom.ts): woodcutters and people the old road left behind,
  // an elf of the Lantern Isle, a dwarf smith (the players' figure set short and broad, like the envoys below), a child.
  stakewright: { height: 1.04, offset: 2.3, look: { ...preset({body:'Male', style:'Crop', hair:'#9a9590', skin:'#cc8b6a', gaze:'Ice', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#29303c'}, 'Full', 'Human', 6), calling: 1 }, worn: { tunic: 'leather-jerkin', leggings: 'hide-leggings', boots: 'leather-boots', mantle: 'staveholt-cloak', weapon: 'iron-sword' } },
  ladlewell: { height: 0.98, offset: 0.9, look: preset({body:'Female', style:'High knot', hair:'#ac5831', skin:'#f0c4a0', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#84572b'}, 'None', 'Human', 5), worn: { tunic: 'festival-gown' } },
  ashreed: { height: 1.04, offset: 4.1, look: preset({body:'Female', style:'Riverfall', hair:'#e9e3fa', skin:'#d8cbe4', gaze:'Pearl', mark:'Ivy', dye:'#f2f0ea', outfit:'Robe', tunic:'#29303c'}, 'None', 'Elf', 2), worn: { mantle: 'hooded-cloak' } },
  marling: { height: 0.95, offset: 3.3, look: preset({body:'Male', style:'Windswept', hair:'#e6e2da', skin:'#b99a6a', gaze:'Pearl', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#344691'}, 'Long', 'Human', 7), worn: { tunic: 'deckhand-shirt', leggings: 'deckhand-breeches', boots: 'leather-boots', circlet: 'deckhand-bandana' } },
  rivetbrand: { height: 0.74, girth: 1.24, offset: 5.2, look: { ...preset({body:'Female', style:'War braids', hair:'#231f1d', skin:'#cc8b6a', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#29303c'}, 'None', 'Human', 4), calling: 1 }, worn: { tunic: 'leather-jerkin', leggings: 'hide-leggings', boots: 'leather-boots' } },
  bitterroot: { height: 0.99, offset: 1.6, look: preset({body:'Female', style:'Ponytail', hair:'#231f1d', skin:'#975c46', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#566227'}, 'None', 'Human', 6), worn: { tunic: 'linen-shirt', leggings: 'hide-leggings', boots: 'leather-boots' } },
  halfpenny: { height: 1.0, offset: 2.8, look: preset({body:'Male', style:'Bob', hair:'#7a5636', skin:'#f0c4a0', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#84572b'}, 'Goatee', 'Human', 3), worn: { tunic: 'huntsman-shirt', leggings: 'hide-leggings', boots: 'leather-boots' } },
  greyfletch: { height: 1.02, offset: 4.6, look: { ...preset({body:'Female', style:'Ponytail', hair:'#9a9590', skin:'#cc8b6a', gaze:'Ice', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#566227'}, 'None', 'Human', 4), calling: 1 }, worn: { tunic: 'huntsman-shirt', leggings: 'hide-leggings', boots: 'leather-boots', mantle: 'hooded-cloak' } },
  wrenkin: { height: 0.66, offset: 0.4, look: preset({body:'Female', style:'Twins', hair:'#e2ad58', skin:'#f0c4a0', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#95354a'}, 'None', 'Human', 1), worn: { tunic: 'linen-shirt' } },
} satisfies Record<string, {height:number; girth?:number; offset:number; look:Look; worn?:Partial<Record<Slot,string>>}>;

/** Anyone without a preset gets a look of their own, always the same for the same id. */
function lookFor(id:string){
  let seed=0;
  for(const letter of id) seed=(seed*31+letter.charCodeAt(0))%2147483647;
  const rand=()=>((seed=(seed*16807+11)%2147483647)%1000)/1000;
  const look={} as Look;
  // The first six hairstyles are drawn as they always were, and the beard takes no turn in the draw, so that
  // everyone keeps the face they had before the men's styles and beards came.
  const first=seed;
  for(const key of Object.keys(choices) as (keyof Look)[]){
    // Keep the fallback villagers and their random sequence unchanged.
    if(key==='beard'||key==='folk'||key==='brow'||key==='face')continue;
    // Skin and hair are drawn from the tones there were when these people were made: the ones added since for
    // humans come after them and would give everyone else a new face.
    look[key]=Math.floor(rand()*(key==='style'?6:key==='skin'?10:key==='hair'?9:choices[key].length));
  }
  look.brow=0;
  look.folk=0;
  look.face=0;
  // Most men wear a beard, and every third one of the men's hairstyles.
  look.beard=look.body?first%5:0;
  if(look.body&&first%3===0)look.style=6+(first>>3)%3;
  // Townsfolk are dressed: the robe, not the bathing outfit.
  look.outfit=0;
  return {height:.96+rand()*.16, offset:rand()*9, look};
}

function accessory(id: NpcId) {
  const prop = new T.Group();
  const metal = new T.MeshStandardMaterial({color:'#d7ac62',metalness:.4,roughness:.43});
  const wood = new T.MeshStandardMaterial({color:'#96552f'});
  const leather = new T.MeshStandardMaterial({color:'#542c26'});
  function part(geometry:T.BufferGeometry, material:T.Material, y:number) {
    const mesh = new T.Mesh(geometry,material);
    mesh.position.y=y;
    prop.add(mesh);
    return mesh;
  }
  switch(id){
    case 'maren': {
      part(new T.CylinderGeometry(.019,.013,1.83,10),wood,.915);
      for(const y of [.04,1.61,1.74,1.82]) part(new T.CylinderGeometry(.024,.024,.027,10),metal,y);
      for(const s of [-1,1]) {
        part(sweep([[0,0,0,.018],[s*.085,.126,0,.014],[s*.034,.237,0,.008],[0,.283,0,.001]]),metal,1.78);
      }
      const light = new T.MeshStandardMaterial({color:'#f9ba56',emissive:'#ffbc5f',emissiveIntensity:2});
      light.name='glow_staff';
      part(new T.OctahedronGeometry(.052,1),light,1.91).scale.y=1.6;
      break;
    }
    case 'tavik':
      part(new T.TorusGeometry(.025,.006,6,12),metal,-.02);
      part(new T.CylinderGeometry(.032,.044,.09,8),new T.MeshStandardMaterial({color:'#389388'}),-.1);
      part(new T.CylinderGeometry(.02,.057,.032,8),metal,-.045);
      part(new T.CylinderGeometry(.055,.027,.028,8),metal,-.155);
      for(const x of [-.04,.04]) part(new T.CylinderGeometry(.005,.005,.094),metal,-.1).position.x=x;
      break;
    case 'odra':
      part(new T.CylinderGeometry(.01,.012,.245,8),wood,-.022);
      part(new T.SphereGeometry(.033,12,8),wood,.124).scale.set(1,1.48,.44);
      part(new T.CylinderGeometry(.015,.015,.04),metal,0);
      prop.rotation.z=-.42;
      break;
    case 'pell':
      part(new T.SphereGeometry(.076,14,10),leather,-.088).scale.set(1,.97,.56);
      part(new T.CylinderGeometry(.05,.037,.033,10),leather,-.024);
      part(new T.CylinderGeometry(.045,.044,.016,10),metal,-.048);
      part(new T.OctahedronGeometry(.022),metal,-.089).position.z=.043;
      break;
  }
  batch(prop);
  return prop;
}

/** `girth` makes a figure broader or slimmer for its height (the dwarf and the gnome among the envoys); most have none. */
/** What a villager wears, by gear slot (items of src/bag.ts): it shows on them as it does on a player. */
type Worn=Partial<Record<Slot,string>>;
/** A knight of Stagwall's watch in full harness, and the lighter kit of someone who commands or trains. */
const HARNESS:Worn={circlet:'iron-helm',tunic:'iron-cuirass',leggings:'iron-greaves',gloves:'iron-gauntlets',boots:'leather-boots',weapon:'iron-sword',offhand:'warden-shield',mantle:'dusk-mantle'};
/** The same harness under a helm that covers the whole head: the keep's guards wear the great helm, the palace's the visored one. */
const helmed=(helm:string):Worn=>({...HARNESS,circlet:helm});
const HALF_HARNESS:Worn={tunic:'iron-cuirass',leggings:'iron-greaves',gloves:'iron-gauntlets',boots:'leather-boots',weapon:'iron-sword',mantle:'dusk-mantle'};
type Human=Parameters<typeof preset>[0];
/** One of Stagwall's people: human, in the colours people have, in trousers if they bear arms. */
const townsman=(body:Human['body'],style:Human['style'],hair:Human['hair'],skin:Human['skin'],gaze:Human['gaze'],tunic:Human['tunic'],beard:Parameters<typeof preset>[1]='None',face=0,armed=false):Look=>({...preset({body,style,hair,skin,gaze,mark:'None',dye:'#184540',outfit:'Robe',tunic},beard,'Human',face),calling:armed?1:0});
type Villager={height:number;girth?:number;offset:number;look:Look;worn?:Worn};
const stagwall:Record<string,Villager>={
  halric:{height:1.04,offset:1.3,look:townsman('Male','High brow','#9a9590','#f0c4a0','Ice','#344691','Boxed',6)},
  garran:{height:1.1,offset:2.6,look:townsman('Male','Crop','#4a3324','#cc8b6a','Amber','#29303c','Short',4,true),worn:HALF_HARNESS},
  alys:{height:1.02,offset:3.9,look:townsman('Female','Ponytail','#ac5831','#f0c4a0','Ice','#29303c','None',1,true),worn:HALF_HARNESS},
  osric:{height:1.0,offset:0.6,look:townsman('Male','Short fringe','#7a5636','#b99a6a','Amber','#84572b','Sideburns',5)},
  marda:{height:0.99,offset:5.2,look:townsman('Female','High knot','#b08d5c','#cc8b6a','Amber','#95354a','None',5)},
  brom:{height:1.08,offset:4.5,look:townsman('Male','Bristle','#231f1d','#975c46','Amber','#29303c','Full',3)},
  tibalt:{height:1.01,offset:2.1,look:townsman('Male','High brow','#e6e2da','#f3e6d4','Pearl','#ece1c3','None',6)},
  wat:{height:0.97,offset:6.1,look:townsman('Male','Windswept','#e2ad58','#f0c4a0','Ice','#95354a','Goatee',1)},
  hugh:{height:1.05,offset:3.3,look:townsman('Male','Crop','#7a5636','#b99a6a','Amber','#566227','Short',3)},
  'gate-north':{height:1.07,offset:0.9,look:townsman('Male','Crop','#4a3324','#cc8b6a','Amber','#29303c','Short',0,true),worn:HARNESS},
  'gate-south':{height:1.03,offset:4.8,look:townsman('Female','Ponytail','#231f1d','#975c46','Amber','#29303c','None',0,true),worn:HARNESS},
  'keep-left':{height:1.09,offset:2.4,look:townsman('Male','Bristle','#b08d5c','#f0c4a0','Ice','#29303c','None',1,true),worn:helmed('great-helm')},
  'keep-right':{height:1.05,offset:5.9,look:townsman('Male','Crop','#231f1d','#6b4530','Amber','#29303c','Full',2,true),worn:helmed('great-helm')},
  'palace-left':{height:1.06,offset:1.6,look:townsman('Female','High knot','#7a5636','#cc8b6a','Amber','#29303c','None',2,true),worn:helmed('visored-helm')},
  'palace-right':{height:1.08,offset:3.7,look:townsman('Male','Short fringe','#ac5831','#f0c4a0','Ice','#29303c','Short',0,true),worn:helmed('visored-helm')},
  lettice:{height:0.98,offset:2.9,look:townsman('Female','Twins','#4a3324','#b99a6a','Amber','#566227','None',1)},
  piers:{height:0.96,offset:5.5,look:townsman('Male','Spikes','#e2ad58','#f3e6d4','Ice','#344691','None',1)},
  mabel:{height:0.95,offset:0.3,look:townsman('Female','High knot','#e6e2da','#f0c4a0','Pearl','#793d87','None',6)},
  godric:{height:1.0,offset:4.1,look:townsman('Male','High brow','#9a9590','#cc8b6a','Amber','#84572b','Handlebar',5)},
  // Guests of the Stag and Lantern.
  rowena:{height:1.03,offset:1.7,look:townsman('Female','Ponytail','#4a3324','#cc8b6a','Amber','#29303c','None',2,true)},
  dunstan:{height:1.02,offset:3.9,look:townsman('Male','Windswept','#7a5636','#975c46','Amber','#566227','Full',4)},
  // Who teaches the trades.
  orwin:{height:1.06,offset:1.1,look:townsman('Male','Bristle','#9a9590','#975c46','Amber','#84572b','Full',5)},
  ivo:{height:0.98,offset:3.4,look:townsman('Male','Short fringe','#231f1d','#f0c4a0','Ice','#793d87','Goatee',4)},
  agnes:{height:1.01,offset:5.7,look:townsman('Female','Ponytail','#ac5831','#cc8b6a','Amber','#84572b','None',3)},
  rolf:{height:1.07,offset:2.2,look:townsman('Male','Crop','#7a5636','#b99a6a','Amber','#566227','Sideburns',2)},
  clarice:{height:0.99,offset:4.4,look:townsman('Female','High knot','#b08d5c','#f3e6d4','Ice','#95354a','None',4)},
  perkin:{height:0.97,offset:0.7,look:townsman('Male','Windswept','#e2ad58','#f0c4a0','Ice','#344691','None',2)},
  maribel:{height:1.0,offset:3.0,look:townsman('Female','Twins','#4a3324','#b99a6a','Amber','#ece1c3','None',2)},
  edrik:{height:1.03,offset:5.0,look:townsman('Male','High brow','#e6e2da','#f0c4a0','Pearl','#566227','Boxed',6)},
  bess:{height:1.0,offset:1.9,look:townsman('Female','High knot','#ac5831','#cc8b6a','Amber','#ece1c3','None',5)},
  emmet:{height:0.98,offset:4.9,look:townsman('Male','Windswept','#e6e2da','#975c46','Ice','#344691','Full',7)},
  symon:{height:1.02,offset:0.4,look:townsman('Male','Short fringe','#4a3324','#f3e6d4','Ice','#793d87','None',1)},
  cuthbert:{height:0.99,offset:2.7,look:townsman('Male','High brow','#9a9590','#f0c4a0','Pearl','#84572b','Handlebar',6)},
  gytha:{height:1.04,offset:5.3,look:townsman('Female','Ponytail','#231f1d','#6b4530','Amber','#29303c','None',3)},
  odile:{height:1.0,offset:1.4,look:townsman('Female','High knot','#9a9590','#f0c4a0','Pearl','#ece1c3','None',6)},
  // Who takes the callings in hand beside the Commander and the chaplain, and the squires of the tiltyard.
  wystan:{height:1.03,offset:3.6,look:townsman('Male','High brow','#4a3324','#f3e6d4','Ice','#793d87','Goatee',4)},
  quickpenny:{height:0.95,offset:6.0,look:townsman('Female','Twins','#7a5636','#cc8b6a','Amber','#84572b','None',1)},
  wymer:{height:0.97,offset:2.5,look:townsman('Male','Spikes','#ac5831','#f0c4a0','Ice','#344691','None',0,true)},
  hobkin:{height:1.04,offset:4.6,look:townsman('Male','Crop','#231f1d','#975c46','Amber','#566227','None',2,true)},
};
const villagerOf=(id:string):Villager=>(villagers as Record<string,Villager>)[id] ?? stagwall[id] ?? lookFor(id);

/** What a villager looks like, for a portrait. */
export const villagerLook=(id:NpcId):Look=>villagerOf(id).look;

/**
 * A child is whoever is set small without being set broad (a dwarf and a gnome are broad): below `below` of a
 * grown-up's height. `voice` and `most` say how much higher a child speaks, the smaller the higher.
 */
const CHILD={below:.9,voice:1.08,most:1.24};
/**
 * How much higher than a grown-up's a villager's voice is: 1 for everybody but children (Antonia, 2026-12-30:
 * "kids should have a kid's voice"). The sound code plays a child's greeting that much faster, pitch and all.
 */
export function villagerVoice(id:NpcId):number {
  const {height,girth}=villagerOf(id);
  return girth===undefined && height<CHILD.below ? Math.min(CHILD.voice+(CHILD.below-height)*.6,CHILD.most) : 1;
}

export function createVillager(id:NpcId) {
  const {height,girth=1,offset,look,worn}=villagerOf(id);
  const elf=ranger(look,false,Math.random()*14);
  if(worn) clothe(elf,attireOf(worn));
  const {group,belt}=elf;
  group.name=id;
  group.scale.set(height*girth,height,height*girth);
  const prop=accessory(id);
  if(id==='maren'){
    elf.holdStaff(prop);
  }else{
    prop.position.set(.13,0,.132);
    belt.add(prop);
  }
  function update(dt:number,speaking:boolean){
    elf.update(dt,false,speaking);
  }
  update(offset,false);
  return {group,update};
}
