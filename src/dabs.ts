import * as T from 'three';
import saved from './dabs.json';
import type {Dab} from './dabs-check.ts';

export type {Dab};

export const DABS=saved as Dab[];

/** Pushes the skin of a body out or in under each touch, most in the middle and fading to nothing at its rim. */
export function applyDabs(g:T.BufferGeometry,body:number,dabs:Dab[]){
  const mine=dabs.filter(d=>d[0]===body);
  if(!mine.length)return;
  // Straight on the numbers: a few hundred touches times tens of thousands of corners is millions of steps.
  const p=g.attributes.position, at=p.array as Float32Array, towards=g.attributes.normal.array as Float32Array;
  for(const [,x,y,z,radius,depth] of mine){
    const reach=radius*radius;
    for(let i=0;i<at.length;i+=3){
      const dy=at[i+1]-y;
      if(dy>radius||dy<-radius)continue;
      const dx=at[i]-x, dz=at[i+2]-z, far=(dx*dx+dy*dy+dz*dz)/reach;
      if(far>=1)continue;
      const push=depth*(1-far)**2;
      at[i]+=towards[i]*push;at[i+1]+=towards[i+1]*push;at[i+2]+=towards[i+2]*push;
    }
  }
  p.needsUpdate=true;
  g.computeVertexNormals();
}
