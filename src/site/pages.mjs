import { page } from "./components/layout.mjs";
import { homeBody, noJsStyles, trContactCopy, waTalk } from "./components/home.mjs";
import { contactSection } from "./components/contact-form.mjs";
import { editorialPolicyBody, contactBody } from "./content/trust.mjs";
import { faqSection } from "./components/faq.mjs";
import { block, blogCategoryBody, blogIndexBody, byDateDesc, postBody } from "./components/blog.mjs";
import { workBody, workLd } from "./components/work.mjs";
import { kaynaklarBody } from "./components/kaynaklar.mjs";
import { site, waLink } from "./config.mjs";
import { AI_CRAWLERS } from "./robots.mjs";
import { escapeHtml } from "./lib/html.mjs";
import { trDate } from "./lib/date.mjs";
import { faq, homeFaq, bigCities, moreCities, projectTypes, budgets } from "./content/site-content.mjs";
import { servicePages } from "./content/services.mjs";
import { blocks, included, priceTable, packageTable, pricingFaq, separate, sources } from "./content/pricing.mjs";
import { blogCategories } from "./content/blog-categories.mjs";
import { quoteWizardBody, quoteWizardLd } from "./components/quote-wizard.mjs";
import { enHomeBody, enServicesBody, enAboutBody, enWorkBody } from "./components/en.mjs";
import { enHomeFaq, enProducts, enServices } from "./content/en.mjs";

// A compact Person reference that keeps every page self-contained. The about
// page publishes the full Person; this is the same @id with just enough detail
// for a validator that only reads one page.
const personRef = () => ({
  "@type": "Person",
  "@id": `${site.url}/hakkimizda/#ali-ulu`,
  name: site.owner,
  url: `${site.url}/hakkimizda/`,
});

// The owner as a first-class entity. The same @id is referenced by the
// Organization, the about page and every WebPage, so crawlers can join the
// author, the studio and the site into one knowledge-graph cluster.
function personLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": `${site.url}/hakkimizda/#ali-ulu`,
    name: site.owner,
    url: `${site.url}/hakkimizda/`,
    jobTitle: site.ownerTitle,
    email: site.email,
    worksFor: { "@id": `${site.url}/#organization` },
    knowsAbout: site.knowsAbout,
    ...(site.ownerSameAs.length ? { sameAs: site.ownerSameAs } : {}),
  };
}

// A plain Organization block on every page. Search engines and AI assistants
// look for this exact type; ProfessionalService (below) is a narrower subtype
// and is not a substitute when a tool checks for "Organization".
function organizationLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${site.url}/#organization`,
    name: site.name,
    alternateName: [site.company, "ai-ulu web stüdyosu"],
    url: site.url,
    logo: { "@type": "ImageObject", url: `${site.url}/icon-512.png`, width: 512, height: 512 },
    image: `${site.url}/og.png`,
    description: site.description,
    email: site.email,
    telephone: site.phone,
    founder: personRef(),
    knowsAbout: site.knowsAbout,
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      telephone: site.phone,
      email: site.email,
      areaServed: "TR",
      availableLanguage: ["tr", "en"],
    },
    ...(site.sameAs.length ? { sameAs: site.sameAs } : {}),
  };
}

// Reviews are only ever the ones the owner actually collected. The average is
// computed here instead of being typed in, so the star rating can never drift
// from the list it claims to summarise.
const ratedReviews = (reviews = site.reviews) => reviews.filter((r) => Number.isFinite(r.rating) && r.rating > 0 && r.body);

export function aggregateRatingLd(reviews = site.reviews) {
  const rated = ratedReviews(reviews);
  if (!rated.length) return null;
  const average = rated.reduce((sum, r) => sum + r.rating, 0) / rated.length;
  return {
    "@type": "AggregateRating",
    ratingValue: Number(average.toFixed(1)),
    reviewCount: rated.length,
    bestRating: 5,
    worstRating: 1,
  };
}

function reviewNodes(reviews = site.reviews) {
  return ratedReviews(reviews).map((r) => ({
    "@type": "Review",
    author: { "@type": "Person", name: r.author },
    ...(r.date ? { datePublished: r.date } : {}),
    reviewBody: r.body,
    reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5, worstRating: 1 },
  }));
}

function professionalServiceLd() {
  const { streetAddress, addressLocality, postalCode, addressCountry } = site.address;
  const hasAddress = Boolean(streetAddress || addressLocality || postalCode);
  // A service-area business has no shopfront, so `address` stays empty and the
  // places it serves carry the local signal instead. With nothing configured the
  // country is the honest fallback; add real areas to config to narrow it.
  const areas = site.serviceAreas.length ? site.serviceAreas : ["TR"];
  return {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    "@id": `${site.url}/#service`,
    name: site.name,
    url: site.url,
    email: site.email,
    telephone: site.phone,
    description: site.description,
    image: `${site.url}/og.png`,
    logo: { "@type": "ImageObject", url: `${site.url}/icon-512.png`, width: 512, height: 512 },
    parentOrganization: { "@id": `${site.url}/#organization` },
    founder: personRef(),
    areaServed: areas,
    knowsLanguage: ["tr"],
    knowsAbout: site.knowsAbout,
    serviceType: "Web sitesi tasarımı ve geliştirme",
    // Only emitted when the config actually carries the value, so no placeholder
    // address or price ever ships.
    ...(hasAddress ? { address: { "@type": "PostalAddress", streetAddress, addressLocality, postalCode, addressCountry } } : {}),
    ...(site.priceRange ? { priceRange: site.priceRange } : {}),
    // A starting price, when the owner sets one, becomes a real Offer.
    ...(site.priceFromAmount
      ? {
          offers: {
            // "from 5.000 ₺" is a floor, not one fixed price.
            "@type": "AggregateOffer",
            lowPrice: site.priceFromAmount,
            priceCurrency: "TRY",
            availability: "https://schema.org/InStock",
            url: `${site.url}/#paketler`,
          },
        }
      : {}),
    ...(site.sameAs.length ? { sameAs: site.sameAs } : {}),
    // A map link only ships once the Google profile exists and is approved.
    ...(site.gbpUrl ? { hasMap: site.gbpUrl } : {}),
    // Star rating and review bodies are derived from site.reviews; with the list
    // empty (today) neither key is written, so no unearned rating can leak out.
    ...(ratedReviews().length
      ? { aggregateRating: aggregateRatingLd(), review: reviewNodes() }
      : {}),
    dateModified: site.updated,
  };
}

// The offer itself. ProfessionalService describes who sells it; a Service node
// describes what is sold, which is the shape AI assistants quote when someone
// asks "who builds websites in Turkey" rather than "who is ai-ulu".
function serviceLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${site.url}/#web-service`,
    name: "Web sitesi tasarımı ve geliştirme",
    serviceType: "Web sitesi tasarımı ve geliştirme",
    description: site.description,
    url: `${site.url}/#paketler`,
    provider: { "@id": `${site.url}/#organization` },
    areaServed: "TR",
    availableChannel: { "@type": "ServiceChannel", serviceUrl: `${site.url}/iletisim/`, availableLanguage: ["tr"] },
    ...(site.priceFromAmount
      ? {
          offers: {
            // "from 5.000 ₺" is a floor, not one fixed price.
            "@type": "AggregateOffer",
            lowPrice: site.priceFromAmount,
            priceCurrency: "TRY",
            availability: "https://schema.org/InStock",
            url: `${site.url}/#paketler`,
          },
        }
      : {}),
  };
}

// Per-page freshness signals so crawlers and AI assistants can see when the
// page last changed.
// JSON-LD names have to be the words a reader can see. Page objects carry their
// H1 as markup ("Kurumsal <em>web sitesi</em> tasarımı"), so schema names are
// derived from it with the tags and entities removed.
export function plainText(value = "") {
  return String(value)
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function webPageLd(path, { title, description, h1Text, datePublished, dateModified, lang = site.lang }) {
  const url = `${site.url}${path}`;
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${url}#webpage`,
    name: h1Text || (title ? `${title} · ${site.name}` : site.title),
    description,
    url,
    inLanguage: lang,
    isPartOf: { "@id": `${site.url}/#website` },
    author: { "@id": `${site.url}/hakkimizda/#ali-ulu` },
    publisher: { "@id": `${site.url}/#organization` },
    datePublished: datePublished || site.updated,
    dateModified: dateModified || datePublished || site.updated,
  };
}

// The WebSite entity, emitted on every page so the isPartOf @id resolves in a
// single document. It carries no SearchAction:
// Google retired the Sitelinks Searchbox and this site has no search endpoint, so
// pointing one at /blog/?q= would advertise a search that cannot run.
function webSiteLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${site.url}/#website`,
    name: site.name,
    url: site.url,
    inLanguage: site.lang,
    publisher: { "@id": `${site.url}/#organization` },
  };
}

// BreadcrumbList mirrors the visible trail so Google can show the hierarchy.
function breadcrumbLd(crumbs) {
  if (!crumbs?.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "@id": `${site.url}${crumbs.at(-1).href}#breadcrumb`,
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.label,
      item: `${site.url}${c.href === "/" ? "/" : c.href}`,
    })),
  };
}

function faqLd(items = faq.items) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

// A post is a BlogPosting; the author and publisher are the site owner. The
// target query rides along as keywords, which is what the post was written for.
function blogPostingLd(post) {
  const url = `${site.url}/blog/${post.slug}/`;
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    headline: post.title,
    description: post.description,
    url,
    mainEntityOfPage: { "@id": `${url}#webpage` },
    isPartOf: { "@id": `${site.url}/blog/#blog` },
    image: post.image
      ? { "@type": "ImageObject", url: `${site.url}/img/blog/${post.slug}.jpg`, width: post.image.width, height: post.image.height }
      : { "@type": "ImageObject", url: `${site.url}/og.png`, width: 1200, height: 630 },
    datePublished: post.published,
    dateModified: post.updated,
    inLanguage: site.lang,
    keywords: post.targetQuery,
    author: personRef(),
    publisher: { "@id": `${site.url}/#organization` },
  };
}

function blogLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Blog",
    "@id": `${site.url}/blog/#blog`,
    name: "Blog",
    url: `${site.url}/blog/`,
    inLanguage: site.lang,
    author: { "@id": `${site.url}/hakkimizda/#ali-ulu` },
    publisher: { "@id": `${site.url}/#organization` },
    blogPost: byDateDesc.map((p) => ({
      "@type": "BlogPosting",
      headline: p.title,
      url: `${site.url}/blog/${p.slug}/`,
      datePublished: p.published,
    })),
  };
}

// The visible FAQ sections in some posts are written as bold question + answer
// paragraphs. Promote exactly those pairs to FAQPage schema; do not invent a
// question that a reader cannot see.
function postFaqItems(post) {
  const start = post.body.findIndex((b) => b.h && /sık sorulan/i.test(b.h));
  if (start === -1) return [];
  const items = [];
  for (const block of post.body.slice(start + 1)) {
    if (block.h || block.h3) break;
    if (!block.p) continue;
    const match = block.p.match(/^\*\*(.+?)\*\*\s+(.+)$/);
    if (match) items.push({ q: match[1].trim(), a: match[2].trim() });
  }
  return items;
}

function blogPostJsonLd(post) {
  const items = postFaqItems(post);
  return [blogPostingLd(post), ...(items.length ? [faqLd(items)] : [])];
}

function blogCategoryLd(category) {
  const items = byDateDesc.filter((p) => category.posts.includes(p.slug));
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${site.url}/blog/${category.slug}/#webpage`,
    name: category.h1,
    description: category.description,
    url: `${site.url}/blog/${category.slug}/`,
    inLanguage: site.lang,
    isPartOf: { "@id": `${site.url}/blog/#blog` },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: items.length,
      itemListElement: items.map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: p.title,
        url: `${site.url}/blog/${p.slug}/`,
      })),
    },
  };
}

// The about page is also the author page: the byline on every post and the
// Person entity in the JSON-LD point here, so a reader (or a crawler) can see
// who is behind the text.
function aboutPageLd(name = `Hakkında · ${site.name}`) {
  return {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    "@id": `${site.url}/hakkimizda/#aboutpage`,
    name,
    url: `${site.url}/hakkimizda/`,
    description: `${site.owner} kimdir, ${site.name} nasıl çalışır ve neyi garanti etmez?`,
    inLanguage: site.lang,
    isPartOf: { "@id": `${site.url}/#website` },
    mainEntity: { "@id": `${site.url}/hakkimizda/#ali-ulu` },
    datePublished: site.updated,
    dateModified: site.updated,
  };
}

// Google reads a page about one person as a ProfilePage and uses mainEntity to
// tie the page to that Person. The about page is the author page for every
// byline on the site, so it publishes both nodes with the same @id. ProfilePage
// requires dateModified as a full ISO 8601 datetime with a timezone, not a bare
// date, so Search Console does not reject the value.
function profilePageLd(name, path = "/hakkimizda/", lang = site.lang) {
  const url = `${site.url}${path}`;
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": `${url}#profilepage`,
    name,
    url,
    inLanguage: lang,
    isPartOf: { "@id": `${site.url}/#website` },
    about: { "@id": `${site.url}/hakkimizda/#ali-ulu` },
    mainEntity: { "@id": `${site.url}/hakkimizda/#ali-ulu` },
    dateModified: `${site.updated}T00:00:00+03:00`,
  };
}

function contactPageLd(name) {
  const url = `${site.url}/iletisim/`;
  return {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    "@id": `${url}#contactpage`,
    name,
    url,
    inLanguage: site.lang,
    isPartOf: { "@id": `${site.url}/#website` },
    about: { "@id": `${site.url}/#organization` },
    dateModified: site.updated,
  };
}

// Dated, reproducible measurements. They are shown as first-hand evidence on
// the about page, so the date and the numbers move together: re-measure, then
// edit both in the same commit.
const proof = {
  date: "2026-12-17",
  geoScore: 99,
  htmlKb: 8.3,
  cssKb: 9.3,
  jsKb: 4.4,
  tests: 326,
};

// A profile link only when the owner actually configured that profile.
const profileLink = (host, label) => {
  const href = [...site.ownerSameAs, ...site.sameAs].find((u) => u.includes(host));
  return href ? `<a href="${href}" rel="noopener me">${label}</a>` : label;
};

const aboutBody = () => `<section class="s">
  <span class="eyebrow">Hakkında</span>
  <h1>Bu siteyi <em>kim</em> yapıyor?</h1>
  <div class="prose">
    <p>${site.name}, ${site.company} markasıdır; ${site.company}, ${site.owner}'nun tek kişilik web stüdyosudur. İşletmeler ve bireyler için müşteri getiren web siteleri ve web uygulamaları kurar. Tasarımı, kodu ve metni aynı kişi yapar; arada bir ajans, bir satış ekibi ya da bir çağrı merkezi yoktur.</p>
    <h2>Kim yazıyor, kim kodluyor?</h2>
    <p>${site.owner}, ${site.ownerTitle}. Bir siteyi teslim ettiğinde arkasında duran kişi de odur: yayına alma, ölçüm, düzeltme ve sonraki değişiklikler aynı elden geçer. Bu yüzden sitede okuduğunuz her yazı ve her teklif, onu yapan kişinin kendi cümleleridir.</p>
    <h2>Ne yapıyoruz?</h2>
    <ul>
      <li><strong>Tanıtım sitesi:</strong> markaya özel tasarım, hızlı açılış, Google ve yapay zekâ aramalarına hazır yapı.</li>
      <li><strong>Özel web uygulaması:</strong> panel, portal, randevu, sipariş ve otomasyon.</li>
      <li><strong>Site + uygulama:</strong> tek tasarım dili, tek ekip, tek muhatap.</li>
    </ul>
    <p>Yaptığımız işlerin bir kısmı <a href="/calismalar/">Çalışmalar</a> sayfasında: HUQAN, LEVH ve LeadScout gibi kendi geliştirdiğimiz açık kaynak yazılımlar. Hizmetlerin kapsamı ve fiyatı <a href="/#paketler">paketlerde</a>, çalışma şekli <a href="/#nasil">süreçte</a> anlatılıyor.</p>
    <h2>Nasıl çalışıyoruz?</h2>
    <ol>
      <li><strong>Ücretsiz görüşme:</strong> hedefi, kapsamı ve takvimi konuşuruz. Satış baskısı yok.</li>
      <li><strong>Yazılı teklif:</strong> görüşmeden sonra 24 saat içinde net bir teklif gelir. Teklifte yazmayan iş kapsam dışıdır.</li>
      <li><strong>Kurulum:</strong> tasarım ve geliştirme açıkta ilerler. Süreç boyunca tıklanabilir önizleme görürsünüz. Tanıtım sitesi en fazla 3 günde yayında.</li>
      <li><strong>Yayın ve sonrası:</strong> gerçek cihazlarda test eder, yayına alır, gerektiğinde düzeltiriz.</li>
    </ol>
    <h2>Neye söz vermiyoruz?</h2>
    <p>Google'da belirli bir sıralama, ChatGPT'de belirli bir yerde çıkma ya da satış garantisi vermiyoruz. Kim veriyorsa, o garantinin nasıl ölçüleceğini sorun. Yaptığımız şey ölçülebilir: site hızlı açılır, telefonda okunur, arama motorları ve yapay zekâ asistanları içeriği okuyabilir, ziyaretçi tek dokunuşla size ulaşır.</p>
    <h2>Şeffaflık</h2>
    <p>Bu sitede uydurma istatistik, sahte referans ya da olmayan bir ekip listesi yoktur. Fiyat aralıkları 2026'da yayınlanmış sektör rehberlerinden derlenir ve <a href="/web-sitesi-fiyatlari/">fiyat sayfasında</a> kaynağıyla birlikte durur. Gizlilik ve veri işleme kuralları <a href="/gizlilik/">Gizlilik ve KVKK</a> sayfasındadır. Yazıların nasıl hazırlandığı ve düzeltildiği <a href="/editoryal-politika/">editoryal politikada</a> yazılı.</p>
    <h2 id="kanit">Ölçülebilir kanıt</h2>
    <p>Aşağıdaki değerler ${trDate(proof.date)} tarihinde ölçüldü. Hepsi tekrar üretilebilir; yöntemi her satırın yanında yazıyor. Sayılar değiştiğinde bu tablo ve tarih birlikte güncellenir.</p>
    <div class="svc-table-wrap" tabindex="0" role="region" aria-label="Ölçüm tablosu"><table class="svc-table">
      <thead><tr><th scope="col">Ölçüm</th><th scope="col">Sonuç</th><th scope="col">Nasıl tekrar edilir?</th></tr></thead>
      <tbody>
        <tr><th scope="row">Yayındaki sayfa</th><td>${pages.length} sayfa</td><td><code>npm run build</code> çıktısı; <code>sitemap.xml</code> bu sayfaları listeler</td></tr>
        <tr><th scope="row">GEO denetim puanı</th><td>${proof.geoScore}/100</td><td><code>npm run geo:audit https://ai-ulu.com</code></td></tr>
        <tr><th scope="row">Ana sayfa HTML (gzip)</th><td>${proof.htmlKb.toFixed(1)} kB</td><td>Tarayıcı ağı ya da <code>curl -H "Accept-Encoding: gzip" -s -o - -w "%{size_download}" https://ai-ulu.com/</code></td></tr>
        <tr><th scope="row">CSS + JS (gzip)</th><td>${proof.cssKb.toFixed(1)} kB + ${proof.jsKb.toFixed(1)} kB</td><td>Aynı ölçüm, <code>site.css</code> ve <code>app.js</code></td></tr>
        <tr><th scope="row">YZ tarayıcı erişimi</th><td>${AI_CRAWLERS.length}/${AI_CRAWLERS.length} adlandırılmış bot açık</td><td><code>robots.txt</code> ve <code>/.well-known/ai.txt</code></td></tr>
        <tr><th scope="row">Otomatik test</th><td>${proof.tests} birim testi + tarayıcı testleri</td><td><code>npm test</code> ve <code>npm run test:e2e</code></td></tr>
      </tbody>
    </table></div>
    <p>Site çerçevesiz HTML olarak üretilir: ana sayfa tek bir CSS ve tek bir JS dosyası yükler, harici yazı tipi isteği yoktur. Ölçüm aracı <a href="/checkup/">checkup</a> sayfasında herkese açıktır; kendi sitenizi aynı ölçütlerle test edebilirsiniz.</p>
    <h2>İletişim</h2>
    <p>Bir sorunuz varsa <a href="mailto:${site.email}">${site.email}</a> adresine yazın, <a href="${site.whatsapp}" rel="noopener">WhatsApp'tan</a> yazın ya da <a href="/iletisim/">iletişim sayfasındaki formu</a> doldurun. Profiller: ${profileLink("linkedin.com", "LinkedIn")}, ${profileLink("github.com", "GitHub")}.</p>
  </div>
</section>`;

const privacyBody = () => `<section class="s">
  <span class="eyebrow">Gizlilik</span>
  <h1>Gizlilik ve <em>KVKK</em></h1>
  <div class="prose">
    <p>Bu sayfa, ${site.name} üzerinden ilettiğiniz bilgilerin nasıl işlendiğini açıklar.</p>
    <h2>Hangi verileri topluyoruz?</h2>
    <p>İletişim formunda veya teklif sihirbazında gönderdiğiniz ad, e-posta/telefon, hizmet ve kapsam seçimleri, bütçe, proje açıklaması, varsa site adresi, Checkup özeti ve kampanya kaynak (UTM) bilgileri toplanır. Kötüye kullanımı önlemek için gönderimin IP adresi ve tarayıcı bilgisi de kaydedilir.</p>
    <h2>Ne için kullanıyoruz?</h2>
    <p>Bu bilgiler yalnızca size dönüş yapmak ve teklif hazırlamak için kullanılır. Reklam amacıyla üçüncü taraflarla paylaşılmaz.</p>
    <h2>Nasıl saklanıyor?</h2>
    <p>Veriler şifreli bağlantı (HTTPS) üzerinden iletilir ve Cloudflare altyapısında, yalnızca yetkili kişinin erişebildiği bir veritabanında saklanır. Kayıtlar en fazla 12 ay tutulur. Bu sürenin sonunda otomatik olarak silinir. IP adresi ve tarayıcı bilgisi yalnızca kötüye kullanımı önlemek için kısa süreliğine saklanır.</p>
    <h2>Çerezler ve ziyaret ölçümü</h2>
    <p>Siteye ilk girişte çerez tercihi sorulur. Siz <strong>Kabul et</strong> demeden hiçbir Google betiği yüklenmez ve çerez bırakılmaz. Kabul ederseniz ziyaret ölçümü için Google Analytics (Google Tag Manager üzerinden) çalışır: tarayıcınıza <code>_ga</code> ve <code>_ga_*</code> çerezleri yazılır (en fazla 2 yıl), sayfa görüntüleme ve etkileşim verileri Google'a gönderilir. Tercihinizi sayfa altındaki “Çerez tercihleri” bağlantısından istediğiniz zaman değiştirebilirsiniz. Reddederseniz mevcut Google çerezleri silinir. Bunun dışında sayfa görüntülemeleri için çerezsiz anonim sayaç (sayfa yolu, gün, yönlendiren site ve ülke); form/sihirbaz olayları için anonim toplam sayaçları (olay adı, gün, sayfa yolu ve sınırlı meta: hizmet kategorisi, adım numarası veya kaynak etiketi) tutarız. Adım cevapları ve iletişim bilgileriniz bu sayaçlara yazılmaz. Kayıtlar tek başına sizi tanımlamaz.</p>
    <h2>Haklarınız</h2>
    <p>KVKK kapsamında verilerinize erişmeyi, düzeltilmesini veya silinmesini talep edebilirsiniz. Bunun için <a href="mailto:${site.email}">${site.email}</a> adresine yazabilirsiniz.</p>
  </div>
</section>`;

// Plain, honest terms: what we do, what we need from the client, who owns the
// result. Kept short on purpose — the specifics live in each written quote.
const termsBody = () => `<section class="s">
  <span class="eyebrow">Şartlar</span>
  <h1>Kullanım <em>şartları</em></h1>
  <div class="prose">
    <p>Bu sayfa, ${site.name} ile çalışırken geçerli olan genel koşulları açıklar. Her projenin kapsamı, takvimi ve ücreti ayrıca yazılı teklifte belirtilir; teklif ile bu sayfa arasında bir fark olursa teklif geçerlidir.</p>
    <h2>Hizmetin kapsamı</h2>
    <p>Web sitesi ve web uygulaması tasarımı, geliştirmesi ve yayına alma hizmeti veririz. Kapsam, ücretsiz görüşmeden sonra yazılı teklifte netleşir; teklifte yazmayan işler kapsam dışıdır.</p>
    <h2>Müşterinin sorumlulukları</h2>
    <p>İçerik (metin, logo, fotoğraf), alan adı ve barındırma hesabı gibi bilgileri zamanında sağlamak müşterinin sorumluluğundadır. Müşteri, sağladığı içeriğin haklarını elinde bulundurduğunu kabul eder.</p>
    <h2>Ödeme</h2>
    <p>Ödeme koşulları teklifte belirtilir. Proje, kararlaştırılan ödemeler yapılmadan yayına alınmaz.</p>
    <h2>Fikri mülkiyet</h2>
    <p>Ödeme tamamlandığında tasarım, kod ve içerik müşteriye aittir; dosyalar yayında teslim edilir. ${site.name}, çalışmayı referans olarak gösterme hakkını saklı tutar.</p>
    <h2>Revizyon ve teslim</h2>
    <p>Dâhil edilen revizyon sayısı teklifte yazılıdır. Kapsam dışı ek talepler ayrıca fiyatlandırılır.</p>
    <h2>Sorumluluk sınırı</h2>
    <p>Arama motorlarında veya yapay zekâ yanıtlarında belirli bir sıralama ya da sonuç garanti edilmez. Site, üçüncü taraf platformların (arama motorları, barındırma, mesajlaşma) kesintilerinden sorumlu tutulamaz.</p>
    <h2>İletişim</h2>
    <p>Sorularınız için <a href="mailto:${site.email}">${site.email}</a> adresine yazabilirsiniz.</p>
  </div>
</section>`;

// The contact page reuses the postcard form from the home page so both point at
// the same /api/lead contract; only the surrounding copy differs.
const contactPageBody = () => `${contactBody()}
${contactSection({ copy: trContactCopy, projectTypes, budgets, waHref: waTalk })}`;

// 404: honest, with a way out. Served by Cloudflare Workers assets
// (wrangler.jsonc → not_found_handling: "404-page").
const notFoundBody = () => `<section class="s nf">
  <div class="nf-wrap">
    <p class="eyebrow">404</p>
    <h1>Aradığınız sayfayı <em>bulamadık.</em></h1>
    <p class="lead">Bağlantı eskimiş ya da adres yanlış yazılmış olabilir. Aşağıdan devam edebilirsiniz.</p>
    <nav class="nf-links" aria-label="Sayfalar">
      <a class="btn" href="/">Ana sayfa</a>
      <a class="btn ghost" href="/blog/">Blog</a>
      <a class="btn ghost" href="/calismalar/">Çalışmalar</a>
      <a class="btn ghost" href="/sablonlar/">Örnek tasarımlar</a>
    </nav>
  </div>
</section>`;

// Static explanation of the tool. The checker needs JavaScript; a crawler and a
// first-time visitor do not, so the method lives in plain HTML below the form.
const checkupExplain = () => `<section class="s">
  <span class="eyebrow">Yöntem</span>
  <h2>Bu test <em>ne ölçüyor?</em></h2>
  <div class="prose">
    <p>Test, sitenizi bir ziyaretçinin ve bir yapay zekâ asistanının gördüğü gibi okur. Sonuç, sitenin açılıp açılmadığını, içeriğin sunucudan gelip gelmediğini ve makinelerin siteyi anlayıp anlamadığını gösteren bir kontrol listesidir.</p>
    <h2>Neye bakıyoruz?</h2>
    <p><strong>Erişim.</strong> Sitenin https ile açılması, eski http adreslerinin güvenli adrese yönlenmesi, sunucunun ilk yanıtı ne kadar hızlı verdiği, sayfanın noindex ile gizlenip gizlenmediği ve telefonda doğru genişlikte çizilip çizilmediği.</p>
    <p><strong>Yapay zekâ erişimi.</strong> robots.txt dosyasının GPTBot, OAI-SearchBot, ClaudeBot ve PerplexityBot gibi tarayıcılara izin verip vermediği; güvenlik duvarının bu tarayıcıları engelleyip engellemediği ve sitenin bir llms.txt özeti yayınlayıp yayınlamadığı.</p>
    <p><strong>Okunabilirlik.</strong> Sayfa içeriğinin JavaScript çalışmadan gelip gelmediği, başlık ve açıklama etiketleri, tek bir ana başlık (H1) ve görsellerin alt metinleri. İçerik sonradan JavaScript ile çiziliyorsa Google ve asistanlar sayfayı neredeyse boş görür.</p>
    <p><strong>Yapılandırılmış veri.</strong> İşletme bilgisini taşıyan JSON-LD, site haritası, paylaşım kartı (Open Graph) ve asıl adres (canonical) etiketi. Bunlar, sitenin ne olduğunu ve hangi sayfanın asıl sayfa olduğunu makineye söyler.</p>
    <p><strong>Dönüşüm.</strong> Telefondan tek dokunuşla arama (tel:), WhatsApp bağlantısı ve çalışan bir iletişim formu. Ziyaretçi aklındayken size ulaşabiliyor mu?</p>
    <p><strong>GEO skoru.</strong> Aynı sayfayı GeoReady tarzı beş kategoriyle ayrıca puanlıyoruz: yapılandırılmış veri, içerik kalitesi, teknik SEO, yapay zekâ erişimi ve marka/varlık. Organization, Service, FAQPage ve BreadcrumbList; görünür yazar/tarih; llms.txt, ai.txt ve RSS; GPTBot, ClaudeBot ve PerplexityBot erişimi. Bu skor ana sayfa üzerinden hesaplanır. Tam raporda iç sayfalar da taranır.</p>
    <h2>Puan nasıl okunur?</h2>
    <p>Her kontrolün bir ağırlığı vardır; puan, ölçülebilen kontrollerin toplamına göre hesaplanır. Ölçülemeyen bir kontrol sıfır puan alır ama toplamdan düşülmez; böylece "100", her şeyin gerçekten doğrulandığını gösterir. 90 ve üzeri A, 80-89 B, 70-79 C, 60-69 D, 50-59 E, altı F. Düşük puan, sırayla düzeltilecek maddeler listesidir.</p>
    <h2>Neyi ölçmüyor?</h2>
    <p>Google Haritalar puanınızı, ChatGPT'de adınızın geçip geçmediğini, rakiplerinizin durumunu ve WhatsApp'a ne kadar hızlı cevap verdiğinizi otomatik olarak ölçmez. Bunlar için tam raporu elle hazırlıyorum. Ayrıca güvenlik duvarı isteğimizi reddederse test "site ölü" demez; "ölçülemedi" der. Google'daki sıranızı ve sitenize verilen bağlantıları (backlink) da ölçmez.</p>
    <h2>SEO analizi nasıl yapılır?</h2>
    <p>Bir site SEO analizi üç soruya sırayla cevap arar. Bu araç ilkini ölçer, diğer ikisi için nereye bakacağınızı aşağıda yazdım.</p>
    <ol>
      <li><strong>Google siteyi okuyabiliyor mu?</strong> Erişim, başlıklar, site haritası, mobil görünüm ve yapılandırılmış veri. Yukarıdaki kutuya adresinizi yazmanız yeterli.</li>
      <li><strong>Hangi aramalarda çıkıyorsunuz?</strong> Bunun cevabı <a href="https://search.google.com/search-console/about" rel="noopener" target="_blank">Google Search Console</a>'da. Ücretsizdir; sitenizin hangi kelimede, ortalama kaçıncı sırada göründüğünü Google'ın kendi verisiyle gösterir.</li>
      <li><strong>Sayfa aranan şeye cevap veriyor mu?</strong> Kelimeyi Google'a yazın, ilk beş sonucu açın. Onların cevapladığı ama sizin sayfanızda bulunmayan soruları not edin.</li>
    </ol>
    <h2>Analizden sonra ne düzeltilmeli?</h2>
    <p>Önce siteyi görünmez yapan hatalar: noindex etiketi, açılmayan sayfa, robots.txt engeli. Sonra başlık ve açıklamalar. Ardından eksik içerik. Hepsini aynı gün yapmaya çalışmayın, en üstteki maddeden başlayın. Site var ama arayan yoksa <a href="/blog/web-sitem-var-musteri-gelmiyor/">olası nedenleri bu yazıda</a> topladım. Düzeltmeyi bize bırakmak isterseniz kapsam <a href="/seo-hizmeti/">SEO hizmeti</a> sayfasında.</p>
    <h2>Sık sorulanlar</h2>
    <p><strong>SEO analizi ücretsiz mi?</strong> Bu test ücretsiz, kayıt da istemez. Elle hazırlanan ayrıntılı rapor ücretlidir.</p>
    <p><strong>Rakibimin sitesini de test edebilir miyim?</strong> Evet. Test yalnızca herkese açık sayfaları okur. İki sonucu yan yana koyunca hangi maddede geride kaldığınız görünür.</p>
    <p><strong>Site analizi hangi sayfaya bakar?</strong> Yazdığınız adresin ana sayfasına, robots.txt dosyasına ve site haritasına bakar. İç sayfaları tek tek taramaz.</p>
    <p><strong>Test siteyi değiştirir mi?</strong> Hayır. Yalnızca herkese açık sayfaları okur; hiçbir şey yazmaz, kurmaz veya silmez.</p>
    <p><strong>Kaç dakika sürer?</strong> Genellikle 10-20 saniye. Hız ölçümü açıksa bu süre bir dakikaya çıkabilir.</p>
    <p><strong>Sonucu kim görür?</strong> Puan ve bulgular tarayıcınızda gösterilir. Tam raporu isterseniz iletişim bilginizi bırakırsınız. Bilgi yalnızca o raporu göndermek için kullanılır.</p>
    <p>Yöntemin arkasındaki kişi ve çalışma şekli <a href="/hakkimizda/">Hakkında</a> sayfasında.</p>
  </div>
</section>`;

const checkupBody = () => `<section class="s ck">
  <div class="ck-wrap">
    <p class="eyebrow">Ücretsiz checkup</p>
    <h1>Ücretsiz SEO analizi: siteniz Google'da ve <em>ChatGPT'de</em> nasıl görünüyor?</h1>
    <p class="lead">Adresi yazın; sitenin açılıp açılmadığını, telefonda ve arama motorlarında nasıl okunduğunu, yapay zekâ asistanlarının sizi bulup bulamadığını ölçelim. Kayıt yok.</p>
    <p class="answer"><strong>Kısa cevap:</strong> SEO analizi ücretsiz ve kayıt istemez. Adresi yazdıktan 10-20 saniye sonra sitenin erişimi, yapay zekâ erişimi, okunabilirliği, yapılandırılmış verisi ve dönüşüm yolu puanıyla listelenir.</p>
    <form id="ck-form" class="ck-form" novalidate>
      <label for="ck-site">Site adresi</label>
      <div class="ck-row">
        <input id="ck-site" name="site" type="text" inputmode="url" autocomplete="url" required maxlength="253" placeholder="siteniz.com">
        <button class="btn" type="submit">Test et</button>
      </div>
      <label for="ck-name">İşletme adı ve şehir <span class="ck-opt">(isteğe bağlı, Google Haritalar profiliniz için)</span></label>
      <div class="ck-row">
        <input id="ck-name" name="name" type="text" autocomplete="organization" maxlength="120" placeholder="Örnek: Gürel Diş Polikliniği Afyon">
      </div>
    </form>
    <p id="ck-status" class="ck-status" role="status" aria-live="polite"></p>
    <div id="ck-out" hidden>
      <div class="ck-score">
        <p class="ck-grade" id="ck-grade" aria-hidden="true"></p>
        <div>
          <p class="ck-num"><strong id="ck-num"></strong> / 100</p>
          <p id="ck-sum" class="ck-sum"></p>
          <p id="ck-basis" class="ck-more" hidden></p>
          <p id="ck-when" class="ck-more" hidden></p>
          <button type="button" class="ck-copy" id="ck-copy">Rapor linkini kopyala</button>
          <button type="button" class="ck-copy" id="ck-rerun">Yeniden ölç</button>
        </div>
      </div>
      <p class="ck-row">
        <a class="btn" id="ck-quote" data-base="${site.whatsapp}" href="${waLink("Merhaba, web sitem için teklif almak istiyorum.")}" target="_blank" rel="noopener">WhatsApp’tan teklif iste</a>
        <a class="btn ghost" id="ck-wizard" href="/teklif-hesapla/">Kapsamı adım adım belirle</a>
      </p>
      <ul id="ck-cats" class="ck-cats"></ul>
      <p id="ck-speed" class="ck-more" hidden></p>
      <p id="ck-maps" class="ck-more" hidden></p>
      <section id="ck-geo" class="ck-geo" hidden>
        <p class="eyebrow">GEO skoru</p>
        <h2 class="ck-h">Yapay zekâ arama görünürlüğü</h2>
        <div class="ck-score ck-geo-score">
          <p class="ck-grade" id="ck-geo-grade" aria-hidden="true"></p>
          <div>
            <p class="ck-num"><strong id="ck-geo-num"></strong> / 100</p>
            <p id="ck-geo-sum" class="ck-sum"></p>
            <p id="ck-geo-basis" class="ck-more" hidden></p>
          </div>
        </div>
        <ul id="ck-geo-cats" class="ck-cats"></ul>
        <h3 class="ck-h">Öncelikli GEO düzeltmeleri</h3>
        <ol id="ck-geo-fix" class="ck-list"></ol>
      </section>
      <h2 class="ck-h">Düzeltilecekler</h2>
      <ol id="ck-fix" class="ck-list"></ol>
      <p>Bu liste otomatik testten çıktı. Siteyi müşteri gibi gezip takıldığım her yeri çözümüyle yazdığım ayrıntılı rapor ise 690 TL’den başlıyor.</p>
      <p class="ck-row"><a class="btn ghost" id="ck-paket" href="https://paketler.ai-ulu.com/">Ayrıntılı rapor al</a></p>
      <details class="ck-passed"><summary id="ck-pass-sum"></summary><ul id="ck-ok" class="ck-list"></ul></details>
      <div class="ck-cta">
        <p><strong>Rapor yukarıda, e-posta beklemeniz gerekmiyor.</strong> Otomatik testin görmediği üç şeye de elle bakıyorum: Google Haritalar puanınız, ChatGPT'de adınızın geçip geçmediği ve WhatsApp cevap hızınız. WhatsApp'tan yazın, bu rapordaki ilk maddelerle başlayalım.</p>
        <p class="ck-row"><a class="btn" id="ck-wa" data-base="${site.whatsapp}" href="${waLink("Merhaba, sitem hakkında 30 dakikalık görüşme yapmak istiyorum.")}" target="_blank" rel="noopener">WhatsApp’tan yazın: 30 dakika konuşalım</a></p>
      </div>
    </div>
  </div>
</section>
${checkupExplain()}`;

// The studio's home city. The owner does not meet clients in person (2026-12-26).
const afyonFaq = [
  { q: "Afyon'da web sitesi kaç para?", a: "Tanıtım sitesi 5.000 ₺'den, 5-8 sayfalık kurumsal site 15.000 ₺'den, e-ticaret sitesi 30.000 ₺'den başlar; KDV hariç. Sayfa sayısı, ürün kataloğu, ikinci dil ve özel işlevler toplamı değiştirir. Kesin tutar yazılı teklifte yer alır." },
  { q: "Afyon'daki işletmem için nasıl bir site gerekir?", a: "Amaç müşterinin sizi aramasıysa hizmet ve iletişim sayfaları; ürünleri karşılaştırıp teklif alması gerekiyorsa katalog ve teklif formu; doğrudan sipariş vermesi gerekiyorsa e-ticaret altyapısı gerekir. Önce satış sürecini netleştirir, sonra doğru kapsamı seçeriz." },
  { q: "Mermer, gıda ve üretim firmalarına katalog sitesi yapıyor musunuz?", a: "Evet. Ürünleri kategori, ölçü, teknik özellik ve fotoğraflarla sunan; alıcının ürün veya proje için teklif isteyebildiği katalog siteleri hazırlanabilir. Ürün sayısı, varyantlar ve dil ihtiyacı teklife dâhil edilir." },
  { q: "Otel, termal tesis ve turizm işletmeleri için ne yapılabilir?", a: "Oda ve hizmetleri tanıtan, konum ve iletişim bilgilerini görünür kılan; rezervasyon veya WhatsApp talebini kolaylaştıran siteler yapılabilir. Online ödeme ya da kanal yönetimi gerekiyorsa ayrıca kapsamlandırılır." },
  { q: "Google'da Afyon aramalarında üst sıralara çıkar mısınız?", a: "Belirli bir sıra garanti edilmez. Teknik SEO, sayfa içeriği, Google İşletme Profili bilgilerinin tutarlılığı ve işletmenin gerçek yerel görünürlüğü birlikte ele alınır. Yapılan işler ve ölçüm yöntemi teklifte netleştirilir." },
  { q: "Mevcut web sitemi yenileyebilir misiniz?", a: "Evet. Önce mevcut sayfaları, mobil kullanımı, açılış hızını, Google görünürlüğünü ve iletişim akışını incelerim. İşe yarayan içerik ve URL'leri koruyarak yenileme kapsamını belirleriz." },
  { q: "Site ve alan adı kimin adına olur?", a: "Alan adı ve gerekli hesaplar sizin adınıza açılır. Ödeme tamamlandığında üzerinde anlaşılan tasarım, kod ve içerik teslim edilir. Sürekli bakım veya üçüncü taraf abonelikleri varsa teklif içinde ayrıca belirtilir." },
  { q: "Afyon dışındaki ilçelerden veya şehirlerden çalışabilir miyiz?", a: "Evet. Sandıklı, Bolvadin, Dinar, Emirdağ, Sinanpaşa, Çay, İscehisar ve Sultandağı dâhil Afyonkarahisar'ın tüm ilçelerindeki işletmelerle telefon veya görüntülü görüşmeyle çalışabiliriz. Diğer şehirlerde de süreç online yürür." },
  { q: "Teklif için ne hazırlamalıyım?", a: "Faaliyet alanınızı, varsa mevcut sitenizin adresini ve müşterinin sizden ne istemesini beklediğinizi yazmanız yeter. İlk görüşme ücretsizdir, yazılı teklif 24 saat içinde gelir." },
];

const afyonServiceLd = () => ({
  "@context": "https://schema.org",
  "@type": "Service",
  "@id": `${site.url}/afyon-web-tasarim/#service`,
  name: "Afyon web tasarım",
  serviceType: "Web sitesi tasarımı ve geliştirme",
  url: `${site.url}/afyon-web-tasarim/`,
  provider: { "@id": `${site.url}/#organization` },
  areaServed: { "@type": "City", name: "Afyonkarahisar" },
  offers: { "@type": "AggregateOffer", lowPrice: site.priceFromAmount, priceCurrency: "TRY", availability: "https://schema.org/InStock" },
});

const afyonBody = () => `<section class="s">
  <span class="eyebrow">Afyonkarahisar · Web tasarım</span>
  <h1>Afyon web tasarım: işletmenize müşteri kazandıran web sitesi</h1>
  <p class="lead">Mermerci için katalog, termal otel için rezervasyon talebi, sucukçu için sipariş yolu: Afyonkarahisar'daki işinize göre web sitesi hazırlıyorum. Tasarım, kod ve metin tek elden çıkar.</p>
  <p class="answer"><strong>Kısa cevap:</strong> Afyonkarahisar'da tanıtım sitesi ${site.priceFrom} başlar ve en fazla 3 günde yayına girer. 5-8 sayfalık kurumsal site ${site.corporatePriceFrom}, e-ticaret sitesi ${site.ecommercePriceFrom} başlar. Alan adı ve kod sizin adınıza olur. Fiyata KDV dâhil değildir.</p>
  <p><a class="btn" href="${waLink("Merhaba, Afyonkarahisar'daki işletmem için web sitesi teklifi almak istiyorum. İşletmemin faaliyet alanı: ____. İhtiyacım: ____. Mevcut web sitem: ____.")}" rel="noopener">Web sitesi için teklif isteyin <span class="dot" aria-hidden="true"></span></a> <a class="btn ghost" href="/checkup/">Mevcut sitenizi ücretsiz test edin</a></p>
  <div class="prose bl-post">
    <h2>Afyonkarahisar web sitesi fiyatları</h2>
    ${block({ table: priceTable })}
    <p>Fiyatlara KDV dâhil değildir. Kesin tutar, ihtiyaç görüşmesinden sonra 24 saat içinde gelen yazılı teklifte yer alır.</p>
    <h3>Fiyatı ne belirler?</h3>
    <ul>
      <li><strong>Sayfa ve içerik:</strong> sayfa sayısı, metin ve fotoğraf hazırlığı.</li>
      <li><strong>Katalog ve dil:</strong> ürün kataloğunun büyüklüğü ve çoklu dil.</li>
      <li><strong>İşlevler:</strong> rezervasyon veya teklif akışı ve dış sistem bağlantıları.</li>
      <li><strong>Ayrıca ödenebilecekler:</strong> alan adı, e-posta ve bakım. Bunlar teklifte ayrı satırda yazar.</li>
    </ul>
    <p>Paketlerin farkı, piyasa aralıkları ve yıllık yenileme örnekleri <a href="/web-sitesi-fiyatlari/">web sitesi fiyatları</a> sayfasında. Kapsamı etkileyen kalemleri <a href="/blog/web-sitesi-fiyatini-ne-belirler/">web sitesi fiyatını ne belirler?</a> yazısında anlattım.</p>
    <h2>Afyon'daki işletmeler için hangi web sitesi?</h2>
    <p>Mermer alıcısı ebat ve kalınlık sorar, termal otel arayan aile oda fotoğrafına bakar. İkisine aynı site olmaz.</p>
    <h3>Mermer, doğal taş ve üretim</h3>
    <p>İscehisar ve merkezdeki üreticide site bir katalogdur. Alıcı taşın cinsini, plaka mı ebatlı mı olduğunu, kalınlığını ve yüzey işlemini görmek ister; sonra metrajı ve teslim yerini yazıp teklif bekler. İhracat yapıyorsanız İngilizce sayfa da gerekir. Ayrıntısı <a href="/mermer-web-tasarim/">mermer web tasarım</a> sayfasında.</p>
    <p><a href="https://mermer.ai-ulu.com" rel="noopener"><img src="/img/mermer-demo.webp" width="1280" height="720" loading="lazy" decoding="async" alt="Mermer ihracatçısı için konsept site: dilimlenen mermer bloğu, kalınlık ve yüzey seçenekleri"></a></p>
    <p>Yukarıdaki site bu iş için hazırladığım çalışan bir konsept: ziyaretçi bloğu dilimler, konteyner hesabını görür, teklifi WhatsApp'tan ister. Sinada kurgusal bir marka, müşteri işi değil. <a href="https://mermer.ai-ulu.com" rel="noopener">Konsept siteyi açın</a>.</p>
    <h3>Gıda, tarım ve hayvancılık</h3>
    <p>Sucuk, kaymak ya da lokum satan işletmenin iki ayrı müşterisi var. Evine sipariş veren kişi gramajı, fiyatı ve kargoyu sorar; onun için <a href="/e-ticaret-sitesi/">e-ticaret sitesi</a> gerekir. Bayi ve toptancı ise koli içi adet, raf ömrü ve sevkiyat bölgesine bakar, ona teklif formu yeter. Soğuk zincir isteyen üründe kargo koşulunu sepetten önce yazmak gerekir.</p>
    <h3>Termal turizm, otel ve konaklama</h3>
    <p>Gazlıgöl ve Sandıklı'daki termal tesiste ilk sorular bellidir: havuz aileye özel mi, odada termal su var mı, fiyata yemek dâhil mi? Cevaplar oda sayfasında, fotoğrafın yanında durmalı. Rezervasyon talebi de tarih ve kişi sayısı hazır yazılmış bir WhatsApp mesajıyla gelebilir.</p>
    <h3>Mağaza, usta ve klinikler</h3>
    <p>Telefondan arayan müşteri uzun metin okumaz. Hizmet listesi, çalışma saati, konum ve tek dokunuşla arama yeter; tek sayfalık tanıtım sitesi bu iş içindir. Muayenehane açıyorsanız yazılabilecekler yönetmelikle sınırlı, onu <a href="/doktor-web-sitesi/">doktor web sitesi</a> sayfasında topladım.</p>
    <h2>Afyonkarahisar merkez ve ilçelerde web tasarım</h2>
    <p>Stüdyo Afyonkarahisar merkezli. Sandıklı, Bolvadin, Dinar, Emirdağ, Sinanpaşa, Çay, İscehisar ve Sultandağı'ndaki işletmelerle de aynı süreç yürür: telefonla ya da görüntülü görüşme, yazılı teklif, canlı önizleme, yayın. İlçedeyseniz fiyat değişmez.</p>
    <h2>Afyon web tasarım hizmetine neler dâhil?</h2>
    <ul>
      <li><strong>Mobil öncelikli özgün tasarım:</strong> şablon kopyası değil, işletmenizin hizmetlerine ve müşteri kitlesine göre sayfa düzeni.</li>
      <li><strong>Metin ve fotoğraf yerleşimi:</strong> hizmetlerinizi arayan müşterinin anlayacağı başlıklar, açıklamalar ve sayfa yapısı.</li>
      <li><strong>Google ve yapay zekâ taraması:</strong> hızlı açılan sayfalar, doğru başlık ve meta açıklamaları, yapılandırılmış veri ve site haritası.</li>
      <li><strong>Talep toplama:</strong> WhatsApp, tıklanabilir telefon, teklif formu ve gerekiyorsa ürün kataloğu veya rezervasyon akışı.</li>
      <li><strong>Yayın ve teslim:</strong> alan adı ve hesaplar sizin adınıza açılır; tanıtım sitesi en fazla 3 günde yayına girer.</li>
    </ul>
    <h2>Afyon'da web tasarımcı seçerken ne sormalı?</h2>
    <ol>
      <li>Alan adı kimin adına kaydedilecek?</li>
      <li>İlk yıl ve ikinci yıl toplam ne ödeyeceğim?</li>
      <li>Metni kim yazacak, fotoğrafı kim çekecek?</li>
      <li>Site telefonda kaç saniyede açılıyor?</li>
      <li>Çalışmayı bırakırsak siteyi alıp gidebilir miyim?</li>
    </ol>
    <p>Beş cevabı da yazılı isteyin, benden de. İlk kez yaptırıyorsanız teklifleri karşılaştırma adımları <a href="/blog/web-sitesi-yaptirmak-istiyorum/">web sitesi yaptırma rehberinde</a>.</p>
    <h2>Google'da yerel görünürlük</h2>
    <p>Afyon'da web tasarım aramalarında görünmek yalnızca sayfada şehir adının geçmesine bağlı değildir. Sayfanın gerçek hizmeti açıklaması, teknik olarak taranabilir olması, işletme iletişim bilgilerinin tutarlı olması ve Google İşletme Profili'nin doğru yönetilmesi gerekir. Yerel SEO çalışmasının kapsamını <a href="/seo-hizmeti/">SEO hizmeti</a> sayfasında, temel adımları <a href="/blog/yerel-seo-nedir/">yerel SEO rehberinde</a> bulabilirsiniz. Hiçbir çalışma belirli bir sıralama garantisi vermez.</p>
    <h2>Çalışma süreci ve teslim</h2>
    <ol>
      <li><strong>İhtiyaç görüşmesi:</strong> işletmenizi, hedef müşteriyi ve sitenin hangi talebi toplamasını istediğinizi konuşuruz.</li>
      <li><strong>Yazılı teklif:</strong> sayfalar, işlevler, teslim takvimi ve ücret netleşir. Teklifte olmayan işler kapsam dışıdır.</li>
      <li><strong>Tasarım ve geliştirme:</strong> mobil kullanım, içerik ve iletişim akışı birlikte hazırlanır; ara sürümü görürsünüz.</li>
      <li><strong>Test ve yayın:</strong> formlar, bağlantılar ve farklı ekranlar kontrol edilir. Alan adı ve hesaplar sizin adınıza olur.</li>
    </ol>
    <h2>Örnek tasarımlar</h2>
    <p>Mermer konseptinin yanında butik konaklama, tatil köyü, restoran, kafe ve diş kliniği için <a href="/sablonlar/">örnek tasarımlara</a> bakabilirsiniz. Bunlar tarz örneğidir, müşteri işi değildir; siteniz kendi içeriğinize göre tasarlanır.</p>
    <h2>İhtiyacınıza göre doğru hizmet</h2>
    <ul>
      <li><strong>Kurumsal tanıtım ve hizmet sayfaları:</strong> <a href="/kurumsal-web-tasarim/">kurumsal web tasarım</a>.</li>
      <li><strong>Ürünleri internetten satmak:</strong> <a href="/e-ticaret-sitesi/">e-ticaret sitesi</a>.</li>
      <li><strong>Google ve yerel arama görünürlüğü:</strong> <a href="/seo-hizmeti/">SEO hizmeti</a>.</li>
      <li><strong>Yapay zekâ aramalarında görünürlük:</strong> <a href="/geo-hizmeti/">GEO / AEO hizmeti</a>.</li>
      <li><strong>Mevcut sitenin teknik durumunu görmek:</strong> <a href="/checkup/">ücretsiz site checkup</a>.</li>
    </ul>
    <h2>Afyon web tasarım teklifi alın</h2>
    <p>İlk görüşme için işletmenizin faaliyet alanını, mevcut web sitenizi (varsa) ve müşterilerinizin sizden hangi ürün veya hizmet için teklif almasını istediğinizi paylaşmanız yeterli. İhtiyacı netleştirip kapsamı yazılı olarak sunarım.</p>
    <p><a class="btn" href="${waLink("Merhaba, Afyonkarahisar'daki işletmem için web sitesi teklifi almak istiyorum. Faaliyet alanım: ____. İstediğim site/özellikler: ____. Ürün veya hizmetlerim: ____. Mevcut sitem: ____.")}" rel="noopener">Afyon web tasarım için teklif isteyin <span class="dot" aria-hidden="true"></span></a></p>
    <h2>Sık sorulanlar</h2>
    ${afyonFaq.map((f) => `<p><strong>${escapeHtml(f.q)}</strong> ${escapeHtml(f.a)}</p>`).join("\n    ")}
  </div>
</section>`;

const onlineFaq = [
  { q: "Uzaktan web sitesi yaptırılır mı?", a: "Evet. Görüşme görüntülü ya da telefonla yapılır, teklif yazılı gelir, ara sürümleri canlı bağlantıdan izlersiniz. Süreç ve fiyat her şehirde aynıdır." },
  { q: "İstanbul'daki ajanslardan farkı ne?", a: "Tasarım, kod ve metin aynı kişiden çıkar; aradaki proje yöneticisi ve ofis gideri fiyata yansımaz. Tanıtım siteleri 5.000 ₺'den başlar." },
  { q: "Ödeme ve teslim nasıl oluyor?", a: "Kapsam ve takvim yazılı teklifte yer alır. Alan adı ve dosyalar sizin adınıza kaydedilir." },
];

const onlineServiceLd = () => ({
  "@context": "https://schema.org",
  "@type": "Service",
  "@id": `${site.url}/online-web-tasarim/#service`,
  name: "İstanbul, Ankara, İzmir'de online web tasarım",
  serviceType: "Web sitesi tasarımı ve geliştirme",
  url: `${site.url}/online-web-tasarim/`,
  provider: { "@id": `${site.url}/#organization` },
  areaServed: [...bigCities.map((c) => ({ "@type": "City", name: c.name })), { "@type": "Country", name: "Türkiye" }],
  offers: { "@type": "AggregateOffer", lowPrice: site.priceFromAmount, priceCurrency: "TRY", availability: "https://schema.org/InStock" },
});

const onlineBody = () => `<section class="s">
  <span class="eyebrow">Türkiye geneli</span>
  <h1>İstanbul, Ankara, İzmir'de <em>online</em> web tasarım</h1>
  <p class="lead">Büyük şehirlerdeki işletmelere uzaktan web sitesi yapıyorum. Görüşme online, teklif yazılı, tanıtım sitesi en fazla 3 günde yayında.</p>
  <p class="answer"><strong>Kısa cevap:</strong> Tanıtım sitesi ${site.priceFrom} başlar ve en fazla 3 günde yayına girer; görüşme görüntülü yapılır, alan adı ve dosyalar sizin adınıza kaydedilir. Fiyata KDV dâhil değildir.</p>
  <p><a class="btn" href="${waLink("Merhaba, işletmem için online web sitesi yaptırmak istiyorum.")}" rel="noopener">WhatsApp'tan yazın <span class="dot" aria-hidden="true"></span></a> <a class="btn ghost" href="/checkup/">Mevcut sitenizi ücretsiz test edin</a></p>
  <div class="prose">
    <h2>Uzaktan nasıl çalışıyoruz?</h2>
    <ol>
      <li><strong>Görüşme:</strong> ücretsiz, görüntülü ya da telefonla.</li>
      <li><strong>Yazılı teklif:</strong> 24 saat içinde. Teklifte yazmayan iş kapsam dışıdır.</li>
      <li><strong>Ara sürüm:</strong> site yapılırken canlı bağlantıdan izlersiniz.</li>
      <li><strong>Yayın:</strong> alan adı ve dosyalar sizin adınıza.</li>
    </ol>
    <h2>Şehre göre neye dikkat ediyorum?</h2>
    ${bigCities.map((c) => `<h3>${c.href ? `<a href="${c.href}">${escapeHtml(c.name)}</a>` : escapeHtml(c.name)}</h3>\n    <p>${escapeHtml(c.focus)}</p>`).join("\n    ")}
    <p>Listede olmayan bir şehirdeyseniz süreç aynıdır. Afyonkarahisar'daki işletmeler için kapsam <a href="/afyon-web-tasarim/">Afyon web tasarım</a> sayfasında.</p>
    <p>Diğer şehir sayfaları: ${moreCities.map((c) => `<a href="${c.href}">${escapeHtml(c.name)}</a>`).join(", ")}.</p>
    <h2>Fiyat</h2>
    <p>Tanıtım siteleri ${escapeHtml(site.priceFrom)} başlar. Fiyatı neyin belirlediği <a href="/blog/web-sitesi-fiyatini-ne-belirler/">bu yazıda</a>, ajans ve serbest çalışan farkı <a href="/blog/freelance-mi-ajans-mi/">bu yazıda</a>.</p>
    <h2>Sık sorulanlar</h2>
    ${onlineFaq.map((f) => `<p><strong>${escapeHtml(f.q)}</strong> ${escapeHtml(f.a)}</p>`).join("\n    ")}
  </div>
</section>`;

// Keyword-targeted landing pages (Ubersuggest, TR, Dec 2026): "kurumsal web
// tasarım" 2.900/ay SD 7, "antalya web tasarım" 1.600 SD 9, "gaziantep web
// tasarım" 1.300 SD 6. Each city page carries content specific to that city;
// a copy-paste template per city would be a doorway page, so keep them distinct.
const landingLd = ({ slug, name, area, priceFromAmount = site.priceFromAmount }) => ({
  "@context": "https://schema.org",
  "@type": "Service",
  "@id": `${site.url}/${slug}/#service`,
  name,
  serviceType: "Web sitesi tasarımı ve geliştirme",
  url: `${site.url}/${slug}/`,
  provider: { "@id": `${site.url}/#organization` },
  areaServed: area,
  offers: { "@type": "AggregateOffer", lowPrice: priceFromAmount, priceCurrency: "TRY", availability: "https://schema.org/InStock" },
});

const landingBody = ({ eyebrow, h1, lead, bluf, wa, prose, faq, ctaLabel = "WhatsApp'tan yazın" }) => () => `<section class="s">
  <span class="eyebrow">${eyebrow}</span>
  <h1>${h1}</h1>
  <p class="lead">${lead}</p>
  ${bluf ? `<p class="answer"><strong>Kısa cevap:</strong> ${escapeHtml(bluf)} Fiyata KDV dâhil değildir.</p>` : ""}
  <p><a class="btn" href="${waLink(wa)}" rel="noopener">${escapeHtml(ctaLabel)} <span class="dot" aria-hidden="true"></span></a> <a class="btn ghost" href="/checkup/">Mevcut sitenizi ücretsiz test edin</a></p>
  <div class="prose">
    ${prose}
    <h2>Sık sorulanlar</h2>
    ${faq.map((f) => `<p><strong>${escapeHtml(f.q)}</strong> ${escapeHtml(f.a)}</p>`).join("\n    ")}
  </div>
</section>`;

const processHtml = `<h2>Nasıl çalışıyoruz?</h2>
    <ol>
      <li><strong>Görüşme:</strong> ücretsiz, görüntülü ya da telefonla.</li>
      <li><strong>Yazılı teklif:</strong> 24 saat içinde. Teklifte yazmayan iş kapsam dışıdır.</li>
      <li><strong>Ara sürüm:</strong> site yapılırken canlı bağlantıdan izlersiniz.</li>
      <li><strong>Yayın:</strong> tanıtım sitesi en fazla 3 günde. Alan adı ve dosyalar sizin adınıza.</li>
    </ol>`;

const kurumsalFaq = [
  { q: "Kurumsal web sitesi kaç sayfa olur?", a: "Çoğu işletme için 5-8 sayfa yeter: ana sayfa, hakkımızda, hizmetler, referanslar, iletişim ve gerekirse blog. Sayfa adları teklifte tek tek yazılır." },
  { q: "Kurumsal web tasarım fiyatı ne kadar?", a: "5-8 sayfalık kurumsal site 15.000 ₺'den başlar, KDV hariç. Sayfa sayısı, özgün metin ve görsel ihtiyacı, dil seçenekleri, ürün kataloğu ve özel entegrasyonlar fiyatı belirler. Piyasa aralıkları kaynaklarıyla birlikte fiyat sayfasında." },
  { q: "Teklif almak için neler gerekli?", a: "İşletmenizin faaliyet alanı, istediğiniz sayfalar, varsa örnek aldığınız siteler ve mevcut alan adınız başlangıç için yeterli. İlk görüşme ücretsiz; kapsam, takvim ve ücret yazılı teklifte kalem kalem belirtilir." },
  { q: "Site yayına girdikten sonra kod ve alan adı kimin olur?", a: "Teslim koşulları teklifte yazılır. Proje kapsamında üretilen kod ve alan adı müşteriye teslim edilir. Üçüncü taraf abonelikleri ve lisanslar ayrıca belirtilir." },
  { q: "SEO çalışması fiyata dâhil mi?", a: "Teknik başlangıç ayarları, sayfa başlıkları ve indekslenebilir yapı kurulum kapsamındadır. Sürekli içerik üretimi, rakip takibi ve kapsamlı SEO çalışması ayrı hizmettir." },
  { q: "Kurumsal e-posta da kuruluyor mu?", a: "Alan adınıza bağlı ad@firmaniz.com adresleri kurulabilir. E-posta hizmeti çoğu zaman ayrı bir abonelik ister. Bu maliyet teklifte ayrıca yazılır." },
  { q: "Sitemizi yenilersek Google'daki yerimizi kaybeder miyiz?", a: "Sıralama garantisi verilemez, ama risk azaltılır: değişen adresler yeni sayfalara kalıcı yönlendirilir, tıklama alan sayfaların konusu yeni sitede korunur." },
  { q: "Hazır şablon mu kullanılıyor?", a: "Tasarım işletmenizin ihtiyaçlarına göre hazırlanır. Hazır tema veya özel tasarım tercihi, bütçe ve ihtiyaçla birlikte değerlendirilir." },
];

const kurumsalPlan = {
  head: ["Sayfa", "Ziyaretçi ne arar?", "Sizden ne gerekir?"],
  rows: [
    ["Ana sayfa", "Ne yapıyorsunuz, kime çalışıyorsunuz?", "Firmayı anlatan birkaç cümle"],
    ["Hakkımızda", "Karşımda kim var?", "Kuruluş yılı, ekip, tesis fotoğrafı"],
    ["Hizmetler ya da ürünler", "Aradığım iş burada var mı?", "Hizmet listesi, varsa katalog"],
    ["Hizmet detayları", "Kapsam ne, nasıl çalışılıyor?", "Sık gelen müşteri soruları"],
    ["Belgeler ve kapasite", "Bu işi kaldırabilir mi?", "Sertifika, makine parkı, kapasite"],
    ["Referanslar", "Daha önce kime yapmış?", "Adını yazmaya izin aldığınız işler"],
    ["İletişim ve teklif", "Kime, nasıl ulaşırım?", "Adres, telefon, yetkili kişi"],
  ],
};

const kurumsal = {
  slug: "kurumsal-web-tasarim",
  styles: ["/blog.css"],
  name: "Kurumsal web tasarım",
  area: "TR",
  priceFromAmount: site.corporatePriceFromAmount,
  faq: kurumsalFaq,
};
kurumsal.body = landingBody({
  eyebrow: "Kurumsal web tasarım",
  bluf: "Kurumsal site genellikle 5–8 sayfadan oluşur ve 15.000 ₺'den başlar. Kapsam, süre ve ücret yazılı teklifte kalem kalem yazılır.",
  h1: "Kurumsal <em>web tasarım</em>: firmanızı anlatan, teklif toplayan site",
  lead: "Yeni müşteri sizi araştırdığında firmanızın ne yaptığını, hangi işleri üstlendiğini ve nasıl teklif alınacağını net biçimde görsün. Mobilde hızlı açılan, hizmet ve ürünlerinizi doğru anlatan kurumsal web sitesi.",
  wa: "Merhaba, firmam için kurumsal web sitesi teklifi almak istiyorum. Faaliyet alanım: ... İhtiyacım olan sayfalar: ... Mevcut sitem/alan adım: ...",
  ctaLabel: "Kurumsal web sitesi için teklif isteyin",
  faq: kurumsalFaq,
  prose: `<h2>Kurumsal web sitesi nedir, kimler için?</h2>
    <p>Firmanın kim olduğunu, ne yaptığını ve nasıl teklif alınacağını ayrı sayfalarda anlatan sitedir. Tek sayfalık tanıtımdan farkı, her hizmetin kendi adresi olmasıdır; Google'da da o hizmeti arayan kişi doğrudan ilgili sayfaya gelebilir.</p>
    <p>Hizmet firmaları, danışmanlar, klinikler, üreticiler, ihracatçılar ve B2B tedarikçiler için site, satın alma öncesi güven ve teklif toplama noktasıdır. Ziyaretçi faaliyet alanınızı, kapasitenizi, hizmet bölgenizi ve doğru iletişim kişisini kolayca bulmalıdır.</p>
    <h2>Kurumsal web sitesi neleri içermeli?</h2>
    <p>5-8 sayfa çoğu firmaya yeter. Tipik bir plan şöyle; sizinkini görüşmede birlikte çıkarırız.</p>
    ${block({ table: kurumsalPlan })}
    <p>Her sayfada teklif yolu bulunur: kısa iletişim formu, WhatsApp ve telefon bağlantısı. Altyapı tarafında mobil uyum, HTTPS, hızlı açılış, sayfa başlıkları ve yapılandırılmış veri kurulumla gelir.</p>
    <h2>Web sitesi yapan firmalar nasıl karşılaştırılır?</h2>
    <p>Teklif alırken yalnızca toplam rakama bakmayın. Aynı kapsamı karşılaştırmak için her firmaya aynı soruları sorun:</p>
    <ul>
      <li><strong>Kapsam:</strong> Kaç sayfa hazırlanacak? Metin, fotoğraf, ürün kataloğu, çoklu dil ve formlar fiyata dâhil mi?</li>
      <li><strong>Teslim:</strong> Takvim, revizyon sayısı, test ve yayına alma ölçütleri yazılı mı?</li>
      <li><strong>Sahiplik:</strong> Alan adı, yönetim hesapları ve kaynak kod kimin adına olacak; size nasıl teslim edilecek?</li>
      <li><strong>Yayın sonrası:</strong> Hosting, e-posta, lisans, bakım ve içerik değişikliklerinin yıllık maliyeti nedir?</li>
      <li><strong>Gerçek örnek:</strong> Gösterilen siteler yayında mı; yapılan işin kapsamı ve kimin tarafından geliştirildiği açık mı?</li>
    </ul>
    <p>AI-ULU'nun <a href="/calismalar/">çalışmalar sayfasındaki</a> HUQAN, LEVH ve LeadScout müşteri referansı değil, kendi geliştirdiğim ürünlerdir. Bir web sitesi teklifi değerlendirirken bu ayrımı ve örnek işlerin gerçek kapsamını sorun.</p>
    <h2>Kurumsal web tasarım fiyatı nasıl belirlenir?</h2>
    ${block({ table: priceTable })}
    <p>5-8 sayfalık kurumsal site ${escapeHtml(site.corporatePriceFrom)} başlar; tek sayfalık tanıtım sitesi ${escapeHtml(site.priceFrom)}. Fiyatlara KDV dâhil değildir. Net teklif sayfa sayısı, metin ve görsel üretimi, dil seçenekleri, ürün kataloğu, form alanları ve özel entegrasyonlara göre hazırlanır. Alan adı, hosting, e-posta ve lisans gibi yenilenen üçüncü taraf ücretleri teklifte ayrı gösterilir. <a href="/web-sitesi-fiyatlari/">Web sitesi fiyatları</a> sayfası bütün başlangıç fiyatlarını ve piyasa aralıklarını; <a href="/blog/web-sitesi-fiyatini-ne-belirler/">fiyatı belirleyen kalemler</a> ise kapsam farklarını açıklar.</p>
    <p>İlk kez site yaptıranlar için hazırlık, sağlayıcı seçimi ve teklif kontrolünü <a href="/blog/web-sitesi-yaptirmak-istiyorum/">web sitesi yaptırma rehberinde</a> adım adım anlattım.</p>
    <h2>Sektöre göre kurumsal site ne göstermeli?</h2>
    <ul>
      <li><strong>Üretici ve yan sanayi:</strong> makine parkı, kapasite, belgeler ve teknik katalog. Ayrıntısı <a href="/sanayi-web-tasarim/">sanayi web tasarım</a> sayfasında.</li>
      <li><strong>Tekstil ve hazır giyim:</strong> kumaş, gramaj, ölçü ve en az sipariş adedi. Kapsam <a href="/tekstil-web-tasarim/">tekstil web tasarım</a> sayfasında.</li>
      <li><strong>Mermer ve doğal taş:</strong> yüzey, ebat ve blok bilgisi, yabancı alıcı için ikinci dil. Örnek yapı <a href="/mermer-web-tasarim/">mermer web tasarım</a> sayfasında.</li>
      <li><strong>Tarım ve gıda:</strong> hasat dönemi, paketleme ve sevkiyat. Bakınız <a href="/tarim-web-tasarim/">tarım web tasarım</a>.</li>
      <li><strong>Hekim ve klinik:</strong> uzmanlık, adres ve çalışma saati; fiyat ve kampanya yazılamaz. Kurallar <a href="/doktor-web-sitesi/">doktor web sitesi</a> sayfasında.</li>
    </ul>
    <h2>Teklif sürecini hızlandırmak için</h2>
    <ul>
      <li>Firmanızın faaliyet alanını ve hedef müşterisini yazın.</li>
      <li>İstediğiniz sayfaları veya göstermek istediğiniz ürün/hizmetleri listeleyin.</li>
      <li>Varsa mevcut sitenizi ve beğendiğiniz iki örneği paylaşın.</li>
      <li>Çok dilli içerik, katalog, teklif formu veya özel entegrasyon ihtiyacınızı belirtin.</li>
    </ul>
    <h2>Hazır tema mı, özel tasarım mı?</h2>
    <p>Hazır altyapı, standart ihtiyaçlarda daha ekonomik olabilir. Özel tasarım ise marka kimliği, içerik ve kullanıcı akışını işletmenize göre şekillendirir. Kararı görselle birlikte güncelleme kolaylığı, hız, sahiplik ve toplam maliyete bakarak verin. Sözleşmede neye bakılacağı <a href="/blog/web-sitesi-sozlesmesinde-olmasi-gerekenler/">bu yazıda</a>.</p>
    <h2>Kurumsal web sitesi nasıl yapılır?</h2>
    <ol>
      <li><strong>Görüşme:</strong> ücretsiz, görüntülü ya da telefonla. Ne sattığınızı, alıcının kim olduğunu ve mevcut sitenizi konuşuruz.</li>
      <li><strong>Sayfa listesi ve yazılı teklif:</strong> 24 saat içinde. Sayfalar adlarıyla, takvim ve ücret kalem kalem yazılır. Teklifte yazmayan iş kapsam dışıdır.</li>
      <li><strong>Metin ve tasarım:</strong> belgelerinizden ve fotoğraflarınızdan sayfaları kurarız.</li>
      <li><strong>Ara sürüm:</strong> site yapılırken canlı bağlantıdan izler, düzeltmeleri yazarsınız.</li>
      <li><strong>Yayın:</strong> formlar ve telefon görünümü denenir, site açılır. Alan adı ve dosyalar sizin adınıza.</li>
    </ol>
    <h2>Eski siteniz varsa: yenilerken neye dikkat etmeli?</h2>
    <p>Yenilemede en pahalı hata, eski adresleri silip geçmektir. Google'da bulunan sayfalar bir anda hata vermeye başlar. Teklif aldığınız herkese şu dördünü sorun:</p>
    <ul>
      <li><strong>Adresler:</strong> Değişen her sayfa, yeni karşılığına kalıcı olarak yönlendirilecek mi?</li>
      <li><strong>İş getiren sayfalar:</strong> Search Console'da tıklama alan sayfalar belirlendi mi? Bunların konusu yeni sitede kalmalı.</li>
      <li><strong>E-posta:</strong> Alan adı taşınırken kurumsal posta kayıtları korunacak mı?</li>
      <li><strong>Erişim:</strong> Alan adı ve hosting şifreleri kimde? Eski firmadaysa işe buradan başlanır.</li>
    </ul>
    <p>Yayından sonraki güncelleme ve yedek işi için <a href="/web-sitesi-bakim/">web sitesi bakımı</a> sayfasına bakabilirsiniz.</p>
    <h2>Hangi şehirlerle çalışıyoruz?</h2>
    <p>Süreç online yürür, şehir fiyatı değiştirmez. Değişen, alıcının sitede ne aradığıdır: <a href="/istanbul-web-tasarim/">İstanbul</a>, <a href="/ankara-web-tasarim/">Ankara</a>, <a href="/izmir-web-tasarim/">İzmir</a>, <a href="/antalya-web-tasarim/">Antalya</a>, <a href="/bursa-web-tasarim/">Bursa</a>, <a href="/mersin-web-tasarim/">Mersin</a> ve <a href="/gaziantep-web-tasarim/">Gaziantep</a> sayfalarında ayrı ayrı yazdık.</p>`,
});

const antalyaFaq = [
  { q: "Antalya web tasarım fiyatları ne kadar?", a: "Bizde tanıtım sitesi 5.000 ₺'den başlar. Oda ya da tur sayısı, ek dil ve rezervasyon modülü fiyatı artırır; her kalem yazılı teklifte ayrı satırda durur." },
  { q: "Sezon başlamadan ne kadar önce başlamalıyım?", a: "Sitenin kurulumu günler sürer, Google'ın yeni sayfaları tanıması ise haftalar alabilir. Bu yüzden siteyi sezonun ilk haftasında değil, kış aylarında yayına almak daha güvenlidir." },
  { q: "Otelim Booking'de var, ayrıca site gerekir mi?", a: "Gerekir. Platformlar her rezervasyondan komisyon alır. Kendi sitenizden gelen doğrudan talepte komisyon yoktur. Site, platformdaki misafirin sizi aratıp bulduğu yerdir." },
  { q: "Site birden fazla dilde olabilir mi?", a: "Evet. Türkçe yanında İngilizce, Almanca ya da Rusça sayfalar eklenebilir; her dil teklifte ayrı kalem olarak yazılır." },
  { q: "Antalya'da görüşme nasıl yapılıyor?", a: "Telefonla ya da görüntülü. Teklif yazılı gelir, ara sürümü canlı bağlantıdan izlersiniz. Süreç ve fiyat her şehirde aynıdır." },
];

const antalya = {
  slug: "antalya-web-tasarim",
  styles: ["/blog.css"],
  name: "Antalya web tasarım",
  area: { "@type": "City", name: "Antalya" },
  faq: antalyaFaq,
};
antalya.body = landingBody({
  eyebrow: "Antalya",
  bluf: "Antalya'da tanıtım sitesi 5.000 ₺'den başlar ve en fazla 3 günde yayına girer; rezervasyon talebi doğrudan WhatsApp'ınıza düşer, platform komisyonu yoktur.",
  h1: "Antalya <em>web tasarım</em>: otel, tur ve restoranlar için",
  lead: "Antalya'daki işletmelere online web sitesi. Turizm işinde site, misafirin rezervasyon platformundan çıkıp size doğrudan ulaştığı yerdir.",
  wa: "Merhaba, Antalya'daki işletmem için web sitesi yaptırmak istiyorum.",
  faq: antalyaFaq,
  prose: `<h2>Antalya'da sitenin işi ne?</h2>
    <ul>
      <li><strong>Doğrudan rezervasyon talebi:</strong> oda, tur ya da masa için WhatsApp'a düşen hazır mesaj veya talep formu. Platform komisyonu yok.</li>
      <li><strong>Yabancı misafir:</strong> İngilizce, Almanca ya da Rusça sayfa; fiyat ve iletişim her dilde aynı yerde.</li>
      <li><strong>Haritada görünmek:</strong> Google İşletme Profili ile sitedeki adres, telefon ve çalışma saatlerinin aynı olması. Ayrıntı <a href="/blog/haritada-gorunmuyor/">bu yazıda</a>.</li>
      <li><strong>Sezon dışı hazırlık:</strong> siteyi kışın kurup sezon başlamadan Google'da yerleşmesini sağlamak.</li>
    </ul>
    <h2>Otel ya da pansiyon sitesinde hangi sayfalar olur?</h2>
    <ul>
      <li><strong>Odalar:</strong> her oda tipi için kişi sayısı, yatak düzeni, manzara ve gerçek fotoğraf. Misafirin ilk açtığı sayfa genellikle budur.</li>
      <li><strong>Konum:</strong> havalimanına ve denize uzaklık, otopark, transfer seçeneği. "Merkeze yakın" yazmak yerine kaç kilometre olduğunu yazın.</li>
      <li><strong>Bilinmesi gerekenler:</strong> giriş ve çıkış saati, evcil hayvan, çocuk yatağı, iptal koşulu. Bu bilgiler açıkça yazınca aynı soruyu telefonda tekrar tekrar cevaplamazsınız.</li>
      <li><strong>Rezervasyon talebi:</strong> giriş-çıkış tarihi, kişi sayısı ve oda tipi tek mesajda gelir. Müsaitliği siz onaylarsınız.</li>
    </ul>
    <h2>İlçeye göre site değişir mi?</h2>
    <p>Değişir. Kaş ve Kalkan'da villa ile butik otel misafiri manzaraya, mahremiyete ve ulaşıma bakar. Kemer, Belek ve Side'de tur, transfer ve restoranlar otelde kalan yabancı misafire kendi dilinde ulaşmalı. Muratpaşa, Konyaaltı ve Kepez'de ise müşteri şehirde yaşar: kuaför, oto servis ya da emlak ofisi için ilçe adı, adres ve çalışma saati öne çıkar. Alanya'daki emlak ve kiralık konut işletmeleri için ayrı bir <a href="/alanya-web-tasarim/">Alanya web tasarım</a> sayfası var.</p>
    <h2>Turizm dışı işletmeler</h2>
    <p>Klinik, emlak, inşaat ve üretim firmaları için tanıtım ve katalog siteleri de yapıyorum. Firmalar için kapsam <a href="/kurumsal-web-tasarim/">kurumsal web tasarım</a> sayfasında.</p>
    <h2>Antalya web tasarım firması seçerken</h2>
    <p>Üç şeyi yazılı isteyin. Alan adı kimin adına açılacak? Her dil için kaç sayfa hazırlanacak ve çeviriyi kim yapacak? Sezon ortasında fiyat ya da fotoğraf değişince güncellemeyi kim, ne kadar sürede yapacak? Sözleşmeye girecek maddeler <a href="/blog/web-sitesi-sozlesmesinde-olmasi-gerekenler/">bu yazıda</a>, ajansla serbest çalışan arasındaki fark <a href="/blog/freelance-mi-ajans-mi/">bu yazıda</a>.</p>
    ${processHtml}
    <h2>Antalya web tasarım fiyatları</h2>
    ${block({ table: priceTable })}
    <p>Restoran, kuaför ya da küçük pansiyon tanıtım sitesiyle başlayabilir. Oda tiplerini, konumu ve koşulları ayrı ayrı anlatacak otelde kurumsal kapsam gerekir. Her ek dil ve rezervasyon modülü teklifte ayrı yazılır.</p>
    <p>Piyasa aralıkları ve yıllık giderler <a href="/web-sitesi-fiyatlari/">web sitesi fiyatları</a> sayfasında, fiyatı neyin belirlediği <a href="/blog/web-sitesi-fiyatini-ne-belirler/">bu yazıda</a>.</p>`,
});

const gaziantepFaq = [
  { q: "Gaziantep web tasarım fiyatları ne kadar?", a: "Tanıtım sitesi 5.000 ₺'den başlar. Katalogdaki ürün sayısı, İngilizce ve Arapça sayfalar ayrı kalemdir; toplamı işe başlamadan yazılı görürsünüz." },
  { q: "İhracat için İngilizce ya da Arapça site yapılır mı?", a: "Evet. Türkçe yanında İngilizce ve Arapça sayfalar eklenebilir. Arapça sayfalar sağdan sola düzenle hazırlanır. Her dil teklifte ayrı kalemdir." },
  { q: "Ürün kataloğu sitede nasıl gösterilir?", a: "Ürünler kategori ve ürün sayfaları olarak listelenir, her üründe teklif isteme düğmesi olur. Fiyat göstermek zorunlu değil." },
  { q: "Gaziantep'te görüşme nasıl yapılıyor?", a: "Telefonla ya da görüntülü. Teklif yazılı gelir, ara sürümü canlı bağlantıdan izlersiniz. Süreç ve fiyat her şehirde aynıdır." },
];

const gaziantep = {
  slug: "gaziantep-web-tasarim",
  styles: ["/blog.css"],
  name: "Gaziantep web tasarım",
  area: { "@type": "City", name: "Gaziantep" },
  faq: gaziantepFaq,
};
gaziantep.body = landingBody({
  eyebrow: "Gaziantep",
  bluf: "Gaziantep'te tanıtım sitesi 5.000 ₺'den, 5-8 sayfalık kurumsal site 15.000 ₺'den başlar. Ürün kataloğu, İngilizce ve Arapça sayfa teklifte ayrı kalem olarak yazılır; katalogda her ürünün teklif düğmesi olur.",
  h1: "Gaziantep <em>web tasarım</em>: üretici ve ihracatçılar için",
  lead: "Gaziantep'teki firmalara online web sitesi. Üretim ve ihracat yapan firmada site, yurt dışındaki alıcının sizi ilk kontrol ettiği yerdir.",
  wa: "Merhaba, Gaziantep'teki firmam için web sitesi yaptırmak istiyorum.",
  faq: gaziantepFaq,
  prose: `<h2>Gaziantep'te sitenin işi ne?</h2>
    <ul>
      <li><strong>Katalog ve teklif:</strong> tekstil, halı, gıda ya da ambalaj; ürünler kategoriyle listelenir, her üründe "teklif isteyin" düğmesi.</li>
      <li><strong>Yabancı alıcı:</strong> İngilizce ve Arapça sayfalar; üretim kapasitesi, belgeler ve iletişim her dilde.</li>
      <li><strong>Güven:</strong> fabrika fotoğrafları, sertifikalar ve referans firmalar. Alıcı numune istemeden önce bunlara bakar.</li>
      <li><strong>Yemek ve gıda işletmeleri:</strong> menü, sipariş için WhatsApp ve haritada doğru görünmek.</li>
    </ul>
    <h2>Ürün sayfasında alıcı neyi arar?</h2>
    <ul>
      <li><strong>Halı:</strong> iplik türü, tarak ve hav bilgisi, ebat seçenekleri, desen kodu. Alıcı mesajında desen kodunu yazabilmeli.</li>
      <li><strong>Gıda:</strong> gramaj, raf ömrü, koli içi adet, saklama koşulu ve belgeler. Baklava, bulgur, makarna ya da kuruyemişte ambalaj fotoğrafı da gerekir.</li>
      <li><strong>Ambalaj ve plastik:</strong> malzeme, mikron, baskı seçeneği ve en az sipariş adedi.</li>
      <li><strong>Makine ve metal:</strong> teknik tablo, çalışma videosu, yedek parça ve servis yolu. Sektörün tamamı için <a href="/sanayi-web-tasarim/">sanayi web tasarım</a> sayfasına, iplik ve kumaş için <a href="/tekstil-web-tasarim/">tekstil web tasarım</a> sayfasına bakın.</li>
    </ul>
    <h2>Arapça sayfa çeviriden ibaret değil</h2>
    <p>Arapça sağdan sola okunur. Menü, tablo, ok ve ürün kartlarının yönü de buna göre döner; telefon numarası ve ürün kodu ise soldan sağa kalır. Her dilin kendi adresi olmalı ki Google doğru sayfayı doğru ülkede gösterebilsin. WhatsApp düğmesinin hazır mesajını da o dilde kurarız. Metni sektörü bilen bir kişinin okuması şart: makine çevirisi ürün adlarında yanılabilir.</p>
    <h2>Şehir içinde müşteri arayanlar</h2>
    <p>Şahinbey ve Şehitkamil'deki lokanta, klinik, kuaför ya da servis işletmesinde iş başka yürür. Müşteri telefondan arar, haritaya bakar, sonra yazar. Adres ve telefon <a href="/blog/google-isletme-profili-nedir/">Google İşletme Profili</a> ile aynı olmalı. Haritada hiç çıkmıyorsanız nedenleri <a href="/blog/haritada-gorunmuyor/">bu yazıda</a>.</p>
    <h2>Kurumsal site mi, katalog mu?</h2>
    <p>Az ürünlü firmalarda birkaç sayfalık <a href="/kurumsal-web-tasarim/">kurumsal site</a> yeter. Yüzlerce ürün varsa katalog yapısı gerekir. Online satış yapılacaksa <a href="/blog/e-ticaret-sitesi-kurmak/">e-ticaret yazısına</a> bakın.</p>
    <h2>Gaziantep web tasarım firması seçerken</h2>
    <p>Ürün fotoğrafını kimin çekeceğini, katalog Excel'den mi yoksa tek tek mi girileceğini ve yeni ürünü sonradan kimin ekleyeceğini baştan sorun. Fiyat farkının çoğu bu üç cevaptan çıkar. Teklifleri aynı kapsama indirmek için <a href="/blog/web-tasarim-ajansi-nedir/">firma seçerken sorulacak 8 soru</a> yazısını kullanabilirsiniz.</p>
    ${processHtml}
    <h2>Gaziantep web tasarım fiyatları</h2>
    ${block({ table: priceTable })}
    <p>Üretici firma belgelerini, kapasitesini ve ürün gruplarını ayrı sayfalarda göstereceği için genellikle kurumsal siteyle başlar. Kataloğa girecek ürün sayısı, İngilizce ve Arapça sayfalar teklifte ayrı yazılır.</p>
    <p>Piyasa aralıkları ve yıllık giderler <a href="/web-sitesi-fiyatlari/">web sitesi fiyatları</a> sayfasında, fiyatı neyin belirlediği <a href="/blog/web-sitesi-fiyatini-ne-belirler/">bu yazıda</a>.</p>`,
});

// "istanbul web tasarım" 1.000/ay, rekabet MEDIUM (OpenRush, TR, Dec 2026); SERP is
// directories, "best agencies" lists and a map pack, so the page leans on district
// targeting and the map, not on claiming to be the biggest agency.
const istanbulFaq = [
  { q: "İstanbul web tasarım fiyatları ne kadar?", a: "Bizde tanıtım sitesi 5.000 ₺'den, kurumsal site 15.000 ₺'den, e-ticaret sitesi 30.000 ₺'den başlar; şehir fiyatı değiştirmez. Piyasada ajans teklifleri çok daha yukarı çıkabiliyor, aralıklar fiyat sayfasında kaynağıyla duruyor." },
  { q: "İstanbul'da görüşme nasıl yapılıyor?", a: "Görüşme ve teslim online yapılır: görüntülü görüşme, yazılı teklif ve canlı bağlantıdan izlenen ara sürüm." },
  { q: "Sitede ilçemi mi yazmalıyım, İstanbul'u mu?", a: "İkisini de. Müşteri çoğu zaman \"Kadıköy kuaför\" ya da \"Beşiktaş diş hekimi\" gibi ilçeyle arar. Hizmet verdiğiniz ilçeler sitede ve Google İşletme Profili'nde aynı biçimde yazmalı." },
  { q: "E-ticaret sitesi de yapılıyor mu?", a: "Evet, ama kapsamı tanıtım sitesinden büyüktür; süre ve fiyat ürün sayısına, ödeme ve kargo entegrasyonuna göre teklifte ayrıca yazılır. 3 günlük süre yalnızca tanıtım siteleri için geçerli." },
];

const istanbul = {
  slug: "istanbul-web-tasarim",
  name: "İstanbul web tasarım",
  area: { "@type": "City", name: "İstanbul" },
  faq: istanbulFaq,
};
istanbul.body = landingBody({
  eyebrow: "İstanbul",
  bluf: "İstanbul'da tanıtım sitesi 5.000 ₺'den başlar ve en fazla 3 günde yayına girer; ilçe adıyla arandığınızda bulunmanız için site ile Google İşletme Profili aynı adres ve telefonu gösterecek şekilde kurulur.",
  h1: "İstanbul <em>web tasarım</em>: ilçenizde bulunan site",
  lead: "İstanbul'daki işletmelere online web sitesi. Rakibin bir sokak ötede olduğu şehirde site, müşterinin sizi aradığında ilk bulduğu ve hemen ulaştığı yer olmalı.",
  wa: "Merhaba, İstanbul'daki işletmem için web sitesi yaptırmak istiyorum.",
  faq: istanbulFaq,
  prose: `<h2>İstanbul'da sitenin işi ne?</h2>
    <ul>
      <li><strong>İlçe bazlı görünmek:</strong> kuaför, klinik, tamirci, emlakçı gibi hizmet işletmeleri müşteriyi çoğu zaman kendi ilçesinden ve yakın semtlerden alır. Sitede hizmet verdiğiniz ilçeler açıkça yazar. Google İşletme Profili ile aynı adres ve telefon. Haritada neden çıkmadığınızı <a href="/blog/haritada-gorunmuyor/">bu yazıda</a>, yerel aramanın mantığını <a href="/blog/yerel-seo-nedir/">bu yazıda</a> anlattım.</li>
      <li><strong>Rekabette hız:</strong> aynı aramada onlarca firma var. Telefonda hızlı açılan, ilk ekranda ne iş yaptığınızı ve fiyat/teklif yolunu gösteren site, ziyaretçiyi geri tuşuna basmadan tutar.</li>
      <li><strong>Tek dokunuşla iletişim:</strong> WhatsApp'a hazır mesajla düşen teklif ya da randevu isteği.</li>
      <li><strong>Dizinlere bağımlı kalmamak:</strong> "İstanbul web tasarım" gibi aramalarda ilk sırada çoğu zaman dizin siteleri ve "en iyi firmalar" listeleri çıkıyor. Kendi siteniz, o listelerden gelen müşterinin sizi kontrol ettiği yer.</li>
    </ul>
    <h2>E-ticaret ve Instagram'dan satanlar</h2>
    <p>Instagram'dan satış yapan markalar için site, hesabın kapanma ya da erişim riskine karşı kendi adresinizdir. Instagram yeterli mi sorusunu <a href="/blog/instagram-varken-web-sitesi-gerekli-mi/">bu yazıda</a>, online satış için gerekenleri <a href="/blog/e-ticaret-sitesi-kurmak/">e-ticaret yazısında</a> bulabilirsiniz. Firmalar için kapsam <a href="/kurumsal-web-tasarim/">kurumsal web tasarım</a> sayfasında.</p>
    ${processHtml}
    <h2>Fiyat</h2>
    <p>Tanıtım siteleri ${escapeHtml(site.priceFrom)} başlar; e-ticaret, ek dil ve özel modüller teklifte ayrı yazılır. Fiyatı neyin belirlediği <a href="/blog/web-sitesi-fiyatini-ne-belirler/">bu yazıda</a>, ajans ve serbest çalışan farkı <a href="/blog/freelance-mi-ajans-mi/">bu yazıda</a>.</p>`,
});

// "ankara web tasarım" 2.900/ay, rekabet MEDIUM, SD 48 (OpenRush + Ubersuggest, Dec 2026);
// SERP is agency home pages, "how to choose a firm" guides, a Yandex directory and a
// map pack. Ankara's demand is trust-led professions and public-sector suppliers, so
// the page is about proving expertise and being easy to verify, not about price.
const ankaraFaq = [
  { q: "Ankara'da görüşme nasıl yapılıyor?", a: "Görüşme ve teslim online yapılır: görüntülü görüşme, yazılı teklif ve canlı bağlantıdan izlenen ara sürüm." },
  { q: "Avukat, doktor ya da danışman sitesinde neler olmalı?", a: "Uzmanlık alanları, çalışma şekli, iletişim ve randevu yolu sade ve doğrulanabilir biçimde yazılmalı. Avukat sitesinde müvekkil referansı ve iş elde etme amacıyla arama motorunda öne çıkmaya dönük anahtar kelime kullanımı yasaktır. Hekim sitesinde fiyat, kampanya ve reklam niteliğinde hasta teşekkürü yayımlanamaz. Metni bu sınırlara göre yazarım, son kontrolü baronuz ya da odanızla yaparsınız." },
  { q: "Kamuya ya da büyük firmalara tedarik yapıyoruz, site işe yarar mı?", a: "Yarar. Satın alma yapan kişi teklif öncesi firmayı arar. Faaliyet alanı, belgeler, iletişim ve yetkili bilgisi tek yerde, güncel olmalı. Kapsam büyüyorsa teklifte ayrı yazılır. 3 günlük süre yalnızca tanıtım siteleri için geçerli." },
];

const ankara = {
  slug: "ankara-web-tasarim",
  name: "Ankara web tasarım",
  area: { "@type": "City", name: "Ankara" },
  faq: ankaraFaq,
};
ankara.body = landingBody({
  eyebrow: "Ankara",
  bluf: "Ankara'da avukat, danışman, klinik ve eğitim kurumu sitesi 5.000 ₺'den başlar; uzmanlık, iletişim ve randevu yolu tek ekranda görünür, yazılı teklif 24 saat içinde gelir.",
  h1: "Ankara <em>web tasarım</em>: güven veren, sade site",
  lead: "Ankara'daki avukat, danışman, klinik, eğitim kurumu ve tedarikçiler için online web sitesi. Bu işlerde müşteri önce araştırır. Site uzmanlığınızı ve ulaşma yolunuzu net göstermeli.",
  wa: "Merhaba, Ankara'daki işletmem için web sitesi yaptırmak istiyorum.",
  faq: ankaraFaq,
  prose: `<h2>Ankara'da sitenin işi ne?</h2>
    <ul>
      <li><strong>Güven satan meslekler:</strong> hukuk, mali müşavirlik, danışmanlık ve sağlıkta karar veren kişi, aramadan önce bakar. Site; uzmanlık alanlarını, çalışma şeklini ve randevu yolunu abartısız yazmalı. Hekimler için kurallar <a href="/doktor-web-sitesi/">doktor web sitesi</a> sayfasında. Sektöre göre site tarzlarını <a href="/sablonlar/">örnek tasarımlarda</a> görebilirsiniz.</li>
      <li><strong>Eğitim ve kurslar:</strong> program, tarih, yer ve kayıt yolu tek bakışta bulunmalı; kayıt talebi WhatsApp ya da formla gelmeli.</li>
      <li><strong>Kamu ve büyük firma tedarikçileri:</strong> satın alma yapan kişi teklif öncesi firmayı arar. Faaliyet alanı, belgeler ve yetkili iletişimi güncel ve tek yerde olmalı. Firma ölçeği için <a href="/kurumsal-web-tasarim/">kurumsal web tasarım</a> sayfasına bakın.</li>
      <li><strong>İlçe ve harita görünürlüğü:</strong> Çankaya, Keçiören, Yenimahalle gibi ilçelerden gelen yerel aramalarda haritadaki kaydınız siteyle aynı adres ve telefonu göstermeli. Ayrıntılar <a href="/blog/google-isletme-profili-nedir/">işletme profili</a> ve <a href="/blog/haritada-gorunmuyor/">haritada görünmeme</a> yazılarında.</li>
    </ul>
    <h2>"Ankara web tasarım firması" seçerken</h2>
    <p>Aramada karşınıza çok sayıda ajans çıkar. Teklifte kapsamın, sürenin ve sahipliğin yazılı olmasına bakın; alan adı ve dosyalar sizin adınıza kaydedilmeli. Ajans mı serbest çalışan mı sorusunu <a href="/blog/freelance-mi-ajans-mi/">bu yazıda</a>, sözleşmede bulunması gerekenleri <a href="/blog/web-sitesi-sozlesmesinde-olmasi-gerekenler/">bu yazıda</a> anlattım.</p>
    ${processHtml}
    <h2>Fiyat</h2>
    <p>Tanıtım siteleri ${escapeHtml(site.priceFrom)} başlar; ek dil, özel modül ve büyük kapsam teklifte ayrı yazılır. Fiyatı neyin belirlediği <a href="/blog/web-sitesi-fiyatini-ne-belirler/">bu yazıda</a>, piyasa aralıkları <a href="/web-sitesi-fiyatlari/">fiyat sayfasında</a>.</p>`,
});

// "izmir web tasarım" 1.900/ay, rekabet MEDIUM, CPC $2,59 (OpenRush, TR, Dec 2026; US SD 16).
// SERP: directories (compatlas, yelp, firma rehberi), a Facebook page and local agency
// home pages; map pack and ads. İzmir's demand is exporters, industrial-zone suppliers
// and coastal tourism, so the page is about export catalogs and seasonal booking.
const izmirFaq = [
  { q: "İzmir web tasarım fiyatları ne kadar?", a: "Tanıtım sitesi 5.000 ₺'den başlar. İngilizce sayfa, ürün kataloğu ya da rezervasyon modülü eklenince tutar değişir; hepsi yazılı teklifte ayrı ayrı görünür." },
  { q: "İzmir'de görüşme nasıl yapılıyor?", a: "Görüşme ve teslim online yapılır: görüntülü görüşme, yazılı teklif ve canlı bağlantıdan izlenen ara sürüm." },
  { q: "İhracat yapıyoruz, site İngilizce de olur mu?", a: "Evet. Türkçe yanında İngilizce ve gerekirse başka diller eklenebilir. Her dil teklifte ayrı kalem olarak yazılır. Ürün ve firma bilgisi her dilde aynı düzende durur." },
  { q: "Katalog sitesi de 3 günde biter mi?", a: "Hayır. 3 günlük süre yalnızca tanıtım siteleri için geçerli. Çok ürünlü katalog, çok dilli yapı ya da e-ticaret için süre teklifte ayrıca yazılır." },
];

const izmir = {
  slug: "izmir-web-tasarim",
  styles: ["/blog.css"],
  name: "İzmir web tasarım",
  area: { "@type": "City", name: "İzmir" },
  faq: izmirFaq,
};
izmir.body = landingBody({
  eyebrow: "İzmir",
  bluf: "İzmir'de tanıtım sitesi 5.000 ₺'den başlar; ihracatçı firma için İngilizce sayfa ve teklif formu, turizm işletmesi için doğrudan rezervasyon talebi eklenir. Ek diller teklifte ayrı kalemdir.",
  h1: "İzmir <em>web tasarım</em>: ihracatçı, üretici ve turizm işletmeleri için",
  lead: "İzmir'deki firmalara online web sitesi. Liman ve sanayi şehrinde site, yabancı alıcının ve tedarik zincirindeki firmanın sizi ilk kontrol ettiği yer; sahil ilçelerinde ise misafirin doğrudan size ulaştığı yer.",
  wa: "Merhaba, İzmir'deki firmam için web sitesi yaptırmak istiyorum.",
  faq: izmirFaq,
  prose: `<h2>İzmir'de sitenin işi ne?</h2>
    <ul>
      <li><strong>İhracat ve yabancı alıcı:</strong> zeytinyağı, kuru meyve, gıda, tekstil ya da makine; yurt dışındaki alıcı numune istemeden önce siteye bakar. Ürün grupları, üretim kapasitesi, belgeler ve teklif isteme yolu İngilizce sayfada da aynı yerde olmalı.</li>
      <li><strong>Organize sanayi ve yan sanayi tedarikçileri:</strong> Çiğli, Kemalpaşa ya da serbest bölgedeki firmalara parça veya hizmet veren işletmede satın almacı önce firmayı arar. Faaliyet alanı, makine parkı, belgeler ve yetkili iletişimi güncel olmalı. Firma ölçeği için <a href="/kurumsal-web-tasarim/">kurumsal web tasarım</a> sayfasına bakın. Sanayi sektörünün tamamı için <a href="/sanayi-web-tasarim/">sanayi web tasarım</a> sayfası.</li>
      <li><strong>Sahil turizmi:</strong> Çeşme, Urla, Seferihisar ya da Foça'daki butik otel, pansiyon ve restoranlar için doğrudan rezervasyon talebi WhatsApp'a düşmeli; sezon başlamadan site yayında ve haritada doğru görünmeli. Haritada çıkmama nedenleri <a href="/blog/haritada-gorunmuyor/">bu yazıda</a>.</li>
      <li><strong>Şehir içi hizmet işletmeleri:</strong> Bornova, Karşıyaka, Buca gibi ilçelerden gelen yerel aramalarda sitedeki adres ve telefon, <a href="/blog/google-isletme-profili-nedir/">Google İşletme Profili</a> ile aynı olmalı.</li>
    </ul>
    <h2>İki örnek sayfa planı</h2>
    <p><strong>Zeytinyağı ya da kuru meyve ihracatçısı:</strong> ana sayfa, ürün grupları, üretim ve depolama, belgeler, teklif isteme. Ürün sayfasında ambalaj seçeneği, koli ve palet bilgisi, hasat yılı bulunur. Aynı beş sayfa İngilizce olarak da kurulur.</p>
    <p><strong>Çeşme ya da Foça'da butik otel:</strong> odalar, konum, kahvaltı ve olanaklar, sık sorulanlar, rezervasyon talebi. Misafir tarih ve kişi sayısını seçer, hazır mesaj WhatsApp'ınıza düşer.</p>
    <p>Planı işinize göre birlikte kısaltır ya da genişletiriz. Boş kalacak sayfayı baştan açmayız.</p>
    <h2>Katalog mu, tanıtım sitesi mi, e-ticaret mi?</h2>
    <p>Az ürünlü firmada birkaç sayfalık tanıtım sitesi yeter. Ürün sayısı büyüdükçe kategori ve ürün sayfalarıyla katalog yapısı gerekir; her üründe teklif isteme düğmesi olur, fiyat göstermek zorunlu değildir. Online satış yapılacaksa gerekenler <a href="/blog/e-ticaret-sitesi-kurmak/">e-ticaret yazısında</a>.</p>
    <h2>İzmir web tasarım firması ararken</h2>
    <p>Aramada ajansların yanında rehber siteleri ve ilan platformları da çıkıyor. Hangisinden gelirse gelsin, teklifte sayfa adları, teslim tarihi ve alan adının kimin adına açılacağı yazmalı. Gösterilen örneklerin hâlâ yayında olup olmadığına telefonunuzdan bakın. Sorulacak diğer sorular <a href="/blog/web-tasarim-ajansi-nedir/">bu yazıda</a>, sözleşme maddeleri <a href="/blog/web-sitesi-sozlesmesinde-olmasi-gerekenler/">bu yazıda</a>.</p>
    ${processHtml}
    <h2>İzmir web tasarım fiyatları</h2>
    ${block({ table: priceTable })}
    <p>İhracatçı firma çoğunlukla kurumsal siteden başlar: ürün grupları, belgeler ve üretim ayrı sayfa ister. Butik otel ya da şehir içi hizmet işletmesine tanıtım sitesi yetebilir. İngilizce sayfalar, ürün kataloğu ve rezervasyon modülü teklifte ayrı kalemdir.</p>
    <p>Piyasa aralıkları ve yıllık giderler <a href="/web-sitesi-fiyatlari/">web sitesi fiyatları</a> sayfasında, fiyatı neyin belirlediği <a href="/blog/web-sitesi-fiyatini-ne-belirler/">bu yazıda</a>.</p>`,
});

// "mersin web tasarım" 1.600/ay, rekabet MEDIUM, CPC $3,50 (OpenRush, TR, Dec 2026; US SD 18).
// SERP: local agency home pages, Facebook pages and directories (yelp, firmaekle, armut);
// map pack present. Mersin's demand is port/free-zone logistics, citrus and greenhouse
// producers in the districts, and coastal tourism, so the page covers those.
const mersinFaq = [
  { q: "Mersin web tasarım fiyatları ne kadar?", a: "Başlangıç 5.000 ₺, bu tutar tanıtım sitesi içindir. Yabancı dil, ürün kataloğu ve özel formlar kapsamı büyütür; kesin rakam ücretsiz görüşmeden sonra yazılı gelir." },
  { q: "Mersin'de görüşme nasıl yapılıyor?", a: "Görüşme ve teslim online yapılır: görüntülü görüşme, yazılı teklif ve canlı bağlantıdan izlenen ara sürüm." },
  { q: "Lojistik ya da gümrük firmasıyız, hangi sayfalar gerekir?", a: "Hizmet türleri, çalışılan hatlar, belgeler ve teklif isteme formu yeterli bir başlangıçtır. Yabancı müşteri varsa İngilizce sayfa eklenir. Her dil teklifte ayrı kalem olarak yazılır." },
  { q: "Tanıtım sitesi 3 günde biter mi?", a: "Evet, yalnızca tanıtım siteleri için. Çok dilli yapı, ürün kataloğu ya da e-ticaret için süre teklifte ayrıca yazılır." },
];

const mersin = {
  slug: "mersin-web-tasarim",
  styles: ["/blog.css"],
  name: "Mersin web tasarım",
  area: { "@type": "City", name: "Mersin" },
  faq: mersinFaq,
};
mersin.body = landingBody({
  eyebrow: "Mersin",
  bluf: "Mersin'de hizmet firması için tanıtım sitesi 5.000 ₺'den başlar; lojistik ve üretici firmada hizmet türleri, belgeler ve teklif formu tek sayfada toplanır. Çok dilli yapı ve katalog teklifte ayrı kalemdir.",
  h1: "Mersin <em>web tasarım</em>: lojistik, tarım ve turizm işletmeleri için",
  lead: "Mersin'deki firmalara online web sitesi. Liman ve serbest bölge şehrinde müşteri sizi önce Google'da arar; ilçelerdeki üretici ve sahil işletmeleri için de site, telefonu çaldıran ilk yer.",
  wa: "Merhaba, Mersin'deki firmam için web sitesi yaptırmak istiyorum.",
  faq: mersinFaq,
  prose: `<h2>Mersin'de sitenin işi ne?</h2>
    <ul>
      <li><strong>Liman, lojistik ve gümrük hizmetleri:</strong> nakliye, depolama, gümrük müşavirliği ve forwarding firmalarında müşteri teklif istemeden önce firmanın hangi hatlarda ve hangi belgelerle çalıştığına bakar. Hizmet türleri, çalışılan yönler ve yetkili iletişimi tek sayfada okunmalı. Firma ölçeği için <a href="/kurumsal-web-tasarim/">kurumsal web tasarım</a> sayfasına bakın.</li>
      <li><strong>Serbest bölge ve ihracatçı firmalar:</strong> yurt dışı alıcıya dönük ürün grupları, kapasite ve belgeler İngilizce sayfada da aynı düzende durmalı; her ürüne teklif isteme düğmesi konur, fiyat göstermek zorunlu değildir.</li>
      <li><strong>İlçelerdeki üreticiler:</strong> Erdemli, Silifke ya da Anamur gibi ilçelerde sera, narenciye ve muz üretenler için ürün listesi, sevkiyat bilgisi ve doğrudan sipariş ya da toptan teklif yolu yeterlidir. Haritada kayıt doğruysa yöre aramalarında da görünürsünüz. Haritada çıkmama nedenleri <a href="/blog/haritada-gorunmuyor/">bu yazıda</a>.</li>
      <li><strong>Sahil turizmi ve şehir içi hizmetler:</strong> Kızkalesi, Erdemli ya da merkez ilçelerdeki pansiyon, restoran ve klinik gibi işletmelerde sitedeki adres ve telefon <a href="/blog/google-isletme-profili-nedir/">Google İşletme Profili</a> ile aynı olmalı. Rezervasyon ya da randevu talebi WhatsApp'a düşmeli.</li>
    </ul>
    <h2>Lojistik firmasında teklif formu ne sormalı?</h2>
    <p>"Adınız, mesajınız" formu nakliyede işe yaramaz; fiyat verebilmek için yine telefon açarsınız. Form şunları sorarsa ilk cevapta rakam konuşabilirsiniz:</p>
    <ul>
      <li>Yükleme ve varış noktası</li>
      <li>Yükün cinsi, ağırlığı ve hacmi; konteyner mi, parsiyel mi?</li>
      <li>Hazır olma tarihi</li>
      <li>Gümrükleme ya da depolama da isteniyor mu?</li>
    </ul>
    <p>Aynı mantık narenciye ve sebze alıcısı için de geçerli: ürün, miktar, kasa tipi ve teslim yeri. Tarım tarafının ayrıntısı <a href="/tarim-web-tasarim/">tarım web tasarım</a> sayfasında.</p>
    <h2>Tanıtım sitesi mi, katalog mu, e-ticaret mi?</h2>
    <p>Hizmet firmasında birkaç sayfalık tanıtım sitesi yeter. Ürün sayısı büyüdükçe kategori ve ürün sayfalarıyla katalog yapısı gerekir. Online satış yapılacaksa gerekenler <a href="/blog/e-ticaret-sitesi-kurmak/">e-ticaret yazısında</a>.</p>
    <h2>Mersin web tasarım firması seçmeden önce</h2>
    <p>Örnek işleri telefondan açın, hızına bakın. Sitenin panelini, alan adını ve e-posta hesabını kimin yöneteceğini sorun. İngilizce sayfa istiyorsanız çevirinin fiyata girip girmediğini yazdırın. Teklifleri yan yana koyarken <a href="/blog/web-tasarim-ajansi-nedir/">firma seçme rehberi</a> işinizi kolaylaştırır.</p>
    ${processHtml}
    <h2>Mersin web tasarım fiyatları</h2>
    ${block({ table: priceTable })}
    <p>Tek hizmet veren nakliye ya da gümrük firmasına tanıtım sitesi yeter. Depolama, taşıma ve gümrüklemeyi ayrı ayrı anlatacaksanız kurumsal site gerekir. Ayrıntılı teklif formu, ek dil ve ürün kataloğu teklifte ayrı kalemdir.</p>
    <p>Piyasa aralıkları ve yıllık giderler <a href="/web-sitesi-fiyatlari/">web sitesi fiyatları</a> sayfasında, fiyatı neyin belirlediği <a href="/blog/web-sitesi-fiyatini-ne-belirler/">bu yazıda</a>.</p>`,
});

// Each city page below is written for that city's own economy; the shared
// process block and the price paragraph are the only repeated parts. A city
// added by copying another page and swapping the name would be a doorway page.
const alanyaFaq = [
  { q: "Alanya web tasarım fiyatları ne kadar?", a: "Tek dilli tanıtım sitesi 5.000 ₺'den başlar. Rusça, Almanca ya da İngilizce sayfalar ile ilan paneli ayrı fiyatlanır ve teklifte tek tek yazılır." },
  { q: "Alanya'da görüşme nasıl yapılıyor?", a: "Görüşme ve teslim online yapılır: görüntülü görüşme, yazılı teklif ve canlı bağlantıdan izlenen ara sürüm." },
  { q: "Rusça, Almanca ve İngilizce sayfa eklenebilir mi?", a: "Evet. Her dil ayrı sayfa adresiyle kurulur ve teklifte ayrı kalem olarak yazılır. Metnin çevirisini kimin yapacağı da teklifte belirtilir." },
  { q: "Emlak ilanlarını kendim güncelleyebilir miyim?", a: "İlan sık değişiyorsa yönetim paneli gerekir. Bu, tanıtım sitesinden büyük bir iştir; süresi ve bedeli teklifte ayrıca yazılır." },
];

const alanya = {
  slug: "alanya-web-tasarim",
  name: "Alanya web tasarım",
  area: { "@type": "City", name: "Alanya" },
  faq: alanyaFaq,
};
alanya.body = landingBody({
  eyebrow: "Alanya",
  bluf: "Alanya'da emlak ve tur işletmesi için site 5.000 ₺'den başlar; ilan ya da tur sayfası misafirin kendi dilinde açılır ve soru sorma düğmesi doğrudan WhatsApp'ınıza bağlanır.",
  h1: "Alanya <em>web tasarım</em>: emlak, villa ve tur işletmeleri için",
  lead: "Alanya'daki işletmelere online web sitesi. Müşterinin bir kısmı yurt dışından, kendi dilinde arar; site ilanı, evi ya da turu o dilde gösterip sizi doğrudan WhatsApp'a bağlamalı.",
  wa: "Merhaba, Alanya'daki işletmem için web sitesi yaptırmak istiyorum.",
  faq: alanyaFaq,
  prose: `<h2>Alanya'da sitenin işi ne?</h2>
    <ul>
      <li><strong>Emlak ofisleri:</strong> yabancı alıcı ilanı uzaktan inceler. Her ilanda mahalle (Mahmutlar, Oba, Kestel gibi), metrekare, oda sayısı, denize uzaklık ve fotoğraf aynı sırayla durmalı; soru sorma düğmesi ilanın adını mesaja hazır yazmalı.</li>
      <li><strong>Kiralık villa ve apart:</strong> müsaitlik sorusu, kişi sayısı ve tarih tek mesajda gelmeli. Konutu 100 gün veya daha kısa süreyle turistlere kiralıyorsanız 7464 sayılı Kanun izin belgesi ister. Belge bilgisini sayfada göstermek güven verir.</li>
      <li><strong>Tur, tekne ve transfer:</strong> güzergâh, kalkış saati, fiyata dâhil olanlar ve buluşma noktası telefonda okunacak kadar kısa yazılmalı. Misafir çoğu zaman Alanya'dayken, aynı gün karar verir.</li>
      <li><strong>Yerleşik yabancılara hizmet:</strong> klinik, güzellik, tadilat ve danışmanlık işletmelerinde konuşulan diller açıkça yazılmalı; adres ve telefon <a href="/blog/google-isletme-profili-nedir/">Google İşletme Profili</a> ile aynı olmalı. Haritada çıkmama nedenleri <a href="/blog/haritada-gorunmuyor/">bu yazıda</a>.</li>
    </ul>
    <h2>Dört dil gerekir mi?</h2>
    <p>Çoğu işletmede hayır. Son bir yılda size en çok hangi dilde yazıldığına bakın, önce o dili ekleyin. Yarım çevrilmiş dört dil, eksiksiz iki dilden daha az güven verir. Cevap veremeyeceğiniz dilde sayfa açmak da sorun çıkarır: müşteri Rusça yazar, siz karşılık veremezsiniz.</p>
    <h2>İlan sitesi ve sosyal medya yeterli mi?</h2>
    <p>Portal ilanı ve Instagram müşteri getirir ama sayfanın düzeni, dili ve iletişim yolu sizin elinizde değildir. Kendi sitenizde alan adı sizindir. Ayrıntılı karşılaştırma <a href="/blog/instagram-varken-web-sitesi-gerekli-mi/">bu yazıda</a>. Otel, pansiyon ve restoranlar için kapsam <a href="/antalya-web-tasarim/">Antalya web tasarım</a> sayfasında.</p>
    ${processHtml}
    <h2>Fiyat</h2>
    <p>Tanıtım siteleri ${escapeHtml(site.priceFrom)} başlar; ek diller, ilan paneli ve rezervasyon modülü teklifte ayrı yazılır. Fiyatı neyin belirlediği <a href="/blog/web-sitesi-fiyatini-ne-belirler/">bu yazıda</a>, piyasa aralıkları <a href="/web-sitesi-fiyatlari/">fiyat sayfasında</a>.</p>`,
});

const kayseriFaq = [
  { q: "Kayseri web tasarım fiyatları ne kadar?", a: "Başlangıç 5.000 ₺. Mobilya kataloğunda model ve kumaş sayısı arttıkça iş büyür; ürün listenizi gönderirseniz teklif daha isabetli çıkar." },
  { q: "Kayseri'de görüşme nasıl yapılıyor?", a: "Görüşme ve teslim online: görüntülü görüşme, yazılı teklif, canlı bağlantıdan izlenen ara sürüm." },
  { q: "Mobilya kataloğunda kaç ürün gösterilebilir?", a: "Ürün sayısında sert bir sınır yok. Sınırı katalog yapısı belirler. 30 ürüne kadar tek sayfada kategori blokları yeter, yüzlerce üründe kategori ve ürün sayfaları gerekir. Fiyat göstermek zorunlu değil, her ürüne teklif düğmesi konabilir." },
  { q: "Bayi listemizi sitede yayınlayabilir miyiz?", a: "Evet. İl bazlı bayi listesi, bayiye özel iletişim ve \"bayimiz olun\" formu eklenebilir. Bayi verisi sizden gelir. Olmayan bayi adı siteye yazılmaz." },
];

const kayseri = {
  slug: "kayseri-web-tasarim",
  name: "Kayseri web tasarım",
  area: { "@type": "City", name: "Kayseri" },
  faq: kayseriFaq,
};
kayseri.body = landingBody({
  eyebrow: "Kayseri",
  bluf: "Kayseri'de tanıtım sitesi 5.000 ₺'den başlar ve en fazla 3 günde yayına girer. Mobilya ve gıda üreticisinin ürün kataloğu teklifte ayrı yazılır; ürün grubu, ölçü ve teklif yolu tek adreste durur.",
  h1: "Kayseri <em>web tasarım</em>: mobilya, gıda ve üretim katalogları",
  lead: "Kayseri'deki firmalara online web sitesi. Mobilya ve gıdada alıcı ürünü görmeden karar vermiyor; site, kataloğun ve firma bilgisinin tek adreste durduğu yer.",
  wa: "Merhaba, Kayseri'deki firmam için web sitesi yaptırmak istiyorum.",
  faq: kayseriFaq,
  prose: `<h2>Kayseri'de sitenin işi ne?</h2>
    <ul>
      <li><strong>Mobilya üreticileri:</strong> koltuk, yatak odası ve ofis mobilyasında alıcı önce modele, ölçüye ve kumaş seçeneğine bakıyor. Kategori ve ürün sayfaları, her üründe teklif isteme düğmesi ve yüksek kaliteli ürün fotoğrafı gerekir. Fiyat göstermek zorunlu değil.</li>
      <li><strong>Gıda üreticileri:</strong> pastırma, sucuk ve şekerleme üreten firmada ürün gramajı, saklama koşulu, belge ve toptan teklif yolu okunmalı. Yurt dışına satış varsa İngilizce ve Arapça sayfa.</li>
      <li><strong>Organize sanayi tedarikçileri:</strong> makine parkı, üretim kapasitesi, sertifika ve yetkili iletişim tek yerde. Satın almacı teklif istemeden önce firmayı arıyor. Kapsam büyükse <a href="/kurumsal-web-tasarim/">kurumsal web tasarım</a> sayfasına bakın.</li>
      <li><strong>Erciyes ve şehir içi hizmetler:</strong> kayak sezonu için konaklama ve tur talebi, şehir içinde ise kuaför, klinik ve oto servis gibi işletmelerde haritadaki kaydın siteyle aynı adres ve telefonu göstermesi. Ayrıntı <a href="/blog/google-isletme-profili-nedir/">işletme profili yazısında</a>.</li>
    </ul>
    <h2>Katalog mu, kurumsal site mi?</h2>
    <p>Az ürünlü firmada birkaç sayfalık tanıtım sitesi yeter. Ürün sayısı arttıkça kategori ve ürün sayfaları gerekir. Online satış yapılacaksa <a href="/blog/e-ticaret-sitesi-kurmak/">e-ticaret yazısına</a> bakın. Sektöre göre tasarım örnekleri <a href="/sablonlar/">şablonlar sayfasında</a>.</p>
    ${processHtml}
    <h2>Fiyat</h2>
    <p>Tanıtım siteleri ${escapeHtml(site.priceFrom)} başlar; katalog büyüklüğü ve ek diller teklifte ayrı yazılır. Fiyatı neyin belirlediği <a href="/blog/web-sitesi-fiyatini-ne-belirler/">bu yazıda</a>, piyasa aralıkları <a href="/web-sitesi-fiyatlari/">fiyat sayfasında</a>.</p>`,
});

const bursaFaq = [
  { q: "Bursa web tasarım fiyatları ne kadar?", a: "Tanıtım sitesi 5.000 ₺'den başlar. Makine parkı ve parça listesi olan tedarikçi sitesinde fiyatı sayfa sayısı, yabancı dil ve katalog belirler." },
  { q: "Bursa'da görüşme nasıl yapılıyor?", a: "Görüşme ve teslim online yürüyor; yazılı teklif 24 saat içinde gelir, site canlı bağlantıdan izlenir." },
  { q: "Tedarikçi firmayız, sitede ne göstermeliyiz?", a: "Faaliyet alanı, üretim kapasitesi, makine parkı, sertifikalar ve yetkili iletişim. Satın almacı fiyat sormadan önce bunları arıyor. İngilizce sayfa yurt dışı müşteri için aynı düzende olmalı." },
  { q: "Tekstil ürünleri için katalog mu, e-ticaret mi?", a: "Toptan satıyorsanız katalog ve teklif formu yeterli, fiyat göstermek zorunda değilsiniz. Perakende satış hedefliyorsanız ürün, sepet, ödeme ve kargo gerekir; süre ve fiyat teklifte ayrı yazılır." },
];

const bursa = {
  slug: "bursa-web-tasarim",
  name: "Bursa web tasarım",
  area: { "@type": "City", name: "Bursa" },
  faq: bursaFaq,
};
bursa.body = landingBody({
  eyebrow: "Bursa",
  bluf: "Bursa'da otomotiv yan sanayi ve tekstil firması için site 5.000 ₺'den başlar; belge, kapasite ve ürün bilgisi alıcının tek bakışta doğrulayacağı biçimde toplanır.",
  h1: "Bursa <em>web tasarım</em>: otomotiv tedarikçisi ve tekstil siteleri",
  lead: "Bursa'daki firmalara online web sitesi. Otomotiv yan sanayi ve tekstilde alıcı firmayı önce siteden doğruluyor; site belge, kapasite ve ürünü tek yerde göstermeli.",
  wa: "Merhaba, Bursa'daki firmam için web sitesi yaptırmak istiyorum.",
  faq: bursaFaq,
  prose: `<h2>Bursa'da sitenin işi ne?</h2>
    <ul>
      <li><strong>Otomotiv yan sanayi:</strong> kalıp, plastik, metal ve kablo üreten firmada satın almacı teklif istemeden önce kapasiteye, makine parkına ve kalite belgelerine bakıyor. IATF/ISO gibi belgeler, üretim adedi ve yetkili iletişim tek sayfada okunmalı. Kapsam büyükse <a href="/kurumsal-web-tasarim/">kurumsal web tasarım</a> sayfasına bakın. Sanayi ve yan sanayi sektörünün tamamı için <a href="/sanayi-web-tasarim/">sanayi web tasarım</a> sayfası.</li>
      <li><strong>Tekstil ve havlu:</strong> toptan satışta katalog ve teklif formu yeterli; ürünün kumaşı, gramajı ve ölçüsü yazılmalı. Yurt dışı alıcı için İngilizce sayfa aynı düzende durur. Perakende satılacaksa <a href="/blog/e-ticaret-sitesi-kurmak/">e-ticaret yapısı</a> gerekir. Sektörün tamamı için <a href="/tekstil-web-tasarim/">tekstil web tasarım</a> sayfasına bakın.</li>
      <li><strong>Uludağ ve İznik:</strong> kayak sezonunda konaklama ve tur talebi, İznik'te günübirlik ziyaretçi için yol ve saat bilgisi. Rezervasyon talebi WhatsApp'a düşmeli.</li>
      <li><strong>Şehir içi hizmetler:</strong> Nilüfer, Osmangazi, Yıldırım ilçelerinden gelen aramalarda sitedeki adres ve telefon <a href="/blog/google-isletme-profili-nedir/">Google İşletme Profili</a> ile aynı olmalı. Haritada çıkmama nedenleri <a href="/blog/haritada-gorunmuyor/">bu yazıda</a>.</li>
    </ul>
    <h2>"Bursa web tasarım" ararken nelere bakın?</h2>
    <p>Teklifte kapsamın, sürenin ve sahipliğin yazılı olmasına bakın: alan adı ve dosyalar sizin adınıza kaydedilmeli. Ajans mı serbest çalışan mı sorusunu <a href="/blog/freelance-mi-ajans-mi/">bu yazıda</a>, sözleşmede bulunması gerekenleri <a href="/blog/web-sitesi-sozlesmesinde-olmasi-gerekenler/">bu yazıda</a> anlattım.</p>
    ${processHtml}
    <h2>Fiyat</h2>
    <p>Tanıtım siteleri ${escapeHtml(site.priceFrom)} başlar; çok dilli yapı, katalog büyüklüğü ve özel modüller teklifte ayrı yazılır. Fiyatı neyin belirlediği <a href="/blog/web-sitesi-fiyatini-ne-belirler/">bu yazıda</a>.</p>`,
});

const adanaFaq = [
  { q: "Adana'da görüşme nasıl yapılıyor?", a: "Görüşme ve teslim online yapılıyor: görüntülü görüşme, yazılı teklif ve canlı bağlantı." },
  { q: "Tarım ürünü satıyoruz, site nasıl kurulur?", a: "Ürün grubu, hasat dönemi, paketleme ve sevkiyat bilgisi öne çıkar; alıcı numune istemeden önce bunları okur. Toptan teklif formu ve WhatsApp yeterli olur, fiyat göstermek zorunda değilsiniz." },
  { q: "Yabancı alıcı için hangi dil gerekir?", a: "İhracat yapılan ülkeye göre İngilizce, Arapça ya da Rusça eklenebilir. Çeviriyi siz verirseniz maliyet düşer. Her dil teklifte ayrı kalem olarak yazılır." },
];

const adana = {
  slug: "adana-web-tasarim",
  name: "Adana web tasarım",
  area: { "@type": "City", name: "Adana" },
  faq: adanaFaq,
};
adana.body = landingBody({
  eyebrow: "Adana",
  bluf: "Adana'da tarım ve gıda ihracatçısı için site 5.000 ₺'den başlar; ürün grubu ve sevkiyat bilgisi net yazılır, teklif talebi doğrudan size düşer. İngilizce sayfa ayrı kalemdir.",
  h1: "Adana <em>web tasarım</em>: tarım, gıda ve tekstil firmaları için",
  lead: "Adana'daki firmalara online web sitesi. Çukurova'da alıcı ürünü ve üreticiyi önce internetten kontrol ediyor; site, ürün grubunu ve sevkiyat bilgisini net göstermeli.",
  wa: "Merhaba, Adana'daki firmam için web sitesi yaptırmak istiyorum.",
  faq: adanaFaq,
  prose: `<h2>Adana'da sitenin işi ne?</h2>
    <ul>
      <li><strong>Tarım ve tarım ürünleri:</strong> pamuk, narenciye, mısır ve sebze üreticisi ya da tüccarı için ürün grubu, hasat dönemi, paketleme ve sevkiyat bilgisi öne çıkar. Toptan alıcı numune istemeden önce bunları okuyor. Teklif formu ve WhatsApp yeterli.</li>
      <li><strong>Gıda işletmeleri:</strong> üretim, soğuk zincir ve belge bilgisi. Yurt dışına satış varsa İngilizce ve Arapça sayfa. Menü ve şube bilgisi restoranlar için.</li>
      <li><strong>Tekstil ve makine:</strong> ürün kataloğu ve teklif düğmesi. Fiyat göstermek zorunlu değil, ürün ölçüsü ve kapasite yazılmalı. Tekstil sektörü için <a href="/tekstil-web-tasarim/">tekstil web tasarım</a> sayfasına bakın. Kapsam büyükse <a href="/kurumsal-web-tasarim/">kurumsal web tasarım</a> sayfasına bakın.</li>
      <li><strong>Şehir içi hizmetler:</strong> Seyhan, Yüreğir, Çukurova ve Sarıçam ilçelerinden gelen aramalarda adres ve telefon <a href="/blog/google-isletme-profili-nedir/">Google İşletme Profili</a> ile aynı olmalı. Haritada çıkmama nedenleri <a href="/blog/haritada-gorunmuyor/">bu yazıda</a>.</li>
    </ul>
    <h2>Tarımda site ne kazandırır?</h2>
    <p>Ürünü ve üreticiyi arayan alıcı çoğu zaman ilk kez sizi duyuyor. Bu yüzden site bir doğrulama aracı: kim olduğunuz, ne ürettiğiniz, hangi dönemde sevk ettiğiniz ve nasıl ulaşılacağı tek sayfada net olmalı. Ürün sayısı arttıkça katalog yapısı gerekir. Tarım sektörünün tamamı için <a href="/tarim-web-tasarim/">tarım web tasarım</a> sayfasına bakın. Online satış düşünüyorsanız <a href="/blog/e-ticaret-sitesi-kurmak/">e-ticaret yazısına</a> bakın.</p>
    ${processHtml}
    <h2>Fiyat</h2>
    <p>Tanıtım siteleri ${escapeHtml(site.priceFrom)} başlar; ek diller ve katalog büyüklüğü teklifte ayrı yazılır. Fiyatı neyin belirlediği <a href="/blog/web-sitesi-fiyatini-ne-belirler/">bu yazıda</a>, piyasa aralıkları <a href="/web-sitesi-fiyatlari/">fiyat sayfasında</a>.</p>`,
});

const konyaFaq = [
  { q: "Konya'da görüşme nasıl yapılıyor?", a: "Görüşme ve teslim online: görüntülü görüşme, yazılı teklif, canlı bağlantıdan izlenen ara sürüm." },
  { q: "Makine kataloğunda teknik özellikler nasıl gösterilir?", a: "Her makine için ayrı sayfa açılır: kapasite, güç, ölçü, kullanım alanı ve isteğe bağlı aksesuar tablo hâlinde yazılır. Teknik çizim ve video eklenebilir. Alıcı karşılaştırma yapabilsin diye ölçüler aynı düzende durur." },
  { q: "Yurt dışı bayi arıyoruz, site işe yarar mı?", a: "Yarar. İngilizce katalog, yetkili bölge listesi ve bayi başvuru formu yurt dışından gelen talebi toplar. Başvurular e-postanıza düşer, verdiğiniz bilgi dışında bir şey yayınlanmaz." },
];

const konya = {
  slug: "konya-web-tasarim",
  name: "Konya web tasarım",
  area: { "@type": "City", name: "Konya" },
  faq: konyaFaq,
};
konya.body = landingBody({
  eyebrow: "Konya",
  bluf: "Konya'da tanıtım sitesi 5.000 ₺'den başlar. Tarım makinesi ve yan sanayi firmasının ürün kataloğu teklifte ayrı yazılır; teknik özellik, ölçü ve teklif yolu tek sayfada toplanır.",
  h1: "Konya <em>web tasarım</em>: tarım makinesi ve katalog siteleri",
  lead: "Konya'daki firmalara online web sitesi. Tarım makinesi ve yan sanayide alıcı teknik özelliği ve üreticiyi önce siteden okuyor; katalog, ölçü ve teklif yolu tek yerde olmalı.",
  wa: "Merhaba, Konya'daki firmam için web sitesi yaptırmak istiyorum.",
  faq: konyaFaq,
  prose: `<h2>Konya'da sitenin işi ne?</h2>
    <ul>
      <li><strong>Tarım makineleri:</strong> mibzer, gübre serpme, balya ve sulama ekipmanı üreten firmada her makine kendi sayfasında, teknik tabloyla durmalı: kapasite, güç, ölçü, kullanım alanı. Alıcı iki modeli karşılaştırabilsin diye ölçüler aynı düzende yazılır. Tarım sektörünün tamamı için <a href="/tarim-web-tasarim/">tarım web tasarım</a> sayfasına bakın.</li>
      <li><strong>Yurt dışı satış:</strong> İngilizce katalog, yetkili bölge listesi ve bayi başvuru formu. Gelen talep e-postanıza düşer. Yayınlanan bilgi yalnızca sizin verdiğinizdir.</li>
      <li><strong>Gıda ve un sanayi:</strong> ürün grubu, kapasite, belge ve toptan teklif yolu. Perakende satış hedefleniyorsa <a href="/blog/e-ticaret-sitesi-kurmak/">e-ticaret yapısı</a> gerekir.</li>
      <li><strong>Mevlana ve şehir turizmi:</strong> konaklama, tur ve restoran için rezervasyon talebi WhatsApp'a düşmeli; haritadaki kayıt siteyle aynı adres ve saati göstermeli. Ayrıntı <a href="/blog/haritada-gorunmuyor/">haritada görünmeme yazısında</a>.</li>
    </ul>
    <h2>Katalog sitesi ile e-ticaret arasındaki fark</h2>
    <p>Katalogda ürün ve teklif düğmesi vardır, sepet yoktur; toptan satan üretici için doğru yapı budur. Sepet, ödeme ve kargo ancak perakende satışta gerekir. Kapsam büyükse <a href="/kurumsal-web-tasarim/">kurumsal web tasarım</a> sayfasına, tasarım örnekleri için <a href="/sablonlar/">şablonlar sayfasına</a> bakın. Sanayi ve üretici firmalar için sektör sayfası <a href="/sanayi-web-tasarim/">burada</a>.</p>
    ${processHtml}
    <h2>Fiyat</h2>
    <p>Tanıtım siteleri ${escapeHtml(site.priceFrom)} başlar; makine sayısı, teknik tablolar ve ek diller teklifte ayrı yazılır. Fiyatı neyin belirlediği <a href="/blog/web-sitesi-fiyatini-ne-belirler/">bu yazıda</a>.</p>`,
});

const eskisehirFaq = [
  { q: "Eskişehir'de görüşme nasıl yapılıyor?", a: "Görüşme ve teslim online yürüyor. Süreç ve fiyat diğer şehirlerle aynı." },
  { q: "Kafem için tek sayfalık site yeter mi?", a: "Çoğu zaman yeter. Menü, konum, çalışma saati ve Instagram bağlantısı olan tek sayfa, telefonda hızlı açıldığı sürece iş görür. Şube sayısı artarsa her şube için ayrı bölüm eklenir." },
  { q: "Öğrenciye satış yapıyorum, site neyi değiştirir?", a: "Bu kitle mobilde ve Instagram'da geziyor. Site, hesabınızın kapanma ya da erişim riskine karşı kendi adresiniz olur; ayrıca kampanya ve menüyü tek yerde tutar. Instagram'ın yeterli olup olmadığını blogdaki \"Instagram varken web sitesi gerekli mi\" yazısında anlattım." },
];

const eskisehir = {
  slug: "eskisehir-web-tasarim",
  name: "Eskişehir web tasarım",
  area: { "@type": "City", name: "Eskişehir" },
  faq: eskisehirFaq,
};
eskisehir.body = landingBody({
  eyebrow: "Eskişehir",
  bluf: "Eskişehir'de kafe, kurs ve küçük işletme için site 5.000 ₺'den başlar ve en fazla 3 günde yayına girer; telefonda hızlı açılır, Instagram profiline bağlanır.",
  h1: "Eskişehir <em>web tasarım</em>: kafe, kurs ve küçük işletme siteleri",
  lead: "Eskişehir'deki küçük işletmelere online web sitesi. İki üniversitenin şehri olduğu için müşteri genç ve mobil: site telefonda hızlı açılmalı, Instagram'ı beslemeli.",
  wa: "Merhaba, Eskişehir'deki işletmem için web sitesi yaptırmak istiyorum.",
  faq: eskisehirFaq,
  prose: `<h2>Eskişehir'de sitenin işi ne?</h2>
    <ul>
      <li><strong>Kafe, restoran ve bar:</strong> menü, konum, çalışma saati ve etkinlik takvimi tek sayfada. Müşteri sokakta telefonundan bakıyor. Sayfa iki saniyede açılmazsa geri dönüyor.</li>
      <li><strong>Kurs ve etüt merkezleri:</strong> program, ücret aralığı, kayıt yolu ve veliye güven veren bilgi. Kayıt talebi WhatsApp ya da forma düşmeli.</li>
      <li><strong>Havacılık ve savunma tedarikçileri:</strong> Eskişehir'de bu sektörde çalışan firmada satın almacı belge ve kapasiteye bakıyor. Kapsam büyükse <a href="/kurumsal-web-tasarim/">kurumsal web tasarım</a> sayfasına bakın.</li>
      <li><strong>Instagram'dan satanlar:</strong> site, hesabın kapanma riskine karşı kendi adresiniz. Instagram yeterli mi sorusunu <a href="/blog/instagram-varken-web-sitesi-gerekli-mi/">bu yazıda</a> anlattım.</li>
    </ul>
    <h2>Genç müşteriye site nasıl olur?</h2>
    <p>Hızlı karar için: ne sattığınız, nerede olduğunuz, ne kadar olduğu ve nasıl ulaşılacağı. Mobil önce tasarım, gerçek fotoğraf ve tek dokunuşla yol tarifi ya da WhatsApp. Ağır animasyon ve video, telefonda interneti yavaşlattığı için burada işe yaramıyor; efekt yerine hız.</p>
    ${processHtml}
    <h2>Fiyat</h2>
    <p>Tanıtım siteleri ${escapeHtml(site.priceFrom)} başlar; menü yönetimi, rezervasyon ve ek diller teklifte ayrı yazılır. Fiyatı neyin belirlediği <a href="/blog/web-sitesi-fiyatini-ne-belirler/">bu yazıda</a>, piyasa aralıkları <a href="/web-sitesi-fiyatlari/">fiyat sayfasında</a>.</p>`,
});

const denizliFaq = [
  { q: "Denizli'de görüşme nasıl yapılıyor?", a: "Görüşme ve teslim online yapılıyor: görüntülü görüşme, yazılı teklif ve canlı bağlantıdan izlenen ara sürüm." },
  { q: "Havlu ve bornoz ihraç ediyoruz, site ne göstermeli?", a: "Ürün grubu, gramaj, ölçü, kumaş ve paketleme bilgisi; İngilizce sayfada aynı düzende. Alıcı numune istemeden önce bunları okuyor, bu yüzden ürün fotoğrafı ve ölçü tablosu en çok işe yarayan kısım." },
  { q: "Pamukkale'deki otelim için ne gerekir?", a: "Doğrudan rezervasyon talebi (WhatsApp ya da form), çok dilli sayfa ve haritada doğru konum. Platform komisyonu ödenmeden gelen misafir, sitenin asıl getirisi." },
];

const denizli = {
  slug: "denizli-web-tasarim",
  name: "Denizli web tasarım",
  area: { "@type": "City", name: "Denizli" },
  faq: denizliFaq,
};
denizli.body = landingBody({
  eyebrow: "Denizli",
  bluf: "Denizli'de havlu ve bornoz ihracatçısı için site 5.000 ₺'den başlar; İngilizce katalog ile Türkçe tanıtım ayrı ayrı fiyatlanır, turizm işletmesinde rezervasyon talebi WhatsApp'a düşer.",
  h1: "Denizli <em>web tasarım</em>: havlu tekstili ve Pamukkale otelleri",
  lead: "Denizli'deki firmalara online web sitesi. Havlu ve bornozda alıcı yurt dışından geliyor, Pamukkale'de misafir kendi dilinde arıyor: iki iş de siteyle başlıyor.",
  wa: "Merhaba, Denizli'deki firmam için web sitesi yaptırmak istiyorum.",
  faq: denizliFaq,
  prose: `<h2>Denizli'de sitenin işi ne?</h2>
    <ul>
      <li><strong>Havlu, bornoz ve ev tekstili:</strong> yurt dışı alıcı ürünü görmeden sipariş veriyor. Gramaj, ölçü, kumaş ve paketleme bilgisi ürün sayfasında tablo hâlinde durmalı; İngilizce sayfa aynı düzende olmalı. Toptan satışta fiyat göstermek zorunlu değil.</li>
      <li><strong>Pamukkale ve turizm:</strong> otel, pansiyon ve tur işletmesinde doğrudan rezervasyon talebi, çok dilli sayfa ve haritada doğru konum. Misafir çoğu zaman yurt dışından geliyor.</li>
      <li><strong>Sanayi tedarikçileri:</strong> makine parkı, kapasite, belge ve yetkili iletişim. Kapsam büyükse <a href="/kurumsal-web-tasarim/">kurumsal web tasarım</a> sayfasına bakın.</li>
      <li><strong>Şehir içi hizmetler:</strong> Merkezefendi ve Pamukkale ilçelerinden gelen aramalarda adres ve telefon <a href="/blog/google-isletme-profili-nedir/">Google İşletme Profili</a> ile aynı olmalı.</li>
    </ul>
    <h2>İhracatçı tekstil firması için site</h2>
    <p>Yurt dışı alıcı için site bir güven kontrolü: firma bilgisi, üretim kapasitesi, belgeler ve iletişim. Ürün sayısı arttıkça kategori ve ürün sayfaları gerekir. Her üründe teklif düğmesi olur. Tekstil sektörünün tamamı için <a href="/tekstil-web-tasarim/">tekstil web tasarım</a> sayfasına bakın. Online perakende satış düşünüyorsanız <a href="/blog/e-ticaret-sitesi-kurmak/">e-ticaret yazısına</a> bakın.</p>
    ${processHtml}
    <h2>Fiyat</h2>
    <p>Tanıtım siteleri ${escapeHtml(site.priceFrom)} başlar; ek diller, ürün sayısı ve rezervasyon modülü teklifte ayrı yazılır. Fiyatı neyin belirlediği <a href="/blog/web-sitesi-fiyatini-ne-belirler/">bu yazıda</a>, piyasa aralıkları <a href="/web-sitesi-fiyatlari/">fiyat sayfasında</a>.</p>`,
});

// "diyarbakır web tasarım" 720/ay, SD 8 (Ubersuggest, TR, Dec 2026). Stone and food
// producers, heritage tourism around Sur and regional private clinics.
const diyarbakirFaq = [
  { q: "Diyarbakır'da görüşme nasıl yapılıyor?", a: "Görüşme ve teslim online yapılır: görüntülü görüşme, yazılı teklif ve canlı bağlantıdan izlenen ara sürüm." },
  { q: "Arapça ya da İngilizce sayfa eklenebilir mi?", a: "Evet. Arapça sayfalar sağdan sola düzenle hazırlanır. Her dil teklifte ayrı kalemdir. Metni kimin çevireceği de teklifte yazılır." },
  { q: "Ürün fotoğrafım yoksa ne olur?", a: "Telefonla gün ışığında çekilmiş net fotoğraflar başlangıç için yeterli olabilir. Taş ve gıda ürünlerinde renk ve doku önemli olduğu için hangi karelerin gerektiğini liste olarak gönderirim." },
];

const diyarbakir = {
  slug: "diyarbakir-web-tasarim",
  name: "Diyarbakır web tasarım",
  area: { "@type": "City", name: "Diyarbakır" },
  faq: diyarbakirFaq,
};
diyarbakir.body = landingBody({
  eyebrow: "Diyarbakır",
  bluf: "Diyarbakır'da bazalt ve mermer alıcısı ile turizm işletmesi için site 5.000 ₺'den başlar; ölçü, adres ve iletişim telefonda tek ekranda görünür.",
  h1: "Diyarbakır <em>web tasarım</em>: taş, gıda ve turizm işletmeleri için",
  lead: "Diyarbakır'daki işletmelere online web sitesi. Bazalt ve mermer alıcısı ölçü arar, Sur'u gezmeye gelen ziyaretçi adres arar: site ikisine de telefonda hemen cevap vermeli.",
  wa: "Merhaba, Diyarbakır'daki işletmem için web sitesi yaptırmak istiyorum.",
  faq: diyarbakirFaq,
  prose: `<h2>Diyarbakır'da sitenin işi ne?</h2>
    <ul>
      <li><strong>Bazalt, mermer ve doğal taş:</strong> taş cinsi, yüzey işlemi, ebat ve kalınlık her ürünün yanında yazar; uygulama fotoğrafları alıcının taşı yerinde görmesini sağlar. Teklif formu metraj ve teslim yerini baştan sorar. Taş sektörünün tamamı için <a href="/mermer-web-tasarim/">mermer web tasarım</a> sayfasına bakın.</li>
      <li><strong>Tarım ve gıda:</strong> bakliyat, tahıl ya da yöresel ürün satan firmada ürün grubu, paketleme seçenekleri, asgari sipariş ve bayi başvurusu tek yerde durur.</li>
      <li><strong>Sur ve turizm:</strong> Diyarbakır Kalesi ve Hevsel Bahçeleri UNESCO Dünya Mirası listesinde. Çevredeki butik otel, kahvaltı salonu ve restoran için konum, çalışma saati, menü ve rezervasyon isteği ilk ekranda olmalı.</li>
      <li><strong>Sağlık ve eğitim:</strong> klinik, diş hekimi ya da kurs çevre illerden de aranır; uzmanlık, adres ve randevu yolu sade yazılır. Mesleğin reklam kurallarının izin vermediği iddia siteye girmez.</li>
    </ul>
    <h2>Organize sanayideki üreticiler</h2>
    <p>Sanayi bölgesindeki firmayı satın alma sorumlusu teklif istemeden önce arar. Üretim kapasitesi, makine parkı, belgeler ve yetkili kişi güncel olmalı. Sınır ötesine satış yapan firma için Arapça ve İngilizce sayfa, aynı ürün tablosunu kendi dilinde gösterir. Sayfa yapısı <a href="/kurumsal-web-tasarim/">kurumsal web tasarım</a> sayfasında anlatılıyor.</p>
    <h2>Haritada ve aramada bulunmak</h2>
    <p>Kayapınar, Bağlar, Yenişehir ve Sur gibi merkez ilçelerde müşteri yakınındaki işletmeyi arar. Sitedeki adres ve telefon <a href="/blog/google-isletme-profili-nedir/">Google İşletme Profili</a> ile birebir aynı olmalı. Profiliniz görünmüyorsa nedenleri <a href="/blog/haritada-gorunmuyor/">bu yazıda</a>.</p>
    <h2>Teklif için hazırlayın</h2>
    <ul>
      <li>Ne sattığınızı ve müşterinin size nereden ulaştığını iki cümleyle yazın.</li>
      <li>Ürün sayısı ya da hizmet listesi, varsa mevcut alan adı.</li>
      <li>İstediğiniz diller ve elinizdeki fotoğraflar.</li>
    </ul>
    ${processHtml}
    <h2>Fiyat</h2>
    <p>Tanıtım siteleri ${escapeHtml(site.priceFrom)} başlar; katalog büyüklüğü, ek diller ve rezervasyon akışı teklifte ayrı yazılır; bu işlerde süre de ayrıca belirlenir. Fiyatı neyin belirlediği <a href="/blog/web-sitesi-fiyatini-ne-belirler/">bu yazıda</a>, piyasa aralıkları <a href="/web-sitesi-fiyatlari/">fiyat sayfasında</a>.</p>`,
});

// Mermer / doğal taş sektör sayfası. "mermer web sitesi" head-term'i autocomplete'te
// boş (düşük hacim) ama bölgesel ve yüksek biletli: ocak, işleme tesisi ve ihracatçı
// firmalar için katalog + çok dilli + teklif toplayan site. Hedef niyet: mermer
// FIRMASI site arıyor, mermer ALICISI değil.
const mermerFaq = [
  { q: "Mermer firması web sitesi ne kadar?", a: "Tek sayfalık tanıtım sitesi 5.000 ₺'den, 5-8 sayfalık kurumsal site 15.000 ₺'den başlar; KDV hariç. Taş kataloğunun büyüklüğü, ek dil ve teklif formu tutarı değiştirir, hepsi yazılı teklifte ayrı satırdır." },
  { q: "Taş fotoğraflarını kim çekiyor?", a: "Fotoğrafı siz gönderirsiniz, ben siteye yerleştiririm. Plakayı gün ışığında, karşıdan ve ıslatmadan çekmek yeter; yanına bir de uygulama fotoğrafı ekleyin." },
  { q: "Fiyat listesi yayımlamalı mıyım?", a: "Şart değil. Mermerde fiyat seçkiye, kalınlığa ve metraja göre değişir. Fiyat yerine kısa bir teklif formu koymak, size metrajı ve teslim yeri belli bir talep getirir." },
  { q: "İhracat için hangi diller gerekir?", a: "İngilizce ile başlamak çoğu firmaya yeter. Arapça, Rusça ya da Fransızca, o pazardan gerçekten talep alıyorsanız eklenir. Her dil teklifte ayrı yazılır." },
  { q: "Yeni taş geldiğinde kataloğu nasıl güncellerim?", a: "İki yol var: taşı bana gönderirsiniz ben eklerim ya da siteye yönetim paneli kurulur. Hangisinin uygun olduğu taş sayınıza bağlıdır ve teklifte yazar." },
  { q: "Eski sitemizi yenilemek mi gerekir?", a: "Önce ücretsiz site testinden geçirin. Site telefonda açılıyor ve taşlar güncelse birkaç düzeltme yetebilir." },
];

const mermerKatalog = {
  head: ["Alıcı neye bakar?", "Taş sayfasında ne yazar?"],
  rows: [
    ["Taşın adı ve ocağı", "Ticari adı, renk, damar, çıktığı yer"],
    ["Ürün biçimi", "Blok, plaka, ebatlı ya da özel kesim"],
    ["Kalınlık", "2 cm, 3 cm ve istenirse diğer ölçüler"],
    ["Yüzey", "Cilalı, honlu, eskitme, kumlama"],
    ["Ağırlık", "2 cm plakada m² başına yaklaşık 54 kg"],
    ["Kullanım yeri", "Zemin, cephe, tezgâh, banyo"],
  ],
};

const mermer = {
  slug: "mermer-web-tasarim",
  styles: ["/blog.css"],
  name: "Mermer firması web sitesi tasarımı",
  area: "TR",
  faq: mermerFaq,
};
mermer.body = landingBody({
  eyebrow: "Mermer ve doğal taş",
  bluf: "ai-ulu, mermer ocağı, fabrika, ihracatçı ve atölyeler için web sitesi hazırlar: taş kataloğu, İngilizce sayfa ve metrajı baştan soran teklif formu. Tanıtım sitesi 5.000 ₺'den, 5-8 sayfalık kurumsal site 15.000 ₺'den başlar.",
  h1: "Mermer firması <em>web sitesi tasarımı</em>",
  lead: "Alıcı taşı telefonda görür, kalınlığını seçer, metrajını yazıp teklif ister. Mermer, granit, traverten ve oniks satan firmalar için bu yolu kuruyorum.",
  wa: "Merhaba, mermer/doğal taş firmamız için web sitesi teklifi almak istiyorum. Faaliyetimiz: [ocak / fabrika / ihracat / atölye]. Taş çeşidi sayısı: .... İstediğimiz diller: ....",
  ctaLabel: "Mermer sitesi için teklif isteyin",
  faq: mermerFaq,
  prose: `<h2>Çalışan örnek: mermer ihracatçısı sitesi</h2>
    <p><a href="https://mermer.ai-ulu.com" rel="noopener"><img src="/img/mermer-demo.webp" width="1280" height="720" loading="lazy" decoding="async" alt="Mermer ihracatçısı için örnek web sitesi: dilimlenen blok, kalınlık ve yüzey seçimi"></a></p>
    <p>Bu siteyi mermer ihracatçısı için konsept olarak hazırladım. Ziyaretçi bloğu plakalara böler, kalınlık ve yüzey seçer, konteynere ne kadar sığdığını görür, teklifi WhatsApp'tan ister. Türkçe ve İngilizce çalışır. Sinada kurgusal bir marka, müşteri işi değil. <a href="https://mermer.ai-ulu.com" rel="noopener">Örnek siteyi açıp deneyin</a>.</p>
    <h2>Hangi mermer firmasına nasıl site?</h2>
    <h3>Ocak ve fabrika</h3>
    <p>Büyük alıcı önce "bu işi kaldırabilir mi?" diye bakar. Yıllık kapasite, makine parkı, stok sahası fotoğrafı ve test belgeleri ana sayfadan bir dokunuş uzakta durmalı. Ürün tarafında blok ile plaka ayrı sayfalara bölünür.</p>
    <h3>Mermer ihracatçısı</h3>
    <p>Yurt dışındaki alıcı liman, teslim şekli ve konteyner başına metraj sorar. İngilizce sayfada bu üç bilgi taşın yanında yazar. Çeviride "honlu", "ebatlı", "seçki" gibi sözcüklerin sektördeki karşılığı kullanılır: honed, cut-to-size, selection.</p>
    <h3>Tezgâh, merdiven ve mezar taşı atölyesi</h3>
    <p>Burada müşteri komşu mahalleden gelir. Yaptığınız mutfak tezgâhının fotoğrafı, çalıştığınız bölge ve ölçüyü WhatsApp'tan gönderebileceği bir düğme yeter. Tek sayfalık tanıtım sitesi çoğu atölyenin işini görür.</p>
    <h2>Mermer kataloğunda ne yazmalı?</h2>
    ${block({ table: mermerKatalog })}
    <p>Ağırlık, mermerin yaklaşık 2,7 ton/m³ yoğunluğuyla hesaplandı; kendi taşınızın test raporundaki değeri kullanın.</p>
    <h2>Teklif formu neyi sormalı?</h2>
    <p>"Fiyat nedir?" mesajına cevap vermek için geri dönüp dört soru sormanız gerekir. Form bunları baştan alır:</p>
    <ul>
      <li>Hangi taş, hangi yüzey?</li>
      <li>Kalınlık ve ebat ne?</li>
      <li>Kaç metrekare ya da kaç ton?</li>
      <li>Teslim yeri neresi, ihracatsa hangi liman?</li>
    </ul>
    <p>Talep WhatsApp'ınıza hazır mesaj olarak düşer. Bayi girişi, stok programı bağlantısı gibi işler <a href="/ozel-web-yazilimi/">özel web yazılımı</a> kapsamında ayrıca fiyatlanır.</p>
    <h2>Mermer web sitesi fiyatları</h2>
    <p>Tek sayfalık tanıtım sitesi ${escapeHtml(site.priceFrom)}, 5-8 sayfalık <a href="/kurumsal-web-tasarim/">kurumsal site</a> ${escapeHtml(site.corporatePriceFrom)} başlar. Taş kataloğu ve ek dil teklifte ayrı satırdır. Paketlerin farkı ve piyasa aralıkları <a href="/web-sitesi-fiyatlari/">web sitesi fiyatları</a> sayfasında.</p>
    ${processHtml}
    <p>Firmanız İscehisar'da ya da merkezdeyse <a href="/afyon-web-tasarim/">Afyon web tasarım</a> sayfasına da bakın.</p>`,
});

// Tekstil / konfeksiyon / hazır giyim sektör sayfası. Mermer ile aynı mantık:
// head-hacim düşük ("tekstil firması web sitesi" autocomplete boş) ama bölgesel +
// yüksek biletli B2B/ihracat. Hedef niyet: tekstil FIRMASI site arıyor (üretici,
// konfeksiyon, hazır giyim, havlu/ev tekstili, dokuma), alıcı değil.
const tekstilFaq = [
  { q: "Tekstil firması için web sitesi ne kadar?", a: "Tanıtım sitesi 5.000 ₺'den başlar. Ürün kataloğu, çok dilli sayfalar ve teklif/RFQ formu kapsamı büyütür; kesin ücret görüşme sonrası yazılı teklifte kalem kalem yazılır." },
  { q: "İhracat yapıyoruz, hangi diller olmalı?", a: "Hedef pazara göre İngilizce tabanda; Arapça, Almanca, Fransızca ve Rusça eklenir. Kumaş adı, gramaj, ölçü ve teknik özellik her dilde aynı doğrulukta gösterilir." },
  { q: "Ürün kataloğu nasıl işler?", a: "Kumaş/ürün türü, gramaj, eni, ölçü, renk ve minimum sipariş adedi (MOQ) ürün ürün listelenir; alıcının numune ve teklif istediği form siteye düşer. Fotoğraf ve ölçü tablosu en çok işe yarayan kısımdır." },
  { q: "Toptan mı perakende mi satıyoruz?", a: "Toptan satışta katalog ve teklif formu yeterli, fiyat göstermek zorunda değilsiniz. Perakende hedefliyorsanız ürün, sepet, ödeme ve kargo gerekir; ayrıntı e-ticaret sayfasında." },
  { q: "Mevcut sitemiz var, yenilemek mi güncellemek mi?", a: "Önce ücretsiz site checkup ile mevcut durum ölçülür; rapor ve görüşme ihtiyacın SEO, GEO, katalog veya bakım olup olmadığını netleştirir." },
];

const tekstil = {
  slug: "tekstil-web-tasarim",
  name: "Tekstil web tasarım",
  area: "TR",
  faq: tekstilFaq,
};
tekstil.body = landingBody({
  eyebrow: "Tekstil ve konfeksiyon",
  bluf: "Tekstil, konfeksiyon, hazır giyim ve ev tekstili firmaları için ürün kataloğulu, çok dilli, teklif toplayan web sitesi. Tanıtım siteleri 5.000 ₺'den başlar; katalog ve ek diller teklifte ayrı yazılır.",
  h1: "Tekstil <em>web tasarım</em>: üretici, konfeksiyon ve ihracat firmaları",
  lead: "Tekstil, konfeksiyon, hazır giyim, havlu ve ev tekstili üreten firmalar ile dokuma ve örme işletmeleri için web sitesi. Yurt içi toptancı ve yurt dışı alıcı firmayı teklif öncesi araştırır; site kumaşı, gramajı, ölçüsü ve teklif yolunu net göstermeli.",
  wa: "Merhaba, tekstil firmamız için web sitesi teklifi almak istiyorum. Faaliyetimiz: [üretim / konfeksiyon / hazır giyim / havlu]. Ürünler: .... İhracat yapıyoruz mu: ....",
  ctaLabel: "Tekstil sitesi için teklif isteyin",
  faq: tekstilFaq,
  prose: `<h2>Tekstil ve konfeksiyon firmaları için site ne işe yarar?</h2>
    <p>Tekstilde karar veren alıcı — toptancı, distribütör, markanın ürün geliştirme ekibi veya ihracatçı — teklif ve numune öncesi firmayı arar. Site; kumaş ve ürün çeşidini, gramaj ve ölçüyü, renk ve MOQ'yu, kapasiteyi ve belgeleri tek yerde gösterir, teklif ve numune isteğini WhatsApp veya forma düşürür. Kapsam <a href="/kurumsal-web-tasarim/">kurumsal web tasarım</a> çerçevesinin tekstil sektörüne uyarlanmışıdır.</p>
    <h2>Sitede ne olur?</h2>
    <ul>
      <li><strong>Ürün kataloğu:</strong> kumaş/ürün türü, gramaj, eni, ölçü, renk ve minimum sipariş adedi (MOQ). Her ürünün yanına fotoğraf ve ölçü tablosu; alıcı numunesini görmeden de karşılaştırma yapabilir.</li>
      <li><strong>Çok dilli ihracat sayfası:</strong> İngilizce tabanda Arapça, Almanca, Fransızca ve Rusça. Kumaş adı, gramaj ve teknik özellik her dilde aynı doğrulukta.</li>
      <li><strong>Teklif / numune (RFQ):</strong> ürün, metre/koli adedi ve teslim yerini baştan soran form; talep WhatsApp'a düşer. İhracatta numune kargo ve incoterm bilgisi sorulabilir.</li>
      <li><strong>Belge ve kapasite:</strong> sertifikalar, üretim kapasitesi, sevkiyat ve referanslar; büyük alıcı ve markalar bu veriyi arar.</li>
    </ul>
    <h2>Toptan mı, perakende mi?</h2>
    <p>Toptan satıyorsanız katalog ve teklif formu yeterli; fiyat göstermek zorunda değilsiniz. Perakendeye de satış hedefliyorsanız ürün, sepet, ödeme ve kargo gerekir — o zaman <a href="/e-ticaret-sitesi/">e-ticaret sitesi</a> kapsamı devreye girer. İkisi birlikte de yürüyebilir.</p>
    ${processHtml}
    <p>Şehre göre notlar: halı ve iplik üreticileri için <a href="/gaziantep-web-tasarim/">Gaziantep</a>, ihracatçı firmalar için <a href="/izmir-web-tasarim/">İzmir</a>.</p>
    <h2>Fiyat</h2>
    <p>Tanıtım siteleri ${escapeHtml(site.priceFrom)} başlar; ürün kataloğu, ek dil ve özel modüller teklifte ayrı yazılır. Piyasa aralıkları <a href="/web-sitesi-fiyatlari/">fiyat sayfasında</a>, teklifi nasıl okuyacağınız <a href="/blog/web-sitesi-fiyatini-ne-belirler/">bu yazıda</a>.</p>`,
});

// Sanayi / üretici / yan sanayi sektör sayfası. Mermer ve tekstil ile aynı desen:
// head-hacim düşük ("sanayi firması web sitesi" autocomplete boş) ama yüksek biletli
// B2B. Hedef niyet: sanayi/üretici FİRMA site arıyor (fabrika, yan sanayi tedarikçi,
// imalatçı, OEM), alıcı değil. Farkı: teknik özellik + makine parkı + kalite belgesi
// + tedarik zinciri (satın almacı) odağı.
const sanayiFaq = [
  { q: "Sanayi firması için web sitesi ne kadar?", a: "Tanıtım sitesi 5.000 ₺'den başlar. Teknik ürün kataloğu, çok dilli sayfalar ve teklif/RFQ formu kapsamı büyütür; kesin ücret görüşme sonrası yazılı teklifte kalem kalem yazılır." },
  { q: "Yan sanayi tedarikçisiyiz, site ne göstermeli?", a: "Makine parkı, üretim kapasitesi, kalite belgesi (IATF, ISO, CE gibi) ve yetkili iletişim tek yerde, satın almacının teklif istemeden önce doğrulayacağı biçimde olmalı." },
  { q: "Ürün kataloğu nasıl işler?", a: "Teknik özellik, ölçü, malzeme ve tolerans ürün ürün listelenir; alıcının RFQ/teklif ve numune istediği form siteye düşer. Fiyat göstermek zorunda değilsiniz." },
  { q: "İhracat ve B2B için hangi diller olmalı?", a: "İngilizce tabanda; hedef pazara göre Arapça, Almanca, Fransızca ve Rusça. Aynı ürün tablosu her dilde kendi dilinde gösterilir." },
  { q: "Mevcut sitemiz var, yenilemek mi güncellemek mi?", a: "Önce ücretsiz site checkup ile mevcut durum ölçülür; rapor ve görüşme ihtiyacın SEO, GEO, katalog veya bakım olup olmadığını netleştirir." },
];

const sanayi = {
  slug: "sanayi-web-tasarim",
  name: "Sanayi web tasarım",
  area: "TR",
  faq: sanayiFaq,
};
sanayi.body = landingBody({
  eyebrow: "Sanayi ve üretici firmalar",
  bluf: "Sanayi, üretici, fabrika ve yan sanayi tedarikçileri için teknik ürün kataloğulu, çok dilli, teklif toplayan web sitesi. Tanıtım siteleri 5.000 ₺'den başlar; katalog, ek dil ve özel modüller teklifte ayrı yazılır.",
  h1: "Sanayi <em>web tasarım</em>: üretici, fabrika ve tedarikçi firmalar",
  lead: "Sanayi, imalat ve yan sanayi firmaları, fabrikalar ve tedarikçiler için web sitesi. Tedarik zincirindeki satın almacı ve yurt dışı alıcı, teklif ve numune öncesi firmayı araştırır; site teknik özelliği, kapasiteyi, belgeleri ve teklif yolunu net göstermeli.",
  wa: "Merhaba, sanayi/üretim firmamız için web sitesi teklifi almak istiyorum. Faaliyetimiz: [üretim / yan sanayi tedarikçi / imalat]. Ürünler ve sektör: .... İhracat yapıyoruz mu: ....",
  ctaLabel: "Sanayi sitesi için teklif isteyin",
  faq: sanayiFaq,
  prose: `<h2>Sanayi ve üretici firmalar için site ne işe yarar?</h2>
    <p>Sanayide karar veren alıcı — tedarik zincirindeki satın almacı, distribütör, mühendislik veya ürün geliştirme ekibi, ihracatçı — teklif, numune ve tedarikçi onayı öncesi firmayı arar. Site; teknik özelliği, üretimi, kapasiteyi ve belgeleri tek yerde gösterir, RFQ ve numune isteğini WhatsApp veya forma düşürür. Kapsam <a href="/kurumsal-web-tasarim/">kurumsal web tasarım</a> çerçevesinin sanayi sektörüne uyarlanmışıdır.</p>
    <h2>Sitede ne olur?</h2>
    <ul>
      <li><strong>Teknik ürün kataloğu:</strong> ürün ailesi, teknik özellik, ölçü, malzeme ve tolerans. Her üründe "teklif isteyin" düğmesi; fiyat göstermek zorunda değilsiniz.</li>
      <li><strong>Makine parkı ve kapasite:</strong> üretim hatları, makine envanteri, aylık/yıllık kapasite ve kalite kontrol. Satın almacı kapasiteyi teklif öncesi doğrular.</li>
      <li><strong>Belge ve kalite:</strong> ISO, IATF, CE gibi sertifikalar, test ve garanti bilgisi. Tedarikçi onayı ve kamu ihalelerinde bu belgeler arlanır.</li>
      <li><strong>Çok dilli ihracat ve RFQ:</strong> İngilizce tabanda hedef pazar dilleri; metre/koli/adet ve teslim yerini soran teklif formu, bayi ve bayii başvurusu.</li>
    </ul>
    <h2>Yan sanayi, tedarik ve ihracat</h2>
    <p>Otomotiv, havacılık, enerji ve makine yan sanayinde firma bir tedarikçi olarak değerlendirilir. Site; uzmanlık alanını, referans sektörleri, kapasiteyi ve yetkili kişiyi net yazmalı; sınır ötesine satış varsa aynı ürün tablosu İngilizce ve hedef dilde durmalı. Perakende veya yarı toptan satış da planlanıyorsa <a href="/e-ticaret-sitesi/">e-ticaret sitesi</a> kapsamı devreye girer.</p>
    ${processHtml}
    <p>Şehre göre notlar: OSB ve serbest bölge tedarikçileri için <a href="/izmir-web-tasarim/">İzmir</a>, makine ve ambalaj üreticileri için <a href="/gaziantep-web-tasarim/">Gaziantep</a>, otomotiv yan sanayi için <a href="/bursa-web-tasarim/">Bursa</a>.</p>
    <h2>Fiyat</h2>
    <p>Tanıtım siteleri ${escapeHtml(site.priceFrom)} başlar; teknik katalog, ek dil ve özel modüller teklifte ayrı yazılır. Piyasa aralıkları <a href="/web-sitesi-fiyatlari/">fiyat sayfasında</a>, teklifi nasıl okuyacağınız <a href="/blog/web-sitesi-fiyatini-ne-belirler/">bu yazıda</a>.</p>`,
});

// Tarım sektör sayfası. Mermer/tekstil/sanayi ile aynı desen: head-hacim düşük
// ("tarım firması web sitesi" autocomplete boş) ama Konya/Çukurova'da gerçek talep.
// Hedef niyet: tarım FIRMASI site arıyor — tarım makinesi/ekipman üreticisi, zirai
// girdi firması (tohum/gübre/ilaç/sulama) ve tarım ürünleri üretici/tüccarı/ihracatçısı.
const tarimFaq = [
  { q: "Tarım firması için web sitesi ne kadar?", a: "Tanıtım sitesi 5.000 ₺'den başlar. Teknik katalog, çok dilli sayfalar ve teklif/bayi formu kapsamı büyütür; kesin ücret görüşme sonrası yazılı teklifte kalem kalem yazılır." },
  { q: "Tarım makinesi üretiyoruz, site ne göstermeli?", a: "Her makine kendi sayfasında teknik tabloyla durmalı: kapasite, güç, ölçü ve kullanım alanı. Alıcı iki modeli karşılaştırabilsin diye ölçüler aynı düzende yazılır; servis ve yedek parça yolu da belirtilir." },
  { q: "Tarım ürünü üretiyor veya ihraç ediyoruz?", a: "Ürün grubu, hasat dönemi, paketleme ve sevkiyat bilgisi öne çıkar. Toptan teklif formu ve WhatsApp yeterli; ihracatta İngilizce ve hedef pazar dili aynı düzende durur." },
  { q: "Zirai girdi firmasıyız (tohum, gübre, ilaç, sulama)?", a: "Kayıt ve sertifika bilgisi, kullanım dönemi ve dozu, bayi başvuru formu siteye girer. Ürün bilgileri resmî kayıtlarla tutarlı olmalı; etik dışı iddia ve vaatlerden kaçınılır." },
  { q: "Mevcut sitemiz var, yenilemek mi güncellemek mi?", a: "Önce ücretsiz site checkup ile mevcut durum ölçülür; rapor ve görüşme ihtiyacın SEO, GEO, katalog veya bakım olup olmadığını netleştirir." },
];

const tarim = {
  slug: "tarim-web-tasarim",
  name: "Tarım web tasarım",
  area: "TR",
  faq: tarimFaq,
};
tarim.body = landingBody({
  eyebrow: "Tarım ve tarım makinesi",
  bluf: "Tarım makinesi ve ekipman üreticileri, zirai girdi firmaları ve tarım ürünleri üreticileri için teknik kataloglu, çok dilli, teklif toplayan web sitesi. Tanıtım siteleri 5.000 ₺'den başlar; katalog ve ek diller teklifte ayrı yazılır.",
  h1: "Tarım <em>web tasarım</em>: makine, zirai girdi ve ürün firmaları",
  lead: "Tarım makinesi ve ekipman üreten firmalar, tohum-gübre-ilaç-sulama gibi zirai girdi sağlayanlar ve tarım ürünleri üreten, tüccarlık yapan ya da ihraç eden işletmeler için web sitesi. Toptancı, bayi ve ihracatçı alıcı, teklif ve numune öncesi firmayı araştırır; site ürünü, kapasiteyi, sezonu ve teklif yolunu net göstermeli.",
  wa: "Merhaba, tarım firmamız için web sitesi teklifi almak istiyorum. Faaliyetimiz: [tarım makinesi / zirai girdi / tarım ürünü]. Ürünler: .... İhracat yapıyoruz mu: ....",
  ctaLabel: "Tarım sitesi için teklif isteyin",
  faq: tarimFaq,
  prose: `<h2>Tarım firmaları için site ne işe yarar?</h2>
    <p>Tarımda alıcı — toptancı, bayi, çiftçi, tüccar veya ihracatçı — teklif ve numune öncesi firmayı arar. Satış mevsimseldir; ürün, hasat dönemi ve servis bilgisi doğru yerde durmazsa alıcı başka firmaya döner. Site; ürünü, kapasiteyi, sezonu ve teklif yolunu tek yerde gösterir, teklif ve bayi isteğini WhatsApp veya forma düşürür. Kapsam <a href="/kurumsal-web-tasarim/">kurumsal web tasarım</a> çerçevesinin tarım sektörüne uyarlanmışıdır.</p>
    <h2>Sitede ne olur?</h2>
    <ul>
      <li><strong>Tarım makinesi ve ekipman:</strong> her makine kendi sayfasında teknik tabloyla — kapasite, güç, ölçü, kullanım alanı; servis ve yedek parça yolu. Alıcı modelleri karşılaştırabilsin diye ölçüler aynı düzende yazılır.</li>
      <li><strong>Zirai girdiler:</strong> tohum, gübre, zirai ilaç ve sulama sistemlerinde kayıt/sertifika bilgisi, kullanım dönemi ve dozu, bayi başvuru formu. Ürün bilgileri resmî kayıtlarla tutarlı olur.</li>
      <li><strong>Tarım ürünleri:</strong> ürün grubu, hasat dönemi, paketleme ve sevkiyat bilgisi öne çıkar. Toptan teklif formu ve WhatsApp yeterli; fiyat göstermek zorunda değilsiniz.</li>
      <li><strong>Çok dilli ihracat ve RFQ:</strong> İngilizce tabanda hedef pazar dilleri; ürün, adet ve teslim yerini soran teklif formu, bayi ve distributor başvurusu.</li>
    </ul>
    <h2>Makine, girdi veya ürün?</h2>
    <p>Üçü de doğru yapıya farklı ihtiyaçla bağlanır: makinede teknik tablo ve servis, girdide kayıt/sertifika ve sezonluk bayi ağı, üründe hasat-sevkiyat ve toptan teklif. Hangisinin geçerli olduğu kapsam görüşmesinde netleşir; online perakende de planlanıyorsa <a href="/e-ticaret-sitesi/">e-ticaret sitesi</a> devreye girer.</p>
    ${processHtml}
    <p>Şehre göre notlar: narenciye, sera ve muz üreticileri için <a href="/mersin-web-tasarim/">Mersin</a>, zeytinyağı ve kuru meyve ihracatçıları için <a href="/izmir-web-tasarim/">İzmir</a>.</p>
    <h2>Fiyat</h2>
    <p>Tanıtım siteleri ${escapeHtml(site.priceFrom)} başlar; makine sayısı, teknik tablolar ve ek diller teklifte ayrı yazılır. Piyasa aralıkları <a href="/web-sitesi-fiyatlari/">fiyat sayfasında</a>, teklifi nasıl okuyacağınız <a href="/blog/web-sitesi-fiyatini-ne-belirler/">bu yazıda</a>.</p>`,
});

// "doktor web sitesi tasarımı" 50/ay, SD 7 (Ubersuggest, TR, Dec 2026). Every rule on
// this page comes from the regulation in force (Resmî Gazete 33075, 12 Nov 2025,
// which repealed the July 2023 text). Re-read it before changing a sentence.
const doktorFaq = [
  { q: "Doktor web sitesi ne kadar?", a: "Tanıtım sitesi 5.000 ₺'den başlar ve en fazla 3 günde yayına girer. Hekim sayısı, tedavi sayfaları, yabancı dil ve randevu sistemi kapsamı büyütür; tutar yazılı teklifte kalem kalem görünür." },
  { q: "Sitede muayene ücreti ya da indirim yazabilir miyim?", a: "Hayır. Yönetmeliğin 5. maddesi tanıtım ve bilgilendirmede ücret, indirim, kampanya ve promosyon bilgisini yasaklıyor. Sağlık turizmi yetki belgesiyle yurt dışına yapılan tanıtımın kuralları 8. maddede ayrıca düzenlenir." },
  { q: "Hasta yorumlarını siteye koyabilir miyim?", a: "Hasta ya da yakınının teşekkür ve memnuniyet ifadesi reklam niteliğinde paylaşılamaz. Bu yüzden hekim sitesine yorum bölümü kurmuyorum." },
  { q: "Google'a reklam verebilir miyim?", a: "Kural olarak ücretli ve sponsorlu öne çıkma yok. Yönetmelik arama motoruna ücretsiz kayda izin veriyor. Sağlık tesisleri için açılıştan sonraki ilk bir ay gibi sınırlı istisnalar var; kendi durumunuzu il sağlık müdürlüğüne sorun." },
  { q: "Bu bilgiler hukuki görüş yerine geçer mi?", a: "Hayır. Yönetmeliğin site hazırlarken işe yarayan maddelerini özetledim. Yayından önce metni tabip odanıza, diş hekimleri odanıza ya da avukatınıza gösterin." },
];

const doktor = {
  slug: "doktor-web-sitesi",
  name: "Doktor web sitesi tasarımı",
  area: "TR",
  faq: doktorFaq,
};
doktor.body = landingBody({
  eyebrow: "Hekim ve klinik",
  bluf: "Doktor web sitesi 5.000 ₺'den başlar. Uzmanlık, adres, çalışma saati ve bilgilendirme yazıları yer alır; fiyat, kampanya ve reklam niteliğinde hasta teşekkürü yer alamaz.",
  h1: "Doktor <em>web sitesi</em> tasarımı: yönetmeliğe göre hazırlanan site",
  lead: "Muayenehane, diş kliniği ve poliklinikler için web sitesi. Hasta sizi aradığında uzmanlığınızı, adresinizi ve saatlerinizi görsün; sitede başınızı ağrıtacak bir cümle de bulunmasın.",
  wa: "Merhaba, muayenehanem/kliniğim için web sitesi yaptırmak istiyorum. Branşım: ... Şehir: ...",
  ctaLabel: "Hekim sitesi için teklif isteyin",
  faq: doktorFaq,
  prose: `<h2>Hekim sitesinde neler yazabilir?</h2>
    <p>Sağlıkta tanıtımı 12 Kasım 2025'te yürürlüğe giren <a href="https://www.resmigazete.gov.tr/eskiler/2025/11/20251112-2.htm" rel="noopener" target="_blank">Sağlık Hizmetlerinde Tanıtım ve Bilgilendirme Faaliyetleri Hakkında Yönetmelik</a> düzenliyor. 2023 tarihli eski metin kalktı. Yeni metne göre sitede şunlar yer alabilir:</p>
    <ul>
      <li><strong>Hekim bilgisi:</strong> ana dal ve yan dal uzmanlığı, akademik ünvan, hasta kabul edilen gün, saat ve yer.</li>
      <li><strong>Mesleki geçmiş:</strong> kendi uzmanlık alanınızda kalmak şartıyla eğitimler, Bakanlıkça tescilli sertifikalar, bilimsel yayınlar ve dernek üyelikleri.</li>
      <li><strong>Klinik bilgisi:</strong> adres, iletişim, çalışma saatleri, hasta kabul edilen branşlar ve çalışan hekimler.</li>
      <li><strong>Bilgilendirme yazıları:</strong> kendi alanınızda, sağlığı koruyan ve geliştiren bilgiler.</li>
    </ul>
    <h2>Neler yazamaz?</h2>
    <ul>
      <li>Ücret, indirim, kampanya, çekiliş ve hediye.</li>
      <li>Reklam niteliğinde hasta teşekkürü ya da memnuniyet paylaşımı.</li>
      <li>Hizmetin ya da cihazın diğerlerinden üstün olduğu algısını yaratan ifade.</li>
      <li>Tescilli uzmanlık dışında, sertifikaya dayanan uzmanlık ünvanı.</li>
      <li>Bilimsel olarak kanıtlanmamış tedaviler ve firma, ürün, marka tanıtımı.</li>
    </ul>
    <h2>Öncesi ve sonrası fotoğrafı konabilir mi?</h2>
    <p>Şartlı olarak evet. Hastanın yönetmelikteki formla açık rızası alınır. İki fotoğraf aynı ortamda ve aynı teknik şartlarda çekilir, işlem ve çekim tarihleri yazılır, görsele sonradan düzeltme uygulanmaz. "Her cerrahi veya girişimsel işlemde sonuçlar kişiden kişiye değişiklik gösterebilir. İşlem öncesinde hekiminizden detaylı görüş almanız önerilir." uyarısı da okunur biçimde görselde durur. Ameliyat anı görüntüsü paylaşılamaz. Hasta iznini geri çekerse fotoğraf hemen kaldırılmalı.</p>
    <h2>Çoğu sitede eksik kalan iki bilgi</h2>
    <p>Yönetmelik, internet sitesinde bilgilerin son güncelleme tarihini ve site editörüne ulaşılacak iletişim bilgisini açıkça istiyor. İkisini de her sayfanın altına yerleştiririm. Mevcut siteniz varsa bugün bakabilirsiniz: bu iki satır yoksa eksik demektir.</p>
    <h2>Muayenehane sitesi hangi sayfalardan oluşur?</h2>
    <ul>
      <li><strong>Ana sayfa:</strong> branş, şehir ve ilçe, telefon, çalışma saatleri.</li>
      <li><strong>Hekim:</strong> uzmanlık, eğitim ve üyelikler.</li>
      <li><strong>Çalışma alanları:</strong> her konu için sade bir bilgilendirme sayfası. Metni hekim onaylamadan yayına almam.</li>
      <li><strong>İletişim:</strong> harita, otopark, toplu taşıma ve engelli girişi bilgisi.</li>
      <li><strong>KVKK:</strong> form varsa aydınlatma metni. Formda şikâyet ya da tanı sormuyoruz; sağlık verisi özel nitelikli veridir.</li>
    </ul>
    <p>Adres ve telefonun haritadaki kayıtla aynı olması gerekir. Nasıl kontrol edileceği <a href="/blog/google-isletme-profili-nedir/">Google İşletme Profili yazısında</a>. Birden çok hekimli klinikler için kapsam <a href="/kurumsal-web-tasarim/">kurumsal web tasarım</a> sayfasında.</p>
    ${processHtml}
    <h2>Fiyat</h2>
    <p>Tanıtım siteleri ${escapeHtml(site.priceFrom)} başlar; ek hekim, yabancı dil ve randevu sistemi teklifte ayrı yazılır. Piyasa aralıkları <a href="/web-sitesi-fiyatlari/">fiyat sayfasında</a>.</p>
    <p>Yönetmelik maddeleri 23 Aralık 2026'da Resmî Gazete metninden kontrol edildi.</p>`,
});

const pricing = { slug: "web-sitesi-fiyatlari", name: "Web sitesi fiyatları", area: "TR" };
const offerFrom = (name, lowPrice) => ({ "@type": "AggregateOffer", name, lowPrice, priceCurrency: "TRY", availability: "https://schema.org/InStock" });
const pricingLd = () => ({
  ...landingLd(pricing),
  name: "Web sitesi tasarımı",
  offers: [
    offerFrom("Tanıtım sitesi", site.priceFromAmount),
    offerFrom("Kurumsal site", site.corporatePriceFromAmount),
    offerFrom("E-ticaret sitesi", site.ecommercePriceFromAmount),
  ],
});
const pricingUpdated = "2026-12-26";
const pricingCta = () => `<p class="bl-cta"><a class="btn" href="${waLink("Merhaba, web sitesi fiyatı almak istiyorum. İşim: ____. Mevcut sitem: ____.")}" rel="noopener">WhatsApp'tan fiyat alın <span class="dot" aria-hidden="true"></span></a> <a class="btn ghost" href="/teklif-hesapla/">Adım adım teklif isteyin</a></p>`;
const pricingBody = () => `<section class="s">
  <h1>Web sitesi fiyatları</h1>
  <p class="lead">Tanıtım sitesi ${escapeHtml(site.priceFrom)} başlar, en fazla 3 günde yayında. Şehir fiyatı değiştirmez.</p>
  <div class="prose bl-post pr-post">
    ${block({ table: priceTable })}
    <p><strong>Fiyatlara KDV dâhil değildir.</strong> Kurumsal site ve e-ticarette takvim teklifte yazar. Görüşme ücretsiz, yazılı teklif 24 saat içinde.</p>
    ${pricingCta()}
    <h2>${escapeHtml(site.priceFrom.replace("'den", ""))} neyi kapsıyor?</h2>
    <div class="pr-split">
      <div><h3>Fiyata dâhil</h3>${block({ ul: included })}</div>
      <div><h3>Teklifte ayrı yazılır</h3>${block({ ul: separate })}</div>
    </div>
    <h2>Üç paketin farkı</h2>
    ${block({ table: packageTable })}
    ${blocks.map(block).join("\n    ")}
    <h2>Sık sorulanlar</h2>
    ${pricingFaq.map((f) => `<h3>${escapeHtml(f.q)}</h3><p>${escapeHtml(f.a)}</p>`).join("\n    ")}
    <h2>Fiyat almak için ne yazmalı?</h2>
    <p>Üç şey yeter: ne iş yaptığınız, sitenizin olup olmadığı, müşterinin sizden ne istemesini beklediğiniz.</p>
    ${pricingCta()}
    <p>Yenilenen giderlerin resmî sayfaları:</p>
    ${block(sources)}
    <p>Fiyatlar ${trDate(pricingUpdated)} tarihinde güncellendi.</p>
  </div>
</section>`;

const landings = [
  { ...doktor, title: "Doktor web sitesi tasarımı: yönetmeliğe uygun", description: "Doktor web sitesi tasarımı: sağlık tanıtım yönetmeliğine göre neler yazılır, neler yazılamaz? Muayenehane ve klinik sitesi 5.000 ₺'den." },
  { ...istanbul, title: "İstanbul web tasarım: ilçe ve e-ticaret odaklı site", description: "İstanbul web tasarım: ilçenizde aranınca bulunan, hızlı açılan ve WhatsApp'tan teklif alan web sitesi. Online süreç, tanıtım siteleri 5.000 ₺'den." },
  { ...ankara, title: "Ankara web tasarım: avukat ve klinik siteleri", description: "Ankara web tasarım: avukat, danışman, klinik ve tedarikçiler için güven veren, hızlı web sitesi. Online süreç, tanıtım siteleri 5.000 ₺'den." },
  { ...izmir, title: "İzmir web tasarım: ihracat ve turizm siteleri", description: "İzmir web tasarım: ihracatçı, üretici ve turizm işletmeleri için çok dilli katalog ve teklif sitesi. Online süreç, tanıtım siteleri 5.000 ₺'den." },
  { ...mersin, title: "Mersin web tasarım: lojistik ve turizm siteleri", description: "Mersin web tasarım: lojistik, ihracat, üretici ve turizm işletmeleri için hızlı, çok dilli web sitesi. Online süreç, tanıtım siteleri 5.000 ₺'den." },
  { ...kurumsal, title: "Kurumsal web tasarım | Web sitesi yapan firmalar", description: "Kurumsal web tasarım 15.000 ₺'den başlar. Web sitesi yapan firmaları seçerken kapsamı, teslimi ve sahipliği karşılaştırın, yazılı teklif alın." },
  { ...antalya, title: "Antalya web tasarım: otel ve turizm siteleri", description: "Antalya web tasarım: otel, tur ve restoranlar için çok dilli, doğrudan rezervasyon talebi alan web sitesi. Tanıtım siteleri 5.000 ₺'den." },
  { ...gaziantep, title: "Gaziantep web tasarım: katalog ve ihracat siteleri", description: "Gaziantep web tasarım: üretici ve ihracatçılar için İngilizce/Arapça katalog ve teklif sitesi. Tanıtım siteleri 5.000 ₺'den, online süreç." },
  { ...alanya, title: "Alanya web tasarım: emlak, villa ve tur siteleri", description: "Alanya web tasarım: emlak ofisi, kiralık villa ve tur işletmeleri için Rusça, Almanca ve İngilizce sayfalı, WhatsApp'a bağlı site. 5.000 ₺'den." },
  { ...kayseri, title: "Kayseri web tasarım: mobilya ve gıda katalogları", description: "Kayseri web tasarım: mobilya, gıda ve sanayi firmaları için ürün kataloğu ve teklif sitesi. Online süreç, tanıtım siteleri 5.000 ₺'den." },
  { ...bursa, title: "Bursa web tasarım: otomotiv ve tekstil firmaları", description: "Bursa web tasarım: otomotiv tedarikçisi ve tekstil firmaları için belge, kapasite ve ürün gösteren site. Tanıtım sitesi 5.000 ₺'den." },
  { ...adana, title: "Adana web tasarım: tarım ve gıda ihracatçısı siteleri", description: "Adana web tasarım: tarım, gıda ve tekstil firmaları için ürün grubu ve sevkiyat bilgisi gösteren, teklif alan site. 5.000 ₺'den." },
  { ...konya, title: "Konya web tasarım: tarım makinesi ve katalog siteleri", description: "Konya web tasarım: tarım makinesi ve yan sanayi için teknik tablolu ürün kataloğu, bayi başvuru formu. 5.000 ₺'den başlar." },
  { ...eskisehir, title: "Eskişehir web tasarım: kafe, kurs ve küçük işletmeler", description: "Eskişehir web tasarım: kafe, kurs ve küçük işletmeler için telefonda hızlı açılan, WhatsApp'a bağlı tek sayfa site. 5.000 ₺'den." },
  { ...denizli, title: "Denizli web tasarım: tekstil ve otel siteleri", description: "Denizli web tasarım: havlu tekstili ihracatçıları ve Pamukkale otelleri için çok dilli katalog ve rezervasyon sitesi. 5.000 ₺'den." },
  { ...diyarbakir, title: "Diyarbakır web tasarım: taş, gıda ve turizm siteleri", description: "Diyarbakır web tasarım: mermer ve gıda firmaları, Sur'daki otel ve restoranlar için katalog, teklif ve rezervasyon sitesi. 5.000 ₺'den." },
  { ...mermer, title: "Mermer firması web sitesi tasarımı ve fiyatı", description: "Mermer ocağı, fabrika, ihracatçı ve atölyeler için web sitesi: taş kataloğu, İngilizce sayfa, metraj soran teklif formu. Çalışan örneği deneyin. 5.000 ₺'den." },
  { ...tekstil, title: "Tekstil web tasarım: üretici ve ihracat firmaları", description: "Tekstil, konfeksiyon ve hazır giyim firmaları için web sitesi: ürün kataloğu, çok dilli ihracat sayfası, teklif/RFQ formu ve WhatsApp. 5.000 ₺'den." },
  { ...sanayi, title: "Sanayi web tasarım: üretici ve tedarikçi firmalar", description: "Sanayi, üretici ve yan sanayi firmaları için web sitesi: teknik ürün kataloğu, makine parkı ve kapasite, sertifika, teklif/RFQ formu. 5.000 ₺'den." },
  { ...tarim, title: "Tarım web tasarım: makine, girdi ve ürün firmaları", description: "Tarım firmaları için web sitesi: tarım makinesi kataloğu, zirai girdi ve ürün bilgisi, hasat-sevkiyat, teklif/bayi formu ve çok dilli ihracat. 5.000 ₺'den." },
].map((l) => ({
  path: `/${l.slug}/`,
  file: `${l.slug}/index.html`,
  title: l.title,
  description: l.description,
  jsonLd: [landingLd(l), faqLd(l.faq)],
  ...(l.styles ? { styles: l.styles } : {}),
  crumbs: [{ href: "/", label: "Ana sayfa" }, { href: `/${l.slug}/`, label: l.name }],
  body: l.body,
}));

// Ships only when there is at least one real review. An empty "yorumlar" page
// would promise proof the studio does not have yet, so the page is simply not
// generated until site.reviews carries something.
export function reviewsPage(reviews = site.reviews) {
  const rated = ratedReviews(reviews);
  if (!rated.length) return null;
  const newest = [...rated].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const rating = aggregateRatingLd(newest);
  const body = () => `<section class="s">
  <span class="eyebrow">Yorumlar</span>
  <h1>Müşteri <em>yorumları</em></h1>
  <p class="lead">${rating.reviewCount} yorumun ortalaması ${rating.ratingValue} / 5. Yorumlar teslimden sonra müşterinin kendi cümleleriyle alındı. Metne dokunulmadı.</p>
  <div class="prose">
    ${newest
      .map(
        (r) => `<blockquote>
      <p>${escapeHtml(r.body)}</p>
      <p><cite>${escapeHtml(r.author)}</cite>${r.service ? ` · ${escapeHtml(r.service)}` : ""}${r.date ? ` · <time datetime="${r.date}">${trDate(r.date)}</time>` : ""}</p>
    </blockquote>`,
      )
      .join("\n    ")}
  </div>
  ${site.gbpUrl ? `<p>Yorumların bir kısmı <a href="${site.gbpUrl}" rel="noopener" target="_blank">Google İşletme Profili'nde</a> de duruyor.</p>` : ""}
  <p class="rev-cta"><a class="btn" href="${waLink("Merhaba, web sitem için yazıyorum.")}" rel="noopener">Sizin için de konuşalım</a></p>
</section>`;
  return {
    path: "/yorumlar/",
    file: "yorumlar/index.html",
    title: "Müşteri yorumları",
    description: "Lara ile çalışan işletmelerin kendi cümleleriyle yazdığı yorumlar, ortalama puan ve hangi işte çalıştıkları.",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "@id": `${site.url}/yorumlar/#page`,
        name: "Müşteri yorumları",
        url: `${site.url}/yorumlar/`,
        about: { "@id": `${site.url}/#service` },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: newest.length,
          itemListElement: reviewNodes(newest).map((r, i) => ({ "@type": "ListItem", position: i + 1, item: r })),
        },
      },
    ],
    crumbs: [{ href: "/", label: "Ana sayfa" }, { href: "/yorumlar/", label: "Yorumlar" }],
    body,
  };
}

const reviewsPageDef = reviewsPage();

// English mirror of the home Service block. The name is the visible H2 on the
// English home page, so the schema never says more than the page.
function enServiceLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${site.url}/en/#web-service`,
    name: "Website design and development",
    serviceType: "Website design and development",
    description:
      "Lara designs and builds fast, original websites and web applications for small businesses: visible on Google, readable by AI assistants and connected to WhatsApp.",
    url: `${site.url}/en/#services`,
    provider: { "@id": `${site.url}/#organization` },
    areaServed: "TR",
    availableChannel: {
      "@type": "ServiceChannel",
      serviceUrl: `${site.url}/en/#contact`,
      availableLanguage: ["en", "tr"],
    },
    ...(site.priceFromAmount
      ? {
          offers: {
            "@type": "AggregateOffer",
            lowPrice: site.priceFromAmount,
            priceCurrency: "TRY",
            availability: "https://schema.org/InStock",
            url: `${site.url}/en/#services`,
          },
        }
      : {}),
  };
}

function enServicesLd(name) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${site.url}/en/services/#webpage`,
    name,
    description:
      "Web design, SEO, GEO/AEO, e-commerce, custom web software and website care from an independent studio.",
    url: `${site.url}/en/services/`,
    inLanguage: "en",
    isPartOf: { "@id": `${site.url}/#website` },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: enServices.length,
      itemListElement: enServices.map((service, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: service.name,
        url: `${site.url}/en/services/#${service.id}`,
      })),
    },
  };
}

function enAboutPageLd(name) {
  return {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    "@id": `${site.url}/en/about/#aboutpage`,
    name,
    url: `${site.url}/en/about/`,
    description: `Who runs ${site.name}, how the studio works and what it does not guarantee.`,
    inLanguage: "en",
    isPartOf: { "@id": `${site.url}/#website` },
    mainEntity: { "@id": `${site.url}/hakkimizda/#ali-ulu` },
    datePublished: site.updated,
    dateModified: site.updated,
  };
}

function enWorkLd(name) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${site.url}/en/work/#webpage`,
    name,
    description: "Open-source products built by Ali Ulu and English articles published on other platforms.",
    url: `${site.url}/en/work/`,
    inLanguage: "en",
    isPartOf: { "@id": `${site.url}/#website` },
    about: enProducts.map((product) => ({
      "@type": "SoftwareApplication",
      name: product.name,
      description: product.summary,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Cross-platform",
      url: product.links[0].href,
      author: { "@id": `${site.url}/hakkimizda/#ali-ulu` },
    })),
  };
}

export const pages = [
  {
    path: "/",
    file: "index.html",
    altPath: "/en/",
    jsonLd: [professionalServiceLd(), serviceLd(), faqLd(homeFaq)],
    noscript: noJsStyles,
    scripts: ["/ora.js"],
    styles: ["/postmark-form.css"],
    body: homeBody,
  },
  {
    path: "/sss/",
    file: "sss/index.html",
    title: "Sık sorulan sorular",
    description: "Web sitesi süresi, fiyatı, arama görünürlüğü ve teslim hakkında en çok sorulan sorular ve kısa cevaplar. Teklif öncesi net yanıtlar.",
    jsonLd: [faqLd()],
    styles: ["/faq-drawer.css"],
    crumbs: [{ href: "/", label: "Ana sayfa" }, { href: "/sss/", label: "SSS" }],
    body: faqSection,
  },
  {
    path: "/blog/",
    file: "blog/index.html",
    title: "Blog: web sitesi, SEO ve yapay zekâ görünürlüğü",
    description: "Web sitesi fiyatı, arama görünürlüğü, yerel SEO ve yapay zekâ görünürlüğü üzerine pratik yazılar. Uydurma istatistik yok.",
    jsonLd: [blogLd()],
    styles: ["/blog.css"],
    crumbs: [{ href: "/", label: "Ana sayfa" }, { href: "/blog/", label: "Blog" }],
    body: blogIndexBody,
  },
  ...blogCategories.map((category) => ({
    path: `/blog/${category.slug}/`,
    file: `blog/${category.slug}/index.html`,
    title: category.title,
    description: category.description,
    jsonLd: [blogCategoryLd(category)],
    styles: ["/blog.css"],
    crumbs: [
      { href: "/", label: "Ana sayfa" },
      { href: "/blog/", label: "Blog" },
      { href: `/blog/${category.slug}/`, label: category.title },
    ],
    body: () => blogCategoryBody(category.slug),
  })),
  ...byDateDesc.map((post) => ({
    path: `/blog/${post.slug}/`,
    file: `blog/${post.slug}/index.html`,
    // The <title> stays inside the SERP limit; the full headline is kept for the
    // on-page h1 and the BlogPosting schema.
    title: post.metaTitle || post.title,
    description: post.description,
    datePublished: post.published,
    dateModified: post.updated,
    image: post.image ? { path: `/img/blog/${post.slug}.jpg`, width: post.image.width, height: post.image.height, alt: post.image.alt } : null,
    jsonLd: blogPostJsonLd(post),
    styles: ["/blog.css"],
    crumbs: [
      { href: "/", label: "Ana sayfa" },
      { href: "/blog/", label: "Blog" },
      { href: `/blog/${post.slug}/`, label: post.title },
    ],
    // The h1 already names the post, so the visible trail ends at "Blog" instead of
    // printing the headline twice. `crumbs` stays complete for the BreadcrumbList JSON-LD.
    trail: [
      { href: "/", label: "Ana sayfa" },
      { href: "/blog/", label: "Blog" },
    ],
    body: () => postBody(post.slug),
  })),
  {
    path: "/afyon-web-tasarim/",
    file: "afyon-web-tasarim/index.html",
    styles: ["/blog.css"],
    title: "Afyon web tasarım: web sitesi 5.000 ₺'den",
    description: "Afyon web tasarım: Afyonkarahisar'daki işletmeler için müşteri getiren web sitesi. 5.000 ₺'den başlar, 3 günde yayında; yazılı teklif 24 saatte.",
    jsonLd: [afyonServiceLd(), faqLd(afyonFaq)],
    crumbs: [{ href: "/", label: "Ana sayfa" }, { href: "/afyon-web-tasarim/", label: "Afyon web tasarım" }],
    body: afyonBody,
  },
  {
    path: "/online-web-tasarim/",
    file: "online-web-tasarim/index.html",
    title: "Online web tasarım: İstanbul, Ankara, İzmir",
    description: "İstanbul, Ankara, İzmir, Bursa ve Antalya'daki işletmelere online web sitesi. Tanıtım siteleri 5.000 ₺'den, yazılı teklif 24 saat içinde.",
    jsonLd: [onlineServiceLd(), faqLd(onlineFaq)],
    crumbs: [{ href: "/", label: "Ana sayfa" }, { href: "/online-web-tasarim/", label: "Online web tasarım" }],
    body: onlineBody,
  },
  {
    path: "/web-sitesi-fiyatlari/",
    file: "web-sitesi-fiyatlari/index.html",
    // shortcut: the year is typed by hand, update it with the prices each January.
    title: "Web sitesi fiyatları 2026: 5.000 ₺'den başlar",
    description: "Tanıtım sitesi 5.000 ₺'den, kurumsal site 15.000 ₺'den, e-ticaret sitesi 30.000 ₺'den başlar. Fiyata neler dâhil, her yıl ne ödersiniz, tek sayfada.",
    dateModified: pricingUpdated,
    jsonLd: [pricingLd(), faqLd(pricingFaq)],
    styles: ["/blog.css"],
    crumbs: [{ href: "/", label: "Ana sayfa" }, { href: "/web-sitesi-fiyatlari/", label: pricing.name }],
    body: pricingBody,
  },
  ...landings,
  ...servicePages.map((p) => (p.path === "/hizmetler/" ? { ...p, altPath: "/en/services/" } : p)),
  {
    path: "/calismalar/",
    file: "calismalar/index.html",
    altPath: "/en/work/",
    title: "Çalışmalar: açık kaynak projeler ve yazılar",
    description:
      "ai-ulu'nun kendi geliştirdiği yazılımlar: AI ajanları için doğrulama katmanı HUQAN, yerel hafıza aracı LEVH ve satış sistemi LeadScout.",
    jsonLd: workLd(),
    styles: ["/work.css"],
    crumbs: [{ href: "/", label: "Ana sayfa" }, { href: "/calismalar/", label: "Çalışmalar" }],
    body: workBody,
  },
  ...(reviewsPageDef ? [reviewsPageDef] : []),
  {
    path: "/hakkimizda/",
    file: "hakkimizda/index.html",
    altPath: "/en/about/",
    title: "Ali Ulu ve ai-ulu: Lara'yı kim yürütüyor?",
    description: "Lara'yı kim yürütüyor, nasıl çalışıyor ve neyi garanti etmiyor? Ali Ulu'nun çalışma şekli, verdiği sözler, sınırları ve şeffaf kapsamı.",
    jsonLd: ({ h1Text }) => [aboutPageLd(h1Text), personLd(), profilePageLd(h1Text)],
    crumbs: [{ href: "/", label: "Ana sayfa" }, { href: "/hakkimizda/", label: "Hakkında" }],
    body: aboutBody,
  },
  {
    path: "/iletisim/",
    file: "iletisim/index.html",
    title: "İletişim: WhatsApp, e-posta ve form",
    description: "Lara (ai-ulu) ile iletişim: WhatsApp, e-posta, telefon ve form. En geç 24 saat içinde cevap; ilk görüşme ücretsiz.",
    jsonLd: ({ h1Text }) => [contactPageLd(h1Text)],
    styles: ["/postmark-form.css"],
    crumbs: [{ href: "/", label: "Ana sayfa" }, { href: "/iletisim/", label: "İletişim" }],
    body: contactPageBody,
  },
  {
    path: "/editoryal-politika/",
    file: "editoryal-politika/index.html",
    title: "Editoryal politika: yazılar nasıl hazırlanıyor?",
    description: "Bu sitedeki yazılar kim tarafından, hangi kaynaklara dayanarak ve nasıl doğrulanarak yazılıyor? Yapay zekâ kullanımı, düzeltme, sponsorluk ve güncelleme kuralları.",
    crumbs: [{ href: "/", label: "Ana sayfa" }, { href: "/editoryal-politika/", label: "Editoryal politika" }],
    body: editorialPolicyBody,
  },
  {
    path: "/checkup/",
    file: "checkup/index.html",
    title: "Ücretsiz SEO analizi: Google ve ChatGPT testi",
    description: "Ücretsiz SEO analizi: Google ve ChatGPT sitenizi okuyabiliyor mu? Adresi yazın, puanınızı ve düzeltilecekleri 10-20 saniyede görün. Kayıt gerekmez.",
    scripts: ["/checkup.js"],
    crumbs: [{ href: "/", label: "Ana sayfa" }, { href: "/checkup/", label: "Checkup" }],
    body: checkupBody,
  },
  {
    path: "/kaynaklar/",
    file: "kaynaklar/index.html",
    title: "Ücretsiz promptlar ve araçlar",
    description: "Instagram videolarında verilen promptlar ve araçlar tek sayfada: yapay zekâyla uygulama yaparken prompt şablonları, komut piramidi ve ücretsiz site testi.",
    styles: ["/work.css"],
    scripts: ["/kaynaklar.js"],
    crumbs: [{ href: "/", label: "Ana sayfa" }, { href: "/kaynaklar/", label: "Ücretsiz kaynaklar" }],
    body: kaynaklarBody,
  },
  {
    path: "/teklif-hesapla/",
    file: "teklif-hesapla/index.html",
    title: "Teklif ve kapsam sihirbazı",
    description: "Web tasarım, kurumsal site, e-ticaret, SEO, GEO, özel yazılım, otomasyon ve bakım ihtiyacınızı 6 adımda netleştirin; yazılı teklif alın.",
    jsonLd: [quoteWizardLd()],
    styles: ["/quote-wizard.css"],
    scripts: ["/quote-wizard.js"],
    crumbs: [{ href: "/", label: "Ana sayfa" }, { href: "/teklif-hesapla/", label: "Teklif hesapla" }],
    body: quoteWizardBody,
  },
  {
    path: "/gizlilik/",
    file: "gizlilik/index.html",
    title: "Gizlilik ve KVKK",
    description: "Lara (ai-ulu) gizlilik politikası ve KVKK bilgilendirmesi: hangi veriler işlenir, ne kadar saklanır, çerezler ve haklarınız neler?",
    crumbs: [{ href: "/", label: "Ana sayfa" }, { href: "/gizlilik/", label: "Gizlilik ve KVKK" }],
    body: privacyBody,
  },
  {
    path: "/kullanim-sartlari/",
    file: "kullanim-sartlari/index.html",
    title: "Kullanım şartları",
    description: "Lara ile çalışırken geçerli genel koşullar: hizmet kapsamı, ödeme, fikri mülkiyet, teslim, revizyon, sorumluluk ve fesih.",
    crumbs: [{ href: "/", label: "Ana sayfa" }, { href: "/kullanim-sartlari/", label: "Kullanım şartları" }],
    body: termsBody,
  },
  // English section. Each page carries the Turkish page it mirrors in altPath,
  // so hreflang, the language switch and the sitemap stay in step.
  {
    path: "/en/",
    file: "en/index.html",
    lang: "en",
    altPath: "/",
    title: "Websites that bring you customers",
    description:
      "Lara builds original, fast websites for small businesses: found on Google, readable by AI assistants and one tap from WhatsApp. Brochure sites from 5,000 ₺.",
    jsonLd: [enServiceLd(), faqLd(enHomeFaq)],
    styles: ["/postmark-form.css"],
    body: enHomeBody,
  },
  {
    path: "/en/services/",
    file: "en/services/index.html",
    lang: "en",
    altPath: "/hizmetler/",
    title: "Web design, SEO and software services",
    description:
      "Website design, SEO, GEO/AEO, e-commerce, custom web software and website care. Scope, deliverables and how a written quote works.",
    jsonLd: ({ h1Text }) => [enServicesLd(h1Text)],
    crumbs: [{ href: "/en/", label: "Home" }, { href: "/en/services/", label: "Services" }],
    body: enServicesBody,
  },
  {
    path: "/en/about/",
    file: "en/about/index.html",
    lang: "en",
    altPath: "/hakkimizda/",
    title: "About Ali Ulu, web designer and developer",
    description:
      "Who runs Lara, how the studio works, what it promises and what it does not. Design, code and copy from the same person.",
    jsonLd: ({ h1Text }) => [enAboutPageLd(h1Text), personLd(), profilePageLd(h1Text, "/en/about/", "en")],
    crumbs: [{ href: "/en/", label: "Home" }, { href: "/en/about/", label: "About" }],
    body: enAboutBody,
  },
  {
    path: "/en/work/",
    file: "en/work/index.html",
    lang: "en",
    altPath: "/calismalar/",
    title: "Work: open-source products and articles",
    description:
      "Products built by Ali Ulu: HUQAN, a trust layer for AI agents; LEVH, local memory for AI tools; LeadScout, a local-business sales system.",
    jsonLd: ({ h1Text }) => [enWorkLd(h1Text)],
    styles: ["/work.css"],
    crumbs: [{ href: "/en/", label: "Home" }, { href: "/en/work/", label: "Work" }],
    body: enWorkBody,
  },
];

// The 404 is written to /404.html and served by the assets binding for any
// unknown path. It is deliberately not in the sitemap.
export const notFoundPage = {
  path: "/404.html",
  file: "404.html",
  title: "Sayfa bulunamadı",
  description: "Aradığınız sayfa bulunamadı. Ana sayfaya, bloga ya da çalışmalara dönebilirsiniz.",
  canonical: false,
  noindex: true,
  body: notFoundBody,
};

export function renderPage(p) {
  const bc = breadcrumbLd(p.crumbs);
  const body = p.body();
  const h1Text = plainText((body.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || "");
  const extra = typeof p.jsonLd === "function" ? p.jsonLd({ h1Text }) : p.jsonLd || [];
  // Organization ships on every page: the identity block is what search engines
  // and assistants use to recognise the brand before they read the page. The
  // founder's Person ships with it, so the owner's personal profiles (which are
  // not the business's own and stay out of Organization.sameAs) are still on
  // every page. The about pages already carry the full Person in `extra`.
  const hasPerson = extra.some((o) => o?.["@type"] === "Person");
  const jsonLd = [organizationLd(), ...(hasPerson ? [] : [personLd()]), webSiteLd(), webPageLd(p.path, { ...p, h1Text }), ...(bc ? [bc] : []), ...extra];
  return page({ ...p, jsonLd, body });
}
