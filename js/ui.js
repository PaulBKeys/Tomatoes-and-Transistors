/* ==========================================================================
   TOMATOES & TRANSISTORS // CORE UI SHELL, MODALS, DRAWER, THEME & A11Y
   ========================================================================== */
import { SITE_CONFIG } from './config.js?v=62.12';
import { copyTextToClipboard, prefersReducedMotion } from './utils.js?v=62.12';

export function initUI() {
  const heroOuterWrapper = document.getElementById('home');
  const topCommandBar = document.getElementById('top-command-bar');
  const navMenuToggle = document.getElementById('nav-menu-toggle');
  const backToTopBtn = document.getElementById('mobile-back-to-top');
  const activeModals = new Set();
  const modalHooks = new Map();

  let lastFocusedElement = null;
  let lastGlobalSwipeAt = 0;
  let lastNavScrollY = window.scrollY;
  let navHidden = false;
  let navScrollTicking = false;
  let patchDrawerOpen = false;

  const isNavMenuOpen = () => Boolean(topCommandBar && topCommandBar.classList.contains('is-menu-open'));

  const setNavHidden = (hidden) => {
    if (!heroOuterWrapper || navHidden === hidden) return;
    navHidden = hidden;
    heroOuterWrapper.classList.toggle('is-nav-hidden', hidden);
  };

  const closeNavMenu = (restoreFocus = false) => {
    if (!topCommandBar || !topCommandBar.classList.contains('is-menu-open')) return;
    topCommandBar.classList.remove('is-menu-open');
    if (navMenuToggle) {
      navMenuToggle.setAttribute('aria-expanded', 'false');
      if (restoreFocus) navMenuToggle.focus();
    }
  };

  const toggleNavMenu = () => {
    if (!topCommandBar) return;
    const nextOpen = !topCommandBar.classList.contains('is-menu-open');
    topCommandBar.classList.toggle('is-menu-open', nextOpen);
    if (navMenuToggle) navMenuToggle.setAttribute('aria-expanded', String(nextOpen));
    if (nextOpen) setNavHidden(false);
  };

  const updateNavAutoHide = () => {
    navScrollTicking = false;
    if (!heroOuterWrapper) return;

    const currentY = Math.max(0, window.scrollY);
    const navCollapseBreakpoint = patchDrawerOpen ? 1440 : 1200;
    if (window.innerWidth > navCollapseBreakpoint || isNavMenuOpen() || activeModals.size > 0 || patchDrawerOpen || currentY <= 48) {
      setNavHidden(false);
      lastNavScrollY = currentY;
      return;
    }

    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    if (maxScroll > 0 && currentY >= maxScroll - 4) {
      lastNavScrollY = currentY;
      return;
    }

    const delta = currentY - lastNavScrollY;
    if (delta > 8 && currentY > 72) {
      setNavHidden(true);
      lastNavScrollY = currentY;
    } else if (delta < -6) {
      setNavHidden(false);
      lastNavScrollY = currentY;
    }
  };

  if (navMenuToggle && topCommandBar) {
    navMenuToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleNavMenu();
    });

    document.addEventListener('click', (e) => {
      if (isNavMenuOpen() && !topCommandBar.contains(e.target)) {
        closeNavMenu();
      }
    });

    window.addEventListener('resize', () => {
      const navMax = patchDrawerOpen ? 1440 : 1200;
      if (window.innerWidth > navMax && isNavMenuOpen()) {
        closeNavMenu();
      }
      updateNavAutoHide();
    }, { passive: true });
  } else {
    window.addEventListener('resize', updateNavAutoHide, { passive: true });
  }

  window.addEventListener('scroll', () => {
    if (!navScrollTicking) {
      navScrollTicking = true;
      requestAnimationFrame(updateNavAutoHide);
    }
  }, { passive: true });

  const isSwipeGuarded = () => Date.now() - lastGlobalSwipeAt < 400;

  const syncBackToTop = () => {
    if (!backToTopBtn) return;
    const shouldShow = window.scrollY > 320 && activeModals.size === 0 && !patchDrawerOpen;
    backToTopBtn.classList.toggle('is-visible', shouldShow);
  };

  const setModalExpanded = (modal, expanded) => {
    if (!modal) return;
    modal.classList.toggle('is-expanded', expanded);
    const expandBtn = modal.querySelector('.modal-expand-btn');
    if (expandBtn) {
      expandBtn.setAttribute('aria-pressed', String(expanded));
      expandBtn.setAttribute('title', expanded ? 'Restore modal size (F)' : 'Expand full-screen (F)');
      expandBtn.setAttribute('aria-label', expanded ? 'Restore modal size' : 'Expand full-screen view');
    }
  };

  const toggleModalExpanded = (modal) => {
    if (!modal) return;
    setModalExpanded(modal, !modal.classList.contains('is-expanded'));
  };

  document.querySelectorAll('.modal-overlay').forEach((modal) => {
    const closeBtn = modal.querySelector('.modal-header .close-btn');
    if (!closeBtn || modal.querySelector('.modal-expand-btn')) return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'modal-expand-btn';
    btn.setAttribute('aria-pressed', 'false');
    btn.setAttribute('aria-label', 'Expand full-screen view');
    btn.setAttribute('title', 'Expand full-screen (F)');
    btn.innerHTML =
      '<svg class="icon-expand" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"></polyline><polyline points="9 21 3 21 3 15"></polyline><line x1="21" y1="3" x2="14" y2="10"></line><line x1="3" y1="21" x2="10" y2="14"></line></svg>' +
      '<svg class="icon-collapse" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4 14 10 14 10 20"></polyline><polyline points="20 10 14 10 14 4"></polyline><line x1="14" y1="10" x2="21" y2="3"></line><line x1="3" y1="21" x2="10" y2="14"></line></svg>';

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleModalExpanded(modal);
    });
    closeBtn.parentNode.insertBefore(btn, closeBtn);

    const mediaStage = modal.querySelector('.media-frame');
    if (mediaStage) {
      mediaStage.addEventListener('dblclick', () => toggleModalExpanded(modal));
    }
  });

  const closeModal = (modal) => {
    if (!modal) return;
    setModalExpanded(modal, false);
    modal.style.display = 'none';
    activeModals.delete(modal);
    if (activeModals.size === 0) {
      if (!patchDrawerOpen) {
        document.body.style.overflow = '';
      }
      document.body.classList.remove('modal-open');
      document.querySelectorAll('.dock-nav-link').forEach(link => {
        link.classList.toggle('active', link.getAttribute('data-target') === 'home');
      });
      if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
        lastFocusedElement.focus();
        lastFocusedElement = null;
      }
    }
    syncBackToTop();
  };

  const openModal = (modal) => {
    if (!modal) return;
    closeNavMenu();
    setNavHidden(false);
    window.dispatchEvent(new CustomEvent('tt:collapse-audio-drawer'));
    if (activeModals.size === 0) {
      lastFocusedElement = document.activeElement;
    }
    modal.style.display = 'flex';
    activeModals.add(modal);
    document.body.style.overflow = 'hidden';
    document.body.classList.add('modal-open');
    syncBackToTop();
    const closeBtn = modal.querySelector('.close-btn');
    if (closeBtn) closeBtn.focus();
  };

  const bindModalCloseEvents = (modal, customOnClose = null) => {
    if (!modal) return;
    const closeBtn = modal.querySelector('.close-btn');
    const handleClose = () => {
      if (customOnClose) customOnClose();
      else closeModal(modal);
    };

    if (closeBtn) closeBtn.addEventListener('click', handleClose);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) handleClose();
    });
  };

  const registerModalHooks = (modal, hooks) => {
    if (modal && hooks) modalHooks.set(modal, hooks);
  };

  document.querySelectorAll('.dock-nav-link').forEach(navEl => {
    navEl.addEventListener('click', (e) => {
      if (navEl.getAttribute('target') === '_blank') {
        closeNavMenu();
        return;
      }
      if (navEl.getAttribute('data-target') === 'home') {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      }
      document.querySelectorAll('.dock-nav-link').forEach(link => link.classList.remove('active'));
      navEl.classList.add('active');
      closeNavMenu();
    });
  });

  const attachTouchSwipe = (element, onSwipeLeft, onSwipeRight, ignoreSelector = null) => {
    if (!element) return;
    let startX = 0;
    let startY = 0;
    let lastSwipeAt = 0;
    let shouldIgnore = false;

    element.addEventListener('touchstart', (e) => {
      if (!e.touches || e.touches.length === 0) return;
      shouldIgnore = Boolean(ignoreSelector && e.target.closest(ignoreSelector));
      if (shouldIgnore) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    }, { passive: true });

    element.addEventListener('touchend', (e) => {
      if (shouldIgnore || !e.changedTouches || e.changedTouches.length === 0) {
        shouldIgnore = false;
        return;
      }
      const diffX = e.changedTouches[0].clientX - startX;
      const diffY = e.changedTouches[0].clientY - startY;

      if (Math.abs(diffX) > 34 && Math.abs(diffX) > Math.abs(diffY) * 0.85) {
        lastSwipeAt = Date.now();
        lastGlobalSwipeAt = lastSwipeAt;
        if (diffX < 0 && onSwipeLeft) onSwipeLeft();
        if (diffX > 0 && onSwipeRight) onSwipeRight();
      }
    }, { passive: true });

    let pointerDown = false;
    let pointerStartX = 0;
    let pointerStartY = 0;

    element.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' || e.button !== 0) return;
      if (ignoreSelector && e.target.closest(ignoreSelector)) return;
      pointerDown = true;
      pointerStartX = e.clientX;
      pointerStartY = e.clientY;
    });

    element.addEventListener('pointerup', (e) => {
      if (!pointerDown || e.pointerType === 'touch') return;
      pointerDown = false;
      const diffX = e.clientX - pointerStartX;
      const diffY = e.clientY - pointerStartY;
      if (Math.abs(diffX) > 40 && Math.abs(diffX) > Math.abs(diffY) * 1.1) {
        lastSwipeAt = Date.now();
        lastGlobalSwipeAt = lastSwipeAt;
        if (diffX < 0 && onSwipeLeft) onSwipeLeft();
        if (diffX > 0 && onSwipeRight) onSwipeRight();
      }
    });

    element.addEventListener('pointercancel', () => { pointerDown = false; });

    element.addEventListener('click', (e) => {
      if (Date.now() - lastSwipeAt < 400) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);
  };

  /* Side-Docked PATCH AI Drawer Shell */
  const patchDrawer = document.getElementById('patch-drawer');
  const patchDrawerBackdrop = document.getElementById('patch-drawer-backdrop');
  const patchDrawerToggle = document.getElementById('patch-drawer-toggle');
  const patchDrawerClose = document.getElementById('patch-drawer-close');
  let patchDrawerCloseTimer = null;

  const syncPatchModalMode = () => {
    if (!patchDrawer) return;
    const isOverlay = window.innerWidth <= 1080;
    patchDrawer.setAttribute('aria-modal', String(isOverlay));
    if (patchDrawerBackdrop && patchDrawerOpen) {
      if (isOverlay) {
        patchDrawerBackdrop.hidden = false;
        patchDrawerBackdrop.classList.add('is-open');
      } else {
        patchDrawerBackdrop.classList.remove('is-open');
        patchDrawerBackdrop.hidden = true;
      }
    }
  };
  syncPatchModalMode();
  window.addEventListener('resize', syncPatchModalMode, { passive: true });

  const openPatchDrawer = () => {
    if (!patchDrawer || patchDrawerOpen) return;
    closeNavMenu();
    setNavHidden(false);
    window.dispatchEvent(new CustomEvent('tt:collapse-audio-drawer'));
    syncPatchModalMode();
    if (patchDrawerCloseTimer) {
      clearTimeout(patchDrawerCloseTimer);
      patchDrawerCloseTimer = null;
    }
    patchDrawerOpen = true;
    document.body.classList.add('drawer-open');
    if (patchDrawerBackdrop && window.innerWidth <= 1080) {
      patchDrawerBackdrop.hidden = false;
      requestAnimationFrame(() => patchDrawerBackdrop.classList.add('is-open'));
    }
    patchDrawer.classList.add('is-open');
    patchDrawer.inert = false;
    patchDrawer.setAttribute('aria-hidden', 'false');
    if (patchDrawerToggle) patchDrawerToggle.setAttribute('aria-expanded', 'true');
    syncBackToTop();

    const screenEl = document.getElementById('grow-agent-screen');
    if (screenEl) {
      requestAnimationFrame(() => {
        screenEl.scrollTop = screenEl.scrollHeight;
      });
    }

    const inputEl = document.getElementById('grow-agent-input');
    if (inputEl) {
      setTimeout(() => inputEl.focus(), 220);
    }
  };

  const closePatchDrawer = (restoreFocus = false) => {
    if (!patchDrawer || !patchDrawerOpen) return;
    patchDrawerOpen = false;
    patchDrawer.classList.remove('is-open');
    patchDrawer.setAttribute('aria-hidden', 'true');
    patchDrawer.inert = true;
    if (patchDrawerToggle) patchDrawerToggle.setAttribute('aria-expanded', 'false');
    if (patchDrawerBackdrop) {
      patchDrawerBackdrop.classList.remove('is-open');
      patchDrawerCloseTimer = setTimeout(() => {
        if (!patchDrawerOpen && patchDrawerBackdrop) {
          patchDrawerBackdrop.hidden = true;
        }
      }, 240);
    }
    document.body.classList.remove('drawer-open');
    if (activeModals.size === 0) {
      document.body.style.overflow = '';
    }
    syncBackToTop();
    if (restoreFocus && patchDrawerToggle) {
      patchDrawerToggle.focus();
    }
  };

  if (patchDrawerToggle) {
    patchDrawerToggle.addEventListener('click', () => {
      if (patchDrawerOpen) closePatchDrawer(false);
      else openPatchDrawer();
    });
  }
  if (patchDrawerClose) {
    patchDrawerClose.addEventListener('click', () => closePatchDrawer(true));
  }
  if (patchDrawerBackdrop) {
    patchDrawerBackdrop.addEventListener('click', () => closePatchDrawer(true));
  }

  /* About, Home Net Lab & Contact Modals */
  const aboutModal = document.getElementById('about-me-modal');
  document.querySelectorAll('.open-about-modal').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      openModal(aboutModal);
    });
  });
  bindModalCloseEvents(aboutModal);

  const netlabModal = document.getElementById('netlab-modal');
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('.open-netlab-modal');
    if (!trigger) return;
    e.preventDefault();
    openModal(netlabModal);
  });
  bindModalCloseEvents(netlabModal);

  const contactModal = document.getElementById('contact-modal');
  const contactEmailDisplay = document.getElementById('contact-email-display');
  const contactMailtoLink = document.getElementById('contact-mailto-link');
  const copyEmailBtn = document.getElementById('copy-email-btn');
  const contactEmail = SITE_CONFIG.contact.email;
  let copyResetTimer = null;

  if (contactEmailDisplay) contactEmailDisplay.textContent = contactEmail;
  if (contactMailtoLink) contactMailtoLink.href = `mailto:${contactEmail}`;

  document.querySelectorAll('.open-contact-modal').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      openModal(contactModal);
    });
  });
  bindModalCloseEvents(contactModal);

  if (copyEmailBtn) {
    copyEmailBtn.addEventListener('click', async () => {
      try {
        await copyTextToClipboard(contactEmail);
        copyEmailBtn.textContent = 'COPIED \u2713';
        copyEmailBtn.classList.add('is-copied');
      } catch (err) {
        copyEmailBtn.textContent = 'COPY FAILED';
      }
      if (copyResetTimer) clearTimeout(copyResetTimer);
      copyResetTimer = setTimeout(() => {
        copyEmailBtn.textContent = 'COPY EMAIL';
        copyEmailBtn.classList.remove('is-copied');
      }, 2200);
    });
  }

  /* Global Keyboard Shortcuts & Modal Focus Trap */
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activeModals.size === 0) {
      if (patchDrawerOpen) {
        closePatchDrawer(true);
        return;
      }
      if (isNavMenuOpen()) {
        closeNavMenu(true);
        return;
      }
    }

    if (activeModals.size === 0) return;

    if (e.key === 'Tab') {
      const openList = Array.from(activeModals);
      const topModal = openList[openList.length - 1];
      const focusables = Array.from(
        topModal.querySelectorAll(
          'a[href], button:not([disabled]), summary, input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter(el => el.getClientRects().length > 0);

      if (focusables.length === 0) {
        e.preventDefault();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === first || !topModal.contains(document.activeElement)) {
          e.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last || !topModal.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      }
      return;
    }

    if (e.key === 'Escape') {
      const openList = Array.from(activeModals);
      openList.forEach(modal => {
        const hook = modalHooks.get(modal);
        if (hook && hook.onBeforeEscape) hook.onBeforeEscape();
        closeModal(modal);
        if (hook && hook.onAfterEscape) hook.onAfterEscape();
      });
    } else if (e.key === 'ArrowLeft') {
      activeModals.forEach(modal => {
        const hook = modalHooks.get(modal);
        if (hook && hook.onPrev) hook.onPrev();
      });
    } else if (e.key === 'ArrowRight') {
      activeModals.forEach(modal => {
        const hook = modalHooks.get(modal);
        if (hook && hook.onNext) hook.onNext();
      });
    } else if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const tag = (document.activeElement?.tagName || '').toUpperCase();
      if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        e.preventDefault();
        const openList = Array.from(activeModals);
        toggleModalExpanded(openList[openList.length - 1]);
      }
    }
  });

  /* Theme Switcher (Single-Key Sun / Moon Toggle + Mobile Theme-Color) */
  const THEME_STORAGE_KEY = SITE_CONFIG.storageKeys.theme;
  const themeToggleBtn = document.getElementById('theme-toggle-btn');
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');

  const applySiteTheme = (themeName, persist = false) => {
    const isLight = themeName === 'light';
    if (isLight) {
      document.documentElement.setAttribute('data-theme', 'light');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }

    if (themeToggleBtn) {
      themeToggleBtn.setAttribute('aria-checked', String(isLight));
      themeToggleBtn.setAttribute('title', isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode');
      themeToggleBtn.setAttribute('aria-label', isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode');
    }

    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', isLight ? '#f2efe8' : '#060808');
    }

    if (persist) {
      try {
        localStorage.setItem(THEME_STORAGE_KEY, isLight ? 'light' : 'dark');
      } catch (e) {}
    }
  };

  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    applySiteTheme(stored === 'light' ? 'light' : 'dark', false);
  } catch (e) {
    applySiteTheme('dark', false);
  }

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      const isLightNow = document.documentElement.getAttribute('data-theme') === 'light';
      applySiteTheme(isLightNow ? 'dark' : 'light', true);
    });
  }

  /* Mobile Back-to-Top Button */
  if (backToTopBtn) {
    window.addEventListener('scroll', syncBackToTop, { passive: true });
    backToTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    });
    syncBackToTop();
  }

  /* Editorial Band Scroll Reveal */
  const revealBands = document.querySelectorAll('.reveal-band');
  if (revealBands.length > 0 && !prefersReducedMotion() && 'IntersectionObserver' in window) {
    const bandObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.08,
      rootMargin: '0px 0px -28px 0px'
    });

    revealBands.forEach(band => {
      const rect = band.getBoundingClientRect();
      if (rect.top > window.innerHeight * 0.92) {
        band.classList.add('reveal-ready');
        bandObserver.observe(band);
      }
    });
  }

  return {
    activeModals,
    openModal,
    closeModal,
    bindModalCloseEvents,
    registerModalHooks,
    attachTouchSwipe,
    isSwipeGuarded,
    openPatchDrawer,
    closePatchDrawer
  };
}