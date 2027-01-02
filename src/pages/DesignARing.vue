<template>
  <article class="online-design">
    <JewelleryIntro image="/uploads/guest-designing-ring.webp" width="998" height="1576"
      alt="A guest sketching wave-shaped bands at our wooden workbench in Negombo"
      eyebrow="Design Studio · Negombo, Sri Lanka" title="Design a ring" accent="online.">
      Sketch a curve, start with a photo or describe the ring you imagine. See it in 3D, then make it in our Negombo workshop or ask our jewellers for a quote.
      <template #links>
        <a class="ui-button ui-button-solid min-h-12 gap-3 px-6" href="/studio/">Design my ring <span aria-hidden="true">→</span></a>
        <RouterLink class="ui-button ui-button-outline min-h-12 px-6" to="/custom-jewellery-sri-lanka/#enquire">Ask a jeweller</RouterLink>
      </template>
    </JewelleryIntro>

    <section class="atelier-wrap split" aria-labelledby="start-options">
      <div>
        <p class="atelier-label">01 &nbsp; / &nbsp; Start a design</p>
        <h2 class="atelier-title" id="start-options">What do you have in mind?</h2>
      </div>
      <nav aria-label="Start in Design Studio">
        <a v-for="entry in entries" :key="entry.href" :href="entry.href">
          <strong>{{ entry.title }}</strong><span>{{ entry.note }}</span>
        </a>
      </nav>
    </section>

    <section class="presets" aria-labelledby="try">
      <div class="atelier-wrap">
        <p class="atelier-label">02 &nbsp; / &nbsp; Edit a starting design</p>
        <h2 class="atelier-title" id="try">Try it on a ring.</h2>
        <div class="examples">
          <div v-for="example in examples" :key="example.name">
            <h3>{{ example.name }}</h3>
            <p>{{ example.description }}</p>
            <a class="atelier-text-link" :href="example.href">{{ example.action }} <span aria-hidden="true">→</span></a>
          </div>
        </div>
      </div>
    </section>

    <section class="atelier-wrap split" aria-labelledby="finish">
      <div>
        <p class="atelier-label">03 &nbsp; / &nbsp; From screen to bench</p>
        <h2 class="atelier-title" id="finish">Make it yours.</h2>
      </div>
      <div class="guidance">
        <h3>Check the fit and the finish</h3>
        <p>Choose a <RouterLink to="/journal/ring-size-and-fit-for-a-handmade-ring/">ring size</RouterLink> and try two band widths. Turn the ring sideways to see how high a stone sits. Use the preview to compare shapes. A jeweller can check hidden details, the fit and the final metal weight.</p>
        <h3>Try a gemstone from The Gem Lab</h3>
        <p><RouterLink to="/gemstones/#live-stones">See live gemstone listings</RouterLink> and preview a stone at its listed dimensions in Design Studio. Prices in US dollars cover the stone alone. Ask a jeweller to confirm availability and setting costs.</p>
        <h3>Make your ring in Negombo</h3>
        <p>Bring your design to <RouterLink to="/ouroffers/">a guided ring-making workshop</RouterLink> at The Ring Experience in Sri Lanka. Tell us which steps you want to do yourself. We’ll confirm what fits your session and which settings need a jeweller’s help.</p>
        <h3>Prefer to have it made?</h3>
        <p>Ask about a <RouterLink to="/custom-jewellery-sri-lanka/">custom ring</RouterLink> and share your design with our team. For delivery in Sri Lanka or international shipping, include your city and country. We’ll check availability, timing and cost before you decide.</p>
      </div>
    </section>
  </article>
</template>

<script setup>
import JewelleryIntro from '../components/JewelleryIntro.vue'

const entries = [
  { title: 'We’re designing together', href: '/studio/?mode=client#together', note: 'Shape a pair of rings together. Invite someone to join a private 30-minute design session.' },
  { title: 'I have an idea', href: '/studio/client?ideas=1', note: 'Try “a slim silver wave with a round blue stone” for up to five editable suggestions.' },
  { title: 'I have a reference photo', href: '/studio/client?reference=1', note: 'Start with a clear view of the ring. Check the estimated outline against the photo and adjust it.' },
  { title: 'I want to sketch', href: '/studio/client?draw=1', note: 'Draw the edges of a band to shape curves and changes in width.' },
  { title: 'I’d like to browse', href: '/studio/?mode=client#collection', note: 'Find a band, stone or finish to use as your starting point.' }
]
const examples = [
  { name: 'Low Tide', href: '/studio/client?id=essential-02', description: 'A soft curve runs along a satin band. Switch to a polished finish to see how light follows the wave.', action: 'Edit the wave band' },
  { name: 'Negombo Blue', href: '/studio/client?id=signature-01', description: 'A silver rim frames a blue oval. Try a round stone at the same width and compare how much of the band you see.', action: 'Edit the stone setting' },
  { name: 'A pair of wedding bands', href: '/studio/client?id=essential-01&pair=essential-03', description: 'Start with one smooth band and one hammered band. Keep the same metal and choose the width of each ring separately.', action: 'Edit both rings' }
]
</script>

<style scoped>
.online-design { background:#faf7f1; color:var(--color-darkbrown); }
section { padding-block:clamp(2.5rem,6vw,5rem); }
.split { display:grid; grid-template-columns:minmax(0, .8fr) minmax(0,1fr); gap:8%; }
h2 { max-width:15ch; margin-top:.8rem; }
nav a { display:grid; position:relative; padding:1.1rem 2.4rem 1.1rem 0; border-top:1px solid #cbb9a5; }
nav a::after { content:'→'; position:absolute; right:.2rem; top:1rem; font:1.6rem var(--atelier-serif); }
nav a:hover { color:var(--color-action); }
nav strong, h3 { font:400 clamp(1.4rem,2vw,1.87rem)/1.17 var(--atelier-serif); letter-spacing:-.02em; }
nav span,.examples p,.guidance p { margin-top:.42rem; color:var(--color-mutedbrown); font-size:1rem; line-height:1.65; }
.presets { background:var(--color-panel); }
.examples { margin-top:2rem; display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:1.5rem; }
.examples>div { display:flex; flex-direction:column; border:1px solid var(--color-border); background:white; padding:clamp(1.25rem,2.3vw,2rem); }
.examples a { margin-top:auto; gap:.7rem; font-size:.94rem; }
.examples p { padding-bottom:.7rem; }
.guidance h3:not(:first-child) { margin-top:1.8rem; }
.guidance a { color:var(--color-action); text-decoration:underline; text-underline-offset:.2em; }
@media(max-width:800px) {
  .split,.examples { grid-template-columns:1fr; gap:1.4rem; }
  .examples p { padding-bottom:.1rem; }
}
</style>
