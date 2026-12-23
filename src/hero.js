// Hero: the face is there from the first moment; the rest of the photo is built around it from its own coloured dots.
// The edges stay loose, the cursor lifts dots off the suit, and the face is never disturbed.
import { WebGLRenderer, Scene, Camera, BufferGeometry, BufferAttribute, Points, Mesh, PlaneGeometry, ShaderMaterial, TextureLoader, LinearMipmapLinearFilter, Vector2, Vector4 } from 'three';

const SHARED = /* glsl */`
precision highp float; uniform vec4 uRect; uniform vec2 uRes, uPtr, uGrid; uniform float uForm, uGo, uPow, uTime; uniform vec4 uFace; uniform sampler2D uDepth; uniform vec2 uTilt;
// The photo has a depth map, so near parts shift more than far ones when you move, and light grazes the suit.
vec2 deep(vec2 uv){ float d=texture2D(uDepth,vec2(uv.x,1.-uv.y)).r; return uv+uTilt*(d-.42)*smoothstep(0.,.12,min(uv.x,1.-uv.x)); }
float graze(vec2 uv){ vec2 e=vec2(.012,0.); float x=texture2D(uDepth,vec2(uv.x+e.x,1.-uv.y)).r-texture2D(uDepth,vec2(uv.x-e.x,1.-uv.y)).r, y=texture2D(uDepth,vec2(uv.x,1.-uv.y-e.x)).r-texture2D(uDepth,vec2(uv.x,1.-uv.y+e.x)).r; vec2 q=(uRect.xy+uv*uRect.zw-uPtr)/uRes.y; return clamp(dot(vec2(x,y)*7.,q)/(.12+dot(q,q)),-.6,1.)*exp(-dot(q,q)*3.)*uPow; }
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float faceAt(vec2 uv){ vec2 d=(uv-uFace.xy)/uFace.zw; return 1.-smoothstep(.7,1.25,length(d)); }
float fringe(vec2 uv){ return min(min(smoothstep(0.,.34,uv.x),smoothstep(0.,.2,1.-uv.x)),min(smoothstep(-.03,.05,uv.y),smoothstep(0.,.22,1.-uv.y))); }
float born(vec2 uv, float n){ float r=length((uv-uFace.xy-vec2(0.,.025))/(uFace.zw*vec2(1.05,1.15))), d=clamp((r-1.)*.18,0.,.5)+.14*n; return (1.-smoothstep(d,d+.36,uForm))*smoothstep(1.,1.3,r); }
// How loose a dot is: 0 is locked into the photo, 1 is flying.
float loose(vec2 uv){
  float n=hash(floor(uv*uGrid)), f=faceAt(uv), a=born(uv,n), d=.52*(1.-uv.y)+.3*n, g=smoothstep(d,d+.3,uGo*1.15);
  vec2 q=(uRect.xy+uv*uRect.zw-uPtr)/(uRes.y*.13); float h=uPow*exp(-dot(q,q))*smoothstep(.15,.75,n+.25)*(1.-f), e=smoothstep(.45,1.,1.-fringe(uv)+(n-.5)*.5)*.55;
  return max(max(a,g),max(h,e*(1.-f)));
}`;
const DOT_V = /* glsl */`${SHARED}
uniform sampler2D uTex; uniform float uDpr; attribute vec2 aUv; varying vec4 vCol;
vec2 flow(vec2 p){ return vec2(sin(p.y*2.1+uTime*.5)+cos(p.y*1.3-p.x*.7),sin(p.x*1.9-uTime*.4)+cos(p.x*1.1+p.y*.9))*.5; }
void main(){
  float l=loose(aUv), n=hash(aUv*917.), m=hash(aUv*331.+7.), fr=fringe(aUv); vec2 home=uRect.xy+aUv*uRect.zw, p=home/uRes.y;
  float start=born(aUv,hash(floor(aUv*uGrid))); vec2 far=(flow(p*2.+n*3.)*.5+vec2(-.35+n*.3,(m-.5)*.7))*start, go=vec2(.1+n*.35,-.16-m*.4)*uGo*l+flow(p*3.+n)*.12*uGo*l, near=(flow(p*7.+n*2.)*.035+(home-uPtr)/uRes.y*.32*uPow*exp(-dot(home-uPtr,home-uPtr)/pow(uRes.y*.13,2.)))*l;
  vec2 q=home+(far+go+near)*uRes.y; gl_Position=vec4(q.x/uRes.x*2.-1.,1.-q.y/uRes.y*2.,0.,1.);
  gl_PointSize=uRect.z/uGrid.x*uDpr*mix(1.35,.55+n*.7,smoothstep(0.,.5,l)); vec2 tv=deep(aUv); vec3 c=texture2D(uTex,vec2(tv.x,1.-tv.y)).rgb;
  vCol=vec4(c*(1.+l*.7),step(.012,l)*smoothstep(0.,.22,fr+.06)*(1.-smoothstep(.55,1.,uGo+(n-.5)*.3))*mix(1.,.2+uForm,start));
  if(start>.001){ vec2 at=((q-uRect.xy)/uRect.zw-uFace.xy-vec2(0.,.025))/(uFace.zw*vec2(1.05,1.15)); vCol.a*=smoothstep(.98,1.12,length(at)); } // nothing flies across the face
}`;
const DOT_F = /* glsl */`precision mediump float; varying vec4 vCol; void main(){ vec2 c=gl_PointCoord-.5; if(vCol.a<.01||dot(c,c)>.25) discard; gl_FragColor=vCol; }`;
const PIC_F = /* glsl */`${SHARED}
uniform sampler2D uTex; varying vec2 vUv; void main(){ float l=loose(vUv), a=(1.-smoothstep(0.,.05,l))*smoothstep(.1,.75,fringe(vUv)); if(a<.004) discard; vec2 tv=deep(vUv); vec3 c=texture2D(uTex,vec2(tv.x,1.-tv.y)).rgb; c*=1.+graze(vUv)*1.1*(1.-faceAt(vUv)*.75); gl_FragColor=vec4(c,a); }`;
const PIC_V = /* glsl */`${SHARED}
varying vec2 vUv; void main(){ vUv=vec2(uv.x,1.-uv.y); vec2 q=uRect.xy+vUv*uRect.zw; gl_Position=vec4(q.x/uRes.x*2.-1.,1.-q.y/uRes.y*2.,0.,1.); }`;

export async function createHero(canvas, img) {
  const R = new WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' }), scene = new Scene(), cam = new Camera(); R.setClearColor(0, 0);
  const tex = await new TextureLoader().loadAsync(img.currentSrc || img.src); tex.minFilter = LinearMipmapLinearFilter; tex.anisotropy = 8; const deep = await new TextureLoader().loadAsync('/media/rahul-depth.webp').catch(() => null);
  const small = innerWidth < 820, gx = small ? 170 : 270, gy = Math.round(gx * tex.image.height / tex.image.width), uv = new Float32Array(gx * gy * 2); let k = 0; for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) { uv[k++] = (i + .5) / gx; uv[k++] = (j + .5) / gy; }
  const U = { uTex: { value: tex }, uDepth: { value: deep }, uTilt: { value: new Vector2() }, uRect: { value: new Vector4() }, uRes: { value: new Vector2() }, uPtr: { value: new Vector2(-999, -999) }, uGrid: { value: new Vector2(gx, gy) }, uForm: { value: 0 }, uGo: { value: 0 }, uPow: { value: 0 }, uTime: { value: 0 }, uDpr: { value: 1 }, uFace: { value: new Vector4(.585, .2, .19, .2) } };
  const opt = { uniforms: U, transparent: true, depthTest: false, depthWrite: false }, g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(gx * gy * 3), 3)); g.setAttribute('aUv', new BufferAttribute(uv, 2));
  const pic = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ ...opt, vertexShader: PIC_V, fragmentShader: PIC_F })), dots = new Points(g, new ShaderMaterial({ ...opt, vertexShader: DOT_V, fragmentShader: DOT_F })); pic.frustumCulled = dots.frustumCulled = false; dots.renderOrder = 1; scene.add(pic, dots); let share = 1;
  return {
    resize() { const W = canvas.clientWidth || innerWidth, H = canvas.clientHeight || innerHeight, d = Math.min(devicePixelRatio || 1, 2) * share, o = canvas.getBoundingClientRect(), r = img.getBoundingClientRect(); R.setPixelRatio(d); R.setSize(W, H, false); U.uDpr.value = d; U.uRes.value.set(W, H); U.uRect.value.set(r.left - o.left, r.top - o.top, r.width, r.height); },
    lighten() { if (share > .6) { share *= .85; this.resize(); } },
    draw({ t, form, go, x, y, pow, tx = 0, ty = 0 }) { if (deep) U.uTilt.value.set(tx * .034, ty * .02); U.uTime.value = t; U.uForm.value = form; U.uGo.value = go; U.uPow.value = pow; U.uPtr.value.set(x, y); R.render(scene, cam); },
  };
}
