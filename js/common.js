(function (global) {
  const LANG_KEY = "anar_preferred_language";

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getLanguage() {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      return saved === "hi" ? "hi" : "en";
    } catch {
      return "en";
    }
  }

  function setLanguage(lang) {
    try {
      localStorage.setItem(LANG_KEY, lang === "hi" ? "hi" : "en");
    } catch {
      // ignore
    }
    document.dispatchEvent(new CustomEvent("anar:langchange", { detail: { lang } }));
  }

  function telHref(phone) {
    return "tel:" + String(phone || "").replace(/[^+\d]/g, "");
  }

  function waHref(phone, text) {
    const digits = String(phone || "").replace(/\D/g, "");
    return "https://wa.me/" + digits + (text ? "?text=" + encodeURIComponent(text) : "");
  }

  function formatDate(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  }

  function formatDateTime(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function statusBadgeClass(status) {
    switch (status) {
      case "New":
      case "New Application":
        return "badge-navy";
      case "Converted":
      case "Selected":
      case "published":
      case "active":
      case "completed":
        return "badge-emerald";
      case "Quotation Sent":
      case "Interview Scheduled":
      case "Shortlisted":
      case "Negotiation":
        return "badge-gold";
      case "Follow-up Required":
      case "Under Review":
      case "Contacted":
      case "On Hold":
      case "pending":
        return "badge-amber";
      case "Rejected":
      case "Not Interested":
      case "inactive":
        return "badge-red";
      default:
        return "badge-slate";
    }
  }

  function renderMarkdownHtml(md) {
    const lines = String(md || "").split(/\r?\n/);
    let html = "";
    let inList = false;

    function inlineBold(s) {
      return escapeHtml(s).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    }

    for (const raw of lines) {
      const line = raw.trim();
      if (!line) {
        if (inList) {
          html += "</ul>";
          inList = false;
        }
        continue;
      }
      if (line.startsWith("- ") || line.startsWith("* ")) {
        if (!inList) {
          html += "<ul>";
          inList = true;
        }
        html += `<li>${inlineBold(line.slice(2).trim())}</li>`;
        continue;
      }
      if (inList) {
        html += "</ul>";
        inList = false;
      }
      if (line.startsWith("### ")) html += `<h3>${inlineBold(line.slice(4))}</h3>`;
      else if (line.startsWith("## ")) html += `<h2>${inlineBold(line.slice(3))}</h2>`;
      else if (line.startsWith("# ")) html += `<h2>${inlineBold(line.slice(2))}</h2>`;
      else html += `<p>${inlineBold(line)}</p>`;
    }
    if (inList) html += "</ul>";
    return html;
  }

  function renderDynamicFields(container, fields, values, contextValues, onChange) {
    if (!container) return;
    const visible = [...(fields || [])]
      .sort((a, b) => (a.order || 0) - (b.order || 0))
      .filter((f) => {
        if (!f.enabled) return false;
        if (!f.conditionalOn) return true;
        const current =
          contextValues[f.conditionalOn.fieldKey] ?? String(values[f.conditionalOn.fieldKey] ?? "");
        return (f.conditionalOn.values || []).includes(current);
      });

    if (visible.length === 0) {
      container.innerHTML = "";
      container.classList.add("hidden");
      return;
    }

    container.classList.remove("hidden");
    container.innerHTML = `<div class="col-span-2"><strong style="font-size:0.76rem;text-transform:uppercase;color:#92400e;">Service-Specific Details</strong></div>`;

    for (const f of visible) {
      const wrap = document.createElement("div");
      if (f.type === "textarea" || f.type === "radio") wrap.className = "col-span-2";
      const val = values[f.key] ?? "";
      const reqMark = f.required ? `<span class="req">*</span>` : "";
      const labelHtml = `<label class="field-label">${escapeHtml(f.label)} ${reqMark}</label>`;

      if (f.type === "select") {
        const opts = (f.options || [])
          .map(
            (o) =>
              `<option value="${escapeHtml(o)}" ${val === o ? "selected" : ""}>${escapeHtml(o)}</option>`
          )
          .join("");
        wrap.innerHTML = `${labelHtml}<select class="select" data-dyn="${escapeHtml(f.key)}" ${
          f.required ? "required" : ""
        }><option value="">Select an option</option>${opts}</select>`;
      } else if (f.type === "radio") {
        const pills = (f.options || [])
          .map(
            (o) =>
              `<button type="button" class="radio-pill ${val === o ? "active" : ""}" data-dyn-radio="${escapeHtml(
                f.key
              )}" data-val="${escapeHtml(o)}">${escapeHtml(o)}</button>`
          )
          .join("");
        wrap.innerHTML = `${labelHtml}<div class="radio-pills">${pills}</div>`;
      } else if (f.type === "checkbox") {
        wrap.innerHTML = `${labelHtml}<label style="display:flex;align-items:center;gap:8px;font-size:0.86rem;"><input type="checkbox" data-dyn-check="${escapeHtml(
          f.key
        )}" ${val ? "checked" : ""}/> ${escapeHtml(f.placeholder || "Yes")}</label>`;
      } else if (f.type === "textarea") {
        wrap.innerHTML = `${labelHtml}<textarea rows="3" class="textarea" data-dyn="${escapeHtml(
          f.key
        )}" placeholder="${escapeHtml(f.placeholder || "")}" ${
          f.required ? "required" : ""
        }>${escapeHtml(val)}</textarea>`;
      } else {
        const inputType =
          f.type === "phone"
            ? "tel"
            : ["number", "email", "date"].includes(f.type)
            ? f.type
            : "text";
        wrap.innerHTML = `${labelHtml}<input type="${inputType}" class="input" data-dyn="${escapeHtml(
          f.key
        )}" value="${escapeHtml(val)}" placeholder="${escapeHtml(f.placeholder || "")}" ${
          f.required ? "required" : ""
        } />`;
      }

      container.appendChild(wrap);
    }

    container.querySelectorAll("[data-dyn]").forEach((el) => {
      el.addEventListener("input", () => onChange(el.dataset.dyn, el.value));
      el.addEventListener("change", () => onChange(el.dataset.dyn, el.value));
    });
    container.querySelectorAll("[data-dyn-check]").forEach((el) => {
      el.addEventListener("change", () => onChange(el.dataset.dynCheck, el.checked));
    });
    container.querySelectorAll("[data-dyn-radio]").forEach((btn) => {
      btn.addEventListener("click", () => {
        onChange(btn.dataset.dynRadio, btn.dataset.val);
        renderDynamicFields(container, fields, values, contextValues, onChange);
      });
    });
  }

  function renderSiteChrome(settings) {
    const lang = getLanguage();
    const headerEl = document.getElementById("site-header");
    const footerEl = document.getElementById("site-footer");
    const currentPath = window.location.pathname;

    const navItems = [
      { href: "/", en: "Home", hi: "होम" },
      { href: "/about.html", en: "About Us", hi: "हमारे बारे में" },
      { href: "/services.html", en: "Our Services", hi: "हमारी सेवाएं" },
      { href: "/articles.html", en: "Our Articles", hi: "लेख और समाचार" },
      { href: "/careers.html", en: "Careers", hi: "करियर" },
      { href: "/#contact", en: "Contact Us", hi: "संपर्क करें" },
    ];

    if (headerEl) {
      headerEl.className = "site-header no-print";
      headerEl.innerHTML = `
        <div class="topbar">
          <div class="container topbar-inner">
            <div class="topbar-left">
              <a href="${telHref(settings.phone)}">📞 ${escapeHtml(settings.phone)}</a>
              <span class="hidden-sm" style="color:#94a3b8">| ${escapeHtml(settings.businessHours)}</span>
            </div>
            <div class="topbar-right">
              <div class="lang-switch" role="group" aria-label="Language">
                <button type="button" class="lang-btn ${lang === "en" ? "active" : ""}" data-set-lang="en">EN</button>
                <button type="button" class="lang-btn ${lang === "hi" ? "active" : ""}" data-set-lang="hi">हिंदी</button>
              </div>
              <a href="/login.html" style="text-decoration:underline">Portal Login</a>
            </div>
          </div>
        </div>
        <div class="container nav-row">
          <a href="/" class="brand">
            <img src="${escapeHtml(settings.logoUrl || "/images/anar-crest.svg")}" alt="${escapeHtml(settings.companyName)}" />
            <div>
              <span class="brand-title">${escapeHtml(settings.companyName)}</span>
              <span class="brand-sub">Security &amp; Workforce Solutions</span>
            </div>
          </a>
          <nav class="nav-links" aria-label="Primary navigation">
            ${navItems
              .map((n) => {
                const isAct =
                  n.href === "/" ? currentPath === "/" || currentPath === "/index.html" : currentPath === n.href;
                return `<a href="${n.href}" class="nav-link ${isAct ? "active" : ""}">${
                  lang === "hi" ? n.hi : n.en
                }</a>`;
              })
              .join("")}
          </nav>
          <div style="display:flex;align-items:center;gap:10px;">
            <a href="/careers.html#apply" class="btn btn-navy nav-cta-desktop">${
              lang === "hi" ? "नौकरी के लिए आवेदन" : "Apply for a Job"
            }</a>
            <button type="button" class="mobile-toggle" id="mobile-nav-btn" aria-label="Menu">☰</button>
          </div>
        </div>
        <div class="mobile-drawer hidden" id="mobile-nav-drawer">
          ${navItems.map((n) => `<a href="${n.href}">${lang === "hi" ? n.hi : n.en}</a>`).join("")}
          <a href="/#inquiry-form" class="btn btn-outline" style="margin-top:8px;">Request a Service</a>
          <a href="/careers.html#apply" class="btn btn-navy">Apply for a Job</a>
        </div>
      `;

      headerEl.querySelectorAll("[data-set-lang]").forEach((b) => {
        b.addEventListener("click", () => {
          setLanguage(b.dataset.setLang);
          renderSiteChrome(settings);
        });
      });

      const mobileBtn = document.getElementById("mobile-nav-btn");
      const mobileDrawer = document.getElementById("mobile-nav-drawer");
      if (mobileBtn && mobileDrawer) {
        mobileBtn.addEventListener("click", () => mobileDrawer.classList.toggle("hidden"));
      }
    }

    if (footerEl) {
      footerEl.id = "contact";
      footerEl.className = "site-footer no-print";
      footerEl.innerHTML = `
        <div class="container">
          <div class="footer-grid">
            <div>
              <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
                <img src="${escapeHtml(settings.logoUrl || "/images/anar-crest.svg")}" alt="${escapeHtml(settings.companyName)}" style="width:44px;height:44px;border-radius:10px;background:rgba(255,255,255,0.1);padding:4px;" />
                <div>
                  <h2 style="font-size:1.1rem;color:#fff;">${escapeHtml(settings.companyName)}</h2>
                  <p style="font-size:0.75rem;color:#e4c678;">Security · Housekeeping · Domestic Staffing</p>
                </div>
              </div>
              <p style="font-size:0.88rem;line-height:1.6;">${escapeHtml(settings.footerContent?.summary || "")}</p>
              <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:16px;">
                <a href="${telHref(settings.phone)}" class="btn btn-sm" style="background:rgba(255,255,255,0.12);color:#fff;">📞 Call Now</a>
                <a href="${waHref(settings.whatsapp, `Hello ${settings.companyName}, I would like to inquire about your services.`)}" target="_blank" rel="noopener" class="btn btn-sm btn-emerald">💬 WhatsApp Chat</a>
              </div>
            </div>

            <div class="grid-2" style="gap:18px;">
              <div>
                <h3 style="font-size:0.82rem;text-transform:uppercase;color:#fff;margin-bottom:12px;">Navigation</h3>
                <div style="display:flex;flex-direction:column;gap:8px;font-size:0.86rem;">
                  <a href="/about.html">About ANAR</a>
                  <a href="/services.html">Our Services</a>
                  <a href="/careers.html">Careers</a>
                  <a href="/articles.html">Latest Articles</a>
                  <a href="/login.html">Admin / Staff Login</a>
                </div>
              </div>
              <div>
                <h3 style="font-size:0.82rem;text-transform:uppercase;color:#fff;margin-bottom:12px;">Policies</h3>
                <div style="display:flex;flex-direction:column;gap:8px;font-size:0.86rem;">
                  <button type="button" id="open-privacy-btn" style="background:none;border:0;color:inherit;text-align:left;cursor:pointer;padding:0;font:inherit;">Privacy Policy</button>
                  <button type="button" id="open-terms-btn" style="background:none;border:0;color:inherit;text-align:left;cursor:pointer;padding:0;font:inherit;">Terms &amp; Conditions</button>
                  ${settings.socialLinks?.linkedin ? `<a href="${escapeHtml(settings.socialLinks.linkedin)}" target="_blank" rel="noopener">LinkedIn ↗</a>` : ""}
                  ${settings.socialLinks?.facebook ? `<a href="${escapeHtml(settings.socialLinks.facebook)}" target="_blank" rel="noopener">Facebook ↗</a>` : ""}
                </div>
              </div>
            </div>

            <div class="footer-box">
              <h3 style="font-size:0.82rem;text-transform:uppercase;color:#e4c678;margin-bottom:12px;">Contact Office</h3>
              <div style="display:flex;flex-direction:column;gap:9px;font-size:0.85rem;">
                <a href="${telHref(settings.phone)}">📞 ${escapeHtml(settings.phone)}</a>
                <a href="mailto:${escapeHtml(settings.email)}">✉️ ${escapeHtml(settings.email)}</a>
                <div>📍 ${escapeHtml(settings.officeAddress)}
                  ${settings.googleMapsUrl ? `<div style="margin-top:4px;"><a href="${escapeHtml(settings.googleMapsUrl)}" target="_blank" rel="noopener" style="color:#e4c678;font-size:0.78rem;font-weight:600;">Open in Google Maps ↗</a></div>` : ""}
                </div>
                <div>🕒 ${escapeHtml(settings.businessHours)}</div>
              </div>
            </div>
          </div>

          <div class="footer-bottom">
            <span>&copy; ${new Date().getFullYear()} ${escapeHtml(settings.companyName)}. All rights reserved.</span>
            <span>Corporate Security · Commercial Housekeeping · Verified Domestic Staffing</span>
          </div>
        </div>
        <div class="backdrop hidden" id="legal-modal">
          <div class="modal">
            <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--border);padding-bottom:10px;">
              <h3 id="legal-title" style="color:var(--navy);">Policy</h3>
              <button type="button" id="close-legal-btn" class="btn btn-sm btn-outline">Close</button>
            </div>
            <p id="legal-body" style="margin-top:14px;font-size:0.9rem;color:var(--muted);white-space:pre-line;"></p>
          </div>
        </div>
      `;

      const modal = document.getElementById("legal-modal");
      const titleEl = document.getElementById("legal-title");
      const bodyEl = document.getElementById("legal-body");
      document.getElementById("open-privacy-btn")?.addEventListener("click", () => {
        titleEl.textContent = "Privacy Policy";
        bodyEl.textContent = settings.footerContent?.privacyPolicy || "";
        modal.classList.remove("hidden");
      });
      document.getElementById("open-terms-btn")?.addEventListener("click", () => {
        titleEl.textContent = "Terms & Conditions";
        bodyEl.textContent = settings.footerContent?.termsConditions || "";
        modal.classList.remove("hidden");
      });
      document.getElementById("close-legal-btn")?.addEventListener("click", () => {
        modal.classList.add("hidden");
      });
    }
  }

  global.AnarCommon = {
    escapeHtml,
    getLanguage,
    setLanguage,
    telHref,
    waHref,
    formatDate,
    formatDateTime,
    statusBadgeClass,
    renderMarkdownHtml,
    renderDynamicFields,
    renderSiteChrome,
  };
})(window);
