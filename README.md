Adamouization.github.io - Personal Retro Blog
=======================

[![Pages workflow status](https://github.com/Adamouization/Adamouization.github.io/actions/workflows/pages.yml/badge.svg?branch=master)](https://github.com/Adamouization/Adamouization.github.io/actions/workflows/pages.yml)

This website stores updated about my hobbies. It's wrapped in a blog built using Hexo, which is themed using Bootstrap/386, a vintage 1980s DOS inspired Twitter Bootstrap theme. Original theme: [hexo-theme-freemind.386](https://github.com/blackshow/hexo-theme-freemind.386).

You can visit the website live here: [adamouization.github.io](https://adamouization.github.io/).

## Achievements

Open **Achievements** in the navigation to track **Otter** and **Terminal** badges. Each collection has its own progress out of 11 and its own completion banner. On `/game/`, including direct links to games, the dialog opens to **Arcade** and shows separate progress out of 26. Everywhere else it opens to **Otter**. Select a tab or use Left/Right when a tab is focused. Press Escape to close the dialog.

### Back up or restore progress

Use **Export JSON** at the bottom of the dialog on any page, including the homepage, to back up all three achievement collections and records for all 17 Arcade games. The version 2 JSON includes earned badges, partial progress (posts read, displays tried, distinct Terminal commands and command count, and original Arcade games started), and the **Otter Edition** unlock. Each game has a best and a win count; a missing best is `null`, which is different from a best of zero. Winning times retain exact milliseconds when available. The filename is `achievements-YYYY-MM-DD-HHmm.json` in your local time (24-hour clock); the file records `exportedAt` in UTC.

Use **Import JSON** and choose the file in the browser profile you want to restore. Import merges badges and distinct progress, keeps the higher command count, and rechecks milestone badges. For Arcade records it keeps the higher points, distance or WPM, the lower winning time or move count, and the larger win count per game. Restoring records does not earn Arcade badges. The dialog and Arcade records update immediately, and an imported Otter Edition unlock becomes available in the Theme menu without switching your active theme. Importing the same file again does not add duplicates. Older, achievement-only backups still import and leave Arcade records untouched.

Backups are processed in your browser. They do not include reading history, Terminal transcripts or command arguments, the active theme and other preferences, or games in progress. Invalid or unsupported files and files over 64 KiB are rejected. Export and import require access to browser storage.

### Otter achievements

Locked badges appear as `???`; Bookworm and Chameleon also show their counters. The full list below includes the secret unlock.

1. **Otter Spotter** — Wait on the first page of the blog homepage for the otter to peek from the right edge (at the end of the status bar on narrower screens). It appears once per visit after a random delay of 18–38 seconds and stays for about five seconds, or until focus leaves if you are on the button. If the timer expires in a hidden tab, the peek waits until you return.
2. **Sleeping Beauty** — Keep at least half of the homepage logo in view and leave the page idle for 60 seconds while the tab is visible. Moving the pointer, pressing a key, clicking, or scrolling resets the idle timer.
3. **Tour de Otter** — Hover over the awake homepage otter to start its cycling animation. Tapping the logo, activating it with Enter or Space while focused, or clicking it when hover animation is unavailable (including with reduced motion enabled) also counts.
4. **Secret Society** — Activate the homepage otter logo five times within three seconds by clicking, tapping, or using the keyboard. This unlocks **Otter Edition** in the **Theme** menu.
5. **Bookworm** — Scroll far enough to reach the **Reading companion** at the end of five distinct posts. Reaching it again on the same post doesn't increase the counter.
6. **Chameleon** — Select all seven themes: **IBM DOS**, **Green Phosphor**, **Amber Monitor**, **Commodore 64**, **Macintosh Classic**, **Absurd City**, and **Otter Edition**. Unlock Otter Edition through **Secret Society**, then select it. Loading a page doesn't count as a selection. Previously recorded themes still count, but older Chameleon badges lock again until all seven are selected.
7. **Festive Friend** — Visit the homepage when the otter is wearing a seasonal outfit, with at least half of the logo in view. Outfits follow your device's local date; October and December count all month. No click is needed.
8. **Disk Diver** — Select **DOS view** from the year view on the **Archives** page. Opening a link that already shows DOS view doesn't count.
9. **Lost & Found** — Reach the blog’s custom **File not found** page, for example by visiting a missing URL on the blog.
10. **Catch the Otter** — Click or tap the peeking otter while it is visible, or Tab to the **Peeking otter** button and press Enter or Space. Simply seeing or hovering over it does not count.
11. **Otter Legend** — Unlock the other ten achievements. If you earned Otter Legend before a new badge was added, you keep it, but you still need to unlock any missing badges to reach 11/11.

Progress is saved in browser `localStorage` under `retro-otter-achievements`, with the Otter Edition unlock stored separately under `retro-otter-unlocked`. Progress stays with the current browser profile and site origin; if storage is blocked, unlocks still work on the current page but won't carry over.

## DOS Arcade

Open the [DOS Arcade](https://adamouization.github.io/game/) directly, or choose **GAMES** in the [DOS archive](https://adamouization.github.io/archives/?view=dos). All 17 executables are also listed by `GAMES` on the [DOS Terminal](https://adamouization.github.io/terminal/) and in the **Terminal** dialog (backtick). Select a row or enter an executable such as `2048.EXE`, `RUN SUDOKU`, or `RUN C:\GAMES\MINES.EXE`. `OTTER.EXE` launches Otter Run; `OTTER` checks in on the resident otter. `ACHIEVEMENTS.EXE` shows blog and terminal achievements. For a local preview, use the same paths under `http://localhost:4000/`.

Jump to **Originals**, **Arcade**, **Puzzles**, **Tabletop**, or **Console** from the directory links. Use Tab or ↑/↓ to browse the files, Home/End to reach the first or last, and Enter or a tap to open one. **Start** loads the game. Use **Pause**, **Resume**, and **Restart** in the toolbar. **Exit** or Esc returns to the selected file; **.. DOS Archive** or Esc returns to the archive. **Help** (F1) shows controls for the selected game. Switching tabs, leaving the game or opening a dialog pauses play.

| Game | Controls and goal | Local best |
| --- | --- | --- |
| [Orchard Coil](https://adamouization.github.io/game/#snake) (`SNAKE.EXE`) | Arrows/WASD, D-pad or swipe. Collect fruit and avoid walls and your tail. | Most fruit |
| [Seismic Survey](https://adamouization.github.io/game/#mines) (`MINES.EXE`) | Reveal safe cells; right-click or use **Flag mode** to flag. On the board, arrows move, Enter/Space acts and F flags. | Fastest winning time |
| [Relay Rally](https://adamouization.github.io/game/#pong) (`PONG.EXE`) | W/S, ↑/↓ or drag the court. Move to serve; reach seven points first. | Most points |
| [Otter Run](https://adamouization.github.io/game/#otter) (`OTTER.EXE`) | Space, ↑ or tap to jump. Jump hazards and catch fish for 10 bonus metres. | Farthest distance |
| [Kiln Shift](https://adamouization.github.io/game/#bricks) (`BRICKS.EXE`) | ←/→, A/D or drag to steer; Space or **Launch** to release the core. Clear three chambers. | Most points: 100 per brick, 500 per chamber |
| [Rivet Works](https://adamouization.github.io/game/#blocks) (`BLOCKS.EXE`) | ←/→ to move, ↓ to lower, ↑/X or Z to turn, Space to drop, or use the six touch buttons. Clear 18 rows. | Most points: placements, hard-drop distance and cleared rows |
| [Beacon Breakers](https://adamouization.github.io/game/#invaders) (`INVADERS.EXE`) | ←/→ or A/D to steer, Space to fire. Touch: drag or hold the direction buttons; hold **Pulse** to fire. Release and press fire to begin each wave. | Most points: destroyed ships and cleared waves |
| [Reedline Angler](https://adamouization.github.io/game/#fish) (`FISH.EXE`) | ←/→, A/D, drag or direction buttons to steer; Space or **Cast** to fish. Reach 600 points in 60 active seconds and stay alive. | Most points: perch 100, golden carp 300 |
| [Reedbank Bonk](https://adamouization.github.io/game/#bonk) (`BONK.EXE`) | Press **Start round**. Tap otters or use 1–9 (row order), or arrows and Enter/Space. Reach 180 points in 30 active seconds. | Most points: brown otters 10, golden otter 40 |
| [Sudoku](https://adamouization.github.io/game/#sudoku) (`SUDOKU.EXE`) | Arrows or tap to select, 1–9 or keypad to fill. Backspace/Delete erases, N toggles notes, and U or Ctrl/⌘+Z undoes. Touch buttons provide the same actions. Time starts at your first edit. | Fastest winning time |
| [Register 2048](https://adamouization.github.io/game/#2048) (`2048.EXE`) | Arrows, WASD, swipe or direction buttons. Slide equal tiles together to reach 2048. | Most points: the new tile’s value per merge |
| [Signal Vault](https://adamouization.github.io/game/#memory) (`MEMORY.EXE`) | Tap tiles or use arrows and Enter/Space to match all eight pairs. | Fewest winning moves: one per pair attempted |
| [Switchback Survey](https://adamouization.github.io/game/#maze) (`MAZE.EXE`) | Arrows, WASD or D-pad. Collect the keys and reach the hatch in each of three sectors. | Fewest winning moves: one per successful step |
| [Klondike Solitaire](https://adamouization.github.io/game/#sol) (`SOL.EXE`) | Select stock, or pick a card/stack then its destination. Arrows and Enter/Space navigate and act; U undoes, C clears selection. Build all four ace-to-king foundations. | Fewest winning moves: draws, recycles and transfers; undo rewinds the count |
| [Chess Terminal](https://adamouization.github.io/game/#chess) (`CHESS.EXE`) | Tap your piece and its destination or use arrows and Enter/Space. C clears selection. Use the promotion buttons when prompted. Checkmate the local computer. | Fewest White moves in a win |
| [Last Light at Reedbank](https://adamouization.github.io/game/#adventure) (`ADVENTURE.EXE`) | Type commands and Enter or tap choices; ↑/↓ recalls history. Use `HELP`, `HINT`, `LOOK` and `INVENTORY` freely. Restore the beacon and launch the ferry. | Fewest counted commands in a win |
| [Prompt Relay](https://adamouization.github.io/game/#type) (`TYPE.EXE`) | Copy cards, then Enter; Backspace rewinds a matched character. Use the on-screen keyboard on touch. Finish at 20 WPM or higher to win. | Highest completed net WPM: matched characters minus mistakes, divided by five and rounded down, minimum zero |

The arcade records each game’s wins separately from its best score. Records are stored in the current browser and can be backed up or restored from **Achievements**. Winning times are shown in seconds and exclude pauses.

### Arcade achievements

On `/game/`, **Achievements** opens to **Arcade**. The original twelve badges still count toward the separate 26-badge total.

1. **Arcade Archaeologist** — Visit `/game/`, with or without a game selected.
2. **First Bite** — Eat one fruit in Orchard Coil.
3. **Hungry Snake** — Eat 25 fruit in one Orchard Coil run.
4. **Bomb Disposal** — Win a Seismic Survey round.
5. **Speed Deminer** — Win a beginner Seismic Survey round in under 60 seconds of active play.
6. **First Blood** — Score a point in Relay Rally.
7. **Perfect Game** — Win a Relay Rally match 7–0.
8. **Training Wheels** — Reach 100 m in one Otter Run ride.
9. **Tour de London** — Reach 1,000 m in one Otter Run ride.
10. **Iron Otter** — Reach 5,000 m in one Otter Run ride.
11. **Jack of All Trades** — Start the four original games: Orchard Coil, Seismic Survey, Relay Rally, and Otter Run.
12. **Arcade Legend** — Unlock the other eleven original Arcade badges.
13. **Grid Whisperer** — Solve a Sudoku puzzle.
14. **Through the Firedoor** — Clear the Intake chamber in Kiln Shift (2,000 points).
15. **Factory Reset** — Clear at least 18 rows in one Rivet Works run.
16. **Suit Yourself** — Complete all four foundations in Klondike Solitaire.
17. **Checkmate.exe** — Checkmate the computer in Chess Terminal.
18. **Last Ferry Out** — Restore the beacon and launch the ferry in Last Light at Reedbank.
19. **Scouts Out** — Clear the Scouts wave in Beacon Breakers (1,750 points).
20. **Prompt Service** — Finish Prompt Relay with at least 20 net WPM.
21. **Till the Power of Eleven** — Make a 2048 tile in Register 2048.
22. **Signal Recall** — Match all eight pairs in Signal Vault in 16 moves or fewer. Each attempted pair counts as one move.
23. **Creel Deal** — Finish Reedline Angler with at least 600 points and a life left.
24. **Bonk Dividend** — Finish a Reedbank Bonk round with at least 180 points.
25. **Hatch Trick** — Escape all three sectors of Switchback Survey.
26. **Full Circuit** — Unlock the other 25 Arcade badges.

Previously earned Arcade badges are preserved and can be restored from a backup. Existing scores and wins do not award the 13 newer game badges retroactively. Arcade progress syncs across tabs on the same site and browser profile. If browser storage is blocked, badges still unlock for the current visit.

## Local Usage

1. Clone this repo: `https://github.com/Adamouization/Adamouization.github.io.git`
2. Install `npm` and install hexo: `npm install hexo-cli -g`
3. Install hexo add-ons:
   1. hexo-cli
   2. hexo-pagination
   3. hexo-tag-bootstrap
   4. hexo-generator-search
   5. hexo-deployer-git
   6. hexo-asset-link
   7. hexo-generator-readtime
   8. hexo-filter-mathjax
4. Run server: `hexo clean && hexo server --draft`

## Roadmap
* see: [Kan-Ban board](https://github.com/users/Adamouization/projects/3).

## License 
* see: [LICENSE](https://github.com/Adamouization/Adamouization.github.io/blob/master/LICENSE) file.

## Contact
* Email: adam[at]jaamour[dot]com
* Website: www.adam.jaamour.com
* LinkedIn: [linkedin.com/in/adamjaamour](https://www.linkedin.com/in/adamjaamour/)
* Linktree: [linktr.ee/adamouization](https://linktr.ee/adamouization)
