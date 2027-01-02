/**
 * Hana House Chiang Khong — Isolated Social Proof Review Popup (v3.1 Final Audited)
 * - Strictly isolated module (zero edits to style.css / i18n.js / gtag / JSON-LD)
 * - Fetches reviews/reviews-log.json (fails silently on error)
 * - Displays ONLY production_gate_status === "approved" & 100% verbatim original text
 * - Final Audit Fixes:
 *   * Breakpoint synced to <=768px (matches #mobileActionBar in style.css)
 *   * Clean canonical Agoda URL (aligned with index.html canonical link)
 *   * Real DOM overflow check for "Tap to read full" badge
 *   * Horizontal-only swipe-to-dismiss (zero conflict with native vertical scroll)
 *   * Focus management + overscroll containment in Bottom Sheet
 */
(function () {
  'use strict';

  if (window.__HH_SP_MOUNTED__) return;
  window.__HH_SP_MOUNTED__ = true;

  var CONFIG = {
    logUrl: 'reviews/reviews-log.json',
    initialDelayMs: 12000,
    mobileActivateDelayMs: 1800,
    displayMs: 6000,
    intervalMs: 25000,
    maxPerSession: 4,
    storageKey: 'hh_sp_dismissed_v3'
  };

  try {
    if (sessionStorage.getItem(CONFIG.storageKey) === '1') return;
  } catch (e) {}

  // Lightweight UI Chrome i18n ONLY (review text itself is NEVER translated)
  var UI_LABELS = {
    th: {
      tapMore: 'แตะอ่านต้นฉบับเต็ม ↗',
      closeToast: 'ปิดการแจ้งเตือนรีวิว',
      closeSheet: 'ปิดหน้าต่างรีวิวเต็ม',
      verified: 'Verified Stay',
      verifyOn: 'ตรวจสอบรีวิวจริงบน '
    },
    en: {
      tapMore: 'Tap to read full ↗',
      closeToast: 'Dismiss review notification',
      closeSheet: 'Close full review',
      verified: 'Verified Stay',
      verifyOn: 'Verify review on '
    },
    zh: {
      tapMore: '点击查看完整评价 ↗',
      closeToast: '关闭评价提示',
      closeSheet: '关闭完整评价',
      verified: '已验证入住',
      verifyOn: '查看真实评价 · '
    }
  };

  var PLATFORM_LOGOS = {
    google: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"/></svg>',
    agoda: '<svg viewBox="0 0 120 72" aria-hidden="true"><g fill="none" stroke="#1F1F1F" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="27" r="7.5"/><path d="M23.5 27v7.5"/><circle cx="38" cy="27" r="7.5"/><path d="M45.5 27v9a7.5 7.5 0 0 1-13 5"/><circle cx="60" cy="27" r="7.5"/><circle cx="82" cy="27" r="7.5"/><path d="M89.5 11.5v23"/><circle cx="104" cy="27" r="7.5"/><path d="M111.5 27v7.5"/></g><circle cx="16" cy="56" r="5.5" fill="#EE2225"/><circle cx="38" cy="56" r="5.5" fill="#F69E1D"/><circle cx="60" cy="56" r="5.5" fill="#19AC5B"/><circle cx="82" cy="56" r="5.5" fill="#814FA0"/><circle cx="104" cy="56" r="5.5" fill="#0099D8"/></svg>',
    trip: '<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="#2346FF"/><path fill="#FFFFFF" d="M15 34.4h20.8v5.6h-7.3v20.2h-6.2V40H15v-5.6z"/><path fill="#FFFFFF" d="M35.4 42.6h5.5v3.2c1.2-2.2 3.2-3.5 6.1-3.5h.6v5.8h-.9c-3.4 0-5.5 1.8-5.5 5.4v6.7h-5.8V42.6z"/><circle cx="52.7" cy="36.5" r="3.2" fill="#FFFFFF"/><rect x="49.8" y="42.6" width="5.8" height="17.6" fill="#FFFFFF"/><path fill="#FFFFFF" fill-rule="evenodd" d="M59.8 42.6h5.6v2.2c1.4-1.7 3.5-2.6 6-2.6 4.9 0 8.6 3.9 8.6 9.2s-3.7 9.2-8.6 9.2c-2.4 0-4.4-.9-5.8-2.4v10.2h-5.8V42.6zm10 4.2c-2.6 0-4.5 2-4.5 4.6s1.9 4.6 4.5 4.6 4.5-2 4.5-4.6-1.9-4.6-4.5-4.6z"/><circle cx="86.5" cy="57.5" r="3.7" fill="#FFB400"/></svg>',
    booking: '<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7" fill="#003580"/><text x="14.5" y="22.5" text-anchor="middle" font-family="Inter,sans-serif" font-weight="800" font-size="18" fill="#ffffff">B</text><circle cx="23.5" cy="21" r="2.2" fill="#009FE3"/></svg>'
  };

  var DEFAULT_URLS = {
    agoda: 'https://www.agoda.com/th-th/hana-house/hotel/chiang-rai-th.html?cid=1844104',
    trip: 'https://th.trip.com/hotels/cityname-hotel-detail-134177114/hotelname/',
    google: 'https://maps.google.com/?q=20.2194436,100.3975142'
  };

  function getLangKey() {
    var raw = (document.documentElement.lang || 'th').toLowerCase();
    if (raw.indexOf('en') === 0) return 'en';
    if (raw.indexOf('zh') === 0) return 'zh';
    return 'th';
  }

  function getLabels() {
    return UI_LABELS[getLangKey()] || UI_LABELS.th;
  }

  function resolveLogoKey(platform) {
    var p = String(platform || '').toLowerCase();
    if (p.indexOf('agoda') !== -1) return 'agoda';
    if (p.indexOf('trip') !== -1) return 'trip';
    if (p.indexOf('booking') !== -1) return 'booking';
    return 'google';
  }

  function formatScore(rating, scale) {
    if (rating === null || rating === undefined || !scale) return '';
    var rStr = Number(rating) % 1 === 0 ? String(Number(rating)) : String(rating);
    return rStr + '/' + scale;
  }

  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function matchesLang(reviewLang, langKey) {
    var r = String(reviewLang || '').toLowerCase();
    if (!r || !langKey) return false;
    return r === langKey || r.indexOf(langKey + '-') === 0;
  }

  function buildQueue(list, langKey) {
    var primary = [];
    var fallback = [];
    for (var i = 0; i < list.length; i++) {
      if (matchesLang(list[i].original_language, langKey)) {
        primary.push(list[i]);
      } else {
        fallback.push(list[i]);
      }
    }
    return shuffle(primary).concat(shuffle(fallback));
  }

  function isUserTyping() {
    var el = document.activeElement;
    if (!el || el.id === 'lang-switcher') return false;
    var tag = (el.tagName || '').toUpperCase();
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || !!el.isContentEditable;
  }

  function isDrawerOpen() {
    return document.body && document.body.classList.contains('nav-open');
  }

  function buildMarkup() {
    var wrap = document.createElement('div');
    wrap.innerHTML = [
      '<div id="hh-social-proof" role="status" aria-live="polite" aria-hidden="true">',
      '  <div id="hh-sp-inner">',
      '    <div id="hh-sp-logo-wrap">',
      '      <div id="hh-sp-logo-box"></div>',
      '      <span id="hh-sp-verified" aria-hidden="true">',
      '        <svg viewBox="0 0 16 16" fill="none" width="10" height="10"><path d="M3.5 8.5L6.5 11.5L12.5 5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      '      </span>',
      '    </div>',
      '    <div id="hh-sp-content">',
      '      <div id="hh-sp-meta"><span id="hh-sp-stars" aria-hidden="true">★★★★★</span><span id="hh-sp-score"></span><span id="hh-sp-sub"></span></div>',
      '      <p id="hh-sp-body"><span id="hh-sp-author"></span> <span id="hh-sp-quote"></span></p>',
      '      <span id="hh-sp-more"></span>',
      '    </div>',
      '  </div>',
      '  <button id="hh-sp-close" type="button" tabindex="-1"><span id="hh-sp-close-icon" aria-hidden="true">&times;</span></button>',
      '  <div id="hh-sp-track"><div id="hh-sp-bar"></div></div>',
      '</div>',
      '<div id="hh-sp-sheet" role="dialog" aria-modal="true" aria-labelledby="hh-sp-sh-author" aria-hidden="true">',
      '  <div id="hh-sp-sheet-panel">',
      '    <div id="hh-sp-sheet-handle" aria-hidden="true"></div>',
      '    <div id="hh-sp-sheet-head">',
      '      <div id="hh-sp-sheet-head-left">',
      '        <div id="hh-sp-sh-logo"></div>',
      '        <div style="min-width:0;">',
      '          <div id="hh-sp-sh-author"></div>',
      '          <div id="hh-sp-sh-meta"></div>',
      '        </div>',
      '      </div>',
      '      <button id="hh-sp-sh-close" type="button">&times;</button>',
      '    </div>',
      '    <div id="hh-sp-sheet-scroll">',
      '      <div id="hh-sp-sh-title"></div>',
      '      <p id="hh-sp-sheet-body"></p>',
      '      <div id="hh-sp-sh-footmeta">',
      '        <span id="hh-sp-sh-badge"></span>',
      '      </div>',
      '    </div>',
      '    <a id="hh-sp-sheet-cta" href="#" target="_blank" rel="noopener noreferrer"></a>',
      '  </div>',
      '</div>'
    ].join('');

    while (wrap.firstChild) {
      document.body.appendChild(wrap.firstChild);
    }
  }

  function mountWidget(reviews, platformUrls) {
    if (!reviews.length || !document.body) return;
    buildMarkup();

    var box = document.getElementById('hh-social-proof');
    var bodyEl = document.getElementById('hh-sp-body');
    var bar = document.getElementById('hh-sp-bar');
    var closeBtn = document.getElementById('hh-sp-close');
    var moreEl = document.getElementById('hh-sp-more');
    var sheet = document.getElementById('hh-sp-sheet');
    var sheetCloseBtn = document.getElementById('hh-sp-sh-close');
    var sheetCta = document.getElementById('hh-sp-sheet-cta');

    if (!box || !bodyEl || !bar || !closeBtn || !sheet) return;

    var currentLang = getLangKey();
    var queue = buildQueue(reviews, currentLang);
    var shownIds = {};
    var idx = 0;
    var shown = 0;
    var activeRev = null;
    var hideTimer = null;
    var nextTimer = null;
    var topRaf = null;
    var remainingMs = CONFIG.displayMs;
    var startedAt = 0;
    var isVisible = false;
    var isPaused = false;
    var sheetOpen = false;
    var dismissed = false;
    var lastFocusedEl = null;

    function syncChromeLabels() {
      var L = getLabels();
      moreEl.textContent = L.tapMore;
      closeBtn.setAttribute('aria-label', L.closeToast);
      sheetCloseBtn.setAttribute('aria-label', L.closeSheet);
      document.getElementById('hh-sp-sh-badge').textContent = L.verified;
      if (activeRev) {
        sheetCta.textContent = L.verifyOn + activeRev.platform + ' ↗';
      }
    }

    function onLanguageChange() {
      syncChromeLabels();
      var nextLang = getLangKey();
      if (nextLang !== currentLang) {
        currentLang = nextLang;
        var unshown = [];
        var alreadyShown = [];
        for (var i = 0; i < reviews.length; i++) {
          if (shownIds[reviews[i].log_id]) alreadyShown.push(reviews[i]);
          else unshown.push(reviews[i]);
        }
        queue = buildQueue(unshown, currentLang).concat(buildQueue(alreadyShown, currentLang));
        idx = 0;
      }
    }

    var lastTopPx = -1;
    function syncMobileTopOffset() {
      if (!isMobileBarMode()) return;
      var navbar = document.getElementById('navbar');
      var topPx = 12;
      if (navbar) {
        var rect = navbar.getBoundingClientRect();
        if (rect.bottom > 0) {
          topPx = Math.round(rect.bottom) + 10;
        }
      }
      if (topPx !== lastTopPx) {
        lastTopPx = topPx;
        box.style.setProperty('--hh-sp-mobile-top', topPx + 'px');
      }
    }

    function scheduleTopSync() {
      if (topRaf || !isMobileBarMode()) return;
      topRaf = requestAnimationFrame(function () {
        topRaf = null;
        syncMobileTopOffset();
      });
    }

    function updateOverflowHint(rawText) {
      if (!bodyEl) return;
      var hasNewline = rawText.indexOf('\n') !== -1;
      var isClipped = bodyEl.scrollHeight > bodyEl.clientHeight + 1;
      moreEl.classList.toggle('is-shown', isClipped || hasNewline);
    }

    function setToastVisible(visible) {
      isVisible = visible;
      box.classList.toggle('is-visible', visible);
      box.setAttribute('aria-hidden', visible ? 'false' : 'true');
      closeBtn.tabIndex = visible ? 0 : -1;
    }

    var currentBarRatio = 1;
    var barStartRatio = 1;
    var barTotalMs = CONFIG.displayMs;

    function setBarScale(ratio, durationMs) {
      var clamped = Math.max(0, Math.min(1, ratio));
      bar.style.transitionDuration = durationMs + 'ms';
      bar.style.transform = 'scaleX(' + clamped.toFixed(4) + ') translateZ(0)';
    }

    function scheduleHide(ms, startRatio) {
      clearTimeout(hideTimer);
      remainingMs = ms;
      barTotalMs = ms;
      startedAt = Date.now();
      var ratio = typeof startRatio === 'number'
        ? Math.max(0, Math.min(1, startRatio))
        : Math.max(0, Math.min(1, ms / CONFIG.displayMs));
      barStartRatio = ratio;
      currentBarRatio = ratio;

      setBarScale(ratio, 0);
      // Commit start transform across Blink/WebKit/Gecko before starting GPU transition
      void window.getComputedStyle(bar).transform;

      if (!isPaused && isVisible && !sheetOpen && !document.hidden && !isDrawerOpen()) {
        setBarScale(0, ms);
      }

      hideTimer = setTimeout(function () {
        setToastVisible(false);
        if (!dismissed && shown < CONFIG.maxPerSession) {
          nextTimer = setTimeout(showNext, CONFIG.intervalMs);
        }
      }, ms);
    }

    function pauseTimer() {
      if (!isVisible || isPaused) return;
      isPaused = true;
      clearTimeout(hideTimer);
      var elapsed = Math.max(0, Date.now() - startedAt);
      var fracElapsed = barTotalMs > 0 ? Math.min(1, elapsed / barTotalMs) : 1;
      currentBarRatio = Math.max(0, barStartRatio * (1 - fracElapsed));
      remainingMs = Math.max(900, remainingMs - elapsed);
      setBarScale(currentBarRatio, 0);
    }

    function resumeTimer() {
      if (!isVisible || !isPaused || sheetOpen || document.hidden || isDrawerOpen() || dismissed) return;
      isPaused = false;
      scheduleHide(remainingMs, currentBarRatio);
    }

    function dismissAll() {
      dismissed = true;
      setToastVisible(false);
      clearTimeout(hideTimer);
      clearTimeout(nextTimer);
      try {
        sessionStorage.setItem(CONFIG.storageKey, '1');
      } catch (e) {}
    }

    var activated = false;
    var sheetOpenedAt = 0;

    function isMobileBarMode() {
      var mobileBar = document.getElementById('mobileActionBar');
      if (!mobileBar) return false;
      if (typeof window.matchMedia === 'function') {
        return window.matchMedia('(max-width: 768px)').matches;
      }
      return window.innerWidth <= 768;
    }

    function isMobileBarVisible() {
      var mobileBar = document.getElementById('mobileActionBar');
      return !!(mobileBar && mobileBar.classList.contains('is-visible'));
    }

    function tryActivate(delayMs) {
      if (activated || dismissed) return;
      if (isMobileBarMode() && !isMobileBarVisible()) return;
      activated = true;
      clearTimeout(nextTimer);
      nextTimer = setTimeout(showNext, delayMs);
    }

    function openSheet(r) {
      if (!r) return;
      lastFocusedEl = document.activeElement;
      sheetOpen = true;
      sheetOpenedAt = Date.now();
      pauseTimer();

      var L = getLabels();
      var logoKey = resolveLogoKey(r.platform);
      var shLogo = document.getElementById('hh-sp-sh-logo');
      shLogo.setAttribute('data-platform', logoKey);
      shLogo.innerHTML = PLATFORM_LOGOS[logoKey] || PLATFORM_LOGOS.google;
      document.getElementById('hh-sp-sh-author').textContent = r.author + (r.country ? ' (' + r.country + ')' : '');

      var metaParts = [r.platform, formatScore(r.rating, r.scale), r.date];
      if (r.guest_type) metaParts.push(r.guest_type);
      document.getElementById('hh-sp-sh-meta').textContent = metaParts.filter(Boolean).join(' · ');

      var titleEl = document.getElementById('hh-sp-sh-title');
      if (r.title) {
        titleEl.textContent = '“' + r.title + '”';
        titleEl.style.display = 'block';
      } else {
        titleEl.style.display = 'none';
      }

      document.getElementById('hh-sp-sheet-body').textContent = r.text;
      document.getElementById('hh-sp-sh-badge').textContent = L.verified;

      sheetCta.href = platformUrls[logoKey] || DEFAULT_URLS[logoKey] || DEFAULT_URLS.agoda;
      sheetCta.textContent = L.verifyOn + r.platform + ' ↗';

      sheet.classList.add('is-open');
      sheet.setAttribute('aria-hidden', 'false');
      setTimeout(function () {
        try {
          sheetCloseBtn.focus({ preventScroll: true });
        } catch (e) {
          try { sheetCloseBtn.focus(); } catch (err) {}
        }
      }, 60);
    }

    function closeSheet() {
      if (!sheetOpen) return;
      sheetOpen = false;
      sheet.classList.remove('is-open');
      sheet.setAttribute('aria-hidden', 'true');
      if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
        try { lastFocusedEl.focus({ preventScroll: true }); } catch (e) {
          try { lastFocusedEl.focus(); } catch (err) {}
        }
      }
      lastFocusedEl = null;
      resumeTimer();
    }

    function showNext() {
      if (dismissed || shown >= CONFIG.maxPerSession) return;
      if (shown === 0 && isMobileBarMode() && !isMobileBarVisible()) {
        activated = false;
        return;
      }
      if (document.hidden || isUserTyping() || isDrawerOpen() || sheetOpen) {
        nextTimer = setTimeout(showNext, 4000);
        return;
      }

      var r = queue[idx % queue.length];
      activeRev = r;
      if (r && r.log_id) shownIds[r.log_id] = true;
      var logoKey = resolveLogoKey(r.platform);
      var compact = r.text.replace(/\s*\n\s*/g, ' ');
      var line = r.title ? '“' + r.title + '” — ' + compact : '“' + compact + '”';

      var logoBox = document.getElementById('hh-sp-logo-box');
      logoBox.setAttribute('data-platform', logoKey);
      logoBox.innerHTML = PLATFORM_LOGOS[logoKey] || PLATFORM_LOGOS.google;
      document.getElementById('hh-sp-score').textContent = formatScore(r.rating, r.scale);
      document.getElementById('hh-sp-sub').textContent = '· ' + r.platform + (r.date ? ' · ' + r.date : '');
      document.getElementById('hh-sp-author').textContent = r.author + ':';
      document.getElementById('hh-sp-quote').textContent = line;

      syncChromeLabels();
      syncMobileTopOffset();
      box.style.transform = '';
      box.style.opacity = '';
      isPaused = false;
      setToastVisible(true);
      shown++;
      idx++;

      // Measure real rendered DOM truncation after layout
      requestAnimationFrame(function () {
        updateOverflowHint(r.text);
      });

      scheduleHide(CONFIG.displayMs);
    }

    // Mouse-only hover pause (zero sticky hover on iOS/Android touch)
    box.addEventListener('pointerenter', function (e) {
      if (e.pointerType === 'mouse') pauseTimer();
    });
    box.addEventListener('pointerleave', function (e) {
      if (e.pointerType === 'mouse') resumeTimer();
    });

    // Horizontal-only Swipe-to-Dismiss (never fights native vertical scroll or mobile tap)
    var sx = 0, sy = 0, dx = 0, dy = 0, tracking = false, swipeLocked = false, lastSwipeAt = 0;
    box.addEventListener('pointerdown', function (e) {
      if (e.target === closeBtn || closeBtn.contains(e.target) || !isVisible) return;
      tracking = true;
      swipeLocked = false;
      dx = 0;
      dy = 0;
      sx = e.clientX;
      sy = e.clientY;
    });

    box.addEventListener('pointermove', function (e) {
      if (!tracking) return;
      dx = e.clientX - sx;
      dy = e.clientY - sy;

      if (!swipeLocked && Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.25) {
        swipeLocked = true;
        box.classList.add('is-dragging');
        try { box.setPointerCapture(e.pointerId); } catch (err) {}
      }

      if (swipeLocked) {
        box.style.transform = 'translateX(' + dx + 'px)';
        box.style.opacity = String(Math.max(0.2, 1 - Math.abs(dx) / 160));
      }
    });

    function finishPointer(e) {
      if (!tracking) return;
      tracking = false;
      var wasLocked = swipeLocked;
      swipeLocked = false;
      box.classList.remove('is-dragging');
      if (wasLocked) {
        lastSwipeAt = Date.now();
        try { box.releasePointerCapture(e.pointerId); } catch (err) {}
      }
      box.style.transform = '';
      box.style.opacity = '';
      if (wasLocked && Math.abs(dx) > 48) {
        dismissAll();
      }
    }

    box.addEventListener('pointerup', finishPointer);
    box.addEventListener('pointercancel', finishPointer);

    // Native click for Tap-to-Expand (prevents iOS/mobile ghost click closing backdrop)
    box.addEventListener('click', function (e) {
      if (e.target === closeBtn || closeBtn.contains(e.target) || !isVisible) return;
      if (Date.now() - lastSwipeAt < 400) return;
      e.stopPropagation();
      openSheet(activeRev);
    });

    closeBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      dismissAll();
    });

    sheetCloseBtn.addEventListener('click', closeSheet);
    sheet.addEventListener('click', function (e) {
      if (e.target === sheet && Date.now() - sheetOpenedAt > 300) closeSheet();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeSheet();
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) pauseTimer();
      else resumeTimer();
    });

    // Keep mobile top toast cleanly positioned below sticky #navbar & check activation on scroll/resize
    window.addEventListener('scroll', function () {
      if (isVisible) scheduleTopSync();
      if (!activated && isMobileBarMode() && isMobileBarVisible()) {
        tryActivate(CONFIG.mobileActivateDelayMs);
      }
    }, { passive: true });
    window.addEventListener('resize', function () {
      scheduleTopSync();
      if (!activated) {
        if (!isMobileBarMode()) {
          tryActivate(CONFIG.initialDelayMs);
        } else if (isMobileBarVisible()) {
          tryActivate(CONFIG.mobileActivateDelayMs);
        }
      }
    }, { passive: true });

    // Observe #mobileActionBar (activation gate on mobile), body.nav-open, and <html lang>
    if ('MutationObserver' in window) {
      var mobileBar = document.getElementById('mobileActionBar');
      if (mobileBar) {
        new MutationObserver(function () {
          if (isMobileBarVisible()) {
            tryActivate(CONFIG.mobileActivateDelayMs);
          }
        }).observe(mobileBar, {
          attributes: true,
          attributeFilter: ['class']
        });
      }
      new MutationObserver(function () {
        if (isDrawerOpen()) pauseTimer();
        else resumeTimer();
      }).observe(document.body, {
        attributes: true,
        attributeFilter: ['class']
      });
      new MutationObserver(onLanguageChange).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['lang']
      });
    }

    var langSwitcher = document.getElementById('lang-switcher');
    if (langSwitcher) {
      langSwitcher.addEventListener('change', function () {
        setTimeout(onLanguageChange, 0);
      });
    }

    syncChromeLabels();
    syncMobileTopOffset();
    if (isMobileBarMode()) {
      if (isMobileBarVisible()) {
        tryActivate(CONFIG.mobileActivateDelayMs);
      }
    } else {
      tryActivate(CONFIG.initialDelayMs);
    }
  }

  function boot() {
    if (typeof window.fetch !== 'function') return;
    fetch(CONFIG.logUrl, { credentials: 'same-origin' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        if (!data || !Array.isArray(data.reviews)) return;
        var summaries = data.platform_summaries || {};
        var platformUrls = {
          agoda: (summaries.agoda && summaries.agoda.url) || DEFAULT_URLS.agoda,
          trip: (summaries.trip_com && summaries.trip_com.url) || DEFAULT_URLS.trip,
          google: DEFAULT_URLS.google
        };
        var approved = data.reviews.filter(function (r) {
          return (
            r &&
            r.production_gate_status === 'approved' &&
            r.is_verbatim_original === true &&
            r.is_truncated === false &&
            typeof r.text === 'string' &&
            r.text.trim().length > 0
          );
        });
        if (approved.length) {
          mountWidget(approved, platformUrls);
        }
      })
      .catch(function () {
        // Fail silently — never break the host website
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
