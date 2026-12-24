// Copy shared by more than one output (page markup, JSON-LD, llms.txt) lives here.

export const nav = [
  { href: "/hizmetler/", label: "Hizmetler", keep: true },
  { href: "/teklif-hesapla/", label: "Teklif sihirbazı", keep: true },
  { href: "/#nasil", label: "Nasıl çalışır" },
  { href: "/calismalar/", label: "Çalışmalar", keep: true },
  { href: "/sablonlar/", label: "Örnek tasarımlar", keep: true },
  { href: "/#paketler", label: "Paketler" },
  { href: "/blog/", label: "Blog", keep: true },
  { href: "/hakkimizda/", label: "Hakkında" },
  { href: "/checkup/", label: "Ücretsiz test" },
  { href: "/sss/", label: "SSS" },
];

// tab: the subject on the card's staggered tab (the FAQ drawer's filing label).
export const faq = {
  items: [
    {
      tab: "Süre",
      q: "Bir site ne kadar sürede hazır olur?",
      a: "Tanıtım sitesi en fazla 3 günde yayında. Büyük siteler ve uygulamalar daha uzun sürer. Takvim teklifte yazılıdır.",
    },
    {
      tab: "Fiyat",
      q: "Fiyatı ne belirler?",
      a: "Sayfa sayısı, içerik hazırlığı ve ek özellikler (form, randevu, çoklu dil, uygulama). Ücretsiz görüşmeden sonra 24 saat içinde yazılı teklif gönderilir.",
    },
    {
      tab: "Fiyat",
      q: "2026'da bir web sitesi ne kadar?",
      a: "Lara'da tanıtım sitesi 5.000 ₺'den, 5-8 sayfalık kurumsal site 15.000 ₺'den, e-ticaret sitesi 30.000 ₺'den başlar. Fiyatlara KDV dâhil değildir. Kapsam büyüdükçe fiyat artar. Piyasadaki aralıklar web sitesi fiyatları sayfasında. Kesin fiyat, kapsam görüşmesinden sonra yazılı teklifte netleşir.",
    },
    {
      tab: "Sahiplik",
      q: "Site ve kodlar bana mı ait olur?",
      a: "Evet. Tasarım, kod ve içerik sizindir; yayında her şey size teslim edilir.",
    },
    {
      tab: "Destek",
      q: "Yayından sonra da çalışıyor musunuz?",
      a: "Evet. Hataları düzeltir, değişiklikleri yapar, isterseniz siteyi sürekli bakımda tutarız.",
    },
    {
      tab: "Görünürlük",
      q: "Site yapay zekâ aramalarında nasıl görünür?",
      a: "Her site, yapay zekâ asistanlarının okuduğu yapıyla gelir: temiz HTML, yapılandırılmış veri, llms.txt özeti, site haritası ve yapay zekâ tarayıcılarına açık erişim. Belirli bir sıralama garanti edilemez.",
    },
    {
          "tab": "ChatGPT",
          "q": "ChatGPT Business Hub ile ChatGPT Business aynı mı?",
          "a": "Hayır. ChatGPT Business ekiplerin kullandığı ücretli çalışma alanıdır. Business Hub ise uygun işletmelerin ChatGPT'deki profilini talep edip bilgilerini yönetebildiği ayrı bir arayüzdür. Uygun bir profili talep etmek için reklam hesabı veya ChatGPT Enterprise sözleşmesi gerekmez. Sahiplik ve kimlik doğrulaması gerekir."
    },
    {
          "tab": "ChatGPT",
          "q": "Türkiye'deki işletmeler ChatGPT'de profil talep edebilir mi?",
          "a": "Evet. 29 Kasım 2026 itibarıyla Türkiye'den, web sitesi olan çevrimiçi hizmet ve e-ticaret işletmelerinde Business Hub'da yeni profil ekleme seçeneği açılıyor. Yerel mağaza ve restoranlar için hâlâ yalnızca mevcut ABD listelemeleri geçerli. En sık takılınan adım belge aşaması (Persona): kimlik, işletme kayıt belgesi ve temsil yetkisi isteniyor; bunları önceden hazırlayın. Ayrıntılı kurulum blogda.",
    },
    {
          "tab": "ChatGPT",
          "q": "ChatGPT Business Hub kurulumu nasıl yapılır?",
          "a": "ChatGPT'de Business Hub'ı açıp işletmenizi adıyla ararsınız; eşleşen listeleme varsa seçip sahiplik doğrulamasını (telefon, e-posta, alan adı veya Shopify) tamamlarsınız. OpenAI talebi inceler ve e-postayla karar verir. Ardından Persona ile kimlik doğrulaması gerekir. Bilgi güncelleme ve içgörüler bu onaydan sonra açılır. Adım adım anlatım blogdaki kurulum rehberinde."
    },
    {
          "tab": "ChatGPT",
          "q": "Business Agent Türkiye'de kullanılabiliyor mu?",
          "a": "Şu anda Business Agent, web sitesi bulunan uygun e-ticaret ve çevrimiçi hizmet işletmeleri için ABD'de sunuluyor. Türkiye'den Business Hub işletme profili talep edebilmek, Business Agent özelliğine de erişebileceğinizi göstermez."
    },
    {
          "tab": "Görünürlük",
          "q": "ChatGPT'de işletme profili açmak daha üst sırada çıkmamı sağlar mı?",
          "a": "Hayır. Profil talebi işletme bilgilerinizi yönetmenizi ve toplulaştırılmış etkileşim verilerini görmenizi sağlar. ChatGPT'nin bağımsız önerilerini kontrol etmez. OpenAI daha yüksek görünürlük veya satış garantisi vermiyor."
    },
    {
          "tab": "Gizlilik",
          "q": "İşletmeler ChatGPT kullanıcılarının sorularını ve sohbetlerini görebilir mi?",
          "a": "Hayır. Business Hub, yeterli veri olduğunda anılmalar, web sitesi tıklamaları ve ortak keşif konuları gibi toplulaştırılmış içgörüler gösterir. Bireysel kullanıcı istemleri veya Business Agent sohbetleri işletmelerle paylaşılmaz."
    },
    {
      tab: "Yenileme",
      q: "Mevcut sitemi yenileyebilir misiniz?",
      a: "Evet. İşe yarayanı korur; yapıyı, hızı ve içeriği müşteri getirecek şekilde yeniden kurarız.",
    },
    {
      tab: "İletişim",
      q: "Siteme WhatsApp butonu ve form nasıl eklenir?",
      a: "Her sayfaya tek dokunuşla açılan WhatsApp bağlantısı ve size düşen bir iletişim formu kurarız. Ziyaretçi ayrı bir uygulama indirmez; yazar, mesaj doğrudan telefonunuza gelir.",
    },
    {
      tab: "Randevu",
      q: "Siteme online randevu sistemi ekleyebilir misiniz?",
      a: "Evet. Takviminize bağlı randevu, sipariş veya başvuru formu kurarız; talepler size düşer, isterseniz otomatik onay da eklenir. Bu, özel web uygulaması paketinin kapsamındadır.",
    },
  ],
};

// The three questions the home page answers inline. The answers are the /sss/
// copy, looked up rather than repeated, so a fix in one place reaches both.
export const homeFaq = [
  "Bir site ne kadar sürede hazır olur?",
  "Site ve kodlar bana mı ait olur?",
  "Site yapay zekâ aramalarında nasıl görünür?",
].map((q) => faq.items.find((f) => f.q === q));


// The form's topic stamps reuse these labels; `glyph` is the symbol on the stamp.
export const projectTypes = [
  { value: "site", label: "Tanıtım sitesi", glyph: "⌂" },
  { value: "app", label: "Web uygulaması", glyph: "▤" },
  { value: "both", label: "Site + uygulama", glyph: "+" },
  { value: "unsure", label: "Emin değilim", glyph: "◌" },
];

// The form asks for a range, never an exact number: business owners answer
// ranges more readily, and it lets us route the lead. Edit the brackets to
// match real pricing before this goes live.
export const budgets = [
  { value: "", label: "Belirtmek istemiyorum" },
  { value: "0-25", label: "25.000 ₺ altı" },
  { value: "25-50", label: "25.000-50.000 ₺" },
  { value: "50-100", label: "50.000-100.000 ₺" },
  { value: "100+", label: "100.000 ₺ üzeri" },
];

export const footerLinks = [
  { href: "/hizmetler/", label: "Hizmetler" },
  { href: "/web-sitesi-fiyatlari/", label: "Web sitesi fiyatları" },
  { href: "/hakkimizda/", label: "Hakkında" },
  { href: "/calismalar/", label: "Çalışmalar" },
  { href: "/sablonlar/", label: "Örnek tasarımlar" },
  { href: "/blog/", label: "Blog" },
  { href: "/afyon-web-tasarim/", label: "Afyon web tasarım" },
  { href: "/istanbul-web-tasarim/", label: "İstanbul web tasarım" },
  { href: "/kurumsal-web-tasarim/", label: "Kurumsal web tasarım" },
  { href: "/online-web-tasarim/", label: "Online web tasarım" },
  { href: "/checkup/", label: "Ücretsiz SEO analizi" },
  { href: "/kaynaklar/", label: "Ücretsiz kaynaklar" },
  { href: "/sss/", label: "SSS" },
  { href: "/iletisim/", label: "İletişim" },
  { href: "/gizlilik/", label: "Gizlilik ve KVKK" },
  { href: "/kullanim-sartlari/", label: "Kullanım şartları" },
  { href: "/editoryal-politika/", label: "Editoryal politika" },
];

// Profile links shown as icons in the footer. Kept in one place so the footer
// and the JSON-LD sameAs stay in step. Only profiles the owner actually owns
// belong here: a link to someone else's work under our name misleads visitors.
export const socials = [
  { href: "https://www.linkedin.com/in/aliulu777/", label: "LinkedIn", icon: "linkedin" },
  { href: "https://github.com/ali-ulu", label: "GitHub", icon: "github" },
  { href: "https://www.fiverr.com/ali_ulu_", label: "Fiverr", icon: "fiverr" },
  { href: "https://www.instagram.com/lara.cinematic/", label: "Instagram", icon: "instagram" },
];

// City pages, in the order the home page links them. "Big cities" share one
// hub page (/online-web-tasarim/) because a per-city clone would be a doorway
// page; the rest have their own page and are listed beside the hub.
export const bigCities = [
  { name: "İstanbul", href: "/istanbul-web-tasarim/", focus: "Rekabet en yoğun şehir. Fark yaratan, sitenin hızla açılması ve teklif isteğinin tek dokunuşla WhatsApp'a düşmesi. E-ticaret ve hizmet firmaları için uygun." },
  { name: "Ankara", href: "/ankara-web-tasarim/", focus: "Hukuk, danışmanlık, sağlık ve eğitim gibi güven satan meslekler ağırlıkta. Bu işlerde site, uzmanlığı ve iletişimi sade biçimde göstermeli." },
  { name: "İzmir", href: "/izmir-web-tasarim/", focus: "İhracat yapan üreticiler ve turizm işletmeleri çok. Katalog, teklif formu ve gerekirse İngilizce sayfa öne çıkar." },
  { name: "Mersin", href: "/mersin-web-tasarim/", focus: "Liman, lojistik ve serbest bölge şehri; ilçelerde narenciye ve sera üreticileri. Hizmet türü, belge ve teklif formu net olan site işe yarar." },
  { name: "Bursa", href: "/bursa-web-tasarim/", focus: "Tekstil, otomotiv yan sanayi ve üretim firmaları. Ürün kataloğu ve kurumsal güven veren tanıtım sitesi işe yarar." },
  { name: "Gaziantep", href: "/gaziantep-web-tasarim/", focus: "Üretim ve ihracat şehri. Yabancı alıcı için İngilizce ve Arapça katalog, teklif formu ve güven veren firma sayfası." },
  { name: "Antalya", href: "/antalya-web-tasarim/", focus: "Otel, pansiyon, tur ve restoranlar. Randevu/rezervasyon talebi ve haritada doğru görünmek öncelikli." },
];

export const moreCities = [
  { name: "Konya", href: "/konya-web-tasarim/" },
  { name: "Kayseri", href: "/kayseri-web-tasarim/" },
  { name: "Adana", href: "/adana-web-tasarim/" },
  { name: "Eskişehir", href: "/eskisehir-web-tasarim/" },
  { name: "Denizli", href: "/denizli-web-tasarim/" },
  { name: "Diyarbakır", href: "/diyarbakir-web-tasarim/" },
  { name: "Alanya", href: "/alanya-web-tasarim/" },
];
