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
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  ShadowMaterial,
  SRGBColorSpace,
  Vector3,
  type Object3D,
  type WebGLRenderer,
} from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

/** Where the sun comes from, so that the shadow falls to the side and stays visible from the front */
const SUN_DIRECTION = new Vector3(0.55, 1, -0.5).normalize();
const SHADOW_MAP_SIZE = 2048;
const DARK_BRIGHTNESS = 0.35;

/** Compared to the ring around the model */
const FLOOR_SIZE = 4;
const TILE_SIZE = 0.5;
const REFLECTION_WIDTH = 1024;
const REFLECTION_HEIGHT = 576;

/** The room around the model: background, floor, lights and what shiny surfaces reflect */
export function createStudio(renderer: WebGLRenderer, scene: Scene) {
  const background = createBackground();
  const reflections = createReflections(renderer);
  const lights = createLights();
  const floor = createFloor();

  scene.background = background;
  scene.environment = reflections.texture;
  scene.add(lights.ambient, lights.sky, lights.sun, lights.sun.target, lights.fill, floor.group);

  return {
    /**
     * Vehicles are also lit by what they reflect. Everything else has no reflections and needs more light from all sides.
     * The room gets darker for the lights of a vehicle, they would hardly be visible otherwise.
     */
    setLight(isVehicle: boolean, isDark = false) {
      const brightness = isDark ? DARK_BRIGHTNESS : 1;

      lights.ambient.intensity = isVehicle ? 0 : 1.3;
      lights.sky.intensity = (isVehicle ? 0.4 : 1.4) * brightness;
      lights.sun.intensity = (isVehicle ? 1.6 : 1.7) * brightness;
      lights.fill.intensity = (isVehicle ? 0.5 : 0.8) * brightness;
      floor.contact.visible = isVehicle;

      scene.environmentIntensity = 0.5 * brightness;
      scene.backgroundIntensity = brightness;
      (floor.surface.material as ShaderMaterial).uniforms.brightness!.value = brightness;
    },

    /** Puts the floor below the model and lets the sun shine on all of it */
    place(model: Object3D) {
      const box = new Box3().setFromObject(model);
      const size = box.getSize(new Vector3());
      const center = box.getCenter(new Vector3());
      const length = size.length();

      placeFloor(floor, box, size);
      placeSun(lights.sun, center, length);
    },

    /** Moves the tiles, as if the model had driven this far */
    drive(distance: number) {
      const { uniforms } = floor.surface.material as ShaderMaterial;
      uniforms.offset!.value = (distance / floor.group.scale.y) % TILE_SIZE;
    },

    dispose() {
      background.dispose();
      reflections.dispose();
      lights.sun.dispose();
      disposeFloor(floor);
    },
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

function createFloor() {
  const surface = createSurface();
  const shadow = new Mesh(new CircleGeometry(FLOOR_SIZE, 64), new ShadowMaterial({ opacity: 0.5, depthWrite: false }));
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
  // Everything on the floor is measured in the radius of the ring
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

/** Polished floor with a ring of light. It is only visible from above, so the lower side of a model can still be seen. */
function createSurface() {
  const surface = new Reflector(new CircleGeometry(FLOOR_SIZE, 64), {
    textureWidth: REFLECTION_WIDTH,
    textureHeight: REFLECTION_HEIGHT,
    shader: FLOOR_SHADER,
  });
  const material = surface.material as ShaderMaterial;
  material.transparent = true;
  material.depthWrite = false;

  const renderReflection = surface.onBeforeRender;
  surface.onBeforeRender = function (renderer, scene, ...rest) {
    const { background } = scene as Scene;

    // Only the model should be reflected, the background would light up the whole floor
    (scene as Scene).background = null;
    renderReflection.call(this, renderer, scene, ...rest);
    (scene as Scene).background = background;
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
    brightness: { value: 1 },
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vReflection;
    varying vec2 vPosition;

    void main() {
      vPosition = position.xy;
      vReflection = textureMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float offset;
    uniform float brightness;
    varying vec4 vReflection;
    varying vec2 vPosition;

    const vec3 FLOOR = vec3(0.012, 0.014, 0.024);
    const vec3 LIGHT = vec3(0.05, 0.057, 0.088);
    const vec3 RING = vec3(0.55, 0.6, 0.78);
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
      float ring = getLine(radius - 1.0, 0.0035, fwidth(radius));
      float glow = exp(-abs(radius - 1.0) * 14.0);

      vec3 color = FLOOR + LIGHT * exp(-radius * radius * 0.55);
      color *= (1.0 - seam * 0.4) * brightness;
      color += getReflection() * 0.22;
      color += RING * (ring * 0.5 + glow * 0.035) * brightness;

      gl_FragColor = vec4(color, 1.0 - smoothstep(1.2, ${FLOOR_SIZE.toFixed(1)}, radius));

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
