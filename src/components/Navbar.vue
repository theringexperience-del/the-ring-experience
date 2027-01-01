<template>
  <header class="site-mast" :class="{landing:route.path==='/'}" @keydown.esc="closeMenu" @focusout="onFocusOut">
    <div class="mast-inner">
      <RouterLink to="/" class="brand-link" aria-label="The Ring Experience home">
        <span class="brand-mark" :class="{ 'studio-mark': !customLogo }">
          <img id="logo" :src="customLogo || '/studio/icons/studio-192-v5.png'" width="56" height="56" alt="" decoding="async" @error="customLogo = ''">
        </span>
        <span>The Ring Experience<small>Negombo · Sri Lanka</small></span>
      </RouterLink>

      <nav aria-label="Main" class="desktop-links">
        <WorkshopLink v-for="link in primaryLinks" :key="link.to" :to="pageLink(link.to)"
          class="nav-link" :aria-current="pageLink(route.path) === pageLink(link.to) ? 'page' : undefined">
          {{ link.label }}
        </WorkshopLink>
        <RouterLink v-if="!booking" to="/bookexperience/?mode=enquiry" class="nav-link">Enquire</RouterLink>
      </nav>

      <RouterLink v-if="!booking" :to="bookingPath" class="ui-button ui-button-solid booking-link"
        :aria-label="cmsNavbar.bookingLabel || 'Check availability'">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7.5 3v4M16.5 3v4M3 10h18m-12 5.5 2 2 4-4"/>
        </svg>
        <span class="long-label">{{ cmsNavbar.bookingLabel || 'Check availability' }}</span>
        <span class="short-label">Book</span>
      </RouterLink>
      <a v-else :href="publicLinks.whatsappUrl" target="_blank" rel="noopener noreferrer" class="booking-help" aria-label="Ask the studio on WhatsApp">
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true">
          <path d="M12 3a9 9 0 0 0-8 13l-1 5 5-1a9 9 0 1 0 4-17Z"/>
          <path d="M8.6 11.5h.1m3.2 0h.1m3.2 0h.1" stroke-linecap="round" stroke-width="2"/>
        </svg>
        <span class="long-label">Ask on WhatsApp</span><span class="short-label">Help</span>
      </a>

      <button ref="toggle" type="button" class="menu-toggle" aria-label="Toggle menu"
        :aria-expanded="isMobileOpen" aria-controls="mobile-navigation"
        @click="isMobileOpen = !isMobileOpen">
        <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.7">
          <path :d="isMobileOpen ? 'M5 5l14 14M19 5 5 19' : 'M3 8h18M3 16h18'" />
        </svg>
      </button>
    </div>

    <transition name="nav-fade">
      <div v-if="isMobileOpen" id="mobile-navigation">
        <nav aria-label="Main" class="atelier-wrap" @click="isMobileOpen = false">
          <WorkshopLink v-for="link in primaryLinks" :key="link.to" :to="pageLink(link.to)" class="menu-choice">
            {{ link.label }}
          </WorkshopLink>
          <div class="extra-links">
            <WorkshopLink v-for="link in studioLinks" :key="link.to" :to="pageLink(link.to)">{{ link.label }}</WorkshopLink>
          </div>
          <div class="menu-actions">
            <RouterLink :to="bookingPath" class="ui-button ui-button-solid">Check times</RouterLink>
            <RouterLink to="/bookexperience/?mode=enquiry" class="ui-button ui-button-outline">Enquire</RouterLink>
          </div>
          <div class="menu-social">
            <SocialLink network="WhatsApp" />
            <SocialLink network="Instagram" />
            <SocialLink network="TikTok" />
          </div>
        </nav>
      </div>
    </transition>
  </header>
  <div v-if="isMobileOpen" class="menu-shade" aria-hidden="true" @click="closeMenu"></div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { isStudioLink, pageLink } from '../utils/pageLinks.js'
import WorkshopLink from './WorkshopLink.vue'
import SocialLink from './SocialLink.vue'
import { fetchNavbarContentFromSanity, initialContent } from '../utils/sanity'
import { useBusinessLinks } from '../composables/useBusinessLinks.js'

const publicLinks = useBusinessLinks()
const toggle = ref(null)
const route = useRoute()
const cmsNavbar = ref(initialContent('NAVBAR_QUERY') ?? {})
const isMobileOpen = ref(false)
const customLogo = ref(cmsNavbar.value.logoSvgUrl || '')
const bookingPath = computed(() => pageLink(cmsNavbar.value.bookingLink) || '/bookexperience/')
const booking = computed(() => pageLink(route.path) === '/bookexperience/')

const primaryLinks = computed(() => (cmsNavbar.value.primaryLinks ?? []).map(link =>
  isStudioLink(link.to) ? {to:'/studio/',label:'Design Studio'} : pageLink(link.to) === '/ouroffers/' ? { ...link, label:'Packages' } : link)
  .filter(link => link.to !== '/custom-jewellery-sri-lanka/').concat({ label:'Custom jewellery',to:'/custom-jewellery-sri-lanka/' }))
const studioLinks = computed(() => {
  const links = cmsNavbar.value.studioLinks ?? []
  return primaryLinks.value.some(link => isStudioLink(link.to))
    ? links.filter(link => !isStudioLink(link.to))
    : links
})
function closeMenu() {
  if (!isMobileOpen.value) return
  isMobileOpen.value = false
  toggle.value?.focus()
}
function onFocusOut(event) {
  if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) isMobileOpen.value = false
}
watch(() => route.fullPath, () => { isMobileOpen.value = false })

onMounted(async () => {
  const navbarContent = await fetchNavbarContentFromSanity()
  if (navbarContent) {
    cmsNavbar.value = navbarContent
    customLogo.value = navbarContent.logoSvgUrl || ''
  }
})
</script>

<style scoped>
.site-mast {
  position:fixed; z-index:50; inset:0 0 auto; color:var(--color-darkbrown);
  background:var(--color-lightbeige); border-bottom:1px solid var(--color-border);
}
.mast-inner { width:min(92%,82.5rem); margin-inline:auto; height:var(--mast-height); display:flex; align-items:center; gap:clamp(18px,2.4vw,44px); }
.brand-link { display:flex; align-items:center; gap:10px; flex:none; margin-right:auto; font:400 24px/1.1 var(--atelier-serif); letter-spacing:-.04em; }
.brand-link small { display:block; font:600 9px/1.4 var(--atelier-sans); text-transform:uppercase; letter-spacing:.23em; color:var(--color-action); margin-top:4px; }
.brand-mark { display:block; height:44px; width:49px; overflow:hidden; mix-blend-mode:multiply; }
.brand-mark img { width:100%; height:100%; object-fit:contain; }
.studio-mark img { width:166%; height:auto; max-width:none; margin:-16% 0 0 -33%; }
.desktop-links { display:flex; align-items:center; column-gap:clamp(20px,2.3vw,38px); }
.nav-link,.booking-help { font-size:14px; font-weight:500; display:inline-flex; align-items:center; min-height:44px; position:relative; }
.nav-link::after { content:""; position:absolute; inset:auto 0 1px; background:var(--color-action); height:1.5px; transform:scaleX(0); transform-origin:left; transition:transform .22s; }
.nav-link:hover,.nav-link[aria-current],.booking-help { color:var(--color-action); }
.nav-link:hover::after,.nav-link[aria-current]::after { transform:scaleX(1); }
.booking-link,.booking-help { gap:9px; }
.booking-link { padding:.65rem 1.15rem; }
.booking-help { font-weight:600; }
.booking-help:hover { text-decoration:underline; text-underline-offset:.25em; }
.menu-toggle,.short-label,#mobile-navigation,.menu-shade { display:none; }
@media(max-width:1079px) {
  .mast-inner { gap:8px; width:92%; }
  .desktop-links { display:none; }
  :global(body:has(#mobile-navigation)) { overflow:hidden; }
  .menu-toggle { display:grid; place-items:center; width:44px; height:44px; margin-right:-8px; cursor:pointer; }
  .menu-shade { display:block; position:fixed; inset:0; z-index:49; background:#271d1847; }
  #mobile-navigation { display:block; max-height:calc(100dvh - var(--mast-height) - var(--consent-height,0px) - 1px); overflow-y:auto; overscroll-behavior:contain; border-top:1px solid var(--color-border); }
  #mobile-navigation nav { padding:10px 0 max(12px,env(safe-area-inset-bottom)); }
  .menu-choice { display:flex; align-items:center; justify-content:space-between; min-height:52px; border-bottom:1px solid var(--color-border); font:400 23px/1.15 var(--atelier-serif); letter-spacing:-.025em; }
  .menu-choice::after { content:""; width:8px; height:8px; border:solid var(--color-action); border-width:1px 1px 0 0; margin-right:5px; transform:rotate(45deg); }
  .extra-links,.menu-social { display:flex; flex-wrap:wrap; gap:0 1.4rem; }
  .extra-links { padding:10px 0; }
  .extra-links a,.menu-social a { display:inline-flex; align-items:center; min-height:44px; font-size:14px; }
  .menu-actions { display:grid; grid-template-columns:repeat(2,1fr); gap:10px; }
  .menu-social { justify-content:center; gap:0 clamp(12px,5vw,32px); color:var(--color-action); margin-top:8px; }
  .menu-social a { font-size:clamp(12px,3.6vw,14px); }
  .nav-fade-enter-active,.nav-fade-leave-active { transition:opacity .15s ease; }
  .nav-fade-enter-from,.nav-fade-leave-to { opacity:0; }
}
@media(max-width:620px) {
  .mast-inner { width:91%; gap:6px; }
  .brand-mark { width:37px; height:33px; }
  .brand-link { font-size:clamp(17px,5.05vw,21px); gap:7px; }
  .brand-link small { margin-top:3px; font-size:8px; letter-spacing:.18em; }
  .booking-link,.booking-help { gap:6px; font-size:.83rem; }
  .booking-link { min-height:40px; padding:8px 12px; }
  .booking-link svg { width:16px; }
  .long-label { display:none; }
  .short-label { display:inline; }
}
@media(max-width:365px) {
  .brand-link { gap:5px; }
  .brand-mark { width:32px; height:29px; }
  .booking-link svg,.booking-help svg { display:none; }
  .booking-link { padding:8px 10px; }
  .mast-inner { width:93%; gap:3px; }
}
.landing { background:#fffaf2; color:#391b0b; border-bottom-color:#eadfce; }
.landing .brand-link small { display:none }
.landing .brand-link { letter-spacing:-.028em; }
@media (max-width:1180px) and (min-width:1080px) {
 .desktop-links { gap:14px; }
 .nav-link { font-size:13px; }
 .brand-link { font-size:20px; }
 .booking-link { padding:.55rem .65rem; }
}
@media (max-width:1079px) {
 .landing .brand-link { font-size:clamp(1.28rem,6.64vw,1.82rem); gap:clamp(.5rem,3vw,1rem); }
 .landing .brand-mark { width:clamp(42px,13.9vw,56px); height:clamp(37px,12vw,50px); }
 .landing .booking-link { display:none; }
 .landing .mast-inner { width:90%; }
 .landing .menu-toggle svg { width:27px; height:27px; }
}
</style>
