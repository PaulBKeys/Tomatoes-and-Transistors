/* ==========================================================================
   TOMATOES & TRANSISTORS // ART ARCHIVES, CMA OPEN ACCESS & RSS FEEDS
   ========================================================================== */
import { SITE_CONFIG } from './config.js?v=62.12';
import { escapeHtml, safeUrl, htmlToPlainText, fetchWithTimeout } from './utils.js?v=62.12';

export function initArchives(ui) {
  const { activeModals, openModal, closeModal, bindModalCloseEvents, registerModalHooks, attachTouchSwipe, isSwipeGuarded } = ui;

  /* ------------------------------------------------------------------------
     5. Personal Art Gallery (ART Tab) & Cleveland Museum of Art (CMA Tab)
        Single Full-Width Feature Card per Tab
     ------------------------------------------------------------------------ */
  const artItems = SITE_CONFIG.artItems;
  const MUSEUM_CACHE_KEY = SITE_CONFIG.storageKeys.museumArt;
  const MUSEUM_CACHE_TTL_MS = SITE_CONFIG.timings.cacheTtlMs;
  const artAnimTimers = new WeakMap();
  const preloadedArt = new Set();

  const valeraiIdx = artItems.findIndex(item => item.file === 'Valerai_by_ashtreyhead.jpg');

  let modalArtSourceType = 'local'; // 'local' | 'museum'
  let localArtIndex = valeraiIdx >= 0 ? valeraiIdx : 0;
  let localCardIndex = localArtIndex;
  let museumArtIndex = 0;
  let museumCardIndex = 0;
  let museumItems = [];
  let museumBatchPromise = null;
  let museumShuffleCount = 0;

  const artFilmstripTrack = document.getElementById('art-filmstrip-track');
  const cardArtCounter = document.getElementById('card-art-counter');
  const cardArtShuffleBtn = document.getElementById('card-art-shuffle');

  const cmaFilmstripTrack = document.getElementById('cma-filmstrip-track');
  const cardCmaCounter = document.getElementById('card-cma-counter');
  const cardCmaShuffleBtn = document.getElementById('card-cma-shuffle');

  const artModal = document.getElementById('digital-archives-modal');
  const modalArtTitle = document.getElementById('art-modal-title');
  const modalArtImg = document.getElementById('modal-art-img');
  const modalArtBackdrop = document.getElementById('modal-art-backdrop');
  const modalArtHeading = document.getElementById('modal-art-heading');
  const modalArtDesc = document.getElementById('modal-art-desc');
  const modalArtCounter = document.getElementById('modal-art-counter');
  const modalArtSource = document.getElementById('modal-art-source');
  const modalArtShuffleBtn = document.getElementById('modal-art-shuffle');

  const getActiveModalArtSource = () => (
    modalArtSourceType === 'museum' && museumItems.length > 0 ? 'museum' : 'local'
  );

  const triggerArtSwipe = (el, direction) => {
    if (!el || !direction) return;
    const prevTimer = artAnimTimers.get(el);
    if (prevTimer) clearTimeout(prevTimer);

    const animClass = direction === 'prev' ? 'art-swipe-prev' : 'art-swipe-next';
    el.classList.remove('art-swipe-next', 'art-swipe-prev');

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        el.classList.add(animClass);
      });
    });

    artAnimTimers.set(el, setTimeout(() => {
      el.classList.remove('art-swipe-next', 'art-swipe-prev');
    }, 240));
  };

  const syncGalleryCounters = () => {
    if (cardArtCounter) {
      cardArtCounter.textContent = `${localCardIndex + 1} / ${artItems.length}`;
    }
    if (cardCmaCounter) {
      cardCmaCounter.textContent = museumItems.length > 0
        ? `${museumCardIndex + 1} / ${museumItems.length}`
        : 'OPEN ACCESS';
    }
  };

  const preloadImageUrl = (url) => {
    if (!url || preloadedArt.has(url)) return;
    preloadedArt.add(url);
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    if (typeof img.decode === 'function') {
      img.decode().catch(() => {});
    }
  };

  const preloadArtAt = (idx, source = getActiveModalArtSource()) => {
    const pool = source === 'museum' && museumItems.length > 0 ? museumItems : artItems;
    if (!pool.length) return;
    const target = pool[(idx + pool.length) % pool.length];
    if (source === 'museum' && target.cardUrl) {
      preloadImageUrl(target.cardUrl);
    } else if (target.file) {
      preloadImageUrl(`images/art/${target.file}`);
    }
  };

  const loadMuseumArtBatch = (forceFresh = false) => {
    if (museumBatchPromise) return museumBatchPromise;

    museumBatchPromise = (async () => {
      if (!forceFresh) {
        try {
          const cachedRaw = localStorage.getItem(MUSEUM_CACHE_KEY);
          if (cachedRaw) {
            const cached = JSON.parse(cachedRaw);
            if (cached && Array.isArray(cached.items) && cached.items.length > 0 && (Date.now() - cached.timestamp < MUSEUM_CACHE_TTL_MS)) {
              museumItems = cached.items;
              return true;
            }
          }
        } catch (e) {}
      }

      try {
        const randomSkip = Math.floor(Math.random() * 1000);
        const endpoint = `https://openaccess-api.clevelandart.org/api/artworks/?cc0=1&has_image=1&limit=30&skip=${randomSkip}`;
        const res = await fetchWithTimeout(endpoint, {}, 8000);
        if (!res.ok) throw new Error('CMA API HTTP error');
        const json = await res.json();

        const valid = (json.data || [])
          .filter(item => item.images && item.images.web && item.images.web.url)
          .map(item => ({
            id: item.id,
            title: item.title || 'Untitled',
            artist: (item.creators && item.creators[0] && item.creators[0].description) || 'Unknown Artist',
            date: item.creation_date || 'n.d.',
            medium: item.technique || 'Public Domain Collection',
            cardUrl: item.images.web.url,
            modalUrl: (item.images.print && item.images.print.url) || item.images.web.url,
            sourceUrl: item.url || `https://www.clevelandart.org/art/${item.accession_number || ''}`
          }));

        if (valid.length > 0) {
          museumItems = valid;
          museumCardIndex = Math.floor(Math.random() * museumItems.length);
          museumArtIndex = museumCardIndex;
          museumShuffleCount = 0;
          try {
            localStorage.setItem(MUSEUM_CACHE_KEY, JSON.stringify({
              timestamp: Date.now(),
              items: museumItems
            }));
          } catch (e) {}
          return true;
        }
      } catch (err) {
        // Offline or rate-limited: UI falls back gracefully to retry card
      }

      return museumItems.length > 0;
    })().finally(() => {
      museumBatchPromise = null;
    });

    return museumBatchPromise;
  };

  const renderSingleGalleryCard = (trackEl, slot) => {
    if (!trackEl || !slot) return;
    const fallbackArt = 'images/art/Valerai_by_ashtreyhead.jpg';
    const safeTitle = escapeHtml(slot.title);
    const safeDesc = escapeHtml(slot.desc);
    const safeImg = escapeHtml(safeUrl(slot.img, fallbackArt));
    const safeTag = escapeHtml(slot.tag);
    trackEl.innerHTML = `
      <button type="button" class="filmstrip-thumb filmstrip-thumb--art filmstrip-thumb--single open-archive-modal" role="listitem" data-art-source="${slot.source}" data-art-index="${slot.index}" aria-haspopup="dialog" aria-label="View ${safeTitle}">
        <span class="filmstrip-img-box">
          <img src="${safeImg}" alt="${safeTitle}" loading="lazy" decoding="async">
          <span class="filmstrip-tag filmstrip-tag--museum">${safeTag}</span>
        </span>
        <span class="filmstrip-text-block">
          <span class="filmstrip-caption clamp-1">${safeTitle}</span>
          <span class="filmstrip-desc clamp-2">${safeDesc}</span>
        </span>
      </button>
    `;
    const renderedImg = trackEl.querySelector('img');
    if (renderedImg) {
      renderedImg.addEventListener('error', () => {
        if (!renderedImg.src.endsWith(fallbackArt)) renderedImg.src = fallbackArt;
      }, { once: true });
    }
  };

  const renderLocalArtCard = (index = localCardIndex) => {
    localCardIndex = ((index % artItems.length) + artItems.length) % artItems.length;
    const item = artItems[localCardIndex];
    const cat = SITE_CONFIG.artCategories[item.type] || SITE_CONFIG.artCategories.landscape;
    syncGalleryCounters();
    renderSingleGalleryCard(artFilmstripTrack, {
      source: 'local',
      index: localCardIndex,
      title: item.title,
      desc: cat.cardDesc,
      img: `images/art/${item.file}`,
      tag: cat.tag
    });
  };

  const renderCmaCard = (index = museumCardIndex) => {
    if (!cmaFilmstripTrack) return;
    if (museumItems.length === 0) {
      syncGalleryCounters();
      cmaFilmstripTrack.innerHTML = `
        <div class="filmstrip-thumb filmstrip-thumb--art filmstrip-thumb--single" role="listitem">
          <span class="filmstrip-img-box">
            <img src="images/art/Valerai_by_ashtreyhead.jpg" alt="CMA offline" loading="lazy" decoding="async">
            <span class="filmstrip-tag filmstrip-tag--museum">CMA CC0</span>
          </span>
          <span class="filmstrip-text-block">
            <span class="filmstrip-caption clamp-1">Cleveland Museum of Art Offline</span>
            <span class="filmstrip-desc clamp-2">Tap the shuffle button to retry fetching CC0 open-access works.</span>
          </span>
        </div>
      `;
      return;
    }

    museumCardIndex = ((index % museumItems.length) + museumItems.length) % museumItems.length;
    const item = museumItems[museumCardIndex];
    syncGalleryCounters();
    renderSingleGalleryCard(cmaFilmstripTrack, {
      source: 'museum',
      index: museumCardIndex,
      title: item.title,
      desc: `${item.artist} \u2022 ${item.date} \u2022 ${item.medium}`,
      img: item.cardUrl,
      tag: 'CMA CC0'
    });
  };

  const applyArtImageWithFallback = (imgEl, backdropEl, primaryUrl, fallbackUrl, altText, fadeIn = false) => {
    if (!imgEl) return;

    const requestId = (Number(imgEl.dataset.artReqId) || 0) + 1;
    imgEl.dataset.artReqId = String(requestId);
    let settled = false;

    if (fadeIn) {
      imgEl.classList.add('is-loading');
      if (backdropEl) backdropEl.classList.add('is-loading');
    }

    const commitImage = (url) => {
      if (settled || imgEl.dataset.artReqId !== String(requestId)) return;
      settled = true;
      clearTimeout(safetyTimer);
      imgEl.src = url;
      imgEl.alt = altText;
      if (backdropEl) backdropEl.src = url;
      if (fadeIn) {
        requestAnimationFrame(() => {
          imgEl.classList.remove('is-loading');
          if (backdropEl) backdropEl.classList.remove('is-loading');
        });
      }
    };

    const safetyTimer = setTimeout(() => {
      commitImage(primaryUrl || fallbackUrl);
    }, 5000);

    const loader = new Image();
    loader.decoding = 'async';
    loader.src = primaryUrl;

    const ready = typeof loader.decode === 'function'
      ? loader.decode()
      : new Promise((resolve, reject) => {
          loader.onload = resolve;
          loader.onerror = reject;
        });

    ready
      .then(() => commitImage(primaryUrl))
      .catch(() => commitImage(fallbackUrl));
  };

  const updateArtModalDisplay = (index, direction = null) => {
    const activeSource = getActiveModalArtSource();
    const isMuseum = activeSource === 'museum';
    const pool = isMuseum ? museumItems : artItems;
    const nextIdx = (index + pool.length) % pool.length;

    if (isMuseum) {
      museumArtIndex = nextIdx;
    } else {
      localArtIndex = nextIdx;
    }

    const item = pool[nextIdx];
    const countLabel = `${nextIdx + 1} / ${pool.length}`;
    const localFallbackImg = `images/art/${artItems[localArtIndex % artItems.length].file}`;

    if (isMuseum) {
      const modalDescText = `${item.artist} \u2022 ${item.date} \u2022 ${item.medium} \u2022 Cleveland Museum of Art (CC0)`;
      const museumImgUrl = item.modalUrl || item.cardUrl;
      const museumFallbackImg = item.cardUrl || localFallbackImg;
      if (modalArtTitle) modalArtTitle.textContent = 'Museum Archive \u00B7 Cleveland Museum of Art';
      applyArtImageWithFallback(modalArtImg, modalArtBackdrop, museumImgUrl, museumFallbackImg, item.title, true);
      if (modalArtHeading) modalArtHeading.textContent = item.title;
      if (modalArtDesc) modalArtDesc.textContent = modalDescText;
      if (modalArtCounter) modalArtCounter.textContent = countLabel;
      if (modalArtSource) {
        modalArtSource.href = safeUrl(item.sourceUrl, 'https://www.clevelandart.org/');
        modalArtSource.textContent = 'View at Cleveland Museum of Art \u2197';
        modalArtSource.style.display = 'inline-flex';
      }
    } else {
      const category = SITE_CONFIG.artCategories[item.type] || SITE_CONFIG.artCategories.landscape;
      const fullPath = `images/art/${item.file}`;
      if (modalArtTitle) modalArtTitle.textContent = `Digital Archives \u00B7 ${category.tag}`;
      applyArtImageWithFallback(modalArtImg, modalArtBackdrop, fullPath, localFallbackImg, item.title, true);
      if (modalArtHeading) modalArtHeading.textContent = item.title;
      if (modalArtDesc) modalArtDesc.textContent = `${category.modalDesc} (${item.file})`;
      if (modalArtCounter) modalArtCounter.textContent = countLabel;
      if (modalArtSource) {
        modalArtSource.style.display = 'none';
      }
    }

    if (direction && activeModals.has(artModal)) {
      triggerArtSwipe(modalArtImg, direction);
    }

    preloadArtAt(nextIdx + 1, activeSource);
    preloadArtAt(nextIdx - 1, activeSource);
  };

  const stepArtModal = (delta = 1) => {
    const dir = delta < 0 ? 'prev' : 'next';
    const baseIdx = getActiveModalArtSource() === 'museum' ? museumArtIndex : localArtIndex;
    updateArtModalDisplay(baseIdx + delta, dir);
  };

  const shuffleModalArt = async () => {
    const activeSource = getActiveModalArtSource();
    if (activeSource === 'museum') {
      museumShuffleCount++;
      if (museumItems.length === 0 || museumShuffleCount >= museumItems.length) {
        const ok = await loadMuseumArtBatch(true);
        if (!ok && museumItems.length === 0) {
          modalArtSourceType = 'local';
        }
      }
    }

    const pool = getActiveModalArtSource() === 'museum' ? museumItems : artItems;
    const baseIdx = getActiveModalArtSource() === 'museum' ? museumArtIndex : localArtIndex;
    if (pool.length <= 1) {
      updateArtModalDisplay(0, 'next');
      return;
    }

    let randomIdx = baseIdx;
    while (randomIdx === baseIdx) {
      randomIdx = Math.floor(Math.random() * pool.length);
    }
    updateArtModalDisplay(randomIdx, 'next');
  };

  const clearArtModalImage = () => {
    if (modalArtImg) {
      modalArtImg.classList.add('is-loading');
      modalArtImg.removeAttribute('src');
    }
    if (modalArtBackdrop) {
      modalArtBackdrop.classList.add('is-loading');
      modalArtBackdrop.removeAttribute('src');
    }
  };

  // Initial render for ART (Valerai) + background load for CMA
  renderLocalArtCard(localCardIndex);
  loadMuseumArtBatch(false).then(() => {
    renderCmaCard(museumCardIndex);
  });

  if (cardArtShuffleBtn) {
    cardArtShuffleBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      let nextIdx = localCardIndex;
      if (artItems.length > 1) {
        while (nextIdx === localCardIndex) {
          nextIdx = Math.floor(Math.random() * artItems.length);
        }
      }
      renderLocalArtCard(nextIdx);
    });
  }

  if (cardCmaShuffleBtn) {
    cardCmaShuffleBtn.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      museumShuffleCount++;
      if (museumItems.length === 0 || museumShuffleCount >= museumItems.length) {
        await loadMuseumArtBatch(true);
      }
      if (museumItems.length > 0) {
        let nextIdx = museumCardIndex;
        if (museumItems.length > 1) {
          while (nextIdx === museumCardIndex) {
            nextIdx = Math.floor(Math.random() * museumItems.length);
          }
        }
        renderCmaCard(nextIdx);
      } else {
        renderCmaCard(0);
      }
    });
  }

  if (modalArtShuffleBtn) {
    modalArtShuffleBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      shuffleModalArt();
    });
  }

  // Delegate clicks on any .open-archive-modal (lane-locked: local -> ART, museum -> CMA)
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('.open-archive-modal');
    if (!trigger) return;
    if (isSwipeGuarded()) return;
    if (e.target.closest('.art-shuffle-btn')) return;

    e.preventDefault();
    const srcAttr = trigger.getAttribute('data-art-source');
    const idxAttr = trigger.getAttribute('data-art-index');
    let startIdx = localArtIndex;

    if (srcAttr === 'museum' && museumItems.length > 0) {
      modalArtSourceType = 'museum';
      const parsed = parseInt(idxAttr, 10);
      if (!Number.isNaN(parsed)) museumArtIndex = parsed;
      startIdx = museumArtIndex;
    } else {
      modalArtSourceType = 'local';
      const parsed = parseInt(idxAttr, 10);
      if (!Number.isNaN(parsed)) localArtIndex = parsed;
      startIdx = localArtIndex;
    }

    clearArtModalImage();
    openModal(artModal);
    updateArtModalDisplay(startIdx, null);
  });

  bindModalCloseEvents(artModal, () => {
    closeModal(artModal);
    clearArtModalImage();
  });

  const modalArtPrev = document.getElementById('modal-art-prev');
  const modalArtNext = document.getElementById('modal-art-next');
  if (modalArtPrev) {
    modalArtPrev.addEventListener('click', (e) => {
      e.stopPropagation();
      stepArtModal(-1);
    });
  }
  if (modalArtNext) {
    modalArtNext.addEventListener('click', (e) => {
      e.stopPropagation();
      stepArtModal(1);
    });
  }

  attachTouchSwipe(
    document.getElementById('modal-art-touch'),
    () => stepArtModal(1),
    () => stepArtModal(-1)
  );
  attachTouchSwipe(
    artFilmstripTrack,
    () => renderLocalArtCard(localCardIndex + 1),
    () => renderLocalArtCard(localCardIndex - 1)
  );
  attachTouchSwipe(
    cmaFilmstripTrack,
    () => renderCmaCard(museumCardIndex + 1),
    () => renderCmaCard(museumCardIndex - 1)
  );


  registerModalHooks(artModal, {
    onAfterEscape: () => clearArtModalImage(),
    onPrev: () => stepArtModal(-1),
    onNext: () => stepArtModal(1)
  });

  const cultureHubCard = document.getElementById('media-filmstrip-card');
  const cultureTabs = Array.from(document.querySelectorAll('[data-culture-tab]'));
  const culturePanels = Array.from(document.querySelectorAll('[data-culture-panel]'));
  const cultureCtrls = Array.from(document.querySelectorAll('[data-culture-ctrl]'));
  const cultureFoots = Array.from(document.querySelectorAll('[data-culture-foot]'));

  const setCultureTab = (tabName) => {
    if (!cultureHubCard || !tabName) return;
    cultureHubCard.setAttribute('data-active-tab', tabName);
    cultureHubCard.classList.toggle('theme-amber', tabName === 'feed' || tabName === 'art' || tabName === 'cma');
    cultureHubCard.classList.toggle('theme-green', tabName === 'grow');
    cultureHubCard.classList.toggle('theme-red', tabName === 'tech');

    cultureTabs.forEach(tab => {
      const isMatch = tab.getAttribute('data-culture-tab') === tabName;
      tab.classList.toggle('is-active', isMatch);
      tab.setAttribute('aria-selected', String(isMatch));
    });

    culturePanels.forEach(panel => {
      const isMatch = panel.getAttribute('data-culture-panel') === tabName;
      panel.hidden = !isMatch;
      panel.classList.toggle('is-active', isMatch);
    });

    cultureCtrls.forEach(ctrl => {
      ctrl.hidden = ctrl.getAttribute('data-culture-ctrl') !== tabName;
    });

    cultureFoots.forEach(foot => {
      foot.hidden = foot.getAttribute('data-culture-foot') !== tabName;
    });
  };

  if (cultureTabs.length > 0) {
    cultureTabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => {
        setCultureTab(tab.getAttribute('data-culture-tab'));
      });

      tab.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const delta = e.key === 'ArrowRight' ? 1 : -1;
          const nextTab = cultureTabs[(idx + delta + cultureTabs.length) % cultureTabs.length];
          if (nextTab) {
            setCultureTab(nextTab.getAttribute('data-culture-tab'));
            nextTab.focus();
          }
        }
      });
    });

    setCultureTab(cultureHubCard?.getAttribute('data-active-tab') || 'art');
  }


  /* ------------------------------------------------------------------------
     8. Dedicated GROW & TECH RSS Feature Cards (Cloudflare Edge RSS Gateway)
     ------------------------------------------------------------------------ */
  const fetchEdgeRssCategory = async (category, fallbackImg) => {
    const base = SITE_CONFIG.network.rssEndpoint;
    if (!base) return [];
    try {
      const res = await fetchWithTimeout(`${base}?category=${encodeURIComponent(category)}`, {}, 7500);
      if (!res.ok) return [];
      const data = await res.json();
      if (!data || !Array.isArray(data.items) || data.items.length === 0) return [];
      return data.items.map(item => ({
        category,
        source: item.source || category.toUpperCase(),
        title: item.title || 'Latest Update',
        desc: item.desc || `Read the latest feature on ${item.source || category.toUpperCase()}.`,
        link: item.link || 'https://github.com/PaulBKeys',
        img: item.img || fallbackImg,
        hasRealImg: Boolean(item.img)
      }));
    } catch (e) {
      return [];
    }
  };

  const initCategoryRssFeeds = async () => {
    const FEED_CACHE_KEY = SITE_CONFIG.storageKeys.dailyFeed;
    const CACHE_TTL_MS = SITE_CONFIG.timings.cacheTtlMs;

    const growTrackEl = document.getElementById('grow-filmstrip-track');
    const techTrackEl = document.getElementById('tech-filmstrip-track');
    const growBadgeEl = document.getElementById('grow-source-badge');
    const techBadgeEl = document.getElementById('tech-source-badge');
    const growShuffleBtn = document.getElementById('card-grow-shuffle');
    const techShuffleBtn = document.getElementById('card-tech-shuffle');

    if (!growTrackEl && !techTrackEl) return;

    const { growFallbackPool, techFallbackPool } = SITE_CONFIG;

    let growPool = [...growFallbackPool];
    let techPool = [...techFallbackPool];
    let growOffset = 0;
    let techOffset = 0;

    const trimCleanCopy = (raw = '', maxChars = 82, isTitle = false) => {
      let clean = String(raw || '')
        .replace(/The post[\s\S]*?appeared first on[\s\S]*$/i, '')
        .replace(/\s*(\[\.{3}\]|\.{3}|…|read more\.?)\s*$/i, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (!clean) return '';
      if (clean.length <= maxChars) return clean;
      const slice = clean.slice(0, maxChars);
      if (!isTitle) {
        const sentenceEnd = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('? '), slice.lastIndexOf('! '));
        if (sentenceEnd >= Math.floor(maxChars * 0.45)) {
          return slice.slice(0, sentenceEnd + 1).trim();
        }
      }
      const sep = isTitle ? Math.max(slice.lastIndexOf(': '), slice.lastIndexOf(' - '), slice.lastIndexOf(' — ')) : -1;
      if (isTitle && sep >= Math.floor(maxChars * 0.48)) {
        return slice.slice(0, sep).trim();
      }
      const lastSpace = slice.lastIndexOf(' ');
      let cut = (lastSpace > 18 ? slice.slice(0, lastSpace) : slice)
        .replace(/[,;:\-\u2014&]+$/, '')
        .trim();
      if (!isTitle) {
        cut = cut.replace(/(?:\s+(?:of|the|a|an|to|and|or|for|with|in|on|at|by|from|as|into|that|this|is|are|was|were))+$/i, '')
          .replace(/[,;:\-\u2014&]+$/, '')
          .trim();
      }
      return isTitle ? cut : (/[.!?]$/.test(cut) ? cut : `${cut}.`);
    };

    const renderCategoryCard = (trackEl, badgeEl, pool, offset, category) => {
      if (!trackEl || !pool.length) return;
      const isTech = category === 'tech';
      const fallbackImg = isTech ? 'images/feeds/server2.jpg' : 'images/feeds/livinggarden.jpg';
      const tagClass = isTech ? 'filmstrip-tag--tech' : 'filmstrip-tag--grow';
      const thumbClass = isTech ? 'filmstrip-thumb--tech' : 'filmstrip-thumb--grow';
      const tagFallback = isTech ? 'TECH' : 'GROW';

      const idx = ((offset % pool.length) + pool.length) % pool.length;
      const item = pool[idx];

      const safeLink = escapeHtml(safeUrl(item.link, 'https://github.com/PaulBKeys'));
      const fullTitle = item.title || 'Latest Update';
      const displayTitle = trimCleanCopy(fullTitle, 42, true) || fullTitle;
      const rawDesc = item.desc || `Read the full article on ${item.source || tagFallback}.`;
      const displayDesc = trimCleanCopy(rawDesc, 78, false) || `Read the latest feature on ${item.source || tagFallback}.`;
      const safeFullTitle = escapeHtml(fullTitle);
      const safeTitle = escapeHtml(displayTitle);
      const safeDesc = escapeHtml(displayDesc);
      const safeSource = escapeHtml(item.source || tagFallback);
      const safeImg = escapeHtml(safeUrl(item.img, fallbackImg));

      if (badgeEl) {
        badgeEl.textContent = `${item.source || tagFallback} (${idx + 1}/${pool.length})`;
      }

      trackEl.innerHTML = `
        <a href="${safeLink}" target="_blank" rel="noopener noreferrer" class="filmstrip-thumb ${thumbClass} filmstrip-thumb--single" role="listitem" title="[${safeSource}] ${safeFullTitle}">
          <span class="filmstrip-img-box">
            <img src="${safeImg}" referrerpolicy="no-referrer" alt="${safeFullTitle}" loading="lazy" decoding="async">
            <span class="filmstrip-tag ${tagClass}">${safeSource}</span>
          </span>
          <span class="filmstrip-text-block">
            <span class="filmstrip-caption clamp-1">${safeTitle}</span>
            <span class="filmstrip-desc clamp-2">${safeDesc}</span>
          </span>
        </a>
      `;
      const renderedImg = trackEl.querySelector('img');
      if (renderedImg) {
        renderedImg.addEventListener('error', () => {
          if (!renderedImg.src.endsWith(fallbackImg)) renderedImg.src = fallbackImg;
        }, { once: true });
      }
    };

    const renderAllCategoryCards = () => {
      renderCategoryCard(growTrackEl, growBadgeEl, growPool, growOffset, 'grow');
      renderCategoryCard(techTrackEl, techBadgeEl, techPool, techOffset, 'tech');
    };

    if (growShuffleBtn) {
      growShuffleBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        growOffset += 1;
        renderCategoryCard(growTrackEl, growBadgeEl, growPool, growOffset, 'grow');
      });
    }

    if (techShuffleBtn) {
      techShuffleBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        techOffset += 1;
        renderCategoryCard(techTrackEl, techBadgeEl, techPool, techOffset, 'tech');
      });
    }

    attachTouchSwipe(
      growTrackEl,
      () => { growOffset += 1; renderCategoryCard(growTrackEl, growBadgeEl, growPool, growOffset, 'grow'); },
      () => { growOffset -= 1; renderCategoryCard(growTrackEl, growBadgeEl, growPool, growOffset, 'grow'); }
    );
    attachTouchSwipe(
      techTrackEl,
      () => { techOffset += 1; renderCategoryCard(techTrackEl, techBadgeEl, techPool, techOffset, 'tech'); },
      () => { techOffset -= 1; renderCategoryCard(techTrackEl, techBadgeEl, techPool, techOffset, 'tech'); }
    );

    let didInitialRender = false;
    try {
      const cachedRaw = localStorage.getItem(FEED_CACHE_KEY);
      if (cachedRaw) {
        const cachedObj = JSON.parse(cachedRaw);
        if (cachedObj && Array.isArray(cachedObj.items) && cachedObj.items.length > 0) {
          const cachedGrow = cachedObj.items.filter(item => item.category === 'grow');
          const cachedTech = cachedObj.items.filter(item => item.category === 'tech');
          if (cachedGrow.length) growPool = cachedGrow;
          if (cachedTech.length) techPool = cachedTech;
          renderAllCategoryCards();
          didInitialRender = true;
          if (Date.now() - cachedObj.timestamp < CACHE_TTL_MS) {
            return;
          }
        }
      }
    } catch (e) {}

    if (!didInitialRender) {
      renderAllCategoryCards();
    }

    const [growLists, techLists] = await Promise.all([
      fetchEdgeRssCategory('grow', 'images/feeds/livinggarden.jpg'),
      fetchEdgeRssCategory('tech', 'images/feeds/server2.jpg')
    ]);

    const growWithImg = growLists.filter(item => item.hasRealImg);
    const techWithImg = techLists.filter(item => item.hasRealImg);
    const finalGrow = growWithImg.length > 0 ? growWithImg : growLists;
    const finalTech = techWithImg.length > 0 ? techWithImg : techLists;

    if (finalGrow.length > 0) growPool = finalGrow;
    if (finalTech.length > 0) techPool = finalTech;

    if (finalGrow.length > 0 || finalTech.length > 0) {
      renderAllCategoryCards();
      try {
        localStorage.setItem(FEED_CACHE_KEY, JSON.stringify({
          timestamp: Date.now(),
          items: [...growPool, ...techPool]
        }));
      } catch (e) {}
    }
  };

  initCategoryRssFeeds();

}