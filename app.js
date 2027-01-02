/**
 * Hana House เชียงของ — Core UI Interactions
 * - Accessible mobile drawer menu (focus management, Esc, backdrop, desktop resize cleanup)
 * - Scroll reveal (IntersectionObserver with no-IO & reduced-motion fallback, auto-disconnect)
 * - Hero bidirectional curtain slideshow (cached reveal duration, safe image load/error handling,
 *   post-load slide pre-warming, multi-touch/cancel-safe swipe)
 * - Mobile gallery carousel indicator dots (rAF-throttled, dirty-checked DOM updates)
 * - Mobile sticky quick-action bar (IntersectionObserver with passive scroll fallback)
 */
(function () {
  'use strict';

  var prefersReducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function focusNoScroll(el) {
    if (!el || typeof el.focus !== 'function') return;
    try {
      el.focus({ preventScroll: true });
    } catch (_) {
      try {
        el.focus();
      } catch (__) {}
    }
  }

  function addMediaChangeListener(mql, handler) {
    if (!mql) return;
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', handler);
    } else if (typeof mql.addListener === 'function') {
      mql.addListener(handler);
    }
  }

  function scheduleIdle(fn, fallbackMs) {
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(fn, { timeout: fallbackMs || 1500 });
    } else {
      window.setTimeout(fn, fallbackMs || 150);
    }
  }

  /* ===== 1. ACCESSIBLE MOBILE DRAWER MENU ===== */
  function initMobileNav() {
    var hamburger = document.getElementById('hamburger');
    var navLinks = document.getElementById('navLinks');
    var navClose = document.getElementById('navClose');
    var navBackdrop = document.getElementById('navBackdrop');
    if (!hamburger || !navLinks) return;

    var isOpen = false;

    function setMenuOpen(open, restoreFocus) {
      if (isOpen === open) return;
      isOpen = open;
      navLinks.classList.toggle('open', open);
      if (navBackdrop) navBackdrop.classList.toggle('open', open);
      document.body.classList.toggle('nav-open', open);
      hamburger.setAttribute('aria-expanded', String(open));
      if (open) {
        focusNoScroll(navClose);
      } else if (restoreFocus) {
        focusNoScroll(hamburger);
      }
    }

    hamburger.addEventListener('click', function () {
      setMenuOpen(!isOpen, false);
    });

    if (navClose) {
      navClose.addEventListener('click', function () {
        setMenuOpen(false, true);
      });
    }

    if (navBackdrop) {
      navBackdrop.addEventListener('click', function () {
        setMenuOpen(false, false);
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen) {
        setMenuOpen(false, true);
      }
    });

    // Delegate link clicks inside drawer
    navLinks.addEventListener('click', function (e) {
      if (e.target && e.target.closest('a')) {
        setMenuOpen(false, false);
      }
    });

    // Prevent body.nav-open scroll lock from persisting if viewport expands to desktop
    if (typeof window.matchMedia === 'function') {
      var desktopMql = window.matchMedia('(min-width: 769px)');
      addMediaChangeListener(desktopMql, function (e) {
        if (e.matches && isOpen) {
          setMenuOpen(false, false);
        }
      });
    }
  }

  /* ===== 2. SCROLL REVEAL ===== */
  function initScrollReveal() {
    var reveals = document.querySelectorAll('.reveal');
    if (!reveals.length) return;

    function revealAll() {
      for (var i = 0; i < reveals.length; i++) {
        reveals[i].classList.add('visible');
      }
    }

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      revealAll();
      return;
    }

    var remaining = reveals.length;
    var observer = new IntersectionObserver(
      function (entries) {
        for (var i = 0; i < entries.length; i++) {
          var entry = entries[i];
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
            remaining--;
            if (remaining <= 0) {
              observer.disconnect();
              break;
            }
          }
        }
      },
      { threshold: 0.12 }
    );

    for (var i = 0; i < reveals.length; i++) {
      observer.observe(reveals[i]);
    }
  }

  /* ===== 3. HERO SLIDESHOW ===== */
  function initHeroSlideshow() {
    var hero = document.getElementById('hero');
    if (!hero) return;

    var heroSlides = hero.querySelectorAll('.hero-slide');
    var heroDots = hero.querySelectorAll('.hero-dot');
    var heroToggle = hero.querySelector('.hero-toggle');
    var heroPrev = hero.querySelector('.hero-prev');
    var heroNext = hero.querySelector('.hero-next');
    var slideCount = heroSlides.length;
    if (slideCount < 2) return;

    var heroIndex = 0;
    var heroLeavingTimer = null;
    var revealMs = 1000;

    function readRevealMs() {
      var val = getComputedStyle(document.documentElement)
        .getPropertyValue('--hero-reveal')
        .trim();
      var num = parseFloat(val);
      if (!num || !isFinite(num)) return 1000;
      return val.endsWith('ms') ? num : num * 1000;
    }

    revealMs = readRevealMs();
    if (typeof window.matchMedia === 'function') {
      var mobileMql = window.matchMedia('(max-width: 768px)');
      addMediaChangeListener(mobileMql, function () {
        revealMs = readRevealMs();
      });
    }

    function ensureSlideImageEager(slide) {
      if (!slide) return null;
      var img = slide.querySelector('img');
      if (img && img.loading === 'lazy') {
        img.loading = 'eager';
      }
      return img;
    }

    // Pre-warm slides 2..N quietly after initial page load so LCP isn't delayed
    function warmRemainingSlides() {
      for (var i = 1; i < slideCount; i++) {
        ensureSlideImageEager(heroSlides[i]);
      }
    }

    if (document.readyState === 'complete') {
      scheduleIdle(warmRemainingSlides, 200);
    } else {
      window.addEventListener(
        'load',
        function () {
          scheduleIdle(warmRemainingSlides, 200);
        },
        { once: true }
      );
    }

    function showHeroSlide(next, dir) {
      if (next === heroIndex || next < 0 || next >= slideCount) return;
      var direction = dir || (next > heroIndex ? 'next' : 'prev');

      // Clean up any in-flight leaving slide so rapid taps/swipes stay responsive
      if (heroLeavingTimer) {
        clearTimeout(heroLeavingTimer);
        heroLeavingTimer = null;
      }
      for (var i = 0; i < slideCount; i++) {
        if (i !== heroIndex) {
          heroSlides[i].classList.remove('is-leaving', 'is-active');
        }
      }

      var prev = heroSlides[heroIndex];
      var target = heroSlides[next];
      ensureSlideImageEager(target);

      hero.setAttribute('data-dir', direction);
      target.classList.remove('is-leaving', 'is-active');
      void target.offsetWidth; // commit offscreen start position for the chosen direction

      prev.classList.remove('is-active');
      prev.classList.add('is-leaving');
      target.classList.add('is-active');

      if (heroDots[heroIndex]) {
        heroDots[heroIndex].classList.remove('is-active');
        heroDots[heroIndex].removeAttribute('aria-current');
      }
      if (heroDots[next]) {
        heroDots[next].classList.add('is-active');
        heroDots[next].setAttribute('aria-current', 'true');
      }
      heroIndex = next;

      heroLeavingTimer = setTimeout(function () {
        prev.classList.remove('is-leaving');
        heroLeavingTimer = null;
      }, revealMs);
    }

    for (var i = 0; i < heroDots.length; i++) {
      (function (idx) {
        heroDots[idx].addEventListener('click', function () {
          showHeroSlide(idx);
        });
      })(i);
    }

    if (heroPrev) {
      heroPrev.addEventListener('click', function () {
        showHeroSlide((heroIndex + slideCount - 1) % slideCount, 'prev');
      });
    }

    if (heroNext) {
      heroNext.addEventListener('click', function () {
        showHeroSlide((heroIndex + 1) % slideCount, 'next');
      });
    }

    // Advance when the gold progress bar fills; wait for next photo without deadlocking on error
    hero.addEventListener('animationend', function (e) {
      if (e.animationName !== 'heroProgress') return;
      var from = heroIndex;
      var next = (from + 1) % slideCount;
      var img = ensureSlideImageEager(heroSlides[next]);
      var advanced = false;

      function advance() {
        if (advanced) return;
        advanced = true;
        if (img) {
          img.removeEventListener('load', advance);
          img.removeEventListener('error', advance);
        }
        if (heroIndex === from) {
          showHeroSlide(next, 'next');
        }
      }

      if (!img || img.complete) {
        advance();
      } else {
        img.addEventListener('load', advance, { once: true });
        img.addEventListener('error', advance, { once: true });
        setTimeout(advance, 4000);
      }
    });

    if (heroToggle) {
      heroToggle.addEventListener('click', function () {
        heroToggle.setAttribute(
          'aria-pressed',
          String(hero.classList.toggle('is-paused'))
        );
      });
    }

    // Swipe left/right on touch screens (single-finger only, cancel-safe)
    var heroTouchX = null;
    var heroTouchY = 0;

    hero.addEventListener(
      'touchstart',
      function (e) {
        if (!e.touches || e.touches.length !== 1) {
          heroTouchX = null;
          return;
        }
        heroTouchX = e.touches[0].clientX;
        heroTouchY = e.touches[0].clientY;
      },
      { passive: true }
    );

    hero.addEventListener(
      'touchcancel',
      function () {
        heroTouchX = null;
      },
      { passive: true }
    );

    hero.addEventListener(
      'touchend',
      function (e) {
        if (heroTouchX === null || !e.changedTouches || !e.changedTouches.length) {
          heroTouchX = null;
          return;
        }
        var dx = e.changedTouches[0].clientX - heroTouchX;
        var dy = e.changedTouches[0].clientY - heroTouchY;
        heroTouchX = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
          var dir = dx < 0 ? 'next' : 'prev';
          var next = (heroIndex + (dx < 0 ? 1 : slideCount - 1)) % slideCount;
          showHeroSlide(next, dir);
        }
      },
      { passive: true }
    );
  }

  /* ===== 4. MOBILE GALLERY CAROUSEL INDICATOR DOTS ===== */
  function initGalleryCarousel() {
    var galleryGrid = document.getElementById('galleryGrid');
    if (!galleryGrid) return;

    var galleryCards = galleryGrid.querySelectorAll('.gallery-card');
    var galleryDots = document.querySelectorAll('#galleryDots .gallery-dot');
    if (!galleryCards.length || !galleryDots.length) return;

    var activeDotIndex = 0;

    function setActiveDot(index) {
      if (index === activeDotIndex) return;
      if (galleryDots[activeDotIndex]) {
        galleryDots[activeDotIndex].classList.remove('is-active');
        galleryDots[activeDotIndex].removeAttribute('aria-current');
      }
      if (galleryDots[index]) {
        galleryDots[index].classList.add('is-active');
        galleryDots[index].setAttribute('aria-current', 'true');
      }
      activeDotIndex = index;
    }

    for (var i = 0; i < galleryDots.length; i++) {
      (function (idx) {
        galleryDots[idx].addEventListener('click', function () {
          if (galleryCards[idx]) {
            galleryCards[idx].scrollIntoView({
              behavior: prefersReducedMotion ? 'auto' : 'smooth',
              inline: 'center',
              block: 'nearest'
            });
          }
        });
      })(i);
    }

    var galleryScrollRaf = null;
    galleryGrid.addEventListener(
      'scroll',
      function () {
        if (galleryScrollRaf) return;
        galleryScrollRaf = requestAnimationFrame(function () {
          galleryScrollRaf = null;
          var center = galleryGrid.scrollLeft + galleryGrid.clientWidth / 2;
          var closest = 0;
          var bestDist = Infinity;
          for (var j = 0; j < galleryCards.length; j++) {
            var card = galleryCards[j];
            var cardCenter = card.offsetLeft + card.offsetWidth / 2;
            var dist = Math.abs(center - cardCenter);
            if (dist < bestDist) {
              bestDist = dist;
              closest = j;
            }
          }
          setActiveDot(closest);
        });
      },
      { passive: true }
    );
  }

  /* ===== 5. MOBILE STICKY QUICK-ACTION BAR ===== */
  function initMobileActionBar() {
    var mobileActionBar = document.getElementById('mobileActionBar');
    var hero = document.getElementById('hero');
    var heroActions = hero ? hero.querySelector('.hero-actions') : null;
    if (!mobileActionBar || !heroActions) return;

    if ('IntersectionObserver' in window) {
      var stickyObserver = new IntersectionObserver(
        function (entries) {
          for (var i = 0; i < entries.length; i++) {
            var entry = entries[i];
            var pastHeroActions =
              !entry.isIntersecting && entry.boundingClientRect.top < 0;
            mobileActionBar.classList.toggle('is-visible', pastHeroActions);
          }
        },
        { threshold: 0 }
      );
      stickyObserver.observe(heroActions);
    } else {
      var scrollRaf = null;
      window.addEventListener(
        'scroll',
        function () {
          if (scrollRaf) return;
          scrollRaf = requestAnimationFrame(function () {
            scrollRaf = null;
            var rect = heroActions.getBoundingClientRect();
            mobileActionBar.classList.toggle('is-visible', rect.bottom < 0);
          });
        },
        { passive: true }
      );
    }
  }

  function init() {
    initMobileNav();
    initScrollReveal();
    initHeroSlideshow();
    initGalleryCarousel();
    initMobileActionBar();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
