<template>
    <section v-if="hasContent" id="followus" data-reveal class="relative w-full overflow-hidden py-20 sm:py-24 lg:py-28">
        <div class="pointer-events-none absolute inset-0">
            <div class="parallax-bg absolute inset-0 bg-cover bg-center" :style="backgroundStyle"></div>
            <div class="absolute inset-0 bg-(--color-darkbrown)" style="opacity: 0.64;"></div>
            <div class="absolute inset-0"
                style="background: linear-gradient(to bottom, color-mix(in srgb, var(--color-darkbrown) 42%, transparent), color-mix(in srgb, var(--color-darkbrown) 78%, transparent));">
            </div>
        </div>
        <div class="relative mx-auto w-11/12 max-w-4xl text-center text-(--color-lightbeige) sm:w-10/12">
            <p class="text-xs tracking-[0.2em] uppercase" style="opacity: 0.78;">{{ mergedContent.eyebrow }}</p>
            <h2 class="mt-3 font-display text-4xl leading-tight sm:text-5xl">
                {{ mergedContent.heading }}
            </h2>
            <p class="mx-auto mt-4 max-w-2xl text-base sm:text-lg" style="opacity: 0.88;">
                {{ mergedContent.description }}
            </p>
            <div class="mx-auto mt-7 h-px w-24 bg-(--color-noisette)"></div>
            <div class="mt-8 flex flex-wrap items-center justify-center gap-3">
                <SocialLink network="Instagram" class="profile" />
                <SocialLink network="TikTok" class="profile" />
                <a v-for="social in otherLinks" :key="social.label" :href="social.href" target="_blank"
                    rel="noopener noreferrer" class="group text-base tracking-[0.08em] uppercase sm:text-lg">
                    <span class="transition-all duration-300 ease-out group-hover:italic">{{ social.label }}</span>
                    <span class="mt-1 block h-px origin-left scale-x-0 bg-(--color-noisette) transition-transform duration-300 group-hover:scale-x-100"></span>
                </a>
            </div>
        </div>
    </section>
</template>

<script setup>
import { computed } from 'vue';
const defaultHeroImage = '/uploads/negombo-ring-making-bench.webp';
import { toWebImage } from '../utils/sanity';
import SocialLink from './SocialLink.vue';

const props = defineProps({
    content: {
        type: Object,
        default: () => ({})
    }
});

const mergedContent = computed(() => ({
    eyebrow: props.content?.eyebrow ?? '',
    heading: props.content?.heading ?? '',
    description: props.content?.description ?? '',
    backgroundImage: props.content?.backgroundImage ?? defaultHeroImage,
    links: Array.isArray(props.content?.links) ? props.content.links.filter((link) => link?.label && link?.href) : []
}));

// The site's profile links replace older QR links in the social section.
const otherLinks = computed(() => mergedContent.value.links.filter(link =>
    !/^(instagram|tiktok)$/i.test(link.label.trim()) &&
    !/^https?:\/\/(?:[\w-]+\.)*(instagram|tiktok)\.com(?:\/|$)/i.test(link.href)
));

const hasContent = computed(() => (
    Boolean(mergedContent.value.eyebrow || mergedContent.value.heading || mergedContent.value.description || mergedContent.value.links.length)
));

const backgroundStyle = computed(() => ({
    backgroundImage: `url(${toWebImage(mergedContent.value.backgroundImage, { width: 1600, quality: 74 })})`
}));
</script>

<style scoped>
.profile { border:1px solid #ffffff99; border-radius:999px; padding:.5rem 1.2rem; font-size:.94rem; font-weight:500; }
.profile:hover { background:#ffffff14; }
</style>
