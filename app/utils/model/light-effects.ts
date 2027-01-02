import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  ShaderMaterial,
  SRGBColorSpace,
  Vector3,
  type Object3D,
} from 'three';
import type { DffLight } from './dff';

export type Light = { position: Vector3; color: Color; size: number; range: number; /** Only visible from this side, from everywhere without it */ direction?: Vector3 };

const FLOOR_PIXELS = 128;
const FLOOR_BRIGHTNESS = 0.35;
/** Meters. A few models have lights for a whole district, they would be stretched over too few pixels. */
const MAX_RANGE = 40;

/** Connects a model with the lights that are stored in its geometries */
export function setLights(model: Object3D, lights: DffLight[]) {
  model.userData.lights = lights;
}

/** Only visible while the lights are on */
export function markAsNight(mesh: Mesh) {
  mesh.userData.isNight = true;
  mesh.visible = false;
}

/** Lets the light sources of a model shine, undefined if it has none */
export function createLightEffects(model: Object3D, floorHeight: number) {
  const lights = findLights(model);
  if (!lights.length) return;

  const glows = createGlows(lights);
  const floorLight = createFloorLight(lights, floorHeight);
  const group = new Group().add(glows);
  if (floorLight) group.add(floorLight);
  group.visible = false;

  return {
    group,

    toggle(isOn: boolean) {
      group.visible = isOn;
      model.traverse((object) => {
        if (object.userData.isNight) object.visible = isOn;
      });
    },

    dispose() {
      glows.geometry.dispose();
      glows.material.dispose();
      floorLight?.geometry.dispose();
      floorLight?.material.map?.dispose();
      floorLight?.material.dispose();
    },
  };
}

function findLights(model: Object3D): Light[] {
  const stored: DffLight[] = model.userData.lights ?? [];

  return stored.map(({ position, color, size, range }) => ({
    position: new Vector3(...position).applyMatrix4(model.matrixWorld),
    color: new Color().setRGB(color[0] / 255, color[1] / 255, color[2] / 255, SRGBColorSpace),
    size,
    range: Math.min(range, MAX_RANGE),
  }));
}

/** All of them at once, some models have more than a hundred. They fade out until `maxDistance`. */
export function createGlows(lights: Light[], maxDistance = 100_000) {
  const plane = new PlaneGeometry(2, 2);
  const geometry = new InstancedBufferGeometry();
  geometry.setIndex(plane.index);
  geometry.setAttribute('position', plane.attributes.position!);
  geometry.setAttribute('glowPosition', new InstancedBufferAttribute(new Float32Array(lights.flatMap(({ position }) => position.toArray())), 3));
  geometry.setAttribute('glowColor', new InstancedBufferAttribute(new Float32Array(lights.flatMap((light) => light.color.clone().multiplyScalar(getGlowShare(light, lights)).toArray())), 3));
  geometry.setAttribute('glowSize', new InstancedBufferAttribute(new Float32Array(lights.map(({ size }) => size)), 1));
  geometry.setAttribute('glowDirection', new InstancedBufferAttribute(new Float32Array(lights.flatMap(({ direction }) => direction?.toArray() ?? [0, 0, 0])), 3));
  geometry.instanceCount = lights.length;

  const material = new ShaderMaterial({ ...GLOW_SHADER, uniforms: { maxDistance: { value: maxDistance } }, blending: AdditiveBlending, transparent: true, depthWrite: false });
  const glows = new Mesh(geometry, material);
  // Its size is only known to the shader
  glows.frustumCulled = false;
  glows.renderOrder = 1;

  return glows;
}

/** Neon tubes are made of many lamps in a row. Together they are as bright as one, their color would turn into white otherwise. */
function getGlowShare({ position, size }: Light, lights: Light[]) {
  if (!size) return 0;

  const overlap = lights.reduce((sum, other) => sum + Math.max(1 - other.position.distanceTo(position) / size, 0), 0);

  return 1 / Math.max(overlap, 1);
}

const GLOW_SHADER = {
  name: 'LightGlow',
  vertexShader: /* glsl */ `
    attribute vec3 glowPosition;
    attribute vec3 glowColor;
    attribute float glowSize;
    attribute vec3 glowDirection;
    uniform float maxDistance;
    varying vec2 vPlace;
    varying vec3 vColor;

    void main() {
      vPlace = position.xy;

      vec4 center = viewMatrix * vec4(glowPosition, 1.0);
      vColor = glowColor * (1.0 - smoothstep(0.4, 1.0, length(center.xyz) / maxDistance));
      if (dot(glowDirection, glowDirection) > 0.0) vColor *= pow(max(dot(normalize(cameraPosition - glowPosition), glowDirection), 0.0), 0.7);
      // In front of its own lamp, but still behind everything else
      center.xyz *= max(1.0 - glowSize / length(center.xyz), 0.1);
      center.xy += position.xy * glowSize;
      gl_Position = projectionMatrix * center;
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec2 vPlace;
    varying vec3 vColor;

    void main() {
      float strength = max(1.0 - length(vPlace), 0.0);
      // The middle is so bright that it loses its color
      float share = max(vColor.r, max(vColor.g, vColor.b));
      vec3 color = vColor * pow(strength, 2.5) + vec3(share * 0.5) * pow(strength, 9.0);

      gl_FragColor = vec4(color, 1.0);
      #include <colorspace_fragment>
    }
  `,
};

/** The light of all lamps on the floor as one picture, real lights would have to be calculated again for every pixel of the model */
function createFloorLight(lights: Light[], floorHeight: number) {
  const reaching = lights.map((light) => ({ ...light, reach: getReach(light, floorHeight) })).filter(({ reach }) => reach > 0);
  if (!reaching.length) return;

  const left = Math.min(...reaching.map(({ position, reach }) => position.x - reach));
  const right = Math.max(...reaching.map(({ position, reach }) => position.x + reach));
  const back = Math.min(...reaching.map(({ position, reach }) => position.z - reach));
  const front = Math.max(...reaching.map(({ position, reach }) => position.z + reach));

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = FLOOR_PIXELS;

  const context = canvas.getContext('2d')!;
  const image = context.createImageData(FLOOR_PIXELS, FLOOR_PIXELS);
  const place = new Vector3();

  const colors = Array.from({ length: FLOOR_PIXELS ** 2 }, (_, i) => {
    const x = MathUtils.lerp(left, right, ((i % FLOOR_PIXELS) + 0.5) / FLOOR_PIXELS);
    const z = MathUtils.lerp(back, front, (Math.floor(i / FLOOR_PIXELS) + 0.5) / FLOOR_PIXELS);

    return getLight(place.set(x, floorHeight, z), reaching);
  });
  // Keeps the shape of the light, it would be a flat area if everything too bright was cut off
  const brightest = colors.reduce((max, { r, g, b }) => Math.max(max, r, g, b), FLOOR_BRIGHTNESS);

  colors.forEach((color, i) => {
    const { r, g, b } = color.multiplyScalar(FLOOR_BRIGHTNESS / brightest).convertLinearToSRGB();
    image.data.set([r * 255, g * 255, b * 255, 255], i * 4);
  });

  context.putImageData(image, 0, 0);

  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;

  const material = new MeshBasicMaterial({ map, blending: AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false });
  const floor = new Mesh(new PlaneGeometry(right - left, front - back), material);
  floor.applyMatrix4(new Matrix4().makeRotationX(-Math.PI / 2).setPosition((left + right) / 2, floorHeight, (back + front) / 2));
  floor.renderOrder = -1;

  return floor;
}

/** Radius of the lit circle on the floor, 0 if the lamp is too high */
function getReach({ position, range }: Light, floorHeight: number) {
  return Math.sqrt(Math.max(range ** 2 - (position.y - floorHeight) ** 2, 0));
}

function getLight(place: Vector3, lights: Light[]) {
  const sum = new Color(0, 0, 0);

  for (const { position, range, color } of lights) {
    const strength = Math.max(1 - position.distanceTo(place) / range, 0) ** 2 * FLOOR_BRIGHTNESS;

    sum.r += color.r * strength;
    sum.g += color.g * strength;
    sum.b += color.b * strength;
  }

  return sum;
}
