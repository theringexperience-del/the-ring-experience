<template>
  <nav v-if="route.path.replace(/\/$/,'') !== '/bookexperience'" class="mobile-contact fixed inset-x-0 bottom-0 z-[45] grid grid-cols-2 gap-2 border-t border-(--color-border) bg-(--color-panel) px-3 pt-2 shadow-lg md:hidden" aria-label="Quick contact">
    <a v-if="publicLinks.whatsappUrl" :href="publicLinks.whatsappUrl" target="_blank" rel="noopener noreferrer" class="ui-button ui-button-outline flex min-h-12 items-center justify-center px-2 text-center">WhatsApp</a>
    <RouterLink to="/bookexperience" class="ui-button ui-button-solid flex min-h-12 items-center justify-center px-2 text-center" :class="{'col-span-2':!publicLinks.whatsappUrl}">Check availability</RouterLink>
  </nav>
</template>
<script setup>
import { useRoute, RouterLink } from 'vue-router'
import { useBusinessLinks } from '../composables/useBusinessLinks.js'
const route=useRoute()
const publicLinks=useBusinessLinks()
</script>
<style scoped>
.mobile-contact { padding-bottom:calc(.5rem + env(safe-area-inset-bottom)); }
</style>
