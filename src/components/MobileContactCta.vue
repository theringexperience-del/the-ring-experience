<template>
  <div class="contact-pair" aria-label="Contact The Ring Experience">
    <SocialLink network="WhatsApp" />
    <a :href="publicLinks.googleMapsUrl" target="_blank" rel="noopener noreferrer">
      <svg viewBox="0 0 24 24" aria-hidden="true" class="h-5 w-5 fill-none stroke-current" stroke-width="1.7"><path d="M12 22c-2-2-8-8-8-13a8 8 0 1 1 16 0c0 5-6 11-8 13Z"/><circle cx="12" cy="9" r="3"/></svg>
      Directions
    </a>
    <SocialLink network="Instagram" />
    <SocialLink network="TikTok" />
  </div>
</template>
<script setup>
import SocialLink from './SocialLink.vue'
import { useBusinessLinks } from '../composables/useBusinessLinks.js'
const publicLinks = useBusinessLinks()
</script>
<style scoped>
.contact-pair { display:grid; grid-template-columns:repeat(2,max-content); column-gap:clamp(1rem,5vw,2.5rem); margin-top:1rem; }
.contact-pair a { display:flex; align-items:center; justify-content:flex-start; gap:.4rem; min-height:44px; font-size:.88rem; color:#f3d8b5; }
</style>
