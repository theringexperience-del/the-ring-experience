<template>
  <a href="#main-content" class="skip-link">Skip to content</a>
  <GlobalBackground />
  <Navbar />
  <main id="main-content" tabindex="-1" class="relative z-10">
    <router-view v-slot="{ Component }">
      <transition name="page-fade" mode="out-in">
        <component :is="Component" />
      </transition>
    </router-view>
  </main>
  <Footer />
  <AnalyticsManager />
  <CookieBanner />
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useHead } from '@unhead/vue'
import AnalyticsManager from './components/AnalyticsManager.vue'
import CookieBanner from './components/CookieBanner.vue'
import Footer from './components/Footer.vue'
import GlobalBackground from './components/GlobalBackground.vue'
import Navbar from './components/Navbar.vue'
import { getJournalPost, loadJournal } from './content/journal.js'
import { fetchOffersPageContentFromSanity, initialContent } from './utils/sanity.js'
import { formatLkr, pricePerPerson } from './content/workshopPackages.js'
import { BUSINESS_SCHEMA } from './utils/businessProfile.js'

loadJournal();
const route = useRoute()
const siteUrl = 'https://www.theringexperience.lk'
const defaultOgImage = `${siteUrl}/uploads/sawing-silver-ring-negombo.jpeg`

const defaultTitle = 'The Ring Experience - Sri Lanka'
const defaultDescription =
  'Create your own sterling silver ring in Sri Lanka with natural gemstones and local craftsmanship.'

// Concise search snippets for published guides; visible article headings remain editorial.
const journalSeoTitles = {
  "buying-ceylon-sapphire-sri-lanka": "Buying Ceylon Sapphires | The Ring Experience",
  "care-for-silver-gold-and-gemstone-rings": "How to Care for Gemstone Rings | The Ring Experience",
  "commission-custom-jewellery-sri-lanka-travel": "Custom Jewellery on Your Trip | The Ring Experience",
  "creative-things-to-do-in-negombo-ring-making": "Creative Things to Do in Negombo | The Ring Experience",
  "creative-things-to-do-in-sri-lanka": "Creative Things to Do in Sri Lanka | The Ring Experience",
  "engagement-ring-design-workshop-guide": "Engagement Ring Design Guide | The Ring Experience",
  "make-a-silver-ring-in-negombo": "Make a Silver Ring in Negombo | The Ring Experience",
  "make-your-own-wedding-rings-sri-lanka": "Wedding Bands in Sri Lanka | Workshop Costs for Two",
  "ring-size-and-fit-for-a-handmade-ring": "Handmade Ring Sizing Guide | The Ring Experience",
  "silver-or-gold-for-a-handmade-ring": "Silver vs Gold Rings | The Ring Experience",
  "sri-lankan-gemstones-for-rings": "Ceylon Gemstone Buying Guide | The Ring Experience",
  "sri-lankan-jewellery-making-experience": "Ring Making Classes in Sri Lanka | Prices and What to Expect"
}
const article = computed(() => route.name === 'journalArticle' ? getJournalPost(route.params.slug) : null)
const offers = ref(initialContent('OFFERS_PAGE_QUERY'))
if (typeof window !== 'undefined') {
  watch(() => route.path, async path => {
    if (path === '/') offers.value = await fetchOffersPageContentFromSanity() ?? offers.value
  }, { immediate: true })
}
const startingPrice = computed(() => {
  const prices = (offers.value?.packages ?? []).map(pricePerPerson)
  return prices.length && prices.every(Boolean) ? formatLkr(Math.min(...prices)) : null
})
const seo = computed(() => {
  if (route.path === '/' && startingPrice.value) return {
    ...route.meta.seo,
    description: `Make a silver ring in a private workshop in Negombo, Sri Lanka, from ${startingPrice.value} per person. Beginners welcome. Take your ring home the same day.`,
  }
  return article.value ? {
    title: journalSeoTitles[route.params.slug] || `${article.value.title} | The Ring Experience`,
    description: article.value.description,
  } : (route.meta?.seo ?? {})
})
// Cloudflare Pages serves prerendered /page/index.html at /page/.
// Keep the canonical URL aligned with that public directory URL.
const canonicalPath = computed(() => route.path === '/' ? '/' : `${route.path.replace(/\/+$/, '')}/`)
const canonicalUrl = computed(() => `${siteUrl}${canonicalPath.value}`)
const ogImage = computed(() => seo.value.image || defaultOgImage)
const jsonLd = computed(() => JSON.stringify({ ...BUSINESS_SCHEMA, '@id': siteUrl + '/#studio', image: ogImage.value }))
const siteLd = JSON.stringify({
  '@context': 'https://schema.org', '@type': 'WebSite',
  '@id': siteUrl + '/#website', name: BUSINESS_SCHEMA.name, url: siteUrl + '/', publisher: { '@id': siteUrl + '/#studio' }
})
// These pages are public, stable entry points. Never copy a draft, query
// parameter, delivery destination or other guest input into metadata.
const jewelleryLd = computed(() => {
  if (!seo.value.entity) return null
  const studio = { '@id': siteUrl + '/#studio' }
  const page = canonicalUrl.value
  const entity = seo.value.entity === 'design'
    ? {
        '@type': 'WebApplication', name: 'Design Studio', url: siteUrl + '/studio/',
        applicationCategory: 'DesignApplication', operatingSystem: 'Web browser',
        publisher: studio, featureList: ['3D ring design', 'Photo reference', 'Ring sketching', 'Paired rings']
      }
    : {
        '@type': 'Service', name: 'Custom jewellery in Sri Lanka', url: page,
        serviceType: 'Bespoke jewellery design and making', provider: studio,
        availableChannel: { '@type': 'ServiceChannel', serviceUrl: page + '#enquire' }
      }
  return JSON.stringify({
    '@context': 'https://schema.org', '@type': 'WebPage',
    '@id': page + '#page', name: seo.value.title, url: page,
    isPartOf: { '@id': siteUrl + '/#website' }, publisher: studio,
    mainEntity: {
      ...entity, '@id': page + '#offering', description: seo.value.description,
      image: ogImage.value, mainEntityOfPage: { '@id': page + '#page' }
    },
  })
})
const breadcrumbLd = computed(() => article.value ? JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'The Ring Experience', item: siteUrl + '/' },
    { '@type': 'ListItem', position: 2, name: 'The Journal', item: siteUrl + '/journal/' },
    { '@type': 'ListItem', position: 3, name: article.value.title, item: canonicalUrl.value }
  ]
}) : null)
const articleLd = computed(() => article.value ? JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'BlogPosting',
  headline: article.value.title,
  description: article.value.description,
  datePublished: article.value.published,
  image: ogImage.value,
  author: { '@type': 'Organization', name: 'The Ring Experience', url: siteUrl },
  publisher: { '@type': 'Organization', name: 'The Ring Experience', url: siteUrl },
  mainEntityOfPage: canonicalUrl.value,
}) : null)

// Static HTML exposes article data before JavaScript; Unhead owns the live tag after hydration.
onMounted(() => document.querySelectorAll('#prerender-article-jsonld, #prerender-page-jsonld, [data-prerender-seo]').forEach(tag => tag.remove()))

useHead(() => ({
  title: seo.value.title || defaultTitle,
  meta: [
    { name: 'description', content: seo.value.description || defaultDescription },
    { name: 'robots', content: (route.name === 'notFound' || (route.name === 'journalArticle' && !article.value)) ? 'noindex' : 'index, follow, max-image-preview:large' },
    { property: 'og:site_name', content: 'The Ring Experience' },
    { property: 'og:type', content: article.value ? 'article' : 'website' },
    { property: 'og:title', content: seo.value.title || defaultTitle },
    {
      property: 'og:description',
      content: seo.value.description || defaultDescription,
    },
    { property: 'og:locale', content: 'en_US' },
    { property: 'og:url', content: canonicalUrl.value },
    { property: 'og:image', content: ogImage.value },
    {
      property: 'og:image:alt',
      content: seo.value.imageAlt || 'Sterling silver ring-making experience in Sri Lanka',
    },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: seo.value.title || defaultTitle },
    {
      name: 'twitter:description',
      content: seo.value.description || defaultDescription,
    },
    { name: 'twitter:image', content: ogImage.value },
  ],
  link: [
    { rel: 'canonical', href: canonicalUrl.value },
    { rel: 'alternate', hreflang: 'en', href: canonicalUrl.value },
    { rel: 'alternate', type: 'application/rss+xml', title: 'The Ring Experience Journal', href: `${siteUrl}/journal/feed.xml` },
  ],
  script: [
    {
      key: 'organization-jsonld',
      type: 'application/ld+json',
      textContent: jsonLd.value,
    },
    ...(route.path === '/' ? [{ key: 'website-jsonld', type: 'application/ld+json', textContent: siteLd }] : []),
    ...(jewelleryLd.value ? [{ key: 'jewellery-jsonld', type: 'application/ld+json', textContent: jewelleryLd.value }] : []),
    ...(breadcrumbLd.value ? [{ key: 'breadcrumb-jsonld', type: 'application/ld+json', textContent: breadcrumbLd.value }] : []),
    ...(articleLd.value ? [{ key: 'article-jsonld', type: 'application/ld+json', textContent: articleLd.value }] : []),
  ],
}))
</script>

<style scoped>
.page-fade-enter-active,
.page-fade-leave-active {
  transition: opacity .14s ease, transform .14s ease;
}

.page-fade-enter-from,
.page-fade-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

@media (max-width: 767px) {
  .page-fade-enter-active,
  .page-fade-leave-active {
    transition: none;
  }

  .page-fade-enter-from,
  .page-fade-leave-to {
    opacity: 1;
    transform: none;
  }
}
</style>
