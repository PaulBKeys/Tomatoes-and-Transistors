/* ==========================================================================
   TOMATOES & TRANSISTORS // HOME NET LAB, GITHUB & WAN NETWORK TELEMETRY
   ========================================================================== */
import { SITE_CONFIG } from './config.js?v=62.12';
import { escapeHtml, safeUrl, bindCardKeyboard, copyTextToClipboard, fetchWithTimeout } from './utils.js?v=62.12';

export function initTelemetry(ui) {
  const { openModal, bindModalCloseEvents } = ui;

  /* ------------------------------------------------------------------------
     Top-Right Hero 2-Tab Switcher (CAPABILITIES / NET LAB)
     ------------------------------------------------------------------------ */
  const heroCard = document.getElementById('capabilities-card');
  const heroTabs = heroCard ? Array.from(heroCard.querySelectorAll('[data-hero-tab]')) : [];
  const heroPanelCap = document.getElementById('hero-panel-capabilities');
  const heroPanelNetlab = document.getElementById('hero-panel-netlab');
  const heroTabMeta = document.getElementById('hero-tab-meta');
  const heroNetlabBadge = document.getElementById('hero-netlab-badge');

  const setHeroTab = (tabKey) => {
    if (!heroCard || (tabKey !== 'capabilities' && tabKey !== 'netlab')) return;
    const isNetlab = tabKey === 'netlab';
    heroCard.setAttribute('data-active-hero-tab', tabKey);
    heroCard.classList.toggle('theme-blue', isNetlab);
    heroCard.classList.toggle('theme-green', !isNetlab);

    heroTabs.forEach((tab) => {
      const active = tab.getAttribute('data-hero-tab') === tabKey;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    if (heroPanelCap) heroPanelCap.hidden = isNetlab;
    if (heroPanelNetlab) heroPanelNetlab.hidden = !isNetlab;
    if (heroTabMeta) heroTabMeta.hidden = isNetlab;
    if (heroNetlabBadge) heroNetlabBadge.hidden = !isNetlab;
  };

  heroTabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => {
      setHeroTab(tab.getAttribute('data-hero-tab'));
    });
    tab.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        let nextIdx = idx;
        if (e.key === 'ArrowRight') nextIdx = (idx + 1) % heroTabs.length;
        else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + heroTabs.length) % heroTabs.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = heroTabs.length - 1;
        const nextTab = heroTabs[nextIdx];
        if (nextTab) {
          setHeroTab(nextTab.getAttribute('data-hero-tab'));
          nextTab.focus();
        }
      }
    });
  });

  /* ------------------------------------------------------------------------
     Interactive Home Net Lab Topology Inspector
     ------------------------------------------------------------------------ */
  const netlabNodeBtns = Array.from(document.querySelectorAll('.net-node-chip[data-netlab-node]'));
  const netlabTraces = Array.from(document.querySelectorAll('.net-lab-trace[data-netlab-trace]'));
  const netlabHead = document.getElementById('netlab-inspector-head');
  const netlabDetail = document.getElementById('netlab-inspector-detail');
  const netlabActionBtn = document.getElementById('netlab-action-btn');
  let activeNetlabKey = 'switch';
  let netlabActionTimer = null;

  const syncNetlabActionBtn = (info) => {
    if (!netlabActionBtn || !info) return;
    if (netlabActionTimer) {
      clearTimeout(netlabActionTimer);
      netlabActionTimer = null;
    }
    netlabActionBtn.classList.remove('is-confirmed');
    netlabActionBtn.disabled = false;
    netlabActionBtn.textContent = info.actionLabel || 'LOAD IN SUBNET \u2191';
    netlabActionBtn.title = info.pingAction
      ? 'Run live Cloudflare POP latency probe'
      : `Load ${info.cidr || 'subnet'} into Net Tools CIDR calculator`;
  };

  const selectNetlabNode = (nodeKey) => {
    const info = SITE_CONFIG.netlabNodes && SITE_CONFIG.netlabNodes[nodeKey];
    if (!info) return;
    activeNetlabKey = nodeKey;

    netlabNodeBtns.forEach(btn => {
      const active = btn.getAttribute('data-netlab-node') === nodeKey;
      btn.classList.toggle('is-selected', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    netlabTraces.forEach(trace => {
      const traceId = trace.getAttribute('data-netlab-trace');
      trace.classList.toggle('is-active', info.traces.includes(traceId));
    });

    if (netlabHead) netlabHead.textContent = info.head;
    if (netlabDetail) netlabDetail.textContent = info.detail;
    syncNetlabActionBtn(info);
  };

  if (netlabNodeBtns.length > 0) {
    netlabNodeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        selectNetlabNode(btn.getAttribute('data-netlab-node'));
      });
    });
    selectNetlabNode('switch');
  }

  /* ------------------------------------------------------------------------
     9. GitHub Telemetry & Repository Modal (3 Commits on Card, 10 in Modal)
     ------------------------------------------------------------------------ */
  const GH_REPO_LABEL = SITE_CONFIG.github.repoLabel;
  const GH_REPO_URL = SITE_CONFIG.github.repoUrl;
  const GH_API_BASE = SITE_CONFIG.github.apiBase;
  const GH_COMMIT_LIMIT = SITE_CONFIG.github.commitLimit || 10;
  const GH_CACHE_KEY = SITE_CONFIG.storageKeys.github;
  const GH_CACHE_TTL_MS = SITE_CONFIG.timings.cacheTtlMs;
  const defaultLangSplit = SITE_CONFIG.github.defaultLangSplit;

  const githubCardRepoLink = document.getElementById('github-card-repo-link');
  bindCardKeyboard(document.getElementById('github-feed-content'));
  const githubModal = document.getElementById('github-repo-modal');
  const githubModalRepoName = document.getElementById('github-modal-repo-name');
  const githubModalRepoBadge = document.getElementById('github-modal-repo-badge');
  const githubModalRepoLink = document.getElementById('github-modal-repo-link');
  const githubModalCommitsLink = document.getElementById('github-modal-commits-link');
  const githubModalCount = document.getElementById('github-modal-count');
  const githubModalLangBar = document.getElementById('github-modal-lang-bar');
  const githubModalLangLegend = document.getElementById('github-modal-lang-legend');
  const githubModalCommits = document.getElementById('github-modal-commits');

  if (githubCardRepoLink) githubCardRepoLink.href = GH_REPO_URL;
  if (githubModalRepoName) githubModalRepoName.textContent = GH_REPO_LABEL;
  if (githubModalRepoBadge) githubModalRepoBadge.href = GH_REPO_URL;
  if (githubModalRepoLink) githubModalRepoLink.href = GH_REPO_URL;
  if (githubModalCommitsLink) githubModalCommitsLink.href = `${GH_REPO_URL}/commits/main`;

  document.querySelectorAll('.open-github-modal').forEach(btn => {
    btn.addEventListener('click', (e) => {
      if (e.target.closest('a')) return;
      e.preventDefault();
      openModal(githubModal);
    });
  });
  bindModalCloseEvents(githubModal);

  const buildLangBarSegmentsHtml = (langSplit) => `
    <span class="gh-lang-seg gh-seg-html" style="width: ${langSplit.html}%"></span>
    <span class="gh-lang-seg gh-seg-css" style="width: ${langSplit.css}%"></span>
    <span class="gh-lang-seg gh-seg-js" style="width: ${langSplit.js}%"></span>
  `;

  const buildLangLegendItemsHtml = (langSplit) => `
    <div class="gh-legend-items">
      <span class="gh-legend-item"><i class="gh-legend-dot gh-seg-html"></i>HTML ${langSplit.html}%</span>
      <span class="gh-legend-item"><i class="gh-legend-dot gh-seg-css"></i>CSS ${langSplit.css}%</span>
      <span class="gh-legend-item"><i class="gh-legend-dot gh-seg-js"></i>JS ${langSplit.js}%</span>
    </div>
  `;

  const renderGitHubModal = (commitsList, langSplit = defaultLangSplit) => {
    const visibleCommits = commitsList.slice(0, GH_COMMIT_LIMIT);

    if (githubModalCount) {
      const label = visibleCommits.length === 1 ? '1 COMMIT' : `${visibleCommits.length} COMMITS`;
      githubModalCount.textContent = `LAST ${label}`;
    }

    if (githubModalLangBar) {
      githubModalLangBar.innerHTML = buildLangBarSegmentsHtml(langSplit);
    }

    if (githubModalLangLegend) {
      githubModalLangLegend.innerHTML = `
        ${buildLangLegendItemsHtml(langSplit)}
        <span class="gh-branch-tag">SYNCED LIVE</span>
      `;
    }

    if (!githubModalCommits) return;

    githubModalCommits.innerHTML = visibleCommits.map((c, idx) => {
      const numStr = String(idx + 1).padStart(2, '0');
      const commitHref = escapeHtml(safeUrl(c.url, GH_REPO_URL));
      const safeDate = escapeHtml(c.dateStr);
      const safeHash = escapeHtml(c.hash);
      const safeMsg = escapeHtml(c.msg);
      const safeAuthor = escapeHtml(c.author || 'PaulBKeys');

      return `
        <a href="${commitHref}" target="_blank" rel="noopener noreferrer" class="github-modal-commit-row" title="Open commit #${safeHash} on GitHub">
          <span class="gh-modal-index">${numStr}</span>
          <div class="gh-modal-commit-body">
            <div class="gh-modal-commit-meta">
              <span class="gh-commit-date">${safeDate}</span>
              <span class="gh-commit-hash">#${safeHash}</span>
              <span class="gh-modal-author">@${safeAuthor}</span>
            </div>
            <div class="gh-modal-commit-msg">${safeMsg}</div>
          </div>
          <span class="gh-modal-arrow" aria-hidden="true">&#8599;</span>
        </a>
      `;
    }).join('');
  };

  const formatCompactCommitMsg = (raw = '', maxChars = 68) => {
    const clean = String(raw || '').replace(/\s+/g, ' ').trim();
    if (clean.length <= maxChars) return clean;
    const slice = clean.slice(0, maxChars);
    const lastComma = slice.lastIndexOf(',');
    if (lastComma >= Math.floor(maxChars * 0.55)) {
      return slice.slice(0, lastComma).trim();
    }
    const lastSpace = slice.lastIndexOf(' ');
    return (lastSpace > 24 ? slice.slice(0, lastSpace) : slice).replace(/[,;:\-\u2014&]+$/, '').trim();
  };

  const renderGitHubTelemetry = (container, commitsList, langSplit = defaultLangSplit) => {
    const commitsHtml = commitsList.slice(0, 3).map(c => {
      const safeDate = escapeHtml(c.dateStr);
      const safeHash = escapeHtml(c.hash);
      const safeMsg = escapeHtml(formatCompactCommitMsg(c.msg));
      const fullTitle = escapeHtml(c.msg);
      return `
        <div class="github-commit-item" title="${fullTitle}">
          <span class="gh-commit-date">${safeDate}</span> <span class="gh-commit-hash">#${safeHash}</span>
          <span class="github-commit-msg">${safeMsg}</span>
        </div>
      `;
    }).join('');

    container.innerHTML = `
      <div class="gh-commits-list">
        ${commitsHtml}
      </div>
      <div class="gh-telemetry-wrap">
        <div class="gh-lang-bar" title="Repository Code Composition">
          ${buildLangBarSegmentsHtml(langSplit)}
        </div>
        <div class="gh-lang-legend">
          ${buildLangLegendItemsHtml(langSplit)}
          <span class="gh-branch-tag"><svg class="tele-inline-icon tele-icon--branch" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="6" y1="3" x2="6" y2="15"></line><circle cx="18" cy="6" r="3"></circle><circle cx="6" cy="18" r="3"></circle><path d="M18 9a9 9 0 0 1-9 9"></path></svg>MAIN &#10003;</span>
        </div>
      </div>
    `;

    renderGitHubModal(commitsList, langSplit);

    const shopVersionTag = document.getElementById('shop-version-tag');
    if (shopVersionTag && Array.isArray(commitsList)) {
      const versionCommit = commitsList.find(c => /(?:^|[\s_-])(V\d+(?:\.\d+)?)\b/i.test(c.msg || ''));
      const match = versionCommit && versionCommit.msg.match(/(?:^|[\s_-])(V\d+(?:\.\d+)?)\b/i);
      if (match) {
        shopVersionTag.textContent = `SHOP_${match[1].toUpperCase()}`;
      }
    }
  };

  const fetchGitHub = async () => {
    const container = document.getElementById('github-feed-content');
    if (!container) return;

    let cachedData = null;
    try {
      const cachedRaw = localStorage.getItem(GH_CACHE_KEY);
      if (cachedRaw) {
        cachedData = JSON.parse(cachedRaw);
        if (cachedData && Array.isArray(cachedData.commits) && cachedData.commits.length > 0) {
          renderGitHubTelemetry(container, cachedData.commits, cachedData.langSplit || defaultLangSplit);
          if (Date.now() - cachedData.timestamp < GH_CACHE_TTL_MS) {
            return;
          }
        }
      }
    } catch (e) {}

    let langSplit = (cachedData && cachedData.langSplit) ? { ...cachedData.langSplit } : { ...defaultLangSplit };

    try {
      const [commitsRes, langsRes] = await Promise.all([
        fetchWithTimeout(`${GH_API_BASE}/commits?per_page=${GH_COMMIT_LIMIT}`, {}, 7000),
        fetchWithTimeout(`${GH_API_BASE}/languages`, {}, 7000)
      ]);

      if (langsRes.ok) {
        const langBytes = await langsRes.json();
        const hBytes = langBytes.HTML || 0;
        const cBytes = langBytes.CSS || 0;
        const jBytes = langBytes.JavaScript || 0;
        const total = hBytes + cBytes + jBytes;
        if (total > 0) {
          const htmlPct = Math.max(5, Math.round((hBytes / total) * 100));
          const cssPct = Math.max(5, Math.round((cBytes / total) * 100));
          const jsPct = Math.max(5, 100 - htmlPct - cssPct);
          langSplit = { html: htmlPct, css: cssPct, js: jsPct };
        }
      }

      if (commitsRes.ok) {
        const commits = await commitsRes.json();
        if (Array.isArray(commits) && commits.length > 0) {
          const formattedCommits = commits.slice(0, GH_COMMIT_LIMIT).map(c => {
            const hash = c.sha.substring(0, 7);
            const d = new Date(c.commit.author.date);
            const diffDays = Math.floor((Date.now() - d.getTime()) / 86400000);
            const dateStr = diffDays <= 0
              ? 'Today'
              : diffDays === 1
                ? '1d ago'
                : diffDays < 30
                  ? `${diffDays}d ago`
                  : `${d.getMonth() + 1}/${d.getDate()}`;
            const msg = c.commit.message.split('\n')[0];
            const author = (c.author && c.author.login) || (c.commit && c.commit.author && c.commit.author.name) || 'PaulBKeys';
            const url = c.html_url || GH_REPO_URL;
            return { hash, dateStr, msg, author, url };
          });

          try {
            localStorage.setItem(GH_CACHE_KEY, JSON.stringify({
              timestamp: Date.now(),
              commits: formattedCommits,
              langSplit
            }));
          } catch (e) {}

          renderGitHubTelemetry(container, formattedCommits, langSplit);
          return;
        }
      }
    } catch (err) {}

    if (cachedData && Array.isArray(cachedData.commits) && cachedData.commits.length > 0) {
      renderGitHubTelemetry(container, cachedData.commits, langSplit);
      return;
    }

    renderGitHubTelemetry(container, SITE_CONFIG.github.fallbackCommits, langSplit);
  };

  fetchGitHub();


  /* ------------------------------------------------------------------------
     11. Net / IP Telemetry (WAN Lookup + Edge Ping + Protocol + Hardware)
     ------------------------------------------------------------------------ */
  const netTelemetryCard = document.getElementById('nt-visitor-panel') || document.getElementById('net-telemetry-card');
  const netStatusBadge = document.getElementById('net-status-badge');
  const vitalsPopBadge = document.getElementById('vitals-pop-badge');
  const vitalsPingVal = document.getElementById('vitals-ping-val');
  const vitalsPopVal = document.getElementById('vitals-pop-val');
  const openHttpTabBtn = document.getElementById('open-http-tab-btn');
  const openVisitorTabBtn = document.getElementById('open-visitor-tab-btn');

  const syncVitalsEdge = (pingText, popLabel, badgeText = '', isOnline = true) => {
    if (vitalsPingVal && pingText !== null) vitalsPingVal.textContent = pingText;
    if (vitalsPopVal && popLabel !== null) vitalsPopVal.textContent = popLabel;
    if (vitalsPopBadge && badgeText) {
      vitalsPopBadge.textContent = badgeText;
      vitalsPopBadge.classList.toggle('is-live', isOnline);
    }
  };

  if (openHttpTabBtn) {
    openHttpTabBtn.addEventListener('click', () => {
      window.dispatchEvent(new CustomEvent('tt:nettools-load', {
        detail: { tool: 'http', autoRun: true, focusInput: true }
      }));
    });
  }

  if (openVisitorTabBtn) {
    openVisitorTabBtn.addEventListener('click', () => {
      window.dispatchEvent(new CustomEvent('tt:nettools-load', {
        detail: { tool: 'visitor' }
      }));
    });
  }
  const netIpValue = document.getElementById('net-ip-value');
  const netLookupBtn = document.getElementById('net-lookup-btn');
  const netSpeedBtn = document.getElementById('net-speed-btn');
  const netCopyBtn = document.getElementById('net-copy-btn');
  const netIspVal = document.getElementById('net-isp-val');
  const netLocVal = document.getElementById('net-loc-val');
  const netLinkLabel = document.getElementById('net-link-label');
  const netLinkVal = document.getElementById('net-link-val');
  const netPingVal = document.getElementById('net-ping-val');
  const netProtoVal = document.getElementById('net-proto-val');
  const netEnvVal = document.getElementById('net-env-val');
  const netClientVal = document.getElementById('net-client-val');
  const netHwVal = document.getElementById('net-hw-val');
  const netSignalLabel = document.getElementById('net-signal-label');
  const netSignalTrack = document.getElementById('net-signal-track');
  const netSignalFill = document.getElementById('net-signal-fill');

  let netRevealed = false;
  let netLastIp = '';
  let netCopyTimer = null;
  let netSpeedMeasured = false;
  let netSpeedRunning = false;

  const setUplinkMeter = (percent, labelText, stateClass = '') => {
    const clamped = Math.max(0, Math.min(100, Math.round(percent)));
    if (netSignalLabel) {
      netSignalLabel.textContent = labelText;
      netSignalLabel.classList.remove('is-good', 'is-mid', 'is-low', 'is-testing');
      if (stateClass) netSignalLabel.classList.add(stateClass);
    }
    if (netSignalFill) {
      netSignalFill.style.width = `${clamped}%`;
      netSignalFill.classList.remove('is-good', 'is-mid', 'is-low', 'is-testing');
      if (stateClass) netSignalFill.classList.add(stateClass);
    }
    if (netSignalTrack) {
      netSignalTrack.setAttribute('aria-valuenow', String(clamped));
    }
  };

  const detectProtocolTls = () => {
    if (!netProtoVal) return;
    let proto = '';
    try {
      const navEntry = performance.getEntriesByType('navigation')[0];
      const hop = (navEntry && navEntry.nextHopProtocol) ? navEntry.nextHopProtocol.toLowerCase() : '';
      if (hop.startsWith('h3')) proto = 'HTTP/3';
      else if (hop === 'h2') proto = 'HTTP/2';
      else if (hop.startsWith('http/1')) proto = 'HTTP/1.1';
    } catch (e) {}

    const isHttps = window.location.protocol === 'https:';
    const tlsLabel = isHttps ? 'TLS' : 'LOCAL';
    netProtoVal.textContent = proto ? `${proto} • ${tlsLabel}` : (isHttps ? 'HTTPS • TLS' : 'HTTP • LOCAL');
  };

  const detectClientHardware = () => {
    if (netClientVal) {
      const ua = navigator.userAgent || '';
      let browser = 'Browser';
      if (/Edg\//i.test(ua)) browser = 'Edge';
      else if (/OPR\//i.test(ua)) browser = 'Opera';
      else if (/Firefox\//i.test(ua)) browser = 'Firefox';
      else if (/Chrome\//i.test(ua)) browser = 'Chrome';
      else if (/Safari\//i.test(ua)) browser = 'Safari';

      let os = (navigator.userAgentData && navigator.userAgentData.platform) || '';
      if (!os) {
        if (/Windows/i.test(ua)) os = 'Windows';
        else if (/Android/i.test(ua)) os = 'Android';
        else if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
        else if (/Mac OS X/i.test(ua)) os = 'macOS';
        else if (/Linux/i.test(ua)) os = 'Linux';
        else os = 'OS';
      }
      netClientVal.textContent = `${browser} • ${os}`;
    }

    if (netHwVal) {
      const cores = navigator.hardwareConcurrency;
      const ram = navigator.deviceMemory;
      if (cores && ram) {
        netHwVal.textContent = `${cores}T • ${ram}GB+ RAM`;
        netHwVal.title = `${cores} logical threads • ${ram}GB+ reported memory`;
      } else if (cores) {
        netHwVal.textContent = `${cores} Threads`;
        netHwVal.removeAttribute('title');
      } else if (ram) {
        netHwVal.textContent = `${ram}GB+ RAM`;
        netHwVal.removeAttribute('title');
      } else {
        netHwVal.textContent = 'Standard';
        netHwVal.removeAttribute('title');
      }
    }
  };

  const netSparklineLine = document.getElementById('net-sparkline-line');
  const netSparklineArea = document.getElementById('net-sparkline-area');
  const netSparklineReadout = document.getElementById('net-sparkline-readout');
  const pingHistory = [];

  const renderPingSparkline = (ms) => {
    if (typeof ms === 'number' && ms > 0) {
      pingHistory.push(ms);
      if (pingHistory.length > 14) pingHistory.shift();
    }
    if (!netSparklineLine || !netSparklineArea || pingHistory.length === 0) return;

    const samples = pingHistory.length === 1
      ? [Math.max(1, Math.round(pingHistory[0] * 1.06)), Math.max(1, Math.round(pingHistory[0] * 0.96)), pingHistory[0]]
      : pingHistory;
    const minVal = Math.min(...samples);
    const maxVal = Math.max(...samples);
    const span = Math.max(12, maxVal - minVal);
    const width = 240;
    const topPad = 5;
    const bottomY = 30;
    const usableH = bottomY - topPad;

    const pts = samples.map((val, idx) => {
      const x = samples.length === 1 ? width : Math.round((idx / (samples.length - 1)) * width);
      const norm = (val - minVal) / span;
      const y = Math.round(bottomY - (0.18 + norm * 0.68) * usableH);
      return `${x},${y}`;
    });

    netSparklineLine.setAttribute('points', pts.join(' '));
    netSparklineArea.setAttribute('points', `0,34 ${pts.join(' ')} ${width},34`);
    if (netSparklineReadout) {
      const latest = pingHistory[pingHistory.length - 1];
      netSparklineReadout.textContent = pingHistory.length > 1
        ? `${minVal}-${maxVal} ms`
        : `${latest} ms LIVE`;
    }
  };

  let lastEdgeColo = '';

  const probeEdgePing = async () => {
    if (!netPingVal) return null;
    if (!navigator.onLine) {
      netPingVal.textContent = 'OFFLINE';
      if (netSparklineReadout) netSparklineReadout.textContent = 'OFFLINE';
      syncVitalsEdge('OFFLINE', 'NO LINK', 'OFFLINE', false);
      return null;
    }
    const baseUrl = SITE_CONFIG.network.speedEndpoint;
    const makeNonce = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const recordPing = (warmMs, ms, label) => {
      netPingVal.textContent = `${ms} ms • ${label}`;
      syncVitalsEdge(`${ms} ms`, label, `${label} \u00B7 LIVE`, true);
      if (pingHistory.length === 0) {
        renderPingSparkline(Math.min(warmMs, Math.round(ms * 1.45)));
      }
      renderPingSparkline(ms);
      return ms;
    };

    // Tier 1: Own Cloudflare Worker edge ping (/api/ping) with POP code
    try {
      const pingUrl = SITE_CONFIG.network.pingEndpoint;
      const w0 = performance.now();
      await fetchWithTimeout(`${pingUrl}?nc=${makeNonce()}`, { cache: 'no-store' }, 4500);
      const warmMs = Math.max(1, Math.round(performance.now() - w0));
      const t0 = performance.now();
      const res = await fetchWithTimeout(`${pingUrl}?nc=${makeNonce()}`, { cache: 'no-store' }, 4500);
      const ms = Math.max(1, Math.round(performance.now() - t0));
      let colo = '';
      try {
        const data = await res.json();
        if (data && typeof data.colo === 'string' && /^[A-Z]{3}$/.test(data.colo)) {
          colo = data.colo;
          lastEdgeColo = colo;
        }
      } catch (e) {}
      return recordPing(warmMs, ms, colo ? `CF ${colo}` : 'CF EDGE');
    } catch (e) {
      // Tier 2 failover: Cloudflare speed edge
      try {
        const w0 = performance.now();
        await fetchWithTimeout(`${baseUrl}?bytes=0&nc=${makeNonce()}`, { cache: 'no-store' }, 4500);
        const warmMs = Math.max(1, Math.round(performance.now() - w0));
        const t0 = performance.now();
        await fetchWithTimeout(`${baseUrl}?bytes=0&nc=${makeNonce()}`, { cache: 'no-store' }, 4500);
        const ms = Math.max(1, Math.round(performance.now() - t0));
        return recordPing(warmMs, ms, 'CF EDGE');
      } catch (e2) {
        // Tier 3 failover: browser Network Information API RTT estimate
        const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        if (conn && typeof conn.rtt === 'number' && conn.rtt > 0) {
          return recordPing(Math.round(conn.rtt * 1.15), Math.round(conn.rtt), 'EST RTT');
        }
        netPingVal.textContent = 'TIMEOUT';
        if (netSparklineReadout) netSparklineReadout.textContent = 'TIMEOUT';
        syncVitalsEdge('TIMEOUT', 'CF EDGE', 'TIMEOUT', false);
        return null;
      }
    }
  };

  const updateLocalNetTelemetry = () => {
    if (netLinkVal && (!netSpeedMeasured || !navigator.onLine)) {
      const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      if (!navigator.onLine) {
        netSpeedMeasured = false;
        if (netLinkLabel) netLinkLabel.textContent = 'EST. LINK / RTT';
        netLinkVal.textContent = 'OFFLINE';
        netLinkVal.removeAttribute('title');
        setUplinkMeter(0, 'OFFLINE', 'is-low');
      } else if (conn) {
        const parts = [];
        if (typeof conn.downlink === 'number' && conn.downlink > 0) {
          parts.push(conn.downlink >= 10 ? '10+ Mbps' : `${conn.downlink} Mbps`);
        } else if (conn.effectiveType) {
          parts.push(conn.effectiveType === '4g' ? 'Broadband' : conn.effectiveType.toUpperCase());
        }
        if (typeof conn.rtt === 'number' && conn.rtt > 0) {
          parts.push(`${conn.rtt}ms`);
        }
        if (netLinkLabel) netLinkLabel.textContent = 'EST. LINK / RTT';
        netLinkVal.textContent = parts.length ? parts.join(' • ') : 'ONLINE';
        netLinkVal.title = 'Browser Network API caps downlink estimates at 10 Mbps. Click TEST for measured speed.';
      } else {
        if (netLinkLabel) netLinkLabel.textContent = 'EST. LINK / RTT';
        netLinkVal.textContent = 'ONLINE';
        netLinkVal.removeAttribute('title');
      }
    }

    if (netEnvVal) {
      let tzShort = '';
      try {
        const tzParts = new Intl.DateTimeFormat('en-US', { timeZoneName: 'short' }).formatToParts(new Date());
        tzShort = tzParts.find(p => p.type === 'timeZoneName')?.value || '';
      } catch (e) {}
      const vp = `${window.innerWidth}×${window.innerHeight}`;
      netEnvVal.textContent = tzShort ? `${vp} • ${tzShort}` : vp;
    }

    detectProtocolTls();
  };

  updateLocalNetTelemetry();
  detectClientHardware();
  probeEdgePing();
  window.addEventListener('resize', updateLocalNetTelemetry, { passive: true });
  window.addEventListener('online', () => {
    updateLocalNetTelemetry();
    probeEdgePing();
  });
  window.addEventListener('offline', updateLocalNetTelemetry);

  const maskNetTelemetry = () => {
    netRevealed = false;
    netLastIp = '';
    if (netTelemetryCard) netTelemetryCard.classList.remove('is-revealed');
    if (netIpValue) netIpValue.textContent = '•••.•••.•••.•••';
    if (netIspVal) {
      netIspVal.textContent = 'On-demand';
      netIspVal.removeAttribute('title');
    }
    if (netLocVal) {
      netLocVal.textContent = 'Masked';
      netLocVal.removeAttribute('title');
    }
    if (netStatusBadge) {
      netStatusBadge.textContent = 'MASKED';
      netStatusBadge.classList.remove('is-live');
    }
    if (netLookupBtn) netLookupBtn.textContent = 'LOOKUP';
    if (netCopyBtn) netCopyBtn.disabled = true;
  };

  const runIpLookup = async () => {
    if (netRevealed) {
      maskNetTelemetry();
      return;
    }

    if (netLookupBtn) {
      netLookupBtn.disabled = true;
      netLookupBtn.textContent = 'WAIT...';
    }
    if (netStatusBadge) netStatusBadge.textContent = 'SYNCING';

    let ipData = null;
    const timeoutMs = SITE_CONFIG.network.lookupTimeoutMs;

    try {
      const res = await fetchWithTimeout('https://ipwho.is/', {}, timeoutMs);
      if (res.ok) {
        const json = await res.json();
        if (json && json.success !== false && json.ip) {
          ipData = {
            ip: json.ip,
            isp: (json.connection && (json.connection.isp || json.connection.org)) || 'Unknown ISP',
            asn: json.connection && json.connection.asn ? `AS${json.connection.asn}` : '',
            loc: [json.city, json.region_code || json.region, json.country_code].filter(Boolean).join(', ')
          };
        }
      }
    } catch (e) {}

    if (!ipData) {
      try {
        const res2 = await fetchWithTimeout('https://ipapi.co/json/', {}, timeoutMs);
        if (res2.ok) {
          const json2 = await res2.json();
          if (json2 && json2.ip) {
            ipData = {
              ip: json2.ip,
              isp: json2.org || 'Unknown ISP',
              asn: json2.asn || '',
              loc: [json2.city, json2.region_code || json2.region, json2.country_code].filter(Boolean).join(', ')
            };
          }
        }
      } catch (e2) {}
    }

    if (netLookupBtn) netLookupBtn.disabled = false;

    if (ipData) {
      netRevealed = true;
      if (netTelemetryCard) netTelemetryCard.classList.add('is-revealed');
      netLastIp = ipData.ip;
      if (netIpValue) netIpValue.textContent = ipData.ip;
      if (netIspVal) {
        const ispText = ipData.asn ? `${ipData.isp} (${ipData.asn})` : ipData.isp;
        netIspVal.textContent = ispText;
        netIspVal.title = ispText;
      }
      if (netLocVal) {
        const locText = ipData.loc || 'Unavailable';
        netLocVal.textContent = locText;
        netLocVal.title = locText;
      }
      if (netStatusBadge) {
        netStatusBadge.textContent = 'LIVE';
        netStatusBadge.classList.add('is-live');
      }
      if (netLookupBtn) netLookupBtn.textContent = 'MASK';
      if (netCopyBtn) netCopyBtn.disabled = false;
    } else {
      if (netStatusBadge) netStatusBadge.textContent = 'OFFLINE';
      if (netLookupBtn) netLookupBtn.textContent = 'RETRY';
    }
  };

  const runSpeedTest = async () => {
    if (netSpeedRunning || !netLinkVal) return;
    if (!navigator.onLine) {
      netLinkVal.textContent = 'OFFLINE';
      setUplinkMeter(0, 'OFFLINE', 'is-low');
      return;
    }

    netSpeedRunning = true;
    if (netSpeedBtn) {
      netSpeedBtn.disabled = true;
      netSpeedBtn.classList.add('is-testing');
      netSpeedBtn.textContent = 'RUN...';
    }
    if (netLinkLabel) netLinkLabel.textContent = 'SPEED TEST';
    netLinkVal.textContent = 'Pinging edge...';
    if (netPingVal) netPingVal.textContent = 'Pinging...';
    setUplinkMeter(28, 'PINGING EDGE...', 'is-testing');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), SITE_CONFIG.network.speedTimeoutMs);
    const baseUrl = SITE_CONFIG.network.speedEndpoint;
    const makeNonce = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    try {
      await fetch(`${baseUrl}?bytes=0&nc=${makeNonce()}`, {
        cache: 'no-store',
        signal: controller.signal
      });

      const pings = [];
      for (let i = 0; i < 2; i++) {
        const t0 = performance.now();
        await fetch(`${baseUrl}?bytes=0&nc=${makeNonce()}`, {
          cache: 'no-store',
          signal: controller.signal
        });
        pings.push(performance.now() - t0);
      }
      const pingMs = Math.max(1, Math.round(Math.min(...pings)));
      pings.forEach(p => renderPingSparkline(Math.max(1, Math.round(p))));
      const edgeLabel = lastEdgeColo ? `CF ${lastEdgeColo}` : 'CF EDGE';
      if (netPingVal) netPingVal.textContent = `${pingMs} ms • ${edgeLabel}`;
      syncVitalsEdge(`${pingMs} ms`, edgeLabel, `${edgeLabel} \u00B7 LIVE`, true);

      netLinkVal.textContent = `Testing DL • ${pingMs}ms`;
      setUplinkMeter(62, `MEASURING DL • ${pingMs}ms`, 'is-testing');

      const probeStart = performance.now();
      const probeRes = await fetch(`${baseUrl}?bytes=1000000&nc=${makeNonce()}`, {
        cache: 'no-store',
        signal: controller.signal
      });
      if (!probeRes.ok) throw new Error('Speed probe failed');
      const probeBuf = await probeRes.arrayBuffer();
      const probeSec = Math.max((performance.now() - probeStart) / 1000, 0.001);
      const probeMbps = ((probeBuf.byteLength * 8) / probeSec) / 1_000_000;

      const streams = probeMbps >= 80 ? 4 : 2;
      const chunkBytes = probeMbps >= 80 ? 5_000_000 : 2_000_000;

      const dlStart = performance.now();
      const buffers = await Promise.all(
        Array.from({ length: streams }, () =>
          fetch(`${baseUrl}?bytes=${chunkBytes}&nc=${makeNonce()}`, {
            cache: 'no-store',
            signal: controller.signal
          }).then(res => {
            if (!res.ok) throw new Error('Speed stream failed');
            return res.arrayBuffer();
          })
        )
      );
      const dlSec = Math.max((performance.now() - dlStart) / 1000, 0.001);
      const totalBytes = buffers.reduce((sum, buf) => sum + buf.byteLength, 0);
      const measuredMbps = ((totalBytes * 8) / dlSec) / 1_000_000;

      const formattedMbps = measuredMbps >= 100
        ? Math.round(measuredMbps)
        : measuredMbps >= 10
          ? measuredMbps.toFixed(1)
          : measuredMbps.toFixed(2);

      netSpeedMeasured = true;
      if (netLinkLabel) netLinkLabel.textContent = 'LIVE DL / RTT';
      netLinkVal.textContent = `${formattedMbps} Mbps • ${pingMs}ms`;
      netLinkVal.title = `Measured via Cloudflare edge (${(totalBytes / 1_000_000).toFixed(0)} MB across ${streams} parallel streams)`;
      if (netSpeedBtn) netSpeedBtn.textContent = 'RETEST';

      const meterPct = Math.min(100, Math.max(12, Math.round((Math.log10(measuredMbps + 1) / Math.log10(500)) * 100)));
      const tierClass = measuredMbps >= 75 ? 'is-good' : measuredMbps >= 20 ? 'is-mid' : 'is-low';
      const tierTag = measuredMbps >= 75 ? 'OPTIMAL' : measuredMbps >= 20 ? 'STABLE' : 'CONSTRAINED';
      setUplinkMeter(meterPct, `${formattedMbps} Mbps // ${tierTag}`, tierClass);
    } catch (err) {
      if (netLinkLabel) netLinkLabel.textContent = 'EST. LINK / RTT';
      netLinkVal.textContent = 'TEST FAILED';
      if (netSpeedBtn) netSpeedBtn.textContent = 'RETRY';
      setUplinkMeter(0, 'TEST FAILED // RETRY', 'is-low');
      setTimeout(() => {
        if (!netSpeedMeasured && !netSpeedRunning) {
          updateLocalNetTelemetry();
          if (netSpeedBtn) netSpeedBtn.textContent = 'TEST';
          setUplinkMeter(0, 'STANDBY', '');
        }
      }, 2200);
    } finally {
      clearTimeout(timeoutId);
      netSpeedRunning = false;
      if (netSpeedBtn) {
        netSpeedBtn.disabled = false;
        netSpeedBtn.classList.remove('is-testing');
      }
    }
  };

  if (netlabActionBtn) {
    netlabActionBtn.addEventListener('click', async () => {
      const info = SITE_CONFIG.netlabNodes && SITE_CONFIG.netlabNodes[activeNetlabKey];
      if (!info) return;

      if (netlabActionTimer) clearTimeout(netlabActionTimer);

      if (info.pingAction) {
        netlabActionBtn.disabled = true;
        netlabActionBtn.textContent = 'PINGING...';
        const ms = await probeEdgePing();
        netlabActionBtn.disabled = false;
        netlabActionBtn.classList.add('is-confirmed');
        netlabActionBtn.textContent = ms ? `${ms} MS \u00B7 LIVE \u2713` : 'OFFLINE';
      } else if (info.cidr) {
        window.dispatchEvent(new CustomEvent('tt:nettools-load', {
          detail: { tool: 'subnet', query: info.cidr }
        }));
        netlabActionBtn.classList.add('is-confirmed');
        netlabActionBtn.textContent = 'LOADED IN SUBNET \u2713';
      }

      netlabActionTimer = setTimeout(() => {
        syncNetlabActionBtn(SITE_CONFIG.netlabNodes[activeNetlabKey]);
      }, 2000);
    });
  }

  if (netLookupBtn) netLookupBtn.addEventListener('click', runIpLookup);
  if (netSpeedBtn) netSpeedBtn.addEventListener('click', runSpeedTest);

  if (netCopyBtn) {
    netCopyBtn.addEventListener('click', async () => {
      if (!netLastIp) return;
      try {
        await copyTextToClipboard(netLastIp);
        netCopyBtn.textContent = 'COPIED \u2713';
        netCopyBtn.classList.add('is-copied');
      } catch (e) {
        netCopyBtn.textContent = 'FAILED';
      }
      if (netCopyTimer) clearTimeout(netCopyTimer);
      netCopyTimer = setTimeout(() => {
        netCopyBtn.textContent = 'COPY';
        netCopyBtn.classList.remove('is-copied');
      }, 2000);
    });
  }

  /* ------------------------------------------------------------------------
     11. Client-Side Page Speed & Core Web Vitals (Performance API)
     ------------------------------------------------------------------------ */
  const initPagePerfTelemetry = () => {
    const ttfbEl = document.getElementById('perf-ttfb-val');
    const loadEl = document.getElementById('perf-load-val');
    const connEl = document.getElementById('perf-conn-val');
    const connMetaEl = document.getElementById('net-perf-conn');
    const fcpEl = document.getElementById('perf-fcp-val');
    const lcpEl = document.getElementById('perf-lcp-val');
    const clsEl = document.getElementById('perf-cls-val');
    const vitalsTtfbEl = document.getElementById('vitals-ttfb-val');
    const vitalsFcpEl = document.getElementById('vitals-fcp-val');
    const vitalsLcpEl = document.getElementById('vitals-lcp-val');
    const vitalsClsEl = document.getElementById('vitals-cls-val');
    if (!ttfbEl && !loadEl && !fcpEl && !lcpEl && !clsEl && !vitalsTtfbEl) return;

    const safeDelta = (end, start) => {
      if (typeof end !== 'number' || typeof start !== 'number' || !Number.isFinite(end) || !Number.isFinite(start)) {
        return null;
      }
      const diff = Math.round(end - start);
      return diff < 0 ? 0 : diff;
    };

    const setMetric = (el, text, tier = '', title = '', mirrorEl = null) => {
      [el, mirrorEl].forEach((node) => {
        if (!node) return;
        node.textContent = text;
        node.classList.remove('is-good', 'is-mid', 'is-low');
        if (tier) node.classList.add(tier);
        if (title && node.parentElement) node.parentElement.title = title;
      });
    };

    const tierByThresholds = (val, goodMax, midMax) => {
      if (val === null || !Number.isFinite(val)) return '';
      if (val <= goodMax) return 'is-good';
      if (val <= midMax) return 'is-mid';
      return 'is-low';
    };

    const readNavTiming = () => {
      if (typeof performance === 'undefined' || typeof performance.getEntriesByType !== 'function') {
        setMetric(ttfbEl, 'N/A', '', '', vitalsTtfbEl);
        setMetric(loadEl, 'N/A');
        setMetric(connEl, 'N/A');
        return;
      }
      const nav = performance.getEntriesByType('navigation')[0];
      if (!nav) {
        setMetric(ttfbEl, 'N/A', '', '', vitalsTtfbEl);
        setMetric(loadEl, 'N/A');
        setMetric(connEl, 'N/A');
        return;
      }

      const dns = safeDelta(nav.domainLookupEnd, nav.domainLookupStart) ?? 0;
      const hasTls = typeof nav.secureConnectionStart === 'number' && nav.secureConnectionStart > 0;
      const tcp = hasTls
        ? (safeDelta(nav.secureConnectionStart, nav.connectStart) ?? 0)
        : (safeDelta(nav.connectEnd, nav.connectStart) ?? 0);
      const tls = hasTls ? (safeDelta(nav.connectEnd, nav.secureConnectionStart) ?? 0) : 0;
      const connTotal = safeDelta(nav.connectEnd, nav.domainLookupStart) ?? (dns + tcp + tls);

      setMetric(
        connEl,
        `${connTotal}ms`,
        tierByThresholds(connTotal, 150, 400),
        `DNS ${dns}ms · TCP ${tcp}ms · TLS ${tls}ms`
      );
      if (connMetaEl) {
        connMetaEl.textContent = `DNS ${dns} \u00B7 TCP ${tcp} \u00B7 TLS ${tls}ms`;
      }

      const ttfb = safeDelta(nav.responseStart, nav.requestStart);
      if (ttfb !== null) {
        setMetric(ttfbEl, `${ttfb}ms`, tierByThresholds(ttfb, 800, 1800), '', vitalsTtfbEl);
      } else {
        setMetric(ttfbEl, 'N/A', '', '', vitalsTtfbEl);
      }

      const loadEnd = nav.loadEventEnd > 0 ? nav.loadEventEnd : nav.domContentLoadedEventEnd;
      const totalLoad = loadEnd > 0 ? safeDelta(loadEnd, nav.startTime) : null;
      if (totalLoad !== null) {
        setMetric(loadEl, `${totalLoad}ms`, tierByThresholds(totalLoad, 2500, 4000));
      } else {
        setMetric(loadEl, 'N/A');
      }
    };

    const scheduleNavTiming = () => {
      setTimeout(readNavTiming, 0);
    };
    if (document.readyState === 'complete') {
      scheduleNavTiming();
    } else {
      window.addEventListener('load', scheduleNavTiming, { once: true });
    }

    // Core Web Vitals via PerformanceObserver (with buffered entries & safe fallbacks)
    let fcpCaptured = false;
    let lcpCaptured = false;
    let clsScore = 0;

    if (typeof PerformanceObserver !== 'undefined') {
      try {
        const paintObs = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (entry.name === 'first-contentful-paint' && Number.isFinite(entry.startTime)) {
              fcpCaptured = true;
              const fcpMs = Math.max(0, Math.round(entry.startTime));
              setMetric(fcpEl, `${fcpMs}ms`, tierByThresholds(fcpMs, 1800, 3000), '', vitalsFcpEl);
            }
          }
        });
        paintObs.observe({ type: 'paint', buffered: true });
      } catch (e) {}

      try {
        const lcpObs = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          const last = entries[entries.length - 1];
          if (last && Number.isFinite(last.startTime)) {
            lcpCaptured = true;
            const lcpMs = Math.max(0, Math.round(last.startTime));
            setMetric(lcpEl, `${lcpMs}ms`, tierByThresholds(lcpMs, 2500, 4000), '', vitalsLcpEl);
          }
        });
        lcpObs.observe({ type: 'largest-contentful-paint', buffered: true });
      } catch (e) {}

      try {
        setMetric(clsEl, '0.000', 'is-good', '', vitalsClsEl);
        const clsObs = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (!entry.hadRecentInput && typeof entry.value === 'number' && Number.isFinite(entry.value)) {
              clsScore += entry.value;
            }
          }
          setMetric(clsEl, clsScore.toFixed(3), tierByThresholds(clsScore, 0.1, 0.25), '', vitalsClsEl);
        });
        clsObs.observe({ type: 'layout-shift', buffered: true });
      } catch (e) {
        setMetric(clsEl, 'N/A', '', '', vitalsClsEl);
      }
    }

    // Fallback check for paint entries if PerformanceObserver didn't fire
    setTimeout(() => {
      if (!fcpCaptured && typeof performance !== 'undefined' && typeof performance.getEntriesByName === 'function') {
        const fcpEntry = performance.getEntriesByName('first-contentful-paint')[0];
        if (fcpEntry && Number.isFinite(fcpEntry.startTime)) {
          const fcpMs = Math.max(0, Math.round(fcpEntry.startTime));
          setMetric(fcpEl, `${fcpMs}ms`, tierByThresholds(fcpMs, 1800, 3000), '', vitalsFcpEl);
        } else {
          setMetric(fcpEl, 'N/A', '', '', vitalsFcpEl);
        }
      }
      if (!lcpCaptured) {
        setMetric(lcpEl, 'N/A', '', '', vitalsLcpEl);
      }
    }, 1500);
  };

  initPagePerfTelemetry();

}