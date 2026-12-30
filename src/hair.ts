import * as T from 'three';
import {choices,type Look} from '../shared/protocol.ts';
import {CROWN} from './portrait.ts';
import {dwarfHair} from './dwarfHair.ts';
import {beardGeometry} from './beard.ts';
import {dressHair,type HairGrid} from './braids.ts';

const tau=Math.PI*2;
const smooth=T.MathUtils.smoothstep;
const lerp=T.MathUtils.lerp;

// The U coordinate follows the width of a lock, V runs from the roots to
// the ends. Keep the fine grain in the texture rather than in individual tubes.
// How many locks lie side by side across the texture. The shell has two columns to a lock.
const LOCKS=7;
function fibres(short=false,dwarf=false){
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
    const shade=(short?.64+.18*ridge+.46*tone+1.6*strands+.15*sheen:.5+.36*ridge+tone+strands+.24*sheen)
      *(.42+.58*smooth(v,.02,.3)-.4*smooth(v,.6,1));
    const k=(j*w+i)*4;
    if(dwarf){
      // Long wavering ribbons and fine bristles run down both the mane and
      // the beard. Colour varies along a fold, even on the dark hair swatches.
      const strand=a+.023*Math.sin(a*7+v*5)+.008*Math.sin(a*16-v*7);
      const bundle=.77+.14*Math.cos(13*strand+v*7)+.09*Math.sin(26*strand-v*3);
      const grain=.075*Math.sin(119*strand)+.06*Math.cos(48*strand+v*4)+.036*Math.sin(232*strand);
      const light=shade*(bundle+grain+.12);
      data[k]=Math.min(255,255*light);
      data[k+1]=Math.min(255,255*light*(.84+.16*bundle));
      data[k+2]=Math.min(255,255*light*(.79+.21*bundle));
    }else data.fill(Math.min(255,255*shade),k,k+3);
    data[k+3]=255;
  }
  return data;
}
const grain=fibres(), shortGrain=fibres(true);
let dwarfGrain:Uint8Array|undefined;

// The skull under the hair, read off the head's own rings: for each height its half width, its middle from front
// to back and its half depth there.
const skullCurves=[0,1,2,3].map(k=>new T.CatmullRomCurve3(CROWN.map((row,i)=>new T.Vector3(row[k],i,0)),false,'catmullrom'));
const SKULL=Array.from({length:81},(_,i)=>skullCurves.map(c=>c.getPoint(i/80).x));
export const TOP=CROWN[CROWN.length-1][0], EAR=CROWN[0][0];
export function skullAt(y:number){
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
// Smooth tails and locks. Woven hair and its fastenings are built in braids.ts.
type Strand={path:number[][];sway:[number,number]};
type Style={line:Line;lift:number;fall?:Fall;strands?:Strand[];short?:Cut;bound?:boolean};
/** A number between nought and one for a pair of whole numbers: always the same for the same pair. */
const speck=(a:number,b:number)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s);};
// Cut short: clear of the ear and high at the nape.
const CROPPED:Line=[[0,.078],[.5,.082],[.9,.066],[1.15,.024],[1.32,-.022],[1.5,.016],[1.9,.002],[2.3,-.055],[Math.PI,-.075]];
// A high forehead: the hair has gone back at the temples and thinned over the brow.
const RECEDING:Line=[[0,.157],[.6,.161],[.98,.139],[1.24,.043],[1.35,-.021],[1.55,.015],[2,-.028],[2.5,-.091],[Math.PI,-.11]];

// A single fan at the crown, then shared rings all the way to the hairline.
// The ridges and the painted grain follow the same sweep across the skull.
type Cut='crop'|'brush'|'crest'|'fringe'|'temples';
function shortHair(cut:Cut,line:Line,lift:number,xyz:number[],uv:number[],sway:number[],index:number[]){
  const columns=56, rows=12;
  const fringe=cut==='fringe', crest=cut==='crest', brush=cut==='brush', receding=cut==='temples';
  const sweep=fringe?.58:crest?-.27:brush?-.12:receding?0:.46;
  for(let j=0;j<=rows;j++)for(let i=0;i<(j?columns:1);i++){
    const t=j/rows, a=tau*i/columns-Math.PI, turn=Math.abs(a);
    const side=Math.sin(a), front=Math.cos(a), brow=1-smooth(turn,.65,1.25);
    const point=(i%2)*(.35+.65*speck(i,2)), ragged=(receding?.22:1)*(.006*(speck(i,8)-.5)-.007*point);
    const bangs=fringe?brow*(.016+.033*point+.017*Math.sin(a*4+.4)):0;
    const peak=crest?.03*Math.exp(-((a+.08)**2)/.027):0;
    const end=Math.min(.16,heightOn(line,turn)+ragged-bangs-peak);
    const y=TOP-(TOP-end)*(1-Math.cos(t*Math.PI/2));
    const {wide,middle,deep}=skullAt(Math.max(y,EAR));
    const x=wide*side, z=deep*front, crown=smooth(y,.066,.16);
    const flow=x+sweep*z+.009*Math.sin(29*z+13*x);
    const wave=Math.sin(184*flow+1.4*Math.sin(56*flow));
    const ridge=.004*wave+.002*Math.sin(367*flow+1);
    const blend=smooth(1-t,0,.24);
    const height=crest?.081*Math.exp(-((x/.065)**2+((z-.024)/.104)**2)):
      brush?.038+.005*Math.cos(53*x):fringe?.032:receding?.005:.024;
    const rise=blend*crown*(height+ridge*(brush?1.9:1));
    const depth=Math.max(0,EAR-y);
    const width=Math.min(1,wide/.055)*(.002+blend*(lift+ridge+.009*crown)
      +brow*(fringe?.018:.003)*smooth(t,.4,1));
    const dx=crest?.39*rise:fringe?.017*brow*t*t:-.48*rise;
    xyz.push(x*(1-depth)+side*width+dx,y+rise,middle+z*(1-depth)+front*width-(brush||crest?.34*rise:0));
    // Keep the grain running back over the ear as the skull turns away.
    const temple=side*smooth(Math.abs(x),.045,.128);
    uv.push(.5+4.2*flow+temple*(.24-1.6*z)+.08*side*t*t,.18+.68*t);
    sway.push(0);
    if(!j)continue;
    const b=1+(j-1)*columns, k=b+i, next=b+(i+1)%columns;
    if(j===1)index.push(0,k,next);
    else index.push(k-columns,k,next-columns,next-columns,k,next);
  }
}

const gather:Strand={path:[[0,.075,-.125,.03],[0,.055,-.16,.05],[0,.025,-.188,.046],[0,-.005,-.203,.03]],sway:[0,0]};
const SIDE:Line=[[0,.077],[.52,.092],[.82,.076],...SWEPT.slice(3)];
const STYLES:Style[]=[
  // Riverfall: long and straight, parted, strands framing the face.
  {line:PARTED,lift:.011,fall:{from:.8,side:.34,back:.62,flare:.28,points:.07}},
  // High knot.
  {line:SWEPT,lift:.009,bound:true},
  // Windswept: short and tousled.
  {line:PARTED,lift:.02,fall:{from:.9,side:.09,back:.13,flare:.55,points:.085}},
  // Bob.
  {line:PARTED,lift:.012,fall:{from:.75,side:.16,back:.19,flare:.24,points:.03}},
  // Twins: two plaits down the back.
  {line:SWEPT,lift:.009,bound:true},
  // Ponytail.
  {line:SWEPT,lift:.009,bound:true,strands:[{path:[[0,.138,-.1,.028],[0,.15,-.15,.046],[0,.085,-.192,.052],[0,-.15,-.215,.048],[0,-.42,-.23,.034],[0,-.64,-.22,.006]],sway:[0,1]}]},
  // Mane: long and full.
  {line:PARTED,lift:.017,fall:{from:.8,side:.3,back:.8,flare:.46,points:.1}},
  // War braids gather all the hair behind the ears, leaving the neck clear.
  {line:PARTED,lift:.012,bound:true},
  {line:SWEPT,lift:.009,fall:{from:2,side:.2,back:.36,flare:.3,points:.06},bound:true},
  {line:SWEPT,lift:.009,strands:[gather],bound:true},
  // Swept crest: short, brushed up and back in tufts that end in points, the middle ones highest.
  {line:SWEPT,lift:.01,strands:[[-.075,0],[-.038,.018],[0,.03],[.038,.018],[.075,0]].map(([x,high])=>
    ({path:[[x,.14,.075,.03],[x*1.15,.2+high,.02,.034],[x*1.3,.225+high,-.06,.024],[x*1.45,.205+high,-.15,.004]],sway:[0,.25] as [number,number]}))},
  // The short, bristly cuts (Antonia, 2026-12-29: "for men in general we need more hairstyles that are short
  // haired bristly").
  {line:CROPPED,lift:.009,short:'crop'},
  {line:CROPPED,lift:.012,short:'brush'},
  {line:SWEPT,lift:.011,short:'crest'},
  {line:PARTED,lift:.014,short:'fringe'},
  {line:RECEDING,lift:.008,short:'temples'},
  // Shared braid styles follow the men's short cuts on the wire.
  {line:SIDE,lift:.015,bound:true},
  {line:SWEPT,lift:.009,bound:true},
  {line:SWEPT,lift:.014,bound:true},
  {line:PARTED,lift:.012,bound:true,strands:[-1,1].map(s=>({
    path:[[s*.077,.11,.08,.019],[s*.111,.049,.082,.021],[s*.119,-.048,.084,.013],[s*.098,-.157,.092,.001]],
    sway:[0,.12] as [number,number]}))},
  // Bald: no hair is put on the head at all (`hairstyle`). The shape is the crop's and only serves whatever is
  // fitted over hair (a head cloth).
  {line:CROPPED,lift:.009,short:'crop'},
];

// How deep each point at the end of hanging hair is cut: the same row of points on every head.
const CUT=[.2,1,.45,.85,.1,.7,.3,.95,.5,.15,.8,.35,1,.6];
const shapes=new Map<number,{hair:T.BufferGeometry;metal?:T.BufferGeometry}>();

/**
 * A hairstyle with few faces, the way it is done where many figures share a screen. The hair on the head is a thin
 * shell laid on the skull itself, each column of it ending exactly on the hairline, so that line is smooth. Where
 * hair hangs, the same columns run downwards into broad points. Plaits and coils share the grid builder and
 * the hair mesh. Each corner carries its free movement and shoulder support in `sway`.
 */
function shapeOf(style:number,broad:boolean,full=false){
  const key=style+(broad?100:0)+(full?1000:0), made=shapes.get(key);
  if(made)return made;
  const {line,lift,fall,strands=[],short,bound}=STYLES[style]??STYLES[0];
  const xyz:number[]=[], uv:number[]=[], sway:number[]=[], index:number[]=[];
  const grid:HairGrid=(across,down,at)=>{
    const first=xyz.length/3;
    for(let j=0;j<=down;j++)for(let i=0;i<=across;i++){
      const [x,y,z,u,v,free,hold=0]=at(i,j);
      xyz.push(x,y,z);uv.push(u,v);sway.push(free,hold);
      const b=first+j*(across+1)+i;
      if(j<down&&i<across)index.push(b,b+across+1,b+1,b+1,b+across+1,b+across+2);
    }
  };
  const ring=skullAt(EAR);
  // The shell and what hangs from it. Half of the rows lie on the skull, the other half hang.
  const compact=bound&&choices.style[style]!=='Ponytail';
  const warBraids=choices.style[style]==='War braids';
  const columns=compact?24:28, rows=compact?7:13, onSkull=compact?5:7;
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
    const part=line===SIDE?.028*Math.sin(a*3+.4)*(1-smooth(turn,.55,1.22)):0;
    // At the nape, the centre part rises between the plaits. Sweep the grain
    // out towards their roots and tuck the lower edge against the skull.
    const nape=warBraids?smooth(turn,2,Math.PI):0;
    const end=lerp(heightOn(line,turn)-fringe+part,-length,hangs)+.013*nape;
    const turnAt=Math.max(end,EAR);
    const crown=TOP+.5*lift;
    const y=j<=onSkull?crown-(crown-turnAt)*(1-Math.cos(j/onSkull*Math.PI/2)):lerp(turnAt,end,(j-onSkull)/(rows-onSkull));
    const v=j/rows, u=i/columns*2+.5/LOCKS+(bound?.19*Math.sin(a)*v+(line===SIDE?.26*v:0):0)
      +Math.sign(a)*.19*nape*smooth(v,.29,.93);
    const clump=(mid?.5:-.5)*.012*smooth(v,.12,.7);
    const body=.007+.014*smooth(turn,1,2.4), keeps=full?hangs:0;
    const thin=lift;
    if(y>=EAR){
      // On the skull: a little way off it, drawn in to a single point over the crown.
      // It is rounded over the crown, where it stands a little higher so the skin never shows between the rows.
      const {wide,middle,deep}=skullAt(Math.min(y,TOP-.004));
      const close=y>TOP?Math.sqrt(Math.max(0,1-((y-TOP)/(.5*lift))**2)):1, off=thin+.006*smooth(y,.09,TOP)+clump
        // Hair has body: it stands off the skull, most at the back of the head, and lies close where it begins.
        // Hanging hair is drawn in at the ear, where an elf's ear comes out of it. Over an ear that stays under the
        // hair (`full`) that would be a dip in its side: there it keeps its body and falls straight past the ear.
        +body*lerp(smooth(y-turnAt,0,.05),1,keeps);
      const sweep=bound?smooth(y,.07,TOP)*(.013+.011*front*close):0;
      return [(wide+off)*close*side,y+.004*smooth(y,.09,TOP)+sweep,middle+(deep+off)*close*front,u,v,0];
    }
    // Below the ears: hair that hangs spreads a little, goes behind the shoulders at the back and lies in front
    // of them at the sides; hair that ends at the nape follows the neck inwards.
    const depth=EAR-y, spread=smooth(depth,0,.22), behind=smooth(-front,-.2,.3), thick=inset*smooth(depth,0,.07)*hangs;
    const close=1-depth-(warBraids&&j===rows?.12:0);
    const out=lerp(close,1+(fall?.flare??0)*spread*lerp(.4,1,behind),hangs);
    // A man's back and shoulders are broader: his hanging hair lies further out and further back over them.
    const wider=broad?hangs*smooth(depth,.06,.3):0;
    const x=(ring.wide+thin+clump-thick+body*keeps)*side*out*(1+.3*wider*(1-behind));
    const z=ring.middle+(ring.deep+thin+clump-thick+body*keeps)*front*lerp(close,1+.55*spread*behind,hangs)+.09*smooth(depth,.12,.4)*(1-behind)*hangs-.085*wider*behind;
    return [x,y,z,u,v,Math.min(1,depth/.45)**1.5];
  };
  if(short)shortHair(short,line,lift,xyz,uv,sway,index);
  else grid(columns,rows,layer(-.012));
  if(fall){
    // Hair that hangs has body: a second sheet nearer the neck, joined to the outer one along the ends, so from
    // below it is a mass of hair and not a sheet of paper.
    grid(columns,rows-onSkull,(i,j)=>layer(.034)(i,j+onSkull));
    grid(columns,1,(i,j)=>layer(j?.034:-.012)(i,rows));
  }
  // Strands of their own: a tube along a smooth line through the rings, closing to a point at its end.
  for(const {path,sway:[from,to]} of strands){
    const curves=[0,1,2,3].map(k=>new T.CatmullRomCurve3(path.map((ringOf,i)=>new T.Vector3(ringOf[k],i,0)),false,'catmullrom'));
    const steps=3*(path.length-1), sides=6;
    const middle=Array.from({length:steps+1},(_,j)=>curves.map(c=>c.getPoint(j/steps).x));
    grid(sides,steps,(i,j)=>{
      const [x,y,z,r]=middle[j], next=middle[Math.min(j+1,steps)], before=middle[Math.max(j-1,0)];
      const along=new T.Vector3(next[0]-before[0],next[1]-before[1],next[2]-before[2]).normalize();
      const across=new T.Vector3(1,0,0).cross(along).normalize(), other=along.clone().cross(across);
      const a=tau*i/sides, p=across.multiplyScalar(Math.cos(a)*r).addScaledVector(other,Math.sin(a)*r);
      return [x+p.x,y+p.y,z+p.z,i/sides,.25+.75*j/steps,lerp(from,to,(j/steps)**2)];
    });
  }
  const metal=bound?dressHair(style,broad,grid):undefined;
  const g=new T.BufferGeometry();
  g.setIndex(index);
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('sway',new T.Float32BufferAttribute(sway,short?1:2));
  g.computeVertexNormals();
  const shape={hair:g,metal};
  shapes.set(key,shape);
  return shape;
}

/**
 * Whether a style's hair is let down at the sides and lies over the ears: every style whose hair hangs from the
 * crown, the short tousled one too (Antonia, 2026-12-30: "dont show the ears through": seen from behind, a
 * human's ear came out through the Windswept hair, whose sides are short but flare).
 */
export const coversEars=(style:number):boolean=>{
  const fall=(STYLES[style]??STYLES[0]).fall;
  return !!fall&&fall.from<1.5;
};

/** Attach a hairstyle, its matching fastenings and an optional beard to the same head joint. */
export function hairstyle(head:T.Group,l:Look,body:T.BufferGeometry){
  const strands=l.folk===2?(dwarfGrain??=fibres(false,true)):STYLES[l.style]?.short?shortGrain:grain;
  const map=new T.DataTexture(strands,1024,256);
  map.wrapS=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.colorSpace=T.SRGBColorSpace;
  map.needsUpdate=true;
  const color=new T.Color(choices.hair[l.hair]).multiplyScalar(1.94).lerp(new T.Color('#acb9e8'),.026);
  if(l.folk===2)color.multiplyScalar(.62);
  // The strands also stand a little proud of the surface, so light catches them one by one.
  const material=new T.MeshStandardMaterial({color,map,bumpMap:map,bumpScale:.7,roughness:.5,side:T.DoubleSide});
  if(l.folk===2){
    material.emissive.copy(color);
    material.emissiveMap=map;
    material.emissiveIntensity=.042;
  }
  const style=l.style;
  // Hair moves where it is drawn: every corner is pushed by the same small drift, as far as it is free to move.
  // Backwards when the figure runs, up when it falls and down when it leaps, found from how the head itself moves.
  const drift={value:new T.Vector3()};
  const settle={value:new T.Matrix3()};
  const turn=new T.Matrix4(), inverseScale=new T.Matrix4().makeScale(1/head.scale.x,1/head.scale.y,1/head.scale.z);
  // A braid over the shoulder is supported by the chest as the head turns.
  // Its clasps have the same weights. Ordinary hair has a zero second component.
  function moving(m:T.MeshStandardMaterial){
    m.onBeforeCompile=shader=>{
      shader.uniforms.drift=drift;
      shader.uniforms.settle=settle;
      shader.vertexShader='uniform vec3 drift;\nuniform mat3 settle;\nattribute vec2 sway;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        transformed=mix(transformed,settle*transformed,abs(sway.y));
        transformed+=vec3(drift.xy,sway.y>0.0?-drift.z:drift.z)*sway.x;`);
    };
    m.customProgramCacheKey=()=>'hair-drift-2';
    return m;
  }
  const {hair,metal}=l.folk===2?dwarfHair(style):shapeOf(style,l.body===1,l.folk===1&&coversEars(style));
  const mesh=new T.Mesh(hair,moving(material));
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
  if(l.body===1&&l.beard){
    const geometry=beardGeometry(body,l);
    const beard=new T.Mesh(geometry,geometry.groups.length?[material,moving(new T.MeshStandardMaterial({
      color:'#eeb458',metalness:.48,roughness:.31,side:T.DoubleSide
    }))]:material);
    if(choices.style[style]==='Bald')beard.onBeforeRender=mesh.onBeforeRender;
    beard.castShadow=true;
    head.add(beard);
  }
  // A bald head carries no hair; a beard stays.
  if(choices.style[style]!=='Bald')head.add(mesh);
  if(metal){
    const trim=new T.Mesh(metal,moving(new T.MeshStandardMaterial({
      vertexColors:true,metalness:.38,roughness:.27,side:T.DoubleSide
    })));
    trim.castShadow=true;
    head.add(trim);
  }
  // `mesh` is the hair itself, for whatever has to fit over it (a head cloth: `bandana` in src/attire.ts).
  return {mesh,fit(helm:boolean,cloak:boolean){
    mesh.geometry=dwarfHair(style,helm,cloak).hair;
  },stream(amount:number){
    pulled=amount;
    if(metal){
      turn.makeRotationFromQuaternion(head.quaternion).transpose().scale(head.scale).premultiply(inverseScale);
      settle.value.setFromMatrix4(turn);
    }
  }};
}
