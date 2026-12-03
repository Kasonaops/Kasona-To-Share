import * as THREE from 'three';

// ---------------------------------------------------------------------------
// Gfx: thin layer over three.js for render targets and full-screen passes.
// Scenes may mix both freely: raymarch a background with a pass, then draw a
// three.js scene on top into the same target.
// ---------------------------------------------------------------------------

const VERT = /* glsl */ `
in vec3 position;
out vec2 vUv;
void main(){ vUv = position.xy*0.5+0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const PRELUDE = /* glsl */ `
precision highp float; precision highp int;
in vec2 vUv;
out vec4 o;
uniform vec2 uRes;
uniform float uTime;
`;

function wrapUniforms(u) {
  const out = {};
  for (const k in u) {
    const v = u[k];
    out[k] = v && typeof v === 'object' && 'value' in v ? v : { value: v };
  }
  return out;
}

export class Gfx {
  constructor(renderer) {
    this.r = renderer;
    this.W = 1; // drawing-buffer pixels
    this.H = 1;
    this.time = 0;
    this.targets = new Set();
    const g = new THREE.BufferGeometry();
    // One oversized triangle covers the screen with no diagonal seam.
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.tri = g;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.blit = this.pass(`uniform sampler2D uSrc; void main(){ o = texture(uSrc, vUv); }`, { uSrc: null });
  }

  get aspect() {
    return this.W / this.H;
  }

  setSize(W, H) {
    this.W = W;
    this.H = H;
    for (const rt of this.targets) {
      const o = rt.__opt;
      if (o.w && o.h) continue; // fixed-size targets keep their size
      rt.setSize(Math.max(1, Math.round(W * o.scale)), Math.max(1, Math.round(H * o.scale)));
    }
  }

  // Render target. scale is relative to the screen; pass w/h for a fixed size.
  target(opt = {}) {
    const o = {
      scale: 1, w: 0, h: 0, depth: false, samples: 0, mips: false,
      type: THREE.HalfFloatType, filter: THREE.LinearFilter, wrap: THREE.ClampToEdgeWrapping,
      count: 1, ...opt,
    };
    const w = o.w || Math.max(1, Math.round(this.W * o.scale));
    const h = o.h || Math.max(1, Math.round(this.H * o.scale));
    const rt = new THREE.WebGLRenderTarget(w, h, {
      type: o.type,
      minFilter: o.mips ? THREE.LinearMipmapLinearFilter : o.filter,
      magFilter: o.filter,
      wrapS: o.wrap, wrapT: o.wrap,
      depthBuffer: o.depth,
      samples: o.samples,
      generateMipmaps: o.mips,
      count: o.count,
    });
    rt.__opt = o;
    this.targets.add(rt);
    return rt;
  }

  free(rt) {
    this.targets.delete(rt);
    rt.dispose();
  }

  // Full-screen fragment pass. Your code gets vUv, uRes, uTime and must write `o`.
  // opt.blend: 'none' | 'alpha' | 'add' | 'premul'
  pass(frag, uniforms = {}, opt = {}) {
    const blend = opt.blend || 'none';
    const mat = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: VERT,
      fragmentShader: PRELUDE + (opt.defines || '') + frag,
      uniforms: wrapUniforms({ uRes: new THREE.Vector2(1, 1), uTime: 0, ...uniforms }),
      depthTest: false,
      depthWrite: false,
      transparent: blend !== 'none',
      blending:
        blend === 'add' ? THREE.AdditiveBlending :
        blend === 'alpha' ? THREE.NormalBlending :
        blend === 'premul' ? THREE.CustomBlending : THREE.NoBlending,
    });
    if (blend === 'premul') {
      mat.blendSrc = THREE.OneFactor;
      mat.blendDst = THREE.OneMinusSrcAlphaFactor;
    }
    const mesh = new THREE.Mesh(this.tri, mat);
    mesh.frustumCulled = false;
    const scene = new THREE.Scene();
    scene.add(mesh);
    const self = this;
    return {
      u: mat.uniforms,
      material: mat,
      render(rt = null, { clear = false } = {}) {
        const w = rt ? rt.width : self.W, h = rt ? rt.height : self.H;
        mat.uniforms.uRes.value.set(w, h);
        mat.uniforms.uTime.value = self.time;
        self.r.setRenderTarget(rt);
        if (clear) self.r.clear();
        self.r.render(scene, self.cam);
      },
    };
  }

  // Draw a three.js scene into a target.
  draw(scene, camera, rt, { clear = true, color = 0x000000, alpha = 1 } = {}) {
    this.r.setRenderTarget(rt);
    if (clear) {
      this.r.setClearColor(color, alpha);
      this.r.clear(true, true, true);
    }
    this.r.render(scene, camera);
  }

  clear(rt, color = 0x000000, alpha = 1) {
    this.r.setRenderTarget(rt);
    this.r.setClearColor(color, alpha);
    this.r.clear(true, true, true);
  }

  copy(src, dst) {
    this.blit.u.uSrc.value = src.texture ?? src;
    this.blit.render(dst);
  }
}

// ---------------------------------------------------------------------------
// Post: per-scene finishing. HDR in, display-referred linear out.
// bloom (dual filter) -> exposure -> tone map -> grade -> vignette/grain/CA.
// ---------------------------------------------------------------------------

export const POST_DEFAULTS = {
  exposure: 1,
  bloom: 0.0, // strength
  threshold: 1.0, // linear luminance where bloom starts
  radius: 1.0, // 0.5 tight .. 1.5 wide
  tone: 'aces', // 'aces' | 'soft' | 'none'
  contrast: 1,
  saturation: 1,
  tint: [1, 1, 1],
  lift: 0, // raise blacks (0..0.05)
  vignette: 0.25,
  grain: 0.04,
  aberration: 0, // chromatic aberration, 0..1
};

const LEVELS = 5;

export class Post {
  constructor(gfx) {
    this.g = gfx;
    this.down = [];
    this.up = [];
    for (let i = 0; i < LEVELS; i++) {
      this.down.push(gfx.target({ scale: 1 / 2 ** (i + 1) }));
      this.up.push(gfx.target({ scale: 1 / 2 ** (i + 1) }));
    }
    this.pre = gfx.pass(/* glsl */ `
      uniform sampler2D uSrc; uniform float uTh;
      void main(){
        vec2 px = 1.0/uRes;
        vec3 c = (texture(uSrc, vUv+px*vec2(-.5,-.5)).rgb + texture(uSrc, vUv+px*vec2(.5,-.5)).rgb
                + texture(uSrc, vUv+px*vec2(-.5,.5)).rgb + texture(uSrc, vUv+px*vec2(.5,.5)).rgb)*0.25;
        float l = max(c.r, max(c.g, c.b));
        float soft = clamp(l - uTh*0.6, 0.0, uTh*0.8); soft = soft*soft/(uTh*3.2+1e-4);
        float w = max(soft, l-uTh)/max(l, 1e-4);
        o = vec4(min(c*w, vec3(64.0)), 1.0);
      }`, { uSrc: null, uTh: 1 });
    this.dn = gfx.pass(/* glsl */ `
      uniform sampler2D uSrc;
      void main(){
        vec2 h = 0.5/uRes;
        vec3 s = texture(uSrc, vUv).rgb*4.0;
        s += texture(uSrc, vUv-h).rgb + texture(uSrc, vUv+h).rgb;
        s += texture(uSrc, vUv+vec2(h.x,-h.y)).rgb + texture(uSrc, vUv-vec2(h.x,-h.y)).rgb;
        o = vec4(s/8.0, 1.0);
      }`, { uSrc: null });
    this.upP = gfx.pass(/* glsl */ `
      uniform sampler2D uLow; uniform sampler2D uHigh; uniform float uRad;
      void main(){
        vec2 h = uRad/uRes;
        vec3 s = vec3(0);
        s += texture(uLow, vUv+vec2(-2.0*h.x,0)).rgb + texture(uLow, vUv+vec2(2.0*h.x,0)).rgb;
        s += texture(uLow, vUv+vec2(0,-2.0*h.y)).rgb + texture(uLow, vUv+vec2(0,2.0*h.y)).rgb;
        s += (texture(uLow, vUv+h).rgb + texture(uLow, vUv-h).rgb
            + texture(uLow, vUv+vec2(h.x,-h.y)).rgb + texture(uLow, vUv-vec2(h.x,-h.y)).rgb)*2.0;
        o = vec4(s/12.0 + texture(uHigh, vUv).rgb, 1.0);
      }`, { uLow: null, uHigh: null, uRad: 1 });
    this.comp = gfx.pass(/* glsl */ `
      uniform sampler2D uSrc; uniform sampler2D uBloom;
      uniform float uBloomK, uExp, uCon, uSat, uVig, uGrain, uCA, uLift, uTone;
      uniform vec3 uTint;
      vec3 aces(vec3 x){ // Narkowicz fit, scaled for a pleasant mid-grey
        x *= 0.6; return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0);
      }
      vec3 softTone(vec3 x){ // gentle shoulder, keeps saturation
        float l = max(x.r, max(x.g, x.b));
        return x / (1.0 + l*0.55) * 1.12;
      }
      float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*0.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
      void main(){
        vec2 d = vUv-0.5;
        vec3 c;
        if(uCA > 0.0){
          vec2 off = d*dot(d,d)*uCA*0.04;
          c = vec3(texture(uSrc, vUv-off).r, texture(uSrc, vUv).g, texture(uSrc, vUv+off).b);
        } else c = texture(uSrc, vUv).rgb;
        c += texture(uBloom, vUv).rgb*uBloomK;
        c *= uExp * uTint;
        c = uTone < 0.5 ? aces(c) : uTone < 1.5 ? softTone(c) : clamp(c, 0.0, 1.0);
        vec3 g = pow(max(c, 0.0), vec3(1.0/2.2));             // grade in perceptual space
        g = (g-0.5)*uCon + 0.5;
        g = mix(vec3(dot(g, vec3(0.2126,0.7152,0.0722))), g, uSat);
        g = g*(1.0-uLift) + uLift;
        float asp = uRes.x/uRes.y;
        float v = smoothstep(1.15, 0.25, length(d*vec2(asp/1.6, 1.0))*1.25);
        g *= mix(1.0, v, uVig);
        g += (h12(vUv*uRes + fract(uTime*7.31)*913.0) - 0.5)*uGrain;
        o = vec4(pow(clamp(g, 0.0, 1.0), vec3(2.2)), 1.0);
      }`, {
      uSrc: null, uBloom: null, uBloomK: 0, uExp: 1, uCon: 1, uSat: 1, uVig: 0, uGrain: 0,
      uCA: 0, uLift: 0, uTone: 0, uTint: new THREE.Vector3(1, 1, 1),
    });
    this.black = gfx.target({ w: 1, h: 1 });
    gfx.clear(this.black, 0x000000, 1);
  }

  run(src, dst, opt) {
    const o = { ...POST_DEFAULTS, ...opt };
    const g = this.g;
    let bloomTex = this.black.texture;
    if (o.bloom > 0) {
      this.pre.u.uSrc.value = src.texture;
      this.pre.u.uTh.value = o.threshold;
      this.pre.render(this.down[0]);
      for (let i = 1; i < LEVELS; i++) {
        this.dn.u.uSrc.value = this.down[i - 1].texture;
        this.dn.render(this.down[i]);
      }
      let low = this.down[LEVELS - 1];
      for (let i = LEVELS - 2; i >= 0; i--) {
        this.upP.u.uLow.value = low.texture;
        this.upP.u.uHigh.value = this.down[i].texture;
        this.upP.u.uRad.value = o.radius;
        this.upP.render(this.up[i]);
        low = this.up[i];
      }
      bloomTex = this.up[0].texture;
    }
    const u = this.comp.u;
    u.uSrc.value = src.texture;
    u.uBloom.value = bloomTex;
    u.uBloomK.value = o.bloom / LEVELS;
    u.uExp.value = o.exposure;
    u.uCon.value = o.contrast;
    u.uSat.value = o.saturation;
    u.uVig.value = o.vignette;
    u.uGrain.value = o.grain;
    u.uCA.value = o.aberration;
    u.uLift.value = o.lift;
    u.uTone.value = o.tone === 'aces' ? 0 : o.tone === 'soft' ? 1 : 2;
    u.uTint.value.set(...o.tint);
    this.comp.render(dst);
  }
}

// Blend two post settings (used while a transition is running).
export function mixPost(a = {}, b = {}, t) {
  const A = { ...POST_DEFAULTS, ...a }, B = { ...POST_DEFAULTS, ...b }, out = {};
  for (const k in A) {
    const x = A[k], y = B[k];
    if (typeof x === 'number') out[k] = x + (y - x) * t;
    else if (Array.isArray(x)) out[k] = x.map((v, i) => v + (y[i] - v) * t);
    else out[k] = t < 0.5 ? x : y;
  }
  return out;
}
