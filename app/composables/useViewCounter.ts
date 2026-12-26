/** Counts opening a resource page as a view, once per day and browser. Authors don't add views to their own uploads. */
export const useViewCounter = (resource: any) => {
  const { $api } = useNuxtApp();
  const viewed = useLocalStorage<{ day: string; ids: string[] }>('viewed-resources', { day: '', ids: [] });

  // Only runs in the browser, so crawlers and link previews are not counted
  onMounted(async () => {
    console.log(resource);
    if (resource.canEdit) return;

    const day = new Date().toISOString().slice(0, 10);
    const ids = viewed.value.day === day ? viewed.value.ids : [];
    if (ids.includes(resource.id)) return;

    viewed.value = { day, ids: [...ids, resource.id] };

    // A missed view is not worth an error message
    await $api(`/resource/${resource.id}/view`, { method: 'POST' }).catch(() => {});
  });
};
