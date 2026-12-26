import { test } from "node:test";
import assert from "node:assert/strict";
import { pages, renderPage, aggregateRatingLd, reviewsPage } from "../src/site/pages.mjs";
import { site } from "../src/site/config.mjs";
import { workBody } from "../src/site/components/work.mjs";

// The star rating is the one number on this site that could be invented by
// accident, so it is derived from site.reviews and nothing else. With the list
// empty (today) no rating, no Review node and no /yorumlar/ page may ship.

test("an empty review list ships no rating and no reviews page", () => {
  assert.equal(site.reviews.length, 0, "this guard assumes no reviews collected yet");
  const home = renderPage(pages.find((p) => p.path === "/"));
  assert.doesNotMatch(home, /aggregateRating/, "no unearned star rating");
  assert.doesNotMatch(home, /"@type":"Review"/, "no review nodes");
  assert.ok(!pages.some((p) => p.path === "/yorumlar/"), "an empty reviews page must not be generated");
  assert.equal(reviewsPage(), null, "the factory returns null when there is nothing to show");
  for (const page of pages) {
    assert.doesNotMatch(renderPage(page), /href="\/yorumlar\/"/, `${page.path} links to the reviews page that is not built`);
  }
});

test("the average is computed from the reviews, never typed in", () => {
  const rating = aggregateRatingLd([
    { author: "A", rating: 5, body: "bir" },
    { author: "B", rating: 4, body: "iki" },
    { author: "C", rating: 4, body: "üç" },
  ]);
  assert.equal(rating.reviewCount, 3);
  assert.equal(rating.ratingValue, 4.3);
  assert.equal(rating.bestRating, 5);
  assert.equal(rating.worstRating, 1);
});

test("a review without a rating or without a body is not counted", () => {
  assert.equal(aggregateRatingLd([]), null);
  assert.equal(aggregateRatingLd([{ author: "A", body: "metin yok" }]), null);
  assert.equal(aggregateRatingLd([{ author: "A", rating: 5 }]), null);
});

test("the reviews page ships with real reviews and one Review node each", () => {
  const reviews = [
    { author: "Elif K.", rating: 5, date: "2026-12-20", body: "Site üç günde yayındaydı.", service: "Tanıtım sitesi" },
    { author: "Murat T.", rating: 4, date: "2026-12-22", body: "Teklif netti, sürpriz çıkmadı.", service: "Katalog sitesi" },
  ];
  const page = reviewsPage(reviews);
  assert.ok(page, "page is generated");
  assert.equal(page.path, "/yorumlar/");
  const html = renderPage(page);
  assert.match(html, /<h1[^>]*>Müşteri/, "the page has a heading");
  assert.match(html, /"@type":"CollectionPage"/);
  assert.equal((html.match(/"@type":"Review"/g) ?? []).length, 2, "one node per review");
  assert.match(html, /Elif K\./);
  assert.match(html, /20 Aralık 2026/, "dates are printed in Turkish");
  assert.match(html, /4\.5 \/ 5/, "the average is shown");
});

test("review text is escaped, not injected", () => {
  const page = reviewsPage([{ author: "<b>x</b>", rating: 5, body: "<script>alert(1)</script>" }]);
  const html = renderPage(page);
  assert.ok(!html.includes("<script>alert(1)</script>"), "review body must be escaped");
  assert.match(html, /&lt;script&gt;/, "escaped text is still visible");
});

test("the work page intro points at the reviews once they exist", () => {
  assert.match(workBody(), /müşteri işi veya referans değildir/, "empty state is honest");
  const saved = site.reviews;
  try {
    site.reviews = [{ author: "Elif K.", rating: 5, date: "2026-12-20", body: "Yayında." }];
    const html = workBody();
    assert.match(html, /href="\/yorumlar\/"/, "the intro points at the reviews page");
  } finally {
    site.reviews = saved;
  }
});
