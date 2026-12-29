export function hash(x,y,z,s=0){ let h=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(z|0,1274126177)^Math.imul(s|0,1103515245); h=Math.imul(h^(h>>>13),1274126177); h^=h>>>16; h=Math.imul(h,2246822519); h^=h>>>13; return (h>>>0)/4294967296; }
export function rng(seed){ let a=seed>>>0; return ()=>{ a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const sm=t=>t*t*(3-2*t);
export function n2(x,z,s){ const X=Math.floor(x),Z=Math.floor(z),u=sm(x-X),v=sm(z-Z); const a=hash(X,0,Z,s),b=hash(X+1,0,Z,s),c=hash(X,0,Z+1,s),d=hash(X+1,0,Z+1,s); return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v; }
export function n3(x,y,z,s){ const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),u=sm(x-X),v=sm(y-Y),w=sm(z-Z);
  const l=(a,b,t)=>a+(b-a)*t, h=(i,j,k)=>hash(X+i,Y+j,Z+k,s);
  return l(l(l(h(0,0,0),h(1,0,0),u),l(h(0,1,0),h(1,1,0),u),v),l(l(h(0,0,1),h(1,0,1),u),l(h(0,1,1),h(1,1,1),u),v),w); }
export function fbm(x,z,s,o=4){ let a=.5,f=1,r=0,t=0; for(let i=0;i<o;i++){ r+=a*n2(x*f,z*f,s+i*17); t+=a; a*=.5; f*=2.03; } return r/t; }
