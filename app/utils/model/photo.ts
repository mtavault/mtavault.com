import type { PerspectiveCamera, Scene, WebGLRenderer } from 'three';

/** Also sharp on screens with a high resolution */
const PHOTO_SIZE = { width: 2560, height: 1440 };

/** Parts per side of a photo, each one is drawn in the size of the whole photo */
const PHOTO_PARTS = 2;
/** The API compresses it again */
const PHOTO_QUALITY = 0.98;

/** Draws the whole photo again and adds something to it */
type FinishPhoto = (photo: HTMLCanvasElement) => void;

/** Image of the current view, which looks the same afterwards */
export async function takePhoto(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, name: string, finish?: FinishPhoto): Promise<File> {
  const canvas = renderer.domElement;
  const previous = { width: canvas.width, height: canvas.height, pixelRatio: renderer.getPixelRatio() };

  renderer.setDrawingBufferSize(PHOTO_SIZE.width, PHOTO_SIZE.height, 1);
  const photo = drawPhoto(renderer, scene, camera);
  if (finish) {
    finish(photo);
    photo.getContext('2d')?.drawImage(canvas, 0, 0);
  }

  renderer.setDrawingBufferSize(previous.width / previous.pixelRatio, previous.height / previous.pixelRatio, previous.pixelRatio);
  renderer.render(scene, camera);

  const blob = await new Promise<Blob | null>((resolve) => photo.toBlob(resolve, 'image/webp', PHOTO_QUALITY));
  if (!blob) throw new Error('The image could not be created');

  return new File([blob], name, { type: blob.type });
}

/**
 * Draws more pixels than the photo has and scales them down, the edges of leaves and fences are jagged otherwise.
 * One part after another, a single large picture needs too much memory on phones.
 */
function drawPhoto(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera) {
  const { width, height } = PHOTO_SIZE;
  const photo = document.createElement('canvas');
  photo.width = width;
  photo.height = height;

  const context = photo.getContext('2d');
  if (!context) throw new Error('The image could not be created');

  const shot = camera.clone();
  const partWidth = width / PHOTO_PARTS;
  const partHeight = height / PHOTO_PARTS;

  for (let row = 0; row < PHOTO_PARTS; row++) {
    for (let column = 0; column < PHOTO_PARTS; column++) {
      shot.setViewOffset(width * PHOTO_PARTS, height * PHOTO_PARTS, column * width, row * height, width, height);
      renderer.render(scene, shot);
      // Has to happen before the next part is drawn, the canvas would be empty otherwise
      context.drawImage(renderer.domElement, column * partWidth, row * partHeight, partWidth, partHeight);
    }
  }

  return photo;
}
