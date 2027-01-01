<template>
  <article class="commission">
    <JewelleryIntro image="/uploads/sawing-silver-ring-negombo.jpeg" width="941" height="1672" style="--focal-y:83%"
      alt="Cutting the join of a silver band with a jeweller’s saw in Negombo"
      eyebrow="The Ring Experience · Negombo" title="Custom jewellery" accent="in Sri Lanka.">
      Commission a silver band, a pair of wedding rings or an engagement ring with a gemstone. Ask our Negombo jewellers about a Ceylon sapphire, delivery in Sri Lanka or shipping abroad.
      <template #links>
        <a href="#enquire">Request a quote <span aria-hidden="true">→</span></a>
        <a href="/studio/">Design my ring</a>
      </template>
    </JewelleryIntro>
    <section class="atelier-wrap split enquiry" aria-label="Custom jewellery enquiry">
      <div class="intro">
        <p class="atelier-label">Your commission</p>
        <h2 class="atelier-title">A sketch or a few words.</h2>
        <p>Tell us what you’d like to wear, the metal or stone you have in mind and any budget or deadline. We review other pieces, such as pendants and earrings, individually.</p>
        <p>To include an editable model, <RouterLink to="/design-a-ring/">design a ring online</RouterLink> and choose “Make it for me” in Design Studio. You can decide whether to attach it here.</p>
        <h3>Can you deliver in Sri Lanka or internationally?</h3>
        <p>We welcome delivery enquiries within Sri Lanka and overseas. Choose “Ask about delivery” and enter your city and country. We’ll check your destination, cost and timing before you decide. You can also request collection in Negombo.</p>
        <div class="contact">
          <a v-if="links.whatsappUrl" :href="links.whatsappUrl" rel="noopener noreferrer" target="_blank">Ask on WhatsApp</a>
          <a href="mailto:theringexperience@gmail.com">Email the workshop</a>
        </div>
      </div>
      <CommissionForm />
    </section>
    <section class="answers" aria-labelledby="questions-heading">
      <div class="atelier-wrap split">
        <div>
          <p class="atelier-label">In the workshop</p>
          <h2 class="atelier-title" id="questions-heading">{{ section('questions').heading || 'Before you choose a stone or ring.' }}</h2>
          <p>Prefer to make your own? <RouterLink to="/ouroffers/">Compare ring-making workshops</RouterLink> and see how much silver and gemstone credit each package includes.</p>
        </div>
        <div>
          <details v-for="item in questions" :key="item.key">
            <summary>{{ item.heading }}</summary>
            <CmsRichText :blocks="item.body" class="answer"/>
          </details>
          <div class="contact">
            <RouterLink v-for="link in section('questions').links" :key="link.href" :to="pageLink(link.href)">{{ link.label }}</RouterLink>
          </div>
        </div>
      </div>
    </section>
  </article>
</template>

<script setup>
import { computed } from 'vue'
import { pageLink } from '../utils/pageLinks.js'
import CmsRichText from '../components/CmsRichText.vue'
import JewelleryIntro from '../components/JewelleryIntro.vue'
import CommissionForm from '../components/CommissionForm.vue'
import { useEditorialPage } from '../composables/useEditorialPage.js'
import { useBusinessLinks } from '../composables/useBusinessLinks.js'

const links = useBusinessLinks()
const { page, section } = useEditorialPage('/custom-jewellery-sri-lanka')
const questions = computed(() => page.value?.sections?.filter(s => /^questions\d+$/.test(s.key)) ?? [])
</script>

<style scoped>
.commission { --focal-y:37%; background:var(--color-lightbeige); color:var(--color-brown); }
.split { display:grid; grid-template-columns:minmax(0,.83fr) minmax(0,1fr); gap:9%; padding-block:clamp(2.5rem,6vw,5rem); }
.answers { background:#f2e9dc; }
.atelier-title { margin-top:.8rem; max-width:16ch; }
h3 { margin-top:1.8rem; font:400 clamp(1.45rem,2vw,1.8rem)/1.17 var(--atelier-serif); letter-spacing:-.02em; }
p:not(.atelier-label), .answer { margin-top:1.1rem; color:var(--color-mutedbrown); font-size:1rem; line-height:1.65; }
a { color:var(--color-action); text-decoration:underline; text-underline-offset:.23em; }
.contact { display:flex; flex-wrap:wrap; gap:.15rem 1.3rem; margin-top:1rem; }
.contact a { display:inline-flex; align-items:center; min-height:44px; font-size:.95rem; }
details { border-bottom:1px solid #cbb9a5; }
details:first-child { border-top:1px solid #cbb9a5; }
summary { display:flex; align-items:center; justify-content:space-between; gap:1.25rem; cursor:pointer; font:400 clamp(1.25rem,1.65vw,1.55rem)/1.3 var(--atelier-serif); padding:1.15rem 0; list-style:none; }
summary::-webkit-details-marker { display:none; }
summary::after { content:'+'; }
details[open] summary::after { content:'−'; }
.answer { padding-bottom:1.35rem; margin-top:0; }
@media(max-width:800px) {
  .split { grid-template-columns:1fr; gap:2rem; }
  .intro { order:2; border-top:1px solid #cbb9a5; padding-top:2rem; }
}
</style>
