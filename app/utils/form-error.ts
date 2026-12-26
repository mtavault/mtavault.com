import type { FormErrorEvent } from '@nuxt/ui';

/** The button to submit is always in reach, the field with the mistake may not be */
export async function showFirstError({ errors }: FormErrorEvent) {
  // The fields are disabled until the form is done with this event
  await new Promise(requestAnimationFrame);

  const id = errors.find((error) => error.id)?.id;
  const field = id && document.getElementById(id);
  if (!field) return;

  field.focus({ preventScroll: true });
  field.scrollIntoView({ block: 'center' });
}
