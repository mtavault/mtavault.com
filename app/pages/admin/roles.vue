<script lang="ts" setup>
import { useAbility } from '@casl/vue';
import { useRoles } from '~/composables/useRoles';
import { getPermissionLabels, type AdminRole } from '~/utils/role';

definePageMeta({ layout: 'admin', middleware: 'admin' });
useSeoMeta({ title: 'Roles', robots: 'noindex' });

const { $api } = useNuxtApp();
const ability = useAbility();
const toast = useToast();

const { data: roles, error, refresh } = await useRoles();

const selected = ref<AdminRole>();
const isFormOpen = ref(false);
const isConfirmOpen = ref(false);
const isDeleting = ref(false);

const canSeeUsers = computed(() => ability.can('manage', 'user'));

const getUsers = (role: AdminRole) => `${role.userCount.toLocaleString('en-US')} ${role.userCount === 1 ? 'user' : 'users'}`;

const openForm = (role?: AdminRole) => {
  selected.value = role;
  isFormOpen.value = true;
};

const confirm = (role: AdminRole) => {
  selected.value = role;
  isConfirmOpen.value = true;
};

const remove = async () => {
  const role = selected.value;
  if (!role) return;

  isDeleting.value = true;

  try {
    await $api(`/role/${role.id}`, { method: 'DELETE' });
    toast.add({ title: `${role.name} was deleted`, icon: 'fas:check', color: 'success' });
  } catch (err: any) {
    toast.add({ title: `Could not delete ${role.name}`, description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  }

  await refresh();
  isDeleting.value = false;
  isConfirmOpen.value = false;
};
</script>
<template>
  <AppDashboardPanel title="Roles">
    <AppLoadError v-if="error" title="Could not load the roles" @retry="refresh()" />

    <UPageCard v-else icon="fas:user-shield" title="All Roles">
      <div class="flex flex-col gap-3">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <p class="text-sm text-muted">A role is shown on the profile and determines the permissions of a user.</p>
          <UButton label="New role" icon="fas:plus" variant="solid" @click="openForm()" />
        </div>

        <p v-if="!roles?.length" class="text-sm text-muted">There are no roles yet.</p>

        <ul v-else class="flex flex-col divide-y divide-default">
          <li v-for="role in roles" :key="role.id" class="flex items-center justify-between gap-4 py-3 text-sm">
            <div class="flex min-w-0 flex-col gap-1.5">
              <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
                <AppRoleBadge :role="role" />
                <NuxtLink v-if="canSeeUsers && role.userCount" :to="{ path: '/admin/users', query: { role: role.id } }" class="text-xs text-muted tabular-nums hover:text-highlighted hover:underline">
                  {{ getUsers(role) }}
                </NuxtLink>
                <span v-else class="text-xs text-muted tabular-nums">{{ getUsers(role) }}</span>
                <span v-if="role.isOwn" class="text-xs text-muted">Your role</span>
              </div>
              <p v-if="role.description" class="wrap-anywhere text-toned">{{ role.description }}</p>
              <p class="text-xs text-muted">{{ getPermissionLabels(role.permissions).join(', ') || 'No permissions' }}</p>
            </div>

            <div v-if="role.canManage" class="flex shrink-0 gap-2">
              <UButton icon="fas:pen" color="neutral" size="sm" title="Edit" :aria-label="`Edit ${role.name}`" @click="openForm(role)" />
              <UButton v-if="!role.isOwn" icon="fas:trash" color="error" size="sm" title="Delete" :aria-label="`Delete ${role.name}`" @click="confirm(role)" />
            </div>
          </li>
        </ul>
      </div>
    </UPageCard>

    <PageAdminRoleForm v-model:open="isFormOpen" :role="selected" @saved="refresh()" />

    <AppConfirmModal v-model:open="isConfirmOpen" title="Delete this role?" confirm-label="Delete role" :loading="isDeleting" @confirm="remove">
      <p v-if="selected" class="text-sm text-toned">
        <template v-if="selected.userCount">
          <strong>{{ getUsers(selected) }}</strong> will no longer have the role <strong>{{ selected.name }}</strong> and its permissions. This action cannot be undone.
        </template>
        <template v-else>
          No user has the role <strong>{{ selected.name }}</strong>. This action cannot be undone.
        </template>
      </p>
    </AppConfirmModal>
  </AppDashboardPanel>
</template>
