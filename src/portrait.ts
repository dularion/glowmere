import * as T from 'three';
import {choices,type Look} from '../shared/protocol.ts';

// Mirrored outlines in face space, in thousandths of a model unit.
const paint:number[][][]=[
 [],
 [[55,-24,74,-22,83,-50,60,-104,67,-53,47,-46],[34,20,52,27,25,79]],
 [[24,-20,61,-22,102,4,91,-50,81,-39,76,-90,65,-46,53,-62,43,-39,29,-48]],
 [[0,-24,14,-28,51,-42,93,-36,77,-52,32,-45,68,-65,69,-84,13,-39,0,-34],[0,-25,0,9,24,46,8,7,9,-26]],
 [[44,-30,54,-32,45,-59,52,-77,36,-58],[66,-26,87,-20,79,-65,55,-110,67,-64],[34,12,51,17,20,87],[71,27,90,42,49,92]],
 [[31,-40,48,-34,59,-19,62,-34,87,-24,75,-40,89,-49,66,-47,55,-84,48,-47,25,-57],[31,22,47,37,44,74,68,43,82,63,74,21]]
];

export function facePixels(look:Look){
  const n=512, data=new Uint8Array(n*n*4);
  const base=new T.Color(choices.skin[look.skin]), dye=new T.Color(choices.dye[look.dye]);
  const c=new T.Color(), blush=new T.Color('#b04062');
  const lips=new T.Color('#462940');
  // A man's lips are close to the colour of his skin, and his cheeks carry no blush.
  if(look.body) lips.lerp(base,.62).multiplyScalar(.74);
  const bell=(x:number,y:number)=>Math.exp(-x*x-y*y);
  // A face is painted on one side and mirrored onto the other.
  for(let j=0;j<n;j++)for(let i=n/2;i<n;i++){
    const x=Math.abs(i/n-.5)*360,y=(j/n-.5)*360;
    const painted=paint[look.mark].some(poly=>{
      let inside=false;
      for(let a=0,b=poly.length-2;a<poly.length;b=a,a+=2){
        if((poly[a+1]>y)!==(poly[b+1]>y)&&x<poly[a]+(poly[b]-poly[a])*(y-poly[a+1])/(poly[b+1]-poly[a+1])) inside=!inside;
      }
      return inside;
    });
    const shadow=bell((x-58)/55,(y+7)/30);
    c.copy(base).lerp(blush,(look.body?.05:.26)*bell((x-78)/38,(y+49)/23));
    if(painted)c.lerp(dye,.96);
    c.multiplyScalar(1-.97*shadow-.13*bell(x/22,(y+70)/6)-.31*bell(x/32,(y+117)/9)
      -.68*bell((x-13)/6,(y+65)/2.6)+.18*bell(x/10,(y+54)/7)
      -.19*bell((x-90)/23,(y+66)/19)+.13*bell((x-65)/24,(y+43)/14));
    // A soft cupid's bow and a narrow highlight along the lower lip.
    if(x<37){
      const taper=1-(x/37)**2;
      const seam=-97+4*(1-taper);
      const upper=seam+taper*(look.body?6+2*bell((x-10)/8,0):9+5*bell((x-10)/8,0));
      const lower=seam-taper*(look.body?8:17);
      const edge=Math.min(upper-y,y-lower);
      if(edge>-2){
        const shade=.77+.54*bell(x/26,(y+104)/4)-.52*bell(x/47,(y-seam)/1.8);
        c.lerp(lips,T.MathUtils.smoothstep(edge,-2,1)).multiplyScalar(T.MathUtils.lerp(1,shade,T.MathUtils.smoothstep(edge,-2,0)));
      }
    }
    const k=(j*n+i)*4,h=c.getHex();
    data[k]=h>>16;data[k+1]=h>>8;data[k+2]=h;data[k+3]=255;
    data.copyWithin((j*n+n-1-i)*4,k,k+4);
  }
  return data;
}

/**
 * The top of the head from the temples up, the same for everyone: height, half width, how far the front and the
 * back stand out, and the height again for the sides. The hair is laid on this.
 */
export const CROWN=[[-.034,.13,.132,-.13,-.034],[.02,.135,.133,-.134,.02],
  [.083,.129,.128,-.128,.083],[.14,.085,.084,-.086,.14],[.164,0,0,0,.164]];

// Loft the neck, underjaw and face directly onto the torso's open neck loop.
// The front drops into the chin while the sides sweep up below the ears.
export function joinHead(g:T.BufferGeometry, rim:number[], male:boolean, head:T.Object3D){
  const pos=Array.from(g.attributes.position.array), uv=Array.from(g.attributes.uv.array);
  const bones=Array.from(g.attributes.skinIndex.array), weights=Array.from(g.attributes.skinWeight.array);
  const indices=Array.from(g.index!.array);
  const start=pos.length/3, sides=112;
  head.updateMatrix();
  const point=new T.Vector3();
  const bell=(x:number,y:number)=>Math.exp(-x*x-y*y);
  const neck=male?.101:.072;
  // Front height, half width, chin/face projection, rear, side height.
  const rows=[
    [-.198,neck,male?.056:.042,male?-.117:-.102,-.198],
    [-.174,neck*.98,male?.06:.048,male?-.116:-.101,-.167],
    [-.158,neck,.075,male?-.114:-.1,-.143],
    // The jaw tapers towards a small chin; the cheeks keep their width.
    // A man's jaw stays broad down to a square chin that stands forward.
    [-.163,male?.106:.076,male?.112:.1,-.105,-.126],
    [-.15,male?.114:.086,male?.127:.123,-.107,-.114],
    [-.134,male?.119:.094,male?.13:.128,-.11,-.105],
    [-.111,male?.121:.102,.129,-.113,-.094],
    [-.094,male?.12:.109,.13,-.116,-.081],
    [-.065,male?.123:.119,.131,-.122,-.06],
    ...CROWN,
  ];
  const control=rows[0].map((_,k)=>new T.CatmullRomCurve3(
    rows.map((row,i)=>new T.Vector3(row[k],i,0)),false,'catmullrom'));
  const rings=(rows.length-1)*7;
  const smooth=T.MathUtils.smoothstep;
  for(let i=0;i<=rings;i++){
    const [fy,w,tip,back,sy]=control.map(curve=>curve.getPoint(i/rings).x);
    for(let j=0;j<(i===rings?1:sides);j++){
      const a=2*Math.PI*j/sides,x=w*Math.sin(a),front=Math.cos(a);
      const y=T.MathUtils.lerp(sy,fy,Math.max(front,0)**3);
      let z=T.MathUtils.lerp(back,tip,(front+1)/2);
      if(front>0){
        // A gently dished bridge that runs out into the tip of the nose, full lips, a small chin.
        // A man has a stronger nose with a broader bridge, a ridge over the eyes that sets them deeper, thinner
        // lips and a wide chin.
        const nose=male?1.3:1, mouth=male?.55:1;
        z+=front*(.011*nose*bell(x/(male?.019:.015),(y+.04)/.028)+.021*nose*bell(x/(male?.021:.018),(y+.058)/.013)
          +.011*bell((Math.abs(x)-.017)/.009,(y+.06)/.008)
          +.0125*mouth*bell(x/.027,(y+.091)/.0072)
          +.0115*mouth*bell(x/.024,(y+.1045)/.0075)
          -(male?.011:.007)*bell((Math.abs(x)-.054)/.035,(y+.014)/.026)
          +.006*bell((Math.abs(x)-.067)/.032,(y+.046)/.024)
          +(male?.008*bell(x/.075,(y-.012)/.011)+.009*bell(x/.036,(y+.14)/.014):.004*bell(x/.022,(y+.137)/.012)));
      }
      point.set(x,y,z).applyMatrix4(head.matrix);
      pos.push(point.x,point.y,point.z);
      const turn=smooth(i,0,24);
      bones.push(0,11,0,0);
      weights.push(1-turn,turn,0,0);
      uv.push(front>0?.5+x/.36:(x<0?0:1),(2+Math.max(.003,.5+y/.36))/3);
      const b=start+i*sides+j,d=start+i*sides+(j+1)%sides;
      if(i===rings-1)indices.push(b,d,start+rings*sides);
      else if(i<rings)indices.push(b,d,b+sides,d,d+sides,b+sides);
    }
  }
  // Triangulate the two loops in angular order so they share vertices and normals.
  const center=rim.reduce((z,k)=>z+pos[k*3+2],0)/rim.length;
  const angle=(k:number)=>T.MathUtils.euclideanModulo(Math.atan2(pos[3*k],pos[3*k+2]-center),2*Math.PI);
  rim.sort((a,b)=>angle(a)-angle(b));
  let i=0,j=0;
  while(i<rim.length||j<sides){
    const lower=rim[i%rim.length],upper=start+j%sides;
    const next=i+1<rim.length?angle(rim[i+1]):2*Math.PI;
    if(i<rim.length && next<=(j+1)*2*Math.PI/sides){
      indices.push(lower,rim[++i%rim.length],upper);
    }else{
      indices.push(lower,start+(++j%sides),upper);
    }
  }
  // Fair the irregular triangles where the sampled shoulders transition
  // into the finer jaw rings. Keep the chin and all facial landmarks fixed.
  const neighbours=new Map<number,number[]>();
  for(let k=0;k<indices.length;k++){
    const v=indices[k];
    if(pos[3*v+1]<.473||v>=start+11*sides)continue;
    if(!neighbours.has(v))neighbours.set(v,[]);
    neighbours.get(v)!.push(indices[k%3===2?k-2:k+1]);
  }
  for(let pass=0;pass<6;pass++){
    const previous=pos.slice();
    for(const [v,edges] of neighbours){
      for(let d=0;d<3;d++){
        const average=edges.reduce((sum,k)=>sum+previous[3*k+d],0)/edges.length;
        pos[3*v+d]=T.MathUtils.lerp(previous[3*v+d],average,.48);
      }
    }
  }
  g.setIndex(indices);
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(bones,4));
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  g.computeVertexNormals();
}
