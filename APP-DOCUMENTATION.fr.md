# Naereen's MTG Life Tracker - Documentation de l'application

## Aperçu

**Naereen's MTG Life Tracker** est un compteur de points de vie pour Magic: The Gathering, conçu pour les parties en duel ou en multijoueur, sur téléphone, tablette ou ordinateur. L'application fonctionne comme site web, comme PWA installable ou comme application Android (via CapacitorJS).

Elle conserve les points de vie, les dégâts de commandants, les compteurs de poison, la mana, le compteur Storm, les effets de statut, les tours, les minuteurs, les fonds personnalisés et l'historique de la partie... et bien plus encore !

<img src="screenshots/screenshot-demo-8.png" alt="Demo of the webpage (8/8)" width="300"/>

▶️ [Là voici (site web))](https://naereen.github.io/My-Android-app-to-track-life-points-at-Magic-the-Gathering/)! ◀️

[![Android Build](https://github.com/Naereen/My-Android-app-to-track-life-points-at-Magic-the-Gathering/actions/workflows/android_build.yml/badge.svg)](https://github.com/Naereen/My-Android-app-to-track-life-points-at-Magic-the-Gathering/actions/workflows/android_build.yml)
[![Deploy to GitHub Pages](https://github.com/Naereen/My-Android-app-to-track-life-points-at-Magic-the-Gathering/actions/workflows/deploy.yml/badge.svg)](https://github.com/Naereen/My-Android-app-to-track-life-points-at-Magic-the-Gathering/actions/workflows/deploy.yml)
[![Run CI Tests](https://github.com/Naereen/My-Android-app-to-track-life-points-at-Magic-the-Gathering/actions/workflows/run_ci_tests.yaml/badge.svg)](https://github.com/Naereen/My-Android-app-to-track-life-points-at-Magic-the-Gathering/actions/workflows/run_ci_tests.yaml)
[![Maintenance](https://img.shields.io/badge/Maintained%3F-yes-green.svg)](https://GitHub.com/Naereen/My-Android-app-to-track-life-points-at-Magic-the-Gathering/graphs/commit-activity)
[![Ask Me Anything !](https://img.shields.io/badge/Ask%20me-anything-1abc9c.svg)](https://GitHub.com/Naereen/ama)

## Licence, prix et alternatives

L'application est gratuite, sans publicité et open source, et elle le restera ! D'après mes recherches, c'est la seule application de suivi de points de vie pour Magic: The Gathering qui soit open source, gratuite et aussi avancée, sans publicité ni achats intégrés.
Les autres alternatives sérieuses sont [LifeCounter.app (Lotus)](https://lifecounter.app/), [Mythic Tools](https://mythic.tools/) et [LifeTap](https://mythic.tools/) (l'inspiration principale pour mon application).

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
- recherche instantanée dans les paramètres avec surbrillance des correspondances ;
- recherche de combos EDH via Commander Spellbook avec filtre de couleurs ;
- zones d'accès interactives pour les quatre donjons officiels, avec pions réactifs et mémoire persistante ;
- salle d'attente passive, progression vers les salles suivantes et quatre nouveaux succès de donjon.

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

Une barre de recherche filtre en temps réel les paramètres visibles, met en évidence les correspondances et les mots-clés associés, indique quand aucun paramètre ne correspond et permet d'effacer la recherche. Elle permet notamment de trouver rapidement les options Scryfall, les recherches de combos, les règles officielles, la synchronisation, les minuteurs et les variantes de jeu.

## Recherche de combos

Depuis Paramètres, la recherche Commander Spellbook accepte des noms de cartes ou du texte de combo, avec un filtre optionnel sur l'identité de couleur. Les résultats affichent les cartes utilisées, les prérequis, les étapes et les effets obtenus. Chaque résultat peut ouvrir Commander Spellbook ou la carte correspondante sur Scryfall.

## Donjons et pions

Les quatre donjons officiels proposent une salle d'attente passive, des zones de salle accessibles et des pions par joueur :

- Undercity ;
- Tomb of Annihilation ;
- Lost Mine of Phandelver ;
- Dungeon of the Mad Mage.

La réinitialisation place les pions à des positions espacées dans la salle d'attente, sans déverrouiller de succès ni marquer le donjon comme exploré. Depuis cette salle, le premier mouvement autorisé mène directement à la première salle réelle du donjon.

Touchez une zone pour déplacer le joueur sélectionné, ou maintenez puis déplacez un pion pour l'accrocher à une salle en conservant sa position relative dans la zone. Les bords actifs utilisent la couleur du joueur lorsqu'il est seul dans la salle ; les salles partagées n'obtiennent pas de bord actif. La salle d'attente reste toujours sans bord coloré.

Les positions sont mises à jour immédiatement dans la fenêtre, mémorisées par joueur et par donjon, et restaurées à la réouverture. Les anciennes coordonnées libres sont migrées sans risque vers une salle valide.

## Sauvegarde locale

Les paramètres, joueurs, compteurs, historique et statistiques sont enregistrés dans le stockage local du navigateur. Ils ne sont pas automatiquement synchronisés entre appareils. Vider le stockage du navigateur ou réinstaller l'application peut supprimer les données non sauvegardées.

## PWA et Android

L'application peut être installée depuis un navigateur compatible sur Android ou ordinateur. L'application Android utilise Capacitor. Les recherches Scryfall et GIF nécessitent une connexion Internet.

## Documentation détaillée

Pour la référence complète actuelle, consultez [la documentation anglaise](./APP-DOCUMENTATION.md).
