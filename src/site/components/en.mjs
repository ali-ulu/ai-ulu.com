import { site, waLink } from "../config.mjs";
import { escapeHtml } from "../lib/html.mjs";
import { contactSection } from "./contact-form.mjs";
import { articles } from "../content/work.mjs";
import { enBudgets, enContactCopy, enHomeFaq, enPriceFrom, enProducts, enProjectTypes, enServices } from "../content/en.mjs";

const waTalk = waLink("Hi Lara, I would like a free 30-minute call about my website.");
const waQuote = waLink("Hi Lara, I would like a quote for a website.");

export const enHomeBody = () => `<section class="s" id="top">
  <span class="eyebrow">Independent web studio · Türkiye</span>
  <h1>Websites that bring you <em>customers</em></h1>
  <p class="lead">Lara designs and builds original, fast websites for small businesses: visible on Google, readable by AI assistants and connected to WhatsApp in one tap. Brochure sites start at 5,000 ₺, excluding VAT, and go live in three days.</p>
  <p class="cta"><a class="btn" href="${waTalk}" rel="noopener">Free 30-minute call <span class="dot" aria-hidden="true"></span></a> <a class="btn ghost" href="/en/#contact">Get a written quote in 24 hours</a></p>
</section>

<section class="s" aria-labelledby="services-title">
  <h2 id="services-title">Website design and development</h2>
  <p class="lead">Every layer does a job: it helps people find you, convinces them to stay, and makes contacting you one tap away.</p>
  <ul class="cards g4">
    <li class="card"><h3>Original design</h3><p>Drawn for your business and your market, not a reused template.</p></li>
    <li class="card"><h3>Found on Google</h3><p>Technical SEO, speed and structured data are part of the build from day one.</p></li>
    <li class="card"><h3>Readable by AI assistants</h3><p>Clean HTML, schema and an llms.txt summary that ChatGPT and Gemini can read.</p></li>
    <li class="card"><h3>Direct contact</h3><p>WhatsApp and a phone call within one tap on every page.</p></li>
  </ul>
</section>

<section class="s split" aria-labelledby="why-title">
  <div class="split-head">
    <h2 id="why-title">Why not build it <em>with AI?</em></h2>
    <p class="lead">A tool can produce a page. It does not know your customer, your market or the sentence that makes someone call.</p>
  </div>
  <ul class="points">
    <li><h3>The right words for the right buyer</h3><p>We write the copy around what your customer is actually searching for.</p></li>
    <li><h3>The site is yours</h3><p>Domain, code and content are handed over in your name.</p></li>
    <li><h3>It keeps working after launch</h3><p>We measure speed, visibility and conversion, and fix what falls behind.</p></li>
  </ul>
</section>

<section class="s" aria-labelledby="process-title">
  <h2 id="process-title">Live in <em>three steps</em></h2>
  <ol class="cards g3">
    <li class="card"><h3>We talk about the goal</h3><p>A free 30-minute call settles the goal, scope and schedule.</p></li>
    <li class="card"><h3>You watch it live</h3><p>A clickable preview is available throughout the build.</p></li>
    <li class="card"><h3>We stay</h3><p>Testing on real devices, launch, and changes afterwards.</p></li>
  </ol>
</section>

<section class="s" aria-labelledby="faq-title">
  <h2 id="faq-title">Questions before we start</h2>
  <div class="prose">
    ${enHomeFaq.map((f) => `<h3>${escapeHtml(f.q)}</h3><p>${escapeHtml(f.a)}</p>`).join("\n    ")}
  </div>
</section>

${contactSection({ copy: enContactCopy, projectTypes: enProjectTypes, budgets: enBudgets, waHref: waTalk })}`;

export const enServicesBody = () => `<section class="s">
  <span class="eyebrow">Services</span>
  <h1>Websites, search visibility and <em>custom software</em></h1>
  <p class="lead">Whether you need a new site, your current site brings no customers, or a manual workflow belongs in software: we define the need first, then the scope and the cost in writing.</p>
  <div class="prose">
    ${enServices
      .map(
        (s) => `<h2 id="${s.id}">${escapeHtml(s.name)}</h2>
    <p>${escapeHtml(s.summary)}</p>
    <ul>${s.points.map((point) => `<li>${escapeHtml(point)}</li>`).join("")}</ul>`,
      )
      .join("\n    ")}
    <h2>Pricing</h2>
    <p>Brochure sites start at ${escapeHtml(enPriceFrom)}, excluding VAT. Additional languages, product catalogues, booking modules and custom software are priced line by line in the quote. A fixed price for every project would be dishonest; the quote is written within 24 hours of the call.</p>
    <h2>What we do not promise</h2>
    <p>No specific Google ranking, no guaranteed mention in ChatGPT, no sales guarantee. What we do promise is measurable: the site loads fast, reads well on a phone, can be read by search engines and AI assistants, and lets a visitor reach you in one tap.</p>
    <nav aria-label="Related pages">
      <h2>Related pages</h2>
      <ul>
        <li><a href="/en/">Home</a></li>
        <li><a href="/en/work/">Work</a></li>
        <li><a href="/en/#contact">Contact</a></li>
        <li><a href="/en/about/">About Lara</a></li>
      </ul>
    </nav>
  </div>
</section>`;

export const enAboutBody = () => `<section class="s">
  <span class="eyebrow">About</span>
  <h1>The person behind <em>Lara</em></h1>
  <p class="answer"><strong>Short answer:</strong> Lara is the one-person studio of ${site.owner}: he designs, codes and writes every site, and stays the contact after launch. Scope and price are agreed in writing; no ranking or sales guarantee is given.</p>
  <div class="prose">
    <p>Lara is a brand of ${site.company}, the one-person web studio of ${site.owner}. It builds websites and web applications that bring customers to businesses and individuals. The same person does the design, the code and the copy: no agency layer, no sales team, no call centre in between.</p>
    <h2>Who writes and who codes?</h2>
    <p>${site.owner} is a website designer and developer. He is also the person who stands behind a site after delivery: launch, measurement, fixes and later changes all pass through the same hands. Every article and every quote on this site is written by the person doing the work.</p>
    <h2>What do we do?</h2>
    <ul>
      <li><strong>Brochure and corporate sites:</strong> original design, fast loading, a structure ready for Google and AI search.</li>
      <li><strong>Custom web applications:</strong> dashboards, portals, booking, ordering and automation.</li>
      <li><strong>Site plus application:</strong> one design language, one team, one point of contact.</li>
    </ul>
    <p>Some of the work is on the <a href="/en/work/">Work</a> page: open-source products such as HUQAN, LEVH and LeadScout. The scope and price of services are on the <a href="/en/services/">services page</a>.</p>
    <h2>How we work</h2>
    <ol>
      <li><strong>Free call:</strong> we discuss the goal, scope and schedule. No sales pressure.</li>
      <li><strong>Written quote:</strong> within 24 hours of the call. Work that is not in the quote is out of scope.</li>
      <li><strong>Build:</strong> design and development happen in the open, with a clickable preview throughout. A brochure site goes live within three days.</li>
      <li><strong>Launch and after:</strong> tested on real devices, published, and fixed when needed.</li>
    </ol>
    <h2>What we do not promise</h2>
    <p>No specific Google position, no fixed spot in ChatGPT, no sales guarantee. If someone offers one, ask how it will be measured. What we do is measurable: the site loads fast, reads on a phone, search engines and AI assistants can read the content, and a visitor reaches you in one tap.</p>
    <h2>Transparency</h2>
    <p>There are no invented statistics, fake references or a team list that does not exist. Price ranges are compiled from sector guides published in 2026. Privacy and data rules are on the <a href="/gizlilik/">privacy page (Turkish)</a>.</p>
    <h2>Contact</h2>
    <p>Write to <a href="mailto:${site.email}">${site.email}</a>, message on <a href="${site.whatsapp}" rel="noopener">WhatsApp</a>, or fill in the <a href="/en/#contact">form</a>.</p>
  </div>
</section>`;

const LINK_LABEL = { live: "Live", repo: "GitHub" };

function productCard(p) {
  const stack = p.stack.map((s) => `<li>${escapeHtml(s)}</li>`).join("");
  const links = p.links
    .map(
      (l) =>
        `<a class="wk-link" href="${l.href}" rel="noopener" target="_blank">${escapeHtml(l.label)}<span class="wk-link-kind">${LINK_LABEL[l.kind] ?? ""}</span></a>`,
    )
    .join("");
  return `<li class="wk-item${p.featured ? " wk-item--featured" : ""}">
    <div class="wk-head">
      <h2>${escapeHtml(p.name)}</h2>
      <p class="wk-tag">${escapeHtml(p.tagline)}</p>
    </div>
    <p class="wk-summary">${escapeHtml(p.summary)}</p>
    <p class="wk-detail">${escapeHtml(p.detail)}</p>
    <div class="wk-transfer">
      <h3>Where does this experience help a business?</h3>
      <p>${escapeHtml(p.businessFit)}</p>
      <a href="${p.serviceHref}">${escapeHtml(p.serviceLabel)} →</a>
    </div>
    <ul class="wk-stack">${stack}</ul>
    <div class="wk-links">${links}</div>
  </li>`;
}

const articleRow = (a) => `<li class="wk-article">
    <a href="${a.href}" rel="noopener" target="_blank">
      <span class="wk-article-title">${escapeHtml(a.title)}</span>
      <span class="wk-article-meta"><span class="wk-platform">${escapeHtml(a.platform)}</span><time datetime="${a.date}">${a.date}</time></span>
    </a>
  </li>`;

export const enWorkBody = () => `<section class="s wk">
  <div class="wk-wrap">
    <header class="wk-intro">
      <p class="eyebrow">Work</p>
      <h1>From an idea to <em>working software</em></h1>
      <p class="lead">These are products I built myself, not client projects or testimonials. The same approach carries over to client work: websites, custom software and automation.</p>
    </header>

    <section class="wk-proof" aria-label="How I work">
      <p><strong>How I work:</strong> I clarify the need and the user flow, build the working product, test it and hand it over. Scope, schedule and deliverables are written into the quote.</p>
      <a href="/en/services/#websites">Website design</a>
      <a href="/en/services/#software">Custom software</a>
      <a href="/en/services/#ecommerce">E-commerce</a>
    </section>

    <h2 class="wk-section-title">Products I built</h2>
    <ul class="wk-list">
      ${enProducts.map(productCard).join("\n      ")}
    </ul>

    <section class="wk-articles" aria-labelledby="wk-articles-title">
      <h2 id="wk-articles-title">Published <em>articles</em></h2>
      <p class="lead">English pieces on AI security and agent systems, published on other platforms. The originals stay on their own sites.</p>
      <ul class="wk-article-list">
        ${articles.map(articleRow).join("\n        ")}
      </ul>
    </section>

    <section class="wk-cta">
      <h2>Let's talk about your project</h2>
      <p>Share the need, the tools you already use and the result you are after. Together we can settle whether the answer is a website, custom software or an improvement to what you have.</p>
      <a class="btn" href="${waQuote}" rel="noopener">Tell me about the project →</a>
    </section>

    <p><a href="/en/">← Home</a> · <a href="/en/services/">Services</a> · <a href="/en/about/">About</a> · <a href="/en/#contact">Contact</a></p>
  </div>
</section>`;
