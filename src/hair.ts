import * as T from 'three';
import {choices,type Look} from '../shared/protocol.ts';
import {CROWN} from './portrait.ts';

const tau=Math.PI*2;
const smooth=T.MathUtils.smoothstep;
const lerp=T.MathUtils.lerp;

// The U coordinate follows the width of a lock, V runs from the roots to
// the ends. Keep the fine grain in the texture rather than in individual tubes.
// How many locks lie side by side across the texture. The shell has two columns to a lock.
const LOCKS=7;
function fibres(){
  const w=1024,h=256,data=new Uint8Array(w*h*4);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const u=i/w,v=j/h;
    const a=tau*(u+.009*Math.sin(6*v+tau*3*u)+.004*Math.cos(8*v+tau*5*u));
    // Broad locks, LOCKS of them across the texture: light along the middle of each, dark in the crease between
    // two, and every lock a shade of its own. The single hairs are only a faint grain on top.
    const across=LOCKS*u+(.05+.1*v)*Math.sin(tau*2*u+5*v), lock=Math.floor(across)%LOCKS, within=across-Math.floor(across);
    // At the crown the hair is one smooth surface; the locks only come apart further down, and towards the ends
    // each of them splits once more, not in its middle.
    const apart=smooth(v,.08,.5), part=.38+.24*Math.sin(lock*3.1), split=smooth(v,.5,.8)*Math.exp(-(((within-part)/.07)**2));
    const ridge=lerp(1,Math.sin(Math.PI*within)**.55,apart)-.45*split, tone=.1*Math.sin(lock*2.4+1)*apart;
    const strands=.03*Math.sin(71*a+v*4)+.022*Math.cos(167*a-v*8)+.014*Math.cos(222*a+v*7);
    const sheen=Math.exp(-(((v-.32-.05*Math.sin(lock*1.7))/.12)**2))*ridge;
    // Dark where the hair grows out, light along its length, darker again towards the tips.
    const shade=(.5+.36*ridge+tone+strands+.24*sheen)
      *(.42+.58*smooth(v,.02,.3)-.4*smooth(v,.6,1));
    const k=(j*w+i)*4;
    data.fill(Math.min(255,255*shade),k,k+3);data[k+3]=255;
  }
  return data;
}
const grain=fibres();

type Surface=(u:number,t:number)=>T.Vector3;
// One ring of a strand: where its middle is, how wide and how deep it is there, and how far it is turned.
type Row=[number,number,number,number,number,number?];

// The skull under the hair, read off the head's own rings: for each height its half width, its middle from front
// to back and its half depth there.
const skullCurves=[0,1,2,3].map(k=>new T.CatmullRomCurve3(CROWN.map((row,i)=>new T.Vector3(row[k],i,0)),false,'catmullrom'));
const SKULL=Array.from({length:81},(_,i)=>skullCurves.map(c=>c.getPoint(i/80).x));
const TOP=CROWN[CROWN.length-1][0], EAR=CROWN[0][0];
function skullAt(y:number){
  let i=1;
  while(i<SKULL.length-1&&SKULL[i][0]<y)i++;
  const a=SKULL[i-1],b=SKULL[i],t=Math.min(Math.max((y-a[0])/(b[0]-a[0]),0),1);
  const at=(k:number)=>a[k]+(b[k]-a[k])*t;
  return {wide:at(1),middle:(at(2)+at(3))/2,deep:(at(2)-at(3))/2};
}

// A hairline: how high the hair begins (low on the forehead for every style, little of it shows), by how far round the head from straight ahead (0) to the nape (pi).
type Line=[number,number][];
const heightOn=(line:Line,turn:number)=>{
  let i=1;
  while(i<line.length-1&&line[i][0]<turn)i++;
  const [a,b]=[line[i-1],line[i]];
  return lerp(a[1],b[1],smooth(turn,a[0],b[0]));
};
// Brushed back from the forehead, round the ear, down to the nape.
const SWEPT:Line=[[0,.076],[.5,.08],[.9,.064],[1.15,.02],[1.32,-.03],[1.5,.012],[1.9,-.01],[2.3,-.1],[Math.PI,-.122]];
// Parted in the middle: highest at the parting, coming down over the temples.
const PARTED:Line=[[0,.094],[.2,.088],[.5,.072],[.8,.05],[1,.026],[1.3,-.03],[1.5,.012],[1.9,-.01],[2.3,-.1],[Math.PI,-.122]];

// Hair that hangs: from which turn of the head on, how long at the sides and at the back, how far it spreads, and
// how deep the points at its ends are cut.
type Fall={from:number;side:number;back:number;flare:number;points:number};
// A strand of its own (a knot, a tail, a plait) as rings of [x, y, z, radius], and how much its two ends move.
// `weave` is how many turns a plait has: its painted strands then run slantwise, one way and the other by turns.
type Strand={path:number[][];sway:[number,number];weave?:number};
type Style={line:Line;lift:number;fall?:Fall;strands?:Strand[]};

const plait=(s:number,path:number[][]):Strand=>({path:path.map(([x,y,z,r])=>[s*x,y,z,r]),sway:[0,1]});
const bun:Strand={path:[[0,.165,-.055,.028],[0,.21,-.08,.06],[0,.258,-.09,.056],[0,.296,-.088,.018]],sway:[0,0]};
// A plait swells and narrows turn by turn along its way, and ends in a point.
const braided=(s:number,through:number[][],thick:number):Strand=>{
  const way=new T.CatmullRomCurve3(through.map(([x,y,z])=>new T.Vector3(s*x,y,z)),false,'catmullrom');
  return {path:Array.from({length:15},(_,i)=>{
    const p=way.getPoint(i/14);
    // Each turn bulges and leans a little to one side, the next one to the other.
    return [p.x+(i%4<2?.005:-.005)*s,p.y,p.z,i===14?.007:thick*(i%2?1:.6)*(i?1:.6)];
  }),sway:[0,1],weave:7};
};
// The same, but first gathered and bound at the back of the head, and only then parted into the two plaits.
const GATHERED=[[.018,.0,-.2],[.09,-.075,-.175],[.152,-.17,-.07],[.158,-.28,.05],[.152,-.4,.1],[.15,-.54,.105]];
const gather:Strand={path:[[0,.075,-.125,.03],[0,.055,-.16,.05],[0,.025,-.188,.046],[0,-.005,-.203,.03]],sway:[0,0]};
// Two plaits that begin at the back of the head, come forward under the ears and hang in front of the shoulders.
const OVER_SHOULDER=[[.075,.03,-.125],[.125,-.06,-.115],[.16,-.16,-.04],[.158,-.27,.06],[.152,-.4,.1],[.15,-.54,.105]];
const STYLES:Style[]=[
  // Riverfall: long and straight, parted, strands framing the face.
  {line:PARTED,lift:.011,fall:{from:.8,side:.34,back:.62,flare:.28,points:.07}},
  // High knot.
  {line:SWEPT,lift:.009,strands:[bun]},
  // Windswept: short and tousled.
  {line:PARTED,lift:.02,fall:{from:.9,side:.09,back:.13,flare:.55,points:.085}},
  // Bob.
  {line:PARTED,lift:.012,fall:{from:.75,side:.16,back:.19,flare:.24,points:.03}},
  // Twins: two plaits down the back.
  {line:SWEPT,lift:.009,strands:[-1,1].map(s=>plait(s,[[.1,-.01,-.1,.03],[.15,-.12,-.15,.04],[.18,-.3,-.19,.04],[.195,-.48,-.2,.032],[.2,-.6,-.19,.006]]))},
  // Ponytail.
  {line:SWEPT,lift:.009,strands:[{path:[[0,.138,-.1,.028],[0,.15,-.15,.046],[0,.085,-.192,.052],[0,-.15,-.215,.048],[0,-.42,-.23,.034],[0,-.64,-.22,.006]],sway:[0,1]}]},
  // Mane: long and full.
  {line:PARTED,lift:.017,fall:{from:.8,side:.3,back:.8,flare:.46,points:.1}},
  // War braids: shoulder length, and a plait from the back of the head over each shoulder.
  {line:PARTED,lift:.012,fall:{from:.9,side:.19,back:.3,flare:.3,points:.05},
    strands:[-1,1].map(s=>braided(s,OVER_SHOULDER.slice(0,5),.027))},
  // Topknot with the rest left long down the back.
  {line:SWEPT,lift:.009,fall:{from:2,side:.2,back:.36,flare:.3,points:.06},strands:[bun]},
  // Knot and braids: all of it gathered into a knot at the back of the head, bound, and parted into two plaits.
  {line:SWEPT,lift:.009,strands:[gather,...[-1,1].map(s=>braided(s,GATHERED,.036))]},
  // Swept crest: short, brushed up and back in tufts that end in points, the middle ones highest.
  {line:SWEPT,lift:.01,strands:[[-.075,0],[-.038,.018],[0,.03],[.038,.018],[.075,0]].map(([x,high])=>
    ({path:[[x,.14,.075,.03],[x*1.15,.2+high,.02,.034],[x*1.3,.225+high,-.06,.024],[x*1.45,.205+high,-.15,.004]],sway:[0,.25] as [number,number]}))},
];

// How deep each point at the end of hanging hair is cut: the same row of points on every head.
const CUT=[.2,1,.45,.85,.1,.7,.3,.95,.5,.15,.8,.35,1,.6];
const shapes=new Map<number,T.BufferGeometry>();

/**
 * A hairstyle with few faces, the way it is done where many figures share a screen. The hair on the head is a thin
 * shell laid on the skull itself, each column of it ending exactly on the hairline, so that line is smooth. Where
 * hair hangs, the same columns simply run on downwards and end in broad points. Knots, tails and plaits are plain
 * tubes. Every corner knows how freely it moves (`sway`), and the strands themselves are painted.
 */
function shapeOf(style:number,broad:boolean){
  const key=style+(broad?100:0), made=shapes.get(key);
  if(made)return made;
  const {line,lift,fall,strands=[]}=STYLES[style]??STYLES[0];
  const xyz:number[]=[], uv:number[]=[], sway:number[]=[], index:number[]=[];
  const grid=(across:number,down:number,at:(i:number,j:number)=>[number,number,number,number,number,number])=>{
    const first=xyz.length/3;
    for(let j=0;j<=down;j++)for(let i=0;i<=across;i++){
      const [x,y,z,u,v,free]=at(i,j);
      xyz.push(x,y,z);uv.push(u,v);sway.push(free);
      const b=first+j*(across+1)+i;
      if(j<down&&i<across)index.push(b,b+across+1,b+1,b+1,b+across+1,b+across+2);
    }
  };
  const ring=skullAt(EAR);
  // The shell and what hangs from it. Half of the rows lie on the skull, the other half hang.
  const columns=28, rows=13, onSkull=7;
  // `inset` moves hanging hair towards the neck (or, negative, away from it): the outside of the hair and its
  // underside are the same sheet at two distances.
  const layer=(inset:number)=>(i:number,j:number):[number,number,number,number,number,number]=>{
    const a=tau*i/columns-Math.PI, turn=Math.abs(a), side=Math.sin(a), front=Math.cos(a);
    const hangs=fall?smooth(turn,fall.from-.15,fall.from+.15):0;
    // Every second column is the middle of a lock: it stands out a little and ends in the lock's point, the
    // columns between are the creases. Parted hair falls over the forehead in short points the same way.
    const mid=i%2, point=mid*(.35+.65*CUT[(i>>1)%CUT.length]);
    const length=fall?lerp(fall.side,fall.back,smooth(turn,1.5,2.4))+fall.points*point*(j===rows?1:0):0;
    const fringe=line===PARTED?.03*point*(1-smooth(turn,.9,1.3)):0;
    const end=lerp(heightOn(line,turn)-fringe,-length,hangs);
    const turnAt=Math.max(end,EAR);
    const crown=TOP+.5*lift;
    const y=j<=onSkull?crown-(crown-turnAt)*(1-Math.cos(j/onSkull*Math.PI/2)):lerp(turnAt,end,(j-onSkull)/(rows-onSkull));
    const u=i/columns*2+.5/LOCKS, v=j/rows, clump=(mid?.5:-.5)*.012*smooth(v,.12,.7);
    if(y>=EAR){
      // On the skull: a little way off it, drawn in to a single point over the crown.
      // It is rounded over the crown, where it stands a little higher so the skin never shows between the rows.
      const {wide,middle,deep}=skullAt(Math.min(y,TOP-.004));
      const close=y>TOP?Math.sqrt(Math.max(0,1-((y-TOP)/(.5*lift))**2)):1, off=lift+.006*smooth(y,.09,TOP)+clump
        // Hair has body: it stands off the skull, most at the back of the head, and lies close where it begins.
        +(.007+.014*smooth(turn,1,2.4))*smooth(y-turnAt,0,.05);
      return [(wide+off)*close*side,y+.004*smooth(y,.09,TOP),middle+(deep+off)*close*front,u,v,0];
    }
    // Below the ears: hair that hangs spreads a little, goes behind the shoulders at the back and lies in front
    // of them at the sides; hair that ends at the nape follows the neck inwards.
    const depth=EAR-y, spread=smooth(depth,0,.22), behind=smooth(-front,-.2,.3), thick=inset*smooth(depth,0,.07)*hangs;
    const out=lerp(1-depth,1+(fall?.flare??0)*spread*lerp(.4,1,behind),hangs);
    // A man's back and shoulders are broader: his hanging hair lies further out and further back over them.
    const wider=broad?hangs*smooth(depth,.06,.3):0;
    const x=(ring.wide+lift+clump-thick)*side*out*(1+.3*wider*(1-behind));
    const z=ring.middle+(ring.deep+lift+clump-thick)*front*lerp(1-depth,1+.55*spread*behind,hangs)+.09*smooth(depth,.12,.4)*(1-behind)*hangs-.085*wider*behind;
    return [x,y,z,u,v,Math.min(1,depth/.45)**1.5];
  };
  grid(columns,rows,layer(-.012));
  if(fall){
    // Hair that hangs has body: a second sheet nearer the neck, joined to the outer one along the ends, so from
    // below it is a mass of hair and not a sheet of paper.
    grid(columns,rows-onSkull,(i,j)=>layer(.034)(i,j+onSkull));
    grid(columns,1,(i,j)=>layer(j?.034:-.012)(i,rows));
  }
  // Strands of their own: a tube along a smooth line through the rings, closing to a point at its end.
  for(const {path,sway:[from,to],weave} of strands){
    const curves=[0,1,2,3].map(k=>new T.CatmullRomCurve3(path.map((ringOf,i)=>new T.Vector3(ringOf[k],i,0)),false,'catmullrom'));
    const steps=3*(path.length-1), sides=6;
    const middle=Array.from({length:steps+1},(_,j)=>curves.map(c=>c.getPoint(j/steps).x));
    grid(sides,steps,(i,j)=>{
      const [x,y,z,r]=middle[j], next=middle[Math.min(j+1,steps)], before=middle[Math.max(j-1,0)];
      const along=new T.Vector3(next[0]-before[0],next[1]-before[1],next[2]-before[2]).normalize();
      const across=new T.Vector3(1,0,0).cross(along).normalize(), other=along.clone().cross(across);
      const a=tau*i/sides, p=across.multiplyScalar(Math.cos(a)*r).addScaledVector(other,Math.sin(a)*r);
      const slant=weave?Math.abs((j/steps*weave)%1-.5):0;
      return [x+p.x,y+p.y,z+p.z,i/sides+slant,.25+.75*j/steps,lerp(from,to,(j/steps)**2)];
    });
  }
  const g=new T.BufferGeometry();
  g.setIndex(index);
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('sway',new T.Float32BufferAttribute(sway,1));
  g.computeVertexNormals();
  shapes.set(key,g);
  return g;
}

/** Puts the hair (and a man's beard) on a head. `stream` says how hard the air pulls the hair back, 0 at rest. */
export function hairstyle(head:T.Group,l:Look){
  const map=new T.DataTexture(grain,1024,256);
  map.wrapS=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.colorSpace=T.SRGBColorSpace;
  map.needsUpdate=true;
  const color=new T.Color(choices.hair[l.hair]).multiplyScalar(1.94).lerp(new T.Color('#acb9e8'),.026);
  // The strands also stand a little proud of the surface, so light catches them one by one.
  const material=new T.MeshStandardMaterial({color,map,bumpMap:map,bumpScale:.7,roughness:.5,side:T.DoubleSide});
  const style=l.style;
  // Hair moves where it is drawn: every corner is pushed by the same small drift, as far as it is free to move.
  // Backwards when the figure runs, up when it falls and down when it leaps, found from how the head itself moves.
  const drift={value:new T.Vector3()};
  material.onBeforeCompile=shader=>{
    shader.uniforms.drift=drift;
    shader.vertexShader='uniform vec3 drift;\nattribute float sway;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      transformed+=drift*sway;`);
  };
  material.customProgramCacheKey=()=>'hair-drift';
  const mesh=new T.Mesh(shapeOf(style,l.body===1),material);
  mesh.castShadow=true;
  const where=new T.Vector3();
  let pulled=0, follow:number|undefined, last=performance.now();
  mesh.onBeforeRender=()=>{
    const now=performance.now(), dt=Math.min((now-last)/1000,.1);
    last=now;
    head.getWorldPosition(where);
    follow=follow===undefined?where.y:follow+(where.y-follow)*(1-Math.exp(-dt*9));
    const lag=follow-where.y;
    drift.value.set(0,T.MathUtils.clamp(lag*(lag>0?.8:.35),-.07,.15),-.3*pulled);
  };
  head.add(mesh);
  if(style===9){
    // A golden band where the hair is gathered, and one near the end of each plait.
    const gold=new T.MeshStandardMaterial({color:'#d8b266',metalness:.5,roughness:.35});
    const bound=new T.Mesh(new T.CylinderGeometry(.058,.056,.024,14),gold);
    bound.position.set(0,.04,-.175);
    bound.rotation.x=1.05;
    head.add(bound);
    for(const s of [-1,1]){
      const band=new T.Mesh(new T.CylinderGeometry(.034,.034,.03,10),gold);
      band.position.set(s*.153,-.4,.1);
      head.add(band);
    }
  }
  // The beard is its own small piece on the face, all of it in one draw.
  function layer(parent:T.Group){
    const xyz:number[]=[],uv:number[]=[],index:number[]=[];
    function patch(width:number,rows:number,repeats:number,sample:Surface){
      const offset=xyz.length/3;
      for(let i=0;i<=rows;i++)for(let j=0;j<=width;j++){
        const t=i/rows,u=j/width,p=sample(u,t);
        xyz.push(p.x,p.y,p.z);
        uv.push(u*repeats,t);
        const b=offset+i*(width+1)+j;
        if(i<rows&&j<width)index.push(b,b+width+1,b+1,b+1,b+width+1,b+width+2);
      }
    }
    function finish(){
      if(!xyz.length)return;
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setIndex(index);
      g.computeVertexNormals();
      const mesh=new T.Mesh(g,material);
      mesh.castShadow=true;
      parent.add(mesh);
    }
    // A broad, flattened section sweeps down the lock. The ends break into
    // fine points on the same surface, without separate round strands.
    function fall(rows:Row[],tips:number,repeat=1){
      const curves=[0,1,2,3,4,5].map(k=>new T.CatmullRomCurve3(
        rows.map((row,i)=>new T.Vector3(row[k]??0,i,0)),false,'catmullrom'));
      const steps=6*(rows.length-1);
      const rings=Array.from({length:steps+1},(_,i)=>curves.map(c=>c.getPoint(i/steps).x));
      patch(repeat>1?112:64,steps,repeat,(u,t)=>{
        const [x,y,z,w,d,angle]=rings[Math.round(t*steps)];
        const a=tau*u,wide=Math.sin(a);
        const split=.45*Math.cos(12*wide)+.28*Math.cos(23*wide+1)+.27*Math.cos(35*wide);
        const flow=.5+.5*Math.sin(11*a+.6*Math.sin(5*t+2*a));
        const s=w*wide, depth=d*Math.cos(a)*(.93+.07*flow);
        return new T.Vector3(x+s*Math.cos(angle)+depth*Math.sin(angle),
          y+tips*smooth(t,.69,1)*(.81*wide*wide+.42*split),
          z+depth*Math.cos(angle)-s*Math.sin(angle));
      });
    }
    return {patch,fall,finish};
  }
  const cap=layer(head);
  // A man's beard is one sheet of hair that follows the jaw from ear to ear and hangs from it: short at the
  // ears, longest under the chin, a little way off the skin, drawn in to a point where it is long.
  if(l.body===1&&l.beard){
    const b=l.beard, reach=[0,.035,.07,.21,.035][b], point=[0,.25,.3,.8,.25][b];
    cap.patch(56,10,1.5,(u,t)=>{
      const turn=(u-.5)*3, front=Math.cos(turn), away=Math.abs(turn);
      // It starts just under the lower lip and lies over the chin, which stands forward, not behind it.
      const top=-.116+.1*smooth(away,.45,1.5);
      const hang=(.03+reach*Math.max(front,0)**1.6)*t;
      const narrow=1-point*t*t*smooth(front,.2,1);
      const puff=.016*Math.sin(Math.PI*Math.min(t*1.3,1))+.007;
      const chin=.03*smooth(front,.35,1)*(1-.5*t*t);
      return new T.Vector3((.118+puff)*Math.sin(turn)*narrow,top-hang,
        .018+(.112+chin+puff)*front*narrow-.035*t*t*(1-smooth(front,.6,1)));
    });
    // The braided one hangs on from the chin as one bound plait.
    if(b===4)cap.fall([[0,-.145,.126,.022,.018],[0,-.2,.122,.02,.018],
      [0,-.27,.118,.018,.016],[0,-.33,.114,.008,.002]],.012,.5);
    if(b>=2)for(const s of [-1,1])cap.fall([[s*.004,-.064,.139,.012,.007,s*1.5],[s*.032,-.07,.132,.014,.007,s*1.3],
      [s*.062,-.092,.116,.005,.002,s*1.1]],.004,.2);
  }
  cap.finish();
  return {stream(amount:number){pulled=amount;}};
}
