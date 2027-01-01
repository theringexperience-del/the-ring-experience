<template>
  <header
    @keydown.esc="closeMenu"
    @focusout="onFocusOut"
    class="fixed top-0 right-0 left-0 z-50 border-b transition-all duration-300"
    :class="isSolid
      ? 'border-[#2A1E17]/12 bg-(--color-lightbeige) text-[#2A1E17] backdrop-blur-md'
      : 'border-transparent bg-transparent text-(--color-lightbeige)'"
  >
    <div class="atelier-wrap flex h-18 items-center justify-between">
     
      <RouterLink
        to="/"
        class="brand-link flex items-center gap-2 font-display text-lg leading-none font-medium sm:text-[1.35rem]" aria-label="The Ring Experience home"
      > <img id="logo" :src="logoSrc" alt="" width="56" height="56" decoding="async" class="w-11 sm:w-12">
        The Ring Experience
      </RouterLink>

      <nav class="hidden items-center gap-6 text-xs tracking-[0.1em] uppercase xl:flex">
        <WorkshopLink
          v-for="link in primaryLinks"
          :key="link.to"
          :to="pageLink(link.to)"
          class="nav-link transition-colors duration-200"
          :aria-current="pageLink(route.path) === pageLink(link.to) ? 'page' : undefined"
        >
          {{ link.label }}
        </WorkshopLink>
        <RouterLink :to="pageLink(cmsNavbar.bookingLink) || '/bookexperience/'" class="booking-link">
          <Button
            as="span" size="sm"
            :variant="isSolid ? 'nav' : 'navLight'"
            class="px-5 py-2 text-xs tracking-[0.14em]"
          >
            {{ cmsNavbar.bookingLabel }}
          </Button>
        </RouterLink>
      </nav>

      <RouterLink v-if="!isMobileOpen && !route.path.startsWith('/bookexperience')"
        :to="pageLink(cmsNavbar.bookingLink) || '/bookexperience/'" class="menu-book xl:hidden" aria-label="Check availability">Book</RouterLink>
      <button
        ref="toggle"
        type="button"
        class="inline-flex h-11 w-11 shrink-0 items-center justify-center xl:hidden"
        :aria-expanded="isMobileOpen ? 'true' : 'false'"
        aria-label="Toggle menu" aria-controls="mobile-navigation"
        @click="isMobileOpen = !isMobileOpen"
      >
        <span class="sr-only">Open menu</span>
        <span class="relative block h-4 w-5">
          <span
            class="absolute top-0 left-0 h-0.5 w-full bg-current transition-transform duration-300"
            :class="isMobileOpen ? 'translate-y-1.75 rotate-45' : ''"
          ></span>
          <span
            class="absolute top-1.75 left-0 h-0.5 w-full bg-current transition-opacity duration-300"
            :class="isMobileOpen ? 'opacity-0' : 'opacity-100'"
          ></span>
          <span
            class="absolute top-3.5 left-0 h-0.5 w-full bg-current transition-transform duration-300"
            :class="isMobileOpen ? '-translate-y-1.75 -rotate-45' : ''"
          ></span>
        </span>
      </button>
    </div>

    <transition name="nav-fade">
      <div
        v-if="isMobileOpen" id="mobile-navigation"
        class="max-h-[calc(100dvh-4.5rem)] overscroll-contain overflow-y-auto border-t border-[#2A1E17]/10 bg-(--color-lightbeige)/98 text-[#2A1E17] xl:hidden"
      >
        <nav class="atelier-wrap flex flex-col py-5">
          <WorkshopLink
            v-for="link in primaryLinks"
            :key="`mobile-${link.to}`"
            :to="pageLink(link.to)"
            class="border-b border-[#2A1E17]/10 py-2.5 font-display text-2xl transition-colors hover:text-(--color-action)"
            @click="isMobileOpen = false"
          >
            {{ link.label }}
          </WorkshopLink>
          <div class="mt-3 flex flex-wrap gap-x-5 text-sm text-[#6F5644]">
            <WorkshopLink class="inline-flex min-h-11 items-center" v-for="link in studioLinks" :key="link.to" :to="pageLink(link.to)" @click="isMobileOpen = false">{{ link.label }}</WorkshopLink>
          </div>
          <RouterLink
            :to="pageLink(cmsNavbar.bookingLink) || '/bookexperience/'"
            class="mt-4"
            @click="isMobileOpen = false"
          >
            <Button
              as="span" size="sm"
              variant="nav"
              class="w-full px-5 py-2 text-xs tracking-[0.14em]"
            >
              {{ cmsNavbar.bookingLabel }}
            </Button>
          </RouterLink>
          <div class="mt-2 flex justify-center gap-6 text-sm">
            <a class="atelier-text-link" :href="publicLinks.whatsappUrl" target="_blank" rel="noopener noreferrer">WhatsApp</a>
            <a class="atelier-text-link" :href="publicLinks.instagramUrl" target="_blank" rel="noopener noreferrer">Instagram</a>
          </div>
        </nav>
      </div>
    </transition>
  </header>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { isStudioLink, pageLink } from '../utils/pageLinks.js'
import WorkshopLink from './WorkshopLink.vue'
import Button from './Button.vue'
import { fetchNavbarContentFromSanity, initialContent } from '../utils/sanity'

import { useBusinessLinks } from '../composables/useBusinessLinks.js'
const publicLinks = useBusinessLinks()
const toggle = ref(null)
function closeMenu() {
  if (!isMobileOpen.value) return
  isMobileOpen.value = false
  toggle.value?.focus()
}
function onFocusOut(event) {
  if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) isMobileOpen.value = false
}
const route = useRoute()
const cmsNavbar = ref(initialContent('NAVBAR_QUERY') ?? {})
const isMobileOpen = ref(false)
const hasScrolled = ref(false)
const logoSrc = ref('/the-ring-experience-logo.svg')

const primaryLinks = computed(() => (cmsNavbar.value.primaryLinks ?? []).map(link =>
  pageLink(link.to) === '/ouroffers/' ? { ...link, label:'Packages' } : link))
const studioLinks = computed(() => {
  const links = cmsNavbar.value.studioLinks ?? []
  return primaryLinks.value.some(link => isStudioLink(link.to))
    ? links.filter(link => !isStudioLink(link.to))
    : links
})

const isSolid = computed(() => route.path !== '/' || hasScrolled.value || isMobileOpen.value)

const onScroll = () => {
  hasScrolled.value = window.scrollY > 20
}

watch(
  () => route.fullPath,
  () => {
    isMobileOpen.value = false
  },
)

onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })

  fetchNavbarContentFromSanity().then((navbarContent) => {
    if (navbarContent) cmsNavbar.value = navbarContent
    if (navbarContent?.logoSvgUrl) {
      logoSrc.value = navbarContent.logoSvgUrl
    }
  })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
})
</script>

<style scoped>
.nav-fade-enter-active,
.nav-fade-leave-active {
  transition: opacity 0.2s ease;
}

.nav-fade-enter-from,
.nav-fade-leave-to {
  opacity: 0;
}
.nav-link { padding-block: 1rem; border-bottom: 1px solid transparent; }
.nav-link:hover, .nav-link[aria-current="page"] { border-color: currentColor; }
header :is(a, button):focus-visible { outline: none; text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: .35em; }
header a:focus-visible :deep(.ui-button) { text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: .35em; }
header button:focus-visible { border-bottom: 2px solid currentColor; }
.brand-link { flex-shrink:0; letter-spacing:-.02em; }
.menu-book { margin-left:auto; margin-right:.3rem; padding:.35rem .6rem; font-size:.8rem; min-height:44px; display:flex; align-items:center; text-decoration:underline; text-underline-offset:.35rem; }
#mobile-navigation { padding-bottom:env(safe-area-inset-bottom); box-shadow:0 2rem 3rem #21191228; }
@media(min-width:1280px) { .menu-book { display:none; } }
@media(max-width:375px) { .brand-link img { width:2rem; } .menu-book { margin-right:0; padding:.25rem; } }
@media (max-width: 359px) { .brand-link { font-size: 1rem; gap: .25rem; } }
</style>
