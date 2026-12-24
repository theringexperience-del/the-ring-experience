<template>
  <article class="bg-[#FAF7F1] text-(--color-darkbrown)">
    <header class="bg-(--color-darkbrown) pb-14 pt-36 text-[#FAF7F1] sm:pb-20 sm:pt-44">
      <div class="editorial-container">
        <p class="text-xs uppercase tracking-[.2em] text-(--color-accent-light)">{{ section('hero').eyebrow }}</p>
        <h1 class="mt-5 max-w-4xl font-display text-5xl leading-[1.05] sm:text-6xl lg:text-7xl">{{ section('hero').heading }}</h1>
        <CmsRichText :blocks="section('hero').body" class="mt-6 max-w-2xl text-lg leading-relaxed text-[#E9E1D4]"/>
        <div class="mt-8 flex flex-wrap gap-3">
          <a href="#half-day" class="ui-button ui-button-solid min-h-12 px-6">Half-day routes</a>
          <a v-for="link in section('hero').links" :key="link.href" :href="pageLink(link.href)" class="ui-button ui-button-light min-h-12 px-6">{{ link.label }}</a>
        </div>
      </div>
    </header>
    <div class="editorial-container py-16 sm:py-20">
      <CmsRichText :blocks="section('introduction').body" class="max-w-3xl text-lg leading-relaxed text-(--color-mutedbrown)"/>
      <section id="half-day" aria-labelledby="choose-negombo" class="mt-10 scroll-mt-24">
        <h2 id="choose-negombo" class="font-display text-3xl sm:text-4xl">Half a day in Negombo</h2>
        <div class="mt-6 grid gap-8 leading-relaxed text-(--color-mutedbrown) md:grid-cols-2 lg:gap-16">
          <div class="border-t border-(--color-border) pt-5">
            <h3 class="font-display text-2xl text-(--color-darkbrown)">Morning in the old town</h3>
            <p class="mt-3">Ask for the main fish market by the old Dutch Fort. Negombo has another market across the lagoon bridge, so naming the fort helps if you take a tuk-tuk. Go early to see the day’s catch and keep the traders’ paths clear.</p>
            <p class="mt-3">Head to St. Mary’s Church on Grand Street. If it’s open and there’s no service, look up at the painted ceiling. Finish with lunch in town and ask which fish is in the curry that day.</p>
          </div>
          <div class="border-t border-(--color-border) pt-5">
            <h3 class="font-display text-2xl text-(--color-darkbrown)">Afternoon by the beach</h3>
            <p class="mt-3">Start indoors at our studio on Porutota Road. Allow about 1½–2 hours to shape and polish a silver band in The Essential, or around three hours to choose a stone and make a ring in Signature Gem Discovery.</p>
            <p class="mt-3">Planning around sunset? Tell us when you need to leave before reserving your session. Head to Negombo Beach Park afterwards for a walk, then stay by the coast for dinner.</p>
            <a href="/ouroffers/" class="mt-3 inline-flex min-h-11 items-center text-(--color-action) underline underline-offset-4">Compare workshop prices and inclusions</a>
          </div>
        </div>
      </section>
      <section id="plan" class="scroll-mt-24 mt-12 grid gap-8 bg-(--color-panel) p-6 sm:p-10 lg:grid-cols-[1fr_1.2fr]" aria-labelledby="plan-title">
        <div>
          <h2 id="plan-title" class="font-display text-4xl leading-tight">{{ section('plan').eyebrow || section('plan').heading }}</h2>
          <p class="mt-4 leading-relaxed text-(--color-mutedbrown)">Start by the fort and have lunch in town. Then head north to Porutota Road for an afternoon at the workbench and a sunset walk at Negombo Beach Park. You’ll only need to travel between the two areas once.</p>
          <CmsRichText :blocks="section('plan').body" class="mt-3 leading-relaxed text-(--color-mutedbrown)"/>
        </div>
        <ol class="space-y-5 text-(--color-mutedbrown)">
          <li v-for="step in steps" :key="step.key">
            <strong class="block text-(--color-darkbrown)">{{ step.heading }}</strong>
            <CmsRichText :blocks="step.body"/>
          </li>
        </ol>
        <div class="border-t border-(--color-border) pt-5 lg:col-span-2">
          <h3 class="font-display text-2xl">Prefer a morning on Negombo Lagoon?</h3>
          <p class="mt-2 max-w-3xl leading-relaxed text-(--color-mutedbrown)">Swap the old town for a boat trip. If you’re hoping to spot herons or egrets, ask whether the route takes you past the mangroves. Confirm the departure point, return time and total price with the operator before booking an afternoon activity.</p>
        </div>
      </section>
      <div class="mt-14 grid gap-x-8 gap-y-12 md:grid-cols-2 lg:gap-x-16"><section v-for="(idea,index) in ideas" :key="idea.key" class="border-t border-(--color-border) pt-5"><p class="text-xs tracking-[.2em] text-(--color-action)">0{{ index + 1 }} / NEGOMBO</p><h2 class="mt-3 font-display text-3xl leading-tight sm:text-4xl">{{ idea.heading }}</h2><CmsRichText :blocks="idea.body" class="mt-4 leading-relaxed text-(--color-mutedbrown)"/><a v-for="link in idea.links" :key="link.href" :href="pageLink(link.href)" class="mt-4 inline-flex min-h-11 items-center border-b border-[#9D7A4B] text-sm text-(--color-action)">{{ link.label }} <span class="ml-4" aria-hidden="true">&rarr;</span></a></section></div>
      <section aria-labelledby="negombo-trip-guides" class="mt-16 border-t border-(--color-border) pt-8">
        <h2 id="negombo-trip-guides" class="font-display text-3xl">Stopovers and days out for two</h2>
        <div class="mt-6 grid gap-4 sm:grid-cols-2">
          <a href="/things-to-do-near-colombo-airport/" class="block border border-(--color-border) bg-(--color-panel) p-5 hover:border-(--color-action)">
            <h3 class="font-display text-2xl">Near Colombo Airport</h3><p class="mt-2 text-sm leading-relaxed text-(--color-mutedbrown)">Ideas for an airport stopover, half-day or overnight stay, with practical time buffers.</p><span class="mt-4 inline-block text-sm text-(--color-action)">Read airport guide →</span>
          </a>
          <a href="/things-to-do-in-negombo-for-couples/" class="block border border-(--color-border) bg-(--color-panel) p-5 hover:border-(--color-action)">
            <h3 class="font-display text-2xl">Negombo for couples</h3><p class="mt-2 text-sm leading-relaxed text-(--color-mutedbrown)">A relaxed day with a shared ring-making experience, the coast and local food.</p><span class="mt-4 inline-block text-sm text-(--color-action)">Read couples guide →</span>
          </a>
        </div>
      </section>
      <section class="mt-20 max-w-4xl space-y-8" aria-labelledby="questions-title"><h2 id="questions-title" class="font-display text-4xl">{{ section('questions').heading }}</h2><div v-for="item in questions" :key="item.key"><h3 class="font-display text-2xl">{{ item.heading }}</h3><CmsRichText :blocks="item.body" class="mt-2 leading-relaxed text-(--color-mutedbrown)"/></div></section>
      <aside class="mt-20 border-t border-(--color-border) pt-8"><h2 class="font-display text-3xl">{{ section('closing').heading }}</h2><CmsRichText :blocks="section('closing').body?.slice(0,1)" class="mt-3 max-w-2xl text-(--color-mutedbrown)"/><a v-for="link in section('closing').links?.filter(link => pageLink(link.href) === '/bookexperience/')" :key="link.href" :href="pageLink(link.href)" class="mt-6 inline-flex min-h-12 items-center bg-[#754F28] px-6 text-sm uppercase tracking-wide text-white hover:bg-[#5B3D1F]">{{ link.label }}</a><CmsRichText :blocks="section('closing').body?.slice(1)" class="mt-7 text-sm text-(--color-mutedbrown)"/></aside>
    </div>
  </article>
</template>
<script setup>
import { computed } from 'vue';
import CmsRichText from '../components/CmsRichText.vue';
import { useEditorialPage } from '../composables/useEditorialPage.js';
const { page, section } = useEditorialPage('/things-to-do-in-negombo');
import { pageLink } from '../utils/pageLinks.js';
const matching = pattern => computed(() => page.value?.sections?.filter(section => pattern.test(section.key)) ?? []);
const ideas = matching(/^ideas\d+$/), steps = matching(/^planStep\d+$/), questions = matching(/^question\d+$/);
</script>
