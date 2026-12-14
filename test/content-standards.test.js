import { test } from "node:test";
import assert from "node:assert/strict";
import { posts } from "../src/site/content/blog.mjs";
import { postBody } from "../src/site/components/blog.mjs";
import { site } from "../src/site/config.mjs";
import { pages, renderPage } from "../src/site/pages.mjs";

// GEO/AEO baselines for every post. These are floors, not targets: a post that
// drops below them loses the "yazar", "tarih" or "yeterli metin" check in
// scripts/geo-audit.mjs, so the suite fails before the live score does.
const MIN_WORDS = 600;

const bodyWords = (slug) =>
  postBody(slug)
    .replace(/<[^>]+>/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;

const fullPage = (slug) => renderPage(pages.find((page) => page.path === `/blog/${slug}/`));

test("every post shows the author byline and credits the same person in schema", () => {
  for (const post of posts) {
    const html = postBody(post.slug);
    assert.ok(
      html.includes(`Yazan: <a href="/hakkimizda/" rel="author">${site.owner}</a>`),
      `${post.slug} must show a visible author byline`,
    );
    const page = fullPage(post.slug);
    const posting = page.slice(page.indexOf('"@type":"BlogPosting"'));
    assert.ok(posting.length > 0, `${post.slug} needs BlogPosting`);
    const author = posting.match(/"author":\{([^}]*)\}/)?.[1] || "";
    assert.match(author, /"@type":"Person"/, `${post.slug} schema must credit a person, not the brand`);
    assert.ok(author.includes(`"name":"${site.owner}"`), `${post.slug} schema author must be ${site.owner}`);
  }
});

test("every post carries a real publish date and an update date", () => {
  const today = new Date().toISOString().slice(0, 10);
  for (const post of posts) {
    for (const field of ["published", "updated"]) {
      assert.match(post[field], /^\d{4}-\d{2}-\d{2}$/, `${post.slug} ${field} must be an ISO date`);
      assert.ok(post[field] <= today, `${post.slug} ${field} is in the future`);
    }
    assert.ok(post.updated >= post.published, `${post.slug} updated before published`);
    const html = postBody(post.slug);
    assert.ok(html.includes(`<time datetime="${post.published}">`), `${post.slug} needs a visible publish date`);
    if (post.updated !== post.published) {
      assert.ok(html.includes(`<time datetime="${post.updated}">`), `${post.slug} needs a visible update date`);
    }
    const page = fullPage(post.slug);
    assert.ok(page.includes(`"dateModified":"${post.updated}"`), `${post.slug} dateModified must match updated`);
  }
});

test("every post clears the content depth floor", () => {
  for (const post of posts) {
    const words = bodyWords(post.slug);
    assert.ok(words >= MIN_WORDS, `${post.slug} has ${words} words; the floor is ${MIN_WORDS}`);
  }
});
