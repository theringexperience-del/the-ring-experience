<template>
    <div id="ourOffers" ref="offersRoot" class="w-full">
        <section data-reveal class="w-full pt-28 pb-20 sm:pt-32 sm:pb-24 lg:pt-36 lg:pb-28">
            <div class="mx-auto w-11/12 sm:w-10/12">
                <div class="mx-auto max-w-3xl text-center">
                    <p class="text-xs tracking-[0.2em] text-(--color-mutedbrown) uppercase">{{ packagesSectionContent.eyebrow }}</p>
                    <h1 class="mt-3 font-display text-5xl leading-tight text-(--color-brown) sm:text-6xl">{{ packagesSectionContent.heading }}</h1>
                    <p class="mx-auto mt-4 max-w-2xl text-base text-(--color-brown) sm:text-lg" style="opacity: 0.85;">
                        {{ packagesSectionContent.description }}
                    </p>
                </div>

                <div class="mx-auto mt-8 h-px w-24 bg-(--color-noisette)"></div>

                <div class="mt-10 grid grid-cols-1 gap-6 lg:gap-8">
                    <article v-for="pkg in packagesContent" :key="pkg.key || pkg.name"
                        class="offer-card rounded-sm border bg-white/74 p-7 sm:p-8 lg:p-10"
                        :style="{ borderColor: pkg.key === 'signature' ? '#B08942' : 'color-mix(in srgb, var(--color-darkbrown) 18%, transparent)', background: pkg.key === 'signature' ? '#FFF9ED' : undefined }">
                        <div class="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                            <div class="max-w-[60ch]">
                                <p class="text-xs tracking-[0.14em] text-(--color-mutedbrown) uppercase">{{ pkg.tag }}</p>
                                <h2 class="mt-2 font-display text-4xl leading-tight text-(--color-brown)">{{ pkg.name }}</h2>
                                <p class="mt-2 text-sm tracking-[0.08em] text-(--color-noisette) uppercase">{{ pkg.duration }}</p>
                                <p class="mt-4 text-base leading-relaxed text-(--color-brown)" style="opacity: 0.9;">
                                    {{ pkg.fullDescription || pkg.summary }}
                                </p>
                                <p v-if="pkg.idealFor" class="mt-4 text-sm text-(--color-mutedbrown)">
                                    Ideal for: <span class="text-(--color-brown)">{{ pkg.idealFor }}</span>
                                </p>
                                <ul v-if="pkg.highlights?.length" class="mt-4 grid gap-2 text-sm text-(--color-brown)">
                                    <li v-for="highlight in pkg.highlights" :key="`${pkg.key}-${highlight}`">- {{ highlight }}</li>
                                </ul>
                            </div>
                            <div class="flex shrink-0 flex-col items-start gap-3 lg:items-end">
                                <Button type="button" @click="focusFormForPackage(pkg.name)">{{ pkg.buttonLabel }}</Button>
                                <RouterLink :to="{ path: '/bookexperience/', query: { package: pkg.name } }" class="ui-button ui-button-outline inline-flex min-h-12 items-center justify-center px-6 py-3">Check availability</RouterLink>
                            </div>
                        </div>
                    </article>
                </div>
            </div>
        </section>

        <section aria-label="Ring-making workshop in Negombo" class="mx-auto w-11/12 max-w-5xl py-12 text-(--color-darkbrown) sm:w-10/12">
            <h2 class="font-display text-3xl">Make your own ring in Negombo, Sri Lanka</h2>
            <p class="mt-4 leading-relaxed">Our private jewellery-making workshops welcome beginners, couples and travellers. Design a personal sterling-silver ring with guidance from a local artisan, explore optional gemstones, and take home your finished piece. Visit The Ring Experience at 63/1 Porutota Road, Negombo.</p>
            <p class="mt-4 text-sm"><RouterLink to="/ring-making-guide/" class="underline">How ring making works</RouterLink> · <RouterLink to="/journal/make-your-own-wedding-rings-sri-lanka/" class="underline">Wedding band costs for two</RouterLink> · <RouterLink to="/things-to-do-in-negombo/" class="underline">Explore Negombo activities</RouterLink> · <RouterLink to="/bookexperience/" class="underline">Request a workshop</RouterLink></p>
        </section>
        <section id="offers-form" data-reveal class="w-full bg-(--color-lightbeige) py-20 sm:py-24 lg:py-28">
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
import { useRevealAnimations } from '../composables/useRevealAnimations';
import { submitLead } from '../utils/leads';
import { useHead } from '@unhead/vue';
import { currentWorkshopPackages, workshopOffers } from '../content/workshopPackages.js';
import { phoneCodes } from '../utils/phoneCodes';
import { fetchContactFormContentFromSanity, fetchOffersPageContentFromSanity, fetchSocialContentFromSanity } from '../utils/sanity';

const route = useRoute();
const packageField = ref(null);
const offersRoot = ref(null);
const { setupRevealAnimations } = useRevealAnimations(offersRoot, { selectors: ['[data-reveal]', '.offer-card'], start: 'top 86%' });

const cmsOffersContent = ref(initialContent('OFFERS_PAGE_QUERY') ?? {});
const cmsFormContent = ref(initialContent('CONTACT_FORM_QUERY') ?? {});
const cmsSocialContent = ref(initialContent('SOCIAL_QUERY') ?? {});

const packagesSectionContent = computed(() => ({
    eyebrow: cmsOffersContent.value?.packagesSection?.eyebrow ?? '',
    heading: cmsOffersContent.value?.packagesSection?.heading ?? '',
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
        message: form.message || '',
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
    await nextTick();
    setupRevealAnimations();
});
</script>
