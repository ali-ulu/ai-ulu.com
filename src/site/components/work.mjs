import { site, waLink } from "../config.mjs";
import { products, articles } from "../content/work.mjs";
import { escapeHtml } from "../lib/html.mjs";

const LINK_LABEL = { live: "Canlı", repo: "GitHub" };

// One live concept site, shown on the home page and at the top of /calismalar/.
// The brand is fictional, so the label must stay next to the name.
export const siteExampleCard = `<article class="ex">
    <a class="ex-shot" href="https://mermer.ai-ulu.com/" rel="noopener" target="_blank" tabindex="-1" aria-hidden="true"><img src="/img/mermer-demo.webp" width="1280" height="720" alt="" loading="lazy" decoding="async"></a>
    <div class="ex-text">
      <h3>Sinada, mermer ihracatçısı</h3>
      <p>Alıcı bloğu ekranda dilimler, konteynerine ne sığacağını hesaplar ve teklifi WhatsApp'tan ister. Türkçe ve İngilizce.</p>
      <p class="ex-note">Konsept çalışma. Sinada kurgusal bir markadır, müşteri işi değildir.</p>
      <p class="ex-links"><a class="btn" href="https://mermer.ai-ulu.com/" rel="noopener" target="_blank">Örnek siteyi aç</a> <a class="link" href="/sablonlar/">Sektöre göre tasarımlar</a></p>
    </div>
  </article>`;

function productCard(p) {
  const stack = p.stack.map((s) => `<li>${escapeHtml(s)}</li>`).join("");
  const links = p.links
    .map(
      (l) =>
        `<a class="wk-link" href="${l.href}" rel="noopener" target="_blank">${escapeHtml(l.label)}<span class="wk-link-kind">${LINK_LABEL[l.kind] ?? ""}</span></a>`,
    )
    .join("");
  return `<li class="wk-item${p.featured ? " wk-item--featured" : ""}">
    <div class="wk-head">
      <h2>${escapeHtml(p.name)}</h2>
      <p class="wk-tag">${escapeHtml(p.tagline)}</p>
    </div>
    <p class="wk-summary">${escapeHtml(p.summary)}</p>
    <p class="wk-detail">${escapeHtml(p.detail)}</p>
    <div class="wk-transfer">
      <h3>${escapeHtml(p.name)} hangi işlerde işe yarar?</h3>
      <p>${escapeHtml(p.businessFit)}</p>
      <a href="${p.serviceHref}">${escapeHtml(p.serviceLabel)} hakkında bilgi alın →</a>
    </div>
    <ul class="wk-stack">${stack}</ul>
    <div class="wk-links">${links}</div>
  </li>`;
}

function articleRow(a) {
  return `<li class="wk-article">
    <a href="${a.href}" rel="noopener" target="_blank">
      <span class="wk-article-title">${escapeHtml(a.title)}</span>
      <span class="wk-article-meta"><span class="wk-platform">${escapeHtml(a.platform)}</span><time datetime="${a.date}">${a.date}</time></span>
    </a>
  </li>`;
}

export const workBody = () => {
  const lead = site.reviews.length
    ? `${site.reviews.length} müşteri yorumu <a href="/yorumlar/">yorumlar sayfasında</a>. Aşağıda ayrıca kendi geliştirdiğim, müşteri işi veya referans olmayan yazılımlar var.`
    : "Önce gezebileceğiniz bir örnek site, sonra kendi geliştirdiğim, kaynak kodu açık yazılımlar. Bu ürünlerde geliştirdiğim yaklaşımı müşteri projelerinde web sitesi, özel yazılım ve otomasyon işlerine taşıyorum.";
  return `<section class="s wk">
  <div class="wk-wrap">
    <header class="wk-intro">
      <p class="eyebrow">Çalışmalar</p>
      <h1>Örnek site ve <em>çalışan yazılımlar</em></h1>
      <p class="lead">${lead}</p>
      <p class="answer"><strong>Kısa cevap:</strong> Aşağıdaki site bir konsept, ürünler kendi geliştirdiğim yazılımlardır; müşteri işi veya referans değildir. Her ürün kartında ürünün hangi sorunu çözdüğü ve hangi işe taşındığı yazılı.</p>
    </header>

    <h2 class="wk-section-title">Örnek site</h2>
    ${siteExampleCard}

    <section class="wk-proof" aria-label="Çalışma yaklaşımı">
      <p><strong>Nasıl çalışıyorum?</strong> İhtiyacı ve kullanıcı akışını netleştirir, çalışan ürünü geliştirir, test eder ve teslim ederim. Kapsam, takvim ve teslim kalemleri teklif içinde yazılı olur.</p>
      <a href="/kurumsal-web-tasarim/">Kurumsal web sitesi</a>
      <a href="/ozel-web-yazilimi/">Özel web yazılımı</a>
      <a href="/e-ticaret-sitesi/">E-ticaret sitesi</a>
    </section>

    <h2 class="wk-section-title">Kendi geliştirdiğim ürünler</h2>
    <ul class="wk-list">
      ${products.map(productCard).join("\n      ")}
    </ul>

    <section class="wk-articles" aria-labelledby="wk-articles-title">
      <h2 id="wk-articles-title">Yayınlanmış <em>yazılarım</em></h2>
      <p class="lead">Yapay zekâ güvenliği ve ajan sistemleri üzerine, başka platformlarda yayınlanmış İngilizce yazılar. Orijinalleri kendi adreslerinde kalır.</p>
      <ul class="wk-article-list">
        ${articles.map(articleRow).join("\n        ")}
      </ul>
    </section>

    <section class="wk-cta">
      <h2>Projenizi konuşalım</h2>
      <p>İhtiyacınızı, mevcut araçlarınızı ve hedeflediğiniz sonucu paylaşın. Uygun çözümün web sitesi mi, özel yazılım mı, yoksa mevcut aracın iyileştirilmesi mi olduğunu birlikte netleştirelim.</p>
      <a class="btn" href="${waLink("Merhaba, web sitem veya yazılım projem için görüşmek istiyorum.")}" rel="noopener">Projemi anlatayım →</a>
    </section>

    <nav class="bl-back" aria-label="Sayfalar">
      <a href="/">← Ana sayfa</a>
      <a href="/blog/">Blog</a>
      <a href="/iletisim/">İletişim</a>
    </nav>
  </div>
</section>`;
};

export function workLd() {
  return [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "Çalışmalar",
      url: `${site.url}/calismalar/`,
      inLanguage: site.lang,
      isPartOf: { "@id": `${site.url}/#website` },
      about: products.map((p) => ({
        "@type": "SoftwareApplication",
        name: p.name,
        description: p.summary,
        applicationCategory: "DeveloperApplication",
        operatingSystem: "Cross-platform",
        url: p.links.find((l) => l.kind === "live")?.href ?? p.links[0].href,
        author: { "@id": `${site.url}/hakkimizda/#ali-ulu` },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: "Yayınlanmış yazılar",
      itemListElement: articles.map((a, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: a.href,
        name: a.title,
      })),
    },
  ];
}
