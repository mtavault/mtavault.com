import { useLegalDetails } from '~/composables/useLegalDetails';
import { communityLinks } from '~/utils/links';

/** The email address, or Discord if there is none */
export const useContactLink = () => {
  const { email } = useLegalDetails();
  if (email) return { label: email, to: `mailto:${email}`, icon: 'fas:envelope' };

  const { to, icon, target } = communityLinks.find(({ label }) => label === 'Discord')!;

  return { label: 'Contact us on Discord', to, icon, target };
};
