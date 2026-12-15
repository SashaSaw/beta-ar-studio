# Beta AR • One shell. Every forecast.

Independent motion design study. 30.5 seconds, 1920 × 1080, 60 fps, silent.

## How the reference works

The screen capture starts on the closing logo. The next title appears around 0.5 seconds and repeats near 30.5. The repeat gives the approximate duration of one edit. The capture has no audio track. It shows the result, so the original editing software and production process are unknown.

| Recording time | Visible technique | Beta AR treatment |
| --- | --- | --- |
| 0.5–3 s | Moving images inside letters, then a tilted contact sheet fills the frame | Mask close-ups into Beta AR, resolve to white, then zoom the grid into the yellow hood |
| 3–7 s | Punctuation moves into a product interaction | Move the full stop in “One drop” along an arc, expand contour rings, fan out five shells and wipe upward at the zipper |
| 7–14 s | Graphic shapes link products and action | Wrap flowing lines around a shell, cut to rain on a hood, expand white into a snow scene |
| 14–20 s | Zoom into a landscape, then draw over photography | Reveal a route by distance along a polyline while moving the camera towards the summit |
| 20–26 s | Cards orbit, collapse and replay at higher speed | Sort photos by depth on a rotating ellipse, collapse to black and reprise the colours |
| 26–30.5 s | A single dot resolves into a short line and logo | Repeat the yellow punctuation, hold on the fossil mark |

## Rebuild on macOS

Use Python 3.12 with Pillow, NumPy and opencv-python-headless, plus FFmpeg with libx264 on PATH. The font is the macOS Helvetica Neue collection. From this directory run `python render.py proof` to inspect half-second samples or `python render.py` to write Beta-AR.mp4. The renderer uses prepared transparent PNGs and JPEGs. No network connection or original screen recording is needed. Edit frame(t) to change scene timing and copy. The Y colour constant uses BGR order.

## Sources

Product photographs, prepared cutouts and brand mark from [Arc’teryx Beta AR Jacket](https://arcteryx.com/us/en/shop/mens/beta-ar-jacket-1062). See sources.txt for individual original files. Mountain photographs from Unsplash. The weather, route, typography, and camera animation were created for this edit. The route is illustrative. This concept does not include publishing clearance for brand assets or photography.
