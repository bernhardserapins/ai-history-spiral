# A history of AI

![The opening view](og.png)

Eighty years of teaching machines to think, on one 3D spiral. Thirty milestones, from the 1943 artificial neuron to today's agents and three predictions, each a full-screen animated scene with a story, a human moment and links to easy further reading. Between them, thousands of grains carry one scene up the spiral and build the next.

- **The making of**, from the first sketch to this version, with before and after pictures: [docs/making-of](docs/making-of/README.md)
- **Version 1** of the site is kept on the branch [`version-1`](../../tree/version-1)

## Run it locally

No build step. Serve the folder with any static server, for example:

```
python -m http.server 8000
```

Then open http://localhost:8000.

## Controls

Scroll up or press the up arrow to climb to later years, scroll down or press the down arrow to go back down; the left and right arrows work too. On a touch screen, or when dragging with the mouse, pull down to climb, like scrolling up a page on a phone. One push of the wheel or trackpad moves one milestone. Click a scene, press Enter, or choose "Read the story" for the details. **Play** runs the whole climb by itself in about six minutes. **Sound** is off until you switch it on. Clicking the title returns to the whole spiral, and "Text version" shows the timeline as plain text. Links like `#y1997` jump to a milestone.

If the page feels slow it lowers its own quality; `?q=0` to `?q=3` in the address fixes a level.

## Files

- `index.html`: page structure and the plain-text timeline
- `css/style.css`: layout and theme (light only)
- `js/data.js`: eras and milestones; edit text, dates and sources here
- `js/stages-1.js` to `js/stages-5.js`: the thirty scenes
- `js/kit.js`, `js/letters.js`: materials, shapes and helpers for the scenes
- `js/engine.js`, `js/world.js`: the renderer, the spiral, travel and grains
- `js/main.js`, `js/sound.js`, `js/text.js`: interface, sound, plain-text timeline
- `js/minis.js`: small models on the spiral, generated
- `js/vendor/three.min.js`: Three.js r128 (MIT licence)
- `fonts/`: Archivo (SIL Open Font Licence)
- `tools/`: helper scripts, not needed to run the site

After changing `js/data.js`, run `node tools/build-text.js`. After changing how a scene looks, run `node tools/build-minis.js`. `tools/og.js` renders the link preview picture and `tools/wheel-test.js` checks scrolling; these three need [Playwright](https://playwright.dev).
