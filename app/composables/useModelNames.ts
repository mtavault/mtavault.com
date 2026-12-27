import { gtasaVehicles } from '~/utils/game/vehicles';

/**
 * Names of the models with these ids. The list of all objects is large, so the server only sends the names a page needs.
 * The browser loads the list itself when the ids change later.
 */
export function useModelNames(key: string, ids: MaybeRefOrGetter<number[]>) {
  const getVehicleName = (id: number): string | undefined => gtasaVehicles[id as keyof typeof gtasaVehicles]?.name;
  const objectIds = computed(() => toValue(ids).filter((id) => !getVehicleName(id)));

  const { data: names } = useAsyncData(
    `model-names-${key}`,
    async () => {
      const needed = objectIds.value;
      if (!needed.length) return {};

      const { objectNames } = await import('~/utils/game/object-names');

      return Object.fromEntries(needed.map((id) => [id, objectNames[id]]));
    },
    { lazy: true, default: () => ({}) as Record<number, string | undefined>, watch: [() => objectIds.value.join()] },
  );

  return (id: number) => getVehicleName(id) ?? names.value[id];
}
