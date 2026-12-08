/* ==========================================================================
   m.a.rvector | استودیو وکتور — Vanilla JS Interactions
   Works directly on GitHub Pages (zero build step, zero frameworks)
   ========================================================================== */

(function () {
  "use strict";

  var STORAGE_BUNDLE_KEY = "vector_order_bundle_v1";
  var STORAGE_REQUESTS_KEY = "vector_recent_requests_v1";
  var CONFIG = window.VECTOR_CONFIG || {
    telegramUsername: "abdollwahab",
    telegramUrl: "https://t.me/abdollwahab",
    brandName: "m.a.rvector"
  };
  var PRODUCTS = window.VECTOR_PRODUCTS || [];

  /* ------------------------------------------------------------------------
     Utility Helpers
     ------------------------------------------------------------------------ */
  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function buildTelegramLink(message) {
    var base = CONFIG.telegramUrl || "https://t.me/abdollwahab";
    if (!message) return base;
    return base + "?text=" + encodeURIComponent(message);
  }

  function showToast(message) {
    var toast = document.getElementById("vector-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "vector-toast";
      toast.className = "toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(toast._timer);
    toast._timer = setTimeout(function () {
      toast.classList.remove("is-visible");
    }, 2600);
  }

  function copyText(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () {
          showToast(successMsg || "متن با موفقیت کپی شد.");
        },
        function () {
          fallbackCopy(text, successMsg);
        }
      );
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try {
      document.execCommand("copy");
      showToast(successMsg || "متن با موفقیت کپی شد.");
    } catch (e) {
      showToast("کپی خودکار انجام نشد؛ لطفاً دستی کپی کنید.");
    }
    document.body.removeChild(ta);
  }

  function formatMb(mb) {
    if (mb >= 1000) {
      return (mb / 1000).toFixed(1) + " GB";
    }
    return mb + " MB";
  }

  function getProductById(id) {
    for (var i = 0; i < PRODUCTS.length; i++) {
      if (PRODUCTS[i].id === id) return PRODUCTS[i];
    }
    return null;
  }

  /* ------------------------------------------------------------------------
     Resilient Image Fallback (Zero Broken Images)
     ------------------------------------------------------------------------ */
  window.vectorImgFallback = function (imgEl, label) {
    if (!imgEl || !imgEl.parentElement) return;
    var parent = imgEl.parentElement;
    if (imgEl.classList.contains("avatar-img")) {
      var initial = (label || "و").trim().charAt(0);
      var badge = document.createElement("div");
      badge.className = imgEl.className;
      badge.style.display = "flex";
      badge.style.alignItems = "center";
      badge.style.justifyContent = "center";
      badge.style.fontWeight = "700";
      badge.style.fontSize = "14px";
      badge.style.color = "#339BFB";
      badge.style.background = "linear-gradient(135deg, rgba(48,93,227,0.35), rgba(144,3,172,0.35))";
      badge.textContent = initial;
      parent.replaceChild(badge, imgEl);
      return;
    }
    var box = document.createElement("div");
    box.className = "img-fallback";
    box.innerHTML =
      '<span class="material-symbols-outlined icon-xl text-cyan" aria-hidden="true">graphic_eq</span>' +
      "<span>" +
      escapeHtml(label || "m.a.rvector") +
      "</span>";
    parent.replaceChild(box, imgEl);
  };

  /* ------------------------------------------------------------------------
     Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
  function initMobileMenu() {
    var btn = document.getElementById("mobile-menu-btn");
    var drawer = document.getElementById("mobile-menu-drawer");
    if (!btn || !drawer) return;

    function closeDrawer() {
      drawer.classList.remove("is-open");
      btn.setAttribute("aria-expanded", "false");
      var icon = btn.querySelector(".material-symbols-outlined");
      if (icon) icon.textContent = "menu";
    }

    btn.addEventListener("click", function () {
      var willOpen = !drawer.classList.contains("is-open");
      if (willOpen) {
        drawer.classList.add("is-open");
        btn.setAttribute("aria-expanded", "true");
        var icon = btn.querySelector(".material-symbols-outlined");
        if (icon) icon.textContent = "close";
      } else {
        closeDrawer();
      }
    });

    drawer.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        // Delay hiding the drawer so Android browsers/WebViews do not cancel link navigation
        setTimeout(closeDrawer, 180);
      });
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeDrawer();
    });
  }

  /* ------------------------------------------------------------------------
     Web Audio Studio Preview (Zero external audio files required)
     ------------------------------------------------------------------------ */
  var audioCtx = null;
  var audioInterval = null;
  var isPreviewPlaying = false;

  function stopAudioPreview() {
    isPreviewPlaying = false;
    if (audioInterval) {
      clearInterval(audioInterval);
      audioInterval = null;
    }
    if (audioCtx) {
      try {
        audioCtx.close();
      } catch (e) {}
      audioCtx = null;
    }
    var playBtn = document.getElementById("modal-audio-play");
    var eq = document.getElementById("modal-audio-eq");
    if (playBtn) {
      var ic = playBtn.querySelector(".material-symbols-outlined");
      if (ic) ic.textContent = "play_arrow";
      playBtn.setAttribute("aria-label", "پخش پیش‌نمایش صوتی");
    }
    if (eq) eq.classList.add("is-paused");
  }

  function playStudioChordStep(step) {
    if (!audioCtx) return;
    var now = audioCtx.currentTime;
    var chords = [
      [130.81, 196.0, 246.94, 329.63], // Cmaj7
      [110.0, 164.81, 220.0, 261.63],  // Am7
      [146.83, 220.0, 261.63, 329.63], // Dm9
      [98.0, 146.83, 196.0, 293.66]    // Gsus
    ];
    var notes = chords[step % chords.length];
    notes.forEach(function (freq) {
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      var filter = audioCtx.createBiquadFilter();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(820, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.045, now + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 1.2);
    });
  }

  function toggleAudioPreview() {
    if (isPreviewPlaying) {
      stopAudioPreview();
      return;
    }
    var AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      showToast("مرورگر شما از پخش پیش‌نمایش صوتی پشتیبانی نمی‌کند.");
      return;
    }
    audioCtx = new AudioContextClass();
    isPreviewPlaying = true;
    var step = 0;
    playStudioChordStep(step++);
    audioInterval = setInterval(function () {
      if (!isPreviewPlaying) return;
      playStudioChordStep(step++);
    }, 1250);

    var playBtn = document.getElementById("modal-audio-play");
    var eq = document.getElementById("modal-audio-eq");
    if (playBtn) {
      var ic = playBtn.querySelector(".material-symbols-outlined");
      if (ic) ic.textContent = "pause";
      playBtn.setAttribute("aria-label", "توقف پیش‌نمایش صوتی");
    }
    if (eq) eq.classList.remove("is-paused");
  }

  /* ------------------------------------------------------------------------
     Telegram Order Bundle (localStorage)
     ------------------------------------------------------------------------ */
  function loadBundle() {
    try {
      var raw = localStorage.getItem(STORAGE_BUNDLE_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function saveBundle(ids) {
    try {
      localStorage.setItem(STORAGE_BUNDLE_KEY, JSON.stringify(ids));
    } catch (e) {}
  }

  function isInBundle(id) {
    return loadBundle().indexOf(id) !== -1;
  }

  function toggleBundleItem(id) {
    var list = loadBundle();
    var idx = list.indexOf(id);
    var product = getProductById(id);
    if (idx === -1) {
      list.push(id);
      saveBundle(list);
      showToast("«" + (product ? product.title : "فایل") + "» به لیست دریافت تلگرام اضافه شد.");
    } else {
      list.splice(idx, 1);
      saveBundle(list);
      showToast("از لیست دریافت حذف شد.");
    }
    syncBundleUI();
  }

  function removeBundleItem(id) {
    var list = loadBundle().filter(function (item) {
      return item !== id;
    });
    saveBundle(list);
    syncBundleUI();
  }

  function clearBundle() {
    saveBundle([]);
    syncBundleUI();
    showToast("لیست دریافت پاک شد.");
  }

  function buildBundleMessage(items) {
    var lines = [
      "سلام استودیو وکتور (m.a.rvector) 🎧",
      "درخواست دریافت فایل‌های زیر را دارم:",
      ""
    ];
    items.forEach(function (p, i) {
      lines.push((i + 1) + ". " + p.title + " (" + p.sizeLabel + ")");
    });
    lines.push("");
    lines.push("ارسال‌شده از وب‌سایت رسمی m.a.rvector");
    return lines.join("\n");
  }

  function ensureBundleDrawer() {
    if (document.getElementById("bundle-drawer-backdrop")) return;
    var wrap = document.createElement("div");
    wrap.id = "bundle-drawer-backdrop";
    wrap.className = "drawer-backdrop";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.setAttribute("aria-label", "لیست دریافت یکجا از تلگرام");
    wrap.innerHTML =
      '<div class="drawer-panel">' +
      '  <div class="drawer-header">' +
      '    <div>' +
      '      <h2 class="card-title-lg" style="font-size:18px;">لیست دریافت یکجا</h2>' +
      '      <p class="card-body-sm" id="bundle-summary-text">۰ فایل انتخاب‌شده</p>' +
      "    </div>" +
      '    <button type="button" class="mobile-menu-btn" style="display:inline-flex;width:38px;height:38px;" id="bundle-close-btn" aria-label="بستن لیست">' +
      '      <span class="material-symbols-outlined">close</span>' +
      "    </button>" +
      "  </div>" +
      '  <div class="drawer-items" id="bundle-items-list"></div>' +
      '  <div class="drawer-footer">' +
      '    <a id="bundle-telegram-btn" href="https://t.me/abdollwahab" target="_blank" rel="noopener noreferrer" class="btn btn-purple btn-full">' +
      '      <span class="material-symbols-outlined">send</span>' +
      "      <span>ارسال سفارش در تلگرام</span>" +
      "    </a>" +
      '    <div style="display:flex;gap:8px;">' +
      '      <button type="button" id="bundle-copy-btn" class="btn btn-ghost btn-sm" style="flex:1;">کپی متن لیست</button>' +
      '      <button type="button" id="bundle-clear-btn" class="btn btn-ghost btn-sm">پاک کردن</button>' +
      "    </div>" +
      "  </div>" +
      "</div>";
    document.body.appendChild(wrap);

    wrap.addEventListener("click", function (e) {
      if (e.target === wrap) closeBundleDrawer();
    });
    document.getElementById("bundle-close-btn").addEventListener("click", closeBundleDrawer);
    document.getElementById("bundle-clear-btn").addEventListener("click", clearBundle);
    document.getElementById("bundle-copy-btn").addEventListener("click", function () {
      var items = loadBundle().map(getProductById).filter(Boolean);
      if (!items.length) {
        showToast("هنوز فایلی انتخاب نکرده‌اید.");
        return;
      }
      copyText(buildBundleMessage(items), "متن لیست دریافت برای تلگرام کپی شد.");
    });
  }

  function openBundleDrawer() {
    ensureBundleDrawer();
    syncBundleUI();
    var el = document.getElementById("bundle-drawer-backdrop");
    if (el) el.classList.add("is-open");
  }

  function closeBundleDrawer() {
    var el = document.getElementById("bundle-drawer-backdrop");
    if (el) el.classList.remove("is-open");
  }

  function syncBundleUI() {
    var ids = loadBundle();
    var items = ids.map(getProductById).filter(Boolean);

    // Header badge counts
    document.querySelectorAll("[data-bundle-count]").forEach(function (badge) {
      badge.textContent = String(items.length);
      if (items.length === 0) {
        badge.classList.add("is-empty");
      } else {
        badge.classList.remove("is-empty");
      }
    });

    // Add buttons on cards & modal
    document.querySelectorAll("[data-add-bundle]").forEach(function (btn) {
      var id = btn.getAttribute("data-add-bundle");
      var added = ids.indexOf(id) !== -1;
      btn.classList.toggle("is-added", added);
      btn.setAttribute("aria-pressed", added ? "true" : "false");
      var ic = btn.querySelector(".material-symbols-outlined");
      if (ic) ic.textContent = added ? "check" : "add";
      var lbl = btn.querySelector("[data-add-label]");
      if (lbl) lbl.textContent = added ? "در لیست دریافت" : "افزودن به لیست";
    });

    // Drawer contents if present
    var listEl = document.getElementById("bundle-items-list");
    var summaryEl = document.getElementById("bundle-summary-text");
    var tgBtn = document.getElementById("bundle-telegram-btn");
    if (!listEl || !summaryEl || !tgBtn) return;

    var totalMb = items.reduce(function (sum, p) {
      return sum + (p.sizeMb || 0);
    }, 0);

    summaryEl.textContent =
      items.length > 0
        ? items.length + " فایل انتخاب‌شده • مجموع حجم " + formatMb(totalMb)
        : "هنوز فایلی انتخاب نشده است";

    if (!items.length) {
      listEl.innerHTML =
        '<div class="empty-state" style="padding:32px 16px;">' +
        '  <span class="material-symbols-outlined icon-xl text-cyan">folder_zip</span>' +
        '  <p class="card-body-sm">روی دکمه + کارت‌های محصولات کلیک کنید تا چند فایل را یکجا از ربات تلگرام وکتور دریافت کنید.</p>' +
        '  <a href="./products.html" class="btn btn-surface btn-sm">مشاهده آرشیو فایل‌ها</a>' +
        "</div>";
      tgBtn.href = CONFIG.telegramUrl;
      return;
    }

    listEl.innerHTML = items
      .map(function (p) {
        return (
          '<div class="bundle-item">' +
          '  <div class="bundle-item-info">' +
          '    <span class="bundle-item-title' + (p.isLtrTitle ? ' font-brand ltr' : '') + '">' + escapeHtml(p.title) + "</span>" +
          '    <span class="font-mono text-muted ltr" style="font-size:11px;text-align:right;">' + escapeHtml(p.sizeLabel) + "</span>" +
          "  </div>" +
          '  <button type="button" class="bundle-remove" data-remove-bundle="' + escapeHtml(p.id) + '" aria-label="حذف ' + escapeHtml(p.title) + '">' +
          '    <span class="material-symbols-outlined icon-sm">delete</span>' +
          "  </button>" +
          "</div>"
        );
      })
      .join("");

    listEl.querySelectorAll("[data-remove-bundle]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        removeBundleItem(btn.getAttribute("data-remove-bundle"));
      });
    });

    tgBtn.href = buildTelegramLink(buildBundleMessage(items));
  }

  /* ------------------------------------------------------------------------
     Product Quick-View & Direct Telegram Ordering Modal
     ------------------------------------------------------------------------ */
  function ensureProductModal() {
    if (document.getElementById("product-modal-backdrop")) return;
    var backdrop = document.createElement("div");
    backdrop.id = "product-modal-backdrop";
    backdrop.className = "modal-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-labelledby", "modal-product-title");
    backdrop.innerHTML = '<div class="modal-dialog" id="product-modal-dialog"></div>';
    document.body.appendChild(backdrop);

    backdrop.addEventListener("click", function (e) {
      if (e.target === backdrop) closeProductModal();
    });
  }

  function closeProductModal() {
    stopAudioPreview();
    var backdrop = document.getElementById("product-modal-backdrop");
    if (backdrop) backdrop.classList.remove("is-open");
  }

  function openProductModal(id) {
    var p = getProductById(id);
    if (!p) return;
    ensureProductModal();
    stopAudioPreview();

    var orderText =
      "سلام استودیو وکتور 🎧\nدرخواست دریافت فایل زیر را دارم:\n• " +
      p.title +
      "\n• دسته‌بندی: " +
      p.categoryLabel +
      "\n• مشخصات: " +
      p.sizeLabel;
    var tgUrl = buildTelegramLink(orderText);
    var accentClass = p.accent === "magenta" ? "magenta" : "cyan";
    var inList = isInBundle(p.id);

    var audioHtml = p.hasAudioPreview
      ? '<div class="preview-player">' +
        '  <button type="button" class="preview-play-btn" id="modal-audio-play" aria-label="پخش پیش‌نمایش صوتی">' +
        '    <span class="material-symbols-outlined">play_arrow</span>' +
        "  </button>" +
        '  <div style="flex:1;min-width:0;">' +
        '    <div style="font-size:13px;font-weight:600;color:var(--on-surface);">پیش‌نمایش استودیویی صدا</div>' +
        '    <div class="font-mono text-cyan ltr" style="font-size:11px;text-align:right;">' + escapeHtml(p.audioMeta || "24-bit • 96kHz") + "</div>" +
        "  </div>" +
        '  <div class="eq-bars is-paused" id="modal-audio-eq" style="width:72px;" aria-hidden="true">' +
        '    <span class="eq-bar"></span><span class="eq-bar"></span><span class="eq-bar"></span><span class="eq-bar"></span><span class="eq-bar"></span><span class="eq-bar"></span>' +
        "  </div>" +
        "</div>"
      : "";

    var dialog = document.getElementById("product-modal-dialog");
    dialog.innerHTML =
      '<div class="modal-media">' +
      '  <img src="' + escapeHtml(p.image) + '" alt="' + escapeHtml(p.title) + '" referrerpolicy="no-referrer" onerror="vectorImgFallback(this, \'' + escapeHtml(p.title) + '\')">' +
      '  <span class="card-tag ' + accentClass + '">' + escapeHtml(p.categoryLabel) + "</span>" +
      '  <button type="button" class="modal-close" id="modal-close-btn" aria-label="بستن پنجره">' +
      '    <span class="material-symbols-outlined">close</span>' +
      "  </button>" +
      "</div>" +
      '<div class="modal-body">' +
      '  <div>' +
      '    <h2 id="modal-product-title" class="section-title' + (p.isLtrTitle ? ' font-brand ltr' : '') + '" style="font-size:24px;margin-bottom:8px;text-align:right;">' + escapeHtml(p.title) + "</h2>" +
      '    <p class="section-subtitle">' + escapeHtml(p.fullDescription) + "</p>" +
      "  </div>" +
      audioHtml +
      '  <div class="spec-grid">' +
      '    <div class="spec-item"><span class="spec-label">حجم و نوع</span><span class="spec-value font-mono ltr" style="text-align:right;">' + escapeHtml(formatMb(p.sizeMb)) + "</span></div>" +
      '    <div class="spec-item"><span class="spec-label">فرمت فایل</span><span class="spec-value">' + escapeHtml(p.format) + "</span></div>" +
      '    <div class="spec-item"><span class="spec-label">نسخه</span><span class="spec-value font-mono ltr" style="text-align:right;">' + escapeHtml(p.version) + "</span></div>" +
      '    <div class="spec-item"><span class="spec-label">سازگاری</span><span class="spec-value">' + escapeHtml(p.compatibility) + "</span></div>" +
      "  </div>" +
      '  <div>' +
      '    <h3 style="font-size:14px;font-weight:600;margin-bottom:10px;color:var(--on-surface);">محتویات پکیج</h3>' +
      '    <ul class="include-list">' +
      p.includes
        .map(function (inc) {
          return (
            '<li><span class="material-symbols-outlined icon-sm text-' +
            accentClass +
            '" aria-hidden="true">check_circle</span><span>' +
            escapeHtml(inc) +
            "</span></li>"
          );
        })
        .join("") +
      "    </ul>" +
      "  </div>" +
      '  <div style="display:flex;flex-wrap:wrap;gap:10px;padding-top:8px;border-top:1px solid var(--outline-variant);">' +
      '    <a href="' + escapeHtml(tgUrl) + '" target="_blank" rel="noopener noreferrer" class="btn btn-primary" style="flex:1;">' +
      '      <span class="material-symbols-outlined">send</span>' +
      "      <span>دریافت سریع از تلگرام</span>" +
      "    </a>" +
      '    <button type="button" class="btn btn-secondary' + (inList ? " is-added" : "") + '" data-add-bundle="' + escapeHtml(p.id) + '">' +
      '      <span class="material-symbols-outlined">' + (inList ? "check" : "add") + "</span>" +
      '      <span data-add-label>' + (inList ? "در لیست دریافت" : "افزودن به لیست") + "</span>" +
      "    </button>" +
      '    <button type="button" class="btn btn-ghost btn-sm" id="modal-copy-order">کپی پیام</button>' +
      "  </div>" +
      "</div>";

    document.getElementById("modal-close-btn").addEventListener("click", closeProductModal);
    document.getElementById("modal-copy-order").addEventListener("click", function () {
      copyText(orderText, "متن سفارش برای ارسال در تلگرام کپی شد.");
    });

    var addBtn = dialog.querySelector("[data-add-bundle]");
    if (addBtn) {
      addBtn.addEventListener("click", function () {
        toggleBundleItem(p.id);
      });
    }

    var playBtn = document.getElementById("modal-audio-play");
    if (playBtn) {
      playBtn.addEventListener("click", toggleAudioPreview);
    }

    document.getElementById("product-modal-backdrop").classList.add("is-open");
  }

  /* ------------------------------------------------------------------------
     Card Renderer (Used on Products Page)
     ------------------------------------------------------------------------ */
  function renderProductCardHtml(p) {
    var accent = p.accent === "magenta" ? "magenta" : "cyan";
    var inList = isInBundle(p.id);
    return (
      '<article class="product-card accent-' + accent + '">' +
      "  <div>" +
      '    <div class="product-thumb">' +
      '      <img src="' + escapeHtml(p.image) + '" alt="' + escapeHtml(p.title) + '" loading="lazy" referrerpolicy="no-referrer" onerror="vectorImgFallback(this, \'' + escapeHtml(p.title) + '\')">' +
      '      <span class="card-tag ' + accent + '">' + escapeHtml(p.categoryLabel) + "</span>" +
      '      <span class="card-size-pill tabular-nums">' + escapeHtml(formatMb(p.sizeMb)) + "</span>" +
      "    </div>" +
      '    <div class="product-body">' +
      '      <h3 class="card-title-lg' + (p.isLtrTitle ? ' font-brand ltr' : '') + '" style="text-align:right;">' + escapeHtml(p.title) + "</h3>" +
      '      <p class="card-body-sm">' + escapeHtml(p.description) + "</p>" +
      "    </div>" +
      "  </div>" +
      '  <footer class="product-footer">' +
      '    <span class="product-type">' +
      '      <span class="material-symbols-outlined icon-md text-' + accent + '" aria-hidden="true">menu_book</span>' +
      "      <span>" + escapeHtml(p.typeLabel) + "</span>" +
      "    </span>" +
      '    <div class="product-actions">' +
      '      <button type="button" class="icon-btn-add' + (inList ? " is-added" : "") + '" data-add-bundle="' + escapeHtml(p.id) + '" title="افزودن به لیست دریافت یکجا" aria-label="افزودن ' + escapeHtml(p.title) + ' به لیست دریافت">' +
      '        <span class="material-symbols-outlined icon-sm">' + (inList ? "check" : "add") + "</span>" +
      "      </button>" +
      '      <button type="button" class="btn btn-surface btn-sm" data-view-product="' + escapeHtml(p.id) + '">مشاهده</button>' +
      "    </div>" +
      "  </footer>" +
      "</article>"
    );
  }

  /* ------------------------------------------------------------------------
     Products Catalog Page Controller (products.html)
     ------------------------------------------------------------------------ */
  function initProductsPage() {
    var grid = document.getElementById("catalog-grid");
    if (!grid) return;

    var searchInput = document.getElementById("catalog-search");
    var sortSelect = document.getElementById("catalog-sort");
    var chips = document.querySelectorAll("[data-filter-cat]");
    var countEl = document.getElementById("catalog-count");
    var resetBtn = document.getElementById("catalog-reset-btn");

    var params = new URLSearchParams(window.location.search);
    var activeCat = params.get("category") || "all";
    var validCats = ["all", "music", "video", "ai", "courses", "renders"];
    if (validCats.indexOf(activeCat) === -1) activeCat = "all";

    function setActiveChip(cat) {
      chips.forEach(function (chip) {
        var isMatch = chip.getAttribute("data-filter-cat") === cat;
        chip.classList.toggle("active", isMatch);
        chip.setAttribute("aria-pressed", isMatch ? "true" : "false");
      });
    }

    function applyFilters() {
      var q = (searchInput ? searchInput.value : "").trim().toLowerCase();
      var sortBy = sortSelect ? sortSelect.value : "featured";

      var list = PRODUCTS.filter(function (p) {
        var matchCat = activeCat === "all" || p.category === activeCat;
        if (!matchCat) return false;
        if (!q) return true;
        var haystack = (
          p.title +
          " " +
          p.description +
          " " +
          p.categoryLabel +
          " " +
          p.format +
          " " +
          p.compatibility
        ).toLowerCase();
        return haystack.indexOf(q) !== -1;
      });

      list.sort(function (a, b) {
        if (sortBy === "newest") return b.dateOrder - a.dateOrder;
        if (sortBy === "popular") return a.popularRank - b.popularRank;
        if (sortBy === "size-asc") return a.sizeMb - b.sizeMb;
        if (sortBy === "size-desc") return b.sizeMb - a.sizeMb;
        return (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || a.popularRank - b.popularRank;
      });

      if (countEl) {
        countEl.textContent = "نمایش " + list.length + " مورد از " + PRODUCTS.length + " فایل استودیو";
      }

      if (resetBtn) {
        resetBtn.style.display = activeCat !== "all" || q ? "inline-flex" : "none";
      }

      if (!list.length) {
        grid.innerHTML =
          '<div class="empty-state" style="grid-column:1/-1;">' +
          '  <span class="material-symbols-outlined icon-xl text-cyan">search_off</span>' +
          '  <h3 class="card-title-lg">نتیجه‌ای پیدا نشد</h3>' +
          '  <p class="card-body-sm">فایلی با عبارت جستجو یا دسته‌بندی انتخابی یافت نشد. فیلترها را بازنشانی کنید.</p>' +
          '  <button type="button" class="btn btn-primary btn-sm" id="empty-reset-trigger">نمایش همه فایل‌ها</button>' +
          "</div>";
        var emptyReset = document.getElementById("empty-reset-trigger");
        if (emptyReset) {
          emptyReset.addEventListener("click", resetAll);
        }
        return;
      }

      grid.innerHTML = list.map(renderProductCardHtml).join("");
    }

    function resetAll() {
      activeCat = "all";
      if (searchInput) searchInput.value = "";
      if (sortSelect) sortSelect.value = "featured";
      setActiveChip("all");
      applyFilters();
    }

    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        activeCat = chip.getAttribute("data-filter-cat") || "all";
        setActiveChip(activeCat);
        applyFilters();
      });
    });

    if (searchInput) searchInput.addEventListener("input", applyFilters);
    if (sortSelect) sortSelect.addEventListener("change", applyFilters);
    if (resetBtn) resetBtn.addEventListener("click", resetAll);

    setActiveChip(activeCat);
    applyFilters();
  }

  /* ------------------------------------------------------------------------
     Contact & Work Submission Form (contact.html)
     ------------------------------------------------------------------------ */
  function initContactPage() {
    var form = document.getElementById("vector-contact-form");
    if (!form) return;

    var params = new URLSearchParams(window.location.search);
    var reqType = params.get("type");
    var typeSelect = document.getElementById("field-type");
    if (typeSelect && reqType) {
      var opt = typeSelect.querySelector('option[value="' + reqType + '"]');
      if (opt) typeSelect.value = reqType;
    }

    var successBox = document.getElementById("contact-success-box");
    var successTgLink = document.getElementById("contact-telegram-link");
    var successCopyBtn = document.getElementById("contact-copy-msg");
    var lastMessage = "";

    function setError(groupId, show) {
      var grp = document.getElementById(groupId);
      if (grp) grp.classList.toggle("has-error", show);
    }

    function renderRecentRequests() {
      var holder = document.getElementById("recent-requests-list");
      var section = document.getElementById("recent-requests-card");
      if (!holder || !section) return;
      var items = [];
      try {
        items = JSON.parse(localStorage.getItem(STORAGE_REQUESTS_KEY) || "[]");
      } catch (e) {
        items = [];
      }
      if (!items.length) {
        section.style.display = "none";
        return;
      }
      section.style.display = "flex";
      holder.innerHTML = items
        .slice(0, 3)
        .map(function (item) {
          return (
            '<div class="channel-row">' +
            '  <div style="min-width:0;">' +
            '    <div style="font-size:13px;font-weight:600;color:var(--on-surface);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + escapeHtml(item.title) + "</div>" +
            '    <div class="card-body-sm" style="font-size:11px;">' + escapeHtml(item.typeLabel) + " • " + escapeHtml(item.date) + "</div>" +
            "  </div>" +
            '  <a href="' + escapeHtml(buildTelegramLink(item.message)) + '" target="_blank" rel="noopener noreferrer" class="btn btn-surface btn-sm">تلگرام</a>' +
            "</div>"
          );
        })
        .join("");
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var nameVal = document.getElementById("field-name").value.trim();
      var tgVal = document.getElementById("field-telegram").value.trim();
      var typeVal = typeSelect.value;
      var typeLabel = typeSelect.options[typeSelect.selectedIndex].text;
      var titleVal = document.getElementById("field-title").value.trim();
      var linkVal = document.getElementById("field-link").value.trim();
      var msgVal = document.getElementById("field-message").value.trim();

      var valid = true;
      setError("grp-name", nameVal.length < 2);
      if (nameVal.length < 2) valid = false;

      var cleanTg = tgVal.replace(/^@/, "");
      setError("grp-telegram", cleanTg.length < 3);
      if (cleanTg.length < 3) valid = false;

      setError("grp-title", titleVal.length < 2);
      if (titleVal.length < 2) valid = false;

      setError("grp-message", msgVal.length < 8);
      if (msgVal.length < 8) valid = false;

      if (!valid) {
        showToast("لطفاً فیلدهای مشخص‌شده را کامل کنید.");
        return;
      }

      var lines = [
        "سلام استودیو وکتور (m.a.rvector)",
        "نوع پیام: " + typeLabel,
        "نام: " + nameVal,
        "آیدی تلگرام: @" + cleanTg,
        "عنوان اثر / فایل: " + titleVal
      ];
      if (linkVal) lines.push("لینک فایل / نمونه کار: " + linkVal);
      lines.push("توضیحات: " + msgVal);
      lastMessage = lines.join("\n");

      if (successTgLink) successTgLink.href = buildTelegramLink(lastMessage);
      if (successBox) {
        successBox.classList.add("is-visible");
        successBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }

      try {
        var existing = JSON.parse(localStorage.getItem(STORAGE_REQUESTS_KEY) || "[]");
        existing.unshift({
          title: titleVal,
          typeLabel: typeLabel,
          date: new Date().toLocaleDateString("fa-IR"),
          message: lastMessage
        });
        localStorage.setItem(STORAGE_REQUESTS_KEY, JSON.stringify(existing.slice(0, 5)));
      } catch (err) {}

      renderRecentRequests();
      showToast("پیام شما آماده ارسال مستقیم در تلگرام است.");
    });

    if (successCopyBtn) {
      successCopyBtn.addEventListener("click", function () {
        if (lastMessage) {
          copyText(lastMessage, "متن پیام با موفقیت کپی شد.");
        }
      });
    }

    renderRecentRequests();
  }

  /* ------------------------------------------------------------------------
     Android-Reliable Telegram Download & Deep-Link Handler
     ------------------------------------------------------------------------ */
  function isAndroidDevice() {
    return /Android/i.test(navigator.userAgent || "");
  }

  function parseTelegramHttpsUrl(url) {
    var domain = CONFIG.telegramUsername || "abdollwahab";
    var text = "";
    try {
      var parsed = new URL(url, window.location.origin);
      var pathParts = parsed.pathname.replace(/^\/+/, "").split("/");
      if (pathParts[0]) domain = pathParts[0];
      text = parsed.searchParams.get("text") || "";
    } catch (e) {}
    return { domain: domain, text: text };
  }

  function buildTelegramDeepLink(httpsUrl) {
    var info = parseTelegramHttpsUrl(httpsUrl);
    var deep = "tg://resolve?domain=" + encodeURIComponent(info.domain);
    if (info.text) {
      deep += "&text=" + encodeURIComponent(info.text);
    }
    return deep;
  }

  function closeTelegramFallbackModal() {
    var el = document.getElementById("tg-fallback-backdrop");
    if (el) el.classList.remove("is-open");
  }

  function openTelegramFallbackModal(httpsUrl, deepLink) {
    var info = parseTelegramHttpsUrl(httpsUrl);
    var backdrop = document.getElementById("tg-fallback-backdrop");
    if (!backdrop) {
      backdrop = document.createElement("div");
      backdrop.id = "tg-fallback-backdrop";
      backdrop.className = "modal-backdrop";
      backdrop.setAttribute("role", "dialog");
      backdrop.setAttribute("aria-modal", "true");
      backdrop.setAttribute("aria-label", "گزینه‌های دریافت فایل از تلگرام");
      backdrop.innerHTML = '<div class="modal-dialog" id="tg-fallback-dialog" style="max-width:28rem;"></div>';
      document.body.appendChild(backdrop);
      backdrop.addEventListener("click", function (e) {
        if (e.target === backdrop) closeTelegramFallbackModal();
      });
    }

    var dialog = document.getElementById("tg-fallback-dialog");
    var hasText = Boolean(info.text);
    dialog.innerHTML =
      '<div class="modal-body" style="gap:14px;">' +
      '  <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">' +
      '    <div style="display:flex;align-items:center;gap:10px;">' +
      '      <div class="bot-avatar" style="width:38px;height:38px;">' +
      '        <span class="material-symbols-outlined icon-md" aria-hidden="true">download</span>' +
      "      </div>" +
      "      <div>" +
      '        <h2 style="font-size:17px;font-weight:700;color:var(--on-surface);">دریافت فایل در تلگرام</h2>' +
      '        <p class="font-mono text-cyan ltr" style="font-size:12px;text-align:right;">@' + escapeHtml(info.domain) + "</p>" +
      "      </div>" +
      "    </div>" +
      '    <button type="button" class="mobile-menu-btn" id="tg-fallback-close" style="display:inline-flex;width:38px;height:38px;" aria-label="بستن">' +
      '      <span class="material-symbols-outlined">close</span>' +
      "    </button>" +
      "  </div>" +
      '  <p class="card-body-sm">اگر اپلیکیشن تلگرام به‌صورت خودکار باز نشد، یکی از روش‌های زیر را انتخاب کنید:</p>' +
      '  <div style="display:flex;flex-direction:column;gap:10px;">' +
      '    <a href="' + escapeHtml(deepLink) + '" data-direct-web="1" class="btn btn-primary btn-full">' +
      '      <span class="material-symbols-outlined icon-md" aria-hidden="true">send</span>' +
      "      <span>باز کردن در اپ تلگرام</span>" +
      "    </a>" +
      '    <a href="' + escapeHtml(httpsUrl) + '" target="_blank" rel="noopener noreferrer" data-direct-web="1" class="btn btn-secondary btn-full">' +
      '      <span class="material-symbols-outlined icon-md text-cyan" aria-hidden="true">open_in_new</span>' +
      "      <span>باز کردن لینک در مرورگر</span>" +
      "    </a>" +
      '    <div style="display:flex;gap:8px;">' +
      '      <button type="button" id="tg-fallback-copy-id" class="btn btn-ghost btn-sm" style="flex:1;">کپی آیدی @' + escapeHtml(info.domain) + "</button>" +
      (hasText
        ? '<button type="button" id="tg-fallback-copy-msg" class="btn btn-ghost btn-sm" style="flex:1;">کپی متن سفارش</button>'
        : '<button type="button" id="tg-fallback-copy-link" class="btn btn-ghost btn-sm" style="flex:1;">کپی لینک کانال</button>') +
      "    </div>" +
      "  </div>" +
      "</div>";

    document.getElementById("tg-fallback-close").addEventListener("click", closeTelegramFallbackModal);
    document.getElementById("tg-fallback-copy-id").addEventListener("click", function () {
      copyText("@" + info.domain, "آیدی @" + info.domain + " کپی شد.");
    });
    var copyMsgBtn = document.getElementById("tg-fallback-copy-msg");
    if (copyMsgBtn) {
      copyMsgBtn.addEventListener("click", function () {
        copyText(info.text, "متن سفارش کپی شد.");
      });
    }
    var copyLinkBtn = document.getElementById("tg-fallback-copy-link");
    if (copyLinkBtn) {
      copyLinkBtn.addEventListener("click", function () {
        copyText(httpsUrl, "لینک تلگرام کپی شد.");
      });
    }

    backdrop.classList.add("is-open");
  }

  function handleAndroidTelegramClick(httpsUrl) {
    var deepLink = buildTelegramDeepLink(httpsUrl);
    var appOpened = false;

    function markOpened() {
      appOpened = true;
      cleanup();
    }

    function onVisibilityChange() {
      if (document.hidden) markOpened();
    }

    function cleanup() {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pagehide", markOpened);
      window.removeEventListener("blur", markOpened);
    }

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pagehide", markOpened);
    window.addEventListener("blur", markOpened);

    // Trigger native Telegram client inside the user gesture
    var a = document.createElement("a");
    a.href = deepLink;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    setTimeout(function () {
      cleanup();
      if (!appOpened) {
        openTelegramFallbackModal(httpsUrl, deepLink);
      }
    }, 850);
  }

  /* ------------------------------------------------------------------------
     Global Delegated Event Listeners
     ------------------------------------------------------------------------ */
  function initGlobalEvents() {
    document.addEventListener("click", function (e) {
      var viewBtn = e.target.closest("[data-view-product]");
      if (viewBtn) {
        e.preventDefault();
        openProductModal(viewBtn.getAttribute("data-view-product"));
        return;
      }

      var addBtn = e.target.closest("[data-add-bundle]");
      if (addBtn) {
        e.preventDefault();
        toggleBundleItem(addBtn.getAttribute("data-add-bundle"));
        return;
      }

      var openDrawerBtn = e.target.closest("[data-open-bundle]");
      if (openDrawerBtn) {
        e.preventDefault();
        openBundleDrawer();
        return;
      }

      var copyBtn = e.target.closest("[data-copy-text]");
      if (copyBtn) {
        e.preventDefault();
        copyText(
          copyBtn.getAttribute("data-copy-text"),
          copyBtn.getAttribute("data-copy-msg") || "کپی شد!"
        );
        return;
      }

      var tgLink = e.target.closest('a[href^="https://t.me/"]');
      if (tgLink && isAndroidDevice() && !tgLink.hasAttribute("data-direct-web")) {
        e.preventDefault();
        handleAndroidTelegramClick(tgLink.href);
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        closeProductModal();
        closeBundleDrawer();
        closeTelegramFallbackModal();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", function () {
    initMobileMenu();
    initGlobalEvents();
    initProductsPage();
    initContactPage();
    syncBundleUI();
  });
})();
