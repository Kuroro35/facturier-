// Herbe, fleurs, arbres (modèles proches + vignettes lointaines) et rochers.
import * as T from 'three';
import {U, COMMON, patch, hAt, nAt, forestAt, hash, vnoise, ss, LAKE} from './shared.js';

// L'herbe suit le joueur : chaque brin a une place fixe dans une dalle répétée à l'infini
function blades(scene, count, size, inner, w, h, seg) {
  const g = new T.InstancedBufferGeometry(), p = [], ix = [];
  for (let i = 0; i <= seg; i++) { const t = i / seg; if (i === seg) p.push(0, 1, 0); else p.push(-.5, t, 0, .5, t, 0); }
  for (let i = 0; i < seg - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); ix.push(seg * 2 - 2, seg * 2 - 1, seg * 2);
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => +(i % 3 === 1)), 3)); g.setIndex(ix);
  const o = new Float32Array(count * 4); for (let i = 0; i < count; i++) { o[i * 4] = Math.random(); o[i * 4 + 1] = Math.random(); o[i * 4 + 2] = Math.random(); o[i * 4 + 3] = Math.random(); }
  g.setAttribute('aO', new T.InstancedBufferAttribute(o, 4)); g.instanceCount = count;
  const mat = patch(new T.MeshStandardMaterial({roughness: .75, side: T.DoubleSide, envMapIntensity: .9}), {
    vh: 'attribute vec4 aO; varying vec3 vG; varying float vT; vec3 gN_;',
    vn: `vec2 gp_=aO.xy*${size.toFixed(1)}; gp_+=floor((uCam.xz-gp_)/${size.toFixed(1)}+.5)*${size.toFixed(1)}; vec4 gld_=land(gp_); gN_=landN(gld_); float gy_=hAt(gp_); float gd_=length(gp_-uCam.xz);
      float gr_=textureLod(uNoise,gp_/23.,0.).g,gb_=textureLod(uNoise,gp_/90.,0.).r; float gw_=mix(.22,1.,clr(gp_))*grassW(gN_,gy_,gld_.z,gp_)*(1.-smoothstep(.05,.45,trail(gp_)+(aO.z-.5)*.25))*(1.-.45*smoothstep(.25,.7,gld_.z)*smoothstep(.35,.6,gr_))*(1.-.25*smoothstep(.66,.82,gb_)); if(length(gp_-vec2(${LAKE.x}.,${LAKE.z}.))<215.)gw_*=smoothstep(.3,1.6,gy_-${LAKE.y.toFixed(2)});
      gw_*=step(aO.z,gw_*1.3)*smoothstep(${(size * .5).toFixed(1)},${(size * .36).toFixed(1)},gd_)*smoothstep(${(inner * .8).toFixed(1)},${(inner + .01).toFixed(2)},gd_+.01);
      float ga_=aO.w*6.2832+aO.z*3.; vec2 gdir_=vec2(cos(ga_),sin(ga_)); objectNormal=normalize(gN_*2.2+vec3(-gdir_.y,.0,gdir_.x)*.4);`,
    v: `{ float t=position.y,hh=${h.toFixed(2)}*(.45+.75*aO.w)*(.45+1.1*gr_)*gw_; float wn=textureLod(uNoise,(gp_-uTime*vec2(5.5,3.2))/85.,0.).g-.42; float fl=sin(uTime*(3.+2.*aO.z)+aO.w*20.+gp_.x)*.05;
      vec2 bend=vec2(.86,.5)*(wn*1.5+fl)+gdir_.yx*(.22+.35*aO.z); vec2 aw=gp_-uCam.xz; float nr=length(aw); bend+=aw/max(nr,.01)*smoothstep(.75,.1,nr)*step(uCam.y-gy_,2.6)*1.3;
      float k=t*t*hh; vec3 q=vec3(gp_.x,gy_-.03,gp_.y); q.xz+=gdir_*position.x*${w.toFixed(3)}*(1.-t*.55)*step(.01,gw_)+bend*k; q.y+=hh*t*(1.-.22*dot(bend,bend)*t); transformed=q;
      vT=t; vG=grassTint(gp_)*mix(vec3(.85,1.,.8),vec3(1.25,1.12,.9),aO.z*.8); }`,
    fh: 'varying vec3 vG; varying float vT;',
    n: 'normal=normalize(vNormal);',
    f: 'diffuseColor.rgb=mix(vec3(.066,.094,.030),vec3(.178,.218,.070),vT*vT*.6+vT*.4)*vG;',
    l: `{ vec3 V=normalize(vW-uCam); float tr=pow(max(dot(V,uLightDir),0.),3.)*.55+.16; float s=sh_*vT; reflectedLight.directDiffuse+=uSunCol*s*tr*diffuseColor.rgb*vec3(1.1,1.2,.5)*
      #if NUM_DIR_LIGHT_SHADOWS > 0
      mix(.06,1.,min(1.,dot(reflectedLight.directDiffuse,vec3(20.)))); 
      #else
      1.;
      #endif
      reflectedLight.directSpecular*=vT*.5; }`
  });
  const m = new T.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; m.renderOrder = 1; scene.add(m); return m;
}

function sprites(scene, tex, count, size) { // fleurs et touffes sèches
  const g = new T.InstancedBufferGeometry(), p = [], uv = [], ix = [];
  for (let k = 0; k < 2; k++) { const o = k * 4, c = k ? 0 : .5, s = k ? .5 : 0; p.push(-c, 0, -s, c, 0, s, c, 1, s, -c, 1, -s); uv.push(0, 0, 1, 0, 1, 1, 0, 1); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => +(i % 3 === 1)), 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const o = new Float32Array(count * 4); for (let i = 0; i < o.length; i++) o[i] = Math.random(); g.setAttribute('aO', new T.InstancedBufferAttribute(o, 4)); g.instanceCount = count;
  const S = size.toFixed(1), mat = patch(new T.MeshStandardMaterial({map: tex.fleurs, alphaTest: .4, roughness: .8, side: T.DoubleSide}), {
    vh: 'attribute vec4 aO; varying float vK;', vn: `vec2 gp_=aO.xy*${S}; gp_+=floor((uCam.xz-gp_)/${S}+.5)*${S}; vec4 gld_=land(gp_); objectNormal=landN(gld_);`,
    v: `{ float gy=hAt(gp_),d=length(gp_-uCam.xz),pn=textureLod(uNoise,gp_/260.,0.).g,ty=floor(textureLod(uNoise,gp_/410.+.3,0.).r*5.2-.9+aO.z*.8); bool dry=aO.w>.86; float w=clr(gp_)*grassW(landN(gld_),gy,gld_.z,gp_)*(1.-gld_.z); if(length(gp_-vec2(${LAKE.x}.,${LAKE.z}.))<215.)w*=step(${(LAKE.y + 1).toFixed(1)},gy);
       w*=1.-step(.15,trail(gp_)); w*=dry?step(.45,pn+aO.z*.3):smoothstep(.5,.62,pn); w*=smoothstep(${(size * .5).toFixed(1)},${(size * .38).toFixed(1)},d); vK=dry?1.:0.; float s=(dry?.62:.42)*(.7+.6*aO.z)*step(.25,w)*w; float a=aO.z*6.28; mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a)); vec3 q=position*s; q.xz=r*q.xz; q.xz+=vec2(.86,.5)*position.y*position.y*s*(textureLod(uNoise,(gp_-uTime*vec2(5.5,3.2))/85.,0.).g-.4)*.9;
       transformed=q+vec3(gp_.x,gy-.02,gp_.y); vMapUv=vec2((uv.x+(dry?3.:clamp(ty,0.,2.)))/4.,uv.y); }`,
    fh: 'varying float vK;', n: 'normal=normalize(vNormal);', f: 'if(vK>.5)diffuseColor.rgb*=vec3(.50,.46,.22); else diffuseColor.rgb=min(diffuseColor.rgb*1.1,vec3(.85));'
  });
  // vMapUv est écrit par <uv_vertex> avant <begin_vertex> : notre valeur l'emporte
  const m = new T.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; m.renderOrder = 2; scene.add(m);
}

// Version allégée d'un arbre : moins de brindilles, moins de feuilles mais plus grandes
function lighter(b, l, kb, step) {
  if (step === 1) return [b, l]; const gb = b.clone(); gb.setIndex(new T.BufferAttribute(b.index.array.slice(0, Math.floor(b.index.count * kb / 3) * 3), 1));
  const P = l.attributes.position.array, N = l.attributes.normal.array, V = l.attributes.uv.array, p = [], n = [], u = [], ix = [], k = Math.sqrt(step) * .92; for (let q = 0; q < P.length / 12; q += step * 2 + 1) { let cx = 0, cy = 0, cz = 0; const s = p.length / 3; for (let i = 0; i < 4; i++) { cx += P[(q * 4 + i) * 3] / 4; cy += P[(q * 4 + i) * 3 + 1] / 4; cz += P[(q * 4 + i) * 3 + 2] / 4; }
    for (let i = 0; i < 4; i++) { const a = (q * 4 + i) * 3; p.push(cx + (P[a] - cx) * k * 1.35, cy + (P[a + 1] - cy) * k * 1.35, cz + (P[a + 2] - cz) * k * 1.35); n.push(N[a], N[a + 1], N[a + 2]); u.push(V[(q * 4 + i) * 2], V[(q * 4 + i) * 2 + 1]); } for (let i = 0; i < 6; i++) ix.push(s + l.index.array[i] - 0); }
  const gl = new T.BufferGeometry(); gl.setAttribute('position', new T.Float32BufferAttribute(p, 3)); gl.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); gl.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); gl.setIndex(ix); return [gb, gl];
}
export const TREES = [ // nom, hauteur, rayon (mesurés à la préparation), rayon du tronc
  {n: 'pin', h: 18.96, r: 6.54, t: .42, bark: 'pine', leaf: 'pine', tint: [.62, .95, .62]}, {n: 'sapin', h: 25.24, r: 8.3, t: .5, bark: 'pine', leaf: 'pine', tint: [.55, .9, .66]},
  {n: 'chene', h: 12.91, r: 6.51, t: .4, bark: 'oak', leaf: 'oak', tint: [.92, .88, .68]}, {n: 'frene', h: 15.5, r: 7.15, t: .42, bark: 'oak', leaf: 'ash', tint: [1.15, 1.08, .78]},
  {n: 'bouleau', h: 14.27, r: 4.27, t: .22, bark: 'birch', leaf: 'aspen', tint: [1, 1, 1]}, {n: 'buisson', h: 2.63, r: 1.64, t: 0, bark: 'oak', leaf: 'oak', tint: [.78, .82, .62]}];

export function makePlants(scene, geo, tex, q, sites) {
  const [a, b, c] = q.grass, lawn = [blades(scene, a, 26, 0, .022, .52, 4)]; if (b) lawn.push(blades(scene, b, 78, 9, .05, .58, 3)); if (c) lawn.push(blades(scene, c, 240, 30, .16, .62, 2));
  sprites(scene, tex, q.flowers, 90);

  // --- semis des arbres
  const list = [], cells = new Map(), CS = 32, key = (x, z) => (Math.floor(x / CS) + 500) * 1000 + Math.floor(z / CS) + 500, step = 7.2;
  const put = o => { const k = key(o.x, o.z); (cells.get(k) || cells.set(k, []).get(k)).push(o); };
  const f0 = (x, z) => [[0, 0], [2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]].some(([a, b]) => forestAt(x + a, z + b) < -.05), clear = (x, z) => sites.every(s => Math.hypot(s.x - x, s.z - z) > s.clear);
  for (let j = -260; j < 260; j++) for (let i = -260; i < 260; i++) {
    const x = (i + hash(i, j) * .9) * step, z = (j + hash(j + 999, i) * .9) * step, f = forestAt(x, z), r = hash(i * 7 + 3, j * 5 + 1), h = hAt(x, z); if (h < 4.5) continue;
    let ty = -1; const n = nAt(x, z), grove = vnoise(x / 130 + 40, z / 130), alt = h / 170 + (vnoise(x / 260, z / 260 + 9) - .5) * 1.1;
    if (f > .12 && r < f * .8) ty = grove > .74 && h < 200 ? 4 : alt > .42 ? (hash(i, j + 77) < .5 ? 0 : 1) : hash(i, j + 77) < .5 ? 2 : 3;
    else if (n[1] > .86 && h < 300 && r > .988) ty = r > .9955 ? (alt > .5 ? 0 : 2) : 5; if (f > .15 && f < .7 && ty < 0 && r > .88) ty = 5;
    if (ty < 0 || f < -.05 || n[1] < .72 || Math.hypot(x - LAKE.x, z - LAKE.z) < 330 && h < LAKE.y + 1.6 || !clear(x, z)) continue;
    const s = (.72 + hash(i + 31, j) * .6) * (ty === 5 ? 1.1 : 1) * (h > 230 && ty < 2 ? .75 : 1), o = {x, z, y: h - .12 * s - (1 - n[1]) * .5, ty, s, a: hash(i, j + 13) * 6.283, c: hash(i + 5, j + 5), r: TREES[ty].t * s}; list.push(o); put(o);
  }
  // --- vignettes lointaines
  const ig = new T.InstancedBufferGeometry(); ig.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); ig.setIndex([0, 1, 2, 0, 2, 3]);
  const A = new Float32Array(list.length * 4), B = new Float32Array(list.length * 3); list.forEach((o, i) => { A.set([o.x, o.y, o.z, o.s], i * 4); B.set([o.a, o.ty, o.c], i * 3); });
  ig.setAttribute('aA', new T.InstancedBufferAttribute(A, 4)); ig.setAttribute('aB', new T.InstancedBufferAttribute(B, 3)); ig.instanceCount = list.length;
  const im = new T.Mesh(ig, new T.ShaderMaterial({side: T.DoubleSide, uniforms: {...U, uC: {value: tex.imp_c}, uN: {value: tex.imp_n}, uT: {value: TREES.map(t => new T.Vector2(t.r, t.h))}, uTint: {value: TREES.map(t => new T.Vector3(...t.tint))}},
    vertexShader: `attribute vec4 aA; attribute vec3 aB; varying vec2 vU; varying vec3 vP,vR,vF,vTi; varying float vD; uniform vec2 uT[6]; uniform vec3 uTint[6]; ${COMMON}
      void main(){ int ty=int(aB.y+.5); vec2 sz=uT[ty]*aA.w; vec3 c=aA.xyz,to=uCam-c; vD=length(to.xz); vec2 f=to.xz/max(vD,.01); vec3 r=vec3(f.y,0.,-f.x); vF=vec3(f.x,0.,f.y); vR=r;
        float an=atan(f.x,f.y)-aB.x; float k=mod(floor(an/6.2831853*8.+.5),8.); vU=vec2((k+.5+position.x*.496)/8.,(5.-aB.y+.004+position.y*.99)/6.); vTi=uTint[ty]*(.78+.44*aB.z);
        vec3 p=c+r*position.x*sz.x+vec3(0,position.y*sz.y,0); vP=p; if(vD<uNear-14.||(ty==5&&vD>420.)){ gl_Position=vec4(2.,2.,2.,1.); return; } gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `varying vec2 vU; varying vec3 vP,vR,vF,vTi; varying float vD; uniform sampler2D uC,uN; ${COMMON}
      void main(){ vec4 t=texture(uC,vU); float at=mix(.42,.22,smoothstep(150.,900.,vD)); if(t.a<at||dith(gl_FragCoord.xy)>smoothstep(uNear-14.,uNear-2.,vD))discard; vec3 n=texture(uN,vU).xyz*2.-1.; vec3 N=normalize(vR*n.x+vec3(0,1,0)*n.y+vF*n.z);
        float sh=shadeAt(vP+vec3(0,6.,0)); float df=max(dot(N,uLightDir)*.75+.25,0.); float bk=pow(max(dot(normalize(vP-uCam),uLightDir),0.),4.)*.35; float gy=vP.y-hAt(vP.xz); float ao=.42+.58*smoothstep(0.,11.,gy);
        vec3 a=t.rgb*vTi; vec3 c=a*(uSunCol*sh*(df+bk)*.318*mix(.55,1.,ao)+uAmb*(.55+.45*N.y)*ao); gl_FragColor=vec4(fogit(c,vP),1.); }`}));
  im.frustumCulled = false; im.renderOrder = 2; scene.add(im);

  // --- modèles proches
  const sway = {v: `{ vec3 ip=vec3(instanceMatrix[3][0],0.,instanceMatrix[3][2]); float g=textureLod(uNoise,(ip.xz-uTime*vec2(5.5,3.2))/85.,0.).g-.35; float k=transformed.y*transformed.y*.0011; transformed.x+=k*(g*1.6+.35*sin(uTime*1.3+ip.x)); transformed.z+=k*(g*.9+.3*cos(uTime*1.1+ip.z)); LEAF }`};
  const near = TREES.map(t => { const max = t.n === 'buisson' ? 300 : q.trees, bark = patch(new T.MeshStandardMaterial({map: tex['bark_' + t.bark], normalMap: tex['bark_' + t.bark + '_n'], roughness: .95}), {v: sway.v.replace('LEAF', ''), f: 'if(dith(gl_FragCoord.xy)<smoothstep(uNear-12.,uNear,length(vW.xz-uCam.xz)))discard;'});
    const leaf = patch(new T.MeshStandardMaterial({map: tex['leaf_' + t.leaf], alphaTest: .35, side: T.DoubleSide, roughness: .75, color: new T.Color(...t.tint), envMapIntensity: .8}), {
      v: sway.v.replace('LEAF', 'transformed+=normal*.05*sin(uTime*3.1+transformed.x*4.+transformed.z*3.+ip.x)*(.5+g);'), vn: '', fh: '', f: 'if(dith(gl_FragCoord.xy)<smoothstep(uNear-12.,uNear,length(vW.xz-uCam.xz)))discard; diffuseColor.rgb*=.92+.3*textureLod(uNoise,vW.xz*.03,0.).g;',
      n: 'normal=normalize(vNormal);', l: `{ vec3 V=normalize(vW-uCam); float tr=pow(max(dot(V,uLightDir),0.),2.)*.5+.12; vec3 dd=reflectedLight.directDiffuse; reflectedLight.directDiffuse+=uSunCol*sh_*tr*diffuseColor.rgb*vec3(1.1,1.15,.45)*min(1.,.25+dot(dd,vec3(8.))); reflectedLight.directSpecular*=.35; }`});
    // trois niveaux de détail ; seul le plus léger projette les ombres, pour tous les arbres
    return [0, 1, 2].map(l => { const [gb, gl] = lighter(geo[t.n + '_b'], geo[t.n + '_l'], [1, .5, .24][l], [1, 3, 6][l]), o = {all: 0, own: 0, max}; o.M = [new T.InstancedMesh(gb, bark, max), new T.InstancedMesh(gl, leaf, max)]; o.M[1].instanceMatrix = o.M[0].instanceMatrix;
      for (const m of o.M) { m.frustumCulled = false; m.receiveShadow = true; m.castShadow = l === 2; m.count = 0; scene.add(m); if (l === 2) { m.onBeforeShadow = () => m.count = o.all; m.onAfterShadow = () => m.count = o.own; } } return o; }); });

  // --- rochers
  const rocks = [], rcells = new Map(); for (let j = -150; j < 150; j++) for (let i = -150; i < 150; i++) { const x = (i + hash(i + 51, j)) * 12.5, z = (j + hash(j, i + 87)) * 12.5, h = hAt(x, z), n = nAt(x, z), r = hash(i * 3 + 11, j * 9 + 2); if (h < -2.5) continue;
    const shore = h < 4 ? .16 : 0, sl = ss(.93, .72, n[1]) * .32, al = h > 280 ? .14 : 0; if (r > .022 + shore + sl + al || !clear(x, z) || f0(x, z)) continue; const big = hash(i, j + 501) ** 4, s = .35 + big * 3.4 + (shore + sl ? .3 : 0);
    const o = {x, z, y: h - s * .28, s, g: 1 + (r * 9973 | 0) % 3, a: hash(i, j) * 6.28, b: hash(j, i) * 6.28, r: s > .8 ? s * .72 : 0, top: 1}; rocks.push(o); const k = key(x, z); (rcells.get(k) || rcells.set(k, []).get(k)).push(o); if (o.r) put(Object.assign(o, {ty: 9})); }
  const rm = rockMat(tex), RM = [1, 2, 3].map(i => { const m = new T.InstancedMesh(geo['roche' + i], rm, 700); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; scene.add(m); return m; });

  const mx = new T.Matrix4(), qt = new T.Quaternion(), eu = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3(); let lx = 1e9, lz = 1e9;
  return {
    list, cells, key, near, thin() { for (const m of lawn) m.geometry.instanceCount = Math.floor(m.geometry.instanceCount * .55); },
    update(x, z) {
      if (Math.hypot(x - lx, z - lz) < 5) return; lx = x; lz = z; const R = U.uNear.value + 6, rc = [0, 0, 0], rr = Math.ceil(q.rocks / CS);
      // du plus proche au plus lointain, pour ne jamais sacrifier un arbre voisin
      const nr = []; for (let j = -Math.ceil(R / CS); j <= Math.ceil(R / CS); j++) for (let i = -Math.ceil(R / CS); i <= Math.ceil(R / CS); i++) for (const o of cells.get(key(x + i * CS, z + j * CS)) || []) { if (o.ty > 8) continue; const d = Math.hypot(o.x - x, o.z - z); if (d < R) nr.push([d, o]); }
      nr.sort((a, b) => b[0] - a[0]); for (const s of near) for (const o of s) o.all = o.own = 0; const put2 = (o, m) => { if (o.all < o.max) o.M[0].setMatrixAt(o.all++, m); };
      const mat = o => mx.compose(v.set(o.x, o.y, o.z), qt.setFromEuler(eu.set(0, o.a, 0)), sc.setScalar(o.s)), lod = d => d < q.near * .3 ? 0 : d < q.near * .62 ? 1 : 2; const far = [], close = []; for (const e of nr) (lod(e[0]) === 2 ? far : close).push(e);
      for (const [, o] of far) put2(near[o.ty][2], mat(o)); for (const s of near) s[2].own = s[2].all; for (const [d, o] of close) { const m = mat(o); put2(near[o.ty][lod(d)], m); put2(near[o.ty][2], m); } for (const s of near) { s[0].own = s[0].all; s[1].own = s[1].all; for (const o of s) { o.M[0].count = o.M[1].count = o.own; o.M[0].instanceMatrix.needsUpdate = true; } }
      for (let j = -rr; j <= rr; j++) for (let i = -rr; i <= rr; i++) for (const o of rcells.get(key(x + i * CS, z + j * CS)) || []) { const k = o.g - 1, d = Math.hypot(o.x - x, o.z - z), f = ss(q.rocks, q.rocks * .8, d / Math.min(1.6, .6 + o.s * .5)); if (rc[k] >= 700 || f <= 0) continue; mx.compose(v.set(o.x, o.y, o.z), qt.setFromEuler(eu.set(o.b * .15, o.a, o.b * .1)), sc.set(o.s * f, o.s * .8 * f, o.s * f)); RM[k].setMatrixAt(rc[k]++, mx); }
      RM.forEach((m, i) => { m.count = rc[i]; m.instanceMatrix.needsUpdate = true; });
    }
  };
}
let rmat; export function rockMat(tex) { return rmat ||= patch(new T.MeshStandardMaterial({map: tex.rock_c, normalMap: tex.rock_n, roughness: .95}), {f: 'diffuseColor.rgb=mix(diffuseColor.rgb*2.6,mix(vec3(.16,.16,.18),vec3(.40,.38,.34),smoothstep(.36,.64,textureLod(uNoise,vec2(vW.x+vW.z,vW.y*1.8)*.05,0.).g)),.5)*(.62+.8*textureLod(uNoise,vW.xz*.31+vW.y*.17,0.).b*textureLod(uNoise,vW.zy*.9+vW.x*.4,0.).g*1.6)*mix(vec3(1.),vec3(1.,.97,.92)*.8,.5); { float s=smoothstep(330.,400.,vW.y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.85,.92),s*.5); if(vW.y<1.2)diffuseColor.rgb*=.5; }'}); }
