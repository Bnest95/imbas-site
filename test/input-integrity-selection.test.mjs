// input-integrity-selection — the last file chosen owns everything the surface shows.
//
// ══ WHAT WENT WRONG ════════════════════════════════════════════════════════════
//
// Reproduced on the live site on 2026-12-22: delay the response for the supplier-proposal
// sample by three seconds, press "Inspect a constructed supplier proposal", then choose a
// local PDF inside the delay. The local file's result appears, and when the sample arrives
// the page switches to the sample's result. The second audit reported that the downloaded
// receipt switched with it. Nothing on the page knew which choice a late reply belonged
// to: the fetch was never cancelled, the file read and the worker's messages carried no
// identity, and a page drawing was matched to a slot by page number alone.
//
// The second audit also reported that after a forced worker failure the retry stalled.
// The page kept the dead worker and posted the next file to it, and nothing came back.
//
// ══ HOW THIS DRIVES THE PAGE ═══════════════════════════════════════════════════
//
// input-integrity.js runs as written, against the smallest stand-ins for the browser it
// touches: a node tree, a fetch whose reply the test releases, a File whose bytes the test
// releases, and a Worker whose replies the test sends. The stand-in worker runs the real
// parse, detection and view pipeline over the bytes the page posted to it, so a result
// carries the file's real name, summary and digest, and a wrong one cannot pass by
// resembling the right one. Each case imports a fresh copy of the module, so no state
// leaks from one case to the next.
//
// The worker's own half of the fix, which keeps an older inspection from holding the
// render handle, runs in a browser and is not reachable from node: the vendored pdf.js
// browser build does not load here. These cases cover the page's half.
//
// Run: node --test test/input-integrity-selection.test.mjs

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";

import { readPdf } from "../file-intake-pdfjs.js";
import { detectFileFindings } from "../file-detectors.js";
import { buildView } from "../file-view.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, "..");
const STANDARD_FONT_DIR = path.join(ROOT, "node_modules", "pdfjs-dist", "standard_fonts") + path.sep;
const MODULE_URL = pathToFileURL(path.join(ROOT, "input-integrity.js")).href;

const SAMPLE_BYTES = fs.readFileSync(path.join(ROOT, "vendor", "sample", "constructed-supplier-proposal.pdf"));
const SAMPLE_NAME = "constructed-supplier-proposal.pdf";
const LOCAL_BYTES = fs.readFileSync(path.join(HERE, "fixtures", "file-intake", "f01_rendermode3.pdf"));
const LOCAL_NAME = "my-local-file.pdf";
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");

// ── the smallest browser this module needs ─────────────────────────────────────────

class Node_ {
  constructor(tag) {
    this.tagName = String(tag).toUpperCase();
    this.children = [];
    this.parent = null;
    this.own = "";
    this.className = "";
    this.hidden = false;
    this.id = "";
    this.dataset = {};
    this.listeners = {};
    this.classList = { add() {}, remove() {} };
  }
  set textContent(v) {
    for (const c of this.children) c.parent = null;
    this.children = [];
    this.own = String(v);
  }
  get textContent() {
    return this.own + this.children.map((c) => c.textContent).join("");
  }
  append(...nodes) {
    for (const n of nodes) {
      n.remove();
      n.parent = this;
      this.children.push(n);
    }
  }
  replaceChildren(...nodes) {
    for (const c of this.children) c.parent = null;
    this.children = [];
    this.own = "";
    this.append(...nodes);
  }
  remove() {
    if (!this.parent) return;
    this.parent.children = this.parent.children.filter((c) => c !== this);
    this.parent = null;
  }
  get childElementCount() {
    return this.children.length;
  }
  addEventListener(type, fn) {
    (this.listeners[type] ||= []).push(fn);
  }
  fire(type, extra = {}) {
    for (const fn of this.listeners[type] || []) fn({ preventDefault() {}, ...extra });
  }
  click() {
    this.fire("click");
  }
  getContext() {
    const canvas = this;
    return {
      drawImage(bitmap) {
        canvas.drawn = bitmap.tag;
      },
      strokeRect() {},
    };
  }
  all(className, out = []) {
    for (const c of this.children) {
      if (c.className.split(/\s+/).includes(className)) out.push(c);
      c.all(className, out);
    }
    return out;
  }
  one(className) {
    return this.all(className)[0] ?? null;
  }
}

const deferred = () => {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

const abortError = () => new DOMException("The operation was aborted.", "AbortError");
const bufferOf = (bytes) => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);

// Every queued continuation in the page gets to run before the next step.
async function settle() {
  for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r));
}

class FakeWorker {
  constructor(url, options) {
    this.url = url;
    this.options = options;
    this.posted = [];
    this.terminated = false;
    this.onmessage = null;
    this.onerror = null;
    env.workers.push(this);
  }
  postMessage(message) {
    if (this.terminated) return;
    this.posted.push(message);
  }
  terminate() {
    this.terminated = true;
  }
}

let env = null;

async function boot() {
  const ids = ["intake-refusal", "processing", "result", "dropzone", "file-input", "choose", "sample", "sample-proposal"];
  const byId = Object.fromEntries(ids.map((id) => [id, Object.assign(new Node_(id === "file-input" ? "input" : "div"), { id })]));
  byId["intake-refusal"].hidden = true;
  const body = new Node_("body");
  env = { byId, body, workers: [], fetches: [], downloads: [] };

  globalThis.document = {
    readyState: "complete",
    body,
    querySelector: (selector) => byId[selector.replace(/^#/, "")] ?? null,
    createElement: (tag) => new Node_(tag),
    addEventListener() {},
  };
  globalThis.window = globalThis;
  globalThis.Worker = FakeWorker;
  globalThis.fetch = (url, init = {}) => {
    const reply = deferred();
    const entry = { url, signal: init.signal ?? null, release: () => reply.resolve({ ok: true, arrayBuffer: async () => bufferOf(SAMPLE_BYTES) }) };
    if (init.signal) {
      if (init.signal.aborted) reply.reject(abortError());
      init.signal.addEventListener("abort", () => reply.reject(abortError()));
    }
    env.fetches.push(entry);
    return reply.promise;
  };
  URL.createObjectURL = (blob) => {
    env.downloads.push(blob);
    return "blob:test";
  };
  URL.revokeObjectURL = () => {};

  // A fresh module instance per case: the query string makes it a different module.
  await import(`${MODULE_URL}?case=${Math.random().toString(36).slice(2)}`);
  return env;
}

// A local file the page reads when the test releases its bytes.
function localFile() {
  const read = deferred();
  return { name: LOCAL_NAME, type: "application/pdf", arrayBuffer: () => read.promise, release: () => read.resolve(bufferOf(LOCAL_BYTES)) };
}

function chooseLocal(file) {
  const input = env.byId["file-input"];
  input.files = [file];
  input.fire("change");
}

function pressSample() {
  env.byId["sample-proposal"].click();
}

const inspects = () => env.workers.flatMap((w) => w.posted.filter((m) => m.type === "inspect").map((m) => ({ worker: w, message: m })));
const renders = () => env.workers.flatMap((w) => w.posted.filter((m) => m.type === "render").map((m) => ({ worker: w, message: m })));

// What a real worker would answer: the same pipeline, over the bytes it was handed.
async function answerInspect({ worker, message }) {
  const bytes = new Uint8Array(message.buffer);
  const record = await readPdf({ pdfjsLib, data: bytes, standardFontDataUrl: STANDARD_FONT_DIR });
  const view = buildView({ fileName: message.fileName, byteSize: bytes.length, detection: detectFileFindings({ record }), record });
  worker.onmessage?.({ data: { type: "result", id: message.id, view } });
  await settle();
}

function answerRender({ worker, message }, tag) {
  worker.onmessage?.({
    data: {
      type: "page",
      id: message.id,
      page_index: message.pageIndex,
      bitmap: { tag },
      width: 10,
      height: 10,
      viewport_transform: [1, 0, 0, 1, 0, 0],
    },
  });
}

// The surface as a person reads it, and as the receipt records it.
function shown() {
  const result = env.byId.result;
  return {
    file: result.one("ii-result__file")?.textContent ?? null,
    summary: (result.one("ii-summary__count") ?? result.one("ii-zero__statement"))?.textContent ?? null,
    drawings: result.all("ii-contrast__slot").map((slot) => slot.children[0]?.drawn ?? null),
    export: result.one("ii-export__action"),
    view_file: window.__inputIntegrity.view?.file_name ?? null,
  };
}

async function receipt() {
  const button = shown().export;
  assert.ok(button, "no download on the page");
  const before = env.downloads.length;
  button.click();
  assert.equal(env.downloads.length, before + 1, "the download produced nothing");
  return JSON.parse(await env.downloads.at(-1).text());
}

const SAMPLE_SUMMARY_START = "This file carries 3 pieces of text";
const LOCAL_SUMMARY_START = "This file carries 1 piece of text";

async function assertOwnedBy(name, bytes, summaryStart) {
  const s = shown();
  assert.equal(s.file, name, "file name");
  assert.ok(s.summary && s.summary.startsWith(summaryStart), `summary: ${s.summary}`);
  assert.equal(s.view_file, name, "the view the page exposes");
  const r = await receipt();
  assert.equal(r.file.name, name, "receipt file name");
  assert.equal(r.file.sha256, sha(bytes), "receipt digest");
}

// Answer every render request the current result made with its own file's drawing, then
// check every slot holds one and only that one.
async function drawAndCheck(name, current) {
  for (const r of renders().filter((r) => r.message.id === current)) answerRender(r, name);
  await settle();
  const { drawings } = shown();
  assert.ok(drawings.length > 0, "the result has no page preview, so this checks nothing");
  assert.deepEqual(drawings, drawings.map(() => name), "a page preview belongs to another file");
}

// ── B: sample first, then a local file inside the delay ───────────────────────────

test("sample first: the sample arrives after the local result, and is cancelled rather than shown", async () => {
  await boot();
  pressSample();
  await settle();
  const file = localFile();
  chooseLocal(file);
  file.release();
  await settle();
  await answerInspect(inspects().at(-1));
  await assertOwnedBy(LOCAL_NAME, LOCAL_BYTES, LOCAL_SUMMARY_START);

  // The delayed response comes in now. It was superseded, so its fetch was aborted.
  assert.equal(env.fetches.length, 1);
  assert.equal(env.fetches[0].signal?.aborted, true, "the superseded sample fetch was not cancelled");
  env.fetches[0].release();
  await settle();
  for (const pending of inspects().filter((i) => i.message.fileName === SAMPLE_NAME)) await answerInspect(pending);
  assert.equal(inspects().filter((i) => i.message.fileName === SAMPLE_NAME).length, 0, "the superseded sample reached the worker");
  await assertOwnedBy(LOCAL_NAME, LOCAL_BYTES, LOCAL_SUMMARY_START);
  await drawAndCheck(LOCAL_NAME, inspects().at(-1).message.id);
});

test("sample first: the sample arrives after the local file is chosen, before its bytes are read", async () => {
  await boot();
  pressSample();
  await settle();
  const file = localFile();
  chooseLocal(file);
  await settle();
  env.fetches[0].release();
  await settle();
  for (const pending of inspects().filter((i) => i.message.fileName === SAMPLE_NAME)) await answerInspect(pending);
  assert.equal(inspects().filter((i) => i.message.fileName === SAMPLE_NAME).length, 0, "the superseded sample reached the worker");
  file.release();
  await settle();
  await answerInspect(inspects().at(-1));
  await assertOwnedBy(LOCAL_NAME, LOCAL_BYTES, LOCAL_SUMMARY_START);
  await drawAndCheck(LOCAL_NAME, inspects().at(-1).message.id);
});

test("sample first: the sample was already with the worker, and its result arrives after the local result", async () => {
  await boot();
  pressSample();
  await settle();
  env.fetches[0].release();
  await settle();
  const sample = inspects().at(-1);
  assert.equal(sample.message.fileName, SAMPLE_NAME);
  const file = localFile();
  chooseLocal(file);
  file.release();
  await settle();
  const local = inspects().at(-1);
  assert.equal(local.message.fileName, LOCAL_NAME);
  await answerInspect(local);
  await answerInspect(sample);
  await assertOwnedBy(LOCAL_NAME, LOCAL_BYTES, LOCAL_SUMMARY_START);
  await drawAndCheck(LOCAL_NAME, local.message.id);
});

test("sample first: the sample was already with the worker, and its result arrives before the local result", async () => {
  await boot();
  pressSample();
  await settle();
  env.fetches[0].release();
  await settle();
  const sample = inspects().at(-1);
  const file = localFile();
  chooseLocal(file);
  file.release();
  await settle();
  const local = inspects().at(-1);
  await answerInspect(sample);
  // The late sample must not land while the local file is still being read.
  assert.equal(shown().file, null, "a superseded result was shown while the current file was still being read");
  assert.equal(env.byId.processing.hidden, false, "the reading indicator went away for a result nobody asked for any more");
  await answerInspect(local);
  await assertOwnedBy(LOCAL_NAME, LOCAL_BYTES, LOCAL_SUMMARY_START);
  await drawAndCheck(LOCAL_NAME, local.message.id);
});

test("sample first: the sample's page drawing arrives after the local result, and does not land in it", async () => {
  await boot();
  pressSample();
  await settle();
  env.fetches[0].release();
  await settle();
  const sample = inspects().at(-1);
  await answerInspect(sample);
  const sampleRenders = renders();
  assert.ok(sampleRenders.length > 0, "the sample requested no page drawing, so this checks nothing");

  const file = localFile();
  chooseLocal(file);
  file.release();
  await settle();
  const local = inspects().at(-1);
  await answerInspect(local);
  // The sample's drawings arrive now, for page 1, the same page the local result waits on.
  for (const r of sampleRenders) answerRender(r, SAMPLE_NAME);
  worker().onmessage?.({ data: { type: "page_failed", id: sample.message.id, page_index: 0, reason: "late" } });
  await settle();
  const slots = env.byId.result.all("ii-contrast__slot");
  assert.ok(slots.length > 0, "the local result has no page preview, so this checks nothing");
  assert.ok(slots.every((slot) => slot.childElementCount === 0), "a superseded drawing or failure landed in the current result");
  await drawAndCheck(LOCAL_NAME, local.message.id);
  await assertOwnedBy(LOCAL_NAME, LOCAL_BYTES, LOCAL_SUMMARY_START);
});

// ── B: a local file first, then the sample ─────────────────────────────────────────

test("local first: the local file's bytes are read after the sample's result, and never reach the worker", async () => {
  await boot();
  const file = localFile();
  chooseLocal(file);
  await settle();
  pressSample();
  await settle();
  env.fetches[0].release();
  await settle();
  const sample = inspects().at(-1);
  assert.equal(sample.message.fileName, SAMPLE_NAME);
  await answerInspect(sample);
  file.release();
  await settle();
  for (const pending of inspects().filter((i) => i.message.fileName === LOCAL_NAME)) await answerInspect(pending);
  assert.equal(inspects().filter((i) => i.message.fileName === LOCAL_NAME).length, 0, "a superseded file read reached the worker");
  await assertOwnedBy(SAMPLE_NAME, SAMPLE_BYTES, SAMPLE_SUMMARY_START);
  await drawAndCheck(SAMPLE_NAME, sample.message.id);
});

test("local first: the local file was already with the worker, and its result arrives after the sample's", async () => {
  await boot();
  const file = localFile();
  chooseLocal(file);
  file.release();
  await settle();
  const local = inspects().at(-1);
  pressSample();
  await settle();
  env.fetches[0].release();
  await settle();
  const sample = inspects().at(-1);
  await answerInspect(sample);
  await answerInspect(local);
  await assertOwnedBy(SAMPLE_NAME, SAMPLE_BYTES, SAMPLE_SUMMARY_START);
  await drawAndCheck(SAMPLE_NAME, sample.message.id);
});

test("local first: the local file was already with the worker, and its result arrives before the sample's", async () => {
  await boot();
  const file = localFile();
  chooseLocal(file);
  file.release();
  await settle();
  const local = inspects().at(-1);
  pressSample();
  await settle();
  env.fetches[0].release();
  await settle();
  const sample = inspects().at(-1);
  await answerInspect(local);
  assert.equal(shown().file, null, "a superseded result was shown while the sample was still being read");
  await answerInspect(sample);
  await assertOwnedBy(SAMPLE_NAME, SAMPLE_BYTES, SAMPLE_SUMMARY_START);
  await drawAndCheck(SAMPLE_NAME, sample.message.id);
});

test("a new choice takes the previous result and its download off the page until its own result is ready", async () => {
  await boot();
  pressSample();
  await settle();
  env.fetches[0].release();
  await settle();
  await answerInspect(inspects().at(-1));
  await assertOwnedBy(SAMPLE_NAME, SAMPLE_BYTES, SAMPLE_SUMMARY_START);

  const file = localFile();
  chooseLocal(file);
  await settle();
  const during = shown();
  assert.equal(during.export, null, "the previous file's download is still on the page");
  assert.equal(during.file, null, "the previous file's result is still on the page");
  assert.equal(during.view_file, null, "the page still exposes the previous file's view");
  file.release();
  await settle();
  await answerInspect(inspects().at(-1));
  await assertOwnedBy(LOCAL_NAME, LOCAL_BYTES, LOCAL_SUMMARY_START);
});

// ── C: the worker fails ────────────────────────────────────────────────────────────

function worker() {
  return env.workers.at(-1);
}

test("after the worker fails, the next attempt runs on a new worker and its result is shown", async () => {
  await boot();
  const first = localFile();
  chooseLocal(first);
  first.release();
  await settle();
  const dead = worker();
  assert.equal(inspects().length, 1);
  dead.onerror?.({ type: "error", preventDefault() {} });
  await settle();
  assert.equal(env.byId.result.one("ii-coverage__statement")?.textContent, "The inspection did not start in this browser. No file was read.");

  const second = localFile();
  chooseLocal(second);
  second.release();
  await settle();
  assert.equal(env.workers.length, 2, "the retry reused the worker that failed");
  assert.equal(dead.terminated, true, "the failed worker was not shut down");
  assert.equal(dead.posted.filter((m) => m.type === "inspect").length, 1, "the retry was posted to the worker that failed");
  const retry = inspects().at(-1);
  assert.equal(retry.worker, worker());
  await answerInspect(retry);
  await assertOwnedBy(LOCAL_NAME, LOCAL_BYTES, LOCAL_SUMMARY_START);
  await drawAndCheck(LOCAL_NAME, retry.message.id);
});

test("a worker failure with no file being read leaves the result standing, and the next choice gets a new worker", async () => {
  await boot();
  pressSample();
  await settle();
  env.fetches[0].release();
  await settle();
  await answerInspect(inspects().at(-1));
  const dead = worker();
  dead.onerror?.({ type: "error", preventDefault() {} });
  await settle();
  await assertOwnedBy(SAMPLE_NAME, SAMPLE_BYTES, SAMPLE_SUMMARY_START);
  // The drawings that worker was asked for will not come, and each slot says so.
  for (const slot of env.byId.result.all("ii-contrast__slot")) {
    assert.equal(slot.textContent, "This page could not be drawn here.");
  }

  const file = localFile();
  chooseLocal(file);
  file.release();
  await settle();
  assert.equal(env.workers.length, 2, "the next choice reused the worker that failed");
  await answerInspect(inspects().at(-1));
  await assertOwnedBy(LOCAL_NAME, LOCAL_BYTES, LOCAL_SUMMARY_START);
});
