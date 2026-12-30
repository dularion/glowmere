import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { HandPose } from './hand.ts';
import { sweep } from './sculpt.ts';

const hands=new Map<HandPose,T.BufferGeometry>();
/** A broad heel and a row of four prominent knuckles. The first joint of
 * the ring finger stays in place in all three poses for equipped rings. */
export function dwarfHand(pose:HandPose){
  const known=hands.get(pose);
  if(known)return known;
  const pos:number[]=[], triangles:number[]=[];
  const n=20;
  const palm=[[26,1,1],[16,23,29],[0,29,39],[-26,31,45],[-49,29,46],[-66,23,42],[-75,9,33],[-76,1,1]];
  palm.forEach(([y,w,d],k)=>{
    for(let i=0;i<n;i++){
      const a=i*2*Math.PI/n;
      pos.push(.001*(w*Math.sin(a)-3*Math.cos(a)),.001*(y+4*Math.cos(a)),.001*d*Math.cos(a));
      const b=k*n+i,c=k*n+(i+1)%n;
      if(k)triangles.push(b-n,b,c,c,c-n,b-n);
    }
  });
  const g=new T.BufferGeometry();
  g.setIndex(triangles);
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.computeVertexNormals();
  const grip=pose==='grip', cast=pose==='cast';
  const parts=[g];
  for(let i=0;i<4;i++){
    const length=[.073,.081,.075,.058][i], r=i===3?.011:.0128;
    let x=.006,y=-.054,z=.021*(1.5-i);
    const points=[[x,y,z,1.22*r]];
    const bends=grip?[.89,2.1,3.32]:cast?[-.16,-.05,.14]:[.32,.68,1.12];
    bends.forEach((angle,j)=>{
      const step=length*[.44,.32,.24][j];
      x-=Math.sin(angle)*step;
      y-=Math.cos(angle)*step;
      z+=(1.5-i)*step*(cast?.195:grip?0:.053);
      points.push([x,y,z,r*(1.05-.09*j)]);
    });
    const angle=bends[2];
    points.push([x-.009*Math.sin(angle),y-.009*Math.cos(angle),z,.0002]);
    parts.push(sweep(points,9));
  }
  parts.push(sweep([[0,-.013,.018,.022],[-.021,-.025,.036,.021],[-.04,-.043,.044,.017],
    grip?[-.053,-.067,.023,.014]:[-.053,-.063,cast?.078:.05,.014],
    grip?[-.051,-.071,.009,.0003]:[-.055,-.074,cast?.087:.05,.0003]]));
  const result=mergeGeometries(parts);
  hands.set(pose,result);
  return result;
}
