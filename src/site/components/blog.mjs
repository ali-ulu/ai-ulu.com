import { site, waLink } from "../config.mjs";
import { posts } from "../content/blog.mjs";
import { blogCategories, categoryForPost } from "../content/blog-categories.mjs";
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

export function block(b) {
  if (b.h) return `<h2>${inline(b.h)}</h2>`;
  if (b.h3) return `<h3>${inline(b.h3)}</h3>`;
  if (b.ul) return `<ul>${b.ul.map((li) => `<li>${inline(li)}</li>`).join("")}</ul>`;
  if (b.ol) return `<ol>${b.ol.map((li) => `<li>${inline(li)}</li>`).join("")}</ol>`;
  if (b.table) {
    const head = (b.table.head || []).map((c) => `<th scope="col">${inline(c)}</th>`).join("");
    const rows = (b.table.rows || [])
      .map((row) => `<tr>${row.map((c, i) => (i === 0 ? `<th scope="row">${inline(c)}</th>` : `<td>${inline(c)}</td>`)).join("")}</tr>`)
      .join("");
    const numeric = b.table.numeric ? " bl-table--num" : "";
    return `<div class="bl-table-wrap"><table class="bl-table${numeric}"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;
  }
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

// Service links are mapped by article intent; avoid forcing unrelated offers into every post.
const serviceByPost = {
  "haritada-gorunmuyor": ["/seo-hizmeti/", "yerel SEO hizmeti", "seo"],
  "google-isletme-profili-nedir": ["/seo-hizmeti/", "SEO hizmeti", "seo"],
  "google-isletme-profili-dogrulama": ["/seo-hizmeti/", "SEO hizmeti", "seo"],
  "google-arama-profili": ["/seo-hizmeti/", "SEO hizmeti", "seo"],
  "yerel-seo-nedir": ["/seo-hizmeti/", "yerel SEO çalışması", "seo"],
  "web-sitem-var-musteri-gelmiyor": ["/seo-hizmeti/", "SEO hizmeti", "seo"],
  "yapay-zeka-aramalarinda-gorunmek": ["/geo-hizmeti/", "GEO / AEO hizmeti", "geo-aeo"],
  "chatgpt-business-hub-nedir": ["/geo-hizmeti/", "GEO / AEO hizmeti", "geo-aeo"],
  "chatgpt-business-hub-kurulumu": ["/geo-hizmeti/", "GEO / AEO hizmeti", "geo-aeo"],
  "chatgpt-business-hub-ucretli-mi": ["/geo-hizmeti/", "GEO / AEO hizmeti", "geo-aeo"],
  "chatgpt-business-hub-domain-dogrulama": ["/geo-hizmeti/", "GEO / AEO hizmeti", "geo-aeo"],
  "chatgpt-business-hub-persona-dogrulama": ["/geo-hizmeti/", "GEO / AEO hizmeti", "geo-aeo"],
  "chatgpt-isletmemi-gostermiyor": ["/geo-hizmeti/", "GEO / AEO hizmeti", "geo-aeo"],
  "web-sitesi-fiyatini-ne-belirler": ["/kurumsal-web-tasarim/", "kurumsal web tasarım", "kurumsal-web"],
  "yapay-zeka-ile-web-sitesi-yapmak": ["/kurumsal-web-tasarim/", "kurumsal web tasarım", "web-tasarim"],
  "instagram-varken-web-sitesi-gerekli-mi": ["/kurumsal-web-tasarim/", "kurumsal web tasarım", "web-tasarim"],
  "web-sitesi-sozlesmesinde-olmasi-gerekenler": ["/kurumsal-web-tasarim/", "kurumsal web tasarım", "kurumsal-web"],
  "web-sitesi-yaptirmak-istiyorum": ["/kurumsal-web-tasarim/", "kurumsal web tasarım", "web-tasarim"],
  "freelance-mi-ajans-mi": ["/kurumsal-web-tasarim/", "kurumsal web tasarım", "kurumsal-web"],
  "web-tasarim-ajansi-nedir": ["/kurumsal-web-tasarim/", "kurumsal web tasarım", "kurumsal-web"],
  "e-ticaret-sitesi-kurmak": ["/e-ticaret-sitesi/", "e-ticaret sitesi kapsamı ve teklifi", "e-ticaret"],
};

// The free checkup is the low-friction next step for commercially relevant
// posts that do not already link it in-body. Keep this list tight: only pages
// where a reader may own (or be about to replace) a site they can measure.
const checkupByPost = new Set([
  "web-sitesi-yaptirmak-istiyorum",
  "haritada-gorunmuyor",
  "yerel-seo-nedir",
]);

// Cover art. <picture> lets the browser take WebP and keeps the JPEG as the
// fallback; the width/height pair reserves the box so the text does not jump.
// A 480 px cover is never stretched past its own pixels.
function webpSrcset(post) {
  const base = `/img/blog/${post.slug}`;
  const { width } = post.image;
  return width > 480 ? `${base}-480.webp 480w, ${base}.webp ${width}w` : `${base}.webp ${width}w`;
}

function coverMarkup(post, { eager = false } = {}) {
  const image = post.image;
  if (!image) return "";
  const base = `/img/blog/${post.slug}`;
  const priority = eager ? ' loading="eager" fetchpriority="high"' : ' loading="lazy"';
  return `<figure class="bl-cover" style="max-width:${image.width}px">
        <picture>
          <source type="image/webp" srcset="${webpSrcset(post)}" sizes="(max-width: 600px) 100vw, ${image.width}px">
          <img src="${base}.jpg" alt="${escapeHtml(image.alt)}" width="${image.width}" height="${image.height}"${priority} decoding="async">
        </picture>
        <figcaption>Temsili görsel</figcaption>
      </figure>`;
}

// Index cards get the small variant only: the list is below the fold and a
// reader scanning titles does not need the full cover.
function cardMedia(post) {
  const image = post.image;
  if (!image) return "";
  const base = `/img/blog/${post.slug}`;
  return `<span class="bl-card-media"><picture>
            <source type="image/webp" srcset="${webpSrcset(post)}" sizes="(max-width: 700px) 100vw, 774px">
            <img src="${base}.jpg" alt="${escapeHtml(image.alt)}" width="${image.width}" height="${image.height}" loading="lazy" decoding="async">
          </picture></span>`;
}

export function postBody(slug) {
  const post = findPost(slug);
  const category = categoryForPost(slug);
  const cta = post.cta;
  const service = serviceByPost[slug];
  const serviceLink = service
    ? `<p class="bl-service-link">Bu konuyu sitenizde uygulamak istiyorsanız: <a href="${service[0]}">${service[1]}</a> veya <a href="/teklif-hesapla/?hizmet=${service[2]}">teklif sihirbazı</a>.${/kurumsal|e-ticaret/.test(service[0]) ? ' Başlangıç rakamları <a href="/web-sitesi-fiyatlari/">web sitesi fiyatları</a> sayfasında.' : ""}</p>`
    : "";
  const checkupLink = checkupByPost.has(slug)
    ? `<p class="bl-checkup-link">Karar vermeden önce mevcut sitenizin teknik ve arama sinyallerini ücretsiz <a href="/checkup/">site checkup</a> aracıyla ölçebilirsiniz.</p>`
    : "";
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
  const cover = coverMarkup(post, { eager: true });
  // The byline at the top names the author; this box proves the name belongs to
  // a person with a profile, and points at the rules the text was held to.
  const authorBox = `<aside class="bl-authorbox" aria-labelledby="bl-author-title">
        <h2 id="bl-author-title">Yazar hakkında</h2>
        <p><strong>${escapeHtml(site.owner)}</strong>, ${escapeHtml(site.ownerTitle)}. Lara (${escapeHtml(site.company)}) tek kişilik bir stüdyo: tasarım, kod ve metin aynı kişiden çıkar. Bu sitedeki yazılar resmî dokümana, kendi ölçümüne veya canlı testine dayanır; kaynağı olmayan sayı yayımlanmaz.</p>
        <p><a href="/hakkimizda/">Tam profil ve ölçümler</a> · <a href="/editoryal-politika/">Yazılar nasıl hazırlanıyor?</a> · <a href="/iletisim/">Hata bildir</a></p>
      </aside>`;
  return `<section class="s bl">
    <div class="bl-wrap">
      <header class="bl-head">
        <p class="eyebrow">Blog</p>
        <h1>${escapeHtml(post.title)}</h1>
        <p class="lead">${escapeHtml(post.description)}</p>
        <p class="bl-meta"><span class="bl-author">Yazan: <a href="/hakkimizda/" rel="author">${escapeHtml(site.owner)}</a></span> · <time datetime="${post.published}">${trDate(post.published)}</time>${updated}${category ? ` · <a href="/blog/${category.slug}/">${escapeHtml(category.title)}</a>` : ""}</p>
      </header>
      ${cover}
      <article class="prose bl-post">
        ${post.body.map(block).join("\n        ")}${checkupLink ? `\n        ${checkupLink}` : ""}${serviceLink ? `\n        ${serviceLink}` : ""}
        <p class="bl-cta"><a class="btn" href="${waLink(cta.message)}" rel="noopener">${escapeHtml(cta.text)}</a></p>
      </article>${authorBox}${relatedNav ? `\n      ${relatedNav}` : ""}
      <nav class="bl-back" aria-label="Blog">
        <a href="/blog/">← Tüm yazılar</a>
        <a href="/iletisim/">İletişim</a>
      </nav>
    </div>
  </section>`;
}

export const blogIndexBody = () => `<section class="s bl">
  <div class="bl-wrap">
    <header class="bl-head">
      <p class="eyebrow">Blog</p>
      <h1>Web sitesi, arama ve <em>müşteri</em> üzerine notlar</h1>
      <p class="lead">Teklif almadan önce bilmeniz gerekenler: fiyatı ne belirler, site ne zaman gerekir, aramada nasıl görünürsünüz. Uydurma istatistik yok. Her yazı kendi başına okunur.</p>
    </header>
    <ul class="bl-list">
      ${byDateDesc.map((p) => `<li>
        <a class="bl-card" href="/blog/${p.slug}/">
          ${cardMedia(p)}
          <span class="bl-card-eyebrow">${escapeHtml(p.targetQuery.split(",")[0].trim())}</span>
          <h2>${escapeHtml(p.title)}</h2>
          <p>${escapeHtml(p.description)}</p>
          <time datetime="${p.published}">${trDate(p.published)}</time>
        </a>
      </li>`).join("\n      ")}
    </ul>
    <nav class="bl-back" aria-label="Blog">
      <a href="/">← Ana sayfa</a>
      <a href="/iletisim/">İletişim</a>
    </nav>
  </div>
</section>`;

export function blogCategoryBody(slug) {
  const category = blogCategories.find((c) => c.slug === slug);
  const items = byDateDesc.filter((p) => category.posts.includes(p.slug));
  return `<section class="s bl">
  <div class="bl-wrap">
    <header class="bl-head">
      <p class="eyebrow">Blog · ${escapeHtml(category.title)}</p>
      <h1>${escapeHtml(category.h1)}</h1>
      <p class="lead">${escapeHtml(category.intro)}</p>
    </header>
    <ul class="bl-list">
      ${items.map((p) => `<li>
        <a class="bl-card" href="/blog/${p.slug}/">
          ${cardMedia(p)}
          <span class="bl-card-eyebrow">${escapeHtml(p.targetQuery.split(",")[0].trim())}</span>
          <h2>${escapeHtml(p.title)}</h2>
          <p>${escapeHtml(p.description)}</p>
          <time datetime="${p.published}">${trDate(p.published)}</time>
        </a>
      </li>`).join("\n      ")}
    </ul>
    <nav class="bl-back" aria-label="Blog kategorileri">
      <a href="/blog/">← Tüm yazılar</a>
      ${blogCategories.filter((c) => c.slug !== slug).map((c) => `<a href="/blog/${c.slug}/">${escapeHtml(c.title)}</a>`).join("\n      ")}
    </nav>
  </div>
</section>`;
}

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
