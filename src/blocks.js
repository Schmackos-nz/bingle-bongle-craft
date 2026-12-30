// Block registry. No DOM or WebGL in here so the simulation can run in Node tests.
// Ids 1..255 are "materials": full cubes that can be sculpted into any shape.
// Ids 256+ are model blocks: machines, mechanisms, plants, furniture.
export const DIRS = [[0,0,-1],[1,0,0],[0,0,1],[-1,0,0],[0,1,0],[0,-1,0]]; // N E S W U D
export const OPP = [2,3,0,1,5,4];
export const N=0,E=1,S=2,W=3,U=4,D=5;
export const COLORS = {white:'#eceff1',orange:'#f0761a',magenta:'#bd44b3',light_blue:'#3aafd9',yellow:'#f8c527',lime:'#70b919',pink:'#ed8dac',gray:'#3e4447',light_gray:'#8e8e86',cyan:'#158991',purple:'#792aac',blue:'#35399d',brown:'#724728',green:'#546d1b',red:'#a12722',black:'#1a1a1f'};
export const WOODS = {oak:['#b8945f','#6d5533','#4f8a2c'],spruce:['#7a5a34','#3d2a18','#33573a'],birch:['#d7c185','#dcdad2','#6f9a3d'],jungle:['#b1805c','#5a4a1e','#2f8f22'],acacia:['#ad5d32','#6b645a','#7f9a2f'],dark_oak:['#4f3218','#35281a','#2f5a1c']};
const cap = s => s.split('_').map(w=>w[0].toUpperCase()+w.slice(1)).join(' ');

export const TILES = [];                 // layer index -> texture spec
const tmap = new Map();
export const tile = s => { let i=tmap.get(s); if(i===undefined){ i=TILES.length; TILES.push(s); tmap.set(s,i);} return i; };

export const blocks = [];                // id -> def
export const byKey = {};
let nextMat=1, nextModel=256;
function reg(id,key,o){
  const b = Object.assign({id,key,name:o.name||cap(key),hard:1,tool:null,lvl:0,light:0,solid:true,opaque:true,render:'cube',tab:'build'},o);
  blocks[id]=b; byKey[key]=b;
  if(o.tex){ const t=Array.isArray(o.tex)?o.tex:[o.tex,o.tex,o.tex]; // top, side, bottom
    const [a,s,c]=t.map(tile); b.tiles=[s,s,s,s,a,c]; b.mt = o.front?s:a; if(o.front) b.tiles=[tile(o.front),s,s,s,a,c]; }
  return b;
}
const M=(key,tex,o={})=>reg(nextMat++,key,{tex,...o});
const X=(key,o={})=>reg(nextModel++,key,{opaque:false,render:'model',...o});
blocks[0]=byKey.air={id:0,key:'air',name:'Air',solid:false,opaque:false,render:'air',light:0,hard:0};

const pick={tool:'pick',lvl:1}, axe={tool:'axe'}, shov={tool:'shovel'};
// ---- natural
M('stone','noise:#7f7f80:14',{hard:1.5,...pick,drop:'cobblestone'});
M('grass',['noise:#5f9f3a:20','grass:#5f9f3a:#7b5a3c','noise:#7b5a3c:16'],{name:'Grass Block',hard:.6,...shov,drop:'dirt'});
M('dirt','noise:#7b5a3c:16',{hard:.5,...shov});
M('coarse_dirt','noise:#6a4c33:28',{hard:.5,...shov});
M('podzol',['noise:#5b3d1c:24','grass:#5b3d1c:#7b5a3c','noise:#7b5a3c:16'],{hard:.5,...shov,drop:'dirt'});
M('mycelium',['noise:#77666c:20','grass:#77666c:#7b5a3c','noise:#7b5a3c:16'],{hard:.6,...shov,drop:'dirt'});
M('dirt_path','noise:#9a7d46:16',{hard:.6,...shov});
M('cobblestone','cobble:#7a7a7a:#4e4e50',{hard:2,...pick});
M('mossy_cobblestone','cobble:#70805a:#46513a',{hard:2,...pick});
M('bedrock','noise:#3b3b3e:50',{hard:Infinity});
M('sand','noise:#dccf9d:12',{hard:.5,...shov,falls:true});
M('red_sand','noise:#bb6525:14',{hard:.5,...shov,falls:true});
M('gravel','noise:#827c79:36',{hard:.6,...shov,falls:true});
M('clay','noise:#9ea4b0:8',{hard:.6,...shov,drop:'clay_ball',dropN:4});
for(const [k,c,p] of [['granite','#9a6a56','#a7715d'],['diorite','#bcbcbd','#c6c6c8'],['andesite','#88888a','#8d918e']]){ M(k,`noise:${c}:26`,{hard:1.5,...pick}); M('polished_'+k,`panel:${p}`,{hard:1.5,...pick}); }
M('snow','noise:#f4f9fb:6',{name:'Snow Block',hard:.2,...shov});
M('ice','ice:#91b7fd',{hard:.5,tool:'pick',opaque:false,trans:true,slip:.98});
M('packed_ice','noise:#8db4f8:12',{hard:.5,tool:'pick',slip:.98});
M('obsidian','noise:#170f27:22',{hard:18,tool:'pick',lvl:4,blast:1000});
// ---- ores
const ore=(k,c,lvl,drop,n,o={})=>M(k+'_ore',`ore:${o.base||'#7f7f80'}:${c}`,{hard:3,tool:'pick',lvl,drop,dropN:n||1,ore:true,...o});
ore('coal','#25252a',1,'coal'); ore('iron','#d8af93',2); ore('gold','#fcee4b',3);
ore('dust','#e01ae0',3,'magical_dust',4,{name:'Magical Dust Ore',light:3}); ore('lapis','#2350c4',2,'lapis',5); ore('diamond','#5decf5',3,'diamond'); ore('emerald','#17dd62',3,'emerald');
ore('salt','#fbf3f0',1,'salt',3); 
M('oil_shale','shale:#4a443d:#181410',{hard:2.2,...pick,drop:'shale_chunk',dropN:2,ore:true});
ore('quartz','#efe7dd',1,'quartz',2,{base:'#6b2a2a',name:'Underbongle Quartz Ore'});
// ---- masonry
M('stone_bricks','brick:#7d7c7d:#555556:8',{hard:1.5,...pick}); M('mossy_stone_bricks','brick:#73805e:#4d553f:8',{hard:1.5,...pick});
M('cracked_stone_bricks','brick:#737273:#3f3f40:8',{hard:1.5,...pick}); M('chiseled_stone_bricks','chisel:#7d7c7d',{hard:1.5,...pick});
M('bricks','brick:#96614f:#b5aaa2:4',{hard:2,...pick});
for(const [k,c] of [['sandstone','#dbcf9f'],['red_sandstone','#b9621f']]){ M(k,[`noise:${c}:8`,`strata:${c}`,`noise:${c}:14`],{hard:.8,...pick}); M('smooth_'+k,`noise:${c}:5`,{hard:.8,...pick}); M('chiseled_'+k,`chisel:${c}`,{hard:.8,...pick}); }
// ---- mineral blocks
for(const [k,c,l] of [['coal','#17171a',1],['iron','#dcdcdc',2],['gold','#f9e14a',3],['diamond','#62e6dd',3],['emerald','#3fcf66',3],['lapis','#2050a8',2]]) M(k+'_block',`panel:${c}`,{name:`Block of ${cap(k)}`,hard:5,tool:'pick',lvl:l});
M('dust_block','sparkle:#c414cf:#ff9bff',{name:'Block of Magical Dust',hard:5,...pick,light:6,tab:'dust'});
M('quartz_block','panel:#ece6df',{hard:.8,...pick}); M('chiseled_quartz','chisel:#ece6df',{hard:.8,...pick}); M('quartz_pillar',['panel:#ece6df','pillar:#ece6df','panel:#ece6df'],{hard:.8,...pick});
// ---- Underbongle
M('underrock','noise:#6b2a2a:30',{hard:.4,...pick}); M('underbricks','brick:#2f171c:#170a0e:4',{hard:2,...pick}); M('red_underbricks','brick:#4c0609:#250305:4',{hard:2,...pick});
M('moaning_sand','moan:#54402f',{hard:.5,...shov,slow:.5}); M('glowstone','sparkle:#b58548:#ffe79a',{hard:.3,light:15,drop:'glow_dust',dropN:4}); M('magma','sparkle:#5c1f0e:#ff8a1c',{hard:.5,...pick,light:7,hurts:1});
M('palestone','noise:#dbde9e:14',{hard:3,...pick}); M('palestone_bricks','brick:#dbdf9f:#b9bd7d:8',{hard:.8,...pick}); M('purpur','panel:#a97ca9',{hard:1.5,...pick}); M('purpur_pillar','pillar:#ab7eab',{hard:1.5,...pick});
M('prismarine','cobble:#639c97:#487a73',{hard:1.5,...pick}); M('prismarine_bricks','brick:#63ab9e:#4a8a80:4',{hard:1.5,...pick}); M('dark_prismarine','brick:#335b4b:#20392f:8',{hard:1.5,...pick}); M('sea_lantern','sparkle:#acc7be:#ffffff',{hard:.3,light:15});
// ---- organic
M('pumpkin',['noise:#c67618:14','pillar:#d08020','noise:#c67618:14'],{hard:1,...axe}); M('jack_o_lantern',['noise:#c67618:14','face:#d08020:#ffe45a','noise:#c67618:14'],{name:"Jack o'Lantern",hard:1,...axe,light:15});
M('melon','pillar:#6f9121',{hard:1,...axe,drop:'melon_slice',dropN:5}); M('hay','pillar:#c9a81f',{name:'Hay Bale',hard:.5}); M('bone_block','pillar:#e0dcc4',{hard:2,...pick});
M('bookshelf',['planks:#b8945f','books:#b8945f','planks:#b8945f'],{hard:1.5,...axe}); M('sponge','cobble:#c3c04a:#8d8b2e',{hard:.6}); M('wet_sponge','cobble:#a3a13f:#66651f',{hard:.6});
M('slime_block','ice:#72c862',{name:'Bongle Slime Block',hard:0.1,opaque:false,trans:true,bouncy:true,tab:'dust'});
M('underwart_block','noise:#730a0a:24',{hard:1});
M('tnt',['chisel:#d84a30','tnt:#db3f27','noise:#c8432c:10'],{name:'TNT',hard:.1,tab:'dust'});
// ---- wood
for(const w in WOODS){ const [p,b,l]=WOODS[w]; M(w+'_log',[`rings:${p}:${b}`,`bark:${b}`,`rings:${p}:${b}`],{hard:2,...axe}); M(w+'_planks',`planks:${p}`,{hard:2,...axe}); M(w+'_leaves',`leaves:${l}`,{hard:.2,tool:'shears',leaves:w}); }
// ---- glass, colour sets
M('glass','glass:#dff3f7',{hard:.3,opaque:false,clear:true,drop:null});
for(const c in COLORS) M(c+'_wool',`wool:${COLORS[c]}`,{hard:.8,tool:'shears',tab:'colour'});
M('terracotta','noise:#985e44:6',{hard:1.25,...pick,tab:'colour'});
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.substr(i,2),16)*(1-t)+parseInt(b.substr(i,2),16)*t).toString(16).padStart(2,'0')).join('');
for(const c in COLORS) M(c+'_terracotta',`noise:${mix(COLORS[c],'#985e44',.5)}:6`,{hard:1.25,...pick,tab:'colour'});
for(const c in COLORS) M(c+'_concrete',`noise:${COLORS[c]}:2`,{hard:1.8,...pick,tab:'colour'});
for(const c in COLORS) M(c+'_glass',`stained:${COLORS[c]}`,{name:cap(c)+' Stained Glass',hard:.3,opaque:false,trans:true,drop:null,tab:'colour'});
// ---- plastics age
for(const c in COLORS) M(c+'_plastic',`plastic:${COLORS[c]}`,{hard:1,...pick,tab:'industry'});
M('asphalt','noise:#2b2b2e:18',{hard:2,...pick,tab:'industry',fast:1.25});
M('reinforced_plate','panel:#5d6670',{hard:12,tool:'pick',lvl:3,blast:200,tab:'industry'});
// ---- added later: always append, saved worlds store these ids
ore('copper','#d9713c',2); ore('sulphur','#e8dc3a',1,'sulphur',3); M('copper_block','panel:#c9693a',{name:'Block of Copper',hard:4,tool:'pick',lvl:2});
M('hull','plastic:#e6eaee',{name:'Aircraft Hull',hard:2.5,tool:'pick',lvl:1,tab:'industry'});
if(nextMat>255) throw Error('too many materials '+nextMat);

// ======== model blocks ========
// Models are lists of [x0,y0,z0,x1,y1,z1,texture] in sixteenths, drawn facing north.
export function rotBox(b,f){ let [x0,y0,z0,x1,y1,z1,t]=b;
  if(f===U) return [x0,16-z1,y0,x1,16-z0,y1,t]; if(f===D) return [x0,z0,16-y1,x1,z1,16-y0,t];
  for(let i=0;i<f;i++) [x0,z0,x1,z1]=[16-z1,x0,16-z0,x1];
  return [x0,y0,z0,x1,y1,z1,t]; }
const rot=(bs,f)=>f?bs.map(b=>rotBox(b,f)):bs;
const T={iron:'noise:#c9ccd0:10',dark:'noise:#3a3d42:14',stone:'noise:#8a8a8b:12',wood:'planks:#b8945f',steel:'panel:#8a939c',glow:'flat:#fff3c4',on:'flat:#ff4dff',off:'flat:#5c1a61',red:'flat:#d6372b',blk:'flat:#17181b',grn:'flat:#46e06a',cop:'noise:#c87a4a:12',scr:'flat:#0f2b3a'};
const flat={solid:false}, none=[];

X('water',{render:'liquid',solid:false,tex:'water:#2f62d9',hard:Infinity,fluid:'water',tab:null}); X('lava',{render:'liquid',solid:false,tex:'lava:#e0560f',hard:Infinity,fluid:'lava',light:15,tab:null});
// --- magical dust mechanisms.
const attach=(m,bs)=>rot(bs,m&7);
X('torch',{...flat,hard:0,light:14,tab:'deco',attach:1,model:m=>(m&7)===D?[[7,0,7,9,9,9,T.wood],[7,9,7,9,11,9,T.glow]]:attach(m,[[7,3,0,9,11,3,T.wood],[7,11,1,9,13,3,T.glow]])});
X('dust_wire',{...flat,name:'Magical Dust Trail',item:'magical_dust',drop:'magical_dust',hard:0,floor:1,tab:null,model:(m,g)=>{ const t='dustline:'+(m&15), c=g.conn?g.conn():[1,1,1,1]; const o=[[6,0,6,10,.6,10,t]]; const k=c.some(v=>v);
  if(c[0]||!k)o.push([7,0,0,9,.5,6,t]); if(c[1]||!k)o.push([10,0,7,16,.5,9,t]); if(c[2]||!k)o.push([7,0,10,9,.5,16,t]); if(c[3]||!k)o.push([0,0,7,6,.5,9,t]);
  for(let i=0;i<4;i++) if(c[i]===2) o.push(rotBox([7,0,0,9,16,.5,t],i)); return o; }});
const dl=on=>on?T.on:T.off;
X('dust_torch',{...flat,name:'Magical Dust Torch',hard:0,tab:'dust',attach:1,lightOf:m=>m&8?7:0,place:8,model:m=>(m&7)===D?[[7,0,7,9,8,9,T.wood],[6.5,8,6.5,9.5,11,9.5,dl(m&8)]]:attach(m,[[7,3,0,9,10,3,T.wood],[6.5,10,.5,9.5,13,3.5,dl(m&8)]])});
X('lever',{...flat,hard:.5,tab:'dust',attach:2,model:m=>attach(m,[[5,4,0,11,12,3,'cobble:#7a7a7a:#4e4e50'],m&8?[7,8,3,9,15,5,T.wood]:[7,1,3,9,8,5,T.wood]])});
for(const [k,t] of [['stone','noise:#7f7f80:14'],['wood',T.wood]]) X(k+'_button',{...flat,hard:.5,tab:'dust',attach:2,button:k==='wood'?30:20,model:m=>attach(m,[[5,6,0,11,10,m&8?1:2.5,t]])});
for(const [k,t,n] of [['stone','noise:#7f7f80:14','Stone Pressure Plate'],['wood',T.wood,'Wooden Pressure Plate'],['light','noise:#f9e14a:10','Light Weighted Plate'],['heavy',T.iron,'Heavy Weighted Plate']]) X(k+'_plate',{...flat,name:n,hard:.5,floor:1,tab:'dust',plate:k,ticks:1,model:m=>[[1,0,1,15,(m&15)?.6:1.5,15,t]]});
X('tripwire_hook',{...flat,hard:.3,tab:'dust',attach:3,ticks:1,model:m=>attach(m,[[6,1,0,10,9,2,T.wood],[7,4,2,9,6,m&8?5:7,T.iron]])});
X('string_wire',{...flat,name:'Tripwire',item:'string',drop:'string',hard:0,tab:null,model:()=>[[0,1,7.7,16,1.5,8.3,'flat:#dddddd'],[7.7,1,0,8.3,1.5,16,'flat:#dddddd']]});
X('daylight_sensor',{hard:.2,tab:'dust',ticks:1,model:m=>[[0,0,0,16,5,16,T.wood],[1,5,1,15,6,15,m&16?'panel:#6d7f9a':'panel:#c9b98a']]});
X('repeater',{...flat,name:'Dust Repeater',solid:true,hard:0,floor:1,tab:'dust',facing:4,model:m=>rot([[0,0,0,16,2,16,'noise:#a5a5a6:8'],[7,2,2,9,7,4,dl(m&16)],[7,2,6+((m>>2)&3)*2,9,m&32?4:7,8+((m>>2)&3)*2,m&32?T.blk:dl(m&16)]],m&3)});
X('comparator',{name:'Dust Comparator',hard:0,floor:1,tab:'dust',facing:4,ticks:1,model:m=>rot([[0,0,0,16,2,16,'noise:#a5a5a6:8'],[7,2,2,9,m&4?7:4.5,4,dl(m&4)],[3,2,11,5,7,13,dl(m&16)],[11,2,11,13,7,13,dl(m&16)]],m&3)});
X('dust_lamp',{name:'Magical Dust Lamp',render:'state',opaque:true,hard:.3,tab:'dust',lightOf:m=>m&1?15:0,tex:'sparkle:#5a3a24:#8a6a4a',tex2:'sparkle:#d99a4a:#fff6c8'});
X('note_block',{render:'state',opaque:true,hard:.8,tool:'axe',tab:'dust',tex:'note:#7a4d33'}); X('jukebox',{render:'state',opaque:true,hard:2,tool:'axe',tab:'deco',tex:['disc:#7a4d33','note:#7a4d33','planks:#7a4d33']});
const pbody='cobble:#7a7a7a:#4e4e50';
for(const st of ['','sticky_']) X(st+'piston',{hard:.5,tab:'dust',facing:6,model:m=>rot(m&8?[[0,0,4,16,16,16,pbody]]:[[0,0,0,16,16,4,st?'panel:#7fc06a':T.wood],[0,0,4,16,16,16,pbody]],m&7)});
X('piston_head',{hard:.5,tab:null,drop:null,model:m=>rot([[0,0,0,16,16,4,m&8?'panel:#7fc06a':T.wood],[6,6,4,10,10,20,T.wood]],m&7)});
for(const k of ['dispenser','dropper']) X(k,{hard:3.5,...pick,opaque:true,tab:'dust',facing:6,te:9,model:m=>rot([[0,0,0,16,16,16,pbody],k==='dropper'?[5,5,-.2,11,11,0,T.blk]:[4,6,-.2,12,10,0,T.blk],[5,11,-.2,7,13,0,T.blk],[9,11,-.2,11,13,0,T.blk]],m&7)});
X('hopper',{hard:3,...pick,tab:'dust',te:5,ticks:1,facing:7,model:m=>{const f=m&7;return [[0,10,0,16,16,2,T.dark],[0,10,14,16,16,16,T.dark],[0,10,2,2,16,14,T.dark],[14,10,2,16,16,14,T.dark],[2,10,2,14,11,14,T.dark],[4,4,4,12,10,12,T.dark],f===D?[6,0,6,10,4,10,T.dark]:rotBox([6,4,0,10,8,4,T.dark],f)];}});
X('observer',{hard:3,...pick,opaque:true,tab:'dust',facing:6,model:m=>rot([[0,0,0,16,16,16,pbody],[3,9,-.2,6,12,0,T.red],[10,9,-.2,13,12,0,T.red],[4,4,-.2,12,6,0,T.blk],[6,6,16,10,10,16.2,dl(m&8)]],m&7)});
const railTex={rail:T.iron,powered_rail:'noise:#f9d14a:12',detector_rail:'noise:#a02a2a:12',activator_rail:'noise:#5a3a3a:12'};
export const railModel=(shape,t,on)=>{ shape%=10; if(shape>=6){ // curves join two sides
    const sides=[[S,E],[S,W],[N,W],[N,E]][shape-6], o=[]; for(const s of sides) o.push(rotBox([3,1,0,4.5,2,9,t],s),rotBox([11.5,1,0,13,2,9,t],s)); o.push([5,0,5,11,1,11,T.wood]); return o; }
  const o=[]; const asc=shape>=2; const d=asc?[E,W,N,S][shape-2]:(shape===1?E:N);
  if(asc){ for(let i=0;i<4;i++){ const y=(3-i)*4; o.push([3,y,i*4,4.5,y+4,i*4+4,t],[11.5,y,i*4,13,y+4,i*4+4,t],[1,y,i*4+1,15,y+2,i*4+3,on?T.on:T.wood]); } }
  else o.push([3,1,0,4.5,2,16,t],[11.5,1,0,13,2,16,t],...[1,5,9,13].map(z=>[1,0,z,15,1,z+2,on?T.on:T.wood]));
  return rot(o,d); };
for(const k in railTex) X(k,{...flat,hard:.7,tab:'dust',floor:1,rail:true,ticks:k==='detector_rail'?1:0,model:m=>railModel(m&15,railTex[k],m&16)});
// --- containers and stations
const chest=t=>m=>rot([[1,0,1,15,10,15,t],[1,10,1,15,15,15,t],[7,8,0,9,12,1,T.iron]],m&3);
X('chest',{hard:2.5,tool:'axe',tab:'deco',te:27,facing:4,model:chest('planks:#a5732d')}); X('trapped_chest',{hard:2.5,tool:'axe',tab:'dust',te:27,facing:4,ticks:1,model:chest('planks:#a5472d')});
X('crafting_table',{render:'state',opaque:true,hard:2.5,tool:'axe',tab:'deco',station:'table',tex:['grid:#b8945f','tools:#b8945f','planks:#b8945f']});
const mach=(k,name,front,o)=>X(k,{name,hard:3.5,tool:'pick',tab:'industry',facing:4,machine:true,...o,model:m=>rot(front(m),m&3)});
mach('furnace','Furnace',m=>[[0,0,0,16,16,16,pbody],[3,2,-.2,13,7,0,m&8?'sparkle:#5c1f0e:#ff8a1c':T.blk],[3,9,-.2,13,11,0,T.blk]],{te:3,opaque:true,tab:'deco',lightOf:m=>m&8?13:0});
// --- openings
const wt=w=>`planks:${WOODS[w][0]}`;
const door=(t,h)=>m=>{ const op=m&4; const b=[[0,0,13,16,16,16,t],[m&8?12:12,m&8?1:14,12.4,14,m&8?3:16,16.6,T.iron]]; const w=m&8?[[3,8,12.7,13,14,16.3,'glass:#dff3f7']]:[]; return rot([...b,...w],((m&3)+(op?1:0))%4); };
const trap=t=>m=>m&4?rot([[0,0,13,16,16,16,t]],m&3):(m&8?[[0,13,0,16,16,16,t]]:[[0,0,0,16,3,16,t]]);
for(const w in WOODS){ X(w+'_door',{hard:3,tool:'axe',tab:'deco',door:'wood',facing:4,model:door(wt(w))}); }
X('iron_door',{hard:5,...pick,tab:'deco',door:'iron',facing:4,model:door('panel:#c9ccd0')});
X('wood_trapdoor',{name:'Trapdoor',hard:3,tool:'axe',tab:'deco',trap:'wood',facing:4,model:trap('planks:#8a6538')}); X('iron_trapdoor',{hard:5,...pick,tab:'deco',trap:'iron',facing:4,model:trap('panel:#c9ccd0')});
const arms=(g,test,mk)=>{const o=[]; for(let i=0;i<4;i++){const d=DIRS[i]; if(test(blocks[g(d[0],0,d[2])]||blocks[0])) o.push(...mk.map(b=>rotBox(b,i)));} return o;};
for(const w in WOODS){ const t=wt(w); X(w+'_fence',{hard:2,tool:'axe',tab:'deco',tall:1.5,fence:1,model:(m,g)=>[[6,0,6,10,16,10,t],...arms(g,b=>b.fence||b.opaque,[[7,12,0,9,15,6,t],[7,6,0,9,9,6,t]])]});
  X(w+'_gate',{name:cap(w)+' Fence Gate',hard:2,tool:'axe',tab:'deco',tall:1.5,fence:1,gate:1,facing:4,model:m=>rot(m&4?[[0,5,7,2,16,9,t],[14,5,7,16,16,9,t],[0,6,0,2,15,7,t],[14,6,0,16,15,7,t]]:[[0,5,7,2,16,9,t],[14,5,7,16,16,9,t],[2,6,7.2,14,9,8.8,t],[2,12,7.2,14,15,8.8,t],[6,9,7.2,10,12,8.8,t]],m&3)}); }
for(const [k,t] of [['cobblestone_wall',pbody],['mossy_cobblestone_wall','cobble:#70805a:#46513a'],['underbrick_fence','brick:#2f171c:#170a0e:4']]) X(k,{hard:2,...pick,tab:'deco',tall:1.5,fence:1,model:(m,g)=>[[4,0,4,12,16,12,t],...arms(g,b=>b.fence||b.opaque,[[5,0,0,11,14,4,t]])]});
for(const [k,t] of [['iron_bars','bars:#a5a8ac'],['glass_pane','glass:#dff3f7']]) X(k,{hard:.3,tab:'deco',pane:1,drop:k==='glass_pane'?null:k,model:(m,g)=>{const a=arms(g,b=>b.pane||b.opaque||b.clear,[[7,0,0,9,16,7,t]]); return a.length?[[7,0,7,9,16,9,t],...a]:[[7,0,0,9,16,16,t],[0,0,7,16,16,9,t]];}});
X('ladder',{hard:.4,...flat,tool:'axe',tab:'deco',attach:3,climb:1,model:m=>attach(m,[[2,0,0,4,16,2,T.wood],[12,0,0,14,16,2,T.wood],...[2,6,10,14].map(y=>[2,y-1,.5,14,y+1,1.5,T.wood])])});
X('vines',{hard:.2,...flat,tool:'shears',tab:'plants',attach:3,climb:1,model:m=>attach(m,[[0,0,.2,16,16,.6,'leavesgap:#3f7a24']])});
X('cobweb',{hard:4,...flat,render:'cross',tab:'deco',tex:'web:#eeeeee',drop:'string',slowIn:.15});
X('bed',{hard:.2,tab:'deco',facing:4,bed:1,model:m=>rot(m&8?[[0,3,0,16,8,16,'wool:#a12722'],[2,8,1,14,10,8,'wool:#eceff1'],[0,0,0,3,3,3,T.wood],[13,0,0,16,3,3,T.wood]]:[[0,3,0,16,8,16,'wool:#a12722'],[0,0,13,3,3,16,T.wood],[13,0,13,16,3,16,T.wood]],m&3)});
X('cake',{hard:.5,tab:'deco',floor:1,drop:null,model:m=>[[1+(m&7)*2,0,1,15,4,15,'noise:#8f4a24:10'],[1+(m&7)*2,4,1,15,8,15,'cake:#f3efe6']]});
X('cauldron',{hard:2,...pick,tab:'deco',model:m=>[[0,3,0,16,16,2,T.dark],[0,3,14,16,16,16,T.dark],[0,3,2,2,16,14,T.dark],[14,3,2,16,16,14,T.dark],[2,3,2,14,4,14,T.dark],[0,0,0,3,3,3,T.dark],[13,0,0,16,3,3,T.dark],[0,0,13,3,3,16,T.dark],[13,0,13,16,3,16,T.dark],...(m&3?[[2,4,2,14,5+(m&3)*3,14,'water:#2f62d9']]:[])]});
X('anvil',{hard:5,...pick,tab:'deco',facing:4,station:'anvil',falls:true,model:m=>rot([[2,0,2,14,4,14,T.dark],[5,4,4,11,10,12,T.dark],[3,10,0,13,16,16,T.dark]],m&3)});
X('enchanting_table',{hard:5,...pick,tab:'deco',station:'enchant',light:7,model:()=>[[0,0,0,16,12,16,'noise:#170f27:22'],[1,12,1,15,12.4,15,'wool:#a12722'],[4,13.5,5,12,15,11,'books:#b8945f']]});
X('brewing_stand',{hard:.5,...pick,tab:'deco',station:'brew',light:1,model:()=>[[7,0,7,9,14,9,'flat:#f7c54a'],[1,0,9,6,2,14,pbody],[10,0,9,15,2,14,pbody],[5,0,1,11,2,6,pbody],[2,2,10,5,8,13,'glass:#dff3f7'],[11,2,10,14,8,13,'glass:#dff3f7']]});
X('beacon',{hard:3,tab:'deco',light:15,model:()=>[[0,0,0,16,3,16,'noise:#170f27:22'],[3,3,3,13,13,13,'sparkle:#58d6d0:#ffffff'],[1,13,1,15,14,15,'glass:#dff3f7']]});
X('glow_rod',{hard:0,...flat,tab:'deco',attach:1,light:14,model:m=>rot([[6,6,0,10,10,1,'noise:#a97ca9:8'],[7,7,1,9,9,16,'flat:#fdf6e8']],m&7)});
X('spawner',{hard:5,...pick,tab:'deco',drop:null,ticks:1,model:()=>[[0,0,0,16,16,16,'bars:#23405a'],[5,3,5,11,9,11,'sparkle:#5c1f0e:#ff8a1c']]});
X('flower_pot',{hard:0,tab:'deco',floor:1,model:()=>[[5,0,5,11,6,11,'noise:#7c4536:10'],[7,6,7,9,10,9,'noise:#4f8a2c:20'],[6,10,6,10,14,10,'noise:#d63a3a:20']]});
X('sign',{hard:1,tool:'axe',tab:'deco',...flat,facing:4,sign:1,model:m=>rot([[7,0,7,9,8,9,T.wood],[1,8,7,15,16,9,T.wood]],m&3)});
// --- plants
const plant=(k,tex,o={})=>X(k,{...flat,render:'cross',hard:0,tab:'plants',tex,plant:1,...o});
for(const [k,c] of [['dandelion','#ffec4f'],['poppy','#e8302a'],['blue_orchid','#2abffd'],['allium','#b878ed'],['azure_bluet','#f7f7f7'],['red_tulip','#ed3a2a'],['orange_tulip','#f0761a'],['pink_tulip','#eeb1ee'],['oxeye_daisy','#ffffff'],['cornflower','#466aeb']]) plant(k,`flower:${c}`);
plant('tall_grass','blades:#5f9f3a',{drop:'wheat_seeds',chance:.15,replace:1}); plant('fern','blades:#4c7f3a',{drop:'wheat_seeds',chance:.15,replace:1}); plant('dead_bush','twigs:#7b5a2c',{drop:'stick',replace:1});
for(const w in WOODS) plant(w+'_sapling',`sapling:${WOODS[w][2]}:${WOODS[w][1]}`,{sapling:w});
plant('red_mushroom','shroom:#d42a24'); plant('brown_mushroom','shroom:#9a7357',{light:1}); plant('sugar_cane','cane:#8fbf5a',{stack:1});
for(const [k,c,s,p] of [['wheat','#d5b84a','wheat_seeds','wheat_crop'],['carrot','#f08a1c','carrot','carrots'],['potato','#c8a04a','potato','potatoes'],['beetroot','#a33a3f','beetroot_seeds','beetroots'],['underwart','#a01e1e','underwart','underwart_crop']])
  X(p,{...flat,render:'crop',hard:0,crop:k,seed:s,item:s,drop:s,tab:null,ticksRandom:1,tex:`crop:#4f9a2c:${c}:0`,stages:[0,1,2,3].map(i=>tile(`crop:#4f9a2c:${c}:${i}`))});
X('farmland',{hard:.6,tool:'shovel',drop:'dirt',tab:null,model:m=>[[0,0,0,16,15,16,m&1?'furrow:#4a3220':'furrow:#7b5a3c']]});
X('cactus',{hard:.4,tab:'plants',hurts:1,stack:1,model:()=>[[1,0,1,15,16,15,'pillar:#5a8a2a']]});
X('lily_pad',{hard:0,tab:'plants',model:()=>[[1,0,1,15,.5,15,'noise:#2a7a2a:20']]});
// ======== industry ========
const vent=[2,13,-.2,14,14.5,0,T.blk];
mach('generator','Fuel Generator',m=>[[0,0,0,16,12,16,'panel:#c9502a'],[2,12,3,6,16,7,T.dark],[8,12,3,14,14,13,T.dark],[2,3,-.3,9,9,0,T.blk],[11,5,-.4,14,8,0,m&8?T.grn:T.red]],{te:2,gen:60,lightOf:m=>m&8?4:0});
X('cable',{name:'Power Cable',hard:.3,...flat,tab:'industry',cable:1,model:(m,g)=>{const o=[[6,6,6,10,10,10,T.cop]]; for(let i=0;i<6;i++){const d=DIRS[i],b=blocks[g(d[0],d[1],d[2])]; if(b&&(b.cable||b.gen!==undefined||b.use||b.battery)) o.push(rotBox([6.5,6.5,0,9.5,9.5,6,T.blk],i));} return o;}});
mach('refinery','Shale Refinery',m=>[[0,0,0,16,4,16,T.dark],[1,4,2,7,16,8,T.steel],[9,4,2,15,13,8,T.steel],[3,4,9,13,15,15,'panel:#b9a23a'],[7,8,4,9,10,6,T.cop],[3,1,-.3,13,3.5,0,m&8?'sparkle:#5c1f0e:#ff8a1c':T.blk]],{te:5,lightOf:m=>m&8?9:0});
mach('polymerizer','Polymerizer',m=>[[0,0,0,16,3,16,T.dark],[2,3,2,14,14,14,'panel:#3f8f8a'],[4,14,4,12,16,12,T.steel],[5,5,1,11,11,2,m&8?T.grn:T.scr],[14,5,6,16,9,10,T.cop]],{te:3,use:20});
mach('extruder','Filament Extruder',m=>[[0,0,0,16,6,16,T.dark],[1,6,5,8,13,12,'panel:#a14a8f'],[8,8,7,13,10,10,T.cop],[12,6,4,15,14,13,'plastic:#eceff1'],[3,2,-.3,6,4,0,m&8?T.grn:T.red]],{te:2,use:15});
mach('printer','3D Printer',m=>[[0,0,0,16,3,16,T.dark],[0,3,0,2,16,2,'panel:#f0761a'],[14,3,0,16,16,2,'panel:#f0761a'],[0,3,14,2,16,16,'panel:#f0761a'],[14,3,14,16,16,16,'panel:#f0761a'],[0,14,0,16,16,2,T.steel],[0,14,14,16,16,16,T.steel],[0,14,2,2,16,14,T.steel],[14,14,2,16,16,14,T.steel],[2,3,2,14,3.6,14,'grid:#4a5a6a'],[7,m&8?6:10,7,9,14,9,T.cop],[2,11,7,14,12,9,T.steel],...(m&8?[[5,3.6,5,11,6,11,'plastic:#70b919']]:[])],{te:2,use:30,lightOf:m=>m&8?6:0});
mach('crusher','Rock Crusher',m=>[[0,0,0,16,8,16,T.steel],[0,8,0,16,16,3,T.dark],[0,8,13,16,16,16,T.dark],[0,8,3,3,16,13,T.dark],[13,8,3,16,16,13,T.dark],[4,9,5,12,12,7,T.iron],[4,9,9,12,12,11,T.iron],[6,3,-.3,10,5,0,m&8?T.grn:T.red]],{te:2,use:15});
mach('electric_furnace','Electric Furnace',m=>[[0,0,0,16,16,16,T.steel],[3,4,-.3,13,12,0,m&8?'sparkle:#5c1f0e:#ff8a1c':T.scr]],{te:2,use:25,opaque:true,lightOf:m=>m&8?10:0});
mach('battery','Battery Bank',m=>[[0,0,0,16,14,16,'panel:#2c3a46'],[2,14,3,5,16,6,T.red],[11,14,3,14,16,6,T.blk],[3,3,-.3,13,4+(((m>>4)&7)),0,T.grn]],{battery:20000});
X('solar_panel',{hard:1,...pick,tab:'industry',gen:12,model:()=>[[7,0,7,9,8,9,T.steel],[0,8,0,16,10,16,T.steel],[1,10,1,15,10.4,15,'panel:#1b3f86']]});
mach('wind_turbine','Wind Turbine',()=>[[6,0,6,10,16,10,T.steel],[4,9,2,12,15,12,'plastic:#eceff1'],[7,11,0,9,13,2,T.dark],[7.3,13,.4,8.7,30,1.2,'plastic:#eceff1'],[-6,5,.4,7.3,6.4,1.2,'plastic:#eceff1'],[8.7,5,.4,22,6.4,1.2,'plastic:#eceff1']],{gen:20});
mach('water_wheel','Water Wheel',()=>[[0,6,6,16,10,10,T.wood],[1,0,2,3,16,14,T.wood],[13,0,2,15,16,14,T.wood],[3,0,6,13,3,10,T.wood],[3,13,6,13,16,10,T.wood],[3,6,1,13,10,4,T.wood],[3,6,12,13,10,15,T.wood]],{gen:25,tool:'axe'});
mach('dust_dynamo','Dust Dynamo',m=>[[0,0,0,16,4,16,T.steel],[2,4,2,14,12,14,'noise:#c87a4a:12'],[4,12,4,12,14,12,dl(m&8)],[5,5,1.6,11,11,2,dl(m&8)]],{gen:40});
mach('dust_reactor','Magical Dust Reactor',m=>[[0,0,0,16,3,16,T.steel],[1,3,1,15,13,15,'panel:#5d6670'],[4,4,.6,12,12,1,m&8?'sparkle:#c414cf:#ff9bff':T.off],[4,4,15,12,12,15.4,m&8?'sparkle:#c414cf:#ff9bff':T.off],[3,13,3,13,16,13,T.steel]],{te:1,gen:400,lightOf:m=>m&8?14:0});
X('electric_lamp',{hard:.3,tab:'industry',use:4,lightOf:m=>m&8?15:0,model:m=>[[2,13,2,14,16,14,T.steel],[3,11,3,13,13,13,m&8?T.glow:'flat:#8a8a80']]});
// ======== printed furniture ========
const F=(k,name,bs,o={})=>X(k,{name,hard:.6,tab:'furniture',facing:4,printed:true,...o,model:m=>rot(typeof bs==='function'?bs(m):bs,m&3)});
const pl=c=>'plastic:'+COLORS[c], legs=(t,h,a=1,b=15,w=2)=>[[a,0,a,a+w,h,a+w,t],[b-w,0,a,b,h,a+w,t],[a,0,b-w,a+w,h,b,t],[b-w,0,b-w,b,h,b,t]];
F('chair','Chair',[...legs(pl('orange'),8,2,14),[2,8,2,14,10,14,pl('orange')],[2,10,12,14,20,14,pl('orange')]],{sit:.45});
F('sofa','Sofa',[[0,1,1,16,8,15,'wool:#35399d'],[0,8,11,16,16,15,'wool:#35399d'],[1,8,2,15,9.5,11,'wool:#3aafd9']],{sit:.42});
F('stool','Bar Stool',[[4,0,4,12,1,12,T.steel],[7,1,7,9,11,9,T.steel],[3,11,3,13,13,13,pl('red')]],{sit:.6});
F('table','Dining Table',[...legs(pl('white'),14),[0,14,0,16,16,16,pl('white')]]);
F('desk','Desk',[[0,14,0,16,16,16,'planks:#ad5d32'],[1,0,1,5,14,15,pl('gray')],[13,0,1,15,14,15,pl('gray')],[2,9,.6,4,10,1,T.steel]]);
F('floor_lamp','Floor Lamp',m=>[[4,0,4,12,1,12,T.dark],[7,1,7,9,12,9,T.dark],[4,12,4,12,18,12,m&8?'flat:#8a7a50':T.glow]],{lightOf:m=>m&8?0:14,toggle:1});
F('ceiling_light','Ceiling Light',m=>[[7,12,7,9,16,9,T.dark],[3,9,3,13,12,13,m&8?'flat:#8a8a80':T.glow]],{lightOf:m=>m&8?0:15,toggle:1});
F('tv','Television',m=>[[4,0,6,12,1,10,T.blk],[7,1,7,9,3,9,T.blk],[0,3,7,16,14,9,T.blk],[1,4,6.8,15,13,7,m&8?'tvshow:#3aafd9':T.scr]],{lightOf:m=>m&8?8:0,toggle:1});
F('computer','Computer',m=>[[2,0,8,14,1,12,T.dark],[7,1,9,9,4,11,T.dark],[1,4,9,15,14,11,pl('light_gray')],[2,5,8.7,14,13,9,m&8?'tvshow:#70b919':T.scr],[2,0,2,14,1,6,pl('white')]],{lightOf:m=>m&8?6:0,toggle:1});
F('fridge','Fridge',[[1,0,2,15,24,15,pl('white')],[1,15,1.6,15,15.6,2,T.dark],[3,17,.8,4,22,2,T.steel],[3,8,.8,4,14,2,T.steel]],{te:27});
F('wardrobe','Wardrobe',[[0,0,2,16,26,16,'planks:#7a5a34'],[7.6,1,1.6,8.4,25,2,T.blk],[6,12,1,7,15,2,T.iron],[9,12,1,10,15,2,T.iron]],{te:27});
F('stove','Stove',[[0,0,1,16,15,16,pl('white')],[2,3,.6,14,10,1,T.blk],[1,15,2,7,15.5,8,T.blk],[9,15,2,15,15.5,8,T.blk],[1,15,9,7,15.5,15,T.blk],[9,15,9,15,15.5,15,T.blk]],{station:'cook'});
F('sink','Sink',[[1,0,2,15,12,16,pl('white')],[0,12,1,16,14,3,pl('white')],[0,12,13,16,14,16,pl('white')],[0,12,3,3,14,13,pl('white')],[13,12,3,16,14,13,pl('white')],[3,12,3,13,12.6,13,'water:#2f62d9'],[7,14,13,9,18,14,T.steel],[7,17,8,9,18,13,T.steel]]);
F('toilet','Toilet',[[5,0,4,11,5,13,pl('white')],[3,5,1,13,8,12,pl('white')],[5,8,3,11,8.3,10,'water:#2f62d9'],[2,5,12,14,16,16,pl('white')],[4,16,13,6,16.6,15,T.steel]],{sit:.35,flush:1});
F('bathtub','Bathtub',[[0,1,0,16,3,16,pl('white')],[0,3,0,16,11,2,pl('white')],[0,3,14,16,11,16,pl('white')],[0,3,2,2,11,14,pl('white')],[14,3,2,16,11,14,pl('white')],[2,3,2,14,9,14,'water:#2f62d9']],{sit:.3});
F('wall_clock','Wall Clock',[[3,3,15,13,13,16,pl('white')],[7.5,8,14.6,8.5,12,15,T.blk],[5,7.5,14.6,8,8.5,15,T.red]],{solid:false});
F('house_plant','House Plant',[[5,0,5,11,6,11,pl('cyan')],[7,6,7,9,12,9,'noise:#4f8a2c:20'],[3,10,4,8,15,9,'leaves:#4f8a2c'],[8,11,7,13,17,12,'leaves:#4f8a2c'],[5,14,5,11,20,11,'leaves:#4f8a2c']]);
F('book_rack','Book Rack',[[0,0,4,1,16,16,pl('brown')],[15,0,4,16,16,16,pl('brown')],[1,0,4,15,1,16,pl('brown')],[1,8,4,15,9,16,pl('brown')],[1,1,8,14,7,15,'books:#724728'],[2,9,8,15,15,15,'books:#724728']]);
F('garden_gnome','Garden Gnome',[[5,0,5,7,2,10,T.blk],[9,0,5,11,2,10,T.blk],[5,2,5,11,8,11,pl('blue')],[5,8,5,11,12,11,'flat:#e8b796'],[5,6,4,11,10,5,'wool:#eceff1'],[4,12,4,12,14,12,pl('red')],[6,14,6,10,17,10,pl('red')],[7,17,7,9,20,9,pl('red')],[7,9.5,4,9,11,5,'flat:#d98a6a']]);
F('goat_statue','Lucky Goat Statue',[[3,0,2,13,3,14,'panel:#ece6df'],...[[4,3,4],[10,3,4],[4,3,11],[10,3,11]].map(([x,y,z])=>[x,y,z,x+2,y+4,z+2,'noise:#f9e14a:12']),[4,7,4,12,12,13,'noise:#f9e14a:12'],[5,11,1,11,16,6,'noise:#f9e14a:12'],[5,16,4,6.5,20,5.5,T.dark],[9.5,16,4,11,20,5.5,T.dark]]);
F('rug','Rug',[[0,0,0,16,1,16,'chisel:#a12722']],{solid:false});
// ======== salvage from a plane crash ========
const BAG=['#7a3b2e','#35399d','#546d1b','#c8a03a'];
X('suitcase',{hard:.5,tab:'deco',te:9,facing:4,model:m=>{ const t='wool:'+BAG[(m>>2)&3]; return rot([[1,0,4,15,10,12,t],[.8,4,3.8,15.2,5,12.2,T.dark],[6,10,7,7,12,9,T.dark],[9,10,7,10,12,9,T.dark],[6,12,7,10,13,9,T.dark],[3,6,3.6,5,8,4,T.iron],[11,6,3.6,13,8,4,T.iron]],m&3); }});
X('plane_seat',{name:'Aeroplane Seat',hard:.6,tab:'furniture',facing:4,sit:.45,model:m=>rot([[3,0,3,5,6,13,T.steel],[11,0,3,13,6,13,T.steel],[1,6,1,15,9,13,'wool:#35399d'],[1,9,12,15,22,15,'wool:#35399d'],[3,18,11.4,13,22,12,'wool:#eceff1'],[0,9,2,2,11,13,T.dark],[14,9,2,16,11,13,T.dark]],m&3)});
X('jet_engine',{name:'Jet Engine',hard:3,tool:'pick',tab:'industry',facing:4,salvage:[['iron_ingot',6],['copper_ingot',4],['cable',4],['fuel_canister',1]],model:m=>rot([[1,1,-6,15,15,20,'panel:#c9ced3'],[3,0,-5,13,16,19,'panel:#c9ced3'],[2,2,-6.4,14,14,-6,T.blk],[7,3,-7,9,13,-6.4,T.steel],[3,7,-7,13,9,-6.4,T.steel],[4,4,20,12,12,25,T.dark],[1,15,2,15,16.4,6,'panel:#a12722']],m&3)});
X('flight_recorder',{name:'Flight Recorder',hard:1.5,tab:'deco',facing:4,recorder:1,model:m=>rot([[2,0,3,14,8,13,'panel:#f0761a'],[4,2,2.6,12,6,3,T.scr],[5,8,6,11,9,10,T.dark],[3,3,13,6,6,14,T.iron]],m&3)});

export const ID={}; for(const k in byKey) ID[k]=byKey[k].id;
for(const k in byKey){ const b=byKey[k]; if(b.tex2){const t=tile(b.tex2); b.tiles2=[t,t,t,t,t,t];} }
export const OPAQUE=new Uint8Array(1024); for(const b of blocks) if(b) OPAQUE[b.id]=b.opaque&&(b.render==='cube'||b.render==='state'||b.opaque===true&&b.render==='model')?1:0;
export const isMat=id=>id>0&&id<255;
export const MICRO=255;                  // reserved id: sculpted cell, content lives in chunk.micro
blocks[MICRO]={id:MICRO,key:'micro',name:'Sculpted voxels',solid:true,opaque:false,render:'micro',light:0,hard:1};
export const FACE_SHADE=[.8,.68,.8,.68,1,.52];
const noWorld=()=>0;
// Register every texture the models can ask for, so the atlas is complete before the first frame.
for(const b of blocks) if(b&&b.model) for(let m=0;m<64;m++) for(const x of b.model(m,noWorld)) tile(x[6]);
for(const b of blocks) if(b&&b.cable) b.model(0,()=>ID.cable).forEach(x=>tile(x[6]));
for(let i=0;i<16;i++) tile('dustline:'+i);
