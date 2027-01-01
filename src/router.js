import { createRouter, createWebHistory, createMemoryHistory, START_LOCATION } from 'vue-router'
import { DESIGN_STUDIO_URL, isStudioLink } from './utils/pageLinks.js'

const Homepage = () => import('./pages/Homepage.vue')
const AboutUs = () => import('./pages/AboutUs.vue')
const OurOffers = () => import('./pages/OurOffers.vue')
const DesignARing = () => import('./pages/DesignARing.vue')
const CustomJewellery = () => import('./pages/CustomJewellery.vue')
const Gemstones = () => import('./pages/Gemstones.vue')
const Gallery = () => import('./pages/Gallery.vue')
const Furnace = () => import('./pages/Furnace.vue')
const BookExperience = () => import('./pages/BookExperience.vue')
const FaqPage = () => import('./pages/FaqPage.vue')
const PrivacyPolicy = () => import('./pages/PrivacyPolicy.vue')
const CookiePolicy = () => import('./pages/CookiePolicy.vue')
const RingMakingGuide = () => import('./pages/RingMakingGuide.vue')
const ThingsToDoNegombo = () => import('./pages/ThingsToDoNegombo.vue')
const NearColomboAirport = () => import('./pages/NearColomboAirport.vue')
const NegomboCouples = () => import('./pages/NegomboCouples.vue')
const Journal = () => import('./pages/Journal.vue')
const JournalArticle = () => import('./pages/JournalArticle.vue')

const NotFound = () => import('./pages/NotFound.vue')

const routes = [
  {
    path: '/',
    component: Homepage,
    meta: {
      seo: {
        title: 'Ring Making in Negombo, Sri Lanka | The Ring Experience',
        description:
          'Make a silver ring with a local jeweller in Negombo, Sri Lanka. Private workshops for beginners and couples. Choose your finish and take your ring home.',
      },
    },
  },
  {
    path: '/ouroffers',
    component: OurOffers,
    meta: {
      seo: {
        title: 'Ring Making Workshop Prices in Negombo, Sri Lanka',
        description:
          'Compare prices, duration and silver included in each Negombo ring-making workshop. See gemstone allowances, setting costs and engraving options.',
      },
    },
  },
  {
    path: '/ring-making-guide',
    component: RingMakingGuide,
    meta: {
      seo: {
        title: 'How to Make a Sterling Silver Ring in 8 Steps | Negombo',
        description:
          'Follow eight steps with photos from our Negombo studio. See how a jeweller helps you size, shape, texture and polish a sterling silver ring.',
      },
    },
  },
  {
    path: '/things-to-do-in-negombo',
    component: ThingsToDoNegombo,
    meta: { seo: {
      title: 'Things to Do in Negombo | Half-Day and One-Day Itineraries',
      description: 'Plan a half day or a full day in Negombo, Sri Lanka. Visit the fish market, explore the lagoon, make a silver ring or catch sunset at the beach.'
    } },
  },
  {
    path: '/things-to-do-near-colombo-airport',
    component: NearColomboAirport,
    meta: { seo: {
      title: 'Things to Do Near Colombo Airport | Negombo Guide',
      description: 'How to spend a half-day or overnight stop near Bandaranaike Airport: Negombo Beach, the fish market, lagoon and a guided ring-making workshop.'
    } },
  },
  {
    path: '/things-to-do-in-negombo-for-couples',
    component: NegomboCouples,
    meta: { seo: {
      title: 'Things to Do in Negombo for Couples | Local Ideas',
      description: 'Ideas for a couples day in Negombo, Sri Lanka: make matching silver rings, explore the beach and lagoon, and plan a memorable local experience.'
    } },
  },
  {
    path: '/journal',
    component: Journal,
    meta: { seo: {
      title: 'Jewellery Making Journal | The Ring Experience Sri Lanka',
      description: 'Guides to silver, gold, gemstones, wedding and engagement rings, and hands-on jewellery making in Negombo, Sri Lanka.'
    } },
  },
  {
    path: '/journal/:slug',
    name: 'journalArticle',
    component: JournalArticle,
  },

  {
    path: '/design-a-ring',
    component: DesignARing,
    meta: { seo: {
      title: 'Design a Ring Online in 3D | The Ring Experience',
      description: 'Design your own ring from a photo, sketch or description. Edit a 3D band or pair, make it in Negombo, Sri Lanka, or request a custom jewellery quote.',
      image: 'https://www.theringexperience.lk/uploads/guest-designing-ring.webp',
      imageAlt: 'A guest sketching wave-shaped ring designs in Negombo',
      entity: 'design'
    } },
  },

  {
    path: '/custom-jewellery-sri-lanka',
    component: CustomJewellery,
    meta: { seo: {
      title: 'Custom Jewellery in Sri Lanka | Bespoke Rings in Negombo',
      description: 'Get a quote for custom wedding bands and engagement rings in Negombo. Ask about collection, delivery in Sri Lanka or international shipping.',
      image: 'https://www.theringexperience.lk/uploads/artisan-crafting-ring.webp',
      imageAlt: 'A jeweller working on a gemstone ring at The Ring Experience',
      entity: 'commission'
    } },
  },

  {
    path: '/aboutus',
    component: AboutUs,
    meta: {
      seo: {
        title: 'About Our Negombo Workshop | The Ring Experience',
        description:
          'Discover The Ring Experience, a guided jewellery workshop in Negombo where visitors design and take part in making a personal ring with an artisan.',
      },
    },
  },
  {
    path: '/gemstones',
    component: Gemstones,
    meta: {
      seo: {
        title: 'Gemstones for Rings in Sri Lanka | Sapphire to Moonstone',
        description:
          'Compare sapphire, garnet, moonstone and other gems for a custom ring in Negombo. Learn what to ask about origin, treatments, setting and care.',
      },
    },
  },
  {
    path: '/gallery',
    component: Gallery,
    meta: {
      seo: {
        title: 'Ring-Making Gallery Negombo | The Ring Experience',
        description:
          'Browse ring designs and workshop moments from The Ring Experience in Negombo, Sri Lanka. Bring your ideas to a guided jewellery-making session.',
      },
    },
  },
  {
    path: '/furnace',
    component: Furnace,
    meta: {
      seo: {
        title: 'The Furnace | The Ring Experience Sri Lanka',
        description:
          'Build a precious-metal recipe, estimate the metal price, and bring your alloy idea to The Ring Experience.',
      },
    },
  },
  {
    path: '/bookexperience',
    component: BookExperience,
    meta: {
      seo: {
        title: 'Book a Private Ring Making Workshop in Negombo',
        description:
          'Request a date for a private ring-making workshop in Negombo. Tell us your group size and design ideas. We’ll confirm availability and costs with you.',
      },
    },
  },
  {
    path: '/faq',
    component: FaqPage,
    meta: {
      seo: {
        title: 'Ring-Making Workshop FAQ | The Ring Experience',
        description:
          'Answers about making silver and gold rings in Sri Lanka: beginners, wedding bands, engagement designs, gemstones, sizing, timing and booking in Negombo.',
      },
    },
  },
  {
    path: '/privacy-policy',
    component: PrivacyPolicy,
    meta: {
      seo: {
        title: 'Privacy Policy | The Ring Experience Sri Lanka',
        description:
          'Read how The Ring Experience collects and manages personal data for bookings and website use.',
      },
    },
  },
  {
    path: '/cookie-policy',
    component: CookiePolicy,
    meta: {
      seo: {
        title: 'Cookie Policy | The Ring Experience Sri Lanka',
        description:
          'Learn how cookies are used on The Ring Experience website and how to manage your consent.',
      },
    },
  },
  { path: '/:pathMatch(.*)*', name: 'notFound', component: NotFound, meta: { seo: { title: 'Page not found | The Ring Experience', description: 'Find your way back to our jewellery workshops and custom ring design tools in Negombo.' } } },
]

const router = createRouter({
  history: typeof window === 'undefined' ? createMemoryHistory() : createWebHistory(),
  routes,
  async scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) {
      // The outgoing page leaves before the incoming page mounts. Wait for
      // its actual anchor so the first tap also works across page changes.
      const id = to.hash.slice(1)
      const deadline = performance.now() + 800
      while (!document.getElementById(id) && performance.now() < deadline) {
        await new Promise(resolve => requestAnimationFrame(resolve))
        if (router.currentRoute.value.fullPath !== to.fullPath) return false
      }
      const el = document.getElementById(id)
      if (el) return { el, top: 96, behavior: to.path === from.path ? 'auto' : 'instant' }
    }
    return { top: 0, behavior: 'instant' }
  },
})

// Cloudflare handles saved URLs. Cover client navigation from older CMS
// links and local previews without forwarding a guest's query or fragment.
router.beforeEach((to, from) => {
  if (typeof window === 'undefined' || !isStudioLink(to.path)) return
  if (from === START_LOCATION) window.location.replace(DESIGN_STUDIO_URL)
  else window.location.assign(DESIGN_STUDIO_URL)
  return false
})

export default router
