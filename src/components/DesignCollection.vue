<template>
  <section v-if="active && selected" ref="collection" class="design-collection" aria-label="Choose a workshop ring design">
    <div class="collection-tabs" role="group" aria-label="Workshop packages">
      <button v-for="pkg in choices" :key="pkg.key" type="button" :aria-pressed="pkg.key === active.key"
        @click="choose(pkg.key, 0)">
        <span>{{ workshopName(pkg) }}</span>
        <small>{{ pricePerPerson(pkg) ? formatLkr(pricePerPerson(pkg)) : pkg.tag }}</small>
      </button>
    </div>
    <div class="collection-layout">
      <div class="min-w-0">
        <div class="design-stage" @touchstart.passive="touchStart" @touchend.passive="touchEnd"
          @keydown.left.prevent="step(-1)" @keydown.right.prevent="step(1)">
          <a :href="studioModel(selected)" target="_blank" rel="noopener noreferrer"
            :aria-label="'Open ' + selected.name + ' in the 3D Design Studio'">
            <img :src="selected.image" :alt="selected.name + ' ring, 3D design preview'" width="800" height="600" decoding="async">
          </a>
          <div class="stage-count">{{ String(index + 1).padStart(2, '0') }} / {{ designs.length }}</div>
          <button type="button" aria-haspopup="dialog" class="stage-caption" @click="grid.showModal()">
            <svg viewBox="0 0 16 16" width="13" height="13" stroke="currentColor" fill="none" aria-hidden="true"><path d="M1 1h5v5H1zM10 1h5v5h-5zM1 10h5v5H1zM10 10h5v5h-5z"/></svg>
            All {{ designs.length }}
          </button>
          <button v-for="direction in [-1, 1]" :key="direction" class="stage-arrow" type="button"
            :class="{ 'go-next': direction > 0 }" :aria-label="direction > 0 ? 'Next design' : 'Previous design'"
            @click="step(direction)">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
              <path d="m14 5-7 7 7 7"/>
            </svg>
          </button>
        </div>
        <div v-for="pkg in choices" :key="pkg.key" v-show="active.key === pkg.key" class="filmstrip"
          :aria-label="pkg.name + ' ring designs'" role="group" @keydown.left.prevent="step(-1, true)" @keydown.right.prevent="step(1, true)">
          <a v-for="(item, n) in byTier[pkg.key]" :key="item.id" :href="studioModel(item)"
            :aria-current="selected.id === item.id ? 'true' : undefined" :aria-label="'Preview ' + item.name"
            :tabindex="selected.id === item.id ? 0 : -1" :data-model="item.id"
            @click.exact.prevent="choose(pkg.key, n)">
            <img :src="item.image" alt="" width="84" height="72" loading="lazy" decoding="async">
          </a>
        </div>
      </div>
      <div class="design-detail">
        <p class="atelier-label">{{ active.name }} · {{ duration(active) }}</p>
        <div aria-live="polite" aria-atomic="true" class="design-summary">
          <h2 class="atelier-title">{{ selected.name }}</h2>
          <p class="design-copy">{{ selected.description }}</p>
        </div>
        <div class="design-materials">
          <dl class="design-specs">
            <div><dt>Silver to prepare</dt><dd>≈ {{ selected.grams }} g</dd></div>
            <div><dt>Gemstone</dt><dd>{{ selected.stone || 'None' }}</dd></div>
          </dl>
          <p class="weight-note">Estimate for a 17.35 mm inner diameter, including the setting and 10% reserve. Finished weight will vary.</p>
          <p v-if="selected.extra" class="design-note">{{ selected.extra }}</p>
        </div>
        <div class="design-actions">
          <a :href="studioModel(selected)" class="ui-button ui-button-solid" target="_blank" rel="noopener noreferrer">
            Open in 3D
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 19 19 5M7 5h12v12"/></svg>
          </a>
          <RouterLink :to="bookingLink(active, selected, makers)" class="ui-button ui-button-outline">Enquire about this ring</RouterLink>
        </div>
        <p class="design-check">{{ active.summary }} Your jeweller will confirm the design, stone availability and any extra costs.</p>
        <RouterLink v-if="gallery" :to="'/ouroffers/?tier=' + active.key + '#compare'" class="atelier-text-link">Compare workshop packages →</RouterLink>
      </div>
    </div>
    <dialog ref="grid" class="model-grid" aria-labelledby="grid-heading" @click.self="grid.close()">
      <div>
        <header>
          <h3 id="grid-heading">{{ active.name }}</h3>
          <button type="button" aria-label="Close design grid" @click="grid.close()">×</button>
        </header>
        <div class="grid-items">
          <button v-for="(item, n) in designs" :key="item.id" type="button"
            :aria-pressed="selected.id === item.id" @click="grid.close(); choose(active.key, n)">
            <img :src="item.image" width="240" height="180" alt="" loading="lazy" decoding="async">
            <span>{{ item.name }}</span>
          </button>
        </div>
      </div>
    </dialog>
  </section>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import catalog from '../content/studio-catalog.json'
import { formatLkr, pricePerPerson } from '../content/workshopPackages.js'
import { bookingLink, duration, studioModel, workshopName, workshopSelection } from '../utils/workshopDesigns.js'

const props = defineProps({
  packages: { type: Array, required: true },
  makers: { type: Number, default: 1 },
  gallery: Boolean,
})
const route = useRoute()
const grid = ref(null)
const collection = ref(null)
const byTier = Object.fromEntries([...new Set(catalog.map(item => item.package))]
  .map(key => [key, catalog.filter(item => item.package === key)]))
const choices = computed(() => props.packages.filter(pkg => byTier[pkg.key]?.length))
const tier = ref('')
const index = ref(0)
const active = computed(() => choices.value.find(pkg => pkg.key === tier.value) || choices.value[0])
const designs = computed(() => byTier[active.value?.key] || [])
const selected = computed(() => designs.value[index.value] || designs.value[0])

// Keep the selected design when a late CMS response only updates the pricing.
watch([() => route.query.tier, () => route.query.design, () => choices.value.map(p => p.key).join('|')], () => {
  const match = workshopSelection(route.query, choices.value, catalog)
  tier.value = match.pkg?.key || choices.value[0]?.key
  index.value = Math.max(0, designs.value.indexOf(match.design))
}, { immediate: true })

async function choose(key, n, focus) {
  tier.value = key
  index.value = n
  await nextTick()
  const current = collection.value?.querySelector('.filmstrip [aria-current="true"]')
  if (!current) return
  const strip = current.parentElement
  strip.scrollTo({ left: current.offsetLeft - (strip.clientWidth - current.offsetWidth) / 2,
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  if (focus) current.focus({ preventScroll: true })
}
function step(delta, focus = false) {
  choose(active.value.key, (index.value + delta + designs.value.length) % designs.value.length, focus)
}
let start
function touchStart(event) {
  start = event.touches.length === 1 ? event.touches[0] : null
}
function touchEnd(event) {
  if (!start || event.touches.length) return
  const end = event.changedTouches[0]
  const dx = end.clientX - start.clientX
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(end.clientY - start.clientY) * 1.4) step(dx > 0 ? -1 : 1)
  start = null
}
</script>

<style scoped>
.collection-tabs { display:flex; margin-bottom:clamp(.8rem,2vw,1.6rem); border-bottom:1px solid var(--color-border); }
.collection-tabs button { flex:1; min-width:0; display:grid; gap:.25rem; padding:.6rem 0 .75rem; margin-bottom:-1px; border-bottom:2px solid transparent; cursor:pointer; color:var(--color-mutedbrown); }
.collection-tabs button[aria-pressed=true] { border-color:var(--color-action); color:var(--color-darkbrown); background:linear-gradient(transparent,#ad875816) }
.collection-tabs span { font: 500 clamp(1rem,3vw,1.55rem)/1.2 var(--atelier-serif); }
.collection-tabs small { font-size:clamp(.675rem,2.6vw,.84rem); font-variant-numeric:tabular-nums; }
.collection-layout { display:grid; gap:clamp(1.15rem,4.8vw,5.5rem); align-items:center; }
.design-stage { position:relative; isolation:isolate; background:#f0e8da; }
.design-stage a { display:block; }
.design-stage img { width:100%; aspect-ratio:4/3; height:auto; object-fit:contain; }
.stage-count,.stage-caption { position:absolute; top:.6rem; padding:.2rem .55rem; color:var(--color-brown); background:#fffaf2ed; border-radius:1rem; font-size:.69rem; letter-spacing:.04em; pointer-events:none; }
.stage-count { left:.6rem; top:.8rem; font-variant-numeric:tabular-nums }
.stage-caption { right:.3rem; top:.2rem; height:44px; pointer-events:auto; display:flex; align-items:center; gap:.32rem; cursor:pointer; background:transparent; font-size:.75rem; font-weight:500; }
.stage-caption:hover { text-decoration:underline; }
.design-check { color:var(--color-mutedbrown); margin-top:.8rem; font-size:.875rem; line-height:1.55; }
.model-grid { position:fixed; margin:auto; width:min(94vw,62rem); max-width:96vw; max-height:90dvh; background:var(--color-lightbeige); color:var(--color-darkbrown); overscroll-behavior:contain; }
.model-grid::backdrop { background:#211912bd; }
.model-grid header { position:sticky; top:0; display:flex; align-items:center; justify-content:space-between; gap:1rem; padding:.5rem .8rem; background:var(--color-lightbeige); border-bottom:1px solid var(--color-border); }
.model-grid h3 { font:400 clamp(1.35rem,2.8vw,2rem)/1.2 var(--atelier-serif); }
.model-grid header button { width:44px; height:44px; font-size:1.65rem; flex-shrink:0; cursor:pointer; }
.grid-items { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(32vw,10rem),1fr)); padding:.8rem; gap:1rem .6rem; }
.grid-items button { cursor:pointer; font-size:.8rem; padding:.15rem .15rem .38rem; border:1px solid transparent; }
.grid-items img { margin-bottom:.3rem; }
.grid-items button[aria-pressed=true],.grid-items button:hover { border-color:var(--color-action); }
@media(max-width:849px) {
  .design-detail { display:flex; flex-direction:column; }
  .design-detail .atelier-label { order:-3; }
  .design-summary { order:-2; }
  .design-detail .design-actions { order:-1; margin-top:.7rem; }
  .design-detail .design-actions a { font-size:clamp(.64rem,2.74vw,.8rem); padding-inline:.48rem; }
  .design-summary .atelier-title { font-size:1.9rem; margin-block:.25rem; }
  .design-summary .design-copy { font-size:.9rem; }
}
.stage-arrow { position:absolute; left:.4rem; bottom:.4rem; height:44px; width:44px; border-radius:100%; display:grid; place-content:center; background:#fffcf6ec; border:1px solid #3a2a181c; cursor:pointer; }
.go-next { left:auto; right:.4rem; }
.go-next svg { transform:rotate(180deg); }
.stage-arrow:hover { background:white; border-color:var(--color-noisette); }
.filmstrip { position:relative; display:flex; gap:.45rem; overflow-x:auto; padding:.5rem 0 .25rem; scrollbar-width:thin; scrollbar-color:var(--color-border) transparent; overscroll-behavior-x:contain; }
.filmstrip a { flex:0 0 clamp(3.55rem,15vw,5.2rem); border:1px solid transparent; padding:2px; }
.filmstrip a[aria-current=true] { border-color:var(--color-action); }
.filmstrip a:focus-visible { outline-offset:-2px; }
.filmstrip img { width:100%; aspect-ratio:1.08; object-fit:contain; background:#f0e8da; }
.atelier-title { margin:.4rem 0 .6rem; }
.design-copy { font-size:1rem; color:var(--color-mutedbrown); }
.design-specs { display:flex; gap:1rem; margin:1rem 0 .65rem; border-block:1px solid #64442733; padding:.65rem 0; }
.design-specs div { flex:1; }
.design-specs dt { font-size:.78rem; color:var(--color-mutedbrown); }
.design-specs dd { font-size:.95rem; font-weight:500; }
.weight-note { font-size:.77rem; line-height:1.5; color:var(--color-mutedbrown); margin-bottom:.4rem; }
.design-note { font-size:.84rem; color:var(--color-mutedbrown); }
.design-actions { display:flex; flex-wrap:wrap; gap:.6rem; margin-top:1.1rem; }
.design-actions a { flex:1 1 auto; min-height:48px; padding:.6rem .8rem; font-size:.76rem; gap:.5rem; letter-spacing:.05em; }
@media(max-width:400px) { .design-actions a { font-size:.72rem; padding:.65rem .55rem; } }
@media(min-width:850px) {
  .collection-layout { grid-template-columns: minmax(0,1.25fr) minmax(0,1fr); }

  .filmstrip { gap:.6rem; }
}
</style>
