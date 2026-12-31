<script lang="ts" setup>
import { useUserSession } from '~/composables/useUserSession';

const props = defineProps<{
  resourceId: string;
}>();

const liked = defineModel<boolean>('liked', { default: false });
const count = defineModel<number>('count', { default: 0 });

const { $api } = useNuxtApp();
const { loggedIn } = useUserSession();
const toast = useToast();

const SPARKS = 10;

const isSaving = ref(false);
// Changing the key replays the animation, 0 means it has not been played yet
const burst = ref(0);
const refusal = ref(0);

const label = computed(() => Intl.NumberFormat('en-us', { notation: 'compact' }).format(count.value || 0));

const set = (value: boolean) => {
  liked.value = value;
  count.value = Math.max(0, (count.value || 0) + (value ? 1 : -1));
};

const toggle = async () => {
  if (!loggedIn.value) {
    refusal.value++;
    toast.add({ id: 'like-login', title: 'Log in to like this', description: 'You can log in with Discord at the top of the page.', icon: 'fas:heart' });
    return;
  }

  // The API toggles, so a second request may only start after the first one is done
  if (isSaving.value) return;

  const next = !liked.value;
  isSaving.value = true;
  set(next);
  if (next) burst.value++;

  try {
    await $api(`/resource/${props.resourceId}/fav`, { method: 'PATCH' });
  } catch {
    set(!next);
    toast.add({ id: 'like-error', title: 'Could not save your like', description: 'Please try again.', icon: 'fas:heart-crack', color: 'error' });
  } finally {
    isSaving.value = false;
  }
};
</script>
<template>
  <!-- Without a like it has the colors and corners of a normal neutral button -->
  <button
    type="button"
    class="group inline-flex w-fit items-center gap-3 rounded-md px-5 py-2.5 ring ring-inset transition duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400 active:scale-95"
    :class="liked ? 'bg-rose-500/20 ring-rose-400/40 hover:bg-rose-500/30' : 'bg-elevated text-default ring-transparent hover:bg-accented/75 hover:ring-rose-400/30'"
    :aria-pressed="liked"
    :aria-label="`Like, ${label} so far`"
    @click="toggle"
  >
    <span :key="`refusal-${refusal}`" class="relative grid size-5 place-items-center" :class="{ shake: refusal }">
      <span v-if="burst && liked" :key="burst" class="pointer-events-none absolute inset-0" aria-hidden="true">
        <span class="ring-burst" />
        <span
          v-for="i in SPARKS"
          :key="i"
          class="spark"
          :style="{ '--angle': `${(360 / SPARKS) * i}deg`, '--distance': i % 2 ? '1.9rem' : '1.35rem', '--color': i % 2 ? 'var(--color-rose-400)' : 'var(--color-brand-400)' }"
        />
      </span>
      <span :key="`heart-${burst}`" class="grid" :class="{ pop: burst && liked }">
        <UIcon
          name="fas:heart"
          class="size-5 transition duration-300"
          :class="liked ? 'text-rose-400 drop-shadow-[0_0_8px_var(--color-rose-500)]' : 'group-hover:scale-115 group-hover:text-rose-300'"
        />
      </span>
    </span>

    <span class="text-sm font-semibold" :class="{ 'text-highlighted': liked }">{{ liked ? 'Liked' : 'Like' }}</span>

    <span class="h-4 w-px bg-white/15" />

    <span class="grid min-w-[1ch] overflow-hidden text-xs tabular-nums" :class="liked ? 'text-rose-200' : 'text-muted'">
      <Transition :name="liked ? 'count-up' : 'count-down'">
        <span :key="label" class="col-start-1 row-start-1 text-center">{{ label }}</span>
      </Transition>
    </span>
  </button>
</template>
<style scoped>
.pop {
  animation: pop 0.55s cubic-bezier(0.3, 1.6, 0.5, 1);
}
.shake {
  animation: shake 0.4s ease-in-out;
}
.ring-burst {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 2px solid var(--color-rose-400);
  opacity: 0;
  animation: ring-burst 0.55s ease-out;
}
.spark {
  position: absolute;
  top: calc(50% - 0.2rem);
  left: calc(50% - 0.2rem);
  width: 0.4rem;
  height: 0.4rem;
  border-radius: 50%;
  background: var(--color);
  opacity: 0;
  animation: spark 0.7s cubic-bezier(0.15, 0.8, 0.4, 1);
}

@keyframes pop {
  0% {
    transform: scale(0.3);
  }
  55% {
    transform: scale(1.35) rotate(-8deg);
  }
  100% {
    transform: scale(1);
  }
}
@keyframes ring-burst {
  0% {
    transform: scale(0.4);
    opacity: 0.9;
  }
  100% {
    transform: scale(2.4);
    opacity: 0;
  }
}
@keyframes spark {
  0% {
    transform: rotate(var(--angle)) translateY(-0.3rem) scale(1);
    opacity: 1;
  }
  60% {
    transform: rotate(var(--angle)) translateY(calc(var(--distance) * -0.9)) scale(0.9);
    opacity: 1;
  }
  100% {
    transform: rotate(var(--angle)) translateY(calc(var(--distance) * -1)) scale(0);
    opacity: 0;
  }
}
@keyframes shake {
  25% {
    transform: translateX(-3px) rotate(-8deg);
  }
  50% {
    transform: translateX(3px) rotate(8deg);
  }
  75% {
    transform: translateX(-2px) rotate(-4deg);
  }
}

.count-up-enter-active,
.count-up-leave-active,
.count-down-enter-active,
.count-down-leave-active {
  transition:
    transform 0.3s ease,
    opacity 0.3s ease;
}
.count-up-enter-from,
.count-down-leave-to {
  transform: translateY(100%);
  opacity: 0;
}
.count-up-leave-to,
.count-down-enter-from {
  transform: translateY(-100%);
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .pop,
  .shake {
    animation: none;
  }
  .ring-burst,
  .spark {
    display: none;
  }
}
</style>
