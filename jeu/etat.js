// État de l'aventure, attentes liées au temps du jeu, dialogues.
import {SPECIES, FAMILIES, TYPES, movesOf, stats} from './bestiaire.js';
export const $ = id => document.getElementById(id);
const base = () => ({team: [], box: [], seen: new Set(), got: new Set(), bag: {eclat: 0, vif: 0, astral: 0, baume: 0, grand: 0, plume: 0}, money: 0, q: {}, beat: new Set(), leg: new Set(), cnt: {}, home: 'port', regen: 0});
export const A = base();
// Sauvegardes d'avant le panthéon : chaque ancienne lignée devient la plus proche des nouvelles
const OLD = 'Phénix|Jörmungandr|Rhiannon|Raijū|Grian|Banshee|Bacab|Jötunn|Méduse|Áed|Baldr|Cerbère|Baku|Tlalocan|Garuda|Ryū|Atlas|Indra|Ixla|Pauahtun|Niflheim|Yum Kaax|Vucub Caquix|Apsara|Arawn|Selkie|Cipactli|Fomor|Yggdrasil|Perséphone|Fenrir|Kappa|Muspelheim|Sphinx|Minotaure|Sleipnir|Ah Muzen Cab|Méduse|Anubis|Kitsune|Valhalla|Pan|Morrigan|Ammit|Yuki-onna|Osiris|Khonsou|Zéphyros|Xolotl|Amaterasu|Midir|Quetzalcóatl|Ouranos|Pontos|Chronos|Chaos'.split('|'), LEG0 = {'Aubelion': 'Ouranos', 'Horakhty': 'Ouranos', 'Océanthe': 'Pontos', 'Léviathan': 'Pontos', 'Fulgurâne': 'Chronos', 'Sleipnir': 'Chronos', 'Zénithal': 'Chaos', 'Tiamat': 'Chaos'};
const newId = id => { const f = id < 156 ? id / 3 | 0 : id - 104, F = FAMILIES.find(F => F.at(-1).name === OLD[f]); return id >= 0 && F ? F[id >= 156 ? F.length - 1 : Math.min(id % 3, F.length - 1)].id : -1; };
export function loadA(d) { Object.assign(A, base()); if (!d) return; if (d.v !== 3) d = {...d, team: (d.team || []).map(b => ({...b, id: newId(b?.id)})), box: (d.box || []).map(b => ({...b, id: newId(b?.id)})), seen: (d.seen || []).map(newId).filter(i => i >= 0), got: (d.got || []).map(newId).filter(i => i >= 0), leg: (d.leg || []).map(n => LEG0[n] || n)}; for (const k of ['money', 'q', 'cnt', 'home']) if (d[k] !== undefined) A[k] = d[k]; Object.assign(A.bag, d.bag); for (const k of ['seen', 'got', 'beat', 'leg']) A[k] = new Set(d[k] || []); const ok = b => { const s = SPECIES[b?.id]; if (!s || !(b.lv > 0)) return false; const n = movesOf(s, b.lv).length; if (!Array.isArray(b.pp) || b.pp.length !== n) b.pp = movesOf(s, b.lv).map(m => m.pp); b.pv = Math.min(b.pv, stats(b).pv); return true; }; A.team = (d.team || []).filter(ok).slice(0, 6); A.box = (d.box || []).filter(ok); }
export const dumpA = () => ({v: 3, team: A.team, box: A.box, seen: [...A.seen], got: [...A.got], beat: [...A.beat], leg: [...A.leg], bag: A.bag, money: A.money, q: A.q, cnt: A.cnt, home: A.home});
export const bump = (k, s) => { for (const n of [k, ...s.types.map(t => k + ':' + t)]) A.cnt[n] = (A.cnt[n] || 0) + 1; };
export const alive = () => A.team.filter(b => b.pv > 0);
export const chip = t => `<span class="chip" style="--c:${TYPES[t].c}">${TYPES[t].name}</span>`;

// Attentes : elles suivent le temps du jeu, et un toucher écourte celles des messages
let waits = []; export const sleep = (s, skip) => new Promise(ok => waits.push({s, ok, skip})), hurry = () => { for (const w of waits) if (w.skip) w.s = Math.min(w.s, .02); };
export function tick(dt) { const d = []; waits = waits.filter(w => (w.s -= dt) > 0 || (d.push(w), false)); for (const w of d) w.ok(); }

// Dialogue : une ligne à la fois, puis éventuellement un choix
let done = null; const box = () => $('dlg');
export async function say(name, lines) { for (const l of [].concat(lines)) await ask(name, l, null); }
export function ask(name, text, choices, cls = '') { const d = box(); d.className = cls; $('dname').textContent = name; $('dtext').textContent = text; const c = $('dch'); c.innerHTML = (choices || ['Suite']).map((o, i) => `<button data-i="${i}">${typeof o === 'string' ? o : o.html}</button>`).join(''); d.hidden = false; c.firstElementChild.focus({preventScroll: true}); return new Promise(ok => { done = i => { done = null; ok(i); }; d.onclick = e => { const b = e.target.closest('button'); if (b) done?.(+b.dataset.i); else if (!choices) done?.(0); }; }); }
export const hush = () => { box().hidden = true; done = null; };
addEventListener('keydown', e => { if (box()?.hidden === false && done) { if (e.code === 'KeyE') done(0); else if (/^Digit[1-6]$/.test(e.code)) $('dch').children[e.code[5] - 1]?.click(); } });
