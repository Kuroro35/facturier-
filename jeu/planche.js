// Les créatures sont les dessins de la planche, découpés, à peine gonflés en relief et animés.
import * as T from 'three';
import {patch} from './shared.js';
import {SPECIES} from './bestiaire.js';
import {C} from './sculpt.js';

// ---------- les dessins, rangés par vingt comme sur la planche
const sheets = new Map(), wait = ms => new Promise(r => setTimeout(r, ms));
function sheet(name) {
  if (!sheets.has(name)) sheets.set(name, (async () => { for (let k = 0; ; k++) { const im = new Image(); im.crossOrigin = 'anonymous'; im.src = new URL(`./assets/planche/${name}.webp${k ? '?' + k : ''}`, import.meta.url).href; try { await im.decode(); return im; } catch (e) { if (k > 5) { sheets.delete(name); throw e; } await wait(400 * 2 ** k); } } })());
  return sheets.get(name);
}
const N = 40, WINGS = new Set([1, 14, 43, 59, 81, 92, 106, 109, 134, 140, 160, 161, 163, 165]);
async function make(id) {
  const s = SPECIES[id], i = s.no - 1, im = await sheet((s.baby ? 'p' : 'g') + (i / 20 | 0)), k = im.width / 5, sx = i % 5 * k, sy = (i % 20 / 5 | 0) * k;
  const cv = document.createElement('canvas'), Z = cv.width = cv.height = s.baby ? 256 : 320, g = cv.getContext('2d', {willReadFrequently: true}), p = Z * .02, D = Z - p * 2;
  g.drawImage(im, sx, sy, k, k, p, p, D, D);
  // un trait d'encre tout autour, teinté par la créature
  const px = g.getImageData(0, 0, Z, Z).data; let r = 0, v = 0, b = 0, n = 0; for (let q = 0; q < px.length; q += 16) if (px[q + 3] > 200) { r += px[q]; v += px[q + 1]; b += px[q + 2]; n++; } const ink = `rgb(${[r, v, b].map(c => c / (n || 1) * .2 | 0)})`;
  const o = document.createElement('canvas'); o.width = o.height = Z; const h = o.getContext('2d'); h.drawImage(cv, 0, 0); h.globalCompositeOperation = 'source-in'; h.fillStyle = ink; h.fillRect(0, 0, Z, Z); g.globalCompositeOperation = 'destination-over'; for (let a = 0; a < 12; a++) g.drawImage(o, Math.cos(a * .5236) * Z * .008, Math.sin(a * .5236) * Z * .008); g.globalCompositeOperation = 'source-over';
  // relief : distance au bord du dessin, arrondie comme un coussin
  const M = N + 1, al = g.getImageData(0, 0, Z, Z).data, A = (x, y) => al[(Math.min(Z - 1, y | 0) * Z + Math.min(Z - 1, x | 0)) * 4 + 3], d = new Float32Array(M * M); let x0 = N, x1 = 0, y0 = N, y1 = 0; for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const on = A(x / N * Z, y / N * Z) > 110; d[y * M + x] = on ? 99 : 0; if (on) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
  const at = (x, y) => x < 0 || y < 0 || x > N || y > N ? 0 : d[y * M + x]; for (const f of [1, -1]) for (let y = f > 0 ? 0 : N; y >= 0 && y <= N; y += f) for (let x = f > 0 ? 0 : N; x >= 0 && x <= N; x += f) if (at(x, y)) d[y * M + x] = Math.min(at(x, y), at(x - f, y) + 1, at(x, y - f) + 1, at(x - f, y - f) + 1.41, at(x + f, y - f) + 1.41);
  let H = d.map(q => Math.sqrt(Math.min(q, 7) / 7)); for (let t = 0; t < 2; t++) H = H.map((q, j) => { const x = j % M, y = j / M | 0, B = (a, c) => a < 0 || c < 0 || a > N || c > N ? 0 : H[c * M + a]; return !d[j] ? 0 : (q * 2 + B(x - 1, y) + B(x + 1, y) + B(x, y - 1) + B(x, y + 1)) / 6; });
  const L = s.size * (s.baby ? 1.45 : 1.48), foot = 1 - y1 / N, cx = (x0 + x1) / 2 / N, pos = [], nor = [], uv = [], hh = [], ix = [], P = L * .085;
  for (const f of [1, -1]) for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const e = H[y * M + x], gx = (H[y * M + Math.min(N, x + 1)] - H[y * M + Math.max(0, x - 1)]) * .9, gy = (H[Math.min(N, y + 1) * M + x] - H[Math.max(0, y - 1) * M + x]) * .9, l = Math.hypot(gx, gy, 1); pos.push((x / N - cx) * L, (1 - y / N - foot) * L, e * P * f); nor.push(-gx / l, gy / l, f / l); uv.push(x / N, 1 - y / N); hh.push(e); }
  for (let f = 0; f < 2; f++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let on = 0; for (let t = 0; t < 16 && !on; t++) on = A((x + (t % 4 + .5) / 4) / N * Z, (y + (t / 4 | 0) / 4 + .125) / N * Z) > 90; if (!on) continue; const a = f * M * M + y * M + x, b = a + 1, c = a + M, e = c + 1; f ? ix.push(a, b, c, b, e, c) : ix.push(a, c, b, b, c, e); }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); G.setAttribute('aH', new T.Float32BufferAttribute(hh, 1)); G.setIndex(ix); G.computeBoundingBox();
  const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; const tall = (y1 - y0) / N * L, wide = (x1 - x0) / N * L;
  return {id, cv, tex, g: G, L, scale: s.size, h: tall, w: wide, r: Math.min(1.3, Math.max(.3, wide * .36)), cy: tall * .5, wings: +WINGS.has(s.no), info: {float: s.types.includes('spectre') || s.no === 14}};
}

// ---------- mémoire : on garde les dessins utilisés, et les derniers vus
const cache = new Map(), busy = new Map();
export async function beastSoon(id) {
  let m = cache.get(id); if (!m) { if (!busy.has(id)) busy.set(id, make(id).finally(() => busy.delete(id))); m = await busy.get(id); }
  cache.delete(id); cache.set(id, m); if (cache.size > 36) for (const [k, o] of cache) if (!o.used && o !== m) { cache.delete(k); o.g.dispose(); o.tex.dispose(); break; } return m;
}
const faces = new Map();
export function portrait(id, size = 160) { if (faces.has(id)) return faces.get(id); const m = cache.get(id); if (!m) return ''; const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(m.cv, 0, 0, size, size); const u = c.toDataURL('image/webp', .9); faces.set(id, u); return u; }

// ---------- un dessin vivant
export const view = {cam: null};
export class Cut {
  constructor(m, scene) {
    this.m = m; m.used = (m.used || 0) + 1; this.u = {uFade: {value: 0}, uFlash: {value: new T.Vector3()}, uMove: {value: new T.Vector4()}, uDim: {value: new T.Vector3(m.w, m.h, m.L)}, uWing: {value: 0}};
    const mat = new T.MeshStandardMaterial({map: m.tex, alphaTest: .45, side: T.DoubleSide, roughness: 1, metalness: 0});
    patch(mat, {key: 'planche', u: this.u, vh: 'attribute float aH; uniform vec4 uMove; uniform vec3 uDim; uniform float uWing;', v: `{ float y=clamp(position.y/uDim.y,0.,1.),x=position.x/uDim.x*2.,t=uMove.x,L=uDim.z,thin=1.-aH;
        transformed.y*=1.+.016*sin(t*1.9); transformed.x*=1.-.010*sin(t*1.9);
        transformed.x+=L*(.016*sin(t*1.25+y*1.8)*y+.010*sin(t*2.3+position.y/L*9.+position.x/L*5.)*thin*y);
        transformed.y+=L*.008*sin(t*2.1+position.x/L*10.)*thin*y;
        float leg=pow(1.-smoothstep(0.,.42,y),1.4),side=x>.0?1.:-1.; transformed.x+=L*.075*uMove.z*leg*sin(uMove.y+side*1.5708); transformed.y+=L*.05*uMove.z*leg*max(0.,cos(uMove.y+side*1.5708));
        float w=max(0.,abs(x)-.28); transformed.y+=L*uWing*w*w*sin(uMove.w-abs(x)*.9); transformed.x-=L*uWing*.35*sign(x)*w*w*(1.-sin(uMove.w)); }`,
      fh: 'uniform float uFade; uniform vec3 uFlash;', n: 'diffuseColor.rgb=pow(diffuseColor.rgb,vec3(1.12)); diffuseColor.rgb=max(mix(vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),diffuseColor.rgb,1.05),0.); if(uFade>0.&&dith(gl_FragCoord.xy)<uFade)discard; totalEmissiveRadiance+=uFlash*(.35+diffuseColor.rgb)+diffuseColor.rgb*.05;',
      // l'encre porte déjà ses ombres : la lumière du monde ne fait que la teinter
      l: `{ vec3 S=normalize((viewMatrix*vec4(uLightDir,0.)).xyz); float nl=dot(normal,S); reflectedLight.directDiffuse=uSunCol*sh_*diffuseColor.rgb*.318*(.40+.26*smoothstep(-.35,.7,nl)); reflectedLight.directSpecular*=0.; reflectedLight.indirectSpecular*=0.; reflectedLight.indirectDiffuse*=1.1; }`});
    this.mesh = new T.Mesh(m.g, mat); this.mesh.castShadow = true; this.mesh.receiveShadow = false; this.mesh.frustumCulled = false; this.o = new T.Group(); this.o.add(this.mesh); scene?.add(this.o); this.t = Math.random() * 20; this.walk = 0; this.wing = 0; this.act = null; this.yaw = 0; this.side = this.f = 1;
  }
  // yaw : 0 regarde vers -Z, comme le joueur
  set(x, y, z, yaw) { this.o.position.set(x, y, z); this.yaw = yaw; }
  play(n, d = .7) { this.act = {n, t: 0, d}; }
  animate(dt, sp) {
    const m = this.m, L = m.L, S = Math.sin, t = this.t += dt, u = this.u, A = this.act, g = Math.min(1, sp / .8), c = view.cam?.position, q = this.o.position; this.walk += dt * Math.min(11, 2.5 + sp / L * 3.2) * (g > .05 ? 1 : 0); if (A) { A.t += dt / A.d; if (A.t >= 1) this.act = null; }
    // toujours presque de face, tourné du côté où va la bête ; le demi-tour se fait comme une page
    const a = c ? Math.atan2(c.x - q.x, c.z - q.z) : 0, hx = -S(this.yaw), hz = -Math.cos(this.yaw), right = hx * Math.cos(a) - hz * S(a), front = hx * S(a) + hz * Math.cos(a); if (right > .16) this.side = 1; else if (right < -.16) this.side = -1; this.f += (this.side - this.f) * Math.min(1, dt * 11); const f = Math.abs(this.f) < .12 ? .12 * this.side : this.f; this.o.rotation.y = a - Math.asin(Math.max(-1, Math.min(1, front * .42))) * this.side;
    const p = A ? A.t : 0, bell = S(p * Math.PI), n = A?.n, w = this.walk; let by = Math.abs(S(w)) * L * .05 * g, fwd = 0, rz = S(w) * .05 * g, sx = 1, sy = 1, dx = 0; const fly = this.air || m.info.float; if (fly) by += L * (.1 + S(t * 1.8) * .05);
    if (n === 'hit') { dx = S(p * 34) * .1 * (1 - p) * L; rz += .24 * bell; sx = 1 + .12 * bell; sy = 1 - .12 * bell; } if (n === 'jump') { by += bell * .45 * L; sy = 1 + .1 * S(p * 6.28); sx = 2 - sy; } if (n === 'cast') { sy = 1 + .13 * bell; sx = 1 - .07 * bell; by += bell * .1; rz += .1 * bell; } if (n === 'lunge') { fwd = p < .35 ? -p / .35 * .22 : p < .55 ? -.22 + (p - .35) / .2 * 1.5 : 1.28 * (1 - (p - .55) / .45); rz -= fwd * .2; sx = 1 + .1 * Math.max(0, fwd); }
    if (this.ko) { this.kt = Math.min(1, (this.kt || 0) + dt * 1.6); u.uFade.value = Math.max(0, this.kt - .45) * 1.9; rz = 1.35 * this.kt; by = 0; }
    const M = this.mesh, r = this.o.rotation.y; M.scale.set(f * sx, sy, 1); M.rotation.z = rz * this.side; M.position.set(dx + (hx * Math.cos(r) - hz * S(r)) * fwd, by, (hx * S(r) + hz * Math.cos(r)) * fwd);
    this.wing += dt * (this.air ? 11 : fly ? 6.5 : 2.2); u.uWing.value = m.wings * (this.air ? .5 : fly ? .3 : .1); u.uMove.value.set(t, w, g * (fly ? .3 : 1), this.wing); u.uFlash.value.multiplyScalar(Math.exp(-dt * 7));
  }
  flash(c, k = 1.2) { this.u.uFlash.value.set(...C(c)).multiplyScalar(k); }
  dispose() { this.m.used--; this.o.removeFromParent(); this.mesh.material.dispose(); }
}
