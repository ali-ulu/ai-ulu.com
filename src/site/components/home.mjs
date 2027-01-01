import { site, waLink } from "../config.mjs";
import { budgets, homeFaq, projectTypes } from "../content/site-content.mjs";
import { escapeHtml } from "../lib/html.mjs";
import { contactSection } from "./contact-form.mjs";
import { siteExampleCard } from "./work.mjs";

// The hero asks for the smallest step: send the address, get a free check.
// Same message as the blog post that makes the same offer.
const waCheck = waLink("Merhaba, sitemi kontrol eder misiniz? Adres: ");
// Further down the offer is a free call on WhatsApp. Each block that offers it uses
// its own message so no two buttons on one screen are the same link.
export const waTalk = waLink("Merhaba, web sitem için ücretsiz görüşme istiyorum.");
const waQuote = waLink("Merhaba, web sitesi için teklif almak istiyorum.");

// Kept for compatibility; the home page no longer covers the hero with a
// loader, so the title is readable on the first paint.
export const preloader = "";

// Without JS the film never runs, so every chapter stays at opacity:0 and the
// page reads as empty. These rules (a static copy of the `.no-3d` fallback)
// flatten the chapters into a plain, scrollable column.
export const noJsStyles = `<noscript><style>
#gl,.tag,.prog,.hint{display:none}
#film{height:auto}
.stage{position:static;height:auto;padding:2rem 0 4rem;background:none}
.ch{position:static;transform:none;opacity:1;visibility:visible;pointer-events:auto;margin:0 auto 5rem;padding:0 var(--pad);text-align:left;max-width:44rem;width:auto}
.ch.right{left:auto;right:auto;text-align:left}
.ch.right p,.ch.right .cta{margin-left:0;justify-content:flex-start}
</style></noscript>`;



// The hero is the film's first screen: it sits on the clip's opening frame and
// fades out as the scroll starts the film. Where the film does not run (phone,
// reduced motion, no JS) it is an ordinary panel at the top of the page.
const hero = `<section class="hero" id="c0" data-enter aria-labelledby="hero-title">
  <div class="hero-panel">
    <h1 id="hero-title">Müşteri getiren <em>web siteleri</em></h1>
    <ul class="hero-list" aria-label="Neler dâhil">
      <li>Özgün tasarım</li>
      <li>Google'da görünürlük</li>
      <li>Yapay zekâ aramaları</li>
      <li>Tek dokunuşla iletişim</li>
    </ul>
    <div class="hero-foot">
      <p>Siteniz var ama arayan yok mu? Adresini gönderin, müşteriyi nerede kaybettiğinizi ücretsiz yazalım. Siteniz yoksa tanıtım sitesi 5.000 ₺'den, en fazla 3 günde yayında.</p>
      <div class="cta">
        <a class="btn" href="${waCheck}" rel="noopener">Sitemi ücretsiz kontrol et <span class="dot" aria-hidden="true"></span></a>
        <a class="btn ghost" href="/web-sitesi-fiyatlari/">Fiyatları gör</a>
      </div>
      <p class="hero-brand">Lara, Ali Ulu'nun bağımsız web tasarım stüdyosu.</p>
    </div>
  </div>
</section>`;

// data-a / data-b: scroll progress (0–1) where each chapter fades in and out (read by ora.js).
const film = `<div id="film">
  <div class="stage">
    <video id="gl" muted playsinline preload="none" poster="/img/film-start.webp" aria-hidden="true"></video>
${hero}
    <img class="poster" src="/img/film.webp" width="1280" height="720" alt="Amber ve siyah kod parçalarından kurulmuş tenteli minyatür bir dükkân vitrini ve yanında aynı vitrini web sitesi olarak gösteren bir telefon" decoding="async" loading="lazy">

    <div class="ch" id="c1" data-a=".1" data-b=".34">
      <h2>Geç açılan siteyi <em>kimse beklemez.</em></h2>
      <p>Hafif kuruyoruz. Telefonda, mobil internetle de hızlı açılır.</p>
    </div>

    <div class="ch right" id="c2" data-a=".4" data-b=".64">
      <h2>Ne sattığınız <em>ilk ekranda</em> yazar.</h2>
      <p>İlk cümleyi müşterinizin aradığı şeyle açıyoruz.</p>
    </div>

    <div class="ch" id="c3" data-a=".7" data-b="1.01">
      <h2>Size ulaşmak <em>tek dokunuş.</em></h2>
      <p>WhatsApp ve arama her sayfada elinin altında.</p>
    </div>

    <div class="tag"><b>Tasarım</b>Markanıza özel arayüz</div>
    <div class="tag"><b>Hız</b>Saniyeler içinde açılış</div>
    <div class="tag"><b>Görünürlük</b>Google ve yapay zekâ aramaları</div>
    <div class="tag"><b>Dönüşüm</b>Tek dokunuşla WhatsApp</div>
  </div>
</div>`;

// Names why earlier sites failed before offering ours. The film chapters above
// carry the short version on desktop; phones only see this block.
const benefits = `<section class="s split" id="nasil" aria-labelledby="nasil-title">
  <div class="split-head">
    <h2 id="nasil-title">Siteler neden <em>müşteri getirmiyor?</em></h2>
    <p class="lead">Kendi sitenizi <a href="/blog/web-sitem-var-musteri-gelmiyor/">on dakikada kontrol edin</a>.</p>
  </div>
  <ul class="points">
    <li><h3>Telefonda geç açılıyor</h3><p>Boş ekrana bakan ziyaretçi geri döner. Biz hafif kuruyoruz.</p></li>
    <li><h3>Ne sattığınız ilk ekranda yazmıyor</h3><p>"Hoş geldiniz" kimseye bir şey anlatmaz. İlk cümleyi müşterinizin aradığı şeyle açıyoruz.</p></li>
    <li><h3>Ulaşmak zahmetli</h3><p>Numarayı bulup kopyalamak müşteri kaybettirir. WhatsApp ve arama her sayfada tek dokunuş.</p></li>
  </ul>
</section>`;

const example = `<section class="s" id="ornek" aria-labelledby="ornek-title">
  <h2 id="ornek-title">Gezip deneyebileceğiniz bir örnek</h2>
  ${siteExampleCard}
</section>`;

// The largest objection people type into search is "can I just build it with AI
// for free?". Answering it head-on beats ignoring it. No invented numbers.
const why = `<section class="s split" id="neden" aria-labelledby="neden-title">
  <div class="split-head">
    <h2 id="neden-title">Yapay zekâ varken <em>neden biz?</em></h2>
    <p class="lead">"Yapay zekâ ile bedava yaparım" diyenlere <a href="/blog/yapay-zeka-ile-web-sitesi-yapmak/">kısa cevabımız</a>.</p>
  </div>
  <ul class="points">
    <li><h3>Doğru metin, doğru müşteri</h3><p>Araç işinizi ve müşterinizi bilmez. Arayan kişinin duymak istediği cümleyi biz yazarız.</p></li>
    <li><h3>Siteniz sizin</h3><p>Alan adı, kod ve içerik sizin adınıza teslim edilir.</p></li>
    <li><h3>Yayından sonra da çalışır</h3><p>Hızı, görünürlüğü ve dönüşümü ölçer, gerektiğinde düzeltiriz.</p></li>
  </ul>
</section>`;

const process = `<section class="s" id="surec" aria-labelledby="surec-title">
  <h2 id="surec-title">Üç adımda <em>yayında.</em></h2>
  <ol class="cards g3">
    <li class="card"><h3>Hedefi konuşuruz</h3><p>Ücretsiz 30 dakikalık görüşmede hedef, kapsam ve takvim netleşir.</p></li>
    <li class="card"><h3>Canlı izlersiniz</h3><p>Süreç boyunca tıklanabilir önizleme.</p></li>
    <li class="card"><h3>Yanınızda kalırız</h3><p>Gerçek cihazlarda test, yayın ve sonrasında değişiklikler.</p></li>
  </ol>
</section>`;



// Three questions answered on the page itself: enough to decide without leaving,
// while the full drawer stays on /sss/ so the home page stays short. The copy is
// the /sss/ copy (see homeFaq), and the same three drive the FAQPage JSON-LD.
const shortFaq = `<section class="s split" id="sorular" aria-labelledby="sorular-title">
  <div class="split-head">
    <h2 id="sorular-title">İlk <em>sorular.</em></h2>
    <p class="lead">Yazmadan önce en çok sorulan üç şey. Kalanı <a href="/sss/">tüm sorularda</a>.</p>
  </div>
  <ul class="points">
    ${homeFaq.map((f) => `<li><h3>${escapeHtml(f.q)}</h3><p>${escapeHtml(f.a)}</p></li>`).join("\n    ")}
  </ul>
</section>`;

const sitePackages = [
  { name: "Tanıtım sitesi", href: "/web-sitesi-fiyatlari/", price: `${site.priceFrom}, en fazla 3 günde yayında`, items: ["Tek sayfa, size özel tasarım", "Metinleri biz yazarız", "Tek dokunuşla WhatsApp ve arama"], wizard: "web-tasarim", cta: "Tanıtım sitesi teklifi al" },
  { name: "Kurumsal site", href: "/kurumsal-web-tasarim/", price: site.corporatePriceFrom, items: ["5-8 sayfa", "Her hizmetinize ayrı sayfa", "WhatsApp, telefon ve teklif formu"], wizard: "kurumsal-web", cta: "Kurumsal site teklifi al" },
  { name: "E-ticaret sitesi", href: "/e-ticaret-sitesi/", price: site.ecommercePriceFrom, items: ["Ürün kataloğu ve sepet", "Online ödeme", "Kargo ve sipariş bildirimi"], wizard: "e-ticaret", cta: "E-ticaret teklifi al" },
];

const otherServices = [
  { name: "SEO hizmeti", href: "/seo-hizmeti/", what: "Google'da çıkmayan sayfaları bulur, düzeltiriz.", price: "Yazılı teklif" },
  { name: "GEO hizmeti", href: "/geo-hizmeti/", what: "Sitenizi ChatGPT ve Gemini'nin yanıtlarına hazırlarız.", price: site.geoPriceFrom },
  { name: "Web sitesi bakımı", href: "/web-sitesi-bakim/", what: "Formları, yedekleri ve sertifikayı her ay kontrol ederiz.", price: "Yazılı teklif" },
  { name: "Özel web yazılımı", href: "/ozel-web-yazilimi/", what: "Panel, portal, randevu ve sipariş sistemi kurarız.", price: "Yazılı teklif" },
];

const packages = `<section class="s" id="paketler" aria-labelledby="paketler-title">
  <div class="pk-head">
    <h2 id="paketler-title">Paketi seçin, <em>net teklif</em> alın.</h2>
    <p class="lead">Fiyatlara KDV dâhil değildir. Neyin dâhil olduğu ve yıllık giderler <a href="/web-sitesi-fiyatlari/">web sitesi fiyatları</a> sayfasında.</p>
  </div>
  <div class="grid g3">
    ${sitePackages.map((p) => `<div class="card"><h3><a href="${p.href}">${p.name}</a></h3><p class="pk-price">${escapeHtml(p.price)}</p><ul>${p.items.map((i) => `<li>${i}</li>`).join("")}</ul><a class="btn" href="/teklif-hesapla/?hizmet=${p.wizard}">${p.cta}</a></div>`).join("\n    ")}
  </div>
  <h3 class="pk-sub" id="diger-hizmetler">Diğer hizmetler</h3>
  <ul class="pk-rows" aria-labelledby="diger-hizmetler">
    ${otherServices.map((x) => `<li><a href="${x.href}">${x.name}</a><span>${x.what}</span><b>${escapeHtml(x.price)}</b></li>`).join("\n    ")}
  </ul>
  <div class="pk-band">
    <p>Görüşmeden sonra 24 saat içinde yazılı teklif.</p>
    <a class="btn" href="${waQuote}" rel="noopener">WhatsApp'tan teklif al <span class="dot" aria-hidden="true"></span></a>
  </div>${site.serviceAreas.length ? `
  <p class="pk-areas">Firmalar için <a href="/kurumsal-web-tasarim/">kurumsal web tasarım</a>. Şehrinize göre: <a href="/afyon-web-tasarim/">Afyon web tasarım</a>, <a href="/istanbul-web-tasarim/">İstanbul web tasarım</a>, <a href="/izmir-web-tasarim/">İzmir web tasarım</a>, <a href="/antalya-web-tasarim/">Antalya web tasarım</a>, <a href="/mersin-web-tasarim/">Mersin web tasarım</a>, <a href="/gaziantep-web-tasarim/">Gaziantep web tasarım</a>. Tek kişiyle çalışmak ve diğer şehirler: <a href="/freelance-web-tasarim/">freelance web tasarım</a>.</p>` : ""}
</section>`;


export const trContactCopy = {
  id: "iletisim",
  titleId: "iletisim-title",
  title: "Siteniz için <em>ilk adım.</em>",
  lead: '30 dakikalık ücretsiz görüşmede hedefinizi konuşalım. Ya da arayın: <a class="nowrap" href="tel:{{phone}}">{{phoneDisplay}}</a>',
  ctaLabel: 'Ücretsiz görüşme <span class="dot" aria-hidden="true"></span>',
  alt: "Form doldurmayı tercih ederseniz aşağıya yazın, 24 saat içinde dönelim.",
  seal: "LARA · POSTA DAMGASI · WEB SITESI ·",
  greet: "Sevgili Lara,",
  msgLabel: "Kısaca projeniz",
  msgPlaceholder: "Sektörünüz, istediğiniz sayfalar, beğendiğiniz bir site…",
  signFallback: "imzanız",
  signSuffix: ", gönderen",
  legend: "Konu · bir pul seçin",
  toLabel: "Kime",
  toAddress: "<strong>Lara</strong>Stüdyo · web siteleri ve uygulamalar",
  fromLabel: "Kimden",
  nameLabel: "Ad Soyad / Firma",
  reachLabel: "E-posta veya telefon",
  budgetLabel: "Bütçe",
  honeypotLabel: "Şirket",
  submitLabel: "Gönder",
  note: 'Bilgileriniz yalnızca size dönüş yapmak için kullanılır. Ayrıntılar: <a href="/gizlilik/">Gizlilik ve KVKK</a>.',
  thanksTitle: "Posta yola çıktı",
  thanksBody: "Teşekkürler! Mesajınız alındı, 24 saat içinde dönüş yapacağız.",
};

const contact = () => contactSection({ copy: trContactCopy, projectTypes, budgets, waHref: waTalk });

// Price (packages) comes right after the problem and one working example; "why us" and the
// process follow for readers who want more. The free test lives in the hero link.
export const homeBody = () => [film, benefits, example, packages, why, process, shortFaq, contact()].join("\n\n");
