// supabase/functions/auth-email/index.ts
import { Webhook } from "npm:standardwebhooks@1.0.0";

// supabase/functions/_shared/email/layout.ts
var BRAND = {
  name: "Taptile",
  /** Where "shop" links go. The live store; trytaptile.com redirects here once that PR is merged. */
  store: "https://claude.ai/artifact/NAt6pTQmtDtc78tpUjXrkj",
  /** Public host for email images (Vercel, public/email/). */
  assets: "https://www.trytaptile.com/email",
  /** Shown as text in footers. */
  domain: "trytaptile.com",
  site: "https://www.trytaptile.com",
  support: "support@trytaptile.com",
  from: "Taptile <support@trytaptile.com>",
  team: "Palasi & Jenil",
  teamRole: "Founders, Taptile",
  socials: [
    { name: "Instagram", url: "https://www.instagram.com/trytaptile/" },
    { name: "TikTok", url: "https://www.tiktok.com/@taptile0" },
    { name: "YouTube", url: "https://www.youtube.com/@trytaptile" }
  ]
};
function page(name, extra = "") {
  return name === "home" ? BRAND.store : `${BRAND.store}#go-${name}${extra}`;
}
var IMG_VERSION = "1";
var IMAGES = {
  logo: "logo.png",
  heroDialect: "hero-dialect.jpg",
  // tilted white Dialect over the PCB, waitlist + default
  heroBlack: "hero-black.jpg",
  // top-down black build, order confirmed (black case)
  heroWhite: "hero-white.jpg",
  // top-down white build, order confirmed (white case)
  heroFront: "hero-front.jpg",
  // front view, spare
  heroBox: "hero-box.jpg",
  // open box + welcome card, shipped
  heroUnbox: "hero-unbox.jpg",
  // exploded packaging, getting started
  heroLaunch: "hero-launch.jpg"
  // the store's share image, orders open
};
var img = (file) => `${BRAND.assets}/${file}?v=${IMG_VERSION}`;
var C = {
  ground: "#EDEDEF",
  // outside the email
  head: "#DCDCDC",
  // header top (the .ph gradient starts here)
  headEnd: "#F2F2F4",
  card: "#FFFFFF",
  panel: "#F5F5F7",
  // .keys span / chip grey
  line: "#E6E6E8",
  // rgba(0,0,0,.1) on white
  ink: "#0B0B0C",
  // --ink, buttons
  body: "#1D1D1F",
  // .doc p
  sub: "#6E6E73",
  // --sub
  foot: "#DCDCDC",
  // .ft
  footInk: "#515154"
  // .ft text (5.8:1 on #DCDCDC)
};
var SANS = "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
var SERIF = "'Instrument Serif', Georgia, 'Times New Roman', serif";
function esc(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
var strong = (s) => `<strong style="color:${C.ink};font-weight:600;">${esc(s)}</strong>`;
var a = (url, label) => `<a href="${esc(url)}" target="_blank" style="color:${C.ink};text-decoration:underline;text-underline-offset:3px;">${esc(label)}</a>`;
function plain(html) {
  return html.replace(/<br\s*\/?>/g, "\n").replace(/<a [^>]*href="([^"]+)"[^>]*>([^<]*)<\/a>/g, (_m, href, label) => href.replace(/&amp;/g, "&") === label.replace(/&amp;/g, "&") || href.startsWith("mailto:") ? label : `${label} (${href})`).replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&mdash;/g, "\u2014").replace(/&ndash;/g, "\u2013").replace(/&rarr;/g, "\u2192").replace(/&middot;/g, "\xB7");
}
var td = (style, inner, extra = "") => `<td ${extra} style="${style}">${inner}</td>`;
var table = (inner, attrs = "") => `<table role="presentation" cellpadding="0" cellspacing="0" border="0" ${attrs}>${inner}</table>`;
var P = 44;
function pill(label, url, dark) {
  const bg = dark ? C.ink : C.card;
  const fg = dark ? "#FFFFFF" : C.ink;
  const border = dark ? C.ink : "#C9C9CE";
  return `<td align="center" bgcolor="${bg}" style="background-color:${bg};border:1px solid ${border};border-radius:999px;"><a href="${esc(url)}" target="_blank" style="display:inline-block;padding:15px 28px;font-family:${SANS};font-size:15px;line-height:18px;font-weight:600;color:${fg};text-decoration:none;border-radius:999px;">${esc(label)}</a></td>`;
}
function blockHtml(b) {
  switch (b.kind) {
    case "lead":
      return `<tr>${td(`padding:0 0 18px 0;font-family:${SANS};font-size:18px;line-height:28px;color:${C.body};`, b.html)}</tr>`;
    case "p":
      return `<tr>${td(`padding:0 0 16px 0;font-family:${SANS};font-size:16px;line-height:26px;color:${C.body};`, b.html)}</tr>`;
    case "h2":
      return `<tr>${td(`padding:14px 0 12px 0;font-family:${SANS};font-size:21px;line-height:26px;font-weight:700;letter-spacing:-0.5px;color:${C.ink};`, esc(b.text))}</tr>`;
    case "note":
      return `<tr>${td(`padding:0 0 14px 0;font-family:${SANS};font-size:14px;line-height:22px;color:${C.sub};`, b.html)}</tr>`;
    case "button":
      return `<tr><td style="padding:10px 0 28px 0;">${table(
        `<tr>${pill(b.label, b.url, true)}${b.alt ? `<td style="width:12px;font-size:1px;">&nbsp;</td>${pill(b.alt.label, b.alt.url, false)}` : ""}</tr>`
      )}</td></tr>`;
    case "link":
      return `<tr>${td(
        `padding:0 0 18px 0;font-family:${SANS};font-size:13px;line-height:19px;color:${C.sub};`,
        `${esc(b.lead ?? "Button not working? Paste this into your browser:")}<br><a href="${esc(b.url)}" target="_blank" style="color:${C.sub};text-decoration:underline;word-break:break-all;">${esc(b.url)}</a>`
      )}</tr>`;
    case "code":
      return `<tr><td style="padding:4px 0 24px 0;">${b.lead ? `<p style="margin:0 0 10px 0;font-family:${SANS};font-size:14px;line-height:22px;color:${C.sub};">${esc(b.lead)}</p>` : ""}${table(
        `<tr><td bgcolor="${C.panel}" style="background-color:${C.panel};border-radius:16px;padding:18px 26px;font-family:${SANS};font-size:32px;line-height:36px;letter-spacing:10px;font-weight:700;color:${C.ink};">${esc(b.code)}</td></tr>`
      )}</td></tr>`;
    case "facts": {
      const row = (k, v, i, bold = false) => `<tr>${td(`padding:13px 0 13px 20px;${i ? `border-top:1px solid ${C.line};` : ""}font-family:${SANS};font-size:14px;line-height:20px;color:${C.sub};`, esc(k), 'width="40%" valign="top"')}${td(`padding:13px 20px 13px 12px;${i ? `border-top:1px solid ${C.line};` : ""}font-family:${SANS};font-size:${bold ? 16 : 15}px;line-height:20px;font-weight:${bold ? 700 : 600};color:${C.ink};text-align:right;`, esc(v), 'valign="top" align="right"')}</tr>`;
      const rows = b.rows.map(([k, v], i) => row(k, v, i)).join("") + (b.total ? row(b.total[0], b.total[1], 1, true) : "");
      return `<tr><td style="padding:4px 0 26px 0;">${table(
        `<tr><td bgcolor="${C.panel}" style="background-color:${C.panel};border-radius:18px;padding:4px 0;">${table(rows, 'width="100%"')}</td></tr>`,
        'width="100%"'
      )}</td></tr>`;
    }
    case "chips": {
      const cells = b.items.map((t) => `<td width="50%" valign="top" style="padding:5px;">${table(`<tr><td bgcolor="${C.panel}" style="background-color:${C.panel};border-radius:14px;padding:14px 16px;font-family:${SANS};font-size:14px;line-height:19px;font-weight:600;color:${C.ink};">${esc(t)}</td></tr>`, 'width="100%"')}</td>`);
      let rows = "";
      for (let i = 0; i < cells.length; i += 2) rows += `<tr>${cells[i]}${cells[i + 1] ?? '<td width="50%"></td>'}</tr>`;
      return `<tr><td style="padding:0 0 22px 0;">${table(rows, 'width="100%" style="margin:0 -5px;"')}</td></tr>`;
    }
    case "steps":
      return `<tr><td style="padding:2px 0 22px 0;">${table(
        b.items.map(
          ([t, body], i) => `<tr><td width="44" valign="top" style="padding:${i ? 16 : 0}px 0 0 0;">${table(`<tr><td width="30" height="30" align="center" bgcolor="${C.ink}" style="background-color:${C.ink};border-radius:15px;font-family:${SANS};font-size:13px;line-height:30px;font-weight:700;color:#FFFFFF;">${i + 1}</td></tr>`)}</td>` + td(`padding:${i ? 16 : 0}px 0 0 0;font-family:${SANS};font-size:15px;line-height:23px;color:${C.body};`, `<strong style="display:block;font-size:16px;line-height:30px;color:${C.ink};font-weight:600;">${esc(t)}</strong>${body}`, 'valign="top"') + "</tr>"
        ).join(""),
        'width="100%"'
      )}</td></tr>`;
    case "features": {
      const cell = ([t, body]) => `<td width="50%" valign="top" style="padding:6px;">${table(`<tr><td bgcolor="${C.panel}" style="background-color:${C.panel};border-radius:18px;padding:18px 18px 20px 18px;"><div style="font-family:${SANS};font-size:16px;line-height:21px;font-weight:700;letter-spacing:-0.3px;color:${C.ink};">${esc(t)}</div><div style="padding-top:6px;font-family:${SANS};font-size:14px;line-height:21px;color:${C.sub};">${body}</div></td></tr>`, 'width="100%"')}</td>`;
      let rows = "";
      for (let i = 0; i < b.items.length; i += 2) rows += `<tr>${cell(b.items[i])}${b.items[i + 1] ? cell(b.items[i + 1]) : '<td width="50%"></td>'}</tr>`;
      return `<tr><td style="padding:0 0 24px 0;">${table(rows, 'width="100%" style="margin:0 -6px;"')}</td></tr>`;
    }
    case "image":
      return `<tr><td style="padding:4px 0 26px 0;"><img src="${esc(b.src)}" alt="${esc(b.alt)}" width="${b.width}" height="${b.height}" border="0" style="display:block;width:100%;max-width:${b.width}px;height:auto;border-radius:18px;"></td></tr>`;
    case "signoff":
      return `<tr>${td(
        `padding:6px 0 30px 0;font-family:${SANS};font-size:16px;line-height:24px;color:${C.body};`,
        `Talk soon,<br><span style="font-family:${SERIF};font-style:italic;font-size:26px;line-height:34px;color:${C.ink};">${esc(BRAND.team)}</span><br><span style="font-size:13px;line-height:20px;color:${C.sub};">${esc(BRAND.teamRole)}</span>`
      )}</tr>`;
    case "divider":
      return `<tr><td style="padding:8px 0 26px 0;"><div style="height:1px;line-height:1px;font-size:1px;background-color:${C.line};">&nbsp;</div></td></tr>`;
  }
}
function blockText(b) {
  switch (b.kind) {
    case "p":
    case "lead":
    case "note":
      return (b.text ?? plain(b.html)) + "\n";
    case "h2":
      return `
${b.text.toUpperCase()}
`;
    case "button":
      return `${b.label}: ${b.url}
${b.alt ? `${b.alt.label}: ${b.alt.url}
` : ""}`;
    case "link":
      return "";
    // the button line already carries the URL
    case "code":
      return `${b.lead ? b.lead + "\n" : ""}${b.code}
`;
    case "facts":
      return [...b.rows, ...b.total ? [b.total] : []].map(([k, v]) => `${k}: ${v}`).join("\n") + "\n";
    case "chips":
      return b.items.map((t) => `\xB7 ${t}`).join("\n") + "\n";
    case "steps":
      return b.items.map(([t, body], i) => `${i + 1}. ${t}
   ${plain(body)}`).join("\n") + "\n";
    case "features":
      return b.items.map(([t, body]) => `\xB7 ${t}: ${plain(body)}`).join("\n") + "\n";
    case "image":
      return "";
    case "signoff":
      return `Talk soon,
${BRAND.team}
${BRAND.teamRole}
`;
    case "divider":
      return "---\n";
  }
}
function footerLines(f) {
  const support = `<a href="mailto:${BRAND.support}" style="color:${C.footInk};text-decoration:underline;">${BRAND.support}</a>`;
  switch (f.kind) {
    case "account":
      return {
        html: `Stuck, or got a question? Just reply. It comes straight to us at ${support}, and we answer within 1 working day.`,
        text: `Stuck, or got a question? Just reply. It comes straight to us at ${BRAND.support}, and we answer within 1 working day.`
      };
    case "security":
      return {
        html: `We send a short note like this whenever something changes on your account, so nothing happens without you knowing. Worried? Reply and we'll help: ${support}.`,
        text: `We send a short note like this whenever something changes on your account. Worried? Reply and we'll help: ${BRAND.support}.`
      };
    case "list":
      return {
        html: `You're getting this because you joined the Taptile Dialect waitlist. Not for you any more? <a href="${esc(f.leaveUrl)}" style="color:${C.footInk};text-decoration:underline;">Leave the list</a>. One click, no hard feelings.`,
        text: `You're getting this because you joined the Taptile Dialect waitlist. Not for you any more? Leave the list (one click): ${f.leaveUrl}`
      };
    case "order":
      return {
        html: `Anything not right with your order? Reply to this email and one of us sorts it out personally, within 1 working day. ${support}`,
        text: `Anything not right with your order? Reply to this email and one of us sorts it out personally, within 1 working day. ${BRAND.support}`
      };
  }
}
function render(m) {
  const f = footerLines(m.footer);
  const linkStyle = `color:${C.footInk};text-decoration:none;font-weight:500;`;
  const dot = `<span style="color:#9A9AA0;">&nbsp;&nbsp;&middot;&nbsp;&nbsp;</span>`;
  const nav = [
    ["Shop", page("home")],
    ["Support", page("support")],
    ["Shipping", page("shipping")],
    ["Returns", page("returns")]
  ].map(([l, u]) => `<a href="${u}" target="_blank" style="${linkStyle}">${l}</a>`).join(dot);
  const socials = BRAND.socials.map((s) => `<a href="${s.url}" target="_blank" style="${linkStyle}">${s.name}</a>`).join(dot);
  const W = 600;
  const heroH = m.hero ? m.hero.height ?? 360 : 0;
  const html = `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta http-equiv="X-UA-Compatible" content="IE=edge">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<meta name="x-apple-disable-message-reformatting">
<title>${esc(m.subject)}</title>
<!--[if !mso]><!--><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&amp;family=Instrument+Serif:ital@1&amp;display=swap" rel="stylesheet"><!--<![endif]-->
<!--[if mso]><style>table,td,div,p,a,span{font-family:Arial,Helvetica,sans-serif!important}</style><![endif]-->
<style>
:root { color-scheme: light only; supported-color-schemes: light only; }
a { text-underline-offset: 3px; }
@media only screen and (max-width: 520px) {
  .tt-pad { padding-left: 24px !important; padding-right: 24px !important; }
  .tt-h1 { font-size: 32px !important; line-height: 36px !important; }
  .tt-acc { font-size: 36px !important; line-height: 40px !important; }
  .tt-wrap { border-radius: 0 !important; }
  .tt-outer { padding: 0 !important; }
}
</style>
</head>
<body bgcolor="${C.ground}" style="margin:0;padding:0;background-color:${C.ground};-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${C.ground};font-size:1px;line-height:1px;">${esc(m.preheader)}${"&nbsp;&zwnj;".repeat(40)}</div>
${table(
    `<tr><td class="tt-outer" align="center" style="padding:32px 12px;">
${table(
      // header: the site's cloudy grey gradient, logo + wordmark, kicker on the right
      `<tr><td class="tt-pad" bgcolor="${C.head}" style="background-color:${C.head};background-image:linear-gradient(180deg,${C.head} 0%,${C.headEnd} 100%);padding:26px ${P}px 22px ${P}px;">${table(
        `<tr><td valign="middle">${table(
          `<tr><td valign="middle" style="padding-right:10px;"><a href="${BRAND.store}" target="_blank"><img src="${img(IMAGES.logo)}" alt="" width="30" height="30" border="0" style="display:block;width:30px;height:30px;"></a></td>` + td(`font-family:${SANS};font-size:22px;line-height:26px;font-weight:800;letter-spacing:-1.1px;color:${C.ink};`, `<a href="${BRAND.store}" target="_blank" style="color:${C.ink};text-decoration:none;">Taptile</a>`, 'valign="middle"') + `</tr>`
        )}</td>` + td(`font-family:${SANS};font-size:12px;line-height:16px;font-weight:600;letter-spacing:1.2px;text-transform:uppercase;color:${C.sub};`, esc(m.label), 'valign="middle" align="right"') + `</tr>`,
        'width="100%"'
      )}</td></tr>` + (m.hero ? `<tr><td bgcolor="${C.headEnd}" style="background-color:${C.headEnd};line-height:0;font-size:0;"><img src="${esc(m.hero.src)}" alt="${esc(m.hero.alt)}" width="${W}" height="${heroH}" border="0" style="display:block;width:100%;max-width:${W}px;height:auto;"></td></tr>` : "") + // body
      `<tr><td class="tt-pad" bgcolor="${C.card}" style="background-color:${C.card};padding:${m.hero ? 38 : 42}px ${P}px 8px ${P}px;">${table(
        `<tr>${td(`padding:0 0 ${m.accent ? 0 : 20}px 0;font-family:${SANS};font-size:38px;line-height:42px;font-weight:700;letter-spacing:-1.8px;color:${C.ink};`, esc(m.heading), 'class="tt-h1"')}</tr>` + (m.accent ? `<tr>${td(`padding:0 0 22px 0;font-family:${SERIF};font-style:italic;font-weight:400;font-size:42px;line-height:46px;letter-spacing:-0.4px;color:${C.ink};`, esc(m.accent), 'class="tt-acc"')}</tr>` : "") + m.blocks.map(blockHtml).join("\n"),
        'width="100%"'
      )}</td></tr><tr><td class="tt-pad" bgcolor="${C.foot}" style="background-color:${C.foot};padding:30px ${P}px 30px ${P}px;">${table(
        `<tr>${td(`padding:0 0 18px 0;font-family:${SANS};font-size:14px;line-height:21px;color:${C.footInk};`, f.html)}</tr><tr><td style="padding:0 0 18px 0;"><div style="height:1px;line-height:1px;font-size:1px;background-color:#C8C8CC;">&nbsp;</div></td></tr><tr>${td(`padding:0 0 8px 0;font-family:${SANS};font-size:14px;line-height:20px;`, nav)}</tr><tr>${td(`padding:0 0 16px 0;font-family:${SANS};font-size:14px;line-height:20px;`, socials)}</tr><tr>${td(`padding:0;font-family:${SANS};font-size:12px;line-height:18px;color:${C.footInk};`, `Taptile &middot; Designed and assembled in New Zealand &middot; <a href="${BRAND.store}" target="_blank" style="color:${C.footInk};text-decoration:none;">${BRAND.domain}</a>`)}</tr>`,
        'width="100%"'
      )}</td></tr>`,
      `class="tt-wrap" width="100%" style="max-width:${W}px;border-radius:24px;overflow:hidden;"`
    )}
</td></tr>`,
    `width="100%" bgcolor="${C.ground}" style="background-color:${C.ground};"`
  )}
</body>
</html>`;
  const text = [
    `TAPTILE \xB7 ${m.label.toUpperCase()}`,
    "",
    m.accent ? `${m.heading} ${m.accent}` : m.heading,
    "",
    ...m.blocks.map(blockText).filter(Boolean),
    "\u2014",
    f.text,
    "",
    `Shop: ${page("home")}`,
    `Support: ${page("support")}`,
    BRAND.socials.map((s) => `${s.name}: ${s.url}`).join("\n"),
    `Taptile \xB7 Designed and assembled in New Zealand \xB7 ${BRAND.domain}`
  ].join("\n");
  return { subject: m.subject, html, text };
}

// supabase/functions/_shared/email/templates.ts
function verifyUrl(supabaseUrl, tokenHash, type, redirectTo) {
  const q = new URLSearchParams({ token: tokenHash, type, redirect_to: redirectTo });
  return `${supabaseUrl.replace(/\/$/, "")}/auth/v1/verify?${q.toString()}`;
}
function firstName(user) {
  const full = user.user_metadata?.["full_name"];
  return typeof full === "string" && full.trim() ? full.trim().split(/\s+/)[0] : "";
}
function providerName(p) {
  const names = { google: "Google", github: "GitHub", apple: "Apple", email: "Email and password" };
  return p && names[p] || (p ? p[0].toUpperCase() + p.slice(1) : "A sign-in method");
}
function authEmails(user, d, supabaseUrl) {
  const redirect = d.redirect_to || d.site_url || BRAND.site;
  const forgot = `${BRAND.site}/forgot-password`;
  const type = d.email_action_type;
  const out = [];
  const add = (to, m, key) => out.push({ ...render(m), to, tag: `auth-${type}`, idempotencyKey: key ? `auth-${type}-${key}` : void 0 });
  switch (type) {
    case "signup": {
      const url = verifyUrl(supabaseUrl, d.token_hash, "signup", redirect);
      add(user.email, {
        subject: "Confirm your email for Taptile",
        preheader: "One tap and your account is ready.",
        label: "Confirm your email",
        heading: "Nearly there.",
        blocks: [
          { kind: "p", html: `Thanks for making a Taptile account. Tap below to confirm ${strong(user.email)} and you're all set.` },
          { kind: "button", label: "Confirm my email", url },
          { kind: "link", url },
          { kind: "note", html: "Didn't sign up? No worries &mdash; just ignore this and nothing will happen." }
        ],
        footer: { kind: "account" }
      }, d.token_hash);
      break;
    }
    case "invite": {
      const url = verifyUrl(supabaseUrl, d.token_hash, "invite", redirect);
      const name = firstName(user);
      add(user.email, {
        subject: "You're invited to the Taptile team",
        preheader: "Set a password and you\u2019re in.",
        label: "Team invite",
        heading: "Welcome to the team.",
        blocks: [
          { kind: "p", html: `${name ? `Hi ${esc(name)} &mdash; y` : "Y"}ou've been invited to the Taptile team dashboard. It's where we write the build updates and keep an eye on the waitlist.` },
          { kind: "p", html: `Set a password for ${strong(user.email)} and you're in.` },
          { kind: "button", label: "Set my password", url },
          { kind: "link", url },
          { kind: "note", html: "The link works once. Weren't expecting an invite? Just ignore it." },
          { kind: "signoff" }
        ],
        footer: { kind: "account" }
      }, d.token_hash);
      break;
    }
    case "magiclink": {
      const url = verifyUrl(supabaseUrl, d.token_hash, "magiclink", redirect);
      add(user.email, {
        subject: "Your Taptile sign-in link",
        preheader: "Tap to sign in. Works once, lasts an hour.",
        label: "Sign in",
        heading: "Here's your way in.",
        blocks: [
          { kind: "p", html: `Tap below to sign in as ${strong(user.email)}. The link works once and lasts an hour.` },
          { kind: "button", label: "Sign me in", url },
          { kind: "link", url },
          { kind: "note", html: "Didn't ask for this? You can ignore it &mdash; nobody gets in without this link." }
        ],
        footer: { kind: "account" }
      }, d.token_hash);
      break;
    }
    case "recovery": {
      const url = verifyUrl(supabaseUrl, d.token_hash, "recovery", redirect);
      add(user.email, {
        subject: "Reset your Taptile password",
        preheader: "Pick a new one \u2014 the link lasts an hour.",
        label: "Password reset",
        heading: "Let's get you back in.",
        blocks: [
          { kind: "p", html: `Someone (hopefully you) asked to reset the password for ${strong(user.email)}. Tap below to pick a new one &mdash; the link works once and lasts an hour.` },
          { kind: "button", label: "Pick a new password", url },
          { kind: "link", url },
          { kind: "note", html: "Wasn't you? Just ignore this. Your password won't change." }
        ],
        footer: { kind: "account" }
      }, d.token_hash);
      break;
    }
    case "email_change": {
      const newEmail = user.new_email ?? "";
      const secure = Boolean(d.token_hash_new && d.token_hash);
      if (secure) {
        const urlOld = verifyUrl(supabaseUrl, d.token_hash_new, "email_change", redirect);
        add(user.email, {
          subject: "Changing your Taptile email?",
          preheader: `Confirm the move to ${newEmail}.`,
          label: "Email change",
          heading: "Moving to a new email?",
          blocks: [
            { kind: "p", html: `We got a request to switch your Taptile account from ${strong(user.email)} to ${strong(newEmail)}. If that's you, confirm below &mdash; we'll send a quick check to the new address too.` },
            { kind: "button", label: "Yes, that was me", url: urlOld },
            { kind: "link", url: urlOld }
          ],
          footer: { kind: "security" }
        }, `${d.token_hash_new}-old`);
      }
      const hashForNew = d.token_hash || d.token_hash_new;
      if (newEmail && hashForNew) {
        const urlNew = verifyUrl(supabaseUrl, hashForNew, "email_change", redirect);
        add(newEmail, {
          subject: "Confirm your new email for Taptile",
          preheader: "One tap to make this your Taptile email.",
          label: "Email change",
          heading: "Is this your new address?",
          blocks: [
            { kind: "p", html: `Confirm ${strong(newEmail)} and it becomes the email for your Taptile account.` },
            { kind: "button", label: "Confirm this email", url: urlNew },
            { kind: "link", url: urlNew },
            { kind: "note", html: "Not you? Ignore this and nothing changes." }
          ],
          footer: { kind: "account" }
        }, `${hashForNew}-new`);
      }
      break;
    }
    case "reauthentication": {
      add(user.email, {
        subject: `${d.token} is your Taptile code`,
        preheader: "Pop it in to confirm it\u2019s you.",
        label: "Verification code",
        heading: "Here's your code.",
        blocks: [
          { kind: "p", html: "Pop this in to confirm it's you. It only lasts a few minutes." },
          { kind: "code", code: d.token },
          { kind: "note", html: `Didn't ask for a code? Someone might have your password &mdash; ${a(forgot, "reset it here")} and reply to let us know.` }
        ],
        footer: { kind: "security" }
      }, d.token_hash || d.token);
      break;
    }
    case "password_changed_notification":
      add(user.email, notice(
        "Your Taptile password was changed",
        "Your password was changed.",
        `Just a heads-up: the password for ${strong(user.email)} was changed. If that was you, you're all set &mdash; nothing else to do.`,
        forgot
      ));
      break;
    case "email_changed_notification":
      add(d.old_email || user.email, notice(
        "Your Taptile email was changed",
        "Your email was changed.",
        `Just a heads-up: your Taptile account now uses ${strong(user.email)} instead of ${strong(d.old_email || "this address")}. If you made the change, you're all set.`,
        forgot
      ));
      break;
    case "phone_changed_notification":
      add(user.email, notice(
        "Your Taptile phone number was changed",
        "Your phone number was changed.",
        "Just a heads-up: the phone number on your Taptile account was changed. If that was you, you're all set.",
        forgot
      ));
      break;
    case "identity_linked_notification":
      add(user.email, notice(
        `${providerName(d.provider)} is now linked to Taptile`,
        `${providerName(d.provider)} is linked.`,
        `You can now sign in to Taptile with ${strong(providerName(d.provider))}. If you set that up, you're all set.`,
        forgot
      ));
      break;
    case "identity_unlinked_notification":
      add(user.email, notice(
        `${providerName(d.provider)} was removed from Taptile`,
        `${providerName(d.provider)} was removed.`,
        `${strong(providerName(d.provider))} can't be used to sign in to your Taptile account anymore. If you removed it, you're all set.`,
        forgot
      ));
      break;
    case "mfa_factor_enrolled_notification":
      add(user.email, notice(
        "Two-step sign-in is on",
        "Two-step sign-in is on.",
        `Nice &mdash; your Taptile account now asks for a second step${d.factor_type ? ` (${esc(d.factor_type.toUpperCase())})` : ""} when you sign in. That makes it a lot harder for anyone else to get in.`,
        forgot
      ));
      break;
    case "mfa_factor_unenrolled_notification":
      add(user.email, notice(
        "Two-step sign-in was turned off",
        "Two-step sign-in is off.",
        `Two-step sign-in${d.factor_type ? ` (${esc(d.factor_type.toUpperCase())})` : ""} was turned off for your Taptile account. If you did that, you're all set &mdash; though we'd suggest turning it back on.`,
        forgot
      ));
      break;
    default:
      console.warn("auth-email: unknown action type", type);
      if (d.token_hash) {
        const url = verifyUrl(supabaseUrl, d.token_hash, type, redirect);
        add(user.email, {
          subject: "Quick check from Taptile",
          preheader: "One tap to carry on.",
          label: "Confirm",
          heading: "Just checking it\u2019s you.",
          blocks: [
            { kind: "p", html: `Tap below to carry on with your Taptile account, ${strong(user.email)}.` },
            { kind: "button", label: "Carry on", url },
            { kind: "link", url }
          ],
          footer: { kind: "account" }
        }, d.token_hash);
      }
  }
  return out;
}
function notice(subject, heading, html, forgot) {
  return {
    subject,
    preheader: "Just letting you know. If it wasn't you, we'll help.",
    label: "Account security",
    heading,
    blocks: [
      { kind: "p", html },
      { kind: "button", label: "Wasn't me \u2014 reset my password", url: forgot }
    ],
    footer: { kind: "security" }
  };
}
var STORE = {
  price: "NZ$99.99",
  shipping: "NZ$9.90",
  shippingLine: "Flat NZ$9.90 anywhere in New Zealand, rural included",
  dispatch: "1\u20133 working days",
  carrier: "NZ Post tracked courier",
  changeOfMind: "7 days",
  warranty: "12 months",
  app: "https://app.trytaptile.com",
  packs: 148
};
var SPEC = [
  ["Nine keys", "Gateron switches in hot-swap, MX-compatible sockets. Brown, red or blue."],
  ["Two dials", "Knurled aluminium. Spin for volume, zoom or a timeline. Click to do more."],
  [`${STORE.packs} preset packs`, "Pick your app and the keys become its shortcuts."],
  ["13 underglow LEDs", "Light your desk through the lattice. Never through the keys."]
];
var SAMPLE_ORDER = {
  number: "TT-1042",
  email: "alex@example.com",
  name: "Alex Morgan",
  build: "Black case \xB7 black keys \xB7 brown switches",
  buildKey: "bbbb",
  quantity: 1,
  subtotal: STORE.price,
  shipping: STORE.shipping,
  total: "NZ$109.89",
  shipTo: "12 Example Street, Palmerston North 4410"
};

// supabase/functions/_shared/email/send.ts
async function sendEmail(o) {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) return { ok: false, error: "RESEND_API_KEY is not set" };
  const headers = {
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json"
  };
  if (o.idempotencyKey) headers["Idempotency-Key"] = o.idempotencyKey.slice(0, 256);
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers,
    body: JSON.stringify({
      from: BRAND.from,
      to: [o.to],
      reply_to: BRAND.support,
      subject: o.subject,
      html: o.html,
      text: o.text,
      ...o.headers ? { headers: o.headers } : {},
      // Tag values allow letters, numbers, _ and - only.
      tags: [{ name: "category", value: o.tag.replace(/[^A-Za-z0-9_-]/g, "_") }]
    })
  });
  const body = await res.text();
  if (!res.ok) {
    console.error("resend send failed", o.tag, res.status, body);
    return { ok: false, status: res.status, error: body };
  }
  try {
    return { ok: true, id: JSON.parse(body).id };
  } catch {
    return { ok: true };
  }
}

// supabase/functions/auth-email/index.ts
function reply(status, message) {
  const body = message ? { error: { http_code: status, message } } : {};
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}
Deno.serve(async (req) => {
  if (req.method !== "POST") return reply(405, "Method not allowed");
  const secret = (Deno.env.get("SEND_EMAIL_HOOK_SECRET") ?? "").replace("v1,whsec_", "");
  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  if (!secret) {
    console.error("auth-email: SEND_EMAIL_HOOK_SECRET is not set");
    return reply(500, "Email hook is not configured");
  }
  const payload = await req.text();
  let user;
  let data;
  try {
    const verified = new Webhook(secret).verify(payload, Object.fromEntries(req.headers));
    user = verified.user;
    data = verified.email_data;
  } catch (err) {
    console.error("auth-email: signature check failed", err instanceof Error ? err.message : err);
    return reply(401, "Invalid signature");
  }
  const emails = authEmails(user, data, supabaseUrl);
  if (emails.length === 0) {
    console.warn("auth-email: nothing to send for", data.email_action_type);
    return reply(200);
  }
  const results = await Promise.all(emails.map(sendEmail));
  const failed = results.filter((r) => !r.ok);
  if (failed.length) {
    console.error("auth-email: send failed", data.email_action_type, failed.map((f) => `${f.status} ${f.error}`).join(" | "));
    return reply(500, "Could not send the email. Try again in a minute.");
  }
  console.log("auth-email: sent", data.email_action_type, results.map((r) => r.id).join(","));
  return reply(200);
});
