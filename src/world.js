import {blocks,ID,MICRO,DIRS,OPP,OPAQUE,isMat,U,D} from './blocks.js';
import {Gen,CH,SEA,makeTree} from './gen.js';
import {info,mi,normalise,dominant} from './shapes.js';
export {CH,SEA};
export const ck=(cx,cz)=>(cx+32768)*65536+(cz+32768);
export const pk=(x,y,z)=>x+','+y+','+z;
const LOF=new Uint8Array(1024); for(const b of blocks) if(b) LOF[b.id]=b.light;
const SOFT=new Uint8Array(1024); for(const b of blocks) if(b&&b.leaves) SOFT[b.id]=1; SOFT[ID.grass]=2;
const EMITS=/lever|button|plate$|dust_|repeater|comparator|observer|hook|detector|daylight|trapped/;
export const isWater=(id,m)=>id===ID.water||(id===MICRO&&(m&1));
const NONE=new Set();
export class World{
  constructor(seed=1,opts={}){ this.seed=seed; this.gen=new Gen(seed,opts.flat); this.chunks=new Map(); this.edits=new Map(); this.te=new Map(); this.active=new Map(); this.sched=new Map(); this.schedKeys=new Set(); this.time=opts.time??1000; this.day=0; this.tick=0; this.queue=[]; this.last=null; this.lk=-1; this.hooks={sound(){},drop(){},mob(){},explode(){},particles(){},msg(){},entitiesIn:()=>[]}; this.logic=null; this.teSaved=new Map(); this.powerDirty=true; this.rand=Math.random; this.loose=[]; this.wilt=new Map(); }
  chunkAt(x,z){ const k=ck(x>>4,z>>4); if(k===this.lk) return this.last; this.lk=k; return this.last=this.chunks.get(k); }
  id(x,y,z){ if(y<0) return ID.bedrock; if(y>=CH) return 0; const c=this.chunkAt(x,z); return c?c.B[(x&15)+(z&15)*16+y*256]:0; }
  meta(x,y,z){ if(y<0||y>=CH) return 0; const c=this.chunkAt(x,z); return c?c.M[(x&15)+(z&15)*16+y*256]:0; }
  micro(x,y,z){ const c=this.chunkAt(x,z); return c?c.mic.get((x&15)+(z&15)*16+y*256):null; }
  light(x,y,z){ if(y>=CH) return 240; if(y<0) return 0; const c=this.chunkAt(x,z); return c?c.L[(x&15)+(z&15)*16+y*256]:240; }
  loaded(x,z){ return !!this.chunkAt(x,z); }
  water(x,y,z){ return isWater(this.id(x,y,z),this.meta(x,y,z)); }
  // ---- chunk loading
  load(cx,cz){ const k=ck(cx,cz); if(this.chunks.has(k)) return; const g=this.gen.chunk(cx,cz), c={cx,cz,B:g.B,M:g.M,mic:g.mic,L:new Uint8Array(256*CH),dirty:255,biome:g.biome,meshes:[]};
    const ed=this.edits.get(k); if(ed) for(const [i,e] of ed){ c.B[i]=e[0]; c.M[i]=e[1]; if(e[2]) c.mic.set(i,e[2]); else c.mic.delete(i); }
    this.chunks.set(k,c); this.lk=-1; const ox=cx*16,oz=cz*16;
    for(const [x,y,z,t] of g.te){ const key=pk(ox+x,y,oz+z); if(!this.te.has(key)&&c.B[x+z*16+y*256]===ID[t.type]) this.te.set(key,{...t}); }
    for(let i=0;i<c.B.length;i++){ const b=c.B[i]; if(b>255&&blocks[b].ticks) this.active.set(pk(ox+(i&15),i>>8,oz+(i>>4&15)),b); }
    this.lightChunk(c); for(let dx=-1;dx<2;dx++)for(let dz=-1;dz<2;dz++){ const n=this.chunks.get(ck(cx+dx,cz+dz)); if(n) n.dirty=255; }
    if(!this.visited) this.visited=new Set(); if(!this.visited.has(k)){ this.visited.add(k); for(const m of g.mobs) this.hooks.mob(...m); } return c; }
  unload(cx,cz){ const k=ck(cx,cz), c=this.chunks.get(k); if(!c) return; this.chunks.delete(k); this.lk=-1; for(const [p] of this.active){ const [x,,z]=p.split(','); if(x>>4===cx&&z>>4===cz) this.active.delete(p); } this.powerDirty=true; return c; }
  // ---- light: high nibble sky, low nibble block
  opac(id,m){ return OPAQUE[id]?15:(id===ID.water||id===MICRO&&(m&1)||blocks[id]?.leaves)?2:1; }
  emission(id,m,a){ if(id===MICRO) return a?info(a).light:0; const b=blocks[id]; return b&&b.lightOf?b.lightOf(m):LOF[id]; }
  lightChunk(c){ const {B,L,M}=c, H=new Int16Array(256), q=[[],[]], ox=c.cx*16,oz=c.cz*16;
    for(let i=0;i<256;i++){ let y=CH-1; for(;y>=0;y--){ const j=i+y*256,id=B[j]; if(OPAQUE[id]||id===ID.water||(id===MICRO)) break; L[j]=240; } H[i]=y; if(y>=0&&B[i+y*256]===MICRO) {const j=i+y*256;L[j]=(M[j]&1)?208:240; if(!info(c.mic.get(j)).seal||M[j]&1) H[i]=y, q[0].push(ox+(i&15),y,oz+(i>>4)); } }
    for(let i=0;i<256;i++){ const x=i&15,z=i>>4; let mx=H[i]+1; for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){ const X=x+a,Z=z+b; if(X>=0&&Z>=0&&X<16&&Z<16) mx=Math.max(mx,H[X+Z*16]); } for(let y=H[i]+1;y<=Math.min(mx,CH-1);y++) q[0].push(ox+x,y,oz+z); }
    for(let i=0;i<B.length;i++){ const id=B[i]; if(!id) continue; const e=this.emission(id,M[i],id===MICRO?c.mic.get(i):null); if(e){ L[i]=(L[i]&240)|e; q[1].push(ox+(i&15),i>>8,oz+(i>>4&15)); } }
    for(let k=0;k<16;k++) for(const [x,z] of [[ox-1,oz+k],[ox+16,oz+k],[ox+k,oz-1],[ox+k,oz+16]]) if(this.loaded(x,z)) for(let y=0;y<CH;y++){ const l=this.light(x,y,z); if(l>>4>1) q[0].push(x,y,z); if((l&15)>1) q[1].push(x,y,z); }
    this.flood(q[0],0); this.flood(q[1],1); }
  flood(q,ch){ const sh=ch?0:4, keep=ch?240:15; for(let h=0;h<q.length;h+=3){ const x=q[h],y=q[h+1],z=q[h+2], l=(this.light(x,y,z)>>sh)&15; if(l<2) continue; const sid=this.id(x,y,z), sealS=sid===MICRO&&info(this.micro(x,y,z)).seal;
      for(let d=0;d<6;d++){ const X=x+DIRS[d][0],Y=y+DIRS[d][1],Z=z+DIRS[d][2]; if(Y<0||Y>=CH) continue; const c=this.chunkAt(X,Z); if(!c) continue; const i=(X&15)+(Z&15)*16+Y*256,id=c.B[i]; if(OPAQUE[id]) continue;
        if(d===D&&sealS) continue; if(d===U&&id===MICRO&&info(c.mic.get(i)).seal) continue;
        let v=l-this.opac(id,c.M[i]); if(!ch&&d===D&&l===15&&(id===0||id===MICRO&&!(c.M[i]&1)||id>255&&id!==ID.water)) v=15; const cur=(c.L[i]>>sh)&15; if(v>cur){ c.L[i]=(c.L[i]&keep)|(v<<sh); this.dirtyAt(X,Y,Z,c); q.push(X,Y,Z); } } } }
  relight(x,y,z,oldE){ for(let ch=0;ch<2;ch++){ const sh=ch?0:4,keep=ch?240:15, c=this.chunkAt(x,z), i=(x&15)+(z&15)*16+y*256, rem=[], add=[]; const l0=(c.L[i]>>sh)&15; c.L[i]&=keep; if(l0) rem.push(x,y,z,l0);
      for(let h=0;h<rem.length;h+=4){ const a=rem[h],b=rem[h+1],e=rem[h+2],l=rem[h+3]; for(let d=0;d<6;d++){ const X=a+DIRS[d][0],Y=b+DIRS[d][1],Z=e+DIRS[d][2]; if(Y<0||Y>=CH) continue; const n=this.chunkAt(X,Z); if(!n) continue; const j=(X&15)+(Z&15)*16+Y*256, v=(n.L[j]>>sh)&15; if(!v) continue; if(v<l||(!ch&&d===D&&l===15&&v===15)){ n.L[j]&=keep; this.dirtyAt(X,Y,Z,n); rem.push(X,Y,Z,v); const em=ch?this.emission(n.B[j],n.M[j],n.mic.get(j)):0; if(em){ n.L[j]|=em; add.push(X,Y,Z); } } else add.push(X,Y,Z); } }
      const id=c.B[i]; if(ch){ const e=this.emission(id,c.M[i],c.mic.get(i)); if(e){ c.L[i]|=e; add.push(x,y,z); } } else if(y===CH-1&&!OPAQUE[id]){ c.L[i]|=240; add.push(x,y,z); }
      for(const [a,b,e] of DIRS) if(y+b<CH&&y+b>=0) add.push(x+a,y+b,z+e); this.flood(add,ch); } this.dirtyAt(x,y,z); }
  dirtyAt(x,y,z,c=this.chunkAt(x,z)){ if(!c) return; const s=y>>4; const e=this.reach||0; let m=1<<s; if((y&15)<=e&&s) m|=1<<(s-1); if((y&15)>=15-e&&s<7) m|=2<<s; c.dirty|=m; const X=x&15,Z=z&15; if(X>e&&X<15-e&&Z>e&&Z<15-e) return;
    for(let a=-1;a<2;a++)for(let b=-1;b<2;b++) if((a||b)&&(a===0||a<0&&X<=e||a>0&&X>=15-e)&&(b===0||b<0&&Z<=e||b>0&&Z>=15-e)){ const n=this.chunks.get(ck(c.cx+a,c.cz+b)); if(n) n.dirty|=m; } }
  // ---- editing
  set(x,y,z,id,meta=0,micro=null,quiet=false){ if(y<0||y>=CH) return false; const c=this.chunkAt(x,z); if(!c) return false; const i=(x&15)+(z&15)*16+y*256, old=c.B[i], om=c.M[i], oa=c.mic.get(i); if(old===id&&om===meta&&oa===(micro||undefined)) return false;
    c.B[i]=id; c.M[i]=meta; if(micro) c.mic.set(i,micro); else c.mic.delete(i);
    const k=ck(c.cx,c.cz); let e=this.edits.get(k); if(!e) this.edits.set(k,e=new Map()); e.set(i,[id,meta,micro]);
    const key=pk(x,y,z), nb=blocks[id], ob=blocks[old]; if(ob.ticks&&old!==id) this.active.delete(key); if(nb.ticks) this.active.set(key,id);
    if(old!==id){ if(this.te.has(key)&&!(ob.te&&nb.te&&ob.key===nb.key)) { this.te.delete(key); } if(ob.machine||nb.machine||ob.cable||nb.cable||ob.use||nb.use||nb.gen||ob.gen) this.powerDirty=true; }
    if(OPAQUE[old]!==OPAQUE[id]||old===MICRO||id===MICRO||this.opac(old,om)!==this.opac(id,meta)||this.emission(old,om,oa)!==this.emission(id,meta,micro)) this.relight(x,y,z); else this.dirtyAt(x,y,z);
    this.hooks.changed?.(x,y,z,id,meta,micro,quiet); if(this.remote) return true; if(!this.fading&&(old===MICRO||id!==old&&ob.solid)&&!OPAQUE[id]&&this.loose.length<400) this.loose.push([x,y,z]);
    if(!quiet){ this.notify(x,y,z); if(this.logic&&(EMITS.test(nb.key)||EMITS.test(ob.key))) this.logic.ring(x,y,z); } return true; }
  // Apply a change that came from another player: no local simulation, and it works for chunks not loaded yet.
  receive(x,y,z,id,meta,micro){ if(this.loaded(x,z)){ const h=this.hooks.changed; this.hooks.changed=null; this.set(x,y,z,id,meta,micro,true); this.hooks.changed=h; } else { const k=ck(x>>4,z>>4); let e=this.edits.get(k); if(!e) this.edits.set(k,e=new Map()); e.set((x&15)+(z&15)*16+y*256,[id,meta,micro]); } }
  setMicro(x,y,z,a){ const n=normalise(a), m=this.id(x,y,z)===MICRO?this.meta(x,y,z)&1:this.water(x,y,z)?1:0; if(n.id===0) return this.set(x,y,z,m?ID.water:0); return this.set(x,y,z,n.id,n.micro?m:0,n.micro); }
  cellVoxels(x,y,z){ const id=this.id(x,y,z); if(id===MICRO) return this.micro(x,y,z); if(isMat(id)) return new Uint8Array(512).fill(id); return null; }
  voxel(X,Y,Z){ const x=X>>3,y=Y>>3,z=Z>>3,id=this.id(x,y,z); if(id===MICRO) return this.micro(x,y,z)[mi(X&7,Y&7,Z&7)]; return isMat(id)?id:id>255&&blocks[id].solid?id:0; }
  notify(x,y,z){ if(this.remote) return; this.queue.push(x,y,z,-1); for(let d=0;d<6;d++) this.queue.push(x+DIRS[d][0],y+DIRS[d][1],z+DIRS[d][2],OPP[d]); if(!this.busy) this.flush(); }
  flush(){ this.busy=true; let n=0; while(this.queue.length&&n++<20000){ const [x,y,z,f]=this.queue.splice(0,4); this.update(x,y,z,f); } if(n>=20000) this.queue.length=0; this.busy=false; }
  schedule(x,y,z,delay,force){ if(this.remote){ this.hooks.op?.(['t',x,y,z,delay]); return; } const k=pk(x,y,z); if(this.schedKeys.has(k)&&!force) return; this.schedKeys.add(k); const t=this.tick+Math.max(1,delay); let l=this.sched.get(t); if(!l) this.sched.set(t,l=[]); l.push([x,y,z]); }
  canStand(x,y,z,d=D){ const id=this.id(x+DIRS[d][0],y+DIRS[d][1],z+DIRS[d][2]); if(id===MICRO) return true; const b=blocks[id]; return b.solid&&(b.render==='cube'||b.render==='state'||d===D||b.opaque); }
  // ---- leaves and grass with nothing left to hold them wither away
  // Leaves hold within 6 cells of anything solid. Grass, and leaves placed by hand (meta 2), only need to be joined to something at any distance.
  foliage(x,y,z){ const id=this.id(x,y,z); if(!id) return 0; if(id!==MICRO) return SOFT[id]; const a=this.micro(x,y,z); let k=0; for(let i=0;i<512;i++) if(a[i]){ if(!SOFT[a[i]]) return 0; k|=SOFT[a[i]]; } return k&2?2:k; } // 0 no, 1 leaves, 2 with grass
  holds(x,y,z){ const id=this.id(x,y,z),b=blocks[id]; return !this.loaded(x,z)||id===MICRO||id>0&&!b.fluid&&b.solid; }
  touches(x,y,z,d){ const [a,b,c]=DIRS[d],X=x+a,Y=y+b,Z=z+c,A=this.id(x,y,z)===MICRO?this.micro(x,y,z):null,B=this.id(X,Y,Z)===MICRO?this.micro(X,Y,Z):null; if(!A&&!B) return true; for(let p=0;p<8;p++)for(let q=0;q<8;q++){ const i=a?mi(a>0?7:0,p,q):b?mi(p,b>0?7:0,q):mi(p,q,c>0?7:0),j=a?mi(a>0?0:7,p,q):b?mi(p,b>0?0:7,q):mi(p,q,c>0?0:7); if((!A||A[i])&&(!B||B[j])) return true; } return false; }
  // Is this cell joined to something firm? Walks through foliage, at most `far` cells deep; a very large body counts as held.
  held(x,y,z,far,ok){ const seen=new Set([pk(x,y,z)]); let q=[[x,y,z]]; for(let n=0;q.length&&n<far;n++){ const nx=[]; for(const [a,b,c] of q) for(let d=0;d<6;d++){ const X=a+DIRS[d][0],Y=b+DIRS[d][1],Z=c+DIRS[d][2],k=pk(X,Y,Z); if(seen.has(k)||!this.holds(X,Y,Z)||!this.touches(a,b,c,d)) continue; if(!this.loaded(X,Z)||!this.foliage(X,Y,Z)||ok.has(k)&&far>99) return true; seen.add(k); nx.push([X,Y,Z]); } if(seen.size>1500) return true; q=nx; } return false; }
  sweep(){ if(!this.loose.length) return; const [x,y,z]=this.loose[0],N=7,near=[],dist=new Map(); this.loose=this.loose.filter(p=>Math.max(Math.abs(p[0]-x),Math.abs(p[1]-y),Math.abs(p[2]-z))>1); let any=false;
    for(let b=y-N;b<=y+N&&!any;b++)for(let c=z-N;c<=z+N&&!any;c++)for(let a=x-N;a<=x+N;a++){ const i=this.id(a,b,c); if(i&&(i===MICRO||SOFT[i])&&this.foliage(a,b,c)){ any=true; break; } } if(!any) return;
    // distance to the nearest firm thing, spreading outwards from all of them at once
    const R=N+6,W=2*R+1,kind=new Int8Array(W*W*W).fill(-1),at=(a,b,c)=>(a-x+R)+(c-z+R)*W+(b-y+R)*W*W,inside=(a,b,c)=>Math.abs(a-x)<=R&&Math.abs(b-y)<=R&&Math.abs(c-z)<=R,K=(a,b,c)=>{ if(!inside(a,b,c)) return 0; const i=at(a,b,c); return kind[i]<0?kind[i]=this.foliage(a,b,c):kind[i]; };
    let q=[]; const D=new Uint8Array(W*W*W); for(let b=y-R;b<=y+R;b++)for(let c=z-R;c<=z+R;c++)for(let a=x-R;a<=x+R;a++) if(K(a,b,c)){ for(let d=0;d<6;d++){ const X=a+DIRS[d][0],Y=b+DIRS[d][1],Z=c+DIRS[d][2]; if(!(inside(X,Y,Z)?K(X,Y,Z):this.foliage(X,Y,Z))&&this.holds(X,Y,Z)&&this.touches(a,b,c,d)){ D[at(a,b,c)]=1; q.push([a,b,c]); break; } } }
    for(let n=2;n<=6&&q.length;n++){ const nx=[]; for(const [a,b,c] of q) for(let d=0;d<6;d++){ const X=a+DIRS[d][0],Y=b+DIRS[d][1],Z=c+DIRS[d][2]; if(!K(X,Y,Z)||D[at(X,Y,Z)]||!this.touches(a,b,c,d)) continue; D[at(X,Y,Z)]=n; nx.push([X,Y,Z]); } q=nx; }
    const ok=new Set(); for(let b=y-N;b<=y+N;b++)for(let c=z-N;c<=z+N;c++)for(let a=x-N;a<=x+N;a++){ const k=K(a,b,c); if(!k||D[at(a,b,c)]||this.wilt.has(pk(a,b,c))) continue; if(k===2||this.meta(a,b,c)&2){ if(this.held(a,b,c,999,ok)){ ok.add(pk(a,b,c)); continue; } } this.wilt.set(pk(a,b,c),this.tick+8+(Math.random()*90|0)); } }
  wither(){ for(const [k,t] of this.wilt) if(t<=this.tick){ this.wilt.delete(k); const [x,y,z]=k.split(',').map(Number),kind=this.foliage(x,y,z); if(!kind) continue; const id=this.id(x,y,z),m=id===MICRO?dominant(this.micro(x,y,z)):id,w=blocks[m].leaves; const far=kind===2||this.meta(x,y,z)&2; this.fading=true; this.set(x,y,z,id===MICRO&&this.meta(x,y,z)&1?ID.water:0); this.fading=false; if(far) this.loose.push([x,y,z]); this.hooks.wilt?.(x,y,z,m); if(w&&Math.random()<.05) this.hooks.drop(x+.5,y+.3,z+.5,{k:Math.random()<.4?'apple':w+'_sapling',n:1}); } }
  update(x,y,z,from){ const id=this.id(x,y,z); if(!id) return; const b=blocks[id], m=this.meta(x,y,z);
    if(b.fluid){ this.schedule(x,y,z,b.fluid==='water'?5:15); return; }
    if(b.falls&&y>0){ const u=this.id(x,y-1,z); if(u===0||blocks[u].fluid||blocks[u].replace){ this.schedule(x,y,z,3); } }
    if(b.attach&&!this.canStand(x,y,z,m&7)||(b.floor||b.crop||(b.plant&&!b.stack))&&!this.canStand(x,y,z)||b.stack&&!(this.id(x,y-1,z)===id||this.canStand(x,y,z))){ this.breakBlock(x,y,z); return; }
    if((b.plant||b.crop)&&from===D&&!b.stack&&this.id(x,y-1,z)===MICRO&&!info(this.micro(x,y-1,z)).top){ this.breakBlock(x,y,z); return; } // the ground under the stem was cut away
    if(b.crop&&this.id(x,y-1,z)!==ID.farmland&&b.crop!=='underwart'&&from===D&&!this.cellVoxels(x,y-1,z)){ this.breakBlock(x,y,z); return; }
    if(b.door){ const other=y+(m&8?-1:1); if(this.id(x,other,z)!==id){ this.set(x,y,z,0); return; } }
    if(b.bed){ const f=m&3,d=DIRS[(m&8)?f:(f+2)%4]; }
    this.logic?.neighbour(x,y,z,id,m,from); }
  dropsOf(id){ const b=blocks[id]; if(b.salvage) return b.salvage; if(b.drop===null) return []; if(b.chance&&this.rand()>b.chance) return []; return [[b.drop||b.item||b.key,b.dropN||1]]; }
  breakBlock(x,y,z,drop=true){ const id=this.id(x,y,z),b=blocks[id],m=this.meta(x,y,z); if(!id||b.fluid) return; if(this.remote){ this.hooks.op?.(['b',x,y,z,id,drop?1:0]); this.receive(x,y,z,0,0,null); return; } const te=this.te.get(pk(x,y,z)); if(te?.slots) for(const s of te.slots) if(s) this.hooks.drop(x+.5,y+.5,z+.5,s);
    if(b.key==='piston_head'){ const f=m&7,d=DIRS[f]; const bx=x-d[0],by=y-d[1],bz=z-d[2]; if(/piston$/.test(blocks[this.id(bx,by,bz)].key)) { this.set(x,y,z,0,0,null,true); this.breakBlock(bx,by,bz,drop); return; } }
    this.set(x,y,z,this.waterNear(x,y,z)&&!b.solid?0:0); if(/piston$/.test(b.key)&&(m&8)){ const d=DIRS[m&7]; if(this.id(x+d[0],y+d[1],z+d[2])===ID.piston_head) this.set(x+d[0],y+d[1],z+d[2],0); }
    if(b.bed) for(let d=0;d<4;d++){ const X=x+DIRS[d][0],Z=z+DIRS[d][2]; if(this.id(X,y,Z)===id&&(this.meta(X,y,Z)&3)===(m&3)&&(this.meta(X,y,Z)&8)!==(m&8)) {this.set(X,y,Z,0);break;} }
    if(drop) { if(b.crop){ const ripe=(m&3)===3; this.hooks.drop(x+.5,y+.3,z+.5,{k:b.crop,n:ripe?1+(this.rand()*3|0):b.crop===b.seed?1:0}); if(b.crop!==b.seed) this.hooks.drop(x+.5,y+.3,z+.5,{k:b.seed,n:1+(ripe?this.rand()*2|0:0)}); } else for(const [k,n] of this.dropsOf(id)) this.hooks.drop(x+.5,y+.3,z+.5,{k,n}); } }
  waterNear(){ return false; }
  // ---- fluids
  fluidTick(x,y,z,id,m){ const kind=blocks[id].fluid, step=kind==='lava'?2:1, me=ID[kind];
    if(kind==='lava') for(const [a,b,c] of DIRS) if(b>=0&&this.water(x+a,y+b,z+c)){ this.set(x,y,z,m===0?ID.obsidian:ID.cobblestone); this.hooks.sound('fizz',x,y,z); return; }
    if(m!==0){ let want=99, src=0; if(this.id(x,y+1,z)===me) want=8; else for(let d=0;d<4;d++){ const X=x+DIRS[d][0],Z=z+DIRS[d][2]; if(this.id(X,y,Z)===me){ const v=this.meta(X,y,Z); if(v===0) src++; want=Math.min(want,(v===8?0:v)+step); } else if(kind==='water'&&this.water(X,y,Z)){ src++; want=1; } }
      if(kind==='water'&&src>=2&&(this.canStand(x,y,z)||this.id(x,y-1,z)===me&&this.meta(x,y-1,z)===0)) want=0; if(want>8||want===8&&this.id(x,y+1,z)!==me){ this.set(x,y,z,0); return; } if(want!==m){ this.set(x,y,z,me,want); m=want; } }
    const flowInto=(X,Y,Z,lv)=>{ if(!this.loaded(X,Z)||Y<0) return false; const t=this.id(X,Y,Z),b=blocks[t]; if(t===me){ const v=this.meta(X,Y,Z); if(v!==0&&(lv===8?v!==8:v!==8&&v>lv)) this.set(X,Y,Z,me,lv); return true; } if(b.fluid){ if(kind==='water') this.schedule(X,Y,Z,1); return false; } if(t===0||(!b.solid&&t!==MICRO&&!b.rail)){ if(t) this.breakBlock(X,Y,Z); this.set(X,Y,Z,me,lv); return true; } return false; };
    if(flowInto(x,y-1,z,8)&&m!==0) return; const lv=(m===8?0:m)+step; if(lv<8) for(let d=0;d<4;d++) flowInto(x+DIRS[d][0],y,z+DIRS[d][2],lv); }
  // ---- main tick, 20 per second
  step(px=0,pz=0,more=[]){ this.tick++; this.time++; if(this.time>=24000){ this.time=0; this.day++; } if(this.remote) return; const l=this.sched.get(this.tick); if(l){ this.sched.delete(this.tick); for(const [x,y,z] of l) this.schedKeys.delete(pk(x,y,z)); for(const [x,y,z] of l){ if(!this.loaded(x,z)) continue; const id=this.id(x,y,z),m=this.meta(x,y,z),b=blocks[id]; if(b.fluid) this.fluidTick(x,y,z,id,m); else if(b.falls) this.fall(x,y,z,id,m); else this.logic?.scheduled(x,y,z,id,m); } }
    this.logic?.tick(); if(this.tick%5===0){ this.sweep(); this.wither(); } for(const [X,Z] of [[px,pz],...more]) this.randomAround(X>>4,Z>>4); }
  randomAround(pcx,pcz){ for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++){ const c=this.chunks.get(ck(pcx+a,pcz+b)); if(!c) continue; for(let i=0;i<10;i++){ const j=Math.random()*c.B.length|0; if(c.B[j]) this.random((c.cx<<4)+(j&15),j>>8,(c.cz<<4)+(j>>4&15),c.B[j],c.M[j]); } } }
  fall(x,y,z,id,m){ let Y=y; while(Y>0){ const t=this.id(x,Y-1,z); if(t===0||blocks[t].fluid||blocks[t].replace) Y--; else break; } if(Y===y) return; this.set(x,y,z,0); this.set(x,Y,z,id,m); this.hooks.sound('place',x,Y,z); }
  random(x,y,z,id,m){ const b=blocks[id]; if((b.leaves||id===MICRO)&&!this.loose.length&&this.edits.has(ck(x>>4,z>>4))&&this.foliage(x,y,z)&&!this.held(x,y,z,6,NONE)) this.loose.push([x,y,z]); // left hanging in an older world if(b.crop){ if((m&3)<3&&Math.random()<(this.meta(x,y-1,z)&1||b.crop==='underwart'?.5:.2)) this.set(x,y,z,id,m+1); }
    else if(b.sapling&&Math.random()<.35) this.growTree(x,y,z,b.sapling);
    else if(id===ID.farmland){ let w=0; for(let a=-4;a<5&&!w;a++)for(let c=-4;c<5&&!w;c++) if(this.water(x+a,y,z+c)||this.water(x+a,y+1,z+c)) w=1; if(w!==(m&1)) this.set(x,y,z,id,w); }
    else if(id===ID.dirt&&!OPAQUE[this.id(x,y+1,z)]&&!this.water(x,y+1,z)&&this.light(x,y+1,z)>=144){ for(let i=0;i<4;i++){ const g=this.id(x-1+Math.random()*3|0,y-1+Math.random()*3|0,z-1+Math.random()*3|0); if(g===ID.grass){ this.set(x,y,z,ID.grass); break; } } }
    else if(id===ID.grass&&OPAQUE[this.id(x,y+1,z)]) this.set(x,y,z,ID.dirt);
    else if((id===ID.sugar_cane||id===ID.cactus)&&this.id(x,y+1,z)===0&&this.id(x,y-2,z)!==id&&Math.random()<.4) this.set(x,y+1,z,id); 
    else if(id===ID.ice&&(this.light(x,y,z)&15)>11) this.set(x,y,z,ID.water); }
  growTree(x,y,z,w){ this.set(x,y,z,0); for(const [dx,dy,dz,id,ar] of makeTree(w,Math.random()*1e6|0)){  const X=x+dx,Y=y+dy,Z=z+dz,c=this.id(X,Y,Z); if(c===0||blocks[c].replace) this.set(X,Y,Z,id,0,ar,true); else if(c===MICRO&&ar){ const o=this.micro(X,Y,Z).slice(); for(let i=0;i<512;i++) if(!o[i]) o[i]=ar[i]; this.setMicro(X,Y,Z,o); } } }
  morning(){ if(this.time>1000) this.day++; this.time=200; } // after a night's sleep
  daylight(){ const t=this.time/24000*Math.PI*2; return Math.max(0,Math.min(1,Math.sin(t)*2.2+.35)); } // time 0 = sunrise, 6000 = noon
  // ---- queries
  boxes(x,y,z,id=this.id(x,y,z)){ const b=blocks[id]; if(b.render==='cube'||b.render==='state') return [[0,0,0,16,b.tall?b.tall*16:16,16]]; if(b.render==='cross'||b.render==='crop') return [[3,0,3,13,b.render==='crop'?6:12,13]]; if(!b.model) return []; return b.model(this.meta(x,y,z),(a,c,d)=>this.id(x+a,y+c,z+d)); }
  collide(x0,y0,z0,x1,y1,z1){ for(let y=Math.floor(y0)-1;y<=Math.floor(y1-1e-6);y++)for(let z=Math.floor(z0);z<=Math.floor(z1-1e-6);z++)for(let x=Math.floor(x0);x<=Math.floor(x1-1e-6);x++){ const id=this.id(x,y,z); if(!id){ if(!this.loaded(x,z)) return true; continue; } const b=blocks[id]; if(!b.solid) continue;
      if(id===MICRO){ if(y+1<=y0) continue; const a=this.micro(x,y,z); const f=(v,o)=>Math.max(0,Math.floor((v-o)*8+1e-6)), g=(v,o)=>Math.min(7,Math.ceil((v-o)*8-1e-6)-1); const X1=g(x1,x),Y1=g(y1,y),Z1=g(z1,z); for(let Y=f(y0,y);Y<=Y1;Y++)for(let Z=f(z0,z);Z<=Z1;Z++)for(let X=f(x0,x);X<=X1;X++) if(a[mi(X,Y,Z)]) return true; }
      else if(b.render!=='model'){ if(y+1>y0) return true; } else if(b.gate&&(this.meta(x,y,z)&4)) continue; else for(const q of this.boxes(x,y,z,id)){ const top=b.fence?24:q[4]; if(x+q[0]/16<x1&&x+q[3]/16>x0&&z+q[2]/16<z1&&z+q[5]/16>z0&&y+q[1]/16<y1&&y+top/16>y0) return true; } } return false; }
  raycast(ox,oy,oz,dx,dy,dz,max=6,fluid=false){ let x=Math.floor(ox),y=Math.floor(oy),z=Math.floor(oz); const sx=Math.sign(dx),sy=Math.sign(dy),sz=Math.sign(dz), ix=Math.abs(1/dx),iy=Math.abs(1/dy),iz=Math.abs(1/dz); let tx=dx?(sx>0?x+1-ox:ox-x)*ix:1e9,ty=dy?(sy>0?y+1-oy:oy-y)*iy:1e9,tz=dz?(sz>0?z+1-oz:oz-z)*iz:1e9,t=0,n=[0,0,0];
    for(let i=0;i<max*3+3;i++){ const id=this.id(x,y,z),b=blocks[id]; if(id&&(!b.fluid||fluid&&this.meta(x,y,z)===0)){ let h=null;
        if(b.render==='cube'||b.render==='state'||b.fluid) h={t,n}; else if(id===MICRO) h=this.rayMicro(this.micro(x,y,z),ox-x,oy-y,oz-z,dx,dy,dz,t,n); else for(const q of this.boxes(x,y,z,id)){ const r=rayBox(ox-x,oy-y,oz-z,dx,dy,dz,q); if(r&&(!h||r.t<h.t)) h=r; }
        if(h&&h.t<=max) return {x,y,z,id,t:h.t,n:h.n,p:[ox+dx*h.t,oy+dy*h.t,oz+dz*h.t]}; }
      if(tx<ty&&tx<tz){t=tx;tx+=ix;x+=sx;n=[-sx,0,0];} else if(ty<tz){t=ty;ty+=iy;y+=sy;n=[0,-sy,0];} else {t=tz;tz+=iz;z+=sz;n=[0,0,-sz];} if(t>max) return null; } return null; }
  rayMicro(a,ox,oy,oz,dx,dy,dz,t,n){ const e=t+1e-5; let X=Math.min(7,Math.max(0,Math.floor((ox+dx*e)*8))),Y=Math.min(7,Math.max(0,Math.floor((oy+dy*e)*8))),Z=Math.min(7,Math.max(0,Math.floor((oz+dz*e)*8))); const s=[Math.sign(dx),Math.sign(dy),Math.sign(dz)], nx=(v,o,d,q)=>d?((v+(q>0?1:0))/8-o)/d:1e9;
    for(let i=0;i<26;i++){ if(a[mi(X,Y,Z)]) return {t,n}; const tx=nx(X,ox,dx,s[0]),ty=nx(Y,oy,dy,s[1]),tz=nx(Z,oz,dz,s[2]); if(tx<ty&&tx<tz){X+=s[0];t=tx;n=[-s[0],0,0];} else if(ty<tz){Y+=s[1];t=ty;n=[0,-s[1],0];} else {Z+=s[2];t=tz;n=[0,0,-s[2]];} if((X|Y|Z)&~7) return null; } return null; }
  // Blast: carves a rough sphere out of the voxels, so craters are round and ragged.
  blast(cx,cy,cz,r){ const R=Math.ceil(r)+1; const hit=[]; for(let y=Math.floor(cy)-R;y<=cy+R;y++)for(let z=Math.floor(cz)-R;z<=cz+R;z++)for(let x=Math.floor(cx)-R;x<=cx+R;x++){ const id=this.id(x,y,z); if(!id) continue; const b=blocks[id], d=Math.hypot(x+.5-cx,y+.5-cy,z+.5-cz); if(d>r+.9||b.fluid||b.hard===Infinity||(b.blast||0)>=100) continue; hit.push([x,y,z,d]); }
    for(const [x,y,z,d] of hit){ const id=this.id(x,y,z); if(!id) continue; if(id===ID.tnt){ this.set(x,y,z,0); this.hooks.tnt?.(x,y,z,10+Math.random()*20|0); continue; } if(this.water(x,y,z)) continue; const vox=this.cellVoxels(x,y,z); if(!vox){ if(d<r+.3) this.breakBlock(x,y,z,Math.random()<.5); continue; }
      const o=vox.slice(); let left=0; for(let Y=0;Y<4;Y++)for(let Z=0;Z<4;Z++)for(let X=0;X<4;X++){ const q=Math.hypot(x+(X+.5)/4-cx,y+(Y+.5)/4-cy,z+(Z+.5)/4-cz); for(let k=0;k<8;k++){ const i=mi(X*2+(k&1),Y*2+(k>>1&1),Z*2+(k>>2)); if(q<r-Math.random()*.0-((X*7+Y*3+Z*5+x+z)%4)*.13&&(blocks[o[i]]?.blast||0)<100) o[i]=0; if(o[i]) left++; } }
      if(!left&&Math.random()<.25) for(const [k,n] of this.dropsOf(dominant(vox))) this.hooks.drop(x+.5,y+.5,z+.5,{k,n:1}); this.setMicro(x,y,z,o); } }
}
export function rayBox(ox,oy,oz,dx,dy,dz,q){ let t0=-1e9,t1=1e9,n=null; const o=[ox,oy,oz],d=[dx,dy,dz]; for(let i=0;i<3;i++){ const a=q[i]/16,b=q[i+3]/16; if(Math.abs(d[i])<1e-9){ if(o[i]<a||o[i]>b) return null; continue; } let u=(a-o[i])/d[i],v=(b-o[i])/d[i],s=-1; if(u>v){[u,v]=[v,u];s=1;} if(u>t0){t0=u;n=[0,0,0];n[i]=s;} if(v<t1)t1=v; } return t0<=t1&&t0>=0?{t:t0,n}:null; }
