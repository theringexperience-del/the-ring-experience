# Mobile enquiry growth rollout — December 2026

November baseline: 174 organic clicks / 2,690 impressions; 144 mobile clicks; wedding article 7 clicks; GBP 98 website visits, 25 calls, 125 direction requests and 6 chat clicks. No conversion baseline available.

## Release checks
- Run existing SEO build and CMS checks; verify the wedding landing page appears in generated sitemap.
- Test 320, 375, 390, 430 CSS px, iOS Safari and Android Chrome. Check sticky CTA, cookie dialog, keyboard, package links, date control, back navigation and reduced motion.
- With studio consent, test one enquiry with email and one with WhatsApp phone, verify real Sheets/email receipt, error recovery and no double tap. WhatsApp clicks are not leads.
- Check GA4 debug events with accepted consent and absence with rejected consent. Set generate_lead as key event; wedding_enquiry is a subset, not an extra lead. Confirm VITE_GA_MEASUREMENT_ID deployment config.
- Validate lead source in existing receptionist Sheet/email. Record actual qualified enquiries and confirmed bookings separately. Add attribution, first reply time, status and booking ID to operational tracking.
- Set GBP website URL to https://www.theringexperience.lk/?utm_source=google&utm_medium=organic&utm_campaign=gbp and appointment link to /bookexperience/ with the same tags; verify hours, entrance, photos and packages.
- Canonical tags already use www. Check Search Console URL Inspection and Cloudflare host redirect, preserving paths/query strings; do not change DNS/redirects without confirming setup.
- Use existing real images; add owner-approved wedding ring and couple photos to the wedding landing page once supplied. No unverified stock, ratings, certification or delivery guarantees.
- Reference images: customer can send through WhatsApp; direct uploads require private storage, validation, retention and staff access, not implemented here.
- No guaranteed booking or slot inventory; enquiry only. No automatic confirmed booking event without studio system integration. Analytics tracks consented client events only; no contact data sent. Phone-only leads use existing server channels.
- Measure initial 28-day baseline, compare subsequent periods; proposed 90-day goals: 300 organic clicks, 5,000 impressions, 25 wedding article clicks, 150 GBP website visits; +25% relative mobile enquiry rate, +30% qualified enquiries, +20% form completion; 95% source coverage and <1% failed submissions, reply within 15 minutes during business hours. These are targets, not forecasts. Aim for LCP ≤2.5s, INP ≤200ms, CLS ≤0.1 at p75; check field data when available.

## Outstanding
Cloudflare/GBP/GA4 account changes, production delivery test, Ring Studio Manager integration, persistent server idempotency (requires transactional storage), verified photo assets, actual bookings and lead data, mobile browser and performance measurements.

- Attribution is stored only after analytics consent; unknown sources are expected for declined consent. Disable GA4 enhanced outbound/form tracking if it could collect personal data from any remaining pages, and inspect DebugView. Design and booking WhatsApp drafts use explicit button actions instead of tracked outbound links.
