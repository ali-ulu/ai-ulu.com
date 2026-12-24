import { site } from "./config.mjs";
import { services } from "./content/services.mjs";
import { faq } from "./content/site-content.mjs";
import { posts } from "./content/blog.mjs";

// Machine-readable mirrors of what the HTML already says. Assistants that fetch
// /ai/summary.json get the same facts a reader gets: who runs the studio, what
// is sold, what it costs from, and what is explicitly not promised. Nothing is
// written here that is not on a page — the JSON is a view, not a second source.

const publicServices = services.filter((s) => s.slug !== "hizmetler");

const serviceUrl = (slug) => `${site.url}/${slug}/`;

export function aiSummary() {
  return {
    name: site.name,
    legalName: site.company,
    url: site.url,
    description: site.description,
    owner: {
      name: site.owner,
      url: `${site.url}/hakkimizda/`,
      email: site.email,
      telephone: site.phone,
    },
    languages: [site.lang],
    areaServed: site.serviceAreas,
    priceFrom: {
      amount: site.priceFromAmount,
      currency: "TRY",
      scope: "Tanıtım sitesi başlangıç fiyatı. Kesin kapsam ve ücret yazılı teklifte belirlenir.",
    },
    startingPrices: [
      { name: "Tanıtım sitesi", amount: site.priceFromAmount, currency: "TRY" },
      { name: "Kurumsal site", amount: site.corporatePriceFromAmount, currency: "TRY" },
      { name: "E-ticaret sitesi", amount: site.ecommercePriceFromAmount, currency: "TRY" },
    ],
    services: publicServices.map((s) => ({
      name: s.name,
      url: serviceUrl(s.slug),
      summary: s.description,
    })),
    keyPages: {
      home: `${site.url}/`,
      services: `${site.url}/hizmetler/`,
      pricing: `${site.url}/web-sitesi-fiyatlari/`,
      seo: `${site.url}/seo-hizmeti/`,
      geo: `${site.url}/geo-hizmeti/`,
      faq: `${site.url}/sss/`,
      about: `${site.url}/hakkimizda/`,
      contact: `${site.url}/iletisim/`,
      blog: `${site.url}/blog/`,
    },
    notGuaranteed: [
      "Google'da belirli bir sıra veya ilk sayfa",
      "ChatGPT ya da başka bir asistanın yanıtında görünme",
      "Doğrulama veya indeksleme için süre garantisi",
    ],
    discovery: {
      llms: `${site.url}/llms.txt`,
      aiTxt: `${site.url}/.well-known/ai.txt`,
      sitemap: `${site.url}/sitemap.xml`,
      feed: `${site.url}/feed.xml`,
      faq: `${site.url}/ai/faq.json`,
      service: `${site.url}/ai/service.json`,
    },
    posts: posts.length,
    updated: site.updated,
  };
}

export function aiFaq() {
  return {
    url: `${site.url}/sss/`,
    language: site.lang,
    updated: site.updated,
    items: faq.items.map((item) => ({ question: item.q, answer: item.a })),
  };
}

export function aiService() {
  return {
    provider: { name: site.name, url: site.url, email: site.email, telephone: site.phone },
    currency: "TRY",
    updated: site.updated,
    services: publicServices.map((s) => ({
      name: s.name,
      url: serviceUrl(s.slug),
      summary: s.description,
      ...(s.scope?.length ? { scope: s.scope.map(([title, text]) => ({ title, text })) } : {}),
      ...(s.deliverables?.length ? { deliverables: s.deliverables } : {}),
      ...(s.limits?.length ? { limits: s.limits } : {}),
      ...(s.faq?.length ? { faq: s.faq.map((item) => ({ question: item.q, answer: item.a })) } : {}),
    })),
  };
}
