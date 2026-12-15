# Beta AR • Panel and weather study

Open the downloaded HTML in a WebGL 2 browser. The page works offline and includes the five model files. Each new release includes a six-second feature study. Run node pack.cjs and node study.cjs in this directory to render the sequence at 24 fps.

## Inspect the jacket

- **Panels** separates groups of pieces and hardware. Rotate to see the inside. Select **Jacket** to reassemble and reset the view.
- Drag to orbit, Shift-drag to pan and scroll over the jacket to zoom. Click to focus. The aperture button cycles depth of field. **Thread** centres on a fabric sample. **Save frame** exports a PNG.
- **Weather** controls wind strength and direction independently of rain rate, tilt and direction. The directions refer to the garment in its initial front view. 0° means from the front, 90° from screen right, 180° from behind and 270° from screen left. Rain tilt starts vertically down. For a side-by-side test, use **Storm**, change the rain angle, then use **Dry shell** to reset moisture. A rain rate of zero allows gradual drying.
- Wind and airborne streaks fade during macro inspection to keep the focal point steady. Wetness still accumulates. Each colourway retains its own moisture when you switch.

## Construction

Each GLB has 56 fabric pieces and 172 meshes in total. The cheek, crown, peak and rear hood pieces join a wraparound neckline behind the stand collar. The front and rear sleeve caps share the raglan curves and underarm edges of the body. Paired edges have coincident coordinates and averaged normals. The mesh objects remain separate to allow exploded inspection. Zipper paths follow the assembled surface. Main teeth, tape, tracks, sliders, rings, cords, pulls and cuff fasteners are independent geometry. Pocket and vent tracks represent sealed zips. Fit animates the six zip assemblies. The main opening moves the front pieces and the storm guard. Secondary openings use split tape edges and shader cutouts. The internal slider faces into the shell. Pull swing uses a damped pendulum per track. The zip stops stay on the garment. Extreme settings can reveal intersections or gaps.

Panel-layout.svg contains the flattened surfaces. The orange marks indicate main and hand-pocket zip locations. The marker dots show edge samples. The source includes the full coordinate arrays in pattern.npz. The layout uses least-squares conformal flattening with scale restored from 3D edge lengths. Double curvature distorts flat lengths. 3D edge matching does not guarantee that independently flattened edges can be sewn together without adjustment.

This is a visual reconstruction informed by product views. Colours, cloth structure, dimensions, pocket bags and hidden layers are inferred. It is not an Arc’teryx factory pattern. Do not cut fabric from the diagram without physical measurements, fitting, seam allowances, interfacing and a test garment. The five variants use the same reconstructed cut. A small portion of the flat product photograph provides the neck label. The source mark and product images belong to the respective rights holders. No commercial publication clearance is included.

## Physics and rendering

The real-time viewer uses a reduced spring lattice stepped at 90 Hz. Directional pressure and gusts load the surface according to orientation. The shoulder zone and zip have more restraint. Displacements are interpolated onto panels and hardware, with shading normals updated during motion. Rain exposure uses a projected depth grid of the rest shape. Accumulated moisture changes colour, roughness and beading. The streaks illustrate the rain direction. The simulation omits cloth self-collision, fluid dynamics, calibrated fabric constants and individual drop impacts. Strong gusts can distort small details. Ordinary GLB viewers display the static models. The weave, weather and controls run in Three.js.

## Rebuild

Run npm ci in Field/studio with Node 22. To regenerate geometry use Python 3.12 with NumPy, scipy, opencv-python-headless, Pillow and resvg-py. The supplied models are ready for use.

From the panels directory run the following commands.

    python build.py
    python validate.py
    python layout.py
    # Use the separate Python 3.11 environment described below.
    .venv/bin/python blender_study.py
    node pack.cjs
    node verify.cjs
    node animate.cjs
    ffmpeg -framerate 30 -i frames/%d.jpg -c:v libx264 -crf 15 -pix_fmt yuv420p -movflags +faststart Beta-Field.mp4

The verification and video scripts use Chrome. The mesh generator is build.py. Edit weather.js for dynamics, weave.js for the macro shader, and viewer.js for the controls and camera path.

### Drape

Shoulder suspension, gravity, stretch, three-point bending and short-range self-contact run on a 40 mm lattice. The rest springs maintain volume. Small folds can intersect.

### Hood

Fit adjusts the crown volume and drawcord tension. A shared displacement function gathers the cheeks and lining around a fixed neckline. The peak samples a shared wind displacement across its depth to resist bending. Cord tension is an artistic control.

### Finish

Warp-oriented highlights and small creases follow each flattened panel. The virtual 2.85 mm stitch spacing follows measured edge lengths. Stitching and thread relief are shader details. The material values are visual estimates.

### Runoff

Rain exposure seeds up to 2,800 drops per colourway. Each bead follows gravity projected onto its local panel and merges by volume with nearby beads. Drops leave moisture at their sample points and drain at boundaries. The simulation uses the underlying surface before wind and hood displacement. Expanded views hide the beads.

### Studio

A filtered room environment lights the shell and hardware. A shadow pass follows the deformed fabric and openings, with a softened floor shadow at full view. Ambient occlusion uses visible depth. Reflected light comes from the room map, so the jacket does not bounce coloured light onto itself.

For the six-second release film, run node study.cjs after packing the viewer, then encode only the first 144 frames.

    ffmpeg -framerate 24 -i frames/%d.jpg -frames:v 144 -c:v libx264 -crf 15 -pix_fmt yuv420p -movflags +faststart study.mp4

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
