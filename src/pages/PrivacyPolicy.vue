<template>
  <article ref="privacyRoot" class="mx-auto w-10/12 max-w-4xl pb-20 pt-32">
    <p data-reveal class="text-xs tracking-[0.2em] text-(--color-mutedbrown) uppercase">Legal</p>
    <h1 data-reveal class="mt-3 font-display text-4xl leading-tight text-(--color-brown) sm:text-5xl">Privacy Policy</h1>
    <p data-reveal class="mt-4 text-sm text-(--color-brown)" style="opacity: 0.8;">Updated 2 January 2027</p>

    <section class="mt-8 space-y-7 text-(--color-brown)">
      <div data-reveal>
        <h2 class="font-medium">1. Data Controller</h2>
        <p class="mt-2 text-base leading-relaxed" style="opacity: 0.9;">
          The data controller is {{ LEGAL_NAME }} ({{ LEGAL_ADDRESS }}). For privacy requests, contact:
          <a :href="`mailto:${footerData.email}`" class="underline">{{ footerData.email }}</a>.
        </p>
      </div>

      <div data-reveal>
        <h2 class="font-medium">2. Categories of Personal Data</h2>
        <p class="mt-2 text-base leading-relaxed" style="opacity: 0.9;">
          We may process identification and contact data (for example name, email, phone), booking details,
          messages, delivery enquiries (including city and country) and technical usage data (device/browser,
          IP-related diagnostics, consent preferences).
        </p>
        <p class="mt-2 text-base leading-relaxed" style="opacity: 0.9;">
          When you take a design to the booking or custom enquiry form, your browser temporarily holds the
          design in the current tab. If you agree to attach it, our team receives an editable copy, including
          any engraving, to assess the work and prepare a quote or workshop. The attachment does not include
          the original reference photo. Anyone you send an editable share link to can view the shared design.
        </p>
        <p class="mt-2 text-base leading-relaxed" style="opacity: 0.9;">
          The Jewellery Box keeps designs in your current tab for 45 minutes by default. Choosing “Keep on device”
          stores saved designs, names and engraving in this browser between visits. Select “Forget this box”
          in Saved to delete these, or clear site data. A transfer link, QR code or file carries a copy of your
          box. Anyone with that copy can open it. Removing your box does not remove copies you have shared.
        </p>
        <p class="mt-2 text-base leading-relaxed" style="opacity: 0.9;">
          In a live Design Studio session, anyone with the invitation link can see and change the pair of
          rings. The session stores the curves, metal and stone choices. Any voice recording used to draw
          a curve stays on the device. We use a temporary network identifier to limit requests. Live access
          ends after 30 minutes or when a participant ends the session. Expired records are cleared when
          the session is next accessed or a new one starts. Participants may still have their own copies.
        </p>
      </div>

      <div data-reveal>
        <h2 class="font-medium">3. Purposes and Legal Bases</h2>
        <p class="mt-2 text-base leading-relaxed" style="opacity: 0.9;">
          We process personal data to respond to requests and bookings, deliver services, manage legal obligations,
          protect platform security, and improve website performance. Legal bases include contract performance,
          legal obligations, legitimate interests, and consent where required (for example analytics cookies).
        </p>
      </div>

      <div data-reveal>
        <h2 class="font-medium">4. Recipients and Third-Party Services</h2>
        <p class="mt-2 text-base leading-relaxed" style="opacity: 0.9;">
          Data may be shared with selected service providers (for example scheduling, hosting, analytics, and technical
          support providers) strictly for operational purposes and under contractual safeguards.
        </p>
      </div>

      <div data-reveal>
        <h2 class="font-medium">5. International Data Transfers</h2>
        <p class="mt-2 text-base leading-relaxed" style="opacity: 0.9;">
          If a provider processes data outside your country, we apply appropriate safeguards as required by applicable
          law (for example contractual protections and provider compliance measures).
        </p>
      </div>

      <div data-reveal>
        <h2 class="font-medium">6. Data Retention</h2>
        <p class="mt-2 text-base leading-relaxed" style="opacity: 0.9;">
          We retain personal data only for the time necessary to provide services, handle legal/accounting obligations,
          and protect legitimate business interests. Retention periods vary by data category and purpose.
        </p>
      </div>

      <div data-reveal>
        <h2 class="font-medium">7. Data Subject Rights</h2>
        <p class="mt-2 text-base leading-relaxed" style="opacity: 0.9;">
          Depending on applicable law, you can request access, rectification, deletion, restriction, portability,
          objection to processing, and withdrawal of consent where consent is the legal basis. You may also lodge a
          complaint with a competent supervisory authority.
        </p>
      </div>

      <div data-reveal>
        <h2 class="font-medium">8. How to Exercise Rights</h2>
        <p class="mt-2 text-base leading-relaxed" style="opacity: 0.9;">
          Send your request to
          <a :href="`mailto:${footerData.email}`" class="underline">{{ footerData.email }}</a>.
          We may request verification details before processing requests.
        </p>
      </div>

      <div data-reveal>
        <h2 class="font-medium">9. Policy Updates</h2>
        <p class="mt-2 text-base leading-relaxed" style="opacity: 0.9;">
          We may update this policy from time to time. The latest version is always available on this page with the
          updated date.
        </p>
      </div>
    </section>
  </article>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRevealAnimations } from '../composables/useRevealAnimations'

const LEGAL_NAME = 'The Ring Experience'
const LEGAL_ADDRESS = '63/1 Porutota Road, Negombo 11500, Sri Lanka'
const privacyRoot = ref(null)
const { setupRevealAnimations } = useRevealAnimations(privacyRoot, { start: 'top 92%', y: 24, duration: 0.65 })

const footerData = {
  email: 'theringexperience@gmail.com',
}

onMounted(() => {
  setupRevealAnimations()
})
</script>
