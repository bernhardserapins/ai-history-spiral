# A history of AI

An interactive 3D spiral through the history of artificial intelligence, from the 1943 artificial neuron to today's agents and predictions for the next decade. Each of the 28 milestones has its own small animated Three.js scene and a story panel.

## Run it locally

No build step. Serve the folder with any static server, for example:

```
python -m http.server 8000
```

Then open http://localhost:8000.

## Files

- `index.html` – page structure and overlays
- `css/style.css` – layout and theme (light and dark)
- `js/data.js` – eras and milestones: edit text, dates and sources here
- `js/visuals.js` – one procedural 3D scene per milestone
- `js/main.js` – the spiral, camera, navigation and UI
- `js/vendor/three.min.js` – Three.js r128 (MIT licence)

## Controls

Scroll, drag, or use the arrow keys to move along the spiral. Click a scene or press "Open the story" for details. Links like `#y1997` jump to a milestone.
