import { test } from "node:test";
import assert from "node:assert/strict";
import { posts } from "../src/site/content/blog.mjs";
import { findPost, postBody } from "../src/site/components/blog.mjs";

// The Business Hub cluster is the site's first topic cluster: a pillar post
// plus support posts, tied together with real internal links. These tests keep
// that wiring honest without pinning the prose.
test("every related slug points at a real post", () => {
  for (const p of posts) {
    for (const slug of p.related || []) {
      assert.ok(findPost(slug), `${p.slug} related → ${slug}: no such post`);
      assert.notEqual(slug, p.slug, `${p.slug} must not link to itself`);
    }
  }
});

test("related posts render as an internal-link nav on the article page", () => {
  const pillar = postBody("chatgpt-business-hub-nedir");
  assert.match(pillar, /class="bl-related"/);
  for (const slug of ["chatgpt-business-hub-kurulumu", "chatgpt-business-hub-ucretli-mi", "chatgpt-isletmemi-gostermiyor"]) {
    assert.ok(pillar.includes(`href="/blog/${slug}/"`), `pillar should link to ${slug}`);
  }
  // Posts without a cluster stay clean: no empty nav, no stray whitespace line.
  const plain = postBody("web-sitesi-efekt-promptlari");
  assert.ok(!plain.includes("bl-related"), "no related nav without related posts");
  assert.doesNotMatch(plain, /[ \t]+\n/, "no trailing whitespace in the article chrome");
});

test("inline markdown links stay same-site and escaped", () => {
  const html = postBody("chatgpt-business-hub-kurulumu");
  // Internal links written as [label](/blog/slug/) become real anchors.
  assert.match(html, /<a href="\/blog\/chatgpt-business-hub-nedir\/">/);
  // Renderer invariant: prose anchors are same-site paths; the only outbound
  // href on a post page is the WhatsApp CTA and the https-only sources block.
  const hrefs = [...html.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => m[1]);
  for (const href of hrefs) {
    assert.ok(
      href.startsWith("/") || href.startsWith("https://wa.me/") || href.startsWith("https://openai.com/") || href.startsWith("https://help.openai.com/"),
      `unexpected href in prose: ${href}`,
    );
    assert.ok(!href.startsWith("//"), "protocol-relative hrefs are not allowed");
  }
});

test("the cluster's SERP titles are short enough to survive truncation", () => {
  // Google truncates near 60 characters; " · ai-ulu" rides along in <title>.
  for (const slug of ["chatgpt-business-hub-nedir", "chatgpt-business-hub-kurulumu", "chatgpt-business-hub-ucretli-mi", "chatgpt-isletmemi-gostermiyor"]) {
    const title = (findPost(slug).metaTitle || findPost(slug).title);
    assert.ok([...title].length + " · ai-ulu".length <= 60, `${slug} metaTitle too long: ${title}`);
  }
});

// The Google İşletme Profili cluster: a pillar plus three support posts, wired
// the same way as the Business Hub cluster.
const GBP_CLUSTER = ["google-isletme-profili-nedir", "google-isletme-profili-dogrulama", "haritada-gorunmuyor", "yerel-seo-nedir"];

test("the Google İşletme Profili cluster cross-links every member", () => {
  for (const slug of GBP_CLUSTER) {
    const post = findPost(slug);
    assert.ok(post, `missing cluster post ${slug}`);
    assert.ok(post.related?.length, `${slug} needs related posts`);
    // Every member links to the pillar, and the pillar links back to every member.
    if (slug !== "google-isletme-profili-nedir") {
      assert.ok(post.related.includes("google-isletme-profili-nedir"), `${slug} must relate to the pillar`);
    } else {
      for (const member of GBP_CLUSTER.slice(1)) {
        assert.ok(post.related.includes(member), `pillar must relate to ${member}`);
      }
    }
    const html = postBody(slug);
    assert.match(html, /class="bl-related"/, `${slug} renders the related nav`);
  }
});

test("cluster posts carry inline links to each other and to official sources", () => {
  const pillar = postBody("google-isletme-profili-nedir");
  for (const slug of ["google-isletme-profili-dogrulama", "haritada-gorunmuyor", "yerel-seo-nedir"]) {
    assert.ok(pillar.includes(`href="/blog/${slug}/"`), `pillar prose should link to ${slug}`);
  }
  // Sources block: Google's own support pages, opened safely.
  for (const slug of GBP_CLUSTER) {
    const html = postBody(slug);
    assert.match(html, /class="bl-sources"/, `${slug} lists official sources`);
    assert.match(html, /target="_blank" rel="noopener noreferrer"/, `${slug} opens sources safely`);
    assert.ok(html.includes("https://support.google.com/business/") || html.includes("https://developers.google.com/search/"), `${slug} cites Google's own documentation`);
    // Renderer invariant: prose anchors stay same-site.
    const hrefs = [...html.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => m[1]);
    for (const href of hrefs) {
      assert.ok(href.startsWith("/") || href.startsWith("https://wa.me/") || href.startsWith("https://support.google.com/") || href.startsWith("https://developers.google.com/"), `${slug}: unexpected prose href: ${href}`);
    }
  }
});

test("the Google İşletme Profili cluster's SERP titles fit", () => {
  for (const slug of GBP_CLUSTER) {
    const title = (findPost(slug).metaTitle || findPost(slug).title);
    assert.ok([...title].length + " · ai-ulu".length <= 60, `${slug} metaTitle too long: ${title}`);
  }
});


// The commercial web-design cluster moves informational searches toward the
// matching service page instead of sending every reader to a generic directory.
const WEB_DESIGN_CLUSTER = [
  "web-sitesi-yaptirmak-istiyorum",
  "web-sitesi-fiyatlari-2026",
  "web-sitesi-fiyatini-ne-belirler",
  "freelance-mi-ajans-mi",
  "web-sitesi-sozlesmesinde-olmasi-gerekenler",
];

test("commercial web-design posts cross-link as a buyer-intent cluster", () => {
  for (const slug of WEB_DESIGN_CLUSTER) {
    const post = findPost(slug);
    assert.ok(post, `missing commercial post ${slug}`);
    assert.ok(post.related?.length, `${slug} needs related buyer-intent posts`);
    const html = postBody(slug);
    assert.match(html, /class="bl-related"/, `${slug} renders related links`);
  }
  const price = postBody("web-sitesi-fiyatlari-2026");
  assert.ok(price.includes('href="/blog/web-sitesi-yaptirmak-istiyorum/"'));
  const buyerGuide = postBody("web-sitesi-yaptirmak-istiyorum");
  assert.ok(buyerGuide.includes('href="/blog/web-sitesi-fiyatlari-2026/"'));
});

test("commercial articles link to the matching service, not a generic directory", () => {
  const expected = {
    "web-sitesi-yaptirmak-istiyorum": "/kurumsal-web-tasarim/",
    "web-sitesi-fiyatlari-2026": "/kurumsal-web-tasarim/",
    "web-sitesi-fiyatini-ne-belirler": "/kurumsal-web-tasarim/",
    "web-sitem-var-musteri-gelmiyor": "/seo-hizmeti/",
    "yapay-zeka-aramalarinda-gorunmek": "/geo-hizmeti/",
    "e-ticaret-sitesi-kurmak": "/e-ticaret-sitesi/",
  };
  for (const [slug, href] of Object.entries(expected)) {
    const html = postBody(slug);
    assert.ok(html.includes(`class="bl-service-link"`) && html.includes(`href="${href}"`), `${slug} should point to ${href}`);
  }
});
