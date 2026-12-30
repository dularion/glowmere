import {fabric} from './fabric.ts';
import * as T from 'three';

// Sample the actual skin in horizontal slices. Each sample is an extremum
// of one leg in the bind pose, so we only have to pose a few hundred points.
function clothSamples(g:T.BufferGeometry, breadth:number){
  const p=g.attributes.position, bones=g.attributes.skinIndex;
  const bins=Array.from({length:42*2},()=>Array<number>(16).fill(-1));
  for(let i=0;i<p.count;i++){
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
    if(y>.05||y< -1.04||bones.getX(i)!==0||Math.abs(x)>breadth)continue;
    const bin=bins[2*Math.floor((.05-y)/.027)+Number(x>0)];
    for(let k=0;k<bin.length;k++){
      const a=k*Math.PI/8, dx=Math.sin(a),dz=Math.cos(a),q=bin[k];
      if(q<0||x*dx+z*dz>p.getX(q)*dx+p.getZ(q)*dz)bin[k]=i;
    }
  }
  return [...new Set(bins.flat())].filter(k=>k>=0);
}

/**
 * The legs of someone sitting, as the skirt needs them, all in the hips' own measure: how far they are down
 * (`sat`, 0 to 1), the angles of thigh and shin from hanging straight down, how far below the hips the knee lies,
 * how much shorter a length is that points forward (`flat`), and where the seat's top, its front edge and the floor are.
 */
export interface Lap{sat:number;thigh:number;shin:number;knee:number;flat:number;seat:number;edge:number;floor:number}

export function robe(hips:T.Group, color:T.Color, body:T.SkinnedMesh,legLength=1){
  const g=new T.BufferGeometry(), uv:number[]=[], idx:number[]=[];
  const sides=64, rows=36, step=1.054*legLength/rows, top=.047;
  const pos=new T.BufferAttribute(new Float32Array((rows+1)*(sides+1)*3),3);
  const samples=clothSamples(body.geometry,legLength<1?.29:.21);
  const ring=Array.from({length:sides},(_,j)=>{
    const a=2*Math.PI*j/sides;
    return {a,x:Math.sin(a),z:Math.cos(a)};
  });
  const planes=ring.filter((_,k)=>k%2===0);
  // Seated: how far the cloth stands off the line of the legs on the lap, before the shins, under the thighs and behind the calves.
  const LAP=.125, FALL=.1, UNDER=.11, CALF=.14;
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
  let atRest:Float32Array[]|null=null;
  // Seated, the skirt keeps its cut but follows the legs: each ring hangs on a line that runs forward along the
  // thighs and down again from the knees. `spine` is that line, a point and a direction for every ring.
  const spine=Array.from({length:rows+2},()=>({z:0,y:0,turn:0}));
  const HIP_BEND=.1, KNEE_BEND=.07;
  // Behind, the cloth does not swing under with the thighs at once: it hangs from the waist down to the seat first.
  const BACK_LAG=.12;
  const unit=(x:number)=>T.MathUtils.smoothstep(x,0,1);
  // How far the cloth's line has turned forward at a depth `d` below the waist; `late` puts the turn at the hip off by that much.
  const turnAt=(lap:Lap,d:number,late=0)=>lap.thigh*unit((d-late)/HIP_BEND)-(lap.thigh-lap.shin)*unit((d-top-lap.knee+KNEE_BEND)/(2*KNEE_BEND));
  function bend(lap:Lap){
    let [z,y]=[0,top];
    for(let i=0;i<spine.length;i++){
      Object.assign(spine[i],{z,y,turn:turnAt(lap,i*step)});
      for(let part=0;part<4;part++){
        const turn=turnAt(lap,(i+(part+.5)/4)*step);
        z+=Math.sin(turn)*lap.flat*step/4;
        y-=Math.cos(turn)*step/4;
      }
    }
  }
  // `posed`: the legs are in a pose other than standing (kneeling, sitting), so the cloth is laid over them anew.
  function update(time:number,run:number,phase:number,posed=false,lap?:Lap){
    mesh.rotation.z=.005*Math.sin(time*1.7)*(1-run);
    if(!running&&run<.001&&!posed)return;
    running=run>=.001||posed;
    // Both the legs and the spine move under hips. SkinnedMesh refreshes
    // its inverse bind transform in updateMatrixWorld, before sampling.
    hips.updateWorldMatrix(true,false);
    hips.updateMatrixWorld(true);
    if(lap)bend(lap);
    // Sitting down, the skirt keeps the cut it had when its wearer last stood still, and is bent after the legs.
    if(lap&&atRest)support.forEach((row,i)=>row.set(atRest![i]));
    else{
      for(let i=0;i<=rows;i++){
        const t=i/rows, slack=T.MathUtils.smoothstep(t,.12,1);
        const halfWidth=legLength<1?.214+.091*slack:.143+.128*slack;
        const front=.106+.118*slack,back=.134+(.095+.409*run)*slack;
        const mid=(front-back)*.5;
        for(let j=0;j<planes.length;j++){
          const {x,z}=planes[j];
          support[i][j]=Math.hypot(halfWidth*x,(front-mid)*z)+mid*z;
        }
      }
      // The legs push the cloth out where they stand.
      for(const id of samples){
        body.getVertexPosition(id,point).applyMatrix4(body.parent!.matrix);
        const i=Math.round((top-point.y)/step);
        if(i<0||i>rows)continue;
        const fall=1-T.MathUtils.smoothstep(i/rows,.54,.88);
        for(let j=0;j<planes.length;j++){
          const {x,z}=planes[j];
          const depth=point.x*x+point.z*z+(legLength<1?.017:.007);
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
      if(!lap&&!posed&&run<.001)atRest=support.map(row=>row.slice());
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
        const hung:[number,number,number]=[r*x+.014*trail*stride,top-i*step+.014*Math.cos(8*a)*t**5+trail*lift,
          mid+r*z-.055*trail+.015*trail*Math.sin(phase-4*t)];
        if(lap){
          // How far down the cloth the point hangs, and how far before (or behind) the line of its ring it lies.
          const down=top-hung[1], at=spine[i];
          let out=hung[2];
          const below=unit((down-(out<0?BACK_LAG:.03))/.1)*lap.sat;
          // Seated, the cloth has less room: it rests on the lap, lies on the seat under the thighs and hangs
          // close behind the calves.
          const pastKnee=unit((down-top-lap.knee)/KNEE_BEND), behind=T.MathUtils.lerp(UNDER,CALF,pastKnee);
          if(out>0){
            // On the lap the cloth lies flat across both thighs, which are thicker lying than hanging (the legs'
            // frame is stretched). Below the knees it falls closer to the shins than a standing skirt's slack would.
            const most=support[i][0], share=Math.min(out/most,1);
            const lying=Math.min(most/lap.flat+.012,LAP)*(share*share*(2-share*share))**.25;
            const falling=share*(most>FALL?FALL+(most-FALL)*.4:most);
            out=T.MathUtils.lerp(out,T.MathUtils.lerp(lying,falling,pastKnee),below);
          }else if(out<-behind)out=T.MathUtils.lerp(out,-behind,below);
          const along=down-i*step;
          // Which way the point stands off the line: with the line's own turn in front, later than it behind.
          const lean=out<0?T.MathUtils.lerp(at.turn,turnAt(lap,down,BACK_LAG),Math.min(-out/.05,1)):at.turn;
          let y=at.y+out*Math.sin(lean)-along*Math.cos(at.turn);
          let z=at.z+out*Math.cos(lean)+along*Math.sin(at.turn)*lap.flat;
          // In front the cloth climbs from the waist onto the lap; it never falls back against the belly.
          if(out>0)z=Math.max(z,hung[2]);
          // It lies on the seat and does not hang through it; past the knees it falls in front of the seat's edge.
          if(y<lap.seat+.004&&z<lap.edge+.012){
            if(down<top+lap.knee)y=lap.seat+.004;
            else z=lap.edge+.012;
          }
          hung[1]=Math.max(y,lap.floor+.012);
          hung[2]=z;
        }
        pos.setXYZ(i*(sides+1)+j,...hung);
      }
    }
    pos.needsUpdate=true;
    g.computeVertexNormals();
    g.computeBoundingSphere();
  }
  return {mesh,update};
}
