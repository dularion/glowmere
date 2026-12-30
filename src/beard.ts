import * as T from 'three';
import {choices,type Look} from '../shared/protocol.ts';
import {dwarfBeard} from './dwarfHair.ts';
import {faceOf} from './portrait.ts';

const {lerp,smoothstep:smooth}=T.MathUtils;
const tau=Math.PI*2;
const bell=(x:number)=>Math.exp(-x*x);

// Sample the actual skin once per face, before hair is attached. Azimuth and
// height describe the cheek better than x and y near the corner of the jaw.
// Work in thousandths of the head's local unit, mirroring the left cheek.
const profiles=new Map<string,(angle:number,y:number)=>number>();
function profile(body:T.BufferGeometry,l:Look){
  const key=l.folk+'/'+l.face, known=profiles.get(key);
  if(known)return known;
  const cols=21, rows=26, sum=new Float32Array(cols*rows), weight=new Float32Array(sum.length);
  const p=new T.Vector3();
  const {first,count,place}=body.userData.head;
  const local=new T.Matrix4().fromArray(place).invert();
  for(let i=first;i<first+count;i++){
    p.fromBufferAttribute(body.attributes.position,i).applyMatrix4(local).multiplyScalar(1000);
    if(p.y>2||p.y< -171||p.z<0)continue;
    const a=Math.atan2(Math.abs(p.x),p.z)*13, h=-p.y/6;
    const r=Math.hypot(p.x,p.z);
    for(let j=Math.max(0,Math.floor(h)-1);j<=Math.min(rows-1,h+1.6);j++)
      for(let k=Math.max(0,Math.floor(a)-1);k<=Math.min(cols-1,a+1.6);k++){
        const w=Math.max(0,1.6-Math.abs(a-k))*Math.max(0,1.6-Math.abs(h-j));
        sum[j*cols+k]+=w*r;
        weight[j*cols+k]+=w;
      }
  }
  const radius=(angle:number,y:number)=>{
    const a=Math.min(Math.abs(angle)*13,cols-1), h=T.MathUtils.clamp(-y/6,0,rows-1);
    const i=Math.min(Math.floor(a),cols-2), j=Math.min(Math.floor(h),rows-2);
    const at=(k:number)=>weight[k]?sum[k]/weight[k]:110;
    const row=(k:number)=>lerp(at(k+i),at(k+i+1),a-i);
    return lerp(row(j*cols),row((j+1)*cols),h-j);
  };
  profiles.set(key,radius);
  return radius;
}

const shapes=new Map<string,T.BufferGeometry>();
/** A fitted cheek, moustache and any hanging hair share one draw and the scalp's colour. */
export function beardGeometry(body:T.BufferGeometry,l:Look){
  const key=[l.folk,l.face,l.beard].join('/'), known=shapes.get(key);
  if(known)return known;
  const radius=profile(body,l), cut=choices.beard[l.beard];
  if(l.folk===2){
    const g=dwarfBeard(l.beard,radius);
    shapes.set(key,g);
    return g;
  }
  // Both peoples use the lip seam in portrait.ts.
  const mouth=-97;
  const xyz:number[]=[], uv:number[]=[], sway:number[]=[], index:number[]=[];
  function patch(w:number,h:number,point:(u:number,t:number)=>[number,number,number,number,number]){
    const first=xyz.length/3;
    for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
      const [x,y,z,s,v]=point(i/w,j/h);
      xyz.push(x*.001,y*.001,z*.001);
      uv.push(s,v);
      sway.push(.15*smooth(-y,196,344));
      const b=first+j*(w+1)+i;
      if(j<h&&i<w)index.push(b,b+w+1,b+1,b+1,b+w+1,b+w+2);
    }
  }

  const chin=cut==='Goatee', box=cut==='Boxed', sides=cut==='Sideburns';
  const fork=cut==='Forked', long=cut==='Long', full=cut==='Full', plait=cut==='Braided';
  if(cut!=='Horseshoe'&&cut!=='Handlebar'){
    // The first rows hug the cheek. Below the jaw the hair rolls forward,
    // narrows toward its hem, then turns back under the chin into the throat.
    const length=long?153:fork?100:full?54:chin?39:plait?27:box?13:4;
    const extent=chin?.49:1.46;
    const sheet=(from:number,to:number,columns:number)=>patch(columns,10,(u,t)=>{
      const a=lerp(from,to,u), d=Math.abs(a), front=Math.cos(a), side=Math.sin(a);
      const cheek=smooth(d,.38,1.38), ear=smooth(d,1.02,1.42);
      const edge=smooth(Math.min(u,1-u),0,chin?.14:.05);
      const opening=mouth-(full||long||fork?12:15)-(box||full?6:9)*bell((d-.18)/.105);
      const beardLine=box?-103:full||long||fork?-75:chin?mouth-6:-112;
      const line=lerp(opening,beardLine,smooth(d,.19,chin?.38:.5));
      const top=lerp(line,-8,cheek*.63+ear*.37)+(sides?-9*(1-ear):0);
      const jaw=lerp(-151,-121,cheek)+62*ear;
      const root=lerp(top,jaw,Math.min(1,t/.5)), fall=Math.max(0,Math.min(1,(t-.5)/.3));
      const fold=smooth(t,.8,1);
      const furrow=Math.cos(31*a+.7*Math.sin(5*a+4*t))+.45*Math.sin(59*a+3*t);
      const thickness=full||long||fork?22:chin?13:box?9:7;
      const pile=(thickness+2*furrow)*smooth(t,0,.46)*edge;
      const r=radius(a,root)+lerp(-2,3,edge)+pile;
      const taper=chin?1-smooth(d,.23,.49):box?1-smooth(d,.42,1.08):front**1.65;
      const notch=fork?72*bell(d/.18):0;
      const skirt=sides?18:32+length*taper-notch;
      const bottom=jaw-((skirt+(box||sides?1.4:3)*furrow)*(1-ear)+6)*edge;
      const y=lerp(root,bottom,fall)+fold*(jaw-bottom+8);
      const narrow=1-(long?.72:fork?.41:chin?.32:box?.07:.14)*fall*taper;
      const x=r*side*narrow*(1-.35*fold);
      // Round the chin before turning underneath. The back edge runs
      // beneath the earlobe, avoiding a strip of bare jaw seen in profile.
      const tip=long?138:fork?143:full?126:chin?124:118;
      const z=(lerp(r,tip,fall*fall)+4*Math.sin(fall*Math.PI))*front-fold*front*63-22*cheek*t*edge;
      return [x,y,z,.5+a*.77+.041*t*Math.sin(6*a),.13+.78*t];
    });
    if(sides){
      sheet(-extent,-.82,16);
      sheet(.82,extent,16);
    }else sheet(-extent,extent,chin?24:48);
  }

  // Sweep a flattened section from the centre of the upper lip to each tip.
  // Rotate it with the path so it stays broad when the whiskers turn down.
  if(!sides&&cut!=='Short'){
    const shoe=cut==='Horseshoe', curl=cut==='Handlebar';
    const width=7+37*(faceOf(l).mouth??1);
    const thick=shoe||full||long||fork?13:chin?8:11;
    // Horizontal offset, height above the mouth, half width and depth.
    const path=[[0,15,7,7],[width*.38,17,thick,11],[width*.8,12,thick*.94,13]];
    if(shoe)path.push([width+5,-1,12,12],[width+7,-25,11,11],[width+5,-46,8,7],[width+1,-58,1,1]);
    else if(curl)path.push([width+11,8,7,9],[width+28,13,6,7],[width+32,27,3,4],[width+24,32,.5,.5]);
    else path.push([width+4,0,thick*.87,11],[width+(chin?17:9),chin?-11:-29,1,2]);
    const curves=[0,1,2,3].map(k=>new T.CatmullRomCurve3(path.map((p,i)=>new T.Vector3(p[k],i,0)),false,'catmullrom'));
    const steps=3*(path.length-1);
    const rows=Array.from({length:steps+1},(_,i)=>curves.map(c=>c.getPoint(i/steps).x));
    for(const sign of [-1,1])patch(8,steps,(u,t)=>{
      const k=Math.round(t*steps), [x,h,w,depth]=rows[k], y=mouth+h;
      const before=rows[Math.max(0,k-1)], after=rows[Math.min(steps,k+1)];
      const angle=Math.atan2(after[1]-before[1],after[0]-before[0]);
      const loop=sign*tau*u, cross=w*Math.sin(loop);
      const r=radius(Math.atan2(x,126),y);
      const tipLift=curl?32*smooth(t,.34,.81):shoe?-4*smooth(t,.65,1):chin?0:8*t;
      const z=Math.sqrt(Math.max(0,r*r-x*x))+3+tipLift;
      return [sign*(x-cross*Math.sin(angle)),y+cross*Math.cos(angle),z+depth*Math.cos(loop),
        .56*u+.038*t,.21+.7*t];
    });
  }
  if(plait){
    // Three interwoven ridges on a single taper, tucked into the chin at its root.
    patch(12,24,(u,t)=>{
      const a=tau*u, twist=3*a+9*Math.PI*t;
      const r=(21+4*Math.sin(twist))*(1-.45*t)*(1-.91*smooth(t,.86,1));
      return [r*Math.sin(a),-176-160*t,120+14*t+r*Math.cos(a),u+.15*Math.sin(twist),.24+.66*t];
    });
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('sway',new T.Float32BufferAttribute(sway,1));
  g.setIndex(index);
  g.computeVertexNormals();
  shapes.set(key,g);
  return g;
}
