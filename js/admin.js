(function (global) {
  const { escapeHtml, telHref, waHref, formatDate, formatDateTime, statusBadgeClass } =
    window.AnarCommon;

  const LEAD_STATUSES = [
    "New",
    "Contacted",
    "Follow-up Required",
    "Quotation Sent",
    "Negotiation",
    "Converted",
    "Not Interested",
    "Closed",
  ];

  const APP_STATUSES = [
    "New Application",
    "Under Review",
    "Contacted",
    "Interview Scheduled",
    "Shortlisted",
    "Selected",
    "Rejected",
    "On Hold",
  ];

  const JOB_POSITIONS = [
    "Security Guard",
    "Housekeeping Staff",
    "Maid",
    "Cook",
    "Driver",
    "Office Helper",
    "Supervisor",
    "Receptionist",
    "Caretaker",
    "Other",
  ];

  const NAV_ITEMS = [
    { id: "overview", label: "Dashboard", icon: "📊" },
    { id: "leads", label: "Leads CRM", icon: "📞" },
    { id: "applications", label: "Recruitment", icon: "💼" },
    { id: "articles", label: "Articles (EN/HI)", icon: "📰" },
    { id: "forms", label: "Form Builder", icon: "🧩" },
    { id: "staff", label: "Staff & Roles", icon: "👥" },
    { id: "certificates", label: "Certificates", icon: "🏅" },
    { id: "reports", label: "Reports & Logs", icon: "📈" },
    { id: "search", label: "Search All", icon: "🔍" },
    { id: "settings", label: "Site Settings", icon: "⚙️" },
  ];

  const ctx = {
    tab: "overview",
    data: null,
    cmsHandlers: {},
    showToast(msg) {
      const el = document.getElementById("admin-toast");
      el.textContent = "✓ " + msg;
      el.classList.remove("hidden");
      setTimeout(() => el.classList.add("hidden"), 2800);
    },
    async reload() {
      const res = await fetch("/api/admin/overview");
      if (res.status === 401 || res.status === 403) {
        window.location.href = res.status === 403 ? "/staff.html" : "/login.html";
        return false;
      }
      ctx.data = await res.json();
      document.getElementById("sidebar-company").textContent = ctx.data.settings.companyName;
      document.getElementById("sidebar-user").innerHTML = `<strong>${escapeHtml(
        ctx.data.session.fullName
      )}</strong><br/><small style="color:#94a3b8;">${escapeHtml(ctx.data.session.email)}</small>`;
      document.getElementById("topbar-user-mobile").textContent = `${ctx.data.session.fullName} (${ctx.data.session.roleSlug})`;
      renderNav();
      renderActiveTab();
      return true;
    },
    switchTab(id) {
      ctx.tab = id;
      document.getElementById("admin-sidebar").classList.remove("open-mobile");
      renderNav();
      renderActiveTab();
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
  };

  function renderNav() {
    const navEl = document.getElementById("admin-nav-list");
    navEl.innerHTML = NAV_ITEMS.map(
      (n) =>
        `<button type="button" class="admin-nav-btn ${ctx.tab === n.id ? "active" : ""}" data-nav="${
          n.id
        }"><span>${n.icon}</span><span>${escapeHtml(n.label)}</span></button>`
    ).join("");
    navEl.querySelectorAll("[data-nav]").forEach((b) => {
      b.addEventListener("click", () => ctx.switchTab(b.dataset.nav));
    });

    const bottomEl = document.getElementById("mobile-bottom-nav");
    const mobileTabs = [
      { id: "overview", label: "Home", icon: "📊" },
      { id: "leads", label: "Leads", icon: "📞" },
      { id: "applications", label: "Jobs", icon: "💼" },
      { id: "articles", label: "Articles", icon: "📰" },
    ];
    bottomEl.innerHTML =
      mobileTabs
        .map(
          (m) =>
            `<button type="button" class="mobile-bottom-btn ${
              ctx.tab === m.id ? "active" : ""
            }" data-mnav="${m.id}"><span style="font-size:1.1rem;">${m.icon}</span><span>${
              m.label
            }</span></button>`
        )
        .join("") +
      `<button type="button" class="mobile-bottom-btn" id="mobile-more-btn"><span style="font-size:1.1rem;">☰</span><span>More</span></button>`;

    bottomEl.querySelectorAll("[data-mnav]").forEach((b) => {
      b.addEventListener("click", () => ctx.switchTab(b.dataset.mnav));
    });
    document.getElementById("mobile-more-btn")?.addEventListener("click", () => {
      document.getElementById("admin-sidebar").classList.add("open-mobile");
    });

    const activeItem = NAV_ITEMS.find((n) => n.id === ctx.tab);
    document.getElementById("topbar-title").textContent = activeItem ? activeItem.label : "Admin";
  }

  function renderActiveTab() {
    const root = document.getElementById("admin-content");
    if (!ctx.data) return;

    if (ctx.tab === "overview") return renderOverview(root);
    if (ctx.tab === "leads") return renderLeads(root);
    if (ctx.tab === "applications") return renderApplications(root);
    if (ctx.cmsHandlers[ctx.tab]) return ctx.cmsHandlers[ctx.tab](root);
  }

  function renderOverview(root) {
    const { leads, applications, staff, articles, tasks, logs } = ctx.data;
    const pendingTasks = tasks.filter((t) => t.status === "pending");

    const kpis = [
      { label: "Total Inquiries", val: leads.length },
      { label: "New Inquiries", val: leads.filter((l) => l.status === "New").length },
      {
        label: "Under Discussion",
        val: leads.filter((l) =>
          ["Contacted", "Follow-up Required", "Quotation Sent", "Negotiation"].includes(l.status)
        ).length,
      },
      { label: "Converted Leads", val: leads.filter((l) => l.status === "Converted").length },
      { label: "Job Applications", val: applications.length },
      {
        label: "Pending Review",
        val: applications.filter((a) =>
          ["New Application", "Under Review", "Contacted"].includes(a.status)
        ).length,
      },
      { label: "Shortlisted", val: applications.filter((a) => a.status === "Shortlisted").length },
      { label: "Hired Candidates", val: applications.filter((a) => a.status === "Selected").length },
      { label: "Active Staff", val: staff.filter((s) => s.accountStatus === "active").length },
      { label: "Published Articles", val: articles.filter((a) => a.status === "published").length },
    ];

    root.innerHTML = `
      <div class="card" style="margin-bottom:18px;">
        <span class="section-kicker">Quick Actions</span>
        <div class="grid-3" style="margin-top:10px;gap:10px;">
          <button type="button" class="btn btn-navy" data-qtab="leads">📞 Manage Leads</button>
          <button type="button" class="btn btn-outline" data-qtab="applications">💼 Review Applicants</button>
          <button type="button" class="btn btn-outline" data-qtab="articles">📰 Write Article + HI</button>
          <button type="button" class="btn btn-outline" data-qtab="forms">🧩 Edit Forms</button>
          <button type="button" class="btn btn-outline" data-qtab="staff">👥 Add Staff</button>
          <button type="button" class="btn btn-outline" data-qtab="settings">⚙️ Company Info</button>
        </div>
      </div>

      <div class="kpi-grid" style="margin-bottom:18px;">
        ${kpis
          .map(
            (k) =>
              `<div class="kpi-card"><small style="color:var(--muted);font-size:0.75rem;">${escapeHtml(
                k.label
              )}</small><div class="kpi-val">${k.val}</div></div>`
          )
          .join("")}
      </div>

      <div class="card" style="margin-bottom:18px;">
        <h2 style="font-size:1rem;color:var(--navy);margin-bottom:10px;">🔔 Upcoming Follow-Up Reminders (${pendingTasks.length})</h2>
        ${
          pendingTasks.length === 0
            ? `<p style="font-size:0.85rem;color:var(--muted);">No pending follow-ups.</p>`
            : `<div style="display:flex;flex-direction:column;gap:10px;">${pendingTasks
                .map(
                  (t) => `
              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;background:#f8fafc;border:1px solid var(--border);border-radius:10px;padding:12px;">
                <div>
                  <strong style="font-size:0.88rem;color:var(--navy);">${escapeHtml(t.title)}</strong>
                  <div style="font-size:0.76rem;color:var(--muted);">Due: ${formatDateTime(t.dueAt)} ${
                    t.notes ? "· " + escapeHtml(t.notes) : ""
                  }</div>
                </div>
                <button type="button" class="btn btn-sm btn-emerald" data-done-task="${t.id}">✓ Done</button>
              </div>`
                )
                .join("")}</div>`
        }
      </div>

      <div class="grid-2" style="margin-bottom:18px;">
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <h2 style="font-size:1rem;color:var(--navy);">Recent Inquiries</h2>
            <button type="button" class="btn btn-sm btn-outline" data-qtab="leads">View All</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${leads
              .slice(0, 4)
              .map(
                (l) => `
              <div style="background:#f8fafc;border:1px solid var(--border);border-radius:10px;padding:12px;">
                <div style="display:flex;justify-content:space-between;gap:8px;">
                  <div><small style="font-family:monospace;color:#64748b;">${escapeHtml(
                    l.inquiryCode
                  )}</small><strong style="display:block;color:var(--navy);">${escapeHtml(
                  l.fullName
                )}</strong></div>
                  <span class="badge ${statusBadgeClass(l.status)}">${escapeHtml(l.status)}</span>
                </div>
                <p style="font-size:0.78rem;color:var(--muted);margin-top:4px;">${escapeHtml(
                  l.serviceRequired
                )} · ${l.personnelCount} staff · ${escapeHtml(l.city)}</p>
                <div style="display:flex;gap:8px;margin-top:8px;">
                  <a href="${telHref(l.mobile)}" class="btn btn-sm btn-navy">📞 Call</a>
                  <a href="${waHref(l.mobile)}" target="_blank" rel="noopener" class="btn btn-sm btn-emerald">💬 WhatsApp</a>
                </div>
              </div>`
              )
              .join("")}
          </div>
        </div>

        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <h2 style="font-size:1rem;color:var(--navy);">Recent Job Applications</h2>
            <button type="button" class="btn btn-sm btn-outline" data-qtab="applications">View All</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${applications
              .slice(0, 4)
              .map(
                (a) => `
              <div style="background:#f8fafc;border:1px solid var(--border);border-radius:10px;padding:12px;">
                <div style="display:flex;justify-content:space-between;gap:8px;">
                  <div><small style="font-family:monospace;color:#64748b;">${escapeHtml(
                    a.applicationCode
                  )}</small><strong style="display:block;color:var(--navy);">${escapeHtml(
                  a.fullName
                )}</strong></div>
                  <span class="badge ${statusBadgeClass(a.status)}">${escapeHtml(a.status)}</span>
                </div>
                <p style="font-size:0.78rem;color:var(--muted);margin-top:4px;">${escapeHtml(
                  a.positionApplyingFor
                )} · ${a.yearsOfExperience} yrs · ${escapeHtml(a.preferredShiftHours)}</p>
                <div style="display:flex;gap:8px;margin-top:8px;">
                  <a href="${telHref(a.mobile)}" class="btn btn-sm btn-navy">📞 Call</a>
                  <a href="${waHref(a.whatsapp || a.mobile)}" target="_blank" rel="noopener" class="btn btn-sm btn-emerald">💬 WhatsApp</a>
                </div>
              </div>`
              )
              .join("")}
          </div>
        </div>
      </div>

      <div class="card">
        <h2 style="font-size:1rem;color:var(--navy);margin-bottom:10px;">Recent Activity</h2>
        ${logs
          .slice(0, 8)
          .map(
            (lg) =>
              `<div style="display:flex;flex-wrap:wrap;justify-content:space-between;padding:8px 0;border-bottom:1px solid #f1f5f9;font-size:0.8rem;">
                <span><strong>${escapeHtml(lg.actorName)}</strong> — ${escapeHtml(lg.summary)}</span>
                <small style="color:#94a3b8;">${formatDateTime(lg.createdAt)}</small>
              </div>`
          )
          .join("")}
      </div>
    `;

    root.querySelectorAll("[data-qtab]").forEach((b) => {
      b.addEventListener("click", () => ctx.switchTab(b.dataset.qtab));
    });
    root.querySelectorAll("[data-done-task]").forEach((b) => {
      b.addEventListener("click", async () => {
        await fetch("/api/tasks", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ taskId: b.dataset.doneTask, status: "completed" }),
        });
        ctx.showToast("Task completed.");
        await ctx.reload();
      });
    });
  }

  let leadFilters = { q: "", status: "ALL" };

  function renderLeads(root) {
    const { leads, staff } = ctx.data;
    const staffMap = new Map(staff.map((s) => [s.id, s.fullName]));
    const filtered = leads.filter((l) => {
      if (leadFilters.status !== "ALL" && l.status !== leadFilters.status) return false;
      if (!leadFilters.q.trim()) return true;
      const q = leadFilters.q.toLowerCase();
      return [l.inquiryCode, l.fullName, l.mobile, l.city, l.locationArea, l.serviceRequired]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });

    root.innerHTML = `
      <div class="card" style="margin-bottom:16px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;">
        <input class="input" id="lead-q" style="max-width:340px;" placeholder="Search Inquiry ID, name, mobile, city..." value="${escapeHtml(leadFilters.q)}" />
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <select class="select" id="lead-status-f" style="width:auto;">
            <option value="ALL">All Statuses</option>
            ${LEAD_STATUSES.map(
              (s) =>
                `<option value="${escapeHtml(s)}" ${
                  leadFilters.status === s ? "selected" : ""
                }>${escapeHtml(s)}</option>`
            ).join("")}
          </select>
          <a href="/api/export?type=leads" class="btn btn-sm btn-navy">⬇ Export CSV</a>
        </div>
      </div>

      <div class="mobile-cards-only" style="display:flex;flex-direction:column;gap:12px;">
        ${filtered
          .map(
            (l) => `
          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;">
              <div><small style="font-family:monospace;color:#b45309;">${escapeHtml(
                l.inquiryCode
              )}</small><h3 style="color:var(--navy);">${escapeHtml(l.fullName)}</h3></div>
              <span class="badge ${statusBadgeClass(l.status)}">${escapeHtml(l.status)}</span>
            </div>
            <p style="font-size:0.8rem;color:var(--muted);margin-top:6px;">${escapeHtml(
              l.serviceRequired
            )} · ${l.personnelCount} staff · ${escapeHtml(l.locationArea)}, ${escapeHtml(l.city)}</p>
            <div style="display:flex;gap:8px;margin-top:10px;">
              <a href="${telHref(l.mobile)}" class="btn btn-sm btn-navy" style="flex:1;">📞 Call</a>
              <a href="${waHref(l.mobile)}" target="_blank" rel="noopener" class="btn btn-sm btn-emerald" style="flex:1;">💬 WhatsApp</a>
              <button type="button" class="btn btn-sm btn-outline" data-open-lead="${l.id}">Manage</button>
            </div>
          </div>`
          )
          .join("")}
      </div>

      <div class="card desktop-table-wrap" style="padding:0;overflow-x:auto;">
        <table class="data-table">
          <thead><tr><th>ID</th><th>Customer</th><th>Location</th><th>Service</th><th>Staff</th><th>Assigned</th><th>Status</th><th>Date</th></tr></thead>
          <tbody>
            ${filtered
              .map(
                (l) => `
              <tr data-open-lead="${l.id}">
                <td style="font-family:monospace;font-weight:700;">${escapeHtml(l.inquiryCode)} ${
                  l.isDemo ? `<span class="badge badge-gold">Demo</span>` : ""
                }</td>
                <td><strong>${escapeHtml(l.fullName)}</strong><br/><small style="color:var(--muted);">${escapeHtml(
                  l.mobile
                )}</small></td>
                <td>${escapeHtml(l.locationArea)}, ${escapeHtml(l.city)}</td>
                <td>${escapeHtml(l.serviceRequired)}</td>
                <td>${l.personnelCount}</td>
                <td>${escapeHtml(staffMap.get(l.assignedStaffId) || "Unassigned")}</td>
                <td><span class="badge ${statusBadgeClass(l.status)}">${escapeHtml(l.status)}</span></td>
                <td>${formatDate(l.createdAt)}</td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    `;

    document.getElementById("lead-q").addEventListener("input", (e) => {
      leadFilters.q = e.target.value;
      renderLeads(root);
    });
    document.getElementById("lead-status-f").addEventListener("change", (e) => {
      leadFilters.status = e.target.value;
      renderLeads(root);
    });
    root.querySelectorAll("[data-open-lead]").forEach((el) => {
      el.addEventListener("click", () => openLeadDrawer(el.dataset.openLead));
    });
  }

  async function openLeadDrawer(id) {
    const res = await fetch(`/api/leads/${encodeURIComponent(id)}`);
    if (!res.ok) return;
    const { lead, notes } = await res.json();
    const { staff } = ctx.data;
    const drawerRoot = document.getElementById("admin-drawer-root");

    drawerRoot.innerHTML = `
      <div class="backdrop backdrop-right">
        <div class="drawer">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:1px solid var(--border);padding-bottom:12px;">
            <div>
              <small style="font-family:monospace;color:#b45309;font-weight:700;">${escapeHtml(lead.inquiryCode)}</small>
              <h2 style="color:var(--navy);">${escapeHtml(lead.fullName)}</h2>
              <small style="color:var(--muted);">Submitted ${formatDateTime(lead.createdAt)}</small>
            </div>
            <button type="button" class="btn btn-sm btn-outline" id="close-drawer">Close</button>
          </div>

          <div class="grid-3" style="margin-top:14px;gap:8px;">
            <a href="${telHref(lead.mobile)}" class="btn btn-sm btn-navy">📞 Call</a>
            <a href="${waHref(lead.mobile, `Hello ${lead.fullName}, regarding inquiry ${lead.inquiryCode}:`)}" target="_blank" rel="noopener" class="btn btn-sm btn-emerald">💬 WhatsApp</a>
            ${
              lead.email
                ? `<a href="mailto:${escapeHtml(lead.email)}" class="btn btn-sm btn-outline">✉️ Email</a>`
                : `<span class="btn btn-sm btn-outline" style="opacity:0.5;">No Email</span>`
            }
          </div>

          <div class="card" style="background:#f8fafc;margin-top:14px;font-size:0.84rem;">
            <div class="grid-2" style="gap:10px;">
              <div><small style="color:var(--muted);display:block;">Service</small><strong>${escapeHtml(lead.serviceRequired)}</strong></div>
              <div><small style="color:var(--muted);display:block;">Personnel</small><strong>${lead.personnelCount}</strong></div>
              <div><small style="color:var(--muted);display:block;">Location</small><strong>${escapeHtml(lead.locationArea)}, ${escapeHtml(lead.city)}</strong></div>
              <div><small style="color:var(--muted);display:block;">Duration</small><strong>${escapeHtml(lead.serviceDuration || "—")}</strong></div>
            </div>
            ${
              lead.additionalRequirements
                ? `<p style="margin-top:10px;"><strong>Notes:</strong> ${escapeHtml(lead.additionalRequirements)}</p>`
                : ""
            }
            ${
              Object.keys(lead.dynamicAnswers || {}).length
                ? `<div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--border);">${Object.entries(
                    lead.dynamicAnswers
                  )
                    .map(
                      ([k, v]) =>
                        `<div><small style="color:var(--muted);">${escapeHtml(k)}:</small> <strong>${escapeHtml(
                          v
                        )}</strong></div>`
                    )
                    .join("")}</div>`
                : ""
            }
          </div>

          <div class="grid-2" style="margin-top:16px;">
            <div>
              <label class="field-label">Lead Status</label>
              <select class="select" id="drw-lead-status">
                ${LEAD_STATUSES.map(
                  (s) =>
                    `<option value="${escapeHtml(s)}" ${
                      lead.status === s ? "selected" : ""
                    }>${escapeHtml(s)}</option>`
                ).join("")}
              </select>
            </div>
            <div>
              <label class="field-label">Assign Staff</label>
              <select class="select" id="drw-lead-staff">
                <option value="">Unassigned</option>
                ${staff
                  .filter((s) => s.accountStatus === "active")
                  .map(
                    (s) =>
                      `<option value="${escapeHtml(s.id)}" ${
                        lead.assignedStaffId === s.id ? "selected" : ""
                      }>${escapeHtml(s.fullName)}</option>`
                  )
                  .join("")}
              </select>
            </div>
          </div>

          <div style="margin-top:14px;">
            <label class="field-label">Follow-up Reminder</label>
            <div style="display:flex;gap:8px;">
              <input type="datetime-local" class="input" id="drw-lead-followup" value="${
                lead.followUpDate ? escapeHtml(lead.followUpDate.slice(0, 16)) : ""
              }" />
              <button type="button" class="btn btn-sm btn-navy" id="drw-save-followup">Schedule</button>
            </div>
          </div>

          <div style="margin-top:14px;">
            <label class="field-label">Internal Note</label>
            <textarea class="textarea" rows="2" id="drw-lead-note" placeholder="Call summary or quote details..."></textarea>
            <button type="button" class="btn btn-sm btn-gold" id="drw-save-note" style="margin-top:8px;">Add Note</button>
          </div>

          <div style="margin-top:18px;border-top:1px solid var(--border);padding-top:12px;">
            <strong style="font-size:0.78rem;text-transform:uppercase;color:var(--muted);">Activity Timeline</strong>
            <div style="margin-top:8px;display:flex;flex-direction:column;gap:8px;">
              ${
                notes.length === 0
                  ? `<small style="color:var(--muted);">No notes yet.</small>`
                  : notes
                      .map(
                        (n) =>
                          `<div style="background:#f8fafc;border:1px solid var(--border);border-radius:8px;padding:9px;font-size:0.8rem;">
                            <div style="display:flex;justify-content:space-between;"><strong>${escapeHtml(
                              n.authorName
                            )}</strong><small style="color:#64748b;">${formatDateTime(n.createdAt)}</small></div>
                            <p style="margin-top:4px;">${escapeHtml(n.note)}</p>
                          </div>`
                      )
                      .join("")
              }
            </div>
          </div>

          <div style="margin-top:18px;padding-top:14px;border-top:1px solid var(--border);display:flex;gap:10px;">
            <button type="button" class="btn btn-sm btn-outline" id="drw-archive-lead">Archive</button>
            <button type="button" class="btn btn-sm btn-danger" id="drw-delete-lead">Delete Permanently</button>
          </div>
        </div>
      </div>
    `;

    const close = () => {
      drawerRoot.innerHTML = "";
    };
    document.getElementById("close-drawer").addEventListener("click", close);

    async function patchLead(payload, msg) {
      const r = await fetch(`/api/leads/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (r.ok) {
        ctx.showToast(msg);
        await ctx.reload();
        openLeadDrawer(id);
      }
    }

    document.getElementById("drw-lead-status").addEventListener("change", (e) =>
      patchLead({ status: e.target.value }, "Lead status updated.")
    );
    document.getElementById("drw-lead-staff").addEventListener("change", (e) =>
      patchLead({ assignedStaffId: e.target.value || null }, "Lead assigned.")
    );
    document.getElementById("drw-save-followup").addEventListener("click", () => {
      const v = document.getElementById("drw-lead-followup").value;
      if (v) patchLead({ followUpDate: new Date(v).toISOString() }, "Follow-up reminder scheduled.");
    });
    document.getElementById("drw-save-note").addEventListener("click", () => {
      const note = document.getElementById("drw-lead-note").value.trim();
      if (note) patchLead({ note }, "Note added.");
    });
    document.getElementById("drw-archive-lead").addEventListener("click", async () => {
      await fetch(`/api/leads/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isArchived: true }),
      });
      close();
      ctx.showToast("Lead archived.");
      ctx.reload();
    });
    document.getElementById("drw-delete-lead").addEventListener("click", async () => {
      if (!confirm(`Delete ${lead.inquiryCode} permanently?`)) return;
      await fetch(`/api/leads/${encodeURIComponent(id)}`, { method: "DELETE" });
      close();
      ctx.showToast("Lead deleted.");
      ctx.reload();
    });
  }

  let appFilters = { q: "", pos: "ALL", status: "ALL", minExp: "" };

  function renderApplications(root) {
    const { applications, staff } = ctx.data;
    const staffMap = new Map(staff.map((s) => [s.id, s.fullName]));
    const filtered = applications.filter((a) => {
      if (appFilters.pos !== "ALL" && a.positionApplyingFor !== appFilters.pos) return false;
      if (appFilters.status !== "ALL" && a.status !== appFilters.status) return false;
      if (appFilters.minExp && a.yearsOfExperience < Number(appFilters.minExp)) return false;
      if (!appFilters.q.trim()) return true;
      const q = appFilters.q.toLowerCase();
      return [a.applicationCode, a.fullName, a.mobile, a.city, a.positionApplyingFor]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });

    root.innerHTML = `
      <div class="card" style="margin-bottom:16px;">
        <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;margin-bottom:10px;">
          <input class="input" id="app-q" style="max-width:340px;" placeholder="Search candidate name, App ID, mobile, city..." value="${escapeHtml(appFilters.q)}" />
          <a href="/api/export?type=applications" class="btn btn-sm btn-navy">⬇ Export Candidates CSV</a>
        </div>
        <div class="grid-3" style="gap:10px;">
          <select class="select" id="app-pos-f">
            <option value="ALL">All Positions</option>
            ${JOB_POSITIONS.map(
              (p) => `<option value="${escapeHtml(p)}" ${appFilters.pos === p ? "selected" : ""}>${escapeHtml(p)}</option>`
            ).join("")}
          </select>
          <select class="select" id="app-stat-f">
            <option value="ALL">All Statuses</option>
            ${APP_STATUSES.map(
              (s) => `<option value="${escapeHtml(s)}" ${appFilters.status === s ? "selected" : ""}>${escapeHtml(s)}</option>`
            ).join("")}
          </select>
          <input class="input" type="number" min="0" id="app-exp-f" placeholder="Min Experience (yrs)" value="${escapeHtml(appFilters.minExp)}" />
        </div>
      </div>

      <div class="mobile-cards-only" style="display:flex;flex-direction:column;gap:12px;">
        ${filtered
          .map(
            (a) => `
          <div class="card">
            <div style="display:flex;justify-content:space-between;">
              <div><small style="font-family:monospace;color:#b45309;">${escapeHtml(a.applicationCode)}</small><h3 style="color:var(--navy);">${escapeHtml(a.fullName)}</h3></div>
              <span class="badge ${statusBadgeClass(a.status)}">${escapeHtml(a.status)}</span>
            </div>
            <p style="font-size:0.8rem;color:var(--muted);margin-top:6px;">${escapeHtml(a.positionApplyingFor)} · ${a.yearsOfExperience} yrs · Shift: <strong>${escapeHtml(a.preferredShiftHours)}</strong></p>
            <div style="display:flex;gap:8px;margin-top:10px;">
              <a href="${telHref(a.mobile)}" class="btn btn-sm btn-navy" style="flex:1;">📞 Call</a>
              <a href="${waHref(a.whatsapp || a.mobile)}" target="_blank" rel="noopener" class="btn btn-sm btn-emerald" style="flex:1;">💬 WhatsApp</a>
              <button type="button" class="btn btn-sm btn-outline" data-open-app="${a.id}">Review</button>
            </div>
          </div>`
          )
          .join("")}
      </div>

      <div class="card desktop-table-wrap" style="padding:0;overflow-x:auto;">
        <table class="data-table">
          <thead><tr><th>App ID</th><th>Candidate</th><th>Position</th><th>Location</th><th>Exp</th><th>Shift</th><th>Assigned</th><th>Status</th><th>Date</th></tr></thead>
          <tbody>
            ${filtered
              .map(
                (a) => `
              <tr data-open-app="${a.id}">
                <td style="font-family:monospace;font-weight:700;">${escapeHtml(a.applicationCode)}</td>
                <td><strong>${escapeHtml(a.fullName)}</strong><br/><small style="color:var(--muted);">${escapeHtml(a.mobile)}</small></td>
                <td>${escapeHtml(a.positionApplyingFor)}</td>
                <td>${escapeHtml(a.city)}, ${escapeHtml(a.state)}</td>
                <td>${a.yearsOfExperience} yrs</td>
                <td>${escapeHtml(a.preferredShiftHours)}</td>
                <td>${escapeHtml(staffMap.get(a.assignedStaffId) || "Unassigned")}</td>
                <td><span class="badge ${statusBadgeClass(a.status)}">${escapeHtml(a.status)}</span></td>
                <td>${formatDate(a.createdAt)}</td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    `;

    document.getElementById("app-q").addEventListener("input", (e) => {
      appFilters.q = e.target.value;
      renderApplications(root);
    });
    document.getElementById("app-pos-f").addEventListener("change", (e) => {
      appFilters.pos = e.target.value;
      renderApplications(root);
    });
    document.getElementById("app-stat-f").addEventListener("change", (e) => {
      appFilters.status = e.target.value;
      renderApplications(root);
    });
    document.getElementById("app-exp-f").addEventListener("input", (e) => {
      appFilters.minExp = e.target.value;
      renderApplications(root);
    });
    root.querySelectorAll("[data-open-app]").forEach((el) => {
      el.addEventListener("click", () => openAppDrawer(el.dataset.openApp));
    });
  }

  async function openAppDrawer(id) {
    const res = await fetch(`/api/applications/${encodeURIComponent(id)}`);
    if (!res.ok) return;
    const { application: a, documents, notes } = await res.json();
    const { staff } = ctx.data;
    const drawerRoot = document.getElementById("admin-drawer-root");

    drawerRoot.innerHTML = `
      <div class="backdrop backdrop-right">
        <div class="drawer">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:1px solid var(--border);padding-bottom:12px;">
            <div>
              <small style="font-family:monospace;color:#b45309;font-weight:700;">${escapeHtml(a.applicationCode)}</small>
              <h2 style="color:var(--navy);">${escapeHtml(a.fullName)}</h2>
              <small style="color:var(--muted);">Position: <strong>${escapeHtml(a.positionApplyingFor)}</strong></small>
            </div>
            <div style="display:flex;gap:8px;" class="no-print">
              <button type="button" class="btn btn-sm btn-outline" onclick="window.print()">🖨 Print</button>
              <button type="button" class="btn btn-sm btn-outline" id="close-app-drawer">Close</button>
            </div>
          </div>

          <div class="grid-2" style="margin-top:14px;gap:8px;" class="no-print">
            <a href="${telHref(a.mobile)}" class="btn btn-sm btn-navy">📞 Call Candidate</a>
            <a href="${waHref(a.whatsapp || a.mobile)}" target="_blank" rel="noopener" class="btn btn-sm btn-emerald">💬 WhatsApp</a>
          </div>

          <div class="card" style="background:#f8fafc;margin-top:14px;font-size:0.82rem;">
            <div class="grid-2" style="gap:10px;">
              <div><small style="color:var(--muted);display:block;">Guardian</small><strong>${escapeHtml(a.guardianName)}</strong></div>
              <div><small style="color:var(--muted);display:block;">Date of Birth</small><strong>${escapeHtml(a.dateOfBirth)}</strong></div>
              <div><small style="color:var(--muted);display:block;">Preferred Shift</small><strong>${escapeHtml(a.preferredShiftHours)}</strong></div>
              <div><small style="color:var(--muted);display:block;">Expected Salary</small><strong>${escapeHtml(a.expectedSalary || "—")}</strong></div>
              <div class="col-span-2"><small style="color:var(--muted);display:block;">Address</small><span>${escapeHtml(a.currentAddress)}, ${escapeHtml(a.city)}, ${escapeHtml(a.district)}, ${escapeHtml(a.state)} - ${escapeHtml(a.pinCode)}</span></div>
            </div>
          </div>

          <div class="card no-print" style="margin-top:14px;">
            <strong style="font-size:0.78rem;text-transform:uppercase;color:var(--navy);">🔒 Private Uploaded Documents (${documents.length})</strong>
            <div class="grid-2" style="margin-top:10px;gap:8px;">
              ${
                documents.length === 0
                  ? `<small style="color:var(--muted);">No documents uploaded.</small>`
                  : documents
                      .map(
                        (d) =>
                          `<a href="/api/applications/documents/${encodeURIComponent(
                            d.id
                          )}" target="_blank" rel="noopener" class="btn btn-sm btn-outline" style="justify-content:space-between;">
                            <span>${escapeHtml(d.docType.toUpperCase())}: ${escapeHtml(d.fileName)}</span><span>📄</span>
                          </a>`
                      )
                      .join("")
              }
            </div>
          </div>

          <div class="grid-2 no-print" style="margin-top:14px;">
            <div>
              <label class="field-label">Status</label>
              <select class="select" id="drw-app-status">
                ${APP_STATUSES.map(
                  (s) =>
                    `<option value="${escapeHtml(s)}" ${
                      a.status === s ? "selected" : ""
                    }>${escapeHtml(s)}</option>`
                ).join("")}
              </select>
            </div>
            <div>
              <label class="field-label">Assign Staff</label>
              <select class="select" id="drw-app-staff">
                <option value="">Unassigned</option>
                ${staff
                  .filter((s) => s.accountStatus === "active")
                  .map(
                    (s) =>
                      `<option value="${escapeHtml(s.id)}" ${
                        a.assignedStaffId === s.id ? "selected" : ""
                      }>${escapeHtml(s.fullName)}</option>`
                  )
                  .join("")}
              </select>
            </div>
          </div>

          <div class="no-print" style="margin-top:14px;">
            <label class="field-label">Schedule Interview</label>
            <div style="display:flex;gap:8px;">
              <input type="datetime-local" class="input" id="drw-app-int" value="${
                a.interviewAt ? escapeHtml(a.interviewAt.slice(0, 16)) : ""
              }" />
              <button type="button" class="btn btn-sm btn-navy" id="drw-save-int">Schedule</button>
            </div>
          </div>

          <div class="no-print" style="margin-top:14px;">
            <label class="field-label">Add Recruitment Note</label>
            <textarea class="textarea" rows="2" id="drw-app-note"></textarea>
            <button type="button" class="btn btn-sm btn-gold" id="drw-save-app-note" style="margin-top:8px;">Add Note</button>
          </div>

          <div style="margin-top:16px;border-top:1px solid var(--border);padding-top:12px;">
            <strong style="font-size:0.78rem;text-transform:uppercase;color:var(--muted);">Timeline</strong>
            <div style="margin-top:8px;display:flex;flex-direction:column;gap:8px;">
              ${notes
                .map(
                  (n) =>
                    `<div style="background:#f8fafc;border:1px solid var(--border);border-radius:8px;padding:9px;font-size:0.8rem;">
                      <strong>${escapeHtml(n.authorName)}</strong> · <small>${formatDateTime(n.createdAt)}</small>
                      <p style="margin-top:3px;">${escapeHtml(n.note)}</p>
                    </div>`
                )
                .join("")}
            </div>
          </div>
        </div>
      </div>
    `;

    document.getElementById("close-app-drawer").addEventListener("click", () => {
      drawerRoot.innerHTML = "";
    });

    async function patchApp(payload, msg) {
      const r = await fetch(`/api/applications/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (r.ok) {
        ctx.showToast(msg);
        await ctx.reload();
        openAppDrawer(id);
      }
    }

    document.getElementById("drw-app-status").addEventListener("change", (e) =>
      patchApp({ status: e.target.value }, "Application status updated.")
    );
    document.getElementById("drw-app-staff").addEventListener("change", (e) =>
      patchApp({ assignedStaffId: e.target.value || null }, "Application assigned.")
    );
    document.getElementById("drw-save-int").addEventListener("click", () => {
      const v = document.getElementById("drw-app-int").value;
      if (v) {
        patchApp(
          { status: "Interview Scheduled", interviewAt: new Date(v).toISOString() },
          "Interview scheduled."
        );
      }
    });
    document.getElementById("drw-save-app-note").addEventListener("click", () => {
      const note = document.getElementById("drw-app-note").value.trim();
      if (note) patchApp({ note }, "Recruitment note saved.");
    });
  }

  document.getElementById("open-sidebar-btn").addEventListener("click", () => {
    document.getElementById("admin-sidebar").classList.add("open-mobile");
  });
  document.getElementById("close-sidebar-btn").addEventListener("click", () => {
    document.getElementById("admin-sidebar").classList.remove("open-mobile");
  });
  document.getElementById("quick-search-btn").addEventListener("click", () => {
    ctx.switchTab("search");
  });
  document.getElementById("admin-logout-btn").addEventListener("click", async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login.html";
  });

  global.AnarAdminCtx = ctx;
  window.addEventListener("DOMContentLoaded", () => ctx.reload());
})(window);
