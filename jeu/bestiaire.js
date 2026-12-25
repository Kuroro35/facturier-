// Données des bêtes : types, affinités, attaques, espèces. Les cinquante-six lignées viennent des mythologies du monde ; leurs formes et leurs noms sont propres au jeu.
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

// noms | types | modèle | habitat (p prairie, f forêt, r rivage, m montagne, n neige, * nuit) | couleurs (corps, ventre, accent, autre) | rareté 1 à 3 | origine | légende
const RAW = `Phénicel,Flambaile,Phénixor|feu|phenix|p|#e8502a #ffc24a #ffe27a|3|Grèce et Égypte|Il renaît de ses cendres tous les cinq cents ans. Le nid sent la cannelle.
Hydrelin,Duhydre,Hydralerne|eau|hydre|r|#2f86a8 #e2ecc8 #7a5ad8|3|Grèce|Une tête tombe, deux repoussent. Elles se disputent beaucoup.
Licornelle,Licorève,Alicorne|plante|licorne|f|#f2f4e6 #ffffff #58b048|3|Europe médiévale|Là où elle pose le sabot, l'eau redevient claire et les fleurs reviennent.
Raijulet,Raijuvolt,Raijufoudre|tonnerre|raiju|p|#3c62c8 #e4eeff #ffd83a|1|Japon|Il tombe avec la foudre et dort, dit-on, dans le nombril des enfants.
Griffonnet,Griffelin,Griffonroi|vol vent|griffon|p|#c08640 #f6ecd8 #6a4a30|1|Perse et Grèce|Moitié aigle, moitié lion. Il garde l'or des montagnes et n'en dépense rien.
Pleurette,Banshelle,Banshereine|spectre|banshee|*|#5c4ca4 #a4f4e2 #eef2ff|1|Irlande|Son chant prévient les familles. On la craint, elle ne veut qu'aider.
Argilou,Golémin,Golémoth|roche|golem|m|#8f8678 #c0b29a #50ecd0|1|Prague|Un mot gravé dans l'argile suffit à l'éveiller. Il obéit au pied de la lettre.
Yétinou,Yétichon,Yétigral|glace|yeti|n|#dfeaf6 #ffffff #6c8cc4|1|Himalaya|On ne trouve de lui que des traces. Il efface celles des voyageurs perdus.
Basilou,Basilard,Basilicroi|poison|basilic|r|#7040a0 #dce48c #a4e034|1|Europe antique|Le roi des serpents. Son regard fige ; une belette suffit à le faire fuir.
Talounet,Talosier,Talossal|metal|talos|m|#c08440 #8a5428 #cc3a34|2|Crète|Géant de bronze forgé par un dieu. Il fait le tour de l'île trois fois par jour.
Qilinou,Qilune,Qilumière|lumiere|qilin|p|#f2dc94 #fff8e2 #3cb4a4|3|Chine|Il marche sans plier un brin d'herbe et apparaît quand naît un sage.
Cerbinou,Bicerbe,Cerbéros|ombre|cerbere|*|#322c3e #7a6688 #d03a50|1|Grèce|Gardien des Enfers. Une tête dort toujours, mais jamais la même.
Bakinou,Bakurêve,Bakulune|esprit|baku|*|#50509a #ece0f6 #f08ccc|2|Japon|Il mange les cauchemars. Appelle-le trois fois au réveil, pas plus.
Kelpinou,Kelpalgue,Kelpabysse|eau plante|kelpie|r|#2c7464 #90d0a8 #38a85c|1|Écosse|Cheval des lochs. Qui monte sur son dos rentre mouillé, ou ne rentre pas.
Rokiot,Rokaile,Rokaigle|vol|roc|f|#7e4a2e #f4e6c8 #dc9c3c|1|Arabie|L'oiseau de Sindbad. Adulte, il soulève des éléphants pour jouer.
Ryunet,Ryuzéphyr,Ryutempête|vent|ryu|m|#30a68c #f6f0cc #f4faf6|3|Japon et Chine|Dragon sans ailes : il nage dans le vent et ramène la pluie.
Cyclopin,Cyclobraise,Cyclopyre|feu roche|cyclope|m|#bc6248 #e6a684 #ff7a30|2|Grèce|Forgeron sous le volcan. Un seul œil, mais rien ne lui échappe.
Tonnerelle,Tonnaile,Tonnerroi|tonnerre|tonnerre|p|#2c3e84 #f4eedc #6496ec|2|Amérique du Nord|L'oiseau-tonnerre. Un battement fait l'orage, un clin d'œil fait l'éclair.
Djinnet,Djinnuée,Djinnarque|spectre vent|djinn|*|#4c94d0 #dcf6ff #cc4870|2|Arabie|Né d'un feu sans fumée. Il exauce les vœux, à sa manière.
Bixinet,Bixiroc,Bixilith|roche plante|bixi|f|#7ea25e #e0d09e #5a9c40|1|Chine|La tortue-dragon qui porte les stèles, et parfois un jardin entier.
Hippocampin,Hippogivre,Hippolaire|glace eau|hippocampe|n|#62b2e6 #f2faff #4674dc|2|Grèce|Attelé au char du dieu des mers. L'eau gèle sous ses nageoires.
Mandrinette,Mandragrin,Mandragorgne|plante poison|mandragore|f|#cc9c6a #ecd0a4 #cc58d4|1|Europe médiévale|Racine à visage humain. Ne la tire jamais du sol sans te boucher les oreilles.
Stymphalin,Stymphacier,Stymphalame|metal vol|stymphale|m|#8c94a0 #b46c34 #dce4ec|2|Grèce|Bec et plumes de bronze. Il fallut des cymbales pour le déloger du lac.
Féelin,Féelune,Féereine|lumiere|fee|*|#fff0a8 #ffe9a0 #ff92cc #ffc860|1|Celtes|Elle danse en rond la nuit. N'accepte pas son goûter.
Gargouillon,Gargouaile,Gargantombre|ombre vol|gargouille|*|#6c6a88 #a4a2b4 #c85a70|1|France|Pierre le jour, ombre la nuit. Celle de Rouen crachait l'eau de la Seine.
Sirénelle,Sirénade,Sirénarque|eau esprit|sirene|r|#34acb8 #c8f0ec #ff86ae #7440c4|2|Grèce et mers du Nord|Son chant fait oublier le port. Elle collectionne les peignes.
Krakounet,Krakorail,Krakolosse|eau|kraken|r|#ac3a4c #f8d0b8 #f48e4a|1|Norvège|Les marins le prenaient pour une île. Il attendait qu'ils accostent.
Karkinet,Karkipince,Karkirok|eau roche|karkinos|r|#d8523a #f8d8b0 #8c3030|1|Grèce|Le crabe qui pinça Héraclès. Depuis, il a sa constellation.
Leshyot,Leshybois,Leshancien|plante|leshy|f|#6e4c34 #ceb084 #5c8c34|1|Pays slaves|Maître de la forêt, grand comme un arbre ou petit comme l'herbe.
Dryadine,Dryadaile,Dryadélia|plante vol|dryade|p|#74b848 #ccec7e #f27cac|1|Grèce|Chaque chêne a la sienne. Prends soin de l'un, tu connaîtras l'autre.
Fenrinou,Fenrigel,Fenrihiver|glace|fenrir|n|#8aa2c0 #f4f9ff #3c4e70|2|Pays nordiques|Le loup que nulle chaîne ne retient. Il annonce le plus long des hivers.
Kappinet,Kappaverse,Kapporage|tonnerre eau|kappa|r|#3a9c7a #ece8b6 #2c7a68|2|Japon|Incline-toi : poli, il te rendra ton salut et videra l'eau de sa tête.
Fafnirot,Fafnombre,Fafnirage|feu ombre|fafnir|m|#40303e #cc6e3c #ff5a24|3|Pays nordiques|Un prince devenu dragon à force d'aimer son trésor.
Sphinxou,Sphinxelle,Sphinxarque|vent roche|sphinx|r|#dcae64 #f2cca0 #2c5aa8|1|Égypte|Il pose des énigmes. La bonne réponse le vexe un peu.
Minotorin,Minotauroc,Minotaurore|roche lumiere|minotaure|m|#8e5c3e #dcb08a #ffd860|2|Crète|Il connaît le labyrinthe par cœur et cherche surtout de la compagnie.
Pégasin,Pégalop,Pégazur|vent vol|pegase|p|#faf8f4 #ece0d8 #84c2f4|1|Grèce|Une source jaillit où son sabot frappe. Les poètes viennent y boire.
Nuélin,Nuéclair,Nuétonne|tonnerre|nue|p|#e6a440 #fff2d6 #c87428|2|Japon|Visage de singe, pattes de tigre, queue de serpent. Une nuée noire le suit.
Gorgonette,Gorgonelle,Gorgonyx|poison ombre|gorgone|f|#4c9a4a #dce48e #9438b0 #aed096|1|Grèce|Ses cheveux sifflent quand elle rit. Regarde-la plutôt dans un miroir.
Anubinou,Anubion,Anubiroi|esprit roche|anubis|f|#302e42 #90705a #54e0d0|2|Égypte|Il pèse les cœurs contre une plume et n'a jamais triché.
Kitsunet,Kitsufeu,Kitsuneuf|feu esprit|kitsune|f|#ec763a #fff6e8 #d84474|2|Japon|Une queue de plus par siècle. À neuf, il voit et entend tout.
Némélin,Néméfer,Néméroi|metal|nemee|m|#dcbc7c #f8e8c6 #a4b4c8|1|Grèce|Le lion à la peau que rien ne perce. Héraclès dut s'y prendre à mains nues.
Satyrin,Satyflûte,Satysylve|plante lumiere|satyre|p|#6cb048 #daf27e #7c5236|1|Grèce|Il joue, la forêt danse. Les troupeaux paniquent : le mot vient de lui.
Harpinette,Harpivol,Harpireine|spectre vol|harpie|*|#5c4c94 #cebeec #86f2e2 #3c2c5c|1|Grèce|Fille de l'ouragan. Elle vole les repas mais laisse les desserts.
Manticorin,Manticroc,Mantivenin|poison|manticore|f|#c05e3e #f4c696 #802c3e|1|Perse|Corps de lion, trois rangées de dents et une queue de scorpion.
Yukinelle,Yukineige,Yukivernale|glace spectre|yuki|n|#c4daf6 #ecf6ff #6484e4 #28304c|2|Japon|La dame des neiges. Elle épargne qui tient sa promesse.
Khéprin,Khépridor,Khéprisol|plante metal|khepri|f|#2c8c5c #6a5030 #54d4a4|1|Égypte|Le scarabée qui pousse le soleil au matin, comme une grosse boule.
Capricornet,Capriglace,Capricéleste|roche glace|capricorne|n|#beb6aa #f8f4ec #549acc|1|Babylone|Chèvre devant, poisson derrière : il gravit les pics et les cascades.
Simurin,Simurplume,Simurgal|esprit vent|simurgh|p|#b058cc #54c8dc #ffb44c|2|Perse|Si vieux qu'il a vu trois fois la fin du monde. Il sait toutes les langues.
Garounet,Garounuit,Garoulune|ombre spectre|garou|*|#4c4c66 #b0b0c8 #66ffe0|2|France|Homme le jour, loup sous la lune. Il s'excuse le lendemain.
Salamandrin,Salabraise,Salamagma|feu eau|salamandre|r|#f28468 #ffe4cc #ffcc3c|2|Europe médiévale|Elle vit dans les flammes et les éteint d'un frisson.
Taraskin,Taraskard,Taraskorage|tonnerre poison|tarasque|p|#5c803e #dccc8c #f2e4b6|2|Provence|Six pattes, une carapace, un dard. Une chanson douce l'a apprivoisée.
Quetzalin,Quetzaile,Quetzalciel|vol esprit|quetzal|m|#2caa80 #faeca6 #e23e5a|3|Mexique|Le serpent à plumes. Il a donné le maïs et le calendrier.
Horakhty|feu lumiere|horakhty|L|#f4e8d4 #fff8ec #e8703a|4|Égypte|Le faucon de l'horizon. Il porte le soleil sur sa tête, et le jour suit.
Léviathan|eau esprit|leviathan|L|#2050a8 #ccf0ff #2cc8e4|4|Proche-Orient|Quand il se retourne au fond, la mer entière change de marée.
Sleipnir|tonnerre metal|sleipnir|L|#5c687e #ccd4e0 #323c50|4|Pays nordiques|Huit jambes. Il galope sur la terre, sur l'eau et dans le ciel.
Tiamat|vent vol|tiamat|L|#ecf4f8 #cce4ec #ffc850 #4a9ad8|4|Babylone|La mère des dragons. Le ciel et la terre sont faits d'elle.`;
export const SPECIES = []; export const FAMILIES = [];
const LV = [1, 14, 28], SZ = {phenix: 1, hydre: 1.1, licorne: 1.1, griffon: 1.1, golem: 1.15, yeti: 1.1, basilic: .95, talos: 1.1, cerbere: 1.05, baku: 1.05, roc: 1.1, ryu: 1.1, cyclope: 1.2, bixi: 1.05, kelpie: 1.05, mandragore: .85, fee: .75, kraken: 1.05, karkinos: .95, leshy: 1.1, dryade: .85, kappa: .9, fafnir: 1.2, sphinx: 1.1, minotaure: 1.1, satyre: .95, khepri: .85, salamandre: .95, harpie: .95, fenrir: 1.1, quetzal: 1.1}, WING = new Set(['phenix', 'griffon', 'roc', 'tonnerre', 'stymphale', 'pegase', 'harpie', 'simurgh', 'fafnir']), DRAKE = new Set(['hydre', 'ryu', 'fafnir', 'quetzal', 'tiamat']);
RAW.split('\n').forEach((l, f) => { const [n, t, plan, hab, c, r, from, myth] = l.split('|'), names = n.split(','), fam = []; names.forEach((name, i) => { const st = names.length === 1 ? 2 : i, id = SPECIES.length, legend = hab === 'L';
  const tot = legend ? 600 : [300, 405, 510][st] + (+r - 1) * 12, w = [0, 1, 2, 3].map(k => .75 + hash(f * 7 + 3, k + 11) * .6), sw = w.reduce((a, b) => a + b); const [pv, atk, def, vit] = w.map(v => Math.round(tot * v / sw * .72));
  const s = {id, fam: f, name, types: t.split(' '), plan, hab, from, myth, flies: WING.has(plan), dragon: DRAKE.has(plan), col: c.split(' '), rare: +r, stage: st, legend, size: (SZ[plan] || 1) * (legend ? 1.9 : [.95, 1.3, 1.65][st]), base: {pv, atk, def, vit}, evo: i < names.length - 1 ? id + 1 : null, evoLv: LV[i + 1]}; SPECIES.push(s); fam.push(s); }); FAMILIES.push(fam); });

const PW = [40, 60, 85, 115], PR = [100, 100, 92, 82], PP = [30, 18, 10, 5];
const atk = (t, k) => ({name: TYPES[t].moves[k], type: t, pow: PW[k], acc: PR[k], pp: PP[k]}), stat = t => ({name: TYPES[t].stat[0], type: t, pow: 0, acc: 90, pp: 12, fx: TYPES[t].stat[1]});
// Les quatre attaques d'une bête selon son niveau
export function movesOf(s, lv) { const [a, b = a] = s.types, m = [], tier = lv < 11 ? 0 : lv < 22 ? 1 : lv < 36 ? 2 : 3; m.push(atk(a, tier)); if (b !== a) m.push(atk(b, Math.max(0, tier - (lv % 11 < 4 ? 1 : 0)))); else if (tier) m.push(atk(a, tier - 1)); if (lv >= 5) m.push(stat(hash(s.fam, 9) < .5 ? a : b)); m.push(lv < 18 ? {name: 'Charge', type: null, pow: 42, acc: 100, pp: 35} : {name: 'Assaut', type: null, pow: 70, acc: 97, pp: 20}); return m.slice(0, 4); }
export const FX = {brulure: 'brûle', poison: 'est empoisonné', paralysie: 'est paralysé', sommeil: "s'endort"};
export const xpFor = lv => Math.round(lv ** 3 * .8 + lv * 6);
export function makeBeast(id, lv, o = {}) { const s = SPECIES[id], b = {id, lv, xp: xpFor(lv), g: [0, 1, 2, 3].map(() => Math.random() * 12 | 0), pp: [], st: null, ...o}; b.pv = stats(b).pv; b.pp = movesOf(s, lv).map(m => m.pp); return b; }
export function stats(b) { const B = SPECIES[b.id].base, f = (k, i) => Math.floor((2 * B[k] + b.g[i]) * b.lv / 100); return {pv: f('pv', 0) + b.lv + 12, atk: f('atk', 1) + 6, def: f('def', 2) + 6, vit: f('vit', 3) + 6}; }
export const wildStage = (fam, lv) => { const F = FAMILIES[fam]; return F[F.length < 2 ? 0 : lv >= 30 ? 2 : lv >= 16 ? 1 : 0].id; };
