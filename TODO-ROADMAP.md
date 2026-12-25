# TODO / Roadmap

This file is a life list of features to implement, bugs to fix, and improvements to make to the app.

Instead of using a proper issue tracker (e.g. GitHub Issues), at first I preferred to keep everything in this single file, easier to manage offline for a small personal project like this one.

---

## "Small" improvements to the usability of the app

- [x] Maximize to full screen on mobile devices: the "window" should take all the screen space, especially on the left/right sides

- [x] Write a `manifest.json` for PWA support

  - [x] It had MANY issues! I think I fixed them all now.
  - [x] Test installing the PWA on desktop (Windows, macOS, Linux)
  - [x] Test installing the PWA on Android devices
  - [x] Test installing the PWA on Apple devices (iOS/iPadOS) - TODO: I need an Apple device for that! I tested on an iPhone of a friend, and they don't support installation of PWA, this settles that!

- [x] Turn off the zooming on mobile devices (pinch to zoom), as it breaks the UI
- [x] Turn off the feature of mobile devices to shut down the screen after some time of inactivity (it breaks the immersive experience of the games)

- [x] Turn off the feature of mobile devices to show the "download / share / print" menu on long click (it breaks the UI)

- [x] Reduce the vertical space taken by the "ressources" menu (mana/storm symbols) ==> NOPE
- [x] Increase the font-size of the names of the players, especially on mobile devices. DONE but don't do it too much!

- [x] When showing the playerName, truncate it to max 20 characters, in order to be sure that it will not be too large?

- [x] Add an animation showing the dice D6/D8/D10/etc rolling a little bit (like for 1 seconds, 6 different results appearing one after the other, before showing the final result).

  - [x] the animation is implemented, but so far it shows the maximum face of the dice (eg. a face showing 20 for a D20), and a number moving randomly, below this face of the dice.
  - [x] What I want is more subtle and more interesting: I want the face of the dice to change during the animation, showing different faces of the dice, and not only the maximum face. I also want to completely remove the number being displayed below the face of the dice, as it is not very useful and it can be confusing, especially for D20 dice, where the maximum face is 20, but the result can be 1, which is very different from 20. So I want to show only the face of the dice during the animation, and not the number below it.
  - [x] J'aimerais que le texte qui affiche la face du dé soit mis dans une couleur bien flashy (e.g. doré) quand l'animation de rotation du dé se termine. Pourquoi ? J'aimerais que cela montre bien la fin de l'animation.

- [x] Improve the Randomizer menu: make the long-click hint more compact, simplify the custom number panel, and clean up the surrounding labels.

- [x] Tighten the Settings menu layout and make the labels a bit more compact.

- [x] Refine the minimap rotations and tile placement for commander-damage views in the PlayerDataModal, especially for 3-, 4-, 6-, 7-, and 8-player layouts.

- [x] In the different menus (Randomizer, ManaStorm, etc.), the status effects should NOT be displayed for the player 1 (the one in the bottom).

- [x] Add the Beleren2016-bold font for the player' names.

- [x] ONLY FOR THE TWO-PLAYERS MODE: do not include the EDH damage panel (in the PlayerDataModal.svelte) and remove all the inclusions of the CommanderDamage svelte component (**only for the 2-player mode**).

- [ ] Regenerate all the screenshots for the README documentation, as they are already a bit old and don't reflect the latest design of the app.

- [x] Also log all the changes made manually from the mana/storm panel, like +1 red mana, +1 storm count, etc ; in the game history panel.

- [x] Add a "Planar die" to use with the PlaneChase mode (for now, of another app)

## State saving improvements

- [x] Save the state in the local storage of the browser, so that reloading the page does not reset everything
  - [x] Save the app settings (number of players, starting life total, etc.)
  - [x] Save the players state (life totals, commander damage, etc.)
  - [x] Add a button to reset the local storage (clear saved settings and game state)

---

## DONE - Translating the app : 5 languages so far!

- [x] Add internationalization (i18n) support

  - [x] English (default)
  - [x] French (my native language)

- [x] Add more languages, if the technical framework is working well:

  - [x] Spanish
  - [x] German
  - [x] Italian
  - [x] Portuguese
  - [x] Japanese? I did't care: I can't verify it AT ALL, so I don't see the point.
  - [ ] Others? Theyre is now Russian, Chinese, Nederlands, Polish, Turkish and Korean. I can't verify them myself, but they are translated by the LLM...
  - [ ] Others? Same remark.

- [x] Add a language selection menu in the settings dialog
  - [x] Reduce the size ot the labels of each language

---

## Bugs fixing:

- [x] Fix the bug where the "download / share / print" long click menu appear (on mobile devices)
- [x] When throwing a die, the result is displayed too close to the die icon, space then a bit more!

- [x] Fix a weird bug: when clicking fast on +1/-1 buttons, sometimes the life points are not updated correctly or the update continue to happen after releasing the button (worse with long clicks). I couldn't reproduce this bug anymore...

- [x] enable again the day/night switch setting in the player status effects, which is currently disabled because I was lazy to implement the day/night cycle feature, but I want to enable it again (some day), even if the day/night cycle is not implemented yet, as it can be useful for players to track this status effect, even without the full day/night cycle feature.

- [x] When editing the life total of a player (by double clicking on it), for the PlayerHorizontal layout, the edition menu should face the user (so it has to be 180deg rotated if the orientation===right I guess?)

### About the ServiceWorker.js script

- [x] There is a bug in the ServiceWorker.js script, which is generated by the Vite PWA plugin, but I don't know how to fix it yet. It doesn't seem to cause any issue for the app, but it is still a bug that should be fixed.

### The +2/-2 bug

- [x] On mobile (on my tablet) right now, when doing a very short touch (click) on the +1/-1 buttons, it sometimes adds/subtracts 2 points at once instead of 1 point at a time.
- [x] It seems it's like a riddle to solve: if I fix that, the web-desktop view doesn't work, and the opposite holds also.

### The "and also shuffle players' positions" option, in the "Restart the Game" panel, was totally bugged!

- [x] When clicking on "Restart the Game" button, with the "and also shuffle players' positions" option enabled, the players' positions are not shuffled at all, instead random new players outside of the interval [1...nbPlayers] seem to appear! This is a serious bug, as it makes this option completely useless. This bug is present in all modes (2-player, 3-player, 4-player, 5-player, 6-player). It seems to be fixed!

### The active player "glowing effect"

- [x] When enabling the "active player glowing effect" setting, the glowing effect is not displayed correctly for the right/left facing players (player 3 in 3-player mode, player 3 and 4 in 4-player mode, etc). Currently, the glow effect is correctly displayed, but it disable the button on the playerName that opens the PlayerDataModal. This is a serious bug. This bug is not present for the bottom/top facing players (in various modes).

- [x] When "spinning" to select a random starting player or a random player, temporarily disable the "glowing effect" for the active player, as it can be confusing with the "spinning" animation of the randomizer, which also use a glowing effect. This is a minor issue, but it can improve the user experience.

### The image background

- [x] The card search form seems to be broken sometimes: for instance, searching for _Jace Beleren_ fails completely, even though there are many cards with this name in the Scryfall database.

- [x] The card search form is kinda broken, because it constantly tries to fill its content with the playerName. Fix this, by removing this default feature as soon as the <input> form is being edited!

- [ ] FIXME: Fix the bug where, when selecting a card as background, the image is not properly aligned and doesn't cover the entire background area (the top of the illustration should be aligned with the top of the background area, not cropping the card image if needed). I don't know how LifeTap does it, but I want a clean result like it.
  - [x] Right now, my settings work fine on my smartphone and tablet, so I'll stop working on that aspect right now.
  - [ ] This bug is almost fixed, but not for all the different modes (3-player, etc).

#### All layouts display now weirdly the backgrounds, on screensizes different from the one of my smartphone

I was making all my tests on my own smartphone, and apparently the different manually-chosen parameters for the sizes (height/width) and zooms are WRONG for other screensizes.
Fixing this is going to be hard, but crucial! I need to find a way to make the display of the background images and the panels more responsive, so that it works well on all screensizes, from small mobile devices to large desktop screens.

### The 4-player secondary layout bug

- [x] In 4-player, when switching to the secondary layout (the "1 / 2 / 1" layout, the secondary layout mode (the one which is not 2 players on each side of the table)), some overlay panels are not displayed correctly.

- [x] In this layout, the "K.O." player dark overlay is displayed with a stronger "z-index" that it should have? So when a player is K.O.'d, the "K.O." overlay is displayed above all the other panels, including the "edit player" panel, which makes it impossible to edit a K.O.'d player. This bug is not present in the default layout (the "2 x 2" layout), only in the "1 / 2 / 1" layout.

- [x] In any layout, the "K.O." player dark overlay should be clearly visible, with a strong "z-index" (below the dark gray overlay). Right now: when a player is K.O., its background (color gradient or color background) panel is NOT shown as grayed or darker. Fixed by removing the opaque `bg-player-dark` background from the inner content div (which was sitting above the semi-transparent dead overlay at z-10, hiding it completely).

### Disable the auto-kill by EDH Commander damage, for 2-player mode

- [x] Disable the auto-kill by EDH Commander damage, for 2-player mode!

### Random names when starting a fresh game

- [x] I want to : 1) select a random name (DONE), 2) select a random background image for a Scryfall request like "is:commander randomName", in order to start automatically with a very pretty setup for each player, with a random name and a random background image that matches this name (e.g. if the random name is "Jace", the background image will be a random Jace planeswalker). This is a fun feature that can make the start of the game more exciting and immersive, as each player will have a unique and random setup. It can also be useful for players who don't want to spend time customizing their player panel at the beginning of the game, and just want to start playing quickly with a nice setup.

---

## Player status and visualization improvements

- [x] Dead player icon: when a player is dead (life <= 0 or poison >= 10), show a skull icon next to their name, and gray out their life total

  - [x] Allow a player to not be dead if life is below 0 (e.g. with a "Lich's Mastery" effect), by adding a toggle for that feature, in the player edit dialog (playerwise)
  - [x] Allow negative life totals! (global setting)

- [x] Replace all `window.confirm` calls with custom modal dialogs integrated in the app, much nicer and prettier

- [x] Add a « about section » at the bottom of the settings menu, with:

  - [x] App version, name of the author, license
  - [x] Huge thank you to Mike Bourkas for the Lifetap app, which this is a personnal clone of
  - [x] Link to the GitHub repository
  - [ ] ?? Link to the Google Play Store page (when published)
  - [x] Link to a way to reach me out by email (also possible: Google Forms or similar)

- [x] Keep the small "medal" which indicates who started the game, during all the game (not only at the beginning)

- [x] Add a way to directly set the life total to a specific value, in the player pane. This is a new feature from LifeTap app!

- [x] Improve the text contrast of the life total number, especially on mobile devices (hard to read sometimes) : add a white shadow, and make it bold

- [x] In the PlayerDataModal.svelte, allow to scroll all the window, but keep the top always visible (fixed position). Do this by allowing the modal content to scroll, but not the modal header.
- [x] In the PlayerDataModal.svelte, add a third virtual "tab" (first two are Backgrounds and Colors), the "status_effects" should live in a separate pseudo tab view, to save some space?

- [x] In the PlayerDataModal.svelte, when selecting a card from Scryfall as background, after a search success, add a "Choose at random" button to pick a random card from the search results (instead of having to pick one by one). Also translate into fr/es/it/de the "Choose at random" text.

  - [x] If there is not yet a research result, clicking on this button shouldn't do nothing, it should just chose a random card from the full Scryfall database (just one random card from the entire database of cards/illustrations). The function is already implemented in the Scryfall utils (`randomCards`), just need to call it here when there is no search result yet.

- [x] Add a small section on the bottom of each player panel to show the current status effects on that player

  - [x] E.g. "Poisoned X/10", "Monarch", commander damage from the opponents, etc.
  - [x] Maybe even use small icons for that?
  - [x] List of boolean status effects (e.g. "Monarch"): Monarch, Initiative, Ascend, Day/Night, K.O.
  - [x] List of numeric status effects (e.g. "Poisoned 3/10"): Energy, Experience, Poison, Rad, Command Tax
  - [x] When clicking the "K.O." status effect, it should change the player's isDead status (gray out life total and skull icon)
  - [x] Improve this section visually, make it prettier with **nicer icons**
  - [x] Improve this section visually, make it prettier with **better layout**

- [x] For the "Ring Bearer" and the "Speed" status, if the value reaches the maximum (4), the icon should switch from "ss-uncommon" to "ss-rare" (with a golden gradient), to show that the maximum has been reached. This is a nice visual feedback for these two status effects, as they have a maximum value of 4.

- [x] Improve the following boolean status effects, as only one player can have them at a time: Monarch, Initiative. So when one player gets it, remove it from all the other players automatically.

- [x] Harder to track: implement the Commander Damage tracker (from each opponent).

  - [x] Move the localisation of the boolean/numerical status effects to this new section at the bottom of each player panel, or in the player's name (before/after), depending on whether the boolean information is unique among players (Monarch, Initiative) or not (Ascend, etc)
  - [x] After, make this section visually appealing, make it prettier (nicer icons, better layout, etc.)

- [ ] WIP: finalize the EDH partner mechanic for multiplayer, including the correct commander-damage view rotations and markers.

- [x] Add support for the poison counter: you can die to them!

  - [x] A +1/-1 button for poison counter, in the "commander damage" section, like the Lifetap app
  - [x] Add a way to increment/decrement poison counter with clicks on some buttons in the player panel (like for life total)
  - [x] Show the poison counter next to the life total, as soon as it is > 0
  - [x] When poison counter >= 10, the player is dead (show the skull icon, gray out their life total)

- [x] Increase font-size and change color to full-white with a shadow, for the -X/+X numbers that appear when changing life total, to improve visibility on mobile devices or on image backgrounds

- [x] Add a compact in-panel history stack for life changes (max 8 lines): show previous score with strikethrough and signed delta (+/-), with the current score as the last non-struck row.

- [x] Rotate to the left/right or 180deg the CONTENT of the panel showing the status effects, depending on the player's position, so that the text is always readable (not upside down or left/right).

- [x] Move the unique status effects (Monarch, Initiative) to the player name area, before/after the player's name, with a small icon, so that they are always visible and don't consume too much space in the status effect section at the bottom of the panel. This will also make it easier to implement the "rotate the content of the status effect section" feature, as there will be less text to rotate.

  - [x] In the "status effect" panel in the PlayerDataModal.svelte, allow to double-click on any number damage entry to directly set the commander damage from this opponent to a specific value, instead of having to click many times on the +1/-1 buttons. This is a new feature, and it can be useful for Commander games! For instance, adding +54 energy counters, one by one, is long and boring.

- [x] In the "status effect" edition panel in the PlayerDataModal.svelte, update the following line in order to keep a good-looking display of the **- VALUE +** buttons, even if the VALUE is more than ONE digit long.

- [x] In the "status effect" panel, for the PlayerHorizontal.svelte and the right-facing players (player 3 in 3-player mode, player 3 and 4 in 4-player mode, player 3/4/5/6 in 5/6-player mode), everything is nice except the detail that the icons appear **after** the text, and not before the text, which is a bit weird. This is because of the "rotate the content of the status effect section" feature, which rotates everything (text and icons) to make it readable, but it also rotates the order of the icons and the text. To fix this, we could add a special case for these right-facing players, to display the icons before the text, even after rotating the content of the status effect section.

- [x] A long-click on the dice randomizer button in the main UI should launch the "select a random player" feature. Also document this, in the randomizer menu, with a small text "Long click on the dice to select a random player!" (translated in fr/es/it/de/pt/etc).

- [x] FIXED: the customDice was broken

- [x] Implement a way to know whose turn it is: store it in the app state, and add one button to proceed to the next player's turn

  - [x] A button to advance to the next player's turn, it should be located in the middle of the buttons for mana and randomizer?
  - [x] An independent button to go back to the previous player's turn would consume too much screen space, so just use a long click on the previous button, that will be enough!
  - [x] Show the current player's turn somewhere on the screen (prefix this player's name with "▶" or something like that)
  - [x] If a player is dead, skip their turn when going to the next player's turn

- [x] If the settings "show_next_player_button" is disabled, force a disable of the other setting "enable_current_player_glow", as it doesn't make sense to show the player glow in gold, if it's impossible to go to the next player turn!

- [x] Implement a counter of the number of turns. It can be an integer between 0 and 99. It should be displayed next to the "▶" « next turn » button (in the gray-colored circle). In this section of the global horizontal menu, show the number of turns that have been played, starting from 1 at the beginning of the game, and incrementing by 1 each time the "next turn" button is clicked enough so that the initial starting player is the active player again. This can be useful for players to track the number of turns, especially for certain cards that have effects based on the number of turns (e.g. "[Serra Avenger](https://scryfall.com/card/tsp/40/serra-avenger)"), or for tournament games where there is a time limit of (60 minutes or) 12 turns, etc.

- [x] Implement a timer for each turn (like in Lifetap app). This feature should be optional, as it can be annoying for some people, especially if they are not used to play with a timer, but it can be useful for people who want to play with a timer, or for tournament games.

  - [x] A way to set the timer duration (global setting). By default, it should be 3 minutes by turn.
  - [x] Show the remaining time for the current player's turn: show it in the top left corner of the player's panel, with a small circular progress bar around it, to show the remaining time visually.
  - [x] (Strong) haptic vibration feedback, when the time is up
  - [x] ? and play a discrete tiny alarm sound, when the time is up?
  - [x] The timer gets reset every time a global menu is opened, this is a serious bug, as it can be used to "cheat" by opening the menu to reset the timer, so it should be fixed as soon as possible. The timer should not be reset when opening the global menu, but it should be paused, and then resumed when closing the global menu.
  - [x] When clicking on the "golden circle" timer SVG element, if it currently finished, reset it and start it again, for the current player's turn. This can be useful for players to manually reset the timer if they want to, without having to wait for the "next turn" button to be clicked enough times to get back to the initial starting player.

- [x] Improve the visibility of the "current player" (the one whose turn it is), maybe a glowing/golden border around their panel. DONE!

  - [x] Add a setting in the global setting menu, to enable/disable this glowing border for the current player, as it can be too much for some people, especially on mobile devices (it can be too much visual noise, especially with image backgrounds, and it can consume more battery on mobile devices). By default, this feature should be enabled, as it is very useful to know whose turn it is, but it should be possible to disable it from the settings.
  - [x] Also add a setting to enable/disable the "next player" button from the main menu, as it can be too much for some people, especially on mobile devices (it can consume more screen space, and it can consume more battery on mobile devices). By default, this feature should be enabled, as it is very useful to have a button to advance to the next player's turn, but it should be possible to disable it from the settings.
  - [x] Added logging for time and current number of turns in game history (see PR: #44, issue: #43).

- [x] Implement two layouts for the four-players mode:

  - [x] The "1 / 2 / 1" layout, if players are seated on a round table
  - [x] The "2 x 2" layout, if players are seated on opposite sides of a rectangular table (classic mode for Two-Headed Giant mode, it is already implemented)

- [x] Implement the secondary layouts for the six-players mode:
  - [x] The "|::|" layout (one long | player on the left and the right, and in the middle like a Two-Headed Giant layout), if players are seated on a round table. It is implemented in `SixPlayerLayoutTwo.svelte`, but it is not yet available in the settings menu.
  - [x] Default mode for 6-player right now: the ":::" layout (3 lines of 2 columns), if players are seated on opposite sides of a rectangular table (classic mode for Emperor mode, it is already implemented). It is implemented in `SixPlayerLayoutOne.svelte`, but it is not yet available in the settings menu.
  - [x] Copy what is done for the settings menu, for the case of 4-players mode, and adapt it to the choice of Layouts (One or Two) for the 6-players mode.

## Successfully build a working apk file

> Let's use [CapacitorJS.com](https://capacitorjs.com/) for that!

- [x] Configure the build process to generate a working apk file
- [ ] Test it regularly, on my devices:

  - [x] first on my Android smartphone
  - [x] then on my Android tablet

- [ ] Set up deployment to GitHub Releases so that the latest apk file is always available for download: this seems to be hard! I need to find a way to automate the build process, and to upload the generated apk file to GitHub Releases, with a proper versioning system (e.g. using the app version from the `manifest.json` file). This is a crucial step, as it will allow me to easily share the latest version of the app with my friends, and to get feedback from them.

  - [x] See <https://github.com/Naereen/My-Android-app-to-track-life-points-at-Magic-the-Gathering/releases/download/v0.4.2/app-release-signed.apk> for an example of a generated apk file, that is available for download on GitHub Releases.

- [ ] Publish it as a beta on the Google Play Store

BUUUUT so far I'm mainly testing on the PWA installed from Chrome on Android, which works pretty well already!

I've also tried using the [PWA Builder website](https://www.pwabuilder.com/reportcard?site=https://naereen.github.io/My-Android-app-to-track-life-points-at-Magic-the-Gathering/), but the generated apk file couldn't be installed on my phone. No big deal!

## Better menus and dialogs

- [x] Confirmation menus overhaul

  - [x] Improve the "reset game" dialog
  - [x] Improve the "new player" dialog
  - [x] Improve the "edit player" dialog

- [x] Implement the "settings" dialog
- [x] Implement the "about" dialog

- [x] Improve the spacing of the mana/storm count : reduce the size of the mana symbols?

## Rotate the "player configuration" menu for orientation not "up" (three other cases)

- [x] When clicking on the "player configuration" menu, rotate it -90deg/90deg/180deg depending on the player position, so that the menu is always readable (not upside down or left/right). I expect this feature to be hard to implement... I don't want to try right now.

---

## Very cool features from "Lifetap" app to implement

- [x] Custom Player backgrounds

  - [x] With a simple color picker : one color of mana, and that's it
  - [x] If clicking on a color after it is already selected, deselect it (go back to default background)
  - [x] With a color gradient picker: two colors of mana, gradient between the two. Works with any number of colors (from 1 to 12).

- [x] Even better custom Player backgrounds

  - [x] With a card search to pick a card as background
  - [x] Align the top of the illustration with the top of background area (crop the card image if needed)
  - [x] Works fine for cards with different illustrations for the same name and edition
  - [x] Add a "clear background" button to go back to default background; also when picking a color, if clicking again on a color while an image background had been selected before, remove the image background and go back to the color background
  - [x] When loading the app without any settings saved (new fresh session) or when resetting the settings, randomly assign a background to each player (a simple random choice of two colors)
    - [x] NOPE: Later? Randomly assign a background image from a predefined list of cards (e.g. the Planeswalker from MTG) - I already added a "random background" button!
  - [x] Allow partners and backgrounds and all pairs of legendary commanders (actually, any pair of cards). Be careful, it is probably quite complicated to manage a background with two illustrations _side by side_ properly.

- [x] Improve the "search background" feature: after searching and choosing a background image, the "search background" dialog should keep in memory the chosen image, and display its status of "chosen image" in the result list.

  - [x] This information about the chosen background should always be display in the "search background" tab: if player number 1/2/3/4/5/6 has already chosen a background, when opening again the "search background" tab, the chosen background should be displayed (and indicated as "chosen") in the search result list by default, and also when searching for another card, if the chosen background is in the search result, it should be indicated as "chosen" in the search result list.
    - [x] Improve this feature of the "memory aware" "search background" panel, it should keep in memory the `artist` name and the `set_name` of the last chosen background image, to display it when the "search background" panel is opened again
  - [x] By default, when opening the "search background" panel, the search button/input form should be filled with the name of the player! That's fun, and it can help to find a card that matches the player's name (e.g. if the player is named "Jace", they can search for "Jace" and find all the Jace planeswalkers, which are pretty cool as backgrounds!)

- [x] Commander damage type tracking, in a simple and visual way, with a small icon for each opponent, and a number for the commander damage received from this opponent. It is a new feature from the Lifetap app, and it is very useful for Commander games!

  - [x] For the "Commander damage" panel, try as much as possible to keep the same layout and design as the Lifetap app, as it is already very good and optimized for mobile devices, so it can be a good inspiration for this feature. The "Commander damage" panel should be located in the "Status effects" tab of the PlayerDataModal.svelte, as it is a status effect that can be tracked for each player, and it is not related to the background of the player panel. This part of the status effects should look like a "minimap" of the entire screen, showing tiny areas with the same image backgrounds/color-gradients as the player panels, with small icons for each opponent, and a number for the commander damage received from this opponent. It should be very visual and easy to understand at a glance, especially on mobile devices. See the attached screenshot, in the middle on the bottom of the screen, for an example of how it looks in the Lifetap app.

  - [x] When clicking +1/-1 on the EDH Commander damage, the life total of the player should also get updated accordingly.
  - [x] When clicking on the Minimap, I want to directly open the playerModal on the "EDH Damage" section. This is a very useful feature, as it allows to quickly edit the commander damage received from each opponent, without having to open the player modal and navigate to the "Status effects" tab, which can be long and boring, especially on mobile devices.

  - [x] improve the layout and flex/grid classes of the Minimap component, to make it look better and more visually appealing, especially on mobile devices. The current layout is a simple grid of numberOfPlayers columns and 1 rows, but it can be improved to be more compact and more visually appealing, especially for the left- and right-facing players (player 3 in 3-player mode, player 3 and 4 in 4-player mode, etc), as the current layout is not very good for them. It should be more compact and more visually appealing, with a better use of the space, especially on mobile devices.

  - [x] In the "Commander damage" panel in the PlayerDataModal.svelte, allow to double-click on a commander damage entry to directly set the commander damage from this opponent to a specific value, instead of having to click multiple times on the +1/-1 buttons. This is a new feature, and it can be useful for Commander games!

  - [x] Move the "Commander damage" section to its own tab in the PlayerDataModal.svelte, instead of being in the bottom/end "Status effects" tab, as it is a very important information for Commander games, and it deserves to be more visible and easier to access. The "background colors" and "background images" sections can be merged into a single "Background" tab, as they are both related to the background of the player panel.

- [x] For each of the status effect, do NOT display the "-" (MINUS) button if the value is currently 0, and do not display the "+" (PLUS) button if the value is currently at its maximum (e.g. 10 for poison counter, 4 for the Ring Bearer and Speed status effects, etc.). This is a nice visual feedback to show that the value cannot be decreased/increased anymore, and it can prevent some mistakes of clicking on the +1/-1 buttons when the value is already at its minimum/maximum.

- [x] Multiplayer game modes outside EDH mode (Two-Headed Giant, etc.)

  - [x] Add a setting in the global setting, to switch to Two-Headed Giant mode, which will change the layout to a "1 vs 1" layout, with max Poison counters changing from 10 to 15. This is a very popular multiplayer format, and it is NOT supported by the Lifetap app, and not yet implemented here.

- [x] (improve the UX) allow to « drag-and-drop » each of the entire player panel, to change their position around the table, and thus change the layout of the app. This is a very cool feature, but it can be hard to implement, especially on mobile devices, so it is a "nice to have" feature for later.

## Variants already existing in Lifetap but not yet implemented here

- [x] PlaneChase support (background changes every turn or on a click)
- [x] Archenemy support (extra damage tracking)

---

## New features to implement

### FIXED: Choose <=> Chosen bug for the backgrounds

- [x] FIXED: When choosing a simple background (a single one), the "Choose <=> Chosen" action (on the verb (on the button)) seems to not be working as expected. For instance, if I click on a card image, to select it as background, the button text should change to "Chosen", but if I click again on the same color to deselect it, the button text doesn't change back to "Choose", even though the background is correctly deselected. This is a minor bug, but it can be confusing for users, as the button text doesn't reflect the current state of the background selection.

### GIF as backgrounds

> See [issue #13](https://github.com/Naereen/My-Android-app-to-track-life-points-at-Magic-the-Gathering/issues/13).

- [x] Like in LifeLinked app, also allow to chose a GIF (from Tenor GIF?) as a background image for players, in addition to the current options of solid colors, color gradients and card images. This can be a fun and visually appealing feature, as it allows to have animated backgrounds for the player panels, which can make the app more lively and enjoyable to use. It can also be useful for players who want to have a more personalized and unique background for their player panel, by choosing a GIF that matches their personality or their favorite cards/characters.
- [x] Use the KLIPY GIF API, with the key stored in `klipy_api.key` (where? it shouldn't be here... maybe in the home folder of this repository, or `~/.klipy_api.key` in the home folder of my user).

### Add a menu (somewhere, in the dice Randomizer menu?) to display an "emblem card" if needed

For instance, this menu could help to display the "Ring Bearer" emblem, the "Start Your Engines" emblem, the "Undercity // The Initiative" emblem, or any other emblem from Scryfall (especially the ones from Dungeons & Dragons adventures, which are pretty cool and have a lot of features that could later be tracked inside my app, like the "dungeons" emblem, etc).

By default, it should offer to display:

- [x] ["The Ring // The Ring Tempts You" emblem](https://scryfall.com/card/tltr/H13/the-ring-the-ring-tempts-you) ;
- [x] ["Start Your Engines! // Max Speed" emblem](https://scryfall.com/card/tdft/14/start-your-engines!-max-speed) ;
- [x] ["Undercity // The Initiative" emblem](https://scryfall.com/card/tclb/20/undercity-the-initiative) ;

A search button for any emblem, using Scryfall and what is already available for the Scryfall search.

- [x] A search button for any dungeon or emblem ;
- [x] This search should embed the `"type=emblem"` filter, to only show emblems in the search results.

When clicking on an emblem, it should be kept in memory, a shortcut menu should be added to the main central horizontal menu, and an almost full-screen display of that particular emblem should be shown.
Clicking on this (almost full-screen) display of that emblem should close the modal display, or go to its back ("front/recto" first, "back/verso" second).

- [x] Be sure to implement correctly the two faces for emblems like "The Ring", "Start Your Engines" and "Undercity", that each have two faces with rich text and features.

- [x] Additional visualizations: be able to see quickly the three emblems that were last displayed (with just their name, and on a click, their image), in a small section of the `EmblemMenu` menu, to be able to quickly click on them again if needed, without having to search for them again in the Scryfall search menu!

- [x] Additional visualizations: be able to see, on a click and a search in the menu, any dungeon or Planeswalker's emblem, by a search from Scryfall
- [x] Additional visualizations: be able to see, on a click in the menu, dungeons (initiative, etc) <https://scryfall.com/search?q=t%3Adungeon>

- [ ] Additional visualizations: the fan-made Dungeon (made by some friend over at Colmar)...

### Add a way to be visualize the rooms of a dungeons and the players' positions in the dungeons!

- [x] implement a feature to be able (for each player!) to quickly move from one room to a next one, by clicking on the image of the current room, and showing the image of the next room (with a small transition animation), and keeping in memory the current room of each player, so that when opening again the dungeon menu, it shows the current room of each player. This can be a fun and visually appealing feature, as it allows to track the progress of each player in the dungeon, and to have a nice visual representation of it. It can also be useful for players who want to play with the Dungeons & Dragons adventures, which are pretty cool!

### Implement a very good feature to track successive Head/Tail coin flips, like in the "LifeLinked" MTG app

- [x] Implement a feature to track successive Head/Tail coin flips, like in the "LifeLinked" MTG app, with a nice visual representation of the sequence of flips, and some statistics about the number of heads/tails, the longest sequence of heads/tails, etc. This can be a fun and visually appealing feature, as it allows to track the luck of the players during the game, and to have a nice visual representation of it. It can also be useful for players who want to play with cards that involve coin flips, such as "Krark's Thumb", "Chance Encounter", etc.

### Improve feedback while using the app: haptics/vibrations, and sounds?

- [x] Sound effects on button clicks (big life up/down (more than +5/-5), big commander damage up/down (more than +5/-5), K.O. of a player, victory of the last remaining at the table, etc.). Should be enabled by default, but should be possible to disable them from the settings!

- [x] Haptic feedback on button clicks (life up/down, commander damage up/down, etc.). TODO: Needs more testing on mobile devices, especially on Apple devices, as I don't have any for testing. It is enabled by default, and it is possible to disable it from the settings!

### Active turn indicator and statistics of which player spent the most time during their turns

- [x] even if the timer of the current turn is not shown (it should be possible to enable/disable it in the settings), the app could count the time of each turn in the background, and display some statistics at the end: Akroma played for 19% of the time of the game, while Cho-Manno played for 32% of the total time.
- [x] implement a timer that can be shown and decreases / increases (which is best?). Add a discrete but long vibration when the timer reaches 0 seconds (if decreasing) or X minutes (if increasing).

### Nope

- [x] ~~Customizable button sizes (small, medium, large)~~
- [x] ~~Customizable layout options (compact mode, expanded mode)~~
- [x] ~~Night mode / dark theme~~
- [x] ~~Customizable fonts (font family, font size)~~ I don't want to do that, Mythic.Tools offer such feature, but I don't want to.

### Additional visualizations: dungeons (initiative, etc), The Ring emblem, your speed

- [x] Add the "Ring Bearer" emblem (from Lord of the Rings) as a status effect that can be tracked for each player, with a small icon. It is a special status that can be given to one player at a time, and it has some special rules. The icon for this status effect should be the `TheRingerBearer.svelte` object. The number associated with this status is between 0 and 4, and starts at 0. It cannot go down in the rules of the MTG game, but it should be possible to decrease it in the app (in case of a mistake). It is _not_ a unique status, every player has his own "the Ring Bearer" count, from 0 to 4.

- [x] Add the "Start your Engine / Your Speed" emblem (from Aetherdrift) as a status effect that can be tracked for each player, with a small icon. It is a special status that can be given to one player at a time, and it has some special rules. The icon for this status effect should be the `StartYourEngineSpeed.svelte` object. The number associated with this status is between 0 and 4, and starts at 0. It cannot go down in the rules of the MTG game, but it should be possible to decrease it in the app (in case of a mistake). It is _not_ a unique status, every player has his own "Start your Engine / Your Speed" count, from 0 to 4.

## Variants to implement here, not existing in Lifetap or other apps

- [ ] The "scry0 / scry1 scry1 / scry2" special rule for turn 1 in 4-player mode, or ".. scry 3" for 5-player mode

  - [ ] Implement a special button in the main menu, to track the scry number for each player, and show it on the player panel (e.g. "scry 0", "scry 1", "scry 2", "scry 3"), with a small icon for each scry number (e.g. a small eye icon with the number inside). This is a very specific rule for multiplayer games, and it can be useful to track it in the app, especially for players who are new to multiplayer games and may forget about this rule.
  - [ ] Add a simple solution to display custom and pretty almost-full-screen notifications.

- [ ] 4 Seasons emblems support (track the common emblem, and show it on the board somewhere)

  - [ ] TODO: Ask @Julien about his files, to see if he would agree to let me use them and embed them in the app!

- [x] Vanguard support (special cards that modify starting life total and starting hand, and give static abilities). See [issue #21](https://github.com/Naereen/My-Android-app-to-track-life-points-at-Magic-the-Gathering/issues/21)
      Pretty much like what I did for the "Emblems & Dungeons" menu, add an optional Vanguard menu and mode.
      If enabled, at the beginning, each player receives a randomly chosen Vanguard (random choice, uniform without replacement).
      Then, in this Vanguard menu, each player can see the name of the role he/she had received, and also open in large view (like `EmblemModal`) his/her current Vanguard role.

  - [x] Include a link to <https://mtg.wiki/page/Vanguard> ?
  - [x] Also include a way to search for a specific Vanguard card? Exactly like in the Emblems/Dungeons panel menu.
  - [x] Optionally: maybe receive 3 Vanguard cards at first, and keep only one? It's what I do, when I play this mode in paper myself. I like this variant.

- [x] Treachery support (hidden role to check once when the game starts, and hidden after that)
- [x] Shogun support (hidden role to check once when the game starts, and hidden after that). Shogun is very close to the Treachery mode, except there is no role card, just the role status effect, that is "Shogun" (Leader), Assassin, Treater, or Guardian. So it can be implemented in a similar way as the Treachery mode, but without the need to search for a specific card in the Scryfall database, as the "Shogun" role is not represented by a card, but just by a status effect. Actually, don't implement yet another variant, simply add a parameter in the main settings, "Enable Shogun variant (simpler)", that can be enabled to have the same hidden role mechanics as the Treachery mode, but with the Shogun roles instead of the Treachery roles. This way, we can have both variants (Treachery and Shogun) without having to implement two separate modes, and it can be a fun and interesting variant for players who want to try something different from the classic multiplayer mode. TL;DR: Shogun = Treachery without any image and data about the role (name, slug, rules' text, etc.).

## Customize the probabilities of whose player starts the game

- [x] Allow to customize the probabilities of each player starting the game (instead of uniform distribution)
  - [x] E.g. Player 1 has 50% chance to start, Player 2 has 25%, Player 3 has 15%, Player 4 has 10%
  - [x] Add a way to set these probabilities in the settings dialog

## Game history and undo functionality

- [x] Store in a log/stack/queue all the changes to each player's lifeTotal, the Commander damages, the poison and all the status effects modifications... So that this history can be displayed in the menu (in a new menu), if one player is unsure about the recent changes that concern their lifeTotal (or any other thing that is tracked through the app).
  - [x] The menu that displays this detailed log (or game history) should also be hidden by default, and enabled after a tweak on the settings.
  - [x] The menu that displays this detailed log (or game history) should also allow to "undo" the last change, or to go back to a specific point in the history, by clicking on the corresponding entry in the log. This can be a very useful feature, especially for players who are new to the game and may make mistakes when tracking their life total or other status effects, as it allows them to easily correct their mistakes without having to manually adjust the values again.

---

## A bit of work in December 2026

### DONE: try to examine and understand, and possibly fix, the different errors in `npm run check`

Apparently there is 5 errors right now, in the log of the `npm run check` command, that are not yet fixed. I need to examine them and understand what is causing them, and possibly fix them. This can be a very useful feature, as it allows to ensure that the app is working correctly and that there are no errors in the code, which can prevent bugs and crashes during gameplay.

> What remains is a list of 75 warnings, that are not yet fixed.

I need to examine them and understand what is causing them, and possibly fix them. All these warnings are related to the A11y (Accessibility) of the app, and they can be very useful to ensure that the app is accessible to all players, including those with disabilities. I need to examine them and understand what is causing them, and possibly fix them. This cannot be my priority.

### DONE: feat: implement a short list of successes (like for games on Steam), to be discovered slowly and to be won one-by-one.

Some examples could be: "you killed 3+ opponents in one turn", "you gained 40+ life in one turn", "Sneaky Snake: you poisoned to death your 3+ opponents!", and so on.

When the success is obtained, a small animation with confetti 🎊 🎊 🎊 should be displayed on the screen for a few seconds.

Afterwards, for each success, it will be possible to see a success badge along with its description, in a dedicated window view, that can be open from the main Settings view.

These successes should be stored in the local storage of the app, so that they can be displayed even after the app is closed and reopened.

When reseting a game/match, the successes should not be reset, as they are not related to a specific game/match, but to the overall usage of the app.
However, they should of course be reseted a soon as the "local storage" gets cleared (this action has the translation key `reset_local_storage`).

The successes already won should be visible in some menu, accessible from the main settings menu, and should be displayed with a small icon and a short description of the success.

### DONE: feat/bug: rework entirely the logic behind the single and two-images backgrounds, for both Minimap and Player Horizontal & Vertical

Right now, the single-image and dual-images backgrounds are almost always displayed INCORRECTLY!

I'll include some screenshots:

#### A first example

Here for the player facing right (Kasmina), we first observe the main board state:
<img width="581" height="805" alt="image" src="https://github.com/user-attachments/assets/bf80816c-9088-4120-bbc7-326b32a72448" />

Then how its Minimap is displayed:
<img width="492" height="648" alt="image" src="https://github.com/user-attachments/assets/9b03149a-95bb-4fdb-a7bd-56ec64d268bc" />
We can easily understand the issue: the background image of each player is not always displayed correctly (right/left facing HorizontalPlayer are okay, bottom/top facing VerticalPlayer are not okay).

#### A second example

In this example, we changed the layout of the four-players pod from 1-by-2-by-1 to 2-by-2, and first of all we observe that the heads of each Planeswalkers (the background images) is missing:
<img width="622" height="830" alt="image" src="https://github.com/user-attachments/assets/13c6824b-8c14-41dc-8553-bb8d210eef3d" />
This helps to understand that the images are not cropped/centered correctly!

With the same layout, but for a different size of screen (corresponding to a recent smartphone with a very narrow and tall screen):
<img width="487" height="1057" alt="image" src="https://github.com/user-attachments/assets/8a39ca76-7fbe-40ba-a872-292815d4cdc1" />
Here the images are clearly cropped and centered incorrectly!

The small Minimap (before clicking on them) are also showing background images not cropped/centered appropriately:
<img width="293" height="583" alt="image" src="https://github.com/user-attachments/assets/191675f5-a168-4ac2-be93-60b14dc0ee9c" />

### DONE: feat: display fun messages for some events, like "Ahah take that!" for 10+ damage in one event, "Die, you fool!" for Commander damage, etc.

1. [x] Event catalog: major life gain, major life damage, commander damage changes, player K.O., and victory when only one player remains.
2. [x] English and translated message lists, with ten short randomized variants per event.
3. [x] Main-game settings toggle named "Fun game messages", enabled by default.
4. [x] Animated bottom toast for 3.4 seconds, with contextual icons and existing gameplay sounds for K.O. and victory.
5. [x] Documented triggers:
   - Big life gain: a single life change of `+10` or more.
   - Big life damage: a single life change of `-10` or more.
   - Commander damage: a source damage change of `+5` or `-5` or more.
   - K.O.: a player transitions to eliminated state via life, K.O. status, or commander damage.
   - Victory: the match transitions from more than one alive player to exactly one alive player.
   - Messages are sampled without immediate repetition within each event category.
6. [x] Translated for every locale included in the app.
7. [x] The fun message is displayed inside the affected player's background with the player's corresponding orientation (0°, 180°, +90°, or -90°). For example, in the two-players mode, I want the message to be displayed in the background of the player who received the damage (for instance the opponent), and not always in the background of the player facing the orientation of the phone (main player). This can be a fun and visually appealing feature, as it allows players to see the messages in their own backgrounds.

8. [x] The messages are fixed across the screen center for 3/4/5/6/7/8+ players, where player panels are too small. The centered message uses the affected player's seat rotation.

### DONE: feat: add a pulse or burning CSS overlay effect on a player's panel in the main UI, as soon as he/she is in a "dangerous near-death position".

When a player is below 8/20 or 10/40 life total (included), or above 7/10 poison counter, he or she is in danger.

For a player in danger, I want the main UI view to apply a CSS overlay effect on the player's panel.

This effect does be just a pulse, defined by a radiant / circular gradient going from full transparent in the center to a heavy red (still reasonably transparent) on the sides.

### DONE: bug: fixed the background (image/gradient) visibility for a player in K.O.

In any layout, the "K.O." player dark overlay should be clearly visible, with a strong "z-index" (below the dark gray overlay).

Right now: when a player is K.O., its background (color gradient or color background) panel is NOT shown as grayed or darker. I want that feature.

~~Instead, right now, a fully dark gray overlay is shown, and its background is no longer visible.~~ That was the old behavior.

Implemented: K.O. players keep their image or gradient visible beneath a translucent dark-gray veil, while the player controls remain above it.

### DONE: feat(stats): improve detection of winner/draw of games when resetting them, actively ask who was the winner if the detection fails, and display nice statistics over the past games in a dedicated view

[See issue #194](https://github.com/Naereen/My-Android-app-to-track-life-points-at-Magic-the-Gathering/issues/194)

When recording the statistics spanning over multiple games, record the length/duration of the previous games, as well as the winner or the draw status of these games; and then display statistics over these in the statistics window:

![Screenshot_20260813_094005_com_lifetap_MainActivity.jpg](https://github.com/user-attachments/assets/e702f39f-8415-4303-a137-40dc97ccc88d)

When restarting a game, the confirmation window should ask who was the winner 🏆 of that previous game, by pre-selecting the last standing player if there is any, or if it was a draw if it is detected as such 🤝🤝🏻.

![Screenshot_20260818_110554_com_lifetap_MainActivity.jpg](https://github.com/user-attachments/assets/4a59e541-57f9-43b3-9c4d-6133ca7894a4)

![Screenshot_20260818_110658_com_lifetap_MainActivity.jpg](https://github.com/user-attachments/assets/c0ec10e7-b5e9-4078-a43d-3bf1446151c7)

### DONE: Add support for the "Roturier" mode, in the settings

- By default, the "Roturier" multi-player mode should be disabled. It can be enabled by a toggle in the main settings menu, before the "Acorn" and "Tickets" toggle menu for experimental/special features.

- When enabled, it should add a binary toggle mode (like the "Day / Night" toggle) in the status effects menu, that allows to track the "Roturier" binary kinds of turns, which is a binary information shared among all the players. This status effect is a special rule that switches back and forth between "Récolte" and "Culture". It is _indeed_ a unique status, every player does not have his own "Roturier" count, alternating between "Récolte" and "Culture". It is a binary information that is shared among all the players, exactly like the "Day" and "Night": it is not related to any specific player. It is a special rule that can be enabled in the settings, and it can be useful for players who want to play with this variant of the game.

- When this binary toggle is enabled, a small icon should be displayed in the main menu, to indicate the current state of the "Roturier" mode (Récolte or Culture). This icon should be a simple visual representation of the two states, and it should change accordingly when the mode switches between Récolte and Culture. This can be a fun and visually appealing feature, as it allows players to easily track the current state of the "Roturier" mode, and it can also add an extra layer of strategy to the game, as players may need to adjust their gameplay based on the current state of the "Roturier" mode.

- Exactly like for the "Day / Night" cycle, clicking on this icon which shows the current "Roturier" mode (Récolte or Culture) should alternate to the other mode, and display a large animation showing either a "Récolte" or a "Culture" image, to indicate the change of state. This can be a fun and visually appealing feature, as it allows players to easily see the change of state, and it can also add an extra layer of strategy to the game, as players may need to adjust their gameplay based on the current state of the "Roturier" mode.

- The "Récolte" image should represent the growing of lands, and therefore it could be a card image for the [[Crop Rotation]] (SOA) card: https://scryfall.com/card/soa/51/crop-rotation
- The "Culture" image should represent the increase in knowledge, and therefore it could be a card image for the [[Sleight of Hand]] (SOA) card: https://scryfall.com/card/soa/22/sleight-of-hand

- These images should be fetched from Scryfall at first, then they should be cached and not fetched from Internet at every new request (to speed the request at most).

- The two images should be displayed in a large but not "full screen" view, and be closed automatically after a few seconds (like 3 seconds?).
  This view should display a title for the current phase, that is "Récolte" or "Culture", but not any detail about the name of the cards used for its illustration.

- Don't translate the word "Roturier", in the settings menu, it should be displayed as "Roturier" (French word), but in the "Roturier" mode, the two phases should be translated in the language of the app (e.g. "Récolte" and "Culture" in French, "Harvest" and "Culture" in English, etc.).

### DONE: Allow the life total to be as large as possible, even more than 999 (currently the maximum is 999), and display it in a nice way (e.g. 10k, 100k, 1M, 10M, etc.)

Also support setting it manually to INFINITY (with a nice UTF8 symbol for infinity, like ∞), when the user enter manually a "oo" value. This can be useful for players who want to play with very large life totals, or for players who want to play with a custom format that allows for very large life totals.

I want the fontsize of the life total in the main players' panels to be as large as possible (don't change its default size for values between -999 and +999), so that it is easy to read, even on small screens (e.g. mobile devices). BUT the fontsize should decrease when the life total is larger than 999, to fit in the same space, and it should be displayed in a nice way (e.g. 10k, 100k, 1M, 10M, etc.), with a small suffix to indicate the unit (k for thousands, M for millions, etc.).

- [x] If the life total is set to INFINITY, it should be displayed as ∞, but this symbol should be turned +90° for right/left facing players. Right now, it is shown horizontally for all players, which is not very nice for right/left facing players: it looks very very much like a simple "8" (eight) value! It should be rotated +90° for right-facing players, and -90° for left-facing players, to be more visually appealing and easier to read.

- [x] Displaying "1.02k" instead of the exact value of (e.g.) 1024 is kinda absurd. It should be displayed as "1.0k" instead, or "1k" if the value is exactly 1000. Same for 10240, it should be displayed as "10.2k" instead of "10.24k", and for 102400, it should be displayed as "102.4k" instead of "102.40k". For 1024000, it should be displayed as "1.02M" instead of "1.024M", and for 10240000, it should be displayed as "10.2M" instead of "10.24M". For 102400000, it should be displayed as "102M" instead of "102.4M". For 1024000000, it should be displayed as "1.02B" instead of "1.024B". For 10240000000, it should be displayed as "10.2B" instead of "10.24B". For 102400000000, it should be displayed as "102B" instead of "102.4B". For 1024000000000, it should be displayed as "1.02T" instead of "1.024T". For 10240000000000, it should be displayed as "10.2T" instead of "10.24T". For 102400000000000, it should be displayed as "102T" instead of "102.4T".

---

### DONE: a better animation for the players "in danger"

See [Naereen/My-Android-app-to-track-life-points-at-Magic-the-Gathering#207](https://github.com/Naereen/My-Android-app-to-track-life-points-at-Magic-the-Gathering/issues/207).
I want to implement an additionnal animation for a player in danger.
I'm especially keen of the « flames » animation of the _Mythic Tools_ application, that is a very nice animation for a player in danger. I want to implement something similar.

## Dream/weird features, they'll never happen!

### TODO: Stream view: client/server architecture for streaming the game state to a live stream (OBS then streaming to Twitch, YouTube, etc.)

- [ ] If there are only two players, the fontsize of the life total of the two players should be much larger! This can be useful for streaming, as it allows the viewers to easily see the life total of each player, even on small screens (e.g. mobile devices).

- [ ] Add a "streaming mode" in the settings, where the app is a client OR a server (I'm still unsure which of the two approach would be better), that can stream the game state (life total, commander damage, poison counters, status effects, etc.) to a live stream (e.g. OBS), so that it can be displayed on Twitch, YouTube, etc.
  - [ ] This can be a very cool feature for streamers who want to share their duel games with their audience, as it allows them to easily display the game state in a visually appealing way, without having to use a separate overlay or software.
  - [ ] It can also be useful for players who want to record their games and share them later, as it allows them to have a nice visual representation of the game state in their recordings.

### Other statistics and analytics features, à la Mythic.Tools

Nope, I don't plan on doing that!

- [ ] Enhanced statistics and analytics
- [ ] Cloud sync and backup
- [ ] Multiplayer online mode (connect with friends over the internet)?
- [ ] Customizable themes and UI options

---


### Glass-breaking CSS effect: TODO: finish that!

The entire look of this "glass-breaking" effect should be improved.
I'm happy with the semantics of that behavior, how and when it is trigger ; but I'm not satisfied with **how it looks**.


----

## Main directions of development from now on

### Recommended priorities

#### 1. Automated tests and type-check stability — **highest priority**

The app has many interacting features: life, poison, commander damage, turns, timers, history, layouts, and persistence. That makes regressions likely, especially for a mobile graphical app.

Start with Vitest coverage for:

- life, poison, and commander-damage elimination rules;
- turn advancement and skipping dead players;
- undo/history restoration;
- persistence and reset behavior;
- 2-, 3-, 4-, 6-, and 8-player layouts;
- partner and dual-background state.

This is explicitly identified as an unresolved development need in `TODO-ROADMAP.md`.

The project should also continue fixing actual `npm run check` errors, while treating accessibility warnings as a secondary cleanup track.

#### 2. Finalize Commander partner mechanics and background cropping — **next critical gameplay work**

These are two visible, format-specific areas that could affect normal Commander games:

- partner damage sources, rotations, and minimap markers;
- background cropping and alignment for every layout and screen size.

They are documented as unfinished or partial in `TODO-ROADMAP.md` and `APP-DOCUMENTATION.md`.

Add visual regression tests or at least reproducible viewport screenshots for the 3-, 4-, 6-, and 8-player layouts.

#### 3. Release and distribution preparation

Because the stated goal is to finish the app before 31 December 2026 and prepare for Google Play, next should be:

- test signed APKs across more Android devices;
- verify PWA update behavior;
- regenerate the README screenshots;
- improve the release/version workflow;
- prepare Play Store metadata and beta assets.

Android releases are already partly automated, but the roadmap still calls out regular device testing and Play Store publication in `TODO-ROADMAP.md`.

#### 4. Make the existing streaming implementation reliable

The relay feature exists, but the documentation explicitly describes it as partial and incomplete as an OBS workflow. Next work should focus on:

- a clear documented client/server model;
- a dedicated, stable OBS overlay route;
- reconnection and deduplication behavior;
- visual testing of stream rendering;
- larger life text for two-player streaming views.

The remaining streaming requirements are in `TODO-ROADMAP.md`.

#### 5. Small multiplayer rule feature: multiplayer Scry

The `scry 0/1/2/3` starting rule is one of the few clearly unfinished gameplay features that could provide immediate value.

Implement it after the stability and layout work:

- calculate starting Scry for each player;
- add a compact central-menu control;
- display it beside the relevant player;
- add a polished notification.

It is recorded in `TODO-ROADMAP.md`.

### Do not prioritize yet

I would postpone:

- cloud synchronization;
- internet multiplayer;
- enhanced analytics/custom themes;
- additional fan-made emblems or custom 4-Seasons artwork;
- major new variants.

The documentation explicitly identifies cloud sync and internet multiplayer as absent, while the project is still largely local-first (`APP-DOCUMENTATION.md`). The roadmap also considers some analytics and theme work secondary or explicitly says no.

**Best immediate plan:** tests first, then finish partner/background rendering, then release-device and screenshot preparation.

---

## On the development side

- [ ] Automated tests? I literally have no idea how to write tests for a graphical web app (SvelteKit app). Thus, I should/could learn!
