import * as T from 'three';
import { tr } from './lang.ts';
import { choices, cleanLook, type Look } from '../shared/protocol.ts';
import { ranger } from './ranger.ts';
import { CALLING_KIT, ITEMS } from './bag.ts';

export function creator(scene:T.Scene){
  const look=cleanLook({skin:1,hair:1,tunic:4});
  const panel=document.querySelector<HTMLElement>('#gate')!;
  const stage=new T.Group();
  stage.position.y=.225;
  scene.add(stage);
  const light=new T.PointLight('#ffe3d7',5,5);
  light.position.set(-1,2.1,1.6);
  const rim=new T.PointLight('#67fff0',4,4);
  rim.position.set(.66,1.8,-.72);
  stage.add(light,rim);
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
  const labels={folk:'People',calling:'Calling',body:'Body',gaze:'Eyes',mark:'Face tattoo',dye:'Tattoo colour',style:'Hairstyle',beard:'Beard',skin:'Skin tone',hair:'Hair colour',tunic:'Tunic colour',outfit:'Clothing'};
  type Key=keyof typeof labels;
  // What an option is called. A man's clothes have their own names.
  const named=(key:Key,i:number)=>key==='outfit'&&look.body?['Vest','Trunks'][i]:choices[key][i];
  // The calling and the body are picked directly, each from its few buttons. Everything else is stepped through
  // with a button to either side of what is chosen now: its name, or a patch of its colour.
  const direct=(key:Key)=>key==='calling'||key==='body'||key==='folk';
  // The swept crest is a man's cut. Humans come in the colours people have: the soft fantasy tones of skin and the
  // dyed-looking hair colours are the elves' own.
  const HUMAN_HAIR=[0,1,3,4,8];
  const offered=(key:Key,i:number)=>!(key==='style'&&i===10&&!look.body)&&!(look.folk===1&&((key==='skin'&&i>5)||(key==='hair'&&!HUMAN_HAIR.includes(i))));
  const shown=new Map<Key,()=>void>();
  let touched=false;
  function choose(key:Key,i:number){
    touched=true;
    look[key]=i;
    if(key==='calling'){
      // A calling comes in its own colours; the colour can still be changed afterwards.
      look.tunic=CALLING_KIT[i].tunic;
    }
    if(key==='folk'){
      // Whoever turns human keeps a skin and a hair colour humans have.
      if(!offered('skin',look.skin))look.skin=1;
      if(!offered('hair',look.hair))look.hair=1;
    }
    if(key==='outfit'||key==='body'||key==='tunic'){
      closeUp=false;portrait.textContent=tr('Face');portrait.setAttribute('aria-pressed','false');
    }
    if(key==='body'){
      // Beards are for the men: the row comes and goes with them, and a woman never keeps one.
      document.querySelector<HTMLElement>('[data-option=beard]')!.hidden=!i;
      if(!i)look.beard=0;
      if(!offered('style',look.style))look.style=0;
    }
    if(key==='mark') document.querySelector<HTMLElement>('[data-option=dye]')!.hidden=!i;
    if(key==='mark'||key==='gaze'||key==='dye'||key==='style'||key==='beard'||key==='hair'){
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
    if(key==='dye') row.hidden=!look.mark;
    if(key==='beard') row.hidden=!look.body;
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
  document.getElementById('turn')!.onclick=()=>angle+=Math.PI/4;
  const portrait=document.getElementById('portrait')!;
  let closeUp=false, zoom=0, running=false,wire=false;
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
    for(const [key,hidden] of [['beard',!look.body],['dye',!look.mark]] as const){
      const row=document.querySelector<HTMLElement>(`[data-option=${key}]`);
      if(row)row.hidden=hidden;
    }
    for(const show of shown.values())show();
    dispose();
    model=ranger(look,true);
    stage.add(model.group);
    arm();
  }
  return {look,show(on:boolean){stage.visible=on;},
  /** Puts another look into the creator: a draft that is taken up again, or a fresh elf. */
  load(next:Look){Object.assign(look,next);touched=false;closeUp=false;redraw();},
  /** Whether anything was chosen since the look was loaded. */
  touched:()=>touched,
  /** Keeps the figure alive while it only stands in the picture, as on the title screen. */
  idle(dt:number){model.group.rotation.y=angle;model.update(dt,false);},close(camera:T.PerspectiveCamera){
    camera.zoom=1;
    camera.clearViewOffset();
    scene.remove(stage); dispose();
  },frame(camera:T.PerspectiveCamera,dt:number){
    const w=innerWidth,h=innerHeight, stacked=w<720 && h>w;
    camera.setViewOffset(w,h,stacked?0:-panel.offsetWidth/2,stacked?panel.offsetHeight/2:0,w,h);
    zoom+=(Number(closeUp)-zoom)*(1-Math.exp(-dt*8));
    const fit=(height:number,breadth:number)=>Math.max(height*h/(stacked?h-panel.offsetHeight:h),breadth*h/(stacked?w:w-panel.offsetWidth));
    // A longer portrait lens avoids enlarging the near ear, nose and hands.
    const target=T.MathUtils.lerp(1.245,2.008,zoom);
    camera.zoom=1.5+zoom;
    camera.updateProjectionMatrix();
    camera.position.set(0,target+.1*(1-zoom),camera.zoom*T.MathUtils.lerp(fit(2.42,1.88),fit(.44,.62),zoom));
    camera.lookAt(0,target,0);
    model.group.rotation.y=angle;
    model.bodyMesh.material.wireframe=wire;
    model.update(dt,running);
  }};
}
