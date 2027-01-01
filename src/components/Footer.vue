<template>
  <footer>
    <div class="atelier-wrap">
      <div class="footer-main">
        <div class="footer-about">
          <p class="studio-label">{{ footerData.subtitle }}</p>
          <h2>{{ footerData.title }}</h2>
          <p class="studio-text">{{ footerData.text }}</p>
          <MobileContactCta />
        </div>
        <nav aria-label="Explore the studio">
          <p class="studio-label">The studio</p>
          <RouterLink to="/design-a-ring/">Design a ring online</RouterLink>
          <WorkshopLink v-for="link in studioLinks" :key="link.to" :to="link.to"><template #studio>Open Design Studio</template>{{ link.label }}</WorkshopLink>
        </nav>
        <nav aria-label="Negombo travel guides">
          <p class="studio-label">Plan a visit</p>
          <RouterLink to="/bookexperience/">Check workshop times</RouterLink>
          <RouterLink to="/bookexperience/?mode=enquiry">Workshop enquiries</RouterLink>
          <RouterLink to="/custom-jewellery-sri-lanka/#enquire">Custom orders and delivery</RouterLink>
          <RouterLink to="/things-to-do-in-negombo/">Things to do in Negombo</RouterLink>
          <RouterLink to="/things-to-do-near-colombo-airport/">Near Colombo Airport</RouterLink>
          <RouterLink to="/things-to-do-in-negombo-for-couples/">Negombo for couples</RouterLink>
          <RouterLink to="/ring-making-guide/">How to make a ring</RouterLink>
        </nav>
      </div>
      <Credits :footer-data="footerData" />
    </div>
  </footer>
</template>

<script setup>
import MobileContactCta from './MobileContactCta.vue'
import WorkshopLink from './WorkshopLink.vue'
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { pageLink } from '../utils/pageLinks.js'
import Credits from './Credits.vue'
import { fetchFooterContentFromSanity, initialContent } from '../utils/sanity'

const defaultFooterData = {
  subtitle: '',
  title: '',
  text: '',
  phone: '',
  phoneLabel: '',
  email: '',
}

const footerData = ref(initialContent('FOOTER_QUERY') ?? defaultFooterData)

// Travel links already have their own row below the studio navigation.
const guidePaths = new Set(['/things-to-do-in-negombo/', '/things-to-do-near-colombo-airport/', '/things-to-do-in-negombo-for-couples/', '/ring-making-guide/'])
const studioLinks = computed(() => (footerData.value.studioLinks ?? [])
  .map(link => ({ ...link, to: pageLink(link.to) }))
  .filter(link => !guidePaths.has(link.to) && link.to !== '/design-a-ring/'))

onMounted(async () => {
  const sanityFooter = await fetchFooterContentFromSanity()
  if (sanityFooter) {
    footerData.value = {
      ...defaultFooterData,
      ...sanityFooter,
    }
  }
})
</script>

<style scoped>
footer { background:#2f231d; color:#f8f3e9; padding:clamp(2.4rem,5vw,5rem) 0 max(2rem,env(safe-area-inset-bottom)); }
.footer-main { display:grid; grid-template-columns:minmax(0,1.8fr) 1fr 1fr; gap:clamp(2rem,6vw,6rem); margin-bottom:2rem; }
.studio-label { text-transform:uppercase; letter-spacing:.2em; font:600 11px/1.5 var(--atelier-sans); color:#e5c8a7; margin-bottom:1.15rem; }
h2 { font:400 clamp(1.95rem,3vw,2.8rem)/1.1 var(--atelier-serif); letter-spacing:-.035em; }
.studio-text { color:#e6dbcf; font-size:.93rem; line-height:1.65; margin-top:1rem; max-width:41ch; }
nav a { display:flex; width:fit-content; align-items:center; font-size:.9rem; min-height:36px; line-height:1.3; padding-block:5px; }
@media(max-width:850px) {
  .footer-main { grid-template-columns:1fr 1fr; gap:1.2rem; }
  .footer-about { grid-column:1/-1; }
  .studio-text { max-width:56ch; }
  .studio-label { margin-bottom:.7rem; font-size:10px; }
  nav a { font-size:.84rem; min-height:44px; }
}
</style>
