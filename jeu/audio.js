// Ambiance : nature enregistrée le jour, vent, vagues, grillons, pas et feu synthétisés.
let ac, out, amb, wind, windF, sea, cric, fire, on = true, nb;
const loop = (type, f, q) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(out); s.start(0, Math.random() * 2); return [g, b]; };
export const Audio = {
  get on() { return on; },
  toggle(v = !on) { on = v; if (out) out.gain.setTargetAtTime(on ? .9 : 0, ac.currentTime, .1); },
  init() {
    if (ac) { ac.resume?.().catch(() => {}); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = on ? .9 : 0; const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination);
      nb = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      [wind, windF] = loop('bandpass', 320, .6); [sea] = loop('lowpass', 520, .3); [fire] = loop('bandpass', 900, .4); cric = ac.createGain(); cric.gain.value = 0; cric.connect(out);
      for (const f of [4100, 4650]) { const o = ac.createOscillator(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); o.frequency.value = f; g.gain.value = 0; l.type = 'square'; l.frequency.value = f / 330; lg.gain.value = .008; l.connect(lg); lg.connect(g.gain); o.connect(g); g.connect(cric); o.start(); l.start(); }
      fetch('assets/ambience.mp3').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => { const s = ac.createBufferSource(); s.buffer = b; s.loop = true; amb = ac.createGain(); amb.gain.value = 0; s.connect(amb); amb.connect(out); s.start(); }).catch(() => {});
    } catch (e) { ac = null; }
  },
  update({t, night, alt, speed, shore, fireD, land}) {
    if (!ac) return; const n = ac.currentTime, set = (g, v) => g && g.gain.setTargetAtTime(v, n, .25);
    set(amb, .55 * (1 - night) * land * Math.max(.15, 1 - alt / 420)); set(cric, night * land * Math.max(0, 1 - alt / 250) * .8);
    set(wind, .03 + Math.min(.32, alt / 2600 + speed * speed * .0006) * (.8 + .3 * Math.sin(t * .6) * Math.sin(t * .23))); windF.frequency.setTargetAtTime(260 + speed * 22 + 90 * Math.sin(t * .4), n, .3);
    set(sea, shore * .34 * (.55 + .45 * Math.sin(t * .75) ** 2)); set(fire, Math.max(0, 1 - fireD / 18) * .07 * (Math.random() < .25 ? 2.2 : .8));
  },
  burst(f, q, vol, dur, type = 'bandpass', f2) { if (!ac || !on) return; const t = ac.currentTime, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; b.type = type; b.frequency.value = f; if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + dur); b.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * 3); s.stop(t + dur + .02); },
  step(k, v) { const r = .85 + Math.random() * .3; if (k === 'eau') this.burst(900 * r, .7, .16 * v, .28, 'bandpass', 400); else if (k === 'bois') { this.burst(190 * r, 3, .7 * v, .11); this.burst(900, 1, .05, .04); } else if (k === 'roche') this.burst(1500 * r, .9, .11 * v, .08); else if (k === 'neige') this.burst(2600 * r, .8, .12 * v, .2, 'bandpass', 1200); else if (k === 'sable') this.burst(1300 * r, .5, .07 * v, .16); else this.burst(700 * r, .6, .13 * v, .14); },
  note(fs, gap = .16, dur = 2.6, vol = .09) { if (!ac || !on) return; fs.forEach((f, i) => { const t = ac.currentTime + i * gap; for (const [m, v] of [[1, 1], [2, .3], [3.01, .1]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + dur / m); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur); } }); }
};
