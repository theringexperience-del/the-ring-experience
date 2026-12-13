<template></template>
<script setup>
import { onBeforeUnmount, onMounted } from 'vue'
import {
  COOKIE_CONSENT_EVENT,
  getCookieConsent,
  hasAnalyticsConsent,
} from '../utils/consentState'

import { trackEvent, rememberSource } from '../utils/growthTracking.js'
function trackClick(event){const link=event.target?.closest?.('a[href]');if(!link)return;const href=link.getAttribute('href')||'';if(/wa\.me|api\.whatsapp\.com|whatsapp:\/\//i.test(href))trackEvent('whatsapp_click');else if(href.startsWith('tel:'))trackEvent('phone_click');else if(/maps\.google|google\.[^/]+\/maps|maps\.app\.goo\.gl/i.test(href))trackEvent('directions_click');else if(href.includes('/bookexperience')&&href.includes('package='))trackEvent('select_package')}
const GA_ID = import.meta.env.VITE_GA_MEASUREMENT_ID
const GA_DISABLE_FLAG = `ga-disable-${GA_ID}`
const GA_SCRIPT_ID = 'tre-ga-script'

const loadAnalytics = () => {
  if (!GA_ID) return

  if (document.getElementById(GA_SCRIPT_ID)) {
    window[GA_DISABLE_FLAG] = false
    return
  }

  window.dataLayer = window.dataLayer || []
  window.gtag = window.gtag || function gtag() {
    window.dataLayer.push(arguments)
  }

  const script = document.createElement('script')
  script.id = GA_SCRIPT_ID
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`
  document.head.appendChild(script)

  window.gtag('js', new Date())
  window.gtag('config', GA_ID, { anonymize_ip: true })
}

const handleConsentChange = (event) => {
  const consent = event?.detail ?? getCookieConsent()

  if (consent === 'accepted') {
    window[GA_DISABLE_FLAG] = false
    loadAnalytics()
    rememberSource()
    return
  }

  try { sessionStorage.removeItem("tre_lead_source") } catch {}
  if (GA_ID) {
    window[GA_DISABLE_FLAG] = true
  }
}

onMounted(() => {
  if (hasAnalyticsConsent()) {
    loadAnalytics()
  }

  handleConsentChange()
  rememberSource()
  document.addEventListener('click',trackClick)
  window.addEventListener(COOKIE_CONSENT_EVENT, handleConsentChange)
})

onBeforeUnmount(() => {
  document.removeEventListener('click',trackClick)
  window.removeEventListener(COOKIE_CONSENT_EVENT, handleConsentChange)
})
</script>
