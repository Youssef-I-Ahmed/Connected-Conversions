/* The hand that signs: a real human hand, with a sleeve in the company's colour. It lies along x and points to +x; the back of the hand is up (+y), the thumb at -z.
   Its shape is public/assets/film/hand.json, made from the MakeHuman base mesh (CC0 1.0). */
import * as T from 'three';
import { clamp, mix } from '../../hero/hand';

/** what hand.json holds: points, bones and weights, as base64 */
export type HandData = { hand: number; p: string; i: string; j: string; w: string; a: string; bones: number[][] };
/** degrees. f: index to little finger, each knuckle, middle, tip, to the side. t: thumb across the palm, away from it, bend. w: wrist up, turned, to the side. */
export type Pose = { f: number[][]; t: number[]; w: number[] };
const D = Math.PI / 180, SKIN = { base: '#e6b695', deep: '#b8553f', nail: '#eec0ae' };
const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;

function body(H: HandData) {
  const g = new T.BufferGeometry(), p = Float32Array.from(new Int16Array(bytes(H.p)), (v) => v / 100);
  g.setAttribute('position', new T.BufferAttribute(p, 3));
  g.setAttribute('rest', new T.BufferAttribute(p.slice(), 3));
  g.setAttribute('skinIndex', new T.BufferAttribute(new Uint8Array(bytes(H.j)), 4));
  g.setAttribute('skinWeight', new T.BufferAttribute(new Uint8Array(bytes(H.w)), 4, true));
  g.setAttribute('more', new T.BufferAttribute(new Uint8Array(bytes(H.a)), 4, true));
  g.setIndex(new T.BufferAttribute(new Uint16Array(bytes(H.i)), 1));
  g.computeVertexNormals();
  g.setDrawRange(0, H.hand); // without the arm, which the sleeve hides
  return g;
}

/** Cloth: a sleeve that is open at the hand, with an edge and a few folds. */
function cloth(from: number, long: number, w: [number, number], h: [number, number], folds: number, steps: number) {
  const R = 56, at: [number, number][] = [[0.0 + 9 / long, 0.86], [2 / long, 0.88], [0, 0.93], [-0.7 / long, 0.965], [0, 1]]; // inside, over the edge, outside
  for (let i = 1; i <= steps; i++) at.push([(i / steps) ** 1.25, 1]);
  const p: number[] = [], f: number[] = [];
  at.forEach(([q, k]) => {
    const t = Math.sqrt(clamp(q)), x = from - q * long;
    for (let j = 0; j < R; j++) {
      const a = (j / R) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = smoothEdge(q * long),
        fold = folds * e * (Math.sin(x * 0.17 + a * 2 + Math.sin(a * 3) * 0.7) * 0.5 + Math.sin(x * 0.075 - a + 1.3) * 0.7 + Math.max(0, Math.sin(x * 0.31 + Math.cos(a) * 2.2)) ** 3 * 0.55);
      p.push(x, Math.sign(s) * Math.abs(s) ** 0.86 * (mix(...h, t) * k + fold), -Math.sign(c) * Math.abs(c) ** 0.86 * (mix(...w, t) * k + fold));
    }
  });
  for (let i = 0; i < at.length - 1; i++) for (let j = 0; j < R; j++) {
    const a = i * R + j, b = i * R + ((j + 1) % R);
    f.push(a, b, a + R, b, b + R, a + R);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('rest', new T.Float32BufferAttribute(p, 3));
  g.setIndex(f);
  g.computeVertexNormals();
  return g;
}
const smoothEdge = (d: number) => clamp((d - 3) / 22) ** 1.3;
const SW: [number, number] = [15.6, 22], SH: [number, number] = [12.6, 17], S0 = -13, SL = 520;


const NOISE = `
float h3(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
/* the lines of the palm and of the joints: 0 to 1 */
const CREASE = `
float arcL(vec2 p,vec2 c,float r,float a,float b){vec2 d=p-c;float t=atan(d.y,d.x);return abs(length(d)-r)+8.*(smoothstep(a,a-.25,t)+smoothstep(b,b+.25,t));}
float creases(vec3 r,vec4 m){
  float w=n3(r*.9)*.5-.25,palm=smoothstep(.5,-2.5,r.y)*step(2.,r.x)*step(r.x,30.);
  vec2 p=r.xz+w;
  float a=arcL(p,vec2(6.,-13.),12.5,-.35,1.75),b=arcL(p,vec2(17.,17.),15.5,-2.55,-1.35),c=arcL(p,vec2(33.,-9.),11.,1.5,2.95);
  float lines=max(max(exp(-a*a*7.),exp(-b*b*8.)),exp(-c*c*9.))*palm;
  float d=m.z*8.+w*.5,j=exp(-d*d*7.)+.55*exp(-(d-.95)*(d-.95)*12.);
  return clamp(max(lines,j*(1.-m.y)*.85),0.,1.);
}`;
const HEAD_V = 'attribute vec3 rest;varying vec3 vR;', HEAD_F = 'varying vec3 vR;';

/** the skin of the human hand */
/* unit: how large a millimetre of the hand is in the scene */
function skin(unit: number) {
  const m = new T.MeshPhysicalMaterial({ color: '#fff', roughness: 0.56, metalness: 0, specularIntensity: 0.55, sheen: 0.25, sheenRoughness: 0.5, sheenColor: new T.Color('#ffb59a') });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { sBase: { value: new T.Color(SKIN.base) }, sDeep: { value: new T.Color(SKIN.deep) }, sNail: { value: new T.Color(SKIN.nail) }, unit: { value: unit } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 more;varying vec4 vM;' + HEAD_V).replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=rest;vM=more;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vM;uniform float unit;uniform vec3 sBase,sDeep,sNail;float cr,nail,bmp;' + HEAD_F + NOISE + CREASE)
      .replace('#include <color_fragment>', `
        nail=smoothstep(.45,.62,vM.y);cr=creases(vR,vM)*(1.-nail);
        float cav=vM.x,tip=smoothstep(46.,55.,vR.x+abs(vR.z)*.25),mot=n3(vR*.22)*.6+n3(vR*.7)*.4;
        float red=clamp(.10+.5*smoothstep(.5,.85,cav)+.30*(1.-smoothstep(.0,.35,vM.z))+.28*tip+.38*(mot-.5)+.2*smoothstep(1.,-6.,vR.y),0.,1.);
        vec3 sk=mix(sBase,sDeep,red*.42);
        float vein=smoothstep(.055,.0,abs(n3(vec3(vR.x*.05,vR.z*.17,3.))-.5))*smoothstep(3.,7.,vR.y)*step(vR.x,24.);
        sk=mix(sk,sk*vec3(.80,.90,.98),vein*.45);
        sk=mix(sk,sDeep*.8,cr*.26);
        float lun=smoothstep(.62,.66,vM.y);
        diffuseColor.rgb=mix(sk,mix(sNail*.86,sNail,lun),nail);
        bmp=(n3(vR*4.)*.35+n3(vR*vec3(3.,8.,8.))*.35-cr*1.1)*(1.-nail)+vein*.8;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor+(n3(vR*2.)-.5)*.14,.24,nail);')
      .replace('#include <normal_fragment_maps>', `
        {vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);float hx=dFdx(bmp),hy=dFdy(bmp),k=.17;vec3 r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1);
        vec3 g=sign(det)*(hx*r1+hy*r2);float far=1.-smoothstep(.12,.5,length(fwidth(vR)));normal=normalize(abs(det)*normal+k*unit*far*g*-1.);}`)
      // light goes a little way through the skin: the shadow's edge is red
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        {float li=dot(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,vec3(.333))/max(.02,dot(diffuseColor.rgb,vec3(.333)));
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.17,.035,.015)*smoothstep(1.05,.35,li);}`);
  };
  m.customProgramCacheKey = () => 'skin';
  return m;
}

function fabric(color: string) {
  const m = new T.MeshPhysicalMaterial({ color, side: T.DoubleSide, roughness: 0.95, specularIntensity: 0.08 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD_V).replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=rest;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD_F + NOISE).replace('#include <color_fragment>', `#include <color_fragment>
      {float q=atan(vR.y,vR.z)*17.;vec2 c=vec2(vR.x*2.1+q*1.05,q*2.1);float f=1.-smoothstep(.25,.9,max(fwidth(c.x),fwidth(c.y)));
      float tw=sin(c.x*3.14159)*.5+.5;diffuseColor.rgb*=1.+(tw-.5)*.2*f+(n3(vR*vec3(1.2,3.,3.))-.5)*.09;}`);
  };
  m.customProgramCacheKey = () => 'cloth';
  return m;
}

const solid = (g: T.BufferGeometry, m: T.Material) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; return o; };
const pale = (hex: string, strong: number) => new T.Color(hex).convertLinearToSRGB().lerp(new T.Color(1, 1, 1), 1 - strong).convertSRGBToLinear();

export function hand(H: HandData, color: string, unit: number) {
  const group = new T.Group();
  const bones = H.bones.map(() => new T.Bone()), up = [-1, 0, 1, 2, 3, 4, 2, 6, 7, 2, 9, 10, 2, 12, 13, 2, 15, 16],
    at = H.bones.map(([x, y, z]) => new T.Vector3(x, y, z)),
    still = H.bones.map(([x, y, z, a, b, c], i) => { // the thumb's bones lie along it, with its nail up
      if (i < 3 || i > 5) return new T.Quaternion();
      const X = new T.Vector3(a - x, b - y, c - z).normalize(), Y = new T.Vector3(0, 0.26, -0.96).addScaledVector(X, -(X.y * 0.26 - X.z * 0.96)).normalize();
      return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, X.clone().cross(Y)));
    }),
    base = bones.map((b, i) => {
      const j = up[i], q = still[i].clone();
      if (j < 0) { b.position.copy(at[i]); group.add(b); return q; }
      const back = still[j].clone().invert();
      b.position.copy(at[i]).sub(at[j]).applyQuaternion(back);
      q.premultiply(back); b.quaternion.copy(q); bones[j].add(b);
      return q;
    }),
    mesh = new T.SkinnedMesh(body(H), skin(unit)), e = new T.Euler(), q = new T.Quaternion(),
    turn = (i: number, x: number, y: number, z: number) => bones[i].quaternion.copy(base[i]).multiply(q.setFromEuler(e.set(x * D, y * D, z * D, 'YZX')));
  group.updateMatrixWorld(true);
  const skeleton = new T.Skeleton(bones);
  mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  mesh.bind(skeleton, new T.Matrix4()); group.add(mesh);
  group.add(solid(cloth(S0, SL, SW, SH, 0.36, 90), fabric(color)), solid(cloth(-5.5, 30, [12.4, 13.2], [9.9, 10.6], 0.08, 10), fabric('#ffffff')));
  const button = new T.CylinderGeometry(1.55, 1.55, 0.9, 20);
  [0, 1, 2].forEach((i) => { const b = solid(button, new T.MeshStandardMaterial({ color: pale(color, 0.72), roughness: 0.35 })); b.position.set(S0 - 5 - i * 4.4, -4.5, 15.6 + i * 0.25); b.rotation.x = Math.PI / 2 + 0.3; group.add(b); });
  return {
    group,
    pose(p: Pose) {
      p.f.forEach(([a, b, c, side], k) => { const i = 6 + k * 3; turn(i, 0, side, -a); turn(i + 1, 0, 0, -b); turn(i + 2, 0, 0, -c); });
      turn(3, p.t[0] * 0.9, -p.t[0] * 0.55, -p.t[1] * 0.5); turn(4, 0, 0, -p.t[1] * 0.55 - p.t[2] * 0.3); turn(5, 0, 0, -p.t[2]);
      turn(2, p.w[1], p.w[2], p.w[0]); bones[2].scale.setScalar(1.16);
    },
  };
}
