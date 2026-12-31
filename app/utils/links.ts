import { typeIcons, typePlurals, type VariantType } from './resource';

const toTypeLink = (type: VariantType) => ({ type, label: typePlurals[type], to: { path: '/search', query: { variant: type } }, icon: typeIcons[type] });

export const homeLink = { label: 'Discover', to: '/', icon: 'fas:house', exact: true };

export const typeLinks = [toTypeLink('map'), toTypeLink('model'), toTypeLink('resource')];

export const browseLink = { label: 'Browse all', to: '/search', icon: 'fas:magnifying-glass' };

export const uploadLink = { label: 'Upload', to: '/studio/upload', icon: 'fas:cloud-arrow-up' };

export const communityLinks = [
  { label: 'Discord', icon: 'fab:discord', to: 'https://discord.gg/WeUrNhG', target: '_blank' as const },
  { label: 'GitHub', icon: 'fab:github', to: 'https://github.com/mtavault/', target: '_blank' as const },
];

export const supportLink = { label: 'Support me', icon: 'fab:paypal', to: 'https://www.paypal.me/dnlk', target: '_blank' as const };

export const rulesLink = { label: 'Upload rules', to: '/rules' };

/** Their texts are in app/assets/legal */
export const legalLinks = [
  { label: 'Privacy policy', to: '/privacy' },
  { label: 'Legal notice', to: '/legal-notice' },
];
