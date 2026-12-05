/**
 * Shaders for the scroll-morphing chrome object (see components/ScrollMorph.tsx).
 *
 * The object is ray-marched from signed distance functions: no meshes, no 3D library. Each
 * section of the page has its own shape (SHAPES below, by id), and the page blends from one to
 * the next by mixing the two distance fields, with a molten ripple at the midpoint. The surface is
 * polished chrome lit by a procedural studio: soft white boxes and strip lights, with a warm
 * accent light in the site's orange so it reads as its own object, not the hero's liquid chrome.
 */

export const MORPH_VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

/** Shape ids, in the order the shader's shape() switch uses. */
export const SHAPES = {
  twistRing: 0, // a torus whose rounded-square tube turns as it goes round
  play: 1, // a pillowy play-button prism
  trio: 2, // three spheres circling and melting into each other
  gem: 3, // a softened octahedron
  bars: 4, // three rising capsules (growth)
  filmReel: 5, // a thick disc with five windows and a hub
  twistBox: 6, // a rounded box, twisted
  coil: 7, // a chrome spring that screws round as it turns
  links: 8, // two linked rings
  voice: 9, // a sphere with travelling wave rings
  infinity: 10, // a figure-eight tube
} as const;

export const MORPH_FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUv;
uniform vec2 uRes;
uniform float uTime;
uniform float uA;       // shape id we come from
uniform float uB;       // shape id we go to
uniform float uMix;     // 0..1 between them
uniform float uMolten;  // ripple strength while morphing
uniform float uWobble;  // extra liquid jiggle from scroll speed
uniform float uZoom;
uniform mat3 uRot;

const float PI = 3.14159265;

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
float smax(float a, float b, float k) { return -smin(-a, -b, k); }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
float torus(vec3 p, float R, float r) { return length(vec2(length(p.xy) - R, p.z)) - r; }

// 0: a torus whose rounded-square tube turns 1.5 times per radian as it goes round.
float sTwistRing(vec3 p) {
  p.yz = rot(1.1) * p.yz;
  float a = atan(p.z, p.x);
  vec2 q = vec2(length(p.xz) - 0.74, p.y);
  q = rot(a * 1.5 + uTime * 0.5) * q;
  vec2 d = abs(q) - vec2(0.13);
  return (length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - 0.11) * 0.8;
}

// 1: a play button: rounded triangle, pointing right, extruded into a pillow.
float sPlay(vec3 p) {
  p.x += 0.1;
  vec2 q = vec2(p.y, p.x);
  const float k = 1.7320508;
  float r = 0.58;
  q.x = abs(q.x) - r;
  q.y = q.y + r / k;
  if (q.x + k * q.y > 0.0) q = vec2(q.x - k * q.y, -k * q.x - q.y) / 2.0;
  q.x -= clamp(q.x, -2.0 * r, 0.0);
  float tri = -length(q) * sign(q.y);
  vec2 w = vec2(tri + 0.24, abs(p.z) - 0.03);
  return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - 0.3;
}

// 2: three spheres circling each other, melting together where they meet.
float sTrio(vec3 p) {
  float d = 1e5;
  for (int i = 0; i < 3; i++) {
    float a = uTime * 0.7 + float(i) * 2.0944;
    vec3 c = vec3(cos(a) * 0.44, sin(a * 1.3 + float(i)) * 0.2, sin(a) * 0.44);
    d = smin(d, length(p - c) - 0.4, 0.34);
  }
  return d;
}

// 3: a gem: an octahedron, stretched tall, with its edges softened.
float sdOcta(vec3 p, float s) {
  p = abs(p);
  float m = p.x + p.y + p.z - s;
  vec3 q;
  if (3.0 * p.x < m) q = p.xyz;
  else if (3.0 * p.y < m) q = p.yzx;
  else if (3.0 * p.z < m) q = p.zxy;
  else return m * 0.57735027;
  float k = clamp(0.5 * (q.z - q.y + s), 0.0, s);
  return length(vec3(q.x, q.y - s + k, q.z - k));
}
float sGem(vec3 p) {
  p.xz = rot(PI * 0.25) * p.xz;
  p.y /= 1.3;
  return sdOcta(p, 0.6) - 0.09;
}

// 4: three capsules rising left to right, fused at the base: growth.
float sBars(vec3 p) {
  float d = 1e5;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float len = 0.42 + 0.36 * fi + 0.07 * sin(uTime * 1.4 + fi * 1.9);
    vec3 q = p - vec3((fi - 1.0) * 0.46, -0.62, 0.0);
    q.y -= clamp(q.y, 0.0, len);
    d = smin(d, length(q) - 0.2, 0.14);
  }
  return d;
}

// 5: a film reel: a thick rounded disc with five windows and a raised hub, slowly turning.
float sFilmReel(vec3 p) {
  vec2 d2 = vec2(length(p.xy) - 0.76, abs(p.z) - 0.07);
  float disc = min(max(d2.x, d2.y), 0.0) + length(max(d2, 0.0)) - 0.08;
  vec2 h2 = vec2(length(p.xy) - 0.17, abs(p.z) - 0.15);
  float hub = min(max(h2.x, h2.y), 0.0) + length(max(h2, 0.0)) - 0.04;
  float a = atan(p.y, p.x) - uTime * 0.35;
  float sector = 2.0 * PI / 5.0;
  a = mod(a + sector * 0.5, sector) - sector * 0.5;
  vec2 c = length(p.xy) * vec2(cos(a), sin(a));
  float win = length(c - vec2(0.47, 0.0)) - 0.19;
  float body = smin(disc, hub, 0.06);
  body = smax(body, -win, 0.05);
  return smax(body, -(length(p.xy) - 0.06), 0.03);
}

// 6: a rounded box twisted around its height; the twist breathes.
float sTwistBox(vec3 p) {
  p.xz = rot(p.y * 1.4 + 0.35 * sin(uTime * 0.6)) * p.xz;
  vec3 b = abs(p) - vec3(0.36, 0.6, 0.36);
  return (length(max(b, 0.0)) + min(max(b.x, max(b.y, b.z)), 0.0) - 0.16) * 0.7;
}

// 7: a coil spring, three and a half turns, that screws round over time.
float sCoil(vec3 p) {
  const float pitch = 0.38;
  float a = atan(p.z, p.x) + uTime * 0.8;
  float y = p.y - a * pitch / (2.0 * PI);
  y = mod(y + pitch * 0.5, pitch) - pitch * 0.5;
  float tube = length(vec2(length(p.xz) - 0.48, y)) - 0.12;
  float cap = abs(p.y) - 0.62;
  return smax(tube, cap, 0.1) * 0.8;
}

// 8: two linked rings at right angles.
float sLinks(vec3 p) {
  vec3 a = p - vec3(-0.3, 0.0, 0.0);
  vec3 b = (p - vec3(0.3, 0.0, 0.0)).xzy;
  return min(torus(a, 0.46, 0.13), torus(b, 0.46, 0.13));
}

// 9: a sphere with rings of waves travelling up it, like a voice.
float sVoice(vec3 p) {
  float wave = 0.055 * sin(11.0 * p.y - uTime * 3.2) * (1.0 - smoothstep(0.4, 0.85, abs(p.y)));
  return (length(p) - 0.76 - wave) * 0.75;
}

// 10: a figure-eight: two tilted loops fused where they cross.
float sInfinity(vec3 p) {
  vec3 a = p - vec3(-0.43, 0.0, 0.0);
  vec3 b = p - vec3(0.43, 0.0, 0.0);
  a.xz = rot(0.4) * a.xz;
  b.xz = rot(-0.4) * b.xz;
  return smin(torus(a, 0.4, 0.14), torus(b, 0.4, 0.14), 0.12);
}

float shape(float id, vec3 p) {
  if (id < 0.5) return sTwistRing(p);
  if (id < 1.5) return sPlay(p);
  if (id < 2.5) return sTrio(p);
  if (id < 3.5) return sGem(p);
  if (id < 4.5) return sBars(p);
  if (id < 5.5) return sFilmReel(p);
  if (id < 6.5) return sTwistBox(p);
  if (id < 7.5) return sCoil(p);
  if (id < 8.5) return sLinks(p);
  if (id < 9.5) return sVoice(p);
  return sInfinity(p);
}

float map(vec3 p) {
  p = uRot * p / uZoom;
  float d;
  if (uMix < 0.001) d = shape(uA, p);
  else if (uMix > 0.999) d = shape(uB, p);
  else d = mix(shape(uA, p), shape(uB, p), uMix);
  // A slow organic flow over every shape, a molten ripple while morphing, and a jiggle on fast scroll.
  float flow = sin(p.x * 4.0 + uTime * 1.1) * sin(p.y * 3.6 - uTime * 0.9) * sin(p.z * 4.2 + uTime * 0.7);
  float melt = sin(p.x * 7.0 + uTime * 2.3) * sin(p.y * 6.5 - uTime * 1.9) * sin(p.z * 7.0 + uTime * 2.1);
  d += flow * (0.012 + uWobble) + melt * uMolten;
  return d * uZoom * 0.85;
}

vec3 calcNormal(vec3 p) {
  const vec2 e = vec2(1.0, -1.0) * 0.0015;
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}

// The studio the chrome reflects. r is a world direction; the camera looks down -z.
vec3 studio(vec3 r) {
  vec3 col = mix(vec3(0.012), vec3(0.05, 0.05, 0.055), smoothstep(-0.3, 0.9, r.y));
  // Large soft key light, above and behind the camera.
  col += vec3(2.4) * smoothstep(0.7, 0.96, dot(r, normalize(vec3(-0.35, 0.75, 0.55))));
  // Two tall strip lights at the sides.
  float az = atan(r.x, r.z);
  float tall = smoothstep(-0.55, -0.1, r.y) * (1.0 - smoothstep(0.7, 0.95, r.y));
  col += vec3(1.7) * exp(-pow((az - 1.25) / 0.07, 2.0)) * tall;
  col += vec3(1.1) * exp(-pow((az + 1.6) / 0.05, 2.0)) * tall;
  // A broad, faint fill behind the camera, so faces turned to the viewer are never flat black.
  col += vec3(0.32) * smoothstep(0.55, 1.0, dot(r, normalize(vec3(0.15, 0.3, 1.0))));
  // Bright band behind the object: crisp rims on the silhouette.
  col += vec3(0.9) * smoothstep(0.1, 0.8, -r.z) * smoothstep(-0.2, 0.4, r.y) * (1.0 - smoothstep(0.55, 0.9, r.y));
  // Warm accent light low on the right, in the site's orange.
  col += vec3(1.0, 0.36, 0.12) * 1.5 * smoothstep(0.55, 0.95, dot(r, normalize(vec3(0.85, -0.35, 0.4))));
  // A thin horizon line.
  col += vec3(0.35) * exp(-abs(r.y + 0.06) * 45.0);
  return col;
}

vec3 shade(vec3 p, vec3 rd) {
  vec3 n = calcNormal(p);
  vec3 r = reflect(rd, n);
  float fres = pow(1.0 - max(dot(n, -rd), 0.0), 4.0);
  vec3 col = studio(r) * (0.72 + 0.28 * fres);
  // Tight specular glints from the key light.
  col += vec3(1.6) * pow(max(dot(r, normalize(vec3(-0.35, 0.75, 0.55))), 0.0), 90.0);
  // Cheap ambient occlusion: darken creases.
  float occ = clamp(map(p + n * 0.08) / 0.08, 0.0, 1.0);
  col *= 0.45 + 0.55 * occ;
  return col;
}

void main() {
  vec2 uv = vUv;
  vec3 ro = vec3(0.0, 0.0, 3.4);
  vec3 rd = normalize(vec3(uv, -2.05));
  // Only march inside the bounding sphere.
  float R = 1.42 * uZoom;
  float b = dot(ro, rd);
  float h = b * b - (dot(ro, ro) - R * R);
  if (h < 0.0) { gl_FragColor = vec4(0.0); return; }
  h = sqrt(h);
  float t = -b - h;
  float tMax = -b + h;
  float px = 2.0 / (uRes.y * 2.05); // world size of a pixel, per unit of distance
  float dMin = 1e5;
  float tMin = t;
  bool hit = false;
  for (int i = 0; i < 80; i++) {
    float d = map(ro + rd * t);
    if (d < dMin) { dMin = d; tMin = t; }
    if (d < 0.0012) { hit = true; break; }
    t += d;
    if (t > tMax) break;
  }
  // Soft edge: pixels that pass close to the surface get partial cover (anti-aliasing).
  float a = hit ? 1.0 : 1.0 - smoothstep(0.0, px * tMin * 1.6, dMin);
  if (a <= 0.0) { gl_FragColor = vec4(0.0); return; }
  vec3 col = shade(ro + rd * (hit ? t : tMin), rd);
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14); // filmic curve
  col = pow(clamp(col, 0.0, 1.0), vec3(0.4545));
  gl_FragColor = vec4(col * a, a);
}`;
