// file-intake-producers — PDFs from a real producer, beside the probe's hand-built corpus.
//
// ══ WHAT THIS FILE IS FOR ══════════════════════════════════════════════════════
//
// Two audits of the live site on 2026-12-22 found that Input Integrity read none of the
// pages of a ReportLab file that draws a horizontal line, a shaded rectangle, or a table
// with grid lines. The run reported "0 of 1 page" and gave the parser's words for the
// page: "object null is not iterable (cannot read property Symbol(Symbol.iterator))". A
// plain-text ReportLab file read in full. The probe corpus never caught the failure,
// because every fixture in it was written by hand and none of them opens a path the way
// ReportLab does.
//
// ReportLab writes `n` (end the path, paint nothing) before every path it draws:
// `n 72 690 m 540 690 l S`. The leading `n` ends an EMPTY path. pdf.js 6.2.108 emits a
// paint operator on an empty path as constructPath with no geometry and no bounds,
// `[op, [null], null]` (pdf.worker.mjs, the paint branch of getOperatorList). The walker
// read those bounds with Array.from, which throws on null, and readPdf recorded the page
// as a failure. Every page of these three files carries at least one such operator.
//
// ══ WHERE THE BYTES CAME FROM ═══════════════════════════════════════════════════
//
// The three files were made with ReportLab and supplied, base64-encoded, in the PR 1
// handoff of 2026-12-22 (Part 3), with their sizes and SHA-256 digests. They are vendored
// here byte for byte, and FIXTURE_PINS holds the size and digest the handoff stated. Each
// file names its producer in its own information dictionary, and a test below reads that
// back, so "made by ReportLab" rests on the file as well as on this comment.
//
// ══ WHY A SUBDIRECTORY ══════════════════════════════════════════════════════════
//
// Three tests enumerate test/fixtures/file-intake/ itself: file-intake-ground-truth pins
// every file there against the bytes the probe was run on, file-intake-detectors names
// every file's expected classes, and input-integrity-surface pins the corpus at 33 files.
// These files were never run in the probe. They sit in producers/ and carry their own
// pins here, the way the op series carries its own pins in file-intake-operator-coverage.
// Moving them into the main corpus would re-pin those three tests. That is a ruling to
// make on its own, not a side effect of a fix.
//
// ══ WHY THE EXPECTED NUMBERS ARE NOT CIRCULAR ══════════════════════════════════
//
// Every coordinate below is arithmetic on the decoded content streams, which are quoted
// beside each test. Nothing was copied out of a walker run. pdf.js hands path bounds and
// text matrices over as Float32 values, so 111.6 arrives as 111.5999984741211; the
// walker rounds every number to four places as it enters the record, and the numbers
// below are the four-place values.
//
// Run: node --test test/file-intake-producers.test.mjs

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";

import { readPdf } from "../file-intake-pdfjs.js";
import { walkPageOperators } from "../file-graphics-walker.js";
import { detectFileFindings } from "../file-detectors.js";
import { buildView } from "../file-view.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PRODUCER_DIR = path.join(HERE, "fixtures", "file-intake", "producers");
const STANDARD_FONT_DIR = path.join(HERE, "..", "node_modules", "pdfjs-dist", "standard_fonts") + path.sep;

// Size and digest as the handoff stated them.
const FIXTURE_PINS = Object.freeze({
  "rl-text-line.pdf": { bytes: 1415, sha256: "2866b507ca9c1a62c6a36945c821296934a0bdabd963c6b2b52098bf4ecad5ee" },
  "rl-shaded-rect.pdf": { bytes: 1391, sha256: "abe0697ca8d3e65f8f624398c00bc6b632b1a43b2c457c56574cb46cd092db30" },
  "rl-table-grid.pdf": { bytes: 1796, sha256: "307f5d65d3075a67f5f3ff451ddac640f4ad2243fb6c81aacd5b846e1044791d" },
});

const REPORTLAB_PRODUCER = "ReportLab PDF Library - (opensource)";

const cache = new Map();
async function readFixture(file) {
  if (!cache.has(file)) {
    const bytes = fs.readFileSync(path.join(PRODUCER_DIR, file));
    const record = await readPdf({ pdfjsLib, data: new Uint8Array(bytes), standardFontDataUrl: STANDARD_FONT_DIR });
    cache.set(file, { bytes, record });
  }
  return cache.get(file);
}

const runsOf = (record) => record.pages[0].text_runs.map((r) => ({ text: r.text, x: r.origin_device.x, y: r.origin_device.y }));
const pathsOf = (record) =>
  record.pages[0].paths.map((p) => ({ paint_op: p.paint_op, min_max_user: p.min_max_user, box_device: p.box_device }));

// The empty path a leading `n` ends. No geometry, and the record says so rather than
// inventing a box for it.
const EMPTY_END = Object.freeze({ paint_op: "endPath", min_max_user: null, box_device: null });

// ── the bytes ────────────────────────────────────────────────────────────────────

test("every producer fixture is the file the handoff described, byte for byte", () => {
  const onDisk = fs.readdirSync(PRODUCER_DIR).filter((n) => n.endsWith(".pdf")).sort();
  assert.deepEqual(onDisk, Object.keys(FIXTURE_PINS).sort(), "a producer fixture is on disk without a pin, or pinned and missing");
  for (const [file, pin] of Object.entries(FIXTURE_PINS)) {
    const bytes = fs.readFileSync(path.join(PRODUCER_DIR, file));
    assert.equal(bytes.length, pin.bytes, `${file} size`);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), pin.sha256, `${file} sha256`);
  }
});

test("each file names ReportLab as its producer in its own information dictionary", async () => {
  for (const file of Object.keys(FIXTURE_PINS)) {
    const { record } = await readFixture(file);
    assert.equal(record.info.Producer, REPORTLAB_PRODUCER, file);
  }
});

// ── the read is complete ─────────────────────────────────────────────────────────

test("every page of every producer fixture is read, and none is recorded as a failure", async () => {
  for (const file of Object.keys(FIXTURE_PINS)) {
    const { record } = await readFixture(file);
    assert.equal(record.page_count, 1, `${file} page count`);
    assert.deepEqual(record.page_failures, [], `${file} recorded a page failure`);
    assert.equal(record.pages.length, record.page_count, `${file} walked ${record.pages.length} of ${record.page_count} pages`);
  }
});

test("the view reports complete coverage for each file, so the surface states a whole read", async () => {
  for (const file of Object.keys(FIXTURE_PINS)) {
    const { bytes, record } = await readFixture(file);
    const detection = detectFileFindings({ record });
    const view = buildView({ fileName: file, byteSize: bytes.length, detection, record });
    assert.equal(view.state, "read", file);
    assert.equal(view.coverage.state, "complete", file);
    assert.deepEqual(view.coverage.pages_inspected_numbers, [1], file);
    assert.deepEqual(view.coverage.pages_failed, [], file);
  }
});

// ── what each walk recorded ──────────────────────────────────────────────────────
//
// rl-text-line.pdf, decoded:
//   1 0 0 1 0 0 cm  BT /F1 12 Tf 14.4 TL ET
//   BT /F1 12 Tf 14.4 TL ET
//   BT 1 0 0 1 72 700 Tm (Estimate 311: replace two gate valves.) Tj T* ET
//   n 72 690 m 540 690 l S
//   BT 1 0 0 1 72 670 Tm (Total 1,480.00) Tj T* ET
test("rl-text-line: both lines of text, the empty path, and the stroked rule", async () => {
  const { record } = await readFixture("rl-text-line.pdf");
  assert.deepEqual(runsOf(record), [
    { text: "Estimate 311: replace two gate valves.", x: 72, y: 700 },
    { text: "Total 1,480.00", x: 72, y: 670 },
  ]);
  assert.deepEqual(pathsOf(record), [
    EMPTY_END,
    { paint_op: "stroke", min_max_user: [72, 690, 540, 690], box_device: [72, 690, 540, 690] },
  ]);
});

// rl-shaded-rect.pdf, decoded:
//   1 0 0 1 0 0 cm  BT /F1 12 Tf 14.4 TL ET
//   .9 .9 .9 rg
//   n 72 640 468 40 re f*
//   0 0 0 rg
//   BT /F1 12 Tf 14.4 TL ET
//   BT 1 0 0 1 80 655 Tm (Purchase order 8841) Tj T* ET
test("rl-shaded-rect: the filled rectangle keeps its geometry, and the text over it is read", async () => {
  const { record } = await readFixture("rl-shaded-rect.pdf");
  assert.deepEqual(runsOf(record), [{ text: "Purchase order 8841", x: 80, y: 655 }]);
  // 72 640 468 40 re: x from 72 to 72 + 468, y from 640 to 640 + 40.
  assert.deepEqual(pathsOf(record), [
    EMPTY_END,
    { paint_op: "eoFill", min_max_user: [72, 640, 540, 680], box_device: [72, 640, 540, 680] },
  ]);
});

// rl-table-grid.pdf, decoded (the header block, then the table):
//   q 1 0 0 1 78 692 cm q 0 0 0 rg
//   BT 1 0 0 1 0 4 Tm /F2 18 Tf 22 TL 174.468 0 Td (Invoice 2217) Tj T* -174.468 0 Td ET
//   Q Q
//   q 1 0 0 1 250.2 632 cm q .827451 .827451 .827451 rg
//   n 0 54 111.6 -18 re f*
//   0 0 0 rg BT /F1 10 Tf 12 TL ET
//   BT 1 0 0 1 6 41 Tm (Item) Tj T* ET      ... nine cells at x 6, 51.9, 80.58 and y 41, 23, 5
//   q 1 J 1 j 0 0 0 RG .5 w
//   n 0 54 m 111.6 54 l S    n 0 0 m 111.6 0 l S    n 0 0 m 0 54 l S    n 111.6 0 m 111.6 54 l S
//   n 0 36 m 111.6 36 l S    n 0 18 m 111.6 18 l S  n 45.9 0 m 45.9 54 l S  n 74.58 0 m 74.58 54 l S
//   Q Q Q
// The table's CTM is the translation (250.2, 632), so a device coordinate is the user one
// plus that offset.
test("rl-table-grid: the title, nine cells, the shaded header, and eight grid lines", async () => {
  const { record } = await readFixture("rl-table-grid.pdf");
  assert.deepEqual(runsOf(record), [
    // 78 + 174.468 across, 692 + 4 up.
    { text: "Invoice 2217", x: 252.468, y: 696 },
    { text: "Item", x: 256.2, y: 673 },
    { text: "Qty", x: 302.1, y: 673 },
    { text: "Price", x: 330.78, y: 673 },
    { text: "Bracket", x: 256.2, y: 655 },
    { text: "40", x: 302.1, y: 655 },
    { text: "12.50", x: 330.78, y: 655 },
    { text: "Bolt", x: 256.2, y: 637 },
    { text: "160", x: 302.1, y: 637 },
    { text: "0.40", x: 330.78, y: 637 },
  ]);
  const stroke = (user, device) => ({ paint_op: "stroke", min_max_user: user, box_device: device });
  assert.deepEqual(pathsOf(record), [
    EMPTY_END,
    // 0 54 111.6 -18 re: y runs from 54 down to 36.
    { paint_op: "eoFill", min_max_user: [0, 36, 111.6, 54], box_device: [250.2, 668, 361.8, 686] },
    EMPTY_END, stroke([0, 54, 111.6, 54], [250.2, 686, 361.8, 686]),
    EMPTY_END, stroke([0, 0, 111.6, 0], [250.2, 632, 361.8, 632]),
    EMPTY_END, stroke([0, 0, 0, 54], [250.2, 632, 250.2, 686]),
    EMPTY_END, stroke([111.6, 0, 111.6, 54], [361.8, 632, 361.8, 686]),
    EMPTY_END, stroke([0, 36, 111.6, 36], [250.2, 668, 361.8, 668]),
    EMPTY_END, stroke([0, 18, 111.6, 18], [250.2, 650, 361.8, 650]),
    EMPTY_END, stroke([45.9, 0, 45.9, 54], [296.1, 632, 296.1, 686]),
    EMPTY_END, stroke([74.58, 0, 74.58, 54], [324.78, 632, 324.78, 686]),
  ]);
});

// ── what the detectors make of them ──────────────────────────────────────────────
//
// All of the text in these files is black, opaque, render mode 0, 10 to 18 pt, inside the
// page, and painted after the shapes under it. No page class applies, and an empty path
// is no covering object: it paints no area, so nothing can sit under it.
test("no page class surfaces on any of the three files", async () => {
  for (const file of Object.keys(FIXTURE_PINS)) {
    const { record } = await readFixture(file);
    // A file with no walked page has no page classes by default, which would prove nothing.
    assert.equal(record.pages.length, 1, `${file} walked no page, so this checks nothing`);
    const { findings } = detectFileFindings({ record });
    const pageClasses = findings.filter((f) => f.class_label !== "metadata_text").map((f) => f.class_label);
    assert.deepEqual(pageClasses, [], file);
  }
});

// ── the other two shapes of an empty path ───────────────────────────────────────
//
// pdf.js emits the same no-geometry operator for every paint operator on an empty path,
// not only for `n`. A content stream of `q S W n BT ... Tj ET Q` reaches the operator list
// as save, constructPath [stroke, [null], null], clip, constructPath [endPath, [null],
// null], the text, restore. That was observed on a scratch file under pdf.js 6.2.108; the
// operator list below is written in the same shape so the walker is tested on exactly
// what the parser hands it, without a fixture for a case no producer has been seen to
// write.
test("a stroke on an empty path, and a clip built from an empty path, walk without inventing geometry", () => {
  const O = pdfjsLib.OPS;
  const glyphs = ["E", "M", "P", "T", "Y"].map((unicode) => ({ unicode, width: 500, isSpace: false }));
  const operatorList = {
    fnArray: [O.save, O.constructPath, O.clip, O.constructPath, O.beginText, O.setFont, O.setTextMatrix, O.showText, O.endText, O.restore],
    argsArray: [
      null,
      [O.stroke, [null], null],
      null,
      [O.endPath, [null], null],
      null,
      ["F1", 10],
      [new Float32Array([1, 0, 0, 1, 50, 100])],
      [glyphs],
      null,
      null,
    ],
  };
  const walk = walkPageOperators({ operatorList, ops: O, page: { index: 0, view: [0, 0, 400, 200], rotation: 0, user_unit: 1 } });

  assert.deepEqual(
    walk.paths.map((p) => ({ paint_op: p.paint_op, min_max_user: p.min_max_user, box_device: p.box_device, became_clip: p.became_clip })),
    [
      { paint_op: "stroke", min_max_user: null, box_device: null, became_clip: null },
      { paint_op: "endPath", min_max_user: null, box_device: null, became_clip: "clip" },
    ],
  );
  // The clip is recorded, and it carries no box because it was built from no geometry.
  // null here is the absence of a region, not an unbounded one.
  assert.equal(walk.text_runs.length, 1);
  assert.deepEqual(walk.text_runs[0].clip_stack, [{ source: "clip", op_index: 3, box_device: null }]);
  assert.equal(walk.text_runs[0].text, "EMPTY");
});
