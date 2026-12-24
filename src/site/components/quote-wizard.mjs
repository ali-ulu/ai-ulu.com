import { site, waLink } from "../config.mjs";
import { escapeHtml } from "../lib/html.mjs";
import {
  ALL_WIZARD_SERVICES,
  DEFAULT_PRICING_RULES,
  TIMELINE_OPTIONS,
  UNVERIFIED_PRICING_NOTE,
  WIZARD_BUDGETS,
} from "../content/quote-wizard.mjs";

export function quoteWizardLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${site.url}/teklif-hesapla/#quote-wizard`,
    name: `Teklif ve kapsam sihirbazı · ${site.name}`,
    url: `${site.url}/teklif-hesapla/`,
    description: "İhtiyacınızı 6 kısa adımda netleştirin. Kapsamınıza göre yazılı teklif alın.",
    inLanguage: site.lang,
    isPartOf: { "@id": `${site.url}/#website` },
  };
}

export function quoteWizardBody() {
  const clientConfig = {
    services: ALL_WIZARD_SERVICES,
    timelines: TIMELINE_OPTIONS,
    budgets: WIZARD_BUDGETS,
    pricingRules: DEFAULT_PRICING_RULES,
    unverifiedPricingNote: UNVERIFIED_PRICING_NOTE,
    whatsappBase: site.whatsapp,
  };
  const json = JSON.stringify(clientConfig).replace(/</g, "\\u003c");

  return `<section class="s qw" aria-labelledby="qw-heading">
  <div class="qw-wrap">
    <p class="eyebrow">Kapsam ve teklif</p>
    <h1 id="qw-heading">İhtiyacınızı <em>6 kısa adımda</em> netleştirin</h1>
    <p class="lead">İlk adımda form doldurmanız gerekmez. Önce ihtiyacınızı ve kapsamı seçin. İletişim bilginizi yalnızca en sonda isteyelim.</p>

    <div id="qw-checkup-banner" class="qw-banner" hidden role="status" aria-live="polite"></div>

    <div class="qw-shell" id="qw-app" data-step="1">
      <div class="qw-top">
        <div class="qw-meta">
          <span id="qw-step-label" class="qw-step-label">Adım 1 / 6</span>
          <span id="qw-pricing-note" class="qw-pricing-note">${escapeHtml(UNVERIFIED_PRICING_NOTE)}</span>
        </div>
        <div class="qw-progress" role="progressbar" aria-label="Teklif adımları ilerlemesi" aria-valuemin="1" aria-valuemax="6" aria-valuenow="1" id="qw-progressbar">
          <span class="qw-progress-fill" id="qw-progress-fill"></span>
        </div>
      </div>

      <form id="qw-form" class="qw-form" novalidate>
        <div id="qw-stage" class="qw-stage" tabindex="-1"></div>
        <p id="qw-error" class="qw-error" role="alert" aria-live="assertive" hidden></p>

        <div class="qw-nav" id="qw-nav">
          <button type="button" class="btn ghost qw-back" id="qw-back" hidden>← Geri</button>
          <button type="button" class="btn qw-next" id="qw-next">Devam et <span class="dot" aria-hidden="true"></span></button>
          <button type="submit" class="btn qw-submit" id="qw-submit" hidden>Teklif talebini gönder <span class="dot" aria-hidden="true"></span></button>
        </div>
      </form>

      <div id="qw-done" class="qw-done" hidden>
        <p class="eyebrow">Talep alındı</p>
        <h2>Kapsam özetiniz <em>kaydedildi.</em></h2>
        <p id="qw-done-msg">Bilgilerinizi aldım. Kapsamı inceleyip en kısa sürede yazılı dönüş yapıyorum.</p>
        <div id="qw-done-summary" class="qw-summary"></div>
        <p class="qw-done-actions">
          <a id="qw-wa-summary" class="btn" href="${waLink("Merhaba, teklif talebi oluşturdum.")}" target="_blank" rel="noopener">Özeti WhatsApp'tan da paylaş <span class="dot" aria-hidden="true"></span></a>
          <a class="btn ghost" href="/hizmetler/">Hizmetlere dön</a>
        </p>
      </div>
    </div>

    <noscript>
      <div class="qw-noscript">
        <p>Adım adım teklif sihirbazı için JavaScript gerekir. JavaScript olmadan doğrudan <a href="/iletisim/">iletişim formundan</a> veya <a href="${waLink("Merhaba, projem için teklif almak istiyorum.")}" rel="noopener">WhatsApp üzerinden</a> yazabilirsiniz.</p>
      </div>
    </noscript>

    <aside class="qw-notes" aria-label="Nasıl işler">
      <h2>Neden bu adımları soruyoruz?</h2>
      <ul>
        <li><strong>Net kapsam:</strong> Boş bir mesaj kutusu yerine temel kararları önceden netleştirerek ilk görüşmede vakit kazandırır.</li>
        <li><strong>Şeffaf fiyatlandırma:</strong> Tanıtım sitesi ${escapeHtml(site.priceFrom)}, kurumsal site ${escapeHtml(site.corporatePriceFrom)}, e-ticaret sitesi ${escapeHtml(site.ecommercePriceFrom)} başlar (<a href="/web-sitesi-fiyatlari/">web sitesi fiyatları</a>, KDV hariç); diğer hizmetlerde kesin ücret kapsam görüşmesinden sonra yazılı verilir.</li>
        <li><strong>Veri gizliliği:</strong> Hizmet ve adım geçişleri yalnızca anonim sayaç olarak ölçülür. Adım cevaplarınız ve iletişim bilgileriniz siz gönder butonuna basmadan kaydedilmez. <a href="/gizlilik/">Gizlilik ve KVKK</a>.</li>
      </ul>
    </aside>
  </div>
  <script type="application/json" id="qw-config">${json}</script>
</section>`;
}
