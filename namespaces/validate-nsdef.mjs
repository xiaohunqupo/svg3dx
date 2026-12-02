#!/usr/bin/env node
/**
 * Shared nsdef validator for local CLI and registry submit.
 *
 * Usage:
 *   node namespaces/validate-nsdef.mjs
 *   node namespaces/validate-nsdef.mjs path/to/file.xml
 *
 * Exit 0 = ok; non-zero = illegal. Import { validateNsdef, validateNsdefFile }.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { DOMParser } from "@xmldom/xmldom";

const NSDEF_NS = "urn:s3dx:nsdef:0.1";
const SVG_NS = "http://www.w3.org/2000/svg";
const S3DX_DRAFT_02 = "urn:s3dx:draft:0.2";
const KNOWN_TYPES = new Set([
  "string",
  "number",
  "boolean",
  "enum",
  "point",
  "vector",
  "matrix12",
  "path",
  "color",
  "href",
]);
const KEYWORDS = new Set([
  "document-metadata",
  "host-metadata",
  "svg",
  "none",
  "*",
]);
const MODEL_MODES = new Set(["solid", "wireframe", "hidden-line"]);

const HERE = path.dirname(fileURLToPath(import.meta.url));

/** @typedef {{ severity: "error" | "warning"; message: string; path?: string }} Issue */

/**
 * @param {string} xml
 * @param {{ filePath?: string; catalog?: object | null; expectUri?: string }} [opts]
 * @returns {{ ok: boolean; issues: Issue[]; nsdef?: object }}
 */
export function validateNsdef(xml, opts = {}) {
  const issues = /** @type {Issue[]} */ ([]);
  const filePath = opts.filePath ?? "<memory>";

  const doc = new DOMParser({
    onError(level, msg) {
      if (level === "warning") return;
      issues.push({
        severity: "error",
        message: `XML ${level}: ${msg}`,
        path: filePath,
      });
    },
  }).parseFromString(xml, "application/xml");

  if (issues.some((i) => i.severity === "error")) {
    return { ok: false, issues };
  }

  const root = doc.documentElement;
  if (!root || localName(root) !== "nsdef") {
    issues.push({
      severity: "error",
      message: "root element must be <nsdef>",
      path: filePath,
    });
    return { ok: false, issues };
  }

  const nsUri = attr(root, "uri");
  const prefix = attr(root, "prefix");
  if (!nsUri) {
    issues.push({ severity: "error", message: "nsdef/@uri required", path: filePath });
  }
  if (!prefix) {
    issues.push({
      severity: "error",
      message: "nsdef/@prefix required",
      path: filePath,
    });
  }
  if (opts.expectUri && nsUri && nsUri !== opts.expectUri) {
    issues.push({
      severity: "error",
      message: `expected uri ${opts.expectUri}, got ${nsUri}`,
      path: filePath,
    });
  }

  /** @type {Map<string, { parents: string[] }>} */
  const parentSets = new Map();
  /** @type {Map<string, object>} */
  const shared = new Map();
  /** @type {Map<string, object>} */
  const elements = new Map();

  for (const el of children(root, "parent-set")) {
    const name = attr(el, "name");
    if (!name) {
      issues.push({
        severity: "error",
        message: "parent-set/@name required",
        path: filePath,
      });
      continue;
    }
    if (parentSets.has(name)) {
      issues.push({
        severity: "error",
        message: `duplicate parent-set "${name}"`,
        path: filePath,
      });
    }
    parentSets.set(name, { parents: splitTokens(attr(el, "parents")) });
  }

  for (const el of children(root, "shared")) {
    const name = attr(el, "name");
    if (!name) {
      issues.push({
        severity: "error",
        message: "shared/@name required",
        path: filePath,
      });
      continue;
    }
    shared.set(name, { name, attrs: parseAttrs(el, issues, filePath, `shared:${name}`) });
  }

  for (const el of children(root, "element")) {
    const name = attr(el, "name");
    if (!name) {
      issues.push({
        severity: "error",
        message: "element/@name required",
        path: filePath,
      });
      continue;
    }
    if (elements.has(name)) {
      issues.push({
        severity: "error",
        message: `duplicate element "${name}"`,
        path: filePath,
      });
    }
    const mount = splitTokens(attr(el, "mount"));
    const defaultChildren = splitTokens(attr(el, "children") || "none");
    const extendsName = attr(el, "extends");
    const ownAttrs = parseAttrs(el, issues, filePath, `element:${name}`);
    const conditional = [];
    for (const ch of children(el, "children")) {
      const whenAttr = attr(ch, "when-attr");
      const whenValue = attr(ch, "when-value");
      const list = splitTokens(textContent(ch));
      if (!whenAttr || whenValue === "") {
        issues.push({
          severity: "error",
          message: `element "${name}": <children> override needs when-attr and when-value`,
          path: filePath,
        });
        continue;
      }
      conditional.push({ whenAttr, whenValue, children: list });
    }
    elements.set(name, {
      name,
      mount,
      defaultChildren,
      extends: extendsName,
      attrs: ownAttrs,
      conditional,
    });
  }

  const prefixMap = new Map([
    ["svg", SVG_NS],
    ["s3dx", S3DX_DRAFT_02],
    [prefix, nsUri],
  ]);

  const expandMount = (tokens) => {
    const out = new Set();
    for (const t of tokens) {
      if (t.startsWith("#")) {
        const set = parentSets.get(t.slice(1));
        if (!set) {
          issues.push({
            severity: "error",
            message: `unknown parent-set ${t}`,
            path: filePath,
          });
          continue;
        }
        for (const p of set.parents) out.add(p);
      } else {
        out.add(t);
      }
    }
    return out;
  };

  const resolveAttrList = (el) => {
    /** @type {Map<string, object>} */
    const map = new Map();
    if (el.extends) {
      const sh = shared.get(el.extends);
      if (!sh) {
        issues.push({
          severity: "error",
          message: `element "${el.name}" extends unknown shared "${el.extends}"`,
          path: filePath,
        });
      } else {
        for (const a of sh.attrs) map.set(a.name, a);
      }
    }
    for (const a of el.attrs) map.set(a.name, a);
    return map;
  };

  // Per-element checks
  for (const el of elements.values()) {
    const attrMap = resolveAttrList(el);
    expandMount(el.mount);

    for (const tok of el.defaultChildren) {
      checkChildToken(tok, el.name, "default children", prefixMap, elements, issues, filePath);
    }
    for (const block of el.conditional) {
      const a = attrMap.get(block.whenAttr);
      if (!a) {
        issues.push({
          severity: "error",
          message: `element "${el.name}": when-attr "${block.whenAttr}" is not a declared attr`,
          path: filePath,
        });
      } else if (a.type === "enum" && a.enumValues?.length) {
        if (!a.enumValues.includes(block.whenValue)) {
          issues.push({
            severity: "error",
            message: `element "${el.name}": when-value "${block.whenValue}" not in enum of ${block.whenAttr}`,
            path: filePath,
          });
        }
      }
      for (const tok of block.children) {
        checkChildToken(
          tok,
          el.name,
          `children when ${block.whenAttr}=${block.whenValue}`,
          prefixMap,
          elements,
          issues,
          filePath
        );
      }
    }

    for (const a of attrMap.values()) {
      if (!KNOWN_TYPES.has(a.type)) {
        issues.push({
          severity: "error",
          message: `element "${el.name}" attr "${a.name}": unknown type "${a.type}"`,
          path: filePath,
        });
      }
      if (a.type === "enum" && (!a.enumValues || a.enumValues.length === 0)) {
        issues.push({
          severity: "error",
          message: `element "${el.name}" attr "${a.name}": enum type needs enum=`,
          path: filePath,
        });
      }
      if (a.defaultValue != null && a.defaultValue !== "") {
        if (a.type === "enum") {
          if (!a.enumValues?.includes(a.defaultValue)) {
            issues.push({
              severity: "error",
              message: `element "${el.name}" attr "${a.name}": default "${a.defaultValue}" not in enum`,
              path: filePath,
            });
          }
        } else if (a.type === "boolean") {
          if (!/^(true|false|1|0)$/i.test(a.defaultValue)) {
            issues.push({
              severity: "error",
              message: `element "${el.name}" attr "${a.name}": boolean default must be true/false (or 1/0)`,
              path: filePath,
            });
          }
        }
      }
      if (a.enumDisplays?.length) {
        if (a.type !== "enum") {
          issues.push({
            severity: "error",
            message: `element "${el.name}" attr "${a.name}": enum-display only valid for type=enum`,
            path: filePath,
          });
        } else if (a.enumDisplays.length !== (a.enumValues?.length ?? 0)) {
          issues.push({
            severity: "error",
            message: `element "${el.name}" attr "${a.name}": enum-display length must match enum`,
            path: filePath,
          });
        }
      }
      if (a.enumDisplaysZh?.length) {
        if (a.type !== "enum") {
          issues.push({
            severity: "error",
            message: `element "${el.name}" attr "${a.name}": enum-display-zh only valid for type=enum`,
            path: filePath,
          });
        } else if (a.enumDisplaysZh.length !== (a.enumValues?.length ?? 0)) {
          issues.push({
            severity: "error",
            message: `element "${el.name}" attr "${a.name}": enum-display-zh length must match enum`,
            path: filePath,
          });
        }
      }
      // Prefixed attr names (e.g. s3dx:transform)
      if (a.name.includes(":")) {
        const p = a.name.split(":")[0];
        if (!prefixMap.has(p)) {
          issues.push({
            severity: "error",
            message: `element "${el.name}" attr "${a.name}": unknown prefix "${p}"`,
            path: filePath,
          });
        }
      }
    }
  }

  // mount ∩ children bilateral (local structural elements only).
  // Animations are mount-only — never required in parent @children.
  for (const child of elements.values()) {
    if (isAnimationElement(child.name)) continue;
    const mounts = expandMount(child.mount);
    for (const parentTok of mounts) {
      if (KEYWORDS.has(parentTok) || parentTok.includes(":")) {
        // host tokens / foreign — skip bilateral element lookup
        continue;
      }
      const parent = elements.get(parentTok);
      if (!parent) {
        issues.push({
          severity: "error",
          message: `element "${child.name}" mount lists unknown parent "${parentTok}"`,
          path: filePath,
        });
        continue;
      }
      if (!parentAllowsChild(parent, child.name, expandMount)) {
        issues.push({
          severity: "error",
          message: `mount∩children: "${child.name}" mounts under "${parentTok}" but parent effective children do not allow it (check default + conditional children, or children="*")`,
          path: filePath,
        });
      }
    }
  }

  // Structure contracts (template / require / allow)
  /** @type {object[]} */
  const templates = [];
  const templateNames = new Set();
  for (const tplEl of children(root, "template")) {
    const name = attr(tplEl, "name");
    if (!name) {
      issues.push({
        severity: "error",
        message: "template/@name required",
        path: filePath,
      });
      continue;
    }
    if (templateNames.has(name)) {
      issues.push({
        severity: "error",
        message: `duplicate template "${name}"`,
        path: filePath,
      });
    }
    templateNames.add(name);
    const requires = [];
    for (const reqEl of children(tplEl, "require")) {
      requires.push(
        parseRequire(
          reqEl,
          `template "${name}"`,
          prefix,
          prefixMap,
          elements,
          issues,
          filePath
        )
      );
    }
    if (requires.length === 0) {
      issues.push({
        severity: "warning",
        message: `template "${name}" has no <require>`,
        path: filePath,
      });
    }
    templates.push({
      name,
      title: attr(tplEl, "title") || undefined,
      titleZh: attr(tplEl, "title-zh") || undefined,
      requires,
    });
  }

  // Cross-check model <use href="#id"> against require/@id somewhere in this file.
  const requiredIds = new Set();
  const collectIds = (reqs) => {
    for (const r of reqs) {
      if (r.id) requiredIds.add(r.id);
      collectIds(r.children ?? []);
    }
  };
  for (const tpl of templates) collectIds(tpl.requires);
  const checkUses = (reqs, tplName) => {
    for (const r of reqs) {
      for (const target of r.uses ?? []) {
        if (!requiredIds.has(target)) {
          issues.push({
            severity: "warning",
            message: `template "${tplName}": use "#${target}" has no matching require/@id in this nsdef`,
            path: filePath,
          });
        }
      }
      checkUses(r.children ?? [], tplName);
    }
  };
  for (const tpl of templates) checkUses(tpl.requires, tpl.name);

  // Catalog pairing (core 0.2)
  if (opts.catalog && nsUri === opts.catalog.uri) {
    const catalogEls = new Set(opts.catalog.elements ?? []);
    for (const name of catalogEls) {
      if (!elements.has(name)) {
        issues.push({
          severity: "error",
          message: `catalog element "${name}" missing from nsdef`,
          path: filePath,
        });
      }
    }
    for (const name of elements.keys()) {
      if (!catalogEls.has(name)) {
        issues.push({
          severity: "error",
          message: `nsdef element "${name}" not listed in core catalog`,
          path: filePath,
        });
      }
    }
    const enums = opts.catalog.enums ?? {};
    for (const [key, values] of Object.entries(enums)) {
      const [elName, attrName] = key.split(".");
      const el = elements.get(elName);
      if (!el) continue;
      const attrMap = resolveAttrList(el);
      const a = attrMap.get(attrName);
      if (!a) {
        issues.push({
          severity: "error",
          message: `catalog enum ${key}: attr missing`,
          path: filePath,
        });
        continue;
      }
      const got = new Set(a.enumValues ?? []);
      for (const v of values) {
        if (!got.has(v)) {
          issues.push({
            severity: "error",
            message: `catalog enum ${key}: missing value "${v}"`,
            path: filePath,
          });
        }
      }
    }
  }

  const ok = !issues.some((i) => i.severity === "error");
  return {
    ok,
    issues,
    nsdef: {
      uri: nsUri,
      prefix,
      parentSets: Object.fromEntries(parentSets),
      elements: Object.fromEntries(elements),
      shared: Object.fromEntries(shared),
      templates,
    },
  };
}

/**
 * @param {Element} el
 * @param {string} ctx
 * @param {string} prefix
 * @param {Map<string, string>} prefixMap
 * @param {Map<string, object>} elements
 * @param {Issue[]} issues
 * @param {string} filePath
 */
function parseRequire(el, ctx, prefix, prefixMap, elements, issues, filePath) {
  const kind = attr(el, "kind");
  const id = attr(el, "id") || undefined;
  const idPattern = attr(el, "id-pattern") || undefined;
  const role = attr(el, "role") || undefined;
  const host = attr(el, "host") || undefined;
  const mode = attr(el, "mode") || undefined;
  const active = attr(el, "active") || undefined;
  const minRaw = attr(el, "min");
  const maxRaw = attr(el, "max");

  if (!kind) {
    issues.push({
      severity: "error",
      message: `${ctx}: require/@kind required`,
      path: filePath,
    });
  } else {
    checkKindToken(kind, ctx, prefixMap, issues, filePath);
  }

  if (id && idPattern) {
    issues.push({
      severity: "error",
      message: `${ctx}: require cannot combine @id and @id-pattern`,
      path: filePath,
    });
  }
  if (!id && !idPattern && !role) {
    issues.push({
      severity: "warning",
      message: `${ctx}: require has neither @id, @id-pattern, nor @role`,
      path: filePath,
    });
  }
  if (idPattern && !isValidIdPattern(idPattern)) {
    issues.push({
      severity: "error",
      message: `${ctx}: invalid id-pattern "${idPattern}" (use * as wildcard)`,
      path: filePath,
    });
  }

  if (host) {
    checkKindToken(host, `${ctx} host`, prefixMap, issues, filePath);
  }

  const isModel = kind === "s3dx:model" || kind === "model";
  if (mode) {
    if (!isModel) {
      issues.push({
        severity: "error",
        message: `${ctx}: @mode only allowed on s3dx:model`,
        path: filePath,
      });
    } else if (!MODEL_MODES.has(mode)) {
      issues.push({
        severity: "error",
        message: `${ctx}: unknown model mode "${mode}"`,
        path: filePath,
      });
    }
  }
  if (active) {
    if (!isModel) {
      issues.push({
        severity: "error",
        message: `${ctx}: @active only allowed on s3dx:model`,
        path: filePath,
      });
    } else if (!/^(true|false|1|0)$/i.test(active)) {
      issues.push({
        severity: "error",
        message: `${ctx}: @active must be true/false (or 1/0)`,
        path: filePath,
      });
    }
  }

  let min = 1;
  if (minRaw !== "") {
    const n = Number(minRaw);
    if (!Number.isInteger(n) || n < 0) {
      issues.push({
        severity: "error",
        message: `${ctx}: require/@min must be a non-negative integer`,
        path: filePath,
      });
    } else {
      min = n;
    }
  }
  /** @type {number | null} */
  let max = null;
  if (maxRaw !== "" && maxRaw !== "*") {
    const n = Number(maxRaw);
    if (!Number.isInteger(n) || n < 0) {
      issues.push({
        severity: "error",
        message: `${ctx}: require/@max must be a non-negative integer or *`,
        path: filePath,
      });
    } else {
      max = n;
    }
  }
  if (max != null && max < min) {
    issues.push({
      severity: "error",
      message: `${ctx}: require/@max (${max}) < @min (${min})`,
      path: filePath,
    });
  }

  /** @type {string[]} */
  const uses = [];
  for (const useEl of children(el, "use")) {
    const href = attr(useEl, "href");
    if (!href) {
      issues.push({
        severity: "error",
        message: `${ctx}: use/@href required`,
        path: filePath,
      });
      continue;
    }
    if (!href.startsWith("#") || href.length < 2) {
      issues.push({
        severity: "error",
        message: `${ctx}: use/@href must be "#id"`,
        path: filePath,
      });
      continue;
    }
    uses.push(href.slice(1));
  }
  if (uses.length && !isModel) {
    issues.push({
      severity: "warning",
      message: `${ctx}: <use> is intended under s3dx:model`,
      path: filePath,
    });
  }

  /** @type {{ metadata?: string[]; geometry?: string[] }[]} */
  const allow = [];
  for (const allowEl of children(el, "allow")) {
    const metadata = splitTokens(attr(allowEl, "metadata"));
    const geometry = splitTokens(attr(allowEl, "geometry"));
    if (!metadata.length && !geometry.length) {
      issues.push({
        severity: "error",
        message: `${ctx}: allow needs @metadata and/or @geometry`,
        path: filePath,
      });
      continue;
    }
    for (const tok of metadata) {
      checkMetadataAllow(tok, ctx, prefix, elements, issues, filePath);
    }
    for (const tok of geometry) {
      checkGeometryAllow(tok, ctx, prefixMap, issues, filePath);
    }
    allow.push({
      ...(metadata.length ? { metadata } : {}),
      ...(geometry.length ? { geometry } : {}),
    });
  }

  const nested = [];
  for (const child of children(el, "require")) {
    nested.push(
      parseRequire(child, ctx, prefix, prefixMap, elements, issues, filePath)
    );
  }

  return {
    kind,
    id,
    idPattern,
    role,
    host,
    mode,
    active,
    min,
    max,
    uses,
    allow,
    children: nested,
  };
}

/**
 * @param {string} kind
 * @param {string} ctx
 * @param {Map<string, string>} prefixMap
 * @param {Issue[]} issues
 * @param {string} filePath
 */
function checkKindToken(kind, ctx, prefixMap, issues, filePath) {
  if (KEYWORDS.has(kind) && kind !== "svg") return;
  if (kind.includes(":")) {
    const p = kind.split(":")[0];
    if (!prefixMap.has(p)) {
      issues.push({
        severity: "error",
        message: `${ctx}: unknown prefix in kind "${kind}"`,
        path: filePath,
      });
    }
    return;
  }
  // bare local names are not structure kinds — prefer svg:/s3dx:
  issues.push({
    severity: "warning",
    message: `${ctx}: prefer prefixed kind (got "${kind}")`,
    path: filePath,
  });
}

/**
 * @param {string} tok
 * @param {string} ctx
 * @param {string} prefix
 * @param {Map<string, object>} elements
 * @param {Issue[]} issues
 * @param {string} filePath
 */
function checkMetadataAllow(tok, ctx, prefix, elements, issues, filePath) {
  if (tok.includes(":")) {
    const [p, local] = tok.split(":", 2);
    if (p !== prefix) {
      issues.push({
        severity: "error",
        message: `${ctx}: allow metadata "${tok}" must use this nsdef prefix "${prefix}" or be unprefixed`,
        path: filePath,
      });
      return;
    }
    if (!elements.has(local)) {
      issues.push({
        severity: "error",
        message: `${ctx}: allow metadata "${tok}" unknown element`,
        path: filePath,
      });
    }
    return;
  }
  if (!elements.has(tok)) {
    issues.push({
      severity: "error",
      message: `${ctx}: allow metadata "${tok}" unknown element`,
      path: filePath,
    });
  }
}

/**
 * Geometry allowlist: core/SVG tokens only (no vendor-evaluated geometry).
 * @param {string} tok
 * @param {string} ctx
 * @param {Map<string, string>} prefixMap
 * @param {Issue[]} issues
 * @param {string} filePath
 */
function checkGeometryAllow(tok, ctx, prefixMap, issues, filePath) {
  if (!tok.includes(":")) {
    issues.push({
      severity: "error",
      message: `${ctx}: allow geometry "${tok}" must be prefixed (s3dx:* or svg:*)`,
      path: filePath,
    });
    return;
  }
  const p = tok.split(":")[0];
  if (p !== "s3dx" && p !== "svg") {
    issues.push({
      severity: "error",
      message: `${ctx}: allow geometry "${tok}" must be s3dx:* or svg:* (no vendor geometry kinds)`,
      path: filePath,
    });
    return;
  }
  if (!prefixMap.has(p)) {
    issues.push({
      severity: "error",
      message: `${ctx}: unknown prefix in geometry "${tok}"`,
      path: filePath,
    });
  }
}

/** @param {string} pattern */
function isValidIdPattern(pattern) {
  if (!pattern) return false;
  // Only * as wildcard; rest must be id-safe-ish
  return /^[A-Za-z0-9_.:\-]*\*?[A-Za-z0-9_.:\-]*$/.test(pattern);
}

function isAnimationElement(name) {
  return name === "animate" || name === "animateTransform";
}

function parentAllowsChild(parent, childName, expandMount) {
  const lists = [parent.defaultChildren];
  for (const block of parent.conditional) lists.push(block.children);
  // Also consider union of all conditional lists for bilateral "can ever mount"
  // Plan: bilateral means parent's effective children — for validation we require
  // that *some* effective configuration allows the child (default or a when-block).
  for (const list of lists) {
    if (listIncludes(list, childName, parent, expandMount)) return true;
  }
  return false;
}

function listIncludes(list, childName, parent, expandMount) {
  if (list.includes("*")) {
    // * means elements whose mount includes this parent — checked from child side
    return true;
  }
  if (list.includes("none") && list.length === 1) return false;
  return list.includes(childName);
}

function checkChildToken(tok, elName, where, prefixMap, elements, issues, filePath) {
  if (tok === "none" || tok === "*") return;
  if (tok.startsWith("#")) {
    issues.push({
      severity: "error",
      message: `element "${elName}" ${where}: children must not reference parent-set (${tok})`,
      path: filePath,
    });
    return;
  }
  if (tok.includes(":")) {
    const p = tok.split(":")[0];
    if (!prefixMap.has(p)) {
      issues.push({
        severity: "error",
        message: `element "${elName}" ${where}: unknown prefix in "${tok}"`,
        path: filePath,
      });
    }
    if (p === prefixMap.get(prefixMap.keys().next().value) /* noop */) {
      /* keep */
    }
    // Bare path forbidden for section — callers use svg:path
    if (tok === "path") {
      /* local path is ok as s3dx:path */
    }
    return;
  }
  if (KEYWORDS.has(tok)) return;
  if (!elements.has(tok)) {
    issues.push({
      severity: "error",
      message: `element "${elName}" ${where}: unknown child "${tok}"`,
      path: filePath,
    });
  }
}

function parseAttrs(el, issues, filePath, ctx) {
  const out = [];
  for (const a of children(el, "attr")) {
    const name = attr(a, "name");
    const type = attr(a, "type") || "string";
    const use = attr(a, "use") || "optional";
    const enumValues = splitTokens(attr(a, "enum"));
    const enumDisplays = splitTokens(attr(a, "enum-display"));
    const enumDisplaysZh = splitTokens(attr(a, "enum-display-zh"));
    if (!name) {
      issues.push({
        severity: "error",
        message: `${ctx}: attr/@name required`,
        path: filePath,
      });
      continue;
    }
    const defaultValue = attr(a, "default") || undefined;
    const description = attr(a, "description") || undefined;
    const descriptionZh = attr(a, "description-zh") || undefined;
    out.push({
      name,
      type,
      use,
      enumValues,
      enumDisplays: enumDisplays.length ? enumDisplays : undefined,
      enumDisplaysZh: enumDisplaysZh.length ? enumDisplaysZh : undefined,
      defaultValue,
      title: attr(a, "title") || undefined,
      titleZh: attr(a, "title-zh") || undefined,
      description,
      descriptionZh,
    });
  }
  return out;
}

function children(parent, name) {
  const out = [];
  for (let n = parent.firstChild; n; n = n.nextSibling) {
    if (n.nodeType === 1 && localName(n) === name) out.push(n);
  }
  return out;
}

function localName(el) {
  return el.localName || el.nodeName?.replace(/^.*:/, "") || "";
}

function attr(el, name) {
  if (!el?.getAttribute) return "";
  const v = el.getAttribute(name);
  return v == null ? "" : String(v).trim();
}

function textContent(el) {
  return (el.textContent || "").trim();
}

function splitTokens(s) {
  if (!s) return [];
  return String(s)
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * @param {string} filePath
 * @param {{ catalogPath?: string }} [opts]
 */
export function validateNsdefFile(filePath, opts = {}) {
  const xml = fs.readFileSync(filePath, "utf8");
  let catalog = null;
  const base = path.basename(filePath);
  if (base === "svg3dx.draft.0.2.xml") {
    const catalogPath =
      opts.catalogPath ?? path.join(HERE, "core-0.2-catalog.json");
    catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
  }
  return validateNsdef(xml, {
    filePath,
    catalog,
    expectUri: catalog?.uri,
  });
}

function defaultTargets() {
  return [
    path.join(HERE, "svg3dx", "svg3dx.draft.0.2.xml"),
    path.join(HERE, "acme", "acme.equipment.1.0.xml"),
  ];
}

function main(argv) {
  const args = argv.slice(2);
  const targets = args.length ? args.map((p) => path.resolve(p)) : defaultTargets();
  let failed = false;
  for (const file of targets) {
    if (!fs.existsSync(file)) {
      console.error(`FAIL ${file}: not found`);
      failed = true;
      continue;
    }
    const result = validateNsdefFile(file);
    for (const issue of result.issues) {
      const tag = issue.severity === "error" ? "ERROR" : "WARN";
      console.error(`${tag} ${file}: ${issue.message}`);
    }
    if (result.ok) {
      console.log(`OK ${file}`);
    } else {
      failed = true;
      console.error(`FAIL ${file}`);
    }
  }
  process.exit(failed ? 1 : 0);
}

const isMain =
  process.argv[1] &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isMain) {
  main(process.argv);
}
