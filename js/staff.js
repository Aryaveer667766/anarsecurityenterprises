(async function () {
  const { escapeHtml, telHref, waHref, formatDateTime, statusBadgeClass } = window.AnarCommon;

  const STAFF_LEAD_STATUSES = [
    "Contacted",
    "Follow-up Required",
    "Quotation Sent",
    "Negotiation",
    "Converted",
    "Not Interested",
  ];
  const STAFF_APP_STATUSES = [
    "Under Review",
    "Contacted",
    "Interview Scheduled",
    "Shortlisted",
    "On Hold",
  ];

  let activeTab = "leads";
  let state = null;

  function toast(msg) {
    const el = document.getElementById("staff-toast");
    el.textContent = "✓ " + msg;
    el.classList.remove("hidden");
    setTimeout(() => el.classList.add("hidden"), 2500);
  }

  async function load() {
    const res = await fetch("/api/staff/overview");
    if (res.status === 401) {
      window.location.href = "/login.html";
      return;
    }
    state = await res.json();
    document.getElementById("staff-subtitle").textContent = `${state.session.fullName} · ${
      state.profile?.designation || "Staff Coordinator"
    }`;
    renderTabs();
    renderMain();
  }

  function renderTabs() {
    const pendingTasks = state.tasks.filter((t) => t.status === "pending").length;
    const tabs = [
      { id: "leads", label: `My Leads (${state.leads.length})` },
      { id: "applications", label: `My Applications (${state.applications.length})` },
      { id: "tasks", label: `Follow-up Tasks (${pendingTasks})` },
      { id: "profile", label: "My Profile" },
    ];
    const bar = document.getElementById("staff-tabs");
    bar.innerHTML = tabs
      .map(
        (t) =>
          `<button type="button" class="btn btn-sm ${
            activeTab === t.id ? "btn-gold" : ""
          }" style="${activeTab === t.id ? "" : "background:rgba(255,255,255,0.08);color:#e2e8f0;"}" data-stab="${
            t.id
          }">${escapeHtml(t.label)}</button>`
      )
      .join("");
    bar.querySelectorAll("[data-stab]").forEach((b) => {
      b.addEventListener("click", () => {
        activeTab = b.dataset.stab;
        renderTabs();
        renderMain();
      });
    });
  }

  function renderMain() {
    const main = document.getElementById("staff-main");

    if (activeTab === "leads") {
      if (!state.leads.length) {
        main.innerHTML = `<div class="card" style="text-align:center;color:var(--muted);">No customer inquiries assigned to you yet.</div>`;
        return;
      }
      main.innerHTML = `<div style="display:flex;flex-direction:column;gap:14px;">${state.leads
        .map(
          (l) => `
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
            <div>
              <span style="font-family:monospace;font-size:0.75rem;color:#b45309;font-weight:700;">${escapeHtml(l.inquiryCode)}</span>
              <h2 style="font-size:1.1rem;color:var(--navy);">${escapeHtml(l.fullName)}</h2>
              <p style="font-size:0.82rem;color:var(--muted);">${escapeHtml(l.serviceRequired)} (${l.personnelCount}) · ${escapeHtml(l.locationArea)}, ${escapeHtml(l.city)}</p>
            </div>
            <span class="badge ${statusBadgeClass(l.status)}">${escapeHtml(l.status)}</span>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;">
            <a href="${telHref(l.mobile)}" class="btn btn-sm btn-navy">📞 Call</a>
            <a href="${waHref(l.mobile)}" target="_blank" rel="noopener" class="btn btn-sm btn-emerald">💬 WhatsApp</a>
            <select class="select" style="width:auto;padding:6px 10px;font-size:0.8rem;" data-slead-status="${l.id}">
              <option value="${escapeHtml(l.status)}">${escapeHtml(l.status)}</option>
              ${STAFF_LEAD_STATUSES.filter((s) => s !== l.status)
                .map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`)
                .join("")}
            </select>
          </div>
          <div style="display:flex;gap:8px;margin-top:10px;">
            <input class="input" style="font-size:0.82rem;" placeholder="Add follow-up note..." id="lnote-${l.id}" />
            <button type="button" class="btn btn-sm btn-gold" data-slead-note="${l.id}">Save Note</button>
          </div>
        </div>`
        )
        .join("")}</div>`;

      main.querySelectorAll("[data-slead-status]").forEach((sel) => {
        sel.addEventListener("change", async () => {
          const r = await fetch(`/api/leads/${sel.dataset.sleadStatus}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: sel.value }),
          });
          if (r.ok) {
            const d = await r.json();
            state.leads = state.leads.map((x) => (x.id === d.lead.id ? d.lead : x));
            toast("Lead status updated.");
            renderMain();
          }
        });
      });

      main.querySelectorAll("[data-slead-note]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const id = btn.dataset.sleadNote;
          const note = document.getElementById(`lnote-${id}`).value.trim();
          if (!note) return;
          const r = await fetch(`/api/leads/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ note }),
          });
          if (r.ok) {
            document.getElementById(`lnote-${id}`).value = "";
            toast("Follow-up note saved.");
          }
        });
      });
    }

    if (activeTab === "applications") {
      if (!state.applications.length) {
        main.innerHTML = `<div class="card" style="text-align:center;color:var(--muted);">No job applications assigned to you yet.</div>`;
        return;
      }
      main.innerHTML = `<div style="display:flex;flex-direction:column;gap:14px;">${state.applications
        .map(
          (a) => `
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
            <div>
              <span style="font-family:monospace;font-size:0.75rem;color:#b45309;font-weight:700;">${escapeHtml(a.applicationCode)}</span>
              <h2 style="font-size:1.1rem;color:var(--navy);">${escapeHtml(a.fullName)}</h2>
              <p style="font-size:0.82rem;color:var(--muted);">${escapeHtml(a.positionApplyingFor)} · ${a.yearsOfExperience} yrs · Shift: ${escapeHtml(a.preferredShiftHours)}</p>
            </div>
            <span class="badge ${statusBadgeClass(a.status)}">${escapeHtml(a.status)}</span>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;">
            <a href="${telHref(a.mobile)}" class="btn btn-sm btn-navy">📞 Call</a>
            <a href="${waHref(a.whatsapp || a.mobile)}" target="_blank" rel="noopener" class="btn btn-sm btn-emerald">💬 WhatsApp</a>
            <select class="select" style="width:auto;padding:6px 10px;font-size:0.8rem;" data-sapp-status="${a.id}">
              <option value="${escapeHtml(a.status)}">${escapeHtml(a.status)}</option>
              ${STAFF_APP_STATUSES.filter((s) => s !== a.status)
                .map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`)
                .join("")}
            </select>
          </div>
          <div style="display:flex;gap:8px;margin-top:10px;">
            <input class="input" style="font-size:0.82rem;" placeholder="Add screening note..." id="anote-${a.id}" />
            <button type="button" class="btn btn-sm btn-gold" data-sapp-note="${a.id}">Save Note</button>
          </div>
        </div>`
        )
        .join("")}</div>`;

      main.querySelectorAll("[data-sapp-status]").forEach((sel) => {
        sel.addEventListener("change", async () => {
          const r = await fetch(`/api/applications/${sel.dataset.sappStatus}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: sel.value }),
          });
          if (r.ok) {
            const d = await r.json();
            state.applications = state.applications.map((x) =>
              x.id === d.application.id ? d.application : x
            );
            toast("Application status updated.");
            renderMain();
          }
        });
      });

      main.querySelectorAll("[data-sapp-note]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const id = btn.dataset.sappNote;
          const note = document.getElementById(`anote-${id}`).value.trim();
          if (!note) return;
          const r = await fetch(`/api/applications/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ note }),
          });
          if (r.ok) {
            document.getElementById(`anote-${id}`).value = "";
            toast("Screening note saved.");
          }
        });
      });
    }

    if (activeTab === "tasks") {
      if (!state.tasks.length) {
        main.innerHTML = `<div class="card" style="text-align:center;color:var(--muted);">No follow-up tasks assigned.</div>`;
        return;
      }
      main.innerHTML = `<div style="display:flex;flex-direction:column;gap:10px;">${state.tasks
        .map(
          (t) => `
        <div class="card" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
          <div>
            <span class="badge ${statusBadgeClass(t.status)}">${escapeHtml(t.status)}</span>
            <strong style="display:block;margin-top:4px;color:var(--navy);">${escapeHtml(t.title)}</strong>
            <small style="color:var(--muted);">Due: ${formatDateTime(t.dueAt)} ${t.notes ? "· " + escapeHtml(t.notes) : ""}</small>
          </div>
          <button type="button" class="btn btn-sm ${t.status === "completed" ? "btn-outline" : "btn-emerald"}" data-stask="${t.id}" data-next="${t.status === "completed" ? "pending" : "completed"}">
            ${t.status === "completed" ? "Reopen" : "Mark Completed"}
          </button>
        </div>`
        )
        .join("")}</div>`;

      main.querySelectorAll("[data-stask]").forEach((b) => {
        b.addEventListener("click", async () => {
          const r = await fetch("/api/tasks", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ taskId: b.dataset.stask, status: b.dataset.next }),
          });
          if (r.ok) {
            const d = await r.json();
            state.tasks = state.tasks.map((x) => (x.id === d.task.id ? d.task : x));
            toast("Task updated.");
            renderTabs();
            renderMain();
          }
        });
      });
    }

    if (activeTab === "profile") {
      const p = state.profile;
      main.innerHTML = `
        <div class="card">
          <h2 style="color:var(--navy);margin-bottom:14px;">My Staff Profile</h2>
          <div class="grid-2" style="font-size:0.88rem;">
            <div><small style="color:var(--muted);display:block;">Full Name</small><strong>${escapeHtml(state.session.fullName)}</strong></div>
            <div><small style="color:var(--muted);display:block;">Email</small><strong>${escapeHtml(state.session.email)}</strong></div>
            ${
              p
                ? `<div><small style="color:var(--muted);display:block;">Staff ID</small><strong>${escapeHtml(p.staffCode)}</strong></div>
                   <div><small style="color:var(--muted);display:block;">Designation</small><strong>${escapeHtml(p.designation)} (${escapeHtml(p.department)})</strong></div>`
                : ""
            }
          </div>
          <div class="alert alert-warn" style="margin-top:16px;margin-bottom:0;font-size:0.82rem;">
            Your portal is restricted strictly to leads, applications, and follow-up tasks assigned to your account.
          </div>
        </div>
      `;
    }
  }

  document.getElementById("staff-logout-btn").addEventListener("click", async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login.html";
  });

  load();
})();
