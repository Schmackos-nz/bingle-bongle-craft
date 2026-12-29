// Shapes are occupancy tests over a unit box. They are rasterised at 8 voxels per metre,
// so one shape can be stamped at any size from a single voxel up to several metres.
import {MICRO,OPAQUE,blocks} from './blocks.js';
export const R=8, RR=512;
export const mi=(x,y,z)=>x+z*8+y*64;
const c=v=>v-.5, H=Math.hypot;
// f(x,y,z) with coordinates 0..1 (voxel centres); y is up, slopes rise toward -z (north).
export const SHAPES={
  cube:['Cube',()=>1], slab:['Slab',(x,y)=>y<.5], panel:['Panel',(x,y)=>y<.125], carpet_edge:['Wall Sheet',(x,y,z)=>z<.125], half_wall:['Half Wall',(x,y,z)=>z<.5],
  stairs:['Stairs',(x,y,z)=>y<.5||z<.5], stairs_corner:['Corner Stairs',(x,y,z)=>y<.5||(z<.5&&x<.5)], stairs_inner:['Inner Stairs',(x,y,z)=>y<.5||z<.5||x<.5], fine_steps:['Fine Steps',(x,y,z)=>y<Math.ceil((1-z)*4)/4],
  ramp:['Ramp',(x,y,z)=>y<=1-z+.001], ramp_low:['Low Ramp',(x,y,z)=>y<=(1-z)*.5+.001], ramp_high:['High Ramp',(x,y,z)=>y<=.5+(1-z)*.5+.001], ramp_corner:['Ramp Corner',(x,y,z)=>y<=Math.min(1-z,1-x)+.001], ramp_inner:['Ramp Valley',(x,y,z)=>y<=Math.max(1-z,1-x)+.001],
  corner:['Corner Wedge',(x,y,z)=>x+y+z<=1.32], pyramid:['Pyramid',(x,y,z)=>Math.max(Math.abs(c(x)),Math.abs(c(z)))<=(1-y)/2+.02],
  sphere:['Sphere',(x,y,z)=>H(c(x),c(y),c(z))<=.5], dome:['Dome',(x,y,z)=>H(c(x),y*.5,c(z))<=.5], bowl:['Bowl',(x,y,z)=>H(c(x),(1-y)*.5,c(z))>.42&&H(c(x),(1-y)*.5,c(z))<=.56],
  cylinder:['Cylinder',(x,y,z)=>H(c(x),c(z))<=.5], pillar:['Slim Pillar',(x,y,z)=>H(c(x),c(z))<=.27], pole:['Pole',(x,y,z)=>H(c(x),c(z))<=.14], tube:['Tube',(x,y,z)=>H(c(x),c(z))<=.5&&H(c(x),c(z))>.31], quarter:['Quarter Round',(x,y,z)=>H(x,z)<=1],
  cone:['Cone',(x,y,z)=>H(c(x),c(z))<=(1-y)/2+.02], barrel:['Barrel',(x,y,z)=>H(c(x),c(z))<=.5-Math.abs(c(y))**2*.5], ring:['Ring',(x,y,z)=>H(H(c(x),c(z))-.36,c(y))<=.15],
  arch:['Arch',(x,y,z)=>H(c(x),y)>.44], arch_half:['Half Arch',(x,y,z)=>H(x,1-y)>.88||y>.9||x>.95], cove:['Cove',(x,y,z)=>H(1-y,z)>.94], round_edge:['Rounded Edge',(x,y,z)=>H(y,z)<=1],
  beam:['Beam',(x,y,z)=>Math.abs(c(x))<.26&&Math.abs(c(y))<.26], cross:['Cross',(x,y,z)=>Math.abs(c(x))<.13||Math.abs(c(z))<.13], frame:['Frame',(x,y,z)=>[x,y,z].filter(v=>v<.13||v>.87).length>=2], window:['Window Frame',(x,y,z)=>Math.abs(c(z))<.13&&(x<.13||x>.87||y<.13||y>.87)], lattice:['Lattice',(x,y,z)=>z<.13&&(Math.floor(x*8)%3===0||Math.floor(y*8)%3===0)],
  diamond:['Octahedron',(x,y,z)=>Math.abs(c(x))+Math.abs(c(y))+Math.abs(c(z))<=.52], hexagon:['Hex Prism',(x,y,z)=>{const a=Math.abs(c(x)),b=Math.abs(c(z));return b<=.44&&a*.87+b*.5<=.44;}],
  star:['Star Prism',(x,y,z)=>{const r=H(c(x),c(z)),a=Math.atan2(c(x),c(z));return r<=.3+.2*Math.cos(a*5);}], heart:['Heart',(x,y,z)=>{const a=c(x)*2.6,b=c(y)*2.6+.15;return Math.abs(c(z))<.26&&(a*a+b*b-1)**3-a*a*b*b*b<=0;}],
};
export const custom=[]; // {name, bits:Uint8Array(512)}
export const SIZES=[1,2,4,8,16,24,32,40];
export const sizeName=s=>s<8?({1:'⅛ m',2:'¼ m',4:'½ m'})[s]:s/8+' m';
// Rotation: yaw 0..3 (quarter turns), pitch 0..3 (tip forward). Returns source coordinates.
export function unrotate(x,y,z,yaw,pitch){ for(let i=0;i<yaw;i++) [x,z]=[z,1-x]; for(let i=0;i<pitch;i++) [y,z]=[1-z,y]; return [x,y,z]; }
const cache=new Map();
export function raster(shape,size,yaw=0,pitch=0){ // -> Uint8Array(size^3), index x+z*s+y*s*s
  const k=shape+'|'+size+'|'+yaw+'|'+pitch, isC=shape.startsWith('custom:'); let o=cache.get(k); if(o&&!isC) return o;
  o=new Uint8Array(size**3); const f=isC?null:SHAPES[shape][1], bits=isC?custom[+shape.slice(7)]?.bits:null; let any=0,i=0;
  for(let y=0;y<size;y++)for(let z=0;z<size;z++)for(let x=0;x<size;x++,i++){ const [a,b,d]=unrotate((x+.5)/size,(y+.5)/size,(z+.5)/size,yaw,pitch);
    if(isC?bits&&bits[mi(Math.min(7,a*8|0),Math.min(7,b*8|0),Math.min(7,d*8|0))]:f(a,b,d)){ o[i]=1; any=1; } }
  if(!any) o.fill(1); // thin shapes vanish at tiny sizes: fall back to solid
  if(!isC){ if(cache.size>200) cache.clear(); cache.set(k,o);} return o; }
// Facts about a sculpted cell, computed once. Arrays are never mutated after they enter the world.
export function info(a){ if(a.info) return a.info; const full=[1,1,1,1,1,1]; let count=0,light=0,seal=1; const occ=(x,y,z)=>a[mi(x,y,z)];
  for(let i=0;i<512;i++) if(a[i]){count++; const l=blocks[a[i]].light; if(l>light)light=l;}
  for(let p=0;p<8;p++)for(let q=0;q<8;q++){ const t=[occ(p,q,0),occ(7,q,p),occ(p,q,7),occ(0,q,p),occ(p,7,q),occ(p,0,q)]; for(let d=0;d<6;d++) if(!t[d]||!OPAQUE[t[d]]) full[d]=0;
    let col=0; for(let y=0;y<8;y++) if(occ(p,y,q)) {col=1;break;} if(!col) seal=0; }
  let top=0; for(let y=7;y>=0;y--) if(occ(3,y,3)||occ(4,y,4)){top=y+1;break;}
  return a.info={full,count,light:count?Math.round(light*Math.min(1,.5+count/256)):0,seal,top}; }
export function dominant(a){ const n={}; let b=0,bn=0; for(let i=0;i<512;i++) if(a[i]){ const v=n[a[i]]=(n[a[i]]||0)+1; if(v>bn){bn=v;b=a[i];} } return b; }
// Collapse a sculpted cell to a plain block or air when it is uniform.
export function normalise(a){ const f=a[0]; for(let i=1;i<512;i++) if(a[i]!==f) return {id:MICRO,micro:a}; return {id:f,micro:null}; }
export const bitsFromMicro=a=>Uint8Array.from(a,v=>v?1:0);
