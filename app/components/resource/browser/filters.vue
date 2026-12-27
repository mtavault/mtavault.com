<script lang="ts" setup>
import { difficultyColors, typePlurals, gamemodeLabels, difficultyLabels } from '~/utils/resource';
import { useModelNames } from '~/composables/useModelNames';
import { useResourceFilters } from '~/composables/useResourceFilters';

type Option = { value: string; count: number };

const props = defineProps<{
  options?: { types: Option[]; gamemodes: Option[]; difficulties: Option[]; tags: Option[]; models: { value: number; count: number }[]; firstYear: number } | null;
}>();

const [DefineRow, ReuseRow] = createReusableTemplate<{ label: string; count: number; selected: boolean; icon?: string; dot?: string; disabled?: boolean; onSelect: () => void }>();

const POPULAR_TAGS = 12;
const ANY = 'any';

const { variant, filteredType, gamemodes, difficulties, models, tags, author, from, to, featured } = useResourceFilters();

const countOf = (options: Option[] | undefined, value: string) => options?.find((option) => option.value === value)?.count ?? 0;

const typeItems = computed(() => [
  { value: '', label: 'Everything', icon: 'fas:layer-group', count: props.options?.types.reduce((sum, type) => sum + type.count, 0) ?? 0 },
  { value: 'map', label: typePlurals.map, icon: 'fas:map', count: countOf(props.options?.types, 'map') },
  { value: 'resource', label: typePlurals.resource, icon: 'fas:code', count: countOf(props.options?.types, 'resource') },
  { value: 'model', label: typePlurals.model, icon: 'fas:cube', count: countOf(props.options?.types, 'model') },
]);

const toItems = (labels: Record<string, string>, options?: Option[]) =>
  Object.entries(labels)
    .map(([value, label]) => ({ value, label, count: countOf(options, value) }))
    .filter((item) => item.count > 0);

const difficultyItems = computed(() => toItems(difficultyLabels, props.options?.difficulties));
const gamemodeItems = computed(() => toItems(gamemodeLabels, props.options?.gamemodes));

const modelCounts = computed(() => new Map(props.options?.models?.map(({ value, count }) => [String(value), count])));
// A link can contain a model without any uploads
const modelIds = computed(() => [...new Set([...modelCounts.value.keys(), ...models.value])]);
const getModelName = useModelNames('filter-options', () => modelIds.value.map(Number));
const modelItems = computed(() => modelIds.value.map((id) => ({ value: id, label: getModelName(Number(id)) ?? 'Unknown model', count: modelCounts.value.get(id) ?? 0 })));
const isDisabled = (type: string) => !!filteredType.value && filteredType.value !== type;
const isMapDisabled = computed(() => isDisabled('map'));
const isModelDisabled = computed(() => isDisabled('model'));

const tagItems = computed(() => props.options?.tags.map((tag) => ({ ...tag, label: tag.value })) ?? []);
const popularTags = computed(() => tagItems.value.slice(0, POPULAR_TAGS));
const toggled = (list: string[], value: string) => (list.includes(value) ? list.filter((entry) => entry !== value) : [...list, value]);

const yearItems = computed(() => {
  const first = props.options?.firstYear ?? new Date().getFullYear();
  const years = Array.from({ length: new Date().getFullYear() - first + 1 }, (_, i) => String(first + i)).reverse();
  return [{ label: 'Any', value: ANY }, ...years.map((year) => ({ label: year, value: year }))];
});
const fromYear = computed({ get: () => from.value || ANY, set: (value) => (from.value = value === ANY ? '' : value) });
const toYear = computed({ get: () => to.value || ANY, set: (value) => (to.value = value === ANY ? '' : value) });

const authorInput = ref(author.value);
watch(author, (value) => (authorInput.value = value));
watchDebounced(
  authorInput,
  (value) => {
    if (value.trim() !== author.value) author.value = value.trim();
  },
  { debounce: 400 },
);
</script>
<template>
  <DefineRow v-slot="{ label, count, selected, icon, dot, disabled, onSelect }">
    <button
      type="button"
      class="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40"
      :class="selected ? 'bg-primary/20 text-highlighted' : 'text-toned enabled:hover:bg-elevated enabled:hover:text-highlighted'"
      :aria-pressed="selected"
      :disabled="disabled"
      @click="onSelect"
    >
      <UIcon v-if="icon" :name="icon" class="size-4 shrink-0" :class="selected ? 'text-primary' : 'text-muted'" />
      <span v-if="dot" class="mx-1 size-2 shrink-0 rounded-full" :class="dot" />
      <span class="truncate">{{ label }}</span>
      <span class="ml-auto text-xs font-normal text-muted tabular-nums">{{ count.toLocaleString('en-US') }}</span>
      <UIcon v-if="selected && dot" name="fas:check" class="size-3 shrink-0 text-primary" />
    </button>
  </DefineRow>

  <div class="flex flex-col divide-y divide-default *:py-4 *:first:pt-0 *:last:pb-0">
    <section class="flex flex-col gap-0.5" aria-label="Type">
      <ReuseRow
        v-for="item in typeItems"
        :key="item.value"
        :label="item.label"
        :count="item.count"
        :icon="item.icon"
        :selected="variant === item.value"
        :disabled="!!options && !item.count && variant !== item.value"
        :on-select="() => (variant = item.value)"
      />
    </section>

    <section class="flex flex-col gap-2.5 px-2.5" v-if="modelItems.length" :title="isModelDisabled ? 'Only for models' : undefined">
      <h5 class="text-sm! font-semibold" :class="{ 'opacity-40': isModelDisabled }">Model</h5>
      <USelectMenu
        v-model="models"
        multiple
        :disabled="isModelDisabled"
        :items="modelItems"
        value-key="value"
        :filter-fields="['label', 'value']"
        icon="fas:cube"
        placeholder="Name or id..."
        aria-label="Model"
        :search-input="{ placeholder: 'Search by name or id...' }"
        :ui="{ leadingIcon: 'size-4' }"
        class="w-full"
      >
        <template #item-label="{ item }">
          {{ item.label }} <span class="text-xs font-normal text-muted">id {{ item.value }}</span>
        </template>
        <template #item-trailing="{ item }">
          <span class="text-xs text-muted tabular-nums">{{ item.count }}</span>
        </template>
        <template #empty>No uploads for this model</template>
      </USelectMenu>
    </section>

    <section class="flex flex-col gap-0.5" v-if="gamemodeItems.length > 1" :title="isMapDisabled ? 'Only for maps' : undefined">
      <h5 class="mb-1.5 px-2.5 text-sm! font-semibold" :class="{ 'opacity-40': isMapDisabled }">Gamemode</h5>
      <ReuseRow
        v-for="item in gamemodeItems"
        :key="item.value"
        :label="item.label"
        :count="item.count"
        dot="bg-inverted/40"
        :selected="gamemodes.includes(item.value)"
        :disabled="isMapDisabled"
        :on-select="() => (gamemodes = toggled(gamemodes, item.value))"
      />
    </section>

    <section class="flex flex-col gap-0.5" v-if="difficultyItems.length" :title="isMapDisabled ? 'Only for maps' : undefined">
      <h5 class="mb-1.5 px-2.5 text-sm! font-semibold" :class="{ 'opacity-40': isMapDisabled }">Difficulty</h5>
      <ReuseRow
        v-for="item in difficultyItems"
        :key="item.value"
        :label="item.label"
        :count="item.count"
        :dot="difficultyColors[item.value as keyof typeof difficultyColors].dot"
        :selected="difficulties.includes(item.value)"
        :disabled="isMapDisabled"
        :on-select="() => (difficulties = toggled(difficulties, item.value))"
      />
    </section>

    <section class="flex flex-col gap-2.5 px-2.5" v-if="tagItems.length">
      <h5 class="text-sm! font-semibold">Tags</h5>
      <div class="flex flex-wrap gap-1.5">
        <UButton
          v-for="tag in popularTags"
          :key="tag.value"
          size="xs"
          class="gap-1 rounded-full px-2.5 py-0.5"
          :color="tags.includes(tag.value) ? 'primary' : 'neutral'"
          :variant="tags.includes(tag.value) ? 'solid' : 'soft'"
          :aria-pressed="tags.includes(tag.value)"
          @click="tags = toggled(tags, tag.value)"
        >
          <span class="opacity-60" aria-hidden="true">#</span>{{ tag.label }}
        </UButton>
      </div>
      <USelectMenu
        v-model="tags"
        multiple
        :items="tagItems"
        value-key="value"
        icon="fas:tags"
        placeholder="More tags..."
        aria-label="Tags"
        :search-input="{ placeholder: 'Search tags...' }"
        :ui="{ leadingIcon: 'size-4' }"
        class="w-full"
      >
        <template #item-trailing="{ item }">
          <span class="text-xs text-muted tabular-nums">{{ item.count }}</span>
        </template>
      </USelectMenu>
    </section>

    <section class="flex flex-col gap-2.5 px-2.5">
      <h5 class="text-sm! font-semibold">Author</h5>
      <UInput v-model="authorInput" icon="fas:user" placeholder="Author name..." aria-label="Author" :ui="{ leadingIcon: 'size-4' }" class="w-full" />
    </section>

    <section class="flex flex-col gap-2.5 px-2.5">
      <h5 class="text-sm! font-semibold">Released</h5>
      <div class="flex items-center gap-2">
        <USelect v-model="fromYear" :items="yearItems" aria-label="Released from" :ui="{ trailingIcon: 'size-3.5' }" class="min-w-0 flex-1" />
        <span class="text-xs text-muted">to</span>
        <USelect v-model="toYear" :items="yearItems" aria-label="Released until" :ui="{ trailingIcon: 'size-3.5' }" class="min-w-0 flex-1" />
      </div>
    </section>

    <section class="px-2.5">
      <USwitch v-model="featured" label="Featured only" :ui="{ root: 'flex-row-reverse justify-between', wrapper: 'ms-0', label: 'font-semibold' }" />
    </section>
  </div>
</template>
