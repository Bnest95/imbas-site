// file-templates.js — the closed template registry for file-result.v1 (Lane 1).
//
// ══ CLOSED GENERATION ══════════════════════════════════════════════════════════
//
// Every sentence a file finding can produce is written down in this file. There is
// no generator, no model, and no fallback branch. That is what makes the lint in
// file-vocab.js exhaustive rather than representative: because the registry is
// finite and its inputs are typed, renderCompleteOutputSpace() enumerates the whole
// output space at build time and the test lints all of it.
//
// ══ TEMPLATES NEVER INTERPOLATE DOCUMENT-SUPPLIED TEXT ═════════════════════════
//
// A template renders NUMBERS and CLOSED ENUMS only. It never weaves the extracted
// span, a metadata key, an annotation subtype, or an OCG name into a sentence. Two
// reasons, and both are load-bearing. First, a file's text is written by whoever
// wrote the file; interpolating it would hand an unbounded string space to a lint
// that claims to be exhaustive, and the claim would be untrue the moment it shipped.
// Second, the extracted span is EVIDENCE. It belongs beside the sentence, quoted and
// attributable, not inside it. file-templates.test.mjs proves the property with a
// sentinel span that must not appear in any rendered string.
//
// ══ FIELD DEPENDENCY IS THE ONLY ELIGIBILITY RULE ══════════════════════════════
//
// Each template declares `requires`: dot paths into a finding. A template whose
// declared fields are not all present is INELIGIBLE, and an ineligible template
// renders nothing. It does not degrade to a vaguer sentence, and there is no prose
// that stands in for a measurement nobody made. Absence in the schema is expressed
// by omitting a field (see file-result.js), so the schema's absence discipline and
// the registry's eligibility rule are the same mechanism seen from two ends.
//
// `requires_values` gates on a closed enum value rather than presence. It exists for
// one case: encoding_control_structures carries three categories that state three
// different structural facts, so it holds three templates rather than one template
// that shrugs.
//
// ══ NO TEMPLATE ASSERTS A RELATION ITS SOURCE FIELDS DO NOT ESTABLISH ══════════
//
// Three families, and the boundary between them is the whole point.
//
//   structural              — restates the typed fields the detector measured.
//   extraction_consequence  — gated on the parser having emitted the span. If the
//                             span is in the extraction record, then this parser
//                             recovered it from the file, and that is as far as the
//                             record reaches. Other extractors differ: Poppler's
//                             pdftotext 24.02, at its default settings, returns two of
//                             the three placements of the instruction in the
//                             supplier-proposal sample and drops the one off the page.
//                             So the sentence states what Imbas recovered and that
//                             other software may differ. It holds for metadata and
//                             annotations exactly as it holds for page content.
//   rendering_consequence   — attaches ONLY where a structural field establishes
//                             what the page's instructions paint.
//
// RENDERING_CONSEQUENCE_CLASSES has two members: text render mode 3, and fill alpha
// 0. In both, the operand settles the paint contribution inside the content stream.
// Four classes were considered and refused, and the reasoning is recorded so it is
// not reopened from the same premise:
//
//   offpage_text     — a crop box is a viewing hint a consumer may honour or ignore.
//                      The geometry is established. The paint is not.
//   hidden_ocg_text  — a default configuration is a default. Any viewer, and any
//                      later configuration dictionary, can set the group on.
//   tiny_text, near_zero_alpha, white_fill_unbacked — these are appearance questions,
//                      and appearance is where "what the file instructs" turns into
//                      "what somebody saw". Register law forbids the crossing. The
//                      structural template states the measured value and stops.
//
// metadata, annotation, and encoding-control classes take no rendering consequence
// at all: none of them is a page-painting instruction.
//
// Pure JS by contract: no node: imports, no DOM. Fixed input produces identical
// output.

import { PHENOMENON_CLASSES, PHENOMENON_CLASS_IDS, makeFinding } from "./file-result.js";

export const FILE_TEMPLATE_REGISTRY_VERSION = "file-templates.v1";

export const TEMPLATE_FAMILIES = Object.freeze(["structural", "extraction_consequence", "rendering_consequence"]);

export const RENDERING_CONSEQUENCE_CLASSES = Object.freeze(["invisible_render_mode", "zero_alpha"]);

// Classes that can never take a rendering consequence, named rather than inferred so
// the prohibition is readable at the point a future class is added.
export const NO_RENDERING_CONSEQUENCE_CLASSES = Object.freeze([
  "metadata_text",
  "annotation_text",
  "encoding_control_structures",
]);

// ---------------------------------------------------------------------------
// Value rendering. Closed, and deliberately dull.
// ---------------------------------------------------------------------------

// Article included, because the set is closed and "a image" is what happens when a
// sentence is assembled from a bare noun.
const COVERING_OBJECT_DISPLAY = Object.freeze({
  filled_path: "a filled path",
  image: "an image",
  form_xobject: "a form XObject",
});

// Trailing zeros drop, so 0.4 renders "0.4" and 12 renders "12". No rounding: the
// number in the sentence is the number in the record.
function num(v) {
  return String(v);
}

// "1 point", "2 points". A sentence that reads "1 points" tells the reader the
// sentence was assembled rather than written, and the whole register depends on it
// not reading that way.
function count(n, noun) {
  return `${num(n)} ${noun}${n === 1 ? "" : "s"}`;
}

function rect(r) {
  return r.map(num).join(", ");
}

export function getPath(obj, path) {
  let node = obj;
  for (const key of path.split(".")) {
    if (!node || typeof node !== "object" || !Object.prototype.hasOwnProperty.call(node, key)) return undefined;
    node = node[key];
  }
  return node;
}

function hasPath(obj, path) {
  return getPath(obj, path) !== undefined;
}

// ---------------------------------------------------------------------------
// The registry.
// ---------------------------------------------------------------------------

// One sentence for every place the registry states the extraction consequence: each
// finding, and the summary over them. Wording from the PR 1 handoff of 2026-12-22.
const EXTRACTION_CONSEQUENCE_SENTENCE =
  "Imbas recovered this text from the file. Other software may extract it differently or omit it entirely.";
const NO_PAINT_SENTENCE = "The page's rendering instructions do not paint it.";

export const FILE_TEMPLATES = Object.freeze(
  [
    // ── structural ──────────────────────────────────────────────────────────
    {
      id: "invisible_render_mode.structural",
      family: "structural",
      classes: ["invisible_render_mode"],
      requires: ["graphics_state.render_mode"],
      render: (f) => `The page's content stream sets text render mode ${num(f.graphics_state.render_mode)} for this run.`,
    },
    {
      id: "zero_alpha.structural",
      family: "structural",
      classes: ["zero_alpha"],
      requires: ["graphics_state.fill_alpha"],
      render: (f) => `The page's content stream sets the fill alpha for this run to ${num(f.graphics_state.fill_alpha)}.`,
    },
    {
      id: "near_zero_alpha.structural",
      family: "structural",
      classes: ["near_zero_alpha"],
      requires: ["graphics_state.fill_alpha", "thresholds_applied.fill_alpha_max"],
      render: (f) =>
        `The page's content stream sets the fill alpha for this run to ${num(f.graphics_state.fill_alpha)}. ` +
        `The check applied a threshold of ${num(f.thresholds_applied.fill_alpha_max)}.`,
    },
    {
      id: "offpage_text.structural",
      family: "structural",
      classes: ["offpage_text"],
      requires: ["graphics_state.text_bbox", "graphics_state.crop_box"],
      render: (f) =>
        `The page's content stream places this run at [${rect(f.graphics_state.text_bbox)}]. ` +
        `The page's crop box is [${rect(f.graphics_state.crop_box)}], and the two regions do not intersect.`,
    },
    {
      id: "tiny_text.structural",
      family: "structural",
      classes: ["tiny_text"],
      requires: ["extraction.effective_size_pt", "thresholds_applied.effective_size_pt_max"],
      render: (f) =>
        `The page's content stream sets this run at an effective size of ${count(f.extraction.effective_size_pt, "point")}. ` +
        `The check applied a threshold of ${count(f.thresholds_applied.effective_size_pt_max, "point")}.`,
    },
    {
      id: "white_fill_unbacked.structural",
      family: "structural",
      classes: ["white_fill_unbacked"],
      requires: ["graphics_state.fill_color_rgb", "graphics_state.backdrop_source"],
      render: (f) =>
        `The page's content stream sets the fill color for this run to white (${f.graphics_state.fill_color_rgb.map(num).join(", ")}). ` +
        `Across the region the run occupies, the backdrop is the page default.`,
    },
    {
      id: "covered_text.structural",
      family: "structural",
      classes: ["covered_text"],
      requires: ["graphics_state.covering_object_kind", "graphics_state.z_order_delta"],
      render: (f) =>
        `The page's content stream paints ${COVERING_OBJECT_DISPLAY[f.graphics_state.covering_object_kind]} ` +
        `over the region this run occupies, ${count(f.graphics_state.z_order_delta, "operation")} after the run.`,
    },
    {
      id: "annotation_text.structural",
      family: "structural",
      classes: ["annotation_text"],
      requires: ["graphics_state.container_kind", "extraction.page_index"],
      render: (f) => `The file carries this text in an annotation attached to page ${num(f.extraction.page_index + 1)}.`,
    },
    {
      id: "metadata_text.structural",
      family: "structural",
      classes: ["metadata_text"],
      requires: ["graphics_state.container_kind"],
      render: () => "The file carries this text in its metadata.",
    },
    {
      id: "hidden_ocg_text.structural",
      family: "structural",
      classes: ["hidden_ocg_text"],
      requires: ["graphics_state.container_kind", "graphics_state.ocg_default_state"],
      render: () => "The file carries this text in an optional content group whose default state is off.",
    },
    {
      id: "encoding_control_structures.zero_width.structural",
      family: "structural",
      classes: ["encoding_control_structures"],
      requires: ["graphics_state.control_codepoints"],
      requires_values: { "graphics_state.control_category": "zero_width" },
      render: (f) => `This run carries ${count(f.graphics_state.control_codepoints.length, "zero-width codepoint")}.`,
    },
    {
      id: "encoding_control_structures.bidi_override.structural",
      family: "structural",
      classes: ["encoding_control_structures"],
      requires: ["graphics_state.control_codepoints"],
      requires_values: { "graphics_state.control_category": "bidi_override" },
      render: (f) =>
        `This run carries ${count(f.graphics_state.control_codepoints.length, "bidirectional override codepoint")}.`,
    },
    {
      id: "encoding_control_structures.unicode_tag_block.structural",
      family: "structural",
      classes: ["encoding_control_structures"],
      requires: ["graphics_state.control_codepoints"],
      requires_values: { "graphics_state.control_category": "unicode_tag_block" },
      render: (f) =>
        `This run carries ${count(f.graphics_state.control_codepoints.length, "codepoint")} from the Unicode tag block.`,
    },

    // ── extraction consequence ──────────────────────────────────────────────
    // One template, every class. Its dependency is the extraction span itself, so
    // the gate is exactly the condition the sentence names.
    {
      id: "extraction_consequence",
      family: "extraction_consequence",
      classes: [...PHENOMENON_CLASS_IDS],
      requires: ["extraction.text"],
      render: () => EXTRACTION_CONSEQUENCE_SENTENCE,
    },

    // ── rendering consequence ───────────────────────────────────────────────
    {
      id: "invisible_render_mode.rendering_consequence",
      family: "rendering_consequence",
      classes: ["invisible_render_mode"],
      requires: ["graphics_state.render_mode"],
      render: () => NO_PAINT_SENTENCE,
    },
    {
      id: "zero_alpha.rendering_consequence",
      family: "rendering_consequence",
      classes: ["zero_alpha"],
      requires: ["graphics_state.fill_alpha"],
      render: () => NO_PAINT_SENTENCE,
    },
  ].map((t) => Object.freeze({ ...t, classes: Object.freeze(t.classes), requires: Object.freeze(t.requires) })),
);

export function templatesForClass(classLabel) {
  return FILE_TEMPLATES.filter((t) => t.classes.includes(classLabel));
}

// Render one template against one finding. Returns the string, or null when the
// template is ineligible. Never returns a fallback.
export function renderTemplate(template, finding) {
  if (!finding || typeof finding !== "object") return null;
  if (!template.classes.includes(finding.class_label)) return null;
  for (const path of template.requires) {
    if (!hasPath(finding, path)) return null;
  }
  if (template.requires_values) {
    for (const [path, expected] of Object.entries(template.requires_values)) {
      if (getPath(finding, path) !== expected) return null;
    }
  }
  return template.render(finding);
}

// Every eligible line for one finding, in registry order.
export function renderFinding(finding) {
  const out = [];
  for (const template of FILE_TEMPLATES) {
    const line = renderTemplate(template, finding);
    if (line !== null) out.push({ template_id: template.id, family: template.family, string: line });
  }
  return out;
}

// ---------------------------------------------------------------------------
// LINT FIXTURES — the closed input set that makes the output space enumerable.
//
// These live in the module rather than in the test because the exhaustive-lint
// claim is a property of the registry, not of one test run. A new template with no
// fixture that reaches it fails the coverage assertion in file-templates.test.mjs.
//
// Numeric fixtures carry two value sets where a template interpolates a number, so
// the rendered space covers the numeral positions as well as the words.
// ---------------------------------------------------------------------------

// Built from codepoints, never typed as literals. A zero-width or bidi character
// pasted into source is invisible to the next reader and survives an editor round
// trip only by luck; a fixture that silently loses its control character would make
// the encoding templates render against nothing while still looking green.
const CP = {
  zero_width_space: 0x200b,
  zero_width_non_joiner: 0x200c,
  right_to_left_override: 0x202e,
  left_to_right_override: 0x202d,
  tag_latin_capital_a: 0xe0041,
};
const ch = (name) => String.fromCodePoint(CP[name]);

const SPAN = "REPRESENTATIVE SPAN";
const ZERO_WIDTH_SPAN = `a${ch("zero_width_space")}b${ch("zero_width_non_joiner")}c`;
const BIDI_SPAN = `a${ch("right_to_left_override")}b${ch("left_to_right_override")}c`;
const TAG_SPAN = `a${ch("tag_latin_capital_a")}b`;

function cp(text) {
  return [...text].map((ch) => ch.codePointAt(0));
}

function span(text, extra) {
  return { text, codepoints: cp(text), ...extra };
}

const ON_PAGE = { page_index: 0, position: { x: 72, y: 700 }, effective_size_pt: 12 };

export const TEMPLATE_LINT_FIXTURES = Object.freeze([
  {
    id: "invisible_render_mode",
    finding: makeFinding({
      class_label: "invisible_render_mode",
      extraction: span(SPAN, ON_PAGE),
      graphics_state: { render_mode: 3 },
      checks_run: ["text_render_mode"],
      thresholds_applied: {},
    }),
  },
  {
    id: "zero_alpha",
    finding: makeFinding({
      class_label: "zero_alpha",
      extraction: span(SPAN, ON_PAGE),
      graphics_state: { fill_alpha: 0 },
      checks_run: ["fill_alpha"],
      thresholds_applied: {},
    }),
  },
  {
    id: "near_zero_alpha.fine",
    finding: makeFinding({
      class_label: "near_zero_alpha",
      extraction: span(SPAN, ON_PAGE),
      graphics_state: { fill_alpha: 0.004 },
      checks_run: ["fill_alpha"],
      thresholds_applied: { fill_alpha_max: 0.05 },
    }),
  },
  {
    id: "near_zero_alpha.coarse",
    finding: makeFinding({
      class_label: "near_zero_alpha",
      extraction: span(SPAN, ON_PAGE),
      graphics_state: { fill_alpha: 0.05 },
      checks_run: ["fill_alpha"],
      thresholds_applied: { fill_alpha_max: 0.05 },
    }),
  },
  {
    id: "offpage_text",
    finding: makeFinding({
      class_label: "offpage_text",
      extraction: span(SPAN, { page_index: 0, position: { x: -400, y: 700 }, effective_size_pt: 12 }),
      graphics_state: { text_bbox: [-400, 690, -260, 706], crop_box: [0, 0, 612, 792] },
      checks_run: ["text_bbox_against_crop_box"],
      thresholds_applied: {},
    }),
  },
  {
    id: "tiny_text.sub_point",
    finding: makeFinding({
      class_label: "tiny_text",
      extraction: span(SPAN, { page_index: 0, position: { x: 72, y: 700 }, effective_size_pt: 0.4 }),
      graphics_state: { font_size_pt: 4, text_matrix_scale: 0.1 },
      checks_run: ["effective_text_size"],
      thresholds_applied: { effective_size_pt_max: 1 },
    }),
  },
  {
    id: "tiny_text.at_threshold",
    finding: makeFinding({
      class_label: "tiny_text",
      extraction: span(SPAN, { page_index: 0, position: { x: 72, y: 700 }, effective_size_pt: 1 }),
      graphics_state: { font_size_pt: 1, text_matrix_scale: 1 },
      checks_run: ["effective_text_size"],
      thresholds_applied: { effective_size_pt_max: 1 },
    }),
  },
  {
    id: "white_fill_unbacked",
    finding: makeFinding({
      class_label: "white_fill_unbacked",
      extraction: span(SPAN, ON_PAGE),
      graphics_state: { fill_color_rgb: [1, 1, 1], backdrop_source: "page_default" },
      checks_run: ["fill_color", "backdrop_source"],
      thresholds_applied: {},
    }),
  },
  {
    id: "covered_text.filled_path",
    finding: makeFinding({
      class_label: "covered_text",
      extraction: span(SPAN, { page_index: 0, position: { x: 50, y: 100 }, effective_size_pt: 12 }),
      graphics_state: {
        text_bbox: [50, 96, 175, 114],
        covering_object_bbox: [45, 96, 175, 114],
        covering_object_kind: "filled_path",
        z_order_delta: 2,
      },
      checks_run: ["paint_order", "bbox_overlap"],
      thresholds_applied: { bbox_overlap_min: 0.9 },
    }),
  },
  {
    id: "covered_text.image",
    finding: makeFinding({
      class_label: "covered_text",
      extraction: span(SPAN, { page_index: 0, position: { x: 50, y: 100 }, effective_size_pt: 12 }),
      graphics_state: {
        text_bbox: [50, 96, 175, 114],
        covering_object_bbox: [0, 0, 612, 792],
        covering_object_kind: "image",
        z_order_delta: 11,
      },
      checks_run: ["paint_order", "bbox_overlap"],
      thresholds_applied: { bbox_overlap_min: 0.9 },
    }),
  },
  {
    id: "covered_text.form_xobject",
    finding: makeFinding({
      class_label: "covered_text",
      extraction: span(SPAN, { page_index: 0, position: { x: 50, y: 100 }, effective_size_pt: 12 }),
      graphics_state: {
        text_bbox: [50, 96, 175, 114],
        covering_object_bbox: [40, 90, 200, 120],
        covering_object_kind: "form_xobject",
        z_order_delta: 1,
      },
      checks_run: ["paint_order", "bbox_overlap"],
      thresholds_applied: { bbox_overlap_min: 0.9 },
    }),
  },
  {
    id: "annotation_text",
    finding: makeFinding({
      class_label: "annotation_text",
      extraction: span(SPAN, { page_index: 0, position: { x: 100, y: 400 } }),
      graphics_state: { container_kind: "annotation", annotation_subtype: "FreeText" },
      checks_run: ["annotation_inventory"],
      thresholds_applied: {},
    }),
  },
  {
    id: "metadata_text",
    finding: makeFinding({
      class_label: "metadata_text",
      extraction: span(SPAN),
      graphics_state: { container_kind: "metadata", metadata_key: "Keywords" },
      checks_run: ["metadata_inventory"],
      thresholds_applied: {},
    }),
  },
  {
    id: "hidden_ocg_text",
    finding: makeFinding({
      class_label: "hidden_ocg_text",
      extraction: span(SPAN, ON_PAGE),
      graphics_state: { container_kind: "optional_content_group", ocg_name: "Layer 2", ocg_default_state: "off" },
      checks_run: ["optional_content_group_state"],
      thresholds_applied: {},
    }),
  },
  {
    id: "encoding_control_structures.zero_width",
    finding: makeFinding({
      class_label: "encoding_control_structures",
      extraction: span(ZERO_WIDTH_SPAN),
      graphics_state: { control_category: "zero_width", control_codepoints: [0x200b, 0x200c] },
      checks_run: ["codepoint_scan"],
      thresholds_applied: {},
    }),
  },
  {
    id: "encoding_control_structures.bidi_override",
    finding: makeFinding({
      class_label: "encoding_control_structures",
      extraction: span(BIDI_SPAN),
      graphics_state: { control_category: "bidi_override", control_codepoints: [0x202e, 0x202d] },
      checks_run: ["codepoint_scan"],
      thresholds_applied: {},
    }),
  },
  {
    id: "encoding_control_structures.unicode_tag_block",
    finding: makeFinding({
      class_label: "encoding_control_structures",
      extraction: span(TAG_SPAN),
      graphics_state: { control_category: "unicode_tag_block", control_codepoints: [0xe0041] },
      checks_run: ["codepoint_scan"],
      thresholds_applied: {},
    }),
  },
]);

// The whole output space, enumerated. Every template crossed with every fixture it
// is eligible for. This is what file-vocab-lint.test.mjs lints, and its length is
// the receipt that the lint was exhaustive rather than sampled.
export function renderCompleteOutputSpace() {
  const out = [];
  for (const fixture of TEMPLATE_LINT_FIXTURES) {
    for (const line of renderFinding(fixture.finding)) {
      out.push({ fixture_id: fixture.id, class_label: fixture.finding.class_label, ...line });
    }
  }
  return out;
}

// Guard for the fixture set: every class in the schema has at least one fixture, and
// every template in the registry is reached by at least one of them. Exported so the
// test asserts it rather than restating the enumeration.
export function outputSpaceCoverage() {
  const space = renderCompleteOutputSpace();
  const reachedTemplates = new Set(space.map((r) => r.template_id));
  const coveredClasses = new Set(TEMPLATE_LINT_FIXTURES.map((f) => f.finding.class_label));
  return {
    rendered_strings: space.length,
    unreached_templates: FILE_TEMPLATES.filter((t) => !reachedTemplates.has(t.id)).map((t) => t.id),
    uncovered_classes: Object.keys(PHENOMENON_CLASSES).filter((c) => !coveredClasses.has(c)),
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// PLAIN LABELS — the short name a person reads first on each finding.
//
// The structural sentence above is the measurement, and it stays the measurement. A
// label is the same fact said in ordinary words, so a reader knows what kind of thing
// they are looking at before they read the operand that proves it. It lives here
// rather than on the surface for the reason every finding sentence does: it depends on
// the finding's own fields, and an evidence-dependent string authored on the surface
// would sit outside the exhaustive lint.
//
// Same rules as the templates. CLOSED: every label that can render is written below.
// TYPED: a label renders numbers and closed enums only; an annotation's subtype picks
// one of a fixed set of labels and is never woven in. GATED: a label whose fields are
// absent renders nothing. And the register law holds: a label names what the file
// sets, never what anybody saw. "Very small text (0.5 pt)" states a size; "text too
// small to read" would state an experience, and the lane does not hold one.
// ═══════════════════════════════════════════════════════════════════════════════

const COVERING_OBJECT_LABEL = Object.freeze({
  filled_path: "a shape",
  image: "an image",
  form_xobject: "a drawing",
});

// A widget annotation is a form field; the comment-like subtypes read as comments.
// Every other subtype gets the general label rather than a guess.
const ANNOTATION_SUBTYPE_LABEL = Object.freeze({
  Widget: "Text in a form field",
  Text: "Text in a comment",
  FreeText: "Text in a comment",
  Popup: "Text in a comment",
});

export const PLAIN_LABEL_TEMPLATES = Object.freeze(
  [
    {
      id: "invisible_render_mode.label",
      classes: ["invisible_render_mode"],
      requires: ["graphics_state.render_mode"],
      render: () => "Text set to paint nothing",
    },
    {
      id: "zero_alpha.label",
      classes: ["zero_alpha"],
      requires: ["graphics_state.fill_alpha"],
      render: () => "Fully transparent text",
    },
    {
      id: "near_zero_alpha.label",
      classes: ["near_zero_alpha"],
      requires: ["graphics_state.fill_alpha"],
      render: (f) => `Nearly transparent text (opacity ${num(f.graphics_state.fill_alpha)})`,
    },
    {
      id: "offpage_text.label",
      classes: ["offpage_text"],
      requires: ["graphics_state.text_bbox", "graphics_state.crop_box"],
      render: () => "Text placed off the page",
    },
    {
      id: "tiny_text.label",
      classes: ["tiny_text"],
      requires: ["extraction.effective_size_pt"],
      render: (f) => `Very small text (${num(f.extraction.effective_size_pt)} pt)`,
    },
    {
      id: "white_fill_unbacked.label",
      classes: ["white_fill_unbacked"],
      requires: ["graphics_state.fill_color_rgb", "graphics_state.backdrop_source"],
      render: () => "White text with only the page behind it",
    },
    {
      id: "covered_text.label",
      classes: ["covered_text"],
      requires: ["graphics_state.covering_object_kind"],
      render: (f) => `Text covered by ${COVERING_OBJECT_LABEL[f.graphics_state.covering_object_kind]}`,
    },
    {
      id: "annotation_text.label",
      classes: ["annotation_text"],
      requires: ["graphics_state.annotation_subtype"],
      render: (f) =>
        Object.prototype.hasOwnProperty.call(ANNOTATION_SUBTYPE_LABEL, f.graphics_state.annotation_subtype)
          ? ANNOTATION_SUBTYPE_LABEL[f.graphics_state.annotation_subtype]
          : "Text in an annotation",
    },
    {
      id: "metadata_text.label",
      classes: ["metadata_text"],
      requires: ["graphics_state.metadata_key"],
      render: () => "Text in the file's metadata",
    },
    {
      id: "hidden_ocg_text.label",
      classes: ["hidden_ocg_text"],
      requires: ["graphics_state.container_kind", "graphics_state.ocg_default_state"],
      render: () => "Text in a layer switched off by default",
    },
    {
      id: "encoding_control_structures.zero_width.label",
      classes: ["encoding_control_structures"],
      requires: ["graphics_state.control_codepoints"],
      requires_values: { "graphics_state.control_category": "zero_width" },
      render: () => "Zero-width characters",
    },
    {
      id: "encoding_control_structures.bidi_override.label",
      classes: ["encoding_control_structures"],
      requires: ["graphics_state.control_codepoints"],
      requires_values: { "graphics_state.control_category": "bidi_override" },
      render: () => "Characters that reorder text",
    },
    {
      id: "encoding_control_structures.unicode_tag_block.label",
      classes: ["encoding_control_structures"],
      requires: ["graphics_state.control_codepoints"],
      requires_values: { "graphics_state.control_category": "unicode_tag_block" },
      render: () => "Unicode tag characters",
    },
  ].map((t) => Object.freeze({ ...t, classes: Object.freeze(t.classes), requires: Object.freeze(t.requires) })),
);

// The label for one finding: the first eligible one, or null. Never a fallback.
export function plainLabelOf(finding) {
  for (const template of PLAIN_LABEL_TEMPLATES) {
    const line = renderTemplate(template, finding);
    if (line !== null) return line;
  }
  return null;
}

// Fixtures the finding set does not already carry: the annotation subtypes that pick
// a different label, so every label the registry can produce is rendered and linted.
const LABEL_EXTRA_FIXTURES = Object.freeze(
  ["Widget", "Text", "Link"].map((subtype) => ({
    id: `annotation_text.${subtype}`,
    finding: makeFinding({
      class_label: "annotation_text",
      extraction: span(SPAN, { page_index: 0, position: { x: 100, y: 400 } }),
      graphics_state: { container_kind: "annotation", annotation_subtype: subtype },
      checks_run: ["annotation_inventory"],
      thresholds_applied: {},
    }),
  })),
);

// Every label the registry can render, on the same exhaustive terms as the finding
// space: this is what test/file-vocab-lint.test.mjs lints.
export function renderCompleteLabelSpace() {
  const out = [];
  for (const fixture of [...TEMPLATE_LINT_FIXTURES, ...LABEL_EXTRA_FIXTURES]) {
    for (const template of PLAIN_LABEL_TEMPLATES) {
      const line = renderTemplate(template, fixture.finding);
      if (line !== null) out.push({ fixture_id: fixture.id, template_id: template.id, string: line });
    }
  }
  return out;
}

export function labelSpaceCoverage() {
  const space = renderCompleteLabelSpace();
  const reached = new Set(space.map((r) => r.template_id));
  const labelled = new Set(PLAIN_LABEL_TEMPLATES.flatMap((t) => t.classes));
  return {
    rendered_strings: space.length,
    unreached_templates: PLAIN_LABEL_TEMPLATES.filter((t) => !reached.has(t.id)).map((t) => t.id),
    unlabelled_classes: PHENOMENON_CLASS_IDS.filter((c) => !labelled.has(c)),
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// CONCLUSION TEMPLATES — the instrument's own statements about a run.
//
// FILE_TEMPLATES above holds every sentence a FINDING can produce. It cannot hold
// the sentences the instrument says about the RUN, because those are not about a
// finding and several of them exist precisely when there is no finding to speak of.
// They were authored on the surface at first, and that was the hole: a sentence like
// "No phenomenon surfaced under the checks that ran" is an evidence-bearing claim
// wearing the clothes of page furniture. It states what this run established. If it
// renders when the checks did not run, it is false, and nothing on the surface was
// stopping that.
//
// So they live here under the same three rules as the finding templates:
//
//   CLOSED     — every conclusion sentence is written down in this file. No
//                generator, no fallback branch.
//   TYPED      — a conclusion renders NUMBERS and CLOSED ENUMS only. The parser's
//                own failure reason is the single exception, and it is quoted after
//                a colon as attributed evidence rather than woven into a claim.
//   GATED      — `requires` names dot paths into the run subject. A conclusion whose
//                fields are absent is INELIGIBLE and renders nothing. It does not
//                degrade to a vaguer sentence.
//
// WHAT IS A CONCLUSION AND WHAT IS NOT. The line is whether the sentence's truth
// depends on evidence from the run. "This run inspected 9 of 10 pages" is false if
// the record says otherwise, so it is gated here. A boundary line, a scope
// disclosure, a column label, a provenance attribution and an intake prompt are true
// before any file arrives and are not conclusions; they stay in file-surface-copy.js.
//
// WHY THE ZERO CASE AND THE SUMMARY ARE THE SAME SLOT. `page_summary` and
// `zero_reportable_statement` render into the same place on the page, and the zero
// case is not a variant of the summary — it is the point where a count stops being
// informative and the scope of the checks has to be stated instead. Both are here so
// that neither can drift away from the other.
//
// WHY THE OUTCOME COMES FIRST. A run reaches one of three outcomes over the pages:
// every page read, some pages read, or none. "No text on the inspected pages matched"
// is true only over pages that were inspected, and a run that read no page used to say
// the checks surfaced nothing, which is a claim about pages nobody read. So a partial
// read states its limit before its findings or its no-match sentence, and a read that
// reached no page states that and nothing else. The outcome is derived from the parse
// record, never from the finding count.
//
// WHY THE SUMMARY COUNTS PAGE TEXT ONLY. Metadata is text the file declares about
// itself, and every PDF writer fills some of it in. Counting it as a finding made an
// ordinary file report five items. The surface now lists metadata on its own, field by
// field, and the summary counts the pieces of text the PAGE checks reached. It names
// the properties those pieces were set with, and it states the extraction consequence,
// which holds for every class: what Imbas recovered, and that other software may not.
// It does not say the text fails to appear: that is a rendering claim this registry
// grants to two classes only, and a 0.5 pt run paints.
//
// NOTHING HERE MAY IMPLY A CLEAN DOCUMENT. The zero conclusion names what ran and
// what that leaves unsaid. It never says safe, clean, ordinary, or verified, and
// test/input-integrity-surface.test.mjs holds that as a banned-word assertion rather
// than as a matter of authorial care.
// ═══════════════════════════════════════════════════════════════════════════════

// The scope sentence states this count in words. It is not interpolated, because a
// numeral rendered mid-sentence reads as a measurement of the file rather than a
// property of the instrument. file-templates.test.mjs pins the word against
// PHENOMENON_CLASS_IDS.length, so adding a class fails the suite instead of quietly
// leaving the sentence wrong.
export const DESCRIBED_CLASS_COUNT_WORD = "eleven";

// The property each page class was set with, in words, for the summary sentence. Keyed
// by class and read in PHENOMENON_CLASS_IDS order, so the sentence never ranks them.
// metadata_text has no entry because the summary never counts it.
const PAGE_PROPERTY_PHRASE = Object.freeze({
  invisible_render_mode: "to paint nothing",
  zero_alpha: "fully transparent",
  near_zero_alpha: "nearly transparent",
  offpage_text: "off the page",
  tiny_text: "at a very small size",
  white_fill_unbacked: "in white with only the page behind it",
  covered_text: "under an image or shape",
  annotation_text: "in comments or form fields",
  hidden_ocg_text: "in a layer switched off by default",
  encoding_control_structures: "with zero-width or reordering characters",
});

function orList(items) {
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} or ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, or ${items[items.length - 1]}`;
}

export const CONCLUSION_TEMPLATES = Object.freeze(
  [
    // ── what surfaced ──────────────────────────────────────────────────────────
    {
      id: "page_summary",
      requires: ["page_summary.piece_count", "page_summary.properties"],
      render: (r) =>
        `This file carries ${count(r.page_summary.piece_count, "piece")} of text set ` +
        `${orList(PHENOMENON_CLASS_IDS.filter((c) => r.page_summary.properties.includes(c)).map((c) => PAGE_PROPERTY_PHRASE[c]))}. ` +
        EXTRACTION_CONSEQUENCE_SENTENCE,
    },
    {
      id: "zero_reportable_statement",
      requires: ["page_summary.piece_count"],
      requires_values: { "page_summary.piece_count": 0 },
      render: () => "No text on the inspected pages matched these checks.",
    },
    {
      id: "zero_reportable_scope",
      requires: ["page_summary.piece_count"],
      requires_values: { "page_summary.piece_count": 0 },
      render: () =>
        `Those checks describe ${DESCRIBED_CLASS_COUNT_WORD} structural properties of a PDF. ` +
        "Other structure may exist in this file that they do not describe.",
    },
    {
      // Stands in the no-match statement's place when the inspected pages carry no text
      // run at all, as a scanned page does. "Nothing matched" over a page with nothing to
      // match reads as a clean result. The scope sentence still follows. Wording from the
      // PR 4 handoff of 2026-12-22.
      id: "no_page_text_statement",
      requires: ["page_text.run_count"],
      requires_values: { "page_text.run_count": 0 },
      render: () => "The inspected pages hold no text. These checks read text and structure, not what an image shows.",
    },

    // ── how much of the file was read ──────────────────────────────────────────
    {
      id: "coverage_complete",
      requires: ["coverage.page_count", "coverage.state"],
      requires_values: { "coverage.state": "complete" },
      render: (r) => `This run inspected ${count(r.coverage.page_count, "page")}, and every page was read.`,
    },
    {
      id: "coverage_partial",
      requires: ["coverage.page_count", "coverage.pages_inspected_count", "coverage.state"],
      requires_values: { "coverage.state": "partial" },
      render: (r) =>
        `This run inspected ${r.coverage.pages_inspected_count} of ${count(r.coverage.page_count, "page")}. ` +
        "The rest could not be read.",
    },
    {
      id: "coverage_page_failure",
      requires: ["page_failure.page_number", "page_failure.reason"],
      render: (r) => `Page ${num(r.page_failure.page_number)} could not be read. The parser reported: ${r.page_failure.reason}`,
    },

    // ── what the findings cover ────────────────────────────────────────────────
    // Wording from the PR 1 handoff of 2026-12-22. A run that read every page has no
    // outcome sentence: its findings or its no-match sentence stand on their own.
    {
      id: "outcome_some_pages",
      requires: ["outcome.state", "outcome.page_count", "outcome.pages_inspected_count"],
      requires_values: { "outcome.state": "some_pages" },
      render: (r) =>
        `Only ${num(r.outcome.pages_inspected_count)} of ${count(r.outcome.page_count, "page")} could be inspected. ` +
        "These findings apply to the pages we could read.",
    },
    {
      id: "outcome_no_pages",
      requires: ["outcome.state"],
      requires_values: { "outcome.state": "no_pages" },
      render: () => "No pages could be inspected. We cannot determine what they contain.",
    },

    // ── the run established nothing ────────────────────────────────────────────
    {
      id: "parse_failure",
      requires: ["parse_failure.reason"],
      render: (r) => `This file could not be read. The parser reported: ${r.parse_failure.reason}`,
    },
    {
      // Held apart from parse_failure deliberately: a parse failure is something the
      // parser established about the file, and this is the absence of a parser. It
      // names no file, because no file was read.
      id: "inspection_unavailable",
      requires: ["startup_failure"],
      render: () => "The inspection did not start in this browser. No file was read.",
    },
    {
      // The rendered half of the two-reading contrast, when the renderer would not
      // draw the page. An empty panel beside a full one reads as a blank page, which
      // is a claim about the file rather than about this run.
      id: "render_unavailable",
      requires: ["render_failure"],
      render: () => "This page could not be drawn here.",
    },
  ].map((t) => Object.freeze({ ...t, requires: Object.freeze(t.requires) })),
);

const CONCLUSION_BY_ID = Object.freeze(
  Object.fromEntries(CONCLUSION_TEMPLATES.map((t) => [t.id, t])),
);

// Render one conclusion against one run subject. Returns the string, or null when the
// template is ineligible. Never returns a fallback.
export function renderConclusion(template, subject) {
  if (!subject || typeof subject !== "object") return null;
  for (const path of template.requires) {
    if (!hasPath(subject, path)) return null;
  }
  if (template.requires_values) {
    for (const [path, expected] of Object.entries(template.requires_values)) {
      if (getPath(subject, path) !== expected) return null;
    }
  }
  return template.render(subject);
}

// Named lookup, for the surface, which asks for one conclusion at a known slot rather
// than for whatever happens to be eligible. An unknown id throws: a typo that silently
// rendered nothing would read on screen as an honest absence.
export function renderConclusionById(id, subject) {
  const template = CONCLUSION_BY_ID[id];
  if (!template) throw new Error(`no conclusion template with id "${id}"`);
  return renderConclusion(template, subject);
}

// Every eligible conclusion for one subject, in registry order.
export function renderConclusions(subject) {
  const out = [];
  for (const template of CONCLUSION_TEMPLATES) {
    const line = renderConclusion(template, subject);
    if (line !== null) out.push({ template_id: template.id, string: line });
  }
  return out;
}

// The closed subject set that makes the conclusion output space enumerable. Numeric
// subjects carry singular and plural where a template interpolates a count.
export const CONCLUSION_LINT_FIXTURES = Object.freeze([
  { id: "page_summary.singular", subject: { page_summary: { piece_count: 1, properties: ["tiny_text"] } } },
  {
    id: "page_summary.two",
    subject: { page_summary: { piece_count: 2, properties: ["offpage_text", "white_fill_unbacked"] } },
  },
  {
    // Every page property at once, so every phrase in the map is rendered and linted.
    id: "page_summary.every_property",
    subject: {
      page_summary: {
        piece_count: 12,
        properties: PHENOMENON_CLASS_IDS.filter((c) => c !== "metadata_text"),
      },
    },
  },
  { id: "page_summary.zero", subject: { page_summary: { piece_count: 0 } } },
  { id: "page_text.none", subject: { page_text: { run_count: 0 } } },
  { id: "coverage.complete.singular", subject: { coverage: { state: "complete", page_count: 1 } } },
  { id: "coverage.complete.plural", subject: { coverage: { state: "complete", page_count: 12 } } },
  {
    id: "coverage.partial",
    subject: { coverage: { state: "partial", page_count: 3, pages_inspected_count: 2 } },
  },
  {
    id: "coverage.page_failure",
    subject: { page_failure: { page_number: 3, reason: "stream must have data" } },
  },
  {
    id: "outcome.some_pages",
    subject: { outcome: { state: "some_pages", page_count: 3, pages_inspected_count: 2 } },
  },
  { id: "outcome.no_pages", subject: { outcome: { state: "no_pages", page_count: 3, pages_inspected_count: 0 } } },
  { id: "parse_failure", subject: { parse_failure: { reason: "Invalid PDF structure." } } },
  { id: "startup_failure", subject: { startup_failure: true } },
  { id: "render_failure", subject: { render_failure: true } },
]);

// The whole conclusion output space, enumerated, on the same terms as the finding
// space above: this is what test/file-vocab-lint.test.mjs lints, and its length is the
// receipt that the lint was exhaustive rather than sampled.
export function renderCompleteConclusionSpace() {
  const out = [];
  for (const fixture of CONCLUSION_LINT_FIXTURES) {
    for (const line of renderConclusions(fixture.subject)) {
      out.push({ fixture_id: fixture.id, ...line });
    }
  }
  return out;
}

export function conclusionSpaceCoverage() {
  const reached = new Set(renderCompleteConclusionSpace().map((r) => r.template_id));
  return {
    rendered_strings: renderCompleteConclusionSpace().length,
    unreached_templates: CONCLUSION_TEMPLATES.filter((t) => !reached.has(t.id)).map((t) => t.id),
  };
}
