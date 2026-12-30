// Magical Dust (signals) and machines (power grid). Runs without a browser.
import {blocks,ID,DIRS,OPP,OPAQUE,MICRO,U,D,isMat} from './blocks.js';
import {pk} from './world.js';
import {items,MACHINES,FUELS,PRINTS,LOOT} from './items.js';
const {dust_wire:WIRE,dust_torch:TORCH,repeater:REP,comparator:COMP,dust_block:DBLOCK,observer:OBS,lever:LEVER}=ID;
export const NOCON=new Set([DBLOCK,ID.piston,ID.sticky_piston,ID.piston_head,OBS,ID.glowstone,ID.tnt,ID.sea_lantern]);
const w_remote=l=>l.w.remote;
const conductor=id=>OPAQUE[id]&&!NOCON.has(id);
export const newTE=id=>{ const b=blocks[id],t={type:b.key}; if(b.te) t.slots=Array(b.te).fill(null); if(b.machine) t.prog=0; if(b.battery) t.charge=0; return t; };
export class Logic{
  constructor(w){ this.w=w; w.logic=this; this.nets=[]; this.anyDust=0; }
  te(x,y,z){ const k=pk(x,y,z); let t=this.w.te.get(k); const id=this.w.id(x,y,z),b=blocks[id]; if(!t&&(b.te||b.machine||b.battery)){ t=newTE(id); this.w.te.set(k,t); }
    if(w_remote(this)&&t?.loot) delete t.loot;
    if(t?.loot){ const l=LOOT[t.loot]; t.slots=Array(b.te||27).fill(null); for(const [k2,n,p] of l) if(this.w.rand()<p) t.slots[this.w.rand()*t.slots.length|0]={k:k2,n:1+(this.w.rand()*n|0)}; delete t.loot; } if(t&&b.te&&!t.slots) t.slots=Array(b.te).fill(null); return t; }
  // weak power a cell gives its neighbour in direction d
  emit(x,y,z,d){ const w=this.w,id=w.id(x,y,z); if(id<256&&id!==DBLOCK) return 0; const m=w.meta(x,y,z);
    switch(id){ case DBLOCK: return 15; case TORCH: return (m&8)&&d!==(m&7)?15:0; case LEVER: case ID.stone_button: case ID.wood_button: case ID.tripwire_hook: return m&8?15:0;
      case ID.stone_plate: case ID.wood_plate: case ID.light_plate: case ID.heavy_plate: return m&15; case ID.detector_rail: return m&16?15:0; case ID.daylight_sensor: return m&15;
      case REP: return (m&16)&&d===(m&3)?15:0; case COMP: return d===(m&3)?(m>>8)&15:0; case OBS: return (m&8)&&d===OPP[m&7]?15:0; case ID.trapped_chest: return m&8?15:0;
      case WIRE: { const l=m&15; if(!l||d===U) return 0; if(d===D) return l; const c=this.conn(x,y,z),n=c.filter(Boolean).length; return c[d]||n===0||(n===1&&c[OPP[d]])?l:0; } } return 0; }
  strong(x,y,z,d){ const w=this.w,id=w.id(x,y,z); if(id<256) return 0; const m=w.meta(x,y,z);
    switch(id){ case TORCH: return d===U&&(m&8)?15:0; case LEVER: case ID.stone_button: case ID.wood_button: case ID.tripwire_hook: return (m&8)&&d===(m&7)?15:0;
      case ID.stone_plate: case ID.wood_plate: case ID.light_plate: case ID.heavy_plate: return d===D?m&15:0; case ID.detector_rail: return d===D&&(m&16)?15:0; case REP: case COMP: case OBS: return this.emit(x,y,z,d); } return 0; }
  into(x,y,z,wire){ let p=0; for(let d=0;d<6;d++){ const a=x+DIRS[d][0],b=y+DIRS[d][1],c=z+DIRS[d][2]; p=Math.max(p,this.strong(a,b,c,OPP[d])); if(wire&&this.w.id(a,b,c)===WIRE) p=Math.max(p,this.emit(a,b,c,OPP[d])); if(p===15) break; } return p; }
  from(x,y,z,d,wire=true){ const a=x+DIRS[d][0],b=y+DIRS[d][1],c=z+DIRS[d][2],id=this.w.id(a,b,c); if(!wire&&id===WIRE) return 0; let p=this.emit(a,b,c,OPP[d]); if(p<15&&conductor(id)) p=Math.max(p,this.into(a,b,c,wire)); return p; }
  power(x,y,z,wire=true,skip=-1){ let p=0; for(let d=0;d<6&&p<15;d++) if(d!==skip) p=Math.max(p,this.from(x,y,z,d,wire)); return p; }
  connects(id,m,d){ if(id===WIRE||id===TORCH||id===DBLOCK||id===LEVER||id===ID.stone_button||id===ID.wood_button||id===COMP||id===ID.daylight_sensor||id===ID.detector_rail||id===ID.tripwire_hook||id===ID.trapped_chest||blocks[id].plate) return true; if(id===REP) return (m&1)===(d&1); if(id===OBS) return (m&7)===d; return false; }
  conn(x,y,z){ const w=this.w,o=[0,0,0,0], upOpen=!conductor(w.id(x,y+1,z)); for(let d=0;d<4;d++){ const X=x+DIRS[d][0],Z=z+DIRS[d][2],id=w.id(X,y,Z); if(this.connects(id,w.meta(X,y,Z),d)) o[d]=1; else if(upOpen&&(w.id(X,y+1,Z)===WIRE)&&(OPAQUE[id]||id===MICRO||blocks[id].solid)) o[d]=2; else if(!conductor(id)&&w.id(X,y-1,Z)===WIRE) o[d]=1; } return o; }
  links(x,y,z){ const w=this.w,o=[],upOpen=!conductor(w.id(x,y+1,z)); for(let d=0;d<4;d++){ const X=x+DIRS[d][0],Z=z+DIRS[d][2]; if(w.id(X,y,Z)===WIRE) o.push([X,y,Z]); else { if(upOpen&&w.id(X,y+1,Z)===WIRE) o.push([X,y+1,Z]); if(!conductor(w.id(X,y,Z))&&w.id(X,y-1,Z)===WIRE) o.push([X,y-1,Z]); } } return o; }
  solve(x,y,z){ const w=this.w,net=new Map(),q=[[x,y,z]]; net.set(pk(x,y,z),{p:[x,y,z],v:0}); for(let i=0;i<q.length&&i<4000;i++) for(const p of this.links(...q[i])){ const k=pk(...p); if(!net.has(k)){ net.set(k,{p,v:0}); q.push(p); } }
    const bk=Array.from({length:16},()=>[]); for(const n of net.values()){ n.v=this.power(...n.p,false); if(n.v) bk[n.v].push(n); } for(let l=15;l>1;l--) for(const n of bk[l]) if(n.v===l) for(const p of this.links(...n.p)){ const q2=net.get(pk(...p)); if(q2&&q2.v<l-1){ q2.v=l-1; bk[l-1].push(q2); } }
    const ch=[]; for(const n of net.values()) if((w.meta(...n.p)&15)!==n.v){ w.set(...n.p,WIRE,n.v,null,true); ch.push(n.p); }
    for(const p of ch) this.ring(...p); }
  ring(x,y,z){ // wake everything that could feel this cell, including through a solid block
    const w=this.w; for(let d=0;d<6;d++){ const a=x+DIRS[d][0],b=y+DIRS[d][1],c=z+DIRS[d][2]; w.queue.push(a,b,c,OPP[d]); if(conductor(w.id(a,b,c))) for(let e=0;e<6;e++) if(e!==OPP[d]) w.queue.push(a+DIRS[e][0],b+DIRS[e][1],c+DIRS[e][2],-1); } if(!w.busy) w.flush(); }
  setSig(x,y,z,id,m){ this.w.set(x,y,z,id,m); if(id===ID.powered_rail||id===ID.activator_rail) this.ring(x,y,z); }
  repIn(x,y,z,m){ return this.from(x,y,z,OPP[m&3]); }
  locked(x,y,z,m){ for(const s of [1,3]){ const d=((m&3)+s)%4,X=x+DIRS[d][0],Z=z+DIRS[d][2],id=this.w.id(X,y,Z); if((id===REP||id===COMP)&&this.emit(X,y,Z,OPP[d])>0) return true; } return false; }
  torchIn(x,y,z,m){ const d=m&7; return this.from(x,y,z,d)>0; }
  fullness(x,y,z){ const id=this.w.id(x,y,z),b=blocks[id]; if(id===ID.cake) return 14-(this.w.meta(x,y,z)&7)*2; if(id===ID.cauldron) return (this.w.meta(x,y,z)&3)*5; if(id===ID.dust_reactor) return Math.min(15,Math.round((this.te(x,y,z).heat||0)*.15)); if(id===ID.battery) return Math.round(15*(this.te(x,y,z).charge||0)/b.battery); if(!b.te) return -1; const t=this.te(x,y,z); let f=0,any=0; for(const s of t.slots) if(s){ any=1; f+=s.n/(items[s.k]?.stack||64); } return any?Math.floor(1+f/t.slots.length*14):0; }
  compOut(x,y,z,m){ const f=m&3,b=OPP[f],X=x+DIRS[b][0],Z=z+DIRS[b][2]; let r=this.fullness(X,y,Z); if(r<0&&conductor(this.w.id(X,y,Z))) { const q=this.fullness(X+DIRS[b][0],y,Z+DIRS[b][2]); if(q>=0) r=q; } if(r<0) r=this.from(x,y,z,b); let s=0; for(const k of [1,3]){ const d=(f+k)%4; s=Math.max(s,this.emit(x+DIRS[d][0],y,z+DIRS[d][2],OPP[d])); } return m&4?Math.max(0,r-s):r>=s?r:0; }
  neighbour(x,y,z,id,m,from){ const w=this.w,b=blocks[id];
    if(id===WIRE){ this.solve(x,y,z); return; }
    if(id===TORCH){ if(this.torchIn(x,y,z,m)===!!(m&8)) w.schedule(x,y,z,2); return; }
    if(id===REP){ const lk=this.locked(x,y,z,m); if(lk!==!!(m&32)){ m=m^32; w.set(x,y,z,id,m,null,true); } if(!lk&&(this.repIn(x,y,z,m)>0)!==!!(m&16)) w.schedule(x,y,z,2*(1+((m>>2)&3))); return; }
    if(id===COMP){ if(this.compOut(x,y,z,m)!==((m>>8)&15)) w.schedule(x,y,z,2); return; }
    if(id===OBS){ if(from===(m&7)&&!(m&8)) w.schedule(x,y,z,2); return; }
    if(id===ID.dust_lamp){ const p=this.power(x,y,z)>0; if(p&&!(m&1)) w.set(x,y,z,id,1); else if(!p&&(m&1)) w.schedule(x,y,z,4); return; }
    if(id===ID.piston||id===ID.sticky_piston){ const p=this.power(x,y,z,true,m&7)>0; if(p!==!!(m&8)) w.schedule(x,y,z,1); return; }
    if(b.door||b.trap||b.gate){ let p=this.power(x,y,z)>0; if(b.door) p=p||this.power(x,y+(m&8?-1:1),z)>0; const was=!!(m&16); if(p!==was){ m=(m&~20)|(p?20:0); w.set(x,y,z,id,m); if(b.door){ const Y=y+(m&8?-1:1),o=w.meta(x,Y,z); if(w.id(x,Y,z)===id) w.set(x,Y,z,id,(o&~20)|(p?20:0)); } w.hooks.sound('door',x,y,z); } return; }
    if(id===ID.note_block){ const p=this.power(x,y,z)>0; if(p!==!!(m&32)){ w.set(x,y,z,id,(m&31)|(p?32:0),null,true); if(p) this.playNote(x,y,z,m&31); } return; }
    if(id===ID.tnt){ if(this.power(x,y,z)>0){ w.set(x,y,z,0); w.hooks.tnt?.(x,y,z,80); } return; }
    if(id===ID.dispenser||id===ID.dropper){ const p=this.power(x,y,z)>0; if(p!==!!(m&8)){ w.set(x,y,z,id,(m&7)|(p?8:0),null,true); if(p) w.schedule(x,y,z,4); } return; }
    if(id===ID.powered_rail||id===ID.activator_rail){ const p=this.railPower(x,y,z,id); if(p!==!!(m&16)) this.setSig(x,y,z,id,(m&15)|(p?16:0)); return; }
    if(b.toggle&&id!==0){ const p=this.power(x,y,z)>0; if(p!==!!(m&32)) w.set(x,y,z,id,(m&~40)|(p?40:0)); return; }
    if(id===ID.dust_dynamo){ const p=this.power(x,y,z)>0; if(p!==!!(m&8)){ w.set(x,y,z,id,(m&3)|(p?8:0),null,true); if(p){ const t=this.te(x,y,z); t.spin=Math.min(100,(t.spin||0)+20); } } } }
  railPower(x,y,z,id){ const seen=new Set([pk(x,y,z)]),q=[[x,y,z,0]]; for(const [a,b,c,n] of q){ if(this.power(a,b,c)>0) return true; if(n>=8) continue; const ew=[1,2,3].includes(this.w.meta(a,b,c)&15); for(const s of [1,-1]) for(const dy of [0,1,-1]){ const X=a+(ew?s:0),Z=c+(ew?0:s),k=pk(X,b+dy,Z); if(!seen.has(k)&&this.w.id(X,b+dy,Z)===id){ seen.add(k); q.push([X,b+dy,Z,n+1]); } } } return false; }
  playNote(x,y,z,p){ const u=blocks[this.w.id(x,y-1,z)].key; const inst=/log|planks/.test(u)?'bass':/sand|gravel/.test(u)?'snare':/glass/.test(u)?'hat':/stone|cobble|brick/.test(u)?'kick':/gold/.test(u)?'bell':/wool/.test(u)?'guitar':'harp'; this.w.hooks.note?.(x,y,z,p,inst); }
  scheduled(x,y,z,id,m){ const w=this.w,b=blocks[id];
    if(id===TORCH){ const off=this.torchIn(x,y,z,m); if(off===!!(m&8)) this.setSig(x,y,z,id,m^8); }
    else if(id===REP){ if(this.locked(x,y,z,m)) return; const p=this.repIn(x,y,z,m)>0; if(m&16){ if(!p) this.setSig(x,y,z,id,m&~16); } else { this.setSig(x,y,z,id,m|16); if(!p) w.schedule(x,y,z,2*(1+((m>>2)&3))); } }
    else if(id===COMP){ const o=this.compOut(x,y,z,m); if(o!==((m>>8)&15)) this.setSig(x,y,z,id,(m&15)|(o?16:0)|(o<<8)); }
    else if(id===OBS){ this.setSig(x,y,z,id,m^8); if(!(m&8)) w.schedule(x,y,z,2); }
    else if(id===ID.dust_lamp){ if((m&1)&&!this.power(x,y,z)) w.set(x,y,z,id,0); }
    else if(b.button){ if(m&8){ this.setSig(x,y,z,id,m&7); w.hooks.sound('click',x,y,z); } }
    else if(id===ID.piston||id===ID.sticky_piston) this.piston(x,y,z,id,m);
    else if(id===ID.dispenser||id===ID.dropper) this.eject(x,y,z,id,m); }
  movable(x,y,z){ const id=this.w.id(x,y,z),b=blocks[id]; if(b.hard===Infinity&&!b.fluid||id===ID.obsidian||b.te||b.machine||b.battery||id===ID.piston_head||id===ID.spawner||id===ID.enchanting_table||id===ID.beacon||id===ID.reinforced_plate) return false; if((id===ID.piston||id===ID.sticky_piston)&&(this.w.meta(x,y,z)&8)) return false; return true; }
  soft(id){ const b=blocks[id]; return id===0||b.fluid||(!b.solid&&id!==MICRO&&!b.rail); }
  push(sx,sy,sz,d,avoid){ // gather everything moved by a push starting at one cell; slime drags its neighbours
    const w=this.w,set=new Map(),brk=[],v=DIRS[d],av=pk(...avoid); const add=(x,y,z)=>{ const k=pk(x,y,z); if(set.has(k)) return true; const id=w.id(x,y,z); if(this.soft(id)){ if(id&&!blocks[id].fluid) brk.push([x,y,z]); return true; } if(k===av||!this.movable(x,y,z)||y+v[1]<1||y+v[1]>126) return false; if(set.size>=12) return false; set.set(k,[x,y,z,id,w.meta(x,y,z),w.micro(x,y,z)||null]); if(!add(x+v[0],y+v[1],z+v[2])) return false;
      if(id===ID.slime_block) for(let e=0;e<6;e++){ const X=x+DIRS[e][0],Y=y+DIRS[e][1],Z=z+DIRS[e][2]; if(e!==d&&pk(X,Y,Z)!==av&&!this.soft(w.id(X,Y,Z))&&this.movable(X,Y,Z)&&!add(X,Y,Z)) return false; } return true; };
    if(!add(sx,sy,sz)) return false; for(const b of brk) w.breakBlock(...b); const l=[...set.values()]; for(const [x,y,z] of l) w.set(x,y,z,0,0,null,true); for(const [x,y,z,id,m,a] of l) w.set(x+v[0],y+v[1],z+v[2],id,m,a,true); w.hooks.shove?.(l,v,[sx,sy,sz]); for(const [x,y,z] of l){ w.notify(x,y,z); w.notify(x+v[0],y+v[1],z+v[2]); } return true; }
  piston(x,y,z,id,m){ const w=this.w,f=m&7,v=DIRS[f],p=this.power(x,y,z,true,f)>0,X=x+v[0],Y=y+v[1],Z=z+v[2]; if(p&&!(m&8)){ if(!this.push(X,Y,Z,f,[x,y,z])) return; w.hooks.shove?.([],v,[X,Y,Z]); w.set(x,y,z,id,m|8,null,true); w.set(X,Y,Z,ID.piston_head,f|(id===ID.sticky_piston?8:0)); w.notify(x,y,z); w.hooks.sound('piston',x,y,z); }
    else if(!p&&(m&8)){ w.set(x,y,z,id,f,null,true); if(w.id(X,Y,Z)===ID.piston_head) w.set(X,Y,Z,0,0,null,true); if(id===ID.sticky_piston&&!this.soft(w.id(X+v[0],Y+v[1],Z+v[2]))) this.push(X+v[0],Y+v[1],Z+v[2],OPP[f],[x,y,z]); w.notify(X,Y,Z); w.notify(x,y,z); w.hooks.sound('piston',x,y,z); } }
  eject(x,y,z,id,m){ const w=this.w,t=this.te(x,y,z),f=m&7,v=DIRS[f],full=t.slots.map((s,i)=>s?i:-1).filter(i=>i>=0); if(!full.length){ w.hooks.sound('click',x,y,z); return; } const i=full[w.rand()*full.length|0],s=t.slots[i],X=x+v[0],Y=y+v[1],Z=z+v[2]; const use=()=>{ if(--s.n<=0) t.slots[i]=null; };
    w.hooks.sound('dispense',x,y,z); if(id===ID.dropper&&blocks[w.id(X,Y,Z)].te){ if(this.insert(X,Y,Z,{...s,n:1},f)) use(); return; }
    if(id===ID.dispenser){ if(s.k==='arrow'||s.k==='pellets'){ use(); w.hooks.shoot?.(x+.5+v[0]*.8,y+.5+v[1]*.8,z+.5+v[2]*.8,v,s.k); return; } if(s.k==='tnt'){ use(); w.hooks.tnt?.(X,Y,Z,80); return; } if(s.k==='water_bucket'||s.k==='lava_bucket'){ if(this.soft(w.id(X,Y,Z))){ w.set(X,Y,Z,s.k==='water_bucket'?ID.water:ID.lava,0); t.slots[i]={k:'bucket',n:1}; } return; } if(s.k==='bucket'){ const q=w.id(X,Y,Z); if(blocks[q].fluid&&w.meta(X,Y,Z)===0){ w.set(X,Y,Z,0); use(); this.insert(x,y,z,{k:q===ID.water?'water_bucket':'lava_bucket',n:1}); return; } } if(s.k==='bone_meal'&&this.fertilise(X,Y,Z)){ use(); return; } }
    use(); w.hooks.drop(x+.5+v[0]*.75,y+.4+v[1]*.75,z+.5+v[2]*.75,{...s,n:1},[v[0]*4,v[1]*4+1.5,v[2]*4]); }
  fertilise(x,y,z){ const w=this.w,id=w.id(x,y,z),b=blocks[id],m=w.meta(x,y,z); if(b.crop&&(m&3)<3){ w.set(x,y,z,id,Math.min(3,m+1+(w.rand()*2|0))); return true; } if(b.sapling){ if(w.rand()<.45) w.growTree(x,y,z,b.sapling); return true; } const v=w.cellVoxels(x,y,z); if(v&&(v[0]===ID.grass)){ for(let i=0;i<14;i++){ const X=x-3+w.rand()*7|0,Z=z-3+w.rand()*7|0; for(let Y=y+2;Y>=y-2;Y--){ const q=w.id(X,Y,Z),a=w.id(X,Y+1,Z); if(q&&a===0){ const vv=w.cellVoxels(X,Y,Z); if(vv&&vv[0]===ID.grass) w.set(X,Y+1,Z,w.rand()<.8?ID.tall_grass:ID.poppy+(w.rand()*7|0)); break; } } } return true; } return false; }
  allowed(b,t,i,k){ // which slot takes what
    const M=MACHINES[b.key]; if(M){ if(M.outs.includes(i)) return false; if(i===M.fuel) return !!FUELS[k]&&k!=='fuel_canister'; const pos=M.ins.indexOf(i); return pos>=0&&M.recipes.some(r=>r.in[pos]&&r.in[pos][0]===k); } if(b.key==='generator') return i===0&&k==='fuel_canister'; if(b.key==='printer') return i===0&&k==='filament'; if(b.key==='dust_reactor') return k==='magical_dust'; return true; }
  insert(x,y,z,s){ const w=this.w,b=blocks[w.id(x,y,z)]; if(!b.te) return false; const t=this.te(x,y,z),mx=items[s.k].stack; let hit=-1; for(let i=0;i<t.slots.length;i++){ if(!this.allowed(b,t,i,s.k)) continue; const o=t.slots[i]; if(o&&o.k===s.k&&o.n<mx&&!s.d&&!o.d){ o.n+=s.n; return true; } if(!o&&hit<0) hit=i; } if(hit<0) return false; t.slots[hit]={...s}; return true; }
  extract(x,y,z){ const b=blocks[this.w.id(x,y,z)]; if(!b.te) return null; const t=this.te(x,y,z); let l=t.slots.map((_,i)=>i); if(MACHINES[b.key]) l=MACHINES[b.key].outs; else if(b.key==='printer'||b.key==='generator') l=[1]; else if(b.key==='dust_reactor') l=[]; for(const i of l) if(t.slots[i]) return [t,i]; return null; }
  plateCount(x,y,z){ return this.w.hooks.entitiesIn(x+.06,y,z+.06,x+.94,y+.4,z+.94); }
  activeTick(x,y,z,id,m){ const w=this.w,t=w.tick,b=blocks[id];
    if(b.plate){ if(t%2) return; const l=this.plateCount(x,y,z); let p; if(b.plate==='wood') p=l.length?15:0; else if(b.plate==='stone') p=l.some(e=>e.living)?15:0; else { const n=l.reduce((a,e)=>a+(e.stack?.n||1),0); p=Math.min(15,b.plate==='light'?n:Math.ceil(n/10)); } if(p!==(m&15)&&(p||t%20===0||b.plate[1]==='i'||b.plate==='heavy')){ if(!p!==!(m&15)) w.hooks.sound('click',x,y,z); this.setSig(x,y,z,id,p); } }
    else if(id===COMP){ if(t%2===0&&this.compOut(x,y,z,m)!==((m>>8)&15)) w.schedule(x,y,z,2); }
    else if(id===ID.daylight_sensor){ if(t%20) return; const sky=w.light(x,y,z)>>4, d=w.daylight(); let v=Math.round(Math.max(0,d-.1)/.9*sky); if(m&16) v=15-v; if(v!==(m&15)) this.setSig(x,y,z,id,(m&16)|v); }
    else if(id===ID.detector_rail){ if(t%2) return; const on=this.plateCount(x,y,z).some(e=>e.type==='minecart'); if(on!==!!(m&16)) this.setSig(x,y,z,id,(m&15)|(on?16:0)); }
    else if(id===ID.trapped_chest){ const te=w.te.get(pk(x,y,z)),on=!!te?.open; if(on!==!!(m&8)) this.setSig(x,y,z,id,(m&7)|(on?8:0)); }
    else if(id===ID.tripwire_hook){ if(t%2) return; const f=OPP[m&7],v=DIRS[f]; let on=false,k=1; for(;k<=40;k++){ const q=w.id(x+v[0]*k,y,z+v[2]*k); if(q===ID.string_wire){ if(this.plateCount(x+v[0]*k,y,z+v[2]*k).length) on=true; } else break; } const e=w.id(x+v[0]*k,y,z+v[2]*k)===id&&k>1; on=on&&e; if(on!==!!(m&8)) this.setSig(x,y,z,id,(m&7)|(on?8:0)); }
    else if(id===ID.hopper){ if((t+x+z&7)||this.power(x,y,z)>0) return; const te=this.te(x,y,z),v=DIRS[m&7]; for(let i=0;i<5;i++) if(te.slots[i]){ if(this.insert(x+v[0],y+v[1],z+v[2],{...te.slots[i],n:1})){ if(--te.slots[i].n<=0) te.slots[i]=null; break; } }
      const src=this.extract(x,y+1,z); if(src){ const [T,i]=src,s=T.slots[i]; if(this.insert(x,y,z,{...s,n:1})&&--s.n<=0) T.slots[i]=null; } else for(const e of w.hooks.entitiesIn(x,y+.6,z,x+1,y+1.8,z+1)) if(e.type==='item'&&!e.stack.v&&this.insert(x,y,z,e.stack)){ e.dead=true; break; } }
    else if(id===ID.spawner){ if(t%160===0) w.hooks.spawner?.(x,y,z,w.te.get(pk(x,y,z))?.mob||'mulcher'); } }
  tick(){ const w=this.w; for(const [k,id] of w.active){ const p=k.split(',').map(Number); if(w.id(...p)!==id){ if(w.loaded(p[0],p[2])) w.active.delete(k); continue; } this.activeTick(...p,id,w.meta(...p)); } this.grid(); }
  // ---- electricity
  buildNets(){ const w=this.w; w.powerDirty=false; this.nets=[]; const seen=new Set(); const is=b=>b&&(b.cable||b.gen!==undefined||b.use||b.battery);
    const starts=[]; for(const c of w.chunks.values()){ const B=c.B; for(let i=0;i<B.length;i++) if(B[i]>255&&is(blocks[B[i]])) starts.push([(c.cx<<4)+(i&15),i>>8,(c.cz<<4)+(i>>4&15)]); }
    for(const s of starts){ if(seen.has(pk(...s))) continue; const net={gen:[],use:[],bat:[]},q=[s]; seen.add(pk(...s)); for(const p of q){ const b=blocks[w.id(...p)]; if(b.gen!==undefined) net.gen.push(p); if(b.use) net.use.push(p); if(b.battery) net.bat.push(p); for(const d of DIRS){ const n=[p[0]+d[0],p[1]+d[1],p[2]+d[2]],k=pk(...n); if(!seen.has(k)&&is(blocks[w.id(...n)])){ seen.add(k); q.push(n); } } } this.nets.push(net); } }
  setOn(p,on){ const w=this.w,m=w.meta(...p); if(!!(m&8)!==on) w.set(...p,w.id(...p),on?m|8:m&~8,null,true); }
  output(p,want){ const w=this.w,id=w.id(...p),b=blocks[id],[x,y,z]=p,key=b.key; let t=w.te.get(pk(...p)); if(!t) w.te.set(pk(...p),t=newTE(id));
    if(key==='generator'){ if(!(t.burn>0)&&want&&t.slots[0]?.k==='fuel_canister'){ const o=t.slots[1]; if(!o||o.n<64){ if(--t.slots[0].n<=0) t.slots[0]=null; t.slots[1]=o?{k:'canister',n:o.n+1}:{k:'canister',n:1}; t.burn=2400; } } const on=t.burn>0; if(on) t.burn--; this.setOn(p,on); return on?60:0; }
    if(key==='solar_panel') return 12*w.daylight()*((w.light(x,y,z)>>4)/15); if(key==='wind_turbine') return (w.light(x,y,z)>>4)>12?Math.min(40,8+Math.max(0,y-60)*.7):0;
    if(key==='water_wheel'){ let f=0; for(const [a,b2,c] of DIRS){ if(w.id(x+a,y+b2,z+c)===ID.water){ f+=w.meta(x+a,y+b2,z+c)>0?12:3; } } return Math.min(36,f); }
    if(key==='dust_dynamo'){ t.spin=Math.max(0,(t.spin||0)-.25); return t.spin*.4; }
    if(key==='dust_reactor'){ if(w.tick%10===0){ t.sig=this.power(...p); t.cool=DIRS.filter(d=>w.water(x+d[0],y+d[1],z+d[2])||w.id(x+d[0],y+d[1],z+d[2])===ID.packed_ice).length; } let s=t.sig||0; if(s&&!(t.burn>0)){ if(t.slots[0]){ if(--t.slots[0].n<=0) t.slots[0]=null; t.burn=6000; } else s=0; } if(s) t.burn-=s; t.heat=Math.max(0,(t.heat||0)+s*.08-.03-(t.cool||0)*.22); this.setOn(p,s>0); if(t.heat>70&&w.tick%20===0) w.hooks.sound('alarm',x,y,z); if(t.heat>=100){ t.heat=0; w.set(x,y,z,0); w.hooks.explode(x+.5,y+.5,z+.5,7); return 0; } return s*26; }
    return 0; }
  wants(p){ const b=blocks[this.w.id(...p)]; if(b.key==='electric_lamp') return true; const t=this.te(...p); if(!t) return false; if(b.key==='printer') return !!t.job; return !!this.ready(b.key,t); }
  ready(key,t){ const M=MACHINES[key]; if(!M) return null; for(const r of M.recipes){ if(!r.in.every(([k,n],i)=>t.slots[M.ins[i]]?.k===k&&t.slots[M.ins[i]].n>=n)) continue; if(r.out.every(([k,n],i)=>{const o=t.slots[M.outs[i]]; return !o||(o.k===k&&o.n+n<=64);})) return r; } return null; }
  run(key,t,rate){ const M=MACHINES[key],r=this.ready(key,t); if(!r){ t.prog=0; return false; } t.prog+=rate/20/M.time; if(t.prog>=1){ t.prog=0; r.in.forEach(([,n],i)=>{const s=t.slots[M.ins[i]]; if((s.n-=n)<=0) t.slots[M.ins[i]]=null;}); r.out.forEach(([k,n],i)=>{const o=t.slots[M.outs[i]]; if(o) o.n+=n; else t.slots[M.outs[i]]={k,n};}); this.made?.(r.out[0][0]); } return true; }
  startPrint(p,entry){ const t=this.te(...p); if(this.w.remote){ if(t.job||(t.slots[0]?.n||0)<entry.f) return false; this.w.hooks.print(p,entry); return true; } if(t.job||(t.slots[0]?.n||0)<entry.f) return false; if((t.slots[0].n-=entry.f)<=0) t.slots[0]=null; t.job={k:entry.k,n:entry.n,t:entry.t}; t.prog=0; return true; }
  grid(){ const w=this.w; if(w.powerDirty&&w.tick%5===0) this.buildNets();
    for(const net of this.nets){ net.use=net.use.filter(p=>w.id(...p)&&blocks[w.id(...p)].use); let dem=0; const act=[]; for(const p of net.use){ const on=this.wants(p); if(on){ dem+=blocks[w.id(...p)].use; act.push(p); } else { const t=w.te.get(pk(...p)); if(t) t.rate=0; this.setOn(p,false); } }
      const room=net.bat.reduce((a,p)=>a+blocks[ID.battery].battery-(this.te(...p)?.charge||0),0); let sup=0; for(const p of net.gen) if(blocks[w.id(...p)].gen!==undefined) sup+=this.output(p,dem>0||room>1); net.sup=sup; net.dem=dem; let have=sup; if(have<dem) for(const p of net.bat){ const t=this.te(...p); if(!t) continue; const u=Math.min(t.charge,(dem-have)); t.charge-=u; have+=u; } else { let ex=have-dem; for(const p of net.bat){ const t=this.te(...p); if(!t) continue; const u=Math.min(ex,blocks[ID.battery].battery-t.charge); t.charge+=u; ex-=u; } }
      if(w.tick%20===0) for(const p of net.bat){ const t=this.te(...p),m=w.meta(...p),l=Math.round(t.charge/20000*7); if((m>>4)!==l) w.set(...p,ID.battery,(m&3)|l<<4,null,true); net.stored=net.bat.reduce((a,q)=>a+this.te(...q).charge,0); }
      const r=dem?Math.min(1,have/dem):0; for(const p of act){ const id=w.id(...p),b=blocks[id]; this.setOn(p,r>.25); const t=w.te.get(pk(...p)); if(!t) continue; t.rate=r; t.net=[Math.round(sup),dem]; if(b.key==='printer'){ t.prog+=r/20/t.job.t; if(t.prog>=1){ const o=t.slots[1]; if(!o||o.k===t.job.k&&o.n+t.job.n<=items[o.k].stack){ t.slots[1]=o?{...o,n:o.n+t.job.n}:{k:t.job.k,n:t.job.n}; this.made?.(t.job.k); t.job=null; t.prog=0; w.hooks.sound('ding',...p); } else t.prog=1; } } else if(MACHINES[b.key]) this.run(b.key,t,r); } }
    // fuel-fired machines
    for(const [k,t] of w.te) if(t.type==='furnace'||t.type==='refinery'){ const p=k.split(',').map(Number); if(!w.loaded(p[0],p[2])||!t.slots) continue; const M=MACHINES[t.type],r=this.ready(t.type,t); if(!(t.burn>0)&&r){ const f=t.slots[M.fuel]; if(f&&FUELS[f.k]){ t.burn=t.burnMax=FUELS[f.k]*20; if(f.k==='lava_bucket') t.slots[M.fuel]={k:'bucket',n:1}; else if(--f.n<=0) t.slots[M.fuel]=null; } } if(t.burn>0){ t.burn--; this.run(t.type,t,1); } else t.prog=Math.max(0,t.prog-.01); if(w.id(...p)===ID[t.type]) this.setOn(p,t.burn>0); } }
}
