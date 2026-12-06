# Email

Every email Taptile sends is written once, in `supabase/functions/_shared/email/`,
and sent through Resend from **Taptile &lt;support@trytaptile.com&gt;**, with replies
going to the same address (Google Workspace receives them).

Restyled 6 Dec 2026 to match the live store: cloudy light-grey header, white
body, Inter with an Instrument Serif italic accent line, black pill buttons, the
store's #DCDCDC footer. Preview every email with:

    node --experimental-strip-types supabase/tests/email/preview.mts

It writes `supabase/tests/email/preview/*.html` and runs the Stripe webhook
against a stubbed Resend. Nothing is sent.

## Which email, sent by what

| Email | Trigger | Code |
|---|---|---|
| Order confirmed (in stock / pre-order) | Automatic: Stripe webhook `checkout.session.completed` | `functions/stripe-order` → `orderConfirmed()` |
| New-order note to support@ | Automatic, same webhook | `functions/stripe-order` |
| Shipped (tracking) | By hand when the NZ Post label is made | `orderShipped()` |
| Getting started | By hand, ~3 days after shipping | `orderDelivered()` |
| Pre-order date changed | By hand, only if a window moves | `preorderUpdate()` |
| Return: change of mind / faulty | By hand, when a return is agreed | `returnStarted()` |
| Refund sent | By hand, when Stripe refund is issued | `refundIssued()` |
| Waitlist welcome | Automatic: the site calls `waitlist-confirmation` | `waitlistWelcome()` |
| Orders open / build update | Resend Broadcast to the waitlist | `launchTemplate()`, `updateTemplate()` |
| 13 account emails (sign-up, sign-in link, reset, invite, code, security notices) | Supabase Send Email hook | `functions/auth-email` → `authEmails()` |
| Payment receipt | Stripe itself | Stripe dashboard → Settings → Branding / Customer emails |

"By hand" means: ask Claude in the project ("send the shipped email for order
TT-…, tracking NZ…") and it renders the template and sends it through Resend.

## Images

Email images live in `public/email/` and are served from
`https://www.trytaptile.com/email/…`. `vercel.json` keeps `email/` out of the
SPA rewrite. **Any redirect of trytaptile.com to the store must also leave
`/email/` (and `/leave`) alone**, or every email image breaks.

## Swapping a render

Renders will change. Every email image is listed once in `IMAGES` in
`layout.ts`. To swap one: replace the file in `public/email/` under the same
name (1200px wide, same aspect ratio), bump `IMG_VERSION`, merge, and redeploy
the functions. Images load from the site, so emails already in inboxes show the
new render too.

## Signature

`signature.html` is the matching Gmail signature for support@trytaptile.com
(Gmail → Settings → General → Signature).

## Setup (once)

1. **Resend** account held by an adult (Resend's terms: account holders must be
   18+). Domain `trytaptile.com` verified: SPF, DKIM (`resend._domainkey`) and the
   `send.` MX/TXT records in Vercel DNS, plus a DMARC record.
2. **Supabase secrets:** `RESEND_API_KEY`, `STRIPE_WEBHOOK_SECRET`, optional
   `SALE_MODE` / `PREORDER_WINDOW`.
3. **Deploy:** `supabase functions deploy stripe-order --no-verify-jwt`,
   `waitlist-confirmation`, `waitlist-leave --no-verify-jwt`, `auth-email --no-verify-jwt`.
4. **Stripe webhook:** endpoint `https://<project>.supabase.co/functions/v1/stripe-order`,
   events `checkout.session.completed` and `checkout.session.async_payment_succeeded`.
5. **Store site.js:** `SUPABASE_URL` and `SUPABASE_ANON_KEY` filled in, so the
   waitlist form stores sign-ups and triggers the welcome email.

## Copy rules

Never "backlit", "backlight" or "per-key RGB": the 13 LEDs are underglow only.
"MX-compatible", never the other brand. "Designed and assembled in New Zealand".
No price or date that Jenil has not confirmed: those are send-time values.
The legal seller name appears in terms only, never in an email.

## Why light, not dark

The store moved from near-black to light grey and white. Light emails also
survive Gmail and Outlook dark-mode inversion far better than dark ones.
