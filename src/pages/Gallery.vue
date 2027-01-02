<template>
  <div id="gallery">
    <div class="atelier-wrap">
      <header class="atelier-intro">
        <p class="atelier-label">The gallery · Negombo</p>
        <h1>Rings from the workshop</h1>
        <p>See how a ring takes shape, from a first sketch to the final polish.</p>
        <a href="#ring-designs" class="atelier-text-link">Browse ring designs ↓</a>
      </header>
      <WorkshopResults :packages="packages" />
      <section aria-label="Photographs of the workshop" class="photo-grid">
        <button v-for="(shot, n) in bench" :key="shot.image" type="button" :aria-label="'Enlarge ' + shot.caption" @click="openPhoto(n)">
          <img :src="shot.image" :alt="shot.caption" :loading="n < 4 ? 'eager' : 'lazy'" decoding="async" width="640" height="720">
          <span>{{ shot.label }}</span>
        </button>
      </section>
      <dialog ref="viewer" aria-label="Workshop photograph" @keydown.left.prevent="move(-1)" @keydown.right.prevent="move(1)"
        @click.self="viewer.close()">
        <figure>
          <img :src="bench[photo].image" :alt="bench[photo].caption" width="1024" height="900">
          <figcaption>
            <button type="button" aria-label="Previous photograph" @click="move(-1)">←</button>
            <span aria-live="polite">{{ bench[photo].caption }}</span>
            <button type="button" aria-label="Next photograph" @click="move(1)">→</button>
          </figcaption>
          <button class="close-photo" type="button" aria-label="Close photograph" autofocus @click="viewer.close()">×</button>
        </figure>
      </dialog>
      <section id="ring-designs" class="gallery-collection">
        <p class="atelier-label">Design Studio</p>
        <h2 class="atelier-title mt-2 mb-4">Find a ring to make</h2>
        <DesignCollection :packages="packages" gallery />
      </section>
      <section v-if="photos.length" class="guest-stories">
        <div>
          <p class="atelier-label">{{ gallery.intro?.eyebrow }}</p>
          <h2 class="atelier-title mt-3">{{ gallery.intro?.heading }}</h2>
          <p class="mt-4 max-w-md text-base text-(--color-mutedbrown)">{{ gallery.intro?.description }}</p>
        </div>
        <article v-for="entry in photos" :key="entry.image" class="story">
          <img :src="toWebImage(entry.image, {width:900})" :alt="entry.caption" loading="lazy" width="720" height="900" decoding="async">
          <div>
            <p class="atelier-label">{{ entry.dateLabel }}</p>
            <h3 class="mt-2 font-display text-2xl">{{ entry.caption }}</h3>
            <p class="mt-3 text-base text-(--color-mutedbrown)">{{ entry.story }}</p>
          </div>
        </article>
      </section>
    </div>
    <SocialSection :content="social" />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import WorkshopResults from '../components/WorkshopResults.vue'
import DesignCollection from '../components/DesignCollection.vue'
import SocialSection from '../components/SocialSection.vue'
import { currentWorkshopPackages } from '../content/workshopPackages.js'
import { initialContent, fetchClientGalleryContentFromSanity, fetchOffersPageContentFromSanity, fetchSocialContentFromSanity, toWebImage } from '../utils/sanity'

const gallery = ref(initialContent('CLIENT_GALLERY_QUERY') ?? {})
const social = ref(initialContent('SOCIAL_QUERY') ?? {})
const offers = ref(initialContent('OFFERS_PAGE_QUERY') ?? {})
const packages = computed(() => currentWorkshopPackages(offers.value.packages))
const photos = computed(() => (gallery.value.photos || []).filter(entry => entry?.image && !entry.image.includes('4d5a6702b754c78908bd5abf3cf47dd198f71ef2') && entry.isVisible !== false))
const bench = [
  { image:'/uploads/sawing-silver-ring-negombo.jpeg', caption:'Trimming the join with a jeweller’s saw', label:'Sawing' },
  { image:'/uploads/negombo-ring-making-bench.webp', caption:'Working together at the polishing bench', label:'Polishing' },
  { image:'/uploads/shaping-a-band-negombo.jpeg', caption:'Positioning a silver band with tweezers', label:'Preparing the join' },
  { image:'/ring-guide/polished-band.webp', caption:'A polished band with a hammered texture', label:'The finish' },
  { image:'/uploads/guest-designing-ring.webp', caption:'Sketching a ring design by hand', label:'Sketching' },
  { image:'/uploads/guest-hammering-ring.webp', caption:'Shaping silver at the workbench', label:'Shaping' },
  { image:'/uploads/artisan-crafting-ring.webp', caption:'An artisan working on the details of a ring', label:'Benchwork' },
  { image:'/uploads/guests-take-rings-home.webp', caption:'Two guests showing their finished rings', label:'The makers' },
  { image:'/ring-guide/textured-band-at-bench.webp', caption:'Working on the surface of a textured band', label:'Texture' },
]
const photo = ref(0)
const viewer = ref(null)
function openPhoto(index) {
  photo.value = index
  viewer.value.showModal()
}
function move(delta) {
  photo.value = (photo.value + delta + bench.length) % bench.length
}
onMounted(async () => {
  const [latestGallery, latestSocial, latestOffers] = await Promise.all([
    fetchClientGalleryContentFromSanity(), fetchSocialContentFromSanity(), fetchOffersPageContentFromSanity(),
  ])
  gallery.value = latestGallery ?? gallery.value
  social.value = latestSocial ?? social.value
  offers.value = latestOffers ?? offers.value
})
</script>

<style scoped>
.photo-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:clamp(.55rem,1.8vw,1.5rem); }
.photo-grid button { background:#e9dfd1; position:relative; cursor:zoom-in; overflow:hidden; text-align:left; }
.photo-grid img { width:100%; height:auto; aspect-ratio:4/5; object-fit:cover; transition:transform .6s; }
.photo-grid button:hover img { transform:scale(1.04); }
.photo-grid span { position:absolute; bottom:0; left:0; right:0; color:white; padding:2.5rem 1rem 1rem; font:italic 400 clamp(1rem,2vw,1.5rem)/1.2 var(--atelier-serif); background:linear-gradient(transparent,#160e09bf); }
.gallery-collection { margin-block:clamp(3rem,7vw,6rem); }
.guest-stories { border-top:1px solid var(--color-border); padding-block:clamp(3rem,7vw,6rem); display:grid; gap:2rem; grid-template-columns:2fr 3fr; }
.story { display:flex; gap:1.5rem; align-items:center; }
.story img { width:42%; object-fit:cover; aspect-ratio:4/5; }
dialog { position:fixed; margin:auto; color:white; background:#1f1711; max-width:min(92vw,58rem); max-height:94dvh; }
dialog::backdrop { background:#110d09e6; }
dialog img { width:100%; object-fit:contain; height:72dvh; background:#13100c; }
dialog figcaption { display:flex; gap:.6rem; justify-content:space-between; align-items:center; padding:.7rem; font-size:.9rem; }
dialog button { height:44px; width:44px; flex-shrink:0; color:var(--color-darkbrown); background:var(--color-lightbeige); border-radius:100%; font-size:1.35rem; cursor:pointer; }
.close-photo { position:absolute; right:.7rem; top:.7rem; }
@media(max-width:780px) {
  .photo-grid { grid-template-columns:1fr 1fr; }
  .guest-stories { grid-template-columns:1fr; }
  .story { flex-direction:column; align-items:start; }
  .story img { width:100%; aspect-ratio:5/4; }
  .photo-grid span { padding:.75rem; background:linear-gradient(transparent,#160e09db); }
}
</style>
