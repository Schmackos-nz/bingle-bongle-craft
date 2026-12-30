import {ID,MICRO,WOODS,blocks} from './blocks.js';
import {hash,rng,n2,n3,fbm} from './noise.js';
import {mi,info} from './shapes.js';
export const CH=128, SEA=62, UNDER=24;
const idx=(x,y,z)=>x+z*16+y*256;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export class Gen{
  constructor(seed,flat=false){ this.seed=seed; this.flat=flat; this.surf=new Map(); this.trees={}; for(const w in WOODS) this.trees[w]=[0,1,2].map(v=>makeTree(w,v)); }
  height(x,z){ if(this.flat) return 64; const s=this.seed; let c=fbm(x/320,z/320,s,3), m=fbm(x/190,z/190,s+5,3), d=fbm(x/46,z/46,s+9,3);
    let h=SEA-14+c*36; const mt=clamp((m-.54)*5,0,1); h+=mt*mt*46*(.45+d*.9)*(.3+.7*clamp((c-.36)*9,0,1)); h+=(d-.5)*8;
    h+=Math.abs(n2(x/17,z/17,s+30)-.5)*12*Math.max(0,mt-.3); return clamp(h,34,118); }
  biome(x,z,h){ if(this.flat) return 'meadow'; const s=this.seed, t=fbm(x/420,z/420,s+40,3)+(n2(x/9,z/9,s+41)-.5)*.02-(h>88?(h-88)*.012:0), w=fbm(x/360,z/360,s+50,3);
    if(h<SEA+1.6) return t<.36?'cold_beach':'beach'; if(t<.40) return 'taiga'; if(t>.585) return w<.47?'desert':w<.53?'mesa':w<.6?'savanna':'jungle'; if(w>.585) return 'dark_forest'; if(w>.5) return 'forest'; if(w<.40) return 'birch_grove'; return 'meadow'; }
  treeAt(gx,gz){ const s=this.seed,r=hash(gx,1,gz,s+70), x=gx*6+(hash(gx,2,gz,s)*5|0), z=gz*6+(hash(gx,3,gz,s)*5|0), h=this.height(x+.5,z+.5), b=this.biome(x,z,h);
    const den={meadow:.05,forest:.55,birch_grove:.5,dark_forest:.85,taiga:.45,savanna:.12,jungle:.75}[b]; if(!den||r>den||h<SEA+2||this.flat) return null;
    const w=b==='taiga'?'spruce':b==='savanna'?'acacia':b==='jungle'?'jungle':b==='birch_grove'?'birch':b==='dark_forest'?(r<.6?'dark_oak':'oak'):r<den*.2?'birch':'oak';
    return {x,z,y:Math.floor(h),t:this.trees[w][hash(gx,4,gz,s)*3|0]}; }
  chunk(cx,cz){ const B=new Uint16Array(256*CH), M=new Uint16Array(256*CH), mic=new Map(), te=[], mobs=[]; const ox=cx*16,oz=cz*16,s=this.seed, rnd=rng(hash(cx,7,cz,s)*4294967295);
    const hs=new Float32Array(17*17); for(let z=0;z<17;z++)for(let x=0;x<17;x++) hs[x+z*17]=this.height(ox+x,oz+z);
    // coarse cave lattice, 4x4x4, trilinear
    const L=new Float32Array(5*5*33), L2=new Float32Array(5*5*33); if(!this.flat) for(let y=0;y<33;y++)for(let z=0;z<5;z++)for(let x=0;x<5;x++){ const X=ox+x*4,Y=y*4,Z=oz+z*4,i=x+z*5+y*25; L[i]=n3(X/22,Y/15,Z/22,s+80)*.7+n3(X/10,Y/8,Z/10,s+81)*.3; L2[i]=n3(X/26,Y/18,Z/26,s+90)*.7+n3(X/11,Y/9,Z/11,s+91)*.3; }
    const tri=(A,x,y,z)=>{ const X=x>>2,Y=y>>2,Z=z>>2,u=(x&3)/4,v=(y&3)/4,w=(z&3)/4,i=X+Z*5+Y*25; const l=(a,b,t)=>a+(b-a)*t; return l(l(l(A[i],A[i+1],u),l(A[i+5],A[i+6],u),w),l(l(A[i+25],A[i+26],u),l(A[i+30],A[i+31],u),w),v); };
    const tops=new Int16Array(256), biomes=[];
    for(let z=0;z<16;z++)for(let x=0;x<16;x++){
      const a=hs[x+z*17],b=hs[x+1+z*17],c=hs[x+(z+1)*17],d=hs[x+1+(z+1)*17], mid=(a+b+c+d)/4, bio=this.biome(ox+x,oz+z,mid); biomes.push(bio);
      let top=ID.grass,sub=ID.dirt,deep=ID.stone; const steep=Math.max(a,b,c,d)-Math.min(a,b,c,d);
      if(bio==='desert'){top=sub=ID.sand;} else if(bio==='beach'||bio==='cold_beach'){ top=sub=mid<SEA-5&&n2((ox+x)/14,(oz+z)/14,s+60)>.62?ID.clay:mid<SEA-8?ID.gravel:ID.sand; }
      else if(bio==='mesa'){ top=ID.red_sand; sub=null; } else if(bio==='taiga') top=mid>84||n2((ox+x)/30,(oz+z)/30,s+61)>.42?ID.snow:ID.podzol; if(steep>2.1&&bio!=='mesa'&&bio!=='desert') top=sub=ID.stone; if(mid>104) top=ID.snow;
      const q=[]; let lo=999,hi=0; for(let j=0;j<4;j++)for(let i=0;i<4;i++){ const u=(i+.5)/4,v=(j+.5)/4; const h=Math.round((a*(1-u)*(1-v)+b*u*(1-v)+c*(1-u)*v+d*u*v)*4)/4; q.push(h); if(h<lo)lo=h; if(h>hi)hi=h; }
      const base=Math.floor(lo), ytop=Math.ceil(hi); tops[x+z*16]=Math.floor(mid);
      for(let y=0;y<ytop;y++){ const dep=mid-y; let id;
        if(y===0||(y<3&&hash(ox+x,y,oz+z,s)<.5)) id=ID.bedrock;
        else if(y<UNDER-1-(hash(ox+x,y,oz+z,s)*2|0)&&!this.flat) id=ID.underrock;
        else if(dep<1.3||y>=base-1) id=top; else if(dep<4.5) id=sub===null?mesa(y):sub; else if(bio==='desert'&&dep<9) id=ID.sandstone; else if(bio==='mesa'&&y>50) id=mesa(y); else id=deep;
        if(!this.flat&&y>2&&id!==ID.bedrock){ const c1=tri(L,x,y,z);
          if(y<UNDER-3){ if(c1>.44+Math.abs(y-12)*.012&&y>3) id=y<7?ID.lava:0; }
          else { const c2=tri(L2,x,y,z), sea=mid<SEA+3; if(!(sea&&dep<8)&&Math.abs(c1-.5)<.035&&Math.abs(c2-.5)<.05||(!(sea&&dep<10)&&dep>9&&c1>.70)) id=0; } }
        if(y>=base){ if(!id) continue; mic.set(idx(x,y,z),this.surface(q,y,id)); B[idx(x,y,z)]=MICRO; if(y<SEA) M[idx(x,y,z)]=1; } else B[idx(x,y,z)]=id; }
      for(let y=base;y<SEA;y++) if(!B[idx(x,y,z)]&&!this.flat){ const i=idx(x,y,z); B[i]=(y===SEA-1&&(bio==='cold_beach'))?ID.ice:ID.water; }
    }
    if(!this.flat){ this.ores(B,rnd); const r=rng(hash(cx,31,cz,s)*4294967295); vein(B,r,ID.copper_ore,10,9,30,92,ID.stone); vein(B,r,ID.sulphur_ore,7,8,24,62,ID.stone); }
    // trees from this and neighbouring cells, so canopies cross chunk edges
    for(let gz=Math.floor((oz-5)/6);gz<=Math.floor((oz+20)/6);gz++)for(let gx=Math.floor((ox-5)/6);gx<=Math.floor((ox+20)/6);gx++){ const t=this.treeAt(gx,gz); if(!t) continue;
      for(const [dx,dy,dz,id,ar] of t.t){ const x=t.x+dx-ox,y=t.y+dy,z=t.z+dz-oz; if(x<0||z<0||x>15||z>15||y>=CH) continue; const i=idx(x,y,z),cur=B[i];
        if(cur===0) { B[i]=id; if(ar) mic.set(i,ar); } else if(cur===MICRO&&ar){ const o=mic.get(i).slice(); for(let k=0;k<512;k++) if(!o[k]) o[k]=ar[k]; else if(ar[k]&&dx===0&&dz===0) o[k]=ar[k]; mic.set(i,o); } } }
    // plants
    if(!this.flat) for(let z=0;z<16;z++)for(let x=0;x<16;x++){ let y=CH-2; while(y>0&&B[idx(x,y,z)]===0) y--; const i=idx(x,y,z), g=B[i]===MICRO?mic.get(i)[0]||mic.get(i)[27]:B[i], up=idx(x,y+1,z), r=rnd(), bio=biomes[x+z*16]; if(y<SEA-1) continue; const bare=B[i]===MICRO&&!info(mic.get(i)).top;
      if(g===ID.grass){ if(r<(bio==='savanna'?.25:.11)) B[up]=ID.tall_grass; else if(r<.125) B[up]=ID[['dandelion','poppy','azure_bluet','oxeye_daisy','cornflower','red_tulip','orange_tulip','pink_tulip','allium','blue_orchid'][clamp((n2((ox+x)/20,(oz+z)/20,s+62)-.1)*12.5,0,9)|0]]; else if(r<.126&&bio!=='savanna') B[seat(x,y,z,g)]=ID.pumpkin; else if(r<.1275&&bio==='jungle') B[seat(x,y,z,g)]=ID.melon; else if(bio==='dark_forest'&&r<.14) B[up]=r<.133?ID.red_mushroom:ID.brown_mushroom; else if(r>.9992) wild(['wheat_crop','carrots','potatoes','beetroots'],x,y,z); }
      else if(g===ID.podzol&&r<.1) B[up]=ID.fern;
      else if((g===ID.sand||g===ID.red_sand)&&y>=SEA){ if(r<.006&&x>0&&z>0&&x<15&&z<15&&!B[up-1]&&!B[up+1]&&!B[up-16]&&!B[up+16]){ const o=seat(x,y,z,g); for(let k=0;k<2+r*300;k++) B[o+k*256]=ID.cactus; } else if(r<.016) B[up]=ID.dead_bush; }
      if((g===ID.grass||g===ID.sand)&&y<=SEA+1&&r>.86&&n2((ox+x)/8,(oz+z)/8,s+63)>.55&&near(x,y,z)){ const o=seat(x,y,z,g); for(let k=0;k<2+(r*100|0)%2;k++) B[o+k*256]=ID.sugar_cane; }
      if(bare&&blocks[B[up]].plant&&!blocks[B[up]].stack) B[up]=0; } // no ground under the stem
    // Whole blocks need level ground: settle into a mostly empty surface cell, or top up a mostly full one.
    function seat(x,y,z,g){ const i=idx(x,y,z),fill=j=>{ if(B[j]===MICRO){ B[j]=g; M[j]=0; mic.delete(j); } }; if(B[i]===MICRO&&y>=SEA&&info(mic.get(i)).count<=256&&B[i-256]){ B[i]=M[i]=0; mic.delete(i); B[i+256]=0; fill(i-256); return i; } fill(i); return i+256; }
    function wild(list,x,y,z){ const k=ID[list[rnd()*4|0]]; for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){ const X=x+i,Z=z+j; if(X<0||Z<0||X>15||Z>15) continue; for(let yy=y+2;yy>y-2;yy--){ const q=idx(X,yy,Z); if(B[q]===MICRO||B[q]===ID.grass){ if((B[q]!==MICRO||info(mic.get(q)).top)&&(!B[q+256]||B[q+256]===ID.tall_grass)){B[q+256]=k;M[q+256]=3;} break; } } } }
    function near(x,y,z){ for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[2,0],[-2,0],[0,2],[0,-2]]){ const X=x+a,Z=z+b; if(X>=0&&Z>=0&&X<16&&Z<16&&B[idx(X,SEA-1,Z)]===ID.water) return true; } return false; }
    if(!this.flat) this.structures(cx,cz,B,M,mic,te,mobs,rnd,tops,biomes);
    // wildlife
    const bio=biomes[136], gy=tops[136]; if(gy>SEA&&rnd()<.24){ const t=bio==='desert'||bio==='mesa'?['rabbit']:bio==='taiga'?['rabbit','dog','sheep']:['sheep','cow','pig','hen','rabbit','sheep']; const k=t[rnd()*t.length|0]; for(let i=0,n=2+rnd()*3|0;i<n;i++) mobs.push([k,ox+3+rnd()*10,gy+3,oz+3+rnd()*10]); }
    else if(gy<SEA-6&&rnd()<.15) mobs.push(['lantern_squid',ox+8,SEA-4,oz+8]);
    return {B,M,mic,te,mobs,biome:bio}; }
  surface(q,y,id){ let k=id+':', any=false; for(const h of q){ const v=clamp((h-y)*4,0,4); k+=v; if(v) any=true; } let a=this.surf.get(k); if(a) return a; a=new Uint8Array(512);
    for(let z=0;z<8;z++)for(let x=0;x<8;x++){ const n=clamp((q[(x>>1)+(z>>1)*4]-y)*8,0,8); for(let yy=0;yy<n;yy++) a[mi(x,yy,z)]=id; } if(this.surf.size>20000) this.surf.clear(); this.surf.set(k,a); return a; }
  ores(B,r){ const blob=(...a)=>vein(B,r,...a);
    const st=ID.stone,un=ID.underrock; blob(ID.granite,2,60,30,90,st); blob(ID.diorite,2,60,30,90,st); blob(ID.andesite,2,60,30,90,st); blob(ID.gravel,2,40,28,80,st);
    blob(ID.oil_shale,9,16,28,90,st); blob(ID.coal_ore,14,12,28,110,st); blob(ID.iron_ore,13,7,26,75,st); blob(ID.salt_ore,6,9,30,80,st); blob(ID.lapis_ore,2,6,25,50,st); blob(ID.gold_ore,3,7,24,46,st); blob(ID.dust_ore,7,7,24,42,st); blob(ID.diamond_ore,1.6,6,24,36,st); blob(ID.emerald_ore,1,2,24,50,st);
    blob(ID.quartz_ore,10,10,4,22,un); blob(ID.magma,3,14,5,14,un); blob(ID.moaning_sand,3,26,5,18,un); blob(ID.gold_ore,1,4,5,20,un);
    for(let k=0;k<26;k++){ const x=r()*16|0,z=r()*16|0; for(let y=21;y>9;y--) if(B[idx(x,y,z)]===un&&B[idx(x,y-1,z)]===0){ if(r()<.35){ let X=x,Z=z,Y=y-1; for(let i=0;i<9;i++){ const j=idx(X,Y,Z); if(!B[j]) B[j]=ID.glowstone; const q=r()*5|0; if(q===0&&X<15)X++; else if(q===1&&X>0)X--; else if(q===2&&Z<15)Z++; else if(q===3&&Z>0)Z--; else Y=Math.max(9,Y-1); } } break; }
      else if(B[idx(x,y,z)]===0&&B[idx(x,y-1,z)]===ID.moaning_sand&&r()<.2) {B[idx(x,y,z)]=ID.underwart_crop;break;} } }
  structures(cx,cz,B,M,mic,te,mobs,r,tops,biomes){ const ox=cx*16,oz=cz*16; const set=(x,y,z,id,m=0)=>{const i=idx(x,y,z);B[i]=id;M[i]=m;mic.delete(i);}; const roll=hash(cx,9,cz,this.seed);
    const gy=tops[136], bio=biomes[136];
    let flat=0; for(const t of tops) flat=Math.max(flat,Math.abs(t-gy));
    if(roll<.035&&gy>SEA+1&&flat<5&&bio!=='jungle'&&bio!=='dark_forest'){ // Bongler cottage
      const w=bio==='taiga'?'spruce':bio==='savanna'||bio==='mesa'||bio==='desert'?'acacia':'oak', P=ID[w+'_planks'],G=ID[w+'_log'],y0=gy+1;
      for(let z=3;z<13;z++)for(let x=3;x<13;x++){ for(let y=y0;y<y0+9;y++) set(x,y,z,0); for(let y=y0-1;y>y0-6;y--) if(!B[idx(x,y,z)]||B[idx(x,y,z)]===MICRO) set(x,y,z,ID.cobblestone); const ed=x===4||x===11||z===4||z===11, inn=x>=4&&x<=11&&z>=4&&z<=11; if(!inn){set(x,y0-1,z,ID.dirt_path);continue;} set(x,y0-1,z,P);
        if(ed) for(let y=0;y<3;y++){ const cor=(x===4||x===11)&&(z===4||z===11); set(x,y0+y,z,cor?G:y===1&&(x===7||x===8||z===7||z===8)?ID.glass:P); } }
      // pitched roof from ramps: the slopes meet flush at the ridge
      for(let z=3;z<13;z++)for(let k=0;k<5;k++){ const y=y0+3+k; const a=new Uint8Array(512),b=new Uint8Array(512); for(let Y=0;Y<8;Y++)for(let Z=0;Z<8;Z++)for(let X=0;X<8;X++){ if(Y<=X)a[mi(X,Y,Z)]=ID.bricks; if(Y<=7-X)b[mi(X,Y,Z)]=ID.bricks; }
        const x1=3+k,x2=12-k; for(const [x,arr] of [[x1,a],[x2,b]]){ B[idx(x,y,z)]=MICRO; mic.set(idx(x,y,z),arr); } if(z===4||z===11) for(let x=x1+1;x<x2;x++) set(x,y,z,P); }
      set(7,y0,4,ID[w+'_door'],0); set(7,y0+1,4,ID[w+'_door'],8); set(10,y0,10,ID.chest,0); te.push([10,y0,10,{type:'chest',loot:'cottage'}]); set(9,y0,10,ID.crafting_table); set(5,y0,10,ID.bed,2); set(5,y0,9,ID.bed,10|0); B[idx(5,y0,9)]=ID.bed; M[idx(5,y0,9)]=0; B[idx(5,y0,10)]=ID.bed; M[idx(5,y0,10)]=8; set(6,y0+1,10,ID.torch,2); set(10,y0,5,ID.furnace,2);
      mobs.push(['bongler',ox+7.5,y0+.1,oz+7.5],['bongler',ox+8.5,y0+.1,oz+6.5]); }
    else if(roll<.055&&gy>SEA+1&&flat<6){ // Goat shrine: obsidian ring, loot, trouble
      const y0=gy; for(let z=3;z<13;z++)for(let x=3;x<13;x++){ const d=Math.hypot(x-7.5,z-7.5); if(d<5){ for(let y=y0+1;y<y0+7;y++) set(x,y,z,0); for(let y=y0;y>y0-4;y--) if(y===y0||!B[idx(x,y,z)]||B[idx(x,y,z)]===MICRO) set(x,y,z,d>3.6?ID.obsidian:d>2.5&&(x+z)%2?ID.magma:ID.underbricks); } }
      for(const [x,z] of [[4,6],[4,9],[11,6],[11,9],[6,4],[9,4],[6,11],[9,11]]){ set(x,y0+1,z,ID.obsidian); set(x,y0+2,z,ID.obsidian); set(x,y0+3,z,ID.torch,5); } set(7,y0+1,7,ID.goat_statue,0); set(8,y0+1,8,ID.chest,0); te.push([8,y0+1,8,{type:'chest',loot:'shrine'}]); mobs.push(['doom_goat',ox+6,y0+2,oz+9]); }
    else if(roll>.90){ // buried dungeon
      const y0=30+(roll*1e4|0)%22; for(let z=4;z<12;z++)for(let x=4;x<12;x++)for(let y=y0;y<y0+5;y++){ const e=x===4||x===11||z===4||z===11||y===y0||y===y0+4; set(x,y,z,e?(r()<.5?ID.mossy_cobblestone:ID.cobblestone):0); } set(7,y0+1,7,ID.spawner,0); te.push([7,y0+1,7,{type:'spawner',mob:['mulcher','rattlebow','stoolspider'][r()*3|0]}]); set(5,y0+1,5,ID.chest,2); te.push([5,y0+1,5,{type:'chest',loot:'dungeon'}]); } }
}
// Newer ores draw from their own random stream, so the rest of an old world stays exactly as it was.
function vein(B,r,id,n,size,lo,hi,host){ for(let k=0;k<n;k++){ let x=r()*16|0,z=r()*16|0,y=lo+r()*(hi-lo)|0; for(let i=0;i<size;i++){ const j=idx(clamp(x,0,15),clamp(y,1,CH-1),clamp(z,0,15)); if(B[j]===host) B[j]=id; const q=r()*6|0; if(q<2)x+=q*2-1; else if(q<4)z+=q*2-5; else y+=q*2-9; } } }
export const mesa=y=>ID[['terracotta','orange_terracotta','yellow_terracotta','terracotta','brown_terracotta','red_terracotta','white_terracotta','orange_terracotta','terracotta','light_gray_terracotta'][(y*7+(y>>2))%10]];
// Trees are sculpted at quarter-metre resolution: round trunks and blobby canopies.
export function makeTree(w,v){ const log=ID[w+'_log'],leaf=ID[w+'_leaves'], r=rng(v*991+w.length*77+3), H={oak:4,birch:5,spruce:7,jungle:9,acacia:5,dark_oak:5}[w]+v, blobs=[];
  if(w==='spruce') for(let i=0;i<5;i++) blobs.push([0,H-4.5+i*1.35,0,2.6-i*.48,.95]); else if(w==='acacia') blobs.push([0,H+.3,0,3.3,1],[1.4,H-.8,.8,1.6,.7]);
  else { blobs.push([0,H,0,w==='birch'?1.9:2.5,w==='birch'?2.2:1.9]); for(let i=0;i<4;i++){ const a=r()*6.28; blobs.push([Math.cos(a)*1.5,H-.8+r()*1.4,Math.sin(a)*1.5,1.3+r()*.5,1.2]); } }
  const cells=new Map(), put=(X,Y,Z,id)=>{ const x=X>>3,y=Y>>3,z=Z>>3,k=x+','+y+','+z; let a=cells.get(k); if(!a) cells.set(k,a=[x,y,z,new Uint8Array(512)]); const i=mi(X&7,Y&7,Z&7); if(id===log||!a[3][i]) a[3][i]=id; };
  for(let Y=-8;Y<(H+4)*4;Y++)for(let Z=-14;Z<18;Z++)for(let X=-14;X<18;X++){ const x=(X+.5)/4-.5,y=(Y+.5)/4,z=(Z+.5)/4-.5; let id=0; const tr=w==='dark_oak'?.48:w==='jungle'?.45:.32; if(y<H&&y>=0&&Math.hypot(x,z)<tr) id=log; else for(const [a,b,c,R,q] of blobs) if(Math.hypot((x-a)/R,(y-b)/q,(z-c)/R)<1-hash(X,Y,Z,v)*.13) {id=leaf;break;} if(id) for(let i=0;i<8;i++) put(X*2+(i&1),Y*2+(i>>1&1),Z*2+(i>>2),id); }
  return [...cells.values()].map(([x,y,z,a])=>a.every(q=>q===a[0])?[x,y,z,a[0],null]:[x,y,z,MICRO,a]); }
