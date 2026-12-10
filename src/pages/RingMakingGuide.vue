<template>
  <article class="pb-20 text-(--color-darkbrown)">
    <header class="bg-(--color-panel) pb-16 pt-36 sm:pb-20 sm:pt-44"><div class="mx-auto w-11/12 max-w-5xl sm:w-10/12"><p class="text-xs tracking-[.2em] text-(--color-action) uppercase">{{ section('hero').eyebrow }}</p><h1 class="mt-5 max-w-4xl font-display text-5xl leading-[1.05] sm:text-6xl lg:text-7xl">{{ section('hero').heading }}</h1><CmsRichText :blocks="section('hero').body" class="mt-7 max-w-2xl text-lg leading-relaxed text-(--color-mutedbrown)"/></div></header>
    <div class="mx-auto grid w-11/12 max-w-5xl gap-12 pt-16 sm:w-10/12 lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-20">
      <div class="space-y-14 text-base leading-[1.8] sm:text-lg">
        <section id="silver-ring-steps" aria-labelledby="silver-ring-steps-heading" class="scroll-mt-32">
          <p class="text-xs uppercase tracking-[.18em] text-(--color-action)">From strip to finished band</p>
          <h2 id="silver-ring-steps-heading" class="mt-3 font-display text-3xl leading-tight sm:text-4xl">How to make a sterling silver ring: 8 steps</h2>
          <p class="mt-5">A plain silver band begins as a flat strip. You measure it, cut and shape it, join the ends, then refine the fit and finish. The inside edge matters as much as the surface: a ring can look finished and still feel sharp on your finger.</p>
          <p class="mt-4">This is the usual sequence for a simple fabricated band. A cast ring or an intricate stone-set ring follows a different sequence. At our Negombo workshop, the jeweller helps you choose a design that fits your time and explains which steps you can do at the bench.</p>
          <p class="mt-4"><strong>What’s on the bench:</strong> a ring sizer, sterling silver strip, a jeweller’s saw and file, a ring mandrel and mallet, soldering equipment, and abrasives for the finish.</p>
          <ol class="mt-8 list-decimal space-y-7 pl-6 marker:font-semibold marker:text-(--color-action)">
            <li v-for="step in silverSteps" :key="step[0]" class="border-t border-(--color-border) pt-5 pl-2">
              <h3 class="font-display text-2xl leading-snug">{{ step[0] }}</h3>
              <p class="mt-2">{{ step[1] }}</p>
            </li>
          </ol>
          <p class="mt-6 text-sm text-(--color-mutedbrown)">Further reading: <a class="underline underline-offset-4" href="https://www.gia.edu/bench-tip-how-to-use-the-conduction-soldering-technique">GIA’s bench soldering guidance</a> and <RouterLink class="underline underline-offset-4" to="/journal/care-for-silver-gold-and-gemstone-rings">our ring-care guide</RouterLink>.</p>
        </section>
        <section v-for="item in guideSections" :id="item.key" :key="item.key"><h2 class="font-display text-3xl leading-tight sm:text-4xl">{{ item.heading }}</h2><CmsRichText :blocks="item.body" class="mt-5"/></section>
        <section id="ring-making-questions" aria-labelledby="ring-making-questions-heading" class="scroll-mt-32">
          <h2 id="ring-making-questions-heading" class="font-display text-3xl leading-tight sm:text-4xl">Questions before you make a ring</h2>
          <div class="mt-5 divide-y divide-(--color-border) border-y border-(--color-border)">
            <div v-for="question in ringQuestions" :key="question[0]" class="py-5">
              <h3 class="font-display text-2xl leading-snug">{{ question[0] }}</h3>
              <p class="mt-2">{{ question[1] }}</p>
              <RouterLink v-if="question[2] && nextLinks[question[2]].to" :to="nextLinks[question[2]].to" class="mt-2 inline-block text-sm font-medium text-(--color-action) underline underline-offset-4">{{ nextLinks[question[2]].label }}</RouterLink>
              <a v-else-if="question[2]" :href="nextLinks[question[2]].href" class="mt-2 inline-block text-sm font-medium text-(--color-action) underline underline-offset-4">{{ nextLinks[question[2]].label }}</a>
            </div>
          </div>
          <div class="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-(--color-action)">
            <RouterLink to="/design-your-ring" class="underline underline-offset-4">Sketch your ring before your visit</RouterLink>
            <RouterLink to="/gallery" class="underline underline-offset-4">See rings made in the studio</RouterLink>
            <RouterLink to="/faq" class="underline underline-offset-4">More workshop FAQs</RouterLink>
          </div>
        </section>
        <aside class="border border-(--color-border) bg-(--color-panel) p-7 sm:p-9"><p class="text-xs tracking-[.18em] text-(--color-action) uppercase">{{ section('closing').eyebrow }}</p><h2 class="mt-3 font-display text-3xl">{{ section('closing').heading }}</h2><CmsRichText :blocks="section('closing').body" class="mt-3"/><RouterLink v-for="link in section('closing').links" :key="link.href" :to="link.href" class="ui-button ui-button-solid mt-6 inline-block px-6 py-3">{{ link.label }}</RouterLink></aside>
      </div>
      <nav aria-label="On this page" class="order-first self-start border-t border-(--color-border) lg:order-none pt-5 text-sm text-(--color-mutedbrown) lg:sticky lg:top-28"><p class="mb-4 font-medium tracking-[.12em] uppercase">{{ section('navigation').heading }}</p><a href="#silver-ring-steps" class="block py-2 hover:underline">8 steps to make a silver ring</a><a href="#ring-making-questions" class="block py-2 hover:underline">Ring-making questions</a><a v-for="link in section('navigation').links" :key="link.href" :href="link.href" class="block py-2 hover:underline">{{ link.label }}</a></nav>
    </div>
  </article>
</template>
<script setup>
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import CmsRichText from '../components/CmsRichText.vue';
import { useEditorialPage } from '../composables/useEditorialPage.js';
const { page, section } = useEditorialPage('/ring-making-guide');
const guideSections = computed(() => page.value?.sections?.filter(section => ['what-to-expect','beginners','choose-workshop','plan-visit'].includes(section.key)) ?? []);
const silverSteps = [
  [
    "Sketch one detail you want to keep",
    "Bring a photo or draw the ring you have in mind. Start with the band shape, then decide whether texture, an inscription or a stone is the detail you care about most. If you want the most time using the tools yourself, tell us now. A simple band gives you more room to practise than a ring that needs a complex setting."
  ],
  [
    "Measure your finger and choose the band width",
    "Try a ring sizer on the finger you’ll wear it on. A broad band can feel tighter than a narrow one marked the same size, so check the fit with the planned width in mind. The jeweller uses the size, width and metal thickness to work out how much strip the band needs."
  ],
  [
    "Mark, cut and file the sterling silver",
    "Mark the length on a strip of sterling silver and cut just outside the line. Then file the ends square and bring them to the mark. This is one of the details that matters most later: two flat ends that meet cleanly are easier to join than ends with a visible gap. Depending on the design, your artisan may guide you through the sawing or filing."
  ],
  [
    "Curve the strip until the ends meet",
    "The strip is bent gradually around a tapered steel tool called a ring mandrel. If the silver has stiffened with working, the jeweller may soften it with controlled heat, a process called annealing. At this stage, spend more time checking the seam than trying to make a perfect circle. The final rounding comes after joining."
  ],
  [
    "Join the seam and clean the band",
    "The fitted ends are joined with jewellery solder. The jeweller checks the join, lets the piece cool as appropriate, then removes the residue and surface oxides before further work. Torch work and chemical cleaning are supervised bench operations. Your artisan will explain what you can safely do and what they need to handle."
  ],
  [
    "Round the band and check the fit again",
    "The joined band goes back on the mandrel. Gentle, even taps bring it into round, and the jeweller checks the size before too much metal is removed. If the fit needs adjusting, this is the point to speak up. A ring should go over the knuckle without feeling loose once it is on."
  ],
  [
    "Refine the edges, then choose your finish",
    "Work from coarser abrasives to finer ones, taking out the previous scratches before switching. Smooth the inside edges as well as the outside; that is the part you’ll feel every day. Choose a brushed surface, a bright polish or a hammered texture. The point at which texture is added can vary by design."
  ],
  [
    "Check the ring before it leaves the bench",
    "Try it on again. Check the fit, the inside edges and the finish in good light. If there is a gemstone, the jeweller checks that it is secure before handover. A stone also changes the order of work: the setting must suit the exact stone, and specialist stages may need extra time or a later collection."
  ]
];
const ringQuestions = [
  [
    "Do I need jewellery-making experience?",
    "No. A guided session starts with your design and size. A plain or textured silver band is a practical first project if you want plenty of time with the tools.",
    null
  ],
  [
    "Will I solder or set the gemstone myself?",
    "Not necessarily. What you can do depends on the design, tools and supervision available. Ask before booking if hands-on time matters most. The jeweller may take over the seam or setting when safety, fit or accuracy calls for it.",
    null
  ],
  [
    "Can I finish my ring in one visit?",
    "A straightforward band is the best candidate. A special stone, intricate setting or custom engraving can take longer. If you are travelling onward or need the ring for a certain date, get a handover estimate before you book.",
    "offers"
  ],
  [
    "How much does it cost to make a ring in Negombo?",
    "Use the workshop’s current price and included silver allowance as the starting point. Before you commit, check the total for your design, including extra metal, any gemstone or setting, and engraving. Gold is quoted for the specific design.",
    "offers"
  ],
  [
    "What does 925 mean on a silver ring?",
    "925 denotes sterling silver: 925 parts silver per thousand by mass. The number describes the alloy, not whether a surface is polished or plated. A stamp alone is not an independent test of a particular ring.",
    "silver"
  ],
  [
    "Can I choose a Ceylon sapphire for my ring?",
    "Tell us the colour, shape and budget you have in mind. Ask about the exact stone, availability, any known treatment and what supports its stated origin. A sapphire bought in Sri Lanka is not necessarily mined there.",
    "sapphire"
  ],
  [
    "Can I commission a ring instead of making it?",
    "Yes, you can send a sketch, size and target date for an artisan to review. A workshop gives you guided bench time; a commission lets the jeweller assess the full design and quote the work separately.",
    "custom"
  ]
];
const nextLinks = {
  offers: { to: '/ouroffers', label: 'Compare current workshop packages' },
  silver: { href: 'https://ngja.gov.lk/business_services/assaying-hallmarking-regulations/', label: 'See Sri Lanka’s published silver standards' },
  sapphire: { to: '/journal/buying-ceylon-sapphire-sri-lanka', label: 'Read our Ceylon sapphire buying guide' },
  custom: { to: '/custom-jewellery-sri-lanka', label: 'Explore custom ring commissions' }
};
</script>
