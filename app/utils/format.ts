export const formatFileSize = (bytes: number) => {
  const mb = bytes / (1024 * 1024);

  return mb < 0.1 ? `${Math.ceil(bytes / 1024)} KB` : `${mb.toFixed(1)} MB`;
};

/** Like "1 view" or "1,204 views" */
export const formatCount = (count = 0, label: string) => `${count.toLocaleString('en-US')} ${count === 1 ? label : `${label}s`}`;

export const formatDate = (date: string) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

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

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

/** Like formatAge, but for dates with a time */
export const formatTimeAgo = (date: string) => {
  const passed = Date.now() - new Date(date).getTime();
  const format = new Intl.RelativeTimeFormat('en-US');

  if (passed < MINUTE) return 'just now';

  if (passed < HOUR) return format.format(-Math.floor(passed / MINUTE), 'minute');

  if (passed < DAY) return format.format(-Math.floor(passed / HOUR), 'hour');

  return formatAge(date);
};
