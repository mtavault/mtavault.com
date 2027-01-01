import { toDay } from '~/utils/resource-form';

/** MTA did not exist before, older dates come from programs that save none */
const FIRST_DAY = '2003-01-01';

/** The day when something in the zip was last changed, like 2024-12-31. Usually shortly before it was released. */
export const useFileDate = (source: string, version?: string) => {
  const { $api } = useNuxtApp();

  const { data } = useAsyncData(
    `file-date-${source}`,
    async () => {
      const files = await $api<{ modifiedAt?: string | null }[]>(`${source}/files`, { query: { version } });
      const today = toDay(new Date());
      const days = files.flatMap(({ modifiedAt }) => (modifiedAt ? toDay(modifiedAt) : [])).filter((day) => day >= FIRST_DAY && day <= today);

      // Undefined would count as not loaded
      return days.sort().at(-1) ?? null;
    },
    // Only a suggestion, the page doesn't have to wait for it
    { lazy: true, server: false },
  );

  return data;
};
