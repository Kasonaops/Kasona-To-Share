import { hash, noise } from './glsl.js';
import { ease } from './math.js';

// ---------------------------------------------------------------------------
// Transitions blend two finished scene images.
//   uA = outgoing scene, uB = incoming scene, uP = 0..1 (already eased),
//   uAnchor = focus point in uv (from the outgoing scene's anchor()),
//   uAsp = width/height, uDir = +1 forward / -1 backward.
// A transition is {dur, ease, sfx, frag}. Add your own in deck.config.js.
// Rule: at uP=0 the output must equal A exactly, at uP=1 exactly B.
// ---------------------------------------------------------------------------

export const TRANSITION_HEADER = /* glsl */ `
uniform sampler2D uA; uniform sampler2D uB;
uniform float uP; uniform vec2 uAnchor; uniform float uAsp; uniform float uDir;
vec4 A(vec2 uv){ return texture(uA, uv); }
vec4 B(vec2 uv){ return texture(uB, uv); }
`;

export const TRANSITIONS = {
  // Straight cross-dissolve. Use sparingly; it says "nothing changed".
  fade: {
    dur: 0.9,
    frag: `void main(){ o = mix(A(vUv), B(vUv), uP); }`,
  },

  // Expanding lens from the anchor. A refractive rim pulls the old image.
  iris: {
    dur: 1.5, ease: ease.io3, sfx: ['whoosh', { gain: 0.7 }],
    frag: /* glsl */ `
    void main(){
      vec2 d = vUv-uAnchor; d.x *= uAsp;
      float r = length(d);
      float far = length(vec2(max(uAnchor.x, 1.0-uAnchor.x)*uAsp, max(uAnchor.y, 1.0-uAnchor.y)));
      float R = pow(uP, 1.35)*far*1.04;
      vec2 n = d/max(r, 1e-4); n.x /= uAsp;
      float rim = exp(-pow((r-R)/(0.035+0.05*uP), 2.0)) * (1.0-uP) * smoothstep(0.0, 0.08, uP);
      vec4 a = A(uAnchor + (vUv-uAnchor)*(1.0-0.12*uP) - n*rim*0.03);
      vec4 b = B(uAnchor + (vUv-uAnchor)*(1.0+0.18*(1.0-uP)) + n*rim*0.02);
      float inside = smoothstep(R+0.002, R-0.002, r);
      o = mix(a, b, inside) + vec4(vec3(rim*0.18), 0.0);
    }`,
  },

  // Horizontal slats that flip like a louvre, top to bottom.
  blinds: {
    dur: 1.6, ease: ease.lin, sfx: ['paper', { gain: 0.6 }],
    frag: /* glsl */ `
    void main(){
      float n = 12.0;
      float id = floor(vUv.y*n), f = fract(vUv.y*n);
      float order = uDir > 0.0 ? (n-1.0-id)/n : id/n;
      float q = clamp((uP - order*0.45)/0.55, 0.0, 1.0);
      q = q*q*(3.0-2.0*q);
      float c = cos(q*3.14159);
      float h = max(abs(c), 1e-3);
      float y = (f-0.5)/h + 0.5;
      vec2 uv = vec2(vUv.x, (id + clamp(y, 0.0, 1.0))/n);
      vec4 col = c > 0.0 ? A(uv) : B(uv);
      float lit = c > 0.0 ? 0.55+0.45*h : 0.7+0.3*h;
      float inside = step(abs(f-0.5), h*0.5);
      vec4 gap = mix(A(vUv), B(vUv), q)*0.15;
      o = mix(gap, vec4(col.rgb*lit, 1.0), inside);
    }`,
  },

  // Noise-shaped burn with a glowing ember edge.
  burn: {
    dur: 2.0, ease: ease.io2, sfx: ['swell', { gain: 0.6 }],
    frag: hash + noise + /* glsl */ `
    void main(){
      vec2 p = (vUv-uAnchor)*vec2(uAsp,1.0);
      float n = fbm(vUv*vec2(uAsp,1.0)*2.6 + 3.1)*0.75 + length(p)*0.35;
      float th = mix(-0.3, 1.45, uP);
      float d = n - th;
      vec4 a = A(vUv), b = B(vUv);
      float char_ = smoothstep(0.18, 0.0, d);
      a.rgb *= mix(1.0, 0.25, char_);
      float ember = smoothstep(0.035, 0.0, d) * smoothstep(-0.02, 0.0, d);
      vec3 hot = mix(vec3(1.0,0.35,0.08), vec3(1.0,0.85,0.55), smoothstep(0.03,0.0,d));
      o = d < -0.02 ? b : vec4(a.rgb + hot*ember*1.6, 1.0);
      o = mix(o, b, smoothstep(-0.0, -0.02, d));
    }`,
  },

  // Directional push with motion blur and a slight depth dip.
  push: {
    dur: 1.1, ease: ease.io4, sfx: ['whoosh', { gain: 0.5, pitch: 1.2 }],
    frag: /* glsl */ `
    vec4 strip(vec2 uv){
      // A on the left page, B on the right page (in travel direction)
      vec2 c = uv-0.5;
      float s = 1.0 - 0.08*sin(3.14159*uP);
      uv = c/s + 0.5;
      float x = uv.x + uP*uDir;
      if(uDir > 0.0) return x < 1.0 ? A(vec2(x, uv.y)) : B(vec2(x-1.0, uv.y));
      return x > 0.0 ? A(vec2(x, uv.y)) : B(vec2(x+1.0, uv.y));
    }
    void main(){
      float v = sin(3.14159*uP);
      vec4 acc = vec4(0);
      for(int i=0;i<10;i++){
        float k = (float(i)/9.0-0.5)*v*0.06*uDir;
        acc += strip(vUv + vec2(k, 0.0));
      }
      o = acc/10.0;
    }`,
  },

  // Tiles flip in a diagonal wave from the anchor.
  tiles: {
    dur: 1.7, ease: ease.lin, sfx: ['shimmer', { gain: 0.5 }],
    frag: /* glsl */ `
    void main(){
      vec2 grid = vec2(16.0, 9.0);
      vec2 id = floor(vUv*grid), f = fract(vUv*grid);
      vec2 c = (id+0.5)/grid;
      float dist = length((c-uAnchor)*vec2(uAsp,1.0))/length(vec2(uAsp,1.0));
      float q = clamp((uP - dist*0.55)/0.45, 0.0, 1.0);
      q = q*q*(3.0-2.0*q);
      float s = q < 0.5 ? 1.0-q*2.0 : q*2.0-1.0;   // scale of the visible face
      vec2 lf = (f-0.5)/max(s, 1e-3) + 0.5;
      bool inside = all(greaterThan(lf, vec2(0.0))) && all(lessThan(lf, vec2(1.0)));
      vec2 uv = (id + lf)/grid;
      vec4 col = q < 0.5 ? A(uv) : B(uv);
      vec4 bg = mix(A(vUv), B(vUv), q)*0.12;
      o = inside ? vec4(col.rgb*(0.6+0.4*s), 1.0) : bg;
    }`,
  },

  // Ink flood: domain-warped growth from the anchor with a dark feathered edge.
  ink: {
    dur: 2.2, ease: ease.io3, sfx: ['swell', { gain: 0.4, pitch: 0.7 }],
    frag: hash + noise + /* glsl */ `
    void main(){
      vec2 p = (vUv-uAnchor)*vec2(uAsp,1.0);
      float far = length(vec2(uAsp,1.0));
      float w = warp(vUv*vec2(uAsp,1.0)*1.6, 2.0);
      float field = length(p)/far + (w-0.5)*0.45;
      float th = mix(-0.5, 1.5, uP);
      float d = field - th;
      float m = smoothstep(0.015, -0.015, d);
      float edge = exp(-pow(d/0.05, 2.0));
      vec4 a = A(vUv), b = B(vUv);
      o = mix(a, b, m);
      o.rgb *= 1.0 - edge*0.55;
    }`,
  },

  // Dolly through the anchor: radial zoom blur out of A into B.
  zoom: {
    dur: 1.4, ease: ease.ioExpo, sfx: ['whoosh', { gain: 0.8, pitch: 0.8 }],
    frag: /* glsl */ `
    void main(){
      float sA = 1.0 + 3.0*uP*uP;            // A rushes towards the viewer
      float sB = 1.0 + 0.6*(1.0-uP);         // B arrives from slightly too close
      float blur = sin(3.14159*uP)*0.22;
      vec4 a = vec4(0), b = vec4(0);
      for(int i=0;i<12;i++){
        float k = float(i)/11.0;
        float z = 1.0 - blur*k;
        a += A(uAnchor + (vUv-uAnchor)/(sA*(1.0+blur*k)));
        b += B(uAnchor + (vUv-uAnchor)/(sB*z));
      }
      a /= 12.0; b /= 12.0;
      float m = smoothstep(0.35, 0.65, uP);
      o = mix(a, b, m) + vec4(vec3(sin(3.14159*uP)*0.06), 0.0);
    }`,
  },

  // Hard cut with one-frame flash. For punchlines.
  cut: {
    dur: 0.25, ease: ease.lin, sfx: ['thump', { gain: 0.8 }],
    frag: `void main(){ o = uP < 0.5 ? A(vUv) : B(vUv) + vec4(vec3(0.12*(1.0-uP)*(1.0-uP)), 0.0); }`,
  },
};
