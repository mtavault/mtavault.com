import { typeIcons, typePlurals, type VariantType } from './resource';

const toTypeLink = (type: VariantType) => ({ type, label: typePlurals[type], to: { path: '/search', query: { variant: type } }, icon: typeIcons[type] });

export const homeLink = { label: 'Discover', to: '/', icon: 'fas:house', exact: true };

export const typeLinks = [toTypeLink('map'), toTypeLink('resource'), toTypeLink('model')];

export const browseLink = { label: 'Browse All', to: '/search', icon: 'fas:magnifying-glass' };

export const uploadLink = { label: 'Create', to: '/studio/upload', icon: 'fas:plus' };

export const communityLinks = [
  { label: 'Discord', icon: 'fab:discord', to: 'https://discord.gg/WeUrNhG', target: '_blank' as const },
  { label: 'GitHub', icon: 'fab:github', to: 'https://github.com/mtavault/', target: '_blank' as const },
];

export const supportLink = { label: 'Support Me', icon: 'fab:paypal', to: 'https://www.paypal.me/dnlk', target: '_blank' as const };
