// Données des bêtes : types, affinités, attaques, espèces. Toutes les créatures sont originales.
import {hash} from './shared.js';
const T = (name, c, strong, weak, moves, stat) => ({name, c, strong: strong.split(' '), weak: weak.split(' '), moves: moves.split(','), stat});
// force : inflige le double ; faiblesse : inflige la moitié. stat : [nom, effet]
export const TYPES = {
  feu: T('Feu', '#ff6a2b', 'plante glace metal', 'feu eau roche', 'Flammèche,Souffle ardent,Tornade de braise,Cœur de volcan', ['Tison', 'brulure']),
  eau: T('Eau', '#3f9bff', 'feu roche', 'eau plante', 'Giclée,Lame de fond,Torrent,Grande marée', ['Brouillard', 'precision']),
  plante: T('Plante', '#59b84a', 'eau roche', 'feu plante vol poison metal', 'Fouet-liane,Feuille-rasoir,Ronces vives,Colère sylvestre', ['Sève', 'soin']),
  tonnerre: T('Tonnerre', '#ffd21f', 'eau vol', 'tonnerre plante roche', 'Étincelle,Arc voltaïque,Foudre,Jugement du ciel', ['Statique', 'paralysie']),
  vol: T('Vol', '#8fb7e8', 'plante poison', 'tonnerre roche metal', 'Coup d\'aile,Piqué,Serres du ciel,Chute céleste', ['Danse des plumes', 'vitesse']),
  vent: T('Vent', '#7fe0c4', 'vol feu', 'roche metal', 'Bourrasque,Lame d\'air,Cyclone,Œil de la tempête', ['Vent arrière', 'vitesse']),
  spectre: T('Spectre', '#8a63d2', 'esprit spectre', 'ombre lumiere', 'Frôlement,Main glacée,Hantise,Procession des âmes', ['Effroi', 'attaque']),
  roche: T('Roche', '#a98c66', 'feu vol glace', 'metal plante', 'Jet de pierre,Éboulis,Avalanche,Colère du mont', ['Carapace', 'defense']),
  glace: T('Glace', '#9fe6ff', 'plante vol vent', 'feu eau metal glace', 'Grêlon,Bise,Pluie de cristaux,Hiver éternel', ['Engourdir', 'vitesseneg']),
  poison: T('Poison', '#b45ac8', 'plante lumiere', 'poison roche spectre metal', 'Dard,Crachat acide,Nuée toxique,Venin noir', ['Spores', 'poison']),
  metal: T('Métal', '#9aa7b5', 'roche glace lumiere', 'feu eau tonnerre metal', 'Griffe d\'acier,Marteau,Lames tournoyantes,Enclume', ['Blindage', 'defense']),
  lumiere: T('Lumière', '#fff0a0', 'ombre spectre', 'metal lumiere feu', 'Lueur,Rayon,Halo ardent,Aube première', ['Clarté', 'soin']),
  ombre: T('Ombre', '#5a5276', 'esprit lumiere', 'ombre metal', 'Morsure noire,Griffe nocturne,Éclipse,Néant', ['Regard noir', 'defenseneg']),
  esprit: T('Esprit', '#ff7fb4', 'poison ombre', 'esprit metal', 'Pensée vive,Onde mentale,Vertige,Rêve brisé', ['Berceuse', 'sommeil'])
};
export const affinity = (atk, defs) => atk ? defs.reduce((m, d) => m * (TYPES[atk].strong.includes(d) ? 2 : TYPES[atk].weak.includes(d) ? .5 : 1), 1) : 1;

// noms | types | corps | habitat (p prairie, f forêt, r rivage, m montagne, n neige, * nuit) | couleurs (corps, ventre, accent) | rareté 1 à 3
const RAW = `Tisonnet,Brandelin,Brasegrif|feu|felin|p|#c8562a #f3d2a0 #ff9b2e|3
Ondelot,Marégon,Abyssaure|eau|serpent|r|#2f7fb8 #d6ecec #59d3e8|3
Ramelin,Sylvecorne,Chênerf|plante|cerf|f|#8a6a44 #dcc79a #6db84a|3
Voltichou,Foudrelis,Tonnerion|tonnerre|lievre|p|#e0b93a #fff1c4 #4a4038|1
Piafouet,Bourrasquin,Cyclonaile|vol vent|oiseau|p|#6f95b8 #f0ece0 #e8a03c|1
Feufolin,Lanternâme,Spectrelune|spectre|spectre|*|#6a56a8 #c5b4f0 #9dffd8|1
Galetin,Rocaillon,Monolours|roche|ours|m|#83776a #b9ab98 #5f8a4c|1
Givrelin,Givrelis,Blizzarque|glace|lievre|n|#b8dcea #ffffff #5fb4e0|1
Mucelin,Toxigrin,Venimarais|poison|grenouille|r|#7a4a94 #d0e07a #b6f03c|1
Ferrailin,Cuirassin,Forgeroc|metal|insecte|m|#7f8a96 #c0c8d0 #d8742e|2
Lucelin,Aurelin,Solarion|lumiere|cerf|p|#e8d49a #fffaf0 #ffd35a|3
Ombrelin,Nocturin,Ténébrok|ombre|felin|*|#35304a #6a6088 #e0466a|1
Songelin,Rêvasse,Oniromage|esprit|meduse|*|#d880b0 #ffe0f0 #8ad0ff|2
Moussaillon,Algorin,Kelpandre|eau plante|serpent|r|#3f8a62 #cfe0a4 #e0b050|1
Plumeau,Rémigeon,Stratorapace|vol|oiseau|f|#8a6248 #eadcc4 #d8a030|1
Zéphirin,Alizéon,Tramontor|vent|dragon|m|#7ac4b0 #e8fff4 #f0c860|3
Cendrillou,Scorivor,Scoriadon|feu roche|golem|m|#4a3c3a #6a5248 #ff6420|2
Étincelet,Orageon,Foudraptor|tonnerre|raptor|p|#3f6aa0 #f0e8c0 #ffe040|2
Brumelot,Voilâme,Suairion|spectre vent|spectre|*|#a8b8c0 #eef4f4 #5ac8c0|2
Gravelet,Tortuffe,Tortémont|roche plante|tortue|f|#7f7458 #c4b48a #5fa040|1
Glaçonnet,Stalagrin,Banquisaure|glace eau|tortue|n|#7fb6d4 #e8f8ff #c8f4ff|2
Champignou,Sporelle,Amanitor|plante poison|champi|f|#e8d8bc #fff4dc #c83c34|1
Cliquetin,Rouagile,Engrenaigle|metal vol|oiseau|m|#8c97a4 #d8dee4 #d0a040|2
Luciolin,Phosphène,Aurorée|lumiere|papillon|*|#e0c060 #fff4c8 #7ff0c0|1
Chuchotin,Murmurin,Hurlenuit|ombre vol|chauve|*|#4a3a52 #8a6a80 #ffb040|1
Médusine,Filamente,Abyssoie|eau esprit|meduse|r|#5a8ad0 #d0e4ff #ff9ad0|2
Truitelle,Nageclair,Léviathon|eau|poisson|r|#4a8aa0 #f0e4d0 #ff8a50|1
Carapince,Pincerok,Crustaroc|eau roche|crabe|r|#c0503c #f0c8a0 #704838|1
Buissonnard,Roncevif,Épinarque|plante|herisson|f|#6a5a40 #c8b088 #7ab040|1
Pollenin,Bourdonel,Ruchereine|plante vol|guepe|p|#e0a828 #3a3028 #f4e0a0|1
Grelottin,Neigeron,Yétigre|glace|singe|n|#dce8f0 #a8c0d4 #4a90c8|2
Tempétard,Grondard,Ouragronde|tonnerre eau|grenouille|r|#2f6a9a #e0e8d0 #ffd840|2
Fumeron,Suiebraise,Volcandre|feu ombre|dragon|m|#40343c #8a4a3a #ff5a28|3
Sablotin,Dunard,Siroccobra|vent roche|serpent|r|#d0ac74 #f4e4c0 #b05c30|1
Cristallin,Géodine,Prismaure|roche lumiere|raptor|m|#7a6a94 #d8c8e8 #c8a0ff|2
Duvetin,Nuageon,Cumulion|vent vol|mouton|p|#f0f0ec #c8b8a8 #a0c8e8|1
Crépitin,Statikat,Voltigre|tonnerre|felin|p|#e8c040 #fff8e0 #2c2c38|2
Vipérine,Crochevenin,Basilombre|poison ombre|serpent|f|#4a4a3a #a8b060 #c040a0|1
Totemin,Totemasque,Ancestrel|esprit roche|golem|f|#9a7050 #c8a878 #40c0b0|2
Goupillon,Goupyre,Goupilastre|feu esprit|loup|f|#d0683a #fff0dc #ff8ac0|2
Ratelame,Lamelier,Sabrisson|metal|herisson|m|#6a7078 #b0b8c0 #d8e4f0|1
Bourgeonel,Floréalin,Rosalys|plante lumiere|papillon|p|#a0c868 #f4ffe0 #ff9ab8|1
Corbaillon,Corbrume,Corbâme|spectre vol|oiseau|*|#2c2a38 #58546c #b090ff|1
Boursoufle,Miasmon,Pestilard|poison|limace|f|#94609c #d0a0d0 #c8e850|1
Flocâme,Givrombre,Hivernelle|glace spectre|spectre|n|#90b8d8 #f0faff #5078e0|2
Scarabois,Scarécorce,Scarachêne|plante metal|insecte|f|#5a4630 #94784c #70b050|1
Mouflin,Mouflord,Mouflonroi|roche glace|cerf|n|#a89880 #e8e0d0 #70c0e0|1
Écholin,Sonarin,Harmonyx|esprit vent|papillon|p|#8a80d0 #e0dcff #ffd080|2
Loupiot,Loupénombre,Lycanuit|ombre spectre|loup|*|#4c4c5c #9898a8 #70ffe0|2
Axolin,Axoflamme,Axolave|feu eau|lezard|r|#e08878 #ffe0d0 #ff5838|2
Fulgurin,Aiguillonde,Dardéclair|tonnerre poison|guepe|p|#5a48a0 #c8b8f0 #ffe838|2
Dracelin,Drakéole,Dracastre|vol esprit|dragon|m|#5868b8 #d8dcf8 #ffb0e0|3
Aubelion|feu lumiere|felin|L|#f0c070 #fffbe8 #ff8030|4
Océanthe|eau esprit|serpent|L|#3068c0 #d0f0ff #ff90d0|4
Fulgurâne|tonnerre metal|cerf|L|#606878 #d0d8e0 #ffe030|4
Zénithal|vent vol|dragon|L|#e8f0f0 #80c8d8 #ffc850|4`;
export const SPECIES = []; export const FAMILIES = [];
const LV = [1, 14, 28], SZ = {felin: 1, serpent: 1, cerf: 1.25, lievre: .8, oiseau: .85, spectre: 1.05, ours: 1.15, grenouille: .75, insecte: .75, meduse: 1.05, dragon: 1.25, golem: 1.25, raptor: 1.15, tortue: .85, champi: .95, papillon: .85, chauve: .85, poisson: .85, crabe: .7, herisson: .7, guepe: .8, singe: 1.15, mouton: .95, loup: 1.1, limace: .8, lezard: .8};
RAW.split('\n').forEach((l, f) => { const [n, t, plan, hab, c, r] = l.split('|'), names = n.split(','), fam = []; names.forEach((name, i) => { const st = names.length === 1 ? 2 : i, id = SPECIES.length, legend = hab === 'L';
  const tot = legend ? 600 : [300, 405, 510][st] + (+r - 1) * 12, w = [0, 1, 2, 3].map(k => .75 + hash(f * 7 + 3, k + 11) * .6), sw = w.reduce((a, b) => a + b); const [pv, atk, def, vit] = w.map(v => Math.round(tot * v / sw * .72));
  const s = {id, fam: f, name, types: t.split(' '), plan, hab, col: c.split(' '), rare: +r, stage: st, legend, size: SZ[plan] * (legend ? 2.4 : [.85, 1.25, 1.75][st]), base: {pv, atk, def, vit}, evo: i < names.length - 1 ? id + 1 : null, evoLv: LV[i + 1]}; SPECIES.push(s); fam.push(s); }); FAMILIES.push(fam); });

const PW = [40, 60, 85, 115], PR = [100, 100, 92, 82], PP = [30, 18, 10, 5];
const atk = (t, k) => ({name: TYPES[t].moves[k], type: t, pow: PW[k], acc: PR[k], pp: PP[k]}), stat = t => ({name: TYPES[t].stat[0], type: t, pow: 0, acc: 90, pp: 12, fx: TYPES[t].stat[1]});
// Les quatre attaques d'une bête selon son niveau
export function movesOf(s, lv) { const [a, b = a] = s.types, m = [], tier = lv < 11 ? 0 : lv < 22 ? 1 : lv < 36 ? 2 : 3; m.push(atk(a, tier)); if (b !== a) m.push(atk(b, Math.max(0, tier - (lv % 11 < 4 ? 1 : 0)))); else if (tier) m.push(atk(a, tier - 1)); if (lv >= 5) m.push(stat(hash(s.fam, 9) < .5 ? a : b)); m.push(lv < 18 ? {name: 'Charge', type: null, pow: 42, acc: 100, pp: 35} : {name: 'Assaut', type: null, pow: 70, acc: 97, pp: 20}); return m.slice(0, 4); }
export const FX = {brulure: 'brûle', poison: 'est empoisonné', paralysie: 'est paralysé', sommeil: "s'endort"};
export const xpFor = lv => Math.round(lv ** 3 * .8 + lv * 6);
export function makeBeast(id, lv, o = {}) { const s = SPECIES[id], b = {id, lv, xp: xpFor(lv), g: [0, 1, 2, 3].map(() => Math.random() * 12 | 0), pp: [], st: null, ...o}; b.pv = stats(b).pv; b.pp = movesOf(s, lv).map(m => m.pp); return b; }
export function stats(b) { const B = SPECIES[b.id].base, f = (k, i) => Math.floor((2 * B[k] + b.g[i]) * b.lv / 100); return {pv: f('pv', 0) + b.lv + 12, atk: f('atk', 1) + 6, def: f('def', 2) + 6, vit: f('vit', 3) + 6}; }
export const wildStage = (fam, lv) => { const F = FAMILIES[fam]; return F[F.length < 2 ? 0 : lv >= 30 ? 2 : lv >= 16 ? 1 : 0].id; };
