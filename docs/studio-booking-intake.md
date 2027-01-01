# Ring Studio workshop requests

The workshop forms on the booking and offers pages deliver a pending request to Ring Studio. A receptionist confirms the session after checking the calendar again. A request alone holds no seats. Custom jewellery and other general enquiries stay outside Ring Studio.

## Configuration and rollout

Set these separately in each Cloudflare Pages environment.

- `STUDIO_WEBSITE_INTAKE_URL` points to the Ring Studio HTTPS origin and `/api/integrations/website-requests`.
- `STUDIO_WEBSITE_INTAKE_TOKEN` matches the intake-only secret on that Ring Studio Worker. Keep it on the server and separate from staff credentials.

Deploy the Studio integration with date lookup and time acknowledgement before deploying the website. The original month lookup and date-only requests still work for older clients.

## Availability and delivery

- `GET /api/workshop-availability?date=YYYY-MM-DD&tier=essential&people=2` returns only the date, the `Asia/Colombo` time zone and a sorted array of available `HH:mm` starts. The website never caches these starts. Queries accept one to three makers and dates from today through 180 days ahead. The tier can be `essential`, `signature`, `ceremony` or empty for Help me choose. An empty array with HTTP 200 means there are no available starts. HTTP 503 means availability could not be checked.
- `POST /api/lead` passes the requested date, time, tier, maker count, package, contact details, notes and a stable submission ID to Studio. Studio rechecks availability before saving. The relay requires the same time in the acknowledgement before sending staff email or adding a sheet row. It retries transient failures once using the same submission ID.
- HTTP 409 with `slot_unavailable` means the guest needs to choose again. HTTP 503 with `calendar_unavailable` means the relay could not verify the request. Acknowledgements may be lost, so reuse the same submission ID when retrying the same request.
- Staff email shows preferred time in Sri Lanka time, date, maker count and pending status. The spreadsheet keeps its existing nine columns, including the preferred time in the message cell. The Studio copy excludes newsletter consent and marketing data.
- Enquiries without a chosen time, including groups needing individual assistance, retain the existing email and spreadsheet fallback. If Studio cannot accept one of these requests, the staff email flags it for manual review.

## Verification

Run `node --test tests/guest-studio.test.mjs tests/studio-booking.test.mjs tests/workshop-slots.test.mjs` for local calendar, delivery and privacy checks. Use a synthetic guest and intercepted notifications for integration tests. Confirm a pending request, check that a full session disappears, then try a stale selection and verify it creates no extra record or email. Keep staging data separate from the live database.
