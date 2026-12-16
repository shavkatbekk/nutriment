// Runs the UzbekNet ViT-B/16 INSIDE the browser (onnxruntime-web, WebAssembly). No server: the photo never leaves the phone.
// The model file is downloaded once from the Hugging Face model repo (~83 MB, in resumable pieces) and kept in IndexedDB.
//
// Same exports and same result shape as the earlier Space-based version, so CameraScanView.jsx and photoAnalysis.js do not change.
// onnxruntime-web is pinned to exactly 1.31.1 (its WebAssembly files are loaded from jsDelivr for that version).
// 1.18.0 (the last version with a non-threaded engine) cannot run this model: no ConvInteger for the int8
// patch embedding. See capSharedMemory() below for how 1.31.1 is made to start on iOS 16.
// WebAssembly-only build: no WebGPU/WebNN code we do not use.
import * as ort from "onnxruntime-web/wasm";
import nutrition from "./nutrition_uz.json";
import { preprocessRGBA, logitsToPrediction } from "./dishCore.js";

const BASE = import.meta.env.VITE_MODEL_BASE || "https://huggingface.co/shavkatbekk/uzbeknet-vit-b16/resolve/main";
const MODEL_FILE = import.meta.env.VITE_MODEL_FILE || "onnx/model_int8.onnx";
const CACHE_NAME = "uzbeknet-model-" + (import.meta.env.VITE_MODEL_VERSION || "v1");

ort.env.wasm.wasmPaths = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/";
// Threads need cross-origin isolation, which Telegram and most hosts do not have: use one.
ort.env.wasm.numThreads = 1;

// ---------------------------------------------------------------------------
// Loading. Errors carry a `stage` so the UI can say what actually failed:
//   "config"   - the small JSON files could not be fetched
//   "download" - the model file could not be downloaded (network, CORS, HTTP error)
//   "start"    - the file arrived but onnxruntime could not start it (often: out of memory on a phone)
// ---------------------------------------------------------------------------
const MB = 1048576;
const tagged = (stage, err) => Object.assign(err instanceof Error ? err : new Error(String(err)), { stage });

// Cache Storage only exists on https pages (and localhost). On plain http — e.g. testing from a phone
// at http://192.168.x.x — there is no cache, so the model is downloaded again on every visit.
async function openCache() {
  try {
    return typeof caches !== "undefined" ? await caches.open(CACHE_NAME) : null;
  } catch {
    return null; // private mode, old WebView
  }
}

async function fetchJSON(url) {
  const cache = await openCache();
  const hit = cache && (await cache.match(url).catch(() => null));
  if (hit) return hit.json();
  const resp = await fetch(url).catch((e) => {
    throw tagged("config", e);
  });
  if (!resp.ok) throw tagged("config", new Error(`HTTP ${resp.status} for ${url.split("/").pop()}`));
  const text = await resp.text();
  if (cache) cache.put(url, new Response(text, { headers: { "content-type": "application/json" } })).catch(() => {});
  return JSON.parse(text);
}

// Progress listeners: fn({ loaded, total }) in bytes (total may be 0 if the server does not say).
const listeners = new Set();
export function onModelProgress(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
const emit = (loaded, total) => listeners.forEach((fn) => fn({ loaded, total }));

// FALLBACK: one streamed download into ONE buffer (used only if the server refuses byte ranges).
async function downloadModelSingle(url) {
  const cache = await openCache();
  const hit = cache && (await cache.match(url).catch(() => null));
  if (hit) {
    const bytes = new Uint8Array(await hit.arrayBuffer());
    emit(bytes.length, bytes.length);
    return { bytes, cached: true };
  }

  let resp;
  try {
    resp = await fetch(url);
  } catch (e) {
    throw tagged("download", e);
  }
  if (!resp.ok) throw tagged("download", new Error(`HTTP ${resp.status}`));

  const total = Number(resp.headers.get("content-length")) || 0;
  let bytes;
  try {
    if (resp.body && typeof resp.body.getReader === "function") {
      const reader = resp.body.getReader();
      let buf = new Uint8Array(total || 90 * MB);
      let off = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (off + value.length > buf.length) {
          const bigger = new Uint8Array(Math.max(buf.length * 1.25, off + value.length));
          bigger.set(buf.subarray(0, off));
          buf = bigger;
        }
        buf.set(value, off);
        off += value.length;
        emit(off, total);
      }
      bytes = off === buf.length ? buf : buf.slice(0, off);
    } else {
      bytes = new Uint8Array(await resp.arrayBuffer());
      emit(bytes.length, bytes.length);
    }
  } catch (e) {
    throw tagged("download", e); // connection dropped part-way
  }
  if (total && bytes.length !== total) {
    throw tagged("download", new Error(`incomplete download (${(bytes.length / MB).toFixed(1)} of ${(total / MB).toFixed(1)} MB)`));
  }
  if (cache) {
    try {
      await cache.put(url, new Response(bytes, { headers: { "content-type": "application/octet-stream" } }));
    } catch {
      /* quota exceeded: keep going without caching */
    }
  }
  return { bytes, cached: false };
}

// ---------------------------------------------------------------------------
// Resumable download: 8 MB byte-range pieces, 3 at a time, each retried with back-off and saved
// to IndexedDB as soon as it arrives. A dropped connection (common on phones / hotspots, e.g.
// ERR_HTTP2_PROTOCOL_ERROR part-way through) only re-fetches one piece, and closing the app
// resumes where it stopped. IndexedDB works on http AND https (Cache Storage needs https).
// ---------------------------------------------------------------------------
const CHUNK = 8 * MB;
const PARALLEL = 3;
const RETRIES = 5;
const DB_NAME = "nutriment-model";
const STORE = "chunks";
const KEY = `${CACHE_NAME}:${MODEL_FILE}:`; // bump VITE_MODEL_VERSION to force a fresh download

function openDB() {
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = req.onblocked = () => resolve(null);
    } catch {
      resolve(null); // no IndexedDB (some private modes): still works, just without resume
    }
  });
}
const dbGet = (db, key) =>
  new Promise((resolve) => {
    try {
      const q = db.transaction(STORE).objectStore(STORE).get(key);
      q.onsuccess = () => resolve(q.result ?? null);
      q.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
const dbPut = (db, key, value) =>
  new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(value, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = tx.onabort = () => resolve(false); // e.g. storage full: keep going without saving
    } catch {
      resolve(false);
    }
  });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// One byte range, retried. Throws { noRange: true } if the server ignores ranges.
async function fetchRange(url, start, end, onBytes = () => {}) {
  let lastErr;
  for (let attempt = 0; attempt < RETRIES; attempt++) {
    try {
      const r = await fetch(url, { headers: { Range: `bytes=${start}-${end}` } });
      if (r.status !== 206) throw Object.assign(new Error(`server ignored byte range (HTTP ${r.status})`), { noRange: true });
      let buf;
      if (r.body && typeof r.body.getReader === "function") {
        // Read as it arrives so the progress bar moves smoothly within a piece.
        const out = new Uint8Array(end - start + 1);
        const reader = r.body.getReader();
        let off = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          if (off + value.length > out.length) throw new Error("piece larger than requested");
          out.set(value, off);
          off += value.length;
          onBytes(off);
        }
        buf = off === out.length ? out.buffer : out.slice(0, off).buffer;
      } else {
        buf = await r.arrayBuffer();
        onBytes(buf.byteLength);
      }
      if (buf.byteLength !== end - start + 1) throw new Error(`short piece (${buf.byteLength} bytes)`);
      const total = Number((r.headers.get("content-range") || "").split("/")[1]) || 0;
      return { buf, total };
    } catch (e) {
      if (e.noRange) throw e;
      lastErr = e;
      onBytes(0); // this piece starts again from zero
      console.warn(`[Nutriment] piece ${start}-${end} failed (try ${attempt + 1}/${RETRIES}): ${e.message}`);
      await sleep(1000 * 2 ** attempt); // 1, 2, 4, 8, 16 s
    }
  }
  throw lastErr;
}

async function downloadModel(url) {
  const db = await openDB();
  let meta = db ? await dbGet(db, KEY + "meta") : null;

  // First visit: the first piece also tells us the total size.
  let first = null;
  if (!meta) {
    try {
      first = await fetchRange(url, 0, CHUNK - 1, (b) => emit(b, 0));
    } catch (e) {
      if (e.noRange) {
        console.warn("[Nutriment] byte ranges not supported, falling back to a single download");
        return downloadModelSingle(url);
      }
      throw tagged("download", e);
    }
    if (!first.total) return downloadModelSingle(url);
    meta = { total: first.total, chunk: CHUNK, complete: false };
    if (db) await dbPut(db, KEY + "meta", meta);
  }

  const { total } = meta;
  const n = Math.ceil(total / CHUNK);
  const size = (i) => Math.min(CHUNK, total - i * CHUNK);
  const bytes = new Uint8Array(total); // the only full-size buffer; pieces are copied in and dropped
  let loaded = 0;
  let fromDisk = 0;
  const missing = [];

  for (let i = 0; i < n; i++) {
    const saved = i === 0 && first ? first.buf : db ? await dbGet(db, KEY + i) : null;
    if (saved && saved.byteLength === size(i)) {
      bytes.set(new Uint8Array(saved), i * CHUNK);
      loaded += saved.byteLength;
      if (!(i === 0 && first)) fromDisk += saved.byteLength;
      if (i === 0 && first && db) await dbPut(db, KEY + 0, first.buf);
    } else {
      missing.push(i);
    }
  }
  first = null;
  emit(loaded, total);
  const toFetch = missing.length; // 0 = everything came from IndexedDB
  if (fromDisk > 0 && toFetch > 0)
    console.info(`[Nutriment] resuming model download at ${(loaded / MB).toFixed(1)} of ${(total / MB).toFixed(1)} MB`);

  let failure = null;
  const inflight = new Map(); // piece -> bytes received so far
  const report = () => emit(loaded + [...inflight.values()].reduce((a, b) => a + b, 0), total);
  async function worker() {
    while (missing.length && !failure) {
      const i = missing.shift();
      try {
        const { buf } = await fetchRange(url, i * CHUNK, i * CHUNK + size(i) - 1, (b) => {
          inflight.set(i, b);
          report();
        });
        inflight.delete(i);
        bytes.set(new Uint8Array(buf), i * CHUNK);
        if (db) await dbPut(db, KEY + i, buf);
        loaded += buf.byteLength;
        report();
      } catch (e) {
        failure = e;
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(PARALLEL, missing.length) }, worker));
  if (failure) throw tagged("download", failure); // pieces already saved are kept for next time

  if (db && !meta.complete) await dbPut(db, KEY + "meta", { ...meta, complete: true });
  return { bytes, cached: toFetch === 0 };
}

// "idle" | "loading" | "ready" | "error" — lets the UI tell a failed download apart from a failed photo.
let status = "idle";
let lastError = null;
export const getModelStatus = () => status;
/** { stage: "config"|"download"|"start", message } for the last failed load, or null. */
export const getModelError = () => lastError;

// True when the model file is already in Cache Storage (so the next load is quick and offline-capable).
export async function isModelCached() {
  const db = await openDB();
  return Boolean(db && (await dbGet(db, KEY + "meta"))?.complete);
}

// Starting the model is the memory-hungry step on phones. Turn off the CPU memory arena and memory
// pattern (they reserve large extra buffers), and if it still fails, try once more without graph
// optimisation, which also copies weights while it works. Results are the same; only speed differs.
// ---------------------------------------------------------------------------
// iOS 16 fix. onnxruntime 1.31's engine asks for SHARED WebAssembly memory with a 4 GB maximum
// ({initial: 256 pages, maximum: 65536 pages, shared: true}). Older WebKit (iOS 16: iPhone 8 / X,
// which cannot update to iOS 17) reserves the whole maximum up front and fails with
// "RangeError: Out of memory" before the model even loads. WebAssembly allows the page to provide
// memory with a SMALLER maximum than the engine declares, so while onnxruntime starts we hand it
// memory capped at 512 MB (then 384 / 320 MB if that is refused). This model needs ~191 MB
// (measured: see the "wasm memory" console line).
// ---------------------------------------------------------------------------
const MEMORY_CAPS_MB = [512, 384, 320]; // the model needs ~191 MB in total (measured)
let engineMemory = null; // the memory onnxruntime got, for the console measurement
let engineCapMB = null;

async function capSharedMemory(fn) {
  const Native = WebAssembly.Memory;
  function Capped(desc) {
    if (desc && desc.shared && desc.maximum > 16384) {
      let lastErr;
      for (const mb of MEMORY_CAPS_MB) {
        try {
          const m = new Native({ ...desc, maximum: Math.max(desc.initial || 0, (mb * MB) / 65536) });
          engineMemory = m;
          engineCapMB = mb;
          return m;
        } catch (e) {
          lastErr = e;
        }
      }
      throw lastErr;
    }
    return new Native(desc);
  }
  Capped.prototype = Native.prototype; // so `instanceof WebAssembly.Memory` still holds
  WebAssembly.Memory = Capped;
  try {
    return await fn();
  } finally {
    WebAssembly.Memory = Native;
  }
}
const memoryReport = () =>
  engineMemory ? `wasm memory ${(engineMemory.buffer.byteLength / MB).toFixed(0)} MB used of ${engineCapMB} MB cap` : "wasm memory not capped";

async function startSession(bytes) {
  const lean = { executionProviders: ["wasm"], enableCpuMemArena: false, enableMemPattern: false };
  try {
    return await capSharedMemory(() => ort.InferenceSession.create(bytes, lean));
  } catch (first) {
    console.warn("[Nutriment] model start failed, retrying with lower memory use:", first);
    try {
      return await capSharedMemory(() => ort.InferenceSession.create(bytes, { ...lean, graphOptimizationLevel: "disabled" }));
    } catch (second) {
      const msg = String(second?.message || second);
      const ios = (navigator.userAgent.match(/OS (\d+[._]\d+)/) || [])[1];
      throw tagged("start", new Error(`${msg}${ios ? ` (iOS ${ios.replace("_", ".")})` : ""}`));
    }
  }
}

let ready = null;
function load() {
  if (!ready) {
    status = "loading";
    lastError = null;
    ready = (async () => {
      const t0 = performance.now();
      const [cfg, pre] = await Promise.all([
        fetchJSON(`${BASE}/app_config.json`),
        fetchJSON(`${BASE}/preprocessor_config.json`),
      ]);
      const { bytes, cached } = await downloadModel(`${BASE}/${MODEL_FILE}`);
      const t1 = performance.now();
      const session = await startSession(bytes);
      console.info(
        `[Nutriment] model ready in ${((performance.now() - t0) / 1000).toFixed(1)} s ` +
          `(${(bytes.length / MB).toFixed(1)} MB ${cached ? "from browser cache" : "downloaded"} in ${((t1 - t0) / 1000).toFixed(1)} s, ` +
          `started in ${((performance.now() - t1) / 1000).toFixed(1)} s; ${memoryReport()}; cache ${typeof caches !== "undefined" ? "available" : "NOT available (http page)"})`
      );
      status = "ready";
      return { cfg, pre, session };
    })().catch((e) => {
      ready = null;
      status = "error";
      lastError = { stage: e?.stage || "download", message: String(e?.message || e).slice(0, 200) };
      console.error(`[Nutriment] model could not be loaded (${lastError.stage}):`, e);
      throw e;
    });
  }
  return ready;
}

// Downloads (first time) or loads (from cache) the model. Resolves when it is ready to use.
export function prepareModel() {
  return load().then(() => undefined);
}

// Start loading in the background, e.g. once the user has chosen Food Photo mode.
export function warmUp() {
  load().catch(() => {});
}

async function toRGBA(file, maxSide = 1024) {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * s));
  const h = Math.max(1, Math.round(bmp.height * s));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bmp, 0, 0, w, h);
  const rgba = ctx.getImageData(0, 0, w, h).data;
  bmp.close?.(); // release the decoded image now (it was leaking one full photo per scan)
  canvas.width = canvas.height = 0;
  return { rgba, w, h };
}

// Returns { top3: [{name, p}], confident, threshold, palov_mass, kcal_low, kcal_high, serving } or throws.
export async function predictDish(file) {
  const { cfg, pre, session } = await load();
  const t0 = performance.now();
  const { rgba, w, h } = await toRGBA(file);
  const x = preprocessRGBA(rgba, w, h, pre.image_mean, pre.image_std);
  const out = await session.run({ pixel_values: new ort.Tensor("float32", x, [1, 3, 224, 224]) });
  const pred = logitsToPrediction(Array.from(out.logits.data), cfg, nutrition);
  console.info(
    `[Nutriment] photo analysed in ${Math.round(performance.now() - t0)} ms → ` +
      pred.top3.map((c) => `${c.name} ${Math.round(c.p * 100)}%`).join(", ") + ` (${memoryReport()})`
  );
  return pred;
}
