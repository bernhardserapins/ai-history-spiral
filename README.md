# A history of AI

An interactive 3D spiral through the history of artificial intelligence, from the 1943 artificial neuron to today's agents and predictions for the next decade. Each of the 30 milestones has its own small animated Three.js scene and a story panel. The same timeline is in the page as plain text, for search engines and for browsers without 3D.

## Run it locally

No build step. Serve the folder with any static server, for example:

```
python -m http.server 8000
```

Then open http://localhost:8000.

## Files

- `index.html` – page structure, overlays and the plain-text timeline
- `css/style.css` – layout and theme (light only)
- `js/data.js` – eras and milestones: edit text, dates and sources here
- `js/text.js` – builds the plain-text timeline from the data
- `js/visuals.js` – one procedural 3D scene per milestone
- `js/main.js` – the spiral, camera, navigation and UI
- `js/vendor/three.min.js` – Three.js r128 (MIT licence)
- `fonts/` – Archivo (SIL Open Font Licence)
- `favicon.svg`, `favicon.png`, `apple-touch-icon.png`, `og.png` – icons and the link preview image
- `tools/` – helper scripts, not needed to run the site

After changing `js/data.js`, run `node tools/build-text.js` so the plain-text timeline in `index.html` matches. `tools/og.js` re-renders the preview image and `tools/wheel-test.js` checks the scroll-wheel and trackpad behaviour; both need [Playwright](https://playwright.dev).

## Controls

Scroll, drag, or use the arrow keys to move along the spiral: one push of the wheel or trackpad moves one milestone. Click a scene, press Enter, or press "Open the story" for details. "Overview" returns to the whole spiral and "Text version" shows the timeline as plain text. Links like `#y1997` jump to a milestone.
