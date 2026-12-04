import type { ChromeArrays } from './sdfMesh';

/**
 * Main-thread side of chrome.worker.ts. One shared worker; results are cached per key, so
 * StrictMode re-mounts and repeat requests reuse the same build. If workers are unavailable,
 * the same code runs on the main thread after a short delay instead.
 */

export type Quality = 'high' | 'low';
/** Grid spacing in reference pixels: smaller is smoother and slower to build. */
export const cellFor = (quality: Quality) => (quality === 'high' ? 4 : 7);

let worker: Worker | null | undefined;
let nextId = 1;
const pending = new Map<number, { resolve: (v: unknown) => void; reject: (e: unknown) => void }>();
const cache = new Map<string, Promise<unknown>>();

function getWorker(): Worker | null {
  if (worker !== undefined) return worker;
  try {
    worker = new Worker(new URL('./chrome.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<{ id: number; ok: boolean; result?: unknown; error?: string }>) => {
      const p = pending.get(e.data.id);
      if (!p) return;
      pending.delete(e.data.id);
      if (e.data.ok) p.resolve(e.data.result);
      else p.reject(new Error(e.data.error));
    };
    worker.onerror = () => {
      // Worker failed to start: fall back to the main thread for everything still waiting.
      worker = null;
      pending.forEach((p) => p.reject(new Error('worker failed')));
      pending.clear();
    };
  } catch {
    worker = null;
  }
  return worker;
}

function request<T>(key: string, msg: Record<string, unknown>, fallback: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit) return hit as Promise<T>;
  const w = getWorker();
  const p: Promise<T> = w
    ? new Promise<T>((resolve, reject) => {
        const id = nextId++;
        pending.set(id, { resolve: resolve as (v: unknown) => void, reject });
        w.postMessage({ id, ...msg });
      }).catch(() => fallback())
    : fallback();
  cache.set(key, p);
  return p;
}

const later = <T>(fn: () => T) => new Promise<T>((r) => setTimeout(() => r(fn()), 0));

export function getChromeArrays(anchor: string, quality: Quality): Promise<ChromeArrays> {
  const cell = cellFor(quality);
  return request(`mesh:${anchor}:${cell}`, { kind: 'mesh', anchor, cell }, async () => {
    const [{ buildChromeArrays }, { sculptures }] = await Promise.all([import('./sdfMesh'), import('./shapes')]);
    const def = sculptures.find((d) => d.anchor === anchor);
    if (!def) throw new Error(`unknown sculpture ${anchor}`);
    return later(() => buildChromeArrays(def, cell));
  });
}

export function getStudioData(): Promise<Float32Array> {
  return request('studio', { kind: 'studio' }, async () => {
    const { paintStudioData } = await import('./studioData');
    return later(() => paintStudioData());
  });
}

/** Start all builds now (e.g. while the intro plays), so the hero is ready when it is shown. */
export function prefetchChrome(quality: Quality, anchors: string[]) {
  anchors.forEach((a) => void getChromeArrays(a, quality).catch(() => undefined));
  void getStudioData().catch(() => undefined);
}
