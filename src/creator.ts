import * as T from 'three';
import { tr } from './lang.ts';
import { choices, cleanLook, type Look, type ZoneId } from '../shared/protocol.ts';
import { faceNames } from './portrait.ts';
import { HUMAN_BUILD, ranger } from './ranger.ts';
import { CALLING_KIT, ITEMS } from './bag.ts';

/** Where the creator's figure stands for a people, and the land that lies round it there. */
export interface Stage { x:number; y:number; z:number; land:ZoneId }
/** How high the floor of the glade's stage lies: the top of the stone in the middle of the ring. */
export const FLOOR=.225;

/**
 * The creator. Its figure stands in the land of the people it is of (`stageOf`: the stone ring of the glade for an
 * elf, the square of Wheelbrook for a human), so whoever is made is seen where they will set out. On the title
 * screens the figure stands in the glade whatever it is.
 */
export function creator(scene:T.Scene,stageOf:(folk:number)=>Stage){
  const look=cleanLook({skin:1,hair:1,tunic:4});
  const panel=document.querySelector<HTMLElement>('#gate')!;
  const stage=new T.Group();
  scene.add(stage);
  const light=new T.PointLight('#ffe3d7',5,5);
  light.position.set(-1,2.1,1.6);
  const rim=new T.PointLight('#67fff0',4,4);
  rim.position.set(.66,1.8,-.72);
  stage.add(light,rim);
  let at=stageOf(0);
  /** Sets the stage where this people sets out; the light from behind is teal in the glade and warm over the fields. */
  function place(folk:number){
    at=stageOf(folk);
    stage.position.set(at.x,at.y,at.z);
    rim.color.set(folk===1?'#ffb46a':'#67fff0');
  }
  place(0);
  let model=ranger(look,true), angle=.16;
  stage.add(model.group);
  /** The figure carries what its calling sets out with. */
  const arm=()=>{
    const kit=CALLING_KIT[look.calling];
    model.wield(ITEMS[kit.weapon??'']?.carried??null,ITEMS[kit.offhand??'']?.carried==='shield');
  };
  arm();
  function dispose(){
    stage.remove(model.group);
    model.bodyMesh.skeleton.dispose();
    model.group.traverse(o=>{
      if(o instanceof T.Mesh){o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose();}
    });
  }
  const labels={folk:'People',calling:'Calling',body:'Body',face:'Face',gaze:'Eyes',mark:'Face tattoo',dye:'Tattoo colour',style:'Hairstyle',beard:'Beard',skin:'Skin tone',hair:'Hair colour',tunic:'Tunic colour',outfit:'Clothing'};
  type Key=keyof typeof labels;
  // What an option is called. A man's clothes have their own names.
  // A face is called by what it is for this people and body: an elf woman's eight are not a human man's.
  const named=(key:Key,i:number)=>key==='outfit'&&look.body?['Vest','Trunks'][i]:key==='gaze'&&look.folk===1?['Brown','Blue','Green'][i]:key==='face'?faceNames(look)[i]:choices[key][i];
  // The calling and the body are picked directly, each from its few buttons. Everything else is stepped through
  // with a button to either side of what is chosen now: its name, or a patch of its colour.
  const direct=(key:Key)=>key==='calling'||key==='body'||key==='folk';
  // The swept crest and the short, bristly cuts after it are men's. Humans come in the colours people have (Antonia, 2026-12-29: "no face tattoo
  // and no weird skin or hair colors"): skin from pale to deep brown, hair from black over the browns and blond to
  // copper, grey and white. The soft fantasy tones of skin and the dyed-looking hair colours are the elves' own,
  // and so is the tattoo.
  const HUMAN_SKIN=[0,1,2,3,4,10,11], HUMAN_HAIR=[4,8,9,10,11,12,13,14];
  const ELF_SKINS=10, ELF_HAIRS=9;
  const offered=(key:Key,i:number)=>!(key==='style'&&i>=10&&i<=15&&!look.body)
    &&(key!=='skin'||(look.folk===1?HUMAN_SKIN.includes(i):i<ELF_SKINS))
    &&(key!=='hair'||(look.folk===1?HUMAN_HAIR.includes(i):i<ELF_HAIRS));
  /** The rows that are not for everyone: beards are men's, tattoos elves', and a tattoo's colour needs a tattoo. */
  const rows=()=>{
    for(const [key,hidden] of [['beard',!look.body],['mark',look.folk===1],['dye',!look.mark||look.folk===1]] as const){
      const row=document.querySelector<HTMLElement>(`[data-option=${key}]`);
      if(row)row.hidden=hidden;
    }
  };
  const shown=new Map<Key,()=>void>();
  let touched=false;
  // Whether the calling was picked by hand. Until then it follows the people: an elf begins as a mage, a human as
  // a warrior (Antonia, 2026-12-29: "default class for them should be warrior").
  let called=false;
  function choose(key:Key,i:number){
    touched=true;
    if(key!=='folk')showHair=key==='style'||key==='hair';
    look[key]=i;
    if(key==='calling'){
      called=true;
      // A calling comes in its own colours; the colour can still be changed afterwards.
      look.tunic=CALLING_KIT[i].tunic;
    }
    if(key==='folk'){
      // Whoever changes people keeps a skin and a hair colour that people has, and a human wears no tattoo.
      if(!offered('skin',look.skin))look.skin=1;
      if(!offered('hair',look.hair))look.hair=i===1?10:1;
      if(i===1)look.mark=0;
      if(!called){
        look.calling=i===1?1:0;
        look.tunic=CALLING_KIT[look.calling].tunic;
      }
      place(i);
    }
    if(key==='outfit'||key==='body'||key==='tunic'){
      closeUp=false;portrait.textContent=tr('Face');portrait.setAttribute('aria-pressed','false');
    }
    if(key==='body'){
      // Beards are for the men: the row comes and goes with them, and a woman never keeps one.
      if(!i)look.beard=0;
      if(!offered('style',look.style))look.style=0;
    }
    rows();
    if(key==='mark'||key==='gaze'||key==='dye'||key==='style'||key==='beard'||key==='hair'||key==='face'){
      closeUp=true;
      portrait.textContent=tr('Full body');
      portrait.setAttribute('aria-pressed','true');
    }
    for(const show of shown.values())show();
    if(key==='outfit'){
      model.setOutfit(i);
      return;
    }
    dispose();
    model=ranger(look,true);
    stage.add(model.group);
    arm();
  }
  for(const key of Object.keys(labels) as Key[]){
    // Which clothes an elf wears is not a choice of the creator: it follows from the calling. Only the
    // development copy keeps the switch, to look at a body without its clothes.
    if(key==='outfit'&&!import.meta.env.DEV)continue;
    const row=document.createElement('fieldset');
    row.dataset.option=key;
    row.innerHTML='<legend>'+tr(labels[key])+'</legend>';
    if(direct(key)){
      const buttons=choices[key].map((value,i)=>{
        const b=document.createElement('button');
        b.type='button';
        b.textContent=tr(value);
        if(key==='folk') b.title=tr(['Elves of the Dawnglade. They set out in their forest glade, under the lamps.','Humans of the Sheaflands. They set out in the village of Wheelbrook, at harvest.'][i]);
        if(key==='calling') b.title=tr(['Thorn, light, fire and ice from afar, and a little mending.','Close blows, a thick hide, and a taunt that draws every creature to you.','A little wrath and a great deal of mending, for you and your party.','Quick blades, best from behind, and a way of not being seen.'][i]);
        b.onclick=()=>choose(key,i);
        row.append(b);
        return b;
      });
      shown.set(key,()=>buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===look[key]))));
    }else{
      row.className='stepper';
      const step=(by:number,sign:string,name:string)=>{
        const b=document.createElement('button');
        b.type='button';
        b.className='step';
        b.textContent=sign;
        b.setAttribute('aria-label',tr(labels[key])+': '+tr(name));
        b.onclick=()=>{
          const count=choices[key].length;
          let to=(look[key]+by+count)%count;
          while(!offered(key,to))to=(to+by+count)%count;
          choose(key,to);
        };
        return b;
      };
      const now=document.createElement('output');
      now.className='step-now';
      row.append(step(-1,'◀','Previous'),now,step(1,'▶','Next'));
      shown.set(key,()=>{
        const value=choices[key][look[key]];
        const colour=value.startsWith('#');
        now.classList.toggle('step-colour',colour);
        now.style.backgroundColor=colour?value:'';
        now.textContent=colour?'':tr(named(key,look[key]));
        now.title=colour?tr(labels[key])+' '+(look[key]+1):'';
      });
    }
    shown.get(key)!();
    document.querySelector('#options')!.append(row);
  }
  rows();
  document.getElementById('turn')!.onclick=()=>angle+=Math.PI/4;
  const portrait=document.getElementById('portrait')!;
  let closeUp=false, zoom=0, running=false,wire=false,showHair=false,extra=0;
  const stride=document.getElementById('stride')!;
  const mesh=document.getElementById('wire')!;
  stride.onclick=()=>{
    running=!running;
    stride.setAttribute('aria-pressed',String(running));
    stride.textContent=tr(running?'Idle':'Run');
    if(closeUp)portrait.click();
  };
  mesh.onclick=()=>{
    wire=!wire;
    mesh.setAttribute('aria-pressed',String(wire));
    if(closeUp)portrait.click();
  };
  portrait.onclick=()=>{
    showHair=false;
    closeUp=!closeUp;
    portrait.textContent=tr(closeUp?'Full body':'Face');
    portrait.setAttribute('aria-pressed',String(closeUp));
    if(closeUp) angle=0;
  };
  const canvas=document.querySelector('canvas')!;
  canvas.addEventListener('pointermove',e=>{
    if(!panel.hidden && e.buttons) angle+=e.movementX*.012;
  });
  /** Rebuilds the figure and the rows from the look as it stands now. */
  function redraw(){
    rows();
    for(const show of shown.values())show();
    dispose();
    model=ranger(look,true);
    stage.add(model.group);
    arm();
  }
  return {look,show(on:boolean){stage.visible=on;},
  /** Puts another look into the creator: a draft that is taken up again, or a fresh elf. */
  load(next:Look){Object.assign(look,next);touched=false;called=false;closeUp=false;place(look.folk);redraw();},
  /** The land the figure stands in while the creator is open, and where in it. */
  land:()=>at.land,
  spot:()=>stage.position,
  /** Whether anything was chosen since the look was loaded. */
  touched:()=>touched,
  /** Keeps the figure alive while it only stands in the picture, as on the title screen. */
  idle(dt:number){
    // Before the game the figure stands in the glade, whoever it is.
    if(at.land!=='glade')place(0);
    model.group.rotation.y=angle;model.update(dt,false);
  },close(camera:T.PerspectiveCamera){
    camera.zoom=1;
    camera.clearViewOffset();
    scene.remove(stage); dispose();
  },frame(camera:T.PerspectiveCamera,dt:number){
    if(at.land!==stageOf(look.folk).land)place(look.folk);
    const w=innerWidth,h=innerHeight, stacked=w<720 && h>w;
    camera.setViewOffset(w,h,stacked?0:-panel.offsetWidth/2,stacked?panel.offsetHeight/2:0,w,h);
    const step=1-Math.exp(-dt*8);
    zoom+=(Number(closeUp)-zoom)*step;
    // Let the player see the clasp while choosing long hair, even after turning around.
    const style=choices.style[look.style];
    const length=style==='Side braid'||style==='High braid'?.42:
      style==='Twins'||style==='Knot and braids'||style==='Ponytail'?.32:style==='War braids'?.24:0;
    extra+=((showHair&&closeUp?length:0)-extra)*step;
    const fit=(height:number,breadth:number)=>Math.max(height*h/(stacked?h-panel.offsetHeight:h),breadth*h/(stacked?w:w-panel.offsetWidth));
    // A longer portrait lens avoids enlarging the near ear, nose and hands.
    // The heights the camera looks at were found on an elf; a human's middle and face lie lower by their build.
    const target=FLOOR+(T.MathUtils.lerp(1.245,2.008-.48*extra,zoom)-FLOOR)*(look.folk===1?HUMAN_BUILD[1]:1);
    camera.zoom=1.5+zoom;
    camera.updateProjectionMatrix();
    // The stage's floor lies at `FLOOR` in the glade, where these heights were found; elsewhere they go with it.
    const lift=stage.position.y-FLOOR;
    camera.position.set(stage.position.x,lift+target+.1*(1-zoom),stage.position.z+camera.zoom*T.MathUtils.lerp(fit(2.42,1.88),fit(.44+extra,.62),zoom));
    camera.lookAt(stage.position.x,lift+target,stage.position.z);
    model.group.rotation.y=angle;
    model.bodyMesh.material.wireframe=wire;
    model.update(dt,running);
  }};
}
