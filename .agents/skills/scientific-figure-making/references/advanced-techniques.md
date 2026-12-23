# Advanced Techniques: 3D Projection, Mixed Export, and Reproducibility

Load this only when the task needs one of the capabilities below. These are general Matplotlib techniques that extend the house-style rules in [design-theory.md](design-theory.md) and the export contract in [api.md](api.md). They do not override venue requirements.

## 1) Static 3D mesh projection (illustrations, not simulation)

When a *static* mesh illustration is required (for example a triangulated surface at a fixed camera angle), you can project geometry onto a normal 2D Matplotlib Axes instead of using `mplot3d`.

- **Transform chain:** build `MVP = projection @ view @ model`; append a column of ones to vertices `(N, 3)`, multiply, then divide by the homogeneous `w`. Keep the *display* coordinates separate from the original physical coordinates — normalized display coordinates are not lengths in the source unit.
- **Guard the divide:** reject or clip geometry where `|w|` is near zero instead of letting the projection silently blow up. This check is not a near/far clipping implementation.
- **Camera choices:** orthographic projection preserves parallel lines and relative sizes; perspective adds depth scaling. Record camera angle, distance, and field of view with the figure so the illustration is reproducible.
- **Depth ordering:** for small, non-intersecting triangles, a painter's algorithm is adequate — sort faces by projected mean depth (the sign depends on your camera convention) and draw them with a `PolyCollection`. Reorder per-face colors/rgba with the *same* index array, or colors will detach from their faces.
- **Limitations to state honestly:** painter ordering is not a z-buffer. Intersecting faces, transparent faces, and large overlapping triangles can render incorrectly. Sorting separate collections independently does not give a globally correct order. Never present a depth-derived color as a measured physical quantity.
- **Meshes from files:** simple OBJ readers handle only a restricted subset of `v`/`vt`/`vn` face records; validate the input format instead of assuming arbitrary OBJ support.

Implementation sketch — adapt, do not paste blindly:

```python
import numpy as np
from matplotlib.collections import PolyCollection

def project(vertices, mvp):
    h = np.c_[vertices, np.ones(len(vertices))] @ mvp.T
    if np.any(np.abs(h[:, 3]) < 1e-12):
        raise ValueError("projection crosses w=0; clip geometry first")
    return h[:, :3] / h[:, 3, None]

def draw_faces(ax, triangles, rgba):
    order = np.argsort(-triangles[..., 2].mean(axis=1))
    ax.add_collection(PolyCollection(triangles[order, :, :2],
                                     facecolors=rgba[order], linewidth=0.25))
```

For trajectories of points over time, reuse the same projection primitive but preserve time order; segment construction and start/end annotations are application logic. No control-theory or stability conclusion follows from the picture alone.

## 2) Export at the final physical size

- Convert millimetres to inches with `width_mm / 25.4` and set `fig.set_size_inches(...)` **before** tuning font sizes and line widths. A figure is sized for its final placement, not the screen.
- Use `bbox_inches="tight"` only when a cropped canvas is intended. If an exact canvas size is required, omit it — tight cropping changes the physical dimensions.
- The save `dpi` controls raster resolution and the resolution of rasterized layers inside vector files. High DPI does not fix blurry source images or type that is too small on the page. 300 DPI is a common default, not a universal journal rule; follow the venue.
- Check font embedding when the venue requires it; `svg.fonttype = "none"` keeps text editable in SVG.

## 3) Mixed raster/vector export

When a dense scatter or line collection makes PDF/SVG files huge or slow to open:

- Set `rasterized=True` on the **data** artist only (e.g. `ax.scatter(..., s=2, rasterized=True)`). Keep titles, labels, ticks, legends, and axes as vector artists.
- Choose the raster DPI for the *final* printed size; a low-resolution data layer enlarged later will look soft.
- Report the result as mixed raster/vector, not "pure vector". Do not rasterize the entire figure and call it SVG/PDF.
- Compare file size against visual quality; there is no guaranteed compression ratio.

## 4) PGF / TEX output

Matplotlib can emit native PGF drawing commands, which is useful when a publisher wants LaTeX-native figures.

- Use the PGF backend (`matplotlib.backends.backend_pgf` or `savefig` with `.pgf`) for pure drawing output; a `.tex` wrapper can be generated around it for standalone compilation.
- Compilation needs **XeLaTeX**, TikZ/PGF, and the `standalone` LaTeX package for a wrapper. Missing dependencies must be reported, not silently replaced by PDF/PNG.
- Keep `.tex`, `.pgf`, and any PNG sidecars for rasterized layers in the same directory and compile from that directory.
- PGF output is a list of drawing commands — it is **not** editable PGFPlots data. If the user wants PGFPlots source, that is a different deliverable.
- Default LaTeX fonts are used; non-Latin text (including Chinese) needs separate font configuration and verification.
- Reference: [Matplotlib PGF documentation](https://matplotlib.org/stable/users/explain/text/pgf.html).

## 5) Reproducible run record

For any generated figure, keep a short machine-readable record beside the outputs so the result can be reproduced and its verification status is unambiguous:

- input source/path and a hash of the input data
- parameters actually used (dimensions, DPI, formats, seeds)
- Python/NumPy/Matplotlib versions
- output paths and export status per format
- **visual inspection status** recorded separately from "code ran": `not_performed` until someone actually looks at the image, then pass/fail with notes

Do not claim a figure is complete when execution succeeded but visual inspection did not happen. Synthetic test data must be labelled as such and must not be presented as experimental results.

## Provenance

These are general Matplotlib techniques summarized in this project's own words. The technique list was prompted by the public `scientific-visualization` skill, itself derived from Nicolas P. Rougier's *Scientific Visualization: Python + Matplotlib*; no prose or code was copied from it. The upstream reference material is licensed CC BY-NC-SA 4.0 (Attribution, NonCommercial, ShareAlike): non-commercial reuse is permitted with attribution, and adapted material must stay under the same license. This file contains original prose only, so no upstream text or code is redistributed here.

## Related files

- [SKILL.md](../SKILL.md) — when to load this skill
- [design-theory.md](design-theory.md) — house style, palette, typography
- [api.md](api.md) — helper contracts and supported formats
- [tutorials.md](tutorials.md) — end-to-end walkthroughs
