// The smallest browser input-integrity.js needs, for driving it under node:test.
//
// WHY THIS EXISTS AT ALL. The repo has no DOM library, and input-integrity.js touches a
// narrow surface: querySelector by id, createElement, textContent, append and
// replaceChildren, hidden, dataset, click listeners, a 2D context that draws a bitmap, a
// module Worker, fetch, File.arrayBuffer, and Blob downloads. This module models exactly
// that and nothing more, so a change that starts reaching for something else fails here
// loudly instead of passing against a helpful mock.
//
// It lives in its own module for the reason span-dom.mjs gives: two tests keeping their
// own copy of a fixture is how one of them ends up proving a different thing from the
// other while both stay green. input-integrity-selection.test.mjs and
// input-integrity-outcomes.test.mjs both drive the page through it.
//
// The Worker stand-in answers with the real parse, detection and view pipeline over the
// bytes the page posted to it, unless a test hands it a view of its own.

import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";

import { readPdf } from "../file-intake-pdfjs.js";
import { detectFileFindings } from "../file-detectors.js";
import { buildView } from "../file-view.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, "..");
const STANDARD_FONT_DIR = path.join(ROOT, "node_modules", "pdfjs-dist", "standard_fonts") + path.sep;
const MODULE_URL = pathToFileURL(path.join(ROOT, "input-integrity.js")).href;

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
  hasClass(className) {
    return this.className.split(/\s+/).includes(className);
  }
  all(className, out = []) {
    for (const c of this.children) {
      if (c.hasClass(className)) out.push(c);
      c.all(className, out);
    }
    return out;
  }
  one(className) {
    return this.all(className)[0] ?? null;
  }
}

export function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const abortError = () => new DOMException("The operation was aborted.", "AbortError");
export const bufferOf = (bytes) => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);

// Every queued continuation in the page gets to run before the next step.
export async function settle() {
  for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r));
}

let env = null;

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

// Load a fresh copy of the page against a fresh stand-in browser. `sampleBytes` is what
// a sample download returns when the test releases it.
export async function bootPage({ sampleBytes }) {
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
    const entry = { url, signal: init.signal ?? null, release: () => reply.resolve({ ok: true, arrayBuffer: async () => bufferOf(sampleBytes) }) };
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
export function fileFor(name, bytes) {
  const read = deferred();
  return { name, type: "application/pdf", arrayBuffer: () => read.promise, release: () => read.resolve(bufferOf(bytes)) };
}

export function chooseLocal(file) {
  const input = env.byId["file-input"];
  input.files = [file];
  input.fire("change");
}

export function pressSample() {
  env.byId["sample-proposal"].click();
}

export const inspects = () =>
  env.workers.flatMap((w) => w.posted.filter((m) => m.type === "inspect").map((m) => ({ worker: w, message: m })));
export const renders = () =>
  env.workers.flatMap((w) => w.posted.filter((m) => m.type === "render").map((m) => ({ worker: w, message: m })));

// The real pipeline over a file's bytes, as the worker runs it.
export async function viewOfBytes(fileName, bytes, edit = (record) => record) {
  const record = edit(await readPdf({ pdfjsLib, data: new Uint8Array(bytes), standardFontDataUrl: STANDARD_FONT_DIR }));
  return buildView({ fileName, byteSize: bytes.length, detection: detectFileFindings({ record }), record });
}

// What a real worker would answer: the same pipeline, over the bytes it was handed, or
// the view a test supplies.
export async function answerInspect({ worker, message }, view = null) {
  const answer = view ?? (await viewOfBytes(message.fileName, new Uint8Array(message.buffer)));
  worker.onmessage?.({ data: { type: "result", id: message.id, view: answer } });
  await settle();
}

export function answerRender({ worker, message }, tag) {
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

// The surface as a person reads it.
export function shown() {
  const result = env.byId.result;
  return {
    file: result.one("ii-result__file")?.textContent ?? null,
    summary: (result.one("ii-summary__count") ?? result.one("ii-zero__statement"))?.textContent ?? null,
    drawings: result.all("ii-contrast__slot").map((slot) => slot.children[0]?.drawn ?? null),
    export: result.one("ii-export__action"),
    view_file: window.__inputIntegrity.view?.file_name ?? null,
  };
}

// The sentences of the summary section, in the order a person reads them.
export function summaryLines() {
  const section = env.byId.result.one("ii-summary");
  const out = [];
  const walk = (node) => {
    for (const c of node.children) {
      if (c.tagName === "P" || c.tagName === "A") out.push(c.textContent);
      else walk(c);
    }
  };
  if (section) walk(section);
  return out;
}

// Press the download button and read back the receipt it produced, or null when the
// page offers no download.
export async function downloadReceipt() {
  const button = shown().export;
  if (!button) return null;
  const before = env.downloads.length;
  button.click();
  if (env.downloads.length !== before + 1) return null;
  return JSON.parse(await env.downloads.at(-1).text());
}
