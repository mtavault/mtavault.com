import { Frustum, Group, MathUtils, Sphere, SRGBColorSpace, Color, Vector3, type Material, type Matrix4 } from 'three';
import type { DffLight } from '../model/dff';
import { createGlows, type Light } from '../model/light-effects';

/** Only the closest lamps light up what is around them, as every pixel has to look at all of them */
const MAX_LAMPS = 24;
const MAX_LAMPS_PHONE = 8;
/** Meters from the camera */
const MAX_DISTANCE = 300;
/** The last part of this distance is used to fade out, a lamp would suddenly turn off otherwise */
const FADE_SHARE = 0.3;

/** Many street lamps only have a size, their light would not reach the ground */
const RANGE_PER_SIZE = 6;
const MIN_RANGE = 6;
const MAX_RANGE = 28;

const BRIGHTNESS = 1.3;
/** Lamps inside of a building are tiny */
const MIN_SIZE = 0.4;

/** Red lights on roofs and pipes are only there to be seen */
const WARNING_BRIGHTNESS = 0.25;
const WARNING_RANGE = 9;
const WARNING_SIZE = 0.8;
/** Green and blue compared to red, from 0 to 255 */
const MAX_WARNING_SHARE = 0.35;

/** Far more than any real map has */
const MAX_LIGHTS = 3000;

type MapLight = Light & { brightness: number };

export type MapLamps = ReturnType<typeof createLamps>;

/** The light sources that are stored in the models, like the ones of street lamps */
export function createLamps(maxDistance: number, isPhone: boolean) {
  const count = isPhone ? MAX_LAMPS_PHONE : MAX_LAMPS;
  const uniforms = {
    lampCount: { value: 0 },
    /** The range comes last */
    lampPlaces: { value: new Float32Array(count * 4) },
    lampColors: { value: new Float32Array(count * 3) },
  };
  const group = new Group();
  const lights: MapLight[] = [];
  let glows: ReturnType<typeof createGlows> | undefined;
  let hasNew = false;
  let isOn = false;

  const removeGlows = () => {
    if (!glows) return;

    group.remove(glows);
    glows.geometry.dispose();
    glows.material.dispose();
    glows = undefined;
  };

  /** All in one, so it is only created again before the next picture */
  const updateGlows = () => {
    if (!hasNew) return;

    hasNew = false;
    removeGlows();
    glows = createGlows(lights, maxDistance);
    group.add(glows);
  };

  /** What is behind the camera doesn't matter */
  const findClosest = (frustum: Frustum, camera: Vector3) =>
    lights
      .map((light) => ({ light, distance: light.position.distanceTo(camera) }))
      .filter(({ light, distance }) => distance < MAX_DISTANCE && frustum.intersectsSphere(new Sphere(light.position, light.range)))
      .sort((a, b) => a.distance - b.distance);

  return {
    group,

    add(stored: DffLight[], places: Matrix4[]) {
      for (const place of places) {
        if (lights.length + stored.length > MAX_LIGHTS) return;

        lights.push(...stored.map((light) => toLight(light, place)));
      }

      hasNew = true;
    },

    get isEmpty() {
      return !lights.length;
    },

    toggle(value: boolean) {
      isOn = value;
      group.visible = value;
    },

    update(frustum: Frustum, camera: Vector3) {
      uniforms.lampCount.value = 0;
      if (!isOn || !lights.length) return;

      updateGlows();
      const closest = findClosest(frustum, camera);
      const end = closest[count]?.distance ?? MAX_DISTANCE;

      for (const [index, { light, distance }] of closest.slice(0, count).entries()) {
        const strength = MathUtils.clamp((end - distance) / (end * FADE_SHARE), 0, 1) * light.brightness;
        light.position.toArray(uniforms.lampPlaces.value, index * 4);
        uniforms.lampPlaces.value[index * 4 + 3] = light.range;
        light.color
          .clone()
          .multiplyScalar(strength)
          .toArray(uniforms.lampColors.value, index * 3);
        uniforms.lampCount.value++;
      }
    },

    /** Lets a material receive the light, which works with and without baked light */
    apply(material: Material) {
      material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vLampPlace;')
          .replace('#include <project_vertex>', '#include <project_vertex>\nvLampPlace = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `#include <common>\n#define MAX_LAMPS ${count}\n${LAMP_FRAGMENT}`)
          // Before the baked light, which is almost black at night
          .replace('#include <map_fragment>', '#include <map_fragment>\nvec3 lampSurface = diffuseColor.rgb;')
          .replace('#include <opaque_fragment>', 'outgoingLight += lampSurface * getLampLight();\n#include <opaque_fragment>');
      };
    },

    dispose: removeGlows,
  };
}

const LAMP_FRAGMENT = /* glsl */ `
  varying vec3 vLampPlace;
  uniform int lampCount;
  uniform vec4 lampPlaces[MAX_LAMPS];
  uniform vec3 lampColors[MAX_LAMPS];

  vec3 getLampLight() {
    // Many models have no normals
    vec3 normal = normalize(cross(dFdx(vLampPlace), dFdy(vLampPlace)));
    vec3 light = vec3(0.0);

    for (int i = 0; i < MAX_LAMPS; i++) {
      if (i >= lampCount) break;

      vec3 way = lampPlaces[i].xyz - vLampPlace;
      float space = length(way);
      float reach = max(1.0 - space / lampPlaces[i].w, 0.0);
      // Never completely dark, light also comes back from everything around
      float angle = 0.2 + 0.8 * max(dot(normal, way / max(space, 0.001)), 0.0);
      light += lampColors[i] * reach * reach * angle;
    }

    return light;
  }
`;

const isWarning = ([red, green, blue]: DffLight['color']) => Math.max(green, blue) < red * MAX_WARNING_SHARE;

function toLight({ position, color, size, range }: DffLight, place: Matrix4): MapLight {
  const maxRange = isWarning(color) ? WARNING_RANGE : MAX_RANGE;

  return {
    position: new Vector3(...position).applyMatrix4(place),
    color: new Color().setRGB(color[0] / 255, color[1] / 255, color[2] / 255, SRGBColorSpace),
    // The game doesn't enlarge the glow together with the object
    size: isWarning(color) ? Math.min(size, WARNING_SIZE) : size,
    range: MathUtils.clamp(Math.max(range, size * RANGE_PER_SIZE), MIN_RANGE, maxRange),
    brightness: isWarning(color) ? WARNING_BRIGHTNESS : MathUtils.clamp(size, MIN_SIZE, 1) * BRIGHTNESS,
  };
}
