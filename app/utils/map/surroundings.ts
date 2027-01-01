import { BackSide, Color, DirectionalLight, Fog, Group, HemisphereLight, MathUtils, Mesh, ShaderMaterial, SphereGeometry, type Scene, type Vector3 } from 'three';
import './fog';
import { getDarkness, toSkyColor } from './light';
import { createSea } from './sea';
import type { SceneLook } from './types';

/** Meters. The fog of the game can be closer, like in maps that are only made to be seen from the road. */
const MIN_CLEAR_DISTANCE = 700;
const MIN_VIEW_DISTANCE = 50;
const MAX_VIEW_DISTANCE = 1800;
/** Share of the distance that stays clear without the fog of the game, the end of the view would be a hard edge otherwise */
const CLEAR_SHARE = 0.35;
/** The fog can't be as far away as where it ends */
const MAX_FOG_START = 0.95;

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

const getViewDistance = ({ farClip }: SceneLook, hasFog: boolean) => MathUtils.clamp(farClip, hasFog ? MIN_VIEW_DISTANCE : MIN_CLEAR_DISTANCE, MAX_VIEW_DISTANCE);

/** Negative if there already is fog right in front of the camera */
const getFogStart = ({ fogStart }: SceneLook, viewDistance: number, hasFog: boolean) => (hasFog ? Math.min(fogStart, viewDistance * MAX_FOG_START) : Math.max(fogStart, viewDistance * CLEAR_SHARE));

/** Sky, fog, light and the sea of the game. The first look is the one at the start, scripts can change it to another one. */
export function createSurroundings(scene: Scene, looks: [SceneLook, ...SceneLook[]], origin: Vector3) {
  const top = new Color();
  const bottom = new Color();
  const maxViewDistance = Math.max(...looks.map((look) => getViewDistance(look, false)));
  let viewDistance = 0;
  let current = looks[0];
  let hasFog = true;
  let exposure = 1;

  const sky = new Mesh(
    new SphereGeometry(1, 32, 16),
    new ShaderMaterial({ uniforms: { top: { value: top }, bottom: { value: bottom } }, vertexShader: SKY_VERTEX, fragmentShader: SKY_FRAGMENT, side: BackSide, depthWrite: false }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -10;

  const sea = createSea(maxViewDistance, -origin.z);

  const sun = new DirectionalLight('#ffffff');
  sun.position.set(0.5, 1, 0.3);
  const daylight = new HemisphereLight('#ffffff', '#8a8a8a');

  const group = new Group().add(sky, sea.mesh, sun, daylight);
  const fog = new Fog(bottom);
  scene.add(group);
  scene.fog = fog;

  const update = () => {
    const darkness = getDarkness(current.hour);
    const brightness = MathUtils.lerp(1, NIGHT_LIGHT, darkness);
    viewDistance = getViewDistance(current, hasFog);

    top.copy(toSkyColor(current.skyTop, current.hour));
    bottom.copy(toSkyColor(current.skyBottom, current.hour));
    sun.intensity = 1.6 * brightness;
    daylight.intensity = 2 * brightness;
    // Everything else gets brighter on its own, the fog has to match the sky
    fog.color.copy(bottom).multiplyScalar(exposure);
    fog.near = getFogStart(current, viewDistance, hasFog);
    fog.far = viewDistance;
    sea.setLook(current, darkness);
  };
  update();

  return {
    maxViewDistance,
    getViewDistance: () => viewDistance,
    sea,

    setLook(look: SceneLook) {
      current = look;
      update();
    },

    /** Without the fog of the game, more of the map can be seen */
    setFog(isOn: boolean) {
      hasFog = isOn;
      update();
    },

    setExposure(value: number) {
      exposure = value;
      update();
    },

    dispose() {
      scene.remove(group);
      sky.geometry.dispose();
      sky.material.dispose();
      sea.dispose();
    },
  };
}
