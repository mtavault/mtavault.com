<script lang="ts" setup>
const { $api } = useNuxtApp();

const { data } = await useLazyAsyncData<Number>('resource-count', () => $api('resource/count'));
const { data: featured } = await useAsyncData<any[]>('featured-resources', () => $api('resource/featured'));

// The featured map in view colors the page
const current = ref(0);
</script>
<template>
  <AppBackdrop :resource-id="featured?.[current]?.id" />
  <div class="relative isolate min-h-96 flex items-center py-16">
    <UContainer class="grid grid-cols-12 max-lg:gap-4">
      <div class="lg:col-span-6 col-span-12">
        <div class="flex flex-col gap-16">
          <div class="flex flex-col gap-4">
            <div class="flex flex-col">
              <p class="text-muted text-sm font-semibold" v-if="data">» {{ data.toLocaleString('en-US') }} resources</p>
              <!-- Title -->
              <h1 class="font-bold text-highlighted">mtavault</h1>
              <!-- Description -->
              <p class="text-muted max-w-96">Discover, share and download the best Multi Theft Auto: San Andreas maps, resources and models.</p>
            </div>

            <!-- Buttons -->
            <div class="flex items-center gap-4 max-md:flex-col max-md:items-start">
              <UButton label="Browse" to="/search" icon="fas:objects-column" trailing-icon="fas:arrow-right" variant="solid" size="xxl" />
              <UButton label="Share Your Creation" icon="fas:cloud-arrow-up" color="neutral" size="xxl" />
            </div>
          </div>

          <!-- Features -->
          <div class="flex items-center gap-8">
            <div class="flex items-center gap-4">
              <UAvatar icon="fas:shield-check" size="xl" />
              <div class="flex flex-col">
                <p class="font-bold">Safe & Verified</p>
                <p class="text-muted text-sm">Curated, quality resources</p>
              </div>
            </div>

            <USeparator orientation="vertical" class="h-10" />

            <div class="flex items-center gap-4">
              <UAvatar icon="fas:bolt" size="xl" />
              <div class="flex flex-col">
                <p class="font-bold">Up To Date</p>
                <p class="text-muted text-sm">Always the newest shit available</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="lg:col-span-6 col-span-12">
        <!-- Carousel -->
        <HeroCarousel :items="featured" @select="current = $event" v-if="featured?.length" />
      </div>
    </UContainer>
  </div>
</template>
