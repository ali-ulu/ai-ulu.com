// English copy for the /en/ section. The Turkish pages are the source of
// truth for facts and prices; this file only translates and adapts them, so a
// claim that is not on the Turkish page must not appear here either.

export const enNav = [
  { href: "/en/services/", label: "Services", keep: true },
  { href: "/en/work/", label: "Work", keep: true },
  { href: "/en/about/", label: "About", keep: true },
  { href: "/en/#contact", label: "Contact" },
  { href: "/blog/", label: "Blog (TR)" },
];

// English price wording: site.priceFrom carries a Turkish suffix ("₺'den").
export const enPriceFrom = "5,000 ₺";

export const enFooterLinks = [
  { href: "/en/services/", label: "Services" },
  { href: "/en/work/", label: "Work" },
  { href: "/en/about/", label: "About" },
  { href: "/en/#contact", label: "Contact" },
  { href: "/blog/", label: "Blog (Turkish)" },
  { href: "/gizlilik/", label: "Privacy (Turkish)" },
  { href: "/kullanim-sartlari/", label: "Terms (Turkish)" },
  { href: "/editoryal-politika/", label: "Editorial policy (Turkish)" },
];

export const enHomeFaq = [
  {
    q: "How long does a website take?",
    a: "A brochure site is online within three days at most. Larger sites and web applications take longer; the schedule is written into the quote.",
  },
  {
    q: "Do I own the site and the code?",
    a: "Yes. Design, code and content are yours, and everything is handed over when the site goes live.",
  },
  {
    q: "Will the site show up in AI answers?",
    a: "Every site ships with the structure AI assistants read: clean HTML, structured data, an llms.txt summary, a sitemap and open access for AI crawlers. A specific ranking or a mention in a specific answer cannot be guaranteed.",
  },
];

export const enServices = [
  {
    id: "websites",
    name: "Website design and development",
    summary:
      "An original website drawn for your business, not a template: fast on a phone, readable by search engines and AI assistants, and connected to WhatsApp in one tap.",
    points: ["Custom design and code", "Technical SEO from day one", "Content written for the buyer", "Launch and post-launch fixes"],
  },
  {
    id: "seo",
    name: "SEO",
    summary:
      "A technical and content audit of the site you already have: what stops search engines from finding, understanding and ranking it, ranked by impact.",
    points: ["Crawl and index check", "Titles, headings and internal links", "Local search signals", "Before/after measurement"],
  },
  {
    id: "geo",
    name: "GEO / AEO",
    summary:
      "Preparation for AI answers: crawler access, content that reads as a source, consistent brand facts and structured data that matches the page.",
    points: ["AI crawler access", "Quotable page structure", "Organization and service schema", "Priority fix list"],
  },
  {
    id: "ecommerce",
    name: "E-commerce",
    summary:
      "A store built as one flow: product catalogue, cart, payment and order handling, sized to the number of products you actually sell.",
    points: ["Catalogue and product pages", "Cart and checkout", "Order notifications", "Payment and shipping setup"],
  },
  {
    id: "software",
    name: "Custom web software",
    summary:
      "Dashboards, portals and internal tools for the workflows off-the-shelf products do not cover: roles, approvals, imports and integrations.",
    points: ["Roles and permissions", "Approval flows", "Data import and export", "API integrations"],
  },
  {
    id: "care",
    name: "Website care",
    summary:
      "Regular checks for a site that is already live: uptime, forms, backups, certificates and the technical basics that quietly break.",
    points: ["Uptime and form checks", "Backups and restore tests", "Security and certificate checks", "Small fixes included"],
  },
];

export const enProjectTypes = [
  { value: "site", label: "Brochure site", glyph: "⌂" },
  { value: "app", label: "Web application", glyph: "▤" },
  { value: "both", label: "Site + app", glyph: "+" },
  { value: "unsure", label: "Not sure yet", glyph: "◌" },
];

export const enBudgets = [
  { value: "", label: "Prefer not to say" },
  { value: "0-25", label: "Under 25,000 ₺" },
  { value: "25-50", label: "25,000–50,000 ₺" },
  { value: "50-100", label: "50,000–100,000 ₺" },
  { value: "100+", label: "Over 100,000 ₺" },
];

// Copy for the shared postcard form. The field names, ids and JSON shape are the
// /api/lead contract in src/worker.js; only the visible labels change.
export const enContactCopy = {
  id: "contact",
  titleId: "contact-title",
  title: 'The first step for <em>your site.</em>',
  lead: `Let's talk about your goal in a free 30-minute call. Or call directly: <a class="nowrap" href="tel:{{phone}}">{{phoneDisplay}}</a>`,
  ctaLabel: 'Free 30-minute call <span class="dot" aria-hidden="true"></span>',
  alt: "If you prefer a form, write below and we will reply within 24 hours.",
  seal: "LARA · POSTMARK · WEB STUDIO ·",
  greet: "Dear Lara,",
  msgLabel: "Your project in short",
  msgPlaceholder: "Your industry, the pages you need, a site you like…",
  signFallback: "your name",
  signSuffix: ", sender",
  legend: "Topic · pick a stamp",
  toLabel: "To",
  toAddress: "<strong>Lara</strong>Studio · websites and web apps",
  fromLabel: "From",
  nameLabel: "Name / Company",
  reachLabel: "Email or phone",
  budgetLabel: "Budget",
  honeypotLabel: "Company",
  submitLabel: "Send",
  note: 'Your details are used only to reply to you. Details: <a href="/gizlilik/">privacy policy (Turkish)</a>.',
  thanksTitle: "On its way",
  thanksBody: "Thank you! Your message arrived and we will get back to you within 24 hours.",
};

export const enProducts = [
  {
    name: "HUQAN",
    tagline: "Stops an AI agent before it runs a risky command",
    summary:
      "Blocks an agent from running hard-to-undo commands such as force-push, terraform apply or kubectl delete, while harmless ones like git status pass through. Every decision is recorded as a Trust Receipt generated by the gate that made it and verifiable locally.",
    detail:
      "It runs entirely on your own machine: no model, no cloud, no API key. Approval authority lives in an operating-system service, so the agent cannot approve its own action.",
    businessFit:
      "If your business needs user roles, approval of critical actions and auditable operation logs, the control and authorisation approach built here applies directly.",
    serviceHref: "/en/services/#software",
    serviceLabel: "Custom web software",
    stack: ["Node.js", "MCP", "Apache-2.0"],
    links: [
      { label: "huqan.com", href: "https://huqan.com", kind: "live" },
      { label: "Source", href: "https://github.com/ali-ulu/huqan", kind: "repo" },
    ],
    featured: true,
  },
  {
    name: "LEVH",
    tagline: "Persistent, local memory for AI tools",
    summary:
      "Claude, Cursor and VS Code start from zero in every session. LEVH gives them a searchable memory that stays on your machine and remembers your decisions and projects between sessions.",
    detail:
      "Most memory tools store everything and return everything. LEVH deliberately forgets: every record has its own decay curve, unused ones fade and the ones you trust strengthen on their own. Everything runs locally on SQLite; no account, no cloud, no external service.",
    businessFit:
      "For knowledge-management or internal-tool projects where a team needs one searchable place for project notes, internal knowledge and past decisions, I can build similar data and search foundations.",
    serviceHref: "/en/services/#software",
    serviceLabel: "Custom web software",
    stack: ["Python", "MCP", "SQLite", "AGPL-3.0"],
    links: [
      { label: "LEVH site", href: "https://ali-ulu.github.io/levh/", kind: "live" },
      { label: "Source", href: "https://github.com/ali-ulu/levh", kind: "repo" },
    ],
    featured: false,
  },
  {
    name: "LeadScout",
    tagline: "A sales system that finds local businesses and audits their web presence",
    summary:
      "Finds local businesses in OpenStreetMap and Overture data, cross-checks whether they have a website, collects contact details and audits the site. The result is a ranked sales list that shows who actually needs the work.",
    detail:
      "It measures performance and accessibility with Lighthouse and produces an explainable 0–100 readiness score for SEO, AEO and AI visibility. It runs locally end to end and does not move your data to the cloud.",
    businessFit:
      "For businesses that want repeated research, lead tracking, website checks and reporting in one flow, it shows the data collection and automation experience I bring.",
    serviceHref: "/en/services/#seo",
    serviceLabel: "SEO",
    stack: ["Python", "MCP", "Lighthouse"],
    links: [{ label: "Source", href: "https://github.com/ali-ulu/lead", kind: "repo" }],
    featured: false,
  },
];
