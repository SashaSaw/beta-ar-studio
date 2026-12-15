# Building an interactive jacket in the browser

[Live jacket](https://sashasaw.github.io/beta-ar-studio/) · [Release history](../README.md#iterations) · [Codex skill](../.agents/skills/beta-ar-studio/SKILL.md) · [Usage and cost](#usage-and-cost)

The v0.18 **Crest** study applies the same stack to a second shell: the Arc’teryx **Alpha SV**. Its source photographs, colourway samples and product-page feature list are recorded in [studio/panels/sources.txt](../studio/panels/sources.txt) and `studio/assets/Alpha-SV-*`. Start with **Details → Bicep pocket**, then open **Details → Chest pocket** and drag the bicep slider in **Fit**. Compare it with the v0.17 Bond viewer using the generated comparison page.

The most useful way to inspect Bond is still to **open the main zip halfway and look sideways**. From the front, a strip of zipper tape can look sewn in even when it floats in front of the jacket. Switch to **Details → Zip seam** and watch the tape meet the yoke as the slider moves. [Compare Glide and Bond](https://sashasaw.github.io/beta-ar-studio/compare.html) to see why the attachment matters.

That test captures a lesson we used throughout the project. Choose a view and an action that can reveal the defect before deciding what to change.

## Where to make a change

| Desired change | Start here | What to preserve |
| --- | --- | --- |
| Change the cut | [Python and Blender](../studio/panels/blender_study.py) | The panel grid and vertex correspondence used to transfer edits |
| Change motion or fit | [Drape](../studio/panels/drape.js), [fit](../studio/panels/fit.js), [silhouette](../studio/panels/silhouette.js) | Shared edges, neck anchors and sleeve volume |
| Change surface appearance | [Weave](../studio/panels/weave.js), [finish](../studio/panels/finish.js), [embroidery](../studio/panels/embroidery.js) | The direction of each panel and the height of raised thread |
| Change the zip | [Backing](../studio/panels/placket.js), [zippers](../studio/panels/zippers.js), [pulls](../studio/panels/pull.js) | One track for teeth, slider, stops and pointer travel |
| Change rain | [Weather](../studio/panels/weather.js), [runoff](../studio/panels/runoff.js), [optics](../studio/panels/waterPass.js) | The point of contact as the cloth moves |
| Change presentation | [Viewer](../studio/panels/viewer.js), [lighting](../studio/panels/lighting.js), [inspection](../studio/panels/inspection.js) | Matching cameras and light for comparisons |
| Change sound or video | [Web Audio](../studio/panels/ambience.js), [camera sequence](../studio/panels/feature-film.js), [FFmpeg export](../studio/panels/render-film.sh) | Weather timing, sound direction and a silent path |
| Ship offline | [Node and esbuild packer](../studio/panels/pack.cjs) | Shared geometry across five GLBs and all assets embedded in the HTML |

Blender supplies the evaluated shell. Three.js loads it and runs the interactive scene in WebGL 2. JavaScript updates motion and attachments. GLSL handles fine surface detail and optical effects. Chrome renders the 480 frames of the 20-second film at 24 fps. FFmpeg combines them with the synthesized soundtrack. GitHub Pages hosts the viewer.

## One lesson from each release

These are suggested experiments based on what each version introduced. The [release table](../README.md#iterations) links to the actual builds.

| Version | Lesson | Try it |
| --- | --- | --- |
| 01 · Film | Decide which detail each shot needs to explain. | Sketch the path from the whole garment to the first point of interaction. Watch the cut muted. |
| 02 · Turntable | Rotation exposes errors a single photograph hides. | Lock the lighting and compare the side, back and front in two colours. |
| 03 · Macro | A convincing weave needs a useful viewing distance. | Zoom out slowly. If the yarn turns into moving stripes, fade high frequencies sooner. |
| 04 · Wind | A gust needs anchors. | Reverse the wind. Compare the protected collar with the loose hem. |
| 05 · Panels | Panel boundaries determine where details can attach. | Separate the pieces and trace a seam across the [pattern](../studio/panels/Panel-layout.svg). |
| 06 · Drape | Gravity and bending need a quiet baseline. | Turn wind off and inspect the elbow, hem and unsupported spans before tuning gusts. |
| 07 · Hood | Local fit changes need a fixed boundary. | Change volume and cinch while watching the neckline and peak. |
| 08 · Hardware | Test the whole path of a moving fitting. | Stop the pull at 0%, 50% and 100%. Watch for crossed teeth or a sliding stop. |
| 09 · Finish | A fabric highlight should follow the panel grain. | Rotate a sleeve under fixed light. Check the direction of the weave across its seam. |
| 10 · Runoff | A bead needs a history from impact to drainage. | Follow a pair of drops downhill. Their volumes should add when they merge. |
| 11 · Studio | Light reveals shape as well as colour. | Hold exposure constant and check hood shadows and floor contact as the jacket moves. |
| 12 · Atelier | Keep the base cut editable. | Compare shape keys in grey with identical lighting and save an untouched cage. |
| 13 · Detail | Put real depth where the camera can see it. | Inspect a stitch from the side. Use curved thread geometry for the arch and shading for filaments. |
| 14 · Alpine | Articulation exposes hidden joins. | Lift both sleeves and inspect vent clearance, the underarm and the hood from below. |
| 15 · Squall | Make independent effects respond to the same controls. | Sweep the weather direction. Check the wet side, stereo balance and movement together. |
| 16 · Glide | Releasing a control is part of using it. | Open the jacket, let go, find the pull again at normal scale and close it. |
| 17 · Bond | Follow the moving edge along its entire length. | Inspect the backing at the collar, yoke and body during opening and closing. |
| 18 · Crest | A new jacket is a new pattern, not a recolour. | Move the chest pockets above harness height, add the left bicep track and test the taller helmet hood against the product photographs. Compare old and new in the same views with `crest-check.cjs`. |

## Practical recipes

### Move the shell without losing the trim

Use the [Atelier export instructions](../studio/panels/README.md) for editable geometry. Save a copy and keep the shell name, transforms, vertex order and topology. Dynamic remeshing breaks the correspondence. The Alpine snapshot has static fittings. A major change to the cut can require refitting them even if the transfer succeeds.

For a moving join, sample the two live panel edges, build the tape and folded return from those samples, then place the teeth by cumulative distance along the curve. Equal steps in vertex index give uneven spacing when points bunch up. Check the assembled jacket first. The exploded view deliberately separates parts.

### Diagnose rain in three passes

1. **Exposure.** Set wind to zero, aim rain from one side and inspect the sheltered side. If both sides wet equally, check visibility and source direction.
2. **Motion.** Follow one bead on an inclined panel. Project gravity onto its surface and keep the contact attached to the moving triangle. When two beads merge, the new radius is the cube root of the sum of the cubed radii, subject to the model's size limits.
3. **Optics.** Compare the shaded cloth before and after the water pass. The renderer copies the shaded scene once for refraction. At grazing angles check for halos and drops visible through folds.

The model approximates cloth and water. Drops interact with underlying panels, with no separate collision test for every stitch. The [construction notes](../studio/panels/README.md) describe the limits of the cloth test, lighting and contact model.

### Photograph the chest mark

[Open the finished README render](../assets/bond-embroidery.jpg). In the Larch viewer choose **Details → Chest mark**. Start with little wind, let rain collect, then pause the rainfall so airborne streaks clear. Keep the tips of the fossil inside the crop. Focus on the rib stitches and soften the folds farther away. Inspect the result at full resolution and at the width of the README.

For the published still we used the Bond film view, a temporary depth-of-field adjustment and a 1440 × 806 viewport. The following values reproduce the framing in a local rendering session. The public viewer keeps its original focus settings.

- Open the standalone HTML with `#film` and wait for `window.ready`. The film-only `detail` helper normally disables depth blur. In a temporary build use aperture index 1 and change the blur multiplier from 54 to 29 in the viewer shader.
- Start with `detail('mark', 18)`. Set `testRig.weather` to wind 0, rain 1, tilt 75 and azimuth 15. Advance 105 calls to `testRig.draw()`, set rain to 0 and advance nine more.
- Capture `detail('mark', 18.8, 0.155)`. It returns a base64 JPEG. Expect some variation in drop placement and rendering across devices.

### Reconstruct another shell from the product page

1. **Collect evidence.** Save the product page URL and the gallery views for every colourway in `studio/panels/sources.txt`; keep the key reference photos under `studio/assets/` so the study stays reproducible. Product copy gives the feature list (pocket count, hood type, hem system, fabric weight).
2. **Sample the colours.** Read front-view photographs against their neutral background, sample shell and hardware tones, and set the `hi`, `lo` and `tint` palette triplets in `build.py`. Treat these as visual approximations, not measured dyes.
3. **Change the cut and features.** Edit the panel dimensions in `build.py` first, keeping the 56-piece pattern topology and shared-edge construction. Move pocket paths in the `fr[side]` grid, add a zipset on the relevant sleeve or body panel, and keep hardware names aligned with `hardware.js`/`pull.js`. Update the pattern layout and pattern-proof placements.
4. **Transfer through Blender.** Run `build.py`, `validate.py`, `layout.py`, `.venv/bin/python blender_study.py`, then `node pack.cjs`. Update `pack.cjs` variant names and the viewer palette labels when colourways change.
5. **Compare and verify.** Run the seam and interaction checks, capture matched views from the old release viewer and the new build with `node crest-check.cjs old.html Beta-Field.html`, build the comparison page, and keep the standalone HTML, film, source archive, Blender study and pattern ZIP in the release.

### Keep the viewer responsive

Measure a whole-jacket frame and a macro frame separately. A small field of view can still submit thousands of invisible objects. Bond culls off-camera rain instances and cuff fibres, reuses stationary macro shadows and shares geometry across colourways. Keep simulation state alive when skipping invisible draws so drops do not restart on camera movement. Check the packer's byte equality test before sharing geometry after a model edit.

### Give Codex a testable brief

> Compare Glide and Bond with the same camera and half-open zip. Find where the tape separates from the yoke in profile. Preserve all six drag controls and the exploded view. Show matching before and after crops and report the largest join gap.

For a new iteration, record the baseline file, camera, colour, weather, pose and expected behaviour. Ask for a small comparison first. Reserve high-resolution captures and full film exports for the selected result. Save measurements with the change so the next investigation can start from evidence.

## Checks before sharing

Follow the [build instructions](../README.md#run-the-latest-study-from-source). Run these from `studio/panels` after exporting the GLBs. The browser checks use Chrome.

```sh
node check-seams.cjs atelier/Larch.glb
node pack.cjs
node check-pulls.cjs
node verify-drag.cjs
```

- **Geometry.** Bond checks 307 rows on each side across seven poses, or 4,298 row checks, plus 2,339 fixed joins. A passing result still needs a side view to catch visible gaps in the backing.
- **Interaction.** Check all seven pulls including R_bicep, release and regrab the main slider, then return from Inside zip. Confirm Fit and direct manipulation agree.
- **Appearance.** Compare dry front and profile, opposing winds, directional rain, separated panels and thread zoom under matched conditions. Recheck the darkest colour for lost detail.
- **Delivery.** Open the standalone HTML offline. Try all five colourways, enable and mute sound, and inspect the first and final film frames. Keep earlier exports and verify release digests with the [archive check](../README.md#check-the-archive) for a new release.

## Usage and cost

Across the first 17 Beta AR iterations, **1,055 model calls used 128,469,590 tokens**. The estimated standard API equivalent was **$73.57 USD (about £57.30)**. The v0.18 Alpha SV session is not included in this historical total. This is a retrospective estimate for this project. The subscription logs do not establish a separate cash charge. The estimate excludes local rendering, hardware and later documentation work.

| Version | Cached input | Fresh input | Output | Calls | Estimated USD |
| --- | ---: | ---: | ---: | ---: | ---: |
| Motion film | 972,715 | 34,810 | 9,548 | 34 | $1.05 |
| Three.js turntable | 1,507,234 | 22,167 | 10,095 | 26 | $1.18 |
| Woven fabric | 1,781,334 | 20,696 | 9,169 | 23 | $1.24 |
| Wind study | 5,109,933 | 86,022 | 16,202 | 51 | $3.38 |
| Panel construction and weather | 15,870,537 | 102,190 | 34,053 | 80 | $8.53 |
| Drape | 453,195 | 260,367 | 3,228 | 16 | $2.39 |
| Hood | 736,046 | 8,867 | 2,358 | 17 | $0.46 |
| Hardware | 964,670 | 12,711 | 3,951 | 18 | $0.65 |
| Finish | 556,958 | 6,170 | 1,891 | 9 | $0.35 |
| Runoff | 835,094 | 8,916 | 3,147 | 12 | $0.53 |
| Studio | 1,266,174 | 27,900 | 3,671 | 18 | $0.88 |
| Atelier | 5,480,608 | 41,390 | 10,398 | 55 | $2.94 |
| Detail | 43,497,991 | 302,065 | 68,352 | 273 | $22.55 |
| Alpine | 23,801,262 | 335,001 | 50,882 | 256 | $14.24 |
| Squall | 12,984,588 | 134,087 | 33,667 | 111 | $7.61 |
| Glide | 5,981,635 | 34,959 | 9,616 | 33 | $3.06 |
| Bond | 4,920,901 | 32,523 | 7,646 | 23 | $2.53 |
| **Total** | 126,720,875 | 1,470,841 | 277,874 | 1,055 | $73.57 |

The table summarizes local call records. Each worker call is counted once. The saved Bond report ended before the last two calls. Those added 451,740 cached input, 886 fresh input and 372 output tokens. The totals include those calls. Individual dollar amounts round to cents after calculation.

The [GPT-6.3 Astra standard rates](https://developers.openai.com/api/docs/models/gpt-6.3-astra) used here were $0.40 per million cached input tokens, $8 per million fresh input tokens and $40 per million output tokens. The largest request had 244,844 input tokens, below the 272,000 long-context threshold. The records showed zero cache writes billed separately. The conversion uses [£0.7788 per dollar on 15 December 2026](https://wise.com/us/currency-converter/usd-to-gbp-rate/history/15-12-2026).

```text
USD = (126,720,875 × 0.40 + 1,470,841 × 8 + 277,874 × 40) / 1,000,000
    = 73.570038
GBP = 73.570038 × 0.7788 ≈ 57.30
```

**What to budget for next time.** Detail and Alpine together consumed about 53% of all tokens. Cached input accounted for 98.64% of the project total and still cost about $50.69 at these rates. Keep a short record of decisions, link the relevant source modules and send only the comparison frames needed for review. When estimating a new project, measure fresh input and output separately and check the current model, context tier and cache policy. A token count alone cannot predict the bill.
