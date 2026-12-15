# Beta AR • Three.js motion study

Double-click Beta-3D.html to play the offline viewer in a WebGL 2 browser. Drag to turn, scroll to zoom and click a swatch to isolate one finish. The silent video is a 12-second 1600 × 900 render at 30 fps.

Each GLB in models/ loads directly into Three.js or Blender. The five finishes share an estimated shape. Separate meshes describe the shell, sleeves, cuffs, collar facing, hood, pocket tapes, pulls and zip. The meshes overlap at seams. They are for visualisation, without a sewing pattern or a cloth simulation rig. Front details come from Arc’teryx photography. Side and rear texture coordinates reuse small regions of that imagery, so expect stretching and baked lighting, especially in close shots. This is an independent prototype. Brand image publication rights have not been cleared.

## Edit

Run npm ci, edit viewer.js and run node pack.cjs to bundle the models and viewer into Beta-3D.html. To export with Chrome installed, run node animate.cjs and then run the following command.

    ffmpeg -framerate 30 -i frames/%d.jpg -c:v libx264 -crf 15 -pix_fmt yuv420p -movflags +faststart Beta-3D.mp4

To regenerate geometry, run model.py with Python 3.12, NumPy and opencv-python-headless installed, then repack. Source photographs are listed in sources.txt. Three.js licence included.
