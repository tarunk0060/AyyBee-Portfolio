/**
 * The About portrait's "aura" (see hooks/useAuraPortrait): black flames lick up off the figure
 * with ember-orange edges, sparks drift upward, the air shimmers with heat around him, an
 * orange rim light traces the coat, the hem stirs in the wind and his sunglasses catch a glint
 * on every surge. The scene dims a little as the aura pulls power.
 *
 * Inputs: the photo, and a mask made from it (public/media/about-portrait-aura.png, half size):
 *   R = the figure, G = a soft halo around it, B = the figure smeared upward (where flames rise).
 * Texture coordinates run top-down (row 0 is the top of the image).
 */

export const AURA_VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

export const AURA_FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUv;
uniform sampler2D uImg;
uniform sampler2D uMask;
uniform float uTime;
uniform float uIgnite;   // 0 → 1 the first time the portrait comes into view
uniform float uSurge;    // 0 → 1 while hovered (or after a tap), eased
uniform float uAspect;   // width / height
uniform vec2 uPointer;   // cursor offset from the centre, -0.5..0.5, eased
uniform vec2 uRes;       // canvas size in px (for the grain)

const vec3 EMBER = vec3(1.0, 0.36, 0.12);  // the site's orange, as light
const vec2 GLINT = vec2(0.528, 0.369);      // his right lens

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.03 + 17.1;
    a *= 0.5;
  }
  return v;
}

void main() {
  float t = uTime;
  // A slow breath, and a surge every 7 s: the aura flares, the scene dims, the lens glints.
  float breath = 0.5 + 0.5 * sin(t * 1.1);
  float pulse = exp(-mod(t, 7.0) * 1.4);
  float energy = uIgnite * (0.8 + 0.2 * breath + 0.45 * pulse + 0.6 * uSurge);

  // Camera: a slow push-in that breathes, a little closer on a surge, and a touch of parallax.
  float zoom = 1.04 + 0.012 * sin(t * 0.23) + 0.018 * uSurge + 0.008 * pulse;
  vec2 c = vec2(0.5, 0.58);
  vec2 uv = c + (vUv - c) / zoom + uPointer * vec2(0.014, 0.01);

  vec4 m0 = texture2D(uMask, uv);
  // Heat haze in the air around him.
  float hz = m0.b * (1.0 - m0.r) * energy;
  vec2 haze = vec2(noise(uv * vec2(38.0, 22.0) + vec2(0.0, t * 3.0)), noise(uv * vec2(30.0, 18.0) + vec2(5.2, t * 2.4))) - 0.5;
  // The coat's hem stirs in the wind.
  float hem = smoothstep(0.7, 0.86, uv.y) * smoothstep(0.62, 0.3, uv.x) * m0.g;
  vec2 sv = uv + haze * 0.008 * hz + vec2(sin(uv.y * 38.0 - t * 2.6 + uv.x * 12.0) * 0.004 * hem, 0.0);

  vec3 col = texture2D(uImg, sv).rgb;
  vec4 m = texture2D(uMask, sv);
  float outside = 1.0 - m.r;

  // Grade: the scene dims as the aura pulls power; a touch more contrast.
  col *= 1.0 - 0.24 * energy * outside;
  col = mix(col, col * col * (3.0 - 2.0 * col), 0.35);

  // ---- Black flames -------------------------------------------------------------------------
  // The mask only sets where flames may be (an envelope); noise stretched upright and rising
  // carves them into tongues, so they flicker and break up instead of outlining him.
  float n1 = fbm(vec2(sv.x * 5.0, sv.y * 2.5 + t * 0.7));
  vec4 mw = texture2D(uMask, sv + vec2((n1 - 0.5) * 0.07, 0.02));
  float env = clamp(mw.b * (0.9 + 0.3 * uSurge + 0.2 * pulse) + mw.g * 0.2, 0.0, 1.2);
  // Taller flames off the head and shoulders.
  env *= mix(1.0, 1.25, smoothstep(0.56, 0.3, sv.y));
  float tg = fbm(vec2(sv.x * 16.0 + n1 * 3.0, sv.y * 3.4 + t * 1.6));
  float density = env * (0.05 + 1.4 * smoothstep(0.28, 0.72, tg)) * energy;
  // First view: the aura climbs from his feet to above his head.
  float front = mix(1.15, -0.3, uIgnite);
  density *= smoothstep(front, front + 0.16, sv.y);
  float flame = smoothstep(0.6, 0.8, density);
  float rimBand = smoothstep(0.4, 0.6, density) * (1.0 - smoothstep(0.6, 0.8, density));
  col = mix(col, vec3(0.012, 0.01, 0.01), flame * outside * 0.92);
  col += EMBER * rimBand * outside * (0.75 + 0.5 * uSurge + 0.35 * pulse) * uIgnite;
  // A low, flickering glow right at the silhouette, under the flames.
  float hug = clamp((m.g - 0.15) * 2.5, 0.0, 1.0) * outside;
  col += EMBER * hug * hug * (0.35 + 0.8 * tg) * (0.1 + 0.12 * pulse + 0.15 * uSurge) * energy;

  // ---- Rim light on the coat ----------------------------------------------------------------
  // A thin edge only, and none on his face.
  float inner = m.r * (1.0 - smoothstep(0.5, 0.72, m.g));
  inner *= smoothstep(0.032, 0.05, length((sv - vec2(0.491, 0.374)) * vec2(uAspect, 1.0)));
  col += EMBER * inner * (0.22 + 0.3 * tg) * energy;

  // ---- Sparks drifting up -------------------------------------------------------------------
  float sparks = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float sc = 18.0 + fi * 11.0;
    vec2 q = vec2(sv.x * uAspect, sv.y) * sc;
    q.y += t * (1.3 + fi * 0.55) * (1.0 + 0.6 * uSurge);
    q.x += sin(q.y * 0.4 + fi * 1.7 + t * 0.6) * 0.5;
    vec2 id = floor(q);
    vec2 f = fract(q) - 0.5;
    float h = hash(id + fi * 17.0);
    vec2 o = (vec2(hash(id + 3.7), hash(id + 9.1)) - 0.5) * 0.7;
    float d = length(f - o);
    float alive = step(0.76 - 0.08 * uSurge, h);
    float flick = 0.55 + 0.45 * sin(t * (5.0 + h * 9.0) + h * 50.0);
    sparks += alive * flick * (smoothstep(0.1, 0.0, d) + 0.3 * smoothstep(0.32, 0.0, d));
  }
  float zone = smoothstep(0.03, 0.35, m.b + m.g * 0.4) * smoothstep(front, front + 0.2, sv.y) * (1.0 - 0.85 * m.r);
  col += EMBER * 2.2 * sparks * zone * energy;

  // ---- Lens glint, just after each surge ----------------------------------------------------
  float gt = mod(t - 0.25, 7.0);
  float glint = smoothstep(0.0, 0.16, gt) * (1.0 - smoothstep(0.16, 0.95, gt)) + 0.5 * uSurge;
  vec2 gd = (sv - GLINT) * vec2(uAspect, 1.0);
  float a = 0.35 + gt * 0.5;
  gd = mat2(cos(a), -sin(a), sin(a), cos(a)) * gd;
  float star = exp(-dot(gd, gd) / 0.00004)
             + 0.9 * exp(-abs(gd.y) / 0.0016) * exp(-abs(gd.x) / 0.026)
             + 0.9 * exp(-abs(gd.x) / 0.0016) * exp(-abs(gd.y) / 0.018);
  col += vec3(1.0, 0.94, 0.86) * star * glint * uIgnite * 1.3;

  // ---- Lens: vignette and grain -------------------------------------------------------------
  vec2 vv = vUv - 0.5;
  col *= mix(0.68, 1.0, smoothstep(0.85, 0.25, length(vv * vec2(1.0, 0.9))));
  col += (hash(vUv * uRes + fract(t * 7.0) * 91.0) - 0.5) * 0.035;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;
