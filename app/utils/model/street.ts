import {
  AdditiveBlending,
  BoxGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  MathUtils,
  Mesh,
  PlaneGeometry,
  PointLight,
  ShaderMaterial,
  Vector3,
  type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createPalm } from './palm';

/** Where the sun comes from, so that the shadow falls to the side and stays visible from the front */
export const SUN_DIRECTION = new Vector3(0.55, 1, -0.5).normalize();

/** Everything is in meters. The vehicle drives on the right lane, its front points to -Z. */
const LANE_WIDTH = 3.8;
const KERB = { left: -LANE_WIDTH * 1.5, right: LANE_WIDTH / 2 };
const SIDEWALK = { width: 3.4, height: 0.14, length: 200 };

const LAMP_SPACING = 16;
const LAMP_ROWS = 6;
/** From the vehicle to the closest lamp, so a whole one is visible at first */
const FIRST_LAMP = -4;
const LAMP = { height: 4.7, arm: 1.5, headLength: 0.75, distanceToKerb: 0.55, lightRadius: 2.3, haloRadius: 1.3 };

/** Nothing further away than this is visible */
export const STREET_RADIUS = 90;
/** After this distance the street starts again. The lamps, the lines and the slabs all fit into it. */
const STREET_LENGTH = LAMP_SPACING * 75;
/** Wider vehicles than this get a larger street */
const MAX_VEHICLE_WIDTH = 2.4;

const LAMP_COLOR = new Color(1, 0.6, 0.28);
/** How bright a lamp shines on the vehicle, the ground has its own light */
const LAMP_INTENSITY = 80;

const format = (value: number) => value.toFixed(3);

/** One lamp on the right for every lamp on the left, which are halfway between them */
const LAMP_SIDES = [
  { x: KERB.right + LAMP.distanceToKerb, direction: -1, offset: FIRST_LAMP },
  { x: KERB.left - LAMP.distanceToKerb, direction: 1, offset: FIRST_LAMP + LAMP_SPACING / 2 },
];

/** On the grass, halfway between two lamps */
const PALM_SIDES = [
  { x: KERB.right + SIDEWALK.width + 1.1, height: 6.6, rotation: 0.3, offset: FIRST_LAMP + LAMP_SPACING / 2 },
  { x: KERB.left - SIDEWALK.width - 1.1, height: 7.6, rotation: 1.1, offset: FIRST_LAMP },
];

/** Where a shadow on the ground is for every meter of height */
const SHADOW_DIRECTION = { x: -SUN_DIRECTION.x / SUN_DIRECTION.y, z: -SUN_DIRECTION.z / SUN_DIRECTION.y };

export type StreetUniforms = ReturnType<typeof createStreetUniforms>;

export const createStreetUniforms = () => ({
  streetAmount: { value: 0 },
  streetCenter: { value: new Vector3() },
  streetScale: { value: 1 },
  streetTravel: { value: 0 },
  streetDarkness: { value: 0 },
});

/** Position on the street in meters, for all shaders of it */
export const STREET_VERTEX = /* glsl */ `
  uniform vec3 streetCenter;
  uniform float streetScale;
  varying vec3 vStreet;

  void setStreetPosition() {
    vStreet = ((modelMatrix * vec4(position, 1.0)).xyz - streetCenter) / streetScale;
  }
`;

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

export const STREET_FRAGMENT = /* glsl */ `
  uniform float streetAmount;
  uniform float streetTravel;
  uniform float streetDarkness;
  varying vec3 vStreet;

  const vec3 LAMP_COLOR = vec3(${LAMP_COLOR.toArray().map(format).join(', ')});
  const vec3 SUN_COLOR = vec3(3.5, 2.95, 2.2);
  const vec3 NIGHT_COLOR = vec3(0.075, 0.09, 0.13);

  ${NOISE_FRAGMENT}

  /** Distance to the closest lamp or tree of one side */
  float getAlong(float z, float offset) {
    return mod(z - offset + ${format(LAMP_SPACING / 2)}, ${format(LAMP_SPACING)}) - ${format(LAMP_SPACING / 2)};
  }

  /** Bright below every lamp of one side */
  float getLampLight(vec2 point, float x, float offset) {
    float along = getAlong(point.y, offset);
    float across = (point.x - x) * 0.85;

    return 1.0 / pow(1.0 + (across * across + along * along) / 5.0, 2.0);
  }

  float getPoleShadow(vec2 point, float x, float offset, float height, float width) {
    vec2 direction = vec2(${format(SHADOW_DIRECTION.x)}, ${format(SHADOW_DIRECTION.z)});
    // The shadow of a high pole ends at the next one
    vec2 position = vec2(point.x - x, getAlong(point.y - direction.y * height * 0.5, offset) + direction.y * height * 0.5);
    float along = clamp(dot(position, direction) / dot(direction, direction), 0.0, height);

    return 1.0 - smoothstep(width * 0.6, width * 1.6 + 0.02, length(position - direction * along));
  }

  float getPalmShadow(vec2 point, float x, float offset, float height) {
    vec2 crown = vec2(${format(SHADOW_DIRECTION.x)}, ${format(SHADOW_DIRECTION.z)}) * (height - 0.4);
    vec2 position = vec2(point.x - x - crown.x - 0.5, getAlong(point.y - crown.y, offset));
    float leaves = 0.5 + 0.5 * cos(atan(position.y, position.x) * 11.0);
    float radius = length(position);
    float shape = smoothstep(0.1, 0.6, leaves + 0.9 - radius * 0.62) * (1.0 - smoothstep(1.7, 2.3, radius));

    return max(shape, getPoleShadow(point, x, offset, height, 0.14));
  }

  /** The sun is behind the lamps and the palm trees */
  float getShade(vec2 point) {
    float shade = ${LAMP_SIDES.map(({ x, offset }) => `getPoleShadow(point, ${format(x)}, ${format(offset)}, ${format(LAMP.height)}, 0.06)`).join(' + ')};
    shade += ${PALM_SIDES.map(({ x, offset, height }) => `getPalmShadow(point, ${format(x)}, ${format(offset)}, ${format(height)})`).join(' + ')};

    return min(shade, 1.0);
  }

  vec3 getStreetLight() {
    vec2 point = vec2(vStreet.x, vStreet.z - streetTravel);
    float lamps = ${LAMP_SIDES.map(({ x, direction, offset }) => `getLampLight(point, ${format(x + direction * LAMP.arm)}, ${format(offset)})`).join(' + ')};

    return mix(SUN_COLOR * (1.0 - 0.5 * getShade(point)), NIGHT_COLOR, streetDarkness) + LAMP_COLOR * lamps * 1.9 * streetDarkness;
  }

  /** How far a point is behind the sidewalks, negative on the street */
  float getSide() {
    return max(vStreet.x - ${format(KERB.right + SIDEWALK.width)}, ${format(KERB.left - SIDEWALK.width)} - vStreet.x);
  }

  /** The street ends in the haze of the day, and much earlier in the dark of the night */
  float getStreetFade() {
    float distance = length(vStreet.xz);
    float day = 1.0 - smoothstep(20.0, 85.0, distance);
    float night = 1.0 - smoothstep(12.0, 48.0, distance);

    return mix(day, night, streetDarkness) * streetAmount;
  }

  float getStrip(float distance, float halfWidth) {
    float blur = fwidth(distance);
    return 1.0 - smoothstep(halfWidth - blur, halfWidth + blur, abs(distance));
  }
`;

/** Color of the road and the grass next to the sidewalks, both reflect nothing */
export const ROAD_FRAGMENT = /* glsl */ `
  vec3 getRoad() {
    vec2 point = vec2(vStreet.x, vStreet.z - streetTravel);
    // Small details would flicker in the distance
    float detail = 1.0 - smoothstep(0.01, 0.06, fwidth(point.x) + fwidth(point.y));
    float grain = mix(0.5, getNoise(point * 60.0) * 0.6 + getNoise(point * 23.0) * 0.4, detail);
    float patches = getNoise(point * vec2(0.9, 0.35)) * 0.65 + getNoise(point * vec2(2.7, 1.1)) * 0.35;

    vec3 color = vec3(0.066, 0.062, 0.057) * mix(0.65, 1.35, grain) * mix(0.75, 1.2, patches);

    // Oil in the middle of each lane, tires on both sides of it
    float lane = abs(abs(point.x - ${format(-LANE_WIDTH / 2)}) - ${format(LANE_WIDTH / 2)});
    color *= 1.0 - 0.3 * exp(-lane * lane * 7.0) * mix(0.5, 1.0, patches);
    color *= 1.0 - 0.14 * exp(-pow(lane - 0.85, 2.0) * 18.0);

    // Cracks filled with tar
    float crack = abs(getNoise(point * vec2(0.8, 0.45) + 40.0) + (getNoise(point * 5.0) - 0.5) * 0.09 - 0.5);
    color *= 1.0 - 0.55 * (1.0 - smoothstep(0.004, 0.012, crack)) * detail;

    float worn = mix(0.75, smoothstep(0.2, 0.55, getNoise(point * 9.0) * 0.6 + grain * 0.4), detail);
    float line = getStrip(abs(point.x - ${format(-LANE_WIDTH / 2)}) - 0.12, 0.055);
    color = mix(color, vec3(0.38, 0.23, 0.035), line * worn * 0.9);

    // Dirt collects next to the kerb
    float side = max(point.x - ${format(KERB.right)}, ${format(KERB.left)} - point.x);
    color *= mix(1.0, 0.45, smoothstep(-0.22, 0.0, side));

    float blades = mix(0.5, getNoise(point * vec2(45.0, 30.0)) * 0.6 + getNoise(point * 14.0) * 0.4, detail);
    float meadow = getNoise(point * 0.35) * 0.6 + getNoise(point * 1.3) * 0.4;
    vec3 grass = mix(vec3(0.045, 0.058, 0.014), vec3(0.13, 0.11, 0.04), meadow) * mix(0.5, 1.5, blades);
    // Hardly visible at night otherwise, no lamp is close to it
    grass *= mix(1.0, 2.5, streetDarkness);
    color = mix(color, grass, step(0.0, getSide()));

    return color * getStreetLight();
  }
`;

const VERTEX_SHADER = /* glsl */ `
  attribute float shine;
  varying float vShine;
  varying vec3 vNormal;
  varying vec3 vWorld;
  varying vec2 vLeaf;
  ${STREET_VERTEX}

  void main() {
    setStreetPosition();
    vShine = shine;
    vLeaf = uv;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;

/** Lamps and trees between the camera and the vehicle would cover it. They are gone long before they get to the camera. */
const FRONT_FADE = /* glsl */ `
  float getFrontFade() {
    vec3 view = cameraPosition - streetCenter;
    // The same for the whole height, half of a lamp would look strange
    vec2 position = vWorld.xz - streetCenter.xz;
    // From 0 next to the vehicle to 1 next to the camera
    float progress = dot(position, view.xz) / dot(view, view);

    return 1.0 - smoothstep(0.18, 0.26, progress);
  }
`;

const FRAGMENT_START = /* glsl */ `
  uniform vec3 streetCenter;
  varying float vShine;
  varying vec3 vNormal;
  varying vec3 vWorld;
  ${STREET_FRAGMENT}
  ${FRONT_FADE}
`;

const SIDEWALK_SHADER = /* glsl */ `
  ${FRAGMENT_START}

  void main() {
    vec2 point = vec2(vStreet.x, vStreet.z - streetTravel);
    float detail = 1.0 - smoothstep(0.01, 0.06, fwidth(point.x) + fwidth(point.y));
    float kerb = min(abs(point.x - ${format(KERB.right)}), abs(point.x - ${format(KERB.left)}));
    float isKerb = 1.0 - smoothstep(0.15, 0.17, kerb);

    vec3 color = mix(vec3(0.145, 0.132, 0.112), vec3(0.19, 0.178, 0.155), isKerb);
    // The height continues the pattern on the side of the kerb
    vec2 surface = point + vec2(vStreet.y, 0.0);
    color *= mix(1.0, 0.7 + 0.6 * getNoise(surface * 35.0), detail) * (0.8 + 0.4 * getNoise(point * 0.8));

    float slabs = getStrip(mod(point.y + 0.75, 1.5) - 0.75, 0.012) + getStrip(mod(kerb - 0.16 + 0.54, 1.08) - 0.54, 0.012) * (1.0 - isKerb);
    color *= 1.0 - min(slabs, 1.0) * 0.55 * detail;
    // The side of the kerb gets less light than its top
    color *= mix(0.5, 1.0, abs(vNormal.y));

    gl_FragColor = vec4(color * getStreetLight(), getStreetFade());
    #include <colorspace_fragment>
  }
`;

const LAMP_SHADER = /* glsl */ `
  ${FRAGMENT_START}

  void main() {
    vec3 metal = vec3(0.03, 0.033, 0.042) * (0.6 + 0.8 * abs(vNormal.x));
    // The upper part is close to the light
    metal *= mix(4.0, 0.7, streetDarkness);
    metal += LAMP_COLOR * 0.05 * streetDarkness * smoothstep(2.0, ${format(LAMP.height)}, vStreet.y);
    vec3 glass = mix(vec3(0.5, 0.52, 0.55), LAMP_COLOR * 1.4 + 0.25, streetDarkness);

    gl_FragColor = vec4(mix(metal, glass, vShine), getStreetFade() * getFrontFade());
    // Would still hide the windows of the vehicle otherwise
    if (gl_FragColor.a < 0.01) discard;
    #include <colorspace_fragment>
  }
`;

const TRUNK_SHADER = /* glsl */ `
  ${FRAGMENT_START}

  void main() {
    float rings = 0.7 + 0.3 * smoothstep(0.1, 0.5, abs(fract(vStreet.y * 4.5) - 0.5));
    float sun = 0.45 + 0.55 * max(dot(vNormal, vec3(${SUN_DIRECTION.toArray().map(format).join(', ')})), 0.0);
    vec3 light = mix(SUN_COLOR * sun, NIGHT_COLOR * 1.5 + LAMP_COLOR * 0.12, streetDarkness);

    gl_FragColor = vec4(vec3(0.12, 0.088, 0.058) * rings * light, getStreetFade() * getFrontFade());
    if (gl_FragColor.a < 0.01) discard;
    #include <colorspace_fragment>
  }
`;

const LEAVES_SHADER = /* glsl */ `
  ${FRAGMENT_START}
  varying vec2 vLeaf;

  void main() {
    float side = abs(vLeaf.x - 0.5) * 2.0;
    float along = vLeaf.y;
    // Long thin leaves on both sides of the stem
    float gaps = abs(fract(along * 17.0 - side * 2.2) - 0.5) * 2.0;
    float outline = sqrt(clamp(sin(along * 2.9 + 0.12), 0.0, 1.0));
    if (side > outline || (side > 0.09 && gaps < 0.15 + side * 0.4)) discard;

    float sun = 0.55 + 0.45 * abs(dot(normalize(vNormal), vec3(${SUN_DIRECTION.toArray().map(format).join(', ')})));
    vec3 light = mix(SUN_COLOR * sun, NIGHT_COLOR * 1.5 + LAMP_COLOR * 0.1, streetDarkness);
    vec3 color = mix(vec3(0.035, 0.06, 0.014), vec3(0.11, 0.115, 0.03), along * 0.7 + side * 0.3);

    gl_FragColor = vec4(color * light, getStreetFade() * getFrontFade());
    if (gl_FragColor.a < 0.01) discard;
    #include <colorspace_fragment>
  }
`;

const LIGHT_CONE_SHADER = /* glsl */ `
  ${FRAGMENT_START}

  void main() {
    float height = clamp(vStreet.y / ${format(LAMP.height)}, 0.0, 1.0);
    // Softer to the sides, a cone would have a hard outline otherwise
    vec3 view = normalize(cameraPosition - vWorld);
    float facing = abs(dot(normalize(vNormal.xz), normalize(view.xz)));

    gl_FragColor = vec4(LAMP_COLOR * 0.16 * streetDarkness * pow(height, 2.2) * pow(facing, 2.5) * getStreetFade() * getFrontFade(), 1.0);
  }
`;

/** Always faces the camera, every corner starts at the lamp */
const HALO_VERTEX_SHADER = /* glsl */ `
  varying vec2 vCorner;
  varying vec3 vWorld;
  ${STREET_VERTEX}

  void main() {
    setStreetPosition();
    vCorner = uv * 2.0 - 1.0;
    vWorld = (modelMatrix * vec4(position, 1.0)).xyz;

    vec4 view = viewMatrix * vec4(vWorld, 1.0);
    view.xy += vCorner * ${format(LAMP.haloRadius)} * streetScale;
    // A bit closer, half of it would be inside of the lamp otherwise
    view.xyz *= 0.96;
    gl_Position = projectionMatrix * view;
  }
`;

const HALO_SHADER = /* glsl */ `
  uniform vec3 streetCenter;
  varying vec2 vCorner;
  varying vec3 vWorld;
  ${STREET_FRAGMENT}
  ${FRONT_FADE}

  void main() {
    float distance = max(1.0 - length(vCorner), 0.0);
    float glow = pow(distance, 3.0) * 0.45 + pow(distance, 14.0) * 0.8;

    gl_FragColor = vec4(LAMP_COLOR * glow * 1.1 * streetDarkness * getStreetFade() * getFrontFade(), 1.0);
  }
`;

/** Sidewalks, lamps and palm trees like in Los Santos, the road itself is part of the floor */
export function createStreet(uniforms: StreetUniforms) {
  const shared = { uniforms, vertexShader: VERTEX_SHADER, transparent: true };
  const sidewalks = new Mesh(createSidewalks(), new ShaderMaterial({ ...shared, fragmentShader: SIDEWALK_SHADER }));
  const lamps = new Mesh(createLamps(), new ShaderMaterial({ ...shared, fragmentShader: LAMP_SHADER }));
  const palms = createPalms();
  const trunks = new Mesh(palms.trunks, new ShaderMaterial({ ...shared, fragmentShader: TRUNK_SHADER }));
  const leaves = new Mesh(palms.leaves, new ShaderMaterial({ ...shared, fragmentShader: LEAVES_SHADER, side: DoubleSide }));
  const light = { ...shared, blending: AdditiveBlending, depthWrite: false };
  const cones = new Mesh(createCones(), new ShaderMaterial({ ...light, fragmentShader: LIGHT_CONE_SHADER, side: DoubleSide }));
  const halos = new Mesh(createHalos(), new ShaderMaterial({ ...light, vertexShader: HALO_VERTEX_SHADER, fragmentShader: HALO_SHADER }));

  // After the road, before the windows of the vehicle
  sidewalks.renderOrder = -2.5;
  trunks.renderOrder = -0.7;
  leaves.renderOrder = -0.6;
  lamps.renderOrder = -0.5;
  cones.renderOrder = -0.4;
  halos.renderOrder = -0.3;

  const lampLights = createLampLights(uniforms);
  const moving = new Group().add(trunks, leaves, lamps, cones, halos);
  const group = new Group().add(sidewalks, moving);
  group.visible = false;

  return {
    group,
    /** Not part of the group. Hiding a light changes all materials, which takes a while. */
    lights: lampLights.group,

    place(center: Vector3, width: number) {
      const scale = Math.max(width / MAX_VEHICLE_WIDTH, 1);

      group.position.copy(center);
      group.scale.setScalar(scale);
      uniforms.streetCenter.value.copy(center);
      uniforms.streetScale.value = scale;
      lampLights.update();
    },

    /** From 0 to 1 */
    setAmount(amount: number) {
      group.visible = amount > 0;
      uniforms.streetAmount.value = amount;
      lampLights.update();
    },

    /** From 0 at day to 1 at night, which also turns on the lamps */
    setDarkness(darkness: number) {
      uniforms.streetDarkness.value = darkness;
      lampLights.update();
    },

    drive(distance: number) {
      const travel = distance / uniforms.streetScale.value;

      uniforms.streetTravel.value = travel % STREET_LENGTH;
      // All lamps look the same, so moving them by more than one is not needed
      moving.position.z = travel % LAMP_SPACING;
      lampLights.update();
    },

    dispose() {
      for (const mesh of [sidewalks, trunks, leaves, lamps, cones, halos]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}

/** The closest lamp on each side shines on the vehicle, all others are too far away */
function createLampLights(uniforms: StreetUniforms) {
  const sides = LAMP_SIDES.map(({ x, direction, offset }) => ({ light: new PointLight(LAMP_COLOR, 0), x: x + direction * LAMP.arm, offset }));
  const group = new Group().add(...sides.map(({ light }) => light));

  const update = () => {
    const scale = uniforms.streetScale.value;
    const strength = LAMP_INTENSITY * scale ** 2 * uniforms.streetDarkness.value * uniforms.streetAmount.value;

    for (const { light, x, offset } of sides) {
      const z = MathUtils.euclideanModulo(offset + uniforms.streetTravel.value + LAMP_SPACING / 2, LAMP_SPACING) - LAMP_SPACING / 2;
      // Halfway to the next lamp, the light has to change its place without being seen
      const distance = Math.abs(z) / (LAMP_SPACING / 2);

      light.position.set(x, LAMP.height, z).multiplyScalar(scale).add(uniforms.streetCenter.value);
      light.intensity = strength * (1 - distance ** 2) ** 2;
    }
  };

  return { group, update };
}

/** How much a part shines on its own */
function setShine(geometry: BufferGeometry, shine: number) {
  const { count } = geometry.attributes.position!;

  return geometry.setAttribute('shine', new Float32BufferAttribute(new Float32Array(count).fill(shine), 1));
}

function createSidewalks() {
  const { width, height, length } = SIDEWALK;
  const createSide = (x: number) => setShine(new BoxGeometry(width, height, length).translate(x, height / 2, 0), 0);

  return mergeGeometries([createSide(KERB.right + width / 2), createSide(KERB.left - width / 2)]);
}

/** Repeats a part along the whole street, on both sides */
function repeat<Side extends { offset: number }>(sides: Side[], createParts: (side: Side) => BufferGeometry[]) {
  const parts = sides.flatMap((side) =>
    Array.from({ length: LAMP_ROWS * 2 + 1 }, (_, index) => createParts(side).map((part) => part.translate(0, 0, (index - LAMP_ROWS) * LAMP_SPACING + side.offset))).flat(),
  );
  const merged = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());

  return merged;
}

const createLamps = () =>
  repeat(LAMP_SIDES, ({ x, direction }) => {
    const { height, arm, headLength } = LAMP;
    const head = x + direction * arm;

    return [
      setShine(new CylinderGeometry(0.045, 0.075, height, 12).translate(x, height / 2, 0), 0),
      setShine(new CylinderGeometry(0.11, 0.13, 0.7, 12).translate(x, 0.35, 0), 0),
      setShine(new BoxGeometry(arm, 0.06, 0.06).translate(x + (direction * arm) / 2, height, 0), 0),
      setShine(new BoxGeometry(headLength, 0.09, 0.26).translate(head, height + 0.01, 0), 0),
      setShine(new BoxGeometry(headLength * 0.86, 0.03, 0.2).translate(head, height - 0.05, 0), 1),
    ];
  });

function createPalms() {
  const createPart = (name: 'trunk' | 'leaves') => repeat(PALM_SIDES, ({ x, height, rotation }) => [setShine(createPalm(height, rotation)[name].translate(x, 0, 0), 0)]);

  return { trunks: createPart('trunk'), leaves: createPart('leaves') };
}

const createHalos = () => repeat(LAMP_SIDES, ({ x, direction }) => [new PlaneGeometry(0, 0).translate(x + direction * LAMP.arm, LAMP.height - 0.06, 0)]);

const createCones = () =>
  repeat(LAMP_SIDES, ({ x, direction }) => {
    const { height, arm, lightRadius } = LAMP;

    return [setShine(new CylinderGeometry(0.22, lightRadius, height, 32, 1, true).translate(x + direction * arm, height / 2 - 0.06, 0), 1)];
  });
