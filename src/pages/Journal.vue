<template>
  <div class="bg-[#FAF7F1] text-(--color-darkbrown)">
    <header class="bg-(--color-panel) pb-16 pt-36 sm:pb-20 sm:pt-44">
      <div class="editorial-container">
        <p class="text-xs tracking-[.22em] uppercase text-[#7A603F]">{{ section('hero').eyebrow }}</p>
        <h1 class="mt-5 max-w-4xl font-display text-4xl leading-tight sm:text-5xl lg:text-6xl xl:text-7xl">{{ section('hero').heading }}</h1>
        <CmsRichText :blocks="section('hero').body" class="mt-6 max-w-2xl text-lg leading-relaxed text-(--color-mutedbrown)"/>
      </div>
    </header>
    <div class="editorial-container pt-10">
      <label for="journal-search" class="block text-sm text-(--color-mutedbrown)">Find a jewellery question</label>
      <input id="journal-search" v-model.trim="search" type="search" placeholder="Try silver, wedding rings, gemstones or Negombo" class="border border-(--color-border) bg-white text-(--color-darkbrown) rounded-sm mt-3 min-h-12 w-full max-w-2xl px-4 py-3" />
      <p class="mt-3 text-sm text-(--color-mutedbrown)" role="status">{{ filteredPosts.length }} {{ filteredPosts.length === 1 ? 'guide' : 'guides' }} found</p>
      <p v-if="!filteredPosts.length" class="mt-4">Try another topic, or <RouterLink to="/faq/" class="underline">browse workshop FAQs</RouterLink>.</p>
    </div>
    <section aria-label="Articles" class="editorial-container grid gap-6 py-12 sm:grid-cols-1 md:grid-cols-2 xl:grid-cols-3 sm:py-16 lg:gap-8 lg:py-20">
      <article v-for="(post, index) in filteredPosts" :key="post.slug" class="flex min-w-0 flex-col border border-(--color-border) bg-white p-6 sm:p-8">
        <RouterLink v-if="post.cover" :to="post.path" class="mb-5 block overflow-hidden rounded-sm">
          <img :src="post.cover.src" :alt="post.cover.alt" width="1126" height="706" loading="lazy" decoding="async" class="block aspect-[8/5] w-full object-cover" />
        </RouterLink>
        <p class="text-xs tracking-[.16em] uppercase text-[#8A6844]">{{ String(index + 1).padStart(2, '0') }} · {{ post.category }}</p>
        <h2 class="mt-7 font-display text-2xl leading-tight sm:text-3xl"><RouterLink :to="post.path || `/journal/${post.slug}/`" class="hover:underline">{{ post.title }}</RouterLink></h2>
        <p class="mt-5 grow leading-relaxed text-(--color-mutedbrown)">{{ post.description }}</p>
        <RouterLink :to="post.path || `/journal/${post.slug}/`" class="mt-8 border-t border-(--color-border) pt-5 text-sm font-medium text-(--color-action)">{{ post.path ? 'Read the 8-step guide' : 'Read article' }} <span aria-hidden="true">↗</span></RouterLink>
      </article>
    </section>
    <div class="editorial-container pb-20"><RouterLink to="/ouroffers/" class="ui-button ui-button-outline inline-flex px-6 py-3">Explore workshops</RouterLink></div>
  </div>
</template>

<script setup>
import CmsRichText from '../components/CmsRichText.vue';
import { useEditorialPage } from '../composables/useEditorialPage.js';
const { section } = useEditorialPage('/journal');
import { ref, computed } from 'vue';
import { RouterLink } from 'vue-router';
import { journalPosts, loadJournal } from '../content/journal.js';
loadJournal();
const search = ref('');
// Feature the approved guide in the Journal without publishing a second copy.
const ringMakingGuide = {
  slug: 'ring-making-guide',
  path: '/ring-making-guide/',
  title: 'How to Make a Sterling Silver Ring: 8 Steps at Our Negombo Studio',
  category: 'Ring making',
  description: 'Follow a strip of sterling silver from the first hammer taps to the final polish, with photos from our Negombo workshop.',
  sections: [],
  cover: {
    src: '/ring-guide/hammer-mandrel.webp',
    alt: 'Hands shaping a silver band with a hammer and steel ring mandrel',
  },
};
const filteredPosts = computed(() => {
  const words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
  return [ringMakingGuide, ...journalPosts.value.filter(post => post.slug !== ringMakingGuide.slug)].filter(post => {
    const text = `${post.title} ${post.description} ${post.category} ${post.sections.map(section => section.heading).join(' ')}`.toLowerCase();
    return words.every(word => text.includes(word));
  });
});
</script>
