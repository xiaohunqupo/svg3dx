<p align="center">
  <img src="assets/title.png" alt="svg 3dx" width="320"/>
</p>

# svg3dx

[中文](README.zh-CN.md) | English

**svg3dx** is an open, XML-based format for parametric 3D geometry that extends SVG rather than replacing it. It keeps SVG's element structure, namespace model, and CSS-based styling, and adds a thin, well-defined layer for 3D primitives, parameters, logic, and display configuration.

Namespace prefix: `s3dx` · Trial URI: `urn:s3dx:draft:0.2` · Stable URI: `urn:s3dx:draft:0.1`

## Related libraries

| Repository | Role |
|------------|------|
| **svg3dx** (this repo) | Format specification and samples |
| [svg3dx-core](https://github.com/xiaohunqupo/svg3dx-core) | Parse / evaluate engine (WASM + C ABI) |
| [svg3dx-viewer](https://github.com/xiaohunqupo/svg3dx-viewer) | Embeddable viewer component |
| [svg3dx-studio](https://github.com/xiaohunqupo/svg3dx-studio) | svg3dx editor |

## What it solves

Existing parametric CAD formats (Revit families, Glodon component editors, vendor-specific parametrics) are closed and tied to proprietary kernels. Generic mesh formats (STL, OBJ, GLB) store static results with no notion of a "recipe." svg3dx fills the gap: a **human-readable, kernel-agnostic recipe format** that describes *how* geometry is parameterized, not just *what* the final shape is.

## Core design

- **SVG-compatible by construction.** 3D elements live in a custom namespace (`urn:s3dx:draft:0.2`; draft 0.1 remains readable). Standard SVG renderers ignore them and continue to render any 2D content. Binding that namespace on the root enables 3D semantics. 3D transforms use `s3dx:transform`, leaving SVG's `transform` alone.
- **Parameters via CSS custom properties.** Declare as `--name`, reference as `var(--name)`, and use CSS Values math functions (`calc` / `min` / `sin`, e.g. `calc(var(--D) - 10)`, `sin(var(--A))`). Document-wide defaults use `:root { --H: 100; }`; class rules can override. Loop injects `--loop-index` / `--loop-value`. **External params may only override direct `:root` literals** (no `var` / math-function calls); class-scoped or derived values cannot be rewritten from outside. Attribute names use lowerCamelCase (`length`, `topDiameter`). Attitude is `s3dx:transform`.
- **Logic through structure, not syntax.** Conditions are dedicated elements (`s3dx:if` / `s3dx:if-not`, attribute `test`). Loops are dedicated elements (`s3dx:loop-points`, `s3dx:loop-range`). Boolean operations are elements (`s3dx:bool-union` / `subtract` / `intersect`) with closed, order-based scoping. `<g>` is for grouping, naming, and parameter scope only.
- **Kernel-agnostic.** The format describes geometry operations; evaluation is delegated to a backend (Open CASCADE, Manifold, etc.). The spec does not prescribe numerical precision.
- **Display configuration, not cameras.** `<s3dx:model>` declares render mode (`solid` / `wireframe` / `hidden-line`) and which geometry to show. Viewpoint and projection are left to the host.
- **SMIL-shaped basic animation.** `<s3dx:animate>` drives CSS custom properties (parameter timeline); `<s3dx:animateTransform>` drives `s3dx:transform` (mechanism demos). The clock is host-implemented.

## Status

Draft numbers are specification versions. svg3dx-core, svg3dx-viewer, and svg3dx-studio version separately and record which draft they follow. The version plan is the [roadmap](docs/roadmap.en.md).

- **Draft 0.1 (stable track)**: `urn:s3dx:draft:0.1` — existing samples and viewers keep working. This track adds no further primitives.
- **Draft 0.2 (trial track)**: `urn:s3dx:draft:0.2` — features are tried in this draft and may be rewritten or removed. Frame-first sizes, `role="locator"`, the animation subset, CSS math functions, `s3dx:gltf`, and material/texture trials are in this draft. Positioning points and `ref(#id)` are withdrawn. Implementations must accept both 0.1 and 0.2.

## Repository layout

```
svg3dx/
├── assets/                 # Logo and title artwork
├── docs/                   # Specs and roadmap (0.1 stable / 0.2 trials)
│   ├── roadmap.md
│   ├── svg3dx-spec-draft-0.2.md
│   └── svg3dx-spec-draft-0.1.md
├── namespaces/             # Namespace defs + registry index
│   ├── registry.xml
│   ├── svg3dx/svg3dx.draft.0.2.xml
│   ├── svg3dx/svg3dx.draft.0.1.xml
│   └── acme/acme.equipment.1.0.xml
├── samples/
│   ├── draft-0.1/          # stable-track samples (+ assets/)
│   └── draft-0.2/          # trial-track samples (+ assets/)
├── LICENSE-MIT             # MIT (choose either)
├── LICENSE-MulanPSL-2.0    # 木兰宽松许可证第2版
├── README.md
└── README.zh-CN.md
```

## Documentation

- Roadmap: [`docs/roadmap.en.md`](docs/roadmap.en.md)
- Format specification (draft 0.2): [`docs/svg3dx-spec-draft-0.2.md`](docs/svg3dx-spec-draft-0.2.md)
- Format specification (draft 0.1 stable): [`docs/svg3dx-spec-draft-0.1.md`](docs/svg3dx-spec-draft-0.1.md)
- Metadata namespace registry: [`namespaces/registry.xml`](namespaces/registry.xml)
- Locator groups: [`draft-0.2-locator-groups.svg3dx`](samples/draft-0.2/draft-0.2-locator-groups.svg3dx)
- Animation: [`animate-param`](samples/draft-0.2/draft-0.2-animate-param.svg3dx) / [`animate-transform`](samples/draft-0.2/draft-0.2-animate-transform.svg3dx)
- Math expressions: [`draft-0.2-math-expr.svg3dx`](samples/draft-0.2/draft-0.2-math-expr.svg3dx) (`sin` / `cos` / `min` / `clamp`)
- Full sample: [`draft-0.2-example.svg3dx`](samples/draft-0.2/draft-0.2-example.svg3dx)
- Curves: [`line`](samples/draft-0.2/draft-0.2-line.svg3dx) / [`arc`](samples/draft-0.2/draft-0.2-arc.svg3dx) / [`path`](samples/draft-0.2/draft-0.2-path.svg3dx) / [`curves`](samples/draft-0.2/draft-0.2-curves.svg3dx)
- Constructs: [`extrude`](samples/draft-0.2/draft-0.2-extrude.svg3dx) / [`revolve`](samples/draft-0.2/draft-0.2-revolve.svg3dx) / [`loft`](samples/draft-0.2/draft-0.2-loft.svg3dx) / [`sweep`](samples/draft-0.2/draft-0.2-sweep.svg3dx) / [`pipe`](samples/draft-0.2/draft-0.2-pipe.svg3dx)
- Metadata (SVG `<metadata>` + vendor NS): [`metadata-oem-nozzle`](samples/draft-0.2/draft-0.2-metadata-oem-nozzle.svg3dx)
- External image textures: [`materials-maps`](samples/draft-0.2/draft-0.2-materials-maps.svg3dx) (+ [`.svg3dxz`](samples/draft-0.2/draft-0.2-materials-maps.svg3dxz); ambientCG MetalPlates006 sidecars)

## Goals

- A common, open format for parametric 3D components that any vendor or tool can implement.
- Full 2D SVG fallback: a file without 3D content remains a valid SVG.
- Human-authorable, machine-verifiable, and diff-friendly.
- An ecosystem of independent evaluators rather than a single reference implementation.

## Non-goals (v0.1)

- Defining a 3D viewport or camera model.
- Prescribing a geometry kernel or evaluation algorithm.
- Replacing IFC; svg3dx is positioned as a parametric "recipe" layer that can compile to IFC or other exchange formats.

## Author

danny许

## License

Copyright (c) 2026 danny许

Dual-licensed under **MIT** and **木兰宽松许可证第2版 (MulanPSL-2.0)**. You may choose either license.

- [LICENSE-MIT](LICENSE-MIT)
- [LICENSE-MulanPSL-2.0](LICENSE-MulanPSL-2.0)
