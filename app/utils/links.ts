export const pageLinks = [
  { label: 'Discover', to: '/', icon: 'fas:house', exact: true },
  { label: 'Browse All', to: '/search', icon: 'fas:magnifying-glass' },
];

export const uploadLink = { label: 'Upload', to: '/create', icon: 'fas:cloud-arrow-up' };

export const communityLinks = [
  { label: 'Discord', icon: 'fab:discord', to: 'https://discord.gg/WeUrNhG', target: '_blank' as const },
  { label: 'GitHub', icon: 'fab:github', to: 'https://github.com/mtavault/', target: '_blank' as const },
];

export const supportLink = { label: 'Support Me', icon: 'fab:paypal', to: 'https://www.paypal.me/dnlk', target: '_blank' as const };
