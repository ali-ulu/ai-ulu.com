import { test } from "node:test";
import assert from "node:assert/strict";
import { pages } from "../src/site/pages.mjs";
import { posts } from "../src/site/content/blog.mjs";
import { postBody } from "../src/site/components/blog.mjs";

const slugs = [
  "hizmetler",
  "seo-hizmeti",
  "geo-hizmeti",
  "e-ticaret-sitesi",
  "ozel-web-yazilimi",
  "web-sitesi-bakim",
];

test("all service landing pages are registered exactly once", () => {
  const paths = pages.map((page) => page.path);
  for (const slug of slugs) {
    assert.equal(paths.filter((path) => path === `/${slug}/`).length, 1, `/${slug}/ must exist once`);
  }
});

test("service pages have canonical route metadata, service schema and visible FAQ content", () => {
  const routes = new Set(pages.map((page) => page.path));
  for (const slug of slugs) {
    const page = pages.find((item) => item.path === `/${slug}/`);
    assert.ok(page.title && page.description, `/${slug}/ needs title and description`);
    assert.ok(page.crumbs.some((crumb) => crumb.href === "/hizmetler/"), `/${slug}/ must link through the service hub breadcrumb`);
    assert.ok(page.jsonLd.some((node) => node["@type"] === "Service"), `/${slug}/ needs Service structured data`);
    assert.ok(page.jsonLd.some((node) => node["@type"] === "FAQPage"), `/${slug}/ needs FAQ structured data`);
    const html = page.body();
    assert.match(html, /<h1[ >]/, `/${slug}/ needs one visible H1`);
    assert.match(html, /Sık sorulanlar|Sık sorulan|sık sorulan/i, `/${slug}/ needs visible FAQ content`);
    const faq = page.jsonLd.find((node) => node["@type"] === "FAQPage");
    assert.equal([...html.matchAll(/<h3[ >]/g)].length, faq.mainEntity.length, `/${slug}/ FAQ schema must match visible questions`);
    assert.doesNotMatch(html, /\d[\d.]*\s*(?:₺|TL)/, `/${slug}/ must not publish unapproved service prices`);
    for (const [, href] of html.matchAll(/href="(\/[^"#?]*)(?:#[^"]*)?"/g)) {
      assert.ok(routes.has(href) || href === "/", `/${slug}/ links to missing internal route ${href}`);
    }
  }
});

test("all 23 blog posts link to a relevant service page", () => {
  for (const post of posts) {
    const html = postBody(post.slug);
    assert.match(html, /href="\/(?:hizmetler|seo-hizmeti|geo-hizmeti|e-ticaret-sitesi|ozel-web-yazilimi|web-sitesi-bakim)\//, `${post.slug} needs a contextual service link`);
  }
});

test("legacy service hub URLs redirect to the new directory", async () => {
  const { readFile } = await import("node:fs/promises");
  const build = await readFile(new URL("../scripts/build.mjs", import.meta.url), "utf8");
  assert.match(build, /^\/services\s+\/hizmetler\/\s+301$/m);
  assert.match(build, /^\/services\/\s+\/hizmetler\/\s+301$/m);
  assert.match(build, /^\/tr\/hizmetler\s+\/hizmetler\/\s+301$/m);
  assert.match(build, /^\/tr\/hizmetler\/\s+\/hizmetler\/\s+301$/m);
});

test("the service hub is reachable from the main navigation and footer", async () => {
  const { nav, footerLinks } = await import("../src/site/content/site-content.mjs");
  assert.equal(nav.filter((item) => item.href === "/hizmetler/").length, 1);
  assert.equal(footerLinks.filter((item) => item.href === "/hizmetler/").length, 1);
});
