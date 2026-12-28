<script lang="ts" setup>
import { useBlurredCover } from '~/composables/useBlurredCover';
import type { AwardWinner } from '~/utils/award';

const props = defineProps<{
  resource: AwardWinner['resource'] & { videoID?: string | null };
  isPicked: boolean;
  /** Without a vote left */
  disabled?: boolean;
  loading?: boolean;
  /** The text on the button is dark on a bright award color */
  isBright?: boolean;
}>();
const emit = defineEmits<{ toggle: [] }>();

const { coverImage } = useBlurredCover();

const card = useTemplateRef('card');
const isHovered = useElementHover(card);

const label = computed(() => (props.isPicked ? 'Voted' : 'Vote'));
</script>
<template>
  <article
    ref="card"
    class="group relative isolate flex h-full flex-col overflow-hidden rounded-lg border bg-(--surface-solid) transition"
    :class="isPicked ? 'border-(--award-color) ring-1 ring-(--award-color)' : 'border-default hover:border-accented'"
  >
    <!-- Colored by its own cover, like the other cards -->
    <div class="absolute inset-0 -z-10 bg-cover bg-center" :style="{ backgroundImage: coverImage(resource) }" />
    <div class="absolute inset-0 -z-10 bg-linear-to-b from-(--surface-solid)/70 to-(--surface-solid)/82" />

    <div class="p-1">
      <div class="relative aspect-video overflow-hidden rounded-lg shadow-md shadow-(color:--ui-bg-muted)">
        <ResourceThumbnail :resource="resource" :width="450" loading="lazy" alt="" class="size-full object-cover" />
        <Transition v-if="resource.videoID" name="fade">
          <LazyResourcePreview v-if="isHovered" :id="resource.id" class="absolute inset-0 size-full object-cover" />
        </Transition>
        <ResourceDifficultyBadge :difficulty="resource.difficulty" class="absolute top-2 left-2 z-10" />
      </div>
    </div>

    <div class="flex flex-1 flex-col gap-3 p-3 pt-2">
      <div class="flex min-w-0 flex-1 flex-col gap-2">
        <h3 class="truncate text-lg! leading-tight font-semibold text-highlighted">
          <!-- The link covers the whole card, a new tab keeps the vote open -->
          <ResourceLink
            :id="resource.sfu"
            :type="resource.type"
            target="_blank"
            :title="resource.name"
            class="after:absolute after:inset-0 after:z-10 after:rounded-lg focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-primary"
          >
            {{ resource.name }}
          </ResourceLink>
        </h3>
        <ResourceAuthorList :authors="resource.authors" />
      </div>

      <UButton
        :label="label"
        :icon="isPicked ? 'fas:check' : 'fas:plus'"
        color="neutral"
        block
        :disabled="disabled"
        :loading="loading"
        :aria-pressed="isPicked"
        :aria-label="`Vote for ${resource.name}`"
        class="relative z-20 font-semibold"
        :class="isPicked && ['bg-(--award-color)! hover:brightness-110', isBright ? 'text-black!' : 'text-white!']"
        @click="emit('toggle')"
      />
    </div>
  </article>
</template>
