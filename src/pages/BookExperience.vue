<template>
  <div class="booking-grid atelier-wrap">
    <header class="booking-intro">
      <img src="/uploads/shaping-a-band-negombo.jpeg" alt="" width="941" height="1672" fetchpriority="high" @error="$event.target.hidden = true">
      <p class="atelier-label">Ring making · Negombo</p>
      <h1>{{ title }}</h1>
      <p>Choose a time to make your ring, or ask us a question first.</p>
    </header>

    <WorkshopRequest id="request" :packages="packages" source="book-experience" :newsletter="cmsForm.newsletterConsentLabel" />

    <aside class="visit-studio">
      <div v-if="showPhotos" class="workshop-photos">
        <img src="/uploads/negombo-ring-making-bench.webp" alt="Two guests finishing their rings together" width="707" height="1536" loading="lazy" @error="showPhotos = false">
        <img src="/uploads/guests-take-rings-home.webp" alt="Two guests showing the rings they finished in the studio" width="1093" height="1439" loading="lazy" @error="showPhotos = false">
      </div>
      <a class="location" :href="links.googleMapsUrl" target="_blank" rel="noopener noreferrer">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" width="19" height="19" aria-hidden="true">
          <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>
        </svg>
        <span>63/1 Porutota Road, Negombo</span><span aria-hidden="true">↗︎</span>
      </a>
      <div class="visit-links">
        <RouterLink to="/custom-jewellery-sri-lanka/#enquire">Custom orders &amp; delivery <span>→</span></RouterLink>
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
const showPhotos = ref(true)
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
  gap:.55rem clamp(2rem,5.6vw,6rem); align-items:start; padding:calc(var(--mast-height, 76px) + clamp(2rem,4vw,4.5rem)) 0 clamp(4rem,8vw,7rem);
}
.booking-intro {
  display:flex; flex-direction:column; justify-content:flex-end; position:relative; isolation:isolate; overflow:hidden;
  min-height:clamp(360px,31vw,460px); padding:clamp(1.5rem,2.3vw,2.3rem);
  background:#35241a; color:#fffdf7; border-radius:24px 24px 6px 6px;
}
.booking-intro img, .booking-intro::after { position:absolute; inset:0; width:100%; height:100%; z-index:-1; }
.booking-intro img { object-fit:cover; object-position:50% 40%; }
.booking-intro::after { content:''; background:linear-gradient(transparent 27%, #251409cb 66%, #20140feb); }
.booking-intro .atelier-label { color:#ffe7c6; }
.booking-intro h1 { font:400 clamp(2.9rem,4.65vw,4.6rem)/1.05 var(--atelier-serif); letter-spacing:-.045em; margin:.45rem 0 .75rem; }
.booking-intro p:last-child { font-size:1rem; line-height:1.5; max-width:22rem; }
#request { grid-column:2; grid-row:1/3; }
.visit-studio { grid-column:1; font-size:.94rem; }
.workshop-photos { display:grid; grid-template-columns:1fr 1fr; gap:.55rem; }
.workshop-photos img { width:100%; height:clamp(132px,12vw,185px); object-fit:cover; background:#eee4d7; border-radius:6px 6px 6px 20px; }
.workshop-photos img:last-child { object-position:50% 72%; border-radius:6px 6px 20px 6px; }
.location { display:flex; gap:.5rem; font-size:.89rem; align-items:center; padding:1rem 0; border-bottom:1px solid var(--color-border); }
.location:hover span:first-of-type { text-decoration:underline; text-underline-offset:4px; }
.location span:last-child { margin-left:auto; }
.visit-links { display:flex; justify-content:space-between; flex-wrap:wrap; gap:.4rem; padding:.35rem 0; }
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
 .booking-grid { grid-template-columns:minmax(0,1fr); width:min(92%,620px); padding-top:calc(var(--mast-height, 64px) + .8rem); gap:.8rem; }
 #request { grid-column:1; grid-row:2; }
 .booking-intro { min-height:0; padding:clamp(.95rem,4.4vw,1.6rem); border-radius:18px; }
 .booking-intro img { width:52%; left:auto; object-position:50% 38%; }
 .booking-intro::after { background:linear-gradient(90deg,#35241a 48%,#35241a99 61%,transparent 80%); }
 .booking-intro .atelier-label { font-size:clamp(.56rem,2.4vw,.68rem); }
 .booking-intro h1 { font-size:clamp(1.85rem,8.7vw,3.1rem); margin:.35rem 0 0; }
 .booking-intro p:last-child { display:none; }
 .workshop-photos img,.workshop-photos img:last-child { border-radius:16px; height:clamp(130px,36vw,208px); }
 .visit-studio { margin-top:.4rem; }
}
@media(max-width:390px) { .visit-links a { font-size:.8rem; gap:.3rem; } }
</style>
