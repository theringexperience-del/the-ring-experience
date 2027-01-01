<template>
  <section v-if="active && selected" ref="collection" class="design-collection" aria-label="Choose a workshop ring design">
    <div class="collection-tabs" role="group" aria-label="Workshop packages">
      <button v-for="pkg in choices" :key="pkg.key" type="button" :aria-pressed="pkg.key === active.key"
        @click="choose(pkg.key, 0, false, printed)">
        <span>{{ workshopName(pkg) }}</span>
        <small>{{ pricePerPerson(pkg) ? formatLkr(pricePerPerson(pkg)) : pkg.tag }}</small>
      </button>
    </div>
    <div class="collection-tools">
      <div class="formats" role="group" aria-label="Design collection">
        <button type="button" :aria-pressed="printed" @click="choose(active.key, 0, false, true)">
          Illustrations <span>{{ byTier[active.key].prints.length }}</span>
        </button>
        <button type="button" :aria-pressed="!printed" @click="choose(active.key, 0, false, false)">
          3D designs <span>{{ byTier[active.key].models.length }}</span>
        </button>
      </div>
      <button type="button" class="browse" aria-haspopup="dialog" @click="openGrid()">
        <svg viewBox="0 0 24 24" width="17" height="17" stroke="currentColor" fill="none" stroke-width="1.7" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/></svg>
        Find a ring
      </button>
    </div>
    <div class="collection-layout">
      <div class="min-w-0">
        <div class="design-stage" :class="{ printed }" @touchstart.passive="touchStart" @touchend.passive="touchEnd"
          @keydown.left.prevent="step(-1)" @keydown.right.prevent="step(1)">
          <a :href="studioModel(selected)" target="_blank" rel="noopener noreferrer"
            :aria-label="'Open ' + selected.name + ' in Design Studio'">
            <span v-if="printed" class="art" :style="printStyle(selected)" role="img" :aria-label="selected.name + ' ring'"></span>
            <img v-else :src="selected.image" :alt="selected.name + ' ring, 3D design preview'" width="800" height="600" decoding="async">
          </a>
          <div class="stage-count">{{ printed ? selected.id : (index + 1) + ' / ' + designs.length }}</div>
          <button type="button" aria-haspopup="dialog" class="stage-caption" @click="openGrid()">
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
        <div class="filmstrip"
          :aria-label="active.name + ' ring designs'" role="group" @keydown.left.prevent="step(-1, true)" @keydown.right.prevent="step(1, true)">
          <a v-for="(item, n) in stripItems" :key="item.id" :href="studioModel(item)"
            :aria-current="selected.id === item.id ? 'true' : undefined" :aria-label="'Preview ' + label(item)"
            :tabindex="selected.id === item.id ? 0 : -1" :data-model="item.id"
            @click.exact.prevent="choose(active.key, stripStart + n)">
            <template v-if="printed">
              <span class="art" :style="printStyle(item)"></span>
              <span class="code">{{ item.id }}</span>
            </template>
            <img v-else :src="item.image" alt="" width="84" height="72" loading="lazy" decoding="async">
          </a>
        </div>
      </div>
      <div class="design-detail">
        <p class="atelier-label">{{ active.name }} · {{ duration(active) }}</p>
        <div aria-live="polite" aria-atomic="true" class="design-summary">
          <h2 class="atelier-title">{{ selected.name }}</h2>
          <p class="design-copy" v-if="printed">Design illustration · {{ selected.series }}</p>
          <p class="design-copy" v-else>{{ selected.description }}</p>
        </div>
        <div v-if="printed" class="design-materials">
          <dl class="design-specs">
            <div><dt>Design code</dt><dd>{{ selected.id }}</dd></div>
            <div><dt>Stones</dt><dd>{{ selected.stones > 3 ? 'Cluster' : selected.stones || 'None' }}</dd></div>
          </dl>
          <p class="design-note">Gold, extra silver, additional stones and extra or advanced settings are quoted separately.</p>
        </div>
        <div v-else class="design-materials">
          <dl class="design-specs">
            <div><dt>Silver to prepare</dt><dd>≈ {{ selected.grams }} g</dd></div>
            <div><dt>Gemstone</dt><dd>{{ selected.stone || 'None' }}</dd></div>
          </dl>
          <p class="weight-note">Estimate for a 17.35 mm inner diameter, including the setting and 10% reserve. Finished weight will vary.</p>
          <p v-if="selected.extra" class="design-note">{{ selected.extra }}</p>
        </div>
        <div class="design-actions">
          <a :href="studioModel(selected)" class="ui-button ui-button-solid" target="_blank" rel="noopener noreferrer">
            {{ printed ? 'View in Studio' : 'Open in 3D' }}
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
          <h3 id="grid-heading">{{ searching ? 'All packages' : workshopName(active) }}</h3>
          <button type="button" aria-label="Close design grid" @click="grid.close()">×</button>
          <input ref="lookup" type="search" v-model="query" autocomplete="off" placeholder="All packages · name or code" maxlength="60"
            aria-label="Search all packages by name or code" @input="showPage(0)"
            @keydown.enter.prevent="results.length === 1 && selectResult(results[0])">
          <div class="pages">
            <span aria-live="polite">{{ results.length ? (page * pageSize + 1) + '–' + (page * pageSize + pageItems.length) + ' of ' + results.length : 'No matches' }}</span>
            <button type="button" :disabled="!page" aria-label="Previous page" @click="showPage(page - 1)">←</button>
            <button type="button" :disabled="(page + 1) * pageSize >= results.length" aria-label="Next page" @click="showPage(page + 1)">→</button>
          </div>
        </header>
        <div class="grid-items">
          <button v-for="item in pageItems" :key="item.id" type="button"
            :aria-pressed="selected.id === item.id" @click="selectResult(item)">
            <span v-if="isPrint(item)" class="art" :style="printStyle(item)"></span>
            <img v-else :src="item.image" width="240" height="180" alt="" loading="lazy" decoding="async">
            <span>{{ label(item) }}</span>
            <small v-if="searching">{{ workshopName(choices.find(pkg => pkg.key === item.package)) }}</small>
          </button>
          <p v-if="!results.length">Try a printed code such as S01 or search for a ring name.</p>
        </div>
      </div>
    </dialog>
  </section>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { formatLkr, pricePerPerson } from '../content/workshopPackages.js'
import { catalog, isPrint, printStyle, bookingLink, duration, studioModel, workshopName, workshopSelection } from '../utils/workshopDesigns.js'

const props = defineProps({
  packages: { type: Array, required: true },
  makers: { type: Number, default: 1 },
  gallery: Boolean,
})
const route = useRoute()
const grid = ref(null)
const collection = ref(null)
const byTier = Object.fromEntries([...new Set(catalog.map(item => item.package))]
  .map(key => [key, {
    prints: catalog.filter(item => item.package === key && isPrint(item)),
    models: catalog.filter(item => item.package === key && !isPrint(item)),
  }]))
const choices = computed(() => props.packages.filter(pkg => byTier[pkg.key]?.prints.length))
const printed = ref(false)
const label = item => isPrint(item) ? item.id + ' · ' + item.name : item.name
const tier = ref('')
const index = ref(0)
const active = computed(() => choices.value.find(pkg => pkg.key === tier.value) || choices.value[0])
const designs = computed(() => byTier[active.value?.key]?.[printed.value ? 'prints' : 'models'] || [])
const selected = computed(() => designs.value[index.value] || designs.value[0])

// Keep just one page of sheet thumbnails in the DOM at a time.
const pageSize = 20
const stripStart = computed(() => Math.floor(index.value / pageSize) * pageSize)
const stripItems = computed(() => designs.value.slice(stripStart.value, stripStart.value + pageSize))
const query = ref(''), page = ref(0), lookup = ref(null)
const normalize = text => text.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g, '').replace(/[\s-]+/g, '')
const searching = computed(() => Boolean(query.value.trim()))
const results = computed(() => {
  if (!searching.value) return designs.value
  const q = normalize(query.value)
  const visible = choices.value.map(pkg => pkg.key)
  const matches = catalog.filter(item => visible.includes(item.package) &&
    [item.id, item.name, item.series].some(text => text && normalize(text).includes(q)))
  const exactCode = matches.find(item => isPrint(item) && normalize(item.id) === q)
  return exactCode ? [exactCode] : matches
})
const pageItems = computed(() => results.value.slice(page.value * pageSize, (page.value + 1) * pageSize))
async function openGrid() {
  query.value = ''
  page.value = stripStart.value / pageSize
  await nextTick()
  grid.value.showModal()
  grid.value.scrollTop = 0
  if (window.matchMedia('(pointer:fine)').matches) lookup.value.focus({ preventScroll: true })
}
function showPage(number) {
  page.value = number
  grid.value.scrollTop = 0
}
function selectResult(item) {
  grid.value.close()
  const options = byTier[item.package][isPrint(item) ? 'prints' : 'models']
  choose(item.package, options.indexOf(item), true, isPrint(item))
}

// Keep the selected design when a late CMS response only updates the pricing.
watch([() => route.query.package, () => route.query.tier, () => route.query.design, () => choices.value.map(p => p.key).join('|')], () => {
  const match = workshopSelection(route.query, choices.value, catalog)
  tier.value = match.pkg?.key || choices.value[0]?.key
  printed.value = !!match.design && isPrint(match.design)
  index.value = Math.max(0, designs.value.indexOf(match.design))
  if (match.design) centerThumbnail()
}, { immediate: true })

function choose(key, n, focus = false, fromBook = printed.value) {
  printed.value = fromBook
  tier.value = key
  index.value = n
  centerThumbnail(focus)
}
async function centerThumbnail(focus = false) {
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
.collection-tabs { display:flex; margin-bottom:.85rem; border-bottom:1px solid var(--color-border); }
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
.model-grid header { position:sticky; top:0; display:grid; align-items:center; grid-template-columns:minmax(0,1fr) auto; gap:.2rem 1rem; padding:.5rem .8rem; background:var(--color-lightbeige); border-bottom:1px solid var(--color-border); }
.model-grid h3 { font:400 clamp(1.35rem,2.8vw,2rem)/1.2 var(--atelier-serif); }
.model-grid header button { width:44px; height:44px; font-size:1.65rem; flex-shrink:0; cursor:pointer; }
.grid-items { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(32vw,10rem),1fr)); padding:.8rem; gap:1rem .6rem; }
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
.collection-tools,.formats,.browse,.pages { display:flex; align-items:center; }
.collection-tools { justify-content:space-between; gap:.5rem; margin-bottom:.8rem; font-size:.85rem; }
.collection-tools button,.pages button { min-height:44px; cursor:pointer; }
.formats { border:1px solid var(--color-border); border-radius:40px; }
.formats button { padding:.3rem .95rem; border-radius:40px; }
.formats span { margin-left:.18rem; font-variant-numeric:tabular-nums; font-size:.8em; }
.formats [aria-pressed=true] { background:var(--color-brown); color:white; }
.browse { gap:.4rem; font-weight:500; color:var(--color-action); }
.browse:hover { text-decoration:underline; }
.art { display:block; width:100%; aspect-ratio:5/3; }
.printed { background:#fffcf7; }
.printed a { display:grid; place-items:center; padding:3rem 5% 2.7rem; }
.printed .art { max-width:30rem; }
.filmstrip a:has(.art) { display:grid; align-content:center; background:#fffcf7; }
.code { display:block; text-align:center; font-size:.72rem; padding-top:.12rem; color:var(--color-mutedbrown); font-variant-numeric:tabular-nums; }
.model-grid header > button { grid-area:1/2; justify-self:end; }
.model-grid input:focus-visible { outline:2px solid var(--color-action); outline-offset:1px; }
.model-grid input { min-width:0; width:100%; appearance:auto; border:1px solid var(--color-border); padding:.6rem .75rem; font-size:1rem; background:white; border-radius:.5rem; }
.pages { gap:.35rem; justify-self:end; font-size:.82rem; font-variant-numeric:tabular-nums; }
.pages button { border:1px solid var(--color-border); border-radius:50%; font-size:1.2rem; }
.pages button:disabled { opacity:.38; cursor:default; }
.grid-items .art { margin-bottom:.5rem; }
.grid-items .art + span { font-weight:500; }
.grid-items small { display:block; margin-top:.2rem; font-size:.75rem; color:var(--color-mutedbrown); }
.grid-items p { grid-column:1/-1; padding:2rem 1rem; text-align:center; }
@media(max-width:560px) {
  .collection-tools { font-size:clamp(.69rem,3.1vw,.82rem); margin-bottom:.6rem; }
  .formats button { padding-inline:clamp(.42rem,1.75vw,.8rem); }
  .browse { gap:.22rem; }
  .model-grid header { gap:.2rem; }
  .model-grid header h3 { font-size:1.1rem; }
  .model-grid input { grid-area:2/1/3/4; margin-top:.25rem; }
  .model-grid .pages { grid-area:1/2; }
  .model-grid header > button { grid-area:1/3; width:30px; }
  .model-grid .pages { gap:.15rem; font-size:.72rem; }
  .pages button { width:36px; height:36px; min-height:36px; }
  .grid-items { grid-template-columns:repeat(2,minmax(0,1fr)); }
}
@media(max-width:370px) {
  .formats span { display:none; }
  .model-grid header h3 { font-size:.95rem; }
}
</style>
