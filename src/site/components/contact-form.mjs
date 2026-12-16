import { site } from "../config.mjs";
import { escapeHtml } from "../lib/html.mjs";

// Cloudflare Turnstile, rendered only when a site key is configured. Empty key
// means no third-party script, no iframe, and the CSP stays 'self'-only.
function turnstileWidget() {
  if (!site.turnstileSiteKey) return "";
  return `<div class="cf-turnstile" data-sitekey="${escapeHtml(site.turnstileSiteKey)}" data-theme="light"></div>
        <script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>`;
}

const stampMarkup = (o, i) => `<label>
        <input type="radio" name="type" value="${o.value}"${i === 0 ? " checked" : ""}>
        <span class="pm-stamp" style="--pm-tilt-stamp:${["-2deg", "1.5deg", "-1deg", "2.5deg"][i % 4]}">
          <i class="pm-glyph" aria-hidden="true">${escapeHtml(o.glyph)}</i>
          <span>${escapeHtml(o.label)}</span>
        </span>
      </label>`;

const postmarkSeal = (text) => `<svg class="pm-seal" viewBox="0 0 100 100" aria-hidden="true">
      <defs><path id="pm-seal-arc" d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0"/></defs>
      <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" stroke-width="1.4"/>
      <circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" stroke-width="0.8"/>
      <text><textPath href="#pm-seal-arc" startOffset="0%">${escapeHtml(text)}</textPath></text>
    </svg>`;

// Postcard contact form (adapted from the Framer "Postmark" block). The field
// names, the ids (lead-form, form-status) and the JSON shape are the /api/lead
// contract in src/worker.js — do not rename them. `copy` carries every visible
// string, so the Turkish and English pages share one form and one contract.
export function contactSection({ copy, projectTypes, budgets, waHref }) {
  const lead = copy.lead.replace("{{phone}}", site.phone).replace("{{phoneDisplay}}", site.phoneDisplay);
  return `<section class="s" id="${copy.id}" aria-labelledby="${copy.titleId}">
  <div class="close-panel">
    <h2 id="${copy.titleId}">${copy.title}</h2>
    <p class="lead">${lead}</p>
    <a class="btn" href="${waHref}" rel="noopener">${copy.ctaLabel}</a>
    <p class="close-alt">${copy.alt}</p>
  </div>
  <div class="pm">
    <form class="pm-card" id="lead-form" novalidate>
      ${postmarkSeal(copy.seal)}
      <div class="pm-body">
        <div class="pm-left">
          <p class="pm-greet" aria-hidden="true">${escapeHtml(copy.greet)}</p>
          <div class="pm-write">
            <label class="pm-label" for="msg">${escapeHtml(copy.msgLabel)}</label>
            <textarea id="msg" name="msg" maxlength="280" placeholder="${escapeHtml(copy.msgPlaceholder)}"></textarea>
            <span class="pm-count" id="pm-count" aria-hidden="true">0 / 280</span>
          </div>
          <p class="pm-sign" aria-hidden="true"><b id="pm-sign" data-sign="${escapeHtml(copy.signFallback)}">${escapeHtml(copy.signFallback)}</b>${escapeHtml(copy.signSuffix)}</p>
        </div>
        <div class="pm-right">
          <fieldset class="pm-stamps">
            <legend>${escapeHtml(copy.legend)}</legend>
            ${projectTypes.map(stampMarkup).join("\n            ")}
          </fieldset>
          <div class="pm-block">
            <p class="pm-label">${escapeHtml(copy.toLabel)}</p>
            <p class="pm-addr">${copy.toAddress}</p>
          </div>
          <div class="pm-block">
            <p class="pm-label">${escapeHtml(copy.fromLabel)}</p>
            <div class="pm-fields">
              <label class="pm-label" for="name">${escapeHtml(copy.nameLabel)}</label>
              <input id="name" name="name" type="text" autocomplete="name" required minlength="2" maxlength="120">
              <label class="pm-label" for="reach">${escapeHtml(copy.reachLabel)}</label>
              <input id="reach" name="reach" type="text" autocomplete="off" inputmode="text" required maxlength="160">
            </div>
          </div>
          <div class="pm-block">
            <label class="pm-label" for="budget">${escapeHtml(copy.budgetLabel)}</label>
            <div class="pm-fields">
              <select id="budget" name="budget">
                ${budgets.map((b) => `<option value="${b.value}">${escapeHtml(b.label)}</option>`).join("\n                ")}
              </select>
            </div>
          </div>
          <div class="field--hp" aria-hidden="true">
            <label for="company">${escapeHtml(copy.honeypotLabel)}</label>
            <input id="company" name="company" type="text" tabindex="-1" autocomplete="off">
          </div>
          <input type="hidden" id="utm_source" name="utm_source" value="">
          <input type="hidden" id="utm_campaign" name="utm_campaign" value="">
        </div>
      </div>
      <div class="pm-foot">
        ${turnstileWidget()}<button class="pm-btn" type="submit">${escapeHtml(copy.submitLabel)}</button>
        <p class="form__note">${copy.note}</p>
        <p class="form__status" id="form-status" role="status" aria-live="polite"></p>
      </div>
    </form>
    <div class="pm-thanks" id="pm-thanks" hidden>
      <b>${escapeHtml(copy.thanksTitle)}</b>
      <p>${escapeHtml(copy.thanksBody)}</p>
    </div>
  </div>
</section>`;
}
