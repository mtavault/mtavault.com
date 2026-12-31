<script lang="ts" setup>
import { useRoles } from '~/composables/useRoles';
import { useUserSession } from '~/composables/useUserSession';
import { formatDate } from '~/utils/format';
import { getPermissionLabels, NO_ROLE } from '~/utils/role';

type ListedUser = { id: string; username: string; displayName: string; avatarUrl: string | null; roleId: string | null; createdAt: string; authors: string[] };
type UserList = { total: number; pageSize: number; data: ListedUser[] };

const ALL_USERS = 'all';

definePageMeta({ layout: 'admin', middleware: 'admin' });
useSeoMeta({ title: 'Users', robots: 'noindex' });

const { $api } = useNuxtApp();
const { user: me } = useUserSession();
const route = useRoute();
const router = useRouter();
const toast = useToast();

const getText = (value: unknown) => (typeof value === 'string' ? value : '');

const search = computed(() => getText(route.query.search));
const role = computed(() => getText(route.query.role) || ALL_USERS);
const page = computed(() => Math.max(1, Math.trunc(Number(route.query.page)) || 1));

const [{ data: roles, refresh: refreshRoles }, { data: users, error, status, refresh }] = await Promise.all([
  useRoles(),
  useAsyncData('admin-users', () => $api<UserList>('/user', { query: { search: search.value, role: role.value, page: page.value } }), { watch: [search, role, page] }),
]);

// Every change of the filters starts at the first page again
const setQuery = (query: { search?: string; role?: string }) => {
  const next = { search: search.value, role: role.value, ...query };

  return router.replace({ query: { search: next.search || undefined, role: next.role === ALL_USERS ? undefined : next.role } });
};

const searchInput = ref(search.value);

watchDebounced(searchInput, () => searchInput.value.trim() !== search.value && setQuery({ search: searchInput.value.trim() }), { debounce: 300 });
watch(search, () => {
  if (searchInput.value.trim() !== search.value) searchInput.value = search.value;
});

const results = useTemplateRef<HTMLElement>('results');

const goToPage = (number: number) => {
  navigateTo({ query: { ...route.query, page: number > 1 ? number : undefined } });
  // Only a part of the page scrolls
  results.value?.scrollIntoView({ behavior: 'smooth' });
};

const roleItems = computed(() => [{ label: 'No role', value: NO_ROLE, disabled: false }, ...(roles.value ?? []).map(({ id, name, canManage }) => ({ label: name, value: id, disabled: !canManage }))]);
const filterItems = computed(() => [{ label: 'All users', value: ALL_USERS }, ...roleItems.value.map(({ label, value }) => ({ label, value }))]);

const getRole = (id?: string | null) => roles.value?.find((entry) => entry.id === id);
const getName = (user: ListedUser) => user.displayName || user.username;

/** Why the role can't be changed */
const getLockReason = (user: ListedUser) => {
  if (user.id === me.value?.id) return 'You cannot change your own role';

  if (getRole(user.roleId)?.canManage === false) return 'This role has permissions you do not have';

  return undefined;
};

const change = ref<{ user: ListedUser; roleId: string | null }>();
const isConfirmOpen = ref(false);
const isSaving = ref(false);

const newRole = computed(() => getRole(change.value?.roleId));

const confirm = (user: ListedUser, value: string) => {
  const roleId = value === NO_ROLE ? null : value;
  if (roleId === user.roleId) return;

  change.value = { user, roleId };
  isConfirmOpen.value = true;
};

const save = async () => {
  if (!change.value) return;

  const { user, roleId } = change.value;
  isSaving.value = true;

  try {
    await $api(`/user/${user.id}/role`, { method: 'PATCH', body: { roleId } });
    toast.add({ title: `The role of ${getName(user)} was changed`, icon: 'fas:check', color: 'success' });
  } catch (err: any) {
    toast.add({ title: 'Could not change the role', description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  }

  await Promise.all([refresh(), refreshRoles()]);
  isSaving.value = false;
  isConfirmOpen.value = false;
};
</script>
<template>
  <AppDashboardPanel title="Users">
    <div ref="results" class="flex scroll-mt-40 flex-col gap-6">
      <UPageCard icon="fas:users" title="All Users">
        <div class="flex flex-col gap-3">
          <div class="flex flex-wrap gap-3">
            <UInput
              v-model="searchInput"
              icon="fas:magnifying-glass"
              placeholder="Search by name, Discord username or author..."
              aria-label="Search users"
              class="min-w-48 flex-1"
              :ui="{ leadingIcon: 'size-4' }"
            />
            <USelect :model-value="role" :items="filterItems" aria-label="Role" class="w-44" @update:model-value="setQuery({ role: $event })" />
          </div>

          <AppLoadError v-if="error" title="Could not load the users" @retry="refresh()" />

          <template v-else-if="users">
            <p class="text-sm text-muted tabular-nums" aria-live="polite">{{ users.total.toLocaleString('en-US') }} {{ users.total === 1 ? 'user' : 'users' }}</p>

            <ul class="flex flex-col divide-y divide-default" :class="{ 'opacity-50': status === 'pending' }">
              <li v-for="user in users.data" :key="user.id" class="flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5 text-sm">
                <NuxtLink :to="{ name: 'users-username', params: { username: user.username } }" class="group flex min-w-0 flex-1 basis-56 items-center gap-3">
                  <AppAvatar :src="user.avatarUrl" size="lg" />
                  <span class="flex min-w-0 flex-col">
                    <span class="truncate font-medium text-highlighted group-hover:underline">{{ getName(user) }}</span>
                    <span class="truncate text-xs text-muted">{{ user.username }}</span>
                  </span>
                </NuxtLink>

                <span class="w-44 truncate text-xs text-muted max-lg:hidden" :title="user.authors.join(', ')">{{ user.authors.join(', ') }}</span>
                <time :datetime="user.createdAt" title="Joined" class="w-24 text-xs text-muted tabular-nums max-md:hidden">{{ formatDate(user.createdAt) }}</time>

                <span :title="getLockReason(user)" class="max-sm:w-full">
                  <USelect
                    :model-value="user.roleId ?? NO_ROLE"
                    :items="roleItems"
                    :disabled="!roles || !!getLockReason(user)"
                    :aria-label="`Role of ${getName(user)}`"
                    class="w-44 max-sm:w-full"
                    @update:model-value="confirm(user, $event)"
                  />
                </span>
              </li>
            </ul>
          </template>
        </div>
      </UPageCard>

      <AppPagination v-if="users && !error" :page="page" :limit="users.pageSize" :total="users.total" @update:page="goToPage" />
    </div>

    <AppConfirmModal v-model:open="isConfirmOpen" title="Change this role?" confirm-label="Change role" confirm-color="primary" :loading="isSaving" @confirm="save">
      <div v-if="change" class="flex flex-col gap-2 text-sm text-toned">
        <p v-if="newRole">
          <strong>{{ getName(change.user) }}</strong> gets the role <strong>{{ newRole.name }}</strong>.
        </p>
        <p v-else>
          <strong>{{ getName(change.user) }}</strong> will no longer have a role.
        </p>
        <p v-if="newRole">Permissions: {{ getPermissionLabels(newRole.permissions).join(', ') || 'None' }}</p>
      </div>
    </AppConfirmModal>
  </AppDashboardPanel>
</template>
