<template>
  <a v-if="href" class="social-link" :href="href" target="_blank" rel="noopener noreferrer"
    :aria-label="network + ' · The Ring Experience'" :title="network">
    <svg v-if="network === 'Instagram'" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9">
      <rect x="2.75" y="2.75" width="18.5" height="18.5" rx="5.3"/>
      <circle cx="12" cy="12" r="4.25"/><circle cx="17.6" cy="6.4" r="1.2" fill="currentColor" stroke="none"/>
    </svg>
    <svg v-else-if="network === 'TikTok'" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M13.2 2h3.45a5.47 5.47 0 0 0 5.2 5.23v3.5a8.87 8.87 0 0 1-5.2-1.72v6.42a6.55 6.55 0 1 1-6.55-6.55c.37 0 .72.03 1.07.09v3.57a3.1 3.1 0 1 0 2.03 2.9V2Z"/>
    </svg>
    <svg v-else viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M12.04 2a9.84 9.84 0 0 0-8.52 14.77L2 22l5.36-1.41A9.82 9.82 0 1 0 12.04 2Zm0 17.9a8.06 8.06 0 0 1-4.1-1.12l-.3-.18-3.18.84.85-3.1-.2-.32a8.1 8.1 0 1 1 6.93 3.88Zm4.49-6.08c-.25-.12-1.47-.72-1.7-.81-.23-.08-.4-.12-.56.13-.17.24-.64.8-.79.97-.15.16-.3.18-.55.06-.25-.13-1.04-.39-1.98-1.23-.74-.65-1.23-1.46-1.38-1.7-.14-.25-.01-.38.11-.5.11-.1.25-.28.37-.43.12-.14.16-.24.24-.4.08-.17.04-.31-.02-.44-.06-.12-.56-1.34-.77-1.84-.2-.48-.41-.42-.56-.43h-.47c-.17 0-.43.06-.65.3-.23.25-.86.84-.86 2.03s.88 2.34 1 2.5c.13.17 1.75 2.67 4.23 3.74.59.25 1.05.4 1.41.51.59.19 1.13.16 1.56.1.47-.07 1.47-.6 1.68-1.18.2-.58.2-1.08.14-1.18-.06-.1-.22-.17-.47-.3Z"/>
    </svg>
    <span v-if="!iconOnly">{{ network }}</span>
  </a>
</template>

<script setup>
import { computed } from 'vue'
import { useBusinessLinks } from '../composables/useBusinessLinks.js'

const props = defineProps({
  network: { type:String, required:true, validator: value => ['Instagram', 'TikTok', 'WhatsApp'].includes(value) },
  iconOnly: Boolean
})
const links = useBusinessLinks()
const href = computed(() => links.value[props.network.toLowerCase() + 'Url'])
</script>

<style scoped>
.social-link { display:inline-flex; align-items:center; justify-content:center; gap:.42em; min-width:44px; min-height:44px; touch-action:manipulation; }
.social-link svg { width:1.3rem; height:1.3rem; flex:none; }
.social-link:focus-visible { outline:2px solid currentColor; outline-offset:2px; }
@media(hover:hover) {
  .social-link:hover span { text-decoration:underline; text-underline-offset:.24em; }
}
</style>
