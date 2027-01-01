<template>
  <footer class="relative mt-0 overflow-hidden bg-[#171210] text-(--color-lightbeige)">
    <div class="pointer-events-none absolute inset-0 opacity-40">
      <div
        class="absolute -top-20 -left-12 h-52 w-52 rounded-full"
        style="background: color-mix(in srgb, var(--color-noisette) 35%, transparent); filter: blur(36px);"
      ></div>
      <div
        class="absolute -right-14 bottom-0 h-56 w-56 rounded-full"
        style="background: color-mix(in srgb, var(--color-lightbeige) 24%, transparent); filter: blur(36px);"
      ></div>
    </div>

    <div class="relative mx-auto w-11/12 py-16 sm:w-10/12 sm:py-16">
      <div class="flex flex-col gap-10 sm:gap-10">
        <div class="max-w-2xl">
          <p class="text-xs tracking-[0.2em] uppercase text-[#CFC7BB]">{{ footerData.subtitle }}</p>
          <h2 class="mt-4 font-display text-4xl leading-tight sm:text-5xl">{{ footerData.title }}</h2>
          <p class="mt-5 max-w-xl text-sm text-[#E6DDD1]/85 sm:text-base">
            {{ footerData.text }}
          </p>
        </div>

        <nav aria-label="Explore the studio" class="flex flex-wrap gap-x-7 gap-y-4 border-t border-white/15 pt-6 text-sm text-(--color-accent-light)">
          <WorkshopLink v-for="link in studioLinks" :key="link.to" :to="link.to">{{ link.label }}</WorkshopLink>
        </nav>
        <nav aria-label="Negombo travel guides" class="flex flex-wrap gap-x-6 gap-y-3 border-t border-white/15 pt-6 text-sm text-[#E6DDD1]">
          <RouterLink to="/things-to-do-in-negombo/">Things to do in Negombo</RouterLink>
          <RouterLink to="/things-to-do-near-colombo-airport/">Near Colombo Airport</RouterLink>
          <RouterLink to="/things-to-do-in-negombo-for-couples/">Negombo for couples</RouterLink>
          <RouterLink to="/ring-making-guide/">How to make a ring</RouterLink>
        </nav>
        <Credits :footer-data="footerData" />
      </div>
    </div>
  </footer>
</template>

<script setup>
import WorkshopLink from './WorkshopLink.vue'
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { pageLink } from '../utils/pageLinks.js'
import Credits from './Credits.vue'
import { fetchFooterContentFromSanity, initialContent } from '../utils/sanity'

const defaultFooterData = {
  subtitle: '',
  title: '',
  text: '',
  phone: '',
  phoneLabel: '',
  email: '',
}

const footerData = ref(initialContent('FOOTER_QUERY') ?? defaultFooterData)

// Travel links already have their own row below the studio navigation.
const guidePaths = new Set(['/things-to-do-in-negombo/', '/things-to-do-near-colombo-airport/', '/things-to-do-in-negombo-for-couples/', '/ring-making-guide/'])
const studioLinks = computed(() => (footerData.value.studioLinks ?? [])
  .map(link => ({ ...link, to: pageLink(link.to) }))
  .filter(link => !guidePaths.has(link.to)))

onMounted(async () => {
  const sanityFooter = await fetchFooterContentFromSanity()
  if (sanityFooter) {
    footerData.value = {
      ...defaultFooterData,
      ...sanityFooter,
    }
  }
})
</script>
