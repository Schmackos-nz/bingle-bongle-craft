// What bonglers say, which is nothing at all, at length.
const A=['bl','w','fl','gr','sn','b','d','z','m','p','sk','gl','n','h','j','spl','t'],B=['i','o','u','oo','ee','a','e','aw','oi'],C=['ngle','mp','bba','b','rf','nk','zz','ngo','dge','bble','p','nt','lk','m','ff',''],pick=l=>l[Math.random()*l.length|0];
const word=()=>{ let s=''; for(let i=0,n=Math.random()<.35?2:1;i<n;i++) s+=pick(A)+pick(B)+pick(C); return s; };
export function gibberish(){ const s=Array.from({length:1+Math.random()*3|0},word).join(' '); return s[0].toUpperCase()+s.slice(1)+pick(['.','!','?','?!','...']); }
export const laugh=()=>pick(['HA HA HA!','BAHAHAHA!','HEE HEE HEE!','HOO HOO HOO!','Snrk... HAHAHA!','WAHAHAHA!',word().toUpperCase()+'! HA HA!']);
export const scream=()=>pick(['AAAAGH!','WUBBA NOOO!','MY LUGGAGE!','BLORRRGH!','EEEEEK!']);
export const RECORDER=['"...and if you look out of the left window, you will see that the left wing has gone."','"Is that a goat? Why is it chanting?"','"Blimp wubba snork. Snork! SNORK!"','"Captain, the plane is making the noise again." "Turn the radio up."','"We are now cruising at an altitude of not very much."'];
