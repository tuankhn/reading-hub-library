// ============================================================================
// Reading Hub — Application Controller, Router, Search & Progress Tracker
// ============================================================================

(function () {
  const HUB = window.HUB;
  const STORE_KEY = "reading-hub.v2";

  // SVG Icons (1.75px consistent stroke, no emoji icons)
  const ICONS = {
    chevron: `<svg class="sb-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>`,
    check: `<svg class="sb-read-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>`,
    checkInline: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>`,
    circle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/></svg>`,
    bookmark: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`,
    arrowRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="13 6 19 12 13 18"/></svg>`
  };

  // ---- Normalize Collections & Chapters ----
  const COLLECTION_MAP = Object.create(null);
  const CHAPTER_MAP = Object.create(null);
  const ALL_CHAPTERS = [];

  HUB.collections.forEach((col) => {
    COLLECTION_MAP[col.id] = col;
    let seq = 0;
    col._chapters = [];
    col.groups.forEach((group, gi) => {
      group.chapters.forEach((ch) => {
        const num = col.numbered && !group.unnumbered ? ++seq : null;
        const entry = {
          spaceId: col.space,
          collectionId: col.id,
          collectionTitle: col.title,
          shelf: col.shelf || null,
          groupId: group.id,
          groupTitle: group.title,
          groupIndex: gi,
          id: ch.id,
          title: ch.title,
          num,
          html: ch.html || "",
          indexInCol: col._chapters.length
        };
        col._chapters.push(entry);
        CHAPTER_MAP[ch.id] = entry;
        ALL_CHAPTERS.push(entry);
      });
    });
  });

  // ---- Persistent Reading State ----
  const store = { read: {}, last: null };
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
    if (raw && typeof raw === "object") {
      if (raw.read && typeof raw.read === "object") store.read = raw.read;
      if (raw.last && typeof raw.last === "object") store.last = raw.last;
    }
  } catch {}

  function saveStore() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(store));
    } catch {}
  }

  function isRead(chId) {
    return Boolean(store.read[chId]);
  }

  function setRead(chId, val) {
    if (!CHAPTER_MAP[chId]) return;
    if (val) store.read[chId] = 1;
    else delete store.read[chId];
    saveStore();
    syncReadStateUI();
  }

  function collectionProgress(col) {
    const total = col._chapters.length;
    const done = col._chapters.filter((c) => isRead(c.id)).length;
    return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
  }

  function spaceProgress(spaceId) {
    const cols = HUB.collections.filter((c) => c.space === spaceId);
    let done = 0;
    let total = 0;
    cols.forEach((c) => {
      const p = collectionProgress(c);
      done += p.done;
      total += p.total;
    });
    return { cols: cols.length, done, total };
  }

  function bestEntryChapter(col) {
    if (store.last && store.last.ch && CHAPTER_MAP[store.last.ch]?.collectionId === col.id) {
      return CHAPTER_MAP[store.last.ch];
    }
    return col._chapters.find((c) => !isRead(c.id)) || col._chapters[0];
  }

  function chapterHref(ch) {
    return `#read/${encodeURIComponent(ch.collectionId)}/${encodeURIComponent(ch.id)}`;
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // ---- DOM References ----
  const progressEl = document.getElementById("readingProgress");
  const mainScroll = document.getElementById("mainScroll");
  const directoryView = document.getElementById("directoryView");
  const readingView = document.getElementById("readingView");
  const breadcrumbEl = document.getElementById("breadcrumb");
  const articleTitleEl = document.getElementById("articleTitle");
  const articleMetaInfoEl = document.getElementById("articleMetaInfo");
  const readToggleBtn = document.getElementById("readToggleBtn");
  const copyLessonBtn = document.getElementById("copyLessonBtn");
  const downloadMdBtn = document.getElementById("downloadMdBtn");
  const partStripEl = document.getElementById("partStrip");
  const viewModeBarEl = document.getElementById("viewModeBar");
  const articleBodyEl = document.getElementById("articleBody");
  const chapterPagerEl = document.getElementById("chapterPager");
  const tocRailEl = document.getElementById("tocRail");
  const tocListEl = document.getElementById("tocList");
  const desktopSidebarMount = document.getElementById("desktopSidebarMount");
  const mobileSidebarMount = document.getElementById("mobileSidebarMount");
  const backToTopBtn = document.getElementById("backToTopBtn");
  const focusModeBtn = document.getElementById("focusModeBtn");

  // UI State
  let activeSpace = "notes"; // Sidebar tab: "notes" | "books"
  let activeNotesTrackId = "de-platform"; // Selected track inside "notes"
  let activeBookId = "dwt"; // Expanded book inside "books"
  let currentChapter = null;
  let currentViewMode = "quick"; // "quick" (default when available) | "full"
  let lastActiveTocId = null;
  const collapsedGroups = new Set();

  const SIDEBAR_TRACK_LABELS = {
    "de-platform": "Data Engineering",
    edai2: "EDAI-2 · AI & LLM",
    "daily-digest": "Bản tin Sáng"
  };

  function collapseOtherGroups(col, keepGroupId) {
    if (!col || col.groups.length <= 1) return;
    col.groups.forEach((g) => {
      const key = `${col.id}:${g.id}`;
      if (g.id === keepGroupId) collapsedGroups.delete(key);
      else collapsedGroups.add(key);
    });
  }

  // Collapse non-first groups on initial boot so sidebar stays calm & scannable
  HUB.collections.forEach((col) => {
    if (col.groups.length > 1) {
      collapseOtherGroups(col, col.groups[0].id);
    }
  });

  // ---- Header Counts ----
  function updateHeaderCounts() {
    const notesStats = spaceProgress("notes");
    const booksCols = HUB.collections.filter((c) => c.space === "books");
    const notesEl = document.getElementById("headerNotesCount");
    const booksEl = document.getElementById("headerBooksCount");
    if (notesEl) notesEl.textContent = `${notesStats.total} bài`;
    if (booksEl) booksEl.textContent = `${booksCols.length} sách`;
  }

  // ---- Reading Appearance (5 Eye-Care Palettes + Auto + Font Scale) ----
  if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
    import("https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js").catch(() => {});
  }

  const THEME_SCHEMES = {
    sepia: "light",
    sage: "light",
    mist: "light",
    dusk: "dark",
    night: "dark"
  };

  const schemeMeta = document.querySelector('meta[name="color-scheme"]');
  const themeGrid = document.getElementById("themePaletteGrid");
  const fontGroup = document.getElementById("fontSizeGroup");

  function getActiveTheme() {
    const attr = document.documentElement.dataset.theme;
    return attr && THEME_SCHEMES[attr] ? attr : "auto";
  }

  function getActiveFont() {
    const attr = document.documentElement.dataset.font;
    return attr === "sm" || attr === "lg" ? attr : "md";
  }

  function applyReadingTheme(themeKey, persist = true) {
    const valid = themeKey && THEME_SCHEMES[themeKey] ? themeKey : "auto";
    if (valid === "auto") {
      delete document.documentElement.dataset.theme;
      schemeMeta.content = "light dark";
      if (persist) {
        try {
          localStorage.removeItem("reading-hub.theme");
          localStorage.removeItem("color-scheme");
        } catch {}
      }
    } else {
      document.documentElement.dataset.theme = valid;
      schemeMeta.content = THEME_SCHEMES[valid];
      if (persist) {
        try {
          localStorage.setItem("reading-hub.theme", valid);
          localStorage.removeItem("color-scheme");
        } catch {}
      }
    }
    syncAppearanceControls();
  }

  function applyReadingFont(fontKey, persist = true) {
    const valid = fontKey === "sm" || fontKey === "lg" ? fontKey : "md";
    if (valid === "md") {
      delete document.documentElement.dataset.font;
      if (persist) {
        try {
          localStorage.removeItem("reading-hub.font");
        } catch {}
      }
    } else {
      document.documentElement.dataset.font = valid;
      if (persist) {
        try {
          localStorage.setItem("reading-hub.font", valid);
        } catch {}
      }
    }
    syncAppearanceControls();
  }

  function syncAppearanceControls() {
    const curTheme = getActiveTheme();
    const curFont = getActiveFont();
    themeGrid?.querySelectorAll("[data-theme-pick]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.themePick === curTheme));
    });
    fontGroup?.querySelectorAll("[data-font-pick]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.fontPick === curFont));
    });
  }

  themeGrid?.querySelectorAll("[data-theme-pick]").forEach((btn) => {
    btn.addEventListener("click", () => applyReadingTheme(btn.dataset.themePick, true));
  });

  fontGroup?.querySelectorAll("[data-font-pick]").forEach((btn) => {
    btn.addEventListener("click", () => applyReadingFont(btn.dataset.fontPick, true));
  });

  window.addEventListener("storage", (e) => {
    if (e.key === "reading-hub.theme") {
      applyReadingTheme(e.newValue || "auto", false);
    } else if (e.key === "reading-hub.font") {
      applyReadingFont(e.newValue || "md", false);
    } else if (e.key === "reading-hub.focus") {
      applyFocusMode(e.newValue === "on", false);
    }
  });

  // ---- Focus Mode (Hide Sidebar + TOC for distraction-free reading) ----
  function isFocusMode() {
    return document.documentElement.dataset.focus === "on";
  }

  function applyFocusMode(enabled, persist = true) {
    if (enabled) {
      document.documentElement.dataset.focus = "on";
    } else {
      delete document.documentElement.dataset.focus;
    }
    if (focusModeBtn) {
      focusModeBtn.setAttribute("aria-pressed", String(Boolean(enabled)));
    }
    if (persist) {
      try {
        if (enabled) localStorage.setItem("reading-hub.focus", "on");
        else localStorage.removeItem("reading-hub.focus");
      } catch {}
    }
  }

  focusModeBtn?.addEventListener("click", () => {
    applyFocusMode(!isFocusMode(), true);
  });

  applyFocusMode(isFocusMode(), false);
  syncAppearanceControls();

  // ---- Mobile Navigation Drawer (<dialog> + scroll-snap + IntersectionObserver) ----
  const drawer = document.getElementById("navDrawer");
  const drawerOpenBtn = document.getElementById("drawerOpenBtn");
  const drawerCloseBtn = document.getElementById("drawerCloseBtn");
  const drawerScroller = drawer.querySelector(".drawer-scroller");
  const drawerSheet = drawer.querySelector(".drawer-sheet");

  async function openDrawer() {
    if (drawer.open) return;
    drawer.showModal();
    if (!CSS.supports("scroll-initial-target", "nearest")) {
      drawerScroller.scrollTo({ left: drawerScroller.offsetWidth, behavior: "instant" });
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    }
    drawerScroller.scrollTo({ left: 0, behavior: "auto" });
  }

  function closeDrawer() {
    if (!drawer.open) return;
    drawerScroller.scrollTo({ left: drawerScroller.offsetWidth, behavior: "auto" });
  }

  const visibleThreshold = 1 / Math.max(window.innerWidth, 320);
  const drawerObserver = new IntersectionObserver(
    (entries) => {
      const entry = entries.at(-1);
      if (!entry) return;
      if (entry.intersectionRatio < visibleThreshold && drawer.open) {
        drawer.close();
        drawerOpenBtn.setAttribute("aria-expanded", "false");
      } else if (entry.intersectionRatio >= 0.98 && drawer.open) {
        drawerOpenBtn.setAttribute("aria-expanded", "true");
      }
    },
    { root: drawer, threshold: [visibleThreshold, 0.98, 1] }
  );
  drawerObserver.observe(drawerSheet);

  if (!CSS.supports("animation-timeline: scroll()")) {
    drawerScroller.addEventListener(
      "scroll",
      () => {
        const w = drawerSheet.offsetWidth || 1;
        const ratio = Math.max(0, Math.min(1, 1 - drawerScroller.scrollLeft / w));
        drawer.style.setProperty("--drawer-backdrop", String(ratio));
      },
      { passive: true }
    );
  }

  drawerOpenBtn.addEventListener("click", openDrawer);
  drawerCloseBtn.addEventListener("click", closeDrawer);
  drawer.addEventListener("click", (e) => {
    if (!drawerSheet.contains(e.target)) closeDrawer();
  });
  drawer.addEventListener("cancel", (e) => {
    if (e.cancelable) {
      e.preventDefault();
      closeDrawer();
    }
  });

  // ---- Build Sidebar Markup & Wire Events ----
  function renderGroupTreeMarkup(col) {
    const multiGroup = col.groups.length > 1;
    return col.groups
      .map((group) => {
        const gKey = `${col.id}:${group.id}`;
        const isCollapsed = collapsedGroups.has(gKey);
        const itemsHtml = col._chapters
          .filter((c) => c.groupId === group.id)
          .map((ch) => {
            const activeAttr = currentChapter && currentChapter.id === ch.id ? ` aria-current="page"` : "";
            const readCls = isRead(ch.id) ? " is-read" : "";
            return `<li>
              <a class="sb-chapter-link${readCls}" href="${chapterHref(ch)}" data-ch-id="${escapeHtml(ch.id)}"${activeAttr}>
                ${ch.num ? `<span class="sb-ch-num">${ch.num}.</span>` : ""}
                <span class="sb-ch-title">${escapeHtml(ch.title)}</span>
                ${ICONS.check}
              </a>
            </li>`;
          })
          .join("");

        if (!multiGroup) {
          return `<div class="sb-group"><ul class="sb-chapter-list">${itemsHtml}</ul></div>`;
        }
        return `<div class="sb-group">
          <button type="button" class="sb-group-toggle" data-group-key="${escapeHtml(gKey)}" aria-expanded="${!isCollapsed}">
            <span>${escapeHtml(group.title)}</span>
            ${ICONS.chevron}
          </button>
          <ul class="sb-chapter-list"${isCollapsed ? " hidden" : ""}>${itemsHtml}</ul>
        </div>`;
      })
      .join("");
  }

  function buildSidebarHtml(isMobile) {
    const noteTracks = HUB.collections.filter((c) => c.space === "notes");
    const activeTrack = COLLECTION_MAP[activeNotesTrackId] || noteTracks[0];

    const mobileTopLinks = isMobile
      ? `<div style="margin-block-end:0.75rem">
           <a class="sb-book-btn" href="#overview" data-close-drawer="1">Tổng quan toàn thư viện</a>
         </div>`
      : "";

    const spaceTabs = isMobile
      ? `<div class="sb-space-tabs" role="group" aria-label="Chọn khu vực mục lục">
          <button type="button" class="sb-space-btn" data-sb-space="notes" aria-pressed="${activeSpace === "notes"}">Kiến thức riêng</button>
          <button type="button" class="sb-space-btn" data-sb-space="books" aria-pressed="${activeSpace === "books"}">Sách học thêm</button>
        </div>`
      : "";

    let bodyHtml = "";
    if (activeSpace === "notes") {
      const switcherHtml = noteTracks
        .map((track) => {
          const p = collectionProgress(track);
          const isCurrent = track.id === activeTrack.id;
          const shortTitle = SIDEBAR_TRACK_LABELS[track.id] || track.title;
          return `<button type="button" class="track-btn" data-select-track="${escapeHtml(track.id)}" aria-current="${isCurrent}">
            <span class="track-btn-title">${escapeHtml(shortTitle)}</span>
            <span class="track-btn-prog" data-col-prog="${escapeHtml(track.id)}">${p.done}/${p.total}</span>
          </button>`;
        })
        .join("");

      bodyHtml = `
        <div class="sb-sticky-top">
          <div class="sb-section-heading">
            <span>Chuyên đề</span>
            <a class="text-link" href="#space/notes" style="font-size:0.72rem">Tất cả</a>
          </div>
          <div class="track-switcher">${switcherHtml}</div>
        </div>
        <div class="sb-section-heading sb-toc-label"><span>Mục lục</span></div>
        ${renderGroupTreeMarkup(activeTrack)}
      `;
    } else {
      bodyHtml =
        `<div class="sb-section-heading">
          <span>10 đầu sách theo kệ</span>
          <a class="text-link" href="#space/books" style="font-size:0.74rem">Danh mục</a>
        </div>` +
        HUB.shelves
          .map((shelf) => {
            const books = HUB.collections.filter((c) => c.space === "books" && c.shelf === shelf.id);
            if (!books.length) return "";
            const rows = books
              .map((book) => {
                const p = collectionProgress(book);
                const isExpanded = book.id === activeBookId;
                const entry = bestEntryChapter(book);
                const metaLabel = p.total > 1 ? `${p.done}/${p.total}` : "Khung";
                return `<div class="sb-book-item${isExpanded ? " is-active" : ""}">
                  <a class="sb-book-btn" href="${chapterHref(entry)}" data-book-pick="${escapeHtml(book.id)}">
                    <span>${escapeHtml(book.title)}</span>
                    <span class="sb-book-meta" data-col-prog="${escapeHtml(book.id)}">${metaLabel}</span>
                  </a>
                  ${isExpanded && p.total > 1 ? renderGroupTreeMarkup(book) : ""}
                </div>`;
              })
              .join("");
            return `<div class="sb-shelf">
              <div class="sb-shelf-title">${escapeHtml(shelf.title)}</div>
              ${rows}
            </div>`;
          })
          .join("");
    }

    return mobileTopLinks + spaceTabs + bodyHtml;
  }

  function wireSidebarEvents(container, isMobile) {
    container.querySelectorAll("[data-sb-space]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeSpace = btn.dataset.sbSpace;
        renderSidebars();
      });
    });

    container.querySelectorAll("[data-select-track]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeNotesTrackId = btn.dataset.selectTrack;
        renderSidebars();
      });
    });

    container.querySelectorAll("[data-group-key]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.groupKey;
        if (collapsedGroups.has(key)) collapsedGroups.delete(key);
        else collapsedGroups.add(key);
        renderSidebars();
      });
    });

    container.querySelectorAll("[data-book-pick]").forEach((link) => {
      link.addEventListener("click", () => {
        activeBookId = link.dataset.bookPick;
        if (isMobile) closeDrawer();
      });
    });

    if (isMobile) {
      container.querySelectorAll("a[href]").forEach((a) => {
        a.addEventListener("click", () => closeDrawer());
      });
    }
  }

  function renderSidebars() {
    desktopSidebarMount.innerHTML = buildSidebarHtml(false);
    wireSidebarEvents(desktopSidebarMount, false);

    mobileSidebarMount.innerHTML = buildSidebarHtml(true);
    wireSidebarEvents(mobileSidebarMount, true);
  }

  // ---- Render Directory Views (Overview / Notes Space / Books Space) ----
  function renderDailyBannerHtml() {
    const dailyCol = COLLECTION_MAP["daily-digest"];
    if (!dailyCol || !dailyCol._chapters.length) return "";
    const latest = dailyCol._chapters[0];
    const done = isRead(latest.id);
    return `<section class="daily-hero${done ? " is-done" : ""}" aria-label="Bản tin Sáng mới nhất">
      <div class="daily-hero-top">
        <span class="daily-pill">
          <span class="daily-pill-dot" aria-hidden="true"></span>
          <span>${done ? "Đã đọc số hôm nay" : "Bản tin Sáng · Đọc gọn 3 phút"}</span>
        </span>
        <span class="daily-issue-meta">Cập nhật 7:00 sáng · Hiện có ${dailyCol._chapters.length} số</span>
      </div>
      <h2 class="daily-hero-title">${escapeHtml(latest.title)}</h2>
      <p class="daily-hero-desc">Mỗi ngày 1 khái niệm cốt lõi kèm ví dụ thực tế (DE · AI/LLM · DWH) giúp chống quên kiến thức cũ, kèm 3 tin công nghệ chọn lọc liên quan trực tiếp tới ngành.</p>
      <div class="daily-hero-actions">
        <a class="btn-primary btn-hero" href="${chapterHref(latest)}">
          <span>${done ? "Xem lại số mới nhất" : "Đọc bản tin hôm nay"}</span>
          ${ICONS.arrowRight}
        </a>
        <a class="daily-archive-link" href="#space/notes">Xem các số khác →</a>
      </div>
    </section>`;
  }

  function renderContinueBannerHtml() {
    const totalDone = ALL_CHAPTERS.filter((c) => isRead(c.id)).length;
    const lastCh = store.last && store.last.ch ? CHAPTER_MAP[store.last.ch] : null;
    if (lastCh) {
      return `<div class="continue-banner">
        <div class="continue-left">
          <span class="continue-icon" aria-hidden="true">${ICONS.bookmark}</span>
          <div class="continue-info">
            <div class="continue-eyebrow">Đọc tiếp bài đang dở</div>
            <div class="continue-title">${escapeHtml(lastCh.title)}</div>
            <div class="continue-sub">${escapeHtml(lastCh.collectionTitle)} · Hoàn thành ${totalDone}/${ALL_CHAPTERS.length} bài</div>
          </div>
        </div>
        <a class="btn-resume" href="${chapterHref(lastCh)}">
          <span>Tiếp tục đọc</span>
          ${ICONS.arrowRight}
        </a>
      </div>`;
    }
    const startCol = COLLECTION_MAP["de-platform"] || HUB.collections[0];
    const first = startCol._chapters[0];
    return `<div class="continue-banner">
      <div class="continue-left">
        <span class="continue-icon" aria-hidden="true">${ICONS.bookmark}</span>
        <div class="continue-info">
          <div class="continue-eyebrow">Bắt đầu lộ trình đọc</div>
          <div class="continue-title">${escapeHtml(first.title)}</div>
          <div class="continue-sub">Kiến thức tự biên soạn (DE &amp; EDAI-2) và Thư viện 10 đầu sách tham khảo</div>
        </div>
      </div>
      <a class="btn-resume" href="${chapterHref(first)}">
        <span>Mở bài đầu tiên</span>
        ${ICONS.arrowRight}
      </a>
    </div>`;
  }

  function renderNotesTrackPanelsHtml() {
    const tracks = HUB.collections.filter((c) => c.space === "notes");
    return `<div class="tracks-split">
      ${tracks
        .map((track) => {
          const p = collectionProgress(track);
          const entry = bestEntryChapter(track);
          const partsHtml = track.groups
            .map((g) => {
              const chLinks = track._chapters
                .filter((c) => c.groupId === g.id)
                .map((ch) => {
                  const r = isRead(ch.id);
                  return `<a class="inline-ch-link${r ? " is-read" : ""}" href="${chapterHref(ch)}">
                    ${r ? ICONS.checkInline : ""}
                    <span>${ch.num ? ch.num + ". " : ""}${escapeHtml(ch.title)}</span>
                  </a>`;
                })
                .join("");
              return `<li class="part-outline-item">
                <div class="part-outline-title">${escapeHtml(g.title)}</div>
                <div class="part-chapter-links">${chLinks}</div>
              </li>`;
            })
            .join("");

          return `<section class="track-panel${track.id === "daily-digest" ? " is-daily" : ""}">
            <div class="track-panel-head">
              <h3>${escapeHtml(track.title)}</h3>
              <p>${escapeHtml(track.description || track.sub || "")}</p>
              <div class="progress-row">
                <div class="progress-track" aria-hidden="true"><i class="progress-fill" style="inline-size:${p.pct}%"></i></div>
                <span class="progress-label">${p.done}/${p.total} đã đọc</span>
              </div>
            </div>
            <ul class="part-outline-list">${partsHtml}</ul>
            <div class="track-panel-foot">
              <span class="progress-label">${track.groups.length} phần · ${p.total} bài</span>
              <a class="text-link" href="${chapterHref(entry)}">Vào đọc chuyên đề →</a>
            </div>
          </section>`;
        })
        .join("")}
    </div>`;
  }

  function renderBooksShelvesHtml() {
    return HUB.shelves
      .map((shelf) => {
        const books = HUB.collections.filter((c) => c.space === "books" && c.shelf === shelf.id);
        if (!books.length) return "";
        const rowsHtml = books
          .map((book) => {
            const p = collectionProgress(book);
            const entry = bestEntryChapter(book);
            const isDetailed = book.status === "detailed" || p.total > 1;
            const statusText = isDetailed ? `${p.done}/${p.total} chương` : "Tóm tắt khung";
            return `<a class="book-row" href="${chapterHref(entry)}">
              <div>
                <div class="book-row-title">
                  ${escapeHtml(book.title)}
                  ${book.sub ? `<span class="book-row-author">— ${escapeHtml(book.sub)}</span>` : ""}
                </div>
                <p class="book-row-desc">${escapeHtml(book.description || "")}</p>
              </div>
              <div class="book-row-right">
                <span class="status-tag${isDetailed ? " detailed" : ""}">${statusText}</span>
              </div>
            </a>`;
          })
          .join("");

        return `<div class="shelf-section">
          <div class="shelf-header">
            <h3>${escapeHtml(shelf.title)}</h3>
            <span>${books.length} cuốn</span>
          </div>
          <div class="book-ledger">${rowsHtml}</div>
        </div>`;
      })
      .join("");
  }

  function showOverviewPage() {
    if (window.k8sDiagram?.teardown) window.k8sDiagram.teardown();
    currentChapter = null;
    readingView.hidden = true;
    tocRailEl.hidden = true;
    directoryView.hidden = false;
    progressEl.style.inlineSize = "0%";
    setPrimaryNavCurrent("overview");

    directoryView.innerHTML = `
      <header class="page-lead">
        <h1> Kho lưu trữ Kiến thức &amp; Thư viện Sách kỹ thuật</h1>
        <p>Tổ chức tách bạch thành hai khu vực độc lập: <strong>Kiến thức tự biên soạn</strong> (chia riêng Data Engineering và EDAI-2 AI/LLM) và <strong>Sách học thêm</strong> (10 đầu sách tham khảo nền tảng).</p>
      </header>
      ${renderDailyBannerHtml()}
      ${renderContinueBannerHtml()}
      <section class="space-block" aria-labelledby="secNotesHeading">
        <div class="space-block-head">
          <h2 id="secNotesHeading">Kiến thức tự biên soạn</h2>
          <a class="text-link" href="#space/notes">Xem riêng khu vực này →</a>
        </div>
        <p class="space-block-desc">Kiến thức thực chiến tự đúc kết và tổng hợp từ khóa học — tách riêng hoàn toàn mảng <strong>Data Engineering</strong> và mảng <strong>EDAI-2 (AI &amp; LLM Serving)</strong> để tiện tra cứu và bổ sung bài mới.</p>
        ${renderNotesTrackPanelsHtml()}
      </section>
      <section class="space-block" aria-labelledby="secBooksHeading">
        <div class="space-block-head">
          <h2 id="secBooksHeading">Thư viện Sách học thêm</h2>
          <a class="text-link" href="#space/books">Xem riêng thư viện sách →</a>
        </div>
        <p class="space-block-desc">10 cuốn sách PDF chuyên khảo chia theo 4 kệ chủ đề. Cuốn <em>The Data Warehouse Toolkit</em> đã biên soạn chi tiết 10 chương; 9 cuốn còn lại đã dựng sẵn khung để mở rộng dần.</p>
        ${renderBooksShelvesHtml()}
      </section>
    `;

    renderSidebars();
    mainScroll.scrollTo({ top: 0, behavior: "instant" });
    document.title = "Reading Hub — Kiến thức Kỹ thuật & Thư viện Sách";
  }

  function showSpacePage(spaceId) {
    if (window.k8sDiagram?.teardown) window.k8sDiagram.teardown();
    currentChapter = null;
    activeSpace = spaceId === "books" ? "books" : "notes";
    readingView.hidden = true;
    tocRailEl.hidden = true;
    directoryView.hidden = false;
    progressEl.style.inlineSize = "0%";
    setPrimaryNavCurrent(activeSpace);

    const spaceMeta = HUB.spaces.find((s) => s.id === activeSpace);
    if (activeSpace === "notes") {
      directoryView.innerHTML = `
        <header class="page-lead">
          <h1>${escapeHtml(spaceMeta.title)}</h1>
          <p>${escapeHtml(spaceMeta.description)}</p>
        </header>
        ${renderNotesTrackPanelsHtml()}
      `;
    } else {
      directoryView.innerHTML = `
        <header class="page-lead">
          <h1>${escapeHtml(spaceMeta.title)}</h1>
          <p>${escapeHtml(spaceMeta.description)}</p>
        </header>
        ${renderBooksShelvesHtml()}
      `;
    }

    renderSidebars();
    mainScroll.scrollTo({ top: 0, behavior: "instant" });
    document.title = `${spaceMeta.label} — Reading Hub`;
  }

  // ---- Render Chapter Reading View ----
  function estimateReadMinutes(text) {
    const words = (text || "").trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / 220));
  }

  function renderReadButtonState() {
    if (!currentChapter) return;
    const done = isRead(currentChapter.id);
    readToggleBtn.classList.toggle("is-read", done);
    readToggleBtn.innerHTML = done
      ? `${ICONS.checkInline}<span>Đã đọc</span>`
      : `${ICONS.circle}<span>Đánh dấu đã đọc</span>`;
  }

  function buildArticleToc() {
    let headings = Array.from(articleBodyEl.querySelectorAll("h3"));
    if (!headings.length) {
      headings = Array.from(articleBodyEl.querySelectorAll("h4"));
    }
    if (!headings.length) {
      tocRailEl.hidden = true;
      tocListEl.innerHTML = "";
      lastActiveTocId = null;
      return;
    }
    tocRailEl.hidden = false;
    tocListEl.innerHTML = "";
    lastActiveTocId = null;
    headings.forEach((h, idx) => {
      const id = `${currentChapter.id}-sec-${idx}`;
      h.id = id;
      const a = document.createElement("a");
      a.href = `#${id}`;
      const rawText = h.textContent.trim();
      a.textContent = rawText.replace(/\s*—\s*Bài\s+[\d–-]+\s*·\s*/i, " · ");
      a.dataset.tocTarget = id;
      if (idx === 0) a.classList.add("is-active");
      a.addEventListener("click", (e) => {
        e.preventDefault();
        h.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      tocListEl.appendChild(a);
    });
  }

  function buildPartStrip(col, ch) {
    const siblings = col._chapters.filter((c) => c.groupId === ch.groupId);
    if (siblings.length <= 1) {
      partStripEl.hidden = true;
      partStripEl.innerHTML = "";
      return;
    }
    partStripEl.hidden = false;
    partStripEl.innerHTML = siblings
      .map((s) => {
        const currentAttr = s.id === ch.id ? ` aria-current="page"` : "";
        const done = isRead(s.id);
        return `<a class="part-pill" href="${chapterHref(s)}"${currentAttr}>
          ${done ? ICONS.checkInline : ""}
          <span>${s.num ? s.num + ". " : ""}${escapeHtml(s.title)}</span>
        </a>`;
      })
      .join("");

    requestAnimationFrame(() => {
      const cur = partStripEl.querySelector('[aria-current="page"]');
      if (cur) cur.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
  }

  function buildChapterPager(col, ch) {
    const prev = ch.indexInCol > 0 ? col._chapters[ch.indexInCol - 1] : null;
    const next = ch.indexInCol < col._chapters.length - 1 ? col._chapters[ch.indexInCol + 1] : null;
    if (!prev && !next) {
      chapterPagerEl.innerHTML = "";
      return;
    }
    const prevHtml = prev
      ? `<a class="pager-link prev" id="prevChapterLink" href="${chapterHref(prev)}">
          <span class="pager-dir">← Bài trước</span>
          <span class="pager-title">${escapeHtml(prev.title)}</span>
          ${prev.groupId !== ch.groupId ? `<span class="pager-part">${escapeHtml(prev.groupTitle)}</span>` : ""}
        </a>`
      : `<div></div>`;

    const nextHtml = next
      ? `<a class="pager-link next" id="nextChapterLink" href="${chapterHref(next)}">
          <span class="pager-dir">Bài tiếp theo →</span>
          <span class="pager-title">${escapeHtml(next.title)}</span>
          ${next.groupId !== ch.groupId ? `<span class="pager-part">${escapeHtml(next.groupTitle)}</span>` : ""}
        </a>`
      : `<div></div>`;

    chapterPagerEl.innerHTML = prevHtml + nextHtml;
  }

  function showChapterPage(ch) {
    if (window.k8sDiagram?.teardown) window.k8sDiagram.teardown();
    currentChapter = ch;
    const col = COLLECTION_MAP[ch.collectionId];
    activeSpace = col.space;
    if (col.space === "notes") activeNotesTrackId = col.id;
    else activeBookId = col.id;

    // Keep sidebar calm: expand only the active group by default
    collapseOtherGroups(col, ch.groupId);

    directoryView.hidden = true;
    readingView.hidden = false;
    setPrimaryNavCurrent(col.space);

    const spaceMeta = HUB.spaces.find((s) => s.id === col.space);
    const firstInGroup = col._chapters.find((c) => c.groupId === ch.groupId);
    breadcrumbEl.innerHTML = `
      <a href="#space/${escapeHtml(col.space)}">${escapeHtml(spaceMeta.shortLabel)}</a>
      <span class="breadcrumb-sep" aria-hidden="true">›</span>
      <a href="${chapterHref(col._chapters[0])}">${escapeHtml(col.title)}</a>
      ${
        col.groups.length > 1
          ? `<span class="breadcrumb-sep" aria-hidden="true">›</span>
             <a href="${chapterHref(firstInGroup)}">${escapeHtml(ch.groupTitle)}</a>`
          : ""
      }
    `;

    articleTitleEl.textContent = ch.title;

    const hasQuick = Boolean(HUB.quickViews && HUB.quickViews[ch.id]);
    currentViewMode = hasQuick ? "quick" : "full";
    renderChapterBody(col, ch);

    store.last = { book: col.id, group: ch.groupId, ch: ch.id };
    saveStore();

    renderReadButtonState();
    buildPartStrip(col, ch);
    buildChapterPager(col, ch);
    renderSidebars();

    // Scroll active sidebar link into view on desktop
    requestAnimationFrame(() => {
      const activeSbLink = desktopSidebarMount.querySelector('.sb-chapter-link[aria-current="page"]');
      if (activeSbLink) activeSbLink.scrollIntoView({ block: "nearest" });
    });

    mainScroll.scrollTo({ top: 0, behavior: "instant" });
    progressEl.style.inlineSize = "0%";
    document.title = `${ch.title} — ${col.title} | Reading Hub`;

    if (mainScroll.scrollHeight - mainScroll.clientHeight < 40) {
      setRead(ch.id, true);
    }
  }

  function renderChapterBody(col, ch) {
    const quickHtml = HUB.quickViews && HUB.quickViews[ch.id];
    const hasQuick = Boolean(quickHtml);
    const isQuick = hasQuick && currentViewMode === "quick";

    if (hasQuick && viewModeBarEl) {
      viewModeBarEl.hidden = false;
      viewModeBarEl.innerHTML = `
        <div class="view-mode-pills">
          <button type="button" class="view-mode-btn" data-view-mode="quick" aria-pressed="${isQuick}">
            <span>Cô đọng Thực chiến</span>
          </button>
          <button type="button" class="view-mode-btn" data-view-mode="full" aria-pressed="${!isQuick}">
            <span>Bản đầy đủ (Slide chi tiết)</span>
          </button>
        </div>
        <span class="view-mode-hint">${isQuick ? "Đọc nhanh ~3 phút · Tập trung bản chất &amp; ví dụ thực tế" : "Toàn bộ ghi chép chi tiết &amp; bảng tra cứu từ slide"}</span>
      `;
      viewModeBarEl.querySelectorAll("[data-view-mode]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const next = btn.dataset.viewMode;
          if (next === currentViewMode) return;
          currentViewMode = next;
          renderChapterBody(col, ch);
          mainScroll.scrollTo({ top: 0, behavior: "smooth" });
        });
      });
    } else if (viewModeBarEl) {
      viewModeBarEl.hidden = true;
      viewModeBarEl.innerHTML = "";
    }

    const switchFooter = isQuick
      ? `<div class="quick-switch-foot">
           <span>Cần tra cứu công thức, bảng số liệu hay chi tiết từng slide?</span>
           <button type="button" class="quick-switch-btn" data-open-full="1">Mở Bản đầy đủ →</button>
         </div>`
      : "";

    articleBodyEl.innerHTML = (isQuick ? quickHtml : ch.html) + switchFooter;
    if (window.enhanceArticleDom) window.enhanceArticleDom(articleBodyEl);

    const openFullBtn = articleBodyEl.querySelector("[data-open-full]");
    if (openFullBtn) {
      openFullBtn.addEventListener("click", () => {
        currentViewMode = "full";
        renderChapterBody(col, ch);
        mainScroll.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    const mins = estimateReadMinutes(articleBodyEl.textContent);
    const posLabel = `Bài ${ch.indexInCol + 1}/${col._chapters.length}`;
    const modeTag = hasQuick ? (isQuick ? " · Cô đọng" : " · Đầy đủ") : "";
    articleMetaInfoEl.textContent = `${posLabel} · ≈ ${mins} phút đọc${modeTag}`;
    buildArticleToc();
  }

  function setPrimaryNavCurrent(routeKey) {
    document.querySelectorAll(".primary-nav-link").forEach((a) => {
      if (a.dataset.navSpace === routeKey) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  }

  function syncReadStateUI() {
    renderReadButtonState();
    renderSidebars();
    if (currentChapter) {
      buildPartStrip(COLLECTION_MAP[currentChapter.collectionId], currentChapter);
    } else if (!directoryView.hidden) {
      handleRoute();
    }
  }

  // ---- Article Action Buttons ----
  readToggleBtn.addEventListener("click", () => {
    if (!currentChapter) return;
    setRead(currentChapter.id, !isRead(currentChapter.id));
  });

  copyLessonBtn.addEventListener("click", () => {
    if (!currentChapter) return;
    const text = `# ${currentChapter.title}\n\n${articleBodyEl.innerText}`;
    navigator.clipboard.writeText(text).then(() => {
      const span = copyLessonBtn.querySelector("span");
      const prev = span.textContent;
      span.textContent = "Đã sao chép";
      setTimeout(() => {
        span.textContent = prev;
      }, 1500);
    });
  });

  downloadMdBtn.addEventListener("click", () => {
    if (!currentChapter) return;
    const md = `# ${currentChapter.title}\n\n> Nguồn: ${currentChapter.collectionTitle} (${currentChapter.groupTitle})\n\n${articleBodyEl.innerText}\n`;
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${currentChapter.id}.md`;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  // ---- Scroll Progress, TOC Spy, Auto-Read & Back-to-top ----
  mainScroll.addEventListener(
    "scroll",
    () => {
      const scrollable = mainScroll.scrollHeight - mainScroll.clientHeight;
      const pct = scrollable > 0 ? Math.min(100, (mainScroll.scrollTop / scrollable) * 100) : 0;
      progressEl.style.inlineSize = currentChapter ? `${pct}%` : "0%";
      backToTopBtn.classList.toggle("is-visible", mainScroll.scrollTop > 420);

      if (!currentChapter) return;
      if (scrollable > 0 && pct >= 92 && !isRead(currentChapter.id)) {
        setRead(currentChapter.id, true);
      }

      const links = tocListEl.querySelectorAll("a");
      if (!links.length) return;
      const atBottom = mainScroll.scrollTop + mainScroll.clientHeight >= mainScroll.scrollHeight - 6;
      let activeId = links[0].dataset.tocTarget;
      if (atBottom) {
        activeId = links[links.length - 1].dataset.tocTarget;
      } else {
        const containerTop = mainScroll.getBoundingClientRect().top;
        const threshold = Math.max(160, Math.round(mainScroll.clientHeight * 0.3));
        links.forEach((a) => {
          const el = document.getElementById(a.dataset.tocTarget);
          if (el && el.getBoundingClientRect().top - containerTop < threshold) {
            activeId = a.dataset.tocTarget;
          }
        });
      }
      if (activeId !== lastActiveTocId) {
        lastActiveTocId = activeId;
        links.forEach((a) => {
          const on = a.dataset.tocTarget === activeId;
          a.classList.toggle("is-active", on);
          if (on) a.scrollIntoView({ block: "nearest" });
        });
      }
    },
    { passive: true }
  );

  backToTopBtn.addEventListener("click", () => {
    mainScroll.scrollTo({ top: 0, behavior: "smooth" });
  });

  // ---- Hash Router ----
  function handleRoute() {
    const raw = decodeURIComponent(location.hash.replace(/^#/, "").trim());
    if (!raw || raw === "overview") {
      showOverviewPage();
      return;
    }

    const parts = raw.split("/").filter(Boolean);
    if (parts[0] === "space") {
      const sp = parts[1] === "books" ? "books" : "notes";
      if (parts[2] && COLLECTION_MAP[parts[2]]) {
        if (sp === "notes") activeNotesTrackId = parts[2];
        else activeBookId = parts[2];
      }
      showSpacePage(sp);
      return;
    }

    if (parts[0] === "read" && parts[2] && CHAPTER_MAP[parts[2]]) {
      showChapterPage(CHAPTER_MAP[parts[2]]);
      return;
    }

    // Legacy / direct chapter ID fallback (#de-k8s, #edai2-l5, #ch1...)
    if (CHAPTER_MAP[raw]) {
      showChapterPage(CHAPTER_MAP[raw]);
      return;
    }

    showOverviewPage();
  }

  window.addEventListener("hashchange", handleRoute);

  // ---- Full-Text Search (Vietnamese Diacritic-Insensitive + Scope Filter) ----
  const searchDialog = document.getElementById("searchDialog");
  const searchOpenBtn = document.getElementById("searchOpenBtn");
  const searchCloseBtn = document.getElementById("searchCloseBtn");
  const searchInput = document.getElementById("searchInput");
  const searchScopesEl = document.getElementById("searchScopes");
  const searchResultsEl = document.getElementById("searchResults");

  let activeSearchScope = "all";
  let searchIndex = null;
  const FOLD_CACHE = Object.create(null);

  function foldChar(c) {
    if (c.charCodeAt(0) < 128) return c;
    let f = FOLD_CACHE[c];
    if (f === undefined) {
      f = c
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .replace(/Đ/g, "D");
      if (f.length !== 1) f = c;
      FOLD_CACHE[c] = f;
    }
    return f;
  }

  function foldText(s) {
    let out = "";
    for (let i = 0; i < s.length; i++) out += foldChar(s[i]);
    return out.toLowerCase();
  }

  function ensureSearchIndex() {
    if (searchIndex) return;
    const scratch = document.createElement("div");
    searchIndex = ALL_CHAPTERS.map((ch) => {
      scratch.innerHTML = ch.html;
      scratch.querySelectorAll("td,th,li,p,h2,h3,h4,pre,dt,dd,div").forEach((n) => {
        n.appendChild(document.createTextNode(" "));
      });
      const text = (scratch.textContent || "").replace(/\s+/g, " ").trim();
      return {
        ch,
        text,
        folded: foldText(text),
        titleFolded: foldText(ch.title)
      };
    });
    scratch.innerHTML = "";
  }

  function renderDefaultSearchSuggestions() {
    const quickIds = ["de-docker", "de-k8s", "de-feast", "edai2-l2", "edai2-l5", "ch2", "ch5"];
    const items = quickIds
      .map((id) => CHAPTER_MAP[id])
      .filter(Boolean)
      .map(
        (ch) => `<a class="sr-item" href="${chapterHref(ch)}" data-sr-hit="1">
          <div class="sr-item-title">${escapeHtml(ch.title)}</div>
          <div class="sr-item-where">${escapeHtml(ch.collectionTitle)} · ${escapeHtml(ch.groupTitle)}</div>
        </a>`
      )
      .join("");
    searchResultsEl.innerHTML = `<div class="sr-count">Gợi ý truy cập nhanh (hoặc nhập ít nhất 2 ký tự để tìm toàn văn)</div>${items}`;
    wireSearchHitClicks();
  }

  function runSearch() {
    const raw = searchInput.value.trim();
    const q = foldText(raw);
    if (q.length < 2) {
      renderDefaultSearchSuggestions();
      return;
    }
    ensureSearchIndex();
    const matches = [];
    for (const entry of searchIndex) {
      if (activeSearchScope === "books" && entry.ch.spaceId !== "books") continue;
      if (activeSearchScope !== "all" && activeSearchScope !== "books" && entry.ch.collectionId !== activeSearchScope) {
        continue;
      }
      let count = 0;
      let firstPos = -1;
      let pos = entry.folded.indexOf(q);
      while (pos !== -1 && count < 200) {
        if (firstPos < 0) firstPos = pos;
        count++;
        pos = entry.folded.indexOf(q, pos + q.length);
      }
      const inTitle = entry.titleFolded.includes(q);
      if (!count && !inTitle) continue;
      matches.push({ entry, count, firstPos, score: (inTitle ? 1000 : 0) + count });
    }

    matches.sort((a, b) => b.score - a.score);
    if (!matches.length) {
      searchResultsEl.innerHTML = `<div class="sr-status">Không tìm thấy nội dung khớp với "${escapeHtml(raw)}" trong phạm vi đã chọn. Thử chuyển phạm vi sang "Tất cả".</div>`;
      return;
    }

    const listHtml = matches
      .slice(0, 30)
      .map((m) => {
        const { ch, text } = m.entry;
        let snippet = "";
        if (m.firstPos >= 0) {
          const start = Math.max(0, m.firstPos - 55);
          const end = Math.min(text.length, m.firstPos + q.length + 95);
          const before = escapeHtml(text.slice(start, m.firstPos));
          const hit = escapeHtml(text.slice(m.firstPos, m.firstPos + q.length));
          const after = escapeHtml(text.slice(m.firstPos + q.length, end));
          snippet = `${start > 0 ? "…" : ""}${before}<mark>${hit}</mark>${after}${end < text.length ? "…" : ""}`;
        }
        const spaceTag = ch.spaceId === "notes" ? "Kiến thức riêng" : "Sách học thêm";
        return `<a class="sr-item" href="${chapterHref(ch)}" data-sr-hit="1">
          <div class="sr-item-title">${escapeHtml(ch.title)}</div>
          <div class="sr-item-where">${spaceTag} · ${escapeHtml(ch.collectionTitle)}${m.count ? ` · ${m.count} vị trí` : ""}</div>
          ${snippet ? `<div class="sr-item-snippet">${snippet}</div>` : ""}
        </a>`;
      })
      .join("");

    searchResultsEl.innerHTML = `<div class="sr-count">Tìm thấy ${matches.length} bài khớp</div>${listHtml}`;
    wireSearchHitClicks();
  }

  function wireSearchHitClicks() {
    searchResultsEl.querySelectorAll("[data-sr-hit]").forEach((a) => {
      a.addEventListener("click", () => {
        searchDialog.close();
      });
    });
  }

  function openSearchDialog() {
    if (!searchDialog.open) {
      searchDialog.showModal();
      runSearch();
    }
    searchInput.focus();
    searchInput.select();
  }

  searchOpenBtn.addEventListener("click", openSearchDialog);
  searchCloseBtn.addEventListener("click", () => searchDialog.close());
  searchDialog.addEventListener("click", (e) => {
    const panel = searchDialog.querySelector(".search-panel");
    if (panel && !panel.contains(e.target)) searchDialog.close();
  });
  searchInput.addEventListener("input", runSearch);

  searchScopesEl.querySelectorAll(".scope-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      activeSearchScope = chip.dataset.scope;
      searchScopesEl.querySelectorAll(".scope-chip").forEach((c) => {
        c.setAttribute("aria-pressed", String(c === chip));
      });
      runSearch();
    });
  });

  // ---- Global Keyboard Shortcuts ("/" Search, "[" Prev, "]" Next) ----
  document.addEventListener("keydown", (e) => {
    const tag = (e.target?.tagName || "").toLowerCase();
    const inEditable = tag === "input" || tag === "textarea" || e.target?.isContentEditable;
    if (inEditable || e.metaKey || e.ctrlKey || e.altKey) return;

    if (e.key === "/") {
      e.preventDefault();
      openSearchDialog();
      return;
    }
    if ((e.key === "f" || e.key === "F") && !searchDialog.open && !drawer.open) {
      e.preventDefault();
      applyFocusMode(!isFocusMode(), true);
      return;
    }
    if (!currentChapter || searchDialog.open || drawer.open) return;
    if (e.key === "[") {
      const prev = document.getElementById("prevChapterLink");
      if (prev) prev.click();
    } else if (e.key === "]") {
      const next = document.getElementById("nextChapterLink");
      if (next) next.click();
    }
  });

  // ---- Boot ----
  updateHeaderCounts();
  handleRoute();
})();
