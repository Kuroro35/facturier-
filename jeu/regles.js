// Règles du combat, sans affichage : chaque action rend la liste de ce qui s'est passé.
import {SPECIES, TYPES, FX, affinity, movesOf, stats, xpFor} from './bestiaire.js';
export const LUTTE = {name: 'Lutte', type: null, pow: 35, acc: 100, pp: 1, free: 1};
export const fighter = (b, wild) => ({b, s: SPECIES[b.id], st: stats(b), m: movesOf(SPECIES[b.id], b.lv), mod: {atk: 0, def: 0, vit: 0, pre: 0}, sleep: b.st === 'sommeil' ? 2 : 0, wild, get name() { return this.s.name + (this.wild ? ' sauvage' : ''); }});
const K = n => n >= 0 ? (2 + n) / 2 : 2 / (2 - n), clampMod = v => Math.max(-4, Math.min(4, v));
export const speed = f => f.st.vit * K(f.mod.vit) * (f.b.st === 'paralysie' ? .5 : 1);
export const usable = f => f.m.map((m, i) => ({m, i})).filter(o => f.b.pp[o.i] > 0);
export function damage(a, d, m, r = Math.random) { const crit = r() < .06, eff = affinity(m.type, d.s.types), stab = m.type && a.s.types.includes(m.type) ? 1.25 : 1; return {crit, eff, n: Math.max(1, Math.floor((((2 * a.b.lv / 5 + 2) * m.pow * a.st.atk * K(a.mod.atk) / (d.st.def * K(d.mod.def))) / 50 + 2) * stab * eff * (crit ? 1.5 : 1) * (a.b.st === 'brulure' ? .75 : 1) * (.88 + r() * .12) * .92))}; }
export function act(a, d, i, r = Math.random) {
  const ev = [], say = t => ev.push({t: 'msg', m: t}), b = a.b;
  if (b.st === 'sommeil') { if (a.sleep-- > 0) { say(`${a.name} dort à poings fermés.`); return ev; } b.st = null; ev.push({t: 'st', f: a}); say(`${a.name} se réveille !`); }
  if (b.st === 'paralysie' && r() < .25) { say(`${a.name} est paralysé et ne peut pas attaquer !`); return ev; }
  const m = i < 0 ? LUTTE : a.m[i]; if (i >= 0) b.pp[i]--; say(`${a.name} utilise ${m.name} !`); if (r() * 100 > m.acc * K(a.mod.pre)) { ev.push({t: 'miss', a, d, m}); say('Mais ça rate !'); return ev; }
  if (m.pow) { const x = damage(a, d, m, r); d.b.pv = Math.max(0, d.b.pv - x.n); ev.push({t: 'hit', a, d, m, n: x.n, eff: x.eff, crit: x.crit, pv: d.b.pv}); if (x.crit) say('Coup critique !'); if (x.eff > 1) say("C'est super efficace !"); if (x.eff < 1) say("Ce n'est pas très efficace…"); if (d.b.pv <= 0) { ev.push({t: 'ko', f: d}); say(`${d.name} est K.O. !`); } else if (d.b.st === 'sommeil' && r() < .5) d.sleep = 0; return ev; }
  ev.push({t: 'cast', a, d, m}); const fx = m.fx, mod = (f, k, v, up) => { const o = f.mod[k]; f.mod[k] = clampMod(o + v); say(f.mod[k] === o ? 'Mais rien ne change.' : up); };
  if (FX[fx]) { if (d.b.st) say('Mais ça ne prend pas.'); else { d.b.st = fx; if (fx === 'sommeil') d.sleep = 1 + (r() * 2 | 0); ev.push({t: 'st', f: d}); say(`${d.name} ${FX[fx]} !`); } }
  else if (fx === 'soin') { const n = Math.min(a.st.pv - b.pv, Math.ceil(a.st.pv * .4)); b.pv += n; ev.push({t: 'heal', f: a, n, pv: b.pv}); say(n ? `${a.name} reprend des forces.` : 'Mais rien ne change.'); }
  else if (fx === 'attaque') mod(d, 'atk', -1, `L'attaque de ${d.name} baisse !`); else if (fx === 'defenseneg') mod(d, 'def', -1, `La défense de ${d.name} baisse !`); else if (fx === 'vitesseneg') mod(d, 'vit', -1, `La vitesse de ${d.name} baisse !`); else if (fx === 'precision') mod(d, 'pre', -1, `${d.name} n'y voit plus clair !`); else if (fx === 'defense') mod(a, 'def', 1, `La défense de ${a.name} monte !`); else if (fx === 'vitesse') mod(a, 'vit', 1, `La vitesse de ${a.name} monte !`);
  return ev;
}
export function endTurn(f) { const ev = [], b = f.b; if (b.pv > 0 && (b.st === 'brulure' || b.st === 'poison')) { const n = Math.max(1, Math.floor(f.st.pv / 12)); b.pv = Math.max(0, b.pv - n); ev.push({t: 'hurt', f, n, pv: b.pv}, {t: 'msg', m: b.st === 'poison' ? `${f.name} souffre du poison.` : `${f.name} souffre de sa brûlure.`}); if (b.pv <= 0) ev.push({t: 'ko', f}, {t: 'msg', m: `${f.name} est K.O. !`}); } return ev; }
export function choose(a, d, clever, r = Math.random) { const u = usable(a); if (!u.length) return -1; let best = -1, bs = -1; for (const {m, i} of u) { let s = m.pow ? m.pow * affinity(m.type, d.s.types) * (a.s.types.includes(m.type) ? 1.25 : 1) * m.acc / 100 : FX[m.fx] ? d.b.st ? 0 : 62 : m.fx === 'soin' ? a.b.pv < a.st.pv * .45 ? 110 : 0 : 42; s *= clever ? .75 + r() * .5 : .25 + r(); if (s > bs) { bs = s; best = i; } } return best; }
const total = s => s.base.pv + s.base.atk + s.base.def + s.base.vit;
export const xpGain = (f, trainer) => Math.round(total(f.s) * 1.38 * f.b.lv / 14 * (trainer ? 1.5 : 1));
// Ajoute l'expérience et rend les niveaux gagnés
export function addXp(b, n) { const up = []; b.xp += n; while (b.lv < 100 && b.xp >= xpFor(b.lv + 1)) { const o = stats(b).pv, was = movesOf(SPECIES[b.id], b.lv).map(m => m.name); b.lv++; if (b.pv > 0) b.pv += stats(b).pv - o; const mv = movesOf(SPECIES[b.id], b.lv), nw = mv.filter(m => !was.includes(m.name)); if (nw.length) b.pp = mv.map(m => m.pp); up.push({lv: b.lv, nw: nw.map(m => m.name)}); } return up; }
export const canEvolve = b => { const s = SPECIES[b.id]; return s.evo !== null && b.lv >= s.evoLv; };
export function evolve(b) { const o = stats(b).pv, r = b.pv / o; b.id = SPECIES[b.id].evo; b.pv = Math.max(b.pv > 0 ? 1 : 0, Math.round(stats(b).pv * r)); b.pp = movesOf(SPECIES[b.id], b.lv).map(m => m.pp); }
export const fullHeal = b => { b.pv = stats(b).pv; b.st = null; b.pp = movesOf(SPECIES[b.id], b.lv).map(m => m.pp); };
// Chance de capture : rareté, PV restants, état, éclat, qualité du tir (0 touché, 1 bien, 2 parfait)
export function chance(b, gem, q) { const s = SPECIES[b.id], base = s.legend ? .09 : [.52, .4, .28][s.rare - 1] - s.stage * .07, hp = b.pv / stats(b).pv; return Math.min(.98, Math.max(.02, base * (1 + 1.5 * (1 - hp)) * (b.st ? 1.35 : 1) * gem * [.65, 1.05, 1.65][q] * (1 - Math.min(.35, b.lv * .006)))); }
export const NAMES = Object.fromEntries(SPECIES.map(s => [s.name, s.id])), typeOf = t => TYPES[t];
