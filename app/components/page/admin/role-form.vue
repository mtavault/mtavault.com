<script lang="ts" setup>
import { useAbility } from '@casl/vue';
import { FULL_ACCESS, roleIcons, rolePermissions, type AdminRole } from '~/utils/role';

const props = defineProps<{
  /** Missing for a new one */
  role?: AdminRole;
}>();
const emit = defineEmits<{ saved: [] }>();
const isOpen = defineModel<boolean>('open', { required: true });

const { $api } = useNuxtApp();
const ability = useAbility();
const toast = useToast();

const getState = (role?: AdminRole) => ({
  name: role?.name ?? '',
  description: role?.description ?? '',
  icon: role?.icon ?? null,
  color: role?.color ?? null,
  permissions: [...(role?.permissions ?? [])],
});

const state = ref(getState());
const isSaving = ref(false);

watch(isOpen, () => {
  if (isOpen.value) state.value = getState(props.role);
});

const hasFullAccess = computed(() => state.value.permissions.includes(FULL_ACCESS));
const preview = computed(() => ({ ...state.value, name: state.value.name.trim() || 'New role' }));

const permissions = computed(() => [{ value: FULL_ACCESS, label: 'Full access', hint: 'Everything below and whatever is added later' }, ...rolePermissions]);

const isOn = (permission: string) => hasFullAccess.value || state.value.permissions.includes(permission);

const isLocked = (permission: string) => {
  // Nobody can lock themselves out or give away more than they have
  if (props.role?.isOwn || !ability.can('manage', permission)) return true;

  return hasFullAccess.value && permission !== FULL_ACCESS;
};

const setPermission = (permission: string, value: boolean) => {
  const others = state.value.permissions.filter((entry) => entry !== permission);
  state.value.permissions = value ? [...others, permission] : others;
};

const save = async () => {
  const { role } = props;
  isSaving.value = true;

  try {
    await $api(role ? `/role/${role.id}` : '/role', { method: role ? 'PATCH' : 'POST', body: state.value });
    toast.add({ title: `${state.value.name.trim()} was ${role ? 'saved' : 'created'}`, icon: 'fas:check', color: 'success' });
    isOpen.value = false;
    emit('saved');
  } catch (err: any) {
    toast.add({ title: 'Could not save the role', description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  }

  isSaving.value = false;
};
</script>
<template>
  <UModal v-model:open="isOpen" :title="role ? 'Edit Role' : 'New Role'" :dismissible="!isSaving" :ui="{ overlay: 'z-500', content: 'z-501', footer: 'justify-end' }">
    <template #body>
      <form id="role-form" class="flex flex-col gap-5" @submit.prevent="save">
        <div class="flex"><AppRoleBadge :role="preview" /></div>

        <UFormField label="Name" required>
          <UInput v-model="state.name" required maxlength="30" size="lg" class="w-full" />
        </UFormField>

        <UFormField label="Description" hint="Shown when hovering the role on a profile">
          <UInput v-model="state.description" maxlength="150" size="lg" class="w-full" />
        </UFormField>

        <UFormField label="Color">
          <PageAdminColorInput v-model="state.color" />
        </UFormField>

        <PageAdminIconPicker v-model="state.icon" :icons="roleIcons" />

        <div class="flex flex-col gap-3" role="group" aria-labelledby="role-permissions-label">
          <div>
            <span id="role-permissions-label" class="text-sm font-medium">Permissions</span>
            <p v-if="role?.isOwn" class="text-sm text-muted">This is your own role, so its permissions can't be changed by you.</p>
          </div>
          <USwitch
            v-for="{ value, label, hint } in permissions"
            :key="value"
            :model-value="isOn(value)"
            :label="label"
            :description="hint"
            :disabled="isLocked(value)"
            @update:model-value="setPermission(value, $event)"
          />
        </div>
      </form>
    </template>
    <template #footer>
      <UButton label="Cancel" color="neutral" variant="ghost" :disabled="isSaving" @click="isOpen = false" />
      <UButton type="submit" form="role-form" :label="role ? 'Save' : 'Create role'" variant="solid" :loading="isSaving" />
    </template>
  </UModal>
</template>
