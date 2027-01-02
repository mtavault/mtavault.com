import { CanvasTexture, Group, InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry, Vector3 } from 'three';

const TEXTURE_SIZE = 128;
const OPACITY = 0.75;
/** Softer than the edge of the vehicle, so it has to be larger */
const SCALE = 1.35;
/** Meters above the ground, both would flicker otherwise */
const GAP = 0.03;

/** After water and other see-through roads, which would cover it, and before the coronas */
const ORDER = 0.5;

/** Where a vehicle is, and how far the ground is below its center */
type ShadowPlace = { matrix: Matrix4; distance: number; width: number; length: number };

/** Soft and dark below every vehicle, they would seem to float otherwise */
export function createVehicleShadows() {
  const group = new Group();
  const geometry = new PlaneGeometry();
  const material = new MeshBasicMaterial({
    color: '#000000',
    map: createTexture(),
    opacity: OPACITY,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
  });
  let mesh: InstancedMesh | undefined;

  return {
    group,

    show(places: ShadowPlace[]) {
      mesh?.dispose();
      group.clear();
      mesh = new InstancedMesh(geometry, material, places.length);
      mesh.frustumCulled = false;
      mesh.renderOrder = ORDER;
      places.forEach(({ matrix, distance, width, length }, index) => {
        const ground = new Matrix4().makeTranslation(0, 0, GAP - distance).scale(new Vector3(width * SCALE, length * SCALE, 1));
        mesh!.setMatrixAt(index, matrix.clone().multiply(ground));
      });
      group.add(mesh);
    },

    dispose() {
      mesh?.dispose();
      geometry.dispose();
      material.map?.dispose();
      material.dispose();
    },
  };
}

/** Dark below the vehicle, and fades out around it */
function createTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = TEXTURE_SIZE;

  const context = canvas.getContext('2d')!;
  const image = context.createImageData(TEXTURE_SIZE, TEXTURE_SIZE);
  const getFade = (pixel: number) => {
    const edge = 1 - Math.abs((pixel + 0.5) / TEXTURE_SIZE - 0.5) * 2;
    const share = Math.min(edge / 0.5, 1);

    return share * share * (3 - 2 * share);
  };

  for (let y = 0; y < TEXTURE_SIZE; y++) {
    for (let x = 0; x < TEXTURE_SIZE; x++) image.data[(y * TEXTURE_SIZE + x) * 4 + 3] = getFade(x) * getFade(y) * 255;
  }
  context.putImageData(image, 0, 0);

  return new CanvasTexture(canvas);
}
