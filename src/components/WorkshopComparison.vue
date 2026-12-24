<template>
  <section v-if="packages.length" aria-labelledby="class-prices" class="mb-12 border-b border-(--color-border) pb-10">
    <h2 id="class-prices" class="font-display text-3xl leading-tight sm:text-4xl">
      {{ wedding ? 'How much should we budget for two?' : 'Ring-making class prices in Negombo' }}
    </h2>
    <p v-if="wedding" class="mt-4 leading-relaxed text-(--color-mutedbrown)">
      Each workshop price covers one maker. The examples below assume two people choose the same workshop.
      Ask for a separate quote for gold, extra metal or a custom commission.
    </p>
    <ul class="mt-6 divide-y divide-(--color-border) border-y border-(--color-border)">
      <li v-for="pkg in packages" :key="pkg.key || pkg.name" class="py-5">
        <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h3 class="font-display text-xl">{{ pkg.name }}</h3>
          <p v-if="wedding && pkg.amount" class="font-semibold tabular-nums">{{ formatLkr(2 * pkg.amount) }} for two</p>
          <p v-else class="text-sm font-semibold tabular-nums">{{ pkg.tag }}</p>
        </div>
        <p class="mt-1 text-sm text-(--color-mutedbrown)">
          <span v-if="wedding && pkg.amount">{{ formatLkr(pkg.amount) }} each · </span>{{ pkg.duration }}
        </p>
        <p class="mt-2 leading-relaxed text-(--color-mutedbrown)">{{ pkg.summary || pkg.fullDescription }}</p>
      </li>
    </ul>
    <div class="mt-6 flex flex-wrap gap-x-6 gap-y-4 text-sm text-(--color-action)">
      <RouterLink to="/ouroffers/" class="underline underline-offset-4">Compare inclusions and extra costs</RouterLink>
      <RouterLink v-if="wedding" to="/custom-jewellery-sri-lanka/" class="underline underline-offset-4">Commission wedding bands</RouterLink>
      <RouterLink v-else to="/ring-making-guide/" class="underline underline-offset-4">See the eight steps in photos</RouterLink>
      <RouterLink to="/bookexperience/" class="underline underline-offset-4">Check availability</RouterLink>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { fetchOffersPageContentFromSanity, initialContent } from '../utils/sanity.js'
import { formatLkr, pricePerPerson } from '../content/workshopPackages.js'

defineProps({ wedding: Boolean })
const offers = ref(initialContent('OFFERS_PAGE_QUERY'))
const packages = computed(() => (offers.value?.packages ?? []).map(pkg => ({
  ...pkg, amount: pricePerPerson(pkg)
})))
onMounted(async () => {
  offers.value = await fetchOffersPageContentFromSanity() ?? offers.value
})
</script>
