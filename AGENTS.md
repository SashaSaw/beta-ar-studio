# Keeping the jacket studies reproducible

Each finished iteration gets a new source commit, annotated version tag and GitHub release in SashaSaw/beta-ar-studio. Preserve the earlier versions and release files. Continue from studio/panels for the current interactive model.

1. Check the new build against the last release in matching views. Include a still-air front and profile, opposing winds, directional rain, separated panels and thread zoom where applicable.
2. Keep the source and necessary assets under version control. Exclude local recordings, secrets, caches and loose renders. Put the video, standalone viewer, project archive and any new pattern in the release.
3. Add the new version to the README and record SHA-256 checksums under releases/<tag>/SHA256SUMS. Use one file name per line with two spaces after its digest.
4. For an authorised publication, push the source commit and its annotated tag, then publish the release against that tag. Include SHA256SUMS as an attachment. Run the release check described in the README before reporting success.
