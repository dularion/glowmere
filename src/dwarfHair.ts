import * as T from 'three';
import {choices} from '../shared/protocol.ts';

const {lerp,smoothstep:smooth}=T.MathUtils;
const tau=Math.PI*2;
const bell=(n:number)=>Math.exp(-n*n);
type Sample=[x:number,y:number,z:number,u:number,v:number,free:number];
type Section=(u:number,t:number)=>Sample;

/** Millimetres in the head joint. Each patch can grow out of the boundary
 * of another. Metalwork reads the very same section and motion weight. */
class Surface {
  points:number[]=[];
  tex:number[]=[];
  sway:number[]=[];
  tris:number[]=[];
  patch(w:number,h:number,at:Section,root?:number[]){
    let last=root;
    for(let j=root?1:0;j<=h;j++){
      const row:number[]=[];
      for(let i=0;i<=w;i++){
        const [x,y,z,u,v,free]=at(i/w,j/h);
        row.push(this.points.length/3);
        this.points.push(x*.001,y*.001,z*.001);
        this.tex.push(u,v);
        this.sway.push(free,0);
        if(last&&i)this.tris.push(last[i-1],row[i-1],last[i],last[i],row[i-1],row[i]);
      }
      last=row;
    }
    return last!;
  }
  geometry(){
    const g=new T.BufferGeometry();
    g.setIndex(this.tris);
    g.setAttribute('position',new T.Float32BufferAttribute(this.points,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(this.tex,2));
    g.setAttribute('sway',new T.Float32BufferAttribute(this.sway,2));
    g.computeVertexNormals();
    return g;
  }
}
const haircuts=new Map<number,{hair:T.BufferGeometry;metal?:T.BufferGeometry}>();
export function dwarfHair(style:number,helm=false,cloak=false){
  const key=style+(helm?100:0)+(cloak&&choices.style[style]==='Mane'?1000:0);
  const known=haircuts.get(key);
  if(known)return known;
  const cut=choices.style[style], mane=cut==='Mane', crop=cut==='Crop'||cut==='Bald', high=cut==='High brow';
  const coils=cut==='Twin coils', war=cut==='War braids', side=cut==='Side braid', knot=cut==='Knot and braids';
  const locks=new Surface(), trim=new Surface();
  // Flow away from a centre part into the two temples. Behind the ears
  // the same rows continue down to the nape, then into the bound hair.
  const sides=160;
  const crown:Section=(u,t)=>{
    const a=tau*(u-.5), d=Math.abs(a), cs=Math.cos(a), sn=Math.sin(a);
    const part=bell(d/.092);
    const temple=bell((d-1.08)/.135);
    const brow=(high?142:88)-part*(high?1:9)+5*Math.sin(5*a+.6)-38*smooth(d,.53,1.08);
    const edge=lerp(brow,-103,smooth(d,high?.52:.94,2.38))+45*bell((d-1.6)/.28)-temple*(crop?12:65);
    const y=lerp(171,edge,t*t);
    const upper=Math.max(0,y);
    const width=Math.sqrt(Math.max(0,1-(upper/171)**2.51));
    const wave=2.3*Math.cos(21*a+3*t)+1.4*Math.cos(43*a-5*t);
    const flow=helm?2:(crop?13:14)+wave+(mane?8:0);
    const r=(137+flow+5*smooth(d,1,1.8))*width;
    const fall=mane?smooth(d,.86,1.06)*smooth(t,.7,1)*(helm?1-smooth(y,-50,20):1):0;
    const fold=part*t+bell(sn*8)*(1-t);
    return [sn*(r+fall*14),y+(crop?1:11)*(1-t)-fold*6+31*bell((d-.61)/.48)*t*(1-t),cs*(r+4+fall*13)-3,
      u*3.4+.19*sn*Math.sin(t*2.7)+.015*Math.sin(13*a+5*t),.12+.46*t,0];
  };
  const lower=locks.patch(sides,30,crown);
  if(mane){
    locks.patch(sides,28,(u,t)=>{
      const [x,y,z,v]=crown(u,1), a=tau*(u-.5), d=Math.abs(a);
      const fall=smooth(d,.87,1.13), back=smooth(d,1.45,2.4);
      const hem=-266-182*back+18*Math.cos(22*a)+8*Math.sin(11*a);
      const f=fall*(.04+1.14*t*t), fold=smooth(t,.89,1);
      const width=1+f*.26-.12*fold;
      return [x*width,lerp(y,hem,fall*t)+fold*36,z*width-(cloak?188:118)*back*smooth(t,0,.52)+99*(1-back)*fall*t-24*fold*Math.cos(a),
        v+.024*Math.sin(4*t+12*a),.58+.35*t,.58*fall*t*t];
    },lower);
  }else{
    // Turn the cut edge into the scalp where there is no loose hair.
    locks.patch(sides,3,(u,t)=>{
      const [x,y,z,v]=crown(u,1);
      return [x*(1-.18*t),y+6*t,z*(1-.18*t),v,.58+.13*t,0];
    },lower);
  }
  if(!mane&&!crop&&!high&&!(helm&&coils)){
    for(const sign of side?[1]:[-1,1]){
      const from=sign>0?126:6, count=28;
      const root=lower.slice(from,from+count+1);
      // The plait goes around the jaw, over the shoulder and then down
      // the chest. Keep the cross sections normal to the bend at the ear.
      const shoulder=war?new T.CatmullRomCurve3([
        [121,-54,-99],[141,-109,-44],[158,-156,36],[166,-182,105],
        [165,-221,150],[164,-296,164],[157,-385,176]
      ].map(p=>new T.Vector3(...p))):undefined;
      const tail=(u:number,t:number,band=0):Sample=>{
        const a=tau*u, sn=Math.sin(a), cs=Math.cos(a);
        const braided=war||knot||side, length=coils?102:side?430:knot?384:252;
        const turn=12*Math.PI*t-3*Math.abs(sn)+Math.tanh(sn*8)*.72;
        const x=coils?112:side?140+34*t:148+19*Math.sin(Math.PI*t);
        const z=coils?-90:side?-137-134*smooth(t,.18,.7):-100-101*t;
        const y=coils?155-length*t:-4-length*t;
        const end=(1-.98*smooth(t,.84,1)), tension=bell((t-.18)/.06)+.62*bell((t-.8)/.052);
        const size=coils?56*Math.sin(Math.PI*t)**.54:(braided?37:48)*(1-.51*t-.29*tension)*end;
        const ridge=coils?.12*Math.cos(4*a+16*t):braided?.145*Math.sin(turn):.052*Math.cos(8*a+3*t);
        const r=size*(1+(band||ridge));
        const [rx,ry,rz]=crown((from+count*u)/sides,1);
        const gather=coils?1:smooth(t,0,.165);
        if(shoulder){
          const p=shoulder.getPoint(t), axis=shoulder.getTangent(t);
          return [lerp(rx,sign*p.x+r*sn,gather),lerp(ry,p.y+axis.z*r*cs,gather),
            lerp(rz,p.z-axis.y*r*cs,gather),.76*u+.017*Math.sin(turn),.21+.68*t,.22*t*t];
        }
        return [lerp(rx,sign*x+r*sn,gather),lerp(ry,y,gather),lerp(rz,z+r*cs,gather),
          .76*u+(braided?.017*Math.sin(turn):.05*t),.21+.68*t,coils?0:.65*t*t];
      };
      if(coils)locks.patch(count,27,tail);
      else locks.patch(count,50,tail,root);
      if(!coils)for(const center of [.2,.8]){
        trim.patch(24,6,(u,t)=>tail(u,center+.051*(t-.5),.19+.075*Math.cos(tau*t)));
      }
    }
  }
  if(knot&&!helm){
    locks.patch(32,24,(u,t)=>{
      const a=tau*u,r=(69+6*Math.cos(6*a+15*t))*Math.sin(Math.PI*t)**.6;
      return [r*Math.sin(a),205-119*t,-90+r*Math.cos(a),u+.38*t,.2+.65*t,0];
    });
  }
  const metal=trim.points.length?trim.geometry():undefined;
  if(metal){
    const colors:number[]=[];
    for(let i=0;i<trim.points.length/3;i++){
      const rim=i%175<25||i%175>=150;
      colors.push(...new T.Color(rim?'#ffcf72':'#a66a2f').toArray());
    }
    metal.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  }
  const shape={hair:locks.geometry(),metal};
  haircuts.set(key,shape);
  return shape;
}

/** Where hair grows on the cheek comes from the actual jaw. Beyond the jaw
 * each cut has its own fall, thickness, and way of gathering at the bottom. */
export function dwarfBeard(id:number, radius:(a:number,y:number)=>number){
  const cut=choices.beard[id], hair=new Surface();
  const king=cut==='High king', flame=cut==='Flame', anvil=cut==='Anvil', fork=cut==='Forked';
  const thin=cut==='Short'||cut==='Boxed', chin=cut==='Goatee', sides=cut==='Sideburns';
  const shoe=cut==='Horseshoe', curl=cut==='Handlebar';
  const n=cut==='Twin braids'?2:cut==='Three braids'?3:cut==='Oath knot'||cut==='Braided'?1:0;
  const bands:Section[]=[];
  if(sides){
    // Crop the whiskers in the hollow under the ear.
    for(const sign of [-1,1])hair.patch(18,16,(u,t)=>{
      const a=sign*lerp(.88,1.51,u), y=-12-43*(1-u)-78*t;
      const r=radius(a,y)-3+(16+2*Math.cos(21*u))*Math.sin(Math.PI*u)**.6*smooth(t,0,.24)*(1-smooth(t,.72,1));
      return [r*Math.sin(a),y,r*Math.cos(a),.34*u,.15+.7*t,0];
    });
  }else if(!shoe&&!curl){
    const long=cut==='Long', knot=cut==='Oath knot';
    const length=thin?25:chin?75:king?283:flame?359:anvil?204:fork?225:long?265:n?36:153;
    const broad=thin?118:chin?51:king?154:anvil?146:136;
    const columns=96, jawRows=12;
    const center=thin?71:chin?122:king?92:84;
    const radiusZ=thin?76:chin?31:king?84:78;
    // From each temple, follow the cheek to the jaw. The back half of the
    // ring closes inside the throat. At the chin it meets the hanging hair
    // on an oval, so the strands continue down both sides of the beard.
    const jaw:Section=(u,t)=>{
      const angle=tau*(u-.5), cs=Math.cos(angle), sn=Math.sin(angle);
      const a=angle*(chin?.29:.86), d=Math.abs(a);
      const temple=smooth(d,.77,1.47);
      const cheek=cut==='Boxed'?-96:thin?-85:-72;
      const top=lerp(-108,cheek,smooth(d,.165,.67))+temple*53+1.5*Math.cos(14*d);
      const jawY=-158+(chin?6:thin?28:20)*(1-cs);
      const y=lerp(top,jawY,t);
      const side=smooth(Math.abs(angle),1.69,2.13);
      const r=radius(a,y)+lerp(2,thin?10:17,smooth(t,0,.55))+1.4*Math.sin(27*a+t);
      const blend=smooth(t,.24,1);
      const x=lerp(r*Math.sin(a),42*sn,side);
      // The scalp's side neckline tucks behind the throat. Let the beard
      // turn with it, then sweep under the chin from the jaw hinge.
      const rear=lerp(-52,-34,smooth(y,-78,-8));
      const z=lerp(r*Math.cos(a),lerp(rear,chin?85:-6,smooth(t,.72,.96)),side);
      const fold=3*Math.sin(21*angle+1.3*t)+1.2*Math.sin(35*angle);
      return [lerp(x,(broad+fold)*sn,blend),y,lerp(z,center+(radiusZ+fold)*cs,blend),
        u*3+.014*Math.sin(11*angle+3*t),.17+.24*t,0];
    };
    const middle=hair.patch(columns,jawRows,jaw);
    // Let the mass roll forward over the chest. Taper both the width and
    // depth of each section, keeping the tips rounded when seen in profile.
    const hem=hair.patch(columns,26,(u,t)=>{
      const [x,y,z,tex]=jaw(u,1);
      const a=tau*(u-.5), sn=Math.sin(a), cs=Math.cos(a);
      const ripple=3.5*Math.sin(21*a+3*t)+1.7*Math.sin(34*a-4*t);
      const drop=length*t;
      const over=1-(1-Math.min(1,drop/213))**2;
      const taper=anvil?.14*t:flame?.91*t:long?.67*t:king?.32*t:fork?.38*t:n?.24*t:.44*t;
      // A blunt cut stays broad until the last few rows. Close the oval
      // to one height at its tip so there is no vertical fin underneath.
      const round=thin?2:anvil?10:king?5:3.6;
      const roll=n?1:Math.sqrt(1-t**round);
      const split=fork?Math.tanh(sn*7)*58*t:0;
      const notch=fork?117*(1-Math.abs(Math.tanh(sn*7)))*t*t:0;
      const width=(1-taper)*roll;
      const forward=thin?-9*t:chin?9*t:n?33*t:76*over+15*t*t;
      const depth=(1-.31*over)*(1-.29*t)*roll;
      // Gather the back of a short cut under the jaw. Even up the
      // plait roots before dividing the ring so no arc folds over itself.
      const tips=thin||n?0:((anvil?5:21)*Math.abs(sn)+ripple*2)*t*t;
      const height=n?lerp(y,-194,t):lerp(-158,y,roll)-drop+notch+tips*roll;
      return [x*width+split+sn*ripple*width*t,height,
        center+forward+(z-center)*depth+cs*ripple*t*depth,
        tex+.022*Math.sin(8*a+4*t)*t,.41+.5*t,.15*over];
    },middle);
    // Smooth only along the strands at the turn under the jaw. Keep
    // the hairline and the hem used to start the plaits fixed.
    const row=(columns+1)*3;
    for(let pass=0;pass<5;pass++){
      const before=hair.points.slice(0,(jawRows+8)*row);
      for(let j=(jawRows-5)*row;j<(jawRows+7)*row;j++)
        hair.points[j]=.5*before[j]+.25*(before[j-row]+before[j+row]);
    }
    // Divide the lower ring into equal arcs. Roll each arc into a plait
    // before the first binding so its root stays buried under the chin.
    for(let i=0;i<n;i++){
      const lane=i-(n-1)/2, count=columns/n;
      const size=n===2?39:n===3?29:knot?48:35;
      const reach=n===3&&lane?188:knot?176:263;
      const root=hem.slice(i*count,(i+1)*count+1);
      const braid=(u:number,t:number,band=0):Sample=>{
        const a=tau*(u-.5), sn=Math.sin(a), cs=Math.cos(a);
        const weave=(knot?7:13)*Math.PI*t-3.5*Math.abs(sn)+.68*Math.tanh(sn*8);
        const relief=.104*Math.cos(weave)+.025*Math.sin(2*weave);
        const section=knot?1-.45*t+.085*Math.sin(Math.PI*t):1-.31*t+.23*smooth(t,.79,.87);
        const r=size*section*(1-.98*smooth(t,.875,1))*(1+(band||relief));
        const x=lane*(n===2?95:67)*(1+.12*t)+r*sn;
        const z=127+65*smooth(t,0,knot?.76:.59)+r*cs;
        const at=3*root[Math.round(u*count)], blend=smooth(t,0,.19);
        return [lerp(hair.points[at]*1000,x,blend),-194-reach*t,
          lerp(hair.points[at+2]*1000,z,blend),.74*u+.024*Math.sin(weave),.26+.66*t,.2*t];
      };
      hair.patch(count,48,braid,root);
      for(const center of [.23,.774])bands.push((u,t)=>braid(u,center+.066*(t-.5),.13+.046*Math.cos(tau*t)));
    }
  }
  // The upper lip rolls out in two wings. On the high king the wings
  // become long bound side locks framing the center of the beard.
  if(!sides&&cut!=='Short')for(const s of [-1,1]){
    const path=king?[[-4,-78,141,12],[38,-88,150,22],[81,-118,141,28],[112,-171,146,25],
        [116,-246,170,21],[121,-322,188,17],[130,-371,183,24],[139,-407,189,1]]:
      shoe?[[0,-80,140,9],[39,-88,136,14],[54,-114,128,14],[52,-170,130,2]]:
      curl?[[0,-81,143,10],[45,-88,152,16],[88,-94,152,13],[117,-73,142,8],[111,-54,133,1]]:
      thin||chin?[[0,-83,140,8],[38,-85,144,12],[65,-118,128,1]]:
      [[-3,-78,141,12],[32,-85,147,19],[72,-100,134,25],[108,-113,107,17],[143,flame?-91:-136,82,1]];
    const curve=new T.CatmullRomCurve3(path.map(([x,y,z])=>new T.Vector3(x,y,z)),false,'catmullrom');
    const wing=(u:number,t:number,band=0):Sample=>{
      const p=curve.getPoint(t), axis=curve.getTangent(t), k=t*(path.length-1), i=Math.min(Math.floor(k),path.length-2);
      const r=lerp(path[i][3],path[i+1][3],k-i)*(1+(band||.058*Math.cos(8*tau*u+4*t)));
      const a=s*tau*u, h=r*Math.sin(a);
      return [s*(p.x-h*axis.y),p.y+h*axis.x,p.z+r*Math.cos(a),u*.7+.05*Math.sin(t*5),.21+.67*t,king?.24*t:0];
    };
    hair.patch(24,36,wing);
    if(king)for(const center of [.405,.697])bands.push((u,t)=>wing(u,center+.041*(t-.5),.14+.06*Math.cos(tau*t)));
  }
  const split=hair.tris.length;
  for(const band of bands)hair.patch(24,6,band);
  const g=hair.geometry();
  if(bands.length){
    g.addGroup(0,split,0);
    g.addGroup(split,hair.tris.length-split,1);
  }
  return g;
}
