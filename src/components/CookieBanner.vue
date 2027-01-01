<template>
  <transition name="cookie-fade">
    <section
      v-if="isVisible"
      ref="bar" class="cookie-bar"
      role="dialog"
      aria-live="polite"
      aria-label="Cookie consent"
    >
      <div class="cookie-content">
        <p class="cookie-text">
          We use essential cookies. Allow analytics to improve the site?
          <router-link class="underline" to="/privacy-policy">Privacy</router-link> ·
          <router-link class="underline" to="/cookie-policy">Cookies</router-link>
        </p>

        <div class="cookie-actions">
          <button
            type="button"
            class="ui-button ui-button-outline px-4 py-2"
            @click="rejectCookies"
          >
            Reject
          </button>
          <button
            type="button"
            class="ui-button ui-button-solid px-4 py-2"
            @click="acceptCookies"
          >
            Accept
          </button>
        </div>
      </div>
    </section>
  </transition>
</template>

<script setup>
import { ref, watch } from 'vue'
import { COOKIE_CONSENT_KEY, getCookieConsent, setCookieConsent } from '../utils/consentState'

const getInitialVisibility = () => {
  if (typeof window === 'undefined') return false

  const query = new URLSearchParams(window.location.search)

  if (query.get('resetCookieConsent') === '1') {
    try { window.localStorage.removeItem(COOKIE_CONSENT_KEY) } catch { return true }
  }

  if (query.get('showCookieBanner') === '1') {
    return true
  }

  return !getCookieConsent()
}

const isVisible = ref(getInitialVisibility())

// Reserve the actual consent height even if the guest enlarges text.
const bar = ref(null)
watch(bar, (element, previous, onCleanup) => {
  if (!element) return
  const root = document.documentElement
  const measure = () => root.style.setProperty('--consent-height', element.offsetHeight + 'px')
  measure()
  const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
  observer?.observe(element)
  onCleanup(() => {
    observer?.disconnect()
    root.style.removeProperty('--consent-height')
  })
}, { flush:'post' })

const hideBanner = () => {
  isVisible.value = false
}

const acceptCookies = () => {
  setCookieConsent('accepted')
  hideBanner()
}

const rejectCookies = () => {
  setCookieConsent('rejected')
  hideBanner()
}
</script>

<style scoped>
.cookie-bar {
  position:fixed; inset:auto 0 0; z-index:60; background:#fffdf9;
  border-top:1px solid var(--color-border); box-shadow:0 -6px 22px #412a2008;
  padding:12px 0 calc(12px + env(safe-area-inset-bottom));
  max-height:calc(100svh - var(--mast-height)); overflow-y:auto; overscroll-behavior:contain;
}
.cookie-content { width:min(92%,82.5rem); margin-inline:auto; display:flex; justify-content:space-between; align-items:center; gap:16px; }
.cookie-text { font-size:.84rem; line-height:1.55; color:#635043; }
.cookie-text a { text-underline-offset:.22rem; color:var(--color-action); }
.cookie-actions { display:flex; gap:9px; }
.cookie-actions button { width:100px; }
@media (max-width:650px) {
  .cookie-content { width:90%; align-items:stretch; flex-direction:column; gap:8px; }
  .cookie-actions button { flex:1; min-height:42px; font-size:.81rem; }
  .cookie-text { font-size:.79rem; line-height:1.4; }
}
@media(max-height:450px) and (orientation:landscape) {
  .cookie-content { flex-direction:row; align-items:center; }
  .cookie-actions button { width:auto; }
}

.cookie-fade-enter-active,
.cookie-fade-leave-active {
  transition: opacity 0.2s ease;
}

.cookie-fade-enter-from,
.cookie-fade-leave-to {
  opacity: 0;
}
</style>
