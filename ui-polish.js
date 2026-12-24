/* ==========================================================================
   Mika AI — Lightweight Vanilla JS Micro-Interactions (Zero Dependencies)
   ========================================================================== */
(function () {
  'use strict';

  var prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasFinePointer =
    !window.matchMedia || window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ------------------------------------------------------------------------
     1. Mouse-Following Spotlight Bento Cards (rAF-throttled)
     ------------------------------------------------------------------------ */
  function initSpotlightCards() {
    if (!hasFinePointer) return;

    var selector = [
      '.bento-card',
      '.trust-card',
      '.compare-card',
      '.product-card',
      '.tools-strip',
      '.os-download-box',
      '.os-info-block',
      '.card',
      '.tool-card',
      '.stat-box',
      '.release-card'
    ].join(', ');

    var cards = document.querySelectorAll(selector);
    if (!cards.length) return;

    cards.forEach(function (card) {
      if (card.dataset.spotlightBound === '1') return;
      card.dataset.spotlightBound = '1';
      var rafId = 0;
      var clientX = 0;
      var clientY = 0;

      function renderSpotlight() {
        rafId = 0;
        var rect = card.getBoundingClientRect();
        var x = clientX - rect.left;
        var y = clientY - rect.top;
        card.style.setProperty('--mouse-x', x.toFixed(1) + 'px');
        card.style.setProperty('--mouse-y', y.toFixed(1) + 'px');
      }

      card.addEventListener('pointerenter', function (e) {
        if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
        clientX = e.clientX;
        clientY = e.clientY;
        card.classList.add('is-spotlight-active');
        if (!rafId) rafId = requestAnimationFrame(renderSpotlight);
      }, { passive: true });

      card.addEventListener('pointermove', function (e) {
        if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
        clientX = e.clientX;
        clientY = e.clientY;
        if (!card.classList.contains('is-spotlight-active')) {
          card.classList.add('is-spotlight-active');
        }
        if (!rafId) rafId = requestAnimationFrame(renderSpotlight);
      }, { passive: true });

      card.addEventListener('pointerleave', function () {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        card.classList.remove('is-spotlight-active');
      }, { passive: true });
    });
  }

  /* ------------------------------------------------------------------------
     2. Liquid Tactile Theme Toggle Micro-Pulse
     ------------------------------------------------------------------------ */
  function initThemeTogglePolish() {
    var btn = document.getElementById('themeToggleBtn');
    if (!btn || prefersReducedMotion) return;

    var pulseTimer = 0;
    btn.addEventListener('click', function () {
      btn.classList.add('is-switching');
      clearTimeout(pulseTimer);
      pulseTimer = setTimeout(function () {
        btn.classList.remove('is-switching');
      }, 420);
    });
  }

  /* ------------------------------------------------------------------------
     3. Sliding Pill Indicator (Navbar, Video Switcher, Chapters, OS & Jump Tabs)
     ------------------------------------------------------------------------ */
  function createSlidingPill(container, itemSelector, isActiveFn, variantClass, opts) {
    if (!container) return null;
    var items = Array.prototype.slice.call(container.querySelectorAll(itemSelector));
    if (!items.length) return null;

    opts = opts || {};
    container.classList.add('has-sliding-pill');

    var pill = document.createElement('span');
    pill.className = 'sliding-pill-indicator ' + variantClass + ' is-instant';
    pill.setAttribute('aria-hidden', 'true');
    container.insertBefore(pill, container.firstChild);

    var hoveredItem = null;
    var hasInitialized = false;

    function getActiveItem() {
      for (var i = 0; i < items.length; i++) {
        if (isActiveFn(items[i])) return items[i];
      }
      return null;
    }

    function positionTo(target, instant) {
      if (!target || target.offsetWidth === 0 || target.offsetHeight === 0) {
        pill.classList.remove('is-visible');
        return;
      }

      var cRect = container.getBoundingClientRect();
      var tRect = target.getBoundingClientRect();
      var x = tRect.left - cRect.left + container.scrollLeft;
      var y = tRect.top - cRect.top + container.scrollTop;

      if (instant || !hasInitialized || prefersReducedMotion) {
        pill.classList.add('is-instant');
      } else {
        pill.classList.remove('is-instant');
      }

      pill.style.width = tRect.width.toFixed(1) + 'px';
      pill.style.height = tRect.height.toFixed(1) + 'px';
      pill.style.transform = 'translate3d(' + x.toFixed(1) + 'px, ' + y.toFixed(1) + 'px, 0)';
      pill.classList.add('is-visible');

      if (!hasInitialized) {
        hasInitialized = true;
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            pill.classList.remove('is-instant');
          });
        });
      }
    }

    function sync(instant) {
      var target = hoveredItem || getActiveItem();
      positionTo(target, instant);
    }

    if (opts.hoverFollow && hasFinePointer) {
      items.forEach(function (item) {
        item.addEventListener('pointerenter', function () {
          hoveredItem = item;
          sync(false);
        }, { passive: true });
        item.addEventListener('focus', function () {
          hoveredItem = item;
          sync(false);
        });
      });

      container.addEventListener('pointerleave', function () {
        hoveredItem = null;
        sync(false);
      }, { passive: true });

      container.addEventListener('focusout', function (e) {
        if (!container.contains(e.relatedTarget)) {
          hoveredItem = null;
          sync(false);
        }
      });
    }

    items.forEach(function (item) {
      item.addEventListener('click', function () {
        requestAnimationFrame(function () { sync(false); });
      });
    });

    if ('MutationObserver' in window) {
      var mo = new MutationObserver(function () {
        sync(false);
      });
      items.forEach(function (item) {
        mo.observe(item, { attributes: true, attributeFilter: ['class', 'aria-selected', 'aria-current', 'aria-pressed'] });
      });
    }

    if ('ResizeObserver' in window) {
      var ro = new ResizeObserver(function () {
        sync(true);
      });
      ro.observe(container);
    } else {
      window.addEventListener('resize', function () { sync(true); }, { passive: true });
    }

    // Re-sync after fonts settle to avoid micro-offset
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { sync(true); });
    }

    sync(true);
    return { sync: sync };
  }

  function initSlidingPills() {
    // 1) Main Navbar links
    var navLinks = document.querySelector('.nav-links');
    if (navLinks) {
      createSlidingPill(
        navLinks,
        '.nav-link',
        function (el) {
          return el.classList.contains('active') || el.getAttribute('aria-current') === 'page';
        },
        'sliding-pill-indicator--nav',
        { hoverFollow: true }
      );
    }

    // 2) Hero Video Mode Switcher (index.html)
    var videoSwitch = document.querySelector('.video-mode-switch');
    if (videoSwitch) {
      createSlidingPill(
        videoSwitch,
        '.video-mode-btn',
        function (el) {
          return el.classList.contains('is-active') || el.getAttribute('aria-selected') === 'true';
        },
        'sliding-pill-indicator--video',
        { hoverFollow: false }
      );
    }

    // 3) Launch Video Chapter Pills (index.html)
    var chapterList = document.querySelector('.demo-chapters-list');
    if (chapterList) {
      createSlidingPill(
        chapterList,
        '.demo-chapter-pill',
        function (el) {
          return el.classList.contains('is-active');
        },
        'sliding-pill-indicator--chapters',
        { hoverFollow: false }
      );
    }

    // 4) OS Download Matrix Tabs (index.html)
    var osTabs = document.querySelector('.os-tabs');
    if (osTabs) {
      createSlidingPill(
        osTabs,
        '.os-tab',
        function (el) {
          return el.getAttribute('aria-selected') === 'true';
        },
        'sliding-pill-indicator--os',
        { hoverFollow: false }
      );
    }

    // 5) Feature Category Jump Tabs (features.html)
    var jumpPills = document.querySelector('.jump-pills');
    if (jumpPills) {
      var jumpLinks = Array.prototype.slice.call(jumpPills.querySelectorAll('.jump-pill'));
      if (jumpLinks.length) {
        // Default first tab active if none marked
        if (!jumpPills.querySelector('.jump-pill.is-active')) {
          jumpLinks[0].classList.add('is-active');
        }

        jumpLinks.forEach(function (link) {
          link.addEventListener('click', function () {
            jumpLinks.forEach(function (l) { l.classList.remove('is-active'); });
            link.classList.add('is-active');
          });
        });

        var jumpController = createSlidingPill(
          jumpPills,
          '.jump-pill',
          function (el) { return el.classList.contains('is-active'); },
          'sliding-pill-indicator--jump',
          { hoverFollow: true }
        );

        // Track active feature section on scroll
        var sectionPairs = jumpLinks
          .map(function (link) {
            var href = link.getAttribute('href') || '';
            if (href.charAt(0) !== '#') return null;
            var sec = document.getElementById(href.slice(1));
            return sec ? { link: link, sec: sec } : null;
          })
          .filter(Boolean);

        if (sectionPairs.length) {
          var scrollTick = 0;
          window.addEventListener('scroll', function () {
            if (scrollTick) return;
            scrollTick = requestAnimationFrame(function () {
              scrollTick = 0;
              var activeLink = sectionPairs[0].link;
              for (var i = 0; i < sectionPairs.length; i++) {
                var rect = sectionPairs[i].sec.getBoundingClientRect();
                if (rect.top <= 180) {
                  activeLink = sectionPairs[i].link;
                }
              }
              var changed = false;
              jumpLinks.forEach(function (l) {
                var shouldBeActive = l === activeLink;
                if (l.classList.contains('is-active') !== shouldBeActive) {
                  l.classList.toggle('is-active', shouldBeActive);
                  changed = true;
                }
              });
              if (changed && jumpController) jumpController.sync(false);
            });
          }, { passive: true });
        }
      }
    }
  }

  /* ------------------------------------------------------------------------
     4. Animated Number Pop-In Counters
     ------------------------------------------------------------------------ */
  function initCounters() {
    var counters = document.querySelectorAll('.count-num[data-count-to]');
    if (!counters.length) return;

    function animateCounter(el) {
      if (el.dataset.counted === '1') return;
      el.dataset.counted = '1';

      var target = parseFloat(el.getAttribute('data-count-to'));
      if (isNaN(target)) return;
      var prefix = el.getAttribute('data-count-prefix') || '';
      var suffix = el.getAttribute('data-count-suffix') || '';

      if (prefersReducedMotion) {
        el.textContent = prefix + String(target) + suffix;
        return;
      }

      // Lock natural width so surrounding text never shifts while counting (CLS = 0)
      var finalWidth = el.getBoundingClientRect().width;
      if (finalWidth > 0) {
        el.style.minWidth = Math.ceil(finalWidth) + 'px';
        el.style.textAlign = 'center';
      }

      var duration = target >= 80 ? 960 : 760;
      var startTime = performance.now();

      function tick(now) {
        var elapsed = now - startTime;
        var progress = Math.min(elapsed / duration, 1);
        // Smooth ease-out-expo curve
        var eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
        var val = Math.round(eased * target);
        el.textContent = prefix + String(val) + suffix;

        if (progress < 1) {
          requestAnimationFrame(tick);
        } else {
          el.textContent = prefix + String(target) + suffix;
          el.style.minWidth = '';
          el.style.textAlign = '';
          el.classList.add('is-pop-done');
        }
      }

      el.textContent = prefix + '0' + suffix;
      requestAnimationFrame(tick);
    }

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      counters.forEach(animateCounter);
      return;
    }

    var counterObserver = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          obs.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.25,
      rootMargin: '0px 0px -24px 0px'
    });

    counters.forEach(function (el) {
      counterObserver.observe(el);
    });
  }

  /* ------------------------------------------------------------------------
     5A. Tactile Copy-to-Clipboard & Bencho Floating Toast Pill
     ------------------------------------------------------------------------ */
  var toastEl = null;
  var toastLabelEl = null;
  var toastTimer = 0;
  var bumpTimer = 0;

  function ensureToast() {
    if (toastEl) return toastEl;
    toastEl = document.createElement('div');
    toastEl.id = 'mikaToast';
    toastEl.className = 'mika-toast';
    toastEl.setAttribute('role', 'status');
    toastEl.setAttribute('aria-live', 'polite');
    toastEl.setAttribute('aria-atomic', 'true');
    toastEl.innerHTML =
      '<span class="mika-toast-icon" aria-hidden="true">' +
        '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">' +
          '<polyline points="20 6 9 17 4 12"></polyline>' +
        '</svg>' +
      '</span>' +
      '<span class="mika-toast-text">Copied to clipboard &#10003;</span>';
    toastLabelEl = toastEl.querySelector('.mika-toast-text');
    document.body.appendChild(toastEl);
    return toastEl;
  }

  function showToast(message) {
    var el = ensureToast();
    if (toastLabelEl) {
      toastLabelEl.textContent = message || 'Copied to clipboard \u2713';
    }

    var alreadyOpen = el.classList.contains('is-visible');
    el.classList.add('is-visible');

    if (alreadyOpen && !prefersReducedMotion) {
      el.classList.add('is-bump');
      clearTimeout(bumpTimer);
      bumpTimer = setTimeout(function () {
        el.classList.remove('is-bump');
      }, 170);
    }

    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('is-visible', 'is-bump');
    }, 2400);
  }

  function copyTextToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () {
        fallbackCopy(text);
      });
    }
    fallbackCopy(text);
    return Promise.resolve();
  }

  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    } catch (e) {}
  }

  function initCopyAndToasts() {
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('.code-copy-btn, .copy-btn');
      if (!btn) return;

      var isCodeBtn = btn.classList.contains('code-copy-btn');
      var text = '';

      if (btn.hasAttribute('data-copy-target')) {
        var targetEl = document.getElementById(btn.getAttribute('data-copy-target'));
        if (targetEl) text = (targetEl.textContent || '').trim();
      } else if (btn.hasAttribute('data-copy-text')) {
        text = btn.getAttribute('data-copy-text') || '';
      } else {
        var shell = btn.closest('.code-shell');
        var code = shell ? shell.querySelector('.code-block') : null;
        if (code) text = (code.textContent || '').trim();
      }

      if (isCodeBtn && text) {
        copyTextToClipboard(text);
        var labelSpan = btn.querySelector('.copy-btn-label');
        if (!btn.dataset.origLabel) {
          btn.dataset.origLabel = labelSpan ? labelSpan.textContent : btn.textContent;
        }
        if (labelSpan) labelSpan.textContent = 'Copied';
        else btn.textContent = 'Copied';
      }

      btn.classList.add('is-copied');
      clearTimeout(btn._copyResetTimer);
      btn._copyResetTimer = setTimeout(function () {
        btn.classList.remove('is-copied');
        if (isCodeBtn && btn.dataset.origLabel) {
          var lbl = btn.querySelector('.copy-btn-label');
          if (lbl) lbl.textContent = btn.dataset.origLabel;
          else btn.textContent = btn.dataset.origLabel;
        }
      }, 1700);

      var customToast = btn.getAttribute('data-toast-label');
      showToast(customToast || 'Copied to clipboard \u2713');
    });
  }

  /* ------------------------------------------------------------------------
     5B. Staggered Scroll Reveal for Sub-Pages (respects prefers-reduced-motion)
     ------------------------------------------------------------------------ */
  function initScrollReveal() {
    var revealEls = document.querySelectorAll('.reveal');
    if (!revealEls.length) return;

    // index.html already sets up its own observer & js-reveal class synchronously
    if (document.documentElement.classList.contains('js-reveal')) return;
    if (prefersReducedMotion || !('IntersectionObserver' in window)) return;

    // Mark above-the-fold elements revealed BEFORE hiding below-the-fold elements (zero FOUC / CLS)
    var toObserve = [];
    revealEls.forEach(function (el) {
      var rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.94) {
        el.classList.add('is-revealed');
      } else {
        toObserve.push(el);
      }
    });

    if (!toObserve.length) return;

    document.documentElement.classList.add('js-reveal');

    var observer = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          obs.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.08,
      rootMargin: '0px 0px -32px 0px'
    });

    toObserve.forEach(function (el) {
      observer.observe(el);
    });
  }

  /* ------------------------------------------------------------------------
     Bootstrap
     ------------------------------------------------------------------------ */
  function init() {
    initSpotlightCards();
    initThemeTogglePolish();
    initSlidingPills();
    initCounters();
    initCopyAndToasts();
    initScrollReveal();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.MikaUI = {
    showToast: showToast,
    refreshSpotlight: initSpotlightCards
  };
})();
