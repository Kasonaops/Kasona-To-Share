// Reusable GLSL (ES 3.0) chunks. Concatenate what a shader needs:
//   i.gfx.pass(glsl.hash + glsl.noise + myFrag, {...})
// All chunks are self-contained apart from noted dependencies.

export const hash = /* glsl */ `
// Integer hashes (PCG-style). Stable across GPUs, no sin() precision issues.
uvec3 _pcg3(uvec3 v){
  v = v*1664525u + 1013904223u;
  v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y;
  v ^= v >> 16u;
  v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y;
  return v;
}
vec3 hash33(vec3 p){ return vec3(_pcg3(uvec3(ivec3(floor(p)) + 32768))) / float(0xffffffffu); }
vec2 hash22(vec2 p){ return hash33(vec3(p, 17.0)).xy; }
float hash12(vec2 p){ return hash33(vec3(p, 91.0)).x; }
float hash11(float p){ return hash33(vec3(p, 3.0, 7.0)).x; }
`;

export const noise = /* glsl */ `
// needs: hash
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f*f*f*(f*(f*6.0-15.0)+10.0);
  float a = hash12(i), b = hash12(i+vec2(1,0)), c = hash12(i+vec2(0,1)), d = hash12(i+vec2(1,1));
  return mix(mix(a,b,u.x), mix(c,d,u.x), u.y);
}
float vnoise3(vec3 p){
  vec3 i = floor(p), f = fract(p);
  vec3 u = f*f*(3.0-2.0*f);
  float n000 = hash33(i).x, n100 = hash33(i+vec3(1,0,0)).x;
  float n010 = hash33(i+vec3(0,1,0)).x, n110 = hash33(i+vec3(1,1,0)).x;
  float n001 = hash33(i+vec3(0,0,1)).x, n101 = hash33(i+vec3(1,0,1)).x;
  float n011 = hash33(i+vec3(0,1,1)).x, n111 = hash33(i+vec3(1,1,1)).x;
  return mix(mix(mix(n000,n100,u.x), mix(n010,n110,u.x), u.y),
             mix(mix(n001,n101,u.x), mix(n011,n111,u.x), u.y), u.z);
}
// Fractal sum, rotated per octave to hide grid alignment.
float fbm(vec2 p){
  float s = 0.0, a = 0.5;
  mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
  for(int i=0;i<5;i++){ s += a*vnoise(p); p = r*p*2.03 + 11.7; a *= 0.5; }
  return s;
}
float fbm3(vec3 p){
  float s = 0.0, a = 0.5;
  for(int i=0;i<4;i++){ s += a*vnoise3(p); p = p*2.02 + vec3(5.1,1.3,7.7); a *= 0.5; }
  return s;
}
// Domain warp: organic, ink- and smoke-like fields.
float warp(vec2 p, float t){
  vec2 q = vec2(fbm(p + vec2(0.0, t*0.11)), fbm(p + vec2(5.2, 1.3) - t*0.07));
  return fbm(p + 1.8*q);
}
`;

export const sdf = /* glsl */ `
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
float sdSphere(vec3 p, float r){ return length(p)-r; }
float sdBox(vec3 p, vec3 b){ vec3 q=abs(p)-b; return length(max(q,0.0))+min(max(q.x,max(q.y,q.z)),0.0); }
float sdRoundBox(vec3 p, vec3 b, float r){ return sdBox(p, b-r) - r; }
float sdTorus(vec3 p, vec2 t){ vec2 q=vec2(length(p.xz)-t.x,p.y); return length(q)-t.y; }
float sdCapsule(vec3 p, vec3 a, vec3 b, float r){ vec3 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h)-r; }
float sdPlane(vec3 p, vec3 n, float h){ return dot(p,n)+h; }
// Polynomial smooth min; k = blend radius.
float smin(float a, float b, float k){ float h=max(k-abs(a-b),0.0)/k; return min(a,b)-h*h*k*0.25; }
float smax(float a, float b, float k){ return -smin(-a,-b,k); }
// 2D
float sd2Circle(vec2 p, float r){ return length(p)-r; }
float sd2Box(vec2 p, vec2 b){ vec2 d=abs(p)-b; return length(max(d,0.0))+min(max(d.x,d.y),0.0); }
float sd2Segment(vec2 p, vec2 a, vec2 b){ vec2 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h); }
`;

export const march = /* glsl */ `
// Generic raymarch helpers. Define  float map(vec3 p)  before including.
vec3 calcNormal(vec3 p){
  const vec2 k = vec2(1,-1)*0.0007;
  return normalize(k.xyy*map(p+k.xyy) + k.yyx*map(p+k.yyx) + k.yxy*map(p+k.yxy) + k.xxx*map(p+k.xxx));
}
float raymarch(vec3 ro, vec3 rd, float tmax, out int steps){
  float t = 0.0; steps = 0;
  for(int i=0;i<128;i++){
    steps = i;
    float d = map(ro+rd*t);
    if(d < 0.0004*t || t > tmax) break;
    t += d*0.9;
  }
  return t;
}
float softShadow(vec3 ro, vec3 rd, float k){
  float res = 1.0, t = 0.02;
  for(int i=0;i<40;i++){
    float h = map(ro+rd*t);
    res = min(res, k*h/t);
    t += clamp(h, 0.02, 0.25);
    if(res < 0.002 || t > 8.0) break;
  }
  return clamp(res, 0.0, 1.0);
}
float ambientOcc(vec3 p, vec3 n){
  float o = 0.0, w = 1.0;
  for(int i=1;i<=5;i++){ float h = 0.03*float(i*i); o += w*(h-map(p+n*h)); w *= 0.6; }
  return clamp(1.0-2.2*o, 0.0, 1.0);
}
// Camera basis: ro = eye, ta = target, roll = radians, fl = focal length.
vec3 camRay(vec2 uv, vec3 ro, vec3 ta, float roll, float fl){
  vec3 f = normalize(ta-ro);
  vec3 r = normalize(cross(f, vec3(sin(roll), cos(roll), 0.0)));
  vec3 u = cross(r, f);
  return normalize(uv.x*r + uv.y*u + fl*f);
}
`;

export const color = /* glsl */ `
float luma(vec3 c){ return dot(c, vec3(0.2126,0.7152,0.0722)); }
// Cosine palette: a + b*cos(2pi(c*t+d))
vec3 cospal(float t, vec3 a, vec3 b, vec3 c, vec3 d){ return a + b*cos(6.28318*(c*t+d)); }
vec3 toLinear(vec3 c){ return mix(c/12.92, pow((c+0.055)/1.055, vec3(2.4)), step(0.04045, c)); }
vec3 toSrgb(vec3 c){ c=max(c,0.0); return mix(c*12.92, 1.055*pow(c, vec3(1.0/2.4))-0.055, step(0.0031308, c)); }
// Hex-ish helper: rgb in 0..255 sRGB -> linear
vec3 rgb(float r, float g, float b){ return toLinear(vec3(r,g,b)/255.0); }
`;

export const light = /* glsl */ `
// needs: color
float fresnel(vec3 n, vec3 v, float f0){ return f0 + (1.0-f0)*pow(1.0-max(dot(n,v),0.0), 5.0); }
// Studio environment: dark room with two soft-box strips and a floor bounce.
// Use for reflections on glossy SDF objects when you have no HDRI.
vec3 studioEnv(vec3 d, vec3 key, vec3 fill){
  float strip1 = smoothstep(0.82, 0.98, dot(d, normalize(vec3(-0.6, 0.7, 0.4))));
  float strip2 = smoothstep(0.90, 0.99, dot(d, normalize(vec3(0.8, 0.3, -0.5))));
  float floorB = smoothstep(0.0, -0.6, d.y) * 0.04;
  float sky = smoothstep(-0.1, 1.0, d.y) * 0.03;
  return key*strip1*3.0 + fill*strip2*1.6 + vec3(floorB + sky);
}
`;

// Everything except `march` (which needs your map() declared first).
export const base = hash + noise + sdf + color + light;
