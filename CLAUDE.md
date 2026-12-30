# CLAUDE.md: A history of AI (3D spiral)

Context for any model or person picking this project up. Keep it current when design or content decisions change.

## What this is

A public-facing, interactive 3D timeline of artificial intelligence, from the 1943 artificial neuron to today, ending with predictions. The visitor climbs a spiral; each milestone is its own full-screen animated 3D scene that shows *what was achieved* in an easy-to-grasp way, plus a story card that opens and closes.

Owner: Bernie. Decisions below were made with him; ask before reversing them.

**This is version 2** (2026-12-22). Version 1, the earlier spiral with small scenes on white plinths, is kept on the branch `version-1` (commit `d61dc10`). How the site got from the first sketch to here, with before and after pictures, is in `docs/making-of/README.md`: add to it whenever the look changes. Bernie asked for that explicitly, and wants the old version saved before any big redesign.

## Decisions (agreed)

- **Navigation: spiral (helix).** A "glowing 3D path" alternative was previewed and rejected.
- **No interactive mini-demos.** Instead, one illustrative animated visual per milestone. These graphics are the heart of the site: interesting, clear and distinct from each other, and everything in them moves.
- **Design must not look like typical AI sites.** Avoid dark backgrounds with neon, purple/blue gradients, glassmorphism and sci-fi clichés.
- **Light theme only.** No dark mode. "Light and weather per era" means light, seasons and haze, never a night scene.
- **Major milestones only:** about 25 to 35. Currently 30 (27 historical, 3 predictions).
- **Static site, no build step**, hosted from GitHub (Pages, or any static host).
- **Built with Three.js procedurally.** No model files, no image files: every object, texture and sound is made in code.
- **The ten "wow" ideas (14 to 23) are approved and built.** See the backlog.
- **Human moments must be true.** Each `hu` text was checked by opening its source; when a nice story could not be confirmed it was dropped. Keep that rule.

## Design direction

- The page is a **poster**: a giant year numeral (DOM text) stands *behind* the 3D objects, because the canvas is transparent. The sky is a CSS gradient of four colours per scene. Deep ink `#06222e`, white cards, hot pink `#ff2e7e` as the accent inside scenes.
- Era colours (ribbon, card top border, era bar): Foundations `#3f7f95`, Early optimism `#0a5cff`, Winters and rules `#8fa9b3`, Learning from data `#e89a00`, Deep learning `#e4002b`, Generative era `#ff2e7e`, What comes next `#7a8f98`.
- **Weather per era:** clear morning (1943 on), blue summer sky (1958 on), snow and grey-blue cold (1973, 1987), golden late light (1989 on), coral evening (2012 on), pink spring haze (2020 on), white mist (predictions).
- **Materials:** lacquer, brass, ivory, wood, glass, snow, paper. Objects have weight: they drop, wobble and settle (`K.back`). House materials are in `kit.js`; use them before inventing new ones.
- Colours are linear light with an sRGB output pass, so a hex in a material is lit and will not match the same hex in CSS exactly. Use `K.flat` when it must.
- **Predictions** look uncertain: pale materials, mist, the ribbon turns dashed after "today", the numeral is only an outline (`.guess`).
- **Five big moments** (`cine` seconds in the stage definition): 1997, 2012, 2016, 2017, 2022. The interface steps back while they play.
- Type: **Archivo**, self-hosted, wide and heavy for numerals and titles. Text in scenes is painted with `K.card` / `K.text`, or solid with `K.word` (letters in `letters.js`; add glyphs there if a new word needs them).
- **Panels over the canvas stay 99.6% opaque on purpose** (`--panel`). Fully opaque panels make browsers without a GPU cut a hole into the canvas. Do not tidy this.
- Avoid: tracked capitals, monospace eyebrows, emoji icons, gradients on text, cream + serif.

## How it works

- **`engine.js`** renders: studio reflections, soft shadows that sharpen at the contact point, depth of field, soft shoulder instead of clipping. Four quality levels, `?q=0..3` fixes one: 3 full, 2 fewer pixels, 1 no lens blur, 0 light (phones and old browsers, drawn straight to the screen). The page steps down by itself when frames stay slower than 27 ms.
- **`world.js`** holds the ribbon, the small models standing on it, the stages, the camera and the grains. A stage is built when first needed. `WORLD.at` is -1 in the opening view, N in the ending view.
- **Grains (idea 17):** leaving a scene, its surfaces come apart into thousands of grains that travel up the ribbon and land as the next scene. Every material made with `K.mat` / `K.flat` has a hook that dissolves it with the same timing (`leaves` / `lands`), so an object vanishes exactly where its grain lifts off. Materials flagged `soft` (grounds, mist) fade instead. The number of grains grows from a handful in 1943 to a storm today.
- **Dragging** pulls the transition by hand; let go past a fifth and it completes. One push of wheel or trackpad moves one milestone (rule and reasons in the comment above the wheel handler in `main.js`; `tools/wheel-test.js` replays twelve sequences and the keys).
- **Up is up** (Bernie, 2026-12-30): wheel up, arrow up and PageUp climb the spiral to later milestones; wheel down, arrow down and PageDown go down to earlier ones. Left and right arrows stay earlier and later. The opening view is the foot of the spiral, where scrolling down does nothing, so a hint there says "Scroll up to climb" ("Swipe down to climb" on touch screens, with a small drawn hand that swipes down instead of the arrow). Dragging, by finger or mouse, holds the spiral like a page on a phone: pull down to climb, push up to go down, pull left for later.
- **Film mode:** Play runs the whole climb in just under six minutes. `stay` in a stage is its time in the film (default 6.6 s).
- **Sound** is off until asked for. `sound.js` makes everything with Web Audio: a mood per era (wind in the winters), object sounds through `K.cue(t, period, [[time, name, volume], …])` in the scenes, and a sweep for the climb.
- **Small models on the spiral** (`minis.js`, 1.1 MB, about half that when compressed) are simplified copies of the scenes. **Run `node tools/build-minis.js` after changing how a scene looks.**
- **Reduced motion:** no travel, scenes shown at their `still` time. **No WebGL or no JavaScript:** the plain-text timeline in `index.html`.
- Deep links `#y1997`; keys: arrows, PageUp/PageDown, Home/End, Enter or Space opens the story, Esc closes it or stops the film.

### Layout

- **A phone held sideways** (at most 500px high, wider than high) is treated as a wide screen with everything smaller; the hint sits beside the buttons. The rule for "narrow" stands in two places that must match: `layout()` in `main.js` and the media query in `style.css`.
- Wide screens: scene fills the window, subject left of centre (`cam.ox`), card at the bottom right. Narrow (at most 760px wide and over 500px high, or portrait): numeral on top, scene in the free area between numeral and card, card at the bottom. `cam.w` and `cam.h` say how much room a subject needs there; if something is cut off on a phone, raise `w`.
- Stories fit without scrolling at 1366×768 and up, 720×800 and 390×844. On shorter phones the story scrolls and the button row stays in reach. On phones the "In the scene" line is hidden.

## Files

- `index.html`: overlays, the plain-text timeline (generated), sharing tags.
- `css/style.css`: layout; body classes `intro outro open away cine film` switch states.
- `js/data.js`: **all content.** Per milestone: `y` year, `e` era, `v` scene key, `t` topic, `h` headline, `d` short line, `more` story, `hu` human moment (a question for predictions), `see` what the scene shows, `src` sources.
- `js/engine.js` renderer, `js/kit.js` materials, shapes and helpers (`K`), `js/letters.js` letter outlines, `js/stages-1.js` … `stages-5.js` the 30 scenes in date order (the header of `stages-1.js` explains the fields), `js/minis.js` generated, `js/world.js` ribbon, travel, grains and cameras, `js/sound.js`, `js/main.js` interface and input, `js/text.js` plain-text timeline, `js/vendor/three.min.js` Three.js r128.
- `docs/making-of/`: the story of the design with pictures.
- `tools/`: `build-text.js` (plain Node), `build-minis.js`, `og.js` (link preview picture), `wheel-test.js` (the last three need Playwright).

**To add a milestone:** an entry in `data.js` in date order, a `STAGE('key', {…})` in the matching `stages` file, then `node tools/build-text.js` and `node tools/build-minis.js`. One milestone per year: the year is the deep link.

**To test or take pictures:** `spiral.manual()` stops the clock, `spiral.run(seconds, step)` moves it on, `spiral.stats()` gives draw calls and triangles, `WORLD.jump(i)` goes to a milestone at once.

**Sources ("Read more").** Bernie's rule since 2026-12-30, which reverses the earlier one: the site is for curious people who are new to AI, so links must invite exploring, not feel like a reading list for academics. Link Wikipedia or another easy, engaging article, video or interview. Link a paper or a technical report only when nothing easier backs the text. Open every link before adding it, and check that the numbers on the card match it: each `hu` text must be confirmed by one of its milestone's links. Keep labels short.

Kept on purpose: the word2vec paper (2013: "1.6 billion words", "less than a day"), the Hinton interview transcript (1986: the "six months" story) and OpenAI's GPT-4 page (2023: the bar exam result). No easier page with those facts was found.

## Milestones and scenes

| Year | Milestone | Scene |
|---|---|---|
| 1943 | Artificial neuron | Three glass bulbs on brass; the pink neuron fires when two are lit |
| 1950 | Turing's question | Doors A and B, notes slide out, a judge on a stool |
| 1956 | Dartmouth workshop | Ten people round a table on a lawn, a flickering bulb above, shadows race through the summer |
| 1958 | Perceptron | Marbles on a table; a brass rod swings until it separates the colours |
| 1966 | ELIZA | A blue teletype; the user's own words come back in bold |
| 1969 | Perceptron limits | Four spheres and a turning pane of glass; one is always on the wrong side |
| 1973 | First AI winter | A snowed-in terminal, a few coins, footprints leading away |
| 1980 | Expert systems | A cabinet of drawers; if, and, then cards rise one after another |
| 1986 | Backpropagation | Layers of spheres run towards you, a dial shows the miss, the error runs back in pink |
| 1987 | Second AI winter | Lisp machine cabinets fall like dominoes into the snow |
| 1989 | LeNet reads digits | A real magnifier glides over a handwritten postal code, printed tiles pop up |
| 1997 | Deep Blue **(big)** | Low over a chessboard, the king trembles and falls |
| 2009 | ImageNet | One labelled photo; the camera pulls back to a wall of them |
| 2011 | Watson | Quiz stage, the glowing globe buzzes first |
| 2012 | AlexNet **(big)** | A wall of blocks: the year, noise, edges, shapes, a cat |
| 2013 | word2vec | Hanging word tags; the arrow from man to woman is carried to king and hits queen |
| 2014 | GANs | A gallery wall; FAKE, FAKE, FAKE, then the stamp hesitates |
| 2016 | AlphaGo **(big)** | One stone comes down, the whole board ripples (a made-up position) |
| 2017 | Transformer **(big)** | The sentence in solid letters; arcs of attention, "it" finds "cat" |
| 2018 | Pretrained LMs | Pages stream from towers of books into a glass globe |
| 2020 | GPT-3 + AlphaFold 2 | A string coils, then folds into a protein |
| 2021 | AI writes code | A typed comment, grey suggestion, one giant Tab key |
| 2022 | Image gen + ChatGPT **(big)** | Full-screen static clears into a mountain lake; then the same lake in winter |
| 2023 | Multimodal | An eye studies a sketch; the page builds itself on a tablet |
| 2024 | Reasoning models | A light explores a maze; the way out turns pink |
| 2025 | Agents | One request on a clipboard; three pointers do the work and tick the list |
| 2026 | AI coworkers (today) | A long table in morning light, a glowing helper beside each person |
| 2028 | Prediction: research partners | Scientist and AI fill flasks in turn, the last one glows |
| 2030 | Prediction: robots learn by watching | A person stacks three blocks, the arm repeats it |
| 2035 | Prediction: open questions | A path splits into three stairways that climb into mist |

Considered and left out: LSTM (1997, the same year as Deep Blue; mentioned in the Transformer story instead) and DQN (2013; mentioned in the AlphaGo story).

## Run locally

```
python -m http.server 8000   # in the repo root, then open http://localhost:8000
```

## Hosting and versions

Repo: `bernhardserapins/ai-history-spiral` (public, checked 2026-12-30). GitHub Pages must be enabled by the owner in Settings → Pages (branch `main`, root). Any other static host (Cloudflare Pages, Netlify) works too. Once the site has a public address, add `og:url` and make `og:image` an absolute URL in `index.html` (link previews need that).

**To go back to version 1:** the branch `version-1` is the complete old site. Look at it with `git worktree add ../v1 origin/version-1`; restore it by making a commit on `main` with that content (`git checkout origin/version-1 -- .` after `git rm -r .`), never by rewriting history. GitHub releases and tags can only be made by the owner: Claude's sessions are refused.

## Backlog

Items 1 to 13: page review of 2026-12-20, about version 1. Items 14 to 23: the ideas for version 2.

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
| 13 | Content: sources, 2026 entry, "GPT-3 and AlphaFold 2" wrap, candidate additions | Done 2026-12-21 (added word2vec 2013 and Copilot 2021; LSTM and DQN mentioned in stories); its rule on sources was reversed 2026-12-30, see Sources above |
| 14 | Every milestone its own full-screen stage, the year behind it | Done 2026-12-22 |
| 15 | Real materials and light | Done 2026-12-22 |
| 16 | Light and weather per era (always light theme) | Done 2026-12-22 |
| 17 | Grains flow up the spiral and build the next scene; their number grows with the years | Done 2026-12-22 |
| 18 | Poster-like opening with the ribbon | Done 2026-12-22 |
| 19 | Five big moments: 1997, 2012, 2016, 2017, 2022 | Done 2026-12-22 |
| 20 | Hook headline and a sourced human moment per milestone | Done 2026-12-22 |
| 21 | A real ending | Done 2026-12-22 |
| 22 | Optional sound | Done 2026-12-22 |
| 23 | Play button, the climb as a film | Done 2026-12-22 |

Screenshots for a before/after comparison: serve the old commit and the new code with a plain local browser at 1366×768, 1200×657, 720×800 and 390×844, device scale 2, with `prefers-reduced-motion` on so both freeze at the same moment.

## Open items

- **Speed on real hardware is not measured.** Everything ran in headless Chromium without a graphics card. The quality steps exist for this reason; check a laptop and a phone, and adjust the 27 ms limit in `engine.js` or the grain counts in `world.js` if needed.
- **Not tested on real devices:** phones (touch drag), Safari, Firefox, a real trackpad, how the sound feels through speakers.
- **Keep the "today" milestone current.** The 2026 entry was checked on 2026-12-21. Re-check 2023 to 2026 and the predictions before launch and as time passes.
- Possible upgrades: newer Three.js (ES modules), analytics, translations.
