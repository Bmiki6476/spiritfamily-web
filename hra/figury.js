/* Tiene koruny – plné 3D postavy: načítanie, kostra, pohyb a materiál. Postava hľadí do +x. */
const MAXB=24,S=Math.sin,cl=(v,a,b)=>v<a?a:v>b?b:v,lp=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)},RD=Math.PI/180;
export function figury(T,uprav,J,cesta,jemne){
const GEO={},CAK={},MATC={};
async function tvar(g,l){const k=g+(l?'l':'');if(GEO[k])return GEO[k];return CAK[k]||=(async()=>{const r=await fetch(cesta+'f3d/'+k+'.bin');if(!r.ok)throw Error(k+' '+r.status);const b=new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()),D=new DataView(b.buffer),n=D.getUint32(0,true),m=D.getUint32(4,true),K=D.getFloat32(8,true),o=[12,16,20].map(i=>D.getFloat32(i,true));let q=24;const u=c=>{const a=b.subarray(q,q+c);q+=c;return a};
  const lo=u(3*n),hi=u(3*n),no=u(3*n),M=u(n).slice(),s=u(n).slice(),bo=u(3*n),P=new Float32Array(3*n),N=new Int8Array(4*n),B=new Uint8Array(4*n),a=u(m),c=u(m),d=u(m),I=new Uint16Array(m);
  for(let i=0;i<3;i++){let v=0;for(let j=0;j<n;j++){v=v+(lo[i*n+j]|hi[i*n+j]<<8)&65535;P[j*3+i]=v/65535*K+o[i];N[j*4+i]=no[i*n+j];B[j*4+i]=bo[i*n+j]}}let v=0;for(let j=0;j<m;j++){const z=a[j]|c[j]<<8|d[j]<<16;v+=z>>>1^-(z&1);I[j]=v}
  const G={P:new T.BufferAttribute(P,3),N:new T.BufferAttribute(N,4,true),B,I:new T.BufferAttribute(I,1),M,s,n,c:{}};return GEO[k]=G})()}
/* farby podľa palety: rovnaký tvar, iná farba */
function farby(n,l,G){const k=n+(l?'l':'');if(G.c[k])return G.c[k];const m=J[n].m,g=new T.BufferGeometry,c=new Float32Array(G.n*4),B=G.B.slice(),p=m.map(q=>[new T.Color(q[0]),q[1],q[2],q[3]]),E=new Uint8Array(G.n);for(let i=0;i<G.n;i++){const q=p[G.M[i]],s0=G.s[i]/255*1.6,s=s0<1?Math.pow(s0,1.45):1+(s0-1)*(q[1]>.3?2.6:q[3]==9?2:1.2),e=s+(1-s)*q[2]*.7;c[i*4]=q[0].r*e;c[i*4+1]=q[0].g*e;c[i*4+2]=q[0].b*e;c[i*4+3]=q[1];B[i*4+3]=q[3];E[i]=q[2]*255}
 g.setAttribute('position',G.P);g.setAttribute('normal',G.N);g.setIndex(G.I);g.setAttribute('aC',new T.BufferAttribute(c,4));g.setAttribute('sK',new T.BufferAttribute(B,4));g.setAttribute('aE',new T.BufferAttribute(E,1,true));g.boundingSphere=new T.Sphere(new T.Vector3(0,.7,0),1.9);return G.c[k]=g}
const VP=`attribute vec4 sK,aC;attribute float aE;uniform vec4 uKo[${MAXB*3}];uniform float uHr;varying vec3 vO,vCo;varying vec3 vMx;`,
 KM=`vec4 k0_,k1_,k2_;{int a_=int(sK.x+.5)*3,b_=int(sK.y+.5)*3;float w_=sK.z/255.;k0_=mix(uKo[a_],uKo[b_],w_);k1_=mix(uKo[a_+1],uKo[b_+1],w_);k2_=mix(uKo[a_+2],uKo[b_+2],w_);}`,
 KN=`objectNormal=vec3(dot(k0_.xyz,objectNormal),dot(k1_.xyz,objectNormal),dot(k2_.xyz,objectNormal));`,
 KP=`{vec4 q_=vec4(position,1.);transformed=vec3(dot(k0_,q_),dot(k1_,q_),dot(k2_,q_));}`;
const FPR=`varying vec3 vO,vCo,vMx;uniform float uRz;uniform vec3 uBl,uSl3;
float h3_(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3_(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3_(i),h3_(i+vec3(1,0,0)),f.x),mix(h3_(i+vec3(0,1,0)),h3_(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3_(i+vec3(0,0,1)),h3_(i+vec3(1,0,1)),f.x),mix(h3_(i+vec3(0,1,1)),h3_(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
// kresba povrchu: 0 látka, 1 kov, 2 srsť, 3 šupiny, 4 drevo, 5 koža, 6 kameň, 7 perie
const KRE=`float hb_=0.;{float d_=floor(vMx.z+.5);vec3 p_=vO;float g_=1.;
if(d_<.5){g_=.70+.28*n3_(p_*vec3(30.,11.,30.))+.22*n3_(p_*7.);hb_=n3_(p_*vec3(34.,10.,34.))*1.1;}
else if(d_<1.5){float n_=n3_(p_*vec3(26.,90.,26.));float s_=n3_(p_*vec3(90.,14.,60.)),k_=n3_(p_*16.);g_=(.84+.14*n_+.12*s_)*mix(.80,1.05,smoothstep(.20,.55,k_));hb_=n_*.35+smoothstep(.72,.9,n3_(p_*19.))*-.9;}
else if(d_<2.5){float n_=n3_(vec3(dot(p_.xy,vec2(.60,-.80))*120.,p_.z*120.,dot(p_.xy,vec2(.80,.60))*24.)),m_=n3_(p_*9.);g_=(.74+.42*n_)*(.84+.3*m_);hb_=n_*.8;}
else if(d_<3.5){vec2 q_=vec2(atan(p_.z,p_.y-.45)*7.,(p_.x+p_.y*.6)*30.);q_.x=(p_.z+p_.y*.35)*30.;q_.x+=mod(floor(q_.y),2.)*.5;vec2 f_=fract(q_)-.5;float r_=length(f_*vec2(1.,.9)+vec2(0.,.18));g_=(.66+.55*smoothstep(.62,.18,r_))*(.84+.3*n3_(p_*8.));hb_=-r_*2.4;}
else if(d_<4.5){float n_=n3_(p_*vec3(60.,9.,60.));g_=.66+.6*n_;hb_=n_*1.5;}
else if(d_<5.5){float n_=n3_(p_*24.);g_=.90+.20*n_;}
else if(d_>7.5&&d_<8.5){vec2 q_=vec2((p_.z+p_.x*.9)*74.,p_.y*84.);q_.x+=mod(floor(q_.y),2.)*.5;vec2 f_=fract(q_)-.5;float r_=abs(length(f_)-.30);g_=.34+.95*smoothstep(.20,.02,r_);hb_=-r_*2.2;}
else if(d_>9.5){float n_=n3_(p_*vec3(170.,16.,170.));g_=.62+.66*n_;hb_=n_*1.2;}
else if(d_>8.5){float n_=n3_(p_*30.),m_=n3_(p_*95.);g_=.66+.42*n_+.22*m_;hb_=n_*.9+m_*.7;}
else if(d_<6.5){float n_=n3_(p_*18.)*.6+n3_(p_*47.)*.4;g_=.60+.75*n_;hb_=n_*2.;}
else{float n_=n3_(p_*vec3(20.,60.,20.));g_=.84+.3*n_;}
diffuseColor.rgb*=g_;{float l_=dot(diffuseColor.rgb,vec3(.3,.55,.15));diffuseColor.rgb=mix(vec3(l_),diffuseColor.rgb,d_>6.5||d_>1.5&&d_<2.5?.74:.84);diffuseColor.rgb*=mix(.80,1.12,smoothstep(.25,.75,n3_(p_*4.3+7.)));diffuseColor.rgb*=mix(vec3(.58,.50,.42),vec3(1.),smoothstep(-.02,.42,p_.y+.10*n3_(p_*11.)));if(d_>4.5&&d_<5.5)diffuseColor.rgb*=mix(vec3(1.06,.90,.84),vec3(.98,1.,.98),n3_(p_*12.));}}`;
function latka(sv){if(MATC[sv.id_||=Math.random()])return MATC[sv.id_]}
function mat(sv,u){const m=new T.MeshLambertMaterial({side:T.DoubleSide});m.userData.u={...u,uSl3:sv.uSl||{value:new T.Vector3(0,1,0)}};
 uprav(m,sv,{k:'f3'+(jemne?1:0),vp:VP,v:KP+'vO=position;vCo=aC.rgb;vMx=vec3(aC.a,aE,sK.w);',fp:FPR,f:[['#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+KM+KN,1],
  ['#include <map_fragment>','diffuseColor.rgb=vCo;float rz_=1.;if(uRz>0.){rz_=n3_(vO*13.)*.65+n3_(vO*34.)*.35-uRz*1.08+.04;if(rz_<0.)discard;}'+(jemne?KRE:'float hb_=0.;')+'float me_=vMx.x;vec3 al_=diffuseColor.rgb;diffuseColor.rgb*=1.-.45*me_;'],
  ['#include <normal_fragment_maps>',jemne?'{vec3 sx_=dFdx(vViewPosition),sy_=dFdy(vViewPosition);float fa_=smoothstep(.030,.006,length(dFdx(vO)));vec2 dh_=vec2(dFdx(hb_),dFdy(hb_))*.0062*fa_;vec3 r1_=cross(sy_,normal),r2_=cross(normal,sx_);float dt_=dot(sx_,r1_)*(gl_FrontFacing?1.:-1.);vec3 gr_=sign(dt_)*(dh_.x*r1_+dh_.y*r2_);normal=normalize(abs(dt_)*normal+gr_);}':''],
  ['#include <emissivemap_fragment>',`{vec3 v_=normalize(vViewPosition);float nv_=max(dot(normal,v_),0.);vec3 R_=reflect(-v_,normal);float u_=R_.y;vec3 e_=mix(vec3(.045,.040,.035),mix(vec3(.62,.60,.56),vec3(.26,.34,.48),smoothstep(.05,.85,u_)),smoothstep(-.10,.10,u_))+vec3(1.,.88,.68)*(2.4*pow(max(dot(R_,normalize(vec3(.45,.75,.5))),0.),26.));totalEmissiveRadiance+=al_*e_*me_*1.45+al_*vMx.y*1.25+uBl;{float dk_=floor(vMx.z+.5),sp_=dk_>2.5&&dk_<3.5?.42:dk_>4.5&&dk_<5.5?.16:dk_<.5?.04:.07;vec3 H_=normalize(normalize((viewMatrix*vec4(uSl3,0.)).xyz)+v_);totalEmissiveRadiance+=vec3(1.,.93,.80)*pow(max(dot(normal,H_),0.),dk_>2.5&&dk_<3.5?46.:20.)*sp_*(1.-me_)*(1.-vMx.y);}totalEmissiveRadiance+=(al_*.7+.10)*vec3(.80,.80,.86)*pow(1.-nv_,3.2)*.30*(.35+.65*max(normal.y+.2,0.))*(1.-vMx.y);totalEmissiveRadiance+=al_*.13*(.6+.6*max(normal.y,0.))+vec3(.006,.007,.010);if(uRz>0.)totalEmissiveRadiance+=vec3(3.2,1.0,.15)*smoothstep(.09,.0,rz_);}`]]});return m}
function hlb(u){const d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});d.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+VP).replace('#include <begin_vertex>',KM+'vec3 transformed;'+KP)};d.customProgramCacheKey=()=>'f3d';return d}
function obr(u){const m=new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.BackSide});m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+VP).replace('#include <begin_vertex>',KM+'vec3 objectNormal=normal.xyz;'+KN+'vec3 transformed;'+KP+'transformed+=normalize(objectNormal)*uHr;').replace('#include <project_vertex>','#include <project_vertex>\ngl_Position.z+=.0022*gl_Position.w;')};m.customProgramCacheKey=()=>'f3h';return m}

class Fig{constructor(n,sv,h,lod=0){const D=this.D=J[n];this.n=n;this.h=h;const k=this.k=h/(D.H0||1);this.F={r:D.r*k/h};this.st={t:0,f:Math.random()*9,w:0,ph:Math.random()*6,a:0,s:0,h:0,c:0,l:0,d:0};this.kb=new Float32Array(MAXB*12);const B=this.b=D.b.map(q=>({n:q[0],p:q[1],x:q[2],y:q[3],z:q[4],r:[0,0,0],d:[0,0,0]}));this.ix={};B.forEach((b,i)=>this.ix[b.n]=b);for(let i=0;i<MAXB;i++)this.kb.set([1,0,0,0,0,1,0,0,0,0,1,0],i*12);
  const u=this.u={uOt:{value:1},uRz:{value:0},uBl:{value:new T.Color(0,0,0)},uKo:{value:this.kb},uHr:{value:.022}};this.o=new T.Group;this.o.rotation.order='YXZ';const g=this.g=new T.Group;g.scale.setScalar(k);this.o.add(g);this.uh=null;this.ciel=null;this.m=mat(sv,u);this.dm=hlb(u);
  const l=lod||!jemne?1:0,G=GEO[D.g+(l?'l':'')];if(G)this.hotovo(farby(n,l,G));else tvar(D.g,l).then(G=>{if(!this.x)this.hotovo(farby(n,l,G))}).catch(e=>console.warn('postava',e.message))}
 hotovo(g){const M=this.M=new T.Mesh(g,this.m);M.castShadow=M.receiveShadow=true;M.customDepthMaterial=this.dm;this.g.add(M);if(this.hlC)this.svit(...this.hlC)}
 svit(col,a){this.hlC=[col,a];if(!col){if(this.hl)this.hl.visible=false;return}if(!this.M)return;if(!this.hl){this.hl=new T.Mesh(this.M.geometry,obr(this.u));this.hl.renderOrder=3;this.g.add(this.hl)}this.hl.visible=true;this.hl.material.color.set(col).multiplyScalar(1.6);this.hl.material.opacity=a}
 /* smer v rovine zeme; bez neho podľa uOt s miernym natočením k divákovi */
 smer(dx,dz){this.ciel=Math.atan2(-dz,dx)}
 hyb(dt,c={}){const s=this.st,k=1-Math.exp(-dt*14);s.t+=dt;s.w=lp(s.w,c.w||0,k);s.l=lp(s.l,c.l||0,1-Math.exp(-dt*6));s.ph+=dt*(c.v||9)*(c.w?1:0);s.a=c.a||0;s.s=c.s||0;s.h=lp(s.h,c.h||0,Math.min(1,k*1.6));s.c=lp(s.c,c.c||0,k);s.d=c.d||0;
  const t=this.ciel!=null?this.ciel:this.u.uOt.value>0?-.42:-Math.PI+.42;if(this.uh==null)this.uh=t;else{let d=(t-this.uh)%(2*Math.PI);if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;this.uh+=d*(1-Math.exp(-dt*12))}this.g.rotation.y=this.uh;
  for(const b of this.b){b.r[0]=b.r[1]=b.r[2]=b.d[0]=b.d[1]=b.d[2]=0}poza(this,s);kosti(this)}
 zrus(){this.x=1;this.sk?.removeFromParent();this.o.removeFromParent();this.m.dispose();this.dm.dispose();if(this.hl)this.hl.material.dispose()}}
function kosti(f){const K=f.kb,B=f.b;for(let i=0;i<B.length;i++){const b=B[i],[x,y,z]=b.r,cx=Math.cos(x*RD),sx=S(x*RD),cy=Math.cos(y*RD),sy=S(y*RD),cz=Math.cos(z*RD),sz=S(z*RD),
  // poradie: najprv z (predklon), potom x (do strany), potom y (otočenie)
  a=cy*cz+sy*sx*sz,b1=-cy*sz+sy*sx*cz,c=sy*cx,d=cx*sz,e=cx*cz,g=-sx,h=-sy*cz+cy*sx*sz,i1=sy*sz+cy*sx*cz,j=cy*cx,tx=b.x+b.d[0]-(a*b.x+b1*b.y+c*b.z),ty=b.y+b.d[1]-(d*b.x+e*b.y+g*b.z),tz=b.z+b.d[2]-(h*b.x+i1*b.y+j*b.z),o=i*12;
  if(b.p<0){K[o]=a;K[o+1]=b1;K[o+2]=c;K[o+3]=tx;K[o+4]=d;K[o+5]=e;K[o+6]=g;K[o+7]=ty;K[o+8]=h;K[o+9]=i1;K[o+10]=j;K[o+11]=tz}else{const q=b.p*12;for(let r=0;r<3;r++){const A=K[q+r*4],C=K[q+r*4+1],E=K[q+r*4+2];K[o+r*4]=A*a+C*d+E*h;K[o+r*4+1]=A*b1+C*e+E*i1;K[o+r*4+2]=A*c+C*g+E*j;K[o+r*4+3]=A*tx+C*ty+E*tz+K[q+r*4+3]}}}}
/* ---------- pohyb: z = predklon (− dopredu), končatina + dopredu hore; y = otočenie; x = do strany ---------- */
const NP=a=>a?ss(0,.38,a)*(1-ss(.42,.56,a)):0;
function poza(f,s){const X=f.ix,D=f.D,R=(n,z=0,y=0,x=0)=>{const b=X[n];if(b){b.r[2]+=z;b.r[1]+=y;b.r[0]+=x}},P=(n,x,y,z=0)=>{const b=X[n];if(b){b.d[0]+=x;b.d[1]+=y;b.d[2]+=z}},t=s.t+s.f*3,a=s.a,np=NP(a),ud=a?ss(.42,.56,a)*(1-ss(.68,1,a)):0,w=s.w,h=s.h,l=s.l,c=s.c,ph=s.ph,sm=ss(0,.75,s.d),na=s.s?ss(0,.5,s.s)*(1-ss(.55,.66,s.s)):0,vy=s.s?ss(.55,.66,s.s)*(1-ss(.72,1,s.s)):0,d=S(t*1.6),let_=D.o.let;
 if(D.t=='clovek'||D.t=='duch')dvojnoh('',X.T);
 else if(D.t=='stroj'){for(let i=0;i<4;i++)R('L'+i,-ph*57*w);R('A',-95*ud+c*-80)}
 else if(D.t=='pavuk'){P('T',.10*ud-.05*np,-.02*np+.01*d);R('T',10*np-8*ud+12*h);R('H',14*np-16*ud);for(let i=0;i<4;i++)for(let j=0;j<2;j++){const n=i*2+j,g=ph+(i+j)%2*3.14,e=j?-1:1;R('L'+n,(i==0?30*np-10*ud:0),-S(g)*16*w*e+S(t*2+n)*1.2,-Math.max(0,Math.cos(g))*16*w*e);R('K'+n,0,0,e*(Math.max(0,Math.cos(g))*12*w+50*sm));R('L'+n,0,0,-e*40*sm)}P('T',0,-.2*sm)}
 else if(D.t=='vtak'){const v=S(t*(4.2+l*4)),A=22+20*l;kridla(v*A-8,1);P('T',.18*ud-.08*np,v*-.03+.04);R('T',12*np-26*ud+12*h+S(t)*2);R('N',-10*np+14*ud+d*2);R('H',d*3+8*ud);R('S',S(t*2.1)*6+w*12+20*ud,S(t*1.7)*5);R('S2',S(t*2.1-1)*9,S(t*1.7-1)*8);for(const n of'LM')R(n,-20*l-30*w+50*ud+d*3);P('T',0,-.4*sm);R('T',-70*sm,0,40*sm)}
 else if(D.t=='drak'){const v=S(t*(1.5+l*4.2+w*3)),A=5+26*l+14*w;kridla(v*A-(l>.5?4:14)*(1-np)+np*-30+ud*24,l);P('T',.16*ud-.08*np,-.012+d*.006+.05*np*0+Math.abs(S(ph))*.03*w);R('T',7*np-7*ud+8*h);R('N',d*2+26*np-34*ud+12*h+10*na-16*vy,S(t*.7)*5);R('N2',S(t*1.6-.7)*2.5+16*np-10*ud+8*na-10*vy);R('H',-S(t*1.6-.9)*3-34*np+40*ud-18*na+24*vy+w*S(ph*2)*3);R('S',S(t*1.1)*2,S(t*1.3)*8+14*np-18*ud);R('S2',2*S(t),S(t*1.3-.8)*11);R('S3',0,S(t*1.3-1.6)*14);nohy4(.8);if(l>.5)for(let i=0;i<4;i++){R('L'+i,(i<2?-35:-20)*(l-.5)*2);R('K'+i,-20*(l-.5)*2)}R('N',-20*sm);R('H',-20*sm);P('T',0,-.34*sm);R('T',0,0,34*sm)}
 else{const j=D.t=='jazdec',q=j?.55:1;zviera(q);if(j)dvojnoh('R',X.RT,1);if(D.t=='kentaur')dvojnoh('R',X.RT,1)}
 function kridla(v,l){const e=1-l;for(const[n,z]of[['X',1],['Y',-1]]){R(n,0,z*e*22,-z*v);R(n+'o',0,z*e*10,-z*(v*.55*(1)+S(t*(1.5+l*4.2)-.9)*(3+10*l)))}}
 function nohy4(k){for(let i=0;i<4;i++){const g=ph+[0,3.14,3.5,.35][i],e=S(g)*w*(1-Math.min(1,l*1.4));R('L'+i,e*27*k+(i>1?-4:2)*np*3);R('K'+i,-Math.max(0,S(g+1.2))*46*k*w*(1-Math.min(1,l*1.4)))}}
 function zviera(q){const kon=D.t!='stvor'||!X.X;P('T',.14*ud-.07*np,Math.abs(S(ph))*.035*w+d*.004+.03*np);R('T',16*np*q*(kon?1.2:1)-8*ud+S(ph*2)*2.2*w+8*h);R('N',d*2-4*np-14*ud*q+S(ph*2+1)*4*w+10*h+(c*6),S(t*.5)*4);R('H',S(t*1.6-.6)*2.5+(j_()?-6:-14)*np+10*ud*q,S(t*.5-.4)*5);R('S',S(t*1.8)*4-10*w*Math.abs(S(ph))*.6,S(t*2.3)*12);nohy4(1);if(np)for(const i of[2,3]){R('L'+i,34*np);R('K'+i,-58*np)}R('L0',-16*np*q);R('L1',-16*np*q);if(X.X){const v=S(t*(1.7+l*6+w*3));kridla(v*(5+30*l+10*w)+(l>.5?0:-10)-30*np+22*ud,Math.max(l,w*.5))}if(l>.5)for(let i=0;i<4;i++){R('L'+i,(i<2?-30:24)*(l-.5)*2);R('K'+i,-40*(l-.5)*2)}P('T',0,-.42*sm);R('T',0,0,82*sm);R('N',-14*sm)}
 function j_(){return D.t=='jazdec'}
 function dvojnoh(p,T_,sed=0){const wa=D.o.wa,zb=wa!=null,dv=D.o.dv||!X[p+'E'],q=(n,z,y,x)=>R(p+n,z,y,x),vz=s.s?1:0;
  // trup
  const C=d*1.3-5*w*(sed?0:1)+10*np-20*ud+16*h+6*na-3*vy+8*c,Y=-26*np+34*ud;q('C',C,Y*(sed?.8:1));q('H',S(t*1.6-.6)*1.5-C*.55,-Y*.6+S(t*.45)*7);if(!sed){P('T',.13*ud-.05*np-.03*h+(vz?-.02*vy:0),(let_?S(t*2.1)*.035:Math.abs(S(ph))*.028*w)-.015*ud);if(let_)R('T',-14*w-10*l)}
  // nohy
  if(!sed){for(const[L,K,o]of[['L','K',0],['M','N',3.14]]){const g=ph+o;if(let_){q(L,-8-14*l+S(t*1.9+o)*6);q(K,-14-16*l)}else{q(L,S(g)*30*w+(o?16:-14)*ud+(o?6:-4)*np);q(K,-Math.max(0,S(g+1.15))*52*w-(o?18:4)*ud-60*sm*(o?1:.5))}}}
  // ruky a zbraň
  if(zb&&!dv){const A=62*np+38*ud+10*w*S(ph+3.14)+d*2+34*c+22*na+40*vy+18*h,E=38*np-22*ud+12*c+16*na-6*vy+d*1.5;q('A',A,0,-10*np);q('E',E);
   const ce=wa+(104-wa)*np+(-12-wa)*ud+(vz||c?0:3*S(ph)*w),z_=ce-wa-(A+E+C);if(X[p+'W'])q('W',z_*(1)+(h?10*h:0));
   if(X[p+'Z'])q('Z',S(t*2.6)*3,S(t*3.1)*12+S(t*5.3)*6)}
  else if(zb){q('A',Math.max(-20,Math.min(62,(104-wa)*.7))*np+((-14-wa)*(wa>20?.62:.4)+(wa<10?-6:0))*ud+d*2+4*w*S(ph*2)+10*h+8*na+10*vy+24*c)}
  else{const k=D.t=='duch'?.5:1;q('A',150*np*k+62*ud+d*2+w*24*S(ph+3.14)+10*h+50*c,0,-14*np);q('E',30*np-20*ud+10*c+6*w);q('B',150*np*k+62*ud+d*2+w*24*S(ph)+10*h+50*c,0,14*np);q('D',30*np-20*ud+10*c+6*w)}
  if(zb&&!dv){q('B',S(t*1.6+2)*2+w*18*S(ph)*(sed?.2:1)-14*np+16*ud+26*h+30*c,0,-6*ud);q('D',10*np+10*h+8*c+w*6)}
  q('P',-6*d-10*w-Math.abs(S(ph))*7*w-18*ud+8*np-10*l+S(t*3.2)*1.5,0,S(t*1.3)*2);if(!sed){q('S',-S(t*1.7)*6-16*w-10*l,S(t*1.2)*8)}
  for(const[n,z]of[['X',1],['Y',-1]])if(X[p+n]){const v=S(t*(2.2+l*5)),A=7+26*l+6*w;q(n,0,z*(1-l)*16,-z*(v*A-(1-l)*6-16*np+22*ud));q(n+'o',0,z*(1-l)*8,-z*(v*A*.5+S(t*(2.2+l*5)-1)*(3+9*l)))}
  // pád
  if(!sed){q('T',82*sm);P('T',-.12*sm,-(X[p+'T'].y-.10)*sm);q('B',60*sm,0,-30*sm);q('A',50*sm,0,30*sm);q('H',-16*sm)}else{q('T',30*sm,0,20*sm)}}}
return{Fig,tvar,J,async nacitaj(l=0){for(const g of new Set(Object.values(J).map(q=>q.g)))await tvar(g,l).catch(()=>0)}}}
