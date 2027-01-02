import {
  AdditiveBlending,
  Box3,
  BufferAttribute,
  BufferGeometry,
  Color,
  DataTexture,
  DoubleSide,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  MirroredRepeatWrapping,
  ClampToEdgeWrapping,
  Object3D,
  Quaternion,
  RepeatWrapping,
  SRGBColorSpace,
  Vector3,
  type Material,
  type Texture,
  type Wrapping,
} from 'three';
import type { DffGeometry, DffMaterial, DffModel, DffTexture, Frame } from './dff';
import { getLampType, removeFogLamps, setLampType } from './lamps';
import { markAsNight, setLights } from './light-effects';
import { DEFAULT_PAINT, markAsPaint } from './paint';
import { getSteeringWheel, STEERING_TEXTURE } from './steering-wheel';
import type { TextureImage } from './txd';
import { getTyre, TYRE_TEXTURE } from './tyre';

/** The game replaces these with the paint and the state of the lights */
const VEHICLE_COLORS: Record<string, string> = {
  '60,255,0': DEFAULT_PAINT,
  '255,0,175': '#2b2e36',
  '0,255,255': '#2b2e36',
  '255,0,255': '#2b2e36',
  '255,175,0': '#dfe4ee',
  '0,255,200': '#dfe4ee',
  '185,255,0': '#8a0d12',
  '255,60,0': '#8a0d12',
};
const PAINT = ['60,255,0', '255,0,175', '0,255,255', '255,0,255'];
/** Any other paint would cover the colors of a livery */
const LIVERY_COLORS: Record<string, string> = { ...VEHICLE_COLORS, ...Object.fromEntries(PAINT.map((key) => [key, '#ffffff'])) };

/** Textures made for paint are gray. The difference between the channels tells if a pixel has its own color, and a livery has many of them. */
const MIN_COLOR_DIFFERENCE = 40;
const MIN_COLORED_SHARE = 0.1;

/** Textures every vehicle can use. They are part of the game and missing in the files. */
const GAME_TEXTURES: [RegExp, string][] = [
  [/tyre|tire/, '#17181b'],
  // Real lights have their own colors above, what is left are mirrors
  [/light/, '#8b919c'],
  [/plate/, '#c9cac6'],
  [/./, '#35383f'],
];
const GLASS_COLOR = '#14181d';

/** Broken parts and copies for the distance are at the same place as the normal ones, and only one extra is used at a time */
const HIDDEN_PART = /_(?:dam|vlo|lod)$|^extra[2-9]$/;
const WHEEL_DUMMY = /^wheel_([lr])[fmb]_dummy$/;
const MAIN_WHEEL = 'wheel_rf_dummy';
const BIKE_WHEEL = /^wheel_(?:front|rear)$/;

/** Every skin of the game uses these numbers */
const Bone = { PELVIS: 1, HEAD: 5, LEFT_LEG: 41, RIGHT_LEG: 51 };

/** Below this, the baked light is empty and would make the whole model black */
const MIN_BRIGHTNESS = 8;

/** The game adds its daylight to the baked light, without it most objects would be too dark. The tint of the baked light stays the same. */
const DAYLIGHT = 0.4;
/** For models that only have baked light and no normals. It already contains the sun, all of the light in the room would be too much. */
const BAKED_BRIGHTNESS = 0.55;
/** The light of the night is much darker, but often has more of the real tint */
const NIGHT_STRENGTH = 2;
/** Almost black light has no visible tint */
const MIN_LIGHT = 4;

const WRAPPINGS: Record<number, Wrapping> = { 2: MirroredRepeatWrapping, 3: ClampToEdgeWrapping, 4: ClampToEdgeWrapping };

type Textures = Map<string, TextureImage>;

export const isVehicleModel = ({ frames }: DffModel) => frames.some(({ name }) => WHEEL_DUMMY.test(name) || name === 'chassis_dummy');

/** Boats have no wheels, so their content doesn't tell that they are vehicles */
export function buildModel(model: DffModel, images: Textures, isVehicle = isVehicleModel(model)): Group {
  const getTexture = createTextureLoader(isVehicle ? addGameTextures(images) : images);
  const lights = model.geometries.flatMap((geometry) => geometry.lights);
  const vehicleColors = isVehicle ? getVehicleColors(model, images) : {};
  const objects = model.frames.map(createObject);
  const group = new Group();

  model.frames.forEach((frame, index) => (objects[frame.parent] ?? group).add(objects[index]!));

  for (const { frame, geometry } of model.atomics) {
    const source = model.geometries[geometry];
    const parent = objects[frame];
    if (!source?.positions.length || !source.triangles.length || !parent || HIDDEN_PART.test(parent.name)) continue;

    const materials = source.materials.map((material) => createMaterial(material, source, getTexture, isVehicle, vehicleColors));
    const mesh = new Mesh(createGeometry(source), materials);
    // Light goes through windows
    mesh.castShadow = materials.some((material) => !material.transparent);
    parent.add(mesh);
    if (lights.length && source.nightColors) mesh.add(createNightMesh(mesh.geometry, source.nightColors, materials));
    if (source.bones) standUp(mesh, source.bones, model.frames);
  }

  if (isVehicle) addWheels(group);
  // Some are stored in a wheel, but the game always measures from the center of the model
  setLights(group, lights);

  // Up is Z in the game and Y in the browser
  group.rotation.x = -Math.PI / 2;
  group.updateMatrixWorld(true);
  if (isVehicle) removeFogLamps(group);

  return group;
}

/** Textures in the files come last, so they replace the drawn ones */
const addGameTextures = (images: Textures): Textures => new Map([[STEERING_TEXTURE, getSteeringWheel()], [TYRE_TEXTURE, getTyre()], ...images]);

export function disposeModel(group: Object3D) {
  group.traverse((object) => {
    if (!(object instanceof Mesh)) return;

    object.geometry.dispose();
    getMaterials(object).forEach((material) => {
      if (material instanceof MeshLambertMaterial || material instanceof MeshStandardMaterial) material.map?.dispose();
      material.dispose();
    });
  });
}

export const getMaterials = (mesh: Mesh): Material[] => [mesh.material].flat();

export function getTextures(group: Object3D) {
  const textures = new Set<Texture>();

  group.traverse((object) => {
    if (!(object instanceof Mesh)) return;

    for (const material of getMaterials(object)) {
      const hasMap = material instanceof MeshBasicMaterial || material instanceof MeshLambertMaterial || material instanceof MeshStandardMaterial;
      if (hasMap && material.map) textures.add(material.map);
    }
  });

  return textures;
}

function createObject(frame: Frame) {
  const object = new Object3D();
  const [rx, ry, rz, ux, uy, uz, ax, ay, az] = frame.rotation as [number, number, number, number, number, number, number, number, number];
  const [x, y, z] = frame.position as [number, number, number];

  object.name = frame.name;
  new Matrix4().set(rx, ux, ax, x, ry, uy, ay, y, rz, uz, az, z, 0, 0, 0, 1).decompose(object.position, object.quaternion, object.scale);

  return object;
}

/** Many skins were made lying down, in the game their animation lets them stand. The position of the bones tells where up is. */
function standUp(mesh: Mesh, bones: Float32Array[], frames: Frame[]) {
  const idsByIndex = frames.find((frame) => frame.bone?.idsByIndex.size)?.bone?.idsByIndex;
  const positions = new Map(bones.map((bone, index) => [idsByIndex?.get(index), getBonePosition(bone)]));
  const [pelvis, head, leftLeg, rightLeg] = [Bone.PELVIS, Bone.HEAD, Bone.LEFT_LEG, Bone.RIGHT_LEG].map((id) => positions.get(id));
  if (!pelvis || !head || !leftLeg || !rightLeg) return;

  const up = head.sub(pelvis).normalize();
  const forward = up.clone().cross(rightLeg.sub(leftLeg)).normalize();
  if (!up.length() || !forward.length()) return;

  const right = forward.clone().cross(up);
  const rotation = new Matrix4().makeBasis(right, forward, up).transpose();

  mesh.parent!.updateWorldMatrix(true, false);
  mesh.applyMatrix4(mesh.parent!.matrixWorld.clone().invert().multiply(rotation));
}

function getBonePosition(inverted: Float32Array) {
  const matrix = new Matrix4().fromArray(inverted);
  // The game leaves random numbers in the last row
  [matrix.elements[3], matrix.elements[7], matrix.elements[11], matrix.elements[15]] = [0, 0, 0, 1];

  return new Vector3().setFromMatrixPosition(matrix.invert());
}

/** Vehicles only contain one wheel, the game copies it to the other places */
function addWheels(group: Group) {
  const dummies: Object3D[] = [];
  group.traverse((object) => {
    if (WHEEL_DUMMY.test(object.name)) dummies.push(object);
  });
  dummies.forEach(centerWheel);

  const wheel = dummies.find((dummy) => dummy.name === MAIN_WHEEL);
  if (!wheel || !hasMesh(wheel)) return;

  for (const dummy of dummies) {
    if (hasMesh(dummy)) continue;

    const copy = new Group().add(...wheel.children.map((child) => child.clone()));
    if (dummy.name.match(WHEEL_DUMMY)?.[1] === 'l') copy.rotation.z = Math.PI;

    dummy.add(copy);
  }
}

/** Lets the wheels roll forward by a distance, undefined if there are none */
export function createWheelRoller(group: Object3D) {
  const wheels = group
    .getObjectsByProperty('visible', true)
    .filter((object) => (WHEEL_DUMMY.test(object.name) || BIKE_WHEEL.test(object.name)) && hasMesh(object))
    .map((object) => {
      // Dummies can be turned in any direction, but all wheels turn around the axis from the left to the right of the vehicle
      const axis = new Vector3(-1, 0, 0).transformDirection(object.parent!.matrixWorld.clone().invert());
      const radius = Math.max(new Box3().setFromObject(object).getSize(new Vector3()).y / 2, 0.01);

      return { object, axis, radius, start: object.quaternion.clone() };
    });
  if (!wheels.length) return;

  const rotation = new Quaternion();

  return (distance: number) => {
    for (const { object, axis, radius, start } of wheels) object.quaternion.copy(rotation.setFromAxisAngle(axis, distance / radius)).multiply(start);
  };
}

/** Some wheels are stored with an offset, but the game puts them exactly on their dummy */
function centerWheel(dummy: Object3D) {
  dummy.traverse((object) => {
    if (object === dummy) return;

    object.position.set(0, 0, 0);
    object.quaternion.identity();
    object.scale.set(1, 1, 1);
  });
}

/** How the model looks at night, on top of the dark one. This way, only the lit parts shine. */
function createNightMesh(day: BufferGeometry, colors: Uint8Array, dayMaterials: Material[]) {
  const geometry = new BufferGeometry();
  const color = new Color();
  const linear = new Float32Array((colors.length / 4) * 3);

  for (let i = 0; i < colors.length / 4; i++) {
    color.setRGB(colors[i * 4]! / 255, colors[i * 4 + 1]! / 255, colors[i * 4 + 2]! / 255, SRGBColorSpace).toArray(linear, i * 3);
  }

  for (const name of ['position', 'uv']) if (day.attributes[name]) geometry.setAttribute(name, day.attributes[name]);
  geometry.setAttribute('color', new BufferAttribute(linear, 3));
  geometry.setIndex(day.index);
  for (const { start, count, materialIndex } of day.groups) geometry.addGroup(start, count, materialIndex);

  const materials = dayMaterials.map((material) => {
    const map = material instanceof MeshLambertMaterial || material instanceof MeshStandardMaterial ? material.map : null;

    return new MeshBasicMaterial({
      map,
      vertexColors: true,
      side: DoubleSide,
      alphaTest: material.alphaTest,
      opacity: material.opacity,
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
      // It is at the same place as the dark one
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
  });

  const mesh = new Mesh(geometry, materials);
  markAsNight(mesh);

  return mesh;
}

const hasMesh = (object: Object3D) => object.getObjectsByProperty('isMesh', true).length > 0;

function createGeometry(source: DffGeometry) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(source.positions, 3));
  if (source.uvs) geometry.setAttribute('uv', new BufferAttribute(source.uvs, 2));
  if (hasBakedLight(source)) geometry.setAttribute('color', new BufferAttribute(toLinearColors(source), 3));

  addTriangles(geometry, source);

  if (source.normals) geometry.setAttribute('normal', new BufferAttribute(source.normals, 3));
  else geometry.computeVertexNormals();

  return geometry;
}

/** Sorted by material, as every group is drawn on its own */
export function addTriangles(geometry: BufferGeometry, { triangles, triangleMaterials, materials }: DffGeometry) {
  const index = new Uint32Array(triangles.length);
  let position = 0;

  materials.forEach((_, material) => {
    const start = position;

    triangleMaterials.forEach((value, triangle) => {
      if (value !== material) return;

      index.set(triangles.subarray(triangle * 3, triangle * 3 + 3), position);
      position += 3;
    });

    if (position > start) geometry.addGroup(start, position - start, material);
  });

  geometry.setIndex(new BufferAttribute(index, 1));
}

function hasBakedLight({ colors }: DffGeometry) {
  if (!colors) return false;

  const total = colors.reduce((sum, value, index) => (index % 4 === 3 ? sum : sum + value), 0);

  return total / ((colors.length / 4) * 3) > MIN_BRIGHTNESS;
}

/** Many models only have their real tint in the light of the night, so both are used */
function toLinearColors({ colors, nightColors, normals }: DffGeometry) {
  const count = colors!.length / 4;
  const linear = new Float32Array(count * 3);
  const color = new Color();
  const brightness = normals ? 1 : BAKED_BRIGHTNESS;

  for (let i = 0; i < count; i++) {
    const getLight = (channel: number) => (colors![i * 4 + channel]! + (nightColors?.[i * 4 + channel] ?? 0) * NIGHT_STRENGTH + MIN_LIGHT) / 255;
    const [red, green, blue] = [getLight(0), getLight(1), getLight(2)];
    const brightest = Math.max(red, green, blue);
    // As bright as during the day, the night only adds its tint
    const day = Math.max(colors![i * 4]!, colors![i * 4 + 1]!, colors![i * 4 + 2]!) / 255;
    const strength = (DAYLIGHT + (1 - DAYLIGHT) * day) / brightest;

    color
      .setRGB(red * strength, green * strength, blue * strength, SRGBColorSpace)
      .multiplyScalar(brightness)
      .toArray(linear, i * 3);
  }

  return linear;
}

/** Some trees are exported with slightly less than 255, which nobody can see */
const SOLID_ALPHA = 240;

type LoadedTexture = { map: DataTexture; transparency: Transparency };

function createMaterial(
  { color, texture }: DffMaterial,
  source: DffGeometry,
  getTexture: (texture: DffTexture) => LoadedTexture | undefined,
  isVehicle: boolean,
  vehicleColors: Record<string, string>,
) {
  const loaded = texture && getTexture(texture);
  const [red, green, blue, alpha] = color;
  const key = getColorKey(color);
  const isGlass = isVehicle && alpha < 255;
  const material = isVehicle ? createVehicleMaterial(PAINT.includes(key), isGlass) : new MeshLambertMaterial();
  material.side = DoubleSide;
  material.vertexColors = hasBakedLight(source);

  if (vehicleColors[key] === DEFAULT_PAINT) markAsPaint(material);
  if (vehicleColors[key]) material.color.set(vehicleColors[key]);
  else if (isGlass && !loaded) material.color.set(GLASS_COLOR);
  else if (isVehicle && texture && !loaded) material.color.set(GAME_TEXTURES.find(([name]) => name.test(texture.name))?.[1] ?? '#ffffff');
  else if (source.usesMaterialColor) material.color.setRGB(red / 255, green / 255, blue / 255, SRGBColorSpace);

  if (loaded) material.map = loaded.map;
  if (loaded?.transparency === 'cutout') material.alphaTest = 0.5;

  const lamp = isVehicle && getLampType(key);
  if (lamp) setLampType(material, lamp);

  const isSeeThrough = alpha < SOLID_ALPHA;
  if (loaded?.transparency === 'soft' || isSeeThrough) {
    material.transparent = true;
    material.opacity = alpha / 255;
    // Glass must not hide what is behind it, but leaves would be drawn in the wrong order
    material.depthWrite = !isSeeThrough || loaded?.transparency === 'cutout';
  }

  return material;
}

const getColorKey = ([red, green, blue]: DffMaterial['color']) => `${red},${green},${blue}`;

const getVehicleColors = (model: DffModel, images: Textures) => (hasLivery(model, images) ? LIVERY_COLORS : VEHICLE_COLORS);

/** A small sticker is not enough, most of the painted parts need a texture with its own colors */
function hasLivery({ geometries }: DffModel, images: Textures) {
  const trianglesByTexture = new Map<string | undefined, number>();
  let painted = 0;

  for (const { materials, triangleMaterials } of geometries) {
    for (const index of triangleMaterials) {
      const material = materials[index];
      if (!material || !PAINT.includes(getColorKey(material.color))) continue;

      const name = material.texture?.name;
      trianglesByTexture.set(name, (trianglesByTexture.get(name) ?? 0) + 1);
      painted++;
    }
  }

  let colorful = 0;

  for (const [name, triangles] of trianglesByTexture) {
    const image = name && images.get(name);
    if (image && isColorful(image)) colorful += triangles;
  }

  return colorful > painted / 2;
}

function isColorful({ pixels }: TextureImage) {
  let colored = 0;

  for (let i = 0; i < pixels.length; i += 4) {
    const [red, green, blue] = [pixels[i]!, pixels[i + 1]!, pixels[i + 2]!];
    if (Math.max(red, green, blue) - Math.min(red, green, blue) > MIN_COLOR_DIFFERENCE) colored++;
  }

  return colored > (pixels.length / 4) * MIN_COLORED_SHARE;
}

/** Unlike everything else, vehicles reflect their surroundings */
function createVehicleMaterial(isPaint: boolean, isGlass: boolean) {
  if (isPaint) return new MeshPhysicalMaterial({ metalness: 0.25, roughness: 0.6, clearcoat: 0.45, clearcoatRoughness: 0.03 });

  if (isGlass) return new MeshStandardMaterial({ roughness: 0.15 });

  return new MeshStandardMaterial({ roughness: 0.75 });
}

/** The same image can be used by many materials */
export function createTextureLoader(images: Textures) {
  const loaded = new Map<string, LoadedTexture>();

  return ({ name, wrapU, wrapV }: DffTexture) => {
    const image = images.get(name);
    if (!image) return;

    const key = `${name}/${wrapU}/${wrapV}`;
    const existing = loaded.get(key);
    if (existing) return existing;

    const map = new DataTexture(image.pixels, image.width, image.height);
    map.colorSpace = SRGBColorSpace;
    map.wrapS = WRAPPINGS[wrapU] ?? RepeatWrapping;
    map.wrapT = WRAPPINGS[wrapV] ?? RepeatWrapping;
    map.magFilter = LinearFilter;
    map.minFilter = LinearMipmapLinearFilter;
    map.generateMipmaps = true;
    map.anisotropy = 16;
    map.needsUpdate = true;

    const texture = { map, transparency: getTransparency(image) };
    loaded.set(key, texture);

    return texture;
  };
}

export type Transparency = 'none' | 'cutout' | 'soft';

/** Leaves and fences only have hard edges. They are drawn differently, as they would cover each other in the wrong order. */
function getTransparency({ pixels }: TextureImage): Transparency {
  let transparent = 0;
  let soft = 0;

  for (let i = 3; i < pixels.length; i += 4) {
    const alpha = pixels[i]!;
    if (alpha > 250) continue;

    transparent++;
    if (alpha > 30 && alpha < 225) soft++;
  }

  if (!transparent) return 'none';

  return soft > transparent / 2 ? 'soft' : 'cutout';
}
