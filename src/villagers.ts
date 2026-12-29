import * as T from 'three';
import { choices, type Look } from '../shared/protocol.ts';
import { ranger } from './ranger.ts';
import { batch, sweep } from './sculpt.ts';
import type { NpcId } from './quests.ts';

// Presets refer to the creator's actual options, so reordering swatches won't
// change a villager's identity. Only the player protocol needs numeric indices.
type Preset = { [K in Exclude<keyof Look, 'calling' | 'beard' | 'folk'>]: (typeof choices)[K][number] };
function preset(values: Preset, beard: (typeof choices)['beard'][number] = 'None', folk: (typeof choices.folk)[number] = 'Elf'): Look {
  const look = { calling: 0, folk: choices.folk.indexOf(folk), beard: choices.beard.indexOf(beard) } as Look;
  for (const key of Object.keys(values) as (keyof Preset)[]) {
    const options: readonly string[] = choices[key];
    look[key] = options.indexOf(values[key]);
  }
  return look;
}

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
  ondra: { height: 1.02, offset: 3.3, look: preset({body:'Female', style:'High knot', hair:'#e9e3fa', skin:'#cc8b6a', gaze:'Ice', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#29303c'}, 'None', 'Human') },
  grizel: { height: 1.08, offset: 6.2, look: preset({body:'Female', style:'Mane', hair:'#903838', skin:'#f0c4a0', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#95354a'}, 'None', 'Human') },
  sibbet: { height: 1.03, offset: 0.8, look: { ...preset({body:'Male', style:'Topknot', hair:'#202038', skin:'#b99a6a', gaze:'Pearl', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#ece1c3'}, 'Short', 'Human'), calling: 1 } },
  tam: { height: 0.84, offset: 4.9, look: { ...preset({body:'Female', style:'Bob', hair:'#e2ad58', skin:'#f0c4a0', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#566227'}, 'None', 'Human'), calling: 3 } },
  ansel: { height: 1.05, offset: 2.7, look: preset({body:'Male', style:'Windswept', hair:'#e9e3fa', skin:'#f0c4a0', gaze:'Ice', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#344691'}, 'Long', 'Human') },
  liss: { height: 1.0, offset: 5.3, look: preset({body:'Female', style:'Ponytail', hair:'#ac5831', skin:'#f3e6d4', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#126963'}, 'None', 'Human') },
  maro: { height: 1.01, offset: 3.9, look: preset({body:'Male', style:'Mane', hair:'#e9e3fa', skin:'#975c46', gaze:'Pearl', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#793d87'}, 'Full', 'Human') },
  juna: { height: 0.99, offset: 1.9, look: preset({body:'Female', style:'Riverfall', hair:'#e9e3fa', skin:'#57353c', gaze:'Pearl', mark:'Ivy', dye:'#184540', outfit:'Robe', tunic:'#ece1c3'}, 'None', 'Human') },
  rook: { height: 1.07, offset: 6.6, look: { ...preset({body:'Male', style:'Swept crest', hair:'#202038', skin:'#cc8b6a', gaze:'Ice', mark:'Thorn', dye:'#184540', outfit:'Robe', tunic:'#29303c'}, 'Short', 'Human'), calling: 3 } },
  dorro: { height: 1.0, offset: 0.4, look: { ...preset({body:'Male', style:'Topknot', hair:'#ac5831', skin:'#f0c4a0', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#84572b'}, 'Braided', 'Human'), calling: 1 } },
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
  aldith: { height: 1.0, offset: 2.3, look: preset({body:'Female', style:'High knot', hair:'#e9e3fa', skin:'#f0c4a0', gaze:'Ice', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#344691'}, 'None', 'Human') },
  osmund: { height: 1.09, offset: 3.1, look: preset({body:'Male', style:'Bob', hair:'#e2ad58', skin:'#f0c4a0', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#ece1c3'}, 'Full', 'Human') },
  hesper: { height: 0.98, offset: 4.4, look: preset({body:'Female', style:'Twins', hair:'#903838', skin:'#cc8b6a', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#95354a'}, 'None', 'Human') },
  merrit: { height: 1.01, offset: 5.2, look: preset({body:'Male', style:'Windswept', hair:'#202038', skin:'#975c46', gaze:'Pearl', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#566227'}, 'Short', 'Human') },
  edric: { height: 1.06, offset: 1.9, look: preset({body:'Male', style:'Topknot', hair:'#202038', skin:'#b99a6a', gaze:'Ice', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#29303c'}, 'Braided', 'Human') },
  wyn: { height: 0.99, offset: 0.2, look: preset({body:'Male', style:'Mane', hair:'#e9e3fa', skin:'#cc8b6a', gaze:'Pearl', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#84572b'}, 'Long', 'Human') },
  pip: { height: 0.74, offset: 3.6, look: preset({body:'Female', style:'Ponytail', hair:'#e2ad58', skin:'#f3e6d4', gaze:'Amber', mark:'None', dye:'#184540', outfit:'Robe', tunic:'#126963'}, 'None', 'Human') },
  maerwen: { height: 1.02, offset: 2.8, look: preset({body:'Female', style:'Riverfall', hair:'#e9e3fa', skin:'#d8cbe4', gaze:'Pearl', mark:'Ivy', dye:'#f2f0ea', outfit:'Robe', tunic:'#793d87'}) },
} satisfies Record<string, {height:number; offset:number; look:Look}>;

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
    if(key==='beard'||key==='folk')continue;
    look[key]=Math.floor(rand()*(key==='style'?6:choices[key].length));
  }
  look.folk=0;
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

const villagerOf=(id:string)=>(villagers as Record<string,{height:number;offset:number;look:Look}>)[id] ?? lookFor(id);

/** What a villager looks like, for a portrait. */
export const villagerLook=(id:NpcId):Look=>villagerOf(id).look;

export function createVillager(id:NpcId) {
  const {height,offset,look}=villagerOf(id);
  const elf=ranger(look,false,Math.random()*14);
  const {group,belt}=elf;
  group.name=id;
  group.scale.setScalar(height);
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
