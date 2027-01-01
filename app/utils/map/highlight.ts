import {
  Color,
  Group,
  InstancedMesh,
  KeepStencilOp,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshStandardMaterial,
  NotEqualStencilFunc,
  ReplaceStencilOp,
  ShaderMaterial,
  Sphere,
  Vector2,
  type Material,
  type Matrix4,
  type Vector3,
} from 'three';

/** One object of the map, which can have many parts. The place can change while it is selected. */
export type Selection = { meshes: InstancedMesh[]; getPlace: (mesh: InstancedMesh) => Matrix4 };

/** The same color as the script markers */
const COLOR = '#7f93ff';
/** Flat objects have almost no outline, so their surface needs a color too */
const TINT_OPACITY = 0.16;

/** Pixels */
const OUTLINE_WIDTH = 2;
/** Copies of the object around it, which are the outline */
const DIRECTIONS = 8;

/** Marks the pixels of the object, the outline is only drawn around them */
const STENCIL = 1;

/** After everything else, also the coronas */
const TINT_ORDER = 2;
const OUTLINE_ORDER = 3;

/** Calculated exactly like in the materials of the objects, the surfaces would flicker otherwise */
const VERTEX = /* glsl */ `
  uniform vec2 offset;
  varying vec2 vPlace;

  void main() {
    vPlace = uv;
    vec4 mvPosition = vec4(position, 1.0);
    mvPosition = instanceMatrix * mvPosition;
    mvPosition = modelViewMatrix * mvPosition;
    gl_Position = projectionMatrix * mvPosition;

    #ifdef IS_OUTLINE
      float angle = float(gl_InstanceID) * 6.2831853 / float(DIRECTIONS);
      gl_Position.xy += vec2(cos(angle), sin(angle)) * offset * gl_Position.w;
    #endif
  }
`;

const FRAGMENT = /* glsl */ `
  uniform vec3 color;
  uniform float opacity;
  uniform sampler2D map;
  varying vec2 vPlace;

  void main() {
    #ifdef IS_CUTOUT
      if (texture2D(map, vPlace).a < 0.5) discard;
    #endif

    gl_FragColor = vec4(color, opacity);
    #include <colorspace_fragment>
  }
`;

/** Shows which object is selected. Only this one is drawn again, so it costs nothing without a selection. */
export function createHighlight() {
  const group = new Group();
  /** Shared by all materials */
  const offset = { value: new Vector2() };
  let selection: Selection | undefined;
  let parts: { source: InstancedMesh; copies: InstancedMesh[] }[] = [];

  const clear = () => {
    for (const copy of parts.flatMap(({ copies }) => copies)) {
      (copy.material as Material[]).forEach((material) => material.dispose());
      copy.dispose();
    }
    group.clear();
    parts = [];
    selection = undefined;
  };

  const createCopy = (source: InstancedMesh, isOutline: boolean) => {
    const sources = [source.material].flat();
    const materials = sources.map((material) => createMaterial(material, isOutline, offset));
    const copy = new InstancedMesh(source.geometry, materials, isOutline ? DIRECTIONS : 1);
    copy.renderOrder = isOutline ? OUTLINE_ORDER : TINT_ORDER;
    copy.frustumCulled = false;
    group.add(copy);

    return copy;
  };

  return {
    group,

    select(next?: Selection) {
      clear();
      selection = next;
      parts = (next?.meshes ?? []).map((source) => ({ source, copies: [createCopy(source, false), createCopy(source, true)] }));
    },

    /** After the objects, some of them turn */
    update(camera: Vector3, maxDistance: number, { clientWidth, clientHeight }: HTMLCanvasElement) {
      if (!selection) return;

      offset.value.set((OUTLINE_WIDTH * 2) / clientWidth, (OUTLINE_WIDTH * 2) / clientHeight);

      for (const { source, copies } of parts) {
        const place = selection.getPlace(source);
        if (!source.geometry.boundingSphere) source.geometry.computeBoundingSphere();
        const { center, radius } = new Sphere().copy(source.geometry.boundingSphere!).applyMatrix4(place);
        const isVisible = center.distanceTo(camera) - radius <= maxDistance;

        for (const copy of copies) {
          copy.visible = isVisible;
          for (let index = 0; index < copy.count; index++) copy.setMatrixAt(index, place);
          copy.instanceMatrix.needsUpdate = true;
        }
      }
    },

    dispose: clear,
  };
}

function createMaterial(source: Material, isOutline: boolean, offset: { value: Vector2 }) {
  const cutout = source.alphaTest > 0 ? getMap(source) : undefined;

  return new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: { offset, color: { value: new Color(COLOR) }, opacity: { value: isOutline ? 1 : TINT_OPACITY }, map: { value: cutout } },
    defines: { ...(isOutline && { IS_OUTLINE: '', DIRECTIONS }), ...(cutout && { IS_CUTOUT: '' }) },
    side: source.side,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    // Objects in the same plane, like the next part of a road, would cover the outline otherwise
    polygonOffset: true,
    polygonOffsetFactor: isOutline ? -OUTLINE_WIDTH * 2 : -1,
    polygonOffsetUnits: -4,
    stencilWrite: true,
    stencilRef: STENCIL,
    // Every pixel gets the tint only once, no matter how many parts are behind each other
    stencilFunc: NotEqualStencilFunc,
    stencilZPass: isOutline ? KeepStencilOp : ReplaceStencilOp,
  });
}

function getMap(material: Material) {
  const hasMap = material instanceof MeshBasicMaterial || material instanceof MeshLambertMaterial || material instanceof MeshStandardMaterial;

  return hasMap ? (material.map ?? undefined) : undefined;
}
