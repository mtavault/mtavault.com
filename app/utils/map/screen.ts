import { Mesh, NoBlending, OrthographicCamera, PlaneGeometry, ShaderMaterial, type Blending, type IUniform, type WebGLRenderer, type WebGLRenderTarget } from 'three';

const VERTEX = /* glsl */ `
  varying vec2 vPlace;

  void main() {
    vPlace = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/** For a shader that works with a whole picture instead of objects */
export const createScreenMaterial = (fragmentShader: string, uniforms: Record<string, IUniform>, blending: Blending = NoBlending) =>
  new ShaderMaterial({ vertexShader: VERTEX, fragmentShader, uniforms, blending, transparent: blending !== NoBlending, depthTest: false, depthWrite: false });

export type Screen = ReturnType<typeof createScreen>;

/** Fills a whole picture with a material */
export function createScreen(renderer: WebGLRenderer) {
  const mesh = new Mesh(new PlaneGeometry(2, 2));
  mesh.frustumCulled = false;
  const camera = new OrthographicCamera();

  return {
    /** Into the canvas if there is no target */
    draw(material: ShaderMaterial, target: WebGLRenderTarget | null) {
      const { autoClear } = renderer;
      renderer.autoClear = false;

      mesh.material = material;
      renderer.setRenderTarget(target);
      renderer.render(mesh, camera);

      renderer.setRenderTarget(null);
      renderer.autoClear = autoClear;
    },

    dispose: () => mesh.geometry.dispose(),
  };
}
