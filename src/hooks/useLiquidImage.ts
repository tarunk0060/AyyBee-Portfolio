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
  /** How far the whole shape sways like thick liquid (0 = none). */
  flow?: number;
  /** How strongly the reflections slide around inside the metal (0 = none). */
  swim?: number;
  /** An ancestor that may be rotated (CSS transform): the cursor is mapped through its turn. */
  spinRef?: RefObject<HTMLElement>;
  /**
   * A mask image, same framing as the picture (any size): white where the picture may move,
   * black where it must stay perfectly still (no flow, ripple, glint or hover bulge there).
   */
  still?: string;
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
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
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
uniform float uFlow;    // the whole shape sways like thick liquid (0 = none)
uniform float uSwim;    // reflections slide around inside the metal (0 = none)
uniform vec2 uTexel;    // one texel, in uv
uniform sampler2D uMove; // white where the picture may move, black where it stays still
uniform float uHasMove;  // 1 when uMove is set

float lum(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
float moveAt(vec2 p) { return uHasMove > 0.5 ? texture2D(uMove, clamp(p, 0.0, 1.0)).r : 1.0; }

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

  // A slowly warped copy of the image plane drives the organic motion: long, smooth swells
  // that roll through the shape, never repeating exactly.
  vec2 p = vec2(vUv.x * uAspect, vUv.y);
  vec2 q = p + 0.3 * vec2(sin(p.y * 2.1 + uTime * 0.37), sin(p.x * 1.7 - uTime * 0.31));
  // Pieces cut at the frame edge carry on past it: keep the image edges still.
  vec2 edge = min(vUv, 1.0 - vUv) * vec2(uAspect, 1.0);
  float hold = smoothstep(0.0, 0.08, min(edge.x, edge.y));
  vec2 sway = vec2(sin(q.y * 3.4 + uTime * 0.75) + 0.5 * sin(q.y * 6.3 - q.x * 2.2 + uTime * 1.1),
                   sin(q.x * 2.9 - uTime * 0.66) + 0.5 * sin(q.x * 5.6 + q.y * 3.1 + uTime * 0.97));
  s += uFlow * 0.0065 * hold * sway * vec2(1.0 / uAspect, 1.0);

  // Still parts neither move nor get pulled into the moving parts next to them.
  float w = moveAt(vUv);
  s = vUv + (s - vUv) * w * moveAt(s);

  vec4 c = texture2D(uTex, clamp(s, 0.0, 1.0));

  // Swimming reflections: deep inside the metal the picture slides along a smooth flow field,
  // so highlights glide over the surface while the outline stays put.
  if (uSwim > 0.0) {
    float reach = 0.016 * uSwim;
    vec2 rx = vec2(reach / uAspect, 0.0);
    vec2 ry = vec2(0.0, reach);
    float inner = texture2D(uTex, s + rx).a * texture2D(uTex, s - rx).a
                * texture2D(uTex, s + ry).a * texture2D(uTex, s - ry).a;
    inner = smoothstep(0.6, 1.0, inner) * c.a * w;
    vec2 glide = vec2(sin(q.y * 7.0 + q.x * 2.5 + uTime * 1.05), cos(q.x * 6.0 - q.y * 3.5 + uTime * 0.85));
    vec2 from = s + glide * reach * 0.85 * vec2(1.0 / uAspect, 1.0);
    vec3 moved = texture2D(uTex, from).rgb;
    c.rgb = mix(c.rgb, moved, inner * moveAt(from));
  }

  // Light only lands on the metal: near-black and see-through pixels never glow.
  float lit = smoothstep(0.04, 0.3, lum(c.rgb)) * c.a * w;

  // A light that circles the piece: the image's brightness stands in for its relief, so the
  // highlight crawls over the curves as the light moves.
  if (uSwim > 0.0) {
    vec2 e = uTexel * 3.0;
    float lx = lum(texture2D(uTex, s + vec2(e.x, 0.0)).rgb) - lum(texture2D(uTex, s - vec2(e.x, 0.0)).rgb);
    float ly = lum(texture2D(uTex, s + vec2(0.0, e.y)).rgb) - lum(texture2D(uTex, s - vec2(0.0, e.y)).rgb);
    vec3 n = normalize(vec3(-lx, -ly, 0.22));
    vec3 L = normalize(vec3(cos(uTime * 0.6), sin(uTime * 0.43) * 0.8, 0.75));
    float spec = pow(max(dot(n, L), 0.0), 18.0);
    c.rgb += uSwim * 0.3 * spec * lit;
  }

  // Chrome glints: soft light bands sweep across now and then, and the bulge catches light.
  float pp = vUv.x * uAspect - vUv.y * 0.6;
  float span = uAspect + 3.0;
  float sweep = mod(uTime * 0.55, span) - 1.5;
  float band = exp(-(pp - sweep) * (pp - sweep) / 0.025);
  // With flow on, a second, wider band follows half a cycle later.
  float sweep2 = mod(uTime * 0.55 + span * 0.5, span) - 1.5;
  band += step(0.001, uFlow) * 0.6 * exp(-(pp - sweep2) * (pp - sweep2) / 0.06);
  c.rgb += uSheen * (0.32 * band + 0.18 * uHover * g) * lit;
  gl_FragColor = vec4(min(c.rgb, 1.0) * c.a, c.a); // premultiplied, matches the canvas
}`;

export function useLiquidImage(
  imgRef: RefObject<HTMLImageElement>,
  canvasRef: RefObject<HTMLCanvasElement>,
  { bulge = 0.16, radius = 0.02, idle = 1, sheen = 0, flow = 0, swim = 0, spinRef, still }: LiquidImageOptions = {},
) {
  useEffect(() => {
    const img = imgRef.current;
    const canvas = canvasRef.current;
    if (!img || !canvas || prefersReducedMotion()) return;

    const start = (stillImg: HTMLImageElement | null): (() => void) | null => {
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
        let x = (e.clientX - r.left) / r.width;
        let y = (e.clientY - r.top) / r.height;
        const spin = spinRef?.current;
        if (spin) {
          // Undo the ancestor's turn around the centre, so the bulge stays under the cursor.
          const m = new DOMMatrix(getComputedStyle(spin).transform);
          const a = -Math.atan2(m.b, m.a);
          const dx = x - 0.5;
          const dy = y - 0.5;
          x = 0.5 + dx * Math.cos(a) - dy * Math.sin(a);
          y = 0.5 + dx * Math.sin(a) + dy * Math.cos(a);
        }
        pos.x = x;
        pos.y = y;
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
      const moveTex = stillImg ? gl.createTexture() : null;
      const dispose = () => {
        disposed = true;
        cancelAnimationFrame(raf);
        io.disconnect();
        window.removeEventListener('pointermove', onMove);
        document.removeEventListener('mouseleave', onLeave);
        if (prog) gl.deleteProgram(prog);
        if (texture) gl.deleteTexture(texture);
        if (moveTex) gl.deleteTexture(moveTex);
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

        if (stillImg && moveTex) {
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, moveTex);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          // The mask is data, not colour: no colour management on it.
          gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, stillImg);
          gl.activeTexture(gl.TEXTURE0);
        }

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
        flow: gl.getUniformLocation(prog, 'uFlow'),
        swim: gl.getUniformLocation(prog, 'uSwim'),
        texel: gl.getUniformLocation(prog, 'uTexel'),
        move: gl.getUniformLocation(prog, 'uMove'),
        hasMove: gl.getUniformLocation(prog, 'uHasMove'),
        tex: gl.getUniformLocation(prog, 'uTex'),
      };
      gl.uniform1f(u.aspect, canvas.width / canvas.height);
      gl.uniform1f(u.idle, idle);
      gl.uniform1f(u.bulge, bulge);
      gl.uniform1f(u.radius, radius);
      gl.uniform1f(u.sheen, sheen);
      gl.uniform1f(u.flow, flow);
      gl.uniform1f(u.swim, swim);
      gl.uniform2f(u.texel, 1 / canvas.width, 1 / canvas.height);
      if (moveTex) {
        gl.uniform1i(u.move, 1);
        gl.uniform1f(u.hasMove, 1);
      }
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
    const loadStill = () =>
      new Promise<HTMLImageElement>((resolve, reject) => {
        const m = new Image();
        m.onload = () => resolve(m);
        m.onerror = () => reject(new Error(`still mask ${still}`));
        m.src = still!;
      });
    Promise.all([img.decode(), whenHeroPrepare(), still ? loadStill() : null])
      .then(([, , stillImg]) => {
        if (!stopped) stop = start(stillImg);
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
  }, [imgRef, canvasRef, bulge, radius, idle, sheen, flow, swim, spinRef, still]);
}
