// The ice: heights read by both the driving and the drawing, and its shader.
import * as T from "./lib/three.module.min.js";
import { gz } from "./car.js";
import { SUN, SAT, picture } from "./env.js";
import { mid, now } from "./stages.js";
export { mid };
import { LAMPS, LK, uniforms as nightU } from "./night.js";
export const land = {};
const W = [0, 0, 0, 0], V = [0, 0, 0, 0], bs = (f, o) => { const g = 1 - f, f2 = f * f, f3 = f2 * f; o[0] = g * g * g / 6; o[1] = (3 * f3 - 6 * f2 + 4) / 6; o[2] = (-3 * f3 + 3 * f2 + 3 * f + 1) / 6; o[3] = f3 / 6; };
export function height(x, z) { const m = land.near, u = (x - m.x0) / m.s, v = (z - m.z0) / m.s, i = Math.min(m.X - 3, Math.max(1, Math.floor(u))), j = Math.min(m.Z - 3, Math.max(1, Math.floor(v))); bs(Math.min(1, Math.max(0, u - i)), W); bs(Math.min(1, Math.max(0, v - j)), V); let h = 0; for (let b = 0; b < 4; b++) { const r = (j + b - 1) * m.X + i - 1; h += V[b] * (W[0] * m.h[r] + W[1] * m.h[r + 1] + W[2] * m.h[r + 2] + W[3] * m.h[r + 3]); } return h; }
export function normal(x, z, o) { const e = .35; return o.set(height(x - e, z) - height(x + e, z), 2 * e, height(x, z - e) - height(x, z + e)).normalize(); }
export function sunAt(x, y, z) { const m = land.near, i = Math.round((x - m.x0) / m.s), j = Math.round((z - m.z0) / m.s); if (i < 0 || j < 0 || i >= m.X || j >= m.Z) return 1; let k = m.a[(j * m.X + i) * 4 + 2] / 255; if (k < 1) for (let r = 2, c = 1; r < 90; r *= 1.35) { const hl = Math.hypot(SUN.x, SUN.z); c = Math.min(c, .5 + (y + r * SUN.y / hl - height(x + SUN.x / hl * r, z + SUN.z / hl * r)) / (.5 + r * .03)); if (r * 1.35 >= 90) k = Math.max(k, Math.max(0, c)); } return k; }
// how much bare, hard ice there is under a wheel: 0 crust, 1 clear ice
export function iceAt(x, z) { const m = land.near, i = Math.round((x - m.x0) / m.s), j = Math.round((z - m.z0) / m.s); if (i < 0 || j < 0 || i >= m.X || j >= m.Z) return .3; const g = m.b[(j * m.X + i) * 2 + 1] / 255; return Math.max(0, Math.min(1, (g - .30) / .28)); }
export const boulders = {};
const COMMON = `precision highp float;precision highp sampler2D;
uniform sampler2D nH,nA,nB,fH,fA,fB;uniform vec2 nDim,fDim;uniform vec4 nBox,fBox;/* x0,z0,size,1/cell */uniform vec3 sun,sat,eye;uniform float time;
vec2 nUV(vec2 p){return ((p-nBox.xy)*nBox.w+.5)/nDim;}vec2 fUV(vec2 p){return ((p-fBox.xy)*fBox.w+.5)/fDim;}
float nearK(vec2 p){vec2 u=nUV(p);vec2 e=min(u,1.-u)*nDim/nBox.w;return smoothstep(3.,60.,min(e.x,e.y));}`;
const VERT = COMMON + `uniform vec4 ring;/* cell, centre x, centre z, half quads */out vec3 P;out float D;
vec4 w4(float f){float g=1.-f;return vec4(g*g*g,3.*f*f*f-6.*f*f+4.,-3.*f*f*f+3.*f*f+3.*f+1.,f*f*f)/6.;}
float cub(sampler2D t,vec2 u,ivec2 S){vec2 fl=floor(u);ivec2 i=clamp(ivec2(fl),ivec2(1),S-3);vec4 a=w4(clamp(u.x-float(i.x),0.,1.)),b=w4(clamp(u.y-float(i.y),0.,1.));float h=0.;for(int j=0;j<4;j++){ivec2 r=i+ivec2(-1,j-1);h+=b[j]*dot(a,vec4(texelFetch(t,r,0).r,texelFetch(t,r+ivec2(1,0),0).r,texelFetch(t,r+ivec2(2,0),0).r,texelFetch(t,r+ivec2(3,0),0).r));}return h;}
void main(){vec2 g=position.xz;float c=ring.x;vec2 w=ring.yz+g*c;float e=max(abs(g.x),abs(g.y))/ring.w;float k=smoothstep(.80,.96,e);vec2 q=floor((w+.001*c)/(2.*c))*2.*c;w=mix(w,q,k);
 float n=nearK(w),y=0.;if(n>0.)y=n*cub(nH,(w-nBox.xy)*nBox.w,ivec2(nDim));if(n<1.)y+=(1.-n)*cub(fH,(w-fBox.xy)*fBox.w,ivec2(fDim));
 P=vec3(w.x,y,w.y);D=distance(P,eye);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`;
export const LIGHT = LAMPS + `uniform vec3 tailP,sideP;uniform float sideK;
uniform sampler2D tIce,tIceN,tSnowN,shMap;uniform mat4 shMat;uniform float shOn;uniform vec4 lampP[2];uniform vec3 lampD;uniform float lampK;uniform vec3 jet;uniform float jetK;uniform vec2 dawn;float dawnK(vec3 P){return night>.5?0.:smoothstep(dawn.x,dawn.x+dawn.y,dot(P.xz,-normalize(sun.xz))*-1.+P.y*2.2);}
uniform highp sampler2D wayT;uniform vec2 wayE;/* end, wander */vec2 wayAt(float z){float f=clamp(z+100.,0.,float(textureSize(wayT,0).x)-1.01);int i=int(f);float a=texelFetch(wayT,ivec2(i,0),0).r,b=texelFetch(wayT,ivec2(i+1,0),0).r;return vec2(mix(a,b,f-float(i)),b-a);}
float unpk(vec4 v){return dot(v,vec4(255./256.,255./256./256.,255./256./65536.,1./16777216.));}
float H1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float Hi(vec2 p){uvec2 q=uvec2(ivec2(p));uint n=q.x*374761393u+q.y*668265263u;n=(n^(n>>13u))*1274126177u;return float((n^(n>>16u))&0xffffffu)/16777215.;}
float N2(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(H1(i),H1(i+vec2(1,0)),f.x),mix(H1(i+vec2(0,1)),H1(i+vec2(1,1)),f.x),f.y);}
float carShadow(vec3 P,float ndl){if(shOn<.5)return 1.;vec4 s=shMat*vec4(P,1.);vec3 q=s.xyz/s.w;if(q.x<=0.||q.y<=0.||q.x>=1.||q.y>=1.||q.z>=1.)return 1.;float t=1./SHN,o=0.;float a=H1(gl_FragCoord.xy)*6.283;for(int i=0;i<9;i++){float r=sqrt((float(i)+.5)/9.)*2.1*t,b=a+float(i)*2.4;o+=step(q.z-.0009,unpk(texture(shMap,q.xy+r*vec2(cos(b),sin(b)))));}vec2 e=min(q.xy,1.-q.xy);return mix(1.,o/9.,smoothstep(0.,.06,min(e.x,e.y)));}
/* ice: a pale frosted crust that light soaks into, and clear blue ice where the crust is gone */
vec3 iceLight(vec3 P,vec3 N,vec3 Ng,float sunK,float open,float glow,float blue,vec3 tex,float D,float grain){
 vec3 V=normalize(eye-P);float nl=dot(N,sun),ngl=dot(Ng,sun);float dir=max(nl,0.)*sunK*smoothstep(-.02,.10,ngl);
 vec3 crust=vec3(.74,.79,.86)*(.93+.14*grain);vec3 deep=mix(vec3(.022,.095,.165),vec3(.34,.54,.66),tex.r*tex.r*1.3);vec3 alb=mix(crust,deep,blue);
 vec3 SUNC=vec3(3.55,3.32,3.02);
 vec3 c=alb*SUNC*dir;
 // light that went in where the sun strikes and comes out blue nearby
 float back=pow(max(dot(-V,sun),0.),3.);c+=vec3(.030,.125,.29)*glow*(1.-dir*.85)*(.30+.80*blue)*(1.+2.2*back)*.72;
 c+=vec3(.05,.24,.50)*sunK*smoothstep(-.55,.15,nl)*(1.-smoothstep(.0,.35,nl))*.42*(.25+blue);
 // Saturn's light, and the ground's own bounce
 float sl=max(dot(N,sat)*.6+.4,0.);c+=alb*open*mix(1.,${LK.ambient},night)*(vec3(.115,.088,.058)*sl+vec3(.030,.050,.085)*(.6+.4*N.y))*.80;c+=alb*vec3(.10,.13,.17)*glow*open*.28;
 // shine
 vec3 h=normalize(V+sun);float nh=max(dot(N,h),0.),nv=max(dot(N,V),.02),vh=max(dot(V,h),0.);float ro=mix(.42,.085,blue);float a=ro*ro,d=nh*nh*(a*a-1.)+1.;float G=.25/(mix(nv,1.,a*.5)*mix(max(nl,.02),1.,a*.5));float F=.03+.97*pow(1.-vh,5.);c+=SUNC*sunK*max(nl,0.)*min(a*a/(3.1416*d*d)*G*F,14.)*mix(.25,1.,blue);
 vec3 R=reflect(-V,N);float fr=.03+.97*pow(1.-nv,5.);float ss=smoothstep(.86,.97,dot(R,sat));c+=blue*fr*open*mix(1.,.05,night)*(vec3(1.05,.82,.55)*ss*1.4+vec3(.012,.018,.03)+mix(vec3(.45,.55,.68)*glow,vec3(0.),smoothstep(-.02,.12,R.y)));
 // frost crystals catching the sun one at a time
 float near=smoothstep(60.,4.,D);vec2 fp=fwidth(P.xz);if(near>0.&&sunK>.02){float sc=exp2(ceil(log2(max(max(fp.x,fp.y)/.012*2.2,1.))));vec2 g=P.xz/(.012*sc),i=floor(g);float r=Hi(i),r2=Hi(i+vec2(71.,13.));near*=smoothstep(64.,10.,sc);vec3 f=normalize(N+(vec3(r,Hi(i+vec2(31.,57.)),r2)-.5)*1.5);float s=pow(max(dot(f,h),0.),420.);float dt=smoothstep(.27,.05,length(fract(g)-.5));c+=vec3(15.,15.5,17.)*s*dt*sunK*near*(1.-blue*.6)*step(.55,r2);}
 // lamps and the thruster on the ice
 if(night>.5){c+=nIce(P,N,V,alb,blue);vec3 q=tailP-P;float l=dot(q,q);c+=alb*vec3(1.,.30,.20)*max(dot(N,normalize(q)),0.)*${LK.tail}/(32.+l);q=sideP-P;l=dot(q,q);c+=alb*vec3(1.,.93,.82)*max(dot(N,normalize(q)),0.)*sideK/(.6+l);}else for(int i=0;i<2;i++){vec3 q=P-lampP[i].xyz;float l=length(q);q/=l;float k=smoothstep(.80,.985,dot(q,lampD));c+=alb*vec3(1.,.86,.66)*lampK*k*max(dot(N,-q),0.)*26./(6.+l*l*.35);}
 if(jetK>0.){vec3 q=jet-P;float l=dot(q,q);c+=alb*vec3(.35,.62,1.)*jetK*max(dot(N,normalize(q)),0.)*5./(1.+l);}
 return c;}`;
const FRAG = COMMON + `in vec3 P;in float D;out vec4 O;uniform vec4 hole;` + LIGHT + `
vec3 nm(sampler2D t,vec2 u){return texture(t,u).xyz*2.-1.;}
void main(){if(max(abs(P.x-hole.x),abs(P.z-hole.y))<hole.z)discard;float n=nearK(P.xz);vec4 a=mix(texture(fA,fUV(P.xz)),texture(nA,nUV(P.xz)),n);vec2 b=mix(texture(fB,fUV(P.xz)).rg,texture(nB,nUV(P.xz)).rg,n);
 vec2 gn=(a.xy*255.-128.)/127.;vec3 Ng=normalize(vec3(gn.x,sqrt(max(.02,1.-dot(gn,gn))),gn.y));
 // middle-sized form: wind-cut lumps between the baked heights and the texture
 float e=.12+D*.002;vec2 p=P.xz;float m0=0.;vec2 mg=vec2(0.);if(D<150.){float am=smoothstep(150.,25.,D);
  #define MF(q) (N2((q)*.62)*.30+N2((q)*1.7+9.)*.13+N2((q)*4.6+3.)*.040)
  float h0=MF(p);mg=vec2(MF(p+vec2(e,0.))-h0,MF(p+vec2(0.,e))-h0)/e*am;m0=h0;}
 float steep=1.-Ng.y;float rut=0.,berm=0.;if(D<260.){float zc=clamp(P.z,-60.,wayE.x);vec2 wy=wayAt(zc);float sl=wy.y;float o=(P.x-wy.x)/sqrt(1.+sl*sl)+wayE.y*(N2(vec2(P.z*.05,3.))-.5)*4.+.10*sin(P.z*.31);float wd=.16+.12*N2(p*.7)+.10*N2(p*2.9);float a1=abs(abs(o)-.98),a2=abs(abs(o+1.35)-.98);float on=smoothstep(.25,.55,N2(vec2(P.z*.028,7.)));rut=max(smoothstep(wd,wd*.55,a1),smoothstep(wd,wd*.55,a2)*on*.8);berm=max(smoothstep(.20,.05,abs(a1-wd-.10)),smoothstep(.2,.05,abs(a2-wd-.1))*on)*(1.-rut);float dk2=smoothstep(260.,60.,D);rut*=dk2*smoothstep(.12,.55,N2(p*1.3)*.55+N2(p*4.7)*.35+.18);berm*=dk2*(.25+.75*N2(p*3.3));
  /* the groove's walls, and the bite of the spikes across its floor */vec2 ed=vec2(sign(o)*sign(abs(o)-.98),0.)*smoothstep(wd,wd*.9,a1)*smoothstep(wd*.5,wd*.8,a1);mg+=ed*.55*dk2;float bite=sin(P.z*21.+sin(P.x*9.)*1.5);mg.y+=bite*rut*.28*smoothstep(45.,5.,D);m0-=rut*.22;m0+=berm*.16;}vec2 u=p;if(steep>.35){vec3 w=abs(Ng);u=w.x>w.z?vec2(P.z,P.y):vec2(P.x,P.y);}
 float blue=smoothstep(.34,.60,b.g+(N2(p*.11)-.5)*.45+(N2(p*.9)-.5)*.22-m0*.30+steep*.55+rut*.20-berm*.22);
 vec3 s2=nm(tSnowN,u.yx*.083+.3),s1=D<120.?nm(tSnowN,u*.31):vec3(0.),i1=D<120.?nm(tIceN,u*.17):vec3(0.);float dk=smoothstep(120.,8.,D);vec3 tx=mix(texture(tIce,u*.17).rgb,texture(tIce,u*.043+.37).rgb,.42);if(steep>.35){float ly=N2(vec2(u.x*.05,u.y*.55+N2(u*.12)*2.));tx=mix(tx,vec3(1.),.55*smoothstep(.55,.85,ly))*(.75+.5*N2(vec2(u.x*.9,u.y*.05)));}
 vec2 d=mix(s1.xy*.46*dk+s2.xy*.42*smoothstep(400.,40.,D),i1.xy*.75*dk+s2.xy*.10,blue);d+=-mg*mix(.62,.26,blue);
 vec3 N=normalize(Ng+vec3(d.x,0.,d.y));if(steep>.35)N=normalize(Ng+(abs(Ng.x)>abs(Ng.z)?vec3(0.,d.y,d.x):vec3(d.x,d.y,0.)));
 float sk=a.z*a.z*(3.-2.*a.z);sk*=carShadow(P+Ng*.03,1.)*dawnK(P);b.r*=dawnK(P);float cav=smoothstep(.0,.42,m0);float grain=N2(p*7.)-.5;
 vec3 c=iceLight(P,N,Ng,sk,a.w*mix(.58,1.,cav),b.r,blue,tx,D,grain);/* grit pressed into the way */float dirt=rut*smoothstep(.45,.8,N2(p*3.1)*.6+N2(p*11.)*.4);c*=1.-.45*dirt;
 // cracks run white and dark through the clear ice
 O=vec4(c,1.);}`;
export async function loadLand() {
  const dt = (d, m, f, ty, lin) => { const t = new T.DataTexture(d, m.X, m.Z, f, ty); t.minFilter = t.magFilter = lin ? T.LinearFilter : T.NearestFilter; if (lin) { t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; } t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  const L = new T.TextureLoader(), im = (u) => picture("data/" + u).then((t) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; }); const [ice, iceN, snowN] = await Promise.all([im("ice.jpg"), im("ice_n.jpg"), im("snow_n.jpg")]); const U = (v) => ({ value: v });
  const un = land.uniforms = { nH: U(null), nA: U(null), nB: U(null), fH: U(null), fA: U(null), fB: U(null), nDim: U(new T.Vector2()), fDim: U(new T.Vector2()), nBox: U(new T.Vector4()), fBox: U(new T.Vector4()), wayT: U(null), wayE: U(new T.Vector2()), sun: U(SUN), sat: U(SAT.clone()), eye: U(new T.Vector3()), time: U(0), tIce: U(ice), tIceN: U(iceN), tSnowN: U(snowN), shMap: U(null), shMat: U(new T.Matrix4()), shOn: U(0), lampP: U([new T.Vector4(), new T.Vector4()]), lampD: U(new T.Vector3(0, 0, 1)), lampK: U(1), jet: U(new T.Vector3()), jetK: U(0), dawn: U(new T.Vector2(-1e5, 60)), ...nightU() };
  const defines = land.defines = { SHN: "2048." };
  
  /* the ice of one stage; what was there before is let go */
  land.use = async (st) => {
    const info = await (await fetch("data/" + st.files[0])).json(), get = async (n, file) => { const m = info[n], b = await gz("data/" + file + ".bin.gz"), N = m.X * m.Z, q = new Uint16Array(b, 0, N); m.h = new Float32Array(N); for (let i = 0; i < N; i++) m.h[i] = m.lo + (m.hi - m.lo) * q[i] / 65535; m.a = new Uint8Array(b, N * 2, N * 4); m.b = new Uint8Array(b, N * 6, N * 2); return m; }; const [n, f] = await Promise.all([get("near", st.files[1]), get("far", st.files[2])]);
    return () => { land.near = n; land.far = f; const way = new Float32Array(st.end + 102); for (let i = 0; i < way.length; i++) way[i] = st.mid(i - 100); const w = { X: way.length, Z: 1 }, put = { nH: dt(n.h, n, T.RedFormat, T.FloatType), nA: dt(n.a, n, T.RGBAFormat, T.UnsignedByteType, 1), nB: dt(n.b, n, T.RGFormat, T.UnsignedByteType, 1), fH: dt(f.h, f, T.RedFormat, T.FloatType), fA: dt(f.a, f, T.RGBAFormat, T.UnsignedByteType, 1), fB: dt(f.b, f, T.RGFormat, T.UnsignedByteType, 1), wayT: dt(way, w, T.RedFormat, T.FloatType) }; for (const k in put) { un[k].value && un[k].value.dispose(); un[k].value = put[k]; } un.nDim.value.set(n.X, n.Z); un.fDim.value.set(f.X, f.Z); un.nBox.value.set(n.x0, n.z0, 0, 1 / n.s); un.fBox.value.set(f.x0, f.z0, 0, 1 / f.s); un.wayE.value.set(st.end, st.rutK); un.sat.value.set(...st.sat).normalize(); };
  };
  const N = 120, make = (hole) => { const p = [], ix = []; const h = N / 2; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) p.push(i - h, 0, j - h); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = i - h, b = j - h; if (hole && a >= -h / 2 + 2 && a < h / 2 - 2 && b >= -h / 2 + 2 && b < h / 2 - 2) continue; const q = j * (N + 1) + i; (i + j) & 1 ? ix.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2) : ix.push(q, q + N + 1, q + N + 2, q, q + N + 2, q + 1); } const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g; };
  const solid = make(false), holed = make(true), g = new T.Group(); land.rings = []; for (let k = 0; k < 8; k++) { const m = new T.ShaderMaterial({ glslVersion: T.GLSL3, defines, vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...un, ring: U(new T.Vector4(.40 * 2 ** k, 0, 0, N / 2)), hole: U(new T.Vector4(0, 0, -1, 0)) } }); const o = new T.Mesh(k ? holed : solid, m); o.frustumCulled = false; o.renderOrder = 1; g.add(o); land.rings.push(m); }
  land.follow = (x, z) => { let px = 0, pz = 0; land.rings.forEach((m, k) => { const r = m.uniforms.ring.value, s = r.x * 2; if (k) m.uniforms.hole.value.set(px, pz, land.rings[k - 1].uniforms.ring.value.x * N / 2, 0); r.y = Math.round(x / s) * s; r.z = Math.round(z / s) * s; px = r.y; pz = r.z; }); }; land.group = g; return land;
}
/* Loose blocks of ice beside the way. */
export function rocks(geo) {
  const R = (n) => { const s = Math.sin(n * 91.7) * 43758.5; return s - Math.floor(s); }; let list = [], solid = [];
  const lay = () => { const o = now.s.rocks; list = []; for (let i = 0; i < o.n; i++) { const z = R(i) * o.len - 40, side = R(i + .3) > .5 ? 1 : -1, off = o.off + 95 * R(i + .6) ** 2.4, big = R(i + .8), s = .22 + 2.6 * big ** 5 + (off > 40 ? 2.2 * R(i + .9) ** 2 : 0), x = mid(z) + side * (off + s); if (o.gaps.some(([g, w]) => Math.abs(z - g) < w)) continue; list.push({ x, z, s, y: height(x, z) - s * .22, r: R(i + .1) * 6.28, t: (R(i + .2) - .5) * .8, k: i % 3, q: .7 + .5 * R(i + .5) }); }
    o.set.forEach(([z0, off, s], i) => { const e = (mid(z0 + 1) - mid(z0 - 1)) / 2, l = Math.hypot(e, 1), x = mid(z0) + off / l, z = z0 - off * e / l; list.push({ x, z, s, y: height(x, z) - s * .22, r: i * 1.7, t: (R(i + .2) - .5) * .5, k: i % 3, q: .8 + .4 * R(i + .5) }); }); solid = list.filter((o) => o.s > .42).sort((p, q) => p.z - q.z); last = 1e9; };
  const mat = new T.ShaderMaterial({ glslVersion: T.GLSL3, defines: land.defines, uniforms: land.uniforms, vertexShader: COMMON.replace("uniform vec3 sun", "uniform vec3 sun") + `in float ao;out vec3 P,N;out float A,D,Z;void main(){Z=length(instanceMatrix[0].xyz);vec4 w=instanceMatrix*vec4(position,1.);P=w.xyz;N=mat3(instanceMatrix)*normal;A=ao;D=distance(P,eye);gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: COMMON + `in vec3 P,N;in float A,D,Z;out vec4 O;` + LIGHT + `void main(){vec3 n=normalize(N);vec4 a=texture(nA,nUV(P.xz));vec2 b=texture(nB,nUV(P.xz)).rg;vec3 w=abs(n);w/=w.x+w.y+w.z;vec3 t=texture(tIce,P.xz*.31).rgb*w.y+texture(tIce,P.zy*.31).rgb*w.x+texture(tIce,P.xy*.31).rgb*w.z;vec3 q=texture(tSnowN,P.xz*.6+P.y*.6).xyz*2.-1.;
    float blue=smoothstep(.75,.25,n.y+(N2(P.xz*2.+P.y)-.5)*.7);vec3 m=normalize(n+vec3(q.x,q.y*.4,q.y)*mix(.45,.14,blue));vec3 c=iceLight(P,m,n,a.z*carShadow(P+n*.05,1.)*dawnK(P),a.w*A,max(b.r,a.z*.35)*dawnK(P)*mix(.7,1.4,blue),blue*.86,t,D,0.);if(night>.5)c*=mix(${LK.chips},1.,smoothstep(.10,.55,Z));O=vec4(c,1.);}` });
  land.rockMat = mat; const ms = [0, 1, 2].map((k) => { const m = new T.InstancedMesh(geo["rock" + k], mat, 220); m.frustumCulled = false; m.count = 0; return m; }); const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), A = new T.Vector3(), B = new T.Vector3(); let last = 1e9;
  const out = []; boulders.near = (z) => { out.length = 0; for (const o of solid) { if (o.z < z - 9) continue; if (o.z > z + 9) break; out.push(o); } return out; }; return { meshes: ms, lay, update(z) { if (Math.abs(z - last) < 12) return; last = z; ms.forEach((m) => (m.count = 0)); for (const o of list) { const d = o.z - z; if (d < -45 || d > (o.s > 1.2 ? 420 : 130)) continue; const m = ms[o.k]; E.set(o.t, o.r, o.t * .7); Q.setFromEuler(E); M.compose(A.set(o.x, o.y, o.z), Q, B.set(o.s, o.s * o.q, o.s)); m.setMatrixAt(m.count++, M); } ms.forEach((m) => (m.instanceMatrix.needsUpdate = true)); } };
}

/* Broken ice lying about: small sharp pieces, thick along the edges of the way, that whip past at speed. */
export function gravel() {
  const V = [], N = [], A = [], put = (a, b, c) => { const u = new T.Vector3().subVectors(b, a), w = new T.Vector3().subVectors(c, a), n = u.cross(w).normalize(); for (const p of [a, b, c]) { V.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); A.push(1); } }; const P = [[0, .9, .1], [.8, .1, .3], [-.2, .05, .9], [-.9, .15, -.1], [.1, 0, -.95], [.2, -.4, 0]].map((p) => new T.Vector3(...p)); for (const [a, b, c] of [[0, 2, 1], [0, 3, 2], [0, 4, 3], [0, 1, 4], [5, 1, 2], [5, 2, 3], [5, 3, 4], [5, 4, 1]]) put(P[a], P[b], P[c]); const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(V, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setAttribute("ao", new T.Float32BufferAttribute(A, 1));
  const MAX = 2600, o = new T.InstancedMesh(g, land.rockMat, MAX); o.frustumCulled = false; const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), a = new T.Vector3(), b = new T.Vector3(), h = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); }; let li = 1e9, lj = 1e9; const S = 4;
  o.fresh = () => (li = 1e9); o.update = (x, z) => { const ci = Math.round(x / S), cj = Math.round(z / S); if (ci === li && cj === lj) return; li = ci; lj = cj; let n = 0; for (let j = cj - 13; j <= cj + 13; j++) for (let i = ci - 11; i <= ci + 11; i++) { const z0 = j * S, off = Math.abs(i * S - mid(z0)), many = off < 1.5 ? 1 : off < 13 ? 7 : 4; for (let k = 0; k < many && n < MAX; k++) { const px = (i + h(i, j, k) - .5) * S, pz = (j + h(i, j, k + 20) - .5) * S, r = h(i, j, k + 40), s = .018 + .10 * r ** 4 + (off > 6 ? .10 * h(i, j, k + 50) ** 5 : 0), d = Math.abs(px - mid(pz)); if (d < 1.35 && s > .05) continue; E.set(h(i, j, k + 60) * 1.2, h(i, j, k + 70) * 6.28, h(i, j, k + 80) * 1.2); M.compose(a.set(px, height(px, pz) + s * .10, pz), Q.setFromEuler(E), b.set(s, s * (.5 + r), s)); o.setMatrixAt(n++, M); } } o.count = n; o.instanceMatrix.needsUpdate = true; }; return o;
}
