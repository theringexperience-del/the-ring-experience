<template>
  <header class="commission-intro">
    <img :src="image" :alt="alt" :width="width" :height="height" fetchpriority="high" decoding="async">
    <div class="copy">
      <p class="atelier-label">{{ eyebrow }}</p>
      <h1>{{ title }} <em>{{ accent }}</em></h1>
      <p class="lead"><slot /></p>
      <div class="links"><slot name="links" /></div>
    </div>
  </header>
</template>

<script setup>
defineProps({
  image: String, alt: String, width: String, height: String,
  eyebrow: String, title: String, accent: String
})
</script>

<style scoped>
.commission-intro {
  display:grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  align-items:center; padding-top:var(--mast-height);
  background:#fcf8ef; color:#3c2013;
}
img { display:block; width:100%; height:100%; min-height:clamp(29rem,40vw,42rem); max-height:42rem; object-fit:cover; object-position:50% var(--focal-y, 61%); }
.copy { padding:clamp(2.3rem,5.2vw,6rem); max-width:48rem; }
.atelier-label { font-size:clamp(.68rem,.91vw,.83rem); letter-spacing:.19em; }
h1 { font:400 clamp(2.8rem,5.35vw,5.7rem)/1.02 var(--atelier-serif); letter-spacing:-.045em; margin:1.3rem 0; }
h1 em { display:block; }
.lead { max-width:46ch; font-size:clamp(1rem,1.3vw,1.15rem); line-height:1.55; }
.links { display:flex; align-items:center; flex-wrap:wrap; gap:.75rem 1.6rem; margin-top:1.9rem; }
.links :slotted(a) { display:inline-flex; justify-content:center; align-items:center; min-height:44px; text-decoration:underline; text-underline-offset:.36rem; font-size:1rem; text-align:center; }
.links :slotted(a:first-child) { text-decoration:none; background:#40200e; color:#fffaf0; border-radius:.45rem; min-height:54px; padding:.75rem 1.6rem; gap:1.3rem; font-size:1.12rem; }
.links :slotted(a:first-child:hover) { background:var(--color-action-hover); }
@media(max-width:800px) {
  .commission-intro { grid-template-columns:minmax(0,1fr); }
  img { height:clamp(10rem,32svh,24rem); min-height:0; }
  .copy { padding:clamp(1.5rem,6vw,2.5rem) 6%; }
  h1 { margin:.75rem 0; font-size:clamp(2.4rem,10.35vw,4.25rem); }
  .links { gap:.35rem; flex-direction:column; margin-top:1.3rem; }
  .links :slotted(a:first-child) { width:100%; }
}
@media(max-width:480px) and (max-height:695px) {
  img { min-height:0; height:26svh; }
  .copy { padding-block:1rem; }
  .links { margin-top:1rem; }
  .atelier-label { letter-spacing:.13em; font-size:.64rem; }
}
</style>
