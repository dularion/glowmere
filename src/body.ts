import * as T from 'three';
import {MarchingCubes} from 'three/addons/objects/MarchingCubes.js';
import {choices,type Look} from '../shared/protocol.ts';
import {facePixels,joinHead} from './portrait.ts';
import {applyDabs,DABS} from './dabs.ts';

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
  charm?:string}
/** Who goes in trousers instead of a long robe: those who fight up close, warriors and rogues. Mages and priests wear the robe, men and women alike. */
export const inTrousers=(l:Look)=>l.calling===1||l.calling===3;

export function bodyMap(l:Look,garb:Garb={}){
  const pants=inTrousers(l);
  const n=512,h=1024,pixels=new Uint8Array(n*(h+n)*4);
  const skin=new T.Color(choices.skin[l.skin]), fabric=new T.Color(garb.tunic??choices.tunic[l.tunic]);
  const gold=new T.Color('#ceaa71'),c=new T.Color();
  // The clothes are the same left and right: one half is painted and the other is its mirror image.
  // `back` paints the same clothes as seen from behind, where they differ.
  const paint=(pixels:Uint8Array,back:boolean,from:number,to:number)=>{for(let j=from;j<to;j++)for(let i=n/2;i<n;i++){
    const x=Math.abs(i/n-.5)*.76,y=j/h*1.8-1.2;
    const smooth=T.MathUtils.smoothstep;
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
    const armhole=Math.min(.19-.085*smooth(y,.24,.415),side-.028*smooth(y,.15,.2))-x;
    // The armhole's dark hem and its golden edge begin where it is cut, not down the whole side.
    const hemmed=smooth(y,.14,.19);
    // The forearm's wrap has a strip of its own, well outside the hips: nearer in, the hips would wear its gold edges.
    // A gloved hand begins at the wrist, where the arm ends under it.
    if(!l.outfit && garb.gloves && x>.232 && y<=-.177 && y>-.33)c.set(garb.gloves).multiplyScalar(.9);
    else if(!l.outfit && x>.232 && y>-.177 && y<.016){
      const edge=Math.min(.016-y,y+.177);
      c.set(edge<.012||Math.abs(edge-.021)<.002?'#dfb159':garb.wraps??'#382635');
      // A glove's cuff reaches a hand's breadth up the forearm, with a darker hem.
      if(garb.gloves&&y<-.118)c.set(garb.gloves).multiplyScalar(y>-.127?.55:.9+.1*Math.cos(x*380));
    }else if(!l.outfit && y<-.013 && x<.214){
      // Under a robe the hips are of the robe's own cloth, so nothing shows where the skirt's top lies on them.
      if(y>(pants?-.135:-.3))c.copy(fabric).multiplyScalar(pants?.56:.8);
      // Trousers are slate with a faint weave, over brown boots. Under a robe there are plain dark ones of the
      // same make, seen when the figure bends, kneels or leaps.
      else c.set(y<-.774?garb.boots??(pants?'#3b2a1e':'#382635'):garb.leggings??(pants?'#39474a':'#2c3238')).multiplyScalar(y<-.774?1:.9+.1*Math.cos(x*210));
      if(Math.abs(y+.793)<.009||y<-1.135)c.copy(gold);
    }else if(l.outfit===0 && y>-.19 && y<(l.body?.44:.448) && (l.body?armhole>0||(y<.05&&x<.2):x<.179||y>.196)){
      // A man's vest is closed up to the top at the back; the opening and its lacing are in front only. A woman's
      // tunic has its deep neckline in front and a shallow one, close under the neck, behind.
      const neckline=l.body?(back?.5:.305+.2*smooth(x,0,.088)):back?.428+.03*smooth(x,0,.1):.346+.112*smooth(x,0,.115);
      const piping=Math.abs(y-neckline);
      const belt=Math.abs(y-.033);
      const stitch=Math.abs(x-.036-y*.18);
      const hem=Math.abs(y-.216);
      if(y<neckline){
        c.copy(fabric).multiplyScalar(.78+.14*Math.cos(64*x-6*y)+.06*Math.sin(115*y));
        if(belt<.027||piping<.025||hem<.009||(l.body&&hemmed>0&&armhole<.024*hemmed))c.multiplyScalar(.34);
        if(Math.abs(belt-.021)<.003||piping<.006||Math.abs(piping-.02)<.0025||(l.body&&hemmed>0&&armhole<.005*hemmed)||
          (stitch<.002&&x<.14&&y>.058)||hem<.003)c.copy(gold);
        // The belt's stone is its clasp, in front.
        if(!back&&Math.abs(y-.033)+x*.85<.021)c.set('#7adacb');
        // A worn sash or belt takes the place of the tunic's own: broader, in its own colour with a weave across
        // it and darker edges, and knotted in front where the stone was.
        if(garb.sash&&belt<.034){
          c.set(garb.sash).multiplyScalar(belt>.028?.5:.84+.15*Math.cos(x*260)+.07*Math.cos(y*900));
          const knot=Math.abs(y-.033)+x*.85;
          if(!back&&knot<.024)c.set(garb.sash).multiplyScalar(knot>.018?.55:1.3);
        }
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
  }};
  paint(pixels,false,0,h);
  pixels.set(facePixels(l),n*h*4);
  // The picture is twice as wide as one view: the left half is the front, the right half the back (see
  // `frontAndBack`). The back is a copy of the front, repainted from the hips up to the neck, where the two differ.
  const rear=pixels.slice();
  paint(rear,true,Math.floor(1.17/1.8*h),Math.ceil(1.7/1.8*h));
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
  return map;
}

/** Makes a material read the front half of the body's picture on the front of the figure and the back half behind. */
function frontAndBack(material:T.MeshStandardMaterial){
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying float vDepth;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n  vDepth=position.z;');
    shader.fragmentShader='varying float vDepth;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#ifdef USE_MAP
      diffuseColor*=texture2D(map,vMapUv+vec2(vDepth<-.004?.5:0.,0.));
    #endif`);
  };
  material.customProgramCacheKey=()=>'body-front-and-back';
}

export function rigBody(chest:T.Group,joints:T.Group[],look:Look){
  const geometry=sculpt(look.body,joints[10]);
  const material=new T.MeshStandardMaterial({map:bodyMap(look)});
  frontAndBack(material);
  const mesh=new T.SkinnedMesh(geometry,material);
  const bones=[chest,...joints].map(parent=>{
    const bone=new T.Bone();
    parent.add(bone);
    return bone;
  });
  chest.add(mesh);
  chest.parent!.updateWorldMatrix(true,true);
  mesh.bind(new T.Skeleton(bones));
  mesh.castShadow=true;
  // The skin moves with its bones, so its own measure says nothing. A ball round the chest that holds the whole
  // figure in any pose tells when it is out of sight and need not be drawn.
  mesh.boundingSphere=new T.Sphere(new T.Vector3(),2.4);
  return mesh;
}
