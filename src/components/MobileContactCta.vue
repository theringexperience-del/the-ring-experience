<template>
  <div class="contact-pair" aria-label="Contact The Ring Experience">
    <a :href="publicLinks.whatsappUrl" target="_blank" rel="noopener noreferrer">
      <svg viewBox="0 0 24 24" aria-hidden="true" class="h-5 w-5 fill-current"><path d="M12.04 2a9.84 9.84 0 0 0-8.52 14.77L2 22l5.36-1.41A9.82 9.82 0 1 0 12.04 2Zm0 17.9a8.06 8.06 0 0 1-4.1-1.12l-.3-.18-3.18.84.85-3.1-.2-.32a8.1 8.1 0 1 1 6.93 3.88Zm4.49-6.08c-.25-.12-1.47-.72-1.7-.81-.23-.08-.4-.12-.56.13-.17.24-.64.8-.79.97-.15.16-.3.18-.55.06-.25-.13-1.04-.39-1.98-1.23-.74-.65-1.23-1.46-1.38-1.7-.14-.25-.01-.38.11-.5.11-.1.25-.28.37-.43.12-.14.16-.24.24-.4.08-.17.04-.31-.02-.44-.06-.12-.56-1.34-.77-1.84-.2-.48-.41-.42-.56-.43h-.47c-.17 0-.43.06-.65.3-.23.25-.86.84-.86 2.03s.88 2.34 1 2.5c.13.17 1.75 2.67 4.23 3.74.59.25 1.05.4 1.41.51.59.19 1.13.16 1.56.1.47-.07 1.47-.6 1.68-1.18.2-.58.2-1.08.14-1.18-.06-.1-.22-.17-.47-.3Z"/></svg>
      WhatsApp
    </a>
    <a :href="publicLinks.instagramUrl" target="_blank" rel="noopener noreferrer">
      <svg viewBox="0 0 24 24" aria-hidden="true" class="h-5 w-5 fill-none stroke-current" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" class="fill-current stroke-none"/></svg>
      Instagram
    </a>
    <a :href="publicLinks.googleMapsUrl" target="_blank" rel="noopener noreferrer">
      <svg viewBox="0 0 24 24" aria-hidden="true" class="h-5 w-5 fill-none stroke-current" stroke-width="1.7"><path d="M12 22c-2-2-8-8-8-13a8 8 0 1 1 16 0c0 5-6 11-8 13Z"/><circle cx="12" cy="9" r="3"/></svg>
      Directions
    </a>
  </div>
</template>
<script setup>
import { useBusinessLinks } from '../composables/useBusinessLinks.js'
const publicLinks = useBusinessLinks()
</script>
<style scoped>
.contact-pair { display:flex; align-items:center; flex-wrap:wrap; gap:.35rem clamp(.8rem,2vw,1.25rem); margin-top:1rem; }
.contact-pair a { display:flex; align-items:center; gap:.35rem; min-height:44px; font-size:.84rem; color:#f3d8b5; }
@media(max-width:410px) {
  .contact-pair { column-gap:.8rem; }
  .contact-pair a { font-size:.78rem; }
  .contact-pair a svg { width:17px; }
}
</style>
