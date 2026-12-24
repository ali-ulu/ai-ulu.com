import { site } from "../config.mjs";

// /web-sitesi-fiyatlari/. Own prices come from config; the market ranges are
// other firms' published figures. No invented statistics or prices.

export const priceTable = {
  numeric: true,
  head: ["Site türü", "Başlangıç", "Kime uygun?"],
  rows: [
    ["Tanıtım sitesi", site.priceFrom, "Telefonla ve WhatsApp'tan müşteri isteyen işletme"],
    ["Kurumsal site (5-8 sayfa)", site.corporatePriceFrom, "Hizmetlerini ayrı ayrı anlatan firma"],
    ["E-ticaret sitesi", site.ecommercePriceFrom, "Ürününü kendi sitesinden satacak marka"],
  ],
};

export const included = [
  "**Size özel tasarım:** telefonda rahat okunan, işletmenize göre çizilmiş sayfa düzeni.",
  "**Metin:** hizmetlerinizi müşterinin anlayacağı dille yazarız, fotoğraflarınızı yerleştiririz.",
  "**Google hazırlığı:** hızlı açılan sayfalar, doğru başlıklar, site haritası.",
  "**Ulaşım:** WhatsApp ve telefon tek dokunuşta.",
  "**Teslim:** alan adı sizin adınıza açılır, tasarım ve kod sizin olur.",
];

export const separate = [
  "**Yenilenen giderler:** alan adı, kurumsal e-posta ve bakım.",
  "**Ek sayfa:** her hizmete ayrı sayfa isterseniz kapsam kurumsal siteye döner.",
  "**İkinci dil:** çeviri ve o dilin sayfaları.",
  "**Randevu ya da ödeme sistemi:** kurulum ve bağlantı işi.",
  "**Ürün kataloğu:** ürün sayısına göre hesaplanır.",
];

export const blocks = [
  { p: "Kurumsal sitede her hizmetin kendi sayfası olur; kapsamı [kurumsal web tasarım](/kurumsal-web-tasarim/) sayfasında. [E-ticaret sitesinde](/e-ticaret-sitesi/) bunlara ürün kataloğu, sepet, ödeme ve kargo eklenir. Panel ya da entegrasyon mu gerekiyor? O iş [özel web yazılımı](/ozel-web-yazilimi/) olarak ayrıca fiyatlanır." },
  { h: "Fiyatı ne artırır, ne düşürür?" },
  {
    ul: [
      "**Artırır:** ek sayfa, ikinci dil, randevu, ödeme, ürün kataloğu, başka bir programla bağlantı.",
      "**Düşürür:** az sayfa, metni ve fotoğrafı sizin hazırlamanız, randevu ve ödemeyi sonraya bırakmak.",
    ],
  },
  { p: "Şehir bizde fiyatı değiştirmez, ihtiyacı değiştirir. Örnekler: [İstanbul](/istanbul-web-tasarim/), [Ankara](/ankara-web-tasarim/), [İzmir](/izmir-web-tasarim/), [Antalya](/antalya-web-tasarim/), [Bursa](/bursa-web-tasarim/), [Mersin](/mersin-web-tasarim/) ve [Gaziantep](/gaziantep-web-tasarim/)." },
  { h: "Web sitesi yaptırmak kaç TL? Piyasadaki aralıklar" },
  { p: "Aşağıdaki rakamlar bizim değil, piyasanın. 2026'da yayımlanan sektör rehberlerinden derledim ki elinizdeki teklifi kıyaslayabilesiniz. Web site tasarımı fiyatları; sayfa sayısı, hazır tema veya özel tasarım tercihi, içerik ve işlevlere göre değişir. Tek sayfalık tanıtımla e-ticaret sitesi aynı kapsamda değildir." },
  {
    table: {
      numeric: true,
      head: ["Site türü", "2026 aralığı", "Yenilenen giderler"],
      rows: [
        ["Tek sayfa / landing page", "5.000-40.000 ₺", "Alan adı, barındırma"],
        ["Şablon temelli kurumsal site", "8.000-25.000 ₺", "Alan adı, barındırma, tema lisansı"],
        ["Freelancer kurumsal site (WordPress)", "20.000-60.000 ₺", "Alan adı, barındırma, bakım"],
        ["Ajans, özel tasarım kurumsal", "35.000-250.000 ₺", "Alan adı, barındırma, bakım"],
        ["E-ticaret sitesi", "40.000-450.000 ₺", "Alan adı, barındırma, ödeme sağlayıcı komisyonu"],
        ["Kuruma özel yazılım", "150.000 ₺ ve üzeri", "Sunucu, bakım"],
      ],
    },
  },
  { note: "Kaynak: Kod16, Tasarlab, Comsuite, İşinn ve Piksel & Co'nun 2026'da yayımladığı rehberler. Bunlar tahmini bantlar; resmî bir tarife bulunmaz." },
  { h: "Hazır, kurumsal, profesyonel: neden farklı fiyatlanır?" },
  {
    ul: [
      "**Hazır web sitesi fiyatları** düşüktür, çünkü tasarım bir kez yapılıp çok kez satılır. Aylık ücretli platformlarda ilk ayı değil, üç yılın toplamını karşılaştırın.",
      "**Kurumsal web sitesi fiyatları** sayfa sayısı ve içerikle büyür: hizmet sayfaları, belgeler, ekip, ikinci dil.",
      "**Profesyonel web sitesi fiyatları** diye ayrı bir tarife yok. Metni kim yazıyor, site telefonda kaç saniyede açılıyor, yayından sonra kim bakıyor? Fark orada.",
    ],
  },
  { h: "Her yıl ne ödersiniz?" },
  { p: "Site yayına çıkınca bazı kalemler her yıl, bazıları her ay geri gelir. Kimden alırsanız alın, teklife **ilk yıl ve ikinci yıl toplam maliyetini** yazdırın." },
  {
    ul: [
      "**Alan adı:** her yıl yenilenir. İlk yıl indirimli, sonraki yıllar daha pahalı olabilir.",
      "**Barındırma (hosting):** sitenin durduğu sunucu. Pakete göre hız ve yedek farkı olur.",
      "**Güvenlik sertifikası (SSL):** birçok sağlayıcıda ücretsizdir, bazılarında ayrı kalemdir.",
      "**Kurumsal e-posta:** `ad@isletmeniz.com` adresleri çoğu zaman ayrı abonelik ister.",
      "**Bakım:** güncelleme, yedek ve küçük değişiklikler. Kapsamı [web sitesi bakımı](/web-sitesi-bakim/) sayfasında.",
    ],
  },
  { h: "Ucuz web sitesi ne zaman pahalıya gelir?" },
  { p: "Alan adı satıcının adına kayıtlıysa, kod teslim edilmiyorsa ya da ikinci yılın barındırma faturası ilk yılı katlıyorsa... Tek bir soru çoğunu açığa çıkarır: **\"Yarın başka biriyle çalışmak istersem siteyi alıp gidebilir miyim?\"** Cevap net bir \"evet\" değilse teklifi yeniden okuyun." },
  { h: "Teklif gelince sorulacak beş soru" },
  {
    ol: [
      "Fiyata hangi sayfalar dâhil, sayfa adlarıyla?",
      "Metin ve fotoğrafı kim hazırlıyor?",
      "Kaç revizyon turu var, hangi tarihlerde?",
      "İlk yıl ve ikinci yıl toplam maliyet ne?",
      "Alan adı ve kod kimin adına, bana ne zaman teslim edilecek?",
    ],
  },
  { p: "Rakamlar birbirinden çok farklıysa kapsamı eşitleyin; nasıl yapılacağı [fiyatı belirleyen 7 soru](/blog/web-sitesi-fiyatini-ne-belirler/) yazısında. İlk kez yaptırıyorsanız [web sitesi yaptırma rehberi](/blog/web-sitesi-yaptirmak-istiyorum/), imza aşamasındaysanız [sözleşmede olması gereken 6 madde](/blog/web-sitesi-sozlesmesinde-olmasi-gerekenler/) işinizi görür." },
];

export const pricingFaq = [
  { q: "En ucuz site ne kadar?", a: `Bizde en düşük başlangıç tanıtım sitesinde: ${site.priceFrom} başlar ve en fazla 3 günde yayına girer. Ek sayfa, ikinci dil ya da randevu isterseniz fiyatı işe başlamadan yazılı teklifte görürsünüz.` },
  { q: "Kurumsal web sitesi fiyatı ne kadar?", a: `5-8 sayfalık kurumsal site ${site.corporatePriceFrom} başlar. Sayfa sayısı, metin, belgeler ve ikinci dil fiyatı büyütür.` },
  { q: "E-ticaret neden daha pahalı?", a: `E-ticaret sitesi ${site.ecommercePriceFrom} başlar. Tasarımın yanında ürün kataloğu, sepet, ödeme, kargo ve sipariş bildirimi de kurulup test edilir. Ürün sayısı ve entegrasyonlar fiyatı değiştirir.` },
  { q: "İkinci yıl ne öderim?", a: "Alan adı yenilemesini, kullanıyorsanız kurumsal e-posta ve barındırma aboneliğini ödersiniz. Bakım isteğe bağlıdır. Yenilenen giderler teklifte ayrı satırda yazar." },
  { q: "Fiyatlara KDV dâhil mi?", a: "Hayır. Bu sayfadaki başlangıç fiyatlarımıza KDV dâhil değildir." },
  { q: "Kesin fiyatı ne zaman öğrenirim?", a: "Ücretsiz görüşmeden sonra 24 saat içinde yazılı teklif gelir. Kapsam, takvim ve ücret kalem kalem yazılıdır." },
];

export const sources = {
  links: [
    { label: "Cloudflare Registrar: alan adı kaydı ve fiyatlandırma", href: "https://developers.cloudflare.com/registrar/" },
    { label: "Cloudflare planları: barındırma ve ücretsiz katman", href: "https://www.cloudflare.com/plans/" },
    { label: "Let's Encrypt: ücretsiz TLS sertifikası", href: "https://letsencrypt.org/" },
  ],
};
