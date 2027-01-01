<template>
  <article class="pb-20 text-(--color-darkbrown)">
    <header class="bg-(--color-panel) pb-16 pt-36 sm:pb-20 sm:pt-44"><div class="mx-auto w-11/12 max-w-5xl sm:w-10/12"><p class="text-xs tracking-[.2em] text-(--color-action) uppercase">{{ section('hero').eyebrow }}</p><h1 class="mt-5 max-w-4xl font-display text-5xl leading-[1.05] sm:text-6xl lg:text-7xl">How to Make a Sterling Silver Ring: 8 Steps at Our Negombo Studio</h1><p class="mt-7 max-w-2xl text-lg leading-relaxed text-(--color-mutedbrown)">At The Ring Experience in Negombo, you start with a strip of silver and leave wearing a ring you’ve made with a jeweller. You’ll finish your ring and take it home at the end of your workshop. How long that takes depends on the design you choose.</p></div></header>
    <div class="mx-auto grid w-11/12 max-w-5xl gap-12 pt-16 sm:w-10/12 lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-20">
      <div class="space-y-14 text-base leading-[1.8] sm:text-lg">
        <section id="silver-ring-steps" aria-labelledby="silver-ring-steps-heading" class="scroll-mt-32">
          <p class="text-xs uppercase tracking-[.18em] text-(--color-action)">From strip to finished band</p>
          <h2 id="silver-ring-steps-heading" class="mt-3 font-display text-3xl leading-tight sm:text-4xl">How to make a sterling silver ring: 8 steps</h2>
          <div class="mt-6"><figure class="min-w-0"><img src="/ring-guide/hammer-mandrel.webp" width="1126" height="706" alt="Hands working a band on a steel ring mandrel with a hammer" loading="eager" decoding="async" class="block h-auto w-full rounded-sm"><figcaption class="mt-2 text-sm leading-relaxed text-(--color-mutedbrown)">At the bench: shaping a band with a hammer and a tapered ring mandrel.</figcaption></figure></div>
          <p class="mt-6">These steps show how we make a simple band from a silver strip. A cast ring or an intricate stone setting takes a different sequence.</p>
          <ol class="mt-8 list-decimal space-y-7 pl-6 marker:font-semibold marker:text-(--color-action)">
            <li v-for="(step, index) in silverSteps" :key="step[0]" class="border-t border-(--color-border) pt-5 pl-2">
              <h3 class="font-display text-2xl leading-snug">{{ step[0] }}</h3>
              <p class="mt-2">{{ step[1] }}</p>
              <div v-if="index === 5" class="mt-5 grid grid-cols-2 gap-3 sm:gap-5"><figure class="min-w-0"><img src="/ring-guide/torch-at-bench.webp" width="538" height="580" alt="Torch aimed at a small piece of metal on a heatproof block at the studio bench" loading="lazy" decoding="async" class="block h-auto w-full rounded-sm"><figcaption class="mt-2 text-sm leading-relaxed text-(--color-mutedbrown)">Torch work at the studio bench. This stage is supervised.</figcaption></figure><figure class="min-w-0"><img src="/ring-guide/textured-band-at-bench.webp" width="538" height="580" alt="Close-up of hands working on a textured ring at the bench" loading="lazy" decoding="async" class="block h-auto w-full rounded-sm"><figcaption class="mt-2 text-sm leading-relaxed text-(--color-mutedbrown)">Close-up of tools working on a textured band.</figcaption></figure></div>
              <div v-else-if="index === 7" class="mt-5 grid grid-cols-2 gap-3 sm:gap-5"><figure class="min-w-0"><img src="/ring-guide/polished-band.webp" width="538" height="808" alt="Fingers holding a polished, textured ring" loading="lazy" decoding="async" class="block h-auto w-full rounded-sm"><figcaption class="mt-2 text-sm leading-relaxed text-(--color-mutedbrown)">A close-up of a polished, textured band from the studio.</figcaption></figure><figure class="min-w-0"><img src="/ring-guide/makers-with-rings.webp" width="538" height="808" alt="Two workshop participants holding out their hands to show their rings" loading="lazy" decoding="async" class="block h-auto w-full rounded-sm"><figcaption class="mt-2 text-sm leading-relaxed text-(--color-mutedbrown)">Two workshop participants showing their rings at the studio.</figcaption></figure></div>
            </li>
          </ol>
          <p class="mt-5 text-sm leading-relaxed text-(--color-mutedbrown)">These workshop photos illustrate bench work and possible finishes. They aren’t a continuous sequence of the silver band described in the guide.</p>
          <p class="mt-6 text-sm text-(--color-mutedbrown)">Further reading: <a class="underline underline-offset-4" href="https://www.gia.edu/bench-tip-how-to-use-the-conduction-soldering-technique">GIA’s bench soldering guidance</a> and <RouterLink class="underline underline-offset-4" to="/journal/care-for-silver-gold-and-gemstone-rings/">our ring-care guide</RouterLink>.</p>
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
            <a :href="DESIGN_STUDIO_URL" target="_blank" rel="noopener noreferrer" class="underline underline-offset-4">Design your ring in 3D before your visit</a>
            <RouterLink to="/gallery/" class="underline underline-offset-4">See rings made in the studio</RouterLink>
            <RouterLink to="/faq/" class="underline underline-offset-4">More workshop FAQs</RouterLink>
          </div>
        </section>
        <aside class="border border-(--color-border) bg-(--color-panel) p-7 sm:p-9"><p class="text-xs tracking-[.18em] text-(--color-action) uppercase">{{ section('closing').eyebrow }}</p><h2 class="mt-3 font-display text-3xl">{{ section('closing').heading }}</h2><CmsRichText :blocks="section('closing').body" class="mt-3"/><RouterLink v-for="link in section('closing').links" :key="link.href" :to="pageLink(link.href)" class="ui-button ui-button-solid mt-6 inline-block px-6 py-3">{{ link.label }}</RouterLink></aside>
      </div>
      <nav aria-label="On this page" class="order-first self-start border-t border-(--color-border) lg:order-none pt-5 text-sm text-(--color-mutedbrown) lg:sticky lg:top-28"><p class="mb-4 font-medium tracking-[.12em] uppercase">{{ section('navigation').heading }}</p><a href="#silver-ring-steps" class="block py-2 hover:underline">8 steps to make a silver ring</a><a href="#ring-making-questions" class="block py-2 hover:underline">Ring-making questions</a><a v-for="link in section('navigation').links" :key="link.href" :href="pageLink(link.href)" class="block py-2 hover:underline">{{ link.label }}</a></nav>
    </div>
  </article>
</template>
<script setup>
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import { DESIGN_STUDIO_URL, pageLink } from '../utils/pageLinks.js';
import CmsRichText from '../components/CmsRichText.vue';
import { useEditorialPage } from '../composables/useEditorialPage.js';
const { page, section } = useEditorialPage('/ring-making-guide');
const guideSections = computed(() => page.value?.sections?.filter(section => ['what-to-expect','beginners','choose-workshop','plan-visit'].includes(section.key)) ?? []);
const silverSteps = [
  [
    "Choose a design",
    "Decide what you want to notice when you look down at your hand: a smooth band, hammer marks, an inscription or a stone. If you’ve never made jewellery before, a plain or hammered band gives you plenty of time to work with the tools."
  ],
  [
    "Measure the finger you’ll wear it on",
    "Try a ring sizer and tell us how wide you want the band. Wider bands can feel snugger than narrow bands in the same size. The jeweller uses your size and the thickness of the silver to mark out the length you need."
  ],
  [
    "Cut the silver and file the ends flat",
    "Saw just outside the mark, then file back to it. Check both ends against each other. If you can see daylight through the join, the ends need a little more filing before they’re ready for soldering."
  ],
  [
    "Bend the strip into a band",
    "Curve the silver around a tapered steel tool called a mandrel. At this point the band can be a little oval. First get the two ends to meet flush; you’ll round it properly after joining."
  ],
  [
    "Solder the join",
    "At the soldering bench, the jeweller shows you how the two ends are joined. They supervise or handle the torch work and clean the band before it goes back on the mandrel."
  ],
  [
    "Round the band and check your size",
    "A few light taps bring the band into round. Try it on before finishing: it should slide over the knuckle without needing to be forced and sit securely once it’s on."
  ],
  [
    "Smooth the edges and add your finish",
    "Run a fingertip along the inside edge. That’s where a small burr can make a ring uncomfortable even when the outside looks polished. Smooth the edges, then work towards your chosen finish. With a hammered band, the jeweller can help you keep the marks even without erasing the texture during polishing."
  ],
  [
    "Try it on and take it home",
    "Check the fit and finish in good light. If you chose a stone, the jeweller checks that it’s secure. This is your chance to ask how to look after the ring before you put it on and leave the studio."
  ]
];
const ringQuestions = [
  [
    "Do I need jewellery-making experience?",
    "No. Your jeweller will talk you through the design and show you how to use the tools. A simple band is a good first project.",
    null
  ],
  [
    "Will I do the soldering or set the gemstone myself?",
    "It depends on the design. Your jeweller may handle the torch work or setting when the piece needs more precision. If you want as much bench time as possible, tell us when you choose your design.",
    null
  ],
  [
    "Can I finish my ring and take it home the same day?",
    "Yes. You’ll finish your ring during the workshop and take it home. A plain band is usually quicker; a more detailed design, engraving or gemstone setting can take longer. If you have a flight or another booking afterwards, tell us your timing when you book.",
    "offers"
  ],
  [
    "How much does a ring-making workshop cost in Negombo?",
    "Start with the workshop package and check how much silver it includes. Extra metal, engraving and gemstones can change the total. We quote gold for the design you choose.",
    "offers"
  ],
  [
    "What does 925 mean on a silver ring?",
    "It means the alloy is 92.5% silver by weight. A 925 stamp tells you the stated purity; it isn’t an independent test of the ring.",
    "silver"
  ],
  [
    "Can I choose a Ceylon sapphire?",
    "Tell us the colour, shape and budget you have in mind so we can check what’s available. If Sri Lankan origin matters to you, ask what evidence supports it and whether the stone has any known treatment.",
    "sapphire"
  ],
  [
    "Can I commission a ring instead of making it myself?",
    "Yes. Send us your sketch or a reference photo, your ring size if you know it, and when you need it. We’ll review the design and quote the work separately.",
    "custom"
  ]
];
const nextLinks = {
  offers: { to: '/ouroffers/', label: 'Compare current workshop packages' },
  silver: { href: 'https://ngja.gov.lk/business_services/assaying-hallmarking-regulations/', label: 'See Sri Lanka’s published silver standards' },
  sapphire: { to: '/journal/buying-ceylon-sapphire-sri-lanka/', label: 'Read our Ceylon sapphire buying guide' },
  custom: { to: '/custom-jewellery-sri-lanka/', label: 'Explore custom ring commissions' }
};
</script>
