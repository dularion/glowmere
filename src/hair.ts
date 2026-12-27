import * as T from 'three';
import {MarchingCubes} from 'three/addons/objects/MarchingCubes.js';
import {choices,type Look} from '../shared/protocol.ts';

const tau=Math.PI*2;
const smooth=T.MathUtils.smoothstep;

// The U coordinate follows the width of a lock, V runs from the roots to
// the ends. Keep the fine grain in the texture rather than in individual tubes.
function fibres(){
  const w=1024,h=256,data=new Uint8Array(w*h*4);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const u=i/w,v=j/h;
    const a=tau*(u+.009*Math.sin(6*v+tau*3*u)+.004*Math.cos(8*v+tau*5*u));
    const sweep=Math.sin(12*a+.8*Math.cos(4*a+v*5));
    const strands=.066*Math.sin(71*a+v*4)+.053*Math.cos(167*a-v*8)+.041*Math.cos(222*a+v*7);
    const sheen=Math.exp(-(((v-.32-.06*Math.sin(3*a))/.105)**2));
    const shade=(.71+.1*sweep+.064*Math.sin(27*a)+strands+.17*sheen)
      *(.78+.22*smooth(v,0,.19)-.18*smooth(v,.68,1));
    const k=(j*w+i)*4;
    data.fill(Math.min(255,255*shade),k,k+3);data[k+3]=255;
  }
  return data;
}
const grain=fibres();

// One ring of a lock: where its middle is, how wide and how deep it is there, and how far it is turned.
type Row=[number,number,number,number,number,number?];
type Surface=(u:number,t:number)=>T.Vector3;

/** Every lock of a hairstyle, each as rings from its root to its end, in the head's own space. */
function locksOf(style:number):Row[][]{
  const locks:Row[][]=[];
  // Mane and war braids hang loose like the riverfall; the others are swept up or back.
  const loose=style===0||style===3||style===6||style===7;
  if(loose){
    const long=style===0||style===6;
    // A mane is fuller across the back.
    const full=style===6?1.18:1;
    locks.push([[0,.158,-.042,.059,.024],[0,.1,-.098,.141,.06],
      [0,-.016,-.109,.162*full,.065],[0,-.124,-.124,.172*full,.074*full],
      [0,long?-.35:-.201,long?-.21:-.16,.19*full,.052*full],
      [0,long?-.643:-.25,long?-.231:-.17,.202*full,.04],
      [0,long?-.96:-.306,long?-.181:-.161,.126,.012]]);
  }
  for(const s of [-1,1]){
    if(loose||style===2){
      const end=style===0?-.371:style===3||style===7?-.236:style===6?-.2:s<0?-.127:-.176;
      const curl=style===0?.178:style===3||style===7?.118:style===6?.05:.071;
      locks.push([[s*.008,.166,.026,.05,.013,s*1.39],
        [s*.071,.156,.062,.07,.026,s*1.06],
        [s*.135,.103,.057,.086,.029,s*1.22],
        [s*.152,.02,.046,.078,.026,s*1.34],
        [s*.151,end*.36,.05,.067,.028,s*1.35],
        [s*.148,end*.75,curl*.69,.059,.022,s*1.22],
        [s*.103,end,curl,.028,.008,s*.82]]);
    }else{
      locks.push([[s*.111,.101,.063,.017,.01,s],
        [s*.136,.049,.051,.039,.014,s*1.2],[s*.14,-.014,.042,.026,.01,s*1.31],
        [s*.121,-.081,.054,.008,.006,s*1.2]]);
    }
    // Two bound braids hang down in front of the shoulders.
    if(style===7)locks.push([[s*.118,.06,.04,.026,.02],[s*.146,-.04,.07,.03,.026],
      [s*.15,-.17,.1,.028,.026],[s*.148,-.3,.115,.026,.024],
      [s*.146,-.42,.118,.022,.02],[s*.146,-.5,.115,.01,.008]]);
    // Under the knot, a thick plait hangs in front of each shoulder: it swells and narrows turn by turn, is
    // bound with a ring near its end and opens into a tuft below it.
    if(style===9)locks.push([[s*.112,.05,.04,.024,.02],[s*.142,-.02,.07,.042,.036],[s*.15,-.07,.088,.032,.028],
      [s*.154,-.12,.098,.045,.038],[s*.156,-.17,.106,.032,.028],[s*.156,-.22,.112,.045,.038],
      [s*.156,-.27,.116,.032,.028],[s*.156,-.32,.119,.043,.037],[s*.156,-.365,.121,.026,.023],
      [s*.156,-.415,.122,.048,.04],[s*.156,-.475,.122,.038,.032],[s*.156,-.545,.12,.01,.008]]);
    // A wing of hair sweeps up and back from each temple.
    if(style===10)locks.push([[s*.1,.12,.075,.05,.03,s*.7],[s*.155,.165,.02,.062,.036,s*1],
      [s*.185,.175,-.055,.056,.03,s*1.2],[s*.2,.155,-.135,.014,.01,s*1.3]]);
    if(style===4)locks.push([[s*.087,.054,-.111,.036,.019],[s*.139,.053,-.165,.056,.055],
      [s*.194,-.062,-.197,.072,.062],[s*.205,-.29,-.231,.059,.047],
      [s*.232,-.57,-.211,.035,.01]]);
  }
  if(style===1||style===8||style===9){
    locks.push([[0,.277,-.089,.02,.02],[0,.259,-.096,.07,.061],
      [0,.205,-.103,.091,.084],[0,.147,-.103,.073,.065],[0,.112,-.096,.022,.021]]);
  }else if(style===5){
    locks.push([[0,.119,-.108,.04,.027],[0,.153,-.18,.082,.062],
      [0,.054,-.23,.094,.063],[0,-.207,-.265,.088,.046],
      [0,-.431,-.294,.076,.034],[0,-.656,-.264,.045,.01]]);
  }
  if(style===10){
    // Short hair brushed up and back in tufts that end in points, the middle ones highest, and cropped at the nape.
    for(const [x,high] of [[-.085,0],[-.045,.02],[0,.035],[.045,.02],[.085,0]]){
      locks.push([[x,.165,.09,.034,.022],[x*1.2,.235+high,.03,.046,.03],
        [x*1.4,.262+high,-.05,.038,.026],[x*1.55,.235+high,-.15,.01,.008]]);
    }
    locks.push([[0,.1,-.14,.125,.04],[0,.0,-.162,.12,.04],[0,-.085,-.152,.07,.012]]);
  }
  // Under the knot the rest hangs down the back to the shoulders.
  if(style===8)locks.push([[0,.02,-.135,.11,.045],[0,-.09,-.15,.135,.05],
    [0,-.23,-.165,.13,.04],[0,-.36,-.16,.08,.012]]);
  return locks;
}

/** Where the long hair at the back swings from, and the hair's surface for each style, made once. */
const PIVOT:[number,number,number]=[0,.077,-.126];
/** How far the fringe hangs below the hairline. */
const FRINGE=.04;
const shapes=new Map<number,T.BufferGeometry>();

/**
 * A hairstyle as one surface. The cap on the skull and every lock are rounded shapes that melt into each other
 * where they meet, the way the body's limbs do, so there is no seam where a lock leaves the head: the whole
 * head of hair is a single skin, not strips laid on top of one another.
 */
function shapeOf(style:number){
  const made=shapes.get(style);
  if(made)return made;
  const loose=style===0||style===3||style===6||style===7;
  // Each lock becomes a row of short pieces along a smooth line through its rings.
  const locks=locksOf(style).map((rows,phase)=>{
    const curves=[0,1,2,3,4,5].map(k=>new T.CatmullRomCurve3(rows.map((row,i)=>new T.Vector3(row[k]??0,i,0)),false,'catmullrom'));
    const steps=4*(rows.length-1);
    const rings=Array.from({length:steps+1},(_,i)=>curves.map(c=>c.getPoint(i/steps).x));
    const reach=Math.max(...rings.map(r=>Math.max(r[3],r[4])))+.03;
    const low=[0,1,2].map(k=>Math.min(...rings.map(r=>r[k]))-reach), high=[0,1,2].map(k=>Math.max(...rings.map(r=>r[k]))+reach);
    return {rings,low,high,phase};
  });
  const melt=(a:number,b:number,r:number)=>Math.min(a,b)-Math.max(0,r-Math.abs(a-b))**2/(4*r);
  // How far along the nearest lock the last asked point lies: 0 at its root and on the cap, 1 at its very end.
  let along=0;
  // How far above the hairline the last asked point lies, where the cap is what was found there.
  // And how far round the head from straight ahead, so the fringe can be cut into points there.
  let rim=1, round=0;
  function distance(x:number,y:number,z:number){
    along=0;rim=1;round=0;
    // The cap: a little way off the skull, down to the hairline in front and to the nape behind. Away from the
    // head there is no need to ask.
    let hair=1;
    if(Math.abs(x)<.21&&y>-.18&&y<.26&&z>-.22&&z<.21){
      const front=z/Math.hypot(x,z||1e-6), turn=Math.atan2(x,z);
      const brow=.097+.018*Math.sin(Math.abs(turn)*4.3)-.054*smooth(Math.abs(turn),.58,1.08);
      // Across the forehead the hair reaches a little lower than the hairline: that part is cut into a fringe.
      const edge=T.MathUtils.lerp(-.137,brow-FRINGE*smooth(front,.2,.62),smooth(front,-.56,.75));
      const back=z<0?(loose?.155:.171):.16;
      const skull=(Math.hypot(x/.172,(y-.024)/.174,(z+.003)/(back+.015))-1)*.16;
      hair=Math.max(skull,edge-y);
      // Only across the forehead: at the temples and the nape a lock lies over the edge.
      rim=y-edge+.1*(1-smooth(front,.2,.62));
      round=turn;
    }
    for(const {rings,low,high,phase} of locks){
      if(x<low[0]||x>high[0]||y<low[1]||y>high[1]||z<low[2]||z>high[2])continue;
      let lock=Infinity,at=0;
      for(let i=0;i<rings.length-1;i++){
        const a=rings[i],b=rings[i+1];
        const ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2];
        const t=Math.min(Math.max(((x-a[0])*ax+(y-a[1])*ay+(z-a[2])*az)/(ax*ax+ay*ay+az*az),0),1);
        const w=a[3]+(b[3]-a[3])*t,d=a[4]+(b[4]-a[4])*t,angle=a[5]+(b[5]-a[5])*t;
        const qx=x-a[0]-ax*t,qy=y-a[1]-ay*t,qz=z-a[2]-az*t;
        const across=qx*Math.cos(angle)-qz*Math.sin(angle),deep=qx*Math.sin(angle)+qz*Math.cos(angle);
        // A lock is a bundle too: grooves run down its length.
        const gap=(Math.hypot(across/w,deep/d,qy/((w+d)/2))-1)*Math.min(w,d)-(w>.045?Math.min(.009,.3*d):0)*Math.abs(Math.sin(across*58+phase));
        if(gap<lock){lock=gap;at=(i+t)/(rings.length-1);}
      }
      if(lock<hair){along=at;rim=1;}
      hair=melt(hair,lock,.022);
    }
    return hair;
  }
  // The box the hair fits in: as tall as its longest lock, so short hair is not meshed more coarsely than long.
  const bottom=Math.min(-.16,...locks.map(lock=>lock.low[1]));
  const centre=[0,(.37+bottom)/2,-.08], half=[.31,(.37-bottom)/2,.29];
  const n=66;
  const mc=new MarchingCubes(n,new T.MeshBasicMaterial(),false,false,90000);
  mc.isolation=0;
  for(let k=0;k<n;k++)for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    mc.field[i+n*(j+n*k)]=-distance(centre[0]+half[0]*(2*i/n-1),centre[1]+half[1]*(2*j/n-1),centre[2]+half[2]*(2*k/n-1));
  }
  mc.update();
  const from=mc.geometry.attributes.position, order=mc.geometry.index!.array;
  const points:number[]=[], indices:number[]=[], used=new Map<number,number>();
  for(let i=0;i<mc.geometry.drawRange.count;i++){
    const v=order[i];
    if(!used.has(v)){
      used.set(v,used.size);
      points.push(centre[0]+half[0]*from.getX(v),centre[1]+half[1]*from.getY(v),centre[2]+half[2]*from.getZ(v));
    }
    indices.push(used.get(v)!);
  }
  // Relax the surface along its edges, so the grid it was cut on does not show.
  const count=used.size, sums=new Float32Array(count*3), degree=new Uint16Array(count);
  for(let pass=0;pass<2;pass++){
    sums.fill(0);degree.fill(0);
    for(let i=0;i<indices.length;i++){
      const a=indices[i],b=indices[i%3===2?i-2:i+1];
      degree[a]++;
      for(let j=0;j<3;j++)sums[3*a+j]+=points[3*b+j];
    }
    for(let i=0;i<count*3;i++)points[i]=T.MathUtils.lerp(points[i],sums[i]/(degree[Math.floor(i/3)]||1),.5);
  }
  // The grain runs across the hair in fine strands. Down its length the texture follows each lock from root to
  // end: the cap takes the first quarter, a lock the rest, so the sheen sits where a lock bends and the shader
  // knows where the ends are.
  const uv:number[]=[], rims:number[]=[];
  for(let i=0;i<count;i++){
    const x=points[3*i],y=points[3*i+1],z=points[3*i+2];
    distance(x,y,z);
    uv.push((x+.55*z)*3.2,along>0?.25+.75*along:.25*Math.min(Math.max((.21-y)/.34,0),1));
    rims.push(rim,round);
  }
  const g=new T.BufferGeometry();
  g.setIndex(indices);
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('rim',new T.Float32BufferAttribute(rims,2));
  g.computeVertexNormals();
  mc.geometry.dispose();
  shapes.set(style,g);
  return g;
}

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
  const material=new T.MeshStandardMaterial({color,map,bumpMap:map,bumpScale:1.6,roughness:.5,side:T.DoubleSide});
  const style=l.style;
  // The figure turns this little group to say how far the long hair swings; the hair itself is one piece, so the
  // swing is done where it is drawn: everything behind the head bends about the nape, more the lower it hangs.
  const tail=new T.Group();
  tail.position.set(...PIVOT);
  head.add(tail);
  const swing={value:0};
  material.onBeforeCompile=shader=>{
    shader.uniforms.swing=swing;
    shader.vertexShader='uniform float swing;\nattribute vec2 rim;\nvarying vec2 vRim;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vRim=rim;
      float bend=swing*smoothstep(0.02,-0.42,transformed.y-${PIVOT[1].toFixed(3)})*smoothstep(0.0,-0.09,transformed.z);
      vec3 hung=transformed-vec3(0.0,${PIVOT[1].toFixed(3)},${PIVOT[2].toFixed(3)});
      transformed=vec3(hung.x,hung.y*cos(bend)-hung.z*sin(bend),hung.y*sin(bend)+hung.z*cos(bend))+vec3(0.0,${PIVOT[1].toFixed(3)},${PIVOT[2].toFixed(3)});`);
    // Hair does not end in a rounded lump: towards the end of a lock each strand stops at its own length.
    // Nor does it begin in a clean line like the edge of a cap: over the forehead it is cut into a jagged fringe,
    // points of different lengths side by side.
    shader.fragmentShader='varying vec2 vRim;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
      float strand=fract(sin(floor(vMapUv.x*110.0)*12.9898)*43758.5453);
      float place=vRim.y*6.3+0.35+0.22*sin(vRim.y*9.0);
      float point=abs(fract(place)-0.5)*2.0;
      float reach=0.55+0.45*fract(sin(floor(place)*91.7)*4375.85);
      if(vRim.x<${(FRINGE+.012).toFixed(3)}*(1.0-reach*(1.0-point))) discard;
      if((vMapUv.y-0.25)/0.75>0.78+0.22*strand) discard;`);
  };
  material.customProgramCacheKey=()=>'hair-swing-fringe';
  const mesh=new T.Mesh(shapeOf(style),material);
  mesh.castShadow=true;
  mesh.onBeforeRender=()=>{swing.value=tail.rotation.x;};
  head.add(mesh);
  if(style===9)for(const s of [-1,1]){
    const ring=new T.Mesh(new T.CylinderGeometry(.036,.036,.032,12),new T.MeshStandardMaterial({color:'#d8b266',metalness:.5,roughness:.35}));
    ring.position.set(s*.156,-.365,.121);
    head.add(ring);
  }
  // The beard is its own small piece on the face.
  // Join all fixed sections in one draw, and the swinging lengths in another.
  function layer(parent:T.Group){
    const xyz:number[]=[],uv:number[]=[],index:number[]=[];
    function patch(width:number,rows:number,repeats:number,sample:Surface){
      const offset=xyz.length/3;
      for(let i=0;i<=rows;i++)for(let j=0;j<=width;j++){
        const t=i/rows,u=j/width,p=sample(u,t);
        if(parent===tail)p.sub(tail.position);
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
  return tail;
}
