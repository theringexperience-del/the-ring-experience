<template>
  <div class="bg-[#FAF7F1] text-(--color-darkbrown)">
    <header class="atelier-wrap atelier-intro booking-intro">
      <p class="atelier-label">{{ hero.eyebrow }} · Negombo</p>
      <h1>{{ hero.title }}</h1>
      <p>{{ hero.description }}</p>
    </header>
    <div class="booking-grid atelier-wrap">
      <div class="booking-info self-start space-y-6">
        <img src="/uploads/guest-designing-ring.webp" alt="A workshop guest sketching a ring at the bench" class="booking-photo" width="900" height="1600" loading="lazy">
        <aside class="border border-(--color-border) bg-(--color-panel) p-7 sm:p-9">
          <p class="text-xs uppercase tracking-[.18em] text-(--color-mutedbrown)">{{ section('planning').eyebrow }}</p><h2 class="mt-4 font-display text-3xl leading-tight">{{ section('planning').heading }}</h2>
          <ol class="mt-7 space-y-6 text-(--color-mutedbrown)"><li v-for="step in planningSteps" :key="step.key"><strong class="block text-(--color-darkbrown)">{{ step.heading }}</strong><CmsRichText :blocks="step.body" class="mt-2 leading-relaxed"/></li></ol>
          <WorkshopLink v-for="link in section('planning').links" :key="link.href" :to="link.href" class="mt-7 inline-block text-sm text-(--color-action) underline underline-offset-4"><template #studio>Design your ring in 3D ↗</template>{{ link.label }}</WorkshopLink>
          <div class="mt-8 border-t border-(--color-border) pt-6 text-sm leading-relaxed text-(--color-mutedbrown)"><CmsRichText :blocks="section('location').body"/><a :href="publicLinks.googleMapsUrl" target="_blank" rel="noopener noreferrer" class="mt-3 inline-block text-(--color-action) underline underline-offset-4">{{ cmsBooking.locationLinkLabel }}</a></div>
        </aside>
        <section v-if="calendlyEmbedUrl" class="overflow-hidden border border-(--color-border) bg-white" aria-labelledby="calendar-heading">
          <div class="p-6"><h2 id="calendar-heading" class="font-display text-2xl">{{ cmsBooking.calendly?.heading }}</h2><p class="mt-3 text-sm leading-relaxed text-(--color-mutedbrown)">{{ cmsBooking.calendly?.description }}</p></div>
          <details class="calendar">
            <summary>{{ isShortCalendar ? 'Plan a 30-minute consultation' : 'See the planning calendar' }}</summary>
            <iframe :src="calendlyEmbedUrl" title="Workshop scheduling calendar" loading="lazy" class="h-[700px] w-full border-0"></iframe>
          <a :href="cmsBooking.calendly.link" target="_blank" rel="noopener noreferrer" class="m-6 inline-block text-sm underline">Open the calendar in a new tab ↗</a>
          </details>
        </section>
      </div>
      <section id="request" class="booking-request" aria-labelledby="request-heading">
        <div class="request-intro"><h2 id="request-heading" class="font-display text-3xl sm:text-4xl">{{ section('request').heading }}</h2><CmsRichText :blocks="section('request').body?.slice(0,1)" class="mt-3 text-sm leading-relaxed text-(--color-mutedbrown)"/></div>
        <div v-if="selectedDesign" class="chosen-design">
          <img :src="selectedDesign.image" :alt="selectedDesign.name + ' model preview'" width="160" height="120">
          <div>
            <p class="atelier-label">Ring reference</p>
            <h3 class="font-display text-2xl leading-tight">{{ selectedDesign.name }}</h3>
            <div class="flex flex-wrap gap-x-3">
              <a class="atelier-text-link" :href="studioModel(selectedDesign)" target="_blank" rel="noopener noreferrer">View in 3D</a>
              <button type="button" class="atelier-text-link" @click="selectedDesign = null">Remove</button>
            </div>
          </div>
        </div>
        <div v-if="designBrief" class="mt-4"><details><summary class="cursor-pointer text-sm font-medium">Review your included design notes</summary><p class="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-(--color-mutedbrown)">{{ designBrief }}</p><button type="button" @click="removeDesignBrief" class="mt-3 text-sm underline underline-offset-4">Remove these notes</button></details></div>
        <form class="mt-7 grid gap-5" @submit.prevent="sendRequest">
          <label class="field">Workshop<select v-model="form.packageName" required class="control" @change="packageTouched = true"><option v-for="pkg in packageOptions" :key="pkg">{{ pkg }}</option><option>Help me choose</option></select></label>
          <div class="grid gap-4 sm:grid-cols-2">
            <label class="field">Preferred date (optional)<input v-model="form.preferredDate" type="date" :min="todayInColombo" class="control" aria-describedby="availability"></label>
            <label class="field">Number of makers<select v-model="form.makers" class="control"><option>1</option><option>2</option><option>3</option><option>4 or more — confirm space</option></select></label>
          </div>
          <p id="availability" role="status" class="-mt-3 text-sm text-(--color-mutedbrown)">{{ availability }}</p>
          <div v-if="chosenPackage" class="estimate">
            <p v-if="estimatedTotal" class="flex flex-wrap items-baseline justify-between gap-x-3">
              <span>Workshop for {{ form.makers }} {{ form.makers === '1' ? 'maker' : 'makers' }}</span>
              <strong class="text-lg font-medium">{{ estimatedTotal }}</strong>
            </p>
            <p v-else>{{ chosenPackage.tag }}</p>
            <p>{{ chosenPackage.summary }} We’ll confirm any extras before you book.</p>
            <p v-if="selectedDesign && selectedDesign.package !== chosenPackage.key" class="font-medium">Your ring reference is from a different package. We’ll check whether it can be made in this session.</p>
          </div>
          <div class="grid gap-5 sm:grid-cols-2">
            <label class="field">Your name<input v-model.trim="form.name" required autocomplete="name" maxlength="120" class="control"></label>
            <label class="field">Email<input v-model.trim="form.email" required type="email" autocomplete="email" maxlength="254" class="control"></label>
          </div>
          <label class="field">Phone or WhatsApp with country code (optional)<input v-model.trim="form.phone" type="tel" autocomplete="tel" maxlength="40" placeholder="For example, +94…" class="control"></label>
          <label class="field">Ring ideas (optional)<textarea v-model.trim="form.message" rows="4" maxlength="2000" placeholder="Tell us about your preferred metal, stone, budget or travel dates." class="control py-3"></textarea></label>
          <label class="flex items-start gap-3 text-sm leading-relaxed text-(--color-mutedbrown)"><input v-model="form.newsletterConsent" type="checkbox" class="mt-1 h-4 w-4 accent-(--color-action)">{{ cmsForm.newsletterConsentLabel || 'Email me occasional workshop news and updates (optional).' }}</label>
          <button type="submit" :disabled="isSubmitting || submitState === 'success'" class="ui-button ui-button-solid min-h-12 px-6 py-3 disabled:cursor-wait disabled:opacity-60">{{ isSubmitting ? 'Sending your request…' : submitState === 'success' ? 'Request sent' : 'Send workshop request' }}</button>
          <p v-if="submitMessage" role="status" class="text-sm leading-relaxed" :class="submitState === 'error' ? 'text-red-800' : 'text-(--color-mutedbrown)'">{{ submitMessage }}</p>
          <button v-if="submitState === 'success'" type="button" @click="startNewRequest" class="justify-self-start text-sm underline underline-offset-4">Start a new request</button>
          <p class="text-xs leading-relaxed text-(--color-mutedbrown)">We use your contact details to reply to this inquiry. A request does not reserve a session until we confirm availability with you. <RouterLink to="/privacy-policy" class="underline">Privacy policy</RouterLink></p>
          <a :href="whatsappHref" @click="trackWhatsAppIntent" target="_blank" rel="noopener noreferrer" class="ui-button ui-button-outline inline-flex min-h-12 items-center justify-center px-4 py-3">Prefer WhatsApp? Review &amp; send your request ↗</a>
          <p class="text-xs leading-relaxed text-(--color-mutedbrown)">WhatsApp opens a draft with your details. Review it and tap send in WhatsApp.</p>
        </form>
      </section>
    </div>
  </div>
</template>

<script setup>
import WorkshopLink from '../components/WorkshopLink.vue'
import CmsRichText from '../components/CmsRichText.vue';
import { useEditorialPage } from '../composables/useEditorialPage.js';
const { page: editorialPage, section } = useEditorialPage('/bookexperience');
const planningSteps = computed(() => editorialPage.value?.sections?.filter(item => /^planningStep/.test(item.key)) ?? []);
import { initialContent } from '../utils/sanity.js';
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useBusinessLinks } from '../composables/useBusinessLinks.js';
const publicLinks = useBusinessLinks();
import { clearRingBrief, readRingBrief } from '../utils/ringBrief.js'
import { currentWorkshopPackages, pricePerPerson, formatLkr } from '../content/workshopPackages.js'
import catalog from '../content/studio-catalog.json'
import { availabilityForDate, clearStudioNotes, designReference, readStudioNotes, studioModel, workshopSelection } from '../utils/workshopDesigns.js'
import { submitLead } from '../utils/leads.js'
import { fetchBookingPageContentFromSanity, fetchContactFormContentFromSanity, fetchOffersPageContentFromSanity } from '../utils/sanity.js'
const route = useRoute()
const cmsBooking = ref(initialContent('BOOKING_PAGE_QUERY') ?? {}), cmsForm = ref(initialContent('CONTACT_FORM_QUERY') ?? {}), cmsOffers = ref(initialContent('OFFERS_PAGE_QUERY') ?? {})
const hero = computed(() => ({ eyebrow: cmsBooking.value.hero?.eyebrow || 'A private workshop in Negombo', title: cmsBooking.value.hero?.title || 'Make time to make something yours.', description: cmsBooking.value.hero?.description || 'Tell us when you are visiting and what you would love to create. We will help you choose a suitable ring-making session.' }))
const packages = computed(() => currentWorkshopPackages(cmsOffers.value.packages))
const packageOptions = computed(() => packages.value.map(pkg => pkg.name))
const selectedDesign = ref(null)
const packageTouched = ref(false)
const chosenPackage = computed(() => packages.value.find(pkg => pkg.name === form.packageName))
const estimatedTotal = computed(() => {
  const price = pricePerPerson(chosenPackage.value)
  return price && Number(form.makers) ? formatLkr(price * Number(form.makers)) : ''
})
const calendlyEmbedUrl = computed(() => { const cal = cmsBooking.value.calendly; if (cal?.enabled === false || !/^https:\/\/calendly\.com\/.+/i.test(cal?.link || '')) return ''; const url = new URL(cal.link); url.searchParams.set('embed_domain','www.theringexperience.lk'); url.searchParams.set('hide_event_type_details','1'); return url.href })
const isShortCalendar = computed(() => /\/30min(?:\/|$)/i.test(new URL(calendlyEmbedUrl.value || 'https://calendly.com/').pathname))
const form = reactive({ packageName:'Help me choose',name:'',email:'',phone:'',preferredDate:'',makers:'1',message:'',newsletterConsent:false })
const todayInColombo = new Date(Date.now() + 19800000).toISOString().slice(0,10)
const designBrief = ref('')
const availability = ref('')
function setSelection() {
  const match = workshopSelection(route.query, packages.value, catalog)
  selectedDesign.value = match.design
  form.packageName = match.pkg?.name || 'Help me choose'
  form.makers = match.makers
  packageTouched.value = false
  designBrief.value = route.query.from === 'studio' ? readStudioNotes() : route.query.from === 'design' ? readRingBrief() : ''
}
watch(() => route.query, setSelection, { immediate:true })
watch([() => form.preferredDate, () => form.makers, () => chosenPackage.value?.key], async ([date, people, tier], previous, onCleanup) => {
  availability.value = ''
  if (!date || date < todayInColombo || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return
  if (!Number(people)) { availability.value = 'We’ll confirm your date and group size.'; return }
  const params = new URLSearchParams({ month:date.slice(0,7), people })
  if (tier) params.set('tier', tier)
  const controller = new AbortController()
  let current = true
  const timeout = setTimeout(() => controller.abort(), 4500)
  onCleanup(() => { current = false; clearTimeout(timeout); controller.abort() })
  availability.value = 'Checking your date…'
  let result
  try {
    const response = await fetch('/api/workshop-availability?' + params, { signal:controller.signal, cache:'no-store' })
    if (response.ok) result = await response.json()
  } catch { /* A date can still be requested while the calendar is unavailable. */ }
  finally { clearTimeout(timeout) }
  if (current) availability.value = availabilityForDate(result, date)
})
const isSubmitting = ref(false), submitState = ref('idle'), submitMessage = ref('')
const inquiryMessage = computed(() => [`Number of makers: ${form.makers}`,designReference(selectedDesign.value),designBrief.value,form.message].filter(Boolean).join('\n\n'))
const whatsappHref = computed(() => `${publicLinks.value.whatsappUrl}?text=${encodeURIComponent(['Hello The Ring Experience, I would like to plan a workshop.', `Workshop: ${form.packageName}`,`Number of makers: ${form.makers}`,form.name && `Name: ${form.name}`,form.email && `Email: ${form.email}`,form.phone && `Phone: ${form.phone}`,form.preferredDate && `Preferred date: ${form.preferredDate}`,designReference(selectedDesign.value),designBrief.value,form.message].filter(Boolean).join('\n\n'))}`)
function clearNotes() {
  if (route.query.from === 'studio') clearStudioNotes()
  if (route.query.from === 'design') clearRingBrief()
}
function removeDesignBrief() { designBrief.value = ''; clearNotes() }
function trackBookingEvent(name) {
  // Never send visitor contact details to analytics; honour the existing consent-gated gtag loader.
  if (typeof window !== 'undefined' && typeof window.gtag === 'function' && window['ga-disable-' + import.meta.env.VITE_GA_MEASUREMENT_ID] !== true) {
    window.gtag('event', name, { page_location: window.location.origin + window.location.pathname });
  }
}
function trackWhatsAppIntent() { trackBookingEvent('booking_whatsapp_link_clicked') }
function startNewRequest() { Object.assign(form,{packageName:'Help me choose',name:'',email:'',phone:'',preferredDate:'',makers:'1',message:'',newsletterConsent:false}); selectedDesign.value = null; packageTouched.value = true; removeDesignBrief(); submitState.value = 'idle'; submitMessage.value = '' }
async function sendRequest() {
  if (isSubmitting.value || submitState.value === 'success') return
  if (form.preferredDate && form.preferredDate < todayInColombo) { submitState.value = 'error'; submitMessage.value = 'Please choose today or a future date.'; return }
  isSubmitting.value = true; submitState.value = 'idle'; submitMessage.value = ''
  try {
    const saved = await submitLead({ source:'book-experience', packageName:form.packageName, name:form.name, email:form.email, phone:form.phone, preferredDate:form.preferredDate, makers:form.makers, message:inquiryMessage.value, newsletterConsent:form.newsletterConsent })
    submitState.value = saved ? 'success' : 'error'
    submitMessage.value = saved ? 'Thank you — your request was delivered. We will reply to discuss availability and confirm the details. Your session is not reserved yet.' : 'We could not confirm delivery. Your details are still here; use the WhatsApp button below to contact the workshop.'
    if (saved) { clearNotes(); trackBookingEvent('booking_request_submitted') }
  } catch {
    submitState.value = 'error'
    submitMessage.value = 'We could not confirm delivery. Your details are still here. Please try again or use WhatsApp.'
  } finally { isSubmitting.value = false }
}
onMounted(async () => {
  const results = await Promise.allSettled([fetchBookingPageContentFromSanity(),fetchContactFormContentFromSanity(),fetchOffersPageContentFromSanity()])
  ;[cmsBooking,cmsForm,cmsOffers].forEach((target,i) => { if (results[i].status === 'fulfilled') target.value = results[i].value || {} })
  if (!packageTouched.value) form.packageName = workshopSelection(route.query, packages.value, catalog).pkg?.name || 'Help me choose'
})
</script>
<style scoped>
.booking-grid { display:grid; gap:2rem; align-items:start; padding-bottom:clamp(3rem,8vw,7rem); }
.booking-info { display:grid; min-width:0; }
.booking-info aside { padding:1.6rem; }
.booking-photo { width:100%; height:clamp(11rem,23vw,19rem); object-fit:cover; object-position:50% 55%; margin:0; }
.calendar summary { margin:0 1.5rem 1rem; cursor:pointer; font-size:.9rem; color:var(--color-action); }
.booking-request { min-width:0; grid-row:1; border-top:1px solid var(--color-border); padding-top:1.3rem; }
.chosen-design { display:flex; gap:1rem; align-items:center; margin-top:1.25rem; border-block:1px solid var(--color-border); padding-block:.75rem; }
.chosen-design img { width:34%; max-width:11rem; object-fit:contain; }
.chosen-design .atelier-label { margin-bottom:.35rem; }
.chosen-design button { cursor:pointer; }
.estimate { padding:1rem; background:var(--color-panel); font-size:.9rem; display:grid; gap:.35rem; }
.estimate p + p { font-size:.84rem; color:var(--color-mutedbrown); }
@media(min-width:960px) {
  .booking-grid { grid-template-columns:minmax(0,.87fr) minmax(0,1.13fr); gap:clamp(2.5rem,5vw,5.5rem); }
  .booking-request { grid-column:2; }
}
@media(max-width:959px) {
  .booking-intro h1 { font-size:clamp(1.7rem,8vw,2.3rem); }
  .booking-intro p:not(.atelier-label) { font-size:.9rem; margin-top:.6rem; }
  .request-intro { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); }
  .booking-request { padding-top:0; }
  .chosen-design { margin-top:0; border-top:0; }
  .chosen-design h3 { font-size:1.3rem; }
  .chosen-design .atelier-text-link { font-size:.84rem; }
  .booking-request form { margin-top:1rem; }
}
.field { display:grid; min-width:0; gap:.5rem; font-size:.875rem; font-weight:500; }
.control { min-height:3rem; width:100%; min-width:0; border:1px solid var(--color-border); background:white; padding-left:.75rem; padding-right:.75rem; font-size:1rem; font-weight:400; border-radius:.125rem; }
.control:focus { outline:3px solid var(--color-noisette); outline-offset:2px; }
</style>
