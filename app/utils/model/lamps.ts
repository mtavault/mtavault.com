import {
  AdditiveBlending,
  Box3,
  CanvasTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Triangle,
  Vector3,
  type BufferGeometry,
  type Material,
  type Object3D,
} from 'three';

type LampType = 'head' | 'tail';
type Lamp = {
  type: LampType;
  position: Vector3;
  /** Compared to the largest lamp of this type on the same side */
  size: number;
};
type Surface = { box: Box3; center: Vector3; area: number };

/** The game recognizes the lights of a vehicle by these colors, left and right have their own */
const LAMP_COLORS: Record<string, LampType> = { '255,175,0': 'head', '0,255,200': 'head', '185,255,0': 'tail', '255,60,0': 'tail' };

/** Sizes in meters, the front of a vehicle points to -Z */
const LAMPS = {
  head: { direction: -1, color: '#fff1d6', emission: 2.2, glow: 1.5, beam: { width: 5.5, length: 6.5, opacity: 0.45 } },
  tail: { direction: 1, color: '#ff1d14', emission: 1.6, glow: 0.9, beam: { width: 2.4, length: 1.8, opacity: 0.3 } },
};

/** Surfaces closer than this (in meters) belong to the same lamp */
const LAMP_GAP = 0.05;
const MIN_GLOW_SIZE = 0.25;

export const getLampType = (color: string): LampType | undefined => LAMP_COLORS[color];

/** Lets the lamps of a vehicle shine, undefined if it has none */
export function createLamps(model: Object3D, floorHeight: number) {
  const materials = getLampMaterials(model);
  const lamps = findLamps(model);
  if (!lamps.length) return;

  const glowTexture = createTexture((x, y) => Math.max(1 - Math.hypot(x, y), 0) ** 3);
  // Starts narrow at the lamp and gets wider and weaker
  const beamTexture = createTexture((x, y) => {
    const distance = (1 - y) / 2;
    const width = 0.13 + distance * 0.8;

    return Math.exp(-((x / width) ** 2) * 3) * Math.min(distance * 12, 1) * (1 - distance) ** 1.6;
  });

  const group = new Group();
  group.visible = false;
  for (const lamp of lamps) {
    group.add(createGlow(lamp, glowTexture));
    // Small ones like fog lights only glow
    if (lamp.size === 1) group.add(createBeam(lamp, beamTexture, floorHeight));
  }

  return {
    group,

    toggle(isOn: boolean) {
      group.visible = isOn;
      for (const { material, type } of materials) material.emissive.set(isOn ? LAMPS[type].color : '#000000');
    },

    dispose() {
      glowTexture.dispose();
      beamTexture.dispose();
      group.traverse((object) => {
        if (object instanceof Sprite) object.material.dispose();
        if (!(object instanceof Mesh)) return;

        object.geometry.dispose();
        object.material.dispose();
      });
    },
  };
}

/** Prepares a material that can be turned on later */
export function setLampType(material: Material, type: LampType) {
  if (!(material instanceof MeshStandardMaterial)) return;

  material.userData.lamp = type;
  material.emissiveMap = material.map;
  material.emissiveIntensity = LAMPS[type].emission;
}

function getLampMaterials(model: Object3D) {
  const lamps: { material: MeshStandardMaterial; type: LampType }[] = [];

  model.traverse((object) => {
    if (!(object instanceof Mesh)) return;

    for (const material of [object.material].flat()) if (material.userData.lamp) lamps.push({ material, type: material.userData.lamp });
  });

  return lamps;
}

/** The lamps are where the surfaces with their materials are */
function findLamps(model: Object3D): Lamp[] {
  const surfaces = new Map<string, { type: LampType; surfaces: Surface[] }>();

  model.traverse((object) => {
    if (!(object instanceof Mesh)) return;

    const materials: Material[] = [object.material].flat();

    for (const { start, count, materialIndex } of (object.geometry as BufferGeometry).groups) {
      const type: LampType | undefined = materials[materialIndex ?? 0]?.userData.lamp;
      if (!type) continue;

      for (const surface of getSurfaces(object, start, count)) {
        const side = `${type}/${surface.center.x < 0 ? 'left' : 'right'}`;
        const existing = surfaces.get(side);

        if (existing) existing.surfaces.push(surface);
        else surfaces.set(side, { type, surfaces: [surface] });
      }
    }
  });

  return [...surfaces.values()].flatMap(({ type, surfaces }) => {
    const lamps = joinSurfaces(surfaces);
    const largest = Math.max(...lamps.map(({ area }) => area));

    return lamps.map(({ center, area }) => ({ type, position: center, size: Math.sqrt(area / largest) }));
  });
}

/** Every triangle with its place in the world */
function getSurfaces({ geometry, matrixWorld }: Mesh, start: number, count: number): Surface[] {
  const position = geometry.attributes.position!;
  const surfaces: Surface[] = [];

  for (let i = start; i < start + count; i += 3) {
    const corners = [0, 1, 2].map((corner) => new Vector3().fromBufferAttribute(position, geometry.index!.getX(i + corner)).applyMatrix4(matrixWorld));
    const triangle = new Triangle(corners[0], corners[1], corners[2]);
    const area = triangle.getArea();
    if (area > 0) surfaces.push({ box: new Box3().setFromPoints(corners), center: triangle.getMidpoint(new Vector3()), area });
  }

  return surfaces;
}

/** One side can have several lamps, like headlights and fog lights. The middle between them would be somewhere on the bumper. */
function joinSurfaces(surfaces: Surface[]) {
  let lamps: Surface[] = [];

  for (const surface of surfaces) {
    const reach = surface.box.clone().expandByScalar(LAMP_GAP);
    const isClose = ({ box }: Surface) => box.intersectsBox(reach);

    lamps = [...lamps.filter((lamp) => !isClose(lamp)), lamps.filter(isClose).reduce(joinSurface, surface)];
  }

  return lamps;
}

function joinSurface(first: Surface, second: Surface): Surface {
  const area = first.area + second.area;

  return { box: first.box.clone().union(second.box), center: first.center.clone().lerp(second.center, second.area / area), area };
}

/** What a camera sees when it looks into a lamp, so it fades when looking from the side */
function createGlow({ type, position, size }: Lamp, map: CanvasTexture) {
  const { color, glow, direction } = LAMPS[type];
  const material = new SpriteMaterial({ map, color, blending: AdditiveBlending, transparent: true, depthWrite: false, depthTest: false });
  const sprite = new Sprite(material);
  const view = new Vector3();

  sprite.position.copy(position);
  sprite.scale.setScalar(glow * Math.max(size, MIN_GLOW_SIZE));
  sprite.renderOrder = 1;
  sprite.onBeforeRender = (_renderer, _scene, camera) => {
    view.setFromMatrixPosition(camera.matrixWorld).sub(position).normalize();
    material.opacity = Math.max(view.z * direction, 0) ** 0.7;
  };

  return sprite;
}

/** The light on the floor. Real lights would need a real floor, this one is only a picture. */
function createBeam({ type, position }: Lamp, map: CanvasTexture, floorHeight: number) {
  const { color, direction, beam } = LAMPS[type];
  const material = new MeshBasicMaterial({ map, color, opacity: beam.opacity, blending: AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false });
  const mesh = new Mesh(new PlaneGeometry(beam.width, beam.length), material);

  mesh.rotation.set(-Math.PI / 2, 0, direction < 0 ? Math.PI : 0);
  mesh.position.set(position.x, floorHeight, position.z + (direction * beam.length) / 2);
  mesh.renderOrder = -1;

  return mesh;
}

/** Draws a picture out of a brightness for every point from -1 to 1 */
function createTexture(getBrightness: (x: number, y: number) => number) {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;

  const context = canvas.getContext('2d')!;
  const image = context.createImageData(size, size);

  for (let i = 0; i < size * size; i++) {
    const x = ((i % size) + 0.5) / (size / 2) - 1;
    const y = 1 - (Math.floor(i / size) + 0.5) / (size / 2);
    const brightness = getBrightness(x, y) * 255;

    image.data.set([brightness, brightness, brightness, 255], i * 4);
  }

  context.putImageData(image, 0, 0);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;

  return texture;
}
