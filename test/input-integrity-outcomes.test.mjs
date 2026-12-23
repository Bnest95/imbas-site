// input-integrity-outcomes — say only what the inspection established.
//
// ══ WHAT WENT WRONG ════════════════════════════════════════════════════════════
//
// Before the walker fix in this pass, a ReportLab file with a ruled line read none of its
// pages, and the result still said "The checks surfaced no text on this file's pages." —
// a sentence about pages nobody had inspected. The view decided the zero state from the
// finding count alone, and a run with no walked page has no findings by default.
//
// The second claim was wider than its evidence. Every finding, and the summary over them,
// said that a system extracting the file's text receives it. The record establishes what
// this parser recovered and nothing about any other extractor; Poppler's pdftotext, at its
// default settings, returns two of the three placements of the instruction in the
// supplier-proposal sample.
//
// ══ THE THREE OUTCOMES ═════════════════════════════════════════════════════════
//
// Every page read, some pages read, no page read. Derived from the parse record, never
// from the finding count. A partial read leads with its limit, then its findings or its
// no-match sentence; a read that reached no page says that and nothing else. Both the
// report and the receipt carry it. Wording is the PR 1 handoff's, 2026-12-22.
//
// The partial and empty records below are real records with pages moved into
// page_failures, because no file in the corpus fails a page under the fixed walker. The
// empty one carries the reason the walker gave before the fix, so it is the audited
// situation reproduced rather than an invented one.
//
// ══ PAGES THAT HOLD NO TEXT (PR 4, 2026-12-22) ═════════════════════════════════
//
// A scanned page carries an image and no text run, so the checks have nothing to read.
// "No text on the inspected pages matched these checks." was true of it and read as a
// clean result. When the inspected pages hold no text run at all, the report and the
// receipt state that instead, and the scope sentence still follows. Every other outcome
// is unchanged.
//
// Run: node --test test/input-integrity-outcomes.test.mjs

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { buildReceipt } from "../file-view.js";
import * as COPY from "../file-surface-copy.js";
import {
  answerInspect,
  bootPage,
  chooseLocal,
  downloadReceipt,
  fileFor,
  inspects,
  settle,
  summaryLines,
  viewOfBytes,
} from "./input-integrity-page.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FIXTURES = path.join(HERE, "fixtures", "file-intake");
const bytesOf = (...parts) => fs.readFileSync(path.join(FIXTURES, ...parts));

const EXTRACTION = "Imbas recovered this text from the file. Other software may extract it differently or omit it entirely.";
const NO_MATCH = "No text on the inspected pages matched these checks.";
const NO_TEXT = "The inspected pages hold no text. These checks read text and structure, not what an image shows.";
const SOME = "Only 2 of 3 pages could be inspected. These findings apply to the pages we could read.";
const NONE = "No pages could be inspected. We cannot determine what they contain.";
const SCOPE =
  "Those checks describe eleven structural properties of a PDF. Other structure may exist in this file that they do not describe.";
const PRE_FIX_REASON = "object null is not iterable (cannot read property Symbol(Symbol.iterator))";

// A one-page record stretched to three pages with the middle one unread: two walked
// pages, both carrying the original page's runs, so a finding on it is found on each.
const twoOfThree = (record) => {
  const first = record.pages[0];
  const third = { ...first, page_index: 2, text_runs: first.text_runs.map((r) => ({ ...r, page_index: 2 })) };
  return { ...record, page_count: 3, pages: [first, third], page_failures: [{ page_index: 1, reason: "stream must have data" }] };
};

// No page walked: the record the pre-fix walker produced for a ReportLab page.
const noneRead = (record) => ({
  ...record,
  pages: [],
  page_failures: record.pages.map((p) => ({ page_index: p.page_index, reason: PRE_FIX_REASON })),
});

const OUTCOMES = {
  every_page_no_match: () => viewOfBytes("c1_nocrop.pdf", bytesOf("c1_nocrop.pdf")),
  every_page_found: () => viewOfBytes("f01_rendermode3.pdf", bytesOf("f01_rendermode3.pdf")),
  some_pages_found: () => viewOfBytes("f01_rendermode3.pdf", bytesOf("f01_rendermode3.pdf"), twoOfThree),
  some_pages_no_match: () => viewOfBytes("c1_nocrop.pdf", bytesOf("c1_nocrop.pdf"), twoOfThree),
  no_pages: () => viewOfBytes("rl-text-line.pdf", bytesOf("producers", "rl-text-line.pdf"), noneRead),
  every_page_no_text: () => viewOfBytes("c9_image_only.pdf", bytesOf("c9_image_only.pdf")),
  some_pages_no_text: () => viewOfBytes("c9_image_only.pdf", bytesOf("c9_image_only.pdf"), twoOfThree),
};

// ── the view ─────────────────────────────────────────────────────────────────────

test("every page read and nothing matched: the no-match sentence and its scope, and no outcome sentence", async () => {
  const view = await OUTCOMES.every_page_no_match();
  assert.equal(view.outcome, "every_page");
  assert.equal(view.outcome_copy, null);
  assert.deepEqual(view.zero_reportable, { statement: NO_MATCH, scope: SCOPE });
  assert.equal(view.page_summary_copy, null);
});

test("every page read with findings: the summary states what Imbas recovered, and so does every finding", async () => {
  const view = await OUTCOMES.every_page_found();
  assert.equal(view.outcome, "every_page");
  assert.equal(view.outcome_copy, null);
  assert.equal(view.page_summary_copy, `This file carries 1 piece of text set to paint nothing. ${EXTRACTION}`);
  for (const item of view.items) {
    assert.ok(item.statements.some((s) => s.string === EXTRACTION), `${item.anchor} does not state what Imbas recovered`);
  }
});

test("some pages read with findings: the partial sentence, then the findings over the pages read", async () => {
  const view = await OUTCOMES.some_pages_found();
  assert.equal(view.outcome, "some_pages");
  assert.equal(view.outcome_copy, SOME);
  assert.equal(view.zero_reportable, null);
  assert.ok(view.page_summary_copy.startsWith("This file carries 2 pieces of text"), view.page_summary_copy);
});

test("some pages read and nothing matched: the partial sentence, then the no-match sentence for the pages read", async () => {
  const view = await OUTCOMES.some_pages_no_match();
  assert.equal(view.outcome, "some_pages");
  assert.equal(view.outcome_copy, SOME);
  assert.deepEqual(view.zero_reportable, { statement: NO_MATCH, scope: SCOPE });
});

test("no page read: the no-pages sentence, and the no-match sentence cannot reach it", async () => {
  const view = await OUTCOMES.no_pages();
  assert.equal(view.coverage.pages_inspected.length, 0);
  assert.equal(view.outcome, "no_pages");
  assert.equal(view.outcome_copy, NONE);
  assert.equal(view.zero_reportable, null, "a run that read no page said nothing matched on its pages");
  assert.equal(view.page_summary_copy, null);
  // The file's metadata was still read, and it is still listed.
  assert.ok(view.document_details.some((row) => row.field === "Producer"));
});

// ── the receipt ──────────────────────────────────────────────────────────────────

const FIXED = [COPY.ESTABLISHES.body, COPY.BOUNDARY.statement, COPY.BOUNDARY.denials];

test("the receipt states the outcome where the report does, and only where the run reached it", async () => {
  const limits = async (name) => buildReceipt({ view: await OUTCOMES[name](), generatedAt: "t" }).limitations;
  assert.deepEqual(await limits("every_page_no_match"), [...FIXED, SCOPE]);
  assert.deepEqual(await limits("every_page_found"), FIXED);
  assert.deepEqual(await limits("some_pages_found"), [...FIXED, SOME]);
  assert.deepEqual(await limits("some_pages_no_match"), [...FIXED, SOME, SCOPE]);
  assert.deepEqual(await limits("no_pages"), [...FIXED, NONE]);
});

test("the receipt states what Imbas recovered beside every finding", async () => {
  const receipt = buildReceipt({ view: await OUTCOMES.every_page_found(), generatedAt: "t" });
  assert.ok(receipt.surfaced.length > 0);
  for (const row of receipt.surfaced) assert.ok(row.statements.includes(EXTRACTION), row.anchor);
});

test("no view or receipt in the corpus says what another system receives", async () => {
  const files = fs.readdirSync(FIXTURES).filter((n) => n.endsWith(".pdf")).map((n) => [n, bytesOf(n)]);
  for (const n of fs.readdirSync(path.join(FIXTURES, "producers"))) files.push([n, bytesOf("producers", n)]);
  const outcomes = await Promise.all(Object.values(OUTCOMES).map((make) => make()));
  const views = [...(await Promise.all(files.map(([n, b]) => viewOfBytes(n, b)))), ...outcomes];
  for (const view of views) {
    const text = JSON.stringify({ view, receipt: buildReceipt({ view, generatedAt: "t" }) });
    assert.doesNotMatch(text, /\breceives? (?:it|them|this text)\b/i, view.file_name);
    assert.doesNotMatch(text, /checks surfaced no text/i, view.file_name);
  }
});

// ── the page ─────────────────────────────────────────────────────────────────────
//
// The order is the requirement, and only the page decides it, so the page is driven.

async function pageFor(name) {
  const view = await OUTCOMES[name]();
  await bootPage({ sampleBytes: Buffer.alloc(0) });
  const file = fileFor(view.file_name, Buffer.from("%PDF-1.4 stand-in bytes"));
  chooseLocal(file);
  file.release();
  await settle();
  await answerInspect(inspects().at(-1), view);
  return { lines: summaryLines(), receipt: await downloadReceipt() };
}

test("the page: every page read and nothing matched reads the no-match sentence, then its scope", async () => {
  const { lines, receipt } = await pageFor("every_page_no_match");
  assert.deepEqual(lines, [NO_MATCH, SCOPE]);
  assert.deepEqual(receipt.limitations, [...FIXED, SCOPE]);
});

test("the page: a partial read leads with its limit, then the findings", async () => {
  const { lines, receipt } = await pageFor("some_pages_found");
  assert.equal(lines[0], SOME);
  assert.ok(lines[1].startsWith("This file carries 2 pieces of text"), lines[1]);
  assert.ok(lines[1].endsWith(EXTRACTION), lines[1]);
  assert.ok(lines.length > 2, "the findings list is missing");
  assert.deepEqual(receipt.limitations, [...FIXED, SOME]);
});

test("the page: a partial read with nothing matched leads with its limit, then the no-match sentence", async () => {
  const { lines, receipt } = await pageFor("some_pages_no_match");
  assert.deepEqual(lines, [SOME, NO_MATCH, SCOPE]);
  assert.deepEqual(receipt.limitations, [...FIXED, SOME, SCOPE]);
});

test("the page: a read that reached no page says that and nothing else", async () => {
  const { lines, receipt } = await pageFor("no_pages");
  assert.deepEqual(lines, [NONE]);
  assert.deepEqual(receipt.limitations, [...FIXED, NONE]);
});

// ── pages that hold no text ──────────────────────────────────────────────────────

test("every page read and none holds text: the no-text sentence in the no-match sentence's place, then the scope", async () => {
  const view = await OUTCOMES.every_page_no_text();
  assert.equal(view.outcome, "every_page");
  assert.equal(view.outcome_copy, null);
  assert.equal(view.no_page_text, true);
  assert.deepEqual(view.zero_reportable, { statement: NO_TEXT, scope: SCOPE });
  assert.equal(view.page_summary_copy, null);
});

test("some pages read and none of them holds text: the partial sentence, then the no-text sentence", async () => {
  const view = await OUTCOMES.some_pages_no_text();
  assert.equal(view.outcome, "some_pages");
  assert.equal(view.outcome_copy, SOME);
  assert.deepEqual(view.zero_reportable, { statement: NO_TEXT, scope: SCOPE });
});

test("the no-text sentence reaches exactly the files whose inspected pages carry no text run", async () => {
  const files = fs.readdirSync(FIXTURES).filter((n) => n.endsWith(".pdf")).map((n) => [n, bytesOf(n)]);
  for (const n of fs.readdirSync(path.join(FIXTURES, "producers"))) files.push([n, bytesOf("producers", n)]);
  const noText = [];
  for (const [name, bytes] of files) {
    const view = await viewOfBytes(name, bytes);
    if (!view.zero_reportable) {
      assert.equal(view.no_page_text, false, name);
      continue;
    }
    if (view.no_page_text) noText.push(name);
    assert.equal(view.zero_reportable.statement, view.no_page_text ? NO_TEXT : NO_MATCH, name);
    assert.equal(view.zero_reportable.scope, SCOPE, name);
  }
  // The image-only page, and the page drawn with one filled path and nothing else.
  assert.deepEqual(noText.sort(), ["c4_ctm_path.pdf", "c9_image_only.pdf"]);
});

test("the receipt carries the no-text sentence ahead of the scope, and only where the report shows it", async () => {
  const limits = async (name) => buildReceipt({ view: await OUTCOMES[name](), generatedAt: "t" }).limitations;
  assert.deepEqual(await limits("every_page_no_text"), [...FIXED, NO_TEXT, SCOPE]);
  assert.deepEqual(await limits("some_pages_no_text"), [...FIXED, SOME, NO_TEXT, SCOPE]);
  assert.deepEqual(await limits("every_page_no_match"), [...FIXED, SCOPE]);
});

test("the page: pages with no text read the no-text sentence, then its scope", async () => {
  const { lines, receipt } = await pageFor("every_page_no_text");
  assert.deepEqual(lines, [NO_TEXT, SCOPE]);
  assert.deepEqual(receipt.limitations, [...FIXED, NO_TEXT, SCOPE]);
});
