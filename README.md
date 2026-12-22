# Capybara Playbook

A complete, responsive ten-page illustrated book: front cover, eight interior pages, and back cover. The original PNG artwork is copied byte-for-byte into `assets/`; the approved sequence and source checksums are recorded in `assets/pages.json`.

Open `index.html` directly, or serve this directory with `python3 -m http.server 4187 --bind 127.0.0.1` and visit http://127.0.0.1:4187. The front cover plays a short browser movie before unlocking the book. Open it to see the bedroom appear and the capybara turn over the quilt and stretch automatically. Drag the capybara out of bed or remove the sleep mask to play. Closing the book replays the movie. Finishing the opening resets the bed and returns the sleep mask to the capybara. Other activity progress is kept. Direct page links wait for the movie before opening to the requested page. Use the arrows, room tabs, Home/End keys, or thumbnail picker to turn pages. The back cover reopens to the last activity. The original pink illustration has an animated drink and an eight-pose walk cycle. The bedroom uses a 3D actor and a folding quilt over a wide illustrated set. Reduced motion keeps the draining drink and skips the walk. Devices with reduced motion or without WebGL 2 get static activity art. The PDF is for printing; play in the web book. The eight interior pages support movable pieces and activities. The bound book shows one activity at a time on desktop and mobile. Sound on/off is always available and remembered, with sound initially off. Play state is saved locally; each activity has a Put back button. Sound effects are synthesized locally with Web Audio.

The portable illustrated PDF is `output/pdf/capybara-playbook.pdf`. It contains the same ten full images in order, with no cropping, added text, blank pages, or game instructions. PDF bookmarks name each page.

## GitHub Pages

This directory is a static site with relative URLs and no build step or external dependencies. The Three.js browser library (0.180.0) is included in `vendor/` with its MIT license. Published from the `main` branch root using GitHub Pages at https://aryarao1.github.io/capybara-playbook/. Repository: https://github.com/aryarao1/capybara-playbook.

## Rebuild PDF

Run `scripts/assemble.py` with Python, Pillow, and ReportLab. It uses the approved local assets. Optionally set `CAPYBARA_SOURCE` to the original image directory to recopy the source PNGs. Keep `assets/pages.json` and `pages.js` with the site.

## Checks

Run `node tests/cinema.cjs` and `node tests/opening.cjs` to check the drink, the automatic quilt fold, and the transition to play. Run `node tests/rules.cjs` and `node tests/board.cjs` to verify opposite-end trophy routes, dice allowances, alternating turns, own-end hazard resets, either winner, replay and mouse/touch scene handlers. Run `node tests/bedroom.cjs` and `node tests/sounds.cjs` for bedroom and mute regressions. Browser verification covers drag/drop, coloring/reset, dress-up, sound preference persistence, and desktop/phone layouts.
