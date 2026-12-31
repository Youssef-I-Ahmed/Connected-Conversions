/* What happens to a picture after it is drawn. Once in full size: the scene, smoothed (4 samples a pixel) and with its depth. In half size, a quarter of the work: the soft shade in
   corners (read from that depth, the scene is not drawn a second time) and everything that is out of focus. Then both are laid over the sharp picture, and its edges are smoothed. */
import * as T from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

const VERT = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const DEEP = `varying vec2 vUv;uniform highp sampler2D depth;uniform float near,far,focus,wide;uniform vec2 size;
  float away(float d){return near*far/(far-d*(far-near));}
  float coc(float z){return max(0.,clamp(abs(focus-1./z)*wide,0.,.021)*size.y-1.4);}`;

/* the shade in corners: ground truth ambient occlusion after Jimenez et al., three slices, both ways */
const SHADE = `${DEEP}uniform vec4 lens;
  float at(vec2 u){return away(textureLod(depth,u,0.).x);}
  vec3 eye(vec2 u,float z){return vec3((u*2.-1.+lens.zw)*lens.xy*z,-z);}
  void main(){
    ivec2 p=ivec2(gl_FragCoord.xy)*2;float d=texelFetch(depth,p,0).x,z=away(d);
    if(d>=.99999||z>14.){gl_FragColor=vec4(1.,min(z,99.),0.,1.);return;}
    ivec2 X=ivec2(1,0),Y=ivec2(0,1),top=ivec2(size)-1;vec2 px=1./size,u=(vec2(p)+.5)*px;
    #define G(o) away(texelFetch(depth,clamp(p+(o),ivec2(0),top),0).x)
    float l=G(-X),r=G(X),b=G(-Y),t=G(Y),l2=G(-X*2),r2=G(X*2),b2=G(-Y*2),t2=G(Y*2);
    vec3 c=eye(u,z);
    vec3 dx=abs(2.*l-l2-z)<abs(2.*r-r2-z)?c-eye(u-vec2(px.x,0.),l):eye(u+vec2(px.x,0.),r)-c;
    vec3 dy=abs(2.*b-b2-z)<abs(2.*t-t2-z)?c-eye(u-vec2(0.,px.y),b):eye(u+vec2(0.,px.y),t)-c;
    vec3 n=normalize(cross(dx,dy)),v=normalize(-c);
    ivec2 cell=ivec2(gl_FragCoord.xy)&3;float k=float((cell.x*5+cell.y*9+((cell.x^cell.y)&2)*3)&15)/16.,start=fract(k*7.+.5*float((cell.x+cell.y)&1));
    float reach=min(.3/z/lens.y*.5,.22),sum=0.;c*=.9985;
    for(int i=0;i<SLICES;i++){
      float a=(float(i)+k)*3.14159265/float(SLICES);vec2 way=vec2(cos(a),sin(a));vec3 dir=vec3(way,0.),flat_=dir-v*dot(dir,v),axis=normalize(cross(dir,v)),pn=n-axis*dot(n,axis);
      float len=max(length(pn),1e-4),g=sign(dot(flat_,pn))*acos(clamp(dot(pn,v)/len,-1.,1.));float hz[2];
      for(int s=0;s<2;s++){
        float sg=s==0?-1.:1.,h=cos(g+sg*1.5707963);
        for(int j=0;j<STEPS;j++){
          float q=(float(j)+start)/float(STEPS);vec2 w=u+way*vec2(size.y/size.x,1.)*sg*max(q*q*reach,px.y*(1.6+float(j)*1.6));
          if(w.x<0.||w.x>1.||w.y<0.||w.y>1.)break;
          vec3 e=eye(w,at(w))-c;float m=length(e);h=max(h,mix(-1.,dot(e/max(m,1e-5),v),clamp((.3-m)/.18,0.,1.)));
        }
        hz[s]=g+clamp(sg*acos(clamp(h,-1.,1.))-g,-1.5707963,1.5707963);
      }
      float sn=sin(g),cn=cos(g);sum+=len*.25*((cn+2.*hz[0]*sn-cos(2.*hz[0]-g))+(cn+2.*hz[1]*sn-cos(2.*hz[1]-g)));
    }
    float ao=clamp(sum/float(SLICES),0.,1.);
    gl_FragColor=vec4(pow(ao,1.2),z,0.,1.);
  }`;
/* the pattern repeats every four points, so the mean of four by four takes it away; only of points on the same surface */
const CALM = `varying vec2 vUv;uniform sampler2D shade;void main(){ivec2 p=ivec2(gl_FragCoord.xy),top=textureSize(shade,0)-1;float z=texelFetch(shade,p,0).y,s=0.,w=0.;
  for(int x=-2;x<2;x++)for(int y=-2;y<2;y++){vec2 q=texelFetch(shade,clamp(p+ivec2(x,y),ivec2(0),top),0).xy;float k=max(1e-4,1.-abs(q.y-z)/(.012*z));s+=q.x*k;w+=k;}gl_FragColor=vec4(s/w,z,0.,1.);}`;
const SHADED = `uniform sampler2D shade;uniform vec2 small;
  float dim(vec2 u,float z){vec2 g=u*small-.5,f=fract(g);ivec2 p=ivec2(floor(g)),top=ivec2(small)-1;float s=0.,w=0.;
    for(int i=0;i<4;i++){ivec2 o=ivec2(i&1,i>>1);vec2 q=texelFetch(shade,clamp(p+o,ivec2(0),top),0).xy;float k=(o.x==1?f.x:1.-f.x)*(o.y==1?f.y:1.-f.y)*max(.002,1.-abs(q.y-z)/(.02*z))+1e-5;s+=q.x*k;w+=k;}return mix(1.,s/w,.85);}`;
/* half size, colour with its distance */
const HALF = `${DEEP}${SHADED}uniform sampler2D sharp;void main(){ivec2 p=ivec2(gl_FragCoord.xy)*2,top=ivec2(size)-1;vec4 c=vec4(0.);float z=99.,w=0.;
  for(int i=0;i<4;i++){ivec2 q=min(p+ivec2(i&1,i>>1),top);vec4 s=texelFetch(sharp,q,0);float d=away(texelFetch(depth,q,0).x);vec3 k=min(s.rgb*mix(1.,dim((vec2(q)+.5)/size,d),s.a),vec3(9.));
    float t=1./(1.+.25*max(k.r,max(k.g,k.b)));c.rgb+=k*t;w+=t;z=min(z,d);}gl_FragColor=vec4(c.rgb/w,z);}`;
/* the discs of what is out of focus; the last number says how much of something nearer lies over this point */
const DISC = `${DEEP}uniform sampler2D half_;
  void main(){vec4 me=textureLod(half_,vUv,0.);float own=coc(me.a),most=.021*size.y,over=0.;vec3 sum=me.rgb;float w=1.;
    float turn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832;
    for(int i=1;i<=TAPS;i++){float r=sqrt((float(i)-.5)/float(TAPS))*most,a=float(i)*2.39996+turn;vec4 s=textureLod(half_,vUv+vec2(cos(a),sin(a))*r/size,0.);float ci=coc(s.a);
      if(s.a>me.a)ci=min(ci,own*1.6);float k=smoothstep(r-2.,r+2.,ci);if(s.a<me.a*.97)over+=k;sum+=mix(sum/w,s.rgb,k);w+=1.;}
    gl_FragColor=vec4(sum/w,over/float(TAPS));}`;
/* sharp and soft together, then what the film does to bright points and corners */
const JOIN = `${DEEP}${SHADED}uniform sampler2D sharp,disc;
  void main(){float d=textureLod(depth,vUv,0.).x,z=away(d);vec4 s=textureLod(sharp,vUv,0.);vec3 c=min(s.rgb*mix(1.,dim(vUv,z),s.a),vec3(9.));
    vec2 e=.8/small;vec4 b=.25*(textureLod(disc,vUv+vec2(e.x,e.y*.4),0.)+textureLod(disc,vUv+vec2(-e.x*.4,e.y),0.)+textureLod(disc,vUv-vec2(e.x,e.y*.4),0.)+textureLod(disc,vUv+vec2(e.x*.4,-e.y),0.));
    c=mix(c,b.rgb,max(smoothstep(.3,2.6,coc(z)),smoothstep(.03,.4,b.a)));
    float m=max(c.r,max(c.g,c.b));if(m>.8){float n=.8+.2*(1.-exp(-(m-.8)/.45));c=mix(c*n/m,vec3(n),.55*smoothstep(1.,3.2,m));}
    vec2 q=vUv-.5;c*=(1.-.62*smoothstep(.32,.95,length(q*vec2(1.05,1.))));
    c=max(c,0.);c=mix(c*12.92,1.055*pow(c,vec3(.41666))-.055,step(.0031308,c));gl_FragColor=vec4(c,dot(c,vec3(.299,.587,.114)));}`;
/* the last stairs on the edges go, the faces get a touch of crispness, and a fine grain keeps dark tones free of bands */
const LAST = `varying vec2 vUv;uniform sampler2D done;uniform vec2 size;uniform float time;
  float rnd(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  void main(){vec2 e=1./size;
    #define S(x,y) textureLod(done,vUv+vec2(x,y)*e,0.)
    vec4 m=S(0.,0.),N=S(0.,1.),O=S(0.,-1.),L=S(-1.,0.),R=S(1.,0.);vec3 c=m.rgb;float lo=min(m.a,min(min(N.a,O.a),min(L.a,R.a))),hi=max(m.a,max(max(N.a,O.a),max(L.a,R.a)));
    if(hi-lo>max(.035,hi*.1)){float a=S(-1.,1.).a,b=S(1.,1.).a,f=S(-1.,-1.).a,g=S(1.,-1.).a;vec2 w=vec2(-(a+b-f-g),(a+f-b-g));
      float k=1./(min(abs(w.x),abs(w.y))+max((a+b+f+g)*.03125,.0078125));w=clamp(w*k,-8.,8.)*e;
      vec4 A=.5*(textureLod(done,vUv+w*(1./3.-.5),0.)+textureLod(done,vUv+w*(2./3.-.5),0.)),B=A*.5+.25*(textureLod(done,vUv-w*.5,0.)+textureLod(done,vUv+w*.5,0.));
      c=B.a<min(lo,min(min(a,b),min(f,g)))||B.a>max(hi,max(max(a,b),max(f,g)))?A.rgb:B.rgb;}
    else c+=clamp(c*4.-N.rgb-O.rgb-L.rgb-R.rgb,-.06,.06)*.16;
    c+=(rnd(gl_FragCoord.xy+fract(time)*91.)-.5)*.012;gl_FragColor=vec4(c,1.);}`;

export function lens(gl: T.WebGLRenderer, scene: T.Scene, eye: T.PerspectiveCamera, few: boolean, small = false) {
  const target = (type: T.TextureDataType, filter: T.MagnificationTextureFilter, more = {}) => new T.WebGLRenderTarget(1, 1, { type, magFilter: filter, minFilter: filter, depthBuffer: false, ...more }), F = T.HalfFloatType, deep = new T.DepthTexture(1, 1, T.UnsignedIntType);
  deep.minFilter = deep.magFilter = T.NearestFilter;
  const full = target(F, T.LinearFilter, { depthBuffer: true, samples: small ? 2 : 4, depthTexture: deep }), shade = target(F, T.NearestFilter), calm = target(F, T.NearestFilter), half = target(F, T.LinearFilter), disc = target(F, T.LinearFilter), done = target(T.UnsignedByteType, T.LinearFilter), all = [full, shade, calm, half, disc, done];
  const u = { sharp: { value: full.texture }, depth: { value: deep }, shade: { value: calm.texture }, half_: { value: half.texture }, disc: { value: disc.texture }, done: { value: done.texture }, near: { value: eye.near }, far: { value: eye.far }, focus: { value: 0.6 }, wide: { value: 0.03 }, lens: { value: new T.Vector4() }, size: { value: new T.Vector2(1, 1) }, small: { value: new T.Vector2(1, 1) }, time: { value: 0 } };
  const step = (fragmentShader: string, to: T.WebGLRenderTarget | null, defines = {}, own = {}) => ({ m: new T.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms: { ...u, ...own }, defines, depthTest: false, depthWrite: false, blending: T.NoBlending, toneMapped: false }), to });
  const steps = [step(SHADE, shade, { SLICES: few ? 1 : 2, STEPS: few ? 4 : 5 }), step(CALM, calm, {}, { shade: { value: shade.texture } }), step(HALF, half), step(DISC, disc, { TAPS: small ? 20 : few ? 32 : 44 }), step(JOIN, done), step(LAST, null)], quad = new FullScreenQuad();
  return {
    u,
    size(w: number, h: number) { w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h)); const a = Math.ceil(w / 2), b = Math.ceil(h / 2); all.forEach((t) => (t === full || t === done ? t.setSize(w, h) : t.setSize(a, b))); u.size.value.set(w, h); u.small.value.set(a, b); },
    render() {
      const q = eye.projectionMatrix.elements;
      gl.setRenderTarget(full); gl.render(scene, eye); u.lens.value.set(1 / q[0], 1 / q[5], q[8], q[9]);
      const clear = gl.autoClear; gl.autoClear = false; steps.forEach(({ m, to }) => { gl.setRenderTarget(to); quad.material = m; quad.render(gl); }); gl.autoClear = clear;
    },
    dispose() { all.forEach((t) => t.dispose()); deep.dispose(); steps.forEach(({ m }) => m.dispose()); quad.dispose(); },
  };
}
