export type ActivityMetric = {
  total: number;
  /** Missing if the 30 days before were not counted yet */
  previous: number | null;
  /** One value per day, the last one is today */
  days: number[];
  trackedSince?: string | null;
};

export type UploadActivity = { since: string; metrics: Record<'views' | 'downloads' | 'likes' | 'comments', ActivityMetric> };

/** In percent, missing if there is nothing to compare it to */
export function getChange({ total, previous }: ActivityMetric) {
  if (!previous) return undefined;

  return Math.round(((total - previous) / previous) * 100);
}

/** Adds the names and keeps their order */
export const labelMetrics = <Key extends string>(labels: Record<Key, string>, metrics: Record<Key, ActivityMetric>) =>
  (Object.keys(labels) as Key[]).map((key) => ({ key, label: labels[key], ...metrics[key] }));

export const uploadMetrics = { views: 'Views', downloads: 'Downloads', likes: 'Likes', comments: 'Comments' };
