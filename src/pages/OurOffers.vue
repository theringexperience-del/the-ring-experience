<template>
    <div id="ourOffers" class="w-full">
        <div class="atelier-wrap">
            <header class="atelier-intro offer-intro">
                <div>
                    <p class="atelier-label">{{ packagesSectionContent.eyebrow }} · Negombo</p>
                    <h1>{{ packagesSectionContent.heading }}</h1>
                </div>
                <div class="offer-links">
                    <span>Prices per person</span>
                    <a href="#compare" class="atelier-text-link">Compare packages ↓</a>
                </div>
            </header>
            <DesignCollection :packages="packagesContent" :makers="makers" />
        </div>
        <section id="compare" class="compare" aria-labelledby="compare-title">
            <div class="atelier-wrap">
                <div class="compare-top">
                    <div>
                        <p class="atelier-label">Private workshops</p>
                        <h2 id="compare-title" class="atelier-title mt-2">Compare packages</h2>
                    </div>
                    <div class="makers" role="group" aria-label="Number of makers">
                        <button v-for="n in [1,2,3]" :key="n" type="button" :aria-pressed="makers === n" @click="makers=n">
                            {{ n }} {{ n === 1 ? 'maker' : 'makers' }}
                        </button>
                    </div>
                </div>
                <table class="comparison">
                    <caption class="sr-only">Workshop prices and inclusions for {{ makers }} {{ makers === 1 ? 'maker' : 'makers' }}</caption>
                    <thead>
                        <tr><th v-for="pkg in packagesContent" :key="pkg.key" scope="col">{{ workshopName(pkg) }}</th></tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td v-for="pkg in packagesContent" :key="pkg.key" aria-live="polite">
                                <strong>{{ pricePerPerson(pkg) ? formatLkr(makers * pricePerPerson(pkg)) : pkg.tag }}</strong>
                                <small>{{ duration(pkg) }}</small>
                            </td>
                        </tr>
                        <tr v-for="field in comparisonRows" :key="field.label">
                            <td v-for="pkg in packagesContent" :key="pkg.key">
                                <small>{{ field.label }}</small>{{ field.values[pkg.key] || 'Ask us' }}
                            </td>
                        </tr>
                        <tr>
                            <td v-for="pkg in packagesContent" :key="pkg.key">
                                <RouterLink :to="bookingLink(pkg, null, makers)" :aria-label="'Check times for ' + pkg.name" class="atelier-text-link">Times →</RouterLink>
                            </td>
                        </tr>
                    </tbody>
                </table>
                <p class="compare-note">Prices are for {{ makers }} {{ makers === 1 ? 'maker' : 'makers' }}. Materials are per person. Extra silver costs LKR 2,000 per gram. Pay the difference if your stone exceeds its allowance. Gold and advanced settings need a separate quote.</p>
                <article v-for="pkg in packagesContent" :key="pkg.key || pkg.name" class="offer-card">
                    <details>
                        <summary>
                            <span>{{ pkg.name }}</span>
                            <span class="text-sm text-(--color-mutedbrown)">{{ pkg.tag }}</span>
                        </summary>
                        <div class="pb-6">
                            <p class="max-w-2xl text-base">{{ pkg.fullDescription || pkg.summary }}</p>
                            <ul v-if="pkg.highlights?.length" class="mt-4 max-w-3xl list-disc space-y-1 pl-5 text-sm text-(--color-mutedbrown)">
                                <li v-for="highlight in pkg.highlights" :key="highlight">{{ highlight }}</li>
                            </ul>
                            <div class="mt-5 flex flex-wrap gap-3">
                                <RouterLink :to="bookingLink(pkg, null, makers)" class="ui-button ui-button-solid min-h-12 px-6">Check availability</RouterLink>
                                <button type="button" class="ui-button ui-button-outline min-h-12 px-6" @click="request?.askAbout(pkg.key)">Ask a question</button>
                            </div>
                        </div>
                    </details>
                </article>
                <p class="compare-note">{{ packagesSectionContent.description }}</p>
            </div>
        </section>

        <section aria-label="Ring-making workshop in Negombo" class="mx-auto w-11/12 max-w-5xl py-12 text-(--color-darkbrown) sm:w-10/12">
            <h2 class="font-display text-3xl">Make your own ring in Negombo, Sri Lanka</h2>
            <p class="mt-4 leading-relaxed">Our private jewellery-making workshops welcome beginners, couples and travellers. Design a personal sterling-silver ring with guidance from a local artisan, explore optional gemstones, and take home your finished piece. Visit The Ring Experience at 63/1 Porutota Road, Negombo.</p>
            <p class="mt-4 text-sm"><RouterLink to="/ring-making-guide/" class="underline">How ring making works</RouterLink> · <RouterLink to="/journal/make-your-own-wedding-rings-sri-lanka/" class="underline">Wedding band costs for two</RouterLink> · <RouterLink to="/things-to-do-in-negombo/" class="underline">Explore Negombo activities</RouterLink> · <RouterLink to="/bookexperience/" class="underline">Request a workshop</RouterLink></p>
        </section>
        <section id="offers-form" class="offers-request atelier-wrap">
            <div>
                <p class="atelier-label">The Ring Experience · Negombo</p>
                <h2 class="atelier-title">Plan your workshop</h2>
                <p>Need help choosing? Ask our team about a ring or a package, or pick an available time for your visit.</p>
            </div>
            <WorkshopRequest ref="request" source="our-offers" :packages="packagesContent" :newsletter="cmsFormContent.newsletterConsentLabel"
                :makers="makers" @change-makers="makers = $event" />
        </section>

        <GemstonesOffersCallout :content="gemstonesCalloutContent" />
        <SocialSection :content="cmsSocialContent" />
    </div>
</template>

<script setup>
import { initialContent } from '../utils/sanity.js';
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import WorkshopRequest from '../components/WorkshopRequest.vue';
import GemstonesOffersCallout from '../components/GemstonesOffersCallout.vue';
import SocialSection from '../components/SocialSection.vue';
import DesignCollection from '../components/DesignCollection.vue';
import { bookingLink, duration, workshopName } from '../utils/workshopDesigns.js';
import { useHead } from '@unhead/vue';
import { currentWorkshopPackages, workshopOffers, pricePerPerson, formatLkr } from '../content/workshopPackages.js';
import { fetchContactFormContentFromSanity, fetchOffersPageContentFromSanity, fetchSocialContentFromSanity } from '../utils/sanity';

const route = useRoute();
const request = ref(null);
const makers = ref(1);
watch(() => route.query.makers, value => {
    makers.value = ['2','3'].includes(value) ? Number(value) : 1;
}, {immediate:true});
const comparisonRows = [
    { label: 'Sterling silver', values: { essential:'3 g', signature:'5 g', ceremony:'8 g' } },
    { label: 'One stone', values: { essential:'Extra', signature:'LKR 5,000', ceremony:'LKR 8,000' } },
    { label: 'Standard setting', values: { essential:'Extra', signature:'Included', ceremony:'Included' } },
    { label: 'Engraving', values: { essential:'Ask us', signature:'Ask us', ceremony:'Included' } }
];

const cmsOffersContent = ref(initialContent('OFFERS_PAGE_QUERY') ?? {});
const cmsFormContent = ref(initialContent('CONTACT_FORM_QUERY') ?? {});
const cmsSocialContent = ref(initialContent('SOCIAL_QUERY') ?? {});

const packagesSectionContent = computed(() => ({
    eyebrow: cmsOffersContent.value?.packagesSection?.eyebrow ?? '',
    heading: cmsOffersContent.value?.packagesSection?.heading?.replace(/^Choose Your Ring-Making Workshop$/i, 'Choose your workshop') || 'Choose your workshop',
    description: cmsOffersContent.value?.pricingExplanation ?? ''
}));

const packagesContent = computed(() => (
    currentWorkshopPackages(cmsOffersContent.value?.packages)
));
useHead(() => {
    const url = 'https://www.theringexperience.lk/ouroffers/';
    const offers = workshopOffers(packagesContent.value, url);
    return { script: offers.length ? [{
        key: 'workshop-offers',
        type: 'application/ld+json',
        textContent: JSON.stringify({
            '@context': 'https://schema.org', '@type': 'OfferCatalog',
            name: 'Private ring-making workshops in Negombo', url,
            itemListElement: offers
        }).replaceAll('<', '\\u003c')
    }] : [] };
});
const gemstonesCalloutContent = computed(() => ({
    eyebrow: cmsOffersContent.value?.gemstonesLink?.eyebrow || 'Gemstones',
    heading: cmsOffersContent.value?.gemstonesLink?.heading || 'Discover our gemstones',
    description: cmsOffersContent.value?.gemstonesLink?.description || '',
    buttonLabel: cmsOffersContent.value?.gemstonesLink?.buttonLabel || 'Explore gemstones',
    buttonLink: cmsOffersContent.value?.gemstonesLink?.buttonLink || '/gemstones'
}));

onMounted(async () => {
    const [sanityOffers, sanityForm, sanitySocial] = await Promise.all([
        fetchOffersPageContentFromSanity(),
        fetchContactFormContentFromSanity(),
        fetchSocialContentFromSanity()
    ]);

    cmsOffersContent.value = sanityOffers ?? cmsOffersContent.value;
    cmsFormContent.value = sanityForm ?? cmsFormContent.value;
    cmsSocialContent.value = sanitySocial ?? cmsSocialContent.value;

    const match = packagesContent.value.find(pkg => pkg.name === route.query.package);
    if (match) { await nextTick(); request.value?.askAbout(match.key); }

});
</script>
<style scoped>
.offers-request { display:grid; grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr); gap:3rem; padding-block:clamp(2rem,5vw,5rem); align-items:start; border-top:1px solid var(--color-border); }
.offers-request h2 { margin:.75rem 0 1rem; }
.offers-request p:last-child { max-width:24rem; color:var(--color-mutedbrown); font-size:1rem; }
@media(max-width:975px) { .offers-request { width:min(92%,620px); grid-template-columns:minmax(0,1fr); gap:1rem; } .offers-request p:last-child { display:none; } }

.offer-intro,.compare-top { display:flex; align-items:end; justify-content:space-between; gap:1rem; }
.offer-links { flex-shrink:0; color:var(--color-mutedbrown); font-size:.84rem; display:flex; align-items:center; gap:1rem; }
.offer-intro a { flex-shrink:0; }
@media(max-width:1000px) { .offer-links { flex-direction:column; gap:0; align-items:end; } }
.compare { background:#f2eadf; margin-top:clamp(2.8rem,7vw,7rem); padding-block:clamp(2.8rem,6vw,5.5rem); }
.compare-top { margin-bottom:1rem; }
.makers { display:flex; padding:.2rem; background:#fffaf2; border:1px solid var(--color-border); border-radius:2rem; }
.makers button { flex:1 0 auto; padding:0 1rem; min-height:44px; font-size:.83rem; border-radius:2rem; cursor:pointer; }
.makers button[aria-pressed=true] { background:var(--color-darkbrown); color:white; }
.comparison { table-layout:fixed; width:100%; border-collapse:collapse; text-align:center; font-variant-numeric:tabular-nums; }
.comparison th { padding:.9rem 0; font:400 clamp(1rem,2.8vw,1.85rem)/1.25 var(--atelier-serif); }
.comparison tr { border-bottom:1px solid #64442730; }
.comparison td { font-size:clamp(.75rem,2.9vw,1.05rem); line-height:1.5; padding:.66rem .12rem; }
.comparison small { display:block; font-size:clamp(.65rem,2.7vw,.8rem); color:var(--color-mutedbrown); }
.comparison strong { font-weight:600; }
.compare-note { max-width:52rem; font-size:.88rem; line-height:1.65; color:var(--color-mutedbrown); margin-top:1.3rem; }
.compare-note + article { margin-top:2rem; border-top:1px solid var(--color-border); }
.offer-card { border-bottom:1px solid var(--color-border); }
.offer-card summary { cursor:pointer; display:grid; grid-template-columns:1fr auto auto; gap:1rem; align-items:center; padding:1.2rem 0; }
.offer-card summary::-webkit-details-marker { display:none; }
.offer-card summary span:first-child { font:400 clamp(1.3rem,2.4vw,1.85rem)/1.25 var(--atelier-serif); }
.offer-card summary::after { content:'+'; font-size:1.35rem; }
.offer-card details[open] summary::after { content:'−'; }
@media(max-width:760px) {
  .offer-intro,.compare-top { display:block; }
  .offer-intro { margin-bottom:.2rem; }
  .offer-links { flex-direction:row; align-items:center; justify-content:space-between; font-size:.78rem; }
  .offer-intro h1 { font-size:clamp(1.68rem,7.9vw,2.8rem); }
  .offer-intro a { font-size:.8rem; }
  .makers { margin-top:1.35rem; }
  .makers button { padding-inline:.5rem; }
  .offer-card summary { grid-template-columns:1fr auto; gap:.3rem; }
  .offer-card summary::after { grid-column:2; grid-row:1/3; }
}
</style>
