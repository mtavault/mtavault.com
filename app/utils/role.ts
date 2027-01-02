export type AdminRole = {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  permissions: string[];
  userCount: number;
  /** The role of the logged in user */
  isOwn: boolean;
  /** False if it allows more than the logged in user may do */
  canManage: boolean;
};

/** Value for users without a role, a select can't have an empty one */
export const NO_ROLE = 'none';

export const FULL_ACCESS = 'all';

/** What a role can allow, the names are the ones the API checks */
export const rolePermissions = [
  { value: 'map', label: 'Maps', hint: 'Approve, edit and delete every map' },
  { value: 'model', label: 'Models', hint: 'Approve, edit and delete every model' },
  { value: 'resource', label: 'Resources', hint: 'Approve, edit and delete every resource' },
  { value: 'author', label: 'Authors', hint: 'Review author requests and change the authors of uploads' },
  { value: 'tag', label: 'Tags', hint: 'Edit tags and use the special ones' },
  { value: 'award', label: 'Awards', hint: 'Create awards, choose the winners and revoke automatic ones' },
  { value: 'comment', label: 'Comments', hint: 'Delete the comments of others and review reported ones' },
  { value: 'user', label: 'Users', hint: 'See all users and give them roles' },
  { value: 'sanction', label: 'Sanctions', hint: 'See all users, and warn, restrict or suspend them' },
  { value: 'role', label: 'Roles', hint: 'Create, edit and delete roles' },
];

export const getPermissionLabels = (permissions: string[]) =>
  permissions.includes(FULL_ACCESS) ? ['Full access'] : rolePermissions.filter(({ value }) => permissions.includes(value)).map(({ label }) => label);

export const roleIcons = [
  'fas:terminal',
  'fas:shield-halved',
  'fas:crown',
  'fas:gavel',
  'fas:star',
  'fas:gem',
  'fas:code',
  'fas:wrench',
  'fas:map',
  'fas:car',
  'fas:cube',
  'fas:tags',
  'fas:pen',
  'fas:comment',
  'fas:trophy',
  'fas:heart',
  'fas:bolt',
  'fas:dove',
  'fas:user',
];
