import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TorusGeometry,
  type BufferGeometry,
  type Texture,
  type Vector3,
} from 'three';
import { toView } from './places';
import type { SceneMarker } from './types';

const GLOW_SIZE = 128;

/** Pixels from one end to the other */
const GRADIENT_SIZE = 64;
/** The same as in the texture of the game, the other end is solid */
const MIN_MARKER_ALPHA = 34;
const MARKER_LIGHT = 2.1;

const DEFAULT_ALPHA = 0.8;

/** Meters. MTA uses the same ones, and fades them out over the second half of the distance. */
const CORONA_DISTANCE = 450;
/** Drawn closer to the camera, so a corona is not hidden by the object it is placed in */
const CORONA_PULL = 1.5;

/** Glowing lights, arrows and checkpoints */
export function createMarkers(markers: SceneMarker[], origin: Vector3) {
  const group = new Group();
  const glow = createGlow();
  const coronas: ReturnType<typeof createCorona>[] = [];
  let gameGlow: Texture | undefined;
  /** One unit large, with the ground at the origin */
  const shapes: Record<string, BufferGeometry> = {
    arrow: new ConeGeometry(0.44, 1.31, 24, 1, true).rotateX(Math.PI).translate(0, -0.365, 0),
    ring: new TorusGeometry(1, 0.06, 12, 48),
    // Turned around, as it is solid at the bottom like the arrow is at its tip
    cylinder: new CylinderGeometry(0.5, 0.5, 1, 32, 1, true).rotateX(Math.PI).translate(0, 0.5, 0),
  };
  /** By color, a map can have many markers */
  const gradients = new Map<string, CanvasTexture>();

  const createShapeMaterial = ({ type, color }: SceneMarker) => {
    const material = new MeshBasicMaterial({ opacity: getAlpha(color), transparent: true, depthWrite: false, side: DoubleSide });
    if (type === 'ring') {
      material.color = getColor(color);
      return material;
    }

    const key = color.slice(0, 7);
    const gradient = gradients.get(key) ?? createGradient(key);
    gradients.set(key, gradient);
    material.map = gradient;

    return material;
  };

  for (const marker of markers) {
    if (marker.type === 'corona') {
      const corona = createCorona(marker, glow, toView(marker.position, origin));
      coronas.push(corona);
      group.add(corona.sprite);
      continue;
    }

    const mesh = new Mesh(shapes[marker.type] ?? shapes.cylinder, createShapeMaterial(marker));
    mesh.position.copy(toView(marker.position, origin));
    mesh.scale.setScalar(marker.size);
    group.add(mesh);
  }

  return {
    group,

    update(camera: Vector3, maxDistance: number) {
      for (const object of group.children) object.visible = object.position.distanceTo(camera) < maxDistance;
      for (const corona of coronas) corona.update(camera);
    },

    /** The glow of the game instead of the drawn one */
    setGlow(texture: Texture) {
      for (const { sprite } of coronas) sprite.material.map = texture;
      gameGlow = texture;
    },

    dispose() {
      glow.dispose();
      gameGlow?.dispose();
      gradients.forEach((gradient) => gradient.dispose());
      Object.values(shapes).forEach((shape) => shape.dispose());
      for (const object of group.children) ((object as Mesh | Sprite).material as MeshBasicMaterial | SpriteMaterial).dispose();
    },
  };
}

const getColor = (color: string) => new Color(color.slice(0, 7));

const getAlpha = (color: string) => (color.length > 7 ? Number.parseInt(color.slice(7), 16) / 255 : DEFAULT_ALPHA);

function createCorona({ color, size }: SceneMarker, map: CanvasTexture, place: Vector3) {
  const opacity = getAlpha(color);
  const sprite = new Sprite(new SpriteMaterial({ map, color: getColor(color), blending: AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
  // The size is measured from the center
  sprite.scale.setScalar(size * 2);
  // Like in the game, after water and glass, which would cover it otherwise
  sprite.renderOrder = 1;

  return {
    sprite,

    update(camera: Vector3) {
      const distance = place.distanceTo(camera);
      sprite.visible = distance > CORONA_PULL && distance < CORONA_DISTANCE;
      sprite.position.copy(place).lerp(camera, CORONA_PULL / Math.max(distance, CORONA_PULL));
      sprite.material.opacity = opacity * Math.min((1 - distance / CORONA_DISTANCE) * 2, 1);
    },
  };
}

/** The game lights its markers so much that their color is almost white where they are solid, and only clear where they fade out */
function createGradient(color: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = GRADIENT_SIZE;

  const channels = [1, 3, 5].map((start) => Number.parseInt(color.slice(start, start + 2), 16));
  const highest = Math.max(...channels, 1);
  // Without most of its gray, but as bright as before
  const gray = Math.min(...channels) * 0.8;
  const bright = channels.map((channel) => channel * MARKER_LIGHT);
  const clear = channels.map((channel) => ((channel - gray) / Math.max(highest - gray, 1)) * highest * 1.2);

  const context = canvas.getContext('2d')!;
  const image = context.createImageData(1, GRADIENT_SIZE);
  for (let y = 0; y < GRADIENT_SIZE; y++) {
    // From the solid to the faded end
    const share = y / (GRADIENT_SIZE - 1);
    const clearness = MathUtils.smoothstep(share, 0.55, 0.85);
    image.data.set([...bright.map((channel, index) => MathUtils.lerp(Math.min(channel, 255), Math.min(clear[index]!, 255), clearness)), MathUtils.lerp(255, MIN_MARKER_ALPHA, share)], y * 4);
  }
  context.putImageData(image, 0, 0);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;

  return texture;
}

function createGlow() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = GLOW_SIZE;

  const context = canvas.getContext('2d')!;
  const center = GLOW_SIZE / 2;
  const gradient = context.createRadialGradient(center, center, 0, center, center, center);
  gradient.addColorStop(0, 'rgb(255 255 255 / 1)');
  gradient.addColorStop(0.25, 'rgb(255 255 255 / 0.45)');
  gradient.addColorStop(1, 'rgb(255 255 255 / 0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, GLOW_SIZE, GLOW_SIZE);

  return new CanvasTexture(canvas);
}
