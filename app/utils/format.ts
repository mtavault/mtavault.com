export const formatFileSize = (bytes: number) => {
  const mb = bytes / (1024 * 1024);

  return mb < 0.1 ? `${Math.ceil(bytes / 1024)} KB` : `${mb.toFixed(1)} MB`;
};

const DAY = 24 * 60 * 60 * 1000;

/** Like "3 years ago". Nothing is shorter than a day, uploads with a chosen date have no time. */
export const formatAge = (date: string) => {
  const days = Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / DAY));
  const format = new Intl.RelativeTimeFormat('en-US');

  if (days < 1) return 'today';
  if (days < 7) return format.format(-days, 'day');
  if (days < 30) return format.format(-Math.floor(days / 7), 'week');
  if (days < 365) return format.format(-Math.floor(days / 30), 'month');

  return format.format(-Math.floor(days / 365), 'year');
};
