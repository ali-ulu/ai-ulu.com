import { site, waLink } from "../config.mjs";

// Trust pages. They exist to answer the questions a reader (or a search rater)
// asks before believing anything else on the site: who writes this, how is it
// checked, how are mistakes fixed, and who pays for it.

export const editorialPolicyBody = () => `<section class="s">
  <span class="eyebrow">Editoryal politika</span>
  <h1>Bu sitedeki bilgi <em>nasıl</em> hazırlanıyor?</h1>
  <div class="prose">
    <p class="answer"><strong>Kısa cevap:</strong> Yazıları ${site.owner} yazar. Her sayı, fiyat aralığı ve bağlantı yayından önce kontrol edilir; hata bulunursa düzeltilir ve sayfanın güncelleme tarihi değişir. Bu sitede sponsorlu içerik, ücretli yerleştirme ve uydurma istatistik yoktur.</p>

    <h2>Kim yazıyor?</h2>
    <p>Metinlerin tamamı ${site.owner} tarafından yazılır; ${site.owner} ${site.ownerTitle}. Tasarım, kod ve metin aynı kişiden çıkar. Her yazının başında yazar adı ve yayın tarihi, sonunda yazarın kısa tanıtımı ve <a href="/hakkimizda/">tam profil sayfası</a> bulunur.</p>

    <h2>Konular nasıl seçiliyor?</h2>
    <p>Yazılar, teklif görüşmelerinde ve iletişim formunda gerçekten sorulan sorulardan çıkar: fiyatı ne belirler, site ne zaman gerekir, aramada ve yapay zekâ yanıtlarında nasıl görünür. Cevabı bir arama sonucunda bulunamayan soruya yazı yazılır; aynı soruya ikinci bir sayfa açılmaz.</p>

    <h2>Bilgi nasıl doğrulanıyor?</h2>
    <ul>
      <li><strong>Resmî kaynak:</strong> Arama motoru ve platform davranışı iddia ediliyorsa Google Search Central, schema.org veya ilgili platformun kendi yardım dokümanı okunur. Yazının sonundaki kaynak listesi bu bağlantıları verir.</li>
      <li><strong>Kendi ölçümümüz:</strong> Bu sitenin hızı, sayfa ağırlığı ve yapay zekâ erişimi <a href="/checkup/">checkup aracıyla</a> ve depodaki <code>geo-audit</code> betiğiyle ölçülür. Sonuçlar tarihiyle birlikte <a href="/hakkimizda/#kanit">Hakkında</a> sayfasında durur.</li>
      <li><strong>Canlı test:</strong> Bir aracı veya yöntemi öneriyorsak önce kendimiz kullanırız. Kullanmadığımız bir aracı "en iyi" diye yazmayız.</li>
      <li><strong>Fiyat aralıkları:</strong> Piyasa aralıkları uydurulmaz; kaynağı ve derleme tarihi <a href="/web-sitesi-fiyatlari/">fiyat sayfasında</a> yazılıdır. Lara'nın kendi fiyatı teklifte kalem kalem belirtilir.</li>
    </ul>

    <h2>Yapay zekâ kullanımı</h2>
    <p>Metin taslaklarının, kodun ve kontrol listelerinin hazırlanmasında yapay zekâ araçlarından yararlanılır. Yayımlanan her sayfa yayından önce okunur; sayılar, fiyatlar, ürün adları ve bağlantılar tek tek kontrol edilir. Yapay zekâdan çıkan bir cümle doğrulanmadan yayına girmez. Bu yaklaşım Google'ın <a href="https://developers.google.com/search/blog/2023/02/google-search-and-ai-content" rel="noopener">yapay zekâ içeriği açıklamasıyla</a> ve <a href="https://developers.google.com/search/docs/fundamentals/creating-helpful-content" rel="noopener">insan odaklı içerik ölçütleriyle</a> aynı çizgidedir: ölçüt, metnin nasıl üretildiği değil, okura ne kattığıdır.</p>

    <h2>Düzeltme ve güncelleme</h2>
    <ul>
      <li><strong>Hata bildirimi:</strong> Yanlış bir sayı, eski bir fiyat veya ölü bir bağlantı görürseniz <a href="mailto:${site.email}">${site.email}</a> adresine yazın. Hangi sayfada neyin yanlış olduğunu belirtmeniz yeterli.</li>
      <li><strong>Düzeltme:</strong> Doğrulanan hata aynı gün düzeltilir. İçerik esaslı bir değişiklikse sayfanın "Güncellendi" tarihi değişir; yazım düzeltmesi gibi küçük değişikliklerde tarih şişirilmez.</li>
      <li><strong>Düzenli gözden geçirme:</strong> Fiyat ve hizmet sayfaları en geç altı ayda bir, blog yazıları yılda en az bir kez gözden geçirilir. Bağlantılar ve sürüm bilgileri kontrol edilir.</li>
    </ul>

    <h2>Bağımsızlık, sponsorluk ve reklam</h2>
    <p>Bu sitede sponsorlu yazı, ücretli bağlantı, komisyon karşılığı yerleştirilmiş öneri veya hediye ürün incelemesi yoktur. Bir iş birliği yapılırsa hem yazının başında hem bu sayfada açıkça belirtilir. Müşteri yorumları yalnızca teslimden sonra, gerçek müşteriden alındığında yayımlanır.${site.reviews.length ? ' Yayımlanan yorumlar <a href="/yorumlar/">yorumlar sayfasında</a>.' : ""}</p>

    <h2>Kaynaklar</h2>
    <ul class="bl-sources">
      <li><a href="https://developers.google.com/search/docs/fundamentals/creating-helpful-content" rel="noopener">Google Search Central: İnsan odaklı içerik oluşturma</a></li>
      <li><a href="https://developers.google.com/search/blog/2023/02/google-search-and-ai-content" rel="noopener">Google Search Central: Yapay zekâ içeriği hakkında</a></li>
      <li><a href="https://developers.google.com/search/docs/appearance/ai-features" rel="noopener">Google Search Central: Yapay zekâ özelliklerinde görünmek</a></li>
      <li><a href="https://developers.google.com/search/docs/appearance/publication-dates" rel="noopener">Google Search Central: Yayın ve güncelleme tarihleri</a></li>
      <li><a href="https://developers.google.com/search/docs/appearance/structured-data/profile-page" rel="noopener">Google Search Central: Yazar profili için ProfilePage yapılandırılmış verisi</a></li>
      <li><a href="https://static.googleusercontent.com/media/guidelines.raterhub.com/en//searchqualityevaluatorguidelines.pdf" rel="noopener">Google Arama Kalitesi Değerlendirici Yönergeleri (PDF)</a></li>
    </ul>

    <h2>İletişim</h2>
    <p>Soru, düzeltme veya itiraz için <a href="/iletisim/">iletişim sayfasından</a> ya da doğrudan <a href="mailto:${site.email}">${site.email}</a> adresinden yazabilirsiniz.</p>
  </div>
</section>`;

export const contactBody = () => `<section class="s">
  <span class="eyebrow">İletişim</span>
  <h1>Yazın, <em>aynı gün</em> cevap alın.</h1>
  <div class="prose">
    <p class="answer"><strong>Kısa cevap:</strong> En hızlı yol WhatsApp. Form veya e-posta da olur; ikisine de en geç 24 saat içinde, genellikle aynı gün dönülür. İlk görüşme ücretsizdir ve satış baskısı yoktur.</p>
    <h2>Hangi kanaldan ulaşabilirsiniz?</h2>
    <table>
      <thead><tr><th scope="col">Kanal</th><th scope="col">Adres</th><th scope="col">Ne zaman cevap gelir?</th></tr></thead>
      <tbody>
        <tr><th scope="row">WhatsApp</th><td><a href="${waLink("Merhaba, web sitem için yazıyorum.")}" rel="noopener">${site.phoneDisplay}</a></td><td>Aynı gün, çalışma saatleri içinde</td></tr>
        <tr><th scope="row">E-posta</th><td><a href="mailto:${site.email}">${site.email}</a></td><td>En geç 24 saat içinde</td></tr>
        <tr><th scope="row">Telefon</th><td><a href="tel:${site.phone}">${site.phoneDisplay}</a></td><td>Açılmazsa aynı gün geri arama</td></tr>
        <tr><th scope="row">Form</th><td>Aşağıdaki posta kartı</td><td>En geç 24 saat içinde</td></tr>
      </tbody>
    </table>
    <h2>İlk mesajda ne yazmalısınız?</h2>
    <ul>
      <li>Ne iş yaptığınız ve sitenin kime hitap edeceği.</li>
      <li>Siteniz varsa adresi; yoksa istediğiniz sayfalar.</li>
      <li>Bütçe aralığı ve ne zaman yayında olması gerektiği.</li>
      <li>Varsa beğendiğiniz bir site veya kaçındığınız bir örnek.</li>
    </ul>
    <p>Bu dört satır, ilk görüşmeyi kısaltır ve teklifin daha net çıkmasını sağlar. Kapsam ve fiyatın nasıl belirlendiğini <a href="/blog/web-sitesi-fiyatini-ne-belirler/">bu yazıda</a>, çalışma adımlarını <a href="/hakkimizda/">Hakkında</a> sayfasında bulabilirsiniz.</p>
    <h2>Nerede çalışıyoruz?</h2>
    <p>Stüdyo Türkiye'de, Afyonkarahisar merkezli. Görüşme, tasarım ve teslim online yürür; Türkiye'nin her ilinden ve yurt dışından müşteriyle çalışılır. Yüz yüze görüşme gerektiren işlerde önce konuşulur.</p>
    <h2>Gizlilik</h2>
    <p>Formda verdiğiniz bilgiler yalnızca size dönüş yapmak ve teklif hazırlamak için kullanılır; reklam amacıyla paylaşılmaz. Ayrıntılar <a href="/gizlilik/">Gizlilik ve KVKK</a> sayfasında, çalışma koşulları <a href="/kullanim-sartlari/">Kullanım şartları</a> sayfasında.</p>
  </div>
</section>`;
