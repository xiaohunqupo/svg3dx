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

Common `<attr>` fields: `name`, `type`, `use`, optional `title` / `title-zh`, `description` / `description-zh`, `default`, and for enums `enum` / `enum-display` / `enum-display-zh`.

### `default`

Optional `default="…"` on `<attr>` is a literal string — same spelling as would appear in the document (including `enum` tokens or expression text for `number` / `point` / …). Meaning depends on `use`:

| `use` | `default` meaning |
|-------|-------------------|
| `required` | **Recommended insert / placeholder only.** Documents must still write the attribute. Hosts must not treat omission as this value (missing required size attrs → skip drawing). |
| `optional` | **When-omitted evaluator value.** Omitting the attribute is valid; hosts evaluate with `default`. |

Rules:

- If `type="enum"`, `default` must be one of the `enum` tokens.
- If `type="boolean"`, `default` must be `true` / `false` (or `1` / `0`).
- Studio insert writes every **required** attr (using `default` when present, else a type stub). Optional attrs equal to `default` may be omitted from the written XML.
- Required attrs without `default` still get type-based stubs on insert.

### Enum values and display labels

`enum` holds the **stored** tokens (space-separated). Optional parallel labels for hosts/UI:

| Attribute | Meaning |
|-----------|---------|
| `enum` | Canonical values written in the document |
| `enum-display` | English labels, same token count as `enum` |
| `enum-display-zh` | Chinese labels, same token count as `enum` |

Authoritative example (`nozzle` / `facing`, including `default`): [`acme/acme.equipment.1.0.xml`](acme/acme.equipment.1.0.xml).

Labels are space-separated like `enum` (no spaces inside a label; use hyphens if needed). Document persistence still uses the `enum` token (e.g. `facing="RF"`). If a display attr is present, its length must match `enum`.

### Host expression evaluation (metadata)

Geometry evaluation does **not** compute foreign-namespace / `<metadata>` attributes. Hosts that need a live numeric view call the implementation’s generic resolve API (e.g. session `resolveAttr`) with the document-root param scope. Whether to call it depends on nsdef `type`:

| `type` | Host may resolve as §2.6 expression |
|--------|--------------------------------------|
| `number`, `point`, `vector`, `matrix12` | Yes (`var` / `calc` / math; `point` may use `ref(#id)`) |
| `string`, `enum`, `boolean`, `path`, `href`, `color` | No — treat as literal (avoids parsing tags like `N1(calc)` as math) |

The authored string stays in the DOM; resolution is a read-time view only.

## Document structure contracts (`template`)

Vendor tables may declare **structure contracts**: required core `s3dx:model` views, `svg:g` roles, and which metadata / geometry may appear under each group. This does **not** add vendor-evaluated geometry — only constrains how core + SVG nodes are arranged.

Authoritative examples (`template` `views` + `assembly`): [`acme/acme.equipment.1.0.xml`](acme/acme.equipment.1.0.xml), aligned with [`samples/draft-0.2/draft-0.2-metadata-oem-nozzle.svg3dx`](../samples/draft-0.2/draft-0.2-metadata-oem-nozzle.svg3dx).

| Construct | Meaning |
|-----------|---------|
| `template/@name` | Contract id (unique in the file) |
| `require/@kind` | Node kind token (`s3dx:model`, `svg:g`, …) — same prefix rules as `mount` |
| `require/@id` | Exact `id` (optional if `id-pattern` / repeating role) |
| `require/@id-pattern` | Glob-like pattern (`nozzle-*`); single `*` = any non-empty run |
| `require/@role` | Semantic role for hosts (menus, scaffolding) |
| `require/@host` | Optional placement hint (`svg:defs`, `svg`, …) |
| `require/@mode` / `@active` | Only for `s3dx:model` (`active` = `true`/`false`) |
| `require/@min` / `@max` | Occurrence bounds (default `min=1`; `max` omit or `*` = unbounded) |
| `use/@href` | Under `s3dx:model`: required `#id` instance targets (should match some `require/@id` in this file) |
| `allow/@metadata` | Space-separated **local** metadata element names from this nsdef |
| `allow/@geometry` | Space-separated core/SVG geometry tokens (`s3dx:cylinder`, …) |

**`allow` semantics**: if a `require` has one or more `<allow>`, hosts should treat listed metadata/geometry as the permit set for that node’s direct content (nested `<require>` targets are separate). If there is **no** `<allow>`, this contract does not constrain that node’s direct children.

Hosts may scaffold or check open documents against templates and drive insert menus by `role`. That document-side check is **host** work; `validate-nsdef` only checks the nsdef shape. Geometry evaluation ignores templates.

## Validation and registry submit

```bash
node namespaces/validate-nsdef.mjs
# or: node namespaces/validate-nsdef.mjs path/to/file.xml
```

Exit code ≠ 0 ⇒ illegal. The same `validateNsdef` / `validateNsdefFile` API is what a registry submit page or API must call before writing under `namespaces/<vendor>/` and updating `registry.xml`.

Checks include: XML shape, resolvable prefixes, `mount`/`children` bilateral consistency, conditional-children legality, known `type` values, `default` / `enum-display*` legality, `template`/`require`/`allow` legality, and (for core 0.2) pairing against `core-0.2-catalog.json`.
