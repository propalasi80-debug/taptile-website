/**
 * Every email Taptile sends, written once.
 *
 *   Account (via the Supabase Send Email Hook, see functions/auth-email):
 *     signup, invite, magiclink, recovery, email_change (both halves),
 *     reauthentication, and the security notices Supabase can send:
 *     password / email / phone changed, sign-in method linked / unlinked,
 *     two-step sign-in on / off.
 *   Waitlist (functions/waitlist-confirmation): the welcome email.
 *   Broadcasts and orders (rendered from here, stored as Resend templates):
 *     launch, build update, order confirmed, order shipped.
 *
 * Voice (Dec 2026, matches the store): confident and a little salesy, never
 * vague. Short sentences, real numbers, show off the build quality. Say what
 * happened, what to do next, and what happens if you do nothing.
 * Hard rules: never 'backlit'/'backlight'/'per-key RGB' (the 13 LEDs are
 * underglow only); 'MX-compatible', never the other brand; 'Designed and
 * assembled in New Zealand'. No price or date that Jenil has not confirmed:
 * anything unconfirmed is a variable filled at send time.
 */
import { BRAND, C, IMAGES, a, esc, img, page, render, strong, type Email, type Message } from './layout.ts';

/* ------------------------------------------------------------- account -- */
export interface AuthUser {
  email: string;
  new_email?: string;
  user_metadata?: Record<string, unknown>;
}

export interface AuthEmailData {
  token: string;
  token_hash: string;
  redirect_to: string;
  email_action_type: string;
  site_url: string;
  token_new: string;
  token_hash_new: string;
  old_email?: string;
  old_phone?: string;
  provider?: string;
  factor_type?: string;
}

export interface Outgoing extends Email {
  to: string;
  tag: string;
  idempotencyKey?: string;
  headers?: Record<string, string>;
}

/** The link Supabase verifies before sending the person on to redirect_to. */
export function verifyUrl(supabaseUrl: string, tokenHash: string, type: string, redirectTo: string): string {
  const q = new URLSearchParams({ token: tokenHash, type, redirect_to: redirectTo });
  return `${supabaseUrl.replace(/\/$/, '')}/auth/v1/verify?${q.toString()}`;
}

function firstName(user: AuthUser): string {
  const full = user.user_metadata?.['full_name'];
  return typeof full === 'string' && full.trim() ? full.trim().split(/\s+/)[0] : '';
}

function providerName(p?: string): string {
  const names: Record<string, string> = { google: 'Google', github: 'GitHub', apple: 'Apple', email: 'Email and password' };
  return (p && names[p]) || (p ? p[0].toUpperCase() + p.slice(1) : 'A sign-in method');
}


/**
 * One Supabase hook call can mean more than one email: a secure email change
 * confirms at both the old and the new address.
 */
export function authEmails(user: AuthUser, d: AuthEmailData, supabaseUrl: string): Outgoing[] {
  const redirect = d.redirect_to || d.site_url || BRAND.site;
  const forgot = `${BRAND.site}/forgot-password`;
  const type = d.email_action_type;
  const out: Outgoing[] = [];
  const add = (to: string, m: Message, key?: string) =>
    out.push({ ...render(m), to, tag: `auth-${type}`, idempotencyKey: key ? `auth-${type}-${key}` : undefined });

  switch (type) {
    case 'signup': {
      const url = verifyUrl(supabaseUrl, d.token_hash, 'signup', redirect);
      add(user.email, {
        subject: 'Confirm your email for Taptile',
        preheader: 'One tap and your account is ready.',
        label: 'Confirm your email',
        heading: 'Nearly there.',
        blocks: [
          { kind: 'p', html: `Thanks for making a Taptile account. Tap below to confirm ${strong(user.email)} and you're all set.` },
          { kind: 'button', label: 'Confirm my email', url },
          { kind: 'link', url },
          { kind: 'note', html: "Didn't sign up? No worries &mdash; just ignore this and nothing will happen." },
        ],
        footer: { kind: 'account' },
      }, d.token_hash);
      break;
    }
    case 'invite': {
      const url = verifyUrl(supabaseUrl, d.token_hash, 'invite', redirect);
      const name = firstName(user);
      add(user.email, {
        subject: "You're invited to the Taptile team",
        preheader: 'Set a password and you’re in.',
        label: 'Team invite',
        heading: 'Welcome to the team.',
        blocks: [
          { kind: 'p', html: `${name ? `Hi ${esc(name)} &mdash; y` : 'Y'}ou've been invited to the Taptile team dashboard. It's where we write the build updates and keep an eye on the waitlist.` },
          { kind: 'p', html: `Set a password for ${strong(user.email)} and you're in.` },
          { kind: 'button', label: 'Set my password', url },
          { kind: 'link', url },
          { kind: 'note', html: "The link works once. Weren't expecting an invite? Just ignore it." },
          { kind: 'signoff' },
        ],
        footer: { kind: 'account' },
      }, d.token_hash);
      break;
    }
    case 'magiclink': {
      const url = verifyUrl(supabaseUrl, d.token_hash, 'magiclink', redirect);
      add(user.email, {
        subject: 'Your Taptile sign-in link',
        preheader: 'Tap to sign in. Works once, lasts an hour.',
        label: 'Sign in',
        heading: "Here's your way in.",
        blocks: [
          { kind: 'p', html: `Tap below to sign in as ${strong(user.email)}. The link works once and lasts an hour.` },
          { kind: 'button', label: 'Sign me in', url },
          { kind: 'link', url },
          { kind: 'note', html: "Didn't ask for this? You can ignore it &mdash; nobody gets in without this link." },
        ],
        footer: { kind: 'account' },
      }, d.token_hash);
      break;
    }
    case 'recovery': {
      const url = verifyUrl(supabaseUrl, d.token_hash, 'recovery', redirect);
      add(user.email, {
        subject: 'Reset your Taptile password',
        preheader: 'Pick a new one — the link lasts an hour.',
        label: 'Password reset',
        heading: "Let's get you back in.",
        blocks: [
          { kind: 'p', html: `Someone (hopefully you) asked to reset the password for ${strong(user.email)}. Tap below to pick a new one &mdash; the link works once and lasts an hour.` },
          { kind: 'button', label: 'Pick a new password', url },
          { kind: 'link', url },
          { kind: 'note', html: "Wasn't you? Just ignore this. Your password won't change." },
        ],
        footer: { kind: 'account' },
      }, d.token_hash);
      break;
    }
    case 'email_change': {
      const newEmail = user.new_email ?? '';
      // Supabase's field names are swapped for backward compatibility:
      // token_hash_new goes with the CURRENT address, token_hash with the NEW one.
      const secure = Boolean(d.token_hash_new && d.token_hash);
      if (secure) {
        const urlOld = verifyUrl(supabaseUrl, d.token_hash_new, 'email_change', redirect);
        add(user.email, {
          subject: 'Changing your Taptile email?',
          preheader: `Confirm the move to ${newEmail}.`,
          label: 'Email change',
          heading: 'Moving to a new email?',
          blocks: [
            { kind: 'p', html: `We got a request to switch your Taptile account from ${strong(user.email)} to ${strong(newEmail)}. If that's you, confirm below &mdash; we'll send a quick check to the new address too.` },
            { kind: 'button', label: 'Yes, that was me', url: urlOld },
            { kind: 'link', url: urlOld },
          ],
          footer: { kind: 'security' },
        }, `${d.token_hash_new}-old`);
      }
      const hashForNew = d.token_hash || d.token_hash_new;
      if (newEmail && hashForNew) {
        const urlNew = verifyUrl(supabaseUrl, hashForNew, 'email_change', redirect);
        add(newEmail, {
          subject: 'Confirm your new email for Taptile',
          preheader: 'One tap to make this your Taptile email.',
          label: 'Email change',
          heading: 'Is this your new address?',
          blocks: [
            { kind: 'p', html: `Confirm ${strong(newEmail)} and it becomes the email for your Taptile account.` },
            { kind: 'button', label: 'Confirm this email', url: urlNew },
            { kind: 'link', url: urlNew },
            { kind: 'note', html: 'Not you? Ignore this and nothing changes.' },
          ],
          footer: { kind: 'account' },
        }, `${hashForNew}-new`);
      }
      break;
    }
    case 'reauthentication': {
      add(user.email, {
        subject: `${d.token} is your Taptile code`,
        preheader: 'Pop it in to confirm it’s you.',
        label: 'Verification code',
        heading: "Here's your code.",
        blocks: [
          { kind: 'p', html: "Pop this in to confirm it's you. It only lasts a few minutes." },
          { kind: 'code', code: d.token },
          { kind: 'note', html: `Didn't ask for a code? Someone might have your password &mdash; ${a(forgot, 'reset it here')} and reply to let us know.` },
        ],
        footer: { kind: 'security' },
      }, d.token_hash || d.token);
      break;
    }
    case 'password_changed_notification':
      add(user.email, notice('Your Taptile password was changed', 'Your password was changed.',
        `Just a heads-up: the password for ${strong(user.email)} was changed. If that was you, you're all set &mdash; nothing else to do.`, forgot));
      break;
    case 'email_changed_notification':
      add(d.old_email || user.email, notice('Your Taptile email was changed', 'Your email was changed.',
        `Just a heads-up: your Taptile account now uses ${strong(user.email)} instead of ${strong(d.old_email || 'this address')}. If you made the change, you're all set.`, forgot));
      break;
    case 'phone_changed_notification':
      add(user.email, notice('Your Taptile phone number was changed', 'Your phone number was changed.',
        "Just a heads-up: the phone number on your Taptile account was changed. If that was you, you're all set.", forgot));
      break;
    case 'identity_linked_notification':
      add(user.email, notice(`${providerName(d.provider)} is now linked to Taptile`, `${providerName(d.provider)} is linked.`,
        `You can now sign in to Taptile with ${strong(providerName(d.provider))}. If you set that up, you're all set.`, forgot));
      break;
    case 'identity_unlinked_notification':
      add(user.email, notice(`${providerName(d.provider)} was removed from Taptile`, `${providerName(d.provider)} was removed.`,
        `${strong(providerName(d.provider))} can't be used to sign in to your Taptile account anymore. If you removed it, you're all set.`, forgot));
      break;
    case 'mfa_factor_enrolled_notification':
      add(user.email, notice('Two-step sign-in is on', 'Two-step sign-in is on.',
        `Nice &mdash; your Taptile account now asks for a second step${d.factor_type ? ` (${esc(d.factor_type.toUpperCase())})` : ''} when you sign in. That makes it a lot harder for anyone else to get in.`, forgot));
      break;
    case 'mfa_factor_unenrolled_notification':
      add(user.email, notice('Two-step sign-in was turned off', 'Two-step sign-in is off.',
        `Two-step sign-in${d.factor_type ? ` (${esc(d.factor_type.toUpperCase())})` : ''} was turned off for your Taptile account. If you did that, you're all set &mdash; though we'd suggest turning it back on.`, forgot));
      break;
    default:
      // A new action type we haven't written yet: send something sensible
      // rather than nothing, and say so in the logs.
      console.warn('auth-email: unknown action type', type);
      if (d.token_hash) {
        const url = verifyUrl(supabaseUrl, d.token_hash, type, redirect);
        add(user.email, {
          subject: 'Quick check from Taptile',
          preheader: 'One tap to carry on.',
          label: 'Confirm',
          heading: 'Just checking it’s you.',
          blocks: [
            { kind: 'p', html: `Tap below to carry on with your Taptile account, ${strong(user.email)}.` },
            { kind: 'button', label: 'Carry on', url },
            { kind: 'link', url },
          ],
          footer: { kind: 'account' },
        }, d.token_hash);
      }
  }
  return out;
}

/** The shared shape of every "something changed on your account" notice. */
function notice(subject: string, heading: string, html: string, forgot: string): Message {
  return {
    subject,
    preheader: "Just letting you know. If it wasn't you, we'll help.",
    label: 'Account security',
    heading,
    blocks: [
      { kind: 'p', html },
      { kind: 'button', label: "Wasn't me — reset my password", url: forgot },
    ],
    footer: { kind: 'security' },
  };
}

/* ------------------------------------------------------------ store facts -- */
/*
 * Confirmed by Jenil (project memory, Dec 2026). Change them here and every
 * email follows. Anything not confirmed is NOT here: it is a send-time value.
 */
export const STORE = {
  price: 'NZ$99.99',
  shipping: 'NZ$9.90',
  shippingLine: 'Flat NZ$9.90 anywhere in New Zealand, rural included',
  dispatch: '1–3 working days',
  carrier: 'NZ Post tracked courier',
  changeOfMind: '7 days',
  warranty: '12 months',
  app: 'https://app.trytaptile.com',
  packs: 148,
};

const SPEC: [string, string][] = [
  ['Nine keys', 'Gateron switches in hot-swap, MX-compatible sockets. Brown, red or blue.'],
  ['Two dials', 'Knurled aluminium. Spin for volume, zoom or a timeline. Click to do more.'],
  [`${STORE.packs} preset packs`, 'Pick your app and the keys become its shortcuts.'],
  ['13 underglow LEDs', 'Light your desk through the lattice. Never through the keys.'],
];

/** Which hero render to show for a build: the store's build key starts with the case colour. */
export function heroFor(buildKey?: string): { src: string; alt: string; height: number } {
  const c = (buildKey ?? '').charAt(0);
  if (c === 'w') return { src: img(IMAGES.heroWhite), alt: 'Taptile Dialect, white', height: 360 };
  if (c === 'b') return { src: img(IMAGES.heroBlack), alt: 'Taptile Dialect, black', height: 360 };
  return { src: img(IMAGES.heroDialect), alt: 'Taptile Dialect', height: 360 };
}

/* ------------------------------------------------------------- waitlist -- */
export function waitlistWelcome(interest: string, leaveUrl: string): Email {
  const board = interest && interest !== 'Not sure yet' ? interest : 'Taptile Dialect';
  return render({
    subject: "You're on the list. Dialect is coming.",
    preheader: 'First access when orders open. Here is what you are waiting for.',
    label: 'Waitlist',
    heading: "You're in.",
    accent: 'First to know.',
    hero: { src: img(IMAGES.heroDialect), alt: 'Taptile Dialect', height: 360 },
    blocks: [
      { kind: 'lead', html: `Thanks for joining. When the ${esc(board)} opens for orders, you hear about it <strong style="color:${C.ink};font-weight:600;">before anyone else</strong>, so you get first pick of the batch.` },
      { kind: 'p', html: 'Dialect is nine keys and two dials that sit beside your mouse and take over the clicks you make a hundred times a day. Less hunting through menus. More time on the actual work.' },
      { kind: 'features', items: SPEC },
      { kind: 'facts', rows: [['Price', STORE.price], ['Shipping', `Flat ${STORE.shipping}, NZ-wide`], ['Your spot', 'First access to batch one'], ['Emails', 'Only when there is real news']] },
      { kind: 'button', label: 'Explore Dialect', url: page('home') },
      { kind: 'note', html: 'Got a question, or an app you want a preset pack for? Hit reply. It comes straight to us.' },
      { kind: 'signoff' },
    ],
    footer: { kind: 'list', leaveUrl },
  });
}

/* ---------------------------------------------------- broadcasts (Resend) -- */
/*
 * Launch and build updates go out as Resend Broadcasts. Their variables use
 * Resend's triple-brace syntax and are filled in at send time.
 * RESEND_UNSUBSCRIBE_URL is Resend's own one-click unsubscribe.
 */
export function launchTemplate(): Email {
  return render({
    subject: 'Dialect is open. You are first in line.',
    preheader: 'You joined the waitlist, so you get first go before we post it anywhere.',
    label: 'Orders open',
    heading: 'One hand.',
    accent: 'Your whole workflow.',
    hero: { src: img(IMAGES.heroLaunch), alt: 'Taptile Dialect: nine keys and two dials', height: 315 },
    blocks: [
      { kind: 'lead', html: "When you joined the waitlist we promised you'd hear first. This is that email. The first batch of the Taptile Dialect is open, and you get first go before we post it anywhere else." },
      { kind: 'features', items: SPEC },
      { kind: 'facts', rows: [['Dialect', STORE.price], ['Shipping', `Flat ${STORE.shipping}, rural included`], ['Dispatch', '{{{DISPATCH}}}'], ['This batch', '{{{BATCH_SIZE}}}']] },
      { kind: 'button', label: 'Get your Dialect', url: '{{{ORDER_URL}}}', alt: { label: 'See it in 3D', url: page('home') } },
      { kind: 'note', html: `Plug-and-play on Mac, Windows and Linux, no drivers. ${STORE.warranty} warranty and ${STORE.changeOfMind} to change your mind. Questions before you order? Reply and ask, we answer every one.` },
      { kind: 'signoff' },
    ],
    footer: { kind: 'list', leaveUrl: '{{{RESEND_UNSUBSCRIBE_URL}}}' },
  });
}

export function updateTemplate(): Email {
  return render({
    subject: '{{{TITLE}}}',
    preheader: '{{{SUMMARY}}}',
    label: 'From the build',
    heading: '{{{TITLE}}}',
    blocks: [
      { kind: 'lead', html: '{{{SUMMARY}}}' },
      { kind: 'button', label: 'Read the full update', url: '{{{URL}}}' },
      { kind: 'note', html: 'Thoughts? Hit reply. We read everything.' },
      { kind: 'signoff' },
    ],
    footer: { kind: 'list', leaveUrl: '{{{RESEND_UNSUBSCRIBE_URL}}}' },
  });
}

/* ------------------------------------------------------------------ orders -- */
export interface Order {
  number: string;          // what the customer quotes back to us
  email: string;
  name?: string;
  build: string;           // human-readable build, e.g. "Black case · black keys · brown switches"
  buildKey?: string;       // the store's key, first letter = case colour
  quantity: number;
  subtotal: string;        // "NZ$99.99"
  shipping: string;        // "NZ$9.90"
  total: string;
  shipTo: string;          // one line
  preorder?: { window: string }; // set when it was sold as a pre-order
}

const hi = (name?: string) => (name ? `Hi ${esc(name.split(/\s+/)[0])}, ` : '');

export function orderConfirmed(o: Order): Email {
  const pre = o.preorder;
  return render({
    subject: `Order confirmed: your Dialect is locked in (${o.number})`,
    preheader: pre
      ? `Pre-order ${o.number}. Estimated dispatch: ${pre.window}. Cancel any time before dispatch for a full refund.`
      : `Built, tested key by key, and dispatched within ${STORE.dispatch}.`,
    label: 'Order confirmed',
    heading: 'Thank you.',
    accent: "It's yours.",
    hero: heroFor(o.buildKey),
    blocks: [
      { kind: 'lead', html: `${hi(o.name)}your payment went through and your Dialect is reserved with your name on it. Nine keys, two knurled aluminium dials and 13 underglow LEDs, assembled and tested in New Zealand before it ever leaves us.` },
      { kind: 'facts', rows: [['Order', o.number], ['Build', o.build], ...(o.quantity > 1 ? [['Quantity', String(o.quantity)] as [string, string]] : []), ['Subtotal', o.subtotal], ['Shipping', o.shipping]], total: ['Total paid', o.total] },
      { kind: 'h2', text: 'What happens next' },
      { kind: 'steps', items: pre
        ? [
            ['We build it', 'Your Dialect goes into the next build. We assemble it, test every key, dial and light, and record its serial number against your order.'],
            ['We ship it', `Estimated dispatch: <strong style="color:${C.ink};">${esc(pre.window)}</strong>, by ${STORE.carrier}. If that changes we email you, and you can cancel for a full refund.`],
            ['You plug it in', 'It works as a standard USB keyboard with nothing installed. The quick start takes about a minute.'],
          ]
        : [
            ['We build it', 'We assemble your Dialect, test every key, dial and light, and record its serial number against your order.'],
            ['We ship it', `Dispatched within ${STORE.dispatch} by ${STORE.carrier}. You get the tracking number by email the moment it leaves.`],
            ['You plug it in', 'It works as a standard USB keyboard with nothing installed. The quick start takes about a minute.'],
          ] },
      { kind: 'facts', rows: [['Shipping to', o.shipTo]] },
      { kind: 'button', label: 'Get set up before it lands', url: page('support'), alt: { label: `Browse ${STORE.packs} packs`, url: page('packs') } },
      { kind: 'note', html: `Stripe emails your payment receipt separately, and your card statement shows <strong style="color:${C.ink};">TAPTILE</strong>. ${pre ? 'Pre-orders can be cancelled for a full refund any time before dispatch.' : `Changed your mind? You have ${STORE.changeOfMind} after it arrives.`} See ${a(page('returns'), 'returns and warranty')}.` },
      { kind: 'signoff' },
    ],
    footer: { kind: 'order' },
  });
}

export interface Shipment { number: string; name?: string; buildKey?: string; tracking: string; trackingUrl: string }

export function orderShipped(s: Shipment): Email {
  return render({
    subject: 'Your Dialect is on its way',
    preheader: `Order ${s.number} just left us. NZ Post tracked, usually 1–3 working days to your door.`,
    label: 'Shipped',
    heading: 'Your Dialect',
    accent: 'is on its way.',
    hero: { src: img(IMAGES.heroBox), alt: 'The Dialect in its box', height: 450 },
    blocks: [
      { kind: 'lead', html: `${hi(s.name)}it's tested, boxed and with NZ Post. Delivery usually takes 1 to 3 working days, a little longer for rural addresses.` },
      { kind: 'facts', rows: [['Order', s.number], ['Carrier', STORE.carrier], ['Tracking', s.tracking]] },
      { kind: 'button', label: 'Track your parcel', url: s.trackingUrl },
      { kind: 'h2', text: 'While you wait' },
      { kind: 'steps', items: [
        ['Pick your presets', `Open ${a(STORE.app, 'Taptile for Business')} in your browser and choose from ${STORE.packs} preset packs for the apps you use.`],
        ['Plan your layout', `Nine keys go a long way: layers, tap-and-hold and macros. The ${a(page('support'), 'support page')} shows how.`],
      ] },
      { kind: 'note', html: "Tracking can take a few hours to wake up. If it hasn't moved for 3 working days, reply to this email and we chase NZ Post for you." },
      { kind: 'signoff' },
    ],
    footer: { kind: 'order' },
  });
}

export function orderDelivered(o: { number: string; name?: string }): Email {
  return render({
    subject: "Welcome to Dialect. Here's your first minute.",
    preheader: 'Plug it in, it just works. Then make it yours.',
    label: 'Getting started',
    heading: 'Welcome',
    accent: 'to Dialect.',
    hero: { src: img(IMAGES.heroUnbox), alt: 'Everything in the Dialect box', height: 515 },
    blocks: [
      { kind: 'lead', html: `${hi(o.name)}your Dialect should be on your desk by now. Here is the one-minute version.` },
      { kind: 'steps', items: [
        ['Plug it in', 'USB-C straight into your computer, not a hub. The underglow comes on in white.'],
        ['It just works', 'Mac, Windows or Linux. It is a standard USB keyboard, so there is nothing to install.'],
        ['Make it yours', `Load a preset pack in ${a(STORE.app, 'Taptile for Business')}, or remap every key and dial in Vial. Your layout is saved on the Dialect itself, so it works the same on any computer.`],
      ] },
      { kind: 'features', items: [
        ['Swap the switches', 'Hot-swap, MX-compatible sockets. Pull a switch, press a new one in. No soldering.'],
        ['Use layers', 'Set a key to switch layers and every key and both dials take on new jobs.'],
      ] },
      { kind: 'button', label: 'Open Taptile for Business', url: STORE.app, alt: { label: 'Quick start', url: page('support') } },
      { kind: 'note', html: `You have ${STORE.changeOfMind} to change your mind and a ${STORE.warranty} warranty on top of your Consumer Guarantees Act rights. Love it? Tag us ${a('https://www.instagram.com/trytaptile/', '@trytaptile')}.` },
      { kind: 'signoff' },
    ],
    footer: { kind: 'order' },
  });
}

export function preorderUpdate(o: { number: string; name?: string; oldWindow: string; newWindow: string; reason: string }): Email {
  return render({
    subject: `An update on your Dialect pre-order (${o.number})`,
    preheader: `New estimated dispatch: ${o.newWindow}. Prefer not to wait? Full refund, no conditions.`,
    label: 'Pre-order update',
    heading: 'A quick update',
    accent: 'on your pre-order.',
    blocks: [
      { kind: 'lead', html: `${hi(o.name)}${esc(o.reason)}` },
      { kind: 'facts', rows: [['Order', o.number], ['Was', o.oldWindow], ['Now', o.newWindow]] },
      { kind: 'p', html: "You don't need to do anything to keep your place. If you'd rather not wait, reply with <strong style=\"color:#0B0B0C;\">cancel</strong> and we refund you in full, no conditions. You can do that any time before it's dispatched." },
      { kind: 'p', html: "Sorry for the wait. We'd rather ship it late than ship it wrong." },
      { kind: 'signoff' },
    ],
    footer: { kind: 'order' },
  });
}

export function returnStarted(r: { number: string; name?: string; reason: 'change-of-mind' | 'faulty'; returnAddress: string; labelUrl?: string }): Email {
  const faulty = r.reason === 'faulty';
  return render({
    subject: faulty ? `We're on it: your Dialect return (${r.number})` : `Your return is set up (${r.number})`,
    preheader: faulty ? 'We pay the postage both ways. Here is how to send it.' : 'Here is where to send it, and when your refund lands.',
    label: 'Return',
    heading: faulty ? "Sorry about that." : 'No problem.',
    accent: faulty ? "We'll make it right." : "Here's how it works.",
    blocks: [
      { kind: 'lead', html: faulty
        ? `${hi(r.name)}thanks for telling us. Send it back and we will repair it, replace it or refund you, and we pay the postage both ways.`
        : `${hi(r.name)}your change-of-mind return is approved. Send it back unused, in its box with everything that came with it.` },
      { kind: 'facts', rows: [['Order', r.number], ['Send it to', r.returnAddress], ['Postage', faulty ? 'Paid by us' : 'Paid by you, tracked recommended']] },
      ...(r.labelUrl ? [{ kind: 'button' as const, label: 'Get your prepaid label', url: r.labelUrl }] : []),
      { kind: 'h2', text: 'What happens next' },
      { kind: 'steps', items: faulty
        ? [
            ['Pack it up', 'Use the original box if you still have it. Include the cable.'],
            ['We check it', 'Within 1 working day of it arriving we tell you whether we repair it, replace it or refund you.'],
            ['Sorted', 'Refunds start within 2 working days of agreeing one, and the money is back within 10 working days.'],
          ]
        : [
            ['Pack it up', 'Unused, in its box, with everything that came with it.'],
            ['We check it', 'We start your refund within 2 working days of checking the returned unit.'],
            ['Refunded', `The price of the Dialect is back on your card within 10 working days. The original ${STORE.shipping} shipping is not refunded.`],
          ] },
      { kind: 'note', html: `Full details are on our ${a(page('returns'), 'returns and warranty page')}. These sit on top of your rights under the Consumer Guarantees Act.` },
      { kind: 'signoff' },
    ],
    footer: { kind: 'order' },
  });
}

export function refundIssued(r: { number: string; name?: string; amount: string }): Email {
  return render({
    subject: `Your refund of ${r.amount} is on its way (${r.number})`,
    preheader: 'It is back on your card within 10 working days.',
    label: 'Refund',
    heading: 'Refund sent.',
    accent: 'Thanks for trying Dialect.',
    blocks: [
      { kind: 'lead', html: `${hi(r.name)}we've refunded ${strong(r.amount)} to the card you paid with. Banks take a few days to show it, and it is back with you within 10 working days.` },
      { kind: 'facts', rows: [['Order', r.number], ['Refunded', r.amount]] },
      { kind: 'p', html: "If something about Dialect didn't work for you, we'd honestly love to know. Hit reply, even if it's one line." },
      { kind: 'signoff' },
    ],
    footer: { kind: 'order' },
  });
}

/* ------------------------------------------------------- previews & tests -- */
export const SAMPLE_ORDER: Order = {
  number: 'TT-1042',
  email: 'alex@example.com',
  name: 'Alex Morgan',
  build: 'Black case · black keys · brown switches',
  buildKey: 'bbbb',
  quantity: 1,
  subtotal: STORE.price,
  shipping: STORE.shipping,
  total: 'NZ$109.89',
  shipTo: '12 Example Street, Palmerston North 4410',
};
