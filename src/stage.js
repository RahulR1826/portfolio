import { WebGLRenderer, WebGLRenderTarget, HalfFloatType, GLSL3, Mesh, PlaneGeometry, Camera, Scene, PerspectiveCamera, BufferGeometry, BufferAttribute, Points, ShaderMaterial, DataTexture, RGBAFormat, FloatType, NearestFilter, Matrix4, Vector2, Vector3, Vector4, Color, Euler, Quaternion } from 'three';
import * as shape from './shapes.js';
import { createGlow } from './glow.js';

export const S = { dust: 0, saathi: 1, engine: 2, india: 3, face: 4, hand: 5 };
// Where every dot belongs right now. Shared by the drawing and by the physics.
const PLACE = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D uPos, uMeta, uAnim, uLive; uniform int uRows, uA, uB; uniform float uMix, uTime, uSize, uExplode, uHeat, uScatter; uniform mat4 uMA, uMB;
uniform vec4 uFrame; uniform vec3 uPtr; uniform vec2 uGaze; uniform vec3 uLowA, uMidA, uHiA, uLowB, uMidB, uHiB, uBg;
uniform float uDim, uHands, uFed; uniform vec2 uYard;
vec3 hash3(vec3 p){ p = vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))); return -1.+2.*fract(sin(p)*43758.5453); }
vec3 flow(vec3 p){ return vec3(sin(p.y*1.7+p.z*1.1)+cos(p.z*2.3-p.x), sin(p.z*1.9+p.x*1.3)+cos(p.x*2.1-p.y), sin(p.x*1.6+p.y*1.2)+cos(p.y*2.2-p.z))*.5; }
mat4x3 part(int q, float f){ int r=int(f); vec4 a=texelFetch(uAnim,ivec2(q*3,r),0), b=texelFetch(uAnim,ivec2(q*3+1,r),0), c=texelFetch(uAnim,ivec2(q*3+2,r),0); return mat4x3(a.x,b.x,c.x,a.y,b.y,c.y,a.z,b.z,c.z,a.w,b.w,c.w); }
float off(int k){ return k==0?-1.1:k==1?-1.75:k==2?-1.05:k==3?-.35:k==4?.3:k==5?.85:k==6?1.45:0.; }
vec3 lm(float i, int row){ return texelFetch(uLive,ivec2(int(i+.5),row),0).xyz; }
vec4 form(ivec2 id, vec4 aRnd, int s, out vec3 n, out float hot){
  vec4 p=texelFetch(uPos,ivec2(id.x,id.y+s*uRows),0), m=texelFetch(uMeta,ivec2(id.x,id.y+s*uRows),0); n=m.xyz; float sh=m.w; hot=0.;
  if(s==0){ p.xyz+=flow(p.xyz*.35+uTime*.05)*.6; p.y=mod(p.y+uTime*.03*(1.+aRnd.x)+4.,8.)-4.; }
  else if(s==1){ int q=int(p.w+.5); vec3 l=p.xyz; mat4x3 M0=part(q,uFrame.x), M1=part(q,uFrame.y); vec3 a=mix(M0*vec4(l,1.),M1*vec4(l,1.),uFrame.z); mat3 m=mat3(M0), k=mat3(cross(m[1],m[2]),cross(m[2],m[0]),cross(m[0],m[1])); n=normalize(k*n)*sign(dot(k[0],m[0])); p.xyz=a; }
  else if(s==2){ int k=int(p.w+.5); float sp=k==1?1.1:k==2?1.5:k==3?2.2:k==5?2.2:k==6?1.5:0.; float a=uTime*sp*.55, c=cos(a), d=sin(a); p.yz=mat2(c,d,-d,c)*p.yz; n.yz=mat2(c,d,-d,c)*n.yz;
    p.x+=off(k)*uExplode; if(k==0) p.y+=uExplode*.9; hot=(k==4?1.:k==5?.8:k==3?.3*smoothstep(0.,1.,p.x):k==6?.35:0.)*uHeat; if(k==4){ sh*=.75+.25*sin(uTime*7.+aRnd.x*30.); p.yz*=1.+.02*sin(uTime*9.+aRnd.y*20.); }
    // Federated learning: four small engines keep their dots; amber pulses run to a shared middle and back.
    if(uFed>.001){ mat3 M=mat3(uMB); float ss=dot(M[0],M[0]), j=floor(aRnd.z*3.999), t=smoothstep(aRnd.x*.35,aRnd.x*.35+.65,uFed); vec3 home=transpose(M)*vec3((mod(j,2.)*2.-1.)*uYard.x,(step(1.5,j)*2.-1.)*uYard.y,0.)/ss, e=p.xyz*.36+home, r=normalize(fract(aRnd.xyz*vec3(57.,91.,73.))-.5);
      if(aRnd.w>.94){ e=r*(.2+.02*sin(uTime*2.4))*uYard.x/sqrt(ss); n=mix(n,r,t); hot=mix(hot,1.,t); sh=mix(sh,.35+.5*max(0.,r.y),t); }
      else if(aRnd.w>.9){ float h=fract(uTime*.3+floor(aRnd.x*2.)*.5+j*.17), k=fract(aRnd.y*7.)<.5?h:1.-h; e=home*mix(.72,.2,k)+r*.035*uYard.x/sqrt(ss); hot=mix(hot,1.,t); sh=mix(sh,1.,t)*mix(1.,smoothstep(0.,.12,h)*smoothstep(1.,.88,h),t); }
      p.xyz=mix(p.xyz,e,t); } }
  else if(s==3){ if(p.w>=0.){ float k=floor(p.w), t=fract(p.w), h=fract(uTime*(.16+.05*fract(k*.37))+k*.381)*1.5, d=h-t; float g=d>0.?exp(-d*7.):0.; hot=1.; sh=.1+g; p.xy+=(aRnd.xy-.5)*.012*(1.-g*.6); }
    else if(p.w<-1.9){ float c=(-p.w-2.)*20., a=p.z, r=fract(uTime*.35+c*.29+floor(aRnd.x*2.)*.5); p.xy+=vec2(cos(a),sin(a))*r*.13; p.z=.01; sh=(1.-r); hot=1.; }
    else { p.z+=sin(p.x*7.+uTime*.8)*cos(p.y*6.+uTime*.6)*.012; } }
  else if(s==4){ vec4 q=p; vec3 a=lm(q.x,0), b=lm(q.y,0); n=vec3(0.,0.,1.);
    if(q.w<.5){ vec3 c=lm(q.z,0); p.xyz=a+(b-a)*m.x+(c-a)*m.y; n=normalize(cross(b-a,c-a)+1e-6); n*=n.z<0.?-1.:1.; }
    else if(q.w<1.5){ p.xyz=a+vec3(cos(m.x),sin(m.x),0.)*max(.02,length(b.xy-a.xy))*m.y; p.xy+=uGaze*vec2(.055,.022); hot=1.; }
    else if(q.w<2.5){ p.xyz=a+vec3(cos(m.x),sin(m.x),0.)*m.y; }
    else { p.xyz=mix(a,b,m.x); p.xy+=(aRnd.xy-.5)*.012; }
    if(q.w>.5) p.z+=m.z; }
  else { vec4 q=p; float two=q.x>20.5&&uHands<1.5?21.:0., base=(q.x>20.5&&two<1.)?21.:0.; vec3 a=lm(q.x-two,1), b=lm(q.y-two,1); float z=length(lm(9.+base,1)-lm(base,1));
    if(q.w<4.5){ vec3 d=normalize(b-a+1e-5), u=normalize(cross(d,vec3(.13,.2,1.))), v=cross(d,u); n=u*cos(m.x)+v*sin(m.x); float R=m.y*z*.5, e=max(0.,abs(q.z-.5)-.5)/.15; p.xyz=mix(a,b,clamp(q.z,0.,1.))+n*R*sqrt(max(0.,1.-e*e))+d*R*e*sign(q.z-.5); n=normalize(n*(1.-e)+d*e*sign(q.z-.5)); }
    else { vec3 c=lm(q.z-two,1); n=normalize(cross(b-a,c-a)+1e-6)*m.z; p.xyz=a+(b-a)*m.x+(c-a)*m.y+n*z*.13; } }
  return vec4(p.xyz,sh);
}
vec3 base(ivec2 id, vec4 aRnd, out vec4 a, out vec4 b, out vec3 na, out vec3 nb, out float ha, out float hb, out float t, out float w){
  a=form(id,aRnd,uA,na,ha); b=form(id,aRnd,uB,nb,hb); vec3 pa=(uMA*vec4(a.xyz,1.)).xyz, pb=(uMB*vec4(b.xyz,1.)).xyz; na=normalize(mat3(uMA)*na); nb=normalize(mat3(uMB)*nb);
  float d=aRnd.w*.38; t=smoothstep(d,d+.62,uMix); w=sin(t*3.14159265); vec3 p=mix(pa,pb,t); p+=flow(p*.8+aRnd.xyz*1.5+uTime*.15)*w*uScatter; float sw=w*.55*(aRnd.x-.3); p.xz=mat2(cos(sw),-sin(sw),sin(sw),cos(sw))*p.xz; return p; }`;
const VERT = PLACE + /* glsl */`
uniform sampler2D uOff, uVel; uniform float uSim; attribute vec2 aId; attribute vec4 aRnd; varying vec3 vCol;
vec3 ramp(float s, vec3 a, vec3 b, vec3 c){ return s<.5?mix(a,b,s*2.):mix(b,c,s*2.-1.); }
vec3 lit(int s, float sh, vec3 n, float hot, vec3 lo, vec3 mi, vec3 hi, out float vis){
  vis=1.; float key=max(0.,dot(n,normalize(vec3(.65,.45,.7)))), rim=max(0.,dot(n,normalize(vec3(-.9,.1,.25))));
  if(s==1||s==5){ vis=smoothstep(-.05,.3,n.z); sh=sh*(.38+.75*key)+rim*.24; }
  else if(s==2){ sh*=.5+.6*abs(dot(n,normalize(vec3(.4,.6,.7)))); }
  else if(s==4){ vis=smoothstep(-.1,.35,n.z); sh*=.45+.65*key+.3*rim; }
  vec3 c=ramp(clamp(sh,0.,1.),lo,mi,hi); return mix(c,ramp(clamp(sh*.9+.08,0.,1.),lo*.5,vec3(1.,.66,.16),vec3(1.,.88,.62)),min(hot,1.));
}
void main(){
  vec3 na,nb; float ha,hb,va,vb,t,w,f; vec4 a,b; ivec2 id=ivec2(aId+.5); vec3 p=base(id,aRnd,a,b,na,nb,ha,hb,t,w);
  if(uSim>.5){ p+=texelFetch(uOff,id,0).xyz; f=min(1.,length(texelFetch(uVel,id,0).xyz)*.16); }
  else { vec2 q=p.xy-uPtr.xy; f=uPtr.z*exp(-dot(q,q)*3.4)*(.35+aRnd.y); p.xy+=(normalize(q+1e-4)*.62+vec2(-q.y,q.x)*.9)*f; p.z+=f*(aRnd.z-.25)*1.8; }
  vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
  vec3 ca=lit(uA,a.w,na,ha,uLowA,uMidA,uHiA,va), cb=lit(uB,b.w,nb,hb,uLowB,uMidB,uHiB,vb);
  float vis=mix(va,vb,t)*uDim, sh=mix(a.w,b.w,t); vCol=mix(uBg,mix(ca,cb,t)+f*.12,clamp(vis,0.,1.));
  gl_PointSize=uSize*(.62+sh*.55+f*.5)*(.75+aRnd.x*.5)*step(.22,vis)/-mv.z;
}`;
// Physics: every dot is a small weight on a spring. The cursor drags it, scrolling blows on it, and it swings back.
const SIM = PLACE + /* glsl */`
layout(location=0) out vec4 oOff; layout(location=1) out vec4 oVel; uniform sampler2D uOff, uVel, uRnd; uniform float uDt, uWind; uniform vec2 uPV;
void main(){ ivec2 id=ivec2(gl_FragCoord.xy); vec4 r=texelFetch(uRnd,id,0), a, b; vec3 na,nb; float ha,hb,t,w; vec3 o=texelFetch(uOff,id,0).xyz, v=texelFetch(uVel,id,0).xyz, p=base(id,r,a,b,na,nb,ha,hb,t,w)+o;
  vec2 q=p.xy-uPtr.xy; float g=exp(-dot(q,q)*3.6)*uPtr.z; vec3 F=-o*mix(13.,30.,r.x)-v*mix(2.4,5.,r.y);
  F.xy+=uPV*g*(3.+9.*r.z)+normalize(q+1e-4)*g*(5.+12.*r.w); F.z+=g*(r.z-.3)*24.; F+=flow(p*1.7+uTime*.5)*g*7.; F.y+=uWind*(.15+r.w*r.w)*(1.+w*2.); F.x+=uWind*(r.z-.5)*.35;
  v+=F*uDt; v*=min(1.,9./max(.001,length(v))); o+=v*uDt; o*=min(1.,2.6/max(.001,length(o))); oOff=vec4(o,1.); oVel=vec4(v,1.); }`;
const FRAG = /* glsl */`precision mediump float; varying vec3 vCol; void main(){ vec2 c=gl_PointCoord-.5; if(dot(c,c)>.25) discard; gl_FragColor=vec4(vCol,1.); }`;

export async function createStage(canvas, { small, still }) {
  const renderer = new WebGLRenderer({ canvas, alpha: false, antialias: false, powerPreference: 'high-performance' });
  const W = 256, rows = small ? 128 : 384, N = W * rows, COUNT = 6;
  const pos = new Float32Array(N * COUNT * 4), meta = new Float32Array(N * COUNT * 4);
  const data = (a, w, h) => { const t = new DataTexture(a, w, h, RGBAFormat, FloatType); t.minFilter = t.magFilter = NearestFilter; t.needsUpdate = true; return t; };
  const uPos = data(pos, W, rows * COUNT), uMeta = data(meta, W, rows * COUNT), loaded = new Set();
  // Shuffled so drawing fewer points on a slow machine thins every shape evenly.
  const set = (k, o) => { for (let i = N - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; for (const a of [o.pos, o.meta]) for (let c = 0; c < 4; c++) { const t = a[i * 4 + c]; a[i * 4 + c] = a[j * 4 + c]; a[j * 4 + c] = t; } } pos.set(o.pos, k * N * 4); meta.set(o.meta, k * N * 4); uPos.needsUpdate = uMeta.needsUpdate = true; loaded.add(k); return o; };
  set(S.dust, shape.dust(N));
  const id = new Float32Array(N * 2), rnd = new Float32Array(N * 4); for (let i = 0; i < N; i++) { id[i * 2] = i % W; id[i * 2 + 1] = i / W | 0; for (let k = 0; k < 4; k++) rnd[i * 4 + k] = Math.random(); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('aId', new BufferAttribute(id, 2)); g.setAttribute('aRnd', new BufferAttribute(rnd, 4));
  const c3 = () => ({ value: new Color() });
  const live = new Float32Array(512 * 2 * 4), lights = createGlow(renderer); let glow = true; const raw = new Color().setRGB(.039, .039, .043);
  const U = { uPos: { value: uPos }, uMeta: { value: uMeta }, uLive: { value: data(live, 512, 2) }, uHands: { value: 1 }, uOff: { value: null }, uVel: { value: null }, uSim: { value: 0 }, uAnim: { value: data(new Float32Array(4), 1, 1) }, uRows: { value: rows }, uA: { value: 0 }, uB: { value: 0 }, uMix: { value: 0 }, uTime: { value: 0 }, uSize: { value: 20 }, uExplode: { value: 0 }, uHeat: { value: 0 }, uScatter: { value: still ? 0 : 1.15 }, uMA: { value: new Matrix4() }, uMB: { value: new Matrix4() }, uFrame: { value: new Vector4() }, uPtr: { value: new Vector3() }, uGaze: { value: new Vector2() }, uLowA: c3(), uMidA: c3(), uHiA: c3(), uLowB: c3(), uMidB: c3(), uHiB: c3(), uBg: c3(), uDim: { value: 1 }, uFed: { value: 0 }, uYard: { value: new Vector2(1, 1) } };
  const pts = new Points(g, new ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: U })); pts.frustumCulled = false;
  // Two pairs of small textures take turns holding each dot's push and speed.
  let sim = null; if (!still && (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'))) {
    const mk = () => new WebGLRenderTarget(W, rows, { count: 2, type: HalfFloatType, format: RGBAFormat, minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false }), SU = { ...U, uOff: { value: null }, uVel: { value: null }, uRnd: { value: data(rnd, W, rows) }, uDt: { value: 0 }, uWind: { value: 0 }, uPV: { value: new Vector2() } }, q = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ glslVersion: GLSL3, vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: SIM, uniforms: SU, depthTest: false, depthWrite: false })), sc = new Scene(), sk = new Camera(); q.frustumCulled = false; sc.add(q);
    let a = mk(), b = mk(); for (const r of [a, b]) { renderer.setRenderTarget(r); renderer.setClearColor(0, 0); renderer.clear(); } renderer.setRenderTarget(null); U.uSim.value = 1;
    sim = { warm() { renderer.setRenderTarget(b); const j = renderer.compileAsync(sc, sk); renderer.setRenderTarget(null); return j; }, step(dt, wind, px, py) { SU.uOff.value = a.textures[0]; SU.uVel.value = a.textures[1]; SU.uDt.value = Math.min(dt, .033); SU.uWind.value = wind; SU.uPV.value.set(px, py); renderer.setRenderTarget(b); renderer.render(sc, sk); renderer.setRenderTarget(null); [a, b] = [b, a]; U.uOff.value = a.textures[0]; U.uVel.value = a.textures[1]; } }; U.uOff.value = a.textures[0]; U.uVel.value = a.textures[1];
  }
  const scene = new Scene(); scene.add(pts); const cam = new PerspectiveCamera(34, 1, .1, 60); cam.position.z = 9;
  const view = { w: 1, h: 1, hw: 1, hh: 1 };
  function resize() { view.w = innerWidth; view.h = canvas.clientHeight || innerHeight; const dpr = Math.min(devicePixelRatio || 1, small ? 1.6 : 1.75); renderer.setPixelRatio(dpr); renderer.setSize(view.w, view.h, false); lights.resize(view.w * dpr | 0, view.h * dpr | 0); cam.aspect = view.w / view.h; cam.updateProjectionMatrix(); view.hh = Math.tan(17 * Math.PI / 180) * 9; view.hw = view.hh * cam.aspect; view.size = U.uSize.value = dpr * Math.min(view.h, 1000) * (small ? .034 : .0265); }
  resize();
  const mat = (m, { x = 0, y = 0, z = 0, s = 1, rx = 0, ry = 0, rz = 0 }) => m.compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(rx, ry, rz)), new Vector3(s, s, s));
  const v = new Vector3(); const project = (m, x, y, z) => { v.set(x, y, z).applyMatrix4(m).project(cam); return [(v.x * .5 + .5) * view.w, (.5 - v.y * .5) * view.h]; };
  const info = {};
  const load = { face: async () => { const o = set(S.face, await shape.face(N)); info.oval = o.oval; info.me = o.lm; land(0, o.lm); }, hand: async () => { set(S.hand, shape.hand(N)); }, saathi: async () => { const o = set(S.saathi, await shape.saathi(N)); U.uAnim.value = data(o.anim.tex, o.anim.w, o.anim.h); info.anim = o.anim; }, engine: async () => set(S.engine, shape.engine(N)), india: async () => set(S.india, shape.india(N)) };
  const land = (row, L) => { L.forEach((p, i) => { const k = (row * 512 + i) * 4; live[k] = p[0]; live[k + 1] = p[1]; live[k + 2] = p[2]; }); U.uLive.value.needsUpdate = true; };
  const col = (k, [a, b, c]) => { U['uLow' + k].value.setRGB(...a); U['uMid' + k].value.setRGB(...b); U['uHi' + k].value.setRGB(...c); };
  return { warm: () => Promise.all([sim?.warm(), lights.warm(scene, cam)]), land, step: (...a) => sim?.step(...a), dimmer: () => { const was = glow; glow = false; return was; }, thin: f => g.setDrawRange(0, N * f | 0), size: s => { U.uSize.value = view.size * s; }, U, view, resize, mat, project, load, loaded, info, col, N, render: (k = 1) => { if (glow) { renderer.setClearColor(raw, 1); lights.render(scene, cam, k); } else { renderer.setRenderTarget(null); renderer.setClearColor(0x0a0a0b, 1); renderer.render(scene, cam); } } };
}
