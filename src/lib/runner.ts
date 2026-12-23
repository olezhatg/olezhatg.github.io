/**
 * Sandboxed code execution in the visitor's browser.
 * Code runs inside a dedicated Web Worker (no DOM, no cookies, no localStorage) and is killed after a time limit.
 * Nothing is ever executed on the server.
 */
import type { CodeLang } from "./highlight";

export type OutKind = "log" | "err";
export type Handlers = { onLine: (kind: OutKind, text: string) => void; onStatus: (s: "loading" | "running") => void };
export const TIME_LIMIT = 5000;

const JS_WORKER = `
const fmt = (v) => {
  if (typeof v === 'string') return v;
  if (v instanceof Error) return String(v.stack || v);
  if (typeof v === 'function') return String(v);
  try { return typeof v === 'object' && v !== null ? JSON.stringify(v, null, 2) : String(v); } catch (e) { return String(v); }
};
const send = (type, args) => postMessage({ type, text: args.map(fmt).join(' ') });
['fetch','XMLHttpRequest','WebSocket','importScripts','EventSource','indexedDB'].forEach((k) => { try { self[k] = undefined; } catch (e) {} });
self.console = { log: (...a) => send('log', a), info: (...a) => send('log', a), debug: (...a) => send('log', a), warn: (...a) => send('log', ['[warn]', ...a]), error: (...a) => send('err', a), table: (...a) => send('log', a) };
self.onmessage = async (e) => {
  try {
    const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
    await new AsyncFunction(e.data.code)();
  } catch (err) {
    postMessage({ type: 'err', text: (err && err.name ? err.name + ': ' : '') + (err && err.message ? err.message : String(err)) });
  }
  postMessage({ type: 'done' });
};
postMessage({ type: 'ready' });
`;

const PY_URL = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/";
const PY_WORKER = `
let py = null;
self.onmessage = async (e) => {
  try {
    if (!py) {
      postMessage({ type: 'loading' });
      importScripts('${PY_URL}pyodide.js');
      py = await loadPyodide({ indexURL: '${PY_URL}' });
    }
    postMessage({ type: 'running' });
    py.setStdout({ batched: (s) => postMessage({ type: 'log', text: s }) });
    py.setStderr({ batched: (s) => postMessage({ type: 'err', text: s }) });
    await py.runPythonAsync(e.data.code);
  } catch (err) {
    const msg = String((err && err.message) || err);
    const lines = msg.trim().split('\\n');
    postMessage({ type: 'err', text: py ? lines.slice(-4).join('\\n') : 'LOAD_FAILED' });
  }
  postMessage({ type: 'done' });
};
`;

let pyWorker: Worker | null = null;
let pyUrl: string | null = null;

function makeWorker(src: string): { w: Worker; url: string } {
  const url = URL.createObjectURL(new Blob([src], { type: "text/javascript" }));
  return { w: new Worker(url), url };
}

export function runCode(lang: CodeLang, code: string, h: Handlers, messages: { timeout: string; pyFail: string }): { done: Promise<void>; cancel: () => void } {
  let finished = false;
  let timer = 0;
  let worker: Worker;
  let url: string | null = null;
  let resolveDone!: () => void;
  const done = new Promise<void>((r) => (resolveDone = r));

  const cleanup = (kill: boolean) => {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    if (lang === "javascript" || kill) {
      worker.terminate();
      if (lang === "python") { pyWorker = null; }
      const u = lang === "python" ? pyUrl : url;
      if (u) URL.revokeObjectURL(u);
      if (lang === "python") pyUrl = null;
    }
    resolveDone();
  };
  const arm = () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      h.onLine("err", messages.timeout);
      cleanup(true);
    }, TIME_LIMIT);
  };

  try {
    if (lang === "python") {
      if (!pyWorker) {
        const m = makeWorker(PY_WORKER);
        pyWorker = m.w;
        pyUrl = m.url;
      }
      worker = pyWorker;
    } else {
      const m = makeWorker(JS_WORKER);
      worker = m.w;
      url = m.url;
    }
  } catch {
    h.onLine("err", "Web Worker is not supported");
    return { done: Promise.resolve(), cancel: () => {} };
  }

  worker.onmessage = (e: MessageEvent<{ type: string; text?: string }>) => {
    const d = e.data;
    if (d.type === "ready") { h.onStatus("running"); worker.postMessage({ code }); arm(); }
    else if (d.type === "loading") { h.onStatus("loading"); clearTimeout(timer); }
    else if (d.type === "running") { h.onStatus("running"); arm(); }
    else if (d.type === "log") h.onLine("log", d.text || "");
    else if (d.type === "err") {
      if (d.text === "LOAD_FAILED") { h.onLine("err", messages.pyFail); cleanup(true); } else h.onLine("err", d.text || "");
    } else if (d.type === "done") cleanup(false);
  };
  worker.onerror = (e) => {
    h.onLine("err", e.message || "Worker error");
    cleanup(true);
  };
  if (lang === "python") {
    h.onStatus("loading");
    worker.postMessage({ code });
  }
  return { done, cancel: () => cleanup(true) };
}
