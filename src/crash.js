// The rare plane crash: when it happens, where it lands, and the wreck it leaves. No browser needed, so tests can run it.
import {blocks,ID,MICRO,DIRS} from './blocks.js';
import {mi,normalise,dominant} from './shapes.js';
import {hash} from './noise.js';
import {ck,pk} from './world.js';
export const MONTH=30;
const NATURAL=new Set(['grass','dirt','coarse_dirt','podzol','mycelium','sand','red_sand','gravel','snow','stone','clay','sandstone','terracotta','granite','diorite','andesite','mud'].map(k=>ID[k]).filter(Boolean));
// Each day has a small chance of a crash, at a set moment in daylight, and never two within a month.
export function due(w,last){ const d=w.day; if(d<1||last!==undefined&&last!==null&&d-last<MONTH) return false; return hash(d,5,9,w.seed)<1/8&&w.time>2000+hash(d,6,9,w.seed)*6000&&w.time<10500; }
const soft=id=>{ const b=blocks[id]; return !id||b.leaves||b.plant||b.crop||b.stack||/_log$|vines/.test(b.key); };
// Height of the bare ground, or null when the column holds water or something somebody built.
export function ground(w,x,z){ if(!w.loaded(x,z)) return null; for(let y=Math.min(120,Math.floor(w.gen.height(x+.5,z+.5))+26);y>40;y--){ const id=w.id(x,y,z); if(!id) continue; if(w.water(x,y,z)||blocks[id].fluid) return null; const m=id===MICRO?dominant(w.micro(x,y,z)):id; if(soft(m)) continue; if(!NATURAL.has(m)) return null; if(id===MICRO){ let n=0; const a=w.micro(x,y,z); for(let i=0;i<512;i++) if(a[i]) n++; return n>256?y+1:y; } return y+1; } return null; }
const place=(o,d,f,s)=>{ const [a,,c]=DIRS[d]; return [o[0]+a*f-c*s,o[2]+c*f+a*s]; };
export function site(w,people,tries=10,avoid=[]){ for(let t=0;t<tries;t++){ const p=people[Math.random()*people.length|0],a=Math.random()*6.28,r=42+Math.random()*42,x=Math.floor(p.x+Math.sin(a)*r),z=Math.floor(p.z+Math.cos(a)*r),d=Math.random()*4|0; if(people.some(q=>Math.hypot(q.x-x,q.z-z)<34)||avoid.some(q=>q&&Math.hypot(q[0]-x,q[2]-z)<40)) continue; const o=fits(w,x,z,d); if(o) return o; } return null; }
// A spot for a plane already in the air at (x,z), so it can glide there: the nose points the way it came.
export function below(w,people,from,avoid=[],tries=260){ let best=null,bd=1e9; for(let t=0;t<tries;t++){ const p=people[Math.random()*people.length|0],a=Math.random()*6.28,r=38+Math.random()*50,x=Math.floor(p.x+Math.sin(a)*r),z=Math.floor(p.z+Math.cos(a)*r),dx=x-from.x,dz=z-from.z,D=Math.hypot(dx,dz); if(D<45||people.some(q=>Math.hypot(q.x-x,q.z-z)<34)||avoid.some(q=>q&&Math.hypot(q[0]-x,q[2]-z)<40)) continue; const v=Math.hypot(from.vx,from.vz)||1,turn=1-(dx*from.vx+dz*from.vz)/(D*v),cost=D+turn*70; if(cost>=bd) continue; const o=fits(w,x,z,Math.abs(dx)>Math.abs(dz)?(dx>0?1:3):(dz>0?2:0)); if(o){ best=o;bd=cost; } } return best; }
export function fits(w,x,z,d){ const hs=[],o=[x,0,z]; for(let f=-24;f<=12;f+=2)for(let s=-10;s<=10;s+=2){ const [X,Z]=place(o,d,f,s),h=ground(w,X,Z); if(h===null) return null; if(f>-11&&Math.abs(s)<5) hs.push(h); else if(Math.abs(h-(hs[0]??h))>8) return null; }
  hs.sort((a,b)=>a-b); if(hs[hs.length-1]-hs[0]>4||hs[0]<50||hs[0]>105) return null;
  // never on top of anything a player has touched
  const seen=new Set(); for(let f=-27;f<=14;f++)for(let s=-12;s<=12;s++){ const [X,Z]=place(o,d,f,s),k=ck(X>>4,Z>>4); if(!w.edits.has(k)) continue; let c=seen[k]; if(!c){ c=seen[k]=new Set(); for(const i of w.edits.get(k).keys()) c.add(i&255); } if(c.has((X&15)+(Z&15)*16)) return null; }
  return {x,y:hs[hs.length*.6|0],z,d}; }
// ---- the wreck, sculpted in metres: f forwards, y up from the cabin floor, s to the right
const R=2.1,IN=1.86;
function shape(){ const hull=ID.hull,stripe=ID.red_plastic,glass=ID.glass,jag=(y,s)=>hash(Math.floor(y*3),Math.floor(s*3),4,1)*.9;
  const tube=(f,y,s,a,b,front)=>{ // a..b along the axis; front: nose at b, otherwise tail at a
    const Y=y-1; let k=1; if(front&&f>b-3.2) k=Math.sqrt(Math.max(0,1-((f-b+3.2)/3.2)**2)); if(!front&&f<a+4) k=.34+.66*Math.max(0,(f-a)/4); const cy=front?0:(1-k)*1.1,q=Math.hypot(Y-cy,s)/k; if(q>R) return 0; if(front?f<a+jag(y,s):f>b-jag(y,s)) return 0;
    if(y<0) return y>-.25&&q<IN+.1?ID.gray_wool:q>IN?hull:0; if(q<IN&&(front?f<b-.3:f>a+.3)) return -1;
    if(front&&f>b-3&&f<b-1.6&&Y>.45) return glass; if(front&&s<-1&&f>a+1.2&&f<a+2.3&&y<2.1) return -1; const u=((f%1.25)+1.25)%1.25; if(Math.abs(s)>1&&Y>.3&&Y<.85&&u<.5&&(front?f<b-3.4:f>a+4)) return glass; return Math.abs(Y)<.16?stripe:hull; };
  return (f,y,s)=>{ let v=tube(f,y,s,1.2,10.4,true); if(v) return v; v=tube(f,y,s-1.3,-10,-1.4,false); if(v) return v;
    const S=s-1.3; if(Math.abs(S)<.16&&f>-10.2&&f<-6.6+(y>2?-(y-2)*.45:0)&&y>1.6&&y<6.2) return y>5?stripe:hull; if(Math.abs(y-2.1)<.14&&Math.abs(S)<3.4&&f>-9.8+Math.abs(S)*.3&&f<-7.9) return hull;
    const w=Math.abs(s),lift=.75-(w-2)*.07; if(s<-1.7&&w<8.6&&f>2.6+(w-2)*.12-.0&&f<6-(w-2)*.28&&Math.abs(y-lift)<.2-.012*w) return w>8?stripe:hull; if(s>1.7&&w<4.6+jag(f,y)&&f>2.6&&f<5.8-(w-2)*.28&&Math.abs(y-lift)<.19) return hull;
    const p=f+4,q=s-7.6,e=q*.45+.7; if(Math.abs(p)<1.3&&Math.abs(q)<2.6&&Math.abs(y-e)<.2) return q>2?stripe:hull; return 0; }; }
// Builds it and returns where people, smoke and loose bags belong.
export function wreck(w,{x,y,z,d},rnd=Math.random){ const o=[x,y,z],[da,,dc]=DIRS[d],mat=shape(),at=(f,s)=>place(o,d,f,s),bags=[],people=[],smoke=[];
  for(let f=-12;f<=12;f++)for(let s=-10;s<=10;s++){ const [X,Z]=at(f,s),g=ground(w,X,Z)??y; for(let Y=Math.min(126,g+24);Y>=g;Y--) if(w.id(X,Y,Z)&&!NATURAL.has(w.id(X,Y,Z))){ const m=w.micro(X,Y,Z); if(w.id(X,Y,Z)===MICRO&&m&&NATURAL.has(dominant(m))) continue; w.set(X,Y,Z,0,0,null,true); } }
  for(let f=-11;f<=11;f++)for(let s=-10;s<=11;s++) for(let h=-2;h<=6;h++){ const [X,Z]=at(f,s),Y=y+h; let a=null,ch=0; const old=w.cellVoxels(X,Y,Z); for(let i=0;i<512;i++){ const vx=((i&7)+.5)/8-.5,vz=((i>>3&7)+.5)/8-.5,F=f+vx*da+vz*dc,S=s-vx*dc+vz*da,v=mat(F,h+((i>>6)+.5)/8,S); if(!v) continue; a??=old?old.slice():new Uint8Array(512); const n=v<0?0:v; if(a[i]!==n){ a[i]=n; ch=1; } } if(ch){ const n=normalise(a); w.set(X,Y,Z,n.id,0,n.micro,true); } }
  const put=(f,s,key,meta=0,h=0)=>{ const [X,Z]=at(f,s),id=w.id(X,y+h,Z); if(id&&id!==MICRO&&!soft(id)) return false; w.set(X,y+h,Z,ID[key],meta,null,true); return [X,y+h,Z]; },loot=(c,type,t)=>c&&w.te.set(pk(...c),{type,loot:t});
  const face=(d+2)&3; for(const f of [3,4,5,6]) for(const s of [-1,1]) if(!(s<0&&f<5)&&rnd()<.85) put(f,s,'plane_seat',face); for(const f of [-3,-5]) for(const s of [0,2]) if(rnd()<.7) put(f,s,'plane_seat',face);
  loot(put(-6,1,'chest',(d)&3),'chest','cargo'); for(const [f,s] of [[-4,2],[-4,0],[2,1]]) loot(put(f,s,'suitcase',(rnd()*16|0)),'suitcase','baggage'); put(-7,1,'flight_recorder',d&3); put(4,-5,'jet_engine',d);
  // thrown clear: bags along the skid, and the other engine
  const lay=(f,s,key,meta,t)=>{ const [X,Z]=at(f,s),g=ground(w,X,Z); if(g===null) return null; if(w.id(X,g-1,Z)===MICRO){ const a=w.micro(X,g-1,Z),m=dominant(a); w.set(X,g-1,Z,m,0,null,true); } const id=w.id(X,g,Z); if(id&&!soft(id)&&id!==MICRO) return null; w.set(X,g,Z,ID[key],meta,null,true); const c=[X,g,Z]; if(t) loot(c,key,t); return c; };
  for(let i=0;i<7;i++){ const c=lay(-22+i*3+(rnd()*2|0),(rnd()<.5?-1:1)*(4+(rnd()*5|0)),'suitcase',rnd()*16|0,'baggage'); if(c) bags.push(c); } const E=lay(8,7,'jet_engine',(d+1)&3); for(const c of [E,at(4,-5)]) if(c) smoke.push(c.length===3?[c[0]+.5,c[1]+1,c[2]+.5]:[c[0]+.5,y+1,c[1]+.5]); smoke.push((([a,b])=>[a+.5,y+2.6,b+.5])(at(0,0)));
  for(let i=0;i<9;i++){ const f=-9+i*2.2+rnd(),s=(i&1?-1:1)*(4+rnd()*3),[X,Z]=place([x+.5,0,z+.5],d,f,s); people.push([X,(ground(w,Math.floor(X),Math.floor(Z))??y)+.1,Z]); }
  for(const p of [...bags,E].filter(Boolean)) w.notify(...p); return {bags,people,smoke}; }
