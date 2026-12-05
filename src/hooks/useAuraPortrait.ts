import { useEffect, type RefObject } from 'react';
import { prefersReducedMotion } from './useReducedMotion';
import { whenIntroSettled } from '../lib/intro';
import { AURA_FRAG, AURA_VERT } from '../lib/auraShader';

/**
 * Draws the About portrait through the aura shader (lib/auraShader.ts): black flames with ember
 * edges rising off the figure, sparks, heat haze, a rim light and a lens glint.
 *
 *  - The aura ignites (climbs from the feet up) the first time the portrait is well in view.
 *  - It breathes, and surges every few seconds on its own.
 *  - Hovering the portrait (or tapping it on touch screens) makes it surge; the cursor adds a
 *    little parallax.
 *
 * Nothing is loaded or compiled until the portrait is near the viewport. The <canvas> takes the
 * <img>'s place once the first frame is drawn; until then, and with reduced motion or without
 * WebGL, the plain photo stays. Drawing pauses while it is off screen or the tab is hidden.
 */
export function useAuraPortrait(
  imgRef: RefObject<HTMLImageElement>,
  canvasRef: RefObject<HTMLCanvasElement>,
  maskSrc: string,
) {
  useEffect(() => {
    const img = imgRef.current;
    const canvas = canvasRef.current;
    if (!img || !canvas || prefersReducedMotion()) return;

    let stopped = false;
    let stop: (() => void) | null = null;

    const loadMask = () =>
      new Promise<HTMLImageElement>((resolve, reject) => {
        const m = new Image();
        m.decoding = 'async';
        m.onload = () => resolve(m);
        m.onerror = () => reject(new Error('aura mask'));
        m.src = maskSrc;
      });

    const start = (mask: HTMLImageElement): (() => void) | null => {
      const gl = canvas.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false });
      if (!gl) return null;

      const coarse = window.matchMedia('(pointer: coarse)').matches;
      let disposed = false;
      let raf = 0;
      let last = performance.now();
      let time = 0;
      let shown = false;
      let onScreen = false;
      let igniteAt = -1; // time at which the aura starts to climb
      let surge = 0;
      let hoverTarget = 0;
      let kick = 0; // a tap's surge, fading out
      const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

      const figure = canvas.parentElement ?? canvas;
      const io = new IntersectionObserver(([e]) => (onScreen = e.isIntersecting));
      // Ignite once the portrait is well in view.
      const igniteIo = new IntersectionObserver(
        ([e]) => {
          if (e.isIntersecting && igniteAt < 0) {
            igniteAt = time + 0.25;
            igniteIo.disconnect();
          }
        },
        { threshold: 0.35 },
      );

      const onEnter = (e: PointerEvent) => {
        if (e.pointerType === 'mouse') hoverTarget = 1;
      };
      const onLeave = () => {
        hoverTarget = 0;
        pointer.tx = pointer.ty = 0;
      };
      const onDown = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') kick = 1;
      };
      const onMove = (e: PointerEvent) => {
        if (coarse || e.pointerType !== 'mouse') return;
        const r = canvas.getBoundingClientRect();
        pointer.tx = Math.max(-0.5, Math.min(0.5, (e.clientX - (r.left + r.width / 2)) / r.width));
        pointer.ty = Math.max(-0.5, Math.min(0.5, (e.clientY - (r.top + r.height / 2)) / r.height));
      };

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
      const photoTex = gl.createTexture();
      const maskTex = gl.createTexture();

      // Keep the canvas sharp at its displayed size (device pixels, capped for the GPU's sake).
      const resize = () => {
        const w = figure.clientWidth || img.clientWidth;
        if (!w) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        const cw = Math.round(w * dpr);
        const ch = Math.round((cw * img.naturalHeight) / img.naturalWidth);
        if (canvas.width !== cw || canvas.height !== ch) {
          canvas.width = cw;
          canvas.height = ch;
          gl.viewport(0, 0, cw, ch);
        }
      };
      const ro = new ResizeObserver(resize);

      const dispose = () => {
        disposed = true;
        cancelAnimationFrame(raf);
        io.disconnect();
        igniteIo.disconnect();
        ro.disconnect();
        figure.removeEventListener('pointerenter', onEnter);
        figure.removeEventListener('pointerleave', onLeave);
        figure.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointermove', onMove);
        canvas.removeEventListener('webglcontextlost', onLost);
        if (prog) gl.deleteProgram(prog);
        if (photoTex) gl.deleteTexture(photoTex);
        if (maskTex) gl.deleteTexture(maskTex);
        if (buffer) gl.deleteBuffer(buffer);
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      };
      // If the GPU drops the context, hand the plain photo back.
      const onLost = (e: Event) => {
        e.preventDefault();
        dispose();
        canvas.style.display = 'none';
        img.style.display = '';
      };

      const upload = (tex: WebGLTexture, source: HTMLImageElement, raw: boolean) => {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        // The mask holds data, not colour: no colour management on it.
        gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, raw ? gl.NONE : gl.BROWSER_DEFAULT_WEBGL);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
      };

      try {
        if (!prog || !buffer || !photoTex || !maskTex) throw new Error('webgl objects');
        gl.attachShader(prog, compile(gl.VERTEX_SHADER, AURA_VERT));
        gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, AURA_FRAG));
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
        gl.useProgram(prog);

        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, 'aPos');
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

        gl.activeTexture(gl.TEXTURE0);
        upload(photoTex, img, false);
        gl.activeTexture(gl.TEXTURE1);
        upload(maskTex, mask, true);
        resize();
      } catch (err) {
        dispose();
        throw err;
      }

      const u = {
        img: gl.getUniformLocation(prog, 'uImg'),
        mask: gl.getUniformLocation(prog, 'uMask'),
        time: gl.getUniformLocation(prog, 'uTime'),
        ignite: gl.getUniformLocation(prog, 'uIgnite'),
        surge: gl.getUniformLocation(prog, 'uSurge'),
        aspect: gl.getUniformLocation(prog, 'uAspect'),
        pointer: gl.getUniformLocation(prog, 'uPointer'),
        res: gl.getUniformLocation(prog, 'uRes'),
      };
      gl.uniform1i(u.img, 0);
      gl.uniform1i(u.mask, 1);
      gl.uniform1f(u.aspect, img.naturalWidth / img.naturalHeight);

      const IGNITE_S = 2.4;
      const loop = (now: number) => {
        if (disposed) return;
        raf = requestAnimationFrame(loop);
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        if (document.hidden || !onScreen) return;
        time += dt;
        kick *= Math.exp(-dt * 0.9);
        const target = Math.max(hoverTarget, kick);
        surge += (target - surge) * (1 - Math.exp(-dt * (target > surge ? 4 : 1.6)));
        pointer.x += (pointer.tx - pointer.x) * (1 - Math.exp(-dt * 3));
        pointer.y += (pointer.ty - pointer.y) * (1 - Math.exp(-dt * 3));
        const k = igniteAt < 0 ? 0 : Math.min(Math.max((time - igniteAt) / IGNITE_S, 0), 1);
        const ignite = 1 - Math.pow(1 - k, 3); // ease out

        gl.uniform1f(u.time, time + 3);
        gl.uniform1f(u.ignite, ignite);
        gl.uniform1f(u.surge, surge);
        gl.uniform2f(u.pointer, pointer.x, pointer.y);
        gl.uniform2f(u.res, canvas.width, canvas.height);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        if (!shown) {
          // Swap in the canvas only once it holds a frame, so the photo never blinks.
          shown = true;
          canvas.style.display = 'block';
          img.style.display = 'none';
        }
      };

      canvas.addEventListener('webglcontextlost', onLost);
      ro.observe(figure);
      io.observe(figure);
      igniteIo.observe(figure);
      figure.addEventListener('pointerenter', onEnter);
      figure.addEventListener('pointerleave', onLeave);
      figure.addEventListener('pointerdown', onDown);
      window.addEventListener('pointermove', onMove, { passive: true });
      raf = requestAnimationFrame((t) => {
        last = t;
        loop(t);
      });
      return dispose;
    };

    // Load and compile only when the portrait gets close, and never during the intro.
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        near.disconnect();
        Promise.all([loadMask(), img.decode(), whenIntroSettled()])
          .then(([mask]) => {
            if (!stopped) stop = start(mask);
          })
          .catch((err) => console.warn('[useAuraPortrait] effect unavailable:', err));
      },
      { rootMargin: '600px 0px' },
    );
    near.observe(img);

    return () => {
      stopped = true;
      near.disconnect();
      stop?.();
      canvas.style.display = 'none';
      img.style.display = '';
    };
  }, [imgRef, canvasRef, maskSrc]);
}
