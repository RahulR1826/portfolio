// Light: bright dots spill a soft glow. The scene is drawn once, its bright parts are blurred small, then added back.
import { WebGLRenderTarget, Scene, Camera, Mesh, PlaneGeometry, ShaderMaterial, Vector2, LinearFilter } from 'three';
const V = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
export function createGlow(R) {
  const rt = depth => new WebGLRenderTarget(4, 4, { minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: depth }), full = rt(true), a = rt(false), b = rt(false), c = rt(false), d = rt(false), scene = new Scene(), cam = new Camera(), quad = new Mesh(new PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const m = (fragmentShader, uniforms) => new ShaderMaterial({ vertexShader: V, fragmentShader: 'precision highp float; varying vec2 vUv; ' + fragmentShader, uniforms, depthTest: false, depthWrite: false });
  const pick = m('uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++) for(int j=0;j<4;j++) c+=texture2D(t,vUv+(vec2(float(i),float(j))-1.5)*px).rgb; c/=16.; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.16,.7,l)*(.25+1.5*max(0.,c.r-c.b)),1.); }', { t: { value: null }, px: { value: new Vector2() } });
  const blur = m('uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=texture2D(t,vUv).rgb*.196; c+=(texture2D(t,vUv+px*1.41).rgb+texture2D(t,vUv-px*1.41).rgb)*.297; c+=(texture2D(t,vUv+px*3.29).rgb+texture2D(t,vUv-px*3.29).rgb)*.094; c+=(texture2D(t,vUv+px*5.2).rgb+texture2D(t,vUv-px*5.2).rgb)*.011; gl_FragColor=vec4(c,1.); }', { t: { value: null }, px: { value: new Vector2() } });
  const mix = m('uniform sampler2D t,n,w; uniform float k; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } void main(){ vec3 c=texture2D(t,vUv).rgb; c+=(texture2D(n,vUv).rgb*.22+texture2D(w,vUv).rgb*.5)*k*(1.-clamp(c,0.,1.)); gl_FragColor=vec4(c+(h(gl_FragCoord.xy)-.5)/255.,1.); }', { t: { value: full.texture }, n: { value: a.texture }, w: { value: c.texture }, k: { value: 1 } });
  const pass = (mat, to) => { quad.material = mat; R.setRenderTarget(to); R.render(scene, cam); };
  const soft = (from, x, y) => { blur.uniforms.t.value = from; blur.uniforms.px.value.set(x, y); };
  return {
    // Ask the graphics driver to prepare every program without making the page wait.
    async warm(s, camera) { R.setRenderTarget(full); const jobs = [R.compileAsync(s, camera)]; for (const x of [pick, blur]) { quad.material = x; R.setRenderTarget(a); jobs.push(R.compileAsync(scene, cam)); } quad.material = mix; R.setRenderTarget(null); jobs.push(R.compileAsync(scene, cam)); await Promise.all(jobs); },
    resize(w, h) { full.setSize(w, h); const q = f => [Math.max(2, w / f | 0), Math.max(2, h / f | 0)]; a.setSize(...q(4)); b.setSize(...q(4)); c.setSize(...q(12)); d.setSize(...q(12)); },
    render(s, camera, k) {
      R.setRenderTarget(full); R.render(s, camera); pick.uniforms.t.value = full.texture; pick.uniforms.px.value.set(1 / full.width, 1 / full.height); pass(pick, a);
      soft(a.texture, 1 / a.width, 0); pass(blur, b); soft(b.texture, 0, 1 / a.height); pass(blur, a); soft(a.texture, 1 / c.width, 0); pass(blur, d); soft(d.texture, 0, 1 / c.height); pass(blur, c); mix.uniforms.k.value = k; pass(mix, null);
    },
  };
}
