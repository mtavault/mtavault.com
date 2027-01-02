import { FULL_ACCESS } from './role';

/** Every section needs the permission to manage one of its subjects. The sidebar shows the groups in this order. */
export const adminSections = [
  { group: 'Moderation', label: 'Uploads', icon: 'fas:cloud-arrow-up', to: '/admin/uploads', subjects: ['map', 'resource', 'model'] },
  { group: 'Moderation', label: 'Reports', icon: 'fas:flag', to: '/admin/reports', subjects: ['map', 'resource', 'model'] },
  { group: 'Moderation', label: 'Removed uploads', icon: 'fas:trash', to: '/admin/removals', subjects: ['map', 'resource', 'model'] },
  { group: 'Moderation', label: 'Comments', icon: 'fas:comments', to: '/admin/comments', subjects: ['comment'] },
  { group: 'Moderation', label: 'Authors', icon: 'fas:user-pen', to: '/admin/authors', subjects: ['author'] },

  { group: 'Content', label: 'Problems', icon: 'fas:triangle-exclamation', to: '/admin/problems', subjects: ['map', 'resource', 'model'] },
  { group: 'Content', label: 'Tags', icon: 'fas:tags', to: '/admin/tags', subjects: ['tag'] },
  { group: 'Content', label: 'Awards', icon: 'fas:award', to: '/admin/awards', subjects: ['award'] },

  { group: 'Administration', label: 'Users', icon: 'fas:users', to: '/admin/users', subjects: ['user', 'sanction'] },
  { group: 'Administration', label: 'Roles', icon: 'fas:user-shield', to: '/admin/roles', subjects: ['role'] },
  { group: 'Administration', label: 'Abuse', icon: 'fas:ban', to: '/admin/abuse', subjects: [FULL_ACCESS] },
  { group: 'Administration', label: 'Live requests', icon: 'fas:wave-pulse', to: '/admin/requests', subjects: [FULL_ACCESS] },
  { group: 'Administration', label: 'System', icon: 'fas:heart-pulse', to: '/admin/system', subjects: [FULL_ACCESS] },
  { group: 'Administration', label: 'Admin log', icon: 'fas:clipboard-list', to: '/admin/log', subjects: [FULL_ACCESS] },
  { group: 'Administration', label: 'Settings', icon: 'fas:gear', to: '/admin/settings', subjects: [FULL_ACCESS] },
];

/** What the API looks for in published uploads */
export const contentProblems = {
  thumbnail: { label: 'No thumbnail', icon: 'fas:image', hint: 'Neither an uploaded image nor a video.' },
  description: { label: 'No description', icon: 'fas:align-left', hint: 'Models and resources without a summary and a description.' },
  authors: { label: 'No author', icon: 'fas:user-slash', hint: 'Not listed on any profile.' },
  tags: { label: 'No tags', icon: 'fas:tags', hint: 'Not found by any tag filter.' },
  file: { label: 'File missing', icon: 'fas:file-circle-xmark', hint: 'The zip of the newest version is not on the server, so it cannot be downloaded.' },
  scan: { label: 'Not scanned', icon: 'fas:magnifying-glass', hint: 'Maps and models that are missing in Custom Models and Used in Maps.' },
};

export type ContentProblem = keyof typeof contentProblems;
