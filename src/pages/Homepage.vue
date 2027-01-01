<template>
    <div ref="homepageRoot" class="relative isolate w-full overflow-hidden">
        <section id="hero" class="home-hero">
            <img :key="heroPhoto.image" :src="toWebImage(heroPhoto.image)" :alt="heroPhoto.alt" @error="useClientImage($event, heroPhoto.fallback)"
                width="934" height="1685" fetchpriority="high" decoding="async" class="hero-photo" :style="{objectPosition: heroPhoto.position}">
            <div class="hero-shade"></div>
            <div class="hero-copy atelier-wrap">
                <p class="hero-label">{{ heroContent.eyebrow }}</p>
                <h1 class="hero-heading">Make Your Own Ring in Negombo, Sri Lanka</h1>
                <p class="hero-description">{{ heroContent.subheadline }}</p>
                <div class="hero-actions">
                    <a :href="DESIGN_STUDIO_URL" target="_blank" rel="noopener noreferrer" class="ui-button hero-design">
                        <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">
                            <path d="m7.5 5 2-2.5h5L16.5 5 12 9.5zM7.5 5h9"/>
                            <circle cx="12" cy="14.5" r="7"/>
                        </svg>
                        Design Ring
                    </a>
                    <RouterLink to="/ouroffers/" class="ui-button ui-button-light hero-secondary">Explore Packages</RouterLink>
                </div>
            </div>
            <div class="hero-base atelier-wrap">
                <a href="#theExperience">{{ heroContent.scrollLabel }} <span aria-hidden="true">↓</span></a>
                <div class="hero-selector" role="group" aria-label="Workshop photography">
                    <span aria-hidden="true">0{{ photo + 1 }} / 0{{ heroPhotos.length }}</span>
                    <button v-for="(shot, idx) in heroPhotos" :key="idx" type="button" :aria-pressed="photo === idx"
                        :aria-label="'Show ' + shot.alt" @click="photo = idx"></button>
                </div>
            </div>
        </section>
        <section v-if="packagesPreviewContent.enabled !== false" id="packages" class="atelier-wrap workshop-preview">
            <div class="preview-head">
                <div>
                    <p class="atelier-label">{{ packagesPreviewContent.eyebrow }}</p>
                    <h2 class="atelier-title mt-2">{{ packagesPreviewContent.heading }}</h2>
                </div>
                <RouterLink to="/ouroffers/#compare" class="atelier-text-link">Compare packages →</RouterLink>
            </div>
            <div class="preview-grid">
                <RouterLink v-for="pkg in homepagePackages" :key="pkg.key || pkg.name"
                    :to="{ path:'/ouroffers/', query:{tier:pkg.key} }" class="workshop-card">
                    <img v-if="pkg.designs.length" :src="pkg.designs[0].image" :alt="pkg.designs[0].name + ' ring, 3D preview'" width="600" height="450" loading="lazy" decoding="async">
                    <div>
                        <h3>{{ pkg.name }}</h3>
                        <p>{{ pricePerPerson(pkg) ? formatLkr(pricePerPerson(pkg)) + ' per person' : pkg.tag }}</p>
                        <p class="workshop-duration">{{ duration(pkg) }}</p>
                        <p class="preview-description">{{ pkg.summary || pkg.fullDescription }}</p>
                        <span class="preview-link">{{ pkg.designs.length ? 'Explore ' + pkg.designs.length + ' designs' : 'Explore package' }} →</span>
                    </div>
                </RouterLink>
            </div>
            <div class="preview-foot">
                <p>{{ packagesPreviewContent.description }}</p>
                <RouterLink :to="pageLink(packagesPreviewContent.ctaLink)" class="ui-button ui-button-solid min-h-12 px-6">{{ packagesPreviewContent.ctaLabel }}</RouterLink>
            </div>
        </section>

        <section id="aMoment" class="w-full bg-(--color-panel) py-12 sm:py-20">
            <div class="mx-auto grid w-11/12 items-center gap-8 sm:w-10/12 lg:grid-cols-2 lg:gap-16">
                <figure class="relative overflow-hidden"><img @error="useClientImage($event, fallbackHomepage.hero.image)" :src="toWebImage(heroContent.image)" :alt="heroContent.imageAlt" width="934" height="1685" loading="lazy" decoding="async" class="moment-photo w-full object-cover"><figcaption class="absolute bottom-4 left-4 bg-(--color-lightbeige)/95 px-4 py-3 font-display text-lg italic text-(--color-mutedbrown) sm:bottom-7 sm:left-7">{{ cmsHomepageContent.aMoment?.caption }}</figcaption></figure>
                <div class="max-w-lg"><p class="text-xs uppercase tracking-[.2em] text-(--color-mutedbrown)">{{ cmsHomepageContent.aMoment?.eyebrow }}</p><h2 class="mt-4 font-display whitespace-pre-line text-4xl leading-tight text-(--color-darkbrown) sm:text-6xl">{{ cmsHomepageContent.aMoment?.title }}</h2><p class="mt-5 max-w-sm text-base leading-relaxed text-(--color-mutedbrown)">{{ cmsHomepageContent.aMoment?.paragraphOne }}</p><div class="mt-7 flex flex-wrap gap-x-7 gap-y-2"><WorkshopLink v-for="link in cmsHomepageContent.aMoment?.links" :key="link.href" :to="pageLink(link.href)" class="craft-link inline-flex min-h-11 items-center gap-6 border-b border-[#9D7A4B] text-sm text-(--color-action)">{{ link.label }} <span aria-hidden="true">→</span></WorkshopLink></div></div>
            </div>
        </section>

        <section id="theExperience" data-reveal class="w-full py-14 sm:py-20">
            <div class="atelier-wrap">
                <div class="mx-auto mb-10 max-w-3xl text-center sm:mb-12">
                    <p class="text-xs tracking-[0.2em] text-(--color-mutedbrown) uppercase">{{ theExperienceContent.eyebrow }}</p>
                    <h2 class="mt-3 font-display text-4xl leading-tight text-(--color-brown) sm:text-5xl">
                        {{ theExperienceContent.title }}
                    </h2>
                    <p class="mx-auto mt-4 max-w-xl text-base leading-relaxed text-(--color-mutedbrown)">{{ cmsHomepageContent.theExperience?.description }}</p>
                </div>
                <div ref="experienceGrid" class="grid grid-cols-1 gap-6 sm:gap-8 md:grid-cols-3 xl:gap-9">
                    <Card v-for="(card,index) in experienceCards" :fallback-image="fallbackCardImage(card,index)" :key="card.key"
                        class="experience-card mx-auto w-full max-w-md md:max-w-none" :title="card.title" :line-one="card.lineOne || ''"
                        :line-two="card.lineTwo || ''" :image="card.image" :image-alt="card.imageAlt" />
                </div>
            </div>
        </section>

        <section id="values" class="craft-atmosphere relative isolate w-full overflow-hidden bg-[#30251B]" aria-labelledby="craft-moment-title">
            <img @error="useClientImage($event, fallbackHomepage.values.backgroundImage)" :src="toWebImage(cmsHomepageContent.values?.backgroundImage)" :alt="cmsHomepageContent.values?.imageAlt" width="986" height="1595" loading="lazy" decoding="async" class="absolute inset-0 h-full w-full object-cover">
            <div class="absolute inset-0 bg-gradient-to-t from-[#20180F]/80 via-transparent to-transparent"></div>
            <div class="absolute inset-x-0 bottom-0 mx-auto w-11/12 pb-9 text-[#FAF7F1] sm:w-10/12 sm:pb-12"><p class="text-[.65rem] uppercase tracking-[.22em]">{{ cmsHomepageContent.values?.eyebrow }}</p><h2 id="craft-moment-title" class="mt-3 font-display text-4xl sm:text-6xl">{{ cmsHomepageContent.values?.heading }}</h2></div>
        </section>

        <section id="planYourVisit" class="bg-(--color-lightbeige) px-[6%] py-16 text-(--color-darkbrown) sm:py-24" aria-labelledby="visit-heading">
            <div class="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[.9fr_1.1fr] lg:gap-20">
                <div><p class="text-xs uppercase tracking-[.2em] text-(--color-mutedbrown)">{{ section('planYourVisit').eyebrow }}</p><h2 id="visit-heading" class="mt-4 max-w-lg whitespace-pre-line font-display text-4xl leading-tight sm:text-6xl">{{ section('planYourVisit').heading?.split('\n')[0] }}<br><em>{{ section('planYourVisit').heading?.split('\n').slice(1).join(' ') }}</em></h2><CmsRichText :blocks="section('planYourVisit').body?.slice(0,1)" class="mt-5 max-w-md leading-relaxed text-(--color-mutedbrown)"/><div class="mt-7 flex flex-wrap gap-3"><a v-for="(link,index) in section('planYourVisit').links" :key="link.href" :href="pageLink(link.href)" class="inline-flex min-h-12 items-center justify-center px-6 text-sm" :class="index === 0 ? 'ui-button ui-button-solid' : 'ui-button ui-button-outline'">{{ link.label }}</a></div><CmsRichText :blocks="section('planYourVisit').body?.slice(1,2)" class="mt-4 text-xs leading-relaxed text-(--color-mutedbrown)"/></div>
                <div class="visit-panel border border-(--color-border) bg-(--color-panel) p-6 sm:p-10"><p class="text-xs uppercase tracking-[.18em] text-(--color-mutedbrown)">{{ section('visitPanel').eyebrow }}</p><ol class="mt-6 divide-y divide-(--color-border)"><li v-for="(step,index) in visitSteps" :key="step.key" class="flex gap-6 py-5 first:pt-0 last:pb-0"><span class="font-display text-3xl italic text-[#A47D4A]">0{{ index+1 }}</span><div><h3 class="font-display text-2xl">{{ step.heading }}</h3><CmsRichText :blocks="step.body" class="mt-1 text-sm leading-relaxed text-(--color-mutedbrown)"/></div></li></ol></div>
            </div>
        </section>

        <PreferredResourcesSection :reviews-url="publicLinks.googleMapsUrl" />
        <FaqPreviewSection :content="faqHomepagePreviewContent" :items="homepageFaqItems" />

        <section v-if="reviewsContent.enabled !== false" id="reviews" data-reveal
            class="w-full py-20 sm:py-24 lg:py-28">
            <div class="mx-auto w-11/12 sm:w-10/12">
                <div class="mx-auto max-w-3xl text-center">
                    <p class="text-xs tracking-[0.2em] text-(--color-mutedbrown) uppercase">{{ reviewsContent.eyebrow }}
                    </p>
                    <h2 class="mt-3 font-display text-3xl leading-tight text-(--color-brown) sm:text-5xl">{{ reviewsContent.heading }}</h2>
                    <a v-if="reviewsContent.sourceUrl && reviewsContent.sourceUrl !== publicLinks.googleMapsUrl" :href="reviewsContent.sourceUrl" target="_blank"
                        rel="noopener noreferrer"
                        class="mt-4 inline-block text-sm tracking-[0.12em] text-(--color-noisette) uppercase">
                        {{ reviewsContent.sourceLabel }}
                    </a>
                    <a :href="publicLinks.googleMapsUrl" target="_blank" rel="noopener noreferrer"
                        class="mt-4 inline-block text-sm tracking-[0.12em] text-(--color-noisette) underline underline-offset-4 uppercase">
                        Google reviews &amp; directions ↗
                    </a>
                </div>
                <div class="mx-auto mt-7 h-px w-24 bg-(--color-noisette)"></div>

                <div v-if="reviewsItems.length" class="mt-8">
                    <div v-if="useReviewSlider" class="mb-5 flex items-center justify-between">
                        <p class="text-sm text-(--color-mutedbrown)" aria-live="polite"><span class="md:hidden">{{ reviewSlideIndex + 1 }} of {{ reviewsItems.length }}</span><span class="hidden md:inline xl:hidden">Showing {{ Math.min(2, reviewsItems.length) }} of {{ reviewsItems.length }} reviews</span><span class="hidden xl:inline">Showing {{ Math.min(3, reviewsItems.length) }} of {{ reviewsItems.length }} reviews</span></p>
                        <div class="flex gap-2">
                            <button type="button" class="h-11 w-11 rounded-full border text-(--color-brown)" aria-label="Previous reviews"
                                style="border-color: color-mix(in srgb, var(--color-darkbrown) 26%, transparent);"
                                @click="prevReviewSlide">&#8592;</button>
                            <button type="button" class="h-11 w-11 rounded-full border text-(--color-brown)" aria-label="Next reviews"
                                style="border-color: color-mix(in srgb, var(--color-darkbrown) 26%, transparent);"
                                @click="nextReviewSlide">&#8594;</button>
                        </div>
                    </div>
                    <div class="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                        <article v-for="(review, index) in visibleReviews" :key="`${review.author}-${review.text}`"
                            class="border bg-white/72 p-6 sm:p-7" :class="index === 2 ? 'hidden xl:block' : index === 1 ? 'hidden md:block' : ''"
                            style="border-color: color-mix(in srgb, var(--color-darkbrown) 18%, transparent);">
                            <div class="flex items-center justify-between gap-2">
                                <p class="font-medium text-(--color-brown)">{{ review.author }}</p>
                                <span v-if="review.dateLabel"
                                    class="text-xs tracking-[0.08em] text-(--color-mutedbrown) uppercase">{{
                                    review.dateLabel }}</span>
                            </div>
                            <p class="mt-3 text-(--color-noisette)">
                                <span v-for="star in 5" :key="star" class="text-sm"
                                    :style="{ opacity: star <= review.rating ? 1 : 0.35 }">&#9733;</span>
                            </p>
                            <p class="mt-4 text-base leading-relaxed text-(--color-brown)" style="opacity: 0.9;">{{
                                review.text }}</p>
                        </article>
                    </div>
                </div>
            </div>
        </section>

        <section class="bg-(--color-lightbeige) py-12 text-(--color-brown) sm:py-16" aria-labelledby="explore-workshop-guides">
            <div class="mx-auto w-11/12 max-w-6xl sm:w-10/12">
                <p class="text-xs uppercase tracking-[.2em] text-(--color-mutedbrown)">Plan your visit</p>
                <h2 id="explore-workshop-guides" class="mt-3 font-display text-3xl sm:text-4xl">Explore the craft before you book</h2>
                <p class="mt-3 max-w-2xl text-sm leading-relaxed text-(--color-mutedbrown) sm:text-base">Planning your first class? See what you can make in a single visit, or work out the cost of two bands for your wedding.</p>
                <nav aria-label="Ring-making guides" class="mt-7 flex flex-wrap gap-x-7 gap-y-4 text-sm text-(--color-action)">
                    <RouterLink to="/journal/sri-lankan-jewellery-making-experience/" class="underline underline-offset-4">Ring-making classes for beginners</RouterLink>
                    <RouterLink to="/journal/make-your-own-wedding-rings-sri-lanka/" class="underline underline-offset-4">Make your own wedding bands</RouterLink>
                    <RouterLink to="/ring-making-guide/" class="underline underline-offset-4">How ring making works</RouterLink>
                    <RouterLink to="/gemstones/" class="underline underline-offset-4">Gemstones for your ring</RouterLink>
                    <a :href="DESIGN_STUDIO_URL" target="_blank" rel="noopener noreferrer" class="underline underline-offset-4">Design your ring in 3D</a>
                    <RouterLink to="/custom-jewellery-sri-lanka/" class="underline underline-offset-4">Custom jewellery in Sri Lanka</RouterLink>
                    <RouterLink to="/faq/" class="underline underline-offset-4">Workshop questions and answers</RouterLink>
                    <RouterLink to="/gallery/" class="underline underline-offset-4">Workshop gallery</RouterLink>
                </nav>
            </div>
        </section>

        <PageCtaSection :content="closingInvitation" />
        <SocialSection :content="cmsSocialContent" />
    </div>
</template>

<script setup>
import { clientFallbacks } from '../content/clientFallback.js';
import { useClientImage } from '../utils/contentFallback.js';
const fallbackHomepage = clientFallbacks.HOMEPAGE_QUERY;
const fallbackCardImage = (card,index) => (fallbackHomepage.experienceCards.find(item => item.key === card.key) ?? fallbackHomepage.experienceCards[index])?.image;
import CmsRichText from '../components/CmsRichText.vue';
import { useEditorialPage } from '../composables/useEditorialPage.js';
import { toWebImage } from '../utils/sanity.js';
const { page: editorialPage, section } = useEditorialPage('/');
const visitSteps = computed(() => editorialPage.value?.sections?.filter(item => /^visitStep/.test(item.key)) ?? []);
import { initialContent } from '../utils/sanity.js';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import catalog from '../content/studio-catalog.json';
import { duration } from '../utils/workshopDesigns.js';
import Card from '../components/Card.vue';
import PageCtaSection from '../components/PageCtaSection.vue';
import PreferredResourcesSection from '../components/PreferredResourcesSection.vue';
import { useBusinessLinks } from '../composables/useBusinessLinks.js';
const publicLinks = useBusinessLinks();
import { DESIGN_STUDIO_URL, pageLink } from '../utils/pageLinks.js';
import WorkshopLink from '../components/WorkshopLink.vue';
import { currentWorkshopPackages, formatLkr, pricePerPerson } from '../content/workshopPackages.js';
import { mergeWorkshopFaqs } from '../content/workshopFaqs.js';
import FaqPreviewSection from '../components/FaqPreviewSection.vue';
import SocialSection from '../components/SocialSection.vue';
import {
    fetchGooglePlaceReviews,
    fetchPageCtaContentFromSanity,
    fetchFaqPageContentFromSanity,
    fetchHomepageContentFromSanity,
    fetchOffersPageContentFromSanity,
    fetchSocialContentFromSanity
} from '../utils/sanity';

const cmsHomepageContent = ref(initialContent('HOMEPAGE_QUERY') ?? {});
const cmsPageCtaContent = ref(initialContent('PAGE_CTA_QUERY') ?? {});
const closingInvitation = computed(() => ({
    eyebrow: 'Your time at the workbench',
    heading: 'What will you make yours?',
    description: 'Send us your preferred date and ring ideas. We’ll help you choose a suitable workshop and confirm availability.',
    buttonLabel: 'Plan Your Visit',
    buttonLink: '/bookexperience',
    ...cmsPageCtaContent.value?.home,
}));
const cmsOffersContent = ref(initialContent('OFFERS_PAGE_QUERY') ?? {});

const cmsSocialContent = ref(initialContent('SOCIAL_QUERY') ?? {});
const cmsFaqContent = ref(initialContent('FAQ_PAGE_QUERY') ?? {});
const googleReviews = ref([]);
const reviewSlideIndex = ref(0);

const heroContent = computed(() => cmsHomepageContent.value?.hero ?? {});
const photo = ref(0);
const heroPhotos = computed(() => [
    { image:cmsHomepageContent.value.aMoment?.image, alt:cmsHomepageContent.value.aMoment?.imageAlt, fallback:fallbackHomepage.aMoment.image, position:'50% 54%' },
    { image:heroContent.value.image, alt:heroContent.value.imageAlt, fallback:fallbackHomepage.hero.image, position:'50% 49%' },
    { image:'/uploads/guests-take-rings-home.webp', alt:'Two workshop guests showing their handmade rings', fallback:fallbackHomepage.hero.image, position:'50% 42%' },
]);
const heroPhoto = computed(() => heroPhotos.value[photo.value]);
const theExperienceContent = computed(() => ({
    eyebrow: cmsHomepageContent.value?.theExperience?.eyebrow || 'The experience',
    title: cmsHomepageContent.value?.theExperience?.title || 'A keepsake in the making.'
}));
const experienceCards = computed(() => cmsHomepageContent.value?.experienceCards ?? []);
const packagesPreviewContent = computed(() => ({
    enabled: cmsHomepageContent.value?.packagesPreview?.enabled ?? true,
    eyebrow: cmsHomepageContent.value?.packagesPreview?.eyebrow || 'Find your workshop',
    heading: cmsHomepageContent.value?.packagesPreview?.heading || 'Made for your moment.',
    description: cmsHomepageContent.value?.packagesPreview?.description ?? '',
    ctaLabel: cmsHomepageContent.value?.packagesPreview?.ctaLabel ?? 'Discover all offers',
    ctaLink: cmsHomepageContent.value?.packagesPreview?.ctaLink ?? '/ouroffers'
}));
const homepagePackages = computed(() => (
    currentWorkshopPackages(cmsOffersContent.value?.packages).map(pkg => ({ ...pkg, designs:catalog.filter(item => item.package === pkg.key) }))
));
const faqHomepagePreviewContent = computed(() => ({
    enabled: cmsFaqContent.value?.homepageSection?.enabled ?? true,
    eyebrow: cmsFaqContent.value?.homepageSection?.eyebrow?.trim().toLowerCase() === 'preferred resources'
        ? 'Most asked' : (cmsFaqContent.value?.homepageSection?.eyebrow ?? 'Most asked'),
    heading: cmsFaqContent.value?.homepageSection?.heading ?? 'Quick answers before you book',
    description: cmsFaqContent.value?.hero?.description ?? 'Find quick answers to the questions guests ask most often before booking their ring-making experience.',
    ctaLabel: cmsFaqContent.value?.homepageSection?.ctaLabel ?? 'See all FAQs',
    ctaLink: cmsFaqContent.value?.homepageSection?.ctaLink ?? '/faq'
}));
const homepageFaqItems = computed(() => {
    const items = Array.isArray(cmsFaqContent.value?.items) ? cmsFaqContent.value.items : [];
    return mergeWorkshopFaqs(items)
        .filter((item) => item?.showOnHomepage && item?.question && item?.answer)
        .sort((a, b) => (a.homepageOrder ?? 999) - (b.homepageOrder ?? 999));
});
const reviewsContent = computed(() => ({
    enabled: cmsHomepageContent.value?.reviews?.enabled ?? true,
    eyebrow: cmsHomepageContent.value?.reviews?.eyebrow || 'Kind words',
    heading: cmsHomepageContent.value?.reviews?.heading ?? '',
    description: cmsHomepageContent.value?.reviews?.description ?? '',
    sourceLabel: cmsHomepageContent.value?.reviews?.sourceLabel ?? '',
    sourceUrl: cmsHomepageContent.value?.reviews?.sourceUrl ?? '',
    sourceType: cmsHomepageContent.value?.reviews?.sourceType ?? 'manual',
    maxItems: cmsHomepageContent.value?.reviews?.maxItems,
    items: Array.isArray(cmsHomepageContent.value?.reviews?.items) ? cmsHomepageContent.value.reviews.items : []
}));
const reviewsItems = computed(() => {
    const manualItems = Array.isArray(reviewsContent.value.items) ? reviewsContent.value.items : [];
    if (reviewsContent.value.sourceType === 'google' && googleReviews.value.length) return googleReviews.value;
    return manualItems.filter((review) => review?.text);
});
const useReviewSlider = computed(() => reviewsItems.value.length > 1);
const visibleReviews = computed(() => {
    if (!useReviewSlider.value) return reviewsItems.value;
    return Array.from({ length: Math.min(3, reviewsItems.value.length) }, (_, i) => reviewsItems.value[(reviewSlideIndex.value + i) % reviewsItems.value.length]);
});

const homepageRoot = ref(null);
const experienceGrid = ref(null);
let animationContext = null;
let mediaMatcher = null;
let reviewSliderInterval = null;
let reviewsRequestId = 0;
let animationFrameId = null;
let idleCallbackId = null;
let isDisposed = false;
let gsapLoader = null;

const loadGsap = async () => {
    if (!gsapLoader) {
        gsapLoader = Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([gsapModule, scrollTriggerModule]) => {
            const { gsap } = gsapModule;
            gsap.registerPlugin(scrollTriggerModule.ScrollTrigger);
            return gsap;
        });
    }

    return gsapLoader;
};

const nextReviewSlide = () => {
    if (!reviewsItems.value.length) return;
    reviewSlideIndex.value = (reviewSlideIndex.value + 1) % reviewsItems.value.length;
};
const prevReviewSlide = () => {
    if (!reviewsItems.value.length) return;
    reviewSlideIndex.value = (reviewSlideIndex.value - 1 + reviewsItems.value.length) % reviewsItems.value.length;
};

const clearReviewInterval = () => {
    if (reviewSliderInterval) {
        window.clearInterval(reviewSliderInterval);
        reviewSliderInterval = null;
    }
};

watch(
    () => [reviewsContent.value.sourceType, reviewsContent.value.maxItems],
    async () => {
        const requestId = ++reviewsRequestId;
        if (reviewsContent.value.sourceType !== 'google') {
            googleReviews.value = [];
            return;
        }
        const imported = await fetchGooglePlaceReviews(reviewsContent.value);
        if (requestId === reviewsRequestId) {
            googleReviews.value = Array.isArray(imported) ? imported : [];
        }
    },
    { immediate: true }
);

watch(
    () => [useReviewSlider.value, reviewsItems.value.length],
    () => {
        reviewSlideIndex.value = 0;
        clearReviewInterval();

    },
    { immediate: true }
);

const setupHomepageAnimations = async () => {
    if (!homepageRoot.value) return;
    const gsap = await loadGsap();
    if (isDisposed || !homepageRoot.value) return;

    animationContext = gsap.context(() => {
        mediaMatcher = gsap.matchMedia();
        mediaMatcher.add('(prefers-reduced-motion: reduce)', () => {
            gsap.set('[data-reveal], .experience-card, .hero-copy > *', { clearProps: 'all' });
        });
        mediaMatcher.add('(prefers-reduced-motion: no-preference)', () => {

            gsap.utils.toArray('[data-reveal]').forEach((section) => {
                gsap.from(section, {
                    y: 18,
                    duration: 0.7,
                    ease: 'power2.out',
                    overwrite: 'auto',
                    immediateRender: false,
                    scrollTrigger: {
                        trigger: section,
                        start: 'top 90%',
                        toggleActions: 'play none none none',
                        once: true
                    }
                });
            });
            if (experienceGrid.value) {
                gsap.from(experienceGrid.value.querySelectorAll('.experience-card'), {
                    y: 14,
                    duration: 0.58,
                    ease: 'power2.out',
                    stagger: 0.06,
                    overwrite: 'auto',
                    immediateRender: false,
                    scrollTrigger: {
                        trigger: experienceGrid.value,
                        start: 'top 90%',
                        toggleActions: 'play none none none',
                        once: true
                    }
                });
            }
        });
    }, homepageRoot.value);
};

const scheduleHomepageAnimations = () => {
    if (window.innerWidth < 768) return;

    const runAnimations = () => {
        animationFrameId = window.requestAnimationFrame(() => {
            setupHomepageAnimations();
        });
    };

    if ('requestIdleCallback' in window) {
        idleCallbackId = window.requestIdleCallback(runAnimations, { timeout: 400 });
        return;
    }

    idleCallbackId = window.setTimeout(runAnimations, 1);
};

onMounted(async () => {
    const [sanityHomepage, sanityOffers, sanitySocial, sanityFaq, sanityPageCta] = await Promise.all([
        fetchHomepageContentFromSanity(),
        fetchOffersPageContentFromSanity(),
        fetchSocialContentFromSanity(),
        fetchFaqPageContentFromSanity(),
        fetchPageCtaContentFromSanity()
    ]);
    cmsHomepageContent.value = sanityHomepage ?? cmsHomepageContent.value;
    cmsOffersContent.value = sanityOffers ?? cmsOffersContent.value;
    cmsSocialContent.value = sanitySocial ?? cmsSocialContent.value;
    cmsFaqContent.value = sanityFaq ?? cmsFaqContent.value;
    cmsPageCtaContent.value = sanityPageCta ?? cmsPageCtaContent.value;
    await nextTick();
    scheduleHomepageAnimations();
});

onBeforeUnmount(() => {
    isDisposed = true;
    clearReviewInterval();
    mediaMatcher?.revert();
    animationContext?.revert();
    if (animationFrameId) window.cancelAnimationFrame(animationFrameId);
    if (idleCallbackId && 'cancelIdleCallback' in window) {
        window.cancelIdleCallback(idleCallbackId);
    } else if (idleCallbackId) {
        window.clearTimeout(idleCallbackId);
    }
});
</script>

<style scoped>
.craft-link { position: relative; }
.craft-link::after { content: ''; position: absolute; inset: auto 0 -1px; height: 2px; background: currentColor; transform: scaleX(0); transform-origin: left; transition: transform .3s ease; }
.craft-link span { transition: transform .3s ease; }
.craft-link:is(:hover, :focus-visible)::after { transform: scaleX(1); }
.craft-link:is(:hover, :focus-visible) span { transform: translateX(5px); }
@media (prefers-reduced-motion: reduce) { .craft-link span { transform: none !important; } .craft-link::after { transition: none; } }
.moment-photo { aspect-ratio: 4 / 5; max-height: 37rem; object-position: center 55%; }
.craft-atmosphere { height: clamp(360px, 50vw, 580px); }
.craft-atmosphere img { object-position: center 53%; filter: saturate(.7) contrast(1.03); }
.home-hero { min-height:clamp(610px,85svh,840px); position:relative; isolation:isolate; display:flex; flex-direction:column; justify-content:center; background:#211912; color:var(--color-lightbeige); padding:8rem 0 7rem; }
.hero-photo,.hero-shade { position:absolute; inset:0 0 0 auto; height:100%; width:64%; z-index:-2; object-fit:cover; }
.hero-photo { animation:showPhoto .45s ease-out; }
@keyframes showPhoto { from {opacity:.72} to {opacity:1} }
.hero-shade { width:100%; z-index:-1; background:linear-gradient(90deg,#211912 36%,#211912c4 43%,#21191216 70%),linear-gradient(#100b06bb,transparent 21%,transparent 72%,#150f0ae0); }
.hero-label { max-width:40rem; color:#ebce9e; font-size:clamp(.62rem,1.15vw,.75rem); font-weight:500; text-transform:uppercase; letter-spacing:.18em; line-height:1.55; }
.hero-heading { font:400 clamp(3.3rem,5.25vw,5.9rem)/1.07 var(--atelier-serif); max-width:14.5ch; letter-spacing:-.042em; margin:.95rem 0 1.2rem; text-wrap:balance; }
.hero-description { max-width:min(44vw,29rem); font-size:clamp(1rem,1.23vw,1.13rem); line-height:1.6; color:#f2e6d6; }
.hero-actions { display:flex; gap:.7rem; margin-top:1.8rem; }
.hero-actions a { min-height:50px; gap:.55rem; padding:.75rem clamp(1.2rem,2.2vw,2.3rem); font-size:.8rem; letter-spacing:.085em; font-weight:500; }
.hero-design { color:var(--color-darkbrown); background:var(--color-lightbeige); }
.hero-design:hover { background:#ecd0a1; }
.hero-secondary { backdrop-filter:blur(8px); }
.hero-base { position:absolute; bottom:1.65rem; inset-inline:0; display:flex; justify-content:space-between; align-items:center; }
.hero-base a,.hero-selector { display:flex; min-height:44px; align-items:center; font-size:.7rem; text-transform:uppercase; letter-spacing:.15em; }
.hero-base a span { font-size:1rem; margin-left:.5rem; }
.hero-selector span { margin-right:.8rem; font-variant-numeric:tabular-nums; }
.hero-selector button { height:44px; width:44px; cursor:pointer; padding:0 .18rem; }
.hero-selector button:before { content:''; display:block; height:2px; background:#fffa; }
.hero-selector button[aria-pressed=true]:before { background:#efd09d; height:4px; }
.workshop-preview { padding-block:clamp(2.75rem,6.5vw,6.8rem); }
.preview-head,.preview-foot { display:flex; justify-content:space-between; align-items:center; gap:1rem; }
.preview-head a,.preview-foot a { flex-shrink:0; }
.preview-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:clamp(1.3rem,2.4vw,2.5rem); margin-block:2.1rem; }
.workshop-card { display:flex; flex-direction:column; }
.workshop-card img { width:100%; aspect-ratio:4/3; object-fit:cover; transition:filter .2s; }
.workshop-card:hover img { filter:brightness(1.035); }
.workshop-card > div { display:flex; flex-direction:column; flex:1; color:var(--color-mutedbrown); font-size:.95rem; }
.workshop-card h3 { color:var(--color-darkbrown); font:400 clamp(1.55rem,2.1vw,2.1rem)/1.18 var(--atelier-serif); margin:1.15rem 0 .6rem; }
.workshop-duration { font-size:.85rem; }
.preview-description { margin:.7rem 0 1rem; }
.preview-link { margin-top:auto; font-size:.86rem; color:var(--color-action); font-weight:500; }
.workshop-card:hover .preview-link { text-decoration:underline; text-underline-offset:.25rem; }
.preview-foot { padding-top:1.5rem; border-top:1px solid var(--color-border); }
.preview-foot p { max-width:43rem; font-size:.96rem; color:var(--color-mutedbrown); }
@media(max-width:849px) {
  .home-hero { min-height:clamp(600px,88svh,790px); padding:10rem 0 5.2rem; justify-content:flex-end; }
  .hero-photo { width:100%; }
  .hero-shade { background:linear-gradient(#160f08b8,transparent 27%,#150f0b85 41%,#170f0ad9 62%,#1c130ef5 94%); }
  .hero-heading { max-width:17ch; font-size:clamp(2.25rem,9.8vw,4rem); margin:.62rem 0 .86rem; }
  .hero-label { max-width:22rem; font-size:.61rem; letter-spacing:.15em; }
  .hero-description { max-width:32rem; font-size:.95rem; line-height:1.5; }
  .hero-actions { margin-top:1.3rem; gap:.5rem; }
  .hero-actions a { flex:1 1 auto; padding:.65rem .4rem; min-height:48px; gap:.25rem; font-size:clamp(.655rem,2.85vw,.82rem); letter-spacing:.055em; }
  .hero-base { bottom:1rem; }
  .hero-base a,.hero-selector { font-size:.61rem; letter-spacing:.06em; }
  .hero-base a span { margin-left:.25rem; }
  .hero-selector span { display:none; }
  .preview-head,.preview-foot { display:block; }
  .preview-grid { margin:0 0 1rem; grid-template-columns:1fr; gap:0; }
  .workshop-card { flex-direction:row; align-items:center; gap:1rem; padding:1rem 0; border-top:1px solid var(--color-border); }
  .workshop-card img { width:38%; max-width:12rem; }
  .workshop-card h3 { font-size:clamp(1.23rem,5.4vw,1.7rem); margin:0 0 .3rem; }
  .workshop-card > div,.workshop-duration,.preview-link { font-size:.82rem; }
  .preview-link { margin-top:.35rem; }
  .preview-description { display:none; }
  .preview-foot a { width:100%; margin-top:1rem; }
  .preview-foot p { font-size:.9rem; }
}
@media(max-width:767px) {
  .experience-sequence { display:flex; overflow-x:auto; scroll-snap-type:x mandatory; gap:1rem; padding-bottom:1rem; scrollbar-color:var(--color-border) transparent; scrollbar-width:thin; }
  .experience-sequence :deep(.experience-card) { flex:0 0 85%; scroll-snap-align:start; }
  .experience-sequence :deep(img) { aspect-ratio:1.14; }
  .moment-photo { max-height:22rem; }
  .craft-atmosphere { height:24rem; }
}
@media(max-height:660px) and (max-width:849px) {
  .home-hero { padding:7.5rem 0 4rem; min-height:96svh; }
  .hero-heading { font-size:clamp(1.9rem,9vw,2.45rem); }
  .hero-description { font-size:.86rem; }
  .hero-base { bottom:.35rem; }
  :global(body:has([aria-label="Cookie consent"]) #hero) { padding-block:6rem 8.7rem; }
  :global(body:has([aria-label="Cookie consent"]) .hero-description) { display:none; }
}
</style>
