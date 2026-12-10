(function () {
  const ctx = window.AnarAdminCtx;
  const {
    escapeHtml,
    formatDateTime,
    statusBadgeClass,
    renderMarkdownHtml,
    renderDynamicFields,
  } = window.AnarCommon;

  const ARTICLE_CATEGORIES = [
    "Company News",
    "Latest Announcements",
    "Security Awareness",
    "Housekeeping Tips",
    "Recruitment Updates",
    "Company Achievements",
    "Service Updates",
    "Important Notices",
  ];

  // --------------------------------------------------------------------------
  // 1. Dynamic Form Builder
  // --------------------------------------------------------------------------
  let activeFormKey = "customer_inquiry";
  let formDrafts = null;
  let formPreview = false;

  ctx.cmsHandlers.forms = function renderForms(root) {
    if (!formDrafts) {
      formDrafts = {
        customer_inquiry: JSON.parse(JSON.stringify(ctx.data.inquiryForm.version.fields)),
        job_application: JSON.parse(JSON.stringify(ctx.data.jobForm.version.fields)),
      };
    }
    const bundle = activeFormKey === "customer_inquiry" ? ctx.data.inquiryForm : ctx.data.jobForm;
    const fields = formDrafts[activeFormKey];

    root.innerHTML = `
      <div class="card" style="margin-bottom:16px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
        <div>
          <h2 style="color:var(--navy);">Visual Dynamic Form Builder</h2>
          <small style="color:var(--muted);">Active Published Version: <strong>v${bundle.version.versionNumber}</strong> · Historical versions preserved.</small>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm ${activeFormKey === "customer_inquiry" ? "btn-navy" : "btn-outline"}" data-fkey="customer_inquiry">Customer Inquiry Form</button>
          <button type="button" class="btn btn-sm ${activeFormKey === "job_application" ? "btn-navy" : "btn-outline"}" data-fkey="job_application">Job Application Form</button>
        </div>
      </div>

      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;margin-bottom:14px;">
        <div style="display:flex;gap:8px;">
          <button type="button" class="btn btn-sm btn-outline" id="fb-add-btn">+ Add Field</button>
          <button type="button" class="btn btn-sm btn-outline" id="fb-preview-btn">${formPreview ? "Back to Editor" : "👁 Preview Form"}</button>
        </div>
        <button type="button" class="btn btn-sm btn-emerald" id="fb-publish-btn">🚀 Publish Changes Live</button>
      </div>

      <div id="fb-body"></div>

      <div class="card" style="margin-top:16px;">
        <strong style="font-size:0.78rem;text-transform:uppercase;color:var(--muted);">Form Version History</strong>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;">
          ${bundle.allVersions
            .map(
              (v) =>
                `<button type="button" class="btn btn-sm ${
                  v.id === bundle.version.id ? "btn-emerald" : "btn-outline"
                }" data-load-ver="${v.id}">v${v.versionNumber} (${v.fields.length} fields)</button>`
            )
            .join("")}
        </div>
      </div>
    `;

    const fbBody = document.getElementById("fb-body");
    if (formPreview) {
      fbBody.innerHTML = `
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
            <strong style="color:var(--navy);">Live Conditional Preview</strong>
            <select class="select" id="fb-sim-ctx" style="width:auto;">
              ${
                activeFormKey === "customer_inquiry"
                  ? `<option value="Security Services">Category: Security Services</option>
                     <option value="Housekeeping Services">Category: Housekeeping Services</option>
                     <option value="Cooks">Service: Cooks</option>
                     <option value="Drivers">Service: Drivers</option>`
                  : `<option value="Security Guard">Position: Security Guard</option>
                     <option value="Driver">Position: Driver</option>`
              }
            </select>
          </div>
          <div id="fb-preview-box" class="dynamic-box"></div>
        </div>
      `;
      const simEl = document.getElementById("fb-sim-ctx");
      const pvVals = {};
      const paintPrev = () => {
        const val = simEl.value;
        const c =
          activeFormKey === "customer_inquiry"
            ? { serviceCategory: val, serviceRequired: val }
            : { positionApplyingFor: val };
        renderDynamicFields(document.getElementById("fb-preview-box"), fields, pvVals, c, (k, v) => {
          pvVals[k] = v;
        });
      };
      simEl.addEventListener("change", paintPrev);
      paintPrev();
    } else {
      fbBody.innerHTML = `<div style="display:flex;flex-direction:column;gap:12px;">${fields
        .map(
          (f, idx) => `
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:8px;border-bottom:1px solid #f1f5f9;">
            <strong>#${idx + 1} ${escapeHtml(f.label)} <small style="color:var(--muted);">(${escapeHtml(f.key)})</small></strong>
            <div style="display:flex;gap:6px;">
              <button type="button" class="btn btn-sm btn-outline" data-fmove="${idx}:-1">↑</button>
              <button type="button" class="btn btn-sm btn-outline" data-fmove="${idx}:1">↓</button>
              <button type="button" class="btn btn-sm btn-danger" data-fdel="${idx}">🗑</button>
            </div>
          </div>
          <div class="form-grid" style="margin-top:10px;">
            <div><label class="field-label">Label</label><input class="input" data-fedit="${idx}:label" value="${escapeHtml(f.label)}" /></div>
            <div><label class="field-label">Key</label><input class="input" data-fedit="${idx}:key" value="${escapeHtml(f.key)}" /></div>
            <div><label class="field-label">Type</label>
              <select class="select" data-fedit="${idx}:type">
                ${["text", "textarea", "number", "phone", "email", "date", "select", "radio", "checkbox", "file"]
                  .map((t) => `<option value="${t}" ${f.type === t ? "selected" : ""}>${t}</option>`)
                  .join("")}
              </select>
            </div>
          </div>
          <div style="display:flex;gap:16px;margin-top:10px;font-size:0.84rem;">
            <label><input type="checkbox" data-fchk="${idx}:required" ${f.required ? "checked" : ""} /> Mandatory</label>
            <label><input type="checkbox" data-fchk="${idx}:enabled" ${f.enabled ? "checked" : ""} /> Active</label>
          </div>
          ${
            f.type === "select" || f.type === "radio"
              ? `<div style="margin-top:10px;"><label class="field-label">Options (comma-separated)</label><input class="input" data-fopts="${idx}" value="${escapeHtml((f.options || []).join(", "))}" /></div>`
              : ""
          }
          <div class="form-grid-2" style="margin-top:10px;background:#f8fafc;padding:10px;border-radius:10px;">
            <div><label class="field-label">Conditional Trigger Field</label>
              <select class="select" data-fcond-k="${idx}">
                <option value="">Always Show</option>
                ${
                  activeFormKey === "customer_inquiry"
                    ? `<option value="serviceCategory" ${f.conditionalOn?.fieldKey === "serviceCategory" ? "selected" : ""}>Service Category</option>
                       <option value="serviceRequired" ${f.conditionalOn?.fieldKey === "serviceRequired" ? "selected" : ""}>Service Required</option>`
                    : `<option value="positionApplyingFor" ${f.conditionalOn?.fieldKey === "positionApplyingFor" ? "selected" : ""}>Position Applying For</option>`
                }
              </select>
            </div>
            <div><label class="field-label">Trigger Values (comma-separated)</label>
              <input class="input" data-fcond-v="${idx}" value="${escapeHtml((f.conditionalOn?.values || []).join(", "))}" placeholder="e.g. Security Services, Cooks" />
            </div>
          </div>
        </div>`
        )
        .join("")}</div>`;

      fbBody.querySelectorAll("[data-fedit]").forEach((el) => {
        el.addEventListener("input", () => {
          const [idx, prop] = el.dataset.fedit.split(":");
          fields[idx][prop] =
            prop === "key" ? el.value.replace(/[^a-zA-Z0-9_]/g, "") : el.value;
          if (prop === "type") renderForms(root);
        });
      });
      fbBody.querySelectorAll("[data-fchk]").forEach((el) => {
        el.addEventListener("change", () => {
          const [idx, prop] = el.dataset.fchk.split(":");
          fields[idx][prop] = el.checked;
        });
      });
      fbBody.querySelectorAll("[data-fopts]").forEach((el) => {
        el.addEventListener("input", () => {
          fields[el.dataset.fopts].options = el.value.split(",").map((s) => s.trim()).filter(Boolean);
        });
      });
      fbBody.querySelectorAll("[data-fcond-k]").forEach((el) => {
        el.addEventListener("change", () => {
          const i = el.dataset.fcondK;
          fields[i].conditionalOn = el.value
            ? { fieldKey: el.value, values: fields[i].conditionalOn?.values || ["Security Services"] }
            : null;
          renderForms(root);
        });
      });
      fbBody.querySelectorAll("[data-fcond-v]").forEach((el) => {
        el.addEventListener("input", () => {
          const i = el.dataset.fcondV;
          if (fields[i].conditionalOn) {
            fields[i].conditionalOn.values = el.value.split(",").map((s) => s.trim()).filter(Boolean);
          }
        });
      });
      fbBody.querySelectorAll("[data-fmove]").forEach((b) => {
        b.addEventListener("click", () => {
          const [i, dir] = b.dataset.fmove.split(":").map(Number);
          const t = i + dir;
          if (t < 0 || t >= fields.length) return;
          const [item] = fields.splice(i, 1);
          fields.splice(t, 0, item);
          renderForms(root);
        });
      });
      fbBody.querySelectorAll("[data-fdel]").forEach((b) => {
        b.addEventListener("click", () => {
          fields.splice(Number(b.dataset.fdel), 1);
          renderForms(root);
        });
      });
    }

    root.querySelectorAll("[data-fkey]").forEach((b) => {
      b.addEventListener("click", () => {
        activeFormKey = b.dataset.fkey;
        renderForms(root);
      });
    });
    document.getElementById("fb-add-btn").addEventListener("click", () => {
      const n = fields.length + 1;
      fields.push({
        id: `fld-${Date.now().toString(36)}`,
        key: `customField${n}`,
        label: `New Field ${n}`,
        type: "text",
        required: false,
        enabled: true,
        order: n,
        options: ["Option 1", "Option 2"],
        conditionalOn: null,
      });
      renderForms(root);
    });
    document.getElementById("fb-preview-btn").addEventListener("click", () => {
      formPreview = !formPreview;
      renderForms(root);
    });
    document.getElementById("fb-publish-btn").addEventListener("click", async () => {
      const res = await fetch("/api/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ formKey: activeFormKey, fields }),
      });
      if (res.ok) {
        const d = await res.json();
        ctx.showToast(`Published v${d.version.versionNumber} live!`);
        formDrafts = null;
        ctx.reload();
      }
    });
    root.querySelectorAll("[data-load-ver]").forEach((b) => {
      b.addEventListener("click", () => {
        const ver = bundle.allVersions.find((v) => v.id === b.dataset.loadVer);
        if (ver) {
          formDrafts[activeFormKey] = JSON.parse(JSON.stringify(ver.fields));
          renderForms(root);
        }
      });
    });
  };

  // --------------------------------------------------------------------------
  // 2. Articles CMS + English-to-Hindi AI Translation
  // --------------------------------------------------------------------------
  let artState = {
    id: undefined,
    category: ARTICLE_CATEGORIES[0],
    featuredImageUrl: "/images/hero-security.svg",
    publishDate: new Date().toISOString().slice(0, 10),
    titleEn: "",
    summaryEn: "",
    contentEn: "",
    titleHi: "",
    summaryHi: "",
    contentHi: "",
    translationSource: "ai",
    previewTab: "en",
  };

  ctx.cmsHandlers.articles = function renderArticles(root) {
    const { articles } = ctx.data;
    root.innerHTML = `
      <div class="card" style="margin-bottom:18px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <div><h2 style="color:var(--navy);">${artState.id ? "Edit Bilingual Article" : "Write New Article (English → Hindi)"}</h2>
          <small style="color:var(--muted);">Write in English, generate natural Hindi, preview both tabs, and publish.</small></div>
          ${artState.id ? `<button type="button" class="btn btn-sm btn-outline" id="art-reset-btn">+ New Article</button>` : ""}
        </div>
        <div id="art-warn" class="alert alert-warn hidden"></div>
        <div id="art-err" class="alert alert-error hidden"></div>

        <div class="form-grid" style="margin-bottom:14px;">
          <div><label class="field-label">Category</label>
            <select class="select" id="art-cat">${ARTICLE_CATEGORIES.map((c) => `<option value="${escapeHtml(c)}" ${artState.category === c ? "selected" : ""}>${escapeHtml(c)}</option>`).join("")}</select>
          </div>
          <div><label class="field-label">Featured Image</label>
            <select class="select" id="art-img">
              ${[
                ["/images/hero-security.svg", "Corporate Security"],
                ["/images/service-housekeeping.jpg", "Commercial Housekeeping"],
                ["/images/service-domestic.jpg", "Domestic Staffing"],
                ["/images/about-workforce.svg", "Workforce Divisions"],
              ]
                .map(([u, l]) => `<option value="${u}" ${artState.featuredImageUrl === u ? "selected" : ""}>${l}</option>`)
                .join("")}
            </select>
          </div>
          <div><label class="field-label">Publish Date</label><input class="input" type="date" id="art-date" value="${escapeHtml(artState.publishDate)}" /></div>
        </div>

        <div style="background:#f8fafc;border:1px solid var(--border);border-radius:12px;padding:14px;margin-bottom:14px;">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">
            <strong style="font-size:0.78rem;text-transform:uppercase;color:var(--navy);">English Content</strong>
            <button type="button" class="btn btn-sm btn-navy" id="art-translate-btn">✨ Generate Hindi Translation</button>
          </div>
          <input class="input" id="art-title-en" placeholder="Article Title (English)" value="${escapeHtml(artState.titleEn)}" style="margin-bottom:10px;font-weight:700;" />
          <input class="input" id="art-sum-en" placeholder="Short summary (optional)" value="${escapeHtml(artState.summaryEn)}" style="margin-bottom:10px;" />
          <textarea class="textarea" rows="6" id="art-cont-en" placeholder="Write in English (supports ## Headings and - Bullet Lists)...">${escapeHtml(artState.contentEn)}</textarea>
        </div>

        <div style="background:var(--gold-bg);border:1px solid #fde68a;border-radius:12px;padding:14px;margin-bottom:14px;">
          <strong style="display:block;font-size:0.78rem;text-transform:uppercase;color:#92400e;margin-bottom:10px;">Hindi Translation (Editable)</strong>
          <input class="input" id="art-title-hi" placeholder="लेख का शीर्षक (हिंदी)" value="${escapeHtml(artState.titleHi)}" style="margin-bottom:10px;font-weight:700;" />
          <input class="input" id="art-sum-hi" placeholder="संक्षिप्त सारांश (हिंदी)" value="${escapeHtml(artState.summaryHi)}" style="margin-bottom:10px;" />
          <textarea class="textarea" rows="6" id="art-cont-hi" placeholder="हिंदी अनुवाद यहाँ संपादित किया जा सकता है...">${escapeHtml(artState.contentHi)}</textarea>
        </div>

        <div class="card" style="margin-bottom:14px;">
          <div style="display:flex;gap:8px;border-bottom:1px solid var(--border);padding-bottom:10px;margin-bottom:12px;">
            <button type="button" class="btn btn-sm ${artState.previewTab === "en" ? "btn-navy" : "btn-outline"}" data-art-pv="en">English Preview</button>
            <button type="button" class="btn btn-sm ${artState.previewTab === "hi" ? "btn-navy" : "btn-outline"}" data-art-pv="hi">Hindi Preview (हिंदी)</button>
          </div>
          <div id="art-pv-area" class="prose"></div>
        </div>

        <div style="display:flex;justify-content:flex-end;gap:10px;">
          <button type="button" class="btn btn-outline" id="art-draft-btn">Save Draft</button>
          <button type="button" class="btn btn-emerald" id="art-pub-btn">Publish Article</button>
        </div>
      </div>

      <div class="card">
        <h3 style="color:var(--navy);margin-bottom:12px;">All Articles (${articles.length})</h3>
        <div style="display:flex;flex-direction:column;gap:10px;">
          ${articles
            .map(
              (a) => `
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;background:#f8fafc;border:1px solid var(--border);border-radius:10px;padding:12px;">
              <div>
                <span class="badge ${statusBadgeClass(a.status)}">${escapeHtml(a.status)}</span>
                <span class="badge badge-slate">${escapeHtml(a.category)}</span>
                ${a.translations.hi ? `<span class="badge badge-gold">EN + हिंदी</span>` : ""}
                <strong style="display:block;margin-top:5px;color:var(--navy);">${escapeHtml(a.translations.en.title)}</strong>
              </div>
              <div style="display:flex;gap:8px;">
                ${a.status === "published" ? `<a href="/article.html?slug=${encodeURIComponent(a.slug)}" target="_blank" class="btn btn-sm btn-outline">View</a>` : ""}
                <button type="button" class="btn btn-sm btn-navy" data-art-edit="${a.id}">Edit</button>
                <button type="button" class="btn btn-sm btn-danger" data-art-del="${a.id}">Delete</button>
              </div>
            </div>`
            )
            .join("")}
        </div>
      </div>
    `;

    function syncPreview() {
      const pv = document.getElementById("art-pv-area");
      if (artState.previewTab === "en") {
        pv.innerHTML = `<h2>${escapeHtml(artState.titleEn || "Untitled English Article")}</h2>${renderMarkdownHtml(artState.contentEn || "")}`;
      } else {
        pv.innerHTML = `<h2>${escapeHtml(artState.titleHi || "हिंदी शीर्षक उपलब्ध नहीं")}</h2>${renderMarkdownHtml(artState.contentHi || "")}`;
      }
    }
    syncPreview();

    const bindInput = (id, key) => {
      document.getElementById(id).addEventListener("input", (e) => {
        artState[key] = e.target.value;
        syncPreview();
      });
    };
    bindInput("art-title-en", "titleEn");
    bindInput("art-sum-en", "summaryEn");
    bindInput("art-cont-en", "contentEn");
    bindInput("art-title-hi", "titleHi");
    bindInput("art-sum-hi", "summaryHi");
    bindInput("art-cont-hi", "contentHi");
    document.getElementById("art-cat").addEventListener("change", (e) => (artState.category = e.target.value));
    document.getElementById("art-img").addEventListener("change", (e) => (artState.featuredImageUrl = e.target.value));
    document.getElementById("art-date").addEventListener("change", (e) => (artState.publishDate = e.target.value));

    root.querySelectorAll("[data-art-pv]").forEach((b) => {
      b.addEventListener("click", () => {
        artState.previewTab = b.dataset.artPv;
        renderArticles(root);
      });
    });

    document.getElementById("art-reset-btn")?.addEventListener("click", () => {
      artState = {
        id: undefined,
        category: ARTICLE_CATEGORIES[0],
        featuredImageUrl: "/images/hero-security.svg",
        publishDate: new Date().toISOString().slice(0, 10),
        titleEn: "",
        summaryEn: "",
        contentEn: "",
        titleHi: "",
        summaryHi: "",
        contentHi: "",
        translationSource: "ai",
        previewTab: "en",
      };
      renderArticles(root);
    });

    document.getElementById("art-translate-btn").addEventListener("click", async () => {
      const err = document.getElementById("art-err");
      const warn = document.getElementById("art-warn");
      err.classList.add("hidden");
      warn.classList.add("hidden");
      const btn = document.getElementById("art-translate-btn");
      btn.disabled = true;
      btn.textContent = "Translating...";
      try {
        const res = await fetch("/api/articles/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            titleEn: artState.titleEn,
            summaryEn: artState.summaryEn,
            contentEn: artState.contentEn,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          err.textContent = data.error || "Translation failed. Save English draft and retry.";
          err.classList.remove("hidden");
          return;
        }
        artState.titleHi = data.titleHi;
        artState.summaryHi = data.summaryHi;
        artState.contentHi = data.contentHi;
        artState.previewTab = "hi";
        renderArticles(root);
        if (data.warning) {
          const w = document.getElementById("art-warn");
          w.textContent = data.warning;
          w.classList.remove("hidden");
        }
        ctx.showToast("Hindi translation generated!");
      } finally {
        btn.disabled = false;
        btn.textContent = "✨ Generate Hindi Translation";
      }
    });

    async function saveArt(status) {
      const res = await fetch("/api/articles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...artState, status }),
      });
      const data = await res.json();
      if (!res.ok) {
        const err = document.getElementById("art-err");
        err.textContent = data.error || "Save failed.";
        err.classList.remove("hidden");
        return;
      }
      artState.id = data.article.id;
      ctx.showToast(status === "published" ? "Article published!" : "Saved draft.");
      ctx.reload();
    }

    document.getElementById("art-draft-btn").addEventListener("click", () => saveArt("draft"));
    document.getElementById("art-pub-btn").addEventListener("click", () => saveArt("published"));

    root.querySelectorAll("[data-art-edit]").forEach((b) => {
      b.addEventListener("click", () => {
        const a = articles.find((x) => x.id === b.dataset.artEdit);
        if (!a) return;
        artState = {
          id: a.id,
          category: a.category,
          featuredImageUrl: a.featuredImageUrl,
          publishDate: a.publishDate,
          titleEn: a.translations.en.title,
          summaryEn: a.translations.en.summary,
          contentEn: a.translations.en.content,
          titleHi: a.translations.hi?.title || "",
          summaryHi: a.translations.hi?.summary || "",
          contentHi: a.translations.hi?.content || "",
          translationSource: "ai_edited",
          previewTab: "en",
        };
        renderArticles(root);
      });
    });

    root.querySelectorAll("[data-art-del]").forEach((b) => {
      b.addEventListener("click", async () => {
        if (!confirm("Delete this article permanently?")) return;
        await fetch(`/api/articles?id=${encodeURIComponent(b.dataset.artDel)}`, { method: "DELETE" });
        ctx.showToast("Article deleted.");
        ctx.reload();
      });
    });
  };

  // --------------------------------------------------------------------------
  // 3. Staff & Role Management
  // --------------------------------------------------------------------------
  ctx.cmsHandlers.staff = function renderStaff(root) {
    const { staff } = ctx.data;
    root.innerHTML = `
      <div class="card" style="margin-bottom:16px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
        <div><h2 style="color:var(--navy);">Staff Directory &amp; Role Access</h2><small style="color:var(--muted);">Create employee portal accounts, reset passwords, or deactivate access.</small></div>
        <div style="display:flex;gap:8px;">
          <a href="/api/export?type=staff" class="btn btn-sm btn-outline">⬇ Export CSV</a>
          <button type="button" class="btn btn-sm btn-navy" id="stf-open-add">+ Add Staff</button>
        </div>
      </div>

      <div class="grid-2">
        ${staff
          .map(
            (s) => `
          <div class="card">
            <div style="display:flex;justify-content:space-between;">
              <div><small style="font-family:monospace;color:#b45309;font-weight:700;">${escapeHtml(s.staffCode)}</small><h3 style="color:var(--navy);">${escapeHtml(s.fullName)}</h3><small style="color:var(--muted);">${escapeHtml(s.designation)} · ${escapeHtml(s.department)}</small></div>
              <span class="badge ${statusBadgeClass(s.accountStatus)}">${escapeHtml(s.accountStatus)}</span>
            </div>
            <p style="font-size:0.8rem;color:var(--muted);margin-top:8px;">📞 ${escapeHtml(s.phone)} · ✉️ ${escapeHtml(s.email)}</p>
            <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap;">
              <button type="button" class="btn btn-sm btn-navy" data-stf-pwd="${s.id}">Reset Password</button>
              <button type="button" class="btn btn-sm btn-outline" data-stf-toggle="${s.id}:${s.accountStatus === "active" ? "inactive" : "active"}">
                ${s.accountStatus === "active" ? "Deactivate" : "Activate"}
              </button>
            </div>
          </div>`
          )
          .join("")}
      </div>
    `;

    document.getElementById("stf-open-add").addEventListener("click", () => {
      const drw = document.getElementById("admin-drawer-root");
      drw.innerHTML = `
        <div class="backdrop">
          <div class="modal">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
              <h3 style="color:var(--navy);">Add Staff / Administrator</h3>
              <button type="button" class="btn btn-sm btn-outline" id="stf-close">Close</button>
            </div>
            <form id="stf-add-form" style="display:flex;flex-direction:column;gap:10px;">
              <input class="input" id="ns-name" required placeholder="Full Name" />
              <input class="input" id="ns-phone" required placeholder="Phone Number" />
              <input class="input" id="ns-email" type="email" required placeholder="Email Address" />
              <input class="input" id="ns-desig" required placeholder="Designation" />
              <input class="input" id="ns-dept" required placeholder="Department" value="Operations" />
              <input class="input" id="ns-date" type="date" required value="${new Date().toISOString().slice(0, 10)}" />
              <select class="select" id="ns-role">
                <option value="staff">Staff Coordinator (Restricted Portal)</option>
                <option value="admin">Operations Administrator</option>
              </select>
              <input class="input" id="ns-pass" type="password" minlength="8" placeholder="Portal Password (min 8 chars)" />
              <button type="submit" class="btn btn-navy">Create Account</button>
            </form>
          </div>
        </div>
      `;
      document.getElementById("stf-close").addEventListener("click", () => (drw.innerHTML = ""));
      document.getElementById("stf-add-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const r = await fetch("/api/staff", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName: document.getElementById("ns-name").value,
            phone: document.getElementById("ns-phone").value,
            email: document.getElementById("ns-email").value,
            designation: document.getElementById("ns-desig").value,
            department: document.getElementById("ns-dept").value,
            joiningDate: document.getElementById("ns-date").value,
            roleSlug: document.getElementById("ns-role").value,
            password: document.getElementById("ns-pass").value,
          }),
        });
        const d = await r.json();
        if (!r.ok) return alert(d.error || "Failed to add staff.");
        drw.innerHTML = "";
        ctx.showToast("Staff account created.");
        ctx.reload();
      });
    });

    root.querySelectorAll("[data-stf-toggle]").forEach((b) => {
      b.addEventListener("click", async () => {
        const [id, accountStatus] = b.dataset.stfToggle.split(":");
        await fetch("/api/staff", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, accountStatus }),
        });
        ctx.showToast(`Staff account marked ${accountStatus}.`);
        ctx.reload();
      });
    });

    root.querySelectorAll("[data-stf-pwd]").forEach((b) => {
      b.addEventListener("click", async () => {
        const pwd = prompt("Enter new password (minimum 8 characters):");
        if (!pwd || pwd.length < 8) return;
        await fetch("/api/staff", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: b.dataset.stfPwd, resetPassword: pwd }),
        });
        ctx.showToast("Staff password reset.");
      });
    });
  };

  // --------------------------------------------------------------------------
  // 4. Certificates & Credentials
  // --------------------------------------------------------------------------
  ctx.cmsHandlers.certificates = function renderCertificates(root) {
    const { certificates } = ctx.data;
    root.innerHTML = `
      <form id="cert-form" class="card" style="margin-bottom:18px;">
        <h2 style="color:var(--navy);margin-bottom:12px;">Upload Certificate or Business Credential</h2>
        <div class="form-grid-2" style="margin-bottom:12px;">
          <input class="input" id="c-title" required placeholder="Document Title (e.g. MSME Certificate)" />
          <select class="select" id="c-cat">
            <option value="Registration & Licence">Registration &amp; Licence</option>
            <option value="MSME Certificate">MSME Certificate</option>
            <option value="GST Certificate">GST Certificate</option>
            <option value="Award & Recognition">Award &amp; Recognition</option>
            <option value="Internal Document">Internal Document</option>
          </select>
          <div><label class="field-label">Issue Date (Optional)</label><input class="input" id="c-issue" type="date" /></div>
          <div><label class="field-label">Expiry Date (Optional)</label><input class="input" id="c-exp" type="date" /></div>
        </div>
        <textarea class="textarea" id="c-desc" rows="2" placeholder="Description..." style="margin-bottom:12px;"></textarea>
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
          <input type="file" id="c-file" accept=".pdf,.jpg,.jpeg,.png" />
          <label style="font-size:0.86rem;font-weight:600;"><input type="checkbox" id="c-pub" checked /> Display Publicly on Website</label>
        </div>
        <button type="submit" class="btn btn-navy" style="margin-top:12px;">Save Certificate</button>
      </form>

      <div class="grid-2">
        ${certificates
          .map(
            (c) => `
          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <small style="color:#b45309;font-weight:700;">${escapeHtml(c.category)}</small>
              <span class="badge ${c.isPublic ? "badge-emerald" : "badge-slate"}">${c.isPublic ? "Public" : "Private"}</span>
            </div>
            <h3 style="margin-top:8px;color:var(--navy);">${escapeHtml(c.title)}</h3>
            <p style="font-size:0.8rem;color:var(--muted);margin-top:6px;">${escapeHtml(c.description)}</p>
            <div style="display:flex;gap:8px;margin-top:12px;">
              <a href="${escapeHtml(c.documentUrl)}" target="_blank" rel="noopener" class="btn btn-sm btn-outline">Open</a>
              <button type="button" class="btn btn-sm btn-navy" data-ctog="${c.id}">${c.isPublic ? "Hide" : "Publish"}</button>
              <button type="button" class="btn btn-sm btn-danger" data-cdel="${c.id}">Delete</button>
            </div>
          </div>`
          )
          .join("")}
      </div>
    `;

    document.getElementById("cert-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData();
      fd.append("title", document.getElementById("c-title").value);
      fd.append("category", document.getElementById("c-cat").value);
      fd.append("description", document.getElementById("c-desc").value);
      fd.append("issueDate", document.getElementById("c-issue").value);
      fd.append("expiryDate", document.getElementById("c-exp").value);
      fd.append("isPublic", String(document.getElementById("c-pub").checked));
      const f = document.getElementById("c-file").files?.[0];
      if (f) fd.append("file", f);
      const r = await fetch("/api/certificates", { method: "POST", body: fd });
      if (r.ok) {
        ctx.showToast("Certificate saved.");
        ctx.reload();
      }
    });

    root.querySelectorAll("[data-ctog]").forEach((b) => {
      b.addEventListener("click", async () => {
        const c = certificates.find((x) => x.id === b.dataset.ctog);
        const fd = new FormData();
        fd.append("id", c.id);
        fd.append("title", c.title);
        fd.append("description", c.description);
        fd.append("category", c.category);
        fd.append("isPublic", String(!c.isPublic));
        await fetch("/api/certificates", { method: "POST", body: fd });
        ctx.showToast("Visibility updated.");
        ctx.reload();
      });
    });

    root.querySelectorAll("[data-cdel]").forEach((b) => {
      b.addEventListener("click", async () => {
        if (!confirm("Delete certificate permanently?")) return;
        await fetch(`/api/certificates?id=${encodeURIComponent(b.dataset.cdel)}`, { method: "DELETE" });
        ctx.showToast("Certificate deleted.");
        ctx.reload();
      });
    });
  };

  // --------------------------------------------------------------------------
  // 5. Reports, Charts & Full Audit Logs
  // --------------------------------------------------------------------------
  ctx.cmsHandlers.reports = function renderReports(root) {
    const { leads, applications, staff, logs } = ctx.data;
    const converted = leads.filter((l) => l.status === "Converted").length;
    const rate = leads.length ? Math.round((converted / leads.length) * 100) : 0;

    function group(arr) {
      const m = new Map();
      for (const v of arr) m.set(v, (m.get(v) || 0) + 1);
      return Array.from(m.entries()).map(([label, count]) => ({ label, count }));
    }

    function barsHtml(title, items) {
      const max = Math.max(1, ...items.map((i) => i.count));
      return `
        <div class="card">
          <h3 style="font-size:0.95rem;color:var(--navy);margin-bottom:10px;">${escapeHtml(title)}</h3>
          ${items
            .map(
              (i) => `
            <div style="margin-bottom:10px;font-size:0.8rem;">
              <div style="display:flex;justify-content:space-between;"><span>${escapeHtml(i.label)}</span><strong>${i.count}</strong></div>
              <div class="bar-track"><div class="bar-fill" style="width:${Math.max(8, Math.round((i.count / max) * 100))}%"></div></div>
            </div>`
            )
            .join("")}
        </div>
      `;
    }

    root.innerHTML = `
      <div class="card no-print" style="margin-bottom:16px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
        <div><h2 style="color:var(--navy);">Analytics Reports &amp; Audit Logs</h2><small style="color:var(--muted);">Conversion Rate: <strong>${rate}%</strong> (${converted}/${leads.length})</small></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <a href="/api/export?type=leads" class="btn btn-sm btn-outline">Leads CSV</a>
          <a href="/api/export?type=applications" class="btn btn-sm btn-outline">Candidates CSV</a>
          <button type="button" class="btn btn-sm btn-navy" onclick="window.print()">🖨 Print / PDF Report</button>
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:18px;">
        ${barsHtml("Service-Wise Inquiry Distribution", group(leads.map((l) => l.serviceCategory)))}
        ${barsHtml("Job Applications by Position", group(applications.map((a) => a.positionApplyingFor)))}
        ${barsHtml("Recruitment Pipeline Status", group(applications.map((a) => a.status)))}
        ${barsHtml(
          "Staff Workload Allocation",
          staff.map((s) => ({
            label: s.fullName,
            count:
              leads.filter((l) => l.assignedStaffId === s.id).length +
              applications.filter((a) => a.assignedStaffId === s.id).length,
          }))
        )}
      </div>

      <div class="card">
        <h3 style="color:var(--navy);margin-bottom:10px;">Security &amp; Activity Audit Log</h3>
        ${logs
          .map(
            (lg) =>
              `<div style="display:flex;flex-wrap:wrap;justify-content:space-between;padding:8px 0;border-bottom:1px solid #f1f5f9;font-size:0.8rem;">
                <span><code style="background:#f1f5f9;padding:2px 6px;border-radius:5px;">${escapeHtml(
                  lg.action
                )}</code> <strong>${escapeHtml(lg.actorName)}</strong>: ${escapeHtml(lg.summary)}</span>
                <small style="color:#94a3b8;">${formatDateTime(lg.createdAt)}</small>
              </div>`
          )
          .join("")}
      </div>
    `;
  };

  // --------------------------------------------------------------------------
  // 6. Search Everything
  // --------------------------------------------------------------------------
  ctx.cmsHandlers.search = function renderSearch(root) {
    root.innerHTML = `
      <form id="global-search-form" class="card" style="display:flex;gap:10px;margin-bottom:16px;">
        <input class="input" id="gs-input" placeholder="Search inquiries, job applications, staff, articles, or certificates..." />
        <button type="submit" class="btn btn-navy">Search</button>
      </form>
      <div id="gs-results"></div>
    `;
    document.getElementById("global-search-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const q = document.getElementById("gs-input").value.trim();
      if (!q) return;
      const r = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
      const d = await r.json();
      document.getElementById("gs-results").innerHTML = `
        <div class="grid-2">
          <div class="card"><h3>Inquiries (${d.leads.length})</h3>${d.leads.map((l) => `<p style="font-size:0.82rem;margin-top:6px;"><strong>${escapeHtml(l.inquiryCode)}</strong> ${escapeHtml(l.fullName)} — ${escapeHtml(l.serviceRequired)}</p>`).join("") || "<small>None</small>"}</div>
          <div class="card"><h3>Applications (${d.applications.length})</h3>${d.applications.map((a) => `<p style="font-size:0.82rem;margin-top:6px;"><strong>${escapeHtml(a.applicationCode)}</strong> ${escapeHtml(a.fullName)} — ${escapeHtml(a.positionApplyingFor)}</p>`).join("") || "<small>None</small>"}</div>
          <div class="card"><h3>Staff (${d.staff.length})</h3>${d.staff.map((s) => `<p style="font-size:0.82rem;margin-top:6px;"><strong>${escapeHtml(s.staffCode)}</strong> ${escapeHtml(s.fullName)}</p>`).join("") || "<small>None</small>"}</div>
          <div class="card"><h3>Articles (${d.articles.length}) &amp; Certs (${d.certificates.length})</h3>${d.articles.map((a) => `<p style="font-size:0.82rem;margin-top:6px;">📰 ${escapeHtml(a.translations.en.title)}</p>`).join("")}${d.certificates.map((c) => `<p style="font-size:0.82rem;margin-top:6px;">🏅 ${escapeHtml(c.title)}</p>`).join("")}</div>
        </div>
      `;
    });
  };

  // --------------------------------------------------------------------------
  // 7. Company Settings & Website Management
  // --------------------------------------------------------------------------
  ctx.cmsHandlers.settings = function renderSettings(root) {
    const s = JSON.parse(JSON.stringify(ctx.data.settings));
    const orderedSecs = [...s.homepageSections].sort((a, b) => a.order - b.order);

    root.innerHTML = `
      <form id="settings-form" style="display:flex;flex-direction:column;gap:16px;">
        <div class="card">
          <h2 style="color:var(--navy);margin-bottom:12px;">1. Company Contact Information</h2>
          <div class="form-grid-2">
            <div><label class="field-label">Company Name</label><input class="input" id="set-name" value="${escapeHtml(s.companyName)}" /></div>
            <div><label class="field-label">Phone Number</label><input class="input" id="set-phone" value="${escapeHtml(s.phone)}" /></div>
            <div><label class="field-label">WhatsApp Number</label><input class="input" id="set-wa" value="${escapeHtml(s.whatsapp)}" /></div>
            <div><label class="field-label">Email Address</label><input class="input" id="set-email" value="${escapeHtml(s.email)}" /></div>
            <div class="col-span-2"><label class="field-label">Office Address</label><input class="input" id="set-addr" value="${escapeHtml(s.officeAddress)}" /></div>
            <div><label class="field-label">Google Maps Link</label><input class="input" id="set-maps" value="${escapeHtml(s.googleMapsUrl)}" /></div>
            <div><label class="field-label">Business Hours</label><input class="input" id="set-hours" value="${escapeHtml(s.businessHours)}" /></div>
          </div>
        </div>

        <div class="card">
          <h2 style="color:var(--navy);margin-bottom:12px;">2. Hero Content &amp; About Us</h2>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div><label class="field-label">Hero Headline</label><input class="input" id="set-hero-h" value="${escapeHtml(s.heroHeadline)}" /></div>
            <div><label class="field-label">Hero Description</label><textarea class="textarea" id="set-hero-s" rows="2">${escapeHtml(s.heroSubheadline)}</textarea></div>
            <div><label class="field-label">About Us Introduction</label><textarea class="textarea" id="set-about-i" rows="2">${escapeHtml(s.aboutContent.introduction)}</textarea></div>
            <div class="form-grid-2">
              <div><label class="field-label">Upload New Logo</label><input type="file" accept="image/*" id="up-logo" /></div>
              <div><label class="field-label">Upload Hero Banner</label><input type="file" accept="image/*" id="up-hero" /></div>
            </div>
          </div>
        </div>

        <div class="card">
          <h2 style="color:var(--navy);margin-bottom:12px;">3. Homepage Sections (Enable / Reorder)</h2>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${orderedSecs
              .map(
                (sec, idx) => `
              <div style="display:flex;justify-content:space-between;align-items:center;background:#f8fafc;border:1px solid var(--border);border-radius:10px;padding:10px 14px;">
                <label style="font-weight:600;font-size:0.88rem;"><input type="checkbox" data-sec-chk="${sec.key}" ${sec.enabled ? "checked" : ""} /> ${escapeHtml(sec.label)}</label>
                <div style="display:flex;gap:6px;">
                  <button type="button" class="btn btn-sm btn-outline" data-sec-mv="${idx}:-1">↑</button>
                  <button type="button" class="btn btn-sm btn-outline" data-sec-mv="${idx}:1">↓</button>
                </div>
              </div>`
              )
              .join("")}
          </div>
        </div>

        <button type="submit" class="btn btn-navy">Save All Website Settings</button>
      </form>

      <div class="card" style="margin-top:18px;">
        <h2 style="color:var(--navy);margin-bottom:8px;">Data Backup &amp; Demo Management</h2>
        <p style="font-size:0.82rem;color:var(--muted);margin-bottom:12px;">JSON/CSV exports assist offline review; enable automated PostgreSQL / Supabase backups in production.</p>
        <div style="display:flex;flex-wrap:wrap;gap:10px;">
          <a href="/api/export?type=backup_json" class="btn btn-sm btn-navy">⬇ Download Full JSON Export</a>
          <button type="button" class="btn btn-sm btn-danger" id="clear-demo-btn">Clear Demo Sample Records</button>
          <button type="button" class="btn btn-sm btn-outline" id="reset-demo-btn">Restore Demo Data</button>
        </div>
      </div>
    `;

    root.querySelectorAll("[data-sec-chk]").forEach((chk) => {
      chk.addEventListener("change", () => {
        const target = s.homepageSections.find((x) => x.key === chk.dataset.secChk);
        if (target) target.enabled = chk.checked;
      });
    });

    root.querySelectorAll("[data-sec-mv]").forEach((b) => {
      b.addEventListener("click", async () => {
        const [i, dir] = b.dataset.secMv.split(":").map(Number);
        const t = i + dir;
        if (t < 0 || t >= orderedSecs.length) return;
        const [item] = orderedSecs.splice(i, 1);
        orderedSecs.splice(t, 0, item);
        s.homepageSections = orderedSecs.map((x, idx) => ({ ...x, order: idx + 1 }));
        await fetch("/api/settings", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ homepageSections: s.homepageSections }),
        });
        ctx.showToast("Section order updated.");
        ctx.reload();
      });
    });

    async function uploadAsset(target, inputEl) {
      const f = inputEl.files?.[0];
      if (!f) return;
      const fd = new FormData();
      fd.append("target", target);
      fd.append("file", f);
      const r = await fetch("/api/settings", { method: "POST", body: fd });
      if (r.ok) {
        ctx.showToast(`Uploaded ${target} image.`);
        ctx.reload();
      }
    }
    document.getElementById("up-logo").addEventListener("change", (e) => uploadAsset("logo", e.target));
    document.getElementById("up-hero").addEventListener("change", (e) => uploadAsset("hero", e.target));

    document.getElementById("settings-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      s.companyName = document.getElementById("set-name").value;
      s.phone = document.getElementById("set-phone").value;
      s.whatsapp = document.getElementById("set-wa").value;
      s.email = document.getElementById("set-email").value;
      s.officeAddress = document.getElementById("set-addr").value;
      s.googleMapsUrl = document.getElementById("set-maps").value;
      s.businessHours = document.getElementById("set-hours").value;
      s.heroHeadline = document.getElementById("set-hero-h").value;
      s.heroSubheadline = document.getElementById("set-hero-s").value;
      s.aboutContent.introduction = document.getElementById("set-about-i").value;

      const r = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(s),
      });
      if (r.ok) {
        ctx.showToast("Settings saved live!");
        ctx.reload();
      }
    });

    document.getElementById("clear-demo-btn").addEventListener("click", async () => {
      if (!confirm("Remove all sample demo records?")) return;
      await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "clear_demo" }),
      });
      ctx.showToast("Demo records cleared.");
      ctx.reload();
    });

    document.getElementById("reset-demo-btn").addEventListener("click", async () => {
      if (!confirm("Restore initial demonstration dataset?")) return;
      await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_demo" }),
      });
      ctx.showToast("Demo dataset restored.");
      ctx.reload();
    });
  };
})();
