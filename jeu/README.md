# Les sept feux

Jeu d'exploration en monde ouvert, à la première personne. L'île fait environ 3,5 km de large : montagnes, forêts, lac, plages. Le but est de rallumer sept feux.

À ouvrir par un serveur web (par exemple `python3 -m http.server` à la racine du dépôt, puis `/jeu/`), pas par double-clic : les modules et les textures sont chargés par requête.

| Commande | Clavier et souris | Tactile |
| --- | --- | --- |
| Se déplacer | ZQSD, WASD ou flèches | pouce gauche |
| Regarder | souris | pouce droit |
| Courir | Maj | pousser le pouce à fond |
| Sauter, puis voler | Espace, puis Espace en l'air | bouton voile |
| Allumer un feu | E | bouton flamme |
| Carte, photo, pause | M, H, Échap | boutons |

La partie est sauvegardée dans le navigateur. Le menu pause règle l'heure, la qualité graphique et la sensibilité.

Fichiers : `shared.js` (relief et shaders communs), `sky.js`, `terrain.js` (sol et eau), `plants.js`, `places.js`, `audio.js`, `main.js` (joueur, carte, rendu). Voir aussi `CREDITS.md`.

## Les bêtes, les villages et les combats

- `bestiaire.js` : 14 types et leurs affinités, attaques, 160 espèces inspirées des mythologies du monde (une ligne par lignée dans `RAW`, avec son origine et sa légende).
- `regles.js` : règles du combat, expérience, évolution, chances de capture (sans affichage).
- `creatures.js` : la forme de chaque lignée, à ses trois stades.
- `sculpt.js` : l'outil qui fond les volumes, les plumes, les cornes et les yeux en un seul maillage.
- `corps.js` : assemblage, habitants, rendu « peint », animation et portraits.
- `combat.js` : duel au tour par tour, caméra, visée au bâton et capture.
- `faune.js` : apparition des bêtes selon le lieu, le niveau et l'heure.
- `habitants.js` : personnages, quêtes, objets, bêtes de légende (données et textes).
- `village.js` : maisons, puits, étals. Les positions des villages sont dans `shared.js` (`VILLAGES`).
- `aventure.js`, `carnet.js`, `etat.js`, `effets.js` : lien avec le monde, menus, sauvegarde et dialogues, particules et bâton.

Commandes ajoutées : `E` parler ou affronter, `F` viser, `B` carnet. Au doigt, tout passe par les boutons à l'écran.
