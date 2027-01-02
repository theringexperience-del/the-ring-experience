<template>
  <header class="bg-(--color-panel) px-[6%] pb-14 pt-32 sm:pb-18 sm:pt-40">
    <div class="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1fr_.75fr]">
      <div>
        <p class="text-xs uppercase tracking-[.22em] text-(--color-mutedbrown)">{{ eyebrow }}</p>
        <h1 class="mt-5 max-w-4xl font-display text-5xl leading-[1.08] sm:text-7xl">{{ title }} {{ accent }}</h1>
        <p class="mt-6 max-w-2xl text-lg leading-relaxed text-(--color-mutedbrown)"><slot /></p>
        <div class="mt-8 flex flex-wrap gap-3"><slot name="links" /></div>
      </div>
      <figure class="overflow-hidden">
        <img :src="image" :alt="alt" :width="width" :height="height" fetchpriority="high" decoding="async"
          class="h-72 w-full object-cover object-[center_60%] sm:h-96 lg:h-[32rem]">
        <figcaption class="bg-[#E1D3BD] px-4 py-3 text-sm italic text-(--color-mutedbrown)">{{ alt }}</figcaption>
      </figure>
    </div>
  </header>
</template>

<script setup>
defineProps({
  image: String, alt: String, width: String, height: String,
  eyebrow: String, title: String, accent: String
})
</script>
