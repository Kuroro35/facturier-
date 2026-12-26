// Données du terrain et morceaux de shaders communs à tout le paysage.
import * as T from 'three';
export const SIZE = 4096, N = 2048, LAKE = {x: -330, z: 230, y: 40.27, r: 260};
// Les quatre villages : le terrain y est aplani et la place centrale est en terre battue
export const VILLAGES = [{id: 'port', name: 'Port-Braise', x: 66, z: 936}, {id: 'clairval', name: 'Clairval', x: 6, z: 532}, {id: 'aubelle', name: 'Aubelle', x: 1612, z: 200}, {id: 'rochebrune', name: 'Rochebrune', x: -1530, z: 372}];
export const H = new Float32Array(N * N), NORM = new Uint8Array(N * N * 4);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const hash = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export const vnoise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };

// Hauteur du sol (m) sous un point, exactement comme le GPU la calcule
export function hAt(x, z) {
  const qx = clamp((x / SIZE + .5) * N, 0, N - 1.01), qz = clamp((z / SIZE + .5) * N, 0, N - 1.01), i = qx | 0, j = qz | 0, u = qx - i, v = qz - j, k = j * N + i;
  return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + N] * (1 - u) + H[k + N + 1] * u) * v;
}
export function nAt(x, z) { const e = 2, a = hAt(x + e, z) - hAt(x - e, z), b = hAt(x, z + e) - hAt(x, z - e), l = Math.hypot(a, 2 * e, b); return [-a / l, 2 * e / l, -b / l]; }
export const forestAt = (x, z) => NORM[((clamp((z / SIZE + .5) * N, 0, N - 1) | 0) * N + (clamp((x / SIZE + .5) * N, 0, N - 1) | 0)) * 4 + 2] / 127.5 - 1;

export function buildTerrain(img) {
  const M = 1024, c = document.createElement('canvas'); c.width = c.height = M;
  const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(img, 0, 0);
  const px = g.getImageData(0, 0, M, M).data, h = new Float32Array(M * M);
  for (let i = 0; i < M * M; i++) h[i] = (px[i * 4] * 256 + px[i * 4 + 1]) / 65535 * 1000 - 80;
  const at = i => i < 0 ? 0 : i > M - 1 ? M - 1 : i;
  // sur-échantillonnage x2 (Catmull-Rom)
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const r = j * M; H[j * 2 * N + i * 2] = h[r + i]; H[j * 2 * N + i * 2 + 1] = (9 * (h[r + i] + h[r + at(i + 1)]) - h[r + at(i - 1)] - h[r + at(i + 2)]) / 16; }
  for (let j = 0; j < M; j++) { const a = at(j - 1) * 2 * N, b = j * 2 * N, d = at(j + 1) * 2 * N, e = at(j + 2) * 2 * N, o = b + N; for (let i = 0; i < N; i++) H[o + i] = (9 * (H[b + i] + H[d + i]) - H[a + i] - H[e + i]) / 16; }
  const dirt = new Uint8Array(M * M); for (const v of VILLAGES) { const h0 = v.y = H[Math.round((v.z / SIZE + .5) * N) * N + Math.round((v.x / SIZE + .5) * N)], ci = (v.x / SIZE + .5) * N, cj = (v.z / SIZE + .5) * N; for (let j = -36; j <= 36; j++) for (let i = -36; i <= 36; i++) { const a = Math.round(ci) + i, b = Math.round(cj) + j, d = Math.hypot(a - ci, b - cj) * 2, w = ss(66, 34, d), k = b * N + a; H[k] += (h0 - H[k]) * w; const m = (b >> 1) * M + (a >> 1), r = d + (vnoise(a * .21, b * .21) - .5) * 9; h[m] += (h0 - h[m]) * w * .5; dirt[m] = Math.max(dirt[m], 255 * ss(17, 10, r)); if (d < 40) dirt[m] = Math.max(dirt[m], 1); } }
  for (let i = 0; i < M * M; i++) if (dirt[i]) px[i * 4 + 2] = Math.min(px[i * 4 + 2], 128 - dirt[i] * .42);
  // occlusion large : on compare chaque point à la moyenne de ses alentours
  const bl = Float32Array.from(h), t = new Float32Array(M * M), R = 7;
  for (const [s, o] of [[1, M], [M, 1]]) { t.set(bl); for (let l = 0; l < M; l++) { let sum = 0; for (let i = -R; i <= R; i++) sum += t[l * o + at(i) * s]; for (let i = 0; i < M; i++) { bl[l * o + i * s] = sum / (2 * R + 1); sum += t[l * o + at(i + R + 1) * s] - t[l * o + at(i - R) * s]; } } }
  // petit relief, plus marqué sur les pentes
  for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const k = j * N + i; if (H[k] < .5) continue;
    const s = Math.min(1, (Math.abs(H[k + 1] - H[k - 1]) + Math.abs(H[k + N] - H[k - N])) * .25) * (px[((j >> 1) * M + (i >> 1)) * 4 + 2] < 124 ? .12 : 1); if (s < .08) continue;
    H[k] += (vnoise(i * .31, j * .31) - .5) * 2.6 * s + (.5 - Math.abs(vnoise(i * .085 + 7, j * .085) - .5) * 2) * 6.5 * s * s + (hash(i, j) - .5) * .5 * s; }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i, x0 = i ? k - 1 : k, x1 = i < N - 1 ? k + 1 : k, y0 = j ? k - N : k, y1 = j < N - 1 ? k + N : k;
    const a = H[x0] - H[x1], b = H[y0] - H[y1], l = 1 / Math.hypot(a, 4, b), m = (j >> 1) * M + (i >> 1);
    NORM[k * 4] = (a * l * .5 + .5) * 255; NORM[k * 4 + 1] = (b * l * .5 + .5) * 255; NORM[k * 4 + 2] = px[m * 4 + 2]; NORM[k * 4 + 3] = 255 * clamp(1 - (bl[m] - h[m]) * .035, .35, 1);
  }
  const ht = new T.DataTexture(H, N, N, T.RedFormat, T.FloatType); ht.needsUpdate = true;
  const nt = new T.DataTexture(NORM, N, N, T.RGBAFormat); nt.magFilter = T.LinearFilter; nt.minFilter = T.LinearMipmapLinearFilter; nt.generateMipmaps = true; nt.anisotropy = 4; nt.needsUpdate = true;
  U.uHeight.value = ht; U.uNorm.value = nt;
}

// Uniformes partagés par tous les matériaux
export const U = {
  uHeight: {value: null}, uNorm: {value: null}, uShade: {value: null}, uSky: {value: null}, uEnv: {value: null}, uNoise: {value: null}, uWaves: {value: null},
  uTime: {value: 0}, uCam: {value: new T.Vector3()}, uSunDir: {value: new T.Vector3(0, 1, 0)}, uLightDir: {value: new T.Vector3(0, 1, 0)}, uSunCol: {value: new T.Color()}, uAmb: {value: new T.Color()},
  uFog: {value: new T.Vector2(.0002, .00008)}, uCloud: {value: .45}, uWind: {value: new T.Vector2()}, uNight: {value: 0}, uAurora: {value: 0}, uNear: {value: 90}, uClear: {value: new T.Vector3(0, 0, 0)}
};
export const COMMON = /* glsl */`
uniform highp sampler2D uHeight; uniform sampler2D uNorm, uShade, uSky, uEnv, uNoise;
uniform float uTime, uCloud, uNight, uNear; uniform vec3 uCam, uSunDir, uLightDir, uSunCol, uAmb; uniform vec2 uFog, uWind; uniform vec3 uClear;
float clr(vec2 p){ return uClear.z<.1?1.:smoothstep(uClear.z*.72,uClear.z,length(p-uClear.xy)+textureLod(uNoise,p/9.,0.).g*1.5); }
float hAt(vec2 p){ vec2 q=clamp((p/4096.+.5)*2048.,0.,2046.99); ivec2 i=ivec2(q); vec2 f=q-vec2(i);
  return mix(mix(texelFetch(uHeight,i,0).r,texelFetch(uHeight,i+ivec2(1,0),0).r,f.x),mix(texelFetch(uHeight,i+ivec2(0,1),0).r,texelFetch(uHeight,i+ivec2(1,1),0).r,f.x),f.y); }
vec4 land(vec2 p){ vec4 t=texture(uNorm,p/4096.+.5+.5/2048.); t.z=max(0.,t.z*2.-1.); return t; }
float trail(vec2 p){ return max(0.,1.-2.*texture(uNorm,p/4096.+.5+.5/2048.).z); }
vec3 landN(vec4 t){ vec2 a=t.xy*2.-1.; return vec3(a.x,sqrt(max(.02,1.-dot(a,a))),a.y); }
vec2 skyUV(vec3 d){ return vec2(atan(d.z,d.x)*.15915494+.5,.5+.5*sign(d.y)*sqrt(abs(d.y))); }
vec3 skyAt(vec3 d){ return textureLod(uSky,skyUV(d),0.).rgb; }
float cloudShade(vec3 p){ vec2 q=p.xz+uLightDir.xz/max(uLightDir.y,.15)*(1300.-p.y); return 1.-.75*smoothstep(1.02-uCloud,1.3-uCloud,textureLod(uNoise,(q+uWind)/15000.,0.).r); }
float shadeAt(vec3 p){ return texture(uShade,p.xz/4096.+.5).r*cloudShade(p); }
vec3 fogit(vec3 c, vec3 w){ vec3 v=w-uCam; float d=length(v); v/=d; float k=.009*v.y*d;
  float f=uFog.x*exp(-.009*max(uCam.y,0.))*(abs(k)<1e-3?1.:(1.-exp(-k))/k)*d+uFog.y*d; vec3 s=skyAt(normalize(vec3(v.x,max(v.y,0.)+.04,v.z)));
  return mix(s,c,exp(-min(f,12.))); }
float grassW(vec3 n,float h,float forest,vec2 p){ float r=textureLod(uNoise,p/190.,0.).g; return smoothstep(.76,.88,n.y+(r-.5)*.12)*smoothstep(3.2,5.5,h+(r-.5)*3.)*(1.-smoothstep(300.,400.,h+r*80.)); }
vec3 grassTint(vec2 p){ float a=textureLod(uNoise,p/620.,0.).r,b=textureLod(uNoise,p/140.,0.).g; return mix(vec3(.80,.98,.60),vec3(1.30,1.12,.66),smoothstep(.35,.7,a*.65+b*.35)); }
float dith(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
`;
let pid = 0;
// Ajoute à un matériau standard : ombres lointaines, nuages, brume atmosphérique, et au besoin du code propre
export function patch(m, o = {}) {
  const key = o.key || 'p' + pid++; m.customProgramCacheKey = () => key;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, o.u || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;\n' + COMMON + (o.vh || ''))
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + (o.vn || ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.v || ''))
      .replace('#include <project_vertex>', `#include <project_vertex>\n vec4 w4_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n w4_=instanceMatrix*w4_;\n#endif\n vW=(modelMatrix*w4_).xyz;`);
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;\n' + COMMON + (o.fh || ''))
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + (o.f || ''))
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n float sh_=shadeAt(vW);reflectedLight.directDiffuse*=sh_;reflectedLight.directSpecular*=sh_;\n` + (o.l || ''))
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.rgb=fogit(gl_FragColor.rgb,vW);');
    if (o.n) f = f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + o.n);
    s.fragmentShader = f;
  };
  return m;
}
const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), qs = new T.Scene(), qc = new T.Camera(); quad.frustumCulled = false; qs.add(quad);
export const FSV = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
export const fsm = (frag, uniforms) => new T.ShaderMaterial({vertexShader: FSV, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false});
export function pass(r, m, target) { quad.material = m; r.setRenderTarget(target); r.render(qs, qc); r.setRenderTarget(null); }
