(async function () {
  const { escapeHtml, renderDynamicFields, renderSiteChrome } = window.AnarCommon;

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

  const SHIFT_OPTIONS = [
    "2 Hours",
    "4 Hours",
    "6 Hours",
    "8 Hours",
    "10 Hours",
    "12 Hours",
    "14 Hours",
    "16 Hours",
    "18 Hours",
    "20 Hours",
    "22 Hours",
    "24 Hours",
    "Full-Time Employment",
  ];

  let selectedShift = "8 Hours";
  let dynamicAnswers = {};
  const selectedFiles = {};

  const res = await fetch("/api/public/bootstrap");
  const { settings, jobForm } = await res.json();
  renderSiteChrome(settings);

  const posEl = document.getElementById("app-pos");
  posEl.innerHTML = JOB_POSITIONS.map(
    (p) => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`
  ).join("");

  const shiftGrid = document.getElementById("shift-grid");
  function renderShifts() {
    shiftGrid.innerHTML = SHIFT_OPTIONS.map((opt) => {
      const active = selectedShift === opt ? "active" : "";
      const wide = opt === "Full-Time Employment" ? "wide" : "";
      return `<button type="button" class="shift-option ${active} ${wide}" data-shift="${escapeHtml(
        opt
      )}">${escapeHtml(opt)}</button>`;
    }).join("");

    shiftGrid.querySelectorAll("[data-shift]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedShift = btn.dataset.shift;
        renderShifts();
      });
    });
  }
  renderShifts();

  const dynBox = document.getElementById("app-dynamic-fields");
  const dynFields = jobForm?.version?.fields || [];
  function syncDynamic() {
    renderDynamicFields(
      dynBox,
      dynFields,
      dynamicAnswers,
      { positionApplyingFor: posEl.value },
      (k, v) => {
        dynamicAnswers[k] = v;
      }
    );
  }
  posEl.addEventListener("change", syncDynamic);
  syncDynamic();

  const uploadConfig = settings.documentUploadConfig;
  document.getElementById(
    "upload-rules-note"
  ).textContent = `Allowed formats: PDF, JPG, PNG · Maximum ${uploadConfig.maxFileSizeMb} MB per file.`;

  const docGrid = document.getElementById("doc-upload-grid");
  function renderUploadCards() {
    const docTypes = ["photo", "resume", "education", "experience", "identity", "other"];
    docGrid.innerHTML = docTypes
      .map((docType) => {
        const cfg = uploadConfig.requirements[docType];
        if (!cfg || !cfg.enabled) return "";
        const file = selectedFiles[docType];
        return `
          <div class="card" style="background:#f8fafc;">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
              <strong style="font-size:0.86rem;">${escapeHtml(cfg.label)} ${
          cfg.required ? `<span class="req">*</span>` : ""
        }</strong>
              <span class="badge ${file ? "badge-emerald" : "badge-slate"}">${
          file ? "✓ Ready" : cfg.required ? "Required" : "Optional"
        }</span>
            </div>
            <div style="margin-top:12px;">
              ${
                file
                  ? `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;background:#fff;border:1px solid #a7f3d0;border-radius:8px;padding:8px 10px;font-size:0.78rem;">
                      <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(
                        file.name
                      )} (${Math.max(1, Math.round(file.size / 1024))} KB)</span>
                      <button type="button" class="btn btn-sm btn-danger" data-clear-doc="${docType}">Remove</button>
                    </div>`
                  : `<label class="btn btn-outline btn-sm" style="width:100%;border-style:dashed;">
                      ⬆ Choose PDF / JPG / PNG
                      <input type="file" accept=".pdf,.jpg,.jpeg,.png" data-doc-input="${docType}" class="hidden" />
                    </label>`
              }
            </div>
          </div>
        `;
      })
      .join("");

    docGrid.querySelectorAll("[data-doc-input]").forEach((inp) => {
      inp.addEventListener("change", () => {
        const file = inp.files?.[0];
        if (!file) return;
        const errEl = document.getElementById("app-error");
        errEl.classList.add("hidden");
        const maxBytes = (uploadConfig.maxFileSizeMb || 5) * 1024 * 1024;
        if (!uploadConfig.allowedMimeTypes.includes(file.type)) {
          errEl.textContent = `"${file.name}" is not a supported format (PDF, JPG, PNG only).`;
          errEl.classList.remove("hidden");
          return;
        }
        if (file.size > maxBytes) {
          errEl.textContent = `"${file.name}" exceeds the ${uploadConfig.maxFileSizeMb} MB limit.`;
          errEl.classList.remove("hidden");
          return;
        }
        selectedFiles[inp.dataset.docInput] = file;
        renderUploadCards();
      });
    });

    docGrid.querySelectorAll("[data-clear-doc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        delete selectedFiles[btn.dataset.clearDoc];
        renderUploadCards();
      });
    });
  }
  renderUploadCards();

  const form = document.getElementById("job-application-form");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("app-error");
    const okEl = document.getElementById("app-success");
    const submitBtn = document.getElementById("app-submit-btn");
    errEl.classList.add("hidden");
    okEl.classList.add("hidden");
    submitBtn.disabled = true;
    submitBtn.textContent = "Submitting Application...";

    try {
      const fd = new FormData();
      fd.append(
        "payload",
        JSON.stringify({
          fullName: document.getElementById("app-name").value,
          guardianName: document.getElementById("app-guardian").value,
          dateOfBirth: document.getElementById("app-dob").value,
          gender: document.getElementById("app-gender").value,
          mobile: document.getElementById("app-mobile").value,
          whatsapp: document.getElementById("app-wa").value,
          email: document.getElementById("app-email").value,
          currentAddress: document.getElementById("app-address").value,
          city: document.getElementById("app-city").value,
          district: document.getElementById("app-district").value,
          state: document.getElementById("app-state").value,
          pinCode: document.getElementById("app-pin").value,
          positionApplyingFor: posEl.value,
          preferredWorkLocation: document.getElementById("app-workloc").value,
          previousExperience: document.getElementById("app-prev").value,
          yearsOfExperience: Number(document.getElementById("app-years").value) || 0,
          expectedSalary: document.getElementById("app-salary").value,
          availabilityDate: document.getElementById("app-avail").value,
          preferredEmploymentType: document.getElementById("app-emptype").value,
          preferredShiftHours: selectedShift,
          dynamicAnswers,
          formVersionId: jobForm?.version?.id || null,
          websiteHoneypot: document.getElementById("app-honeypot").value,
        })
      );

      for (const [docType, file] of Object.entries(selectedFiles)) {
        if (file) fd.append(`file_${docType}`, file);
      }

      const postRes = await fetch("/api/applications", { method: "POST", body: fd });
      const data = await postRes.json();
      if (!postRes.ok) {
        errEl.textContent = data.error || "Unable to submit application.";
        errEl.classList.remove("hidden");
        window.scrollTo({ top: errEl.offsetTop - 90, behavior: "smooth" });
        return;
      }

      okEl.innerHTML = `
        <strong>Job Application Submitted Successfully!</strong><br/>
        Your Application ID: <code style="background:#fff;padding:3px 9px;border-radius:6px;font-weight:800;color:#0b1f3a;">${escapeHtml(
          data.applicationCode
        )}</code><br/>
        <span style="display:block;margin-top:6px;">Our recruitment team has received your application and private documents.</span>
      `;
      okEl.classList.remove("hidden");
      form.reset();
      for (const k of Object.keys(selectedFiles)) delete selectedFiles[k];
      dynamicAnswers = {};
      renderUploadCards();
      syncDynamic();
      window.scrollTo({ top: okEl.offsetTop - 90, behavior: "smooth" });
    } catch {
      errEl.textContent = "Network error while submitting application.";
      errEl.classList.remove("hidden");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Submit Job Application →";
    }
  });
})();
