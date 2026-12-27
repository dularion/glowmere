import * as T from 'three';
import { choices, type Look } from '../shared/protocol.ts';
import { ranger } from './ranger.ts';
import { batch, sweep } from './sculpt.ts';
import type { NpcId } from './quests.ts';

// Presets refer to the creator's actual options, so reordering swatches won't
// change a villager's identity. Only the player protocol needs numeric indices.
type Preset = { [K in Exclude<keyof Look, 'calling' | 'beard'>]: (typeof choices)[K][number] };
function preset(values: Preset, beard: (typeof choices)['beard'][number] = 'None'): Look {
  const look = { calling: 0, beard: choices.beard.indexOf(beard) } as Look;
  for (const key of Object.keys(values) as (keyof Preset)[]) {
    const options: readonly string[] = choices[key];
    look[key] = options.indexOf(values[key]);
  }
  return look;
}

export const villagers = {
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
    if(key==='beard')continue;
    look[key]=Math.floor(rand()*(key==='style'?6:choices[key].length));
  }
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
