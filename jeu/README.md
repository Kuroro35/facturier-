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
