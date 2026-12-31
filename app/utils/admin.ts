import { FULL_ACCESS } from './role';

/** Every section needs the permission to manage one of its subjects */
export const adminSections = [
  { label: 'Uploads', icon: 'fas:cloud-arrow-up', to: '/admin/uploads', subjects: ['map', 'resource', 'model'] },
  { label: 'Reports', icon: 'fas:flag', to: '/admin/reports', subjects: ['map', 'resource', 'model'] },
  { label: 'Problems', icon: 'fas:triangle-exclamation', to: '/admin/problems', subjects: ['map', 'resource', 'model'] },
  { label: 'Authors', icon: 'fas:user-pen', to: '/admin/authors', subjects: ['author'] },
  { label: 'Tags', icon: 'fas:tags', to: '/admin/tags', subjects: ['tag'] },
  { label: 'Awards', icon: 'fas:award', to: '/admin/awards', subjects: ['award'] },
  { label: 'Users', icon: 'fas:users', to: '/admin/users', subjects: ['user'] },
  { label: 'Roles', icon: 'fas:user-shield', to: '/admin/roles', subjects: ['role'] },
  // Only for full access
  { label: 'Settings', icon: 'fas:gear', to: '/admin/settings', subjects: [FULL_ACCESS] },
];

/** What the API looks for in published uploads */
export const contentProblems = {
  thumbnail: { label: 'No thumbnail', icon: 'fas:image', hint: 'Neither an uploaded image nor a video.' },
  description: { label: 'No description', icon: 'fas:align-left', hint: 'Models and resources without a summary and a description.' },
  authors: { label: 'No author', icon: 'fas:user-slash', hint: 'Not listed on any profile.' },
  tags: { label: 'No tags', icon: 'fas:tags', hint: 'Not found by any tag filter.' },
  file: { label: 'File missing', icon: 'fas:file-circle-xmark', hint: 'The zip of the newest version is not on the server, so it can not be downloaded.' },
  scan: { label: 'Not scanned', icon: 'fas:magnifying-glass', hint: 'Maps and models that are missing in Custom Models and Used in Maps.' },
};

export type ContentProblem = keyof typeof contentProblems;
