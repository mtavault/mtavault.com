/** Every section needs the permission to manage one of its subjects */
export const adminSections = [
  { label: 'Uploads', icon: 'fas:cloud-arrow-up', to: '/admin/uploads', subjects: ['map', 'resource', 'model'] },
  { label: 'Authors', icon: 'fas:user-pen', to: '/admin/authors', subjects: ['author'] },
  { label: 'Tags', icon: 'fas:tags', to: '/admin/tags', subjects: ['tag'] },
];
