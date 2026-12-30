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

/**
 * A face beyond its shape: how old it is, what it wears on lips and lids, what life has left on it. Every people
 * has eight for its women and eight for its men (Antonia, 2026-12-29: "for every race, produce 8 faces of different
 * ages and styles (more or less makeup for example for women, wrinkles in the face, etc)"). All of it is painted:
 * the face's picture is drawn from these numbers in `facePixels`.
 */
interface Face {
  /** What the creator calls it. */
  name:string;
  /** The lips' colour and how strongly it is laid on. Without it a woman's lips are the dusk plum of the elves and a man's are near the colour of his skin. */
  lips?:[string,number];
  /** How much colour the cheeks carry. Without it: a woman's a good deal, a man's hardly any. */
  blush?:number;
  /** Colour on the lids, and how much of it. */
  lids?:[string,number];
  /** Dark drawn round the eyes. */
  kohl?:number;
  freckles?:number;
  /** Age, from nought to one: lines across the forehead, between the brows, at the corners of the eyes, from the nose to the mouth, under the eyes. */
  lines?:number;
  /** Hollow cheeks. */
  hollow?:number;
  /** Sun and wind on the nose and cheeks. */
  ruddy?:number;
  /** The shadow of a beard on the jaw and the lip. */
  stubble?:number;
  /** Spots of age. */
  spots?:number;
  /** Dark rings under the eyes. */
  rings?:number;
  /** A scar on one side: 1 across the cheek, 2 from the forehead down through the brow. */
  scar?:1|2;
  // The face's shape (Antonia, 2026-12-29: "what we need for faces is not just makeup, its mouth size, nostril
  // size, eye size and positioning, jaw width, wrinkles / age"). Each is 1 for the people's own measure, or
  // nought for the offsets, when it is left out.
  /** How large the eyes are. */
  eyes?:number;
  /** Fullness below the cheekbone, in thousandths. */
  cheeks?:number;
  /** How much further apart the eyes stand, and how much higher they sit, in thousandths of the head's measure. */
  apart?:number;
  high?:number;
  /** How much more the eyes slant up and out, in radians. */
  slant?:number;
  /** How wide the mouth is, and how full the lips. */
  mouth?:number;
  full?:number;
  /** How broad the nose is at its wings, and with them the nostrils. */
  nose?:number;
  /** How broad the jaw is, and how far the chin stands out. */
  jaw?:number;
  chin?:number;
}
/** The faces by people (elf, human) and body (woman, man). The first of each is the face there was before there were several. */
const FACES:Face[][][]=[
  [
    // Elf women: fine-boned, the eyes large and slanted. The first is the face every elf woman had.
    [
      {name:'Dusk'},
      {name:'Bare',cheeks:7,nose:1.16,high:3,lips:['#b47a7c',.55],blush:.12,eyes:1.06,apart:2,mouth:.9,full:.85,jaw:.95},
      {name:'Rose',cheeks:10,apart:-3,high:-3,lips:['#a8455c',.95],blush:.42,lids:['#b06a8a',.3],eyes:1.04,mouth:1.08,full:1.2,nose:.92,jaw:.97,chin:.95},
      {name:'Kohl',cheeks:-7,lips:['#5a1f33',1],blush:.14,lids:['#2a2238',.5],kohl:.8,eyes:.93,slant:.07,high:1.5,mouth:1.1,full:.9,jaw:1.03,chin:1.08},
      {name:'Freckled',cheeks:8,lips:['#b06a6c',.6],blush:.2,freckles:.85,eyes:1.1,apart:3,high:-1,slant:-.05,mouth:.88,nose:.9,jaw:.93,chin:.92},
      {name:'Moonlit',cheeks:-9,lips:['#8f8fb8',.8],blush:.08,lids:['#3fb8a8',.45],eyes:.98,apart:-2,slant:.04,mouth:.95,full:.8,nose:.88,jaw:.92,chin:1.1},
      {name:'Elder',lips:['#8a5560',.7],blush:.1,lines:.45,eyes:.95,high:-1,mouth:1.02,full:.8,nose:1.06,jaw:1.02},
      {name:'Ancient',lips:['#7a5a60',.6],blush:0,lines:.9,hollow:.5,spots:.3,eyes:.9,high:-2,slant:-.04,mouth:.92,full:.65,nose:1.14,jaw:.96,chin:1.1},
    ],
    // Elf men.
    [
      {name:'Plain'},
      {name:'Young',cheeks:11,blush:.16,eyes:1.08,apart:2,mouth:.92,nose:.92,jaw:.93,chin:.9},
      {name:'Kohl',cheeks:-7,apart:-3,nose:.82,lids:['#2a2238',.32],kohl:.75,eyes:.94,slant:.06,high:1,mouth:1.06,jaw:1,chin:1.08},
      {name:'Freckled',cheeks:8,blush:.1,freckles:.8,eyes:1.04,apart:3,slant:-.03,mouth:1.1,full:1.15,nose:1.08,jaw:.97},
      {name:'Scarred',cheeks:-5,scar:2,eyes:.92,apart:-2,mouth:1.04,full:.85,nose:1.1,jaw:1.1,chin:1.12},
      {name:'Gaunt',hollow:.65,rings:.45,eyes:.96,high:1.5,mouth:.9,full:.75,nose:.9,jaw:.9,chin:1.08},
      {name:'Elder',lines:.5,eyes:.95,high:-1,mouth:1.02,full:.85,nose:1.08,jaw:1.04},
      {name:'Ancient',lines:.95,hollow:.5,spots:.3,eyes:.88,high:-2,slant:-.04,mouth:.94,full:.7,nose:1.18,jaw:.95,chin:1.12},
    ],
  ],
  [
    // Human women: eight people, from a girl with freckles to an old woman.
    [
      {name:'Fresh',lips:['#b05a5e',.75],blush:.3},
      {name:'Freckled',cheeks:8,lips:['#b87070',.5],blush:.2,freckles:1,eyes:1.1,apart:3,high:-1,mouth:.88,full:.9,nose:.9,jaw:.92,chin:.9},
      {name:'Rouged',cheeks:8,lips:['#a02634',1],blush:.5,lids:['#8a5a3a',.32],eyes:1.03,slant:.05,mouth:1.1,full:1.25,nose:.94,jaw:.97},
      {name:'Smoky',cheeks:-9,lips:['#963e31',.92],blush:.2,lids:['#3a2c34',.5],kohl:.7,eyes:.92,apart:-2,slant:.07,high:1.5,mouth:1.12,full:.9,nose:1.04,jaw:1.04,chin:1.1},
      {name:'Weathered',cheeks:4,lips:['#a86a64',.5],blush:.1,ruddy:.6,lines:.3,freckles:.3,eyes:.94,apart:2,mouth:1.06,full:.85,nose:1.18,jaw:1.1,chin:1.05},
      {name:'Mature',cheeks:9,lips:['#a04a52',.8],blush:.25,lines:.55,rings:.3,eyes:.97,high:-1,mouth:1.02,full:.85,nose:1.08,jaw:1.05},
      {name:'Old',lips:['#9a6a68',.5],blush:.1,lines:1,hollow:.4,spots:.5,eyes:.88,high:-2.5,slant:-.05,mouth:.9,full:.65,nose:1.22,jaw:.96,chin:1.12},
      {name:'Scarred',cheeks:-5,lips:['#a8706a',.45],blush:.1,rings:.3,scar:1,eyes:.95,apart:-3,mouth:.96,full:.8,nose:1.1,jaw:1.12,chin:1.1},
    ],
    // Human men.
    [
      {name:'Plain'},
      {name:'Young',cheeks:11,blush:.14,freckles:.5,eyes:1.1,apart:3,mouth:.92,full:1.1,nose:.9,jaw:.92,chin:.9},
      {name:'Stubbled',cheeks:6,high:3,apart:-2,stubble:.85,eyes:.96,slant:.03,mouth:1.08,nose:1.06,jaw:1.08,chin:1.1},
      {name:'Weathered',cheeks:4,ruddy:.6,lines:.3,stubble:.4,eyes:.92,apart:2,high:-1,mouth:1.1,full:.85,nose:1.2,jaw:1.12,chin:1.04},
      {name:'Scarred',cheeks:-5,scar:2,stubble:.3,eyes:.94,apart:-3,mouth:1.02,full:.8,nose:1.12,jaw:1.06,chin:1.14},
      {name:'Mature',cheeks:9,lines:.55,stubble:.5,rings:.2,eyes:.97,high:-1,mouth:1.04,full:.9,nose:1.1,jaw:1.04},
      {name:'Old',lines:1,hollow:.4,spots:.5,eyes:.88,high:-2.5,slant:-.05,mouth:.92,full:.7,nose:1.24,jaw:.95,chin:1.12},
      {name:'Grim',cheeks:-6,lines:.35,hollow:.3,rings:.7,stubble:.6,eyes:.9,apart:-2,high:1,slant:.05,mouth:1.14,full:.75,nose:1.02,jaw:1.1,chin:1.16},
    ],
  ],
  // Dwarves. The jaw, nose and cheek values drive the dwarf head sections directly.
  [
    [
      {name:'Fresh',nose:1.04,jaw:1.11,eyes:1.08,cheeks:6,blush:.29,lips:['#a24943',.84],mouth:1.08,full:1.1,kohl:.4},
      {name:'Freckled',nose:.92,eyes:1.12,apart:3,cheeks:12,freckles:1,ruddy:.26,lips:['#a45850',.58]},
      {name:'Rouged',nose:1.1,jaw:1.05,cheeks:7,blush:.56,lids:['#803b34',.43],lips:['#8e2933',1],full:1.24,slant:.05},
      {name:'Smoky',apart:-2,high:2,slant:.08,nose:.96,jaw:1.16,chin:1.3,cheeks:-3,kohl:.9,lids:['#472e39',.65],lips:['#802b3d',.87]},
      {name:'Weathered',nose:1.23,jaw:1.17,cheeks:6,eyes:.93,apart:3,ruddy:.7,lines:.4,freckles:.45,lips:['#8f5047',.66]},
      {name:'Mature',nose:1.11,jaw:1.1,cheeks:10,high:-1,lines:.63,rings:.24,lips:['#914233',.77],mouth:1.15},
      {name:'Old',nose:1.21,jaw:1.02,eyes:.9,hollow:.45,high:-2,slant:-.06,lines:1,spots:.56,mouth:.93,full:.7,lips:['#a26554',.55]},
      {name:'Scarred',scar:1,rings:.37,eyes:.98,apart:-3,nose:1.14,jaw:1.22,chin:1.27,cheeks:-5,lips:['#a55d57',.66]},
    ],
    [
      {name:'Plain',nose:1.24,jaw:1.14,eyes:1.04,cheeks:6,ruddy:.34,lines:.2},
      {name:'Young',eyes:1.12,high:2,cheeks:13,apart:3,blush:.18,mouth:.94,full:1.13,chin:.85},
      {name:'Stubbled',stubble:.92,nose:1.14,jaw:1.25,chin:1.33,high:2,apart:-2,mouth:1.12,cheeks:5},
      {name:'Weathered',nose:1.37,jaw:1.18,cheeks:9,eyes:.94,apart:3,ruddy:.76,lines:.52,stubble:.44,mouth:1.14},
      {name:'Scarred',scar:2,rings:.34,stubble:.35,nose:1.23,jaw:1.08,chin:1.21,cheeks:-6,eyes:.94,apart:-3,full:.78},
      {name:'Mature',nose:1.18,jaw:1.17,eyes:.98,cheeks:12,high:-1,lines:.62,rings:.3,stubble:.45,mouth:1.05},
      {name:'Old',lines:1,spots:.54,nose:1.4,jaw:1.07,hollow:.53,eyes:.89,high:-2,slant:-.06,mouth:.93,full:.75},
      {name:'Grim',nose:1.09,jaw:1.23,chin:1.44,eyes:.9,apart:-2,slant:.08,cheeks:-5,hollow:.4,rings:.65,lines:.43,mouth:1.2},
    ],
  ],
];
/** The face a look has. */
export const faceOf=(look:Look):Face=>FACES[look.folk]?.[look.body]?.[look.face]??FACES[0][0][0];
/** What the eight faces of a look's people and body are called, in their order. */
export const faceNames=(look:Look):string[]=>(FACES[look.folk]?.[look.body]??FACES[0][0]).map(face=>face.name);

/** A number between nought and one for a pair of whole numbers: always the same for the same pair. */
const speck=(a:number,b:number)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s);};
/** How near a spot lies to a straight line from one point to another, as a bell `w` wide. */
function near(x:number,y:number,ax:number,ay:number,bx:number,by:number,w:number){
  const dx=bx-ax,dy=by-ay,t=Math.min(Math.max(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy),0),1);
  const px=x-ax-dx*t,py=y-ay-dy*t;
  return Math.exp(-(px*px+py*py)/(w*w));
}
/** Where age shows on a face, at a spot of it: a share of darkness, for `lines` from nought to one. */
function creases(x:number,y:number,lines:number){
  let dark=0;
  // Three lines across the forehead, sagging a little towards the temples; the middle one is the deepest.
  if(y>44&&y<92&&x<80) for(const [at,deep] of [[54,.22],[66,.3],[78,.22]]) dark+=deep*Math.exp(-(((y-at+.0009*x*x)/2)**2))*(1-T.MathUtils.smoothstep(x,52,76));
  // Two short ones between the brows.
  if(y>8&&y<46&&x<16) dark+=.32*near(x,y,6,15,8.5,40,1.9);
  // Crow's feet at the corner of the eye.
  if(x>80&&x<116&&y>-38&&y<8) dark+=.3*(near(x,y,88,-9,106,0,1.7)+near(x,y,89,-15,109,-16,1.7)+near(x,y,88,-21,104,-31,1.7));
  // The fold from the wing of the nose to the corner of the mouth.
  if(x>10&&x<50&&y>-108&&y<-56) dark+=.32*Math.max(near(x,y,19,-63,31,-82,2.5),near(x,y,31,-82,41,-100,2.5));
  // The bag under the eye.
  if(x>32&&x<86&&y>-44&&y<-22) dark+=.26*Math.exp(-(((y+31+.012*(x-58)**2)/2.3)**2));
  // In an old face the corners of the mouth run on downwards, and the upper lip is lined.
  if(lines>.5){
    if(x>32&&x<52&&y>-128&&y<-96) dark+=.5*(lines-.5)*near(x,y,40,-103,44,-121,2.1);
    if(x<34&&y>-92&&y<-74) for(const at of [9,18,27]) dark+=.3*(lines-.5)*near(x,y,at,-78,at+1,-88,1.3);
  }
  return dark*lines;
}
/** The spots of age on one half of a face: where, and how large. */
const SPOTS=[[96,-28,5.5],[72,62,6.5],[38,78,4.5],[104,-58,4],[58,88,5.5],[30,-128,4]];

export function facePixels(look:Look){
  const n=512, data=new Uint8Array(n*n*4);
  const base=new T.Color(choices.skin[look.skin]), dye=new T.Color(choices.dye[look.dye]);
  const c=new T.Color(), blush=new T.Color('#b04062');
  const face=faceOf(look);
  const lips=new T.Color(face.lips?.[0]??'#462940'), lipHold=face.lips?.[1]??1;
  // A man's lips are close to the colour of his skin, and his cheeks carry no blush.
  if(look.body&&!face.lips) lips.lerp(base,.62).multiplyScalar(.74);
  const rosy=face.blush??(look.body?.05:.26);
  const {kohl=0,freckles=0,lines=0,hollow=0,ruddy=0,stubble=0,spots=0,rings=0,mouth=1,full=1,nose=1}=face;
  // The mouth is as wide as the face says, and the nostrils lie as far apart as the nose is broad.
  const wide=37*mouth, wing=(look.folk===2?(look.body?20:16):13)*(1+.26*(nose-1));
  const lidColour=new T.Color(face.lids?.[0]??'#000000'), lidHold=face.lids?.[1]??0;
  const sunburn=new T.Color('#b8503c'), freckle=base.clone().lerp(new T.Color('#7a4226'),.6), spot=base.clone().lerp(new T.Color('#5e4030'),.55);
  const bristle=base.clone().lerp(new T.Color('#3d4048'),.8);
  const smooth=T.MathUtils.smoothstep;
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
    c.copy(base).lerp(blush,rosy*bell((x-78)/38,(y+49)/23));
    // Sun and wind redden the cheeks and the nose.
    if(ruddy) c.lerp(sunburn,ruddy*(.6*bell((x-76)/36,(y+50)/22)+.55*bell(x/15,(y+52)/17)));
    // Freckles lie across the nose and the cheeks: one to a small square of skin, or none, each where it likes.
    if(freckles&&y<-12&&y>-74&&x<108){
      const gx=Math.floor(x/6.5), gy=Math.floor((y+200)/6.5);
      if(speck(gx+5,gy+71)<.72*freckles){
        const size=1.9+1.3*speck(gx,gy), d=((x-(gx+.2+.6*speck(gx,gy))*6.5)**2+(y+200-(gy+.2+.6*speck(gx+17,gy+31))*6.5)**2)/(size*size);
        if(d<4) c.lerp(freckle,.85*Math.min(1,bell((x-62)/40,(y+42)/21)+bell(x/22,(y+40)/17))*Math.exp(-d));
      }
    }
    if(spots) for(const [sx,sy,size] of SPOTS){
      const d=((x-sx)**2+(y-sy)**2)/(size*size);
      if(d<4) c.lerp(spot,.7*spots*Math.exp(-d));
    }
    // The shadow of a beard: over the lip, round the mouth and along the jaw, with a grain of its own. It ends
    // before the picture's rim, which is the skin of the whole back of the head.
    if(stubble&&y<-64&&x<150){
      const jaw=smooth(-y,70,88)*(1-smooth(x,112,148))*(1-smooth(-y,150,174)), lip=bell(x/36,(y+81)/7);
      c.lerp(bristle,.58*stubble*Math.min(1,jaw+lip)*(.7+.3*speck(i,j)));
    }
    if(look.folk===2){
      c.lerp(sunburn,.43*bell(x/33,(y+51)/18)+.16*bell((x-83)/37,(y+48)/28));
      c.lerp(lidColour,.2*bell((x-58)/35,(y-2)/11));
      // Warm reflected light at the wings of the nose, with the nostril
      // and the line from cheek to mouth picked out in the wash.
      c.lerp(sunburn,.24*bell((x-wing)/12,(y+59)/10));
      c.multiplyScalar(1-.12*near(x,y,wing+10,-60,44,-98,4)
        -.18*bell((x-wing)/6,(y+64)/3)+.09*bell((x-77)/28,(y+39)/9)
        +.032*(speck(i,j)-.5));
    }
    if(painted)c.lerp(dye,.96);
    // Colour on the lid, over the eye.
    if(lidHold&&y>-16&&y<24) c.lerp(lidColour,lidHold*bell((x-58)/27,(y-3)/9));
    let dark=(look.folk===2?.52:.97)*shadow+.13*bell(x/22,(y+70)/6)+.31*bell(x/32,(y+117)/9)
      +(look.folk===2?.44:.68)*bell((x-wing)/(6*nose),(y+65)/(2.6*Math.sqrt(nose)))-.18*bell(x/10,(y+54)/7)
      +.19*bell((x-90)/23,(y+66)/19)-.13*bell((x-65)/24,(y+43)/14);
    if(kohl) dark+=.5*kohl*bell((x-58)/33,(y+8)/12)*(1-shadow);
    if(rings) dark+=.38*rings*bell((x-56)/21,(y+30)/7);
    if(hollow) dark+=.34*hollow*bell((x-84)/19,(y+76)/24);
    if(lines) dark+=creases(x,y,lines);
    c.multiplyScalar(Math.max(1-dark,0));
    // A soft cupid's bow and a narrow highlight along the lower lip.
    if(x<wide){
      const taper=1-(x/wide)**2;
      const seam=-97+4*(1-taper);
      const upper=seam+taper*full*(look.body?6+2*bell((x-10)/8,0):9+5*bell((x-10)/8,0));
      const lower=seam-taper*full*(look.body?8:17);
      const edge=Math.min(upper-y,y-lower);
      if(edge>-2){
        const shade=.77+.54*bell(x/26,(y+104)/4)-.52*bell(x/47,(y-seam)/1.8);
        c.lerp(lips,T.MathUtils.smoothstep(edge,-2,1)*lipHold).multiplyScalar(T.MathUtils.lerp(1,shade,T.MathUtils.smoothstep(edge,-2,0)));
      }
    }
    const k=(j*n+i)*4,h=c.getHex();
    data[k]=h>>16;data[k+1]=h>>8;data[k+2]=h;data[k+3]=255;
    data.copyWithin((j*n+n-1-i)*4,k,k+4);
  }
  // A scar is on one side only, so it is drawn after the one half was copied onto the other: a pale seam with a
  // darker rim, across the cheek or from the forehead down through the brow.
  if(face.scar){
    const [ax,ay,bx,by]=face.scar===1?[50,-34,88,-80]:[42,56,62,-44];
    const pale=base.clone().lerp(new T.Color('#f6d6cc'),.55);
    for(let j=0;j<n;j++)for(let i=n/2;i<n;i++){
      const x=(i/n-.5)*360,y=(j/n-.5)*360;
      if(x<Math.min(ax,bx)-9||x>Math.max(ax,bx)+9||y<Math.min(ay,by)-9||y>Math.max(ay,by)+9)continue;
      // It wavers a little along its way, as a wound that closed by itself does.
      const seam=near(x+1.2*Math.sin(y*.21),y,ax,ay,bx,by,2.3), rim=near(x+1.2*Math.sin(y*.21),y,ax,ay,bx,by,4.6);
      if(rim<.02)continue;
      const k=(j*n+i)*4;
      c.setRGB(data[k]/255,data[k+1]/255,data[k+2]/255,T.SRGBColorSpace).multiplyScalar(1-.38*(rim-seam)).lerp(pale,.88*seam);
      const h=c.getHex();
      data[k]=h>>16;data[k+1]=h>>8;data[k+2]=h;
    }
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
  const neck=male?.075:.059;
  // Where the torso's open rim lies, seen from the head: its height, its front and back in the middle, its width.
  const lerp=T.MathUtils.lerp, toHead=head.matrix.clone().invert();
  const edge=rim.map(k=>new T.Vector3(pos[3*k],pos[3*k+1],pos[3*k+2]).applyMatrix4(toHead));
  const middle=edge.filter(v=>Math.abs(v.x)<.035);
  const front=Math.max(...middle.map(v=>v.z)), rear=Math.min(...middle.map(v=>v.z));
  const base=edge.reduce((y,v)=>y+v.y,0)/edge.length+.006;
  const wide=Math.min(Math.max(...edge.filter(v=>Math.abs(v.z-(front+rear)/2)<.025).map(v=>Math.abs(v.x))),neck*2);
  // How far back the nape lies above that.
  const column=male?-.108:-.068;
  // How low the throat lies under the chin.
  const throat=male?-.168:-.158;
  // Front height, half width, chin/face projection, rear, side height, and how much higher the ring lies at the
  // back than at the side: where the neck runs into the head, that line climbs behind the ear towards the back of
  // the skull. Level all the way round, it would read as the rim of a lid.
  const rows=[
    // The neck begins exactly where the torso ends and comes in to its own width on the way up, so there is
    // no step where the two meet.
    [base,wide,front,rear,base],
    [lerp(base,throat,.45),lerp(wide,male?neck:.061,.4),lerp(front,male?.06:.022,.4),lerp(rear,column,.4),lerp(base,male?-.143:-.15,.45)],
    // A woman's neck widens into the jaw and the skull little by little from here on, not all at once under the ear.
    [throat,male?.079:.068,male?.07:.04,column,male?-.143:-.15,.012],
    // The jaw tapers towards a small chin; the cheeks keep their width.
    // A man's jaw stays broad down to a square chin that stands forward.
    [male?-.178:-.163,male?.084:.078,male?.108:.1,male?-.113:-.078,male?-.126:-.13,.02],
    [male?-.166:-.15,male?.097:.088,male?.126:.123,male?-.113:-.09,male?-.114:-.116,.024],
    [male?-.148:-.134,male?.107:.096,male?.13:.128,male?-.113:-.101,-.105,.022],
    [male?-.122:-.111,male?.114:.103,.129,male?-.113:-.109,-.094,.016],
    [-.094,male?.12:.109,.13,-.116,-.081,.008],
    [-.065,male?.123:.119,.131,-.122,-.06],
    ...CROWN,
  ];
  const control=[0,1,2,3,4,5].map(k=>new T.CatmullRomCurve3(
    rows.map((row,i)=>new T.Vector3(row[k]??0,i,0)),false,'catmullrom'));
  const rings=(rows.length-1)*7;
  const smooth=T.MathUtils.smoothstep;
  for(let i=0;i<=rings;i++){
    const [fy,w,tip,back,sy,climb]=control.map(curve=>curve.getPoint(i/rings).x);
    for(let j=0;j<(i===rings?1:sides);j++){
      const a=2*Math.PI*j/sides,x=w*Math.sin(a),front=Math.cos(a);
      const y=T.MathUtils.lerp(sy,fy,Math.max(front,0)**3)+climb*smooth(-front,0,.9);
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
          -(male?.016:.007)*bell((Math.abs(x)-.054)/.035,(y+.014)/.026)
          +.006*bell((Math.abs(x)-.067)/.032,(y+.046)/.024)
          +(male?.014*bell(x/.08,(y-.014)/.011)+.007*bell((Math.abs(x)-.078)/.026,(y+.038)/.016)-.007*bell((Math.abs(x)-.07)/.028,(y+.092)/.03)+.009*bell(x/.03,(y+.152)/.016):.004*bell(x/.022,(y+.137)/.012)));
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
    if(pos[3*v+1]<.462||v>=start+14*sides)continue;
    if(!neighbours.has(v))neighbours.set(v,[]);
    neighbours.get(v)!.push(indices[k%3===2?k-2:k+1]);
  }
  // Each pass towards the neighbours is followed by one away from them: smoothing one way only draws the neck in
  // to a waist where torso and head meet.
  for(let pass=0;pass<16;pass++){
    const previous=pos.slice(), step=pass%2?-.5:.48;
    for(const [v,edges] of neighbours){
      for(let d=0;d<3;d++){
        const average=edges.reduce((sum,k)=>sum+previous[3*k+d],0)/edges.length;
        pos[3*v+d]=T.MathUtils.lerp(previous[3*v+d],average,step);
      }
    }
  }
  g.setIndex(indices);
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(bones,4));
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  g.computeVertexNormals();
  // Which corners are the head's, and where the head lies: a face shapes them afterwards (`shapeHead`).
  g.userData.head={first:start,count:rings*sides+1,place:head.matrix.toArray()};
}

/**
 * Gives a body's head the shape of its face: the breadth of the jaw, the chin, the breadth of the nose. The body
 * is the same for everyone of its build and comes out of a store; this moves the head's own corners on the copy a
 * figure gets, and leaves everything below the jaw where it is, so head and neck still meet.
 */
export function shapeHead(g:T.BufferGeometry,look:Look){
  const {jaw=1,chin=1,nose=1,eyes=1,apart=0,high=0,slant=0,lines:age=0,hollow=0,cheeks=0,mouth=1,full=1}=faceOf(look);
  const head=g.userData.head as {first:number;count:number;place:number[]}|undefined;
  if(!head||!look.face)return;
  const place=new T.Matrix4().fromArray(head.place), back=place.clone().invert();
  const p=g.attributes.position as T.BufferAttribute, at=new T.Vector3();
  const smooth=T.MathUtils.smoothstep, bell=(x:number,y:number)=>Math.exp(-x*x-y*y);
  for(let i=head.first;i<head.first+head.count;i++){
    at.fromBufferAttribute(p,i).applyMatrix4(back);
    // Leave the two blended neck rings and the seam with the shoulders intact.
    const blend=g.attributes.skinWeight.getY(i);
    if(!blend)continue;
    const {x,y,z}=at, ax=Math.abs(x), side=Math.sign(x);
    // The jaw: broadest change at its corner and along it, none at the cheekbone, none where the neck begins.
    at.x*=1+1.42*(jaw-1)*blend*(1-smooth(y,-.115,-.047));
    // Full cheeks round the silhouette. With age the volume settles at the jaw.
    const cheek=(cheeks*.001-.014*hollow-.005*age)*bell((ax-.084)/.041,(y+.073)/.031);
    const jowl=age*bell((ax-.072)/.033,(y+.119)/.027);
    const front=smooth(z,-.025,.07);
    at.x+=side*(cheek+.009*jowl)*front;
    at.z+=(cheek+.007*jowl)*front;
    at.y-=blend*(.012*jowl+.014*age*bell(x/.064,(y+.159)/.024)*smooth(z,.01,.065));
    if(z>0){
      // Carry the recessed socket and its UVs together, fading out before the nose and hairline.
      const dx=ax-.055, dy=y+.015;
      const socket=front*smooth(ax,.006,.029)*(1-smooth(ax,.084,.116))*(1-smooth(Math.abs(dy),.016,.046));
      at.x+=side*socket*(apart*.001+dx*(eyes-1)-dy*slant);
      at.y+=socket*(high*.001+dy*(eyes-1)+dx*slant);
      at.z+=socket*(.004*age*bell(dx/.03,(dy-.014)/.009)-.00044*apart);
      // The nose's wings stand further apart and a little further out.
      const wings=bell(x/.034,(y+.058)/.02);
      at.x*=1+(nose-1)*.9*wings;
      at.z+=((nose-1)*.031+.006*age)*wings;
      at.y-=.008*age*wings;
      // Lip relief follows the painted mouth. Keep the texture in face coordinates here.
      const lip=bell(x/.043,(y+.098)/.014);
      at.z+=lip*((full-1)*.016+(mouth-1)*.02*bell((ax-.024)/.014,0));
      // The chin stands further out and reaches a little lower.
      const tip=bell(x/.04,(y+.152)/.024);
      at.z+=(chin-1)*.07*tip;
      at.y-=(chin-1)*.048*tip;
    }
    at.applyMatrix4(place);
    p.setXYZ(i,at.x,at.y,at.z);
  }
  p.needsUpdate=true;
  g.computeVertexNormals();
}
