<script lang="ts" setup>
import { useAbility } from '@casl/vue';
import { getAchievementCards, type AchievementCard, type UserAchievement } from '~/utils/achievement';
import { formatDate } from '~/utils/format';

const props = defineProps<{ achievements: UserAchievement[]; userId: string; userName: string }>();
const emit = defineEmits<{ changed: [] }>();

const { $api } = useNuxtApp();
const ability = useAbility();
const toast = useToast();

/** Two rows in the sidebar */
const COLLAPSED_COUNT = 6;

const cards = computed(() => getAchievementCards(props.achievements));
const isExpanded = ref(false);
const visibleCards = computed(() => (isExpanded.value ? cards.value : cards.value.slice(0, COLLAPSED_COUNT)));

const canManage = computed(() => ability.can('manage', 'user'));

const selected = ref<AchievementCard>();
const isConfirmOpen = ref(false);
const isSaving = ref(false);

const confirm = (card: AchievementCard) => {
  selected.value = card;
  isConfirmOpen.value = true;
};

const revoke = async () => {
  const card = selected.value;
  if (!card) return;

  isSaving.value = true;

  try {
    await $api(`/user/${props.userId}/achievement/${card.key}`, { method: 'DELETE' });
    toast.add({ title: `${card.name} was taken away`, icon: 'fas:check', color: 'success' });
    isConfirmOpen.value = false;
    emit('changed');
  } catch (err: any) {
    toast.add({ title: 'Could not take away the achievement', description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  } finally {
    isSaving.value = false;
  }
};
</script>
<template>
  <UPageCard icon="fas:medal" title="Achievements">
    <ul class="grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-x-1 gap-y-3">
      <li v-for="card in visibleCards" :key="card.key">
        <UPopover :ui="{ content: 'w-60 max-w-[calc(100vw-2rem)] p-3' }">
          <button
            type="button"
            class="group/achievement flex w-full cursor-pointer flex-col items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
            :style="{ '--achievement-color': card.color }"
          >
            <span
              class="relative flex size-12 items-center justify-center rounded-full bg-(--achievement-color)/15 ring ring-(--achievement-color)/40 transition-colors ring-inset group-hover/achievement:bg-(--achievement-color)/30"
            >
              <UIcon :name="card.icon" class="size-5 text-(--achievement-color)" />
              <!-- Every color is bright enough for dark text -->
              <span v-if="card.level" class="absolute -bottom-1.5 rounded-full bg-(--achievement-color) px-1.5 text-[0.6875rem] leading-4 font-bold text-black tabular-nums ring-2 ring-(--ui-bg)">{{
                card.level
              }}</span>
            </span>
            <span class="text-center text-xs leading-tight font-medium text-toned transition-colors group-hover/achievement:text-highlighted">{{ card.name }}</span>
          </button>

          <template #content>
            <div class="flex flex-col gap-1 text-sm">
              <p class="font-semibold text-highlighted">{{ card.name }}</p>
              <p class="text-toned">{{ card.description }}</p>
              <p v-if="card.next" class="text-xs text-muted">Next goal: {{ card.next }}</p>
              <p v-if="card.earnedAt" class="text-xs text-muted">
                Earned on <time :datetime="card.earnedAt">{{ formatDate(card.earnedAt) }}</time>
              </p>
              <UButton v-if="canManage" label="Take away" icon="fas:ban" color="error" size="xs" class="mt-2 self-start" @click="confirm(card)" />
            </div>
          </template>
        </UPopover>
      </li>
    </ul>

    <UButton
      v-if="cards.length > COLLAPSED_COUNT"
      :label="isExpanded ? 'Show less' : `Show all ${cards.length}`"
      :trailing-icon="isExpanded ? 'fas:chevron-up' : 'fas:chevron-down'"
      :aria-expanded="isExpanded"
      color="neutral"
      variant="ghost"
      size="sm"
      block
      @click="isExpanded = !isExpanded"
    />

    <AppConfirmModal v-model:open="isConfirmOpen" :title="`Take away ${selected?.name}?`" confirm-label="Take away" :loading="isSaving" @confirm="revoke">
      <p class="text-sm text-toned">
        <strong>{{ userName }}</strong> loses this achievement and can't earn the same goal again. Higher goals can still be reached. This action cannot be undone.
      </p>
    </AppConfirmModal>
  </UPageCard>
</template>
