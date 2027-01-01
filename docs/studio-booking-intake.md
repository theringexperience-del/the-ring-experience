# Ring Studio workshop requests and custom jewellery enquiries

The workshop forms on the booking and offers pages deliver a pending request to Ring Studio. A receptionist confirms the session after checking the calendar again. A request alone holds no seats. The custom jewellery form sends a separate commission enquiry to the same staff inbox. It carries no workshop slot and the jeweller reviews cost, completion date and delivery options before the guest decides. Unrelated general contact forms remain outside Ring Studio.

## Configuration and rollout

Set these separately in each Cloudflare Pages environment.

- `STUDIO_WEBSITE_INTAKE_URL` points to the Ring Studio HTTPS origin and `/api/integrations/website-requests`.
- `STUDIO_WEBSITE_INTAKE_TOKEN` matches the website integration secret on that Ring Studio Worker. Keep it on the server and separate from staff credentials.

Deploy the Ring Studio integration first. It must acknowledge the requested time, commission type and any editable attachment. Older date-only and month availability requests remain supported.

## Design Studio handoff

- **Book this design** opens the workshop form. **Make it for me** opens the custom enquiry. Both use the current tab’s session storage for a 20-minute handoff. The editable model stays out of public query parameters. Guests can submit a written enquiry without attaching it.
- With explicit consent, the browser sends `designConsent: true` and the one- or two-ring `design` in a JSON request with `X-Ring-Design: 1`. The model may include engraving. The handler accepts up to 350,000 bytes of design data, 32,768 bytes of remaining fields and 384,000 bytes in total. Both sides validate the model and strip unrelated fields. The website excludes the editable file from staff email and Sheets.
- A commission uses `source: "custom-jewellery"` and `kind: "commission"`. For delivery in Sri Lanka or internationally, guests can supply their city and country. Studio receives the enquiry in notes, without a date, time, tier or maker count. The response must confirm `kind: "commission"`. Any attached design also requires `designReceived: true`.
- `GET /studio/menu` requests `?rates=1` on the private intake endpoint using the server credential. Only published LKR package rates and approved gemstone fields reach the guest. Disabled menus return empty lists. If the service is unavailable, the editor can display its website estimates. The separate `GET /studio/market` feed uses public Gem Lab listings priced in USD cents for the stone alone. A preview makes no reservation.

## Availability and delivery

- `GET /api/workshop-availability?date=YYYY-MM-DD&tier=essential&people=2` returns only the date, the `Asia/Colombo` time zone and a sorted array of available `HH:mm` starts. The website never caches these starts. Queries accept one to three makers and dates from today through 180 days ahead. The tier can be `essential`, `signature`, `ceremony` or empty for Help me choose. An empty array with HTTP 200 means there are no available starts. HTTP 503 means availability could not be checked.
- `POST /api/lead` passes the requested date, time, tier, maker count, package, contact details, notes and a stable submission ID to Studio. Studio rechecks availability before saving. The relay requires the same time in the acknowledgement before sending staff email or adding a sheet row. It retries transient failures once using the same submission ID.
- HTTP 409 with `slot_unavailable` means the guest needs to choose again. HTTP 503 with `calendar_unavailable` means the relay could not verify the request. Acknowledgements may be lost, so reuse the same submission ID when retrying the same request.
- Staff email shows preferred time in Sri Lanka time, date, maker count and pending status. The spreadsheet keeps its existing nine columns, including the preferred time in the message cell. The Studio copy excludes newsletter consent and marketing data.
- Untimed workshop enquiries without editable attachments, including groups needing individual assistance, retain the existing email and spreadsheet fallback. If Studio cannot accept one of these requests, the staff email flags it for manual review.

## Verification

Run `node --test tests/guest-studio.test.mjs tests/studio-booking.test.mjs tests/workshop-slots.test.mjs tests/design-delivery.test.mjs` for local calendar, delivery and privacy checks. Use a synthetic guest and intercepted notifications for integration tests. Confirm a pending request, check that a full session disappears, then try a stale selection and verify it creates no extra record or email. Verify that a commission reaches the staff inbox without creating a calendar entry, and that a missing design acknowledgement blocks notifications. Keep staging data separate from the live database.

## Exact starts and confirmation emails

The public picker groups available starts by hour. It displays only the quarter hours returned by Studio. On a fully open day there are 37 choices from 09:00 through 18:00 inclusive, Sri Lanka time. The last hour offers just 18:00. The calendar checks the whole workshop for overlaps and verifies the start again when a guest sends their request.

When reception chooses **Confirm & email**, Studio first saves the workshop, then signs the approved workshop details for `POST /api/workshop-confirmation`. This route verifies a short-lived signature using the existing shared integration secret and accepts only a single guest and a fixed template. It uses the existing website sender (`RESEND_API_KEY`, `RESEND_FROM_EMAIL`). The template contains the approved time in Sri Lanka, date, maker count, package, reference and directions. Deposits are arranged manually.

The sender uses one idempotency key per request. A provider acceptance does not guarantee inbox delivery. The Studio dashboard flags unverified submissions so reception can review them. No messages are triggered by opening the calendar, public form submission alone, declines or older requests.
