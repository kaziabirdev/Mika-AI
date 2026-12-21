(function () {
  'use strict';
  var THEME_KEY = 'mika-site-theme';
  var currentTheme = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  var themeToggleBtn = document.getElementById('themeToggleBtn');
  var mobileThemeToggleBtn = document.getElementById('mobileThemeToggleBtn');
  var mobileThemeToggleLabel = document.getElementById('mobileThemeToggleLabel');
  var metaThemeColor = document.getElementById('metaThemeColor');
  var mobileMenuBtn = document.getElementById('mobileMenuBtn');
  var mobileDrawer = document.getElementById('mobileDrawer');
  var mobileMenuIcon = document.getElementById('mobileMenuIcon');

  function syncThemeImages(isLight) {
    document.querySelectorAll('img[data-dark-src][data-light-src]').forEach(function (img) {
      var target = isLight ? img.getAttribute('data-light-src') : img.getAttribute('data-dark-src');
      if (target && img.getAttribute('src') !== target) {
        img.setAttribute('src', target);
      }
    });
  }

  function applyTheme(theme, persist) {
    var isLight = theme === 'light';
    currentTheme = isLight ? 'light' : 'dark';
    if (isLight) {
      document.documentElement.setAttribute('data-theme', 'light');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    if (metaThemeColor) {
      metaThemeColor.setAttribute('content', isLight ? '#FFFFFF' : '#09090B');
    }
    if (themeToggleBtn) {
      var label = isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode';
      themeToggleBtn.setAttribute('aria-label', label);
      themeToggleBtn.setAttribute('title', label);
      themeToggleBtn.setAttribute('aria-pressed', String(isLight));
    }
    if (mobileThemeToggleLabel) {
      mobileThemeToggleLabel.textContent = isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode';
    }
    if (persist) {
      try { localStorage.setItem(THEME_KEY, currentTheme); } catch (e) {}
    }
    syncThemeImages(isLight);
  }

  function closeDrawer() {
    if (!mobileDrawer) return;
    mobileDrawer.classList.remove('is-open');
    mobileDrawer.setAttribute('aria-hidden', 'true');
    if (mobileMenuBtn) mobileMenuBtn.setAttribute('aria-expanded', 'false');
    if (mobileMenuIcon) {
      mobileMenuIcon.innerHTML = '<line x1="4" y1="7" x2="20" y2="7"></line><line x1="4" y1="12" x2="20" y2="12"></line><line x1="4" y1="17" x2="20" y2="17"></line>';
    }
  }

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', function () {
      applyTheme(currentTheme === 'light' ? 'dark' : 'light', true);
    });
  }
  if (mobileThemeToggleBtn) {
    mobileThemeToggleBtn.addEventListener('click', function () {
      applyTheme(currentTheme === 'light' ? 'dark' : 'light', true);
      closeDrawer();
    });
  }
  if (mobileMenuBtn && mobileDrawer) {
    mobileMenuBtn.addEventListener('click', function () {
      var open = mobileDrawer.classList.toggle('is-open');
      mobileDrawer.setAttribute('aria-hidden', String(!open));
      mobileMenuBtn.setAttribute('aria-expanded', String(open));
      if (mobileMenuIcon) {
        mobileMenuIcon.innerHTML = open
          ? '<line x1="6" y1="6" x2="18" y2="18"></line><line x1="18" y1="6" x2="6" y2="18"></line>'
          : '<line x1="4" y1="7" x2="20" y2="7"></line><line x1="4" y1="12" x2="20" y2="12"></line><line x1="4" y1="17" x2="20" y2="17"></line>';
      }
    });
    document.querySelectorAll('.mobile-nav-link').forEach(function (a) {
      a.addEventListener('click', closeDrawer);
    });
  }

  var y = document.getElementById('year');
  if (y) y.textContent = String(new Date().getFullYear());

  applyTheme(currentTheme, false);
})();
