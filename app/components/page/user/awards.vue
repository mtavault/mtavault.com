<script lang="ts" setup>
import { useAbility } from '@casl/vue';
import { fillGoal, formatReached, getLevelLabel, type ProfileAward } from '~/utils/automatic-award';
import { formatPeriod, groupAwards, placeColors, placeLabels, type AwardLook, type GivenAward, type UserAward } from '~/utils/award';
import { formatDate } from '~/utils/format';

type AwardedMap = { resource: UserAward['resource']; period?: string | null; place?: number };

type AwardEntry = AwardLook & {
  key: string;
  /** The best one, only for awards that were given by hand */
  place?: number;
  /** Next to the name, how often it was won or its level */
  label?: string;
  description?: string | null;
  /** Like "50 maps" */
  nextGoal?: string | null;
  receivedAt?: string | null;
  maps: AwardedMap[];
  /** Only automatic ones can be taken away here */
  automaticId?: string;
};

const props = defineProps<{
  /** Won by the maps of the user */
  awards: UserAward[];
  userAwards: GivenAward[];
  automaticAwards: ProfileAward[];
  userId: string;
  userName: string;
}>();
const emit = defineEmits<{ changed: [] }>();

const { $api } = useNuxtApp();
const ability = useAbility();
const toast = useToast();

const formatCount = (count: number) => (count > 1 ? `×${count}` : undefined);

const getMapAwardEntry = ({ award, entries, bestPlace, winCount }: ReturnType<typeof groupAwards>[number]): AwardEntry => ({
  key: award.slug,
  name: award.name,
  icon: award.icon,
  color: award.color,
  place: bestPlace,
  label: formatCount(winCount),
  maps: entries,
});

const getUserAwardEntry = ({ name, icon, color, slug, description, givenAt }: GivenAward): AwardEntry => ({
  key: slug,
  name,
  icon,
  color,
  place: 1,
  description,
  receivedAt: givenAt,
  maps: [],
});

const getAutomaticEntry = (award: ProfileAward): AwardEntry => ({
  key: `${award.id}-${award.goal}`,
  name: fillGoal(award.name, award.goal),
  icon: award.icon,
  color: award.color,
  label: formatCount(award.maps.length) ?? getLevelLabel(award),
  description: award.description && fillGoal(award.description, award.goal),
  nextGoal: award.nextGoal && formatReached(award.nextGoal, award.stat),
  receivedAt: award.earnedAt,
  maps: award.maps.map((resource) => ({ resource })),
  automaticId: award.id,
});

/** Wins come first, then the places behind them */
const entries = computed(() => {
  const manual = [...groupAwards(props.awards).map(getMapAwardEntry), ...props.userAwards.map(getUserAwardEntry)];

  return [...manual.sort((a, b) => a.place! - b.place!), ...props.automaticAwards.map(getAutomaticEntry)];
});

const canManage = computed(() => ability.can('manage', 'award'));

/** `id` is the one of the map or user that loses the award */
const selected = ref<{ awardId: string; title: string; id: string; name: string }>();
const isConfirmOpen = ref(false);
const isSaving = ref(false);

const confirm = (entry: AwardEntry, id: string, name: string) => {
  if (!entry.automaticId) return;

  selected.value = { awardId: entry.automaticId, title: entry.name, id, name };
  isConfirmOpen.value = true;
};

const revoke = async () => {
  if (!selected.value) return;

  const { awardId, title, id } = selected.value;
  isSaving.value = true;

  try {
    await $api(`/award/${awardId}/grant/${id}`, { method: 'DELETE' });
    toast.add({ title: `${title} was taken away`, icon: 'fas:check', color: 'success' });
    isConfirmOpen.value = false;
    emit('changed');
  } catch (err: any) {
    toast.add({ title: 'Could not take away the award', description: err?.data?.message ?? 'Please try again.', icon: 'fas:triangle-exclamation', color: 'error' });
  } finally {
    isSaving.value = false;
  }
};
</script>
<template>
  <div>
    <!-- On tablets the last ones need space for their name -->
    <ul class="flex flex-wrap gap-1.5 sm:max-lg:pr-40" aria-label="Awards">
      <li v-for="entry in entries" :key="entry.key" class="flex">
        <UPopover :content="{ align: 'start' }" :ui="{ content: 'w-72 max-w-[calc(100vw-2rem)] p-3' }">
          <button type="button" class="group/award flex cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
            <AwardIconBadge :award="entry" :place="entry.place" :subtle="!entry.place">
              <span v-if="entry.label" class="text-muted tabular-nums">{{ entry.label }}</span>
            </AwardIconBadge>
          </button>

          <template #content>
            <div class="flex flex-col gap-1 text-sm">
              <p class="font-semibold text-highlighted">{{ entry.name }}</p>
              <p v-if="entry.description" class="text-toned">{{ entry.description }}</p>

              <ul v-if="entry.maps.length" class="-mx-1.5 mt-1 flex max-h-60 flex-col overflow-y-auto" :aria-label="`Maps with ${entry.name}`">
                <li v-for="{ resource, period, place } in entry.maps" :key="`${period}-${resource.id}`" class="flex items-center gap-1">
                  <ResourceLink
                    :id="resource.sfu"
                    :type="resource.type"
                    class="flex min-w-0 flex-1 items-center gap-2.5 rounded-md p-1.5 transition-colors hover:bg-elevated focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
                  >
                    <span class="aspect-video h-9 shrink-0 overflow-hidden rounded">
                      <ResourceThumbnail :resource="resource" width="160" height="90" loading="lazy" alt="" class="size-full object-cover" />
                    </span>
                    <span class="flex min-w-0 flex-1 flex-col">
                      <span class="truncate font-medium text-highlighted">{{ resource.name }}</span>
                      <span v-if="period" class="text-xs text-muted">{{ formatPeriod(period) }}</span>
                    </span>
                    <span v-if="period && place" class="shrink-0 text-xs font-semibold" :style="{ color: placeColors[place] }">{{ placeLabels[place] }}</span>
                  </ResourceLink>
                  <UButton
                    v-if="canManage && entry.automaticId"
                    icon="fas:ban"
                    color="error"
                    variant="ghost"
                    size="xs"
                    title="Take away"
                    :aria-label="`Take away from ${resource.name}`"
                    @click="confirm(entry, resource.id, resource.name)"
                  />
                </li>
              </ul>

              <template v-else>
                <p v-if="entry.nextGoal" class="text-xs text-muted">Next goal: {{ entry.nextGoal }}</p>
                <p v-if="entry.receivedAt" class="text-xs text-muted">
                  Received on <time :datetime="entry.receivedAt">{{ formatDate(entry.receivedAt) }}</time>
                </p>
              </template>

              <UButton
                v-if="canManage && entry.automaticId && !entry.maps.length"
                label="Take away"
                icon="fas:ban"
                color="error"
                size="xs"
                class="mt-2 self-start"
                @click="confirm(entry, userId, userName)"
              />
            </div>
          </template>
        </UPopover>
      </li>
    </ul>

    <AppConfirmModal v-model:open="isConfirmOpen" :title="`Take away ${selected?.title}?`" confirm-label="Take away" :loading="isSaving" @confirm="revoke">
      <p class="text-sm text-toned">
        <strong>{{ selected?.name }}</strong> loses this award and can't get it for the same goal again. Higher goals can still be reached. This action cannot be undone.
      </p>
    </AppConfirmModal>
  </div>
</template>
