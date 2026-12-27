import {hairstyle} from './hair.ts';
import {bodyMap,inTrousers,rigBody,shoulderX,type Garb} from './body.ts';
import {fabric} from './fabric.ts';
import {robe} from './robe.ts';
import {createHand,type HandPose} from './hand.ts';
import {batch, sweep, ear} from './sculpt.ts';
import * as T from 'three';
import { choices, type Look } from '../shared/protocol.ts';
import type { Carried } from './bag.ts';

/** `startAt` is where in its 14-second idle routine the figure begins; figures that stand together get different ones. */
export function ranger(l: Look, showcase=false, startAt=0) {
  function joint(parent:T.Object3D,x:number,y:number,z=0){
    const j=new T.Group();
    j.position.set(x,y,z);
    parent.add(j);
    return j;
  }
  const group=new T.Group(), hips=joint(group,0,.91), chest=joint(hips,0,.04), head=joint(chest,0,.651,.033);
  const lower=joint(hips,0,0);
  lower.scale.set(.9,1.22,.96);
  const material=(color:string)=>new T.MeshStandardMaterial({color});
  const skin=material(choices.skin[l.skin]), cloth=new T.Color(choices.tunic[l.tunic]);
  const gold=material('#efb854'), ink=material('#181426'), lip=material('#392338');
  const pearl=material('#322546');
  // Eyes have a colour and a soft shine of their own; they are not lamps.
  const eyeColour=['#d9962e','#5fb7c9','#cfd6e6'][l.gaze];
  pearl.color.set(eyeColour);
  pearl.emissive.set(eyeColour);
  pearl.emissiveIntensity=.3;
  gold.metalness=.45;
  const gem=new T.MeshStandardMaterial({emissive:'#65ffea',emissiveIntensity:1.55});
  const sphere=new T.SphereGeometry(1,16,12);
  function shape(p:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,g:T.BufferGeometry=sphere){
    const o=new T.Mesh(g,m);
    o.position.set(x,y,z); o.scale.set(w,h,d); o.castShadow=true; p.add(o);
    return o;
  }
  const male=l.body===1, width=male?1.02:.84;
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
  head.scale.multiply(new T.Vector3(male?.64:.574,.687,.692));
  const earSkin=skin.clone();
  earSkin.vertexColors=true;
  const limbs=[-1,1].map(s=>{
    const line=(parent:T.Object3D,m:T.Material,...pts:number[][])=>
      detail(parent,m,sweep(pts.map(([x,y,z,r])=>[x*s,y,z,r])));
    detail(head,earSkin,ear(s));
    shape(head,gold,s*.162,-.075,-.039,.013,.013,.013);
    shape(head,gem,s*.162,-.1,-.039,.009,.021,.009,jewel);
    const eye=joint(head,s*.055,-.015,.115);
    eye.rotation.y=s*.42;
    // A man's eyes are narrower and sit level, without the long line drawn out past the corner.
    eye.rotation.z=s*(male?.11:.214);
    shape(eye,pearl,0,0,.001,male?.029:.033,male?.0105:.014,.007);
    if(male) line(eye,ink,[-.029,-.001,.002,.001],[-.014,.0095,.006,.0035],[.011,.011,.006,.004],[.03,.004,.003,.0005]);
    else line(eye,ink,[-.033,-.001,.002,.001],[-.016,.012,.006,.003],[.011,.014,.006,.004],[.031,.006,.003,.004],[.049,.012,0,.0001]);
    if(!male) for(let i=0;i<3;i++) line(eye,ink,[.02+i*.004,.011-i*.003,.006,.0025],[.034+i*.006,.02-i*.004,.002,.0001]);
    line(eye,lip,[-.026,-.006,.002,.0003],[0,-.014,.003,.001],[.032,.002,.002,.001]);
    // His brows are heavy and nearly straight, low over the eyes; hers are fine and sweep up and out.
    if(male) line(head,lock,[.012,.012,.14,.004],[.04,.017,.14,.017],[.09,.028,.134,.014],[.128,.03,.128,.007],[.152,.02,.118,.0002]);
    else line(head,lock,[.014,.009,.137,.002],[.042,.028,.136,.01],[.095,.045,.13,.009],[.144,.059,.146,.005],[.195,.044,.119,.0002]);
    const arm=joint(chest,s*shoulderX(l.body),.399,-.012), elbow=joint(arm,0,-.33);
    // Keep scale off the elbow so flexion cannot inflate the forearm.
    elbow.rotation.z=s*Math.atan(.27);
    const mount=joint(elbow,0,0);
    mount.scale.set(male?.96:.78,1.19,male?.9:.72);
    const hand=joint(mount,0,.014,.025);
    hand.scale.y=.978;
    const leg=joint(lower,s*.098,0), knee=joint(leg,0,-.42), foot=joint(knee,0,-.402);
    return {s,arm,elbow,mount,hand,leg,knee,foot,eye};
  });


  batch(group);
  // Each hand is one surface (palm, fingers, thumb) in two poses. It is modelled in metres, so the
  // stretch of the forearm joint it hangs on is taken out again; the left hand is the mirrored right.
  const palms=limbs.map(({s,hand,mount})=>{
    const made=createHand(skin);
    made.group.position.y=-.262;
    made.group.scale.set(s/mount.scale.x,1/(mount.scale.y*hand.scale.y),1/mount.scale.z);
    hand.add(made.group);
    return made;
  });
  const hair=hairstyle(head,l);
  const bodyMesh=rigBody(chest,[...limbs.map(a=>a.arm),...limbs.map(a=>a.leg),...limbs.map(a=>a.knee),...limbs.map(a=>a.elbow),...limbs.map(a=>a.foot),head],l);
  // Women's first clothing is a robe with a long skirt. Men start in a laced vest and trousers,
  // which are painted onto the body, so they get no skirt.
  // Only those who wear the long robe have a skirt that swings.
  const robed=!inTrousers(l);
  let drape=l.outfit||!robed?null:robe(hips,cloth,bodyMesh);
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
  // A worn charm: a thin cord round the neck and a pendant on the breastbone. It hangs on the chest,
  // so it breathes and leans with it; the chest's widening is taken out again so the cord stays round.
  const necklace=joint(chest,0,0,0);
  necklace.scale.x=1/width;
  necklace.visible=false;
  const cord=new T.Mesh(new T.TorusGeometry(1,.045,6,28),material('#3a2c22'));
  cord.position.set(0,.487,.04); cord.rotation.x=-.98; cord.scale.set(.1,.128,.1);
  necklace.add(cord);
  const pendantSkin=new T.MeshStandardMaterial({roughness:.25,metalness:.1});
  const pendant=new T.Mesh(new T.OctahedronGeometry(1),pendantSkin);
  pendant.position.set(0,.418,.128);
  necklace.add(pendant);
  const charms:Record<string,{colour:string;glow:number;size:[number,number,number]}>={
    'dewglass-charm':{colour:'#8fe6dc',glow:.35,size:[.024,.034,.016]},
    'ring-shard-pendant':{colour:'#b9a8e6',glow:.2,size:[.019,.046,.013]},
  };
  // Two-bone reach in chest space. Aim the fingertips at a moving cheek
  // landmark, allowing the elbow to swing out clear of the ribs.
  const down=new T.Vector3(0,-1,0),axis=new T.Vector3(1,0,0);
  const finger=new T.Vector3(.016,-.39,.024);
  const align=new T.Quaternion().setFromUnitVectors(finger.clone().normalize(),down);
  const direction=new T.Vector3(),upper=new T.Vector3(),fore=new T.Vector3(),pole=new T.Vector3();
  const basis=new T.Matrix4(),rotation=new T.Quaternion();
  function scratch(weight:number,stroke:number){
    const {arm,elbow}=limbs[0];
    head.updateMatrix();
    direction.set(-.062,-.064+.012*stroke,.132).applyMatrix4(head.matrix).sub(arm.position);
    const distance=direction.length(),a=elbow.position.length(),b=finger.length();
    direction.normalize();
    const along=(a*a+distance*distance-b*b)/(2*distance);
    pole.set(-.72,-.63,1);
    pole.addScaledVector(direction,-pole.dot(direction)).normalize();
    upper.copy(direction).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)));
    fore.copy(direction).multiplyScalar(distance).sub(upper).normalize();
    upper.normalize();
    const bend=-Math.acos(T.MathUtils.clamp(upper.dot(fore),-1,1));
    pole.crossVectors(fore,upper).normalize();
    upper.negate();
    basis.makeBasis(pole,upper,direction.crossVectors(pole,upper));
    arm.quaternion.slerp(rotation.setFromRotationMatrix(basis),weight);
    elbow.quaternion.slerp(rotation.setFromAxisAngle(axis,bend).multiply(align),weight);
  }
  let staff:T.Group|undefined;
  let carried:{poles:Record<string,T.Group>;slung:T.Group;hand:Record<string,T.Group>;guard:T.Group}|undefined;
  let time=startAt, phase=0, run=0, speech=0;
  // Fighting: a pose held while a spell or a bowshot is drawn up, and short moves when it is let go.
  const STRIKE=.75;
  let channelKind:'spell'|'bow'|null=null, lastKind:'spell'|'bow'='spell', chan=0;
  let strikeKind:'swing'|'throw'|'loose'|null=null, strikeLeft=0;
  // A bite taken: the body jerks back and comes forward again.
  const FLINCH=.5;
  let flinchLeft=0;
  // The bow shows in the forward hand only while it is used. Its arc bulges forward; the string joins the tips.
  const bowHand=limbs.find(a=>a.s<0)!.mount;
  const bow=joint(bowHand,0,-.3,.03);
  bow.scale.set(1/bowHand.scale.x,1/bowHand.scale.y,1/bowHand.scale.z);
  bow.add(new T.Mesh(new T.TorusGeometry(.34,.011,5,18,2.3).rotateZ(-Math.PI/2-1.15).rotateY(Math.PI/2).translate(0,.34,0),material('#9db36a')));
  bow.add(new T.Mesh(new T.CylinderGeometry(.003,.003,.62,4).rotateX(Math.PI/2).translate(0,.201,0),material('#e8e2cf')));
  bow.visible=false;
  // What is worn over the look: gear changes the colours of the painted clothes and of the skirt.
  let garb:Garb={}, garbKey='{}', outfitNow=l.outfit;
  function repaint(){
    const m=bodyMesh.material;
    m.map?.dispose();
    m.map=bodyMap({...l,outfit:outfitNow},garb);
  }
  return {group,bodyMesh,belt,
    /** Shows worn gear on the clothes. Painting is slow, so the same gear twice does nothing. */
    dress(next:Garb){
      const key=JSON.stringify(next);
      if(key===garbKey)return;
      garb=next; garbKey=key;
      repaint();
      if(drape)drape.mesh.material=fabric(new T.Color(garb.tunic??choices.tunic[l.tunic]),true);
    },
    setOutfit(outfit:number){
      // Changing cloth must not restart the pose or replace the skeleton.
      outfitNow=outfit;
      repaint();
      bodyMesh.material.alphaTest=outfit?0:.5;
      if(!outfit&&robed&&!drape)drape=robe(hips,cloth,bodyMesh);
      if(drape){
        drape.mesh.visible=!outfit;
        if(!outfit)drape.update(time,run,phase);
      }
    },
    /** Opens both hands for casting, or lets them hang relaxed. */
    /** Shows the charm that is worn round the neck, or none. */
    charm(id:string|undefined){
      const made=id?charms[id]:undefined;
      necklace.visible=!!made;
      if(!made)return;
      pendantSkin.color.set(made.colour);
      pendantSkin.emissive.set(made.colour);
      pendantSkin.emissiveIntensity=made.glow;
      pendant.scale.set(...made.size);
    },
    /** Holds the pose for drawing up a spell or a bowshot, or lets it go. */
    channel(kind:'spell'|'bow'|null){
      channelKind=kind;
      if(kind)lastKind=kind;
    },
    /** One short move: a swing of the arm, a spell thrown forward, an arrow loosed. */
    strike(kind:'swing'|'throw'|'loose'|'flinch'){
      if(kind==='flinch'){flinchLeft=FLINCH;return;}
      strikeKind=kind;
      strikeLeft=STRIKE;
    },
    hands(pose:HandPose){
      // The hand that holds a weapon stays closed around it when it is not casting.
      palms.forEach((palm,i)=>palm.setPose(pose==='rest'&&gripping&&i===1?'grip':pose));
    },
    /** Shows what is worn in the hands: a staff of any make (plain, a forest stick or branch, the priest's crosier, the mage's arcane staff) planted beside the figure, a bow on the back, anything else in the right hand; a shield on the left arm. */
    wield(kind:Carried|null,shield=false){
      if(!carried){
        const wood=material('#d8d2c2'), dark=material('#6a4a30'), crystal=new T.MeshStandardMaterial({color:'#12302e',emissive:'#7fe8d8',emissiveIntensity:1.6});
        const steel=new T.MeshStandardMaterial({color:'#c2c9d0',roughness:.35,metalness:.75});
        const pole=new T.Group();
        pole.add(new T.Mesh(new T.CylinderGeometry(.022,.03,1.9,6).translate(0,.95,0),wood));
        pole.add(new T.Mesh(new T.OctahedronGeometry(.07,0).translate(0,1.98,0),crystal));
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
        slung.add(new T.Mesh(new T.TorusGeometry(.34,.011,5,18,2.3).rotateZ(-1.15),material('#9db36a')));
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
          sword:held(haft(.16),new T.Mesh(new T.BoxGeometry(.16,.02,.03).translate(0,-.1,0),steel),new T.Mesh(new T.BoxGeometry(.045,.7,.014).translate(0,-.46,0),steel)),
          mace:held(haft(.55),new T.Mesh(new T.DodecahedronGeometry(.075,0).translate(0,-.52,0),steel)),
        };
        const guard=new T.Group();
        guard.add(new T.Mesh(new T.CylinderGeometry(.24,.24,.03,12).rotateZ(Math.PI/2),material('#7a5a3a')),new T.Mesh(new T.SphereGeometry(.06,8,6).translate(-.03,0,0),steel));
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
      palms[1].setPose(gripping?'grip':'rest');
      staff=kind?carried.poles[kind]:undefined;
    },
    holdStaff(prop:T.Group){
      staff=prop;
      group.add(prop);
    },
    update(dt:number,moving:boolean,speaking=false){
    speech+=(Number(speaking && !moving)-speech)*(1-Math.exp(-dt*6));
    // The stride: a calm walking pace, not a scurry.
    time+=dt; phase+=dt*10.5;
    run+=((moving?1:0)-run)*(1-Math.exp(-dt*13));
    const breath=Math.sin(time*1.72)*(1-run), swing=Math.sin(phase)*run;
    const idle=(1-run)*(1-speech), beat=time%14;
    const ease=T.MathUtils.smoothstep, mix=T.MathUtils.lerp;
    const sp=strikeKind?1-strikeLeft/STRIKE:0, struck=strikeKind;
    if(strikeKind&&(strikeLeft-=dt)<=0)strikeKind=null;
    chan+=((channelKind?1:0)-chan)*(1-Math.exp(-dt*10));
    const bowW=Math.max(lastKind==='bow'?chan:0,struck==='loose'?1-sp:0);
    const spellW=Math.max(lastKind==='spell'?chan:0,struck==='throw'?Math.sin(Math.PI*sp):0);
    bow.visible=bowW>.05;
    const touch=idle*ease(beat,3.05,4.02)*(1-ease(beat,4.93,5.98));
    const cast=showcase?idle*ease(beat,8,9.3)*(1-ease(beat,10.45,11.8)):0;
    sparks.forEach((p,i)=>{
      p.visible=cast>.28;
      p.scale.setScalar(Math.max(.001,(cast-.28)*1.36*(1+.11*Math.sin(time*8+i))));
      p.rotation.set(time*1.6,time*2,i+time*.8);
    });
    hips.position.y=.911*lower.scale.y+run*(.037*Math.cos(2*phase)*-1-.014);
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
    hair.stream(.38*run+.03*Math.sin(time*2)+.05*run*Math.sin(phase*2));
    for(const {s,arm,elbow,leg,knee,foot,eye} of limbs){
      eye.scale.y=Math.min(1,Math.abs(time%4.7-3)*13+.05);
      arm.position.y=.399+.0035*breath;
      arm.rotation.set(s*swing*.74+.15*run+(.127+.033*s*Math.sin(time*1.28))*idle*(1-cast),0,s*((male?.135:.202)+.015*breath+cast*(.83+.082*Math.sin(time*2+s))));
      elbow.rotation.set(-.258-run*.862-cast*.342,0,s*(-.09*(1-run)+cast*(.75+.12*Math.sin(time*2))));
      if(s<0){
        elbow.rotation.x-=speech*(.84+.25*Math.sin(time*3.4));
        arm.rotation.z-=speech*.14;
      }else if(staff){
        elbow.rotation.x-=1.08*(1-run);
        arm.rotation.z+=.16;
      }
      if(spellW>.001){
        // Both arms reach forward, hands trembling a little with the gathered light.
        arm.rotation.x=mix(arm.rotation.x,(struck==='throw'?-1.5:-1.15)+.03*Math.sin(time*11+s),spellW);
        arm.rotation.z=mix(arm.rotation.z,s*.3,spellW);
        elbow.rotation.x=mix(elbow.rotation.x,struck==='throw'?-.1:-.45,spellW);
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
      leg.rotation.x=-s*swing*.58-.18*run;
      knee.rotation.x=run*(.283+.87*Math.max(0,s*Math.cos(phase)));
      foot.rotation.x=-.42*knee.rotation.x;
      foot.rotation.y=s*.105*(1-run);
    }
    if(touch>0)scratch(touch,Math.sin((beat-4.02)*15));
    if(drape?.mesh.visible)drape.update(time,run,phase);
    if(staff){
      // Keep the shaft upright and planted as the hand breathes.
      grip.getWorldPosition(staff.position);
      group.worldToLocal(staff.position);
      staff.position.y=0;
      // The light in a priest's ring pulses; the shards round a mage's crystal only circle.
      const spin=staff.userData.spin as T.Object3D|undefined;
      if(spin){
        spin.rotation.y=time*.9;
        if(!staff.userData.calm)spin.scale.setScalar(1+.09*Math.sin(time*2.3));
      }
    }
  }};
}
