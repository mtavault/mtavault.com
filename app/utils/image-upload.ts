const MAX_IMAGE_SIZE = 10 * 1024 * 1024;

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

/** Request body for an image, throws a message for the user if it can't be used */
export const createImageBody = (file: File) => {
  if (!IMAGE_TYPES.includes(file.type)) throw new Error('Use a JPG, PNG, WebP or GIF.');

  if (file.size > MAX_IMAGE_SIZE) throw new Error('Images can be up to 10 MB.');

  const body = new FormData();
  body.append('image', file);

  return body;
};
