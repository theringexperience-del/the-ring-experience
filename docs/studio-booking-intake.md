# Ring Studio booking requests

The two public workshop forms, `book-experience` and `our-offers`, send a minimal structured copy of their lead to Ring Studio, as well as keeping email and the existing sheet delivery. Custom jewellery and other enquiries are not imported.

Configure on Cloudflare Pages (production and preview independently):
- `STUDIO_WEBSITE_INTAKE_URL`: production Ring Studio HTTPS origin plus `/api/integrations/website-requests`.
- `STUDIO_WEBSITE_INTAKE_TOKEN`: the matching intake-only secret from the Ring Studio Worker. Never use a staff credential or put it in front-end environment variables.

If the Studio responds with the reference, the receipt email marks it as saved for reception review. If that configured route fails after a short retry with the same submission ID, the receipt email tells reception to review manually. No workshop is confirmed by this relay. It sends the name, contact, package, preferred date, maker count when exact, and notes. It doesn't send newsletter consent, upload files, marketing data, or access to the wider mailbox.

Confirm in staging first, with a synthetic guest and disabled notification delivery, that exactly one pending request is visible. Do not put staging and production on the same Worker database or use live guest details in tests.
