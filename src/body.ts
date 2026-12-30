import * as T from 'three';
import {MarchingCubes} from 'three/addons/objects/MarchingCubes.js';
import {choices,type Look} from '../shared/protocol.ts';
import {facePixels,joinHead,shapeHead} from './portrait.ts';
import {applyDabs,DABS} from './dabs.ts';
import { dwarfBody } from './dwarf.ts';
import { steady } from './steady.ts';

/** How high the shoulder joint lies: in the middle of the shoulder ball. */
export const SHOULDER=.36;
// The shoulder pivot and rest vertices must move together.
// A man's side from the waist up to the armpit: lean, the chest only a little broader than the waist.
const manSide=(y:number)=>.146+.043*T.MathUtils.smoothstep(y,.05,.25);
export const shoulderX=(body:number)=>body?.19:.19;
/**
 * How far a man's arms are held out from his sides in the pose his skin is made in. His shoulders are narrow and
 * his ribs broad: an arm hanging straight down would lie in them. So his arm is shaped already held out, turned
 * about the shoulder joint, and the skeleton is bound in the same pose (`src/ranger.ts`).
 */
export const armOut=(body:number)=>body?.4:0;

const cache=new Map<number,T.BufferGeometry>();
function sculpt(body:number,head:T.Group){
  const cached=cache.get(body);
  if(cached)return cached.clone();
  // A man's arms reach further out than anything reaches forward or back: his room is wider than it is deep.
  const n=110, size=body?.43:.38, wide=body?.53:size, height=.899, center=-.30;
  const mc=new MarchingCubes(n,new T.MeshBasicMaterial(),false,false,74000);
  mc.isolation=0;
  // Smooth union of elliptical sections. The deltoid merges into the clavicle.
  const blend=(a:number,b:number,r:number)=>Math.min(a,b)-Math.max(0,r-Math.abs(a-b))**2/(4*r);
  const smooth=T.MathUtils.smoothstep;
  const socket=body?shoulderX(body):.228;
  // A man's arm is held out (`armOut`), so chest and arm are one skin that parts at a real armpit. `straight` says
  // where a point would lie if that arm hung straight down: there the arm is shaped, shared out between the bones
  // and painted, exactly as a woman's is where she is built. For her it changes nothing.
  const out=armOut(body), cosOut=Math.cos(out), sinOut=Math.sin(out);
  // The skin above the waist is raised a little after it is made (`lift`); `unlift` takes that back.
  const lift=(y:number)=>y+.034*smooth(y,.075,.366);
  const unlift=(raised:number)=>{let y=raised-.02;for(let k=0;k<3;k++)y=raised-.034*smooth(y,.075,.366);return y;};
  const straight=(x:number,y:number):[number,number]=>{
    if(!out)return [x,y];
    const dx=x-socket, dy=lift(y)-SHOULDER;
    return [socket+dx*cosOut+dy*sinOut,unlift(SHOULDER-dx*sinOut+dy*cosOut)];
  };
  const armLine=(y:number)=>socket+.27*Math.max(0,.069-y)-.004*(1-smooth(y,-.19,.07));
  const bump=(y:number,at:number,r:number)=>Math.exp(-(((y-at)/r)**2));
  const armRadius=(y:number)=>body
    // The shoulder rounds the arm's top about the joint without standing out; a lean upper arm that swells a
    // little towards the elbow, and a strong forearm.
    ?.046+.016*bump(y,.22,.08)+.012*bump(y,.12,.075)+.024*bump(y,-.019,.077)-.011*(1-smooth(y,-.19,-.043))
    :.037+.014*smooth(y,.121,.254)+.004*smooth(y,.283,.36)+.006*bump(y,-.015,.055)-.009*(1-smooth(y,-.19,-.046));
  for(let j=0;j<n;j++){
    const y=center+height*(2*j/n-1);
    // Flare the lats above the belt. The arm has a separate deltoid,
    // biceps and forearm profile with a smaller radius at the elbow.
    const w=body
      ?manSide(y)+.012*smooth(y,.302,.39)+.006*(1-smooth(y,-.065,.07))
      :.112+.045*smooth(y,.06,.2)+.064*smooth(y,.305,.382)+.056*(1-smooth(y,-.045,.098));
    const d=body?.096+.038*smooth(y,.1,.3)+.008*(1-smooth(y,-.055,.087))
      :.094+.017*smooth(y,.1,.29)+.052*(1-smooth(y,-.063,.108));
    for(let i=0;i<n;i++){
      const x=Math.abs(wide*(2*i/n-1));
      // The arm at this spot, as it would hang straight down.
      const [ax,ay]=straight(x,y), armX=armLine(ay), armR=armRadius(ay);
      // The muscle from neck to shoulder slopes down from high on the neck.
      const shoulder=body?.432-.03*smooth(x,.04,.15)-.014*smooth(x,.14,.22)
        :.436-.046*smooth(x,.03,.2)-.022*smooth(x,.16,.25);
      // A man's chest muscles are a broad, flat plate, not a round swelling.
      const contour=body?.02*Math.exp(-(((x-.1)/.11)**2+((y-.325)/.1)**4))
        :.069*Math.exp(-(((x-.075)/.075)**2+Math.abs((y-.296)/.069)**2.45));
      for(let k=0;k<n;k++){
        const z=size*(2*k/n-1);
        // Nothing of the body reaches this far to the back or, above the feet, to the front: those cells are
        // plain air and need none of the arithmetic below. That saves well over a third of the work.
        if(z<-.23||(z>.245&&y>-.9)){mc.field[i+n*(j+n*k)]=-1;continue;}
        const trunk=Math.hypot(x*d/w,z-contour*.77)-d-contour*.23;
        // A man has shoulder blades that stand out. A woman's upper back is cut away instead, more and more towards the
        // neck, so it runs up into the nape in one line without a hump.
        const blade=body?.029*smooth(y,.275,.446)*smooth(-z,.018,.104):-.05*smooth(y,.27,.46)*smooth(-z,.018,.09);
        // The muscle to the shoulder is high at the back only. In front a man's chest falls away below the collarbones
        // towards the pit of the throat, or it would stand out under the neck as a shelf.
        // A woman's shoulders fall away towards the back instead, so the nape runs down into the back as a slope and
        // not onto a level shelf.
        const top=shoulder-(body?.06*smooth(z,-.01,.12)*(1-smooth(x,.09,.2)):.06*smooth(-z,-.01,.11)*(1-.5*smooth(x,.07,.16)));
        const torso=-blend(-trunk-blade,-Math.max(y-top,-.131-y),.078);
        const neck=Math.hypot(x*.88,z,Math.max(0,.39-y,y-.518))-(body?.054:.044);
        const arm=Math.hypot(ax-armX,z*.89,Math.max(0,ay-(body?.325:.334),-.186-ay))-armR;
        // Continue the wrist into the palm in the same bind pose. Both are
        // weighted to the forearm, so no separate joint seam appears on flexion.
        // Only the wrist is left here; the hand itself is its own surface (hand.ts) that starts inside it.
        const palm=Math.hypot(ax-armX,(z-.012)*.79,Math.max(0,ay+.186,-.192-ay))-(body?.021:.017);
        const sleeve=blend(arm,palm,.017);
        const legX=.0882/(body?1.02:.84);
        const radius=.039+(body?.062*smooth(y,-.6,-.25):.051*smooth(y,-.557,-.165))
          +.013*Math.exp(-((y+.55)**2)/.006)
          +(body?.035:.027)*Math.exp(-((y+.735)**2)/.019);
        let leg=Math.hypot((x-legX)*(body?1:.95),z+.013*Math.exp(-((y+.73)**2)/.014),Math.max(0,y+.105,-1.063-y))-radius;
        if(y<-.975 && z>-.104 && z<.24){
          // Heel, instep, ball and toe tips share the calf's isosurface.
          const dx=(x-legX)*(body?1.02:.84);
          const arch=smooth(z,0,.132);
          const sole=-1.151+.009*Math.exp(-(((z-.054)/.036)**2));
          const h=.053-.026*arch;
          const foot=Math.hypot(dx*h/(.039+.016*arch),y-sole-h,
            Math.max(-z-.009,0,z-.131))-h;
          leg=blend(leg,foot,.038);
          if(z>.11)for(let toe=0;toe<5;toe++){
            const r=.014-.0012*toe;
            const tip=Math.hypot(dx+.039-.02*toe,(y+1.149-r)*.86,Math.max(0,z-.18+.006*toe))-r;
            leg=blend(leg,tip,.004);
          }
        }
        const pelvis=blend(torso,leg,body?.065:.091);
        mc.field[i+n*(j+n*k)]=-blend(blend(pelvis,neck,body?.038:.046),sleeve,.008+(body?.09:.075)*smooth(y,body?.2:.265,.36));
      }
    }
  }
  mc.update();
  const source=mc.geometry;
  // Stop on a grid plane so the portrait can continue the open neck ring.
  const cut=1-16/n, src=source.attributes.position, tri=source.index!.array;
  const indices:number[]=[], points:number[]=[], rim:number[]=[];
  const used=new Map<number,number>();
  for(let i=0;i<source.drawRange.count;i+=3){
    if(Math.max(src.getY(tri[i]),src.getY(tri[i+1]),src.getY(tri[i+2]))>cut+1e-6)continue;
    for(let k=i;k<i+3;k++){
      const v=tri[k];
      if(!used.has(v)){
        if(Math.abs(src.getY(v)-cut)<1e-6)rim.push(used.size);
        used.set(v,used.size);
        points.push(src.getX(v),src.getY(v),src.getZ(v));
      }
      indices.push(used.get(v)!);
    }
  }
  const count=used.size;
  const g=new T.BufferGeometry();
  g.setIndex(Array.from(indices));
  const pos=new T.Float32BufferAttribute(points,3);
  g.setAttribute('position',pos);
  g.scale(wide,height,size).translate(0,center,0);
  const uv=[],weights=[],bones=[];
  for(let i=0;i<count;i++){
    const x=pos.getX(i), y=pos.getY(i);
    // Where the point would lie with the arm hanging straight down (a woman's own place): the skin is shared out
    // between chest and arm there.
    const [ax,ay]=straight(Math.abs(x),y);
    // Below the armpit arm and side are apart and each keeps to itself; from the armpit up the border
    // between them widens little by little into the broad band over the shoulder. A sudden change there leaves a
    // flap of skin hanging in the armpit.
    // With a man's arm straightened, his side and hip lie well inside the arm's inner edge.
    const split=body?.115:.172+.27*Math.max(0,.069-y);
    const open=smooth(ay,body?.17:.21,body?.3:.33);
    const upper=body?smooth(ax,T.MathUtils.lerp(split,.1,open),T.MathUtils.lerp(split+.008,socket-.014+.052*smooth(ay,.28,.4),open))
      :smooth(Math.abs(x),T.MathUtils.lerp(split,.164-.028*smooth(y,.305,.39),open),T.MathUtils.lerp(split+.008,.258-.068*(1-smooth(y,.29,.403)),open));
    // Round the shoulder the skin is shared out between chest and arm little by little, by how far down the arm
    // and out from the joint a point lies: the top of the shoulder stays with the chest, the upper arm goes with
    // the arm, and what lies between stretches like cloth when the arm moves, without a fold or a dip.
    const along=SHOULDER-.034-ay+.6*(ax-shoulderX(body));
    // Where a man's arm leaves his chest, the chest's side stays with the chest: only skin that stands out beyond
    // the ribs goes with the arm, little by little over the first finger's breadth. Otherwise the vest's side was
    // pulled up into the armpit when the arm was raised.
    const beyondRibs=body?T.MathUtils.lerp(smooth(Math.abs(x)-manSide(y),0,.03),1,smooth(y,.25,.31)):1;
    const w=upper*(body?smooth(along,-.07,.1)*beyondRibs:.5+.5*smooth(along,-.13,.1));
    const forearm=1-smooth(ay,.008,.123);
    const side=x<0?0:1;
    const thigh=(1-smooth(y,-.18,.035))*(1-w)*T.MathUtils.lerp(smooth(Math.abs(x),.006,.05),1,smooth(-y,.09,.22));
    if(!body){
      // Preserve the underarm gap and the ankle line while shaping the silhouette.
      const ax=Math.abs(x);
      const hip=Math.exp(-((y+.052)**2)/.012);
      const quad=Math.exp(-((y+.273)**2)/.018);
      const shoulder=smooth(ax,.075,.22)*smooth(y,.27,.39);
      const inset=(socket-shoulderX(body))*Math.max(shoulder,w);
      const taper=.017*hip*smooth(ax,.065,.185);
      const fullness=.009*quad*Math.tanh((ax-.105)/.055)*smooth(ax,0,.026);
      pos.setX(i,x+Math.sign(x)*((fullness-taper)*(1-w)-inset));
      pos.setZ(i,pos.getZ(i)*(1+(.115*quad-.042*hip)*(1-w)));
    }
    // Shape the sagittal profile in the bind pose. Keep the arms, shoulder
    // sockets and knee pivots independent of the waist and pelvic tilt.
    const curve=(at:number,r:number)=>Math.exp(-(((y-at)/r)**2));
    // A woman's rib cage runs straight down to below the shoulder blades; only then does the back hollow.
    const lumbar=body?.014*curve(.135,.14):.046*curve(.105,.1)+.006*curve(.248,.12);
    const spine=lumbar-(body?.017:.006)*curve(.364,.102)+.026*smooth(y,.41,.54);
    const stance=-(body?.016:.029)*curve(-.084,.13)+.036*curve(-.543,.137)-.012*curve(-.77,.16);
    const depth=1+.12*curve(-.26,.15)+.09*curve(-.73,.12)-(body?0:.173*curve(-.067,.109));
    const rear=smooth(-pos.getZ(i),.01,.085);
    const hipContour=rear*(.011*curve(-.11,.106)-.012*curve(-.012,.084));
    const armCurve=.01*bump(ay,-.18,.14)-.019*bump(ay,.08,.109);
    pos.setZ(i,T.MathUtils.lerp(pos.getZ(i)*depth+spine+stance-hipContour,pos.getZ(i)-.012+armCurve,w));
    // The forearm is drawn up a little towards the elbow, along the arm's own line.
    const drawnUp=.015*w*(1-smooth(ay,-.19,.07));
    if(out)pos.setX(i,pos.getX(i)-Math.sign(x)*sinOut*drawnUp);
    pos.setY(i,lift(y)+cosOut*drawnUp);
    const shin=1-smooth(y,-.636,-.47);
    const foot=1-smooth(y,-1.071,-.994);
    // Give the forearms their own strip outside the hip fabric in the atlas.
    // Stretch the back panel across the seat while keeping the side seam narrow.
    const seat=smooth(-pos.getZ(i),.012,.094)*(1-smooth(y,.008,.034))*(1-w);
    // A man's arm is painted hanging straight, in a strip of its own beside the chest; the forearm lies further
    // out again, clear of the hips' cloth.
    // Skin that goes with the arm at all lies outside the vest's side in the picture, so no cloth is painted on it.
    const textureX=body?Math.sign(x)*Math.max(T.MathUtils.lerp(Math.abs(x),ax,w)*.935+w*(.06+.043*(1-smooth(ay,.08,.19))),
        (.935*manSide(y)+.018)*smooth(w,0,.12))
      :x*(1-.17*seat)+Math.sign(x)*.06*w*(1-smooth(y,.08,.19));
    uv.push(.5+textureX/.76,(T.MathUtils.lerp(y,ay,w)+1.2)/2.7);
    if(w>.999 && forearm>0){
      weights.push(1-forearm,forearm,0,0);
      bones.push(1+side,7+side,0,0);
      continue;
    }
    weights.push(1-w-thigh,w+foot,thigh*(1-shin),thigh*shin-foot);
    bones.push(0,(foot?9:1)+side,3+side,5+side);
  }
  // Relax the isosurface along its triangle edges to soften grid ridges.
  const sums=new Float32Array(count*3), uvSum=new Float32Array(count*2), degree=new Uint16Array(count);
  for(let pass=0;pass<3;pass++){
    sums.fill(0);uvSum.fill(0);degree.fill(0);
    for(let i=0;i<indices.length;i++){
      const a=indices[i],b=indices[i%3===2?i-2:i+1];
      degree[a]++;
      uvSum[2*a]+=uv[2*b];uvSum[2*a+1]+=uv[2*b+1];
      for(let j=0;j<3;j++)sums[3*a+j]+=pos.array[3*b+j];
    }
    for(let i=0;i<count*2;i++)uv[i]=T.MathUtils.lerp(uv[i],uvSum[i]/(degree[Math.floor(i/2)]||1),.47);
    for(let i=0;i<count*3;i++)pos.array[i]=T.MathUtils.lerp(pos.array[i],sums[i]/(degree[Math.floor(i/3)]||1),.47);
  }
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(bones,4));
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  joinHead(g,rim,!!body,head);
  // What was shaped by hand with the brush comes on top of what the code built.
  applyDabs(g,body,DABS);
  // Only the rib cage expands during inhalation. Its endpoints stay fixed.
  const p=g.attributes.position, breath=new T.BufferAttribute(new Float32Array(p.count*3),3);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i), y=p.getY(i),z=p.getZ(i);
    const amount=smooth(y,.115,.28)*(1-smooth(y,.31,.434))*(1-smooth(Math.abs(x),.135,.19));
    breath.setXYZ(i,x*.016*amount,0,(z+.04)*.033*amount);
  }
  g.morphTargetsRelative=true;
  g.morphAttributes.position=[breath];
  mc.geometry.dispose();
  cache.set(body,g);
  return g.clone();
}

/** Worn gear that changes the painted clothes: the colour of the cloth, the boots and the forearm wraps. */
export interface Garb{tunic?:string;boots?:string;wraps?:string;
  /** A sash or belt of this colour takes the place of the tunic's own belt. */
  sash?:string;
  /** Gloves of this colour: the hands (ranger.ts) and a cuff up the forearm. */
  gloves?:string;
  /** Leggings of this colour, where the legs show. */
  leggings?:string;
  /** A cloak is worn: the cord that holds it, of this colour, lies round the base of the neck with a golden clasp in front. */
  cord?:string;
  /** A charm is worn, of this colour: its chain is painted round the neck, with the stone as a large drop below it. */
  charm?:string;
  /** How the piece on the chest is cut. Without it, it is the short tunic (a man's laced vest) over bare arms. */
  cut?:Cut;
  /** Leg armour of that make, in the leggings' colour; without it the legs are plain cloth. */
  legs?:Armour;
  /** Stripes of this colour down the leggings. */
  stripe?:string;
  /** The colour of the shirt that shows under a coat or a vest; cream without it. */
  under?:string;
  /** Hoops of this colour round the shirt: the one that is worn, or the one under a vest or a coat. */
  hoops?:string}
/**
 * How a piece worn on the chest is cut (Antonia, 2026-12-29: "we need also long sleeved dresses and shirts and
 * armor"). All of them have sleeves down to the wrist. A `shirt` is worn over trousers; a `gown` has the long
 * skirt, whoever wears it: a dress on a woman, a robe on a man. A `coat` is a captain's: open down the front over a
 * white shirt, with gold buttons, deep cuffs and skirts over the hips. A `vest` is a sleeveless leather one, open in
 * front, over a shirt whose sleeves and tails show (`Garb.under` is that shirt's colour, `Garb.hoops` rings it as
 * a sailor's). The other three are armour over trousers:
 * `leather` stitched and strapped, `mail` of rings, `plate` with a breastplate, lames on the hips and plates down
 * the arms.
 */
export type Armour='leather'|'mail'|'plate';
export type Cut='shirt'|'gown'|'coat'|'vest'|Armour;
/** Who goes in trousers instead of a long robe: those who fight up close, warriors, rogues and druids. Mages and priests wear the robe, men and women alike. */
export const inTrousers=(l:Look)=>l.calling===1||l.calling===3||l.calling===4;
/** Whether the figure shows its legs in what it wears: a cut says so itself, else its calling does. */
export const trousered=(l:Look,garb:Garb={})=>garb.cut?garb.cut!=='gown':inTrousers(l);

/** How smooth and how metallic painted plate is; the shoulder plates (src/attire.ts) are made to match. */
export const PLATE_SHINE={roughness:.42,metalness:.34};
/** Where a sleeve ends at the wrist, where the middle of a leg lies and how far below the hips the knee is, in the body's picture. */
const SLEEVE_END=-.19, LEG_MID=.1, KNEE=.55;

export function bodyMap(l:Look,garb:Garb={}){
  const pants=trousered(l,garb);
  const n=512,h=1024,pixels=new Uint8Array(n*(h+n)*4);
  const skin=new T.Color(choices.skin[l.skin]), fabric=new T.Color(garb.tunic??choices.tunic[l.tunic]);
  const gold=new T.Color('#ceaa71'),c=new T.Color();
  // Where mail or plate is painted the skin shines. `gloss` is a small picture of how smooth (green) and how metallic
  // (blue) each spot is, for the material's roughness and metalness; only a figure in metal has one.
  const gn=n/2, gloss=[garb.cut,garb.legs].some(make=>make==='mail'||make==='plate')?new Uint8Array(gn*(h+n)/2*4):null;
  if(gloss)for(let k=0;k<gloss.length;k+=4)gloss[k+1]=gloss[k+3]=255;
  // The clothes are the same left and right: one half is painted and the other is its mirror image.
  // `back` paints the same clothes as seen from behind, where they differ.
  const paint=(pixels:Uint8Array,back:boolean,from:number,to:number)=>{for(let j=from;j<to;j++)for(let i=n/2;i<n;i++){
    const x=Math.abs(i/n-.5)*.76,y=j/h*1.8-1.2;
    const smooth=T.MathUtils.smoothstep;
    // What the spot is made of, for its shine: 0 skin, cloth or leather, 1 mail, 2 plate.
    let metal=0;
    // From behind a bikini top is one level strap; the shoulder straps run down into it.
    const bottom=back?.23:.223+.012*Math.cos(x*38);
    // The cups are lower than they are wide; the straps make up the rest of the way to the shoulder.
    const top=back?.252:.251+.088*smooth(x,0,.112)-.068*smooth(x,.118,.158);
    const strapCenter=.116-.024*smooth(y,.316,.441);
    const strapWidth=.018-.007*smooth(y,.308,.39);
    const strapEdge=strapWidth-Math.abs(x-strapCenter);
    const strap=strapEdge>0 && y>(back?.25:.311) && y<.455;
    const band=y>bottom && y<top && x<.164;
    const clasp=back?1:Math.hypot(x,(y-.248)*.83);
    const waistline=.025-.017*Math.cos(x*20);
    const bandDepth=T.MathUtils.lerp(.155,.028,T.MathUtils.smoothstep(x,.013,.128));
    const brief=x<.213 && y<waistline && y>waistline-bandDepth;
    const border=Math.min(y-bottom,strap?1:top-y);
    const trim=brief?waistline-y<.004:
      (band&&border<.005)||(strap&&!band&&strapEdge<.003);
    c.copy(skin);
    // Below the armpit a man's vest ends at his side: the inside of the upper arm lies right next to it on the
    // cloth, and would otherwise be painted with it. From the elbow down nothing lies that near, and the vest
    // reaches round the hips, which stand out further than the waist.
    const side=.935*manSide(y)+.012;
    // His armhole is cut to a little below the armpit and a finger's breadth in from his side there: the skin of
    // the armpit stretches whenever the arm moves, and an edge of cloth lying on it tore into streaks.
    // On the shoulder the strap is broad and reaches out to where the arm begins (Antonia, 2026-12-29: "make the
    // shoulder straps wider for men"); before, it was cut in slantwise to two thirds of that. Below the shoulder
    // the armhole comes in as a bow and goes out again under the armpit. It has to: between the heights .25 and
    // .40 the skin that is shared between chest and arm reaches in to .125 of the picture (measured on the body:
    // .139 at .26, .125 at .30, .143 at .34, .156 at .36, .163 at .38, .172 at .40), and there the picture lies
    // askew on the body. An edge drawn straight up through it came out wavy. The bow keeps a hand's breadth of a
    // hundredth clear of it at every height.
    // On a dwarf the chest and sleeve share a projection over the shoulder.
    // Follow the broader shoulder in one curve and close it under the arm.
    const armhole=(l.folk===2
      ? T.MathUtils.lerp(l.body?.127:.142,l.body?.162:.17,smooth(Math.abs(y-.299),0,.109))
      : Math.min(.165-.05*Math.exp(-(((y-.295)/.07)**2)),side-.028*smooth(y,.15,.2)))-x;
    const panelEdge=l.body||l.folk===2?(y>.19?armhole:1):(y>.29?.168-x:1);
    // The armhole's dark hem and its golden edge begin where it is cut, not down the whole side.
    const hemmed=smooth(y,.14,.19);
    // What is worn on the chest may be cut otherwise than the short tunic (`Cut`): then it has sleeves to the wrist.
    const cut=l.outfit?undefined:garb.cut;
    // Where the arm's own strip begins in the picture at this height (measured on both bodies): nearer the middle
    // lies the trunk. From the armpit down the strip is the arm alone, so a sleeve's cuff and bands are clean there.
    const armFrom=l.body?.175+.015*smooth(.19-y,0,.19)+.06*smooth(-y,0,.15):.17+.08*smooth(.17-y,0,.19);
    const sleeve=!!cut&&x>armFrom&&y<(l.body?.19:.29)&&y>SLEEVE_END;
    // The middle of the arm's strip, and how far a point lies from it and above the sleeve's end.
    const across=x-(.228+(l.body?.015:0)*smooth(y,.1,.2)+.1*smooth(.2-y,0,.25)+.025*smooth(-y,0,.2)), cuff=y-SLEEVE_END;
    // The stuff a piece is made of. Cloth is woven in broad soft stripes; leather is mottled; mail is a lattice of
    // rings, coarse enough not to flicker from afar; a plate is given its light by whoever paints it.
    const weave=(of:T.ColorRepresentation=fabric)=>(metal=0,c.set(of).multiplyScalar(.78+.14*Math.cos(64*x-6*y)+.06*Math.sin(115*y)));
    const hide=(of:T.ColorRepresentation=fabric)=>(metal=0,c.set(of).multiplyScalar(.8+.1*Math.cos(41*x+13*y)*Math.cos(29*y-7*x)+.05*Math.sin(115*y)));
    const rings=(of:T.ColorRepresentation=fabric)=>(metal=1,c.set(of).multiplyScalar((.58+.52*Math.abs(Math.cos((x+y)*483)*Math.cos((x-y)*483)))*(.93+.07*Math.cos(64*x-6*y))));
    const steel=(light:number,of:T.ColorRepresentation=fabric)=>(metal=2,c.set(of).multiplyScalar(light));
    // Leather laid over whatever the piece is made of: a binding, a belt, a glove's cuff.
    const leather=(of:T.ColorRepresentation,light:number)=>(metal=0,c.set(of).multiplyScalar(light));
    // A shirt's linen, ringed with hoops where it is a sailor's. Under a coat or a vest the shirt has a colour of
    // its own (cream unless the piece names one).
    const linen=(of:T.ColorRepresentation=garb.under??'#e8e0cc')=>{
      weave(of);
      if(garb.hoops&&Math.cos(y*126)>.1)c.set(garb.hoops).multiplyScalar(.86+.12*Math.cos(64*x-6*y));
      return c;
    };
    const stuff=(kind:Cut)=>kind==='leather'?hide():kind==='mail'?rings():kind==='plate'?steel(.9):kind==='shirt'?linen(fabric):kind==='vest'?linen():weave();
    // A seam's thread shows as short stitches.
    const stitched=Math.cos((x+y)*820)>-.2;
    // A worn sash or belt takes the place of a piece's own: broader, in its own colour with a weave across it and
    // darker edges, and knotted in front where the clasp was.
    const sashed=()=>{
      const belt=Math.abs(y-.033);
      if(!garb.sash||belt>=.034)return;
      leather(garb.sash,belt>.028?.5:.84+.15*Math.cos(x*260)+.07*Math.cos(y*900));
      const knot=belt+x*.85;
      if(!back&&knot<.024)c.set(garb.sash).multiplyScalar(knot>.018?.55:1.3);
    };
    // A plain leather belt with a brass buckle: what a shirt and every armour is girded with.
    const girded=()=>{
      const belt=Math.abs(y-.033);
      if(belt>=.022)return;
      leather('#4a3524',belt>.017?.55:.9+.1*Math.cos(x*300));
      if(!back&&x<.023&&belt<.02)c.set(x>.015||belt>.013?'#c9a24e':'#2a1d14');
    };
    // The lames of a pauldron: narrow plates one over the other down from the top of the shoulder.
    const lames=()=>{
      const lame=((.41-y)/.05)%1;
      steel((1.1-.32*lame)*(lame>.88?.55:1));
    };
    // A sleeve of the cut, from the armpit to the wrist.
    const sleeved=(kind:Cut)=>{
      stuff(kind);
      if(kind==='shirt'||kind==='gown'||kind==='coat'||kind==='vest'){
        // Cloth lies in soft folds in the crook of the elbow. A gown's cuff is deep and edged in gold, a shirt's plain;
        // a coat's is turned back a hand's breadth, edged in gold and set with two buttons.
        c.multiplyScalar(1-.1*Math.exp(-(((y-.075)/.03)**2))*(.5+.5*Math.cos(x*190+y*40)));
        const deep=kind==='gown'?.042:kind==='coat'?.064:.022;
        if(cuff<deep)c.multiplyScalar(kind==='gown'?.34:kind==='coat'?.5:.6);
        if(kind!=='shirt'&&kind!=='vest'&&(cuff<.004||Math.abs(cuff-deep+.005)<.0025))c.copy(gold);
        if(kind==='coat'&&(Math.hypot(across,cuff-.02)<.0065||Math.hypot(across,cuff-.042)<.0065))c.copy(gold);
      }else if(kind==='leather'){
        // A patch on the elbow behind, a strap round the upper arm with a stud, and a laced bracer down the forearm.
        const elbow=back?Math.hypot(across,y-.078)/.04:2, strap=Math.abs(y-(l.body?.15:.2));
        if(elbow<1)c.multiplyScalar(elbow>.8?.5:.74);
        if(strap<.011)c.multiplyScalar(.5);
        if(Math.hypot(across,strap)<.006)c.set('#c9a24e');
        if(y<.03){
          c.multiplyScalar(.7);
          if(cuff<.012||y>.022)c.multiplyScalar(.55);
          const zig=Math.abs(((y*38)%1+1)%1-.5)*2;
          if(cuff>.02&&y<.012&&Math.abs(across-.018*(zig-.5))<.003)c.set('#d8c9a0');
        }
      }else if(kind==='mail'){
        // The rings end in a band of leather at the wrist.
        if(cuff<.02)leather('#4a3524',cuff<.004||cuff>.016?.55:.95);
      }else{
        // Plates down the arm: under the pauldron the upper arm's plate, a round cop on the elbow and the forearm's
        // plate, each bright along its ridge and dark at its rim. Between them the mail underneath shows. The cop
        // sits on the point of the elbow, behind; in front only its narrow wing is seen.
        const ridge=Math.exp(-((across/.03)**2)), cop=back?Math.hypot(across,y-.078)/.046:Math.max(Math.abs(y-.078)/.02,Math.abs(across+.012)/.03);
        if(cop<1)steel(cop>.85?.5:1+.3*Math.exp(-((cop/.5)**2)));
        else if(y<.046){
          steel(.8+.34*ridge);
          if(cuff<.006||y>.04)c.multiplyScalar(.5);
          else if(cuff<.013||y>.033)c.multiplyScalar(1.22);
        }else if(y>.2)lames();
        else if(y>.108){
          steel(.8+.34*ridge);
          if(y<.114)c.multiplyScalar(.5);
        }else rings().multiplyScalar(.55);
      }
      // A glove's cuff lies over the sleeve.
      if(garb.gloves&&y<-.118)leather(garb.gloves,y>-.127?.55:.9+.1*Math.cos(x*380));
    };
    // The trunk in the cut, from the belt up to the neck, with the shoulders.
    const bodice=(kind:Cut)=>{
      const coat=kind==='coat', vest=kind==='vest', shirt=kind==='shirt'||coat||vest, gown=kind==='gown';
      // How high it is closed in front: a gown has a neckline, a shirt a slit at the throat, armour a collar close
      // under the neck. Behind, all of them are closed up high.
      const throat=l.body?.41:.4;
      const neckline=l.body
        ?(back?.5:gown?.375+.085*smooth(x,0,.09):shirt?throat+.035*smooth(x,0,.085):.422+.025*smooth(x,0,.08))
        :back?(gown?.428+.03*smooth(x,0,.1):.44+.012*smooth(x,0,.1))
          :gown?.366+.092*smooth(x,0,.115):shirt?throat+.05*smooth(x,0,.1):.42+.03*smooth(x,0,.09);
      if(y>=neckline)return;
      const piping=neckline-y, belt=Math.abs(y-.033);
      stuff(kind);
      if(coat){
        // Open down the front over a white shirt, wider towards the collar. Along the opening the coat is faced in
        // a darker cloth, piped in gold and set with a row of gold buttons. Behind, a seam and two buttons at the waist.
        const open=back?-1:.026+.05*smooth(y,.06,.36), edge=x-open;
        if(edge<0){
          linen();
          if(piping<.014)c.multiplyScalar(.7);
          if(x<.011&&y>throat-.08){
            if(x<.006)c.multiplyScalar(.5);
            const zig=Math.abs(((y*30)%1+1)%1-.5)*2;
            if(y<throat-.012&&Math.abs(x-.009*zig)<.0028)c.set('#c9b98f');
          }
        }else if(back){
          if(x<.003&&y>.04)c.multiplyScalar(.55);
          if(Math.hypot(x-.03,y-.062)<.007)c.copy(gold);
          if(piping<.02)c.multiplyScalar(.55);
        }else{
          if(edge<.024||piping<.02)c.multiplyScalar(.55);
          if(edge<.004||(y>.055&&y<.37&&Math.hypot(edge-.013,((y-.055)/.048%1)*.048-.024)<.0066))c.copy(gold);
        }
      }else if(vest){
        // A leather vest over the shirt: open in front, cut away at the arms (a man's along the bow his own vest's
        // armhole follows), faced darker along the opening and set with pewter buttons. Shoulders and throat are shirt.
        const open=back?-1:.03+.045*smooth(y,.06,.36), edge=x-open, arm=panelEdge;
        if(edge<0||arm<0){
          if(piping<.014)c.multiplyScalar(.7);
          if(!back&&x<.011&&y>throat-.08){
            if(x<.006)c.multiplyScalar(.5);
            const zig=Math.abs(((y*30)%1+1)%1-.5)*2;
            if(y<throat-.012&&Math.abs(x-.009*zig)<.0028)c.set('#c9b98f');
          }
        }else{
          hide();
          if((!back&&edge<.02)||piping<.018)c.multiplyScalar(.55);
          if(arm<.016)c.multiplyScalar(.5+.5*arm/.016);
          if(!back&&y>.07&&y<.34&&Math.hypot(edge-.011,((y-.07)/.066%1)*.066-.033)<.006)c.set('#9a9ca4');
          if(back&&x<.003&&y>.04)c.multiplyScalar(.6);
        }
      }else if(gown){
        if(belt<.027||piping<.025)c.multiplyScalar(.34);
        if(Math.abs(belt-.021)<.003||piping<.006||Math.abs(piping-.02)<.0025)c.copy(gold);
        // A woman's gown is seamed over the bust; a man's robe has a dark band down its front, edged in gold.
        if(l.body){
          if(!back&&y>.06&&piping>.025)c.multiplyScalar(x<.014?.45:1);
          if(!back&&y>.06&&piping>.025&&Math.abs(x-.014)<.0025)c.copy(gold);
        }else if(Math.abs(x-.036-y*.18)<.002&&x<.14&&y>.058&&piping>.025)c.copy(gold);
        if(!back&&belt+x*.85<.021)c.set('#7adacb');
      }else if(kind==='shirt'){
        if(piping<.014)c.multiplyScalar(.6);
        // The slit at the throat is laced.
        if(!back&&x<.011&&y>throat-.08){
          if(x<.006)c.multiplyScalar(.5);
          const zig=Math.abs(((y*30)%1+1)%1-.5)*2;
          if(y<throat-.012&&Math.abs(x-.009*zig)<.0028)c.set('#e8dcc0');
        }
      }else if(kind==='leather'){
        if(piping<.016)c.multiplyScalar(.5);
        if(!back){
          // Three straps with buckles close it down the front.
          if(x<.004)c.multiplyScalar(.45);
          const strap=Math.abs((((y-.07)/.1)%1+1)%1-.5)*.1;
          if(y>.08&&y<.36&&strap<.011&&x<.06){
            c.multiplyScalar(.55);
            if(x>.014&&x<.034&&(strap>.006||x<.019||x>.029))c.set('#c9a24e');
          }
        }
        // Stitched seams: a yoke across the chest and a panel down each side.
        if(stitched&&x<.112&&Math.abs(y-.355+.2*x)<.0028)c.set('#d8c9a0');
        if(stitched&&y>.06&&y<.325&&Math.abs(x-.1-.08*(y-.2))<.0028)c.set('#d8c9a0');
      }else if(kind==='mail'){
        // A leather binding round the neck.
        if(piping<.014)leather('#4a3524',piping<.004?.55:.95);
      }else{
        // How far in from the edge of the breastplate at the arm a point lies; beyond it the shoulder's plates begin.
        // A man's edge is the bow his vest's armhole follows, the one line there on which the picture lies true.
        const edge=panelEdge;
        if(edge<0){
          // The pauldron. Its lames fade out towards the breastplate: a hard line there would come out wavy.
          const lame=((.41-y)/.05)%1, out=smooth(-edge,0,.03);
          steel((1.1-.32*lame*out)*(lame>.88?1-.45*out:1)*(.6+.4*smooth(-edge,0,.014)));
        }else{
          // The breastplate: a ridge down its middle, a swell over the chest, darker to the sides, and a second
          // plate lapped over it from below with a pointed upper edge.
          steel(.84+.26*Math.exp(-((x/.022)**2))+.14*Math.exp(-(((x-.075)/.06)**2+((y-.3)/.08)**2))-.12*smooth(x,.09,.17));
          const lap=y-(back?.15:.185-.42*x);
          if(lap<0&&lap>-.006)c.multiplyScalar(1.22);
          else if(lap>=0&&lap<.006)c.multiplyScalar(.5);
          if(edge<.014)c.multiplyScalar(.55+.45*edge/.014);
          // The collar plate, with a row of rivets.
          if(piping<.03){
            steel(piping<.004||piping>.025?.5:1.04);
            if(Math.hypot(x%.03-.015,piping-.014)<.0036)c.multiplyScalar(1.45);
          }
        }
      }
      if(!gown)girded();
      sashed();
    };
    // What a cut worn over trousers shows below the belt, over the hips; false where its hem has ended.
    const skirted=(kind:Cut)=>{
      const down=-.013-y;
      if(kind==='plate'){
        // The fauld: three lames, one over the other.
        const lame=(down/.041)%1;
        steel((1.08-.3*lame)*(lame>.86?.5:1)*(.9+.14*Math.exp(-((x/.03)**2))));
        return true;
      }
      if(kind==='coat'){
        // The coat's skirts: open in front, where the trousers show, their edges faced and piped like the coat's
        // front. (Behind, the front's copy leaves a vent up the middle, as a coat has.)
        const open=.03+.03*smooth(down,0,.122), edge=x-open;
        if(down>.122||(!back&&edge<0))return false;
        weave();
        if(edge<.02||.122-down<.012)c.multiplyScalar(.55);
        if((edge<.004&&edge>=0)||.122-down<.004)c.copy(gold);
        return true;
      }
      // A shirt's hem hangs a little unevenly, mail ends in points, leather in rounded flaps.
      const scallop=Math.abs((x/.07)%1-.5)*2, point=Math.abs((x/.03)%1-.5)*2;
      // Under a vest it is the shirt's tails that hang over the hips.
      const tails=kind==='shirt'||kind==='vest';
      const hem=tails?.116+.005*Math.cos(x*70):kind==='mail'?.122-.014*point:.122-.022*scallop**3;
      if(down>hem)return false;
      stuff(kind);
      if(tails){if(hem-down<.007)c.multiplyScalar(.6);}
      else if(kind==='leather'){
        if(hem-down<.006||scallop>.93)c.multiplyScalar(.5);
        if(Math.hypot((scallop)*.035,down-.095)<.006)c.set('#c9a24e');
      }else if(hem-down<.005)c.multiplyScalar(.6);
      return true;
    };
    // Leg armour, from under the hips down to the boots. The knee's cop is in front; behind, the hollow of the
    // knee is mail.
    const legged=(kind:Armour,of:string)=>{
      const mid=x-LEG_MID;
      if(kind==='mail')rings(of);
      else if(kind==='leather'){
        hide(of);
        // The seam runs down the thigh only: round the calf the picture is stretched and the stitches with it.
        if(stitched&&y>-KNEE+.07&&Math.abs(mid-.04)<.0028)c.set('#d8c9a0');
        const knee=Math.hypot(mid,y+KNEE)/.055;
        if(!back&&knee<1)c.multiplyScalar(knee>.82?.5:.74);
      }else{
        const ridge=Math.exp(-((mid/.035)**2)), cop=back?2:Math.hypot(mid,y+KNEE)/.06;
        if(cop<1)steel(cop>.86?.5:1+.3*Math.exp(-((cop/.5)**2)),of);
        else if(y>-KNEE+.075){
          steel(.8+.34*ridge,of);
          if(y<-KNEE+.083||y>-.147)c.multiplyScalar(.5);
        }else if(y<-KNEE-.08){
          steel(.8+.34*ridge,of);
          if(y>-KNEE-.088)c.multiplyScalar(.5);
        }else rings(of).multiplyScalar(.55);
      }
    };
    // The forearm's wrap has a strip of its own, well outside the hips: nearer in, the hips would wear its gold edges.
    // A gloved hand begins at the wrist, where the arm ends under it.
    if(!l.outfit && garb.gloves && x>.232 && y<=-.177 && y>-.33)c.set(garb.gloves).multiplyScalar(.9);
    else if(!l.outfit && x>.232 && y>-.177 && y<.016 && (!cut||garb.wraps)){
      // Under a sleeve there are no wraps of the figure's own; wraps that are worn lie over it as bracers.
      const edge=Math.min(.016-y,y+.177);
      c.set(edge<.012||Math.abs(edge-.021)<.002?'#dfb159':garb.wraps??'#382635');
      // A glove's cuff reaches a hand's breadth up the forearm, with a darker hem.
      if(garb.gloves&&y<-.118)c.set(garb.gloves).multiplyScalar(y>-.127?.55:.9+.1*Math.cos(x*380));
    }else if(sleeve)sleeved(cut!);
    else if(!l.outfit && y<-.013 && x<.214){
      // Under a robe the hips are of the robe's own cloth, so nothing shows where the skirt's top lies on them.
      const hips=y>(pants?-.135:-.3);
      if(hips&&cut&&pants&&skirted(cut)){/* painted */}
      else if(hips&&!(cut&&pants))c.copy(fabric).multiplyScalar(pants?.56:.8);
      // Trousers are slate with a faint weave, over brown boots. Under a robe there are plain dark ones of the
      // same make, seen when the figure bends, kneels or leaps.
      else if(garb.legs&&garb.leggings&&y>=-.774)legged(garb.legs,garb.leggings);
      else c.set(y<-.774?garb.boots??(pants?'#3b2a1e':'#382635'):garb.leggings??(pants?'#39474a':'#2c3238')).multiplyScalar(y<-.774?1:.9+.1*Math.cos(x*210));
      // Striped breeches: stripes of a second colour down the front and the back of each leg. The sides stay plain:
      // there the picture is stretched round the leg, and a stripe came out as a broad smear.
      if(garb.stripe&&garb.leggings&&!hips&&y>=-.774&&Math.abs(x-LEG_MID)<.058-.026*smooth(-y,.25,.7)&&Math.cos((x-LEG_MID)*190)<0)c.set(garb.stripe).multiplyScalar(.93);
      if(Math.abs(y+.793)<.009||y<-1.135)c.copy(gold);
    }else if(cut && y>-.19 && y<(l.body?.44:.448))bodice(cut);
    else if(l.outfit===0 && y>-.19 && y<(l.body?.44:.448) && (l.body?armhole>0||(y<.05&&x<.2):x<.179||y>.196)){
      // A man's vest is closed up to the top at the back; the opening and its lacing are in front only. A woman's
      // tunic has its deep neckline in front and a shallow one, close under the neck, behind.
      const neckline=l.body?(back?.5:.305+.2*smooth(x,0,.088)):back?.428+.03*smooth(x,0,.1):.346+.112*smooth(x,0,.115);
      const piping=Math.abs(y-neckline);
      const belt=Math.abs(y-.033);
      const stitch=Math.abs(x-.036-y*.18);
      const hem=Math.abs(y-.216);
      if(y<neckline){
        weave();
        if(belt<.027||piping<.025||hem<.009||(l.body&&hemmed>0&&armhole<.024*hemmed))c.multiplyScalar(.34);
        if(Math.abs(belt-.021)<.003||piping<.006||Math.abs(piping-.02)<.0025||(l.body&&hemmed>0&&armhole<.005*hemmed)||
          (stitch<.002&&x<.14&&y>.058)||hem<.003)c.copy(gold);
        // The belt's stone is its clasp, in front.
        if(!back&&Math.abs(y-.033)+x*.85<.021)c.set('#7adacb');
        sashed();
        // A man's vest is laced down the front: a darker opening with a cord crossing it.
        if(l.body && !back && y>.07 && y<neckline-.03 && x<.03){
          if(x<.011)c.multiplyScalar(.5);
          const zig=Math.abs(((y*26)%1+1)%1-.5)*2;
          if(Math.abs(x-.024*zig)<.0032)c.set('#e8dcc0');
        }
      }
    }else if(l.body&&l.outfit && x<.19 && y<.013+.09*x && y>-.209+.13*x){
      c.copy(fabric).multiplyScalar(.75+.16*Math.cos(95*x+11*y));
      const edge=Math.min(.013+.09*x-y,y+.209-.13*x);
      if(edge<.022)c.multiplyScalar(.44);
      if(edge<.004||Math.abs(edge-.019)<.002)c.copy(gold);
    }else if(!l.body&&(band||strap||brief||clasp<.014)){
      c.copy(trim||clasp<.014?gold:fabric);
      c.multiplyScalar(.86+.11*Math.cos(y*73+x*17)+.025*Math.cos(i*2));
      if(band&&border>.005&&border<.012)c.multiplyScalar(.55);
      if(band&&Math.abs(border-.014)<.0016)c.lerp(gold,.6);
      // Twin scrolls are woven into the cloth, so they follow the body.
      if(!back&&(band||strap)){
        const dx=x-.084,dy=y-.266;
        const arc=Math.hypot(dx,dy)+.005*Math.atan2(dy,dx);
        const knot=Math.hypot((x-.114)*1.48,y-.347);
        const thread=Math.min(Math.abs(arc-.031),Math.abs(knot-.016),Math.abs(knot-.022));
        if(thread<.006)c.multiplyScalar(.5);
        if(thread<.003||Math.abs(x-.134+.014*Math.sin(y*91))<.0026)c.copy(gold).multiplyScalar(.77+.21*Math.cos(x*135+y*80));
      }
      if(brief){
        const loop=Math.abs(Math.hypot((x-.091)*.75,y-waistline+.02)-.014);
        if(waistline-y<.025)c.multiplyScalar(.68);
        if(loop<.003||Math.abs(waistline-y-.023)<.0025)c.copy(gold);
      }
      if(clasp<.008)c.set('#7adacb');
    }else{
      const soft=(a:number,b:number)=>Math.exp(-a*a-b*b);
      const midriff=soft(x/.128,(y-.106)/.091);
      const abs=midriff*(.106*Math.cos((y-.086)*91)*soft((x-.04)/.042,0)
        -.105*soft(x/.008,0)-.083*soft((x-.075-.12*y)/.014,0));
      const collar=-.32*soft((x-.079)/.07,(y-.391-.22*x)/.009)+.115*soft((x-.079)/.066,(y-.407-.22*x)/.013);
      const thigh=.075*soft((x-.099)/.036,(y+.29)/.152)-.046*soft((x-.15)/.02,(y+.31)/.13);
      // From behind there is no belly and no collarbone: the groove of the spine, the inner edges of the shoulder
      // blades and two dimples over the hips.
      const spine=-.2*soft(x/.011,(y-.2)/.21)-.13*soft((x-.07-.3*(y-.3))/.013,(y-.31)/.065)
        +.07*soft((x-.12)/.05,(y-.32)/.06)-.14*soft((x-.032)/.012,(y-.035)/.011);
      c.multiplyScalar(1+thigh-.13*soft((x-.107)/.05,(y+.596)/.026)+(back?spine:abs+collar-.34*soft(x/.006,(y-.06)/.008)));
      if(l.body){
        const pec=soft((x-.085)/.08,(y-.317)/.081);
        const core=soft((x-.048)/.048,(y-.169)/.105);
        // The chest is a broad plate with a clear lower edge and a line down its middle, under the pit of the throat.
        if(!back)c.multiplyScalar(1+.2*pec-.42*soft((x-.078)/.075,(y-.243-.35*x*x)/.017)
          -.3*soft(x/.012,(y-.253)/.145)+.16*core*Math.cos(102*y-.6)
          -.16*soft((x-.064-.21*y)/.014,(y-.17)/.095)-.24*soft(x/.022,(y-.418)/.02));
        // The arm's muscles, painted where the sculpture swells: the shoulder cap with the notch under it, the
        // upper arm, the crease of the elbow and the forearm.
        const onArm=soft((x-.27)/.075,0);
        c.multiplyScalar(1+onArm*(.15*soft((x-.25)/.05,(y-.26)/.06)
          -.27*soft((y-.168-.8*Math.abs(x-.248))/.013,(x-.248)/.04)
          +.14*soft((x-.277)/.028,(y-.1)/.055)-.1*soft((x-.307)/.012,(y-.1)/.07)
          -.18*soft(0,(y-.012)/.012)+.09*soft((x-.301)/.03,(y+.075)/.06)));
      }
    }
    if(garb.charm&&x<.094){
      // The chain of a charm lies on the skin in the same wide curve as the neckline below it: from the base of the
      // neck at the shoulders down to the breastbone in front, in a shallow curve low on the nape behind, where it meets the front. It is a row of small
      // golden links, each painted round (lit from above, dark below and between), which reads as relief.
      const lie=back?.447+.015*smooth(x,0,.088):.386+.076*smooth(x,0,.088), off=(y-lie)/(back?.0036:.0058);
      if(Math.abs(off)<1){
        const along=(x/.0105)%1*2-1, round=Math.sqrt(Math.max(0,1-off*off)*Math.max(0,1-along*along));
        c.set('#d9b25f').multiplyScalar(.28+.62*round+.5*Math.max(0,round-.55)*Math.max(0,off+.2));
      }
      // The stone hangs from the chain's lowest link, over the neckline: a large drop, round above and drawn out
      // to a point, in a thin golden setting, lit from the upper left like a cut stone.
      const t=(.3805-y)/.05;
      if(!back&&t>0&&t<1){
        const wide=.0185*(t<.36?Math.sin(Math.PI/2*t/.36):Math.pow(1-(t-.36)/.64,.85));
        if(x<wide){
          const edge=x/wide;
          if(edge>.8||t<.05)c.set('#b98f43').multiplyScalar(1.15-.5*(edge-.8));
          else c.set(garb.charm).multiplyScalar(.62+.5*(1-edge)*(1-t)+.55*Math.max(0,1-Math.hypot(edge/.5,(t-.25)/.14)));
        }
      }
    }
    if(garb.cord&&!back&&x<.0935){
      // The cord that holds a cloak lies on the skin like a necklace, close round the base of the neck and a little
      // above a charm's chain: twisted cloth, round (lit from above, dark below), closed in front by a golden clasp.
      // It thins out towards the side of the neck, where it runs back under the hood; behind, the hood covers it.
      const lie=.412+.066*smooth(x,0,.09), off=(y-lie)/(.0075*(1-.8*smooth(x,.07,.0935)));
      if(Math.abs(off)<1)c.set(garb.cord).multiplyScalar((.3+.8*Math.sqrt(1-off*off))*(.8+.2*Math.cos(x*210+off*1.5))*(off>0?1.05:.8));
      if(Math.abs(y-.412)*.8+x<.014)c.set('#e2b64e').multiplyScalar(.65+.55*Math.max(0,1-Math.hypot(x/.011,(y-.416)/.012)));
    }
    const grain=.019*Math.sin(i*12.23+j*31.4)*Math.cos(i*23.4-j*9.6);
    c.multiplyScalar(1+grain);
    const rgb=c.getHex(),k=4*(j*n+i);
    pixels[k]=rgb>>16;pixels[k+1]=rgb>>8;pixels[k+2]=rgb;pixels[k+3]=255;
    pixels.copyWithin(4*(j*n+n-1-i),k,k+4);
    // Plate is smooth and somewhat metallic, mail less of both: more metal, and the armour goes black wherever
    // no lamp is near, because there is nothing for it to mirror. Front and back shine alike.
    if(gloss&&metal&&!back)for(const at of [i>>1,(n-1-i)>>1]){
      gloss[4*((j>>1)*gn+at)+1]=255*(metal>1?PLATE_SHINE.roughness:.6);
      gloss[4*((j>>1)*gn+at)+2]=255*(metal>1?PLATE_SHINE.metalness:.22);
    }
  }};
  paint(pixels,false,0,h);
  pixels.set(facePixels(l),n*h*4);
  // The picture is twice as wide as one view: the left half is the front, the right half the back (see
  // `frontAndBack`). The back is a copy of the front, repainted from the hips up to the neck, where the two differ.
  const rear=pixels.slice();
  // Leg armour differs behind too, down to under the knee.
  paint(rear,true,Math.floor((garb.legs?.5:1.17)/1.8*h),Math.ceil(1.7/1.8*h));
  const wide=new Uint8Array(2*pixels.length);
  for(let j=0;j<h+n;j++){
    wide.set(pixels.subarray(4*j*n,4*(j+1)*n),8*j*n);
    wide.set(rear.subarray(4*j*n,4*(j+1)*n),8*j*n+4*n);
  }
  const map=new T.DataTexture(wide,2*n,h+n);
  // Whatever reads this picture without `frontAndBack` (shadows do) reads the front half.
  map.repeat.set(.5,1);
  map.colorSpace=T.SRGBColorSpace;
  map.magFilter=map.minFilter=T.LinearFilter;
  map.needsUpdate=true;
  if(gloss){
    const sheen=new T.DataTexture(gloss,gn,(h+n)/2);
    sheen.magFilter=sheen.minFilter=T.LinearFilter;
    sheen.needsUpdate=true;
    // It belongs to the picture and goes when the picture goes.
    map.userData.sheen=sheen;
    map.addEventListener('dispose',()=>sheen.dispose());
  }
  return map;
}

/** Puts a newly painted picture on the body's material, with its shine where the figure wears metal (`gloss` in `bodyMap`). */
export function wearMap(material:T.MeshStandardMaterial,map:T.DataTexture){
  const sheen=(map.userData.sheen as T.DataTexture|undefined)??null;
  // With or without the second picture is another shader.
  if(!sheen!==!material.metalnessMap)material.needsUpdate=true;
  material.map?.dispose();
  material.map=map;
  material.metalnessMap=material.roughnessMap=sheen;
  material.metalness=sheen?1:0;
}

/** Makes a material read the front half of the body's picture on the front of the figure and the back half behind. */
function frontAndBack(material:T.MeshStandardMaterial,dwarf:boolean){
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying float vDepth;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n  vDepth=position.z;');
    shader.fragmentShader='varying float vDepth;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#ifdef USE_MAP
      diffuseColor*=texture2D(map,vMapUv+vec2(vDepth<-.004?.5:0.,0.));
    #endif`);
    // A little cool bounce in the sockets and under the brows. Use the
    // sampled skin so freckles, scars and the darker complexions keep their contrast.
    if(dwarf)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight+=diffuseColor.rgb*vec3(.043,.051,.064)*smoothstep(.64,.7,vMapUv.y);
      #include <opaque_fragment>`);
  };
  material.customProgramCacheKey=()=>dwarf?'dwarf-front-and-back':'body-front-and-back';
}

export function rigBody(chest:T.Group,joints:T.Group[],look:Look){
  const geometry=look.folk===2?dwarfBody(look,joints[10]):sculpt(look.body,joints[10]);
  // The head takes the shape of this figure's face: its jaw, its chin, its nose.
  if(look.folk!==2)shapeHead(geometry,look);
  const material=new T.MeshStandardMaterial({map:bodyMap(look)});
  frontAndBack(material,look.folk===2);
  const mesh=new T.SkinnedMesh(geometry,material);
  const bones=[chest,...joints].map(parent=>{
    const bone=new T.Bone();
    parent.add(bone);
    return bone;
  });
  chest.add(mesh);
  chest.parent!.updateWorldMatrix(true,true);
  mesh.bind(new T.Skeleton(bones));
  steady(mesh);
  mesh.castShadow=true;
  // The skin moves with its bones, so its own measure says nothing. A ball round the chest that holds the whole
  // figure in any pose tells when it is out of sight and need not be drawn.
  mesh.boundingSphere=new T.Sphere(new T.Vector3(),2.4);
  return mesh;
}
