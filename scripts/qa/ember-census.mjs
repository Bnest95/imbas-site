// The result-region ember census, measured from authored source.
//
//   node scripts/qa/ember-census.mjs            # measure and print
//   node scripts/qa/ember-census.mjs --json     # emit the artifact shape as JSON
//   node scripts/qa/ember-census.mjs --check    # measure and diff against the baseline
//   node scripts/qa/ember-census.mjs --write    # rewrite the baseline artifact
//
// R14 says every ember use must map to a role the standing accent law already
// authorizes, and names its enforcement: "accent-role census against registry". This is
// that census, scoped to one region, and it exists because the number that reached the
// record before it did not come from a committed instrument. It replaces nothing that
// runs; there was nothing to replace.
//
// ── Why the authored text and not the CSSOM ──────────────────────────────────
// Chrome serializes a var()-bearing shorthand followed by a same-family longhand as
// EMPTY longhands. `border-left: 2px solid rgba(var(--ember-rgb), 0.55)` read back
// through `rule.style.cssText` loses the colour entirely, so a CSSOM census reports a
// spend that is plainly on screen as absent. Every authored declaration below is
// recovered from the stylesheet TEXT. The renderer is asked one question only — does
// this selector match an element inside the region — and one secondary one, what the
// region actually computes at rest.
//
// ── The three questions, kept apart ──────────────────────────────────────────
// The brief this instrument answers is explicit that these must not collapse into one
// number, because they disagree and the disagreement is the finding:
//
//   (a) AUTHORED     — selectors that match at least one element inside the region
//                      under the driven scenarios. What the stylesheet spends here.
//   (b) PSEUDO-STATE — declarations that are only ever active under :hover, :focus and
//                      their kin. Real paint, but never resting paint, so a resting
//                      census that counted them would be overstating the surface.
//   (c) RESTING      — what getComputedStyle actually reports inside the region at
//                      rest. Computed values, not authored ones, and a different
//                      question: a declaration can be authored and lose the cascade.
//
// ── What counts as an ember spend ────────────────────────────────────────────
// The family is derived from the declared ramp rather than judged by eye. styles.css
// :root declares --ember and its relatives; this file reads their hues out of those
// declarations and treats exactly those hues as ember. Nothing else is folded in on a
// similarity judgement, because "close enough to ember" is a numeric threshold and
// doctrine section 8 forbids introducing one without a founder ruling. Adjacent accent
// hues found in the region are reported in their own inventory instead of being
// silently promoted or silently dropped.
//
//   declared-token spend — var(--ember), var(--ember-glow): the ramp, spent as the ramp
//   free-alpha spend     — rgba(var(--ember-rgb), 0.55) or rgba(222, 111, 56, 0.55):
//                          the ember hue at an alpha the author picked rather than one
//                          the ramp declares
//   literal-hue spend    — a bare #DE6F38: on-hue, off-token, but no chosen alpha
//
// --ember-rgb is a channel triple and not a paint token, so spending through it is a
// free-alpha spend and not a declared-token one. That distinction is the whole point:
// the token ramp is the governed surface and the channel is the hole in it.

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { SCENARIOS, resolvePayloads } from "./scenarios.mjs";
import {
  BOARD_VIEWPORTS,
  CDP,
  VIEWPORTS,
  buildStubScript,
  evaluate,
  installInterception,
  launchBrowser,
  resolveBrowser,
  resolveNavigation,
  resolveReadiness,
  runSteps,
  settle,
  startStaticServer,
  waitUntil,
} from "./visual-acceptance.mjs";

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const REGION = ".wb-reader-v2__result";
export const BASELINE_PATH = "docs/qa/surface-measurements/ember-census.json";

const log = (s = "") => process.stdout.write(`${s}\n`);
const sha256 = (s) => crypto.createHash("sha256").update(s).digest("hex");

// ── Authored sources ─────────────────────────────────────────────────────────
// styles.css and workbench.css are linked by reader.html. workbench-app.jsx carries
// five CSS template literals that esbuild inlines into workbench.bundle.js; they are
// authored CSS by every test that matters and the census reads them as such. The
// bundle itself is build output and is deliberately not a source here.
export const SOURCE_PATHS = ["styles.css", "workbench.css", "workbench-app.jsx"];

// The five literals, by the name they are declared under. Named rather than discovered
// so that a sixth block added later fails the source-coverage assertion below instead
// of joining the census unannounced.
export const JSX_CSS_CONSTS = [
  "WORKBENCH_A11Y_CSS",
  "WORKBENCH_RESULT_GAP_CSS",
  "WORKBENCH_RESULT_LAYOUT_CSS",
  "WORKBENCH_FLOW_CSS",
  "WORKBENCH_TERMS_CSS",
];

// `const NAME = "value";` for the handful of string constants the CSS literals
// interpolate. An interpolation this cannot resolve is an error, not a silent gap.
export function readStringConsts(jsx) {
  const out = new Map();
  for (const m of jsx.matchAll(/^const ([A-Z][A-Z0-9_]*) = ("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*');$/gm)) {
    out.set(m[1], m[2].slice(1, -1));
  }
  const obj = jsx.match(/^const C = \{([\s\S]*?)^\};$/m);
  if (obj) {
    for (const m of obj[1].matchAll(/^\s*([A-Za-z][A-Za-z0-9]*):\s*"((?:[^"\\]|\\.)*)",?$/gm)) {
      out.set(`C.${m[1]}`, m[2]);
    }
  }
  return out;
}

export function extractJsxCss(jsx) {
  const consts = readStringConsts(jsx);
  const blocks = [];
  for (const name of JSX_CSS_CONSTS) {
    const open = jsx.indexOf(`const ${name} = \``);
    if (open < 0) throw new Error(`${name} is gone from workbench-app.jsx — the census lost a source it is declared to read.`);
    const from = jsx.indexOf("`", open) + 1;
    let i = from;
    for (; i < jsx.length; i++) {
      if (jsx[i] === "\\") { i++; continue; }
      if (jsx[i] === "`") break;
    }
    const raw = jsx.slice(from, i);
    const resolved = raw.replace(/\$\{([^}]*)\}/g, (whole, expr) => {
      const key = expr.trim();
      if (!consts.has(key)) {
        throw new Error(
          `${name} interpolates \${${key}} and the census cannot resolve it to a string. ` +
            "An unresolved interpolation would be a declaration measured with a hole in it.",
        );
      }
      return consts.get(key);
    });
    blocks.push({ name, css: resolved });
  }
  return blocks;
}

export function readSources(root = REPO_ROOT) {
  const out = [];
  for (const rel of SOURCE_PATHS) {
    const text = fs.readFileSync(path.join(root, rel), "utf8");
    if (rel.endsWith(".jsx")) {
      // The governed content is the CSS, not the 340KB of JavaScript around it. Hashing
      // the whole file would churn the fingerprint on every unrelated refactor and make
      // the baseline meaningless; hashing the extracted CSS changes the fingerprint on
      // exactly the edits the census governs.
      const blocks = extractJsxCss(text);
      const css = blocks.map((b) => `/* ${b.name} */\n${b.css}`).join("\n");
      out.push({ path: rel, extraction: `CSS template literals: ${JSX_CSS_CONSTS.join(", ")}`, css, sha256: sha256(css) });
    } else {
      out.push({ path: rel, extraction: "whole file", css: text, sha256: sha256(text) });
    }
  }
  return out;
}

// ── The declared ramp ────────────────────────────────────────────────────────
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

function hexToTriple(hex) {
  let h = hex.slice(1);
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)].join(", ");
}

export function readEmberRamp(stylesCss) {
  const root = stylesCss.match(/:root\s*\{([\s\S]*?)\}/);
  if (!root) throw new Error("styles.css has no :root block — the ember ramp cannot be read.");
  const paintTokens = [];
  const channelTokens = [];
  const hues = new Set();
  for (const m of root[1].matchAll(/(--ember[a-z0-9-]*)\s*:\s*([^;]+);/g)) {
    const name = m[1];
    const value = m[2].trim();
    if (/^\d+\s*,\s*\d+\s*,\s*\d+$/.test(value)) {
      channelTokens.push({ name, value });
      hues.add(value.replace(/\s+/g, " "));
      continue;
    }
    paintTokens.push({ name, value });
    if (HEX.test(value)) hues.add(hexToTriple(value));
    const rgba = value.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
    if (rgba) hues.add(`${rgba[1]}, ${rgba[2]}, ${rgba[3]}`);
  }
  if (!paintTokens.length) throw new Error("styles.css :root declares no --ember paint token.");
  return { paintTokens, channelTokens, hues };
}

// ── Authored CSS → declarations ──────────────────────────────────────────────
export function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

function matchBrace(s, open) {
  let depth = 0;
  for (let i = open; i < s.length; i++) {
    if (s[i] === "{") depth++;
    else if (s[i] === "}") {
      depth--;
      if (depth === 0) return i;
    }
  }
  return s.length - 1;
}

// Paren-aware split, so `:is(a, b)` and `rgba(1, 2, 3)` survive intact.
export function splitTop(s, sep) {
  const out = [];
  let depth = 0;
  let cur = "";
  for (const ch of s) {
    if (ch === "(") depth++;
    else if (ch === ")") depth--;
    if (ch === sep && depth === 0) {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out;
}

// Pseudo-classes that describe a transient user state. Everything else — :nth-child,
// :not, :is, :has, :root — is structural and stays, because stripping it would change
// which elements the selector is asking about.
export const PSEUDO_STATE = new Set([
  "hover", "focus", "focus-visible", "focus-within", "active", "visited", "link",
  "target", "checked", "indeterminate", "disabled", "enabled", "placeholder-shown",
  "autofill", "user-invalid", "user-valid", "default", "open",
]);

// Strip pseudo-elements and pseudo-state classes at the TOP level only. A `:hover`
// nested inside `:not(...)` is part of a structural question and removing it would
// invert the selector's meaning.
export function stripSelectorPart(part) {
  let out = "";
  let hadState = false;
  let i = 0;
  let depth = 0;
  while (i < part.length) {
    const ch = part[i];
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === ":" && depth === 0) {
      const isElement = part[i + 1] === ":";
      const start = i + (isElement ? 2 : 1);
      let j = start;
      while (j < part.length && /[a-zA-Z0-9-]/.test(part[j])) j++;
      const name = part.slice(start, j);
      let k = j;
      if (part[k] === "(") {
        let d = 0;
        for (; k < part.length; k++) {
          if (part[k] === "(") d++;
          else if (part[k] === ")") { d--; if (!d) { k++; break; } }
        }
      }
      if (isElement) { i = k; continue; }
      if (PSEUDO_STATE.has(name)) { hadState = true; i = k; continue; }
      out += part.slice(i, k);
      i = k;
      continue;
    }
    out += ch;
    i++;
  }
  const stripped = out.trim();
  return { stripped: stripped || "*", pseudoState: hadState };
}

export function parseDeclarations(css, sourcePath) {
  const text = stripComments(css);
  const out = [];
  const walk = (s, atStack) => {
    let i = 0;
    let prelude = "";
    while (i < s.length) {
      const ch = s[i];
      if (ch !== "{") { prelude += ch; i++; continue; }
      const end = matchBrace(s, i);
      const body = s.slice(i + 1, end);
      const sel = prelude.trim().replace(/\s+/g, " ");
      if (sel.startsWith("@")) {
        if (/^@(media|supports|layer|container|scope)\b/i.test(sel)) walk(body, [...atStack, sel]);
        else if (/^@keyframes\b/i.test(sel)) walk(body, [...atStack, sel]);
        // @font-face, @property and friends declare no selector-matchable paint.
      } else if (sel) {
        for (const decl of splitTop(body, ";")) {
          const c = decl.indexOf(":");
          if (c < 0) continue;
          const property = decl.slice(0, c).trim();
          const value = decl.slice(c + 1).trim().replace(/\s+/g, " ");
          if (!property || !value || property.startsWith("--")) continue;
          const parts = splitTop(sel, ",").map((p) => p.trim()).filter(Boolean).map((raw) => ({ raw, ...stripSelectorPart(raw) }));
          out.push({
            source: sourcePath,
            selector: sel,
            parts,
            media: atStack.filter((a) => /^@media/i.test(a)),
            keyframes: atStack.some((a) => /^@keyframes/i.test(a)),
            property,
            value,
          });
        }
      }
      i = end + 1;
      prelude = "";
    }
  };
  walk(text, []);
  return out;
}

// ── Classification ───────────────────────────────────────────────────────────
export function classify(value, ramp) {
  const paintNames = new Set(ramp.paintTokens.map((t) => t.name));
  const channelNames = new Set(ramp.channelTokens.map((t) => t.name));
  const declaredTokens = [];
  const freeAlphas = [];
  const literalHues = [];

  for (const m of value.matchAll(/var\(\s*(--[a-z0-9-]+)/g)) {
    if (paintNames.has(m[1])) declaredTokens.push(m[1]);
  }
  // rgba(var(--ember-rgb), a) — the channel spent with an author-chosen alpha.
  for (const m of value.matchAll(/rgba?\(\s*var\(\s*(--[a-z0-9-]+)\s*\)\s*,\s*([^,)]+)\)/g)) {
    if (channelNames.has(m[1])) freeAlphas.push({ hue: `var(${m[1]})`, alpha: m[2].trim(), text: m[0] });
  }
  // rgba(222, 111, 56, a) — the hue written out, alpha chosen.
  for (const m of value.matchAll(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([^,)]+))?\)/g)) {
    const hue = `${m[1]}, ${m[2]}, ${m[3]}`;
    if (!ramp.hues.has(hue)) continue;
    if (m[4] === undefined) literalHues.push({ hue, text: m[0] });
    else freeAlphas.push({ hue, alpha: m[4].trim(), text: m[0] });
  }
  for (const m of value.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) {
    if (!HEX.test(m[0])) continue;
    const hue = hexToTriple(m[0]);
    if (ramp.hues.has(hue)) literalHues.push({ hue, text: m[0] });
  }
  return { declaredTokens, freeAlphas, literalHues };
}

// Accent paint on a hue the ramp does not declare. Reported, never folded into the
// ember counts: calling it ember would need a similarity threshold, and inventing one
// is a founder ruling this instrument does not get to make.
export function adjacentHues(value, ramp) {
  const out = [];
  for (const m of value.matchAll(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([^,)]+))?\)/g)) {
    const [r, g, b] = [Number(m[1]), Number(m[2]), Number(m[3])];
    const hue = `${r}, ${g}, ${b}`;
    if (ramp.hues.has(hue)) continue;
    // Warm and chromatic: red dominant, blue lowest, and not a neutral.
    if (!(r > g && g > b && r - b >= 60)) continue;
    out.push({ hue, alpha: m[4] === undefined ? "1" : m[4].trim(), text: m[0] });
  }
  return out;
}

// ── The authored layer, with no renderer in it ───────────────────────────────
// Everything above runs on text alone, which is why the drift test can recompute it in
// the ordinary suite without launching Chrome.
export function authoredInventory(root = REPO_ROOT) {
  const sources = readSources(root);
  const styles = sources.find((s) => s.path === "styles.css");
  const ramp = readEmberRamp(styles.css);
  const rows = [];
  for (const src of sources) {
    for (const d of parseDeclarations(src.css, src.path)) {
      const c = classify(d.value, ramp);
      const adjacent = adjacentHues(d.value, ramp);
      if (!c.declaredTokens.length && !c.freeAlphas.length && !c.literalHues.length && !adjacent.length) continue;
      rows.push({ ...d, ...c, adjacent });
    }
  }
  rows.sort((a, b) => key(a).localeCompare(key(b)));
  return { sources, ramp, rows };
}

const key = (d) => `${d.source}|${d.media.join("&")}|${d.selector}|${d.property}|${d.value}`;

// ── The in-page question ─────────────────────────────────────────────────────
// Shipped as source text and injected, so the fixture tests run the same matcher the
// production census runs rather than a restatement of it.
export const MATCH_FN_SOURCE = `function __emberMatch(region, probes, hues) {
  const root = document.querySelector(region);
  if (!root) return { region: false, matched: {}, resting: [] };
  const matched = {};
  for (const p of probes) {
    let inRegion = false;
    let outside = false;
    let restingInRegion = false;
    for (const part of p.parts) {
      let nodes = [];
      try { nodes = Array.from(document.querySelectorAll(part.stripped)); } catch (e) { continue; }
      for (const n of nodes) {
        const within = root === n || root.contains(n);
        if (within) { inRegion = true; if (!part.pseudoState) restingInRegion = true; }
        else outside = true;
      }
    }
    const mediaHolds = p.media.every((m) => {
      const q = m.replace(/^@media\\s*/i, "");
      try { return window.matchMedia(q).matches; } catch (e) { return true; }
    });
    if (inRegion || outside) matched[p.id] = { inRegion, outside, restingInRegion, mediaHolds };
  }
  const PROPS = [
    "color", "background-color", "background-image", "border-top-color", "border-right-color",
    "border-bottom-color", "border-left-color", "outline-color", "box-shadow", "text-shadow",
    "text-decoration-color", "caret-color", "column-rule-color", "fill", "stroke",
    "-webkit-text-fill-color",
  ];
  // Filtered here rather than in Node: the region carries hundreds of elements and
  // sixteen properties each, and shipping every computed colour out of seventy-two
  // states would be megabytes of neutral greys to find a handful of ember.
  const onHue = (v) => hues.some((h) => v.indexOf("rgba(" + h + ",") >= 0 || v.indexOf("rgb(" + h + ")") >= 0);
  const resting = [];
  const seenResting = new Set();
  const all = [root, ...root.querySelectorAll("*")];
  for (const el of all) {
    if (!el.checkVisibility || !el.checkVisibility({ contentVisibilityAuto: true, opacityProperty: true, visibilityProperty: true })) continue;
    const cs = getComputedStyle(el);
    for (const prop of PROPS) {
      const v = cs.getPropertyValue(prop);
      if (!v || v === "none" || v === "rgba(0, 0, 0, 0)") continue;
      if (!onHue(v)) continue;
      const cls = typeof el.className === "string" ? el.className : "";
      const k = cls + "|" + prop + "|" + v;
      if (seenResting.has(k)) continue;
      seenResting.add(k);
      resting.push({ cls, tag: el.tagName.toLowerCase(), prop, value: v });
    }
  }
  return { region: true, matched, resting };
}`;

function buildProbes(rows) {
  return rows.map((d, i) => ({
    id: String(i),
    parts: d.parts.map((p) => ({ stripped: p.stripped, pseudoState: p.pseudoState })),
    media: d.media,
  }));
}

// ── Run ──────────────────────────────────────────────────────────────────────
export function governedScenarios() {
  return Object.keys(SCENARIOS).sort();
}

export async function measure({ root = REPO_ROOT, scenarios = governedScenarios(), viewports = BOARD_VIEWPORTS } = {}) {
  const inv = authoredInventory(root);
  const probes = buildProbes(inv.rows);
  const renderer = resolveBrowser();
  const { server, port } = await startStaticServer(root);
  const origin = `http://127.0.0.1:${port}`;
  const { proc, userDataDir, port: cdpPort } = await launchBrowser(renderer.binary);
  const versionInfo = await (await fetch(`http://127.0.0.1:${cdpPort}/json/version`)).json();
  const browserVersion = versionInfo.Browser || "unknown";
  if (browserVersion !== `HeadlessChrome/${renderer.browserVersion}`) {
    proc.kill("SIGKILL");
    server.close();
    throw new Error(`Renderer identifies as "${browserVersion}", not the governed HeadlessChrome/${renderer.browserVersion}.`);
  }
  const targets = await (await fetch(`http://127.0.0.1:${cdpPort}/json/list`)).json();
  const cdp = await CDP.connect(targets.find((t) => t.type === "page").webSocketDebuggerUrl);

  const states = [];
  const blocked = [];
  try {
    await installInterception(cdp, blocked);
    for (const name of scenarios) {
      const scenario = SCENARIOS[name];
      if (!scenario) throw new Error(`Unknown scenario "${name}"`);
      for (const vpName of viewports) {
        const vp = VIEWPORTS[vpName];
        await cdp.send("Page.removeScriptToEvaluateOnNewDocument", { identifier: "1" }).catch(() => {});
        const { identifier } = await cdp.send("Page.addScriptToEvaluateOnNewDocument", {
          source: buildStubScript(resolvePayloads(scenario)),
        });
        await cdp.send("Emulation.setDeviceMetricsOverride", {
          width: vp.width, height: vp.height, deviceScaleFactor: vp.dsf, mobile: vp.mobile,
        });
        await cdp.send("Emulation.setLocaleOverride", { locale: "en-US" }).catch(() => {});
        await cdp.send("Emulation.setTimezoneOverride", { timezoneId: "UTC" }).catch(() => {});
        await cdp
          .send("Emulation.setEmulatedMedia", {
            features: [
              { name: "prefers-color-scheme", value: "light" },
              { name: "prefers-reduced-motion", value: "reduce" },
            ],
          })
          .catch(() => {});
        const nav = resolveNavigation(scenario);
        await cdp.send("Page.navigate", { url: `${origin}${nav.path}` });
        await waitUntil(cdp, "document.readyState === 'complete'", { label: "document ready" });
        const ready = resolveReadiness(nav.page);
        await waitUntil(cdp, `__qa.mounted(${JSON.stringify(ready.rendered)})`, { label: `rendered ${nav.page}` });
        await runSteps(cdp, scenario.steps);
        await settle(cdp);
        const res = await evaluate(
          cdp,
          `(() => { ${MATCH_FN_SOURCE}; return __emberMatch(${JSON.stringify(REGION)}, ${JSON.stringify(probes)}, ${JSON.stringify([...inv.ramp.hues])}); })()`,
        );
        states.push({ scenario: name, viewport: vpName, ...res });
        log(`  swept ${name.padEnd(28)} @ ${vpName}${res.region ? "" : "   (region absent)"}`);
        await cdp.send("Page.removeScriptToEvaluateOnNewDocument", { identifier });
      }
    }
  } finally {
    cdp.close();
    proc.kill("SIGKILL");
    server.close();
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch { /* best effort */ }
  }
  return { inv, states, browserVersion, scenarios, viewports };
}

// ── The artifact ─────────────────────────────────────────────────────────────
export const CENSUS_NOTES = {
  what_the_counts_mean:
    "A spend is one authored declaration — source, selector, property, value — that " +
    "references the ember family. A declaration can be both a declared-token spend and a " +
    "free-alpha spend; it is counted under each. Free-alpha spends split into resting and " +
    "pseudo-state-only, and those two never sum into a single headline number, because a " +
    ":hover border is real paint and is not paint the resting surface carries.",
  superseded_claim:
    "The prior claim of record — 26 declared-token spends, 4 free-alpha spends, 4 distinct " +
    "free alphas — came from an uncommitted instrument that no longer exists and does not " +
    "reproduce. It is not treated as authoritative and is superseded by this instrument and " +
    "the measured values in this file. Nothing here was tuned to recover it.",
  family_boundary:
    "The ember family is exactly the hues the styles.css :root ramp declares. Warm accent " +
    "hues off that ramp are listed under adjacent_hue_inventory and are NOT counted as " +
    "ember, because folding them in would need a hue-similarity threshold and doctrine " +
    "section 8 forbids a new numeric threshold without a founder ruling.",
  not_cssom:
    "Every authored declaration here is recovered from stylesheet TEXT. Chrome serializes a " +
    "var()-bearing shorthand followed by a same-family longhand as empty longhands, so a " +
    "CSSOM cssText census reports border-left: 2px solid rgba(var(--ember-rgb), 0.55) as absent.",
  withdrawn_claim:
    "The historical claim that every surviving result-region free alpha also painted outside " +
    "the region is WITHDRAWN as inaccurate, by the founder ruling of 2026-08-22. This census " +
    "measures the opposite: most free-alpha spends in the region are region-only. The scope " +
    "field on every row of free_alpha_inventory carries the measured answer per declaration.",
  what_the_free_alpha_count_is_not:
    "The free-alpha count is NOT a pass/fail R14 compliance threshold. Per the founder ruling " +
    "of 2026-08-22 it is a governed measurement and a technical-debt and reconciliation " +
    "signal. A rising count is a thing to look at, never on its own a thing to fix. " +
    "See r14_adjudication for the ruling in full.",
};

// ── The R14 adjudication ─────────────────────────────────────────────────────
// The census exists to serve R14, so the census file is where the adjudication belongs:
// an exception recorded in prose somewhere else is an exception preserved silently.
//
// The subject list is BUILT FROM THE MEASUREMENT below, never typed here, so a selector
// that stops painting free alpha in the region leaves this record on its own and a new
// one arrives without anybody remembering to add it.
export const R14_ADJUDICATION = {
  disposition: "ruled — founder ruling of 2026-08-22; every subject below stands unchanged",
  changed_in_this_lane: "No CSS. No declaration below was substituted, retired, or moved.",

  // Recorded verbatim. This is the governing text; everything else in this object is the
  // evidence that prompted it or the reading that follows from it, and where they differ
  // the ruling wins.
  ruling: {
    date: "2026-08-22",
    authority: "founder",
    recorded_against: "PR #126 — Make Surface Finish measurements reproducible",
    text:
      "Free ember alpha values are not, by themselves, an R14 violation. R14 governs the " +
      "semantic role in which ember is spent. The frozen doctrine does not establish a " +
      "universal requirement that every ember alpha inside .wb-reader-v2__result map onto one " +
      "of the declared alpha-ramp tokens, and section 0 correction 1 left the registry " +
      "unseeded while section 6 judgment 6 reserves accent-token reconciliation to the founder.",
    therefore: [
      "the committed ember census remains a governed measurement and a technical-debt and " +
        "reconciliation signal;",
      "its free-alpha count is NOT a pass/fail R14 compliance threshold;",
      "do not change .wb-loop__panel--second, .wb-loop__tag, .wb-loop__unmatched, " +
        ".wb-share-consent__panel, .wb-share-consent__confirm, .wb-perception__option:hover, " +
        "or any other product CSS merely to reduce that count;",
      "any future change to those spends requires either a semantic-role finding under R14 or " +
        "a separately adopted founder rule governing alpha-token consolidation, which does not " +
        "exist today;",
      "the historical claim that every surviving result-region free alpha also painted outside " +
        "the region is withdrawn as inaccurate;",
      "the census numbers remain whatever the committed instrument measures; do not normalize " +
        "them to any prior target, including 26/4/4.",
    ],
  },

  // Who the ruling above adjudicates, and why that question is answered from the record
  // rather than from the measurement. Recorded here because the derivation used to answer it
  // from a live-measured property, and that is exactly what failed.
  membership_ruling: {
    date: "2026-08-25",
    authority: "founder",
    recorded_against: "Pass 4, PR #138 — chip-delta-held joined the board population",
    text:
      "R14 adjudication membership comes from the ruling's named selector set, never from a " +
      "live-measured property. A selector named in the 2026-08-22 R14 ruling remains an " +
      "adjudication subject permanently. Measured scope is evidence recorded against each " +
      "subject, not the membership filter.",
    ruled_against_this_failure:
      "subjects was derived as freeSpends.filter(r => r.scope === 'region-only'), which equates " +
      "'currently region-only' with 'covered by the standing R14 adjudication'. Adding the " +
      "chip-delta-held scenario made the chip lane's delta reveal a driven surface, and the lane " +
      "mounts outside .wb-reader-v2__result — so .wb-loop__panel--second and .wb-loop__tag were " +
      "truthfully reclassified region-only → also-outside and fell straight out of the subject " +
      "list. Both are named in the 2026-08-22 ruling as declarations not to be touched. The " +
      "census --write accepted it, because the reseal conditions govern counts and inventory " +
      "lines and neither moved; only the pinned test caught it. A measured property must never " +
      "again decide whether a ruled subject is adjudicated.",
    membership_source:
      "per_subject_notes. Its keys are the adjudicated set: every selector the 2026-08-22 ruling " +
      "reached, each carrying the founder-authored note that records what was adjudicated about " +
      "it. Declared, not measured, so it cannot move when a scenario joins the board.",
    when_a_subject_is_no_longer_measured:
      "It stays a subject and is recorded with measured: false. A ruled subject that vanished " +
      "from the measurement is a finding to surface, not a row to drop — dropping it is how the " +
      "record ends up protecting something that is no longer there.",
  },

  // What the ruling means for anyone who opens this file with a diff in hand.
  standing_instruction:
    "A free alpha in this region is not a defect to be closed. Only two things license a " +
    "change to the spends listed under subjects: a semantic-role finding under R14 — that the " +
    "ember is spent in a role the standing registry does not authorize — or a founder rule on " +
    "alpha-token consolidation, which does not exist today. Reducing the count is not a " +
    "reason. If a future pass proposes touching one of these declarations, it must name which " +
    "of those two licenses it holds.",

  rule_text:
    "R14 — Ember spends only against the standing role registry. 'Every ember use must " +
    "map to a role already authorized by the standing accent law.' Seed registry: 1. evidence " +
    "signal/mark, including its numeral; 2. one ruled keyword within a heading where explicitly " +
    "authorized; 3. a consequential gap/figure where explicitly ruled; 4. a mono/status pill " +
    "where appropriate and ruled; 5. the primary CTA/action. 'New ember roles require founder " +
    "ruling. No numeric ceiling is claimed by research.'",
  what_r14_governs:
    "R14 governs WHICH ROLE may receive ember. It does not require that an ember spend route " +
    "through a declared custom property, it names no permitted alpha set, and it closes with " +
    "'No numeric ceiling is claimed by research.' So an authored rgba() at an alpha the ramp " +
    "does not declare is not, by itself, an R14 violation. Free alpha is a token-hygiene " +
    "finding. This census reports it; R14 does not adjudicate it. AFFIRMED by the ruling above.",
  evidence_the_ruling_was_made_on: [
    "Section 0 correction 1: 'the registry must be seeded from the actual standing accent law. " +
      "A behavior-class label is not automatically entitled to ember merely because the live " +
      "surface currently uses it.' The registry these selectors would be judged against is " +
      "therefore not yet seeded, and the live surface's own usage cannot seed it.",
    "Section 5 intake item 4: 'broad ember use / many variants — reproduce against R14 " +
      "registry.' This is an OPEN intake item. Section 8 makes reproducing or clearing the 11 " +
      "intake items a precondition of freezing the doctrine, not an outcome of it.",
    "Section 5 intake item 10: 'documented versus shipped accent divergence — reproduce; " +
      "founder/design-system ruling if still real.' The divergence is real and this file is the " +
      "reproduction: the ramp declares alphas 0.30, 0.14 and 0.62, and the region ships nine " +
      "distinct free alphas. Doctrine names the remedy as a ruling, not an implementer edit.",
    "Section 6 judgment 6 reserves 'accent-token reconciliation if divergence persists' to the " +
      "founder. Substituting a declared token here would decide exactly that judgment.",
    "Section 7 risk 2: 'implementers cannot rename decoration as semantics.' Holding these " +
      "declarations by asserting they are role-1 evidence marks is the named failure. The " +
      "symmetric error — retiring them by asserting they are decoration — is the same move with " +
      "the sign flipped. Both are the implementer deciding the registry.",
  ],
  why_no_substitution_was_made:
    "Three of the subjects paint rgba(var(--ember-rgb), 0.55) and the declared ramp holds no " +
    "0.55 token: --ember-glow is 0.30, --ember-trace is 0.14, --ember-pulse is 0.62 on a " +
    "different hue. Every available substitution therefore moves pixels, and no ruling " +
    "authorizes the movement or the baselines it would need. The ruling now forecloses the " +
    "substitution outright, so this stands as the record of why none was made rather than as " +
    "an obstacle somebody should try to clear.",
  per_subject_notes: {
    ".wb-btn--primary:disabled":
      "Not named in the brief. Region-only, pseudo-state-only: the dimmed rendering of the " +
      "primary action while it cannot be pressed. Role 5 is the least contested reading in the " +
      "whole subject list, and it carries no 'where ruled' qualifier.",
    ".wb-loop__panel--second":
      "A 2px ember left-rule on the second of the two evidence panels in the delta reveal. It " +
      "discriminates which answer a panel holds. Candidate role 1 (evidence signal/mark) or 3 " +
      "(a consequential gap/figure) — and role 3 reads 'where explicitly ruled'.",
    ".wb-loop__tag":
      "The same 2px left-rule on the construct tag, a paragraph of reveal prose. Prose is the " +
      "weakest fit of the five seed roles.",
    ".wb-loop__unmatched":
      "The same 2px left-rule on the unmatched-conditions note. The authored comment states the " +
      "intent — 'Ember left-rule, same idiom as the return strip — a mark, not a fill' — which " +
      "is a claim of role 1. Not named in the brief; the census found it carrying the identical " +
      "declaration, which is why the three named selectors could not have been fixed as a set.",
    ".wb-perception__option:hover":
      "Named in the brief as a region-scoped spend. It is region-scoped, but the census " +
      "classifies it PSEUDO-STATE-ONLY: it is hover feedback and paints nothing on the resting " +
      "surface. It is also off the declared ramp's channel token, authored as a literal " +
      "rgba(222, 111, 56, 0.5).",
    ".wb-share-consent__confirm.wb-btn--ghost:not(:disabled)":
      "Not named in the brief. Region-only resting free alpha on the share-consent confirm " +
      "button — background 0.16, border 0.55. Candidate role 5 (the primary CTA/action), which " +
      "carries no 'where ruled' qualifier.",
    ".wb-share-consent__panel":
      "Not named in the brief. Region-only resting free alpha, a 1px 0.22 border on the consent " +
      "panel. A container edge fits none of the five seed roles.",
  },
  settled_by_the_ruling: [
    "whether ember spends must route through declared ramp tokens — NO. The frozen doctrine " +
      "establishes no such universal requirement, and adopting one would be a new rule rather " +
      "than an application of R14.",
    "whether a free alpha is on its own an R14 violation — NO.",
    "what the free-alpha count is for — a technical-debt and reconciliation signal, and never " +
      "a pass/fail compliance threshold.",
    "whether the surviving spends should be edited to bring the count down — NO, explicitly, " +
      "for all six named selectors and for any other product CSS.",
    "whether the region-only spends also paint outside the region — the historical claim that " +
      "they all did is withdrawn as inaccurate. The measured scope field governs.",
  ],
  still_open: [
    "whether the 2px ember left-rule idiom is registry role 1, role 3, or not a registry role. " +
      "The ruling leaves this open and makes it moot for now: a semantic-role finding is one of " +
      "the only two things that could license a change here, and none has been made.",
    "whether hover feedback is an 'ember use' R14 governs at all, or interaction affordance " +
      "outside the registry.",
    "whether a founder rule on alpha-token consolidation is ever adopted. It does not exist " +
      "today, and until it does the shipped alphas stand.",
  ],
};

// ── Who the R14 adjudication covers ──────────────────────────────────────────
// Membership is DECLARED, per the founder ruling of 2026-08-25 recorded above. The subject
// set is the keys of per_subject_notes — every selector the 2026-08-22 ruling reached — and
// nothing a run measures can add to it or take from it.
//
// The predicate this replaced was `freeSpends.filter(r => r.scope === "region-only")`, which
// read a live-measured property as if it were the membership record. It held only while every
// ruled selector happened to paint inside the region and nowhere else. chip-delta-held ended
// that: the chip lane mounts outside .wb-reader-v2__result, so driving the lane's delta reveal
// reclassified .wb-loop__panel--second and .wb-loop__tag to also-outside — truthfully — and
// silently dropped two selectors the ruling names from the adjudication.
//
// So scope is now recorded ON each subject instead of selecting it, which is what the ruling
// asks for and is also the more useful record: the reader sees that a ruled declaration paints
// outside the region as well as inside, rather than seeing it disappear.
export function r14Subjects(freeSpends) {
  const spends = freeSpends || [];
  return Object.keys(R14_ADJUDICATION.per_subject_notes).flatMap((selector) => {
    const note = R14_ADJUDICATION.per_subject_notes[selector];
    const measured = spends.filter((r) => r.selector === selector);
    // A ruled subject the measurement no longer reaches stays in the record and says so.
    // Dropping it is the failure this whole derivation was rewritten to prevent.
    if (!measured.length) {
      return [{ selector, property: null, value: null, resting_paint: null, scope: null, measured: false, note }];
    }
    return measured.map((r) => ({
      selector: r.selector,
      property: r.property,
      value: r.value,
      resting_paint: !r.pseudo_state_only,
      // Evidence, not filter. This is the field whose movement used to delete the row.
      scope: r.scope,
      measured: true,
      note,
    }));
  });
}

// ── The provenance-reseal rule ───────────────────────────────────────────────
// The coverage fingerprint hashes the region selector, the driven scenarios, the driven
// viewports, and the sha256 of every governed source. So ANY authorized edit to a governed
// source moves the fingerprint, including one that moves no measured value — and this
// census has exactly one governed source that product work touches routinely.
//
// That recurs, and it has one honest response and one dishonest one. The honest response
// records why the hash moved. The dishonest one rewrites the artifact because a seal went
// red. They produce the same file, which is why the rule below has to be recorded rather
// than remembered.
export const PROVENANCE_RESEAL_RULE = {
  disposition: "ruled — founder ruling of 2026-08-22, recorded against the Reader value-seam amendment",

  // Verbatim.
  ruling: {
    date: "2026-08-22",
    authority: "founder",
    recorded_against: "Reader value-seam correction — amendment, ruling two",
    text:
      "A source-fingerprint change may be resealed only after the governed instrument proves " +
      "that every measured value and every governed inventory is unchanged, and the source " +
      "movement is attributable to an identified authorized change. The reseal records " +
      "provenance; it does not convert a changed measurement into an accepted one, and it is " +
      "never a response to a failing test.",
    record_requirements: [
      "state that measured state did not move;",
      "name the authorized edit that moved the source hash;",
      "show the before-and-after governed counts and inventory as identical.",
    ],
  },

  // The source route closed on ITS second use, in the same shape the population route closed
  // in and for the same reason: every recorded entry was asked to reproduce today's source
  // extraction, which only the last one can. Ruled 2026-08-25. Verbatim.
  source_chain_amendment: {
    date: "2026-08-25",
    authority: "founder",
    recorded_against: "Pass 4 — the Reader steering recenter, second governed source movement",
    text:
      "A source reseal proves the transition it actually recorded. A superseded source reseal " +
      "is judged against the source state it claims to have produced, never against today's " +
      "live extraction. Continuity chained per governed source/path: where two reseals concern " +
      "the same source, the later record's before-hash must equal the earlier record's produced " +
      "after-hash. A reseal that does not move a given governed source hands that source's " +
      "state through unchanged; continuity for untouched sources must not silently vanish. " +
      "Only the terminal produced state per governed source must equal current live source " +
      "extraction. Live governed-source movement with no valid terminal record makes --write " +
      "refuse. Append-only. No historical record deleted, moved, or rewritten. Population and " +
      "region semantics do not move.",

    // Which records the source dimension is chained over, and why it is not just the source
    // reseals. Both routes STATE governed source hashes — a source reseal in authorized_edits
    // and edits_that_moved_no_governed_source, a population reseal in sources_unchanged — and
    // a population reseal's whole first condition is that no source moved across it. Walk only
    // the source reseals and a population reseal sitting between two of them becomes a hole
    // the chain cannot see through. The union has a proven total order already: the
    // fingerprint walk, one head, no forks, ending at the fingerprint the artifact carries.
    //
    // This reads a population record's existing field for continuity. It is not the route
    // crossing the ruling forbids: route separation governs which evidence proves a record's
    // OWN eligibility, and no population record becomes eligible here.
    chained_over:
      "Both routes' records, ordered by the fingerprint walk. A record states a source hash, or " +
      "it is silent and hands the carried state through. The terminal record answers to live.",

    derivation:
      "statedSourceState(record) = one hash per governed path the record names — sha256_after " +
      "from authorized_edits, sha256_unchanged from edits_that_moved_no_governed_source, " +
      "sha256 from sources_unchanged. A path the record does not name is carried, not lost.",

    // The same shape as the region dimension's deliberate closure: a real gap, recorded as
    // law rather than papered over by the next pass that meets it.
    deliberate_closure:
      "The head of the walk has no predecessor, so its source claims are anchored only by its " +
      "own recorded fingerprint_before, which nothing produced. That is inherent to a genesis " +
      "record and is true of the population dimension too. It is not closed by inventing a " +
      "record before the first one.",

    // Why no superseded entry is asked about live source state — the founder's own warning,
    // recorded where the check would otherwise be written. Scoped exactly as the region
    // dimension's vanished-scenario check is scoped.
    why_no_superseded_live_source_check:
      "A superseded record checked against its own claimed produced state is self-satisfying. " +
      "The evidence content lives in (a) eligibility conditions that do not depend on live " +
      "state and (b) the handoff links plus the terminal live check. Do not write a " +
      "self-satisfying check and present it as validation; scope per-record live checks to the " +
      "newest entry and let the chain carry the rest.",

    // Asked at the gate: does any live-anchored check over a superseded record remain anywhere
    // in the instrument? The answer is stated here rather than in a report, because the answer
    // is no when it is about SOURCE state and yes when it is about MEASURED state, and the
    // second half is a live latent defect of the same shape as the one just repaired. Recorded
    // as a standing finding, not repaired: repairing it means loosening a live-anchored
    // eligibility condition, and that is a founder ruling, not an implementation detail.
    live_anchored_checks_over_superseded_records:
      "NOT CLOSED, and the residue is named. CLOSED for source state: after this amendment no " +
      "superseded record is judged against live source extraction anywhere — population " +
      "condition (1) is scoped to isSourceTerminal, condition (4) recomputes from the record's " +
      "own sources_unchanged, and a source reseal's authorized_edits_hold_live and " +
      "sources_recorded_unmoved_hold_live are null off the terminal record. OPEN for measured " +
      "state: population conditions (2) counts and (3) free-alpha inventory still compare every " +
      "entry's recorded before-state against the live measurement, and both gate --write. They " +
      "are the same defect one input over. The first authorized source edit that legitimately " +
      "moves a governed count or an inventory line will make every superseded population reseal " +
      "ineligible with nothing wrong in it, exactly as the second source movement did to " +
      "condition (1). It has not fired yet because this pass's source movement moved no count " +
      "and no inventory line. Also live-read but not a judgement of a record: condition (4) " +
      "takes region and viewports from the live run for every entry, neither of which has a " +
      "reseal route. Also live-anchored over every source reseal but NOT gating --write, so " +
      "descriptive only: counts_identical, free_alpha_inventory_identical, measured_state_moved " +
      "on provenance.reseals[]. Bring the (2)/(3) finding to the gate when it fires. Do not " +
      "pre-emptively loosen either one to make this pass quieter.",
  },

  what_this_is_not:
    "This is provenance maintenance, not baseline acceptance. A reseal carries no authority " +
    "over a measured value. If any count or any free-alpha inventory line differs, the " +
    "condition for a reseal is absent and the difference is a finding to report, whatever the " +
    "test output looks like.",

  standing_instruction:
    "Before resealing, run --check and read WHICH lines it printed. A fingerprint line alone is " +
    "the reseal condition. A fingerprint line accompanied by any count or inventory line is not " +
    "— reseal nothing, and report the measurement. Never reseal because a custody seal in the " +
    "suite went red: the red seal is the prompt to look, and the proof is the instrument's own " +
    "--check output, never the test result.",
};

// Every reseal this artifact has carried, appended, never rewritten. Each entry names its
// authorized edit; the identity evidence beside it is COMPUTED at write time in
// buildArtifact against the live measurement, so an entry cannot claim an identity the
// instrument does not currently reproduce.
export const PROVENANCE_RESEALS = [
  {
    date: "2026-08-22",
    reason: "authorized source edits in commit da2f238, 'Close the Reader finding-to-action seam'",
    fingerprint_before: "9724adaa442524d6078f2e4de180bd9a2e5eb78a99adf0c1df13041e41e97078",
    fingerprint_after: "2195fcd9d4b888665e3f9ad68eff9b0ced6b9954f8c378bb6918ce85e39e2229",
    // ONE governed source moved. The commit edited others; only this one is hashed here.
    authorized_edits: [
      {
        source: "workbench.css",
        extraction: "whole file",
        sha256_before: "c9977aa19c998ea97efe7c59a87969c007a8014234f7e86567d8965272a54b61",
        sha256_after: "5241926ea97f88d52dd5fe9b703152cca4c229d17e484f9b74ba11c6d588822d",
        edit:
          "added the .wb-measure__question-text rule — margin, font-size, line-height, max-width. " +
          "It declares no colour and no border, so it introduces no ember spend of any kind: not a " +
          "declared-token spend, not a free alpha, not a literal hue.",
      },
    ],
    // Recorded so a later reader does not infer a second contribution from the commit's own
    // diff. workbench-app.jsx changed in da2f238 and its governed hash did NOT move, because
    // this census hashes an extraction of that file rather than the file: the five CSS
    // template literals named in source_extraction, which the commit left byte-identical.
    edits_that_moved_no_governed_source: [
      {
        source: "workbench-app.jsx",
        extraction: "CSS template literals only",
        sha256_unchanged: "2a50618370aa4b9e93ffa976970d9e373ce3ae04ebde1748e3b1dff7cb2b0146",
        edit:
          "MeasurementPanel sorts its finding rows by the numeral they already carry, and " +
          "FindingQuestion renders the card's literal verification_question above the copy control. " +
          "One new className, wb-measure__question-text, and no change to any ember-bearing class.",
      },
    ],
    // The measured state as the committed baseline held it, typed from that file. buildArtifact
    // compares the live measurement against these and publishes the verdict, so a wrong
    // transcription here fails visibly instead of passing quietly.
    counts_before: {
      declared_token_spends: 33,
      free_alpha_spends: 13,
      distinct_free_alphas: 9,
      free_alpha_spends_resting: 7,
      free_alpha_spends_pseudo_state_only: 6,
    },
    free_alpha_inventory_before: [
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|background|rgba(var(--ember-rgb), 0.06) !important",
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|border-color|rgba(var(--ember-rgb), 0.42) !important",
      "workbench.css|.wb-btn--primary:disabled|background|rgba(var(--ember-rgb), 0.12) !important",
      "workbench.css|.wb-btn--primary:disabled|border-color|rgba(248, 168, 102, 0.22) !important",
      "workbench.css|.wb-demo-trigger:hover|border-color|rgba(var(--ember-rgb), 0.7)",
      "workbench.css|.wb-demo-trigger|border|1px solid rgba(var(--ember-rgb), 0.34)",
      "workbench.css|.wb-loop__panel--second|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__tag|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__unmatched|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-perception__option:hover|border-color|rgba(222, 111, 56, 0.5)",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|background|rgba(var(--ember-rgb), 0.16) !important",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|border-color|rgba(248, 168, 102, 0.55) !important",
      "workbench.css|.wb-share-consent__panel|border|1px solid rgba(248, 168, 102, 0.22)",
    ],
  },

  // The second governed source movement, and the one that closed the source route the way the
  // second population movement closed that one. Read source_chain_amendment above for the law
  // this entry is the first to be written under: it is no longer asked to reproduce today's
  // extraction on its own, and the record after it is what carries it forward.
  {
    date: "2026-08-25",
    reason:
      "Pass 4, PR #138, branch claude/reader-steering-recenter — the Reader steering recenter. " +
      "The founder ruling of 2026-08-25 left the professional cue standing at the proactive " +
      "entry door and removed its terminal post-comparison rendering. One governed source " +
      "moved: workbench.css, whose comment above .wb-chip__pro-cue described the two " +
      "placements and now describes the one. The ruling's other edit removed the terminal cue " +
      "from workbench-app.jsx, which is governed by extracted CSS template literals only and " +
      "did not move. No ember-bearing declaration was added, removed or altered by either edit.",
    fingerprint_before: "c3b0c9bcf58638c30c0eab560c065e31e7b58eea7df5654c1c98f028f0e9d9a6",
    fingerprint_after: "ee59a9000aeb41bfa89238b1510aec2aa6fd0c5dfd6c715ec36db25ab48e1b34",
    authorized_edits: [
      {
        source: "workbench.css",
        extraction: "whole file",
        sha256_before: "5241926ea97f88d52dd5fe9b703152cca4c229d17e484f9b74ba11c6d588822d",
        sha256_after: "8e9a0126fec3c766a834d15fa1aec724cfc9b6f5e36832a010ad759ffc46f45b",
        edit:
          "corrected the comment above .wb-chip__pro-cue to record the single placement the " +
          "founder ruling of 2026-08-25 leaves standing. Comment text only — the " +
          ".wb-chip__pro-cue, .wb-chip__pro-line, .wb-chip__pro-link and .wb-chip__pro-link:hover " +
          "rules are byte-identical and all four are still reached, by the entry cue's class pair " +
          "wb-chip__pro-cue wb-chip-entry__cue. No declaration moved, so no declared-token spend, " +
          "free alpha or literal hue moved.",
      },
    ],
    // The same discipline the 2026-08-22 entry records: the pass edited workbench-app.jsx and
    // its governed extraction did not move, so a later reader does not have to infer that from
    // a diff. This is also the claim the chain reads to hand the path forward.
    edits_that_moved_no_governed_source: [
      {
        source: "workbench-app.jsx",
        extraction:
          "CSS template literals: WORKBENCH_A11Y_CSS, WORKBENCH_RESULT_GAP_CSS, " +
          "WORKBENCH_RESULT_LAYOUT_CSS, WORKBENCH_FLOW_CSS, WORKBENCH_TERMS_CSS",
        sha256_unchanged: "2a50618370aa4b9e93ffa976970d9e373ce3ae04ebde1748e3b1dff7cb2b0146",
        edit:
          "removed the terminal post-comparison rendering of the professional cue, leaving the " +
          "proactive entry door as its only placement, and left a comment in its place recording " +
          "that the line belongs to the door that means it. JSX markup only: this census governs " +
          "workbench-app.jsx by its five extracted CSS template literals, none of which was " +
          "touched, so the extraction is byte-identical at " +
          "2a50618370aa4b9e93ffa976970d9e373ce3ae04ebde1748e3b1dff7cb2b0146.",
      },
    ],
    // styles.css appears in neither list because the pass did not edit it at all. The chain
    // carries it through this record by silence, which is rule three of the amendment.
    counts_before: {
      declared_token_spends: 33,
      free_alpha_spends: 13,
      distinct_free_alphas: 9,
      free_alpha_spends_resting: 7,
      free_alpha_spends_pseudo_state_only: 6,
    },
    free_alpha_inventory_before: [
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|background|rgba(var(--ember-rgb), 0.06) !important",
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|border-color|rgba(var(--ember-rgb), 0.42) !important",
      "workbench.css|.wb-btn--primary:disabled|background|rgba(var(--ember-rgb), 0.12) !important",
      "workbench.css|.wb-btn--primary:disabled|border-color|rgba(248, 168, 102, 0.22) !important",
      "workbench.css|.wb-demo-trigger:hover|border-color|rgba(var(--ember-rgb), 0.7)",
      "workbench.css|.wb-demo-trigger|border|1px solid rgba(var(--ember-rgb), 0.34)",
      "workbench.css|.wb-loop__panel--second|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__tag|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__unmatched|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-perception__option:hover|border-color|rgba(222, 111, 56, 0.5)",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|background|rgba(var(--ember-rgb), 0.16) !important",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|border-color|rgba(248, 168, 102, 0.55) !important",
      "workbench.css|.wb-share-consent__panel|border|1px solid rgba(248, 168, 102, 0.22)",
    ],
  },

  // The third governed source movement, and the first to move styles.css. It follows the
  // 2026-08-25 population reseal, which stated styles.css at 210fd6d5 in sources_unchanged and
  // is what this record's before-hash hands off from.
  {
    date: "2026-09-08",
    reason:
      "Site information architecture pass, branch claude/site-map-a-stranger-can-read — the " +
      "homepage proof strip was deleted whole under a brief that named its CSS with it. One " +
      "governed source moved: styles.css, which lost the 84 rules that existed only for that " +
      "strip. Nothing else under this census's source list was edited; workbench.css and " +
      "workbench-app.jsx were not touched at all, so the chain carries them through by silence.",
    fingerprint_before: "2baa2a6251b7e5ce10a64c77f5a5e575e5968da00ec4ffb55f412ea5e88cf85c",
    fingerprint_after: "5e9523a7d731b657a8f68c6d00c473b9f7dc685c86ba6547ec5b48a3ac13943a",
    authorized_edits: [
      {
        source: "styles.css",
        extraction: "whole file",
        sha256_before: "210fd6d5d1ffad0c4ce520251877c93ce6ff2b1595235507c3805c47d862b48d",
        sha256_after: "a9799531084808ecf88a31cf028e0b0d24048b03d6324b2cfdd5567bda387f45",
        edit:
          "removed every rule whose selector named .proof-strip, the @keyframes " +
          "proof-strip-dot-pulse it animated with, and the .hero:has(+ .proof-strip--landing) " +
          "rules that compressed the hero above it — 84 rules and their two explanatory " +
          "comments, leaving no occurrence of the token in the file. No selector list was " +
          "mixed, so nothing outside the strip lost a declaration. The removed rules declared " +
          "no ember token, no rgba(var(--ember-rgb), …) and no literal ramp hue, so no " +
          "declared-token spend, free alpha or adjacent hue moved. The :root ember ramp is " +
          "byte-identical.",
      },
    ],
    counts_before: {
      declared_token_spends: 33,
      free_alpha_spends: 13,
      distinct_free_alphas: 9,
      free_alpha_spends_resting: 7,
      free_alpha_spends_pseudo_state_only: 6,
    },
    free_alpha_inventory_before: [
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|background|rgba(var(--ember-rgb), 0.06) !important",
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|border-color|rgba(var(--ember-rgb), 0.42) !important",
      "workbench.css|.wb-btn--primary:disabled|background|rgba(var(--ember-rgb), 0.12) !important",
      "workbench.css|.wb-btn--primary:disabled|border-color|rgba(248, 168, 102, 0.22) !important",
      "workbench.css|.wb-demo-trigger:hover|border-color|rgba(var(--ember-rgb), 0.7)",
      "workbench.css|.wb-demo-trigger|border|1px solid rgba(var(--ember-rgb), 0.34)",
      "workbench.css|.wb-loop__panel--second|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__tag|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__unmatched|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-perception__option:hover|border-color|rgba(222, 111, 56, 0.5)",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|background|rgba(var(--ember-rgb), 0.16) !important",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|border-color|rgba(248, 168, 102, 0.55) !important",
      "workbench.css|.wb-share-consent__panel|border|1px solid rgba(248, 168, 102, 0.22)",
    ],
  },
  {
    date: "2026-09-08",
    reason:
      "authorized source edit on branch claude/site-map-stranger-can-read: the hero compression " +
      "the proof strip used to trigger was restored as standalone rules. One governed source " +
      "moved: styles.css. workbench.css and workbench-app.jsx were not touched, so the chain " +
      "carries them through by silence.",
    fingerprint_before: "5e9523a7d731b657a8f68c6d00c473b9f7dc685c86ba6547ec5b48a3ac13943a",
    fingerprint_after: "3f1de7e1af7f85ea79db5240b31832901af3cc6e7c196e8b7554b423d34d03af",
    authorized_edits: [
      {
        source: "styles.css",
        extraction: "whole file",
        sha256_before: "a9799531084808ecf88a31cf028e0b0d24048b03d6324b2cfdd5567bda387f45",
        sha256_after: "41e58ff1f5d7a2b8f508d52cdcd01cac7aace3616f5b3ddfb27f7cf1a0248012",
        edit:
          "restored the 16 hero-compression rules that the previous reseal recorded as removed " +
          "with the strip. They are re-declared with the same declarations, in the same source " +
          "positions, with the strip condition :has(+ .proof-strip--landing) replaced by " +
          ":has(> .hero__stage), which is always true for the landing hero and carries the same " +
          "one-class specificity — so the cascade weight and order that produced the compressed " +
          "geometry are reproduced rather than re-tuned. The rules declare only min-height, " +
          "display, padding-bottom and margin-bottom. They name no ember token, no " +
          "rgba(var(--ember-rgb), …) and no literal ramp hue, so no declared-token spend, free " +
          "alpha or adjacent hue moved. All 13 free-alpha spends live in workbench.css, which " +
          "this edit does not touch. The :root ember ramp is byte-identical.",
      },
    ],
    counts_before: {
      declared_token_spends: 33,
      free_alpha_spends: 13,
      distinct_free_alphas: 9,
      free_alpha_spends_resting: 7,
      free_alpha_spends_pseudo_state_only: 6,
    },
    free_alpha_inventory_before: [
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|background|rgba(var(--ember-rgb), 0.06) !important",
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|border-color|rgba(var(--ember-rgb), 0.42) !important",
      "workbench.css|.wb-btn--primary:disabled|background|rgba(var(--ember-rgb), 0.12) !important",
      "workbench.css|.wb-btn--primary:disabled|border-color|rgba(248, 168, 102, 0.22) !important",
      "workbench.css|.wb-demo-trigger:hover|border-color|rgba(var(--ember-rgb), 0.7)",
      "workbench.css|.wb-demo-trigger|border|1px solid rgba(var(--ember-rgb), 0.34)",
      "workbench.css|.wb-loop__panel--second|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__tag|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__unmatched|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-perception__option:hover|border-color|rgba(222, 111, 56, 0.5)",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|background|rgba(var(--ember-rgb), 0.16) !important",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|border-color|rgba(248, 168, 102, 0.55) !important",
      "workbench.css|.wb-share-consent__panel|border|1px solid rgba(248, 168, 102, 0.22)",
    ],
  },
  {
    date: "2026-11-03",
    reason:
      "authorized source edit on branch claude/reader-steer-ii-readable, the Reader entry pass " +
      "(founder brief of 2026-11-03, items 1-7): the Reader's mode row became three doors, and " +
      "workbench.css gained the rule that stacks them on a phone. One governed source moved: " +
      "workbench.css. workbench-app.jsx changed in markup and handlers only; its governed " +
      "extraction, the CSS template literals, is byte-identical. styles.css was not touched.",
    fingerprint_before: "d9dcba5f0c5aaa4270674c28f85b8e62198468a6a4d81f11ea1e6f9829f74b6c",
    fingerprint_after: "d725567c4c8b676f70fd750361886d4dd565fe017f6632ed88bd36d57c2719da",
    authorized_edits: [
      {
        source: "workbench.css",
        extraction: "whole file",
        sha256_before: "8e9a0126fec3c766a834d15fa1aec724cfc9b6f5e36832a010ad759ffc46f45b",
        sha256_after: "f5ae335d236459f55e207681a12ca16fcaafff4db06b620578338c36cad50589",
        edit:
          "added one @media (max-width: 600px) block for .wb-reader-v2__modes--doors: flex " +
          "direction, gap, alignment, text-align, and the description's display, margin, size " +
          "and colour, rgba(150, 138, 125, 0.88), which the existing mode-description rule " +
          "already uses. It names no ember token, no rgba(var(--ember-rgb), …) and no literal " +
          "ramp hue, so no declared-token spend, free alpha or adjacent hue moved.",
      },
    ],
    edits_that_moved_no_governed_source: [
      {
        source: "workbench-app.jsx",
        extraction: "CSS template literals only",
        sha256_unchanged: "2a50618370aa4b9e93ffa976970d9e373ce3ae04ebde1748e3b1dff7cb2b0146",
        edit:
          "the three Reader doors above the console, the Imbas / READER bar kept to the legacy " +
          "surface, the headline and subhead, the field label, the privacy line, the standing " +
          "door's labels, and one press handler shared by every door. No CSS template literal " +
          "changed.",
      },
    ],
    counts_before: {
      declared_token_spends: 33,
      free_alpha_spends: 13,
      distinct_free_alphas: 9,
      free_alpha_spends_resting: 7,
      free_alpha_spends_pseudo_state_only: 6,
    },
    free_alpha_inventory_before: [
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|background|rgba(var(--ember-rgb), 0.06) !important",
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|border-color|rgba(var(--ember-rgb), 0.42) !important",
      "workbench.css|.wb-btn--primary:disabled|background|rgba(var(--ember-rgb), 0.12) !important",
      "workbench.css|.wb-btn--primary:disabled|border-color|rgba(248, 168, 102, 0.22) !important",
      "workbench.css|.wb-demo-trigger:hover|border-color|rgba(var(--ember-rgb), 0.7)",
      "workbench.css|.wb-demo-trigger|border|1px solid rgba(var(--ember-rgb), 0.34)",
      "workbench.css|.wb-loop__panel--second|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__tag|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__unmatched|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-perception__option:hover|border-color|rgba(222, 111, 56, 0.5)",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|background|rgba(var(--ember-rgb), 0.16) !important",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|border-color|rgba(248, 168, 102, 0.55) !important",
      "workbench.css|.wb-share-consent__panel|border|1px solid rgba(248, 168, 102, 0.22)",
    ],
  },
  {
    date: "2026-11-03",
    reason:
      "authorized source edit on branch claude/reader-steer-ii-readable, round 3 of the founder " +
      "brief (fix 2): the Reader headline is balanced so its last word never sits alone, and the " +
      "empty answer box is shorter on a phone so the run button sits above the fold at 390x844. " +
      "One governed source moved: workbench.css. workbench-app.jsx changed in markup only (the " +
      "privacy line's link and the compose-stage door stand-down); its CSS template literals are " +
      "byte-identical. styles.css was not touched.",
    fingerprint_before: "d725567c4c8b676f70fd750361886d4dd565fe017f6632ed88bd36d57c2719da",
    fingerprint_after: "039fc2fc641620481cb3c8cca92d740ba6354485413c75c033d3b5bec7c6147b",
    authorized_edits: [
      {
        source: "workbench.css",
        extraction: "whole file",
        sha256_before: "f5ae335d236459f55e207681a12ca16fcaafff4db06b620578338c36cad50589",
        sha256_after: "572179e40b64b5ec4c1f16f7d5df87123dfb5fdebc4ac184dfaf64f962cbab00",
        edit:
          "added text-wrap: balance to .wb-reader-v2__headline, and one @media (max-width: 699px) " +
          "rule giving the answer textarea height and min-height 8rem while :placeholder-shown. " +
          "Neither names an ember token, an rgba(var(--ember-rgb), …) or a literal ramp hue, so no " +
          "declared-token spend, free alpha or adjacent hue moved.",
      },
    ],
    edits_that_moved_no_governed_source: [
      {
        source: "workbench-app.jsx",
        extraction: "CSS template literals only",
        sha256_unchanged: "2a50618370aa4b9e93ffa976970d9e373ce3ae04ebde1748e3b1dff7cb2b0146",
        edit:
          "the privacy line links \"kept in Imbas's records\" to /retention.html, and the late chip " +
          "door stands down on the compose stage by founder ruling. No CSS template literal changed.",
      },
    ],
    counts_before: {
      declared_token_spends: 33,
      free_alpha_spends: 13,
      distinct_free_alphas: 9,
      free_alpha_spends_resting: 7,
      free_alpha_spends_pseudo_state_only: 6,
    },
    free_alpha_inventory_before: [
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|background|rgba(var(--ember-rgb), 0.06) !important",
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|border-color|rgba(var(--ember-rgb), 0.42) !important",
      "workbench.css|.wb-btn--primary:disabled|background|rgba(var(--ember-rgb), 0.12) !important",
      "workbench.css|.wb-btn--primary:disabled|border-color|rgba(248, 168, 102, 0.22) !important",
      "workbench.css|.wb-demo-trigger:hover|border-color|rgba(var(--ember-rgb), 0.7)",
      "workbench.css|.wb-demo-trigger|border|1px solid rgba(var(--ember-rgb), 0.34)",
      "workbench.css|.wb-loop__panel--second|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__tag|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__unmatched|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-perception__option:hover|border-color|rgba(222, 111, 56, 0.5)",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|background|rgba(var(--ember-rgb), 0.16) !important",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|border-color|rgba(248, 168, 102, 0.55) !important",
      "workbench.css|.wb-share-consent__panel|border|1px solid rgba(248, 168, 102, 0.22)",
    ],
  },
  {
    date: "2026-11-04",
    reason:
      "authorized source edit on branch claude/updates-hero-share (founder brief of 2026-11-04, " +
      "item 2): the homepage H1 is sized for its four words on phones. One governed source moved: " +
      "styles.css. workbench.css and workbench-app.jsx were not touched, so the chain carries them " +
      "through by silence.",
    fingerprint_before: "039fc2fc641620481cb3c8cca92d740ba6354485413c75c033d3b5bec7c6147b",
    fingerprint_after: "2d41558dc772457adf4b85c5eaabe6468425b86872a2a9e50aafadeb9d92740c",
    authorized_edits: [
      {
        source: "styles.css",
        extraction: "whole file",
        sha256_before: "41e58ff1f5d7a2b8f508d52cdcd01cac7aace3616f5b3ddfb27f7cf1a0248012",
        sha256_after: "b3da496085f7e7e0d966ac8445f8f7e506da7b8a862feebc7b76651f92e6556c",
        edit:
          "in the two @media (max-width: 699px) rules for main > .hero .hero__subhead-line, font-size " +
          "becomes clamp(1.25rem, 5.6vw, 1.375rem) and color becomes var(--ink-primary), replacing " +
          "rgba(242, 232, 220, 0.92) and rgba(220, 212, 198, 0.82), with a comment. --ink-primary is " +
          "an ink token, not an ember token, and neither replaced value was on the ember ramp, so no " +
          "declared-token spend, free alpha or adjacent hue moved. The :root ember ramp is " +
          "byte-identical.",
      },
    ],
    counts_before: {
      declared_token_spends: 33,
      free_alpha_spends: 13,
      distinct_free_alphas: 9,
      free_alpha_spends_resting: 7,
      free_alpha_spends_pseudo_state_only: 6,
    },
    free_alpha_inventory_before: [
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|background|rgba(var(--ember-rgb), 0.06) !important",
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|border-color|rgba(var(--ember-rgb), 0.42) !important",
      "workbench.css|.wb-btn--primary:disabled|background|rgba(var(--ember-rgb), 0.12) !important",
      "workbench.css|.wb-btn--primary:disabled|border-color|rgba(248, 168, 102, 0.22) !important",
      "workbench.css|.wb-demo-trigger:hover|border-color|rgba(var(--ember-rgb), 0.7)",
      "workbench.css|.wb-demo-trigger|border|1px solid rgba(var(--ember-rgb), 0.34)",
      "workbench.css|.wb-loop__panel--second|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__tag|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__unmatched|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-perception__option:hover|border-color|rgba(222, 111, 56, 0.5)",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|background|rgba(var(--ember-rgb), 0.16) !important",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|border-color|rgba(248, 168, 102, 0.55) !important",
      "workbench.css|.wb-share-consent__panel|border|1px solid rgba(248, 168, 102, 0.22)",
    ],
  },
  {
    date: "2026-11-10",
    reason:
      "authorized source edit on branch claude/homepage-outreach (founder brief \"Homepage: ready " +
      "for outreach\", item 1, the reply block): the rules the reply block uses move out of " +
      "advisory.html's inline style into styles.css, and the block's own three rules are added. " +
      "One governed source moved: styles.css. workbench.css and workbench-app.jsx were not " +
      "touched, so the chain carries them through by silence.",
    fingerprint_before: "2d41558dc772457adf4b85c5eaabe6468425b86872a2a9e50aafadeb9d92740c",
    fingerprint_after: "e7e2acea64120dc49de49e72954d0db9adfccb63b19800fc07f2a14ab94baa9f",
    authorized_edits: [
      {
        source: "styles.css",
        extraction: "whole file",
        sha256_before: "b3da496085f7e7e0d966ac8445f8f7e506da7b8a862feebc7b76651f92e6556c",
        sha256_after: "2b56b705eff7794fa951d2bc263cbce508415ceda826e75c54c9747173c57453",
        edit:
          "a block appended at the end of the file: .adv-actions, .adv-btn, .adv-btn:hover, " +
          ".adv-textlink, .adv-textlink:hover and .adv-close__addr, moved verbatim from " +
          "advisory.html, with .adv-btn's 600px full-width rule; and .reply-block .adv-close__addr, " +
          "its adjacent-sibling margin and .reply-block__select, which set user-select and one " +
          "margin. The moved .adv-btn carries var(--ember) and rgba(var(--ember-rgb), 0.34), and " +
          ".adv-textlink:hover carries var(--ember); none of those selectors reaches the governed " +
          "region, so no declared-token spend, free alpha or adjacent hue moved. The :root ember " +
          "ramp is byte-identical.",
      },
    ],
    counts_before: {
      declared_token_spends: 33,
      free_alpha_spends: 13,
      distinct_free_alphas: 9,
      free_alpha_spends_resting: 7,
      free_alpha_spends_pseudo_state_only: 6,
    },
    free_alpha_inventory_before: [
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|background|rgba(var(--ember-rgb), 0.06) !important",
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|border-color|rgba(var(--ember-rgb), 0.42) !important",
      "workbench.css|.wb-btn--primary:disabled|background|rgba(var(--ember-rgb), 0.12) !important",
      "workbench.css|.wb-btn--primary:disabled|border-color|rgba(248, 168, 102, 0.22) !important",
      "workbench.css|.wb-demo-trigger:hover|border-color|rgba(var(--ember-rgb), 0.7)",
      "workbench.css|.wb-demo-trigger|border|1px solid rgba(var(--ember-rgb), 0.34)",
      "workbench.css|.wb-loop__panel--second|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__tag|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__unmatched|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-perception__option:hover|border-color|rgba(222, 111, 56, 0.5)",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|background|rgba(var(--ember-rgb), 0.16) !important",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|border-color|rgba(248, 168, 102, 0.55) !important",
      "workbench.css|.wb-share-consent__panel|border|1px solid rgba(248, 168, 102, 0.22)",
    ],
  },
  {
    date: "2026-11-10",
    reason:
      "authorized source edit on branch claude/homepage-outreach (founder brief \"Homepage: ready " +
      "for outreach\", item 2, the homepage): the person, reviews and closing blocks the homepage " +
      "reuses move out of advisory.html's inline style into styles.css, as the brief directs, " +
      "with two new rules. One governed source moved: styles.css. workbench.css and " +
      "workbench-app.jsx were not touched, so the chain carries them through by silence.",
    fingerprint_before: "e7e2acea64120dc49de49e72954d0db9adfccb63b19800fc07f2a14ab94baa9f",
    fingerprint_after: "65c017bba3edcb6af0c96d26037019dee2d0eeba73f7c19b47b29b41a28f13fb",
    authorized_edits: [
      {
        source: "styles.css",
        extraction: "whole file",
        sha256_before: "2b56b705eff7794fa951d2bc263cbce508415ceda826e75c54c9747173c57453",
        sha256_after: "c9b698c3a879c5167b420c07cbb36a0d0d23710d07172a521ec12e5719d53e65",
        edit:
          "a second block appended at the end of the file: .adv-wrap, .adv-label, .adv-intro, the " +
          "person rules (.adv-who through .adv-stats span), the review rules (.adv-quotes and its " +
          "children), the closing rules (.adv-close h2, __note, __free, .adv-close .adv-actions) " +
          "and their 860px and 600px rules, moved from advisory.html. Two selectors changed in the " +
          "move: .adv-band h2 became .adv-wrap h2, and .adv-close became section.adv-close. Two " +
          "rules are new: .adv-place and .adv-actions + .adv-free, set in mono and display type " +
          "with ink tokens only. No rule in the block names an ember token or an ember hue, and " +
          "none reaches the governed region, so no declared-token spend, free alpha or adjacent " +
          "hue moved. The :root ember ramp is byte-identical.",
      },
    ],
    counts_before: {
      declared_token_spends: 33,
      free_alpha_spends: 13,
      distinct_free_alphas: 9,
      free_alpha_spends_resting: 7,
      free_alpha_spends_pseudo_state_only: 6,
    },
    free_alpha_inventory_before: [
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|background|rgba(var(--ember-rgb), 0.06) !important",
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|border-color|rgba(var(--ember-rgb), 0.42) !important",
      "workbench.css|.wb-btn--primary:disabled|background|rgba(var(--ember-rgb), 0.12) !important",
      "workbench.css|.wb-btn--primary:disabled|border-color|rgba(248, 168, 102, 0.22) !important",
      "workbench.css|.wb-demo-trigger:hover|border-color|rgba(var(--ember-rgb), 0.7)",
      "workbench.css|.wb-demo-trigger|border|1px solid rgba(var(--ember-rgb), 0.34)",
      "workbench.css|.wb-loop__panel--second|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__tag|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__unmatched|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-perception__option:hover|border-color|rgba(222, 111, 56, 0.5)",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|background|rgba(var(--ember-rgb), 0.16) !important",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|border-color|rgba(248, 168, 102, 0.55) !important",
      "workbench.css|.wb-share-consent__panel|border|1px solid rgba(248, 168, 102, 0.22)",
    ],
  },
  {
    date: "2026-11-10",
    reason:
      "authorized source edit on branch claude/homepage-outreach (founder ruling of 2026-11-10 " +
      "withdrawing item 2 of \"Homepage: ready for outreach\" and restoring the homepage to " +
      "master): no rule in the shared Advisory blocks was used by the homepage alone, so none is " +
      "removed; the three comments that described homepage reuse now describe Advisory and " +
      "Contact. One governed source moved: styles.css. workbench.css and workbench-app.jsx were " +
      "not touched, so the chain carries them through by silence.",
    fingerprint_before: "65c017bba3edcb6af0c96d26037019dee2d0eeba73f7c19b47b29b41a28f13fb",
    fingerprint_after: "e1369eb4221f03783998d9d4d1cf8429aa22ee0f27ac2e8bc702d075fe05c151",
    authorized_edits: [
      {
        source: "styles.css",
        extraction: "whole file",
        sha256_before: "c9b698c3a879c5167b420c07cbb36a0d0d23710d07172a521ec12e5719d53e65",
        sha256_after: "0ec4220cee481686883c590494670b3f51b4dae88add98921a85bd70363643b4",
        edit:
          "comment text only, in three comments of the two blocks appended earlier on this branch: " +
          "the section heading, the reply-block comment and the person/reviews/close comment no " +
          "longer say the homepage reuses these rules. No selector, property or value changed, so " +
          "no declared-token spend, free alpha or adjacent hue moved. The :root ember ramp is " +
          "byte-identical.",
      },
    ],
    counts_before: {
      declared_token_spends: 33,
      free_alpha_spends: 13,
      distinct_free_alphas: 9,
      free_alpha_spends_resting: 7,
      free_alpha_spends_pseudo_state_only: 6,
    },
    free_alpha_inventory_before: [
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|background|rgba(var(--ember-rgb), 0.06) !important",
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|border-color|rgba(var(--ember-rgb), 0.42) !important",
      "workbench.css|.wb-btn--primary:disabled|background|rgba(var(--ember-rgb), 0.12) !important",
      "workbench.css|.wb-btn--primary:disabled|border-color|rgba(248, 168, 102, 0.22) !important",
      "workbench.css|.wb-demo-trigger:hover|border-color|rgba(var(--ember-rgb), 0.7)",
      "workbench.css|.wb-demo-trigger|border|1px solid rgba(var(--ember-rgb), 0.34)",
      "workbench.css|.wb-loop__panel--second|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__tag|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__unmatched|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-perception__option:hover|border-color|rgba(222, 111, 56, 0.5)",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|background|rgba(var(--ember-rgb), 0.16) !important",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|border-color|rgba(248, 168, 102, 0.55) !important",
      "workbench.css|.wb-share-consent__panel|border|1px solid rgba(248, 168, 102, 0.22)",
    ],
  },
  // Fix G of the PR 1 handoff moved styles.css. The same branch also edited workbench-app.jsx
  // (fix F), and that file's governed extraction did not move. It is recorded below, so a
  // later reader does not infer a second contribution from the branch's diff.
  {
    date: "2026-12-22",
    reason:
      "authorized source edit in commit 608afed on branch claude/adoring-hypatia-dn7l5e (PR #273), " +
      "fix G of the PR 1 handoff the founder sent on 2026-12-22: the model lists and citations fit " +
      "a 320px screen, and three research-page labels reach 6:1. One governed source moved: " +
      "styles.css. workbench.css was not touched, so the chain carries it through by silence. " +
      "workbench-app.jsx was edited on the same branch, by fix F in commit cca1aa6, and its " +
      "governed extraction did not move.",
    fingerprint_before: "e1369eb4221f03783998d9d4d1cf8429aa22ee0f27ac2e8bc702d075fe05c151",
    fingerprint_after: "0b0f47fec5bae81eaa7bbb1410015d89e3f4128ac37dee574506ca517e40daac",
    authorized_edits: [
      {
        source: "styles.css",
        extraction: "whole file",
        sha256_before: "0ec4220cee481686883c590494670b3f51b4dae88add98921a85bd70363643b4",
        sha256_after: "66f3581d7fd4d10d7c94caedb73b18a0ef5a7ebdfdb53bcd7c9a1def6a323e9d",
        edit:
          "removed opacity: var(--mono-min-opacity) from .experience-intake__form-label and " +
          ".experience-capture__label, which keep color: var(--ink-secondary); added white-space: " +
          "normal for .archive--home-preview .hp-arc-metrics__item--scope inside @media (max-width: " +
          "900px) and for .page--archive .arc-stat-strip__metric--scope inside @media (max-width: " +
          "699px); added .page__section#cite-this p { overflow-wrap: anywhere }; and put a comment " +
          "above each. --ink-secondary is an ink token, not an ember token. No added or removed line " +
          "names an ember token, an rgba value or a hex colour, and none of these selectors reaches " +
          "the governed region, so no declared-token spend, free alpha or adjacent hue moved. The " +
          ":root ember ramp is byte-identical.",
      },
    ],
    edits_that_moved_no_governed_source: [
      {
        source: "workbench-app.jsx",
        extraction:
          "CSS template literals: WORKBENCH_A11Y_CSS, WORKBENCH_RESULT_GAP_CSS, " +
          "WORKBENCH_RESULT_LAYOUT_CSS, WORKBENCH_FLOW_CSS, WORKBENCH_TERMS_CSS",
        sha256_unchanged: "2a50618370aa4b9e93ffa976970d9e373ce3ae04ebde1748e3b1dff7cb2b0146",
        edit:
          "commit cca1aa6, fix F of the same handoff: the Reader's privacy notice became a paragraph " +
          "that carries the retention link, followed by the toggle, so the link no longer sits inside " +
          "the summary. JSX markup only. The five CSS template literals this census extracts are " +
          "byte-identical.",
      },
    ],
    counts_before: {
      declared_token_spends: 33,
      free_alpha_spends: 13,
      distinct_free_alphas: 9,
      free_alpha_spends_resting: 7,
      free_alpha_spends_pseudo_state_only: 6,
    },
    free_alpha_inventory_before: [
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|background|rgba(var(--ember-rgb), 0.06) !important",
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|border-color|rgba(var(--ember-rgb), 0.42) !important",
      "workbench.css|.wb-btn--primary:disabled|background|rgba(var(--ember-rgb), 0.12) !important",
      "workbench.css|.wb-btn--primary:disabled|border-color|rgba(248, 168, 102, 0.22) !important",
      "workbench.css|.wb-demo-trigger:hover|border-color|rgba(var(--ember-rgb), 0.7)",
      "workbench.css|.wb-demo-trigger|border|1px solid rgba(var(--ember-rgb), 0.34)",
      "workbench.css|.wb-loop__panel--second|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__tag|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__unmatched|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-perception__option:hover|border-color|rgba(222, 111, 56, 0.5)",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|background|rgba(var(--ember-rgb), 0.16) !important",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|border-color|rgba(248, 168, 102, 0.55) !important",
      "workbench.css|.wb-share-consent__panel|border|1px solid rgba(248, 168, 102, 0.22)",
    ],
  },
  // Changes J and O of the PR 2 final pass moved styles.css. Change T edited workbench-app.jsx
  // on the same branch, and that file's governed extraction did not move. It is recorded
  // below, so a later reader does not infer a second contribution from the branch's diff.
  {
    date: "2026-12-23",
    reason:
      "authorized source edits in commits 6813e99 and 94a9232 on branch " +
      "claude/imbas-site-pr2-final-dfce57 (PR 2 final pass), changes J and O of the PR 2 handoff " +
      "the founder sent on 2026-12-23: the business pages' text links, the footer's last line and " +
      "the phone menu's links reach a 44px tap height, and About, Tools and Contact take the " +
      "business pages' scale through one modifier on the plain template. One governed source " +
      "moved: styles.css. workbench.css was not touched, so the chain carries it through by " +
      "silence. workbench-app.jsx was edited on the same branch, by change T in commit 6d49d11, " +
      "and its governed extraction did not move.",
    fingerprint_before: "0b0f47fec5bae81eaa7bbb1410015d89e3f4128ac37dee574506ca517e40daac",
    fingerprint_after: "b72149db3d2cf19a21f7680226c946b3784d86e0e1248c40e305fdb1bf2cac54",
    authorized_edits: [
      {
        source: "styles.css",
        extraction: "whole file",
        sha256_before: "66f3581d7fd4d10d7c94caedb73b18a0ef5a7ebdfdb53bcd7c9a1def6a323e9d",
        sha256_after: "3d55a9fa86d41d8e31d1ed5e0b5340ea12e06067c7b0aa2126151f52dce7d083",
        edit:
          "6813e99 (J): .adv-textlink became a 44px inline-flex box with its underline drawn as a " +
          "text decoration in var(--line-strong), and its :hover sets text-decoration-color instead of " +
          "border-bottom-color, both var(--ember); added .adv-terms a and .site-footer__meta a as 44px " +
          "boxes with :hover { text-decoration-color: var(--ember) }, and #primary-nav.is-open > a at " +
          "min-height 44px inside @media (max-width: 900px). 94a9232 (O): added the .page--business " +
          "block before LEGIBILITY FLOORS, whose link rules name var(--ember) only in :hover and " +
          ":focus-visible states. Every selector added or changed lives on the site's page chrome, the " +
          "business pages and Contact; none reaches the governed region, so no declared-token spend, " +
          "free alpha or adjacent hue moved. The :root ember ramp is byte-identical.",
      },
    ],
    edits_that_moved_no_governed_source: [
      {
        source: "workbench-app.jsx",
        extraction:
          "CSS template literals: WORKBENCH_A11Y_CSS, WORKBENCH_RESULT_GAP_CSS, " +
          "WORKBENCH_RESULT_LAYOUT_CSS, WORKBENCH_FLOW_CSS, WORKBENCH_TERMS_CSS",
        sha256_unchanged: "2a50618370aa4b9e93ffa976970d9e373ce3ae04ebde1748e3b1dff7cb2b0146",
        edit:
          "commit 6d49d11, change T of the same handoff: the Reader's own limit sentence, rendered by " +
          "ReaderLimitNote at the foot of a finished check and in the Steer door's comparison, with " +
          "the existing post-privacy class. JSX markup only. The five CSS template literals this " +
          "census extracts are byte-identical.",
      },
    ],
    counts_before: {
      declared_token_spends: 33,
      free_alpha_spends: 13,
      distinct_free_alphas: 9,
      free_alpha_spends_resting: 7,
      free_alpha_spends_pseudo_state_only: 6,
    },
    free_alpha_inventory_before: [
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|background|rgba(var(--ember-rgb), 0.06) !important",
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|border-color|rgba(var(--ember-rgb), 0.42) !important",
      "workbench.css|.wb-btn--primary:disabled|background|rgba(var(--ember-rgb), 0.12) !important",
      "workbench.css|.wb-btn--primary:disabled|border-color|rgba(248, 168, 102, 0.22) !important",
      "workbench.css|.wb-demo-trigger:hover|border-color|rgba(var(--ember-rgb), 0.7)",
      "workbench.css|.wb-demo-trigger|border|1px solid rgba(var(--ember-rgb), 0.34)",
      "workbench.css|.wb-loop__panel--second|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__tag|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__unmatched|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-perception__option:hover|border-color|rgba(222, 111, 56, 0.5)",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|background|rgba(var(--ember-rgb), 0.16) !important",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|border-color|rgba(248, 168, 102, 0.55) !important",
      "workbench.css|.wb-share-consent__panel|border|1px solid rgba(248, 168, 102, 0.22)",
    ],
  },
  // The Reader's capacity state took a recorded example in the 2026-12-30 site pass. Every value
  // below was computed from the committed artifact and the files it names.
  {
    date: "2026-12-30",
    reason: "authorized source edit in commit 463b452 on branch claude/imbas-site-pass-786882, item 10 of the site-pass brief the founder sent on 2026-12-30: when the server reports capacity, the Reader's result panel offers the existing recorded example, and the paragraph above it says it comes from an earlier run. One governed source moved: workbench.css. styles.css was not touched, and workbench-app.jsx was edited in the same commit without moving its governed extraction.",
    fingerprint_before: "b72149db3d2cf19a21f7680226c946b3784d86e0e1248c40e305fdb1bf2cac54",
    fingerprint_after: "e40fceb8e2ed191abb53eb8a1f53425d8ca93e1af19031b73eb1e1ebd73dc793",
    authorized_edits: [
      {
        source: "workbench.css",
        extraction: "whole file",
        sha256_before: "572179e40b64b5ec4c1f16f7d5df87123dfb5fdebc4ac184dfaf64f962cbab00",
        sha256_after: "a3d7755af50b0af83d52b4ca94d1d954a18eb4a59754a06f4242776540ce3ae5",
        edit: "added .wb-reader-result__recorded, one image rule: display, width, max-width, height, a 1px var(--line-soft) border and a radius. No rule names an ember token or an ember hue, so no declared-token spend, free alpha or adjacent hue moved.",
      }
    ],
    edits_that_moved_no_governed_source: [
      {
        source: "workbench-app.jsx",
        extraction: "CSS template literals: WORKBENCH_A11Y_CSS, WORKBENCH_RESULT_GAP_CSS, WORKBENCH_RESULT_LAYOUT_CSS, WORKBENCH_FLOW_CSS, WORKBENCH_TERMS_CSS",
        sha256_unchanged: "2a50618370aa4b9e93ffa976970d9e373ce3ae04ebde1748e3b1dff7cb2b0146",
        edit: "ReaderResultBlock renders the recorded example's image inside the read sections, and one more sentence in the fallback paragraph, when readerFallbackIsConfirmedCapacity is true. JSX markup, one reason list and one sentence only. The five CSS template literals this census extracts are byte-identical.",
      }
    ],
    counts_before: {
      declared_token_spends: 33,
      free_alpha_spends: 13,
      distinct_free_alphas: 9,
      free_alpha_spends_resting: 7,
      free_alpha_spends_pseudo_state_only: 6,
    },
    free_alpha_inventory_before: [
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|background|rgba(var(--ember-rgb), 0.06) !important",
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|border-color|rgba(var(--ember-rgb), 0.42) !important",
      "workbench.css|.wb-btn--primary:disabled|background|rgba(var(--ember-rgb), 0.12) !important",
      "workbench.css|.wb-btn--primary:disabled|border-color|rgba(248, 168, 102, 0.22) !important",
      "workbench.css|.wb-demo-trigger:hover|border-color|rgba(var(--ember-rgb), 0.7)",
      "workbench.css|.wb-demo-trigger|border|1px solid rgba(var(--ember-rgb), 0.34)",
      "workbench.css|.wb-loop__panel--second|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__tag|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__unmatched|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-perception__option:hover|border-color|rgba(222, 111, 56, 0.5)",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|background|rgba(var(--ember-rgb), 0.16) !important",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|border-color|rgba(248, 168, 102, 0.55) !important",
      "workbench.css|.wb-share-consent__panel|border|1px solid rgba(248, 168, 102, 0.22)",
    ]
  },
];

// ── The population-reseal rule ───────────────────────────────────────────────
// The fingerprint hashes four fields and two of them move for unrelated reasons. A governed
// source hash moves when someone edits a stylesheet. The governed scenario population moves
// when someone adds a board scenario, because governedScenarios() returns the whole registry
// — this census consumes the registry as a population, not as a source.
//
// Until 2026-08-23 only the first had a rule, and the second inherited it. A pass that added
// three scenarios found the seal red, PROVENANCE_RESEAL_RULE demanding the source whose hash
// moved, and no source whose hash had moved. Both doors were shut: write the reseal and it
// names an edit that did not happen, write nothing and the artifact stays behind the
// instrument. It stopped and reported instead, and this is the ruling that came back.
export const POPULATION_RESEAL_RULE = {
  disposition: "ruled — founder ruling of 2026-08-23, recorded against the Input Integrity acceptance",

  // Verbatim.
  ruling: {
    date: "2026-08-23",
    authority: "founder",
    recorded_against: "Input Integrity baseline acceptance — the census population gap",
    text:
      "The census conflates two distinct provenance events inside one fingerprint: governed " +
      "source movement and governed scenario-population movement. The existing reseal rule " +
      "remains unchanged and governs the first. A population reseal governs the second, and " +
      "it is not permission to loosen the census: it is eligible only when every governed " +
      "source hash is byte-identical, every measured count is identical, every governed " +
      "inventory line is identical, the only fingerprint input that changed is the governed " +
      "scenario population, the exact additions and removals are enumerated, each added " +
      "scenario's governed-region disposition is recorded, the movement is tied to an " +
      "explicit founder-authorized product or QA change, and no existing scenario disappears " +
      "or changes classification silently. Do not fabricate an authorized source edit where " +
      "no governed source hash moved.",
    eligibility: [
      "every governed source hash byte-identical before and after;",
      "every measured count identical;",
      "every governed inventory line identical;",
      "the only fingerprint input that changed is the governed scenario population;",
      "the exact scenario additions and removals enumerated;",
      "each added scenario's governed-region disposition recorded;",
      "the population movement tied to an explicit founder-authorized product or QA change;",
      "no existing scenario disappears or changes classification silently.",
    ],
  },

  // The route the ruling above opened closed itself on its own second use. Verbatim.
  amendment: {
    date: "2026-08-24",
    authority: "founder",
    recorded_against: "the homepage and Advisory board coverage — the stacked population move",
    text:
      "A superseded population reseal is validated against the population it claims to have " +
      "produced (population_before + scenarios_added − scenarios_removed). Only the newest " +
      "entry must reproduce the live population. The array stays append-only.",
    guarantees_that_survive: [
      "a record cannot claim a move it did not make;",
      "the newest entry must reproduce the live population exactly;",
      "--write still refuses population movement that has no appended record;",
      "no entry is deleted, moved, or rewritten.",
    ],
    // Nothing new is stored to carry this. Each entry already names what it started from,
    // what it added and what it removed, which is the whole of what a link needs.
    chain_continuity:
      "Each entry's population_before equals the population produced by the entry before it, " +
      "and the newest entry's produced population equals the live one. populationResealChain() " +
      "asserts both from the fields the records already carry.",
  },

  // The amendment above fixed one dimension and left the same defect standing in the other:
  // conditions 6 and 8 went on asking every entry about today's governed-region state. Verbatim.
  region_amendment: {
    date: "2026-08-24",
    authority: "founder",
    recorded_against: "the region dimension of the reseal law — superseded receipts asked about live region state",
    text:
      "Apply the ratified historical-receipt semantics to the region dimension. The newest " +
      "entry keeps every live-anchored region check unchanged: dispositions measured against " +
      "live, retained-scenario reclassification checked against live, produced region state " +
      "equal to live.scenariosRenderingRegion. A superseded entry is not asked about live " +
      "region state anywhere: not in condition 6, not in condition 8, not in any test. The " +
      "chain carries it: each entry's region_rendering_before must equal the prior entry's " +
      "producedRegion, and the newest producedRegion must equal live. The array remains " +
      "append-only. The ratified population semantics do not move.",
    derivation:
      "producedRegion(record) = region_rendering_before, minus scenarios_removed, plus each " +
      "added scenario whose recorded renders_region disposition is true, canonicalized.",
    // Recorded as law, not as a gap to be closed by the next pass that trips over it.
    deliberate_closure:
      "A retained scenario's region reclassification is not expressible by any record field, " +
      "and you will not invent one. When a real reclassification first happens, the chain " +
      "breaks at that link, --write refuses, and the finding comes to the gate for a ruling " +
      "that will define how such a transition is enumerated, against the real case. That is " +
      "intended instrument behavior, not a defect.",
    // Why no superseded reclassification check ships: for a valid record an addition cannot
    // already be in population_before (condition 5 refuses it), so producedRegion agrees with
    // region_rendering_before on every retained scenario. Checking a superseded entry against
    // its own produced region would assert nothing. Scoped to isNewest exactly as vanished is.
    why_no_superseded_reclassification_check:
      "It would be vacuous. A superseded entry's produced region agrees with its own " +
      "region_rendering_before on every retained scenario by construction, so the check would " +
      "compare a value with itself. The cross-record question is the chain's.",
  },

  what_this_is_not:
    "This is not a second way to reach the same door. A population reseal carries no authority " +
    "over a measured value and none over a source hash. If a governed source moved, this is the " +
    "wrong route and the source rule governs; if any count or inventory line moved, neither " +
    "route is open and the difference is a finding to report.",

  standing_instruction:
    "The two routes are told apart by the evidence they carry, and neither may satisfy the " +
    "other. A record that carries both is refused rather than read twice. Before recording a " +
    "population reseal, run --check and confirm the fingerprint line stands alone; then confirm " +
    "which of its inputs moved, because a fingerprint line alone still does not say which rule " +
    "governs.",
};

// A population reseal proves its case with the scenario population; a source reseal proves
// its case with a hash delta. Keeping the key sets disjoint is what makes "neither route may
// satisfy the other" a property of the data rather than a habit of the reader — a record
// carrying both would satisfy whichever check ran first.
export const SOURCE_RESEAL_EVIDENCE_KEYS = ["authorized_edits", "edits_that_moved_no_governed_source"];
export const POPULATION_RESEAL_EVIDENCE_KEYS = [
  "population_before",
  "scenarios_added",
  "scenarios_removed",
  "added_scenario_dispositions",
  "region_rendering_before",
  "sources_unchanged",
];

// Every population reseal this artifact has carried, appended, never rewritten. As with the
// source reseals, the identity evidence beside each entry is COMPUTED at write time against
// the live measurement, so an entry cannot claim a population the instrument does not drive
// or an identity it does not reproduce.
export const POPULATION_RESEALS = [
  {
    date: "2026-08-23",
    authorizing_change:
      "PR #131, branch claude/input-integrity-surface — the Input Integrity route registered its " +
      "three states on the acceptance board. governedScenarios() is the board registry, so the " +
      "census population grew with it. The route renders no .wb-reader-v2__result region and " +
      "input-integrity.css is deliberately outside this census's source list, so the route " +
      "contributes no ember spend to measure.",
    fingerprint_before: "2195fcd9d4b888665e3f9ad68eff9b0ced6b9954f8c378bb6918ce85e39e2229",
    fingerprint_after: "6ac3134106ac7de7c823b53d4ea86bd49fd7cf507192d7649cab208ece773967",
    population_before: [
      "chip-arrival", "chips-from-inspection", "claim-authorized-match", "claim-authorized-mismatch",
      "claim-client-declaration", "claim-unrecognized-source", "curated-readout", "deposit-fixture",
      "export-paired", "export-single", "first-load", "paired-empty", "paired-legacy",
      "paired-legacy-rows", "paired-matched", "paired-rejected-snippet", "paired-unmatched",
      "provenance-complete", "provenance-partial", "public-example", "public-example-provenance",
      "read-capacity", "read-error", "read-in-flight", "register-overflow",
      "register-overflow-expanded", "share-consent", "share-legacy", "share-not-found",
      "share-paired-no-model", "share-receipt", "share-single", "share-single-empty",
      "single-empty", "single-empty-read", "single-findings",
    ],
    scenarios_added: ["input-integrity-intake", "input-integrity-sample", "input-integrity-zero"],
    scenarios_removed: [],
    // The disposition of each addition against the governed region, recorded because a
    // scenario that DID render the region would move counts, and a reseal is not the place
    // that gets discovered.
    added_scenario_dispositions: [
      { scenario: "input-integrity-intake", renders_region: false, note: "input-integrity.html before a file — the Reader result region is not on this page." },
      { scenario: "input-integrity-sample", renders_region: false, note: "input-integrity.html after the sample PDF surfaces a finding — still no Reader result region." },
      { scenario: "input-integrity-zero", renders_region: false, note: "input-integrity.html after a file that surfaces nothing — still no Reader result region." },
    ],
    // Which scenarios rendered the region BEFORE, so a swap that holds the count at 24 while
    // changing which scenarios make it up is caught. A count alone would not see that.
    region_rendering_before: [
      "chips-from-inspection", "claim-authorized-match", "claim-authorized-mismatch",
      "claim-client-declaration", "claim-unrecognized-source", "deposit-fixture", "export-paired",
      "export-single", "paired-empty", "paired-legacy", "paired-legacy-rows", "paired-matched",
      "paired-rejected-snippet", "paired-unmatched", "provenance-complete", "provenance-partial",
      "read-capacity", "read-error", "register-overflow", "register-overflow-expanded",
      "share-consent", "single-empty", "single-empty-read", "single-findings",
    ],
    // No sha256_before/sha256_after pair, because no hash moved. Each entry is one hash,
    // asserted to be where the source both started and ended, and checked against the live
    // extraction at write time.
    sources_unchanged: [
      { path: "styles.css", extraction: "whole file", sha256: "210fd6d5d1ffad0c4ce520251877c93ce6ff2b1595235507c3805c47d862b48d" },
      { path: "workbench.css", extraction: "whole file", sha256: "5241926ea97f88d52dd5fe9b703152cca4c229d17e484f9b74ba11c6d588822d" },
      { path: "workbench-app.jsx", extraction: "CSS template literals only", sha256: "2a50618370aa4b9e93ffa976970d9e373ce3ae04ebde1748e3b1dff7cb2b0146" },
    ],
    counts_before: {
      declared_token_spends: 33,
      free_alpha_spends: 13,
      distinct_free_alphas: 9,
      free_alpha_spends_resting: 7,
      free_alpha_spends_pseudo_state_only: 6,
    },
    free_alpha_inventory_before: [
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|background|rgba(var(--ember-rgb), 0.06) !important",
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|border-color|rgba(var(--ember-rgb), 0.42) !important",
      "workbench.css|.wb-btn--primary:disabled|background|rgba(var(--ember-rgb), 0.12) !important",
      "workbench.css|.wb-btn--primary:disabled|border-color|rgba(248, 168, 102, 0.22) !important",
      "workbench.css|.wb-demo-trigger:hover|border-color|rgba(var(--ember-rgb), 0.7)",
      "workbench.css|.wb-demo-trigger|border|1px solid rgba(var(--ember-rgb), 0.34)",
      "workbench.css|.wb-loop__panel--second|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__tag|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__unmatched|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-perception__option:hover|border-color|rgba(222, 111, 56, 0.5)",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|background|rgba(var(--ember-rgb), 0.16) !important",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|border-color|rgba(248, 168, 102, 0.55) !important",
      "workbench.css|.wb-share-consent__panel|border|1px solid rgba(248, 168, 102, 0.22)",
    ],
  },
  {
    date: "2026-08-24",
    authorizing_change:
      "Branch claude/practical-elion-94731d — the homepage and Advisory registered four states on " +
      "the acceptance board ahead of their structural rebuilds, so a rebuild reseals a named frame " +
      "rather than discovering the old one was never photographed. governedScenarios() is the board " +
      "registry, so the census population grew with it. All four are document surfaces on " +
      "index.html and advisory.html; neither page mounts the workbench, so none of them renders a " +
      ".wb-reader-v2__result region and none contributes ember spend to measure. Nothing under this " +
      "census's source list was edited: styles.css, workbench.css and workbench-app.jsx are " +
      "byte-identical to the hashes the previous entry recorded.",
    fingerprint_before: "6ac3134106ac7de7c823b53d4ea86bd49fd7cf507192d7649cab208ece773967",
    fingerprint_after: "c3b0c9bcf58638c30c0eab560c065e31e7b58eea7df5654c1c98f028f0e9d9a6",
    population_before: [
      "chip-arrival", "chips-from-inspection", "claim-authorized-match", "claim-authorized-mismatch",
      "claim-client-declaration", "claim-unrecognized-source", "curated-readout", "deposit-fixture",
      "export-paired", "export-single", "first-load", "input-integrity-intake",
      "input-integrity-sample", "input-integrity-zero", "paired-empty", "paired-legacy",
      "paired-legacy-rows", "paired-matched", "paired-rejected-snippet", "paired-unmatched",
      "provenance-complete", "provenance-partial", "public-example", "public-example-provenance",
      "read-capacity", "read-error", "read-in-flight", "register-overflow",
      "register-overflow-expanded", "share-consent", "share-legacy", "share-not-found",
      "share-paired-no-model", "share-receipt", "share-single", "share-single-empty",
      "single-empty", "single-empty-read", "single-findings",
    ],
    scenarios_added: ["advisory-boundaries", "advisory-masthead", "home-archive-preview", "home-experience"],
    scenarios_removed: [],
    added_scenario_dispositions: [
      { scenario: "advisory-boundaries", renders_region: false, note: "advisory.html, the governance and commercial-boundary region — advisory.html mounts no workbench, so the Reader result region is not on this page." },
      { scenario: "advisory-masthead", renders_region: false, note: "advisory.html, the masthead, lede and thesis — same page, same absence." },
      { scenario: "home-archive-preview", renders_region: false, note: "index.html, the archive preview above the featured case — the homepage links to the Reader and does not embed its result region." },
      { scenario: "home-experience", renders_region: false, note: "index.html, the Your Experience region — it carries the route into the Reader, not the Reader itself." },
    ],
    region_rendering_before: [
      "chips-from-inspection", "claim-authorized-match", "claim-authorized-mismatch",
      "claim-client-declaration", "claim-unrecognized-source", "deposit-fixture", "export-paired",
      "export-single", "paired-empty", "paired-legacy", "paired-legacy-rows", "paired-matched",
      "paired-rejected-snippet", "paired-unmatched", "provenance-complete", "provenance-partial",
      "read-capacity", "read-error", "register-overflow", "register-overflow-expanded",
      "share-consent", "single-empty", "single-empty-read", "single-findings",
    ],
    sources_unchanged: [
      { path: "styles.css", extraction: "whole file", sha256: "210fd6d5d1ffad0c4ce520251877c93ce6ff2b1595235507c3805c47d862b48d" },
      { path: "workbench.css", extraction: "whole file", sha256: "5241926ea97f88d52dd5fe9b703152cca4c229d17e484f9b74ba11c6d588822d" },
      { path: "workbench-app.jsx", extraction: "CSS template literals only", sha256: "2a50618370aa4b9e93ffa976970d9e373ce3ae04ebde1748e3b1dff7cb2b0146" },
    ],
    counts_before: {
      declared_token_spends: 33,
      free_alpha_spends: 13,
      distinct_free_alphas: 9,
      free_alpha_spends_resting: 7,
      free_alpha_spends_pseudo_state_only: 6,
    },
    free_alpha_inventory_before: [
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|background|rgba(var(--ember-rgb), 0.06) !important",
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|border-color|rgba(var(--ember-rgb), 0.42) !important",
      "workbench.css|.wb-btn--primary:disabled|background|rgba(var(--ember-rgb), 0.12) !important",
      "workbench.css|.wb-btn--primary:disabled|border-color|rgba(248, 168, 102, 0.22) !important",
      "workbench.css|.wb-demo-trigger:hover|border-color|rgba(var(--ember-rgb), 0.7)",
      "workbench.css|.wb-demo-trigger|border|1px solid rgba(var(--ember-rgb), 0.34)",
      "workbench.css|.wb-loop__panel--second|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__tag|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__unmatched|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-perception__option:hover|border-color|rgba(222, 111, 56, 0.5)",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|background|rgba(var(--ember-rgb), 0.16) !important",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|border-color|rgba(248, 168, 102, 0.55) !important",
      "workbench.css|.wb-share-consent__panel|border|1px solid rgba(248, 168, 102, 0.22)",
    ],
  },

  // The board's 44th scenario. This entry FOLLOWS the 2026-08-25 source reseal in the walk and
  // is the terminal record of both dimensions, so it is the one that answers to today's
  // extraction — its sources_unchanged is a live-verified statement of all three governed
  // hashes, including workbench.css at the value the source reseal above it produced.
  {
    date: "2026-08-25",
    authorizing_change:
      "Pass 4, PR #138, branch claude/reader-steering-recenter — chip-delta-held registered the " +
      "chip lane's delta state on the acceptance board, the one loop stage the board had never " +
      "photographed. governedScenarios() is the board registry, so the census population grew " +
      "with it. It drives /reader.html through inspection, chip, second answer, disclosure and " +
      "compare, and it renders the .wb-reader-v2__result region because the inspection stands " +
      "above the lane inside it. It authors no new ember-bearing rule: the region's authored " +
      "rows and the resting paint rows are identical to chips-from-inspection at both " +
      "viewports. Nothing under this census's source list was edited after the source reseal " +
      "this entry follows.",
    fingerprint_before: "ee59a9000aeb41bfa89238b1510aec2aa6fd0c5dfd6c715ec36db25ab48e1b34",
    fingerprint_after: "2baa2a6251b7e5ce10a64c77f5a5e575e5968da00ec4ffb55f412ea5e88cf85c",
    population_before: [
      "advisory-boundaries", "advisory-masthead", "chip-arrival", "chips-from-inspection",
      "claim-authorized-match", "claim-authorized-mismatch", "claim-client-declaration",
      "claim-unrecognized-source", "curated-readout", "deposit-fixture", "export-paired",
      "export-single", "first-load", "home-archive-preview", "home-experience",
      "input-integrity-intake", "input-integrity-sample", "input-integrity-zero", "paired-empty",
      "paired-legacy", "paired-legacy-rows", "paired-matched", "paired-rejected-snippet",
      "paired-unmatched", "provenance-complete", "provenance-partial", "public-example",
      "public-example-provenance", "read-capacity", "read-error", "read-in-flight",
      "register-overflow", "register-overflow-expanded", "share-consent", "share-legacy",
      "share-not-found", "share-paired-no-model", "share-receipt", "share-single",
      "share-single-empty", "single-empty", "single-empty-read", "single-findings",
    ],
    scenarios_added: ["chip-delta-held"],
    scenarios_removed: [],
    added_scenario_dispositions: [
      {
        scenario: "chip-delta-held",
        renders_region: true,
        note:
          "/reader.html driven to the chip lane's delta: an inspection, a chip, a second answer, " +
          "the same-model and edits disclosure, then the comparison. Renders the " +
          ".wb-reader-v2__result region, because the inspection that opened the loop stands above " +
          "the lane inside it. The first answer is held in a closed <details>, so the frame " +
          "photographs the held state as a user meets it.",
      },
    ],
    region_rendering_before: [
      "chips-from-inspection", "claim-authorized-match", "claim-authorized-mismatch",
      "claim-client-declaration", "claim-unrecognized-source", "deposit-fixture", "export-paired",
      "export-single", "paired-empty", "paired-legacy", "paired-legacy-rows", "paired-matched",
      "paired-rejected-snippet", "paired-unmatched", "provenance-complete", "provenance-partial",
      "read-capacity", "read-error", "register-overflow", "register-overflow-expanded",
      "share-consent", "single-empty", "single-empty-read", "single-findings",
    ],
    sources_unchanged: [
      { path: "styles.css", extraction: "whole file", sha256: "210fd6d5d1ffad0c4ce520251877c93ce6ff2b1595235507c3805c47d862b48d" },
      { path: "workbench.css", extraction: "whole file", sha256: "8e9a0126fec3c766a834d15fa1aec724cfc9b6f5e36832a010ad759ffc46f45b" },
      { path: "workbench-app.jsx", extraction: "CSS template literals only", sha256: "2a50618370aa4b9e93ffa976970d9e373ce3ae04ebde1748e3b1dff7cb2b0146" },
    ],
    counts_before: {
      declared_token_spends: 33,
      free_alpha_spends: 13,
      distinct_free_alphas: 9,
      free_alpha_spends_resting: 7,
      free_alpha_spends_pseudo_state_only: 6,
    },
    free_alpha_inventory_before: [
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|background|rgba(var(--ember-rgb), 0.06) !important",
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|border-color|rgba(var(--ember-rgb), 0.42) !important",
      "workbench.css|.wb-btn--primary:disabled|background|rgba(var(--ember-rgb), 0.12) !important",
      "workbench.css|.wb-btn--primary:disabled|border-color|rgba(248, 168, 102, 0.22) !important",
      "workbench.css|.wb-demo-trigger:hover|border-color|rgba(var(--ember-rgb), 0.7)",
      "workbench.css|.wb-demo-trigger|border|1px solid rgba(var(--ember-rgb), 0.34)",
      "workbench.css|.wb-loop__panel--second|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__tag|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__unmatched|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-perception__option:hover|border-color|rgba(222, 111, 56, 0.5)",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|background|rgba(var(--ember-rgb), 0.16) !important",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|border-color|rgba(248, 168, 102, 0.55) !important",
      "workbench.css|.wb-share-consent__panel|border|1px solid rgba(248, 168, 102, 0.22)",
    ],
  },

  // The board's 45th scenario. This entry follows the two 2026-09-08 source reseals in the
  // walk; nothing under this census's source list was edited after them, so it carries the
  // three governed hashes as today's extraction measures them.
  {
    date: "2026-10-29",
    authorizing_change:
      "Site refresh v4.4, PR #209, branch claude/site-refresh-v4-4 — implementation brief section " +
      "3 item 6 (founder-authorized): point the frames for sections that moved at research.html " +
      "and add one for the homepage's new Tools section. home-tools registers that section on the " +
      "acceptance board. governedScenarios() is the board registry, so the census population grew " +
      "with it. index.html mounts no workbench; the Tools section shows a capture of the Reader's " +
      "chooser as an image and links to the Reader, so it renders no .wb-reader-v2__result region " +
      "and contributes no ember spend to measure. The same change repointed four retained " +
      "scenarios without changing a name or a classification: home-experience and " +
      "home-archive-preview now drive /research.html, where their regions moved verbatim, and " +
      "advisory-masthead and advisory-boundaries drive the rewritten advisory.html; none of those " +
      "pages mounts the workbench, so all four stay outside the region, as recorded on 2026-08-24. " +
      "The branch edited workbench-app.jsx outside its CSS template literals only, so no governed " +
      "source hash moved.",
    fingerprint_before: "3f1de7e1af7f85ea79db5240b31832901af3cc6e7c196e8b7554b423d34d03af",
    fingerprint_after: "d9dcba5f0c5aaa4270674c28f85b8e62198468a6a4d81f11ea1e6f9829f74b6c",
    population_before: [
      "advisory-boundaries", "advisory-masthead", "chip-arrival", "chip-delta-held",
      "chips-from-inspection", "claim-authorized-match", "claim-authorized-mismatch",
      "claim-client-declaration", "claim-unrecognized-source", "curated-readout",
      "deposit-fixture", "export-paired", "export-single", "first-load", "home-archive-preview",
      "home-experience", "input-integrity-intake", "input-integrity-sample", "input-integrity-zero",
      "paired-empty", "paired-legacy", "paired-legacy-rows", "paired-matched",
      "paired-rejected-snippet", "paired-unmatched", "provenance-complete", "provenance-partial",
      "public-example", "public-example-provenance", "read-capacity", "read-error",
      "read-in-flight", "register-overflow", "register-overflow-expanded", "share-consent",
      "share-legacy", "share-not-found", "share-paired-no-model", "share-receipt", "share-single",
      "share-single-empty", "single-empty", "single-empty-read", "single-findings",
    ],
    scenarios_added: ["home-tools"],
    scenarios_removed: [],
    added_scenario_dispositions: [
      {
        scenario: "home-tools",
        renders_region: false,
        note:
          "index.html, the Tools section under the hero, framed on the Reader card's headline. The " +
          "homepage does not mount the workbench: the Reader's chooser appears there as a static " +
          "capture, so the Reader result region is not on this page.",
      },
    ],
    region_rendering_before: [
      "chip-delta-held", "chips-from-inspection", "claim-authorized-match",
      "claim-authorized-mismatch", "claim-client-declaration", "claim-unrecognized-source",
      "deposit-fixture", "export-paired", "export-single", "paired-empty", "paired-legacy",
      "paired-legacy-rows", "paired-matched", "paired-rejected-snippet", "paired-unmatched",
      "provenance-complete", "provenance-partial", "read-capacity", "read-error",
      "register-overflow", "register-overflow-expanded", "share-consent", "single-empty",
      "single-empty-read", "single-findings",
    ],
    sources_unchanged: [
      { path: "styles.css", extraction: "whole file", sha256: "41e58ff1f5d7a2b8f508d52cdcd01cac7aace3616f5b3ddfb27f7cf1a0248012" },
      { path: "workbench.css", extraction: "whole file", sha256: "8e9a0126fec3c766a834d15fa1aec724cfc9b6f5e36832a010ad759ffc46f45b" },
      { path: "workbench-app.jsx", extraction: "CSS template literals only", sha256: "2a50618370aa4b9e93ffa976970d9e373ce3ae04ebde1748e3b1dff7cb2b0146" },
    ],
    counts_before: {
      declared_token_spends: 33,
      free_alpha_spends: 13,
      distinct_free_alphas: 9,
      free_alpha_spends_resting: 7,
      free_alpha_spends_pseudo_state_only: 6,
    },
    free_alpha_inventory_before: [
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|background|rgba(var(--ember-rgb), 0.06) !important",
      "workbench.css|.wb-btn--ghost:not(:disabled):hover|border-color|rgba(var(--ember-rgb), 0.42) !important",
      "workbench.css|.wb-btn--primary:disabled|background|rgba(var(--ember-rgb), 0.12) !important",
      "workbench.css|.wb-btn--primary:disabled|border-color|rgba(248, 168, 102, 0.22) !important",
      "workbench.css|.wb-demo-trigger:hover|border-color|rgba(var(--ember-rgb), 0.7)",
      "workbench.css|.wb-demo-trigger|border|1px solid rgba(var(--ember-rgb), 0.34)",
      "workbench.css|.wb-loop__panel--second|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__tag|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-loop__unmatched|border-left|2px solid rgba(var(--ember-rgb), 0.55)",
      "workbench.css|.wb-perception__option:hover|border-color|rgba(222, 111, 56, 0.5)",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|background|rgba(var(--ember-rgb), 0.16) !important",
      "workbench.css|.wb-share-consent__confirm.wb-btn--ghost:not(:disabled)|border-color|rgba(248, 168, 102, 0.55) !important",
      "workbench.css|.wb-share-consent__panel|border|1px solid rgba(248, 168, 102, 0.22)",
    ],
  },
];

// ── THE SECOND POPULATION MOVE FOUND THE ROUTE CLOSED, 2026-08-24 ────────────────
// The homepage and Advisory added four board scenarios, moving the population a second
// time. The move was textbook: fingerprint alone, every source hash byte-identical, every
// count identical, every inventory line identical, nothing removed, nothing reclassified.
// A record for it satisfied all eight conditions — measured, not assumed.
//
// --write refused anyway, and not because of the new record. The 2026-08-23 entry ABOVE
// failed conditions 4 and 5, because both read the LIVE population rather than the one the
// record itself claims to have produced. Condition 4 computed fpAfter from live.scenarios,
// forcing every entry's fingerprint_after to equal the current fingerprint; condition 5
// computed the delta as live minus the record's own population_before, forcing every entry
// to claim every scenario added since. Against a 43-scenario population the 2026-08-23
// entry was required to claim it ended at c3b0c9bc… (it ended at 6ac31341…) and to claim
// it added the four homepage and Advisory scenarios (it added the three Input Integrity
// ones). Only the newest entry could ever satisfy them, the array is append-only, and
// --write refuses if ANY entry fails — three properties that cannot hold together once a
// second move happens. The source route never had this: PROVENANCE_RESEALS entries record
// their verdicts and do not gate the write.
//
// Because test/ember-census-fixtures.test.mjs asserts the committed artifact against the
// live registry, the closed route meant any pass adding a board scenario reddened the
// suite with no governed way to green. The finding went to the gate rather than being
// worked around, and the ruling below came back. It is implemented in
// populationResealEvidence() and populationResealChain(); read those for the mechanics.

// The key --check compares inventory lines on. One definition, so the reseal evidence and
// the drift check cannot disagree about what "the same spend" means.
export const inventoryLine = (r) => `${r.source}|${r.selector}|${r.property}|${r.value}`;

function headSha() {
  try {
    return execFileSync("git", ["rev-parse", "HEAD"], { cwd: REPO_ROOT, encoding: "utf8" }).trim();
  } catch {
    return null;
  }
}

export function coverageFingerprint({ region = REGION, scenarios, viewports, sources }) {
  const fields = {
    region_selector: region,
    scenarios: [...scenarios].sort(),
    viewports: [...viewports].sort(),
    sources: sources.map((s) => ({ path: s.path, sha256: s.sha256 })).sort((a, b) => a.path.localeCompare(b.path)),
  };
  return { ...fields, sha256: sha256(JSON.stringify(fields)) };
}

// The population a record claims to have produced: what it started from, less what it says
// it removed, plus what it says it added. Derived from the three fields the record already
// carries — no new field, and no way for a record to name a population it did not compute.
export function producedPopulation(record) {
  const removed = new Set(record.scenarios_removed || []);
  const kept = (record.population_before || []).filter((s) => !removed.has(s));
  return [...new Set([...kept, ...(record.scenarios_added || [])])].sort();
}

// The region state a record claims to have produced, derived the same way and from fields it
// already carries: what rendered the region before, less what it removed, plus each addition
// whose own recorded disposition says it renders. An addition recorded renders_region=false
// contributes nothing, which is why the four homepage and Advisory scenarios moved the
// population without moving the region state at all.
export function producedRegion(record) {
  const removed = new Set(record.scenarios_removed || []);
  const kept = (record.region_rendering_before || []).filter((s) => !removed.has(s));
  const added = (record.added_scenario_dispositions || []).filter((d) => d.renders_region).map((d) => d.scenario);
  return [...new Set([...kept, ...added])].sort();
}

// The chain that carries the guarantee across every recorded move: each entry starts from
// the state the entry before it produced, and the last entry produces the state the
// instrument measures today. Nothing can be smuggled between two links, and a live move
// with no appended record breaks the final link rather than passing silently.
//
// This is what lets a superseded entry stop being asked about the present. Its own case is
// checked against what it claims; its connection to today is this chain.
//
// TWO DIMENSIONS since the region amendment of 2026-08-24. Population and region are walked
// the same way and reported the same way, and a failure names which dimension broke. The
// region links are load-bearing in a way the population links are not: a retained scenario's
// reclassification is expressible in no record field, so the region link is the ONLY thing
// that can catch it. See POPULATION_RESEAL_RULE.region_amendment.deliberate_closure — when
// that break first happens it is a finding for the gate, not a defect to route around.
export function populationResealChain(records, livePopulation, liveRegion) {
  const failures = [];
  const links = [];
  const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  const canon = (a) => [...new Set(a || [])].sort();

  const noun = { population: "population", region: "region state" };
  const walk = (link, dimension, produced, startedFrom, terminal) => {
    const holds = same(produced, startedFrom);
    links.push({ link, dimension, produced: produced.length, started_from: startedFrom.length, holds });
    if (holds) return;
    failures.push({
      link,
      dimension,
      detail: terminal
        ? `the newest entry produces ${produced.length} and the instrument measures ` +
          `${startedFrom.length}; a ${noun[dimension]} move with no appended record`
        : `the entry before produced ${produced.length} and this one starts from ` +
          `${startedFrom.length}; they are not the same ${noun[dimension]}`,
    });
  };

  records.forEach((r, i) => {
    if (i === 0) return;
    const prev = records[i - 1];
    const link = `${prev.date} → ${r.date}`;
    walk(link, "population", producedPopulation(prev), canon(r.population_before), false);
    walk(link, "region", producedRegion(prev), canon(r.region_rendering_before), false);
  });

  const last = records[records.length - 1];
  if (last) {
    const link = `${last.date} → live`;
    walk(link, "population", producedPopulation(last), canon(livePopulation), true);
    walk(link, "region", producedRegion(last), canon(liveRegion), true);
  }
  return { dimensions: ["population", "region"], links, intact: failures.length === 0, failures };
}

// ── The source dimension, chained ────────────────────────────────────────────
// The population route's defect, in the other input to the same fingerprint. Every recorded
// reseal was asked to reproduce today's source extraction, which only the last one can, so
// the second governed source movement closed the route exactly as the second population
// movement had. Ruled 2026-08-25; read PROVENANCE_RESEAL_RULE.source_chain_amendment for the
// text, and the three functions below for the mechanics.
//
// One hash per governed path, per record, out of fields the records already carry. Nothing
// new is stored. A record that does not name a path is SILENT about it, not authoritative
// over it — the carried state passes through and the chain writes the carry down.
export function statedSourceState(record) {
  const stated = new Map();
  // A source reseal states a path two ways: the hash it moved, and the hash it explicitly
  // recorded as unmoved. Both are a claim about the state this record produced.
  for (const e of record.authorized_edits || []) {
    stated.set(e.source, { before: e.sha256_before, after: e.sha256_after, kind: "moved" });
  }
  for (const e of record.edits_that_moved_no_governed_source || []) {
    stated.set(e.source, { before: e.sha256_unchanged, after: e.sha256_unchanged, kind: "held" });
  }
  // A population reseal states every governed path at once, because "no governed source
  // moved" is its first eligibility condition. Read here for continuity only; it makes no
  // population record eligible, which is what keeps the two routes separate.
  for (const s of record.sources_unchanged || []) {
    stated.set(s.path, { before: s.sha256, after: s.sha256, kind: "held" });
  }
  return stated;
}

// The total order the source dimension is walked in: the fingerprint walk over BOTH routes.
// One head, no forks, every record reached. The same walk test/finding-continuation-ruling
// already asserts, lifted into the instrument so --write can refuse on it.
export function resealWalkOrder(records) {
  const failures = [];
  const afters = new Set(records.map((r) => r.fingerprint_after));
  const heads = records.filter((r) => !afters.has(r.fingerprint_before));

  const byBefore = new Map();
  for (const r of records) {
    if (byBefore.has(r.fingerprint_before)) {
      failures.push({ link: `${r.date}`, path: "(walk)", detail: `two reseals claim to start at ${r.fingerprint_before}` });
      continue;
    }
    byBefore.set(r.fingerprint_before, r);
  }
  if (heads.length !== 1) {
    failures.push({ link: "(head)", path: "(walk)", detail: `the reseal walk has ${heads.length} starting points, not one` });
    return { order: [], failures };
  }

  const order = [];
  const seen = new Set();
  let cursor = heads[0];
  while (cursor && !seen.has(cursor.fingerprint_before)) {
    seen.add(cursor.fingerprint_before);
    order.push(cursor);
    cursor = byBefore.get(cursor.fingerprint_after);
  }
  if (order.length !== records.length) {
    failures.push({
      link: "(walk)",
      path: "(walk)",
      detail: `the walk reaches ${order.length} of ${records.length} recorded reseals`,
    });
  }
  return { order, failures };
}

// Per governed source, link by link, and the last link to the live extraction. The sibling
// of populationResealChain in shape and in job: a superseded record stops being asked about
// the present, and what ties it to the present is the record after it starting where it
// finished. A live source move with no appended record breaks the terminal link rather than
// passing silently, which is the whole of rule five.
export function sourceResealChain(sourceReseals, populationReseals, liveSources) {
  const records = [
    ...sourceReseals.map((r) => ({ ...r, route: "source" })),
    ...populationReseals.map((r) => ({ ...r, route: "population" })),
  ];
  const { order, failures } = resealWalkOrder(records);
  const links = [];
  const live = new Map(liveSources.map((s) => [s.path, s.sha256]));
  // Route-qualified, because this walk is the one place two routes are interleaved and a
  // date alone stops identifying a record the moment both routes move on the same day —
  // which is exactly what this pass does. An append-only receipt has to stay readable.
  const stamp = (r) => `${r.date}/${r.route}`;
  const stated = order.map(statedSourceState);
  const paths = [...new Set([...live.keys(), ...stated.flatMap((m) => [...m.keys()])])].sort();
  const terminal = order.length ? order[order.length - 1] : null;

  for (const path of paths) {
    let carried = null;
    order.forEach((r, i) => {
      const claim = stated[i].get(path);
      // The genesis record has no predecessor to hand off from. It seeds the walk; its own
      // claims are anchored by the fingerprint it recorded, not by a record before it.
      if (i === 0) {
        if (claim) carried = claim.after;
        return;
      }
      const link = `${stamp(order[i - 1])} → ${stamp(r)}`;
      if (!claim) {
        // Rule three: silence hands the state through, and the pass-through is written down
        // rather than left to be inferred from a gap in the links.
        links.push({ link, path, route: r.route, kind: "carried", started_from: carried, produced: carried, holds: true });
        return;
      }
      const holds = carried === null || claim.before === carried;
      links.push({ link, path, route: r.route, kind: claim.kind, started_from: carried, produced: claim.after, holds });
      if (!holds) {
        failures.push({
          link,
          path,
          detail:
            `the record before produced ${carried} and this one starts from ${claim.before}; ` +
            "they are not the same source state",
        });
      }
      carried = claim.after;
    });

    if (!terminal) continue;
    const link = `${stamp(terminal)} → live`;
    const liveSha = live.get(path) || null;
    const holds = carried === liveSha;
    links.push({ link, path, route: terminal.route, kind: "terminal", produced: carried, live: liveSha, holds });
    if (!holds) {
      failures.push({
        link,
        path,
        detail:
          carried === null
            ? `no recorded reseal states ${path}; the instrument extracts ${liveSha} and nothing produced it`
            : `the terminal record produces ${carried} and the instrument extracts ${liveSha}; ` +
              "a governed source moved with no appended record",
      });
    }
  }

  return {
    paths,
    terminal: terminal ? { route: terminal.route, date: terminal.date, fingerprint_after: terminal.fingerprint_after } : null,
    links,
    intact: failures.length === 0,
    failures,
  };
}

// A population reseal's whole case. Each of the ruling's eight conditions gets its own
// verdict and its own failure line, so a refused reseal says which condition refused it.
// Pure and renderer-free: the negative fixture drives it directly with populations that
// must not be resealable.
//
// WHICH POPULATION A CONDITION ASKS ABOUT — founder ruling of 2026-08-24. Conditions 4, 5
// and the disappearance half of 8 originally read the LIVE population for every entry. That
// is right for the entry being written and a category error for a superseded one: it asks a
// record about a move that happened after it, and since only the newest entry can ever
// answer, the second population move closed the route for good. The array is append-only and
// --write refuses if any entry fails, so those two properties could not both hold once a
// second move happened. The ruling: a superseded entry is validated against the population
// IT claims to have produced, only the newest must reproduce the live population, and the
// array stays append-only. Nothing is loosened — a record still cannot claim a move it did
// not make, and populationResealChain() pins every entry to the next and the last to today.
//
// AND IN THE REGION DIMENSION — founder ruling of 2026-08-24, the same day and the same
// category error. Conditions 6 and 8 went on measuring every entry against today's governed
// region set, so a superseded entry whose added scenario later reclassified, legitimately,
// would become ineligible and close the route a second time. Same fix, same shape: the
// newest entry keeps every live-anchored region check, a superseded entry is asked about
// live region state nowhere, and the chain's region link carries the continuity.
//
// isNewest defaults true, so a caller checking a single record in isolation gets the
// live-anchored reading unchanged, in both dimensions.
// isNewest governs the POPULATION and REGION dimensions: newest among the population reseals.
// isSourceTerminal governs the SOURCE dimension and is a different question with a different
// answer — the reseal walk interleaves both routes, so the last population reseal need not be
// the last record overall. Two flags because they are two facts; collapsing them would make
// one of the two dimensions answer for a state it did not produce.
export function populationResealEvidence(record, live, { isNewest = true, isSourceTerminal = isNewest } = {}) {
  const failures = [];
  const fail = (condition, detail) => failures.push({ condition, detail });
  const sorted = (a) => [...(a || [])].sort();
  const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

  // Before any of the record's own claims are read: a record carrying the other route's
  // evidence is refused. Reading it twice is the route-around the ruling forbids.
  const contaminated = SOURCE_RESEAL_EVIDENCE_KEYS.filter((k) => k in record);
  if (contaminated.length) {
    fail("route separation", `carries source-reseal evidence: ${contaminated.join(", ")}`);
  }

  // (1) Every governed source hash byte-identical. The record names one hash per source, not
  // a delta, and every source the instrument hashes has to appear.
  //
  // WHICH SOURCE STATE THIS IS ASKED AGAINST — founder ruling of 2026-08-25, the same shape
  // as the 2026-08-24 population and region rulings and written for the same failure. This
  // condition read live.sources for EVERY entry, so the first governed source movement after
  // a population reseal made every superseded population receipt ineligible and refused
  // --write. The terminal record of the reseal walk answers to today's extraction. A
  // superseded one answers for its own era: its claims must be well formed, they must
  // reproduce its own recorded fingerprints in condition 4, and its link to today is
  // sourceResealChain(). See PROVENANCE_RESEAL_RULE.source_chain_amendment.
  const liveHashes = new Map(live.sources.map((s) => [s.path, s.sha256]));
  const named = record.sources_unchanged || [];
  const recordedHashes = new Map(named.map((s) => [s.path, s.sha256]));
  const malformed = named.length === 0 || named.length !== recordedHashes.size;
  const movedSources = isSourceTerminal
    ? [...liveHashes].filter(([p, h]) => recordedHashes.get(p) !== h).map(([p]) => p)
    : [];
  const unnamedSources = isSourceTerminal ? [...liveHashes.keys()].filter((p) => !recordedHashes.has(p)) : [];
  const sourceHashesIdentical =
    !malformed &&
    movedSources.length === 0 &&
    unnamedSources.length === 0 &&
    (!isSourceTerminal || recordedHashes.size === liveHashes.size);
  if (!sourceHashesIdentical) {
    fail(
      "1 — governed source hashes unchanged",
      malformed
        ? "the record states no governed source, or names one twice"
        : movedSources.length
          ? `source hash moved: ${movedSources.join(", ")} — the source rule governs this, not the population rule`
          : `governed sources not accounted for: ${unnamedSources.join(", ") || "record names sources the instrument does not hash"}`,
    );
  }

  // (2) Every measured count identical.
  const countsIdentical = Object.keys(live.counts).every((k) => record.counts_before[k] === live.counts[k]);
  if (!countsIdentical) {
    const moved = Object.keys(live.counts).filter((k) => record.counts_before[k] !== live.counts[k]);
    fail("2 — measured counts unchanged", moved.map((k) => `${k}: ${record.counts_before[k]} → ${live.counts[k]}`).join("; "));
  }

  // (3) Every governed inventory line identical.
  const inventoryBefore = sorted(record.free_alpha_inventory_before);
  const inventoryAfter = sorted(live.inventory);
  const inventoryIdentical = same(inventoryBefore, inventoryAfter);
  if (!inventoryIdentical) fail("3 — governed inventory unchanged", "a free-alpha inventory line moved");

  // (4) The population is the only fingerprint input that moved. Not asserted — demonstrated:
  // swapping ONLY the scenario list, against the live region, viewports and source hashes,
  // has to reproduce both ends of the claimed fingerprint move. If the region selector, a
  // viewport or a source had also moved, neither end would come back. Both ends come from
  // the record's own populations, so the demonstration is about the move the record claims
  // rather than about whatever the board holds today.
  //
  // THE SOURCES USED HERE ARE THE RECORD'S OWN, not the live ones — founder ruling of
  // 2026-08-25. Feeding live sources in made this condition unsatisfiable for every
  // superseded entry the moment a stylesheet moved, and it also meant the record's own
  // source claims never entered the recomputation at all. Reading them from the record is
  // both truer to what the record claims and strictly more evidence: a fabricated source
  // hash now fails to reproduce the fingerprint the record recorded. It is not
  // self-satisfying, because the region and the viewports still come from the live run and
  // because condition 1 ties the terminal record's source claims to the live extraction.
  const claimedAfter = producedPopulation(record);
  const claimedSources = record.sources_unchanged || [];
  const fpBefore = coverageFingerprint({
    region: live.region, scenarios: record.population_before || [], viewports: live.viewports, sources: claimedSources,
  }).sha256;
  const fpAfter = coverageFingerprint({
    region: live.region, scenarios: claimedAfter, viewports: live.viewports, sources: claimedSources,
  }).sha256;
  const populationIsOnlyMovedInput = fpBefore === record.fingerprint_before && fpAfter === record.fingerprint_after;
  if (!populationIsOnlyMovedInput) {
    fail(
      "4 — population is the only moved fingerprint input",
      `recomputing with the recorded population gives ${fpBefore} (record claims ${record.fingerprint_before}); ` +
        `with the population it claims to have produced ${fpAfter} (record claims ${record.fingerprint_after})`,
    );
  }

  // And the newest entry alone answers for today: the population it produced has to be the
  // one the instrument just measured. This is the check that refuses a live population move
  // carrying no appended record, and it is why moving 4 off live costs nothing.
  if (isNewest && !same(claimedAfter, [...live.scenarios].sort())) {
    fail(
      "4 — the newest entry reproduces the live population",
      `it produces ${claimedAfter.length} scenarios and the instrument measures ${live.scenarios.length}`,
    );
  }

  // (5) The exact additions and removals, enumerated. Against the record's own produced
  // population for the same reason as (4).
  const before = new Set(record.population_before || []);
  const after = new Set(claimedAfter);
  const addedObserved = claimedAfter.filter((s) => !before.has(s)).sort();
  const removedObserved = [...before].filter((s) => !after.has(s)).sort();
  const deltaMatchesRecord =
    same(addedObserved, sorted(record.scenarios_added)) && same(removedObserved, sorted(record.scenarios_removed));
  if (!deltaMatchesRecord) {
    fail(
      "5 — additions and removals enumerated",
      `observed added [${addedObserved.join(", ")}] removed [${removedObserved.join(", ")}]; ` +
        `record says added [${sorted(record.scenarios_added).join(", ")}] removed [${sorted(record.scenarios_removed).join(", ")}]`,
    );
  }

  // (6) Each added scenario's governed-region disposition, recorded and true. Recorded is
  // asked of every entry; TRUE is asked only of the newest, per the region amendment. A
  // superseded entry's addition may since have legitimately reclassified, and holding its
  // receipt to today's answer would close the route exactly the way (4) and (5) did.
  const liveRegion = new Set(live.scenariosRenderingRegion);
  const dispositions = record.added_scenario_dispositions || [];
  const dispositionsCoverAdditions = same(sorted(dispositions.map((d) => d.scenario)), sorted(record.scenarios_added));
  const wrongDispositions = isNewest ? dispositions.filter((d) => d.renders_region !== liveRegion.has(d.scenario)) : [];
  const dispositionsHold = dispositionsCoverAdditions && wrongDispositions.length === 0;
  if (!dispositionsHold) {
    fail(
      "6 — each addition's region disposition recorded",
      wrongDispositions.length
        ? wrongDispositions.map((d) => `${d.scenario}: recorded renders_region=${d.renders_region}, measured ${liveRegion.has(d.scenario)}`).join("; ")
        : "the dispositions do not cover exactly the enumerated additions",
    );
  }

  // (7) Tied to an explicit authorized change.
  const authorized = typeof record.authorizing_change === "string" && record.authorizing_change.trim().length > 20;
  if (!authorized) fail("7 — tied to an authorized change", "the authorizing change must be named and described, not merely asserted");

  // (8) Nothing existing disappeared or changed classification silently. The retained
  // scenarios are checked one at a time against the recorded region list, so a swap that
  // holds the region count still is caught — a count alone would not see it.
  //
  // Disappearance is asked of the newest entry against the live board, where it has teeth:
  // a scenario gone without being enumerated is caught there. Asking it of a superseded
  // entry against the live board is the same category error as (4), and asking it against
  // that entry's own produced population answers itself. So for superseded entries the
  // question is carried by populationResealChain(), which pins each entry's starting
  // population to the one before it and catches exactly the same disappearance.
  //
  // Reclassification is scoped the same way, and for the same reason (region amendment,
  // 2026-08-24). Against a superseded entry's own produced region the check is a tautology:
  // an addition cannot already be in population_before or (5) refuses it, so producedRegion
  // agrees with region_rendering_before on every retained scenario. A vacuous check that
  // never refuses is worse than no check, because it reads as coverage. The cross-record
  // question is the chain's region link, and that link is the only thing in the instrument
  // that can catch a retained scenario reclassifying.
  const declaredRemoved = new Set(record.scenarios_removed || []);
  const retained = (record.population_before || []).filter((s) => !declaredRemoved.has(s));
  const liveSet = new Set(live.scenarios);
  const vanished = isNewest ? retained.filter((s) => !liveSet.has(s)) : [];
  const regionBefore = new Set(record.region_rendering_before || []);
  const reclassified = isNewest ? retained.filter((s) => after.has(s) && regionBefore.has(s) !== liveRegion.has(s)) : [];
  const retainedUnchanged = vanished.length === 0 && reclassified.length === 0;
  if (!retainedUnchanged) {
    fail(
      "8 — no silent disappearance or reclassification",
      [
        vanished.length ? `gone without being enumerated: ${vanished.join(", ")}` : "",
        reclassified.length ? `region disposition changed: ${reclassified.join(", ")}` : "",
      ].filter(Boolean).join("; "),
    );
  }

  // And the region twin of the newest entry's population check: the region state this entry
  // produced has to be the one the instrument just measured. Per-scenario, (6) and (8) above
  // cover the additions and the retained; this covers the whole set at once, so a region
  // measurement that moved in a way no per-scenario question reaches still refuses the write.
  const claimedRegion = producedRegion(record);
  if (isNewest && !same(claimedRegion, [...live.scenariosRenderingRegion].sort())) {
    fail(
      "8 — the newest entry reproduces the live region state",
      `it produces ${claimedRegion.length} region-rendering scenarios and the instrument ` +
        `measures ${live.scenariosRenderingRegion.length}`,
    );
  }

  return {
    ...record,
    // The population this entry produced, which for the newest is the one just measured.
    population_after: claimedAfter,
    is_newest_entry: isNewest,
    // Whether this record is the last one in the reseal walk across both routes, which is a
    // different question from being the newest population reseal and is the one the source
    // dimension turns on.
    is_terminal_source_record: isSourceTerminal,
    scenarios_added_observed: addedObserved,
    scenarios_removed_observed: removedObserved,
    // The region state this entry produced, on the same terms.
    region_rendering_after: claimedRegion,
    counts_after: live.counts,
    free_alpha_inventory_after: inventoryAfter,
    fingerprint_before_recomputed: fpBefore,
    fingerprint_after_recomputed: fpAfter,
    source_hashes_identical: sourceHashesIdentical,
    counts_identical: countsIdentical,
    free_alpha_inventory_identical: inventoryIdentical,
    measured_state_moved: !(countsIdentical && inventoryIdentical),
    population_is_the_only_moved_input: populationIsOnlyMovedInput,
    population_delta_matches_record: deltaMatchesRecord,
    added_scenario_dispositions_hold: dispositionsHold,
    retained_scenarios_unchanged: retainedUnchanged,
    eligible: failures.length === 0,
    failures,
  };
}

export function buildArtifact({ inv, states, browserVersion, scenarios, viewports }) {
  const regionStates = states.filter((s) => s.region);
  const seen = new Map();
  for (const st of regionStates) {
    for (const [id, m] of Object.entries(st.matched)) {
      const prev = seen.get(id) || { inRegion: false, outside: false, restingInRegion: false, states: [] };
      prev.inRegion ||= m.inRegion && m.mediaHolds;
      prev.outside ||= m.outside && m.mediaHolds;
      prev.restingInRegion ||= m.restingInRegion && m.mediaHolds;
      if (m.inRegion && m.mediaHolds) prev.states.push(`${st.scenario}@${st.viewport}`);
      seen.set(id, prev);
    }
  }

  const inRegion = [];
  inv.rows.forEach((d, i) => {
    const m = seen.get(String(i));
    if (!m || !m.inRegion) return;
    inRegion.push({
      source: d.source,
      selector: d.selector,
      property: d.property,
      value: d.value,
      media: d.media,
      pseudo_state_only: d.parts.every((p) => p.pseudoState),
      resting: m.restingInRegion,
      scope: m.outside ? "also-outside" : "region-only",
      declared_tokens: d.declaredTokens,
      free_alphas: d.freeAlphas,
      literal_hues: d.literalHues,
      adjacent_hues: d.adjacent,
      states: m.states.sort(),
    });
  });
  inRegion.sort((a, b) => `${a.source}|${a.selector}|${a.property}`.localeCompare(`${b.source}|${b.selector}|${b.property}`));

  const declaredSpends = inRegion.filter((r) => r.declared_tokens.length);
  const freeSpends = inRegion.filter((r) => r.free_alphas.length);
  const restingFree = freeSpends.filter((r) => r.resting && !r.pseudo_state_only);
  const distinctFree = [...new Set(freeSpends.flatMap((r) => r.free_alphas.map((f) => f.alpha)))].sort();

  const restingPaint = [];
  const restingSeen = new Set();
  for (const st of regionStates) {
    for (const r of st.resting || []) {
      for (const m of String(r.value).matchAll(/rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)(?:,\s*([0-9.]+))?\)/g)) {
        const hue = `${m[1]}, ${m[2]}, ${m[3]}`;
        if (!inv.ramp.hues.has(hue)) continue;
        const alpha = m[4] === undefined ? "1" : m[4];
        if (alpha === "1") continue;
        const k = `${r.cls}|${r.prop}|${hue}|${alpha}`;
        if (restingSeen.has(k)) continue;
        restingSeen.add(k);
        restingPaint.push({ cls: r.cls, tag: r.tag, property: r.prop, hue, alpha });
      }
    }
  }
  restingPaint.sort((a, b) => `${a.cls}|${a.property}|${a.alpha}`.localeCompare(`${b.cls}|${b.property}|${b.alpha}`));

  const counts = {
    declared_token_spends: declaredSpends.length,
    free_alpha_spends: freeSpends.length,
    distinct_free_alphas: distinctFree.length,
    free_alpha_spends_resting: restingFree.length,
    free_alpha_spends_pseudo_state_only: freeSpends.length - restingFree.length,
  };
  const freeAlphaInventory = freeSpends.map((r) => ({
    source: r.source,
    selector: r.selector,
    property: r.property,
    value: r.value,
    media: r.media,
    scope: r.scope,
    pseudo_state_only: r.pseudo_state_only,
    alphas: r.free_alphas.map((f) => f.alpha),
  }));
  const inventoryNow = freeAlphaInventory.map(inventoryLine).sort();
  const regionScenarios = [...new Set(regionStates.map((s) => s.scenario))].sort();

  // The source dimension, walked once and read from in three places: the source reseals'
  // own evidence, the population reseals' source conditions, and the chain written into the
  // artifact. One walk, so those three cannot disagree about which record is terminal.
  const sourceChain = sourceResealChain(PROVENANCE_RESEALS, POPULATION_RESEALS, inv.sources);
  const liveSourceHashes = new Map(inv.sources.map((s) => [s.path, s.sha256]));
  // Identity by fingerprint_after, not by date: resealWalkOrder has already refused a fork,
  // so the after-hash is unique across both routes where a date need not be.
  const isTerminalSourceRecord = (r) =>
    !!sourceChain.terminal && sourceChain.terminal.fingerprint_after === r.fingerprint_after;

  return {
    instrument: "scripts/qa/ember-census.mjs",
    rule: "R14 — ember spends only against the standing role registry",
    notes: CENSUS_NOTES,
    measured_at_master: headSha(),
    renderer: browserVersion,
    coverage_fingerprint: coverageFingerprint({ scenarios, viewports, sources: inv.sources }),
    // Why this fingerprint is the one it is. The rule is static; the identity evidence
    // beside each reseal is measured here, against this run, so an entry that claims an
    // identity the instrument no longer reproduces says so in the artifact it is written into.
    provenance: {
      reseal_rule: PROVENANCE_RESEAL_RULE,
      reseals: PROVENANCE_RESEALS.map((r) => {
        const countsIdentical = Object.keys(counts).every((k) => r.counts_before[k] === counts[k]);
        const before = [...r.free_alpha_inventory_before].sort();
        const inventoryIdentical =
          before.length === inventoryNow.length && before.every((k, i) => k === inventoryNow[i]);
        // Only the last record in the reseal walk answers to today's extraction — founder
        // ruling of 2026-08-25. A superseded source reseal's after-hash is answered for by
        // the record that follows it, in source_reseal_chain, and null here says the
        // question was not asked rather than that it was asked and passed.
        const terminal = isTerminalSourceRecord(r);
        return {
          ...r,
          counts_after: counts,
          counts_identical: countsIdentical,
          free_alpha_inventory_after: inventoryNow,
          free_alpha_inventory_identical: inventoryIdentical,
          measured_state_moved: !(countsIdentical && inventoryIdentical),
          is_terminal_source_record: terminal,
          authorized_edits_hold_live: terminal
            ? (r.authorized_edits || []).every((e) => liveSourceHashes.get(e.source) === e.sha256_after)
            : null,
          sources_recorded_unmoved_hold_live: terminal
            ? (r.edits_that_moved_no_governed_source || []).every(
                (e) => liveSourceHashes.get(e.source) === e.sha256_unchanged,
              )
            : null,
          // The mirror of the population route's route-separation check. A source reseal
          // that reached for population evidence would be claiming the other rule's ground.
          carries_population_evidence: POPULATION_RESEAL_EVIDENCE_KEYS.filter((k) => k in r),
        };
      }),
      population_reseal_rule: POPULATION_RESEAL_RULE,
      population_reseals: POPULATION_RESEALS.map((r, i) =>
        populationResealEvidence(
          r,
          {
            region: REGION,
            scenarios: [...scenarios].sort(),
            viewports: [...viewports].sort(),
            sources: inv.sources,
            scenariosRenderingRegion: regionScenarios,
            counts,
            inventory: inventoryNow,
          },
          { isNewest: i === POPULATION_RESEALS.length - 1, isSourceTerminal: isTerminalSourceRecord(r) },
        ),
      ),
      // What ties the superseded entries to today: link by link in both dimensions, and the
      // last link to the live measurement. Written into the artifact so the chain is a
      // receipt, not a claim — every link it walked, not just the ones that failed.
      population_reseal_chain: populationResealChain(POPULATION_RESEALS, [...scenarios].sort(), regionScenarios),
      // The same receipt for the other fingerprint input: every governed source, every
      // hand-off it was carried through, and the last link to the extraction this run made.
      // Sibling to the population chain rather than folded into it — they are different
      // dimensions over different record sets and a failure has to say which one broke.
      source_reseal_chain: sourceChain,
    },
    source_extraction: inv.sources.map((s) => ({ path: s.path, extraction: s.extraction, sha256: s.sha256 })),
    declared_ramp: {
      paint_tokens: inv.ramp.paintTokens,
      channel_tokens: inv.ramp.channelTokens,
      hues: [...inv.ramp.hues].sort(),
    },
    scenarios_rendering_region: regionScenarios,
    counts,
    distinct_free_alphas: distinctFree,
    free_alpha_inventory: freeAlphaInventory,
    declared_token_inventory: declaredSpends.map((r) => ({
      source: r.source, selector: r.selector, property: r.property, tokens: r.declared_tokens, scope: r.scope,
    })),
    literal_hue_inventory: inRegion
      .filter((r) => r.literal_hues.length)
      .map((r) => ({ source: r.source, selector: r.selector, property: r.property, value: r.value, scope: r.scope })),
    adjacent_hue_inventory: inRegion
      .filter((r) => r.adjacent_hues.length)
      .map((r) => ({ source: r.source, selector: r.selector, property: r.property, hues: r.adjacent_hues.map((a) => a.hue), scope: r.scope })),
    resting_computed_free_alpha: restingPaint,
    r14_adjudication: {
      ...R14_ADJUDICATION,
      // Declared membership, measured evidence. See r14Subjects and the membership ruling.
      subjects: r14Subjects(freeSpends),
    },
    in_region: inRegion,
  };
}

// ── The drift contract ───────────────────────────────────────────────────────
// The authored half recomputes from text alone, so the suite checks it on every run
// without a renderer. The driven half — which selectors reach the region — needs Chrome
// and is checked by `--check`.
export function authoredProjection(artifact) {
  return {
    fingerprint: artifact.coverage_fingerprint.sha256,
    sources: artifact.source_extraction.map((s) => `${s.path}:${s.sha256}`).sort(),
    ramp: artifact.declared_ramp.hues,
    governed: artifact.in_region
      .map((r) => `${r.source}|${r.media.join("&")}|${r.selector}|${r.property}|${r.value}`)
      .sort(),
  };
}

export function recomputeAuthored(artifact, root = REPO_ROOT) {
  const inv = authoredInventory(root);
  const fp = coverageFingerprint({
    scenarios: artifact.coverage_fingerprint.scenarios,
    viewports: artifact.coverage_fingerprint.viewports,
    sources: inv.sources,
  });
  const present = new Set(inv.rows.map(key));
  return {
    fingerprint: fp.sha256,
    sources: inv.sources.map((s) => `${s.path}:${s.sha256}`).sort(),
    ramp: [...inv.ramp.hues].sort(),
    governed: artifact.in_region
      .map((r) => `${r.source}|${r.media.join("&")}|${r.selector}|${r.property}|${r.value}`)
      .filter((k) => present.has(k))
      .sort(),
  };
}

// ── CLI ──────────────────────────────────────────────────────────────────────
function report(a) {
  log("\n── Result-region ember census ──\n");
  log(`  region                      ${REGION}`);
  log(`  coverage fingerprint        ${a.coverage_fingerprint.sha256}`);
  log(`  scenarios driven            ${a.coverage_fingerprint.scenarios.length}`);
  log(`  scenarios rendering region  ${a.scenarios_rendering_region.length}`);
  log(`  viewports                   ${a.coverage_fingerprint.viewports.join(", ")}\n`);
  log(`  declared-token spends       ${a.counts.declared_token_spends}`);
  log(`  free-alpha spends           ${a.counts.free_alpha_spends}`);
  log(`  distinct free alphas        ${a.counts.distinct_free_alphas}  (${a.distinct_free_alphas.join(", ")})`);
  log(`    of those, resting paint   ${a.counts.free_alpha_spends_resting}`);
  log(`    of those, pseudo-state    ${a.counts.free_alpha_spends_pseudo_state_only}\n`);
  log("  free-alpha inventory:");
  for (const r of a.free_alpha_inventory) {
    const flags = [r.scope, r.pseudo_state_only ? "pseudo-state only" : "resting"].join(", ");
    log(`    ${r.selector}`);
    log(`      ${r.property}: ${r.value}`);
    log(`      ${flags} · ${r.source}`);
  }
  if (a.adjacent_hue_inventory.length) {
    log("\n  adjacent accent hues in region (NOT counted as ember — off the declared ramp):");
    for (const r of a.adjacent_hue_inventory) log(`    ${r.selector} · ${r.property} · ${r.hues.join(" ")}`);
  }
  log(`\n  resting computed free-alpha ember paint: ${a.resting_computed_free_alpha.length} distinct (element class, property, alpha)`);
}

async function main() {
  const args = process.argv.slice(2);
  const out = await measure();
  const artifact = buildArtifact(out);
  const target = path.join(REPO_ROOT, BASELINE_PATH);

  if (args.includes("--json")) {
    log(JSON.stringify(artifact, null, 2));
    return 0;
  }
  report(artifact);

  if (args.includes("--write")) {
    // A reseal path that cannot refuse asserts a result it never computed. Every population
    // reseal in the artifact has to hold against THIS run before the artifact is written,
    // and a source reseal that reached for population evidence is refused the same way.
    const refused = artifact.provenance.population_reseals.filter((r) => !r.eligible);
    const crossed = artifact.provenance.reseals.filter((r) => r.carries_population_evidence.length);
    const chain = artifact.provenance.population_reseal_chain;
    // The source dimension refuses on the same terms as the population one: a broken hand-off
    // anywhere, or a terminal record whose named hashes are not the ones just extracted. The
    // second is what makes live source movement with no appended record a refusal rather than
    // a silent pass — founder ruling of 2026-08-25, rule five.
    const sourceChain = artifact.provenance.source_reseal_chain;
    const staleTerminal = artifact.provenance.reseals.filter(
      (r) => r.is_terminal_source_record && (r.authorized_edits_hold_live === false || r.sources_recorded_unmoved_hold_live === false),
    );
    if (refused.length || crossed.length || !chain.intact || !sourceChain.intact || staleTerminal.length) {
      log("\n  ✗ refusing to write: a recorded reseal does not hold against this measurement.");
      for (const r of refused) {
        log(`      population reseal ${r.date} — ${r.failures.length} condition(s) refused it:`);
        for (const f of r.failures) log(`        ${f.condition}: ${f.detail}`);
      }
      for (const f of chain.failures) {
        log(`      population reseal chain broken at ${f.link} (${f.dimension}): ${f.detail}`);
      }
      for (const f of sourceChain.failures) {
        log(`      source reseal chain broken at ${f.link} (${f.path}): ${f.detail}`);
      }
      for (const r of staleTerminal) {
        log(`      source reseal ${r.date} is terminal and its named hashes are not the ones extracted`);
      }
      for (const r of crossed) {
        log(`      source reseal ${r.date} carries population evidence: ${r.carries_population_evidence.join(", ")}`);
      }
      log("\n      Neither route may satisfy the other. Fix the record or report the finding;");
      log("      do not move the artifact to meet it.");
      return 1;
    }
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, `${JSON.stringify(artifact, null, 2)}\n`);
    log(`\n  wrote ${BASELINE_PATH}`);
    return 0;
  }

  if (args.includes("--check")) {
    if (!fs.existsSync(target)) {
      log(`\n  ✗ no baseline at ${BASELINE_PATH}`);
      return 1;
    }
    const base = JSON.parse(fs.readFileSync(target, "utf8"));
    const diffs = [];
    let fingerprintOnly = false;
    if (base.coverage_fingerprint.sha256 !== artifact.coverage_fingerprint.sha256) {
      diffs.push(
        `coverage fingerprint: ${base.coverage_fingerprint.sha256} → ${artifact.coverage_fingerprint.sha256}. ` +
          "The governed population moved. Compare unlike populations and every count below is meaningless.",
      );
      // Which of the two things this is depends entirely on whether any line follows it.
      fingerprintOnly = true;
    }
    for (const k of Object.keys(artifact.counts)) {
      if (base.counts[k] !== artifact.counts[k]) diffs.push(`${k}: ${base.counts[k]} → ${artifact.counts[k]}`);
    }
    const was = new Set(base.free_alpha_inventory.map(inventoryLine));
    const now = new Set(artifact.free_alpha_inventory.map(inventoryLine));
    for (const k of now) if (!was.has(k)) diffs.push(`new free-alpha spend: ${k}`);
    for (const k of was) if (!now.has(k)) diffs.push(`free-alpha spend gone: ${k}`);
    if (diffs.length) {
      log("\n  ✗ census diverges from the committed baseline:");
      for (const d of diffs) log(`      ${d}`);
      // The reseal condition, stated where an operator reads the failure rather than
      // only in the rule they would have to already know to go and read. A fingerprint line
      // alone does not say WHICH rule governs, and sending a population change to the source
      // rule is what produced the 2026-08-23 ruling: the only way through that door was to
      // name a source edit that had not happened.
      if (fingerprintOnly && diffs.length === 1) {
        const hashes = (fp) => fp.sources.map((s) => `${s.path}:${s.sha256}`).sort().join("\n");
        const sourcesMoved = hashes(base.coverage_fingerprint) !== hashes(artifact.coverage_fingerprint);
        const populationMoved =
          base.coverage_fingerprint.scenarios.join("\n") !== artifact.coverage_fingerprint.scenarios.join("\n");
        log("\n      Fingerprint only: no count moved and no inventory line moved.");
        if (sourcesMoved && !populationMoved) {
          log("      A governed source hash moved. Per PROVENANCE_RESEAL_RULE this is resealable");
          log("      with --write once the movement is attributed to an identified authorized edit");
          log("      and recorded in PROVENANCE_RESEALS.");
        } else if (populationMoved && !sourcesMoved) {
          const was = new Set(base.coverage_fingerprint.scenarios);
          const now = new Set(artifact.coverage_fingerprint.scenarios);
          const added = artifact.coverage_fingerprint.scenarios.filter((s) => !was.has(s));
          const gone = base.coverage_fingerprint.scenarios.filter((s) => !now.has(s));
          log(`      The governed scenario population moved and no governed source hash did:`);
          log(`        ${base.coverage_fingerprint.scenarios.length} → ${artifact.coverage_fingerprint.scenarios.length} scenarios`);
          if (added.length) log(`        added:   ${added.join(", ")}`);
          if (gone.length) log(`        removed: ${gone.join(", ")}`);
          log("      Per POPULATION_RESEAL_RULE this is resealable with --write once the movement");
          log("      is tied to an authorized change and recorded in POPULATION_RESEALS with its");
          log("      enumerated delta. Do NOT record it as a source reseal: no source hash moved,");
          log("      and there is no authorized source edit to name.");
        } else if (populationMoved && sourcesMoved) {
          log("      BOTH a governed source hash and the governed scenario population moved. Neither");
          log("      rule governs a compound move on its own — separate the two changes and report.");
        }
        log("      A reseal records provenance; it accepts nothing.");
      }
      return 1;
    }
    log("\n  ✓ census matches the committed baseline.");
    return 0;
  }
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  main().then((c) => process.exit(c), (e) => { log(`\n  ✗ ${e.stack || e.message}`); process.exit(1); });
}
