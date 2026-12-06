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
function heroFor(buildKey) {
  const c = (buildKey ?? "").charAt(0);
  if (c === "w") return { src: img(IMAGES.heroWhite), alt: "Taptile Dialect, white", height: 360 };
  if (c === "b") return { src: img(IMAGES.heroBlack), alt: "Taptile Dialect, black", height: 360 };
  return { src: img(IMAGES.heroDialect), alt: "Taptile Dialect", height: 360 };
}
var hi = (name) => name ? `Hi ${esc(name.split(/\s+/)[0])}, ` : "";
function orderConfirmed(o) {
  const pre = o.preorder;
  return render({
    subject: `Order confirmed: your Dialect is locked in (${o.number})`,
    preheader: pre ? `Pre-order ${o.number}. Estimated dispatch: ${pre.window}. Cancel any time before dispatch for a full refund.` : `Built, tested key by key, and dispatched within ${STORE.dispatch}.`,
    label: "Order confirmed",
    heading: "Thank you.",
    accent: "It's yours.",
    hero: heroFor(o.buildKey),
    blocks: [
      { kind: "lead", html: `${hi(o.name)}your payment went through and your Dialect is reserved with your name on it. Nine keys, two knurled aluminium dials and 13 underglow LEDs, assembled and tested in New Zealand before it ever leaves us.` },
      { kind: "facts", rows: [["Order", o.number], ["Build", o.build], ...o.quantity > 1 ? [["Quantity", String(o.quantity)]] : [], ["Subtotal", o.subtotal], ["Shipping", o.shipping]], total: ["Total paid", o.total] },
      { kind: "h2", text: "What happens next" },
      { kind: "steps", items: pre ? [
        ["We build it", "Your Dialect goes into the next build. We assemble it, test every key, dial and light, and record its serial number against your order."],
        ["We ship it", `Estimated dispatch: <strong style="color:${C.ink};">${esc(pre.window)}</strong>, by ${STORE.carrier}. If that changes we email you, and you can cancel for a full refund.`],
        ["You plug it in", "It works as a standard USB keyboard with nothing installed. The quick start takes about a minute."]
      ] : [
        ["We build it", "We assemble your Dialect, test every key, dial and light, and record its serial number against your order."],
        ["We ship it", `Dispatched within ${STORE.dispatch} by ${STORE.carrier}. You get the tracking number by email the moment it leaves.`],
        ["You plug it in", "It works as a standard USB keyboard with nothing installed. The quick start takes about a minute."]
      ] },
      { kind: "facts", rows: [["Shipping to", o.shipTo]] },
      { kind: "button", label: "Get set up before it lands", url: page("support"), alt: { label: `Browse ${STORE.packs} packs`, url: page("packs") } },
      { kind: "note", html: `Stripe emails your payment receipt separately, and your card statement shows <strong style="color:${C.ink};">TAPTILE</strong>. ${pre ? "Pre-orders can be cancelled for a full refund any time before dispatch." : `Changed your mind? You have ${STORE.changeOfMind} after it arrives.`} See ${a(page("returns"), "returns and warranty")}.` },
      { kind: "signoff" }
    ],
    footer: { kind: "order" }
  });
}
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

// supabase/functions/stripe-order/handler.ts
var enc = new TextEncoder();
var TOLERANCE_S = 300;
async function hmacHex(secret, payload) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(payload)));
  return Array.from(sig, (b) => b.toString(16).padStart(2, "0")).join("");
}
function safeEqual(x, y) {
  if (x.length !== y.length) return false;
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return d === 0;
}
async function verifyStripe(raw, header, secret, now = Date.now()) {
  if (!header || !secret) return false;
  const parts = header.split(",").map((p) => {
    const i = p.indexOf("=");
    return [p.slice(0, i).trim(), p.slice(i + 1).trim()];
  });
  const t = parts.find(([k]) => k === "t")?.[1];
  const sigs = parts.filter(([k]) => k === "v1").map(([, v]) => v);
  if (!t || !sigs.length) return false;
  if (Math.abs(now / 1e3 - Number(t)) > TOLERANCE_S) return false;
  const expected = await hmacHex(secret, `${t}.${raw}`);
  return sigs.some((s) => safeEqual(s, expected));
}
var nzd = (cents) => typeof cents === "number" ? `NZ$${(cents / 100).toFixed(2)}` : "See your Stripe receipt";
function parseRef(ref) {
  const m = /^D(\d+)-([A-Za-z0-9]+)-([A-Za-z0-9]+)-?(.*)$/.exec(ref ?? "");
  if (!m) return { packs: 1, build: "Taptile Dialect" };
  const [, n, key, sw, label] = m;
  const pretty = label.replace(/_+/g, " ").trim();
  const caseName = key[0] === "b" ? "Black case" : key[0] === "w" ? "White case" : "";
  const swName = `Gateron ${sw.toLowerCase()} switches`;
  const build = pretty ? `${pretty} \xB7 ${swName}` : [caseName, swName].filter(Boolean).join(" \xB7 ");
  return { packs: Number(n) || 1, key, build };
}
function orderFromSession(s, env) {
  const email = s.customer_details?.email;
  if (!email) return null;
  const ship = s.collected_information?.shipping_details ?? s.shipping_details ?? null;
  const ad = ship?.address ?? s.customer_details?.address ?? {};
  const shipTo = [ad.line1, ad.line2, [ad.city, ad.postal_code].filter(Boolean).join(" ")].filter(Boolean).join(", ") || "See your Stripe receipt";
  const ref = parseRef(s.client_reference_id);
  const win = env("PREORDER_WINDOW");
  const pre = env("SALE_MODE") === "preorder" && win ? { window: win } : void 0;
  return {
    number: `TT-${s.id.slice(-8).toUpperCase()}`,
    email,
    name: ship?.name ?? s.customer_details?.name ?? void 0,
    build: ref.packs > 1 ? `${ref.packs}-pack \xB7 ${ref.build}` : ref.build,
    buildKey: ref.key,
    quantity: 1,
    subtotal: nzd(s.amount_subtotal),
    shipping: nzd(s.total_details?.amount_shipping ?? null),
    total: nzd(s.amount_total),
    shipTo,
    preorder: pre
  };
}
async function handleStripe(req, env) {
  if (req.method !== "POST") return new Response("method not allowed", { status: 405 });
  const raw = await req.text();
  const ok = await verifyStripe(raw, req.headers.get("stripe-signature"), env("STRIPE_WEBHOOK_SECRET") ?? "");
  if (!ok) return new Response("bad signature", { status: 400 });
  let event;
  try {
    event = JSON.parse(raw);
  } catch {
    return new Response("bad json", { status: 400 });
  }
  if (event.type !== "checkout.session.completed" && event.type !== "checkout.session.async_payment_succeeded") {
    return new Response("ignored", { status: 200 });
  }
  const s = event.data.object;
  if (s.payment_status !== "paid") return new Response("not paid yet", { status: 200 });
  const order = orderFromSession(s, env);
  if (!order) {
    console.error("stripe-order: no customer email on", s.id);
    return new Response("no email", { status: 200 });
  }
  const customer = await sendEmail({ ...orderConfirmed(order), to: order.email, tag: "order-confirmed", idempotencyKey: `order-confirmed-${s.id}` });
  const note = [
    `New order ${order.number}`,
    `Build: ${order.build}`,
    `Total: ${order.total} (shipping ${order.shipping})`,
    `Customer: ${order.name ?? ""} <${order.email}>`,
    `Ship to: ${order.shipTo}`,
    `Stripe checkout session: ${s.id}`,
    order.preorder ? `PRE-ORDER. Window told to the customer: ${order.preorder.window}` : `In stock: dispatch within ${STORE.dispatch}.`,
    "",
    "Next: lower STOCK in site.js, then send the shipped email with the NZ Post tracking number.",
    `Customer confirmation email: ${customer.ok ? "sent" : "FAILED " + (customer.error ?? "")}`
  ].join("\n");
  const escd = note.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  await sendEmail({
    subject: `New order ${order.number}: ${order.build}`,
    html: `<pre style="font:14px/1.5 Menlo,Consolas,monospace">${escd}</pre>`,
    text: note,
    to: BRAND.support,
    tag: "order-internal",
    idempotencyKey: `order-internal-${s.id}`
  });
  return new Response(customer.ok ? "ok" : "send failed", { status: customer.ok ? 200 : 500 });
}

// supabase/functions/stripe-order/index.ts
Deno.serve((req) => handleStripe(req, (k) => Deno.env.get(k)));
