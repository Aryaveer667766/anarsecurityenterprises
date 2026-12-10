(async function () {
  const {
    escapeHtml,
    getLanguage,
    setLanguage,
    formatDate,
    renderMarkdownHtml,
    renderSiteChrome,
  } = window.AnarCommon;

  const listRoot = document.getElementById("articles-grid");
  const detailRoot = document.getElementById("article-detail-root");

  const bootRes = await fetch("/api/public/bootstrap");
  const { settings, articles } = await bootRes.json();
  renderSiteChrome(settings);

  function renderList() {
    if (!listRoot) return;
    const lang = getLanguage();
    const sub = document.getElementById("articles-subtitle");
    if (sub) {
      sub.textContent =
        lang === "hi"
          ? "नवीनतम सुरक्षा, हाउसकीपिंग और भर्ती अपडेट पढ़ें"
          : "Read company announcements, safety insights, and recruitment updates";
    }
    document.querySelectorAll("[data-art-lang]").forEach((b) => {
      b.classList.toggle("active", b.dataset.artLang === lang);
    });

    if (!articles.length) {
      listRoot.innerHTML = `<div class="card" style="text-align:center;color:var(--muted);">No published articles yet.</div>`;
      return;
    }

    listRoot.innerHTML = `<div class="grid-3">${articles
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
      .join("")}</div>`;
  }

  async function renderDetail() {
    if (!detailRoot) return;
    const params = new URLSearchParams(window.location.search);
    const slug = params.get("slug");
    if (!slug) {
      detailRoot.innerHTML = `<div class="card">Article not found. <a href="/articles.html">Back to articles</a></div>`;
      return;
    }
    const res = await fetch(`/api/public/articles/${encodeURIComponent(slug)}`);
    if (!res.ok) {
      detailRoot.innerHTML = `<div class="card">Article not found. <a href="/articles.html">Back to articles</a></div>`;
      return;
    }
    const { article } = await res.json();

    function paint() {
      const lang = getLanguage();
      const hasHi = Boolean(article.translations.hi);
      const tr = lang === "hi" && hasHi ? article.translations.hi : article.translations.en;
      const shareUrl = window.location.href;

      detailRoot.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-bottom:18px;">
          <a href="/articles.html" style="font-size:0.88rem;font-weight:700;color:var(--navy);">← ${lang === "hi" ? "सभी लेख देखें" : "Back to All Articles"}</a>
          <div class="lang-switch" style="background:#e2e8f0;border-color:#cbd5e1;">
            <button type="button" class="lang-btn ${lang === "en" ? "active" : ""}" data-detail-lang="en" style="color:#1e293b;">English Version</button>
            <button type="button" class="lang-btn ${lang === "hi" ? "active" : ""}" data-detail-lang="hi" ${!hasHi ? "disabled" : ""} style="color:#1e293b;">हिंदी संस्करण ${!hasHi ? "(N/A)" : ""}</button>
          </div>
        </div>
        <article class="card" style="padding:0;overflow:hidden;">
          <img src="${escapeHtml(article.featuredImageUrl || "/images/hero-security.svg")}" alt="${escapeHtml(tr.title)}" style="width:100%;height:300px;object-fit:cover;" />
          <div style="padding:28px;">
            <div style="display:flex;flex-wrap:wrap;gap:10px;font-size:0.78rem;color:var(--muted);align-items:center;">
              <span class="badge badge-navy">${escapeHtml(article.category)}</span>
              <span>📅 ${formatDate(article.publishDate)}</span>
              <span>✍️ ${escapeHtml(article.authorName)}</span>
            </div>
            <h1 style="margin-top:14px;font-size:clamp(1.5rem,3vw,2.2rem);color:var(--navy);line-height:1.2;">${escapeHtml(tr.title)}</h1>
            ${tr.summary ? `<p style="margin-top:14px;padding:14px;border-left:4px solid var(--gold);background:#f8fafc;border-radius:8px;color:#334155;">${escapeHtml(tr.summary)}</p>` : ""}
            <div class="prose" style="margin-top:24px;padding-top:20px;border-top:1px solid var(--border);">
              ${renderMarkdownHtml(tr.content)}
            </div>
            <div style="margin-top:28px;padding-top:18px;border-top:1px solid var(--border);display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
              <strong style="font-size:0.86rem;color:var(--navy);">Share this article:</strong>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <a class="btn btn-sm btn-emerald" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(tr.title + " - " + shareUrl)}">WhatsApp</a>
                <a class="btn btn-sm" style="background:#0a66c2;color:#fff;" target="_blank" rel="noopener" href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}">LinkedIn</a>
                <button type="button" class="btn btn-sm btn-outline" id="copy-art-link">Copy Link</button>
              </div>
            </div>
          </div>
        </article>
      `;

      detailRoot.querySelectorAll("[data-detail-lang]").forEach((b) => {
        b.addEventListener("click", () => {
          setLanguage(b.dataset.detailLang);
          renderSiteChrome(settings);
        });
      });
      document.getElementById("copy-art-link")?.addEventListener("click", async (e) => {
        try {
          await navigator.clipboard.writeText(window.location.href);
          e.target.textContent = "Copied!";
        } catch {
          // ignore
        }
      });
    }

    paint();
    document.addEventListener("anar:langchange", paint);
  }

  if (listRoot) {
    document.querySelectorAll("[data-art-lang]").forEach((b) => {
      b.addEventListener("click", () => {
        setLanguage(b.dataset.artLang);
        renderSiteChrome(settings);
      });
    });
    renderList();
    document.addEventListener("anar:langchange", renderList);
  }

  if (detailRoot) {
    renderDetail();
  }
})();
