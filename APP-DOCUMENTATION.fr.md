# Naereen's MTG Life Tracker - Documentation de l'application

## Aperçu

Naereen's MTG Life Tracker est un compteur de points de vie pour Magic : The Gathering, conçu pour les parties multijoueur sur téléphone, tablette ou ordinateur. L'application fonctionne comme site web, PWA installable ou application Android via Capacitor.

Elle conserve les points de vie, les dégâts de commandants, les compteurs de poison, la mana, le compteur Storm, les effets de statut, les tours, les minuteurs, les fonds personnalisés et l'historique de la partie.

## Utilisation rapide

| Objectif                          | Interaction                                                   |
| --------------------------------- | ------------------------------------------------------------- |
| Modifier les points de vie        | Utiliser les boutons `+`/`-` ou modifier directement le total |
| Modifier les dégâts de commandant | Ouvrir l'onglet Commandant du joueur                          |
| Passer au joueur suivant          | Appuyer sur le bouton Tour suivant du menu central            |
| Revenir au tour précédent         | Maintenir appuyé le bouton Tour suivant                       |
| Modifier un statut                | Ouvrir la fenêtre de données du joueur                        |
| Récupérer une erreur              | Utiliser le menu Historique de partie                         |
| Modifier les paramètres           | Ouvrir Paramètres depuis le menu central                      |

## Fonctionnalités principales

- Suivi de 2 à 8 joueurs avec plusieurs dispositions de table ;
- points de vie, vie négative, poison et dégâts de commandant ;
- mana et compteur Storm partagés ;
- statut Monarch, Initiative, Ascension, Jour/Nuit, K.O. et autres compteurs ;
- bouton pour avancer ou revenir dans l'ordre des tours ;
- minuteur par tour et chronomètre global ;
- fonds unis, dégradés, cartes Scryfall, GIF et fonds partenaires ;
- historique des actions avec restauration ;
- modes Planechase, Archenemy, Vanguard, Treachery, Bounty et Roturier ;
- PWA hors ligne limitée aux ressources déjà mises en cache ;
- relais LAN pour afficher l'état du jeu dans OBS ou un navigateur.

## Points de vie, poison et élimination

Un joueur peut être éliminé par une vie à zéro ou moins, 10 marqueurs de poison dans les formats standards, 15 marqueurs dans certaines configurations à 30 points de vie, un statut K.O. ou 21 dégâts de commandant provenant d'un même adversaire.

Les joueurs éliminés restent visibles mais leurs contrôles principaux sont grisés ou masqués selon la disposition.

## Dégâts de commandant

Dans les parties EDH, les dégâts sont suivis séparément pour chaque adversaire. Le mode partenaire permet de suivre les deux commandants d'une source. Une modification de ces compteurs peut aussi mettre à jour les points de vie du joueur cible.

## Paramètres

Le menu Paramètres permet notamment de choisir :

- le nombre de joueurs et les points de vie initiaux ;
- les dispositions de table ;
- les retours sonores et haptiques ;
- les minuteurs ;
- les menus avancés et variantes ;
- les probabilités du joueur qui commence ;
- la langue de l'interface ;
- le stockage et la remise à zéro de la partie.

## Sauvegarde locale

Les paramètres, joueurs, compteurs, historique et statistiques sont enregistrés dans le stockage local du navigateur. Ils ne sont pas automatiquement synchronisés entre appareils. Vider le stockage du navigateur ou réinstaller l'application peut supprimer les données non sauvegardées.

## PWA et Android

L'application peut être installée depuis un navigateur compatible sur Android ou ordinateur. L'application Android utilise Capacitor. Les recherches Scryfall et GIF nécessitent une connexion Internet.

## Documentation détaillée

Pour la référence complète actuelle, consultez [la documentation anglaise](./APP-DOCUMENTATION.md).
