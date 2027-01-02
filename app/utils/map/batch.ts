import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Frustum, InstancedBufferAttribute, InstancedMesh, Matrix4, Sphere, Vector3, type Material } from 'three';
import { addTriangles, type createTextureLoader } from '../model/build';
import type { DffGeometry, DffModel, Frame } from '../model/dff';
import type { MapLamps } from './lamps';
import { getBakedLight } from './light';
import { createMapMaterial, findFadingMaterials } from './materials';
import { isSolid } from './opacity';
import { PLACE_SIZE, toMatrix } from './places';
import type { SceneLook, SceneModel } from './types';

/** Copies for the distance and broken parts are at the same place as the normal ones */
const HIDDEN_PART = /_(?:dam|vlo|lod)$/;
/** Objects that are smaller on the screen are left out, compared to their distance */
const MIN_SIZE = 0.004;
/** Mappers make objects far larger than this to hide them, as they can still be driven on. Here, they would cover half of the map. */
const MAX_SCALE = 1000;

/** All objects with the same model, the graphics card draws them at once */
export type Batch = {
  model: SceneModel;
  meshes: InstancedMesh[];
  /** Can be changed before an update */
  places: Matrix4[];
  /** The object behind an instance, which are only the visible ones */
  getIndex: (instance: number) => number;
  /** Stays the same object, also when it moves */
  getPlace: (instance: number) => Matrix4;
  update: (frustum: Frustum, camera: Vector3, maxDistance: number) => void;
  dispose: () => void;
};

type BatchOptions = { getTexture: ReturnType<typeof createTextureLoader>; look: SceneLook; origin: Vector3; lamps: MapLamps };

/** One for every opacity, which belongs to the material */
export function createBatches(dff: DffModel, model: SceneModel, options: BatchOptions): Batch[] {
  const indexes = Array.from({ length: model.places.length / PLACE_SIZE }, (_, index) => index).filter((index) => model.places[index * PLACE_SIZE + 6]! < MAX_SCALE);
  const getOpacity = (index: number) => {
    const opacity = model.places[index * PLACE_SIZE + 7]!;

    return isSolid(opacity) ? 1 : opacity;
  };
  const opacities = [...new Set(indexes.map(getOpacity))];

  return opacities.map((opacity) =>
    createBatch(
      dff,
      model,
      opacity,
      indexes.filter((index) => getOpacity(index) === opacity),
      options,
    ),
  );
}

function createBatch(dff: DffModel, model: SceneModel, opacity: number, indexes: number[], { getTexture, look, origin, lamps }: BatchOptions): Batch {
  const matrices = new Float32Array(indexes.length * 16);
  const places = indexes.map((index) => toMatrix(model.places, index, origin));
  const visible = new InstancedBufferAttribute(matrices, 16).setUsage(DynamicDrawUsage);

  const meshes = getParts(dff, model).map(({ geometry: source, matrix }) => {
    const light = getBakedLight(source, look);
    const geometry = createGeometry(source, light);
    if (matrix) geometry.applyMatrix4(matrix);
    geometry.computeBoundingSphere();

    const fading = light && findFadingMaterials(source, light);
    const materials = source.materials.map((material, index) => createMapMaterial(material, { model, geometry: source, isBaked: !!light, isFading: !!fading?.has(index), opacity, getTexture }));
    if (!model.isAdditive) materials.forEach(lamps.apply);
    if (source.lights.length) lamps.add(source.lights, matrix ? places.map((place) => place.clone().multiply(matrix)) : places);

    const mesh = new InstancedMesh(geometry, materials, 0);
    mesh.instanceMatrix = visible;
    mesh.frustumCulled = false;
    // Clicks have to reach every object, no matter which ones were visible before
    mesh.boundingSphere = new Sphere(new Vector3(), Infinity);

    return mesh;
  });
  /** Position in `places` of everything that is visible */
  let shownIndexes: number[] = [];

  const bounds = getBounds(meshes);
  const spheres = places.map((place) => bounds.clone().applyMatrix4(place));
  const isSorted = meshes.some(({ material }) => (material as Material[]).some(({ transparent }) => transparent));

  const update = (frustum: Frustum, camera: Vector3, maxDistance: number) => {
    const shown: { index: number; distance: number }[] = [];

    for (const [index, sphere] of spheres.entries()) {
      const distance = sphere.center.distanceTo(camera);
      if (distance - sphere.radius > maxDistance || sphere.radius < distance * MIN_SIZE || !frustum.intersectsSphere(sphere)) continue;

      shown.push({ index, distance });
    }

    // What shines through has to be drawn before
    if (isSorted) shown.sort((a, b) => b.distance - a.distance);
    shownIndexes = shown.map(({ index }) => index);
    for (const [position, { index }] of shown.entries()) places[index]!.toArray(matrices, position * 16);

    visible.clearUpdateRanges();
    visible.addUpdateRange(0, shown.length * 16);
    visible.needsUpdate = true;

    for (const mesh of meshes) {
      mesh.count = shown.length;
      mesh.visible = shown.length > 0;
    }
  };

  const dispose = () => {
    for (const mesh of meshes) {
      mesh.geometry.dispose();
      (mesh.material as Material[]).forEach((material) => material.dispose());
      mesh.dispose();
    }
  };

  return { model, meshes, places, getIndex: (instance) => indexes[shownIndexes[instance]!]!, getPlace: (instance) => places[shownIndexes[instance]!]!, update, dispose };
}

type Part = { geometry: DffGeometry; matrix?: Matrix4 };

function getParts({ atomics, geometries, frames }: DffModel, { hasParts }: SceneModel): Part[] {
  return atomics.flatMap(({ frame, geometry: index }) => {
    const geometry = geometries[index];
    if (!geometry?.positions.length || !geometry.triangles.length || HIDDEN_PART.test(frames[frame]?.name ?? '')) return [];

    return [{ geometry, matrix: hasParts ? getMatrix(frames, frame) : undefined }];
  });
}

/** Only for objects with moving parts, the game ignores the place inside of all other models */
function getMatrix(frames: Frame[], index: number) {
  const matrix = new Matrix4();
  // The first one is replaced with the place of the object
  for (let frame = frames[index], steps = 0; frame && frame.parent >= 0 && steps < frames.length; frame = frames[frame.parent], steps++) {
    const [rx, ry, rz, ux, uy, uz, ax, ay, az] = frame.rotation as [number, number, number, number, number, number, number, number, number];
    const [x, y, z] = frame.position as [number, number, number];
    matrix.premultiply(new Matrix4().set(rx, ux, ax, x, ry, uy, ay, y, rz, uz, az, z, 0, 0, 0, 1));
  }

  return matrix;
}

function createGeometry(source: DffGeometry, light?: Float32Array) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(source.positions, 3));
  if (source.uvs) geometry.setAttribute('uv', new BufferAttribute(source.uvs, 2));
  if (light) geometry.setAttribute('color', new BufferAttribute(light, 4));

  addTriangles(geometry, source);

  // The baked light doesn't need them
  if (!light && source.normals) geometry.setAttribute('normal', new BufferAttribute(source.normals, 3));
  else if (!light) geometry.computeVertexNormals();

  return geometry;
}

function getBounds(meshes: InstancedMesh[]) {
  const bounds = new Sphere();
  for (const { geometry } of meshes) bounds.union(geometry.boundingSphere!);

  return bounds;
}
