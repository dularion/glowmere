import {fabric} from './fabric.ts';
import * as T from 'three';

// Sample the actual skin in horizontal slices. Each sample is an extremum
// of one leg in the bind pose, so we only have to pose a few hundred points.
function clothSamples(g:T.BufferGeometry){
  const p=g.attributes.position, bones=g.attributes.skinIndex;
  const bins=Array.from({length:42*2},()=>Array<number>(16).fill(-1));
  for(let i=0;i<p.count;i++){
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
    if(y>.05||y< -1.04||bones.getX(i)!==0||Math.abs(x)>.21)continue;
    const bin=bins[2*Math.floor((.05-y)/.027)+Number(x>0)];
    for(let k=0;k<bin.length;k++){
      const a=k*Math.PI/8, dx=Math.sin(a),dz=Math.cos(a),q=bin[k];
      if(q<0||x*dx+z*dz>p.getX(q)*dx+p.getZ(q)*dz)bin[k]=i;
    }
  }
  return [...new Set(bins.flat())].filter(k=>k>=0);
}

export function robe(hips:T.Group, color:T.Color, body:T.SkinnedMesh){
  const g=new T.BufferGeometry(), uv:number[]=[], idx:number[]=[];
  const sides=64, rows=36, step=1.054/rows, top=.047;
  const pos=new T.BufferAttribute(new Float32Array((rows+1)*(sides+1)*3),3);
  const samples=clothSamples(body.geometry);
  const ring=Array.from({length:sides},(_,j)=>{
    const a=2*Math.PI*j/sides;
    return {a,x:Math.sin(a),z:Math.cos(a)};
  });
  const planes=ring.filter((_,k)=>k%2===0);
  const support=Array.from({length:rows+1},()=>new Float32Array(planes.length));
  const point=new T.Vector3();
  for(let i=0;i<=rows;i++)for(let j=0;j<=sides;j++){
    uv.push(j/sides,1-i/rows);
    const b=i*(sides+1)+j,c=b+1;
    if(i<rows && j<sides)idx.push(b,b+sides+1,c,c,b+sides+1,c+sides+1);
  }
  g.setIndex(idx);
  g.setAttribute('position',pos);
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const mesh=new T.Mesh(g,fabric(color,true));
  mesh.castShadow=true;
  hips.add(mesh);

  // The upper rings follow the hip contours. Below them, add progressively
  // more slack at the back and let the forward knee lift just its own panel.
  let running=true;
  // `posed`: the legs are in a pose other than standing (kneeling), so the cloth is laid over them anew.
  function update(time:number,run:number,phase:number,posed=false){
    mesh.rotation.z=.005*Math.sin(time*1.7)*(1-run);
    if(!running&&run<.001&&!posed)return;
    running=run>=.001||posed;
    // Both the legs and the spine move under hips. SkinnedMesh refreshes
    // its inverse bind transform in updateMatrixWorld, before sampling.
    hips.updateWorldMatrix(true,false);
    hips.updateMatrixWorld(true);
    for(let i=0;i<=rows;i++){
      const t=i/rows, slack=T.MathUtils.smoothstep(t,.12,1);
      const halfWidth=.143+.128*slack;
      const front=.106+.118*slack,back=.134+(.095+.409*run)*slack;
      const mid=(front-back)*.5;
      for(let j=0;j<planes.length;j++){
        const {x,z}=planes[j];
        support[i][j]=Math.hypot(halfWidth*x,(front-mid)*z)+mid*z;
      }
    }
    for(const id of samples){
      body.getVertexPosition(id,point).applyMatrix4(body.parent!.matrix);
      const i=Math.round((top-point.y)/step);
      if(i<0||i>rows)continue;
      const fall=1-T.MathUtils.smoothstep(i/rows,.54,.88);
      for(let j=0;j<planes.length;j++){
        const {x,z}=planes[j];
        const depth=point.x*x+point.z*z+.007;
        support[i][j]+=fall*Math.max(0,depth-support[i][j]);
      }
    }
    // Draw fabric taut across the space between the legs. A two-way pass
    // limits abrupt folds where one knee passes the other.
    for(let j=0;j<planes.length;j++){
      for(let i=rows-1;i>=4;i--)support[i][j]=Math.max(support[i][j],support[i+1][j]-.025);
      for(let i=1;i<=rows;i++)support[i][j]=Math.max(support[i][j],support[i-1][j]-.004);
      for(let pass=0;pass<6;pass++){
        for(let i=pass<2?2:6;i<rows;i++){
          support[i][j]=.25*(support[i-1][j]+2*support[i][j]+support[i+1][j]);
        }
      }
    }
    for(let i=0;i<=rows;i++){
      const t=i/rows, stride=Math.sin(phase-.85*t);
      const mid=(support[i][0]-support[i][planes.length/2])*.5;
      for(let j=0;j<=sides;j++){
        const {a,x,z}=ring[j%sides];
        let r=Infinity;
        for(let k=0;k<planes.length;k++){
          const n=planes[k],dot=n.x*x+n.z*z;
          if(dot>0)r=Math.min(r,(support[i][k]-n.z*mid)/dot);
        }
        const fold=Math.cos(14*a+.35*Math.sin(6*t)+.28*run*Math.sin(phase-3*t));
        r+=.012*t*(.6+fold)-.02*(1-T.MathUtils.smoothstep(t,0,.07));
        const trail=run*t*t;
        const lift=.094+.136*Math.max(0,z)+.034*Math.cos(2*a)+.019*Math.sin(5*a+2*phase-5*t);
        pos.setXYZ(i*(sides+1)+j,r*x+.014*trail*stride,top-i*step+.014*Math.cos(8*a)*t**5+trail*lift,
          mid+r*z-.055*trail+.015*trail*Math.sin(phase-4*t));
      }
    }
    pos.needsUpdate=true;
    g.computeVertexNormals();
    g.computeBoundingSphere();
  }
  return {mesh,update};
}
