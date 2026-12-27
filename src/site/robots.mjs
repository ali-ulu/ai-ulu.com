// AI crawlers are listed explicitly so the site stays visible in AI answers.
// The same list feeds robots.txt and /.well-known/ai.txt, so the two files
// cannot drift apart.
export const AI_CRAWLERS = [
  "GPTBot",
  "ChatGPT-User",
  "OAI-SearchBot",
  "PerplexityBot",
  "Perplexity-User",
  "ClaudeBot",
  "Claude-User",
  "Claude-SearchBot",
  "Google-Extended",
  "Applebot-Extended",
  "Amazonbot",
  "meta-externalagent",
  "DuckAssistBot",
  "MistralAI-User",
];

// Why each crawler is allowed. The three roles partition AI_CRAWLERS; a test
// keeps the lists and AI_CRAWLERS from drifting apart. robots.txt treats every
// name the same, but ai.txt states the reasoning so the choice is on record.
export const CRAWLER_ROLES = {
  // Fetch a page to answer a search query; without them the site cannot appear.
  search: ["OAI-SearchBot", "Claude-SearchBot", "PerplexityBot", "DuckAssistBot"],
  // Collect text for model training. Allowed on purpose: the owner trades
  // training access for a better chance of being described correctly.
  training: ["GPTBot", "ClaudeBot", "Google-Extended", "Applebot-Extended", "Amazonbot", "meta-externalagent"],
  // Fetch one page because a person asked about it right now.
  user: ["ChatGPT-User", "Claude-User", "Perplexity-User", "MistralAI-User"],
};

// Longest name first: the Claude-SearchBot User-Agent also contains
// "claudebot" (its contact address), so a plain includes() over AI_CRAWLERS
// would file search traffic under the training crawler.
const CRAWLERS_LONGEST_FIRST = [...AI_CRAWLERS].sort((a, b) => b.length - a.length);

// The User-Agent a crawler sends is self-declared and trivially spoofed. This
// only answers "did something claiming to be GPTBot reach us"; Cloudflare's
// verified-bot signal or the published IP ranges answer "was it really GPTBot".
export function aiCrawlerFromUserAgent(userAgent) {
  const ua = String(userAgent ?? "").toLowerCase();
  if (!ua) return "";
  return CRAWLERS_LONGEST_FIRST.find((name) => ua.includes(name.toLowerCase())) ?? "";
}

// /api/ is not disallowed: its responses carry X-Robots-Tag: noindex, which a
// crawler only sees if it may fetch the URL.
const groups = (list) => list.map((ua) => `User-agent: ${ua}\nAllow: /`).join("\n\n");

const policy = () => `# Policy:
# - Search and answer crawlers may fetch every public page. Quotes must carry
#   attribution and a link to the source.
#   ${CRAWLER_ROLES.search.join(", ")}
# - Training crawlers are allowed on purpose: the owner trades training access
#   for visibility in answers. Blocking them means removing the group from this
#   file and from robots.txt.
#   ${CRAWLER_ROLES.training.join(", ")}
# - User-triggered fetchers may read a page when a person asks about it.
#   ${CRAWLER_ROLES.user.join(", ")}`;

export function robotsTxt(site) {
  const host = new URL(site.url).host;
  return `# ${host}
# AI crawlers are explicitly welcome: this site publishes llms.txt and
# /.well-known/ai.txt for them.

User-agent: *
Allow: /

${groups(AI_CRAWLERS)}

Sitemap: ${site.url}/sitemap.xml
# llms.txt: ${site.url}/llms.txt
# ai.txt: ${site.url}/.well-known/ai.txt
`;
}

export function aiTxt(site) {
  return `# ai.txt — AI access and usage policy
# ${site.url}/.well-known/ai.txt
# Updated: ${site.updated}
# Owner: ${site.owner} <${site.email}>
#
# This site welcomes AI search and answer engines. Quote the page with
# attribution and a link to the source. Do not present generated answers as the
# owner's own words. Personal data sent through the contact form is not
# licensed for any use beyond answering that message.
#
${policy()}

User-agent: *
Allow: /

${groups(AI_CRAWLERS)}

Sitemap: ${site.url}/sitemap.xml
LLMs: ${site.url}/llms.txt
RSS: ${site.url}/feed.xml
Summary: ${site.url}/ai/summary.json
Services: ${site.url}/ai/service.json
FAQ: ${site.url}/ai/faq.json
Canonical: ${site.url}/
Contact: mailto:${site.email}
`;
}
