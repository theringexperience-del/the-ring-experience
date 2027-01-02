<template>
  <section v-if="entry" id="finished-rings" class="results" aria-labelledby="results-heading">
    <div class="heading">
      <div>
        <p class="atelier-label">Made in Negombo</p>
        <h2 id="results-heading" class="atelier-title">From the workbench</h2>
      </div>
      <div class="controls" v-if="available.length>1">
        <button type="button" aria-label="Previous workshop result" @click="step(-1)">←</button>
        <span>{{ index + 1 }} / {{ available.length }}</span>
        <button type="button" aria-label="Next workshop result" @click="step(1)">→</button>
      </div>
    </div>
    <div class="comparison">
      <div class="pair" @touchstart.passive="start" @touchend.passive="finish" @touchcancel="touch=null">
        <figure>
          <img :src="entry.photo" :alt="entry.alt" width="510" height="600" :style="{objectPosition:entry.position}" loading="lazy" decoding="async">
          <figcaption>Workshop photo</figcaption>
        </figure>
        <figure class="model">
          <a :href="studioModel(entry.design)" :aria-label="'Edit ' + entry.design.name + ' in 3D'">
            <img :src="entry.design.image" :alt="entry.design.description" width="720" height="540" loading="lazy" decoding="async">
          </a>
          <figcaption>3D inspiration</figcaption>
        </figure>
      </div>
      <div class="copy">
        <div aria-live="polite" aria-atomic="true">
          <p class="atelier-label">{{ entry.pkg.name }} · {{ entry.design.name }}</p>
          <h3>{{ entry.headline }}</h3>
          <p>{{ entry.copy }}</p>
        </div>
        <div class="paths">
          <RouterLink :to="bookingLink(entry.pkg, entry.design, makers)" class="ui-button ui-button-solid">Make this ring</RouterLink>
          <a :href="studioModel(entry.design)" class="atelier-text-link">Edit in 3D →</a>
        </div>
        <small>Booking starts with the editable 3D design. Your jeweller will confirm the finish and any extras.</small>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue'
import { catalog, studioModel, bookingLink } from '../utils/workshopDesigns.js'

const props = defineProps({
  packages: {type:Array,required:true},
  makers: {type:Number,default:1},
})
// These are authentic workshop photographs. No original project file is
// recorded against them. Keep the related catalogue designs clearly labelled.
const stories = [
  {photo:'/ring-guide/polished-band.webp', alt:'A finished hammered band held between two fingertips', position:'50% 100%',
   id:'essential-03',headline:'A hammered finish',copy:'See how the small facets pick up the light. Try Rain on Sand for a similar texture on a flat silver band.'},
  {photo:'/uploads/guests-take-rings-home.webp',alt:'Two guests showing the finished bands on their hands', position:'50% 62%',
   id:'essential-11',headline:'A wider band',copy:'These two bands leave room for a personal detail. Start with Harbour and try a different width or add lettering in the editor.'},
  {photo:'/ring-guide/makers-with-rings.webp',alt:'Two makers holding out their hands to show the rings they made',position:'52% 50%',
   id:'essential-01',headline:'A pair of your own',copy:'Making rings together? Start with the rounded profile of First Light, then choose a finish for each of you.'},
]
const available = computed(() => stories.map(s => {
  const design=catalog.find(d=>d.id===s.id)
  const pkg=design && props.packages.find(p=>p.key===design.package)
  return {...s,design,pkg}
}).filter(item=>item.pkg))
const current = ref(0)
const index = computed(()=>current.value % (available.value.length || 1))
const entry = computed(()=>available.value[index.value])
function step(delta){current.value=(index.value+delta+available.value.length)%available.value.length}
let touch
function start(event){touch=event.touches.length===1?event.touches[0]:null}
function finish(event){
  if(!touch || !event.changedTouches.length)return
  const dx=event.changedTouches[0].clientX-touch.clientX
  const dy=event.changedTouches[0].clientY-touch.clientY
  touch=null
  if(Math.abs(dx)>Math.max(40,Math.abs(dy)*1.3))step(dx<0?1:-1)
}
</script>

<style scoped>
.results{margin-block:clamp(2.4rem,5vw,4.5rem);scroll-margin-top:110px}
.heading,.controls,.paths{display:flex;align-items:center}
.heading{justify-content:space-between;margin-bottom:1.3rem;gap:1.2rem}
.heading h2{margin-top:.5rem}
.controls{gap:.8rem;flex:none;font:500 13px/1 var(--atelier-sans);color:var(--color-action);font-variant-numeric:tabular-nums}
.controls button{font-size:1.25rem;color:var(--color-darkbrown);border:1px solid var(--color-border);border-radius:50%;cursor:pointer;width:44px;height:44px}
.controls button:hover{background:#f0e5d6}
.comparison,.pair{display:grid;align-items:center}
.comparison{grid-template-columns:1.65fr 1fr;gap:clamp(1.4rem,4vw,4.5rem)}
.pair{grid-template-columns:repeat(2,minmax(0,1fr));gap:.7rem;touch-action:pan-y pinch-zoom}
figure{position:relative;overflow:hidden;border-radius:16px;background:#f5eee3;aspect-ratio:4/5;margin:0}
figure img{width:100%;height:100%;object-fit:cover}
.model{background:radial-gradient(ellipse at 50% 45%,#fffdf9,#f2e9d9)}
.model a{display:grid;width:100%;height:100%;align-items:center}
.model a:focus-visible{outline-offset:-5px}
.model img{height:auto;mix-blend-mode:multiply;mask-image:linear-gradient(transparent,#000 12%,#000 88%,transparent)}
figcaption{position:absolute;top:12px;left:12px;pointer-events:none;font-size:12px;color:#38271b;background:#fffcf4eb;border-radius:6px;padding:5px 9px}
.copy h3{font:400 clamp(1.9rem,3vw,2.8rem)/1.08 var(--atelier-serif);letter-spacing:-.035em;margin:12px 0}
.copy p:not(.atelier-label),small{color:var(--color-mutedbrown);line-height:1.55}
.paths{gap:1rem 1.5rem;flex-wrap:wrap;margin:1.28rem 0 .75rem}
.paths a{min-height:44px;display:inline-flex;align-items:center}
.paths .ui-button{padding:.75rem 1.2rem}
small{display:block;font-size:.81rem}
@media(max-width:910px){
  .comparison{grid-template-columns:1fr}
  .pair{gap:8px}
  figure{aspect-ratio:1/1.06;border-radius:12px}
  figcaption{font-size:11px;top:7px;left:7px;padding:4px 7px}
  .controls{gap:6px}
  .heading{gap:.5rem;align-items:flex-end}
  .heading h2{font-size:clamp(1.8rem,5.8vw,2.8rem);line-height:1}
  .copy h3{margin-block:.45rem}
  .paths{margin-top:.9rem;gap:1rem}
}
@media(max-width:460px){
  .controls span{display:none}
  .heading{margin-bottom:.9rem}
  .heading h2{font-size:clamp(1.4rem,6.45vw,1.9rem)}
  .paths .ui-button{padding-inline:.9rem}
}
</style>
