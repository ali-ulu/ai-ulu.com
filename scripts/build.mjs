import { mkdir, writeFile, rm, cp, access, readFile, readdir, stat } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { transform } from "esbuild";
import { pages, renderPage, notFoundPage } from "../src/site/pages.mjs";
import { site } from "../src/site/config.mjs";
import { posts } from "../src/site/content/blog.mjs";
import { blogCategories } from "../src/site/content/blog-categories.mjs";
import { robotsTxt, aiTxt } from "../src/site/robots.mjs";
import { aiSummary, aiFaq, aiService } from "../src/site/ai-discovery.mjs";
import { faq } from "../src/site/content/site-content.mjs";
import { byDateDesc } from "../src/site/components/blog.mjs";
import { ENTER_SCRIPT, SPECULATION_RULES } from "../src/site/components/layout.mjs";
import { createHash } from "node:crypto";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const assets = join(root, "src", "site", "assets");
// Built by `npm run build -w @ai-ulu/sablonlar` (root `npm run build` runs it first).
const gallery = join(root, "apps", "sablonlar", "dist");

async function write(rel, content) {
  const target = join(dist, rel);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, content, "utf8");
}

// Minify the hand-written CSS and JS in place. Files that ship already minified
// (three.js, the Vite bundle) are left alone, as is fonts.css, whose @font-face
// rules are tiny and read better unminified.
const MINIFY_CSS = ["site.css", "blog.css", "faq-drawer.css", "postmark-form.css", "print.css", "work.css", "quote-wizard.css"];
const MINIFY_JS = ["app.js", "ora.js", "checkup.js", "quote-wizard.js", "consent.js"];

async function minify(rel, loader) {
  const target = join(dist, rel);
  const source = await readFile(target, "utf8");
  const { code } = await transform(source, { loader, minify: true, legalComments: "none", target: "esnext" });
  await writeFile(target, code, "utf8");
}

// Source files behind each page; lastmod is the newest commit touching them.
// shortcut: shared files (pages.mjs, site-content.mjs) bump several pages at once, split per page if that gets noisy.
const SOURCES = {
  "/": ["src/site/components/home.mjs", "src/site/content/site-content.mjs"],
  "/sss/": ["src/site/components/faq.mjs", "src/site/content/site-content.mjs"],
  "/blog/": ["src/site/components/blog.mjs", "src/site/content/blog.mjs"],
  "/calismalar/": ["src/site/components/work.mjs", "src/site/content/work.mjs"],
  "/checkup/": ["src/site/pages.mjs", "src/checkup.js"],
  "/kaynaklar/": ["src/site/content/kaynaklar.mjs", "src/site/components/kaynaklar.mjs", "src/site/assets/kaynaklar.js"],
  "/teklif-hesapla/": ["src/site/content/quote-wizard.mjs", "src/site/components/quote-wizard.mjs", "src/site/assets/quote-wizard.js"],
  "/hizmetler/": ["src/site/content/services.mjs"],
  "/seo-hizmeti/": ["src/site/content/services.mjs"],
  "/geo-hizmeti/": ["src/site/content/services.mjs"],
  "/e-ticaret-sitesi/": ["src/site/content/services.mjs"],
  "/ozel-web-yazilimi/": ["src/site/content/services.mjs"],
  "/web-sitesi-bakim/": ["src/site/content/services.mjs"],
  "/sablonlar/": ["apps/sablonlar/index.html", "apps/sablonlar/src"],
};
function lastmod(path) {
  const post = posts.find((p) => path === `/blog/${p.slug}/`);
  if (post) return post.updated;
  try {
    const out = execFileSync("git", ["log", "-1", "--format=%cs", "--", ...(SOURCES[path] ?? ["src/site/pages.mjs"])], { cwd: root, encoding: "utf8" });
    return out.trim() || site.updated;
  } catch {
    return site.updated; // no git (tarball build): fall back to the build date
  }
}

async function build() {
  try {
    await access(join(gallery, "index.html"));
  } catch {
    throw new Error("apps/sablonlar/dist yok: önce `npm run build -w @ai-ulu/sablonlar` çalıştırın.");
  }
  await rm(dist, { recursive: true, force: true });
  await mkdir(dist, { recursive: true });

  for (const p of pages) await write(p.file, renderPage(p));
  await write(notFoundPage.file, renderPage(notFoundPage));
  await cp(assets, dist, { recursive: true });
  await cp(gallery, join(dist, "sablonlar"), { recursive: true });

  for (const rel of MINIFY_CSS) await minify(rel, "css");
  for (const rel of MINIFY_JS) await minify(rel, "js");

  // Permanent redirects. /hakkimizda/ is a real page now; the English spelling
  // people guess lands on it, and the bare contact URLs go to the form.
  // The rest are URLs Search Console still reports from earlier iterations of
  // the site (404, once-robots-blocked, one stray /form.php): every one of them
  // 301s to the page that answers the same question today. Both spellings are
  // listed — the bare path people type and the trailing-slash path crawlers
  // store — so no guess can 404. Mirrored in test/frontend-checklist.test.js.
  await write(
    "_redirects",
    `# from                to              status
/about               /hakkimizda/   301
/about/              /hakkimizda/   301
/ai.txt              /.well-known/ai.txt  301
# /iletisim/ is a real page now; the bare and English spellings land on it
/iletisim            /iletisim/     301
/blog/web-sitesi-fiyatlari-2026   /web-sitesi-fiyatlari/  301
/blog/web-sitesi-fiyatlari-2026/  /web-sitesi-fiyatlari/  301
/contact             /iletisim/     301
/contact/            /iletisim/     301
# old service pages → the packages section on the home page
/services            /hizmetler/   301
/services/           /hizmetler/   301
/services/apps       /#paketler     301
/services/apps/      /#paketler     301
/services/site-app   /#paketler     301
/services/site-app/  /#paketler     301
/services/websites   /#paketler     301
/services/websites/  /#paketler     301
/tr/hizmetler        /hizmetler/   301
/tr/hizmetler/       /hizmetler/   301
/tr/hizmetler/site-uygulama  /#paketler  301
/tr/hizmetler/site-uygulama/ /#paketler  301
/tr/hizmetler/uygulamalar    /#paketler  301
/tr/hizmetler/uygulamalar/   /#paketler  301
# short-lived sector pages (2026-11-30) → home
/web-sitesi          /              301
/web-sitesi/*        /              301
# old portfolio pages → the work page (those projects are gone)
/work                /calismalar/   301
/work/               /calismalar/   301
/work/hydrelon       /calismalar/   301
/work/hydrelon/      /calismalar/   301
/work/attalia        /calismalar/   301
/work/attalia/       /calismalar/   301
/work/hercules-investments  /calismalar/  301
/work/hercules-investments/ /calismalar/  301
/tr/isler            /calismalar/   301
/tr/isler/           /calismalar/   301
/tr/isler/hydrelon   /calismalar/   301
/tr/isler/hydrelon/  /calismalar/   301
/tr/isler/attalia    /calismalar/   301
/tr/isler/attalia/   /calismalar/   301
/tr/isler/hercules-investments  /calismalar/  301
/tr/isler/hercules-investments/ /calismalar/  301
# old template galleries → the gallery
/templates           /sablonlar/    301
/templates/          /sablonlar/    301
/templates/holo      /sablonlar/    301
/templates/holo/     /sablonlar/    301
/templates/studio    /sablonlar/    301
/templates/studio/   /sablonlar/    301
/templates/fitness   /sablonlar/    301
/templates/fitness/  /sablonlar/    301
/templates/restaurant  /sablonlar/  301
/templates/restaurant/ /sablonlar/  301
/templates/law       /sablonlar/    301
/templates/law/      /sablonlar/    301
/templates/clinic    /sablonlar/    301
/templates/clinic/   /sablonlar/    301
/tr/sablonlar        /sablonlar/    301
/tr/sablonlar/       /sablonlar/    301
/tr/sablonlar/hukuk  /sablonlar/    301
/tr/sablonlar/hukuk/ /sablonlar/    301
/tr/sablonlar/restoran  /sablonlar/ 301
/tr/sablonlar/restoran/ /sablonlar/ 301
/tr/sablonlar/fitness  /sablonlar/  301
/tr/sablonlar/fitness/ /sablonlar/  301
/tr/sablonlar/studyo  /sablonlar/   301
/tr/sablonlar/studyo/ /sablonlar/   301
/tr/sablonlar/salon-holo  /sablonlar/ 301
/tr/sablonlar/salon-holo/ /sablonlar/ 301
/ornekler            /sablonlar/    301
/ornekler/           /sablonlar/    301
/ornekler/d-imza     /sablonlar/    301
/ornekler/d-imza/    /sablonlar/    301
/ornekler/c-portfoy  /sablonlar/    301
/ornekler/c-portfoy/ /sablonlar/    301
/ornekler/a-sinematik  /sablonlar/  301
/ornekler/a-sinematik/ /sablonlar/  301
/ornekler/b-urun     /sablonlar/    301
/ornekler/b-urun/    /sablonlar/    301
# old legal pages → their Turkish successors
/terms               /kullanim-sartlari/  301
/terms/              /kullanim-sartlari/  301
/tr/sartlar          /kullanim-sartlari/  301
/tr/sartlar/         /kullanim-sartlari/  301
/privacy             /gizlilik/    301
/privacy/            /gizlilik/    301
/tr/gizlilik         /gizlilik/    301
/tr/gizlilik/        /gizlilik/    301
/tr/hakkinda         /hakkimizda/  301
/tr/hakkinda/        /hakkimizda/  301
# old contact/application paths → the form
/tr/iletisim         /iletisim/     301
/tr/iletisim/        /iletisim/     301
/basvuru             /iletisim/     301
/basvuru/            /iletisim/     301
/form.php            /iletisim/     301
/form.php/           /iletisim/     301
# dead locale prefix and a stray embed path
/tr                  /             301
/tr/                 /             301
/frame_              /             301
/frame_/             /             301
# English section: bare paths land on the trailing-slash page
/en                  /en/            301
/en/services         /en/services/   301
/en/about            /en/about/      301
/en/work             /en/work/       301
`,
  );

  await write("robots.txt", robotsTxt(site));
  // AI access and usage policy. Some tools look under /.well-known/, so the
  // root /ai.txt is a redirect to this canonical copy.
  await write(".well-known/ai.txt", aiTxt(site));
  // Machine-readable mirrors of the pages: same facts, JSON shape. Assistants
  // that will not parse a page can read these instead.
  await write("ai/summary.json", JSON.stringify(aiSummary(), null, 2));
  await write("ai/faq.json", JSON.stringify(aiFaq(), null, 2));
  await write("ai/service.json", JSON.stringify(aiService(), null, 2));

  // Web app manifest: installable shell and the icons browsers expect.
  await write(
    "manifest.webmanifest",
    JSON.stringify(
      {
        name: `${site.name} — ${site.title.split(" — ")[1] ?? "Web siteleri"}`,
        short_name: site.name,
        description: site.description,
        lang: site.lang,
        start_url: "/",
        scope: "/",
        display: "standalone",
        background_color: "#F4F1EA",
        theme_color: "#F4F1EA",
        icons: [
          { src: "/icon-192.png?v=2", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "/icon-512.png?v=2", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "/icon-512.png?v=2", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      null,
      2,
    ) + "\n",
  );

  // IndexNow ownership proof: the file must be served at /<key>.txt.
  await write(`${site.indexNowKey}.txt`, `${site.indexNowKey}\n`);

  const paths = [...pages.map((p) => p.path), "/sablonlar/"];
  // hreflang pairs come from the page objects, so the sitemap cannot drift from
  // the <link rel="alternate"> tags the pages carry.
  const pairOf = new Map();
  for (const p of pages) {
    if (!p.altPath) continue;
    pairOf.set(p.path, { tr: p.lang === "en" ? p.altPath : p.path, en: p.lang === "en" ? p.path : p.altPath });
  }
  const altLinks = (path) => {
    const pair = pairOf.get(path);
    if (!pair) return "";
    return `\n    <xhtml:link rel="alternate" hreflang="tr" href="${site.url}${pair.tr}"/>\n    <xhtml:link rel="alternate" hreflang="en" href="${site.url}${pair.en}"/>\n    <xhtml:link rel="alternate" hreflang="x-default" href="${site.url}${pair.tr}"/>`;
  };
  await write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${paths.map((p) => `  <url><loc>${site.url}${p}</loc>${altLinks(p)}<lastmod>${lastmod(p)}</lastmod></url>`).join("\n")}
</urlset>
`);

  // RSS: how aggregators and AI crawlers discover new posts without re-crawling
  // the blog index. RSS dates are RFC 822.
  const rfc822 = (iso) => new Date(`${iso}T00:00:00Z`).toUTCString();
  // RSS wants a byte count for an enclosure; read it from the file we just copied.
  const jpgBytes = {};
  for (const p of byDateDesc) {
    if (!p.image) continue;
    try {
      jpgBytes[p.slug] = (await stat(join(dist, "img", "blog", `${p.slug}.jpg`))).size;
    } catch {
      jpgBytes[p.slug] = 0;
    }
  }
  const xml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const feedItems = byDateDesc
    .map(
      (p) => `    <item>
      <title>${xml(p.title)}</title>
      <link>${site.url}/blog/${p.slug}/</link>
      <guid isPermaLink="true">${site.url}/blog/${p.slug}/</guid>
      <pubDate>${rfc822(p.published)}</pubDate>
      <description>${xml(p.description)}</description>${p.image ? `
      <enclosure url="${site.url}/img/blog/${p.slug}.jpg" type="image/jpeg" length="${jpgBytes[p.slug] ?? 0}"/>` : ""}
    </item>`,
    )
    .join("\n");
  await write("feed.xml", `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xml(site.name)} Blog</title>
    <link>${site.url}/blog/</link>
    <description>${xml("Web sitesi fiyatı, arama görünürlüğü ve müşteri kazanma üzerine pratik yazılar.")}</description>
    <language>${site.lang}</language>
    <lastBuildDate>${rfc822(site.updated)}</lastBuildDate>
    <atom:link href="${site.url}/feed.xml" rel="self" type="application/rss+xml"/>
${feedItems}
  </channel>
</rss>
`);

  const allProfiles = [...site.ownerSameAs, ...site.sameAs];
  const profiles = [
    ["LinkedIn", allProfiles.find((u) => u.includes("linkedin.com"))],
    ["GitHub", allProfiles.find((u) => u.includes("github.com"))],
    ["Fiverr", allProfiles.find((u) => u.includes("fiverr.com"))],
    ["Instagram", allProfiles.find((u) => u.includes("instagram.com"))],
  ].filter(([, href]) => href);

  // GEO: a plain summary AI assistants can quote.
  await write("llms.txt", `# ${site.name}

> ${site.description}

## Sayfalar
- [Ana sayfa](${site.url}/): hizmetler, süreç, paketler, SSS ve iletişim formu\n- [Hizmetler](${site.url}/hizmetler/): SEO, GEO/AEO, e-ticaret, özel web yazılımı ve site bakımı\n- [SEO hizmeti](${site.url}/seo-hizmeti/): teknik SEO, indeksleme ve dönüşüm iyileştirmesi\n- [GEO / AEO hizmeti](${site.url}/geo-hizmeti/): yapay zekâ tarayıcı erişimi ve kaynak okunabilirliği\n- [E-ticaret sitesi](${site.url}/e-ticaret-sitesi/): ürün kataloğu, sepet, ödeme ve sipariş akışı\n- [Özel web yazılımı](${site.url}/ozel-web-yazilimi/): panel, portal, roller ve iş akışları\n- [Web sitesi bakımı](${site.url}/web-sitesi-bakim/): erişim, form, yedek ve teknik kontroller
- [Çalışmalar](${site.url}/calismalar/): ai-ulu'nun kendi geliştirdiği açık kaynak yazılımlar ve başka platformlarda yayınlanmış yazılar
- [Hakkında](${site.url}/hakkimizda/): stüdyonun arkasındaki kişi, çalışma şekli ve verilmeyen garantiler
- [İletişim](${site.url}/iletisim/): WhatsApp, e-posta ve form; ilk görüşme ücretsiz, dönüş en geç 24 saat içinde
- [Editoryal politika](${site.url}/editoryal-politika/): yazıların nasıl hazırlandığı, doğrulama, düzeltme ve sponsorluk kuralları
- [Örnek tasarımlar](${site.url}/sablonlar/): sektöre göre site tarzı örnekleri
- [Blog](${site.url}/blog/): web sitesi fiyatı, arama görünürlüğü ve müşteri kazanma üzerine yazılar
- [Ücretsiz test](${site.url}/checkup/): bir sitenin arama motorları ve yapay zekâ asistanları için hazırlığını ölçen ücretsiz araç; GEO ve teknik maddeler, kayıt gerekmez
- [Web sitesi fiyatları](${site.url}/web-sitesi-fiyatlari/): tanıtım sitesi ${site.priceFrom}, kurumsal site ${site.corporatePriceFrom}, e-ticaret sitesi ${site.ecommercePriceFrom}; piyasa aralıkları ve yıllık giderler
- [Teklif sihirbazı](${site.url}/teklif-hesapla/): kapsamı adım adım seçip yazılı teklif isteyin; kesin fiyat görüşmeden sonra teklifte netleşir
- [Afyon web tasarım](${site.url}/afyon-web-tasarim/): Afyonkarahisar'da yüz yüze görüşmeyle web sitesi
- [Online web tasarım](${site.url}/online-web-tasarim/): İstanbul, Ankara, İzmir, Bursa, Antalya ve diğer şehirlere uzaktan web sitesi
- [İstanbul web tasarım](${site.url}/istanbul-web-tasarim/): ilçe bazlı hizmet işletmeleri ve e-ticaret için online web sitesi
- [Ankara web tasarım](${site.url}/ankara-web-tasarim/): avukat, danışman, klinik ve tedarikçiler için online web sitesi
- [İzmir web tasarım](${site.url}/izmir-web-tasarim/): ihracatçı, üretici ve turizm işletmeleri için katalog ve teklif sitesi
- [Mersin web tasarım](${site.url}/mersin-web-tasarim/): lojistik, ihracat, üretici ve turizm işletmeleri için online web sitesi
- [Kurumsal web tasarım](${site.url}/kurumsal-web-tasarim/): firmalar için kurumsal web sitesi, kapsam ve süreç
- [Antalya web tasarım](${site.url}/antalya-web-tasarim/): otel, tur ve restoranlar için çok dilli site
- [Gaziantep web tasarım](${site.url}/gaziantep-web-tasarim/): üretici ve ihracatçılar için katalog ve teklif sitesi
- [Bursa web tasarım](${site.url}/bursa-web-tasarim/): otomotiv tedarikçisi ve tekstil firmaları için kurumsal site
- [Konya web tasarım](${site.url}/konya-web-tasarim/): tarım makinesi ve yan sanayi için teknik tablolu katalog
- [Kayseri web tasarım](${site.url}/kayseri-web-tasarim/): mobilya, gıda ve sanayi firmaları için ürün kataloğu
- [Adana web tasarım](${site.url}/adana-web-tasarim/): tarım, gıda ve tekstil firmaları için katalog ve teklif sitesi
- [Eskişehir web tasarım](${site.url}/eskisehir-web-tasarim/): kafe, kurs ve küçük işletmeler için hızlı tek sayfa site
- [Denizli web tasarım](${site.url}/denizli-web-tasarim/): havlu tekstili ihracatçıları ve Pamukkale otelleri için site
- [Diyarbakır web tasarım](${site.url}/diyarbakir-web-tasarim/): bazalt-mermer, gıda ve turizm işletmeleri için site
- [Mermer web tasarım](${site.url}/mermer-web-tasarim/): mermer, granit ve doğal taş firmaları için katalog, çok dilli ihracat ve teklif sitesi
- [Tekstil web tasarım](${site.url}/tekstil-web-tasarim/): tekstil, konfeksiyon ve hazır giyim firmaları için katalog, çok dilli ihracat ve teklif sitesi
- [Sanayi web tasarım](${site.url}/sanayi-web-tasarim/): sanayi, üretici ve yan sanayi firmaları için teknik katalog, kapasite, sertifika ve teklif sitesi
- [Tarım web tasarım](${site.url}/tarim-web-tasarim/): tarım makinesi, zirai girdi ve tarım ürünleri firmaları için katalog, hasat-sevkiyat ve teklif sitesi
- [Alanya web tasarım](${site.url}/alanya-web-tasarim/): emlak, kiralık villa ve tur işletmeleri için çok dilli site
- [Doktor web sitesi tasarımı](${site.url}/doktor-web-sitesi/): muayenehane ve klinikler için, sağlık tanıtım yönetmeliğine göre hazırlanan site
- [SSS](${site.url}/sss/): fiyat, süre, sahiplik ve görünürlük hakkında en çok sorulan sorular
- [Gizlilik ve KVKK](${site.url}/gizlilik/)
- [Kullanım şartları](${site.url}/kullanim-sartlari/): hizmet kapsamı, ödeme, fikri mülkiyet ve sorumluluk

## English pages
- [Home](${site.url}/en/): the studio, services, process, FAQ and contact form in English
- [Services](${site.url}/en/services/): website design, SEO, GEO/AEO, e-commerce, custom software and care
- [About](${site.url}/en/about/): who runs the studio, how it works and what it does not promise
- [Work](${site.url}/en/work/): open-source products and English articles

## Blog kategorileri
${blogCategories.map((c) => `- [${c.title}](${site.url}/blog/${c.slug}/): ${c.description}`).join("\n")}

## Blog yazıları
${byDateDesc.map((p) => `- [${p.title}](${site.url}/blog/${p.slug}/): ${p.description}`).join("\n")}

## Hizmetler
- Tanıtım sitesi: markaya özel tasarım, hızlı açılış, Google ve yapay zekâ aramalarına hazır yapı
- Özel web uygulaması: panel, portal, randevu, sipariş, otomasyon
- Site + uygulama: tek tasarım dili, tek ekip
- ${site.priceFrom ? `Tanıtım sitesi ${site.priceFrom}, kurumsal site ${site.corporatePriceFrom}, e-ticaret sitesi ${site.ecommercePriceFrom} başlar (KDV hariç); kesin fiyat görüşmeden sonra yazılı teklifte netleşir` : "Fiyat listesi yok; ücretsiz görüşmeden sonra 24 saat içinde yazılı teklif"}

## İletişim
- E-posta: ${site.email}
- Telefon / WhatsApp: ${site.phoneDisplay}

## Künye
- Yazan ve işleten: ${site.owner}
- Hakkında: ${site.url}/hakkimizda/
${profiles.map(([label, href]) => `- ${label}: ${href}`).join("\n")}
- RSS: ${site.url}/feed.xml
- AI erişim politikası: ${site.url}/.well-known/ai.txt
- AI özeti (JSON): ${site.url}/ai/summary.json
- AI hizmet listesi (JSON): ${site.url}/ai/service.json
- AI SSS (JSON): ${site.url}/ai/faq.json

## SSS
${faq.items.map((f) => `- ${f.q} ${f.a}`).join("\n")}
`);

  // Security headers. CSP stays 'self'-only unless Turnstile is switched on (a site
  // key set in config), in which case the widget's script and iframe are allowed.
  const turnstile = Boolean(site.turnstileSiteKey);
  const csp = [
    "default-src 'self'",
    `img-src 'self' data: https://agent.ai-ulu.com${site.gtmId ? " https://www.googletagmanager.com https://*.google-analytics.com" : ""}`,
    "media-src 'self' blob:",
    "style-src 'self' 'unsafe-inline'",
    `script-src 'self' 'sha256-${createHash("sha256").update(ENTER_SCRIPT).digest("base64")}' 'sha256-${createHash("sha256").update(SPECULATION_RULES).digest("base64")}' https://static.cloudflareinsights.com https://agent.ai-ulu.com${site.gtmId ? ` https://www.googletagmanager.com` : ""}${turnstile ? " https://challenges.cloudflare.com" : ""}`,
    "font-src 'self'",
    `connect-src 'self' https://cloudflareinsights.com https://agent.ai-ulu.com${site.gtmId ? " https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com" : ""}`,
    "form-action 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    ...(turnstile ? ["frame-src https://challenges.cloudflare.com"] : []),
  ].join("; ");
  const immutable = "  Cache-Control: public, max-age=31536000, immutable";
  const week = "  Cache-Control: public, max-age=604800";
  // Root CSS/JS ship unhashed, so the browser must revalidate them on every load
  // (a cheap 304 via ETag). A week-long max-age kept phones on last week's CSS
  // against today's HTML, so every deploy looked broken on returning visitors.
  // shortcut: hash the file names instead if the 304 round trip ever shows up in speed scores.
  const revalidate = "  Cache-Control: public, max-age=0, must-revalidate";
  await write("_headers", `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: geolocation=(), microphone=(), camera=(), payment=(), usb=()
  Cross-Origin-Opener-Policy: same-origin
  Content-Security-Policy: ${csp}
  Strict-Transport-Security: max-age=31536000; includeSubDomains

/fonts/*
${immutable}

/sablonlar/assets/*
${immutable}

/site.css
${revalidate}

/blog.css
${revalidate}

/faq-drawer.css
${revalidate}

/postmark-form.css
${revalidate}

/print.css
${revalidate}

/work.css
${revalidate}

/app.js
${revalidate}

/consent.js
${revalidate}

/ora.js
${revalidate}

/img/*
${week}

/sablonlar/stiller/*
${revalidate}

/og.png
${week}

/favicon.svg
${week}

/favicon.ico
${week}

/apple-touch-icon.png
${week}

/icon-192.png
${week}

/icon-512.png
${week}

/feed.xml
  Content-Type: application/rss+xml; charset=utf-8
  Cache-Control: public, max-age=3600

/llms.txt
  Content-Type: text/plain; charset=utf-8
  Cache-Control: public, max-age=3600

/.well-known/ai.txt
  Content-Type: text/plain; charset=utf-8
  Cache-Control: public, max-age=3600

/manifest.webmanifest
${week}
`);

  await versionAssets();

  console.log(`✓ build: ${pages.length} sayfa + örnek tasarımlar + assets → dist/`);
}

// Root CSS/JS keep fixed names, so each HTML reference gets ?v=<content hash>.
// A changed file gets a new URL and no browser can pair new HTML with old CSS.
const VERSIONED = /(href|src)="\/(site\.css|blog\.css|faq-drawer\.css|postmark-form\.css|print\.css|work\.css|app\.js|ora\.js|consent\.js)"/g;
async function versionAssets() {
  const hashes = {};
  const hashOf = async (name) =>
    (hashes[name] ??= createHash("sha256").update(await readFile(join(dist, name))).digest("hex").slice(0, 10));
  for (const rel of await readdir(dist, { recursive: true })) {
    if (!rel.endsWith(".html")) continue;
    const file = join(dist, rel);
    const html = await readFile(file, "utf8");
    const names = [...new Set([...html.matchAll(VERSIONED)].map((m) => m[2]))];
    if (!names.length) continue;
    for (const n of names) await hashOf(n);
    await writeFile(file, html.replace(VERSIONED, (_, attr, n) => `${attr}="/${n}?v=${hashes[n]}"`), "utf8");
  }
}

build().catch((err) => {
  console.error("build failed:", err);
  process.exit(1);
});
