// Sol (grilles emboîtées autour du joueur) et eau.
import * as T from 'three';
import {U, COMMON, patch, LAKE} from './shared.js';

function arrayTex(imgs, srgb, size) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d', {willReadFrequently: true}), d = new Uint8Array(size * size * 4 * imgs.length);
  imgs.forEach((im, i) => { g.drawImage(im, 0, 0, size, size); d.set(g.getImageData(0, 0, size, size).data, i * size * size * 4); });
  const t = new T.DataArrayTexture(d, size, size, imgs.length); t.format = T.RGBAFormat; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t;
}
export function makeTerrain(scene, tex, q) {
  const u = {uA: {value: arrayTex([tex.t_grass, tex.t_forest, tex.t_rock, tex.t_sand, tex.t_snow], true, q.tex)}, uB: {value: arrayTex([tex.n_forest, tex.n_forest, tex.n_rock, tex.n_sand, tex.n_snow], false, q.tex)}};
  const mat = patch(new T.MeshStandardMaterial({roughness: 1, metalness: 0, envMapIntensity: 1}), {u,
    vh: 'attribute float aCell;attribute float aHalf;',
    v: `{ vec2 c=floor(uCam.xz/(2.*aCell)+.5)*2.*aCell,p=position.xz+c; vec2 o=abs(p-uCam.xz); float a=smoothstep(.68,.92,max(o.x,o.y)/aHalf); vec2 f=fract(p/(2.*aCell)+.0001)*2.*aCell; f=step(.5*aCell,f)*aCell; p-=f*a; transformed=vec3(p.x,hAt(p),p.y); }`,
    fh: `uniform highp sampler2DArray uA,uB; vec3 tN_; float rg_;
      vec3 nm(vec3 t){ return t*2.-1.; }`,
    f: `{ vec2 p=vW.xz; vec4 ld=land(p); vec3 n=landN(ld); float ds=length(vW-uCam),h=vW.y;
      vec2 u1=p*.22,dx=dFdx(u1),dy=dFdy(u1); { float b0=.012/max(length(dx)+length(dy),1e-5); b0=max(b0,2.6); dx*=b0; dy*=b0; } vec4 nz=textureLod(uNoise,p/90.,0.); float r=nz.g; float big=textureLod(uNoise,p/900.,0.).r;
      float g=grassW(n,h,ld.z,p), rock=1.-smoothstep(.70,.84,n.y+(r-.5)*.16);
      float snow=smoothstep(330.,440.,h+(r-.5)*120.+(big-.5)*140.)*smoothstep(.60,.78,n.y+(r-.5)*.2);
      float sand=(1.-smoothstep(3.,5.5,h+(r-.5)*3.))*(1.-rock*.8); float lk=1.-smoothstep(0.,.7,h-${LAKE.y.toFixed(2)}+(r-.5)*.6); if(length(p-vec2(${LAKE.x}.,${LAKE.z}.))<215.)sand=max(sand,lk*(1.-rock));
      float pt=smoothstep(.12,.6,trail(p)+(r-.5)*.35); rock*=1.-pt; sand*=1.-pt*.6; snow*=1.-pt*.75; float fo=ld.z*smoothstep(.3,.65,r*.6+ld.z*.5)*(1.-sand);
      vec3 gt=grassTint(p); float bs=textureLod(uNoise,p*vec2(.13,.21)+r*.12,0.).g*.55+textureLod(uNoise,p.yx*vec2(.047,.071),0.).g*.45; bs=smoothstep(.38,.62,bs); vec3 c=textureGrad(uA,vec3(u1,0.),dx,dy).rgb*mix(vec3(1.),textureGrad(uA,vec3(u1*.13,0.),dx*.13,dy*.13).rgb*10.,.5)*gt; c=mix(c,mix(vec3(.068,.098,.030),vec3(.128,.158,.048),bs)*gt,.72); vec3 nn=nm(textureGrad(uB,vec3(u1*1.7,0.),dx*1.7,dy*1.7).xyz)*.7;
      vec3 dirt=textureGrad(uA,vec3(u1*.8,1.),dx*.8,dy*.8).rgb*mix(vec3(1.),textureGrad(uA,vec3(u1*.17,1.),dx*.17,dy*.17).rgb*7.5,.4);
      dirt=mix(dirt,vec3(dot(dirt,vec3(.3,.6,.1)))*vec3(1.15,1.,.78),.55); dirt=mix(dirt,mix(vec3(.105,.082,.055),vec3(.165,.132,.090),bs),.6); float bare=max(smoothstep(.66,.82,nz.r)*.18,pt*.94); c=mix(c,dirt,max(max(fo*.45,1.-g),bare));
      vec3 dn=vec3(nn.x,0.,nn.y);
      if(rock>.01||h>280.){ vec2 a=vW.zy*.11,b=vW.xy*.11,e=p*.11; vec3 w=pow(abs(n),vec3(3.)); w/=w.x+w.y+w.z; vec2 ax=dFdx(a),ay=dFdy(a),bx=dFdx(b),by=dFdy(b),ex=dFdx(e),ey=dFdy(e);
        vec3 k=textureGrad(uA,vec3(a,2.),ax,ay).rgb*w.x+textureGrad(uA,vec3(b,2.),bx,by).rgb*w.z+textureGrad(uA,vec3(e,2.),ex,ey).rgb*w.y;
        vec3 k2=textureGrad(uA,vec3(a*.12,2.),ax*.12,ay*.12).rgb*w.x+textureGrad(uA,vec3(b*.12,2.),bx*.12,by*.12).rgb*w.z+textureGrad(uA,vec3(e*.12,2.),ex*.12,ey*.12).rgb*w.y;
        vec3 k3=textureGrad(uA,vec3(a*.021,2.),ax*.021,ay*.021).rgb*w.x+textureGrad(uA,vec3(b*.021,2.),bx*.021,by*.021).rgb*w.z+textureGrad(uA,vec3(e*.021,2.),ex*.021,ey*.021).rgb*w.y; float fa=smoothstep(60.,420.,ds); k=mix(k*(.55+3.*k2.g),k2*(.45+3.6*k3.g),fa); k=mix(k,vec3(dot(k,vec3(.33)))*vec3(1.05,1.,.93),.45*smoothstep(60.,260.,h)); float st=textureLod(uNoise,vec2(h*.009+big*1.3,r*.5+big*2.),0.).r; k*=1.05+.3*st; { float kb=smoothstep(.36,.64,textureLod(uNoise,vec2(vW.x+vW.z,vW.y*2.2)*.018,0.).g); k=mix(k,mix(vec3(.105,.105,.118),vec3(.235,.222,.200),kb),.45); }
        vec3 q=nm(textureGrad(uB,vec3(a,2.),ax,ay).xyz)*w.x; vec3 q2=nm(textureGrad(uB,vec3(b,2.),bx,by).xyz)*w.z; vec3 q3=nm(textureGrad(uB,vec3(e,2.),ex,ey).xyz)*w.y; vec3 rn=vec3(0.,q.y,q.x)+vec3(q2.x,q2.y,0.)+vec3(q3.x,0.,q3.y);
        { vec3 m1=nm(textureGrad(uB,vec3(a*.12,2.),ax*.12,ay*.12).xyz)+nm(textureGrad(uB,vec3(a*.021,2.),ax*.021,ay*.021).xyz)*1.2,m2=nm(textureGrad(uB,vec3(b*.12,2.),bx*.12,by*.12).xyz)+nm(textureGrad(uB,vec3(b*.021,2.),bx*.021,by*.021).xyz)*1.2; rn=mix(rn,vec3(0.),fa)+(vec3(0.,m1.y,m1.x)*w.x+vec3(m2.x,m2.y,0.)*w.z)*1.1; } float rk=max(rock,smoothstep(280.,360.,h)*(1.-g)*.8*(1.-pt)); c=mix(c,k,rk); dn=mix(dn,rn*.8,rk); }
      if(sand>.01){ c=mix(c,mix(vec3(.52,.44,.315),textureGrad(uA,vec3(u1*.6,3.),dx*.6,dy*.6).rgb,.3)*(.8+.4*r)*mix(1.,.52,1.-smoothstep(.1,1.3,min(abs(h),abs(h-${LAKE.y.toFixed(2)})))),sand); vec3 q=nm(textureGrad(uB,vec3(u1*.6,3.),dx*.6,dy*.6).xyz); dn=mix(dn,vec3(q.x,0.,q.y)*.16+vec3(sin(dot(p,vec2(2.1,5.3))+r*14.)*.05,0.,0.),sand); }
      if(snow>.01){ c=mix(c,vec3(.80,.85,.92),snow); vec3 q=nm(textureGrad(uB,vec3(u1*.4,4.),dx*.4,dy*.4).xyz); dn=mix(dn,vec3(q.x,0.,q.y)*.7,snow); }
      c*=mix(1.,.8,ld.z*smoothstep(uNear*.6,uNear*1.3,ds)*(1.-sand)); tN_=normalize(n+dn*mix(1.,.8,smoothstep(300.,1800.,ds))); rg_=mix(.95,.5,snow*.6); diffuseColor.rgb=c*mix(.45,1.,ld.w); }`,
    n: 'normal=normalize((viewMatrix*vec4(tN_,0.)).xyz); roughnessFactor=rg_;'
  });
  const n = q.grid, pos = [], cell = [], half = [], idx = [];
  for (let l = 0; l < 7; l++) { const c = 2 ** l * (128 / n), o = pos.length / 3, w = n + 1, hole = l ? n / 4 - 2 : 0;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { pos.push((i - n / 2) * c, 0, (j - n / 2) * c); cell.push(c); half.push(n / 2 * c); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { if (l && Math.abs(i + .5 - n / 2) < hole && Math.abs(j + .5 - n / 2) < hole) continue; const a = o + j * w + i; idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('aCell', new T.Float32BufferAttribute(cell, 1)); g.setAttribute('aHalf', new T.Float32BufferAttribute(half, 1)); g.setIndex(idx);
  const m = new T.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; m.renderOrder = 3; scene.add(m); return m;
}

export function makeWater(scene, q) {
  const mk = (level, lake) => new T.ShaderMaterial({transparent: true, depthWrite: true, uniforms: {...U, uLevel: {value: level}}, defines: {MARCH: q.march, LAKE: lake ? 1 : 0},
    vertexShader: `varying vec3 vP; ${COMMON} uniform float uLevel;
      void main(){ vec3 p=position; p.xz+=LAKE==1?vec2(${LAKE.x}.,${LAKE.z}.):floor(uCam.xz/4.)*4.; p.y=uLevel; if(LAKE==0){ float d=length(p.xz-uCam.xz),k=smoothstep(500.,40.,d)*smoothstep(-.3,-7.,hAt(p.xz)); p.y+=k*(.30*sin(dot(p.xz,vec2(.11,.07))+uTime*.9)+.20*sin(dot(p.xz,vec2(-.09,.17))+uTime*1.2)+.10*sin(dot(p.xz,vec2(.31,.13))-uTime*1.7)); }
        vP=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `varying vec3 vP; uniform float uLevel; uniform sampler2D uWaves; ${COMMON}
      vec3 wn(vec2 p,float s){ return (texture(uWaves,p*s).xyz*2.-1.); }
      void main(){ vec3 V=vP-uCam; float ds=length(V); V/=ds; vec2 p=vP.xz; float dep=uLevel-hAt(p); if(dep<-.6)discard; float amp=LAKE==1?.35:1.;
        float t=uTime; vec3 n=wn(p+vec2(t*1.1,t*.6),.021)*1.0+wn(p-vec2(t*.7,-t*1.),.057)*.8+wn(p.yx+vec2(t*.6,t*.5),.17)*.5*smoothstep(160.,10.,ds)+wn(p+vec2(-t*2.5,t),.0042)*1.1;
        float k=.16*amp*mix(1.,.35,smoothstep(100.,2500.,ds))*mix(.4,1.,smoothstep(0.,3.,dep)); vec3 N=normalize(vec3(n.x*k,1.,n.y*k)); float nv=max(dot(-V,N),0.02),F=.02+.98*pow(1.-nv,5.);
        vec3 R=reflect(V,N); R.y=abs(R.y)+.005; R=normalize(R); vec3 rf=textureLod(uEnv,vec2(atan(R.z,R.x)*.15915494+.5,asin(R.y)*.31830989+.5),0.).rgb; float sh=shadeAt(vP);
        #if MARCH > 0
        { float s=6.+ds*.02; bool hit=false; vec3 q; for(int i=0;i<MARCH;i++){ q=vP+R*s; if(q.y>930.)break; if(hAt(q.xz)>q.y){hit=true;break;} s*=1.33; } if(hit&&hAt(q.xz)>uLevel+.3){ vec4 l=land(q.xz); vec3 g=landN(l); vec3 a=mix(mix(vec3(.10,.095,.085),vec3(.075,.095,.03),smoothstep(.7,.85,g.y)),vec3(.03,.045,.016),l.z); a=mix(a,vec3(.75,.8,.88),smoothstep(360.,430.,q.y)*smoothstep(.6,.8,g.y)); vec3 c=a*(uSunCol*max(dot(g,uLightDir),0.)*texture(uShade,q.xz/4096.+.5).r*.318+uAmb); rf=fogit(c,q); } }
        #endif
        vec3 L=uSunCol*max(uLightDir.y,.04)*sh*.318+uAmb*.8; vec3 ab=exp(-max(dep,0.)*(LAKE==1?vec3(.75,.33,.40):vec3(.55,.19,.15))); vec3 body=L*mix(LAKE==1?vec3(.010,.032,.030):vec3(.006,.040,.062),LAKE==1?vec3(.05,.09,.07):vec3(.09,.27,.26),ab.g*ab.g);
        body+=uSunCol*sh*vec3(.0,.012,.011)*pow(max(dot(V,vec3(uLightDir.x,0.,uLightDir.z)),0.),3.)*smoothstep(.0,.3,n.x*.3+.1);
        vec3 Hh=normalize(uLightDir-V); float rr=mix(420.,90.,smoothstep(50.,2500.,ds)); vec3 sp=uSunCol*sh*pow(max(dot(N,Hh),0.),rr)*rr*.028;
        float al=1.-ab.g; vec3 c=mix(body,rf,F)+sp*mix(.3,1.,F); al=clamp(max(al,F)+dot(sp,vec3(.33)),0.,1.);
        float nz=texture(uNoise,p*.05+t*.012).b*.6+texture(uNoise,p*.19-t*.02).b*.4; float lap=sin(dep*2.4+t*.9+nz*3.); float fm=LAKE==1?smoothstep(.16,.0,dep)*.3:smoothstep(.62,.95,nz+.45*smoothstep(2.6,0.,dep)*lap+smoothstep(.42,.0,dep)*.30)*smoothstep(3.2,.5,dep)*(.25+.75*smoothstep(.38,.62,texture(uNoise,p*.43+vec2(t*.03,-t*.02)).b*.6+texture(uNoise,p*1.3).g*.4))*.8;
        if(LAKE==0)fm+=smoothstep(.80,.93,nz)*smoothstep(.6,1.6,n.y+n.x)*.25*smoothstep(4.,14.,dep)*smoothstep(700.,100.,ds);
        c=mix(c,(uSunCol*max(uLightDir.y,.05)*sh*.318+uAmb)*.85,clamp(fm,0.,1.)); al=max(al,clamp(fm,0.,1.)); al*=smoothstep(-.05,.12,dep+(vP.y-uLevel)*.3+.05);
        gl_FragColor=vec4(fogit(c,vP),al); }`});
  const pos = [], idx = [], A = 128, B = 110; for (let j = 0; j <= B; j++) { const r = j / B * 60 + 11000 * (j / B) ** 5; for (let i = 0; i <= A; i++) { const a = i / A * Math.PI * 2; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); } }
  for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i; idx.push(a, a + 1, a + A + 1, a + 1, a + A + 2, a + A + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const sea = new T.Mesh(g, mk(0, false)), lg = new T.CircleGeometry(LAKE.r, 48); lg.rotateX(-Math.PI / 2); const lake = new T.Mesh(lg, mk(LAKE.y, true));
  for (const m of [sea, lake]) { m.frustumCulled = false; m.renderOrder = 10; scene.add(m); } return {sea, lake};
}
