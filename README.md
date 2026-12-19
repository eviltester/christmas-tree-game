# Christmas Tree Light Up

Light the tree, save the crew, and beat the clock across four Christmas scenes and four passes. [Play Christmas Tree Light Up](https://eviltester.github.io/christmas-tree-game/)

Created with GPT-6.2 Sol in Codex. Game design by Alan Richardson, December 2026. [eviltester.com](https://eviltester.com)

## Screenshots

### Rescue at Cabin Fir

![A worker calls for help from a wobbling ladder as the crew decorates Cabin Fir.](assets/screenshots/cabin-fir-rescue.png)

### Goblin attack in Town Square

![Two axe-wielding goblins approach the partially lit tree in Town Square.](assets/screenshots/town-square-goblin-raid.png)

### Present drop on mobile

![A portrait phone view of the bonus round with falling presents, fireworks, and the tools below the playfield.](assets/screenshots/mobile-bonus-round.png)

## Run locally

From this folder, run `python -m http.server 8000` and open [the game](http://localhost:8000). The game runs in the browser with no build step. For a phone on the same network, open port 8000 on the computer’s local network address.

## Controls

- **Whack** with the hammer to chase away animals or stop goblins. Press **1** to select it.
- **Save** with the glove to rescue workers, catch falling decorations and presents, or help bonus characters. Press **2** to select it.
- **Fix** with the wrench to repair dark bulbs or damaged decorations. Press **3** to select it.

Use **Screen**, **Both**, or **Bottom** beneath the top-right buttons to choose where the tools appear. Select a tool, then click or tap a target. When the playfield has focus, use the arrow keys to select a target and **Enter** to use your tool. **Esc** pauses or resumes.

## How to play

Choose Easy for fewer lights, more visits and gentler hazards, Normal for the standard challenge, or Hard for frequent failures, more attacks and longer repairs. Each pass adds a bulb to every location. Complete four passes through four trees to reach the full-cast dance.

Leave the difficulty screen idle for 30 seconds to see demonstrations of the tools, flybys, goblin attacks and holiday pop-ups across all four settings. **Play Game** brings you back to difficulty selection. The map shows all 16 stops in one line, with a yellow square on your current stop.

Get every decoration working and finish any rescues before time runs out. The star grows as more decorations are ready. Saved presents go under the tree and can fill an empty decoration spot. After four trees, play a 15-second bonus round. Save presents and Whack bombs for fireworks. Saving a bomb on Easy just bursts it. On Normal it costs up to 50 points and destroys nearby presents. Hard has a wider blast and costs up to 100 points.

Whack the witch one to four times based on difficulty. Her broom bursts and she parachutes away. If she drops a bomb, Whack it to burst it or Save it for fireworks. A missed bomb summons one to four goblins. Whack them before they land three chops and topple the tree.

Save or Fix Santa’s sleigh one to four times for 150 points. Both tools fill the same counter. Finish with Fix to give Santa a rocket boost and release five extra presents.

On Normal, workers warn you the first time you Whack a ladder in passes I and II. The next hit breaks it. On III and IV, one hit breaks it. Normal repairs take one tap on I, two on II and III, and three on IV. Let any repair countdown finish before tapping again.

**Play Game** starts a fresh run. Pause to take a break and choose **Continue** to resume that run. The browser remembers your sound, difficulty, and tool placement preferences.

## Tools used

- **Codex and GPT-6.2 Sol** for implementation and iteration.
- **HTML, CSS, and JavaScript** for the browser game, controls, and responsive layout.
- **Canvas 2D** for pixel art, animation, and the progress map. The **Web Animations API** animates the tool icons and labels.
- **Web Audio API** for synthesized chiptune music and sound effects.
- **Python’s built-in HTTP server** for local development and **Playwright** for desktop mouse and emulated mobile touch checks.
- **Git and GitHub** for source control and **GitHub Pages** for hosting the playable game.
- **Silkscreen** for the pixel lettering. [Font license](assets/font-license.txt)

## License

Christmas Tree Light Up is released under the MIT License. [MIT License](LICENSE)

The bundled Silkscreen font is distributed under the SIL Open Font License 1.1. [Silkscreen font license](assets/font-license.txt)
