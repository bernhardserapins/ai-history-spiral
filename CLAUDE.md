# CLAUDE.md: A history of AI (3D spiral)

Context for any model or person picking this project up. Keep it current when design or content decisions change.

## What this is

A public-facing, interactive 3D timeline of artificial intelligence, from the 1943 artificial neuron to today, ending with predictions. The visitor climbs a spiral; each milestone has its own small animated 3D scene that shows *what was achieved* in an easy-to-grasp way, plus a story panel that opens and closes.

Owner: Bernie. Decisions below were made with him; ask before reversing them.

## Decisions (agreed)

- **Navigation: spiral (helix).** A "glowing 3D path" alternative was previewed and rejected.
- **No interactive mini-demos.** Instead, one illustrative animated visual per milestone. These graphics are the heart of the site: make them interesting, clear and distinct from each other.
- **Design must not look like typical AI sites.** Avoid dark backgrounds with neon, purple/blue gradients, glassmorphism and sci-fi clichés.
- **Major milestones only:** about 25–35. Currently 30 (27 historical, 3 predictions).
- **Light theme only.** The page ignores the system's dark mode (decided 2026-12-21: the dark version looked like the neon style we avoid, and ink-coloured scene parts vanished). Do not reintroduce a dark theme without asking.
- **Static site, no build step**, hosted from GitHub (Pages, or any static host).
- **Built with Three.js procedurally.** No Blender/Unreal assets needed (Blender optional later for one or two hero models).

## Design direction

- Light "Swiss poster" look: pale ice ground `#e3eef1`, deep ink `#06222e`, white panels, flat colour fields. `color-scheme: light` is set in the CSS and a meta tag; there is no dark palette.
- **Colours in 3D must equal the palette.** The renderer has no output encoding (`outputEncoding` is left at its default), so a hex in a material is the same colour as that hex in CSS. Keep total light near 1 (hemisphere .82 + camera-following key light .4) and keep `glow()` small (it multiplies by .3), or strong colours clip and shift hue (red to pink, hot pink to magenta). Check with a pixel sample if you change lighting.
- **Soft shadows.** The key light casts a soft shadow (PCF soft, 1024 map) onto the plinth of the scene in focus only. Solid parts cast; text cards and see-through parts do not. The light sits above the viewer's right shoulder, so shadows fall back and to the left and never cover the front of a scene. The shadow map is not redrawn in the opening view.
- Type: **Archivo**, self-hosted in `fonts/` (variable width and weight, OFL licence). Huge wide year numeral top-right, right-aligned above the story card, so it never overlaps the scene (which the camera frames left of centre) (`font-stretch:125%`, weight 800), titles 800 at ~108% width. Scenes are built only after the font has loaded (at most 2.5 s wait); if it arrives later, every text card repaints (`window.redrawLabels`).
- Text inside scenes: `label()` for one line, `sheet()` for a painted card that changes (the ELIZA paper, the code editor). Keep in-scene text large: a label under about .4 units tall is unreadable on a phone.
- Era colours (also used for the spiral, markers, card top border and the bottom era bar):
  - Foundations `#3f7f95`, Early optimism `#0a5cff`, Winters and rules `#8fa9b3`, Learning from data `#e89a00`, Deep learning `#e4002b`, Generative era `#ff2e7e`, What comes next `#7a8f98`.
- Accent for highlights inside scenes: hot pink `#ff2e7e`.
- Scenes sit on round white plinths, `LIFT` (4 units) above the track and joined to their ring marker by a thin stem, so the track passes below and behind a scene, never through it. Depth fog starts just behind the scene in focus, so the track and other scenes sink into the background. Neighbouring scenes shrink to 30% and grow as you travel towards them.
- Predictions: the spiral turns dashed and translucent after "today", the era bar segment is dashed, and prediction scenes render at ~70% opacity so they read as uncertain.
- **Panels over the canvas are 99.6% opaque on purpose** (`--panel`, `--strip` in the CSS). With fully opaque panels, browsers that composite in software (no GPU: virtual machines, remote desktops, headless test browsers) cut a mirrored hole into the WebGL canvas and leave a blank band over the scene. Do not "tidy" these back to solid colours.
- Avoid: tracked capitals, monospace eyebrows, emoji icons, gradients on text, cream + serif.

## Layout and interaction

- Opening view: the spiral from afar (it runs off the top of the screen) with an intro card and "Start at 1943". Scrolling dives in. Returning to the overview clears the `#y…` hash.
- **Fit-to-free-area camera.** `layout()` in `main.js` measures the part of the screen the interface leaves free (left of the card on wide screens, between the year and the card on narrow ones). Each frame the camera distance is set so the scene in focus fills that rectangle, and `cam.setViewOffset` centres it there. Each scene is measured once at start-up (`v.box`), so a flat scene such as the chessboard is framed closer than a tall one. This is what keeps scenes large at every window size; do not go back to fixed camera distances.
- Navigate by scroll wheel or trackpad, drag, arrow keys / PageUp/PageDown, Home/End, the two buttons under the story, or clicking the era bar. Enter or Space opens and closes the story (Enter on the opening view starts at 1943); Esc closes it.
- **Wheel and trackpad: one push moves one milestone.** Trackpad momentum (the shrinking events after the fingers lift) never starts another step; a new step needs a pause of 160 ms, a stream that clearly picks up again, or a change of direction, and never comes within 0.42 s of the last one. A mouse wheel moves one milestone per notch. The rule is in the `wheel` handler in `main.js`; `tools/wheel-test.js` replays twelve mouse and trackpad sequences against it.
- **Header buttons:** "Overview" (back to the opening view, hidden while you are there) and "Text version" (see below).
- **Story card.** Closed: "Open the story" above two wide buttons that name where they lead ("← 1989 Networks learn to read", "2009 ImageNet →"; before the first milestone the left one says "Whole spiral"). Open: one row (←, "Close the story", →) so the text gets the height; the row is sticky, so it stays in reach when a long story scrolls on a very small phone. The floating name tags for neighbouring scenes were removed; the named buttons replace them. On short phones (at most 760px wide and 700px high, which is most phones while the browser's own bars show) the closed card also uses one row and the two outer buttons name only the year ("← 1966", "1973 →"), so the scene keeps its height.
- While a story is open the year numeral shrinks (`body.open{--fs:56px}`), or hides on short and narrow screens. Every story fits without scrolling at 1366×768, 1200×657, 720×800 and 390×844; keep new stories to about 60 words and source labels short, and re-check if you add long ones.
- **Era bar:** a solid strip at the bottom: a 12px colour rail (the current era is taller), era names beneath it in ink, a knob at the current milestone and a "Today" marker at the last non-prediction milestone. On phones only the current era is named, with its years. The strip fades in over the scene with a 24px gradient above it; the card has a higher `z-index` than the strip so that fade never washes over the card's buttons, and on phones the "Today" label sits inside the strip's top padding because the card ends just above the strip there.
- Deep links: `#y1997` jumps to a milestone; the hash updates as you move.
- Mobile (≤760px): card docks at the bottom (at most 46% of the height, 58% with the story open), the scene is framed in the space above the card.
- `prefers-reduced-motion`: no camera easing, scenes frozen in a representative state (`tick(4)`).
- **Text version and fallbacks.** The whole timeline also exists as plain HTML in `index.html` (`<main id="text">`), written there by `node tools/build-text.js` from `data.js`. It is what search engines, link previews and browsers without JavaScript get; it is shown when WebGL is missing (with a short note) and when the visitor presses "Text version". The classes `js` and `gl` on `<html>` switch between the two views.
- **Performance.** Away from the opening view only the scene in focus and its two neighbours are drawn and animated. In the opening view every scene is drawn as one baked mesh (`bake()` in `main.js`: solid parts merged, colours per vertex), which took that view from 679 to 266 draw calls. `window.spiral.stats()` returns the renderer's draw calls and triangles.

## Files

- `index.html`: overlays (title and header buttons, year numeral, intro card, story card, era bar), the plain-text timeline, sharing tags.
- `css/style.css`: layout, light theme only. `--fs` is the size of the year numeral.
- `js/data.js`: **all content.** `eras` and `milestones` (`y` year, `e` era index, `v` visual key, `t` title, `d` short line, `more` story, `see` what the scene shows, `src` one `[label, url]` pair or a list of pairs, null for predictions).
- `js/text.js`: turns the data into the plain HTML timeline (used by the page and by `tools/build-text.js`).
- `js/visuals.js`: one builder per visual key returning `{ g: THREE.Group, tick(t) }`. Scenes are ~5 units wide, stand on y=0, face +z. Shared helpers: `box`, `ball`, `cyl`, `rod`, `label`, `sheet`, `picture` (landscape with noise), `snow`.
- `js/main.js`: spiral geometry (`STEP` angle and `RISE` height per milestone; spiral radius `RH`=8, scenes at radius `RV`=15 and `LIFT`=4 above the track), framing (`layout()`, `BOX`, `ALL`, `fit()` in `frame()`), input, card UI, text mode.
- `js/vendor/three.min.js`: Three.js r128 (UMD, MIT) vendored so the site works offline and without CDNs.
- `fonts/`: Archivo variable font, latin and latin-ext subsets, with its licence.
- `favicon.svg`, `favicon.png`, `apple-touch-icon.png`, `og.png` (1200×630 link preview).
- `tools/` (not needed to run the site): `build-text.js` (plain Node), `og.js` (re-renders `og.png`) and `wheel-test.js`; the last two need Playwright.

To add a milestone: add an entry in `data.js` in date order, add a builder in `visuals.js` under its `v` key, keep the era index correct, then run `node tools/build-text.js`. The spiral, era bar, counts and text version follow. One milestone per year: the year is the deep link (`#y1997`).

**Sources.** Link the original paper or the organisation's own page, not an encyclopedia (one Wikipedia link remains, for the game-by-game record of the AlphaGo match). Keep labels short ("Vaswani et al., “Attention Is All You Need” (2017)").

## Milestones and visual concepts

| Year | Milestone | Scene |
|---|---|---|
| 1943 | Artificial neuron | 3 inputs flicker; neuron fires at ≥2 |
| 1950 | Turing's question | Judge, two hidden terminals A/B, messages |
| 1956 | Dartmouth workshop | Ring of researchers, shared idea bulb lights |
| 1958 | Perceptron | Line swings until it separates two dot classes |
| 1966 | ELIZA | Teletype types a conversation; the user's own words are highlighted where the program hands them back |
| 1969 | Perceptron limits | XOR dots; a line sweeps but never separates |
| 1973 | First AI winter | Funding line falls off a chart, coin stacks shrink, icicles and snow |
| 1980 | Expert systems | Token travels down an if/then rule tree |
| 1986 | Backpropagation | Forward pulses, then error pulses flow back |
| 1987 | Second AI winter | Tower of Lisp machines topples in snow |
| 1989 | LeNet reads digits | Conv window slides over a pixel "3"; output bars 0 … 9 |
| 1997 | Deep Blue | Chessboard, king tips over |
| 2009 | ImageNet | Wall of labelled image tiles flips in |
| 2011 | Watson | Clue board, tile flips, buzzing avatar |
| 2012 | AlexNet | Shrinking feature maps; error bar 15% vs 26% |
| 2013 | word2vec | Words as points in space; the man→woman arrow carried over to king lands on queen |
| 2014 | GANs | Forger and critic pass a picture that de-noises |
| 2016 | AlphaGo | Stones fill a Go board; one glowing move |
| 2017 | Transformer | One sentence on tiles; arcs show each word's attention ("it" looks hardest at "cat") |
| 2018 | Pretrained LMs | Pages flow into one model, out to tasks |
| 2020 | GPT-3 + AlphaFold 2 | Protein chain folds into 3D shape |
| 2021 | AI writes code (Copilot) | Laptop editor: a typed comment, the rest of the function in grey, Tab accepts it |
| 2022 | Image gen + ChatGPT | Static clears step by step into a picture |
| 2023 | Multimodal | Picture and text stream into one model |
| 2024 | Reasoning models | Thought tree grows; dead ends are crossed out, one path is traced 1-2-3 to a tick |
| 2025 | Agents | Bot works down a task list across a terminal, a web page and a document, ticking each step |
| 2026 | AI coworkers (today) | Desks with people and helper orbs, shared hub |
| 2028 | Prediction: research partners | Scientist and AI orb at a bench; flasks fill, the results chart gains a bar each round |
| 2030 | Prediction: robots learn by watching | Robot arm stacks blocks (IK) |
| 2035 | Prediction: open questions | Path forks into three futures with "?" |

Considered and left out: LSTM (1997, the same year as Deep Blue; mentioned in the Transformer story instead) and DQN (2013; mentioned in the AlphaGo story).

## Run locally

```
python -m http.server 8000   # in the repo root, then open http://localhost:8000
```

## Hosting

Repo: `bernhardserapins/ai-history-spiral` (private). GitHub Pages must be enabled by the owner in Settings → Pages (branch `main`, root). Pages on a private repo needs a paid plan; otherwise make the repo public or use another static host (Cloudflare Pages, Netlify). Once the site has a public address, add `og:url` and make `og:image` an absolute URL in `index.html` (link previews need that).

## Review backlog (page review of 2026-12-20)

Bernie picks items by number, so keep the numbering. Update the status here whenever an item is finished. Before and after screenshots of every item: https://claude.ai/artifact/Vjyjax5h85BqDLMdqEChJR

| # | Item | Status |
|---|---|---|
| 1 | Scene colours off-palette (red showed pink, amber yellow, ink teal) | Done 2026-12-21 |
| 2 | Floating name tags clipped at screen edges and under the card | Done 2026-12-21 (tags later removed, see 9) |
| 3 | Open story hid the scene on phones, narrow windows and short laptops | Done 2026-12-21 |
| 4 | Dark mode looked like the style to avoid; lock to light | Done 2026-12-21 |
| 5 | Scenes too small | Done 2026-12-21 |
| 6 | Spiral track and ring ran behind each scene; neighbours added clutter | Done 2026-12-21 |
| 7 | Six weaker scenes (ELIZA, first AI winter, Transformer, reasoning, agents, research partners); soft shadows; larger labels inside scenes | Done 2026-12-21 |
| 8 | Era bar: low-contrast labels, spiral shows through, small and unlabelled on phones, no "Today" marker | Done 2026-12-21 |
| 9 | Navigation and input: trackpad momentum, `pointercancel`, Enter/Space, a visible way back to the overview, what replaces the floating name tags | Done 2026-12-21 (trackpad rule tested with simulated events only) |
| 10 | 3D text labels drawn before Archivo had loaded | Done 2026-12-21 |
| 11 | Search and sharing: plain-HTML timeline, fallback when WebGL is missing, social preview image, favicon, self-hosted font | Done 2026-12-21 (preview image needs an absolute URL once hosted) |
| 12 | Performance: draw calls, hide distant scenes | Done 2026-12-21 (opening view 679 → 266 draw calls; scenes still use one material per part) |
| 13 | Content: sources, 2026 entry, "GPT-3 and AlphaFold 2" wrap, candidate additions | Done 2026-12-21 (added word2vec 2013 and Copilot 2021; LSTM and DQN mentioned in stories) |

Screenshots for a before/after comparison: serve the old commit and the new code with a plain local browser at 1366×768, 1200×657, 720×800 and 390×844, device scale 2, with `prefers-reduced-motion` on so both freeze at the same moment.

## Open items

- **Not tested on real devices:** real phones (touch drag, card size), Safari, Firefox, and a real trackpad. All checks so far ran in headless Chromium with simulated input.
- **Keep the "today" milestone current.** The 2026 entry was checked against Microsoft's 2026 Work Trend Index, Anthropic's report on AI-found software flaws and AEI's 2026 review on 2026-12-21. Re-check 2023–2026 and the predictions before launch and as time passes.
- Scenes not yet reworked that are plainer than the rest: 2030 robot arm, 2035 fork.
- Dust specks near the camera can draw as small grey squares.
- Possible upgrades: newer Three.js (ES modules), shared materials or instancing inside scenes, sound, analytics.
