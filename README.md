# Math3D (fork) — matrices and vector fields

A fork of **[math3d-react](https://github.com/ChristopherChudzicki/math3d-react)** by Christopher Chudzicki, the 3D math visualiser behind [math3d.org](https://www.math3d.org). Plot surfaces, curves, points, vectors and implicit surfaces from LaTeX-style expressions, drive them with sliders, and animate them.

This fork keeps the original editor, object types, sliders and rendering. It adds:

- **Better matrix support** (matrix / column literals, products, Ctrl+M).
- **A much more capable vector-field object** (field lines with flux-based seeding, slice planes, heat maps, stop spheres, automatic seeding from point charges).
- **Local scenes**: scenes are plain JSON files, and the *Examples* button opens the demos shipped with the repository (no server needed).

Everything else comes from the original project.

## Quick start

1. Open `math3d.html` in a browser (double-click is enough, no build step, no server).
2. Click **Examples** to open a demo, or **Open JSON** to load any scene file.
3. **Save JSON** stores your scene as a file.

> The page loads jQuery from `code.jquery.com`, so the first start needs an internet connection (or a locally cached copy).

### Demos

| File | What it shows |
|---|---|
| `electric_three_charges.json` | Three point charges in a triangle: field lines, y = 0 cross-section with heat map, equipotentials |
| `electric_dipole.json` | Two point charges / dipole, same toolset |
| `electric_charged_cylinder.json` | Charged conducting cylinder (analytic + quadrature model) |
| `magnetic_straight_wire.json` | Straight wire, Biot–Savart, logarithmic seeding, moving charges |
| `magnetic_current_loop.json` | Rectangular current loop, flux-seeded lines |
| `magnetic_bar_magnet.json` | Bar magnet (charged-face model, B = H + M) |
| `demo1_solenoid.json` | Solenoid (quadrature model) |
| `planet_orbit_analemma.json` | Kepler orbit, rotating planet and analemma; uses matrix products |

### Adding your own demos

Put the scene (`*.json`, `"format": "math3d-scene"`) next to `math3d.html` and run

```bash
python3 embed_examples.py          # or: python3 embed_examples.py <folder> <path/to/math3d.html>
```

The script embeds all scenes from the folder into `math3d.html` (so the *Examples* list works from `file://`, where browsers forbid reading neighbouring files). The list entry is the scene's `metadata.title`; an optional `metadata.description` is shown after it.

If the page is served over HTTP you can instead (or additionally) list files in an `examples.json` next to the page: `[{"file": "my_scene.json", "title": "My scene"}]`. Such entries are fetched on demand, with no rebuild.

## Matrices

- Toolbar buttons **Matrix 3×3** and **Column 3×1** insert a matrix / column vector into the focused math field. **Ctrl+M** (Cmd+M) inserts a 3×3 matrix.
- Typed commands: `\matrix` (3×3), `\matrixtwo` (2×2), `\matrixfour` (4×4), `\matrixcol` (3×1), `\matrixcoltwo` (2×1).
- The multiplication sign is inserted automatically around a matrix literal, so `\matrix{...}\cdot v` and `\matrix{...} v` both work.
- Results of matrix expressions are converted to plain arrays, so they can be used directly as points, vectors, curve and surface components, or field values.
- Example: `planet_orbit_analemma.json` builds the orbit as `Rot·(Pt(t)+Sft)` with a rotation matrix `Rot` and a shift column `Sft`.

## Vector fields

The vector-field object draws field lines (or classic arrows) of a field `E(x, y, z)` inside a box (`rangeX/Y/Z`). Lines are integrated with an adaptive Dormand–Prince 5(4) scheme at unit speed, in **both** directions from each seed, until they leave the box, enter a stop sphere, or the field becomes (almost) zero or singular. Closed loops are detected and drawn closed. Line colour comes from the colour map applied to `colorExpr(m)`, where `m = |F| / |F|max` is in `[0, 1]`.

### Settings

| Setting | Meaning |
|---|---|
| `expr` | The field, `_f(x,y,z) = [Fx, Fy, Fz]`. |
| `rangeX/Y/Z` | Box in which lines are traced. |
| `fieldLines` | On: field lines. Off: arrows on the sample grid. |
| `scale` | Arrow length factor (arrow mode). |
| `seeds` | Explicit list of seed points `[[x, y, z], ...]`. |
| `autoSeed` | Automatic seeding from `stopSpheres` (see below). |
| `seedPlane` | `[±axis, offset]`: seeds on an axis-aligned plane; the sign of the axis is the direction of the normal. |
| `seedPattern` | `grid` or `rings` for `seedPlane` seeding. |
| `lines` | Number of lines: an integer, or `[columns, rows]` for the `grid` pattern. With `autoSeed` it is the count for the strongest charge. |
| `samples` | `[nx, ny, nz]` grid seeds, used when no other seeding is given. |
| `slice` | `[axis, offset]`: restrict the field to a plane (axis 1/2/3 = normal x/y/z; 0 or empty = off). |
| `sliceFrame` | Draw the slice plane frame and a faint panel. |
| `sliceHeatmap` | Colour the slice plane by field magnitude (`\|F\|`, 40×40 grid); lines are then drawn dark. |
| `stopSpheres` | `[[x, y, z, r], ...]`: lines end inside these spheres (point charges, poles). |
| `end`, `arrowCount`, `size`, `width` | Arrowheads on the lines, arrows per line, arrowhead size, line width. |
| `color`, `colorExpr` | Colour map and the mapping of the normalised magnitude to it. |

### Seeding modes and their priority

Exactly one mode is used, chosen in this order:

1. **`seeds` (explicit list).** Every point is traced as given. In slice mode points are projected onto the plane.
2. **`autoSeed` with `stopSpheres`.** See below.
3. **`seedPlane` (flux-weighted).** Seed density is proportional to `max(0, ±F·n)` on the plane, so every line carries about the same flux.
   - `grid` pattern: columns of equal flux, rows of equal flux inside each column. With `lines = [columns, rows]` odd counts give symmetric patterns.
   - `rings` pattern: a centre point plus concentric rings of equal flux (axisymmetric fields).
   - With `slice`, seeds go on the line *slice ∩ seed plane* with equal flux between neighbours (singular regions such as thin wires are excluded).
4. **`samples` (regular grid).** Seeds on a regular grid. A seed is dropped when it lies closer than 35 % of the grid step to an already traced line, so lines do not crowd.

### `autoSeed` for point charges

Put one stop sphere on every charge (`[x, y, z, rc]`, e.g. the drawn sphere radius) and switch `autoSeed` on; `seeds` and `seedPlane` stay empty.

- The net outward flux of every sphere is computed numerically. A sphere gets `round(lines · |flux| / max|flux|)` seeds, so line count is proportional to charge. Spheres with less than 3 % of the maximum flux are skipped.
- Seeds sit on a sphere of radius `1.15·rc`. In **slice mode** they lie on the circle cut by the slice plane at equal in-plane flux (the count is rounded to an even number, so no seed lies on a symmetry axis). In **3D mode** a Fibonacci sphere lattice is used.
- **Sources** (positive flux) are seeded first and all their lines are drawn. **Sinks** (negative flux) are seeded afterwards, and a sink seed is dropped if an existing line already passes closer than half the seed spacing (0.8× in 3D). Lines from sources to sinks are therefore never drawn twice, and only gaps are filled: lines that come from infinity or that left the box and re-enter.
- Works for any number of charges and any signs (dipole, triangle, all-negative systems, ...).

### Limits and tips

- At most 500 lines; the build has a 12 s budget and reports an error if exceeded.
- The result is cached and recomputed only when a relevant setting changes; while a slider is dragged the previous result may be reused briefly.
- Slice mode traces lines inside the plane (the normal component of the field is ignored), which is exact when the plane is a symmetry plane of the source (e.g. y = 0 for charges in the xz plane).
- Lines are cut where `|F|` drops below `1e-6` times, or exceeds `30` times, the median field magnitude at the seed points. For fields with an extreme dynamic range choose seeds in the region you care about.
- Very expensive field expressions (heavy quadrature models) slow every line integration step; reduce `lines` or the number of quadrature nodes.

## Scene files

Scenes are JSON: `{"format": "math3d-scene", "version": 1, "dehydrated": {...}}`. *Open JSON* and *Save JSON* use this format; the files in this repository are examples of it.

## Credits and license

This project is a fork of [ChristopherChudzicki/math3d-react](https://github.com/ChristopherChudzicki/math3d-react) and is distributed under the **Mozilla Public License 2.0**, the same license as the original. Source files covered by the MPL remain under the MPL, and modifications to them are made available under the same terms. See `LICENSE` for the full text, and the original repository for the upstream copyright notices.

Math3D is built on React, MathQuill, math.js, three.js and MathBox, among others; see the original project for their licenses.
