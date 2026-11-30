import { site, waLink } from "../config.mjs";
import { sectors } from "../content/sectors.mjs";
import { escapeHtml } from "../lib/html.mjs";

export const findSector = (slug) => sectors.find((s) => s.slug === slug);

// Hub: one link per sector page, so every landing page is two clicks from the footer.
export const sectorIndexBody = () => `<section class="s">
  <span class="eyebrow">Sektörler</span>
  <h1>İşinize göre <em>web sitesi</em></h1>
  <p class="lead">Her sektörün müşterisi siteye başka bir şey için gelir. Kuaförde randevu, restoranda menü, toptancıda katalog. Sayfanızı buna göre kuruyoruz. Fiyatlar ${escapeHtml(site.priceFrom)} başlar.</p>
  <div class="prose">
    <ul>${sectors.map((s) => `<li><a href="/web-sitesi/${s.slug}/">${escapeHtml(s.name)} için web sitesi</a></li>`).join("")}</ul>
    <p>Listede işiniz yoksa da yazın. Sektörü değil, müşterinizin sitede ne yapması gerektiğini konuşuruz.</p>
  </div>
  <p><a class="btn" href="${waLink("Merhaba, işletmem için web sitesi hakkında bilgi almak istiyorum.")}" rel="noopener">WhatsApp'tan yazın <span class="dot" aria-hidden="true"></span></a></p>
</section>`;

// Copy fields are plain text; only h1 may carry the site's <em> emphasis, and it
// comes from our own content file, never from user input.
export function sectorBody(slug) {
  const s = findSector(slug);
  const e = escapeHtml;
  return `<section class="s">
  <span class="eyebrow">${e(s.name)}</span>
  <h1>${s.h1}</h1>
  <p class="lead">${e(s.lead)}</p>
  <p><a class="btn" href="${waLink(s.waText)}" rel="noopener">WhatsApp'tan yazın <span class="dot" aria-hidden="true"></span></a> <a class="btn ghost" href="/checkup/">Mevcut sitenizi ücretsiz test edin</a></p>
  <div class="prose">
    <h2>Bugün nerede müşteri kaçıyor?</h2>
    <ul>${s.pains.map((p) => `<li>${e(p)}</li>`).join("")}</ul>
    <h2>Sitede neler olur?</h2>
    ${s.features.map((f) => `<p><strong>${e(f.t)}.</strong> ${e(f.d)}</p>`).join("\n    ")}${s.demo ? `
    <p>Hazır tasarımlara <a href="/sablonlar/">örnek tasarımlar</a> sayfasından bakabilirsiniz; sizinki markanıza göre yeniden çizilir.</p>` : ""}
    <h2>Fiyat ve süreç</h2>
    <p>Tanıtım siteleri ${e(site.priceFrom)} başlar. Ücretsiz bir görüşmeden sonra 24 saat içinde yazılı teklif gönderiyorum; ilk haftada tıklanabilir önizlemeyi görürsünüz. Çalışma şekli <a href="/hakkimizda/">Hakkında</a> sayfasında.</p>
    <h2>Sık sorulanlar</h2>
    ${s.faq.map((f) => `<p><strong>${e(f.q)}</strong> ${e(f.a)}</p>`).join("\n    ")}
  </div>
  <p><a class="btn" href="${waLink(s.waText)}" rel="noopener">Ücretsiz görüşme isteyin <span class="dot" aria-hidden="true"></span></a></p>
</section>`;
}

// What is sold on this page, for this sector. Same provider @id as the home page.
export function sectorServiceLd(s) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${site.url}/web-sitesi/${s.slug}/#service`,
    name: `${s.name} için web sitesi`,
    serviceType: "Web sitesi tasarımı ve geliştirme",
    audience: { "@type": "BusinessAudience", audienceType: s.name },
    description: s.description,
    url: `${site.url}/web-sitesi/${s.slug}/`,
    provider: { "@id": `${site.url}/#organization` },
    areaServed: { "@type": "Country", name: "Türkiye" },
    offers: {
      "@type": "AggregateOffer",
      lowPrice: site.priceFromAmount,
      priceCurrency: "TRY",
      availability: "https://schema.org/InStock",
    },
  };
}
