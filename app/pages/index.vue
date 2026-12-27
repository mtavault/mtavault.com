<template>
  <PageDiscoverHero />
  <UContainer>
    <div class="my-16 flex flex-col gap-16">
      <PageDiscoverResourceShelf type="map" title="Maps" popular-by="trending" />
      <PageDiscoverDifficulties />
      <PageDiscoverOnThisDay />
      <PageDiscoverThemes />
      <PageDiscoverTopAuthors />
      <PageDiscoverResourceShelf type="model" title="Models" popular-by="popular" />
      <PageDiscoverResourceShelf type="resource" title="Resources" popular-by="popular" />
    </div>
  </UContainer>
</template>
