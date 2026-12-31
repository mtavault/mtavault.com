import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  type BufferGeometry,
  type Texture,
  type Vector3,
} from 'three';
import { toView } from './places';
import type { SceneMarker } from './types';

const GLOW_SIZE = 128;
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
    arrow: new ConeGeometry(0.5, 1, 24).rotateX(Math.PI).translate(0, 0.5, 0),
    ring: new TorusGeometry(1, 0.06, 12, 48),
    cylinder: new CylinderGeometry(0.5, 0.5, 1, 32, 1, true).translate(0, 0.5, 0),
  };

  for (const marker of markers) {
    if (marker.type === 'corona') {
      const corona = createCorona(marker, glow, toView(marker.position, origin));
      coronas.push(corona);
      group.add(corona.sprite);
      continue;
    }

    const mesh = new Mesh(shapes[marker.type] ?? shapes.cylinder, createMaterial(marker));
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

const createMaterial = ({ color }: SceneMarker) => new MeshBasicMaterial({ color: getColor(color), opacity: getAlpha(color), transparent: true, depthWrite: false, side: DoubleSide });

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
