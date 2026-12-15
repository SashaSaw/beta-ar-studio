---
name: beta-ar-studio
description: Build, debug, photograph or explain the Beta AR and Alpha SV Studio jackets and apply their Blender and Three.js techniques to interactive garments. Use for garment fit, panel attachments, fabric shaders, rain, zipper interaction, product shots, regression checks or project usage analysis.
---

# Beta AR Studio

Start with the view that exposes the problem. For an attachment gap, open **Details → Zip seam** and move the zip halfway. For a silhouette change, start dry with wind at zero. Keep a matching before frame with the colour, camera, fit and weather recorded.

Use the [project guide](../../../docs/lessons.md) for examples, the 18 release lessons, the Alpha SV reconstruction recipe and usage arithmetic. Read [construction notes](../../../studio/panels/README.md) for garment limits and Blender export details. Paths below start in `studio/panels` unless specified.

## Choose the edit

- **Fit and cut.** Use the Atelier cage and `blender_study.py`. Preserve vertex order, object name, transforms, UVs and topology for transfer. Save sculpt edits separately. Check profile and front before adding motion. The Alpine Blender snapshot captures one pose.
- **Moving attachments.** Trace `viewer.js` and the affected module. Sample the deformed panel on both sides of a join. Share displacement at matching knots and space teeth by distance along the moving track. Inspect the backing from the side. Preserve intentional separation in Panels.
- **Surface detail.** Use geometry for raised edges, thread bodies and silhouettes. Use panel coordinates for directional weave and sheen. Check grazing light, thread zoom and a full view for shimmer.
- **Rain and sound.** Follow exposure in `weather.js`, travel and merging in `runoff.js`, refraction in `waterPass.js` and sound in `ambience.js`. Separate missing contacts from invisible beads. Fix the camera and simulation time, reverse the rain source, then check sheltered areas, moving cloth, mute and reset.
- **Interaction.** Keep pointer dragging and Fit controls on the same opening value. Check picking, release and regrab at jacket scale, including the seventh R bicep track on the Alpha SV. Use Underarm, Bicep pocket and Inside zip for occluded pulls.
- **Stills and film.** Use the released viewer or a fresh build. Inspect Chest mark, let rain settle, focus on the embroidery and check both tips of the logo at README size. Use `crest-check.cjs` and `crest-compare.cjs` to compare matched views against the previous release, and the film hooks for clean frames. Describe renders as renders and record any temporary camera changes.
- **Usage.** Separate cached input, fresh input and output. Deduplicate worker calls, include the final reporting calls and distinguish a rate-based estimate from a charge. Use the guide's dated totals only for v0.1–v0.17.

## Check the result

Use the root README for setup. Run `node pack.cjs` after viewer changes. Rebuild the Atelier GLBs first only when needed. Compare the same views against the previous release. Run `node check-seams.cjs atelier/Larch.glb` for joins and `node check-pulls.cjs` plus `node verify-drag.cjs` for controls (all seven tracks including R_bicep on the Alpha SV). Verify the standalone file offline for packaging changes.

Report the affected layer, evidence from the relevant checks and any visual approximations. For a new iteration follow the repository's AGENTS.md. Keep publication separate from local experimentation.
