// Cookie consent for the Google tag (GA4). Nothing from Google loads, and no _ga
// cookie is set, until the visitor presses "Kabul et". The choice lives in
// localStorage (not a cookie) and can be changed from the footer link.
(function () {
  const script = document.currentScript;
  const id = script && script.dataset.gtm;
  if (!id) return;
  const KEY = "ai-ulu-consent";
  const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const write = (v) => { try { localStorage.setItem(KEY, v); } catch { /* private mode: asked again next visit */ } };

  let loaded = false;
  const load = () => {
    if (loaded) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); }; // gtag() must push the Arguments object itself
    window.gtag("js", new Date());
    window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    const t = document.createElement("script");
    t.async = true;
    t.src = "https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(id);
    document.head.appendChild(t);
  };
  const clearCookies = () => {
    const host = location.hostname.replace(/^www\./, "");
    for (const part of document.cookie.split(";")) {
      const name = part.split("=")[0].trim();
      if (name !== "_ga" && !name.startsWith("_ga_")) continue;
      for (const domain of ["", "; domain=" + host, "; domain=." + host]) {
        document.cookie = name + "=; Max-Age=0; path=/" + domain;
      }
    }
  };

  // Page scripts call this for GA4 events. Without consent the tag is not loaded, so it does nothing.
  // Params must stay anonymous (service category, source), never form answers or contact details.
  window.aiuluEvent = (name, params) => { if (loaded) window.gtag("event", name, params); };

  let box = null;
  const close = () => { if (box) { box.remove(); box = null; } };
  const choose = (value) => {
    write(value);
    close();
    if (value === "granted") load();
    else {
      clearCookies();
      if (loaded) location.reload(); // stop the tag that is already running on this page
    }
  };
  const el = (tag, attrs, text) => {
    const n = document.createElement(tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (text) n.textContent = text;
    return n;
  };
  const ask = () => {
    if (box) return;
    box = el("section", { class: "consent", "aria-label": "Çerez tercihi" });
    const p = el("p", { class: "consent-text" }, "Ziyaretleri ölçmek için Google Analytics kullanıyoruz. Siz kabul etmeden hiçbir Google betiği çalışmaz ve çerez bırakılmaz. ");
    p.appendChild(el("a", { href: "/gizlilik/" }, "Gizlilik ve KVKK"));
    const row = el("div", { class: "consent-row" });
    const no = el("button", { type: "button", class: "consent-btn" }, "Reddet");
    const yes = el("button", { type: "button", class: "consent-btn" }, "Kabul et");
    no.addEventListener("click", () => choose("denied"));
    yes.addEventListener("click", () => choose("granted"));
    row.append(no, yes);
    box.append(p, row);
    document.body.appendChild(box);
  };

  const saved = read();
  if (saved === "granted") load();
  else if (saved === "denied") clearCookies(); // the running tag may re-write a cookie while the page unloads
  else ask();

  // Footer link: lets visitors change their mind at any time.
  const nav = document.querySelector('.site-footer nav[aria-label="Alt menü"]');
  if (nav) {
    const b = el("button", { type: "button", class: "consent-open" }, "Çerez tercihleri");
    b.addEventListener("click", ask);
    nav.appendChild(b);
  }
})();
