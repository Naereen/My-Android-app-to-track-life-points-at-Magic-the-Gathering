# Naereen's MTG Life Tracker - Application Documentation

## 1. Overview

Naereen's MTG Life Tracker is a mobile-first application for tracking Magic: The Gathering multiplayer games. It can run as a website in a browser, be installed as a Progressive Web App (PWA), or be packaged as an Android application.

The app is designed to keep the full game state visible around the table. It supports 2 to 8 players, different table layouts, life totals, commander damage, poison counters, mana, Storm, turn tracking, timers, custom player backgrounds, and several Magic variants.

<img src="screenshots/screenshot-demo-8.png" alt="Demo of the webpage (8/8)" width="300"/>

▶️ [Here it is (website)](https://naereen.github.io/My-Android-app-to-track-life-points-at-Magic-the-Gathering/)! ◀️

[![Android Build](https://github.com/Naereen/My-Android-app-to-track-life-points-at-Magic-the-Gathering/actions/workflows/android_build.yml/badge.svg)](https://github.com/Naereen/My-Android-app-to-track-life-points-at-Magic-the-Gathering/actions/workflows/android_build.yml)
[![Deploy to GitHub Pages](https://github.com/Naereen/My-Android-app-to-track-life-points-at-Magic-the-Gathering/actions/workflows/deploy.yml/badge.svg)](https://github.com/Naereen/My-Android-app-to-track-life-points-at-Magic-the-Gathering/actions/workflows/deploy.yml)
[![Run CI Tests](https://github.com/Naereen/My-Android-app-to-track-life-points-at-Magic-the-Gathering/actions/workflows/run_ci_tests.yaml/badge.svg)](https://github.com/Naereen/My-Android-app-to-track-life-points-at-Magic-the-Gathering/actions/workflows/run_ci_tests.yaml)
[![Maintenance](https://img.shields.io/badge/Maintained%3F-yes-green.svg)](https://GitHub.com/Naereen/My-Android-app-to-track-life-points-at-Magic-the-Gathering/graphs/commit-activity)
[![Ask Me Anything !](https://img.shields.io/badge/Ask%20me-anything-1abc9c.svg)](https://GitHub.com/Naereen/ama)

Typical uses include:

- tracking an EDH/Commander pod;
- tracking Two-Headed Giant or another multiplayer format;
- keeping life, poison, and commander damage up to date;
- advancing turns while recording elapsed time;
- displaying Planechase, Archenemy, Vanguard, Treachery, emblem, or dungeon information;
- keeping a match history that can be reviewed or restored;
- displaying a synchronized game-state relay for an OBS or stream setup.

The app saves match and preference data in browser local storage. Reloading the page should not reset the current game, although clearing browser storage or using the reset-local-storage action removes saved data.

### Quick reference

| Goal                           | Main interaction                                                          |
| ------------------------------ | ------------------------------------------------------------------------- |
| Change life                    | Use a player's `+`/`-` controls or double-tap/double-click the life total |
| Change commander damage        | Open the player's Commander tab                                           |
| Advance a turn                 | Press the Next control in the central menu                                |
| Go back one turn               | Long-press the Next control                                               |
| Change poison or a status      | Open the player's data dialog                                             |
| Change the physical seat order | Drag a player panel to another seat                                       |
| Change app-wide settings       | Open Settings in the central menu                                         |
| Recover a mistake              | Use the Game History menu                                                 |

---

## Contents

- [Getting Started](#2-getting-started)
- [Core Match Features](#3-core-match-features)
- [Player Configuration Dialog](#4-player-configuration-dialog)
- [Layouts and Seating](#5-layouts-and-seating)
- [Central Menu](#6-central-menu)
- [Advanced Match Modes](#7-advanced-match-modes)
- [Settings](#8-settings)
- [Game History and Statistics](#9-game-history-and-statistics)
- [Feedback and Visual Effects](#10-feedback-and-visual-effects)
- [Mobile, PWA, and Android](#11-mobile-pwa-and-android)
- [Persistence and Data](#12-persistence-and-data)
- [Development and Deployment](#13-development-and-deployment)
- [Troubleshooting](#14-troubleshooting)
- [Feature Status and Roadmap](#15-feature-status-and-roadmap)
- [Existing Screenshots](#16-existing-screenshots)

---

## 2. Getting Started

### 2.1 Start a fresh match

1. Open the app in a browser or Android PWA.
2. In Settings, select the number of players.
3. Select a starting life total: 20, 25, 30, 40, or enter a custom positive value.
4. Optionally select a layout suitable for the physical table.
5. Rename the players and choose their names, colors, and backgrounds.
6. Start the first turn from the central menu or let the randomizer choose the first player.

By default, the app starts with four players and 40 life. For 2-player games, the default is 20 life. Existing settings and players are restored from local storage when available.

### 2.2 Adjust a player's life

Each player panel exposes life controls appropriate to its orientation. Use the `+` and `-` controls to change the life total. Large changes trigger a temporary life-change animation or stack and can also trigger feedback sounds and haptics.

The life total can be:

- edited directly by tapping or double-tapping it;
- increased or decreased by one;
- restored to a selected starting value during a reset;
- set to a custom exact value;
- set to plus infinity with `∞` where supported (use 'oo' in the direct entry mode);
- displayed in compact notation such as `1k`, `1.02M`, or `1.02B` once it becomes very large.

Negative life totals can be enabled globally. Each player can also be allowed to remain below zero despite the global setting.

### 2.3 Set a player's name

Open the player's data dialog, then use the player-name or pen control to enter a new name. Names are persisted with the player's state.

The app may generate random names from a list of planeswalker names when a fresh game is initialized or when random player names are requested.

### 2.4 Eliminate or revive a player

A player can become eliminated by:

- life falling to zero or below;
- poison reaching its lethal threshold;
- manually selecting the K.O. status;
- receiving 21 or more commander damage from a single opponent in Commander modes.

The player remains visible but receives an elimination state and skull or K.O. treatment. By default, a player with 10 poison counters is eliminated. For 30-life Two-Headed Giant-style play, the poison threshold is 15.

Toggling the K.O. status or correcting life or poison can restore the player.

---

## 3. Core Match Features

### 3.1 Life total tracking

Life controls are the primary interaction in every layout. The implementation tracks both the displayed life and a short-term change indicator, so recent gains or losses remain visible without opening the history.

The compact life-change history can show up to eight recent rows. Older rows scroll away from the visible stack. Each entry distinguishes the previous value from the signed change and the final current value.

For long or repeated touches, the app uses an increment/decrement implementation designed to avoid accidental duplicate updates.

### 3.2 Poison counters

Each player has an independent poison counter. The poison control is available in the player panel or player status dialog.

- normal lethal threshold: 10 poison counters;
- 30-life format or Two-Headed Giant threshold: 15 poison counters;
- poison counters reaching the threshold mark the player eliminated;
- the status section may show poison as `Poisoned x/10` or `Poisoned x/15`.

The exact lethal threshold is determined from the selected starting-life baseline.

### 3.3 Commander damage

For multiplayer EDH games, players can track commander damage received from each opponent. Commander damage is managed by source, so receiving 6 damage from player A and 3 from player B produces two separate values.

The player configuration dialog includes a Commander tab with a visual minimap of the table:

- select an opponent region to adjust damage received from that seat;
- use `+1` and `-1` controls;
- double-click or directly edit a numeric damage entry;
- see the two-image or single-image opponent background for quick recognition;
- use partner mode to track two commanders and their damage sources.

Changing an opponent-source counter may also update the receiving player's life total. This mirrors the normal interaction of commander combat damage.

2-player games omit the EDH commander panel because it is not useful in a standard duel.
In Commander modes, 21 or more damage from one opponent is treated as an elimination threshold.

### 3.4 Mana and Storm

The central Resources/Mana menu tracks all five Magic mana colors, waste/colorless mana, and the shared Storm counter. Mana and Storm counters are shared match resources rather than one independent counter per player.

Resource changes are included in game history so recent changes are reviewable and reversible.

### 3.5 Status effects

The player status section provides both numeric and boolean counters.

### Numeric counters

- Poison
- Energy
- Experience
- Rad
- Command Tax
- Ring Bearer
- Speed
- Acorn (optional)
- Ticket (optional)

Numeric controls show minus only when a value can decrease and plus only when a value can increase.

### Boolean status effects

- K.O.
- Monarch
- Initiative
- Ascend
- Day/Night
- Other optional status icons (Roturier)

Monarch and Initiative are unique table states: assigning them to one player removes them from the other players.

The Ring Bearer and Speed counters range from 0 to 4. The icon changes from uncommon to rare styling at the maximum.

### 3.6 Turn tracking

The app keeps the current-turn player and the number of turns played.

- the current player receives a visual highlight;
- the Next button advances to the next living player;
- eliminated players are skipped;
- a long press on the Next control goes back to the previous turn;
- the turn count advances when the initial starting player is reached again;
- the turn count can be used for cards or tournament limits that depend on rounds.

Turn changes are recorded in game history.

### First-player selection

The app can randomly select a starting player.

- a uniform random choice is available;
- custom weighted probabilities can be assigned to seats;
- a 3-player-or-larger game can require all active players to touch their panels before the choice is revealed, to make a little tension and display an animation before the game actually starts;
- the random selection can be animated in the randomizer dialog.

### 3.7 Turn timer

The optional per-turn timer defaults to two minutes and can be configured in Settings.

- an individual progress ring appears around the current player's timer;
- opening a global menu pauses the timer;
- closing the menu resumes it;
- it resets when play advances;
- clicking the timer can restart it manually;
- an alarm sound can be enabled;
- haptic feedback can signal completion.

The timer preference is independent of the global elapsed-game timer.

### 3.8 Global game timer

The central bar shows a countdown of the configured match duration and can continue into overtime after it reaches zero. The default is 90 minutes for multiplayer matches and 50 minutes for 2-player matches.

The global timer can be enabled or disabled without affecting the per-turn timer.

---

## 4. Player Configuration Dialog

Open a player's name or configuration control to display the player dialog. The dialog is organized into several tabs:

1. **Background**: solid colors, gradients, Scryfall cards, GIFs, and clear/reset options.
2. **Commander**: partner mode and damage received from each opponent.
3. **Status Effects**: numeric and boolean statuses.

The dialog follows the player's orientation when possible, keeping controls readable from the relevant seat. It may close through an in-app close button or the Android/browser Back gesture.

### 4.1 Player colors

Players can use one of the Magic mana-inspired colors or a two-to-twelve-color gradient. Tapping an already selected background color removes that choice and returns the player to the default background.

### 4.2 Card backgrounds

The card-background search uses Scryfall:

- search by card name or Scryfall query;
- select a specific printing or illustration;
- mark which result is already selected;
- use Choose at Random to pick a random result;
- with no current search, Random can select from the full Scryfall database;
- remember the selected artist and set name.

The app attempts to align the illustrated face with the top of the player area rather than stretching the card unnaturally.

### 4.3 GIF backgrounds

An optional GIF mode can search the [KLIPY](https://docs.klipy.com/) service. A local API key is required for this integration. GIF backgrounds can make the app more visually exciting, but animated images consume more battery and bandwidth.

### 4.4 Partner and side backgrounds

Partners and pairs of legendary cards can be represented by a dual-image background. The two images are divided and fitted according to the player panel or minimap orientation.

---

## 5. Layouts and Seating

The layout is selected in Settings and can change the table representation without losing saved player data.

| Player count | Available layouts                          |
| ------------ | ------------------------------------------ | --- |
| 2            | Two-player duel layout                     |
| 3            | Classic (`2 / 1`) or inverted (`1 / 2`)    |
| 4            | 2 x 2 matrix or 1 / 2 / 1 stacked          |
| 5            | Five-seat layout                           |
| 6            | 3 x 2 or alternate `1 / 2 / 2 / 1` layout  |
| 7            | Seven-seat layout                          |
| 8            | Classic (`1 / 2 / 2 / 2 / 1`) or sides (`4 | 4`) |

The layouts include orientation-specific player panels:

- bottom players face upward;
- top players are rotated 180 degrees;
- left or right players are rotated horizontally so their content can be read from the physical seat.

Where supported, whole player panels can be dragged to reorder seats. The drag interaction is intended for mobile and desktop input and updates the seat layout rather than creating or deleting players.

---

## 6. Central Menu

The central horizontal menu provides access to the functions used during an active match.

### 6.1 Randomizer

The Randomizer menu provides:

- D2, D4, D6, D8, D10, D12, D20, and custom dice;
- an animated dice roll;
- a coin flip;
- random player selection;
- replay of the last roll;
- the first-player randomization mode.

A normal click opens the dice menu. A long press on the dice/main control can select a random player or replay the last roll.

### 6.2 Coin flips

Coin-flip tracking can record a sequence of heads and tails, including:

- successive results;
- head/tail totals;
- longest head streak;
- longest tail streak;
- visual flip history.

### 6.3 Resources

The Resources menu tracks:

- colored mana;
- Storm;
- other counters enabled in Settings.

All changes are reflected in the active game history.

### 6.4 Game history

The optional Game History menu displays recent match actions. It tracks:

- life changes;
- poison changes;
- commander damage;
- status toggles and counters;
- resources;
- turns;
- cycle changes;
- game restarts;
- dice rolls.

Entries can be up to 500 events. Rapid changes are merged within a short time window to keep the log readable.

The history menu supports undo or restoration of a selected point. The stored snapshots include player state, resources, and relevant application state before and after resets or gameplay changes.

### 6.5 Emblems

The Emblems menu can display:

- The Ring;
- Start Your Engines!;
- Undercity / The Initiative;
- searched emblems;
- searched dungeons.

The view keeps a short list of recently selected emblems and can show either face of an emblem that has two faces.

For the four official adventure dungeons, the modal includes a complete room-zone overlay:

- Undercity;
- Tomb of Annihilation;
- Lost Mine of Phandelver;
- Dungeon of the Mad Mage.

Each dungeon has a passive Waiting Room across the top of the image. Resetting all Meeples places each player evenly across that Waiting Room; it does not mark a dungeon as explored or completed. The Waiting Room has no active or reachable-room border and a Meeple entering it for the first time must first move to that dungeon's designated first room.

Players can tap or click a room to move the currently targeted player, or long-press and drag a Meeple to snap it to a room while preserving the player's horizontal and vertical position inside that room. The overlay highlights only the selected player's current real room when that player is alone in it, uses that player's Meeple color, and also highlights valid next rooms from `nextRoomIds`. Shared rooms do not get the player-colored active border.

Meeple positions update immediately in the open modal, persist per player and per dungeon, and survive closing and reopening the modal. Legacy free `(x, y)` coordinates are migrated safely to the nearest or saved room. Resetting does not remove previously earned dungeon achievement progress.

Direct jumps to a final room count as both exploration and completion. The official-dungeon achievements track:

- the first visited real room in any official dungeon;
- the first final room reached;
- at least one real-room visit in all four official dungeons;
- completion of all four official dungeons.

### 6.6 Vanguard

When enabled, [Vanguard](<https://mtg.wiki/page/Vanguard_(format)>) support can:

- assign a random Vanguard to each player;
- optionally offer three choices and let the player keep one;
- search for Vanguard cards;
- open a large view of the selected Vanguard;
- apply the relevant starting-life or status setup to the match.

### 6.7 Treachery

[Treachery](https://mtgtreachery.net/) mode assigns hidden roles. It can display each player's role only when that player chooses to reveal it, or support a simpler Shogun role mode without role-card artwork.

The Treachery/Shogun menu and the hidden reveal state are separate from the public life table.

### 6.8 Planechase

[Planechase](<https://mtg.wiki/page/Planechase_(format)>) mode allows the app to show a planar die and change cards or planes after a turn or a manual roll.

### 6.9 Archenemy

[Archenemy](<https://mtg.wiki/page/Archenemy_(format)>) mode provides an encounter-style menu and extra damage tracking for Archenemy sessions.

### 6.10 Bounty

[Bounty](https://mtg.wiki/page/Bounty) support provides Outlaws of Thunder Junction bounty content and controls when the corresponding mode is enabled.

### 6.11 Day/Night

When enabled, the shared Day/Night state can be toggled from the central menu. The app displays a showcase animation for the current phase and records the phase change in history.

### 6.12 Roturier

The optional French-language Roturier mode alternates between two shared phases:

- Récolte;
- Culture.

The menu shows the current phase, and changing it displays a short card-themed showcase.

### 6.13 Combo search

The Settings menu includes a Commander Spellbook combo-search action. A search can use card names or combo text and can be filtered by color identity.

Results show the cards used, prerequisites, steps, and produced effects or results. Search results and card details can open the corresponding Commander Spellbook or Scryfall pages. On a device using Stream mode, combo requests can use the configured relay proxy.

---

## 7. Advanced Match Modes

### 7.1 Two-Headed Giant

The app can use a 30-life Two-Headed Giant-style setup. In this mode:

- poison is lethal at 15 rather than 10;
- 2-player layout rules can be applied;
- commander damage is evaluated according to the active format settings.

### 7.2 Hidden role variants

Vanguard, Treachery, and Shogun variants are intentionally isolated from basic life tracking:

- they can be enabled or disabled in Settings;
- they do not alter life unless their rules require it;
- private role content can be hidden until revealed;
- assigned roles persist until reset or a new game starts.

### 7.3 Synchronized relay/streaming view

The app contains a relay synchronization implementation. See [the relay server documentation](./relay-server/README.md) for details.
In stream mode, a controller can send a reduced game snapshot to a configured LAN relay:

- player count;
- active turn;
- player names;
- life totals;
- stable update timestamps.

The relay endpoint can be the local SvelteKit API or a remote server URL configured in Settings. Updates are debounced and deduplicated to avoid redundant network requests.

A stream client route is available under `/stream`. The route is intended for OBS/browser rendering and live overlay use.

This feature is under active development. Streaming is not yet a full cloud synchronization or OBS plugin system.

---

## 8. Settings

The Settings dialog is the main configuration hub.

### 8.1 Match settings

- 2-8 players;
- 20, 25, 30, 40, or custom starting life;
- 3-, 4-, 6-, or 8-player layout variants;
- negative life totals;
- partner or format-specific options.

Changing player count or starting life confirms the reset before it is applied.

### 8.2 Interface settings

- active-player glow;
- next-player button;
- resources button;
- randomizer button;
- game-history button;
- life-change stack;
- flame and poison-bubble animations, which can be independently disabled to save battery (both are enabled by default);
- underlining of 6, 8, and 9 in displayed numbers;
- language selection.

Settings also provides a live search field. It filters setting rows and section content as the query is typed, highlights matching text and aliases, reports when no setting matches, and supports clearing the query or pressing Escape to clear it. Search aliases include the Scryfall card search, Commander Spellbook combo search, rules-document links, synchronization, and the most commonly used settings.

The app includes English, French, Spanish, German, Italian, Portuguese, Japanese, Dutch, Polish, Russian, Turkish, Korean, Greek, and Chinese locale files. Translation completeness or quality can vary for AI-generated translations. Only the French and the English translations are manually verified. The app uses the browser's language preference by default, but the user can override it in Settings.

### 8.3 Feedback settings

- haptic feedback;
- gameplay sound effects;
- contextual fun messages;
- turn timer sound;
- wake-lock/screen stay awake.

### 8.4 Timer settings

- per-turn timer enabled;
- per-turn duration;
- per-turn completion sound;
- global game timer enabled;
- global game timer duration.

### 8.5 Optional menus and modes

- Emblem menu;
- Vanguard menu;
- Treachery menu;
- Bounty mode;
- Planechase menu;
- Archenemy menu;

- Acorn mode;
- Ticket mode;
- Roturier mode;
- Stream mode.

### 8.6 Starting-player probabilities

Starting-player selection can use weighted probabilities instead of a uniform choice. Each seat can receive a percentage-like weight. If all weights become invalid or sum to zero, the app falls back to uniform probabilities.

### 8.7 Reset and storage

The Settings menu can clear persisted browser storage after confirmation and reload the app. Reset storage removes:

- app settings;
- resource counters;
- application state;
- players;
- emblem state;
- Vanguard state;
- game history;
- achievements and progress.

---

## 9. Game History and Statistics

### 9.1 Match-history log

Every important game action is assigned a timestamp and type. The history is capped to 500 entries and is stored locally.

Typical entries include:

- `+4 life` for a player;
- `-6 life` for a player;
- poison counter changed;
- status counter changed;
- commander damage from a specific opponent;
- next or previous player;
- mana or resource changes;
- dice roll;
- Day/Night or Roturier cycle change;
- match restart.

Rapid repetitions are merged when they belong to the same player and type.

### 9.2 Undo and restore

The history menu can restore the full player/resource/app-state snapshot for a selected restart or turn event. It is intended to correct mistakes rather than serve as permanent cloud match storage.

### 9.3 Completed-game statistics

The app records completed match duration and winner/draw status in local state. On restart, it attempts to detect the winner from the remaining alive players or asks the user to choose.

### 9.4 Per-turn time

The app can measure time spent by each player and calculate a percentage of total game time. This is used for turn statistics and the in-app history view.

### 9.5 Achievements

Achievements are stored separately from match state. They remain available after a match restart and are reset only by clearing local storage.

Examples include elimination, life gain, poison, commander damage, match winner, and perfect-draw tracking.

Dungeon achievements add persistent progress for four official dungeons: first real-room exploration, first final-room completion, exploration of all four, and completion of all four. Progress is deduplicated, displayed as `X / 4`, and saved with achievement state. Waiting Room moves, repeated visits, dungeon switching, and pawn resets do not erase previously earned progress.

---

## 10. Feedback and Visual Effects

### 10.1 Haptic feedback

Haptics provide a short confirmation for life changes, menu actions, timer limits, random selection, and major gameplay events where supported by the device browser or Capacitor runtime.

Haptics are optional and should be enabled only for supported devices.

### 10.2 Sound effects

Gameplay sounds can accompany:

- major life changes;
- large commander damage changes;
- elimination;
- victory;
- turn timer completion.

The app stores the sound setting in app preferences.

### 10.3 Fun messages

Contextual messages can appear after:

- large life gain;
- large life damage;
- commander damage changes;
- player K.O.;
- victory.

The message is placed in the receiving player's orientation where possible. On crowded 5-8-player layouts, it can instead appear centered with the affected player's seat orientation.

### 10.4 Danger and eliminated states

The player panel applies a red pulse or radiant overlay near the elimination threshold. The threshold is format-aware:

- 20-life games consider the player in danger below 8 life;
- 40-life games consider the player in danger at or below 10 life;
- poison danger begins above 80 percent of the lethal threshold.

Eliminated players retain their custom image or gradient beneath a translucent dark K.O. overlay.

### 10.5 Active-player glow

The active player's panel can receive a golden or glowing border. It can be disabled when the next-player button is hidden or when a device is overloaded by visual effects.

---

## 11. Mobile, PWA, and Android

### 11.1 Browser use

The app works in modern mobile and desktop browsers. Landscape or portrait behavior is not identical across every browser. Portrait mode is preferred for the supplied layouts.

Mobile UI protections include:

- pinch zoom disabled;
- long-click browser/share menu disabled;
- full-screen application sizing;
- wake lock and screen keep-awake support;
- portrait orientation lock where the browser allows it.

### 11.2 PWA installation

The app provides a web manifest and service worker/PWA support. Installation availability depends on the browser and operating system.

The PWA can be installed from supported Chromium-based browsers on desktop or Android.

iOS/iPadOS PWA installation should be considered browser-dependent and is not verified for every Safari release or device configuration.

### 11.3 Android APK

The Android app is built through Capacitor. Signed APKs are published through GitHub Releases. Android installation may require allowing installation from unknown sources.

The app has edge-to-edge, status-bar, camera, keyboard, haptic, and wake-lock integration for Android builds.

### 11.4 Offline behavior

The web app and PWA may use cached application assets. Live Scryfall card searches and KLIPY GIF searches require an Internet connection. Availability of an already loaded remote background while offline depends on the browser cache and is not guaranteed.

---

## 12. Persistence and Data

The app uses a browser-local persistence wrapper with local storage. Typical keys include:

- `appSettings`;
- `players`;
- `appState`;
- `resourceCounter`;
- `emblemState`;
- `vanguardState`;
- `gameHistory`;
- `achievements`;
- `achievementUnlockDates`;
- `achievementProgress`.

The app is local-first. It does not require an account for normal use.

Cloud synchronization, online multiplayer, and permanent backup are not implemented. Clearing browser storage or reinstalling the PWA/Android app can remove unbacked-up data.

---

## 13. Development and Deployment

### 13.1 Technology stack

- SvelteKit 2;
- Svelte 4;
- TypeScript;
- Tailwind CSS;
- Vite;
- Vitest;
- PWA Vite plugin;
- Capacitor 8 for Android;
- Scryfall for card data and images;
- KLIPY for optional GIF search;
- a small Node relay server for stream-state publishing.

### 13.2 Development commands

```bash
npm install
npm run dev
npm run build
npm run preview
npm run check
npm run test
npm run lint
npm run format
```

The development server normally starts on `http://localhost:5173`, unless that port is already in use.

### 13.3 Static deployment

The static build is generated in `build/`. It can be deployed to GitHub Pages, Vercel, Netlify, Cloudflare Pages, object storage, or any static web server.

GitHub Pages deployment and Android release builds are handled by workflows in `.github/workflows/`.

### 13.4 Relay server

The optional relay server is located in `relay-server/`. It receives game-state snapshots and exposes a view route for OBS or other browser-based streaming tools.

---

## 14. Troubleshooting

### Life does not update

- verify that an old touch or long-press is not still active;
- reload once to restore the persisted player state;
- avoid pressing exactly while an animated life-change handler is running.

### Player count or life changed unexpectedly

Changing player count or starting life confirms a reset. If the reset was not intended, use the history menu where a restart snapshot is available.

### Card backgrounds do not load

- check Internet connectivity;
- verify the Scryfall request syntax;
- clear or re-run the search;
- use Choose at Random if the search result set is empty.

### GIF search is unavailable

The GIF mode requires a valid KLIPY API key. It is disabled or unavailable when no key is present.

### Saved state is missing

Browser local storage may have been cleared, private-browsing storage may have been discarded, or a different browser/profile is being used. Android and PWA installations are also independent storage contexts.

### The turn timer seems paused

This is intentional while a global menu is open. Closing the menu resumes the turn timer.

### The app does not install as a PWA

PWA installation depends on HTTPS, a supported browser, and the web manifest/service worker. GitHub Pages and localhost HTTPS are the preferred environments for testing installation.

---

## 15. Feature Status and Roadmap

The roadmap uses unfinished and experimental items alongside fully implemented features. The labels below describe the status of major areas rather than the implementation confidence of every sub-feature.

| Status      | Meaning                                                                          |
| ----------- | -------------------------------------------------------------------------------- |
| Implemented | Present in the application and persisted or usable in normal gameplay            |
| Partial     | A core implementation exists, but the workflow or overlay is still being refined |
| Unfinished  | Listed in the roadmap and not yet a complete supported feature                   |

Most basic and advanced gameplay features are implemented. The project roadmap continues to track smaller UX refinements and future experiments.

Implemented areas include:

- 2- to 8-player layouts;
- life, poison, mana, Storm, and each in-game status effects;
- commander tax, and commander and 2-partner damage;
- turn and timer tracking;
- custom backgrounds;
- game history and undo;
- achievements!
- Day/Night and Roturier cycles;
- EDH variants: Planechase, Archenemy, Emblems & Dungeons, Vanguard, Treachery & Shogun, and Bounty;
- PWA and Android packaging;
- internationalization;
- relay-oriented stream state.

Planned or unfinished areas include:

- **Partial:** fully refined Scryfall background cropping on _every layout_;
- **Unfinished:** scry notifications for multiplayer first-turn rules;
- **Unfinished:** 4 Seasons emblem support;
- **Partial:** live LAN relay and stream overlay workflow;
- **Unfinished:** cloud sync;
- **Unfinished:** internet multiplayer;
- **Unfinished:** additional analytics beyond the current match statistics.

See [TODO-ROADMAP.md](./TODO-ROADMAP.md) for implementation history and future ideas.

---

## 16. Existing Screenshots

The repository contains illustrative images and GIF demonstrations.

| Screenshot      | Preview                                                                                      |
| --------------- | -------------------------------------------------------------------------------------------- |
| Main demo 1     | [![Main demo 1](screenshots/screenshot-demo-1.png)](screenshots/screenshot-demo-1.png)       |
| Main demo 2     | [![Main demo 2](screenshots/screenshot-demo-2.png)](screenshots/screenshot-demo-2.png)       |
| Main demo 3     | [![Main demo 3](screenshots/screenshot-demo-3.png)](screenshots/screenshot-demo-3.png)       |
| Main demo 4     | [![Main demo 4](screenshots/screenshot-demo-4.png)](screenshots/screenshot-demo-4.png)       |
| Main demo 5     | [![Main demo 5](screenshots/screenshot-demo-5.png)](screenshots/screenshot-demo-5.png)       |
| Main demo 6     | [![Main demo 6](screenshots/screenshot-demo-6.png)](screenshots/screenshot-demo-6.png)       |
| Main demo 7     | [![Main demo 7](screenshots/screenshot-demo-7.png)](screenshots/screenshot-demo-7.png)       |
| Animated demo 1 | [![Animated demo 1](screenshots/screenshot-video-1.gif)](screenshots/screenshot-video-1.gif) |
| Animated demo 2 | [![Animated demo 2](screenshots/screenshot-video-2.gif)](screenshots/screenshot-video-2.gif) |

The roadmap explicitly lists regenerating these screenshots as an unfinished task because older images may not reflect the latest layout and UI.
