import * as T from 'three';

const atlases=new Map<string,Uint8Array>();

// Seamless cylindrical fabric atlas. V runs from the lower hem to the neckline.
export function fabric(base:T.Color, skirt=false){
  const n=512,key=base.getHexString()+skirt;
  const pixels=atlases.get(key)??new Uint8Array(n*n*4);
  const gold=new T.Color('#cea666'), light=new T.Color('#ffdfa3');
  const c=new T.Color();
  if(!atlases.has(key)) for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=i/n,v=j/n;
    const a=2*Math.PI*u;
    const x=Math.abs(Math.sin(a));
    const grain=.035*Math.sin(i*2.7+j*.3)*Math.sin(j*1.7);
    const fold=skirt?Math.cos(14*a+.35*Math.sin(6*(1-v))):Math.cos(4*a+v*2);
    const seam=skirt?x-.38-.055*Math.sin(v*9):v-.17-.38*x;
    const piping=Math.abs(seam);
    const hem=Math.min(v,1-v);
    const wave=skirt?Math.cos(36*a):Math.cos(18*a);
    const motif=Math.abs(piping-.057-.036*Math.cos(v*36));
    c.copy(base).multiplyScalar((.81+grain+.17*fold+.09*Math.sin(32*v-5*x)+.07*wave)*
      (seam<0?.58:1)*(.64+.36*Math.sin(Math.PI*v)));
    if(piping<.032||hem<.053)c.multiplyScalar(.32);
    if(piping<.012||Math.abs(hem-.032)<.006||Math.abs(hem-.012)<.004||
      (motif<.008 && seam>0)||Math.abs(v-.072-.023*wave)<.005)
      c.copy(gold).lerp(light,.35+.32*fold).multiplyScalar(.69+grain+.18*wave);
    const hex=c.getHex(), k=4*(j*n+i);
    pixels[k]=hex>>16; pixels[k+1]=hex>>8; pixels[k+2]=hex; pixels[k+3]=255;
  }
  atlases.set(key,pixels);
  const map=new T.DataTexture(pixels,n,n);
  map.colorSpace=T.SRGBColorSpace;
  map.generateMipmaps=true;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.wrapS=T.RepeatWrapping;
  map.needsUpdate=true;
  return new T.MeshStandardMaterial({map,side:T.DoubleSide});
}
