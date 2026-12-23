// Does the real Input Integrity page return what the node pipeline returns, for every file
// in the corpus, under the production policy?
//
//   node scripts/qa/input-integrity-fixtures.mjs
//
// READ-ONLY of the repository. It photographs nothing, reads no baseline and accepts
// nothing. Exit 0 means every file agreed; exit 1 names each file that did not.
//
// ── Why this exists ──────────────────────────────────────────────────────────────────
// The node tests run the parse, the walk, the detectors and the view under node, with
// node's pdf.js build. test/input-integrity-page.mjs stands the worker in with that same
// node pipeline. So no node test can see a fault that lives only in the browser worker.
// One did: inside the module worker, pdf.js's browser loader for its standard font data
// reads `document.baseURI` before it fetches, a worker has no `document`, and the load
// failed behind a console warning. pdf.js then resolved the tag-block glyphs of
// f13_tag_block.pdf to their low seven bits, and the live page reported no finding on a
// file the detector table expects one on. The node suite stayed green throughout.
//
// So this drives the page itself. Each file goes through the real <input type="file">,
// and each built-in sample through its real button, and the view the page holds is
// compared with the view node builds from the same bytes: every finding's class, its
// extracted codepoints, its statements and its locator, the coverage, and the outcome
// and zero sentences. Codepoints are compared and not only classes, because a degraded
// read can still land on the same class list and say different things about the text.
// The corpus files are also compared with the expected table in
// test/file-intake-detectors.test.mjs, class by class.
//
// ── Why every same-origin response carries the production headers ────────────────────
// scripts/qa/input-integrity-path.mjs serves the production policy on the document. A
// dedicated worker does not inherit the document's policy: it takes its own from the
// response that delivered its script, and vercel.json applies the same catch-all policy
// to that response, and to every file the worker fetches. So here every same-origin
// response is fulfilled from disk with the catch-all headers, and the worker runs under
// the policy it runs under in production. Anything off-origin is refused and recorded.

import {
  CDP,
  VIEWPORTS,
  evaluate,
  launchBrowser,
  resolveBrowser,
  startStaticServer,
  waitUntil,
} from "./visual-acceptance.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";

import { readPdf } from "../../file-intake-pdfjs.js";
import { detectFileFindings } from "../../file-detectors.js";
import { buildView } from "../../file-view.js";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const log = (s = "") => process.stdout.write(`${s}\n`);

const ROUTE = "/input-integrity.html";
const STANDARD_FONT_DIR = path.join(REPO_ROOT, "node_modules", "pdfjs-dist", "standard_fonts") + path.sep;
const CORPUS_DIR = path.join(REPO_ROOT, "test/fixtures/file-intake");
const PRODUCER_DIR = path.join(CORPUS_DIR, "producers");
const DETECTOR_TEST = path.join(REPO_ROOT, "test/file-intake-detectors.test.mjs");

// The catch-all policy from vercel.json, verbatim. Asserted against the file below.
const PRODUCTION_CSP =
  "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' " +
  "https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; " +
  "connect-src 'self' https://vitals.vercel-insights.com; frame-ancestors 'none'; base-uri 'self'; " +
  "form-action 'self'";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".json": "application/json",
  ".pdf": "application/pdf",
  ".ttf": "font/ttf",
};

// The built-in samples, by the button that loads each one on the page.
const SAMPLES = [
  { button: "#sample", name: "render-mode-3-demonstration.pdf" },
  { button: "#sample-proposal", name: "constructed-supplier-proposal.pdf" },
];

// The repository's expected table, read from the test that asserts it, so there is one
// table and not two. If the test is restructured, this stops rather than guessing.
function expectedTable() {
  const source = fs.readFileSync(DETECTOR_TEST, "utf8");
  const match = source.match(/\nconst EXPECTED = (\{[\s\S]*?\n\});\n/);
  if (!match) throw new Error(`no EXPECTED table found in ${path.relative(REPO_ROOT, DETECTOR_TEST)}`);
  return new Function(`return (${match[1]});`)();
}

// What the two sides are compared on. The same function runs in node and, by its
// source text, in the page, so neither side can be read more generously than the other.
function project(v) {
  if (!v) return null;
  if (v.state !== "read") return { state: v.state, label: v.label ?? null, statement: v.statement ?? null };
  return {
    state: v.state,
    file_name: v.file_name,
    byte_size: v.byte_size,
    identity: v.identity,
    coverage: {
      state: v.coverage.state,
      page_count: v.coverage.page_count,
      pages_inspected: v.coverage.pages_inspected,
      pages_failed: v.coverage.pages_failed,
    },
    outcome: v.outcome,
    outcome_copy: v.outcome_copy,
    page_summary_copy: v.page_summary_copy,
    zero_reportable: v.zero_reportable,
    items: v.items.map((i) => ({
      class_label: i.class_label,
      group: i.group,
      codepoints: i.extraction.codepoints,
      statements: i.statements.map((s) => s.string),
      locator: i.locator,
    })),
    document_details: v.document_details.map((d) => [d.field, d.value]),
  };
}

async function nodeView(filePath) {
  const bytes = new Uint8Array(fs.readFileSync(filePath));
  const name = path.basename(filePath);
  const record = await readPdf({ pdfjsLib, data: bytes, standardFontDataUrl: STANDARD_FONT_DIR });
  const detection = detectFileFindings({ record });
  return project(buildView({ fileName: name, byteSize: bytes.length, detection, record }));
}

// The first place two projections part, as a path, so a failure says where.
function firstDifference(a, b, at = "") {
  if (JSON.stringify(a) === JSON.stringify(b)) return null;
  if (a && b && typeof a === "object" && typeof b === "object") {
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const d = firstDifference(a[key], b[key], `${at}.${key}`);
      if (d) return d;
    }
  }
  return { at: at || "(root)", browser: a, node: b };
}

const sortedClasses = (p) => (p && p.items ? p.items.map((i) => i.class_label).sort() : null);

async function main() {
  const vercel = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "vercel.json"), "utf8"));
  const catchAll = vercel.headers.find((h) => h.source !== "/reader.html");
  const shipped = catchAll?.headers.find((h) => h.key === "Content-Security-Policy")?.value;
  if (shipped !== PRODUCTION_CSP) {
    throw new Error(`vercel.json's catch-all Content-Security-Policy is not the string this check serves.\n  vercel.json: ${shipped}`);
  }

  const expected = expectedTable();
  const corpus = fs.readdirSync(CORPUS_DIR).filter((f) => f.endsWith(".pdf")).sort();
  const producers = fs.readdirSync(PRODUCER_DIR).filter((f) => f.endsWith(".pdf")).sort();
  const files = [
    ...corpus.map((f) => ({ kind: "corpus", name: f, path: path.join(CORPUS_DIR, f) })),
    ...producers.map((f) => ({ kind: "producer", name: f, path: path.join(PRODUCER_DIR, f) })),
    ...SAMPLES.map((s) => ({ kind: "sample", name: s.name, button: s.button, path: path.join(REPO_ROOT, "vendor/sample", s.name) })),
  ];

  const renderer = resolveBrowser();
  const vp = VIEWPORTS.desktop;
  const { server, port } = await startStaticServer(REPO_ROOT);
  const origin = `http://127.0.0.1:${port}`;
  // Every same-origin request is fulfilled below. One that reaches this server escaped
  // interception and was served without the policy, and the run says so.
  const escaped = [];
  server.on("request", (req) => escaped.push(`${req.method} ${req.url}`));

  const { proc, port: cdpPort } = await launchBrowser(renderer.binary);
  const versionInfo = await (await fetch(`http://127.0.0.1:${cdpPort}/json/version`)).json();
  if (versionInfo.Browser !== `HeadlessChrome/${renderer.browserVersion}`) {
    proc.kill("SIGKILL");
    server.close();
    throw new Error(`Renderer identifies as "${versionInfo.Browser}", not the governed HeadlessChrome/${renderer.browserVersion}.`);
  }
  const targets = await (await fetch(`http://127.0.0.1:${cdpPort}/json/list`)).json();
  const cdp = await CDP.connect(targets.find((t) => t.type === "page").webSocketDebuggerUrl);

  const requests = [];
  const offOrigin = [];
  const consoleErrors = [];
  const rows = [];

  try {
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Log.enable");
    await cdp.send("DOM.enable");
    await cdp.send("Fetch.enable", { patterns: [{ urlPattern: "*", requestStage: "Request" }] });
    cdp.on("Fetch.requestPaused", async ({ requestId, request }) => {
      requests.push({ method: request.method, url: request.url, body_bytes: request.postData ? request.postData.length : 0 });
      try {
        if (request.url.startsWith(`${origin}/`)) {
          const rel = decodeURIComponent(new URL(request.url).pathname);
          const filePath = path.resolve(REPO_ROOT, `.${rel}`);
          if (!filePath.startsWith(REPO_ROOT + path.sep) || !fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
            await cdp.send("Fetch.fulfillRequest", { requestId, responseCode: 404, responseHeaders: [{ name: "content-security-policy", value: PRODUCTION_CSP }], body: "" });
            return;
          }
          await cdp.send("Fetch.fulfillRequest", {
            requestId,
            responseCode: 200,
            responseHeaders: [
              { name: "content-type", value: MIME[path.extname(filePath)] || "application/octet-stream" },
              { name: "content-security-policy", value: PRODUCTION_CSP },
              { name: "x-content-type-options", value: "nosniff" },
              { name: "cache-control", value: "no-store" },
            ],
            body: fs.readFileSync(filePath).toString("base64"),
          });
          return;
        }
        offOrigin.push(request.url);
        await cdp.send("Fetch.failRequest", { requestId, errorReason: "BlockedByClient" });
      } catch (e) {
        log(`    interception error for ${request.url}: ${e.message}`);
      }
    });
    cdp.on("Log.entryAdded", ({ entry }) => {
      if (entry.level === "error") consoleErrors.push(`[${entry.source}] ${entry.text}`);
    });
    cdp.on("Runtime.exceptionThrown", ({ exceptionDetails }) => {
      consoleErrors.push(`[exception] ${exceptionDetails.exception?.description || exceptionDetails.text}`);
    });
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: vp.width, height: vp.height, deviceScaleFactor: vp.dsf, mobile: vp.mobile });

    await cdp.send("Page.navigate", { url: `${origin}${ROUTE}` });
    await waitUntil(cdp, "document.readyState === 'complete'", { label: "document ready" });
    await waitUntil(cdp, "!!window.__inputIntegrity", { label: "the controller initialised" });

    for (const file of files) {
      if (file.button) {
        await evaluate(cdp, `document.querySelector(${JSON.stringify(file.button)}).click()`);
      } else {
        const { result } = await cdp.send("Runtime.evaluate", { expression: `document.getElementById("file-input")` });
        await cdp.send("DOM.setFileInputFiles", { files: [file.path], objectId: result.objectId });
        await cdp.send("Runtime.releaseObject", { objectId: result.objectId }).catch(() => {});
      }
      await waitUntil(
        cdp,
        `(() => { const v = window.__inputIntegrity.view; return !!v && v.file_name === ${JSON.stringify(file.name)} && !document.getElementById("result").hidden; })()`,
        { label: `${file.name}: a result rendered`, timeout: 90000 },
      );
      const browser = await evaluate(cdp, `(${project.toString()})(window.__inputIntegrity.view)`);
      const node = await nodeView(file.path);
      const table = file.kind === "corpus" && Object.prototype.hasOwnProperty.call(expected, file.name)
        ? [...expected[file.name]].sort()
        : null;
      const diff = firstDifference(browser, node);
      const tableOk = table === null || JSON.stringify(sortedClasses(browser)) === JSON.stringify(table);
      rows.push({ file, browser, node, table, diff, tableOk, ok: !diff && tableOk });
    }
  } finally {
    cdp.close();
    proc.kill("SIGKILL");
    server.close();
  }

  // ── Report ─────────────────────────────────────────────────────────────────────────
  const fmt = (classes) => (classes === null ? "—" : classes.length === 0 ? "(none)" : classes.join(", "));
  log(`Input Integrity in the browser, ${rows.length} files, under the production policy (${versionInfo.Browser})`);
  log("");
  for (const r of rows) {
    const mark = r.ok ? "✓" : "✗";
    log(`${mark} ${r.file.kind.padEnd(8)} ${r.file.name}`);
    log(`    browser:  ${fmt(sortedClasses(r.browser))}`);
    if (r.table !== null) log(`    expected: ${fmt(r.table)}`);
    const sentence = r.browser?.zero_reportable?.statement ?? r.browser?.page_summary_copy ?? r.browser?.statement ?? null;
    if (sentence) log(`    reads:    ${sentence}`);
    if (!r.tableOk) log(`    ✗ the browser's classes are not the expected table's`);
    if (r.diff) {
      log(`    ✗ the browser and node views part at ${r.diff.at}`);
      log(`        browser: ${JSON.stringify(r.diff.browser)}`);
      log(`        node:    ${JSON.stringify(r.diff.node)}`);
    }
  }

  const sameOrigin = requests.filter((r) => r.url.startsWith(`${origin}/`));
  const nonGet = requests.filter((r) => r.method !== "GET");
  const withBody = requests.filter((r) => r.body_bytes > 0);
  const paths = [...new Set(sameOrigin.map((r) => `${r.method} ${new URL(r.url).pathname}`))].sort();
  const offHosts = [...new Set(offOrigin.map((u) => new URL(u).host))].sort();
  log("");
  log("── the network ──");
  log(`  same-origin requests: ${sameOrigin.length}, ${paths.length} distinct path(s)`);
  for (const p of paths) log(`      ${p}`);
  log(`  off-origin, refused:  ${offOrigin.length} (${offHosts.join(", ") || "none"})`);
  log(`  non-GET: ${nonGet.length}, with a body: ${withBody.length}`);
  log(`  escaped interception and reached the server: ${escaped.length}`);
  if (consoleErrors.length) {
    log(`  console errors: ${consoleErrors.length}`);
    for (const e of [...new Set(consoleErrors)]) log(`      ${e}`);
  }

  const failures = rows.filter((r) => !r.ok);
  // The page's typeface stylesheet is the only off-origin request the route makes, and it
  // carries nothing from a file. Anything else off-origin fails the run.
  const unexpectedOff = offOrigin.filter((u) => new URL(u).host !== "fonts.googleapis.com");
  const networkOk = unexpectedOff.length === 0 && nonGet.length === 0 && withBody.length === 0 && escaped.length === 0;
  log("");
  if (failures.length === 0 && networkOk) {
    log(`All ${rows.length} files agreed: the page returned what node returns from the same bytes, and every corpus file matched the expected table.`);
    process.exit(0);
  }
  if (failures.length) log(`✗ ${failures.length} of ${rows.length} file(s) disagreed: ${failures.map((r) => r.file.name).join(", ")}`);
  if (!networkOk) log(`✗ the network check failed: ${unexpectedOff.length} unexpected off-origin, ${nonGet.length} non-GET, ${withBody.length} with a body, ${escaped.length} escaped`);
  process.exit(1);
}

main().catch((e) => {
  console.error(e.stack || String(e));
  process.exit(1);
});
