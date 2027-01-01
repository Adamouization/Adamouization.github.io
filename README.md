Adamouization.github.io - Personal Retro Blog
=======================

[![Pages workflow status](https://github.com/Adamouization/Adamouization.github.io/actions/workflows/pages.yml/badge.svg?branch=master)](https://github.com/Adamouization/Adamouization.github.io/actions/workflows/pages.yml)

This website stores updated about my hobbies. It's wrapped in a blog built using Hexo, which is themed using Bootstrap/386, a vintage 1980s DOS inspired Twitter Bootstrap theme. Original theme: [hexo-theme-freemind.386](https://github.com/blackshow/hexo-theme-freemind.386).

You can visit the website live here: [adamouization.github.io](https://adamouization.github.io/).

## Otter achievements

Open **Achievements** in the navigation to track all eleven badges. Locked badges appear as `???`; Bookworm and Chameleon also show their counters. The full list below includes the secret unlock.

1. **Otter Spotter** — Wait on the first page of the blog homepage for the otter to peek from the right edge (at the end of the status bar on narrower screens). It appears once per visit after a random delay of 18–38 seconds and stays for about five seconds, or until focus leaves if you are on the button. If the timer expires in a hidden tab, the peek waits until you return.
2. **Sleeping Beauty** — Keep at least half of the homepage logo in view and leave the page idle for 60 seconds while the tab is visible. Moving the pointer, pressing a key, clicking, or scrolling resets the idle timer.
3. **Tour de Otter** — Hover over the awake homepage otter to start its cycling animation. Tapping the logo, activating it with Enter or Space while focused, or clicking it when hover animation is unavailable (including with reduced motion enabled) also counts.
4. **Secret Society** — Activate the homepage otter logo five times within three seconds by clicking, tapping, or using the keyboard. This unlocks **Otter Edition** in the **Theme** menu.
5. **Bookworm** — Scroll far enough to reach the **Reading companion** at the end of five distinct posts. Reaching it again on the same post doesn't increase the counter.
6. **Chameleon** — Use all five standard displays: **IBM DOS**, **Green Phosphor**, **Amber Monitor**, **Commodore 64**, and **Macintosh Classic**. The display already active when the page loads counts; use **Theme** to try the others. Otter Edition isn't required.
7. **Festive Friend** — Visit the homepage when the otter is wearing a seasonal outfit, with at least half of the logo in view. Outfits follow your device's local date; October and December count all month. No click is needed.
8. **Disk Diver** — Select **DOS view** from the year view on the **Archives** page. Opening a link that already shows DOS view doesn't count.
9. **Lost & Found** — Reach the blog’s custom **File not found** page, for example by visiting a missing URL on the blog.
10. **Catch the Otter** — Click or tap the peeking otter while it is visible, or Tab to the **Peeking otter** button and press Enter or Space. Simply seeing or hovering over it does not count.
11. **Otter Legend** — Unlock the other ten achievements. If you earned Otter Legend before a new badge was added, you keep it, but you still need to unlock any missing badges to reach 11/11.

Progress is saved in browser `localStorage` under `retro-otter-achievements`, with the Otter Edition unlock stored separately under `retro-otter-unlocked`. Progress stays with the current browser profile and site origin; if storage is blocked, unlocks still work on the current page but won't carry over.

## DOS Arcade

Open the [DOS Arcade](https://adamouization.github.io/game/) directly, or choose **GAMES** in the [DOS archive](https://adamouization.github.io/archives/?view=dos). In the [DOS Terminal](https://adamouization.github.io/terminal/) or the blog's **Terminal** dialog (also opened with the backtick key), type `GAMES` and press Enter. Select an executable row or run a command such as `RUN PONG`, `RUN C:\GAMES\MINES.EXE`, or `SNAKE.EXE`. Use `OTTER.EXE` to launch Otter Run, `OTTER` to check in on the resident otter, and `ACHIEVEMENTS.EXE` to see blog and terminal achievements. For a local preview, use the same paths under `http://localhost:4000/`.

Use Tab or the up/down arrows to move through the arcade directory, then Enter or a tap to select a game. Choose **Start** to load it. Use **Pause**, **Resume**, and **Restart** in the game toolbar. **Exit** or Esc backs out to the directory; from there, Esc or **.. DOS Archive** returns to the archive. **Help** (F1) shows the game controls in the arcade.

| Game | Controls |
| --- | --- |
| [Orchard Coil](https://adamouization.github.io/game/#snake) (`SNAKE.EXE`) | Steer with the arrows or WASD, tap the D-pad, or swipe the board. Collect fruit and avoid the walls and your own tail. |
| [Seismic Survey](https://adamouization.github.io/game/#mines) (`MINES.EXE`) | Click or tap to reveal, right-click to flag or unflag, or turn on **Flag mode** to flag by tapping. On the board, arrows move between cells, Enter or Space activates the current mode, and F toggles a flag. Reveal all safe cells to win. |
| [Relay Rally](https://adamouization.github.io/game/#pong) (`PONG.EXE`) | Use W/S or up/down with the court focused, or tap and drag on the court. Your first move serves each point. Score seven points before the computer does. |
| [Otter Run](https://adamouization.github.io/game/#otter) (`OTTER.EXE`) | Use Space, Up, or tap to jump over obstacles. Collect fish along the way and ride as far as you can. |

### Arcade achievements

On the arcade page, open **Achievements** and select **Arcade**. These twelve badges are saved separately from the blog achievements.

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
11. **Jack of All Trades** — Start all four games.
12. **Arcade Legend** — Unlock the other eleven arcade achievements.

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
