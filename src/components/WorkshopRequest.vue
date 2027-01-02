<template>
  <section ref="panel" class="visit" tabindex="-1" aria-label="Plan your workshop">
    <div v-if="sent" class="receipt" role="status">
      <svg class="receipt-seal" width="50" height="50" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="22" stroke="currentColor"/><path d="m14 24 7 7 13-14" stroke="currentColor" stroke-width="2"/>
      </svg>
      <p class="atelier-label">{{ timed ? 'Awaiting confirmation' : 'Enquiry received' }}</p>
      <h2>{{ timed ? 'Request sent' : 'Thank you' }}</h2>
      <p>{{ packageName }} · {{ makerLabel }}</p>
      <strong v-if="timed">{{ appointment }}</strong>
      <p v-if="shareModel">Your editable design was received by the studio.</p>
      <p>{{ timed ? 'Your time is still pending. Look out for an email from our team once we confirm your session.' : 'Our team will reply to your question by email or WhatsApp.' }}</p>
      <button type="button" class="ui-button ui-button-outline" @click="reset">Start a new request</button>
    </div>
    <template v-else>
      <div class="mode" role="group" aria-label="How can we help?">
        <button type="button" :disabled="busy" :aria-pressed="!enquiry" @click="setMode(false)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h16M8 3v4m8-4v4M5 5h14a1 1 0 0 1 1 1v14H4V6a1 1 0 0 1 1-1Z"/><path d="m9 14 2 2 4-4"/></svg>
          Request a session
        </button>
        <button type="button" :disabled="busy" :aria-pressed="enquiry" @click="setMode(true)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.5a9 8.5 0 0 1-9 8.5 11 11 0 0 1-4-.8L3 21l1.6-4.7A8.5 8.5 0 0 1 3 11.5a9 8.5 0 0 1 18 0ZM8 10h8m-8 4h5"/></svg>
          Ask a question
        </button>
      </div>
      <div v-if="!enquiry" class="step-row">
        <span class="atelier-label">Step {{ details ? '2' : '1' }} of 2</span>
        <span>{{ details ? 'Your details' : 'Your session' }}</span>
        <span class="progress" :class="{ complete:details }" aria-hidden="true"></span>
      </div>
      <p v-else class="intro">Ask about a design, pricing or a visit. No date needed.</p>

      <div v-if="design" class="design">
        <img :src="design.image" :alt="design.name + ' model preview'" width="78" height="60">
        <div><span class="muted">Ring reference</span><h3>{{ design.name }}</h3></div>
        <a :href="studioModel(design)" target="_blank" rel="noopener noreferrer" class="text-link">View in 3D</a>
        <button type="button" :disabled="busy" @click="design = null" class="remove" aria-label="Remove ring reference">×</button>
      </div>
      <div v-if="snapshot && !details" class="snapshot">
        <strong>{{ snapshot.rings.length === 2 ? 'Two editable rings' : 'Your editable ring' }}</strong>
        <p>Choose whether to attach {{ snapshot.rings.length === 2 ? 'both designs' : 'the design' }} when you send your details. We’ll check the materials and final price.</p>
        <RouterLink class="text-link" to="/custom-jewellery-sri-lanka/?from=studio#enquire">Ask us to make it instead →</RouterLink>
      </div>
      <p v-if="missing" class="snapshot" role="status">Your editable design wasn’t transferred. Go back to Design Studio and open the form again in this tab, or send the request without it.</p>
      <details v-if="brief" class="notes"><summary>Design notes included</summary>
        <textarea v-model="brief" :disabled="busy" aria-label="Edit your design notes" rows="5" maxlength="4000" class="control"></textarea>
        <button type="button" class="text-link" :disabled="busy" @click="removeBrief">Remove notes</button>
      </details>
      <p role="alert" class="problem" v-if="error">{{ error }}</p>

      <template v-if="!details">
        <div class="options">
          <label class="field">Workshop
            <select v-model="tier" :disabled="busy" class="control" aria-label="Workshop">
              <option value="">Help me choose</option>
              <option v-for="pkg in packages" :key="pkg.key" :value="pkg.key">{{ pkg.name }}</option>
            </select>
          </label>
          <div class="field headcount">
            <span id="maker-label">Number of makers</span>
            <div class="makers" role="group" aria-labelledby="maker-label">
              <button v-for="count in ['1','2','3','4+']" type="button" :key="count"
                :aria-pressed="count === people" :disabled="busy" @click="choosePeople(count)">{{ count }}</button>
            </div>
          </div>
        </div>
        <div v-if="chosen" class="estimate">
          <div><strong>{{ total || chosen.tag }}</strong><span>{{ total ? ' for ' + makerLabel : '' }}</span></div>
          <span>{{ duration(chosen) }}</span>
          <p v-if="snapshot">Base price for {{ packageName }}{{ snapshot.rings.length === 2 ? ' for all makers' : '' }}. We’ll confirm any extras or a different package for each ring.</p>
          <p v-if="design && design.package !== tier">We’ll check whether your design suits this workshop.</p>
        </div>
        <p v-else-if="!enquiry && !group" class="hint">Pick a time. We’ll help you choose a package that fits.</p>
      </template>
      <div v-if="!enquiry && !group" v-show="!details">
        <WorkshopCalendar ref="calendar" :active="!details" v-model:date="date" v-model:time="time"
          :tier="tier" :people="people" :requested="requested" @ask="setMode(true)" />
        <button type="button" class="ui-button ui-button-solid primary" :disabled="!date || !time" @click="next">
          Continue to details
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>
        </button>
        <p class="footnote">No payment now. We’ll arrange any deposit with you directly.</p>
      </div>
      <div v-if="!enquiry && group && !details" class="groups">
        <h3>A visit for four or more</h3>
        <p>We arrange larger groups individually. Tell us your preferred date and we’ll find a time with you.</p>
        <label class="field">Preferred date (optional)<input v-model="flexDate" class="control" type="date" :min="colomboDate()"></label>
        <button type="button" class="ui-button ui-button-solid primary" @click="next">Continue to details →</button>
      </div>

      <form v-if="enquiry || details" @submit.prevent="send" :aria-busy="busy">
        <div v-if="details" class="recap">
          <div><span>{{ packageName }} · {{ makerLabel }}</span><strong>{{ timed ? displayDay(date) + ' · ' + displayTime(time) : flexDate ? displayDay(flexDate) : 'Group enquiry' }}</strong>
          <span v-if="timed">Sri Lanka time</span><span v-if="total"> · {{ total }} · {{ duration(chosen) }}</span></div>
          <button type="button" class="text-link" :disabled="busy" @click="edit">Change</button>
        </div>
        <div class="contacts">
          <label class="field">Your name<input v-model="form.name" class="control" :disabled="busy" required autocomplete="name" maxlength="100" placeholder="Full name"></label>
          <label class="field">Email<input v-model="form.email" class="control" :disabled="busy" required type="email" autocomplete="email" maxlength="150" placeholder="you@example.com"></label>
        </div>
        <label class="field">WhatsApp or phone (optional)
          <input v-model="form.phone" class="control" :disabled="busy" type="tel" autocomplete="tel" maxlength="50" placeholder="Include country code, e.g. +94">
        </label>
        <label v-if="enquiry && group" class="field">Preferred date (optional)
          <input v-model="flexDate" class="control" type="date" :disabled="busy" :min="colomboDate()">
        </label>
        <label class="field">{{ enquiry ? 'Your question' : group ? 'Group size and preferences' : 'Anything else? (optional)' }}
          <textarea v-model="form.message" class="control" :disabled="busy" :required="enquiry || group" rows="3" maxlength="2000"
            :placeholder="group ? 'How many people are coming? Any special requests?' : enquiry ? 'What would you like to know?' : 'Ring ideas, special occasions or travel plans'"></textarea>
        </label>
        <p v-if="message.length > 2800" class="muted" :class="{ problem:message.length > 3000 }" role="status">
          {{ message.length > 3000 ? 'Shorten your message or design notes by ' + (message.length-3000) + ' characters.' : (3000-message.length) + ' characters left including design notes.' }}
        </p>
        <label v-if="snapshot" class="consent snapshot">
          <input type="checkbox" v-model="shareModel" :disabled="busy">
          <span>Attach {{ snapshot.rings.length === 2 ? 'both editable rings' : 'my editable ring' }} including any engraving for private review by the studio. Your reference photos stay on your device.</span>
        </label>
        <p v-if="snapshot && !shareModel" class="muted">Only the written details will be sent.</p>
        <label class="consent"><input v-model="form.newsletterConsent" :disabled="busy" type="checkbox">
          {{ newsletter || 'Email me occasional workshop updates (optional).' }}</label>
        <p v-if="contactError" role="alert" class="problem">{{ contactError }}</p>
        <button class="ui-button ui-button-solid primary" type="submit" :disabled="busy || message.length > 3000">
          {{ busy ? 'Sending…' : timed ? 'Send session request' : 'Send enquiry' }}
        </button>
        <p class="footnote">{{ timed ? 'Your time is subject to confirmation by our team.' : 'We use your details to reply.' }} <RouterLink to="/privacy-policy">Privacy</RouterLink></p>
        <a class="whatsapp" v-if="!busy && publicLinks.whatsappUrl" :href="whatsappHref" target="_blank" rel="noopener noreferrer"
          @click="track('booking_whatsapp_link_clicked')">Prefer WhatsApp? Review your message ↗︎</a>
      </form>
    </template>
  </section>
</template>

<script setup>
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import WorkshopCalendar from './WorkshopCalendar.vue'
import { useBusinessLinks } from '../composables/useBusinessLinks.js'
import { pricePerPerson, formatLkr } from '../content/workshopPackages.js'
import { catalog, clearStudioNotes, designReference, duration, readStudioDesign, readStudioNotes, studioModel, workshopSelection } from '../utils/workshopDesigns.js'
import { clearRingBrief, readRingBrief } from '../utils/ringBrief.js'
import { createLeadSender } from '../utils/leads.js'
import { colomboDate, displayDay, displayTime, visitPayload } from '../utils/visit.js'
import { requestedStart } from '../utils/openings.js'

const props = defineProps({ packages:{ type:Array, required:true }, source:{ type:String, required:true }, newsletter:String, makers:Number })
const emit = defineEmits(['changeMakers'])
const route = useRoute(), publicLinks = useBusinessLinks(), submit = createLeadSender()
const offers = props.source === 'our-offers'
const panel = ref(null), calendar = ref(null), design = ref(null), brief = ref('')
const snapshot = ref(null), shareModel = ref(false), missing = ref(false)
const tier = ref(''), people = ref('1'), date = ref(''), time = ref(''), flexDate = ref('')
const requested = ref(null)
const enquiry = ref(false), details = ref(false), sent = ref(false), busy = ref(false)
const error = ref(''), contactError = ref('')
const empty = () => ({ name:'', email:'', phone:'', message:'', newsletterConsent:false })
const form = reactive(empty())
const chosen = computed(() => props.packages.find(pkg => pkg.key === tier.value))
const packageName = computed(() => chosen.value?.name || 'Help me choose')
const group = computed(() => people.value === '4+')
const makerLabel = computed(() => people.value + (people.value === '1' ? ' maker' : ' makers'))
const timed = computed(() => !enquiry.value && !group.value && !!time.value && !!date.value)
const appointment = computed(() => timed.value ? displayDay(date.value) + ' · ' + displayTime(time.value) + ' Sri Lanka time' : '')
const total = computed(() => {
  const price = pricePerPerson(chosen.value)
  return price && !group.value ? formatLkr(price * Number(people.value)) : ''
})
const message = computed(() => [
  enquiry.value ? 'Workshop question' : group.value ? 'Group enquiry' : '',
  'Number of makers: ' + people.value, form.message.trim(), designReference(design.value), brief.value.trim()
].filter(Boolean).join('\n\n'))
const whatsappHref = computed(() => publicLinks.value.whatsappUrl + '?text=' + encodeURIComponent([
  enquiry.value ? 'Hello, I have a workshop enquiry.' : 'Hello, I’d like to request a workshop.',
  packageName.value, appointment.value || (group.value && flexDate.value ? displayDay(flexDate.value) : ''),
  form.name, form.email, form.phone, message.value
].filter(Boolean).join('\n\n')))

function clearNotes() {
  if (route.query.from === 'studio') clearStudioNotes()
  if (route.query.from === 'design') clearRingBrief()
}
function removeBrief() { brief.value = ''; if (!snapshot.value) clearNotes() }
function clearStep() {
  requested.value = null
  details.value = false
  time.value = ''
  date.value = ''
  error.value = ''
  contactError.value = ''
}
function applyRoute() {
  if (busy.value) return
  if (sent.value) { sent.value = false; Object.assign(form, empty()); flexDate.value = '' }
  const match = workshopSelection(route.query, props.packages, catalog)
  tier.value = match.pkg?.key || ''
  people.value = offers ? String(props.makers || 1) : match.makers
  design.value = match.design
  brief.value = route.query.from === 'studio' ? readStudioNotes() : route.query.from === 'design' ? readRingBrief() : ''
  snapshot.value = route.query.from === 'studio' ? readStudioDesign() : null
  missing.value = route.query.from === 'studio' && !snapshot.value
  shareModel.value = false
  enquiry.value = offers || route.query.mode === 'enquiry'
  clearStep()
  // Never set the selected time from a URL. The calendar must confirm it.
  if (!enquiry.value && tier.value && tier.value === route.query.tier && people.value === route.query.makers) {
    requested.value = requestedStart(route.query)
    if (requested.value) date.value = requested.value.date
  }
}
watch(() => JSON.stringify(route.query), applyRoute, { immediate:true })
watch(() => props.makers, value => {
  if (offers && !sent.value && !busy.value && value && String(value) !== people.value) {
    people.value = String(value)
    clearStep()
  }
})
watch(() => props.packages, () => {
  if (tier.value && !chosen.value && !sent.value && !busy.value) {
    tier.value = ''
    clearStep()
  }
})
function choosePeople(value) {
  people.value = value
  if (offers && value !== '4+') emit('changeMakers', Number(value))
}
function setMode(ask) {
  if (busy.value || ask === enquiry.value) return
  enquiry.value = ask
  clearStep()
}
async function focusPanel() {
  await nextTick()
  panel.value?.focus({ preventScroll:true })
  panel.value?.scrollIntoView({ block:'start', behavior:'instant' })
}
function askAbout(key) {
  if (busy.value) return
  if (sent.value) reset()
  clearStep()
  tier.value = key
  enquiry.value = true
  focusPanel()
}
defineExpose({ askAbout })
function next() {
  if (!group.value && !timed.value) return
  if (group.value && flexDate.value && flexDate.value < colomboDate()) {
    error.value = 'Choose today or a later date.'
    return
  }
  error.value = ''
  details.value = true
  focusPanel()
}
async function edit() {
  details.value = false
  contactError.value = ''
  await nextTick()
  calendar.value?.recheck()
  focusPanel()
}
function reset() {
  Object.assign(form, empty())
  sent.value = false
  design.value = null
  snapshot.value = null
  shareModel.value = missing.value = false
  brief.value = ''
  tier.value = ''
  flexDate.value = ''
  people.value = offers ? String(props.makers || 1) : '1'
  enquiry.value = offers
  clearStep()
  focusPanel()
}
function track(event) {
  if (typeof window.gtag === 'function' && window['ga-disable-' + import.meta.env.VITE_GA_MEASUREMENT_ID] !== true) {
    window.gtag('event', event, { page_location:window.location.origin + window.location.pathname })
  }
}
async function send() {
  if (busy.value || sent.value) return
  if (!enquiry.value && !group.value && (!details.value || !timed.value)) return edit()
  if (!form.name.trim() || !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(form.email.trim())) {
    contactError.value = 'Enter your name and a valid email address.'
    return
  }
  if (form.phone.trim() && (!/^[+0-9(). -]+$/.test(form.phone.trim()) || form.phone.replace(/\D/g, '').length < 5)) {
    contactError.value = 'Check your phone number and include the country code.'
    return
  }
  if ((group.value || enquiry.value) && !form.message.trim()) {
    contactError.value = group.value ? 'Let us know how many guests to expect.' : 'Tell us what you’d like to know.'
    return
  }
  if (message.value.length > 3000) return
  if (shareModel.value && JSON.stringify(readStudioDesign()) !== JSON.stringify(snapshot.value)) {
    shareModel.value = false
    snapshot.value = null
    missing.value = true
    contactError.value = 'Your design changed or expired. Please reopen it in Design Studio or send just your written details.'
    return
  }
  contactError.value = ''
  busy.value = true
  try {
    const result = await submit(visitPayload({
      ...form, design:snapshot.value, designConsent:shareModel.value, source:props.source, tier:tier.value, packageName:packageName.value, makers:people.value,
      preferredDate:timed.value ? date.value : group.value ? flexDate.value : '',
      preferredTime:timed.value ? time.value : '', message:message.value
    }))
    if (result === 'sent') {
      sent.value = true
      snapshot.value = null
      clearNotes()
      focusPanel()
      track(timed.value ? 'booking_request_submitted' : 'workshop_enquiry_submitted')
    } else if (result === 'stale') {
      time.value = ''
      error.value = 'That time is no longer available. Choose another time. We’ve kept your details.'
      await edit()
    } else {
      contactError.value = 'We couldn’t verify delivery. Your details are still here. Try again or contact us on WhatsApp.'
    }
  } finally { busy.value = false }
}
</script>

<style scoped>
.snapshot { padding:14px 16px; background:#f6eee2; margin:.75rem 0; font-size:.92rem; border-radius:12px; }
.snapshot strong { font:1.3rem var(--atelier-serif); }
.snapshot p { margin-top:.35rem; }
.visit {
  min-width:0; padding:clamp(1.2rem,2.4vw,2.15rem);
  border-radius:24px; border:1px solid var(--color-border); background:#fffefa;
  color:var(--color-darkbrown); font-size:15px; line-height:1.5; scroll-margin-top:calc(var(--mast-height,76px) + 14px);
  box-shadow:0 12px 42px #57341808,0 2px 5px #57341803;
}
.visit:focus { outline:none; }
.visit button, .notes summary { cursor:pointer; touch-action:manipulation; }
.visit button:disabled { cursor:default; }
.mode, .makers { display:flex; gap:4px; border-radius:14px; background:#f2ede5; padding:4px; }
.mode button, .makers button { color:#655447; display:flex; gap:.5rem; flex:1; min-height:44px; justify-content:center; align-items:center; border-radius:11px; font-size:.91rem; font-weight:600; }
.mode button[aria-pressed=true], .makers button[aria-pressed=true] { background:#fff; box-shadow:0 1px 6px #47250715,0 0 0 1px #5b290915; color:var(--color-darkbrown); }
.mode svg, .primary svg { width:18px; height:18px; fill:none; stroke:currentColor; stroke-linecap:round; stroke-linejoin:round; stroke-width:1.65; }
.primary svg { margin-left:.65rem; }
.step-row, .intro { display:flex; align-items:center; gap:.8rem; margin:1.4rem 0 1.15rem; color:var(--color-mutedbrown); font-size:.89rem; }
.step-row .atelier-label { letter-spacing:.12em; }
.progress { width:4rem; margin-left:auto; height:3px; border-radius:2px; background:linear-gradient(to right, #986039 48%, #e8dfd4 48%); }
.progress.complete { background:var(--color-brown); }
.design { display:flex; gap:.65rem; align-items:center; border-top:1px solid var(--color-border); padding:.9rem 0; }
.design img { width:16%; border-radius:8px; }
.design > div { min-width:0; overflow-wrap:anywhere; }
.design h3, .groups h3 { font:400 1.26rem/1.15 var(--atelier-serif); }
.design a { margin-left:auto; flex-shrink:0; }
.remove { font-size:1.4rem; min-width:30px; min-height:44px; }
.notes { margin-bottom:1rem; font-size:.86rem; overflow-wrap:anywhere; }
.notes textarea { margin-top:.6rem; }
.options, .contacts { display:grid; gap:.9rem; grid-template-columns:minmax(0,1.5fr) minmax(10.5rem,1fr); }
.contacts { grid-template-columns:repeat(2,minmax(0,1fr)); }
.field { display:grid; min-width:0; gap:7px; font-size:.88rem; font-weight:600; }
.control {
  width:100%; min-width:0; min-height:48px; padding:.6rem .8rem; border-radius:11px;
  border:1px solid #d4cabe; background:white; color:var(--color-darkbrown); font-size:16px; line-height:1.4; font-weight:400;
}
.control:focus { border-color:#85674c; outline:3px solid #8f6b4429; outline-offset:1px; }
.control::placeholder { color:#84786e; }
textarea.control { resize:vertical; }
.makers { background:transparent; gap:4px; padding:0; }
.makers button { min-width:0; min-height:48px; font-size:1rem; border:1px solid #d4cabe; }
.makers button[aria-pressed=true] { border-color:var(--color-brown); background:var(--color-brown); color:white; box-shadow:none; }
.estimate { display:flex; gap:.2rem .75rem; align-items:center; justify-content:space-between; flex-wrap:wrap; }
.estimate p { width:100%; }
.estimate strong { font-weight:600; color:var(--color-darkbrown); }
.estimate,.hint { margin-top:.8rem; }
.estimate,.hint,.muted,.footnote,.consent, .groups p { font-size:.84rem; color:var(--color-mutedbrown); font-weight:400; }
.estimate,.options:has(+ form),.hint,.groups p { margin-bottom:1rem; }
.groups { margin-top:1rem; }
.groups p { margin-top:.55rem; }
.primary { width:100%; min-height:50px; margin-top:1.25rem; }
.primary:disabled { background:#8a7a6e; opacity:.68; }
.footnote { text-align:center; margin-top:.75rem; font-size:.79rem; }
.footnote a, .text-link, .whatsapp { text-decoration:underline; text-underline-offset:3px; color:var(--color-action); }
.text-link,.whatsapp { font-size:.86rem; min-height:40px; display:inline-flex; align-items:center; }
.recap { display:flex; gap:.8rem; align-items:center; justify-content:space-between; padding:1rem; border-radius:12px; background:#f2f4ee; color:#29493f; font-size:.87rem; }
.recap strong { display:block; font-size:1rem; font-weight:600; margin:.25rem 0; }
.visit form { display:grid; grid-template-columns:minmax(0,1fr); gap:1.05rem; }
.visit form .primary { margin-top:0; }
.visit form .footnote, .whatsapp { margin-top:-.4rem; }
.consent { display:flex; align-items:flex-start; gap:.6rem; }
.consent input { width:17px; height:17px; flex-shrink:0; margin-top:2px; accent-color:var(--color-brown); }
.whatsapp { justify-self:center; color:#265744; }
.problem { background:#fbf1ea; border-left:3px solid #ad693d; color:#893e29; padding:.75rem; font-size:.87rem; margin-bottom:1rem; border-radius:5px; }
.visit form .problem { margin:0; }
.receipt { display:grid; justify-items:center; gap:.8rem; text-align:center; padding:2rem 0; }
.receipt h2 { font:400 2.35rem/1.16 var(--atelier-serif); }
.receipt-seal { color:var(--color-brown); }
.receipt .ui-button { padding:0 1rem; margin-top:1rem; }
@media(max-width:580px) {
 .visit { padding:1rem; border-radius:18px; }
 .options,.contacts { grid-template-columns:minmax(0,1fr); gap:.84rem; }
 .mode button { font-size:.82rem; gap:.35rem; min-height:42px; }
 .mode svg { width:16px; }
 .step-row { margin:.9rem 0 .75rem; }
 .headcount { display:flex; flex-wrap:wrap; gap:.65rem; align-items:center; justify-content:space-between; }
 .headcount > span { width:4.6rem; font-size:.83rem; line-height:1.2; }
 .headcount .makers { flex:1; }
 .field { gap:.36rem; }
 .hint,.estimate { font-size:.81rem; margin:.7rem 0 .9rem; }
 .makers button { min-height:43px; }
 .makers { gap:5px; }
 .primary { margin-top:1rem; }
}
@media(max-width:390px) {
 .mode svg { display:none; }
 .headcount .makers { gap:3px; }
 .mode button { font-size:.8rem; }
 .visit { padding:13px; }
}
</style>
