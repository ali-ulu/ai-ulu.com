import { site, waLink } from "../config.mjs";
import { nav, footerLinks, socials } from "../content/site-content.mjs";
import { enNav, enFooterLinks } from "../content/en.mjs";
import { escapeHtml } from "../lib/html.mjs";

// Runs before first paint so the entrance animation starts hidden. The build hashes
// this exact string into the CSP script-src, so edit it only here.
export const ENTER_SCRIPT = 'document.documentElement.classList.add("m-enter")';

// Speculation Rules: prefetch same-origin pages when a link is hovered or
// pressed, so the next page arrives from cache. The rule matches link elements
// (selector_matches) instead of URL wildcards, so crawlers do not read "/*" or
// "/api/*" as real URLs on the site. The build hashes this exact string into
// the CSP script-src, like ENTER_SCRIPT.
export const SPECULATION_RULES = JSON.stringify({
  prefetch: [
    {
      source: "document",
      where: { selector_matches: 'a[href^="/"]:not([href^="//"]):not([href^="/api/"])' },
      eagerness: "moderate",
    },
  ],
});

function head({ title, description, path, jsonLd, styles = [], noscript = "", canonical = true, noindex = false, image, lang = site.lang, altPath = null }) {
  const fullTitle = title ? `${title} · ${site.name}` : site.title;
  const url = `${site.url}${path}`;
  const isEn = lang === "en";
  // Paired pages point at each other (and at x-default = Turkish) so search
  // engines serve the right language instead of treating the two as duplicates.
  const alternates = altPath
    ? `<link rel="alternate" hreflang="tr" href="${site.url}${isEn ? altPath : path}">
<link rel="alternate" hreflang="en" href="${site.url}${isEn ? path : altPath}">
<link rel="alternate" hreflang="x-default" href="${site.url}${isEn ? altPath : path}">
`
    : "";
  // JSON.stringify leaves "<" alone, so a string containing "</script>" would
  // close the tag and break out of the block. Escaping "<" as \u003c keeps the
  // JSON valid and the script intact, whatever text ends up in the data.
  const ld = jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>` : "";
  const css = styles.map((href) => `<link rel="stylesheet" href="${href}">`).join("\n");
  // The 404 has no canonical: it is served for many unknown URLs, so naming one
  // would be a lie. Everything else points at its own absolute URL.
  const canonicalTag = canonical ? `<link rel="canonical" href="${url}">\n` : "";
  // An explicit directive on every page: crawlers get one unambiguous answer
  // instead of inferring it from defaults.
  const robotsTag = `<meta name="robots" content="${noindex ? "noindex, nofollow" : "index, follow"}">\n`;
  return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${escapeHtml(fullTitle)}</title>
<meta name="description" content="${escapeHtml(description)}">
${canonicalTag}${robotsTag}${alternates}<script type="speculationrules">${SPECULATION_RULES}</script>
<meta name="theme-color" content="#F4F1EA">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${site.name}">
<meta property="og:title" content="${escapeHtml(fullTitle)}">
<meta property="og:description" content="${escapeHtml(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${site.url}${image ? image.path : "/og.png"}">
<meta property="og:image:alt" content="${escapeHtml(image?.alt ?? fullTitle)}">
<meta property="og:image:width" content="${image ? image.width : 1200}">
<meta property="og:image:height" content="${image ? image.height : 630}">
<meta property="og:locale" content="${isEn ? "en_US" : "tr_TR"}">
<meta property="og:locale:alternate" content="${isEn ? "tr_TR" : "en_US"}">
<meta property="og:updated_time" content="${site.updated}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escapeHtml(fullTitle)}">
<meta name="twitter:description" content="${escapeHtml(description)}">
<meta name="twitter:image" content="${site.url}${image ? image.path : "/og.png"}">
<meta name="twitter:image:alt" content="${escapeHtml(image?.alt ?? fullTitle)}">
<link rel="icon" href="/favicon.svg?v=2" type="image/svg+xml">
<link rel="icon" href="/favicon.ico?v=2" sizes="32x32">
<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=2">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="alternate" type="application/rss+xml" title="${site.name} Blog" href="/feed.xml">
<link rel="preload" href="/fonts/bodoni-moda-normal-latin-ext.woff2" as="font" type="font/woff2" crossorigin fetchpriority="high">
<link rel="preload" href="/fonts/bodoni-moda-normal-latin.woff2" as="font" type="font/woff2" crossorigin fetchpriority="high">
<link rel="preload" href="/fonts/hanken-grotesk-normal-latin-ext.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/hanken-grotesk-normal-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/fonts/fonts.css">
<link rel="stylesheet" href="/site.css">
<link rel="stylesheet" href="/print.css" media="print">
${css}
${ld}${noscript}`;
}

// Visible breadcrumb trail. Google shows it in the result and the BreadcrumbList
// JSON-LD (built in pages.mjs) mirrors the same order.
function breadcrumbNav(crumbs, label = "Site yolu") {
  if (!crumbs?.length) return "";
  const items = crumbs
    .map((c, i) => {
      const last = i === crumbs.length - 1;
      const inner = last
        ? `<span aria-current="page">${escapeHtml(c.label)}</span>`
        : `<a href="${c.href}">${escapeHtml(c.label)}</a>`;
      return `<li>${inner}</li>`;
    })
    .join("");
  return `<nav class="crumbs" aria-label="${label}"><ol>${items}</ol></nav>`;
}

function header({ lang = site.lang, altPath = null } = {}) {
  const isEn = lang === "en";
  const links = (isEn ? enNav : nav)
    .map((n) => `<a href="${n.href}"${n.keep ? ' class="keep"' : ""}>${escapeHtml(n.label)}</a>`)
    .join("\n      ");
  const altHref = isEn ? (altPath ?? "/") : (altPath ?? "/en/");
  const altLang = isEn ? "tr" : "en";
  return `<header class="site-header">
  <div class="nav-glass">
    <a class="logo" href="${isEn ? "/en/" : "/"}" aria-label="${site.name} ${isEn ? "home" : "ana sayfa"}">
      <img class="logo-lara" src="/img/logo-lara-glass.svg" width="90" height="40" alt="" decoding="async">
    </a>
    <nav aria-label="${isEn ? "Main menu" : "Ana menü"}">
      ${links}
    </nav>
    <a class="lang-switch" href="${altHref}" hreflang="${altLang}" lang="${altLang}" aria-label="${isEn ? "TR — Türkçe sayfaya geç" : "EN — Switch to English"}">${altLang.toUpperCase()}</a>
    <a class="btn nav-cta" href="${waLink(isEn ? "Hi Lara, I would like a website for my business." : "Merhaba, web sitem için yazıyorum.")}" rel="noopener">WhatsApp</a>
  </div>
</header>`;
}

// Profile marks, rendered inside the 3D buttons (see .social-btn in site.css).
const socialIcons = {
  linkedin:
    '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path fill="currentColor" d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zm1.78 13.02H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z"/></svg>',
  github:
    '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 .5C5.73.5.5 5.73.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.71.08-.71 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.79 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.39-5.26 5.68.41.36.78 1.06.78 2.14 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.73 18.27.5 12 .5z"/></svg>',
  fiverr:
    '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path fill="currentColor" d="M23.004 15.588a.995.995 0 1 0 .002-1.99.995.995 0 0 0-.002 1.99zm-.996-3.705h-.85c-.546 0-.84.41-.84 1.092v2.466h-1.61v-3.558h-.684c-.547 0-.84.41-.84 1.092v2.466h-1.61v-4.874h1.61v.74c.264-.574.626-.74 1.163-.74h1.972v.74c.264-.574.625-.74 1.162-.74h.527v1.316zm-6.786 1.501h-3.359c.088.546.43.858 1.006.858.43 0 .732-.175.83-.487l1.425.4c-.351.848-1.22 1.364-2.255 1.364-1.748 0-2.549-1.355-2.549-2.515 0-1.14.703-2.505 2.45-2.505 1.856 0 2.471 1.384 2.471 2.408 0 .224-.01.37-.02.477zm-1.562-.945c-.04-.42-.342-.81-.889-.81-.508 0-.81.225-.908.81h1.797zM7.508 15.44h1.416l1.767-4.874h-1.62l-.86 2.837-.878-2.837H5.72l1.787 4.874zm-6.6 0H2.51v-3.558h1.524v3.558h1.591v-4.874H2.51v-.302c0-.332.235-.536.606-.536h.918V8.412H2.85c-1.162 0-1.943.712-1.943 1.755v.4H0v1.316h.908v3.558z"/></svg>',
  instagram:
    '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 2.16c3.2 0 3.58.01 4.85.07 3.25.15 4.77 1.69 4.92 4.92.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.15 3.23-1.66 4.77-4.92 4.92-1.27.06-1.64.07-4.85.07s-3.58-.01-4.85-.07c-3.26-.15-4.77-1.7-4.92-4.92-.06-1.27-.07-1.64-.07-4.85s.01-3.58.07-4.85C2.38 3.92 3.9 2.38 7.15 2.23 8.42 2.17 8.8 2.16 12 2.16zM12 0C8.74 0 8.33.01 7.05.07 2.7.27.27 2.69.07 7.05.01 8.33 0 8.74 0 12s.01 3.67.07 4.95c.2 4.36 2.62 6.78 6.98 6.98C8.33 23.99 8.74 24 12 24s3.67-.01 4.95-.07c4.35-.2 6.78-2.62 6.98-6.98.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95c-.2-4.35-2.62-6.78-6.98-6.98C15.67.01 15.26 0 12 0zm0 5.84a6.16 6.16 0 1 0 0 12.32 6.16 6.16 0 0 0 0-12.32zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.4-11.85a1.44 1.44 0 1 0 0 2.88 1.44 1.44 0 0 0 0-2.88z"/></svg>',
};

function footer(note, lang = site.lang) {
  const isEn = lang === "en";
  const links = (isEn ? enFooterLinks : footerLinks).map((l) => `<a href="${l.href}">${escapeHtml(l.label)}</a>`).join("");
  const social = socials.length
    ? `<nav class="footer-social" aria-label="Profiller">${socials
        .map((s) => `<a class="social-btn" href="${s.href}" rel="noopener" target="_blank" aria-label="${escapeHtml(s.label)}">${socialIcons[s.icon] ?? ""}</a>`)
        .join("")}</nav>`
    : "";
  return `<footer class="site-footer">
  <span>© ${new Date().getFullYear()} <a href="/hakkimizda/" rel="author">${escapeHtml(site.owner)}</a> · ${isEn ? `${site.name} is the independent web design studio of ${site.company}` : `${site.name}, web sitesi tasarımı ve geliştirme yapan bir ${site.company} markasıdır`}${note ? ` · ${escapeHtml(note)}` : ""}</span>
  <div class="footer-end">${social}<nav aria-label="${isEn ? "Footer" : "Alt menü"}">${links}</nav></div>
</footer>`;
}

// before: markup placed ahead of the header (the home preloader); scripts: extra module scripts.
export function page({ title, description = site.description, path, body, jsonLd = null, before = "", scripts = [], styles = [], footerNote = "", crumbs = [], trail = null, noscript = "", canonical = true, noindex = false, image = null, lang = site.lang, altPath = null }) {
  const extra = scripts.map((src) => `<script type="module" src="${src}"></script>`).join("\n");
  const cfAnalytics = site.cfAnalyticsToken
    ? `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "${escapeHtml(site.cfAnalyticsToken)}"}'></script>`
    : "";
  // The Google tag loads only after the visitor accepts (consent.js), so no Google script runs before that.
  const consent = site.gtmId ? `<script src="/consent.js" data-gtm="${escapeHtml(site.gtmId)}" defer></script>
` : "";
  return `<!doctype html>
<html lang="${lang}">
<head>
<script>${ENTER_SCRIPT}</script>
${head({ title, description, path, jsonLd, styles, noscript, canonical, noindex, image, lang, altPath })}
</head>
<body>
<a class="skip-link" href="#main">${lang === "en" ? "Skip to content" : "İçeriğe geç"}</a>
${before}
${header({ lang, altPath })}
<main id="main">
${breadcrumbNav(trail ?? crumbs, lang === "en" ? "Breadcrumb" : "Site yolu")}
${body}
</main>
<nav class="callbar" aria-label="${lang === "en" ? "Quick contact" : "Hızlı iletişim"}">
<a class="callbar-btn tel" href="tel:${site.phone}">${lang === "en" ? "Call" : "Ara"}</a>
<a class="callbar-btn wa" href="${waLink(lang === "en" ? "Hi Lara, I would like a website for my business." : "Merhaba, web sitem için yazıyorum.")}" rel="noopener">WhatsApp</a>
</nav>
${footer(footerNote, lang)}
<script src="/app.js" defer></script>
${consent}<script src="https://agent.ai-ulu.com/widget.js" defer></script>

${extra}
${cfAnalytics}
</body>
</html>`;
}
