<template>
  <NuxtLink to="/" class="flex items-center gap-4">
    <!-- Only loads the one that is shown, the width is the one of md -->
    <picture>
      <source media="(min-width: 48rem)" srcset="/img/logo-full.webp" />
      <img src="/img/logo.webp" alt="mtavault home" class="h-7 w-auto md:h-10" />
    </picture>
  </NuxtLink>
</template>
