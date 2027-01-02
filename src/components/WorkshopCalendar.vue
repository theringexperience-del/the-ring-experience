<template>
  <section class="schedule" aria-label="Choose a workshop date and time">
    <div class="cal-heading">
      <h3>Choose a date</h3>
      <label class="picker">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h16M8 3v4m8-4v4M5 5h14a1 1 0 0 1 1 1v14H4V6a1 1 0 0 1 1-1Z"/></svg>
        Calendar
        <input type="date" aria-label="Choose another date" :value="date" :min="today" :max="last"
          @change="jump($event.target)" @click="openPicker" />
      </label>
    </div>
    <div class="week-controls">
      <button type="button" :disabled="start <= today" @click="move(-7)" aria-label="Previous seven days">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>
      </button>
      <span aria-live="polite">{{ monthTitle }}</span>
      <button type="button" :disabled="addDays(start, 7) > last" @click="move(7)" aria-label="Next seven days">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>
      </button>
    </div>
    <div class="days" role="group" aria-label="Workshop dates">
      <button v-for="d in week" :key="d" type="button" :disabled="d > last || (full.has(d) && d !== date)"
        :aria-pressed="date === d" :aria-label="displayDay(d) + (d === today ? ', today' : '') + (full.has(d) ? ', fully booked' : '')"
        @click="pick(d)">
        <span>{{ d === today ? 'Today' : displayDay(d, { weekday:'short' }) }}</span>
        <strong>{{ Number(d.slice(-2)) }}</strong>
      </button>
    </div>
    <div class="time-title">
      <h3>{{ date ? displayDay(date, {weekday:'short',day:'numeric',month:'short'}) : 'Start time' }}</h3>
      <span>Sri Lanka time</span>
    </div>
    <div class="time-body" :aria-live="status === 'ready' && times.length ? 'off' : 'polite'">
      <p v-if="invalid" class="problem">Choose a date from today through {{ displayDay(last) }}.</p>
      <p v-else-if="!date">{{ week.every(d => full.has(d) || d > last) ? 'No openings this week. Try another week.' : 'Pick a day to see available start times.' }}</p>
      <p v-else-if="status === 'loading' && !times.length">Checking the studio calendar…</p>
      <p v-else-if="status === 'failure'" class="problem">We couldn’t check times. <button type="button" class="retry" @click="refresh++">Try again</button> or <button type="button" class="retry" @click="emit('ask')">ask the studio</button>.</p>
      <template v-else-if="status === 'ready' || status === 'loading'">
        <p v-if="!times.length">No openings on this day. Choose a different date or <button type="button" class="retry" @click="emit('ask')">ask us for help</button>.</p>
        <div v-else role="group" aria-label="Available start times in Sri Lanka" :aria-busy="status === 'loading'">
          <p v-if="unavailable" class="problem" role="status">{{ displayTime(unavailable) }} is no longer available. Please choose another time.</p>
          <template v-if="byHour">
            <h4>Choose an hour</h4>
            <div class="times hours" role="group" aria-label="Choose an hour">
              <button v-for="group in groups" :key="group.hour" type="button" :disabled="status !== 'ready'"
                :aria-pressed="current.hour === group.hour" @click="chooseHour(group)">{{ group.label }}</button>
            </div>
          </template>
          <h4>{{ status === 'loading' ? 'Checking availability…' : 'Choose a start time' }}</h4>
          <div class="times" role="group" aria-label="Start time">
            <button v-for="time in visibleStarts" :key="time" type="button" :disabled="status !== 'ready'" :aria-pressed="(selected || pendingTime) === time"
              @click="selected = time">{{ displayTime(time) }}</button>
          </div>
        </div>
      </template>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { colomboDate, addDays, displayDay, displayTime, availableTimes, groupStarts } from '../utils/visit.js'
import { checkWorkshopCalendar } from '../utils/openings.js'

const props = defineProps({ tier:String, people:String, active:Boolean, requested:Object })
const date = defineModel('date', { type:String, required:true })
const selected = defineModel('time', { type:String, required:true })
const emit = defineEmits(['ask'])
const today = ref(colomboDate())
const last = computed(() => addDays(today.value, 180))
const start = ref(date.value || today.value)
const week = computed(() => Array.from({ length:7 }, (_, i) => addDays(start.value, i)))
const monthTitle = computed(() => {
  const end = week.value[6]
  const sameMonth = start.value.slice(0,7) === end.slice(0,7)
  if (sameMonth) return displayDay(end, {month:'long', year:'numeric'})
  return displayDay(start.value, {month:'short'}) + ' – ' + displayDay(end, {month:'short',year:'numeric'})
})
const full = ref(new Set()), times = ref([]), status = ref(''), invalid = ref(false), refresh = ref(0)
const groups = computed(() => groupStarts(times.value))
const byHour = computed(() => times.value.length > 8)
const hour = ref('')
const current = computed(() => groups.value.find(group => group.hour === hour.value) || groups.value[0])
const visibleStarts = computed(() => byHour.value ? current.value.times : times.value)
const ready = ref(false)
const pendingTime = ref(''), unavailable = ref('')
watch(selected, value => { if (value) unavailable.value = '' })
function chooseHour(group) {
  if (current.value === group && group.times.length > 1) return
  hour.value = group.hour
  selected.value = group.times.length === 1 ? group.times[0] : ''
}
function pick(d) {
  invalid.value = false
  if (d === date.value) refresh.value++
  date.value = d
}
function openPicker(event) {
  try { event.target.showPicker?.() } catch { /* Native date control handles touch and keyboard. */ }
}
function jump(input) {
  const day = input.value
  invalid.value = !!day && (day < today.value || day > last.value || !input.validity.valid)
  if (invalid.value || !day) { date.value = ''; input.value = ''; return }
  start.value = day > addDays(last.value,-6) ? addDays(last.value,-6) : day
  pick(day)
}
function move(n) {
  const next = addDays(start.value,n)
  start.value = next < today.value ? today.value : next
  date.value = ''
  invalid.value = false
}
// Month-level data only marks closed dates. Each time comes from a fresh day lookup.
const months = computed(() => [...new Set(week.value.filter(d => d <= last.value).map(d => d.slice(0,7)))].join(','))
watch([ready, months, () => props.tier, () => props.people, refresh], async ([on, visible, tier, people], _, onCleanup) => {
  full.value = new Set()
  if (!on) return
  const abort = new AbortController()
  const timer = setTimeout(() => abort.abort(), 6000)
  onCleanup(() => { clearTimeout(timer); abort.abort() })
  const results = await Promise.allSettled(visible.split(',').map(month => checkWorkshopCalendar({ month, tier, people }, abort.signal)))
  clearTimeout(timer)
  if (abort.signal.aborted) return
  full.value = new Set(results.flatMap(r => Array.isArray(r.value?.days) ? r.value.days : [])
    .filter(d => d?.status === 'full').map(d => d.date))
})
watch([ready, date, () => props.tier, () => props.people, () => props.requested, refresh], async ([on, day, tier, people, requested], [mounted, oldDay, oldTier, oldPeople, oldRequested], onCleanup) => {
  // Keep the grid in place when a guest returns from another app. Only a
  // fresh calendar response can re-enable Continue, even on overlapping retries.
  const sameVisit = day && day === oldDay && tier === oldTier && people === oldPeople
  if (sameVisit && requested === oldRequested) {
    pendingTime.value = selected.value || pendingTime.value
  } else {
    pendingTime.value = ''
    unavailable.value = ''
    hour.value = ''
    times.value = []
  }
  selected.value = ''
  status.value = ''
  if (!on || !day || day < today.value || day > last.value) return
  if (requested?.date === day && (!mounted || requested !== oldRequested)) {
    start.value = day
    pendingTime.value = requested.time
  }
  status.value = 'loading'
  let current = true
  const abort = new AbortController()
  const timer = setTimeout(() => abort.abort(), 6500)
  onCleanup(() => { current = false; clearTimeout(timer); abort.abort() })
  try {
    const response = await checkWorkshopCalendar({date:day, tier, people}, abort.signal)
    if (!current) return
    const safeTimes = availableTimes(response, day)
    if (!safeTimes) throw new Error('Incomplete schedule')
    times.value = safeTimes
    if (safeTimes.includes(unavailable.value)) unavailable.value = ''
    if (pendingTime.value) {
      if (safeTimes.includes(pendingTime.value)) {
        selected.value = pendingTime.value
        hour.value = pendingTime.value.slice(0, 2)
      } else {
        unavailable.value = pendingTime.value
      }
      pendingTime.value = ''
    }
    status.value = 'ready'
  } catch {
    if (current) status.value = 'failure'
  } finally { clearTimeout(timer) }
})
function recheck() {
  if (!props.active || document.hidden) return
  const current = colomboDate()
  if (today.value !== current) {
    today.value = current
    if (start.value < current) start.value = current
    if (date.value < current) date.value = ''
  }
  refresh.value++
}
onMounted(() => { ready.value = true; document.addEventListener('visibilitychange', recheck) })
onUnmounted(() => document.removeEventListener('visibilitychange', recheck))
defineExpose({ recheck })
</script>

<style scoped>
.schedule { border-top:1px solid var(--color-border); padding-top:.7rem; min-width:0; }
.cal-heading, .week-controls, .time-title { display:flex; align-items:center; justify-content:space-between; }
.schedule h3 { font:500 1.25rem/1.25 var(--atelier-serif); letter-spacing:-.02em; }
.schedule button, .picker { cursor:pointer; touch-action:manipulation; }
.schedule svg { width:1.12rem; height:1.12rem; fill:none; stroke:currentColor; stroke-width:1.6; stroke-linecap:round; stroke-linejoin:round; }
.picker { display:flex; align-items:center; gap:.4rem; position:relative; color:var(--color-action); font-size:.85rem; font-weight:600; min-height:42px; overflow:hidden; }
.picker:focus-within { outline:2px solid var(--color-action); outline-offset:2px; }
.picker input { opacity:0; position:absolute; inset:0; width:100%; height:100%; min-width:0; cursor:pointer; }
.picker input::-webkit-calendar-picker-indicator { position:absolute; inset:0; width:100%; height:100%; cursor:pointer; }
.week-controls { font-size:.9rem; font-weight:600; }
.week-controls button { display:grid; place-items:center; height:42px; width:42px; border-radius:50%; }
.days, .times { display:grid; grid-template-columns:repeat(7,minmax(0,1fr)); gap:clamp(3px,.55vw,8px); margin-top:.35rem; }
.days button, .times button { background:#fffdfa; color:var(--color-darkbrown); border:1px solid var(--color-border); border-radius:12px; line-height:1.3; }
.days button { display:grid; gap:.25rem; padding:.68rem 0; justify-items:center; }
.days span { font-size:clamp(.65rem,2.7vw,.75rem); }
.days strong { font:500 1.34rem/1 var(--atelier-serif); }
.schedule button:disabled { color:#887f75; opacity:.58; cursor:default; background:transparent; }
.days button:disabled strong { text-decoration:line-through; }
.time-title { margin:1.5rem 0 .65rem; }
.time-title span { font-size:.79rem; color:var(--color-mutedbrown); }
.time-body { min-height:46px; font-size:.875rem; color:var(--color-mutedbrown); }
.time-body p { padding:.55rem 0; }
.time-body h4 { font-size:.81rem; font-weight:600; color:var(--color-mutedbrown); }
.times { grid-template-columns:repeat(auto-fit,minmax(min(5rem,23%),1fr)); gap:6px; }
.times button { min-height:44px; font-size:.86rem; font-weight:600; font-variant-numeric:tabular-nums; }
.times button:focus-visible { outline-offset:1px; }
.times.hours { grid-template-columns:repeat(5,minmax(0,1fr)); margin-bottom:.9rem; }
.hours button { font-weight:500; }
.retry { color:var(--color-action); text-decoration:underline; text-underline-offset:3px; }
.problem { color:#893e29; }
@media(hover:hover) {
  .schedule button:enabled:hover { border-color:var(--color-action); background:#f6efe4; }
}
.schedule button[aria-pressed=true], .schedule button[aria-pressed=true]:hover { background:var(--color-brown); color:#fff; border-color:var(--color-brown); }
.schedule .hours button[aria-pressed=true] { background:#f2ede5; color:var(--color-brown); border-color:var(--color-action); font-weight:600; }
@media(max-width:480px) {
  .days button { padding:.64rem 0; border-radius:9px; }
  .times { grid-template-columns:repeat(auto-fit,minmax(23%,1fr)); gap:5px; }
  .times button { font-size:clamp(.76rem,3.25vw,.86rem); border-radius:9px; }
  .time-title { margin-top:1rem; }
  .schedule { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:.2rem; padding-top:.4rem; }
  .cal-heading { grid-column:2; grid-row:1; }
  .cal-heading h3 { position:absolute; clip-path:inset(50%); width:1px; height:1px; overflow:hidden; }
  .week-controls { grid-row:1; grid-column:1; justify-content:start; margin-left:-10px; font-size:.84rem; }
  .week-controls button { flex-shrink:0; width:36px; }
  .days, .time-title, .time-body { grid-column:1/-1; }
  .time-title { margin-bottom:.5rem; }
  .picker { font-size:.8rem; }
}
@media(max-width:354px) {
  .week-controls { font-size:.78rem; }
  .week-controls button { width:30px; }
  .picker { font-size:.76rem; gap:.2rem; }
}
</style>
