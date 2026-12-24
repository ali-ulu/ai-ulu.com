import { site, waLink } from "../config.mjs";
import { escapeHtml } from "../lib/html.mjs";

export const services = [
  {
    slug: "hizmetler",
    answer: "Tek bir ihtiyaç varsa o hizmeti tek başına alın; birkaç iş birbirine bağlıysa tek kapsamda planlanır. Kapsam, teslim ölçütleri ve ücret yazılı teklifte kalem kalem yazılır.",
    notFor: [
      "Hazır bir paketi tek tıkla satın almak istiyorsanız: burada her iş ayrı kapsamla fiyatlanır, önce kısa bir görüşme gerekir.",
      "Sıralama, trafik veya satış garantisi arıyorsanız: bu garantiyi kimse ölçemez, bu yüzden verilmez.",
      "Sitenizi kendiniz kurabilecek teknik bilginiz varsa ve yalnızca küçük bir düzeltme arıyorsanız: saatlik destek yerine ücretsiz checkup ile başlamak daha doğru olur.",
    ],
    title: "Web tasarım hizmetleri: site, SEO ve yazılım",
    description: "Lara'nın web tasarım, SEO, GEO, e-ticaret, özel web yazılımı ve bakım hizmetleri. Kapsamı inceleyin, doğru hizmeti seçin.",
    name: "Tüm hizmetler",
    h1: "Web tasarım <em>hizmetleri</em>: site, SEO ve yazılım",
    lead: "Yeni bir web sitesine mi ihtiyacınız var, mevcut siteniz müşteri mi getirmiyor, yoksa iş akışınızı yazılıma mı taşımak istiyorsunuz? Önce ihtiyacı belirleyelim. Sonra kapsamı ve maliyeti yazılı netleştirelim.",
    intro: "Altı ayrı hizmet alanı sunuyorum. Her biri farklı bir sorunu çözer. İhtiyacınız olmayan işi paket diye satmıyorum.",
    scope: [
      ["Kurumsal web tasarım", "Firmanızı, hizmetlerinizi ve ürünlerinizi anlatan, teklif ve mesaj toplayan web sitesini kurma.", "/kurumsal-web-tasarim/"],
      ["SEO hizmeti", "Google aramasında teknik ve içerik kaynaklı görünürlük sorunlarını tespit etme ve düzeltme.", "/seo-hizmeti/"],
      ["GEO / AEO", "Yapay zekâ asistanlarının sitenize erişimini, içeriği anlamasını ve kaynakları doğru ilişkilendirmesini iyileştirme.", "/geo-hizmeti/"],
      ["E-ticaret sitesi", "Ürün kataloğu, sepet, ödeme ve sipariş akışını tek bir mağazada kurma.", "/e-ticaret-sitesi/"],
      ["Özel web yazılımı", "Hazır araçların karşılamadığı panel, portal, rol, onay ve entegrasyon akışlarını geliştirme.", "/ozel-web-yazilimi/"],
      ["Web sitesi bakımı", "Yayındaki sitenin erişimini, formlarını, yedeklerini ve teknik durumunu düzenli kontrol etme.", "/web-sitesi-bakim/"],
    ],
    faq: [
      ["Hangi hizmetten başlamalıyım?", "Siteniz yoksa kurumsal web tasarım. Siteniz varsa önce ücretsiz checkup. Rapor ve görüşme, ihtiyacın SEO, GEO veya bakım olup olmadığını netleştirir."],
      ["Birden fazla hizmeti birlikte alabilir miyim?", "Evet. Birbirine bağlı işler tek kapsamda planlanabilir. Ortak işler iki kez fiyatlandırılmaz."],
      ["Fiyatlar neden sayfada sabit değil?", "İşin kapsamı, mevcut altyapı, sayfa ve entegrasyon sayısı değişir. Görüşmeden sonra kalemleri ve teslim ölçütlerini içeren yazılı teklif hazırlanır."],
    ],
  },
  {
    slug: "seo-hizmeti",
    answer: "Önce mevcut durum ölçülür, etkiye göre sıralanmış düzeltme listesi çıkar, onaylanan kalemler uygulanır ve aynı ölçütlerle tekrar ölçülür. Sıralama garantisi verilmez.",
    notFor: [
      "Google'da ilk sıra garantisi arıyorsanız: sıralama üçüncü taraf sistemlere ve rekabete bağlıdır, garanti edilemez.",
      "Siteniz henüz yayında değilse: önce site kurulumu gerekir, SEO çalışması ondan sonra anlamlı olur.",
      "Yalnızca aylık içerik üretimi arıyorsanız: bu hizmet teknik ve yapısal düzeltmeye odaklanır; içerik üretimi ayrı kapsamdır.",
      "Sitenin kodu ve sunucusu sizin kontrolünüzde değilse ve erişim veremiyorsanız: düzeltmeler uygulanamaz.",
    ],
    title: "Profesyonel SEO hizmeti: ölçüm, düzeltme, takip",
    description: "Teknik SEO, indekslenme, site mimarisi ve dönüşüm sorunlarını ölçün. Önceliklendirilmiş düzeltme, uygulama ve tekrar ölçüm.",
    name: "SEO hizmeti",
    h1: "SEO hizmeti: <em>ölç, düzelt, yeniden ölç</em>",
    lead: "Arama motoru sayfayı bulmalı, anlamalı ve doğru sorguyla eşleştirmeli. Ziyaretçi de size kolayca ulaşabilmeli.",
    intro: "Önce mevcut durumu incelerim. Teknik engelleri, indeksleme sinyallerini, sayfa niyetini ve dönüşüm yolunu birbirinden ayırırım. Sonra etkisine göre sıralanmış bir iş listesi çıkarırım.",
    scope: [
      ["Tarama ve indeksleme", "robots.txt, sitemap, canonical, noindex, yönlendirmeler ve Search Console verilerinin incelenmesi."],
      ["Sayfa içi SEO", "Başlıklar, meta açıklamaları, H1 hiyerarşisi, içerik niyeti, görsel alt metinleri ve dahili bağlantılar."],
      ["Yerel SEO", "Google İşletme Profili bilgileri, işletme adı-adres-telefon tutarlılığı, gerçek hizmet bölgeleri, yerel hizmet sayfaları ve LocalBusiness verisinin kontrolü."],
      ["Teknik kalite", "Mobil kullanılabilirlik, performans, HTTPS, durum kodları, kırık bağlantılar ve yapılandırılmış veri."],
      ["Dönüşüm yolu", "Telefon, WhatsApp, form ve teklif akışlarının gerçek kullanıcı açısından kontrolü."],
      ["Ölçüm", "Başlangıç bulguları, yapılan değişiklikler ve tekrar kontrol sonuçlarının raporlanması."],
    ],
    deliverables: [
      ["Tek seferlik inceleme", "Teknik bulgular, indeksleme ve dönüşüm kontrolü; etkiye göre sıralanmış düzeltme listesi."],
      ["Düzeltme", "Listeden onaylanan kalemlerin uygulanması ve kontrolü."],
      ["Devam eden takip", "Aylık izleme: yeni teknik hatalar, Search Console performansı ve içerik güncellemeleri. Ayrı kapsam olarak teklif edilir."],
    ],
    faq: [
      ["Google'da ilk sıra garantisi veriyor musunuz?", "Hayır. Arama sıralaması üçüncü taraf sistemlere ve rekabete bağlıdır. Teknik bulguları, yapılan düzeltmeleri ve Search Console performansını raporlarım."],
      ["SEO çalışması ne kadar sürer?", "Teknik inceleme ve düzeltme süresi kapsamla belirlenir. Organik görünürlükteki değişim için sabit bir süre veya sonuç garantisi verilemez."],
      ["Profesyonel SEO hizmeti alırken neye bakmalıyım?", "Yapılacak işlerin listesi, erişimlerin kimde kalacağı ve raporun hangi veriye dayandığı yazılı olmalı. Search Console hesabı sizin adınıza açılmalı. Sıra garantisi ya da toplu bağlantı paketi önerilirse uzak durun."],
      ["Kurumsal SEO hizmetinin farkı ne?", "Sayfa ve ürün sayısı arttıkça iş tek tek başlık düzeltmekten çıkar: kategori yapısı, tekrar eden sayfalar, dil sürümleri ve şablon hataları birlikte ele alınır. Bir şablonda yapılan düzeltme yüzlerce sayfaya yansır."],
      ["İzmir, Ankara ya da Bursa'daki firmaya SEO hizmeti veriyor musunuz?", "Evet, çalışma online yürür ve şehir fark etmez. Yüz yüze görüşme yalnızca Afyonkarahisar'da yapılır."],
      ["Aylık çalışma zorunlu mu?", "Hayır. Tek seferlik teknik çalışma veya devam eden takip ayrı kapsamlar olarak teklif edilir."],
      ["Yerel SEO çalışması neleri kapsar?", "Google İşletme Profili, işletme bilgilerinin tutarlılığı, gerçek hizmet bölgeleri, yerel sayfa yapısı ve sitenin yerel arama sinyalleri birlikte incelenir. Harita sıralaması veya belirli bir sıra garanti edilmez."],
    ],
    related: [["Ücretsiz SEO analizi", "/checkup/"], ["Kurumsal web tasarım", "/kurumsal-web-tasarim/"], ["GEO / AEO hizmeti", "/geo-hizmeti/"], ["Yerel SEO rehberi", "/blog/yerel-seo-nedir/"], ["Web sitesi bakımı", "/web-sitesi-bakim/"], ["Tüm hizmetler", "/hizmetler/"]],
  },
  {
    slug: "geo-hizmeti",
    answer: "Yapay zekâ tarayıcılarının erişimi, sayfanın okunabilirliği ve marka bilgisinin tutarlılığı ölçülür; eksikler düzeltilir ve aynı soru setiyle tekrar ölçülür. Belirli bir yanıtta çıkma garantisi yoktur.",
    notFor: [
      "ChatGPT'de veya Perplexity'de belirli bir yerde çıkma garantisi arıyorsanız: üretken sistemlerin kaynak seçimi kontrol edilemez.",
      "Sitenizde yayımlanmış, doğrulanabilir içerik yoksa: yapay zekâ yanıtlarına kaynak olacak metin olmadan GEO çalışması boşta kalır.",
      "Tek seferlik bir “hile” veya eklenti arıyorsanız: llms.txt gibi dosyalar tek başına görünürlük getirmez.",
    ],
    title: "GEO ve AEO hizmeti: yapay zekâ aramalarına hazırlık",
    description: "GEO/AEO incelemesi: yapay zekâ tarayıcı erişimi, kaynak kalitesi, içerik yapısı ve varlık bilgilerinin tutarlılığı. Ölçüm ve öncelikli düzeltme.",
    name: "GEO / AEO hizmeti",
    h1: "GEO / AEO: <em>yapay zekâ aramalarında anlaşılır olun</em>",
    lead: "ChatGPT, Gemini, Perplexity ve diğer asistanların sitenizi okuyabilmesi önemlidir; ancak hiçbir teknik ayar belirli bir yanıtta önerilmeyi garanti etmez.",
    intro: "GEO çalışmasını görünürlük vaadi olarak değil, erişim ve kaynak kalitesi incelemesi olarak ele alırım. Önce bot erişimini ve sayfa içeriğini kontrol eder, sonra yanlış veya eksik sinyalleri düzeltirim.",
    scope: [
      ["Bot erişimi", "robots.txt, sunucu yanıtları ve güvenlik katmanlarının meşru tarayıcı erişimine etkisi."],
      ["Kaynak olarak okunabilirlik", "Önemli bilgilerin HTML içinde sunulması, sayfa başlıkları, bölüm yapısı ve içerik netliği."],
      ["Varlık tutarlılığı", "Marka, hizmet, kişi ve iletişim bilgilerinin sayfalar arasında tutarlı olması."],
      ["Yapılandırılmış veri", "Görünür içerikle eşleşen Organization, Service ve uygun sayfa şemalarının doğrulanması."],
      ["İçerik ve kaynak bağlantıları", "Özgün uzmanlık, kanıt, tarih ve ilgili sayfalar arasındaki bağlantıların iyileştirilmesi."],
    ],
    deliverables: [
      ["Tek seferlik denetim", "Bot erişimi, sayfa okunabilirliği, şema ve varlık tutarlılığı kontrolü; önceliklendirilmiş bulgu listesi."],
      ["İçerik ve yapı iyileştirmesi", "Bulgulara göre başlık, bölüm, şema ve iç bağlantı düzeltmeleri."],
      ["Tekrar ölçüm", "Aynı motor ve soru setiyle sınırlı örneklemde önce/sonra karşılaştırması."],
    ],
    limits: "Ölçüm sabit bir motor ve soru setiyle yapılır. Örneklem küçüktür. Bir soruda alınan yanıt, başka sorularda veya motorlarda aynı sonucu vermez ve tek yanıt genellenemez.",
    faq: [
      ["ChatGPT'de görünmeyi garanti ediyor musunuz?", "Hayır. Üretken yapay zekâ sistemlerinin kaynak seçimini kontrol etmek mümkün değildir. Erişim, okunabilirlik ve doğrulanabilir içerik üzerinde çalışılır."],
      ["llms.txt tek başına yeterli mi?", "Hayır. Bu dosya yardımcı bir içerik özeti olabilir. Tek başına Google sıralaması veya yapay zekâ yanıtlarında görünürlük sağlamaz."],
      ["GEO ile SEO aynı mı?", "Teknik temellerin bir bölümü ortaktır. SEO klasik arama görünürlüğünü; GEO/AEO ise üretken sistemlerin kaynakları bulup anlamasını da kapsayan daha geniş bir hazırlığı ele alır."],
    ],
    related: [["Ücretsiz GEO checkup", "/checkup/"], ["SEO hizmeti", "/seo-hizmeti/"], ["Çalışmalar", "/calismalar/"], ["Yapay zekâ görünürlüğü yazıları", "/blog/"], ["Web sitesi bakımı", "/web-sitesi-bakim/"], ["Tüm hizmetler", "/hizmetler/"]],
  },
  {
    slug: "e-ticaret-sitesi",
    priceFrom: site.ecommercePriceFrom,
    priceFromAmount: site.ecommercePriceFromAmount,
    answer: `E-ticaret sitesi ${site.ecommercePriceFrom} başlar, KDV hariç. Ürün kataloğu, sepet, ödeme, kargo ve sipariş bildirimi birlikte kurulur. Hazır platform yeterliyse özel yazılım önerilmez; kapsam ve kesin ücret yazılı teklifte yazılır.`,
    notFor: [
      "Ödeme kuruluşu hesabınız yoksa ve başvuruyu bizim yapmamızı bekliyorsanız: hesap işletme adına açılır.",
      "Ürün fotoğrafı, açıklaması ve fiyatı hazır değilse: mağaza boş açılır, bu iş ayrı bir kapsamdır.",
      "Aynı gün açılış bekliyorsanız: ürün sayısı ve entegrasyonlara göre takvim teklifte yazılır; e-ticaret 3 günlük tanıtım süresine sığmaz.",
    ],
    title: "E-ticaret sitesi kurulumu ve geliştirme",
    description: `E-ticaret sitesi ${site.ecommercePriceFrom} başlar: ürün kataloğu, sepet, ödeme, kargo ve sipariş yönetimi. Kapsam ve kesin ücret yazılı teklifte.`,
    name: "E-ticaret sitesi",
    h1: "E-ticaret sitesi: <em>üründen siparişe çalışan mağaza</em>",
    lead: "Ürün bilgisi, sepet, ödeme, kargo, sipariş bildirimi ve iade süreci birlikte tasarlanmalıdır.",
    intro: "İlk adım ürün ve operasyon modelini anlamaktır: kaç ürün var, varyantlar nasıl yönetiliyor, hangi ödeme ve kargo sağlayıcıları kullanılacak? Hazır platformun yeterli olduğu yerde özel yazılım önermem.",
    scope: [
      ["Ürün kataloğu", "Kategori, ürün, varyant, stok ve ürün görsellerinin yönetimi."],
      ["Sepet ve ödeme", "Sepet, ödeme sağlayıcısı entegrasyonu ve başarılı/başarısız işlem senaryoları."],
      ["Sipariş operasyonu", "Sipariş durumu, bildirim, kargo bilgisi ve temel yönetim ekranları."],
      ["Güven ve yasal içerik", "İşletmenin faaliyet modeline uygun bilgilendirme ve politika sayfalarının teknik yerleşimi. Hukuki danışmanlık değildir."],
      ["Ölçüm ve görünürlük", "Ürün sayfası metaverisi, indekslenebilir kategori yapısı ve temel analitik bağlantıları."],
    ],
    faq: [
      ["Hazır e-ticaret altyapısı mı özel yazılım mı?", "Standart satış akışında hazır altyapı genellikle daha ekonomik olur. Özel kurallar ve entegrasyonlar gerektiriyorsa özel geliştirme değerlendirilir."],
      ["Ödeme kuruluşu hesabını kim açar?", "Hesap işletme adına açılır. Başvuru ve teknik entegrasyon kapsamı, seçilen sağlayıcıya göre belirlenir."],
      ["Ürünleri ben ekleyebilir miyim?", "Yönetim paneli bulunan kurulumlarda ürün ve stok yönetimi işletme tarafından yapılabilir. Eğitim ve veri aktarımı kapsamı teklifte belirtilir."],
    ],
    related: [["Özel web yazılımı", "/ozel-web-yazilimi/"], ["SEO hizmeti", "/seo-hizmeti/"], ["E-ticaret kurulum rehberi", "/blog/e-ticaret-sitesi-kurmak/"], ["Kurumsal web tasarım", "/kurumsal-web-tasarim/"], ["Web sitesi bakımı", "/web-sitesi-bakim/"], ["Tüm hizmetler", "/hizmetler/"]],
  },
  {
    slug: "ozel-web-yazilimi",
    answer: "Hazır araçlar iş kuralınızı karşılamıyorsa özel uygulama geliştirilir; kullanıcı rolleri, onay adımları, entegrasyonlar ve teslim ölçütleri yazılı kapsamda netleşir.",
    notFor: [
      "İhtiyacınız standart bir form, takvim veya basit CRM ise: hazır araç daha hızlı ve daha ekonomik olur, özel yazılım önermem.",
      "Kapsamı yazılı vermeden “bir bakın, siz bilirsiniz” denmesini istiyorsanız: roller ve iş kuralları netleşmeden geliştirme başlamaz.",
      "Native mobil uygulama arıyorsanız: bu hizmet mobil uyumlu web uygulamasına odaklanır.",
      "Bakım ve barındırma sorumluluğunu tamamen devretmek istiyorsanız: bu ayrı bir bakım kapsamıdır.",
    ],
    title: "Özel web yazılımı: panel, portal ve otomasyon",
    description: "İş akışınıza göre özel web uygulaması: kullanıcı rolleri, yönetim paneli, onay süreçleri ve entegrasyonlar. Kapsam yazılı teklifte.",
    name: "Özel web yazılımı",
    h1: "Özel web yazılımı: <em>iş akışınıza göre kurulan sistem</em>",
    lead: "Hazır araçların karşılamadığı bir iş kuralı, rol veya entegrasyon varsa özel web uygulaması anlamlı olabilir. Önce gerçekten özel yazılım gerekip gerekmediğini belirleriz.",
    intro: "Ekran sayısından önce iş akışını çıkarırım: kim hangi veriyi görür, hangi işlemi yapabilir, hangi koşulda onay gerekir ve hata durumunda ne olur? Bu kurallar teklifin ve test planının parçası olur.",
    scope: [
      ["Panel ve portal", "Müşteri, çalışan, tedarikçi veya yönetici için farklı ekranlar."],
      ["Rol ve yetki", "İşlemlerin sunucu tarafında rol ve izinlerle sınırlandırılması."],
      ["Onay akışları", "Başvuru, belge, inceleme, onay/ret ve durum takibi."],
      ["Entegrasyon", "İhtiyaca göre ödeme, e-posta, CRM veya harici API bağlantıları."],
      ["Kayıt ve raporlama", "İşlem geçmişi, filtreler, dışa aktarım ve yönetim raporları."],
    ],
    useCases: [
      ["Müşteri veya bayi portalı", "Müşterinin siparişini, başvurusunu, belgelerini ya da talep durumunu kendi hesabından takip ettiği; ekip tarafında ayrı yönetim ekranı bulunan sistem."],
      ["Randevu ve başvuru yönetimi", "Hizmet türü, uygunluk, personel ve onay kurallarına göre talep alan; müşteriye ve ekibe durum bildirimi gönderen web uygulaması."],
      ["Teklif ve iş takibi", "Talebin kayda alındığı, sorumlu kişiye atandığı, teklif ve onay aşamalarının izlendiği; işlem geçmişinin tutulduğu iç operasyon paneli."],
    ],
    decisionGuide: [
      ["Özel yazılım mantıklı olabilir", "Birden fazla kullanıcı rolü, işletmeye özgü kurallar, onay adımları veya mevcut sistemlerle veri alışverişi gerekiyorsa."],
      ["Hazır araç daha doğru olabilir", "İhtiyaç yalnızca standart iletişim formu, basit takvim, temel CRM veya yaygın e-ticaret akışıysa. Önce mevcut araçları değerlendiririz."],
    ],
    delivery: [
      ["İş akışı ve kapsam", "Kullanıcı rolleri, ekranlar, durumlar, yetkiler, entegrasyonlar ve kapsam dışı işler yazılı hâle getirilir."],
      ["Ekran taslağı ve veri modeli", "Geliştirmeden önce temel ekranlar, veri alanları ve kayıt ilişkileri netleştirilir."],
      ["Geliştirme ve doğrulama", "Form doğrulama, sunucu tarafı yetki kontrolleri, hata senaryoları ve kararlaştırılan kabul testleri uygulanır."],
      ["Devir ve işletim", "Teklifte kararlaştırılan kaynak kodu, erişimler, kurulum bilgileri ve kullanım notları teslim edilir."],
    ],
    faq: [
      ["Her iş için özel yazılım gerekir mi?", "Hayır. Standart bir süreç varsa hazır araç daha hızlı ve ekonomik olabilir. Özel geliştirme, iş kuralları hazır ürünlerle karşılanmadığında değerlendirilir."],
      ["Hazır yazılım ile özel web uygulaması arasındaki fark nedir?", "Hazır yazılım genel ihtiyaçlara göre tasarlanır ve genellikle abonelikle kullanılır. Özel uygulama işletmenizin iş akışına göre geliştirilir; bunun karşılığında analiz, geliştirme ve bakım sorumluluğu artar."],
      ["Proje başlamadan önce neler netleşir?", "Kullanıcı rolleri, temel ekranlar, iş akışları, entegrasyonlar, teslim ölçütleri, takvim ve ücret yazılı kapsamda belirlenir."],
      ["Kaynak kodu teslim edilir mi?", "Kod ve erişim devri, proje kapsamı ve teklif içinde açıkça belirtilir. Teslim koşulları işe başlamadan yazılı netleştirilir."],
      ["Mobil uygulama da geliştiriyor musunuz?", "Bu hizmet mobil uyumlu web uygulamalarına odaklanır. Native mobil uygulama ayrı bir kapsamdır."],
    ],
    related: [["E-ticaret sitesi", "/e-ticaret-sitesi/"], ["Kurumsal web tasarım", "/kurumsal-web-tasarim/"], ["Çalışmalar", "/calismalar/"], ["Web sitesi bakımı", "/web-sitesi-bakim/"], ["Tüm hizmetler", "/hizmetler/"]],
  },
  {
    slug: "web-sitesi-bakim",
    answer: "Erişim, formlar, bağlantılar, sertifika ve yedekler aylık kontrol edilir; bulunan sorunlar ve yapılan işlemler kısa raporla bildirilir. Bakım isteğe bağlıdır.",
    notFor: [
      "Yeni tasarım, yeni modül veya kapsamlı içerik üretimi bekliyorsanız: bunlar bakımın dışındadır, ayrı teklif edilir.",
      "Sunucu, alan adı ve yönetim erişimlerini paylaşamıyorsanız: kontrol yapılamaz, işe başlanmaz.",
      "Kesintisiz 7/24 destek arıyorsanız: bu hizmet planlı kontrol ve iş günü içinde müdahale kapsamındadır.",
    ],
    title: "Web sitesi bakımı ve teknik destek",
    description: "Web sitesi bakımında erişim, form, bağlantı, yedek ve teknik kontroller. Kapsamı belirli, isteğe bağlı destek. Aylık kontrol listesi.",
    name: "Web sitesi bakımı",
    h1: "Web sitesi bakımı: <em>çalışır, erişilebilir ve güncel kalsın</em>",
    lead: "Yayındaki bir sitede form, telefon bağlantısı, yönlendirmeler, sertifika ve yedekler de kontrol edilmeli.",
    intro: "Bakım başlamadan önce mevcut altyapıyı ve erişimleri incelerim. Nelerin düzenli kontrol edileceğini, müdahale sınırlarını ve kapsam dışı işleri yazılı belirleriz.",
    scope: [
      ["Erişim ve işlev kontrolleri", "Sayfaların açılması, temel bağlantılar, formlar ve iletişim yollarının kontrolü."],
      ["Yedek ve geri dönüş", "Yedekleme düzeninin incelenmesi ve mümkün olduğunda geri yükleme testinin planlanması."],
      ["Alan adı ve sertifika", "Yenileme tarihleri, HTTPS ve yönlendirme kontrolleri."],
      ["Teknik güncellemeler", "Altyapıya uygun güncelleme ve bilinen hataların giderilmesi."],
      ["Aylık durum özeti", "Kontrol edilenler, bulunan sorunlar ve yapılan işlemlerin kısa raporu."],
    ],
    faq: [
      ["Bakım zorunlu mu?", "Hayır. Bakım ayrı ve isteğe bağlı bir hizmettir. Kapsam ve iptal koşulları yazılı teklifte belirtilir."],
      ["Başka bir yerde yapılmış siteye bakım verebilir misiniz?", "Önce kod, hosting ve yönetim erişimleri incelenir. Güvenli erişim sağlanamıyorsa işe başlanmaz."],
      ["Yeni özellikler bakıma dâhil mi?", "Yeni modül, büyük tasarım değişikliği veya kapsamlı içerik üretimi bakımın dışında tutulur ve ayrıca teklif edilir."],
    ],
    related: [["SEO hizmeti", "/seo-hizmeti/"], ["GEO / AEO hizmeti", "/geo-hizmeti/"], ["Özel web yazılımı", "/ozel-web-yazilimi/"], ["Tüm hizmetler", "/hizmetler/"]],
  },
];

const serviceLd = (service) => ({
  "@context": "https://schema.org",
  "@type": "Service",
  "@id": `${site.url}/${service.slug}/#service`,
  name: service.name,
  serviceType: service.name,
  description: service.description,
  url: `${site.url}/${service.slug}/`,
  provider: { "@id": `${site.url}/#organization` },
  areaServed: "TR",
  ...(service.priceFromAmount ? { offers: { "@type": "AggregateOffer", lowPrice: service.priceFromAmount, priceCurrency: "TRY", availability: "https://schema.org/InStock" } } : {}),
});

const faqLd = (items) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: items.map(([q, a]) => ({
    "@type": "Question",
    name: q,
    acceptedAnswer: { "@type": "Answer", text: a },
  })),
});

const WIZARD_SLUG = {
  "seo-hizmeti": "seo",
  "geo-hizmeti": "geo-aeo",
  "e-ticaret-sitesi": "e-ticaret",
  "ozel-web-yazilimi": "ozel-yazilim",
  "web-sitesi-bakim": "web-sitesi-bakim",
};

const renderBody = (service) => () => {
  const inquiry = service.slug === "ozel-web-yazilimi"
    ? "Merhaba, özel web yazılımı için teklif almak istiyorum. İş sürecim: [hangi işi yönetmek istiyorsunuz?]. Kullanıcı rolleri: [kimler kullanacak?]. Mevcut araçlar: [varsa]. İhtiyaç duyduğum ekranlar veya entegrasyonlar: [kısaca]."
    : `Merhaba, ${service.name.toLocaleLowerCase("tr-TR")} hakkında bilgi ve teklif almak istiyorum.`;
  const wizardHref = WIZARD_SLUG[service.slug]
    ? `/teklif-hesapla/?hizmet=${WIZARD_SLUG[service.slug]}`
    : "/teklif-hesapla/";
  const extras = [
    service.deliverables?.length
      ? `<h2>Teslimatlar</h2>\n    <ul>${service.deliverables.map(([name, detail]) => `<li><strong>${escapeHtml(name)}:</strong> ${escapeHtml(detail)}</li>`).join("\n")}</ul>`
      : "",
    service.limits ? `<h2>Ölçümün sınırları</h2>\n    <p>${escapeHtml(service.limits)}</p>` : "",
    service.notFor?.length
      ? `<h2>Kime uygun değil?</h2>\n    <p>Her hizmet her işe uymaz. Aşağıdaki durumlarda daha doğru bir yol vardır; gerekirse onu öneririm.</p>\n    <ul>${service.notFor.map((item) => `<li>${escapeHtml(item)}</li>`).join("\n")}</ul>`
      : "",
  ].filter(Boolean);
  const extrasHtml = extras.length ? `\n    ${extras.join("\n    ")}` : "";
  return `<section class="s">
  <span class="eyebrow">Lara · Hizmet</span>
  <h1>${service.h1}</h1>
  <p class="lead">${service.lead}</p>
  ${service.answer ? `<p class="answer"><strong>Kısa cevap:</strong> ${escapeHtml(service.answer)}</p>` : ""}
  <p><a class="btn" href="${waLink(inquiry)}" rel="noopener">${service.slug === "ozel-web-yazilimi" ? "Özel yazılım için teklif isteyin" : "Kapsamı konuşalım"} <span class="dot" aria-hidden="true"></span></a> <a class="btn ghost" href="${wizardHref}">Adım adım teklif iste</a> <a class="btn ghost" href="/checkup/">Ücretsiz site checkup</a></p>
  <div class="prose">
    <p>${service.intro}</p>
    ${service.useCases?.length ? `<h2>Hangi işler için özel web yazılımı gerekir?</h2>
    <ul>${service.useCases.map(([name, detail]) => `<li><strong>${escapeHtml(name)}:</strong> ${escapeHtml(detail)}</li>`).join("\n")}</ul>
    <h2>Özel yazılım mı, hazır araç mı?</h2>
    <ul>${service.decisionGuide.map(([name, detail]) => `<li><strong>${escapeHtml(name)}:</strong> ${escapeHtml(detail)}</li>`).join("\n")}</ul>
    <h2>Proje sonunda ne teslim edilir?</h2>
    <ul>${service.delivery.map(([name, detail]) => `<li><strong>${escapeHtml(name)}:</strong> ${escapeHtml(detail)}</li>`).join("\n")}</ul>
    <p>Bu yaklaşımın teknik örneklerini müşteri referansı olarak değil, kendi geliştirdiğim ürünler olarak <a href="/calismalar/">Çalışmalar</a> sayfasında inceleyebilirsiniz.</p>` : ""}    <h2>Hizmet kapsamı</h2>
    ${service.slug === "hizmetler"
      ? `<div class="svc-table-wrap" tabindex="0" role="region" aria-label="Hizmet kapsamı tablosu"><table class="svc-table">
      <thead><tr><th scope="col">Hizmet</th><th scope="col">Ne çözer</th><th scope="col">Sayfa</th></tr></thead>
      <tbody>${service.scope.map(([name, detail, href]) => `<tr><th scope="row">${escapeHtml(name)}</th><td>${escapeHtml(detail)}</td><td>${href ? `<a href="${href}">İncele</a>` : ""}</td></tr>`).join("\n      ")}</tbody>
    </table></div>`
      : `<ul>${service.scope.map(([name, detail, href]) => `<li>${href ? `<a href="${href}"><strong>${escapeHtml(name)}</strong></a>` : `<strong>${escapeHtml(name)}</strong>`}: ${escapeHtml(detail)}</li>`).join("\n")}</ul>`}
    <h2>Çalışma şekli</h2>
    <ol>
      <li><strong>İhtiyaç:</strong> hedef, mevcut altyapı ve öncelikler belirlenir.</li>
      <li><strong>Kapsam:</strong> yapılacak işler, hariç tutulanlar, teslim ölçütleri ve ücret yazılı teklifte netleşir.</li>
      <li><strong>Uygulama:</strong> üzerinde anlaşılan işler geliştirilir. Uygun aşamalarda kontrol için paylaşılır.</li>
      <li><strong>Kontrol ve devir:</strong> kabul ölçütleri kontrol edilir, kararlaştırılan erişim ve dosyalar teslim edilir.</li>
    </ol>${extrasHtml}
    <h2>Fiyatlandırma</h2>
    <p>${service.priceFrom ? `Bu hizmet ${escapeHtml(service.priceFrom)} başlar; diğer site türleri <a href="/web-sitesi-fiyatlari/">web sitesi fiyatları</a> sayfasında.` : "Bu hizmet için sabit bir fiyatı her projeye uygulamak doğru olmaz."} Mevcut sistem, iş kapsamı, entegrasyon ve içerik ihtiyacı incelendikten sonra kalem kalem yazılı teklif verilir. Teklifte bulunmayan işler kapsam dışıdır.</p>
    <h2>Sık sorulanlar</h2>
    ${service.faq.map(([q, a]) => `<h3>${escapeHtml(q)}</h3><p>${escapeHtml(a)}</p>`).join("\n")}
${service.related?.length ? `<nav aria-label="İlgili hizmetler"><h2>İlgili sayfalar</h2><ul>${service.related.map(([label, href]) => `<li><a href="${href}">${escapeHtml(label)}</a></li>`).join("\n")}</ul></nav>` : service.slug === "hizmetler" ? "" : `<nav aria-label="Hizmet sayfaları"><h2>Hizmet sayfaları</h2><ul>${services.filter((s) => s.slug !== "hizmetler").map((s) => `<li><a href="/${s.slug}/">${escapeHtml(s.name)}</a></li>`).join("\n")}</ul></nav>`}
  </div>
</section>`;
};

export const servicePages = services.map((service) => ({
  path: `/${service.slug}/`,
  file: `${service.slug}/index.html`,
  title: service.title,
  description: service.description,
  jsonLd: [serviceLd(service), faqLd(service.faq)],
  crumbs: [
    { href: "/", label: "Ana sayfa" },
    ...(service.slug === "hizmetler" ? [] : [{ href: "/hizmetler/", label: "Hizmetler" }]),
    { href: `/${service.slug}/`, label: service.name },
  ],
  body: renderBody(service),
}));
