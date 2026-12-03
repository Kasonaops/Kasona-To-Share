// Scene 1 — a raymarched object as the opening image.
// Pattern: full-screen SDF pass at reduced resolution, text on top,
// beats drive uniforms through s.k(), mouse adds parallax.

const FRAG = /* glsl */ `
uniform float uReveal, uMerge, uTime2;
uniform vec2 uMouse;

float map(vec3 p){
  float d = 1e9;
  float spread = mix(1.0, 0.12, uMerge);
  for(int i=0;i<7;i++){
    float fi = float(i);
    vec3 h = hash33(vec3(fi, 3.0, 1.0));
    vec3 c = vec3(sin(uTime2*(0.31+h.x*0.3) + fi*1.7),
                  cos(uTime2*(0.23+h.y*0.25) + fi*2.3)*0.7,
                  sin(uTime2*(0.27+h.z*0.2) + fi*0.9)) * (1.25 + h.x*0.6) * spread;
    float r = (0.26 + h.y*0.14) * mix(1.0, 1.18, uMerge);
    d = smin(d, sdSphere(p - c, r), mix(0.28, 0.6, uMerge));
  }
  return d;
}
` ;

const MAIN = /* glsl */ `
void main(){
  vec2 uv = (vUv-0.5)*vec2(uRes.x/uRes.y, 1.0);
  float a = 0.35 + uMouse.x*0.25 + uTime2*0.03;
  float dist = mix(7.5, 5.2, uReveal);
  vec3 ro = vec3(sin(a)*dist, 0.35 - uMouse.y*0.35, cos(a)*dist);
  vec3 rd = camRay(uv, ro, vec3(-1.25, 0.15, 0.0), 0.0, 1.9);

  // background: deep falloff + faint drifting haze
  float haze = fbm(uv*2.2 + vec2(uTime2*0.02, 0.0));
  vec3 bg = mix(vec3(0.004,0.005,0.008), vec3(0.03,0.035,0.045), smoothstep(1.1, 0.0, length(uv)));
  bg += haze*0.012;
  vec3 col = bg;

  int steps;
  float t = raymarch(ro, rd, 14.0, steps);
  if(t < 14.0){
    vec3 p = ro + rd*t;
    vec3 n = calcNormal(p);
    vec3 v = -rd;
    vec3 key = vec3(1.0, 0.96, 0.9), fill = vec3(0.65, 0.8, 1.0);
    vec3 L = normalize(vec3(-0.6, 0.7, 0.4));
    float dif = max(dot(n, L), 0.0);
    float occ = ambientOcc(p, n);
    // thickness-based inner glow: thin regions transmit light
    float thick = clamp(map(p - n*0.35)/-0.35, 0.0, 1.0);
    vec3 sss = vec3(0.5, 0.72, 1.0) * pow(1.0-thick, 2.0) * 0.6;
    vec3 base = vec3(0.025);
    vec3 env = studioEnv(reflect(rd, n), key, fill);
    float F = fresnel(n, v, 0.04);
    col = base*(0.15 + dif*key*1.2)*occ + env*F*occ + sss*occ;
    col += fill*pow(1.0-max(dot(n,v),0.0), 3.0)*0.08;
    // fade with depth into the background
    col = mix(col, bg, smoothstep(6.0, 13.0, t));
  }
  col = mix(bg, col, uReveal);
  o = vec4(col, 1.0);
}`;

export default {
  id: 'opening',
  title: 'Opening',
  enterWith: 'fade',
  ambient: { drone: 0.45, air: 0.12, pulse: 0 },
  post: { bloom: 1.1, threshold: 0.7, exposure: 1.15, vignette: 0.5, tone: 'aces' },
  hud: { color: 'rgba(255,255,255,.45)' },
  beats: [
    { note: 'Open on the object alone. Let it move for three or four seconds before you speak. Silence makes the room look up.' },
    { sfx: ['chime', { gain: 0.5 }], note: 'Say the headline once, slowly. Don\'t read it; the room already has.' },
    { sfx: ['shimmer', { gain: 0.4 }], ambient: { drone: 0.6 }, note: 'Watch the pieces merge. "Today is about what happens when you stop counting pieces and start counting time."' },
  ],

  create(i) {
    const { glsl, THREE, ease } = i;
    // Raymarching is expensive: render at 60% and let the copy upscale.
    const low = i.gfx.target({ scale: i.headless ? 0.75 : 0.6 });
    const fx = i.gfx.pass(glsl.hash + glsl.noise + glsl.sdf + glsl.color + glsl.light + FRAG + glsl.march + MAIN, {
      uReveal: 0, uMerge: 0, uTime2: 0, uMouse: new THREE.Vector2(),
    });

    const kicker = i.text('01 — Opening', { x: 160, y: 150, size: 20, font: 'mono', weight: 500, color: 'rgba(255,255,255,.55)', tracking: 0.12, upper: true });
    const head = i.text('Every big change starts as *one small thing.*', {
      x: 160, y: 690, size: 104, weight: 650, width: 1250, leading: 1.02, tracking: -0.025,
      color: '#f4f4f2', accent: '#9cc2ff',
    });
    const sub = i.text('An example deck. Replace every word with your own story.', {
      x: 164, y: 935, size: 26, font: 'text', weight: 400, color: 'rgba(255,255,255,.6)',
    });

    return {
      update(s) {
        fx.u.uTime2.value = s.t;
        fx.u.uReveal.value = s.k(0, 0.2, 3.2, ease.out3);
        fx.u.uMerge.value = s.k(2, 0.0, 3.5, ease.io3);
        fx.u.uMouse.value.set(i.mouse.sx, i.mouse.sy);
        kicker.show(s.k(0, 1.2, 2.2), { style: 'fade' });
        head.show(s.k(1, 0, 1.6), { style: 'rise', by: 'word', stagger: 0.1, ease: ease.out4 });
        sub.show(s.k(2, 0.6, 1.8), { style: 'blur', by: 'line' });
      },
      render(rt) {
        fx.render(low);
        i.gfx.copy(low, rt);
      },
      // Where the next transition should originate (virtual px).
      anchor: () => ({ x: 1300, y: 520 }),
    };
  },
};
