<template>
  <a v-if="isStudioLink(to)" :href="DESIGN_STUDIO_URL" target="_blank" rel="noopener noreferrer">
    <slot name="studio">Design Studio</slot>
  </a>
  <RouterLink v-else :to="to"><slot /></RouterLink>
</template>

<script setup>
import { RouterLink } from 'vue-router'
import { DESIGN_STUDIO_URL, isStudioLink } from '../utils/pageLinks.js'

// Sanity can still return the old brief or sketch paths. Use a normal link
// for the public studio so a guest's in-progress booking stays open.
defineProps({ to: { type: String, required: true } })
</script>
