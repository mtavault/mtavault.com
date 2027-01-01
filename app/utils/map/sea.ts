import { MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, type DataTexture, type Vector3 } from 'three';
import { toColor, toSkyColor } from './light';
import type { SceneLook } from './types';

/** Meters */
const TILE_SIZE = 32;
/** Tiles per second */
const DRIFT_SPEED = 0.03;

/** Endless water at the height of the sea. It has a single color until it gets the texture of the game. */
export function createSea(viewDistance: number, height: number) {
  const size = viewDistance * 2.5;
  const uniforms = { drift: { value: 0 }, averageLight: { value: 1 } };
  const material = new MeshBasicMaterial();
  const mesh = new Mesh(new PlaneGeometry(size, size), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = height;

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float drift;\nuniform float averageLight;')
      .replace('#include <map_fragment>', WAVES_FRAGMENT);
  };

  return {
    mesh,

    /** From far above, only the fog is left */
    isInSight: (camera: Vector3) => camera.y > height && camera.y - height < viewDistance,

    /** At night, mostly the sky is seen in it */
    setLook({ water, skyBottom, hour }: SceneLook, darkness: number) {
      material.color.copy(toColor(water)).lerp(toSkyColor(skyBottom, hour), MathUtils.lerp(0.35, 0.85, darkness));
    },

    setTexture(texture: DataTexture) {
      texture.repeat.setScalar(size / TILE_SIZE);
      uniforms.averageLight.value = getAverageLight(texture);
      material.map = texture;
      material.needsUpdate = true;
    },

    /** Always around the camera, but the waves stay where they are */
    update(camera: Vector3, time: number) {
      mesh.position.x = camera.x;
      mesh.position.z = camera.z;
      material.map?.offset.set(camera.x / TILE_SIZE, -camera.z / TILE_SIZE);
      uniforms.drift.value = (time / 1000) * DRIFT_SPEED;
    },

    dispose() {
      mesh.geometry.dispose();
      material.map?.dispose();
      material.dispose();
    },
  };
}

/** Two layers in different sizes and directions, a single one would look like tiles. They only change how bright the color is. */
const WAVES_FRAGMENT = /* glsl */ `
  #ifdef USE_MAP
    vec2 crossing = mat2(0.8, 0.6, -0.6, 0.8) * vMapUv * 0.37;
    float waves = texture2D(map, vMapUv + vec2(drift, drift * 0.6)).g + texture2D(map, crossing - vec2(drift * 0.5, drift * 0.2)).g;
    diffuseColor.rgb *= waves * 0.5 / averageLight;
  #endif
`;

/** Without it, the texture would make the water darker than the weather wants it to be */
function getAverageLight({ image }: DataTexture) {
  const pixels = image.data as Uint8Array;
  let total = 0;
  for (let i = 1; i < pixels.length; i += 4) total += MathUtils.clamp(pixels[i]! / 255, 0.01, 1) ** 2.2;

  return total / (pixels.length / 4);
}
