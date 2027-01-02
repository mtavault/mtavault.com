import { Vector3 } from 'three';
import type { Scenery } from './types';

/** Where the sun comes from, so that the shadow falls to the side and stays visible from the front */
export const SUN_DIRECTION = new Vector3(0.55, 1, -0.5).normalize();

/** Nothing further away than this is visible */
export const SCENERY_RADIUS = 170;

/** There would be a thin gap between the copies otherwise */
const OVERLAP = 0.02;

const format = (value: number) => value.toFixed(3);

export const NOISE_FRAGMENT = /* glsl */ `
  float getRandom(vec2 cell) {
    vec3 seed = fract(vec3(cell.xyx) * 0.1031);
    seed += dot(seed, seed.yzx + 33.33);
    return fract((seed.x + seed.y) * seed.z);
  }

  float getNoise(vec2 point) {
    vec2 cell = floor(point);
    vec2 part = fract(point);
    part = part * part * (3.0 - 2.0 * part);

    return mix(
      mix(getRandom(cell), getRandom(cell + vec2(1.0, 0.0)), part.x),
      mix(getRandom(cell + vec2(0.0, 1.0)), getRandom(cell + vec2(1.0, 1.0)), part.x),
      part.y
    );
  }
`;

/** Puts the copies of the scenery behind each other and moves them */
const createPlaceVertex = ({ lane, length }: Scenery) => /* glsl */ `
  uniform float sceneryTravel;
  varying vec3 vPlace;
  varying vec3 vWorld;
  varying float vAlong;

  void setPlace() {
    vAlong = -position.z;
    vPlace = position + vec3(${format(-lane)}, 0.0, sceneryTravel + float(gl_InstanceID - 1) * ${format(length)});
    vWorld = (modelMatrix * vec4(vPlace, 1.0)).xyz;
  }
`;

const createFadeFragment = ({ length }: Scenery) => /* glsl */ `
  uniform vec3 sceneryCenter;
  uniform float sceneryAmount;
  uniform float sceneryDarkness;
  uniform float hazeStart;
  varying vec3 vPlace;
  varying vec3 vWorld;
  varying float vAlong;

  /** Objects between the camera and the vehicle would cover it, only the ground stays */
  float getFrontFade() {
    vec3 view = cameraPosition - sceneryCenter;
    vec2 position = vWorld.xz - sceneryCenter.xz;
    // From 0 next to the vehicle to 1 next to the camera
    float progress = dot(position, view.xz) / max(dot(view, view), 0.0001);

    return max(1.0 - smoothstep(0.3, 0.45, progress), 1.0 - smoothstep(0.3, 0.6, vPlace.y));
  }

  /** The scenery appears around the vehicle and grows from there */
  float getReveal() {
    float radius = sceneryAmount * ${format(SCENERY_RADIUS * 1.15)};
    return sceneryAmount == 1.0 ? 1.0 : 1.0 - smoothstep(radius * 0.8, radius, length(vPlace.xz));
  }

  /** The next copy continues there */
  bool isOutside() {
    return vAlong < ${format(-OVERLAP)} || vAlong > ${format(length + OVERLAP)};
  }

  float getHaze() {
    float distance = length(vPlace.xz);
    return mix(smoothstep(hazeStart, ${format(SCENERY_RADIUS)}, distance) * 0.96, smoothstep(25.0, 130.0, distance), sceneryDarkness);
  }
`;

export const createVertexShader = (scenery: Scenery) => /* glsl */ `
  attribute vec3 dayLight;
  attribute vec3 nightLight;
  attribute float strength;
  attribute float period;
  uniform float sceneryDarkness;
  varying vec3 vDayLight;
  varying vec3 vNightLight;
  varying float vStrength;
  varying vec2 vUv;
  ${createPlaceVertex(scenery)}

  void main() {
    setPlace();
    vDayLight = dayLight;
    vNightLight = nightLight;
    vStrength = strength;
    vUv = uv;
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);

    // Behind the camera, some models are only there during the day or at night
    if (period * (sceneryDarkness - 0.5) < 0.0) gl_Position = vec4(0.0, 0.0, -2.0, 1.0);
  }
`;

/** The game has no real lights here either, both the light of the day and of the night are baked into the models */
export const createFragmentShader = (scenery: Scenery) => /* glsl */ `
  uniform sampler2D map;
  uniform float sceneryTravel;
  uniform vec3 hazeColor;
  uniform vec3 skyColor;
  uniform vec3 daylight;
  uniform float dayLift;
  uniform vec3 nightHaze;
  uniform vec3 nightLift;
  uniform float neon;
  uniform vec3 sunDirection;
  varying vec3 vDayLight;
  varying vec3 vNightLight;
  varying float vStrength;
  varying vec2 vUv;
  ${createFadeFragment(scenery)}
  ${NOISE_FRAGMENT}
  ${createLampFragment(scenery)}

  /** Sides in the sun are warmer and brighter, the others only get the blue light of the sky */
  vec3 getSunShade() {
    #ifdef GROUND
      // Already part of its light, single triangles would be visible otherwise
      float sun = sunDirection.y;
    #elif defined(CUTOUT)
      // Leaves don't have a side
      float sun = 0.6;
    #else
      vec3 normal = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
      float sun = max(dot(normal, sunDirection) * sign(dot(normal, cameraPosition - vWorld)), 0.0);
    #endif

    return mix(vec3(0.74, 0.8, 0.92), vec3(1.34, 1.27, 1.14), smoothstep(0.0, 0.85, sun));
  }

  #ifdef WATER
    /** The bottom is visible next to the beach, the sky is reflected further away */
    vec4 getWater() {
      vec3 view = normalize(cameraPosition - vWorld);
      vec2 point = vec2(vPlace.x, vAlong);
      float ripples = getNoise(point * 0.9) + getNoise(point * vec2(2.3, 1.7) + 5.0) * 0.6;
      // Without them, the waves would flicker in the distance
      float calm = smoothstep(20.0, 120.0, length(vPlace.xz));
      vec3 normal = normalize(vec3((getNoise(point * 1.3 + 9.0) - 0.5) * 0.35, 1.0, (getNoise(point * 1.1 + 3.0) - 0.5) * 0.35) * vec3(1.0 - calm * 0.8, 1.0, 1.0 - calm * 0.8));
      float fresnel = 0.04 + 0.7 * pow(1.0 - max(dot(view, normal), 0.0), 4.0);

      vec3 texel = texture2D(map, vUv).rgb;
      vec3 day = mix(vec3(0.015, 0.13, 0.19), vec3(0.09, 0.42, 0.43), vStrength) * (0.75 + texel * 0.6);
      day = mix(day, skyColor, fresnel);
      vec3 mirrored = reflect(-view, normal);
      day += vec3(1.0, 0.85, 0.6) * pow(max(dot(mirrored, sunDirection), 0.0), 220.0) * 2.0;
      vec3 night = mix(vec3(0.003, 0.009, 0.018), nightHaze * 2.5, fresnel) + texel * 0.006;

      // Two lines of waves which come to the beach
      float wave = vStrength + (ripples - 0.8) * 0.12;
      float foam = smoothstep(0.76, 0.84, wave) * (1.0 - smoothstep(0.86, 0.96, wave)) + smoothstep(0.42, 0.47, wave) * (1.0 - smoothstep(0.47, 0.54, wave)) * 0.45;
      foam *= 0.45 + 0.55 * getNoise(point * 4.0);
      vec3 color = mix(day, night, sceneryDarkness) + foam * mix(vec3(0.75), vec3(0.03, 0.035, 0.05), sceneryDarkness);

      return vec4(color, clamp((1.0 - smoothstep(0.55, 1.0, vStrength)) * 0.95 + foam * 0.6, 0.0, 1.0));
    }
  #endif

  #ifdef STRETCHED
    /** Keeps the edges and the large shades of the road, but makes its grain much finer */
    vec4 getRoad() {
      // Between the gutter and the line, back and forth so there is no seam
      float across = 0.12 + 0.8 * abs(mod(vUv.x * 5.0, 2.0) - 1.0);
      vec2 fine = vec2(across, vUv.y * 4.0);
      vec4 color = texture2D(map, vUv);
      vec3 grain = pow(texture2D(map, fine).rgb / max(texture2D(map, fine, 4.0).rgb, 0.01), vec3(0.7));
      float inside = smoothstep(0.09, 0.13, vUv.x) * (1.0 - smoothstep(0.91, 0.95, vUv.x));

      return vec4(mix(color.rgb, texture2D(map, vUv, 4.0).rgb * grain, inside), color.a);
    }
  #endif

  #ifdef ONLY_DEPTH
    /** The direction of the surface, and how wet it is */
    vec4 getSurface() {
      vec3 normal = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
      if (dot(normal, cameraPosition - vWorld) < 0.0) normal = -normal;

      float wetness = 0.0;
      #ifdef ROAD
        // Puddles move together with the road
        vec2 point = vec2(vPlace.x, vAlong);
        float puddles = getNoise(point * 0.35) * 0.65 + getNoise(point * 1.3) * 0.35;
        wetness = smoothstep(0.6, 0.85, normal.y) * mix(0.35, 1.0, smoothstep(0.3, 0.65, puddles));
      #endif

      return vec4(mat3(viewMatrix) * normal, wetness);
    }
  #endif

  void main() {
    if (isOutside()) discard;

    // Fades with a pattern, as real transparency would need a certain order
    float pattern = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    #ifdef ONLY_DEPTH
      // The pattern would be visible in the blur
      pattern = 0.5;
    #endif
    if (getFrontFade() * getReveal() <= pattern) discard;

    vec3 haze = mix(hazeColor, nightHaze, sceneryDarkness);

    #ifdef WATER
      gl_FragColor = getWater();
    #else
      #ifdef STRETCHED
        vec4 color = getRoad();
      #else
        vec4 color = texture2D(map, vUv);
      #endif
      color.a *= vStrength;

      #ifdef CUTOUT
        // Smooth edges for leaves and fences
        color.a = clamp((color.a - 0.45) / max(fwidth(color.a), 0.0001) + 0.5, 0.0, 1.0);
        if (color.a < 0.05) discard;
      #endif

      #ifdef ONLY_DEPTH
        if (color.a < 0.5) discard;
        gl_FragColor = getSurface();
        return;
      #endif

      // The light of the sun is added to the baked light, like in the game
      vec3 day = min(vDayLight + dayLift, 1.0) * daylight;
      vec3 night = vNightLight * 0.85 + nightLift;
      vec3 light = pow(mix(day, night, sceneryDarkness), vec3(2.2));
      // The moon has the same direction, but it is much weaker
      light *= mix(getSunShade(), vec3(1.0), sceneryDarkness * 0.6);
      if (sceneryDarkness > 0.0) light += getLampLight() * sceneryDarkness;
      // Only the brightest parts of the models are signs, colorful ones shine more than white walls
      float brightest = max(color.r, max(color.g, color.b));
      float saturation = (brightest - min(color.r, min(color.g, color.b))) / max(brightest, 0.001);
      vec3 shine = smoothstep(0.55, 1.0, vNightLight) * saturation * neon * sceneryDarkness;
      light += shine;

      gl_FragColor = vec4(color.rgb * light, color.a);
    #endif

    gl_FragColor.rgb = mix(gl_FragColor.rgb, haze, getHaze());
    #include <colorspace_fragment>
  }
`;

function createLampFragment({ lamps, length }: Scenery) {
  if (!lamps.length) return 'vec3 getLampLight() { return vec3(0.0); }';

  return /* glsl */ `
    uniform vec3 lamps[${lamps.length}];
    uniform vec3 lampColors[${lamps.length}];

    vec3 getLampLight() {
      vec3 light = vec3(0.0);

      for (int i = 0; i < ${lamps.length}; i++) {
        vec3 offset = vPlace - lamps[i];
        // The closest copy of this lamp
        offset.z = mod(offset.z - sceneryTravel + ${format(length / 2)}, ${format(length)}) - ${format(length / 2)};
        light += lampColors[i] / pow(1.0 + dot(offset, offset) / 16.0, 2.0);
      }

      return light * 4.2;
    }
  `;
}

/** Always faces the camera, every corner starts at the light */
export const createGlowVertexShader = (scenery: Scenery) => /* glsl */ `
  attribute vec3 glowColor;
  attribute float size;
  attribute float isAlwaysOn;
  uniform float sceneryScale;
  uniform float sceneryDarkness;
  varying vec2 vCorner;
  varying vec3 vColor;
  ${createPlaceVertex(scenery)}

  void main() {
    setPlace();
    vCorner = uv * 2.0 - 1.0;
    vColor = glowColor * max(isAlwaysOn * 0.6, sceneryDarkness);

    vec4 view = viewMatrix * vec4(vWorld, 1.0);
    view.xy += vCorner * size * sceneryScale;
    // A bit closer, half of it would be inside of the lamp otherwise
    view.xyz *= 0.97;
    gl_Position = projectionMatrix * view;
  }
`;

export const createGlowFragmentShader = (scenery: Scenery) => /* glsl */ `
  varying vec2 vCorner;
  varying vec3 vColor;
  ${createFadeFragment(scenery)}

  void main() {
    if (isOutside()) discard;

    float distance = max(1.0 - length(vCorner), 0.0);
    float glow = pow(distance, 3.0) * 0.45 + pow(distance, 12.0) * 1.2;

    gl_FragColor = vec4(vColor * glow * getFrontFade() * getReveal() * (1.0 - getHaze() * 0.7), 1.0);
  }
`;
