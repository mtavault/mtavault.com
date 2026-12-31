<script lang="ts" setup>
import { useAbility } from '@casl/vue';
import { describeChange, getChangeTitle, type UploadChange } from '~/utils/change';
import { formatTimeAgo } from '~/utils/format';
import { useResource } from '~/composables/useResource';

type ChangePage = { data: UploadChange[]; limit: number; total: number };

const route = useRoute();
const ability = useAbility();
const { $api } = useNuxtApp();

const { data: resource } = await useResource(route.params.id as string);
if (!ability.can('manage', resource.value.type)) throw createError({ statusCode: 403, statusMessage: 'Not allowed', fatal: true });

const page = ref(1);

const {
  data: changes,
  error,
  status,
  refresh,
} = await useAsyncData(`changes-${route.params.id}`, () => $api<ChangePage>(`/admin/uploads/${resource.value.id}/changes`, { query: { page: page.value } }), {
  // It can be approved right above the list
  watch: [page, () => resource.value.isPublished],
});

const entries = computed(() => (changes.value?.data ?? []).map((change) => ({ ...change, title: getChangeTitle(change), fields: change.fields.map(describeChange) })));
</script>
<template>
  <AppLoadError v-if="error" title="Could not load the changes" @retry="refresh()" />

  <UEmpty v-else-if="!entries.length" icon="fas:list-check" title="No changes yet" description="Everything that is changed from now on shows up here." />

  <div v-else-if="changes" class="flex flex-col gap-6">
    <UPageCard>
      <ul class="flex flex-col divide-y divide-default" :class="{ 'opacity-50': status === 'pending' }">
        <li v-for="change in entries" :key="change.id" class="flex gap-3 py-4 first:pt-0 last:pb-0">
          <AppAvatar :src="change.user?.avatarUrl" size="sm" class="shrink-0" />

          <div class="flex min-w-0 flex-1 flex-col gap-3 pt-0.5">
            <p class="text-sm wrap-anywhere">
              <NuxtLink v-if="change.user" :to="{ name: 'users-username', params: { username: change.user.username } }" class="font-semibold text-highlighted hover:underline">
                {{ change.user.displayName }}
              </NuxtLink>
              <span v-else class="font-semibold text-highlighted">Deleted user</span>
              {{ change.title }}
              <time :datetime="change.createdAt" :title="new Date(change.createdAt).toLocaleString('en-US')" class="text-xs whitespace-nowrap text-muted">
                • {{ formatTimeAgo(change.createdAt) }}
              </time>
            </p>

            <dl v-if="change.fields.length" class="flex flex-col gap-3 text-sm">
              <div v-for="field in change.fields" :key="field.label" class="grid gap-x-4 gap-y-1 sm:grid-cols-[9rem_1fr]">
                <dt class="text-muted">{{ field.label }}</dt>
                <dd class="flex min-w-0 flex-col gap-1">
                  <span v-if="field.note">{{ field.note }}</span>
                  <p v-for="value in field.removed" :key="`removed-${value}`" class="flex gap-2 text-red-300">
                    <UIcon name="fas:minus" class="mt-1 size-3 shrink-0" aria-hidden="true" />
                    <del class="max-h-60 min-w-0 overflow-y-auto wrap-anywhere whitespace-pre-line no-underline">{{ value }}</del>
                  </p>
                  <p v-for="value in field.added" :key="`added-${value}`" class="flex gap-2 text-emerald-300">
                    <UIcon name="fas:plus" class="mt-1 size-3 shrink-0" aria-hidden="true" />
                    <ins class="max-h-60 min-w-0 overflow-y-auto wrap-anywhere whitespace-pre-line no-underline">{{ value }}</ins>
                  </p>
                </dd>
              </div>
            </dl>
          </div>
        </li>
      </ul>
    </UPageCard>

    <AppPagination v-model:page="page" :limit="changes.limit" :total="changes.total" />
  </div>
</template>
