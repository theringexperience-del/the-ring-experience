<template>
    <div ref="homepageRoot" class="relative isolate w-full overflow-hidden bg-(--color-lightbeige)">
        <div class="welcome">
            <section id="hero" class="home-hero">
                <div class="hero-copy">
                    <p class="kicker">{{ heroLabel }}</p>
                    <h1 class="hero-heading">Make your own <br>ring in <em>Negombo.</em></h1>
                    <p class="hero-description">
                        {{ heroDescription }}
                        <span v-if="fromPrice">From <b>{{ fromPrice }}</b> per person.</span>
                    </p>
                    <div class="hero-actions">
                        <a :href="DESIGN_STUDIO_URL" class="hero-cta">
                            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7.5 5 2-2.5h5L16.5 5 12 9.5zM7.5 5h9"/><circle cx="12" cy="14.5" r="7"/></svg>
                            Design a ring
                        </a>
                        <RouterLink to="/bookexperience/" class="hero-cta hero-outline">Book a workshop</RouterLink>
                    </div>
                    <div class="session-link">
                        <RouterLink class="text-link" :to="packagesPreviewContent.enabled ? '/#packages' : '/ouroffers/'">
                            See packages
                            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h14m-6-6 6 6-6 6"/></svg>
                        </RouterLink>
                        <a href="/studio/designer" class="text-link advanced-link">
                            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h4m5 0h9M3 17h9m5 0h4M12 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Zm5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z"/></svg>
                            Advanced Designer
                        </a>
                    </div>
                </div>
                <figure class="hero-gallery" aria-label="At our Negombo workbench" aria-roledescription="carousel"
                    @touchstart.passive="beginPhotoSwipe" @touchend.passive="endPhotoSwipe" @touchcancel="swipe = null"
                    @keydown.left.prevent="changePhoto(-1)" @keydown.right.prevent="changePhoto(1)">
                    <img v-for="(item,idx) in heroPhotos" :key="item.image" :src="toWebImage(item.image)" :alt="item.alt"
                        :width="item.width" :height="item.height" :aria-hidden="idx!==photo" :fetchpriority="idx===0?'high':'low'"
                        draggable="false" decoding="async" class="hero-photo" :style="{objectPosition:item.position}"
                        @error="useClientImage($event, item.fallback)">
                    <figcaption class="hero-selector">
                        <span class="photo-index" aria-live="polite" aria-atomic="true">
                            <span class="sr-only">{{ photo + 1 }} of {{ heroPhotos.length }}. {{ heroPhotos[photo].alt }}</span>
                            <span aria-hidden="true">0{{ photo + 1 }}</span>
                            <span class="photo-track" aria-hidden="true" :style="{ '--slide': photo }"></span>
                            <span aria-hidden="true">0{{ heroPhotos.length }}</span>
                        </span>
                        <button v-for="step in [-1,1]" :key="step" type="button"
                            :aria-label="step === 1 ? 'Next workshop photo' : 'Previous workshop photo'"
                            @click="changePhoto(step)">
                            <svg aria-hidden="true" viewBox="0 0 24 24">
                                <path :d="step === 1 ? 'M4 12h16m-7-7 7 7-7 7' : 'M20 12H4m7-7-7 7 7 7'"/>
                            </svg>
                        </button>
                    </figcaption>
                </figure>
            </section>
            <section v-if="packagesPreviewContent.enabled" id="packages" class="workshop-preview">
                <p class="kicker">{{ packagesPreviewContent.eyebrow }}</p>
                <div class="preview-head">
                    <h2>{{ packagesPreviewContent.heading }}</h2>
                    <RouterLink to="/custom-jewellery-sri-lanka/#enquire" class="text-link">Prefer a custom order?
                        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h14m-6-6 6 6-6 6"/></svg>
                    </RouterLink>
                </div>
                <div class="opening-filter">
                    <p>Next openings <span>Sri Lanka time</span></p>
                    <label>
                        <select v-model.number="previewMakers" aria-label="Number of workshop makers">
                            <option v-for="n in [1,2,3]" :key="n" :value="n">{{ n }} {{ n === 1 ? 'maker' : 'makers' }}</option>
                        </select>
                        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 8 5 5 5-5"/></svg>
                    </label>
                </div>
                <div class="preview-grid">
                    <article v-for="pkg in homepagePackages" :key="pkg.key || pkg.name" class="workshop-card">
                        <RouterLink v-if="pkg.designs.length" class="preview-image" :to="previewCollection(pkg)"
                            :aria-label="'Explore ' + pkg.name + ' designs'">
                            <img :src="pkg.designs[0].image" :alt="pkg.designs[0].name + ' ring, 3D preview'" width="720" height="540" loading="lazy" decoding="async">
                        </RouterLink>
                        <div class="preview-detail">
                            <h3>{{ pkg.name }}</h3>
                            <p class="preview-price">{{ pricePerPerson(pkg) ? formatLkr(pricePerPerson(pkg)) + ' per person' : pkg.tag }}</p>
                            <p>{{ duration(pkg).replace('1.5–2 hours','1½–2 hours') }}</p>
                            <p class="preview-description">{{ pkg.summary || pkg.fullDescription }}</p>
                            <UpcomingTimes :pkg="pkg" :makers="previewMakers" />
                            <div class="preview-links">
                                <RouterLink :to="bookingLink(pkg, null, previewMakers)" class="preview-book" :aria-label="'Check times for ' + pkg.name">Check times</RouterLink>
                                <RouterLink :to="previewCollection(pkg)" :aria-label="'View ' + pkg.name + ' details'">
                                    {{ pkg.designs.length ? pkg.designs.length + ' designs' : 'Details' }} →
                                </RouterLink>
                            </div>
                        </div>
                    </article>
                </div>
                <div class="preview-foot">
                    <p>{{ packagesPreviewContent.description }}</p>
                    <div>
                        <RouterLink :to="pageLink(packagesPreviewContent.ctaLink)" class="text-link">{{ packagesPreviewContent.ctaLabel }} →</RouterLink>
                        <RouterLink to="/ouroffers/#compare" class="package-designs">Compare packages</RouterLink>
                        <RouterLink to="/bookexperience/?mode=enquiry" class="package-designs">Send an enquiry</RouterLink>
                    </div>
                </div>
            </section>
        </div>

        <section class="atelier-wrap choose" aria-labelledby="occasion-title">
            <p class="atelier-label">Your visit</p>
            <h2 class="atelier-title mt-2" id="occasion-title">What brings you here?</h2>
            <div class="occasion-options" role="group" aria-label="Choose your occasion">
                <button v-for="(choice,i) in occasions" :key="choice.name" :aria-pressed="occasion === i" @click="occasion=i">{{ choice.name }}</button>
            </div>
            <div class="occasion-detail">
                <img :src="'/uploads/'+idea.image+'.webp'" :alt="idea.alt" loading="lazy" width="450" height="450">
                <div aria-live="polite">
                    <h3>{{ idea.title }}</h3>
                    <p>{{ idea.description }}</p>
                    <div class="paths">
                        <RouterLink :to="idea.path" class="atelier-text-link">{{ idea.cta }} →</RouterLink>
                        <a v-if="idea.pair" href="/studio/?mode=client#together" class="atelier-text-link">Design two rings together →</a>
                        <RouterLink v-if="idea.tier" :to="{path:'/ouroffers/',query:{tier:idea.tier}}" class="atelier-text-link">Explore {{ idea.tierName }} rings →</RouterLink>
                    </div>
                </div>
            </div>
            <div class="commission">
                <img src="/uploads/sawing-silver-ring-negombo.jpeg" alt="Trimming a silver ring by hand with a jeweller’s saw"
                    width="941" height="1672" loading="lazy" decoding="async">
                <div><h3>Prefer us to make it?</h3><p>Share an idea for a custom piece. Ask about collection in Negombo, delivery in Sri Lanka or international shipping.</p></div>
                <RouterLink class="atelier-text-link" to="/custom-jewellery-sri-lanka/">Enquire about custom jewellery →</RouterLink>
            </div>
        </section>

        <div class="atelier-wrap" v-if="packagesPreviewContent.enabled">
            <WorkshopResults :packages="homepagePackages" :makers="previewMakers" />
        </div>

        <section id="aMoment" class="w-full bg-(--color-panel) py-12 sm:py-20">
            <div class="mx-auto grid w-11/12 items-center gap-8 sm:w-10/12 lg:grid-cols-2 lg:gap-16">
                <figure class="relative overflow-hidden rounded-2xl"><img src="/uploads/negombo-ring-making-bench.webp" alt="Two guests finishing their rings side by side" width="707" height="1536" loading="lazy" decoding="async" class="moment-photo w-full object-cover"><figcaption class="absolute bottom-4 left-4 bg-(--color-lightbeige)/95 px-4 py-3 font-display text-lg italic text-(--color-mutedbrown) sm:bottom-7 sm:left-7">{{ cmsHomepageContent.aMoment?.caption }}</figcaption></figure>
                <div class="max-w-lg"><p class="text-xs uppercase tracking-[.2em] text-(--color-mutedbrown)">{{ cmsHomepageContent.aMoment?.eyebrow }}</p><h2 class="mt-4 font-display whitespace-pre-line text-4xl leading-tight text-(--color-darkbrown) sm:text-6xl">{{ cmsHomepageContent.aMoment?.title }}</h2><p class="mt-5 max-w-sm text-base leading-relaxed text-(--color-mutedbrown)">{{ cmsHomepageContent.aMoment?.paragraphOne }}</p><div class="mt-7 flex flex-wrap gap-x-7 gap-y-2"><WorkshopLink v-for="link in cmsHomepageContent.aMoment?.links" :key="link.href" :to="pageLink(link.href)" class="craft-link inline-flex min-h-11 items-center gap-6 border-b border-[#9D7A4B] text-sm text-(--color-action)">{{ link.label }} <span aria-hidden="true">→</span></WorkshopLink></div></div>
            </div>
        </section>

        <section id="theExperience" data-reveal class="w-full py-14 sm:py-20">
            <div class="atelier-wrap">
                <div class="mx-auto mb-7 max-w-3xl text-center sm:mb-12">
                    <p class="text-xs tracking-[0.2em] text-(--color-mutedbrown) uppercase">{{ theExperienceContent.eyebrow }}</p>
                    <h2 class="mt-3 font-display text-4xl leading-tight text-(--color-brown) sm:text-5xl">
                        {{ theExperienceContent.title }}
                    </h2>
                    <p class="mx-auto mt-4 max-w-xl text-base leading-relaxed text-(--color-mutedbrown)">{{ cmsHomepageContent.theExperience?.description }}</p>
                </div>
                <div ref="experienceGrid" class="experience-sequence grid grid-cols-1 gap-6 sm:gap-8 md:grid-cols-3 xl:gap-9">
                    <Card v-for="(card,index) in experienceCards" :fallback-image="fallbackCardImage(card,index)" :key="card.key"
                        class="experience-card mx-auto w-full max-w-md md:max-w-none" :title="card.title" :line-one="card.lineOne || ''"
                        :line-two="card.lineTwo || ''" :image="card.image" :image-alt="card.imageAlt" />
                </div>
                <div class="workshop-social" role="group" aria-label="Follow the studio">
                    <RouterLink to="/gallery/" class="atelier-text-link">Workshop gallery</RouterLink>
                    <SocialLink network="Instagram" />
                    <SocialLink network="TikTok" />
                </div>
            </div>
        </section>

        <section id="values" class="craft-atmosphere relative isolate w-full overflow-hidden bg-[#30251B]" aria-labelledby="craft-moment-title">
            <img src="/uploads/shaping-a-band-negombo.jpeg" alt="A maker positioning a band with tweezers at the soldering bench" width="941" height="1672" loading="lazy" decoding="async" class="absolute inset-0 h-full w-full object-cover">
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
                    <RouterLink to="/design-a-ring/" class="underline underline-offset-4">Design a ring online</RouterLink>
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
const fallbackHomepage = clientFallbacks.HOMEPAGE_QUERY;
const fallbackCardImage = (card,index) => (fallbackHomepage.experienceCards.find(item => item.key === card.key) ?? fallbackHomepage.experienceCards[index])?.image;
import CmsRichText from '../components/CmsRichText.vue';
import { useEditorialPage } from '../composables/useEditorialPage.js';
const { page: editorialPage, section } = useEditorialPage('/');
const visitSteps = computed(() => editorialPage.value?.sections?.filter(item => /^visitStep/.test(item.key)) ?? []);
import { useClientImage } from '../utils/contentFallback.js';
import { initialContent, toWebImage } from '../utils/sanity.js';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { catalog, duration, bookingLink } from '../utils/workshopDesigns.js';
import UpcomingTimes from '../components/UpcomingTimes.vue';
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
import WorkshopResults from '../components/WorkshopResults.vue';
import SocialSection from '../components/SocialSection.vue';
import SocialLink from '../components/SocialLink.vue';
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
    description: 'Choose a date and an available time. Our team will confirm your session and help you plan your ring.',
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
// Keep fresh editorial text from Sanity. Shorten the original copy where
// the place name is already in the headline.
const heroLabel = computed(() => heroContent.value.eyebrow === fallbackHomepage.hero.eyebrow
    ? 'Private jewellery workshops' : heroContent.value.eyebrow);
const heroDescription = computed(() => heroContent.value.subheadline === fallbackHomepage.hero.subheadline
    ? 'Shape, solder and polish a silver ring with a local jeweller. Wear it home the same day.'
    : heroContent.value.subheadline);
const photo = ref(0);
function changePhoto(delta) {
    photo.value = (photo.value + delta + heroPhotos.value.length) % heroPhotos.value.length;
}
let swipe = null;
function beginPhotoSwipe(event) {
    swipe = event.touches.length === 1 ? event.touches[0] : null;
}
function endPhotoSwipe(event) {
    if (!swipe) return;
    const dx = event.changedTouches[0].clientX - swipe.clientX;
    const dy = event.changedTouches[0].clientY - swipe.clientY;
    swipe = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > 2 * Math.abs(dy)) changePhoto(dx < 0 ? 1 : -1);
}
// Resolve the workshop's original carousel through the CMS, with matching local copies.
const heroPhotos = computed(() => [
    { image:cmsHomepageContent.value.aMoment?.image, alt:cmsHomepageContent.value.aMoment?.imageAlt,
      fallback:fallbackHomepage.aMoment.image, width:934, height:1685, position:'50% 43%' },
    { image:heroContent.value.image, alt:heroContent.value.imageAlt,
      fallback:fallbackHomepage.hero.image, width:900, height:1600, position:'50% 49%' },
    { image:'/uploads/guests-take-rings-home.webp', alt:'Two workshop guests showing their handmade rings',
      fallback:fallbackHomepage.hero.image, width:1093, height:1439, position:'50% 42%' },
]);

const occasion = ref(0);
const occasions = [
    {name:'A date together', pair:true, image:'guests-take-rings-home', alt:'Two guests showing their handmade rings', title:'One afternoon, two rings',
     description:'Sit side by side at the bench. Start with simple silver bands, then choose a different finish for each of you.', path:'/bookexperience/?tier=essential&makers=2', cta:'Find a time for two', tier:'essential', tierName:'Essential'},
    {name:'Wedding rings', pair:true, image:'artisan-crafting-ring', alt:'Working on a ring at the bench', title:'Make each other’s wedding bands',
     description:'Plan a private Ceremony session. Try a pair of designs first, then ask your jeweller to check the fit, metal and finishing time.', path:'/bookexperience/?tier=ceremony&makers=2', cta:'Plan our Ceremony',tier:'ceremony',tierName:'Ceremony'},
    {name:'A gift',image:'guest-designing-ring', alt:'Sketching a gift on paper', title:'Start with the person you have in mind',
     description:'Tell us about their favourite colour or a detail you share. We can help with a gemstone choice, a surprise size or a delivery enquiry.', path:'/custom-jewellery-sri-lanka/#enquire',cta:'Ask about a gift',tier:'signature',tierName:'Signature'},
    {name:'Just for me',image:'negombo-ring-making-bench',alt:'A guest finishing a ring at the workshop bench', title:'Make a ring you’ll wear every day',
     description:'Try a plain band, an organic edge or a tiny stone. See the shape in 3D before choosing your workshop.',path:'/design-a-ring/',cta:'Find my design',tier:'essential',tierName:'Essential'},
    {name:'A proposal',image:'artisan-crafting-ring',alt:'A jeweller at the workbench', title:'Plan the surprise in private',
     description:'Share your inspiration, budget and date with the jeweller. We’ll check the stone, setting and lead time before you decide.', path:'/custom-jewellery-sri-lanka/#enquire',cta:'Discuss an engagement ring',tier:'signature',tierName:'Signature'},
    {name:'Learning the craft',image:'negombo-workshop-hero',alt:'The tools and workbenches in our Negombo studio', title:'Your first time at the bench',
     description:'See how a strip of silver becomes a finished ring. A jeweller will guide you through measuring, shaping and polishing.', path:'/ring-making-guide/',cta:'See the process',tier:'essential',tierName:'Essential'}
];
const idea = computed(()=>occasions[occasion.value]);
const theExperienceContent = computed(() => ({
    eyebrow: cmsHomepageContent.value?.theExperience?.eyebrow || 'The experience',
    title: cmsHomepageContent.value?.theExperience?.title || 'A keepsake in the making.'
}));
const experienceCards = computed(() => cmsHomepageContent.value?.experienceCards ?? []);
const packagesPreviewContent = computed(() => ({
    enabled: cmsHomepageContent.value?.packagesPreview?.enabled ?? true,
    eyebrow: cmsHomepageContent.value?.packagesPreview?.eyebrow === fallbackHomepage.packagesPreview.eyebrow
        ? 'Workshop packages' : cmsHomepageContent.value?.packagesPreview?.eyebrow || 'Find your workshop',
    heading: cmsHomepageContent.value?.packagesPreview?.heading === fallbackHomepage.packagesPreview.heading
        ? 'Choose your workshop.' : cmsHomepageContent.value?.packagesPreview?.heading || 'Choose your workshop.',
    description: cmsHomepageContent.value?.packagesPreview?.description === fallbackHomepage.packagesPreview.description
        ? 'Unsure which workshop fits your idea? Send a question or check times with “Help me choose”.'
        : cmsHomepageContent.value?.packagesPreview?.description ?? '',
    ctaLabel: cmsHomepageContent.value?.packagesPreview?.ctaLabel ?? 'Discover all offers',
    ctaLink: cmsHomepageContent.value?.packagesPreview?.ctaLink ?? '/ouroffers'
}));
const previewMakers = ref(1);
function previewCollection(pkg) {
    const query = { tier:pkg.key };
    if (previewMakers.value > 1) query.makers = String(previewMakers.value);
    return { path:'/ouroffers/', query };
}
const homepagePackages = computed(() => (
    currentWorkshopPackages(cmsOffersContent.value?.packages).map(pkg => ({ ...pkg, designs:catalog.filter(item => item.package === pkg.key) }))
));
const fromPrice = computed(() => {
    const prices = homepagePackages.value.map(pricePerPerson);
    return prices.length && prices.every(Boolean) ? formatLkr(Math.min(...prices)) : '';
});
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
.craft-atmosphere img { object-position: center 69%; }
/* Let the site navigation stay fixed without displacing the first row. */
.welcome {
  --inset:clamp(32px,4vw,58px);
  --wrap:min(92%,1320px);
  color:var(--color-darkbrown);
  font:400 15px/1.55 var(--atelier-sans);
  padding-top:calc(var(--mast-height) + 1px);
}
.welcome :where(h1,h2,h3) { font:400 1em/1.05 var(--atelier-serif); letter-spacing:-.042em; text-wrap:wrap; }
.welcome .hero-heading { text-wrap:wrap; }
.welcome button { cursor:pointer; touch-action:manipulation; }
.welcome svg { width:19px; height:19px; fill:none; stroke:currentColor; stroke-width:1.55; stroke-linecap:round; stroke-linejoin:round; flex-shrink:0; }
.hero-cta { display:inline-flex; justify-content:center; align-items:center; gap:10px; min-height:53px; border-radius:11px; background:#40291f; color:#fffaf0; padding:0 clamp(20px,1.9vw,30px); font:600 15px/1.2 var(--atelier-sans); white-space:nowrap }
.hero-cta:hover { background:#613e2a }
.hero-cta.hero-outline { background:transparent; border:1px solid #ad8c6e; color:var(--color-darkbrown) }
.hero-cta.hero-outline:hover { background:#fff9 }
.home-hero { display:grid; grid-template-columns:49.5% 50.5%; width:var(--wrap); min-height:clamp(540px,min(43vw,69svh),650px); margin:clamp(18px,2.4svh,28px) auto 0; overflow:hidden; border-radius:22px; background:linear-gradient(115deg,#f6efe3,#f0e4d0 67%) }
.hero-copy { display:flex; flex-direction:column; align-items:flex-start; justify-content:center; padding:clamp(40px,4vw,66px) var(--inset); position:relative }
.kicker { display:flex; align-items:center; gap:13px; font:600 11px/1.3 var(--atelier-sans); letter-spacing:.18em; text-transform:uppercase; color:var(--color-action) }
.hero-copy .kicker:before { content:""; height:1px; width:31px; background:#ac835e }
.hero-copy h1 { font-size:clamp(50px,6.08vw,88px); line-height:.98; letter-spacing:-.042em; margin:.26em 0 .28em -0.025em }
.welcome h1 em { font-weight:400; color:#915c31 }
.hero-description { font-size:clamp(16px,1.23vw,18px); line-height:1.58; letter-spacing:-.012em; max-width:39ch; color:var(--color-mutedbrown); text-wrap:pretty }
.hero-actions { display:flex; gap:12px; margin-top:clamp(19px,2vw,28px) }
.hero-actions svg { width:21px; height:21px }
.session-link { display:flex; align-items:center; gap:clamp(18px,2.5vw,42px); flex-wrap:wrap; row-gap:0; font-size:14px; color:var(--color-mutedbrown); margin:6px 0 -10px }
.hero-description span { display:block; margin-top:.35em; font-size:.91em }
.hero-description b { color:var(--color-darkbrown); font-weight:600 }
.text-link { color:var(--color-action); font-weight:600; display:inline-flex; align-items:center; gap:8px; min-height:44px }
.text-link svg { width:17px; height:17px; transition:transform .2s }
.text-link:hover svg { transform:translateX(3px) }
.session-link .advanced-link { order:-1 }
.session-link .advanced-link:hover svg { transform:none }
.hero-gallery { position:relative; overflow:hidden; isolation:isolate; touch-action:pan-y pinch-zoom; background:#eee2ce }
.hero-gallery img { position:absolute; inset:0; display:block; object-fit:cover; height:100%; width:100%; transition:opacity .42s; opacity:0; user-select:none; -webkit-user-drag:none }
.hero-gallery img[aria-hidden="false"] { opacity:1 }
.hero-selector { position:absolute; bottom:0; left:0; right:0; display:flex; align-items:center; gap:10px; color:#fffdf8; padding:66px 26px 24px; background:linear-gradient(to top,rgba(30,15,5,.60),transparent); pointer-events:none }
.hero-selector button { pointer-events:auto; width:43px; height:43px; display:grid; place-items:center; border:1px solid #fff9ed99; border-radius:50%; background:#29150822; backdrop-filter:blur(5px) }
.hero-selector button:hover { color:var(--color-darkbrown); background:var(--color-lightbeige) }
.hero-selector svg { stroke-width:1.4; width:22px; height:22px }
.photo-index { display:flex; align-items:center; gap:11px; margin-right:auto; font-size:12px; letter-spacing:.1em; font-weight:600; line-height:1; font-variant-numeric:tabular-nums }
.photo-track { position:relative; width:80px; height:2px; background:#fff7 }
.photo-track:after { content:""; display:block; background:#fff; height:100%; width:33.3333%; transform:translateX(calc(var(--slide,0) * 100%)); transition:transform .33s ease }
.workshop-preview { width:calc(var(--wrap) - 2 * var(--inset)); margin:0 auto; padding-top:clamp(48px,4.4vw,64px); scroll-margin-top:calc(var(--mast-height) + 10px) }
.preview-head { display:flex; align-items:end; justify-content:space-between; gap:20px; margin-top:11px }
.preview-head .text-link { font-size:14px }
.preview-head h2 { font-size:clamp(42px,4vw,60px) }
.opening-filter { margin-top:18px; display:flex; justify-content:space-between; align-items:center; gap:8px; font-weight:600; }
.opening-filter span { font-weight:400; color:var(--color-mutedbrown); }
.opening-filter span::before { content:'· '; }
.opening-filter label { position:relative; flex-shrink:0; }
.opening-filter select { min-height:44px; appearance:none; padding:0 34px 0 14px; background:#fffaf3; border:1px solid #d8c6b0; border-radius:12px; cursor:pointer; }
.opening-filter svg { position:absolute; top:50%; right:10px; transform:translateY(-50%); pointer-events:none; }
.preview-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); margin-top:16px; gap:clamp(26px,3vw,42px) }
.workshop-card,.preview-detail { display:flex; flex-direction:column; }
.preview-image { display:block; border-radius:18px; overflow:hidden; }
.preview-image img { display:block; width:100%; height:auto; aspect-ratio:4/3; object-fit:cover; }
@media (hover:hover) and (prefers-reduced-motion:no-preference) {
  .preview-image img { transition:transform .5s; }
  .preview-image:is(:hover,:focus-visible) img { transform:scale(1.045); }
}
.preview-detail { flex:1; color:var(--color-mutedbrown); font-size:.92rem; }
.workshop-card h3 { color:var(--color-darkbrown); font:400 clamp(1.65rem,2.28vw,2.2rem)/1.18 var(--atelier-serif); letter-spacing:-.03em; margin:1.2rem 0 .65rem; }
.preview-price { font-weight:600; color:var(--color-brown); }
.preview-description { margin:.7rem 0; flex:1; }
.preview-links { display:flex; align-items:center; gap:clamp(.7rem,1.4vw,1.4rem); margin-top:.6rem; }
.preview-links a { display:inline-flex; align-items:center; min-height:44px; color:var(--color-action); font-size:.86rem; font-weight:600; }
.preview-links .preview-book { justify-content:center; color:var(--color-brown); border:1px solid #aa917a; border-radius:11px; padding-inline:1rem; }
.preview-links .preview-book:hover { background:var(--color-brown); border-color:var(--color-brown); color:white; }
.preview-links a:not(.preview-book):hover { text-decoration:underline; text-underline-offset:.24rem; }
@media(max-width:1080px){
  .home-hero { min-height:510px }
  .hero-actions .hero-cta { padding:0 17px; font-size:14px; gap:7px }
  .session-link { gap:12px; font-size:13px }
  .kicker { font-size:10px }
  .preview-links .preview-book { padding-inline:.75rem; }
}
@media(max-width:960px){
  .home-hero { min-height:460px }
  .hero-actions .hero-cta { font-size:13px; padding:0 13px; min-height:48px }
  .hero-actions { gap:9px }
  .workshop-preview { width:var(--wrap) }
  .hero-description { font-size:15px }
  .session-link { font-size:12px; gap:10px }
}
@media(max-width:799px){
  .welcome { --wrap:min(91%,620px) }
  .home-hero { grid-template-columns:100%; border-radius:18px; margin-top:14px; min-height:0 }
  .hero-gallery { grid-row:1; height:clamp(212px,33svh,367px) }
  .hero-selector { padding:44px 15px 14px; gap:8px }
  .hero-selector button { width:40px; height:40px }
  .hero-selector svg { width:19px; height:19px }
  .photo-track { width:56px }
  .photo-index { font-size:11px; gap:8px }
  .hero-copy { padding:clamp(24px,6vw,35px) clamp(17px,5.4vw,34px) 21px }
  .kicker { font-size:10px; letter-spacing:.16em; gap:9px }
  .hero-copy .kicker:before { width:22px }
  .hero-copy h1 { font-size:clamp(37px,12.85vw,68px); margin:.28em 0 .27em -.025em }
  .hero-description { max-width:48ch; font-size:15px; line-height:1.5 }
  .hero-actions { width:100%; margin-top:16px; gap:9px }
  .hero-actions .hero-cta { flex:1; padding:0 6px; font-size:clamp(12px,3.52vw,15px); border-radius:10px; min-height:48px; gap:7px }
  .hero-actions svg { width:18px; height:18px }
  .session-link { font-size:13px; margin:5px 0 -10px; width:100%; justify-content:space-between; gap:5px }
  .session-link .text-link { gap:6px }
  .workshop-preview { padding-top:45px }
  .preview-head { margin-top:10px }
  .preview-head h2 { font-size:clamp(33px,10.2vw,51px) }
  .preview-head .text-link { display:none }
  .opening-filter { margin-top:10px; font-size:.85rem; }
  .preview-grid { margin:.7rem 0 0; grid-template-columns:1fr; gap:0; }
  .workshop-card { flex-direction:row; align-items:center; gap:1rem; padding:1rem 0; border-top:1px solid var(--color-border); }
  .preview-image { flex:none; width:35%; max-width:12rem; border-radius:12px; }
  .workshop-card h3 { font-size:clamp(1.25rem,5.8vw,1.75rem); margin:0 0 .3rem; }
  .preview-detail { font-size:.86rem; min-width:0; }
  .preview-links { gap:0 1rem; flex-wrap:wrap; margin:-.25rem 0 -.5rem; }
  .preview-links a { font-size:.82rem; }
  .preview-links .preview-book { border:0; padding-inline:0; text-decoration:underline; text-underline-offset:.26rem; }
  .preview-links .preview-book:hover { background:transparent; color:var(--color-action); }
  .preview-description { display:none; }
}
@media(max-width:375px){
  .opening-filter span { display:block; }
  .opening-filter span::before { content:none; }
  .workshop-card { gap:.8rem; }
  .preview-links { column-gap:.65rem; }
  .preview-links a { font-size:.78rem; }
  .session-link { font-size:12px }
  .hero-description { font-size:14px }
  .hero-copy { padding:20px 16px 15px }
}
@media(max-width:799px) and (max-height:725px){
  .hero-gallery { height:27svh; min-height:138px }
  .hero-actions { margin-top:16px }
  .hero-actions .hero-cta { min-height:44px }
  .session-link { margin-top:4px }
  .hero-copy { padding-block:17px 14px }
  .home-hero { margin-top:10px }
}
@media(max-width:345px){
  .hero-copy .kicker { font-size:9px }
  .hero-actions .hero-cta { gap:5px; font-size:12px }
  .session-link { font-size:11.5px }
  .session-link .text-link { gap:3px }
}
.preview-foot, .preview-foot > div, .workshop-social { display:flex; align-items:center; justify-content:space-between; gap:4px 20px; flex-wrap:wrap; }
.package-designs { display:inline-flex; align-items:center; font-size:14px; min-height:44px; color:var(--color-action); text-decoration:underline; text-underline-offset:4px; }
.preview-foot { margin:clamp(24px,4vw,50px) 0; padding:18px 0; border-block:1px solid var(--color-border); }
.preview-foot p { color:var(--color-mutedbrown); }
.workshop-social { margin-top:24px; justify-content:center; color:var(--color-action); font-size:14px; }
.commission img { width:135px; height:114px; object-fit:cover; object-position:50% 78%; border-radius:13px; }
.choose { padding-bottom:clamp(3rem,5vw,5.25rem); }
.commission { display:flex; align-items:center; justify-content:space-between; gap:1rem; }
.occasion-options,.paths { display:flex; flex-wrap:wrap; align-items:center; gap:.55rem; }
.occasion-options { margin:1.5rem 0; }
.occasion-options button { cursor:pointer; min-height:44px; border:1px solid #aa917a; color:var(--color-brown); border-radius:11px; padding:.55rem 1.1rem; font-size:.94rem; }
.occasion-options button[aria-pressed=true] { background:var(--color-brown); color:var(--color-lightbeige); border-color:var(--color-brown); }
.occasion-detail { display:grid; grid-template-columns:34% auto; align-items:center; background:var(--color-panel); border-radius:18px; overflow:hidden; }
.occasion-detail img { width:100%; height:100%; min-height:265px; max-height:375px; object-fit:cover; }
.occasion-detail > div { padding:clamp(24px,4vw,4rem); }
.choose h3 { color:var(--color-darkbrown); font:400 clamp(1.5rem,2.1vw,2.1rem)/1.18 var(--atelier-serif); letter-spacing:-.035em; }
.choose p:not(.atelier-label) { max-width:56ch; color:var(--color-mutedbrown); font-size:.95rem; margin-top:.8rem; }
.paths { margin-top:1rem; gap:.35rem 1.6rem; }
.commission { margin-top:1.7rem; }
.commission a { flex:none; }
@media(max-width:849px) {
  .occasion-detail { grid-template-columns:1fr; }
  .occasion-detail img { min-height:0; height:13rem; object-position:50% 48%; }
  .occasion-options { gap:.45rem; }
  .occasion-options button { padding:.5rem .78rem; font-size:.84rem; }
  .commission { align-items:flex-start; flex-direction:column; }
}
.moment-photo,.experience-card,.visit-panel,#reviews article { border-radius:18px; }
#reviews article { border:1px solid var(--color-border); }
#reviews button { cursor:pointer; }
#reviews button:hover { background-color:var(--color-panel); }
@media(max-width:849px) {
  .moment-photo { max-height:22rem; }
  .craft-atmosphere { height:24rem; }
  .commission img { width:100%; height:13rem; }
}
@media(max-width:767px) {
  #theExperience { padding-block:2.5rem; }
  #theExperience h2 { font-size:clamp(1.65rem,7.5vw,2.05rem); }
  .experience-sequence { gap:.9rem; }
  .experience-card { display:grid; grid-template-columns:36% 1fr; align-items:center; }
  .experience-card :deep(> div:first-child) { height:100%; }
  .experience-card :deep(img) { min-height:100%; object-fit:cover; }
  .experience-card :deep(> div:last-child) { padding:1rem; }
  .experience-card :deep(h3) { font-size:1.3rem; line-height:1.18; }
  .experience-card :deep(p) { margin-top:.45rem; font-size:.87rem; line-height:1.42; }
  #reviews,#followus,#resources,#planYourVisit { padding-block:2.6rem; }
  .moment-photo { max-height:18rem; }
  .craft-atmosphere { height:17rem; }
}

/* Keep both ways into the Studio within reach when a phone is horizontal. */
@media(orientation:landscape) and (min-width:550px) and (max-height:610px) {
  .welcome { --wrap:93% }
  .home-hero { grid-template-columns:51.5% 48.5%; min-height:0; margin-top:9px }
  .hero-gallery { grid-row:auto; height:auto; min-height:0 }
  .hero-copy { padding:clamp(12px,3.6vh,24px) clamp(13px,2.8vw,30px) }
  .hero-copy h1 { font-size:clamp(32px,min(5.4vw,10svh),58px); margin-block:.24em }
  .hero-copy .kicker { font-size:9px; gap:8px }
  .hero-copy .kicker::before { width:20px }
  .hero-description { font-size:clamp(13px,1.6vw,15px);line-height:1.4 }
  .hero-description span {display:inline;white-space:nowrap}
  .hero-actions { margin-top:12px; gap:8px; width:100% }
  .hero-actions .hero-cta { flex:1;min-height:42px;padding:0 4px;gap:5px;font-size:clamp(11px,1.6vw,14px) }
  .session-link { margin:3px 0 -8px;gap:4px;justify-content:space-between;width:100%;font-size:clamp(11px,1.55vw,13px) }
  .session-link .text-link { gap:5px }
}
@media(orientation:landscape) and (min-width:550px) and (max-height:370px) {
  .hero-copy { padding:10px 12px }
  .hero-copy h1 { font-size:30px; margin-block:.18em }
  .hero-description { font-size:12px;line-height:1.33 }
  .hero-actions { margin-top:8px }
  .hero-actions .hero-cta { min-height:38px }
  .session-link .text-link { min-height:36px }
}
</style>
