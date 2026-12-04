import * as THREE from 'three';

/**
 * Neutral polished silver with a "thick liquid" flow.
 *
 * Slow, swollen waves travel along each strand (in the direction its control points were
 * authored), the way viscous liquid moves through a pipe: the surface swells and narrows
 * as each wave passes. Displacement is proportional to the local thickness, so thin rims
 * barely ripple and heavy sections swell more, and it fades out where strands fuse, so
 * the joins and openings stay seamless. Normals are tilted by the wave's slope so the
 * reflections ride the waves.
 */

export interface ChromeUniforms {
  uTime: { value: number };
  /** Wave height as a fraction of the local radius. */
  uAmp: { value: number };
  /** Cursor position in the sculpture's local frame units. */
  uHoverPos: { value: THREE.Vector2 };
  /** 0 = no pointer nearby, 1 = pointer over the canvas (eased in and out). */
  uHover: { value: number };
}

const HEADER = /* glsl */ `
attribute float aFlow;
attribute float aRadius;
attribute float aFlowWeight;
attribute vec3 aTangent;
uniform float uTime;
uniform float uAmp;
uniform vec2 uHoverPos;
uniform float uHover;

// Two long waves moving the same way at different speeds: never quite repeats.
// Wavelengths are in frame units (1 = viewport height): ~0.29 and ~0.7.
const float K1 = 22.0;
const float K2 = 9.0;
const float W1 = 0.9;
const float W2 = 0.45;

float flowWave(float s) {
  return sin(s * K1 - uTime * W1) * 0.62 + sin(s * K2 - uTime * W2 + 1.3) * 0.38;
}
float flowSlope(float s) {
  return cos(s * K1 - uTime * W1) * 0.62 * K1 + cos(s * K2 - uTime * W2 + 1.3) * 0.38 * K2;
}
`;

export function createChromeMaterial() {
  const uniforms: ChromeUniforms = {
    uTime: { value: 0 },
    uAmp: { value: 0.26 },
    uHoverPos: { value: new THREE.Vector2(99, 99) },
    uHover: { value: 0 },
  };

  const material = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    metalness: 1,
    roughness: 0.12,
    envMapIntensity: 1,
  });

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${HEADER}`)
      .replace(
        '#include <beginnormal_vertex>',
        /* glsl */ `
        // Thickness-aware height, capped so the heaviest sections swell without over-tilting.
        float flowAmp = uAmp * min(aRadius, 0.08) * aFlowWeight;
        float flowH = flowAmp * flowWave(aFlow);
        float flowD = flowAmp * flowSlope(aFlow);
        // Strand direction projected onto the surface.
        vec3 flowT = aTangent - normal * dot(aTangent, normal);
        float flowTl = length(flowT);
        flowT = flowTl > 1e-4 ? flowT / flowTl : vec3(0.0);
        // Cursor bulge: a soft Gaussian swell with a ripple that travels outward.
        vec2 hm = position.xy - uHoverPos;
        float hd = length(hm);
        float hg = exp(-(hd * hd) / 0.0144);
        float hAmp = uHover * 0.035; // absolute bulge height in frame units
        float hH = hAmp * hg * (1.0 + 0.25 * sin(hd * 38.0 - uTime * 5.0));
        vec3 hGrad = vec3(hm * (-2.0 / 0.0144) * hAmp * hg, 0.0);
        vec3 objectNormal = normalize(normal - flowD * flowT - hGrad);
        #ifdef USE_TANGENT
          vec3 objectTangent = vec3(tangent.xyz);
        #endif`,
      )
      .replace('#include <begin_vertex>', 'vec3 transformed = position + normal * (flowH + hH);');
  };
  material.customProgramCacheKey = () => 'ayybee-chrome-flow-v1';

  return { material, uniforms };
}
