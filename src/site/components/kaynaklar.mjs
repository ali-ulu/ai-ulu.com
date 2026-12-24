import { resources } from "../content/kaynaklar.mjs";
import { escapeHtml } from "../lib/html.mjs";

// The copy button stays hidden until /kaynaklar.js runs; without JavaScript the
// text is still there to select by hand.
function card(r) {
  const block = r.text
    ? `<pre class="kz-text" id="kz-${r.id}">${escapeHtml(r.text)}</pre>
    <button class="wk-link kz-copy" type="button" data-copy="kz-${r.id}" hidden>Kopyala</button>`
    : "";
  const link = r.link ? `<div class="wk-links"><a class="wk-link" href="${r.link.href}">${escapeHtml(r.link.label)} →</a></div>` : "";
  return `<li class="wk-item" id="${r.id}">
    <div class="wk-head">
      <h2>${escapeHtml(r.title)}</h2>
      <p class="wk-tag">${escapeHtml(r.source)}</p>
    </div>
    <p class="wk-summary">${escapeHtml(r.lead)}</p>${r.howTo ? `
    <p class="wk-detail">${escapeHtml(r.howTo)}</p>` : ""}
    ${block}${link}
  </li>`;
}

export const kaynaklarBody = () => `<section class="s wk">
  <div class="wk-wrap">
    <header class="wk-intro">
      <p class="eyebrow">Ücretsiz kaynaklar</p>
      <h1>Videolarda verdiğim promptlar <em>burada</em></h1>
      <p class="lead">Instagram videolarında anlattığım promptları ve araçları bu sayfada topluyorum. Kopyalayıp kendi işinize uyarlayın. Kayıt ya da e-posta istemiyorum.</p>
    </header>
    <ul class="wk-list">
      ${resources.map(card).join("\n      ")}
    </ul>
    <nav class="bl-back" aria-label="Sayfalar">
      <a href="/">← Ana sayfa</a>
      <a href="/blog/">Blog</a>
      <a href="/iletisim/">İletişim</a>
    </nav>
  </div>
</section>`;
