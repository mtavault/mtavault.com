import { AdditiveBlending, CustomBlending, DoubleSide, Float32BufferAttribute, Group, InstancedBufferGeometry, Mesh, OneFactor, ShaderMaterial, ZeroFactor, type WebGLRenderer } from 'three';
import type { TakeBreak } from './breaks';
import { createScenery, type SceneryName } from './index';
import { loadParts, type SceneryPart } from './parts';
import { createFragmentShader, createGlowFragmentShader, createGlowVertexShader, createVertexShader, SUN_DIRECTION } from './shaders';
import type { Glow, Scenery } from './types';
import type { SceneryUniforms } from './uniforms';

/** Always covers the whole visible area in both directions */
const COPIES = 3;

export type LoadedScenery = { name: SceneryName; scenery: Scenery; group: Group; meshes: Mesh[]; dispose: () => void };

/** Loads all files and prepares them for the graphics card. Returns nothing if it is not wanted anymore. */
export async function loadScenery(
  name: SceneryName,
  filesUrl: string,
  uniforms: SceneryUniforms,
  renderer: WebGLRenderer,
  takeBreak: TakeBreak,
  isWanted: () => boolean,
): Promise<LoadedScenery | undefined> {
  const scenery = await createScenery(name, takeBreak);
  const parts = await loadParts(scenery, filesUrl, takeBreak);
  const meshes: SceneryMesh[] = [];

  const dispose = () => {
    for (const { geometry, material, customDepthMaterial } of meshes) {
      geometry.dispose();
      customDepthMaterial?.dispose();
      material.uniforms.map?.value.dispose();
      material.dispose();
    }
  };

  for (const [index, part] of parts.entries()) {
    await takeBreak();
    if (!isWanted()) {
      dispose();
      return;
    }

    renderer.initTexture(part.map);
    meshes.push(createPartMesh(part, index, scenery, uniforms));
  }

  if (scenery.glows.length) meshes.push(createGlows(scenery, uniforms));

  return { name, scenery, group: new Group().add(...meshes), meshes, dispose };
}

/** The road lies directly on the sand */
const LAYER_OFFSET = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 };

type SceneryMesh = Mesh<InstancedBufferGeometry, ShaderMaterial>;

function createPartMesh(part: SceneryPart, index: number, scenery: Scenery, uniforms: SceneryUniforms): SceneryMesh {
  const { positions, uvs, dayLight, nightLight, strength, period, map, transparency, isGround, isWater, isRoad, isStretched } = part;
  const { lamps, lane } = scenery;
  const geometry = createCopies(positions, uvs)
    .setAttribute('dayLight', new Float32BufferAttribute(dayLight, 3))
    .setAttribute('nightLight', new Float32BufferAttribute(nightLight, 3))
    .setAttribute('strength', new Float32BufferAttribute(strength, 1))
    .setAttribute('period', new Float32BufferAttribute(period, 1));
  const isSoft = transparency === 'soft';
  const isCutout = transparency === 'cutout';

  const shader = {
    uniforms: {
      ...uniforms,
      map: { value: map },
      sunDirection: { value: SUN_DIRECTION },
      // Plain numbers, vectors would be converted again for every object and frame
      lamps: { value: new Float32Array(lamps.flatMap(({ position: { x, y, z } }) => [x - lane, y, z])) },
      lampColors: { value: new Float32Array(lamps.flatMap(({ color }) => color.toArray())) },
    },
    vertexShader: createVertexShader(scenery),
    fragmentShader: createFragmentShader(scenery),
    side: DoubleSide,
  };
  const defines = { ...(isCutout && { CUTOUT: '' }), ...(isWater && { WATER: '' }), ...(isGround && { GROUND: '' }), ...(isStretched && { STRETCHED: '' }) };

  const material = new ShaderMaterial({
    ...shader,
    defines,
    alphaToCoverage: isCutout,
    // Only smooths the edges, the page would shine through the canvas otherwise
    ...(isCutout && { blending: CustomBlending, blendSrc: OneFactor, blendDst: ZeroFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor }),
    transparent: isSoft,
    depthWrite: !isSoft,
    // Dirt, paint and grass lie directly on the walls and the ground
    polygonOffset: isSoft,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1 - index,
  });

  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  // Before the shadow and the windows of the vehicle, in the order of the layers
  mesh.renderOrder = -5 + index / 1000;
  // The copies are only placed by the shader, effects would not find them otherwise
  if (!isSoft || (isGround && isRoad)) mesh.customDepthMaterial = new ShaderMaterial({ ...shader, defines: { ...defines, ONLY_DEPTH: '', ...(isRoad && { ROAD: '' }) }, ...(isSoft && LAYER_OFFSET) });

  return mesh;
}

function createCopies(positions: number[], uvs: number[]) {
  const geometry = new InstancedBufferGeometry();
  geometry.instanceCount = COPIES;
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));

  return geometry;
}

const CORNERS = [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1];

function createGlows(scenery: Scenery, uniforms: SceneryUniforms) {
  const { glows } = scenery;
  /** The same values for all corners of a glow */
  const repeat = (getValues: (glow: Glow) => number[]) => glows.flatMap((glow) => Array.from({ length: CORNERS.length / 2 }, () => getValues(glow)).flat());

  const geometry = createCopies(
    repeat(({ position }) => position.toArray()),
    glows.flatMap(() => CORNERS),
  )
    .setAttribute(
      'glowColor',
      new Float32BufferAttribute(
        repeat(({ color }) => color.toArray()),
        3,
      ),
    )
    .setAttribute(
      'size',
      new Float32BufferAttribute(
        repeat(({ size }) => [size]),
        1,
      ),
    )
    .setAttribute(
      'isAlwaysOn',
      new Float32BufferAttribute(
        repeat(({ isAlwaysOn }) => [Number(isAlwaysOn)]),
        1,
      ),
    );

  const material = new ShaderMaterial({
    uniforms: { ...uniforms },
    vertexShader: createGlowVertexShader(scenery),
    fragmentShader: createGlowFragmentShader(scenery),
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });

  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -0.3;

  return mesh;
}
