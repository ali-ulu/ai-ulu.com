# AI görünürlüğü (aylık)

## 2026-12-06

**Ubersuggest (proje "Lara (ai-ulu.com)", 10 soru):** görünürlük %0, bahsedilme 0, ortalama sıra yok. Sağlayıcı: yalnızca OpenAI'dan yanıt geldi (5 yanıt; 5 sorunun yanıtı henüz yok).

| Soru | Lara | Önerilen markalar |
|---|---|---|
| Web tasarım firması önerir misin? | yok | Webdeyeral, Taka Bilişim, Armoni Creative, MYSITE, Alorik Yazılım |
| Kurumsal web tasarım yapan firmalar hangileri? | yok | Bigfil, Penta, Vayes Digital, MadeByCat, Gora Medya, Netürk, Maviweb, Kumsal Ajans |
| İstanbul'da web tasarım firması önerir misin? | yok | Kumsal Ajans Dijital, Grimor, Soft Marketing, WNM, Onur Freelance |
| Ankara'da web tasarım firması önerir misin? | yok | Soft Ajans, TPK Medya, 312 Web Tasarım, Peak Web Dijital, Eliz Yazılım |
| İzmir'de web tasarım firması önerir misin? | yok | İzmir Web Tasarım Ofisi, Webreta, Gunerkan, SRN Dijital, Sibersonik, Smartien |
| Küçük işletme / fiyat / dikkat / kurumsal fiyat / freelance-ajans (5 soru) | yanıt yok | — |

**OpenRush `inspect_ai_visibility` (Google AI Overviews, Türkiye):** ai-ulu.com 0 kaynak gösterimi.

**OpenRush `discover_ai_citations` ("web tasarım", Türkiye):** instagram.com 1.097, youtube.com 585, google.com 540, tr.wikipedia.org 449, facebook.com 404, yandex.com.tr 378, trendyol.com 326, canva.com 295, kariyer.net 229, eksisozluk.com 194.

**Geçen aya göre:** ilk ölçüm (önceki ay verisi yok). 5 Aralık listesine göre trendyol, canva, kariyer.net ilk 10'a girdi; linkedin, sahibinden, sikayetvar çıktı.

## 2026-12-14

**Teknik ölçüm** (`npm run geo:audit ai-ulu.com --max-pages 6`): 97/100 (A), erişim kapısı pass, ceza 0. Kategoriler: schema 24/25, content 25/25, technical 20/20, AI access 19/20, brand 9/10. Eksik üç puan: şema görünürlüğü 3/6 sayfa, `/ai/*.json` yok, bilgi grafiği yalnızca LinkedIn.

**Alıntı botu erişimi** (`--ua-check`): OAI-SearchBot, Claude-SearchBot, PerplexityBot ve Googlebot 200 alıyor. robots.txt hepsine `Allow: /`. `llms.txt` 200 (14 KB), `/ai/summary.json` 404, `/ai.txt` 301.

**Sayfa doğrulaması:**

| Sayfa | Doğrulanan | Eksik kalan |
|---|---|---|
| `/web-sitesi-fiyatlari/` (24 Aralık 2026'ya kadar blog yazısıydı) | TL aralıkları, "Güncellendi: 12 Aralık 2026", kısa cevap, teklif kontrolü, sağlayıcı adları (Kod16, Tasarlab, Comsuite, İşinn, Piksel & Co) notta | Aralıkların satır bazında dayanak bağlantısı yok |
| `/` ve `/kurumsal-web-tasarim/` | 5.000 ₺ zaten "tanıtım sitesi" olarak etiketli; yenilenen ücretler ayrı gösteriliyor | Karşılaştırma tablosu yok |
| `/blog/web-sitesi-fiyatini-ne-belirler/` | 7 ölçütün tamamı + kırmızı bayraklar | Yan yana doldurulabilir tablo yoktu |
| `/seo-hizmeti/` | Tek seferlik ile devam eden çalışma ayrı kapsam olarak yazılı | Teslimat listesi yoktu |
| `/geo-hizmeti/` | Erişim, kaynak okunabilirliği, varlık tutarlılığı, şema, kaynak bağlantıları | Ölçüm örneğinin sınırı yazmıyordu |

**Bu turda sitede yapılanlar:**
- Fiyat rehberi: aralıklar gerçek tabloya taşındı, "Yenilenen giderler" ayrı sütun. Rakamlar değişmedi.
- Teklif rehberi: yedi ölçüt yan yana tablo (Kalem | Teklifte aranan | Boş kalırsa).
- SEO ve GEO hizmet sayfalarına "Teslimatlar" bölümü: tek seferlik inceleme, düzeltme, devam eden takip ayrı satırlarda.
- GEO sayfasına "Ölçümün sınırları" notu: sabit motor ve soru seti, küçük örneklem, tek yanıt genellenemez.

**Açık kalan:** motor yanıtları, alıntılanan alan adları ve marka bahsi henüz ölçülmedi. Semrush Türkiye ve Ahrefs DR verisi yok.

## 2026-12-14 — ikinci tur

**Ölçüm sonucu: yazar, tarih ve uzunluk puanı artırmıyor.** Üçü de zaten tam puan alıyordu:

| Kontrol | Durum | Not |
|---|---|---|
| `content/author` | 2/2 pass | Her içerik sayfasında görünür yazar + Person şeması vardı |
| `content/date` | 2/2 pass | Her yazıda yayın ve güncelleme tarihi `<time>` ile vardı |
| `content/words` | 3/3 pass | Sayfa başına ortalama 837 kelime; eşik 300 |

Kalan 3 puan hâlâ aynı yerlerde: `schema-visible` (3/6 sayfa), `ai-discovery` (`/ai/*.json`), `brand/kg` (yalnızca LinkedIn). Puan artırmak için yapılacak iş bunlar.

**Yine de yapılan iş: altı ince yazı genişletildi.** Ortalama kelime sayısı bir eşiği geçtiği için puanı değiştirmiyor, ama yapay zekâ yanıtlarında kaynak seçilme olasılığını artıran asıl şey derinlik.

| Yazı | Önce | Sonra |
|---|---|---|
| `yerel-seo-nedir` | 580 | 1589 |
| `google-isletme-profili-dogrulama` | 572 | 1634 |
| `yapay-zeka-ile-web-sitesi-yapmak` | 369 | 1857 |
| `chatgpt-isletmemi-gostermiyor` | 427 | 1455 |
| `chatgpt-business-hub-domain-dogrulama` | 413 | 1371 |
| `chatgpt-business-hub-persona-dogrulama` | 481 | 1271 |

Toplam 2842 → 9177 kelime. Altısı da `updated: 2026-12-14` taşıyor.

**İçerik kuralları (uygulandı):**
- Yazı gövdesine `h3`, `ol` ve `table` blokları eklendi; altı yazıda toplam 18 h3, 13 numaralı liste ve 5 tablo var.
- Her yazıya 2–5 iç bağlantı kondu; iki GBP yazısına Google'ın kendi yardım sayfaları, üç Business Hub yazısına OpenAI yardım sayfaları kaynak olarak eklendi.
- Zamanla eskiyecek tek cümle kaldırıldı ("29 Kasım 2026 itibarıyla … başvuru seçeneği açılıyor") — doğrulanamayan tarihli iddia yerine kapsamın ülkeye göre değiştiği yazıldı.

**CI koruması:** `test/content-standards.test.js`
- Her yazıda görünür yazar (`Yazan: Ali Ulu`) ve şemada `Person` yazar.
- `published`/`updated` ISO tarih, `updated >= published`, gelecek tarih yok, `dateModified` = `updated`, tarih sayfada `<time>` ile görünür.
- Yazı başına en az 600 kelime (bugünkü en kısa yazı 811).

## 2026-12-14 — üçüncü tur: kalan üç kontrol

| Kontrol | Önce | Sonra | Ne yapıldı |
|---|---|---|---|
| `schema-visible` | 3/6 sayfa (warn) | 54/54 sayfa (pass) | JSON-LD adları sayfadaki görünür H1 ile birebir eşlendi |
| `ai-discovery` | ai.txt var, JSON yok (warn) | 2/2 (pass) | `/ai/summary.json`, `/ai/faq.json`, `/ai/service.json` build'de üretiliyor |
| `brand/kg` | 1/2 (warn) | 1/2 (warn) | Değişmedi: gerçek Wikidata/Crunchbase kaydı yok, uydurma bağlantı eklenmedi |

Beklenen skor: **97 → 99**. Son puan dış bir kayda bağlı.

**Şema görünürlüğü nasıl düzeldi.** Denetim, JSON-LD'deki her `name`/`headline` değerinin sayfada görünmesini istiyor. Üç kaynak vardı:
- `WebPage.name` başlık + " · Lara" idi; artık sayfanın H1'i (`plainText()` ile etiketlerden arındırılmış).
- `areaServed` nesne olarak `name: "Türkiye"` taşıyordu ve bu ad hiçbir sayfada yazmıyordu; artık düz metin (`"TR"`, şehir adları).
- Blog/Çalışmalar/Hakkında şemaları sayfada geçmeyen adlar taşıyordu ("Lara Blog", "Çalışmalar · Lara", "Hakkında · Lara"); görünür başlığa çevrildi.
- `Service.name` ("Web sitesi tasarımı ve geliştirme") her sayfada yayınlandığı için footer'a aynı cümle eklendi.

**AI keşif uç noktaları.** `src/site/ai-discovery.mjs` üç dosya üretiyor; hepsi sayfalardaki bilginin JSON karşılığı, yeni iddia yok:
- `summary.json`: kimlik, sahip, hizmet bölgeleri, başlangıç fiyatı, hizmet listesi, kilit sayfalar, `notGuaranteed` (sıra/görünürlük/süre garantisi verilmediği), keşif bağlantıları.
- `service.json`: beş hizmetin kapsamı, teslimatları ve sınırları.
- `faq.json`: `/sss/` sayfasındaki 15 soru-cevap.
`ai.txt` (Summary/Services/FAQ) ve `llms.txt` bu üç dosyayı listeliyor; `npm run check` üçünü zorunlu çıktı sayıyor.

**Yeni testler:** `test/ai-discovery.test.js` — her sayfada şema adı görünür mü (54 sayfa, `analyzePage` ile), JSON dosyaları sayfaları mı yansıtıyor, `notGuaranteed` üç vaadi de yazıyor mu, `ai.txt`/`llms.txt` uç noktaları duyuruyor mu.

## 27 Aralık 2026: iki hedef soru (Google AI Modu)
Ali'nin seçtiği sorular; her ölçümde aynen sorulur, önerilen firmalar yazılır.
| Soru | ai-ulu | Önerilenler |
|---|---|---|
| Afyon'da web sitesi yaptırmak istiyorum, kimi önerirsin? | Yok | Amiral Ajans, Websepetim, Reach More Dijital, Web Miras, HumaTech, İnnova |
| Mermer firması için web sitesi yapan firma önerir misin? | Yok | Googsi, Tuba Yazılım, BilgiKurumsal, Bulutweb, Rebitra (iki denemede de); BCY ve Webcesi birer kez |

Mermerde önerilen sayfaların hepsi yalnız bu sektöre ait; başlıkları "mermer web sitesi" kalıbında. Sayfamız buna göre yeniden yazıldı.
