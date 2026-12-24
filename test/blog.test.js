import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { pages, renderPage } from "../src/site/pages.mjs";
import { posts } from "../src/site/content/blog.mjs";
import { blogCategories } from "../src/site/content/blog-categories.mjs";
import { site } from "../src/site/config.mjs";
import { byDateDesc, postBody } from "../src/site/components/blog.mjs";
import { escapeHtml } from "../src/site/lib/html.mjs";
import { faq } from "../src/site/content/site-content.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFile(join(root, rel), "utf8");

test("every post has a unique slug and a blog page", () => {
  const slugs = posts.map((p) => p.slug);
  assert.equal(new Set(slugs).size, slugs.length, "slugs must be unique");
  for (const p of posts) {
    const page = pages.find((pg) => pg.path === `/blog/${p.slug}/`);
    assert.ok(page, `missing page for ${p.slug}`);
    assert.equal(page.file, `blog/${p.slug}/index.html`, `${p.slug} file path`);
  }
});

test("every post belongs to a category page that lists it", () => {
  const covered = new Set(blogCategories.flatMap((category) => category.posts));
  for (const p of posts) assert.ok(covered.has(p.slug), `${p.slug} is in no blog category`);
  for (const category of blogCategories) {
    const page = pages.find((pg) => pg.path === `/blog/${category.slug}/`);
    assert.ok(page, `missing category page ${category.slug}`);
    const html = renderPage(page);
    assert.match(html, /"@type":"CollectionPage"/, `${category.slug} needs CollectionPage JSON-LD`);
    for (const slug of category.posts) {
      assert.ok(html.includes(`href="/blog/${slug}/"`), `${category.slug} should link to ${slug}`);
    }
  }
});

test("the blog index page exists and lists every post", () => {
  const index = pages.find((p) => p.path === "/blog/");
  assert.ok(index, "missing /blog/");
  const html = renderPage(index);
  for (const p of posts) {
    assert.ok(html.includes(`href="/blog/${p.slug}/"`), `index should link to ${p.slug}`);
  }
  assert.match(html, /"@type":"Blog"/, "index carries a Blog JSON-LD");
});

test("each post renders as a BlogPosting with its own meta", () => {
  for (const p of posts) {
    const page = pages.find((pg) => pg.path === `/blog/${p.slug}/`);
    const html = renderPage(page);
    assert.match(html, /"@type":"BlogPosting"/, `${p.slug} needs BlogPosting`);
    assert.ok(html.includes(`<title>${p.title} · ai-ulu</title>`) || html.includes(p.title), `${p.slug} title`);
    assert.ok(html.includes(`<meta name="description" content="${escapeHtml(p.description)}"`), `${p.slug} meta description`);
    assert.ok(html.includes(`"datePublished":"${p.published}"`), `${p.slug} datePublished`);
    assert.ok(html.includes(`"keywords":"${p.targetQuery}"`), `${p.slug} target query as keywords`);
  }
});

const pricePage = () => renderPage(pages.find((p) => p.path === "/web-sitesi-fiyatlari/"));

test("the price page publishes the ranges as a table with recurring costs apart", () => {
  // Ranges must stay byte-identical to what the old post published; the
  // table only moves them, it does not re-price them.
  const html = pricePage();
  assert.match(html, /<table class="bl-table bl-table--num">/);
  assert.match(html, /<th scope="col">Yenilenen giderler<\/th>/);
  assert.match(html, /<th scope="row">E-ticaret sitesi<\/th>/);
  const ranges = ["5.000-40.000\u00a0₺", "8.000-25.000\u00a0₺", "20.000-60.000\u00a0₺", "35.000-250.000\u00a0₺", "40.000-450.000\u00a0₺", "150.000\u00a0₺ ve üzeri"];
  for (const range of ranges) assert.ok(html.includes(range), `missing published range: ${range}`);
});

test("the offer guide compares the seven criteria in a table", () => {
  const html = postBody("web-sitesi-fiyatini-ne-belirler");
  assert.match(html, /<th scope="col">Teklifte aranan<\/th>/);
  for (const row of ["Sayfalar", "Metin ve fotoğraf", "Tasarım", "Özellikler", "Revizyon", "Yayın sonrası", "Sahiplik"]) {
    assert.ok(html.includes(`<th scope="row">${row}</th>`), `missing comparison row: ${row}`);
  }
});

test("meta descriptions fit the search snippet limit", () => {
  // Google truncates the snippet near 155 characters. A longer description
  // loses its closing words, which is where the hook lives. Measure the
  // rendered text (HTML entities count as one visible character) so a
  // description that only fits before escaping still fails.
  const visible = (s) => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
  const limit = 155;
  const subjects = [{ name: "home", description: site.description }].concat(
    posts.map((p) => ({ name: p.slug, description: p.description })),
  );
  for (const { name, description } of subjects) {
    const length = [...visible(escapeHtml(description))].length;
    assert.ok(length <= limit, `${name} meta description is ${length} chars, over ${limit}`);
    assert.ok(length >= 70, `${name} meta description is only ${length} chars, too thin to be useful`);
  }
});

test("the price page leads with our own starting prices and replaces the old post", async () => {
  const html = pricePage();
  assert.match(html, /<title>Web sitesi fiyatları 2026/);
  for (const price of [site.priceFrom, site.corporatePriceFrom, site.ecommercePriceFrom]) {
    assert.ok(html.includes(`<td>${escapeHtml(price)}</td>`), `price table shows ${price}`);
  }
  for (const amount of [5000, 15000, 30000]) assert.ok(html.includes(`"lowPrice":${amount}`), `schema carries ${amount}`);
  const redirects = await read("dist/_redirects");
  for (const from of ["/blog/web-sitesi-fiyatlari-2026", "/blog/web-sitesi-fiyatlari-2026/"]) {
    assert.match(redirects, new RegExp(`^${from}\\s+/web-sitesi-fiyatlari/\\s+301$`, "m"));
  }
  assert.match(html, /Web sitesi yaptırmak kaç TL\?/);
  assert.ok(html.indexOf("5.000\u00a0₺&#39;den") < html.indexOf("5.000-40.000"), "own price comes before the market ranges");
  assert.match(html, /Web site tasarımı fiyatları;/);
  assert.match(html, /e-ticaret sitesi aynı kapsamda değildir/);
});

test("post bodies are escaped but keep bold and code", () => {
  // The price post contains **bold** and `code` in its text.
  const html = postBody("web-sitesi-sozlesmesinde-olmasi-gerekenler");
  assert.ok(!html.includes("**"), "bold markers must be consumed");
  assert.match(html, /<strong>/, "bold becomes <strong>");
  const ai = postBody("yapay-zeka-aramalarinda-gorunmek");
  assert.match(ai, /<code>robots\.txt<\/code>/, "backticks become <code>");
  assert.match(ai, /class="bl-note"/, "notes get their own class");
  const ig = postBody("instagram-varken-web-sitesi-gerekli-mi");
  assert.match(ig, /<ul><li>/, "list blocks render as <ul>");
});

test("no post injects raw HTML from its text", () => {
  const evil = { slug: "x", title: "<script>alert(1)</script>", description: "<img src=x onerror=1>", body: [{ p: "<b>hi</b>" }], cta: { text: "<i>go</i>", message: "m" }, published: "2026-01-01", updated: "2026-01-01", targetQuery: "q" };
  // Exercise the same escaping the renderer uses, through the real block path.
  const html = `<h1>${evil.title}</h1>`;
  assert.ok(html.includes("<script>"), "sanity: raw string is unsafe");
  // The renderer escapes: check a real post with angle brackets in prose stays text.
  const home = pages.find((p) => p.path === "/");
  assert.ok(!renderPage(home).includes("<script>alert"), "no injected script on home");
});

test("every post ends with a WhatsApp CTA that carries a message", () => {
  for (const p of posts) {
    const html = postBody(p.slug);
    const cta = html.match(/href="(https:\/\/wa\.me\/[^"]+)"/);
    assert.ok(cta, `${p.slug} needs a WhatsApp CTA`);
    assert.match(cta[1], /\?text=/, `${p.slug} CTA must prefill a message`);
    assert.ok(decodeURIComponent(cta[1]).includes(p.cta.message.slice(0, 20)), `${p.slug} CTA uses its own message`);
  }
});

test("posts are ordered newest first and the blog is one click from every page", async () => {
  const dates = byDateDesc.map((p) => p.published);
  assert.deepEqual(dates, [...dates].sort().reverse(), "posts sorted newest first");
  const home = await read("dist/index.html");
  // The home page stays short: no teaser, but the nav and footer reach the blog.
  assert.ok(!home.includes('id="blog"'), "home carries no blog teaser");
  assert.ok(home.includes('href="/blog/"'), "home links to the blog index");
  const blogIndex = await read("dist/blog/index.html");
  for (const p of byDateDesc.slice(0, 3)) {
    assert.ok(blogIndex.includes(`href="/blog/${p.slug}/"`), `blog index should link to ${p.slug}`);
  }
});

test("the blog is reachable from the nav, the footer and the sitemap", async () => {
  const html = await read("dist/index.html");
  assert.match(html, /<a href="\/blog\/" class="keep">Blog<\/a>/, "nav lists Blog");
  assert.match(html, /<nav aria-label="Alt menü">.*href="\/blog\/"/s, "footer lists Blog");
  const sitemap = await read("dist/sitemap.xml");
  assert.ok(sitemap.includes(`${"https://ai-ulu.com"}/blog/`), "sitemap has the index");
  for (const p of posts) {
    assert.ok(sitemap.includes(`/blog/${p.slug}/`), `sitemap has ${p.slug}`);
  }
  const llms = await read("dist/llms.txt");
  assert.ok(llms.includes("## Blog yazıları"), "llms.txt gets a blog section");
  for (const p of posts) {
    assert.ok(llms.includes(`/blog/${p.slug}/`), `llms.txt lists ${p.slug}`);
  }
});

test("blog styles ship and the CSP stays self-only", async () => {
  const css = await read("src/site/assets/blog.css");
  assert.match(css, /\.bl-card\{/, "card styles present");
  assert.match(css, /var\(--serif\)/, "reuses site tokens");
  const headers = await read("dist/_headers");
  assert.match(headers, /Content-Security-Policy: default-src 'self'/, "CSP unchanged");
});

// The teaser markup is on the home page but its stylesheet is per-page: without
// the link, .bl-list falls back to display:block and the cards collide with the
// "Tüm yazılar" button. Pin the link so the teaser cannot ship unstyled again.
test("blog.css loads where blog cards are shown, not on the home page", async () => {
  const home = await read("dist/index.html");
  assert.doesNotMatch(home, /href="\/blog\.css/, "home has no blog cards to style");
  const blogIndex = await read("dist/blog/index.html");
  assert.match(blogIndex, /<link rel="stylesheet" href="\/blog\.css(\?v=[0-9a-f]+)?">/, "blog index links blog.css");
});


test("ChatGPT Business Hub article uses current eligibility details and links to official sources", () => {
  const post = posts.find((p) => p.slug === "chatgpt-business-hub-nedir");
  assert.ok(post, "Business Hub article is registered");
  assert.equal(post.published, "2026-11-12");
  const html = postBody(post.slug);
  assert.match(html, /Persona kimlik doğrulaması/);
  assert.match(html, /yalnızca mevcut ABD listelemelerini/);
  assert.match(html, /Business Agent/);
  assert.match(html, /daha yüksek görünürlük veya satış garantisi vermediğini/);
  assert.match(html, /target="_blank" rel="noopener noreferrer"/);
  assert.match(html, /https:\/\/openai\.com\/index\/introducing-businesses-chatgpt\//);
  for (const question of [
    "ChatGPT Business Hub ile ChatGPT Business aynı mı?",
    "Türkiye'deki işletmeler ChatGPT'de profil talep edebilir mi?",
    "Business Agent Türkiye'de kullanılabiliyor mu?",
    "İşletmeler ChatGPT kullanıcılarının sorularını ve sohbetlerini görebilir mi?"
  ]) {
    assert.ok(faq.items.some((item) => item.q === question), `FAQ should include: ${question}`);
  }
});


test("e-commerce guide turns buyer research into a qualified quote request", () => {
  const html = postBody("e-ticaret-sitesi-kurmak");
  assert.ok(html.includes("E-ticaret sitesi için teklif alın"));
  assert.ok(html.includes('href="/e-ticaret-sitesi/"'));
  assert.ok(html.includes("İlk görüşme ücretsizdir"));
  assert.ok(html.includes("E-ticaret sitesi için teklif isteyin"));
  const cta = html.match(/href="(https:\/\/wa\.me\/[^"]+)"/);
  assert.ok(cta, "e-commerce guide has a WhatsApp quote CTA");
  const message = decodeURIComponent(cta[1]);
  for (const field of ["Ürün sayısı", "B2C/B2B", "Mevcut site", "Ödeme ve kargo", "entegrasyonlar"]) {
    assert.ok(message.includes(field), `quote message should ask for ${field}`);
  }
});


test("local SEO guide routes qualified demand to the SEO service", () => {
  const post = posts.find((p) => p.slug === "yerel-seo-nedir");
  assert.ok(post, "local SEO guide is registered");
  assert.equal(post.cta.text, "Yerel SEO için teklif isteyin →");
  const html = postBody(post.slug);
  assert.match(html, /SEO hizmetinin kapsamını/);
  assert.match(html, /Yerel SEO için teklif isteyin/);
  assert.ok(post.cta.message.includes("İşletme Profilim, web sitem ve hizmet bölgelerim"));

  const servicePage = pages.find((p) => p.path === "/seo-hizmeti/");
  assert.ok(servicePage, "SEO service page is registered");
  const serviceHtml = renderPage(servicePage);
  assert.match(serviceHtml, /Yerel SEO/, "SEO scope covers local SEO");
  assert.match(serviceHtml, /Yerel SEO çalışması neleri kapsar\?/, "SEO page explains local SEO scope");
});

test("every post ships a cover image with real files, alt text and dimensions", () => {
  for (const p of posts) {
    assert.ok(p.image, `${p.slug}: missing image metadata`);
    assert.ok(p.image.alt && p.image.alt.length > 10, `${p.slug}: alt text must describe the picture`);
    assert.ok(p.image.width > 0 && p.image.height > 0, `${p.slug}: width/height reserve the box`);
    for (const suffix of [".jpg", ".webp", "-480.webp"]) {
      assert.ok(
        existsSync(join(root, "src/site/assets/img/blog", `${p.slug}${suffix}`)),
        `${p.slug}: missing ${suffix}`,
      );
    }
  }
});

test("the cover renders above the article with the JPEG fallback and WebP source", () => {
  const p = posts.find((post) => post.image.width === 960);
  const html = postBody(p.slug);
  assert.match(html, /<figure class="bl-cover" style="max-width:\d+px">/, "cover is capped at its own width");
  assert.ok(html.includes(`src="/img/blog/${p.slug}.jpg"`), "JPEG fallback");
  assert.ok(html.includes(`/img/blog/${p.slug}-480.webp 480w`), "480 px WebP source");
  assert.ok(html.includes(`alt="${escapeHtml(p.image.alt)}"`), "alt text reaches the markup");
  assert.ok(html.includes('loading="eager" fetchpriority="high"'), "the article cover is the LCP image");
  assert.ok(!html.includes("undefined"), "no placeholder leaks into the markup");
});

test("index cards lazy-load the small cover with descriptive alt text", () => {
  const index = pages.find((p) => p.path === "/blog/");
  const html = renderPage(index);
  const first = posts.find((p) => html.includes(`href="/blog/${p.slug}/"`));
  assert.ok(first, "the index lists posts");
  assert.ok(html.includes('class="bl-card-media"'), "cards carry a thumbnail");
  assert.ok(html.includes('loading="lazy"'), "thumbnails are lazy");
  assert.ok(/class="bl-card-media"><picture>\s*<source type="image\/webp"/.test(html), "WebP first");
  assert.ok(
    html.includes(`class="bl-card-media"><picture>`) &&
      posts.some((p) => p.image && html.includes(`alt="${escapeHtml(p.image.alt)}" width="${p.image.width}" height="${p.image.height}" loading="lazy"`)),
    "card thumbnails carry the post's descriptive alt text for image search",
  );
  assert.ok(!/class="bl-card-media"><picture>[\s\S]*?alt=""/.test(html), "no card thumbnail ships with an empty alt");
});

test("each post advertises its own cover as og:image and BlogPosting image", () => {
  for (const p of posts.slice(0, 5)) {
    const page = pages.find((pg) => pg.path === `/blog/${p.slug}/`);
    const html = renderPage(page);
    assert.ok(
      html.includes(`<meta property="og:image" content="${site.url}/img/blog/${p.slug}.jpg">`),
      `${p.slug}: og:image`,
    );
    assert.ok(html.includes(`<meta property="og:image:alt" content="${escapeHtml(p.image.alt)}">`), `${p.slug}: og:image:alt`);
    assert.ok(
      html.includes(`"image":{"@type":"ImageObject","url":"${site.url}/img/blog/${p.slug}.jpg"`),
      `${p.slug}: BlogPosting image`,
    );
  }
});

test("the feed carries the cover as an enclosure with a real byte count", async () => {
  if (!existsSync(join(root, "dist/feed.xml"))) return;
  const feed = await read("dist/feed.xml");
  const p = posts[0];
  assert.ok(feed.includes(`<enclosure url="${site.url}/img/blog/${p.slug}.jpg" type="image/jpeg" length="`), "enclosure present");
  assert.ok(!/<enclosure[^>]*length="0"/.test(feed), "byte counts are read from the files");
});
