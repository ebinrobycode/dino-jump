# Dino Jump

A neon-styled take on the Chrome offline dinosaur game, written from scratch in
vanilla JavaScript on a single HTML canvas. No frameworks, no build step, no
dependencies — open `index.html` and play.

## What it demonstrates

- **Hand-written game loop** — `requestAnimationFrame` with delta timing, a
  state machine (`START` → `COUNTDOWN` → `PLAYING` → `GAME_OVER`) and frame-based difficulty
  scaling as the run speed increases.
- **Sprites drawn in code** — the dino and obstacles are ASCII sprite maps
  rasterised pixel by pixel onto the canvas, with a two-frame run cycle, so the
  game ships with no image assets at all.
- **Collision detection and particles** — axis-aligned bounding-box collisions
  plus a particle system for dust and crash effects.
- **Persistent local leaderboard** — the top scores and player names are kept in
  `localStorage`, so a high score survives a reload.
- **Retro presentation** — neon palette, the "Press Start 2P" pixel typeface and
  a zero-padded arcade score readout.

## Tech stack

HTML5 Canvas · vanilla JavaScript (ES6) · CSS3 · `localStorage`

## Play it

```bash
git clone https://github.com/ebinrobycode/dino-jump.git
cd dino-jump
```

Then open `index.html` in any modern browser, or serve the folder:

```bash
python -m http.server 8000     # then open http://127.0.0.1:8000
```

**Controls** — `Space` or `↑` starts the game and jumps, `↓` ducks. The on-screen Start and Restart buttons work too.

## Files

```
index.html    Canvas, HUD and overlay markup
script.js     Game loop, sprites, physics, collisions, leaderboard
style.css     Neon theme and layout
```

## License

MIT — see [LICENSE](LICENSE).
