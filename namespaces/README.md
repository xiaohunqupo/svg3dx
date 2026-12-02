# Namespace definitions (`nsdef`)

Machine-readable vocabulary tables under this directory. Draft **0.2** is the exploration track for editor drive and registry validation. Evaluation and semantics remain in `docs/svg3dx-spec-draft-0.2.md`.

## Layout

| Path | Role |
|------|------|
| `registry.xml` | Index by namespace URI → vendor, status, `spec` path, prefix |
| `svg3dx/svg3dx.draft.0.2.xml` | Core `urn:s3dx:draft:0.2` element / attribute catalog |
| `svg3dx/svg3dx.draft.0.1.xml` | Stable 0.1 catalog (not the studio exploration driver) |
| `acme/acme.equipment.1.0.xml` | Sample vendor table |
| `validate-nsdef.mjs` | Shared structural validator (CLI + importable) |
| `core-0.2-catalog.json` | Element / enum checklist for core↔spec pairing |

## `nsdef` root

```xml
<nsdef xmlns="urn:s3dx:nsdef:0.1"
       uri="urn:…" prefix="…" version="…"
       title="…" title-zh="…" status="draft|stable"
       normativeSpec="docs/…">
```

- `uri` / `prefix` identify the vocabulary.
- Unprefixed element / attribute names resolve to this file’s `uri`.

## Name tokens

| Form | Meaning |
|------|---------|
| bare `box` | Local name in this file’s `uri` |
| `svg:g`, `s3dx:path`, `acme:nozzle` | Cross-namespace; prefix must be declared (`svg` = SVG NS, or this file’s `prefix`, or another registered prefix in scope) |
| `#assembly` | `parent-set` reference |
| `document-metadata` | Document-level `<metadata>` payload host |
| `host-metadata` | In-place / element-associated `<metadata>` |
| `svg` | Document root `<svg>` |
| `none` | No structural children |
| `*` | All local elements whose `mount` includes this parent (plus `svg:g` self-nest when parent is `svg:g`) |

`section` children must use `svg:path` (etc.), never a bare `path` (that would mean `s3dx:path`).

## `parent-set`

```xml
<parent-set name="assembly"
            parents="svg:g svg:defs bool-union bool-subtract bool-intersect if if-not loop-points loop-range"/>
```

`mount="#assembly"` expands to that parent list.

## `mount` and `children`

- **`mount`**: space-separated parent tokens (elements, `svg:…`, or `#parent-set`).
- **`children`**: default structural children (`none`, `*`, or tokens). Overridden by conditional `<children>` blocks when present.
- Animations (`animate` / `animateTransform`) are **not** listed in structural `children`. Hosts expose “add animation” by querying those elements’ `mount` only.
- Structural leaves use `children="none"` (no drill into geometry subtree).

### `form` (and similar) conditional children

Default remains `@children` on the element. Override with child elements:

```xml
<element name="path" mount="#assembly sweep pipe" children="none" extends="drawable">
  <attr name="form" type="enum" use="optional" enum="polyline segments"/>
  <children when-attr="form" when-value="segments">line arc</children>
  <children when-attr="form" when-value="polyline">none</children>
</element>
```

Rules:

1. `when-attr` must name an `<attr>` on the same element; `when-value` should appear in that attr’s `enum` when present.
2. If the document’s current attribute value matches a `when-*` block, use that list; otherwise use default `@children`.
3. Missing `form`: validators use default `@children`; editors may infer (e.g. presence of `line`/`arc` → segments) for menus.

### `mount` ∩ `children`

`canMount(child, parent)` holds iff both:

1. After expanding parent’s **effective** children (including form conditions), the list contains `child` — or children is `*` and `child.mount` includes `parent`; and
2. `child.mount` includes `parent` (after `#parent-set` expansion).

### Nested `svg:g` (host token, not an `s3dx` element)

- Do **not** declare `g` as an `<element>` in the core nsdef.
- `#assembly` includes `svg:g` and `svg:defs`.
- Children allowed under `svg:g` = every local element whose `mount` contains `svg:g` or `#assembly`, ∪ nested `svg:g`, ∪ `animate` / `animateTransform` whose `mount` includes `svg:g`.
- Studio parent identity: `{ uri: SVG_NS, local: "g" }` ↔ token `svg:g`.

## Attribute types

`string` | `number` | `boolean` | `enum` | `point` | `vector` | `matrix12` | `path` | `color` | `href`

Editors bind one control family per type (point picker, matrix12 / TRS UI, color, …) — not per primitive kind.

## Validation and registry submit

```bash
node namespaces/validate-nsdef.mjs
# or: node namespaces/validate-nsdef.mjs path/to/file.xml
```

Exit code ≠ 0 ⇒ illegal. The same `validateNsdef` / `validateNsdefFile` API is what a registry submit page or API must call before writing under `namespaces/<vendor>/` and updating `registry.xml`.

Checks include: XML shape, resolvable prefixes, `mount`/`children` bilateral consistency, conditional-children legality, known `type` values, and (for core 0.2) pairing against `core-0.2-catalog.json`.
