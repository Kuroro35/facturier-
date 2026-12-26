// Ciel : diffusion atmosphérique (Rayleigh, Mie, ozone), nuages volumétriques, astres, aurore.
import * as T from 'three';
import {U, COMMON, fsm, pass} from './shared.js';
const E = 11; // éclairement solaire hors atmosphère
const ATMO = /* glsl */`
vec3 dens(float h){ return vec3(exp(-h/8.),exp(-h/1.2),max(0.,1.-abs(h-25.)/15.)); }
const vec3 BR=vec3(5.8e-3,13.5e-3,33.1e-3), BO=vec3(.65e-3,1.88e-3,.085e-3); const float BM=4.4e-3;
float exitR(vec3 o,vec3 d,float R){ float b=dot(o,d),c=dot(o,o)-R*R; return -b+sqrt(max(0.,b*b-c)); }
bool hitE(vec3 o,vec3 d){ float b=dot(o,d); return b<0.&&b*b-dot(o,o)+6370.*6370.>0.; }
vec3 atmo(vec3 d,vec3 s){ d.y=abs(d.y)+.004; d=normalize(d); vec3 o=vec3(0,6371.1,0); float L=exitR(o,d,6431.),mu=dot(d,s); vec3 dp=vec3(0),R=vec3(0),M=vec3(0); float pt=0.;
  for(int i=0;i<18;i++){ float t=pow((float(i)+1.)/18.,2.)*L,dt=t-pt; vec3 p=o+d*(pt+dt*.5); pt=t; vec3 q=dens(length(p)-6371.)*dt; dp+=q;
    if(hitE(p,s))continue; float l=exitR(p,s,6431.),pl=0.; vec3 ld=vec3(0); for(int j=0;j<5;j++){ float tl=pow((float(j)+1.)/5.,2.)*l; ld+=dens(length(p+s*(pl+tl)*.5)-6371.)*(tl-pl); pl=tl; }
    vec3 a=dp+ld,tr=exp(-(BR*a.x+BM*a.y+BO*a.z)); R+=tr*q.x; M+=tr*q.y; }
  float g=.8,pr=.0596831*(1.+mu*mu),pm=.1193662*(1.-g*g)*(1.+mu*mu)/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));
  return ${E.toFixed(1)}*(BR*R*(pr+.035)+BM*.9*M*(pm+.02)); }`;
const CLOUDS = /* glsl */`
float cden(vec3 p){ float h=(p.y-1100.)/950.; if(h<0.||h>1.)return 0.; vec2 q=p.xz+uWind; float c=textureLod(uNoise,q/15000.,0.).r;
  float b=smoothstep(.98-uCloud,1.38-uCloud,c); if(b<=0.)return 0.; float d=b*smoothstep(0.,.1,h)*(1.-smoothstep(.35,1.,h/(.25+.75*b)));
  float e=textureLod(uNoise,(q*1.05+vec2(p.y*.8,p.y*.5))/2600.,0.).b*.62+textureLod(uNoise,(q.yx+vec2(p.y*1.1,-p.y*.7))/760.,0.).b*.38;
  return clamp(d-(1.-e)*.62*(1.-d*.45),0.,1.); }
vec4 clouds(vec3 d,vec3 cam,int N,float j){ if(d.y<.012)return vec4(0,0,0,1); float t0=(1100.-cam.y)/d.y,t1=min((2050.-cam.y)/d.y,t0+4800.); if(t0>60000.)return vec4(0,0,0,1);
  float dt=(t1-t0)/float(N),T=1.; vec3 c=vec3(0); float mu=dot(d,uLightDir),ph=mix(.55+.45*mu*mu,2.6*pow(max(0.,mu),14.)+.5,.5); vec3 amb=uAmb*.55;
  for(int i=0;i<N;i++){ vec3 p=cam+d*(t0+dt*(float(i)+j)); float e=cden(p); if(e>.004){ float l=cden(p+uLightDir*110.)*110.+cden(p+uLightDir*330.)*260.; float h=(p.y-1100.)/950.;
      float s=exp(-l*.011)*.75+exp(-l*.0025)*.25; float pw=1.-.65*exp(-e*9.); vec3 k=uSunCol*.30*s*ph*pw+amb*(.45+.55*h); float a=exp(-e*dt*.011); c+=T*k*(1.-a); T*=a; if(T<.02)break; } }
  float f=exp(-t0/17000.); vec3 s=skyAt(normalize(vec3(d.x,d.y+.03,d.z))); return vec4(mix(s*(1.-T),c,f),T); }`;
const NIGHT = /* glsl */`
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
vec3 stars(vec3 d){ vec3 q=d*210.,i=floor(q),f=fract(q)-.5; float h=h31(i),s=step(.985,h)*smoothstep(.32,.0,length(f+(h31(i+7.)-.5)*.4)); float b=pow(h31(i+3.),6.)*3.+.15;
  float mw=pow(max(0.,1.-abs(dot(d,normalize(vec3(.5,.35,-.8))))*2.6),2.)*textureLod(uNoise,d.xz*.7+d.y*.4,0.).r; return s*b*mix(vec3(.7,.8,1.2),vec3(1.2,1.,.8),h31(i+5.))*.5+mw*vec3(.018,.02,.032); }
vec3 aurora(vec3 d){ vec3 c=vec3(0); if(d.y<.05)return c; for(int i=0;i<18;i++){ float h=1.+float(i)*.055; vec2 p=d.xz/(d.y+.12)*h*.16+uTime*.0009; float n=textureLod(uNoise,p,0.).r; float r=exp(-pow(abs(n-.5+.03*sin(p.x*30.+uTime*.1))*24.,2.)); c+=r*mix(vec3(.05,.9,.4),vec3(.45,.15,.8),float(i)/17.)*exp(-float(i)*.11); } return c*.05*smoothstep(.05,.3,d.y); }`;

export function makeSky(renderer, scene) {
  const half = {type: T.HalfFloatType, depthBuffer: false, generateMipmaps: false};
  const skyRT = new T.WebGLRenderTarget(256, 128, {...half, wrapS: T.RepeatWrapping}), envRT = new T.WebGLRenderTarget(768, 384, {...half, wrapS: T.RepeatWrapping});
  const shadeRT = new T.WebGLRenderTarget(1024, 1024, {depthBuffer: false});
  envRT.texture.mapping = T.EquirectangularReflectionMapping;
  U.uSky.value = skyRT.texture; U.uShade.value = shadeRT.texture; U.uEnv.value = envRT.texture;
  const mSky = fsm(`varying vec2 vUv; uniform vec3 uSunDir; uniform float uNight; ${ATMO}
    void main(){ float a=(vUv.x-.5)*6.2831853,y=vUv.y*2.-1.; y=sign(y)*y*y; float r=sqrt(1.-y*y); vec3 d=vec3(cos(a)*r,y,sin(a)*r);
      vec3 c=atmo(d,uSunDir)+vec3(.0016,.0030,.0068)*(1.+1.2*exp(-abs(y)*5.))*uNight; gl_FragColor=vec4(c,1.); }`, U);
  // Environnement avec nuages : sert aux reflets et à la lumière ambiante
  const mEnv = fsm(`varying vec2 vUv; ${COMMON} ${CLOUDS}
    void main(){ float a=(vUv.x-.5)*6.2831853,b=(vUv.y-.5)*3.14159265; vec3 d=vec3(cos(a)*cos(b),sin(b),sin(a)*cos(b)); vec3 c=skyAt(vec3(d.x,abs(d.y),d.z));
      if(d.y>0.){ vec4 k=clouds(d,vec3(uCam.x,60.,uCam.z),10,.5); c=c*k.a+k.rgb; } else c=mix(c,(uSunCol*max(uLightDir.y,0.)+uAmb*3.)*vec3(.028,.030,.018),smoothstep(0.,.12,-d.y)); gl_FragColor=vec4(c,1.); }`, U);
  const mShade = fsm(`varying vec2 vUv; ${COMMON}
    void main(){ vec2 p=(vUv-.5)*4096.; float h=max(hAt(p),0.)+1.5,s=1.,t=7.; vec3 L=uLightDir; for(int i=0;i<52;i++){ vec3 q=vec3(p.x,h,p.y)+L*t; if(q.y>930.)break; s=min(s,.5+(q.y-hAt(q.xz))*16./t); if(s<=0.)break; t*=1.105; t+=2.; }
      gl_FragColor=vec4(vec3(clamp(s,0.,1.)),1.); }`, U);
  const dome = new T.Mesh(new T.SphereGeometry(1, 48, 32), new T.ShaderMaterial({side: T.BackSide, depthWrite: false, depthTest: true, uniforms: {...U, uSteps: {value: 16}, uMoon: {value: new T.Vector3()}},
    vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 vD; uniform int uSteps; uniform vec3 uMoon; uniform float uAurora; ${COMMON} ${CLOUDS} ${NIGHT}
    void main(){ vec3 d=normalize(vD); vec3 c=skyAt(d); float mu=dot(d,uSunDir);
      if(uNight>.01){ c+=(stars(d)+aurora(d)*uAurora)*uNight*smoothstep(-.02,.25,d.y); }
      float m=dot(d,uMoon); if(m>.99985){ vec3 x=normalize(cross(vec3(0,1,0),uMoon)),y=cross(uMoon,x); vec2 q=vec2(dot(d,x),dot(d,y))*58.; float e=smoothstep(1.,.93,length(q)); c+=e*vec3(.9,.92,1.)*(.35+.65*textureLod(uNoise,q*.22,0.).r)*1.1*(.15+.85*uNight); } c+=vec3(.05,.06,.09)*pow(max(m,0.),900.)*uNight;
      c+=uSunCol*(smoothstep(.99994,.99997,mu)*60.+.10*pow(max(mu,0.),1800.))*step(0.,d.y);
      if(d.y>0.){ vec4 k; if(uSteps>0)k=clouds(d,uCam,uSteps,.33+.34*dith(gl_FragCoord.xy)); else { vec3 e=textureLod(uEnv,vec2(atan(d.z,d.x)*.15915494+.5,asin(d.y)*.31830989+.5),0.).rgb; k=vec4(max(e-skyAt(d),0.),clamp(1.-dot(max(e-skyAt(d),0.),vec3(1.)),0.,1.)); } c=c*k.a+k.rgb; }
      gl_FragColor=vec4(min(c,vec3(60.)),1.); }`}));
  dome.frustumCulled = false; dome.renderOrder = 5; scene.add(dome);
  const pm = new T.PMREMGenerator(renderer); let env = null, last = new T.Vector3(), lastEnv = -99, lastPM = -99, first = true;

  // Même transmittance que le shader, côté CPU, pour la couleur du soleil
  const trans = y => { const s = Math.max(y, -.06), o = 6371.1, b = o * s, L = -b + Math.sqrt(b * b - o * o + 6431 ** 2), d = [0, 0, 0]; let pt = 0;
    for (let i = 0; i < 24; i++) { const t = ((i + 1) / 24) ** 2 * L, m = (t + pt) / 2, h = Math.max(0, Math.sqrt(o * o + m * m + 2 * o * m * s) - 6371), dt = t - pt; pt = t; d[0] += Math.exp(-h / 8) * dt; d[1] += Math.exp(-h / 1.2) * dt; d[2] += Math.max(0, 1 - Math.abs(h - 25) / 15) * dt; }
    return [[5.8e-3, .65e-3], [13.5e-3, 1.88e-3], [33.1e-3, .085e-3]].map(([r, z]) => Math.exp(-(r * d[0] + 4.4e-3 * d[1] + z * d[2]))); };
  const clampS = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const sun = new T.DirectionalLight(0xffffff, 1); sun.castShadow = true; scene.add(sun, sun.target);
  return {
    sun, dome, exposure: 1,
    update(hour, now, force) {
      const a = (hour - 6) / 24 * Math.PI * 2, S = U.uSunDir.value.set(Math.cos(a), Math.sin(a) * .82, Math.sin(a) * .42 + .1).normalize(), y = S.y;
      const night = 1 - clampS(-.16, .02, y); U.uNight.value = night;
      const M = dome.material.uniforms.uMoon.value.set(-Math.cos(a) * .8 + .25, Math.max(.32, -Math.sin(a) * .8), .45).normalize();
      const day = y > -.035, L = U.uLightDir.value.copy(day ? S : M); if (day && L.y < .03) { L.y = .03; L.normalize(); }
      if (day) { const t = trans(y), k = E * clampS(-.035, .05, y); U.uSunCol.value.setRGB(t[0] * k, t[1] * k, t[2] * k); }
      else { const k = .085 * clampS(-.035, -.13, y); U.uSunCol.value.setRGB(.62 * k, .78 * k, 1.1 * k); }
      const d = clampS(-.07, .35, y), tw = clampS(-.2, .02, y) * (1 - clampS(.05, .4, y));
      U.uAmb.value.setRGB(.0024 + .40 * d + .028 * tw, .0040 + .53 * d + .024 * tw, .0088 + .80 * d + .040 * tw);
      sun.color.copy(U.uSunCol.value); const mx = Math.max(sun.color.r, sun.color.g, sun.color.b, 1e-4); sun.color.multiplyScalar(1 / mx); sun.intensity = mx;
      this.exposure = 10 + (.98 - 10) * clampS(-.17, .16, y); this.night = night; this.sunY = y;
      if (force || first || last.angleTo(S) > .004) { pass(renderer, mSky, skyRT); pass(renderer, mShade, shadeRT); last.copy(S); }
      if (force || first || now - lastEnv > .6) { pass(renderer, mEnv, envRT); lastEnv = now; }
      if (force || first || now - lastPM > 7) { const e = pm.fromEquirectangular(envRT.texture, env); env = e; scene.environment = e.texture; lastPM = now; }
      first = false;
    }
  };
}
