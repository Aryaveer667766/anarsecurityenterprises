(async function () {
  const {
    escapeHtml,
    getLanguage,
    setLanguage,
    telHref,
    waHref,
    formatDate,
    renderDynamicFields,
    renderSiteChrome,
  } = window.AnarCommon;

  const SERVICE_CATEGORIES_MAP = {
    "Security Services": [
      "Security Guards",
      "Armed Security Personnel (subject to applicable licensing and legal requirements)",
      "Unarmed Security Guards",
      "Residential Security",
      "Commercial Security",
      "Event Security",
      "Office Security",
      "Industrial Security",
      "Society Security",
    ],
    "Housekeeping Services": [
      "Housekeeping Staff",
      "Office Housekeeping",
      "Residential Housekeeping",
      "Commercial Cleaning Staff",
      "Deep Cleaning",
      "Facility Management",
      "Cleaning Supervisors",
      "Pantry Staff",
    ],
    "Domestic Staffing": [
      "Maids",
      "Cooks",
      "Drivers",
      "Babysitters",
      "Caretakers",
      "Household Helpers",
      "Elderly Care Assistance",
      "Other Domestic Staff",
    ],
    "Other Services": [
      "Office Support Staff",
      "Receptionists",
      "Supervisors",
      "Helpers",
      "Custom Workforce Requirements",
      "Other",
    ],
  };

  let bootstrapData = null;
  let dynamicAnswers = {};

  async function init() {
    const res = await fetch("/api/public/bootstrap");
    bootstrapData = await res.json();
    renderSiteChrome(bootstrapData.settings);
    renderHomepage();
    document.addEventListener("anar:langchange", () => {
      renderArticlesSectionContent();
    });
  }

  function renderArticlesCardsHtml(articles) {
    const lang = getLanguage();
    if (!articles || articles.length === 0) {
      return `<div class="card" style="text-align:center;color:var(--muted);">No published articles yet.</div>`;
    }
    return `
      <div class="grid-3">
        ${articles
          .slice(0, 3)
          .map((art) => {
            const tr = lang === "hi" && art.translations.hi ? art.translations.hi : art.translations.en;
            return `
              <article class="media-card">
                <div style="position:relative;">
                  <img class="media-img" src="${escapeHtml(art.featuredImageUrl || "/images/hero-security.svg")}" alt="${escapeHtml(tr.title)}" />
                  <span class="badge badge-navy" style="position:absolute;top:12px;left:12px;">${escapeHtml(art.category)}</span>
                </div>
                <div class="media-body">
                  <div style="display:flex;justify-content:space-between;font-size:0.75rem;color:var(--muted);">
                    <span>📅 ${formatDate(art.publishDate)}</span>
                    ${art.translations.hi ? `<span class="badge badge-gold">EN / हिंदी</span>` : ""}
                  </div>
                  <h3 style="margin-top:10px;font-size:1.05rem;color:var(--navy);">
                    <a href="/article.html?slug=${encodeURIComponent(art.slug)}">${escapeHtml(tr.title)}</a>
                  </h3>
                  <p style="margin-top:8px;font-size:0.86rem;color:var(--muted);flex:1;">${escapeHtml(tr.summary)}</p>
                  <div style="margin-top:14px;padding-top:12px;border-top:1px solid #f1f5f9;">
                    <a href="/article.html?slug=${encodeURIComponent(art.slug)}" style="font-size:0.86rem;font-weight:700;color:var(--navy);">
                      ${lang === "hi" ? "पूरा लेख पढ़ें →" : "Read More →"}
                    </a>
                  </div>
                </div>
              </article>
            `;
          })
          .join("")}
      </div>
    `;
  }

  function renderArticlesSectionContent() {
    const target = document.getElementById("home-articles-grid");
    if (target && bootstrapData) {
      target.innerHTML = renderArticlesCardsHtml(bootstrapData.articles);
    }
    const langBtns = document.querySelectorAll("[data-home-art-lang]");
    const lang = getLanguage();
    langBtns.forEach((b) => b.classList.toggle("active", b.dataset.homeArtLang === lang));
  }

  function renderHomepage() {
    const { settings, services, inquiryForm, articles, certificates } = bootstrapData;
    const main = document.getElementById("homepage-sections");
    const ordered = [...(settings.homepageSections || [])]
      .filter((s) => s.enabled)
      .sort((a, b) => a.order - b.order);

    const blocks = [];

    for (const sec of ordered) {
      if (sec.key === "hero") {
        blocks.push(`
          <section class="hero">
            <img class="hero-bg" src="${escapeHtml(settings.heroImageUrl || "/images/hero-security.svg")}" alt="${escapeHtml(settings.companyName)}" />
            <div class="hero-overlay"></div>
            <div class="container hero-grid">
              <div>
                <span class="eyebrow">🛡️ Trusted Workforce &amp; Facility Partner</span>
                <h1>${escapeHtml(settings.heroHeadline)}</h1>
                <p class="hero-sub">${escapeHtml(settings.heroSubheadline)}</p>
                <div class="hero-actions">
                  <a href="/services.html" class="btn btn-gold">Explore Our Services →</a>
                  <a href="#inquiry-form" class="btn" style="background:rgba(255,255,255,0.12);border-color:rgba(255,255,255,0.3);color:#fff;">Request a Service</a>
                  <a href="#contact" class="btn" style="border-color:rgba(228,198,120,0.45);color:#e4c678;">📞 Contact Us</a>
                </div>
              </div>
              <aside class="hero-card">
                <div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:12px;border-bottom:1px solid rgba(255,255,255,0.12);">
                  <div>
                    <div style="font-size:0.72rem;font-weight:700;text-transform:uppercase;color:#e4c678;">Direct Operations Desk</div>
                    <div style="font-size:1.05rem;font-weight:700;color:#fff;">Quick Client Support</div>
                  </div>
                  <span class="badge badge-emerald">Active Desk</span>
                </div>
                <a class="hero-card-item" href="${telHref(settings.phone)}">
                  <span>📞</span>
                  <div><small style="color:#cbd5e1;display:block;">Call Directly</small><strong>${escapeHtml(settings.phone)}</strong></div>
                </a>
                <a class="hero-card-item" style="background:rgba(5,150,105,0.22);border:1px solid rgba(16,185,129,0.35);" href="${waHref(settings.whatsapp, `Hello ${settings.companyName}, I would like to inquire about staffing.`)}" target="_blank" rel="noopener">
                  <span>💬</span>
                  <div><small style="color:#a7f3d0;display:block;">WhatsApp Chat</small><strong>${escapeHtml(settings.whatsapp)}</strong></div>
                </a>
                <a class="hero-card-item" href="mailto:${escapeHtml(settings.email)}">
                  <span>✉️</span>
                  <div><small style="color:#cbd5e1;display:block;">Official Email</small><strong>${escapeHtml(settings.email)}</strong></div>
                </a>
                <div class="hero-card-item">
                  <span>📍</span>
                  <div><small style="color:#cbd5e1;display:block;">Office Address</small><span style="font-size:0.8rem;">${escapeHtml(settings.officeAddress)}</span></div>
                </div>
              </aside>
            </div>
          </section>
        `);
      }

      if (sec.key === "inquiry") {
        blocks.push(`
          <section class="section section-grey" id="inquiry-form">
            <div class="container" style="max-width:960px;">
              <div class="form-card">
                <div style="border-bottom:1px solid var(--border);padding-bottom:16px;margin-bottom:20px;">
                  <span class="badge badge-gold">Fast Service Request</span>
                  <h2 class="section-title" style="margin-top:8px;">Tell Us What Service You Need</h2>
                  <p class="section-desc">Share your requirements with us. Our team will get in touch with you shortly.</p>
                </div>

                <div id="inquiry-success" class="alert alert-success hidden"></div>
                <div id="inquiry-error" class="alert alert-error hidden"></div>

                <form id="customer-inquiry-form">
                  <input type="text" id="inq-honeypot" class="hidden" tabindex="-1" autocomplete="off" />
                  <div class="form-grid-2" style="margin-bottom:16px;">
                    <div>
                      <label class="field-label" for="inq-category">Service Category <span class="req">*</span></label>
                      <select class="select" id="inq-category">
                        ${Object.keys(SERVICE_CATEGORIES_MAP)
                          .map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`)
                          .join("")}
                      </select>
                    </div>
                    <div>
                      <label class="field-label" for="inq-service">Service Required <span class="req">*</span></label>
                      <select class="select" id="inq-service"></select>
                    </div>
                  </div>

                  <div id="inq-custom-wrap" class="hidden" style="margin-bottom:16px;">
                    <label class="field-label" for="inq-custom">Specify Your Custom Workforce Requirement <span class="req">*</span></label>
                    <input class="input" id="inq-custom" placeholder="Describe the role, skills, or staffing requirement" />
                  </div>

                  <div class="form-grid">
                    <div>
                      <label class="field-label" for="inq-name">Full Name <span class="req">*</span></label>
                      <input class="input" id="inq-name" required placeholder="Your full name or company contact" />
                    </div>
                    <div>
                      <label class="field-label" for="inq-mobile">Mobile Number <span class="req">*</span></label>
                      <input class="input" id="inq-mobile" type="tel" required placeholder="+91 98XXXXXXXX" />
                    </div>
                    <div>
                      <label class="field-label" for="inq-email">Email Address (Optional)</label>
                      <input class="input" id="inq-email" type="email" placeholder="name@company.com" />
                    </div>
                    <div>
                      <label class="field-label" for="inq-city">City <span class="req">*</span></label>
                      <input class="input" id="inq-city" required placeholder="e.g. Noida, Delhi" />
                    </div>
                    <div>
                      <label class="field-label" for="inq-area">Location / Area <span class="req">*</span></label>
                      <input class="input" id="inq-area" required placeholder="Sector, colony, or industrial phase" />
                    </div>
                    <div>
                      <label class="field-label" for="inq-count">Number of Personnel Required <span class="req">*</span></label>
                      <input class="input" id="inq-count" type="number" min="1" max="500" value="1" required />
                    </div>
                    <div>
                      <label class="field-label" for="inq-start">Required Start Date</label>
                      <input class="input" id="inq-start" type="date" />
                    </div>
                    <div class="col-span-2">
                      <label class="field-label" for="inq-duration">Duration of Service</label>
                      <select class="select" id="inq-duration">
                        <option value="Monthly / Ongoing">Monthly / Ongoing</option>
                        <option value="Annual Contract (12 Months)">Annual Contract (12 Months)</option>
                        <option value="6 Months">6 Months</option>
                        <option value="Short-Term / Event (1-15 Days)">Short-Term / Event (1-15 Days)</option>
                        <option value="One-Time Service">One-Time Service</option>
                      </select>
                    </div>
                  </div>

                  <div id="inq-dynamic-fields" class="dynamic-box hidden"></div>

                  <div style="margin-top:16px;">
                    <label class="field-label" for="inq-notes">Additional Requirements</label>
                    <textarea class="textarea" id="inq-notes" rows="3" placeholder="Share shift timings, premises size, language preferences, or special instructions"></textarea>
                  </div>

                  <div style="margin-top:20px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">
                    <span style="font-size:0.78rem;color:var(--muted);">Your details are used solely to prepare your staffing proposal.</span>
                    <button type="submit" id="inq-submit-btn" class="btn btn-navy">Submit Service Inquiry →</button>
                  </div>
                </form>
              </div>
            </div>
          </section>
        `);
      }

      if (sec.key === "services") {
        blocks.push(`
          <section class="section">
            <div class="container">
              <div class="section-head">
                <div>
                  <span class="section-kicker">Integrated Workforce Divisions</span>
                  <h2 class="section-title">Security, Housekeeping &amp; Staffing Services</h2>
                  <p class="section-desc">Tailored commercial, industrial, residential society, and household staffing managed with clear supervision.</p>
                </div>
                <a href="/services.html" class="btn btn-outline btn-sm">View All Services →</a>
              </div>

              <div class="grid-3" style="margin-bottom:28px;">
                <div class="media-card">
                  <img class="media-img" src="/images/hero-security.svg" alt="Security Personnel" />
                  <div class="media-body">
                    <span class="section-kicker">Security Services</span>
                    <h3 style="margin-top:6px;color:var(--navy);">Uniformed &amp; Licensed Security</h3>
                    <p style="margin-top:6px;font-size:0.86rem;color:var(--muted);">Residential societies, corporate offices, factories, event marshals, and statutory-compliant armed guards.</p>
                  </div>
                </div>
                <div class="media-card">
                  <img class="media-img" src="/images/service-housekeeping.jpg" alt="Housekeeping Team" />
                  <div class="media-body">
                    <span class="section-kicker">Housekeeping Services</span>
                    <h3 style="margin-top:6px;color:var(--navy);">Commercial &amp; Deep Cleaning</h3>
                    <p style="margin-top:6px;font-size:0.86rem;color:var(--muted);">Trained office cleaners, pantry staff, floor supervisors, and scheduled facility management crews.</p>
                  </div>
                </div>
                <div class="media-card">
                  <img class="media-img" src="/images/service-domestic.jpg" alt="Domestic Staffing" />
                  <div class="media-body">
                    <span class="section-kicker">Domestic Staffing</span>
                    <h3 style="margin-top:6px;color:var(--navy);">Maids, Cooks, Drivers &amp; Care</h3>
                    <p style="margin-top:6px;font-size:0.86rem;color:var(--muted);">Verified household helpers, home cooks, private drivers, babysitters, and elderly care attendants.</p>
                  </div>
                </div>
              </div>

              <div class="grid-4">
                ${services
                  .slice(0, 8)
                  .map(
                    (s) => `
                  <div class="card" style="background:#f8fafc;">
                    <span class="section-kicker" style="font-size:0.68rem;">${escapeHtml(s.category)}</span>
                    <h3 style="margin-top:6px;font-size:0.96rem;color:var(--navy);">${escapeHtml(s.title)}</h3>
                    <p style="margin-top:6px;font-size:0.8rem;color:var(--muted);">${escapeHtml(s.shortDescription)}</p>
                  </div>`
                  )
                  .join("")}
              </div>
            </div>
          </section>
        `);
      }

      if (sec.key === "articles") {
        blocks.push(`
          <section class="section section-grey">
            <div class="container">
              <div class="section-head">
                <div>
                  <span class="section-kicker">Bilingual Knowledge &amp; Updates</span>
                  <h2 class="section-title">Latest Articles &amp; Announcements</h2>
                </div>
                <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                  <div class="lang-switch" style="background:#e2e8f0;border-color:#cbd5e1;">
                    <button type="button" class="lang-btn ${getLanguage() === "en" ? "active" : ""}" data-home-art-lang="en" style="color:#1e293b;">English</button>
                    <button type="button" class="lang-btn ${getLanguage() === "hi" ? "active" : ""}" data-home-art-lang="hi" style="color:#1e293b;">हिंदी</button>
                  </div>
                  <a href="/articles.html" class="btn btn-outline btn-sm">Browse All Articles →</a>
                </div>
              </div>
              <div id="home-articles-grid">${renderArticlesCardsHtml(articles)}</div>
            </div>
          </section>
        `);
      }

      if (sec.key === "certifications") {
        blocks.push(`
          <section class="section">
            <div class="container">
              <div class="section-head">
                <div>
                  <span class="section-kicker">Verified Documentation</span>
                  <h2 class="section-title">Our Certifications &amp; Credentials</h2>
                  <p class="section-desc">Official registrations, licences, and credentials approved for public display by the administrator.</p>
                </div>
              </div>
              ${
                certificates.length === 0
                  ? `<div class="card" style="text-align:center;color:var(--muted);">Verified company certificates published by the administrator will appear here.</div>`
                  : `<div class="grid-3">${certificates
                      .map(
                        (c) => `
                    <div class="card" style="background:#f8fafc;display:flex;flex-direction:column;justify-content:space-between;">
                      <div>
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                          <span class="badge badge-navy">${escapeHtml(c.category)}</span>
                          ${c.isDemo ? `<span class="badge badge-gold">Sample Slot</span>` : ""}
                        </div>
                        <h3 style="margin-top:12px;font-size:1rem;color:var(--navy);">${escapeHtml(c.title)}</h3>
                        <p style="margin-top:6px;font-size:0.82rem;color:var(--muted);">${escapeHtml(c.description)}</p>
                      </div>
                      <div style="margin-top:14px;padding-top:10px;border-top:1px solid var(--border);">
                        <a href="${escapeHtml(c.documentUrl)}" target="_blank" rel="noopener" style="font-size:0.8rem;font-weight:700;color:var(--navy);">📄 View Credential Document ↗</a>
                      </div>
                    </div>`
                      )
                      .join("")}</div>`
              }
            </div>
          </section>
        `);
      }
    }

    blocks.push(`
      <section class="section section-grey" style="padding:40px 0;">
        <div class="container" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:18px;">
          <div>
            <h2 style="font-size:1.3rem;color:var(--navy);">Looking for Employment in Security, Housekeeping, or Domestic Roles?</h2>
            <p style="font-size:0.9rem;color:var(--muted);margin-top:4px;">Submit your job application online with your preferred working hours and documents.</p>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <a href="/careers.html#apply" class="btn btn-navy">Apply for a Job</a>
            <a href="/about.html" class="btn btn-outline">About ${escapeHtml(settings.companyName)}</a>
          </div>
        </div>
      </section>
    `);

    main.innerHTML = blocks.join("");

    // Wire up language toggle inside Articles section
    document.querySelectorAll("[data-home-art-lang]").forEach((btn) => {
      btn.addEventListener("click", () => {
        setLanguage(btn.dataset.homeArtLang);
        renderSiteChrome(settings);
      });
    });

    // Wire up Dynamic Inquiry Form
    wireInquiryForm(inquiryForm, settings);
  }

  function wireInquiryForm(inquiryForm, settings) {
    const form = document.getElementById("customer-inquiry-form");
    if (!form) return;

    const catEl = document.getElementById("inq-category");
    const srvEl = document.getElementById("inq-service");
    const customWrap = document.getElementById("inq-custom-wrap");
    const dynBox = document.getElementById("inq-dynamic-fields");
    const errEl = document.getElementById("inquiry-error");
    const okEl = document.getElementById("inquiry-success");
    const submitBtn = document.getElementById("inq-submit-btn");

    const fields = inquiryForm?.version?.fields || [];

    function populateServices() {
      const cat = catEl.value;
      const list = SERVICE_CATEGORIES_MAP[cat] || [];
      srvEl.innerHTML = list
        .map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`)
        .join("");
      syncDynamic();
    }

    function syncDynamic() {
      const srv = srvEl.value;
      const needsCustom =
        srv === "Other" ||
        srv === "Custom Workforce Requirements" ||
        srv === "Other Domestic Staff";
      customWrap.classList.toggle("hidden", !needsCustom);

      renderDynamicFields(
        dynBox,
        fields,
        dynamicAnswers,
        { serviceCategory: catEl.value, serviceRequired: srvEl.value },
        (k, v) => {
          dynamicAnswers[k] = v;
        }
      );
    }

    catEl.addEventListener("change", populateServices);
    srvEl.addEventListener("change", syncDynamic);
    populateServices();

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      errEl.classList.add("hidden");
      okEl.classList.add("hidden");
      submitBtn.disabled = true;
      submitBtn.textContent = "Submitting Request...";

      try {
        const res = await fetch("/api/inquiries", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName: document.getElementById("inq-name").value,
            mobile: document.getElementById("inq-mobile").value,
            email: document.getElementById("inq-email").value,
            city: document.getElementById("inq-city").value,
            locationArea: document.getElementById("inq-area").value,
            serviceCategory: catEl.value,
            serviceRequired: srvEl.value,
            customServiceDetail: document.getElementById("inq-custom").value,
            personnelCount: Number(document.getElementById("inq-count").value) || 1,
            requiredStartDate: document.getElementById("inq-start").value,
            serviceDuration: document.getElementById("inq-duration").value,
            additionalRequirements: document.getElementById("inq-notes").value,
            dynamicAnswers,
            formVersionId: inquiryForm?.version?.id || null,
            websiteHoneypot: document.getElementById("inq-honeypot").value,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          errEl.textContent = data.error || "Unable to submit inquiry.";
          errEl.classList.remove("hidden");
          return;
        }

        const srvName = srvEl.value;
        okEl.innerHTML = `
          <strong>Service Inquiry Received!</strong><br/>
          Your Inquiry ID: <code style="background:#fff;padding:3px 8px;border-radius:6px;font-weight:800;color:#0b1f3a;">${escapeHtml(data.inquiryCode)}</code><br/>
          <span style="display:block;margin-top:6px;">Our team has been notified regarding <strong>${escapeHtml(srvName)}</strong>.</span>
          <div style="margin-top:10px;">
            <a href="${waHref(settings.whatsapp, `Hello ${settings.companyName}, my inquiry ID is ${data.inquiryCode} for ${srvName}.`)}" target="_blank" rel="noopener" class="btn btn-sm btn-emerald">💬 Chat on WhatsApp</a>
          </div>
        `;
        okEl.classList.remove("hidden");
        form.reset();
        dynamicAnswers = {};
        populateServices();
      } catch {
        errEl.textContent = "Network error while submitting inquiry.";
        errEl.classList.remove("hidden");
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Submit Service Inquiry →";
      }
    });
  }

  init();
})();
