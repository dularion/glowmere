import * as T from 'three';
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

type Row=[number,number,number,number,number,number?];
type Surface=(u:number,t:number)=>T.Vector3;

export function hairstyle(head:T.Group,l:Look){
  const map=new T.DataTexture(grain,1024,256);
  map.wrapS=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.colorSpace=T.SRGBColorSpace;
  map.needsUpdate=true;
  const color=new T.Color(choices.hair[l.hair]).multiplyScalar(1.94).lerp(new T.Color('#acb9e8'),.026);
  const material=new T.MeshStandardMaterial({color,map,roughness:.53,side:T.DoubleSide});
  // Mane and war braids hang loose like the riverfall; the topknot is swept up like the high knot.
  const style=l.style, loose=style===0||style===3||style===6||style===7;
  const tail=new T.Group();
  tail.position.set(0,.077,-.126);
  head.add(tail);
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
  const cap=layer(head),ends=layer(tail);
  // One uninterrupted scalp down to the nape, tucked inside the hairline.
  // Swept styles converge at the tie. Loose styles part along the crown.
  const crown=new T.Vector3(0,loose?1:.8,loose?-.11:-.6).normalize();
  cap.patch(128,36,2,(u,t)=>{
    const a=(u-.5)*tau,front=Math.cos(a),side=Math.sin(a);
    const brow=.097+.018*Math.sin(Math.abs(a)*4.3)-.054*smooth(Math.abs(a),.58,1.08);
    const edge=T.MathUtils.lerp(-.137,brow,smooth(front,-.56,.75));
    const y=(edge-.024)/.177, r=Math.sqrt(1-y*y);
    const dir=crown.clone().lerp(new T.Vector3(side*r,y,front*r),t).normalize();
    const volume=1+.016*Math.cos(18*a+1.6*t)*Math.sin(t*Math.PI)-.114*smooth(t,.88,1);
    const part=loose?.012*Math.exp(-((dir.x/.131)**2))*smooth(dir.y,.46,.99):0;
    return new T.Vector3(dir.x*.157*volume,.024+dir.y*.177*volume-part,
      -.003+dir.z*(dir.z<0?(loose?.155:.171):.16)*volume);
  });
  if(loose){
    const long=style===0||style===6;
    // A mane is fuller across the back.
    const full=style===6?1.18:1;
    ends.fall([[0,.178,-.042,.059,.03],[0,.106,-.098,.141,.064],
      [0,-.016,-.109,.162*full,.065],[0,-.124,-.124,.172*full,.074*full],
      [0,long?-.35:-.201,long?-.21:-.16,.19*full,.052*full],
      [0,long?-.643:-.25,long?-.231:-.17,.202*full,.04],
      [0,long?-.96:-.306,long?-.181:-.161,.126,.002]],long?.168:.054,2);
  }
  for(const s of [-1,1]){
    if(loose||style===2){
      const end=style===0?-.371:style===3||style===7?-.236:style===6?-.2:s<0?-.127:-.176;
      const curl=style===0?.178:style===3||style===7?.118:style===6?.05:.071;
      cap.fall([[s*.008,.183,.026,.057,.015,s*1.39],
        [s*.071,.175,.064,.08,.032,s*1.06],
        [s*.135,.103,.057,.086,.029,s*1.22],
        [s*.152,.02,.046,.078,.026,s*1.34],
        [s*.151,end*.36,.05,.067,.028,s*1.35],
        [s*.148,end*.75,curl*.69,.059,.022,s*1.22],
        [s*.103,end,curl,.028,.001,s*.82]],.061);
      cap.fall([[s*.128,.094,.072,.013,.007,s*1.2],
        [s*.13,.012,.099,.022,.008,s*1.25],
        [s*.126,end*.49,.098,.016,.006,s*1.2],
        [s*.085,end*.89,curl+.014,.002,.001,s]],.008,.25);
    }else{
      cap.fall([[s*.111,.101,.063,.017,.007,s],
        [s*.136,.049,.051,.039,.014,s*1.2],[s*.14,-.014,.042,.026,.009,s*1.31],
        [s*.121,-.081,.054,.003,.001,s*1.2]],.012,.29);
    }
    if(style===7){
      // Two bound braids hang down in front of the shoulders.
      cap.fall([[s*.118,.06,.04,.026,.02],[s*.146,-.04,.07,.03,.026],
        [s*.15,-.17,.1,.028,.026],[s*.148,-.3,.115,.026,.024],
        [s*.146,-.42,.118,.022,.02],[s*.146,-.5,.115,.01,.002]],.03,.5);
    }
    if(style===9){
      // Under the knot, a thick plait hangs in front of each shoulder: it swells and narrows turn by turn, is
      // bound with a ring near its end and opens into a tuft below it.
      cap.fall([[s*.112,.05,.04,.024,.02],[s*.142,-.02,.07,.042,.036],[s*.15,-.07,.088,.032,.028],
        [s*.154,-.12,.098,.045,.038],[s*.156,-.17,.106,.032,.028],[s*.156,-.22,.112,.045,.038],
        [s*.156,-.27,.116,.032,.028],[s*.156,-.32,.119,.043,.037],[s*.156,-.365,.121,.026,.023],
        [s*.156,-.415,.122,.048,.04],[s*.156,-.475,.122,.038,.032],[s*.156,-.545,.12,.008,.002]],.045,.8);
      const ring=new T.Mesh(new T.CylinderGeometry(.034,.034,.032,12),new T.MeshStandardMaterial({color:'#d8b266',metalness:.5,roughness:.35}));
      ring.position.set(s*.156,-.365,.121);
      head.add(ring);
    }
    if(style===10){
      // A wing of hair sweeps up and back from each temple.
      cap.fall([[s*.1,.12,.075,.05,.03,s*.7],[s*.155,.165,.02,.062,.036,s*1],
        [s*.185,.175,-.055,.056,.03,s*1.2],[s*.2,.155,-.135,.012,.002,s*1.3]],.04,.8);
    }
    if(style===4){
      ends.fall([[s*.087,.054,-.111,.036,.019],[s*.139,.053,-.165,.056,.055],
        [s*.194,-.062,-.197,.072,.062],[s*.205,-.29,-.231,.059,.047],
        [s*.232,-.57,-.211,.035,.002]],.095);
    }
  }
  if(style===1||style===8||style===9){
    cap.fall([[0,.277,-.089,.001,.001],[0,.259,-.096,.07,.061],
      [0,.205,-.103,.091,.084],[0,.147,-.103,.073,.065],[0,.112,-.096,.022,.021]],0);
  }else if(style===5){
    ends.fall([[0,.119,-.108,.04,.027],[0,.153,-.18,.082,.062],
      [0,.054,-.23,.094,.063],[0,-.207,-.265,.088,.046],
      [0,-.431,-.294,.076,.034],[0,-.656,-.264,.045,.002]],.099);
  }
  if(style===10){
    // Short hair brushed up and back in tufts that end in points, the middle ones highest, and cropped at the nape.
    for(const [x,high] of [[-.085,0],[-.045,.02],[0,.035],[.045,.02],[.085,0]]){
      cap.fall([[x,.165,.09,.034,.022],[x*1.2,.235+high,.03,.046,.03],
        [x*1.4,.262+high,-.05,.038,.026],[x*1.55,.235+high,-.15,.004,.002]],.02,.5);
    }
    cap.fall([[0,.1,-.14,.125,.04],[0,.0,-.162,.12,.04],[0,-.085,-.152,.07,.002]],.05,2);
  }
  if(style===8){
    // Under the knot the rest hangs down the back to the shoulders.
    ends.fall([[0,.02,-.135,.11,.045],[0,-.09,-.15,.135,.05],
      [0,-.23,-.165,.13,.04],[0,-.36,-.16,.08,.002]],.08,2);
  }
  // A man's beard is one sheet of hair that follows the jaw from ear to ear and hangs from it: short at the
  // ears, longest under the chin, a little way off the skin, drawn in to a point where it is long.
  if(l.body===1&&l.beard){
    const b=l.beard, reach=[0,.035,.07,.21,.035][b], point=[0,.25,.3,.8,.25][b];
    cap.patch(56,10,1.5,(u,t)=>{
      const turn=(u-.5)*3, front=Math.cos(turn), away=Math.abs(turn);
      const top=-.112+.1*smooth(away,.45,1.5);
      const hang=(.022+reach*Math.max(front,0)**1.6)*t;
      const narrow=1-point*t*t*smooth(front,.2,1);
      const puff=.012*Math.sin(Math.PI*Math.min(t*1.3,1))+.004;
      return new T.Vector3((.116+puff)*Math.sin(turn)*narrow,top-hang,
        .018+(.11+puff)*front*narrow-.035*t*t*(1-smooth(front,.6,1)));
    });
    // The braided one hangs on from the chin as one bound plait.
    if(b===4)cap.fall([[0,-.145,.126,.022,.018],[0,-.2,.122,.02,.018],
      [0,-.27,.118,.018,.016],[0,-.33,.114,.008,.002]],.012,.5);
    if(b>=2)for(const s of [-1,1])cap.fall([[s*.004,-.064,.139,.012,.007,s*1.5],[s*.032,-.07,.132,.014,.007,s*1.3],
      [s*.062,-.092,.116,.005,.002,s*1.1]],.004,.2);
  }
  cap.finish();
  ends.finish();
  return tail;
}
