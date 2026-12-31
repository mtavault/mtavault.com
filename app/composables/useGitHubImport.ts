/** What to pick if the release contains several files or resources */
export type ReleaseChoice = { field: 'file' | 'folder'; options: string[] };

const isChoice = (result: object): result is { choice: ReleaseChoice } => 'choice' in result;

export const useGitHubImport = () => {
  const { $api } = useNuxtApp();

  const isImporting = ref(false);
  const error = ref<string>();
  const choice = ref<ReleaseChoice>();
  const picked = ref<{ file?: string; folder?: string }>({});

  const reset = () => {
    error.value = undefined;
    choice.value = undefined;
    picked.value = {};
  };

  /** Returns nothing if it failed or the user has to choose first. The same request is sent again with the answer. */
  const send = async <T extends object>(path: string, body: Record<string, unknown>): Promise<T | undefined> => {
    error.value = undefined;
    isImporting.value = true;

    try {
      const result = await $api<T | { choice: ReleaseChoice }>(path, { method: 'POST', body: { ...body, ...picked.value } });
      if (!isChoice(result)) return result;

      choice.value = result.choice;
    } catch (err: any) {
      error.value = err?.data?.message ?? 'The import failed. Please try again.';
    } finally {
      isImporting.value = false;
    }
  };

  const isWaitingForChoice = computed(() => Boolean(choice.value && !picked.value[choice.value.field]));

  return { send, reset, isImporting, error, choice, picked, isWaitingForChoice };
};
