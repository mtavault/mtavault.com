import type { Camera, Object3D, Scene, ToneMapping, WebGLRenderer, WebGLRenderTarget } from 'three';
import { pause } from './breaks';

type Options = { camera: Camera; /** Its lights are part of the programs */ scene: Scene; target: WebGLRenderTarget | null; toneMapping: ToneMapping };

/** Creates the programs of the graphics card in the background. They depend on what is drawn into. */
export async function compilePrograms(renderer: WebGLRenderer, object: Object3D, options: Options) {
  const count = renderer.info.programs?.length;
  await compile(renderer, object, options);

  // Firefox can't tell when a program is ready, using it too early would stop the page
  const isReady = renderer.extensions.has('KHR_parallel_shader_compile') || renderer.info.programs?.length === count;
  if (!isReady) await waitForGraphicsCard(renderer);
}

function compile(renderer: WebGLRenderer, object: Object3D, { camera, scene, target, toneMapping }: Options) {
  const previous = renderer.toneMapping;
  renderer.toneMapping = toneMapping;
  renderer.setRenderTarget(target);

  const compiled = renderer.compileAsync(object, camera, scene);

  renderer.setRenderTarget(null);
  renderer.toneMapping = previous;

  return compiled;
}

/** Until it has done everything it was asked for */
async function waitForGraphicsCard(renderer: WebGLRenderer) {
  const context = renderer.getContext() as WebGL2RenderingContext;
  const sync = context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (!sync) return;

  context.flush();
  do await pause();
  while (!context.isContextLost() && context.getSyncParameter(sync, context.SYNC_STATUS) !== context.SIGNALED);

  context.deleteSync(sync);
}
