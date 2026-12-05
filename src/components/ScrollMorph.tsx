import { useEffect, useRef } from 'react';
import { MORPH_FRAG, MORPH_VERT, SHAPES } from '../lib/morphShader';
import { whenIntroSettled } from '../lib/intro';
import { prefersReducedMotion } from '../hooks/useReducedMotion';
import './ScrollMorph.css';

/**
 * A small chrome object that travels with the page from the second section to the end and turns
 * into a new shape in every section: a twisted ring for the process, a play button by the reel,
 * three merging spheres for the clients, and so on (the shapes are in lib/morphShader.ts).
 *
 * On wider screens everything follows the scroll position: the shape morphs as a section
 * boundary passes the middle of the screen, swings between the left and right edges, and turns
 * half a revolution per section. On top of that it flows slowly, jiggles when the page is
 * scrolled fast and leans toward the cursor. On phones it stays parked at the bottom centre and
 * animates on its own (turning, and morphing through the same shapes every few seconds);
 * scrolling does not move or change it. It never takes pointer events. With reduced motion it
 * does not animate on its own.
 * Without WebGL it simply does not appear.
 */

type Pose = { x: number; y: number; zoom: number };
interface Stop {
  shape: number;
  pose: Pose;
}

// Where the object rests in each section, as fractions of the screen (its centre), on the
// right (R) or left (L) edge. Tall sections get two stops. Sections missing from the page are skipped.
const R = (y: number, zoom = 1): Pose => ({ x: 0.94, y, zoom });
const L = (y: number, zoom = 1): Pose => ({ x: 0.06, y, zoom });
const SEQUENCE: { id: string; stops: Stop[] }[] = [
  { id: 'process', stops: [{ shape: SHAPES.twistRing, pose: R(0.34) }] },
  { id: 'reel', stops: [{ shape: SHAPES.play, pose: R(0.68) }] },
  { id: 'clients', stops: [{ shape: SHAPES.trio, pose: R(0.2) }] },
  { id: 'wins', stops: [{ shape: SHAPES.gem, pose: R(0.42) }, { shape: SHAPES.bars, pose: L(0.6) }] },
  { id: 'work', stops: [{ shape: SHAPES.filmReel, pose: L(0.4) }, { shape: SHAPES.twistBox, pose: R(0.38) }] },
  { id: 'services', stops: [{ shape: SHAPES.coil, pose: L(0.3) }] },
  { id: 'about', stops: [{ shape: SHAPES.links, pose: R(0.24, 0.92) }] },
  { id: 'testimonials', stops: [{ shape: SHAPES.voice, pose: L(0.5) }] },
  { id: 'contact', stops: [{ shape: SHAPES.infinity, pose: { x: 0.5, y: 0.17, zoom: 0.8 } }] },
];

/** Phones: how long each shape holds, and how long the morph to the next one takes (seconds). */
const PHONE_HOLD = 3.2;
const PHONE_MORPH = 1.3;

interface Key extends Stop {
  /** Document y at which this stop is fully formed (it sits at the middle of the screen). */
  y: number;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Column-major 3×3 rotation (Y, then X, then Z). */
function rotation(rx: number, ry: number, rz: number) {
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)];
  // Rows of Rz * Rx * Ry.
  const m = [
    [cz * cy - sz * sx * sy, -sz * cx, cz * sy + sz * sx * cy],
    [sz * cy + cz * sx * sy, cz * cx, sz * sy - cz * sx * cy],
    [-cx * sy, sx, cx * cy],
  ];
  return new Float32Array([m[0][0], m[1][0], m[2][0], m[0][1], m[1][1], m[2][1], m[0][2], m[1][2], m[2][2]]);
}

export function ScrollMorph() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let stop: (() => void) | null = null;
    let cancelled = false;

    const start = () => {
      const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
      if (!gl) return null;

      const compile = (type: number, src: string) => {
        const sh = gl.createShader(type);
        if (!sh) throw new Error('shader');
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? 'compile');
        return sh;
      };
      const prog = gl.createProgram();
      const buffer = gl.createBuffer();
      if (!prog || !buffer) return null;
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, MORPH_VERT));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, MORPH_FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'aPos');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      gl.clearColor(0, 0, 0, 0);
      const u = Object.fromEntries(
        ['uRes', 'uTime', 'uA', 'uB', 'uMix', 'uMolten', 'uWobble', 'uZoom', 'uRot'].map((n) => [n, gl.getUniformLocation(prog, n)]),
      );

      const reduced = prefersReducedMotion();
      const coarse = window.matchMedia('(pointer: coarse)').matches;

      // ---- Layout: canvas size and the document position of every stop ----------------------
      let size = 0;
      let narrow = false;
      let keys: Key[] = [];
      let startY = 0;
      const resize = () => {
        const vw = window.innerWidth;
        narrow = vw < 760;
        size = Math.round(narrow ? 92 : Math.min(200, Math.max(120, vw * 0.11)));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(size * dpr);
        canvas.height = Math.round(size * dpr);
        canvas.style.width = `${size}px`;
        canvas.style.height = `${size}px`;
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(u.uRes, canvas.width, canvas.height);
        dirty = true;
      };
      const measure = () => {
        keys = [];
        let first: number | null = null;
        for (const { id, stops } of SEQUENCE) {
          const el = document.getElementById(id);
          if (!el) continue;
          const top = el.getBoundingClientRect().top + window.scrollY;
          first ??= top;
          stops.forEach((s, j) => keys.push({ ...s, y: top + (el.offsetHeight * (j + 0.5)) / stops.length }));
        }
        startY = first ?? 0;
        dirty = true;
      };

      // ---- Input: cursor lean ------------------------------------------------------------------
      const lean = { x: 0, y: 0, tx: 0, ty: 0 };
      let cx = 0;
      let cy = 0;
      const onMove = (e: PointerEvent) => {
        if (coarse || reduced) return;
        lean.tx = Math.max(-1, Math.min(1, (e.clientX - cx) / (window.innerWidth * 0.5)));
        lean.ty = Math.max(-1, Math.min(1, (e.clientY - cy) / (window.innerHeight * 0.5)));
      };

      // ---- Frame loop --------------------------------------------------------------------------
      let raf = 0;
      let last = performance.now();
      let time = 3;
      let focus = window.scrollY + window.innerHeight / 2;
      let wobble = 0;
      let dirty = true;
      let disposed = false;

      const frame = (now: number) => {
        if (disposed) return;
        raf = requestAnimationFrame(frame);
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        if (document.hidden || !keys.length) return;

        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const prev = focus;
        const target = window.scrollY + vh / 2;
        focus = reduced ? target : lerp(focus, target, 1 - Math.exp(-dt * 7));
        if (!reduced) {
          time += dt;
          const speed = Math.abs(focus - prev) / Math.max(dt, 1e-3);
          wobble = lerp(wobble, narrow ? 0 : Math.min(speed / 4000, 1) * 0.045, 1 - Math.exp(-dt * 5));
          lean.x = lerp(lean.x, lean.tx, 1 - Math.exp(-dt * 3));
          lean.y = lerp(lean.y, lean.ty, 1 - Math.exp(-dt * 3));
        } else if (!dirty && Math.abs(focus - prev) < 0.5) {
          return; // nothing moved
        }
        dirty = false;

        // Appear as the second section comes up the screen.
        const e = smooth(0, 1, (window.scrollY + vh - startY) / (0.65 * vh));
        canvas.style.opacity = String(e);
        canvas.style.visibility = e > 0.001 ? 'visible' : 'hidden';
        if (e <= 0.001) return;

        let shapeA: number;
        let shapeB: number;
        let morph: number;
        let x: number;
        let y: number;
        let zoom: number;
        let ry: number;
        let rx: number;
        if (narrow) {
          // Phones: parked at the bottom centre. Scrolling neither moves nor changes it; it turns
          // slowly and morphs to the next shape by itself every few seconds.
          const n = keys.length;
          const cycle = PHONE_HOLD + PHONE_MORPH;
          const k = Math.floor(time / cycle);
          morph = smooth(PHONE_HOLD, cycle, time - k * cycle);
          shapeA = keys[k % n].shape;
          shapeB = keys[(k + 1) % n].shape;
          x = vw / 2;
          y = vh - size / 2 - 14;
          zoom = 0.3 + 0.7 * e;
          ry = Math.PI * (k + morph) + 0.5 * Math.sin(time * 0.5) + (1 - e) * 2.4;
          rx = 0.28 * Math.sin(time * 0.3 + 1);
        } else {
          // The two stops we are between, and how far along: the shape morphs over the middle of
          // the gap, and crosses the screen over a little more of it, shrinking on the way so it
          // never sits large over the text.
          let i = 0;
          while (i < keys.length - 1 && focus > keys[i + 1].y) i++;
          const a = keys[i];
          const b = keys[Math.min(i + 1, keys.length - 1)];
          const along = a === b ? 0 : clamp01((focus - a.y) / (b.y - a.y));
          morph = smooth(0.3, 0.7, along);
          const travel = smooth(0.2, 0.8, along);
          const swing = Math.sin(Math.PI * travel); // 0 at rest, 1 mid-way
          shapeA = a.shape;
          shapeB = b.shape;
          x = lerp(a.pose.x, b.pose.x, travel) * vw;
          y = (lerp(a.pose.y, b.pose.y, travel) - 0.05 * swing) * vh; // a slight arc
          zoom = lerp(a.pose.zoom, b.pose.zoom, travel) * (1 - 0.45 * swing) * (0.3 + 0.7 * e);
          ry = Math.PI * (i + morph) + 0.5 * Math.sin(time * 0.4) + lean.x * 0.45 + (1 - e) * 2.4;
          rx = 0.28 * Math.sin(time * 0.3 + 1) + 0.2 * Math.sin(focus * 0.0011) + lean.y * 0.35;
        }
        cx = x;
        cy = y;
        canvas.style.transform = `translate3d(${(x - size / 2).toFixed(1)}px, ${(y - size / 2).toFixed(1)}px, 0)`;
        const rz = 0.1 * Math.sin(time * 0.22);

        gl.uniform1f(u.uTime, time);
        gl.uniform1f(u.uA, shapeA);
        gl.uniform1f(u.uB, shapeB);
        gl.uniform1f(u.uMix, morph);
        gl.uniform1f(u.uMolten, 0.05 * Math.sin(Math.PI * morph));
        gl.uniform1f(u.uWobble, wobble);
        gl.uniform1f(u.uZoom, zoom);
        gl.uniformMatrix3fv(u.uRot, false, rotation(rx, ry, rz));
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      };

      resize();
      measure();
      // Sections grow as images and fonts load: re-measure whenever the page's height changes.
      const main = document.querySelector('main') ?? document.body;
      const ro = new ResizeObserver(measure);
      ro.observe(main);
      const onResize = () => {
        resize();
        measure();
      };
      const onLost = (ev: Event) => {
        ev.preventDefault();
        disposed = true;
        cancelAnimationFrame(raf);
        canvas.style.visibility = 'hidden';
      };
      window.addEventListener('resize', onResize);
      window.addEventListener('pointermove', onMove, { passive: true });
      canvas.addEventListener('webglcontextlost', onLost);
      raf = requestAnimationFrame((t) => {
        last = t;
        frame(t);
      });

      return () => {
        disposed = true;
        cancelAnimationFrame(raf);
        ro.disconnect();
        window.removeEventListener('resize', onResize);
        window.removeEventListener('pointermove', onMove);
        canvas.removeEventListener('webglcontextlost', onLost);
        gl.deleteProgram(prog);
        gl.deleteBuffer(buffer);
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      };
    };

    // Start once the hero's entrance has played (the shape only appears from the second
    // section), so compiling its shader never stutters the intro or the entrance.
    void whenIntroSettled().then(() => {
      if (cancelled) return;
      try {
        stop = start();
      } catch (err) {
        console.warn('[ScrollMorph] WebGL effect unavailable:', err);
      }
    });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, []);

  return <canvas ref={canvasRef} className="scroll-morph" aria-hidden />;
}
