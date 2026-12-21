# CLAUDE.md: A history of AI (3D spiral)

Context for any model or person picking this project up. Keep it current when design or content decisions change.

## What this is

A public-facing, interactive 3D timeline of artificial intelligence, from the 1943 artificial neuron to today, ending with predictions. The visitor climbs a spiral; each milestone has its own small animated 3D scene that shows *what was achieved* in an easy-to-grasp way, plus a story panel that opens and closes.

Owner: Bernie. Decisions below were made with him; ask before reversing them.

## Decisions (agreed)

- **Navigation: spiral (helix).** A "glowing 3D path" alternative was previewed and rejected.
- **No interactive mini-demos.** Instead, one illustrative animated visual per milestone. These graphics are the heart of the site: make them interesting, clear and distinct from each other.
- **Design must not look like typical AI sites.** Avoid dark backgrounds with neon, purple/blue gradients, glassmorphism and sci-fi clichés.
- **Major milestones only:** about 25–35. Currently 28 (25 historical, 3 predictions).
- **Light theme only.** The page ignores the system's dark mode (decided 2026-12-21: the dark version looked like the neon style we avoid, and ink-coloured scene parts vanished). Do not reintroduce a dark theme without asking.
- **Static site, no build step**, hosted from GitHub (Pages, or any static host).
- **Built with Three.js procedurally.** No Blender/Unreal assets needed (Blender optional later for one or two hero models).

## Design direction

- Light "Swiss poster" look: pale ice ground `#e3eef1`, deep ink `#06222e`, white panels, flat colour fields. `color-scheme: light` is set in the CSS and a meta tag; there is no dark palette.
- **Colours in 3D must equal the palette.** The renderer has no output encoding (`outputEncoding` is left at its default), so a hex in a material is the same colour as that hex in CSS. Keep total light near 1 (hemisphere .86 + camera-following key light .36) and keep `glow()` small (it multiplies by .3), or strong colours clip and shift hue (red to pink, hot pink to magenta). Check with a pixel sample if you change lighting.
- Type: **Archivo** (Google Fonts, variable width). Huge wide year numeral top-right, right-aligned above the story card, so it never overlaps the scene (which the camera frames left of centre) (`font-stretch:125%`, weight 800), titles 800 at ~108% width.
- Era colours (also used for the spiral, markers, card top border and the bottom era bar):
  - Foundations `#3f7f95`, Early optimism `#0a5cff`, Winters and rules `#8fa9b3`, Learning from data `#e89a00`, Deep learning `#e4002b`, Generative era `#ff2e7e`, What comes next `#7a8f98`.
- Accent for highlights inside scenes: hot pink `#ff2e7e`.
- Scenes sit on round white plinths, `LIFT` (4 units) above the track and joined to their ring marker by a thin stem, so the track passes below and behind a scene, never through it. Depth fog starts just behind the scene in focus, so the track and other scenes sink into the background. Neighbouring scenes shrink to 30% and grow as you travel towards them.
- Predictions: the spiral turns dashed and translucent after "today", the era bar segment is striped, and prediction scenes render at ~70% opacity so they read as uncertain.
- Avoid: tracked capitals, monospace eyebrows, emoji icons, gradients on text, cream + serif.

## Layout and interaction

- Opening view: the spiral from afar (it runs off the top of the screen) with an intro card and "Start at 1943". Scrolling dives in. Returning to the overview clears the `#y…` hash.
- **Fit-to-free-area camera.** `layout()` in `main.js` measures the part of the screen the interface leaves free (left of the card on wide screens, between the year and the card on narrow ones). Each frame the camera distance is set so the scene in focus fills that rectangle, and `cam.setViewOffset` centres it there. Each scene is measured once at start-up (`v.box`), so a flat scene such as the chessboard is framed closer than a tall one. This is what keeps scenes large at every window size; do not go back to fixed camera distances.
- Navigate by scroll wheel, drag, arrow keys / PageUp/PageDown, Home/End, the ← → buttons (their tooltips name the milestone they lead to), or clicking the era bar.
- Floating name tags for neighbouring scenes still exist in the code, but a tag only shows where it fits completely beside a neighbour that is in view. With scenes filling the free area the neighbours are out of frame, so in practice the tags never appear. Decide under review item 9 whether to remove them or show next/previous names another way.
- "Open the story" (or clicking the current scene) reveals a longer story, "In the scene" explanation and a source link. Esc closes. While a story is open the year numeral shrinks (`body.open{--fs:64px}`), or hides on short and narrow screens, so the card has room and never covers the scene.
- Deep links: `#y1997` jumps to a milestone; the hash updates as you move.
- Mobile (≤760px): card docks at the bottom (at most 44% of the height, 54% with the story open), era bar loses text, the scene is framed in the space above the card.
- `prefers-reduced-motion`: no camera easing, scenes frozen in a representative state.

## Files

- `index.html`: overlays (title, year numeral, intro card, story card, era bar).
- `css/style.css`: layout, light theme only. `--fs` is the size of the year numeral.
- `js/data.js`: **all content.** `eras` and `milestones` (`y` year, `e` era index, `v` visual key, `t` title, `d` short line, `more` story, `see` what the scene shows, `src` [label, url] or null for predictions).
- `js/visuals.js`: one builder per visual key returning `{ g: THREE.Group, tick(t) }`. Scenes are ~5 units wide, stand on y=0, face +z. Shared helpers: `box`, `ball`, `cyl`, `rod`, `label` (canvas text plane), `picture` (landscape with noise), `snow`.
- `js/main.js`: spiral geometry (`STEP` angle and `RISE` height per milestone; spiral radius `RH`=8, scenes at radius `RV`=15 and `LIFT`=4 above the track), framing (`layout()`, `BOX`, `ALL`, `fit()` in `frame()`), input, labels, card UI.
- `js/vendor/three.min.js`: Three.js r128 (UMD, MIT) vendored so the site works offline and without CDNs.

To add a milestone: add an entry in `data.js` in date order, add a builder in `visuals.js` under its `v` key, and keep the era index correct. The spiral, era bar and counts update automatically.

## Milestones and visual concepts

| Year | Milestone | Scene |
|---|---|---|
| 1943 | Artificial neuron | 3 inputs flicker; neuron fires at ≥2 |
| 1950 | Turing's question | Judge, two hidden terminals A/B, messages |
| 1956 | Dartmouth workshop | Ring of researchers, shared idea bulb lights |
| 1958 | Perceptron | Line swings until it separates two dot classes |
| 1966 | ELIZA | Chat bubbles mirroring the user's words |
| 1969 | Perceptron limits | XOR dots; a line sweeps but never separates |
| 1973 | First AI winter | Funding bars shrink under falling snow |
| 1980 | Expert systems | Token travels down an if/then rule tree |
| 1986 | Backpropagation | Forward pulses, then error pulses flow back |
| 1987 | Second AI winter | Tower of Lisp machines topples in snow |
| 1989 | LeNet reads digits | Conv window slides over a pixel "3"; output bar |
| 1997 | Deep Blue | Chessboard, king tips over |
| 2009 | ImageNet | Wall of labelled image tiles flips in |
| 2011 | Watson | Clue board, tile flips, buzzing avatar |
| 2012 | AlexNet | Shrinking feature maps; error bar 15% vs 26% |
| 2014 | GANs | Forger and critic pass a picture that de-noises |
| 2016 | AlphaGo | Stones fill a Go board; one glowing move |
| 2017 | Transformer | Word blocks with attention arcs |
| 2018 | Pretrained LMs | Pages flow into one model, out to tasks |
| 2020 | GPT-3 + AlphaFold 2 | Protein chain folds into 3D shape |
| 2022 | Image gen + ChatGPT | Static clears step by step into a picture |
| 2023 | Multimodal | Picture and text stream into one model |
| 2024 | Reasoning models | Thought tree; dead ends fade, one path wins |
| 2025 | Agents | Bot visits terminal, browser, doc; ticks |
| 2026 | AI coworkers (today) | Desks with people and helper orbs, shared hub |
| 2028 | Prediction: research partners | Agent orbits lab bench; results climb |
| 2030 | Prediction: robots learn by watching | Robot arm stacks blocks (IK) |
| 2035 | Prediction: open questions | Path forks into three futures with "?" |

## Run locally

```
python -m http.server 8000   # in the repo root, then open http://localhost:8000
```

## Hosting

Repo: `bernhardserapins/ai-history-spiral` (private). GitHub Pages must be enabled by the owner in Settings → Pages (branch `main`, root). Pages on a private repo needs a paid plan; otherwise make the repo public or use another static host (Cloudflare Pages, Netlify).

## Review backlog (page review of 2026-12-20)

Bernie picks items by number, so keep the numbering. Update the status here whenever an item is finished. Before and after screenshots of items 1 to 6: https://claude.ai/artifact/Vjyjax5h85BqDLMdqEChJR

| # | Item | Status |
|---|---|---|
| 1 | Scene colours off-palette (red showed pink, amber yellow, ink teal) | Done 2026-12-21 |
| 2 | Floating name tags clipped at screen edges and under the card | Done 2026-12-21 (tags now rarely show; see item 9) |
| 3 | Open story hid the scene on phones, narrow windows and short laptops | Done 2026-12-21 |
| 4 | Dark mode looked like the style to avoid; lock to light | Done 2026-12-21 |
| 5 | Scenes too small | Done 2026-12-21 |
| 6 | Spiral track and ring ran behind each scene; neighbours added clutter | Done 2026-12-21 |
| 7 | Six weaker scenes (ELIZA, first AI winter, Transformer, reasoning, agents, research partners); soft shadows; larger labels inside scenes | To do |
| 8 | Era bar: low-contrast labels, spiral shows through, small and unlabelled on phones, no "Today" marker | To do |
| 9 | Navigation and input: trackpad momentum may skip milestones, no `pointercancel` handler, no Enter/Space to open a story, no visible way back to the overview, decide what replaces the floating name tags | To do |
| 10 | 3D text labels are drawn before Archivo has loaded (fallback font on first visit) | To do |
| 11 | Search and sharing: plain-HTML timeline, fallback when WebGL is missing, social preview image, favicon, self-hosted font | To do |
| 12 | Performance: about 850 draw calls (747 scene meshes, no shared materials); hide distant scenes | To do |
| 13 | Content: sources are all Wikipedia, 2026 entry unverified, "GPT-3 and AlphaFold 2" wraps badly, candidate additions (LSTM 1997, word2vec/DQN 2013, Copilot/DALL·E 2021) | To do |

Screenshots for a before/after comparison: serve the old commit and the new code with a plain local browser at 1366×768, 1200×657, 720×800 and 390×844, device scale 2, with `prefers-reduced-motion` on so both freeze at the same moment.

## Open items

- **Verify the 2026 "AI coworkers" entry.** It is based on thin sources; confirm or replace it, and keep the "today" milestone current as time passes.
- Re-check recent milestones (2023–2026) and predictions against current events before launch.
- Not yet tested on real phones; check touch drag and card size.
- Possible upgrades: newer Three.js (ES modules), soft shadows, sound, social preview image, analytics.
