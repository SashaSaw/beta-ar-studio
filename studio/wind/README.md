# Beta AR • Wind study

Open Beta-Wind.html in a WebGL 2 browser. The models are embedded and work offline. The 20-second video shows the Larch colourway in a breeze, followed by a macro dive and return.

- Choose Breeze to switch to Gust, then Wind off, then back to Breeze.
- Drag to orbit. Shift-drag to pan. Scroll over the garment to zoom.
- Choose Fabric or Thread to inspect the material. Click to focus and use the aperture button to cycle the depth of field.
- Tour plays the camera move. Save frame captures a PNG without the controls.
- Wind fades out between 1× and 4× so the focus point stays steady during inspection.

## What is modelled

The five variants are photo-fitted meshes with separate hood, sleeve, lining, cuff and hardware components. Shapes are estimates from product images. Front textures include photographic shadows and details. The side and rear surfaces are reconstructed, including rear folds derived from the Larch reference. The simulated weave does not represent a measured sample. The most faithful views are front and three-quarter. Some trim is baked into the colour maps. Close inspections at steep angles can reveal projection or seam artefacts.

Wind is a procedural vertex deformation with a travelling gust, a damped zip region, a fluttering hem and delayed sleeve and hood motion. Normals are recalculated from the moving surface. There is no simulated air pressure or collision solver. Standard GLB viewers display the base geometry. Use the Three.js viewer for wind, macro shading and depth of field.

## Rebuild

Install Node dependencies with npm ci at the source root. The GLB files are included. To regenerate those files, run build.py in wind/ using Python 3.12 with NumPy and opencv-python-headless. In wind/ run node pack.cjs to build the HTML. Run node animate.cjs with Chrome installed to generate the frame sequence. Encode from wind/ with the following command.

    ffmpeg -framerate 30 -i frames/%d.jpg -c:v libx264 -crf 15 -pix_fmt yuv420p -movflags +faststart Beta-Wind.mp4

The animation parameters are in wind.js, the macro material in weave.js and the tour in viewer.js. The viewer uses Three.js under the licence included. The source photographs and trade marks belong to their respective owners. Independent visual study. No commercial publishing clearance included.
