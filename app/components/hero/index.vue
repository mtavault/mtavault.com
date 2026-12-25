<script lang="ts" setup>
const { $api } = useNuxtApp();

const { data } = await useLazyAsyncData<Number>('resource-count', () => $api('resource/count'));
</script>
<template>
  <div class="relative isolate min-h-96 flex items-center py-16">
    <div class="absolute inset-0 -z-20 bg-cover bg-center blur-xs" style="background-image: url('/img/hero.webp'); mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 1), transparent 100%)" />

    <UContainer class="grid grid-cols-12 max-lg:gap-4">
      <div class="lg:col-span-6 col-span-12">
        <div class="flex flex-col gap-16">
          <div class="flex flex-col gap-4">
            <div class="flex flex-col">
              <p class="font-mono text-primary text-xs font-bold uppercase" v-if="data">> {{ data.toLocaleString('en-US') }} resources</p>
              <!-- Title -->
              <h1 class="font-bold">mtavault</h1>
              <!-- Description -->
              <p class="text-muted ml-4 max-w-96">Discover, share and download the best Multi Theft Auto: San Andreas maps, resources and models.</p>
            </div>

            <!-- Buttons -->
            <div class="flex items-center gap-8 max-md:flex-col">
              <UButton label="Browse" to="/search" icon="fas:objects-column" trailing-icon="fas:arrow-right" variant="solid" size="xxl" />
              <UButton label="Share Your Creation" icon="fas:cloud-arrow-up" variant="outline" size="xxl" />
            </div>
          </div>

          <!-- Features -->
          <div class="flex items-center gap-8">
            <div class="flex items-center gap-4">
              <UIcon name="fas:shield-check" class="size-8 text-primary" />
              <div class="flex flex-col">
                <p class="font-bold">Safe & Verified</p>
                <p class="text-muted text-sm">Curated, quality resources</p>
              </div>
            </div>

            <USeparator orientation="vertical" class="h-10" />

            <div class="flex items-center gap-4">
              <UIcon name="fas:bolt" class="size-8 text-primary" />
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
        <HeroCarousel />
      </div>
    </UContainer>
  </div>
</template>
