import type { Material } from 'three';
import type { MapLamps } from './lamps';

/** Almost solid, which nobody can see. It tells the glow where a vehicle is, white paint would shine like a lamp otherwise. */
export const VEHICLE_ALPHA = 0.98;

/** Lets a vehicle look like in the game: bright from above, dark at the sides and with clear colors */
export function applyVehicleLight(material: Material, lamps: MapLamps, maxAlpha: { value: number }) {
  lamps.apply(material);
  const applyLamps = material.onBeforeCompile;

  material.onBeforeCompile = (shader, renderer) => {
    applyLamps.call(material, shader, renderer);
    shader.uniforms.maxAlpha = maxAlpha;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float maxAlpha;')
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a = min(gl_FragColor.a, maxAlpha);')
      .replace('#include <lights_fragment_maps>', SOFT_LIGHT_FRAGMENT)
      .replace('#include <opaque_fragment>', `${HAZE_FRAGMENT}\n#include <opaque_fragment>`);
  };
}

/**
 * The light from all sides would make a vehicle flat, so only a part of it is used.
 * A blue sky would also turn black tyres and red paint blue, so what comes from the surroundings has less color.
 */
const SOFT_LIGHT_FRAGMENT = /* glsl */ `
  const vec3 LUMINANCE = vec3(0.2126, 0.7152, 0.0722);
  vec3 softLight = irradiance;
  #include <lights_fragment_maps>
  irradiance = softLight * 0.35 + vec3(dot(irradiance - softLight, LUMINANCE)) * 0.5;
  radiance = mix(vec3(dot(radiance, LUMINANCE)), radiance, 0.4);
  clearcoatRadiance = mix(vec3(dot(clearcoatRadiance, LUMINANCE)), clearcoatRadiance, 0.4);
`;

/** Every surface reflects a bit of white light, which looks like haze on dark colors. The tone mapping of the model pages removes it in the same way. */
const HAZE_FRAGMENT = /* glsl */ `
  float haze = min(outgoingLight.r, min(outgoingLight.g, outgoingLight.b));
  outgoingLight -= haze < 0.08 ? haze - 6.25 * haze * haze : 0.04;
`;
