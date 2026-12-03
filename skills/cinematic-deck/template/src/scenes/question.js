// Scene 5 — the close.
// Pattern: GPU particles whose motion lives entirely in the vertex shader
// (a function of time, so it is free and seekable), one question, final hold.

const VERT = /* glsl */ `
uniform float uTime, uGather, uPx;
attribute vec3 seed;
varying float vA;
vec3 hash3(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
void main(){
  // loose cloud -> thin halo ring that frames the question
  vec3 dir = normalize(seed*2.0-1.0 + 1e-4);
  vec3 cloud = dir*(2.4 + seed.x*4.5);
  float ang = seed.y*6.28318 + uTime*(0.05 + seed.z*0.03);
  float rr = 3.35 + (seed.x-0.5)*0.22 + 0.04*sin(seed.z*50.0 + uTime*1.5);
  vec3 halo = vec3(cos(ang)*rr*1.12, sin(ang)*rr, (seed.z-0.5)*0.35);
  float a = uTime*0.05;
  cloud.xz = mat2(cos(a), -sin(a), sin(a), cos(a))*cloud.xz;
  cloud.y += sin(uTime*0.3 + seed.x*6.28)*0.15;
  float g = smoothstep(0.0, 1.0, clamp(uGather*1.4 - seed.z*0.4, 0.0, 1.0));
  vec3 p = mix(cloud, halo, g);
  vec4 mv = modelViewMatrix*vec4(p, 1.0);
  gl_Position = projectionMatrix*mv;
  gl_PointSize = uPx*(0.6 + seed.y*1.4)/(-mv.z);
  vA = 0.35 + 0.65*seed.z;
}`;
const FRAG = /* glsl */ `
uniform float uBright;
varying float vA;
void main(){
  vec2 q = gl_PointCoord-0.5;
  float d = dot(q,q);
  if(d > 0.25) discard;
  float f = exp(-d*18.0);
  gl_FragColor = vec4(vec3(1.0, 0.86, 0.68)*f*vA*uBright, 1.0);
}`;

export default {
  id: 'question',
  title: 'Close',
  enterWith: 'ink',
  ambient: { drone: 0.5, air: 0.15, pulse: 0, pitch: 0.94 },
  post: { bloom: 1.4, threshold: 0.6, exposure: 1.0, vignette: 0.5 },
  hud: { color: (s) => `rgba(255,255,255,${0.45 * (1 - s.k(2, 0, 1))})` },
  beats: [
    { note: 'Slow down. Quieter voice.' },
    { sfx: ['chime', { gain: 0.6, pitch: 0.75 }], note: 'Ask it, then wait. Don\'t answer it for them.' },
    { ambient: { drone: 0.2, air: 0.05 }, note: 'Thank the room. Leave this on screen during questions.' },
  ],

  create(i) {
    const { THREE, ease } = i;
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 100);
    const n = 24000;
    const g = new THREE.BufferGeometry();
    const seed = new Float32Array(n * 3);
    const r = i.rng(3);
    for (let k = 0; k < n * 3; k++) seed[k] = r();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('seed', new THREE.BufferAttribute(seed, 3));
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG,
      uniforms: { uTime: { value: 0 }, uGather: { value: 0 }, uPx: { value: 40 }, uBright: { value: 1 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const pts = new THREE.Points(g, mat);
    pts.frustumCulled = false;
    scene.add(pts);

    const so = i.text('So —', { x: 960, y: 470, size: 104, shadow: 30, weight: 650, align: 'center', valign: 'middle', color: '#f4f4f2' });
    const q = i.text('what will *you* build?', { x: 960, y: 600, size: 104, shadow: 30, weight: 650, align: 'center', valign: 'middle', tracking: -0.025, color: '#f4f4f2', accent: '#ffc98a' });
    const thanks = i.text('Thank you.', { x: 960, y: 860, size: 34, font: 'text', weight: 500, align: 'center', color: 'rgba(255,255,255,.8)' });
    const contact = i.text('name@example.com  ·  slides: link', { x: 960, y: 915, size: 18, font: 'mono', weight: 400, align: 'center', color: 'rgba(255,255,255,.45)', tracking: 0.06 });

    return {
      resize(v) {
        cam.aspect = v.aspect;
        cam.updateProjectionMatrix();
        mat.uniforms.uPx.value = 46 * v.H / 1080;
      },
      update(s) {
        mat.uniforms.uTime.value = s.t;
        mat.uniforms.uGather.value = s.k(1, 0, 3.0, ease.io3);
        mat.uniforms.uBright.value = 0.7 + 0.3 * s.k(1, 0, 2) - 0.45 * s.k(2, 0, 2);
        cam.position.set(i.mouse.sx * 0.8 + Math.sin(s.t * 0.1) * 0.4, -i.mouse.sy * 0.5, 10.5);
        cam.lookAt(0, 0, 0);
        so.show(s.k(0, 0.6, 1.6), { style: 'scramble' });
        q.show(s.k(1, 0.2, 1.8), { style: 'scramble' });
        thanks.show(s.k(2, 0.6, 1.6), { style: 'rise', by: 'line' });
        contact.show(s.k(2, 1.0, 2.0), { style: 'fade' });
      },
      render(rt) {
        i.gfx.draw(scene, cam, rt, { color: 0x000000 });
      },
      anchor: () => ({ x: 960, y: 540 }),
    };
  },
};
