<template>
  <div class="openings" ref="row" :aria-busy="busy" aria-live="polite">
    <template v-if="opening">
      <span>{{ day }}</span>
      <RouterLink v-for="time in opening.times" :key="time" :to="link(time)"
        :aria-label="'Check ' + pkg.name + ' on ' + displayDay(opening.date) + ' at ' + displayTime(time) + ' in Sri Lanka for ' + makers + (makers === 1 ? ' maker' : ' makers')">
        <span>{{ displayTime(time) }}</span>
      </RouterLink>
    </template>
    <span v-else-if="busy">{{ later ? 'Checking later dates…' : 'Checking times…' }}</span>
    <span v-else>See calendar for dates</span>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { colomboDate, displayDay, displayTime } from '../utils/visit.js'
import { nextOpenings } from '../utils/openings.js'

const props = defineProps({ pkg:{ type:Object, required:true }, makers:{ type:Number, required:true } })
const row = ref(null), nearby = ref(false), visible = ref(false), refresh = ref(0)
const opening = ref(null), busy = ref(false), later = ref(false)
const day = computed(() => opening.value?.date === colomboDate() ? 'Today' :
  displayDay(opening.value.date, { day:'numeric', month:'short' }))

function link(time) {
  return { path:'/bookexperience/', hash:'#request', query:{
    tier:props.pkg.key, makers:String(props.makers), date:opening.value.date, time
  } }
}

let observer
function visibility() { visible.value = !document.hidden }
function restore(event) { if (event.persisted) refresh.value++ }
onMounted(() => {
  visibility()
  document.addEventListener('visibilitychange', visibility)
  window.addEventListener('pageshow', restore)
  if (!window.IntersectionObserver) { nearby.value = true; return }
  observer = new IntersectionObserver(entries => {
    // A rotation or scroll restoration can queue both exit and entry.
    nearby.value = entries[entries.length - 1].isIntersecting
  }, { rootMargin:'240px' })
  observer.observe(row.value)
})
onUnmounted(() => {
  observer?.disconnect()
  document.removeEventListener('visibilitychange', visibility)
  window.removeEventListener('pageshow', restore)
})

watch([visible, nearby, () => props.pkg.key, () => props.makers, refresh], ([on, near, tier, count], _, onCleanup) => {
  opening.value = null
  later.value = false
  busy.value = on && near
  if (!busy.value) return
  let current = true, expiry, timeout
  const abort = new AbortController()
  // Give each calendar lookup its own timeout. A full day can require
  // checking the month and then a new date on the same connection.
  function startLookup(isLater) {
    if (!current) return
    later.value = isLater
    clearTimeout(timeout)
    timeout = setTimeout(() => abort.abort(), 8500)
  }
  const debounce = setTimeout(async () => {
    startLookup(false)
    try {
      const result = await nextOpenings(tier, count, abort.signal, () => startLookup(true))
      if (!current || abort.signal.aborted || !result) return
      opening.value = result
      const first = Date.parse(result.date + 'T' + result.times[0] + '+05:30')
      // Refresh only while on screen. Every selection gets a fresh check.
      expiry = setTimeout(() => refresh.value++, Math.min(first - Date.now(), 180000))
    } catch { /* Keep the calendar link available even if lookups fail. */ }
    finally { clearTimeout(timeout); if (current) busy.value = false }
  }, 180)
  onCleanup(() => {
    current = false
    clearTimeout(debounce)
    clearTimeout(timeout)
    clearTimeout(expiry)
    abort.abort()
  })
})
</script>

<style scoped>
.openings { display:flex; gap:.4rem; align-items:center; min-height:44px; font-size:.83rem; color:var(--color-mutedbrown); flex-wrap:wrap; font-variant-numeric:tabular-nums; }
.openings > span { margin-right:.15rem; }
.openings a { display:inline-flex; align-items:center; color:var(--color-brown); font-size:.82rem; font-weight:600; min-height:44px; }
.openings a span { padding:.52rem .68rem; line-height:1.3; border-radius:9px; background:#f2e7d6; }
.openings a:is(:hover,:focus-visible) span { color:#fffaf2; background:#523728; }
@media(max-width:1100px) {
  .openings { gap:5px; font-size:.79rem; }
  .openings a span { font-size:.78rem; padding-inline:.4rem; }
}
@media(max-width:360px) {
  .openings a:nth-of-type(2) { display:none; }
}
</style>
