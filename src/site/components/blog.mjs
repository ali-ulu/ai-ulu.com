import { site, waLink } from "../config.mjs";
import { posts } from "../content/blog.mjs";
import { escapeHtml } from "../lib/html.mjs";
import { trDate } from "../lib/date.mjs";

// Newest first; posts sharing a date keep their order in the file (stable sort).
export const byDateDesc = [...posts].sort((a, b) =>
  a.published < b.published ? 1 : a.published > b.published ? -1 : 0,
);
export const findPost = (slug) => posts.find((p) => p.slug === slug);

// Inline formatting: escape first, then add back only the two spans we allow.
// Everything a post carries is plain text, so this is the whole HTML surface.
function inline(text) {
  return escapeHtml(text)
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    // Internal links only: [text](/path/). External sources go through `links` blocks.
    .replace(/\[([^\]]+)\]\((\/[^)\s"'<>]*)\)/g, '<a href="$2">$1</a>');
}

function block(b) {
  if (b.h) return `<h2>${inline(b.h)}</h2>`;
  if (b.ul) return `<ul>${b.ul.map((li) => `<li>${inline(li)}</li>`).join("")}</ul>`;
  if (b.links) {
    const items = b.links.map(({ label, href }) => {
      const safeHref = typeof href === "string" && href.startsWith("https://") ? escapeHtml(href) : "";
      return safeHref ? `<li><a href="${safeHref}" target="_blank" rel="noopener noreferrer">${inline(label)}</a></li>` : "";
    }).filter(Boolean).join("");
    return `<ul class="bl-sources">${items}</ul>`;
  }
  if (b.note) return `<p class="bl-note">${inline(b.note)}</p>`;
  return `<p>${inline(b.p)}</p>`;
}

const serviceByPost = {
  "yerel-seo-nedir": ["/seo-hizmeti/", "SEO hizmeti"],
  "haritada-gorunmuyor": ["/seo-hizmeti/", "yerel SEO hizmeti"],
  "google-isletme-profili-nedir": ["/seo-hizmeti/", "SEO hizmeti"],
  "google-isletme-profili-dogrulama": ["/seo-hizmeti/", "SEO hizmeti"],
  "yapay-zeka-aramalarinda-gorunmek": ["/geo-hizmeti/", "GEO / AEO hizmeti"],
  "chatgpt-business-hub-nedir": ["/geo-hizmeti/", "GEO / AEO hizmeti"],
  "chatgpt-business-hub-kurulumu": ["/geo-hizmeti/", "GEO / AEO hizmeti"],
  "chatgpt-business-hub-ucretli-mi": ["/geo-hizmeti/", "GEO / AEO hizmeti"],
  "chatgpt-isletmemi-gostermiyor": ["/geo-hizmeti/", "GEO / AEO hizmeti"],
  "chatgpt-business-hub-persona-dogrulama": ["/geo-hizmeti/", "GEO / AEO hizmeti"],
  "chatgpt-business-hub-domain-dogrulama": ["/geo-hizmeti/", "GEO / AEO hizmeti"],
  "google-arama-profili": ["/geo-hizmeti/", "GEO / AEO hizmeti"],
  "e-ticaret-sitesi-kurmak": ["/e-ticaret-sitesi/", "e-ticaret sitesi hizmeti"],
  "web-sitem-var-musteri-gelmiyor": ["/web-sitesi-bakim/", "site ölçümü ve teknik bakım"],
  "web-sitesi-efekt-promptlari": ["/web-sitesi-bakim/", "web sitesi bakımı"],
  "web-sitesi-fiyatlari-2026": ["/hizmetler/", "tüm hizmetler"],
  "web-sitesi-fiyatini-ne-belirler": ["/hizmetler/", "tüm hizmetler"],
  "freelance-mi-ajans-mi": ["/hizmetler/", "tüm hizmetler"],
  "web-tasarim-ajansi-nedir": ["/hizmetler/", "tüm hizmetler"],
  "web-sitesi-yaptirmak-istiyorum": ["/hizmetler/", "tüm hizmetler"],
  "web-sitesi-sozlesmesinde-olmasi-gerekenler": ["/hizmetler/", "tüm hizmetler"],
  "instagram-varken-web-sitesi-gerekli-mi": ["/hizmetler/", "tüm hizmetler"],
  "yapay-zeka-ile-web-sitesi-yapmak": ["/hizmetler/", "tüm hizmetler"],
};

// "2026-11-11" → "11 Kasım 2026" lives in lib/date.mjs so the footer can use it.

export function postBody(slug) {
  const post = findPost(slug);
  const cta = post.cta;
  const service = serviceByPost[slug];
  const serviceLink = service ? `<p class="bl-service-link">Bu konuyu sitenizde uygulamak istiyorsanız: <a href="${service[0]}">${service[1]}</a>.</p>` : "";
  const related = (post.related || []).map(findPost).filter((p) => p && p.slug !== slug);
  const relatedNav = related.length
    ? `<nav class="bl-related" aria-labelledby="bl-related-title">
        <h2 id="bl-related-title">İlgili yazılar</h2>
        <ul class="bl-list">
          ${related.map((p) => `<li>
          <a class="bl-card" href="/blog/${p.slug}/">
            <span class="bl-card-eyebrow">${escapeHtml(p.targetQuery.split(",")[0].trim())}</span>
            <h3>${escapeHtml(p.title)}</h3>
            <p>${escapeHtml(p.description)}</p>
          </a>
        </li>`).join("\n          ")}
        </ul>
      </nav>`
    : "";
  const updated = post.updated && post.updated !== post.published
    ? ` · <span class="bl-updated">Güncellendi: <time datetime="${post.updated}">${trDate(post.updated)}</time></span>`
    : "";
  return `<section class="s bl">
    <div class="bl-wrap">
      <header class="bl-head">
        <p class="eyebrow">Blog</p>
        <h1>${escapeHtml(post.title)}</h1>
        <p class="lead">${escapeHtml(post.description)}</p>
        <p class="bl-meta"><span class="bl-author">Yazan: <a href="/hakkimizda/" rel="author">${escapeHtml(site.owner)}</a></span> · <time datetime="${post.published}">${trDate(post.published)}</time>${updated}</p>
      </header>
      <article class="prose bl-post">
        ${post.body.map(block).join("\n        ")}
        ${serviceLink}
        <p class="bl-cta"><a class="btn" href="${waLink(cta.message)}" rel="noopener">${escapeHtml(cta.text)}</a></p>
      </article>${relatedNav ? `\n      ${relatedNav}` : ""}
      <nav class="bl-back" aria-label="Blog">
        <a href="/blog/">← Tüm yazılar</a>
        <a href="/#iletisim">İletişim</a>
      </nav>
    </div>
  </section>`;
}

export const blogIndexBody = () => `<section class="s bl">
  <div class="bl-wrap">
    <header class="bl-head">
      <p class="eyebrow">Blog</p>
      <h1>Web sitesi, arama ve <em>müşteri</em> üzerine notlar</h1>
      <p class="lead">Teklif almadan önce bilmeniz gerekenler: fiyatı ne belirler, site ne zaman gerekir, aramada nasıl görünürsünüz. Uydurma istatistik yok; her yazı kendi başına okunur.</p>
    </header>
    <ul class="bl-list">
      ${byDateDesc.map((p) => `<li>
        <a class="bl-card" href="/blog/${p.slug}/">
          <span class="bl-card-eyebrow">${escapeHtml(p.targetQuery.split(",")[0].trim())}</span>
          <h2>${escapeHtml(p.title)}</h2>
          <p>${escapeHtml(p.description)}</p>
          <time datetime="${p.published}">${trDate(p.published)}</time>
        </a>
      </li>`).join("\n      ")}
    </ul>
    <nav class="bl-back" aria-label="Blog">
      <a href="/">← Ana sayfa</a>
      <a href="/#iletisim">İletişim</a>
    </nav>
  </div>
</section>`;

// A short, honest teaser that links to the posts from the home page.
export const blogTeaser = () => `<section class="s" id="blog" aria-labelledby="blog-title">
  <div class="bl-wrap">
    <header class="bl-head">
      <p class="eyebrow">Blog</p>
      <h2 class="bl-teaser-title" id="blog-title">Karar vermeden önce <em>okuyun</em></h2>
      <p class="lead">Site yaptırmadan önce en çok sorulan sorular, uzun uzun yazıldı. Kendi işinize uygulayın.</p>
    </header>
    <ul class="bl-list bl-list--teaser">
      ${byDateDesc.slice(0, 3).map((p) => `<li>
        <a class="bl-card" href="/blog/${p.slug}/">
          <h3>${escapeHtml(p.title)}</h3>
          <p>${escapeHtml(p.description)}</p>
        </a>
      </li>`).join("\n      ")}
    </ul>
    <p class="bl-more"><a href="/blog/">Tüm yazılar <span aria-hidden="true">→</span></a></p>
  </div>
</section>`;
