<template>
  <section id="live-stones" aria-labelledby="market-title">
    <div class="head">
      <div>
        <p class="atelier-label">The Gem Lab · Live listings</p>
        <h2 id="market-title">Try a stone in your ring.</h2>
      </div>
      <button type="button" @click="load" :disabled="loading" aria-label="Refresh gemstone availability">
        <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M17 10a7 7 0 1 1-2-5l2 2M17 2v5h-5"/></svg>
        Refresh
      </button>
    </div>
    <p class="description">Choose a gemstone listed by The Gem Lab and preview its cut and size in Design Studio. Colours are approximate. USD prices cover the stone alone. Our jewellers confirm availability, setting and total cost before you commit.</p>
    <div role="status" class="status">
      <p v-if="loading">Checking available stones…</p>
      <p v-else-if="failed">We couldn’t check availability. Try refreshing or ask a jeweller about your stone.</p>
      <p v-else-if="!stones.length">There are no stones ready to preview right now. Tell us the colour, shape and budget you have in mind.</p>
      <p v-else class="sr-only">{{ stones.length }} gemstones available to preview.</p>
    </div>
    <ul v-if="!loading && !failed && stones.length" class="stones">
      <li v-for="stone in stones.slice(0, limit)" :key="stone.code">
        <div class="title">
          <span aria-hidden="true" class="swatch" :style="{backgroundColor:stone.shade}"></span>
          <h3>{{ stone.color }} · {{ stone.species }}</h3>
        </div>
        <p>{{ weight(stone.carats) }} ct · {{ stone.shape }} · {{ [stone.length,stone.width,stone.depth].filter(Boolean).join(' × ') }} mm</p>
        <p class="price">{{ dollars.format(stone.price / 100) }} <small>{{ stone.code }}</small></p>
        <a class="ui-button ui-button-solid" :href="preview(stone)" :aria-label="'Try ' + stone.color + ' ' + stone.species + ', ' + stone.code + ', in Design Studio'">Try in Design Studio <span aria-hidden="true">→</span></a>
      </li>
    </ul>
    <div class="actions">
      <button v-if="!loading && limit < stones.length" type="button" @click="limit += 6">Show more stones</button>
      <RouterLink to="/custom-jewellery-sri-lanka/#enquire">Ask us to source a stone</RouterLink>
      <a href="https://thegemlab.lk/" rel="noopener noreferrer" target="_blank">Visit The Gem Lab
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M3 13 13 3M4 3h9v9"/></svg>
      </a>
    </div>
  </section>
</template>

<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { collectionModel } from '../../public-studio/designer/collection-model.js'

const stones = ref([]), loading = ref(true), failed = ref(false), limit = ref(6)
const dollars = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',currencyDisplay:'code'})
const weight = value => value.toFixed(Math.abs(value*100 - Math.round(value*100)) < 1e-7 ? 2 : 3)
let controller

// Keep the public code visible. Only a geometry-only, validated ring model
// belongs in the fragment. The price and seller details are never transferred.
function preview(stone) {
  if (!/^GL-[A-F0-9]{12}$/.test(stone.code)) return null
  const {shape,width,length,depth,shade:color} = stone
  const model = collectionModel({variant:1,c:{
    diameter:17.3,width:2.4,thickness:1.5,style:'classic',profile:'round',metal:'yellow',karat:18,
    finish:'polished',bare:false,turn:0,gems:[{shape,width,length,depth,color}]
  }})
  if (!model) return null
  const fragment = btoa(JSON.stringify({rings:[model],active:0})).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
  return '/studio/client?stone=' + stone.code + '#ring=j2.' + fragment
}

async function load() {
  controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 7500)
  failed.value = false
  loading.value = true
  stones.value = []
  limit.value = 6
  try {
    const res = await fetch('/studio/market', {
      credentials:'omit', redirect:'error', cache:'no-store', signal:controller.signal
    })
    if (!res.ok) throw Error()
    const data = await res.json()
    if (data?.currency !== 'USD' || !Array.isArray(data.stones) || data.stones.length > 60) throw Error()
    stones.value = data.stones.filter(stone => stone && preview(stone) &&
      Number.isSafeInteger(stone.price) && stone.price > 0 && Number.isFinite(stone.carats) && stone.carats > 0)
  } catch { failed.value = true }
  finally { clearTimeout(timeout); loading.value = false }
}
onMounted(load)
onBeforeUnmount(() => controller?.abort())
</script>

<style scoped>
#live-stones { margin-block:2.4rem; padding:clamp(1.15rem,3.5vw,3rem); background:var(--color-panel); color:var(--color-darkbrown); border-block:1px solid var(--color-border); }
.head,.title,.actions,.price { display:flex; align-items:center; gap:.75rem; }
.head,.price { justify-content:space-between; flex-wrap:wrap; }
h2 { font:400 clamp(2rem,4vw,3.4rem)/1.12 var(--atelier-serif); letter-spacing:-.04em; margin-top:.45rem; }
.description,.status { max-width:76ch; font-size:1rem; line-height:1.6; color:var(--color-mutedbrown); margin-top:1rem; }
.status { color:var(--color-brown); }
button,a { display:inline-flex; align-items:center; gap:.55rem; min-height:44px; font-size:.94rem; text-decoration:underline; text-underline-offset:.23rem; cursor:pointer; }
button:disabled { opacity:.6; cursor:wait; }
.stones { display:grid; gap:1rem; grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr)); margin-top:1.4rem; }
li { min-width:0; padding:1.25rem; background:white; border:1px solid var(--color-border); display:flex; flex-direction:column; gap:.6rem; }
h3 { font:400 1.52rem/1.22 var(--atelier-serif); letter-spacing:-.025em; overflow-wrap:anywhere; }
.swatch { display:block; width:1.5rem; height:1.5rem; flex-shrink:0; box-shadow:inset 0 0 0 1px #281a1225; border-radius:50%; }
li p { font-size:.93rem; color:var(--color-mutedbrown); }
.price { color:var(--color-brown); margin-top:auto; font-weight:600; }
small { font-weight:400; }
li a { justify-content:center; text-decoration:none; margin-top:.35rem; }
li a:hover { background:var(--color-action-hover); }
.actions { flex-wrap:wrap; gap:.3rem 1.5rem; margin-top:1rem; }
@media(max-width:580px) { .head { gap:.2rem; } .description { margin-top:.35rem; } li { padding:1rem; } }
</style>
