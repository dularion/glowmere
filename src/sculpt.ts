import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Cross sections along a curved centre line. The final coordinate is the local radius.
export function sweep(points:number[][], sides=10){
  const curve=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)),false,'catmullrom');
  const steps=(points.length-1)*4;
  const vertices:number[]=[], indices:number[]=[];
  let axis=new T.Vector3(0,0,1);
  for(let i=0;i<=steps;i++){
    const t=i/steps, center=curve.getPoint(t), tangent=curve.getTangent(t);
    if(Math.abs(axis.dot(tangent))>.999) axis.set(1,0,0);
    const across=new T.Vector3().crossVectors(tangent,axis).normalize();
    axis.crossVectors(across,tangent).normalize();
    const k=Math.min(points.length-2,Math.floor(i/4));
    const radius=T.MathUtils.lerp(points[k][3],points[k+1][3],i/4-k);
    for(let j=0;j<sides;j++){
      const a=2*Math.PI*j/sides;
      vertices.push(...center.clone().addScaledVector(axis,radius*Math.cos(a)).addScaledVector(across,radius*Math.sin(a)).toArray());
      const b=i*sides+j,c=i*sides+(j+1)%sides;
      if(i<steps) indices.push(b,c,b+sides,c,c+sides,b+sides);
    }
  }
  return surface(vertices,indices);
}

function surface(vertices:number[],indices:number[]){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// Keep the animated joints independent while batching their fixed details.
export function batch(parent:T.Object3D){
  const sets=new Map<T.Material,T.BufferGeometry[]>();
  for(const item of [...parent.children]){
    if(!(item instanceof T.Mesh)){batch(item);continue;}
    item.updateMatrix();
    const g:T.BufferGeometry=item.geometry.clone().applyMatrix4(item.matrix);
    g.deleteAttribute('uv');
    if(!g.index) g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));
    if(!sets.has(item.material)) sets.set(item.material,[]);
    sets.get(item.material)!.push(g);
    item.removeFromParent();
  }
  for(const [mat,parts] of sets){
    const mesh=new T.Mesh(mergeGeometries(parts),mat);
    mesh.castShadow=true;
    parent.add(mesh);
  }
}

// A swept ear with a recessed inner bowl. The raised outer rim and the back
// share the two edges, so the profile stays solid when the head turns.
/** An ear. An elf's is long and swept back to a point; `round` makes the small rounded ear of a human. */
export function ear(side:number,round=false){
  const vertices:number[]=[], indices:number[]=[], tint:number[]=[];
  const rows=28, steps=20;
  for(let i=0;i<=rows;i++){
    const t=i/rows;
    // The human ear is a sixth as long, stands closer to the head and ends round instead of in a point.
    const reach=round?.17:1;
    const x=.112+.21*reach*t**.68;
    const y=-.046+.112*(round?.45:1)*t**.88;
    const z=-.009-.467*reach*t;
    const h=round?.05*Math.sqrt(Math.max(1-t*t,0))+.0003:.053*(1-t)**.96+.0003;
    for(let j=0;j<steps;j++){
      const angle=Math.PI*2*j/steps;
      const front=Math.cos(angle), v=Math.sin(angle);
      const hollow=front>0?Math.exp(-((v-.05)**2/.31+((t-.18)/.21)**2)):0;
      const lift=h*(.53*front-.68*hollow);
      vertices.push(side*(x+lift*.84),y+h*v,z+lift*.54);
      tint.push(1-.48*hollow,1-.83*hollow,1-.74*hollow);
      const b=i*steps+j,c=i*steps+(j+1)%steps;
      if(i<rows){
        if(side>0)indices.push(b,b+steps,c,c,b+steps,c+steps);
        else indices.push(b,c,b+steps,c,c+steps,b+steps);
      }
    }
  }
  const g=surface(vertices,indices);
  g.setAttribute('color',new T.Float32BufferAttribute(tint,3));
  return g;
}
