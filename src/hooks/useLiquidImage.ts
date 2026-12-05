import { useEffect, type RefObject } from 'react';
import { prefersReducedMotion } from './useReducedMotion';
import { whenHeroPrepare } from '../lib/intro';

/**
 * Draws an <img> through a small WebGL shader that makes it behave like liquid chrome:
 *  - a slow thick-liquid wobble that never stops,
 *  - an optional light glint sweeping across now and then, and
 *  - on hover, a soft bulge that follows the cursor with rings rippling outward, eased in and out.
 *
 * The <canvas> takes the <img>'s place once WebGL is ready; until then, and whenever WebGL is
 * unavailable or reduced motion is on, the plain <img> stays. Setup (including creating the
 * WebGL context) waits until the intro wordmark is holding still, so it never stutters the intro.
 * Drawing pauses while the canvas is off screen or the tab is hidden.
 */

export interface LiquidImageOptions {
  /** Bulge strength under the cursor. */
  bulge?: number;
  /** Bulge size, as a squared radius in image-height units (larger = wider bulge). */
  radius?: number;
  /** Amount of the idle wobble (0 = none). */
  idle?: number;
  /** Strength of the sweeping chrome highlight (0 = none). */
  sheen?: number;
}

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  // Image row 0 is the top, so v runs downward.
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAG = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uPos;      // cursor, in image uv
uniform float uHover;   // eased 0..1
uniform float uTime;
uniform float uAspect;  // width / height, keeps the bulge round
uniform float uIdle;    // amount of the slow wobble
uniform float uBulge;
uniform float uRadius;
uniform float uSheen;   // strength of the sweeping chrome highlight (0 = none)
void main() {
  vec2 d = vUv - uPos;
  d.x *= uAspect;
  float r = length(d);
  float g = exp(-r * r / uRadius);              // soft bulge around the cursor
  float ripple = sin(r * 38.0 - uTime * 5.0);   // rings travelling outward
  float k = uHover * g * (uBulge + 0.03 * ripple);
  vec2 s = uPos + (vUv - uPos) * (1.0 - k);     // magnify toward the cursor = bulge
  // Thick-liquid flow: slow travelling waves. Amplitudes and wavelengths are in image-height
  // units, so a wide image (the wordmark) moves like a tall one (the figure).
  s.x += uIdle * 0.0025 / uAspect * sin(vUv.y * 16.0 + vUv.x * 6.0 * uAspect + uTime * 1.3);
  s.y += uIdle * 0.002 * sin(vUv.x * 12.0 * uAspect + uTime * 1.1);
  vec4 c = texture2D(uTex, clamp(s, 0.0, 1.0));
  // Chrome glints: a soft light band sweeps across now and then, and the bulge catches light.
  float p = vUv.x * uAspect - vUv.y * 0.6;
  float sweep = mod(uTime * 0.55, uAspect + 3.0) - 1.5;
  float band = exp(-(p - sweep) * (p - sweep) / 0.025);
  // Light only lands on the metal: near-black and see-through pixels never glow.
  float lit = smoothstep(0.04, 0.3, dot(c.rgb, vec3(0.299, 0.587, 0.114))) * c.a;
  c.rgb += uSheen * (0.32 * band + 0.18 * uHover * g) * lit;
  gl_FragColor = vec4(min(c.rgb, 1.0) * c.a, c.a); // premultiplied, matches the canvas
}`;

export function useLiquidImage(
  imgRef: RefObject<HTMLImageElement>,
  canvasRef: RefObject<HTMLCanvasElement>,
  { bulge = 0.16, radius = 0.02, idle = 1, sheen = 0 }: LiquidImageOptions = {},
) {
  useEffect(() => {
    const img = imgRef.current;
    const canvas = canvasRef.current;
    if (!img || !canvas || prefersReducedMotion()) return;

    const start = (): (() => void) | null => {
      const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
      if (!gl) return null;

      const coarse = window.matchMedia('(pointer: coarse)').matches;
      let disposed = false;
      let raf = 0;
      let last = performance.now();
      let time = 0;
      let hover = 0;
      let target = 0;
      let onScreen = true;
      const pos = { x: 0.5, y: 0.5 };
      // Only draw while the canvas is on screen (the page has other WebGL further down).
      const io = new IntersectionObserver(([entry]) => (onScreen = entry.isIntersecting));

      const onMove = (e: PointerEvent) => {
        if (coarse) return;
        const r = canvas.getBoundingClientRect();
        const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        target = inside ? 1 : 0;
        pos.x = (e.clientX - r.left) / r.width;
        pos.y = (e.clientY - r.top) / r.height;
      };
      const onLeave = () => (target = 0);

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
      const texture = gl.createTexture();
      const dispose = () => {
        disposed = true;
        cancelAnimationFrame(raf);
        io.disconnect();
        window.removeEventListener('pointermove', onMove);
        document.removeEventListener('mouseleave', onLeave);
        if (prog) gl.deleteProgram(prog);
        if (texture) gl.deleteTexture(texture);
        if (buffer) gl.deleteBuffer(buffer);
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      };

      try {
        if (!prog || !buffer || !texture) throw new Error('webgl objects');
        gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
        gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
        gl.useProgram(prog);

        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, 'aPos');
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);

        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        gl.viewport(0, 0, canvas.width, canvas.height);
      } catch (err) {
        dispose();
        throw err;
      }

      const u = {
        pos: gl.getUniformLocation(prog, 'uPos'),
        hover: gl.getUniformLocation(prog, 'uHover'),
        time: gl.getUniformLocation(prog, 'uTime'),
        aspect: gl.getUniformLocation(prog, 'uAspect'),
        idle: gl.getUniformLocation(prog, 'uIdle'),
        bulge: gl.getUniformLocation(prog, 'uBulge'),
        radius: gl.getUniformLocation(prog, 'uRadius'),
        sheen: gl.getUniformLocation(prog, 'uSheen'),
        tex: gl.getUniformLocation(prog, 'uTex'),
      };
      gl.uniform1f(u.aspect, canvas.width / canvas.height);
      gl.uniform1f(u.idle, idle);
      gl.uniform1f(u.bulge, bulge);
      gl.uniform1f(u.radius, radius);
      gl.uniform1f(u.sheen, sheen);
      gl.uniform1i(u.tex, 0);
      gl.clearColor(0, 0, 0, 0);

      const loop = (now: number) => {
        if (disposed) return;
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        if (!document.hidden && onScreen) {
          time += dt;
          hover += (target - hover) * (1 - Math.exp(-dt * 3.5));
          gl.uniform2f(u.pos, pos.x, pos.y);
          gl.uniform1f(u.hover, hover);
          gl.uniform1f(u.time, time + 4);
          gl.clear(gl.COLOR_BUFFER_BIT);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
        raf = requestAnimationFrame(loop);
      };

      canvas.style.display = 'block';
      img.style.display = 'none';
      io.observe(canvas);
      window.addEventListener('pointermove', onMove, { passive: true });
      document.addEventListener('mouseleave', onLeave);
      raf = requestAnimationFrame((t) => {
        last = t;
        loop(t);
      });
      return dispose;
    };

    let stopped = false;
    let stop: (() => void) | null = null;
    Promise.all([img.decode(), whenHeroPrepare()])
      .then(() => {
        if (!stopped) stop = start();
      })
      .catch((err) => {
        // Shader or image failed: keep the plain image.
        console.warn('[useLiquidImage] WebGL effect unavailable:', err);
      });

    return () => {
      stopped = true;
      stop?.();
      // Hand the plain image back if the effect is torn down.
      canvas.style.display = 'none';
      img.style.display = '';
    };
  }, [imgRef, canvasRef, bulge, radius, idle, sheen]);
}
