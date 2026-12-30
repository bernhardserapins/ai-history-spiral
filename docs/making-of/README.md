# The making of “A history of AI”

How this site went from a sketch of a spiral to thirty full-screen scenes, in December 2026. Every step that changed the look is here, with pictures from before and after.

The same milestone, Deep Blue in 1997, in the first build and today:

| First build, 20 December | Version 2, 22 December |
|---|---|
| ![First build, 20 December: 1997 in the first build](img/1-first-1997.webp) | ![Version 2, 22 December: 1997 in version 2](img/v2-1997.webp) |


## The steps

| Step | Date | What changed | Saved as |
|---|---|---|---|
| [0. The brief](#0-the-brief) | 20 Dec | What the site should be, and what it should not look like | |
| [1. Path or spiral](#1-path-or-spiral) | 20 Dec | Two ways to travel through time, side by side | |
| [2. The first build](#2-the-first-build) | 20 Dec | 28 milestones on a spiral, each with a small scene | `6a7d753` |
| [3. The year moves over](#3-the-year-moves-over) | 20 Dec | Year and era to the right, clear of the animation | `9f4509d` |
| [4. Review, items 1 to 6](#4-review-items-1-to-6) | 21 Dec | True colours, bigger scenes, light theme only | `69ef802` |
| [5. Review, items 7 to 13](#5-review-items-7-to-13) | 21 Dec | Better scenes, navigation, text version, speed, sources. **This is version 1** | `d61dc10`, branch `version-1` |
| [6. Ten ideas](#6-ten-ideas) | 22 Dec | Concept pictures for a much bolder site | |
| [7. Version 2](#7-version-2) | 22 Dec | All ten built: items 14 to 23 | `fab51c7` |
| [8. Easier reading](#8-easier-reading) | 30 Dec | Links for curious people instead of academic papers | `main` |
| [9. Up is up](#9-up-is-up) | 30 Dec | Scrolling and the arrow keys follow the spiral, with a hint on the opening screen | `v3.0` |
| [10. A hand shows the way](#10-a-hand-shows-the-way) | 30 Dec | On touch screens a small hand swipes down | `8b2892f` |
| [11. Phones held sideways](#11-phones-held-sideways) | 30 Dec | Everything fits on a low, wide screen | `main` |

## 0. The brief

An interactive history of artificial intelligence in 3D, from the artificial neuron of 1943 to today, ending with predictions. The visitor scrolls through time and opens each milestone for its story.

Three choices from the first day shaped everything after it:

- **It must not look like the usual AI site.** No dark backgrounds with neon, no purple gradients, no glass panels.
- **No demos to play with.** Instead, one picture in motion per milestone that shows what was achieved.
- **Only the major milestones**, 25 to 35 of them.

## 1. Path or spiral

Two previews with the same content: a glowing path that runs into the distance, and a spiral that climbs. Bernie chose the **spiral**.

| Glowing path (rejected) | Spiral (chosen) |
|---|---|
| ![Glowing path (rejected): the glowing path](img/0-nav-path.webp) | ![Spiral (chosen): the spiral](img/0-nav-spiral.webp) |


## 2. The first build

28 milestones, seven eras, and a small animated scene on a white disc for each. No model or picture files: every shape is made in code, which is still true today.

| Opening view | A milestone |
|---|---|
| ![Opening view: the opening view](img/1-first-open.webp) | ![A milestone: AlexNet, 2012](img/1-first-2012.webp) |


What was not right yet: the track of the spiral ran through every scene, the scenes were small, and the large year sat on top of the animation.

## 3. The year moves over

The year and the era name moved to the right, so that they no longer cover the scene.

| Before | After |
|---|---|
| ![Before: year on the left](img/1-first-1997.webp) | ![After: year on the right](img/2-right-1997.webp) |


## 4. Review, items 1 to 6

A review of the whole page gave a list of thirteen numbered improvements. The first six were about what you see first.

**1, 5 and 6. True colours, bigger scenes, no clutter.** Ink had turned teal and amber had turned yellow because of how the light was calculated. The camera moved closer, and the spiral steps out of the way.

| Before | After |
|---|---|
| ![Before: 1997 before the review](img/2-right-1997.webp) | ![After: 1997 after items 1 to 6](img/3-review-1997.webp) |


**2 and 3. Name tags and the open story.** Tags were cut off at the edges, and an open story hid the scene on phones and small laptops.

| Before | After |
|---|---|
| ![Before: open story on a phone](img/r-before-m-1958-open.webp) | ![After: open story on a phone](img/r-after-m-1958-open.webp) |


**4. Light theme only.** The dark version looked like the very style the brief asked to avoid.

| Before | After |
|---|---|
| ![Before: the dark theme](img/r-before-k-2017.webp) | ![After: light, whatever the computer is set to](img/r-after-k-2017.webp) |


## 5. Review, items 7 to 13

**7. Six weaker scenes** were redrawn. The first AI winter, for example, now showed what froze: the funding.

| Before | After |
|---|---|
| ![Before: the first AI winter](img/r-before-d-7-1973.webp) | ![After: the first AI winter](img/r-after-d-7-1973.webp) |


| Before | After |
|---|---|
| ![Before: reasoning models](img/r-before-d-7-2024.webp) | ![After: reasoning models](img/r-after-d-7-2024.webp) |


**8. The era bar** became readable, and got a "Today" marker.

| Before | After |
|---|---|
| ![Before: the era bar](img/r-before-b-8-bar.webp) | ![After: the era bar](img/r-after-b-8-bar.webp) |


**9. Finding your way.** The buttons name the milestones they lead to, one push on a trackpad moves one milestone, and there is a way back to the whole spiral.

| Before | After |
|---|---|
| ![Before: navigation](img/r-before-d-9-1997.webp) | ![After: navigation](img/r-after-d-9-1997.webp) |


**10 to 13, mostly behind the scenes.** Lettering that waits for its font, a plain-text version of the timeline, a picture for shared links, fewer than half as many drawing steps in the opening view, sources that lead to the original papers, and two new milestones: word2vec (2013) and code-writing AI (2021). That made thirty.

| New: text version | New: word2vec, 2013 | New: AI writes code, 2021 |
|---|---|---|
| ![The text version](img/r-new-d-11-text.webp) | ![word2vec](img/r-new-d-13-2013.webp) | ![AI writes code](img/r-new-d-13-2021.webp) |

This state is **version 1**. It is kept complete on the branch `version-1`.

## 6. Ten ideas

The question was now: how does this become so beautiful that people want to see all of it? The answer was ten ideas, numbered 14 to 23, with concept pictures drawn in 3D before anything on the site was touched.

| Version 1 | Concept |
|---|---|
| ![Version 1: version 1](img/6-now-1973.webp) | ![Concept: the concept](img/6-concept-1973.webp) |


| Version 1 | Concept |
|---|---|
| ![Version 1: version 1](img/6-now-2022.webp) | ![Concept: the concept](img/6-concept-2022.webp) |


| Idea | |
|---|---|
| 14 | Every milestone gets the whole screen, with the year standing behind it like a poster |
| 15 | Real materials and light: lacquer, brass, wood, glass, snow |
| 16 | Every era has its own light and weather, always bright |
| 17 | Between milestones the scene falls apart into grains, which fly up the spiral and build the next one |
| 18 | An opening like a poster |
| 19 | Five big moments: 1997, 2012, 2016, 2017 and 2022 |
| 20 | A headline that makes you curious, and one true human moment per milestone |
| 21 | A real ending |
| 22 | Sound, if you want it |
| 23 | A play button: the whole climb as a film |

All ten were approved.

## 7. Version 2

### The opening (18)

| Version 1 | Version 2 |
|---|---|
| ![Version 1: the opening of version 1](img/4-version1-open.webp) | ![Version 2: the opening of version 2](img/v2-open.webp) |


The spiral became a wide ribbon that carries a small model of every one of the thirty scenes.

### From concept to scene (14, 15, 16)

| Concept | Built |
|---|---|
| ![Concept: the concept for 1973](img/6-concept-1973.webp) | ![Built: the finished scene](img/v2-1973.webp) |


| Concept | Built |
|---|---|
| ![Concept: the concept for 1997](img/6-concept-1997.webp) | ![Built: the finished scene](img/v2-1997.webp) |


### Between two milestones (17)

| Concept | Built: on the way from 2011 to 2012 |
|---|---|
| ![Concept: the concept](img/6-concept-between.webp) | ![Built: on the way from 2011 to 2012: on the way from 2011 to 2012](img/v2-mid.webp) |


Every object comes apart exactly where its grains lift off. In 1943 a handful of grains make the trip, today it is a storm: that is the growth of data, without a chart.

### On a phone

| Version 1 | Version 2 | Version 1 | Version 2 |
|---|---|---|---|
| ![Version 1 on a phone, opening](img/phone-v1-open.webp) | ![Version 2 on a phone, opening](img/phone-v2-open.webp) | ![Version 1 on a phone, 2016](img/phone-v1-2016.webp) | ![Version 2 on a phone, 2016](img/phone-v2-2016.webp) |

### The ending (21)

After the last prediction the camera steps back, and the whole climb is there at once. Version 1 simply stopped at 2035.

![The ending of version 2](img/v2-end.webp)

### Things a picture cannot show

- **Everything moves.** The king trembles before he falls, the snow drifts, the stone on the Go board sends a wave through all the others.
- **Sound (22)** is off until you switch it on. Every era has its own mood, the winters are only wind, and the objects make their own small noises.
- **Play (23)** runs the whole climb in just under six minutes.
- **Human moments (20).** Each one was checked by opening its source. Good stories that could not be confirmed were left out.

### All thirty, before and after

| | Version 1 | Version 2 |
|---|---|---|
| **1943**<br>The artificial neuron | ![1943 in version 1](img/v1-1943.webp) | ![1943 in version 2: A brain cell made of logic](img/v2-1943.webp) |
| **1950**<br>Turing asks “Can machines think?” | ![1950 in version 1](img/v1-1950.webp) | ![1950 in version 2: Could you tell it from a person?](img/v2-1950.webp) |
| **1956**<br>The Dartmouth workshop | ![1956 in version 1](img/v1-1956.webp) | ![1956 in version 2: They thought it would take one summer](img/v2-1956.webp) |
| **1958**<br>The Perceptron | ![1958 in version 1](img/v1-1958.webp) | ![1958 in version 2: It learned by being wrong](img/v2-1958.webp) |
| **1966**<br>ELIZA | ![1966 in version 1](img/v1-1966.webp) | ![1966 in version 2: The first machine people confided in](img/v2-1966.webp) |
| **1969**<br>The limits of the perceptron | ![1969 in version 1](img/v1-1969.webp) | ![1969 in version 2: One straight line was not enough](img/v2-1969.webp) |
| **1973**<br>The first AI winter | ![1973 in version 1](img/v1-1973.webp) | ![1973 in version 2: Then everybody left](img/v2-1973.webp) |
| **1980**<br>Expert systems | ![1980 in version 1](img/v1-1980.webp) | ![1980 in version 2: An expert in a filing cabinet](img/v2-1980.webp) |
| **1986**<br>Backpropagation | ![1986 in version 1](img/v1-1986.webp) | ![1986 in version 2: Mistakes, passed backwards](img/v2-1986.webp) |
| **1987**<br>The second AI winter | ![1987 in version 1](img/v1-1987.webp) | ![1987 in version 2: The expensive machines fall](img/v2-1987.webp) |
| **1989**<br>Networks learn to read | ![1989 in version 1](img/v1-1989.webp) | ![1989 in version 2: It read the post](img/v2-1989.webp) |
| **1997**<br>Deep Blue beats Kasparov | ![1997 in version 1](img/v1-1997.webp) | ![1997 in version 2: The king tips over](img/v2-1997.webp) |
| **2009**<br>ImageNet | ![2009 in version 1](img/v1-2009.webp) | ![2009 in version 2: Show it everything](img/v2-2009.webp) |
| **2011**<br>Watson wins Jeopardy! | ![2011 in version 1](img/v1-2011.webp) | ![2011 in version 2: The machine buzzed first](img/v2-2011.webp) |
| **2012**<br>AlexNet | ![2012 in version 1](img/v1-2012.webp) | ![2012 in version 2: The day computers learned to see](img/v2-2012.webp) |
| **2013**<br>Words become numbers | ![2013 in version 1](img/v1-2013.webp) | ![2013 in version 2: King, minus man, plus woman](img/v2-2013.webp) |
| **2014**<br>Generative adversarial networks | ![2014 in version 1](img/v1-2014.webp) | ![2014 in version 2: The forger and the critic](img/v2-2014.webp) |
| **2016**<br>AlphaGo beats Lee Sedol | ![2016 in version 1](img/v1-2016.webp) | ![2016 in version 2: The move nobody saw coming](img/v2-2016.webp) |
| **2017**<br>The Transformer | ![2017 in version 1](img/v1-2017.webp) | ![2017 in version 2: Every word looks at every other](img/v2-2017.webp) |
| **2018**<br>Pretrained language models | ![2018 in version 1](img/v1-2018.webp) | ![2018 in version 2: First, it read the library](img/v2-2018.webp) |
| **2020**<br>GPT-3 and AlphaFold 2 | ![2020 in version 1](img/v1-2020.webp) | ![2020 in version 2: A fifty-year puzzle folds up](img/v2-2020.webp) |
| **2021**<br>AI learns to write code | ![2021 in version 1](img/v1-2021.webp) | ![2021 in version 2: Press Tab to accept](img/v2-2021.webp) |
| **2022**<br>Image generation and ChatGPT | ![2022 in version 1](img/v1-2022.webp) | ![2022 in version 2: Out of noise, a picture](img/v2-2022.webp) |
| **2023**<br>Multimodal models | ![2023 in version 1](img/v1-2023.webp) | ![2023 in version 2: It looked at a sketch and built it](img/v2-2023.webp) |
| **2024**<br>Reasoning models | ![2024 in version 1](img/v1-2024.webp) | ![2024 in version 2: It stops to think](img/v2-2024.webp) |
| **2025**<br>Agents | ![2025 in version 1](img/v1-2025.webp) | ![2025 in version 2: Give it the goal, not the steps](img/v2-2025.webp) |
| **2026**<br>AI coworkers | ![2026 in version 1](img/v1-2026.webp) | ![2026 in version 2: A new kind of colleague](img/v2-2026.webp) |
| **2028**<br>Prediction: AI research partners | ![2028 in version 1](img/v1-2028.webp) | ![2028 in version 2: Who had the idea?](img/v2-2028.webp) |
| **2030**<br>Prediction: robots that learn by watching | ![2030 in version 1](img/v1-2030.webp) | ![2030 in version 2: Watch me once](img/v2-2030.webp) |
| **2035**<br>Prediction: the open questions | ![2035 in version 1](img/v1-2035.webp) | ![2035 in version 2: Where does the path lead?](img/v2-2035.webp) |

### What went wrong on the way

- The folded protein of 2020 first appeared as one large black blob: a ring with a radius of zero.
- On the Go board of 2016 the wave went *under* the wood and took the stones with it.
- The full-screen picture of 2022 painted itself over its own prompt bar.
- The sentence of 2017 could not be read from the side. The camera had to climb.
- The thirty small models on the ribbon first weighed 3.6 MB. They are 1.1 MB now, and about half that when a server compresses them.
- The dial of 1986 had a square card around it that nobody had asked for.

### Not known yet

All of this was built and tested on a computer without a graphics card. How smoothly it runs on a normal laptop or phone, and how it behaves in Safari and Firefox, still has to be tried. The page lowers its own quality when it feels slow.

## 8. Easier reading

The links under each story used to lead to the original papers. That was correct, but it felt like homework. The wish now: people should explore their curiosity, not feel as if they were reading an academic paper.

So most papers made way for Wikipedia, magazine articles and one set of animated drawings (3Blue1Brown, for 1986), and the line now starts with "Read more" instead of "Sources". The magazine stories behind the human moments stayed. Three less easy links stayed too, because nothing simpler confirms what the card says: the word2vec paper, an interview with Geoffrey Hinton and OpenAI's GPT-4 page.

One human moment changed with its links. For 2024 the card compared 12% with 74% on a school maths exam; the easier articles give OpenAI's other pair of results, 13% and 83%, so the card now says the same as the pages it links to.

| Before | After |
|---|---|
| ![Before: links to papers, 1986](img/8-before-1986.webp) | ![After: links to easy reading, 1986](img/8-after-1986.webp) |

## 9. Up is up

The spiral climbs with the years, but scrolling down used to move you up it. Now up is up: scroll up or press the up arrow to climb to later years, scroll down or press the down arrow to go back.

The opening screen is the foot of the spiral, so scrolling down there does nothing. A small hint under the buttons shows the way. On a touch screen it says "Swipe down to climb", because there you hold the page itself: pulling it down brings what is above into view. Dragging used to work the other way round and was turned to match.

| Before | After |
|---|---|
| ![Before: the opening screen without a hint](img/9-before-hint.webp) | ![After: the opening screen with the hint "Scroll up to climb"](img/9-after-hint.webp) |

## 10. A hand shows the way

On a phone the hint said "Swipe down to climb" next to an arrow pointing up. Now a small hand shows the move instead: it presses, pulls down with a pink trail behind it, and lifts off. With a mouse the hint keeps its arrow.

| Before | After |
|---|---|
| ![Before: an arrow pointing up beside "Swipe down to climb"](img/10-before-hand.webp) | ![After: a small hand swiping down beside "Swipe down to climb"](img/10-after-hand.webp) |

## 11. Phones held sideways

On a phone held sideways the opening buttons and the hint ran off the bottom of the screen. The title, buttons, cards and ending are now smaller there, and the hint moved up beside the buttons. A long story still scrolls inside its card, with the buttons always in reach.

| Before | After |
|---|---|
| ![Before: the opening buttons run off the screen](img/11-before-sideways.webp) | ![After: title, buttons and hint all fit](img/11-after-sideways.webp) |

## Going back

Nothing was thrown away. Every step in the table at the top can be opened from its commit, and version 1 has a branch of its own, `version-1`. How to look at it or bring it back is described in `CLAUDE.md` under "Hosting and versions".

*When the look changes again, add a step here with its before and after.*
