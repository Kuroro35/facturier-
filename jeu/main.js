import * as T from 'three';
import {GLTFLoader} from './lib/GLTFLoader.js';
import {U, buildTerrain, hAt, nAt, forestAt, NORM, H, LAKE, fsm, pass, COMMON, ss, patch} from './shared.js';
import {makeSky} from './sky.js';
import {makeTerrain, makeWater} from './terrain.js';
import {makePlants} from './plants.js';
import {makePlaces, SITES} from './places.js';
import {Audio} from './audio.js';

const $ = id => document.getElementById(id), KEY = 'sept-feux-1', clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const store = {get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} }};
const coarse = matchMedia('(pointer:coarse)').matches, saved = {...store.get(), ...(window.claude?.hot?.data?.save || {})};
// Réglages : légers / beaux / superbes
const Q = [
  {dpr: 1, msaa: 0, tex: 512, grid: 64, shadow: 1024, sbox: 55, grass: [14000, 16000, 0], flowers: 1200, near: 42, trees: 110, rocks: 110, clouds: 0, march: 0, rays: 0},
  {dpr: 1.25, msaa: 2, tex: 1024, grid: 96, shadow: 2048, sbox: 75, grass: [26000, 32000, 11000], flowers: 3000, near: 58, trees: 200, rocks: 200, clouds: 14, march: 9, rays: 1},
  {dpr: 1.75, msaa: 4, tex: 1024, grid: 128, shadow: 4096, sbox: 105, grass: [80000, 95000, 38000], flowers: 6000, near: 95, trees: 420, rocks: 330, clouds: 26, march: 16, rays: 1}];
const qi = saved.q ?? (coarse ? 1 : 2), q = Q[qi];

let renderer; try { renderer = new T.WebGLRenderer({canvas: $('view'), antialias: false, powerPreference: 'high-performance'}); } catch (e) { $('lmsg').textContent = 'Ton navigateur ne peut pas afficher la 3D (WebGL 2). Essaie avec un autre navigateur ou un autre appareil.'; $('load').hidden = true; throw e; }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.toneMapping = T.NoToneMapping; renderer.setClearColor(0, 1); renderer.info.autoReset = true;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(68, 1, .12, 13000); cam.rotation.order = 'YXZ'; scene.add(cam);

// ---------- post-traitement
const rt = (w, h, s = 0, d = false) => new T.WebGLRenderTarget(w, h, {type: T.HalfFloatType, samples: s, depthBuffer: d});
let main, b1, b2, b3, b4, scale = 1; const P = {uT: {value: null}, uB: {value: null}, uC: {value: null}, uR: {value: null}, uPx: {value: new T.Vector2()}, uS: {value: new T.Vector3()}, uE: {value: 1}, uK: {value: 0}, uTime: U.uTime, uUnder: {value: 0}, uTintN: U.uNight};
const mBright = fsm('varying vec2 vUv;uniform sampler2D uT;uniform vec2 uPx;uniform float uE;void main(){vec3 c=vec3(0);for(int i=0;i<4;i++){vec2 o=vec2(float(i%2)-.5,float(i/2)-.5)*2.;c+=min(texture(uT,vUv+o*uPx).rgb*uE,vec3(14.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.85,2.6,l),1.);}', P);
const mBlur = fsm('varying vec2 vUv;uniform sampler2D uT;uniform vec2 uPx;void main(){vec3 c=texture(uT,vUv).rgb*.227;c+=(texture(uT,vUv+uPx*1.385).rgb+texture(uT,vUv-uPx*1.385).rgb)*.316;c+=(texture(uT,vUv+uPx*3.23).rgb+texture(uT,vUv-uPx*3.23).rgb)*.0703;gl_FragColor=vec4(c,1.);}', P);
const mRays = fsm('varying vec2 vUv;uniform sampler2D uT;uniform vec3 uS;void main(){vec3 c=vec3(0);vec2 d=(uS.xy-vUv)/30.;float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));for(int i=0;i<28;i++){vec2 p=vUv+d*(float(i)+j);c+=min(texture(uT,p).rgb,vec3(3.))*(1.-float(i)/28.);}gl_FragColor=vec4(c/28.*uS.z,1.);}', P);
const mFinal = fsm(`varying vec2 vUv;uniform sampler2D uT,uB,uC,uR;uniform float uE,uK,uTime,uUnder,uTintN;
  vec3 agx(vec3 c){ const mat3 a=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104); c=a*c; c=clamp(log2(max(c,1e-10)),-12.47393,4.026069); c=(c+12.47393)/16.5; vec3 x2=c*c,x4=x2*x2; c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232;
    float l=dot(c,vec3(.2126,.7152,.0722)); c=pow(max(c,0.),vec3(1.3)); l=dot(c,vec3(.2126,.7152,.0722)); c=l+1.22*(c-l); const mat3 b=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116); return clamp(b*c,0.,1.); }
  void main(){ vec2 u=vUv; if(uUnder>0.)u+=vec2(sin(u.y*20.+uTime*2.),cos(u.x*18.+uTime*1.7))*.004*uUnder; vec3 c=texture(uT,u).rgb*uE; c+=texture(uB,u).rgb*.05+texture(uC,u).rgb*.07+texture(uR,u).rgb*uK; c=mix(c,c*vec3(.72,.92,1.35),uTintN*.55);
    if(uUnder>0.)c=mix(c,vec3(.02,.16,.18)*uE+c*vec3(.25,.75,.75),uUnder*.8); c=agx(c*1.18); vec2 v=vUv-.5; c*=1.-dot(v,v)*.42; c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+uTime)*43758.5)-.5)*.014; gl_FragColor=vec4(c,1.); }`, P);
function resize() {
  const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, q.dpr) * scale); renderer.setSize(w, h, false); const s = renderer.getDrawingBufferSize(new T.Vector2());
  for (const x of [main, b1, b2, b3, b4]) x?.dispose(); main = rt(s.x, s.y, q.msaa, true); const a = s.x >> 2 || 1, b = s.y >> 2 || 1; b1 = rt(a, b); b2 = rt(a, b); b3 = rt(a >> 2 || 1, b >> 2 || 1); b4 = rt(a >> 2 || 1, b >> 2 || 1);
  cam.aspect = w / h; cam.updateProjectionMatrix();
}
const vS = new T.Vector3();
function render() {
  renderer.setRenderTarget(main); renderer.render(scene, cam); renderer.setRenderTarget(null);
  P.uE.value = sky.exposure; const go = (m, src, x, y, dst) => { P.uT.value = src.texture; P.uPx.value.set(x / src.width, y / src.height); pass(renderer, m, dst); };
  go(mBright, main, 1, 1, b1); go(mBlur, b1, 1, 0, b2); go(mBlur, b2, 0, 1, b1); go(mBlur, b1, 1.5, 0, b3); go(mBlur, b3, 0, 1, b4); go(mBlur, b4, 1.6, 0, b3); go(mBlur, b3, 0, 1.6, b4);
  P.uK.value = 0; if (q.rays) { cam.getWorldDirection(vS); const f = vS.dot(U.uSunDir.value); if (f > .1 && sky.sunY > -.04) { vS.copy(U.uSunDir.value).multiplyScalar(1000).add(cam.position).project(cam); P.uS.value.set(vS.x * .5 + .5, vS.y * .5 + .5, 1); go(mRays, b1, 1, 1, b2); P.uK.value = .34 * ss(.1, .75, f) * ss(-.04, .02, sky.sunY); } }
  P.uT.value = main.texture; P.uB.value = b1.texture; P.uC.value = b4.texture; P.uR.value = b2.texture; pass(renderer, mFinal, null);
}

// ---------- chargement
let sky, plants, places, sun; const tex = {};
const LOADS = ['terrain.png', 'noise.png', 'waves.webp', ...['grass', 'forest', 'rock', 'sand', 'snow'].map(n => `t_${n}.webp`), ...['forest', 'rock', 'sand', 'snow'].map(n => `n_${n}.webp`), 'planks.webp', 'planks_n.webp', ...['oak', 'pine', 'birch'].flatMap(b => [`bark_${b}.webp`, `bark_${b}_n.webp`]), ...['oak', 'ash', 'aspen', 'pine'].map(l => `leaf_${l}.webp`), 'imp_c.webp', 'imp_n.webp', 'fleurs.webp', 'rock_c.webp', 'rock_n.webp'];
const wait = () => new Promise(r => setTimeout(r, 30));
async function load() {
  let done = 0; const tot = LOADS.length + 1 + 5, bump = m => { done++; $('load').firstElementChild.style.width = done / tot * 100 + '%'; if (m) $('lmsg').textContent = m; }, img = {};
  const geoP = import('./assets/props.js').then(m => new GLTFLoader().parseAsync(Uint8Array.from(atob(m.default), c => c.charCodeAt(0)).buffer, '')).then(g => { bump(); const o = {}; g.scene.traverse(m => { if (m.isMesh) o[m.name] = m.geometry; }); return o; });
  await Promise.all(LOADS.map(f => new Promise((ok, no) => { const i = new Image(); i.onload = () => { img[f.split('.')[0]] = i; bump(); ok(); }; i.onerror = () => no(new Error('Fichier introuvable : ' + f)); i.src = 'assets/' + f; })));
  const geo = await geoP; const mk = (n, srgb, rep = true) => { const t = new T.Texture(img[n]); t.wrapS = t.wrapT = rep ? T.RepeatWrapping : T.ClampToEdgeWrapping; if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t; };
  for (const n of ['planks', 'bark_oak', 'bark_pine', 'bark_birch', 'leaf_oak', 'leaf_ash', 'leaf_aspen', 'leaf_pine', 'rock_c']) tex[n] = mk(n, true); for (const n of ['planks_n', 'bark_oak_n', 'bark_pine_n', 'bark_birch_n', 'rock_n']) tex[n] = mk(n);
  tex.imp_c = mk('imp_c', true, false); tex.imp_n = mk('imp_n', false, false); tex.fleurs = mk('fleurs', true, false); tex.rock_c.flipY = tex.rock_n.flipY = false; tex.wall = mk('t_rock', true); tex.wall_n = mk('n_rock');
  U.uNoise.value = mk('noise'); U.uWaves.value = mk('waves'); U.uNear.value = q.near;
  bump('Érosion des montagnes…'); await wait(); buildTerrain(img.terrain);
  bump('Lever du soleil…'); await wait(); sky = makeSky(renderer, scene); sky.dome.material.uniforms.uSteps.value = q.clouds; sun = sky.sun; sun.shadow.mapSize.set(q.shadow, q.shadow); const sc = sun.shadow.camera; sc.left = sc.bottom = -q.sbox; sc.right = sc.top = q.sbox; sc.near = 1; sc.far = 700; sun.shadow.bias = -.0004; sun.shadow.normalBias = .06; sun.shadow.radius = 2;
  makeTerrain(scene, img, q); makeWater(scene, q); bump('Construction des lieux…'); await wait(); places = makePlaces(scene, geo, tex); bump('Plantation des forêts…'); await wait(); plants = makePlants(scene, geo, tex, q, SITES); for (const s of places.solids) { const k = plants.key(s.x, s.z); (plants.cells.get(k) || plants.cells.set(k, []).get(k)).push({...s, ty: 9}); } makeWing();
  bump('Première lumière…'); await wait(); resize(); addEventListener('resize', resize);
}

// ---------- état du jeu
const G = {mode: 'title', hour: saved.hour ?? 7.1, lit: new Set(saved.lit || []), found: new Set(saved.found || []), dist: saved.dist || 0, play: saved.play || 0, done: !!saved.done, photo: false};
const pl = {x: saved.x ?? 40.3, z: saved.z ?? 1128, y: 0, vx: 0, vy: 0, vz: 0, yaw: saved.yaw ?? .3, pitch: 0, ground: true, glide: false, swim: false, bob: 0, air: 0, sp: 0, open: 0, roll: 0}; let sens = saved.sens ?? 1, canvasWing;
const snap = () => ({q: saved.q, sens, hour: G.hour, lit: [...G.lit], found: [...G.found], dist: Math.round(G.dist), play: Math.round(G.play), done: G.done, x: pl.x, z: pl.z, yaw: pl.yaw, mute: !Audio.on}), save = () => { if (G.mode !== 'title') store.set(snap()); };
window.claude?.hot?.snapshot?.(() => ({save: G.mode === 'title' ? saved : snap()})); addEventListener('pagehide', save); setInterval(save, 5000);
let tt, tp; const toast = (m, ms = 3500) => { $('toast').textContent = m; $('toast').style.opacity = 1; clearTimeout(tt); tt = setTimeout(() => $('toast').style.opacity = 0, ms); }, tip = (m, ms = 6500) => { $('tips').textContent = m; $('tips').style.opacity = 1; clearTimeout(tp); tp = setTimeout(() => $('tips').style.opacity = 0, ms); };
const count = () => $('count').innerHTML = places.fires.map((_, i) => `<i class="${i < G.lit.size ? 'on' : ''}"></i>`).join('');

// ---------- voile de parapente
let wing; function makeWing() {
  wing = new T.Group(); const nx = 26, ny = 6, p = [], uv = [], ix = [], W = 4.6; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const a = (i / nx - .5) * 2, c = 1.5 * Math.sqrt(1 - a * a * .82), t = j / ny; p.push(a * W * .92, 3.7 - a * a * 1.7 + Math.sin(t * Math.PI) * .16 + Math.abs(Math.sin(i * Math.PI / 2)) * .05, -.95 + (t - .5) * c); uv.push(i / nx * 6, t); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; ix.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const m = patch(new T.MeshStandardMaterial({color: 0xffffff, side: T.DoubleSide, roughness: .7, map: tex.leaf_oak}), {f: 'float st_=smoothstep(.0,.06,abs(fract(vMapUv.x*.5)-.5)-.2); diffuseColor=vec4(mix(vec3(.75,.16,.05),vec3(.85,.78,.62),st_),1.); diffuseColor.rgb*=.85+.15*smoothstep(.0,.05,abs(fract(vMapUv.x*4.333)-.5));', l: 'reflectedLight.directDiffuse+=uSunCol*sh_*.10*diffuseColor.rgb;'});
  const c = new T.Mesh(g, m); c.castShadow = true; wing.add(c); const lp = []; for (let i = 0; i <= nx; i += 3) { const a = (i / nx - .5) * 2, k = 2 * (nx + 1) + i; lp.push(p[k * 3], p[k * 3 + 1], p[k * 3 + 2], a < 0 ? -.34 : .34, -.12, -.42); } const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); wing.add(new T.LineSegments(lg, new T.LineBasicMaterial({color: 0x15120f, transparent: true, opacity: .7}))); wing.visible = false; scene.add(wing);
}

// ---------- commandes
const K = {}, inp = {x: 0, y: 0, jump: false, act: false}; let lookX = 0, lookY = 0, touch = false;
addEventListener('keydown', e => { if (e.repeat) { if (e.code === 'Space') e.preventDefault(); return; } K[e.code] = true; if (G.mode === 'play') { if (e.code === 'Space') { inp.jump = true; e.preventDefault(); } if (e.code === 'KeyE' || e.code === 'KeyF' || e.code === 'Enter') inp.act = true; if (e.code === 'KeyM' || e.code === 'Tab') { e.preventDefault(); openMap(); } else if (e.code === 'KeyH') setPhoto(!G.photo); else if (e.code === 'Escape' || e.code === 'KeyP') pause(); } else if (e.code === 'Escape' || e.code === 'KeyM' && G.mode === 'map' || e.code === 'KeyP') resume(); });
addEventListener('keyup', e => K[e.code] = false); addEventListener('blur', () => { for (const k in K) K[k] = false; });
const view = $('view'), lock = () => { if (touch || coarse) return; try { const p = view.requestPointerLock?.(); p?.catch?.(() => {}); } catch {} }; let hadLock = false, drag = null, st = null;
document.addEventListener('pointerlockchange', () => { const l = document.pointerLockElement === view; if (!l && hadLock && G.mode === 'play') pause(); hadLock = l; });
document.addEventListener('mousemove', e => { if (document.pointerLockElement === view && G.mode === 'play' && Math.abs(e.movementX) < 400) { lookX += e.movementX; lookY += e.movementY; } });
view.addEventListener('pointerdown', e => { if (G.mode !== 'play') return; if (e.pointerType === 'touch') { touch = true; $('touch').hidden = false; if (e.clientX < innerWidth * .42 && e.clientY > innerHeight * .3 && !st) { st = {id: e.pointerId, x: e.clientX, y: e.clientY}; const s = $('stick').style; s.left = e.clientX - 62 + 'px'; s.top = e.clientY - 62 + 'px'; s.bottom = 'auto'; } else if (!drag) drag = {id: e.pointerId, x: e.clientX, y: e.clientY}; } else { if (G.photo) return setPhoto(false); if (document.pointerLockElement !== view) { lock(); drag = {id: e.pointerId, x: e.clientX, y: e.clientY}; } } try { view.setPointerCapture(e.pointerId); } catch {} e.preventDefault(); });
view.addEventListener('pointermove', e => { if (st?.id === e.pointerId) { let x = (e.clientX - st.x) / 52, y = (e.clientY - st.y) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } inp.x = x; inp.y = -y; $('stick').firstElementChild.style.transform = `translate(${x * 40}px,${y * 40}px)`; } else if (drag?.id === e.pointerId && document.pointerLockElement !== view) { const k = e.pointerType === 'touch' ? 2.3 : 1.6; lookX += (e.clientX - drag.x) * k; lookY += (e.clientY - drag.y) * k; drag.x = e.clientX; drag.y = e.clientY; } });
const up = e => { if (st?.id === e.pointerId) { st = null; inp.x = inp.y = 0; $('stick').firstElementChild.style.transform = ''; $('stick').removeAttribute('style'); } if (drag?.id === e.pointerId) drag = null; }; view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up); view.addEventListener('contextmenu', e => e.preventDefault());
$('tjump').onpointerdown = e => { inp.jump = true; e.preventDefault(); }; $('tact').onpointerdown = e => { inp.act = true; e.preventDefault(); };

const show = (id, v) => $(id).hidden = !v, release = () => { hadLock = false; if (document.pointerLockElement) document.exitPointerLock(); inp.x = inp.y = 0; st = drag = null; };
function resume() { if (G.mode === 'title') return; for (const s of ['map', 'menu', 'end']) show(s, false); G.mode = 'play'; lookX = lookY = 0; lock(); }
function pause() { G.mode = 'menu'; release(); show('menu', true); labels(); save(); }
function labels() { $('snd').textContent = Audio.on ? 'Couper le son' : 'Remettre le son'; document.querySelectorAll('#quals button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.q === qi)); $('sens').value = sens; }
function setPhoto(v) { G.photo = v; show('hud', !v); if (!v) return; $('menu').hidden = true; if (G.mode === 'menu') resume(); }
$('resume').onclick = $('mclose').onclick = $('eclose').onclick = resume; $('bmap').onclick = () => openMap(); $('bmenu').onclick = pause; $('snd').onclick = () => { Audio.toggle(); labels(); }; $('photo').onclick = () => setPhoto(true); $('sens').oninput = e => sens = +e.target.value;
$('hours').onclick = e => { if (e.target.dataset.h) { G.hour = +e.target.dataset.h; sky.update(G.hour, now, true); resume(); } }; $('quals').onclick = e => { const n = e.target.dataset.q; if (n && +n !== qi) { saved.q = +n; store.set({...snap(), q: +n}); $('fade').style.opacity = 1; setTimeout(() => location.reload(), 300); } };

// ---------- carte
let mapDrawn = false; function openMap() {
  G.mode = 'map'; release(); show('map', true); const c = $('mc'), g = c.getContext('2d'); if (!mapDrawn) { mapDrawn = true; const im = g.createImageData(1024, 1024), d = im.data; for (let j = 0; j < 1024; j++) for (let i = 0; i < 1024; i++) { const k = (j * 2) * 2048 + i * 2, h = H[k], o = (j * 1024 + i) * 4, nx = NORM[k * 4] / 127.5 - 1, nz = NORM[k * 4 + 1] / 127.5 - 1, fr0 = NORM[k * 4 + 2] / 127.5 - 1, x = (i / 1024 - .5) * 4096, z = (j / 1024 - .5) * 4096; let a, f = fr0;
      if (h < 0 || Math.hypot(x - LAKE.x, z - LAKE.z) < 200 && h < LAKE.y) { const t = h < 0 ? ss(-22, 0, h) : .8; a = [44 + 70 * t, 84 + 74 * t, 98 + 62 * t]; if (h < 0 && Math.abs(h + 6) < .4) a = a.map(v => v + 22); } else { const s = ss(.72, .5, Math.sqrt(1 - nx * nx - nz * nz)), sn = ss(320, 420, h), t = ss(20, 300, h); a = [168 + 22 * t, 172 - 4 * t, 122 + 18 * t]; if (h < 4) a = [222, 205, 160]; a = a.map((v, n) => v + ([92, 116, 78][n] - v) * Math.max(0, f) * .75); if (f < 0) a = a.map((v, n) => v + ([240, 226, 186][n] - v) * Math.min(1, -f * 1.6)); f = Math.max(0, f); a = a.map((v, n) => v + ([138, 126, 112][n] - v) * s); a = a.map(v => v + (244 - v) * sn); const l = .74 + .75 * (-nx * -.6 - nz * -.5) * -1; const e = Math.abs(((h % 50) + 50) % 50 - 25) > 24.2 && h > 20 ? .86 : 1; a = a.map(v => v * clamp(l + .22, .45, 1.25) * e); } d[o] = a[0]; d[o + 1] = a[1]; d[o + 2] = a[2]; d[o + 3] = 255; } g.putImageData(im, 0, 0); }
  const pc = v => (v / 4096 + .5) * 100 + '%'; $('pins').innerHTML = SITES.map(s => { const on = G.lit.has(s.id); if (!s.fire && !G.found.has(s.id)) return ''; return `<button data-s="${s.id}" class="${s.fire ? on ? 'on' : '' : 'see'}" style="left:${pc(s.x)};top:${pc(s.z)}" aria-label="${s.name}"><i></i><span>${on || G.found.has(s.id) ? s.name : ''}</span></button>`; }).join('') + `<div id="you" style="left:${pc(pl.x)};top:${pc(pl.z)};transform:rotate(${-pl.yaw}rad)"></div>`; $('mapmsg').textContent = G.lit.size ? 'Touche un feu allumé pour y retourner.' : 'Les cercles marquent les foyers éteints. Une fois allumés, ils servent de raccourcis.';
}
$('pins').onclick = e => { const b = e.target.closest('button'); if (!b) return; const s = SITES.find(s => s.id === b.dataset.s); if (!G.lit.has(s.id)) return $('mapmsg').textContent = s.fire ? "Ce foyer est encore éteint : il faut d'abord s'y rendre." : s.name; $('fade').style.opacity = 1; setTimeout(() => { const f = places.fires.find(f => f.site === s); Object.assign(pl, {x: f.x + 3.5, z: f.z + 3.5, vx: 0, vz: 0, vy: 0, glide: false, yaw: .785}); pl.y = hAt(pl.x, pl.z); resume(); setTimeout(() => $('fade').style.opacity = 0, 250); }, 700); };

// ---------- boussole
const cv = $('cv'), cg = cv.getContext('2d'); function compass() { const w = cv.clientWidth, h = 46, r = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(w * r)) { cv.width = Math.round(w * r); cv.height = h * r; } cg.setTransform(r, 0, 0, r, 0, 0); cg.clearRect(0, 0, w, h); cg.textAlign = 'center'; cg.shadowColor = '#000a'; cg.shadowBlur = 4; const pos = a => { a = ((a + pl.yaw) % 6.2832 + 9.4248) % 6.2832 - 3.1416; return Math.abs(a) < 1.25 ? w / 2 + a / 1.25 * w / 2 : null; };
  cg.fillStyle = '#f6f1e6'; cg.font = '700 15px Figtree,sans-serif'; for (let i = 0; i < 24; i++) { const x = pos(i / 24 * 6.2832); if (x === null) continue; if (i % 6 === 0) cg.fillText('NESO'[i / 6], x, 15); else cg.fillRect(x - .5, 6, 1, i % 3 ? 5 : 9); }
  const used = []; for (const f of [...places.fires].sort((a, b) => Math.hypot(a.x - pl.x, a.z - pl.z) - Math.hypot(b.x - pl.x, b.z - pl.z))) { const dx = f.x - pl.x, dz = f.z - pl.z, x = pos(Math.atan2(dx, -dz)); if (x === null) continue; const d = Math.hypot(dx, dz); if (f.lit && d > 900) continue; cg.fillStyle = f.lit ? '#ff8a3c' : '#f6f1e6'; cg.beginPath(); cg.moveTo(x, 20); cg.lineTo(x + 4, 26); cg.lineTo(x, 32); cg.lineTo(x - 4, 26); cg.fill(); if (!f.lit && !used.some(u => Math.abs(u - x) < 54)) { used.push(x); cg.font = '700 13px Figtree,sans-serif'; cg.fillText(d > 950 ? (d / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(d / 10) * 10 + ' m', x, 44); cg.font = '700 15px Figtree,sans-serif'; } } }

// ---------- joueur
const floor = (x, z, y) => { let h = hAt(x, z); for (const d of places.decks) if (x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1 && y > d.y - .75) h = Math.max(h, d.y); return h; }, waterAt = (x, z) => Math.hypot(x - LAKE.x, z - LAKE.z) < 200 ? LAKE.y : 0;
function step(dt) {
  const kx = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.KeyQ || K.ArrowLeft ? 1 : 0) + inp.x, ky = (K.KeyW || K.KeyZ || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0) + inp.y; const run = K.ShiftLeft || K.ShiftRight || Math.hypot(inp.x, inp.y) > .93, L = Math.max(1, Math.hypot(kx, ky)), s = Math.sin(pl.yaw), c = Math.cos(pl.yaw), mx = (kx * c - ky * s) / L, mz = (-kx * s - ky * c) / L;
  const g0 = floor(pl.x, pl.z, pl.y), wl = waterAt(pl.x, pl.z), n = nAt(pl.x, pl.z); pl.swim = !pl.glide && g0 < wl - 1.25 && pl.y < wl - 1.1;
  if (inp.jump) { inp.jump = false; if (pl.glide) { pl.glide = false; Audio.burst(500, .6, .2, .35); } else if (pl.ground || pl.air < .12) { pl.vy = 5.4; pl.ground = false; pl.air = 1; pl.y += .02; Audio.step('herbe', .7); } else if (!pl.swim && pl.y - Math.max(g0, wl) > .7) { pl.glide = true; pl.vy = Math.max(pl.vy, 2.6); pl.sp = Math.max(9, Math.hypot(pl.vx, pl.vz)); Audio.burst(350, .5, .5, .5, 'bandpass', 900); if (!G.flown) { G.flown = 1; tip(touch ? 'Regarde vers le bas pour accélérer, longe les pentes pour remonter. Touche la voile pour atterrir.' : 'Regarde vers le bas pour accélérer, longe les pentes pour remonter. Espace pour refermer la voile.'); } } }
  if (pl.glide) {
    const tgt = clamp(13.5 - pl.pitch * 13 + (ky < 0 ? -4 : ky > 0 ? 3 : 0), 7.5, 27); pl.sp += (tgt - pl.sp) * (1 - Math.exp(-dt * .9)); pl.yaw -= kx * dt * .85; pl.roll += (-kx * .28 - pl.roll) * (1 - Math.exp(-dt * 3));
    // le vent remonte le long des pentes : on y gagne de l'altitude
    let lift = 0; const gx = pl.x - s * 22, gz = pl.z - c * 22, m = nAt(gx, gz), alt = pl.y - g0; lift = ss(.95, .72, m[1]) * 4.6 * ss(130, 25, alt) + ss(.95, .72, n[1]) * 3 * ss(110, 20, alt); const sink = 1.35 + ((pl.sp - 13) ** 2) * .024 + Math.max(0, -pl.pitch) * pl.sp * .55; const zoom = Math.max(0, pl.pitch) * Math.max(0, pl.sp - 9) * .9;
    pl.vy += (lift + zoom - sink - pl.vy) * (1 - Math.exp(-dt * 1.8)); const k = 1 - Math.exp(-dt * 2.2); pl.vx += (-s * pl.sp - pl.vx) * k; pl.vz += (-c * pl.sp - pl.vz) * k; pl.lift = lift;
  } else {
    pl.roll *= Math.exp(-dt * 6); const up = mx * -n[0] + mz * -n[2], steep = ss(.56, .32, n[1]) * (1 - ss(.05, .3, -forestAt(pl.x, pl.z))); let v = pl.swim ? (run ? 3.4 : 2.2) : run ? 9.2 : 4.4; if (pl.ground && !pl.swim) { v *= 1 - clamp(up, 0, 1) * .55; if (g0 < wl - .3) v *= .6; if (up > 0) v *= 1 - steep * .85; }
    const a = pl.ground || pl.swim ? 11 : 1.6, k = 1 - Math.exp(-dt * a); if (pl.ground || pl.swim || L && (mx || mz)) { pl.vx += (mx * v - pl.vx) * k; pl.vz += (mz * v - pl.vz) * k; } if (pl.ground && steep > .6 && g0 === hAt(pl.x, pl.z)) { pl.vx += n[0] * 16 * steep * dt; pl.vz += n[2] * 16 * steep * dt; } pl.vy -= 14 * dt; if (pl.vy < -48) pl.vy = -48;
    if (pl.swim) { pl.vy += (wl - 1.42 - pl.y) * 22 * dt + 14 * dt; pl.vy *= Math.exp(-dt * 5); }
  }
  let x = pl.x + pl.vx * dt, z = pl.z + pl.vz * dt; const y = pl.y + pl.vy * dt;
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) for (const o of plants.cells.get(plants.key(x + i * 32, z + j * 32)) || []) { if (!o.r) continue; const dx = x - o.x, dz = z - o.z, R = o.r + .35, d = Math.hypot(dx, dz); if (d < R && d > 1e-4 && y < hAt(o.x, o.z) + (o.top ? o.s * .55 : 9)) { x = o.x + dx / d * R; z = o.z + dz / d * R; if (pl.glide && !o.top) pl.sp *= .9; } }
  for (const b of places.boxes) if (y < hAt(b.x0, b.z0) + 5 && x > b.x0 - .35 && x < b.x1 + .35 && z > b.z0 - .35 && z < b.z1 + .35) { const e = [x - b.x0 + .35, b.x1 + .35 - x, z - b.z0 + .35, b.z1 + .35 - z], m = Math.min(...e); if (m === e[0]) x = b.x0 - .35; else if (m === e[1]) x = b.x1 + .35; else if (m === e[2]) z = b.z0 - .35; else z = b.z1 + .35; }
  const rr = Math.hypot(x, z); if (rr > 2300) { x *= 2300 / rr; z *= 2300 / rr; }
  const mv = Math.hypot(x - pl.x, z - pl.z); if (mv < 5) G.dist += mv; pl.x = x; pl.z = z; pl.y = y; const g1 = floor(x, z, pl.y), was = pl.ground;
  if (pl.glide && pl.y < Math.max(g1, wl - .6) + .05) { pl.glide = false; Audio.step(g1 < wl ? 'eau' : 'herbe', 1.6); }
  if (pl.y <= g1 || was && pl.vy <= 0 && pl.y - g1 < .45) { if (!was && pl.vy < -6) { pl.dip = clamp(-pl.vy * .03, 0, .5); Audio.step(surf(), 1.8); } pl.y = g1; pl.vy = Math.min(0, pl.vy) * 0; pl.ground = true; pl.air = 0; } else { pl.ground = false; pl.air += dt; }
  const sp = Math.hypot(pl.vx, pl.vz); if ((pl.ground || pl.swim) && sp > .5) { const o = pl.bob; pl.bob += dt * (pl.swim ? 3.2 : 4.6 + sp * .85); if (Math.floor(o / Math.PI) !== Math.floor(pl.bob / Math.PI)) Audio.step(surf(), run ? 1.2 : .75); }
}
function surf() { if (floor(pl.x, pl.z, pl.y) > hAt(pl.x, pl.z) + .05) return 'bois'; if (pl.swim || hAt(pl.x, pl.z) < waterAt(pl.x, pl.z) - .05) return 'eau'; const n = nAt(pl.x, pl.z); return pl.y > 380 && n[1] > .65 ? 'neige' : n[1] < .75 || pl.y > 340 ? 'roche' : pl.y < 4 ? 'sable' : 'herbe'; }

function light(f) { f.set(true); G.lit.add(f.site.id); G.found.add(f.site.id); count(); Audio.burst(400, .4, .7, 1.4, 'lowpass', 1800); const n = G.lit.size; Audio.note([220, 277, 330, 440, 554, 659, 880].slice(0, Math.max(3, n)), .14); toast(n === 7 ? 'Le dernier feu' : `${f.site.name} brûle`); tip(n === 7 ? '' : n === 1 ? 'Sa fumée se voit de loin. Ouvre la carte pour y revenir quand tu veux.' : `${7 - n} ${n === 6 ? 'feu' : 'feux'} à rallumer.`); save();
  if (n === 7) { U.uAurora.value = 1; G.done = true; G.hour = Math.max(G.hour % 24, 17); setTimeout(() => { if (G.mode !== 'play') return; G.mode = 'end'; release(); $('estat').textContent = `${(G.dist / 1000).toFixed(1).replace('.', ',')} km parcourus en ${Math.round(G.play / 60)} minutes.`; show('end', true); }, 5000); } }
function world() { let near = null; for (const f of places.fires) if (!f.lit && Math.hypot(f.x - pl.x, f.z - pl.z) < 4.2 && Math.abs(f.y - pl.y) < 4) near = f; const p = $('prompt'), t = near ? touch ? 'Rallume ce feu' : 'E : rallumer le feu' : ''; if (p.textContent !== t) { p.textContent = t; p.hidden = !t; $('tact').hidden = !t; } if (inp.act) { inp.act = false; if (near) light(near); }
  for (const s of SITES) if (!G.found.has(s.id) && Math.hypot(s.x - pl.x, s.z - pl.z) < 38 && pl.y - s.y < 45) { G.found.add(s.id); if (s.id !== 'depart') { toast(s.name); Audio.note([330, 440, 554], .18, 2, .05); } } const fl = $('fly'); if (pl.glide) { fl.hidden = false; fl.textContent = `${Math.round(Math.hypot(pl.vx, pl.vz) * 3.6)} km/h   ${Math.round(pl.y - Math.max(0, hAt(pl.x, pl.z)))} m du sol${pl.vy > .4 ? '   ça monte' : ''}`; } else fl.hidden = true; }

// ---------- boucle
let now = 0, last = 0, acc = 0, slow = 0, fast = 0, fr = 0, shT = -1; const fwd = new T.Vector3(), rgt = new T.Vector3(), upv = new T.Vector3(), tg = new T.Vector3();
function frame(ms, fixed) {
  let dt = fixed ?? Math.min(.1, (ms - last) / 1000); last = ms; now += dt; fr++; U.uTime.value = now; U.uWind.value.set(now * 9, now * 4); U.uCloud.value = .47 + .13 * Math.sin(now * .006 + 1.2) + .05 * Math.sin(now * .017); const play = G.mode === 'play';
  if (play) { G.play += dt; G.hour = (G.hour + dt / 60 * (sky.night > .8 ? 1.7 : 1)) % 24; if (lookX || lookY) { const k = .0021 * sens; pl.yaw -= lookX * k; pl.pitch = clamp(pl.pitch - lookY * k, -1.5, 1.5); lookX = lookY = 0; } acc += dt; while (acc > 1 / 90) { step(1 / 90); acc -= 1 / 90; } world(); }
  const sp = Math.hypot(pl.vx, pl.vz); pl.dip = (pl.dip || 0) * Math.exp(-dt * 7);
  if (G.mode === 'title') { const t = now * .02, X = -215 + Math.sin(t) * 30, Z = 372 - t * 20; cam.position.set(X, Math.max(hAt(X, Z) + 3.2, LAKE.y + 3.4), Z); cam.rotation.set(.045, .42 + Math.sin(t) * .12, 0); }
  else { const bob = pl.ground ? Math.min(1, sp / 5) : 0; let ey = pl.y + 1.7 + Math.sin(pl.bob * 2) * .035 * bob - pl.dip + (pl.swim ? Math.sin(now * 1.7) * .06 : 0); pl.sy = pl.sy === undefined || Math.abs(pl.sy - ey) > 3 ? ey : pl.sy + (ey - pl.sy) * (pl.ground ? 1 - Math.exp(-dt * 22) : 1); cam.position.set(pl.x + Math.cos(pl.bob) * .02 * bob, pl.sy, pl.z); cam.rotation.set(pl.pitch, pl.yaw, pl.roll * .7 + Math.sin(pl.bob) * .0025 * bob); }
  const fov = (innerWidth < innerHeight ? 76 : 66) + (pl.glide ? clamp((pl.sp - 9) * .7, 0, 12) : clamp((sp - 5) * 1.1, 0, 5)); if (Math.abs(cam.fov - fov) > .05) { cam.fov += (fov - cam.fov) * (1 - Math.exp(-dt * 4)); cam.updateProjectionMatrix(); }
  pl.open += ((pl.glide ? 1 : 0) - pl.open) * (1 - Math.exp(-dt * 6)); wing.visible = pl.open > .03; if (wing.visible) { wing.position.copy(cam.position); wing.rotation.set(Math.sin(now * .9) * .02, pl.yaw, pl.roll * 1.5 + Math.sin(now * .7) * .02, 'YXZ'); wing.scale.set(.2 + .8 * pl.open, .5 + .5 * pl.open, 1); }
  cam.updateMatrixWorld(); U.uCam.value.copy(cam.position); sky.update(G.hour, now);
  const morn = Math.exp(-(((G.hour - 6.8) / 1.5) ** 2)), eve = Math.exp(-(((G.hour - 19) / 1.8) ** 2)); U.uFog.value.set(.00010 + .00040 * morn + .00014 * eve, .000075 + .00002 * eve);
  // carte d'ombres calée sur ses pixels pour éviter le scintillement
  if (fr % 2 || fr < 4) { const L = U.uLightDir.value; cam.getWorldDirection(fwd); tg.copy(cam.position).addScaledVector(fwd.setY(0).normalize(), q.sbox * .55); tg.y = hAt(tg.x, tg.z); rgt.set(0, 1, 0).cross(L).normalize(); upv.crossVectors(L, rgt); const px = q.sbox * 2 / q.shadow, a = tg.dot(rgt), b = tg.dot(upv); tg.addScaledVector(rgt, Math.round(a / px) * px - a).addScaledVector(upv, Math.round(b / px) * px - b); sun.target.position.copy(tg); sun.position.copy(tg).addScaledVector(L, 330); sun.target.updateMatrixWorld(); sun.updateMatrixWorld(); renderer.shadowMap.needsUpdate = true; }
  plants.update(cam.position.x, cam.position.z); places.update(now, cam.position.x, cam.position.z); P.uUnder.value = cam.position.y < waterAt(cam.position.x, cam.position.z) ? 1 : 0; render(); if (play && !G.photo && fr % 2) compass();
  if (fr % 6 === 0) { let sh = 0; const h = hAt(pl.x, pl.z); for (let i = 0; i < 8; i++) for (const r of [25, 70, 150]) if (hAt(pl.x + Math.cos(i * .785) * r, pl.z + Math.sin(i * .785) * r) < 0) sh = Math.max(sh, 1 - r / 210); if (h < 0) sh = 1; let fd = 99; for (const f of places.fires) if (f.lit) fd = Math.min(fd, Math.hypot(f.x - pl.x, f.z - pl.z)); Audio.update({t: now, night: sky.night, alt: pl.y, speed: pl.glide || !pl.ground ? sp : sp * .4, shore: sh * ss(160, 10, pl.y), fireD: fd, land: h > 0 ? 1 : .3}); }
  // résolution adaptative : la fluidité d'abord
  if (fixed === undefined && fr > 60 && dt < .099) { slow = dt > 1 / 38 ? slow + dt : Math.max(0, slow - dt * .5); fast = dt < 1 / 56 ? fast + dt : 0; if (slow > 1.5 && scale > .55) { scale = Math.max(.55, scale - .12); slow = 0; resize(); } else if (slow > 4 && !G.thin) { G.thin = 1; slow = 0; plants.thin(); } else if (fast > 12 && scale < 1) { scale = Math.min(1, scale + .08); fast = 0; resize(); } }
}
let manual = false; const tick = ms => { if (manual) return; requestAnimationFrame(tick); if (!document.hidden) frame(ms); };

load().then(() => {
  for (const f of places.fires) if (G.lit.has(f.site.id)) f.set(true); if (G.done) U.uAurora.value = 1; pl.y = floor(pl.x, pl.z, 99); count(); if (saved.mute) Audio.toggle(false);
  const h0 = G.hour; G.hour = 6.9; frame(performance.now()); $('load').hidden = $('lmsg').hidden = true; show('start', true); const had = G.lit.size || G.dist > 60; $('go').textContent = had ? 'Continuer' : 'Explorer'; show('fresh', had); requestAnimationFrame(tick); $('fade').style.opacity = 0;
  const begin = () => { Audio.init(); $('fade').style.opacity = 1; lock(); setTimeout(() => { show('title', false); show('hud', true); G.mode = 'play'; G.hour = h0; sky.update(G.hour, now, true); if (coarse) { touch = true; $('touch').hidden = false; } $('fade').style.opacity = 0; if (!G.lit.size) { setTimeout(() => toast('Rallume les sept feux', 4500), 900); setTimeout(() => tip(touch ? 'Pouce gauche pour marcher, pouce droit pour regarder. Suis les losanges de la boussole.' : 'ZQSD pour marcher, Maj pour courir. Suis les losanges de la boussole.', 9000), 4500); setTimeout(() => G.mode === 'play' && !G.flown && tip(touch ? 'Saute, puis touche encore la voile en plein saut pour voler.' : 'Saute, puis appuie encore sur Espace en plein saut pour voler.', 8000), 17000); } }, 700); };
  $('go').onclick = begin; $('fresh').onclick = () => { G.lit.clear(); G.found.clear(); G.dist = G.play = 0; G.done = false; U.uAurora.value = 0; places.fires.forEach(f => f.set(false)); Object.assign(pl, {x: 40.3, z: 1128, yaw: .3, pitch: 0}); pl.y = floor(40.3, 1128, 99); G.hour = 7.1; count(); begin(); };
  window.ile = {G, pl, U, sky, places, plants, renderer, frame, step, inp, K, light, hAt, manual: v => manual = v, scene, cam};
}).catch(e => { console.error(e); $('lmsg').textContent = "Le paysage n'a pas pu se charger. Recharge la page pour réessayer."; });
