import * as T from 'three';
import {choices} from '../shared/protocol.ts';

const tau=2*Math.PI;
const {lerp,smoothstep:smooth}=T.MathUtils;
type Point=[number,number,number];
type Vertex=[number,number,number,number,number,number,number?];
export type HairGrid=(width:number,rows:number,at:(i:number,j:number)=>Vertex)=>void;
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
const curve=(points:Point[])=>new T.CatmullRomCurve3(points.map(p=>v(...p)));

// Frames for both the hair and its fastenings. Transport the wide axis up
// from the tip so it doesn't roll as the braid bends over the shoulder.
function sections(path:T.CatmullRomCurve3,steps:number,wreath:boolean){
  let wide=wreath?v(0,1,0):v(1,0,0);
  return Array.from({length:steps+1},(_,i)=>{
    const t=1-i/steps, center=path.getPointAt(t), along=path.getTangentAt(t);
    wide=wide.clone().addScaledVector(along,-wide.dot(along)).normalize();
    return {center,along,wide,out:along.clone().cross(wide)};
  }).reverse();
}

const silver=new T.Color('#d5e5f1'), gold=new T.Color('#f6c26c'), bronze=new T.Color('#985821');
const jade=new T.Color('#12bfae'), amethyst=new T.Color('#ac57db'), enamel=new T.Color('#244253');

// All pins, settings, stones and rims share one vertex-coloured draw.
function ornaments(){
  const xyz:number[]=[], rgb:number[]=[], motion:number[]=[], index:number[]=[];
  function ring(axis:T.Vector3,across:T.Vector3,center:T.Vector3,profile:[number,number,T.Color][],
    sides:number,free=0,hold=0,flatten=1){
    const first=xyz.length/3, forward=axis.clone().cross(across);
    profile.forEach(([h,r,tint],j)=>{
      for(let i=0;i<sides;i++){
        const a=-tau*i/sides;
        const p=center.clone().addScaledVector(axis,h).addScaledVector(across,r*Math.cos(a))
          .addScaledVector(forward,flatten*r*Math.sin(a));
        xyz.push(p.x,p.y,p.z);
        rgb.push(tint.r,tint.g,tint.b);
        motion.push(free,hold);
        const b=first+j*sides+i, c=first+j*sides+(i+1)%sides;
        if(j)index.push(b-sides,b,c-sides,c-sides,b,c);
      }
    });
  }
  function jewel(at:T.Vector3,normal:T.Vector3,across:T.Vector3,size:number,metal:T.Color,gem:T.Color,free=0,hold=0){
    ring(normal,across,at,[[0,size,metal],[size*.24,size*.88,metal],[size*.29,size*.68,gem],
      [size*.65,size*.32,gem],[size*.71,0,silver]],4,free,hold,1.35);
  }
  function cuff(frame:ReturnType<typeof sections>[number],r:number,metal:T.Color,free=0,hold=0){
    const {center,along,wide,out}=frame, h=.59*r;
    ring(along,wide,center,[[-h,r*.61,bronze],[-.76*h,r,metal],[0,r*.89,enamel],[.76*h,r,metal],[h,r*.61,bronze]],8,free,hold);
    const normal=out.clone().multiplyScalar(out.z*center.z<0?-1:1);
    jewel(center.clone().addScaledVector(normal,r*.92),normal,wide,r*.57,metal,metal===gold?jade:amethyst,free,hold);
  }
  function pin(center:T.Vector3,dir:T.Vector3,length:number,metal:T.Color,gem:T.Color){
    const axis=dir.normalize(), wide=v(0,0,1).cross(axis).normalize();
    ring(axis,wide,center,[[-length,0,metal],[-.65*length,.005,metal],[length,.006,metal],
      [length+.006,.011,metal],[length+.012,.004,bronze]],6);
    jewel(center.clone().addScaledVector(axis,length+.02),axis.clone().cross(wide),wide,.018,metal,gem);
  }
  function finish(){
    if(!xyz.length)return;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.setAttribute('sway',new T.Float32BufferAttribute(motion,2));
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
  }
  return {pin,cuff,jewel,finish};
}

export function dressHair(style:number,broad:boolean,grid:HairGrid){
  const metal=ornaments();
  // One surface per plait. Each row makes a V across its broad faces. The
  // centre crease wanders left then right as one half folds over the other.
  function braid(points:Point[],width:number,links:number,trim:T.Color,route:'front'|'back'|'crown'='back',clasp=0){
    const front=route==='front', wreath=route==='crown';
    const woven=links*4, steps=wreath?woven:woven+4, sides=8;
    const frames=sections(curve(points),steps,wreath);
    const free=(t:number)=>wreath?0:(front?.14:.88)*Math.max(0,(t*steps-clasp)/(steps-clasp))**2;
    const hold=(t:number)=>wreath?0:(front?1:-1)*smooth(t,.17,.62);
    grid(sides,steps,(i,j)=>{
      const {center,along,wide,out}=frames[j], t=j/steps;
      const a=-tau*i/sides, x=Math.cos(a), z=Math.sin(a);
      const phase=j*Math.PI/2, cross=Math.sin(phase), valley=z*z*z*z;
      const tip=Math.max(0,j-woven), bound=wreath?0:smooth(j,woven-2,woven);
      const taper=wreath?1:lerp(1,.79,t)*lerp(1,.78,bound);
      const r=width*taper;
      const spread=tip?[1,1.29,1.39,1.02,.08][tip]:1;
      const ridge=1+.19*Math.cos(phase)*x-.07*Math.cos(2*phase);
      const u=tip?x*spread:x*ridge+.31*cross*valley;
      const depth=tip?z*spread:z*(1.02-.4*valley+.22*cross*x+.1*Math.cos(2*phase));
      const fan=links>5?.23*tip:0;
      const fold=tip?fan+(tip===4?.57*Math.sin(3*a+.6):0):(.83*valley+.2*cross*x)*(1-bound)*smooth(j,0,2);
      // A clasp compresses the folds to a round section at its waist.
      const band=clasp?1-smooth(Math.abs(j-clasp),0,2.4):0;
      const p=center.clone().addScaledVector(wide,lerp(r*u,width*.84*x,band))
        .addScaledVector(out,lerp(r*.85*depth,width*.84*z,band)).addScaledVector(along,fold*r*(1-band));
      // The grain travels across each fold, changing direction at the
      // central seam. Only the free brush below the cuff runs lengthwise.
      const grain=(j+.45*x+.13*cross)/14;
      const shade=.39-.18*valley+.09*cross*x;
      return [p.x,p.y,p.z,tip?i/sides:grain,tip?.24+.17*tip:shade,free(t),hold(t)];
    });
    if(clasp)metal.cuff(frames[clasp],width,trim,free(clasp/steps),hold(clasp/steps));
    if(!wreath)metal.cuff(frames[woven],width*.79,trim,free(woven/steps),hold(woven/steps));
    return frames[clasp].center;
  }
  // Drawn into a coil with a hollow at the pin. The texture follows the wrap.
  function coil(center:T.Vector3,axis:T.Vector3,r:number,cols:number,rows:number){
    axis.normalize();
    const right=v(0,1,0).cross(axis).normalize(), up=axis.clone().cross(right);
    grid(cols,rows,(i,j)=>{
      const a=-tau*i/cols, t=j/rows, b=Math.PI*t;
      const w=r*Math.sin(b)**.7*(1+.07*Math.sin(7*a+4*t));
      const p=center.clone().addScaledVector(axis,r*(1.55*t-.65-.36*smooth(t,.79,1)))
        .addScaledVector(right,Math.cos(a)*w).addScaledVector(up,Math.sin(a)*w);
      return [p.x,p.y,p.z,i/cols+.52*t,.27+.57*t,0];
    });
  }
  const chest=broad?.181:.231, back=broad?-.258:-.198;
  const name=choices.style[style];
  if(name==='High knot'||name==='Topknot'){
    const c=v(0,.202,-.081);
    coil(c,v(0,.54,-1),.084,20,10);
    metal.pin(c,v(1,.26,.04),.109,gold,jade);
    metal.cuff({center:v(0,.155,-.068),along:v(0,.91,-.415).normalize(),wide:v(1,0,0),out:v(0,.415,.91).normalize()},.062,gold);
  }else if(name==='Ponytail'){
    metal.cuff({center:v(0,.145,-.143),along:v(0,-.22,-1).normalize(),wide:v(1,0,0),out:v(0,.98,-.22).normalize()},.052,silver);
  }else if(name==='Twins'){
    for(const s of [-1,1])braid([[s*.082,.025,-.091],[s*.14,-.095,-.153],[s*.166,-.31,back],
      [s*.18,-.46,back-.012],[s*.194,-.65,back+.023]],.041,5,gold);
  }else if(name==='War braids'||name==='Knot and braids'){
    const tied=name==='Knot and braids';
    for(const s of [-1,1])braid([tied?[s*.019,.02,-.167]:[s*.073,.018,-.073],
      tied?[s*.139,-.106,-.113]:[s*.132,-.096,-.09],[s*.176,-.229,-.036],[s*.177,-.294,broad?.038:.084],
      [s*.169,-.38,chest-.065],[s*.163,-.465,chest],[s*.15,tied?-.574:-.518,chest+.004]],tied?.052:.041,4,tied?silver:gold,'front');
    if(tied)metal.cuff({center:v(0,.031,-.171),along:v(0,-.84,-.54).normalize(),wide:v(1,0,0),out:v(0,.54,-.84).normalize()},.055,silver);
  }else if(name==='Side braid'){
    braid([[-.05,.075,-.115],[-.116,-.024,-.139],[-.164,-.155,-.045],
      [-.187,-.266,.037],[-.181,-.351,chest-.091],[-.168,-.464,chest+.017],[-.137,-.57,chest+.014],[-.104,-.713,chest+.008]],.066,8,gold,'front',4);
  }else if(name==='Crown braid'){
    const arch=Array.from({length:17},(_,i):Point=>{
      const a=Math.PI*(i/8-1);
      return [.14*Math.sin(a),.069+.033*Math.cos(a)+.009*Math.sin(2*a),.144*Math.cos(a)-.017];
    });
    braid(arch,.029,11,silver,'crown');
    coil(v(0,.024,-.157),v(0,.12,-1),.088,12,7);
    metal.pin(v(0,.038,-.163),v(1,.31,0),.107,silver,amethyst);
    metal.jewel(v(-.069,.085,.119),v(-.47,.38,.8).normalize(),v(.86,0,.505).normalize(),.024,silver,amethyst);
  }else if(name==='High braid'){
    const fastening=braid([[0,.109,-.081],[0,.159,-.136],[.004,.145,-.212],[.01,.028,-.243],[.014,-.191,back-.035],
      [.024,-.46,back-.041],[-.013,-.751,back-.025]],.063,10,silver,'back',3);
    metal.pin(fastening,v(.94,.27,-.05),.103,silver,jade);
  }else if(name==='Twin coils'){
    for(const s of [-1,1]){
      const c=v(s*.104,.145,-.085);
      coil(c,v(s*.54,.64,-.6),.072,16,9);
      metal.pin(c,v(s,.5,-.05),.074,gold,amethyst);
    }
  }
  return metal.finish();
}
