import { site } from "../config.mjs";
import { budgets } from "./site-content.mjs";

// Verified pricing rules only. Keep unverified services null so no invented
// price band or arbitrary estimate can ship to visitors.
export const DEFAULT_PRICING_RULES = Object.freeze({
  "web-tasarim": Object.freeze({
    verified: true,
    startingFromAmount: site.priceFromAmount,
    startingFromLabel: site.priceFrom,
    note: `Tanıtım siteleri ${site.priceFrom} başlar, KDV hariç. Kesin ücret, kapsam görüşmesinden sonra yazılı teklifte netleşir.`,
  }),
  "kurumsal-web": Object.freeze({
    verified: true,
    startingFromAmount: site.corporatePriceFromAmount,
    startingFromLabel: site.corporatePriceFrom,
    note: `5-8 sayfalık kurumsal site ${site.corporatePriceFrom} başlar, KDV hariç. Kesin ücret, kapsam görüşmesinden sonra yazılı teklifte netleşir.`,
  }),
  "e-ticaret": Object.freeze({
    verified: true,
    startingFromAmount: site.ecommercePriceFromAmount,
    startingFromLabel: site.ecommercePriceFrom,
    note: `E-ticaret sitesi ${site.ecommercePriceFrom} başlar, KDV hariç. Kesin ücret, kapsam görüşmesinden sonra yazılı teklifte netleşir.`,
  }),
});

export const UNVERIFIED_PRICING_NOTE = "Kapsam görüşmesinden sonra yazılı teklif.";

export function resolvePricingGuidance(serviceId, rules = DEFAULT_PRICING_RULES) {
  const rule = serviceId && rules ? rules[serviceId] : null;
  if (rule && rule.verified === true && Number.isFinite(rule.startingFromAmount) && rule.startingFromAmount > 0) {
    return {
      verified: true,
      startingFromAmount: rule.startingFromAmount,
      startingFromLabel: rule.startingFromLabel || `${rule.startingFromAmount} ₺'den`,
      note: rule.note || `${rule.startingFromLabel || `${rule.startingFromAmount} ₺'den`} başlar. ${UNVERIFIED_PRICING_NOTE}`,
    };
  }
  return {
    verified: false,
    startingFromAmount: null,
    startingFromLabel: "",
    note: UNVERIFIED_PRICING_NOTE,
  };
}

export const TIMELINE_OPTIONS = [
  { value: "acil", label: "Mümkün olan en kısa sürede (1-2 hafta)" },
  { value: "1-ay", label: "1 ay içinde" },
  { value: "1-3-ay", label: "1-3 ay içinde" },
  { value: "esnek", label: "Zamanım esnek" },
  { value: "kararsiz", label: "Henüz karar vermedim" },
];

export const WIZARD_BUDGETS = [
  ...budgets,
  { value: "kararsiz", label: "Henüz karar vermedim" },
];

export const WIZARD_SERVICES = [
  {
    id: "web-tasarim",
    label: "Web tasarım",
    short: "Tanıtım sitesi veya mevcut siteyi geliştirme",
    goals: [
      { value: "telefon-whatsapp", label: "Telefondan ve WhatsApp'tan daha fazla müşteri almak" },
      { value: "kurumsal-vitrin", label: "İşletmeyi güvenilir ve anlaşılır biçimde tanıtmak" },
      { value: "teklif-toplama", label: "Siteden doğrudan teklif veya randevu talebi toplamak" },
      { value: "mevcut-yenileme", label: "Mevcut siteyi hızlandırmak ve yenilemek" },
      { value: "bilmiyorum", label: "Bilmiyorum, görüşmede netleştirelim" },
    ],
    questions: [
      {
        id: "mode",
        label: "Yeni bir site mi yapılacak, mevcut site mi yenilenecek?",
        why: "Sıfırdan kurulum ile mevcut içeriği koruyarak yenilemenin planı farklıdır.",
        type: "radio",
        options: [
          { value: "yeni", label: "Yeni web sitesi" },
          { value: "yenileme", label: "Mevcut site yenileme" },
          { value: "kararsiz", label: "Henüz karar vermedim" },
        ],
      },
      {
        id: "primary_action",
        label: "Ziyaretçiden beklediğiniz temel adım nedir?",
        why: "Sayfa düzeni ve butonlar bu ana hedefe göre kurulur.",
        type: "radio",
        options: [
          { value: "telefon", label: "Doğrudan telefon araması" },
          { value: "whatsapp", label: "WhatsApp mesajı" },
          { value: "tanitim", label: "Hizmet/ürün tanıtımı" },
          { value: "teklif", label: "Form ile teklif toplama" },
          { value: "bilmiyorum", label: "Bilmiyorum" },
        ],
      },
      {
        id: "page_count",
        label: "Yaklaşık kaç sayfa düşünüyorsunuz?",
        why: "Sayfa sayısı tasarım, metin ve geliştirme süresini doğrudan belirler.",
        type: "radio",
        options: [
          { value: "tek-sayfa", label: "Tek sayfa tanıtım" },
          { value: "2-5", label: "2-5 sayfa" },
          { value: "6-12", label: "6-12 sayfa" },
          { value: "12+", label: "12 sayfadan fazla" },
          { value: "bilmiyorum", label: "Bilmiyorum" },
        ],
      },
      {
        id: "assets_ready",
        label: "İçerik (metin) ve fotoğraflarınız hazır mı?",
        why: "Metin ve görsel hazırlığı gerekip gerekmediğini kapsamda netleştiririz.",
        type: "radio",
        options: [
          { value: "hazir", label: "Evet, hazır" },
          { value: "kismen", label: "Kısmen hazır" },
          { value: "destek-gerekli", label: "Hayır, birlikte hazırlanmalı" },
          { value: "bilmiyorum", label: "Henüz karar vermedim" },
        ],
      },
    ],
    examples: [
      "Diş kliniğimiz için mobil uyumlu, tedavi sayfaları olan ve WhatsApp'a yönlendiren bir site istiyoruz.",
      "Mevcut sitemiz çok eski. Hizmetlerimizi sade biçimde anlatan hızlı bir tanıtım sitesine geçmek istiyoruz.",
      "Yeni açtığımız işletme için tek sayfa tanıtım ve Google Haritalar uyumlu iletişim sayfası gerekiyor.",
    ],
  },
  {
    id: "kurumsal-web",
    label: "Kurumsal web / katalog",
    short: "Firma tanıtımı, ürün kataloğu ve B2B teklif akışı",
    goals: [
      { value: "kurumsal-guven", label: "Firma geçmişini, belgeleri ve kapasiteyi güvenilir sunmak" },
      { value: "urun-katalogu", label: "Ürünleri teknik özellikleri ve ölçüleriyle sergilemek" },
      { value: "b2b-teklif", label: "Bayi veya kurumsal alıcılardan teklif talebi toplamak" },
      { value: "ihracat", label: "Yurt dışı müşteriler için çok dilli görünürlük kurmak" },
      { value: "bilmiyorum", label: "Bilmiyorum, birlikte belirleyelim" },
    ],
    questions: [
      {
        id: "sector",
        label: "Hangi sektörde faaliyet gösteriyorsunuz?",
        why: "Üretim, toptan satış ve profesyonel hizmet sitelerinin bilgi mimarisi farklıdır.",
        type: "radio",
        options: [
          { value: "uretim-sanayi", label: "Üretim / Sanayi / Mermer" },
          { value: "toptan-dagitim", label: "Toptan satış / Dağıtım" },
          { value: "insaat-mimarlik", label: "İnşaat / Mimarlık / Mühendislik" },
          { value: "hizmet-danismanlik", label: "Danışmanlık / Sağlık / Hukuk / Eğitim" },
          { value: "diger", label: "Diğer / Görüşmede paylaşacağım" },
        ],
      },
      {
        id: "catalog_size",
        label: "Sayfa veya ürün grubu sayısı yaklaşık ne kadar?",
        why: "Katalog ve kategori derinliği veri yapısını belirler.",
        type: "radio",
        options: [
          { value: "5-10-sayfa", label: "5-10 kurumsal sayfa" },
          { value: "10-50-urun", label: "10-50 ürün / hizmet grubu" },
          { value: "50-250-urun", label: "50-250 ürün" },
          { value: "250+", label: "250'den fazla ürün" },
          { value: "bilmiyorum", label: "Bilmiyorum" },
        ],
      },
      {
        id: "multilang",
        label: "Çoklu dil gerekli mi?",
        why: "Yabancı dil sayısı hem sayfa yapısını hem çeviri yönetimini etkiler.",
        type: "radio",
        options: [
          { value: "tek-dil", label: "Yalnızca Türkçe" },
          { value: "tr-en", label: "Türkçe + İngilizce" },
          { value: "3-dil", label: "3 veya daha fazla dil" },
          { value: "kararsiz", label: "Henüz karar vermedim" },
        ],
      },
      {
        id: "catalog_features",
        label: "PDF katalog, teklif formu veya teknik özellik tabloları gerekli mi?",
        why: "Alıcının karar verirken ihtiyaç duyduğu belgeleri ve formları planlarız.",
        type: "checkbox",
        options: [
          { value: "pdf-katalog", label: "İndirilebilir PDF katalog" },
          { value: "teklif-formu", label: "Ürüne özel teklif isteme formu" },
          { value: "teknik-ozellik", label: "Ölçü ve teknik özellik tablosu" },
          { value: "bilmiyorum", label: "Henüz karar vermedim" },
        ],
      },
    ],
    examples: [
      "Mermer üretim firmamız için Türkçe ve İngilizce ürün kataloğu ve proje bazlı teklif formu istiyoruz.",
      "Toptan gıda dağıtımı yapıyoruz. Bayilerin ürünleri kategori ve koli bazında görüp teklif isteyebileceği bir site gerekiyor.",
      "Mühendislik firmamız için kurumsal tanıtım, tamamlanan işler ve indirilebilir teknik broşür alanı istiyoruz.",
    ],
  },
  {
    id: "e-ticaret",
    label: "E-ticaret",
    short: "Ürün kataloğu, sepet, ödeme ve sipariş akışı",
    goals: [
      { value: "yeni-magaza", label: "Sıfırdan online satış mağazası açmak" },
      { value: "b2b-siparis", label: "Bayi veya toptan siparişleri web'e taşımak" },
      { value: "altyapi-gecis", label: "Mevcut mağazayı hızlandırmak veya yeni altyapıya taşımak" },
      { value: "donusum-iyilestirme", label: "Sepet, ödeme veya mobil satış akışını düzeltmek" },
      { value: "bilmiyorum", label: "Bilmiyorum, en doğru yapıyı konuşalım" },
    ],
    questions: [
      {
        id: "product_band",
        label: "Ürün sayısı bandınız nedir?",
        why: "Ürün ve varyant hacmi hazır altyapı mı özel kurulum mu gerektiğini netleştirir.",
        type: "radio",
        options: [
          { value: "1-50", label: "1-50 ürün" },
          { value: "51-500", label: "51-500 ürün" },
          { value: "500+", label: "500'den fazla ürün" },
          { value: "bilmiyorum", label: "Bilmiyorum" },
        ],
      },
      {
        id: "sales_model",
        label: "Satış modeliniz hangisi?",
        why: "Bireysel satış ile bayiye özel fiyat/cari kuralları farklıdır.",
        type: "radio",
        options: [
          { value: "b2c", label: "B2C (Bireysel müşteriye satış)" },
          { value: "b2b", label: "B2B (Toptan / Bayi satışı)" },
          { value: "ikisi", label: "Her ikisi de" },
          { value: "kararsiz", label: "Henüz karar vermedim" },
        ],
      },
      {
        id: "integrations",
        label: "Hangi entegrasyonlar gerekiyor?",
        why: "Ödeme, kargo ve fatura entegrasyonları teslim kapsamını belirler.",
        type: "checkbox",
        options: [
          { value: "odeme", label: "Sanal POS / Online ödeme" },
          { value: "kargo", label: "Kargo entegrasyonu" },
          { value: "efatura", label: "E-fatura / Muhasebe" },
          { value: "pazaryeri", label: "Pazaryeri entegrasyonu" },
          { value: "bilmiyorum", label: "Henüz karar vermedim" },
        ],
      },
      {
        id: "existing_store",
        label: "Mevcut bir e-ticaret mağazanız var mı?",
        why: "Veri aktarımı ve URL yönlendirme ihtiyacı buna göre planlanır.",
        type: "radio",
        options: [
          { value: "yok", label: "Hayır, ilk kez kuruyoruz" },
          { value: "var-tasima", label: "Evet var, yenilemek veya taşımak istiyoruz" },
          { value: "var-gelistirme", label: "Evet var, mevcut mağazada sorun çözmek istiyoruz" },
          { value: "bilmiyorum", label: "Bilmiyorum" },
        ],
      },
    ],
    examples: [
      "Yaklaşık 120 giyim ürünümüz var; PayTR ve kargo entegrasyonlu, mobilde hızlı açılan bir mağaza kurmak istiyoruz.",
      "Bayilerimizin giriş yapıp koli bazlı sipariş verebileceği sade bir B2B e-ticaret akışı gerekiyor.",
      "Mevcut mağazamızda ödeme adımı sorunlu ve sayfa yavaş. Altyapıyı gözden geçirip toparlamak istiyoruz.",
    ],
  },
  {
    id: "seo",
    label: "SEO",
    short: "Teknik SEO, yerel görünürlük ve indeksleme iyileştirme",
    goals: [
      { value: "yerel-gorunurluk", label: "Şehir ve Google Haritalar aramalarında görünür olmak" },
      { value: "teknik-duzeltme", label: "İndekslenme, hız ve teknik SEO engellerini temizlemek" },
      { value: "organik-talep", label: "Hizmet arayan kullanıcılardan organik talep almak" },
      { value: "icerik-mimarisi", label: "Arama niyetine uygun hizmet ve rehber sayfaları kurmak" },
      { value: "bilmiyorum", label: "Bilmiyorum, önce teknik durumu görelim" },
    ],
    questions: [
      {
        id: "has_site",
        label: "Mevcut bir web siteniz var mı?",
        why: "SEO çalışması mevcut alan adı ve Search Console verileri üzerinden başlar.",
        type: "radio",
        options: [
          { value: "var", label: "Evet, yayında bir sitemiz var" },
          { value: "yeni-kurulacak", label: "Hayır, yeni site ile birlikte planlıyoruz" },
          { value: "bilmiyorum", label: "Emin değilim / erişim durumunu bilmiyorum" },
        ],
      },
      {
        id: "target_region",
        label: "Hedef bölgeniz neresi?",
        why: "Yerel işletme SEO'su ile Türkiye geneli rekabetin çalışma planı farklıdır.",
        type: "radio",
        options: [
          { value: "tek-sehir", label: "Tek şehir / ilçe" },
          { value: "birkaç-sehir", label: "Birden fazla şehir" },
          { value: "turkiye", label: "Türkiye geneli" },
          { value: "yurtdisi", label: "Yurt dışı / Çok dilli" },
          { value: "kararsiz", label: "Henüz karar vermedim" },
        ],
      },
      {
        id: "seo_focus",
        label: "Öncelikli ihtiyacınız hangileri?",
        why: "Teknik düzeltme, yerel profil ve içerik adımlarını önceliklendiririz.",
        type: "checkbox",
        options: [
          { value: "teknik-seo", label: "Teknik SEO (indeks, hız, şema)" },
          { value: "yerel-seo", label: "Yerel SEO ve Google İşletme Profili" },
          { value: "icerik", label: "Hizmet sayfaları ve içerik planı" },
          { value: "bilmiyorum", label: "Bilmiyorum, analizle belirleyelim" },
        ],
      },
      {
        id: "cadence",
        label: "Tek seferlik çalışma mı, düzenli takip mi düşünüyorsunuz?",
        why: "Kapsam ve teslim takvimi çalışma modeline göre hazırlanır.",
        type: "radio",
        options: [
          { value: "tek-seferlik", label: "Tek seferlik teknik analiz ve düzeltme" },
          { value: "duzenli", label: "Aylık düzenli takip ve geliştirme" },
          { value: "kararsiz", label: "Henüz karar vermedim" },
        ],
      },
    ],
    examples: [
      "Sitemiz yayında ama Google'da hizmet adımızla görünmüyoruz. Teknik engelleri ve yerel SEO eksiklerini düzeltmek istiyoruz.",
      "Google Haritalar profilimiz ve site sayfalarımız uyumsuz. Tek seferlik kapsamlı teknik inceleme istiyoruz.",
      "E-ticaret sitemizde kategori sayfaları indekslenmiyor, Search Console hatalarını çözmek istiyoruz.",
    ],
  },
  {
    id: "geo-aeo",
    label: "GEO / AEO",
    short: "Yapay zekâ aramalarına teknik erişim ve kaynak hazırlığı",
    goals: [
      { value: "ai-erisim", label: "Yapay zekâ tarayıcılarının siteyi hatasız okumasını sağlamak" },
      { value: "varlik-tutarliligi", label: "Marka, hizmet ve iletişim bilgilerini şema ile netleştirmek" },
      { value: "kaynak-icerik", label: "Soru-cevap ve kaynak niteliğindeki içerik yapısını kurmak" },
      { value: "business-hub", label: "ChatGPT Business Hub ve doğrulama süreçlerini tamamlamak" },
      { value: "bilmiyorum", label: "Bilmiyorum, önce checkup bulgularına bakalım" },
    ],
    questions: [
      {
        id: "ai_platforms",
        label: "Hangi yapay zekâ aramalarında doğru okunmak istiyorsunuz?",
        why: "Her sistemin tarayıcı erişimi ve kaynak değerlendirme sinyalleri farklıdır.",
        type: "checkbox",
        options: [
          { value: "chatgpt", label: "ChatGPT Search / Business Hub" },
          { value: "google-ai", label: "Google AI Overviews / Gemini" },
          { value: "perplexity", label: "Perplexity / Claude" },
          { value: "hepsi", label: "Tümü / Henüz karar vermedim" },
        ],
      },
      {
        id: "has_site",
        label: "Mevcut web sitenizin durumu nedir?",
        why: "GEO çalışması HTML okunabilirliği ve sunucu yanıtı üzerinden ölçülür.",
        type: "radio",
        options: [
          { value: "var", label: "Yayında bir sitemiz var" },
          { value: "yeni", label: "Yeni site ile birlikte GEO temeli kurmak istiyoruz" },
          { value: "bilmiyorum", label: "Emin değilim" },
        ],
      },
      {
        id: "geo_focus",
        label: "Hangi alanlarda desteğe ihtiyacınız var?",
        why: "Teknik erişim, yapılandırılmış veri ve içerik kalitesi ayrı adımlardır.",
        type: "checkbox",
        options: [
          { value: "teknik-erisim", label: "Teknik erişim (robots.txt, SSR, tarayıcı izinleri)" },
          { value: "icerik-yapisi", label: "İçerik ve soru-cevap kaynak blokları" },
          { value: "varlik-sema", label: "Varlık tutarlılığı ve JSON-LD şema" },
          { value: "bilmiyorum", label: "Bilmiyorum, test sonucuna göre belirleyelim" },
        ],
      },
    ],
    examples: [
      "ChatGPT'de sektörümüz sorulduğunda sitemiz okunmuyor. Bot erişimi ve JSON-LD şemalarını düzeltmek istiyoruz.",
      "Checkup testinde GEO puanımız düşük çıktı. Eksik teknik sinyalleri ve içerik yapısını toparlamak istiyoruz.",
      "ChatGPT Business Hub alan adı doğrulaması ve kaynak sayfalarının kurulumunda destek arıyoruz.",
    ],
  },
  {
    id: "ozel-yazilim",
    label: "Özel yazılım",
    short: "Panel, portal, kullanıcı rolleri ve özel web uygulaması",
    goals: [
      { value: "excel-donusum", label: "Excel veya dağınık takip dosyalarını web paneline taşımak" },
      { value: "musteri-portal", label: "Müşteri veya bayi girişli takip portalı kurmak" },
      { value: "onay-akisi", label: "Rol, yetki ve onay adımları olan iç operasyon paneli kurmak" },
      { value: "mvp-urun", label: "Yeni bir dijital ürünün ilk sürümünü (MVP) geliştirmek" },
      { value: "bilmiyorum", label: "Hazır araç mı özel yazılım mı gerekir, konuşalım" },
    ],
    questions: [
      {
        id: "workflow",
        label: "Hangi iş akışı çözülecek?",
        why: "Önce hazır araçla çözülüp çözülemeyeceğini, çözülemiyorsa çekirdek akışı belirleriz.",
        type: "radio",
        options: [
          { value: "teklif-siparis", label: "Teklif / Sipariş / İş takibi" },
          { value: "musteri-bayi", label: "Müşteri veya bayi portalı" },
          { value: "randevu-basvuru", label: "Randevu / Başvuru / Onay yönetimi" },
          { value: "stok-saha", label: "Stok / Saha / Operasyon takibi" },
          { value: "diger", label: "Diğer / Bilmiyorum" },
        ],
      },
      {
        id: "roles",
        label: "Yaklaşık kaç kullanıcı veya rol olacak?",
        why: "Yetki katmanları ve ekran ayrımı rol sayısına göre tasarlanır.",
        type: "radio",
        options: [
          { value: "tek-yonetici", label: "Yalnızca tek yönetici / küçük ekip (1-5 kişi)" },
          { value: "coklu-rol", label: "2-3 farklı rol (ör. yönetici, ekip, müşteri)" },
          { value: "genis-ekip", label: "4+ rol veya çok sayıda dış kullanıcı" },
          { value: "bilmiyorum", label: "Bilmiyorum" },
        ],
      },
      {
        id: "system_integrations",
        label: "Mevcut sistemlerle entegrasyon gerekli mi?",
        why: "Dış sistem bağlantıları geliştirme ve test kapsamını belirler.",
        type: "checkbox",
        options: [
          { value: "excel-csv", label: "Excel / CSV içe-dışa aktarım" },
          { value: "crm-erp", label: "CRM / ERP / Muhasebe" },
          { value: "odeme-api", label: "Ödeme veya harici API" },
          { value: "yok", label: "Bağımsız çalışacak" },
          { value: "bilmiyorum", label: "Henüz karar vermedim" },
        ],
      },
      {
        id: "core_screens",
        label: "Gerekli temel ekranlar hangileri?",
        why: "İlk sürümde gerçekten gereken ekranları ayırmak maliyeti kontrol eder.",
        type: "checkbox",
        options: [
          { value: "yonetim-paneli", label: "Yönetim ve özet paneli" },
          { value: "form-talep", label: "Başvuru / Talep oluşturma ekranı" },
          { value: "musteri-hesabi", label: "Müşteri / Bayi giriş ekranı" },
          { value: "raporlama", label: "Filtreleme ve raporlama" },
          { value: "bilmiyorum", label: "Bilmiyorum, görüşmede belirleyelim" },
        ],
      },
    ],
    examples: [
      "Teklif ve siparişlerimizi Excel'de takip ediyoruz. Satış ekibi ve yönetici için iki rollü basit bir web paneli istiyoruz.",
      "Müşterilerin dosya yükleyip işlem durumunu görebileceği şifreli bir takip portalı gerekiyor.",
      "Saha ekibinin mobilden form doldurup merkeze onay göndereceği bir iş takip uygulaması planlıyoruz.",
    ],
  },
  {
    id: "otomasyon",
    label: "Otomasyon",
    short: "Tekrarlanan iş akışları, bildirim, randevu ve veri aktarımı",
    goals: [
      { value: "zaman-tasarrufu", label: "Her gün elle yapılan tekrar işleri otomatikleştirmek" },
      { value: "hizli-donus", label: "Gelen taleplere daha hızlı kayıt ve dönüş akışı kurmak" },
      { value: "hata-azaltma", label: "Kopyala-yapıştır kaynaklı veri hatalarını azaltmak" },
      { value: "rapor-bildirim", label: "Otomatik bildirim, hatırlatma veya özet rapor almak" },
      { value: "bilmiyorum", label: "Hangi sürecin otomatikleşebileceğine birlikte bakalım" },
    ],
    questions: [
      {
        id: "repetitive_task",
        label: "Tekrarlanan iş nedir?",
        why: "En çok vakit alan tek bir darboğazla başlamak en hızlı sonucu verir.",
        type: "radio",
        options: [
          { value: "talep-mesaj", label: "Gelen form / WhatsApp / e-posta taleplerini kaydetme" },
          { value: "teklif-belge", label: "Teklif, PDF veya mesaj taslağı hazırlama" },
          { value: "randevu-hatirlatma", label: "Randevu planlama ve hatırlatma" },
          { value: "veri-aktarim", label: "Excel, CRM veya siteler arası veri aktarımı" },
          { value: "diger", label: "Diğer / Bilmiyorum" },
        ],
      },
      {
        id: "monthly_volume",
        label: "Aylık işlem hacmi yaklaşık ne kadar?",
        why: "Hacim, altyapı ve üçüncü taraf limit maliyetlerini öngörmemizi sağlar.",
        type: "radio",
        options: [
          { value: "0-100", label: "Ayda 100 işlemden az" },
          { value: "100-1000", label: "Ayda 100-1.000 işlem" },
          { value: "1000+", label: "Ayda 1.000'den fazla" },
          { value: "bilmiyorum", label: "Bilmiyorum" },
        ],
      },
      {
        id: "current_tools",
        label: "Şu an hangi araçları kullanıyorsunuz?",
        why: "Mevcut araçlarınızı değiştirmeden birbirine bağlamayı önceleriz.",
        type: "checkbox",
        options: [
          { value: "whatsapp", label: "WhatsApp" },
          { value: "eposta", label: "E-posta (Gmail / Outlook / Zoho)" },
          { value: "excel-sheets", label: "Excel / Google E-Tablolar" },
          { value: "crm-web", label: "Web sitesi formu / CRM" },
          { value: "bilmiyorum", label: "Henüz net değil" },
        ],
      },
      {
        id: "time_lost",
        label: "Bu iş ekibinize haftada yaklaşık kaç saat kaybettiriyor?",
        why: "Otomasyonun gerçekten değip değmeyeceğini şeffaf biçimde değerlendiririz.",
        type: "radio",
        options: [
          { value: "1-3-saat", label: "Haftada 1-3 saat" },
          { value: "4-10-saat", label: "Haftada 4-10 saat" },
          { value: "10+-saat", label: "Haftada 10 saatten fazla" },
          { value: "bilmiyorum", label: "Ölçmedim / Bilmiyorum" },
        ],
      },
    ],
    examples: [
      "Web formundan ve WhatsApp'tan gelen talepleri tek tabloda toplayıp bana anında özet bildirim düşmesini istiyorum.",
      "Her hafta Excel'den kopyalayıp müşterilere attığımız durum güncellemelerini otomatikleştirmek istiyoruz.",
      "Randevu talebi gelince takvime işlenip müşteriye onay mesajı gitmesini istiyoruz.",
    ],
  },
  {
    id: "site-yenileme",
    label: "Site yenileme",
    short: "Açılmayan, yavaş veya eski sitenin kurtarılması ve yenilenmesi",
    goals: [
      { value: "kurtarma", label: "Açılmayan veya hata veren siteyi tekrar yayına almak" },
      { value: "hiz-mobil", label: "Mobilde yavaş ve bozuk görünen siteyi düzeltmek" },
      { value: "tasarim-yenileme", label: "Eski tasarımı korunan içeriklerle modernize etmek" },
      { value: "seo-koruma", label: "URL ve Google görünürlüğünü kaybetmeden yenilemek" },
      { value: "bilmiyorum", label: "Önce mevcut sitenin durumunu inceleyelim" },
    ],
    questions: [
      {
        id: "site_up",
        label: "Mevcut siteniz şu an açılıyor mu?",
        why: "Domain/sunucu kesintisi varsa önce acil kurtarma adımı planlanır.",
        type: "radio",
        options: [
          { value: "aciliyor", label: "Evet, açılıyor ama sorunlu veya eski" },
          { value: "acilmiyor", label: "Hayır, açılmıyor veya hata veriyor" },
          { value: "guvenlik-uyarisi", label: "SSL / güvenli değil uyarısı veriyor" },
          { value: "bilmiyorum", label: "Bilmiyorum" },
        ],
      },
      {
        id: "issues",
        label: "Yaşadığınız başlıca sorunlar neler?",
        why: "Sıfırdan yeniden kurulum mu, hedefli düzeltme mi gerektiğini belirler.",
        type: "checkbox",
        options: [
          { value: "yavas", label: "Yavaş açılıyor" },
          { value: "mobil-bozuk", label: "Telefonda düzgün görünmüyor" },
          { value: "form-kirik", label: "Form veya WhatsApp çalışmıyor" },
          { value: "eski-tasarim", label: "Tasarım ve içerik güncelliğini yitirdi" },
          { value: "google-yok", label: "Google'da bulunmuyor" },
          { value: "bilmiyorum", label: "Emin değilim" },
        ],
      },
      {
        id: "renewal_scope",
        label: "Öncelikli ihtiyacınız hangisi?",
        why: "Çalışmayı en acil sonuca göre aşamalandırırız.",
        type: "radio",
        options: [
          { value: "teknik-kurtarma", label: "Önce teknik kurtarma ve erişim" },
          { value: "hiz-seo", label: "Hız ve SEO iyileştirmesi" },
          { value: "tam-yenileme", label: "Tasarımdan koda tam yenileme" },
          { value: "kararsiz", label: "Henüz karar vermedim" },
        ],
      },
    ],
    examples: [
      "Sitemiz bir süredir açılmıyor ve alan adı erişimini bilmiyoruz. Kurtarıp güncel bir tanıtım sitesine geçmek istiyoruz.",
      "Eski WordPress sitemiz çok yavaş ve iletişim formu çalışmıyor. Mevcut içerikleri koruyarak yenilemek istiyoruz.",
      "Checkup testinde hız ve mobil sorunları çıktı. Siteyi baştan temiz kurmak istiyoruz.",
    ],
  },
  {
    id: "web-sitesi-bakim",
    label: "Web sitesi bakımı",
    short: "Yayındaki sitenin erişim, form, yedek ve teknik kontrolleri",
    goals: [
      { value: "duzenli-kontrol", label: "Sitenin, formların ve bağlantıların düzenli kontrol edilmesi" },
      { value: "yedek-guvenlik", label: "Yedekleme, SSL ve alan adı yenileme takibini güvenceye almak" },
      { value: "teknik-guncelleme", label: "Altyapı güncellemelerini ve küçük teknik hataları gidermek" },
      { value: "bilmiyorum", label: "Mevcut altyapıyı inceleyip bakım kapsamını birlikte belirleyelim" },
    ],
    questions: [
      {
        id: "platform",
        label: "Mevcut siteniz hangi altyapıda çalışıyor?",
        why: "Bakım planı ve güncelleme adımları kullanılan altyapıya göre belirlenir.",
        type: "radio",
        options: [
          { value: "wordpress", label: "WordPress / WooCommerce" },
          { value: "ozel-kod", label: "Özel yazılım / Statik site" },
          { value: "hazir-platform", label: "Hazır platform (Shopify, Wix vb.)" },
          { value: "bilmiyorum", label: "Bilmiyorum" },
        ],
      },
      {
        id: "care_items",
        label: "Hangi kontroller ve destekler gerekli?",
        why: "Yalnızca ihtiyacınız olan düzenli kontrolleri kapsama alırız.",
        type: "checkbox",
        options: [
          { value: "erisim-form", label: "Erişim, form ve WhatsApp bağlantısı kontrolü" },
          { value: "yedekleme", label: "Düzenli yedekleme ve geri dönüş planı" },
          { value: "ssl-domain", label: "Alan adı, SSL ve yönlendirme takibi" },
          { value: "guncelleme", label: "Teknik güncellemeler ve hata giderme" },
          { value: "bilmiyorum", label: "Henüz karar vermedim" },
        ],
      },
      {
        id: "care_cadence",
        label: "Nasıl bir bakım düzeni düşünüyorsunuz?",
        why: "Tek seferlik teknik kontrol ile aylık düzenli bakım ayrı planlanır.",
        type: "radio",
        options: [
          { value: "aylik", label: "Aylık düzenli bakım ve özet rapor" },
          { value: "tek-seferlik", label: "Tek seferlik teknik kontrol ve temizlik" },
          { value: "kararsiz", label: "Henüz karar vermedim" },
        ],
      },
      {
        id: "access_ready",
        label: "Hosting, alan adı ve yönetim paneli erişimleriniz hazır mı?",
        why: "Güvenli erişim olmadan bakım sürecine başlanmaz.",
        type: "radio",
        options: [
          { value: "hazir", label: "Evet, tüm erişimler bizde" },
          { value: "kismen", label: "Kısmen var, kontrol edilmesi gerekiyor" },
          { value: "bilmiyorum", label: "Emin değilim / Bilmiyorum" },
        ],
      },
    ],
    examples: [
      "Yayındaki kurumsal sitemizin formları, SSL sertifikası ve yedekleri için aylık düzenli teknik bakım istiyoruz.",
      "Başka bir ekibin kurduğu WordPress sitemizin güncellemeleri ve erişim kontrolleri için destek arıyoruz.",
      "Önce mevcut sitemizin teknik durumunu ve yedek düzenini tek seferlik kontrol ettirmek istiyoruz.",
    ],
  },
];

export const UNSURE_SERVICE = {
  id: "kararsiz",
  label: "Henüz karar vermedim",
  short: "İhtiyacı birkaç soruda birlikte netleştirelim",
  goals: [
    { value: "musteri-bulmak", label: "İnternetten daha fazla müşteri bulmak istiyorum" },
    { value: "mevcut-sorun", label: "Mevcut sitem var ama istediğim sonucu vermiyor" },
    { value: "is-kolaylastirma", label: "İş akışımı dijitalleştirip zaman kazanmak istiyorum" },
    { value: "bilmiyorum", label: "Görüşmede birlikte karar verelim" },
  ],
  questions: [
    {
      id: "current_state",
      label: "Şu an dijitalde hangi durumdasınız?",
      why: "Başlangıç noktanıza göre en sade ve doğru adımı öneririz.",
      type: "radio",
      options: [
        { value: "site-yok", label: "Henüz web sitem yok" },
        { value: "site-var", label: "Web sitem var ama memnun değilim" },
        { value: "surec-var", label: "Web sitem iyi, süreç/yazılım tarafını güçlendirmek istiyorum" },
        { value: "bilmiyorum", label: "Emin değilim" },
      ],
    },
  ],
  examples: [
    "İşletmemiz için nereden başlamamız gerektiğini bilmiyoruz. Mevcut durumumuza göre en doğru kapsamı konuşmak istiyoruz.",
    "Instagram'dan müşteri geliyor ama Google'da yokuz. Nasıl bir yol izlemeliyiz?",
  ],
};

export const ALL_WIZARD_SERVICES = [...WIZARD_SERVICES, UNSURE_SERVICE];

export function findWizardService(id) {
  return ALL_WIZARD_SERVICES.find((s) => s.id === id) || null;
}

export function suggestServiceFromCheckup(checkup) {
  if (!checkup || typeof checkup !== "object") return "web-tasarim";
  const siteScore = Number.isFinite(Number(checkup.site_score)) ? Number(checkup.site_score) : null;
  const geoScore = Number.isFinite(Number(checkup.geo_score)) ? Number(checkup.geo_score) : null;
  if (checkup.reachable === false || siteScore === null) return "site-yenileme";
  if (geoScore !== null && geoScore < 60 && geoScore + 5 < siteScore) return "geo-aeo";
  if (siteScore < 55) return "site-yenileme";
  return "seo";
}

// Human-readable scope summary saved alongside structured answers.
export function buildScopeSummary({ serviceId, goal, answers = {}, timeline = "", budget = "", siteUrl = "", checkup = null }) {
  const svc = findWizardService(serviceId);
  const parts = [];
  if (svc) parts.push(`Hizmet: ${svc.label}`);
  const goalValues = Array.isArray(goal) ? goal : goal ? [goal] : [];
  if (goalValues.length && svc) {
    const labels = goalValues.map((value) => svc.goals.find((item) => item.value === value)?.label || value);
    parts.push(`${goalValues.length > 1 ? "Hedefler" : "Hedef"}: ${labels.join(", ")}`);
  }
  if (svc) {
    for (const q of svc.questions) {
      const val = answers[q.id];
      if (!val || (Array.isArray(val) && !val.length)) continue;
      if (Array.isArray(val)) {
        const labels = val.map((v) => q.options.find((o) => o.value === v)?.label || v);
        parts.push(`${q.label} ${labels.join(", ")}`);
      } else {
        const opt = q.options.find((o) => o.value === val);
        parts.push(`${q.label} ${opt ? opt.label : val}`);
      }
    }
  }
  if (timeline) {
    const t = TIMELINE_OPTIONS.find((item) => item.value === timeline);
    parts.push(`Zaman: ${t ? t.label : timeline}`);
  }
  if (budget) {
    const b = WIZARD_BUDGETS.find((item) => item.value === budget);
    parts.push(`Bütçe: ${b ? b.label : budget}`);
  }
  if (siteUrl) parts.push(`Site: ${siteUrl}`);
  if (checkup && checkup.url) {
    const scores = [
      Number.isFinite(Number(checkup.site_score)) ? `Site ${checkup.site_score}/100` : "",
      Number.isFinite(Number(checkup.geo_score)) ? `GEO ${checkup.geo_score}/100` : "",
    ].filter(Boolean).join(", ");
    parts.push(`Checkup: ${checkup.url}${scores ? ` (${scores})` : ""}`);
  }
  return parts.join(" | ").slice(0, 1200);
}
