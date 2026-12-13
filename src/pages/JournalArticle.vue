<template>
  <article v-if="post" class="bg-[#FAF7F1] text-(--color-darkbrown)">
    <header class="bg-(--color-panel) pb-16 pt-36 sm:pb-20 sm:pt-44">
      <div class="editorial-container">
        <RouterLink to="/journal" class="text-xs uppercase tracking-[.18em] text-(--color-mutedbrown) hover:underline">← The Journal</RouterLink>
        <p class="mt-8 text-xs tracking-[.18em] uppercase text-(--color-mutedbrown)">{{ post.category }} · {{ post.readingTime }}</p>
        <p class="mt-4 text-sm text-(--color-mutedbrown)">By The Ring Experience · Published {{ publishedDate }}</p>
        <h1 class="mt-5 max-w-5xl font-display text-4xl leading-[1.12] sm:text-5xl lg:text-6xl xl:text-7xl">{{ post.title }}</h1>
        <p class="mt-8 max-w-3xl text-lg leading-relaxed text-(--color-mutedbrown)">{{ post.intro }}</p>
      </div>
    </header>
    <div class="editorial-container grid gap-12 py-12 sm:py-16 xl:grid-cols-[minmax(0,1fr)_17rem] xl:gap-16 lg:py-20">
      <div class="min-w-0 max-w-[68ch]">
        <section v-if="route.params.slug === 'make-your-own-wedding-rings-sri-lanka'" class="mb-10 border border-(--color-border) bg-(--color-panel) p-5 sm:p-8"><h2 class="font-display text-3xl">Make your wedding rings together</h2><p class="mt-3 leading-relaxed">Design meaningful bands with a local jeweller in our private Negombo studio, or request a custom quotation for your pair. Ask about gold, silver and engraving before committing.</p><RouterLink to="/wedding-rings-sri-lanka" class="ui-button ui-button-solid mt-5 inline-flex min-h-12 items-center px-5">Plan our wedding rings</RouterLink><div class="mt-4 grid gap-3 text-sm"><RouterLink to="/ouroffers" class="underline">Compare workshops</RouterLink><RouterLink to="/design-your-ring/" class="underline">Design your wedding bands</RouterLink><RouterLink :to="{path:'/bookexperience',query:{type:'custom'}}" class="underline">Request a gold wedding ring quote</RouterLink></div></section>
        <section v-if="route.params.slug === 'creative-things-to-do-in-sri-lanka'" class="mb-10 border border-(--color-border) bg-(--color-panel) p-5"><h2 class="font-display text-3xl">Make your own silver ring in Negombo</h2><p class="mt-3">A guided, beginner-friendly activity to take home a personal keepsake.</p><RouterLink to="/ouroffers" class="ui-button ui-button-solid mt-4 inline-flex min-h-12 items-center px-5">Compare workshops</RouterLink><RouterLink to="/things-to-do-in-negombo/" class="mt-4 block underline">Plan your day in Negombo</RouterLink></section>
        <section v-for="section in post.sections" :key="section.heading" class="mb-12 border-b border-(--color-border) pb-12 last:border-b-0">
          <h2 class="font-display text-3xl leading-tight sm:text-4xl">{{ section.heading }}</h2>
          <p v-for="paragraph in section.paragraphs" :key="paragraph" class="mt-6 text-[1.06rem] leading-[1.85] text-(--color-mutedbrown)">{{ paragraph }}</p>
          <a v-if="section.source" :href="section.source.href" target="_blank" rel="noopener noreferrer" class="mt-5 inline-block text-sm text-(--color-action) underline underline-offset-4">Source: {{ section.source.label }}</a>
        </section>
        <div class="bg-(--color-panel) p-6 sm:p-8 lg:p-10"><p class="text-xs uppercase tracking-[.18em] text-(--color-mutedbrown)">{{ section('closing').eyebrow }}</p><h2 class="mt-4 font-display text-3xl">{{ section('closing').heading }}</h2><CmsRichText :blocks="section('closing').body" class="mt-4 leading-relaxed text-(--color-mutedbrown)"/><RouterLink v-for="link in section('closing').links" :key="link.href" :to="link.href" class="ui-button ui-button-solid mt-7 inline-flex px-6 py-3">{{ link.label }}</RouterLink></div>
      </div>
      <aside class="min-w-0 xl:sticky xl:top-28 xl:self-start">
        <p class="border-t border-(--color-border) pt-5 text-xs uppercase tracking-[.18em] text-(--color-mutedbrown)">{{ section('related').eyebrow || section('related').body?.[0]?.children?.[0]?.text }}</p>
        <ul class="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-1"><li v-for="related in relatedPosts" :key="related.slug"><RouterLink :to="`/journal/${related.slug}`" class="font-display text-xl leading-snug hover:underline">{{ related.title }}</RouterLink></li></ul>
        <RouterLink v-for="link in section('related').links" :key="link.href" :to="link.href" class="mt-8 inline-block text-sm text-(--color-action) underline underline-offset-4">{{ link.label }}</RouterLink>
      </aside>
    </div>
  </article>
  <div v-else class="mx-auto max-w-4xl px-5 sm:px-8 lg:px-12 pb-28 pt-40"><h1 class="font-display text-5xl">Article not found</h1><RouterLink to="/journal" class="mt-6 inline-block underline">Browse the journal</RouterLink></div>
</template>

<script setup>
import CmsRichText from '../components/CmsRichText.vue';
import { useEditorialPage } from '../composables/useEditorialPage.js';
const { section } = useEditorialPage('/journal/:slug');
import { computed } from 'vue';
import { useRoute, RouterLink } from 'vue-router';
import { getJournalPost, loadJournal } from '../content/journal.js';

loadJournal();
const route = useRoute();
const post = computed(() => getJournalPost(route.params.slug));
const publishedDate = computed(() => post.value ? new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Colombo' }).format(new Date(post.value.published + 'T12:00:00+05:30')) : '');
const relatedPosts = computed(() => (post.value?.related ?? []).map(getJournalPost).filter(Boolean));
</script>
