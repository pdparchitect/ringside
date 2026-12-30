// The car: its parts come from data/car.bin (modelled for this game), its moving pieces are put together here.
import * as T from "./lib/three.module.min.js";
const NOISE = `uniform highp sampler3D uN3;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=x-i;f=f*f*(3.-2.*f);return texture(uN3,(i+f+.5)/64.).r;}
float fb(vec3 p){return n3(p)*.5+n3(p*2.1)*.27+n3(p*4.3)*.15+n3(p*8.7)*.08;}`;
export const shared = { uShade: { value: 1 }, uFrost: { value: .55 }, uDecal: { value: null }, uN3: { value: null } };
function noise3() { const N = 64, d = new Uint8Array(N ** 3); let q = 1234567; for (let i = 0; i < d.length; i++) { q = (Math.imul(q, 1664525) + 1013904223) >>> 0; d[i] = q >>> 24; } const t = new T.Data3DTexture(d, N, N, N); t.format = T.RedFormat; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; }
/* Adds baked occlusion, the terrain's shadow, frost, and per-part surface code to one of three's own materials. */
export function dress(m, surf, frost = 1, glow = "") {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float ao;varying float vAO;varying vec3 vP,vN0;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvAO=ao;vP=position;vN0=normal;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vAO;varying vec3 vP,vN0;uniform float uShade,uFrost;uniform sampler2D uDecal;float gFrost=0.;" + NOISE)
      .replace("#include <map_fragment>", `#include <map_fragment>
        vec3 N0=normalize(vN0);${surf || ""}
        ${frost ? "" : "if(false)"}{float f=fb(vP*26.)*.55+fb(vP*95.)*.45;float low=smoothstep(.98,.44,vP.y);low*=low;float up=smoothstep(.5,.98,N0.y);float broad=n3(vP*3.1);
         float k=${frost.toFixed(2)}*uFrost*(1.-.62*smoothstep(-.4,-.8,N0.y))*(low*1.15+up*.16*broad+(1.-vAO)*.42+smoothstep(-1.6,-2.05,vP.z)*.25);gFrost=smoothstep(.70,1.02,f+k*.75)*.9;
         float sp=smoothstep(.80,.92,n3(vP*210.))*smoothstep(1.25,.5,vP.y)*uFrost*${frost.toFixed(2)};gFrost=max(gFrost,sp*.55);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.92,.98),gFrost*.93);}`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.78,gFrost);")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor*=1.-gFrost;")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n" + glow)
      .replace("#include <aomap_fragment>", `float A=vAO*vAO*(3.-2.*vAO);reflectedLight.indirectDiffuse*=mix(.05,1.,vAO);reflectedLight.indirectSpecular*=mix(.02,1.,A);
        #ifdef USE_CLEARCOAT
        clearcoatSpecularIndirect*=mix(.02,1.,A)*(1.-gFrost);clearcoatSpecularDirect*=(1.-gFrost);
        #endif`);
  };
  m.customProgramCacheKey = () => (surf || "") + frost + glow + m.type; return m;
}
const P = (o) => new T.MeshPhysicalMaterial(o), S = (o) => new T.MeshStandardMaterial(o);
const paintSurf = `
  vec3 cA=vec3(.80,.115,.018),cB=vec3(.80,.80,.76),cC=vec3(.018,.02,.024);vec3 c=cA;float ax=abs(vP.x);
  // livery: pale nose and spine, a dark band that sweeps up behind the door
  float sp=smoothstep(.004,-.004,ax-.215-.05*(1.2-vP.z)*step(0.,1.2-vP.z)*.35);float topm=smoothstep(.45,.55,N0.y);
  c=mix(c,cB,sp*topm);c=mix(c,cC,smoothstep(.003,-.003,abs(ax-.245-.05*(1.2-vP.z)*step(0.,1.2-vP.z)*.35)-.010)*topm);
  float sw=vP.z+.95-(vP.y-.5)*.75;float side=step(.35,abs(N0.x));
  c=mix(c,cB,smoothstep(.004,-.004,abs(sw)-.14)*side*step(vP.y,1.02));c=mix(c,cC,smoothstep(.004,-.004,abs(sw-.185)-.022)*side*step(vP.y,1.02));
  // race number and small marks
  if(side>.5&&vP.y<1.0){vec2 u=vec2((vP.x>0.?-1.:1.)*(vP.z-.05)/.56+.5,(vP.y-.50)/.46);if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){vec4 d=texture2D(uDecal,vec2(u.x*.5,u.y));c=mix(c,d.rgb,d.a);}}
  if(N0.y>.6&&vP.z<-.05&&vP.z>-.62){vec2 u=vec2(-vP.x/.5+.5,(vP.z+.62)/.5);if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){vec4 d=texture2D(uDecal,vec2(.5+u.x*.5,u.y));c=mix(c,d.rgb,d.a);}}
  // a used machine: stone chips down to primer and steel, long scratches, oil, and tape over a split
  {float hit=n3(vP*52.)*.6+n3(vP*131.)*.4;float zone=.10*smoothstep(1.2,2.,vP.z)+.12*smoothstep(.95,.5,vP.y)+.05*side;float chip=smoothstep(.735,.755,hit+zone);float prim=smoothstep(.700,.715,hit+zone);c=mix(c,vec3(.33,.315,.29),prim);c=mix(c,vec3(.115,.11,.108),chip);
   vec3 q=vec3(vP.z*3.1,vP.y*170.,vP.x*12.);float sc=smoothstep(.80,.90,n3(q))*smoothstep(.45,.7,n3(vP*5.+9.))*side;float s2=smoothstep(.84,.93,n3(vec3(vP.z*150.+vP.x*90.,vP.x*7.,vP.y*5.)))*(1.-side)*smoothstep(.4,.7,n3(vP*4.));c=mix(c,vec3(.36,.33,.30),max(sc,s2)*.75);
   float fl=smoothstep(.35,.75,n3(vP*vec3(2.,2.,2.)+31.));c=mix(c,c*vec3(.80,.72,.68)+vec3(.012),fl*.55);
   float oil=smoothstep(.52,.80,n3(vec3(vP.x*26.,vP.y*3.4,vP.z*2.))+.25*smoothstep(-1.45,-1.95,vP.z))*smoothstep(-1.2,-1.7,vP.z)*smoothstep(.66,.42,ax);c=mix(c,vec3(.022,.017,.013),oil*.80);
   vec2 tp=vec2(vP.z-1.62,vP.y-.70);tp=mat2(.90,.43,-.43,.90)*tp;float tk=step(abs(tp.x),.15)*step(abs(tp.y),.024)*side*step(0.,vP.x);vec2 t2=vec2(vP.z-1.60,vP.y-.70);t2=mat2(.93,-.36,.36,.93)*t2;tk=max(tk,step(abs(t2.x),.12)*step(abs(t2.y),.024)*side*step(0.,vP.x));c=mix(c,vec3(.46,.455,.44)*(.7+.4*n3(vP*vec3(30.,400.,400.))),tk);}
  // worn edges and grime in the corners
  float w=fb(vP*22.);c=mix(c,vec3(.30,.29,.28),smoothstep(.70,.80,w+.18*(1.-abs(N0.y))*0.)*.35);c*=mix(.45,1.,smoothstep(.2,.75,vAO+.25*w));diffuseColor.rgb=c;`;
function decal() { const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const x = c.getContext("2d"); x.textAlign = "center"; x.textBaseline = "middle";
  x.fillStyle = "#ece9e1"; x.beginPath(); x.ellipse(256, 262, 178, 212, 0, 0, 7); x.fill(); x.fillStyle = "#0d0f12"; x.font = "italic 900 350px 'Helvetica Neue',Arial"; x.fillText("27", 246, 282);
  x.font = "900 330px 'Helvetica Neue',Arial"; x.save(); x.translate(768, 266); x.fillText("27", 0, 0); x.restore(); const t = new T.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = T.SRGBColorSpace; return t; }
export const mats = {};
export async function gz(u) { const r = await fetch(u); if (!r.ok) throw Error(u + " " + r.status); let b = await r.arrayBuffer(); const h = new Uint8Array(b, 0, 2); return h[0] === 31 && h[1] === 139 ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer() : b; }
export async function loadCar(base = "data/") {
  const [head, buf] = await Promise.all([fetch(base + "car.json").then((r) => r.json()), gz(base + "car.bin.gz")]); shared.uDecal.value = decal(); shared.uN3.value = noise3();
  const g = {}; for (const p of head) { if (p.name === "bolts") { g.bolts = new Float32Array(buf, p.at, p.n * 6); continue; }
    const q = new Uint16Array(buf, p.at, p.v * 4), nn = new Int8Array(buf, p.at + p.v * 8, p.v * 4), ao = new Uint8Array(buf, p.at + p.v * 8, p.v * 4), pos = new Float32Array(p.v * 3), nor = new Float32Array(p.v * 3), a = new Float32Array(p.v);
    for (let i = 0; i < p.v; i++) { for (let k = 0; k < 3; k++) { pos[i * 3 + k] = p.lo[k] + (p.hi[k] - p.lo[k]) * q[i * 4 + k] / 65535; nor[i * 3 + k] = nn[i * 4 + k] / 127; } a[i] = ao[i * 4 + 3] / 255; }
    const b = new T.BufferGeometry(); b.setAttribute("position", new T.BufferAttribute(pos, 3)); b.setAttribute("normal", new T.BufferAttribute(nor, 3)); b.setAttribute("ao", new T.BufferAttribute(a, 1)); b.setIndex(new T.BufferAttribute(new Uint32Array(buf.slice(p.at + p.v * 12, p.at + p.v * 12 + p.i * 4)), 1)); b.computeBoundingSphere(); g[p.name] = b; }
  Object.assign(mats, {
    paint: dress(P({ roughness: .42, metalness: 0, clearcoat: 1, clearcoatRoughness: .10 }), paintSurf, .9),
    black: dress(S({ color: 0x15171a, roughness: .58, metalness: .05 }), "", .75),
    metal: dress(S({ color: 0x8c9096, roughness: .34, metalness: 1 }), "diffuseColor.rgb*=.72+.4*fb(vP*30.);if(vP.z<-1.99&&vP.y<1.)diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.50,.62),smoothstep(-1.99,-2.16,vP.z));", .6),
    glass: P({ color: 0x0b1116, roughness: .04, metalness: 0, transparent: true, opacity: .42, envMapIntensity: 1.5, specularIntensity: 1 }),
    lens: dress(P({ color: 0x9fb0bd, roughness: .06, clearcoat: 1, emissive: 0xffe9c8, emissiveIntensity: 1 }), "", .2, `{vec2 c=vP.y>1.4?vec2((abs(vP.x)<.21?abs(vP.x)-.105:abs(vP.x)-.315)/.078,(vP.y-1.515)/.041):vec2(abs(vP.x)-.379,vP.y-.722)/.088;float r=length(c);float core=exp(-r*r*(vP.y>1.4?5.:9.));float ribs=.65+.35*sin(c.x*34.);float mud=smoothstep(.45,.75,fb(vP*38.));totalEmissiveRadiance*=(core*9.*ribs+.35*smoothstep(1.,.6,r)*ribs+.05)*(1.-.75*mud);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.58,.60),mud*.6);}`),
    tail: dress(S({ color: 0x3a0503, roughness: .22, emissive: 0xff1c05, emissiveIntensity: 1 }), "", .2, "{vec2 g=abs(fract(vP.xy*vec2(48.,46.))-.5);totalEmissiveRadiance*=.5+4.*smoothstep(.45,.05,length(g));}"),
    suit: dress(S({ color: 0xd9d8d2, roughness: .82 }), "if(vP.y>1.17){diffuseColor.rgb=mix(vec3(.85),vec3(.72,.10,.02),smoothstep(.004,-.004,abs(vP.x)-.03));roughnessFactor_=.25;}".replace("roughnessFactor_=.25;", ""), .1),
    visor: S({ color: 0xc98a2a, roughness: .08, metalness: 1 }),
    tyre: dress(S({ color: 0x141517, roughness: .88 }), "float R=length(vP.yz);diffuseColor.rgb*=.75+.5*n3(vP*60.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.82,.90),smoothstep(.42,.95,fb(vP*48.)*.8+(1.-vAO)*.62-.10*smoothstep(.40,.43,R))*.85);", 0),
    rim: dress(S({ color: 0x9aa0a6, roughness: .30, metalness: 1 }), "diffuseColor.rgb*=.8+.3*n3(vP*50.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.7,.78,.86),smoothstep(.55,1.,fb(vP*55.)+(1.-vAO)*.45)*.6);", 0),
    hub: dress(P({ color: 0xc02a06, roughness: .4, clearcoat: 1, clearcoatRoughness: .15 }), "", 0), caliper: dress(S({ color: 0xb98f1c, roughness: .45, metalness: .3 }), "", 0),
    disc: S({ color: 0x5d6166, roughness: .32, metalness: 1 }), bolt: S({ color: 0xa8adb3, roughness: .3, metalness: 1 }), arm: S({ color: 0x2b2e33, roughness: .42, metalness: .7 }), spring: S({ color: 0xb42806, roughness: .4, metalness: .2 }), rod: S({ color: 0xcdd2d8, roughness: .14, metalness: 1 }) });
  const car = new T.Group(), body = new T.Group(); car.add(body); const mesh = (n, m = n) => { const o = new T.Mesh(g[n], mats[m]); o.castShadow = m !== "glass"; o.receiveShadow = true; return o; };
  car.parts = {}; for (const n of ["paint", "black", "metal", "suit", "visor", "lens", "tail", "glass"]) body.add((car.parts[n] = mesh(n))); body.children.at(-1).renderOrder = 5;
  const bg = new T.CylinderGeometry(.0085, .0095, .007, 6), B = new T.InstancedMesh(bg, mats.bolt, g.bolts.length / 6), Mx = new T.Matrix4(), Qx = new T.Quaternion(), up = new T.Vector3(0, 1, 0); for (let i = 0; i < g.bolts.length / 6; i++) { const b = g.bolts, n = new T.Vector3(b[i * 6 + 3], b[i * 6 + 4], b[i * 6 + 5]); Qx.setFromUnitVectors(up, n); Mx.compose(new T.Vector3(b[i * 6], b[i * 6 + 1], b[i * 6 + 2]).addScaledVector(n, .002), Qx, new T.Vector3(1, 1, 1)); B.setMatrixAt(i, Mx); } body.add(B);
  // spikes in the tread and nuts round the rim are shared by all four wheels
  const spike = new T.ConeGeometry(.0058, .017, 6), nut = new T.CylinderGeometry(.0095, .0105, .012, 6);
  const wheels = []; for (let w = 0; w < 4; w++) { const L = w % 2 ? -1 : 1, front = w < 2, knuckle = new T.Group(), spin = new T.Group(), flip = new T.Group(); flip.scale.x = L; for (const n of ["tyre", "rim", "hub"]) flip.add(mesh(n)); if (L < 0) flip.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); const src = mats[Object.keys(mats).find((k) => o.geometry === g[k])]; o.material.onBeforeCompile = src.onBeforeCompile; o.material.customProgramCacheKey = src.customProgramCacheKey; } });
    const sp = new T.InstancedMesh(spike, mats.bolt, 120); for (let i = 0; i < 120; i++) { const a = (i + .5) / 120 * Math.PI * 2, x = [-.128, .045, -.045, .128][i % 4]; const n = new T.Vector3(0, Math.cos(a), Math.sin(a)); Qx.setFromUnitVectors(up, n); Mx.compose(n.clone().multiplyScalar(.430).setX(x), Qx, new T.Vector3(1, 1, 1)); sp.setMatrixAt(i, Mx); } spin.add(sp);
    const nu = new T.InstancedMesh(nut, mats.bolt, 24); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; Qx.setFromUnitVectors(up, new T.Vector3(1, 0, 0)); Mx.compose(new T.Vector3(L * .163, Math.cos(a) * .281, Math.sin(a) * .281), Qx, new T.Vector3(1, 1, 1)); nu.setMatrixAt(i, Mx); } spin.add(nu); spin.add(flip); const di = new T.Mesh(new T.CylinderGeometry(.165, .165, .018, 40), mats.disc); di.rotation.z = Math.PI / 2; di.position.x = -L * .03; spin.add(di); knuckle.add(spin); const cal = mesh("caliper"); cal.scale.x = 1; cal.position.x = -L * .03 + .02; knuckle.add(cal);
    body.add(knuckle);
    // two wishbones, a coilover and a driveshaft, moved every frame
    const rod = (r, m) => { const o = new T.Mesh(new T.CylinderGeometry(r, r, 1, 14), m); o.castShadow = true; body.add(o); return o; }; const coil = []; const pts = []; for (let i = 0; i <= 120; i++) { const t = i / 120, a = t * Math.PI * 2 * 7.5; pts.push(new T.Vector3(Math.cos(a) * .046, t - .5, Math.sin(a) * .046)); }
    const cg = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 130, .0085, 6); const spring = new T.Mesh(cg, mats.spring); spring.castShadow = true; body.add(spring);
    wheels.push({ L, front, knuckle, spin, arms: [[.20, .16, 0], [.20, -.16, 0], [.02, .13, 1], [.02, -.13, 1]].map(([y, z, hi]) => ({ o: rod(hi ? .015 : .021, mats.arm), y: hi ? .70 : .50, z, hi })), shaft: rod(.022, mats.rod), tie: front ? rod(.010, mats.rod) : null, damper: rod(.024, mats.rod), sleeve: rod(.031, mats.arm), spring, x: L * .98, z: front ? 1.34 : -1.30 }); }
  const A = new T.Vector3(), D = new T.Vector3(), C = new T.Vector3(); const link = (o, a, b, s = 1) => { C.subVectors(b, a); const l = C.length(); o.position.addVectors(a, b).multiplyScalar(.5); o.quaternion.setFromUnitVectors(up, C.multiplyScalar(1 / l)); o.scale.set(1, l * s, 1); };
  /* y: wheel centre heights, st: steering angle, sp: turn of each wheel */
  car.pose = (y, st, sp) => { wheels.forEach((w, i) => { const cy = y[i], L = w.L, a = w.front ? st : 0; w.knuckle.position.set(w.x, cy, w.z); w.knuckle.rotation.set(0, a, (cy - .43) * L * .10); w.spin.rotation.x = sp[i];
      for (const r of w.arms) { A.set(L * .53, r.y, w.z + r.z * 1.05); D.set(L * (r.hi ? .84 : .86), cy + (r.hi ? .115 : -.10), w.z); link(r.o, A, D); } A.set(L * .45, .56, w.z); D.set(L * .90, cy, w.z); link(w.shaft, A, D); if (w.tie) { A.set(L * .50, .54, w.z - .20); D.set(L * .84, cy + .01, w.z - .12); link(w.tie, A, D); }
      A.set(L * .56, .86, w.z - (w.front ? .02 : -.02)); D.set(L * .76, cy - .06, w.z); link(w.damper, A, D); const m = D.clone().lerp(A, .62); link(w.sleeve, m, A); const q = D.clone().lerp(A, .14), z = D.clone().lerp(A, .95); link(w.spring, q, z); }); };
  car.geo = g; car.under = wheels.flatMap((w) => [w.knuckle, w.shaft, w.damper, w.sleeve, w.spring, ...(w.tie ? [w.tie] : []), ...w.arms.map((x) => x.o)]); car.pose([.43, .43, .43, .43], 0, [0, 0, 0, 0]); car.body = body; car.wheels = wheels; return car;
}
