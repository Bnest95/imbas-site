// file-intake-worker.js — the module worker that runs the inspection off the main thread.
//
// ══ WHY A WORKER AT ALL, AND WHY THIS SHAPE ════════════════════════════════════
//
// Walking an operator list is arithmetic over every operator on every page. On a large
// file that is long enough to freeze a page, and a frozen page is a surface that looks
// broken while it is working correctly. So the walk runs here.
//
// pdf.js normally spawns its own worker from the main thread. Started from inside a
// worker it cannot: PDFWorker#initialize reads `window.location`, `window` is not
// defined here, the ReferenceError is caught, and pdf.js falls through to its fake-worker
// path — `await import(GlobalWorkerOptions.workerSrc)` — which runs the same worker code
// in THIS thread. One thread, one parse, no nested worker, no blob URL, and nothing that
// needs a CSP relaxation: every import below is same-origin, which `default-src 'self'`
// already allows.
//
// ══ TWO DOCUMENT HANDLES, ON PURPOSE ═══════════════════════════════════════════
//
// `readPdf` opens a document, walks it, and destroys it. Rendering a page needs a live
// handle, so the renderer opens its own over the same bytes. That is not duplication to
// be tidied away: the evidence path and the render path are the two things this surface
// reports, they are separately configured, and keeping them apart means no render option
// can reach the record. file-intake-pdfjs.js is the evidence module and nothing in the
// render path imports through it.
//
// ══ WHAT THE RENDER CONFIGURATION MEANS ════════════════════════════════════════
//
// disableFontFace is true because a worker has no `document.fonts` to register a face
// with. pdf.js then draws glyph outlines from the font program directly instead of
// asking the browser's font engine to do it. For an embedded font the outlines are the
// same either way; for a non-embedded one, both paths resolve through the same vendored
// standard font data. The mechanism differs, the source of the shapes does not.
//
// ══ PROGRESS IS STAGES, NOT A PERCENTAGE ═══════════════════════════════════════
//
// The bytes are already in memory, so pdf.js's byte-progress callback would report 100%
// the instant it fired, and the walk itself reports nothing until it finishes. Rather
// than run a bar off a timer — which measures the clock and calls it the file — this
// posts the stage it actually entered and lets the surface show an indeterminate state.

import "./map-upsert-polyfill.js";
import * as pdfjsLib from "./vendor/pdfjs/pdf.min.mjs";
import { readPdf } from "./file-intake-pdfjs.js";
import { detectFileFindings } from "./file-detectors.js";
import { buildView, failedView } from "./file-view.js";

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL("./vendor/pdfjs/pdf.worker.min.mjs", import.meta.url).href;

const STANDARD_FONT_DATA_URL = new URL("./vendor/pdfjs/standard_fonts/", import.meta.url).href;

// pdf.js's browser loader checks each data URL against `document.baseURI` before it
// fetches, and a worker has no document. The check throws, pdf.js logs "Unable to load
// font data" as a warning, and the read goes on without the standard font data: the
// degraded read file-intake-pdfjs.js describes, and the one the live page returned for
// f13_tag_block.pdf. This loader makes the same same-origin fetch without that check. It
// serves the evidence read only; every other option the read passes is unchanged.
class WorkerBinaryDataFactory {
  constructor({ cMapUrl = null, standardFontDataUrl = null, wasmUrl = null }) {
    this.urls = { cMapUrl, standardFontDataUrl, wasmUrl };
  }

  async fetch({ kind, filename }) {
    const base = Object.hasOwn(this.urls, kind) ? this.urls[kind] : null;
    if (!base) throw new Error(`Ensure that the \`${kind}\` API parameter is provided.`);
    const url = `${base}${filename}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Unable to load ${kind} data at: ${url}`);
    return new Uint8Array(await response.arrayBuffer());
  }
}

// Held between messages so a page can be drawn after the walk without re-reading the
// file. Cleared on reset, which is also what drops the bytes.
let renderState = null;

// The page numbers each choice of a file, and every message here answers one. `latest` is
// the newest inspection asked for. An older one that is still parsing when a newer one
// arrives posts nothing more and never takes the render handle, so a drawing always comes
// from the file the page last asked about. Every message posted back carries the number
// of the request it answers, and the page drops any that is not its current one.
let latest = null;

function post(message, transfer) {
  self.postMessage(message, transfer || []);
}

async function closeRenderState() {
  if (!renderState) return;
  const task = renderState.task;
  renderState = null;
  try {
    await task.destroy();
  } catch {
    // A handle that will not close is not evidence about the file.
  }
}

async function inspect({ id, fileName, buffer }) {
  latest = id;
  const bytes = new Uint8Array(buffer);
  await closeRenderState();
  if (id !== latest) return;

  let record;
  try {
    post({ type: "stage", id, stage: "reading" });
    record = await readPdf({
      pdfjsLib,
      data: bytes,
      standardFontDataUrl: STANDARD_FONT_DATA_URL,
      BinaryDataFactory: WorkerBinaryDataFactory,
    });
  } catch (err) {
    if (id === latest) post({ type: "result", id, view: failedView(fileName, String(err?.message || err)) });
    return;
  }
  if (id !== latest) return;

  post({ type: "stage", id, stage: "measuring" });
  const detection = detectFileFindings({ record });
  const view = buildView({ fileName, byteSize: bytes.length, detection, record });

  // The render handle opens only for a file that has something to stand beside. A
  // result with no contrast never draws a page and never pays for one.
  if (view.items.some((item) => item.contrast)) {
    const task = pdfjsLib.getDocument({
      data: new Uint8Array(bytes),
      standardFontDataUrl: STANDARD_FONT_DATA_URL,
      useSystemFonts: false,
      isEvalSupported: false,
      disableFontFace: true,
    });
    const doc = await task.promise;
    if (id !== latest) {
      await task.destroy();
      return;
    }
    renderState = { id, task, doc };
  }

  post({ type: "result", id, view });
}

async function renderPage({ id, pageIndex, targetWidth }) {
  const state = renderState;
  if (!state || state.id !== id) {
    post({ type: "page_failed", id, page_index: pageIndex, reason: "no open document" });
    return;
  }
  try {
    const page = await state.doc.getPage(pageIndex + 1);
    const unit = page.getViewport({ scale: 1 });
    const scale = targetWidth / unit.width;
    const viewport = page.getViewport({ scale });
    const canvas = new OffscreenCanvas(Math.max(1, Math.round(viewport.width)), Math.max(1, Math.round(viewport.height)));
    const ctx = canvas.getContext("2d", { alpha: false });

    // The page is drawn onto white. A PDF page has no background of its own, and a
    // transparent canvas composited over the surface would show this page's own colors
    // blended with the site's — which is not what the renderer draws.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport }).promise;

    const bitmap = canvas.transferToImageBitmap();
    post(
      {
        type: "page",
        id,
        page_index: pageIndex,
        bitmap,
        width: canvas.width,
        height: canvas.height,
        // The transform the marker geometry has to agree with, handed over rather than
        // reconstructed on the other side: same viewport, same numbers, one owner.
        viewport_transform: [...viewport.transform],
      },
      [bitmap],
    );
  } catch (err) {
    post({ type: "page_failed", id, page_index: pageIndex, reason: String(err?.message || err) });
  }
}

self.onmessage = async (event) => {
  const message = event.data || {};
  try {
    if (message.type === "inspect") await inspect(message);
    else if (message.type === "render") await renderPage(message);
    else if (message.type === "reset") await closeRenderState();
  } catch (err) {
    post({ type: "crashed", id: message.id, reason: String(err?.message || err) });
  }
};
