<template>
  <div id="enquire" class="brief">
    <div v-if="state === 'sent'" role="status" ref="confirmation" tabindex="-1" class="received">
      <p class="atelier-label">Enquiry received</p>
      <h2>Thank you, {{ form.name }}.</h2>
      <p>Our team will review your {{ included ? 'design and ' : '' }}request and reply by email. We’ll confirm the price, timing and {{ delivery ? 'delivery options' : 'handover details' }} before you decide.</p>
      <RouterLink to="/" class="atelier-text-link">Return home</RouterLink>
    </div>
    <form v-else @submit.prevent="send" :aria-busy="pending" aria-labelledby="commission-title" method="post">
      <h2 id="commission-title">Request a quote</h2>
      <p class="note">Ask about a custom piece without booking a workshop.</p>
      <fieldset :disabled="pending">
        <div v-if="design" class="design-attachment">
          <label class="check">
            <input type="checkbox" v-model="attach">
            <span>Share {{ design.rings.length === 2 ? 'both editable rings' : 'my editable ring' }} with the studio, including any engraving.</span>
          </label>
          <p v-if="stones" class="hint">Gem Lab reference with your design · {{ stones }}. We’ll check availability and price.</p>
          <p class="hint">{{ attach ? 'Your design will be included. Your reference photo stays on this device.' : 'Only your written enquiry will be sent.' }}</p>
        </div>
        <div v-else-if="piece" class="design-attachment">
          <label class="check">
            <input type="checkbox" v-model="attach">
            <span>Include an editable link to this design in my enquiry.</span>
          </label>
          <p class="hint"><a :href="piece.path" target="_blank" rel="noopener noreferrer">{{ piece.name }} · View in 3D</a></p>
          <p class="hint">Anyone with the link can edit a copy. It contains the design settings only.</p>
        </div>
        <p v-else-if="missing" role="status" class="design-attachment">
          We couldn’t bring your design into this tab. <a href="/studio/designer#resume">Return to Design Studio</a> to try again or send a written enquiry below.
        </p>
        <label>What would you like made?
          <textarea v-model="form.notes" maxlength="2000" rows="3" :required="!included"
            :placeholder="included ? 'Optional details, budget or deadline' : 'Two matching silver bands, one with a small blue sapphire…'"></textarea>
        </label>
        <label>How would you like to receive it?
          <select v-model="form.handover">
            <option>Help me choose</option>
            <option>Collect in Negombo</option>
            <option>Ask about delivery</option>
          </select>
        </label>
        <label v-if="delivery">City and country
          <input v-model="form.destination" type="text" required maxlength="140" placeholder="City and country only" autocomplete="off">
          <span class="hint">We’ll check availability and cost. Please leave out your street address.</span>
        </label>
        <div class="contacts">
          <label>Name<input v-model="form.name" autocomplete="name" required maxlength="100"></label>
          <label>Email<input v-model="form.email" type="email" autocomplete="email" required maxlength="150"></label>
        </div>
        <label>Phone or WhatsApp (optional)
          <input v-model="form.phone" type="tel" autocomplete="tel" maxlength="50" placeholder="Include country code">
        </label>
        <p class="hint">We’ll use your details to respond. <RouterLink to="/privacy-policy/" target="_blank" rel="noopener">Privacy policy</RouterLink></p>
        <p v-if="error" role="alert" class="error">{{ error }}</p>
        <button type="submit" class="ui-button ui-button-solid" :disabled="pending || !ready">{{ pending ? 'Sending…' : 'Send enquiry' }} <span v-if="!pending" aria-hidden="true">→</span></button>
      </fieldset>
      <noscript><p>Please enable JavaScript to send this form or <a href="mailto:theringexperience@gmail.com">email the workshop</a>.</p></noscript>
    </form>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, reactive, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { createLeadSender } from '../utils/leads.js'
import { clearStudioNotes, readStudioDesign, readStudioStones } from '../utils/workshopDesigns.js'
import { pieces, pieceToken, readPiece } from '../../public-studio/showroom/piece-model.js'

const route = useRoute()
const sender = createLeadSender()
const design = shallowRef(null)
const piece = shallowRef(null)
const stones = ref('')
const attach = ref(false)
const ready = ref(false)
const missing = ref(false)
const confirmation = ref(null)
const error = ref('')
const state = ref('editing')
const form = reactive({ notes: '', handover: 'Help me choose', destination: '', name: '', email: '', phone: '' })
const pending = computed(() => state.value === 'pending')
const delivery = computed(() => form.handover === 'Ask about delivery')
const included = computed(() => attach.value && !!(design.value || piece.value))

// Only accept a canonical stock piece from Design Studio. Never forward
// arbitrary query text, a caller-provided URL or a previous ring draft.
function selectedPiece(token) {
  const item = readPiece(token)
  if (!item) return null
  const category = pieces[item.type]
  return {
    name: category.name + ' · ' + category.styles[item.style],
    path: '/studio/#piece=' + pieceToken(item)
  }
}

function loadDesign() {
  attach.value = false
  const hasPiece = Object.hasOwn(route.query, 'piece')
  const expected = !hasPiece && route.query.from === 'studio'
  piece.value = hasPiece ? selectedPiece(route.query.piece) : null
  design.value = expected ? readStudioDesign() : null
  stones.value = design.value ? readStudioStones() : ''
  missing.value = (expected && !design.value) || (hasPiece && !piece.value)
}
onMounted(() => {
  loadDesign()
  ready.value = true
})
watch([() => route.query.from, () => route.query.piece], loadDesign)

async function send() {
  if (!ready.value || state.value !== 'editing') return
  error.value = ''
  if (!form.name.trim() || !form.email.trim() || (!included.value && !form.notes.trim()) ||
      (delivery.value && !form.destination.trim())) {
    error.value = 'Please fill in the required details before sending.'
    return
  }
  if (!/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(form.email.trim())) {
    error.value = 'Please check your email address.'
    return
  }
  const phone = form.phone.trim()
  if (phone && (!/^[+0-9(). -]+$/.test(phone) || phone.replace(/\D/g, '').length < 5)) {
    error.value = 'Please check the phone number and country code, or leave this field blank.'
    return
  }
  // Do not attach a stale draft if the tab has been open for a long time.
  const attachRings = included.value && !!design.value
  if (attachRings && (JSON.stringify(readStudioDesign()) !== JSON.stringify(design.value) || stones.value !== readStudioStones())) {
    loadDesign()
    error.value = 'Your design changed or expired. Please check what you want to share and send again.'
    return
  }
  const message = [
    'Custom jewellery enquiry',
    form.handover,
    delivery.value ? form.destination.trim() : '',
    included.value && stones.value ? 'The Gem Lab · ' + stones.value + ' · Confirm price and availability' : '',
    included.value && piece.value ? piece.value.name + '\nhttps://www.theringexperience.lk' + piece.value.path : '',
    form.notes.trim()
  ].filter(Boolean).join('\n')
  state.value = 'pending'
  try {
    const result = await sender({
      kind: 'commission', source: 'custom-jewellery', name: form.name.trim(),
      email: form.email.trim(), phone, message,
      ...(attachRings ? { design: design.value, designConsent: true } : {})
    })
    if (result === 'sent') {
      state.value = 'sent'
      if (attachRings) clearStudioNotes()
      await nextTick()
      confirmation.value?.focus()
      return
    }
  } catch { /* The guest can retry the same request without retyping. */ }
  state.value = 'editing'
  error.value = 'We couldn’t confirm receipt. Your details are still here. Please try again or contact the workshop directly.'
}
</script>

<style scoped>
.brief { scroll-margin-top:calc(var(--mast-height) + 1.4rem); min-width:0; align-self:start; background:#fff; border:1px solid var(--color-border); padding:clamp(1rem,3vw,2rem); }
h2 { font:400 clamp(2rem,3.1vw,2.9rem)/1.1 var(--atelier-serif); letter-spacing:-.035em; overflow-wrap:anywhere; }
.note, .received p:not(.atelier-label) { margin-top:.5rem; color:var(--color-mutedbrown); font-size:1rem; }
fieldset { margin-top:1.5rem; display:grid; gap:1.05rem; min-width:0; }
label { display:grid; gap:.38rem; font-size:.93rem; line-height:1.45; }
input:not([type=checkbox]), select, textarea {
  border:1px solid var(--color-border); border-radius:.25rem; padding:.72rem .9rem;
  font:400 1rem/1.45 var(--atelier-sans); width:100%; min-width:0;
  color:var(--color-darkbrown); background:#fff;
}
textarea { resize:vertical; }
input::placeholder, textarea::placeholder { color:#77695f; }
.contacts { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1.25fr); gap:.8rem; }
a { text-decoration:underline; text-underline-offset:.2em; }
button {
  width:100%; font-size:1rem;
  display:flex; align-items:center; justify-content:center; gap:1rem; min-height:54px;
}
button:disabled { opacity:.65; cursor:wait; }
button:not(:disabled):hover { background:var(--color-action-hover); }
.check { display:flex; align-items:flex-start; gap:.7rem; cursor:pointer; }
.check input { width:1.22rem; height:1.22rem; flex-shrink:0; margin-top:.1rem; accent-color:var(--color-brown); }
.hint { color:var(--color-mutedbrown); font-size:.86rem; line-height:1.5; }
.design-attachment { background:var(--color-panel); padding:1rem; font-size:.94rem; border-radius:.45rem; }
.design-attachment .hint { margin:.55rem 0 0 1.92rem; }
.error { color:#8b3424; font-size:.95rem; }
.received { padding:2rem 0; scroll-margin-top:calc(var(--mast-height) + 1rem); }
.received h2 { margin-block:.7rem 1rem; }
@media(max-width:540px) { .contacts { grid-template-columns:1fr; gap:1.05rem; } }
</style>
