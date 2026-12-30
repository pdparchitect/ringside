// The night side: the car's own lamps are the only light there is. One place says how bright they are at any point,
// and the ice, blocks, markers, plumes and thrown grains all ask it. Long shadows come from a distance picture taken at the lamps.
import * as T from "./lib/three.module.min.js";
/* ---- every value that sets the mood of the night, in one place ---- */
export const LOOK = {
  head: 6500, low: 260, roof: 46000, roofNear: 2400,  // lamp strengths: bright band, wide low spread, far reach, its skirt
  gain: 1.95, hold: .27,                               // how bright lit ice is, and how firmly the brightest is held back
  back: .11,                                          // light that comes straight back however flat the ice lies
  around: .055,                                       // glow on the ice close about the car
  ambient: .12, crescent: 7, rings: .62,              // Saturn's light on the ground, its lit edge, its rings
  chips: .32,                                         // how much of the light small broken ice returns
  plume: .95, thrown: .55,                            // geysers and thrown ice in the lamps
  tail: 9.0, sill: .42, mirror: 2.6, veil: .80,                               // tail lamps on the ice behind, work lamp by the wheel camera, mirror gain, whiteout inside a geyser
  gauges: 3, bounceIn: .27, bounceOut: .10, spill: .9, // cabin bulbs, light off the ice into the cabin, on to the car, lamp spill on the nose
  airIn: .020, airOut: .075, dirt: .16,               // reflections in the cabin, on the car, light on the dirty glass
};
export const LK = Object.fromEntries(Object.entries(LOOK).map(([k, v]) => [k, v.toFixed(4)]));
export const LAMPS = `
uniform float night;uniform vec2 nK;/* head, roof */uniform vec3 nL,nR,nX,nU,nD;uniform highp sampler2D nMap;uniform mat4 nMat;
/* head lamps: a wide low spread and a flat bright band. Roof lamps: a narrow far reach. x,y are slopes off the car's nose */
float headI(vec2 a){return ${LK.head}*exp(-a.x*a.x/.075-(a.y+.018)*(a.y+.018)/.0024)+${LK.low}*exp(-a.x*a.x/.62-(a.y+.17)*(a.y+.17)/.034);}
float roofI(vec2 a){float e=max(abs(a.x)-.05,0.);return ${LK.roof}*exp(-e*e/.0110-(a.y+.006)*(a.y+.006)/.00085)+${LK.roofNear}*exp(-a.x*a.x/.12-(a.y+.045)*(a.y+.045)/.0050);}
vec3 nLoc(vec3 q){return vec3(dot(q,nX),dot(q,nU),dot(q,nD));}
float nHead(vec3 P){vec3 q=P-nL,o=nLoc(q);if(o.z<.05)return 0.;return headI(o.xy/o.z)/(dot(q,q)+2.);}
float nRoof(vec3 P){vec3 q=P-nR,o=nLoc(q);if(o.z<.05)return 0.;return roofI(o.xy/o.z)/(dot(q,q)+2.);}
/* what hangs above the ice also catches the lamps' loose light */
float nGlow(vec3 P){vec3 q=P-nR,o=nLoc(q);float w=o.z<.05?0.:exp(-o.x*o.x/(o.z*o.z)/.16-pow(o.y/o.z-.06,2.)/.045)*2600./(dot(q,q)+30.);return nHead(P)*nK.x+(nRoof(P)+w)*nK.y;}
/* a camera set for the dark: bright ice near the car is held back so its grain still shows */
float nHold(float e){return e/(1.+e*${LK.hold});}
float nh1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float nShade(vec3 P){vec4 s=nMat*vec4(P,1.);if(s.w<=.3)return 1.;vec2 u=s.xy/s.w*.5+.5;if(u.x<=0.||u.y<=0.||u.x>=1.||u.y>=1.)return 1.;float l=distance(P,nL),b=.05+l*.006+l*l*.00045;vec2 px=1./vec2(textureSize(nMap,0));float a=nh1(gl_FragCoord.xy)*6.283,o=0.;
 for(int i=0;i<7;i++){float r=sqrt((float(i)+.5)/7.)*2.2,t=a+float(i)*2.4;float d=texture(nMap,u+px*r*vec2(cos(t),sin(t))).r;o+=(d<.01||d>l-b)?1.:0.;}return o/7.;}
/* light on frosted ice: what the slope faces, and a little that comes straight back however flat the ice lies */
vec3 nIce(vec3 P,vec3 N,vec3 V,vec3 alb,float blue){vec3 a=nL-P,b=nR-P;float la=length(a),lb=length(b);a/=la;b/=lb;float ea=nHead(P)*nK.x,eb=nRoof(P)*nK.y;vec3 g=P-nL-nD*5.;vec3 near=alb*${LK.around}*nK.x/(1.+dot(g,g)*.05);if(ea+eb<.0004)return near;float s=nShade(P);float hold=nHold(ea+eb)/(ea+eb);ea*=hold;eb*=hold;
 float back=${LK.back}*(1.-blue*.27),da=max(dot(N,a),0.)*.72+back,db=max(dot(N,b),0.)*.72+back;vec3 h=normalize(V+a);float sp=pow(max(dot(N,h),0.),90.)*blue*1.2;
 vec3 L=alb*vec3(1.,.93,.82)*${LK.gain}*(ea*da*s+eb*db*mix(.22,1.,s))+vec3(1.,.95,.88)*sp*(ea+eb)*s*.25;return near+L/(1.+L.g*.30);}`;
/* the sun has just gone under the ice below Saturn, so it lights only the planet's lower edge */
export const NSUN = new T.Vector3(-.10, -.24, .98).normalize();
export const uniforms = () => { const U = (v) => ({ value: v }); return { night: U(0), nK: U(new T.Vector2(1, 1)), nL: U(new T.Vector3()), nR: U(new T.Vector3()), nX: U(new T.Vector3(1, 0, 0)), nU: U(new T.Vector3(0, 1, 0)), nD: U(new T.Vector3(0, 0, 1)), nMap: U(null), nMat: U(new T.Matrix4()), tailP: U(new T.Vector3()), sideP: U(new T.Vector3()), sideK: U(0) }; };
export function lamps(land, rk) {
  const u = land.uniforms, rt = new T.WebGLRenderTarget(2048, 1024, { type: T.HalfFloatType, format: T.RedFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: true }); u.nMap.value = rt.texture;
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(38, 2.3, .25, 420), F = "precision highp float;in vec3 P;in float D;uniform vec3 nL;uniform vec4 hole;out vec4 O;void main(){if(max(abs(P.x-hole.x),abs(P.z-hole.y))<hole.z)discard;O=vec4(distance(P,nL),0.,0.,1.);}";
  land.group.children.slice(0, 5).forEach((o) => { const m = o.material, q = new T.ShaderMaterial({ glslVersion: T.GLSL3, defines: m.defines, vertexShader: m.vertexShader, fragmentShader: F, uniforms: m.uniforms }), x = new T.Mesh(o.geometry, q); x.frustumCulled = false; sc.add(x); });
  const im = new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { nL: u.nL }, vertexShader: "out vec3 P;void main(){vec4 w=instanceMatrix*vec4(position,1.);P=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}", fragmentShader: "precision highp float;in vec3 P;uniform vec3 nL;out vec4 O;void main(){O=vec4(distance(P,nL),0.,0.,1.);}" });
  const twins = []; const twin = (o) => { const x = new T.InstancedMesh(o.geometry, im, 1); x.instanceMatrix = o.instanceMatrix; x.frustumCulled = false; sc.add(x); twins.push([o, x]); }; rk.meshes.forEach(twin);
  const m4 = new T.Matrix4(), b = new T.Vector3();
  return { twin, rt, sc, cam, place(car, k, k2) { const e = car.quaternion; u.nK.value.set(k, k2); u.sideP.value.set(1.55, .55, -.35).applyQuaternion(car.quaternion).add(car.position); u.nX.value.set(1, 0, 0).applyQuaternion(e); u.nU.value.set(0, 1, 0).applyQuaternion(e); u.nD.value.set(0, 0, 1).applyQuaternion(e); u.nL.value.set(0, .72, 1.95).applyQuaternion(e).add(car.position); u.nR.value.set(0, 1.56, .1).applyQuaternion(e).add(car.position); u.tailP.value.set(0, .8, -2.2).applyQuaternion(e).add(car.position); },
    draw(r) { cam.position.copy(u.nL.value); cam.up.copy(u.nU.value); cam.lookAt(b.copy(u.nL.value).addScaledVector(u.nD.value, 10).addScaledVector(u.nU.value, -.9)); cam.updateMatrixWorld(); u.nMat.value.multiplyMatrices(cam.projectionMatrix, m4.copy(cam.matrixWorld).invert()); twins.forEach(([o, x]) => (x.count = o.count)); const a = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(rt); r.clear(); r.render(sc, cam); r.setRenderTarget(null); r.shadowMap.autoUpdate = a; } };
}
/* Markers by night: amber glass that throws the lamps' light straight back. */
export function markerMats(land) { const un = land.uniforms, V = "out vec3 P,N;void main(){vec4 w=instanceMatrix*vec4(position,1.);P=w.xyz;N=normal;gl_Position=projectionMatrix*viewMatrix*w;}", M = (f) => new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: un, vertexShader: V, fragmentShader: "precision highp float;in vec3 P,N;out vec4 O;" + LAMPS + "void main(){" + f + "}" });
  return [M("float e=nGlow(P);O=vec4(vec3(.05,.05,.052)*e*(.2+max(dot(N,-nD),0.)),1.);"), M("float e=nGlow(P);float f=.55+.45*max(dot(N,-nD),0.);O=vec4(vec3(1.,.40,.075)*(.04+min(e*2.6,2.6))*f,0.);")]; }
