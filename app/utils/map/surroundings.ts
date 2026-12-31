import { BackSide, DirectionalLight, Fog, Group, HemisphereLight, MathUtils, Mesh, ShaderMaterial, SphereGeometry, type Scene, type Vector3 } from 'three';
import { getDarkness, toColor } from './light';
import { createSea } from './sea';
import type { SceneLook } from './types';

/** Some maps are only made to be seen from the road, a visitor wants to see more */
const MIN_VIEW_DISTANCE = 700;
const MAX_VIEW_DISTANCE = 1800;
const FOG_START = 0.35;

const NIGHT_LIGHT = 0.45;

/** Always around the camera and behind everything else */
const SKY_VERTEX = /* glsl */ `
  varying vec3 vDirection;

  void main() {
    vDirection = position;
    vec4 view = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
    gl_Position = vec4(view.xy, view.w * 0.99999, view.w);
  }
`;

const SKY_FRAGMENT = /* glsl */ `
  uniform vec3 top;
  uniform vec3 bottom;
  varying vec3 vDirection;

  void main() {
    gl_FragColor = vec4(mix(bottom, top, smoothstep(0.0, 0.55, normalize(vDirection).y)), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** Sky, fog, light and the sea of the game */
export function createSurroundings(scene: Scene, look: SceneLook, origin: Vector3) {
  const top = toColor(look.skyTop);
  const bottom = toColor(look.skyBottom);
  const viewDistance = MathUtils.clamp(look.farClip, MIN_VIEW_DISTANCE, MAX_VIEW_DISTANCE);

  const darkness = getDarkness(look.hour);

  const sky = new Mesh(
    new SphereGeometry(1, 32, 16),
    new ShaderMaterial({ uniforms: { top: { value: top }, bottom: { value: bottom } }, vertexShader: SKY_VERTEX, fragmentShader: SKY_FRAGMENT, side: BackSide, depthWrite: false }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -10;

  const sea = createSea(look, viewDistance, darkness, -origin.z);

  const brightness = MathUtils.lerp(1, NIGHT_LIGHT, darkness);
  const sun = new DirectionalLight('#ffffff', 1.6 * brightness);
  sun.position.set(0.5, 1, 0.3);

  const group = new Group().add(sky, sea.mesh, sun, new HemisphereLight('#ffffff', '#8a8a8a', 2 * brightness));
  scene.add(group);
  scene.fog = new Fog(bottom, Math.max(look.fogStart, viewDistance * FOG_START), viewDistance);

  return {
    viewDistance,
    sea,

    dispose() {
      scene.remove(group);
      sky.geometry.dispose();
      sky.material.dispose();
      sea.dispose();
    },
  };
}
