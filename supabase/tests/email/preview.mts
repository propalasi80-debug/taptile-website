/**
 * Renders every email to ./preview (html + txt) and runs the stripe-order
 * webhook against a stubbed Resend: good signature, wrong secret, stale
 * timestamp. Also scans all copy for the hard-banned words. Nothing is sent.
 *
 *   node --experimental-strip-types supabase/tests/email/preview.mts
 */
(globalThis as any).Deno = { env: { get: (k: string) => ({ STRIPE_WEBHOOK_SECRET: 'whsec_test', RESEND_API_KEY: 'x', SUPABASE_URL: 'https://proj.supabase.co' } as any)[k] } };
const R = new URL('../../functions', import.meta.url).pathname;
const T = await import(R + '/_shared/email/templates.ts');
const H = await import(R + '/stripe-order/handler.ts');
const fs = await import('node:fs');
const out: Record<string, any> = {};
const user = { email: 'alex@example.com', user_metadata: { full_name: 'Alex Morgan' } };
const base = { token: '482913', token_hash: 'hash123', redirect_to: 'https://www.trytaptile.com/', site_url: 'https://www.trytaptile.com', token_new: '', token_hash_new: '' };
const sess = { id: 'cs_live_a1B2c3D4e5F6g7H8', payment_status: 'paid', client_reference_id: 'D1-bbbb-brown-Black_case_black_keys', customer_details: { email: 'alex@example.com', name: 'Alex Morgan' }, collected_information: { shipping_details: { name: 'Alex Morgan', address: { line1: '12 Example Street', city: 'Palmerston North', postal_code: '4410' } } }, amount_subtotal: 9999, amount_total: 10989, total_details: { amount_shipping: 990 } };
const order = H.orderFromSession(sess, (k: string) => undefined);
const pre = H.orderFromSession(sess, (k: string) => ({ SALE_MODE: 'preorder', PREORDER_WINDOW: '{{PRE-ORDER WINDOW}}' } as any)[k]);
out['01-order-confirmed'] = T.orderConfirmed(order);
out['02-order-confirmed-preorder'] = T.orderConfirmed(pre);
out['03-order-shipped'] = T.orderShipped({ number: order.number, name: 'Alex Morgan', tracking: 'NZ123456789', trackingUrl: 'https://www.nzpost.co.nz/tools/tracking' });
out['04-getting-started'] = T.orderDelivered({ number: order.number, name: 'Alex Morgan' });
out['05-preorder-update'] = T.preorderUpdate({ number: order.number, name: 'Alex Morgan', oldWindow: '{{OLD WINDOW}}', newWindow: '{{NEW WINDOW}}', reason: '{{One or two honest sentences on why the date moved.}}' });
out['06-return-change-of-mind'] = T.returnStarted({ number: order.number, name: 'Alex Morgan', reason: 'change-of-mind', returnAddress: '[FILL IN return address]' });
out['07-return-faulty'] = T.returnStarted({ number: order.number, name: 'Alex Morgan', reason: 'faulty', returnAddress: '[FILL IN return address]', labelUrl: 'https://example.com/label' });
out['08-refund'] = T.refundIssued({ number: order.number, name: 'Alex Morgan', amount: 'NZ$99.99' });
out['09-waitlist-welcome'] = T.waitlistWelcome('Taptile Dialect', 'https://example.com/leave');
out['10-launch'] = T.launchTemplate();
out['11-build-update'] = T.updateTemplate();
for (const type of ['signup','magiclink','recovery','invite','reauthentication','password_changed_notification']) {
  const es = T.authEmails(user, { ...base, email_action_type: type }, 'https://proj.supabase.co');
  es.forEach((e: any, i: number) => out[`2${['signup','magiclink','recovery','invite','reauthentication','password_changed_notification'].indexOf(type)}-auth-${type}`] = e);
}
const OUT = new URL('./preview', import.meta.url).pathname;
fs.mkdirSync(OUT, { recursive: true });
for (const [k, v] of Object.entries(out)) { fs.writeFileSync(`${OUT}/${k}.html`, v.html); fs.writeFileSync(`${OUT}/${k}.txt`, `Subject: ${v.subject}\n\n${v.text}`); }
// webhook test
const raw = JSON.stringify({ id: 'evt_1', type: 'checkout.session.completed', data: { object: sess } });
const sent: any[] = [];
(globalThis as any).fetch = async (url: string, init: any) => { sent.push({ url, body: JSON.parse(init.body), headers: init.headers }); return new Response(JSON.stringify({ id: 'em_' + sent.length }), { status: 200 }); };
const env = (k: string) => (globalThis as any).Deno.env.get(k);
const good = await H.handleStripe(new Request('http://x', { method: 'POST', headers: { 'stripe-signature': await H.signStripe(raw, 'whsec_test') }, body: raw }), env);
const bad = await H.handleStripe(new Request('http://x', { method: 'POST', headers: { 'stripe-signature': await H.signStripe(raw, 'wrong') }, body: raw }), env);
const old = await H.handleStripe(new Request('http://x', { method: 'POST', headers: { 'stripe-signature': await H.signStripe(raw, 'whsec_test', 1000) }, body: raw }), env);
console.log('webhook good', good.status, 'bad', bad.status, 'stale', old.status, 'sent', sent.map(s => s.body.to + ' | ' + s.body.subject + ' | ' + s.headers['Idempotency-Key']).join(' ;; '));
console.log(Object.keys(out).length, 'emails');
const all = Object.values(out).map((v: any) => v.html + v.text + v.subject).join('\n');
for (const bad of [/backlit|backlight|per-key|Cherry/i, /Made in New Zealand/, /undefined|NaN|\$\{/]) console.log(bad, bad.test(all) ? 'FOUND' : 'clean');
