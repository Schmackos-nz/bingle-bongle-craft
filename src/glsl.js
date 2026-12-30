// Shared shader code: sky, sunlight, shadows, reflections and the world's surface materials. Light is linear and may exceed 1.
import * as THREE from 'three';
const v3=(a,b,c)=>({value:new THREE.Vector3(a,b,c)}), f=v=>({value:v}), m4=()=>({value:new THREE.Matrix4()});
export const U={uTex:f(null),uNrm:f(null),uTab:f(null),uNoise:f(null),uDay:f(1),uSky:{value:new THREE.Color(1,1,1)},uFog:{value:new THREE.Color()},uNear:f(60),uFar:f(120),uTime:f(0),uNight:f(0),
  uZen:v3(.1,.28,.8),uHor:v3(.6,.8,1),uSunD:v3(0,1,0),uSunL:v3(0,1,0),uSunC:v3(3,2.8,2.4),uAmb:v3(.5,.6,.8),uDusk:f(0),uDark:f(0),uFlat:f(0),uCam:v3(0,0,0),uInvV:{value:new THREE.Matrix3()},uHand:f(0),uHandSh:f(1),uRaw:f(0),
  uSh0:f(null),uSh1:f(null),uSM0:m4(),uSM1:m4(),uShOn:f(0),tCol:f(null),tDep:f(null),uRVP:m4(),uNF:{value:new THREE.Vector2(.06,600)},uRes:{value:new THREE.Vector2(1,1)},uPom:f(0),uSSR:f(0),uUnder:f(0),uRound:f(0)};
export const common=`precision highp float; precision highp sampler2DArray; precision highp sampler2DShadow;
uniform sampler2D uNoise,tCol,tDep,uTab; uniform sampler2DShadow uSh0,uSh1; uniform mat4 uSM0,uSM1,uRVP; uniform mat3 uInvV; uniform vec2 uNF,uRes;
uniform vec3 uZen,uHor,uSunD,uSunL,uSunC,uAmb,uFog,uCam; uniform float uTime,uNight,uNear,uFar,uDusk,uDark,uFlat,uHand,uHandSh,uRaw,uShOn,uPom,uSSR,uUnder;
float lin(float d){ return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x)); }
vec3 sky(vec3 d){ float y=max(d.y,0.); vec3 c=mix(uHor,uZen,1.-pow(1.-min(y*1.15,1.),2.6)); float s=max(dot(d,uSunD),0.); c+=vec3(1.,.42,.12)*uDusk*(pow(s,5.)*(1.-y)*1.5+pow(1.-y,7.)*.16); c+=uSunC*(pow(s,48.)*.09+pow(s,7.)*.03)*(1.-uDark); if(d.y<0.) c=mix(c,uHor*vec3(.62,.66,.6),min(-d.y*3.,1.)*.45); return mix(c,uFog,uFlat); }
float tap9(sampler2DShadow m,vec3 c,float r){ float s=0.; vec2 t=r/vec2(textureSize(m,0)); s+=texture(m,vec3(c.xy+vec2(-1.,-1.)*t,c.z)); s+=texture(m,vec3(c.xy+vec2(-1.,0.)*t,c.z)); s+=texture(m,vec3(c.xy+vec2(-1.,1.)*t,c.z)); s+=texture(m,vec3(c.xy+vec2(0.,-1.)*t,c.z)); s+=texture(m,vec3(c.xy+vec2(0.,0.)*t,c.z)); s+=texture(m,vec3(c.xy+vec2(0.,1.)*t,c.z)); s+=texture(m,vec3(c.xy+vec2(1.,-1.)*t,c.z)); s+=texture(m,vec3(c.xy+vec2(1.,0.)*t,c.z)); s+=texture(m,vec3(c.xy+vec2(1.,1.)*t,c.z)); return s/9.; }
bool inside(vec3 c){ return all(greaterThan(c,vec3(.01)))&&all(lessThan(c,vec3(.99))); }
float shadow(vec3 rel,vec3 N,float D,float open){ if(uHand>.5) return uHandSh; if(uShOn<.5) return open; float g=1.-abs(dot(N,uSunL)); vec3 c=(uSM0*vec4(rel+N*(.03+.05*g),1.)).xyz; if(inside(c)) return tap9(uSh0,c,1.1); c=(uSM1*vec4(rel+N*(.12+.22*g),1.)).xyz; if(inside(c)) return tap9(uSh1,c,.9); return open; }
// march a reflection through what is already on screen
vec4 ssr(vec3 rel,vec3 R,float D,int n){ float t=.12+D*.02,pt=0.,j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))); t*=.7+.6*j; for(int i=0;i<n;i++){ vec3 p=rel+R*t; vec4 q=uRVP*vec4(p,1.); if(q.w<.1) break; vec2 u=q.xy/q.w*.5+.5; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) break; float z=lin(textureLod(tDep,u,0.).r),d=q.w-z; if(d>0.&&d<(t-pt)*1.3+.25){ float a=pt,b=t; for(int k=0;k<5;k++){ float m=(a+b)*.5; q=uRVP*vec4(rel+R*m,1.); u=q.xy/q.w*.5+.5; if(q.w>lin(textureLod(tDep,u,0.).r)) b=m; else a=m; } vec2 e=smoothstep(vec2(0.),vec2(.12),u)*smoothstep(vec2(0.),vec2(.12),1.-u); return vec4(min(textureLod(tCol,u,0.).rgb,vec3(12.)),e.x*e.y); } pt=t; t*=1.+3.4/float(n)+.02; t+=.03; } return vec4(0.); }
float ggx(vec3 N,vec3 V,vec3 L,float r){ vec3 H=normalize(V+L); float a=max(r*r,.004),h=max(dot(N,H),0.),l=max(dot(N,L),0.),d=h*h*(a*a-1.)+1.; return a*a/(3.14*d*d)*l/(4.*mix(1.,max(dot(L,H),.1),.9)*max(l+.1,.2)); }
vec3 aces(vec3 x){ return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.); }
vec3 waveN(vec2 p){ vec2 g=vec2(0.); g+=texture(uNoise,p*.021+uTime*vec2(.006,.004)).xy-.5; g+=(texture(uNoise,p*.06+uTime*vec2(-.011,.013)).xy-.5)*.8; g+=(texture(uNoise,p*.19+uTime*vec2(.03,-.021)).xy-.5)*.45; return normalize(vec3(g.x*.5,1.,g.y*.5)); }
`;
export const worldVS=`attribute vec3 uvl; attribute vec4 lit,nrm; varying vec3 vU,vL,vV,vP,vN,vM; varying float vF; uniform float uTime; uniform vec3 uCam;
void main(){ vU=uvl; vP=position; vM=nrm.xyz; vN=mat3(modelMatrix)*nrm.xyz; vL=lit.xyz; vF=lit.w; vec3 q=position; vec4 w=modelMatrix*vec4(q,1.); if(lit.w>.9){ q.y+=sin(uTime*1.6+w.x*.8+w.z*.6)*.03-.03; } else if(lit.w>.4){ q.x+=sin(uTime*1.7+w.x+w.z*.7)*.05; q.z+=cos(uTime*1.3+w.x*.6)*.025; } else if(lit.w>.3){ float d=distance(w.xyz,uCam),k=1.-smoothstep(24.,42.,d); q.x+=(sin(uTime*2.1+w.x*1.3+w.z)*.05+sin(uTime*.7+w.x*.2)*.05)*k; q.y-=TUFT*(1.-k); }
  vec4 p=modelViewMatrix*vec4(q,1.); vV=p.xyz; gl_Position=projectionMatrix*p; }`;
export const worldFS=`${common} uniform sampler2DArray uTex,uNrm; uniform float uLoc,uGlow; varying vec3 vU,vL,vV,vP,vN,vM; varying float vF;
// smoothed ground has no flat faces to lay a texture on: project it from three sides and blend
void three(float lay,vec3 w,vec3 a,vec3 b,out vec4 t,out vec4 n,out vec3 g){ t=vec4(0.);n=vec4(0.);g=vec3(0.); vec3 s=sign(vM);
  if(w.x>0.){ vec3 k=vec3(-s.x,1.,1.); vec3 q=vec3(vP.z*k.x,vP.y,lay); vec2 e=vec2(a.z*k.x,a.y),f=vec2(b.z*k.x,b.y); t+=w.x*textureGrad(uTex,q,e,f); vec4 m=textureGrad(uNrm,q,e,f); n+=w.x*m; g+=w.x*vec3(0.,m.y*2.-1.,(m.x*2.-1.)*k.x); }
  if(w.y>0.){ vec3 q=vec3(vP.x,-s.y*vP.z,lay); vec2 e=vec2(a.x,-s.y*a.z),f=vec2(b.x,-s.y*b.z); t+=w.y*textureGrad(uTex,q,e,f); vec4 m=textureGrad(uNrm,q,e,f); n+=w.y*m; g+=w.y*vec3(m.x*2.-1.,0.,(m.y*2.-1.)*-s.y); }
  if(w.z>0.){ vec3 q=vec3(vP.x*s.z,vP.y,lay); vec2 e=vec2(a.x*s.z,a.y),f=vec2(b.x*s.z,b.y); t+=w.z*textureGrad(uTex,q,e,f); vec4 m=textureGrad(uNrm,q,e,f); n+=w.z*m; g+=w.z*vec3((m.x*2.-1.)*s.z,m.y*2.-1.,0.); } }
void main(){ bool skin=vU.z<-.5; float lay=skin?floor(-vU.z-.5):floor(vU.z+.5); vec4 tb=texelFetch(uTab,ivec2(int(lay),0),0); vec3 rel=uInvV*vV; float D=length(vV); vec3 V=-rel/D, dx=dFdx(rel),dy=dFdy(rel); vec2 ux=dFdx(vU.xy),uy=dFdy(vU.xy); vec3 N=normalize(cross(dx,dy)); vec3 an=abs(N); if(uHand<.5){ if(an.x>.985) N=vec3(sign(N.x),0.,0.); else if(an.y>.985) N=vec3(0.,sign(N.y),0.); else if(an.z>.985) N=vec3(0.,0.,sign(N.z)); } vec3 flat3=N; if(dot(vN,vN)>.1){ N=normalize(vN); an=abs(N); if(dot(N,V)<0.) N=normalize(N-V*dot(N,V)*1.02); }
  float dt=ux.x*uy.y-ux.y*uy.x, sg=dt<0.?-1.:1.; vec3 T=normalize((dx*uy.y-dy*ux.y)*sg+1e-9), B=normalize((dy*ux.x-dx*uy.x)*sg+1e-9); bool plant=tb.b>.5; vec2 uv=vU.xy; float relief=0.;
  if(uPom>0.&&D<uPom&&!plant&&vF<.9&&!skin){ relief=1.-smoothstep(uPom*.55,uPom,D); vec3 E=vec3(dot(V,T),dot(V,B),max(dot(V,N),.12)); int n=int(mix(20.,8.,E.z)); vec2 st=-E.xy/E.z*.042*relief/float(n); float h=1.,hs=1./float(n),pd=0.; float t=textureGrad(uNrm,vec3(uv,lay),ux,uy).a; for(int i=0;i<20;i++){ if(i>=n||t>=h) break; pd=h-t; uv+=st; h-=hs; t=textureGrad(uNrm,vec3(uv,lay),ux,uy).a; } float od=t-h; if(od>0.) uv-=st*od/max(od+pd,1e-4); }
  vec4 t,nm; vec3 gn=vec3(0.); vec3 pa=dFdx(vP),pb=dFdy(vP); if(skin){ vec3 w=abs(vM); w=w*w; w=w*w; w/=w.x+w.y+w.z; w=max(w-.06,0.); w/=w.x+w.y+w.z; three(lay,w,pa,pb,t,nm,gn); if(vU.y>.004){ vec4 t2,n2; vec3 g2; float l2=floor(vU.x+.5); three(l2,w,pa,pb,t2,n2,g2); float k=smoothstep(.34,.66,vU.y+(n2.a-nm.a)*.35+(texture(uNoise,(vP.xz+vP.y)*.13).b-.5)*.3); t=mix(t,t2,k); nm=mix(nm,n2,k); gn=mix(gn,g2,k); tb=mix(tb,texelFetch(uTab,ivec2(int(l2),0),0),k); } if(t.a<.5){ t.rgb=t.rgb/max(t.a,.12)*.42; t.a=.52; } } else { t=textureGrad(uTex,vec3(uv,lay),ux,uy); nm=textureGrad(uNrm,vec3(uv,lay),ux,uy); }
#ifndef TR
  if(t.a<.5) discard;
#endif
  float em=tb.g>0.?clamp((t.a-.55)/.45,0.,1.)*tb.g:0.; vec3 alb=pow(t.rgb,vec3(2.2)); if(plant){ alb*=vec3(.9,.8,.85)*mix(.45,1.,smoothstep(-.05,.6,uv.y)); } vec2 nx=(nm.xy*2.-1.)*(1.-.75*smoothstep(12.,60.,D)); vec3 Nd=normalize(T*nx.x+B*nx.y+N*sqrt(max(.05,1.-dot(nx,nx)))); if(skin) Nd=uLoc<0.?normalize(N+gn*(1.-.75*smoothstep(12.,60.,D))):N; float sm=nm.b, metal=tb.r;
  float fs=an.y>.7?(N.y>0.?1.:.52):an.x>.7?.68:.8, ao=plant?1.:skin?vL.z:clamp(vL.z/fs,0.,1.); ao*=ao; if(plant){ Nd=normalize(vec3(0.,1.,0.)+N*.25); N=vec3(0.,1.,0.); }
  if(uRaw>.5){ vec3 K=normalize(vec3(-.5,.85,-.6)); float l=.42+.95*max(dot(Nd,K),0.); vec3 H=normalize(V+K); vec3 c=alb*l*(1.+em*2.)+pow(max(dot(Nd,H),0.),mix(8.,90.,sm))*sm*sm*.7*mix(vec3(1.),alb,metal); float a=t.a;
#ifdef TR
    if(a<.01) discard; a=max(a,.35);
#else
    a=1.;
#endif
    gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),a); return; }
  float s=uLoc<0.?vL.x*vL.x:uLoc*uLoc, b=uLoc<0.?vL.y*vL.y*(.35+.65*vL.y):0.; float open=uLoc<0.?smoothstep(.72,.95,vL.x):0.;
  float dl=dot(Nd,uSunL), nl=plant?.42+.4*max(uSunL.y,0.):max(dl,0.)*(skin?1.:step(0.,dot(N,uSunL)+.02)); float sh=0.; if(nl>0.&&uSunC.x+uSunC.z>.001) sh=shadow(rel,N,D,open)*(uLoc<0.?smoothstep(.0,.3,vL.x):1.);
  vec3 amb=uAmb*(.72+.28*Nd.y)+uHor*max(-Nd.y,0.)*.05; amb+=uSunC*max(uSunL.y,0.)*vec3(.09,.085,.05)*(.6-.4*Nd.y); if(uLoc>=0.) amb=vec3(.95,.93,.88);
  vec3 I=amb*s*ao+vec3(1.9,1.08,.5)*b*(.55+.45*ao)+vec3(.0035,.004,.006)*ao+uNight*.3; vec3 sun=uSunC*nl*sh; if(uUnder>.5&&uHand<.5){ vec2 q=uCam.xz+rel.xz+uSunL.xz*(uCam.y+rel.y)*-1.; float ca=min(texture(uNoise,q*.11+uTime*vec2(.02,.013)).b,texture(uNoise,q*.13-uTime*vec2(.017,.021)+.4).b); sun*=.75+pow(max(ca-.3,0.)*3.6,3.)*2.6; } vec3 c=alb*(I+sun)*(1.-metal*.75);
  c+=alb*em*(vec3(3.2)+alb*2.)+alb*uGlow*2.;
  float r=1.-sm*.93, nv=max(dot(Nd,V),0.); vec3 F0=mix(vec3(.045),alb,metal), F=F0+(max(vec3(sm),F0)-F0)*pow(1.-nv,5.); float fade=1.-smoothstep(40.,110.,D);
#ifndef TR
  if(!plant&&fade>0.){ vec3 R=reflect(-V,Nd); if(dot(R,N)<0.) R=reflect(R,N); vec3 e=sky(R)*s*mix(ao,1.,.3); if(uLoc>=0.) e=vec3(.7,.8,1.)*(.25+.75*max(R.y,0.))*s; e+=vec3(1.6,.9,.4)*b*.35; if(uSSR>.5&&uHand<.5&&sm>.55&&D<45.){ vec4 q=ssr(rel+N*.03,reflect(-V,normalize(mix(N,Nd,.35))),D,int(uSSR)); e=mix(e,q.rgb,q.a*smoothstep(.55,.7,sm)); } c+=e*F*sm*sm*mix(1.15,1.,metal)*fade; c+=uSunC*sh*min(ggx(Nd,V,uSunL,r),24.)*mix(vec3(.05+.05*sm),alb,metal)*2.2*fade; }
  float a=1.;
#else
  float a=t.a<.05?.0:t.a*.85; c*=a;
  if(vF>.9){ vec2 wp=uCam.xz+rel.xz; vec3 W=an.y>.7?waveN(wp):N; if(an.y>.7){ W.xz*=1./(1.+D*.012); W=normalize(W); if(dot(W,V)<0.) W=-W; } vec2 su=gl_FragCoord.xy/uRes; float vd=-vV.z, zb=lin(textureLod(tDep,su,0.).r), th=max(zb-vd,0.)*D/vd; vec2 off=(transpose(uInvV)*(W-N*sign(dot(N,V)))).xy*.11*min(th,2.)/(1.+vd*.12); vec2 ru=clamp(su+off,.001,.999); float zr=lin(textureLod(tDep,ru,0.).r); if(zr<vd){ ru=su; zr=zb; } th=max(zr-vd,0.)*D/vd; vec3 bg=textureLod(tCol,ru,0.).rgb;
    float lum=s; vec3 bp=uCam-V*(zr*D/vd); if(uUnder<.5){ float ca=min(texture(uNoise,bp.xz*.11+uTime*vec2(.02,.013)).b,texture(uNoise,bp.xz*.13-uTime*vec2(.017,.021)+.4).b); bg*=1.+pow(max(ca-.3,0.)*3.6,3.)*2.2*uSunC*.3*exp(-th*.25)*s; }
    vec3 ab=exp(-th*vec3(.52,.135,.085)); vec3 deep=(uAmb*vec3(.05,.34,.42)+uSunC*max(uSunL.y,0.)*vec3(.006,.05,.058)*mix(.4,1.,sh))*lum+vec3(1.,.6,.3)*b*.03; if(uUnder>.5){ float rp=1.-abs(texture(uNoise,wp*.09+uTime*.013).b+texture(uNoise,wp*.17-uTime*.017).b-1.)*2.; c=mix(bg,uFog,.35)*1.4+vec3(.35,.8,1.)*pow(max(rp,0.),9.)*.55*(uAmb+uSunC*.3); } else c=bg*ab+deep*(1.-ab);
    float w=max(dot(W,V),0.), fr=.02+.98*pow(1.-w,5.); vec3 R=reflect(-V,W); R.y=abs(R.y); vec3 e=sky(R)*s; if(uSSR>.5&&uUnder<.5&&an.y>.7){ vec4 q=ssr(rel,R,D,int(uSSR)+8); e=mix(e,q.rgb,q.a); } if(uUnder>.5) fr*=.25; c=mix(c,e,min(fr,.9)); float sp=ggx(W,V,uSunL,.13); c+=uSunC*min(sp,60.)*.16*sh*(uUnder>.5?0.:1.);
    if(an.y>.7&&uUnder<.5){ float fo=texture(uNoise,wp*.35+uTime*vec2(.02,-.016)).b+texture(uNoise,wp*1.1-uTime*.03).b*.5; c=mix(c,(uAmb+uSunC*.3*sh)*s*.9,smoothstep(.35,0.,th-(fo-.7)*.35)*.55); } a=1.; }
  else { vec3 R=reflect(-V,Nd); vec3 e=sky(R)*s; if(uLoc>=0.) e=vec3(.6,.75,1.)*s; if(uSSR>.5&&uHand<.5&&D<30.){ vec4 q=ssr(rel,R,D,int(uSSR)); e=mix(e,q.rgb,q.a); } float fr=.05+.95*pow(1.-nv,5.); c+=e*fr+uSunC*sh*min(ggx(Nd,V,uSunL,.12),40.)*.1; a=clamp(a+fr,0.,1.); }
#endif
  if(uHand<.5){ float f=smoothstep(uNear,uFar,D); if(f>0.) c=mix(c,sky(-V),f); a=mix(a,1.,f); }
  gl_FragColor=vec4(max(c,0.),a); }`;
export const shadowVS=`attribute vec3 uvl; attribute vec4 lit; varying vec3 vU; uniform float uTime; void main(){ vU=uvl; vec3 q=position; if(lit.w>.3&&lit.w<.4) q.y-=TUFT; vec4 w=modelMatrix*vec4(q,1.); if(lit.w>.4&&lit.w<.9) q.x+=sin(uTime*1.7+w.x+w.z*.7)*.05; gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.); }`;
export const shadowFS=`precision highp float; precision highp sampler2DArray; uniform sampler2DArray uTex; varying vec3 vU; void main(){ if(vU.z>-.5&&texture(uTex,vec3(vU.xy,floor(vU.z+.5))).a<.5) discard; gl_FragColor=vec4(1.); }`;
// ---- three's plain materials (creatures, items, sparks, signs): join the same light, and creatures get voxel edges, fur grain, sun and shine
const Ch=THREE.ShaderChunk;
Ch.project_vertex+=`
#ifdef LIT
 vV=mvPosition.xyz; vO=position*16.; vN=mat3(modelMatrix)*nrm;
#endif
`;
Ch.opaque_fragment=`#ifdef LIT
 { vec3 rel=uInvV*vV; float D=length(vV); vec3 V=-rel/D,N=normalize(cross(dFdx(rel),dFdy(rel))),on=abs(normalize(cross(dFdx(vO),dFdy(vO)))); bool rnd3=dot(vN,vN)>.1; if(rnd3){ N=normalize(vN); if(dot(N,V)<0.) N=normalize(N-V*dot(N,V)*1.02); } vec3 vc=max(vColor.rgb,0.); float glow=step(1.5,max(vc.r,max(vc.g,vc.b))); if(glow>.5) vc-=2.; vec3 al=pow(vc,vec3(2.2)); float L=max(diffuse.r,max(diffuse.g,diffuse.b)); al*=diffuse/max(L,.001);
   vec3 fr=fract(vO+.001),ed=min(fr,1.-fr); ed=mix(ed,vec3(.5),smoothstep(.5,.9,on)); float near=1.-smoothstep(5.,22.,D),e=rnd3?1.:min(ed.x,min(ed.y,ed.z)); vec2 gp=on.x>.6?vO.zy:on.y>.6?vO.xz:vO.xy; float gr=texture(uNoise,gp*.11).a*.5+texture(uNoise,gp*.031).b*.5; al*=mix(1.,(.86+.14*smoothstep(0.,.12,e))*(.72+.56*gr),near);
   float nl=max(dot(N,uSunL),0.),sh=nl>0.?shadow(rel,N,D,L)*smoothstep(.05,.35,L):0.; vec3 am=mix(vec3(.95,.8,.6),uAmb*1.5+.12,clamp(1.-uDark,0.,1.))*(.72+.28*N.y); vec3 c=al*(am*pow(L,1.3)+uSunC*nl*sh+uNight*.2); vec3 R=reflect(-V,N); float f=SHINE*(.05+.95*pow(1.-max(dot(N,V),0.),5.)); c+=sky(R)*f*L*L+uSunC*sh*ggx(N,V,uSunL,1.-SHINE*.75)*SHINE*.12; if(glow>.5) c=pow(vc,vec3(2.2))*7.; if(uHand<.5) c=mix(c,sky(-V),smoothstep(uNear,uFar,D)); outgoingLight=c; }
#else
 outgoingLight=pow(max(outgoingLight,0.),vec3(2.2));
 #ifdef SPARK
  if(outgoingLight.r>.75&&outgoingLight.b<outgoingLight.r*.45) outgoingLight*=5.;
 #endif
#endif
`+Ch.opaque_fragment;
export const lit=(m,shine=.25)=>{ m.fog=false; m.defines={...m.defines,LIT:1,SHINE:shine.toFixed(3)}; m.customProgramCacheKey=()=>'lit'+shine; m.onBeforeCompile=s=>{ for(const k in U) s.uniforms[k]??=U[k]; s.vertexShader='attribute vec3 nrm; varying vec3 vV,vO,vN;\n'+s.vertexShader; s.fragmentShader='varying vec3 vV,vO,vN;\n'+common+s.fragmentShader; }; return m; };
export const GLOW=/^#(ff2a18|e08cff|ff3a1c|ff8a1c|fff3c4|ff4a3a)$/;
