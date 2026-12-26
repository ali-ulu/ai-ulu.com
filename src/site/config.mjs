export const site = {
  name: "Lara",
  // Lara is a brand of the company ai-ulu (owner decision 2026-12-01); the domain stays ai-ulu.com.
  company: "ai-ulu",
  owner: "Ali Ulu",
  url: "https://ai-ulu.com",
  email: "aliulu@ai-ulu.com",
  lang: "tr",
  title: "Lara (ai-ulu): müşteri getiren web siteleri",
  description:
    "ai-ulu'nun web tasarım markası Lara: Google'da ve yapay zekâ aramalarında görünen, WhatsApp'a bağlı, özgün tasarımlı işletme siteleri.",
  phone: "+905079581642",
  // Non-breaking spaces keep the number on one line; a telephone should never wrap.
  phoneDisplay: "+90\u00a0507\u00a0958\u00a016\u00a042",
  whatsapp: "https://wa.me/905079581642",
  // Local SEO signals. Left empty on purpose: fill them and they appear in the
  // ProfessionalService JSON-LD (see pages.mjs). Empty values are omitted, so no
  // placeholder data ever goes live.
  address: { streetAddress: "", addressLocality: "", postalCode: "", addressCountry: "TR" },
  // Service-area business: no shopfront, so no address to publish. Each place
  // listed here becomes areaServed in the JSON-LD, and links to its own page on
  // the home page once that page exists.
  serviceAreas: ["Afyonkarahisar", "İstanbul", "Ankara", "İzmir", "Mersin", "Bursa", "Antalya", "Gaziantep", "Konya", "Kayseri", "Adana", "Eskişehir", "Denizli", "Diyarbakır", "Alanya", "Türkiye"],
  // Google İşletme Profili (Maps) bağlantısı. Profil onaylanana kadar boş: hiçbir
  // yere gitmeyen bir bağlantı, bağlantı olmamasından kötüdür. Dolu olduğunda
  // ProfessionalService JSON-LD'sine hasMap olarak girer.
  gbpUrl: "",
  // Müşteri yorumları, teslimden sonra toplanır. Liste boşken aggregateRating
  // yayınlanmaz ve /yorumlar/ sayfası üretilmez; böylece olmayan bir puan
  // hiçbir zaman siteye giremez. Ortalama, bu listeden hesaplanır.
  // Biçim: { author, rating (1-5), date (YYYY-MM-DD), body, service }
  reviews: [],
  priceRange: "5.000 ₺'den başlar",
  // Shown on the packages section when set ("Tanıtım siteleri X'den başlar").
  // Left empty on purpose: a real number beats a placeholder, so nothing ships
  // until the owner fills it in.
  priceFrom: "5.000 ₺'den",
  // The same number as an integer: schema.org Offer.price must be numeric, so it
  // cannot reuse the display string.
  priceFromAmount: 5000,
  // Owner-approved starting prices, 2026-12-24.
  corporatePriceFrom: "15.000 ₺'den",
  corporatePriceFromAmount: 15000,
  geoPriceFrom: "15.000 ₺'den",
  geoPriceFromAmount: 15000,
  ecommercePriceFrom: "30.000 ₺'den",
  ecommercePriceFromAmount: 30000,
  // What the owner does, in the words used on the about page and in the Person
  // schema. Kept short so it reads the same everywhere.
  ownerTitle: "Web sitesi tasarımcısı ve geliştiricisi",
  knowsAbout: ["Web sitesi tasarımı", "Web uygulamaları", "Arama motoru optimizasyonu", "Yapay zekâ aramalarında görünürlük"],
  // Profiles of the brand itself (Lara / ai-ulu). They feed the Organization and
  // ProfessionalService sameAs, which schema.org reads as "this business is also
  // this page". Only profiles the brand actually owns; a personal account here
  // would tell search engines the person and the business are one entity.
  sameAs: [
    "https://www.instagram.com/lara.cinematic/",
  ],
  // The owner's personal profiles. They feed the Person sameAs only.
  ownerSameAs: [
    "https://www.linkedin.com/in/aliulu777/",
    "https://github.com/ali-ulu",
  ],
  // Cloudflare Turnstile site key. Empty = the widget is not rendered and the CSP
  // stays 'self'-only. Set it (and the worker's TURNSTILE_SECRET) to switch on
  // the CAPTCHA on the lead form.
  turnstileSiteKey: "",
  // Cloudflare Web Analytics beacon token. Empty = no analytics script is emitted.
  // The token is public (it appears in page source). CSP already allows
  // static.cloudflareinsights.com; check.mjs allows this exact beacon.
  cfAnalyticsToken: "ce3724575810445d9b48ea3e2f332804",
  // Google Tag Manager container (GA4 stream for ai-ulu.com). Empty = no tag is emitted.
  // Public id. consent.js loads it only after the visitor accepts; build.mjs allows the Google hosts in the CSP.
  gtmId: "GTM-M9Q6T6RF",
  // Bump when the site content changes; feeds dateModified in JSON-LD, the
  // og:updated_time meta tag and sitemap lastmod.
  updated: "2026-12-22",
  // IndexNow key: the build writes /<key>.txt so Bing and Yandex accept our
  // submissions. Rotate by replacing this value.
  indexNowKey: "bec0a65e610429c17aa2c0cce8902c60",
};

// wa.me with a prefilled message. Every WhatsApp link on the site goes through
// this, so the number and the opening line live in one place.
export function waLink(text) {
  return text ? `${site.whatsapp}?text=${encodeURIComponent(text)}` : site.whatsapp;
}
