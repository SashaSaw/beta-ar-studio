# Arc’teryx Shell Studio

A series of independent studies of Arc’teryx shells, starting with the Beta AR and now including the Alpha SV. The latest iteration reconstructs the Alpha SV from the Arc’teryx product page using the same Python/Blender and Three.js pipeline as the Beta AR studies.

![The golden Larch Alpha SV shell in the v0.18.0 Crest study, with wind, rain and raised harness chest pockets](assets/crest-jacket.jpg)

[Download the Crest viewer](https://github.com/SashaSaw/beta-ar-studio/releases/download/v0.18.0/Beta-Crest.html) · [Watch the film](https://github.com/SashaSaw/beta-ar-studio/releases/download/v0.18.0/Beta-Crest.mp4) · [Compare Bond and Crest](https://github.com/SashaSaw/beta-ar-studio/releases/download/v0.18.0/Beta-Crest-comparison.html) · [All releases](https://github.com/SashaSaw/beta-ar-studio/releases)

[Open the live jacket](https://sashasaw.github.io/beta-ar-studio/) · [Compare the zip attachment with Glide](https://sashasaw.github.io/beta-ar-studio/compare.html) · [Earlier Blender snapshot and pattern](https://github.com/SashaSaw/beta-ar-studio/releases/tag/v0.14.0). Choose **Details → Zip seam** for a side view. Drag a zipper pull or cord lock directly; the Alpha SV adds a left bicep pocket and harness chest pockets. Choose **Details → Underarm**, **Bicep pocket**, **Hem adjuster** or **Inside zip** for hidden hardware. Select **Enable sound** and **Weather → Storm** for stereo rain.

## What we learned

[Read the field guide](docs/lessons.md) for a lesson from each of the 18 iterations, a map of the source code and practical ways to inspect seams, simulate rain, [recreate the chest close-up](docs/lessons.md#photograph-the-chest-mark) and reconstruct another shell from Arc’teryx product views.

**Technology stack** · Python and Blender build the shell; the Alpha SV cut is rebuilt from three-view and detail product photographs before the same sculpt and gravity transfer. Three.js, WebGL 2 and GLSL render it in the browser. JavaScript drives interaction and weather, Web Audio synthesizes the sound, and FFmpeg assembles the film. Node.js and esbuild package the offline viewer.

**Project usage** · The historical Beta AR series used 128,469,590 tokens across 1,055 calls. The [per-iteration breakdown](docs/lessons.md#usage-and-cost) explains that estimate. The v0.18 Alpha SV session is not included in the historical total.

### Use the Codex skill

Open this repository in Codex and invoke [`$beta-ar-studio`](.agents/skills/beta-ar-studio/SKILL.md) with the part you want to inspect or change. For example,

> $beta-ar-studio Compare the main zip at half travel from the front and side. Explain how the tape follows the yoke and show me how to test the join.

## Iterations

| Release | Source | What changed |
| --- | --- | --- |
| [v0.18.0](https://github.com/SashaSaw/beta-ar-studio/releases/tag/v0.18.0) | [Crest](studio/panels/) | Reconstructed the Alpha SV from the Arc’teryx product page: helmet StormHood, taller collar, harness chest pockets, left bicep pocket, internal dump pockets, hem adjusters, RS-style pull grips and five Alpha SV colourways. |
| [v0.17.0](https://github.com/SashaSaw/beta-ar-studio/releases/tag/v0.17.0) | [Bond](studio/panels/) | Joined the main zip to the moving collar, yoke and shell with folded tape backing and added a side inspection view. |
| [v0.16.0](https://github.com/SashaSaw/beta-ar-studio/releases/tag/v0.16.0) | [Glide](studio/panels/) | Direct mouse control for six zippers, an inside pocket view and louder weather audio with a toolbar switch. |
| [v0.15.0](https://github.com/SashaSaw/beta-ar-studio/releases/tag/v0.15.0) | [Squall](studio/panels/) | Stereo weather, sliding drawcords, shape-preserving sleeve lifts and ray-cast rain beads. |
| [v0.14.0](https://github.com/SashaSaw/beta-ar-studio/releases/tag/v0.14.0) | [Alpine](studio/panels/) | Articulated sleeves, joined underarm vents, a raised hood with working cord controls, revised lighting and rain, and a 56-piece test pattern. |
| [v0.13.0](https://github.com/SashaSaw/beta-ar-studio/releases/tag/v0.13.0) | [Detail](studio/panels/) | Shared panel movement, geometric stitching, rebuilt zippers and cords, a woven label and simulated rain. |
| [v0.12.0](https://github.com/SashaSaw/beta-ar-studio/releases/tag/v0.12.0) | [Atelier](studio/panels/) | Editable Blender shell, sculpted cut and gravity study with five interactive colourways. |
| [v0.11.0](https://github.com/SashaSaw/beta-ar-studio/releases/tag/v0.11.0) | [Studio](studio/panels/) | Room reflections, moving fabric shadows, softer floor contact and revised hood folds. |
| [v0.10.0](https://github.com/SashaSaw/beta-ar-studio/releases/tag/v0.10.0) | [Runoff](studio/panels/) | Rain beads accumulate, merge and travel downhill across the fabric. |
| [v0.9.0](https://github.com/SashaSaw/beta-ar-studio/releases/tag/v0.9.0) | [Finish](studio/panels/) | Panel-specific sheen, directional micro-creases and stitched borders. |
| [v0.8.0](https://github.com/SashaSaw/beta-ar-studio/releases/tag/v0.8.0) | [Hardware](studio/panels/) | Six operable zippers, opening panels, split tapes and swinging pulls. |
| [v0.7.0](https://github.com/SashaSaw/beta-ar-studio/releases/tag/v0.7.0) | [Hood](studio/panels/) | Adjustable hood volume, drawcord gathers and a wind-resistant peak. |
| [v0.6.0](https://github.com/SashaSaw/beta-ar-studio/releases/tag/v0.6.0) | [Drape](studio/panels/) | Gravity, fabric tension, bending and coarse self-contact under changing wind. |
| [v0.5.0](https://github.com/SashaSaw/beta-ar-studio/releases/tag/v0.5.0) | [Panel construction and weather](studio/panels/) | 56 fabric pieces, separate hardware, directional wind and wetness. |
| [v0.4.0](https://github.com/SashaSaw/beta-ar-studio/releases/tag/v0.4.0) | [Wind study](studio/wind/) | Revised garment shapes and animated wind deformation. |
| [v0.3.0](https://github.com/SashaSaw/beta-ar-studio/releases/tag/v0.3.0) | [Woven fabric](studio/macro/) | Thread-scale shading, focus and camera controls. |
| [v0.2.0](https://github.com/SashaSaw/beta-ar-studio/releases/tag/v0.2.0) | [Three.js turntable](studio/) | Five colourways in a standalone viewer with orbit controls. |
| [v0.1.0](https://github.com/SashaSaw/beta-ar-studio/releases/tag/v0.1.0) | [Motion film](film/) | Animated photo masks, kinetic type and a mountain route. |

The release attachments preserve each delivered export and its original project archive. Each tag marks the corresponding source import. Checksums are in the releases directory.

## Credits

Unofficial visual study. Product photography and brand marks belong to their respective owners. See the source lists included with each study. This project does not include commercial clearance for those assets.

## Run the latest study from source

Use Node 22 and Python 3.11 from the repository root. The Python shell generator in `studio/panels/build.py` now carries the Alpha SV dimensions; earlier tags preserve the Beta AR generator. The Blender engine builds five Alpha SV colourways from the panel grids. [Download the editable Blender study](https://github.com/SashaSaw/beta-ar-studio/releases/download/v0.12.0/Beta-Atelier.blend) or [compare the two silhouettes](https://github.com/SashaSaw/beta-ar-studio/releases/download/v0.12.0/Beta-Comparison.jpg).

```sh
cd studio
npm ci
cd panels
python3.11 -m venv .venv
.venv/bin/python -m pip install bpy==4.5.18 numpy==1.26.4 scipy==1.17.1
.venv/bin/python blender_study.py
node pack.cjs
```

Open `Beta-Field.html` in a WebGL 2 browser. Choose **Fit** to adjust the hood or operate any of the seven zippers (including the bicep pocket), **Panels** to inspect the assembly, **Weather** to direct wind and rain, and **Thread** for a close-up. See the [pattern layout](studio/panels/Panel-layout.svg) and [construction notes](studio/panels/README.md) for the reconstructed geometry and simulation limits.

## What to test next

1. **Helmet hood and collar.** Compare the raised crown, wider brow and deeper rear against the Alpha SV hood and side photographs. Start with zero wind and adjust **Fit → Hood volume** and **Drawcord pull** while watching the taller stand collar.
2. **Harness pockets and bicep zip.** Inspect the chest zips sitting above harness height, then drag the **R_bicep** pull on the left upper sleeve. Choose **Details → Chest pocket**, **Bicep pocket** or **Hem adjuster** and check **Inside zip** for the internal security pocket and two dump pockets.
3. **Uniform 100D face and weather.** Check that the yoke, body and sleeves share the same Alpha SV colour and stiffness without the Beta AR hybrid contrast. Test opposing gusts and directional rain under the helmet hood.

## Check the archive

With Python 3, Git and a signed-in GitHub CLI, run `python3 tools/check_releases.py` from a full clone with tags. It compares each local tag with the published commit and checks GitHub's asset digests against the committed SHA-256 manifests.
