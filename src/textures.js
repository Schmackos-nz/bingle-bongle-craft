// Every texture is painted here from its spec string, e.g. "brick:#96614f:#b5aaa2:4".
import {TILES} from './blocks.js';
import {hash} from './noise.js';
import * as THREE from 'three';
import {bake,families,waves} from './detail.js';
const S=16, hex=c=>[1,3,5].map(i=>parseInt(c.substr(i,2),16)), cl=v=>v<0?0:v>255?255:v;
export function paint(spec){ const [k,...a]=spec.split(':'), px=new Uint8ClampedArray(S*S*4); let seed=0; for(const c of spec) seed=seed*31+c.charCodeAt(0)|0;
  const r=(x,y,s=0)=>hash(x,y,s,seed), set=(x,y,c,d=0,al=255)=>{ if(x<0||y<0||x>15||y>15) return; const i=(x+y*S)*4; px[i]=cl(c[0]+d);px[i+1]=cl(c[1]+d);px[i+2]=cl(c[2]+d);px[i+3]=al; };
  const each=f=>{for(let y=0;y<S;y++)for(let x=0;x<S;x++)f(x,y);}, c=a[0]&&a[0][0]==='#'?hex(a[0]):[128,128,128], c2=a[1]&&a[1][0]==='#'?hex(a[1]):c, n=(x,y,v)=>(r(x,y)-.5)*v, nz=(v,col=c)=>each((x,y)=>set(x,y,col,n(x,y,v)+(r(x>>1,y>>1,3)-.5)*v*.6)), rect=(x0,y0,x1,y1,col,v=0)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)set(x,y,col,n(x,y,v));};
  switch(k){
    case 'flat': each((x,y)=>set(x,y,c)); break; case 'noise': nz(+a[1]||12); break;
    case 'grass': nz(16,c2); for(let x=0;x<S;x++){ const h=3+(r(x,0,5)*3|0); for(let y=0;y<h;y++) set(x,y,c,n(x,y,24)); } break;
    case 'cobble': { const pts=[]; for(let i=0;i<4;i++)for(let j=0;j<4;j++) pts.push([i*4+r(i,j,1)*3.4,j*4+r(i,j,2)*3.4,(r(i,j,4)-.5)*34]); each((x,y)=>{ let b=99,b2=99,t=0; for(const p of pts){ const dx=Math.min(Math.abs(x-p[0]),16-Math.abs(x-p[0])),dy=Math.min(Math.abs(y-p[1]),16-Math.abs(y-p[1])),d=Math.hypot(dx,dy); if(d<b){b2=b;b=d;t=p[2];}else if(d<b2)b2=d; } b2-b<.9?set(x,y,c2,n(x,y,12)):set(x,y,c,t+n(x,y,12)+(b2-b)*3); }); break; }
    case 'panel': each((x,y)=>{ const e=x===0||y===0?22:x===15||y===15?-28:x===1||y===1?8:x===14||y===14?-10:0; set(x,y,c,e+n(x,y,7)); }); break;
    case 'chisel': each((x,y)=>{ const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5)); set(x,y,c,(d>7?-26:d>6?16:d>4&&d<5?-24:d<2?-20:0)+n(x,y,9)); }); break;
    case 'plastic': each((x,y)=>{ const e=x===0||y===0?26:x===15||y===15?-24:0; set(x,y,c,e+(y%4===0?-7:y%4===1?6:0)); }); rect(2,2,4,2,hex('#ffffff')); break;
    case 'brick': { const h=+a[2]||4,w=h===4?8:16; each((x,y)=>{ const row=y/h|0, X=(x+(row%2)*(w/2))%w; if(y%h===h-1||X===w-1) set(x,y,c2,n(x,y,10)); else set(x,y,c,(r(row,((x+(row%2)*(w/2))/w|0),9)-.5)*22+n(x,y,14)+(y%h===0?12:0)); }); break; }
    case 'strata': each((x,y)=>set(x,y,c,(r(0,y>>1,7)-.5)*34+n(x,y,8)+(y<3?14:y===3?-22:0))); break;
    case 'shale': each((x,y)=>{ const b=(y+(r(x>>2,0,2)*2|0))%4; set(x,y,b===0?c2:c,n(x,y,18)); }); for(let i=0;i<9;i++){const x=r(i,1)*13|0,y=r(i,2)*15|0; rect(x,y,x+2,y,hex('#8a6a2a'),20);} break;
    case 'ore': nz(14); for(let i=0;i<7;i++){ const x=1+r(i,1,8)*12|0,y=1+r(i,2,8)*12|0; for(const [p,q,d] of [[0,0,20],[1,0,0],[0,1,0],[1,1,-26],[2,1,-10],[-1,0,-20]]) if(r(i,p*3+q,6)>.15) set(x+p,y+q,c2,d); } break;
    case 'sparkle': nz(26); for(let i=0;i<34;i++){ const x=r(i,1,8)*16|0,y=r(i,2,8)*16|0; set(x,y,c2,-r(i,3)*30); if(r(i,4)>.6) set(x+1,y,c2,-20); } break;
    case 'ice': each((x,y)=>set(x,y,c,((x+y)%9===0?26:0)+n(x,y,8)+(x===0||y===0?18:0),190)); break;
    case 'pillar': each((x,y)=>set(x,y,c,[-22,6,12,4,-8,8,14,4][x%8]+n(x,y,10))); break;
    case 'moan': nz(20); for(const [x,y] of [[2,3],[9,8],[4,11]]){ rect(x,y,x,y+1,[40,28,20]); rect(x+3,y,x+3,y+1,[40,28,20]); rect(x+1,y+3,x+2,y+4,[30,20,15]); } break;
    case 'face': each((x,y)=>set(x,y,c,[-22,6,12,4,-8,8,14,4][x%8]+n(x,y,10))); for(const [x0,y0,x1,y1] of [[2,4,5,5],[3,3,4,6],[10,4,13,5],[11,3,12,6],[7,7,8,8],[2,10,13,11],[4,12,11,12],[3,9,3,9],[12,9,12,9]]) rect(x0,y0,x1,y1,c2,20); rect(5,10,5,10,c);rect(10,10,10,10,c); break;
    case 'planks': each((x,y)=>{ const row=y>>2; set(x,y,c,(y%4===3?-38:0)+((x+row*5)%16===15?-30:0)+(r(x>>2,y,row)-.5)*20+(r(row,1,4)-.5)*14); }); break;
    case 'books': { each((x,y)=>set(x,y,c,(y%8===7||y%8===0?-10:-60)+n(x,y,8))); const bc=['#a12722','#35399d','#546d1b','#c8a03a','#792aac','#158991','#e8e0c8']; for(const y of [1,9]) for(let x=1;x<15;x++){ const b=hex(bc[r(x>>1,y,5)*7|0]),h=(r(x>>1,y,6)*2|0); for(let j=h;j<6;j++) set(x,y+j,b,(x%2?-16:10)+(j===h+1?30:0)); } break; }
    case 'tnt': nz(14); for(const x of [3,7,11]) for(let y=0;y<16;y++) set(x,y,c,-34); rect(0,5,15,10,[240,236,225],8); for(const [x,p] of [[2,'111010010010'],[6,'101111111101'],[10,'111010010010']]) for(let i=0;i<12;i++) if(p[i]==='1') set(x+i%3,6+(i/3|0),[30,20,20]); break;
    case 'rings': each((x,y)=>{ const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5)); d>7?set(x,y,c2,n(x,y,20)):set(x,y,c,(Math.floor(d)%2?-18:8)+n(x,y,10)); }); break;
    case 'bark': each((x,y)=>set(x,y,c,(r(x,y>>2,3)-.5)*40+(r(x>>1,0,4)-.5)*26)); if(c[0]>200) for(let i=0;i<8;i++){ const x=r(i,1)*13|0,y=r(i,2)*16|0; rect(x,y,x+1+(r(i,3)*3|0),y,[40,38,36]); } break;
    case 'leaves': each((x,y)=>{ const q=r(x>>1,y>>1,3); set(x,y,c,(q-.5)*54+n(x,y,44)-(r(x,y,9)>.86?34:0)); }); break;
    case 'leavesgap': each((x,y)=>{ if(r(x>>1,y>>2,3)>.45) set(x,y,c,n(x,y,50)); else set(x,y,c,0,0); }); break;
    case 'glass': each((x,y)=>{ const e=x===0||y===0||x===15||y===15; if(e) set(x,y,c,-20+n(x,y,10)); else if((x+y===8||x+y===9)&&x>1&&x<7||(x+y===20&&x>8&&x<13)) set(x,y,[255,255,255]); else set(x,y,c,0,0); }); break;
    case 'stained': each((x,y)=>{ const e=x===0||y===0||x===15||y===15; set(x,y,c,e?14:(x+y)%11===0?22:0,e?225:140); }); break;
    case 'wool': each((x,y)=>set(x,y,c,((x+(y>>1)*2)%4<2?7:-7)*(y%2?1:-1)+n(x,y,14))); break;
    case 'water': each((x,y)=>set(x,y,c,Math.sin((x+y*2)*.39)*10+n(x,y,14),165)); break;
    case 'lava': each((x,y)=>{ const q=Math.sin(x*.39+r(0,y>>2)*3)+Math.sin(y*.78+x*.39); set(x,y,c,q*22+n(x,y,30)); if(q>1.1) set(x,y,[255,214,90],n(x,y,30)); }); break;
    case 'note': nz(14); each((x,y)=>{ if(x<2||y<2||x>13||y>13) set(x,y,c,-30+n(x,y,10)); }); rect(6,4,6,10,[24,16,12]); rect(10,3,10,9,[24,16,12]); rect(6,3,10,4,[24,16,12]); rect(4,10,6,11,[24,16,12]); rect(8,9,10,10,[24,16,12]); break;
    case 'disc': nz(14); each((x,y)=>{ const d=Math.hypot(x-7.5,y-7.5); if(d<6) set(x,y,[20,20,24],Math.floor(d)%2?16:0); if(d<2) set(x,y,[210,50,60]); }); break;
    case 'grid': each((x,y)=>set(x,y,c,(x%5===0||y%5===0?-46:0)+n(x,y,12))); break;
    case 'tools': each((x,y)=>set(x,y,c,(y%4===3?-38:0)+n(x,y,16))); rect(3,3,4,12,[90,62,36]); rect(2,2,6,4,[150,150,155]); rect(10,2,11,8,[190,190,196]); rect(9,9,12,12,[90,62,36]); break;
    case 'bars': each((x,y)=>{ if(x%4===1||y%8===3) set(x,y,c,n(x,y,20)-(x%4===1?0:20)); else set(x,y,c,0,0); }); break;
    case 'web': each((x,y)=>{ const d=Math.hypot(x-7.5,y-7.5); (x===y||x===15-y||x===7||y===7||Math.abs(d%4-2)<.45)?set(x,y,c):set(x,y,c,0,0); }); break;
    case 'cake': each((x,y)=>set(x,y,y>9?c:c,n(x,y,10))); for(let i=0;i<9;i++) set(r(i,1)*16|0,r(i,2)*16|0,[214,40,50]); break;
    case 'furrow': each((x,y)=>set(x,y,c,(y%4<2?-22:12)+n(x,y,16))); break;
    case 'tvshow': each((x,y)=>{ const h=9+Math.sin(x*.7)*2; set(x,y,y>h?[70,150,60]:c,n(x,y,14)); }); rect(7,5,9,8,[240,240,240]); rect(6,4,7,6,[240,240,240]); rect(6,3,6,3,[60,60,60]); rect(7,9,7,10,[60,60,60]); rect(9,9,9,10,[60,60,60]); break;
    case 'dustline': { const l=+a[0], v=l?90+l*11:62; each((x,y)=>set(x,y,[v,l?v*.22:20,v],n(x,y,40)+(r(x,y,5)>.8&&l?50:0))); break; }
    // cutout plants
    case 'flower': rect(7,8,7,15,[70,130,50],20); set(6,12,[80,150,60]); set(8,11,[80,150,60]); set(5,11,[80,150,60]); rect(6,4,9,7,c,24); rect(5,5,10,6,c,24); set(7,5,[255,220,90]); set(8,6,[255,220,90]); set(8,5,[230,180,50]); break;
    case 'lawn': case 'blades': for(let i=0;i<13;i++){ let x=1+r(i,1)*14,h=6+r(i,2)*9|0; const l=(r(i,3)-.5)*.5; for(let y=0;y<h;y++){ set(Math.round(x),15-y,c,(y/h-.5)*46+n(i,y,16)); x+=l; } } break;
    case 'twigs': for(let i=0;i<7;i++){ let x=7.5; const l=(i-3)*.42,h=6+r(i,2)*6|0; for(let y=0;y<h;y++){ set(Math.round(x),15-y,c,n(i,y,30)); if(y>2)x+=l; } } break;
    case 'sapling': rect(7,9,8,15,c2,16); each((x,y)=>{ if(y<11&&Math.hypot(x-7.5,(y-6)*1.1)<5.3-r(x,y)*1.6) set(x,y,c,n(x,y,50)); }); break;
    case 'shroom': rect(7,10,8,15,[225,215,200],12); each((x,y)=>{ if(y<11&&y>4&&Math.hypot(x-7.5,(y-10)*1.1)<5) set(x,y,c,n(x,y,20)); }); if(c[0]>180){set(6,7,[255,240,235]);set(9,8,[255,240,235]);set(4,9,[255,240,235]);} break;
    case 'cane': for(const x of [2,7,12]) for(let y=0;y<16;y++){ set(x,y,c,(y+x)%5===0?-34:n(x,y,14)); set(x+1,y,c,((y+x)%5===0?-34:0)-14); } break;
    case 'crop': { const st=+a[2]; for(let i=0;i<6;i++){ const x=1+i*2.6|0,h=3+st*3+(r(i,1)*3|0); for(let y=0;y<h;y++){ const col=st===3&&y>h-5?c2:c; set(x,15-y,col,n(i,y,30)); if(y%3===1) set(x+(i%2?1:-1),15-y,col,-10); } } break; }
    default: console.warn('no painter for',spec); nz(12); }
  return px; }
export let tilePixels=[];
const arr=(data,n,l,aniso)=>{ const t=new THREE.DataArrayTexture(data,n,n,l); t.format=THREE.RGBAFormat; t.magFilter=THREE.LinearFilter; t.minFilter=THREE.LinearMipmapLinearFilter; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.generateMipmaps=true; t.anisotropy=aniso; t.needsUpdate=true; t.onUpdate=()=>{t.image.data=null;}; return t; };
// Paint every tile, then work it up to n x n with relief and shine. Returns colour, relief and the per-tile table.
export function buildAtlas(n=128,aniso=8){ const L=TILES.length,col=new Uint8Array(L*n*n*4),nrm=new Uint8Array(L*n*n*4),tab=new Uint8Array(L*4),F=families(); TILES.forEach((t,i)=>{ const p=tilePixels[i]??=paint(t),f=F[i]; bake(p,t,f,n,i,col,nrm); tab.set([f.metal*255,f.emit*255,f.plant*255,255],i*4); });
  const T=new THREE.DataTexture(tab,L,1); T.needsUpdate=true; return {col:arr(col,n,L,aniso),nrm:arr(nrm,n,L,aniso),tab:T}; }
export function buildNoise(){ const t=new THREE.DataTexture(waves(),256,256); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.magFilter=THREE.LinearFilter; t.minFilter=THREE.LinearMipmapLinearFilter; t.generateMipmaps=true; t.anisotropy=8; t.needsUpdate=true; return t; }
export const avgColor=l=>{ const p=tilePixels[l]; let r=0,g=0,b=0,n=0; for(let i=0;i<p.length;i+=4) if(p[i+3]){r+=p[i];g+=p[i+1];b+=p[i+2];n++;} return [r/n/255,g/n/255,b/n/255]; };
