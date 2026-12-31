import { BackSide, Mesh, ShaderMaterial, SphereGeometry } from 'three';
import { NOISE_FRAGMENT, SUN_DIRECTION } from './shaders';
import type { SceneryUniforms } from './uniforms';

/** Always around the camera and behind everything else */
const VERTEX_SHADER = /* glsl */ `
  varying vec3 vDirection;

  void main() {
    vDirection = position;
    vec4 view = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
    gl_Position = vec4(view.xy, view.w * 0.99999, view.w);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform float sceneryAmount;
  uniform float sceneryDarkness;
  uniform vec3 sunDirection;
  uniform vec3 hazeColor;
  uniform vec3 skyColor;
  uniform vec3 zenithColor;
  uniform vec3 nightHaze;
  uniform vec3 nightGlow;
  uniform float clouds;
  uniform float hills;
  uniform float skyline;
  varying vec3 vDirection;
  ${NOISE_FRAGMENT}

  /** Buildings all around the vehicle */
  const float BUILDINGS = 190.0;

  float getClouds(vec2 point) {
    float shape = getNoise(point) * 0.5 + getNoise(point * 2.1 + 7.0) * 0.27 + getNoise(point * 4.3 + 3.0) * 0.15 + getNoise(point * 8.9) * 0.08;
    return smoothstep(0.52, 0.8, shape);
  }

  vec3 getSky(vec3 direction, float height) {
    vec3 day = mix(hazeColor, skyColor, smoothstep(0.0, 0.28, height));
    day = mix(day, zenithColor, smoothstep(0.15, 0.9, height));
    // Further away the closer they are to the horizon
    float cover = getClouds(direction.xz / (height + 0.16) * 1.3) * smoothstep(0.05, 0.25, height);
    day = mix(day, mix(vec3(1.0), hazeColor, 0.35), cover * clouds);

    float sun = max(dot(direction, sunDirection), 0.0);
    day += vec3(1.0, 0.75, 0.4) * (pow(sun, 8.0) * 0.35 + pow(sun, 1500.0) * 4.0);

    // The lights of the city shine into the smog
    vec3 night = mix(nightGlow, vec3(0.009, 0.009, 0.022), smoothstep(0.0, 0.3, height));
    night = mix(night, vec3(0.002, 0.003, 0.009), smoothstep(0.2, 0.9, height));
    vec2 star = direction.xz / (height + 0.3) * 90.0;
    night += step(0.985, getRandom(floor(star))) * (1.0 - smoothstep(0.1, 0.35, length(fract(star) - 0.5))) * 0.35 * smoothstep(0.15, 0.5, height);

    return mix(day, night, sceneryDarkness);
  }

  /** Behind everything else, hardly more than a shape in the smog */
  vec3 addHills(vec3 color, vec2 around, float height) {
    float top = (0.015 + 0.1 * pow(getNoise(around * 2.3 + 11.0), 1.6) + 0.018 * getNoise(around * 9.0) + 0.004 * getNoise(around * 45.0)) * hills;
    vec3 shade = mix(mix(hazeColor, hazeColor * 0.35, 0.5), nightHaze * 1.1, sceneryDarkness);

    return mix(color, shade, 1.0 - smoothstep(top - 0.001, top + 0.001, height));
  }

  /** The towers stand together, with low houses in between */
  vec3 addBuildings(vec3 color, vec3 direction, vec2 around, float layer) {
    float position = (atan(around.y, around.x) / 6.28319 + 0.5) * BUILDINGS + layer * 0.5;
    float building = mod(floor(position), BUILDINGS) + layer * 300.0;
    // Every building has a flat front, its roof would be bent otherwise
    float angle = ((floor(position) + 0.5 - layer * 0.5) / BUILDINGS - 0.5) * 6.28319;
    vec2 center = vec2(cos(angle), sin(angle));
    float height = max(direction.y, 0.0) / dot(direction.xz, center);

    float downtown = smoothstep(0.5, 0.75, getNoise(center * 1.7 + 4.0));
    float size = getRandom(vec2(building, 3.0));
    float top = 0.008 + 0.018 * size + downtown * 0.15 * size * size;

    float side = fract(position);
    float width = 0.36 + 0.14 * getRandom(vec2(building, 5.0));
    float shape = (1.0 - smoothstep(width - 0.02, width, abs(side - 0.5))) * (1.0 - smoothstep(top - 0.0008, top + 0.0008, height));

    vec2 grid = vec2(side * 9.0, height * 260.0);
    vec2 pane = abs(fract(grid) - 0.5);
    float isPane = step(pane.x, 0.32) * step(pane.y, 0.3);
    float isLit = step(0.62, getRandom(floor(grid) + building * 7.0));

    vec3 day = mix(hazeColor, vec3(0.3, 0.27, 0.26) * (0.7 + 0.6 * getRandom(vec2(building, 9.0))), 0.34 + layer * 0.16);
    day *= 1.0 - isPane * 0.1;
    // The smog is thicker close to the ground
    day = mix(hazeColor, day, smoothstep(-0.01, 0.05, height) * 0.7 + 0.3);
    vec3 night = vec3(0.011, 0.009, 0.013) + isPane * isLit * vec3(0.5, 0.32, 0.13) * (0.3 + 0.5 * getRandom(floor(grid) + 2.0));

    return mix(color, mix(day, night, sceneryDarkness), shape);
  }

  void main() {
    vec3 direction = normalize(vDirection);
    float height = max(direction.y, 0.0);
    vec2 around = normalize(direction.xz + 0.00001);

    vec3 color = getSky(direction, height);
    color = addHills(color, around, height);

    if (skyline > 0.0) {
      color = addBuildings(color, direction, around, 0.0);
      color = addBuildings(color, direction, around, 1.0);
    }

    // Below the horizon, where the ground ends
    color = mix(color, mix(hazeColor, nightHaze, sceneryDarkness), 1.0 - smoothstep(-0.004, 0.004, direction.y));

    gl_FragColor = vec4(color, sceneryAmount);
    #include <colorspace_fragment>
  }
`;

/** A sunny day, or the night once the lights of the vehicle are on */
export function createSky(uniforms: SceneryUniforms) {
  const material = new ShaderMaterial({
    uniforms: { ...uniforms, sunDirection: { value: SUN_DIRECTION } },
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    side: BackSide,
    transparent: true,
    depthWrite: false,
  });
  const sky = new Mesh(new SphereGeometry(1, 32, 16), material);

  sky.frustumCulled = false;
  sky.renderOrder = -10;

  return sky;
}
