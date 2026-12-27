import { Box3, Mesh, type Material, type Object3D } from 'three';
import { getMaterials } from './build';

/** In seconds */
export const SWEEP_DURATION = 1.1;
/** Compared to the length of the model */
const GLOW_WIDTH = 0.018;
/** Far behind every model */
const NOWHERE = 1e6;

/** Lets a model be cut at an edge that glows. Always part of the materials, as adding it later would freeze the scene for a moment. */
export function createCut(model: Object3D) {
  const uniforms = { cutEdge: { value: NOWHERE }, cutSide: { value: 1 }, cutGlow: { value: 1 } };

  const addCut: Material['onBeforeCompile'] = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vCutPosition;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvCutPosition = (modelMatrix * vec4(transformed, 1.0)).z;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${CUT_UNIFORMS}`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif ((cutEdge - vCutPosition) * cutSide < 0.0) discard;')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb += CUT_COLOR * exp(-abs(cutEdge - vCutPosition) / cutGlow);');
  };

  model.traverse((object) => {
    if (object instanceof Mesh) for (const material of getMaterials(object)) material.onBeforeCompile = addCut;
  });

  return {
    /** Only shows what is in front of the edge, or behind it */
    move(edge: number, glow: number, isBehind = false) {
      uniforms.cutEdge.value = edge;
      uniforms.cutGlow.value = glow;
      uniforms.cutSide.value = isBehind ? -1 : 1;
    },

    remove() {
      uniforms.cutEdge.value = NOWHERE;
      uniforms.cutSide.value = 1;
    },
  };
}

type Cut = ReturnType<typeof createCut>;
type CutModel = { object: Object3D; cut: Cut };

const CUT_UNIFORMS = /* glsl */ `
  uniform float cutEdge;
  uniform float cutSide;
  uniform float cutGlow;
  varying float vCutPosition;
  const vec3 CUT_COLOR = vec3(1.6, 2.0, 3.2);
`;

export const ease = (progress: number) => progress * progress * (3 - 2 * progress);

/** Lets a model appear from the front to the back, the previous one disappears at the same time */
export function createSweep(next: CutModel, previous?: CutModel) {
  const box = new Box3().setFromObject(next.object);
  if (previous) box.union(new Box3().setFromObject(previous.object));

  const length = box.max.z - box.min.z;
  const glow = Math.max(length * GLOW_WIDTH, 0.001);
  // Starts and ends where the glow is not visible anymore
  const margin = glow * 6;
  let time = 0;

  /** Returns the progress from 0 to 1 */
  const advance = (seconds: number) => {
    time += seconds;
    const progress = Math.min(time / SWEEP_DURATION, 1);
    const edge = box.min.z - margin + (length + margin * 2) * ease(progress);

    previous?.cut.move(edge, glow, true);
    next.cut.move(edge, glow);

    return progress;
  };
  advance(0);

  return { advance };
}
