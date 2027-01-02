<template>
  <article class="bg-[#FAF7F1] text-(--color-darkbrown)">
    <header class="bg-(--color-darkbrown) pb-16 pt-36 text-(--color-lightbeige) sm:pb-24 sm:pt-44">
      <div class="editorial-container grid items-end gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,.8fr)] lg:gap-16">
        <div>
          <p class="text-xs uppercase tracking-[.22em] text-(--color-accent-light)">{{ section('hero').eyebrow }}</p>
          <h1 class="mt-6 max-w-4xl font-display text-4xl leading-[1.12] sm:text-5xl lg:text-6xl xl:text-7xl">Custom jewellery in Sri Lanka.</h1>
          <p class="mt-7 max-w-2xl text-lg leading-relaxed text-[#E6D8C6]">Commission a silver band, a pair of wedding rings or an engagement ring with a gemstone. Ask our Negombo jewellers about a Ceylon sapphire, delivery in Sri Lanka or shipping abroad.</p>
          <div class="mt-8 flex flex-wrap gap-3">
            <a href="#enquire" class="ui-button ui-button-solid min-h-12 px-6 uppercase tracking-[.1em]">Request a quote</a>
            <a href="/studio/" class="ui-button ui-button-light min-h-12 px-6 uppercase tracking-[.1em]">Design my ring</a>
          </div>
        </div>
        <div class="border-l border-[#9A8264] pl-6 text-sm leading-relaxed text-[#E6D8C6]">
          <CmsRichText :blocks="section('hero').body?.slice(1)"/>
          <a :href="section('hero').links?.[2]?.href || links.googleMapsUrl" target="_blank" rel="noopener noreferrer"
             class="mt-5 inline-flex items-center gap-2 underline underline-offset-4">
            {{ section('hero').links?.[2]?.label?.replace(/\s*↗[\uFE0E\uFE0F]?$/, '') || 'Reviews and directions' }}
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M3 13 13 3M4 3h9v9"/></svg>
          </a>
        </div>
      </div>
    </header>

    <section class="editorial-container py-16 sm:py-24" aria-labelledby="choose-heading">
      <p class="text-xs uppercase tracking-[.18em] text-(--color-mutedbrown)">{{ section('choose').eyebrow }}</p>
      <h2 id="choose-heading" class="mt-4 font-display text-3xl leading-tight sm:text-4xl lg:text-5xl">{{ section('choose').heading }}</h2>
      <div class="mt-10 grid gap-6 lg:grid-cols-3">
        <article v-for="index in 3" :key="index" class="min-w-0 border border-(--color-border) bg-white p-6 sm:p-8 lg:p-6 xl:p-8">
          <span class="font-display text-3xl italic text-[#A17B4D]">0{{ index }}</span>
          <h3 class="mt-4 font-display text-2xl">{{ section('question'+index).heading }}</h3>
          <CmsRichText :blocks="section('question'+index).body" class="mt-4 leading-relaxed text-(--color-mutedbrown)"/>
        </article>
      </div>
    </section>

    <section class="bg-(--color-panel) py-16 sm:py-20" aria-labelledby="ways-heading">
      <div class="editorial-container grid gap-10 lg:grid-cols-2 lg:gap-16 xl:gap-20">
        <div>
          <p class="text-xs uppercase tracking-[.18em] text-(--color-mutedbrown)">{{ section('ways').eyebrow }}</p>
          <h2 id="ways-heading" class="mt-4 font-display text-3xl leading-tight sm:text-4xl lg:text-5xl">{{ section('ways').heading }}</h2>
          <img src="/uploads/sawing-silver-ring-negombo.jpeg" width="941" height="1672" loading="lazy" decoding="async"
            class="mt-7 h-56 w-full object-cover object-[center_78%] sm:h-72"
            alt="Cutting the join of a silver band with a jeweller’s saw in Negombo">
        </div>
        <div class="space-y-7 leading-relaxed text-(--color-mutedbrown)">
          <div v-for="index in 2" :key="index">
            <h3 class="font-display text-2xl text-(--color-darkbrown)">{{ section('way'+index).heading }}</h3>
            <CmsRichText :blocks="section('way'+index).body" class="mt-2"/>
          </div>
          <nav aria-label="Workshop or custom order" class="flex flex-wrap gap-x-6 gap-y-3 text-sm text-(--color-action)">
            <WorkshopLink v-for="link in section('ways').links" :key="link.href" :to="pageLink(link.href)" class="border-b border-[#8E6A42] pb-1">{{ link.label }}</WorkshopLink>
            <a href="#enquire" class="border-b border-[#8E6A42] pb-1">Ask about a custom order</a>
          </nav>
        </div>
      </div>
    </section>

    <section class="editorial-container grid gap-10 py-16 sm:py-24 lg:grid-cols-2 lg:gap-16 xl:gap-20" aria-label="Custom jewellery enquiry">
      <div class="text-(--color-mutedbrown)">
        <p class="text-xs uppercase tracking-[.18em]">Your commission</p>
        <h2 class="mt-4 font-display text-3xl leading-tight text-(--color-darkbrown) sm:text-4xl lg:text-5xl">A sketch or a few words.</h2>
        <p class="mt-6">Tell us what you’d like to wear, the metal or stone you have in mind and any budget or deadline. We review other pieces, such as pendants and earrings, individually.</p>
        <p class="mt-5">To include an editable model, <RouterLink to="/design-a-ring/" class="underline underline-offset-4">design a ring online</RouterLink> and choose “Make it for me” in Design Studio. You can decide whether to attach it here.</p>
        <h3 class="mt-8 font-display text-2xl text-(--color-darkbrown)">Can you deliver in Sri Lanka or internationally?</h3>
        <p class="mt-3">We welcome delivery enquiries within Sri Lanka and overseas. Choose “Ask about delivery” and enter your city and country. We’ll check your destination, cost and timing before you decide. You can also request collection in Negombo.</p>
        <div class="mt-6 flex flex-wrap gap-x-7 gap-y-3 text-sm text-(--color-action)">
          <a v-if="links.whatsappUrl" :href="links.whatsappUrl" rel="noopener noreferrer" target="_blank" class="underline underline-offset-4">Ask on WhatsApp</a>
          <a href="mailto:theringexperience@gmail.com" class="underline underline-offset-4">Email the workshop</a>
        </div>
      </div>
      <CommissionForm class="max-lg:order-first" />
    </section>

    <section class="editorial-container border-t border-(--color-border) py-16 sm:py-24" aria-labelledby="questions-heading">
      <p class="text-xs uppercase tracking-[.18em] text-(--color-mutedbrown)">{{ section('questions').eyebrow }}</p>
      <h2 id="questions-heading" class="mt-4 font-display text-3xl leading-tight sm:text-4xl lg:text-5xl">{{ section('questions').heading || 'Before you choose a stone or ring.' }}</h2>
      <div class="mt-10 grid gap-x-10 gap-y-8 md:grid-cols-2 lg:gap-x-16 lg:gap-y-12">
        <div v-for="item in questions" :key="item.key" class="border-t border-(--color-border) pt-5">
          <h3 class="font-display text-2xl">{{ item.heading }}</h3>
          <CmsRichText :blocks="item.body" class="mt-3 leading-relaxed text-(--color-mutedbrown)"/>
        </div>
      </div>
      <div class="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-sm text-(--color-action)">
        <WorkshopLink v-for="link in section('questions').links" :key="link.href" :to="pageLink(link.href)" class="underline underline-offset-4">{{ link.label }}</WorkshopLink>
      </div>
    </section>
    <section class="bg-(--color-darkbrown) px-5 py-16 text-center text-(--color-lightbeige) sm:px-8 lg:px-12">
      <h2 class="font-display text-3xl leading-tight sm:text-4xl lg:text-5xl">{{ section('section1').heading }}</h2>
      <CmsRichText :blocks="section('section1').body" class="mx-auto mt-5 max-w-xl leading-relaxed text-[#E6D8C6]"/>
      <div class="mt-7 flex flex-wrap justify-center gap-3">
        <a href="#enquire" class="ui-button ui-button-solid min-h-12 px-7">Request a quote</a>
        <RouterLink to="/ouroffers/" class="ui-button ui-button-light min-h-12 px-7">Compare ring-making workshops</RouterLink>
        <RouterLink to="/bookexperience/" class="ui-button ui-button-light min-h-12 px-7">Book a workshop</RouterLink>
      </div>
    </section>
  </article>
</template>

<script setup>
import { computed } from 'vue'
import { pageLink } from '../utils/pageLinks.js'
import CmsRichText from '../components/CmsRichText.vue'
import WorkshopLink from '../components/WorkshopLink.vue'
import CommissionForm from '../components/CommissionForm.vue'
import { useEditorialPage } from '../composables/useEditorialPage.js'
import { useBusinessLinks } from '../composables/useBusinessLinks.js'

const links = useBusinessLinks()
const { page, section } = useEditorialPage('/custom-jewellery-sri-lanka')
const questions = computed(() => page.value?.sections?.filter(s => /^questions\d+$/.test(s.key)) ?? [])
</script>
