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

/** Undefined while it's incomplete, also takes the short form like "#fff" and values without the # */
const parseColor = (text: string) => {
  const hex = text.trim().replace(/^#/, '').toLowerCase();

  if (!hex) return null;

  if (/^[0-9a-f]{3}$/.test(hex)) return `#${hex.replace(/./g, '$&$&')}`;

  return /^[0-9a-f]{6}$/.test(hex) ? `#${hex}` : undefined;
};

const colorText = ref('');

const setColor = (color: string | null) => {
  state.value.color = color;
  colorText.value = color ?? '';
};

const readColor = () => {
  const color = parseColor(colorText.value);
  if (color !== undefined) state.value.color = color;
};

// A wrong value stays, the form can't be saved until it's fixed
const formatColor = () => {
  const color = parseColor(colorText.value);
  if (color !== undefined) setColor(color);
};

watch(isOpen, () => {
  if (!isOpen.value) return;

  state.value = getState(props.role);
  colorText.value = state.value.color ?? '';
});

const hasFullAccess = computed(() => state.value.permissions.includes(FULL_ACCESS));
const preview = computed(() => ({ ...state.value, name: state.value.name.trim() || 'New role' }));

// A role can have an icon that isn't part of the list
const icons = computed(() => (props.role?.icon && !roleIcons.includes(props.role.icon) ? [props.role.icon, ...roleIcons] : roleIcons));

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
          <div class="flex items-center gap-2">
            <UPopover :ui="{ content: 'z-502 p-3' }">
              <UButton color="neutral" size="lg" square aria-label="Pick a color">
                <span class="size-5 rounded-full bg-primary" :style="state.color ? { backgroundColor: state.color } : undefined" />
              </UButton>
              <template #content>
                <UColorPicker :model-value="state.color ?? undefined" @update:model-value="setColor($event?.toLowerCase() ?? null)" />
              </template>
            </UPopover>
            <UInput
              v-model="colorText"
              size="lg"
              placeholder="Default"
              aria-label="Color code"
              pattern="\s*#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})\s*"
              title="A color code like #7185f5"
              spellcheck="false"
              autocomplete="off"
              class="w-32"
              @update:model-value="readColor"
              @change="formatColor"
            />
            <UButton v-if="state.color" label="Reset" color="neutral" variant="ghost" @click="setColor(null)" />
          </div>
        </UFormField>

        <div class="flex flex-col gap-1.5" role="group" aria-labelledby="role-icon-label">
          <span id="role-icon-label" class="text-sm font-medium">Icon</span>
          <div class="flex flex-wrap gap-1">
            <UButton icon="fas:ban" title="No icon" aria-label="No icon" color="neutral" :variant="state.icon ? 'ghost' : 'soft'" :aria-pressed="!state.icon" @click="state.icon = null" />
            <UButton
              v-for="icon in icons"
              :key="icon"
              :icon="icon"
              :aria-label="icon.slice(4).replaceAll('-', ' ')"
              :color="state.icon === icon ? 'primary' : 'neutral'"
              :variant="state.icon === icon ? 'soft' : 'ghost'"
              :aria-pressed="state.icon === icon"
              @click="state.icon = icon"
            />
          </div>
        </div>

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
