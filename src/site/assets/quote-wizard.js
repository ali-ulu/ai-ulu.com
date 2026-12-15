// /teklif-hesapla/: 6-step scope & quote wizard for Lara (ai-ulu.com).
// Keeps all selections in memory across steps, asks for contact details only on
// the final step, and sends anonymous funnel counts (never step answers) to /api/hit.
(function () {
  const cfgEl = document.getElementById("qw-config");
  const form = document.getElementById("qw-form");
  const stage = document.getElementById("qw-stage");
  if (!cfgEl || !form || !stage) return;

  let config;
  try {
    config = JSON.parse(cfgEl.textContent || "{}");
  } catch {
    return;
  }

  const services = Array.isArray(config.services) ? config.services : [];
  const timelines = Array.isArray(config.timelines) ? config.timelines : [];
  const budgets = Array.isArray(config.budgets) ? config.budgets : [];
  const pricingRules = config.pricingRules || {};
  const unverifiedPricingNote = config.unverifiedPricingNote || "Kapsam görüşmesinden sonra yazılı teklif.";
  const whatsappBase = config.whatsappBase || "https://wa.me/905079581642";

  const TOTAL_STEPS = 6;
  const stepLabel = document.getElementById("qw-step-label");
  const pricingNote = document.getElementById("qw-pricing-note");
  const progressBar = document.getElementById("qw-progressbar");
  const progressFill = document.getElementById("qw-progress-fill");
  const backBtn = document.getElementById("qw-back");
  const nextBtn = document.getElementById("qw-next");
  const submitBtn = document.getElementById("qw-submit");
  const errBox = document.getElementById("qw-error");
  const doneBox = document.getElementById("qw-done");
  const doneMsg = document.getElementById("qw-done-msg");
  const doneSummary = document.getElementById("qw-done-summary");
  const waSummaryLink = document.getElementById("qw-wa-summary");
  const checkupBanner = document.getElementById("qw-checkup-banner");
  const appShell = document.getElementById("qw-app");

  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  };

  function track(eventName, meta = "") {
    try {
      const body = JSON.stringify({ event: eventName, path: location.pathname, meta });
      // Use fetch with keepalive instead of sendBeacon so requests are reliably
      // observable across engines (including WebKit/Safari) while surviving navigation.
      fetch("/api/hit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => {});
    } catch {
      /* never let analytics interfere with the wizard */
    }
  }

  function findService(id) {
    return services.find((s) => s.id === id) || null;
  }

  function pricingFor(serviceId) {
    const rule = serviceId ? pricingRules[serviceId] : null;
    if (rule && rule.verified === true && rule.note) return rule.note;
    return unverifiedPricingNote;
  }

  // Read safe URL parameters (service preset, UTM attribution, optional checkup handoff).
  const params = new URLSearchParams(location.search);
  const presetService = findService(params.get("hizmet")) ? params.get("hizmet") : "";
  const presetSite = (params.get("site") || "").trim().slice(0, 253);
  const rawFindings = (params.get("findings") || "")
    .split("|")
    .map((s) => s.trim().slice(0, 120))
    .filter(Boolean)
    .slice(0, 5);
  const parsedSiteScore = params.get("site_score") ? Number(params.get("site_score")) : null;
  const parsedGeoScore = params.get("geo_score") ? Number(params.get("geo_score")) : null;
  const checkup = params.get("from") === "checkup" && presetSite
    ? {
        url: presetSite,
        site_score: Number.isFinite(parsedSiteScore) ? parsedSiteScore : null,
        geo_score: Number.isFinite(parsedGeoScore) ? parsedGeoScore : null,
        findings: rawFindings,
      }
    : null;

  const utm = {
    utm_source: (params.get("utm_source") || "").trim().slice(0, 120),
    utm_medium: (params.get("utm_medium") || "").trim().slice(0, 120),
    utm_campaign: (params.get("utm_campaign") || "").trim().slice(0, 120),
    utm_term: (params.get("utm_term") || "").trim().slice(0, 120),
    utm_content: (params.get("utm_content") || "").trim().slice(0, 120),
  };

  const state = {
    step: 1,
    started: false,
    service: presetService,
    goal: [],
    answers: {},
    timeline: "",
    budget: "",
    siteUrl: presetSite,
    note: "",
    name: "",
    reach: "",
    company: "",
  };

  if (checkup && checkupBanner) {
    const bits = [checkup.url];
    if (checkup.site_score !== null) bits.push(`Site puanı ${checkup.site_score}/100`);
    if (checkup.geo_score !== null) bits.push(`GEO puanı ${checkup.geo_score}/100`);
    checkupBanner.replaceChildren(
      el("strong", "", "Checkup verisi aktarıldı: "),
      document.createTextNode(bits.join(" · ")),
    );
    if (checkup.findings.length) {
      checkupBanner.append(
        document.createTextNode(` — Öne çıkan bulgular: ${checkup.findings.join(", ")}.`),
      );
    }
    checkupBanner.hidden = false;
  }

  function showError(msg) {
    errBox.textContent = msg;
    errBox.hidden = !msg;
  }

  function buildSummaryItems() {
    const svc = findService(state.service);
    const items = [];
    if (svc) items.push(["Hizmet", svc.label]);
    const goalValues = Array.isArray(state.goal) ? state.goal : state.goal ? [state.goal] : [];
    if (svc && goalValues.length) {
      const labels = goalValues.map((value) => svc.goals.find((item) => item.value === value)?.label || value);
      items.push([goalValues.length > 1 ? "Hedefler" : "Hedef", labels.join(", ")]);
    }
    if (svc) {
      for (const q of svc.questions) {
        const val = state.answers[q.id];
        if (!val || (Array.isArray(val) && !val.length)) continue;
        if (Array.isArray(val)) {
          const labels = val.map((v) => q.options.find((o) => o.value === v)?.label || v);
          items.push([q.label, labels.join(", ")]);
        } else {
          const opt = q.options.find((o) => o.value === val);
          items.push([q.label, opt ? opt.label : val]);
        }
      }
    }
    if (state.timeline) {
      const t = timelines.find((x) => x.value === state.timeline);
      items.push(["Zaman", t ? t.label : state.timeline]);
    }
    if (state.budget) {
      const b = budgets.find((x) => x.value === state.budget);
      items.push(["Bütçe", b ? b.label : state.budget]);
    }
    if (state.siteUrl) items.push(["Mevcut site", state.siteUrl]);
    if (checkup) {
      const scoreText = [
        checkup.site_score !== null ? `Site ${checkup.site_score}/100` : "",
        checkup.geo_score !== null ? `GEO ${checkup.geo_score}/100` : "",
      ].filter(Boolean).join(", ");
      items.push(["Checkup", `${checkup.url}${scoreText ? ` (${scoreText})` : ""}`]);
    }
    return items;
  }

  function buildSummaryText() {
    return buildSummaryItems().map(([k, v]) => `${k}: ${v}`).join(" | ").slice(0, 1200);
  }

  function renderSummaryBox(container, heading) {
    const items = buildSummaryItems();
    const h = el("h3", "", heading);
    const ul = el("ul");
    for (const [k, v] of items) {
      const li = el("li");
      li.append(el("strong", "", `${k}: `), document.createTextNode(v));
      ul.append(li);
    }
    container.replaceChildren(h, ul);
  }

  function isUncertainOption(option) {
    return /bilmiyorum|kararsız|kararsiz|henüz karar vermedim|emin değilim|net değil|netleştirelim|birlikte belirleyelim|test sonucuna göre belirleyelim/i.test(option?.label || "");
  }

  function toggleMultiSelection(current, input, selectedOption, options) {
    const selected = new Set(Array.isArray(current) ? current : []);
    if (!input.checked) {
      selected.delete(selectedOption.value);
    } else if (isUncertainOption(selectedOption)) {
      selected.clear();
      selected.add(selectedOption.value);
    } else {
      for (const value of selected) {
        const option = options.find((item) => item.value === value);
        if (isUncertainOption(option)) selected.delete(value);
      }
      selected.add(selectedOption.value);
    }
    return [...selected];
  }

  function syncMultiSelectionInputs(container, values) {
    const selected = new Set(values);
    for (const input of container.querySelectorAll('input[type="checkbox"]')) {
      input.checked = selected.has(input.value);
    }
  }

  function makeChoiceCard({ name, type, value, title, sub, checked, onChange }) {
    const label = el("label", "qw-option");
    const input = document.createElement("input");
    input.type = type;
    input.name = name;
    input.value = value;
    input.checked = Boolean(checked);
    input.addEventListener("change", () => onChange(input));
    const body = el("span", "qw-option-body");
    body.append(el("span", "qw-option-title", title));
    if (sub) body.append(el("span", "qw-option-sub", sub));
    label.append(input, body);
    return label;
  }

  function renderStep1() {
    const fs = el("fieldset", "qw-fieldset");
    fs.append(
      el("legend", "qw-legend", "Hangi konuda destek arıyorsunuz?"),
      el("p", "qw-why", "Neden soruyoruz? Doğru kapsam sorularını göstermek ve ihtiyacınız olmayan kalemleri elemek için önce temel alanı seçin."),
    );
    const list = el("div", "qw-options qw-options--grid");
    for (const svc of services) {
      list.append(makeChoiceCard({
        name: "service",
        type: "radio",
        value: svc.id,
        title: svc.label,
        sub: svc.short,
        checked: state.service === svc.id,
        onChange: () => {
          if (state.service !== svc.id) {
            state.service = svc.id;
            state.goal = [];
            state.answers = {};
          }
          if (!state.started) {
            state.started = true;
            track("wizard_start", `service=${svc.id}`);
          }
          pricingNote.textContent = pricingFor(state.service);
          showError("");
        },
      }));
    }
    fs.append(list);
    stage.replaceChildren(fs);
  }

  function renderStep2() {
    const svc = findService(state.service) || services[0];
    const fs = el("fieldset", "qw-fieldset");
    fs.append(
      el("legend", "qw-legend", `${svc.label}: hangi sonuçları elde etmek istiyorsunuz?`),
      el("p", "qw-why", "Birden fazla hedef seçebilirsiniz. Neden soruyoruz? Aynı hizmetin kurulumu hedeflerinize göre değişir; emin değilseniz 'Bilmiyorum' seçeneğiyle devam edebilirsiniz."),
    );
    const list = el("div", "qw-options");
    for (const g of svc.goals) {
      list.append(makeChoiceCard({
        name: "goal",
        type: "checkbox",
        value: g.value,
        title: g.label,
        checked: Array.isArray(state.goal) && state.goal.includes(g.value),
        onChange: (input) => {
          state.goal = toggleMultiSelection(state.goal, input, g, svc.goals);
          syncMultiSelectionInputs(list, state.goal);
          showError("");
        },
      }));
    }
    fs.append(list);
    stage.replaceChildren(fs);
  }

  function renderStep3() {
    const svc = findService(state.service) || services[0];
    const wrap = el("div");
    wrap.append(
      el("h2", "qw-legend", `${svc.label} kapsam detayları`),
      el("p", "qw-why", "Neden soruyoruz? Görüşmeye hazırlıklı gelmek ve size net bir kapsam çıkarmak için birkaç kısa soru. Net olmayan alanlarda 'Bilmiyorum' seçebilirsiniz."),
    );
    for (const q of svc.questions) {
      const group = el("fieldset", "qw-fieldset qw-group");
      group.append(
        el("legend", "qw-group-title", q.label),
        el("p", "qw-group-why", q.why),
      );
      if (q.type === "checkbox") {
        group.append(el("p", "qw-group-why", "Birden fazla seçenek işaretleyebilirsiniz."));
      }
      const list = el("div", "qw-options");
      const current = state.answers[q.id];
      for (const opt of q.options) {
        const isChecked = q.type === "checkbox"
          ? Array.isArray(current) && current.includes(opt.value)
          : current === opt.value;
        list.append(makeChoiceCard({
          name: `q_${q.id}`,
          type: q.type,
          value: opt.value,
          title: opt.label,
          checked: isChecked,
          onChange: (input) => {
            if (q.type === "checkbox") {
              state.answers[q.id] = toggleMultiSelection(state.answers[q.id], input, opt, q.options);
              syncMultiSelectionInputs(list, state.answers[q.id]);
            } else {
              state.answers[q.id] = opt.value;
            }
            showError("");
          },
        }));
      }
      group.append(list);
      wrap.append(group);
    }
    stage.replaceChildren(wrap);
  }

  function renderStep4() {
    const wrap = el("div");
    const tGroup = el("fieldset", "qw-fieldset qw-group");
    tGroup.append(
      el("legend", "qw-legend", "Hedef zaman ve bütçe aralığınız nedir?"),
      el("p", "qw-why", "Neden soruyoruz? Takvimi gerçekçi planlamak ve kapsamı bütçenize uygun önceliklendirmek için. Karar vermediyseniz rahatça belirtin."),
    );
    const tList = el("div", "qw-options");
    for (const t of timelines) {
      tList.append(makeChoiceCard({
        name: "timeline",
        type: "radio",
        value: t.value,
        title: t.label,
        checked: state.timeline === t.value,
        onChange: () => {
          state.timeline = t.value;
          showError("");
        },
      }));
    }
    tGroup.append(tList);

    const bField = el("div", "qw-field");
    const bLabel = el("label", "", "Tahmini bütçe aralığı (isteğe bağlı)");
    bLabel.htmlFor = "qw-budget";
    const select = document.createElement("select");
    select.id = "qw-budget";
    select.name = "budget";
    for (const b of budgets) {
      const option = document.createElement("option");
      option.value = b.value;
      option.textContent = b.label;
      if (state.budget === b.value) option.selected = true;
      select.append(option);
    }
    select.addEventListener("change", () => { state.budget = select.value; });
    bField.append(bLabel, select, el("p", "qw-hint", pricingFor(state.service)));

    wrap.append(tGroup, bField);
    stage.replaceChildren(wrap);
  }

  function renderStep5() {
    const svc = findService(state.service) || services[0];
    const wrap = el("div");
    wrap.append(
      el("h2", "qw-legend", "Kısa açıklama ve mevcut site (isteğe bağlı)"),
      el("p", "qw-why", "Neden soruyoruz? Aklınızdaki özel bir detay veya mevcut site adresi varsa tekliften önce inceleyebilirim."),
    );

    const urlField = el("div", "qw-field");
    const urlLabel = el("label", "", "Mevcut web siteniz (varsa)");
    urlLabel.htmlFor = "qw-site-url";
    const urlInput = document.createElement("input");
    urlInput.id = "qw-site-url";
    urlInput.name = "siteUrl";
    urlInput.type = "text";
    urlInput.inputMode = "url";
    urlInput.maxLength = 253;
    urlInput.placeholder = "Örnek: siteniz.com";
    urlInput.value = state.siteUrl;
    urlInput.addEventListener("input", () => { state.siteUrl = urlInput.value.trim(); });
    urlField.append(urlLabel, urlInput);

    const noteField = el("div", "qw-field");
    const noteLabel = el("label", "", "Kısaca neye ihtiyacınız var? (isteğe bağlı)");
    noteLabel.htmlFor = "qw-note";
    const textarea = document.createElement("textarea");
    textarea.id = "qw-note";
    textarea.name = "note";
    textarea.maxLength = 800;
    textarea.placeholder = "Örnek: Sektörünüz, hedef müşteriniz veya beğendiğiniz bir site…";
    textarea.value = state.note;
    textarea.addEventListener("input", () => { state.note = textarea.value; });
    noteField.append(noteLabel, textarea);

    const exBox = el("div", "qw-examples");
    exBox.append(el("p", "qw-examples-title", "Örnek açıklamalar (tıklayıp taslak olarak ekleyebilirsiniz):"));
    const exList = el("ul", "qw-example-list");
    for (const ex of svc.examples || []) {
      const li = el("li");
      const btn = el("button", "qw-example-btn", ex);
      btn.type = "button";
      btn.addEventListener("click", () => {
        textarea.value = ex;
        state.note = ex;
        textarea.focus();
      });
      li.append(btn);
      exList.append(li);
    }
    exBox.append(exList);

    wrap.append(urlField, noteField, exBox);
    stage.replaceChildren(wrap);
  }

  function renderStep6() {
    const wrap = el("div");
    wrap.append(
      el("h2", "qw-legend", "Teklifi nereye gönderelim?"),
      el("p", "qw-why", "İletişim bilginiz yalnızca kapsamınızı değerlendirip size yazılı dönüş yapmak için kullanılır."),
    );

    const sumBox = el("div", "qw-summary");
    renderSummaryBox(sumBox, "Seçtiğiniz kapsam özeti");
    wrap.append(sumBox);

    const nameField = el("div", "qw-field");
    const nameLabel = el("label", "", "Ad Soyad / Firma adı");
    nameLabel.htmlFor = "qw-name";
    const nameInput = document.createElement("input");
    nameInput.id = "qw-name";
    nameInput.name = "name";
    nameInput.type = "text";
    nameInput.autocomplete = "name";
    nameInput.required = true;
    nameInput.minLength = 2;
    nameInput.maxLength = 120;
    nameInput.placeholder = "Örnek: Ahmet Yılmaz / Yılmaz Makina";
    nameInput.value = state.name;
    nameInput.addEventListener("input", () => { state.name = nameInput.value; showError(""); });
    nameField.append(nameLabel, nameInput);

    const reachField = el("div", "qw-field");
    const reachLabel = el("label", "", "E-posta veya telefon (WhatsApp)");
    reachLabel.htmlFor = "qw-reach";
    const reachInput = document.createElement("input");
    reachInput.id = "qw-reach";
    reachInput.name = "reach";
    reachInput.type = "text";
    reachInput.autocomplete = "email";
    reachInput.required = true;
    reachInput.maxLength = 160;
    reachInput.placeholder = "ornek@firma.com veya 05xx xxx xx xx";
    reachInput.value = state.reach;
    reachInput.addEventListener("input", () => { state.reach = reachInput.value; showError(""); });
    reachField.append(reachLabel, reachInput);

    const hpWrap = el("div", "field--hp");
    hpWrap.setAttribute("aria-hidden", "true");
    const hpInput = document.createElement("input");
    hpInput.name = "company";
    hpInput.type = "text";
    hpInput.tabIndex = -1;
    hpInput.autocomplete = "off";
    hpInput.value = state.company;
    hpInput.addEventListener("input", () => { state.company = hpInput.value; });
    hpWrap.append(hpInput);

    const kvkk = el("p", "qw-hint");
    kvkk.append(
      document.createTextNode("Bilgileriniz yalnızca teklif hazırlamak için kullanılır. "),
      Object.assign(el("a", "link", "Gizlilik ve KVKK"), { href: "/gizlilik/" }),
      document.createTextNode("."),
    );

    wrap.append(nameField, reachField, hpWrap, kvkk);
    stage.replaceChildren(wrap);
  }

  function renderStep(focusStage = false) {
    appShell.dataset.step = String(state.step);
    stepLabel.textContent = `Adım ${state.step} / ${TOTAL_STEPS}`;
    pricingNote.textContent = pricingFor(state.service);
    progressBar.setAttribute("aria-valuenow", String(state.step));
    progressFill.style.width = `${Math.round((state.step / TOTAL_STEPS) * 100)}%`;

    backBtn.hidden = state.step === 1;
    nextBtn.hidden = state.step === TOTAL_STEPS;
    submitBtn.hidden = state.step !== TOTAL_STEPS;
    showError("");

    if (state.step === 1) renderStep1();
    else if (state.step === 2) renderStep2();
    else if (state.step === 3) renderStep3();
    else if (state.step === 4) renderStep4();
    else if (state.step === 5) renderStep5();
    else renderStep6();

    if (focusStage) stage.focus();
  }

  function validateStep() {
    if (state.step === 1 && !state.service) {
      showError("Devam etmek için bir hizmet alanı veya 'Henüz karar vermedim' seçin.");
      return false;
    }
    if (state.step === 2 && (!Array.isArray(state.goal) || !state.goal.length)) {
      showError("Lütfen en az bir hedef veya 'Bilmiyorum' seçeneğini işaretleyin.");
      return false;
    }
    if (state.step === 4 && !state.timeline) {
      showError("Lütfen bir zaman tercihi veya 'Henüz karar vermedim' seçin.");
      return false;
    }
    return true;
  }

  nextBtn.addEventListener("click", () => {
    if (!validateStep()) return;
    if (!state.started) {
      state.started = true;
      track("wizard_start", `service=${state.service || "none"}`);
    }
    state.step = Math.min(TOTAL_STEPS, state.step + 1);
    track("wizard_step", `step=${state.step}`);
    renderStep(true);
  });

  backBtn.addEventListener("click", () => {
    state.step = Math.max(1, state.step - 1);
    renderStep(true);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (state.step !== TOTAL_STEPS) {
      nextBtn.click();
      return;
    }
    const name = state.name.trim();
    const reach = state.reach.trim();
    if (name.length < 2) {
      showError("Lütfen adınızı veya firma adınızı yazın.");
      document.getElementById("qw-name")?.focus();
      return;
    }
    if (reach.length < 5) {
      showError("Geçerli bir e-posta adresi veya telefon numarası girin.");
      document.getElementById("qw-reach")?.focus();
      return;
    }

    submitBtn.disabled = true;
    showError("");

    const scopeSummary = buildSummaryText();
    const fullMsg = [state.note.trim(), scopeSummary].filter(Boolean).join("\n\n").slice(0, 2000);

    const payload = {
      name,
      reach,
      company: state.company,
      type: "wizard",
      service: state.service || "kararsiz",
      budget: state.budget,
      msg: fullMsg,
      scope_summary: scopeSummary,
      answers: {
        goal: state.goal,
        timeline: state.timeline,
        site_url: state.siteUrl,
        ...state.answers,
      },
      checkup,
      page: location.pathname,
      ...utm,
    };

    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        showError(body.error || "Talebiniz gönderilemedi. Lütfen tekrar deneyin.");
        return;
      }

      track("wizard_complete", `service=${state.service || "kararsiz"}`);
      track("lead_submit", `service=${state.service || "kararsiz"}`);
      window.aiuluEvent?.("generate_lead", { lead_source: "quote_wizard", service: state.service || "kararsiz" });

      form.hidden = true;
      doneBox.hidden = false;
      if (body.mail === "failed") {
        doneMsg.textContent = "Talebiniz kaydedildi; e-posta bildirimi şu an iletilemedi. İsterseniz aşağıdaki düğmeden özetinizi WhatsApp'tan da paylaşabilirsiniz.";
      }
      renderSummaryBox(doneSummary, "Gönderilen kapsam özeti");
      const waText = `Merhaba, teklif sihirbazı üzerinden talep oluşturdum.\n${scopeSummary}`;
      waSummaryLink.href = `${whatsappBase}?text=${encodeURIComponent(waText)}`;
      waSummaryLink.addEventListener("click", () => track("wa_click", "source=wizard_done"), { once: true });
      doneBox.focus?.();
    } catch {
      showError("Bağlantı hatası. Lütfen tekrar deneyin veya WhatsApp'tan yazın.");
    } finally {
      submitBtn.disabled = false;
    }
  });

  if (presetService && checkup) {
    state.started = true;
    track("wizard_start", `service=${presetService}`);
  }
  renderStep(false);
})();
