# Arc’teryx panel and weather study

Open the downloaded HTML in a WebGL 2 browser. The page works offline and includes the five model files. The Crest release includes a 20-second film with stereo sound.

## Crest • v0.18 • Alpha SV

The Alpha SV is reconstructed from the Arc’teryx product page and the gallery photographs cited in [sources.txt](sources.txt). Reference photos for the five colourways and key views are kept under `studio/assets/Alpha-SV-*`. The cut keeps the 56 patterned fabric pieces of the Beta AR study but changes the silhouette and features: a slightly longer, deeper hem, a roomier regular body and sleeves, a taller stand collar, a larger helmet-compatible StormHood with a wider brow and raised crown, harness-compatible chest pockets moved up and outward, a left bicep zip pocket on screen right, two internal dump pockets, a zippered internal security pocket, Cohaesive-style hem adjusters and ribbed moulded RS-style pull grips. The uniform 100D face uses near-equal yoke and body tones and softer body ripples than the hybrid Beta AR.

The five Alpha SV colourways are Larch, 24K Black, Aquaculture / AC, Dark Jade and Stoneflash. Colours were sampled from the product photographs and are visual approximations. **Fit** now exposes seven zippers: Main, Left/Right pocket, Left/Right vent, Inside zip and R bicep. Drag any slider or ring directly; **Details** adds **Chest pocket**, **Bicep pocket** and **Hem adjuster** views. **Inside zip** includes the internal dump pocket meshes. The pattern archive is `Beta-Crest-pattern.zip` (56 pieces, 111 join groups, chest pocket and bicep placements). Internal dump pockets and hem adjusters are unpatterned additions to the viewer.

Checks for this iteration: `node check-seams.cjs atelier/Larch.glb` reports 4,452 row checks, 2,339 joins, sub-micron join gaps and 17.8 mm vent opening; `node check-pulls.cjs` passes all seven tracks including R_bicep; `node verify-drag.cjs`, `node verify.cjs`, `node crest-check.cjs` against the v0.17 Bond viewer and `node sweep.cjs` pass. Compared with v0.17 in matching views, the taller hood and collar, raised chest pockets and bicep zip are visible; the main seam and weather systems are shared. These remain visual reconstructions from photographs, not factory patterns.

## Bond • v0.17

Choose **Details → Zip seam** to inspect the chest in profile. Both sides of the main tape now follow the live collar, yoke and shell edge samples. Folded woven backing joins the channel to the cloth. The teeth follow distance along the track, and the slider and stops sit on the new chain. The hardware separates intentionally in Panels.

The main seam regression checks 307 rows per side across seven poses, including the backing, tape, channel and panel knots. This covers the main closure in the viewer. The earlier Blender snapshot and pattern are unchanged.

## Glide • v0.16

Drag a slider, ring or pull tab along the zipper. Hover to see the opening percentage. **Details → Underarm** raises a sleeve for access. **Details → Inside zip** isolates the inner pocket. Return to **Jacket** to reassemble. In **Panels**, dragging rotates the exploded model. The sliders in **Fit** remain available.

Use **Enable sound** in the top toolbar or interact with the jacket to start stereo playback. **Weather** controls volume. **Storm** turns on both wind and rain. **Mute sound** silences the viewer until you enable sound or adjust the volume. The browser must allow audio playback.

Run `node check-pulls.cjs` for all seven tracks on the Alpha SV (the earlier six on older tags) and `node verify-drag.cjs` to check releasing and regrabbing the main pull at jacket scale.

## Squall • v0.15

[Open the live viewer](https://sashasaw.github.io/beta-ar-studio/) · [Compare Glide and Bond](https://sashasaw.github.io/beta-ar-studio/compare.html)

- Open **Weather**, select **Storm** and adjust volume. The volume slider controls the application mix. Stereo gusts, high wind, fine rain and individual impacts follow the source directions and intensity. No microphone, external tracks or network calls are needed. The film uses the same synthesis and weather timeline.
- **Details → Eyelet** shows the cord feeding through the recessed rim. Drag on the braid or lock, or use **Fit → Drawcord pull**. The braid bends around a constrained path with a shader opening in the yoke. This approximates feeding without solving friction.
- The rigid sleeve section rotates around the shoulder. The cap and gusset flex to maintain the raglan seam. A shared mesh relaxation pass clears the armpit. The forearm no longer follows the front slider.
- Each bead uses an analytic ray intersection with a moving ellipsoid. The local fabric plane receives its contact shadow and refracts the shaded shell image. Reflections approximate studio lights. This limits work to the area of each drop and excludes offscreen light transport.

Run `CHECK_LAYERS=1 node check-seams.cjs` and then `.venv/bin/python layers.py` after the Blender build. The test checks 22 paired and asymmetric sleeve and zipper poses for intersections between exterior panel meshes. Each triangle is inset by up to 0.045 mm to ignore intentional stitched contact. The test also measures edge drift across the forearms and cuffs. It does not test every instant, shader displacement, same-panel folds, internal layers, trims or individual stitches. Use `node verify.cjs` for audio, weather and controls and `node sweep.cjs` for additional renders.

## Inspect the jacket

- **Details** moves the camera to fifteen inspection points. Slider and pull views position the main zip partway down. Teeth closes the chain and Neck label opens it. Rain turns on a front shower. The lens switches to All sharp.
- **Details → Underarm** raises the right arm and opens the vent. **Fit** independently raises either sleeve to 72° and controls both vents. Left and right refer to the screen in the initial view. Lower the sleeves with the same sliders.
- **Details → Drawcord** centres on the barrel. Drag the barrel down to pull or up to release. The two locks move together. Use **Details → Hood** to inspect the result or adjust it in **Fit**.
- **Panels** separates groups of pieces and hardware. Rotate to see the inside. Select **Jacket** to reassemble and reset the view.
- Drag to orbit, Shift-drag to pan and scroll over the jacket to zoom. Click to focus. The aperture button cycles depth of field. **Thread** centres on a fabric sample. **Save frame** exports a PNG.
- **Weather** controls wind strength and direction independently of rain rate, tilt and direction. The directions refer to the garment in its initial front view. 0° means from the front, 90° from screen right, 180° from behind and 270° from screen left. Rain tilt starts vertically down. For a side-by-side test, use **Storm**, change the rain angle, then use **Dry shell** to reset moisture. A rain rate of zero allows gradual drying.
- Wind motion and background rain fade during macro inspection to keep the focal point steady. Wetness still accumulates. Each colourway retains its own moisture when you switch.

## Construction

Each GLB has 56 patterned fabric pieces, two unpatterned internal dump pocket meshes and 190 meshes in total. The cheek, crown, peak and rear hood pieces join a wraparound neckline behind the stand collar. The front and rear sleeve caps share the raglan curves and underarm edges of the body. Paired edges have coincident coordinates and averaged normals. The left bicep zip follows the outer upper sleeve; chest pocket openings use the same split-tape and receiver mechanic as the earlier pockets. The mesh objects remain separate to allow exploded inspection. Zipper paths follow the assembled surface. Main teeth, tape, tracks, sliders, rings, cords, pulls and cuff fasteners are independent geometry. Pocket, bicep and vent tracks represent sealed zips. Fit animates the seven zip assemblies. The main opening moves the front pieces and the storm guard. The underarm vents separate real gusset and flank edges. The harness chest pockets, bicep pocket and internal pockets use split tape edges and shader cutouts. The internal slider faces into the shell. The bicep pull follows the posed sleeve. Pull swing uses a damped pendulum per track. The zip stops stay on the garment. Extreme settings can reveal intersections or gaps.

The Crest pattern ZIP includes 56 full-size SVG templates, 111 groups of matched seams, 10 mm trial allowances, balance marks, placement guides and a test assembly sequence. Start with Read first.txt. Print a 100 mm reference bar at actual size and measure it. These are ungraded pattern experiments for a mock-up. Check nape, crown, sleeve mobility, grain and closures on a toile. Matching edge lengths are a mathematical constraint, not a physical measurement. The viewer adds shaping and movement after this base pose. The two internal dump pockets and hem adjusters are not included as pattern pieces.

Panel-layout.svg contains the current Alpha SV unsculpted surfaces. The orange marks indicate main, harness chest, bicep and vent zip locations. The marker dots show edge samples. The source includes the full coordinate arrays in pattern.npz. The layout uses least-squares conformal flattening with scale restored from 3D edge lengths. Double curvature distorts flat lengths. 3D edge matching does not guarantee that independently flattened edges can be sewn together without adjustment.

This is a visual reconstruction informed by product views. Colours, cloth structure, dimensions, pocket bags and hidden layers are inferred. It is not an Arc’teryx factory pattern. Do not cut fabric from the diagram without physical measurements, fitting, seam allowances, interfacing and a test garment. The five variants use the same reconstructed cut. The archived model includes a photo crop. Detail replaces it with a reconstructed collar patch and typeset artwork. The source mark and product images belong to the respective rights holders. No commercial publication clearance is included.

## Physics and rendering

The real-time viewer uses a reduced spring lattice stepped at 90 Hz. Directional pressure and gusts load the surface according to orientation. The shoulder zone and zip have more restraint. Displacements are interpolated onto panels and hardware, with shading normals updated during motion. Rain exposure uses a projected depth grid of the rest shape. Accumulated moisture changes colour, roughness and beading. The contact model uses sampled rain-facing triangles and coarse cloth self-contact. Material constants are estimates. Strong gusts can distort small details. Ordinary GLB viewers display the static models. The weave, weather and controls run in Three.js.

## Rebuild

Run npm ci in studio with Node 22. To regenerate geometry use Python 3.12 with NumPy, scipy, opencv-python-headless, Pillow and resvg-py. Skip the first three Python steps to use the supplied source models.

From the panels directory run the following commands.

    python build.py
    python validate.py
    python layout.py
    # Use the separate Python 3.11 environment described below.
    .venv/bin/python blender_study.py
    node pack.cjs
    # Optional full-scale proof with NumPy, SciPy and Shapely 2
    python pattern_proof.py
    node verify.cjs
    node check-seams.cjs
    node check-pulls.cjs
    node verify-drag.cjs
    node sweep.cjs
    node inspect-details.cjs
    # Compare the current build with a previous release viewer
    node crest-check.cjs /path/to/Beta-Bond.html Beta-Field.html
    node crest-compare.cjs
    sh render-film.sh
    node snapshot.cjs
    .venv/bin/python snapshot.py

The verification and video scripts use Chrome. The mesh generator is build.py. Edit weather.js for dynamics, weave.js for the macro shader, and viewer.js for the controls and camera path.

### Drape

Shoulder suspension, gravity, stretch, three-point bending and short-range self-contact run on a 40 mm lattice. The rest springs maintain volume. Small folds can intersect.

### Hood

Fit adjusts the crown volume and drawcord tension. A shared displacement function gathers the cheeks and lining around a fixed neckline. The peak samples a shared wind displacement across its depth to resist bending. Travel is limited to 36 mm per lock, with 2 mm modeled slack. Travel drives a prescribed gather without simulated friction or a force solver.

### Finish

Warp-oriented highlights and small creases follow each flattened panel. The virtual 2.85 mm stitch spacing follows measured edge lengths. Detail uses arched three-dimensional stitch bodies and curved satin embroidery anchored to the yoke. The shaders add filament texture and woven relief. The material values are visual estimates.

### Runoff

Rain exposure seeds up to 3,200 approaching drops and surface beads per colourway. Additional ellipsoids pass outside the garment. Each bead follows gravity projected onto its local panel and merges by volume with nearby beads. Drops leave moisture at their sample points and drain at boundaries. Impact paths start from sampled surface hits. The simulation runs on the underlying triangles and the rendered drops follow their displaced corners. Drops do not independently collide with every thread or fitting. Expanded views hide the beads. A second pass refracts the shaded shell through the drop instances. Surface radii are limited to 1.29 mm on the hood and 1.93 mm elsewhere.

### Studio

A filtered six-card environment lights the shell and hardware. A shadow pass follows the deformed fabric and openings, with a softened floor shadow at full view. Ambient occlusion uses visible depth. Reflected light comes from the room map, so the jacket does not bounce coloured light onto itself.

### Alpine • v0.14

Run node check-seams.cjs atelier/Larch.glb after Blender export. The test checks 2,339 fixed outer joins, vent tape clearance, stop travel and closure. The renderer uses one copy of the common geometry in the offline file. It reuses stationary macro shadows and culls cuff fibres and rain instances outside the inspection view.

To compare, pass the Bond and Glide HTML paths to both node alpine-check.cjs and node profile-zip.cjs, then run node alpine-compare.cjs. Use node bench.cjs with both paths for synchronous 960 × 720 Chrome frame times.

### Detail • v0.13

The main zip applies a common displacement to matching panel edges. The hood deformation stays pinned at the neckline. The regression test probes 2,459 edge groups through opening and closing. Its measurements cover the paired outer shell coordinates. The secondary openings still use cutouts and fitted tapes. Tiny hardware intersections remain possible.

Use Beta-Bond.html for live weather, fit and all five colours. The earlier Beta-Alpine.blend is a dry, closed Larch snapshot with an editable shell, separate trim objects, cuff fibres and topstitches converted to curves. Wear, highlights and fine fibres use different shading in Blender and WebGL. Blender trim stays in its captured pose during shell edits. Save a separate copy before changing the shell. To export edited base geometry, start from the Atelier cage and follow the instructions below. The viewer adds elbow allowance after export.

The release film uses feature-film.js at 24 fps. The standalone comparison page uses close-up captures from the first seam repair and the final build. Hardware can be at a slightly different point in its swing between the two shots.

### Atelier • Blender 4.5

Open Beta-Atelier.blend to work on the shell. The comparison render has the original on the left and the revised cut on the right. Both use the same grey materials, subdivision, thickness and lighting. The shell has 37 named panel groups and 54,080 quads. The centre front stays split for the zip. In Object Data Properties, move Relaxed cut and Gravity to zero for the original cage. Disable Ease panel joins for the original edges. The hidden fittings collection is a static reference for the relaxed pose.

The main changes are sculpted into a shape key. Gravity adds 78 percent of a short eight-frame Blender cloth test pinned at the shoulders and centre front. The test omits collisions and the cloth settings are estimates. The viewer uses the evaluated cage with its original panel UVs, hardware and interactive weather. It omits the render-only thickness and subdivision. A darker back face represents the hood interior in the assembled view. Separate hood lining pieces appear in Panels.

To rebuild from this directory, use Node 22 with npm ci in the parent directory and a separate Python environment.

    python3.11 -m venv .venv
    .venv/bin/python -m pip install bpy==4.5.18 numpy==1.26.4 scipy==1.17.1
    .venv/bin/python blender_study.py
    node pack.cjs

To bring further Blender edits into the viewer, save a copy with the same object name, vertex order, topology and transforms. Edit the shape keys or use sculpt brushes with dynamic topology disabled. Export the copy with the commands below. Trim follows nearby shell vertices approximately. Large edits may require refitting the hardware.

    ATELIER_EDIT=/path/to/edited.blend .venv/bin/python blender_study.py
    node pack.cjs
