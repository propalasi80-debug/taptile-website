/**
 * Stripe → order confirmation email.
 *
 * Stripe calls this when a Payment Link checkout completes. It checks the
 * Stripe-Signature header, then sends:
 *   1. the customer their order confirmation (templates.ts orderConfirmed), and
 *   2. support@ a plain "new order" note with the build and address, so the
 *      order can be packed and STOCK in site.js lowered.
 * Stripe still sends its own payment receipt; this is the order email the
 * thanks page promises "from support@trytaptile.com".
 *
 * Deploy with JWT verification OFF (Stripe does not send a Supabase key):
 *   supabase functions deploy stripe-order --no-verify-jwt
 * Secrets:
 *   STRIPE_WEBHOOK_SECRET  whsec_… from the Stripe webhook endpoint
 *   RESEND_API_KEY         sending key
 *   SALE_MODE              optional: 'instock' (default) or 'preorder'
 *   PREORDER_WINDOW        required when SALE_MODE=preorder, e.g. "late January 2027"
 * No Stripe secret key is needed: everything comes in the signed event.
 */
import { handleStripe } from './handler.ts';

Deno.serve((req: Request) => handleStripe(req, (k) => Deno.env.get(k)));
