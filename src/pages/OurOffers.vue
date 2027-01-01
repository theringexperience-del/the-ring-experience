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
                                <RouterLink :to="bookingLink(pkg, null, makers)" :aria-label="'Enquire about ' + pkg.name" class="atelier-text-link">Enquire →</RouterLink>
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
                                <button type="button" class="ui-button ui-button-outline min-h-12 px-6" @click="focusFormForPackage(pkg.name)">Ask a question</button>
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
        <section id="offers-form" class="w-full bg-(--color-panel) py-12 sm:py-16">
            <div class="mx-auto w-11/12 sm:w-10/12">
                <div class="mx-auto max-w-3xl text-center">
                    <p class="text-xs tracking-[0.2em] text-(--color-mutedbrown) uppercase">{{ mergedFormContent.eyebrow }}</p>
                    <h2 class="mt-3 font-display text-4xl leading-tight text-(--color-brown) sm:text-5xl">{{ mergedFormContent.heading }}</h2>
                    <p class="mx-auto mt-4 max-w-2xl text-base text-(--color-brown) sm:text-lg" style="opacity: 0.85;">
                        {{ mergedFormContent.description }}
                    </p>
                </div>

                <div class="mx-auto mt-8 h-px w-24 bg-(--color-noisette)"></div>

                <form class="mx-auto mt-10 grid max-w-4xl grid-cols-1 gap-4 md:grid-cols-2" @submit.prevent="submitByEmail">
                    <label class="flex min-w-0 flex-col gap-2">
                        <span class="text-sm font-medium text-(--color-brown)">Package</span>
                        <select ref="packageField" v-model="form.packageName" required
                            class="h-11 min-w-0 rounded-sm border border-[#7B6248]/45 bg-white px-3 text-(--color-brown) outline-none focus:border-(--color-noisette) focus:ring-2 focus:ring-[#B08942]/35">
                            <option value="" disabled>Select a package</option>
                            <option v-for="pkg in packageOptions" :key="pkg" :value="pkg">{{ pkg }}</option>
                        </select>
                    </label>
                    <label class="flex min-w-0 flex-col gap-2">
                        <span class="text-sm font-medium text-(--color-brown)">Name</span>
                        <input v-model.trim="form.name" required type="text"
                            class="h-11 min-w-0 rounded-sm border border-[#7B6248]/45 bg-white px-3 text-(--color-brown) outline-none focus:border-(--color-noisette) focus:ring-2 focus:ring-[#B08942]/35">
                    </label>
                    <label class="flex min-w-0 flex-col gap-2">
                        <span class="text-sm font-medium text-(--color-brown)">Email</span>
                        <input v-model.trim="form.email" required type="email"
                            class="h-11 min-w-0 rounded-sm border border-[#7B6248]/45 bg-white px-3 text-(--color-brown) outline-none focus:border-(--color-noisette) focus:ring-2 focus:ring-[#B08942]/35">
                    </label>
                    <label class="flex min-w-0 flex-col gap-2">
                        <span class="text-sm font-medium text-(--color-brown)">Phone / WhatsApp</span>
                        <div class="grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)] gap-2">
                            <select v-model="form.phoneCode"
                                class="h-11 min-w-0 rounded-sm border border-[#7B6248]/45 bg-white px-2 text-sm text-(--color-brown) outline-none focus:border-(--color-noisette) focus:ring-2 focus:ring-[#B08942]/35">
                                <option v-for="code in phoneCodes" :key="code.value" :value="code.value">{{ code.label }}</option>
                            </select>
                            <input v-model.trim="form.phoneNumber" type="tel" placeholder="Phone number"
                                class="h-11 min-w-0 rounded-sm border border-[#7B6248]/45 bg-white px-3 text-(--color-brown) outline-none focus:border-(--color-noisette) focus:ring-2 focus:ring-[#B08942]/35">
                        </div>
                    </label>
                    <label class="flex min-w-0 flex-col gap-2">
                        <span class="text-sm font-medium text-(--color-brown)">Preferred date</span>
                        <input v-model="form.preferredDate" type="date" :min="todayInColombo"
                            class="h-11 min-w-0 rounded-sm border border-[#7B6248]/45 bg-white px-3 text-(--color-brown) outline-none focus:border-(--color-noisette) focus:ring-2 focus:ring-[#B08942]/35">
                    </label>
                    <label class="md:col-span-2 flex flex-col gap-2">
                        <span class="text-sm font-medium text-(--color-brown)">Message</span>
                        <textarea v-model.trim="form.message" rows="5"
                            class="rounded-sm border border-[#7B6248]/45 bg-white px-3 py-2 text-(--color-brown) outline-none focus:border-(--color-noisette) focus:ring-2 focus:ring-[#B08942]/35"></textarea>
                    </label>
                    <label class="md:col-span-2 flex items-start gap-3">
                        <input v-model="form.newsletterConsent" type="checkbox"
                            class="mt-1 h-4 w-4 rounded border-[#7B6248]/45 text-(--color-noisette) focus:ring-[#B08942]/35">
                        <span class="text-sm text-(--color-brown)" style="opacity: 0.9;">{{ mergedFormContent.newsletterConsentLabel }}</span>
                    </label>
                    <div class="md:col-span-2 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <p class="text-xs text-(--color-mutedbrown)">{{ mergedFormContent.privacyNote }}</p>
                        <Button type="submit" :disabled="isSubmitting">{{ isSubmitting ? 'Sending...' : mergedFormContent.submitLabel }}</Button>
                    </div>
                    <p v-if="submitMessage" class="md:col-span-2 text-sm" :class="submitState === 'error' ? 'text-red-700' : 'text-(--color-brown)'">
                        {{ submitMessage }}
                    </p>
                </form>
            </div>
        </section>

        <GemstonesOffersCallout :content="gemstonesCalloutContent" />
        <SocialSection :content="cmsSocialContent" />
    </div>
</template>

<script setup>
import { initialContent } from '../utils/sanity.js';
import { computed, nextTick, onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import Button from '../components/Button.vue';
import GemstonesOffersCallout from '../components/GemstonesOffersCallout.vue';
import SocialSection from '../components/SocialSection.vue';
import DesignCollection from '../components/DesignCollection.vue';
import { bookingLink, duration, workshopName } from '../utils/workshopDesigns.js';
import { submitLead } from '../utils/leads';
import { useHead } from '@unhead/vue';
import { currentWorkshopPackages, workshopOffers, pricePerPerson, formatLkr } from '../content/workshopPackages.js';
import { phoneCodes } from '../utils/phoneCodes';
import { fetchContactFormContentFromSanity, fetchOffersPageContentFromSanity, fetchSocialContentFromSanity } from '../utils/sanity';

const route = useRoute();
const packageField = ref(null);
const makers = ref(1);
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
const packageOptions = computed(() => packagesContent.value.map((pkg) => pkg.name).filter(Boolean));
const mergedFormContent = computed(() => ({
    enabled: cmsFormContent.value?.enabled ?? true,
    eyebrow: cmsFormContent.value?.eyebrow ?? '',
    heading: cmsFormContent.value?.heading ?? '',
    description: cmsFormContent.value?.description ?? '',
    submitLabel: cmsFormContent.value?.submitLabel ?? 'Send request',
    privacyNote: cmsFormContent.value?.privacyNote ?? '',
    newsletterConsentLabel: cmsFormContent.value?.newsletterConsentLabel ?? 'I consent to store my email and phone for newsletter and updates.'
}));
const gemstonesCalloutContent = computed(() => ({
    eyebrow: cmsOffersContent.value?.gemstonesLink?.eyebrow || 'Gemstones',
    heading: cmsOffersContent.value?.gemstonesLink?.heading || 'Discover our gemstones',
    description: cmsOffersContent.value?.gemstonesLink?.description || '',
    buttonLabel: cmsOffersContent.value?.gemstonesLink?.buttonLabel || 'Explore gemstones',
    buttonLink: cmsOffersContent.value?.gemstonesLink?.buttonLink || '/gemstones'
}));

const todayInColombo = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

const form = reactive({
    packageName: '',
    name: '',
    email: '',
    phoneCode: '+94',
    phoneNumber: '',
    preferredDate: '',
    message: '',
    newsletterConsent: false
});
const isSubmitting = ref(false);
const submitState = ref('idle');
const submitMessage = ref('');

const getFullPhone = () => {
    const number = (form.phoneNumber || '').trim();
    return number ? `${form.phoneCode} ${number}` : '';
};

const scrollToOffersForm = ({ behavior = 'smooth' } = {}) => {
    const formSection = document.getElementById('offers-form');
    if (!formSection) return;
    const navbarHeight = document.querySelector('header')?.getBoundingClientRect().height ?? 84;
    const targetTop = window.scrollY + formSection.getBoundingClientRect().top - navbarHeight - 18;
    window.scrollTo({ top: Math.max(targetTop, 0), behavior });
};

const applyPackageFromRoute = async () => {
    const selectedPackage = typeof route.query.package === 'string' ? route.query.package : '';
    if (!selectedPackage || !packageOptions.value.includes(selectedPackage)) return;
    form.packageName = selectedPackage;
    await nextTick();
    scrollToOffersForm();
    packageField.value?.focus({ preventScroll: true });
};

const focusFormForPackage = async (packageName) => {
    form.packageName = packageName;
    await nextTick();
    scrollToOffersForm();
    packageField.value?.focus({ preventScroll: true });
};

const submitByEmail = async () => {
    if (isSubmitting.value) return;
    isSubmitting.value = true;
    submitState.value = 'idle';
    submitMessage.value = '';

    const saved = await submitLead({
        source: 'our-offers',
        packageName: form.packageName,
        name: form.name,
        email: form.email,
        phone: getFullPhone(),
        preferredDate: form.preferredDate || '',
        message: [`Number of makers: ${makers.value}`, form.message].filter(Boolean).join('\n'),
        newsletterConsent: Boolean(form.newsletterConsent)
    });

    if (!saved) {
        submitState.value = 'error';
        submitMessage.value = 'Your request was not sent. Please try again or contact us on WhatsApp at +94 76 901 2344.';
        isSubmitting.value = false;
        return;
    }

    submitState.value = 'success';
    submitMessage.value = 'Request received. We will reply with availability and details. Your session is confirmed once we agree the booking with you.';
    form.name = '';
    form.email = '';
    form.phoneNumber = '';
    form.preferredDate = '';
    form.message = '';
    form.newsletterConsent = false;
    isSubmitting.value = false;
};

onMounted(async () => {
    const [sanityOffers, sanityForm, sanitySocial] = await Promise.all([
        fetchOffersPageContentFromSanity(),
        fetchContactFormContentFromSanity(),
        fetchSocialContentFromSanity()
    ]);

    cmsOffersContent.value = sanityOffers ?? cmsOffersContent.value;
    cmsFormContent.value = sanityForm ?? cmsFormContent.value;
    cmsSocialContent.value = sanitySocial ?? cmsSocialContent.value;

    await applyPackageFromRoute();

});
</script>
<style scoped>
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
