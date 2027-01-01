<template>
    <div id="gemstones" ref="gemstonesRoot" class="w-full">
        <section data-reveal class="w-full pt-28 pb-20 sm:pt-32 sm:pb-24 lg:pt-36 lg:pb-32">
            <div class="mx-auto w-11/12 sm:w-10/12">
                <div class="mx-auto max-w-3xl text-center">
                    <p class="text-xs tracking-[0.2em] text-(--color-mutedbrown) uppercase">{{ introContent.eyebrow }}</p>
                    <h1 class="mt-3 font-display text-5xl leading-tight text-(--color-brown) sm:text-6xl">{{ introContent.heading }}</h1>
                    <p class="mx-auto mt-4 max-w-2xl text-base text-(--color-brown) sm:text-lg" style="opacity: 0.85;">
                        {{ introContent.description }}
                    </p>
                    <nav aria-label="Gemstone guides" class="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-3 text-sm text-(--color-action)">
                        <a href="#live-stones" class="underline underline-offset-4">Try a Gem Lab stone in 3D</a>
                        <RouterLink to="/journal/buying-ceylon-sapphire-sri-lanka/" class="underline underline-offset-4">Choosing a Ceylon sapphire</RouterLink>
                        <RouterLink to="/ouroffers/" class="underline underline-offset-4">Gemstone workshop prices</RouterLink>
                    </nav>
                </div>

                <LiveStones />
                <p class="atelier-label text-center">Gemstone guide · Illustrative colours</p>

                <div class="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                    <article v-for="stone in gemstones" :key="stone.key || stone.name"
                        class="gem-card w-full overflow-hidden border bg-(--color-lightbeige)"
                        style="border-color: color-mix(in srgb, var(--color-darkbrown) 16%, transparent);">
                        <div class="gem-card-image stone-tone" aria-hidden="true" :style="{color: stone.tint}">
                            <svg viewBox="0 0 180 116" fill="currentColor" stroke="#fff8ec" stroke-width=".7" stroke-linejoin="round">
                                <path d="M28 39 56 12H124L152 39V77L124 104H56L28 77Z"/>
                                <path fill="#fff" opacity=".45" d="M28 39 56 12H124L110 32H70L48 47Z"/>
                                <path fill="#211503" opacity=".32" d="M152 39V77L124 104 110 84 132 69V47Z"/>
                                <path fill="#fff" opacity=".33" d="M28 77 48 69 70 84 56 104ZM152 39 132 47 110 32 124 12Z"/>
                                <path fill="#211503" opacity=".19" d="M56 104 70 84H110L124 104ZM28 39 48 47 70 32 56 12Z"/>
                                <path fill="none" d="M37 43 63 22H117L142 43V73L117 94H63L37 73ZM48 47 70 32H110L132 47V69L110 84H70L48 69Z"/>
                                <path fill="#fff" opacity=".15" d="M48 47 70 32H110L70 84 48 69Z"/>
                            </svg>
                        </div>
                        <div class="p-6 sm:p-7">
                            <p class="text-xs tracking-[0.14em] text-(--color-mutedbrown) uppercase">{{ stone.origin }}</p>
                            <h2 class="mt-2 font-display text-3xl leading-tight text-(--color-brown)">{{ stone.name }}</h2>
                            <p class="mt-2 text-sm tracking-[0.08em] text-(--color-noisette) uppercase">{{ stone.cut }}</p>
                            <p v-if="stone.meaning" class="mt-4 text-sm text-(--color-mutedbrown)">
                                Meaning: <span class="text-(--color-brown)">{{ stone.meaning }}</span>
                            </p>
                            <p class="mt-4 text-base leading-relaxed text-(--color-brown)" style="opacity: 0.86;">
                                {{ stone.description }}
                            </p>
                            <p v-if="stone.tone && stone.tone !== stone.origin && stone.tone !== stone.cut" class="mt-4 text-sm text-(--color-mutedbrown)">
                                Tone: <span class="text-(--color-brown)">{{ stone.tone }}</span>
                            </p>
                        </div>
                    </article>
                </div>
            </div>
        </section>

        <section class="bg-(--color-panel) px-[6%] py-16 text-(--color-darkbrown) sm:py-24" aria-labelledby="gem-buying-heading">
            <div class="mx-auto max-w-6xl"><p class="text-xs uppercase tracking-[.18em] text-(--color-mutedbrown)">{{ section('gem-buying').eyebrow }}</p><h2 id="gem-buying-heading" class="mt-4 max-w-4xl font-display text-4xl leading-tight sm:text-5xl">{{ section('gem-buying').heading }}</h2><CmsRichText :blocks="section('gem-buying').body?.slice(0,1)" class="mt-5 max-w-3xl leading-relaxed text-(--color-mutedbrown)"/>
                <div class="mt-10 grid gap-5 md:grid-cols-3"><article v-for="item in buyingQuestions" :key="item.key" class="border-t border-[#BFAE96] pt-5"><h3 class="font-display text-2xl">{{ item.heading }}</h3><CmsRichText :blocks="item.body" class="mt-3 leading-relaxed text-(--color-mutedbrown)"/></article></div>
                <div class="mt-9 flex flex-wrap gap-x-8 gap-y-3 text-sm text-(--color-action)"><a v-for="link in section('gem-buying').links" :key="link.href" :href="pageLink(link.href)" class="underline underline-offset-4">{{ link.label }}</a></div>
            </div>
        </section>

        <GemstonesOffersCallout :content="offersCalloutContent" />
        <SocialSection :content="cmsSocialContent" />
    </div>
</template>

<script setup>
import { pageLink } from '../utils/pageLinks.js';
import { clientFallbacks } from '../content/clientFallback.js';
import LiveStones from '../components/LiveStones.vue';
import CmsRichText from '../components/CmsRichText.vue';
import { useEditorialPage } from '../composables/useEditorialPage.js';
const { page: editorialPage, section } = useEditorialPage('/gemstones');
const buyingQuestions = computed(() => editorialPage.value?.sections?.filter(item => /^gemQuestion/.test(item.key)) ?? []);
import { initialContent } from '../utils/sanity.js';
import { computed, nextTick, onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import GemstonesOffersCallout from '../components/GemstonesOffersCallout.vue';
import SocialSection from '../components/SocialSection.vue';
import { useRevealAnimations } from '../composables/useRevealAnimations';
import { fetchGemstonesPageContentFromSanity, fetchSocialContentFromSanity } from '../utils/sanity';

const cmsGemstonesContent = ref(initialContent('GEMSTONES_PAGE_QUERY') ?? {});
const cmsSocialContent = ref(initialContent('SOCIAL_QUERY') ?? {});
const gemstonesRoot = ref(null);
const { setupRevealAnimations } = useRevealAnimations(gemstonesRoot, { selectors: ['[data-reveal]', '.gem-card'], start: 'top 88%' });

const introContent = computed(() => {
    const intro = cmsGemstonesContent.value?.intro ?? {};
    const original = clientFallbacks.GEMSTONES_PAGE_QUERY.intro;
    return {
        eyebrow: intro.eyebrow === original.eyebrow ? 'Gemstone guide · Negombo, Sri Lanka' : intro.eyebrow,
        heading: intro.heading === original.heading ? 'Choosing a gemstone for your ring' : intro.heading,
        description: intro.description === original.description
            ? 'Compare the glow of moonstone, the deep red of garnet and the blue of sapphire. Tell us how often you’ll wear the ring and your budget. We’ll check available stones, settings and prices before you choose.'
            : intro.description
    };
});
// Illustrative hues only. Listings and availability belong to the live section above.
const tones = { Moonstone:'#a1bac9', Garnet:'#842638', Amethyst:'#79579d', Aquamarine:'#75bdbf',
    Diamond:'#b0bdcb', Emerald:'#127655', Alexandrite:'#3e6365', Ruby:'#a30f39', Peridot:'#97af48',
    Sapphire:'#234892', Opal:'#a6beb8', Citrine:'#d59223' };
const gemstones = computed(() => (cmsGemstonesContent.value?.gemstones ?? [])
    .filter(stone => stone && stone.isVisible !== false)
    .map(stone => ({ ...stone, tint: tones[stone.name] || '#a28665', origin: stone.origin?.trim().replace(/Srilanka/gi, 'Sri Lanka') })));
const offersCalloutContent = computed(() => ({
    eyebrow: 'Our offers',
    heading: 'Pair your favorite stone with the right package',
    description: 'Compare all available experience formats before booking.',
    buttonLabel: 'Discover our offers',
    buttonLink: '/ouroffers/'
}));

onMounted(async () => {
    const [sanityGemstones, sanitySocial] = await Promise.all([
        fetchGemstonesPageContentFromSanity(),
        fetchSocialContentFromSanity()
    ]);
    cmsGemstonesContent.value = sanityGemstones ?? cmsGemstonesContent.value;
    cmsSocialContent.value = sanitySocial ?? cmsSocialContent.value;
    await nextTick();
    setupRevealAnimations();
});
</script>

<style scoped>
.stone-tone { display:grid; place-items:center; min-height:154px; background:#f9f2e8; }
.stone-tone svg { width:min(44%,175px); transform:rotate(-12deg); }
.gem-card {
    position: relative;
    transition: transform 0.32s ease, box-shadow 0.32s ease, border-color 0.32s ease;
}

.gem-card-image {
    transition: transform 0.48s ease;
}

@media (hover: hover) and (pointer: fine) and (min-width: 1024px) {
    .gem-card:hover {
        transform: translateY(-5px);
        box-shadow: 0 20px 45px color-mix(in srgb, var(--color-darkbrown) 18%, transparent);
        border-color: color-mix(in srgb, var(--color-noisette) 45%, transparent) !important;
    }

    .gem-card:hover .gem-card-image {
        transform: scale(1.035);
    }
}
</style>
