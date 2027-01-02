import { WebGLRenderTarget, type Mesh, type PerspectiveCamera, type Texture, type WebGLRenderer } from 'three';
import { createDepthOfField, isFocusing, type Subject } from './depth-of-field';
import { createReflectiveRoads } from './reflective-roads';
import type { Screen } from './screen';
import { createSurfaces } from './surfaces';

type View = {
  /** Everything solid that is visible */
  meshes: Mesh[];
  camera: PerspectiveCamera;
  /** Missing for photos, which look like the view before */
  time?: number;
  /** What has to be sharp, the middle of the view otherwise */
  subject?: Subject;
};

/** Effects that have to know where everything in the picture is. Nothing is created until one of them is used. */
export function createLens(renderer: WebGLRenderer, screen: Screen) {
  let surfaces: ReturnType<typeof createSurfaces> | undefined;
  let roads: ReturnType<typeof createReflectiveRoads> | undefined;
  let depthOfField: ReturnType<typeof createDepthOfField> | undefined;
  /** In the size of the picture, one for every effect */
  let targets: WebGLRenderTarget[] = [];

  const clear = () => {
    roads?.dispose();
    depthOfField?.dispose();
    surfaces?.dispose();
    targets.forEach((target) => target.dispose());
    roads = depthOfField = surfaces = undefined;
    targets = [];
  };

  const getTarget = (index: number, { width, height }: { width: number; height: number }) => {
    const target = (targets[index] ??= new WebGLRenderTarget(1, 1, { depthBuffer: false }));
    target.setSize(width, height);

    return target;
  };

  const clearUnused = () => {
    if (!roads && !depthOfField) clear();
  };

  return {
    get isUsed() {
      return !!roads || !!depthOfField;
    },

    /** With the milliseconds since the view changed */
    isFocusing: (duration: number) => !!depthOfField && isFocusing(duration),

    setReflectiveRoads(isOn: boolean) {
      if (isOn) return void (roads ??= createReflectiveRoads(screen));

      roads?.dispose();
      roads = undefined;
      clearUnused();
    },

    setDepthOfField(isOn: boolean) {
      if (isOn) return void (depthOfField ??= createDepthOfField(screen));

      depthOfField?.dispose();
      depthOfField = undefined;
      clearUnused();
    },

    /** Returns the changed picture */
    apply(source: Texture, { meshes, camera, time, subject }: View): Texture {
      if (!roads && !depthOfField) return source;

      const size = source.image as { width: number; height: number };
      surfaces ??= createSurfaces(renderer);
      const found = surfaces.draw(meshes, camera, size.width, size.height);
      let picture = source;

      if (roads) {
        const target = getTarget(0, size);
        roads.draw(picture, found, camera, target);
        picture = target.texture;
      }

      if (depthOfField) {
        const target = getTarget(1, size);
        depthOfField.draw(picture, found, camera, target, { time, subject });
        picture = target.texture;
      }

      return picture;
    },

    /** For objects that are removed while the effects stay */
    forget(meshes: Mesh[]) {
      surfaces?.forget(meshes);
    },

    dispose: clear,
  };
}
