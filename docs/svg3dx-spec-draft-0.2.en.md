# svg3dx Format Specification (draft 0.2) · English

> Project overview and licensing: [README.md](../README.md) / [README.zh-CN.md](../README.zh-CN.md). Author: danny xu.  
> **Language**: This file is the **English edition**. Chinese edition: [svg3dx-spec-draft-0.2.md](./svg3dx-spec-draft-0.2.md).  
> **Official nouns**: Attribute, type, and built-in material display names are listed in [svg3dx-vocab-draft-0.2.md](./svg3dx-vocab-draft-0.2.md). Files always store English identifiers; localized official names are the normative display nouns.

## 0. Document status

- This specification is draft **0.2** (trial track). Features are tried in this draft and may be rewritten or removed. The version plan is the [roadmap](./roadmap.en.md). Namespace URI `urn:s3dx:draft:0.2` is provisional until a formal release.
- Draft **0.1** (`urn:s3dx:draft:0.1`) is the **stable** track: existing samples and hosts may keep using it; implementations must accept both 0.1 and 0.2. Migration from 0.1 is in the **Migration** chapter at the end of this document.
- Format name: `svg3dx`. Recommended namespace prefix: `s3dx`. Logo mark: `s3dx`; full title: `svg 3dx`.
- This draft file is not guaranteed to parse in a formal release. Implementations must recognize the 3D namespace by URI, not by the prefix literal (recommended prefix `s3dx`).
- A recipe file uses either `.svg` or `.svg3dx`. 3D semantics are enabled by binding the 3D namespace on the root (see §1.1), not by the extension. A distribution package uses only `.svg3dxz` (see §3.3).
- **Bilingual editions**: Chinese and English are maintained in parallel. XML element names, attribute names, and material keywords are English identifiers in both editions; the Chinese edition uses the official Chinese nouns from the vocabulary.

## 1. Document model

### 1.1 Root element and enablement

- Root element is SVG `<svg>`.
- **Enablement**: when the root binds this edition’s 3D namespace URI `urn:s3dx:draft:0.2`, 3D semantics are enabled and elements in that namespace are evaluated.
- When that URI is not bound, the document is ordinary SVG: even elements whose prefix looks like `s3dx:*` in an unknown namespace are not evaluated by this format, are not rendered as 3D, and do not affect 2D content.
- There is no separate root boolean switch; enablement and version are both expressed by the namespace URI. Standard SVG user agents ignore unknown namespaces and are unaffected for 2D rendering.
- When an implementation also reads draft 0.1, enablement is likewise the root binding of `urn:s3dx:draft:0.1`; any legacy root `svg3d` attribute is ignored.

### 1.2 Namespace

- 3D elements use namespace `urn:s3dx:draft:0.2`, recommended prefix `s3dx`.
- 3D **elements** enter the namespace: core primitives are listed in §3.2 (`box`, `cylinder`, `sphere`, `cone`, `torus`, `wedge`, `pyramid`, `prism`, `sector-cylinder`, `line`, `arc`, `path`, `extrude`, `revolve`, `loft`, `sweep`, `pipe`, `gltf`, `svg3dx`); child `<s3dx:section>` (and `<s3dx:path>` when used as a trajectory container); plus `<s3dx:if>`, `<s3dx:if-not>`, `<s3dx:loop-points>`, `<s3dx:loop-range>`, `<s3dx:bool-union>`, `<s3dx:bool-subtract>`, `<s3dx:bool-intersect>`, `<s3dx:use>`, `<s3dx:model>`, `<s3dx:materials>`, `<s3dx:material>`, `<s3dx:textures>`, `<s3dx:texture>`, `<s3dx:animate>`, `<s3dx:animateTransform>`. A machine-readable element/attribute catalog is [`namespaces/svg3dx/svg3dx.draft.0.2.xml`](../namespaces/svg3dx/svg3dx.draft.0.2.xml), registered in [`namespaces/registry.xml`](../namespaces/registry.xml); **evaluation and semantics remain defined by this document**.
- **Unprefixed attributes** (null namespace): geometry attrs (lowerCamelCase, see §3.2), plus `href`, `mode`, `test`, `points`, `start`, `end`, `step`, `active`, `params` (see §3.2.7), appearance `fill` / `material` / `opacity` (§8), and animation `attributeName` / `from` / `to` / `dur` / `repeat` / `begin` / `calcMode` / `ease` / `type` plus `fill` on animation elements (§10). On nested-recipe elements, `model` is a bare model `id` (see §3.2.7), which is a different layer from the host external parameter name that switches the active model of the current document (§7.2).
- **Namespaced attributes**: 3D transform uses `s3dx:transform` (see §3.4), **not** the SVG presentation attribute `transform`, to avoid clashing with the 2D 6-number `matrix`.
- Standard SVG parsers keep unknown-namespace elements in the DOM without rendering or further processing. This format relies on that behavior for 2D compatibility.
- **Foreign namespaces and metadata (mandatory)**: When parsing, implementations must place foreign-namespace elements/attributes fully into the DOM; official round-trips and optimize must keep those nodes intact. Geometry evaluation covers only this format’s `s3dx` semantics plus SVG grouping/style scope (see §12); foreign namespaces and the standard SVG [`<metadata>`](https://www.w3.org/TR/SVG11/metadata.html) subtree remain in the DOM for hosts and domain tools (see §9). Animation elements remain in the DOM and are interpreted by hosts that implement an animation clock (see §10).

### 1.3 2D compatibility

- Pure 2D content uses only standard SVG-namespace elements; instantiation uses standard `<use>`, not `<s3dx:use>`.
- The same `<g>` may be referenced by both standard `<use>` and `<s3dx:use>`: the former applies in 2D rendering, the latter in 3D evaluation; they do not interfere.
- This format does not define a 3D viewport. Projection, view transform, and visible range of 3D geometry are decided by the host environment.

### 1.4 World coordinate system

- **Right-handed**; **`+Z` is the height direction**.
- The **XY plane** corresponds to the SVG 2D drawing plane: unprefixed SVG geometry inside `<s3dx:section>` (`path` / `circle` / …) and `s3dx:arc` curves lie in their respective local **XY** planes.
- Prefer laying out horizontal placement and planar polylines in XY; raise along `+Z` when something needs to stand up.

## 2. Parameter system

### 2.1 Declaration sites

Parameters are CSS custom properties. Supported declaration sites (nearest declaration wins on lookup; see §2.3):

1. `:root` rules in a `<style>` block: `:root { --name: value; }` (document-level defaults, inherited by all descendants)
2. Class rules in a `<style>` block: `.className { --name: value; }`
3. Inline `style` on an element: `style="--name: value;"` (including the root `<svg>`)

**Parameter lookup**: Implementations must recognize custom properties on `:root`, class selectors, and inline `style`. `:root` matches CSS and is equivalent to declaring on the document root; root-element inline `style` and `:root` share the document-root scope, with inline winning. Documents may still use full CSS for 2D styling (implementations may ignore selectors not listed above).

### 2.2 Reference syntax

- Parameter references use standard CSS `var(--name)` (`<dashed-ident>`, same as SVG / CSS custom properties).
- Declaration and reference are paired: declare `--D: 200`, reference `var(--D)` (the `--` inside the parentheses is required).
- **Scalar arithmetic** in numeric / point and other geometry attributes must appear inside CSS Values math functions (`calc(...)`, `min(...)`, `sin(...)`, etc.); do not glue operators directly after `var()`:
  - Correct: `calc(var(--D) - 10)`, `calc(var(--R) / 3)`, `calc(sin(var(--A)) * var(--R))`
  - Incorrect: `var(--D)-10`, `var(--R)/3`
- Condition `test` allows a full comparison / logic expression (including infix arithmetic); see §2.6.
- `[name]` and `var(name)` without `--` are not supported; implementations must treat such forms as syntax errors and warn.
- Loop iteration variables are legal dashed-idents: `var(--loop-index)`, `var(--loop-value)`, etc. (see §6).

### 2.3 Scope lookup order

Walk the DOM ancestor chain upward; nearest declaration wins; stop when found:

1. External parameters (highest priority)
2. Animation sample overrides (see §10; injected only by hosts that implement an animation clock)
3. Nearest ancestor `<g>` class rules or inline `style`
4. Farther ancestors’ class rules or inline `style`
5. Document-root scope: root-element inline `style`, then `:root` rules
6. Defaults

When `s3dx:loop-*` elements nest, inner iteration variables shadow outer ones.

### 2.4 Type parsing

- Pure numeric string → number (optional sign and scientific notation, e.g. `1e-3`, `-2.5E+1`).
- Space-separated number sequence → vector.
- `true` / `false` → boolean.
- Otherwise → string (including bare `pi`, `90deg`, and similar — these are **not** numeric literals; angle suffixes and numeric constants are in §2.6).
- Type mismatch during expression evaluation (e.g. string used in numeric arithmetic) → evaluation error.

### 2.5 External parameters

- External parameters are a name→value map. Injection form is host-defined (URL query, host API, CLI, etc.); this specification does not bind one.
- Highest priority. On hit, use the external value and do not continue DOM lookup.
- Does not modify the DOM or change computed CSS values; only acts as the highest-priority lookup result during evaluation.
- Missing external parameters fall back to DOM declarations; if the DOM has none either → evaluation error.
- External keys correspond to custom-property names: `D` or `--D` are both accepted (normalize by stripping an optional leading `--` before lookup).
- External values are typed by the same rules as §2.4.
- **Boundary vs parameter UI (clarification)**: **Displaying** `:root` direct literals in a host params chrome does **not** by itself count as supplying external parameters. A key becomes an external override only when the host **explicitly pins** it (user confirms an override, or an API/URL injects it). While unpinned, lookup continues down §2.3 (including animation samples and the DOM).
- **Same property as an animation**: a pinned external wins (animation does not apply to that key for the frame). Host UI **should** indicate “overriding animation” and offer unpinning to restore animation drive; hosts should not silently promote form edits to external overrides with no affordance.

**Whitelist (mandatory)**: Externals may **only** override custom properties declared as **direct literals** under a `<style>` `:root` rule.

- Allowed: `:root { --H: 100; --Label: tank; }`, external may pass `H` / `Label`.
- Not allowed to override:
  - Parameters that appear only in class rules (e.g. `.tanks { --R: 50; }`)
  - `:root` derived declarations containing `var(` or a math-function call (e.g. `--D: calc(var(--H) - 20)`, `--W: min(10, 20)`)
  - Custom properties on root-element or other inline `style` (public tunable parameters belong in `:root`)
- For external keys outside the whitelist: implementations **must not apply** that key and must warn; they must not silently treat it as an arbitrary DOM parameter override.
- Purpose: confine host-tunable entry points to values the document explicitly publishes as direct literals, so external params cannot rewrite internal derived quantities or local parameters and destabilize the model.

### 2.6 Expressions and `calc()`

Layered convention (stay close to CSS; comparison / logic are filled in by this format):

| Layer | Form | Use |
|---|---|---|
| Parameter reference | `var(--name)` | Custom property / loop-injected variable |
| Math functions | `calc(...)` etc. | CSS [Values Level 4](https://www.w3.org/TR/css-values-4/#math) math functions (below) |
| Comparison / logic | This format’s expressions | `=` `<` `>` `<=` `>=` `<>`, plus `and` `or` `not` (for `test` on `s3dx:if` / `s3dx:if-not`, etc.) |

**Math functions** (may stand alone as an attribute value or nest inside another math function; names are ASCII case-insensitive):

| Category | Functions |
|---|---|
| Arithmetic | `calc()` (`+ - * /` and parentheses) |
| Comparison | `min()`, `max()`, `clamp()` |
| Stepped | `round()`, `mod()`, `rem()` |
| Trigonometric | `sin()`, `cos()`, `tan()`, `asin()`, `acos()`, `atan()`, `atan2()` |
| Exponential | `pow()`, `sqrt()`, `hypot()`, `log()`, `exp()` |
| Sign-related | `abs()`, `sign()` |

**Common function semantics** (summary aligned with [CSS Values Level 4](https://www.w3.org/TR/css-values-4/#math); unlisted details follow that spec, except this format’s angle rule below):

| Function | Notes |
|---|---|
| `min` / `max` / `hypot` | At least one argument; variadic. |
| `clamp(MIN, VAL, MAX)` | Equivalent to `max(MIN, min(VAL, MAX))` (CSS argument order). |
| `round([strategy,] value [, step])` | Optional strategy: `nearest` (default; ties toward +∞), `up`, `down`, `to-zero`; step defaults to `1`. Examples: `round(2.5)` → `3`, `round(down, 2.9)` → `2`, `round(nearest, 5, 10)` → `10`. |
| `mod(A, B)` | Remainder has the sign of **B** (CSS `mod`); `B = 0` → evaluation error. |
| `rem(A, B)` | Remainder has the sign of **A** (like JS `%`); `B = 0` → evaluation error. |
| `log(X)` / `log(X, base)` | One argument is the natural logarithm; two arguments use the second as base. `X ≤ 0`, base `≤ 0`, or base `= 1` → evaluation error. |
| `pow(A, B)` / `exp(X)` / `sqrt(X)` | `sqrt` requires `X ≥ 0`; a non-finite result → evaluation error. |
| `abs` / `sign` | `sign` returns `1` / `-1` / `0` for positive / negative / zero. |

**Numeric constants** (aligned with CSS Values Level 4 [`<calc-keyword>`](https://www.w3.org/TR/css-values-4/#calc-keywords); type is number):

| Constant | Meaning |
|---|---|
| `e` | Base of the natural logarithm, approximately `2.7182818284590452354` |
| `pi` | Ratio of a circle’s circumference to its diameter, approximately `3.1415926535897932` |
| `infinity` | Positive infinity |
| `-infinity` | Negative infinity |
| `NaN` | Not-a-Number |

- Constant names are ASCII case-insensitive (`pi` / `Pi`, `e` / `E`, `infinity` / `Infinity`, `NaN` / `nan` are all accepted).
- **Where they appear**: only inside a math expression or a comparison / logic expression (math-function arguments, inside `calc(...)`, or condition `test`, etc.). Examples: `calc(pi * var(--R))`, `calc(2 * pi * var(--R))`, `min(pi, e, 5)`, `test="pi &gt; 3"`.
- A bare constant is **not** a numeric attribute literal: without parentheses the value is parsed per §2.4, so `diameter="pi"` / `angle="pi"` is not a number. Write `diameter="calc(pi)"`, or nest the constant in another math function.

**Trigonometric functions and angles** (this format’s angle type is unitless **degrees**):

| Functions | Arguments | Return |
|---|---|---|
| `sin()` / `cos()` / `tan()` | **degrees** (a unitless number is degrees; a unit suffix is converted to degrees first) | dimensionless number |
| `asin()` / `acos()` / `atan()` / `atan2()` | dimensionless numbers (`atan2(y, x)` argument order matches CSS / JS) | **degrees** |

- Usual forms (degrees): `sin(90)`, `sin(90deg)`, `cos(var(--A))` (where `--A` holds degrees).
- **Radians**: use the numeric-literal suffix `rad` (immediately after the number, no space). The evaluator converts that literal to degrees, then uses it in arithmetic or trig. Examples: `sin(1rad)`, `sin(1.5708rad)`. For `π/2` radians (a right angle) write `sin(calc(pi / 2 * 1rad))` or simply `sin(90)` — **not** `sin(calc(pi / 2))` (unitless `pi/2` is about `1.57` **degrees**).
- If a variable holds a radian measure (unitless), convert to degrees before trig: `sin(calc(var(--thetaRad) * 180 / pi))`, or equivalently `sin(calc(var(--thetaRad) * 1rad))` (`1rad` becomes `180/pi` degrees, then multiplies the radian quantity).
- Inverse trig returns degrees; convert to radians when needed: `calc(asin(0.5) * pi / 180)`.
- Angle unit suffixes (only on a **numeric literal inside an expression**, not after `pi` / `var(...)` / a function call): `deg`, `rad`, `grad`, `turn`. Suffixed literals evaluate to **degrees**.
- **Angles on geometry attributes** (e.g. `angle`, `rotate`): write a unitless degree literal (`angle="90"`). `angle="90deg"` is not a legal numeric literal per §2.4; to use a unit form, wrap an expression such as `angle="calc(90deg)"` or `angle="calc(0.25turn)"`.
- **Difference from CSS**: in CSS Values, a unitless trig argument is **radians**; in this format it is **degrees**. Radians require a `rad` suffix or an explicit conversion as above.

**Where expressions may be written**

| Slot | Allowed forms |
|---|---|
| Numeric attributes | Unitless number literal, `var(--*)`, or a **whole** math function (including unary minus, e.g. `-sin(90)`, `calc(...)`) |
| Point / point-list attributes | Three-number literal, `var(--*)` (vector), or embedded math / `var` |
| Condition `test` | Full comparison / logic expression: either side may be a literal, `var(--*)`, math function, or numeric constant, and may use infix `+ - * /` directly (no need to wrap in `calc`). Examples: `test="var(--R) = 50"`, `test="var(--R) / 2 &lt; 20"`, `test="pi &gt; 3"` |

- Inside `calc()`, only arithmetic (`+ - * /`, parentheses, nested math functions and constants) — no comparisons or `and` / `or` / `not`; leave those for `test` or an outer expression.
- Inside `calc()`, prefer spaces around `+` / `-` as in CSS (e.g. `calc(var(--D) - 10)`); implementations do not require the spaces.

**Comparison and logic** (mainly for `test`)

- Comparison: `=` `<` `>` `<=` `>=` `<>`. `=` means equality; there is no assignment.
- Logic: `and`, `or`, `not` (keywords, ASCII case-insensitive).
- **Precedence** (low → high): `or` → `and` → `not` → comparison → `+` `-` → `*` `/` → unary `+` `-` → primary (literal / `var` / call / parentheses).
- Numeric `=` / `<>` use absolute tolerance **`1e-9`** (`|a − b| < 1e-9` counts as equal); `<` `>` `<=` `>=` use ordinary floating-point order.
- Any comparison involving `NaN` is false (including `NaN = NaN`); `infinity` participates as floating-point infinity.
- Comparison operands must be usable as numbers (booleans coerce as `true → 1`, `false → 0` in comparisons); `and` / `or` / `not` operands must be usable as booleans (a number is true when non-zero). Using a vector or string in comparison / logic → evaluation error.
- In XML attributes, `<` and `&` must be escaped as `&lt;` and `&amp;`.

**Domain errors and non-finite results**

- The following are evaluation errors (skip the failing element’s subtree + warning): syntax error, undefined parameter, type mismatch, division by zero, `mod`/`rem` with zero divisor, domain violations such as `sqrt`/`log`/`asin`/`acos`, and a math function that yields a non-finite result (e.g. `tan(90)`, `pow`/`exp` overflow).
- Authors may write the `infinity` / `-infinity` / `NaN` constants; if a math function **computes** a non-finite result, treat it as an error per the previous bullet — do not silently accept overflow as a successful geometry value.

### 2.7 Alignment with CSS / SVG

- **`var()` and CSS Values math functions themselves are CSS standards**. In SVG user agents that support CSS, when used on **CSS properties** (`<style>`, element `style="..."`) they follow CSS cascade and computation.
- This format additionally specifies that in **svg3dx-evaluated attribute values** (e.g. numeric attributes, point attributes, `test`, `s3dx:transform`) authors may also write `var(--*)` / math functions, parsed by the **svg3dx evaluator**. This does **not** require browsers to substitute variables on **non-CSS XML attributes**.
- Therefore: 2D styling goes through CSS; 3D parameters / expressions go through the svg3dx evaluator — function set aligned with CSS Values Level 4, different host responsibilities; unitless angles as degrees are in §2.6.
- Custom property names must be legal CSS `<dashed-ident>` (e.g. `--D`, `--loop-value`); names containing `.` such as `--loop.value` are **not** allowed.
- A `var(--*)` value may be multiple space-separated tokens (CSS allows multi-token substitution); this format uses that for vector embedding (see §2.8).

### 2.8 Expanding vectors in attribute values

- When a vector-typed variable (e.g. `var(--loop-value)` as a 3D point inside `loop-points`) is embedded in an attribute value, expand it as three space-separated numbers (aligned with CSS `var()` multi-token substitution).
- Example: `s3dx:transform="matrix(1 0 0 0 1 0 0 0 1 var(--loop-value))"` with `--loop-value: 100 200 300` is equivalent to `matrix(1 0 0 0 1 0 0 0 1 100 200 300)`.
- The normative 3D matrix form uses **space separation** (see §3.4) so vectors embed directly.
- To access components individually, use separate custom properties: `var(--loop-value-x)`, `var(--loop-value-y)`, `var(--loop-value-z)` (injected when a loop expands; see §6).
- Operate on components with math functions, e.g. `calc(var(--loop-value-x) * 50)`, `calc(sin(var(--A)) * var(--R))`.
- Vector sequences in the `points` attribute expand by the same rules.

## 3. 3D primitives

### 3.1 Common rules

- 3D primitives are elements in the `s3dx:` namespace. Primitives generally do not nest inside each other (group with `<g>`); allowed children are limited to:
  - `<s3dx:section>` (profile for extrude / revolve / loft / sweep; see §3.2.4)
  - `<s3dx:path>` (trajectory container for sweep / pipe; may also be a standalone composite curve; see §3.2.3)
  - **Exception**: `<s3dx:path>` may directly contain `<s3dx:line>` / `<s3dx:arc>` as curve segments (aligned with STEP `composite_curve` / OCC `Wire`)
  - `<s3dx:animateTransform>` (transform animation; not part of the geometry operation graph; see §10)
- Primitive attribute tables are maintained in this section and the appendix; adding rows does not change document syntax. Attributes not listed must be ignored with a warning.
- Local → parent → world accumulation: local geometry defined by primitive attributes first applies the element’s own `s3dx:transform`, then accumulates `s3dx:transform` along ancestor **3D assembly containers** (`<g>`, `<s3dx:use>`, `<s3dx:svg3dx>`, `<s3dx:if>` / `<s3dx:if-not>`, `<s3dx:loop-*>`, `<s3dx:bool-*>`, etc.). 2D profile children inside `<s3dx:section>` belong to section composition and do not enter that 3D transform chain.
- **Layering principle**: the core layer only accepts generic solids, curves, triangle assets referenced via `gltf`, and nested recipes referenced via `svg3dx`; industry-specific shapes (duct fittings, heads, etc.) stay out of the core — see Appendix §13.3 (expressible via `loft` / `revolve` / boolean combinations).

### 3.2 Primitive attribute tables (draft 0.2)

Attribute names align with [`samples/draft-0.2/draft-0.2-example.svg3dx`](../samples/draft-0.2/draft-0.2-example.svg3dx); geometry semantics align with AutoCAD solid primitives, Open CASCADE constructors (`MakePrism` / `MakeRevol` / `ThruSections`), and glTF 2.0 assets referenced by `s3dx:gltf`.

**Attribute naming**: Primitive attribute names use SVG-common **lowerCamelCase** (leading lowercase, e.g. `length`, `diameter`, `height`). Element names stay lowercase; multi-word names use hyphens (`sector-cylinder`, `if-not`, `loop-points`, `bool-union`). XML attribute names are case-sensitive; implementations must not treat `Length` as an alias of `length`.

**Official display names**: The “Attribute” column stores English identifiers; official localized nouns (e.g. `length` → Chinese **长度**, English display **length**) are defined in the [official vocabulary](./svg3dx-vocab-draft-0.2.md). Titles in parentheses after a primitive (e.g. `s3dx:box` (Box)) are that type’s official English display name.

#### 3.2.1 Types and shared conventions

| Type token | Meaning | Attribute value form |
|---|---|---|
| number | Scalar length / size | `100`, `var(--D)`, `calc(var(--D) - 10)` |
| boolean | True / false | `true` / `false` |
| point | 3D point | `x y z` (three-number literal) or `var(--*)` (vector) |
| vector | 3D direction or displacement | `x y z`; implementations should normalize direction vectors (zero vector is an error) |
| angle | Degrees (°), counterclockwise positive | `90`, `var(--A)`, `calc(var(--A) * 2)` |
| point list | Sequence of points | `x1 y1 z1 x2 y2 z2 …` (length must be a multiple of 3) |
| vector list | Sequence of vectors | Same as point list (3 numbers per vector) |
| number list | Sequence of scalars | `u0 v0 u1 v1 …` |
| IRI | Resource reference | Same resolution rules as SVG external resources (relative to the document base URL) |

**Common optional attribute** (applies to all 3D primitives; not repeated row-by-row below):

| Attribute | Type | Default | Notes |
|---|---|---|---|
| `s3dx:transform` | 12-number matrix | identity | See §3.4; applied before parent transforms; **not** SVG `transform` |

**Size scale and recommended defaults**:

- Primary dimensions (edge length, diameter, height, path span, etc.) should be on the order of **`100`** (in document user units), for sample alignment and interoperability.
- In the tables below, the “Default” column: for **optional** attributes it is the evaluation default when omitted; for **required** attributes the number is a **recommended default** — documents should still write the attribute. For spheres sized around diameter `100`, the recommended radius is `50`.

**Local-frame conventions (frame-first)**:

- Primitive attributes define geometry in local coordinates; attitude comes from the element’s own `s3dx:transform` and ancestor assembly-container transforms (see §3.1).
- **Right-handed frame**: `length` along **+X**, `width` along **+Y**, height / axis along **+Z** (§1.4).
- Box / wedge: bottom on local **XY**; local origin at one bottom corner; `length`, `width`, `height` along +X, +Y, +Z respectively.
- Pyramid / frustum: base on **XY**; local origin at base center; height along **+Z**.
- Cylinder / cone / sector-cylinder: bottom-face center at the origin; axis along **+Z**; `height` is the extent along +Z.
- Sphere: center at the origin.
- Torus: ring plane is local **XY**; torus center at the origin.
- Prism: regular \(n\)-gonal prism; base center at the origin, base in local **XY**, extrude `height` along **+Z**; base vertices evenly spaced about **+Z**, starting from **+X**.
- Sector-cylinder: **0°** along local **+X**; sweep about **+Z** right-handed from 0° to `angle`.
- When angle is omitted, closed solids of revolution use a full turn `360`.
- Length-class attributes must be positive; diameter/radius must be positive. Cone with `topDiameter="0"` degenerates to a pointed tip and is allowed.

#### 3.2.3 Basic solids

##### `s3dx:box` (Box)

Aligned with AutoCAD `BOX` length/width/height; axes are fixed to local +X / +Y / +Z.

| Attribute | Required | Type | Default | Notes |
|---|---|---|---|---|
| `length` | yes | number | `100` | Edge length along **+X** |
| `width` | yes | number | `100` | Edge length along **+Y** |
| `height` | yes | number | `100` | Edge length along **+Z** |

Local origin: one corner of the bottom face; bottom on **XY**, extruded along **+Z**.

##### `s3dx:cylinder` (Cylinder)

Aligned with OCC `MakeCylinder` (axis **+Z**, bottom at origin).

| Attribute | Required | Type | Default | Notes |
|---|---|---|---|---|
| `diameter` | yes | number | `100` | Cylinder diameter |
| `height` | yes | number | `100` | Axial height along **+Z** |

End faces are perpendicular to **+Z**. For a sector cylinder see `sector-cylinder`.

##### `s3dx:sphere` (Sphere)

| Attribute | Required | Type | Default | Notes |
|---|---|---|---|---|
| `radius` | yes | number | `50` | Radius (diameter on the order of `100`); center at origin |

##### `s3dx:cone` (Cone / frustum)

Aligned with OCC `MakeCone(r1,r2,h)`: end diameters may differ; `topDiameter=0` is a pointed cone. Eccentric ends use `loft`.

| Attribute | Required | Type | Default | Notes |
|---|---|---|---|---|
| `bottomDiameter` | yes | number | `100` | Bottom diameter |
| `topDiameter` | yes | number | `40` | Top diameter; `0` means pointed tip |
| `height` | yes | number | `100` | Axial height along **+Z** |

Bottom-face center at origin; axis along **+Z**.

##### `s3dx:torus` (Torus)

Aligned with AutoCAD `TORUS` / OCC `MakeTorus`; ring plane is local **XY**.

| Attribute | Required | Type | Default | Notes |
|---|---|---|---|---|
| `diameter1` | yes | number | `100` | Major diameter = 2 × (torus center to tube center) |
| `diameter2` | yes | number | `25` | Tube cross-section diameter |
| `angle` | no | angle | `360` | Sweep angle around the ring; `<360` is a sector torus |

Torus center at origin. Sweep start orientation: implementations may use a fixed heuristic; a formal release may add `refDir` [TBD].

##### `s3dx:wedge` (Wedge)

Aligned with AutoCAD `WEDGE`; truncated wedge follows OCC `ltx`.

| Attribute | Required | Type | Default | Notes |
|---|---|---|---|---|
| `length` | yes | number | `100` | Bottom length (taper along **+X**) |
| `width` | yes | number | `100` | Bottom width (along **+Y**) |
| `height` | yes | number | `100` | Height at the thick end (along **+Z**) |
| `topLength` | no | number | `0` | Top-edge length at the thin end; `0` is a pointed wedge |

##### `s3dx:prism` (Prism)

Regular \(n\)-gonal prism: regular polygonal base extruded straight along **+Z**. Use `extrude` for an arbitrary polygonal base.

| Attribute | Required | Type | Default | Notes |
|---|---|---|---|---|
| `sides` | yes | integer | `6` | Number of base sides; must be `≥ 3` |
| `radius` | yes | number | `50` | Circumradius of the base (must be positive) |
| `height` | yes | number | `100` | Extrusion height along **+Z** |

Local origin: base center. Base vertices lie in local **XY**: vertex \(i\) (\(i = 0 \ldots n-1\)) is \((\mathrm{radius}\cos\theta_i,\ \mathrm{radius}\sin\theta_i,\ 0)\) with \(\theta_i = 2\pi i / n\) (\(i=0\) on **+X**; evenly spaced right-handed about **+Z**).

##### `s3dx:sector-cylinder` (Sector Cylinder)

Aligned with OCC `MakeCylinder(r, h, angle)`; axis **+Z**, bottom at origin.

| Attribute | Required | Type | Default | Notes |
|---|---|---|---|---|
| `diameter` | yes | number | `100` | Diameter |
| `height` | yes | number | `100` | Axial height along **+Z** |
| `angle` | no | angle | `360` | Sweep about **+Z** (degrees); `360` is equivalent to `cylinder` |

**0°** along local **+X**; sweep about **+Z** right-handed from 0° to `angle`.

##### `s3dx:pyramid` (Pyramid / frustum)

Aligned with IFC `IfcRectangularPyramid`, PDMS `PYRA`.

| Attribute | Required | Type | Default | Notes |
|---|---|---|---|---|
| `length` | yes | number | `100` | Base edge length along **+X** |
| `width` | yes | number | `100` | Base edge width along **+Y** |
| `height` | yes | number | `100` | Height along **+Z** |
| `topLength` | no | number | `0` | Top edge along **+X**; `0` is a pointed pyramid |
| `topWidth` | no | number | `topLength` | Top edge along **+Y** |

Local origin: base center.

#### 3.2.4 Curve primitives (line / arc / composite path)

Aligned with STEP / IFC `polyline` / `trimmed_curve(circle)` / `composite_curve`, and OCC `Edge` / `Wire`: 3D lines and arcs are first-class primitives — displayable alone, or used as **trajectory segments** of `<s3dx:path>` (what the centerline itself looks like).

Note: how faces meet at corners of a sweep / pipe (`round` / `bevel` / `miter`; outer and inner may differ) is controlled by the parent body’s outer / inner corner attributes and generated automatically at evaluation. `line`/`arc` inside `path` only express trajectory geometry.

Correspondence (non-normative):

| svg3dx | STEP | IFC | OCC |
|---|---|---|---|
| `line` | `polyline` (two points) / `line`+trim | `IfcPolyline` (two points) | `Geom_Line` → `Edge` |
| `arc` | `trimmed_curve` + `circle` | `IfcTrimmedCurve` + `IfcCircle`; or `IfcArcIndex` | `Geom_Circle` → `Edge` |
| `path` | `composite_curve` | `IfcCompositeCurve` / `IfcIndexedPolyCurve` | `TopoDS_Wire` |

##### `s3dx:line` (3D line segment)

Like solids, evaluation normalizes to “local size + pose”: the local segment runs from the origin along **+X**. Prefer the length form for hand authoring / parameters; prefer the endpoints form for interchange and `path` joining.

| Attribute | Required | Type | Default | Notes |
|---|---|---|---|---|
| `form` | no | enum | see inference | `length` or `ends` |
| `length` | conditional | number | `100` | **`length` form only**: extent along local **+X**; must be `> 0`; recommended default `100`. **Not used under `ends`** |
| `from` | conditional | point | `0 0 0` | **`ends` only**: start; recommended default `0 0 0`. As a `path` segment immediately after a previous segment, may be omitted (defaults to previous end) |
| `to` | conditional | point | `100 0 0` | **`ends` only**: end; recommended default `100 0 0`; must not coincide with start |

**`form`**: the two forms are mutually exclusive. Inference when omitted: a non-empty `to` is present (or both `from` and `to`) → `ends`; otherwise → `length`.

1. **`form="length"`**: local `0 0 0` → `length 0 0`; **`length` is required** (recommended default `100`); omit → no draw; overall attitude only via `s3dx:transform`. Recommended for standalone primitives.
2. **`form="ends"`**: segment given by `from` / `to` (parent-local); **`to` is required**, and standalone primitives also require `from` (recommended defaults above); **do not write `length`** (length = \|to−from\|). On read, equivalent to the length form (pose aligns +X to that direction). Usual for converters and `path` children.

```xml
<s3dx:line form="length" length="100"/>

<s3dx:line form="ends" from="0 0 0" to="100 0 0"/>
```

Constraints: under `length`, extent must be `> 0`; under `ends`, coincident endpoints are degenerate (skip + warn), and a stray `length` should be ignored or stripped. As a `path` child, authors usually write `ends`; a `length` child still means origin→+X in path-local space (offset / turn via that segment’s own `s3dx:transform` if needed).

##### `s3dx:arc` (3D arc segment)

The angles form corresponds to `line`’s length form (canonical local arc + `s3dx:transform`). The endpoints form is for interchange / `path` joining (center may be omitted → origin). The three-point form aligns with IFC `IfcArcIndex`-style start / on-arc / end exchange: the circumcenter is derived, and the sweep through `mid` selects minor, major, or semicircle.

| Attribute | Required | Type | Default | Notes |
|---|---|---|---|---|
| `form` | no | enum | see inference | `angles` \| `ends` \| `three` |
| `radius` | conditional | number | `100` | **`angles` only**. **Not used under `ends` / `three`** |
| `startAngle` | conditional | angle | `0` | **`angles` only**: start angle; **0° = +X**; recommended default `0` |
| `angle` | conditional | angle | `90` | **`angles` only**: sweep angle (may be negative); recommended default `90` |
| `center` | no | point | `0 0 0` | **`ends` only**: center (parent-local; path-local when a `path` child); omit → `0 0 0` |
| `from` | conditional | point | `100 0 0` | **`ends` / `three`**: start; recommended default `100 0 0` (matches `angles` `radius=100`, `startAngle=0`). Under **`ends`**, as a `path` segment immediately after a previous segment, may be omitted (defaults to previous end) |
| `mid` | conditional | point | `70.710678 70.710678 0` | **`three` only**: a point on the arc (≠ endpoints; non-collinear); recommended default = midpoint of the 90° minor arc from `from` to `to` |
| `to` | conditional | point | `0 100 0` | **`ends` / `three`**: end; recommended default `0 100 0` (matches `angles` sweep `90°`) |
| `major` | no | boolean | `false` | **`ends` only**: `true` → major arc; omit / `false` → minor. Not for semicircle / full circle |

**`form`**: the three forms are mutually exclusive. Inference: non-empty `from`, `mid`, and `to` → `three`; else non-empty `to` and (non-empty `from` or non-empty `center`) without `mid` → `ends`; otherwise → `angles`.

1. **`form="angles"`**: center at the local origin; plane **XY**; **rotation axis = local `+Z`**; `startAngle` / `angle` measured from **+X** about `+Z` by the right-hand rule (positive `angle` = counterclockwise). **`radius`, `startAngle`, and `angle` are required** (recommended defaults `100` / `0` / `90`); omit any → no draw. Recommended for standalone primitives and **full circles** (`angle="360"`); attitude via `s3dx:transform`. **No separate `s3dx:circle`**.
2. **`form="ends"`**: parent-local `center` / `from` / `to`; **`to` is required**; `center` may be omitted (defaults to `0 0 0`); standalone primitives also require `from` (recommended default `100 0 0`); as a `path` child, `from` may be omitted to join the previous end; **do not write `radius`**. Rotation axis:

   \[
   \hat{n} = \mathrm{normalize}\bigl((P_{\mathrm{from}} - C) \times (P_{\mathrm{to}} - C)\bigr)
   \]

   (center→start) × (center→end), right-hand; collinear or zero → invalid. Default minor arc; `major="true"` selects major. **Exact semicircle / full circle** cannot use this form → use `angles` or `three` (semicircle) / `angles` (full circle).
3. **`form="three"`**: parent-local `from` / `mid` / `to`; **all three required** (recommended defaults `100 0 0` / `70.710678 70.710678 0` / `0 100 0`, aligned with `angles` `radius=100`, `0°→90°` and the `ends` endpoint defaults); omit any → no draw. The circumcircle yields center and radius; the sweep runs from `from` through `mid` to `to` (minor / major / semicircle). Rotation axis = plane normal, oriented so the right-hand sweep passes through `mid`. Collinear or coincident points → invalid. Aligns with IFC `IfcArcIndex`; **full circles still use `angles`**.

```xml
<s3dx:arc form="angles" radius="100" startAngle="0" angle="90"/>
<s3dx:arc form="angles" radius="100" startAngle="0" angle="360"/>

<!-- center omitted → origin -->
<s3dx:arc form="ends" from="100 0 0" to="0 100 0"/>
<s3dx:arc form="ends" major="true" from="100 0 0" to="0 100 0"/>

<!-- Recommended defaults: same 90° minor arc about the origin as angles / ends above -->
<s3dx:arc form="three" from="100 0 0" mid="70.710678 70.710678 0" to="0 100 0"/>
<!-- Semicircle (mid off the diameter) -->
<s3dx:arc form="three" from="100 0 0" mid="0 100 0" to="-100 0 0"/>
```

Constraints: under `angles`, radius must be `> 0`; `|angle| = 0` is degenerate (skip + warn). Under `ends`, \|from−center\| and \|to−center\| must match (suggested tolerance ≤ 1e-6 × characteristic size, or warn and use the mean); stray `radius` / `mid` should be ignored or stripped. Under `three`, `from`/`mid`/`to` are all required, pairwise distinct, and non-collinear; \|from−C\|, \|to−C\|, and \|mid−C\| must agree within tolerance.

##### `s3dx:path` (composite 3D curve / trajectory)

Aligned with `composite_curve` / `Wire`: ordered curve segments joined end-to-end. May be:

- A **standalone primitive** (centerline, annotation guide, pipe-route preview, etc.)
- A **trajectory child** of `sweep` / `pipe`

| Attribute | Required | Type | Default | Notes |
|---|---|---|---|---|
| `form` | no | enum | see inference | Parameter form: `polyline` (point list) or `segments` (curve-segment children) |
| `points` | conditional | point list | `0 0 0  100 0 0  100 0 100` | **`polyline`**: polyline shorthand (≥2 points); equivalent to end-to-end `line` segments |

Children (**`form="segments"`**): `<s3dx:line>` / `<s3dx:arc>` in document order (spline / helix [TBD]).

**`form`**: mutually exclusive with `points` vs children. Inference when omitted: `line`/`arc` children present → `segments`; else `points` present → `polyline`. If both appear, prefer children and warn; optimize should remove the side that does not match `form`.

Segment continuity: each segment’s start must equal the previous end (suggested implementation tolerance ≤ 1e-6 × characteristic size, or warn and force join).

```xml
<!-- Trajectory itself includes an arc segment (curve-path geometry) -->
<s3dx:path form="segments">
  <s3dx:line form="ends" from="0 0 0" to="100 0 0"/>
  <s3dx:arc form="ends" center="100 0 50"
            from="100 0 0" to="150 0 50"/>
  <s3dx:line form="ends" from="150 0 50" to="150 0 100"/>
</s3dx:path>

<!-- Polyline trajectory; for sweep/pipe, face joining at corners is filled by outer/inner corner -->
<s3dx:path form="polyline" points="0 0 0  100 0 0  100 0 100"/>
```

`sweep` takes its trajectory as a child `<s3dx:path>`. `pipe` selects the trajectory with `form`: `form="child"` uses a child `<s3dx:path>`; `form="inline"` uses the parent attribute `path="x1 y1 z1 …"` (mutually exclusive).

#### 3.2.5 Constructed solids (extrude / revolve / loft / sweep)

Correspond to the common swept-family constructors across STEP / IFC / SolidWorks / PDMS; prefer composing these for industry specials rather than defining dedicated primitives.

Correspondence (non-normative; see Appendix §13.4):

| svg3dx | STEP (ISO 10303-42) | IFC | SolidWorks | PDMS/E3D | Blender / 3ds Max |
|---|---|---|---|---|---|
| `extrude` | `extruded_area_solid` | `IfcExtrudedAreaSolid` | Extrude | EXTR (linear) | Extrude / Extrude modifier |
| `revolve` | `revolved_area_solid` | `IfcRevolvedAreaSolid` | Revolve | REVO | Spin / Lathe |
| `loft` | (section skinning, often mapped to B-Rep) | `IfcSectionedSolid*` approx. | Loft | multi-section compose | Loft / curve loft |
| `sweep` | `surface_curve_swept_area_solid` | `IfcFixedReferenceSweptAreaSolid` etc. | Sweep | EXTR along path | Curve Bevel / Sweep modifier |
| `pipe` | `swept_disk_solid` | `IfcSweptDiskSolid` | Sweep (circular profile) | CYLI segments / elbow CTOR | Bevel Depth tube |

**Role split**:

| Role | Element | Content |
|---|---|---|
| Pose | `s3dx:transform` on the construct parent and each `<s3dx:section>` | Where the section sits |
| 2D profile | 2D shapes inside `<s3dx:section>` (may be multiple) | Section-local **XY** 2D |
| 3D trajectory | `<s3dx:path>` (`points` or `line`/`arc` segments) | Centerline **path geometry** (segments that compose the trajectory itself) |
| Sweep corner | Outer / inner corner on `sweep` / `pipe` (`outerCorner` / `innerCorner` and their radii) | How **outer and inner** faces join at trajectory corners; generated from those attributes at evaluation |

Section-local **XY** → parent-local (`extrude` / `loft` / `sweep` / `revolve`):

- 2D profile coordinates \((u, v)\) map to \(P_{\mathrm{sec}} = (u, v, 0)\).
- Parent-local point: \(P = T_{\mathrm{section}} \cdot P_{\mathrm{sec}}\), where \(T_{\mathrm{section}}\) is the section’s `s3dx:transform` (identity when omitted), composed with the construct parent and ancestors per §3.1.
- For `revolve`, when the section has no `s3dx:transform`, inject the default orientation matrix (see `s3dx:revolve`) mapping XY → body-local XOZ.

`revolve` constraint: after transform, the section plane must be **parallel to the revolve body’s +Z**; otherwise the section is **invalid**. With only identity transform, default XY is perpendicular to body Z → invalid.

##### `<s3dx:section>` (Section / planar face)

One contour model, two uses:

1. **Construct child**: hang profiles under `extrude` / `revolve` / `loft` / `sweep` (`loft`: several); the parent holds the profile via section rather than listing 2D children directly.
2. **Standalone drawable**: may also appear under an assembly container (e.g. `<g>` / `#assembly`). **Closed** contours become a **zero-thickness planar face** (outer + holes triangulated); **open** curves become stroke wires (same class as `s3dx:line` / `s3dx:path`). `fill` / `material` / `opacity`: face color when closed; the same paint colors open wires. Pose still uses this element’s `s3dx:transform`.

| Attribute | Required | Type | Default | Notes |
|---|---|---|---|---|
| `s3dx:transform` | no | 12-number matrix | identity | Section pose: 2D profile in local **XY**, then this transform into parent local space (construct parent or assembly ancestors) |

Allowed children in draft 0.2 (at least one; **2D shapes only** — bool / conditional / loop not supported yet):

| Child | Notes |
|---|---|
| `<path d="…">` | SVG path; must support `M`/`L`/`H`/`V`/`Z` (and relative forms); `C`/`S`/`Q`/`T`/`A` are recommended (flattened). Multiple **closed** subpaths in one `d` plus SVG **`fill-rule`** (`nonzero` \| `evenodd`, default `nonzero`) form **one holed profile** (outer + holes); **open** subpaths do not contribute faces / solid sides and stroke as ordinary wires (standalone section and construct children alike) |
| `<circle cx cy r>` | Closed circle → profile / planar face |
| `<ellipse cx cy rx ry>` | Closed ellipse → profile / planar face |
| `<polygon points="x1 y1 …">` | Closed polyline → profile / planar face |
| `<polyline points="…">` | Polyline; **open** → wire, **coincident ends** → profile / planar face |
| `<rect x y width height>` | Axis-aligned rectangle → profile / planar face |

With multiple **sibling** 2D shapes: each **closed** shape is an independent profile island (for `revolve`, all are revolved together); each **open** shape strokes on its own. Do not union / boolean them; evaluate each in document order. Multiple closed subpaths **inside one `path`** form a holed profile per the table above — **not** separate islands.

**Profile side shading (`extrude` / `revolve` / `loft`)**: vertex normals along the extruded / revolved / lofted side follow path-segment type — smooth within one curve run (`circle` / `ellipse`, consecutive `A` arcs, and consecutive `C`/`S` or `Q`/`T`); hard at joins between a curve run and a line edge, and at corners between distinct line edges. Caps (when present) meet the side with a hard rim. This constrains shading continuity only; it does not change profile geometry.

Trajectory uses `<s3dx:path>` (see §3.2.3): polyline `points` or `line`/`arc` segments. Face joining at `sweep` / `pipe` corners is separate — see outer / inner corner.

##### `s3dx:extrude` (Extrude)

Aligned with STEP `extruded_area_solid` / IFC `IfcExtrudedAreaSolid` / OCC `MakePrism` / AutoCAD `EXTRUDE`. The parent carries section pose and extrusion extent; the profile must be a child `<s3dx:section>`.

| Attribute | Required | Type | Default | Notes |
|---|---|---|---|---|
| `length` | yes | number | `100` | Extrusion length |
| `dir` | no | vector | `0 0 1` | Extrusion direction (may be oblique); default **+Z** |

Children: exactly one `<s3dx:section>` (closed profile → solid).

```xml
<s3dx:extrude length="100">
  <s3dx:section>
    <path d="M 0 0 L 100 0 L 100 100 L 0 100 Z"/>
  </s3dx:section>
</s3dx:extrude>
```

##### `s3dx:revolve` (Revolve)

Aligned with STEP `revolved_area_solid` / OCC `MakeRevol` / AutoCAD `REVOLVE` / Blender Spin.

- **Axis**: revolve-body local **+Z** through the body origin; body pose only via parent `s3dx:transform` (and the host transform chain).
- **Section**: profile in section-local **XY**; pose via the section’s `s3dx:transform`; evaluate in body-local space, then spin about body +Z.
- **Validity**: after transform, the section plane must be **parallel to body +Z**; otherwise invalid. An identity transform leaves the default XY section **perpendicular** to body Z → invalid.
- **Default orientation** (no pose attrs and no `s3dx:transform`): inject  
  `s3dx:transform="matrix(1 0 0 0 0 1 0 -1 0 0 0 0)"`  
  i.e. section-local \((u,v,0) \mapsto (u,0,v)\) (body-local XOZ; \(u\)=radial, \(v\)=axial). For offsets, keep that 3×3 and change only the translation.
- **Sense**: positive `angle` is **counterclockwise** about +Z (right-hand rule).

Profile complexity lives inside the `section`.

| Attribute | Required | Type | Default | Notes |
|---|---|---|---|---|
| `angle` | no | angle | `360` | Revolution angle (positive = CCW) |
| `solid` | no | boolean | `true` | Whether to attempt a solid. When the angle is less than 360°, **closed path** (`d` includes `Z`) and **closed circle** (`<circle>`) get triangulated end-face caps; other 2D shapes or open profiles do not get caps even if `solid="true"`, only the revolved side |

Children: exactly one `<s3dx:section>` (generatrix profile; may contain multiple 2D shapes, each revolved). A full turn is already closed by the side surface, so no caps are needed.

```xml
<!-- Default orientation: XY→XOZ; spin CCW about body +Z. Offset via translation only -->
<s3dx:revolve solid="true" angle="270">
  <s3dx:section s3dx:transform="matrix(1 0 0 0 0 1 0 -1 0 0 0 0)">
    <path d="M 40 0 L 100 0 L 100 100 L 40 60 Z"/>
  </s3dx:section>
</s3dx:revolve>
```

##### `s3dx:loft` (Loft)

Aligned with OCC `ThruSections` / SolidWorks Loft / blended surfaces: skin several posed sections; an optional centerline path may constrain how **section origins** travel between adjacent sections (guide / centerline loft). Each pose hangs on its own `<s3dx:section>`.

Loft does **not** need a sweep-style “corner type”: geometry is determined by section poses, an optional centerline path, and the **blend / approach law** between sections. Section orientation is **always** taken from each section’s `s3dx:transform` and does not follow the path tangent.

| Attribute | Required | Type | Default | Notes |
|---|---|---|---|---|
| `solid` | no | boolean | `true` | Whether to close as a solid |
| `blend` | no | enum | `linear` | **Approach law** for shape transition between sections (below); does **not** change side vertex normals |

Children: at least two `<s3dx:section>` elements (document order = section sequence), plus an **optional** trajectory child `<s3dx:path>` (same forms as `sweep` / `pipe`).

**Centerline (optional `<s3dx:path>`)**

- **No path**: between adjacent sections, the center advances **linearly** and uniformly in \(t \in [0,1]\) (section-frame origins; implementations may use profile centroids, which agree when the profile is symmetric about the origin).
- **With path**: the path only defines how section **origins** move from \(O_i\) to \(O_{i+1}\); one path is shared by all sections. For each adjacent pair: project \(O_i, O_{i+1}\) onto the path by arc length to parameters \(u_i &lt; u_{i+1}\) (otherwise fall back to a straight segment and warn); sample \(Q(t)\) on that subspan, then snap endpoints:

\[
C(t)=Q(t)+(1-t)(O_i-Q(0))+t(O_{i+1}-Q(1))
\]

When the path diverges clearly from the origins, still evaluate as above and warn.

**Approach law `blend` (profile-shape transition)**

Between adjacent sections, the center advances per the rules above in \(t \in [0,1]\); profile-shape interpolation weight is \(s = f(t)\) with \(f(0)=0\), \(f(1)=1\). `blend` changes **only** how the side surface bends / *when* the profile morphs — **not** the center travel law (line or path), and **not** vertex normals or hard / soft shading:

| Value | \(f(t)\) | Shape |
|---|---|---|
| `linear` | \(t\) | Shape changes at constant rate |
| `sine` | \(1 - \cos(\pi t / 2)\) | Stays like the start longer, then accelerates to the end |
| `cosine` | \(\tfrac12 - \tfrac12\cos(\pi t)\) | Slow at ends, fast in the middle |
| `tan` | \(\tan(\pi t / 4)\) | Slower early, faster late |
| `cotan` | \(1 - \tan(\pi (1-t) / 4)\) | Faster early, slower late (mirror of `tan`) |

Constraints and implementation:

- Draft 0.2 **must** support all five above; unknown values fall back to `linear` + warning.
- With multiple sections, the approach law applies **between each adjacent pair**.
- Side-normal joining follows `<s3dx:section>` “Profile side shading” above: smooth across circles / ellipses and consecutive arcs; hard at arc↔line joins. The `blend` value does not affect that rule.
- Varying cross-section along a bent centerline uses `loft` + path; a single section along a path uses `sweep`.

```xml
<s3dx:loft solid="true" blend="linear">
  <s3dx:section>
    <path d="M -50 -50 L 50 -50 L 50 50 L -50 50 Z"/>
  </s3dx:section>
  <s3dx:section s3dx:transform="translate(0 0 100)">
    <circle cx="0" cy="0" r="40"/>
  </s3dx:section>
</s3dx:loft>

<!-- Centerline guide: path moves origins only; orientation stays from section poses -->
<s3dx:loft solid="true" blend="linear">
  <s3dx:section>
    <circle cx="0" cy="0" r="40"/>
  </s3dx:section>
  <s3dx:section s3dx:transform="translate(100 0 80)">
    <circle cx="0" cy="0" r="20"/>
  </s3dx:section>
  <s3dx:path form="polyline" points="0 0 0  100 0 0  100 0 80"/>
</s3dx:loft>
```

##### `s3dx:sweep` (Sweep)

Aligned with STEP `surface_curve_swept_area_solid`, IFC `IfcFixedReferenceSweptAreaSolid`, SolidWorks Sweep, 3ds Max Sweep, OCC `MakePipeShell`: one section moved along a path to form a solid. The path defines the section **origin** trajectory; the section stays perpendicular to the path tangent.

| Attribute | Required | Type | Default | Notes |
|---|---|---|---|---|
| `refDir` | no | vector | — | Optional. When set, IFC FixedReference: at each station project `refDir` onto the tangent normal plane as section-local **+X** to suppress banking; when nearly parallel to the tangent, fall back to previous-frame parallel transport and warn. Prefer a direction with a sufficient angle to the tangent |
| `solid` | no | boolean | `true` | Whether a closed section produces a solid |
| `outerCorner` | no | enum | `round` | **Outer corner** (convex side of the bend); see below |
| `innerCorner` | no | enum | `round` | **Inner corner** (concave side of the bend); see below |
| `outerCornerRadius` | conditional | number | `50` | Fillet radius when the outer type is `round`; when omitted, implementations may pick a length-based default and warn |
| `innerCornerRadius` | conditional | number | `50` | Fillet radius when the inner type is `round`; omit → same default policy |
| `miterLimit` | no | number | `4` | Miter limit (below); must be `≥ 1`; applies when either side is `miter` |

Children: exactly one `<s3dx:section>`, plus a **required** trajectory child `<s3dx:path>`. The 2D profile is interpreted in each path frame’s local \((u,v)\).

**Roles (Follow Path)**

- **Section**: real profile + `s3dx:transform` (omit = identity; do **not** rewrite the document). At the start, the section plane must be **perpendicular** to the path start tangent (section normal ∥ start tangent) so the first station matches the posed section.
- **Path**: trajectory of the section **origin**; the profile stays normal to the tangent at each station.

**Section vs path angle**

Let \(n\) be the section-plane normal (`s3dx:transform` local +Z) and \(t\) the path start tangent (both in sweep-local space). Let \(\alpha = |n \cdot t|\):

| Condition | Behavior |
|---|---|
| \(\alpha < 10^{-3}\) (coplanar: tangent lies in the section plane) | **Do not** build the sweep mesh; warn |
| \(10^{-3} \le \alpha < \cos(30°)\) (clearly not perpendicular) | May still build, but **must** warn |
| \(\alpha \ge \cos(30°)\) | Build normally |

**Section attitude (when building is allowed)**

1. **Initial**: project section-local **+X** onto the start-tangent normal plane as profile **+u**; if nearly parallel to the tangent, use section **+Y**. Profile **+v** = tangent × +u (right-handed). Do not replace section axes with an unrelated world-axis heuristic.
2. **No `refDir` (default)**: **parallel transport** along the path. At polyline kinks, rotate about \(t_{\mathrm{in}} \times t_{\mathrm{out}}\); skip when collinear. On arcs, transport in the osculating plane.
3. **With `refDir`**: FixedReference at each station (sweep-local `refDir` → profile +X); on singularity, fall back to parallel transport.

If a non-normative `orient` attribute is present on read-in: warn and ignore. Hosts **must not** inject or rewrite `s3dx:transform` / `refDir` because of defaults.

Authoring tip: when the path starts along body +X, write an explicit section `s3dx:transform` mapping section XY → YZ (see `draft-0.2-sweep.svg3dx`); or start the path along +Z so an identity section (XY) is already perpendicular.

**Two layers**

| Layer | Expressed by | Meaning |
|---|---|---|
| **Trajectory** | `<s3dx:path>` `points` / `line` / `arc` | The centerline itself: where the polyline goes, how curve segments bend |
| **Corner joining** | Outer / inner corner (+ radii when `round`) | At trajectory **kink vertices**, how the swept **outer and inner** faces round / bevel / miter; **generated from those attributes at evaluation** |

An `arc` inside `path` means “this trajectory segment *is* an arc”; outer/inner `round` means “at a polyline kink, join that side of the sweep as a round corner.” The former is path definition; the latter is sweep construction. Section attitude is independent of corner joining.

**Outer vs inner corner (same split as common CAD / SVG `stroke-linejoin` / Blender Bevel outer·inner)**

At a kink the swept solid has an **outer** (convex) side and an **inner** (concave) side. Those sides often need different join states (e.g. miter outside, bevel inside), so they are authored separately:

| Attribute | Side |
|---|---|
| `outerCorner` (+ `outerCornerRadius`) | Outer (convex) |
| `innerCorner` (+ `innerCornerRadius`) | Inner (concave) |

Resolution (each side independently; default `round`):

```
outer = outerCorner ?? "round"
inner = innerCorner ?? "round"
outerR = outerCornerRadius
innerR = innerCornerRadius
```

At interior vertices where the trajectory tangent is discontinuous, the implementation generates joining from the resolved outer / inner types. Corner type is authored on the outer / inner attributes; `path` children describe trajectory geometry only. Enum values match SVG/CSS `stroke-linejoin`’s three mainstream joins (same identifiers):

| Value | Result | Notes |
|---|---|---|
| `round` | Round / fillet | **Default**; tangent circular join; radius from that side’s `*CornerRadius` |
| `bevel` | Bevel fill | Keep the kink; dual-frame bevel join on that side; section half-width stays the same at the corner |
| `miter` | Miter | Keep the kink; wall-wall miter on that side (section may widen); when the ratio exceeds `miterLimit`, join as bevel |

**Miter limit `miterLimit` (default 4)**

Aligned with SVG/CSS [`stroke-miterlimit`](https://www.w3.org/TR/SVG11/painting.html#StrokeMiterlimitProperty) (also default **4**). Definition: the ratio of miter tip extent from the path center to the profile half-width at that vertex. For a planar kink with turn angle \(\theta\):

\[
\frac{\text{miterExtent}}{\text{halfWidth}} \approx \frac{1}{\sin(\theta/2)}
\]

When that ratio is \(\le\) `miterLimit`, keep the miter; otherwise join that vertex as bevel. Default `4` keeps miters for about \(\theta \gtrsim 29°\) (sharper bends become bevel). Valid range `miterLimit ≥ 1`; values below `1` clamp to `1`. Note: Canvas / PDF / PostScript often default to **10** (miters kept down to about \(\theta \gtrsim 11.5°\)); this format follows SVG with **4**.

Path shaping vs profile joining:

- When resolved **outer = inner = `round`**: fillet the centerline (common equal-sides case); centerline radius prefers `outerR`, else `innerR` / implementation default.
- When the two sides **differ**, or either is `bevel` / `miter`: keep the trajectory kink; join each profile-ring vertex by the type of the side it lies on. When only one side is `round`, implementations should round that side in profile space; if one-sided rounds are unsupported, they may join as `bevel` and warn.
- Corner joining applies only at kinks whose deflection meets the implementation threshold.
- When a radius exceeds available adjacent edge length, shrink to fit and warn.
- Where the trajectory segment is already a smooth curve (e.g. interior samples of a path-child `arc`), tangent stays continuous and the path remains smooth; corner joining applies only at kink vertices with discontinuous tangent.

```xml
<!-- Same type on both sides; default parallel transport -->
<s3dx:sweep solid="true"
            outerCorner="round" innerCorner="round"
            outerCornerRadius="50" innerCornerRadius="50">
  <s3dx:section>
    <path d="M -20 -10 L 20 -10 L 20 10 L -20 10 Z"/>
  </s3dx:section>
  <s3dx:path form="polyline" points="0 0 0  100 0 0  100 0 100"/>
</s3dx:sweep>

<!-- Miter outside, bevel inside; refDir suppresses banking -->
<s3dx:sweep solid="true" refDir="0 0 1" outerCorner="miter" innerCorner="bevel">
  <s3dx:section>
    <path d="M -20 -10 L 20 -10 L 20 10 L -20 10 Z"/>
  </s3dx:section>
  <s3dx:path form="polyline" points="0 0 0  100 0 0  100 0 100"/>
</s3dx:sweep>
```

Constraints:

- Polyline paths need at least two segments (≥3 points); corners follow outer / inner; implementations should produce non-self-intersecting geometry and warn when that cannot be guaranteed.
- Single-section sweeps; multi-section variation along a path uses `loft` + optional path, or is deferred to later extensions.

##### `s3dx:pipe` (Swept disk / round pipe)

Aligned with STEP `swept_disk_solid` / IFC `IfcSweptDiskSolid`: circular (optionally hollow) section swept along a 3D path. Generic expression for pipe, cable, and elbow segments; closer to exchange standards than a general `sweep`.

| Attribute | Required | Type | Default | Notes |
|---|---|---|---|---|
| `form` | no | enum | see inference | Trajectory form: `inline` (parent `path` point list) or `child` (child `<s3dx:path>`) |
| `radius` | yes | number | `20` | Outer radius (≡ STEP `radius`) |
| `innerRadius` | no | number | — | Inner radius; omit for solid; recommended example `16` (must `0 < innerRadius < radius`) |
| `path` | conditional | point list | — | **`inline`**: centerline polyline point list |
| `outerCorner` / `innerCorner` | no | enum | `round` | Outer / inner face joining, same as `sweep` |
| `outerCornerRadius` / `innerCornerRadius` | conditional | number | `50` | Same as `sweep` |
| `miterLimit` | no | number | `4` | Same as `sweep` |

Children: under **`form="child"`**, a `<s3dx:path>` is required (polyline or `line`/`arc` segments). Trajectory `form`: `inline` and `child` are mutually exclusive (one required). Inference when omitted: `<s3dx:path>` child present → `child`; else `path` attribute present → `inline`. Optimize should remove the side that does not match `form`.

```xml
<s3dx:pipe form="child" radius="20" innerRadius="16"
           outerCorner="round" innerCorner="round"
           outerCornerRadius="50" innerCornerRadius="50">
  <s3dx:path form="polyline" points="0 0 0  100 0 0  100 0 100"/>
</s3dx:pipe>
```

Semantically equivalent to `sweep` + circular `<s3dx:section>` (plus an inner circle when hollow), but implementations should prefer a swept-disk algorithm (section always perpendicular to path tangent). Trajectory vs outer / inner corner joining is the same split as `sweep`.

#### 3.2.6 External triangle asset (`s3dx:gltf`)

##### `s3dx:gltf` (Referenced glTF 2.0 asset)

svg3dx documents are self-describing **parametric assembly recipes**: constructors, parameters, conditionals, booleans, and poses. Triangle meshes are referenced via `s3dx:gltf` as external glTF/GLB assets (kept in glTF’s native format)—the same external-resource model as SVG `<image href>` / CSS `url()`.

| Attribute | Required | Type | Default | Notes |
|---|---|---|---|---|
| `href` | yes | IRI | — | Reference to a glTF 2.0 resource (`.glb` or `.gltf`). Relative references resolve against the **document base URL**. Must **not** be a bare fragment `#id` (that is `s3dx:use` semantics). Must **not** be a `data:` URI in this draft |

Constraints and resolution:

- **Authoring recommendation**: relative paths in the same delivery tree as the document (same directory or a subdirectory such as `assets/…`).
- **Relative-path boundary (normative)**: After resolving a relative `href` against the **document base URL**, the result **MUST NOT** escape the document directory (the directory containing that `.svg3dx` file is the delivery root). Paths that begin with `../`, or that point outside that directory after removing redundant `.` / `..` segments, are **unsupported** in this draft (hosts MUST refuse the fetch or treat it as load failure). `..` segments **inside** the document directory are allowed when normalization still stays under that directory—for example `assets/../assets2/model.glb` → `assets2/model.glb`. Entry paths inside a `.svg3dxz` package MUST NOT contain `..` (normalize to a `..`-free package-relative path before writing).
- **Absolute / remote** `https://…` IRIs are syntactically allowed; whether the host fetches them (CORS, offline, sandbox) is host-defined. Core compliance requires resolving and loading **relative** same-tree references against the document base.
- **Required media**: `.glb`. Implementations **should** also support `.gltf` plus buffers/textures referenced relatively from that `.gltf` URL (glTF’s own rules).
- Load failure (missing, CORS, corrupt) → skip that `s3dx:gltf` instance + warning.
- This draft does **not** embed glTF bytes in the XML.

```xml
<s3dx:gltf href="assets/bunny.glb"/>
```

**Axis conversion (normative).** glTF 2.0 is Y-up; svg3dx is Z-up (§1.4). Implementations MUST treat referenced assets as glTF Y-up and MUST apply the following basis conversion \(C\) **once** at the `s3dx:gltf` instance root, **before** the element’s `s3dx:transform` (do not write \(C\) into authored `s3dx:transform`):

\[
(x,y,z)_{\mathrm{glTF}} \mapsto (x,\ -z,\ y)_{\mathrm{svg3dx}}
\]

Column-major 4×4 (same layout as common GPU / Three.js `Matrix4`):

```
1  0  0  0
0  0 -1  0
0  1  0  0
0  0  0  1
```

World composition:

\[
M_{\mathrm{world}} = M_{\mathrm{parents}} \cdot M_{\mathrm{element}} \cdot C \cdot M_{\mathrm{gltfLocal}}
\]

Authored transforms are interpreted in **svg3dx space after** \(C\) (asset stands on XY with height along +Z when `s3dx:transform` is identity).

**Appearance.** Primary shading comes from the glTF asset’s materials. Element `fill` / `material` (§8), when present, MAY multiply into base color; hosts that cannot composite MUST keep glTF materials and MAY warn.

**Assembly with conditionals.** Prefer pairing `gltf` with `s3dx:if` / `s3dx:if-not` when one logical product maps to multiple non-uniform tessellated variants (e.g. mesh LODs):

```xml
<s3dx:if test="var(--LOD) = 0">
  <s3dx:gltf href="assets/bunny-lod0.glb"/>
</s3dx:if>
<s3dx:if test="var(--LOD) = 1">
  <s3dx:gltf href="assets/bunny.glb"/>
</s3dx:if>
```

#### 3.2.7 Nested recipe (`s3dx:svg3dx`)

##### `s3dx:svg3dx` (Referenced svg3dx recipe)

Mounts another parametric recipe as a **reference node** in the current assembly. Symmetric with `s3dx:gltf` (leaf triangle asset): cross-document external `href`; within-document reuse uses only `<s3dx:use href="#id">`.

| Attribute | Required | Type | Default | Notes |
|---|---|---|---|---|
| `href` | yes | IRI | — | Recipe document (`.svg3dx`, or `.svg` with 3D namespace enabled). Relative references resolve against the **document base URL**. Must **not** be a bare fragment `#id` (`s3dx:use` semantics). Must **not** be a `data:` URI; **must not** target `.svg3dxz` |
| `model` | yes | string | — | Bare `id` of a `<s3dx:model>` in the child document (not `#id` / `url(#id)`). If missing, empty, or no matching `id` in the child document, skip that instance and warn. Does **not** fall back to child `active` / “first model” |
| `params` | no | declaration list | — | External overrides injected into the child document root scope. CSS declaration-list syntax: semicolon-separated `--name: value`; values are evaluated in the **parent** scope before injection. Example: `params="--D:80; --H:var(--ParentH)"`. Invalid entries warn and are ignored; if the whole attribute is unparseable, ignore all injected parameters and warn. Unknown keys follow §2.5 external parameters |
| `s3dx:transform` / `fill` / `material` / `opacity` | no | (drawable) | — | Same as other drawables; appearance multiply rules align with `gltf` (optional multiply into child result; hosts that cannot composite MUST keep child-document materials and MAY warn) |

**Paths and failure.** Relative-path boundaries, package paths relative to the package root, absolute / remote IRIs, and load-failure handling are the **same rules** as §3.2.6 `s3dx:gltf`. Permitted targets are recipe documents only; `href` pointing at `.svg3dxz` → skip that instance + warning.

**Child document constraints.**

- The child root MUST bind the **same** 3D namespace URI as the parent (this edition: `urn:s3dx:draft:0.2`). If 3D semantics are not enabled or the URI differs → skip + warning.
- Relative `href`s inside the child (its `gltf`, textures, further nested `svg3dx`) resolve against the **child document** base URL (and its delivery root), not the parent.
- Evaluate only the `<s3dx:use>` reachability chain of the selected `<s3dx:model>` (aligned with §12.3); that model’s `s3dx:transform` / `mode` apply inside the child assembly.
- The child has an independent parameter space, material/texture libraries, and `id` space; parent `url(#…)` does not penetrate the child. Child 2D content is not composited onto the parent canvas.

**Reference node (normative).** Evaluation produces **one reference node** in the parent geometry operation graph (same level as an `<s3dx:use>` instance node). On the parent side only that reference node is shown; **do not** expand internal nodes of the child document / selected model, so the open-document node tree stays compact. Child assembly geometry is resolved by the implementation behind the reference for rendering and booleans; child DOM is not merged into parent DOM.

**Transform.**

\[
M_{\mathrm{world}} = M_{\mathrm{parents}} \cdot M_{\mathrm{element}} \cdot M_{\mathrm{childRoot}}
\]

No glTF axis conversion. Parent-editable transform applies only on that reference node.

**Parameter priority (within that nested instance, high → low):** this instance’s `params` (treated as external parameters for that child evaluation) → child-document animation sampling (if the host implements a clock) → child-document DOM declarations. Keys pinned by instance `params` are not driven by child `s3dx:animate`.

**Resource reuse (normative).** Within one parent evaluation session, each normalized child-recipe URL is **loaded and parsed once**; multiple instances with the same `href` reuse the same child DOM. Per-instance differences (`model` / `params` / instance transform) are applied on the parsed document. If `href` + `model` + evaluated `params` yield the same fingerprint, implementations **should** reuse the same child geometry evaluation (when only instance transform / style differ, share geometry and fork reference nodes).

**Cycles and depth (normative).** Reference cycles are forbidden keyed by normalized child-recipe document URL (re-entering the same URL on the evaluation stack is a cycle; same URL with different `params` is not a cycle). Maximum nesting depth is **8**; beyond that, skip that instance + warning.

**Mounting.** Same as `gltf`: may appear inside 3D assembly containers (`<g>`, `<defs>`, conditionals / loops / booleans, etc.); enters a parent `<s3dx:model>` via parent-document `<g>` + `<s3dx:use>`.

```xml
<s3dx:svg3dx href="parts/nested-child.svg3dx" model="solid-view"
             params="--D:80; --H:var(--ParentH)"
             s3dx:transform="translate(100 0 200)"/>
```

#### 3.2.8 Core-layer quick reference

| Primitive | Required | Optional / children |
|---|---|---|
| `box` | length, width, height | — |
| `cylinder` | diameter, height | — |
| `sphere` | radius | — |
| `cone` | bottomDiameter, topDiameter, height | — |
| `torus` | diameter1, diameter2 | angle |
| `wedge` | length, width, height | topLength |
| `pyramid` | length, width, height | topLength, topWidth |
| `prism` | sides, radius, height | — |
| `sector-cylinder` | diameter, height | angle |
| `line` | form picks one side | form=`length` (required length) \| `ends` (from, to; no length) |
| `arc` | form picks one side | form=`angles` (radius, startAngle, angle) \| `ends` (to; optional center/from/major; center defaults to origin) \| `three` (from, mid, to) |
| `path` | one side per form | form=`polyline` (points) \| `segments` (children: `line` / `arc`) |
| `extrude` | length | dir; exactly 1 × `<s3dx:section>` |
| `revolve` | — | angle, solid; exactly 1 × `<s3dx:section>` (pose via section transform / default XOZ; CCW about body +Z) |
| `loft` | — | solid, blend; ≥2 × `<s3dx:section>` (each section’s transform); optional 1 × `<s3dx:path>` |
| `sweep` | — | refDir, solid, outerCorner, innerCorner, outerCornerRadius, innerCornerRadius, miterLimit; 1 × `<s3dx:section>` + 1 × `<s3dx:path>` |
| `pipe` | radius + trajectory | form=`inline`\|`child`; innerRadius, outerCorner, innerCorner, outerCornerRadius, innerCornerRadius, miterLimit; path / `<s3dx:path>` |
| `gltf` | href | (drawable: fill, material, opacity, s3dx:transform) |
| `svg3dx` | href, model | params; (drawable: fill, material, opacity, s3dx:transform) |

#### 3.2.9 Reference sources (non-normative)

- STEP ISO 10303-42: `composite_curve`, `trimmed_curve`, `circle`, `extruded/revolved/surface_curve_swept_area_solid`, `swept_disk_solid`, CSG primitives.
- IFC: `IfcCompositeCurve`, `IfcIndexedPolyCurve`, `IfcTrimmedCurve`, `IfcExtrudedAreaSolid`, `IfcRevolvedAreaSolid`, `IfcSweptDiskSolid`, `IfcFixedReferenceSweptAreaSolid`, `IfcCsgPrimitive3D`, `IfcTriangulatedFaceSet`.
- SolidWorks: Extrude / Revolve / Sweep / Loft.
- PDMS / AVEVA E3D: BOX, CYLI, CONE, PYRA, CTOR, EXTR, REVO and related equipment primitives.
- AutoCAD / OCC: solid primitives and `MakePrism` / `MakeRevol` / `MakePipeShell` / `ThruSections`; curves `Edge` / `Wire`.
- Blender / 3ds Max: Extrude, Spin, Curve Bevel / Sweep modifiers; triangle assets via glTF/GLB.
- Triangle assets: glTF 2.0 (referenced by `s3dx:gltf`), aligned with SVG external resource references.
- Nested recipes: another svg3dx document (referenced by `s3dx:svg3dx`), see §3.2.7.

### 3.3 glTF and package notes

- Evaluation emits a `gltf` primitive instruction with resolved `href` (and styles / transform). Loading and decoding the asset is a **host / render-stage** concern; the core evaluator does not meshing-decode glTF.
- Boolean operands may be `gltf` if the kernel supports mesh booleans on the loaded triangles; otherwise skip + warning.
- Recommended pattern for product families with non-uniform tessellated variants: `s3dx:if` + multiple `s3dx:gltf` hrefs (see §3.2.5).
- **Package format `.svg3dxz`**: a ZIP (store / deflate). The package extension is only `.svg3dxz`. The package root MUST contain entry file **`main.svg3dx`** (XML recipe; that name is the entry inside the package); sidecar assets (e.g. `.glb` / `.gltf`, child recipe `.svg3dx` files referenced by `s3dx:svg3dx`) live in the same package. Relative `href`s resolve against the package root (i.e. relative to `main.svg3dx`). `s3dx:svg3dx` `href` **must not** target `.svg3dxz` (see §3.2.7). Implementations SHOULD provide **byte-level** open / write for packages (`&[u8]` ↔ `{ main.svg3dx text, path→bytes sidecars }`); the host obtains and persists those bytes. glTF mesh decode remains a render-host concern. An unpackaged recipe file uses either `.svg` or `.svg3dx`.

### 3.4 3D transform (`s3dx:transform`)

- 3D transforms are written on the namespaced attribute **`s3dx:transform`**, **not** the SVG standard attribute `transform`. This keeps 2D 6-number `transform` and 3D 12-number matrices from competing for the same name.
- The value supports two **persistent forms**, distinguished by syntax. Both evaluate to the same 12-number affine matrix (3×3 linear + translation):

  1. **Matrix form**:

     `matrix(a b c  d e f  g h i  tx ty tz)`

     The first 9 numbers are a 3×3 linear transform (column vectors: `(a,b,c)` / `(d,e,f)` / `(g,h,i)` are the X/Y/Z axes); the last 3 are translation.

  2. **TRS form** (translate / rotate / scale):

     `translate(tx ty tz) rotate(rx ry rz) scale(sx sy sz)`

     - Each function may be omitted; defaults are `translate(0 0 0)`, `rotate(0 0 0)`, `scale(1 1 1)`. A subset is allowed (e.g. only `translate(...)`).
     - Functions are recognized **by name**, independent of written order; documents and samples should prefer `translate` → `rotate` → `scale`.
     - **Rotation**: `rotate(rx ry rz)` uses **degrees**. For column vectors, `R = Rz · Ry · Rx`: rotate by `rx` about the fixed X axis, then `ry` about the fixed Y axis, then `rz` about the fixed Z axis, so `p' = Rz Ry Rx p`. This matches Three.js Euler order `XYZ`.
     - **Composition (column vectors)**: `M = T · R · S` (scale, then the rotation above, then translate), matching common local object matrices and transform-gizmo semantics.
     - Must **not** mix `matrix(...)` with TRS functions in the same attribute value; if mixed, implementations should warn and attempt to parse by the **first recognizable form**, falling back to identity on failure.

- **Number separators**: the normative form is **space-separated** (newlines allowed), consistent with this format’s point lists / vectors (e.g. `translate(100 0 0)`) and SVG number-list habit, and convenient for embedding vectors such as `var(--loop-value)` into components. Implementations may treat commas as optional separators equivalent to spaces (aligned with SVG `comma-wsp`), but documents and samples should use the space form.
- Examples:
  - `s3dx:transform="matrix(1 0 0 0 1 0 0 0 1 100 200 300)"`
  - `s3dx:transform="translate(100 200 300) rotate(0 45 0) scale(1 1 1)"`
  - `s3dx:transform="rotate(90 90 0)"` equals `matrix(0 0 -1 1 0 0 0 -1 0 0 0 0)`; local `+X (1 0 0)` lands on `(0 0 -1)`.
  - `s3dx:transform="translate(var(--x) 0 calc(var(--h) / 2))"`
- Values may contain `var(--*)` / math functions (parsed by the svg3dx evaluator) on matrix components or TRS function components.
- Both forms are valid persistence syntax and evaluate equivalently. Representing the same affine transform in the other form is not necessarily unique or lossless (shear, non-unique Euler angles, expression structure, floating-point precision, etc.).
- Scope: 3D-related SVG host elements (e.g. `<g>`) and `s3dx:*` elements (including `<s3dx:use>`, `<s3dx:model>`, primitives on loop/boolean containers, etc.).
- The unprefixed SVG attribute `transform` is always interpreted with **SVG / CSS 2D** semantics (typically 6-number `matrix`, etc.) and does **not** carry this format’s 3D transform.
- Standard SVG/CSS `matrix()` is 6 parameters and `matrix3d()` is 16; the 12-number `matrix(...)` and the TRS function list on `s3dx:transform` are **svg3dx extensions**, evaluated by this format and not required to be natively supported by browsers.
- Accumulation order: in-group `s3dx:transform` → instance `s3dx:transform` → parent `s3dx:transform`.

## 4. Combination and booleans

### 4.1 Role of `<g>` and `role`

- `<g>` provides grouping, naming (`id`), parameter scope (`class` / `style`), and `s3dx:transform`. It does not carry conditionals or boolean operations.
- Children accumulate in document order (equivalent to union) without changing geometry-accumulation semantics.
- Optional unprefixed attribute **`role`** marks assembly semantics. The core reserves **`role="locator"`** — a pose socket: same transform and parameter scope evaluation as `<g>`, **no** solid mesh output, for host alignment; other `role` values are defined by vendor `nsdef`.

### 4.2 Boolean elements

- `s3dx:bool-union`: union of all children.
- `s3dx:bool-subtract`: first child is the minuend; subsequent children are subtracted in order.
- `s3dx:bool-intersect`: intersection of all children.
- Children evaluate in document order; scope is closed inside the element and does not interact with already-accumulated parent results.
- Nesting is allowed: inner results evaluate first and become one operand of the outer.
- Empty element: skip entirely; no geometry; no error.
- Single child: emit that child as-is; no boolean is performed.
- Operands may be `<s3dx:use>` or `<s3dx:svg3dx>`; the boolean applies to the referenced geometry set, not the element itself. If the kernel does not support booleans on nested-recipe geometry, skip that operand + warning.
- `<g role="locator">` must not be a boolean solid operand; if present, skip that operand and warn.

## 5. Conditionals

### 5.1 Elements

Conditionals are independent control-flow elements, alongside booleans and loops as structural expressions:

- `<s3dx:if test="condition">`: subtree evaluates when the condition is true; skipped entirely when false.
- `<s3dx:if-not test="condition">`: subtree evaluates when the condition is false; skipped when true.

### 5.2 Rules

- Attribute `test` is required; values support expressions (see §2.6).
- May appear inside `<g>`, `<defs>`, `<s3dx:model>`, `<s3dx:loop-*>`, `<s3dx:bool-*>`, and nested `s3dx:if` / `s3dx:if-not`.
- Allowed children match `<g>` under 3D evaluation: primitives, `<s3dx:use>`, `<s3dx:svg3dx>`, nested `if` / `if-not` / `loop-*` / `bool-*`, and inner `<g>`.
- As a 3D assembly container, may optionally carry `s3dx:transform` (applied to the subtree when evaluated, same as `<g>` / `loop-*` / `bool-*`); does not own naming/grouping (reusable named groups still use `<g id="...">`).
- Failed condition evaluation (undefined parameter, syntax error, type mismatch): treat as false + warning.
- No `else`; exclusive branches use a pair of `s3dx:if` + `s3dx:if-not` with the same `test`.
- Do not hang `if` / `ifnot` attributes on standard SVG elements; older spellings are not compliant with this draft.

## 6. Loop expansion

### 6.1 Division of labor

- `<g>` owns named grouping and parameter scope; `<s3dx:if>` / `<s3dx:if-not>` own conditions; `<s3dx:loop-*>` owns repeated expansion.
- Loop elements must live inside `<g>`, `<defs>`, `<s3dx:model>`, conditionals, or boolean elements.
- Direct children may be primitives, `<s3dx:use>`, `<s3dx:svg3dx>`, and nested `loop-*` / `bool-*` / `if` / `if-not`.

### 6.2 `s3dx:loop-points`

- Attribute `points`: a multiple of 3 numbers; every three form a 3D point; iterate the point sequence in order.
- Each iteration injects (legal `<dashed-ident>`):
  - `--loop-index`: integer from 0
  - `--loop-value`: current 3D point (three space-separated numbers)
  - `--loop-value-x` / `--loop-value-y` / `--loop-value-z`: component scalars

### 6.3 `s3dx:loop-range`

- Attributes `start`, `end`, `step` (optional, default 1); support literals / `var(--*)` / math functions; evaluate to numbers.
- Iterate a numeric sequence inclusive of `start`, exclusive of `end`.
- Each iteration injects:
  - `--loop-index`: integer from 0
  - `--loop-value`: current numeric value (scalar)

### 6.4 Common rules

- Iteration variable names are fixed to the dashed-idents above; custom iteration names are not supported.
- Nested loops: same-named inner variables shadow outer ones; nearest wins.
- Expansion timing: after parameter evaluation, before condition evaluation.
- As a 3D assembly container, may optionally carry `s3dx:transform`; applied to the subtree of each iteration when evaluated.
- Unknown `s3dx:loop-*` elements: skip the whole subtree as an unknown element; no error.
- Extensibility: `loop-*` is an open namespace; later versions may add modes; implementations that meet an unrecognized `loop-*` should skip rather than error.
- Expanded copies participate independently in boolean accumulation in document order.

## 7. Model and display

### 7.1 `<s3dx:model>`

- Attributes: `id` (required), `mode` (required), `s3dx:transform` (optional, 12-number 3D matrix), `active` (optional, boolean).
- `mode` values: `solid` (shaded solid), `wireframe`, `hidden-line`. [TBD] whether `points` etc. are needed.
- Children: one or more `<s3dx:use>`, specifying display content in document order.
- No `visible` attribute; display coverage is entirely determined by child `<s3dx:use>` elements.
- Semantics: defines a display configuration, not a camera or projection.
- The same `<g>` may be referenced by multiple models; geometry evaluates once; rendering proceeds per model configuration.

### 7.2 Multi-model switching

- A file may define multiple `<s3dx:model>` elements.
- Default active model: the one marked `active="true"`; if none, the first `<s3dx:model>` in document order.
- External parameters may override (e.g. pass `model=wireframe-view` and switch by matching `id`).

### 7.3 Relation to standard `<view>`

- Standard SVG `<view>` and `<s3dx:model>` are semantically independent and must not substitute for each other. Standard `<view>` overrides canvas viewport; `<s3dx:model>` selects 3D render mode.

## 8. Materials and shading

Shading is a **render-stage** concern (same layer as `<s3dx:model mode>`), not part of geometry evaluation. Final 3D color is the **component-wise product** of element fill and material color (sRGB), optionally times glTF vertex / base color when compositing against a `gltf` asset (§3.2.5).

### 8.1 `<s3dx:materials>` / `<s3dx:material>`

```xml
<s3dx:materials>
  <s3dx:material id="tank-paint"
                 color="0.2 0.45 0.85 1"
                 metalness="0"
                 roughness="0.55"/>
  <s3dx:material id="clear-glass"
                 color="0.95 0.98 1 1"
                 metalness="0"
                 roughness="0.05"
                 transmission="1"
                 ior="1.5"
                 thickness="20"/>
</s3dx:materials>
```

- `<s3dx:materials>`: direct child of root `<svg>`; children **only** `<s3dx:material>`; does not participate in geometry evaluation, booleans, or loops.
- A document may contain multiple `<s3dx:materials>` blocks, merged in document order; duplicate `id`: warn, later overrides earlier.
- `<s3dx:material>`: `id` required (unique in the document after merge). Scalar attributes:
  - `color`: RGBA, components recommended ∈ [0,1] (sRGB); with 3 numbers, A is treated as `1`. No separate `opacity`. Default `1 1 1 1`.
  - `metalness`: default `0`.
  - `roughness`: default `0.5`.
  - `emissive`: RGB (3 or 4 numbers; A ignored), default `0 0 0`.
  - `emissiveIntensity`: default `1`.
  - `ior`: index of refraction, default `1.5` (meaningful when `transmission > 0`).
  - `transmission`: ∈ [0,1], default `0`; when greater than 0, hosts should use a physical transmission path.
  - `thickness`: volume thickness hint (world units), default `0`.
  - `clearcoat`: ∈ [0,1], default `0`.
  - `clearcoatRoughness`: ∈ [0,1], default `0`.
  - `occlusion`: ambient occlusion strength ∈ [0,1], default `1` (1 = no attenuation).
  - `normalScale`: one number or `x y`, default `1` (same as `1 1`).
- Texture reference attributes (optional; value form is **only** `url(#id)` pointing at `<s3dx:texture>`; a bare name is illegal → warn and treat as no map):
  - `colorMap`, `metalnessMap`, `roughnessMap`, `emissiveMap`, `normalMap`, `occlusionMap`, `ormMap`.
  - Implementations should support those channels. `clearcoatMap` / `clearcoatRoughnessMap` / `transmissionMap` are optional in this draft.
  - `ormMap`: R = occlusion, G = roughness, B = metalness. When split-channel maps are also present, **split channels win**; `ormMap` only fills unspecified slots.
  - Single-channel procedural maps (R=G=B) on `roughnessMap` / `metalnessMap` / `occlusionMap` use **R**. Packed ORM images follow R/G/B as above.

### 8.2 Element color `fill`

- 3D shading uses SVG **`fill`** (presentation attribute or CSS). The value may be a space-separated RGBA number list (same shape as material `color`; 3 numbers → A=1) or an SVG color (`#RGB`, `#RRGGBB`, `#RRGGBBAA`, `rgb()`, `rgba()`). An unparsed value falls back to the default color with a warning.
- On the same element: CSS `fill` (class rule or inline `style`) outranks presentation attribute `fill`.
- When `fill` is undeclared, the 3D default color is `0.53 0.67 0.80 1`.
- If standard SVG `opacity` is also present, multiply it with `fill`’s A again.

### 8.3 Material reference

A material reference uses the same forms as an SVG paint property (`fill` / `stroke`): a bare name is only a built-in keyword, and a document definition is referenced only with `url(#id)`.

- The presentation attribute has two values:
  - Built-in keyword: `material="steel"`, `material="glass"`.
  - Document material: `material="url(#tank-paint)"`.
- `#id` is not a material reference. `material="#glass"` is invalid; `#id` is a fragment reference for attributes such as `href`, not a paint value.
- CSS custom properties use the same forms: `--material: steel;` / `--material: url(#tank-paint);`.
- Scope: 3D-related hosts (e.g. `<g>`) and `s3dx:*` primitives/containers (including boolean, conditional, and loop containers).
- On the same element: CSS `--material` outranks `material`; if neither is declared → built-in **`default`**.
- Resolution:
  1. `url(#id)` → the document material library. A missing id falls back to `default` with a warning.
  2. A bare name → the built-in keyword table only. A hit uses that preset; a miss falls back to `default` with a warning. A bare name does not look up a document material `id`, so `material="tank-paint"` does not select the document material `id="tank-paint"`.
- When a document material `id` collides with a built-in keyword, the bare name still means the built-in; the document definition requires `url(#id)`. If the document contains `id="glass"`, `material="glass"` is built-in glass and `material="url(#glass)"` is that document material.

### 8.4 Composition

```
baseRGB = material.color.rgb * sampleRGB(colorMap)   // sample = 1 when no map
outRGB  = fill.rgb * baseRGB
outA    = fill.a * material.color.a   [* opacity if present]

metalness' = material.metalness * sampleR(metalnessMap)
roughness' = material.roughness * sampleR(roughnessMap)
emissive'  = material.emissive.rgb * emissiveIntensity * sampleRGB(emissiveMap)
occlusion' = material.occlusion * sampleR(occlusionMap)
```

- `transmission` / `ior` / `thickness` / `clearcoat` / `clearcoatRoughness` / `normalScale` are not multiplied by `fill`; they feed the host physical material directly.
- UVs: use mesh UVs; when missing, hosts may invent box UVs or skip maps with a warning.
- For `s3dx:gltf`, primary appearance is the asset’s PBR materials; if the host applies element `fill` / `material`, then `out *= fill × material` on base color (and vertex color when present). Document `<s3dx:texture>` entries are **not** composited onto glTF asset materials. Translucent depth composition is host-defined.
- Boolean results use the `fill` / `material` resolved on the **boolean container** itself; child operands’ individual appearance is not retained on the result.
- Curves: primarily use composed RGB; implementations may ignore metalness / roughness and maps.

### 8.5 Built-in presets (reference look)

All metallic-roughness. `default` is a neutral multiplier that does not change element `fill`.  
**Keyword** is the stored value; **English** is the official display name (English UI / docs):

| Keyword | English | color (RGBA) | metalness | roughness |
|---|---|---|---|---|
| `default` | Default | `1 1 1 1` | 0 | 0.6 |
| `steel` | Steel | `0.56 0.57 0.58 1` | 1 | 0.35 |
| `stainless` | Stainless | `0.70 0.70 0.72 1` | 1 | 0.25 |
| `aluminum` | Aluminum | `0.91 0.92 0.92 1` | 1 | 0.30 |
| `copper` | Copper | `0.95 0.64 0.54 1` | 1 | 0.35 |
| `brass` | Brass | `0.88 0.78 0.45 1` | 1 | 0.30 |
| `plastic` | Plastic | `0.85 0.85 0.85 1` | 0 | 0.45 |
| `rubber` | Rubber | `0.15 0.15 0.15 1` | 0 | 0.85 |
| `concrete` | Concrete | `0.55 0.55 0.52 1` | 0 | 0.90 |
| `glass` | Glass | `0.90 0.95 1.0 0.25` | 0 | 0.05 |
| `wood` | Wood | `0.55 0.35 0.18 1` | 0 | 0.75 |

Scalars and map channels not listed in the built-in table use the §8.1 defaults (no maps). `glass` remains a low-alpha approximation; for physical transmission, author a document material with `transmission`.

### 8.6 `<s3dx:textures>` / `<s3dx:texture>`

Textures are document-level resources: material channels and host post-effects (e.g. film grain) reference them with `url(#id)`. The evaluator only collects descriptors — it does **not** bake pixels or fetch images.

```xml
<s3dx:textures>
  <s3dx:texture id="rust" fn="noise" scale="6" octaves="4" seed="2" resolution="256"/>
  <s3dx:texture id="albedo-tex" fn="image" href="assets/metal-plates-color.jpg"/>
</s3dx:textures>
```

- `<s3dx:textures>`: direct child of root `<svg>`; children **only** `<s3dx:texture>`; does not participate in geometry evaluation.
- Multiple blocks merge in document order; duplicate `id`: warn, later wins.
- Material and texture libraries are resolved in separate tables; `roughnessMap` looks up textures only, `material` looks up materials only.
- `<s3dx:texture>` common attributes:
  - `id`: required.
  - `fn`: required. Values: `noise`, `checker`, `stripes`, `gradient`, `dots`, `normal-from-height`, `constant`, `image`.
  - `href`: required **only** when `fn="image"`; if present on other `fn` values → warn and ignore.
  - `resolution`: bake edge length for procedural maps, default `256`, implementations should clamp to `[16, 2048]`; ignored for `fn="image"` (use source size).
  - `wrap`: `repeat` (default) / `clamp` / `mirror`.
  - `offset`: `u v`, default `0 0`.
  - `repeat`: `u v`, default `1 1`.
  - `rotation`: degrees, default `0`.
  - `colorSpace`: `srgb` / `linear`. When omitted: for `fn="image"`, the host chooses by usage channel (`colorMap` / `emissiveMap` → srgb; data channels → linear); `normal-from-height` defaults to linear; other procedural maps default to srgb.

#### 8.6.1 `fn="image"` (external image)

- Resolve `href` against the **document base URL**; inside a `.svg3dxz` package, against the package root (same rules as glTF in §3.2.5 / §3.3).
- After resolution the path **MUST NOT** escape the document directory; escaping via `../` is unsupported in this draft (refuse or treat as load failure).
- **`data:` URIs are forbidden**; embedding pixels via child elements or text in the `.svg3dx` body is forbidden. Round-trip and optimize **MUST NOT** fold external images into the XML.
- Implementations should support PNG / JPEG / WebP; decode failure → warn and treat the texture as failed (hosts may fall back to a 1×1 white texel).
- Material channels write `colorMap="url(#id)"` etc.; do **not** put an image `href` directly on `<s3dx:material>`.

#### 8.6.2 Procedural functions

| `fn` | Main parameters (defaults) | Notes |
|---|---|---|
| `noise` | `scale=4`, `octaves=1` (1–8), `persistence=0.5`, `lacunarity=2`, `seed=0`, `contrast=1`, optional `colorA`/`colorB` | Value noise / FBM; grayscale RGB when colors omitted |
| `checker` | `scale=4`, `colorA`/`colorB` | Checkerboard |
| `stripes` | `scale=8`, `axis=u`, `duty=0.5`, `colorA`/`colorB` | Stripes |
| `gradient` | `axis=u`, `ease=linear` (`linear`\|`smooth`), `colorA`/`colorB` | Gradient |
| `dots` | `scale=8`, `radius=0.35`, `colorA` (dot) / `colorB` (ground) | Dot grid |
| `normal-from-height` | `source=url(#id)` or inline noise params, `strength=1` | Linear-space normal map |
| `constant` | `color=1 1 1 1` | Solid color |

- Unknown `fn`: warn; hosts should fall back to a 1×1 white constant so the material does not fail entirely.
- `fn="image"` with missing/empty/`data:` `href`: warn; texture is invalid.
- This draft does **not** define `fn="dof"`. Depth of field is a host depth-buffer post-effect; document noise textures may supply film grain / jitter.

## 9. Metadata (follows SVG)

Application and vendor descriptive data are carried in standard SVG [`<metadata>`](https://www.w3.org/TR/SVG11/metadata.html), using the same authoring pattern as 2D SVG. Implementations must follow the rules below.

### 9.1 Container and payload

- **Container**: Write `<metadata>` in the SVG namespace.
- **Payload**: Inside `<metadata>`, write elements from other XML namespaces to express vendor or domain property tables. Field names, types, optionality, and versioning are defined by the specification bound to that namespace URI; this core format defines the container, association, and preservation rules.
- **Implementation duties**: After parsing, keep every `<metadata>` element and its full foreign-namespace subtree in the DOM; official round-trips and optimize must retain those nodes. Geometry evaluation, booleans, and loop expansion process only this format’s geometry semantics (see §12). Hosts and domain tools may read the preserved metadata subtree directly.
- **Division of roles with materials**: `<s3dx:materials>` / `material` supply 3D **render** shading; `<metadata>` supplies object **description**. Both may appear in the same document, each for its role.

### 9.2 Association

Authors associate metadata with objects using one or more of the SVG mechanisms below:

| Mode | Usage |
|---|---|
| Child element (primary path) | Place `<metadata>` as a child of the host (e.g. `<g>`); association is the DOM parent/child link. Prefer one `<metadata>` per host, early among children (aligned with SVG guidance). |
| Document-level | Place `<metadata>` under the root `<svg>` to describe the whole document (for example, the vendor profile this file uses). |
| Non-local / library-style | Place `<metadata>` elsewhere in the document; in the payload use RDF `about="#elementId"` (or an equivalent pointer defined by that foreign namespace) to reference a graphics element that has an `id`. |

### 9.3 Vendor property tables and registry

- **Introducing a property table**: Declare `xmlns:prefix="namespaceURI"` on the root `<svg>`. Document-level `<metadata>` may carry that namespace’s profile declaration (for example a property-table document path or product line).
- **Where tables live**: Vendor property tables are **machine-readable XML definitions (nsdef)** under [`namespaces/`](../namespaces/), in a folder named by the vendor id (e.g. `acme/`), with filenames such as `vendor.topic.version.xml` (e.g. `acme.equipment.1.0.xml`). The definition lists elements and attributes in that namespace (e.g. `acme:nozzle`, `tag`, `nominalSize`) and must include **`mount` / `children` / `attr@type`** (conditional children via `<children when-attr when-value>`); optional `<template>` structure contracts are covered below. Field conventions: [`namespaces/README.md`](../namespaces/README.md).
- **Registry (index)**: [`namespaces/registry.xml`](../namespaces/registry.xml) indexes entries by `namespace` URI with `vendor`, `status`, `spec` (path relative to `namespaces/`), `prefix`, `title`, and related fields for discovery and interface naming.
- **Registration validation**: An nsdef submitted through a page or API must pass the same checks as the local CLI (structure, prefixes, `mount`∩`children`, conditional children, known `type` values, `default` / `enum-display*` legality, optional `template`/`require`/`allow`) before it may be written under `namespaces/<vendor>/` and indexed. Implementation: [`namespaces/validate-nsdef.mjs`](../namespaces/validate-nsdef.mjs). Field details remain in [`namespaces/README.md`](../namespaces/README.md).
- **Core implementations**: Geometry evaluation must retain the foreign nodes above and may treat foreign-namespace elements as opaque subtrees. A host that interprets fields for a given URI must validate and read elements/attributes according to the property-table definition referenced in the registry. The editor exploration track drives insert menus and attribute panels from this edition’s core nsdef ([`svg3dx.draft.0.2.xml`](../namespaces/svg3dx/svg3dx.draft.0.2.xml)); that table must stay paired with the primitive tables in this document.
- **Expressions in payload attributes**: Vendor attribute values **may** use the same expression forms as §2.6 (`var(--*)`, `calc(...)`, math functions, etc.). Geometry evaluation **does not** compute those attributes; the authored string remains in the DOM. Hosts that need a numeric view must decide whether to call the implementation’s generic attribute-resolve API (document-root parameter scope; no loop injection) according to that URI’s nsdef `attr@type`. Types `number` / `point` / `vector` / `matrix12` are resolvable by default; `string` / `enum` / `boolean` / `path` / `href` / `color` are literals. Details: [`namespaces/README.md`](../namespaces/README.md).
- **Structure contracts**: An nsdef may use `<template>` / `<require>` / `<allow>` to prescribe required `s3dx:model` and `svg:g` roles, plus which metadata elements and core geometry kinds are allowed under each group. Hosts may scaffold or validate against these contracts; geometry evaluation **does not** interpret them and they do **not** introduce vendor-evaluated geometry nodes. Syntax: [`namespaces/README.md`](../namespaces/README.md).

### 9.4 Sample

Shell cylinder + side nozzle with in-place `<metadata>` and a vendor namespace: [draft-0.2-metadata-oem-nozzle.svg3dx](../samples/draft-0.2/draft-0.2-metadata-oem-nozzle.svg3dx).

## 10. Animation (SMIL-shaped subset)

This format provides a **thin subset** aligned with common SVG SMIL authoring patterns for mechanism demos, parameter sweeps, and product presentation. Elements live in the `s3dx` namespace; browsers are **not** required to run native SMIL on `s3dx:*`. Unprefixed standard SVG `<animate>` / `<animateTransform>` do **not** carry this format’s 3D animation semantics.

Subset capabilities:

- **Parameter timeline**: `<s3dx:animate>` drives CSS custom properties (indirectly driving sizes, conditionals, etc.).
- **Transform animation**: `<s3dx:animateTransform>` drives a node’s 3D pose (composited onto `s3dx:transform`).

This subset does **not** include: `animateMotion`, event-based `begin`, multi-keyframe `values` / `keyTimes`, or direct animation of primitive geometry attributes (e.g. `length`, `diameter`). Geometric sizes must be driven indirectly through `var(--*)` by parameter animation.

### 10.1 Shared timing attributes

The following unprefixed attributes apply to both `<s3dx:animate>` and `<s3dx:animateTransform>`:

| Attribute | Required | Default | Description |
|---|---|---|---|
| `from` | yes | — | Animation start value |
| `to` | yes | — | Animation end value |
| `dur` | yes | — | One-shot duration: `Ns` or `Nms` (`N` positive); other forms warn and ignore the animation |
| `repeat` | no | `1` | Non-negative integer: play count; `0` means indefinite loop; other forms warn and treat as `1` |
| `fill` | no | `remove` | **End behavior** (same attribute name as appearance `fill`, different meaning): `freeze` keeps the end value; `remove` clears the sample override and falls back to the declaration |
| `begin` | no | `0s` | Offset from document animation clock zero; same syntax as `dur`; event sync is **not** supported |
| `calcMode` | no | `linear` | Interpolation **approach law**, same values as loft `blend`: `linear` / `sine` / `cosine` / `tan` / `cotan` (see §3.2); unknown values warn and behave as `linear` |
| `ease` | no | `in` | **Direction** of the approach law (Ease In / Out / InOut): `in` uses \(f\) as authored; `out` is \(1 - f(1-t)\); `inOut` applies \(f\) on the first half and its mirror on the second; unknown values warn and behave as `in`. Homonym of texture `ease` (`linear` / `smooth`) — different enum |

Interpolation: within the active interval, obtain normalized time \(t \in [0,1]\), then interpolate `from`→`to` (scalar or per-component) with weight \(s = E_{\mathrm{ease}}(f_{\mathrm{calcMode}}, t)\) (\(f\) matches loft `blend`; \(E\) as above). Clock source and playback controls are host-defined.

**Nested recipes and shared clock (normative).** Child documents brought in via `<s3dx:svg3dx>` participate in the **same** host animation clock as the root document and the whole nested tree: one zero time and one current time \(t\). `begin` / `dur` / `repeat` inside a child document are interpreted relative to that shared zero, not a child-local clock and not offset by instance mount time. After parameter animation sampling writes into a child scope, that nested instance MUST be re-evaluated; transform animation updates only the child scene matrices, then applies the instance `s3dx:transform` in the parent assembly. Hosts without a clock evaluate the whole tree (including nested) statically (§10.4).

### 10.2 `<s3dx:animate>` (parameter timeline)

- **Sole target**: CSS custom properties (`<dashed-ident>`).
- **Attributes**:
  - `attributeName` (required): must include the leading `--` (e.g. `--H`, `--yaw`); omitting `--` is an error — warn and ignore.
  - `from` / `to`: scalar numbers (parsed per §2.4); other timing attrs per §10.1.
- **Attachment (normative)**: must be a **direct child** of a **parameter-scope host**; the **parent is the injection point**. This subset provides **no** `href` / remote target.
  - Under the root `<svg>`: overrides document-root scope (corresponding to `:root` declarations).
  - Under a `<g>` that declares the custom property (class rule or inline `style`): override is visible only when evaluating that `<g>` subtree (§2.3).
  - If the parent is not a scope host, or the element is hung on a primitive in hopes of changing document-global parameters: warn and ignore.
- **Whitelist**: `attributeName` must already have a **direct literal** declaration in the parent scope — under root `<svg>`, a direct `:root` literal (aligned with §2.5); under `<g>`, a name declared on that node’s class or inline style. Undeclared: warn and ignore.
- **Priority**: animation sample overrides rank below **explicit** external parameters and above DOM declarations (see §2.3, §2.5). A params chrome that only shows `:root` defaults must not block this animation while unpinned.
- **Host effect**: after sampling into the parameter override, the host **must trigger a full geometry evaluation** (parameter sweeps / size coupling).
- **Params chrome (recommended)**: for properties driven by this element, show the live sample and mark them as animation-driven; a user edit counts as pinning an external override (clearable).

### 10.3 `<s3dx:animateTransform>` (transform animation)

- Direct child of the **transformed node**; that node must be allowed to carry `s3dx:transform` (a 3D-related `<g>`, or an `s3dx:*` assembly/primitive container).
- **Attributes**:
  - `attributeName`: fixed to `transform` (SMIL convention); semantics point at **`s3dx:transform`**, not SVG 2D `transform`. When omitted, treat as `transform`; other values warn and ignore the animation.
  - `type` (required): `translate` | `rotate` | `scale`.
  - `from` / `to`: three numbers (space-separated), matching §3.4 TRS components (`rotate` in degrees).
  - Other timing attributes per §10.1.
- **Composition**: at time \(t\), the host builds animation matrix \(M_\mathrm{anim}(t)\) from `type`/`from`/`to`, and composes it with the node’s **already evaluated** authored `s3dx:transform` base matrix \(M_\mathrm{base}\) as \(M = M_\mathrm{anim}\cdot M_\mathrm{base}\) (author transform first, then animation; column-vector convention matches §3.4). Do **not** rewrite the `s3dx:transform` string in the DOM.
- **Host effect**: update scene-instance matrices only; hosts **must not** force a geometry-kernel re-run solely for transform animation.

### 10.4 Static evaluation and hosts without a clock

- `<s3dx:animate>` / `<s3dx:animateTransform>` do **not** participate in the geometry operation graph, booleans, or loop expansion; after parse they must remain in the DOM (official round-trips and optimize keep them intact).
- Hosts that do not implement an animation clock: ignore animation elements and evaluate the static document; do **not** auto-apply `from`. For a static preview pose, authors must write the rest value into parameter declarations or `s3dx:transform`.

```xml
<svg xmlns="http://www.w3.org/2000/svg"
     xmlns:s3dx="urn:s3dx:draft:0.2">
  <style>:root { --H: 100; }</style>
  <s3dx:animate attributeName="--H" from="80" to="160"
                dur="2s" repeat="0"/>
  <!-- … -->
</svg>
```

## 11. `<s3dx:use>`

- Attributes: `href` (required, references a definition target by `id`), `s3dx:transform` (optional, 12-number 3D matrix).
- No `x`/`y`; 3D translation uses `tx/ty/tz` of `s3dx:transform`.
- Used only in 3D context; standard `<use>` is only for 2D content — the two must not be mixed.
- **Reference scope (normative)**: `href` may only reference a **first-level node** in the definition set (`<defs>`), i.e. a direct child of `<defs>` that has an `id`. Nested descendants are not allowed; referencing the **parent of the `<s3dx:use>` itself** is also not allowed. If either constraint is violated, the reference is invalid: **ignore** that `<s3dx:use>` node **and warn**. Cross-document recipe references use `<s3dx:svg3dx>` (§3.2.7); this element’s `href` MUST NOT be extended to external files.
- If `<s3dx:use>` references a pure-2D `<g>` (only 2D elements): skip + warning.
- Transform accumulation: referenced group’s own `s3dx:transform` → `<s3dx:use>`’s `s3dx:transform` → parent `s3dx:transform`.

## 12. Evaluation model

### 12.1 Stage order

1. Parse the document tree
2. Build parameter scopes
3. Resolve external parameters
4. Apply animation sample overrides (if the host implements the §10 clock; otherwise skip); nested child documents share this clock (§10.1)
5. Expand `loop-*` (evaluate `loop-range` parameters)
6. Evaluate `test` on `s3dx:if` / `s3dx:if-not` (each expanded copy judged independently)
7. Evaluate expressions (primitive attributes, `s3dx:transform`, etc.)
8. Build the geometry operation graph (including `<s3dx:svg3dx>` reference nodes; load/parse child recipes per session cache, see §3.2.7)
9. Kernel evaluation → geometry set
10. Filter/render by `<s3dx:model>` `mode`, materials / `fill`, and child `<s3dx:use>`; then composite `s3dx:animateTransform` scene matrices (if the host implements a clock)

Key point: geometry evaluation is an **instantaneous snapshot** given the current parameter map and each node’s authored `s3dx:transform`; results are shared across models. The evaluation stage processes parameters, control flow, and geometry primitives; `<s3dx:model>` and the material library apply at render time; SVG `<metadata>` and foreign-namespace payloads remain in the DOM for hosts (§9). Parameter animation triggers full re-evaluation via overrides; transform animation only updates scene matrices (§10). `<s3dx:svg3dx>` is a reference node in the parent operation graph that does not expand internal child nodes; child geometry is supplied via sidecar / cache for rendering and booleans.

### 12.2 Error handling

- Evaluation-error scope: expression syntax errors, undefined parameter references, type mismatches, `loop-range` parameters that are not numeric after evaluation.
- Handling: skip the failing element and its subtree; record a warning. Warning form is host-defined; this specification does not bind one.
- Document-level fatal errors (ill-formed XML, missing root): follow existing XML/SVG rules; outside this format’s “skip” scope.
- “Skip + warning” is the recommended behavior; implementations may choose stricter error modes, but that is not a compliance requirement.

### 12.3 Determinism and precision

- The same file evaluated on different kernels: topological equivalence is the kernel’s responsibility; this format does not specify numeric precision.
- Definitions in `<defs>` not reachable from any `<s3dx:model>` instantiation chain are not evaluated.

## 13. Appendix

### 13.1 Open items

1. Beyond the core primitives (see §3.2), still open:
   - Whether `path` gains spline / helix child segments (`spline` / `helix`).
   - (Settled) `arc form="three"` three-point arcs; semicircle via `three` or `angles`; full circle via `angles` only; no separate `s3dx:circle`; `ends` major arcs use `major`.
   - Compliance level for `A`/`C`/`Q` in `<path d>` inside `section`.
   - Whether multi-section-along-path `sweep` (IFC SectionedSolid) enters the core (varying section on a bent centerline is already covered by `loft` + path).
   - Whether sector-torus sweep start orientation gains `refDir`.
   - Whether open `revolve` profiles produce a shell or auto-cap.
   - Whether `loft` supports pointed sections (apex instead of `section`).
   - Whether Fillet / Chamfer / Shell “feature modifiers” enter as optional operators (SolidWorks has them; STEP/IFC exchange less often as parametric recipes).
2. Whether the display `mode` set is enough (need `points`, `shaded-edges`, curve-specific `wire`, etc.).
3. File extensions: a recipe uses `.svg` or `.svg3dx`; a distribution package uses only `.svg3dxz` (ZIP, entry `main.svg3dx`, see §0 and §3.3).
4. Final form of the formal-release namespace URI.
5. Whether arbitrary vector parameters also get component splitting (loop vectors are `--loop-value-x` / `-y` / `-z`) [TBD].
6. Whether animation expands toward fuller SMIL alignment (`values` / `keyTimes`, event `begin`, `animateMotion`, etc.) [TBD].
7. Whether image textures may be embedded (`data:` / inline in the body) — this draft forbids embedding; reopening it requires a separate revision.

### 13.2 Samples

| File | Content |
|---|---|
| [draft-0.2-locator-groups.svg3dx](../samples/draft-0.2/draft-0.2-locator-groups.svg3dx) | `role="locator"` + `s3dx:transform` for subtree placement |
| [draft-0.2-animate-param.svg3dx](../samples/draft-0.2/draft-0.2-animate-param.svg3dx) | `s3dx:animate` driving `--H` |
| [draft-0.2-animate-transform.svg3dx](../samples/draft-0.2/draft-0.2-animate-transform.svg3dx) | `s3dx:animateTransform` rotating a mechanism arm |
| [draft-0.2-math-expr.svg3dx](../samples/draft-0.2/draft-0.2-math-expr.svg3dx) | Math functions: `sin` / `cos` bolt circle, `min` / `clamp` |
| [draft-0.2-example.svg3dx](../samples/draft-0.2/draft-0.2-example.svg3dx) | Parameters, booleans, conditionals, `loop-*`, multi-model, 2D annotation |
| [draft-0.2-line.svg3dx](../samples/draft-0.2/draft-0.2-line.svg3dx) | `s3dx:line`: `length` (local +X / transform) and `ends` (from/to) |
| [draft-0.2-arc.svg3dx](../samples/draft-0.2/draft-0.2-arc.svg3dx) | `s3dx:arc`: `angles` (incl. semi/full), `ends` (minor/`major`), `three` (from/mid/to) |
| [draft-0.2-path.svg3dx](../samples/draft-0.2/draft-0.2-path.svg3dx) | `s3dx:path` (`points` and `line`/`arc` segments) |
| [draft-0.2-curves.svg3dx](../samples/draft-0.2/draft-0.2-curves.svg3dx) | Curves + `pipe` along a curve |
| [draft-0.2-extrude.svg3dx](../samples/draft-0.2/draft-0.2-extrude.svg3dx) / [revolve](../samples/draft-0.2/draft-0.2-revolve.svg3dx) / [loft](../samples/draft-0.2/draft-0.2-loft.svg3dx) / [loft-path](../samples/draft-0.2/draft-0.2-loft-path.svg3dx) / [sweep](../samples/draft-0.2/draft-0.2-sweep.svg3dx) / [pipe](../samples/draft-0.2/draft-0.2-pipe.svg3dx) | `section` + pose / composite trajectory / loft centerline |
| [draft-0.2-section-holes.svg3dx](../samples/draft-0.2/draft-0.2-section-holes.svg3dx) | Section holes: path subpaths + `fill-rule`; extruded plate, loft tunnel, standalone planar face with hole |
| [draft-0.2-materials.svg3dx](../samples/draft-0.2/draft-0.2-materials.svg3dx) | Built-in presets: boxes on top row, spheres below |
| [draft-0.2-materials-custom.svg3dx](../samples/draft-0.2/draft-0.2-materials-custom.svg3dx) | Custom `<s3dx:materials>` + box |
| [draft-0.2-materials-pbr.svg3dx](../samples/draft-0.2/draft-0.2-materials-pbr.svg3dx) | Extended PBR scalars: transmission glass, clearcoat, emissive |
| [draft-0.2-function-textures.svg3dx](../samples/draft-0.2/draft-0.2-function-textures.svg3dx) | Function textures: `noise` / `checker` / `stripes` → roughness / color |
| [draft-0.2-texture-channels.svg3dx](../samples/draft-0.2/draft-0.2-texture-channels.svg3dx) | `gradient` / `dots` / `constant` / `normal-from-height`; `normalMap` / `emissiveMap` / `metalnessMap` |
| [draft-0.2-materials-maps.svg3dx](../samples/draft-0.2/draft-0.2-materials-maps.svg3dx) | External image sidecars: `colorMap` + `normalMap` + `ormMap` (ambientCG MetalPlates006 under `assets/`) |
| [draft-0.2-materials-maps.svg3dxz](../samples/draft-0.2/draft-0.2-materials-maps.svg3dxz) | Same recipe as a `.svg3dxz` package (`main.svg3dx` + `assets/*.jpg`) |
| [draft-0.2-color.svg3dx](../samples/draft-0.2/draft-0.2-color.svg3dx) | Element `fill` color (attribute / CSS) |
| [draft-0.2-metadata-oem-nozzle.svg3dx](../samples/draft-0.2/draft-0.2-metadata-oem-nozzle.svg3dx) | SVG `<metadata>` + vendor NS: shell cylinder and side nozzle |
| [draft-0.2-gltf.svg3dx](../samples/draft-0.2/draft-0.2-gltf.svg3dx) | `s3dx:gltf` + Stanford Bunny `.glb` |
| [draft-0.2-gltf-if.svg3dx](../samples/draft-0.2/draft-0.2-gltf-if.svg3dx) | `if` + Bunny LOD variants (`--LOD`) |
| [draft-0.2-gltf.svg3dxz](../samples/draft-0.2/draft-0.2-gltf.svg3dxz) | `.svg3dxz` package: `main.svg3dx` + `assets/bunny.glb` |
| [draft-0.2-gltf-if.svg3dxz](../samples/draft-0.2/draft-0.2-gltf-if.svg3dxz) | `.svg3dxz` package: `main.svg3dx` + Bunny LOD `.glb`s |
| [draft-0.2-nested-svg3dx.svg3dx](../samples/draft-0.2/draft-0.2-nested-svg3dx.svg3dx) | `s3dx:svg3dx` nested recipe (`parts/nested-child.svg3dx`) |
| [draft-0.2-nested-animate.svg3dx](../samples/draft-0.2/draft-0.2-nested-animate.svg3dx) | Nested recipe + parent/child shared animation clock |
| [draft-0.2-nested-svg3dx.svg3dxz](../samples/draft-0.2/draft-0.2-nested-svg3dx.svg3dxz) | Package with sidecar child recipe (not `href`→`.svg3dxz`) |
| Other `draft-0.2-*.svg3dx` | Basic solids, conditionals and loops |

### 13.3 Domain extensions (non-core; not required)

The following names lean toward industry short names or vendor primitives and are **not** in the core compliance set; express them with core constructors.

| Extension | Prefer with core | Notes |
|---|---|---|
| `rectocircle` (square-to-round) | `loft`: rectangle + circle `section` | |
| `ecccone` / PDMS `SNOU` | `loft` of two circles (possibly eccentric) or `cone` | |
| `saddle` (saddle tee) | `cylinder` + boolean | |
| `ellipsehead` / PDMS `DISH` | `revolve` generatrix | |
| `squarering` / PDMS `RTOR` | `sweep` rectangular section + arc/polyline path, or approximate with `torus` | |
| `obliquecylinder` / PDMS `SLCY` | `cylinder` + boolean cut, or `gltf` | |
| `recsection` | `extrude` / `sweep` | |

If extension elements appear: core implementations should skip and warn; opening a general file must not depend on extensions.

### 13.4 Cross-system construction map (non-normative)

Survey scope: STEP ISO 10303-42, IFC 4.x, SolidWorks, AVEVA PDMS/E3D, Smart 3D (similar equipment-primitive approach), Blender, 3ds Max.

| Capability | In svg3dx core? | Notes |
|---|---|---|
| Box / cylinder / cone / sphere / torus / wedge | yes | CSG primitives; present across systems |
| Regular prism | yes (`prism`) | Regular \(n\)-gon base; arbitrary bases use `extrude` |
| Pyramid / frustum | yes (`pyramid`) | IFC Pyramid, PDMS PYRA |
| Pose socket | yes (`<g role="locator">`) | Assembly pose; no solid mesh |
| 3D line / arc | yes (`line` / `arc`) | STEP trimmed circle, IFC TrimmedCurve / ArcIndex, OCC Edge |
| Composite curve / trajectory | yes (`path`) | STEP composite_curve, IFC CompositeCurve / IndexedPolyCurve, OCC Wire |
| Extrude | yes | STEP/IFC/SW/PDMS/Blender/Max |
| Revolve | yes | Same; Blender Spin |
| Loft | yes | SW/OCC/Blender plugins; IFC approximates with sectioned solids |
| Sweep (section + path) | yes | STEP surface_curve_swept, IFC FixedReferenceSwept, SW, Max Sweep |
| Swept disk | yes (`pipe`) | First-class in STEP/IFC; pipe centerline + radius |
| Boolean union/subtract/intersect | yes | STEP CSG, IFC BooleanResult, SW Combine |
| Triangle / indexed mesh | yes (`gltf` references glTF/GLB) | IFC Tessellated, glTF, Blender/Max meshes |
| Half-space | no | Present in IFC; rarely used in generic recipes |
| Boundary / Class-A dual-guide surfaces | no | Advanced SW surfacing; high exchange cost |
| Fillet / Chamfer / Shell | no (TBD) | Feature modifiers; approximate with boolean or `gltf` |
| Tapered extrude | no (TBD) | IFC has subtypes; approximate with `loft` |
| Equipment short names DISH/SNOU/RTOR/SLCY | no | See §13.3; map to constructors |
| Parameter / transform animation (SMIL-shaped subset) | yes (`animate` / `animateTransform`) | See §10; host clock driven |

## 14. Migration

### 14.1 From draft 0.1 to draft 0.2

1. **Namespace URI**: change `xmlns:s3dx` (or equivalent binding) from `urn:s3dx:draft:0.1` to `urn:s3dx:draft:0.2`.
2. **Geometry attributes to rewrite (frame-first)**:
   - Remove `lengthVec` / `widthVec`, solid `bottomCenterPt` / `topCenterPt`, sphere `center`, torus `torusCenterPt` / `normal`, prism `normal`, `origin` / `normal` / `xDir` on sections and construct parents, arc `normal` / `xDir` and `center` in the angles form; express size with semantic dimensions (`length`/`width`/`height`, `diameter`+`height`, `radius`, etc.) and attitude on `s3dx:transform`.
   - Construct sections: author 2D profiles in section-local **XY**; section pose uses only `s3dx:transform`.
3. **0.2 capabilities** (excluding withdrawn point references):
   - Animation subset `<s3dx:animate>` / `<s3dx:animateTransform>` (see §10)
   - CSS Values Level 4 math functions (`min` / `sin` / `clamp`, etc.; see §2.6); draft 0.1 had only `calc` arithmetic
   - Assembly: SVG `<g>` may carry `role`; core reserves `role="locator"` (pose socket; same evaluation as `<g>`, no mesh)
   - Nested recipe `<s3dx:svg3dx>` (see §3.2.7): cross-document reference to another recipe; required `model`; optional `params`; `href` must not target `.svg3dxz`
4. **Withdrawn early-0.2 constructs**: `<s3dx:point>` and `ref(#id)` in point attributes are not conforming 0.2; readers must ignore/warn; official optimize should remove them.
5. **URI change alone is insufficient**: 0.1 documents with legacy vector/point pose attributes must be rewritten per item 2 before evaluation.
6. **Implementation duty**: evaluators must accept both `urn:s3dx:draft:0.1` and `urn:s3dx:draft:0.2`. Warn when a 0.1-URI document still carries withdrawn constructs. Nested child recipes MUST use the same 3D namespace URI as the parent document.
7. **`<s3dx:exp>`**: 0.2 does not use this element. Write expressions on primitive attributes (literals, `var(--*)`, math functions). Ignore `<s3dx:exp>` when reading 0.1 files.
8. **Root attribute `svg3d`**: 0.2 does not use it. 3D semantics are enabled by a known `urn:s3dx:draft:*` namespace on the root. Remove root `svg3d` when upgrading; ignore it on read.
9. **Official optimize**: must keep animation elements and `<s3dx:svg3dx>` intact.

## 15. Amendments

### 15.1 Draft 0.2

- Add nested-recipe element `<s3dx:svg3dx>` (§3.2.7): external recipe reference, required `model`, optional `params`, reference node not expanded, shared animation clock, per-session resource reuse; forbid `href` targeting `.svg3dxz`.
