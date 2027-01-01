<template>
    <div ref="homepageRoot" class="relative isolate w-full overflow-hidden">
        <section id="hero" class="home-hero">
            <figure class="bench">
                <img src="/uploads/sawing-silver-ring-negombo.jpeg" alt="Cutting a silver ring with a jeweller’s saw at our Negombo workbench" width="941" height="1672" fetchpriority="high" decoding="async">
            </figure>
            <div class="hero-copy">
                <div>
                    <p class="place">Negombo, Sri Lanka</p>
                    <h1>Made by hand.<br><em>Yours.</em></h1>
                    <p class="starting">Ring making<span v-if="fromPrice"> from {{ fromPrice }} per person</span><span v-else> with a local jeweller</span></p>
                    <RouterLink to="/bookexperience/" class="find-time">Find a time
                        <svg width="25" height="22" aria-hidden="true" viewBox="0 0 26 22" stroke="currentColor" stroke-width="1.35" fill="none"><path d="M1 11h23m-8-8 8 8-8 8"/></svg>
                    </RouterLink>
                    <a :href="DESIGN_STUDIO_URL" class="design-mine">Design my ring</a>
                </div>
            </div>
        </section>
        <section class="atelier-wrap choose" aria-labelledby="occasion-title">
            <div class="occasion-top">
                <p class="atelier-label">Your visit</p>
                <div class="follow"><SocialLink network="Instagram" icon-only /><SocialLink network="TikTok" icon-only /></div>
            </div>
            <h2 class="atelier-title" id="occasion-title">What brings you here?</h2>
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
                        <RouterLink v-if="idea.tier" :to="{path:'/ouroffers/',query:{tier:idea.tier}}" class="atelier-text-link">Explore {{ idea.tierName }} rings →</RouterLink>
                    </div>
                </div>
            </div>
            <div class="commission">
                <div><h3>Prefer us to make it?</h3><p>Share an idea for a custom piece. Ask about collection in Negombo, delivery in Sri Lanka or international shipping.</p></div>
                <RouterLink class="atelier-text-link" to="/custom-jewellery-sri-lanka/">Enquire about custom jewellery →</RouterLink>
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
                <article v-for="pkg in homepagePackages" :key="pkg.key || pkg.name" class="workshop-card">
                    <RouterLink v-if="pkg.designs.length" class="preview-image" :to="{path:'/ouroffers/',query:{tier:pkg.key}}"
                        :aria-label="'Explore ' + pkg.name + ' designs'">
                        <span v-if="isPrint(pkg.designs[0])" class="preview-print" :style="printStyle(pkg.designs[0])" role="img"
                            :aria-label="pkg.designs[0].name + ' ring'"></span>
                        <img v-else :src="pkg.designs[0].image" :alt="pkg.designs[0].name + ' ring, 3D preview'" width="600" height="450" loading="lazy" decoding="async">
                    </RouterLink>
                    <div class="preview-detail">
                        <h3>{{ pkg.name }}</h3>
                        <p class="preview-price">{{ pricePerPerson(pkg) ? formatLkr(pricePerPerson(pkg)) + ' per person' : pkg.tag }}</p>
                        <p>{{ duration(pkg) }}</p>
                        <p class="preview-description">{{ pkg.summary || pkg.fullDescription }}</p>
                        <div class="preview-links">
                            <RouterLink :to="bookingLink(pkg)" class="preview-book" :aria-label="'Check times for ' + pkg.name">Check times</RouterLink>
                            <RouterLink :to="{path:'/ouroffers/', query:{tier:pkg.key}}" :aria-label="'View ' + pkg.name + ' details'">
                                {{ pkg.designs.length ? pkg.designs.length + ' designs' : 'Details' }} →
                            </RouterLink>
                        </div>
                    </div>
                </article>
            </div>
            <div class="preview-foot">
                <p>{{ packagesPreviewContent.description }}</p>
                <div>
                    <RouterLink :to="pageLink(packagesPreviewContent.ctaLink)" class="ui-button ui-button-solid px-5">{{ packagesPreviewContent.ctaLabel }}</RouterLink>
                    <RouterLink to="/bookexperience/?mode=enquiry" class="atelier-text-link">Send an enquiry →</RouterLink>
                </div>
            </div>
        </section>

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
                <h2 id="explore-workshop-guides" class="mt-3 font-display text-3xl sm:text-4xl">Make Your Own Ring in Negombo, Sri Lanka</h2>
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
import { initialContent } from '../utils/sanity.js';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { catalog, duration, bookingLink, isPrint, printStyle } from '../utils/workshopDesigns.js';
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

const occasion = ref(0);
const occasions = [
    {name:'A date together', image:'guests-take-rings-home', alt:'Two guests showing their handmade rings', title:'One afternoon, two rings',
     description:'Sit side by side at the bench. Start with simple silver bands, then choose a different finish for each of you.', path:'/bookexperience/?tier=essential&makers=2', cta:'Find a time for two', tier:'essential', tierName:'Essential'},
    {name:'Wedding rings', image:'artisan-crafting-ring', alt:'Working on a ring at the bench', title:'Make each other’s wedding bands',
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
    heading: cmsHomepageContent.value?.packagesPreview?.heading || 'Made for your moment.',
    description: cmsHomepageContent.value?.packagesPreview?.description === fallbackHomepage.packagesPreview.description
        ? 'Unsure which workshop fits your idea? Send a question or check times with “Help me choose”.'
        : cmsHomepageContent.value?.packagesPreview?.description ?? '',
    ctaLabel: cmsHomepageContent.value?.packagesPreview?.ctaLabel ?? 'Discover all offers',
    ctaLink: cmsHomepageContent.value?.packagesPreview?.ctaLink ?? '/ouroffers'
}));
const homepagePackages = computed(() => (
    currentWorkshopPackages(cmsOffersContent.value?.packages).map(pkg => ({ ...pkg, designs:catalog.filter(item => item.package === pkg.key).sort((a,b) => Number(isPrint(a))-Number(isPrint(b))) }))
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
/* Keep the first visit and the installed designer on the same ivory canvas. */
.home-hero {
  margin-top:var(--mast-height); display:grid; grid-template-columns:1.04fr 1fr;
  background:#fffaf2; color:#391b0b; min-height:clamp(490px,calc(100svh - var(--mast-height) - var(--consent-height,0px)),940px);
}
.bench { position:relative; overflow:hidden; background:#977451; }
.bench img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position:58% 81%; }
.hero-copy { display:grid; place-items:center; padding:clamp(2.5rem,5vw,6rem) 0; }
.hero-copy > div { width:min(84%, 38rem); }
.place { font:500 clamp(.78rem,1.1vw,1rem)/1.4 var(--atelier-sans); letter-spacing:.2em; text-transform:uppercase; color:#85542f; }
.hero-copy h1 { font:400 clamp(3rem,6.8vw,6.6rem)/.98 var(--atelier-serif); letter-spacing:-.052em; margin:.22em 0 .25em; }
.hero-copy em { font-weight:400; letter-spacing:-.045em; }
.starting { font:400 clamp(1rem,1.45vw,1.36rem)/1.4 var(--atelier-sans); letter-spacing:-.015em; }
.find-time,.design-mine { display:flex; align-items:center; justify-content:center; width:100%; min-height:46px; }
.find-time { margin-top:clamp(1.4rem,3.7vh,2.6rem); gap:1.1rem; padding:.7rem 1rem; min-height:60px; border-radius:12px; color:#fffbf4; background:#3c1c0c; font:400 1.55rem/1.1 var(--atelier-serif); transition:background .2s; }
.find-time:hover { background:#63381f; }
.design-mine { margin-top:.5rem; text-decoration:underline; text-decoration-thickness:1px; text-underline-offset:.28em; font-size:1.15rem; }
.design-mine:hover { color:#915625; }
.choose { padding-top:clamp(2rem,4vw,4rem); }
.occasion-top,.commission { display:flex; align-items:center; justify-content:space-between; gap:1rem; }
.follow,.occasion-options,.paths { display:flex; flex-wrap:wrap; align-items:center; gap:.55rem; }
.occasion-options { margin:1.5rem 0; }
.occasion-options button { cursor:pointer; min-height:44px; border:1px solid #c5af96; color:#593923; border-radius:100px; padding:.55rem 1.1rem; font-size:.94rem; }
.occasion-options button[aria-pressed=true] { background:#402312; color:#fffbf5; border-color:#402312; }
.occasion-detail { display:grid; grid-template-columns:34% auto; align-items:center; background:#f4eada; }
.occasion-detail img { width:100%; height:clamp(270px,26vw,380px); object-fit:cover; }
.occasion-detail > div { padding:clamp(24px,5vw,5rem); }
.choose h3 { color:#432614; font:400 clamp(1.8rem,3vw,3.3rem)/1.07 var(--atelier-serif); letter-spacing:-.035em; }
.choose p:not(.atelier-label) { max-width:56ch; color:#64513e; font-size:1rem; margin-top:.8rem; }
.paths { margin-top:1rem; gap:.35rem 1.6rem; }
.commission { border-bottom:1px solid #d6c3ac; padding:2.1rem 0; }
.commission h3 { font-size:clamp(1.6rem,2.5vw,2.6rem); }
@media(max-width:849px) and (orientation:portrait), (max-width:650px) {
  .home-hero { grid-template-columns:100%; min-height:0; }
  .bench { height:clamp(165px,calc(100svh - var(--mast-height) - var(--consent-height,0px) - clamp(311px,87vw,470px)),min(110vw,56svh)); }
  .hero-copy { padding:clamp(1.25rem,5.8vw,2.25rem) 0 1.15rem; }
  .hero-copy > div { width:92%; text-align:center; }
  .place { font-size:clamp(.73rem,3.25vw,.94rem); font-weight:600; letter-spacing:.28em; }
  .hero-copy h1 { font-size:clamp(2.8rem,15.65vw,5rem); line-height:.95; margin:.16em 0 .21em; }
  .starting { font-size:clamp(.85rem,4.25vw,1.22rem); }
  .find-time { border-radius:9px; min-height:clamp(50px,13vw,62px); font-size:clamp(1.3rem,5.65vw,1.65rem); margin-top:clamp(1.25rem,5.85vw,1.8rem); }
  .find-time svg { width:21px; }
  .design-mine { margin-top:.32rem; font-size:clamp(1rem,4.5vw,1.22rem); }
  .occasion-detail { grid-template-columns:1fr; }
  .occasion-detail img { height:13rem; object-position:50% 48%; }
  .occasion-options { gap:.45rem; }
  .occasion-options button { padding:.5rem .78rem; font-size:.84rem; }
  .commission { align-items:flex-start; flex-direction:column; }
}
.workshop-preview { padding-block:clamp(3rem,5vw,5.25rem); }
.preview-head,.preview-foot { display:flex; justify-content:space-between; align-items:center; gap:1rem; }
.preview-head a,.preview-foot a { flex-shrink:0; }
.preview-head a { align-self:flex-end; }
.preview-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:clamp(1.3rem,2.4vw,2.5rem); margin-block:2.1rem; }
.workshop-card,.preview-detail { display:flex; flex-direction:column; }
.preview-image { display:block; border-radius:18px; overflow:hidden; }
.preview-print { display:block; width:100%; aspect-ratio:5/3; }
.preview-image img { width:100%; aspect-ratio:4/3; object-fit:cover; transition:transform .5s; }
.preview-image:is(:hover,:focus-visible) img { transform:scale(1.045); }
.preview-detail { flex:1; color:var(--color-mutedbrown); font-size:.92rem; }
.workshop-card h3 { color:var(--color-darkbrown); font:400 clamp(1.5rem,2.1vw,2.1rem)/1.18 var(--atelier-serif); letter-spacing:-.03em; margin:1.2rem 0 .65rem; }
.preview-price { font-weight:600; color:var(--color-brown); }
.preview-description { margin:.7rem 0 1.1rem; }
.preview-links { display:flex; align-items:center; gap:clamp(.7rem,1.4vw,1.4rem); margin-top:auto; }
.preview-links a { display:inline-flex; align-items:center; min-height:44px; color:var(--color-action); font-size:.86rem; font-weight:600; }
.preview-links .preview-book { justify-content:center; color:var(--color-brown); border:1px solid #aa917a; border-radius:11px; padding-inline:1rem; }
.preview-links .preview-book:hover { background:var(--color-brown); border-color:var(--color-brown); color:white; }
.preview-links a:not(.preview-book):hover { text-decoration:underline; text-underline-offset:.24rem; }
.preview-foot { padding-top:1.6rem; border-top:1px solid var(--color-border); }
.preview-foot > div { display:flex; align-items:center; gap:.65rem 1.25rem; }
.preview-foot p { max-width:42rem; font-size:.95rem; color:var(--color-mutedbrown); }
.moment-photo,.experience-card,.visit-panel,#reviews article { border-radius:18px; }
#reviews article { border:1px solid var(--color-border); }
#reviews button { cursor:pointer; }
#reviews button:hover { background-color:var(--color-panel); }
@media(max-width:1040px) {
  .preview-foot > div { flex-direction:column; gap:.2rem; }
}
@media(max-width:849px) {
  .preview-head,.preview-foot { display:block; }
  .preview-grid { margin:.35rem 0 0; grid-template-columns:1fr; gap:0; }
  .workshop-card { flex-direction:row; align-items:center; gap:1rem; padding:1rem 0; border-top:1px solid var(--color-border); }
  .preview-image { width:35%; max-width:12rem; border-radius:12px; }
  .preview-image img { aspect-ratio:4/3; }
  .workshop-card h3 { font-size:clamp(1.2rem,5.3vw,1.65rem); margin:0 0 .3rem; }
  .preview-detail { font-size:.82rem; }
  .preview-links { gap:.65rem; margin-bottom:-.5rem; }
  .preview-links a { font-size:.8rem; }
  .preview-links .preview-book { border:0; padding-inline:0; text-decoration:underline; text-underline-offset:.26rem; }
  .preview-links .preview-book:hover { background:transparent; color:var(--color-action); }
  .preview-description { display:none; }
  .preview-foot > div { align-items:stretch; margin-top:1rem; }
  .preview-foot .atelier-text-link { justify-content:center; }
  .preview-foot p { font-size:.9rem; }
  .preview-head .atelier-label { font-size:.65rem; }
  .moment-photo { max-height:22rem; }
  .craft-atmosphere { height:24rem; }
}
@media(max-width:370px) {
  .workshop-card { gap:.8rem; }
  .preview-links { gap:8px; }
  .preview-links a { font-size:.74rem; }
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
</style>
