import * as T from 'three';
import { tr } from './lang.ts';
import { choices, cleanLook } from '../shared/protocol.ts';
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
  const labels={calling:'Calling',body:'Elf',gaze:'Eyes',mark:'Face tattoo',dye:'Tattoo colour',style:'Hairstyle',beard:'Beard',skin:'Skin tone',hair:'Hair colour',tunic:'Tunic colour',outfit:'Clothing'};
  for(const key of Object.keys(labels) as (keyof typeof labels)[]){
    const row=document.createElement('fieldset');
    row.dataset.option=key;
    if(key==='dye') row.hidden=!look.mark;
    if(key==='beard') row.hidden=!look.body;
    row.innerHTML='<legend>'+tr(labels[key])+'</legend>';
    choices[key].forEach((value,i)=>{
      const b=document.createElement('button');
      b.type='button';
      if(value.startsWith('#')){
        b.style.backgroundColor=value;
        b.className='swatch';
        b.title=labels[key]+' '+(i+1);
      }else b.textContent=tr(value);
      if(key==='calling') b.title=tr(['Thorn, light, fire and ice from afar, and a little mending.','Close blows, a thick hide, and a taunt that draws every creature to you.','A little wrath and a great deal of mending, for you and your party.','Quick blades, best from behind, and a way of not being seen.'][i]);
      b.setAttribute('aria-pressed',String(i===look[key]));
      b.onclick=()=>{
        row.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false');
        b.setAttribute('aria-pressed','true');
        look[key]=i;
        if(key==='calling'){
          // A calling comes in its own colours; the colour can still be changed afterwards.
          look.tunic=CALLING_KIT[i].tunic;
          document.querySelectorAll('[data-option=tunic] button').forEach((swatch,at)=>swatch.setAttribute('aria-pressed',String(at===look.tunic)));
        }
        if(key==='outfit'||key==='body'){
          closeUp=false;portrait.textContent=tr('Face');portrait.setAttribute('aria-pressed','false');
        }
        if(key==='outfit'){
          model.setOutfit(i);
          return;
        }
        if(key==='body'){
          // Beards are for the men: the row comes and goes with them, and a woman never keeps one.
          const beards=document.querySelector<HTMLElement>('[data-option=beard]')!;
          beards.hidden=!i;
          if(!i){
            look.beard=0;
            beards.querySelectorAll('button').forEach((one,at)=>one.setAttribute('aria-pressed',String(at===0)));
          }
          const swim=document.querySelector<HTMLButtonElement>('[data-option=outfit] button:last-of-type')!;
          swim.textContent=tr(i?'Trunks':choices.outfit[1]);
          const first=document.querySelector<HTMLButtonElement>('[data-option=outfit] button:first-of-type')!;
          first.textContent=tr(i?'Vest':choices.outfit[0]);
        }
        if(key==='mark') document.querySelector<HTMLElement>('[data-option=dye]')!.hidden=!i;
        if(key==='mark'||key==='gaze'||key==='dye'||key==='style'||key==='beard'||key==='hair'){
          closeUp=true;
          portrait.textContent=tr('Full body');
          portrait.setAttribute('aria-pressed','true');
        }
        dispose();
        model=ranger(look,true);
        stage.add(model.group);
        arm();
      };
      row.append(b);
    });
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
  return {look,show(on:boolean){stage.visible=on;},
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
