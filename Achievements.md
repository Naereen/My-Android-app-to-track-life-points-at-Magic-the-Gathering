# Achievements

This guide lists every achievement in the app. Titles and descriptions below use the English localization.

## Original combat achievements

| Achievement         | Internal ID           | Normal unlock method                                          |
| ------------------- | --------------------- | ------------------------------------------------------------- |
| First Blood         | `first_blood`         | Eliminate your first opponent.                                |
| Triple Threat       | `triple_threat`       | Eliminate three opponents during the same turn.               |
| Life Well Lived     | `life_well_lived`     | Gain at least 40 life across one turn.                        |
| Sneaky Snake        | `sneaky_snake`        | Poison-kill three or more opponents during the same turn.     |
| Turn Veteran        | `turn_veteran`        | Reach 50 turns.                                               |
| Match Winner        | `match_winner`        | Win a match.                                                  |
| Phoenix Rising      | `phoenix_rising`      | Gain at least 30 life after starting at 10 life or less.      |
| Glass Cannon        | `glass_cannon`        | Deal at least 20 damage during the same turn.                 |
| Century Club        | `century_club`        | Reach 100 life.                                               |
| Poison Professional | `poison_professional` | Give a player at least 10 poison counters.                    |
| Commander Veteran   | `commander_veteran`   | Deal at least 21 commander damage to a player.                |
| Monarch Maker       | `monarch_maker`       | Become the Monarch.                                           |
| Status Collector    | `status_collector`    | Activate three different status effects during the same turn. |
| Turn Marathoner     | `turn_marathoner`     | Reach 100 turns.                                              |
| Tenfold Champion    | `ten_match_wins`      | Win 10 matches.                                               |
| No Mercy            | `no_mercy`            | Eliminate four opponents during the same turn.                |
| Perfect Draw        | `perfect_draw`        | Finish a match as a draw.                                     |

## New game-mode achievements

| Achievement                                        | Internal ID              | Normal unlock method                                                                                                                                                                              |
| -------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Krark's Thumb                                      | `krarks_thumb`           | Open the coin-flip tracker, set at least one Krark thumb, then perform a flip.                                                                                                                    |
| Day/Night Full Cycle                               | `day_night_full_cycle`   | Enable Day/Night mode, switch from Day to Night, then switch back to Day.                                                                                                                         |
| Roturier Full Cycle                                | `roturier_full_cycle`    | Enable Roturier mode, switch Culture to Récolte, then back to Culture.                                                                                                                            |
| To infinity and beyond                             | `infinite_life`          | Set or reach `+Infinity`/`+oo` life. The app unlock check requires the explicit infinite-life sentinel; raw JSON is never used to persist `Infinity`.                                             |
| You're a real Platinum Angel, aren't you?          | `negative_life_survival` | Enable the global “allow negative life” setting or the target player's per-player negative-life setting, then reach a negative life total while that player is not eliminated.                    |
| Player Panel Drag & Drop                           | `player_panel_drag_drop` | Drag one player panel onto a different seat. Mere pointer-down or dragging to the same seat does not unlock it.                                                                                   |
| Marty! We have to go back!                         | `game_log_undo`          | In Game History, undo the latest entry or restore a game-log point and thereby cancel later changes.                                                                                              |
| Of course there are charts, who do you think I am? | `life_total_chart`       | Open the Life Chart button in Game History.                                                                                                                                                       |
| Who plays slowly here?                             | `turn_timers_stats`      | Open the Turn Time Stats view in Game History.                                                                                                                                                    |
| Statistics Cleanup                                 | `statistics_cleanup`     | Open Multi-game Stats and confirm Clear All Game Records. In French the title is the joke “Du passé faisons table en marbre”; in every other locale it uses the plain title “Statistics Cleanup”. |

## Connectivity and streaming achievements

| Achievement            | Internal ID              | Normal unlock method                                                          |
| ---------------------- | ------------------------ | ----------------------------------------------------------------------------- |
| P2P Connection         | `p2p_connection`         | Complete a host/guest P2P WebRTC data-channel connection with another device. |
| Broadcast Relay Server | `broadcast_relay_server` | Enable Stream Mode / the Broadcast Relay feature at least once.               |

## Emblems and Dungeons

| Achievement         | Internal ID           | Normal unlock method                                                                                     |
| ------------------- | --------------------- | -------------------------------------------------------------------------------------------------------- |
| Emblem Modal        | `emblem_modal`        | Open a card that is classified as an Emblem.                                                             |
| Dungeon Modal       | `dungeon_modal`       | Open a card that is classified as a Dungeon.                                                             |
| Dungeon Meeple Move | `dungeon_meeple_move` | In a Dungeon, drag a player's meeple to a position measurably different from its previous room position. |

## Scryfall achievements

For the three panel achievements, first perform a successful or attempted Scryfall search from within the app.

| Achievement       | Internal ID         | Normal unlock method                                          |
| ----------------- | ------------------- | ------------------------------------------------------------- |
| Scryfall Search   | `scryfall_search`   | Submit a non-empty Scryfall search.                           |
| Scryfall Rulings  | `scryfall_rulings`  | Open Gathering Rulings for a card after searching.            |
| Scryfall Editions | `scryfall_editions` | Open the Editions/Printings panel for a card after searching. |
| Scryfall Legality | `scryfall_legality` | Open Formats Legality for a card after searching.             |

## EDH variant achievements

| Achievement              | Internal ID              | Normal unlock method                                                                                                                     |
| ------------------------ | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Shogun / Treachery Roles | `shogun_treachery_roles` | In Shogun or Treachery, reveal/view every distinct role: Leader/Shogun, Guardian, Assassin, and Traitor. Progress persists across games. |
| Vanguard Roles           | `vanguard_roles`         | In Vanguard mode, choose or open every distinct Vanguard role/card. Progress persists across games.                                      |
| Bounty Claim             | `bounty_claim`           | Reveal, activate, or claim at least one Bounty in Bounty mode.                                                                           |
| Planechase Die           | `planechase_die`         | Roll the planar die in Planechase.                                                                                                       |
| Archenemy Scheme         | `archenemy_scheme`       | Change the active scheme in Archenemy mode by revealing, advancing, or choosing another scheme.                                          |

## Timer achievements

| Achievement         | Internal ID           | Normal unlock method                                                                                                 |
| ------------------- | --------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Turn Timer Overtime | `turn_timer_overtime` | Enable the turn timer, let it cross from positive seconds to zero or negative overtime, and only trigger once.       |
| Game Timer Overtime | `game_timer_overtime` | Enable the total game timer, let it cross from positive seconds to zero or negative overtime, and only trigger once. |

## Ring and Speed achievements

| Achievement   | Internal ID     | Normal unlock method                                                    |
| ------------- | --------------- | ----------------------------------------------------------------------- |
| Ring Level 4  | `ring_level_4`  | Reach level 4 on a player's Ring of the Ring/Tempts You status tracker. |
| Speed Level 4 | `speed_level_4` | Reach level 4 on a player's Start Your Engines/Speed status tracker.    |

## Mana and Storm achievements

| Achievement           | Internal ID             | Normal unlock method                                                  |
| --------------------- | ----------------------- | --------------------------------------------------------------------- |
| A curious mage        | `curious_mage`          | Open the Mana/Storm counter modal view for the first time.            |
| Ruby storm specialist | `ruby_storm_specialist` | Store at least 3 red mana in the Mana/Storm counter modal view.       |
| That's a long turn    | `long_turn`             | Store at least 4 storm counters in the Mana/Storm counter modal view. |

## Localization notes

- The Infinite Life English and French titles are explicitly translated:
  - English: `To infinity and beyond`
  - French: `Vers l'Infini, et au delà !`
- Negative Life uses the title `You're a real Platinum Angel, aren't you?`.
- The Statistics Cleanup title is a French-only joke:
  - French: `Du passé faisons table en marbre`
  - English and every other locale: `Statistics Cleanup`
- All locale JSON files expose the same achievement key set.
