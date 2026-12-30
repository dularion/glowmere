import * as T from 'three';
import type { Look } from '../shared/protocol.ts';
import { faceOf } from './portrait.ts';
import { LEGS } from './seats.ts';

const { smoothstep: smooth, lerp } = T.MathUtils;
function interpolate(t:number,a:number,b:number,c:number,d:number){
  const u=(c-a)/2, v=(d-b)/2;
  return b+t*(u+t*(3*(c-b)-2*u-v+t*(2*(b-c)+u+v)));
}
const tau = Math.PI * 2;
const bell = (x: number, y = 0) => Math.exp(-x*x-y*y);
const loop = (n: number, at: (angle: number, i: number) => number) =>
  Array.from({length:n}, (_,i) => at(tau*i/n,i));

// Metres, measured from the waist joint. The rig uses these same pivots at bind time.
export const dwarfRig = (male: boolean) => ({
  hip: male ? .128 : .115, shoulder: male ? .297 : .23, out: .28,
  leg: .835, head: male ? .643 : .657, skull: male ? 1.075 : .992
});

const bodies = new Map<number,T.BufferGeometry>();

/** One indexed skin. The arm sockets are holes in the rib cage and the two
 * thigh loops share a saddle. No joint caps have to hide inside one another.
 * Only the UV coordinates are in the shared wardrobe's proportions. */
export function dwarfBody(look: Look, head: T.Group) {
  const key = look.body*8+look.face;
  const cached = bodies.get(key);
  if (cached) return cached.clone();
  const male = !!look.body, rig = dwarfRig(male);
  const position:number[]=[], indices:number[]=[], uv:number[]=[], joints:number[]=[], weights:number[]=[], breath:number[]=[];
  function vertex(x:number,y:number,z:number, u:number,v:number, bones:number[], shares:number[], air=0) {
    const id=position.length/3;
    position.push(x,y,z);
    uv.push(.5+u/.76,(v+1.2)/2.7);
    for(let i=0;i<4;i++){joints.push(bones[i]??0);weights.push(shares[i]??0);}
    breath.push(.018*x*air,0,.037*(z+.05)*air);
    return id;
  }
  // Loops run clockwise viewed from below. Zipper unequal loops at the neck.
  function join(low:number[], high:number[], reverse=false, omit?:(j:number)=>boolean) {
    let i=0,j=0;
    while(i<low.length || j<high.length){
      const a=low[i%low.length], b=high[j%high.length], skip=omit?.(j%high.length);
      const advance=(i+1)*high.length<=(j+1)*low.length;
      const c=advance?low[++i%low.length]:high[++j%high.length];
      if(skip || a===c || b===c)continue;
      if(reverse)indices.push(a,b,c);else indices.push(a,c,b);
    }
  }

  // Height, male breadth and depth, female breadth and depth, spine offset.
  const trunk=[
    [-.105,.253,.158,.231,.159,-.013],[-.066,.246,.165,.223,.165,-.017],
    [-.021,.239,.167,.208,.15,-.009],[.025,.244,.173,.187,.134,.004],
    [.067,.252,.183,.171,.124,.014],[.115,.258,.19,.164,.123,.016],
    [.165,.252,.187,.17,.13,.012],[.202,.258,.179,.185,.135,.007],
    [.233,.267,.175,.194,.139,.001],[.261,.278,.183,.203,.146,-.002],
    [.292,.286,.185,.21,.148,-.007],[.326,.29,.184,.21,.145,-.011],
    [.36,.285,.178,.204,.137,-.014],[.393,.276,.165,.195,.125,-.015],
    [.422,.251,.14,.181,.113,-.014],[.443,.189,.119,.133,.097,-.012],
    [.46,.122,.098,.087,.078,-.007],[.478,.094,.084,.071,.068,.001]
  ];
  const rings:number[][]=[];
  const base=8, top=14;
  const chestHeight=(y:number)=>y-.026*smooth(y,.16,.39);
  const panel=new Map<number,number>();
  for(const [k,[y,mw,md,fw,fd,spine]] of trunk.entries()){
    const width=male?mw:fw, depth=male?md:fd;
    const ring=loop(48,(a,i)=>{
      const side=Math.abs(i-24), socket=Math.abs(side-12);
      if(k>base && k<top && socket<4)return -1;
      const sn=Math.sin(a), cs=Math.cos(a), x=width*sn, ax=Math.abs(x);
      const pec=bell((ax-(male?.117:.086))/(male?.094:.083),(y-.306)/(male?.075:.068));
      const collar=bell((y-.406-ax*.105)/.018,(ax-.12)/.085);
      const front=(male?.031:.076)*pec+.012*collar-.012*bell(x/.023,(y-.322)/.087)
        +.014*bell(x/.135,(y-.109)/.079);
      const rear=.029*bell((ax-.112)/.073,(y-.34)/.079)+.023*bell((ax-.106)/.087,(y+.084)/.058)
        -.013*bell(x/.019,(y-.19)/.23);
      const z=spine+depth*cs+(cs>0?front:-rear)*smooth(Math.abs(cs),0,.68);
      const thigh=smooth(-y,.008,.236)*smooth(ax,0,.075);
      const arm=.33*smooth(ax,width*.6,width)*smooth(y,.21,.35)*(1-smooth(y,.41,.47));
      const legSide=x<0?0:1;
      const tex=male?.143+.03*smooth(y,.12,.27):.158+.021*smooth(-y,-.1,.045);
      const id=vertex(x,y,z,sn*Math.min(width,tex),chestHeight(y),
        [0,3+legSide,1+legSide],[1-thigh-arm,thigh,arm],smooth(y,.08,.23)*(1-smooth(y,.33,.434)));
      if(y>.12&&y<.478)panel.set(id,smooth(y,.12,.225)*(1-smooth(y,.445,.478)));
      return id;
    });
    if(k)join(rings[k-1],ring,false,i=>k>base&&k<=top&&Math.abs(Math.abs(i+.5-24)-12)<4);
    rings.push(ring);
  }
  // Eight edges across the saddle continue the two half-rings of the pelvis.
  const saddle=Array.from({length:7},(_,i)=>{
    const t=(i+1)/8;
    return vertex(0,-.105-.044*Math.sin(t*Math.PI),-.025+(male?.139:.154)*(2*t-1),0,-.141,[0,3,4],[.6,.2,.2]);
  });
  for(const s of [-1,1]){
    const side=Number(s>0), leg=3+side, shin=5+side, foot=9+side;
    let above=[...Array.from({length:25},(_,i)=>rings[0][(48+s*i)%48]),...saddle];
    // Down from the pelvis, around the kneecap and the calf to the soles.
    // The last rings roll out over the instep and flare at the ball of the foot.
    const knee=.04+rig.leg*LEGS.thigh, ankle=knee+rig.leg*LEGS.shin, floor=.04+LEGS.hip*rig.leg;
    for(const [drop,w,d,z,cloth] of [
      [.148,.114,.151,-.009,.169],[.186,.113,.146,.001,.215],[.219,.11,.14,.008,.257],
      [.255,.104,.128,.014,.305],
      [.302,.093,.106,.017,.372],[.344,.083,.086,.022,.453],[knee-.012,.079,.084,.024,.522],
      [knee+.015,.078,.084,.021,.572],[.444,.078,.084,.006,.617],[.493,.087,.097,-.012,.68],
      [.538,.087,.098,-.021,.751],[.589,.072,.082,-.022,.818],[.65,.054,.062,-.017,.904],
      [ankle-.021,.051,.056,-.009,.99],[ankle,.057,.085,.014,1.046],
      [floor-.055,.074,.127,.053,1.089],[floor-.033,.081,.151,.072,1.121],
      [floor-.009,.079,.154,.073,1.14],[floor,.073,.15,.073,1.15]
    ]){
      const calf=smooth(drop,knee-.068,knee+.068), shoe=smooth(drop,ankle-.058,ankle+.023);
      const upper=smooth(drop,.008,.236);
      const row=loop(32,(a,i)=>{
        // Vertices 0–24 follow the outer pelvis, 24–32 the inside seam.
        // Keep vertex 12 on the outside of the leg right down to the sole.
        a-=Math.PI/4;
        const sn=Math.sin(a), cs=Math.cos(a), boot=smooth(drop,ankle-.014,floor-.05);
        const width=w*(male?1.115:1)*(1+.12*boot*cs);
        const quad=.011*bell((drop-.256)/.071,(sn-.49)/.38);
        const x=rig.hip+sn*width+.013*boot*(1+cs)+quad;
        const toe=boot*(.011*sn+.005*sn*sn);
        const arch=.009*bell((cs+.22)/.42)*boot*smooth(-sn,.12,.88);
        const inner=i>24?(i-24)/8:0;
        return vertex(s*x,-drop+arch-.022*Math.sin(inner*Math.PI)*(1-upper),
          z+cs*d*(male?1:.94)-toe,
          s*(.098+.089*sn),-cloth,[0,leg,shin,foot],[1-upper,upper*(1-calf),calf-shoe,shoe]);
      });
      join(row,above,s<0); above=row;
    }
    join([vertex(s*(rig.hip+.013),-floor,.073,s*.1,-1.15,[foot],[1])],above,s<0);

    // Walk the edge of the opening from the front up to the shoulder ridge,
    // down behind the shoulder blade and back under the arm.
    const edge=(row:number,col:number)=>rings[row][(48+s*col)%48];
    above=[];
    for(let k=base;k<top;k++)above.push(edge(k,8));
    for(let i=8;i<16;i++)above.push(edge(top,i));
    for(let k=top;k>base;k--)above.push(edge(k,16));
    for(let i=16;i>8;i--)above.push(edge(base,i));
    const socket=above;
    // A tilted cap rolls into the biceps. Arm and elbow bind straight so
    // both sleeves can use the same local coordinates all the way to the hand.
    const sa=Math.sin(rig.out), ca=Math.cos(rig.out), arm=1+side, elbow=7+side;
    for(const [k,[down,r,depth,offset]] of [
      [.007,.098,.108,-.002],[.042,.109,.115,.001],[.089,.101,.106,.003],
      [.13,.084,.089,.006],[.174,.082,.087,.012],[.213,.079,.082,.01],
      [.255,.064,.068,0],[.287,.062,.066,-.012],[.313,.068,.071,-.009],
      [.351,.081,.084,.002],[.393,.08,.08,.006],[.445,.065,.067,.012],
      [.511,.047,.052,.018],[.56,.04,.046,.023],[.593,.033,.039,.025]
    ].entries()){
      const row=loop(28,(_,i)=>{
        const angle=(i-3)*tau/28, sn=Math.sin(angle), cs=Math.cos(angle);
        const thick=male?1.13:.85, lateral=r*sn*thick;
        const x=rig.shoulder+ca*lateral+sa*down, y=.36+sa*lateral-ca*down;
        const z=offset-.012+depth*thick*cs;
        const outer=smooth(sn,-1,1), cap=1-smooth(k,0,3);
        const spread=cap*(.28+.44*(1-outer));
        const posed=(p:number,c:number)=>lerp(p,position[3*socket[i]+c],spread);
        const fore=smooth(down,.239,.34), held=1-cap*(.46-.31*outer);
        const tx=(male?.25:.221)+.054*sn+.061*smooth(down,.171,.34);
        const id=vertex(posed(s*x,0),posed(y+.077*outer*cap,1),posed(z,2),
          s*tx,.34-down*.904,[arm,elbow,0],[held-fore,fore,1-held]);
        if(down<.174)panel.set(id,1-smooth(down,.055,.174));
        return id;
      });
      join(row,above,s<0);above=row;
    }
    join([vertex(s*(rig.shoulder+sa*.593),.36-ca*.593,.013,s*.31,-.19,[elbow],[1])],above,s<0);
  }

  // Relax transitions around the openings. Keep the sole flat and the
  // ends of the sleeves seated over the hands.
  const neighbors=Array.from({length:position.length/3},()=>new Set<number>());
  indices.forEach((v,i)=>neighbors[v].add(indices[i%3===2?i-2:i+1]));
  // Carry the arm's influence through the same relaxation. Otherwise the
  // sleeve changes direction abruptly at the old socket when the arm swings.
  const armSlot=(i:number)=>4*i+(joints[4*i]===0?2:0);
  for(let pass=0;pass<6;pass++){
    const before=position.slice();
    const previous=weights.slice();
    neighbors.forEach((row,v)=>{
      const y=before[3*v+1], x=Math.abs(before[3*v]);
      const seam=bell((y+.119)/.076)+bell((y-.324)/.13)*smooth(x,.11,.21);
      const blend=Math.min(.74,.67*seam);
      if(blend<.002)return;
      if(panel.has(v)&&y>.18){
        let sum=0;
        for(const i of row)sum+=previous[armSlot(i)];
        const arm=armSlot(v), chest=arm===4*v?arm+2:arm-2;
        weights[arm]=lerp(previous[arm],sum/row.size,blend);
        weights[chest]=previous[chest]+previous[arm]-weights[arm];
      }
      for(let d=0;d<3;d++){
        let sum=0;
        for(const i of row)sum+=before[3*i+d];
        position[3*v+d]=lerp(before[3*v+d],sum/row.size,blend);
      }
    });
  }
  // The shoulder cap and the chest share one cloth panel. Project it onto
  // the relaxed surface: a single ring runs from the armpit to the ridge,
  // so giving the ring a constant height folds the fabric back on itself.
  // Turn into the sleeve's own coordinates before the first arm band.
  const slope=Math.sin(rig.out);
  for(const [i,blend] of panel){
    const x=position[3*i], y=position[3*i+1];
    // Ease horizontal bands into the angle of the upper arm.
    const across=Math.abs(x)-rig.shoulder;
    const tilt=.5*slope*(across+Math.hypot(across,.048));
    uv[2*i]=lerp(uv[2*i],.5+x*(male?.64:.84)/.76,blend);
    uv[2*i+1]=lerp(uv[2*i+1],(chestHeight(y)-tilt+1.2)/2.7,blend);
  }
  head.updateMatrix();
  const start=position.length/3, at=new T.Vector3(), face=faceOf(look);
  const {jaw=1,chin=1,nose=1,cheeks=0,hollow=0,lines=0,mouth=1,full=1}=face;
  // Head sections in millimetres. Front and side heights diverge below the
  // ear so the jaw can project well forward of a short, thick throat.
  const profile=[
    [-148, male?88:70, 50,-111,-146],[-169,male?91:72,87,-114,-124],
    [-165,male?103:82,120,-118,-113],[-144,male?113:95,130,-125,-103],
    [-116,male?118:107,130,-131,-90],[-88,male?125:114,131,-136,-78],
    [-58,127,132,-139,-54],[-32,131,131,-140,-32],[-12,130,130,-140,-12],
    [12,133,134,-139,12],[44,132,132,-137,44],[83,122,124,-128,83],
    [118,102,105,-112,118],[142,76,77,-82,142],[158,43,44,-49,158],[165,0,0,0,165]
  ];
  let last=rings.at(-1)!;
  const segments=128;
  for(let k=0;k<profile.length-1;k++){
    const steps=k>=2&&k<=9?9:4;
    for(let h=0;h<steps;h++){
      const t=h/steps, [fy,w,tip,back,sy]=profile[k].map((p,i)=>interpolate(t,
        profile[Math.max(0,k-1)][i],p,profile[k+1][i],profile[Math.min(profile.length-1,k+2)][i]));
      const row=loop(segments,a=>{
        const f=Math.cos(a), sn=Math.sin(a), front=Math.max(0,f);
        const raw=w*sn, ax=Math.abs(raw);
        const y=lerp(sy,fy,front**(male?1.68:1.75));
        const cheek=bell((ax-83)/37,(y+54)/27), angle=bell((y+118)/37);
        const x=raw*(1+angle*(jaw-1)*.52+(.28*(nose-1))*bell(raw/43,(y+54)/24))+Math.sign(raw)*cheek*(.6*cheeks-7*hollow)*front;
        let z=lerp(back,tip,(f+1)*.5);
        if(f>0){
          // Broad planes under the eyes, sunken temples and a projecting
          // supraorbital ridge. The nose has a saddle, a bulb and two wings.
          const bridge=male?20:13, wing=male?27:18;
          const eye=bell((ax-55)/32,(y+15)/19);
          const ridge=bell((ax-51)/48,(y-12-.17*(ax-44))/12);
          const lipX=ax/mouth, seam=-97+4*(lipX/37)**2;
          const relief=(male?13:7)*ridge-8*eye+(male?12:8)*cheek
            -(1+6*hollow)*bell((ax-93)/23,(y+86)/23)
            +bridge*bell(raw/bridge,(y+25)/34)
            +(male?31:20)*nose*bell(raw/(wing*1.12),(y+52)/20)
            +(male?24:15)*bell((ax-wing)/14,(y+56)/13)
            -5*bell((ax-wing*.77)/6,(y+65)/4)
            +full*(male?7:12)*(bell(lipX/29,(y-seam-6)/5.5)+bell(lipX/28,(y-seam+7)/7))
            -4*bell(lipX/31,(y-seam)/2.2)+6*chin*bell(raw/41,(y+144)/18)
            -lines*3*bell((ax-43)/4,(y+85)/17);
          z+=relief*front;
        }
        // Move the socket, lips and their painted details together.
        const socket=front*bell((ax-55)/38,(y+15)/26);
        const lip=front*bell(raw/58,(y+97)/17);
        const dx=Math.sign(raw)*socket*(face.apart??0)+lip*raw*(mouth-1);
        const dy=socket*((face.high??0)+(ax-55)*(face.slant??0));
        at.set((x+dx)*.001,(y+dy)*.001,z*.001).applyMatrix4(head.matrix);
        const turn=smooth(k+t,0,2.4);
        const id=vertex(at.x,at.y,at.z,0,0,[0,11],[1-turn,turn]);
        // Keep the back of a bald head in the unpainted skin margin.
        uv[2*id]=k===0?.5+raw/760:front>0?.5+raw/360:sn<0?.001:.999;
        uv[2*id+1]=k===0?1.708/2.7:front>0?(2+.5+y/360)/3:.668;
        return id;
      });
      join(last,row);last=row;
    }
  }
  at.set(0,.165,0).applyMatrix4(head.matrix);
  const crown=vertex(at.x,at.y,at.z,0,0,[11],[1]);
  uv[crown*2+1]=.988;
  join(last,[crown]);
  const g=new T.BufferGeometry();
  g.setIndex(indices);
  g.setAttribute('position',new T.Float32BufferAttribute(position,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  g.morphTargetsRelative=true;
  g.morphAttributes.position=[new T.Float32BufferAttribute(breath,3)];
  g.userData.head={first:start,count:position.length/3-start,place:head.matrix.toArray()};
  g.computeVertexNormals();
  bodies.set(key,g);
  return g.clone();
}

/** Round shell with a raised helix and recessed, warm inner ear. */
export function dwarfEar(side:number){
  const pos:number[]=[], colors:number[]=[], idx:number[]=[];
  const sections=[[0,-9,.45],[.32,-8,.5],[.55,0,.68],[.73,2,.81],[.8,9,.92],[.93,10,1],[1,1,.95],[.81,-12,.82],[0,-19,.72]];
  const n=24;
  sections.forEach(([r,depth,tint],k)=>{
    for(let i=0;i<n;i++){
      const a=i*tau/n, u=Math.cos(a)*r, v=Math.sin(a)*r;
      pos.push(side*(.136+.023*u+.009*v+.00061*depth),-.032+.047*v,-.005-.018*u+.0008*depth);
      colors.push(tint,tint**1.8,tint**1.64);
      const b=k*n+i,c=k*n+(i+1)%n;
      if(k)idx.push(...(side>0?[b-n,b,c,c,c-n,b-n]:[b-n,c,b,c,b-n,c-n]));
    }
  });
  const g=new T.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  return g;
}
