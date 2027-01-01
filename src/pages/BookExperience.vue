<template>
  <div class="booking-grid atelier-wrap">
    <header class="booking-intro">
      <p class="atelier-label">Private workshops · Negombo</p>
      <h1>{{ title }}</h1>
      <p>Choose a time to make your ring, or ask us a question first.</p>
    </header>

    <WorkshopRequest id="request" :packages="packages" source="book-experience" :newsletter="cmsForm.newsletterConsentLabel" />

    <aside class="visit-studio">
      <div class="photo">
        <img src="/uploads/ring-hammering-craft.webp" alt="A guest shaping a silver ring at the workbench" fetchpriority="high">
        <a :href="links.googleMapsUrl" target="_blank" rel="noopener noreferrer">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" width="19" height="19" aria-hidden="true">
            <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>
          </svg>
          <span>63/1 Porutota Road, Negombo</span><span aria-hidden="true">↗︎</span>
        </a>
      </div>
      <div class="visit-links">
        <RouterLink to="/ouroffers/#compare">Compare packages <span>→</span></RouterLink>
        <a href="/studio/" target="_blank" rel="noopener noreferrer">Design your ring <span>↗︎</span></a>
      </div>
      <details>
        <summary>What happens after I send my request?</summary>
        <p>We review your preferred time, design and materials, then contact you with availability and costs. Your session is booked once our team confirms it with you.</p>
        <p>If you have a flight or an onward journey, include your travel plans in the notes.</p>
      </details>
      <details v-if="consultation">
        <summary>Prefer a planning call?</summary>
        <p>{{ cmsBooking.calendly?.description || 'Talk with us about your ring before choosing a workshop.' }}</p>
        <a :href="consultation" target="_blank" rel="noopener noreferrer" class="atelier-text-link">
          {{ consultation.includes('/30min') ? 'Plan a 30-minute consultation' : 'Open the planning calendar' }} ↗︎
        </a>
      </details>
    </aside>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import WorkshopRequest from '../components/WorkshopRequest.vue'
import { useBusinessLinks } from '../composables/useBusinessLinks.js'
import { currentWorkshopPackages } from '../content/workshopPackages.js'
import { initialContent, fetchBookingPageContentFromSanity, fetchContactFormContentFromSanity, fetchOffersPageContentFromSanity } from '../utils/sanity.js'

const links = useBusinessLinks()
const cmsBooking = ref(initialContent('BOOKING_PAGE_QUERY') ?? {})
const cmsForm = ref(initialContent('CONTACT_FORM_QUERY') ?? {})
const offers = ref(initialContent('OFFERS_PAGE_QUERY') ?? {})
const packages = computed(() => currentWorkshopPackages(offers.value.packages))
const title = computed(() => cmsBooking.value.hero?.title?.replace(/^Your Ring Experience$/i,'Plan your visit') || 'Plan your visit')
const consultation = computed(() => {
  const cal = cmsBooking.value.calendly
  return cal?.enabled !== false && /^https:\/\/calendly\.com\/.+/i.test(cal?.link) ? cal.link : ''
})
onMounted(async () => {
  const results = await Promise.allSettled([fetchBookingPageContentFromSanity(),fetchContactFormContentFromSanity(),fetchOffersPageContentFromSanity()])
  ;[cmsBooking,cmsForm,offers].forEach((target,i) => { if (results[i].status === 'fulfilled' && results[i].value) target.value = results[i].value })
})
</script>

<style scoped>
.booking-grid {
  display:grid; grid-template-columns:minmax(0,.86fr) minmax(0,1.14fr); grid-template-rows:auto 1fr;
  gap:1.8rem clamp(2rem,5.6vw,6rem); align-items:start; padding:calc(var(--mast-height, 76px) + clamp(2rem,4vw,4.5rem)) 0 clamp(4rem,8vw,7rem);
}
.booking-intro h1 { font:400 clamp(3.15rem,5.3vw,5rem)/1.05 var(--atelier-serif); letter-spacing:-.045em; margin:.8rem 0 1rem; }
.booking-intro p:last-child { font-size:1.04rem; color:var(--color-mutedbrown); line-height:1.55; max-width:24rem; }
#request { grid-column:2; grid-row:1/3; }
.visit-studio { grid-column:1; font-size:.94rem; }
.photo { border-radius:20px; position:relative; overflow:hidden; background:#eee4d7; }
.photo img { width:100%; height:clamp(230px,21vw,340px); object-fit:cover; object-position:50% 53%; }
.photo a { position:absolute; inset:auto 1rem 1rem; display:flex; gap:.5rem; color:var(--color-darkbrown); font-size:.88rem; font-weight:500; align-items:center; background:#fffdf5f2; border-radius:12px; padding:.82rem; }
.photo a span:last-child { margin-left:auto; }
.visit-links { display:flex; justify-content:space-between; flex-wrap:wrap; gap:.4rem; padding:.7rem 0; }
.visit-links a { min-height:44px; display:inline-flex; align-items:center; gap:.5rem; color:var(--color-action); font-size:.9rem; font-weight:600; }
.visit-links a:hover { text-decoration:underline; text-underline-offset:4px; }
.visit-studio details { border-top:1px solid var(--color-border); padding:1rem 0; }
.visit-studio details:last-child { border-bottom:1px solid var(--color-border); }
.visit-studio summary { list-style:none; cursor:pointer; display:flex; justify-content:space-between; gap:1rem; align-items:center; font-weight:500; }
.visit-studio summary::-webkit-details-marker { display:none; }
.visit-studio summary::after { content:'+'; color:var(--color-action); font-size:1.25rem; }
.visit-studio details[open] summary::after { content:'−'; }
.visit-studio details p { font-size:.93rem; line-height:1.6; color:var(--color-mutedbrown); margin-top:.65rem; }
@media(max-width:975px) {
 .booking-grid { grid-template-columns:minmax(0,1fr); width:min(92%,620px); padding-top:calc(var(--mast-height, 64px) + 1.4rem); gap:1.15rem; }
 #request { grid-column:1; grid-row:2; }
 .booking-intro { padding:0 .2rem; }
 .booking-intro h1 { font-size:clamp(2.25rem,8vw,3.25rem); margin:.35rem 0 0; }
 .booking-intro p:last-child { display:none; }
 .photo img { height:210px; }
 .visit-studio { margin-top:.6rem; }
}
@media(max-width:390px) { .visit-links a { font-size:.8rem; gap:.3rem; } }
</style>
