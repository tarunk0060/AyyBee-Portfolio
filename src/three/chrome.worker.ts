/// <reference lib="webworker" />
/**
 * Off-main-thread builder for the hero: the chrome sculpture meshes (signed-distance field +
 * surface extraction, 1–2 s each on a laptop) and the HDR studio map. Running here keeps the
 * page's main thread free, so the intro animation never freezes while the hero prepares.
 */
import { buildChromeArrays } from './sdfMesh';
import { sculptures } from './shapes';
import { paintStudioData } from './studioData';

type Request = { id: number; kind: 'mesh'; anchor: string; cell: number } | { id: number; kind: 'studio' };

const ctx = self as unknown as DedicatedWorkerGlobalScope;

ctx.onmessage = (e: MessageEvent<Request>) => {
  const req = e.data;
  try {
    if (req.kind === 'mesh') {
      const def = sculptures.find((d) => d.anchor === req.anchor);
      if (!def) throw new Error(`unknown sculpture ${req.anchor}`);
      const a = buildChromeArrays(def, req.cell);
      ctx.postMessage({ id: req.id, ok: true, result: a }, [
        a.position.buffer,
        a.normal.buffer,
        a.aFlow.buffer,
        a.aRadius.buffer,
        a.aFlowWeight.buffer,
        a.aTangent.buffer,
        a.index.buffer,
      ]);
    } else {
      const data = paintStudioData();
      ctx.postMessage({ id: req.id, ok: true, result: data }, [data.buffer]);
    }
  } catch (err) {
    ctx.postMessage({ id: req.id, ok: false, error: String(err) });
  }
};
