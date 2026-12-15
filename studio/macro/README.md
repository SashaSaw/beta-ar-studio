# Beta AR • Macro viewer

Open Beta-Macro.html in Chrome or another WebGL 2 browser. No server is required. Use Tour for the camera move, or choose Jacket, Fabric or Thread. Scroll over fabric to zoom. Click to set the focal plane, shift-drag to pan, drag to orbit, and click the aperture control to change depth of field. Save frame exports a clean PNG. The scale indicator measures the view magnification relative to the initial framing.

## Material

The shell, sleeves and hood have a procedural shader. It traces alternating crossing yarns in local surface coordinates, shades the twisted filaments and fades to the underlying image at wider angles. A depth pass supplies adjustable blur. The weave is illustrative. Its dimensions, colours and filament structure were not measured from an actual garment. Zippers, trim and branding retain the earlier model's simpler materials. Side and rear shapes are estimates. At grazing angles or near seams, texture distortion and aliasing may be visible.

The macro effect runs in Three.js. A standard GLB viewer alone will show the original jacket. The original photo URLs are in sources.txt. This independent study does not include commercial publishing rights.

## Rebuild

Run npm ci in the extracted source root. From the macro subdirectory run node pack.cjs. To render a silent video with Chrome installed, run node animate.cjs and then the following command.

    ffmpeg -framerate 30 -i frames/%d.jpg -c:v libx264 -crf 14 -pix_fmt yuv420p -movflags +faststart Beta-Macro.mp4

Edit weave.js for the yarn shading, viewer.js for camera motion and focus, or template.html for the controls.
