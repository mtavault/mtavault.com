<script lang="ts" setup>
import type { RemovalForm } from '~/utils/removal';

const props = defineProps<{
  resource: any;
}>();

const emit = defineEmits<{ deleted: [] }>();

const { $api } = useNuxtApp();
const toast = useToast();

const isOpen = ref(false);
const isDeleting = ref(false);
const typedName = ref('');
const removal = ref<RemovalForm>({ note: '' });

// Extra spaces in a name are not visible on the page
const normalize = (name: string) => name.trim().replace(/\s+/g, ' ');
const isConfirmed = computed(() => !!removal.value.reason && normalize(typedName.value) === normalize(props.resource.name));

watch(isOpen, () => {
  typedName.value = '';
  removal.value = { note: '' };
});

const remove = async () => {
  if (!isConfirmed.value || isDeleting.value) return;

  isDeleting.value = true;

  try {
    await $api(`/resource/${props.resource.id}`, { method: 'DELETE', body: removal.value });

    isOpen.value = false;
    toast.add({ title: `${props.resource.name} was deleted`, icon: 'fas:check', color: 'success' });
    emit('deleted');
  } catch (err: any) {
    toast.add({ title: `Could not delete ${props.resource.name}`, description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  } finally {
    isDeleting.value = false;
  }
};
</script>
<template>
  <UPageCard :title="`Delete this ${resource.type}`" description="Removes the page with all files, images, likes and views. To only hide it, set it to private instead.">
    <UModal
      v-model:open="isOpen"
      :title="`Delete ${resource.name}?`"
      description="All versions of the file are deleted too. This action cannot be undone."
      :dismissible="!isDeleting"
      :ui="{ overlay: 'z-500', content: 'z-501', footer: 'justify-end' }"
    >
      <UButton label="Delete" icon="fas:trash" color="error" class="self-start justify-self-start" />

      <template #body>
        <form id="delete-resource" class="flex flex-col gap-6" @submit.prevent="remove">
          <AppRemovalFields v-model="removal" />

          <UFormField :label="`Type the name of the ${resource.type} to confirm`" :help="resource.name">
            <UInput v-model="typedName" autocomplete="off" size="lg" class="w-full" />
          </UFormField>
        </form>
      </template>

      <template #footer>
        <UButton label="Cancel" color="neutral" variant="ghost" :disabled="isDeleting" @click="isOpen = false" />
        <UButton type="submit" form="delete-resource" label="Delete" color="error" variant="solid" :disabled="!isConfirmed" :loading="isDeleting" />
      </template>
    </UModal>
  </UPageCard>
</template>
