import {
  DepthTexture,
  HalfFloatType,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshStandardMaterial,
  NearestFilter,
  Scene,
  ShaderMaterial,
  WebGLRenderTarget,
  type Material,
  type PerspectiveCamera,
  type WebGLRenderer,
} from 'three';

/** Nobody expects these to reflect something. Mappers use almost everything else as a road. */
const NATURE = /rock|gras|leave|leaf|tree|branch|bush|veg|cliff|mount|forest|dirt|mud|sand|stone|desert|plant|flower|palm|ivy|log|bark|redwood|cypress|water/;
const ROAD = /road|tar_|tarmac/;

/** Pixels from top to bottom, more would only need memory */
const MAX_HEIGHT = 1440;
/** Below this, something can't be seen well enough to count as a surface */
const MIN_ALPHA = 0.5;

const VERTEX = /* glsl */ `
  varying vec2 vPlace;
  varying vec3 vWorld;
  varying vec3 vView;
  varying float vAlpha;

  #ifdef HAS_ALPHA
    attribute vec4 color;
  #endif

  void main() {
    vPlace = uv;
    vAlpha = 1.0;
    #ifdef HAS_ALPHA
      vAlpha = color.a;
    #endif

    vec4 world = vec4(position, 1.0);
    #ifdef USE_INSTANCING
      world = instanceMatrix * world;
    #endif
    world = modelMatrix * world;
    vec4 view = viewMatrix * world;
    vWorld = world.xyz;
    vView = view.xyz;
    gl_Position = projectionMatrix * view;
  }
`;

/** The direction of the surface, and how wet it is */
const FRAGMENT = /* glsl */ `
  uniform sampler2D map;
  varying vec2 vPlace;
  varying vec3 vWorld;
  varying vec3 vView;
  varying float vAlpha;

  float getRandom(vec2 place) {
    return fract(sin(dot(place, vec2(127.1, 311.7))) * 43758.5453);
  }

  float getNoise(vec2 place) {
    vec2 cell = floor(place);
    vec2 inside = smoothstep(0.0, 1.0, fract(place));

    return mix(
      mix(getRandom(cell), getRandom(cell + vec2(1.0, 0.0)), inside.x),
      mix(getRandom(cell + vec2(0.0, 1.0)), getRandom(cell + vec2(1.0, 1.0)), inside.x),
      inside.y
    );
  }

  void main() {
    // Many models have no normals
    vec3 normal = normalize(cross(dFdx(vView), dFdy(vView)));
    if (dot(normal, vView) > 0.0) normal = -normal;

    float alpha = vAlpha;
    #ifdef HAS_MAP
      alpha *= texture2D(map, vPlace).a;
    #endif
    if (alpha < ${MIN_ALPHA.toFixed(1)}) discard;

    float wetness = 0.0;
    #ifdef IS_ROAD
      float steepness = dot(normal, viewMatrix[1].xyz);
      // Dry in some places, a perfect mirror would look like ice
      float puddles = getNoise(vWorld.xz * 0.35) * 0.65 + getNoise(vWorld.xz * 1.3) * 0.35;
      wetness = smoothstep(0.6, 0.85, steepness) * mix(0.35, 1.0, smoothstep(0.3, 0.65, puddles));
    #endif

    gl_FragColor = vec4(normal, wetness);
  }
`;

/** If it reflects something when it is wet and faces up */
export const isRoadTexture = (name = '') => ROAD.test(name) || !NATURE.test(name);

/**
 * How far away everything in the picture is, where it faces and what can be wet.
 * The objects are drawn a second time for this, which is much faster than the first time without light and colors.
 */
export function createSurfaces(renderer: WebGLRenderer) {
  const scene = new Scene();
  const copies = new Map<Mesh, Mesh>();
  const materials = new Map<Material, ShaderMaterial>();
  let target: WebGLRenderTarget | undefined;

  const getMaterial = (source: Material) => {
    const material = materials.get(source) ?? createMaterial(source);
    materials.set(source, material);

    return material;
  };

  /** Uses the same places as the object */
  const createCopy = (source: Mesh) => {
    const material = source.customDepthMaterial ?? (Array.isArray(source.material) ? source.material.map(getMaterial) : getMaterial(source.material));
    const copy = source instanceof InstancedMesh ? new InstancedMesh(source.geometry, material, 0) : new Mesh(source.geometry, material);
    if (source instanceof InstancedMesh) (copy as InstancedMesh).instanceMatrix = source.instanceMatrix;
    copy.frustumCulled = false;
    copy.matrixAutoUpdate = false;
    copies.set(source, copy);
    scene.add(copy);

    return copy;
  };

  const resize = (width: number, height: number) => {
    const scale = Math.min(1, MAX_HEIGHT / height);
    const size = [Math.round(width * scale), Math.round(height * scale)] as const;
    if (target?.width === size[0] && target.height === size[1]) return target;

    target?.dispose();
    target = new WebGLRenderTarget(...size, { type: HalfFloatType, minFilter: NearestFilter, magFilter: NearestFilter, depthTexture: new DepthTexture(...size) });

    return target;
  };

  return {
    /** Only what is visible in the picture */
    draw(meshes: Mesh[], camera: PerspectiveCamera, width: number, height: number) {
      for (const copy of copies.values()) copy.visible = false;

      for (const mesh of meshes) {
        const copy = copies.get(mesh) ?? createCopy(mesh);
        copy.visible = true;
        copy.matrix.copy(mesh.matrixWorld);
        copy.matrixWorldNeedsUpdate = true;
        if (mesh instanceof InstancedMesh) (copy as InstancedMesh).count = mesh.count;
      }

      const result = resize(width, height);
      const clearAlpha = renderer.getClearAlpha();
      // The sky is never wet
      renderer.setClearAlpha(0);
      renderer.setRenderTarget(result);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.setClearAlpha(clearAlpha);

      return { surface: result.texture, depth: result.depthTexture! };
    },

    /** Removes what was created for these objects */
    forget(meshes: Mesh[]) {
      for (const mesh of meshes) {
        const copy = copies.get(mesh);
        if (!copy) continue;

        scene.remove(copy);
        copies.delete(mesh);

        for (const source of [mesh.material].flat()) {
          materials.get(source)?.dispose();
          materials.delete(source);
        }
      }
    },

    /** The places belong to the objects, which remove them */
    dispose() {
      target?.dispose();
      materials.forEach((material) => material.dispose());
    },
  };
}

export type Surfaces = ReturnType<ReturnType<typeof createSurfaces>['draw']>;

function createMaterial(source: Material) {
  const hasColors = source instanceof MeshBasicMaterial || source instanceof MeshLambertMaterial || source instanceof MeshStandardMaterial;
  const map = hasColors && source.alphaTest > 0 ? source.map : null;

  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: { map: { value: map } },
    defines: { ...(map && { HAS_MAP: '' }), ...(source.vertexColors && source.transparent && { HAS_ALPHA: '' }), ...(source.userData.isRoad && { IS_ROAD: '' }) },
    side: source.side,
  });
  // Like glass and beams of light, what is behind them counts
  material.visible = source.visible && source.depthWrite;

  return material;
}
