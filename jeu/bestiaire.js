// Données des bêtes : types, affinités, attaques, espèces. Les lignées sont décrites dans lignees.js.
import {hash} from './shared.js';
import {RAW} from './lignees.js';
const T = (name, c, strong, weak, moves, stat) => ({name, c, strong: strong ? strong.split(' ') : [], weak: weak.split(' '), moves: moves.split(','), stat});
// force : inflige le double ; faiblesse : inflige la moitié. stat : [nom, effet]
export const TYPES = {
  feu: T('Feu', '#ff6a2b', 'plante glace metal', 'feu eau roche dragon', 'Flammèche,Souffle ardent,Tornade de braise,Cœur de volcan', ['Tison', 'brulure']),
  eau: T('Eau', '#3f9bff', 'feu roche', 'eau plante dragon', 'Giclée,Lame de fond,Torrent,Grande marée', ['Brouillard', 'precision']),
  plante: T('Plante', '#59b84a', 'eau roche', 'feu plante vol poison metal dragon', 'Fouet-liane,Feuille-rasoir,Ronces vives,Colère sylvestre', ['Sève', 'soin']),
  tonnerre: T('Tonnerre', '#ffd21f', 'eau vol', 'tonnerre plante roche dragon', 'Étincelle,Arc voltaïque,Foudre,Jugement du ciel', ['Statique', 'paralysie']),
  vol: T('Vol', '#8fb7e8', 'plante poison combat', 'tonnerre roche metal', 'Coup d\'aile,Piqué,Serres du ciel,Chute céleste', ['Danse des plumes', 'vitesse']),
  vent: T('Vent', '#7fe0c4', 'vol feu', 'roche metal', 'Bourrasque,Lame d\'air,Cyclone,Œil de la tempête', ['Vent arrière', 'vitesse']),
  spectre: T('Spectre', '#8a63d2', 'esprit spectre', 'ombre lumiere normal', 'Frôlement,Main glacée,Hantise,Procession des âmes', ['Effroi', 'attaque']),
  roche: T('Roche', '#a98c66', 'feu vol glace', 'metal plante', 'Jet de pierre,Éboulis,Avalanche,Colère du mont', ['Carapace', 'defense']),
  glace: T('Glace', '#9fe6ff', 'plante vol vent dragon', 'feu eau metal glace', 'Grêlon,Bise,Pluie de cristaux,Hiver éternel', ['Engourdir', 'vitesseneg']),
  poison: T('Poison', '#b45ac8', 'plante lumiere fee', 'poison roche spectre metal', 'Dard,Crachat acide,Nuée toxique,Venin noir', ['Spores', 'poison']),
  metal: T('Acier', '#9aa7b5', 'roche glace lumiere fee', 'feu eau tonnerre metal', 'Griffe d\'acier,Marteau,Lames tournoyantes,Enclume', ['Blindage', 'defense']),
  lumiere: T('Lumière', '#fff0a0', 'ombre spectre', 'metal lumiere feu', 'Lueur,Rayon,Halo ardent,Aube première', ['Clarté', 'soin']),
  ombre: T('Ténèbres', '#5a5276', 'esprit lumiere', 'ombre metal combat fee', 'Morsure noire,Griffe nocturne,Éclipse,Néant', ['Regard noir', 'defenseneg']),
  esprit: T('Psychique', '#ff7fb4', 'poison ombre combat', 'esprit metal', 'Pensée vive,Onde mentale,Vertige,Rêve brisé', ['Berceuse', 'sommeil']),
  normal: T('Normal', '#c4bcae', '', 'roche metal spectre', 'Coup de patte,Ruade,Fracas,Charge sacrée', ['Cri', 'attaque']),
  combat: T('Combat', '#d8543e', 'normal roche glace metal ombre', 'vol esprit fee poison spectre', 'Direct,Coup tournant,Poing du titan,Assaut des héros', ['Posture', 'defense']),
  fee: T('Fée', '#ffa8d8', 'combat dragon ombre', 'feu poison metal', 'Poudre d\'étoiles,Baiser du vent,Ronde enchantée,Vœu éclatant', ['Charme', 'attaque']),
  dragon: T('Dragon', '#6a78ff', 'dragon', 'metal fee', 'Souffle de drake,Griffe draconique,Colère écailleuse,Fin des âges', ['Rugissement', 'defenseneg'])
};
export const affinity = (atk, defs) => atk ? defs.reduce((m, d) => m * (TYPES[atk].strong.includes(d) ? 2 : TYPES[atk].weak.includes(d) ? .5 : 1), 1) : 1;

export const SPECIES = []; export const FAMILIES = [];
const HAB = {normal: 'pf', feu: 'pm', eau: 'r', plante: 'f', tonnerre: 'pm', glace: 'n', combat: 'pmfn', poison: 'rf', vol: 'pm', vent: 'mp', esprit: 'pf', roche: 'mn', spectre: '*', ombre: '*', metal: 'mn', fee: 'fp', dragon: 'm', lumiere: 'p'}, SZ = {F: 1, R: 1, K: 1.2, Q: 1.12, H: 1.12, C: 1.05, S: 1.1, O: 1.1, A: 1.25, M: 1.05}, SZ0 = {horakhty: .95, sleipnir: 1.15, minotaure: 1.1, satyre: .95, kappa: .9, quetzal: 1.1, ryu: 1.1, cerbere: 1.05, fenrir: 1.1, griffon: 1.1, sphinx: 1.1}, BIRD = new Set(['phenix', 'griffon']);
let from = '';
for (const l of RAW.split('\n')) { if (l[0] === '#') { from = l.slice(2); continue; }
  const [n, t, col, r, small, big, hab, title, myth] = l.split('|'), f = FAMILIES.length, names = n.split(','), types = t.split(' '), fam = [], N = names.length, H = HAB[types[0]], legend = +r > 3;
  names.forEach((name, i) => { const id = SPECIES.length, last = i === N - 1, st = N > 2 ? i : i * 2, line = i ? big : small, own = line[0] === '=' ? line.slice(1) : null, grown = legend && last;
    const tot = grown ? 600 : legend ? 350 : (N > 2 ? [300, 410, 525] : [318, 0, 495])[st] + (+r - 1) * 12, w = [0, 1, 2, 3].map(k => .75 + hash(f * 7 + 3, k + 11) * .6), sw = w.reduce((a, b) => a + b), [pv, atk, def, vit] = w.map(v => Math.round(tot * v / sw * .72));
    const s = {id, fam: f, name, types, line, own, hab: legend ? grown ? 'L' : '*' : hab || H[hash(f, 5) * H.length | 0], from, title, myth, flies: own ? BIRD.has(own) : /^[oO]/.test(line), dragon: types.includes('dragon'), col: col.split(' ').map(c => '#' + c), rare: Math.min(3, +r), rarest: legend, stage: st, legend: grown, size: (own ? SZ0[own] || 1 : i ? SZ[big[0]] || 1 : 1) * (grown ? 1.9 : [.95, 1.3, 1.65][st]), base: {pv, atk, def, vit}, evo: last ? null : id + 1, evoLv: legend ? 36 : N > 2 ? [16, 32][i] : 16 + (hash(f, 21) * 9 | 0)};
    SPECIES.push(s); fam.push(id); }); FAMILIES.push(fam.map(i => SPECIES[i])); }

const PW = [40, 60, 85, 115], PR = [100, 100, 92, 82], PP = [30, 18, 10, 5];
const atk = (t, k) => ({name: TYPES[t].moves[k], type: t, pow: PW[k], acc: PR[k], pp: PP[k]}), stat = t => ({name: TYPES[t].stat[0], type: t, pow: 0, acc: 90, pp: 12, fx: TYPES[t].stat[1]});
// Les quatre attaques d'une bête selon son niveau
export function movesOf(s, lv) { const [a, b = a] = s.types, m = [], tier = lv < 11 ? 0 : lv < 22 ? 1 : lv < 36 ? 2 : 3; m.push(atk(a, tier)); if (b !== a) m.push(atk(b, Math.max(0, tier - (lv % 11 < 4 ? 1 : 0)))); else if (tier) m.push(atk(a, tier - 1)); if (lv >= 5) m.push(stat(hash(s.fam, 9) < .5 ? a : b)); m.push(lv < 18 ? {name: 'Charge', type: null, pow: 42, acc: 100, pp: 35} : {name: 'Assaut', type: null, pow: 70, acc: 97, pp: 20}); return m.slice(0, 4); }
export const FX = {brulure: 'brûle', poison: 'est empoisonné', paralysie: 'est paralysé', sommeil: "s'endort"};
export const xpFor = lv => Math.round(lv ** 3 * .8 + lv * 6);
export function makeBeast(id, lv, o = {}) { const s = SPECIES[id], b = {id, lv, xp: xpFor(lv), g: [0, 1, 2, 3].map(() => Math.random() * 12 | 0), pp: [], st: null, ...o}; b.pv = stats(b).pv; b.pp = movesOf(s, lv).map(m => m.pp); return b; }
export function stats(b) { const B = SPECIES[b.id].base, f = (k, i) => Math.floor((2 * B[k] + b.g[i]) * b.lv / 100); return {pv: f('pv', 0) + b.lv + 12, atk: f('atk', 1) + 6, def: f('def', 2) + 6, vit: f('vit', 3) + 6}; }
// Une bête sauvage a déjà évolué si son niveau le permet ; les légendes ne se croisent que petites
export const wildStage = (fam, lv) => { const F = FAMILIES[fam]; let i = 0; if (!F[0].rarest) while (i < F.length - 1 && lv >= F[i].evoLv + 2) i++; return F[i].id; };
