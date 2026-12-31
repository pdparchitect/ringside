// What the car's paint and glass reflect: lit ice below, a black sky, and Saturn.
import * as T from "./lib/three.module.min.js";
export const SUN = new T.Vector3(-.84, .30, .30).normalize(), SAT = new T.Vector3(.40, .31, .86).normalize();
export function envMap(r) {
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { sun: { value: SUN }, sat: { value: SAT } }, vertexShader: "varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `varying vec3 d;uniform vec3 sun,sat;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){vec3 v=normalize(d);vec3 c=vec3(.004,.006,.010);float a=atan(v.x,v.z);float hz=.035+.10*n(vec2(a*2.5,1.))+.05*n(vec2(a*9.,4.));
      float lit=.5+.5*dot(normalize(v.xz+1e-4),-normalize(sun.xz));vec3 ice=mix(vec3(.10,.17,.30),vec3(1.05,1.08,1.12),.18+.82*lit*lit);
      vec2 g=v.xz/max(.03,-v.y);float q=n(g*.8)*.6+n(g*2.7)*.4;ice*=.55+.75*q;if(v.y<hz)c=mix(ice*.75,ice,smoothstep(hz,-.4,v.y));
      float s=dot(v,sat);vec3 S=vec3(1.0,.80,.55)*1.25;c=mix(c,S,smoothstep(.945,.955,s)*step(hz,v.y));c+=vec3(9.,8.6,8.)*smoothstep(.9975,.999,dot(v,sun));gl_FragColor=vec4(c,1.);}` });
  const s = new T.Scene(); s.add(new T.Mesh(new T.SphereGeometry(10, 48, 32), m)); const p = new T.PMREMGenerator(r), t = p.fromScene(s, .012, .1, 100).texture; p.dispose(); return t;
}
/* fetched, not given to an <img>, so a web page can use what it downloaded behind its progress bar (noodlet.json, "assets") */
export async function picture(u) { const r = await fetch(u); if (!r.ok) throw Error(u + " " + r.status); const at = URL.createObjectURL(await r.blob()); try { return await new T.TextureLoader().loadAsync(at); } finally { URL.revokeObjectURL(at); } }
