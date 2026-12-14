// Topic clusters for the blog. Each post can sit in more than one cluster;
// the category pages are generated from this list so a new post is never
// silently orphaned from the archive.
export const blogCategories = [
  {
    slug: "seo",
    title: "SEO ve yerel arama",
    h1: "SEO ve yerel arama yazıları",
    description:
      "Yerel SEO, Google İşletme Profili, Haritalar ve arama görünürlüğü üzerine pratik yazılar. Ölçüm, öncelik ve uygulama adımları.",
    intro:
      "Google’da bulunmak, Haritalar’da görünmek ve yerel aramalardan teklif almak isteyen işletmeler için yazdıklarım.",
    posts: [
      "google-isletme-profili-nedir",
      "google-isletme-profili-dogrulama",
      "haritada-gorunmuyor",
      "yerel-seo-nedir",
      "google-arama-profili",
      "web-sitem-var-musteri-gelmiyor",
      "yapay-zeka-aramalarinda-gorunmek",
    ],
  },
  {
    slug: "yapay-zeka",
    title: "Yapay zekâ ve AI görünürlüğü",
    h1: "Yapay zekâ ve AI görünürlüğü yazıları",
    description:
      "ChatGPT Business Hub, yapay zekâ aramaları ve AI görünürlüğü üzerine yazılar. Kurulum, doğrulama, ölçüm ve öncelikli uygulama adımları.",
    intro:
      "ChatGPT, Claude ve Perplexity gibi asistanlarda işletmenizin okunması ve anılması için ne yapabileceğinizi anlatıyorum.",
    posts: [
      "yapay-zeka-ile-web-sitesi-yapmak",
      "yapay-zeka-aramalarinda-gorunmek",
      "chatgpt-business-hub-nedir",
      "chatgpt-business-hub-kurulumu",
      "chatgpt-business-hub-ucretli-mi",
      "chatgpt-isletmemi-gostermiyor",
      "chatgpt-business-hub-persona-dogrulama",
      "chatgpt-business-hub-domain-dogrulama",
      "web-sitesi-efekt-promptlari",
    ],
  },
  {
    slug: "web-tasarim",
    title: "Web tasarım ve fiyat",
    h1: "Web tasarım ve fiyat yazıları",
    description:
      "Web sitesi fiyatı, teklif, sözleşme, e-ticaret ve ajans seçimi üzerine yazılar. Kapsamı karşılaştırın, doğru soruları sorun.",
    intro:
      "Site yaptırmadan önce fiyatı neyin belirlediğini, teklifin nasıl okunacağını ve doğru ekibi nasıl seçeceğinizi anlatıyorum.",
    posts: [
      "web-sitesi-fiyatlari-2026",
      "web-sitesi-fiyatini-ne-belirler",
      "instagram-varken-web-sitesi-gerekli-mi",
      "web-sitesi-sozlesmesinde-olmasi-gerekenler",
      "web-sitesi-yaptirmak-istiyorum",
      "freelance-mi-ajans-mi",
      "e-ticaret-sitesi-kurmak",
      "web-tasarim-ajansi-nedir",
      "web-sitesi-efekt-promptlari",
      "web-sitem-var-musteri-gelmiyor",
    ],
  },
];

export function categoryForPost(slug) {
  return blogCategories.find((category) => category.posts.includes(slug));
}
