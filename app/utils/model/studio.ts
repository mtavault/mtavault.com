import {
  AmbientLight,
  BackSide,
  Box3,
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  ShadowMaterial,
  SRGBColorSpace,
  Vector3,
  type WebGLRenderer,
} from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { createSky } from './sky';
import { createStreet, createStreetUniforms, ROAD_FRAGMENT, STREET_FRAGMENT, STREET_RADIUS, STREET_VERTEX, SUN_DIRECTION, type StreetUniforms } from './street';

/** At day, the sun above the street is warmer than the lamps in the room */
const SUN_COLOR = { street: new Color('#ffe6c0'), room: new Color('#ffffff') };
const SHADOW_MAP_SIZE = 2048;
const DARK_BRIGHTNESS = 0.35;
/** What shines on a vehicle. The lights of it would hardly be visible at day. */
const VEHICLE_LIGHT = {
  room: { sky: 0.4, sun: 1.6, fill: 0.5, reflections: 0.5 },
  day: { sky: 1.1, sun: 3, fill: 0.5, reflections: 0.6 },
  night: { sky: 0.14, sun: 0.56, fill: 0.175, reflections: 0.175 },
};
const OBJECT_LIGHT = { sky: 1.4, sun: 1.7, fill: 0.8, reflections: 0.5 };

/** Compared to the lit area around the model */
const FLOOR_SIZE = 4;
const SHADOW_OPACITY = 0.5;
const TILE_SIZE = 0.5;
const REFLECTION_WIDTH = 1024;
const REFLECTION_HEIGHT = 576;

/** The room around the model: background, floor, lights and what shiny surfaces reflect. It can be replaced by a street. */
export function createStudio(renderer: WebGLRenderer, scene: Scene) {
  const background = createBackground();
  const reflections = createReflections(renderer);
  const lights = createLights();
  const streetUniforms = createStreetUniforms();
  const street = createStreet(streetUniforms);
  const sky = createSky(streetUniforms);
  street.group.add(sky);
  const floor = createFloor(streetUniforms, street.group);

  scene.background = background;
  scene.environment = reflections.texture;
  scene.add(lights.ambient, lights.sky, lights.sun, lights.sun.target, lights.fill, floor.group, street.group, street.lights);

  let isVehicle = true;
  let darkness = 0;
  let streetAmount = 0;

  /** Vehicles are also lit by what they reflect. Everything else has no reflections and needs more light from all sides. */
  const updateLight = () => {
    const brightness = MathUtils.lerp(1, DARK_BRIGHTNESS, darkness);
    const vehicleLight = mixLight(mixLight(VEHICLE_LIGHT.room, VEHICLE_LIGHT.day, streetAmount), VEHICLE_LIGHT.night, darkness);
    const { sky, sun, fill, reflections } = isVehicle ? vehicleLight : OBJECT_LIGHT;

    lights.ambient.intensity = isVehicle ? 0 : 1.3;
    lights.sky.intensity = sky;
    lights.sun.intensity = sun;
    lights.sun.color.lerpColors(SUN_COLOR.room, SUN_COLOR.street, streetAmount * (1 - darkness));
    lights.fill.intensity = fill;
    floor.contact.visible = isVehicle;

    scene.environmentIntensity = reflections;
    scene.backgroundIntensity = brightness;
    (floor.surface.material as ShaderMaterial).uniforms.brightness!.value = brightness;
  };

  return {
    /** What the floor reflects is drawn into this first */
    reflection: floor.surface.getRenderTarget(),

    /** It gets dark for the lights of a vehicle (from 0 to 1) */
    setLight(newIsVehicle: boolean, newDarkness = 0) {
      isVehicle = newIsVehicle;
      darkness = newDarkness;
      street.setDarkness(darkness);
      updateLight();
    },

    /** Everything on the floor is placed around this */
    floor: floor.group,
    street: street.group,

    /** From 0 to 1, the street replaces the floor of the room */
    setStreet(amount: number) {
      streetAmount = amount;
      street.setAmount(amount);
      updateLight();
    },

    /** From 0 to 1, there is nothing that could throw a shadow without a model */
    setShadow(strength: number) {
      floor.shadow.material.opacity = SHADOW_OPACITY * strength;
      floor.contact.material.opacity = strength;
    },

    /** The light on the floor, compared to its normal brightness */
    setFloorLight(brightness: number) {
      (floor.surface.material as ShaderMaterial).uniforms.lightBrightness!.value = brightness;
    },

    /** Puts the floor below the model and lets the sun shine on all of it */
    place(box: Box3) {
      const size = box.getSize(new Vector3());
      const center = box.getCenter(new Vector3());
      const length = size.length();

      placeFloor(floor, box, size);
      street.place(floor.group.position, size.x);
      // Large enough for both the room and the street
      const radius = Math.max(FLOOR_SIZE, (STREET_RADIUS * streetUniforms.streetScale.value) / floor.group.scale.x);
      floor.surface.scale.setScalar(radius);
      (floor.surface.material as ShaderMaterial).uniforms.radius!.value = radius;
      placeSun(lights.sun, center, length);
    },

    /** Moves the tiles, as if the model had driven this far */
    drive(distance: number) {
      const { uniforms } = floor.surface.material as ShaderMaterial;
      uniforms.offset!.value = (distance / floor.group.scale.y) % TILE_SIZE;
      street.drive(distance);
    },

    dispose() {
      background.dispose();
      reflections.dispose();
      lights.sun.dispose();
      disposeFloor(floor);
      street.dispose();
      sky.geometry.dispose();
      sky.material.dispose();
    },
  };
}

type Light = typeof OBJECT_LIGHT;

/** From the first (0) to the second (1) */
function mixLight(first: Light, second: Light, amount: number): Light {
  return {
    sky: MathUtils.lerp(first.sky, second.sky, amount),
    sun: MathUtils.lerp(first.sun, second.sun, amount),
    fill: MathUtils.lerp(first.fill, second.fill, amount),
    reflections: MathUtils.lerp(first.reflections, second.reflections, amount),
  };
}

function createLights() {
  const ambient = new AmbientLight('#ffffff');
  const sky = new HemisphereLight('#ffffff', '#737b95');
  const fill = new DirectionalLight('#dfe5ff');
  fill.position.set(-4, 3, -1);

  const sun = new DirectionalLight('#ffffff');
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW_MAP_SIZE, SHADOW_MAP_SIZE);
  sun.shadow.radius = 5;

  return { ambient, sky, sun, fill };
}

function placeSun(sun: DirectionalLight, center: Vector3, length: number) {
  sun.target.position.copy(center);
  sun.position.copy(center).addScaledVector(SUN_DIRECTION, length);

  const { camera } = sun.shadow;
  camera.left = camera.bottom = -length / 2;
  camera.right = camera.top = length / 2;
  camera.near = length / 100;
  camera.far = length * 4;
  camera.updateProjectionMatrix();
}

/** A dark room with long lamps, only visible in the reflections */
function createReflections(renderer: WebGLRenderer) {
  const room = new Scene();
  const box = new BoxGeometry();
  const addBox = (color: string, brightness: number, size: [number, number, number], position: [number, number, number]) => {
    const material = new MeshBasicMaterial({ color: new Color(color).multiplyScalar(brightness), side: BackSide });
    const mesh = new Mesh(box, material);
    mesh.scale.set(...size);
    mesh.position.set(...position);
    room.add(mesh);
  };

  addBox('#9aa0b4', 0.7, [20, 10, 20], [0, 3, 0]);
  addBox('#4a4e5c', 0.5, [20, 0.2, 20], [0, -1.8, 0]);
  for (const x of [-4.5, 0, 4.5]) addBox('#ffffff', 14, [1, 0.1, 13], [x, 6.5, 0]);
  addBox('#ffffff', 7, [0.1, 1.6, 12], [-9, 3, 0]);
  addBox('#dfe6ff', 7, [0.1, 1.6, 12], [9, 3, 0]);
  addBox('#ffffff', 5, [9, 1.4, 0.1], [0, 3, -9]);

  const generator = new PMREMGenerator(renderer);
  const target = generator.fromScene(room, 0.01);

  room.traverse((object) => {
    if (object instanceof Mesh) (object.material as MeshBasicMaterial).dispose();
  });
  box.dispose();
  generator.dispose();

  return target;
}

type Floor = ReturnType<typeof createFloor>;

function createFloor(uniforms: StreetUniforms, street: Group) {
  const surface = createSurface(uniforms, street);
  const shadow = new Mesh(new CircleGeometry(FLOOR_SIZE, 64), new ShadowMaterial({ opacity: SHADOW_OPACITY, depthWrite: false }));
  shadow.receiveShadow = true;
  const contact = createContactShadow();

  // Before the windows, which are transparent too
  surface.renderOrder = -3;
  shadow.renderOrder = -2;
  contact.renderOrder = -1;

  const group = new Group().add(surface, shadow, contact);
  group.rotation.x = -Math.PI / 2;

  return { group, surface, shadow, contact };
}

function placeFloor({ group, contact }: Floor, box: Box3, size: Vector3) {
  // Everything on the floor is measured in the radius around the model
  const radius = Math.max(Math.hypot(size.x, size.z) * 0.53, size.y * 0.3);

  box.getCenter(group.position);
  // A bit lower, flat models would flicker otherwise
  group.position.y = box.min.y - size.length() * 0.001;
  group.scale.setScalar(radius);
  contact.scale.set((size.x * 1.5) / radius, (size.z * 1.25) / radius, 1);
}

function disposeFloor({ surface, shadow, contact }: Floor) {
  surface.geometry.dispose();
  surface.dispose();
  shadow.geometry.dispose();
  shadow.material.dispose();
  contact.geometry.dispose();
  contact.material.map?.dispose();
  contact.material.dispose();
}

/** Polished floor */
function createSurface(uniforms: StreetUniforms, street: Group) {
  const surface = new Reflector(new CircleGeometry(1, 64), {
    textureWidth: REFLECTION_WIDTH,
    textureHeight: REFLECTION_HEIGHT,
    shader: FLOOR_SHADER,
  });
  const material = surface.material as ShaderMaterial;
  material.transparent = true;
  material.depthWrite = false;
  // Shared with the rest of the street, the reflector only takes copies
  Object.assign(material.uniforms, uniforms);

  const renderReflection = surface.onBeforeRender;
  surface.onBeforeRender = function (renderer, scene, ...rest) {
    // The road reflects nothing
    if (uniforms.streetAmount.value === 1) return;

    const { background } = scene as Scene;
    const { visible } = street;

    // Only the model should be reflected, the background would light up the whole floor
    (scene as Scene).background = null;
    street.visible = false;
    renderReflection.call(this, renderer, scene, ...rest);
    (scene as Scene).background = background;
    street.visible = visible;
  };

  return surface;
}

const FLOOR_SHADER = {
  name: 'StudioFloor',
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    offset: { value: 0 },
    radius: { value: 1 },
    brightness: { value: 1 },
    lightBrightness: { value: 1 },
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    uniform float radius;
    varying vec4 vReflection;
    varying vec2 vPosition;
    ${STREET_VERTEX}

    void main() {
      setStreetPosition();
      vPosition = position.xy * radius;
      vReflection = textureMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float offset;
    uniform float brightness;
    uniform float lightBrightness;
    varying vec4 vReflection;
    varying vec2 vPosition;
    ${STREET_FRAGMENT}
    ${ROAD_FRAGMENT}

    const vec3 FLOOR = vec3(0.012, 0.014, 0.024);
    const vec3 LIGHT = vec3(0.05, 0.057, 0.088);
    const float TILE = ${TILE_SIZE.toFixed(1)};

    // Slightly blurred, as no floor is a perfect mirror
    vec3 getReflection() {
      vec2 center = vReflection.xy / vReflection.w;
      vec3 sum = vec3(0.0);

      for (int x = -2; x <= 2; x++) {
        for (int y = -2; y <= 2; y++) sum += min(texture2D(tDiffuse, center + vec2(x, y) * vec2(0.0011, 0.0024)).rgb, 1.0);
      }

      return sum / 25.0;
    }

    float getLine(float distance, float width, float blur) {
      return (1.0 - smoothstep(width, width + blur * 2.0, abs(distance))) * min(1.0, width / blur + 0.2);
    }

    void main() {
      float radius = length(vPosition);
      vec2 tile = (fract((vPosition + vec2(0.0, offset)) / TILE + 0.5) - 0.5) * TILE;
      // Not measured on the tile, which jumps from one end to the other
      vec2 blur = fwidth(vPosition);
      float seam = max(getLine(tile.x, 0.003, blur.x), getLine(tile.y, 0.003, blur.y));

      vec3 color = FLOOR + LIGHT * lightBrightness * exp(-radius * radius * 0.55);
      color *= (1.0 - seam * 0.4) * brightness;
      color += getReflection() * 0.22;
      color = mix(color, getRoad(), streetAmount);

      float roomFade = 1.0 - smoothstep(1.2, ${FLOOR_SIZE.toFixed(1)}, radius);
      gl_FragColor = vec4(color, max(roomFade * (1.0 - streetAmount), getStreetFade()));

      #include <colorspace_fragment>
    }
  `,
};

/** The room is darkest right below a vehicle, where the light of no lamp gets to */
function createContactShadow() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;

  const context = canvas.getContext('2d')!;
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgb(0 0 0 / 75%)');
  gradient.addColorStop(0.55, 'rgb(0 0 0 / 55%)');
  gradient.addColorStop(1, 'rgb(0 0 0 / 0%)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, canvas.width, canvas.height);

  return new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: new CanvasTexture(canvas), transparent: true, depthWrite: false }));
}

/** Part of the scene, so it is also in the captured images */
function createBackground() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 288;

  const context = canvas.getContext('2d')!;
  const gradient = context.createRadialGradient(256, 110, 0, 256, 130, 330);
  gradient.addColorStop(0, '#353b52');
  gradient.addColorStop(1, '#0e1018');
  context.fillStyle = gradient;
  context.fillRect(0, 0, canvas.width, canvas.height);

  const background = new CanvasTexture(canvas);
  background.colorSpace = SRGBColorSpace;

  return background;
}
