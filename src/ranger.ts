import {coversEars,hairstyle} from './hair.ts';
import {dwarfHand} from './dwarfHand.ts';
import {dwarfEar,dwarfRig} from './dwarf.ts';
import {faceOf} from './portrait.ts';
import {armOut,bodyMap,rigBody,shoulderX,SHOULDER,trousered,wearMap,type Garb} from './body.ts';
import {fabric} from './fabric.ts';
import {robe} from './robe.ts';
import {createHand,type HandPose} from './hand.ts';
import {batch, sweep, ear} from './sculpt.ts';
import * as T from 'three';
import { choices, type Look } from '../shared/protocol.ts';
import type { Carried } from './bag.ts';
import { LEGS, seated, type Perch } from './seats.ts';
import { longbow, quiver, saber, shield as roundShield, sword as leafSword } from './arms.ts';
import { spellOrb } from './sparks.ts';
import { bandana, circlet, cloak, eyePatch, fingerRing, fullHelm, helm, lantern, pauldron, sling, tricorn, type Trappings } from './attire.ts';

/** `startAt` is where in its 14-second idle routine the figure begins; figures that stand together get different ones. */
/**
 * A pose held while something is done: a spell gathered, a bow drawn, a spell cast over oneself, a spell kept up, or
 * bending down to work on something on the ground (a chest, a herb, a vein).
 */
export type Channel='spell'|'bow'|'self'|'hold'|'stoop';
/** One short move of the figure. */
export type Strike='swing'|'throw'|'loose'|'flinch'|'self';

/**
 * How far a man holds his arms out from his sides when they hang. His skin is shaped with them at `armOut` (.4), and
 * he stood like that too, which read as arms spread wide (Antonia, 2026-12-29); they hang nearer now, as far in
 * as they go without lying in the ribs.
 */
const MAN_ARMS=.25;
/** A human beside an elf: how much broader, how much less tall, how much deeper. */
export const buildHeight=(folk=0)=>folk===2?.81:folk===1?HUMAN_BUILD[1]:1;
export const HUMAN_BUILD:[number,number,number]=[1.09,.93,1.07];

/** Project the iris, pupil and glint onto the white of an eye, clipping at the lid. */
function onEye(w:number,h:number,d:number,rx:number,ry:number,lift:number,cx=0,cy=0){
  const rings=3, steps=20, at:number[]=[], faces:number[]=[];
  const put=(x:number,y:number)=>{
    const out=Math.hypot(x/w,y/h);
    if(out>.95){x*=.95/out;y*=.95/out;}
    at.push(x,y,.001+d*Math.sqrt(Math.max(1-(x/w)**2-(y/h)**2,0))+lift);
  };
  put(cx,cy);
  for(let i=1;i<=rings;i++) for(let j=0;j<steps;j++){
    const turn=j/steps*Math.PI*2;
    put(cx+Math.cos(turn)*rx*i/rings,cy+Math.sin(turn)*ry*i/rings);
  }
  for(let j=0;j<steps;j++) faces.push(0,1+j,1+(j+1)%steps);
  for(let i=1;i<rings;i++) for(let j=0;j<steps;j++){
    const a=1+(i-1)*steps+j, b=1+(i-1)*steps+(j+1)%steps, c=1+i*steps+j, e=1+i*steps+(j+1)%steps;
    faces.push(a,c,e,a,e,b);
  }
  const patch=new T.BufferGeometry();
  patch.setAttribute('position',new T.Float32BufferAttribute(at,3));
  patch.setIndex(faces);
  patch.computeVertexNormals();
  return patch;
}

export function ranger(l: Look, showcase=false, startAt=0) {
  function joint(parent:T.Object3D,x:number,y:number,z=0){
    const j=new T.Group();
    j.position.set(x,y,z);
    parent.add(j);
    return j;
  }
  const dwarf=l.folk===2, human=l.folk>0, male=l.body===1;
  const build=dwarf?dwarfRig(male):undefined;
  const group=new T.Group(), hips=joint(group,0,.91), chest=joint(hips,0,.04), head=joint(chest,0,build?.head??.651,.033);
  const lower=joint(hips,0,0);
  lower.scale.set(...LEGS.stretch);
  if(build)lower.scale.set(1,build.leg,1);
  const material=(color:string)=>new T.MeshStandardMaterial({color});
  const skin=material(choices.skin[l.skin]), cloth=new T.Color(choices.tunic[l.tunic]);
  const gold=material('#efb854'), ink=material('#181426'), lip=material('#392338');
  const pearl=material('#322546');
  // An elf's eyes have a colour and a soft shine of their own; they are not lamps. A human's are plain eyes: the
  // white, an iris in brown, blue or green, a dark pupil, and no light in them.
  const eyeColour=(dwarf?['#985529','#23758a','#749139']:human?['#6b4423','#3f76a8','#5f8a5c']:['#d9962e','#5fb7c9','#cfd6e6'])[l.gaze];
  pearl.color.set(eyeColour);
  pearl.emissive.set(human&&!dwarf?'#000000':eyeColour);
  pearl.emissiveIntensity=.3;
  const white=material('#ece6dc');
  white.roughness=.45;
  const {eyes:eyeSize=1,apart=0,high=0,slant=0,lines:age=0,cheeks=0,hollow=0}=faceOf(l);
  gold.metalness=.45;
  const gem=new T.MeshStandardMaterial({emissive:'#65ffea',emissiveIntensity:1.55});
  const sphere=new T.SphereGeometry(1,16,12);
  function shape(p:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,g:T.BufferGeometry=sphere){
    const o=new T.Mesh(g,m);
    o.position.set(x,y,z); o.scale.set(w,h,d); o.castShadow=true; p.add(o);
    return o;
  }
  const width=dwarf?1:male?1.02:.84;
  chest.scale.x=width;
  head.scale.x=1/width;
  function detail(p:T.Object3D,m:T.Material,g:T.BufferGeometry){
    return shape(p,m,0,0,0,1,1,1,g);
  }
  const lock=material(choices.hair[l.hair]);
  lock.color.multiplyScalar(.62);

  gold.roughness=.29;
  lock.roughness=.57;
  skin.roughness=.7;
  const jewel=new T.OctahedronGeometry();
  if(male) lip.color.lerp(skin.color,.35).multiplyScalar(.65);
  if(build)head.scale.setScalar(build.skull);
  else head.scale.multiply(new T.Vector3(male?.64:.574,.687,.692));
  const earSkin=skin.clone();
  earSkin.vertexColors=true;
  const limbs=[-1,1].map(s=>{
    const line=(parent:T.Object3D,m:T.Material,...pts:[number,number,number,number][])=>
      detail(parent,m,sweep(pts.map(([x,y,z,r])=>[x*s,y,z,r])));
    // A human's small ear lies under hair that is let down; shown, it would poke through it (Antonia, 2026-12-29).
    const eared=!(human&&coversEars(l.style));
    if(eared) detail(head,earSkin,dwarf?dwarfEar(s):ear(s,human));
    // Earrings are a woman's ornament here: a gold bead, and for an elf a glowing stone under it.
    // A human's bead hangs at the lobe of the small round ear, close to the head.
    if(!male&&eared){
      if(dwarf){
        shape(head,gold,s*.133,-.067,.002,.009,.011,.009);
        shape(head,gold,s*.134,-.086,.004,.013,.018,.01,jewel);
      }else if(human) shape(head,gold,s*.123,-.061,-.017,.01,.01,.01);
      else{
        shape(head,gold,s*.162,-.075,-.039,.013,.013,.013);
        shape(head,gem,s*.162,-.1,-.039,.009,.021,.009,jewel);
      }
    }
    // Where the eyes sit, how large they are and how they slant is the face's (`FACES` in src/portrait.ts).
    const eye=joint(head,s*(.055+apart/1000),-.015+high/1000,(dwarf?.114:.115)-.00044*apart);
    eye.scale.setScalar(eyeSize);
    eye.rotation.y=s*.42;
    eye.rotation.z=s*((human?(male?.04:.075):male?.11:.214)+slant);
    if(human){
      // Keep pupils round after head scaling and rotation.
      const [w,h]=dwarf?(male?[.026,.0125]:[.029,.014]):male?[.0245,.0108]:[.026,.012];
      const round=dwarf?1.1:(.687*HUMAN_BUILD[1])/((male?.64:.574)*HUMAN_BUILD[0]*Math.cos(.42));
      const r=h*(dwarf?.97:.92);
      shape(eye,white,0,0,.001,w,h,.007);
      if(dwarf)detail(eye,ink,onEye(w,h,.007,r*round*1.12,r*1.12,.0011));
      detail(eye,pearl,onEye(w,h,.007,r*round,r,dwarf?.0016:.0012));
      detail(eye,ink,onEye(w,h,.007,r*(dwarf?.51:.4)*round,r*(dwarf?.51:.4),.0022));
      detail(eye,white,onEye(w,h,.007,r*(dwarf?.21:.15)*round,r*(dwarf?.21:.15),.003,-r*.34*round,r*.34));
    }else shape(eye,pearl,0,0,.001,male?.029:.033,male?.0105:.014,.007);
    if(dwarf){
      const size=male?1:1.12;
      line(eye,ink,[-.026*size,-.002,.002,.0008],[-.014*size,.009*size,.005,.0028],
        [.007*size,.012*size,.005,.0033],[.023*size,.006*size,.004,.003],[.031*size,.008,.001,.0002]);
      line(eye,lip,[-.023,-.003,.002,.0003],[0,-.012*size,.003,.0016],[.024*size,0,.002,.0003]);
    }else if(human&&male) line(eye,ink,[-.0245,-.001,.002,.001],[-.012,.0093,.006,.0032],[.009,.0106,.006,.0035],[.0255,.004,.003,.0005]);
    else if(male) line(eye,ink,[-.029,-.001,.002,.001],[-.014,.0095,.006,.0035],[.011,.011,.006,.004],[.03,.004,.003,.0005]);
    else if(human) line(eye,ink,[-.027,-.001,.002,.001],[-.013,.0108,.006,.0027],[.009,.0124,.006,.0033],[.028,.004,.003,.001]);
    else line(eye,ink,[-.033,-.001,.002,.001],[-.016,.012,.006,.003],[.011,.014,.006,.004],[.031,.006,.003,.004],[.049,.012,0,.0001]);
    // The long lashes drawn out past the corner are an elf woman's.
    if(!male&&!human) for(let i=0;i<3;i++) line(eye,ink,[.02+i*.004,.011-i*.003,.006,.0025],[.034+i*.006,.02-i*.004,.002,.0001]);
    if(human&&!dwarf) line(eye,lip,[-.021,-.005,.002,.0003],[0,male?-.0104:-.0114,.003,.001],[male?.025:.027,.002,.002,.001]);
    else if(!dwarf) line(eye,lip,[-.026,-.006,.002,.0003],[0,-.014,.003,.001],[.032,.002,.002,.001]);
    // His brows are heavy and nearly straight, low over the eyes; hers are fine and sweep up and out. That sweep,
    // far out past the temple, is an elf's: a human's brow follows the bone over the eye and ends at its corner.
    // The brow goes with the eye it lies over: as much higher, as much further out.
    const brow=(...pts:[number,number,number,number][])=>line(head,lock,...pts.map(([x,y,z,r]):[number,number,number,number]=>{
      const arch=Math.sin(Math.PI*T.MathUtils.clamp((x-.014)/.105,0,1));
      const cut=l.brow??0;
      const shape=cut===2?.012*arch:cut===3?(x-.05)*.17:cut===1?-.004*arch:0;
      const weight=[1,1.5,.87,1.22,.56][cut]*(dwarf?1.29:1);
      const lift=shape+high*.001+(x-.055)*slant-.005*age+arch*(.00045*cheeks-.006*hollow);
      return [x+apart*.001,y+lift,z-.00044*apart,r*weight*(1-.23*age-.021*cheeks-.28*hollow)];
    }));
    if(dwarf&&male) brow([.012,.003,.139,.005],[.032,.009,.14,.012],[.064,.019,.13,.013],[.087,.025,.113,.009],[.106,.02,.086,.0005]);
    else if(dwarf) brow([.017,.012,.135,.002],[.042,.024,.132,.007],[.073,.031,.116,.007],[.098,.023,.089,.001]);
    else if(human&&male) brow([.014,.014,.141,.004],[.042,.022,.141,.014],[.085,.029,.135,.011],[.12,.021,.124,.0004]);
    else if(human) brow([.018,.017,.139,.002],[.045,.031,.138,.008],[.085,.037,.133,.007],[.118,.027,.123,.0004]);
    else if(male) brow([.012,.012,.14,.004],[.04,.017,.14,.017],[.09,.028,.134,.014],[.128,.03,.128,.007],[.152,.02,.118,.0002]);
    else brow([.014,.009,.137,.002],[.042,.028,.136,.01],[.095,.045,.13,.009],[.144,.059,.146,.005],[.195,.044,.119,.0002]);
    // The arm turns about the middle of the shoulder ball, not about its top: then the ball stays where it is when
    // the arm swings forward, as a real shoulder does.
    const arm=joint(chest,s*(build?.shoulder??shoulderX(l.body)),SHOULDER,-.012), elbow=joint(arm,0,.069-SHOULDER);
    // Keep scale off the elbow so flexion cannot inflate the forearm.
    elbow.rotation.z=dwarf?0:s*Math.atan(.27);
    // The skin is bound with the arm where it was shaped: held out, for a man.
    arm.rotation.z=s*(build?.out??armOut(l.body));
    const mount=joint(elbow,0,0);
    mount.scale.set(male?.96:.78,1.19,male?.9:.72);
    const hand=joint(mount,0,.014,.025);
    hand.scale.y=.978;
    const leg=joint(lower,s*(build?.hip??.098),0), knee=joint(leg,0,-LEGS.thigh), foot=joint(knee,0,-LEGS.shin);
    return {s,arm,elbow,mount,hand,leg,knee,foot,eye};
  });


  batch(group);
  // The hands have a skin of their own: gloves colour it (`dress`).
  const mitt=skin.clone();
  // Each hand is one surface (palm, fingers, thumb) in two poses. It is modelled in metres, so the
  // stretch of the forearm joint it hangs on is taken out again; the left hand is the mirrored right.
  const palms=limbs.map(({s,hand,mount})=>{
    const made=createHand(mitt,dwarf?dwarfHand:undefined);
    made.group.position.y=-.262;
    made.group.scale.set(s/mount.scale.x,1/(mount.scale.y*hand.scale.y),1/mount.scale.z);
    if(dwarf)made.group.scale.multiplyScalar(male?1.22:1.1);
    // The hand turns on the wrist: first bent back or forward, then twisted about the forearm.
    made.group.rotation.order='YXZ';
    hand.add(made.group);
    return made;
  });
  const bodyMesh=rigBody(chest,[...limbs.map(a=>a.arm),...limbs.map(a=>a.leg),...limbs.map(a=>a.knee),...limbs.map(a=>a.elbow),...limbs.map(a=>a.foot),head],l);
  const hair=hairstyle(head,l,bodyMesh.geometry);
  // Women's first clothing is a robe with a long skirt. Men start in a laced vest and trousers,
  // which are painted onto the body, so they get no skirt.
  // Only those who wear the long robe have a skirt that swings: by their calling, until the cut of what they put
  // on says otherwise (`skirt`).
  const legLength=lower.scale.y/LEGS.stretch[1];
  let drape=l.outfit||trousered(l)?null:robe(hips,cloth,bodyMesh,legLength);
  const sparks=showcase?limbs.map(({mount})=>{
    const palm=joint(mount,0,-.353,.083);
    const fire=new T.MeshBasicMaterial({color:new T.Color(4,2.4,.28)});
    shape(palm,fire,0,0,0,.047,.047,.047,new T.IcosahedronGeometry(1));
    for(let i=0;i<13;i++){
      const a=i*2.4;
      shape(palm,fire,.079*Math.sin(a),.078*Math.cos(a),.04*Math.sin(i),.006,.014,.006,jewel);
    }
    const halo=new T.Mesh(new T.SphereGeometry(.138,20,16),new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`varying float falloff;
        void main(){vec4 v=modelViewMatrix*vec4(position,1.);
        falloff=max(0.,dot(normalize(normalMatrix*normal),normalize(-v.xyz)));
        gl_Position=projectionMatrix*v;}`,
      fragmentShader:`varying float falloff;
        void main(){gl_FragColor=vec4(1.,.62,.06,pow(falloff,5.));}`
    }));
    palm.add(halo);
    return palm;
  }):[];

  // Equipment uses the animated grip and waist, regardless of body type.
  const grip=joint(limbs[1].mount,-.022,-.278,.036);
  let gripping=false;
  const belt=joint(hips,0,.048,0);
  // A worn charm is painted onto the body's picture: a chain round the neck with a large drop below it (`charm` in
  // body.ts). It lies on the skin, so it breathes and leans with the chest by itself.
  let charmWorn:string|undefined, cordWorn:string|undefined;
  let veiled=false, sneak=0, shown=1, fadeCheck=0;
  // Two-bone reach in chest space. Aim the fingertips at a moving cheek
  // landmark, allowing the elbow to swing out clear of the ribs.
  const down=new T.Vector3(0,-1,0),axis=new T.Vector3(1,0,0);
  const finger=new T.Vector3(.016,-.39,.024);
  const align=new T.Quaternion().setFromUnitVectors(finger.clone().normalize(),down);
  const direction=new T.Vector3(),upper=new T.Vector3(),fore=new T.Vector3(),pole=new T.Vector3();
  const basis=new T.Matrix4(),rotation=new T.Quaternion();
  // Lays the fingertips of an arm on a point given in chest space (`to`), the elbow swung out towards `bent`.
  // Both are used up.
  function reach(limb:number,to:T.Vector3,bent:T.Vector3,weight:number){
    const {arm,elbow}=limbs[limb];
    to.sub(arm.position);
    const a=elbow.position.length(),b=finger.length(),distance=Math.min(to.length(),a+b-.002);
    to.normalize();
    const along=(a*a+distance*distance-b*b)/(2*distance);
    bent.addScaledVector(to,-bent.dot(to)).normalize();
    upper.copy(to).multiplyScalar(along).addScaledVector(bent,Math.sqrt(Math.max(0,a*a-along*along)));
    fore.copy(to).multiplyScalar(distance).sub(upper).normalize();
    upper.normalize();
    const bend=-Math.acos(T.MathUtils.clamp(upper.dot(fore),-1,1));
    bent.crossVectors(fore,upper).normalize();
    upper.negate();
    basis.makeBasis(bent,upper,to.crossVectors(bent,upper));
    arm.quaternion.slerp(rotation.setFromRotationMatrix(basis),weight);
    elbow.quaternion.slerp(rotation.setFromAxisAngle(axis,bend).multiply(align),weight);
  }
  function scratch(weight:number,stroke:number){
    head.updateMatrix();
    reach(0,direction.set(-.062,-.064+.012*stroke,.132).applyMatrix4(head.matrix),pole.set(-.72,-.63,1),weight);
  }
  const intoChest=new T.Matrix4();
  let staff:T.Group|undefined;
  let carried:{poles:Record<string,T.Group>;slung:T.Group;hand:Record<string,T.Group>;guard:T.Group}|undefined;
  let time=startAt, phase=0, run=0, speech=0;
  // Fighting: a pose held while a spell or a bowshot is drawn up, and short moves when it is let go.
  const STRIKE=.75;
  // How far the hands bend on the wrist and twist about the forearm when gathering, thrusting and cast over oneself.
  const WRIST={bend:[-.3,-1.15,-.4],twist:[0,0]};
  // How far a hand is turned about the forearm to lie palm down on a leg.
  const PALM_DOWN=-1.45;
  // A leap: how far off the ground the figure is, and whether it is going up (1) or coming down (-1).
  let aloft=0, rising=0;
  // How far the figure is afloat, and how far it is meant to be.
  let afloat=0, floating=0;
  let channelKind:Channel|null=null, lastKind:Channel='spell', chan=0, gathered=0;
  let strikeKind:Exclude<Strike,'flinch'>|null=null, strikeLeft=0;
  // The fight stance (Antonia, 2026-12-29: "players should have an active fight pose ... the legs need to be
  // forward backward like that, shoulders square"): held for as long as a fight is on and the figure stands. The
  // legs and the body are the same for everyone: the left foot set forward with a bent knee, the right behind it,
  // turned out, on the ball of the foot, the body a little lowered and leaning in, the shoulders square to what is
  // fought. The arms go by what is in the hands (`GUARD`): fists raised, a dagger held forward and low with the
  // free hand up, a shield before the body with the blade ready beside it, a blade alone held out with the free
  // hand at the chest, a staff in both hands across the body. Each arm is: the upper arm forward (x), out from
  // the side (z), the elbow bent (x) and turned (z), and for the weapon hand how far the grip is turned.
  const GUARD={
    fists:[[-1.02,.1,-1.5,.0,0],[-.66,.2,-2.0,.0,0]],
    dagger:[[-.82,.06,-1.75,.0,0],[-.72,.2,-.95,.0,.25]],
    shield:[[-.8,-.16,-1.3,.25,0],[-.32,.36,-1.42,.0,0]],
    blade:[[-.62,.12,-2.05,.0,0],[-1.12,.1,-.42,.0,.55]],
    staff:[[-.95,-.02,-.72,.0,0],[-.2,.24,-1.18,.0,0]],
  };
  let guarding=false, ready=0, clenched=false, stDrawn=0;
  let wielded:Carried|null=null, shielded=false, handPose:HandPose='rest';
  /** Which arms the stance takes, by what is carried. */
  const stanceOf=():keyof typeof GUARD=>staff?'staff':wielded==='dagger'?'dagger':wielded==='sword'||wielded==='saber'||wielded==='axe'||wielded==='mace'?(shielded?'shield':'blade'):'fists';
  /** Lays the hands as they were last asked for; a hand that holds something, or is a fist in the stance, stays closed while it is not casting. */
  const layHands=()=>palms.forEach((palm,i)=>palm.setPose(handPose==='rest'&&((gripping&&i===1)||(lamp&&i===0)||(clenched&&(i===1||stanceOf()==='fists'||stanceOf()==='staff')))?'grip':handPose));
  const along=new T.Vector3(), heldAt=new T.Vector3(), otherHand=new T.Vector3();
  // Sitting: the seat, whether the figure is on it or getting up, and how far down it is (0 standing, 1 seated).
  const SIT_DOWN=.6;
  let perch:Perch={top:.54,edge:.25}, sitting=false, sat=0, satDrawn=0;
  // What is being cast shows as a ball of light between the hands, in the spell's own colour.
  // The gathered light: a heart in a glow with motes circling it (spellOrb in src/sparks.ts).
  const magic=spellOrb();
  const orb=magic.group;
  orb.visible=false;
  group.add(orb);
  const palmAt=[new T.Vector3(),new T.Vector3()];
  // A bite taken: the body jerks back and comes forward again.
  const FLINCH=.5;
  let flinchLeft=0;
  // The bow shows in the forward hand only while it is used. Its arc bulges forward; the string joins the tips.
  const bowHand=limbs.find(a=>a.s<0)!.mount;
  const bow=joint(bowHand,0,-.3,.03);
  bow.scale.set(1/bowHand.scale.x,1/bowHand.scale.y,1/bowHand.scale.z);
  const inHand=longbow();
  bow.add(...inHand.parts,inHand.arrow);
  bow.visible=false;
  // What is worn over the look: gear changes the colours of the painted clothes and of the skirt.
  let garb:Garb={}, garbKey='{}', outfitNow=l.outfit;
  // What is worn beyond the painted clothes (attire.ts), each built when first worn.
  let trappingsKey='{}', cape:ReturnType<typeof cloak>|undefined, ring:T.Mesh|undefined, crown:T.Object3D|undefined, lamp:T.Group|undefined, lampGlow:boolean|string=false, wayLamp:T.Group|undefined, wayGlow=0;
  // The shoulder plates of plate armour, one for each arm in the order of `limbs`, and how far they turn with it.
  let shoulders:T.Mesh[]=[], patch:T.Mesh|undefined;
  const SHOULDER_FOLLOWS=.55;
  const lampHold=joint(limbs[0].mount,.022,-.278,.036), upright=new T.Vector3();
  let staffMake:Trappings['staff'], tintStaff:(()=>void)|undefined;
  function repaint(){
    wearMap(bodyMesh.material,bodyMap({...l,outfit:outfitNow},{...garb,charm:charmWorn,cord:cordWorn}));
  }
  // The long skirt comes and goes with what is worn: a gown has it on anyone, a shirt or armour on nobody.
  function skirt(){
    const on=!outfitNow&&!trousered(l,garb);
    if(on&&!drape)drape=robe(hips,cloth,bodyMesh,legLength);
    if(!drape)return;
    drape.mesh.visible=on;
    if(on)drape.update(time,run,phase);
  }
  // What others move, turn and size is `whole`; the figure itself stands inside it at its people's build. Humans
  // are less tall than elves and more stout (Antonia, 2026-12-29).
  const whole=new T.Group();
  whole.add(group);
  if(l.folk===1) group.scale.set(...HUMAN_BUILD);
  return {group:whole,
    /** The figure itself inside `group`: a druid's shape stands in its place while this is put away (src/forms.ts). */
    figure:group,bodyMesh,belt,
    /** Shows worn gear on the clothes. Painting is slow, so the same gear twice does nothing. */
    dress(next:Garb){
      const key=JSON.stringify(next);
      if(key===garbKey)return;
      garb=next; garbKey=key;
      repaint();
      mitt.color.copy(garb.gloves?new T.Color(garb.gloves):skin.color);
      skirt();
      if(drape)drape.mesh.material=fabric(new T.Color(garb.tunic??choices.tunic[l.tunic]),true);
    },
    setOutfit(outfit:number){
      // Changing cloth must not restart the pose or replace the skeleton.
      outfitNow=outfit;
      repaint();
      skirt();
    },
    /** Opens both hands for casting, or lets them hang relaxed. */
    /** Shows the charm that is worn round the neck, by the colour of its stone, or none. */
    charm(colour:string|undefined){
      // Painting is slow: the body is only painted anew when the charm changes.
      if(colour===charmWorn)return;
      charmWorn=colour;
      repaint();
    },
    /**
     * Shows the worn things that are shapes of their own (attire.ts): a cloak on the back, a ring and a lantern on
     * the hand that holds no weapon, a circlet or a helm, and the make of a staff. Each is built when it is first worn and taken away when it
     * is put off; the same things twice do nothing.
     */
    adorn(next:Trappings){
      const key=JSON.stringify(next);
      if(key===trappingsKey)return;
      trappingsKey=key;
      const drop=(thing:T.Object3D)=>{
        thing.removeFromParent();
        thing.traverse(part=>{
          const mesh=part as T.Mesh;
          mesh.geometry?.dispose();
          for(const used of mesh.material?[mesh.material].flat():[]){(used as T.MeshStandardMaterial).map?.dispose();used.dispose();}
        });
      };
      if(cape)drop(cape.group);
      cape=next.mantle?cloak(next.mantle):undefined;
      if(cape){
        if(dwarf)cape.group.position.z=male?-.084:-.052;
        chest.add(cape.group);
      }
      // The cloak's cord is painted round the neck; painting is slow, so only when the cloak changes.
      if(next.mantle!==cordWorn){
        cordWorn=next.mantle;
        repaint();
      }
      if(ring)drop(ring);
      ring=next.band?fingerRing(next.band):undefined;
      if(ring){
        if(dwarf)ring.scale.setScalar(1.35);
        palms[0].group.add(ring);
      }
      if(crown)drop(crown);
      // A head piece is a full helm, a hat, the open helm or a circlet; one that is only an eye patch is none of them.
      crown=!next.circlet?undefined:typeof next.helm==='string'?fullHelm(next.circlet,next.helm,{colour:eyeColour,glow:!human})
        :next.hat==='bandana'?bandana(next.circlet,hair.mesh.geometry):next.hat?tricorn(next.circlet):next.helm?helm(next.circlet):next.patch?undefined:circlet(next.circlet);
      if(crown){
        if(dwarf&&next.helm)crown.scale.multiply(new T.Vector3(1.06,1,typeof next.helm==='string'?1.16:1.13));
        head.add(crown);
      }
      if(dwarf){
        // Tuck the crown and any high coils under a helm. Keep the lengths
        // below the ears free, and carry the mane outside a worn mantle.
        hair.fit(!!next.helm,!!next.mantle);
      }
      if(patch)drop(patch);
      patch=next.patch?eyePatch():undefined;
      if(patch)head.add(patch);
      // Under a helm that covers the whole head, whatever would stick out of it is put away: hair, ears, beard,
      // and with them the eyes and brows nobody sees.
      const covered=typeof next.helm==='string';
      for(const part of head.children)if(part!==crown&&!(part instanceof T.Bone))part.visible=!covered;
      shoulders.forEach(drop);
      shoulders=next.pauldrons?limbs.map(({s,arm})=>{
        const plate=pauldron(next.pauldrons!,s,!male);
        if(dwarf)plate.scale.setScalar(male?1.64:1.28);
        plate.position.copy(arm.position);
        plate.quaternion.identity().slerp(arm.quaternion,SHOULDER_FOLLOWS);
        chest.add(plate);
        return plate;
      }):[];
      if((next.lantern||false)!==lampGlow){
        if(lamp)drop(lamp);
        lampGlow=next.lantern||false;
        lamp=next.lantern?lantern(typeof next.lantern==='string'?next.lantern:undefined):undefined;
        if(lamp)group.add(lamp);
        palms[0].setPose(lamp?'grip':'rest');
      }
      // A waylight hangs at the back of the belt, a little to one side, and goes where the hips go.
      if((next.waylight||0)!==wayGlow){
        if(wayLamp)drop(wayLamp);
        wayGlow=next.waylight||0;
        wayLamp=wayGlow?lantern('#ffcf7a'):undefined;
        if(wayLamp){
          wayLamp.scale.setScalar(.8);
          wayLamp.position.set(-.16,.05,-.2);
          // Its light is small: it shows the lantern, it does not light the wearer's back.
          for(const part of wayLamp.children)if(part instanceof T.PointLight){part.intensity=.25+.2*Math.min(wayGlow,6);part.distance=3.5;}
          hips.add(wayLamp);
        }
      }
      staffMake=next.staff;
      tintStaff?.();
      // Whatever was put on while the figure is faded has to fade with it.
      fadeCheck=1;
    },
    /**
     * Unseen: the figure goes at a sneak, low and leaning forward with short quiet steps, and is drawn half faded.
     * Its materials are its own, so nobody else fades with it.
     */
    veil(on:boolean){
      veiled=on;
    },
    /** Tells the figure it is in the air: how high above the ground, and how fast it rises (or, negative, falls). */
    /** How far the water carries the figure, from 0 (on its feet) to 1: it then swims, or treads water where it stays. */
    swim(amount:number){
      floating=amount;
    },
    leap(height:number,speed:number){
      aloft=T.MathUtils.smoothstep(height,.02,.22);
      rising=T.MathUtils.clamp(speed/2.5,-1,1);
    },
    /** Holds a pose while something is drawn up, or lets it go; `colour` is the light of what is being cast. */
    channel(kind:Channel|null,colour?:string){
      if(kind&&kind!==channelKind)gathered=0;
      channelKind=kind;
      if(kind)lastKind=kind;
      if(colour)magic.tint(colour);
    },
    /**
     * Sits the figure down on a seat (`Perch`: how high it is and how far before the hips it ends), or lets it get
     * up again. Its feet stay where they stand: the hips go back and down onto the seat behind them.
     */
    sit(on:Perch|null){
      sitting=!!on;
      if(on)perch=on;
    },
    /** One short move: a swing of the arm, a spell thrown forward, an arrow loosed, hands raised over oneself. */
    strike(kind:Strike){
      if(kind==='flinch'){flinchLeft=FLINCH;return;}
      strikeKind=kind;
      strikeLeft=STRIKE;
    },
    hands(pose:HandPose){
      handPose=pose;
      layHands();
    },
    /** Takes up the fight stance, or lets it go: told for as long as a fight is on. */
    guard(on:boolean){
      guarding=on;
    },
    /** Shows what is worn in the hands: a staff of any make (plain, a forest stick or branch, the priest's crosier, the mage's arcane staff) planted beside the figure, a bow on the back, anything else in the right hand; a shield on the left arm. */
    wield(kind:Carried|null,shield=false){
      if(!carried){
        const wood=material('#d8d2c2'), dark=material('#6a4a30'), crystal=new T.MeshStandardMaterial({color:'#12302e',emissive:'#7fe8d8',emissiveIntensity:1.6});
        const steel=new T.MeshStandardMaterial({color:'#c2c9d0',roughness:.35,metalness:.75});
        // The mage's staff, like its picture in the bag: one poleWood length of grey-brown wood, a vine of the
        // same wood wound round it, and a head that curls over into a crook with a green stone glowing in the curl.
        const pole=new T.Group();
        const poleWood=new T.MeshStandardMaterial({color:'#6b5a4a',roughness:1,flatShading:true});
        const vine=new T.MeshStandardMaterial({color:'#4a3c30',roughness:1,flatShading:true});
        const green=new T.MeshStandardMaterial({color:'#0f3a24',emissive:'#5dffa0',emissiveIntensity:1.7,flatShading:true});
        // The shaft is not straight: it wanders a finger's width as it rises, and is thickest at the foot.
        const sway=(y:number)=>new T.Vector3(.014*Math.sin(y*4.3+.6),y,.012*Math.cos(y*3.4));
        const heights=Array.from({length:15},(_,k)=>k*1.72/14);
        for(const [from,to,thick] of [[0,5,.03],[4,10,.026],[9,14,.022]] as const){
          pole.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(heights.slice(from,to+1).map(sway)),12,thick,6),poleWood));
        }
        pole.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:40},(_,k)=>{
          const y=.18+k*1.5/39, at=sway(y);
          return at.add(new T.Vector3(Math.sin(y*7.5)*.033,0,Math.cos(y*7.5)*.033));
        })),80,.008,4),vine));
        // A few knots where twigs once grew.
        for(const [y,turn] of [[.42,.5],[.83,2.4],[1.27,4.1],[1.55,1.3]])pole.add(new T.Mesh(new T.IcosahedronGeometry(.026,0).translate(sway(y).x+Math.sin(turn)*.022,y,sway(y).z+Math.cos(turn)*.022),poleWood));
        // The crook: up, over and round into a curl that ends inside itself.
        const top=sway(1.72);
        const crook=([[0,0],[.035,.14],[.02,.3],[-.07,.4],[-.18,.37],[-.235,.26],[-.2,.15],[-.12,.12],[-.065,.18],[-.075,.25]] as const).map(([x,y])=>new T.Vector3(top.x+x,1.72+y,top.z));
        for(const [from,to,thick] of [[0,4,.021],[3,7,.017],[6,9,.012]] as const){
          pole.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(crook.slice(from,to+1)),12,thick,6),poleWood));
        }
        const poleStone=new T.Mesh(new T.OctahedronGeometry(.05,0).scale(1,1.3,1),green);
        poleStone.position.set(top.x-.115,1.72+.245,top.z);
        pole.add(poleStone);
        pole.userData.spin=poleStone;
        // A staff of a make of its own has its own wood and its own light (`adorn`).
        tintStaff=()=>{
          poleWood.color.set(staffMake?.[0]??'#6b5a4a');
          vine.color.set(staffMake?.[0]??'#4a3c30').multiplyScalar(staffMake?.7:1);
          green.emissive.set(staffMake?.[1]??'#5dffa0');
        };
        tintStaff();
        // The priest's staff: pale wood bound in gold, a wrapped grip, and an open golden ring that cradles a light.
        const gold=new T.MeshStandardMaterial({color:'#e2b64e',roughness:.3,metalness:.85,emissive:'#5a3c08',emissiveIntensity:.35});
        const glow=new T.MeshStandardMaterial({color:'#ffe9b0',emissive:'#ffc860',emissiveIntensity:.9,flatShading:true});
        const ribbon=new T.MeshStandardMaterial({color:'#f4efe2',roughness:.9,side:T.DoubleSide});
        const crosier=new T.Group();
        const band=(y:number,r:number)=>new T.Mesh(new T.TorusGeometry(r,.009,5,12).rotateX(Math.PI/2).translate(0,y,0),gold);
        crosier.add(new T.Mesh(new T.CylinderGeometry(.02,.027,1.86,8).translate(0,.95,0),wood));
        crosier.add(new T.Mesh(new T.ConeGeometry(.03,.1,8).rotateX(Math.PI).translate(0,.05,0),gold));
        crosier.add(new T.Mesh(new T.CylinderGeometry(.028,.028,.3,8).translate(0,1.12,0),dark));
        crosier.add(band(.12,.03),band(.95,.03),band(1.29,.03),band(1.6,.027),band(1.84,.026));
        // The collar under the head: a flared cup with two leaves curling outward.
        crosier.add(new T.Mesh(new T.CylinderGeometry(.05,.022,.09,8).translate(0,1.9,0),gold));
        for(const side of [-1,1]){
          crosier.add(new T.Mesh(new T.ConeGeometry(.022,.16,4).rotateZ(-side*.95).translate(side*.085,1.95,0),gold));
          const tail=new T.Mesh(new T.PlaneGeometry(.026,.24,1,3).translate(0,-.12,0),ribbon);
          tail.position.set(side*.032,1.86,.012*side);
          tail.rotation.z=side*.05;
          crosier.add(tail,new T.Mesh(new T.SphereGeometry(.014,6,5).translate(side*.044,1.61,.012*side),gold));
        }
        // The ring is open at the top, and a small spire stands on each end of it.
        const ring=new T.Mesh(new T.TorusGeometry(.14,.017,6,22,Math.PI*1.7).rotateZ(Math.PI*.65),gold);
        ring.position.y=2.1;
        crosier.add(ring);
        for(const side of [-1,1])crosier.add(new T.Mesh(new T.ConeGeometry(.02,.09,5).rotateZ(-side*.45).translate(side*.085,2.25,0),gold));
        const halo=new T.Mesh(new T.IcosahedronGeometry(.062,1),glow);
        halo.position.y=2.1;
        crosier.add(halo,new T.Mesh(new T.OctahedronGeometry(.028,0).translate(0,2.32,0),glow));
        crosier.userData.spin=halo;
        // The mage's staff: dark gnarled wood bound in copper, three claws round a burning crystal, and shards that circle it.
        const gnarled=material('#3d2a22'), copper=new T.MeshStandardMaterial({color:'#b8683a',roughness:.4,metalness:.8});
        const ember=new T.MeshStandardMaterial({color:'#b0200f',emissive:'#ff2a0c',emissiveIntensity:.85,flatShading:true});
        // A shaft that leans a little this way and that, like a grown branch. Returns where it ends.
        const grown=(into:T.Group,skin:T.Material,lengths:number[],lean:number[],thick:number)=>{
          let foot=0, off=0;
          lengths.forEach((length,i)=>{
            const part=new T.Mesh(new T.CylinderGeometry(thick-.003*i,thick+.004-.003*i,length+.03,7),skin);
            part.position.set(off+lean[i]*length/2,foot+length/2,0);
            part.rotation.z=-lean[i];
            into.add(part);
            off+=lean[i]*length; foot+=length;
            if(i<lengths.length-1)into.add(new T.Mesh(new T.SphereGeometry(thick+.006-.003*i,7,5).translate(off,foot,0),skin));
          });
          return {off,foot};
        };
        const arcane=new T.Group();
        const knot=(y:number,r:number)=>new T.Mesh(new T.TorusGeometry(r,.01,5,10).rotateX(Math.PI/2).translate(0,y,0),copper);
        const {off,foot}=grown(arcane,gnarled,[.5,.48,.46,.44],[.035,-.05,.045,-.03],.03);
        arcane.add(knot(.1,.036),knot(1.05,.033),knot(1.16,.033),knot(1.84,.03));
        arcane.add(new T.Mesh(new T.CylinderGeometry(.03,.03,.11,7).translate(0,1.105,0),copper));
        const head=new T.Group();
        head.position.set(off,foot,0);
        for(let i=0;i<3;i++){
          const claw=new T.Mesh(new T.TorusGeometry(.13,.014,5,12,Math.PI*.8).rotateZ(-Math.PI*.5).translate(.02,.13,0),gnarled);
          claw.rotation.y=i*Math.PI*2/3;
          const tip=new T.Mesh(new T.ConeGeometry(.014,.06,5).rotateZ(.9).translate(.055,.27,0),copper);
          tip.rotation.y=claw.rotation.y;
          head.add(claw,tip);
        }
        const stone=new T.Mesh(new T.OctahedronGeometry(.075,0).scale(1,1.7,1),ember);
        stone.position.y=.15;
        const shards=new T.Group();
        shards.position.y=.15;
        for(let i=0;i<4;i++){
          const a=i*Math.PI/2;
          shards.add(new T.Mesh(new T.OctahedronGeometry(.02,0).scale(1,2,1).translate(Math.cos(a)*.2,.05*Math.sin(a*2+1),Math.sin(a)*.2),ember));
        }
        head.add(stone,shards);
        arcane.add(head);
        arcane.userData.spin=shards;
        arcane.userData.calm=true;
        // What a beginner carries: a stick from the forest. Bark, a fork at the top, a few leaves still on it.
        const bark=material('#6b4f36'), pale=material('#b99a6c'), leaf=new T.MeshStandardMaterial({color:'#7fae5a',roughness:.8,side:T.DoubleSide});
        const twig=(into:T.Group,x:number,y:number,turn:number,tilt:number,length:number,leaves:number)=>{
          const made=new T.Group();
          made.position.set(x,y,0);
          made.rotation.set(0,turn,-tilt);
          made.add(new T.Mesh(new T.CylinderGeometry(.007,.013,length,5).translate(0,length/2,0),bark));
          for(let i=0;i<leaves;i++){
            const blade=new T.Mesh(new T.CircleGeometry(.035,6).scale(.55,1.5,1).translate(0,.05,0),leaf);
            blade.position.y=length*(1-.3*i);
            blade.rotation.set(.5,i*2.2,(i%2?-1:1)*.9);
            made.add(blade);
          }
          into.add(made);
        };
        // The priest's: a tall walking stick, forked, with a strip of bark peeled where the hand goes.
        const stick=new T.Group();
        const walk=grown(stick,bark,[.55,.5,.45,.3],[.03,-.045,.05,-.07],.025);
        stick.add(new T.Mesh(new T.CylinderGeometry(.026,.027,.2,7).translate(.005,1.1,0),pale));
        twig(stick,walk.off,walk.foot-.02,0,.6,.24,1);
        twig(stick,walk.off,walk.foot-.02,Math.PI,.45,.3,0);
        twig(stick,.012,1.42,1.4,.9,.13,2);
        // The mage's: a shorter, crooked branch that ends in a curl, with a tuft of glowing moss caught in it.
        const branch=new T.Group();
        const bent=grown(branch,bark,[.5,.45,.4,.25],[-.05,.08,-.06,.16],.024);
        const curl=new T.Mesh(new T.TorusGeometry(.07,.012,5,10,Math.PI*1.35).rotateZ(-Math.PI*.42),bark);
        curl.position.set(bent.off-.017,bent.foot+.06,0);
        const moss=new T.Mesh(new T.IcosahedronGeometry(.022,0),new T.MeshStandardMaterial({color:'#5d8f4e',emissive:'#8fe0a0',emissiveIntensity:.45,flatShading:true}));
        moss.position.set(bent.off-.017,bent.foot+.06,0);
        branch.add(curl,moss);
        twig(branch,.015,.95,.8,1,.12,1);
        twig(branch,-.01,1.32,3.6,.8,.1,2);
        group.add(pole,crosier,arcane,stick,branch);
        const slung=new T.Group();
        // On the back: the bow, unstrung of its arrow, with its limbs along the back and its string towards the spine, and a quiver across it.
        const backBow=new T.Group();
        backBow.add(...longbow().parts);
        backBow.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0,0,1),new T.Vector3(-1,0,0),new T.Vector3(0,1,0)));
        backBow.position.set(.3,0,0);
        backBow.scale.setScalar(.9);
        const arrows=new T.Group();
        arrows.add(...quiver());
        arrows.position.set(.02,-.3,-.03);
        arrows.rotation.z=-1.25;
        slung.add(backBow,arrows);
        slung.position.set(.04,.36,-.15);
        slung.rotation.z=.75;
        chest.add(slung);
        // Whatever is held points down and forward out of the hanging hand. Each shape is made along the hand's own axis.
        const held=(...parts:T.Mesh[])=>{
          const made=new T.Group();
          made.add(...parts);
          made.scale.set(1/limbs[1].mount.scale.x,1/limbs[1].mount.scale.y,1/limbs[1].mount.scale.z);
          // Held in the fist, across the palm: the length points forward and down from the hanging arm.
          made.rotation.x=-1.15;
          made.position.set(-.012,.03,-.03);
          grip.add(made);
          return made;
        };
        const haft=(length:number)=>new T.Mesh(new T.CylinderGeometry(.014,.018,length,5).translate(0,-length/2+.06,0),dark);
        const hand={
          wand:held(new T.Mesh(new T.CylinderGeometry(.012,.018,.5,5).translate(0,-.2,0),wood),new T.Mesh(new T.OctahedronGeometry(.03,0).translate(0,-.47,0),crystal)),
          axe:held(haft(.7),new T.Mesh(new T.CylinderGeometry(.17,.17,.02,10,1,false,0,Math.PI).rotateX(Math.PI/2).translate(0,-.56,.02),steel)),
          dagger:held(haft(.14),new T.Mesh(new T.ConeGeometry(.028,.3,4).rotateX(Math.PI).translate(0,-.23,0),steel)),
          sword:held(...leafSword()),
          saber:held(...saber()),
          mace:held(haft(.55),new T.Mesh(new T.DodecahedronGeometry(.075,0).translate(0,-.52,0),steel)),
          sling:held(...sling()),
        };
        const guard=new T.Group();
        guard.add(...roundShield());
        guard.scale.set(1/limbs[0].mount.scale.x,1/limbs[0].mount.scale.y,1/limbs[0].mount.scale.z);
        guard.position.set(-.07,-.16,.02);
        limbs[0].mount.add(guard);
        carried={poles:{staff:pole,crosier,arcane,stick,branch},slung,hand,guard};
      }
      for(const [name,shape] of Object.entries(carried.poles)) shape.visible=name===kind;
      carried.slung.visible=kind==='bow';
      for(const [name,shape] of Object.entries(carried.hand)) shape.visible=name===kind;
      carried.guard.visible=shield;
      gripping=!!kind&&kind in carried.hand;
      wielded=kind;
      shielded=shield;
      // A staff that is put away stands upright again the next time it is taken up.
      if(staff)staff.quaternion.identity();
      staff=kind?carried.poles[kind]:undefined;
      layHands();
    },
    holdStaff(prop:T.Group){
      staff=prop;
      group.add(prop);
    },
    /** `stride`, from 0 to 1, says how much of a run the going is: 1 is a player's run, less is a walk with shorter and slower steps. */
    update(dt:number,moving:boolean,speaking=false,stride=1){
    speech+=(Number(speaking && !moving)-speech)*(1-Math.exp(-dt*6));
    // The stride: a calm walking pace, not a scurry.
    sneak+=((veiled?1:0)-sneak)*(1-Math.exp(-dt*7));
    // Faded while unseen. The whole figure is gone through only while the fading changes, and now and then while
    // it lasts, so gear put on in hiding fades too.
    const faded=1-.5*sneak;
    if(Math.abs(faded-shown)>.004||(veiled&&(fadeCheck+=dt)>.6)){
      shown=faded; fadeCheck=0;
      group.traverse(o=>{
        const used=(o as T.Mesh).material;
        if(!used)return;
        for(const m of Array.isArray(used)?used:[used]){
          m.userData.full??={opacity:m.opacity,transparent:m.transparent};
          const full=m.userData.full as {opacity:number;transparent:boolean};
          const clear=shown<.996;
          if(m.transparent!==(clear||full.transparent)){m.transparent=clear||full.transparent;m.needsUpdate=true;}
          m.opacity=full.opacity*(clear?shown:1);
        }
      });
    }
    time+=dt; phase+=dt*10.5*(1-.4*sneak)*stride;
    run+=((moving?stride:0)-run)*(1-Math.exp(-dt*13));
    const breath=Math.sin(time*1.72)*(1-run), swing=Math.sin(phase)*run;
    const idle=(1-run)*(1-speech), beat=time%14;
    const ease=T.MathUtils.smoothstep, mix=T.MathUtils.lerp;
    const sp=strikeKind?1-strikeLeft/STRIKE:0, struck=strikeKind;
    if(strikeKind&&(strikeLeft-=dt)<=0)strikeKind=null;
    chan+=((channelKind?1:0)-chan)*(1-Math.exp(-dt*10));
    const bowW=Math.max(lastKind==='bow'?chan:0,struck==='loose'?1-sp:0);
    // Casting has three poses of its own. Gathering: side-on to the target, crouched, the front leg raised, both
    // hands round the ball of light, the head turned to look over the shoulder. Thrusting: the arms straight ahead
    // with a step, when the spell is let go, and held for as long as a spell is kept up. Over oneself: both hands
    // raised, for what is cast on the caster.
    const thrust=Math.max(lastKind==='hold'?chan:0,struck==='throw'?ease(sp,0,.18)*(1-ease(sp,.55,1)):0);
    const gather=(lastKind==='spell'?chan:0)*(1-thrust);
    const over=Math.max(lastKind==='self'?chan:0,struck==='self'?Math.sin(Math.PI*sp):0);
    // Down on one knee over what lies on the ground, the back bent to it, both hands busy with it.
    const stoop=lastKind==='stoop'?chan:0;
    bow.visible=bowW>.05;
    // The string comes back with an arrow on it while a shot is drawn, and springs straight when it is loosed.
    inHand.draw(lastKind==='bow'?chan:0,channelKind==='bow'&&chan>.15);
    // There is one bow: while it is in the hand it is not on the back as well (the first thing slung there; the quiver stays).
    if(carried)carried.slung.children[0].visible=!bow.visible;
    const touch=idle*ease(beat,3.05,4.02)*(1-ease(beat,4.93,5.98));
    // The show of light in the creator is a mage's and a priest's: a warrior or a rogue does not conjure while
    // standing about (Antonia, 2026-12-29).
    const cast=showcase&&(l.calling===0||l.calling===2)?idle*ease(beat,8,9.3)*(1-ease(beat,10.45,11.8)):0;
    sparks.forEach((p,i)=>{
      p.visible=cast>.28;
      p.scale.setScalar(Math.max(.001,(cast-.28)*1.36*(1+.11*Math.sin(time*8+i))));
      p.rotation.set(time*1.6,time*2,i+time*.8);
    });
    // With short shins the weight settles earlier, as the leading heel lands.
    const rise=dwarf?.003+.022*Math.sin(2*phase):-.037*Math.cos(2*phase)-.014;
    hips.position.y=LEGS.hip*lower.scale.y+run*rise;
    const shift=.018*Math.sin(time*.94)*(1-run);
    bodyMesh.morphTargetInfluences![0]=.5*(1+breath);
    chest.position.x=shift*.52;
    chest.rotation.set(.19*run-.01*breath,.16*swing+.023*Math.sin(time*.85)*idle,shift);
    head.rotation.set(.035-.15*run+.024*breath+.066*touch,.123*Math.sin(time*.75)*(1-run)-.13*swing,.12*touch-.6*shift);
    head.rotation.x+=speech*.07*Math.sin(time*5);
    if(flinchLeft>0){
      flinchLeft=Math.max(flinchLeft-dt,0);
      const jolt=Math.sin((1-flinchLeft/FLINCH)*Math.PI);
      chest.rotation.x-=.38*jolt;
      chest.rotation.z+=.12*jolt;
      head.rotation.x-=.3*jolt;
      hips.position.y-=.05*jolt;
    }
    hips.rotation.y=-.3*gather;
    // The sneak: knees bent under a lowered body, the back leaning forward, the head up to look ahead.
    hips.position.y-=.05*sneak*(1-stoop);
    chest.rotation.x+=.34*sneak*(1-stoop);
    head.rotation.x-=.22*sneak*(1-stoop);
    hips.position.y-=.46*stoop;
    chest.rotation.x+=.92*stoop;
    head.rotation.x-=.1*stoop;
    chest.rotation.x+=aloft*(-.1*rising-.04);
    // Afloat and under way, the body lies forward in the water and the head is held up out of it. At rest it
    // stands in the water, bobbing, and treads it.
    afloat+=(floating-afloat)*(1-Math.exp(-dt*5));
    const stroke=afloat*run, tread=afloat*(1-run), glide=.5+.5*Math.cos(phase*.42);
    hips.rotation.x=.95*stroke+.1*tread;
    hips.position.y+=.2*stroke+.025*Math.sin(time*2.3)*afloat;
    chest.rotation.x-=.19*stroke;
    head.rotation.x-=.8*stroke+.08*tread;
    hips.position.y-=(.08*gather+.05*thrust)*(drape?.mesh.visible?.22:1);
    chest.rotation.y+=-.75*gather+.18*thrust;
    chest.rotation.x+=.2*gather+.1*thrust-.08*over;
    head.rotation.y+=.9*gather-.14*thrust;
    head.rotation.x-=.06*gather+.3*over;
    // Sitting down and getting up: the hips travel back and down over the planted feet, and the back leans
    // forward on the way, as it does when someone lowers themselves onto a seat.
    sat=T.MathUtils.clamp(sat+(sitting?dt:-dt)/SIT_DOWN,0,1);
    const sit=ease(sat,0,1), pose=seated(perch.top,sit,lower.scale.y,lower.scale.z), full=seated(perch.top,1,lower.scale.y,lower.scale.z);
    hips.position.y-=pose.drop;
    hips.position.z=-pose.back;
    if(sit>0){
      const onTheWay=Math.sin(Math.PI*sit);
      chest.rotation.x+=.32*onTheWay-.03*sit;
      head.rotation.x-=.2*onTheWay;
    }
    // The fight stance gives way to every other thing the body does: walking, swimming, sitting, kneeling, sneaking.
    ready+=((guarding?1:0)-ready)*(1-Math.exp(-dt*7));
    const st=ready*(1-run)*(1-afloat)*(1-sit)*(1-stoop)*(1-sneak)*(1-aloft);
    // Under a long robe the legs only move a little, here as in every other pose.
    const under=drape?.mesh.visible?.22:1;
    const guard=GUARD[stanceOf()];
    if(st>.001){
      // Lowered onto bent knees and never quite still: the weight shifts from foot to foot.
      hips.position.y-=st*(.068*under+.006*Math.sin(time*4.4));
      chest.rotation.x+=st*(.13+.012*Math.sin(time*4.4));
      chest.rotation.z+=st*.02*Math.sin(time*2.2);
      head.rotation.x-=st*.1;
    }
    if(clenched!==ready>.5){
      clenched=ready>.5;
      layHands();
    }
    // The weapon is turned in the hand so that it points at what is fought.
    grip.rotation.x=st*guard[1][4];
    hair.stream(.38*run+.03*Math.sin(time*2)+.05*run*Math.sin(phase*2));
    for(const {s,arm,elbow,leg,knee,foot,eye} of limbs){
      eye.scale.y=eyeSize*(1-.2*age)*Math.min(1,Math.abs(time%4.7-3)*13+.05);
      arm.position.y=SHOULDER+.0035*breath;
      arm.rotation.set(s*swing*.74+.15*run+(.127+.033*s*Math.sin(time*1.28))*idle*(1-cast),0,s*((dwarf?.32-.06*run:male?MAN_ARMS-.06*run:.202)+.015*breath+cast*(.83+.082*Math.sin(time*2+s))));
      elbow.rotation.set(-.258-run*.862-cast*.342,0,s*(-.09*(1-run)+cast*(.75+.12*Math.sin(time*2))));
      if(s<0){
        elbow.rotation.x-=speech*(.84+.25*Math.sin(time*3.4));
        arm.rotation.z-=speech*.14;
        // A lantern is held a little before the hip, where it lights the way. (This is the hand that holds no weapon.)
        if(lamp){
          elbow.rotation.x-=.62*(1-.55*run);
          arm.rotation.z-=.09;
        }
      }else if(staff){
        elbow.rotation.x-=1.08*(1-run);
        arm.rotation.z+=.16;
      }
      if(st>.001){
        const [forward,out,bend,turn]=guard[s<0?0:1];
        arm.rotation.x=mix(arm.rotation.x,forward+.025*Math.sin(time*3.3+s),st);
        arm.rotation.z=mix(arm.rotation.z,s*out,st);
        elbow.rotation.x=mix(elbow.rotation.x,bend+.03*Math.sin(time*3.3+s+1),st);
        elbow.rotation.z=mix(elbow.rotation.z,s*turn,st);
      }
      if(gather>.001){
        // The hands come together in front of the turned chest, trembling a little with the gathered light.
        arm.rotation.x=mix(arm.rotation.x,-.62+.03*Math.sin(time*11+s),gather);
        arm.rotation.z=mix(arm.rotation.z,s*.02,gather);
        elbow.rotation.x=mix(elbow.rotation.x,-1.2,gather);
        elbow.rotation.z=mix(elbow.rotation.z,0,gather);
      }
      if(thrust>.001){
        arm.rotation.x=mix(arm.rotation.x,-1.5+.03*Math.sin(time*11+s),thrust);
        arm.rotation.z=mix(arm.rotation.z,s*.12,thrust);
        elbow.rotation.x=mix(elbow.rotation.x,-.12,thrust);
      }
      if(stoop>.001){
        // The hands reach down in front and work by turns.
        const busy=Math.sin(time*7+s*1.4);
        arm.rotation.x=mix(arm.rotation.x,-.98+.1*busy,stoop);
        arm.rotation.z=mix(arm.rotation.z,-s*.08,stoop);
        elbow.rotation.x=mix(elbow.rotation.x,-.32-.18*busy,stoop);
        elbow.rotation.z=mix(elbow.rotation.z,0,stoop);
      }
      if(over>.001){
        arm.rotation.x=mix(arm.rotation.x,-.3,over);
        arm.rotation.z=mix(arm.rotation.z,s*2.4,over);
        elbow.rotation.x=mix(elbow.rotation.x,-.6,over);
        elbow.rotation.z=mix(elbow.rotation.z,0,over);
      }
      if(bowW>.001){
        // The bow arm straight ahead, the other hand drawn back to the cheek; it springs open on release.
        arm.rotation.x=mix(arm.rotation.x,s<0?-1.5:-1.2,bowW);
        arm.rotation.z=mix(arm.rotation.z,s<0?s*.12:s*.34,bowW);
        elbow.rotation.x=mix(elbow.rotation.x,s<0?-.08:struck==='loose'?-1.7+1.1*sp:-1.7,bowW);
      }
      if(struck==='swing'&&s>0){
        // Wind up over the shoulder, then bring the arm down and forward.
        const hit=ease(sp,.3,.7), hold=1-ease(sp,.75,1);
        arm.rotation.x=mix(arm.rotation.x,mix(-2.7*Math.min(sp/.3,1),-.45,hit),hold);
        elbow.rotation.x=mix(elbow.rotation.x,-.9*(1-hit)-.1,hold);
      }
      // At a sneak the stride is short and the knees stay bent, which is what lowers the body.
      leg.rotation.x=-s*swing*.58*(1-.35*sneak)-.18*run-.34*sneak;
      knee.rotation.x=run*(.283+.87*Math.max(0,s*Math.cos(phase)))+.66*sneak;
      foot.rotation.x=-.42*run*(.283+.87*Math.max(0,s*Math.cos(phase)))-.3*sneak;
      foot.rotation.y=s*.105*(1-run);
      if(st>.001){
        // One foot before the other: the left leads on a bent knee, the right stands behind it on the ball of the foot.
        leg.rotation.x=mix(leg.rotation.x,(s<0?-.5:.35)*under,st);
        knee.rotation.x=mix(knee.rotation.x,(s<0?.6:.12)*under,st);
        foot.rotation.x=mix(foot.rotation.x,(s<0?-.1:-.3)*under,st);
        foot.rotation.y=mix(foot.rotation.y,s<0?-.04:.55,st);
      }
      // A long robe does not follow a leg: under one, the legs only move a little, so they stay inside it.
      const stride=drape?.mesh.visible?.22:1;
      if(aloft>.001){
        // In the air the stride stops. Going up, the knees are drawn in, one higher than the other, and the arms
        // swing up; coming down, the legs reach for the ground and the arms spread for balance.
        const tuck=aloft*ease(rising,-.5,.5), reach=aloft-tuck;
        leg.rotation.x=mix(mix(leg.rotation.x,(s>0?-1:-.45)*stride,tuck),(s>0?-.22:.12)*stride,reach);
        knee.rotation.x=mix(mix(knee.rotation.x,(s>0?1.45:1.05)*stride,tuck),.3*stride,reach);
        foot.rotation.x=mix(mix(foot.rotation.x,.35,tuck),.3,reach);
        arm.rotation.x=mix(mix(arm.rotation.x,-.85,tuck),-.25,reach);
        arm.rotation.z=mix(mix(arm.rotation.z,s*.35,tuck),s*.95,reach);
        elbow.rotation.x=mix(mix(elbow.rotation.x,-.6,tuck),-.35,reach);
      }
      if(afloat>.001){
        // Swimming, both arms reach forward together, sweep out and back and come in again under the chest, while
        // the legs kick by turns. Treading water, the hands scull at the sides and the legs pedal.
        const scull=Math.sin(time*3.1+s);
        arm.rotation.x=mix(arm.rotation.x,mix(-.55+.14*scull,mix(-.95,-2.75,glide),run),afloat);
        arm.rotation.z=mix(arm.rotation.z,s*mix(.85+.2*scull,mix(1.1,.1,glide),run),afloat);
        elbow.rotation.x=mix(elbow.rotation.x,mix(-.75,mix(-1.45,-.08,glide),run),afloat);
        elbow.rotation.z=mix(elbow.rotation.z,0,afloat);
        const kick=s*Math.sin(run>.5?phase*.84:time*3.1);
        leg.rotation.x=mix(leg.rotation.x,(-.3*kick-.12)*stride,afloat);
        knee.rotation.x=mix(knee.rotation.x,(.35+.3*Math.max(0,kick))*stride,afloat);
        foot.rotation.x=mix(foot.rotation.x,.5,afloat);
      }
      if(stoop>.001){
        // One knee on the ground with the shin laid back, the other leg set in front with its foot flat.
        leg.rotation.x=mix(leg.rotation.x,s>0?-1.42:.22,stoop);
        knee.rotation.x=mix(knee.rotation.x,s>0?1.55:1.72,stoop);
        foot.rotation.x=mix(foot.rotation.x,s>0?-.13:.6,stoop);
      }
      if(gather>.001){
        // The leg towards the target is drawn up, the other one bends under the crouch.
        leg.rotation.x=mix(leg.rotation.x,(s>0?-1.05:-.42)*stride,gather);
        knee.rotation.x=mix(knee.rotation.x,(s>0?1.5:.84)*stride,gather);
        foot.rotation.x=mix(foot.rotation.x,(s>0?.25:-.42)*stride,gather);
      }
      if(dwarf){
        // A broad planted stance closes up for a stride or a seat.
        leg.rotation.z=s*.103*(1-run)*(1-sit)*(1-afloat)*(1-stoop)*under;
        foot.rotation.z=-leg.rotation.z;
      }
      if(thrust>.001){
        // The raised leg comes down in front, the other one steps back behind it.
        leg.rotation.x=mix(leg.rotation.x,(s>0?-.38:.42)*stride,thrust);
        leg.rotation.z=mix(leg.rotation.z,s>0?0:.12*stride,thrust);
        knee.rotation.x=mix(knee.rotation.x,(s>0?.3:.38)*stride,thrust);
        foot.rotation.x=mix(foot.rotation.x,(s>0?.08:.2)*stride,thrust);
      }else if(!dwarf)leg.rotation.z=s*.07*st*under;
      if(sit>.001){
        // The thighs lie on the seat and the shins hang from the knees, one foot a little before the other. The
        // feet stand flat, or point down where the seat is too high for them to reach the floor.
        leg.rotation.x=mix(leg.rotation.x,-full.thigh,sit);
        knee.rotation.x=mix(knee.rotation.x,full.thigh-full.shin-s*.05,sit);
        foot.rotation.x=mix(foot.rotation.x,full.shin+s*.05+Math.min(full.hang*4,.55),sit);
      }
    }
    if(build&&run>0&&run<.98){
      // A slow step has no flight phase. Evaluate the heel or toe of each
      // foot in the leg frame and carry the hips over the supporting boot.
      let support=0;
      for(const {leg,knee,foot} of limbs){
        const thigh=leg.rotation.x, shin=thigh+knee.rotation.x, tilt=shin+foot.rotation.x;
        const sole=(LEGS.hip-LEGS.thigh-LEGS.shin)*Math.cos(tilt)+(tilt>0?.227:-.082)*Math.sin(tilt);
        support=Math.max(support,build.leg*(LEGS.thigh*Math.cos(thigh)+LEGS.shin*Math.cos(shin)+sole));
      }
      const walking=ease(run,0,.1)*(1-ease(run,.65,.98))*(1-sit)*(1-afloat)*(1-aloft)*(1-stoop)*(1-sneak)*(1-gather)*(1-thrust)*(1-st);
      hips.position.y=mix(hips.position.y,support,walking);
    }
    if(sit>.001){
      // Seated, the hands rest on the legs: the fingertips at the knees, on top of a skirt if one is worn, the
      // forearms along the thighs and the elbows hanging at the sides. A hand that holds a staff keeps it planted
      // beside the knee.
      chest.updateMatrix();
      intoChest.copy(chest.matrix).invert();
      const onLap=.95, over=drape?.mesh.visible?.125:.11;
      limbs.forEach(({s},i)=>{
        if(s>0&&staff)return;
        direction.set(s*.11,over-onLap*LEGS.thigh*lower.scale.y*Math.cos(full.thigh),onLap*LEGS.thigh*lower.scale.z*Math.sin(full.thigh)).applyMatrix4(intoChest);
        reach(i,direction,pole.set(s*.15,-.8,-.6),sit);
      });
    }
    if(touch>0)scratch(touch,Math.sin((beat-4.02)*15));
    // Gathering, the hands cup the ball. Thrusting, they are bent back and spread, so the target sees the palms and
    // not the fingertips.
    // A hand that rests on a leg is turned palm down, so it lies flat on it.
    palms.forEach((palm,i)=>palm.group.rotation.set(WRIST.bend[0]*gather+WRIST.bend[1]*thrust+WRIST.bend[2]*over,limbs[i].s*(WRIST.twist[0]*gather+WRIST.twist[1]*thrust+(limbs[i].s>0&&staff?0:PALM_DOWN*sit)),0));
    // The ball of light lies between the two hands while something is drawn up, and grows as it gathers.
    const drawn=channelKind&&channelKind!=='bow'&&channelKind!=='stoop'?chan:0;
    orb.visible=drawn>.05;
    if(orb.visible){
      magic.update(time);
      gathered+=dt;
      group.updateWorldMatrix(true,true);
      // Between the palms; cast over oneself, it floats above the head.
      palms.forEach((palm,i)=>palm.group.localToWorld(palmAt[i].set(0,-.075,0)));
      orb.position.copy(palmAt[0]).add(palmAt[1]).multiplyScalar(.5);
      group.worldToLocal(orb.position);
      if(channelKind==='self')orb.position.y+=.1;
      orb.scale.setScalar(drawn*(.03+.035*Math.min(gathered/1.5,1))*(1+.1*Math.sin(time*9)));
    }
    // The skirt is laid anew while the figure sits down or gets up, and follows the bent legs for as long as it sits.
    // The same while the fight stance is taken up or let go: the legs under the skirt change their places.
    if(drape?.mesh.visible)drape.update(time,run,phase,stoop>.001||sneak>.01||sit!==satDrawn||Math.abs(st-stDrawn)>.002,sit>0?{
      sat:sit,thigh:pose.thigh,shin:pose.shin,knee:LEGS.thigh*lower.scale.y,flat:lower.scale.z/lower.scale.y,
      seat:perch.top-hips.position.y,edge:perch.edge-full.back-hips.position.z,floor:-hips.position.y}:undefined);
    satDrawn=sit;
    stDrawn=st;
    shoulders.forEach((plate,i)=>plate.quaternion.identity().slerp(limbs[i].arm.quaternion,SHOULDER_FOLLOWS));
    if(cape){
      // The cloak hangs by its own weight however the chest leans, streams out behind a runner and lifts in a fall.
      // In the water it lies along the back.
      upright.set(0,1,0).applyQuaternion(chest.quaternion).applyQuaternion(hips.quaternion);
      cape.hang(Math.atan2(upright.z,upright.y)*(1-afloat),.4*run+.45*aloft*Math.max(0,-rising)+.025*Math.sin(time*1.3),time,run,hips.position.y+.485);
    }
    if(lamp){
      // The lantern hangs from the hand that holds no weapon and stays upright, swaying a little with each step.
      lamp.visible=afloat<.5;
      lampHold.getWorldPosition(lamp.position);
      group.worldToLocal(lamp.position);
      lamp.rotation.set(.1*run*Math.sin(phase*2),0,.05*Math.sin(time*2.1)+.08*run*Math.cos(phase));
    }
    if(staff){
      // Nobody swims with a staff in the hand: it is out of sight while the water carries its owner.
      staff.visible=afloat<.5;
      // Keep the shaft upright and planted as the hand breathes. In the fight stance it leaves the ground and lies
      // in both hands: it runs from the right hand through the left, held a good way up from its foot.
      grip.getWorldPosition(heldAt);
      group.worldToLocal(heldAt);
      if(st>.001){
        palms[0].group.localToWorld(otherHand.set(0,-.075,0));
        group.worldToLocal(otherHand);
        along.copy(otherHand).sub(heldAt).normalize().multiplyScalar(st).add(direction.set(0,1-st,0)).normalize();
        staff.quaternion.setFromUnitVectors(direction.set(0,1,0),along);
        staff.position.copy(heldAt).addScaledVector(along,-mix(heldAt.y,.62,st));
      }else{
        staff.quaternion.identity();
        staff.position.set(heldAt.x,0,heldAt.z);
      }
      // The light in a priest's ring pulses; the shards round a mage's crystal only circle.
      const spin=staff.userData.spin as T.Object3D|undefined;
      if(spin){
        spin.rotation.y=time*.9;
        if(!staff.userData.calm)spin.scale.setScalar(1+.09*Math.sin(time*2.3));
      }
    }
  }};
}
