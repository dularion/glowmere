import * as T from 'three';
import { tr } from './lang.ts';
import { choices, cleanLook, type Look, type ZoneId } from '../shared/protocol.ts';
import { faceNames } from './portrait.ts';
import { buildHeight, ranger } from './ranger.ts';
import { CALLING_KIT, ITEMS, icon } from './bag.ts';
import { CALLINGS, MARKS } from './callings.ts';
import { DRUID } from './druid.ts';
import { shapeOf, type Shape } from './forms.ts';
import { describe } from './tip.ts';
import { SKILLS } from './combat.ts';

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
    rim.color.set(folk>0?'#ffb46a':'#67fff0');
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
      if(o instanceof T.Mesh){o.geometry.dispose(); for(const m of [o.material].flat()){m.map?.dispose();m.dispose();}}
    });
  }
  const labels={calling:'Calling',body:'Body',face:'Face',gaze:'Eyes',brow:'Eyebrows',mark:'Face tattoo',dye:'Tattoo colour',style:'Hairstyle',beard:'Beard',skin:'Skin tone',hair:'Hair colour',tunic:'Tunic colour',outfit:'Clothing'};
  type Key=keyof typeof labels;
  // What an option is called. A man's clothes have their own names.
  // A face is called by what it is for this people and body: an elf woman's eight are not a human man's.
  const named=(key:Key,i:number)=>key==='outfit'&&look.body?['Vest','Trunks'][i]:key==='gaze'&&look.folk>0?['Brown','Blue','Green'][i]:key==='face'?faceNames(look)[i]:choices[key][i];
  // The calling and the body are picked directly, each from its few buttons. Everything else is stepped through
  // with a button to either side of what is chosen now: its name, or a patch of its colour.
  const direct=(key:Key)=>key==='calling'||key==='body';
  // The swept crest and the short, bristly cuts after it are men's. Humans come in the colours people have (Antonia, 2026-12-29: "no face tattoo
  // and no weird skin or hair colors"): skin from pale to deep brown, hair from black over the browns and blond to
  // copper, grey and white. The soft fantasy tones of skin and the dyed-looking hair colours are the elves' own,
  // and so is the tattoo.
  const HUMAN_SKIN=[0,1,2,3,4,10,11], HUMAN_HAIR=[4,8,9,10,11,12,13,14];
  const ELF_SKINS=10, ELF_HAIRS=9;
  const offered=(key:Key,i:number)=>
    (key!=='beard'||look.folk===2||i<=10)
    &&(key!=='style'||look.folk!==2||(look.body?[6,7,11,15,20]:[4,7,9,16,19]).includes(i))
    &&!(key==='style'&&i>=10&&i<=15&&!look.body)
    &&(key!=='skin'||(look.folk>0?HUMAN_SKIN.includes(i):i<ELF_SKINS))
    &&(key!=='hair'||(look.folk>0?HUMAN_HAIR.includes(i):i<ELF_HAIRS));
  /** The rows that are not for everyone: beards are men's, tattoos elves', and a tattoo's colour needs a tattoo. */
  const rows=()=>{
    for(const [key,hidden] of [['beard',!look.body],['mark',look.folk>0],['dye',!look.mark||look.folk>0]] as const){
      const row=document.querySelector<HTMLElement>(`[data-option=${key}]`);
      if(row)row.hidden=hidden;
    }
  };
  /**
   * The card beside the figure that says what a calling is (src/callings.ts): its name, a line that says it in a
   * breath, its place in the world, how it plays, and the skills it learns first with the level of each.
   */
  const about=document.querySelector<HTMLElement>('#gate-about')!;
  let told=-1;
  function tell(calling:number){
    if(calling===told)return;
    told=calling;
    const part=<K extends keyof HTMLElementTagNameMap>(tag:K,name:string,text=''):HTMLElementTagNameMap[K]=>{
      const made=document.createElement(tag);
      made.className=name;
      made.textContent=text;
      return made;
    };
    const {picture,role,lore,marks,party}=CALLINGS[calling];
    // The calling's painted picture, its name written over the picture's foot.
    const scene=part('figure','calling-picture');
    const painted=part('img','calling-painted');
    painted.src=`${import.meta.env.BASE_URL}callings/${picture}.webp`;
    painted.alt='';
    const caption=part('figcaption','calling-caption');
    caption.append(part('h2','calling-name',tr(choices.calling[calling])),part('p','calling-role',tr(role)));
    scene.append(painted,caption);
    // How it plays, at a glance: each mark as five pips, as many of them lit as the calling has of it.
    const table=part('ul','calling-marks');
    table.append(...MARKS.map((name,at)=>{
      const row=part('li','calling-mark');
      const pips=part('span','calling-pips');
      pips.setAttribute('aria-label',`${marks[at]} / 5`);
      pips.append(...Array.from({length:5},(_,i)=>part('i',i<marks[at]?'calling-pip calling-pip-on':'calling-pip')));
      row.append(part('span','calling-mark-name',tr(name)),pips);
      return row;
    }));
    // The first skills as their pictures, each with the level that brings it; pointed at, what it does.
    const first=part('ul','calling-skills');
    first.append(...SKILLS.filter(skill=>skill.cls===calling).sort((a,b)=>a.level-b.level).slice(0,4).map(skill=>{
      const row=part('li','calling-skill');
      row.append(icon(skill.id,'calling-skill-icon'),part('span','calling-skill-level',String(skill.level)));
      describe(row,skill.name,()=>[`Level ${skill.level}`,...(skill.does?[skill.does]:[])]);
      return row;
    }));
    about.replaceChildren(scene,table,part('p','calling-lore',tr(lore)),part('p','calling-party',tr(party)),part('h3','calling-head',tr('What you learn first')),first);
  }
  /**
   * A druid's bear and wolf sit behind the figure while the creator is open, in the fur its hair gives them: what
   * the calling is, shown (src/forms.ts). They are made anew when the calling or the hair's colour changes.
   */
  let beasts:Shape[]=[], company='';
  function accompany(){
    const want=look.calling===DRUID?`druid:${look.hair}`:'';
    if(want===company)return;
    company=want;
    for(const one of beasts){stage.remove(one.group);one.dispose();}
    beasts=want?(['bear','wolf'] as const).map((form,i)=>{
      const shape=shapeOf(form,look);
      // Both to the figure's left as the picture shows it, where neither the panel nor the card stands before them,
      // and behind the figure, so that neither is larger than it: the bear at the back, the wolf between, each
      // half turned towards whoever looks. Both stand on the glade's stone.
      shape.group.position.set(i?-1.3:-1.6,0,i?-.6:-1.7);
      shape.group.rotation.y=i?.6:.9;
      stage.add(shape.group);
      return shape;
    }):[];
  }
  const shown=new Map<Key,()=>void>();
  let touched=false;
  function choose(key:Key,i:number){
    touched=true;
    showHair=key==='style'||key==='hair';
    look[key]=i;
    if(key==='calling'){
      // A calling comes in its own colours; the colour can still be changed afterwards.
      look.tunic=CALLING_KIT[i].tunic;
    }
    // What is chosen for the whole figure is looked at from afar, what is chosen for the head from near.
    if(key==='outfit'||key==='body'||key==='tunic')near=0;
    if(key==='body'){
      // Beards are for the men: the row comes and goes with them, and a woman never keeps one.
      if(!i)look.beard=0;
      if(!offered('style',look.style))look.style=look.folk===2?7:0;
      if(i&&look.folk===2)look.beard=11;
    }
    rows();
    if(key==='brow'||key==='mark'||key==='gaze'||key==='dye'||key==='style'||key==='beard'||key==='hair'||key==='face')near=1;
    for(const show of shown.values())show();
    if(key==='outfit'){
      model.setOutfit(i);
      return;
    }
    dispose();
    model=ranger(look,true);
    stage.add(model.group);
    arm();
    accompany();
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
        // What a calling is stands in a card beside the figure: the chosen one's, or, while the pointer rests on
        // another's button or it has the focus, that one's.
        if(key==='calling'){
          b.addEventListener('pointerenter',()=>tell(i));
          b.addEventListener('focus',()=>tell(i));
          b.addEventListener('pointerleave',()=>tell(look.calling));
          b.addEventListener('blur',()=>tell(look.calling));
        }
        b.onclick=()=>choose(key,i);
        row.append(b);
        return b;
      });
      shown.set(key,()=>{
        buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===look[key])));
        if(key==='calling')tell(look.calling);
      });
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
    // The calling stands under the figure, everything else in the panel beside it (Antonia, 2026-12-30: "the
    // calling: maybe put that below the character").
    document.querySelector(key==='calling'?'#gate-calling':'#options')!.append(row);
  }
  rows();
  // How near the picture is to the face: nought shows the whole figure, one the head. The wheel, or two fingers
  // drawn apart, goes nearer and back (Antonia, 2026-12-30: "allow me to scroll in and out of the details of the
  // character towards the face"); a choice for the head or for the whole figure goes there by itself.
  let near=0, zoom=0, showHair=false, extra=0;
  const nearer=(by:number)=>{near=Math.min(1,Math.max(0,near+by));};
  const canvas=document.querySelector('canvas')!;
  canvas.addEventListener('wheel',e=>{
    if(panel.hidden)return;
    e.preventDefault();
    nearer(-e.deltaY*.0016);
  },{passive:false});
  const fingers=new Map<number,{x:number;y:number}>();
  let spread=0;
  const lifted=(e:PointerEvent)=>{fingers.delete(e.pointerId);spread=0;};
  canvas.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch')fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    spread=0;
  });
  canvas.addEventListener('pointerup',lifted);
  canvas.addEventListener('pointercancel',lifted);
  canvas.addEventListener('pointermove',e=>{
    if(panel.hidden)return;
    if(fingers.has(e.pointerId))fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(fingers.size===2){
      const [a,b]=[...fingers.values()], apart=Math.hypot(a.x-b.x,a.y-b.y);
      if(spread)nearer((apart-spread)*.005);
      spread=apart;
      return;
    }
    // Dragging turns the figure.
    if(e.buttons) angle+=e.movementX*.012;
  });
  /** Any of the options a row offers this people and body. */
  const anyOf=(key:Key):number=>{
    // Nobody is bald by chance: that is chosen.
    const open=choices[key].map((_,i)=>i).filter(i=>offered(key,i)&&(key!=='face'||i<faceNames(look).length)&&!(key==='style'&&choices.style[i]==='Bald'));
    return open[Math.floor(Math.random()*open.length)];
  };
  /**
   * Gives the figure a look by chance (Antonia, 2026-12-30: "every time I start a new character, please randomize
   * their look and allow me to also have a randomize button"): face, eyes, hair, skin and what else the head
   * carries. People, calling and body stay as they are, and the tunic keeps its calling's colour.
   */
  function randomize(){
    for(const key of ['face','gaze','brow','style','skin','hair'] as const)look[key]=anyOf(key);
    look.beard=look.body?anyOf('beard'):0;
    look.mark=look.folk>0?0:anyOf('mark');
    if(look.mark)look.dye=anyOf('dye');
    redraw();
  }
  const random=Object.assign(document.createElement('button'),{type:'button' as const,className:'gate-random',textContent:tr('Randomize')});
  random.onclick=()=>{touched=true;near=0;randomize();};
  document.querySelector('#options')!.prepend(random);
  /** Rebuilds the figure and the rows from the look as it stands now. */
  function redraw(){
    rows();
    for(const show of shown.values())show();
    dispose();
    model=ranger(look,true);
    stage.add(model.group);
    arm();
    accompany();
  }
  return {look,show(on:boolean){stage.visible=on;},
  /** Puts another look into the creator: a draft that is taken up again, or a fresh elf. */
  load(next:Look){Object.assign(look,next);touched=false;near=0;place(look.folk);redraw();},
  /** A look by chance for the figure as it stands, for a character that is just begun: it does not count as a choice. */
  randomize,
  /** The land the figure stands in while the creator is open, and where in it. */
  land:()=>at.land,
  spot:()=>stage.position,
  /** Whether anything was chosen since the look was loaded. */
  touched:()=>touched,
  /** Keeps the figure alive while it only stands in the picture, as on the title screen. */
  idle(dt:number){
    // Before the game the figure stands in the glade, whoever it is.
    if(at.land!=='glade')place(0);
    // The druid's animals belong to the creator: on the title screens the figure stands alone.
    for(const one of beasts)one.group.visible=false;
    model.group.rotation.y=angle;model.update(dt,false);
  },close(camera:T.PerspectiveCamera){
    camera.zoom=1;
    camera.clearViewOffset();
    scene.remove(stage); dispose();
    for(const one of beasts)one.dispose();
    beasts=[];company='';
  },frame(camera:T.PerspectiveCamera,dt:number){
    if(at.land!==stageOf(look.folk).land)place(look.folk);
    const w=innerWidth,h=innerHeight, stacked=w<720 && h>w;
    camera.setViewOffset(w,h,stacked?0:-panel.offsetWidth/2,stacked?panel.offsetHeight/2:0,w,h);
    const step=1-Math.exp(-dt*8);
    zoom+=(near-zoom)*step;
    // Let the player see the clasp while choosing long hair, even after turning around.
    const style=choices.style[look.style];
    const length=style==='Side braid'||style==='High braid'?.42:
      style==='Twins'||style==='Knot and braids'||style==='Ponytail'?.32:style==='War braids'?.24:0;
    const beardLength=look.folk===2&&look.beard ? .37 : 0;
    extra+=((showHair?Math.max(length,beardLength):beardLength)*near-extra)*step;
    const fit=(height:number,breadth:number)=>Math.max(height*h/(stacked?h-panel.offsetHeight:h),breadth*h/(stacked?w:w-panel.offsetWidth));
    // A longer portrait lens avoids enlarging the near ear, nose and hands.
    // The heights the camera looks at were found on an elf; a human's middle and face lie lower by their build.
    const target=FLOOR+(T.MathUtils.lerp(1.245,2.008-.48*extra,zoom)-FLOOR)*buildHeight(look.folk);
    camera.zoom=1.5+zoom;
    camera.updateProjectionMatrix();
    // The stage's floor lies at `FLOOR` in the glade, where these heights were found; elsewhere they go with it.
    const lift=stage.position.y-FLOOR;
    camera.position.set(stage.position.x,lift+target+.1*(1-zoom),stage.position.z+camera.zoom*T.MathUtils.lerp(fit(2.42,1.88),fit(.44+extra,.62),zoom));
    camera.lookAt(stage.position.x,lift+target,stage.position.z);
    model.group.rotation.y=angle;
    model.update(dt,false);
    for(const one of beasts){one.group.visible=true;one.update(dt,false,0);}
  }};
}
