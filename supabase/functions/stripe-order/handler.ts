/**
 * The logic behind stripe-order, kept free of Deno globals so it can be
 * tested and previewed in Node as well. See index.ts for deploy notes.
 */
import { orderConfirmed, STORE, type Order } from '../_shared/email/templates.ts';
import { sendEmail } from '../_shared/email/send.ts';
import { BRAND } from '../_shared/email/layout.ts';

const enc = new TextEncoder();
const TOLERANCE_S = 300;

async function hmacHex(secret: string, payload: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(payload)));
  return Array.from(sig, (b) => b.toString(16).padStart(2, '0')).join('');
}

function safeEqual(x: string, y: string): boolean {
  if (x.length !== y.length) return false;
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return d === 0;
}

/** Stripe's scheme: header "t=<ts>,v1=<hex>[,v1=…]", signed payload "<ts>.<raw body>". */
export async function verifyStripe(raw: string, header: string | null, secret: string, now = Date.now()): Promise<boolean> {
  if (!header || !secret) return false;
  const parts = header.split(',').map((p) => {
    const i = p.indexOf('=');
    return [p.slice(0, i).trim(), p.slice(i + 1).trim()] as [string, string];
  });
  const t = parts.find(([k]) => k === 't')?.[1];
  const sigs = parts.filter(([k]) => k === 'v1').map(([, v]) => v);
  if (!t || !sigs.length) return false;
  if (Math.abs(now / 1000 - Number(t)) > TOLERANCE_S) return false;
  const expected = await hmacHex(secret, `${t}.${raw}`);
  return sigs.some((s) => safeEqual(s, expected));
}

export async function signStripe(raw: string, secret: string, t = Math.floor(Date.now() / 1000)): Promise<string> {
  return `t=${t},v1=${await hmacHex(secret, `${t}.${raw}`)}`;
}

const nzd = (cents: number | null | undefined) => (typeof cents === 'number' ? `NZ$${(cents / 100).toFixed(2)}` : 'See your Stripe receipt');

/** client_reference_id is "D<n>-<key>-<switch>-<label>" (store.js ref()). */
export function parseRef(ref: string | null | undefined): { packs: number; key?: string; build: string } {
  const m = /^D(\d+)-([A-Za-z0-9]+)-([A-Za-z0-9]+)-?(.*)$/.exec(ref ?? '');
  if (!m) return { packs: 1, build: 'Taptile Dialect' };
  const [, n, key, sw, label] = m;
  const pretty = label.replace(/_+/g, ' ').trim();
  const caseName = key[0] === 'b' ? 'Black case' : key[0] === 'w' ? 'White case' : '';
  const swName = `Gateron ${sw.toLowerCase()} switches`;
  const build = pretty ? `${pretty} · ${swName}` : [caseName, swName].filter(Boolean).join(' · ');
  return { packs: Number(n) || 1, key, build };
}

interface Address { line1?: string | null; line2?: string | null; city?: string | null; postal_code?: string | null; state?: string | null }
export interface Session {
  id: string;
  created?: number;
  payment_status?: string;
  client_reference_id?: string | null;
  customer_details?: { email?: string | null; name?: string | null; address?: Address | null } | null;
  shipping_details?: { name?: string | null; address?: Address | null } | null;
  collected_information?: { shipping_details?: { name?: string | null; address?: Address | null } | null } | null;
  amount_subtotal?: number | null;
  amount_total?: number | null;
  total_details?: { amount_shipping?: number | null } | null;
}

export function orderFromSession(s: Session, env: (k: string) => string | undefined): Order | null {
  const email = s.customer_details?.email;
  if (!email) return null;
  const ship = s.collected_information?.shipping_details ?? s.shipping_details ?? null;
  const ad: Address = ship?.address ?? s.customer_details?.address ?? {};
  const shipTo = [ad.line1, ad.line2, [ad.city, ad.postal_code].filter(Boolean).join(' ')].filter(Boolean).join(', ') || 'See your Stripe receipt';
  const ref = parseRef(s.client_reference_id);
  const win = env('PREORDER_WINDOW');
  const pre = env('SALE_MODE') === 'preorder' && win ? { window: win } : undefined;
  return {
    number: `TT-${s.id.slice(-8).toUpperCase()}`,
    email,
    name: ship?.name ?? s.customer_details?.name ?? undefined,
    build: ref.packs > 1 ? `${ref.packs}-pack · ${ref.build}` : ref.build,
    buildKey: ref.key,
    quantity: 1,
    subtotal: nzd(s.amount_subtotal),
    shipping: nzd(s.total_details?.amount_shipping ?? null),
    total: nzd(s.amount_total),
    shipTo,
    preorder: pre,
  };
}

export async function handleStripe(req: Request, env: (k: string) => string | undefined): Promise<Response> {
  if (req.method !== 'POST') return new Response('method not allowed', { status: 405 });
  const raw = await req.text();
  const ok = await verifyStripe(raw, req.headers.get('stripe-signature'), env('STRIPE_WEBHOOK_SECRET') ?? '');
  if (!ok) return new Response('bad signature', { status: 400 });

  let event: { id: string; type: string; data: { object: Session } };
  try {
    event = JSON.parse(raw);
  } catch {
    return new Response('bad json', { status: 400 });
  }
  // Only a finished, paid checkout is an order. Everything else: acknowledge and move on.
  if (event.type !== 'checkout.session.completed' && event.type !== 'checkout.session.async_payment_succeeded') {
    return new Response('ignored', { status: 200 });
  }
  const s = event.data.object;
  if (s.payment_status !== 'paid') return new Response('not paid yet', { status: 200 });

  const order = orderFromSession(s, env);
  if (!order) {
    console.error('stripe-order: no customer email on', s.id);
    return new Response('no email', { status: 200 });
  }

  const customer = await sendEmail({ ...orderConfirmed(order), to: order.email, tag: 'order-confirmed', idempotencyKey: `order-confirmed-${s.id}` });
  // Internal note. Plain on purpose: it is for us, and it must never fail on styling.
  const note = [
    `New order ${order.number}`,
    `Build: ${order.build}`,
    `Total: ${order.total} (shipping ${order.shipping})`,
    `Customer: ${order.name ?? ''} <${order.email}>`,
    `Ship to: ${order.shipTo}`,
    `Stripe checkout session: ${s.id}`,
    order.preorder ? `PRE-ORDER. Window told to the customer: ${order.preorder.window}` : `In stock: dispatch within ${STORE.dispatch}.`,
    '',
    'Next: lower STOCK in site.js, then send the shipped email with the NZ Post tracking number.',
    `Customer confirmation email: ${customer.ok ? 'sent' : 'FAILED ' + (customer.error ?? '')}`,
  ].join('\n');
  const escd = note.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  await sendEmail({
    subject: `New order ${order.number}: ${order.build}`,
    html: `<pre style="font:14px/1.5 Menlo,Consolas,monospace">${escd}</pre>`,
    text: note,
    to: BRAND.support,
    tag: 'order-internal',
    idempotencyKey: `order-internal-${s.id}`,
  });

  // A failed customer send returns 500 so Stripe retries; the idempotency key stops doubles.
  return new Response(customer.ok ? 'ok' : 'send failed', { status: customer.ok ? 200 : 500 });
}
