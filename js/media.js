/* ==========================================================================
   TOMATOES & TRANSISTORS // FEATURED PROJECT, AMBIENT VIDEO & AUDIO DECK
   ========================================================================== */
import { SITE_CONFIG } from './config.js?v=62.11';
import { escapeHtml, bindCardKeyboard, fetchWithTimeout, prefersReducedMotion } from './utils.js?v=62.11';

export function initMedia(ui) {
  const { activeModals, openModal, closeModal, bindModalCloseEvents, registerModalHooks, attachTouchSwipe, isSwipeGuarded } = ui;

  /* ------------------------------------------------------------------------
     4. Featured Project Case Study Modal (6-Slide Gallery + Card Swipe/Ticks)
     ------------------------------------------------------------------------ */
  const projectsData = SITE_CONFIG.projects;
  const PROJECT_SHORT_TAGS = [
    'CLOUDFLARE',
    'LIVE SITE',
    '5/5 HEADERS',
    'PATCH AI',
    'TELEMETRY',
    'ES6 CODE'
  ];
  const cardProjectStage = document.getElementById('card-project-stage');
  const featuredProjectImg = document.getElementById('featured-project-img');
  const featuredProjectSlideTag = document.getElementById('featured-project-slide-tag');
  const projectSlideBtns = Array.from(document.querySelectorAll('.project-slide-btn[data-project-slide]'));
  const projectModal = document.getElementById('featured-project-modal');
  const modalProjImg = document.getElementById('modal-project-img');
  const modalProjHeading = document.getElementById('modal-project-heading');
  const modalProjDesc = document.getElementById('modal-project-desc');
  const modalProjPills = document.getElementById('modal-project-pills');
  const modalProjNotes = document.getElementById('modal-project-notes');
  const modalProjTitle = document.getElementById('modal-project-title');
  const modalProjCounter = document.getElementById('modal-project-counter');

  let currentSlide = 0;
  let cardProjectIndex = 0;
  let projectsPreloaded = false;
  let projectSwipeAnimTimer = null;

  const preloadProjectShots = () => {
    if (projectsPreloaded) return;
    projectsPreloaded = true;
    projectsData.forEach(item => {
      const img = new Image();
      img.decoding = 'async';
      img.src = item.img;
    });
  };

  const updateFeaturedProjectCard = (index, direction = null) => {
    if (!projectsData.length) return;
    cardProjectIndex = (index + projectsData.length) % projectsData.length;
    const slide = projectsData[cardProjectIndex];
    const numStr = String(cardProjectIndex + 1).padStart(2, '0');
    const totalStr = String(projectsData.length).padStart(2, '0');
    const shortTag = PROJECT_SHORT_TAGS[cardProjectIndex] || 'SLIDE';

    if (featuredProjectImg) {
      if (featuredProjectImg.getAttribute('src') !== slide.img) {
        featuredProjectImg.src = slide.img;
      }
      featuredProjectImg.alt = slide.title;
      if (direction && !prefersReducedMotion()) {
        if (projectSwipeAnimTimer) clearTimeout(projectSwipeAnimTimer);
        const animClass = direction === 'prev' ? 'art-swipe-prev' : 'art-swipe-next';
        featuredProjectImg.classList.remove('art-swipe-next', 'art-swipe-prev');
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            featuredProjectImg.classList.add(animClass);
          });
        });
        projectSwipeAnimTimer = setTimeout(() => {
          featuredProjectImg.classList.remove('art-swipe-next', 'art-swipe-prev');
        }, 240);
      }
    }

    if (featuredProjectSlideTag) {
      featuredProjectSlideTag.textContent = `${numStr} / ${totalStr} \u00B7 ${shortTag}`;
    }

    if (cardProjectStage) {
      cardProjectStage.setAttribute('data-project-index', String(cardProjectIndex));
      cardProjectStage.setAttribute('aria-label', `Open Case Study slide ${cardProjectIndex + 1}: ${slide.title}`);
    }

    projectSlideBtns.forEach(btn => {
      const match = Number(btn.getAttribute('data-project-slide')) === cardProjectIndex;
      btn.classList.toggle('is-active', match);
      btn.setAttribute('aria-pressed', String(match));
    });
  };

  projectSlideBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      preloadProjectShots();
      const idx = parseInt(btn.getAttribute('data-project-slide'), 10);
      if (!Number.isNaN(idx) && idx !== cardProjectIndex) {
        const dir = idx > cardProjectIndex ? 'next' : 'prev';
        updateFeaturedProjectCard(idx, dir);
      }
    });
  });

  attachTouchSwipe(
    cardProjectStage,
    () => { preloadProjectShots(); updateFeaturedProjectCard(cardProjectIndex + 1, 'next'); },
    () => { preloadProjectShots(); updateFeaturedProjectCard(cardProjectIndex - 1, 'prev'); }
  );

  const updateProjectSlide = (index) => {
    currentSlide = (index + projectsData.length) % projectsData.length;
    const activeData = projectsData[currentSlide];

    if (modalProjImg) {
      modalProjImg.src = activeData.img;
      modalProjImg.alt = activeData.title;
    }
    if (modalProjTitle) {
      const cleanTag = (activeData.tag || activeData.title).replace(/\s*\/\/\s*/g, ' \u00B7 ');
      modalProjTitle.textContent = `Case Study \u00B7 ${cleanTag}`;
    }
    if (modalProjHeading) modalProjHeading.textContent = activeData.title;
    if (modalProjDesc) modalProjDesc.textContent = activeData.desc;
    if (modalProjNotes) modalProjNotes.textContent = activeData.notes;
    if (modalProjCounter) modalProjCounter.textContent = `${currentSlide + 1} / ${projectsData.length}`;

    if (modalProjPills) {
      modalProjPills.innerHTML = activeData.pills
        .map(p => `<span class="tech-pill">${escapeHtml(p)}</span>`)
        .join('');
    }
  };

  const modalProjPrev = document.getElementById('modal-proj-prev');
  const modalProjNext = document.getElementById('modal-proj-next');
  if (modalProjPrev) {
    modalProjPrev.addEventListener('click', (e) => {
      e.stopPropagation();
      updateProjectSlide(currentSlide - 1);
    });
  }
  if (modalProjNext) {
    modalProjNext.addEventListener('click', (e) => {
      e.stopPropagation();
      updateProjectSlide(currentSlide + 1);
    });
  }

  attachTouchSwipe(
    document.getElementById('modal-project-touch'),
    () => updateProjectSlide(currentSlide + 1),
    () => updateProjectSlide(currentSlide - 1)
  );

  document.querySelectorAll('.open-project-modal').forEach(btn => {
    btn.addEventListener('click', (e) => {
      if (isSwipeGuarded()) return;
      e.preventDefault();
      preloadProjectShots();
      const idxAttr = btn.getAttribute('data-project-index');
      const targetIdx = idxAttr !== null ? parseInt(idxAttr, 10) : cardProjectIndex;
      updateProjectSlide(Number.isNaN(targetIdx) ? 0 : targetIdx);
      openModal(projectModal);
    });
  });

  bindModalCloseEvents(projectModal);


  /* ------------------------------------------------------------------------
     6. Ambient Video Telemetry & CRT Glitch Transitions
     ------------------------------------------------------------------------ */
  const gardenFeeds = SITE_CONFIG.gardenFeeds;
  const GARDEN_CYCLE_MS = SITE_CONFIG.timings.gardenCycleMs;
  let currentGardenIndex = 0;

  const growthCard = document.getElementById('growth');
  const cardGardenStage = document.getElementById('card-garden-stage');
  const cardFeedVideo = document.getElementById('card-feed-video');
  const gardenFeedNum = document.getElementById('garden-feed-num');
  const gardenClock = document.getElementById('garden-clock');

  const gardenModal = document.getElementById('living-garden-modal');
  const modalGardenStage = document.getElementById('modal-garden-stage');
  const modalFeedVideo = document.getElementById('modal-feed-video');
  const modalGardenTitle = document.getElementById('modal-garden-title');
  const modalGardenHeading = document.getElementById('modal-garden-heading');
  const modalGardenDesc = document.getElementById('modal-garden-desc');
  const modalGardenClock = document.getElementById('modal-garden-clock');

  bindCardKeyboard(growthCard);

  const triggerCRTGlitch = (stageEl) => {
    if (!stageEl) return;
    stageEl.classList.remove('crt-glitch-active');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        stageEl.classList.add('crt-glitch-active');
      });
    });
    setTimeout(() => {
      stageEl.classList.remove('crt-glitch-active');
    }, 320);
  };

  const loadAndPlayVideo = (videoEl, src, syncTime = 0, poster = '', fallbackSrc = '') => {
    if (!videoEl) return;
    videoEl.muted = true;
    videoEl.defaultMuted = true;
    videoEl.playsInline = true;
    if (poster) {
      videoEl.setAttribute('poster', poster);
    }
    const isNewSrc = videoEl.getAttribute('src') !== src;
    if (isNewSrc) {
      if (fallbackSrc && fallbackSrc !== src) {
        videoEl.addEventListener('error', () => {
          if (videoEl.getAttribute('src') === src) {
            videoEl.setAttribute('src', fallbackSrc);
            videoEl.load();
            if (!prefersReducedMotion()) {
              videoEl.play().catch(() => {});
            }
          }
        }, { once: true });
      }
      videoEl.setAttribute('src', src);
      videoEl.load();
    }
    if (!isNewSrc || syncTime > 0) {
      try {
        videoEl.currentTime = syncTime;
      } catch (e) {}
    }
    if (prefersReducedMotion()) {
      videoEl.pause();
      return;
    }
    const playPromise = videoEl.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {});
    }
  };

  const feedNodeBtns = Array.from(document.querySelectorAll('.feed-node-btn[data-garden-node]'));

  const updateGardenFeed = (index, withGlitch = true) => {
    currentGardenIndex = (index + gardenFeeds.length) % gardenFeeds.length;
    const feed = gardenFeeds[currentGardenIndex];

    if (withGlitch && !prefersReducedMotion()) {
      triggerCRTGlitch(cardGardenStage);
      if (activeModals.has(gardenModal)) {
        triggerCRTGlitch(modalGardenStage);
      }
    }

    if (gardenFeedNum) gardenFeedNum.textContent = feed.num;
    feedNodeBtns.forEach(btn => {
      const match = Number(btn.getAttribute('data-garden-node')) === currentGardenIndex;
      btn.classList.toggle('is-active', match);
      btn.setAttribute('aria-pressed', String(match));
    });
    loadAndPlayVideo(cardFeedVideo, feed.video, 0, feed.poster);

    if (modalGardenTitle) modalGardenTitle.textContent = feed.title;
    if (modalGardenHeading) modalGardenHeading.textContent = feed.heading;
    if (modalGardenDesc) modalGardenDesc.textContent = feed.desc;

    if (activeModals.has(gardenModal)) {
      loadAndPlayVideo(modalFeedVideo, feed.hdVideo || feed.video, 0, feed.poster, feed.video);
    }
  };

  feedNodeBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = parseInt(btn.getAttribute('data-garden-node'), 10);
      if (!Number.isNaN(idx)) {
        updateGardenFeed(idx, true);
        resetGardenInterval();
      }
    });
  });

  updateGardenFeed(0, false);

  if (cardFeedVideo && 'IntersectionObserver' in window) {
    const videoObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting && cardFeedVideo.paused && !prefersReducedMotion()) {
          cardFeedVideo.muted = true;
          cardFeedVideo.play().catch(() => {});
        } else if (!entry.isIntersecting && !cardFeedVideo.paused) {
          cardFeedVideo.pause();
        }
      });
    }, { threshold: 0.15 });
    videoObserver.observe(cardFeedVideo);
  }

  const updateTelemetryClocks = () => {
    const timeStr = new Date().toTimeString().split(' ')[0];
    if (gardenClock) gardenClock.textContent = timeStr;
    if (modalGardenClock) modalGardenClock.textContent = timeStr;
  };
  updateTelemetryClocks();
  setInterval(() => {
    if (!document.hidden) updateTelemetryClocks();
  }, 1000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) updateTelemetryClocks();
  });

  const startGardenInterval = () => {
    if (prefersReducedMotion()) return null;
    return setInterval(() => {
      if (document.hidden) return;
      updateGardenFeed(currentGardenIndex + 1, true);
    }, GARDEN_CYCLE_MS);
  };

  let gardenInterval = startGardenInterval();
  const resetGardenInterval = () => {
    clearInterval(gardenInterval);
    gardenInterval = startGardenInterval();
  };

  if (growthCard) {
    growthCard.addEventListener('mouseenter', () => clearInterval(gardenInterval));
    growthCard.addEventListener('mouseleave', () => {
      if (!activeModals.has(gardenModal)) resetGardenInterval();
    });
  }

  document.querySelectorAll('.open-garden-modal').forEach(btn => {
    btn.addEventListener('click', (e) => {
      if (isSwipeGuarded()) return;
      e.preventDefault();
      clearInterval(gardenInterval);
      const feed = gardenFeeds[currentGardenIndex];
      const syncTime = cardFeedVideo ? cardFeedVideo.currentTime || 0 : 0;

      if (modalGardenTitle) modalGardenTitle.textContent = feed.title;
      if (modalGardenHeading) modalGardenHeading.textContent = feed.heading;
      if (modalGardenDesc) modalGardenDesc.textContent = feed.desc;

      openModal(gardenModal);
      loadAndPlayVideo(modalFeedVideo, feed.hdVideo || feed.video, syncTime, feed.poster, feed.video);
      if (!prefersReducedMotion()) triggerCRTGlitch(modalGardenStage);
    });
  });

  bindModalCloseEvents(gardenModal, () => {
    if (modalFeedVideo) modalFeedVideo.pause();
    closeModal(gardenModal);
    resetGardenInterval();
  });

  const modalGardenPrev = document.getElementById('modal-garden-prev');
  const modalGardenNext = document.getElementById('modal-garden-next');
  if (modalGardenPrev) {
    modalGardenPrev.addEventListener('click', (e) => {
      e.stopPropagation();
      updateGardenFeed(currentGardenIndex - 1, true);
    });
  }
  if (modalGardenNext) {
    modalGardenNext.addEventListener('click', (e) => {
      e.stopPropagation();
      updateGardenFeed(currentGardenIndex + 1, true);
    });
  }

  attachTouchSwipe(
    cardGardenStage,
    () => { updateGardenFeed(currentGardenIndex + 1, true); resetGardenInterval(); },
    () => { updateGardenFeed(currentGardenIndex - 1, true); resetGardenInterval(); }
  );
  attachTouchSwipe(
    modalGardenStage,
    () => updateGardenFeed(currentGardenIndex + 1, true),
    () => updateGardenFeed(currentGardenIndex - 1, true)
  );


  registerModalHooks(projectModal, {
    onPrev: () => updateProjectSlide(currentSlide - 1),
    onNext: () => updateProjectSlide(currentSlide + 1)
  });

  registerModalHooks(gardenModal, {
    onBeforeEscape: () => { if (modalFeedVideo) modalFeedVideo.pause(); },
    onAfterEscape: () => resetGardenInterval(),
    onPrev: () => updateGardenFeed(currentGardenIndex - 1, true),
    onNext: () => updateGardenFeed(currentGardenIndex + 1, true)
  });

  /* ------------------------------------------------------------------------
     10. Docked YouTube Audio Deck (Lazy-Loaded on Interaction)
     ------------------------------------------------------------------------ */
  const audioDeckCard = document.getElementById('audio-deck-card');
  const ytDrawerToggle = document.getElementById('yt-drawer-toggle');
  const ytTrackRow = audioDeckCard ? audioDeckCard.querySelector('.yt-track-row') : null;
  const ytTrackThumb = document.getElementById('yt-track-thumb');
  const ytTrackTitle = document.getElementById('yt-track-title');
  const ytTrackArtist = document.getElementById('yt-track-artist');
  const ytPrevBtn = document.getElementById('yt-prev-btn');
  const ytPlayBtn = document.getElementById('yt-play-btn');
  const ytNextBtn = document.getElementById('yt-next-btn');
  const ytShuffleBtn = document.getElementById('yt-shuffle-btn');
  const ytMuteBtn = document.getElementById('yt-mute-btn');
  const ytPlaylistLink = document.getElementById('yt-playlist-link');
  const ytTimeElapsed = document.getElementById('yt-time-elapsed');
  const ytTimeDuration = document.getElementById('yt-time-duration');
  const ytProgressTrack = document.getElementById('yt-progress-track');
  const ytProgressFill = document.getElementById('yt-progress-fill');
  const ytHostEl = document.getElementById('yt-audio-host');

  const setAudioDrawerExpanded = (expanded) => {
    if (!audioDeckCard) return;
    audioDeckCard.classList.toggle('is-expanded', expanded);
    if (ytDrawerToggle) {
      ytDrawerToggle.setAttribute('aria-expanded', String(expanded));
      ytDrawerToggle.setAttribute('title', expanded ? 'Collapse audio deck' : 'Expand audio deck');
      ytDrawerToggle.setAttribute('aria-label', expanded ? 'Collapse audio deck' : 'Expand audio deck');
    }
  };

  // Always start closed (slim bar) on page load / BFCache restore; never auto-start music
  setAudioDrawerExpanded(false);
  window.addEventListener('pageshow', () => setAudioDrawerExpanded(false));

  if (ytDrawerToggle && audioDeckCard) {
    ytDrawerToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      setAudioDrawerExpanded(!audioDeckCard.classList.contains('is-expanded'));
    });

    if (ytTrackRow) {
      ytTrackRow.addEventListener('click', () => {
        if (window.innerWidth <= 768) {
          setAudioDrawerExpanded(!audioDeckCard.classList.contains('is-expanded'));
        }
      });
    }

    window.addEventListener('tt:collapse-audio-drawer', () => {
      setAudioDrawerExpanded(false);
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && audioDeckCard.classList.contains('is-expanded') && activeModals.size === 0) {
        setAudioDrawerExpanded(false);
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 768 && audioDeckCard.classList.contains('is-expanded')) {
        setAudioDrawerExpanded(false);
      }
    }, { passive: true });
  }

  if (ytPlaylistLink) ytPlaylistLink.href = SITE_CONFIG.audio.playlistUrl;
  if (ytTrackTitle) ytTrackTitle.textContent = 'T&T Workshop Mix';
  if (ytTrackArtist) ytTrackArtist.textContent = 'Ready to play';

  const YT_SVG_PLAY = `<svg class="yt-ctrl-svg yt-play-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5-11-6.5z"/></svg>`;
  const YT_SVG_PAUSE = `<svg class="yt-ctrl-svg yt-play-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>`;
  const YT_SVG_VOL = `<svg class="yt-ctrl-svg yt-vol-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>`;
  const YT_SVG_MUTE = `<svg class="yt-ctrl-svg yt-vol-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>`;

  const YT_MAX_CONSECUTIVE_ERRORS = 4;
  const ytArtistCache = new Map();
  let ytPlayer = null;
  let ytReady = false;
  let ytApiRequested = false;
  let ytPendingAction = null;
  let ytProgressTimer = null;
  let ytConsecutiveErrors = 0;
  let ytMetaRetryTimers = [];
  let ytWantPlayOnCue = false;

  const formatAudioTime = (sec) => {
    if (!Number.isFinite(sec) || sec < 0) return '00:00';
    const total = Math.floor(sec);
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const cleanYouTubeArtist = (author = '') => {
    const cleaned = String(author)
      .replace(/\s*-\s*Topic$/i, '')
      .replace(/\s*Official\s*Artist\s*Channel$/i, '')
      .replace(/\s*VEVO$/i, '')
      .trim();
    return cleaned || 'Tomatoes & Transistors Mix';
  };

  const fetchTrackArtistFallback = async (videoId) => {
    if (!videoId || !ytTrackArtist) return;

    if (ytArtistCache.has(videoId)) {
      const cached = ytArtistCache.get(videoId);
      if (cached) ytTrackArtist.textContent = cached;
      return;
    }

    ytArtistCache.set(videoId, null);
    try {
      const url = `https://noembed.com/embed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}`;
      const res = await fetchWithTimeout(url, {}, 4000);
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.author_name) {
        const cleaned = cleanYouTubeArtist(data.author_name);
        ytArtistCache.set(videoId, cleaned);
        const activeId = ytPlayer && typeof ytPlayer.getVideoData === 'function'
          ? ytPlayer.getVideoData()?.video_id
          : null;
        if (!activeId || activeId === videoId) {
          ytTrackArtist.textContent = cleaned;
        }
      }
    } catch (e) {}
  };

  const stopAudioProgressTimer = () => {
    if (ytProgressTimer) {
      clearInterval(ytProgressTimer);
      ytProgressTimer = null;
    }
  };

  const clearAudioMetaRetries = () => {
    ytMetaRetryTimers.forEach(t => clearTimeout(t));
    ytMetaRetryTimers = [];
  };

  const syncAudioProgress = () => {
    if (!ytPlayer || !ytReady) return;
    const rawCurrent = typeof ytPlayer.getCurrentTime === 'function' ? ytPlayer.getCurrentTime() : 0;
    const rawDuration = typeof ytPlayer.getDuration === 'function' ? ytPlayer.getDuration() : 0;
    const current = Number.isFinite(rawCurrent) && rawCurrent > 0 ? rawCurrent : 0;
    const duration = Number.isFinite(rawDuration) && rawDuration > 0 ? rawDuration : 0;
    const pct = duration > 0 ? Math.min(100, Math.max(0, (current / duration) * 100)) : 0;

    if (ytTimeElapsed) ytTimeElapsed.textContent = formatAudioTime(current);
    if (ytTimeDuration) ytTimeDuration.textContent = formatAudioTime(duration);
    if (ytProgressFill) ytProgressFill.style.width = `${pct.toFixed(1)}%`;
    if (ytProgressTrack) ytProgressTrack.setAttribute('aria-valuenow', String(Math.round(pct)));
  };

  const startAudioProgressTimer = () => {
    stopAudioProgressTimer();
    syncAudioProgress();
    ytProgressTimer = setInterval(syncAudioProgress, 500);
  };

  const syncAudioUI = (state) => {
    const isPlaying = state === 1;
    const isPinned = isPlaying || state === 3 || ytWantPlayOnCue || Boolean(ytPendingAction);

    if (audioDeckCard) {
      audioDeckCard.classList.toggle('audio-playing', isPlaying);
      audioDeckCard.classList.toggle('audio-pinned', isPinned);
    }
    if (ytPlayBtn) {
      ytPlayBtn.innerHTML = isPlaying ? YT_SVG_PAUSE : YT_SVG_PLAY;
    }

    if (isPlaying) {
      ytConsecutiveErrors = 0;
      startAudioProgressTimer();
    } else {
      stopAudioProgressTimer();
      syncAudioProgress();
    }

    let hasTitle = false;
    let hasArtist = false;
    if (ytPlayer && typeof ytPlayer.getVideoData === 'function') {
      const vData = ytPlayer.getVideoData();
      if (vData) {
        if (ytTrackTitle && vData.title) {
          ytTrackTitle.textContent = vData.title;
          hasTitle = true;
        }
        if (ytTrackArtist) {
          if (vData.author) {
            const cleaned = cleanYouTubeArtist(vData.author);
            ytTrackArtist.textContent = cleaned;
            if (vData.video_id) ytArtistCache.set(vData.video_id, cleaned);
            hasArtist = true;
          } else if (vData.video_id) {
            const cachedArtist = ytArtistCache.get(vData.video_id);
            if (cachedArtist) {
              ytTrackArtist.textContent = cachedArtist;
              hasArtist = true;
            } else {
              fetchTrackArtistFallback(vData.video_id);
            }
          }
        }
        if (ytTrackThumb && vData.video_id) {
          const thumbUrl = `https://i.ytimg.com/vi/${vData.video_id}/hqdefault.jpg`;
          if (ytTrackThumb.getAttribute('src') !== thumbUrl) {
            ytTrackThumb.onerror = () => {
              ytTrackThumb.onerror = null;
              ytTrackThumb.src = 'images/site/HeroBan.jpg';
            };
            ytTrackThumb.src = thumbUrl;
            ytTrackThumb.alt = vData.title ? `${vData.title} cover art` : 'Track cover';
          }
        }
      }
    }

    return hasTitle && hasArtist;
  };

  const scheduleAudioMetaSync = () => {
    clearAudioMetaRetries();
    [350, 900, 1800, 3200].forEach(delay => {
      const timer = setTimeout(() => {
        if (!ytPlayer || !ytReady) return;
        const currentState = typeof ytPlayer.getPlayerState === 'function' ? ytPlayer.getPlayerState() : -1;
        const complete = syncAudioUI(currentState);
        if (complete) clearAudioMetaRetries();
      }, delay);
      ytMetaRetryTimers.push(timer);
    });
  };

  const playRandomFromPlaylist = () => {
    if (!ytPlayer || !ytReady) return;
    const list = typeof ytPlayer.getPlaylist === 'function' ? ytPlayer.getPlaylist() : null;
    if (Array.isArray(list) && list.length > 1) {
      const current = typeof ytPlayer.getPlaylistIndex === 'function' ? ytPlayer.getPlaylistIndex() : -1;
      let randIdx = Math.floor(Math.random() * list.length);
      if (randIdx === current) {
        randIdx = (randIdx + 1) % list.length;
      }
      if (typeof ytPlayer.playVideoAt === 'function') {
        ytPlayer.playVideoAt(randIdx);
        return;
      }
    }
    ytPlayer.playVideo();
  };

  const createYtPlayer = () => {
    if (!ytHostEl || !window.YT || !window.YT.Player || ytPlayer) return;
    ytPlayer = new window.YT.Player('yt-audio-host', {
      height: '1',
      width: '1',
      playerVars: {
        listType: 'playlist',
        list: SITE_CONFIG.audio.playlistId,
        autoplay: 0,
        controls: 0,
        modestbranding: 1,
        rel: 0,
        origin: window.location.origin
      },
      events: {
        onReady: () => {
          ytReady = true;
          if (typeof ytPlayer.setShuffle === 'function') {
            ytPlayer.setShuffle(true);
          }

          if (ytPendingAction) {
            const { action, payload } = ytPendingAction;
            ytPendingAction = null;
            if (action === 'toggle' || action === 'shuffle') {
              ytWantPlayOnCue = true;
              const list = typeof ytPlayer.getPlaylist === 'function' ? ytPlayer.getPlaylist() : null;
              if (Array.isArray(list) && list.length > 1 && typeof ytPlayer.loadPlaylist === 'function') {
                const startIdx = Math.floor(Math.random() * list.length);
                ytPlayer.loadPlaylist({
                  listType: 'playlist',
                  list: SITE_CONFIG.audio.playlistId,
                  index: startIdx
                });
              } else {
                ytPlayer.playVideo();
              }
            } else {
              runYtAction(action, payload);
            }
          }

          syncAudioUI(-1);
          scheduleAudioMetaSync();
        },
        onStateChange: (e) => {
          if (e.data === 1) {
            ytWantPlayOnCue = false;
          } else if (e.data === 5 && ytWantPlayOnCue && ytPlayer && typeof ytPlayer.playVideo === 'function') {
            ytWantPlayOnCue = false;
            ytPlayer.playVideo();
          }
          const complete = syncAudioUI(e.data);
          if (!complete) scheduleAudioMetaSync();
        },
        onError: () => {
          ytConsecutiveErrors++;
          if (ytConsecutiveErrors <= YT_MAX_CONSECUTIVE_ERRORS && ytPlayer && typeof ytPlayer.nextVideo === 'function') {
            ytPlayer.nextVideo();
          } else {
            ytWantPlayOnCue = false;
            ytPendingAction = null;
            if (ytTrackTitle) ytTrackTitle.textContent = 'T&T Workshop Mix';
            if (ytTrackArtist) ytTrackArtist.textContent = 'Open playlist via YT \u2197';
            syncAudioUI(-1);
          }
        }
      }
    });
  };

  const initYouTubeAudio = () => {
    if (!ytHostEl) return;
    if (window.YT && window.YT.Player) {
      createYtPlayer();
      return;
    }
    if (ytApiRequested) return;
    ytApiRequested = true;

    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevCallback === 'function') prevCallback();
      createYtPlayer();
    };

    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.async = true;
    tag.onerror = () => {
      ytApiRequested = false;
      ytPendingAction = null;
      ytWantPlayOnCue = false;
      if (audioDeckCard) audioDeckCard.classList.remove('audio-pinned');
      if (ytTrackTitle) ytTrackTitle.textContent = 'T&T Workshop Mix';
      if (ytTrackArtist) ytTrackArtist.textContent = 'Offline \u00B7 open YT \u2197';
    };
    document.head.appendChild(tag);
  };

  const runYtAction = (action, payload = null) => {
    ytConsecutiveErrors = 0;
    if (!ytPlayer || !ytReady) {
      ytPendingAction = { action, payload };
      if (action !== 'mute' && audioDeckCard) {
        audioDeckCard.classList.add('audio-pinned');
      }
      if (ytTrackTitle && action !== 'mute') ytTrackTitle.textContent = 'Loading Deck...';
      if (ytTrackArtist && action !== 'mute') ytTrackArtist.textContent = 'Connecting...';
      initYouTubeAudio();
      return;
    }
    if (action === 'toggle') {
      const state = typeof ytPlayer.getPlayerState === 'function' ? ytPlayer.getPlayerState() : -1;
      if (state === 1) {
        ytPlayer.pauseVideo();
      } else {
        if (audioDeckCard) audioDeckCard.classList.add('audio-pinned');
        ytPlayer.playVideo();
      }
    } else if (action === 'next') {
      if (audioDeckCard) audioDeckCard.classList.add('audio-pinned');
      ytPlayer.nextVideo();
    } else if (action === 'prev') {
      if (audioDeckCard) audioDeckCard.classList.add('audio-pinned');
      ytPlayer.previousVideo();
    } else if (action === 'shuffle') {
      if (audioDeckCard) audioDeckCard.classList.add('audio-pinned');
      playRandomFromPlaylist();
    } else if (action === 'playAt' && typeof payload === 'number') {
      if (typeof ytPlayer.playVideoAt === 'function') {
        if (audioDeckCard) audioDeckCard.classList.add('audio-pinned');
        ytPlayer.playVideoAt(payload);
      }
    } else if (action === 'mute') {
      if (ytPlayer.isMuted()) {
        ytPlayer.unMute();
        if (ytMuteBtn) {
          ytMuteBtn.innerHTML = YT_SVG_VOL;
          ytMuteBtn.classList.remove('is-muted');
        }
      } else {
        ytPlayer.mute();
        if (ytMuteBtn) {
          ytMuteBtn.innerHTML = YT_SVG_MUTE;
          ytMuteBtn.classList.add('is-muted');
        }
      }
    }
  };

  if (ytPlayBtn) ytPlayBtn.addEventListener('click', () => runYtAction('toggle'));
  if (ytNextBtn) ytNextBtn.addEventListener('click', () => runYtAction('next'));
  if (ytPrevBtn) ytPrevBtn.addEventListener('click', () => runYtAction('prev'));
  if (ytShuffleBtn) ytShuffleBtn.addEventListener('click', () => runYtAction('shuffle'));
  if (ytMuteBtn) ytMuteBtn.addEventListener('click', () => runYtAction('mute'));

  if (ytProgressTrack) {
    ytProgressTrack.style.cursor = 'pointer';
    ytProgressTrack.addEventListener('click', (e) => {
      if (!ytPlayer || !ytReady || typeof ytPlayer.getDuration !== 'function') return;
      const duration = ytPlayer.getDuration();
      if (!Number.isFinite(duration) || duration <= 0) return;
      const rect = ytProgressTrack.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      ytPlayer.seekTo(duration * ratio, true);
      syncAudioProgress();
    });
  }

}