<template>
  <div class="bg-[#FAF7F1] px-[6%] pb-28 pt-40 text-(--color-darkbrown)">
    <div class="mx-auto max-w-4xl"><p class="text-xs uppercase tracking-[.2em] text-(--color-mutedbrown)">Page not found</p><h1 class="mt-5 font-display text-5xl sm:text-7xl">Let's get you back to the workbench.</h1><p class="mt-6 max-w-xl text-lg leading-relaxed">This page may have moved. Explore our workshops, plan a custom ring or get in touch with your ideas.</p><div class="mt-8 flex flex-wrap gap-4"><RouterLink to="/ouroffers" class="ui-button ui-button-solid px-6 py-3">Explore workshops</RouterLink><a :href="DESIGN_STUDIO_URL" target="_blank" rel="noopener noreferrer" class="ui-button ui-button-outline px-6 py-3">Design Ring</a></div></div>
  </div>
</template>
<script setup>
import { DESIGN_STUDIO_URL } from '../utils/pageLinks.js'
import { RouterLink } from 'vue-router'
</script>
