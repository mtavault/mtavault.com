export type ResourceVersion = { number: string; description?: string; size?: number; isLatest: boolean; createdAt: string };

export const MAX_VERSION_NOTES = 1000;

/** The API checks this too */
export const isValidVersion = (number: string) => /^\d{1,4}(\.\d{1,4}){0,3}$/.test(number);

/** Newest first */
export const sortVersions = (versions: ResourceVersion[] = []) => [...versions].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

/** The next free number after the newest one, like 1.0.1 after 1.0.0. Some old maps have numbers this can't continue. */
export function suggestVersion(versions: ResourceVersion[]) {
  const latest = versions.find((version) => version.isLatest)?.number ?? '';
  if (!isValidVersion(latest)) return '';

  const parts = latest.split('.').map(Number);
  const isTaken = () => versions.some((version) => version.number === parts.join('.'));

  while (isTaken()) parts[parts.length - 1]!++;

  const number = parts.join('.');
  return isValidVersion(number) ? number : '';
}

/** With only one version there is nothing to see for visitors, but authors need it to add another one */
export const hasVersionTab = (resource: any) => resource.canEdit || resource.versions?.length > 1;
